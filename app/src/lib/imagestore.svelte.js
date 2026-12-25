import { db, newId, getMeta, setMeta, DEMO } from './db.js'
import { fileToBlob, extFor } from './images.js'

// Image files are in a folder that you choose. The 'images' table has only a record for each image.
// The table 'imageBlobs' is a copy of the image data in this browser. It is not exported.
// An image can be missing on a device. Then the app shows an empty space.

// status: 'unsupported' | 'none' | 'needs-permission' | 'connected' | 'demo'
export const imageDir = $state({ status: 'none', name: '', error: '' })

let dir = null
const urls = new Map()

export async function initImageDir() {
  if (DEMO) {
    imageDir.status = 'demo'
    return
  }
  if (!('showDirectoryPicker' in window)) {
    imageDir.status = 'unsupported'
    return
  }
  dir = await getMeta('imageDirHandle')
  if (!dir) return
  imageDir.name = dir.name
  if ((await dir.queryPermission({ mode: 'readwrite' })) === 'granted') await connected()
  else imageDir.status = 'needs-permission'
}

export async function chooseImageDir() {
  try {
    dir = await window.showDirectoryPicker({ id: 'habit-images', mode: 'readwrite', startIn: 'documents' })
  } catch (err) {
    if (err.name !== 'AbortError') imageDir.error = err.message
    return
  }
  await setMeta('imageDirHandle', dir)
  imageDir.name = dir.name
  await connected()
}

// Chrome shows the permission prompt only after a click. Call this from a click handler.
export async function allowImageDir() {
  if (dir && (await dir.requestPermission({ mode: 'readwrite' })) === 'granted') await connected()
}

async function connected() {
  imageDir.status = 'connected'
  imageDir.error = ''
  await flushImages()
}

// Write the images that are only in this browser to the folder.
export async function flushImages() {
  if (imageDir.status !== 'connected') return
  const records = new Map((await db.images.toArray()).map((r) => [r.id, r]))
  for (const c of await db.imageBlobs.toArray()) {
    const rec = records.get(c.id)
    if (c.saved || !rec || rec.deleted) continue
    try {
      const handle = await dir.getFileHandle(rec.file, { create: true })
      const out = await handle.createWritable()
      await out.write(c.blob)
      await out.close()
      await db.imageBlobs.update(c.id, { saved: true })
    } catch (err) {
      fail(err)
      return
    }
  }
}

export async function addImage(ownerId, file) {
  const blob = await fileToBlob(file)
  const id = newId()
  await db.imageBlobs.put({ id, blob, saved: false })
  await db.images.put({ id, ownerId, file: `${id}.${extFor(blob.type)}`, order: Date.now(), updatedAt: Date.now() })
  await flushImages()
}

// The record is marked as deleted, so that the other device also removes it.
export async function deleteImage(rec) {
  await db.images.put({ ...rec, deleted: true, updatedAt: Date.now() })
  await db.imageBlobs.delete(rec.id)
  urls.delete(rec.id)
  if (imageDir.status === 'connected') {
    try {
      await dir.removeEntry(rec.file)
    } catch {}
  }
}

// Returns an address for the image, or null when this device does not have the image.
export async function imageUrl(rec) {
  if (urls.has(rec.id)) return urls.get(rec.id)
  let blob = (await db.imageBlobs.get(rec.id))?.blob
  if (!blob && imageDir.status === 'connected' && rec.file) {
    try {
      blob = await (await dir.getFileHandle(rec.file)).getFile()
      await db.imageBlobs.put({ id: rec.id, blob, saved: true })
    } catch {
      blob = null
    }
  }
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  urls.set(rec.id, url)
  return url
}

function fail(err) {
  if (err.name === 'NotAllowedError' || err.name === 'SecurityError') imageDir.status = 'needs-permission'
  else imageDir.error = err.message
}

// The picture that the day view shows for a habit or a routine: the one marked as cover, or else the first one.
export function coverOf(ownerId, images) {
  const own = images.filter((i) => i.ownerId === ownerId && !i.deleted)
  return own.find((i) => i.cover) ?? own[0] ?? null
}

// Marks one picture as the cover of its owner. Only one picture of an owner is the cover.
export async function setCover(image, images) {
  const now = Date.now()
  const own = images.filter((i) => i.ownerId === image.ownerId && !i.deleted)
  await db.transaction('rw', db.images, async () => {
    for (const i of own) {
      const cover = i.id === image.id
      if (!!i.cover !== cover) await db.images.put({ ...JSON.parse(JSON.stringify(i)), cover, updatedAt: now })
    }
  })
}
