// Per-version cache: holds ONLY the app document. Its name is the
// release's version stamp (the Settings label reads it), and it is the
// only cache a new version throws away.
const dynamicCache = "km-optimizer-v1.375";
// Stable asset cache: survives every version bump. Static assets are
// immutable behind their ?v= tags — a changed file ships under a NEW
// tagged URL, so an entry here can never go stale. Keying the cache on
// the exact tagged URL is what lets a returning phone download only the
// files that actually changed instead of the whole build.
//
// v1.343 renamed it from 'km-assets' and does NOT migrate the old one:
// a deploy uploads index.html before the files it references, so a load
// during a deploy could store a file's OLD bytes under its NEW tag, and
// mainController.js shipped three different builds under ?v=306. Those
// entries were permanent (cache-first, and "Click To Clear Cache" never
// cleared anything). Starting the stable cache over drops them once.
const assetCache = "km-assets-v2";

// The build stamp the page polls to learn a new deploy exists. It must
// always come from the network and never be stored.
const VERSION_PATH = /\/version\.json$/;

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
function isStaticRequest(request) {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (isEndpointPath(url.pathname)) return false;
  if (VERSION_PATH.test(url.pathname)) return false;
  if (isDocumentRequest(request)) return false;
  return STATIC_EXT.test(url.pathname);
}

// Only a TAGGED url (?v=...) is immutable: its bytes can never change
// without the tag changing. Untagged files (datatables.js, contactMe.js,
// noblesOnline.css, many images...) used to be cache-first too, so an
// edit to one of them never reached a device that had it cached.
function isAssetRequest(request) {
  if (!isStaticRequest(request)) return false;
  return new URL(request.url).searchParams.has('v');
}

function isUntaggedStaticRequest(request) {
  return isStaticRequest(request) && !new URL(request.url).searchParams.has('v');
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

// Delete every cache that is not this version's. Run on activate AND
// again on later navigations and build checks: requests still in flight
// through the previous worker during the hand-over re-open (and so
// re-create) its caches after activate deleted them.
async function retireOldCaches() {
  const keyList = await caches.keys();
  await Promise.all(keyList
    .filter((key) => key !== dynamicCache && key !== assetCache)
    .map((key) => caches.delete(key)));
}

self.addEventListener('activate', function(event) {
  event.waitUntil((async () => {
    // Retire every older cache (older per-version document caches and
    // the pre-v1.343 'km-assets'). See the assetCache note above for why
    // the old asset entries are not migrated.
    await retireOldCaches();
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

// Untagged static files: served from the stable cache when present,
// and refreshed from the network in the background every time, so an
// edited untagged file reaches the device on the next load instead of
// never. A splashed refresh is discarded; the cached copy stays.
async function fetchStaleWhileRevalidate(event) {
  const request = event.request;
  const assets = await caches.open(assetCache);
  const cached = await assets.match(request);
  const refresh = (async () => {
    const res = await fetchWithSplashRetry(request);
    if (looksLikeSplash(request, res)) return null;
    if (isCacheable(request, res)) await assets.put(request, res.clone());
    return res;
  })();
  if (cached) {
    event.waitUntil(refresh.catch(() => null));
    return cached;
  }
  const res = await refresh;
  if (!res) return new Response('', { status: 504, statusText: 'Bot-check splash blocked' });
  return res;
}

self.addEventListener('fetch', (e) => {
  // Screen Parrot loopback (127.0.0.1/localhost): NEVER intercept.
  // The HTTPS page fetching http://127.0.0.1 needs Chrome's Private
  // Network Access preflight in page context; re-issuing the fetch
  // from this worker (the generic network-first branch below) gets
  // it blocked, which read as "Screen Parrot not reachable" on the
  // phone while the server was running fine. No respondWith = the
  // browser handles it untouched, preflight included.
  // Only a cross-origin loopback request is skipped: when the app itself
  // is served from loopback (local dev, the update-path harness on
  // 127.0.0.1) its own files must still go through the caches below.
  const reqUrl = new URL(e.request.url);
  const reqHost = reqUrl.hostname;
  if ((reqHost === '127.0.0.1' || reqHost === 'localhost' || reqHost === '::1' || reqHost === '[::1]')
      && reqUrl.origin !== self.location.origin) return;
  if (e.request.method === 'GET' && VERSION_PATH.test(new URL(e.request.url).pathname)) {
    // Network only, never cached: the page compares it to its own build.
    e.respondWith(fetch(new Request(e.request, { cache: 'no-store' })));
    e.waitUntil(retireOldCaches().catch(() => {}));
    return;
  }
  if (e.request.method === 'GET' && isAssetRequest(e.request)) {
    e.respondWith(fetchAsset(e.request));
    return;
  }
  if (isUntaggedStaticRequest(e.request)) {
    e.respondWith(fetchStaleWhileRevalidate(e).catch(() =>
      caches.match(e.request).then((r) => r || Response.error())));
    return;
  }
  if (e.request.mode === 'navigate') e.waitUntil(retireOldCaches().catch(() => {}));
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
