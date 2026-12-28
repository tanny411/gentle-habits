<script>
  import { store } from './lib/store.svelte.js'
  import { fileSync, allowAccess } from './lib/filesync.svelte.js'
  import { imageDir, allowImageDir } from './lib/imagestore.svelte.js'
  import Today from './views/Today.svelte'
  import Data from './views/Data.svelte'
  import Setup from './views/Setup.svelte'
  import Progress from './views/Progress.svelte'
  import Tooltip from './components/Tooltip.svelte'
  import HabitSheet from './components/HabitSheet.svelte'
  import Celebration from './components/Celebration.svelte'
  import FreezeNews from './components/FreezeNews.svelte'
  import TimerPill from './components/TimerPill.svelte'
  import PlanTomorrow from './components/PlanTomorrow.svelte'
  import DayDetail from './components/DayDetail.svelte'
  import Settings from './views/Settings.svelte'

  const tabs = [
    { key: 'today', label: 'Today', view: Today },
    { key: 'progress', label: 'Progress', view: Progress },
    { key: 'habits', label: 'Habits', view: Setup },
    { key: 'data', label: 'Your data', view: Data },
    { key: 'settings', label: 'Settings', view: Settings },
  ]

  // Routines and Rest days are pages inside the Habits tab. Their own addresses open those pages.
  const moved = { routines: 'routines', plan: 'rest' }

  // The address is '#tab' or '#tab/param', for example '#progress/hab-read'.
  function fromHash() {
    const [key, param = null] = location.hash.slice(1).split('/')
    if (moved[key]) return { key: 'habits', param: moved[key] }
    return tabs.some((t) => t.key === key) ? { key, param } : { key: 'today', param: null }
  }

  let route = $state(fromHash())
  const current = $derived(route.key)
  const View = $derived(tabs.find((t) => t.key === current).view)
</script>

<svelte:window onhashchange={() => (route = fromHash())} />
<Tooltip />
{#if store.data.ready}<HabitSheet /><PlanTomorrow /><DayDetail />{/if}
<Celebration />
<FreezeNews />
<TimerPill />

<div class="shell">
  <nav aria-label="Main">
    <span class="brand">🌿 Gentle Habits</span>
    <div class="tabs">
      {#each tabs as t (t.key)}
        <a href={'#' + t.key} class={{ active: current === t.key }}>{t.label}</a>
      {/each}
    </div>
  </nav>

  {#if fileSync.status === 'demo'}
    <div class="banner row">
      <span>Demo mode with made-up data. Your real data is not touched.</span>
      <a href="./">Leave demo</a>
    </div>
  {:else if fileSync.status === 'needs-permission'}
    <div class="banner row">
      <span>Chrome needs your OK to keep saving to <strong>{fileSync.name}</strong>.</span>
      <button class="primary small" onclick={allowAccess}>Allow</button>
    </div>
  {:else if fileSync.status === 'error'}
    <div class="banner row">
      <span>Your data file has a problem: {fileSync.error}</span>
      <a href="#data">Fix it</a>
    </div>
  {:else if fileSync.status === 'none' && current !== 'data'}
    <div class="banner row">
      <span>Your data is only in this browser.</span>
      <a href="#data">Save it to a file</a>
    </div>
  {/if}

  {#if imageDir.status === 'needs-permission' && fileSync.status !== 'needs-permission'}
    <div class="banner row">
      <span>Chrome needs your OK to use the images folder <strong>{imageDir.name}</strong>.</span>
      <button class="primary small" onclick={allowImageDir}>Allow</button>
    </div>
  {/if}

  <main>
    {#if store.data.ready}
      <View param={route.param} />
    {:else}
      <p class="muted">Loading…</p>
    {/if}
  </main>
</div>

<style>
  .shell {
    max-width: 900px;
    margin: 0 auto;
    padding: 1rem 16px 4rem;
  }

  nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    margin-bottom: 1.5rem;
  }

  .brand {
    font-weight: 600;
  }

  .tabs {
    display: flex;
    gap: 0.25rem;
    flex-wrap: wrap;
  }

  .tabs a {
    text-decoration: none;
    color: var(--muted);
    padding: 0.35rem 0.8rem;
    border-radius: 999px;
    font-size: 0.95rem;
  }

  .tabs a:hover {
    color: var(--text);
  }

  .banner {
    justify-content: space-between;
    background: var(--surface-2);
    border-radius: 12px;
    padding: 0.6rem 1rem;
    margin-bottom: 1.25rem;
    font-size: 0.95rem;
  }

  .tabs a.active {
    background: var(--accent-soft);
    color: var(--text);
  }

  /* On a phone the tabs stay in one row, and the row scrolls sideways. */
  @media (max-width: 640px) {
    nav {
      margin-bottom: 1rem;
    }

    .tabs {
      flex-wrap: nowrap;
      overflow-x: auto;
      width: 100%;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }

    .tabs a {
      white-space: nowrap;
      flex: none;
    }
  }
</style>
