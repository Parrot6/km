const dynamicCache = "km-optimizer-v1.41";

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

self.addEventListener('fetch', (e) => {
  e.respondWith(
    fetch(e.request)
      .then((fetchRes) => {
        if (fetchRes.status === 200 && !e.request.url.endsWith("save") && !e.request.url.endsWith("load") && !e.request.url.startsWith('http')) {
          caches.open(dynamicCache).then((cache) => {
            cache.put(e.request.url, fetchRes.clone());
          });
        } else if (e.request.url.endsWith("save") || e.request.url.endsWith("load")) {
          console.log("not caching a db call");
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