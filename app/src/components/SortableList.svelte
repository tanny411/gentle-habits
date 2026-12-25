<script>
  import { flip } from 'svelte/animate'

  // A list that you can put in order by dragging the ⠿ handle. It works with a mouse and with touch.
  // On the handle, the up and down arrow keys also move an item.
  // onreorder receives the item IDs in the new order. The list does not save the order itself.
  // inline puts the handle at the start of each row, for lists inside a card. gap is the space between items.
  let { items, key, item, onreorder, disabled = false, inline = false, gap = '0.75rem' } = $props()

  let dragging = $state(null)
  // The order during a drag, and until the saved order comes back from the database.
  let pending = $state(null)
  const els = {}
  // Each drag gets a number. A late reset from an earlier drag does not change a newer one.
  let token = 0

  const ids = $derived(items.map(key))
  const shown = $derived(pending ? pending.map((id) => items.find((x) => key(x) === id)).filter(Boolean) : items)

  $effect(() => {
    if (pending && !dragging && pending.join() === ids.join()) pending = null
  })

  function start(e, id) {
    if (disabled) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragging = id
    token++
    pending = [...ids]
  }

  function move(e) {
    if (!dragging) return
    // The new place is before the first other item whose middle is below the pointer.
    const others = pending.filter((x) => x !== dragging)
    let target = others.length
    for (let i = 0; i < others.length; i++) {
      const r = els[others[i]]?.getBoundingClientRect()
      if (r && e.clientY < r.top + r.height / 2) {
        target = i
        break
      }
    }
    others.splice(target, 0, dragging)
    if (others.join() !== pending.join()) pending = others
  }

  function end() {
    if (!dragging) return
    dragging = null
    if (pending.join() === ids.join()) pending = null
    else commit(pending)
  }

  function commit(order) {
    pending = order
    onreorder(order)
    // If the saved order does not come back, show the stored order again.
    const mine = ++token
    setTimeout(() => {
      if (mine === token && !dragging) pending = null
    }, 1500)
  }

  function keydown(e, id) {
    const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!by || disabled) return
    e.preventDefault()
    const from = ids.indexOf(id)
    const to = from + by
    if (to < 0 || to >= ids.length) return
    const next = [...ids]
    ;[next[from], next[to]] = [next[to], next[from]]
    commit(next)
  }
</script>

<div class={['list', { inline }]} style:gap>
  {#each shown as it (key(it))}
    {const id = $derived(key(it))}
    <div class={['entry', { dragging: dragging === id }]} bind:this={els[id]} animate:flip={{ duration: 150 }}>
      {#if !disabled}
        <button
          class="handle"
          aria-label="Drag to change the order. You can also use the up and down arrow keys."
          onpointerdown={(e) => start(e, id)}
          onpointermove={move}
          onpointerup={end}
          onpointercancel={end}
          onkeydown={(e) => keydown(e, id)}
        >⠿</button>
      {/if}
      <div class="content">{@render item(it)}</div>
    </div>
  {/each}
</div>

<style>
  .list {
    display: grid;
  }

  .inline .entry {
    display: flex;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .inline .content {
    flex: 1;
    min-width: 0;
  }

  .entry {
    position: relative;
  }

  .entry.dragging {
    z-index: 2;
    opacity: 0.85;
  }

  .entry.dragging .content {
    box-shadow: 0 8px 24px rgb(0 0 0 / 15%);
    border-radius: var(--radius);
  }

  .handle {
    position: absolute;
    top: 0.6rem;
    left: -1.9rem;
    width: 1.6rem;
    padding: 0.2rem 0;
    border: none;
    background: transparent;
    color: var(--muted);
    cursor: grab;
    touch-action: none;
    font-size: 1.1rem;
    line-height: 1;
    opacity: 0.5;
  }

  .inline .handle {
    position: static;
    flex: none;
    width: 1.2rem;
    padding-top: 0.55rem;
  }

  .entry:hover .handle,
  .handle:focus-visible {
    opacity: 1;
  }

  .entry.dragging .handle {
    cursor: grabbing;
  }

  /* On narrow screens there is no space to the left, so the handle goes inside the card. */
  @media (max-width: 980px) {
    .list:not(.inline) .handle {
      left: auto;
      right: 0.4rem;
      top: auto;
      bottom: 0.5rem;
      opacity: 0.8;
    }
  }
</style>
