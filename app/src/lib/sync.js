import { db, TABLES, SCHEMA_VERSION, setMeta } from './db.js'
import { migrations } from './migrations.js'
import { today } from './dates.js'
import { dataUrlToBlob } from './images.js'

export const APP_ID = 'gentle-habits'

// The data has all records, also the deleted ones. The other device needs them to delete its copies.
export async function buildExport() {
  const tables = {}
  for (const t of TABLES) tables[t] = await db[t].toArray()
  return { app: APP_ID, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), tables }
}

export async function exportFile() {
  const blob = new Blob([JSON.stringify(await buildExport(), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `habits-${today()}.json`
  a.click()
  URL.revokeObjectURL(url)
  await setMeta('lastExport', Date.now())
}

export function migrate(file) {
  if (file?.app !== APP_ID || typeof file.schemaVersion !== 'number' || !file.tables) {
    throw new Error('This file is not a Gentle Habits data file.')
  }
  if (file.schemaVersion > SCHEMA_VERSION) {
    throw new Error('This file comes from a newer version of the app. Update the app on this device first.')
  }
  for (let v = file.schemaVersion; v < SCHEMA_VERSION; v++) {
    if (!migrations[v]) throw new Error(`No migration from version ${v}.`)
    file = migrations[v](file)
    file.schemaVersion = v + 1
  }
  return file
}

// Merge the data into this device. For each record ID, the copy with the newest updatedAt stays.
// Data that is only on this device stays as it is.
export async function mergeData(raw) {
  const file = migrate(raw)
  const counts = { added: 0, updated: 0, same: 0 }
  await db.transaction('rw', [...TABLES, 'imageBlobs'], async () => {
    for (const t of TABLES) {
      for (let rec of file.tables[t] ?? []) {
        if (!rec?.id) continue
        // Old files have the image data in the record. Keep it in this browser, not in the record.
        if (t === 'images' && rec.src) {
          if (!(await db.imageBlobs.get(rec.id))) await db.imageBlobs.put({ id: rec.id, blob: dataUrlToBlob(rec.src), saved: false })
          const { src, ...rest } = rec
          rec = rest
        }
        const mine = await db[t].get(rec.id)
        if (!mine) counts.added++
        else if ((rec.updatedAt ?? 0) > (mine.updatedAt ?? 0)) counts.updated++
        else {
          counts.same++
          continue
        }
        await db[t].put(rec)
      }
    }
  })
  return counts
}

export async function importFile(fileObject) {
  const counts = await mergeData(JSON.parse(await fileObject.text()))
  await setMeta('lastImport', Date.now())
  return counts
}
