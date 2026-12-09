// KM cloud-sync integrity suite.
//
// Part 1 (node): the exported pure logic — classifyNobles routing of
// tombstoned cloud rows, and the projection-tag substance equality the
// first-sync conflict path relies on.
//
// Part 2 (headless Chromium, real app, scripted stub backend):
//   A1 full sync: tombstoned cloud row + locally unchanged (confirmed)
//      noble -> local copy removed, sync verifies, nothing re-uploaded.
//   A2 full sync: tombstoned cloud row + never-confirmed local noble ->
//      kept and re-uploaded at the tombstone's version, sync verifies.
//   B1 flush: tombstone conflict -> retried once at the current version
//      -> accepted; marker cleared, noble NOT restored.
//   B2 flush: tombstone conflicted twice -> cloud row restored locally
//      and the panel tells the user.
//   C  first sync vs a claimed legacy row (raw-record hash, same
//      substance, different serialization) -> adopted, ZERO copies.
//   C2 first sync vs a genuinely different cloud noble -> keep-both
//      copy is still minted and the sync verifies.
//
// Run: NODE_PATH=<km screenshot-tests node_modules> node screenshot-tests/sync/run.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const PORT = 8943;
const require = createRequire(import.meta.url);
const Pure = require(path.join(ROOT, 'scripties', 'kmSync.js'));
const sha256 = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const tagOf = obj => Pure.sha256Hex(Pure.nobleProjectionString(obj));

let failures = 0, passes = 0;
function check(name, ok, detail) {
    if (ok) { passes++; console.log('  PASS', name); }
    else { failures++; console.log('  FAIL', name, detail ? '— ' + detail : ''); }
}

// ---------------------------------------------------------------------
// Part 1 — pure logic
// ---------------------------------------------------------------------
console.log('Part 1: pure sync logic');
{
    const local = [
        { uuid: 'a', hash: 'ha', legacyHash: 'la' },
        { uuid: 'b', hash: 'hb', legacyHash: 'lb' },
        { uuid: 'c', hash: 'hc', legacyHash: 'lc' },
        { uuid: 'd', hash: 'hd', legacyHash: 'ld' },
        { uuid: 'e', hash: 'he', legacyHash: 'le' }
    ];
    const cloud = [
        { uuid: 'a', hash: 'ha' },                       // skip (tag match)
        { uuid: 'b', hash: 'lb' },                       // skip (legacy hash match)
        { uuid: 'c', hash: 'other' },                    // conflict
        { uuid: 'd', hash: '', deleted: true },          // tombstoned, held locally
        { uuid: 'f', hash: 'hf' },                       // download
        { uuid: 'g', hash: '', deleted: true }           // tombstoned, not held
    ];
    const plan = Pure.classifyNobles(local, cloud);
    check('classify: tag match skips', plan.skip.includes('a'));
    check('classify: legacy hash match skips', plan.skip.includes('b'));
    check('classify: differing live row conflicts', plan.conflicts.includes('c'));
    check('classify: local-only uploads', plan.upload.includes('e'));
    check('classify: cloud-only live downloads', plan.download.includes('f'));
    check('classify: tombstoned + held -> cloudDeleted', plan.cloudDeleted.includes('d')
        && !plan.conflicts.includes('d') && !plan.download.includes('d'));
    check('classify: tombstoned + not held -> nowhere', !plan.download.includes('g')
        && !plan.cloudDeleted.includes('g') && !plan.conflicts.includes('g'));

    // Substance equality: runtime/display fields and key order differ,
    // the projection (and therefore the tag) must not.
    const subA = { Name: 'Sub', UUID: 'u1', Tier: 'Legendary', Level: 9, Role: 'Captain', Gender: 'Female', InheretedTraits: { StaunchLegendary: {} }, InnateTraits: {}, StatSummaryHTML: '<div>x</div>', Selected: true, NobleHTML: '<div>card</div>' };
    const subB = { UUID: 'u1', Name: 'Sub', Gender: 'Female', Role: 'Captain', Level: 9, Tier: 'Legendary', InnateTraits: {}, InheretedTraits: { StaunchLegendary: {} } };
    check('projection: serialization noise is invisible',
        Pure.nobleProjectionString(subA) === Pure.nobleProjectionString(subB));
    check('projection: raw records do differ (precondition)',
        !Pure.nobleJsonEqual(JSON.stringify(subA), JSON.stringify(subB)));
    const subC = JSON.parse(JSON.stringify(subB)); subC.Level = 10;
    check('projection: a real change changes the tag',
        Pure.nobleProjectionString(subA) !== Pure.nobleProjectionString(subC));

    // Tombstone result shapes classify as the settle logic expects.
    check('results: accepted', Pure.resolveUploadResult({ status: 'accepted' }) === 'accepted');
    check('results: conflict', Pure.resolveUploadResult({ status: 'conflict', version: 5 }) === 'conflict');
    check('results: foreign rejected -> remint class', Pure.resolveUploadResult({ status: 'rejected', reason: 'foreign_uuid' }) === 'remint');
}

// ---------------------------------------------------------------------
// Part 2 — engine behaviour against a scripted stub backend
// ---------------------------------------------------------------------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp' };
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

const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell' });

// A small stateful fake of the KM cloud endpoints. `backend.script`
// hooks let a case override tombstone answers.
function freshBackend() {
    return {
        nobles: new Map(),   // uuid -> {uuid, version, hash, noble_json, deleted}
        blobs: new Map(),    // key -> {version, hash, doc}
        counter: 50,
        log: [],             // {kind:'noble'|'tombstone'|'blob', ...}
        tombstoneCalls: {},  // uuid -> count
        onTombstone: null    // fn(t, row, callNo) -> result entry | null (default accept)
    };
}
let backend = freshBackend();

function manifestNobles() {
    return [...backend.nobles.values()].map(r => r.deleted
        ? { uuid: r.uuid, version: r.version, deleted: true }
        : { uuid: r.uuid, version: r.version, hash: r.hash });
}
function manifestBlobs() {
    return [...backend.blobs.entries()].map(([k, b]) => ({ state_key: k, version: b.version, hash: b.hash }));
}
function handleApi(u, method, postData) {
    const pathName = u.pathname;
    if (pathName.endsWith('/syncState')) {
        const since = u.searchParams.get('since');
        if (since === null) {
            return { account_id: 1, sync_counter: backend.counter, nobles: manifestNobles(), blobs: manifestBlobs() };
        }
        if (since === '0') {
            return {
                sync_counter: backend.counter,
                nobles: [...backend.nobles.values()].map(r => r.deleted
                    ? { uuid: r.uuid, version: r.version, deleted: true }
                    : { uuid: r.uuid, version: r.version, hash: r.hash, noble_json: r.noble_json }),
                blobs: [...backend.blobs.entries()].map(([k, b]) => ({ state_key: k, version: b.version, hash: b.hash, doc: b.doc }))
            };
        }
        return { nobles: [], blobs: [], sync_counter: backend.counter };
    }
    if (pathName.endsWith('/syncNobles')) {
        const body = JSON.parse(postData || '{}');
        const results = [];
        (body.nobles || []).forEach(item => {
            backend.log.push({ kind: 'noble', uuid: item.uuid, base_version: item.base_version, hash: item.hash, noble_json: item.noble_json });
            const row = backend.nobles.get(item.uuid);
            if (!row) {
                backend.nobles.set(item.uuid, { uuid: item.uuid, version: 1, hash: item.hash, noble_json: item.noble_json, deleted: false });
                results.push({ uuid: item.uuid, status: 'accepted', version: 1 });
                return;
            }
            if (item.base_version === row.version) {
                row.version += 1; row.hash = item.hash; row.noble_json = item.noble_json; row.deleted = false;
                results.push({ uuid: item.uuid, status: 'accepted', version: row.version });
                return;
            }
            results.push({
                uuid: item.uuid, status: 'conflict', version: row.version,
                current: row.deleted
                    ? { uuid: row.uuid, version: row.version, deleted: true }
                    : { uuid: row.uuid, version: row.version, hash: row.hash, noble_json: row.noble_json }
            });
        });
        (body.tombstones || []).forEach(t => {
            backend.log.push({ kind: 'tombstone', uuid: t.uuid, base_version: t.base_version });
            backend.tombstoneCalls[t.uuid] = (backend.tombstoneCalls[t.uuid] || 0) + 1;
            const row = backend.nobles.get(t.uuid);
            const scripted = backend.onTombstone && backend.onTombstone(t, row, backend.tombstoneCalls[t.uuid]);
            if (scripted) { results.push(scripted); return; }
            if (!row) { results.push({ uuid: t.uuid, status: 'accepted', version: 0 }); return; }
            if (row.deleted) {
                results.push(t.base_version === row.version
                    ? { uuid: t.uuid, status: 'accepted', version: row.version }
                    : { uuid: t.uuid, status: 'conflict', version: row.version, current: { uuid: row.uuid, version: row.version, deleted: true } });
                return;
            }
            if (t.base_version === row.version) {
                row.deleted = true; row.version += 1;
                results.push({ uuid: t.uuid, status: 'accepted', version: row.version });
                return;
            }
            results.push({ uuid: t.uuid, status: 'conflict', version: row.version, current: { uuid: row.uuid, version: row.version, hash: row.hash, noble_json: row.noble_json } });
        });
        return { results, sync_counter: backend.counter };
    }
    if (pathName.endsWith('/putState')) {
        const body = JSON.parse(postData || '{}');
        backend.log.push({ kind: 'blob', key: body.state_key });
        const prev = backend.blobs.get(body.state_key);
        const version = (prev ? prev.version : 0) + 1;
        backend.blobs.set(body.state_key, { version, hash: body.hash, doc: body.doc });
        return { version };
    }
    if (pathName.endsWith('/claimIdentity')) return { status: 'claimed' };
    return {};
}

async function newCasePage(seeds) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 900 } });
    const page = await ctx.newPage();
    await page.route('**/*', async (route) => {
        const url = route.request().url();
        if (url.startsWith('http://localhost')) return route.continue();
        if (url.includes('parrot6.com/KM/')) {
            const u = new URL(url);
            const body = handleApi(u, route.request().method(), route.request().postData());
            return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
        }
        if (url.includes('parrot6.com/RecipeHero')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"valid":true,"email":"test@example.com","name":"Test"}' });
        if (url.includes('jquery')) return route.fulfill({ path: '/home/hatch/workspace/kmh/jquery.js', contentType: 'text/javascript' });
        if (url.includes('underscore')) return route.fulfill({ path: '/home/hatch/workspace/kmh/underscore.js', contentType: 'text/javascript' });
        if (url.includes('backbone')) return route.fulfill({ path: '/home/hatch/workspace/kmh/backbone.js', contentType: 'text/javascript' });
        return route.fulfill({ status: 200, body: '', contentType: 'text/javascript' });
    });
    await page.addInitScript((s) => {
        localStorage.setItem('recipeHeroSession', 'faketoken');
        localStorage.setItem('kmAuthProfile', JSON.stringify({ email: 'test@example.com', name: 'Test' }));
        localStorage.setItem('playerNameInput', 'Tester');
        localStorage.setItem('loadShardInput', 'S1');
        for (const [k, v] of Object.entries(s)) {
            if (v === null) localStorage.removeItem(k);
            else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
        }
    }, seeds);
    page.on('pageerror', e => console.log('  PAGEERROR:', String(e).slice(0, 200)));
    await page.goto('http://localhost:' + PORT + '/index.html#tools', { waitUntil: 'load' });
    return { ctx, page };
}

async function waitMode(page, modes, timeout = 25000) {
    await page.waitForFunction((ms) => {
        const st = window.kmSync && window.kmSync._getState();
        return st && ms.includes(st.mode);
    }, modes, { timeout });
    return page.evaluate(() => window.kmSync._getState().mode);
}
async function driveFirstSync(page) {
    // Wait for the plan to settle, confirm if asked, wait for the end.
    await page.waitForFunction(() => {
        const st = window.kmSync && window.kmSync._getState();
        return st && ['awaiting-confirm', 'idle', 'error'].includes(st.mode);
    }, null, { timeout: 25000 });
    const mode = await page.evaluate(() => window.kmSync._getState().mode);
    if (mode === 'awaiting-confirm') {
        await page.evaluate(() => window.kmSync.confirmFirstSync());
        return waitMode(page, ['idle', 'error']);
    }
    return mode;
}
const getNobles = page => page.evaluate(() => JSON.parse(localStorage.getItem('Nobles') || '{}'));
const getMarker = page => page.evaluate(() => JSON.parse(localStorage.getItem('km_sync') || 'null'));
// Fixture nobles carry the fields the app's Noble objects always have
// after load (TalentRank and the OnlineTags default set are filled in by
// the app), so a tag computed in node equals the tag the live app
// computes over the same noble.
const noble = (name, uuid, extra) => Object.assign({
    Name: name, UUID: uuid, Tier: 'Legendary', Level: 10, Role: 'Captain',
    Gender: 'Female', TalentRank: 1,
    OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
    InheretedTraits: { StaunchLegendary: {} }, InnateTraits: { ToughExceptional: {} }
}, extra || {});

// --- A1: tombstoned + unchanged (confirmed) local -> removed, verifies
console.log('Part 2 A1: full sync, tombstoned + confirmed-unchanged local');
{
    backend = freshBackend();
    const cash = noble('Cash', 'uuid-cash');
    const keeper = noble('Keeper', 'uuid-keeper');
    const cashTag = await tagOf(cash), keeperTag = await tagOf(keeper);
    backend.nobles.set('uuid-cash', { uuid: 'uuid-cash', version: 2, hash: null, noble_json: null, deleted: true });
    backend.nobles.set('uuid-keeper', { uuid: 'uuid-keeper', version: 1, hash: keeperTag, noble_json: JSON.stringify(keeper), deleted: false });
    const progress = {
        email: 'test@example.com', startedAt: Date.now(),
        confirmedNobles: { 'uuid-cash': 2 }, confirmedNobleHashes: { 'uuid-cash': cashTag },
        adoptedHashes: {}, confirmedBlobs: {}, confirmedBlobHashes: {}, appliedCloud: {}, failures: []
    };
    const { ctx, page } = await newCasePage({
        Nobles: { Cash: cash, Keeper: keeper },
        km_sync_progress: progress, km_sync: null
    });
    const mode = await driveFirstSync(page);
    const nobles = await getNobles(page);
    const marker = await getMarker(page);
    check('A1: sync completes', mode === 'idle', 'mode=' + mode);
    check('A1: Cash removed locally', !nobles.Cash && !!nobles.Keeper);
    check('A1: marker written without Cash', !!marker && !(marker.nobleVersions || {})['uuid-cash']);
    check('A1: Cash never re-uploaded', !backend.log.some(l => l.kind === 'noble' && l.uuid === 'uuid-cash'));
    check('A1: no copies minted', !Object.keys(nobles).some(k => k.includes('from this device')));
    await ctx.close();
}

// --- A2: tombstoned + never-confirmed local -> kept, re-uploaded at tombstone version
console.log('Part 2 A2: full sync, tombstoned + unconfirmed local');
{
    backend = freshBackend();
    const cash = noble('Cash', 'uuid-cash');
    const keeper = noble('Keeper', 'uuid-keeper');
    const keeperTag = await tagOf(keeper);
    backend.nobles.set('uuid-cash', { uuid: 'uuid-cash', version: 2, hash: null, noble_json: null, deleted: true });
    backend.nobles.set('uuid-keeper', { uuid: 'uuid-keeper', version: 1, hash: keeperTag, noble_json: JSON.stringify(keeper), deleted: false });
    const { ctx, page } = await newCasePage({
        Nobles: { Cash: cash, Keeper: keeper }, km_sync: null, km_sync_progress: null
    });
    const mode = await driveFirstSync(page);
    const nobles = await getNobles(page);
    const marker = await getMarker(page);
    const up = backend.log.find(l => l.kind === 'noble' && l.uuid === 'uuid-cash');
    check('A2: sync completes', mode === 'idle', 'mode=' + mode);
    check('A2: Cash kept locally', !!nobles.Cash);
    check('A2: Cash re-uploaded at tombstone version 2', !!up && up.base_version === 2,
        up ? 'base_version=' + up.base_version : 'no upload logged');
    check('A2: Cash live on server again', backend.nobles.get('uuid-cash').deleted === false);
    check('A2: marker holds Cash', !!marker && (marker.nobleVersions || {})['uuid-cash'] === 3);
    await ctx.close();
}

// --- B1: flush tombstone conflict -> retry at current version -> accepted
console.log('Part 2 B1: flush, tombstone conflict then retry accepted');
{
    backend = freshBackend();
    const ghost = noble('Ghost', 'uuid-ghost');
    backend.nobles.set('uuid-ghost', { uuid: 'uuid-ghost', version: 5, hash: 'tag5', noble_json: JSON.stringify(ghost), deleted: false });
    backend.onTombstone = (t, row, callNo) => {
        if (t.uuid !== 'uuid-ghost') return null;
        if (callNo === 1) return { uuid: t.uuid, status: 'conflict', version: 5, current: { uuid: 'uuid-ghost', version: 5, hash: 'tag5', noble_json: JSON.stringify(ghost) } };
        if (t.base_version === 5) { row.deleted = true; row.version = 6; return { uuid: t.uuid, status: 'accepted', version: 6 }; }
        return { uuid: t.uuid, status: 'conflict', version: row.version, current: { uuid: 'uuid-ghost', version: row.version, hash: row.hash, noble_json: row.noble_json } };
    };
    const markerSeed = {
        account_id: 1, email: 'test@example.com', syncCounter: 10,
        nobleVersions: { 'uuid-ghost': 3 }, nobleHashes: { 'uuid-ghost': 'tag3' },
        blobVersions: {}, blobHashes: {}, blobTimes: {}
    };
    const { ctx, page } = await newCasePage({ Nobles: {}, km_sync: markerSeed, km_sync_progress: null, km_deleted_uuids: ['uuid-ghost'] });
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem('km_sync') || '{}').nobleVersions || {})['uuid-ghost'] === undefined,
        null, { timeout: 25000 }).catch(() => {});
    const tombs = backend.log.filter(l => l.kind === 'tombstone' && l.uuid === 'uuid-ghost');
    const marker = await getMarker(page);
    const nobles = await getNobles(page);
    check('B1: tombstone posted twice', tombs.length === 2, 'posts=' + tombs.length);
    check('B1: retry used fresh base_version 5', tombs.length === 2 && tombs[1].base_version === 5,
        tombs.length === 2 ? 'base=' + tombs[1].base_version : '');
    check('B1: marker entry cleared', !!marker && !(marker.nobleVersions || {})['uuid-ghost']);
    check('B1: noble NOT restored locally', !nobles.Ghost);
    check('B1: server row deleted', backend.nobles.get('uuid-ghost').deleted === true);
    await ctx.close();
}

// --- B2: flush tombstone conflicted twice -> restored + user told
console.log('Part 2 B2: flush, tombstone double conflict restores the noble');
{
    backend = freshBackend();
    const ghost = noble('Ghost', 'uuid-ghost');
    const ghostTag = await tagOf(ghost);
    backend.nobles.set('uuid-ghost', { uuid: 'uuid-ghost', version: 5, hash: ghostTag, noble_json: JSON.stringify(ghost), deleted: false });
    backend.onTombstone = (t, row, callNo) => {
        if (t.uuid !== 'uuid-ghost') return null;
        // Faithful to the real endpoint: a conflict result reports the
        // row's actual current version and hash.
        if (callNo > 1) { row.version = 7; row.hash = ghostTag; }
        return { uuid: t.uuid, status: 'conflict', version: row.version, current: { uuid: 'uuid-ghost', version: row.version, hash: row.hash, noble_json: row.noble_json } };
    };
    const markerSeed = {
        account_id: 1, email: 'test@example.com', syncCounter: 10,
        nobleVersions: { 'uuid-ghost': 3 }, nobleHashes: { 'uuid-ghost': 'tag3' },
        blobVersions: {}, blobHashes: {}, blobTimes: {}
    };
    const { ctx, page } = await newCasePage({ Nobles: {}, km_sync: markerSeed, km_sync_progress: null, km_deleted_uuids: ['uuid-ghost'] });
    await page.waitForFunction(() => {
        const n = JSON.parse(localStorage.getItem('Nobles') || '{}');
        return !!n.Ghost;
    }, null, { timeout: 25000 }).catch(() => {});
    const nobles = await getNobles(page);
    const marker = await getMarker(page);
    const panelText = await page.evaluate(() => (document.getElementById('kmAccountPanel') || {}).textContent || '');
    check('B2: noble restored locally', !!nobles.Ghost && nobles.Ghost.UUID === 'uuid-ghost');
    check('B2: marker tracks restored row at v7', !!marker && (marker.nobleVersions || {})['uuid-ghost'] === 7,
        marker ? 'v=' + (marker.nobleVersions || {})['uuid-ghost'] : 'no marker');
    check('B2: user told about the restore', panelText.includes('restored because it changed elsewhere'),
        panelText.slice(0, 160));
    await ctx.close();
}

// --- B3: flush, empty local roster + intact marker + NO deletion journal
// -> NO tombstones. An empty local roster can mean the roster failed to
// load (script 404 on a half-deployed build); absence is not deletion
// intent. (The 2026-12-08 v1.305 wipe: this derivation deleted a whole
// cloud roster on a real player's first load inside a promote window.)
console.log('Part 2 B3: flush, empty local + marker + no journal -> protected');
{
    backend = freshBackend();
    const ghost = noble('Ghost', 'uuid-ghost');
    const ghostTag = await tagOf(ghost);
    backend.nobles.set('uuid-ghost', { uuid: 'uuid-ghost', version: 3, hash: ghostTag, noble_json: JSON.stringify(ghost), deleted: false });
    const markerSeed = {
        account_id: 1, email: 'test@example.com', syncCounter: 10,
        nobleVersions: { 'uuid-ghost': 3 }, nobleHashes: { 'uuid-ghost': ghostTag },
        blobVersions: {}, blobHashes: {}, blobTimes: {}
    };
    const { ctx, page } = await newCasePage({ Nobles: {}, km_sync: markerSeed, km_sync_progress: null });
    await page.waitForTimeout(6000);
    const tombs = backend.log.filter(l => l.kind === 'tombstone');
    const marker = await getMarker(page);
    check('B3: no tombstone posted', tombs.length === 0, 'posts=' + tombs.length);
    check('B3: server row still live', backend.nobles.get('uuid-ghost').deleted === false);
    check('B3: marker entry kept', !!marker && (marker.nobleVersions || {})['uuid-ghost'] === 3);
    await ctx.close();
}

// --- C: first sync vs claimed legacy row, same substance -> zero copies
console.log('Part 2 C: first sync, claimed legacy row adopted by substance');
{
    backend = freshBackend();
    const localLegacy = noble('Legacy', 'uuid-legacy', { Level: 20, StatSummaryHTML: '<div>runtime</div>', Selected: true, NobleHTML: '<div>card</div>' });
    const cloudObj = { UUID: 'uuid-legacy', Name: 'Legacy', Gender: 'Female', Role: 'Captain', Level: 20, Tier: 'Legendary', TalentRank: 1, OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false }, InnateTraits: { ToughExceptional: {} }, InheretedTraits: { StaunchLegendary: {} } };
    const cloudJson = JSON.stringify(cloudObj);
    backend.nobles.set('uuid-legacy', { uuid: 'uuid-legacy', version: 4, hash: sha256(cloudJson), noble_json: cloudJson, deleted: false });
    const { ctx, page } = await newCasePage({ Nobles: { Legacy: localLegacy }, km_sync: null, km_sync_progress: null });
    const mode = await driveFirstSync(page);
    const nobles = await getNobles(page);
    const marker = await getMarker(page);
    const postedCopies = backend.log.filter(l => l.kind === 'noble' && (l.noble_json || '').includes('from this device'));
    check('C: sync completes', mode === 'idle', 'mode=' + mode);
    check('C: zero copies minted', postedCopies.length === 0 && Object.keys(nobles).length === 1,
        'roster=' + Object.keys(nobles).join(','));
    // v1.211: StatSummaryHTML is derived at noble initialization and
    // never recorded, so the save cycle the sync drives strips the
    // fixture's stored marker instead of preserving it (pre-v1.211 this
    // assertion read the marker back verbatim). "Untouched" is now
    // judged on substance: the stored record still projects exactly
    // the local fixture's meaningful fields (not the cloud row's), and
    // the derived field is gone from the record.
    check('C: local noble untouched (no cloud install)', nobles.Legacy && nobles.Legacy.Level === 20
        && Pure.nobleProjectionString(nobles.Legacy) === Pure.nobleProjectionString(localLegacy));
    check('C: derived StatSummaryHTML stripped from the local record', nobles.Legacy && !('StatSummaryHTML' in nobles.Legacy));
    check('C: marker holds the legacy uuid', !!marker && (marker.nobleVersions || {})['uuid-legacy'] === 4);
    await ctx.close();
}

// --- C2: first sync vs genuinely different cloud noble -> copy kept, verifies
console.log('Part 2 C2: first sync, genuine difference still keeps both');
{
    backend = freshBackend();
    const localN = noble('Diverged', 'uuid-div', { Level: 20 });
    const cloudN = noble('Diverged', 'uuid-div', { Level: 99 });
    const cloudJson = JSON.stringify(cloudN);
    backend.nobles.set('uuid-div', { uuid: 'uuid-div', version: 4, hash: sha256(cloudJson), noble_json: cloudJson, deleted: false });
    const { ctx, page } = await newCasePage({ Nobles: { Diverged: localN }, km_sync: null, km_sync_progress: null });
    const mode = await driveFirstSync(page);
    const nobles = await getNobles(page);
    const names = Object.keys(nobles);
    check('C2: sync completes', mode === 'idle', 'mode=' + mode);
    check('C2: both versions kept', names.length === 2 && names.some(k => k.includes('from this device')),
        'roster=' + names.join(','));
    check('C2: cloud version holds the uuid', nobles.Diverged && nobles.Diverged.Level === 99);
    await ctx.close();
}

await browser.close();
server.close();
console.log('\nSync suite: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
