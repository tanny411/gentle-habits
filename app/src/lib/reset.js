import { db, TABLES } from './db.js'
import { deleteImage } from './imagestore.svelte.js'
import { today } from './dates.js'

// Records are marked as deleted, not removed. The data file and the other device then also delete them.
// A removed record would come back at the next merge from the data file.
async function markDeleted(tables, now) {
  await db.transaction('rw', tables, async () => {
    for (const t of tables) {
      const live = (await db[t].toArray()).filter((r) => !r.deleted)
      await db[t].bulkPut(live.map((r) => ({ ...r, deleted: true, updatedAt: now })))
    }
  })
}

// Deletes what was tracked: check-ins, step checks and rest days. The habits and their setup stay.
// The habits start again from today, so that past days do not count as missed.
export async function deleteHistory() {
  const now = Date.now()
  await markDeleted(['checkins', 'steplogs', 'skips'], now)
  const habits = (await db.habits.toArray()).filter((h) => !h.deleted)
  await db.habits.bulkPut(habits.map((h) => ({ ...h, createdOn: today(), updatedAt: now })))
}

// Deletes all data. Image files are also removed from the images folder.
export async function deleteEverything() {
  for (const img of (await db.images.toArray()).filter((i) => !i.deleted)) await deleteImage(img)
  await markDeleted(TABLES, Date.now())
  await db.imageBlobs.clear()
}
