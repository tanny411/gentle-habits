import Dexie from 'dexie'
import { withStepIds, toVersion5 } from './logic.js'
import { dataUrlToBlob, extFor } from './images.js'

// Version of the data format in this app. It is written into every export file.
// When the format changes, add 1, add a Dexie version below and add a step in migrations.js.
export const SCHEMA_VERSION = 5

export const TABLES = ['groups', 'categories', 'habits', 'resources', 'routines', 'skips', 'checkins', 'steplogs', 'images']

// With '?demo' in the address, the app uses a separate database with made-up data.
// The real database and the data file are not used in demo mode.
export const DEMO = new URLSearchParams(location.search).has('demo')

export const db = new Dexie(DEMO ? 'gentle-habits-demo' : 'gentle-habits')

// Only the 'id' key is indexed. The app reads all data into memory, because one person's data is small.
db.version(1).stores({
  groups: 'id',
  categories: 'id',
  habits: 'id',
  resources: 'id',
  routines: 'id',
  skips: 'id',
  checkins: 'id',
  meta: 'key',
})

// Version 2: the list in a routine is 'steps'. Routines can be for anything, not only exercise.
db.version(2).upgrade((tx) =>
  tx.table('routines').toCollection().modify((r) => {
    if (r.exercises && !r.steps) r.steps = r.exercises
    delete r.exercises
  }),
)

// Version 3: routine steps get IDs. New tables for step checks and for images.
db.version(3)
  .stores({ steplogs: 'id', images: 'id' })
  .upgrade((tx) =>
    tx.table('routines').toCollection().modify((r) => {
      r.steps = withStepIds(r).steps
    }),
  )

// Version 4: image data moves out of the 'images' records. A record keeps a file name.
// The data goes to 'imageBlobs', a copy in this browser that is not exported, and later to the images folder.
db.version(4)
  .stores({ imageBlobs: 'id' })
  .upgrade(async (tx) => {
    for (const img of await tx.table('images').toArray()) {
      if (!img.src) continue
      const blob = dataUrlToBlob(img.src)
      await tx.table('imageBlobs').put({ id: img.id, blob, saved: false })
      const { src, ...rest } = img
      await tx.table('images').put({ ...rest, file: rest.file ?? `${img.id}.${extFor(blob.type)}` })
    }
  })

// Version 5: habits and routines get a list of times of day. Check-ins of timed routines get their time.
db.version(5)
  .stores({})
  .upgrade(async (tx) => {
    const old = { habits: await tx.table('habits').toArray(), routines: await tx.table('routines').toArray(), checkins: await tx.table('checkins').toArray() }
    const next = toVersion5(old)
    await tx.table('habits').bulkPut(next.habits)
    await tx.table('routines').bulkPut(next.routines)
    const renamed = next.checkins.filter((c, i) => c.id !== old.checkins[i].id)
    await tx.table('checkins').bulkDelete(old.checkins.filter((c, i) => c.id !== next.checkins[i].id).map((c) => c.id))
    await tx.table('checkins').bulkPut(renamed)
  })

export function newId() {
  return crypto.randomUUID()
}

export async function getMeta(key) {
  return (await db.meta.get(key))?.value
}

export async function setMeta(key, value) {
  await db.meta.put({ key, value })
}
