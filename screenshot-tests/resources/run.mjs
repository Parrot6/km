// My Resources screenshot-import tests.
//
//   RB_DEPS=/tmp/kmdeps/node_modules node screenshot-tests/resources/run.mjs
//
// (Dependencies: see lib.mjs.) Drives the real app in headless Chromium
// with real OpenCV + Tesseract:
// - Phase A: the player's fixture (Mined Resources + the top of Noble
//   Trait Resources, 1080x2340) against expected.json, every tile:
//   which resource, the count, and the approximate flag.
// - Phase B: the fixture rescaled (0.75x, 1.25x, and 0.667x = a 720px-wide phone) and JPEG-
//   recompressed: every resource must still be identified correctly
//   (counts at >= 95%).
// - Phase C: no art at all (empty atlas, no learned tiles): the Mined
//   section must still be read by position under its header, and the
//   six look-alike Mysterious Ores never by art.
// - Phase D: the sheet: import through the file input, review, save,
//   stock grid shows the saved values, Trading Post mirror, learned
//   tile pictures, hand edit.
// Results are PASS / FAIL / NOT RUN (environment could not run it).
import fs from 'node:fs';
import path from 'node:path';
import { HERE, serve, openApp } from './lib.mjs';

const EXPECTED = JSON.parse(fs.readFileSync(path.join(HERE, 'expected.json'), 'utf8'));
const FIXTURE_URL = '/screenshot-tests/resources/' + EXPECTED.fixture;
let pass = 0, fail = 0, notRun = 0;
const check = (name, ok, detail) => {
    if (ok) { pass++; console.log('  PASS', name); }
    else { fail++; console.log('  FAIL', name, detail ? '— ' + detail : ''); }
};

const server = await serve(8952);
let browser, page;
try {
    ({ browser, page } = await openApp(8952, '#tools/myResources'));
} catch (e) {
    console.log('  NOT RUN all — ' + String(e.message || e).slice(0, 200));
    server.close();
    process.exit(2);
}

// Parse a (possibly transformed) copy of the fixture in the page.
async function parse(scale, quality, opts, url) {
    return page.evaluate(async ({ url, scale, quality, opts }) => {
        if (opts && opts.noArt) {
            window._savedAtlas = window.ResourceAtlas;
            window.ResourceAtlas = { image: 'none.png', size: 48, cols: 16, ids: [] };
            localStorage.removeItem('MyResourcesIcons');
        }
        _resourceRefsPromise = null;
        await resourceWaitForCv();
        const refs = await resourceReferences();
        let img = await resourceLoadImage(url);
        if (scale !== 1 || quality < 1) {
            const c = resourceCanvas(Math.round(img.naturalWidth * scale), Math.round(img.naturalHeight * scale));
            const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
            g.drawImage(img, 0, 0, c.width, c.height);
            img = await resourceLoadImage(c.toDataURL('image/jpeg', quality));
        }
        const r = await resourceParseScreenshot(img, refs);
        if (opts && opts.noArt) { window.ResourceAtlas = window._savedAtlas; _resourceRefsPromise = null; }
        await armyOcrTerminate();
        return { entries: r.entries.map(e => ({ key: e.key, qty: e.qty, approx: e.approx, how: e.how })), unread: r.unread.map(u => ({ section: u.section, reason: u.reason, key: u.key || null })), grid: r.grid };
    }, { url: url || FIXTURE_URL, scale, quality, opts });
}

function score(label, r, needCounts) {
    const exp = EXPECTED.entries;
    const got = {}; r.entries.forEach(e => { got[e.key] = e; });
    const missing = Object.keys(exp).filter(k => !got[k]);
    const extra = r.entries.filter(e => !exp[e.key]).map(e => e.key);
    check(label + ': every resource identified (' + (Object.keys(exp).length - missing.length) + '/' + Object.keys(exp).length + ')',
        !missing.length, 'missing ' + missing.join(', '));
    check(label + ': no wrong resources', !extra.length, extra.join(', '));
    let ok = 0; const bad = [];
    Object.keys(exp).forEach(k => {
        if (got[k] && got[k].qty === exp[k].qty && got[k].approx === exp[k].approx) ok++;
        else if (got[k]) bad.push(k + ' ' + exp[k].shown + ' read ' + got[k].qty + (got[k].approx ? '~' : ''));
    });
    const n = Object.keys(exp).length;
    check(label + ': counts ' + ok + '/' + n + (needCounts < 1 ? ' (need ' + Math.ceil(needCounts * n) + ')' : ''),
        ok >= Math.ceil(needCounts * n), bad.join('; '));
    return got;
}

// ---- Phase A ----
console.log('Phase A — fixture');
try {
    const r = await parse(1, 1);
    console.log('  grid: ' + JSON.stringify(r.grid));
    check('A: section headers read', r.grid.headers.join('|') === 'Mined Resources|Noble Trait Resources', r.grid.headers.join('|'));
    score('A', r, 1);
    check('A: the 2 Materials tiles above the header are read as champion shards', r.unread.length === EXPECTED.unread,
        JSON.stringify(r.unread));
} catch (e) { notRun++; console.log('  NOT RUN A — ' + String(e.message || e).slice(0, 200)); }

// ---- Phase B ----
console.log('Phase B — rescaled / recompressed');
for (const [s, q] of [[0.75, 0.6], [1.25, 0.7], [0.667, 0.8]]) {
    try { score('B ' + s + 'x q' + q, await parse(s, q), 0.95); }
    catch (e) { notRun++; console.log('  NOT RUN B ' + s + ' — ' + String(e.message || e).slice(0, 200)); }
}

// ---- Phase C ----
console.log('Phase C — no art, position only');
try {
    const r = await parse(1, 1, { noArt: true });
    const got = {}; r.entries.forEach(e => { got[e.key] = e; });
    const mined = Object.keys(EXPECTED.entries).filter(k => !/Token|Tome|Noble Mark|Champion Shards/.test(k));
    const missing = mined.filter(k => !got[k]);
    check('C: all 46 Mined Resources read by position', !missing.length, 'missing ' + missing.join(', '));
    const wrongQty = mined.filter(k => got[k] && got[k].qty !== EXPECTED.entries[k].qty);
    check('C: Mined counts', !wrongQty.length, wrongQty.join(', '));
    check('C: Mysterious Ores identified by position, never art',
        r.entries.filter(e => /Mysterious/.test(e.key)).every(e => e.how === 'position'));
} catch (e) { notRun++; console.log('  NOT RUN C — ' + String(e.message || e).slice(0, 200)); }

// ---- Phase D ----
console.log('Phase D — sheet flow');
try {
    await page.evaluate(() => {
        localStorage.removeItem('MyResources'); localStorage.removeItem('MyResourcesIcons'); localStorage.removeItem('Resources');
        initializeMyResources();
    });
    const buf = fs.readFileSync(path.join(HERE, EXPECTED.fixture));
    await page.setInputFiles('#resourceImportInput', { name: 'shot.jpg', mimeType: 'image/jpeg', buffer: buf });
    await page.waitForFunction(() => /^Read |failed/.test(document.getElementById('resourceImportStatus').textContent), null, { timeout: 300000 });
    const status = await page.textContent('#resourceImportStatus');
    check('D: import status', /^Read 56 resources\. /.test(status), status);
    const reviewCells = await page.$$eval('#resourceReviewContainer [data-review-key]', els => els.length);
    check('D: review lists every read resource', reviewCells === 56, String(reviewCells));
    // Hand-fix one value in review, then save.
    await page.fill('#resourceReviewContainer [data-review-key="Rare Ruby"]', '202');
    check('D: counts shown in the game\'s short form', await page.inputValue('#resourceReviewContainer [data-review-key="Uncommon Ruby"]') === '1.49m');
    await page.click('#resourceReviewContainer .resSaveBtn');
    const after = await page.evaluate(() => ({
        store: JSON.parse(localStorage.MyResources || '{}'),
        icons: Object.keys(JSON.parse(localStorage.MyResourcesIcons || '{}')).length,
        flat: JSON.parse(localStorage.Resources || '{}'),
        stockInputs: document.querySelectorAll('#resourceStockContainer [data-stock-key]').length,
        panels: Array.from(document.querySelectorAll('#resourceStockContainer .resPanelTitle')).map(x => x.textContent),
        uncommonRuby: (document.querySelector('#resourceStockContainer [data-stock-key="Uncommon Ruby"]') || {}).value,
        uncommonRubyTitle: (document.querySelector('#resourceStockContainer [data-stock-key="Uncommon Ruby"]') || {}).parentNode.title,
    }));
    check('D: saved 56 resources', Object.keys(after.store).length === 56, String(Object.keys(after.store).length));
    check('D: review edit saved, exact', after.store['Rare Ruby'] && after.store['Rare Ruby'].qty === 202 && !after.store['Rare Ruby'].approx);
    check('D: approximate flag kept', after.store['Uncommon Ruby'] && after.store['Uncommon Ruby'].approx === true && after.store['Uncommon Ruby'].qty === 1490000);
    check('D: Trading Post mirror', after.flat['Common Ruby'] === 34300, String(after.flat['Common Ruby']));
    check('D: learned tile pictures', after.icons === 56, String(after.icons));
    check('D: stock grid shows saved value', after.uncommonRuby === '1.49m' && /about 1,490,000/.test(after.uncommonRubyTitle), after.uncommonRuby + ' / ' + after.uncommonRubyTitle);
    check('D: stock panels in game order', after.panels.indexOf('Mined Resources') > after.panels.indexOf('Materials') &&
        after.panels.indexOf('Noble Trait Resources') > after.panels.indexOf('Mined Resources'), after.panels.join(', '));
    // Hand edit + clear in the stock grid.
    const edit = await page.evaluate(() => {
        const inp = document.querySelector('#resourceStockContainer [data-stock-key="Stone"]');
        const change = () => { const ev = document.createEvent('HTMLEvents'); ev.initEvent('change', true, false); return ev; };
        inp.value = '12.5k'; inp.dispatchEvent(change());
        const s1 = JSON.parse(localStorage.MyResources).Stone;
        const inp2 = document.querySelector('#resourceStockContainer [data-stock-key="Stone"]');
        inp2.value = ''; inp2.dispatchEvent(change());
        return { s1, s2: JSON.parse(localStorage.MyResources).Stone };
    });
    check('D: hand edit ("12.5k") saves, clearing removes', edit.s1 && edit.s1.qty === 12500 && edit.s1.approx && edit.s2 === undefined, JSON.stringify(edit));
    const stockHtml = await page.evaluate(() => resourceStockHtml('Common Ruby', 50000));
    check('D: calculators see the stock (have/short)', /short 15,700/.test(stockHtml), stockHtml);
    check('D: research id resolves to a stock key', await page.evaluate(() => resourceStockKeyForResearch('mat.mineral.b.1')) === 'Common Sulphur');
    if (process.env.SHOT) {
        await page.evaluate(() => { document.querySelectorAll('ul.menu, .menuButton, #menuButton').forEach(e => e.style.display = 'none'); });
        const el = await page.$('#myResources');
        await el.screenshot({ path: process.env.SHOT });
        console.log('  screenshot: ' + process.env.SHOT);
    }
} catch (e) { notRun++; console.log('  NOT RUN D — ' + String(e.message || e).slice(0, 200)); }

// ---- Phase E ----
console.log('Phase E — Noble Trait, Quest and Crafting sections');
try {
    const r = await parse(1, 1, null, '/screenshot-tests/resources/fixtures/resources-traits-crafting.jpg');
    console.log('  grid: ' + JSON.stringify(r.grid));
    check('E: section headers read', ['Noble Trait Resources', 'Temporary Resources', 'Quest Crafting Materials', 'Crafting Materials']
        .every(h => r.grid.headers.indexOf(h) >= 0), r.grid.headers.join('|'));
    const want = {
        'Noble Trait Resources': [476,0,30,0,0,0,1,0,2,1,0,0,3,3,2,2,1,3,3,0,1,0,1,0,0,0,0,6,3,0],
        'Quest Crafting Materials': [0,0,0,13,1,0],
        'Crafting Materials': [0,0,662],
    };
    const keys = await page.evaluate(names => names.map(n => resourceSection(n).items.map(i => i.key)), Object.keys(want));
    const got = {}; r.entries.forEach(e => { got[e.key] = e; });
    Object.keys(want).forEach((sec, si) => {
        const bad = [];
        want[sec].forEach((q, i) => { const k = keys[si][i]; if (!got[k] || got[k].qty !== q) bad.push(k + ' want ' + q + ' got ' + (got[k] ? got[k].qty : 'none')); });
        check('E: ' + sec + ' all ' + want[sec].length + ' read with counts', !bad.length, bad.join('; '));
    });
} catch (e) { notRun++; console.log('  NOT RUN E — ' + String(e.message || e).slice(0, 200)); }

// ---- Phase F ----
console.log('Phase F — naming an unrecognised tile');
try {
    await page.evaluate(() => { localStorage.removeItem('MyResources'); localStorage.removeItem('MyResourcesIcons'); initializeMyResources(); });
    const buf = fs.readFileSync(path.join(HERE, 'fixtures/resources-currencies.jpg'));
    await page.setInputFiles('#resourceImportInput', { name: 'cur.jpg', mimeType: 'image/jpeg', buffer: buf });
    await page.waitForFunction(() => /^Read |failed/.test(document.getElementById('resourceImportStatus').textContent), null, { timeout: 300000 });
    const status = await page.textContent('#resourceImportStatus');
    console.log('  ' + status);
    const sels = await page.$$eval('#resourceReviewContainer select[data-unread-key]', els => els.map(e => ({ idx: e.getAttribute('data-unread-key'), opts: e.options.length })));
    check('F: unread tiles offer a name picker', sels.length > 0 && sels.every(x => x.opts > 1), JSON.stringify(sels.slice(0, 3)));
    const picked = await page.evaluate(idx => {
        const sel = document.querySelector('select[data-unread-key="' + idx + '"]');
        sel.selectedIndex = 1; const key = sel.value;
        const q = document.querySelector('[data-unread-qty="' + idx + '"]'); q.value = '77';
        resourceSaveReview();
        return { key, store: JSON.parse(localStorage.MyResources || '{}')[key], icons: Object.keys(JSON.parse(localStorage.MyResourcesIcons || '{}')) };
    }, sels[0].idx);
    check('F: named tile saved with its count', picked.store && picked.store.qty === 77, JSON.stringify(picked.store));
    check('F: named tile remembered for next time', picked.icons.indexOf(picked.key) >= 0, picked.key);
} catch (e) { notRun++; console.log('  NOT RUN F — ' + String(e.message || e).slice(0, 200)); }

await browser.close();
server.close();
console.log(`\n${pass} PASS · ${fail} FAIL · ${notRun} NOT RUN`);
process.exit(fail ? 1 : (pass ? 0 : 2));
