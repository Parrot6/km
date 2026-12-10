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
//
// Run:
//   npm i --prefix /tmp/rbdeps jquery@3.5.1 underscore@1.13.6 backbone@1.5.0   # once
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
    backbone: depFile('backbone', 'backbone.js')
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
        log: []
    }, opts || {});
}
let backend = freshBackend();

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
    if (p.endsWith('/recordBaby')) {
        const rec = JSON.parse(postData || '{}');
        backend.log.push({ kind: 'single' });
        return { status: 200, body: Object.assign({ ok: true }, insertRow(rec)) };
    }
    if (p.endsWith('/recordedBabies')) {
        backend.log.push({ kind: 'fetch', before: u.searchParams.get('before_id') });
        const before = parseInt(u.searchParams.get('before_id') || '0', 10);
        const all = backend.rows.slice().sort((a, b) => b.id - a.id).filter(r => !before || r.id < before);
        const page = all.slice(0, backend.pageSize);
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
            return route.fulfill({ status: out.status, contentType: 'application/json', body: JSON.stringify(out.body) });
        }
        if (url.includes('parrot6.com/RecipeHero')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"valid":true,"email":"test@example.com","name":"Test"}' });
        if (url.includes('/jquery')) return route.fulfill({ path: LIBS.jquery, contentType: 'text/javascript' });
        if (url.includes('underscore')) return route.fulfill({ path: LIBS.underscore, contentType: 'text/javascript' });
        if (url.includes('backbone')) return route.fulfill({ path: LIBS.backbone, contentType: 'text/javascript' });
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
    await page.goto('http://localhost:' + PORT + '/index.html#tools', { waitUntil: 'load' });
    await page.waitForFunction(() => window.kmSync && typeof window.kmSync.api === 'function'
        && typeof flushRecordBabyOutbox === 'function' && window.kmAuth && window.kmAuth.isSignedIn(), null, { timeout: 20000 });
    return { ctx, page };
}
const getList = page => page.evaluate(() => JSON.parse(localStorage.getItem('RecordedBabies') || '[]'));
const stats = page => page.evaluate(() => recordBabyInheritanceStats());

// Fixture lists: Parent A (Abdiel-like, long) and Parent B.
const A = ['StaunchLegendary', 'WiseExceptional', 'BraveImpressive', 'QuickNormal', 'InbredNormal'];
const B = ['ToughLegendary', 'CalmExceptional', 'KeenImpressive', 'SlyNormal', 'HardyNormal'];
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

await browser.close();
server.close();
console.log('\nRecord Babies suite: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
