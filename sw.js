// Per-version cache: holds ONLY the app document. Its name is the
// release's version stamp (the Settings label reads it), and it is the
// only cache a new version throws away.
const dynamicCache = "km-optimizer-v1.342";
// Stable asset cache: survives every version bump. Static assets are
// immutable behind their ?v= tags — a changed file ships under a NEW
// tagged URL, so an entry here can never go stale. Keying the cache on
// the exact tagged URL is what lets a returning phone download only the
// files that actually changed instead of the whole build.
const assetCache = "km-assets";

// URL path fragments that must never be cached (backend API + save/load-style endpoints)
const NO_CACHE_PATH = /(\/KM\/|save|load|delist|browse|record|upload)/i;
// Static file extensions eligible for cache-as-last-resort fallback
const STATIC_EXT = /\.(js|css|png|jpe?g|webp|svg|ico|csv|txt|json|webmanifest)$/i;

// The NO_CACHE fragments name ENDPOINTS (extensionless app routes). A
// path ending in a static extension is a file, not an endpoint — the
// bare fragment test also caught real app files (upload.js,
// recordBabiesController.js, the recordBabies icon…) and kept them out
// of every cache, so they re-downloaded on every single load.
function isEndpointPath(pathname) {
  return NO_CACHE_PATH.test(pathname) && !STATIC_EXT.test(pathname);
}

function isCacheable(request, response) {
  if (request.method !== 'GET') return false;
  if (!response || response.status !== 200) return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (isEndpointPath(url.pathname)) return false;
  // The app document itself (navigation requests / directory root / index.html)
  if (request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) return true;
  return STATIC_EXT.test(url.pathname);
}

function isDocumentRequest(request) {
  const url = new URL(request.url);
  return request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
}

// A request the stable asset cache may serve cache-first: a same-origin
// GET for a static file, never an API/data endpoint and never the
// document. Its URL carries the file's ?v= tag, so the cached bytes are
// by construction the bytes that URL always means.
function isAssetRequest(request) {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (isEndpointPath(url.pathname)) return false;
  if (isDocumentRequest(request)) return false;
  return STATIC_EXT.test(url.pathname);
}

self.addEventListener('install', function(event) {
  // Activate immediately: the app is network-first for its document and
  // must always run the newest build as one consistent set (Matthew's
  // rule). Waiting workers left the page running mixed old/new files
  // after a deploy.
  self.skipWaiting();
  event.waitUntil(
    Promise.all([caches.open(dynamicCache), caches.open(assetCache)])
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil((async () => {
    // Migrate, then retire, every older cache. Previous versions kept
    // their fallback copies of static assets in the per-version cache
    // that each new version deleted wholesale — which threw away every
    // unchanged asset on every build. Tagged-URL entries are immutable,
    // so copies from ANY older cache are still valid in the stable one.
    const assets = await caches.open(assetCache);
    const keyList = await caches.keys();
    for (const key of keyList) {
      if (key === dynamicCache || key === assetCache) continue;
      try {
        const old = await caches.open(key);
        const requests = await old.keys();
        for (const request of requests) {
          if (!isAssetRequest(request)) continue;
          if (await assets.match(request)) continue;
          const response = await old.match(request);
          if (response) await assets.put(request, response);
        }
      } catch (e) { /* a cache that cannot be read is simply dropped */ }
      await caches.delete(key);
    }
    // Claim clients immediately after activation
    await self.clients.claim();
  })());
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

// Tagged static assets: cache-first on the exact URL. The tag IS the
// version of the file, so a hit is never stale and a miss is a file this
// device has never needed at this version. Only a miss touches the
// network, and its bytes join the stable cache for every later version.
async function fetchAsset(request) {
  const assets = await caches.open(assetCache);
  const cached = await assets.match(request);
  if (cached) return cached;
  const fetchRes = await fetchWithSplashRetry(request);
  if (looksLikeSplash(request, fetchRes)) {
    // Splash retries exhausted on a cache miss: there is no known-good
    // copy of this URL anywhere, and the splash must never be served or
    // cached as the asset. Fail openly (504) so a later load retries
    // rather than latching the bot-check page as content (v1.283 rule).
    return new Response('', { status: 504, statusText: 'Bot-check splash blocked' });
  }
  if (isCacheable(request, fetchRes)) {
    // Await the write: the entry must be durable before the load that
    // fetched it can be the last thing the page ever does.
    const copy = fetchRes.clone();
    await assets.put(request, copy);
  }
  return fetchRes;
}

// The document and everything else: network-first, so a real navigation
// (a cold start) always discovers the newest build's tag set — that is
// the moment an update lands, never mid-session. The cache is the last
// resort for a failed or splashed network, exactly as before.
// GETs are fetched with cache:'no-store' so the browser HTTP cache can
// never silently serve a stale document the host marked cacheable.
async function fetchNetworkFirst(request) {
  const fetchRes = await fetchWithSplashRetry(request);
  if (looksLikeSplash(request, fetchRes)) {
    // NEVER serve the splash as the asset (v1.283): serve the last
    // known-good copy of this exact URL from any cache instead; with
    // none cached, fail the load openly (504).
    const cachedResponse = await caches.match(request);
    if (cachedResponse) return cachedResponse;
    return new Response('', { status: 504, statusText: 'Bot-check splash blocked' });
  }
  if (isCacheable(request, fetchRes)) {
    const copy = fetchRes.clone();
    const target = isAssetRequest(request) ? assetCache : dynamicCache;
    caches.open(target).then((cache) => {
      cache.put(request, copy);
    });
  }
  return fetchRes;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET' && isAssetRequest(e.request)) {
    e.respondWith(fetchAsset(e.request));
    return;
  }
  const attempt = e.request.method === 'GET'
    ? fetchNetworkFirst(e.request)
    : fetch(e.request);
  e.respondWith(
    attempt.catch(() => {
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
