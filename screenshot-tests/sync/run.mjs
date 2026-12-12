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

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const PORT = 8943;
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('playwright-core')); }
// Browser libs the app loads from CDNs, served locally (same layout as
// the recordbabies suite):
//   npm i --prefix /tmp/rbdeps jquery@3.5.1 underscore@1.13.6 backbone@1.5.0
//   RB_DEPS=/tmp/rbdeps/node_modules node screenshot-tests/sync/run.mjs
const DEPS = process.env.RB_DEPS || path.join(HERE, '..', 'node_modules');
const LIBS = {
    jquery: path.join(DEPS, 'jquery', 'dist/jquery.min.js'),
    underscore: path.join(DEPS, 'underscore', 'underscore-umd-min.js'),
    backbone: path.join(DEPS, 'backbone', 'backbone.js')
};
for (const [k, f] of Object.entries(LIBS)) {
    if (!fs.existsSync(f)) { console.log('NOT RUN — missing ' + k + ' at ' + f + ' (set RB_DEPS)'); process.exit(2); }
}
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
console.log('Part 1g: noble gear (Level Up > Gear)');
{
    const base = { Name: 'Gearo', Tier: 'Mythical', Level: 45, Role: 'Knight', Gender: 'Male', InheretedTraits: { A: {} }, InnateTraits: {} };
    const emptyGear = Object.assign({}, base, { Gear: {} });
    const geared = Object.assign({}, base, { Gear: { head: { id: 'ee.hd.t04.knight01', lv: 8 } } });
    check('1g: empty gear keeps the old content tag', Pure.nobleProjectionString(base) === Pure.nobleProjectionString(emptyGear));
    check('1g: equipped gear changes the content tag', Pure.nobleProjectionString(base) !== Pure.nobleProjectionString(geared));
    // Base from before any gear: gear added locally, cloud unchanged -> take local, no conflict.
    const r = Pure.mergeNobleRecords(Pure.nobleProjection(base), geared, base);
    check('1g: local gear merges over an old base', r.conflicts.length === 0 && r.merged.Gear && r.merged.Gear.head && r.merged.Gear.head.lv === 8, JSON.stringify(r));
    // Different slots edited on each side merge per slot.
    const cloud = Object.assign({}, base, { Gear: { body: { id: 'ee.bd.t04.knight01', lv: 3 } } });
    const r2 = Pure.mergeNobleRecords(Pure.nobleProjection(base), geared, cloud);
    check('1g: gear slots merge per slot', r2.conflicts.length === 0 && r2.merged.Gear.head && r2.merged.Gear.body, JSON.stringify(r2));
}

console.log('Part 1b: legacy army ignored, duplicate copies found');
{
    const base = { Name: 'Arga', Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: 'Female', InheretedTraits: { A: {} }, InnateTraits: {} };
    const withArmy = Object.assign({}, base, { ArmyComposition: { Level: 10, Level25: { Unit: { Type: 'x' } } } });
    check('1b: projection ignores a legacy ArmyComposition', Pure.nobleProjectionString(base) === Pure.nobleProjectionString(withArmy));
    const sub = o => Pure.nobleSubstanceString(o);
    const list = [
        { uuid: 'u3', name: 'Arga (3)', substance: sub(base) },
        { uuid: 'u1', name: 'Arga', substance: sub(base) },
        { uuid: 'u2', name: 'Arga (2)', substance: sub(withArmy) },
        { uuid: 'u4', name: 'Arga (4)', substance: sub(Object.assign({}, base, { Level: 11 })) },
        { uuid: 'u5', name: 'Zulra', substance: sub(base) }
    ];
    const d = Pure.findDuplicateNobleCopies(list);
    const removed = d.map(x => x.remove).sort().join(',');
    check('1b: exact copies of the same name found', removed === 'u2,u3', removed);
    check('1b: the plain-named noble is kept', d.every(x => x.keep === 'u1' && x.keepName === 'Arga'));
    check('1b: a copy with different content is not touched', !d.some(x => x.remove === 'u4'));
    check('1b: another name with the same content is not touched', !d.some(x => x.remove === 'u5'));
    check('1b: base name strips (n) and device suffix', Pure.nobleBaseName('Arga (from this device, 9 Dec 2026) (2)') === 'Arga');
}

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

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

// A small stateful fake of the KM cloud endpoints. `backend.script`
// hooks let a case override tombstone answers.
function freshBackend() {
    return {
        nobles: new Map(),   // uuid -> {uuid, version, hash, noble_json, deleted}
        blobs: new Map(),    // key -> {version, hash, doc}
        counter: 50,
        log: [],             // {kind:'noble'|'tombstone'|'blob', ...}
        tombstoneCalls: {},  // uuid -> count
        onTombstone: null,   // fn(t, row, callNo) -> result entry | null (default accept)
        strictBlobs: false,  // putState answers 409 on a base_version mismatch (like KM.php)
        deltaOnce: null      // {nobles, blobs} answered to the first since>0 pull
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
        if (backend.deltaOnce && Number(since) < backend.counter) {
            const d = backend.deltaOnce;
            backend.deltaOnce = null;
            return { nobles: d.nobles || [], blobs: d.blobs || [], sync_counter: backend.counter, page_counter: backend.counter, complete: true };
        }
        return { nobles: [], blobs: [], sync_counter: backend.counter };
    }
    if (pathName.endsWith('/deletedNobles')) {
        backend.log.push({ kind: 'deletedNobles' });
        const rows = [...backend.nobles.values()];
        return {
            nobles: rows.filter(r => r.deleted).map(r => ({ uuid: r.uuid, noble_json: r.noble_json, deleted_at: '2026-12-09 00:00:00' })),
            active_uuids: rows.filter(r => !r.deleted).map(r => r.uuid).sort()
        };
    }
    if (pathName.endsWith('/downloadNobles')) {
        const body = JSON.parse(postData || '{}');
        backend.log.push({ kind: 'download', have: body.have || [] });
        const have = new Set(body.have || []);
        const nobles = [...backend.nobles.values()].filter(r => !r.deleted && !have.has(r.uuid))
            .map(r => ({ uuid: r.uuid, version: r.version, hash: r.hash, noble_json: r.noble_json, deleted: false }));
        return { nobles, count: nobles.length, sync_counter: backend.counter };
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
        backend.log.push({ kind: 'blob', key: body.state_key, base_version: body.base_version, doc: body.doc });
        const prev = backend.blobs.get(body.state_key);
        if (backend.strictBlobs && (prev ? prev.version : 0) !== (body.base_version || 0)) {
            return { __status: 409, error: 'conflict', current: prev ? { state_key: body.state_key, version: prev.version, hash: prev.hash, doc: prev.doc, updated_at_ms: prev.updated_at_ms || null } : null };
        }
        const version = (prev ? prev.version : 0) + 1;
        backend.blobs.set(body.state_key, { version, hash: body.hash, doc: body.doc, updated_at_ms: Date.now() });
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
            const status = body && body.__status ? body.__status : 200;
            if (body && body.__status) delete body.__status;
            return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
        }
        if (url.includes('parrot6.com/RecipeHero')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"valid":true,"email":"test@example.com","name":"Test"}' });
        if (url.includes('jquery')) return route.fulfill({ path: LIBS.jquery, contentType: 'text/javascript' });
        if (url.includes('underscore')) return route.fulfill({ path: LIBS.underscore, contentType: 'text/javascript' });
        if (url.includes('backbone')) return route.fulfill({ path: LIBS.backbone, contentType: 'text/javascript' });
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
        // Confirmed content == the cloud row's content: the version
        // moved under bookkeeping only, so the delete may be re-sent.
        nobleVersions: { 'uuid-ghost': 3 }, nobleHashes: { 'uuid-ghost': 'tag5' },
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

// --- B2: flush tombstone conflicts with a cloud row whose CONTENT
// changed since this device confirmed it (edited / replaced on another
// device after the delete). The stale delete must lose at once: no
// forced retry (that wiped the newer noble off every device), the cloud
// copy comes back locally, the journal entry is forgotten, user told.
console.log('Part 2 B2: flush, stale delete vs changed cloud copy -> kept, not forced');
{
    backend = freshBackend();
    const ghost = noble('Ghost', 'uuid-ghost');
    const ghostTag = await tagOf(ghost);
    backend.nobles.set('uuid-ghost', { uuid: 'uuid-ghost', version: 5, hash: ghostTag, noble_json: JSON.stringify(ghost), deleted: false });
    const markerSeed = {
        account_id: 1, email: 'test@example.com', syncCounter: 10,
        nobleVersions: { 'uuid-ghost': 3 }, nobleHashes: { 'uuid-ghost': 'tag3' },
        blobVersions: {}, blobHashes: {}, blobTimes: {}
    };
    const { ctx, page } = await newCasePage({ Nobles: {}, km_sync: markerSeed, km_sync_progress: null, km_deleted_uuids: ['uuid-ghost'] });
    await page.waitForFunction(() => ((document.getElementById('kmAccountPanel') || {}).textContent || '').includes('restored because it changed elsewhere'),
        null, { timeout: 25000 }).catch(() => {});
    const nobles = await getNobles(page);
    const marker = await getMarker(page);
    const journal = await page.evaluate(() => JSON.parse(localStorage.getItem('km_deleted_uuids') || '[]'));
    const panelText = await page.evaluate(() => (document.getElementById('kmAccountPanel') || {}).textContent || '');
    const tombs = backend.log.filter(l => l.kind === 'tombstone' && l.uuid === 'uuid-ghost');
    check('B2: delete posted once, never forced through', tombs.length === 1, 'posts=' + tombs.length);
    check('B2: server row still live', backend.nobles.get('uuid-ghost').deleted === false);
    check('B2: noble restored locally', !!nobles.Ghost && nobles.Ghost.UUID === 'uuid-ghost');
    check('B2: marker tracks the cloud row at v5', !!marker && (marker.nobleVersions || {})['uuid-ghost'] === 5,
        marker ? 'v=' + (marker.nobleVersions || {})['uuid-ghost'] : 'no marker');
    check('B2: journal entry forgotten', !journal.includes('uuid-ghost'), JSON.stringify(journal));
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
    // v1.310 dropped the "(from this device, ...)" suffix: the kept
    // local version is the plain-named "(2)" copy.
    check('C2: both versions kept', names.length === 2 && names.includes('Diverged (2)'),
        'roster=' + names.join(','));
    check('C2: cloud version holds the uuid', nobles.Diverged && nobles.Diverged.Level === 99);
    await ctx.close();
}

const markerFor = (versions, hashes) => ({
    account_id: 1, email: 'test@example.com', syncCounter: 10,
    nobleVersions: versions, nobleHashes: hashes,
    blobVersions: {}, blobHashes: {}, blobTimes: {}
});

// --- D1: delta tombstone vs a noble this device holds but NEVER
// confirmed (no marker hash). Pre-fix the delta path deleted it on the
// spot; it is kept and re-uploaded AT THE TOMBSTONE'S VERSION, so it
// comes back on the account (base 0 against a tombstone only ever
// conflicted, leaving it stranded on this device forever).
console.log('Part 2 D1: delta tombstone, never-confirmed local -> kept + re-uploaded');
{
    backend = freshBackend();
    const abdiel = noble('Abdiel Parrot6', 'uuid-abdiel');
    backend.nobles.set('uuid-abdiel', { uuid: 'uuid-abdiel', version: 4, hash: null, noble_json: null, deleted: true });
    backend.deltaOnce = { nobles: [{ uuid: 'uuid-abdiel', version: 4, km_version: 55, deleted: true }] };
    const { ctx, page } = await newCasePage({ Nobles: { 'Abdiel Parrot6': abdiel }, km_sync: markerFor({}, {}), km_sync_progress: null });
    await page.waitForFunction(() => {
        const m = JSON.parse(localStorage.getItem('km_sync') || '{}');
        return (m.nobleVersions || {})['uuid-abdiel'] === 5;
    }, null, { timeout: 25000 }).catch(() => {});
    const nobles = await getNobles(page);
    const up = backend.log.find(l => l.kind === 'noble' && l.uuid === 'uuid-abdiel');
    check('D1: noble kept locally', !!nobles['Abdiel Parrot6']);
    check('D1: re-uploaded at tombstone version 4', !!up && up.base_version === 4, up ? 'base=' + up.base_version : 'no upload');
    check('D1: live on the account again', backend.nobles.get('uuid-abdiel').deleted === false);
    await ctx.close();
}

// --- D2: delta tombstone vs a confirmed, unchanged copy -> removed
// (a real delete from another device still propagates).
console.log('Part 2 D2: delta tombstone, confirmed unchanged local -> removed');
{
    backend = freshBackend();
    const gone = noble('Gone', 'uuid-gone');
    const keep = noble('Keep', 'uuid-keep');
    const goneTag = await tagOf(gone), keepTag = await tagOf(keep);
    backend.nobles.set('uuid-gone', { uuid: 'uuid-gone', version: 3, hash: null, noble_json: null, deleted: true });
    backend.nobles.set('uuid-keep', { uuid: 'uuid-keep', version: 1, hash: keepTag, noble_json: JSON.stringify(keep), deleted: false });
    backend.deltaOnce = { nobles: [{ uuid: 'uuid-gone', version: 3, km_version: 55, deleted: true }] };
    const { ctx, page } = await newCasePage({
        Nobles: { Gone: gone, Keep: keep },
        km_sync: markerFor({ 'uuid-gone': 2, 'uuid-keep': 1 }, { 'uuid-gone': goneTag, 'uuid-keep': keepTag }),
        km_sync_progress: null
    });
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('Nobles') || '{}').Gone, null, { timeout: 25000 }).catch(() => {});
    const nobles = await getNobles(page);
    check('D2: deleted noble removed', !nobles.Gone);
    check('D2: other noble untouched', !!nobles.Keep);
    check('D2: not re-uploaded', !backend.log.some(l => l.kind === 'noble' && l.uuid === 'uuid-gone'));
    await ctx.close();
}

// --- E1: automatic reconcile. An active cloud noble this device lacks
// (its stamp is behind the marker, so no delta will ever carry it) is
// downloaded after a normal flush — no Settings expander needed. A
// noble deleted here on purpose (journal) and a tombstoned row are
// left alone.
console.log('Part 2 E1: flush self-heals active cloud nobles missing here');
{
    backend = freshBackend();
    const have = noble('Ailia Auriel', 'uuid-ailia');
    const missing = noble('Abdiel Parrot6', 'uuid-abdiel', { Gender: 'Male' });
    const deletedHere = noble('Old Guy', 'uuid-old');
    const tomb = noble('Tomb', 'uuid-tomb');
    const haveTag = await tagOf(have), missingTag = await tagOf(missing), oldTag = await tagOf(deletedHere);
    backend.nobles.set('uuid-ailia', { uuid: 'uuid-ailia', version: 2, hash: haveTag, noble_json: JSON.stringify(have), deleted: false });
    backend.nobles.set('uuid-abdiel', { uuid: 'uuid-abdiel', version: 3, hash: missingTag, noble_json: JSON.stringify(missing), deleted: false });
    backend.nobles.set('uuid-old', { uuid: 'uuid-old', version: 1, hash: oldTag, noble_json: JSON.stringify(deletedHere), deleted: false });
    backend.nobles.set('uuid-tomb', { uuid: 'uuid-tomb', version: 2, hash: null, noble_json: JSON.stringify(tomb), deleted: true });
    // Leave the journal's tombstone unanswered (no per-item result, the
    // shape of a lost answer) so 'uuid-old' stays journaled while the
    // heal runs.
    backend.onTombstone = (t) => (t.uuid === 'uuid-old' ? { uuid: 'unanswered-' + t.uuid, status: 'accepted', version: 0 } : null);
    const { ctx, page } = await newCasePage({
        Nobles: { 'Ailia Auriel': have },
        km_sync: markerFor({ 'uuid-ailia': 2, 'uuid-old': 1 }, { 'uuid-ailia': haveTag, 'uuid-old': oldTag }),
        km_sync_progress: null,
        km_deleted_uuids: ['uuid-old']
    });
    await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('Nobles') || '{}')['Abdiel Parrot6'], null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(500);
    const nobles = await getNobles(page);
    const marker = await getMarker(page);
    const panelText = await page.evaluate(() => (document.getElementById('kmAccountPanel') || {}).textContent || '');
    check('E1: missing noble installed', !!nobles['Abdiel Parrot6'] && nobles['Abdiel Parrot6'].UUID === 'uuid-abdiel');
    check('E1: installed as a real Noble (trait list readable)', await page.evaluate(() => {
        const n = Nobles['Abdiel Parrot6'];
        return !!n && typeof n.GetTraitIdArray === 'function' && n.GetTraitIdArray().length > 0;
    }));
    check('E1: journaled noble NOT re-downloaded', !nobles['Old Guy']);
    check('E1: tombstoned noble NOT installed', !nobles.Tomb);
    check('E1: marker tracks the installed row', !!marker && (marker.nobleVersions || {})['uuid-abdiel'] === 3
        && (marker.nobleHashes || {})['uuid-abdiel'] === missingTag);
    check('E1: download sent the journal as held', backend.log.some(l => l.kind === 'download' && l.have.includes('uuid-old')));
    check('E1: user told what was added', panelText.includes('Abdiel Parrot6'), panelText.slice(0, 200));
    await ctx.close();
}

// --- F1: a noble renamed on another device arrives under its new
// name; the old-name entry with the same uuid is replaced, never left
// behind as a twin sharing one identity.
console.log('Part 2 F1: renamed elsewhere -> one roster entry per uuid');
{
    backend = freshBackend();
    const before = noble('Abdiel', 'uuid-abdiel');
    const after = noble('Abdiel Parrot6', 'uuid-abdiel');
    const beforeTag = await tagOf(before), afterTag = await tagOf(after);
    backend.nobles.set('uuid-abdiel', { uuid: 'uuid-abdiel', version: 3, hash: afterTag, noble_json: JSON.stringify(after), deleted: false });
    backend.deltaOnce = { nobles: [{ uuid: 'uuid-abdiel', version: 3, km_version: 55, hash: afterTag, noble_json: JSON.stringify(after), deleted: false }] };
    const { ctx, page } = await newCasePage({
        Nobles: { Abdiel: before },
        km_sync: markerFor({ 'uuid-abdiel': 2 }, { 'uuid-abdiel': beforeTag }),
        km_sync_progress: null
    });
    await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('Nobles') || '{}')['Abdiel Parrot6'], null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(500);
    const nobles = await getNobles(page);
    const holders = Object.keys(nobles).filter(k => nobles[k].UUID === 'uuid-abdiel');
    check('F1: renamed noble present', !!nobles['Abdiel Parrot6']);
    check('F1: exactly one entry holds the uuid', holders.length === 1, 'holders=' + holders.join(','));
    await ctx.close();
}

// --- G1: a noble saved with shifted fields (a stale pre-v1.211 caller
// passed a stat summary before the role, so every later argument
// landed one slot over) is put back on load. The record below is
// exactly what that shift stored: Level = role name, Gender = the army
// composition, ArmyComposition = the real tags, OnlineTags = defaults
// plus the uuid spelled one character per key, UUID lost.
console.log('Part 2 G1: shifted noble record repaired on load');
{
    backend = freshBackend();
    const healthy = noble('Healthy', 'uuid-healthy', { Level: 40, Gender: 'Male', Role: 'Knight' });
    const realTags = { Online: false, Trade: true, Free: false, Showoff: false, Imported: false, Alliance: false };
    const army = { Level: 37, Banner: 'x' };
    const spelled = {};
    'uuid-lor'.split('').forEach((c, i) => { spelled[String(i)] = c; });
    const shifted = {
        Name: 'Loraine Parrot6', Tier: 'Mythical', Role: 'Captain', Level: 'Captain', TalentRank: 1,
        InheretedTraits: { StaunchLegendary: {} }, InnateTraits: { ToughExceptional: {} },
        UUID: false, Gender: army, ArmyComposition: realTags,
        OnlineTags: Object.assign({ Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false }, spelled)
    };
    const { ctx, page } = await newCasePage({ Nobles: { 'Loraine Parrot6': shifted, Healthy: healthy }, km_sync: null, km_sync_progress: null });
    await page.waitForFunction(() => typeof Nobles !== 'undefined' && !!Nobles['Loraine Parrot6'], null, { timeout: 20000 });
    const live = await page.evaluate(() => {
        const n = Nobles['Loraine Parrot6'];
        return { Level: n.Level, Role: n.Role, Gender: n.Gender, UUID: n.UUID, army: n.ArmyComposition, tags: n.OnlineTags };
    });
    const stored = (await getNobles(page))['Loraine Parrot6'];
    const storedHealthy = (await getNobles(page)).Healthy;
    check('G1: role put back from Level', live.Role === 'Captain' && stored.Role === 'Captain');
    check('G1: Level is a number again (army level 37)', live.Level === 37 && stored.Level === 37, 'Level=' + live.Level);
    check('G1: Gender no longer an object', live.Gender === null || live.Gender === undefined, JSON.stringify(live.Gender));
    // Nobles keep no army data since 2026-12-10: the composition found in
    // Gender is taken off the noble (old armies move to army templates).
    check('G1: army composition taken off the noble', live.army === undefined && !('ArmyComposition' in stored));
    check('G1: real tags restored (Trade true), spelled keys gone', live.tags.Trade === true && !('0' in live.tags) && !('0' in stored.OnlineTags));
    check('G1: uuid recovered from the spelled keys', live.UUID === 'uuid-lor' && stored.UUID === 'uuid-lor', live.UUID);
    check('G1: healthy noble untouched', storedHealthy.Level === 40 && storedHealthy.Gender === 'Male' && storedHealthy.Role === 'Knight' && storedHealthy.UUID === 'uuid-healthy');
    // The constructor itself reads a pre-v1.211 12-argument call correctly.
    const legacyCall = await page.evaluate(() => {
        const n = new Noble('Legacy', 'Legendary', {}, {}, '<div>stats</div>', 'Merchant', 22, true, 'uuid-legacy', { Trade: true }, { Banner: 'y' }, 'Female');
        return { Role: n.Role, Level: n.Level, UUID: n.UUID, Gender: n.Gender, army: n.ArmyComposition, trade: n.OnlineTags.Trade };
    });
    check('G1: old 12-arg constructor call lands in the right fields',
        legacyCall.Role === 'Merchant' && legacyCall.Level === 22 && legacyCall.UUID === 'uuid-legacy'
        && legacyCall.Gender === 'Female' && legacyCall.army === undefined && legacyCall.trade === true, JSON.stringify(legacyCall));
    const falseUuid = await page.evaluate(() => new Noble('X', 'Normal', {}, {}, 'Captain', 1, true, false).UUID);
    check('G1: a false uuid is never kept', typeof falseUuid === 'string' && falseUuid.length > 5, String(falseUuid));
    await ctx.close();
}


// --- H1: a conflict ARCHIVE row ('settings.conflict-<date>') arriving
// in a delta is never applied over live settings. Pre-fix its entries
// were written into localStorage, so the losing side of every blob
// conflict overwrote the winner and the next flush uploaded it.
// The same pull unions the synced Record Babies deletion lists.
console.log('Part 2 H1: conflict archive rows are never applied');
{
    backend = freshBackend();
    backend.deltaOnce = { blobs: [
        { state_key: 'settings.conflict-2026-12-09', version: 1, km_version: 60, hash: 'h-archive', doc: JSON.stringify({ BuilderSeparateClassTraits: 'LOSER', quickbarLinks: '{"#loser":true}' }) },
        { state_key: 'nursery', version: 3, km_version: 61, hash: 'h-nursery', doc: JSON.stringify({ RecordBabyHiddenServerIds: '[5]' }) }
    ] };
    const { ctx, page } = await newCasePage({
        Nobles: { Keeper: noble('Keeper', 'uuid-keeper') },
        km_sync: markerFor({}, {}), km_sync_progress: null,
        BuilderSeparateClassTraits: 'WINNER',
        RecordBabyHiddenServerIds: '[7]'
    });
    await page.waitForFunction(() => window.kmSync && window.kmSync._getState().mode === 'idle' && !!(JSON.parse(localStorage.getItem('km_sync') || '{}').lastSyncAt), null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const v = await page.evaluate(() => ({ b: localStorage.getItem('BuilderSeparateClassTraits'), hidden: localStorage.getItem('RecordBabyHiddenServerIds'), keys: Object.keys(localStorage) }));
    const settingsPush = backend.log.filter(l => l.kind === 'blob' && l.key === 'settings').pop();
    check('H1: archive entries not written locally', v.b === 'WINNER', 'BuilderSeparateClassTraits=' + v.b);
    check('H1: the uploaded settings keep the winner', !settingsPush || !String(settingsPush.doc).includes('LOSER'));
    check('H1: archive never uploaded back as a group', !backend.log.some(l => l.kind === 'blob' && String(l.key).includes('.conflict-')));
    check('H1: deletion lists are unioned, not replaced', JSON.stringify(JSON.parse(v.hidden || '[]').sort()) === '[5,7]', v.hidden);
    await ctx.close();
}

// --- H2: blob conflicts are newest-edit-wins by THIS device's latest
// edit time. Pre-fix the device's stamp was written once at first sync
// and never moved, so a fresh local edit lost to an older cloud write.
console.log('Part 2 H2: a fresh local edit beats an older cloud write');
{
    backend = freshBackend();
    backend.strictBlobs = true;
    const hour = 3600 * 1000;
    backend.blobs.set('settings', { version: 5, hash: 'h5', doc: JSON.stringify({ BuilderSeparateClassTraits: 'CLOUD' }), updated_at_ms: Date.now() - hour });
    const seedMarker = markerFor({}, {});
    // The marker is current with the cloud (v5); its first-sync stamp is
    // two days old — the stamp the pre-fix client compared against.
    seedMarker.blobVersions = { settings: 5 }; seedMarker.blobHashes = { settings: 'stale' };
    seedMarker.blobTimes = { settings: Date.now() - 48 * hour };
    const { ctx, page } = await newCasePage({
        Nobles: { Keeper: noble('Keeper', 'uuid-keeper') }, km_sync: seedMarker, km_sync_progress: null,
        BuilderSeparateClassTraits: 'LOCALOLD'
    });
    await page.waitForFunction(() => window.kmSync._getState().mode === 'idle' && !!JSON.parse(localStorage.getItem('km_sync') || '{}').lastSyncAt, null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const settleThenEdit = async (cloudValue, cloudWriteMs, localValue) => {
        const cur = backend.blobs.get('settings');
        backend.blobs.set('settings', { version: cur.version + 1, hash: 'h-' + cloudValue, doc: JSON.stringify({ BuilderSeparateClassTraits: cloudValue }), updated_at_ms: cloudWriteMs });
        const mark = backend.log.length;
        await page.evaluate((v) => { localStorage.setItem('BuilderSeparateClassTraits', v); window.kmSync.notifyDirty(); }, localValue);
        for (let i = 0; i < 60; i++) {
            await page.waitForTimeout(250);
            const pushed = backend.log.slice(mark).some(l => l.kind === 'blob' && l.key === 'settings');
            const idle = await page.evaluate(() => window.kmSync._getState().mode === 'idle');
            if (pushed && idle) break;
        }
        await page.waitForTimeout(1000);
        return page.evaluate(() => localStorage.getItem('BuilderSeparateClassTraits'));
    };
    // Another device wrote a minute ago; this device edits NOW.
    const after = await settleThenEdit('CLOUD2', Date.now() - 60 * 1000, 'LOCAL');
    const cloudDoc = backend.blobs.get('settings').doc;
    check('H2: the fresh local edit wins the conflict', after === 'LOCAL', 'local=' + after);
    check('H2: the cloud now holds the fresh edit', String(cloudDoc).includes('"LOCAL"'), String(cloudDoc).slice(0, 120));
    check('H2: the loser was archived', [...backend.blobs.keys()].some(k => k.startsWith('settings.conflict-')));
    // And the other way round: a cloud write newer than this device's
    // edit wins.
    await page.waitForTimeout(500);
    const after2 = await settleThenEdit('CLOUD3', Date.now() + hour, 'LOCAL2');
    check('H2: a newer cloud write wins over an older local edit', after2 === 'CLOUD3', 'local=' + after2);
    check('H2: a second same-day loser is archived too', [...backend.blobs.keys()].filter(k => k.startsWith('settings.conflict-')).length >= 2,
        [...backend.blobs.keys()].join(','));
    await ctx.close();
}

// --- H3: a marker left by ANOTHER account never drives a sync. Pre-fix
// "Sync now" flushed with it under the new account: uploads, re-mints.
console.log('Part 2 H3: another account\'s marker is never used');
{
    backend = freshBackend();
    const own = noble('Mine', 'uuid-mine');
    const otherMarker = markerFor({ 'uuid-mine': 2 }, { 'uuid-mine': 'old-hash' });
    otherMarker.email = 'other@example.com'; otherMarker.account_id = 99;
    const { ctx, page } = await newCasePage({ Nobles: { Mine: own }, km_sync: otherMarker, km_sync_progress: null });
    await page.waitForTimeout(3000);
    await page.evaluate(() => window.kmSync.syncNow());
    await page.waitForTimeout(5000);
    const st = await page.evaluate(() => window.kmSync._getState().mode);
    const nobles = await getNobles(page);
    check('H3: nothing uploaded without the first-sync confirmation', !backend.log.some(l => l.kind === 'noble' || l.kind === 'blob' || l.kind === 'tombstone'),
        JSON.stringify(backend.log.map(l => l.kind)));
    check('H3: first sync is offered for the new account', st === 'awaiting-confirm', 'mode=' + st);
    check('H3: the noble keeps its id', !!nobles.Mine && nobles.Mine.UUID === 'uuid-mine');
    await ctx.close();
}

// --- H4: a roster that has not loaded is never healed into (and never
// saved): pre-fix the heal installed the cloud nobles into the empty
// roster and saveState wrote them OVER the stored roster, losing every
// noble that had never reached the cloud.
console.log('Part 2 H4: no cloud installs into an unloaded roster');
{
    backend = freshBackend();
    const local = noble('LocalOnly', 'uuid-localonly');
    const { ctx, page } = await newCasePage({ Nobles: { LocalOnly: local }, km_sync: markerFor({}, {}), km_sync_progress: null });
    await page.waitForFunction(() => window.kmSync && window.kmSync._getState().mode === 'idle', null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const cloudOnly = noble('CloudOnly', 'uuid-cloudonly');
    backend.nobles.set('uuid-cloudonly', { uuid: 'uuid-cloudonly', version: 1, hash: await tagOf(cloudOnly), noble_json: JSON.stringify(cloudOnly), deleted: false });
    await page.evaluate(async () => {
        // A noble that is stored here but never reached the cloud.
        const stored = JSON.parse(localStorage.getItem('Nobles') || '{}');
        stored.NeverSynced = Object.assign({}, stored.LocalOnly, { Name: 'NeverSynced', UUID: 'uuid-neversynced' });
        localStorage.setItem('Nobles', JSON.stringify(stored));
        window.NoblesRosterLoaded = false;   // as if loadState never finished
        window.Nobles = {};
        await window.kmSync.healMissingNobles();
        saveState();
    });
    const stored = await getNobles(page);
    check('H4: the stored roster still holds the never-synced noble', !!stored.NeverSynced, Object.keys(stored).join(','));
    await ctx.close();
}

// --- H5: an upload conflict whose cloud row holds the SAME content
// (only the version moved) adopts the version; no copy is minted.
console.log('Part 2 H5: same-content upload conflict makes no copy');
{
    backend = freshBackend();
    const edited = noble('Same', 'uuid-same', { Level: 20 });
    const editedTag = await tagOf(edited);
    backend.nobles.set('uuid-same', { uuid: 'uuid-same', version: 3, hash: editedTag, noble_json: JSON.stringify(edited), deleted: false });
    const { ctx, page } = await newCasePage({ Nobles: { Same: edited }, km_sync: markerFor({ 'uuid-same': 1 }, { 'uuid-same': 'old-tag' }), km_sync_progress: null });
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem('km_sync') || '{}').nobleVersions || {})['uuid-same'] === 3, null, { timeout: 25000 }).catch(() => {});
    await page.waitForFunction(() => window.kmSync._getState().mode === 'idle', null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const nobles = await page.evaluate(() => { const o = {}; Object.keys(Nobles).forEach(k => { o[k] = { UUID: Nobles[k].UUID }; }); return o; });
    const marker = await getMarker(page);
    check('H5: no copy minted', Object.keys(nobles).length === 1, Object.keys(nobles).join(','));
    check('H5: marker adopts the cloud version', !!marker && (marker.nobleVersions || {})['uuid-same'] === 3);
    await ctx.close();
}

// --- I1: a delta row written by an older build (it re-adds a default
// ArmyComposition) arrives while this device's copy moved only because
// the army was taken off on load. Same noble: no copy, no re-upload.
console.log('Part 2 I1: older-build row with an army makes no copy (pull)');
{
    backend = freshBackend();
    const local = noble('Arga', 'uuid-arga');
    const oldBuild = noble('Arga', 'uuid-arga', { ArmyComposition: { Level: 10, Banner: 'x' } });
    // The tag the older build computed (its projection counted the army).
    const oldTag = sha256(Pure.stableStringify(Object.assign(Pure.nobleProjection(oldBuild), { army: oldBuild.ArmyComposition })));
    backend.nobles.set('uuid-arga', { uuid: 'uuid-arga', version: 4, hash: oldTag, noble_json: JSON.stringify(oldBuild), deleted: false });
    backend.deltaOnce = { nobles: [{ uuid: 'uuid-arga', version: 4, km_version: 55, hash: oldTag, noble_json: JSON.stringify(oldBuild), deleted: false }] };
    const { ctx, page } = await newCasePage({
        Nobles: { Arga: local },
        km_sync: markerFor({ 'uuid-arga': 3 }, { 'uuid-arga': 'tag-before-army-strip' }),
        km_sync_progress: null
    });
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem('km_sync') || '{}').nobleVersions || {})['uuid-arga'] === 4, null, { timeout: 25000 }).catch(() => {});
    await page.waitForFunction(() => window.kmSync._getState().mode === 'idle', null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const names = await page.evaluate(() => Object.keys(Nobles));
    check('I1: no copy minted', names.length === 1 && names[0] === 'Arga', names.join(','));
    check('I1: not re-uploaded', !backend.log.some(l => l.kind === 'noble' && l.uuid === 'uuid-arga'));
    await ctx.close();
}

// --- I2: the same on the push side: the upload conflicts with a cloud
// row that differs only by the legacy army. Adopt, never copy.
console.log('Part 2 I2: older-build row with an army makes no copy (push)');
{
    backend = freshBackend();
    const local = noble('Zulra', 'uuid-zulra');
    const oldBuild = noble('Zulra', 'uuid-zulra', { ArmyComposition: { Level: 10, Banner: 'y' } });
    backend.nobles.set('uuid-zulra', { uuid: 'uuid-zulra', version: 6, hash: 'older-build-tag', noble_json: JSON.stringify(oldBuild), deleted: false });
    const { ctx, page } = await newCasePage({
        Nobles: { Zulra: local },
        km_sync: markerFor({ 'uuid-zulra': 2 }, { 'uuid-zulra': 'tag-before-army-strip' }),
        km_sync_progress: null
    });
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem('km_sync') || '{}').nobleVersions || {})['uuid-zulra'] === 6, null, { timeout: 25000 }).catch(() => {});
    await page.waitForFunction(() => window.kmSync._getState().mode === 'idle', null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const names = await page.evaluate(() => Object.keys(Nobles));
    check('I2: no copy minted', names.length === 1 && names[0] === 'Zulra', names.join(','));
    check('I2: marker adopts the cloud version', ((await getMarker(page)).nobleVersions || {})['uuid-zulra'] === 6);
    await ctx.close();
}

// --- I3: duplicates already made are cleaned up: exact copies go (to
// Recently Deleted, via a tombstone), a copy with different content
// stays, and an army commanded by a removed copy moves to the kept one.
console.log('Part 2 I3: existing exact duplicates removed safely');
const Pure_proj = o => Pure.nobleProjectionString(o);
{
    backend = freshBackend();
    const orig = noble('Arga', 'uuid-a1');
    const dup = noble('Arga (2)', 'uuid-a2');
    const edited = noble('Arga (3)', 'uuid-a3', { Level: 30 });
    const tags = {};
    for (const n of [orig, dup, edited]) {
        tags[n.UUID] = await tagOf(n);
        backend.nobles.set(n.UUID, { uuid: n.UUID, version: 1, hash: tags[n.UUID], noble_json: JSON.stringify(n), deleted: false });
    }
    const templates = { T: { name: 'T', armies: [{ name: 'Main', commander: 'Arga (2)', troops: [], champions: {}, banners: {} }] } };
    const { ctx, page } = await newCasePage({
        Nobles: { Arga: orig, 'Arga (2)': dup, 'Arga (3)': edited },
        km_sync: markerFor({ 'uuid-a1': 1, 'uuid-a2': 1, 'uuid-a3': 1 }, tags),
        km_sync_progress: null,
        ArmyTemplates: templates,
        ActiveArmyTemplate: 'T'
    });
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('Nobles') || '{}')['Arga (2)'], null, { timeout: 25000 }).catch(() => {});
    await page.waitForFunction(() => window.kmSync._getState().mode === 'idle', null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(4000);
    const nobles = await getNobles(page);
    const tpl = await page.evaluate(() => JSON.parse(localStorage.getItem('ArmyTemplates') || '{}'));
    check('I3: exact copy removed', !nobles['Arga (2)'], Object.keys(nobles).join(','));
    check('I3: original kept', !!nobles.Arga && nobles.Arga.UUID === 'uuid-a1');
    check('I3: copy with different content kept', !!nobles['Arga (3)']);
    check('I3: commander moved to the kept noble', tpl.T && tpl.T.armies[0].commander === 'Arga', JSON.stringify(tpl.T && tpl.T.armies[0]));
    check('I3: removal tombstoned (restorable)', backend.nobles.get('uuid-a2').deleted === true);
    check('I3: others still live', !backend.nobles.get('uuid-a1').deleted && !backend.nobles.get('uuid-a3').deleted);
    const seeded = await page.evaluate(() => JSON.parse(localStorage.getItem('km_noble_base') || '{}'));
    check('I3: merge bases seeded for confirmed nobles', !!seeded['uuid-a1'] && !!seeded['uuid-a3'], Object.keys(seeded).join(','));
    await ctx.close();
}

// --- J1: the same noble edited on two devices, different fields: the
// pull merges field by field (level from here, role from the cloud),
// makes NO copy, and uploads the merge.
const baseFor = (uuid, obj) => ({ [uuid]: Pure.nobleProjectionString(obj) });
console.log('Part 2 J1: pull merges different-field edits, no copy');
{
    backend = freshBackend();
    const base = noble('Arga', 'uuid-m1');
    const local = noble('Arga', 'uuid-m1', { Level: 20 });
    const cloud = noble('Arga', 'uuid-m1', { Role: 'Knight' });
    const baseTag = await tagOf(base), cloudTag = await tagOf(cloud);
    backend.nobles.set('uuid-m1', { uuid: 'uuid-m1', version: 5, hash: cloudTag, noble_json: JSON.stringify(cloud), deleted: false });
    backend.deltaOnce = { nobles: [{ uuid: 'uuid-m1', version: 5, km_version: 55, hash: cloudTag, noble_json: JSON.stringify(cloud), deleted: false }] };
    const { ctx, page } = await newCasePage({
        Nobles: { Arga: local },
        km_sync: markerFor({ 'uuid-m1': 4 }, { 'uuid-m1': baseTag }),
        km_noble_base: baseFor('uuid-m1', base),
        km_sync_progress: null
    });
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem('km_sync') || '{}').nobleVersions || {})['uuid-m1'] === 6, null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const nobles = await getNobles(page);
    const row = backend.nobles.get('uuid-m1');
    const up = row.noble_json ? JSON.parse(row.noble_json) : {};
    check('J1: no copy minted', Object.keys(nobles).length === 1, Object.keys(nobles).join(','));
    check('J1: merged locally (level here, role from cloud)', nobles.Arga && nobles.Arga.Level === 20 && nobles.Arga.Role === 'Knight', JSON.stringify({ L: nobles.Arga && nobles.Arga.Level, R: nobles.Arga && nobles.Arga.Role }));
    check('J1: merge uploaded at version 5', row.version === 6 && up.Level === 20 && up.Role === 'Knight', 'v=' + row.version);
    const bases = await page.evaluate(() => JSON.parse(localStorage.getItem('km_noble_base') || '{}'));
    check('J1: merge base moves to the uploaded merge', bases['uuid-m1'] === Pure_proj(up), bases['uuid-m1']);
    await ctx.close();
}

// --- J2: the same on the push side (the cloud moved after our last
// pull, so the upload conflicts): merged, no copy, merge goes up.
console.log('Part 2 J2: upload conflict merges different-field edits, no copy');
{
    backend = freshBackend();
    const base = noble('Zulra', 'uuid-m2');
    const local = noble('Zulra', 'uuid-m2', { Level: 33 });
    const cloud = noble('Zulra', 'uuid-m2', { Gender: 'Male' });
    const baseTag = await tagOf(base), cloudTag = await tagOf(cloud);
    backend.nobles.set('uuid-m2', { uuid: 'uuid-m2', version: 7, hash: cloudTag, noble_json: JSON.stringify(cloud), deleted: false });
    const { ctx, page } = await newCasePage({
        Nobles: { Zulra: local },
        km_sync: markerFor({ 'uuid-m2': 6 }, { 'uuid-m2': baseTag }),
        km_noble_base: baseFor('uuid-m2', base),
        km_sync_progress: null
    });
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem('km_sync') || '{}').nobleVersions || {})['uuid-m2'] === 8, null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const nobles = await getNobles(page);
    const row = backend.nobles.get('uuid-m2');
    const up = row.noble_json ? JSON.parse(row.noble_json) : {};
    check('J2: no copy minted', Object.keys(nobles).length === 1, Object.keys(nobles).join(','));
    check('J2: merged locally', nobles.Zulra && nobles.Zulra.Level === 33 && nobles.Zulra.Gender === 'Male');
    check('J2: merge uploaded', row.version === 8 && up.Level === 33 && up.Gender === 'Male', 'v=' + row.version);
    await ctx.close();
}

// --- J3: the SAME field changed on both sides: still a copy, holding
// this device's version; the original takes the cloud value there and
// keeps this device's other edits.
console.log('Part 2 J3: same field changed on both sides keeps a copy');
{
    backend = freshBackend();
    const base = noble('Ena', 'uuid-m3');
    const local = noble('Ena', 'uuid-m3', { Level: 40, Role: 'Knight' });
    const cloud = noble('Ena', 'uuid-m3', { Level: 50 });
    const baseTag = await tagOf(base), cloudTag = await tagOf(cloud);
    backend.nobles.set('uuid-m3', { uuid: 'uuid-m3', version: 5, hash: cloudTag, noble_json: JSON.stringify(cloud), deleted: false });
    backend.deltaOnce = { nobles: [{ uuid: 'uuid-m3', version: 5, km_version: 55, hash: cloudTag, noble_json: JSON.stringify(cloud), deleted: false }] };
    const { ctx, page } = await newCasePage({
        Nobles: { Ena: local },
        km_sync: markerFor({ 'uuid-m3': 4 }, { 'uuid-m3': baseTag }),
        km_noble_base: baseFor('uuid-m3', base),
        km_sync_progress: null
    });
    await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('Nobles') || '{}')).length === 2, null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const nobles = await getNobles(page);
    const copyKey = Object.keys(nobles).find(k => k !== 'Ena');
    check('J3: a copy was kept', Object.keys(nobles).length === 2 && !!copyKey, Object.keys(nobles).join(','));
    check('J3: copy is this device\'s version', copyKey && nobles[copyKey].Level === 40 && nobles[copyKey].Role === 'Knight');
    check('J3: original: cloud level, local role', nobles.Ena && nobles.Ena.UUID === 'uuid-m3' && nobles.Ena.Level === 50 && nobles.Ena.Role === 'Knight',
        JSON.stringify(nobles.Ena && { L: nobles.Ena.Level, R: nobles.Ena.Role }));
    await ctx.close();
}

await browser.close();
server.close();
console.log('\nSync suite: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
