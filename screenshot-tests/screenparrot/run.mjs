// Import from Screen Parrot (Tools sheet) suite.
//
// Composes the REAL app (index.html served from the repo root in
// headless Chromium). Only the network is faked: the phone's Screen
// Parrot on 127.0.0.1:<port> answers /screens.json and /babies.json the
// way its LocalHttpServer does, and /KM/* just lets the app start.
// The army detail record is the PWA reader's own output for Lorie's
// screenshot (army-detail/pwa-reference.json), the same record the
// Kotlin port is checked against, so both sides import identically.
//
// Run:
//   RB_DEPS=/tmp/rbdeps/node_modules node screenshot-tests/screenparrot/run.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const PORT = 8953;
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


// Fake KM backend: just enough for the app to start signed in.
function handleKm(u) {
    const p = u.pathname;
    if (p.endsWith('/recordedBabies')) return { status: 200, body: { rows: [], complete: true } };
    if (p.endsWith('/syncState')) return { status: 200, body: { account_id: 1, sync_counter: 1, nobles: [], blobs: [] } };
    if (p.endsWith('/claimIdentity')) return { status: 200, body: { status: 'claimed' } };
    return { status: 200, body: {} };
}
// The fake Screen Parrot (127.0.0.1:<port>), as its LocalHttpServer answers.
let parrot = null;
const parrotLog = [];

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
        if (url.startsWith('http://127.0.0.1:')) {
            const u = new URL(url);
            parrotLog.push(u.port + u.pathname);
            if (!parrot || u.port !== String(parrot.port)) return route.abort('connectionrefused');
            const body = u.pathname === '/screens.json' ? parrot.screens : u.pathname === '/babies.json' ? parrot.babies : null;
            if (body == null) return route.fulfill({ status: 404, body: 'nf' });
            return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body), headers: { 'Access-Control-Allow-Origin': '*' } });
        }
        if (url.includes('parrot6.com/KM/')) {
            const out = handleKm(new URL(url));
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
    await page.waitForFunction(() => typeof importFromScreenParrot === 'function' && typeof armyDetailImportRecord === 'function'
        && typeof TraitList !== 'undefined' && TraitList.StaunchLegendary && typeof ArmyTemplates !== 'undefined', null, { timeout: 20000 });
    return { ctx, page };
}

// Records exactly as Screen Parrot serves them (ScreenRecords.kt shapes);
// the army detail is the PWA reader's own output for Lorie's screenshot.
const ref = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'army-detail', 'pwa-reference.json'), 'utf8'));
const lorie = ref.fixtures['army-detail-lorie-1.jpg'].parsed;
const T0 = Date.parse('2026-12-15T10:00:00Z');
const at = (min) => new Date(T0 + min * 60000).toISOString();
const SCREENS = [
    { id: 's4', kind: 'resources', capturedAt: at(4), bubble: 'Resources — 2 read, 1 not read',
      data: { entries: [{ key: 'Common Ruby', section: 'Mined Resources', qty: 34300, approx: true, how: 'match' },
                        { key: 'Titan Champion Shards', section: 'Materials', qty: 0, approx: false, how: 'match' }],
              unread: [{ section: 'Mined Resources', reason: 'no match', key: null, guess: null, qty: 12, approx: false }], headers: ['Mined Resources'] } },
    { id: 's3', kind: 'noble', capturedAt: at(3), bubble: 'Parrot Test · Legendary — 2 inherited, 1 innate',
      data: { name: 'Parrot Test', role: 'Merchant', tier: 'Legendary', inherited: ['StaunchLegendary', 'FanaticalExceptional'], innate: ['InspiringImpressive'] } },
    { id: 's2', kind: 'armyDetail', capturedAt: at(2), bubble: "Lorie's Army — 3 troops", data: lorie },
    { id: 's1', kind: 'armyList', capturedAt: at(1), bubble: 'Armies: 1 read · Alpha',
      data: { suggestedName: 'Field Armies', skippedPanels: 0, armies: [{ name: 'Alpha', power: 1200000, totalTroopsRead: 2, warnings: [],
          troops: [{ unitClass: 'glyph-shield', tier: 6, count: 701, countApprox: false, weaponElement: 'Physical', armorElement: 'Fire' },
                   { unitClass: 'glyph-arrows', tier: 5, count: 99, countApprox: false, weaponElement: 'Ice', armorElement: 'Physical' }] }] } },
    { id: 'old', kind: 'noble', capturedAt: at(-60), bubble: 'Already imported', data: { name: 'Old One', inherited: [], innate: [] } }
];
const BABIES = { babies: [{ name: 'Baby One', firstSeen: at(5), lastSeen: at(5), captureCount: 1,
    traits: [{ traitId: 'StaunchLegendary', traitName: 'Staunch', rarity: 'Legendary' }] }] };

const seeds = { ScreenParrotScreensWatermark: at(0), screenParrotPort: '8766' };

console.log('ROWS: one import on Tools, none on Record Babies');
{
    parrot = null;
    const { ctx, page } = await newCasePage(seeds);
    const rows = await page.evaluate(() => ({
        tools: !!document.querySelector('#toolsSheet #screenParrotImportBtn'),
        toolsPort: document.querySelector('#toolsSheet #screenParrotPort') && document.querySelector('#toolsSheet #screenParrotPort').value,
        babiesSheetCollect: !!document.querySelector('#recordBabiesSheet #collectBabiesBtn, #recordBabiesSheet #screenParrotPort'),
        ids: document.querySelectorAll('#screenParrotPort').length
    }));
    check('ROWS: Import from Screen Parrot is on the Tools sheet', rows.tools);
    check('ROWS: the port field shows the remembered port', rows.toolsPort === '8766', rows.toolsPort);
    check('ROWS: Record Babies no longer has its own collect row', !rows.babiesSheetCollect);
    check('ROWS: one port field in the page', rows.ids === 1, String(rows.ids));
    await page.evaluate(() => importFromScreenParrot());
    const status = await page.textContent('#screenParrotImportStatus');
    check('UNREACHABLE: a parrot that is not running says so', /not reachable on port 8766/.test(status), status);
    await ctx.close();
}

console.log('IMPORT: every kind lands through the PWA\'s own paths');
{
    parrot = { port: 8766, screens: SCREENS, babies: BABIES };
    parrotLog.length = 0;
    const { ctx, page } = await newCasePage(seeds);
    await page.evaluate(() => importFromScreenParrot());
    const offered = await page.evaluate(() => Array.from(document.querySelectorAll('#screenParrotImportReview label')).map(l => l.textContent.trim()));
    check('FETCH: both lists asked for on the remembered port', parrotLog.includes('8766/screens.json') && parrotLog.includes('8766/babies.json'), parrotLog.join(','));
    check('REVIEW: new babies offered first', /1 new baby/.test(offered[0] || ''), offered[0]);
    check('REVIEW: 4 new screens offered, the one before the watermark left out', offered.length === 5 && !offered.some(t => /Already imported/.test(t)), JSON.stringify(offered));
    check('REVIEW: oldest first', /Armies list/.test(offered[1]) && /Army detail/.test(offered[2]) && /Noble/.test(offered[3]) && /Resources/.test(offered[4]), JSON.stringify(offered));
    await page.evaluate(() => screenParrotApplyReview());
    // The baby collect fetches /babies.json again before its popup opens.
    await page.waitForFunction(() => document.getElementById('recordBabyCollectPopup').style.display === 'flex', null, { timeout: 10000 }).catch(() => {});
    const out = await page.evaluate(() => {
        const t = ArmyTemplates[ActiveArmyTemplate];
        const n = Nobles['Parrot Test'];
        const res = JSON.parse(localStorage.MyResources || '{}');
        return {
            template: t && t.name, armies: t ? t.armies.map(a => a.name) : [],
            alpha: t && t.armies.find(a => a.name === 'Alpha'),
            lorie: t && t.armies.find(a => /Lorie/.test(a.name || '')),
            noble: n ? { tier: n.Tier, role: n.Role, inh: Object.keys(n.InheretedTraits || {}).length, inn: Object.keys(n.InnateTraits || {}).length } : null,
            ruby: res['Common Ruby'], shards: res['Titan Champion Shards'],
            report: (document.querySelector('.screenParrotReport') || {}).textContent || '',
            watermark: localStorage.ScreenParrotScreensWatermark,
            popup: document.getElementById('recordBabyCollectPopup').style.display,
            stored: JSON.parse(localStorage.ArmyTemplates || 'null')
        };
    });
    check('ARMYLIST: Alpha added to the active template', !!out.alpha, JSON.stringify(out.armies));
    check('ARMYLIST: troops kept with tier, count and elements', out.alpha && out.alpha.troops[0].count === 701 && out.alpha.troops[0].armorElement === 'Fire'
        && out.alpha.troops[1].weaponElement === 'Ice' && out.alpha.troops.length === 7, JSON.stringify(out.alpha && out.alpha.troops.slice(0, 2)));
    check('ARMYDETAIL: Lorie\'s army imported with champions', out.lorie && out.lorie.champions && Object.values(out.lorie.champions).some(Boolean), JSON.stringify(out.lorie && out.lorie.champions));
    check('ARMYDETAIL: troop gear imported', out.lorie && JSON.stringify(out.lorie.troops).includes('beq.wpn.swd.t04.cavl.light'), '');
    check('ARMY: templates saved', !!out.stored);
    check('NOBLE: noble created with its tier, role and traits', out.noble && out.noble.tier === 'Legendary' && out.noble.role === 'Merchant'
        && out.noble.inh === 2 && out.noble.inn === 1, JSON.stringify(out.noble));
    check('RESOURCES: read quantities saved to My Resources', out.ruby && out.ruby.qty === 34300 && out.ruby.approx === true && out.shards && out.shards.qty === 0, JSON.stringify(out.ruby));
    check('REPORT: one line per screen, unread resources mentioned', out.report.split('\n').length >= 4 && /1 not read/.test(out.report), out.report);
    check('WATERMARK: advanced to the newest imported screen', out.watermark === at(4), out.watermark);
    check('BABIES: the Record Babies popup opens for the new baby', out.popup === 'flex', out.popup);
    await page.evaluate(() => recordBabyCollectCancel());
    await page.evaluate(() => importFromScreenParrot());
    const again = await page.evaluate(() => document.querySelectorAll('#screenParrotImportReview [data-sp-screen]').length);
    check('AGAIN: a second import offers no screen twice', again === 0, String(again));
    await ctx.close();
}

console.log('UNTICK: an unticked screen is not applied');
{
    parrot = { port: 8766, screens: [SCREENS[1]], babies: [] };
    const { ctx, page } = await newCasePage(seeds);
    await page.evaluate(() => importFromScreenParrot());
    await page.evaluate(() => { document.querySelector('[data-sp-screen="0"]').checked = false; screenParrotApplyReview(); });
    const has = await page.evaluate(() => !!Nobles['Parrot Test']);
    check('UNTICK: noble not created', !has);
    await ctx.close();
}

console.log('LEVEL: parrot noble level applies on add, overwrite and equipment attach; absent keeps existing');
{
    const nobleRec = (min, extra) => ({ id: 'lv' + min, kind: 'noble', capturedAt: at(min), bubble: 'Parrot Test',
        data: Object.assign({ name: 'Parrot Test', role: 'Merchant', tier: 'Legendary',
            inherited: ['StaunchLegendary'], innate: [] }, extra) });
    const equipRec = (min, extra) => ({ id: 'eq' + min, kind: 'nobleEquipment', capturedAt: at(min), bubble: 'Parrot Test equipment',
        data: Object.assign({ name: 'Parrot Test',
            equipment: { read: 'strip', slots: [{ slot: 'hat', item: null, guess: null, score: 0.1, level: 16, colour: 'purple', colourMatch: false, rarity: null }], lines: [] } }, extra) });
    parrot = { port: 8766, screens: [nobleRec(1, { level: 110 })], babies: [] };
    const { ctx, page } = await newCasePage(seeds);
    page.on('dialog', d => d.accept()); // overwrite confirmations
    const importNow = async () => {
        await page.evaluate(() => importFromScreenParrot());
        await page.evaluate(() => screenParrotApplyReview());
        return page.evaluate(() => Nobles['Parrot Test'] ? Nobles['Parrot Test'].Level : null);
    };
    check('LEVEL: add with level 110 -> Level 110', (await importNow()) === 110);
    parrot.screens = [nobleRec(2, {})];
    check('LEVEL: overwrite without level keeps 110', (await importNow()) === 110);
    await page.evaluate(() => { Nobles['Parrot Test'].Level = 50; });
    parrot.screens = [nobleRec(3, { level: 110 })];
    check('LEVEL: overwrite with level 110 -> Level 110 (was 50)', (await importNow()) === 110);
    parrot.screens = [equipRec(4, { level: 112 })];
    check('LEVEL: equipment attach with level 112 -> Level 112', (await importNow()) === 112);
    parrot.screens = [equipRec(5, {})];
    check('LEVEL: equipment attach without level keeps 112', (await importNow()) === 112);
    parrot.screens = [equipRec(6, { level: null })];
    check('LEVEL: equipment attach with level null keeps 112', (await importNow()) === 112);
    parrot.screens = [nobleRec(7, { level: 'unreadable' })];
    check('LEVEL: overwrite with unreadable level keeps 112', (await importNow()) === 112);
    parrot.screens = [equipRec(8, { nobleLevel: 113 })];
    check('LEVEL: nobleLevel alias applies on equipment attach', (await importNow()) === 113);
    parrot.screens = [{ id: 'lv9', kind: 'noble', capturedAt: at(9), bubble: 'Fresh One',
        data: { name: 'Fresh One', role: 'Merchant', tier: 'Normal', inherited: [], innate: [] } }];
    await page.evaluate(() => importFromScreenParrot());
    await page.evaluate(() => screenParrotApplyReview());
    const fresh = await page.evaluate(() => Nobles['Fresh One'] ? Nobles['Fresh One'].Level : null);
    check('LEVEL: brand-new noble without level stays at default (0)', fresh === 0, String(fresh));
    await ctx.close();
}

await browser.close();
server.close();
console.log('\nScreen Parrot import suite: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
