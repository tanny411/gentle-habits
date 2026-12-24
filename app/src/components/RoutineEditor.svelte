<script>
  import { store, patch, remove } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import { WEEKDAYS } from '../lib/dates.js'
  import { timesOf, targetOf } from '../lib/logic.js'
  import TimeChips from './TimeChips.svelte'
  import Images from './Images.svelte'
  import Resources from './Resources.svelte'

  // All settings of one routine. The Routines page and the routine pop-up in the habit editor both use it.
  let { routine: r, ondelete = null } = $props()

  const d = $derived(store.data)
  const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

  let openExtras = $state(false)
  let openStep = $state(null)

  const extrasCount = (id) => d.images.filter((i) => i.ownerId === id).length + d.resources.filter((x) => x.ownerId === id).length

  function toggleDay(n) {
    const days = r.days ?? []
    patch('routines', r, { days: days.includes(n) ? days.filter((x) => x !== n) : [...days, n].sort() })
  }

  function setStep(i, changes) {
    patch('routines', r, { steps: r.steps.map((s, j) => (j === i ? { ...s, ...changes } : s)) })
  }

  function move(i, by) {
    const steps = [...r.steps]
    const j = i + by
    if (j < 0 || j >= steps.length) return
    ;[steps[i], steps[j]] = [steps[j], steps[i]]
    patch('routines', r, { steps })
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

  <div class="row">
    {#each WEEKDAYS as w, n (w)}
      <button class={['chip', { on: r.days?.includes(n) }]} onclick={() => toggleDay(n)}>{w}</button>
    {/each}
    <button class="quiet small" onclick={() => patch('routines', r, { days: r.days?.length === 7 ? [] : ALL_DAYS })}>
      {r.days?.length === 7 ? 'Clear' : 'Every day'}
    </button>
  </div>

  <ol class="steps">
    {#each r.steps ?? [] as step, i (step.id ?? i)}
      <li class="row">
        {const extras = $derived(extrasCount(step.id))}
        <input class="grow" value={step.name} placeholder="Step" aria-label="Step" onchange={(e) => setStep(i, { name: e.target.value })} />
        <input class="detail" value={step.detail} placeholder="Detail, for example 2 min" aria-label="Detail" onchange={(e) => setStep(i, { detail: e.target.value })} />
        <button class="quiet small" onclick={() => move(i, -1)} aria-label="Move up">↑</button>
        <button class="quiet small" onclick={() => move(i, 1)} aria-label="Move down">↓</button>
        <button
          class={['quiet', 'small', { has: extras }]}
          onclick={() => (openStep = openStep === step.id ? null : step.id)}
          aria-expanded={openStep === step.id}
          aria-label="Images, notes and links for this step"
        >📎{extras ? ` ${extras}` : ''}</button>
        <button class="quiet small" onclick={() => patch('routines', r, { steps: r.steps.filter((_, j) => j !== i) })} aria-label="Remove step">✕</button>
        {#if openStep === step.id && step.id}
          <div class="extras stack step-extras">
            <p class="small muted">Images, notes and links for "{step.name || 'this step'}". They show on the habit card.</p>
            <Images ownerId={step.id} editable small />
            <Resources resources={d.resources.filter((x) => x.ownerId === step.id)} ownerId={step.id} />
          </div>
        {/if}
      </li>
    {/each}
  </ol>

  <div class="row">
    <button class="small" onclick={() => patch('routines', r, { steps: [...(r.steps ?? []), { id: newId(), name: '', detail: '' }] })}>
      + Add step
    </button>
    <button class="quiet small" onclick={() => (openExtras = !openExtras)} aria-expanded={openExtras}>
      Images, notes and links ({extrasCount(r.id)})
    </button>
    <span class="grow"></span>
    <button class="quiet small danger" onclick={deleteRoutine}>Delete routine</button>
  </div>
  {#if openExtras}
    <div class="extras stack">
      <p class="small muted">These show only on the habit card, not on the day view.</p>
      <Images ownerId={r.id} editable />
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

  .times {
    display: grid;
    gap: 0.3rem;
  }

  .steps {
    margin: 0;
    padding-left: 1.25rem;
    display: grid;
    gap: 0.35rem;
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

  .step-extras {
    flex-basis: 100%;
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
