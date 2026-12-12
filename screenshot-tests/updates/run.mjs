// KM update-path suite: real sw.js, real index.html, real app scripts,
// real kmUpdate.js, in headless Chromium against a local origin whose
// "deployed build" the harness swaps underneath the open page.
//
// Part 1 (node): kmUpdate.js decision logic through its real module with
//   an injected fetch — splash/garbage never reloads, a new build reloads
//   once, a stale document cannot loop, unstamped builds never check.
// Part 2 (browser, service worker live):
//   U0 a phone on the previous worker (origin/main's sw.js and caches)
//      resumes after this build deploys -> reloads ONCE by itself, the new
//      worker controls, the old caches are retired.
//   U1 resume after a one-file deploy -> reloads into it by itself; only
//      the document, version.json, the worker script and the ONE changed
//      file come from the origin — every unchanged tagged file is served
//      from the cache.
//   U2 resume with nothing deployed -> no reload, one version.json request.
//   U3 version.json answered by the bot-check splash -> no reload.
//   U4 version.json ahead of the document (stale doc upstream) -> one
//      reload, then the cooldown holds: no loop.
//   U5 an UNTAGGED file edited -> reaches the page within two loads
//      (stale-while-revalidate), where it used to be cached forever.
//   U6 "Click To Clear Cache" really clears the asset cache.
//   U7 version label shows the new version on the update's first load.
//   D1 deploy.yml and promote.yml upload index.html after every other file and
//      version.json last, and stamps both with one build id.
//
// Run:
//   npm i --prefix /tmp/rbdeps jquery@3.5.1 underscore@1.13.6 backbone@1.5.0
//   RB_DEPS=/tmp/rbdeps/node_modules node screenshot-tests/updates/run.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const PORT = Number(process.env.KMU_PORT || 8951);
const ORIGIN = 'http://127.0.0.1:' + PORT; // not "localhost": the app skips the worker there
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('playwright-core')); }
const DEPS = process.env.RB_DEPS || path.join(HERE, '..', 'node_modules');
const LIBS = {
    'jquery.js': path.join(DEPS, 'jquery', 'dist/jquery.min.js'),
    'underscore.js': path.join(DEPS, 'underscore', 'underscore-umd-min.js'),
    'backbone.js': path.join(DEPS, 'backbone', 'backbone.js')
};
for (const [k, f] of Object.entries(LIBS)) {
    if (!fs.existsSync(f)) { console.log('NOT RUN — missing ' + k + ' at ' + f + ' (set RB_DEPS)'); process.exit(2); }
}

let failures = 0, passes = 0;
function check(name, ok, detail) {
    if (ok) { passes++; console.log('  PASS', name); }
    else { failures++; console.log('  FAIL', name, detail ? '— ' + detail : ''); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------------
// Part 1 — kmUpdate decision logic (real module)
// ---------------------------------------------------------------------
console.log('Part 1: kmUpdate.js logic');
{
    const U = require(path.join(ROOT, 'scripties', 'kmUpdate.js'));
    const fakeDoc = (b) => ({ querySelector: () => ({ getAttribute: () => b }) });
    const store = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
    const resp = (body, ct = 'application/json', ok = true) => ({ ok, headers: { get: () => ct }, text: async () => body });
    let t = 1000;
    const mk = (build, answer, storage = store()) => {
        const s = { reloads: 0, fetches: 0 };
        s.u = U.create({ document: fakeDoc(build), storage, now: () => t, reload: () => { s.reloads++; }, minGapMs: 30000, reloadCooldownMs: 120000,
            fetch: async () => { s.fetches++; return typeof answer === 'function' ? answer() : answer; } });
        return s;
    };
    check('parseBuild reads {"build"}', U.parseBuild('{"build":"abc"}') === 'abc');
    check('parseBuild rejects splash html', U.parseBuild('<html>checking your browser</html>') === null);
    check('parseBuild rejects missing field', U.parseBuild('{"x":1}') === null);
    let s = mk('dev', resp('{"build":"B"}'));
    check('unstamped build never checks', (await s.u.check('resume')) === 'unstamped' && s.fetches === 0);
    s = mk('A', resp('{"build":"A"}'));
    check('same build -> current, no reload', (await s.u.check('resume')) === 'current' && s.reloads === 0);
    check('second check inside the gap is throttled', (await s.u.check('resume')) === 'throttled' && s.fetches === 1);
    s = mk('A', resp('<html>splash</html>', 'text/html'));
    check('splash answer -> no reload', (await s.u.check('resume')) === 'unreadable' && s.reloads === 0);
    s = mk('A', resp('{"build":"B"}', 'application/json', false));
    check('error status -> no reload', (await s.u.check('resume')) === 'unreadable' && s.reloads === 0);
    s = mk('A', () => { throw new Error('offline'); });
    check('offline -> no reload', (await s.u.check('resume')) === 'offline' && s.reloads === 0);
    const shared = store();
    s = mk('A', resp('{"build":"B"}'), shared);
    check('new build -> reload once', (await s.u.check('resume')) === 'reloading' && s.reloads === 1);
    // The reload came back with the SAME old document (stale upstream).
    t += 31000;
    s = mk('A', resp('{"build":"B"}'), shared);
    check('stale document after reload -> cooldown, no loop', (await s.u.check('resume')) === 'cooldown' && s.reloads === 0);
    t += 130000;
    s = mk('A', resp('{"build":"B"}'), shared);
    check('after the cooldown it may try once more', (await s.u.check('resume')) === 'reloading' && s.reloads === 1);
}

// ---------------------------------------------------------------------
// Part 2 — real app + real service worker
// ---------------------------------------------------------------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.csv': 'text/csv', '.txt': 'text/plain' };
const OLD_SW = (() => { try { return execFileSync('git', ['show', (process.env.KMU_OLD_REF || 'origin/main') + ':sw.js'], { cwd: ROOT, encoding: 'utf8' }); } catch (e) { return null; } })();

const everFetched = new Set(); // every URL the origin has ever served
// The "deployed" state of the origin.
const state = {
    build: 'A',
    version: null,          // version.json build (defaults to state.build)
    versionSplash: false,
    swBody: null,           // override sw.js bytes
    indexEdits: [],         // [from, to] replacements applied to index.html
    files: {},              // path -> body override
    log: []
};
function renderIndex() {
    let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    html = html.replace(/ integrity="[^"]*"/g, '');
    html = html.replace('<meta name="km-build" content="dev">', '<meta name="km-build" content="' + state.build + '">');
    // Third-party libs from CDNs, served locally (same as the other suites).
    html = html.replace(/<script([^>]*?) src="https?:\/\/[^"]*?(jquery|underscore|backbone)[^"]*"/g, (m, a, lib) => '<script' + a + ' src="/__lib/' + lib + '.js"');
    html = html.replace(/<script([^>]*?) src="https?:\/\/[^"]*"/g, '<script$1 src="/__lib/empty.js"');
    html = html.replace(/<link([^>]*?) href="https?:\/\/[^"]*"/g, '<link$1 href="/__lib/empty.css"');
    for (const [a, b] of state.indexEdits) html = html.split(a).join(b);
    return html;
}
const server = http.createServer((req, res) => {
    const u = new URL(req.url, ORIGIN);
    let p = decodeURIComponent(u.pathname);
    if (p === '/') p = '/index.html';
    state.log.push(p + u.search);
    everFetched.add(p + u.search);
    if (p.startsWith('/__lib/')) {
        const name = p.slice(7);
        if (LIBS[name]) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(fs.readFileSync(LIBS[name])); return; }
        res.writeHead(200, { 'Content-Type': name.endsWith('.css') ? 'text/css' : 'text/javascript' }); res.end(''); return;
    }
    if (p === '/index.html') { res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(renderIndex()); return; }
    if (p === '/version.json') {
        if (state.versionSplash) { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<html><body>Checking your browser…</body></html>'); return; }
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ build: state.version || state.build })); return;
    }
    if (p === '/sw.js' && state.swBody) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(state.swBody); return; }
    if (state.files[p] != null) { res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(state.files[p]); return; }
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));
// Everything off-origin fails fast (fonts, analytics, the app-strip): a
// hanging third-party request would otherwise hold the load event.
const launchOpts = { args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] };
if (process.env.CHROME_PATH) launchOpts.executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(launchOpts);
const ctx = await browser.newContext({ viewport: { width: 412, height: 900 } });
// Harness timing only: no throttle between resumes, quick boot check.
await ctx.addInitScript(() => { window.kmUpdateConfig = { minGapMs: 0, bootDelayMs: 300, reloadCooldownMs: 120000 }; });
const page = await ctx.newPage();
page.on('crash', () => console.log('  PAGE CRASHED (renderer)'));
page.on('close', () => console.log('  page closed'));
page.on('pageerror', e => { if (process.env.KMU_DEBUG) console.log('  PAGEERROR:', String(e.stack || e).slice(0, 300)); });
let loads = 0;
page.on('load', () => { loads++; });

const appReady = async () => {
    try { await page.waitForFunction(() => typeof mainControllerEngage === 'function' && document.readyState === 'complete', null, { timeout: 60000 }); }
    catch (e) {
        const st = await page.evaluate(() => ({ url: location.href, rs: document.readyState, mc: typeof mainControllerEngage, title: document.title, body: (document.body && document.body.innerText || '').slice(0, 200) })).catch(err => String(err));
        console.log('  appReady timeout; page state:', JSON.stringify(st), 'last origin log:', state.log.slice(-8).join(' '));
        throw e;
    }
};
const build = () => page.evaluate(() => document.querySelector('meta[name="km-build"]').content);
const controlled = () => page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller), null, { timeout: 30000 });
const swUrl = () => page.evaluate(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL);
const cacheKeys = () => page.evaluate(() => caches.keys());
const tagPage = () => page.evaluate(() => { window.__kmuTag = Math.random(); return window.__kmuTag; });
const pageTag = () => page.evaluate(() => window.__kmuTag);
// Background, then foreground — what a phone does when the app is resumed.
const resume = () => page.evaluate(() => {
    // (The app defines its own global "Event", so build DOM events this way.)
    const fire = () => { const e = document.createEvent('Event'); e.initEvent('visibilitychange', false, false); document.dispatchEvent(e); };
    const set = (v) => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
    set('hidden'); fire();
    set('visible'); fire();
});
async function waitBuild(b, ms = 20000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        try { if ((await build()) === b) return true; } catch (e) { /* navigating */ }
        await sleep(200);
    }
    return false;
}
const settle = async () => { await appReady(); await sleep(1200); };

console.log('Part 2: real app + service worker');
try {
    // ---- U0: device on the v1.342 worker upgrades by resuming --------
    const CUR_SW = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const swVer = (t) => (t.match(/km-optimizer-v([\d.]+)/) || [])[1];
    const curVer = swVer(CUR_SW);
    if (OLD_SW && OLD_SW !== CUR_SW) {
        const oldVer = swVer(OLD_SW);
        state.build = 'A0'; state.swBody = OLD_SW;
        await page.goto(ORIGIN + '/index.html#tools', { waitUntil: 'load' });
        await appReady(); await controlled(); await settle();
        const keys0 = await cacheKeys();
        check('U0 setup: phone runs the previous worker (v' + oldVer + ')', keys0.includes('km-optimizer-v' + oldVer), keys0.join(','));
        state.build = 'A'; state.swBody = null; // deploy this branch
        const tag = await tagPage(); const loads0 = loads;
        await resume();
        const ok = await waitBuild('A');
        await appReady(); await sleep(2500);
        check('U0 resume -> reloaded itself into the new build', ok && (await pageTag()) !== tag, 'build=' + (await build()));
        check('U0 exactly one reload', loads - loads0 === 1, 'loads=' + (loads - loads0));
        // The new worker installs in the background of that load; give it time.
        await page.waitForFunction(() => /&b=A$/.test((navigator.serviceWorker.controller || {}).scriptURL || ''), null, { timeout: 30000 }).catch(() => null);
        // Zombie caches re-created by the old worker's in-flight requests are
        // retired again on the next build check (kmUpdate polls version.json).
        await page.evaluate(() => fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).catch(() => null);
        await page.waitForFunction(async () => (await caches.keys()).length === 2, null, { timeout: 10000, polling: 250 }).catch(() => null);
        await page.waitForFunction((v) => ((document.getElementById('kmVersionLabel') || {}).textContent || '').includes('v' + v + ' '), curVer, { timeout: 5000 }).catch(() => null);
        const keys1 = await cacheKeys();
        const assetName = (CUR_SW.match(/const assetCache = "([^"]+)"/) || [])[1];
        check('U0 new worker controls and old caches are retired',
            /sw\.js\?v=\d+&b=A$/.test(await swUrl() || '') && keys1.length === 2 && keys1.includes('km-optimizer-v' + curVer) && keys1.includes(assetName),
            (await swUrl()) + ' ' + keys1.join(','));
        const label = await page.evaluate(() => (document.getElementById('kmVersionLabel') || {}).textContent || '');
        check('U7 version label shows v' + curVer + ' on the update\'s first load', label.includes('v' + curVer + ' '), label);
    } else {
        console.log('  SKIP U0 (no older sw.js at KMU_OLD_REF to upgrade from)');
        state.build = 'A';
        await page.goto(ORIGIN + '/index.html#tools', { waitUntil: 'load' });
        await appReady(); await controlled(); await settle();
    }
    // A fully controlled, warmed load of build A.
    await page.reload({ waitUntil: 'load' }); await settle();

    // ---- U1: one-file deploy, resume ---------------------------------
    {
        const wn = fs.readFileSync(path.join(ROOT, 'scripties', 'whatsNew.js'), 'utf8');
        const m = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/scripties\/whatsNew\.js\?v=(\d+)/);
        state.build = 'B';
        state.indexEdits = [['scripties/whatsNew.js?v=' + m[1], 'scripties/whatsNew.js?v=' + (Number(m[1]) + 1)]];
        state.files['/scripties/whatsNew.js'] = wn + '\nwindow.__kmuBuildB = true;\n';
        state.log = [];
        const before = new Set(everFetched);
        const tag = await tagPage(); const loads0 = loads;
        await resume();
        const ok = await waitBuild('B');
        await appReady(); await sleep(2500);
        check('U1 resume -> reloaded itself into build B (no manual refresh)', ok && (await pageTag()) !== tag);
        check('U1 the changed file is the new one', await page.evaluate(() => window.__kmuBuildB === true));
        check('U1 exactly one reload', loads - loads0 === 1, 'loads=' + (loads - loads0));
        const fetched = state.log.filter(p => !p.startsWith('/__lib/'));
        const tagged = fetched.filter(p => /\?v=/.test(p) && !p.startsWith('/sw.js'));
        // (A 404 is never cached, so a missing file is re-requested by design.)
        const exists = (p) => state.files[p.split('?')[0]] != null || fs.existsSync(path.join(ROOT, decodeURIComponent(p.split('?')[0])));
        const refetched = tagged.filter(p => before.has(p) && exists(p));
        check('U1 the changed file was downloaded', tagged.some(p => /whatsNew\.js\?v=/.test(p)), tagged.join(' '));
        check('U1 no tagged file the device already had was downloaded again', refetched.length === 0, refetched.join(' '));
        check('U1 the document and version.json were fetched', fetched.some(p => p.startsWith('/index.html')) && fetched.some(p => p.startsWith('/version.json')));
    }

    // ---- U2: resume, nothing new ---------------------------------------
    {
        state.log = [];
        const tag = await tagPage();
        await resume(); await sleep(2000);
        check('U2 resume with nothing deployed -> no reload', (await pageTag()) === tag);
        const v = state.log.filter(p => p.startsWith('/version.json'));
        // (The browser's own worker-script update checks, /sw.js, may land
        // here on their own schedule; they are not app downloads.)
        const other = state.log.filter(p => !p.startsWith('/version.json') && !p.startsWith('/sw.js'));
        check('U2 one version.json request, nothing else from the app', v.length === 1 && other.length === 0, state.log.join(' '));
    }

    // ---- U3: splash on version.json ------------------------------------
    {
        state.versionSplash = true; state.version = 'C';
        const tag = await tagPage();
        await resume(); await sleep(2000);
        check('U3 bot-check splash on version.json -> no reload', (await pageTag()) === tag);
        state.versionSplash = false; state.version = null;
    }

    // ---- U4: version.json ahead of the document -------------------------
    {
        state.version = 'C'; // the document still says B
        const loads0 = loads;
        await resume();
        await page.waitForEvent('load', { timeout: 15000 }).catch(() => null);
        await appReady(); await sleep(1500);
        const tag = await tagPage();
        await resume(); await sleep(2000);
        await resume(); await sleep(2000);
        check('U4 stale document: one reload, then the cooldown holds (no loop)', loads - loads0 === 1 && (await pageTag()) === tag, 'loads=' + (loads - loads0));
        state.version = null;
        await page.evaluate(() => sessionStorage.removeItem('kmUpdateReloadedFor'));
    }

    // ---- U5: untagged file edited --------------------------------------
    {
        const f = '/scripties/contactMe.js';
        const orig = fs.readFileSync(path.join(ROOT, f), 'utf8');
        state.files[f] = orig + '\nwindow.__kmuUntagged = 2;\n';
        let seen = false;
        for (let i = 0; i < 2 && !seen; i++) {
            await page.reload({ waitUntil: 'load' }); await settle();
            seen = await page.evaluate(() => window.__kmuUntagged === 2);
        }
        check('U5 edited untagged file reaches the page within two loads', seen);
    }

    // ---- U6: Click To Clear Cache --------------------------------------
    {
        await page.evaluate(async () => { const c = await caches.open('km-assets-v2'); await c.put('/kmu-sentinel.js?v=1', new Response('x')); });
        const p = page.waitForEvent('load', { timeout: 20000 });
        await page.evaluate(() => { userHardReload(); });
        await p; await settle();
        const gone = await page.evaluate(async () => !(await caches.match('/kmu-sentinel.js?v=1')));
        check('U6 Click To Clear Cache empties the asset cache', gone);
        const keys = await cacheKeys();
        check('U6 caches refill after the clear', keys.includes('km-assets-v2'), keys.join(','));
    }
} catch (e) {
    failures++; console.log('  FAIL harness error —', e && e.stack || e);
}
await browser.close();
server.close();

// ---------------------------------------------------------------------
// D1 — deploy ordering (the workflow that ships to kmtest)
// ---------------------------------------------------------------------
console.log('Part 3: deploy workflows (kmtest deploy + live promote)');
{
    for (const wf of ['deploy.yml', 'promote.yml']) {
        const y = fs.readFileSync(path.join(ROOT, '.github', 'workflows', wf), 'utf8');
        // Searched from the mirror on: deploy.yml's incremental step (below)
        // has its own puts earlier in the file.
        const iMirror = y.indexOf('mirror -R'), iSw = y.indexOf('put sw.js', iMirror), iIdx = y.indexOf('put index.html', iMirror), iVer = y.indexOf('put version.json', iMirror);
        const mirrorLine = y.slice(iMirror, y.indexOf('\n', iMirror));
        // Anchored to the repo root: a bare --exclude-glob index.html would also
        // skip index.html in subfolders such as news/.
        check('D1 ' + wf + ': mirror excludes the three late files (root only)', mirrorLine.includes('--exclude ^sw[.]js$') && mirrorLine.includes('--exclude ^index[.]html$') && mirrorLine.includes('--exclude ^version[.]json$') && !/--exclude-glob (sw\.js|index\.html|version\.json)/.test(mirrorLine));
        check('D1 ' + wf + ': order: mirror, sw.js, index.html, version.json', iMirror > 0 && iMirror < iSw && iSw < iIdx && iIdx < iVer);
        if (wf === 'deploy.yml') {
            // Incremental upload (changed files only): same order, deletions last.
            const a = y.indexOf('Upload changed files'), b = y.indexOf('mirror -R');
            const inc = a > 0 && b > a ? y.slice(a, b) : '';
            const jFiles = inc.indexOf('done < /tmp/up.txt'), jSw = inc.indexOf('put sw.js'), jIdx = inc.indexOf('put index.html'), jVer = inc.indexOf('put version.json'), jRm = inc.indexOf('rm -f');
            check('D1 deploy.yml incremental: excludes the three late files from the diff', /sw\\\.js\$\|index\\\.html\$\|version\\\.json\$/.test(inc));
            check('D1 deploy.yml incremental: order: changed files, sw.js, index.html, version.json, deletions', jFiles > 0 && jFiles < jSw && jSw < jIdx && jIdx < jVer && jVer < jRm);
        }
        check('D1 ' + wf + ': build stamp written to index.html and version.json', /km-build" content="'"\$BUILD"'"/.test(y) && /> version\.json/.test(y));
    }
}

console.log('\n' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
