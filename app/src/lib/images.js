// Image helpers that do not use the database.
const MAX_SIDE = 1000
const QUALITY = 0.8

const EXT = { 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif' }

export function extFor(mime) {
  return EXT[mime] ?? 'img'
}

// Photos are made smaller first, because full-size photos make the images folder very large.
export async function fileToBlob(file) {
  // An SVG is already small, and drawing it to a canvas can lose its size information.
  if (file.type === 'image/svg+xml') return file

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  // WebP keeps transparency and gives smaller files than JPEG.
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The image could not be converted.'))), 'image/webp', QUALITY),
  )
}

export function mimeOfDataUrl(url) {
  return url.slice(5, url.indexOf(',')).split(';')[0] || 'application/octet-stream'
}

// This is synchronous. A database upgrade must not wait for other work, or the upgrade stops.
export function dataUrlToBlob(url) {
  const comma = url.indexOf(',')
  const head = url.slice(5, comma)
  const body = url.slice(comma + 1)
  const type = mimeOfDataUrl(url)
  if (!head.includes(';base64')) return new Blob([decodeURIComponent(body)], { type })
  const bin = atob(body)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}
