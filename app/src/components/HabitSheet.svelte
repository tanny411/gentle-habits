<script>
  import { store } from '../lib/store.svelte.js'
  import { card, closeCard } from '../lib/card.svelte.js'
  import { streak, dayProgress, timesLabel } from '../lib/logic.js'
  import { WEEKDAYS, shortLabel } from '../lib/dates.js'
  import { tip } from '../lib/tooltip.svelte.js'
  import HabitInfo from './HabitInfo.svelte'

  // The full card of one habit: images, backups, routines, notes and links.
  // The day view shows only the short form of a habit. This card shows everything.
  const d = $derived(store.data)
  const habit = $derived(card.habitId ? d.habits.find((h) => h.id === card.habitId) : null)
  const day = $derived(card.day ?? store.clock.day)
  const today = $derived(store.clock.day)

  const category = $derived(habit && d.categories.find((c) => c.id === habit.categoryId))
  const times = $derived(habit ? timesLabel(habit, d) || '🕒 Any time' : '')
  const days = $derived(habit ? streak(habit, d, today) : 0)
  const progress = $derived(habit ? dayProgress(habit, day, d) : null)
  const status = $derived(progress?.status)
  const statusText = $derived(progress && progress.total > 1 && status === 'open' ? `${progress.done} of ${progress.total} times done` : STATUS[status])

  let dialog
  $effect(() => {
    if (habit && !dialog.open) dialog.showModal()
    if (!habit && dialog.open) dialog.close()
  })

  const daysText = (list = []) => (list.length === 7 ? 'Every day' : list.length ? list.map((n) => WEEKDAYS[n]).join(', ') : 'No days')
  const STATUS = { done: '✓ Done', backup: '✓ Backup done', open: 'Not done yet', off: 'Rest day' }
</script>

<dialog bind:this={dialog} onclose={closeCard} onclick={(e) => e.target === dialog && dialog.close()}>
  {#if habit}
    <article class="sheet" style:--tone={`var(--${category?.color ?? 'sage'})`}>
      <header>
        <div>
          <p class="small muted">{category?.emoji ?? ''} {category?.name ?? 'No category'} · {times}</p>
          <h2>{habit.name}</h2>
          <p class="small muted">
            {daysText(habit.days)} · {shortLabel(day)}: {day > today ? 'planned' : statusText}
          </p>
        </div>
        <div class="right">
          <span class="streak" {@attach tip(`Streak: ${days} days in a row, up to today. Rest days do not break it.`)}>🔥 {days}</span>
          <button class="quiet close" onclick={() => dialog.close()} aria-label="Close">✕</button>
        </div>
      </header>

      <HabitInfo {habit} {day} />

      <footer class="row">
        <a href={`#progress/${habit.id}`} onclick={() => dialog.close()}>See progress</a>
        <a href={`#habits/${habit.id}`} onclick={() => dialog.close()}>Edit habit</a>
        <span class="grow"></span>
        <button onclick={() => dialog.close()}>Close</button>
      </footer>
    </article>
  {/if}
</dialog>

<style>
  dialog {
    border: none;
    padding: 0;
    width: min(640px, calc(100vw - 32px));
    max-height: calc(100vh - 48px);
    border-radius: 20px;
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 12px 48px rgb(0 0 0 / 20%);
  }

  dialog::backdrop {
    background: rgb(30 35 32 / 45%);
  }

  .sheet {
    border-top: 8px solid var(--tone);
    padding: 1.25rem 1.5rem 1rem;
    display: grid;
    gap: 1rem;
  }

  header {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    align-items: start;
  }

  header p {
    margin: 0.1rem 0;
  }

  h2 {
    font-size: 1.5rem;
  }

  .right {
    display: flex;
    gap: 0.25rem;
    align-items: center;
  }

  .streak {
    white-space: nowrap;
    background: var(--surface-2);
    border-radius: 999px;
    padding: 0.15rem 0.6rem;
  }

  .close {
    padding: 0.2rem 0.5rem;
  }

  footer {
    border-top: 1px solid var(--line);
    padding-top: 0.75rem;
  }

  .grow {
    flex: 1;
  }
</style>
