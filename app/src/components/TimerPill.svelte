<script>
  import { timer, remaining, pauseTimer, resumeTimer, stopTimer, formatTime } from '../lib/timer.svelte.js'

  // The running step timer. It stays at the bottom of the screen, also when you scroll or close the routine.
  const a = $derived(timer.active)
  const left = $derived.by(() => {
    timer.now
    return remaining()
  })
</script>

{#if a}
  <div class="pill" role="timer" aria-live="off">
    <span class="ring" style:--p={1 - left / a.total} aria-hidden="true"></span>
    <span class="name">{a.name}</span>
    <strong class="time">{formatTime(left)}</strong>
    {#if a.paused}
      <button class="quiet small" onclick={resumeTimer}>Resume</button>
    {:else}
      <button class="quiet small" onclick={pauseTimer}>Pause</button>
    {/if}
    <button class="quiet small" onclick={stopTimer} aria-label="Stop the timer">✕</button>
  </div>
{/if}

<style>
  .pill {
    position: fixed;
    left: 50%;
    bottom: 1.25rem;
    transform: translateX(-50%);
    z-index: 150;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    max-width: calc(100vw - 32px);
    padding: 0.4rem 0.6rem 0.4rem 0.5rem;
    border-radius: 999px;
    background: var(--surface);
    border: 1px solid var(--line);
    box-shadow: 0 8px 28px rgb(0 0 0 / 15%);
  }

  .ring {
    width: 1.6rem;
    height: 1.6rem;
    flex: none;
    border-radius: 50%;
    background: conic-gradient(var(--accent) calc(var(--p) * 360deg), var(--surface-2) 0);
  }

  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 14rem;
  }

  .time {
    font-variant-numeric: tabular-nums;
    min-width: 3rem;
    text-align: right;
  }
</style>
