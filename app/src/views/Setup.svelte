<script>
  import Habits from './Habits.svelte'
  import Routines from './Routines.svelte'
  import Plan from './Plan.svelte'

  // The Habits tab holds three pages: habits, routines and rest days.
  // The address is '#habits', '#habits/routines' or '#habits/rest'. Any other value is a habit ID for the editor.
  let { param = null } = $props()

  const pages = [
    { key: 'habits', label: 'Habits', href: '#habits' },
    { key: 'routines', label: 'Routines', href: '#habits/routines' },
    { key: 'rest', label: 'Rest days', href: '#habits/rest' },
  ]
  const page = $derived(param === 'routines' || param === 'rest' ? param : 'habits')
</script>

<nav class="sub row" aria-label="Habits pages">
  {#each pages as p (p.key)}
    <a href={p.href} class={['chip', { on: page === p.key }]} aria-current={page === p.key ? 'page' : undefined}>{p.label}</a>
  {/each}
</nav>

{#if page === 'routines'}
  <Routines />
{:else if page === 'rest'}
  <Plan />
{:else}
  <Habits {param} />
{/if}

<style>
  .sub {
    margin-bottom: 1.25rem;
    gap: 0.4rem;
  }

  .chip {
    text-decoration: none;
    color: var(--text);
    border: 1px solid var(--line);
    padding: 0.3rem 0.9rem;
  }
</style>
