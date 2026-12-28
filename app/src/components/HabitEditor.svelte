<script>
  import { store, save, patch, remove, setOrder } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import { WEEKDAYS, WEEK_ORDER, daysList } from '../lib/dates.js'
  import { timesOf, timesLabel, targetOf, slotsOf, isMood, onePerDay } from '../lib/logic.js'
  import TimeChips from './TimeChips.svelte'
  import RoutineDialog from './RoutineDialog.svelte'
  import SortableList from './SortableList.svelte'
  import Extras from './Extras.svelte'

  let { habit, onclose } = $props()

  const d = $derived(store.data)
  let newBackup = $state('')

  const routines = $derived(d.routines.filter((r) => r.habitId === habit.id))
  // A counter has one count for each day. Therefore it keeps only one time of day.
  const isCounter = $derived(!!targetOf(habit))
  // A mood habit has one mood for each day. Therefore it also keeps only one time of day.
  const mood = $derived(isMood(habit))
  const single = $derived(onePerDay(habit))
  const type = $derived(isCounter ? 'counter' : mood ? 'mood' : 'normal')
  function makeCounter() {
    if (isCounter) return
    set({ target: 5, kind: null, groupIds: timesOf(habit, d).slice(0, 1), groupId: undefined })
  }
  function makeMood() {
    if (mood) return
    set({ kind: 'mood', target: null, groupIds: timesOf(habit, d).slice(0, 1), groupId: undefined })
  }
  const TYPE_HINT = {
    normal: 'Mark the habit as done once, or once for each time of day.',
    counter: 'Tap +1 during the day. The habit is done when the count reaches the max.',
    mood: 'Choose how you feel once a day, from 😞 to 😄. You can add a note about why. A chosen mood counts for the streak.',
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

  const daysText = (list = []) => (list.length === 7 ? 'Every day' : list.length ? daysList(list) : 'No days')

  const set = (changes) => patch('habits', habit, changes)

  function toggleDay(n) {
    set((cur) => {
      const days = cur.days ?? []
      return { days: days.includes(n) ? days.filter((x) => x !== n) : [...days, n].sort() }
    })
  }

  function addBackup(e) {
    e.preventDefault()
    const b = newBackup.trim()
    if (!b) return
    set((cur) => ({ backups: cur.backups?.includes(b) ? cur.backups : [...(cur.backups ?? []), b] }))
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
      <button type="button" role="radio" aria-checked={type === 'normal'} class={['chip', { on: type === 'normal' }]} onclick={() => set({ target: null, kind: null })}>
        ✓ Normal
      </button>
      <button type="button" role="radio" aria-checked={isCounter} class={['chip', { on: isCounter }]} onclick={makeCounter}>
        🔢 Counter
      </button>
      <button type="button" role="radio" aria-checked={mood} class={['chip', { on: mood }]} onclick={makeMood}>
        🙂 Mood
      </button>
    </div>
    <span class="small muted">{TYPE_HINT[type]}</span>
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
    {single ? 'Time of day' : 'Times of day (each time has its own Done)'}
    <TimeChips record={habit} emptyLabel="🕒 Any time" {single} onchange={(ids) => set({ groupIds: ids, groupId: undefined })} />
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

  {#if hasTimed && !single}
    <p class="small muted note">
      Some routines of this habit have their own times. Each routine shows at its times with its own Done.
      Routines set to "Same as the habit" use the times above.
    </p>
  {/if}

  <div class="field">
    Days
    <div class="row">
      {#each WEEK_ORDER as n (n)}
        {const w = WEEKDAYS[n]}
        <button type="button" class={['chip', { on: habit.days?.includes(n) }]} onclick={() => toggleDay(n)}>{w}</button>
      {/each}
      <button type="button" class="quiet small" onclick={() => set((cur) => ({ days: cur.days?.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6] }))}>
        {habit.days?.length === 7 ? 'Clear' : 'Every day'}
      </button>
    </div>
  </div>

  <!-- Any mood counts for a mood habit. Therefore it has no backups. -->
  {#if !mood}
  <div class="field">
    Backups (a smaller version that still counts)
    <div class="row">
      {#each habit.backups ?? [] as b (b)}
        <span class="chip on">
          {b}
          <button class="quiet x" aria-label="Remove backup {b}" onclick={() => set((cur) => ({ backups: (cur.backups ?? []).filter((x) => x !== b) }))}>✕</button>
        </span>
      {/each}
    </div>
    <form class="row" onsubmit={addBackup}>
      <input bind:value={newBackup} placeholder="For example: 30 minute walk" />
      <button type="submit">Add backup</button>
    </form>
  </div>
  {/if}

  <div class="field">
    Routines (lists of steps for this habit)
    {#if routines.length}
      <SortableList items={routines} key={(r) => r.id} onreorder={(ids) => setOrder('routines', ids)} inline gap="0.35rem">
        {#snippet item(r)}
          <button class="routine-row" onclick={() => (openRoutineId = r.id)}>
            <span>{r.name}</span>
            <span class="small muted">{timeName(r)}{daysText(r.days)} · {r.steps?.length ?? 0} {r.steps?.length === 1 ? 'step' : 'steps'}</span>
          </button>
        {/snippet}
      </SortableList>
    {/if}
    <div><button class="small" onclick={addRoutine}>+ Add routine</button></div>
  </div>

  <Extras ownerId={habit.id} name={habit.name} choosable />

  <label class="row hide">
    <input type="checkbox" checked={!!habit.hidden} onchange={(e) => set({ hidden: e.target.checked })} />
    <span>Hide for now</span>
  </label>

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

  .hide {
    gap: 0.4rem;
    color: var(--text);
  }

  .hide input {
    accent-color: var(--accent);
  }

  .num {
    width: 6rem;
  }

</style>
