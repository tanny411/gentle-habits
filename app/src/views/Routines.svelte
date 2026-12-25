<script>
  import { store, save, setOrder } from '../lib/store.svelte.js'
  import { newId } from '../lib/db.js'
  import RoutineEditor from '../components/RoutineEditor.svelte'
  import SortableList from '../components/SortableList.svelte'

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
  {#if d.routines.length}
    <SortableList items={d.routines} key={(r) => r.id} onreorder={(ids) => setOrder('routines', ids)}>
      {#snippet item(r)}<div class="card"><RoutineEditor routine={r} /></div>{/snippet}
    </SortableList>
  {:else}
    <p class="muted">No routines yet.</p>
  {/if}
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
