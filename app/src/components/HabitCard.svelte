<script>
  import { tip } from '../lib/tooltip.svelte.js'
  import { store, save, patch, remove } from '../lib/store.svelte.js'
  import { checkinId, streak, routinesFor, timesOf, dayProgress, targetOf, countOf, slotsOf, isMood } from '../lib/logic.js'
  import { MOODS, moodOf } from '../lib/mood.js'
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

  // A mood habit: a chosen face saves the mood and makes the day done. The note is kept when the mood changes.
  // An undone check-in is only marked as deleted. Its old note is not shown again.
  const mood = $derived(isMood(habit))
  const moodNow = $derived(checkin && !checkin.deleted && checkin.status === 'done' ? moodOf(checkin.mood) : null)
  function pickMood(value) {
    if (checkin) patch('checkins', checkin, (cur) => ({ status: 'done', mood: value, backup: null, note: cur.deleted ? '' : (cur.note ?? ''), deleted: false }))
    else mark('done', null, { mood: value, note: '' })
  }
  function setNote(text) {
    if (checkin) patch('checkins', checkin, { note: text.trim() })
  }

  function setCount(next) {
    if (next === 0) {
      if (checkin) remove('checkins', checkin)
      return
    }
    mark(next >= target ? 'done' : 'progress', null, { count: next })
  }

  // Press and hold repeats the step. It waits a moment first, then goes faster.
  // The value is kept here, because the saved count updates a moment after each save.
  // Holding +1 stops at the target. A new press can still go past it.
  function repeat(by) {
    return (button) => {
      let timer = null
      let value = 0
      const stop = () => {
        clearTimeout(timer)
        timer = null
      }
      function tick(wait) {
        value = Math.max(0, value + by)
        setCount(value)
        if (value === 0 || (by > 0 && value === target)) return stop()
        timer = setTimeout(() => tick(wait > 150 ? 150 : Math.max(60, wait * 0.9)), wait)
      }
      function start(e) {
        if (e.button !== 0 || button.disabled) return
        e.preventDefault()
        stop()
        value = count
        tick(450)
      }
      // A click from the keyboard has detail 0. A pointer click was already counted by start.
      const keyClick = (e) => e.detail === 0 && setCount(Math.max(0, count + by))
      const noMenu = (e) => e.preventDefault()
      button.addEventListener('pointerdown', start)
      button.addEventListener('click', keyClick)
      button.addEventListener('contextmenu', noMenu)
      // The button can become disabled while it is held. Then it gets no pointer events, so the window listens too.
      for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, stop)
      button.addEventListener('pointerleave', stop)
      return () => {
        stop()
        button.removeEventListener('pointerdown', start)
        button.removeEventListener('click', keyClick)
        button.removeEventListener('contextmenu', noMenu)
        button.removeEventListener('pointerleave', stop)
        for (const type of ['pointerup', 'pointercancel', 'blur']) window.removeEventListener(type, stop)
      }
    }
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
          <button class="primary plus hold" {@attach repeat(1)} disabled={readonly} {@attach tip('Press and hold to add more')}>+1{habit.unit ? ` ${habit.unit}` : ''}</button>
          <span class="count"><strong>{count}</strong> / {target}</span>
          <button class="quiet small hold" {@attach repeat(-1)} disabled={readonly || count === 0} aria-label="One less">−1</button>
        </div>
        <span class="bar"><span class="fill" style:width={`${Math.min(count / target, 1) * 100}%`}></span></span>
      </div>
    {/if}

    {#if mood}
      <div class="mood">
        <div class="faces" role="radiogroup" aria-label="Mood">
          {#each MOODS as m (m.value)}
            <button
              type="button"
              role="radio"
              aria-checked={moodNow?.value === m.value}
              class={['face', { on: moodNow?.value === m.value }]}
              disabled={readonly}
              onclick={() => pickMood(m.value)}
              aria-label={m.label}
              {@attach tip(m.label)}
            >
              <span class="emoji" aria-hidden="true">{m.face}</span>
              <span class="small">{m.label}</span>
            </button>
          {/each}
        </div>
        {#if moodNow}
          <textarea
            class="note"
            rows="2"
            value={checkin.note ?? ''}
            placeholder="Why do you feel this way? (optional)"
            aria-label="Why do you feel this way?"
            onchange={(e) => setNote(e.target.value)}
          ></textarea>
        {/if}
      </div>
    {/if}

    <div class="row actions">
      {#if finished}
        <span class="done-badge">✓ {status === 'backup' ? `Backup: ${checkin?.backup ?? ''}` : moodNow ? `${moodNow.face} ${moodNow.label}` : 'Done'}</span>
        <button class="quiet small" onclick={() => remove('checkins', checkin)}>undo</button>
      {:else if readonly}
        <span class="small muted">Planned</span>
      {:else}
        {#if !target && !mood}<button class="primary" onclick={() => mark('done')}>Done</button>{/if}
        {#each mood ? [] : (habit.backups ?? []) as b (b)}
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

  .mood {
    display: grid;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }

  /* Five equal columns, so that the faces fit in one row on a phone. */
  .faces {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.35rem;
  }

  .face {
    display: grid;
    justify-items: center;
    gap: 0.1rem;
    padding: 0.4rem 0.1rem;
    border-radius: 12px;
    color: var(--muted);
  }

  .face .emoji {
    font-size: 1.6rem;
    line-height: 1.2;
  }

  .face.on {
    background: color-mix(in srgb, var(--tone) 25%, transparent);
    border-color: var(--tone);
    color: var(--text);
  }

  .face:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .note {
    width: 100%;
    resize: vertical;
    font: inherit;
  }

  /* A long press on a phone must not select text or open a menu. */
  .hold {
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    touch-action: manipulation;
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
