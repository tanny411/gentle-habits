import { getMeta, setMeta, DEMO } from './db.js'
import { buildExport, mergeData } from './sync.js'

// Keeps a JSON file on disk in step with the browser database.
// The browser database is only a working copy. The file is the copy that stays when browser data is cleared.
// This uses the File System Access API. Chrome and Edge on desktop have it.

// status: 'unsupported' | 'none' | 'needs-permission' | 'connected' | 'error' | 'demo'
export const fileSync = $state({ status: 'none', name: '', lastSaved: null, error: '' })

const SAVE_DELAY_MS = 800
const FILE_TYPES = [{ description: 'Habit data', accept: { 'application/json': ['.json'] } }]

let handle = null
let timer = null
let writing = Promise.resolve()

export async function initFileSync() {
  // This asks the browser not to delete the database when disk space is low.
  navigator.storage?.persist?.()

  if (DEMO) {
    fileSync.status = 'demo'
    return
  }
  if (!('showOpenFilePicker' in window)) {
    fileSync.status = 'unsupported'
    return
  }

  // Read the file again when the app comes back to the front. The file can change while the app is closed.
  document.addEventListener('visibilitychange', () => {
    if (fileSync.status !== 'connected') return
    if (document.visibilityState === 'visible') loadFromFile()
    else flush()
  })

  handle = await getMeta('fileHandle')
  if (!handle) return
  fileSync.name = handle.name
  if ((await handle.queryPermission({ mode: 'readwrite' })) === 'granted') await connect(true)
  else fileSync.status = 'needs-permission'
}

// Chrome shows the permission prompt only after a click. Call this from a click handler.
export async function allowAccess() {
  if (!handle) return
  if ((await handle.requestPermission({ mode: 'readwrite' })) === 'granted') await connect(true)
}

export async function createFile() {
  const h = await pick(() => window.showSaveFilePicker({ suggestedName: 'habits.json', startIn: 'documents', types: FILE_TYPES }))
  if (h) await use(h, false)
}

export async function openFile() {
  const h = await pick(async () => (await window.showOpenFilePicker({ startIn: 'documents', types: FILE_TYPES }))[0])
  if (!h) return
  if ((await h.requestPermission({ mode: 'readwrite' })) !== 'granted') {
    handle = h
    await setMeta('fileHandle', h)
    fileSync.name = h.name
    fileSync.status = 'needs-permission'
    return
  }
  await use(h, true)
}

export function scheduleSave() {
  if (fileSync.status !== 'connected') return
  clearTimeout(timer)
  timer = setTimeout(save, SAVE_DELAY_MS)
}

function flush() {
  if (timer) {
    clearTimeout(timer)
    save()
  }
}

async function pick(showPicker) {
  try {
    return await showPicker()
  } catch (err) {
    // AbortError is the result when you close the picker without a choice.
    if (err.name !== 'AbortError') fail(err)
    return null
  }
}

async function use(h, readFirst) {
  handle = h
  await setMeta('fileHandle', h)
  fileSync.name = h.name
  await connect(readFirst)
}

async function connect(readFirst) {
  fileSync.error = ''
  if (readFirst && !(await loadFromFile())) return
  fileSync.status = 'connected'
  await save()
}

async function loadFromFile() {
  try {
    const text = await (await handle.getFile()).text()
    if (text.trim()) await mergeData(JSON.parse(text))
    return true
  } catch (err) {
    fail(err)
    return false
  }
}

function save() {
  timer = null
  // Writes run one after the other. Two writes at the same time could mix old and new data.
  writing = writing.then(async () => {
    if (fileSync.status !== 'connected') return
    try {
      const data = JSON.stringify(await buildExport(), null, 2)
      const out = await handle.createWritable()
      await out.write(data)
      await out.close()
      fileSync.lastSaved = Date.now()
    } catch (err) {
      fail(err)
    }
  })
  return writing
}

function fail(err) {
  if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
    fileSync.status = 'needs-permission'
    return
  }
  fileSync.status = 'error'
  fileSync.error = err.name === 'SyntaxError' ? 'The data file is not valid JSON.' : err.message
}
