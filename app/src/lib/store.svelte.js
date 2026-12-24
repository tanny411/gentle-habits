import { liveQuery } from 'dexie'
import { db, TABLES, DEMO } from './db.js'
import { seedDemo, seedDemoRoutines, seedDemoExtras, seedDemoStepExtras, seedDemoTimes, seedDemoCounter } from './demo.js'
import { today, minutesNow } from './dates.js'
import { stepLogId, reorderChanges, computeSlots } from './logic.js'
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

export async function patch(table, record, changes) {
  return save(table, { ...record, ...changes })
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
