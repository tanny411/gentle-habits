<script>
  import { tip } from '../lib/tooltip.svelte.js'
  import { store, remove, reorder } from '../lib/store.svelte.js'
  import { longLabel, addDays, weekday } from '../lib/dates.js'
  import { currentGroupId, dayStatus, slotStatus, slotsOf, slotsOn, slotId, timesOf, sortKey, isScheduled, planFor, checkinId } from '../lib/logic.js'
  import HabitCard from '../components/HabitCard.svelte'
  import RoutineChecklist from '../components/RoutineChecklist.svelte'
  import SortableList from '../components/SortableList.svelte'

  // The address can name a day, for example '#today/2026-12-20'. Without a day, the page shows today.
  let { param = null } = $props()

  const d = $derived(store.data)
  const today = $derived(store.clock.day)
  const day = $derived(/^\d{4}-\d{2}-\d{2}$/.test(param ?? '') ? param : today)
  const isToday = $derived(day === today)
  const future = $derived(day > today)

  function readSetting(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
      return fallback
    }
  }
  function writeSetting(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {}
  }

  let oneAtATime = $state(readSetting('oneAtATime', true))
  $effect(() => writeSetting('oneAtATime', oneAtATime))

  function go(n) {
    const target = addDays(day, n)
    location.hash = target === today ? '#today' : `#today/${target}`
  }

  let picker
  function openPicker() {
    try {
      picker.showPicker()
    } catch {
      picker.focus()
    }
  }
  function pick(e) {
    const value = e.target.value
    if (value) location.hash = value === today ? '#today' : `#today/${value}`
  }

  // An item is a habit, or one time slot of a habit. A slot has its own Done.
  // time is a time-of-day group ID, or null for a habit that has no time.
  const items = $derived.by(() => {
    const out = []
    for (const h of d.habits) {
      if (h.hidden) continue
      if (slotsOf(h, d).length) {
        for (const sl of slotsOn(h, day, d)) {
          const record = sl.routine ?? h
          out.push({ id: slotId(sl, h), habit: h, slot: sl, time: sl.time, status: slotStatus(h, day, d, sl), key: sortKey(record, sl.time, d.groups, true) })
        }
      } else {
        const time = timesOf(h, d)[0] ?? null
        out.push({ id: h.id, habit: h, slot: null, time, status: dayStatus(h, day, d), key: sortKey(h, time, d.groups, false) })
      }
    }
    return out.sort((x, y) => x.key - y.key)
  })

  function summarize(list) {
    const active = list.filter((x) => x.status !== 'off')
    return {
      active,
      open: active.filter((x) => x.status === 'open'),
      finished: active.filter((x) => x.status !== 'open'),
      resting: list.filter((x) => x.status === 'off'),
      done: active.filter((x) => x.status !== 'open').length,
    }
  }

  const sections = $derived(d.groups.map((g) => ({ group: g, ...summarize(items.filter((x) => x.time === g.id)) })))
  // A habit without a time shows on every time-of-day tab.
  const anytime = $derived(summarize(items.filter((x) => x.time === null)))
  const everything = $derived(summarize(items))

  // The tab is a group ID or ALL_TAB. It starts at the current time of day.
  // The choice stays when you move to another day.
  const ALL_TAB = 'all'
  const nowGroupId = $derived(currentGroupId(d.groups, store.clock.minutes))
  let picked = $state(null)
  const tab = $derived(picked === ALL_TAB || d.groups.some((g) => g.id === picked) ? picked : nowGroupId)
  const focus = $derived(sections.find((s) => s.group.id === tab))

  function timeLabel(time) {
    const g = d.groups.find((x) => x.id === time)
    return g ? `${g.emoji} ${g.name}` : '🕒 Any time'
  }

  // Routines with no visible habit show in their own list at the end of the day.
  const looseRoutines = $derived(
    d.routines.filter((r) => {
      const h = d.habits.find((x) => x.id === r.habitId)
      return (!h || h.hidden) && (r.days ?? []).includes(weekday(day))
    }),
  )

  function restReason(habit, slot) {
    const c = d.checkinByKey.get(checkinId(habit.id, day, slot?.routine?.id, slot?.time))
    if (c && !c.deleted && c.status === 'skip') return { text: 'not today', undo: c }
    if (!isScheduled(habit, day)) return { text: 'not scheduled' }
    const plan = planFor(d.skips, habit.id, day)
    return { text: plan?.note ? `rest day: ${plan.note}` : 'rest day' }
  }

  const subtitle = $derived(
    isToday
      ? 'Just the next small thing. Nothing else needs your attention right now.'
      : future
        ? 'Looking ahead. You can see the plan for this day.'
        : 'Looking back. You can still mark habits and steps for this day.',
  )
</script>

<header class="head">
  <div class="datebar">
    <button class="quiet arrow" onclick={() => go(-1)} aria-label="Previous day">‹</button>
    <button class="quiet date" onclick={openPicker} {@attach tip('Choose a date')}>
      <h1>{longLabel(day)}</h1>
    </button>
    <button class="quiet arrow" onclick={() => go(1)} aria-label="Next day">›</button>
    <span class="picker-wrap">
      <button class="quiet small" onclick={openPicker} aria-label="Open calendar">📅</button>
      <input bind:this={picker} type="date" value={day} onchange={pick} tabindex="-1" aria-hidden="true" />
    </span>
    {#if !isToday}
      <a class="small back" href="#today">Back to today</a>
    {/if}
  </div>
  <p class="muted">{subtitle}</p>
</header>

<div class="groups" role="tablist" aria-label="Time of day">
  {#each sections as s (s.group.id)}
    <button role="tab" aria-selected={tab === s.group.id} class={['group', { selected: tab === s.group.id }]} onclick={() => (picked = s.group.id)}>
      <span>{s.group.emoji} {s.group.name}</span>
      {@render count(s.done, s.active.length)}
    </button>
  {/each}
  <button role="tab" aria-selected={tab === ALL_TAB} class={['group', { selected: tab === ALL_TAB }]} onclick={() => (picked = ALL_TAB)}>
    <span>☰ All</span>
    {@render count(everything.done, everything.active.length)}
  </button>
</div>

{#if tab === ALL_TAB}
  <section class="stack">
    {#if !everything.active.length}
      <div class="card calm">Nothing planned on this day. Enjoy the space. 🍃</div>
    {/if}
    {@render cards(everything.active, true)}
    {@render resting(everything)}
  </section>

  {#if looseRoutines.length}
    <section class="stack day-section">
      <h2>Other routines</h2>
      <div class="card">
        {#each looseRoutines as r (r.id)}
          <RoutineChecklist routine={r} {day} readonly={future} collapsible />
        {/each}
      </div>
    </section>
  {/if}
{:else if focus}
  {#if anytime.active.length || anytime.resting.length}
    <section class="stack anytime">
      <div class="row between">
        <h2 class="sub">🕒 Any time</h2>
        {@render count(anytime.done, anytime.active.length)}
      </div>
      {@render cards(anytime.active, false)}
      {@render resting(anytime)}
    </section>
  {/if}

  <section class="stack">
    <div class="row between">
      <h2>{focus.group.emoji} {focus.group.name}</h2>
      {#if focus.open.length > 1 && !future}
        <label class="row small muted toggle">
          <input type="checkbox" bind:checked={oneAtATime} />
          One at a time
        </label>
      {/if}
    </div>
    {@render calm(focus)}
    {#if oneAtATime && !future && focus.open.length > 1}
      {@render card(focus.open[0], false)}
      <p class="muted small">{focus.open.length - 1} more after this one.</p>
      {#each focus.finished as x (x.id)}{@render card(x, false)}{/each}
    {:else}
      {@render cards(focus.active, false)}
    {/if}
    {@render resting(focus)}
  </section>
{:else}
  <div class="card">Add a time-of-day group on the <a href="#habits">Habits</a> page to start.</div>
{/if}

{#snippet card(x, withTime)}
  <HabitCard habit={x.habit} timeSlot={x.slot} status={x.status} {day} readonly={future} timeLabel={withTime ? timeLabel(x.time) : null} />
{/snippet}

{#snippet cards(list, withTime)}
  <SortableList items={list} key={(x) => x.id} onreorder={reorder}>
    {#snippet item(x)}{@render card(x, withTime)}{/snippet}
  </SortableList>
{/snippet}

{#snippet count(done, total)}
  {#if total}
    <span
      class={['count', { all: done === total }]}
      {@attach tip(done === total ? 'Everything planned here is done.' : `${done} of ${total} planned habits are done.`)}
    >{done === total ? '✓' : `${done}/${total}`}</span>
  {/if}
{/snippet}

{#snippet calm(s)}
  {#if s.active.length === 0}
    <div class="card calm">Nothing planned here. Enjoy the space. 🍃</div>
  {:else if s.open.length === 0 && !future}
    <div class="card calm"><strong>{s.group.name} is done.</strong> Well done. 🌿</div>
  {/if}
{/snippet}

{#snippet resting(s)}
  {#if s.resting.length}
    <p class="small muted resting">
      Resting:
      {#each s.resting as r (r.id)}
        {const why = $derived(restReason(r.habit, r.slot))}
        <span class="rest">
          {r.habit.name}{r.slot?.routine ? ` · ${r.slot.routine.name}` : ''} <span class="why">({why.text})</span>
          {#if why.undo}
            <button class="quiet small undo" onclick={() => remove('checkins', why.undo)}>undo</button>
          {/if}
        </span>
      {/each}
    </p>
  {/if}
{/snippet}

<style>
  .head {
    margin-bottom: 1rem;
  }

  .head p {
    margin: 0.25rem 0 0;
  }

  .datebar {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    flex-wrap: wrap;
  }

  .arrow {
    font-size: 1.4rem;
    padding: 0 0.6rem;
    line-height: 1.4;
  }

  .date {
    padding: 0.1rem 0.25rem;
    color: var(--text);
  }

  .date h1 {
    font-size: 1.6rem;
  }

  .picker-wrap {
    position: relative;
  }

  .picker-wrap input {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }

  .back {
    margin-left: 0.5rem;
  }

  .groups {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 0.5rem;
    margin-bottom: 1.5rem;
  }

  .group {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-radius: 14px;
    padding: 0.6rem 0.9rem;
    color: var(--muted);
  }

  .group.selected {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--text);
  }

  .count {
    font-size: 0.8rem;
    color: var(--muted);
  }

  .count.all {
    color: var(--accent);
    font-weight: 600;
  }

  .between {
    justify-content: space-between;
  }

  .toggle {
    gap: 0.35rem;
  }

  .calm {
    background: var(--accent-soft);
    border-color: transparent;
  }

  .day-section {
    margin-top: 2rem;
  }

  .sub {
    font-size: 1.1rem;
    color: var(--muted);
  }

  .anytime {
    margin-bottom: 2rem;
  }

  .start {
    font-weight: 400;
  }

  .resting {
    margin: 0.5rem 0 0;
  }

  .rest:not(:last-child)::after {
    content: ' · ';
  }

  .why {
    opacity: 0.8;
  }

  .undo {
    padding: 0 0.3rem;
    text-decoration: underline;
  }
</style>
