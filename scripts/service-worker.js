// build-offline.mjs supplies version and assets from the finished static build.
const cacheName = 'bankshot-bandit-shell-' + version

function shellRequest(path) {
  return new Request(path, { cache: 'reload', redirect: 'error', integrity: assets[path] })
}

self.addEventListener('install', event => {
  // addAll commits together. Integrity also rejects a 200 HTML fallback or mixed build.
  const requests = Object.keys(assets).map(shellRequest)
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)))
})

// Let open tables finish on their own build before retiring it.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names
    .filter(name => /^bankshot-bandit-shell-[a-f0-9]{64}$/.test(name) && name !== cacheName)
    .map(name => caches.delete(name)))))
})

// An unchanged registration won't reinstall after eviction. Include files the
// current page may never request, and share one repair across concurrent visits.
let repair
async function restoreShell() {
  const cache = await caches.open(cacheName)
  const present = new Set((await cache.keys()).map(request => request.url))
  const missing = Object.keys(assets).map(shellRequest).filter(request => !present.has(request.url))
  if (missing.length) await cache.addAll(missing)
}

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (!Object.hasOwn(assets, path)) return
  if (request.mode === 'navigate' && path === '/index.html') {
    // Never block play on storage or save an unchecked network fallback.
    repair ??= restoreShell().catch(() => {}).finally(() => { repair = undefined })
    event.waitUntil(repair)
  }
  event.respondWith(caches.match(path, { cacheName, ignoreVary: true })
    .catch(() => undefined).then(hit => hit || fetch(request)))
})
