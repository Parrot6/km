// Record Babies upload / merge / stats suite.
//
// Composes the REAL app: index.html served from the repo root in
// headless Chromium, so the real recordBabiesController.js runs on top
// of the real kmSync.js api path (kmApi: token, splash discipline,
// {ok,status,json,html} shape) and the real kmAuth session predicate.
// Only the network is faked: /KM/* is answered by a small stateful
// backend that mirrors app/Controllers/KM.php in Parrot6Site —
// recordBabiesBulk / recordBaby (with the client_ref idempotency key
// and its UNIQUE (account_id, client_ref) behaviour), and the paged
// recordedBabies fetch (?before_id, complete, next_before_id).
//
//   STATS   per-parent gate: a record with one usable parent list and
//           one empty / unreadable one is left out of BOTH sides.
//   ADOPT   an empty "[]" server list never replaces a local list.
//   DEDUPE  a bulk answer lost in transit is retried without adding
//           rows (and the control run without the server key shows
//           the duplication the key prevents).
//   UNSENT  a same-counts legacy row can't claim a queued record.
//   REF     a ref row binds its own record, even one still unsent.
//   SAME    same-counts babies from another device (refs) are kept
//           and never pruned by content.
//   PAGE    paged fetch reads every page; nothing is re-queued for
//           being on a later page; an old non-paging server's full
//           page re-queues nothing; a genuinely missing row still is.
//   WEDGE   a flush that throws releases its in-flight latch.
//   SHEET   the sheet itself: parent names on every tile (fetched rows
//           matched from the roster by trait list), the pair filter
//           scoping the stats, the breakdown expander above the list.
//   VANISH  a parent that disappears from the roster after the sheet
//           rendered (sync removing it) is restored from an intact
//           record of the same parent; with no source anywhere, the
//           status line names the missing parent.
//   CONF    each headline rate carries its 95% Wilson ± (checked
//           against an independent computation).
//   STREAK  streaks and drift: rolling-window rate and chance band,
//           earlier vs recent half, longest good / poor runs and a
//           runs test, each checked against an independent computation.
//   RECOVER re-snapshot recovery: damaged sides of the pair's records
//           get the parents' current roster lists (usable lists and
//           records whose parent is not on the roster are untouched),
//           recovered records are marked, uploaded rows are repaired
//           through recordBabiesRepair (only where the stored list is
//           unusable), unsent ones post their recovered lists, and a
//           later fetch keeps them — Records counted goes from the
//           intact records alone to every recoverable one.
//
// Run:
//   npm i --prefix /tmp/rbdeps jquery@3.5.1 underscore@1.13.6 backbone@1.5.0 chart.js@2.9.4   # once
//   RB_DEPS=/tmp/rbdeps/node_modules node screenshot-tests/recordbabies/run.mjs
// Needs the `playwright` (or `playwright-core`) package resolvable and
// a Chromium it can launch (set CHROME_PATH to override).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const PORT = 8951;
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('playwright-core')); }
const DEPS = process.env.RB_DEPS || path.join(HERE, '..', 'node_modules');
const depFile = (pkg, rel) => path.join(DEPS, pkg, rel);
const LIBS = {
    jquery: depFile('jquery', 'dist/jquery.min.js'),
    underscore: depFile('underscore', 'underscore-umd-min.js'),
    backbone: depFile('backbone', 'backbone.js'),
    chartjs: depFile('chart.js', 'dist/Chart.js')
};
for (const [k, f] of Object.entries(LIBS)) {
    if (!fs.existsSync(f)) { console.log('NOT RUN — missing ' + k + ' at ' + f + ' (set RB_DEPS)'); process.exit(2); }
}

let failures = 0, passes = 0;
function check(name, ok, detail) {
    if (ok) { passes++; console.log('  PASS', name); }
    else { failures++; console.log('  FAIL', name, detail ? '— ' + detail : ''); }
}

// ---------------------------------------------------------------------
// Fake backend (mirrors KM.php's record_babies endpoints)
// ---------------------------------------------------------------------
function freshBackend(opts) {
    return Object.assign({
        rows: [],             // {id, XX, XY, Legendary, ..., Mythical, client_ref}
        nextId: 1000,
        uniqueRefs: true,     // the client_ref column + key exist
        pageSize: 500,
        paging: true,         // false: a pre-paging server (newest pageSize, no flags)
        dropBulkResponses: 0, // land the batch, then lose the answer
        identity: 'old',      // 'old': server predates parent ids; 'columns': stored; 'nocolumns': new code, migration not run
        log: []
    }, opts || {});
}
let backend = freshBackend();

const ID_COLS = ['xx_uuid', 'xy_uuid', 'xx_name', 'xy_name'];
function publicRow(row) {
    const out = Object.assign({}, row);
    for (const k of ID_COLS) delete out[k];
    if (backend.identity !== 'old') for (const k of ID_COLS) out[k] = backend.identity === 'columns' && row[k] ? row[k] : null;
    return out;
}
function insertRow(rec) {
    const ref = typeof rec.client_ref === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(rec.client_ref) ? rec.client_ref : null;
    if (ref && backend.uniqueRefs) {
        const existing = backend.rows.find(r => r.client_ref === ref);
        if (existing) return { id: existing.id, duplicate: true };
    }
    const row = {
        id: backend.nextId++, XX: rec.XX, XY: rec.XY,
        Legendary: rec.Legendary | 0, Exceptional: rec.Exceptional | 0,
        Impressive: rec.Impressive | 0, Normal: rec.Normal | 0,
        Mythical: rec.Mythical == null ? null : rec.Mythical | 0,
        Quality: null, player_name: rec.player_name || null,
        client_ref: backend.uniqueRefs ? ref : null
    };
    if (backend.identity === 'columns') for (const k of ID_COLS) row[k] = typeof rec[k] === 'string' && rec[k] ? rec[k] : null;
    backend.rows.push(row);
    return { id: row.id, duplicate: false };
}

// Returns {status, body} or {abort: true} (the answer is lost).
function handleKm(u, method, postData) {
    const p = u.pathname;
    if (p.endsWith('/recordBabiesBulk')) {
        const body = JSON.parse(postData || '{}');
        backend.log.push({ kind: 'bulk', n: (body.records || []).length });
        const results = (body.records || []).map((rec, index) => Object.assign({ index, ok: true }, insertRow(rec)));
        if (backend.dropBulkResponses > 0) { backend.dropBulkResponses--; return { abort: true }; }
        return { status: 200, body: { ok: true, results, inserted: results.length } };
    }
    if (p.endsWith('/recordBabiesRepair')) {
        if (backend.noRepairEndpoint) return { status: 404, html: true };
        const body = JSON.parse(postData || '{}');
        backend.log.push({ kind: 'repair', n: (body.repairs || []).length });
        const usable = v => { try { const a = JSON.parse(v); return Array.isArray(a) && a.length > 0; } catch (e) { return false; } };
        const results = (body.repairs || []).map((rp, index) => {
            const row = backend.rows.find(r => r.id === rp.id);
            if (!row) return { index, ok: false, error: 'not_found' };
            const repaired = [];
            for (const side of ['XX', 'XY']) {
                if (Array.isArray(rp[side]) && rp[side].length && !usable(row[side])) { row[side] = JSON.stringify(rp[side]); repaired.push(side); }
            }
            if (backend.identity === 'columns') for (const k of ID_COLS) {
                if (typeof rp[k] === 'string' && rp[k] && !row[k]) { row[k] = rp[k]; repaired.push(k); }
            }
            return { index, ok: true, id: rp.id, repaired };
        });
        return { status: 200, body: { ok: true, results, repaired: results.filter(r => r.repaired && r.repaired.length).length } };
    }
    if (p.endsWith('/recordBaby')) {
        const rec = JSON.parse(postData || '{}');
        backend.log.push({ kind: 'single' });
        return { status: 200, body: Object.assign({ ok: true }, insertRow(rec)) };
    }
    if (p.endsWith('/recordedBabies')) {
        backend.log.push({ kind: 'fetch', before: u.searchParams.get('before_id') });
        const before = parseInt(u.searchParams.get('before_id') || '0', 10);
        const all = backend.rows.slice().sort((a, b) => b.id - a.id).filter(r => !before || r.id < before);
        const page = all.slice(0, backend.pageSize).map(publicRow);
        if (!backend.paging) return { status: 200, body: { records: page, count: page.length } };
        const complete = all.length <= backend.pageSize;
        return { status: 200, body: { records: page, count: page.length, complete,
            next_before_id: complete ? null : page[page.length - 1].id } };
    }
    if (p.endsWith('/syncState')) return { status: 200, body: { account_id: 1, sync_counter: 1, nobles: [], blobs: [] } };
    if (p.endsWith('/claimIdentity')) return { status: 200, body: { status: 'claimed' } };
    return { status: 200, body: {} };
}

// ---------------------------------------------------------------------
// Real app harness
// ---------------------------------------------------------------------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    let data = fs.readFileSync(file);
    if (p.endsWith('.html')) data = Buffer.from(data.toString('utf8').replace(/ integrity="[^"]*"/g, ''), 'utf8');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
});
await new Promise(r => server.listen(PORT, r));
const launchOpts = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const browser = await chromium.launch(launchOpts);

async function newCasePage(seeds) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 900 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.route('**/*', async (route) => {
        const url = route.request().url();
        if (url.startsWith('http://localhost')) return route.continue();
        if (url.includes('parrot6.com/KM/')) {
            const out = handleKm(new URL(url), route.request().method(), route.request().postData());
            if (out.abort) return route.abort('connectionreset');
            if (out.html) return route.fulfill({ status: out.status, contentType: 'text/html', body: '<html>404</html>' });
            return route.fulfill({ status: out.status, contentType: 'application/json', body: JSON.stringify(out.body) });
        }
        if (url.includes('parrot6.com/RecipeHero')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"valid":true,"email":"test@example.com","name":"Test"}' });
        if (url.includes('/jquery')) return route.fulfill({ path: LIBS.jquery, contentType: 'text/javascript' });
        if (url.includes('underscore')) return route.fulfill({ path: LIBS.underscore, contentType: 'text/javascript' });
        if (url.includes('backbone')) return route.fulfill({ path: LIBS.backbone, contentType: 'text/javascript' });
        if (url.includes('Chart.js/2.9.4')) return route.fulfill({ path: LIBS.chartjs, contentType: 'text/javascript' });
        return route.fulfill({ status: 200, body: '', contentType: 'text/javascript' });
    });
    await page.addInitScript((s) => {
        if (sessionStorage.getItem('rbSeeded')) return;
        sessionStorage.setItem('rbSeeded', '1');
        localStorage.setItem('recipeHeroSession', 'faketoken');
        localStorage.setItem('kmAuthProfile', JSON.stringify({ email: 'test@example.com', name: 'Test' }));
        localStorage.setItem('playerNameInput', 'Tester');
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }, seeds);
    page.on('pageerror', e => { if (process.env.RB_DEBUG) console.log('  PAGEERROR:', String(e.stack).slice(0, 600)); });
    await page.goto('http://localhost:' + PORT + '/index.html#tools', { waitUntil: 'load' });
    await page.waitForFunction(() => window.kmSync && typeof window.kmSync.api === 'function'
        && typeof flushRecordBabyOutbox === 'function' && window.kmAuth && window.kmAuth.isSignedIn(), null, { timeout: 20000 });
    return { ctx, page };
}
const getList = page => page.evaluate(() => JSON.parse(localStorage.getItem('RecordedBabies') || '[]'));
const stats = page => page.evaluate(() => recordBabyInheritanceStats());

// Fixture lists: Parent A (Abdiel-like, long) and Parent B.
// Real trait ids (the roster rehydrates nobles through TraitList).
const A = ['StaunchLegendary', 'FanaticalExceptional', 'InspiringImpressive', 'FanaticalNormal', 'InbredNormal'];
const B = ['InspiringLegendary', 'StaunchExceptional', 'FanaticalImpressive', 'InspiringNormal', 'StaunchImpressive'];
let seq = 0;
const rec = (extra) => Object.assign({
    id: 'rb-t' + (seq++).toString(36) + '-x', ts: 1765300000000 + seq, date: null,
    breeder1: { name: 'A', uuid: 'ua', traits: A.slice() },
    breeder2: { name: 'B', uuid: 'ub', traits: B.slice() },
    counts: { Normal: 1, Impressive: 1, Exceptional: 0, Legendary: 0, Mythical: 0 },
    sent: false
}, extra || {});

// --- STATS -----------------------------------------------------------
console.log('STATS: per-parent gate');
{
    backend = freshBackend();
    const good = rec({ sent: true, serverId: 1 });
    const oneEmpty = rec({ sent: true, serverId: 2, breeder1: { name: 'A', uuid: 'ua', traits: [] },
        counts: { Normal: 2, Impressive: 1, Exceptional: 1, Legendary: 1, Mythical: 0 } });
    const unreadable = rec({ sent: true, serverId: 3, breeder2: { name: 'B', uuid: 'ub', traits: '["ToughLeg' } });
    const { ctx, page } = await newCasePage({ RecordedBabies: [good, oneEmpty, unreadable] });
    const s = await stats(page);
    check('STATS: only the record with both parents usable counts', s.usable === 1, 'usable=' + s.usable);
    check('STATS: babies are that record\'s alone', s.totalBabies === 2, 'babies=' + s.totalBabies);
    check('STATS: entries exclude Inbred and span both parents', s.totalEntries === 9, 'entries=' + s.totalEntries);
    check('STATS: no rate above 100%', ['Normal', 'Impressive', 'Exceptional', 'Legendary'].every(r => !s.entries[r] || s.babies[r] <= s.entries[r]));
    await ctx.close();
}

// --- ADOPT -----------------------------------------------------------
console.log('ADOPT: an empty server list never replaces a local list');
{
    backend = freshBackend();
    const damaged = rec({ sent: true, serverId: 1000, breeder1: { name: 'A', uuid: 'ua', traits: '["StaunchLeg' } });
    backend.rows.push({ id: 1000, XX: '[]', XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: damaged.id });
    backend.nextId = 1001;
    const { ctx, page } = await newCasePage({ RecordedBabies: [damaged] });
    const before = await stats(page);
    const ok = await page.evaluate(() => fetchRecordedBabies());
    const after = await stats(page);
    const list = await getList(page);
    check('ADOPT: fetch succeeded', ok === true);
    check('ADOPT: damaged local list kept (not turned into [])', typeof list[0].breeder1.traits === 'string', JSON.stringify(list[0].breeder1.traits));
    check('ADOPT: record stays out of the stats', before.usable === 0 && after.usable === 0, before.usable + '→' + after.usable);
    await ctx.close();
}

// --- DEDUPE ----------------------------------------------------------
console.log('DEDUPE: lost bulk answer is retried without duplicating');
for (const withKey of [true, false]) {
    backend = freshBackend({ uniqueRefs: withKey, dropBulkResponses: 1 });
    const queue = [rec(), rec(), rec()];
    const { ctx, page } = await newCasePage({ RecordedBabies: queue });
    await page.evaluate(() => flushRecordBabyOutbox());
    const list = await getList(page);
    const bulkCalls = backend.log.filter(l => l.kind === 'bulk').length;
    if (withKey) {
        check('DEDUPE: the chunk was retried after the lost answer', bulkCalls === 2, 'bulk calls=' + bulkCalls);
        check('DEDUPE: table holds exactly one row per record', backend.rows.length === 3, 'rows=' + backend.rows.length);
        check('DEDUPE: every record sent and pinned to its own row', list.every(r => r.sent === true
            && backend.rows.some(row => row.id === r.serverId && row.client_ref === r.id)));
    } else {
        check('DEDUPE control: without the server key the same retry doubles the rows', backend.rows.length === 6, 'rows=' + backend.rows.length);
    }
    await ctx.close();
}

// --- UNSENT ----------------------------------------------------------
console.log('UNSENT: a same-counts legacy row cannot claim a queued record');
{
    backend = freshBackend();
    const queued = rec();
    // A legacy (no client_ref) row with byte-identical content: a
    // v1.338 retry duplicate, or another baby with the same counts.
    backend.rows.push({ id: 1000, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: null });
    backend.nextId = 1001;
    const { ctx, page } = await newCasePage({ RecordedBabies: [queued] });
    // Merge alone first (no flush), exactly as the fetch runs it.
    await page.evaluate(rows => mergeRecordedBabiesFromServer(rows, true), backend.rows);
    let list = await getList(page);
    const mine = list.find(r => r.id === queued.id);
    check('UNSENT: queued record still unsent after the merge', mine && mine.sent !== true && !mine.serverId, JSON.stringify(mine && { sent: mine.sent, serverId: mine.serverId }));
    await page.evaluate(() => flushRecordBabyOutbox());
    check('UNSENT: and it uploads on the next flush', backend.rows.some(r => r.client_ref === queued.id));
    await ctx.close();
}

// --- REF -------------------------------------------------------------
console.log('REF: a ref row binds its own record');
{
    backend = freshBackend();
    const lostAnswer = rec(); // landed server-side, the phone never saw the id
    backend.rows.push({ id: 1000, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: lostAnswer.id });
    backend.nextId = 1001;
    const { ctx, page } = await newCasePage({ RecordedBabies: [lostAnswer] });
    await page.evaluate(() => fetchRecordedBabies());
    const list = await getList(page);
    check('REF: no fetched copy added', list.length === 1, 'list=' + list.length);
    check('REF: record bound to its row', list[0].sent === true && list[0].serverId === 1000);
    await ctx.close();
}

// --- SAME ------------------------------------------------------------
console.log('SAME: same-counts babies from another device are kept');
{
    backend = freshBackend();
    const mine = rec({ sent: true, serverId: 1000 });
    backend.rows.push({ id: 1000, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: mine.id });
    backend.rows.push({ id: 1001, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: 'rb-otherdevice-1' });
    backend.rows.push({ id: 1002, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: 'rb-otherdevice-2' });
    backend.nextId = 1003;
    const { ctx, page } = await newCasePage({ RecordedBabies: [mine] });
    await page.evaluate(() => fetchRecordedBabies());
    await page.evaluate(() => fetchRecordedBabies());
    const list = await getList(page);
    check('SAME: all three babies present after two fetches', list.length === 3, 'list=' + list.length);
    check('SAME: stats count all three', (await stats(page)).usable === 3);
    await ctx.close();
}

// --- PAGE ------------------------------------------------------------
console.log('PAGE: paged fetch never re-queues rows on later pages');
{
    backend = freshBackend({ pageSize: 5 });
    const locals = [];
    for (let i = 0; i < 12; i++) {
        const r = rec({ sent: true, serverId: 1000 + i });
        locals.push(r);
        backend.rows.push({ id: 1000 + i, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: r.id });
    }
    backend.nextId = 1012;
    const { ctx, page } = await newCasePage({ RecordedBabies: locals });
    await page.evaluate(() => fetchRecordedBabies());
    const list = await getList(page);
    const fetches = backend.log.filter(l => l.kind === 'fetch').length;
    check('PAGE: every page read', fetches === 3, 'fetch calls=' + fetches);
    check('PAGE: nothing re-queued', list.every(r => r.sent === true) && list.length === 12);
    check('PAGE: nothing re-posted', backend.rows.length === 12, 'rows=' + backend.rows.length);
    await ctx.close();
}
{
    // A pre-paging server: newest N only, no flags. A full page is
    // not proof of absence.
    backend = freshBackend({ pageSize: 500, paging: false });
    const locals = [];
    for (let i = 0; i < 501; i++) {
        const r = rec({ sent: true, serverId: 1000 + i });
        locals.push(r);
        backend.rows.push({ id: 1000 + i, XX: '["StaunchLegendary"]', XY: '["ToughLegendary"]', Legendary: 0, Exceptional: 0, Impressive: 0, Normal: 0, Mythical: 0, client_ref: r.id });
    }
    backend.nextId = 1501;
    const { ctx, page } = await newCasePage({ RecordedBabies: locals });
    await page.evaluate(() => fetchRecordedBabies());
    await page.waitForTimeout(300);
    check('PAGE: old server full page re-queues nothing', backend.rows.length === 501 && (await getList(page)).every(r => r.sent === true), 'rows=' + backend.rows.length);
    await ctx.close();
}
{
    backend = freshBackend({ pageSize: 5 });
    const kept = rec({ sent: true, serverId: 1000 });
    const lost = rec({ sent: true, serverId: 999 }); // its row was dropped
    backend.rows.push({ id: 1000, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: kept.id });
    backend.nextId = 1001;
    const { ctx, page } = await newCasePage({ RecordedBabies: [kept, lost] });
    await page.evaluate(() => fetchRecordedBabies());
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('RecordedBabies')).every(r => r.sent === true), null, { timeout: 10000 }).catch(() => {});
    check('PAGE: a genuinely missing row is re-queued and re-posted once', backend.rows.length === 2
        && backend.rows.some(r => r.client_ref === lost.id), 'rows=' + backend.rows.length);
    await ctx.close();
}

// --- WEDGE -----------------------------------------------------------
console.log('WEDGE: a throwing flush releases its latch');
{
    backend = freshBackend();
    const queue = [rec()];
    const { ctx, page } = await newCasePage({ RecordedBabies: queue });
    const second = await page.evaluate(async () => {
        const real = window.recordBabyMarkSent;
        window.recordBabyMarkSent = function () { window.recordBabyMarkSent = real; throw new Error('quota'); };
        await flushRecordBabyOutbox();
        const latched = recordBabyFlushInFlight;
        await flushRecordBabyOutbox();
        return { latched, sent: JSON.parse(localStorage.getItem('RecordedBabies'))[0].sent };
    });
    check('WEDGE: latch released after the throw', second.latched === false);
    check('WEDGE: the next flush completes the upload (no duplicate row)', second.sent === true && backend.rows.length === 1, 'rows=' + backend.rows.length);
    await ctx.close();
}

// --- SHEET -----------------------------------------------------------
console.log('SHEET: names on tiles, pair filter, expander');
{
    backend = freshBackend();
    const mk = (name, uuid, inh, inn) => ({ Name: name, UUID: uuid, Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Male', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: Object.fromEntries(inh.map(t => [t, {}])), InnateTraits: Object.fromEntries(inn.map(t => [t, {}])) });
    const ab = mk('Abdiel', 'ua', ['StaunchLegendary', 'FanaticalExceptional'], ['InspiringImpressive', 'FanaticalNormal', 'InbredNormal']);
    const ai = mk('Ailia Auriel', 'ub', ['InspiringLegendary', 'StaunchExceptional'], ['FanaticalImpressive', 'InspiringNormal', 'StaunchImpressive']);
    const ot = mk('Other', 'uo', ['FanaticalLegendary'], ['StaunchNormal']);
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' }, po = { name: 'Other', uuid: 'uo' };
    const r1 = rec({ sent: true, serverId: 1, date: '2026-12-08T10:00:00Z', breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb),
        counts: { Normal: 1, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 } });
    // swapped order: same pair
    const r2 = rec({ sent: true, serverId: 2, date: '2026-12-08T11:00:00Z', breeder1: Object.assign({ traits: B.slice() }, pb), breeder2: Object.assign({ traits: A.slice() }, pa),
        counts: { Normal: 1, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 } });
    const r3 = rec({ sent: true, serverId: 3, date: '2026-12-08T12:00:00Z', breeder1: Object.assign({ traits: ['FanaticalLegendary', 'StaunchNormal'] }, po), breeder2: Object.assign({ traits: B.slice() }, pb),
        counts: { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 2, Mythical: 0 } });
    const fetched = { id: 'srv-4', serverId: 4, ts: 4, date: null, fetched: true, sent: true,
        breeder1: { name: '', uuid: null, traits: A.slice() }, breeder2: { name: '', uuid: null, traits: B.slice() },
        counts: { Normal: 0, Impressive: 1, Exceptional: 0, Legendary: 0, Mythical: 0 } };
    for (const r of [r1, r2, r3]) backend.rows.push({ id: r.serverId, XX: JSON.stringify(r.breeder1.traits), XY: JSON.stringify(r.breeder2.traits), Legendary: r.counts.Legendary, Exceptional: 0, Impressive: 0, Normal: r.counts.Normal, Mythical: 0, client_ref: r.id });
    backend.rows.push({ id: 4, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 0, Mythical: 0, client_ref: 'rb-elsewhere' });
    backend.nextId = 5;
    const { ctx, page } = await newCasePage({ Nobles: { Abdiel: ab, 'Ailia Auriel': ai, Other: ot }, RecordedBabies: [r1, r2, r3, fetched] });
    await page.evaluate(() => { location.hash = '#recordBabies'; });
    await page.waitForFunction(() => document.querySelectorAll('#recordBabyRecordsList .recordBabyRecordHead').length === 4, null, { timeout: 15000 });
    const heads = await page.$$eval('#recordBabyRecordsList .recordBabyRecordHead', els => els.map(e => e.textContent));
    check('SHEET: every tile names its parents', heads.every(h => /Abdiel|Ailia Auriel|Other/.test(h)) && !heads.some(h => /Server record/.test(h)), JSON.stringify(heads));
    check('SHEET: a fetched row is named from the roster', heads.includes('Abdiel + Ailia Auriel'), JSON.stringify(heads));
    const opts = await page.$$eval('#recordBabyPairFilter option', els => els.map(e => [e.value, e.textContent]));
    check('SHEET: dropdown lists All + each pair once (swapped order is the same pair)', opts.length === 3
        && opts[0][0] === '' && opts.some(o => o[0] === 'Abdiel + Ailia Auriel' && /\(3\)/.test(o[1])) && opts.some(o => o[0] === 'Ailia Auriel + Other'), JSON.stringify(opts));
    const allUsable = await page.evaluate(() => recordBabyInheritanceStats(recordBabyPairFilter()).usable);
    await page.selectOption('#recordBabyPairFilter', 'Abdiel + Ailia Auriel');
    const scoped = await page.evaluate(() => recordBabyInheritanceStats(recordBabyPairFilter()));
    const basis = await page.textContent('.recordBabyStatsBasis');
    check('SHEET: filter scopes the stats to the pair', allUsable === 4 && scoped.usable === 3 && scoped.babies.Legendary === 0, 'all=' + allUsable + ' scoped=' + scoped.usable);
    check('SHEET: basis line shows the scoped count', /From 3 of 3 records/.test(basis), basis);
    const order = await page.evaluate(() => {
        const exp = document.getElementById('recordBabyBreakdownToggle');
        const title = document.getElementById('recordBabyListTitle');
        return !!(exp && title && (exp.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING));
    });
    check('SHEET: breakdown expander sits above the list title', order);
    await page.click('#recordBabyBreakdownToggle');
    const open = await page.evaluate(() => ({ shown: document.getElementById('recordBabyStatsBreakdown').style.display !== 'none',
        aria: document.getElementById('recordBabyBreakdownToggle').getAttribute('aria-expanded'),
        rows: document.querySelectorAll('.recordBabyBreakdownTable:not(.recordBabySharedTable) tr').length,
        // the core explanation (the optional shared-traits section is its own block)
        text: document.getElementById('recordBabyStatsBreakdownBody').textContent.length
            - ((document.getElementById('recordBabySharedBreakdown') || {}).textContent || '').length
            - ((document.querySelector('.recordBabyChartWrap') || {}).textContent || '').length }));
    check('SHEET: expander opens with a 5-rarity + total table', open.shown && open.aria === 'true' && open.rows === 7, JSON.stringify(open));
    check('SHEET: breakdown text is short', open.text < 700, 'chars=' + open.text);
    if (process.env.RB_SHOT) await page.screenshot({ path: process.env.RB_SHOT, fullPage: true });
    await ctx.close();
}

// --- NAMES -----------------------------------------------------------
console.log('NAMES: naming fetched rows when the roster lacks an exact match');
{
    const mk = (name, uuid, inh, inn) => ({ Name: name, UUID: uuid, Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Male', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: Object.fromEntries(inh.map(t => [t, {}])), InnateTraits: Object.fromEntries(inn.map(t => [t, {}])) });
    const ab = mk('Abdiel Parrot6', 'ua', ['StaunchLegendary', 'FanaticalExceptional'], ['InspiringImpressive', 'FanaticalNormal', 'InbredNormal']);
    const ai = mk('Ailia Auriel', 'ub', ['InspiringLegendary', 'StaunchExceptional'], ['FanaticalImpressive', 'InspiringNormal', 'StaunchImpressive']);
    const fetchedRow = (id, a) => ({ id: 'srv-' + id, serverId: id, ts: id, date: null, fetched: true, sent: true,
        breeder1: { name: '', uuid: null, traits: a }, breeder2: { name: '', uuid: null, traits: B.slice() },
        counts: { Normal: 1, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 } });
    const heads = async (seeds, n) => {
        backend = freshBackend();
        const { ctx, page } = await newCasePage(seeds);
        await page.evaluate(() => { location.hash = '#recordBabies'; });
        await page.waitForFunction((n) => document.querySelectorAll('#recordBabyRecordsList .recordBabyRecordHead').length === n, n, { timeout: 15000 });
        const out = await page.$$eval('#recordBabyRecordsList .recordBabyRecordHead', els => els.map(e => e.textContent));
        await ctx.close();
        return out;
    };
    // Abdiel missing from this device's roster, but an older record names him.
    const named = rec({ sent: true, serverId: 1, breeder1: { name: 'Abdiel Parrot6', uuid: 'ua', traits: A.slice() }, breeder2: { name: 'Ailia Auriel', uuid: 'ub', traits: B.slice() } });
    let h = await heads({ Nobles: { 'Ailia Auriel': ai }, RecordedBabies: [named, fetchedRow(2, A.slice())] }, 2);
    check('NAMES: parent missing from the roster is named from a named record', h.filter(x => x.endsWith('Abdiel Parrot6 + Ailia Auriel')).length === 2, JSON.stringify(h));
    // Roster list differs slightly (one extra trait on the stored row).
    h = await heads({ Nobles: { 'Abdiel Parrot6': ab, 'Ailia Auriel': ai }, RecordedBabies: [fetchedRow(3, A.concat(['StaunchNormal']))] }, 1);
    check('NAMES: a near match (one trait different) still names the parent', h[0] === 'Abdiel Parrot6 + Ailia Auriel', JSON.stringify(h));
    // A very different list stays unknown rather than guessing.
    h = await heads({ Nobles: { 'Abdiel Parrot6': ab, 'Ailia Auriel': ai }, RecordedBabies: [fetchedRow(4, ['StaunchLegendary', 'FanaticalNormal', 'StaunchNormal'])] }, 1);
    check('NAMES: a poor match is left as ? instead of guessed', /^\? \+ Ailia Auriel$|^Ailia Auriel \+ \?$/.test(h[0]), JSON.stringify(h));
}

// --- COLUMNS ---------------------------------------------------------
console.log('COLUMNS: per-parent counts follow the noble, not the slot');
{
    backend = freshBackend();
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const Bn = ['InspiringLegendary', 'StaunchExceptional', 'FanaticalImpressive', 'BastardNormal']; // no countable Normal
    const recs = [
        rec({ sent: true, serverId: 1, breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: Bn.slice() }, pb) }),
        rec({ sent: true, serverId: 2, breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: Bn.slice() }, pb) }),
        rec({ sent: true, serverId: 3, breeder1: Object.assign({ traits: Bn.slice() }, pb), breeder2: Object.assign({ traits: A.slice() }, pa) })
    ];
    const { ctx, page } = await newCasePage({ RecordedBabies: recs });
    await page.evaluate(() => { localStorage.setItem('RecordBabyPairFilter', 'Abdiel + Ailia Auriel'); location.hash = '#recordBabies'; });
    await page.waitForSelector('#recordBabyBreakdownToggle', { timeout: 15000 });
    const s2 = await page.evaluate(() => recordBabyInheritanceStats('Abdiel + Ailia Auriel'));
    check('COLUMNS: swapped slots still count one Normal per record, all on Abdiel', s2.entriesParent1.Normal === 3 && s2.entriesParent2.Normal === 0, JSON.stringify([s2.entriesParent1, s2.entriesParent2]));
    check('COLUMNS: Bastard and Inbred are skipped', s2.entries.Normal === 3 && s2.totalExcluded === 6, 'normal=' + s2.entries.Normal + ' skipped=' + s2.totalExcluded);
    await page.click('#recordBabyBreakdownToggle');
    let head = await page.$$eval('.recordBabyBreakdownTable th', els => els.map(e => e.textContent));
    check('COLUMNS: one pair shows the parents by name', head[2] === 'Abdiel + Ailia Auriel', JSON.stringify(head));
    await page.selectOption('#recordBabyPairFilter', '');
    head = await page.$$eval('.recordBabyBreakdownTable th', els => els.map(e => e.textContent));
    const normalRow = await page.$$eval('.recordBabyBreakdownTable tr', els => els.map(e => Array.from(e.children).map(c => c.textContent)).find(t => t[0] === 'Normal'));
    check('COLUMNS: every pair shows one combined column', head[2] === 'Both parents' && normalRow[2] === '3', JSON.stringify([head, normalRow]));
    await ctx.close();
}

// --- SHARED ----------------------------------------------------------
console.log('SHARED: traits both parents have vs one parent');
{
    backend = freshBackend();
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    // Both have StaunchMythical (shared); Normal only on Abdiel (single);
    // Legendary: shared in the first 10 records, one-parent in the next 10;
    // Exceptional: mixed (one shared + one single) -> left out.
    const recs = [];
    for (let i = 0; i < 20; i++) {
        const leg1 = i < 10 ? ['InspiringLegendary'] : ['InspiringLegendary'];
        const leg2 = i < 10 ? ['InspiringLegendary'] : [];
        recs.push(rec({ sent: true, serverId: 500 + i,
            breeder1: Object.assign({ traits: ['StaunchMythical', 'FanaticalNormal', 'BastardNormal', 'WiseExceptional', 'ToughExceptional'].concat(leg1) }, pa),
            breeder2: Object.assign({ traits: ['StaunchMythical', 'WiseExceptional', 'StaunchImpressive'].concat(leg2) }, pb),
            counts: { Normal: i % 4 === 0 ? 1 : 0, Impressive: 0, Exceptional: 1, Legendary: i < 10 ? (i % 2) : (i % 5 === 0 ? 1 : 0), Mythical: i % 3 === 0 ? 1 : 0 } }));
    }
    const { ctx, page } = await newCasePage({ RecordedBabies: recs });
    await page.evaluate(() => { localStorage.setItem('RecordBabyPairFilter', ''); location.hash = '#recordBabies'; });
    await page.waitForSelector('#recordBabyBreakdownToggle', { timeout: 15000 });
    const st = await page.evaluate(() => recordBabySharedStats(''));
    check('SHARED: a shared trait is one chance per baby', st.cells.Mythical.sharedN === 20 && st.cells.Mythical.sharedK === 7 && st.cells.Mythical.singleN === 0, JSON.stringify(st.cells.Mythical));
    check('SHARED: one-parent traits counted (Bastard skipped)', st.cells.Normal.singleN === 20 && st.cells.Normal.singleK === 5 && st.cells.Normal.sharedN === 0, JSON.stringify(st.cells.Normal));
    check('SHARED: a rarity can have both kinds', st.cells.Legendary.sharedN === 10 && st.cells.Legendary.sharedK === 5 && st.cells.Legendary.singleN === 10 && st.cells.Legendary.singleK === 2, JSON.stringify(st.cells.Legendary));
    check('SHARED: mixed groups are left out', st.mixed === 20 && st.cells.Exceptional.sharedN === 0 && st.cells.Exceptional.singleN === 0, 'mixed=' + st.mixed);
    // Independent CMH (one stratum): 5/10 vs 2/10.
    const n1 = 10, n2 = 10, N = 20, m1 = 7, a = 5;
    const E = n1 * m1 / N, V = n1 * n2 * m1 * (N - m1) / (N * N * (N - 1));
    const z = Math.abs(a - E) / Math.sqrt(V);
    const wantP = await page.evaluate((z) => 2 * (1 - recordBabyNormalCdf(z)), z);
    check('SHARED: like-for-like test uses only rarities with both kinds', st.strata === 1 && Math.abs(st.p - wantP) < 1e-12 && st.p > 0.1 && st.p < 0.2, 'p=' + st.p);
    check('SHARED: normal CDF is accurate', await page.evaluate(() => Math.abs(recordBabyNormalCdf(1.959964) - 0.975) < 1e-6 && Math.abs(recordBabyNormalCdf(-1) - 0.158655) < 1e-6));
    await page.click('#recordBabyBreakdownToggle');
    const shown = await page.evaluate(() => { const t = document.querySelector('.recordBabySharedTable'); return t ? Array.from(t.querySelectorAll('tr')).map(r => r.textContent) : null; });
    check('SHARED: the breakdown shows the both/one-parent table', shown && shown.some(t => /^Mythical35\.0%.*\(7\/20\)—$/.test(t)), JSON.stringify(shown));
    await ctx.close();
}

// --- IDS -------------------------------------------------------------
console.log('IDS: parents stored by noble uuid + name');
{
    const mk = (name, uuid, inh, inn) => ({ Name: name, UUID: uuid, Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Male', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: Object.fromEntries(inh.map(t => [t, {}])), InnateTraits: Object.fromEntries(inn.map(t => [t, {}])) });
    const ab = mk('Abdiel Parrot6', 'ua', ['StaunchLegendary', 'FanaticalExceptional'], ['InspiringImpressive', 'FanaticalNormal', 'InbredNormal']);
    const ai = mk('Ailia Auriel', 'ub', ['InspiringLegendary', 'StaunchExceptional'], ['FanaticalImpressive', 'InspiringNormal', 'StaunchImpressive']);
    const pa = { name: 'Abdiel Parrot6', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const settle = page => page.waitForFunction(() => !recordBabyFlushInFlight, null, { timeout: 10000 });
    const repairs = () => backend.log.filter(l => l.kind === 'repair').length;
    const row = (id, extra) => Object.assign({ id, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: 'rb-ids-' + id }, extra || {});

    // New records upload who the parents are.
    backend = freshBackend({ identity: 'columns' });
    let c = await newCasePage({ RecordedBabies: [rec({ breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) })] });
    await c.page.evaluate(() => flushRecordBabyOutbox()); await settle(c.page);
    let r0 = backend.rows[0] || {};
    check('IDS: upload stores both parents\' uuid and name', r0.xx_uuid === 'ua' && r0.xy_uuid === 'ub' && r0.xx_name === 'Abdiel Parrot6' && r0.xy_name === 'Ailia Auriel', JSON.stringify(r0));
    await c.ctx.close();

    // Another device: Abdiel isn't on its roster, Ailia was renamed.
    backend = freshBackend({ identity: 'columns' });
    backend.rows.push(row(1000, { xx_uuid: 'ua', xy_uuid: 'ub', xx_name: 'Abdiel Parrot6', xy_name: 'Ailia Auriel' }));
    backend.nextId = 1001;
    c = await newCasePage({ Nobles: { 'Ailia Renamed': Object.assign({}, ai, { Name: 'Ailia Renamed' }) }, RecordedBabies: [] });
    await c.page.evaluate(() => fetchRecordedBabies());
    let names = await c.page.evaluate(() => loadRecordedBabies().map(r => recordBabyPairNames(r).join(' + ')));
    check('IDS: fetched row named by uuid (current name) and stored name', names[0] === 'Abdiel Parrot6 + Ailia Renamed', JSON.stringify(names));
    await c.ctx.close();

    // Backfill: device-born records bound to rows stored before the columns.
    backend = freshBackend({ identity: 'columns' });
    const mine = [0, 1].map(i => rec({ sent: true, serverId: 1000 + i, breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) }));
    mine.forEach((m, i) => backend.rows.push(row(1000 + i, { client_ref: m.id })));
    backend.nextId = 1002;
    c = await newCasePage({ Nobles: { 'Abdiel Parrot6': ab, 'Ailia Auriel': ai }, RecordedBabies: mine });
    await c.page.evaluate(() => fetchRecordedBabies()); await c.page.evaluate(() => flushRecordBabyOutbox()); await settle(c.page);
    check('IDS: old rows backfilled from this device\'s records', backend.rows.every(r => r.xx_uuid === 'ua' && r.xy_name === 'Ailia Auriel'), JSON.stringify(backend.rows.map(r => [r.xx_uuid, r.xy_name])));
    const n1 = repairs();
    await c.page.evaluate(() => fetchRecordedBabies()); await c.page.evaluate(() => flushRecordBabyOutbox()); await settle(c.page);
    check('IDS: backfill happens once', n1 === 1 && repairs() === 1, 'repairs=' + repairs());
    await c.ctx.close();

    // Fetched rows with no identity: exact match is stored, near match only shown.
    backend = freshBackend({ identity: 'columns' });
    backend.rows.push(row(1000));
    backend.rows.push(row(1001, { XX: JSON.stringify(A.concat(['StaunchNormal'])) }));
    backend.nextId = 1002;
    c = await newCasePage({ Nobles: { 'Abdiel Parrot6': ab, 'Ailia Auriel': ai }, RecordedBabies: [] });
    await c.page.evaluate(() => fetchRecordedBabies()); await c.page.evaluate(() => flushRecordBabyOutbox()); await settle(c.page);
    const exactRow = backend.rows.find(r => r.id === 1000), nearRow = backend.rows.find(r => r.id === 1001);
    check('IDS: exact trait match backfills the row', exactRow.xx_uuid === 'ua' && exactRow.xy_uuid === 'ub', JSON.stringify(exactRow));
    check('IDS: near match is not stored for the near parent', !nearRow.xx_uuid && nearRow.xy_uuid === 'ub', JSON.stringify(nearRow));
    names = await c.page.evaluate(() => loadRecordedBabies().sort((a, b) => a.serverId - b.serverId).map(r => recordBabyPairNames(r).join(' + ')));
    check('IDS: near match still labels the tile', names[1] === 'Abdiel Parrot6 + Ailia Auriel', JSON.stringify(names));
    await c.ctx.close();

    // New server, migration not run: one repair attempt, then quiet.
    backend = freshBackend({ identity: 'nocolumns' });
    const m2 = [0, 1].map(i => rec({ sent: true, serverId: 1000 + i, breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) }));
    m2.forEach((m, i) => backend.rows.push(row(1000 + i, { client_ref: m.id })));
    backend.nextId = 1002;
    c = await newCasePage({ Nobles: { 'Abdiel Parrot6': ab, 'Ailia Auriel': ai }, RecordedBabies: m2 });
    for (let k = 0; k < 2; k++) { await c.page.evaluate(() => fetchRecordedBabies()); await c.page.evaluate(() => flushRecordBabyOutbox()); await settle(c.page); }
    check('IDS: without the columns, identity repair stops after one try', repairs() === 1, 'repairs=' + repairs());
    await c.ctx.close();

    // Old server (no identity keys at all): nothing extra is sent.
    backend = freshBackend();
    const m3 = rec({ sent: true, serverId: 1000, breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) });
    backend.rows.push(row(1000, { client_ref: m3.id }));
    backend.nextId = 1001;
    c = await newCasePage({ RecordedBabies: [m3] });
    await c.page.evaluate(() => fetchRecordedBabies()); await c.page.evaluate(() => flushRecordBabyOutbox()); await settle(c.page);
    check('IDS: an old server gets no identity repairs', repairs() === 0, 'repairs=' + repairs());
    await c.ctx.close();
}

// --- VANISH ----------------------------------------------------------
console.log('VANISH: a parent removed from the roster mid-session');
{
    backend = freshBackend();
    const mk = (name, uuid, inh, inn) => ({ Name: name, UUID: uuid, Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Male', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: Object.fromEntries(inh.map(t => [t, {}])), InnateTraits: Object.fromEntries(inn.map(t => [t, {}])) });
    const ab = mk('Abdiel Parrot6', 'ua', ['StaunchLegendary', 'FanaticalExceptional'], ['InspiringImpressive', 'FanaticalNormal', 'InbredNormal']);
    const ai = mk('Ailia Auriel', 'ub', ['InspiringLegendary', 'StaunchExceptional'], ['FanaticalImpressive', 'InspiringNormal', 'StaunchImpressive']);
    const pa = { name: 'Abdiel Parrot6', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const intact = rec({ sent: true, serverId: 1000, ts: 1765300009999, breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) });
    const wiped = [0, 1, 2].map(i => rec({ sent: true, serverId: 1001 + i, breeder1: Object.assign({ traits: [] }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) }));
    backend.rows.push({ id: 1000, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: intact.id });
    wiped.forEach((w, i) => backend.rows.push({ id: 1001 + i, XX: '[]', XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: w.id }));
    backend.nextId = 1004;
    const { ctx, page } = await newCasePage({ Nobles: { 'Abdiel Parrot6': ab, 'Ailia Auriel': ai }, RecordedBabies: [intact].concat(wiped) });
    await page.evaluate(() => { location.hash = '#recordBabies'; });
    await page.waitForSelector('#recordBabyRecovery button', { timeout: 15000 });
    // Sync removes Abdiel Parrot6 from memory AND storage after the render.
    await page.evaluate(() => {
        Object.keys(Nobles).forEach(k => { if (Nobles[k].UUID === 'ua') delete Nobles[k]; });
        const st = JSON.parse(localStorage.getItem('Nobles')); delete st['Abdiel Parrot6']; localStorage.setItem('Nobles', JSON.stringify(st));
    });
    await page.click('#recordBabyRecovery button');
    await page.waitForFunction(() => !recordBabyFlushInFlight, null, { timeout: 10000 });
    const status = await page.textContent('#recordBabyRecoveryStatus');
    const list = await getList(page);
    const st = await stats(page);
    check('VANISH: restored from the intact record of the same parent', /Restored 3 records/.test(status), status);
    check('VANISH: marked with the record source', list.filter(r => r.recovered && r.recovered.source === 'record' && r.recovered.sources.breeder1 === 'record').length === 3);
    check('VANISH: Records counted 1 → 4', st.usable === 4, 'usable=' + st.usable);
    check('VANISH: table rows repaired', backend.rows.filter(r => r.id > 1000).every(r => JSON.parse(r.XX).length === 5));
    await ctx.close();
}
{
    backend = freshBackend();
    const pa = { name: 'Abdiel Parrot6', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const wiped = rec({ sent: true, serverId: 1000, breeder1: Object.assign({ traits: [] }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) });
    const { ctx, page } = await newCasePage({ Nobles: {}, RecordedBabies: [wiped] });
    await page.evaluate(() => { location.hash = '#recordBabies'; });
    await page.waitForSelector('#recordBabyRecoveryStatus', { timeout: 15000 });
    const hint = await page.textContent('#recordBabyRecovery');
    const msg = await page.evaluate(() => recordBabyRecoveryMessage(recoverRecordedBabyParentLists()));
    check('VANISH: with no source, the sheet names the missing parent', /Abdiel Parrot6 isn.t on this device.s roster/.test(hint), hint);
    check('VANISH: and Restore says why instead of "Nothing to restore"', /Couldn.t restore: Abdiel Parrot6/.test(msg) && !/Nothing to restore/.test(msg), msg);
    await ctx.close();
}

// --- CONF ------------------------------------------------------------
console.log('CONF: ± ranges and the chance-over-time chart');
{
    backend = freshBackend();
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' }, po = { name: 'Other', uuid: 'uo' };
    const recs = [];
    const countsSeq = [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [2, 1, 1, 0, 0], [1, 1, 0, 1, 0], [0, 0, 0, 0, 0], [1, 2, 0, 0, 1]];
    countsSeq.forEach((c, i) => recs.push(rec({ sent: true, serverId: 100 + i, date: new Date(Date.UTC(2026, 11, 9, 10, i)).toISOString(),
        breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb),
        counts: { Normal: c[0], Impressive: c[1], Exceptional: c[2], Legendary: c[3], Mythical: c[4] } })));
    recs.push(rec({ sent: true, serverId: 200, date: '2026-12-09T11:00:00Z', breeder1: Object.assign({ traits: ['FanaticalLegendary', 'StaunchNormal'] }, po),
        breeder2: Object.assign({ traits: B.slice() }, pb), counts: { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 2, Mythical: 0 } }));
    const { ctx, page } = await newCasePage({ RecordedBabies: recs });
    await page.evaluate(() => { localStorage.setItem('RecordBabyPairFilter', ''); location.hash = '#recordBabies'; });
    await page.waitForSelector('.recordBabyStatsAvg', { timeout: 15000 });
    // Independent Wilson 95% half-width.
    const wilsonHalf = (k, n) => { const z = 1.959964, p = k / n, z2 = z * z; return 100 * (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n); };
    const s = await page.evaluate(() => recordBabyInheritanceStats(''));
    const avgText = await page.textContent('.recordBabyStatsAvg');
    const want = '±' + wilsonHalf(s.totalBabies, s.totalEntries).toFixed(1) + '%';
    check('CONF: average shows its 95% ± range', avgText.includes(want), avgText + ' want ' + want);
    const lineText = await page.textContent('#recordBabyStats');
    const wantN = '±' + wilsonHalf(s.babies.Normal, s.entries.Normal).toFixed(1) + '%';
    check('CONF: each rarity shows its ± range', lineText.includes('Normal ') && lineText.includes(wantN), wantN);
    check('CONF: Wilson stays inside 0..100% at a 0% rate', await page.evaluate(() => { const w = recordBabyWilson(0, 12); return w.lo === 0 && w.hi > 0 && w.hi < 1; }));
    await page.click('#recordBabyBreakdownToggle');
    const few = await page.textContent('.recordBabyChartWrap');
    check('CONF: streaks and drift wait for 20 babies', /20 or more babies/.test(few) && !(await page.$('#recordBabyChartCanvas')), few);
    await ctx.close();
}

console.log('STREAK: streaks and drift');
{
    // 60 babies, each parent list A + B (9 countable traits). The first 30
    // inherit 3 traits each, the last 30 inherit 0 or 1: a clear drift and
    // one long good run then one long poor run.
    backend = freshBackend();
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const ks = [];
    for (let i = 0; i < 60; i++) ks.push(i < 30 ? 3 : (i % 3 === 0 ? 1 : 0));
    const recs = ks.map((k, i) => rec({ sent: true, serverId: 300 + i, date: new Date(Date.UTC(2026, 11, 9, 12, i)).toISOString(),
        breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb),
        counts: { Normal: Math.min(k, 1), Impressive: k > 1 ? 1 : 0, Exceptional: k > 2 ? 1 : 0, Legendary: 0, Mythical: 0 } }));
    const { ctx, page } = await newCasePage({ RecordedBabies: recs });
    await page.evaluate(() => { localStorage.setItem('RecordBabyPairFilter', ''); location.hash = '#recordBabies'; });
    await page.waitForSelector('#recordBabyBreakdownToggle', { timeout: 15000 });
    check('STREAK: the expander is called "Stat breakdown and more"', (await page.textContent('#recordBabyBreakdownToggle')).trim() === 'Stat breakdown and more');
    await page.click('#recordBabyBreakdownToggle');
    await page.waitForFunction(() => recordBabyChart && recordBabyChart.data, null, { timeout: 10000 });
    const d = await page.evaluate(() => recordBabyStreakDrift(''));
    const n = await page.evaluate(() => recordBabyEntriesOfRecord(loadRecordedBabies()[0]));
    const per = Object.values(n).reduce((x, y) => x + y, 0);
    const K = ks.reduce((x, y) => x + y, 0), M = per * 60, p0 = K / M;
    // Independent: rolling window 10 (60/6), last window rate.
    const last10 = ks.slice(-10).reduce((x, y) => x + y, 0) / (10 * per);
    check('STREAK: rolling window is N/6 clamped to 10..40', d.window === 10 && d.rolling.length === 51 && d.labels[0] === 10, JSON.stringify([d.window, d.rolling.length, d.labels[0]]));
    check('STREAK: rolling rate matches an independent window sum', Math.abs(d.rolling[d.rolling.length - 1] - 100 * last10) < 1e-9);
    const half = 1.959964 * Math.sqrt(p0 * (1 - p0) / (10 * per));
    check('STREAK: band is chance around the overall rate', Math.abs(d.hi[0] - 100 * Math.min(1, p0 + half)) < 1e-9 && Math.abs(d.lo[0] - 100 * Math.max(0, p0 - half)) < 1e-9);
    check('STREAK: the drift is caught (earlier vs recent half)', d.halves.early > d.halves.recent && d.halves.p < 0.001, JSON.stringify(d.halves));
    const flags = ks.map(k => k > per * p0);
    const longest = v => { let b = 0, c = 0; for (const f of flags) { c = f === v ? c + 1 : 0; b = Math.max(b, c); } return b; };
    check('STREAK: longest good and poor runs', d.streaks.hot === longest(true) && d.streaks.cold === longest(false) && d.streaks.hot === 30, JSON.stringify(d.streaks));
    let R = 1; for (let i = 1; i < 60; i++) if (flags[i] !== flags[i - 1]) R++;
    const g = flags.filter(Boolean).length, q = 60 - g, mu = 2 * g * q / 60 + 1;
    const z = (R - mu) / Math.sqrt(2 * g * q * (2 * g * q - 60) / (60 * 60 * 59));
    check('STREAK: runs test matches an independent calculation', d.runs.R === R && Math.abs(d.runs.z - z) < 1e-9 && d.runs.p < 0.001, JSON.stringify(d.runs));
    const text = await page.textContent('.recordBabyChartWrap');
    check('STREAK: summary says streakier than chance and a real change', /Streakier than chance/.test(text) && /a real change/.test(text), text);
    check('STREAK: chart has a real size', await page.evaluate(() => document.getElementById('recordBabyChartCanvas').clientHeight > 100));
    if (process.env.RB_SHOT) await page.screenshot({ path: process.env.RB_SHOT.replace(/\.png$/, '-streak.png'), fullPage: true });
    await ctx.close();
}
{
    // Alternating babies: no drift, not streaky.
    backend = freshBackend();
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const recs = [];
    for (let i = 0; i < 40; i++) recs.push(rec({ sent: true, serverId: 300 + i, date: new Date(Date.UTC(2026, 11, 9, 12, i)).toISOString(),
        breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb),
        counts: { Normal: [1, 0, 1, 1, 0][i % 5], Impressive: i % 4 === 1 ? 1 : 0, Exceptional: 0, Legendary: 0, Mythical: 0 } }));
    const { ctx, page } = await newCasePage({ RecordedBabies: recs });
    await page.evaluate(() => { localStorage.setItem('RecordBabyPairFilter', ''); location.hash = '#recordBabies'; });
    await page.waitForSelector('#recordBabyBreakdownToggle', { timeout: 15000 });
    const d = await page.evaluate(() => recordBabyStreakDrift(''));
    check('STREAK: steady data shows no drift', d.halves.p > 0.05, JSON.stringify(d.halves));
    check('STREAK: and no streaks beyond chance', !(d.runs.p < 0.05 && d.runs.z < 0), JSON.stringify(d.runs));
    await ctx.close();
}

// --- RECOVER ---------------------------------------------------------
console.log('RECOVER: re-snapshot lost parent lists from the roster');
{
    backend = freshBackend();
    const nobleA = { Name: 'Abdiel', UUID: 'ua', Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Male', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: { StaunchLegendary: {}, FanaticalExceptional: {} }, InnateTraits: { InspiringImpressive: {}, FanaticalNormal: {}, InbredNormal: {} } };
    const nobleB = { Name: 'Ailia Auriel', UUID: 'ub', Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Female', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: { InspiringLegendary: {}, StaunchExceptional: {} }, InnateTraits: { FanaticalImpressive: {}, InspiringNormal: {}, StaunchImpressive: {} } };
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const intact = rec({ sent: true, serverId: 1000, breeder1: Object.assign({ traits: A.slice() }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) });
    const wipedOne = rec({ sent: true, serverId: 1001, breeder1: Object.assign({ traits: [] }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) });
    const wipedBoth = rec({ sent: true, serverId: 1002, breeder1: Object.assign({ traits: '["StaunchLeg' }, pa), breeder2: Object.assign({ traits: [] }, pb) });
    const unsentWiped = rec({ breeder1: Object.assign({ traits: [] }, pa), breeder2: Object.assign({ traits: B.slice() }, pb) });
    const stranger = rec({ sent: true, serverId: 1003, breeder1: { name: 'Gone', uuid: 'ugone', traits: [] }, breeder2: Object.assign({ traits: B.slice() }, pb) });
    const row = (id, ref, xx, xy) => ({ id, XX: xx, XY: xy, Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: ref });
    backend.rows.push(row(1000, intact.id, JSON.stringify(A), JSON.stringify(B)));
    backend.rows.push(row(1001, wipedOne.id, '[]', JSON.stringify(B)));
    backend.rows.push(row(1002, wipedBoth.id, '["StaunchLeg', '[]'));
    backend.rows.push(row(1003, stranger.id, '[]', JSON.stringify(B)));
    backend.nextId = 1004;
    const { ctx, page } = await newCasePage({ Nobles: { Abdiel: nobleA, 'Ailia Auriel': nobleB }, RecordedBabies: [intact, wipedOne, wipedBoth, unsentWiped, stranger] });
    // Empty the in-memory roster (the stored one stays): the state on a
    // phone whose session has not initialized a roster sheet yet. The
    // recovery must load the roster itself rather than report the
    // parents as missing.
    check('RECOVER: in-memory roster emptied (precondition)', await page.evaluate(() => {
        Object.keys(Nobles).forEach(k => { delete Nobles[k]; });
        return Object.keys(Nobles).length === 0 && !!localStorage.getItem('Nobles');
    }));
    const before = await stats(page);
    const plan = await page.evaluate(() => { const p = recordBabyRecoveryPlan(); return { n: p.items.length, unidentified: p.unidentified }; });
    check('RECOVER: before, only the intact record counts', before.usable === 1, 'usable=' + before.usable);
    check('RECOVER: plan finds the 3 restorable records, 1 unidentified', plan.n === 3 && plan.unidentified === 1, JSON.stringify(plan));
    const n = await page.evaluate(() => recoverRecordedBabyParentLists().restored);
    await page.waitForFunction(() => !recordBabyFlushInFlight && JSON.parse(localStorage.getItem('RecordedBabies')).every(r => !r.repairPending && r.sent === true || r.id.indexOf('x') === -1), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    const list = await getList(page);
    const by = id => list.find(r => r.id === id);
    const after = await stats(page);
    check('RECOVER: 3 records restored', n === 3, 'n=' + n);
    check('RECOVER: Records counted 1 → 4', after.usable === 4, 'usable=' + after.usable);
    check('RECOVER: intact record untouched and unmarked', !by(intact.id).recovered && JSON.stringify(by(intact.id).breeder1.traits) === JSON.stringify(A));
    check('RECOVER: only the damaged side written', JSON.stringify(by(wipedOne.id).recovered.sides) === '["breeder1"]'
        && JSON.stringify(by(wipedOne.id).breeder2.traits) === JSON.stringify(B));
    check('RECOVER: both sides written when both were lost', JSON.stringify(by(wipedBoth.id).recovered.sides) === '["breeder1","breeder2"]');
    check('RECOVER: roster list includes the status trait (stats skip it)', by(wipedOne.id).breeder1.traits.includes('InbredNormal'));
    check('RECOVER: parent off the roster stays untouched', !by(stranger.id).recovered && Array.isArray(by(stranger.id).breeder1.traits) && by(stranger.id).breeder1.traits.length === 0);
    check('RECOVER: uploaded rows repaired on the server', JSON.parse(backend.rows.find(r => r.id === 1001).XX).length === 5
        && JSON.parse(backend.rows.find(r => r.id === 1002).XX).length === 5 && JSON.parse(backend.rows.find(r => r.id === 1002).XY).length === 5);
    check('RECOVER: usable server lists not overwritten', backend.rows.find(r => r.id === 1001).XY === JSON.stringify(B));
    check('RECOVER: the stranger row was not repaired', backend.rows.find(r => r.id === 1003).XX === '[]');
    check('RECOVER: unsent record posted with its recovered list', backend.rows.some(r => r.client_ref === unsentWiped.id && JSON.parse(r.XX).length === 5));
    check('RECOVER: no repair left pending', list.every(r => !r.repairPending));
    await page.evaluate(() => fetchRecordedBabies());
    const refetched = await stats(page);
    check('RECOVER: a later fetch keeps them counted', refetched.usable === 4, 'usable=' + refetched.usable);
    await ctx.close();
}
{
    // A server without the repair endpoint: lists are restored locally,
    // the repair stays pending and nothing is lost.
    backend = freshBackend({ noRepairEndpoint: true });
    const pa = { name: 'Abdiel', uuid: 'ua' }, pb = { name: 'Ailia Auriel', uuid: 'ub' };
    const nobleA = { Name: 'Abdiel', UUID: 'ua', Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Male', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: { StaunchLegendary: {} }, InnateTraits: { FanaticalNormal: {} } };
    const nobleB = { Name: 'Ailia Auriel', UUID: 'ub', Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Female', TalentRank: 1,
        OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
        InheretedTraits: { InspiringLegendary: {} }, InnateTraits: { InspiringNormal: {} } };
    const wiped = rec({ sent: true, serverId: 1000, breeder1: Object.assign({ traits: [] }, pa), breeder2: Object.assign({ traits: ['InspiringLegendary'] }, pb) });
    backend.rows.push({ id: 1000, XX: '[]', XY: '["InspiringLegendary"]', Legendary: 0, Exceptional: 0, Impressive: 0, Normal: 1, Mythical: 0, client_ref: wiped.id });
    backend.nextId = 1001;
    const { ctx, page } = await newCasePage({ Nobles: { Abdiel: nobleA, 'Ailia Auriel': nobleB }, RecordedBabies: [wiped] });
    await page.evaluate(() => recoverRecordedBabyParentLists());
    await page.waitForFunction(() => !recordBabyFlushInFlight, null, { timeout: 10000 });
    const list = await getList(page);
    check('RECOVER(no endpoint): restored locally, repair kept pending', list[0].recovered && list[0].repairPending === true);
    check('RECOVER(no endpoint): no duplicate row posted', backend.rows.length === 1);
    check('RECOVER(no endpoint): counted', (await stats(page)).usable === 1);
    await ctx.close();
}

// --- ACCT ------------------------------------------------------------
// Records belong to the account they were posted under. Signed in as
// test@example.com, records of other@example.com (stamped, or unstamped
// on a device that has used both accounts) are never re-queued by a
// fetch of this account's rows, never uploaded into it, and kept
// untouched in the local list.
console.log('ACCT: another account\'s records are never re-sent');
{
    backend = freshBackend();
    const stamped = rec({ sent: true, serverId: 777, account: 'other@example.com' });
    const unstamped = rec({ sent: true, serverId: 778 });
    const queuedOther = rec({ sent: false, account: 'other@example.com' });
    const mine = rec({ sent: false });
    const { ctx, page } = await newCasePage({
        RecordedBabies: [stamped, unstamped, queuedOther, mine],
        RecordBabyAccounts: ['other@example.com', 'test@example.com']
    });
    await page.evaluate(() => fetchRecordedBabies());
    await page.evaluate(() => flushRecordBabyOutbox());
    await page.waitForTimeout(500);
    const list = await getList(page);
    const byId = Object.fromEntries(list.map(r => [r.id, r]));
    check('ACCT: only this account\'s record was uploaded', backend.rows.length === 1 && backend.rows[0].client_ref === mine.id,
        'rows=' + backend.rows.map(r => r.client_ref).join(','));
    check('ACCT: stamped other-account record not re-queued', byId[stamped.id] && byId[stamped.id].sent === true && byId[stamped.id].serverId === 777);
    check('ACCT: unstamped record on a two-account device not re-queued', byId[unstamped.id] && byId[unstamped.id].sent === true);
    check('ACCT: other account\'s queued record stays queued', byId[queuedOther.id] && byId[queuedOther.id].sent !== true);
    check('ACCT: the uploaded record is stamped with its account', byId[mine.id] && byId[mine.id].account === 'test@example.com');
    await ctx.close();
}

// --- DELSYNC ---------------------------------------------------------
// A record deleted on another device (its ref arrives in the synced
// hidden list) leaves this device's list and stats.
console.log('DELSYNC: a delete made on another device applies here');
{
    backend = freshBackend();
    const keep = rec({ sent: true, serverId: 1000, fetched: true, clientRef: 'rb-keep' });
    const gone = rec({ sent: true, serverId: 1001, fetched: true, clientRef: 'rb-gone' });
    backend.rows.push({ id: 1000, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: 'rb-keep' });
    backend.rows.push({ id: 1001, XX: JSON.stringify(A), XY: JSON.stringify(B), Legendary: 0, Exceptional: 0, Impressive: 1, Normal: 1, Mythical: 0, client_ref: 'rb-gone' });
    backend.nextId = 1002;
    const { ctx, page } = await newCasePage({ RecordedBabies: [keep, gone], RecordBabyHiddenClientRefs: ['rb-gone'] });
    const visible = await page.evaluate(() => visibleRecordedBabies().map(r => r.clientRef));
    check('DELSYNC: hidden record not visible', visible.length === 1 && visible[0] === 'rb-keep', JSON.stringify(visible));
    check('DELSYNC: stats count the kept record only', (await stats(page)).usable === 1);
    await page.evaluate(() => fetchRecordedBabies());
    const list = await getList(page);
    check('DELSYNC: a fetch does not bring it back', !list.some(r => r.clientRef === 'rb-gone'), JSON.stringify(list.map(r => r.clientRef)));
    await ctx.close();
}

await browser.close();
server.close();
console.log('\nRecord Babies suite: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
