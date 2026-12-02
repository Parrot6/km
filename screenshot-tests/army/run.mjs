// Army templates + list-import test suite (Phase 1).
//
// Drives the REAL app in headless Chromium against the repo served
// locally: parses Matthew's supplied armies-list screenshot with the
// real importer (OpenCV + real Tesseract, CDN assets fulfilled from the
// local cache because the VM's Chromium cannot reach CDNs), compares
// against expected.json, benchmarks the two numeral readers (D10), then
// exercises the draft -> review -> save flow, template CRUD/limits,
// migration idempotence and champion uniqueness through the app's own
// functions.
//
// Run: NODE_PATH=<km screenshot-tests node_modules> node screenshot-tests/army/run.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const CACHE = path.join(HERE, '.cache');
const LIBCACHE = '/home/hatch/workspace/km-public/screenshot-tests/.cache';
const EXPECTED = JSON.parse(fs.readFileSync(path.join(HERE, 'expected.json'), 'utf8'));
const FIXTURE = path.join(HERE, 'fixtures', EXPECTED.fixture);
const PORT = 8938;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.csv': 'text/csv', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(PORT, r));

let failures = 0, passes = 0;
function check(name, ok, detail) {
    if (ok) { passes++; console.log('  PASS', name); }
    else { failures++; console.log('  FAIL', name, detail ? '— ' + detail : ''); }
}
const normName = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
    args: ['--no-sandbox']
});
const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
page.on('dialog', d => d.accept());
page.on('pageerror', e => console.log('  [pageerror]', String(e).slice(0, 200)));

// CDN fulfilment from local caches (VM Chromium cannot reach CDNs).
// NOTE: Playwright matches routes in reverse registration order, so the
// catch-all abort is registered FIRST and the fulfilments after it.
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
await page.route('**cdn.jsdelivr.net/npm/tesseract.js@*/dist/worker.min.js', r => r.fulfill({ path: path.join(CACHE, 'worker.min.js'), contentType: 'text/javascript' }));
await page.route('**cdn.jsdelivr.net/npm/tesseract.js-core@*/**', r => {
    const base = path.basename(new URL(r.request().url()).pathname);
    const f = path.join(CACHE, base);
    if (fs.existsSync(f)) r.fulfill({ path: f, contentType: base.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' });
    else r.abort();
});
await page.route('**tessdata.projectnaptha.com/**/eng.traineddata.gz', r => r.fulfill({ path: path.join(CACHE, 'eng.traineddata.gz'), contentType: 'application/gzip' }));
await page.route('**cdnjs.cloudflare.com/ajax/libs/jquery/**', r => r.fulfill({ path: path.join(LIBCACHE, 'jquery.js'), contentType: 'text/javascript' }));
await page.route('**cdn.jsdelivr.net/npm/underscore@*/underscore-umd-min.js', r => r.fulfill({ path: path.join(LIBCACHE, 'underscore.js'), contentType: 'text/javascript' }));
await page.route('**cdnjs.cloudflare.com/ajax/libs/backbone.js/**', r => r.fulfill({ path: path.join(LIBCACHE, 'backbone.js'), contentType: 'text/javascript' }));

await page.goto(`http://127.0.0.1:${PORT}/index.html#army`);
await page.waitForFunction(() => window.ArmyImport && window.cv && cv.Mat && window.Tesseract, null, { timeout: 60000 });
await page.waitForTimeout(1500);
// Tesseract's worker script is fetched via importScripts inside a
// dedicated worker, which page.route cannot intercept — point the
// worker, core and language data at the same-origin cache instead.
await page.evaluate(() => {
    const orig = window.Tesseract.createWorker.bind(window.Tesseract);
    window.Tesseract.createWorker = (langs, oem, opts) => orig(langs, oem, Object.assign({}, opts, {
        workerPath: '/screenshot-tests/army/.cache/worker.min.js',
        corePath: '/screenshot-tests/army/.cache',
        langPath: '/screenshot-tests/army/.cache',
        cacheMethod: 'none'
    }));
});

// ---------------- Phase A: parse the fixture ----------------
console.log('Phase A: fixture parse');
const parseResult = await page.evaluate(async (fixtureUrl) => {
    const img = new Image();
    await new Promise(res => { img.onload = res; img.onerror = res; img.src = fixtureUrl; });
    const result = await window.ArmyImport.parseImage(img);
    return JSON.parse(JSON.stringify(result, (k, v) => k === 'crops' ? undefined : v));
}, '/screenshot-tests/army/fixtures/' + EXPECTED.fixture);

check('suggested template name', normName(parseResult.suggestedName) === normName(EXPECTED.suggestedName), JSON.stringify(parseResult.suggestedName));
check('complete panels parsed', parseResult.panels.length === EXPECTED.armies.length, 'got ' + parseResult.panels.length);
check('partial panel skipped', parseResult.skippedPanels === 1, 'skipped=' + parseResult.skippedPanels);

let fieldTotal = 0, fieldOk = 0;
const numeralBench = { template: { ok: 0, n: 0 }, ocr: { ok: 0, n: 0 } };
EXPECTED.armies.forEach((expArmy, ai) => {
    const got = parseResult.panels[ai] || { troops: [] };
    check(`army ${ai} name`, normName(got.name) === normName(expArmy.name), JSON.stringify(got.name));
    check(`army ${ai} power`, (got.power || '') === expArmy.power, JSON.stringify(got.power));
    check(`army ${ai} total troops cross-check read`, got.totalTroopsRead === expArmy.totalTroops, JSON.stringify(got.totalTroopsRead));
    expArmy.troops.forEach((exp, ti) => {
        const g = got.troops[ti] || {};
        for (const f of ['unitClass', 'tier', 'count', 'countApprox', 'weaponElement', 'armorElement']) {
            fieldTotal++;
            if (g[f] === exp[f]) fieldOk++;
            else console.log(`    field miss army${ai} troop${ti} ${f}: got ${JSON.stringify(g[f])} want ${JSON.stringify(exp[f])}`);
        }
        const num = g.scores && g.scores.numeral;
        if (num) {
            numeralBench.template.n++; if (num.templateTier === exp.tier) numeralBench.template.ok++;
            numeralBench.ocr.n++; if (num.ocrTier === exp.tier) numeralBench.ocr.ok++;
        }
    });
});
console.log(`  fields: ${fieldOk}/${fieldTotal} correct`);
check('parse field accuracy >= 90%', fieldTotal > 0 && fieldOk / fieldTotal >= 0.9, `${fieldOk}/${fieldTotal}`);
console.log(`  numeral benchmark: template ${numeralBench.template.ok}/${numeralBench.template.n} · OCR ${numeralBench.ocr.ok}/${numeralBench.ocr.n}`);

// ---------------- Phase B: draft -> review -> save ----------------
console.log('Phase B: import draft flow');
await page.evaluate(() => { document.getElementById('armyImportSection').style.display = 'block'; });
await page.setInputFiles('#armyImportFile', FIXTURE);
await page.waitForFunction(() => window.ArmyImport && window.ArmyImport.getDraft() && window.ArmyImport.getDraft().armies.length === 3, null, { timeout: 300000 });
const review = await page.evaluate(() => {
    const holder = document.getElementById('armyImportReview');
    const icons = [...holder.querySelectorAll('img.armyTroopIcon')].map(i => i.getAttribute('src'));
    return { visible: holder.style.display !== 'none', icons, cards: holder.querySelectorAll('.armyCard').length };
});
check('review shows 3 army cards', review.cards === 3, 'cards=' + review.cards);
check('review shows a Cavalry portrait icon', review.icons.some(s => s && s.includes('assets/UnitPortraits/cavalry-6.png')), review.icons.filter(Boolean).slice(0, 4).join(' | '));
check('review shows portraits for wired classes', review.icons.some(s => s && s.includes('UnitPortraits/axemen-6.png')), review.icons.join(','));
await page.evaluate(() => {
    const btns = [...document.querySelectorAll('#armyImportReview button')];
    const save = btns.find(b => b.innerText.includes('Save as Template'));
    save.click();
});
await page.waitForTimeout(500);
const saved = await page.evaluate(() => ({
    names: Object.keys(window.ArmyTemplates || {}),
    armies: (window.ArmyTemplates && window.ArmyTemplates['Ice/Fire']) ? window.ArmyTemplates['Ice/Fire'].armies.length : -1,
    persisted: (localStorage['ArmyTemplates'] || '').includes('Ice/Fire'),
    configsGone: localStorage['SavedArmyConfigs'] === undefined
}));
check('draft saved as template', saved.names.includes('Ice/Fire') && saved.armies === 3, JSON.stringify(saved));
check('template persisted to localStorage', saved.persisted);
check('SavedArmyConfigs store dropped', saved.configsGone);

// ---------------- Phase C: CRUD, limits, migration, uniqueness ----------------
console.log('Phase C: store behaviour');
const store = await page.evaluate(() => {
    const out = {};
    // CRUD + limits
    window.ArmyTemplates = {}; window.ActiveArmyTemplate = null;
    for (let i = 1; i <= 10; i++) createArmyTemplate('T' + i, 'manual');
    out.tenTemplates = Object.keys(ArmyTemplates).length === 10;
    out.eleventhRefused = createArmyTemplate('T11', 'manual') === null && Object.keys(ArmyTemplates).length === 10;
    out.duplicateRefused = createArmyTemplate('T1', 'manual') === null;
    const t = ArmyTemplates['T1'];
    while (t.armies.length < 15) t.armies.push(emptyTemplateArmy('A' + t.armies.length));
    out.fifteenArmies = t.armies.length === 15;
    out.renameOk = renameArmyTemplate('T1', 'Renamed') && !!ArmyTemplates['Renamed'];
    out.deleteOk = deleteArmyTemplate('Renamed') && !ArmyTemplates['Renamed'];
    // Portrait helper
    out.portraitCav6 = armyTroopPortraitUrl({ unitClass: 'glyph-shield', tier: 6 });
    out.portraitCoin = armyTroopPortraitUrl({ unitClass: 'custom:Testers', tier: 6 });
    out.iconFallback = armyTroopIconUrl({ unitClass: 'glyph-coin', tier: 6 });
    out.cavLabel = armyTroopLabel({ unitClass: 'glyph-shield', tier: 7 });
    out.portraitArchers7 = armyTroopPortraitUrl({ unitClass: 'glyph-triplearrows', tier: 7 });
    out.archerLabel = armyTroopLabel({ unitClass: 'glyph-triplearrows', tier: 7 });
    out.xbowPortrait6 = armyTroopPortraitUrl({ unitClass: 'glyph-arrows', tier: 6 });
    out.xbowPortrait1 = armyTroopPortraitUrl({ unitClass: 'glyph-arrows', tier: 1 });
    out.xbowLabel = armyTroopLabel({ unitClass: 'glyph-arrows', tier: 6 });
    out.xbowTiers = armyClassTiers('glyph-arrows');
    out.catLabel = armyTroopLabel({ unitClass: 'glyph-boulder', tier: 6 });
    out.catLabel2 = armyTroopLabel({ unitClass: 'glyph-boulder', tier: 2 });
    out.catTiers = armyClassTiers('glyph-boulder');
    out.catPortrait7 = armyTroopPortraitUrl({ unitClass: 'glyph-boulder', tier: 7 });
    out.catPortrait2 = armyTroopPortraitUrl({ unitClass: 'glyph-boulder', tier: 2 });
    out.trebLabel7 = armyTroopLabel({ unitClass: 'glyph-trebuchet', tier: 7 });
    out.trebLabel3 = armyTroopLabel({ unitClass: 'glyph-trebuchet', tier: 3 });
    out.trebTiers = armyClassTiers('glyph-trebuchet');
    out.trebPortrait5 = armyTroopPortraitUrl({ unitClass: 'glyph-trebuchet', tier: 5 });
    out.trebPortrait4 = armyTroopPortraitUrl({ unitClass: 'glyph-trebuchet', tier: 4 });
    out.rockLabel6 = armyTroopLabel({ unitClass: 'glyph-ram', tier: 6 });
    out.rockLabel2 = armyTroopLabel({ unitClass: 'glyph-ram', tier: 2 });
    out.rockTiers = armyClassTiers('glyph-ram');
    out.rockPortrait4 = armyTroopPortraitUrl({ unitClass: 'glyph-ram', tier: 4 });
    out.axeLabel6 = armyTroopLabel({ unitClass: 'glyph-coin', tier: 6 });
    out.axeTiers = armyClassTiers('glyph-coin');
    out.axePortrait2 = armyTroopPortraitUrl({ unitClass: 'glyph-coin', tier: 2 });
    out.swordLabel7 = armyTroopLabel({ unitClass: 'glyph-heatershield', tier: 7 });
    out.swordPortrait1 = armyTroopPortraitUrl({ unitClass: 'glyph-heatershield', tier: 1 });
    out.titanLabel4 = armyTroopLabel({ unitClass: 'titan-frostgiants', tier: 4 });
    out.titanLabel3 = armyTroopLabel({ unitClass: 'titan-gruknchuks', tier: 3 });
    out.titanTiers = armyClassTiers('titan-duneriders');
    out.titanPortrait3 = armyTroopPortraitUrl({ unitClass: 'titan-sparkgolems', tier: 3 });
    out.titanPortrait5 = armyTroopPortraitUrl({ unitClass: 'titan-frostgiants', tier: 5 });
    // Champion uniqueness
    window.ArmyTemplates = {}; window.ActiveArmyTemplate = null;
    const t2 = createArmyTemplate('Uniq', 'manual');
    t2.armies.push(emptyTemplateArmy('Second'));
    const champName = Object.keys(Champions)[0];
    out.champFirst = setTemplateChampion('Uniq', 0, 'Level25', champName);
    window.confirm = () => false;
    out.champRefused = setTemplateChampion('Uniq', 1, 'Level25', champName);
    out.champStillFirst = t2.armies[0].champions.Level25 === champName && t2.armies[1].champions.Level25 === null;
    window.confirm = () => true;
    out.champMoved = setTemplateChampion('Uniq', 1, 'Level25', champName);
    out.champNowSecond = t2.armies[1].champions.Level25 === champName && t2.armies[0].champions.Level25 === null;
    out.champName = champName;
    // Migration idempotence
    window.ArmyTemplates = {}; window.ActiveArmyTemplate = null;
    localStorage.removeItem('ArmyTemplatesMigrated');
    const comp = new ArmyComposition();
    comp.Level0Slot1.Unit = { Type: 'Royal Swordsmen', Quantity: 500 };
    Nobles['MigrationTester'] = { Name: 'MigrationTester', ArmyComposition: comp };
    const created1 = migrateArmyCompositions();
    const mig = ArmyTemplates['Existing Armies 1'];
    out.migCreated = created1 === 1 && !!mig;
    out.migArmy = mig ? mig.armies[0] : null;
    out.migIdempotent = migrateArmyCompositions() === 0 && Object.keys(ArmyTemplates).length === 1;
    delete Nobles['MigrationTester'];
    return out;
});
check('10 templates allowed', store.tenTemplates);
check('11th template refused', store.eleventhRefused);
check('duplicate template name refused', store.duplicateRefused);
check('15 armies per template', store.fifteenArmies);
check('rename works', store.renameOk);
check('delete works', store.deleteOk);
check('Cavalry VI portrait url', store.portraitCav6 === 'assets/UnitPortraits/cavalry-6.png?v=1', store.portraitCav6);
check('no portrait for custom (unwired) class', store.portraitCoin === null);
check('Axemen portrait icon', (store.iconFallback || '').includes('assets/UnitPortraits/axemen-6.png'), store.iconFallback);
check('Cavalry VII label from game data', store.cavLabel === 'Elite Cavalry', store.cavLabel);
check('Archers VII portrait url', store.portraitArchers7 === 'assets/UnitPortraits/archers-7.png?v=1', store.portraitArchers7);
check('Archers VII label from game data', store.archerLabel === 'Elite Archers', store.archerLabel);
check('Crossbowmen VI portrait url (two-bolt glyph)', store.xbowPortrait6 === 'assets/UnitPortraits/crossbowmen-6.png?v=1', store.xbowPortrait6);
check('Crossbowmen have no tier 1 (portrait null)', store.xbowPortrait1 === null);
check('Crossbowmen VI label from game data', store.xbowLabel === 'Royal Crossbowmen', store.xbowLabel);
check('Crossbowmen tier set starts at II', JSON.stringify(store.xbowTiers) === '[2,3,4,5,6,7]', JSON.stringify(store.xbowTiers));
check('Catapults VI label from game data', store.catLabel === 'Giant Catapults', store.catLabel);
check('Catapults II label from game data', store.catLabel2 === 'Light Catapults', store.catLabel2);
check('Catapults tier set is II–VI', JSON.stringify(store.catTiers) === '[2,3,4,5,6]', JSON.stringify(store.catTiers));
check('Catapults have no tier 7 (portrait null)', store.catPortrait7 === null);
check('Catapults II portrait url', store.catPortrait2 === 'assets/UnitPortraits/catapults-2.png?v=1', store.catPortrait2);
check('Trebuchets VII label from game data', store.trebLabel7 === 'Giant Trebuchets', store.trebLabel7);
check('Trebuchets III label from game data', store.trebLabel3 === 'Light Trebuchets', store.trebLabel3);
check('Trebuchets tier set is sparse III/V/VII', JSON.stringify(store.trebTiers) === '[3,5,7]', JSON.stringify(store.trebTiers));
check('Trebuchets V portrait url', store.trebPortrait5 === 'assets/UnitPortraits/trebuchets-5.png?v=1', store.trebPortrait5);
check('Trebuchets have no tier 4 (portrait null)', store.trebPortrait4 === null);
check('Rockbreakers VI label from game data', store.rockLabel6 === 'Giant Rockbreakers', store.rockLabel6);
check('Rockbreakers II label from game data', store.rockLabel2 === 'Rockbreakers', store.rockLabel2);
check('Rockbreakers known tier set is II/IV/VI', JSON.stringify(store.rockTiers) === '[2,4,6]', JSON.stringify(store.rockTiers));
check('Rockbreakers IV portrait url', store.rockPortrait4 === 'assets/UnitPortraits/rockbreakers-4.png?v=1', store.rockPortrait4);
check('Axemen VI label from game data (octagon glyph)', store.axeLabel6 === 'Royal Axemen', store.axeLabel6);
check('Axemen known tier set is II–VI', JSON.stringify(store.axeTiers) === '[2,3,4,5,6]', JSON.stringify(store.axeTiers));
check('Axemen II portrait url', store.axePortrait2 === 'assets/UnitPortraits/axemen-2.png?v=1', store.axePortrait2);
check('Swordsmen VII label from game data', store.swordLabel7 === 'Elite Swordsmen', store.swordLabel7);
check('Swordsmen I portrait url', store.swordPortrait1 === 'assets/UnitPortraits/swordsmen-1.png?v=1', store.swordPortrait1);
check('Titan IV label is the Elite name', store.titanLabel4 === 'Elite Frost Giants', store.titanLabel4);
check('Titan III label (Gruk N Chuks)', store.titanLabel3 === "Gruk N' Chuks", store.titanLabel3);
check('Titan tier set is III/IV only', JSON.stringify(store.titanTiers) === '[3,4]', JSON.stringify(store.titanTiers));
check('Titan III portrait url', store.titanPortrait3 === 'assets/UnitPortraits/sparkgolems-3.png?v=1', store.titanPortrait3);
check('Titans have no tier 5 (portrait null)', store.titanPortrait5 === null);
check('champion first placement ok', store.champFirst === 'ok');
check('champion duplicate refused on cancel', store.champRefused === 'cancelled');
check('champion stayed put after refusal', store.champStillFirst);
check('champion moved on confirm', store.champMoved === 'moved' && store.champNowSecond);
check('migration creates Existing Armies 1', store.migCreated);
check('migration is idempotent', store.migIdempotent);
if (store.migArmy) {
    const t0 = store.migArmy.troops[0];
    check('migrated troop keeps count', t0.count === 500, JSON.stringify(t0));
    check('migrated troop tier from catalog', t0.tier === 4, JSON.stringify(t0));
    check('migrated troop class is legacy base', t0.unitClass === 'legacy:Swordsmen', JSON.stringify(t0));
    check('migrated commander set', store.migArmy.commander === 'MigrationTester');
    check('migrated elements null (old model has none)', t0.weaponElement === null && t0.armorElement === null);
}

// Template card portrait rendering
const cardIcon = await page.evaluate(() => {
    window.ArmyTemplates = {}; window.ActiveArmyTemplate = null;
    const t = createArmyTemplate('Cards', 'manual');
    t.armies[0].troops[0] = { unitClass: 'glyph-shield', tier: 6, count: 100, countApprox: false, weaponElement: 'Fire', armorElement: 'Ice' };
    saveArmyTemplates();
    renderArmyTemplateCards();
    const img = document.querySelector('#armyTemplateHolder img.armyTroopIcon');
    return img ? img.getAttribute('src') : null;
});
check('template card shows Cavalry portrait', (cardIcon || '').includes('assets/UnitPortraits/cavalry-6.png'), cardIcon);

await browser.close();
server.close();
console.log(`\nARMY TESTS: ${passes} passed, ${failures} failed`);
console.log(`NUMERAL BENCHMARK: template ${numeralBench.template.ok}/${numeralBench.template.n}, OCR ${numeralBench.ocr.ok}/${numeralBench.ocr.n}`);
process.exit(failures ? 1 : 0);
