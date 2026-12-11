// Base Design sheet harness. Drives the REAL app (index.html#base) in
// headless Chromium against the repo served locally and checks the sheet
// against the game data in scripties/baseDesignData.js:
//   - per-Keep-level caps (Watchtower 12 at Keep 10, Dragon Lair locked
//     until Keep 15), placement by tapping the canvas, auto-stop at the cap
//   - garrison capacity by level (Watchtower 40 = 1,113 weight), troop
//     filters (towers take infantry + ranged only, platforms also cavalry),
//     Fill, and the over-capacity warning
//   - old saves: Range 10x15 -> 10x14, old troop names, buildings outside
//     the 125 x 125 city kept (area grows) and flagged
//   - wall popup toggles a gate; wall reach 35 straight / 42 diagonal
//   - troops are picked with the Army screen's unit picker, limited per
//     building; buildings drag (mouse) and long-press drag (touch)
//
// Run:
//   npm i --prefix /tmp/kmdeps jquery@3.5.1 underscore@1.13.6 backbone@1.5.0   # once
//   RB_DEPS=/tmp/kmdeps/node_modules node screenshot-tests/basedesign/run.mjs
// Needs `playwright` (or `playwright-core`) resolvable and a Chromium it
// can launch (set CHROME_PATH to override). Exit 1 = a FAIL.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const PORT = 8957;
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
    try { ({ chromium } = require('playwright-core')); } catch (e2) {
        try { ({ chromium } = createRequire(path.join(process.env.RB_DEPS || '', '..', 'x.js'))('playwright')); } catch (e3) { console.log('NOT RUN — playwright not found'); process.exit(2); }
    }
}
const DEPS = process.env.RB_DEPS || path.join(HERE, '..', 'node_modules');
const LIBS = {
    jquery: path.join(DEPS, 'jquery', 'dist/jquery.min.js'),
    underscore: path.join(DEPS, 'underscore', 'underscore-umd-min.js'),
    backbone: path.join(DEPS, 'backbone', 'backbone.js'),
};
for (const [k, f] of Object.entries(LIBS)) {
    if (!fs.existsSync(f)) { console.log('NOT RUN — missing ' + k + ' at ' + f + ' (set RB_DEPS)'); process.exit(2); }
}

let failures = 0, passes = 0;
function check(name, ok, detail) {
    if (ok) { passes++; console.log('  PASS', name); }
    else { failures++; console.log('  FAIL', name, detail ? '— ' + JSON.stringify(detail) : ''); }
}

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
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

async function openSheet(seed, viewport) {
    const ctx = await browser.newContext({ viewport: viewport || { width: 412, height: 900 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.route('**/*', async (route) => {
        const url = route.request().url();
        if (url.startsWith('http://localhost')) return route.continue();
        if (url.includes('/jquery')) return route.fulfill({ path: LIBS.jquery, contentType: 'text/javascript' });
        if (url.includes('underscore')) return route.fulfill({ path: LIBS.underscore, contentType: 'text/javascript' });
        if (url.includes('backbone')) return route.fulfill({ path: LIBS.backbone, contentType: 'text/javascript' });
        return route.fulfill({ status: 200, body: '', contentType: url.endsWith('.css') ? 'text/css' : 'text/javascript' });
    });
    if (seed) await page.addInitScript(s => localStorage.setItem('baseDesignState:auto', JSON.stringify(s)), seed);
    await page.goto(`http://localhost:${PORT}/index.html#base`);
    await page.waitForFunction(() => typeof IsBaseDesignInitialized !== 'undefined' && IsBaseDesignInitialized, null, { timeout: 30000 });
    await page.waitForTimeout(300);
    return { page, ctx, errors };
}

// Tap the canvas at a grid cell (scrolling it into view first).
async function tapCell(page, gx, gy) {
    const pt = await page.evaluate(([gx, gy]) => {
        const box = document.getElementById('canvasContainer');
        const s = scale * logicalGridSize;
        box.scrollLeft = Math.max(0, gx * s - 50); box.scrollTop = Math.max(0, gy * s - 50);
        const r = canvas.getBoundingClientRect();
        return { x: r.left + (gx + 0.5) * s, y: r.top + (gy + 0.5) * s };
    }, [gx, gy]);
    await page.mouse.click(pt.x, pt.y);
}

// ---- 1. Fresh sheet, caps, placement -------------------------------------
console.log('Fresh sheet');
{
    const { page, ctx, errors } = await openSheet(null);
    const info = await page.evaluate(() => ({
        keep: baseState.keepLevel, chips: document.querySelectorAll('#bdPalette .bdChip').length,
        cols: WORLD_COLS, fitW: canvas.getBoundingClientRect().width,
        boxW: document.getElementById('canvasContainer').parentElement.clientWidth,
    }));
    check('starts at Keep 40', info.keep === 40, info);
    check('palette lists all 19 player buildings', info.chips === 19, info);
    check('drawing area is the 125-cell city', info.cols === 125, info);
    check('fits the city to the screen width', info.fitW <= info.boxW && info.fitW > info.boxW * 0.8, info);

    await page.selectOption('#bdKeepLevel', '10');
    await page.click('#bdPalette .bdChip[data-type="keep"]');
    await page.evaluate(() => { scale = 1; resizeCanvas(); });
    await tapCell(page, 50, 50);
    let st = await page.evaluate(() => ({ keep: baseState.buildings.find(b => b.type === 'keep'), sel: selectedBuildingType }));
    check('tap places the Keep at the tapped cell', st.keep && st.keep.x === 50 && st.keep.y === 50, st.keep);
    check('placed Keep takes the Keep level', st.keep && st.keep.level === 10, st.keep);
    check('placing stops once the Keep cap (1) is reached', st.sel === null, st.sel);

    await page.click('#bdPalette .bdChip[data-type="tower"]');
    for (let i = 0; i < 13; i++) await tapCell(page, 5 + (i % 7) * 6, 5 + Math.floor(i / 7) * 6);
    const towers = await page.evaluate(() => bdCount('tower'));
    check('Keep 10 allows 12 Watchtowers (13th tap ignored)', towers === 12, towers);
    const chip = await page.textContent('#bdPalette .bdChip[data-type="tower"] .bdChipCount');
    check('Watchtower chip shows 12/12', chip === '12/12', chip);
    const lair = await page.evaluate(() => ({ can: canPlaceBuilding(90, 90, 'lair'), txt: document.querySelector('#bdPalette .bdChip[data-type="lair"] .bdChipCount').textContent }));
    check('Dragon Lair locked below Keep 15', !lair.can && lair.txt === 'Keep 15', lair);

    await page.selectOption('#bdKeepLevel', '9');
    const issues = await page.evaluate(() => bdIssues());
    check('dropping to Keep 9 flags 12 towers over the cap of 10', issues.some(t => t.includes('12 Watchtower') && t.includes('allows 10')), issues);
    const keepLv = await page.evaluate(() => baseState.buildings.find(b => b.type === 'keep').level);
    check('Keep picker updates the Keep building level', keepLv === 9, keepLv);

    const outside = await page.evaluate(() => canPlaceBuilding(123, 10, 'tower'));
    check('cannot place past the city edge', outside === false, outside);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
}

// ---- 2. Garrison -----------------------------------------------------------
console.log('Garrison');
{
    const seed = { keepLevel: 40, wallOverrides: {}, buildings: [
        { type: 'tower', x: 10, y: 10, width: 4, height: 4, rotation: 0, state: 1, level: 40, units: [] },
        { type: 'platform', x: 30, y: 10, width: 9, height: 9, rotation: 0, state: 0, level: 1, units: [] },
    ] };
    const { page, ctx, errors } = await openSheet(seed);
    await page.evaluate(() => openPopup(baseState.buildings[0]));
    const capTxt = await page.textContent('#popupGarrison');
    check('Watchtower 40 capacity is 1,113 weight', capTxt.includes('1,113'), capTxt);
    const pickerRows = () => page.evaluate(() => {
        const c = document.getElementById('champPickerContainer');
        return { shown: getComputedStyle(c).display !== 'none', rows: Array.from(c.querySelectorAll('.armyUnitPickerLabel')).map(e => e.textContent) };
    });
    await page.click('#popupUnitBtn');
    const tRows = await pickerRows();
    check('troop button opens the Army unit picker', tRows.shown, tRows);
    check('tower picker: infantry + ranged only (no cavalry, siege or titans)',
        JSON.stringify(tRows.rows) === JSON.stringify(['Empty', 'Swordsmen', 'Axemen', 'Archers', 'Crossbowmen']), tRows.rows);
    await page.click('#champPickerContainer .armyUnitPickerTile[aria-label="Elite Swordsmen"]');
    const filled = await page.evaluate(() => ({ u: baseState.buildings[0].units[0], label: document.getElementById('popupUnitName').textContent }));
    check('picking a troop fills the tower to 1,113', filled.u && filled.u.name === 'Elite Swordsmen' && filled.u.count === 1113 && filled.label === 'Elite Swordsmen', filled);
    await page.fill('#popupCount', '10');
    await page.click('#popupFillBtn');
    const refill = await page.evaluate(() => baseState.buildings[0].units[0].count);
    check('Fill tops the count back up to 1,113', refill === 1113, refill);
    await page.fill('#popupCount', '1200');
    const over = await page.evaluate(() => ({ note: document.getElementById('popupGarrisonNote').textContent, issues: bdIssues() }));
    check('over capacity is flagged in the popup and the summary', over.note.includes('Over capacity by 87') && over.issues.some(t => t.includes('capacity is 1,113')), over);
    await page.click('#popupRotateBtn'); // state 1 -> 2
    for (let i = 0; i < 6; i++) await page.click('#popupRotateBtn'); // -> 8 (no door)
    const doorless = await page.evaluate(() => ({ state: baseState.buildings[0].state, warn: getComputedStyle(document.getElementById('popupGarrisonWarning')).display }));
    check('doorless tower shows the no-troops warning', doorless.state === 8 && doorless.warn !== 'none', doorless);
    await page.click('#popupClose');

    await page.evaluate(() => openPopup(baseState.buildings[1]));
    await page.click('#popupUnitBtn');
    const pRows = await pickerRows();
    check('platform picker adds cavalry, still no siege or titans',
        JSON.stringify(pRows.rows) === JSON.stringify(['Empty', 'Cavalry', 'Swordsmen', 'Axemen', 'Archers', 'Crossbowmen']), pRows.rows);
    await page.click('#champPickerContainer .armyUnitPickerTile[aria-label="Elite Cavalry"]');
    const cav = await page.evaluate(() => baseState.buildings[1].units[0]);
    check('Platform 1 holds 62 cavalry (186 weight / 3)', cav && cav.count === 62, cav);
    const lvlMax = await page.getAttribute('#popupLevel', 'max');
    check('platform level max is 40', lvlMax === '40', lvlMax);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
}

// ---- 3. Old save -----------------------------------------------------------
console.log('Old save');
{
    const seed = { keepLevel: 40, wallOverrides: {}, view: { scale: 0.3 }, buildings: [
        { type: 'range', x: 20, y: 20, width: 10, height: 15, rotation: 0, state: 0, level: 1, units: [] },
        { type: 'tower', x: 180, y: 40, width: 4, height: 4, rotation: 0, state: 0, level: 20, units: [{ name: 'Archers', count: 50 }] },
    ] };
    const { page, ctx, errors } = await openSheet(seed);
    const st = await page.evaluate(() => ({ range: baseState.buildings[0], tower: baseState.buildings[1], cols: WORLD_COLS, issues: bdIssues(), scale }));
    check('old 10x15 Range becomes 10x14', st.range.width === 10 && st.range.height === 14, st.range);
    check('old troop name maps to Trained Archers', st.tower.units[0].name === 'Trained Archers', st.tower.units);
    check('area grows to keep the off-city tower', st.cols >= 184, st.cols);
    check('off-city building is flagged', st.issues.some(t => t.includes('outside the 125x125 city')), st.issues);
    check('saved zoom is kept', Math.abs(st.scale - 0.3) < 1e-9, st.scale);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
}

// ---- 4. Walls --------------------------------------------------------------
console.log('Walls');
{
    const seed = { keepLevel: 40, wallOverrides: {}, buildings: [
        { type: 'tower', x: 10, y: 10, width: 4, height: 4, rotation: 0, state: 8, level: 1, units: [] },
        { type: 'tower', x: 30, y: 10, width: 4, height: 4, rotation: 0, state: 8, level: 1, units: [] },
    ] };
    const { page, ctx, errors } = await openSheet(seed);
    const walls = await page.evaluate(() => cachedWallBuildings.length);
    check('two aligned towers get a wall', walls === 1, walls);
    await page.evaluate(() => { scale = 1; resizeCanvas(); });
    await tapCell(page, 20, 11);
    const pop = await page.evaluate(() => ({ title: document.getElementById('popupTitle').textContent, gate: getComputedStyle(document.getElementById('bdPopGateRow')).display }));
    check('tapping the wall opens the wall popup', pop.title === 'Wall' && pop.gate !== 'none', pop);
    await page.click('#popupToggleGate');
    const after = await page.evaluate(() => ({ title: document.getElementById('popupTitle').textContent, state: cachedWallBuildings[0].state, ov: Object.values(baseState.wallOverrides) }));
    check('toggle makes it a gate and saves it', after.title === 'Gate' && after.ov.includes(1), after);
    // Wall range: straight walls reach the game's wallLength (35-cell gap),
    // diagonal walls a 42-cell gap per axis.
    const reach = await page.evaluate(() => {
        const t = (x, y) => ({ type: 'tower', x, y, width: 4, height: 4, rotation: 0, state: 8, level: 1, units: [] });
        const walls = (a, b) => { baseState.buildings = [a, b]; wallCacheValid = false; updateWallCache(); return cachedWallBuildings.length; };
        return {
            straight35: walls(t(10, 60), t(49, 60)), straight36: walls(t(10, 60), t(50, 60)),
            diag42: walls(t(10, 10), t(56, 56)), diag43: walls(t(10, 10), t(57, 57)),
        };
    });
    check('straight wall spans a 35-cell gap but not 36', reach.straight35 === 1 && reach.straight36 === 0, reach);
    check('diagonal wall spans a 42-cell gap but not 43', reach.diag42 === 1 && reach.diag43 === 0, reach);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
}

// ---- 5. Drag to move -------------------------------------------------------
console.log('Drag');
{
    const seed = { keepLevel: 40, wallOverrides: {}, buildings: [
        { type: 'platform', x: 10, y: 10, width: 9, height: 9, rotation: 0, state: 0, level: 1, units: [] },
        { type: 'housing', x: 40, y: 10, width: 9, height: 9, rotation: 0, state: 0, level: 1, units: [] },
    ] };
    const { page, ctx, errors } = await openSheet(seed, { width: 412, height: 900 });
    await page.evaluate(() => { scale = 0.5; resizeCanvas(); });
    const at = (gx, gy) => page.evaluate(([gx, gy]) => {
        const box = document.getElementById('canvasContainer'); box.scrollLeft = 0; box.scrollTop = 0;
        const r = canvas.getBoundingClientRect(); const s = scale * logicalGridSize;
        return { x: r.left + gx * s, y: r.top + gy * s };
    }, [gx, gy]);
    // mouse: press on the platform, drag 6 cells right and 3 down
    let p0 = await at(12.5, 12.5), p1 = await at(18.5, 15.5);
    await page.mouse.move(p0.x, p0.y); await page.mouse.down();
    await page.mouse.move(p1.x, p1.y, { steps: 6 }); await page.mouse.up();
    let st = await page.evaluate(() => ({ b: baseState.buildings[0], popup: document.getElementById('buildingPopup').style.display }));
    check('mouse drag moves the platform 6 right, 3 down', st.b.x === 16 && st.b.y === 13, st.b);
    check('a drag does not open the editor', st.popup === 'none', st.popup);
    // drop onto the housing -> snaps back
    p0 = await at(18.5, 15.5); p1 = await at(42.5, 12.5);
    await page.mouse.move(p0.x, p0.y); await page.mouse.down();
    await page.mouse.move(p1.x, p1.y, { steps: 8 }); await page.mouse.up();
    st = await page.evaluate(() => baseState.buildings[0]);
    check('dropping on another building puts it back', st.x === 16 && st.y === 13, st);
    // touch: long-press the housing, then drag it down 5 cells
    const touch = await page.evaluate(async () => {
        const r = canvas.getBoundingClientRect(), s = scale * logicalGridSize;
        const pt = (gx, gy) => ({ clientX: r.left + gx * s, clientY: r.top + gy * s });
        const fire = (type, p) => {
            const t = new Touch(Object.assign({ identifier: 1, target: canvas }, p));
            canvas.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true }));
        };
        const wait = ms => new Promise(r => setTimeout(r, ms));
        fire('touchstart', pt(44, 14));
        await wait(150);
        fire('touchmove', pt(44, 16)); // too early: this is a scroll, not a drag
        fire('touchend', pt(44, 16));
        const early = { x: baseState.buildings[1].x, y: baseState.buildings[1].y };
        fire('touchstart', pt(44, 14));
        await wait(500);
        fire('touchmove', pt(44, 17)); fire('touchmove', pt(44, 19));
        fire('touchend', pt(44, 19));
        return { early, after: { x: baseState.buildings[1].x, y: baseState.buildings[1].y } };
    });
    check('a quick swipe on a building does not move it', touch.early.x === 40 && touch.early.y === 10, touch);
    check('long-press then drag moves it 5 down', touch.after.x === 40 && touch.after.y === 15, touch);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('baseDesignState:auto')).buildings[1].y);
    check('the move is autosaved', saved === 15, saved);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
}

await browser.close();
server.close();
console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
