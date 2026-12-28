import { addDays, weekday, timeToMinutes } from './dates.js'

export const ALL = 'all'

// Step IDs come from the routine ID and the position. Therefore two devices that convert
// the same old routine give the same step IDs, and the step checks still match after a merge.
export function withStepIds(routine) {
  return { ...routine, steps: (routine.steps ?? []).map((s, i) => ({ ...s, id: s.id ?? `${routine.id}-s${i}` })) }
}

// One record for each routine and day. It holds the IDs of the checked steps.
export function stepLogId(routineId, day) {
  return `${routineId}:${day}`
}

// A habit with one time (or no time) has one check-in for each day: 'habitId:day'.
// A habit with several times has one check-in for each time slot: 'habitId:day:routineId@time'.
// The routine ID is empty for a time of the habit itself.
export function checkinId(habitId, day, routineId = null, time = null) {
  return time ? `${habitId}:${day}:${routineId ?? ''}@${time}` : `${habitId}:${day}`
}

// The times of day of a habit or a routine. Times that no longer exist are left out.
export function timesOf(record, data) {
  const ids = record.groupIds ?? (record.groupId ? [record.groupId] : [])
  return ids.filter((id) => (data.groups ?? []).some((g) => g.id === id))
}

// The time slots of a habit. Each slot has its own Done.
// When a routine of the habit has its own times, every routine becomes slots: one for each of its times.
// A routine without its own times ("same as the habit") uses the habit's times.
// Without such routines, a habit with two or more times gives one slot for each time.
// A habit with one time or no time has no slots. It has one Done for each day.
// A counter or a mood habit has one check-in for each day, so it has no slots.
export function computeSlots(habit, data) {
  if (onePerDay(habit)) return []
  const routines = (data.routines ?? []).filter((r) => r.habitId === habit.id)
  const times = timesOf(habit, data)
  if (routines.some((r) => timesOf(r, data).length)) {
    return routines.flatMap((r) => {
      const own = timesOf(r, data)
      return (own.length ? own : times).map((time) => ({ routine: r, time }))
    })
  }
  return times.length > 1 ? times.map((time) => ({ routine: null, time })) : []
}

// The store keeps the slots of each habit in data.slotsByHabit, so that they are not computed again for each day.
export function slotsOf(habit, data) {
  return data.slotsByHabit?.get(habit.id) ?? computeSlots(habit, data)
}

export function slotsOn(habit, day, data) {
  return slotsOf(habit, data).filter((s) => !s.routine || (s.routine.days ?? []).includes(weekday(day)))
}

export function slotId(slot, habit) {
  return `${slot.routine?.id ?? habit.id}@${slot.time}`
}

export function isScheduled(habit, day) {
  return (habit.days ?? []).includes(weekday(day))
}

export function planFor(skips, habitId, day) {
  return skips.find((s) => (s.habitId === habitId || s.habitId === ALL) && s.from <= day && day <= s.to)
}

// A counter habit has a target, for example 8 glasses of water. It is done on a day when the count reaches the target.
export function targetOf(habit) {
  const n = Number(habit.target)
  return n > 0 ? n : null
}

// A mood habit saves one of five mood levels each day, and an optional note. A saved mood makes the day done.
export function isMood(habit) {
  return habit?.kind === 'mood'
}

// A counter or a mood habit has one check-in for each day. Therefore it has one time of day and no slots.
export function onePerDay(habit) {
  return !!targetOf(habit) || isMood(habit)
}

// The count of a check-in. A check-in from before the habit was a counter has no count.
export function countOf(checkin) {
  return checkin && !checkin.deleted ? (checkin.count ?? 0) : 0
}

function isFinished(habit, c) {
  if (!c || c.deleted) return false
  if (c.status === 'backup') return true
  const target = targetOf(habit)
  if (target && c.count != null) return c.count >= target
  return c.status === 'done'
}

// 'done' and 'backup' count for the streak.
// 'off' does not count for the streak and does not break it.
// 'open' is a scheduled day that is not finished yet. A counter below its target is 'open'.
// With a slot, this is the status of that one time of day.
export function slotStatus(habit, day, data, slot = null) {
  const c = data.checkinByKey.get(checkinId(habit.id, day, slot?.routine?.id, slot?.time))
  if (isFinished(habit, c)) return c.status === 'backup' ? 'backup' : 'done'
  if (!isScheduled(habit, day)) return 'off'
  if (planFor(data.skips, habit.id, day)) return 'off'
  if (c && !c.deleted && c.status === 'skip') return 'off'
  return 'open'
}

// One slot (or the whole day of a habit without slots) as a part of the day.
// done is 1 for a finished part. For a counter below its target, done is the part of the target that was reached.
function part(habit, day, data, slot = null) {
  const status = slotStatus(habit, day, data, slot)
  if (status === 'off') return { status, done: 0, total: 0, count: 0 }
  const c = data.checkinByKey.get(checkinId(habit.id, day, slot?.routine?.id, slot?.time))
  const target = targetOf(habit)
  const count = countOf(c)
  const done = status === 'done' || status === 'backup' ? 1 : target ? Math.min(count / target, 1) : 0
  return { status, done, total: 1, count }
}

// The status of a habit on one day, and how much of it was done.
// A habit with slots is done when all of its slots that day are done.
// count is the sum of the counts of a counter habit.
export function dayProgress(habit, day, data) {
  const slots = slotsOf(habit, data)
  if (!slots.length) return part(habit, day, data)
  const today = slotsOn(habit, day, data)
  // A check-in for the whole day is from before the habit had slots. It still counts for all of that day.
  const whole = data.checkinByKey.get(checkinId(habit.id, day))
  if (whole && !whole.deleted && (whole.status === 'done' || whole.status === 'backup')) {
    return { status: whole.status, done: today.length || 1, total: today.length || 1, count: countOf(whole) }
  }
  // An optional routine can be done, but it does not count for the streak or the percentages.
  const parts = today
    .filter((s) => !s.routine?.optional)
    .map((s) => part(habit, day, data, s))
    .filter((x) => x.status !== 'off')
  if (!parts.length) return { status: 'off', done: 0, total: 0, count: 0 }
  const finished = parts.filter((x) => x.status === 'done' || x.status === 'backup')
  const status = finished.length < parts.length ? 'open' : finished.some((x) => x.status === 'backup') ? 'backup' : 'done'
  return {
    status,
    done: parts.reduce((n, x) => n + x.done, 0),
    total: parts.length,
    count: parts.reduce((n, x) => n + x.count, 0),
  }
}

export function dayStatus(habit, day, data) {
  return dayProgress(habit, day, data).status
}

// Streak freezes: every DAYS_PER_FREEZE done days in a streak earn one freeze. There is no limit to how many are saved.
// A missed planned day uses a freeze, if there is a streak, a saved freeze, and fewer than FREEZES_PER_WEEK were used in that week.
// Then the streak continues, but the missed day does not add to it. Weeks start on Monday.
export const DAYS_PER_FREEZE = 7
export const FREEZES_PER_WEEK = 2

function mondayOf(day) {
  return addDays(day, -((weekday(day) + 6) % 7))
}

// The streak is computed from the history, day by day, from the day the habit was made.
// Nothing about freezes is saved. Therefore every device gets the same result from the same data.
// The result is kept for each data object, because many parts of the page ask for the same habit and day.
const streakCache = new WeakMap()

export function streakInfo(habit, data, day) {
  let cache = streakCache.get(data)
  if (!cache) streakCache.set(data, (cache = new Map()))
  const key = `${habit.id}|${day}`
  if (cache.has(key)) return cache.get(key)

  let current = 0
  let best = 0
  let freezes = 0
  let sinceEarn = 0
  const frozen = new Set()
  const earned = new Set()
  const usedInWeek = new Map()
  const values = new Map()
  const start = habit.createdOn ?? day
  for (let d = start, i = 0; d <= day && i < 3700; d = addDays(d, 1), i++) {
    const s = dayStatus(habit, d, data)
    if (s === 'done' || s === 'backup') {
      current++
      sinceEarn++
      if (sinceEarn >= DAYS_PER_FREEZE) {
        sinceEarn = 0
        freezes++
        earned.add(d)
      }
    } else if (s === 'open' && d !== day) {
      // A missed day. The last day is not missed while it is still open.
      // A freeze is used only when there is a streak to keep. Otherwise it stays saved for the next streak.
      const week = mondayOf(d)
      const used = usedInWeek.get(week) ?? 0
      if (current > 0 && freezes > 0 && used < FREEZES_PER_WEEK) {
        freezes--
        usedInWeek.set(week, used + 1)
        frozen.add(d)
      } else {
        current = 0
        sinceEarn = 0
      }
    }
    best = Math.max(best, current)
    values.set(d, current)
  }
  const info = {
    current,
    best,
    freezes,
    nextFreezeIn: DAYS_PER_FREEZE - sinceEarn,
    usedThisWeek: usedInWeek.get(mondayOf(day)) ?? 0,
    frozen,
    earned,
    values,
  }
  cache.set(key, info)
  return info
}

// Today does not break the streak while it is still open.
export function streak(habit, data, day) {
  return streakInfo(habit, data, day).current
}

// The current group is the last group that has started today.
// Before the first group starts, the night group from the evening before is still current.
export function currentGroupId(groups, minutes) {
  if (!groups.length) return null
  const sorted = [...groups].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))
  const started = sorted.filter((g) => timeToMinutes(g.start) <= minutes)
  return (started.at(-1) ?? sorted.at(-1)).id
}

export function routinesFor(habit, routines, day) {
  return routines.filter((r) => r.habitId === habit.id && (r.days ?? []).includes(weekday(day)))
}

// The order of the day view. You set it by dragging.
// A habit without slots keeps its place in dayOrder. A slot keeps it in dayOrders[time] of its routine or habit.
// Items without a saved place come after the others, sorted by time of day.
export function sortKey(record, time, groups, isSlot) {
  const saved = isSlot ? record.dayOrders?.[time] : record.dayOrder
  if (typeof saved === 'number') return saved
  const group = groups.find((g) => g.id === time)
  const minutes = group ? timeToMinutes(group.start) : 24 * 60
  return 100000 + minutes * 100 + (record.order ?? 0)
}

// Everything that can be ordered on the day view: habits without slots, and slots.
export function orderableItems(data) {
  const out = []
  for (const h of data.habits) {
    const slots = slotsOf(h, data)
    if (!slots.length) {
      const time = timesOf(h, data)[0] ?? null
      out.push({ id: h.id, table: 'habits', record: h, time, slot: false, key: sortKey(h, time, data.groups, false) })
    }
    for (const sl of slots) {
      const record = sl.routine ?? h
      out.push({
        id: slotId(sl, h),
        table: sl.routine ? 'routines' : 'habits',
        record,
        time: sl.time,
        slot: true,
        key: sortKey(record, sl.time, data.groups, true),
      })
    }
  }
  return out.sort((a, b) => a.key - b.key)
}

// Moves the visible items into the new order. Items that are not visible keep their places.
// Returns the changed records. A record with several slots changes once, with all of its new places.
export function reorderChanges(data, visibleIds) {
  const all = orderableItems(data)
  const places = all.map((x, i) => (visibleIds.includes(x.id) ? i : -1)).filter((i) => i >= 0)
  const next = [...all]
  places.forEach((place, k) => (next[place] = all.find((x) => x.id === visibleIds[k])))

  const changed = new Map()
  next.forEach((x, i) => {
    const entry = changed.get(x.record.id) ?? { table: x.table, record: { ...x.record }, dirty: false }
    if (x.slot) {
      if (entry.record.dayOrders?.[x.time] !== i) {
        entry.record.dayOrders = { ...entry.record.dayOrders, [x.time]: i }
        entry.dirty = true
      }
    } else if (entry.record.dayOrder !== i) {
      entry.record.dayOrder = i
      entry.dirty = true
    }
    changed.set(x.record.id, entry)
  })
  return [...changed.values()].filter((e) => e.dirty).map(({ table, record }) => ({ table, record }))
}

// Version 5 of the data: one time of day becomes a list of times.
// Check-ins of timed routines get their time in the ID, and a routine's dayOrder moves to dayOrders.
// The database upgrade and the file migration both use this, so that both give the same result.
export function toVersion5(tables) {
  const routineTime = new Map((tables.routines ?? []).map((r) => [r.id, r.groupId]))
  const listOf = ({ groupId, ...rest }) => ({ ...rest, groupIds: rest.groupIds ?? (groupId ? [groupId] : []) })
  return {
    habits: (tables.habits ?? []).map(listOf),
    routines: (tables.routines ?? []).map((r) => {
      const { dayOrder, ...rest } = listOf(r)
      if (typeof dayOrder === 'number' && r.groupId) rest.dayOrders = { ...rest.dayOrders, [r.groupId]: dayOrder }
      return rest
    }),
    checkins: (tables.checkins ?? []).map((c) => {
      const time = c.routineId && routineTime.get(c.routineId)
      if (!time || c.id !== `${c.habitId}:${c.date}:${c.routineId}`) return c
      return { ...c, id: checkinId(c.habitId, c.date, c.routineId, time), time }
    }),
  }
}

// For example '🌅 Morning, 🌙 Night'. Empty when the record has no time.
export function timesLabel(record, data) {
  return timesOf(record, data)
    .map((id) => data.groups.find((g) => g.id === id))
    .map((g) => `${g.emoji} ${g.name}`)
    .join(', ')
}

// The time in a step text, in seconds. For example '2 min', '30 sec each leg', '1:30' or '1.5 minutes'.
// Returns null when the text has no time, for example '3 × 10'.
export function parseDuration(text) {
  if (!text) return null
  const clock = text.match(/\b(\d{1,2}):([0-5]\d)\b/)
  if (clock) return Number(clock[1]) * 60 + Number(clock[2])
  const m = text.match(/(\d+(?:[.,]\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/i)
  if (!m) return null
  const n = Number(m[1].replace(',', '.'))
  const unit = m[2].toLowerCase()
  const seconds = unit.startsWith('h') ? n * 3600 : unit.startsWith('m') ? n * 60 : n
  return seconds > 0 ? Math.round(seconds) : null
}
