<script>
  import { tip } from '../lib/tooltip.svelte.js'
  import { store, save, remove } from '../lib/store.svelte.js'
  import { checkinId, streak, routinesFor, timesOf, dayProgress, targetOf, countOf, slotsOf } from '../lib/logic.js'
  import { openCard } from '../lib/card.svelte.js'
  import RoutineChecklist from './RoutineChecklist.svelte'
  import ImageTile from './ImageTile.svelte'
  import { coverOf } from '../lib/imagestore.svelte.js'
  import { settings } from '../lib/settings.svelte.js'

  // readonly is for days in the future. You can see the plan but not mark it.
  // With timeSlot set, the card is one time of day of the habit ({ routine, time }). It has its own Done.
  // A slot with a routine shows only that routine. timeLabel names the time of day, for the All tab.
  let { habit, timeSlot = null, status, day, readonly = false, timeLabel = null } = $props()
  const routine = $derived(timeSlot?.routine ?? null)

  const d = $derived(store.data)
  const category = $derived(d.categories.find((c) => c.id === habit.categoryId))
  const days = $derived(streak(habit, d, day))
  // Routines with their own times have their own cards. The other routines show on the habit's card.
  const routines = $derived(
    routine ? [routine] : routinesFor(habit, d.routines, day).filter((r) => !slotsOf(habit, d).length || !timesOf(r, d).length),
  )
  const checkin = $derived(d.checkinByKey.get(checkinId(habit.id, day, routine?.id, timeSlot?.time)))
  const progress = $derived(timeSlot ? dayProgress(habit, day, d) : null)
  const finished = $derived(status === 'done' || status === 'backup')
  // With the setting on, the card shows one picture: the routine's for a routine card, or else the habit's.
  const picture = $derived(settings.showPictures ? ((routine && coverOf(routine.id, d.images)) ?? coverOf(habit.id, d.images)) : null)
  const streakTip = $derived(`Streak: ${days} ${days === 1 ? 'day' : 'days'}`)

  // A counter habit counts towards a target, for example 8 glasses. The count can go past the target.
  const target = $derived(targetOf(habit))
  const count = $derived(countOf(checkin))

  function mark(statusValue, backup, extra = {}) {
    save('checkins', {
      id: checkinId(habit.id, day, routine?.id, timeSlot?.time),
      habitId: habit.id,
      routineId: routine?.id ?? null,
      time: timeSlot?.time ?? null,
      date: day,
      status: statusValue,
      backup: backup ?? null,
      deleted: false,
      ...extra,
    })
  }

  function step(by) {
    const next = Math.max(0, count + by)
    if (next === 0) {
      if (checkin) remove('checkins', checkin)
      return
    }
    mark(next >= target ? 'done' : 'progress', null, { count: next })
  }
</script>

<article class={['habit card', { finished, pictured: !!picture }]} style:--tone={`var(--${category?.color ?? 'sage'})`}>
  <div class="main">
    <div class="top">
      <div>
        <p class="small muted cat">
          {category?.emoji} {category?.name ?? ''}{#if timeLabel}<span class="time"> · {timeLabel}</span>{/if}
        </p>
        <button class="quiet title" onclick={() => openCard(habit.id, day)} {@attach tip('Open card')}>
          <h3>{habit.name}{#if routine}<span class="slot"> · {routine.name}</span>{/if}{#if routine?.optional}<span class="optional"> optional</span>{/if}</h3>
        </button>
      </div>
      <div class="badges">
        {#if progress && progress.total > 1}
          <span class="times" {@attach tip(`${progress.done} of ${progress.total} times done`)}>{progress.done}/{progress.total}</span>
        {/if}
        <span class="streak" {@attach tip(streakTip)}>🔥 {days}</span>
      </div>
    </div>

    {#each routines as r (r.id)}
      <RoutineChecklist routine={r} {day} {readonly} collapsible />
    {/each}

    {#if target}
      <div class="counter">
        <div class="row">
          <button class="primary plus" onclick={() => step(1)} disabled={readonly}>+1{habit.unit ? ` ${habit.unit}` : ''}</button>
          <span class="count"><strong>{count}</strong> / {target}</span>
          <button class="quiet small" onclick={() => step(-1)} disabled={readonly || count === 0} aria-label="One less">−1</button>
        </div>
        <span class="bar"><span class="fill" style:width={`${Math.min(count / target, 1) * 100}%`}></span></span>
      </div>
    {/if}

    <div class="row actions">
      {#if finished}
        <span class="done-badge">✓ {status === 'backup' ? `Backup: ${checkin?.backup ?? ''}` : 'Done'}</span>
        <button class="quiet small" onclick={() => remove('checkins', checkin)}>undo</button>
      {:else if readonly}
        <span class="small muted">Planned</span>
      {:else}
        {#if !target}<button class="primary" onclick={() => mark('done')}>Done</button>{/if}
        {#each habit.backups ?? [] as b (b)}
          <button onclick={() => mark('backup', b)} {@attach tip('Counts for the streak')}>
            Backup: {b}
          </button>
        {/each}
        <span class="spacer"></span>
        <button class="quiet small skip" onclick={() => mark('skip')} {@attach tip('Skip today. The streak is kept.')}>Not today</button>
      {/if}
    </div>
  </div>
  {#if picture}
    <button class="picture" onclick={() => openCard(habit.id, day)} aria-label="Open card">
      <ImageTile image={picture} />
    </button>
  {/if}
</article>

<style>
  .habit {
    border-left: 6px solid var(--tone);
  }

  .pictured {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 1rem;
    align-items: start;
  }

  .main {
    min-width: 0;
  }

  .picture {
    --tile-h: 96px;
    width: 96px;
    padding: 0;
    border: none;
    border-radius: 12px;
    overflow: hidden;
    background: var(--surface-2);
  }

  /* A finished habit stays on the page so that its steps can be seen. It is lighter, so open habits stand out. */
  .finished {
    background: color-mix(in srgb, var(--surface) 60%, var(--bg));
    box-shadow: none;
  }

  .finished h3 {
    color: var(--muted);
  }

  .done-badge {
    color: var(--accent);
    font-weight: 600;
  }

  .spacer {
    flex: 1;
  }

  .top {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    align-items: start;
  }

  .cat {
    margin: 0;
  }

  .title {
    padding: 0;
    color: var(--text);
    text-align: left;
  }

  .title:hover h3 {
    color: var(--accent);
  }

  h3 {
    font-size: 1.25rem;
  }

  .slot {
    font-weight: 400;
  }

  .optional {
    font-size: 0.75rem;
    font-weight: 400;
    color: var(--muted);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 0 0.45rem;
    margin-left: 0.4rem;
    vertical-align: middle;
  }

  .badges {
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }

  .times {
    font-size: 0.85rem;
    color: var(--muted);
  }

  .streak {
    white-space: nowrap;
    background: var(--surface-2);
    border-radius: 999px;
    padding: 0.15rem 0.6rem;
    font-size: 0.9rem;
  }

  .actions {
    margin-top: 1rem;
  }

  /* The buttons of a habit use the colour of its category. */
  .habit .primary {
    background: var(--tone);
    border-color: var(--tone);
    color: var(--on-tone);
  }

  .habit .primary:hover {
    background: color-mix(in srgb, var(--tone) 85%, var(--text));
  }

  .actions button:not(.primary):not(.quiet) {
    border-color: color-mix(in srgb, var(--tone) 70%, var(--line));
  }

  .actions button:not(.primary):not(.quiet):hover {
    background: color-mix(in srgb, var(--tone) 20%, var(--surface));
    border-color: var(--tone);
  }

  /* "Not today" stays quiet, and turns into a soft red button on hover. */
  .skip:hover {
    color: #b0574a;
    background: color-mix(in srgb, #b0574a 12%, var(--surface));
    border-color: color-mix(in srgb, #b0574a 45%, var(--surface));
  }

  .counter {
    margin-top: 0.75rem;
    display: grid;
    gap: 0.4rem;
  }

  .plus {
    min-width: 5rem;
  }

  .counter button:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .count {
    min-width: 3.5rem;
    text-align: center;
    font-size: 1.1rem;
  }

  .bar {
    display: block;
    height: 8px;
    border-radius: 999px;
    background: var(--surface-2);
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: var(--tone);
  }
</style>
