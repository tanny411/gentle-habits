// Service worker. It keeps a copy of the app files so that the app opens without internet.
// Change CACHE when the list of saved files changes. Old copies are then deleted.
const CACHE = 'gentle-habits-v2'
// Paths are relative to this file, so that the app also works in a sub-folder.
const SHELL = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png']
const PAGE = new URL('./', self.location).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(SHELL)
      // Vite gives the build files hashed names. Read them from the page so that they are also in the cache.
      const html = await (await fetch('./')).text()
      const assets = [...new Set(html.match(/assets\/[^"'\s>]+/g) || [])].map((a) => `./${a}`)
      await cache.addAll(assets)
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key !== CACHE) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  event.respondWith(req.mode === 'navigate' ? pageFirstFromNetwork(req) : fileFromCache(req))
})

// The page comes from the network when it can, so that a new version shows at the first reload.
// Without a connection, the saved copy is used.
async function pageFirstFromNetwork(req) {
  const cache = await caches.open(CACHE)
  try {
    const res = await fetch(req)
    if (res.ok) cache.put(PAGE, res.clone())
    return res
  } catch {
    return (await cache.match(PAGE)) || Response.error()
  }
}

// Other files come from the cache. Build files have a new name for each version, so a saved copy is never old.
// A file that is not saved yet comes from the network and is then saved.
async function fileFromCache(req) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(req)
  if (cached) return cached
  const res = await fetch(req)
  if (res.ok) cache.put(req, res.clone())
  return res
}
