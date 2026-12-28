<script>
  import { tip } from '../lib/tooltip.svelte.js'
  import { store } from '../lib/store.svelte.js'
  import { addDays, weekday, parseDay, toDayStr, shortLabel, WEEKDAYS } from '../lib/dates.js'
  import { daysBetween, habitStats, groupStats, weekdayStats, shade } from '../lib/stats.js'
  import { checkinId, slotsOf, timesOf } from '../lib/logic.js'
  import HabitDetail from '../components/HabitDetail.svelte'
  import HowItWorks from '../components/HowItWorks.svelte'
  import { openDayDetail } from '../lib/daydetail.svelte.js'

  // With a habit ID in the address, this page shows that one habit.
  let { param = null } = $props()

  const d = $derived(store.data)
  const today = $derived(store.clock.day)
  const detail = $derived(param ? d.habits.find((h) => h.id === param) : null)

  function readSetting(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
      return fallback
    }
  }

  // IDs of the collapsed groups. Each browser keeps its own choice.
  let collapsed = $state(readSetting('progressCollapsed', []))
  function toggleGroup(id) {
    collapsed = collapsed.includes(id) ? collapsed.filter((x) => x !== id) : [...collapsed, id]
    try {
      localStorage.setItem('progressCollapsed', JSON.stringify(collapsed))
    } catch {}
  }

  let mode = $state('week')
  let offset = $state(0)
  let customFrom = $state('')
  let customTo = $state('')

  $effect(() => {
    if (!customFrom) {
      customTo = today
      customFrom = addDays(today, -29)
    }
  })

  // Weeks start on Monday. Months are calendar months.
  const range = $derived.by(() => {
    if (mode === 'week') {
      const monday = addDays(today, -((weekday(today) + 6) % 7) - 7 * offset)
      return { from: monday, to: addDays(monday, 6), label: `${shortLabel(monday)} – ${shortLabel(addDays(monday, 6))}` }
    }
    if (mode === 'month') {
      const t = parseDay(today)
      const first = new Date(t.getFullYear(), t.getMonth() - offset, 1)
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0)
      return {
        from: toDayStr(first),
        to: toDayStr(last),
        label: first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
      }
    }
    const [from, to] = customFrom <= customTo ? [customFrom, customTo] : [customTo, customFrom]
    return { from, to, label: '' }
  })

  const days = $derived(range.from && range.to ? daysBetween(range.from, range.to) : [])
  const visible = $derived(d.habits.filter((h) => !h.hidden))
  const hiddenCount = $derived(d.habits.length - visible.length)

  // Rows can be grouped by time of day or by category. Each section needs an id, an emoji and a name.
  let groupBy = $state(readSetting('progressGroupBy', 'time'))
  function setGroupBy(value) {
    groupBy = value
    try {
      localStorage.setItem('progressGroupBy', JSON.stringify(value))
    } catch {}
  }

  const sections = $derived.by(() => {
    if (groupBy === 'time') {
      // A habit with no time, or with routines at several times, has no single time of day. It gets its own section.
      const single = (h) => !slotsOf(h, d).length && timesOf(h, d).length === 1
      const out = d.groups.map((g) => ({ section: g, habits: visible.filter((h) => single(h) && timesOf(h, d)[0] === g.id) }))
      const rest = visible.filter((h) => !single(h))
      if (rest.length) out.push({ section: { id: 'any-time', emoji: '🕒', name: 'Any time' }, habits: rest })
      return out
    }
    const known = new Set(d.categories.map((c) => c.id))
    const out = d.categories.map((c) => ({ section: c, habits: visible.filter((h) => h.categoryId === c.id) }))
    const rest = visible.filter((h) => !known.has(h.categoryId))
    if (rest.length) out.push({ section: { id: 'no-category', emoji: '•', name: 'No category' }, habits: rest })
    return out
  })

  const groups = $derived(
    sections.map(({ section, habits }) => ({
      ...groupStats(section, habits, days, d, today),
      habits: habits.map((h) => habitStats(h, days, d, today)),
    })),
  )
  const byWeekday = $derived(weekdayStats(visible, days, d, today))

  // Short notes that point at the hardest group, habits and week day.
  const notes = $derived.by(() => {
    const out = []
    // The any-time section is not a time of day, so it is not compared with the times of day.
    const rated = groups.filter((g) => g.rate !== null && g.group.id !== 'any-time')
    if (rated.length > 1) {
      const low = rated.reduce((a, b) => (b.rate < a.rate ? b : a))
      const high = rated.reduce((a, b) => (b.rate > a.rate ? b : a))
      if (low.rate < high.rate) out.push(`${low.group.emoji} ${low.group.name} is the hardest ${groupBy === 'time' ? 'time of day' : 'category'} (${pct(low.rate)} done).`)
    }
    const weak = groups
      .flatMap((g) => g.habits)
      .filter((h) => h.counted >= 3 && h.rate < 0.5)
      .sort((a, b) => a.rate - b.rate)
      .slice(0, 3)
    for (const h of weak) {
      const hint = h.habit.backups?.length ? 'Try the backup more often, or move it to another time.' : 'A smaller backup version could help.'
      out.push(`"${h.habit.name}" was done on ${pct(h.rate)} of its days. ${hint}`)
    }
    const wds = byWeekday.filter((w) => w.active >= 3)
    if (wds.length > 1) {
      const low = wds.reduce((a, b) => (b.rate < a.rate ? b : a))
      const high = wds.reduce((a, b) => (b.rate > a.rate ? b : a))
      if (low.rate < high.rate) out.push(`${WEEKDAYS[low.weekday]} is the hardest day of the week (${pct(low.rate)} done).`)
    }
    return out
  })

  function pct(r) {
    return r === null ? '–' : `${Math.round(r * 100)}%`
  }

  // Used freezes show as frozen squares in the grid. Therefore the row shows only the saved ones.
  function freezeTip(h) {
    const used = h.frozenInRange.length
    return `${h.freezes} ${h.freezes === 1 ? 'freeze' : 'freezes'} saved${used ? ` · ${used} used in this range` : ''}`
  }


  function setMode(m) {
    mode = m
    offset = 0
  }

  const STATUS_TEXT = { done: 'done', backup: 'backup done', missed: 'not done', open: 'not done yet', off: 'rest day', none: '' }

  function habitTitle(c, habit, shaded) {
    const freeze = c.frozen ? ' · covered by a freeze' : ''
    return dayTitle(c, habit, shaded) + freeze
  }

  function dayTitle(c, habit, shaded) {
    const target = Number(habit.target) > 0 ? Number(habit.target) : null
    if (shaded && target && c.total === 1 && c.status !== 'backup') return `${shortLabel(c.day)}: ${c.count ?? 0} of ${target}${habit.unit ? ` ${habit.unit}` : ''}`
    if (shaded && c.total) return `${shortLabel(c.day)}: ${Math.round((c.done / c.total) * 100)}% done`
    const extra = c.status === 'backup' ? `: ${d.checkinByKey.get(checkinId(habit.id, c.day))?.backup ?? ''}` : ''
    return `${shortLabel(c.day)}: ${STATUS_TEXT[c.status]}${extra}`
  }

  function groupTitle(c) {
    return c.ratio === null ? `${shortLabel(c.day)}: nothing planned` : `${shortLabel(c.day)}: ${c.done} of ${c.active} done`
  }

  const showDayNumber = (i) => days.length <= 31 || i % 7 === 0
</script>

{#if detail}
<HabitDetail habit={detail} />
{:else}
<header class="head">
  <h1>Progress</h1>
  <p class="muted">See which times, categories and habits go well, and which ones might need a change.</p>
</header>

<div class="controls row">
  <div class="row">
    {#each [['week', 'Week'], ['month', 'Month'], ['custom', 'Custom']] as [m, label] (m)}
      <button class={['chip', { on: mode === m }]} onclick={() => setMode(m)}>{label}</button>
    {/each}
  </div>
  <div class="row small muted">
    Group by
    {#each [['time', 'Time of day'], ['category', 'Category']] as [k, label] (k)}
      <button class={['chip', { on: groupBy === k }]} onclick={() => setGroupBy(k)}>{label}</button>
    {/each}
  </div>
  {#if mode === 'custom'}
    <div class="row">
      <input type="date" bind:value={customFrom} aria-label="From" />
      <span class="muted">to</span>
      <input type="date" bind:value={customTo} aria-label="To" />
    </div>
  {:else}
    <div class="row nav">
      <button class="quiet" onclick={() => offset++} aria-label="Earlier">‹</button>
      <span class="label">{range.label}</span>
      <button class="quiet" onclick={() => offset--} disabled={offset === 0} aria-label="Later">›</button>
    </div>
  {/if}
</div>

{#if notes.length}
  <div class="card notes">
    <ul>
      {#each notes as n (n)}<li>{n}</li>{/each}
    </ul>
  </div>
{/if}

<div class="legend row small muted">
  <span {@attach tip('Done')}><i class="cell s-done"></i> done</span>
  <span {@attach tip('Backup done')}><i class="cell s-backup"></i> backup</span>
  <span {@attach tip('Not done')}><i class="cell s-missed"></i> not done</span>
  <span {@attach tip('Covered by a streak freeze')}><i class="cell s-frozen"></i> streak freeze</span>
  <span {@attach tip('Rest day')}><i class="cell s-off"></i> rest day</span>
  <span {@attach tip('Light means partly done. Full colour means all done.')}><i class="cell g" style:--p={shade(0.3)}></i><i class="cell g" style:--p={shade(0.8)}></i><i class="cell g" style:--p={100}></i> partly done, all done</span>
</div>

<div class="scroll">
  <div class="grid" style:--n={days.length}>
    <div class="row-label"></div>
    {#each days as day, i (day)}
      <div class={['day-head', { today: day === today }]}>
        {#if showDayNumber(i)}
          <span>{WEEKDAYS[weekday(day)][0]}</span>
          <span>{parseDay(day).getDate()}</span>
        {/if}
      </div>
    {/each}

    {#each groups as g (g.group.id)}
      {#if g.habits.length}
        <div class="row-label group-label">
          {const open = $derived(!collapsed.includes(g.group.id))}
          <button class="quiet toggle" onclick={() => toggleGroup(g.group.id)} aria-expanded={open} {@attach tip(`${pct(g.rate)} done in this range`)}>
            <span class="caret" aria-hidden="true">{open ? '▾' : '▸'}</span>
            <strong>{g.group.emoji} {g.group.name}</strong>
          </button>
        </div>
        {#each g.cells as c (c.day)}
          <button
            type="button"
            class={['cell', 'g', { rest: c.ratio === null, zero: c.ratio === 0 && !c.isToday }]}
            style:--p={shade(c.ratio)}
            disabled={c.day > today}
            onclick={() => openDayDetail(c.day, g.habits.map((h) => h.habit.id), `${g.group.emoji} ${g.group.name}`)}
            aria-label={groupTitle(c)}
            {@attach tip(groupTitle(c))}
          ></button>
        {/each}

        {#each collapsed.includes(g.group.id) ? [] : g.habits as h (h.habit.id)}
          <div class="row-label habit-label">
            <a class="name" href={`#progress/${h.habit.id}`} {@attach tip('Open habit')}>{h.habit.name}</a>
            <span class="small muted">
              <span {@attach tip('Best streak in this range')}>best {h.best}</span> ·
              <span {@attach tip(`Current streak · ${pct(h.rate)} done in this range`)}>🔥 {h.current}</span>
              {#if h.freezes}
                · <span {@attach tip(freezeTip(h))}>🧊 {h.freezes}</span>
              {/if}
            </span>
          </div>
          {#each h.cells as c (c.day)}
            {#if (h.multi || h.target) && (c.total || c.status === 'missed')}
              <button
                type="button"
                class={['cell', 'g', { zero: c.done === 0 && c.status === 'missed' && !c.frozen, frozen: c.frozen && c.done === 0 }]}
                style:--p={shade(c.total ? c.done / c.total : 0)}
                onclick={() => openDayDetail(c.day, [h.habit.id])}
                aria-label={habitTitle(c, h.habit, true)}
                {@attach tip(habitTitle(c, h.habit, true))}
              ></button>
            {:else}
              <button
                type="button"
                class={['cell', c.frozen ? 's-frozen' : `s-${c.status}`]}
                disabled={c.status === 'none'}
                onclick={() => openDayDetail(c.day, [h.habit.id])}
                aria-label={habitTitle(c, h.habit, false)}
                {@attach tip(habitTitle(c, h.habit, false))}
              ></button>
            {/if}
          {/each}
        {/each}
      {/if}
    {/each}
  </div>
</div>

<section class="weekdays">
  <h2 class="h">By day of the week</h2>
  <div class="week">
    {#each [1, 2, 3, 4, 5, 6, 0] as n (n)}
      {@render weekdayCell(byWeekday[n])}
    {/each}
  </div>
</section>

{#if hiddenCount}
  <p class="small muted">{hiddenCount} hidden {hiddenCount === 1 ? 'habit is' : 'habits are'} not shown.</p>
{/if}

<HowItWorks />

{#snippet weekdayCell(w)}
  <div class="wd" {@attach tip(w.active ? `${WEEKDAYS[w.weekday]}: ${w.done} of ${w.active} done` : 'Nothing planned')}>
    <i class={['cell', 'g', 'big', { rest: w.rate === null }]} style:--p={shade(w.rate)}></i>
    <span class="small">{WEEKDAYS[w.weekday]}</span>
    <span class="small muted">{pct(w.rate)}</span>
  </div>
{/snippet}
{/if}

<style>
  .head {
    margin-bottom: 1.25rem;
  }

  .head p {
    margin: 0.25rem 0 0;
  }

  .controls {
    justify-content: space-between;
    margin-bottom: 1rem;
  }

  .nav .label {
    min-width: 11rem;
    text-align: center;
  }

  .nav button:disabled {
    opacity: 0.3;
    cursor: default;
  }

  .notes {
    background: var(--accent-soft);
    border-color: transparent;
    margin-bottom: 1rem;
  }

  .notes ul {
    margin: 0;
    padding-left: 1.1rem;
  }

  .legend {
    gap: 1rem;
    margin-bottom: 0.75rem;
  }

  .legend span {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }

  .scroll {
    overflow-x: auto;
    padding-bottom: 0.5rem;
  }

  /* The squares fill the width when there are few days, and stay small when there are many. */
  .grid {
    --cell: clamp(12px, calc((min(100vw, 900px) - 32px - var(--label, 12rem)) / var(--n) - 3px), 28px);
    display: grid;
    grid-template-columns: var(--label, 12rem) repeat(var(--n), var(--cell));
    gap: 4px 3px;
    align-items: center;
    width: max-content;
  }

  .row-label {
    display: grid;
    line-height: 1.25;
    padding-right: 0.5rem;
    position: sticky;
    left: 0;
    background: var(--bg);
    z-index: 1;
  }

  .group-label {
    margin-top: 0.9rem;
  }

  /* The group label and the group cells have the same top margin. Therefore they stay on one line. */
  .grid .cell.g {
    margin-top: 0.9rem;
  }

  .habit-label {
    padding-left: 1rem;
  }

  .toggle {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0;
    text-align: left;
    color: var(--text);
  }

  .caret {
    width: 0.8rem;
    color: var(--muted);
  }

  .name:hover {
    color: var(--accent);
    text-decoration: underline;
  }

  .name {
    color: var(--text);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.9rem;
  }

  .day-head {
    display: grid;
    font-size: 0.65rem;
    color: var(--muted);
    text-align: center;
    line-height: 1.1;
  }

  .day-head.today {
    color: var(--accent);
    font-weight: 700;
  }

  .weekdays {
    margin-top: 2rem;
  }

  .h {
    font-size: 1.05rem;
    margin-bottom: 0.5rem;
  }

  .week {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 3.6rem));
    gap: 0.25rem;
  }

  .wd {
    display: grid;
    justify-items: center;
  }

  .big {
    --cell: 28px;
    border-radius: 8px;
  }


  /* On a phone the row names are narrower, so that more days fit on the screen. */
  @media (max-width: 640px) {
    .grid {
      --label: 8.5rem;
    }
  }
</style>
