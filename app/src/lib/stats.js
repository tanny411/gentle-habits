import { addDays, weekday } from './dates.js'
import { dayProgress, streakInfo, slotsOf, targetOf } from './logic.js'

export function daysBetween(from, to) {
  const out = []
  for (let d = from; d <= to && out.length < 3700; d = addDays(d, 1)) out.push(d)
  return out
}

// status: 'done' | 'backup' | 'missed' | 'open' (today, not done yet) | 'off' (rest or not scheduled)
// 'none' is a day in the future or a day before the habit existed.
// done and total count the times of day. A habit without timed routines has one time each day.
export function cellProgress(habit, day, data, today) {
  if (day > today || day < (habit.createdOn ?? day)) return { status: 'none', done: 0, total: 0 }
  const p = dayProgress(habit, day, data)
  return { ...p, status: p.status === 'open' ? (day === today ? 'open' : 'missed') : p.status }
}

export function cellStatus(habit, day, data, today) {
  return cellProgress(habit, day, data, today).status
}

const isDone = (s) => s === 'done' || s === 'backup'
const isCounted = (s) => isDone(s) || s === 'missed'

// Days and times of day that count: done, backup or missed. Rest days and today (while open) do not count.
// A cell without done and total counts as one time.
function countTimes(cells) {
  let done = 0
  let total = 0
  for (const c of cells) {
    if (!isCounted(c.status)) continue
    done += c.done ?? (isDone(c.status) ? 1 : 0)
    total += c.total ?? 1
  }
  return { done, total }
}

// rate is the part of the counted times that were done.
function summary(cells) {
  const statuses = cells.map((c) => c.status)
  const times = countTimes(cells)
  return {
    done: statuses.filter((s) => s === 'done').length,
    backup: statuses.filter((s) => s === 'backup').length,
    missed: statuses.filter((s) => s === 'missed').length,
    counted: statuses.filter(isCounted).length,
    timesDone: times.done,
    timesTotal: times.total,
    rate: times.total ? times.done / times.total : null,
  }
}

// best is the longest streak reached on a day in the range. It counts streak freezes like the current streak does.
// frozen marks a missed day that a streak freeze covered.
export function habitStats(habit, days, data, today) {
  const info = streakInfo(habit, data, today)
  const cells = days.map((day) => ({ day, ...cellProgress(habit, day, data, today), frozen: info.frozen.has(day) }))
  const inRange = new Set(days)
  // For a counter: the mean count on the counted days.
  const counted = cells.filter((c) => isCounted(c.status))
  return {
    habit,
    cells,
    multi: slotsOf(habit, data).length > 0,
    target: targetOf(habit),
    avgCount: counted.length ? counted.reduce((n, c) => n + (c.count ?? 0), 0) / counted.length : null,
    ...summary(cells),
    best: Math.max(0, ...days.map((day) => info.values.get(day) ?? 0)),
    current: info.current,
    freezes: info.freezes,
    nextFreezeIn: info.nextFreezeIn,
    usedThisWeek: info.usedThisWeek,
    frozenInRange: [...info.frozen].filter((day) => inRange.has(day)),
    earnedInRange: [...info.earned].filter((day) => inRange.has(day)),
  }
}

// For a group on one day: how many active times were done.
// ratio is null when nothing in the group was active that day.
function groupDay(habits, day, data, today) {
  let active = 0
  let done = 0
  for (const h of habits) {
    const p = cellProgress(h, day, data, today)
    if (p.status === 'none' || p.status === 'off') continue
    active += p.total
    done += p.done
  }
  return { day, active, done, ratio: active ? done / active : null, isToday: day === today }
}

export function groupStats(group, habits, days, data, today) {
  const cells = days.map((day) => groupDay(habits, day, data, today))
  // Today is counted only when it is complete. A half-done morning is not yet a result.
  const past = cells.filter((c) => !c.isToday || c.ratio === 1)
  const active = past.reduce((n, c) => n + c.active, 0)
  const done = past.reduce((n, c) => n + c.done, 0)
  return {
    group,
    cells,
    rate: active ? done / active : null,
  }
}

// Done part of all habits for each week day (0 is Sunday) in the range.
export function weekdayStats(habits, days, data, today) {
  const sums = Array.from({ length: 7 }, () => ({ active: 0, done: 0 }))
  for (const day of days) {
    if (day >= today) continue
    const g = groupDay(habits, day, data, today)
    sums[weekday(day)].active += g.active
    sums[weekday(day)].done += g.done
  }
  return sums.map((s, n) => ({ weekday: n, ...s, rate: s.active ? s.done / s.active : null }))
}

// For each day: the done part of the counted times in the 7 days up to that day.
// The value is null when nothing in those days was counted, so that the trend line has a gap there.
export function rollingRate(cells, size = 7) {
  return cells.map((_, i) => {
    const t = countTimes(cells.slice(Math.max(0, i - size + 1), i + 1))
    return t.total ? t.done / t.total : null
  })
}

// Done part for each week day (0 is Sunday) for one habit.
export function habitWeekdays(cells) {
  return Array.from({ length: 7 }, (_, n) => {
    const t = countTimes(cells.filter((c) => weekday(c.day) === n))
    return { weekday: n, done: t.done, counted: t.total, rate: t.total ? t.done / t.total : null }
  })
}

// How strong the colour of a square is, from 0 to 100, for the part that was done.
// A complete day gets the full colour. A part gets at most PART_MAX, so that 5 of 6 does not look complete.
// Any part above 0 gets at least PART_MIN, so that it does not look like nothing was done.
const PART_MIN = 15
const PART_MAX = 55
export function shade(ratio) {
  if (!ratio) return 0
  if (ratio >= 1) return 100
  return PART_MIN + (PART_MAX - PART_MIN) * ratio
}
