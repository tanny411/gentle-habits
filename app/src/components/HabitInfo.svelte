<script>
  import { store } from '../lib/store.svelte.js'
  import { routinesFor, timesLabel } from '../lib/logic.js'
  import { daysList } from '../lib/dates.js'
  import Images from './Images.svelte'
  import Resources from './Resources.svelte'
  import RoutineChecklist from './RoutineChecklist.svelte'

  // Everything about a habit except its status: images, backups, routines with their steps, and notes.
  // The habit card and the habit page on Progress both show this.
  // checkable false shows routine steps as plain lists. The Progress page uses it, because it only shows information.
  let { habit, day, checkable = true } = $props()

  const d = $derived(store.data)
  const today = $derived(store.clock.day)
  const category = $derived(d.categories.find((c) => c.id === habit.categoryId))
  const routines = $derived(d.routines.filter((r) => r.habitId === habit.id))
  const onDay = $derived(new Set(routinesFor(habit, d.routines, day).map((r) => r.id)))
  const own = $derived(d.resources.filter((r) => r.ownerId === habit.id))
  const fromCategory = $derived(d.resources.filter((r) => r.ownerId === habit.categoryId))

  const timeName = (r) => (timesLabel(r, d) ? `${timesLabel(r, d)} · ` : '')

  const daysText = (list = []) => (list.length === 7 ? 'Every day' : list.length ? daysList(list, ', ') : 'No days')
</script>

<div class="info">
  <Images ownerId={habit.id} choosable />

  {#if habit.backups?.length}
    <section>
      <h3>Backup</h3>
      <p class="small">{habit.backups.join(' · ')}</p>
    </section>
  {/if}

  {#each routines as r (r.id)}
    <section>
      <h3>{r.name} <span class="small muted">· {timeName(r)}{daysText(r.days)}</span></h3>
      <!-- The heading already names the routine. Without steps, the list adds nothing. -->
      {#if r.steps?.length}
        <RoutineChecklist
          routine={r}
          {day}
          readonly={day > today}
          checkable={checkable && onDay.has(r.id)}
          notPlanned={checkable && !onDay.has(r.id)}
          details
        />
      {/if}
      <Images ownerId={r.id} choosable />
      {@render links(d.resources.filter((x) => x.ownerId === r.id))}
    </section>
  {/each}

  {#if own.length}
    <section>
      <h3>Notes</h3>
      <Resources resources={own} />
    </section>
  {/if}

  {#if fromCategory.length}
    <section>
      <h3>From {category?.name}</h3>
      <Resources resources={fromCategory} />
    </section>
  {/if}
</div>

{#snippet links(list)}
  {#if list.length}<Resources resources={list} />{/if}
{/snippet}

<style>
  .info {
    display: grid;
    gap: 1rem;
  }

  h3 {
    font-size: 1rem;
    margin-bottom: 0.25rem;
  }

  section p {
    margin: 0;
  }
</style>
