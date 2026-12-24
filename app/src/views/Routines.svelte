<script>
  import { store, save } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import RoutineEditor from '../components/RoutineEditor.svelte'

  const d = $derived(store.data)

  function addRoutine() {
    save('routines', {
      id: newId(),
      name: 'New routine',
      habitId: null,
      days: [0, 1, 2, 3, 4, 5, 6],
      steps: [],
      order: Math.max(0, ...d.routines.map((r) => r.order ?? 0)) + 1,
    })
  }
</script>

<header class="head">
  <h1>Routines</h1>
  <p class="muted">
    A routine is a list of steps for chosen days. For example a skincare routine, a wind-down before bed or a workout.
    Link it to a habit, and on those days the steps show on that habit's card.
  </p>
</header>

<section class="stack">
  {#each d.routines as r (r.id)}
    <div class="card"><RoutineEditor routine={r} /></div>
  {:else}
    <p class="muted">No routines yet.</p>
  {/each}
  <div><button onclick={addRoutine}>+ Add routine</button></div>
</section>

<style>
  .head {
    margin-bottom: 1.25rem;
  }

  .head p {
    margin: 0.25rem 0 0;
  }
</style>
