<script>
  import { store } from '../lib/store.svelte.js'
  import Images from './Images.svelte'
  import Resources from './Resources.svelte'

  // The images and notes of a habit, routine or step. They stay closed until you open them, so the editor stays short.
  // The panel has a border and no fill, because the habit editor and the routine pop-up have different backgrounds.
  // compact hides the button text on narrow screens, for rows that have little space.
  let { ownerId, name = '', choosable = false, compact = false } = $props()

  const d = $derived(store.data)
  const resources = $derived(d.resources.filter((x) => x.ownerId === ownerId))
  const count = $derived(d.images.filter((i) => i.ownerId === ownerId).length + resources.length)
  let open = $state(false)
</script>

<button
  class={['quiet', 'small', 'toggle', { has: count, compact }]}
  onclick={() => (open = !open)}
  aria-expanded={open}
  aria-label="Notes"
>
  <span aria-hidden="true">{open ? '▾' : '▸'} 📎</span>
  <span class="text">Notes</span>
  {#if count}<span class="count">{count}</span>{/if}
</button>

{#if open}
  <div class="extras stack">
    <Images {ownerId} editable {choosable} {name} />
    <Resources {resources} {ownerId} />
  </div>
{/if}

<style>
  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    justify-self: start;
    white-space: nowrap;
  }

  .has {
    color: var(--accent);
  }

  .count {
    border: 1px solid currentColor;
    border-radius: 999px;
    padding: 0 0.45rem;
    font-weight: 600;
  }

  .extras {
    grid-column: 1 / -1;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 0.75rem 1rem;
    color: var(--text);
  }

  @media (max-width: 640px) {
    .compact {
      gap: 0.15rem;
      padding-inline: 0.2rem;
    }

    .compact .text {
      display: none;
    }
  }
</style>
