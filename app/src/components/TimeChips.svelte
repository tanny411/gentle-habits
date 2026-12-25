<script>
  import { store } from '../lib/store.svelte.js'
  import { timesOf } from '../lib/logic.js'

  // Pick zero or more times of day. emptyLabel is the chip for "no time", for example "Any time".
  // With single set, a new choice replaces the old one. onchange receives the new list of time IDs.
  let { record, emptyLabel, onchange, disabled = false, single = false } = $props()

  const d = $derived(store.data)
  const selected = $derived(timesOf(record, d))

  function toggle(id) {
    if (single) return onchange(selected.includes(id) ? [] : [id])
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]
    // Keep the order of the times of day, so that the list is the same on every device.
    onchange(d.groups.map((g) => g.id).filter((x) => next.includes(x)))
  }
</script>

<div class="row" role="group">
  <button type="button" class={['chip', { on: !selected.length }]} onclick={() => onchange([])} {disabled}>{emptyLabel}</button>
  {#each d.groups as g (g.id)}
    <button type="button" class={['chip', { on: selected.includes(g.id) }]} onclick={() => toggle(g.id)} {disabled}>
      {g.emoji} {g.name}
    </button>
  {/each}
  {#if !d.groups.length}
    <span class="small muted">There are no times of day yet. Add them under "Times of day" on the <a href="#habits">Habits</a> page.</span>
  {/if}
</div>

<style>
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
</style>
