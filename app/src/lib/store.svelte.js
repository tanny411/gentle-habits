import { liveQuery } from 'dexie'
import { db, TABLES, DEMO } from './db.js'
import { seedDemo, seedDemoRoutines, seedDemoExtras, seedDemoStepExtras, seedDemoTimes, seedDemoCounter, seedDemoMood } from './demo.js'
import { today, minutesNow } from './dates.js'
import { stepLogId, reorderChanges, computeSlots, orderableItems } from './logic.js'
import { seedIfEmpty } from './seed.js'
import { scheduleSave } from './filesync.svelte.js'
import { flushImages } from './imagestore.svelte.js'

const empty = Object.fromEntries(TABLES.map((t) => [t, []]))

// $state.raw keeps the records as plain objects. IndexedDB cannot store Svelte proxy objects.
let data = $state.raw({ ready: false, checkinByKey: new Map(), steplogByKey: new Map(), slotsByHabit: new Map(), ...empty })
let clock = $state.raw({ day: today(), minutes: minutesNow() })

export const store = {
  get data() {
    return data
  },
  get clock() {
    return clock
  },
}

function byOrder(a, b) {
  return (a.order ?? 0) - (b.order ?? 0) || (a.name || '').localeCompare(b.name || '')
}

export async function startStore() {
  await seedIfEmpty()
  if (DEMO) {
    await seedDemo(today())
    await seedDemoRoutines()
    await seedDemoExtras(today())
    await seedDemoStepExtras()
    await seedDemoTimes(today())
    await seedDemoCounter(today())
    await seedDemoMood(today())
  }
  liveQuery(() =>
    db.transaction('r', TABLES, async () => {
      const out = {}
      for (const t of TABLES) out[t] = (await db[t].toArray()).filter((r) => !r.deleted).sort(byOrder)
      return out
    }),
  ).subscribe((tables) => {
    const checkinByKey = new Map(tables.checkins.map((c) => [c.id, c]))
    const steplogByKey = new Map(tables.steplogs.map((s) => [s.id, s]))
    const next = { ready: true, checkinByKey, steplogByKey, ...tables }
    // The time slots of each habit. Many calculations need them for each day, so they are computed once here.
    next.slotsByHabit = new Map(tables.habits.map((h) => [h.id, computeSlots(h, next)]))
    data = next
    scheduleSave()
    // An import can bring images that are only in this browser. Write them to the images folder.
    flushImages()
  })
  setInterval(() => {
    clock = { day: today(), minutes: minutesNow() }
  }, 30_000)
}

// Every write sets updatedAt. The import merge keeps the record with the newest updatedAt.
export async function save(table, record) {
  const copy = JSON.parse(JSON.stringify(record))
  copy.updatedAt = Date.now()
  await db[table].put(copy)
  return copy
}

// Applies changes to the newest stored copy of the record, not to the copy on the screen.
// Two quick edits would otherwise both start from the same old copy, and the second would undo the first.
// changes can be a function of the stored record, for edits to a list such as steps or days.
export async function patch(table, record, changes) {
  return db.transaction('rw', db[table], async () => {
    const current = (await db[table].get(record.id)) ?? record
    const next = typeof changes === 'function' ? changes(current) : changes
    return save(table, { ...current, ...next })
  })
}

// Records are marked as deleted and are not removed.
// The mark goes into the export file. Therefore the other device also deletes the record when it imports.
export async function remove(table, record) {
  return save(table, { ...record, deleted: true })
}

// Step checks are only a checklist. They do not change the habit status or the streak.
export function stepsDone(routineId, day) {
  return new Set(data.steplogByKey.get(stepLogId(routineId, day))?.done ?? [])
}

export async function toggleStep(routineId, stepId, day) {
  const done = stepsDone(routineId, day)
  if (done.has(stepId)) done.delete(stepId)
  else done.add(stepId)
  await save('steplogs', { id: stepLogId(routineId, day), routineId, date: day, done: [...done], deleted: false })
}

// Saves a new day view order. All changes go in one transaction, so that the page updates once.
export async function reorder(visibleIds) {
  const changes = reorderChanges(data, visibleIds)
  if (!changes.length) return
  const now = Date.now()
  await db.transaction('rw', db.habits, db.routines, async () => {
    for (const c of changes) await db[c.table].put({ ...JSON.parse(JSON.stringify(c.record)), updatedAt: now })
  })
}

// Saves the order of a list, for example the habits in one time of day. The first ID gets order 1.
// The day view then shows these habits or routines in the same order. A later drag on the day view changes it again.
export async function setOrder(table, ids) {
  const dayIds = ids.flatMap((id) => dayItemsOf(table, id))
  const now = Date.now()
  await db.transaction('rw', db[table], async () => {
    for (const [i, id] of ids.entries()) {
      const r = await db[table].get(id)
      if (r && r.order !== i + 1) await db[table].put({ ...r, order: i + 1, updatedAt: now })
    }
  })
  await reorder(dayIds)
}

// The day view items of a habit or a routine, in their current day order.
// A habit can have several items: one for each time slot, also the slots of its routines.
function dayItemsOf(table, id) {
  return orderableItems(data)
    .filter((x) => (table === 'habits' ? x.record.id === id || x.record.habitId === id : x.table === 'routines' && x.record.id === id))
    .map((x) => x.id)
}
