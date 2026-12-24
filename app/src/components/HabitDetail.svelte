<script>
  import { store } from '../lib/store.svelte.js'
  import { addDays, parseDay, toDayStr, shortLabel, weekday, WEEKDAYS } from '../lib/dates.js'
  import { checkinId, timesLabel } from '../lib/logic.js'
  import { daysBetween, habitStats, rollingRate, habitWeekdays } from '../lib/stats.js'
  import { tip } from '../lib/tooltip.svelte.js'
  import TrendChart from './TrendChart.svelte'
  import HabitInfo from './HabitInfo.svelte'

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
  const restDays = $derived(stats.cells.filter((c) => c.status === 'off').length)

  // How often each backup was used in the range.
  const backupUse = $derived.by(() => {
    const counts = new Map()
    for (const c of stats.cells) {
      if (c.status !== 'backup') continue
      const name = d.checkinByKey.get(checkinId(habit.id, c.day))?.backup || 'Backup'
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1])
  })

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
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  const STATUS_TEXT = { done: 'done', backup: 'backup done', missed: 'not done', open: 'not done yet', off: 'rest day', none: '' }

  function describeTrend(i) {
    const c = stats.cells[i]
    const v = trend[i]
    const share = v === null ? 'no planned days' : `${pct(v)} done`
    return `${shortLabel(c.day)}: ${share} in the 7 days up to this day. This day: ${STATUS_TEXT[c.status] || 'no data'}.`
  }

  function cellTip(c) {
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
    {habit.days?.length === 7 ? 'Every day' : (habit.days ?? []).map((n) => WEEKDAYS[n]).join(', ') || 'No days planned'}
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
  <div class="tile card" {@attach tip('Your current streak: days in a row up to today. Rest days do not break it.')}>
    <span class="label">Current streak</span>
    <span class="value">🔥 {stats.current}</span>
    <span class="sub">{stats.current === 1 ? 'day' : 'days'}</span>
  </div>
  <div class="tile card" {@attach tip('The longest streak in this range.')}>
    <span class="label">Best streak</span>
    <span class="value">{stats.best}</span>
    <span class="sub">{stats.best === 1 ? 'day' : 'days'}</span>
  </div>
  <div class="tile card" {@attach tip('Done or backup done, out of the days this habit was planned. Rest days are not counted.')}>
    <span class="label">Done</span>
    <span class="value">{pct(stats.rate)}</span>
    <span class="sub">
      {#if stats.target}{stats.done + stats.backup} of {stats.counted} planned days reached the target{:else}{stats.timesDone} of {stats.timesTotal} planned {stats.multi ? 'times' : 'days'}{/if}
    </span>
  </div>
  {#if stats.target}
    <div class="tile card" {@attach tip('The mean count on the days this habit was planned. Rest days are not counted.')}>
      <span class="label">Average</span>
      <span class="value">{stats.avgCount === null ? '–' : Math.round(stats.avgCount * 10) / 10}</span>
      <span class="sub">of {stats.target}{habit.unit ? ` ${habit.unit}` : ''} a day</span>
    </div>
  {/if}
  <div class="tile card" {@attach tip('Days when the smaller backup version was done. Backups count for the streak.')}>
    <span class="label">Backups</span>
    <span class="value">{stats.backup}</span>
    <span class="sub">{plural(restDays, 'rest day')}</span>
  </div>
</div>

{#if backupUse.length}
  <p class="small muted backups">
    Backups used: {#each backupUse as [name, count], i (name)}{i ? ' · ' : ''}{name} × {count}{/each}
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
                <i
                  class={['cell', 'g', { zero: c.done === 0 && c.status === 'missed', today: c.day === today }]}
                  style:--p={c.done ? 20 + (80 * c.done) / c.total : 0}
                  {@attach tip(cellTip(c))}
                ></i>
              {:else}
                <i class={['cell', `s-${c.status}`, { today: c.day === today }]} {@attach tip(cellTip(c))}></i>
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

{#snippet bar(w)}
  <li
    {@attach tip(w.counted ? `${WEEKDAYS[w.weekday]}: done ${w.done} of ${w.counted} planned ${stats.multi ? 'times' : 'days'}.` : `Not planned on ${WEEKDAYS[w.weekday]} in this range.`)}
  >
    <span class="bl">{WEEKDAYS[w.weekday]}</span>
    <span class="track"><span class="fill" style:width={`${(w.rate ?? 0) * 100}%`}></span></span>
    <span class="bv small">{pct(w.rate)}</span>
  </li>
{/snippet}

<style>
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
</style>
