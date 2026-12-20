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

// Since v1.436/v1.440/v1.441 messages and the import report go in the
// shared kmImportProgress popup (no status text under the button), and
// noble / noble-equipment records confirm on the noble card instead of
// a tick box. These helpers drive that flow.
async function popupText(page) {
    return page.evaluate(() => {
        const t = id => (document.getElementById(id) || {}).textContent || '';
        return { open: !!document.getElementById('kmImportProgressOverlay'),
            summary: t('kmImportProgressSummary'), detail: t('kmImportProgressDetail') };
    });
}
async function popupOkay(page) {
    await page.evaluate(() => { const b = document.getElementById('kmImportProgressOkay'); if (b) b.click(); });
}
// Lines offered for review: tick-box rows and the noble rows (no tick box).
async function offeredRows(page) {
    return page.evaluate(() => Array.from(document.querySelectorAll('#screenParrotImportReview .screenParrotReview > .d-block')).map(l => l.textContent.trim()));
}
// "Import ticked". When noble records are offered, the noble card opens
// first: confirm (default) or cancel it. Once the import ran, reads the
// result popup and presses its Okay (which chains the babies collect).
async function applyReview(page, opts = {}) {
    await page.evaluate(() => { window.__spApply = screenParrotApplyReview(); });
    const card = await page.waitForSelector('#nobleScreenshotReviewOverlay', { timeout: 1500 }).then(() => true).catch(() => false);
    if (card) await page.click(opts.cancelNobles ? '#nobleReviewCancelBtn' : '#nobleReviewConfirmBtn');
    await page.evaluate(() => window.__spApply);
    const popup = await popupText(page);
    await popupOkay(page);
    return { card, popup };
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
    const status = await popupText(page);
    check('UNREACHABLE: a parrot that is not running says so in the popup', status.open && /not reachable on port 8766/.test(status.summary), JSON.stringify(status));
    check('UNREACHABLE: no status line under the button', !(await page.evaluate(() => !!document.getElementById('screenParrotImportStatus'))));
    await ctx.close();
}

console.log('IMPORT: every kind lands through the PWA\'s own paths');
{
    parrot = { port: 8766, screens: SCREENS, babies: BABIES };
    parrotLog.length = 0;
    const { ctx, page } = await newCasePage(seeds);
    await page.evaluate(() => importFromScreenParrot());
    const offered = await offeredRows(page);
    check('FETCH: both lists asked for on the remembered port', parrotLog.includes('8766/screens.json') && parrotLog.includes('8766/babies.json'), parrotLog.join(','));
    check('REVIEW: new babies offered first', /1 new baby/.test(offered[0] || ''), offered[0]);
    check('REVIEW: 4 new screens offered, the one before the watermark left out', offered.length === 5 && !offered.some(t => /Already imported/.test(t)), JSON.stringify(offered));
    check('REVIEW: oldest first', /Armies list/.test(offered[1]) && /Army detail/.test(offered[2]) && /Noble/.test(offered[3]) && /Resources/.test(offered[4]), JSON.stringify(offered));
    check('REVIEW: the noble has no tick box (it confirms on the noble card)', /confirmation card on Import/.test(offered[3] || '')
        && (await page.evaluate(() => document.querySelectorAll('#screenParrotImportReview [data-sp-screen]').length)) === 3, offered[3]);
    const { card, popup: report } = await applyReview(page);
    check('NOBLE: the noble confirmation card opened on Import', card);
    // The baby collect chains from the report popup's Okay, and fetches
    // /babies.json again before its own popup opens.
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
    check('REPORT: shown in the popup, one line per screen, unread resources mentioned', report.open && /Imported \d+ screens/.test(report.summary)
        && report.detail.split('\n').length >= 4 && /1 not read/.test(report.detail), JSON.stringify(report));
    check('WATERMARK: advanced to the newest imported screen', out.watermark === at(4), out.watermark);
    check('BABIES: the Record Babies popup opens for the new baby', out.popup === 'flex', out.popup);
    await page.evaluate(() => recordBabyCollectCancel());
    await page.evaluate(() => importFromScreenParrot());
    // The baby was cancelled in its popup above, so it is offered again;
    // only screens must not come back.
    const again = (await offeredRows(page)).filter(t => !/new bab/.test(t));
    check('AGAIN: a second import offers no screen twice', again.length === 0, JSON.stringify(again));
    await ctx.close();
}

console.log('UNTICK: an unticked screen is not applied; Cancel on the noble card imports nothing');
{
    parrot = { port: 8766, screens: [SCREENS[3]], babies: [] };
    const { ctx, page } = await newCasePage(seeds);
    await page.evaluate(() => importFromScreenParrot());
    await page.evaluate(() => { document.querySelector('[data-sp-screen="0"]').checked = false; });
    await applyReview(page);
    const alpha = await page.evaluate(() => { const t = ArmyTemplates[ActiveArmyTemplate]; return !!(t && t.armies.some(a => a.name === 'Alpha')); });
    check('UNTICK: unticked armies list not added', !alpha);
    await ctx.close();
}
{
    parrot = { port: 8766, screens: [SCREENS[3], SCREENS[1]], babies: [] };
    const { ctx, page } = await newCasePage(seeds);
    await page.evaluate(() => importFromScreenParrot());
    const { card, popup: msg } = await applyReview(page, { cancelNobles: true });
    const out = await page.evaluate(() => { const t = ArmyTemplates[ActiveArmyTemplate];
        return { noble: !!Nobles['Parrot Test'], alpha: !!(t && t.armies.some(a => a.name === 'Alpha')),
            watermark: localStorage.ScreenParrotScreensWatermark, offered: document.querySelectorAll('#screenParrotImportReview .screenParrotReview').length }; });
    check('CANCEL: the noble card opened', card);
    check('CANCEL: noble not created and the ticked army not added either', !out.noble && !out.alpha, JSON.stringify(out));
    check('CANCEL: popup says nothing imported, watermark unchanged', /nothing imported/.test(msg.summary) && out.watermark === at(0), JSON.stringify({ msg, out }));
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
        await applyReview(page);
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
    await applyReview(page);
    const fresh = await page.evaluate(() => Nobles['Fresh One'] ? Nobles['Fresh One'].Level : null);
    // v1.436: a brand-new noble with no level read starts at 1, never 0.
    check('LEVEL: brand-new noble without level starts at 1', fresh === 1, String(fresh));
    await ctx.close();
}

console.log('GEAR: one equipped gear set — imports fill it, Gear tab picks edit it, old planned Gear folds in');
{
    parrot = { port: 8766, screens: [], babies: [] };
    const { ctx, page } = await newCasePage(seeds);
    page.on('dialog', d => d.accept());
    await page.evaluate(() => new Promise(r => nobleGearData(() => r())));
    // A head and an armor item whose icon maps to exactly one item of its slot.
    const pick = await page.evaluate(() => {
        const uniq = (slot) => NobleGearItems.find(it => it.slot === slot && it.icon
            && NobleGearItems.filter(o => o.slot === slot && o.icon === it.icon).length === 1);
        const col = { 1: 'grey', 2: 'green', 3: 'blue', 4: 'purple', 5: 'orange', 6: 'orange' };
        const h = uniq('head'), b = uniq('body'), w = uniq('hand');
        return { head: { id: h.id, icon: h.icon, colour: col[h.tier] }, body: { id: b.id, icon: b.icon, colour: col[b.tier] }, hand: { id: w.id } };
    });
    parrot.screens = [{ id: 'g1', kind: 'noble', capturedAt: at(1), bubble: 'Gear Test',
        data: { name: 'Gear Test', role: 'Merchant', tier: 'Legendary', inherited: [], innate: [] } }];
    await page.evaluate(() => importFromScreenParrot());
    await applyReview(page);
    parrot.screens = [{ id: 'g2', kind: 'nobleEquipment', capturedAt: at(2), bubble: 'Gear Test equipment',
        data: { name: 'Gear Test', equipment: { read: 'strip', slots: [
            { slot: 'hat', item: pick.head.icon, score: 0.9, level: 2, colour: pick.head.colour, colourMatch: true },
            { slot: 'armor', item: null, score: 0.1, level: 7, colour: 'purple', colourMatch: false }], lines: [] } } }];
    await page.evaluate(() => importFromScreenParrot());
    await applyReview(page);
    const imp = await page.evaluate(() => JSON.parse(JSON.stringify(Nobles['Gear Test'])));
    check('GEAR: screenshot import identifies the helmet into Equipped', imp.Equipped && imp.Equipped.head && imp.Equipped.head.id === pick.head.id && imp.Equipped.head.lv === 2, JSON.stringify(imp.Equipped));
    check('GEAR: unidentified armor stored raw in Equipped', imp.Equipped.body && !imp.Equipped.body.id && imp.Equipped.body.colour === 'purple');
    check('GEAR: no planned Gear field on the noble', !('Gear' in imp), JSON.stringify(imp.Gear));
    const panel = await page.evaluate(() => {
        const host = document.createElement('div'); host.id = 'gearTestHost'; document.body.appendChild(host);
        host.appendChild(buildNobleGearPanel(Nobles['Gear Test'], () => {}));
        const sq = k => host.querySelector('[data-noble-gear-slot="' + k + '"] .nobleGearSq');
        return { rows: host.querySelectorAll('.nobleGearRow').length, slots: host.querySelectorAll('[data-noble-gear-slot]').length,
            old: host.querySelectorAll('.nobleEquippedRow, [data-noble-equipped-slot], .nobleEquippedBox').length,
            headTier: /armyGearT\d/.test(sq('head').className), bodyTier: /armyGearT4/.test(sq('body').className),
            handEmpty: /nobleGearSqEmpty/.test(sq('hand').className), note: host.querySelector('.nobleGearNote').innerText };
    });
    check('GEAR: Gear tab shows a single row of three slots', panel.rows === 1 && panel.slots === 3 && panel.old === 0, JSON.stringify(panel));
    check('GEAR: imported slots shown in that row (identified + raw), empty slot pickable', panel.headTier && panel.bodyTier && panel.handEmpty, JSON.stringify(panel));
    const stats1 = await page.evaluate(() => computeNobleGearStats(Nobles['Gear Test']).length);
    check('GEAR: identified equipped item counts in Gear Stats', stats1 > 0, String(stats1));
    // Pick the weapon by hand in the Gear tab.
    await page.evaluate(() => { nobleGearPickerFilter = 'all'; });
    await page.click('#gearTestHost [data-noble-gear-slot="hand"] .nobleGearSq');
    await page.click('#nobleGearPicker [data-noble-gear-id="' + pick.hand.id + '"]');
    await page.click('#nobleGearPicker .armyGearEquip');
    const afterPick = await page.evaluate(() => ({ eq: JSON.parse(JSON.stringify(Nobles['Gear Test'].Equipped)), gear: 'Gear' in Nobles['Gear Test'],
        hand: /armyGearT\d/.test(document.querySelector('#gearTestHost [data-noble-gear-slot="hand"] .nobleGearSq').className) }));
    check('GEAR: a Gear tab pick writes Equipped (no separate plan)', afterPick.eq.hand && afterPick.eq.hand.id === pick.hand.id && !afterPick.gear && afterPick.hand, JSON.stringify(afterPick));
    check('GEAR: the pick kept the imported slots', afterPick.eq.head.id === pick.head.id && afterPick.eq.body.colour === 'purple');
    // A later screenshot import still updates the same set.
    parrot.screens = [{ id: 'g3', kind: 'nobleEquipment', capturedAt: at(3), bubble: 'Gear Test equipment',
        data: { name: 'Gear Test', equipment: { read: 'strip', slots: [
            { slot: 'armor', item: pick.body.icon, score: 0.9, level: 3, colour: pick.body.colour, colourMatch: true }], lines: [] } } }];
    await page.evaluate(() => importFromScreenParrot());
    await applyReview(page);
    const re = await page.evaluate(() => JSON.parse(JSON.stringify(Nobles['Gear Test'].Equipped)));
    check('GEAR: re-import after a pick updates the read slot, keeps the picked one', re.body.id === pick.body.id && re.body.lv === 3 && re.hand.id === pick.hand.id, JSON.stringify(re));
    // Old saves: planned Gear folds into empty Equipped slots on load.
    const fold = await page.evaluate((p) => {
        const rec = JSON.parse(JSON.stringify(Nobles['Gear Test']));
        rec.Equipped = { head: { lv: 2, colour: 'blue', unidentified: true } };
        rec.Gear = { head: { id: p.head.id, lv: 9 }, hand: { id: p.hand.id, lv: 4 } };
        const n = rehydrateNobleJson(rec);
        return { eq: n.Equipped, gear: 'Gear' in n };
    }, pick);
    check('GEAR: legacy planned Gear fills empty slots on load, imported slot wins, Gear dropped',
        !fold.gear && fold.eq.hand && fold.eq.hand.id === pick.hand.id && fold.eq.hand.lv === 4 && fold.eq.head.colour === 'blue' && !fold.eq.head.id, JSON.stringify(fold));
    await ctx.close();
}

await browser.close();
server.close();
console.log('\nScreen Parrot import suite: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
