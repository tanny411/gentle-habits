<script>
  import { store, save, patch, remove } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import { WEEKDAYS } from '../lib/dates.js'
  import { timesOf, timesLabel, targetOf, slotsOf } from '../lib/logic.js'
  import TimeChips from './TimeChips.svelte'
  import RoutineDialog from './RoutineDialog.svelte'
  import Resources from './Resources.svelte'
  import Images from './Images.svelte'

  let { habit, onclose } = $props()

  const d = $derived(store.data)
  const resources = $derived(d.resources.filter((r) => r.ownerId === habit.id))
  let newBackup = $state('')

  const routines = $derived(d.routines.filter((r) => r.habitId === habit.id))
  // A counter has one count for each day. Therefore it keeps only one time of day.
  const isCounter = $derived(!!targetOf(habit))
  function makeCounter() {
    if (isCounter) return
    set({ target: 5, groupIds: timesOf(habit, d).slice(0, 1), groupId: undefined })
  }

  // With timed routines, each routine time has its own Done.
  // Routines set to "same as the habit" then use the habit's times.
  const hasTimed = $derived(routines.some((r) => timesOf(r, d).length))
  let openRoutineId = $state(null)

  // A new routine starts on the same days as the habit.
  async function addRoutine() {
    const r = await save('routines', {
      id: newId(),
      name: `${habit.name} routine`,
      habitId: habit.id,
      days: habit.days ?? [0, 1, 2, 3, 4, 5, 6],
      steps: [],
      order: Math.max(0, ...d.routines.map((x) => x.order ?? 0)) + 1,
    })
    openRoutineId = r.id
  }

  const timeName = (r) => (timesLabel(r, d) ? `${timesLabel(r, d)} · ` : '')

  const daysText = (list = []) => (list.length === 7 ? 'Every day' : list.length ? list.map((n) => WEEKDAYS[n]).join(' ') : 'No days')

  const set = (changes) => patch('habits', habit, changes)

  function toggleDay(n) {
    const days = habit.days ?? []
    set({ days: days.includes(n) ? days.filter((x) => x !== n) : [...days, n].sort() })
  }

  function addBackup(e) {
    e.preventDefault()
    const b = newBackup.trim()
    if (!b || habit.backups?.includes(b)) return
    set({ backups: [...(habit.backups ?? []), b] })
    newBackup = ''
  }

  function deleteHabit() {
    if (confirm(`Delete "${habit.name}"? Its history is kept in backups but no longer shown.`)) {
      remove('habits', habit)
      onclose()
    }
  }
</script>

<div class="editor stack">
  <label class="field">
    Name
    <input value={habit.name} onchange={(e) => set({ name: e.target.value.trim() || habit.name })} />
  </label>

  <div class="field">
    Type
    <div class="row" role="radiogroup" aria-label="Type">
      <button type="button" role="radio" aria-checked={!isCounter} class={['chip', { on: !isCounter }]} onclick={() => set({ target: null })}>
        ✓ Normal
      </button>
      <button type="button" role="radio" aria-checked={isCounter} class={['chip', { on: isCounter }]} onclick={makeCounter}>
        🔢 Counter
      </button>
    </div>
    <span class="small muted">
      {isCounter ? 'Tap +1 during the day. The habit is done when the count reaches the max.' : 'Mark the habit as done once, or once for each time of day.'}
    </span>
  </div>

  {#if isCounter}
    <div class="row">
      <label class="field">
        Max per day
        <input class="num" type="number" min="1" value={habit.target} onchange={(e) => set({ target: Math.max(1, parseInt(e.target.value, 10) || 1) })} />
      </label>
      <label class="field">
        Unit (optional)
        <input value={habit.unit ?? ''} placeholder="for example glasses" onchange={(e) => set({ unit: e.target.value.trim() })} />
      </label>
    </div>
  {/if}

  <div class="field">
    {isCounter ? 'Time of day' : 'Times of day (each time has its own Done)'}
    <TimeChips record={habit} emptyLabel="🕒 Any time" single={isCounter} onchange={(ids) => set({ groupIds: ids, groupId: undefined })} />
  </div>

  <div class="row">
    <label class="field">
      Category
      <select value={habit.categoryId ?? ''} onchange={(e) => set({ categoryId: e.target.value || null })}>
        <option value="">None</option>
        {#each d.categories as c (c.id)}<option value={c.id}>{c.emoji} {c.name}</option>{/each}
      </select>
    </label>
  </div>

  {#if hasTimed && !isCounter}
    <p class="small muted note">
      Some routines of this habit have their own times. Each routine shows at its times with its own Done.
      Routines set to "Same as the habit" use the times above.
    </p>
  {/if}

  <div class="field">
    Days
    <div class="row">
      {#each WEEKDAYS as w, n (w)}
        <button type="button" class={['chip', { on: habit.days?.includes(n) }]} onclick={() => toggleDay(n)}>{w}</button>
      {/each}
      <button type="button" class="quiet small" onclick={() => set({ days: habit.days?.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6] })}>
        {habit.days?.length === 7 ? 'Clear' : 'Every day'}
      </button>
    </div>
  </div>

  <div class="field">
    Backups (a smaller version that still counts)
    <div class="row">
      {#each habit.backups ?? [] as b (b)}
        <span class="chip on">
          {b}
          <button class="quiet x" aria-label="Remove backup {b}" onclick={() => set({ backups: habit.backups.filter((x) => x !== b) })}>✕</button>
        </span>
      {/each}
    </div>
    <form class="row" onsubmit={addBackup}>
      <input bind:value={newBackup} placeholder="For example: 30 minute walk" />
      <button type="submit">Add backup</button>
    </form>
  </div>

  <div class="field">
    Routines (lists of steps for this habit)
    {#if routines.length}
      <ul class="routines">
        {#each routines as r (r.id)}
          <li>
            <button class="routine-row" onclick={() => (openRoutineId = r.id)}>
              <span>{r.name}</span>
              <span class="small muted">{timeName(r)}{daysText(r.days)} · {r.steps?.length ?? 0} {r.steps?.length === 1 ? 'step' : 'steps'}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    <div><button class="small" onclick={addRoutine}>+ Add routine</button></div>
  </div>

  <div class="field">
    Images (shown on the habit card)
    <Images ownerId={habit.id} editable />
  </div>

  <div class="field">
    Notes and links for this habit
    <Resources {resources} ownerId={habit.id} />
  </div>

  <div class="field">
    Hide for now
    <label class="row hide">
      <input type="checkbox" checked={!!habit.hidden} onchange={(e) => set({ hidden: e.target.checked })} />
      <span>Hidden habits do not show on Today or Rest days. Their streak breaks while they are hidden.</span>
    </label>
  </div>

  <div class="row end">
    <button class="quiet small danger" onclick={deleteHabit}>Delete habit</button>
    <span class="grow"></span>
    <button class="primary" onclick={onclose}>Done</button>
  </div>
</div>

<RoutineDialog routineId={openRoutineId} onclose={() => (openRoutineId = null)} />

<style>
  .editor {
    background: var(--surface-2);
    border-radius: 12px;
    padding: 1rem;
    margin-top: 0.5rem;
  }

  .editor .field {
    color: var(--muted);
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    border: 1px solid var(--line);
    color: var(--text);
  }

  .x {
    padding: 0 0.2rem;
    font-size: 0.75rem;
  }

  form input {
    flex: 1;
  }

  .grow {
    flex: 1;
  }

  .routines {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.35rem;
  }

  .routine-row {
    width: 100%;
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    text-align: left;
    border-radius: 12px;
    color: var(--text);
  }

  .note {
    margin: 0;
  }

  .num {
    width: 6rem;
  }

  .hide {
    flex-wrap: nowrap;
    align-items: start;
    color: var(--text);
  }
</style>
