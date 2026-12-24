// Each step changes export data from version N to version N + 1.
// An import runs all steps from the file version up to SCHEMA_VERSION.
// Therefore old export files stay usable after the data format changes.
//
import { withStepIds, toVersion5 } from './logic.js'
import { mimeOfDataUrl, extFor } from './images.js'

// Keep each step the same as the Dexie upgrade for that version in db.js.
export const migrations = {
  // Version 1 to 2: the list in a routine changes from 'exercises' to 'steps'.
  1: (file) => {
    file.tables.routines = (file.tables.routines ?? []).map(({ exercises, ...r }) => ({ ...r, steps: r.steps ?? exercises ?? [] }))
    return file
  },
  // Version 2 to 3: routine steps get IDs. The tables 'steplogs' and 'images' are new and start empty.
  2: (file) => {
    file.tables.routines = (file.tables.routines ?? []).map(withStepIds)
    return file
  },
  // Version 3 to 4: an image record gets a file name. The import moves the data in 'src' out of the record.
  3: (file) => {
    file.tables.images = (file.tables.images ?? []).map((img) =>
      img.src && !img.file ? { ...img, file: `${img.id}.${extFor(mimeOfDataUrl(img.src))}` } : img,
    )
    return file
  },
  // Version 4 to 5: lists of times of day. The same change as the database upgrade.
  4: (file) => {
    file.tables = { ...file.tables, ...toVersion5(file.tables) }
    return file
  },
}
