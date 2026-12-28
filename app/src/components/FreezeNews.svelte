<script>
  import { freezeNews, closeFreezeNews } from '../lib/celebrate.svelte.js'
  import { settings } from '../lib/settings.svelte.js'

  // Tap anywhere on the message to close it before it goes away by itself.
  const habits = $derived(freezeNews.habits)
</script>

{#if habits.length}
  {#key freezeNews.id}
    <button class={['news', { still: !settings.animations }]} onclick={closeFreezeNews} aria-live="polite">
      <span class="ice" aria-hidden="true">🧊</span>
      {#if habits.length === 1}
        <strong>{habits[0].streak} days in a row!</strong>
        <span>You earned a streak freeze for {habits[0].name}.</span>
      {:else}
        <strong>You earned {habits.length} streak freezes!</strong>
        {#each habits as h, i (i)}<span>{h.name}: {h.streak} days in a row</span>{/each}
      {/if}
      <span class="small muted">A freeze keeps your streak safe on a day you miss.</span>
    </button>
  {/key}
{/if}

<style>
  .news {
    position: fixed;
    left: 50%;
    top: 40%;
    transform: translate(-50%, -50%);
    z-index: 210;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.3rem;
    width: min(22rem, calc(100vw - 2rem));
    padding: 1.25rem 1.5rem 1.4rem;
    border: 1px solid var(--line);
    border-radius: 20px;
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 12px 40px rgb(0 0 0 / 0.25);
    text-align: center;
    font: inherit;
    cursor: pointer;
    animation: news-in 4.2s ease forwards;
  }

  .ice {
    font-size: 6rem;
    line-height: 1.1;
    animation: ice-pop 0.9s cubic-bezier(0.2, 1.6, 0.4, 1) both;
  }

  strong {
    font-size: 1.3rem;
  }

  .still,
  .still .ice {
    animation: none;
  }

  @keyframes news-in {
    0% {
      opacity: 0;
      transform: translate(-50%, -45%) scale(0.9);
    }
    8%,
    88% {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.97);
    }
  }

  @keyframes ice-pop {
    0% {
      transform: scale(0.2) rotate(-25deg);
    }
    60% {
      transform: scale(1.15) rotate(8deg);
    }
    100% {
      transform: scale(1) rotate(0);
    }
  }
</style>
