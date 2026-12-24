// Service worker. It keeps a copy of the app files so that the app opens without internet.
// Change CACHE when you want all devices to drop their old copies.
const CACHE = 'gentle-habits-v1'
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(SHELL)
      // Vite gives the build files hashed names. Read them from the page so that they are also in the cache.
      const html = await (await fetch('/')).text()
      const assets = [...new Set(html.match(/\/assets\/[^"'\s>]+/g) || [])]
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

// Return the cached copy at once, and update the cache from the network in the background.
// Therefore a new version shows on the second open after it is available.
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  const key = req.mode === 'navigate' ? '/' : req
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const cached = await cache.match(key)
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(key, res.clone())
          return res
        })
        .catch(() => cached)
      return cached || network
    })(),
  )
})
