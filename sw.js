const dynamicCache = "km-optimizer-v1.322";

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
  // Activate immediately: the app is network-first and must always run the
  // newest build as one consistent set (Matthew's rule). Waiting workers
  // left the page running mixed old/new files after a deploy.
  self.skipWaiting();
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

// The host's bot check (Imunify WebShield) intermittently answers a static
// asset request with an HTML splash page (HTTP 200, text/html). A splash
// served as the web manifest makes Chrome judge the app "not installable",
// and one served as JS/CSS breaks the page — so detect that mismatch and
// retry with a cache-buster instead of serving or caching the splash.
function looksLikeSplash(request, response) {
  if (!response || !response.ok) return false;
  if (request.mode === 'navigate') return false;
  const url = new URL(request.url);
  if (url.pathname.endsWith('/') || url.pathname.endsWith('.html')) return false;
  if (!STATIC_EXT.test(url.pathname)) return false;
  const ct = response.headers.get('content-type') || '';
  return ct.indexOf('text/html') !== -1;
}

function bustedRequest(request, n) {
  const url = new URL(request.url);
  url.searchParams.set('swretry', String(n));
  return new Request(url.toString(), { cache: 'no-store' });
}

async function fetchWithSplashRetry(request) {
  let res = await fetch(new Request(request, { cache: 'no-store' }));
  for (let i = 1; i <= 3 && looksLikeSplash(request, res); i++) {
    await new Promise((resolve) => setTimeout(resolve, 400 * i));
    res = await fetch(bustedRequest(request, i));
  }
  return res;
}

// Network-first: always try the network so online users get updates immediately.
// The cache is only a last resort, served when the network request fails.
// GETs are fetched with cache:'no-store' so the browser HTTP cache can never
// silently serve a stale CSS/JS file the host marked cacheable — that once
// pinned old assets for days while the HTML updated normally.
self.addEventListener('fetch', (e) => {
  const attempt = e.request.method === 'GET'
    ? fetchWithSplashRetry(e.request)
    : fetch(e.request);
  e.respondWith(
    attempt
      .then(async (fetchRes) => {
        if (looksLikeSplash(e.request, fetchRes)) {
          // The splash retries are exhausted and the host is still
          // answering this asset with its HTML bot-check page. NEVER
          // serve that page as the asset: rendered as a stylesheet it
          // silently drops every size rule the sheet carries (the
          // v1.281 giant menu icon), as a script or image it corrupts
          // the same way. Serve the last known-good copy of this exact
          // URL from the cache instead; with none cached, fail the
          // load openly (504) so a later reload can land the real
          // bytes rather than the splash being used as content.
          const cachedResponse = await caches.match(e.request);
          if (cachedResponse) return cachedResponse;
          return new Response('', { status: 504, statusText: 'Bot-check splash blocked' });
        }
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
