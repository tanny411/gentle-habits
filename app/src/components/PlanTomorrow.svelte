<script>
  import { store, save, remove } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import { addDays, longLabel } from '../lib/dates.js'
  import { ALL, isScheduled, planFor, timesLabel } from '../lib/logic.js'
  import { plan, closePlan, markPlanned } from '../lib/plan.svelte.js'

  // A quick plan for tomorrow: tap what you will rest from. Rest days never break a streak.
  // Only rests for tomorrow alone are changed here. Longer rests are shown but are changed on the Rest days page.
  const d = $derived(store.data)
  const tomorrow = $derived(addDays(store.clock.day, 1))
  const habits = $derived(d.habits.filter((h) => !h.hidden && isScheduled(h, tomorrow)))

  const oneDay = (s) => s.from === tomorrow && s.to === tomorrow
  const singleFor = (habitId) => d.skips.find((s) => s.habitId === habitId && oneDay(s))
  // A rest that covers tomorrow but also other days.
  const longerFor = (habitId) => {
    const s = planFor(d.skips, habitId, tomorrow)
    return s && !oneDay(s) ? s : null
  }

  let resting = $state(new Set())
  let restAll = $state(false)
  let note = $state('')

  let dialog
  $effect(() => {
    if (plan.open && !dialog.open) {
      resting = new Set(habits.filter((h) => singleFor(h.id)).map((h) => h.id))
      restAll = !!singleFor(ALL)
      note = ''
      dialog.showModal()
    }
    if (!plan.open && dialog.open) dialog.close()
  })

  function toggle(id) {
    const next = new Set(resting)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    resting = next
  }

  async function finish() {
    const text = note.trim() || 'Planned the evening before'
    const all = singleFor(ALL)
    if (restAll && !all) await save('skips', { id: newId(), habitId: ALL, from: tomorrow, to: tomorrow, note: text })
    if (!restAll && all) await remove('skips', all)
    for (const h of habits) {
      if (longerFor(h.id)) continue
      const own = singleFor(h.id)
      if (resting.has(h.id) && !own) await save('skips', { id: newId(), habitId: h.id, from: tomorrow, to: tomorrow, note: text })
      if (!resting.has(h.id) && own) await remove('skips', own)
    }
    markPlanned(tomorrow)
    dialog.close()
  }
</script>

<dialog bind:this={dialog} onclose={closePlan} onclick={(e) => e.target === dialog && dialog.close()}>
  {#if plan.open}
    <div class="body">
      <div class="row top">
        <div>
          <h2>Plan tomorrow</h2>
          <p class="small muted">{longLabel(tomorrow)}</p>
        </div>
        <button class="quiet close" onclick={() => dialog.close()} aria-label="Close">✕</button>
      </div>

      <p class="small">Tap anything you will rest from tomorrow. Rest days never break a streak.</p>

      <label class={['all', { on: restAll }]}>
        <input type="checkbox" bind:checked={restAll} />
        <span>🌴 Rest from everything tomorrow</span>
      </label>

      {#if !restAll}
        <ul class="list">
          {#each habits as h (h.id)}
            {const longer = $derived(longerFor(h.id))}
            <li>
              <button class={['habit', { rest: resting.has(h.id) || longer }]} onclick={() => toggle(h.id)} disabled={!!longer}>
                <span class="name">{h.name}</span>
                <span class="small muted">{timesLabel(h, d) || '🕒 Any time'}</span>
                <span class="state small">{longer ? `Resting (${longer.note || 'planned'})` : resting.has(h.id) ? 'Resting' : 'Doing'}</span>
              </button>
            </li>
          {:else}
            <li class="small muted">Nothing is planned for tomorrow.</li>
          {/each}
        </ul>
      {/if}

      <label class="field">
        Note (optional)
        <input bind:value={note} placeholder="For example: busy day, travelling" />
      </label>

      <div class="row end">
        <span class="small muted">{restAll ? 'Everything rests tomorrow.' : `${habits.length - resting.size} to do, ${resting.size} resting`}</span>
        <span class="grow"></span>
        <button class="primary" onclick={finish}>Done</button>
      </div>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    border: none;
    padding: 0;
    width: min(560px, calc(100vw - 32px));
    max-height: calc(100vh - 48px);
    border-radius: 20px;
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 12px 48px rgb(0 0 0 / 20%);
  }

  dialog::backdrop {
    background: rgb(30 35 32 / 45%);
  }

  .body {
    display: grid;
    gap: 0.9rem;
    padding: 1.25rem 1.5rem;
  }

  .top {
    justify-content: space-between;
    align-items: start;
  }

  h2 {
    font-size: 1.25rem;
  }

  p {
    margin: 0;
  }

  .close {
    padding: 0.2rem 0.5rem;
  }

  .all {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    padding: 0.6rem 0.9rem;
    border-radius: 12px;
    border: 1px solid var(--line);
    cursor: pointer;
  }

  .all.on {
    background: var(--accent-soft);
    border-color: var(--accent);
  }

  .all input {
    accent-color: var(--accent);
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.4rem;
  }

  .habit {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 0.75rem;
    align-items: center;
    text-align: left;
    border-radius: 12px;
    padding: 0.55rem 0.9rem;
  }

  .habit .state {
    color: var(--accent);
    font-weight: 600;
  }

  .habit.rest {
    background: var(--surface-2);
    border-style: dashed;
  }

  .habit.rest .name {
    color: var(--muted);
    text-decoration: line-through;
    text-decoration-color: var(--line);
  }

  .habit.rest .state {
    color: var(--muted);
  }

  .habit:disabled {
    cursor: default;
  }

  .end {
    border-top: 1px solid var(--line);
    padding-top: 0.75rem;
  }

  .grow {
    flex: 1;
  }
</style>
