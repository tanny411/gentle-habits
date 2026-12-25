<script>
  import { store, save, patch, remove, setOrder } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import { daysList } from '../lib/dates.js'
  import HabitEditor from '../components/HabitEditor.svelte'
  import SortableList from '../components/SortableList.svelte'
  import Resources from '../components/Resources.svelte'
  import { tip } from '../lib/tooltip.svelte.js'
  import { slotsOf, timesOf, timesLabel } from '../lib/logic.js'
  import { addPicturesToAll } from '../lib/pictures.js'

  const d = $derived(store.data)
  const COLORS = ['sage', 'lavender', 'sky', 'rose', 'sand']

  // With a habit ID in the address, the editor for that habit opens.
  let { param = null } = $props()

  let openHabitId = $state(null)
  $effect(() => {
    if (param) openHabitId = param
  })
  let openCategoryId = $state(null)
  // The category whose colour menu is open. A click outside the menu or the Esc key closes it.
  let openColorId = $state(null)
  function closeColorMenu(e) {
    if (openColorId && (e.type === 'keydown' ? e.key === 'Escape' : !e.target.closest?.('.color-wrap'))) openColorId = null
  }

  let adding = $state(false)
  let pictureMessage = $state('')
  async function addPictures() {
    adding = true
    const n = await addPicturesToAll(d)
    adding = false
    pictureMessage = n ? `Added ${n} ${n === 1 ? 'picture' : 'pictures'}.` : 'Nothing new to add. Everything with a matching name already has a picture.'
  }

  // A habit with routines at several times, or with no time, is listed under "Any time".
  const multi = (h) => slotsOf(h, d).length > 0
  const single = (h) => !multi(h) && timesOf(h, d).length === 1
  const inGroup = (g) => d.habits.filter((h) => single(h) && timesOf(h, d)[0] === g.id)
  const anyTime = $derived(d.habits.filter((h) => !single(h)))

  const nextOrder = (list) => Math.max(0, ...list.map((x) => x.order ?? 0)) + 1

  async function addHabit(groupId) {
    const sameTime = groupId ? inGroup({ id: groupId }) : anyTime
    const h = await save('habits', {
      id: newId(),
      name: 'New habit',
      groupIds: groupId ? [groupId] : [],
      categoryId: null,
      days: [0, 1, 2, 3, 4, 5, 6],
      backups: [],
      order: nextOrder(sameTime),
      createdOn: store.clock.day,
    })
    openHabitId = h.id
  }

  function addGroup() {
    save('groups', { id: newId(), name: 'New time', emoji: '⏰', start: '12:00', order: nextOrder(d.groups) })
  }

  function deleteGroup(g) {
    if (d.habits.some((h) => timesOf(h, d).includes(g.id)) || d.routines.some((r) => timesOf(r, d).includes(g.id))) {
      alert('Move or delete the habits in this group first.')
      return
    }
    remove('groups', g)
  }

  async function addCategory() {
    const c = await save('categories', { id: newId(), name: 'New category', emoji: '✨', color: 'sage', order: nextOrder(d.categories) })
    openCategoryId = c.id
  }

  function deleteCategory(c) {
    if (!confirm(`Delete the category "${c.name}"? Its habits stay, without a category.`)) return
    for (const h of d.habits.filter((h) => h.categoryId === c.id)) patch('habits', h, { categoryId: null })
    remove('categories', c)
  }

  function daysText(days = []) {
    if (days.length === 7) return 'Every day'
    if (!days.length) return 'No days'
    return daysList(days)
  }
</script>

<svelte:window onclick={closeColorMenu} onkeydown={closeColorMenu} />

<header class="head">
  <h1>Habits</h1>
  <p class="muted">Change anything here. Your history stays safe.</p>
  <div class="row pictures">
    <button class="small" onclick={addPictures} disabled={adding} {@attach tip('Adds a matching drawing to habits, routines and steps that have no picture yet')}>
      🎨 {adding ? 'Adding…' : 'Add pictures'}
    </button>
    {#if pictureMessage}<span class="small muted">{pictureMessage}</span>{/if}
  </div>
</header>

<section class="stack">
  <h2 class="h">Times of day</h2>
  {#each d.groups as g (g.id)}
    <div class="card stack">
      <div class="row">
        <input class="emoji" value={g.emoji} aria-label="Icon" onchange={(e) => patch('groups', g, { emoji: e.target.value })} />
        <input class="title" value={g.name} aria-label="Name" onchange={(e) => patch('groups', g, { name: e.target.value })} />
        <label class="row small muted">
          starts at
          <input type="time" value={g.start} onchange={(e) => patch('groups', g, { start: e.target.value })} />
        </label>
        <button class="quiet small" onclick={() => deleteGroup(g)} aria-label="Delete {g.name}">✕</button>
      </div>

      {@render habitList(inGroup(g))}
      <div><button class="small" onclick={() => addHabit(g.id)}>+ Add habit</button></div>
    </div>
  {/each}
  <div class="card stack">
    <h3 class="any">🕒 Any time</h3>
    <p class="small muted">
      Habits with no time of day have their own Any time tab on the day view. Habits whose routines have their own
      times show each routine at its time.
    </p>
    {@render habitList(anyTime)}
    <div><button class="small" onclick={() => addHabit(null)}>+ Add habit</button></div>
  </div>
  <div><button onclick={addGroup}>+ Add time of day</button></div>
</section>

{#snippet habitList(habits)}
  <SortableList items={habits} key={(h) => h.id} onreorder={(ids) => setOrder('habits', ids)} inline gap="0.35rem">
    {#snippet item(h)}
      {const c = $derived(d.categories.find((c) => c.id === h.categoryId))}
      <div class="row line">
        <button
          class={['habit-row', { hidden: h.hidden }]}
          onclick={() => (openHabitId = openHabitId === h.id ? null : h.id)}
          aria-expanded={openHabitId === h.id}
        >
          <span>{c?.emoji ?? '•'} {h.name}</span>
          <span class="small muted">
            {h.hidden ? 'Hidden' : multi(h) && !slotsOf(h, d)[0]?.routine ? `${timesLabel(h, d)} · ${daysText(h.days)}` : daysText(h.days)}{h.backups?.length ? ' · has backup' : ''}
          </span>
        </button>
        <a class="small progress" href={`#progress/${h.id}`} aria-label="Progress of {h.name}" {@attach tip('See progress')}>📈</a>
        <button class="quiet small eye" onclick={() => patch('habits', h, { hidden: !h.hidden })}>
          {h.hidden ? 'Show' : 'Hide'}
        </button>
      </div>
      {#if openHabitId === h.id}
        <HabitEditor habit={h} onclose={() => (openHabitId = null)} />
      {/if}
    {/snippet}
  </SortableList>
{/snippet}

<section class="stack cats">
  <h2 class="h">Categories</h2>
  <p class="muted small">Each category can have its own notes, such as books, classes or places to go.</p>
  {#each d.categories as c (c.id)}
    <div class="card cat" style:--tone={`var(--${c.color})`}>
      <div class="row cat-row">
        <input class="emoji" value={c.emoji} aria-label="Icon" onchange={(e) => patch('categories', c, { emoji: e.target.value })} />
        <input class="title" value={c.name} aria-label="Name" onchange={(e) => patch('categories', c, { name: e.target.value })} />
        <div class="color-wrap">
          <button
            class="color-btn"
            onclick={() => (openColorId = openColorId === c.id ? null : c.id)}
            aria-haspopup="true"
            aria-expanded={openColorId === c.id}
            aria-label="Colour: {c.color}"
          ><span class="dot" style:background={`var(--${c.color})`}></span><span class="caret" aria-hidden="true">▾</span></button>
          {#if openColorId === c.id}
            <div class="color-menu" role="radiogroup" aria-label="Colour">
              {#each COLORS as col (col)}
                <button
                  class={['swatch', { on: c.color === col }]}
                  style:background={`var(--${col})`}
                  role="radio"
                  aria-checked={c.color === col}
                  aria-label={col}
                  onclick={() => (patch('categories', c, { color: col }), (openColorId = null))}
                ></button>
              {/each}
            </div>
          {/if}
        </div>
        <div class="cat-actions">
          <button class="quiet small" onclick={() => (openCategoryId = openCategoryId === c.id ? null : c.id)}>
            {const n = $derived(d.resources.filter((r) => r.ownerId === c.id).length)}
            Notes{n ? ` (${n})` : ''}
          </button>
          <button class="quiet small danger" onclick={() => deleteCategory(c)}>Delete</button>
        </div>
      </div>
      {#if openCategoryId === c.id}
        <Resources resources={d.resources.filter((r) => r.ownerId === c.id)} ownerId={c.id} />
      {/if}
    </div>
  {/each}
  <div><button onclick={addCategory}>+ Add category</button></div>
</section>

<style>
  .pictures {
    margin-top: 0.6rem;
  }

  .head {
    margin-bottom: 1.25rem;
  }

  .head p {
    margin: 0.25rem 0 0;
  }

  .h {
    font-size: 1.1rem;
  }

  .any {
    font-size: 1rem;
  }

  .emoji {
    width: 3rem;
    text-align: center;
  }

  .title {
    flex: 1;
    min-width: 8rem;
    font-weight: 600;
  }


  .line {
    flex-wrap: nowrap;
    gap: 0.25rem;
  }

  .habit-row.hidden {
    opacity: 0.55;
  }

  .eye {
    width: 4rem;
  }

  .progress {
    padding: 0.3rem 0.5rem;
    border-radius: 999px;
    text-decoration: none;
  }

  .progress:hover {
    background: var(--surface-2);
  }

  .habit-row {
    flex: 1;
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    text-align: left;
    border-radius: 12px;
    background: var(--surface-2);
    border-color: transparent;
  }

  .cats {
    margin-top: 2.5rem;
  }

  .cat {
    border-left: 6px solid var(--tone);
  }


  .swatch {
    width: 1.4rem;
    height: 1.4rem;
    padding: 0;
    border: 2px solid transparent;
  }

  /* Notes and Delete stay together at the right end of the row, also when the row wraps. */
  .cat-actions {
    display: flex;
    gap: 0.25rem;
    margin-left: auto;
  }

  /* Icon, name, colour, Notes and Delete fit in one row. The name takes the space that is left. */
  .cat-row {
    flex-wrap: nowrap;
  }

  /* A text field keeps a default width. flex-basis 0 lets it shrink to the space that is left. */
  .cat-row .title {
    flex: 1 1 0;
    width: 0;
    min-width: 0;
  }

  .color-wrap {
    position: relative;
    flex: none;
  }

  .color-btn {
    display: flex;
    align-items: center;
    gap: 0.2rem;
    padding: 0.3rem 0.45rem;
  }

  .color-btn .dot {
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 50%;
  }

  .color-btn .caret {
    font-size: 0.7rem;
    color: var(--muted);
  }

  .color-menu {
    position: absolute;
    top: calc(100% + 0.3rem);
    right: 0;
    z-index: 5;
    display: flex;
    gap: 0.4rem;
    padding: 0.5rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
    box-shadow: 0 8px 24px rgb(0 0 0 / 12%);
  }

  .color-menu .swatch {
    width: 1.75rem;
    height: 1.75rem;
  }

  .cat-actions {
    flex: none;
  }

  @media (max-width: 640px) {
    .cat-row {
      gap: 0.3rem;
    }

    .cat-row .emoji {
      width: 2.5rem;
    }

    .cat-actions :global(button) {
      padding: 0.3rem 0.4rem;
    }
  }

  .swatch.on {
    border-color: var(--text);
  }
</style>
