// kmUpdate — bring an open app up to the newest deploy when it comes back
// to the foreground. [km-resume-update]
//
// History: until v1.330 the page re-checked the service worker on every
// foreground return and reloaded into each new worker. v1.331 removed that
// (every reload re-downloaded the whole asset set back then) and left
// updates to "the next cold start" — but an installed PWA is almost never
// cold-started, it is resumed from recents, so updates stopped arriving
// unless the player refreshed by hand.
//
// Now the deploy stamps one build id into index.html (<meta name="km-build">)
// and into version.json. On foreground return (and a few seconds after boot)
// this module fetches version.json from the network and, when the deployed
// build differs from the running one, reloads once. The reload is cheap:
// the service worker serves every unchanged tagged file from its stable
// cache, so only the document and the files whose tags moved download.
//
// Guards:
// - Unstamped builds ("dev", localhost, a build the deploy did not stamp)
//   never check.
// - Anything that is not a JSON body with a string "build" — the host's
//   bot-check splash, an error page, offline — is ignored, never a reload.
// - At most one reload per target build per cooldown window, so a stale
//   document somewhere upstream can never cause a reload loop.
// - Checks are throttled (a resume burst of visibilitychange + pageshow +
//   focus is one request).
(function (root) {
    'use strict';

    var DEFAULTS = {
        versionUrl: 'version.json',
        minGapMs: 30 * 1000,
        reloadCooldownMs: 2 * 60 * 1000,
        bootDelayMs: 4000,
        markerKey: 'kmUpdateReloadedFor'
    };

    function runningBuild(doc) {
        doc = doc || root.document;
        var m = doc && doc.querySelector && doc.querySelector('meta[name="km-build"]');
        var b = m ? String(m.getAttribute('content') || '').trim() : '';
        return b;
    }

    function isStamped(build) {
        return !!build && build !== 'dev' && build.indexOf('KM_BUILD') === -1;
    }

    // version.json body -> build id, or null for anything else (splash HTML,
    // empty body, malformed JSON, missing field).
    function parseBuild(text) {
        if (typeof text !== 'string' || !text) return null;
        try {
            var o = JSON.parse(text);
            return o && typeof o.build === 'string' && o.build.trim() ? o.build.trim() : null;
        } catch (e) { return null; }
    }

    function create(opts) {
        // window.kmUpdateConfig may tune the timings (the update harness
        // uses it to avoid waiting out the real throttle); opts win.
        var tuned = (root && root.kmUpdateConfig) || {};
        opts = Object.assign({}, tuned, opts || {});
        var cfg = {};
        Object.keys(DEFAULTS).forEach(function (k) { cfg[k] = opts[k] != null ? opts[k] : DEFAULTS[k]; });
        var doc = opts.document || root.document;
        var win = opts.window || root;
        var fetchImpl = opts.fetch || function (u, o) { return root.fetch(u, o); };
        var reload = opts.reload || function () { root.location.reload(); };
        var now = opts.now || function () { return Date.now(); };
        var storage = opts.storage || (function () { try { return root.sessionStorage; } catch (e) { return null; } })();

        var lastCheck = -Infinity;
        var inFlight = null;
        var reloading = false;

        function readMarker() {
            try { var v = storage && storage.getItem(cfg.markerKey); return v ? JSON.parse(v) : null; } catch (e) { return null; }
        }
        function writeMarker(v) {
            try { if (!storage) return; if (v) storage.setItem(cfg.markerKey, JSON.stringify(v)); else storage.removeItem(cfg.markerKey); } catch (e) { /* noop */ }
        }

        function check(reason) {
            var running = runningBuild(doc);
            if (!isStamped(running)) return Promise.resolve('unstamped');
            if (reloading) return Promise.resolve('reloading');
            if (inFlight) return inFlight;
            var t = now();
            if (reason !== 'force' && t - lastCheck < cfg.minGapMs) return Promise.resolve('throttled');
            lastCheck = t;
            var url = cfg.versionUrl + (cfg.versionUrl.indexOf('?') === -1 ? '?' : '&') + 't=' + t;
            inFlight = Promise.resolve()
                .then(function () { return fetchImpl(url, { cache: 'no-store', credentials: 'same-origin' }); })
                .then(function (res) {
                    if (!res || !res.ok) return null;
                    // Judged by the BODY (parseBuild), never the
                    // Content-Type header: a host that labels
                    // version.json text/html would otherwise block every
                    // update for good, and a splash body never parses.
                    return res.text();
                })
                .then(function (text) {
                    var latest = parseBuild(text);
                    if (!latest) return 'unreadable';
                    if (latest === running) { writeMarker(null); return 'current'; }
                    var mark = readMarker();
                    if (mark && mark.build === latest && now() - mark.at < cfg.reloadCooldownMs) return 'cooldown';
                    writeMarker({ build: latest, at: now() });
                    reloading = true;
                    reload();
                    return 'reloading';
                })
                .catch(function () { return 'offline'; })
                .then(function (r) { inFlight = null; return r; });
            return inFlight;
        }

        function install() {
            if (!doc || !win || !win.addEventListener) return;
            doc.addEventListener('visibilitychange', function () {
                if (doc.visibilityState === 'visible') check('resume');
            });
            win.addEventListener('pageshow', function (e) { if (e && e.persisted) check('pageshow'); });
            win.addEventListener('focus', function () { check('focus'); });
            win.addEventListener('online', function () { check('online'); });
            if (cfg.bootDelayMs >= 0) setTimeout(function () { check('boot'); }, cfg.bootDelayMs);
        }

        return { check: check, install: install, runningBuild: function () { return runningBuild(doc); } };
    }

    var api = { create: create, parseBuild: parseBuild, isStamped: isStamped, runningBuild: runningBuild };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root && typeof root === 'object') root.kmUpdate = api;
})(typeof window !== 'undefined' ? window : globalThis);
