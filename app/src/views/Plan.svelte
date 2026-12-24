<script>
  import { store, save, remove } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import { addDays, shortLabel } from '../lib/dates.js'
  import { ALL, timesOf } from '../lib/logic.js'
  import { openPlan } from '../lib/plan.svelte.js'

  const d = $derived(store.data)
  const day = $derived(store.clock.day)

  const presets = [
    { key: 'today', label: 'Today', range: (t) => [t, t] },
    { key: 'tomorrow', label: 'Tomorrow', range: (t) => [addDays(t, 1), addDays(t, 1)] },
    { key: 'three', label: 'Next 3 days', range: (t) => [addDays(t, 1), addDays(t, 3)] },
    { key: 'week', label: 'Next 7 days', range: (t) => [addDays(t, 1), addDays(t, 7)] },
  ]

  let chosen = $state([])
  let preset = $state('tomorrow')
  let from = $state('')
  let to = $state('')
  let note = $state('')
  let message = $state('')

  // A preset fills the dates. You can then change the dates by hand.
  $effect(() => {
    const p = presets.find((x) => x.key === preset)
    if (p) [from, to] = p.range(day)
  })

  const everything = $derived(chosen.includes(ALL))

  function toggle(id) {
    chosen = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]
  }

  async function submit(e) {
    e.preventDefault()
    if (!chosen.length || !from || !to) return
    const [start, end] = from <= to ? [from, to] : [to, from]
    const ids = everything ? [ALL] : chosen
    for (const habitId of ids) {
      await save('skips', { id: newId(), habitId, from: start, to: end, note: note.trim() })
    }
    message = `Saved. ${ids.length === 1 ? 'This rest is' : 'These rests are'} planned.`
    chosen = []
    note = ''
  }

  const upcoming = $derived(d.skips.filter((s) => s.to >= day).sort((a, b) => a.from.localeCompare(b.from)))

  function habitName(id) {
    return id === ALL ? 'Everything' : (d.habits.find((h) => h.id === id)?.name ?? 'A deleted habit')
  }

  function range(s) {
    return s.from === s.to ? shortLabel(s.from) : `${shortLabel(s.from)} – ${shortLabel(s.to)}`
  }
</script>

<header class="head">
  <h1>Rest days</h1>
  <p class="muted">Choose what you will not do, and when. Rest days never break a streak.</p>
  <div class="quick"><button class="primary" onclick={openPlan}>🌙 Plan tomorrow</button></div>
</header>

<form class="card stack" onsubmit={submit}>
  <h2 class="h">1. What will you rest from?</h2>
  <div class="row">
    <button type="button" class={['chip', { on: everything }]} onclick={() => toggle(ALL)}>
      🌴 Everything
    </button>
  </div>
  {#if !everything}
    {#each [...d.groups, { id: null, emoji: '🕒', name: 'Any time' }] as g (g.id)}
      {const hs = $derived(d.habits.filter((h) => !h.hidden && (g.id ? timesOf(h, d).includes(g.id) : !timesOf(h, d).length)))}
      {#if hs.length}
        <div>
          <p class="small muted label">{g.emoji} {g.name}</p>
          <div class="row">
            {#each hs as h (h.id)}
              <button type="button" class={['chip', { on: chosen.includes(h.id) }]} onclick={() => toggle(h.id)}>
                {h.name}
              </button>
            {/each}
          </div>
        </div>
      {/if}
    {/each}
  {/if}

  <h2 class="h">2. When?</h2>
  <div class="row">
    {#each presets as p (p.key)}
      <button type="button" class={['chip', { on: preset === p.key }]} onclick={() => (preset = p.key)}>
        {p.label}
      </button>
    {/each}
  </div>
  <div class="row">
    <label class="field">From <input type="date" bind:value={from} oninput={() => (preset = '')} /></label>
    <label class="field">To <input type="date" bind:value={to} oninput={() => (preset = '')} /></label>
  </div>
  <label class="field">
    Note (optional)
    <input bind:value={note} placeholder="For example: travelling, sick, busy week" />
  </label>

  <div class="row">
    <button type="submit" class="primary" disabled={!chosen.length}>Plan rest</button>
    {#if message}<span class="small muted">{message}</span>{/if}
  </div>
</form>

<section class="stack list">
  <h2 class="h">Planned rest</h2>
  {#each upcoming as s (s.id)}
    <div class="card row item">
      <div class="grow">
        <strong>{habitName(s.habitId)}</strong>
        <span class="muted small"> · {range(s)}</span>
        {#if s.note}<p class="small muted note">{s.note}</p>{/if}
      </div>
      <button class="quiet small" onclick={() => remove('skips', s)}>Remove</button>
    </div>
  {:else}
    <p class="muted small">Nothing planned.</p>
  {/each}
</section>

<style>
  .quick {
    margin-top: 0.75rem;
  }

  .head {
    margin-bottom: 1.25rem;
  }

  .head p {
    margin: 0.25rem 0 0;
  }

  .h {
    font-size: 1rem;
  }

  .label {
    margin: 0 0 0.3rem;
  }

  .list {
    margin-top: 2rem;
  }

  .item {
    padding: 0.6rem 1rem;
  }

  .grow {
    flex: 1;
  }

  .note {
    margin: 0;
  }

  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
</style>
