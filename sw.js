const dynamicCache = "km-optimizer-v1.43";

// URL path fragments that must never be cached (backend API + save/load-style endpoints)
const NO_CACHE_PATH = /(\/KM\/|save|load|delist|browse|record|upload)/i;
// Static file extensions eligible for cache-as-last-resort fallback
const STATIC_EXT = /\.(js|css|png|jpe?g|webp|svg|ico|csv|txt|json|webmanifest)$/i;

function isCacheable(request, response) {
  if (request.method !== 'GET') return false;
  if (!response || response.status !== 200) return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (NO_CACHE_PATH.test(url.pathname)) return false;
  // The app document itself (navigation requests / directory root / index.html)
  if (request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) return true;
  return STATIC_EXT.test(url.pathname);
}

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(dynamicCache)
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then((keyList) => Promise.all(
      keyList.map((key) => {
        if (key !== dynamicCache) {
          return caches.delete(key);
        }
      }))
    )
  );
  // Claim clients immediately after activation
  self.clients.claim();
});

// Network-first: always try the network so online users get updates immediately.
// The cache is only a last resort, served when the network request fails.
// GETs are fetched with cache:'no-store' so the browser HTTP cache can never
// silently serve a stale CSS/JS file the host marked cacheable — that once
// pinned old assets for days while the HTML updated normally.
self.addEventListener('fetch', (e) => {
  const netRequest = e.request.method === 'GET'
    ? new Request(e.request, { cache: 'no-store' })
    : e.request;
  e.respondWith(
    fetch(netRequest)
      .then((fetchRes) => {
        if (isCacheable(e.request, fetchRes)) {
          const copy = fetchRes.clone();
          caches.open(dynamicCache).then((cache) => {
            cache.put(e.request, copy);
          });
        }
        return fetchRes;
      })
      .catch(() => {
        return caches.match(e.request).then((cachedResponse) => {
          return cachedResponse || Promise.reject('No cached response found');
        });
      })
  );
});

// Listen for messages to skip waiting
self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});
