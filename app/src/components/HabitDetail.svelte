<script>
  import { store } from '../lib/store.svelte.js'
  import { addDays, parseDay, toDayStr, shortLabel, weekday, WEEKDAYS, daysList } from '../lib/dates.js'
  import { checkinId, timesLabel, FREEZES_PER_WEEK, isMood } from '../lib/logic.js'
  import { MOODS, moodOf } from '../lib/mood.js'
  import { daysBetween, habitStats, rollingRate, habitWeekdays, shade } from '../lib/stats.js'
  import { tip } from '../lib/tooltip.svelte.js'
  import TrendChart from './TrendChart.svelte'
  import HabitInfo from './HabitInfo.svelte'
  import HowItWorks from './HowItWorks.svelte'
  import { openDayDetail } from '../lib/daydetail.svelte.js'

  let { habit } = $props()

  // A change of the address hash does not scroll. Start the page at the top.
  $effect(() => {
    habit.id
    window.scrollTo(0, 0)
  })

  const d = $derived(store.data)
  const today = $derived(store.clock.day)
  const times = $derived(timesLabel(habit, d) || '🕒 Any time')
  const category = $derived(d.categories.find((c) => c.id === habit.categoryId))

  const RANGES = [
    { key: '4w', label: '4 weeks', days: 28 },
    { key: '3m', label: '3 months', days: 91 },
    { key: '1y', label: '1 year', days: 365 },
    { key: 'all', label: 'All', days: null },
  ]
  let rangeKey = $state('3m')

  const from = $derived.by(() => {
    const created = habit.createdOn ?? today
    const r = RANGES.find((x) => x.key === rangeKey)
    if (!r.days) return created
    const start = addDays(today, -(r.days - 1))
    return start > created ? start : created
  })
  const days = $derived(daysBetween(from, today))
  const stats = $derived(habitStats(habit, days, d, today))
  const trend = $derived(rollingRate(stats.cells))
  const byWeekday = $derived(habitWeekdays(stats.cells))

  // The calendar shows whole months. Days outside the range are empty.
  const months = $derived.by(() => {
    const byDay = new Map(stats.cells.map((c) => [c.day, c]))
    const out = []
    const end = parseDay(today)
    for (let m = new Date(parseDay(from).getFullYear(), parseDay(from).getMonth(), 1); m <= end; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      const first = toDayStr(m)
      const last = toDayStr(new Date(m.getFullYear(), m.getMonth() + 1, 0))
      out.push({
        label: m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        lead: (weekday(first) + 6) % 7,
        days: daysBetween(first, last).map((day) => byDay.get(day) ?? { day, status: 'none', done: 0, total: 0 }),
      })
    }
    return out.reverse()
  })

  const pct = (r) => (r === null ? '–' : `${Math.round(r * 100)}%`)
  const STATUS_TEXT = { done: 'done', backup: 'backup done', missed: 'not done', open: 'not done yet', off: 'rest day', none: '' }

  function describeTrend(i) {
    const c = stats.cells[i]
    const v = trend[i]
    const share = v === null ? 'nothing planned' : `${pct(v)} done (last 7 days)`
    return `${shortLabel(c.day)}: ${share}`
  }

  // The mood of each day in the range, newest first. Days without a chosen mood are left out.
  const moods = $derived.by(() => {
    if (!isMood(habit)) return []
    return days
      .map((day) => ({ day, c: d.checkinByKey.get(checkinId(habit.id, day)) }))
      .filter(({ c }) => c && !c.deleted && c.status === 'done' && moodOf(c.mood))
      .map(({ day, c }) => ({ day, mood: moodOf(c.mood), note: c.note ?? '' }))
      .reverse()
  })
  const moodByDay = $derived(new Map(moods.map((x) => [x.day, x.mood])))
  // A long list shows the newest days first. The rest opens with a button.
  let allMoods = $state(false)

  function cellTip(c) {
    const m = moodByDay.get(c.day)
    const text = m ? `${shortLabel(c.day)}: ${m.face} ${m.label}` : dayText(c)
    return c.frozen ? `${text} · covered by a freeze` : text
  }

  function dayText(c) {
    if (c.status === 'none') return shortLabel(c.day)
    if (stats.target && !stats.multi && c.total && c.status !== 'backup') return `${shortLabel(c.day)}: ${c.count ?? 0} of ${stats.target}${habit.unit ? ` ${habit.unit}` : ''}`
    if (stats.multi && c.total) return `${shortLabel(c.day)}: ${Math.round((c.done / c.total) * 100)}% of the times done`
    const extra = c.status === 'backup' ? `: ${d.checkinByKey.get(checkinId(habit.id, c.day))?.backup ?? ''}` : ''
    return `${shortLabel(c.day)}: ${STATUS_TEXT[c.status]}${extra}`
  }
</script>

<a class="back small" href="#progress">‹ All habits</a>

<header class="head">
  <p class="small muted">{times} · {category?.emoji ?? ''} {category?.name ?? 'No category'}</p>
  <h1>{habit.name}</h1>
  <p class="small muted">
    {habit.days?.length === 7 ? 'Every day' : daysList(habit.days ?? [], ', ') || 'No days planned'}
    {#if habit.backups?.length}· Backup: {habit.backups.join(', ')}{/if}
    · <a href={`#habits/${habit.id}`}>Edit habit</a>
  </p>
</header>

<div class="row ranges">
  {#each RANGES as r (r.key)}
    <button class={['chip', { on: rangeKey === r.key }]} onclick={() => (rangeKey = r.key)}>{r.label}</button>
  {/each}
</div>

<div class="tiles">
  <div class="tile card">
    <span class="label">Current streak</span>
    <span class="value">🔥 {stats.current}</span>
    <span class="sub">{stats.current === 1 ? 'day' : 'days'}</span>
  </div>
  <div class="tile card" {@attach tip('In this range')}>
    <span class="label">Best streak</span>
    <span class="value">{stats.best}</span>
    <span class="sub">{stats.best === 1 ? 'day' : 'days'}</span>
  </div>
  <div
    class="tile card"
    {@attach tip(`${stats.usedThisWeek} of ${FREEZES_PER_WEEK} used this week`)}
  >
    <span class="label">Streak freezes</span>
    <span class="value">🧊 {stats.freezes}</span>
    <span class="sub">
      saved · next in {stats.nextFreezeIn} {stats.nextFreezeIn === 1 ? 'day' : 'days'}
    </span>
  </div>
  <div class="tile card">
    <span class="label">Done</span>
    <span class="value">{pct(stats.rate)}</span>
    <span class="sub">
      {#if stats.target}{stats.done + stats.backup} of {stats.counted} planned days reached the target{:else}{stats.timesDone} of {stats.timesTotal} planned {stats.multi ? 'times' : 'days'}{/if}
    </span>
  </div>
  {#if stats.target}
    <div class="tile card">
      <span class="label">Average</span>
      <span class="value">{stats.avgCount === null ? '–' : Math.round(stats.avgCount * 10) / 10}</span>
      <span class="sub">of {stats.target}{habit.unit ? ` ${habit.unit}` : ''} a day</span>
    </div>
  {/if}
</div>

{#if stats.frozenInRange.length || stats.earnedInRange.length}
  <p class="small muted backups">
    🧊 In this range: {stats.earnedInRange.length} earned, {stats.frozenInRange.length} used.
  </p>
{/if}


<section class="card block">
  <h2 class="h">Trend</h2>
  <p class="small muted note">Share of planned days done in the 7 days up to each day. Rest days are not counted.</p>
  {#if stats.counted}
    <TrendChart {days} values={trend} describe={describeTrend} />
  {:else}
    <p class="small muted">No planned days in this range yet.</p>
  {/if}
</section>

{#if isMood(habit)}
  <section class="card block">
    <h2 class="h">Mood</h2>
    {#if moods.length}
      <p class="row small mood-counts">
        {#each MOODS as m (m.value)}
          <span {@attach tip(`${m.label}: ${moods.filter((x) => x.mood.value === m.value).length} days`)}>
            {m.face} {moods.filter((x) => x.mood.value === m.value).length}
          </span>
        {/each}
      </p>
      <ul class="mood-list">
        {#each allMoods ? moods : moods.slice(0, 14) as x (x.day)}
          <li>
            <span class="face" aria-hidden="true">{x.mood.face}</span>
            <span>
              <span class="small muted">{shortLabel(x.day)} · {x.mood.label}</span>
              {#if x.note}<span class="mood-note">{x.note}</span>{/if}
            </span>
          </li>
        {/each}
      </ul>
      {#if moods.length > 14}
        <button class="quiet small" onclick={() => (allMoods = !allMoods)}>{allMoods ? 'Show fewer' : `Show all ${moods.length} days`}</button>
      {/if}
    {:else}
      <p class="small muted">No moods in this range yet.</p>
    {/if}
  </section>
{/if}

<div class="two">
  <section class="card block">
    <h2 class="h">By day of the week</h2>
    <ul class="bars">
      {#each [1, 2, 3, 4, 5, 6, 0] as n (n)}
        {@render bar(byWeekday[n])}
      {/each}
    </ul>
  </section>

  <section class="card block">
    <h2 class="h">Calendar</h2>
    <div class="legend row small muted">
      <span><i class="cell s-done"></i> done</span>
      <span><i class="cell s-backup"></i> backup</span>
      <span><i class="cell s-missed"></i> not done</span>
      <span><i class="cell s-frozen"></i> freeze</span>
      <span><i class="cell s-off"></i> rest</span>
    </div>
    <div class="months">
      {#each months as m (m.label)}
        <div class="month">
          <p class="small mlabel">{m.label}</p>
          <div class="cal">
            {#each ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as w, i (i)}<span class="wd">{w}</span>{/each}
            {#each { length: m.lead } as _, i (i)}<span></span>{/each}
            {#each m.days as c (c.day)}
              {#if (stats.multi || stats.target) && (c.total || c.status === 'missed')}
                <button
                  type="button"
                  class={['cell', 'g', { zero: c.done === 0 && c.status === 'missed' && !c.frozen, frozen: c.frozen && c.done === 0, today: c.day === today }]}
                  style:--p={shade(c.total ? c.done / c.total : 0)}
                  onclick={() => openDayDetail(c.day, [habit.id])}
                  aria-label={cellTip(c)}
                  {@attach tip(cellTip(c))}
                ></button>
              {:else}
                <button
                  type="button"
                  class={['cell', c.frozen ? 's-frozen' : `s-${c.status}`, { today: c.day === today }]}
                  disabled={c.status === 'none'}
                  onclick={() => openDayDetail(c.day, [habit.id])}
                  aria-label={cellTip(c)}
                  {@attach tip(cellTip(c))}
                ></button>
              {/if}
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </section>
</div>

<section class="card block about">
  <h2 class="h">About this habit</h2>
  <HabitInfo {habit} day={today} checkable={false} />
</section>

<HowItWorks />

{#snippet bar(w)}
  <li
    {@attach tip(w.counted ? `${w.done} of ${w.counted} done` : 'Not planned')}
  >
    <span class="bl">{WEEKDAYS[w.weekday]}</span>
    <span class="track"><span class="fill" style:width={`${(w.rate ?? 0) * 100}%`}></span></span>
    <span class="bv small">{pct(w.rate)}</span>
  </li>
{/snippet}

<style>
  .mood-counts {
    gap: 0.9rem;
    margin: 0 0 0.75rem;
  }

  .mood-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.6rem;
  }

  .mood-list li {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.6rem;
    align-items: start;
  }

  .mood-list .face {
    font-size: 1.4rem;
    line-height: 1.2;
  }

  .mood-note {
    display: block;
    white-space: pre-wrap;
  }

  .back {
    display: inline-block;
    margin-bottom: 0.75rem;
    text-decoration: none;
  }

  .head {
    margin-bottom: 1rem;
  }

  .head p {
    margin: 0.15rem 0;
  }

  .ranges {
    margin-bottom: 1rem;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 0.75rem;
  }

  .tile {
    display: grid;
    gap: 0.1rem;
    padding: 0.8rem 1rem;
  }

  .label {
    font-size: 0.85rem;
    color: var(--muted);
  }

  .value {
    font-size: 1.75rem;
    font-weight: 600;
    line-height: 1.2;
  }

  .sub {
    font-size: 0.8rem;
    color: var(--muted);
  }

  .backups {
    margin: 0.75rem 0 0;
  }

  .block {
    margin-top: 1rem;
  }

  .h {
    font-size: 1.05rem;
  }

  .about .h {
    margin-bottom: 0.75rem;
  }

  .note {
    margin: 0.15rem 0 0.75rem;
  }

  .two {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 0 1rem;
  }

  .bars {
    list-style: none;
    margin: 0.75rem 0 0;
    padding: 0;
    display: grid;
    gap: 0.5rem;
  }

  .bars li {
    display: grid;
    grid-template-columns: 2.5rem 1fr 2.75rem;
    align-items: center;
    gap: 0.5rem;
  }

  .bl {
    font-size: 0.9rem;
  }

  .track {
    height: 10px;
    border-radius: 999px;
    background: var(--surface-2);
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: var(--accent);
  }

  .bv {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .legend {
    gap: 0.75rem;
    margin: 0.5rem 0;
  }

  .legend span {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }

  .months {
    display: grid;
    gap: 1rem;
    max-height: 420px;
    overflow-y: auto;
  }

  .mlabel {
    margin: 0 0 0.3rem;
  }

  .cal {
    --cell: 22px;
    display: grid;
    grid-template-columns: repeat(7, var(--cell));
    gap: 4px;
  }

  .wd {
    font-size: 0.7rem;
    color: var(--muted);
    text-align: center;
  }

  .cal .s-none {
    background: var(--surface-2);
    opacity: 0.4;
  }

  .cal .today {
    outline: 2px solid var(--text);
    outline-offset: 1px;
  }

  @media (max-width: 640px) {
    .cal {
      --cell: 34px;
    }
  }
</style>
