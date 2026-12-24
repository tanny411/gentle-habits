<script>
  import { tooltip } from '../lib/tooltip.svelte.js'

  let width = $state(0)
  // Keep the tooltip inside the window.
  const left = $derived(Math.min(Math.max(tooltip.x, 130), width - 130))
</script>

<svelte:window bind:innerWidth={width} onscroll={() => (tooltip.show = false)} />

{#if tooltip.show}
  <div class={['tooltip', { below: tooltip.below }]} style:left={`${left}px`} style:top={`${tooltip.y}px`} role="tooltip">
    {tooltip.text}
  </div>
{/if}

<style>
  .tooltip {
    position: fixed;
    z-index: 100;
    transform: translate(-50%, calc(-100% - 8px));
    max-width: 240px;
    padding: 0.45rem 0.7rem;
    border-radius: 10px;
    background: var(--text);
    color: var(--bg);
    font-size: 0.85rem;
    line-height: 1.35;
    pointer-events: none;
    box-shadow: 0 4px 16px rgb(0 0 0 / 15%);
  }

  .tooltip.below {
    transform: translate(-50%, 8px);
  }
</style>
