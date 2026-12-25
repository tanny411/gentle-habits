<script>
  import { store, patch, remove } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import { WEEKDAYS, WEEK_ORDER } from '../lib/dates.js'
  import { timesOf, targetOf, slotsOf } from '../lib/logic.js'
  import TimeChips from './TimeChips.svelte'
  import SortableList from './SortableList.svelte'
  import Images from './Images.svelte'
  import Resources from './Resources.svelte'

  // All settings of one routine. The Routines page and the routine pop-up in the habit editor both use it.
  let { routine: r, ondelete = null } = $props()

  const d = $derived(store.data)
  const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

  let openExtras = $state(false)
  let openStep = $state(null)

  // Only a routine with its own Done can be optional. A routine that is only a checklist never counts.
  const isSlot = $derived.by(() => {
    const habit = d.habits.find((h) => h.id === r.habitId)
    return !!habit && slotsOf(habit, d).some((s) => s.routine?.id === r.id)
  })

  const extrasCount = (id) => d.images.filter((i) => i.ownerId === id).length + d.resources.filter((x) => x.ownerId === id).length

  // Edits to lists start from the stored routine, so that quick edits do not undo each other.
  const editSteps = (fn) => patch('routines', r, (cur) => ({ steps: fn(cur.steps ?? []) }))

  function toggleDay(n) {
    patch('routines', r, (cur) => {
      const days = cur.days ?? []
      return { days: days.includes(n) ? days.filter((x) => x !== n) : [...days, n].sort() }
    })
  }

  function setStep(id, changes) {
    editSteps((steps) => steps.map((s) => (s.id === id ? { ...s, ...changes } : s)))
  }

  // Steps that are not in the new order (for example one added at the same moment) stay at the end.
  function reorderSteps(ids) {
    editSteps((steps) => [...ids.map((id) => steps.find((s) => s.id === id)).filter(Boolean), ...steps.filter((s) => !ids.includes(s.id))])
  }

  function deleteRoutine() {
    if (!confirm(`Delete "${r.name}"?`)) return
    remove('routines', r)
    ondelete?.()
  }
</script>

<div class="stack">
  <input class="title" value={r.name} aria-label="Routine name" onchange={(e) => patch('routines', r, { name: e.target.value })} />

  <div class="row settings">
    <label class="row small muted">
      Show on
      <select value={r.habitId ?? ''} onchange={(e) => patch('routines', r, { habitId: e.target.value || null })}>
        <option value="">No habit (only on this page)</option>
        {#each d.habits as h (h.id)}<option value={h.id}>{h.name}</option>{/each}
      </select>
    </label>
  </div>
  {#if r.habitId && !targetOf(d.habits.find((h) => h.id === r.habitId) ?? {})}
    <div class="small muted times">
      Times of day
      <TimeChips record={r} emptyLabel="Same as the habit" onchange={(ids) => patch('routines', r, { groupIds: ids, groupId: undefined })} />
    </div>
    {#if timesOf(r, d).length}
      <p class="small muted hint">This routine shows at each of these times, and each time has its own Done.</p>
    {/if}
  {/if}
  {#if isSlot}
    <label class="row small optional">
      <input type="checkbox" checked={!!r.optional} onchange={(e) => patch('routines', r, { optional: e.target.checked })} />
      <span>Optional: does not count for the streak</span>
    </label>
  {/if}

  <div class="row">
    {#each WEEK_ORDER as n (n)}
      {const w = WEEKDAYS[n]}
      <button class={['chip', { on: r.days?.includes(n) }]} onclick={() => toggleDay(n)}>{w}</button>
    {/each}
    <button class="quiet small" onclick={() => patch('routines', r, (cur) => ({ days: cur.days?.length === 7 ? [] : ALL_DAYS }))}>
      {r.days?.length === 7 ? 'Clear' : 'Every day'}
    </button>
  </div>

  <SortableList items={r.steps ?? []} key={(step) => step.id} onreorder={reorderSteps} inline gap="0.35rem">
    {#snippet item(step)}
      {const extras = $derived(extrasCount(step.id))}
      <div class="row step">
        <input class="grow" value={step.name} placeholder="Step" aria-label="Step" onchange={(e) => setStep(step.id, { name: e.target.value })} />
        <input class="detail" value={step.detail} placeholder="Detail, for example 2 min" aria-label="Detail" onchange={(e) => setStep(step.id, { detail: e.target.value })} />
        <button
          class={['quiet', 'small', { has: extras }]}
          onclick={() => (openStep = openStep === step.id ? null : step.id)}
          aria-expanded={openStep === step.id}
          aria-label="Images and notes for this step"
        >📎{extras ? ` ${extras}` : ''}</button>
        <button class="quiet small" onclick={() => editSteps((steps) => steps.filter((s) => s.id !== step.id))} aria-label="Remove step">✕</button>
        {#if openStep === step.id}
          <div class="extras stack step-extras">
            <p class="small muted">Images and notes for "{step.name || 'this step'}".</p>
            <Images ownerId={step.id} editable small name={step.name} />
            <Resources resources={d.resources.filter((x) => x.ownerId === step.id)} ownerId={step.id} />
          </div>
        {/if}
      </div>
    {/snippet}
  </SortableList>

  <div class="row">
    <button class="small" onclick={() => editSteps((steps) => [...steps, { id: newId(), name: '', detail: '' }])}>
      + Add step
    </button>
    <button class="quiet small" onclick={() => (openExtras = !openExtras)} aria-expanded={openExtras}>
      Images and notes ({extrasCount(r.id)})
    </button>
    <span class="grow"></span>
    <button class="quiet small danger" onclick={deleteRoutine}>Delete routine</button>
  </div>
  {#if openExtras}
    <div class="extras stack">
      <Images ownerId={r.id} editable choosable name={r.name} />
      <Resources resources={d.resources.filter((x) => x.ownerId === r.id)} ownerId={r.id} />
    </div>
  {/if}
</div>

<style>
  .title {
    font-weight: 600;
  }

  .settings {
    gap: 1rem;
  }

  .hint {
    margin: 0;
  }

  .optional {
    gap: 0.4rem;
  }

  .optional input {
    accent-color: var(--accent);
  }

  .times {
    display: grid;
    gap: 0.3rem;
  }


  .grow {
    flex: 1;
    min-width: 8rem;
  }

  span.grow {
    min-width: 0;
  }

  .detail {
    width: 12rem;
  }

  /* A step is one row: the name, a short detail, and the buttons. The extras open on a row of their own. */
  .step {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 12rem auto auto;
    gap: 0.4rem;
    align-items: center;
  }

  .step .grow,
  .step .detail {
    min-width: 0;
    width: 100%;
  }

  .step-extras {
    grid-column: 1 / -1;
  }

  @media (max-width: 640px) {
    .step {
      grid-template-columns: minmax(0, 1fr) 6.5rem auto auto;
      gap: 0.25rem;
    }
  }

  .has {
    color: var(--accent);
  }

  .extras {
    background: var(--surface-2);
    border-radius: 12px;
    padding: 0.75rem 1rem;
  }
</style>
