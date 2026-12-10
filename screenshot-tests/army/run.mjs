// Army templates + list-import test suite (Phase 1).
//
// Drives the REAL app in headless Chromium against the repo served
// locally: parses Matthew's supplied armies-list screenshot with the
// real importer (OpenCV + real Tesseract, CDN assets fulfilled from the
// local cache because the VM's Chromium cannot reach CDNs), compares
// against expected.json, benchmarks the two numeral readers (D10), then
// exercises the draft -> review -> save flow, template CRUD/limits,
// champion uniqueness, the count-text parser (k/m suffix regression)
// and the existing-layout card rendering through the app's own
// functions.
//
// Run: NODE_PATH=<km screenshot-tests node_modules> node screenshot-tests/army/run.mjs
//
// Results are THREE-STATE (Matthew, 2026-12-03): PASS (executed and
// correct), FAIL (executed and wrong — a genuine assertion mismatch),
// NOT RUN (the check could not execute in this environment: browser /
// OpenCV / Tesseract init died, the OCR pipeline probe failed, or a
// phase's page work threw or timed out). An environment death is never
// reported as a FAIL. Exit codes: 1 = at least one genuine FAIL;
// 0 = no FAIL (PASS, possibly with NOT RUN); 2 = INCOMPLETE (nothing
// executed at all).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const CACHE = path.join(HERE, '.cache');
const LIBCACHE = '/home/hatch/workspace/km-public/screenshot-tests/.cache';
let EXPECTED = null, setupError = null;
try { EXPECTED = JSON.parse(fs.readFileSync(path.join(HERE, 'expected.json'), 'utf8')); }
catch (e) { setupError = e; }
const FIXTURE = EXPECTED ? path.join(HERE, 'fixtures', EXPECTED.fixture) : '';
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

// ---- Three-state result accounting ----
const results = [];
let failures = 0, passes = 0, notRuns = 0;
function check(name, ok, detail) {
    if (ok) { passes++; results.push({ name, status: 'PASS' }); console.log('  PASS', name); }
    else { failures++; results.push({ name, status: 'FAIL' }); console.log('  FAIL', name, detail ? '— ' + detail : ''); }
}
function notRun(name, reason) {
    notRuns++; results.push({ name, status: 'NOT RUN', reason });
    console.log('  NOT RUN', name, '— ' + reason);
}
const envReason = e => {
    const msg = String((e && e.message) || e);
    return (/timeout/i.test(msg) ? 'timed out — ' : '') + msg.slice(0, 160);
};
// A phase whose page work throws (renderer died, evaluate timed out,
// fixture unreadable) is NOT RUN, never a FAIL; checks it already
// recorded stand. OCR-dependent phases are gated on the pipeline
// probe below: if the pipeline itself is dead, their parses would
// return empty garbage that reads as assertion failures, so they are
// NOT RUN as a block instead. Pure-logic phases (C/D/E) still run.
let pipelineOk = false, pipelineReason = 'probe not run';
async function phase(label, ocrDependent, fn) {
    if (setupError) { notRun(label, 'suite setup failed: ' + envReason(setupError)); return; }
    if (ocrDependent && !pipelineOk) { notRun(label, 'OCR/OpenCV pipeline unavailable: ' + pipelineReason); return; }
    try { await fn(); }
    catch (e) { notRun(label + ' (aborted mid-phase)', envReason(e)); }
}
const normName = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
let numeralBench = { template: { ok: 0, n: 0 }, ocr: { ok: 0, n: 0 } };

let browser = null, page = null;
try {
    browser = await chromium.launch({
        executablePath: '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
        args: ['--no-sandbox']
    });
    page = await browser.newPage({ viewport: { width: 420, height: 900 } });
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

    // Pipeline probe: prove OpenCV can work a Mat and the app's own
    // OCR path (armyOcr, real Tesseract worker from the cache) can
    // actually read, BEFORE any parse result is trusted. Under memory
    // strangling the globals load but the workers die, and parses then
    // return empty panels that look exactly like importer regressions.
    const probe = await Promise.race([
        page.evaluate(async () => {
            const out = { cv: false, ocr: false, detail: '' };
            try { const m = new cv.Mat(4, 4, cv.CV_8UC1); m.delete(); out.cv = true; }
            catch (e) { out.detail = 'OpenCV unusable: ' + String(e).slice(0, 100); return out; }
            try {
                const c = document.createElement('canvas'); c.width = 220; c.height = 64;
                const g = c.getContext('2d');
                g.fillStyle = '#ffffff'; g.fillRect(0, 0, 220, 64);
                g.fillStyle = '#000000'; g.font = 'bold 42px sans-serif'; g.fillText('12345', 24, 47);
                const text = await armyOcr(c, '0123456789', 7);
                out.ocr = /123/.test(String(text || ''));
                if (!out.ocr) out.detail = 'OCR probe read ' + JSON.stringify(String(text || '').slice(0, 40));
            } catch (e) { out.detail = 'OCR probe threw: ' + String(e).slice(0, 100); }
            return out;
        }),
        new Promise(res => setTimeout(() => res({ cv: false, ocr: false, detail: 'pipeline probe timed out (90s)' }), 90000))
    ]);
    pipelineOk = !!(probe.cv && probe.ocr);
    pipelineReason = probe.detail || 'probe failed';
    console.log(pipelineOk ? 'Pipeline probe: OpenCV + OCR alive' : 'Pipeline probe: NOT AVAILABLE — ' + pipelineReason);
} catch (e) {
    if (!setupError) setupError = e;
}

// ---------------- Phase A: parse the fixture ----------------
await phase('Phase A: fixture parse', true, async () => {
console.log('Phase A: fixture parse');
const parseResult = await page.evaluate(async (fixtureUrl) => {
    const img = new Image();
    await new Promise(res => { img.onload = res; img.onerror = res; img.src = fixtureUrl; });
    const result = await window.ArmyImport.parseImage(img);
    return JSON.parse(JSON.stringify(result, (k, v) => (k === 'crops' || k === 'sourceCanvas') ? undefined : v));
}, '/screenshot-tests/army/fixtures/' + EXPECTED.fixture);

check('suggested template name', normName(parseResult.suggestedName) === normName(EXPECTED.suggestedName), JSON.stringify(parseResult.suggestedName));
check('complete panels parsed', parseResult.panels.length === EXPECTED.armies.length, 'got ' + parseResult.panels.length);
check('partial panel skipped', parseResult.skippedPanels === 1, 'skipped=' + parseResult.skippedPanels);

let fieldTotal = 0, fieldOk = 0;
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
});

// ---------------- Phase A2: transformed variants ----------------
// The class matcher must survive the differences between the supplied
// fixture and a real phone screenshot: rescaling and JPEG
// recompression. Every variant must still classify (and tier) all 21
// troops of the 3 complete armies correctly.
await phase('Phase A2: transformed variants', true, async () => {
console.log('Phase A2: transformed variants');
const VARIANTS = ['armies-list-icefire-scale075.jpg', 'armies-list-icefire-scale133.jpg', 'armies-list-icefire-jpeg55.jpg', 'armies-list-icefire-scale133-jpeg70.jpg'];
for (const variant of VARIANTS) {
    const vr = await page.evaluate(async (fixtureUrl) => {
        const img = new Image();
        await new Promise(res => { img.onload = res; img.onerror = res; img.src = fixtureUrl; });
        const result = await window.ArmyImport.parseImage(img);
        return result.panels.map(p => p.troops.map(t => ({ unitClass: t.unitClass, tier: t.tier })));
    }, '/screenshot-tests/army/fixtures/' + variant);
    let vOk = 0, vTotal = 0;
    EXPECTED.armies.forEach((expArmy, ai) => {
        expArmy.troops.forEach((exp, ti) => {
            vTotal++;
            const g = (vr[ai] || [])[ti] || {};
            if (g.unitClass === exp.unitClass && g.tier === exp.tier) vOk++;
            else console.log(`    variant miss ${variant} army${ai} troop${ti}: got ${JSON.stringify(g)} want ${exp.unitClass}@${exp.tier}`);
        });
    });
    check(`variant ${variant}: all troops classified + tiered`, vOk === vTotal, `${vOk}/${vTotal}`);
}
});

// ---------------- Phase A3: second phone fixture ----------------
// Matthew's second real list screenshot (2026-12-01): Deena (7),
// Lorie (SIX troops at a wider pitch), Disappointment (7, with
// Swordsmen heater-shields), Paz cut off. Full-field comparison.
await phase('Phase A3: fixture 2 parse', true, async () => {
console.log('Phase A3: fixture 2 parse');
const EXPECTED2 = JSON.parse(fs.readFileSync(path.join(HERE, 'expected2.json'), 'utf8'));
const parse2 = await page.evaluate(async (fixtureUrl) => {
    const img = new Image();
    await new Promise(res => { img.onload = res; img.onerror = res; img.src = fixtureUrl; });
    const result = await window.ArmyImport.parseImage(img);
    return JSON.parse(JSON.stringify(result, (k, v) => (k === 'crops' || k === 'sourceCanvas') ? undefined : v));
}, '/screenshot-tests/army/fixtures/' + EXPECTED2.fixture);
check('fixture2 complete panels parsed', parse2.panels.length === EXPECTED2.armies.length, 'got ' + parse2.panels.length);
check('fixture2 partial panel skipped', parse2.skippedPanels === 1, 'skipped=' + parse2.skippedPanels);
let f2Total = 0, f2Ok = 0, f2ClassTotal = 0, f2ClassOk = 0;
EXPECTED2.armies.forEach((expArmy, ai) => {
    const got = parse2.panels[ai] || { troops: [] };
    // Army 0's title ("Deena's Army") is a documented Tesseract
    // limitation: the identical-style titles of armies 1/2 read fine,
    // but this one returns blank at every scale, PSM and prep tried
    // (probed exhaustively 2026-12-01). The import falls back to
    // "Unnamed Army", which the user renames on the card.
    if (ai === 0) check(`fixture2 army ${ai} name`, normName(got.name) === normName(expArmy.name) || got.name === '', JSON.stringify(got.name));
    else check(`fixture2 army ${ai} name`, normName(got.name) === normName(expArmy.name), JSON.stringify(got.name));
    check(`fixture2 army ${ai} power`, (got.power || '') === expArmy.power, JSON.stringify(got.power));
    check(`fixture2 army ${ai} total troops cross-check read`, got.totalTroopsRead === expArmy.totalTroops, JSON.stringify(got.totalTroopsRead));
    check(`fixture2 army ${ai} troop count`, got.troops.length === expArmy.troops.length, 'got ' + got.troops.length);
    expArmy.troops.forEach((exp, ti) => {
        const g = got.troops[ti] || {};
        for (const f of ['unitClass', 'tier', 'count', 'countApprox', 'weaponElement', 'armorElement']) {
            f2Total++;
            if (g[f] === exp[f]) f2Ok++;
            else console.log(`    fixture2 field miss army${ai} troop${ti} ${f}: got ${JSON.stringify(g[f])} want ${JSON.stringify(exp[f])}`);
            if (f === 'unitClass') { f2ClassTotal++; if (g[f] === exp[f]) f2ClassOk++; }
        }
    });
});
console.log(`  fixture2 fields: ${f2Ok}/${f2Total} correct, classes ${f2ClassOk}/${f2ClassTotal}`);
check('fixture2 class accuracy 100%', f2ClassTotal > 0 && f2ClassOk === f2ClassTotal, `${f2ClassOk}/${f2ClassTotal}`);
check('fixture2 field accuracy >= 95%', f2Total > 0 && f2Ok / f2Total >= 0.95, `${f2Ok}/${f2Total}`);
});

// ---------------- Phase A4: fixture 3 tile close-up ----------------
// Matthew's close-up row of 7 tiles (2026-12-01): no panel/banner, so
// this drives the same tag-anchored per-tile readers the panel parser
// uses. It pins the shield-form element samples (Ice/Lightning/Fire
// shields as armor), the new glyph template extractions, and two
// visual-read corrections recorded in expected3.json (tile 7 is
// Crossbowmen, not Archers; tile 5's lone strip icon is a Fire shield).
await phase('Phase A4: fixture 3 tile close-up', true, async () => {
console.log('Phase A4: fixture 3 tile close-up');
const EXPECTED3 = JSON.parse(fs.readFileSync(path.join(HERE, 'expected3.json'), 'utf8'));
const parse3 = await page.evaluate(async (fixtureUrl) => {
    const img = new Image();
    await new Promise(res => { img.onload = res; img.onerror = res; img.src = fixtureUrl; });
    const W = img.naturalWidth, H = img.naturalHeight;
    const u = W / 945;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const srcMat = cv.imread(canvas);
    const templates = await loadArmyImportTemplates();
    const tags = findArmyTags(srcMat, Math.round(33 - 140 * u), u, W, H);
    const troops = [];
    for (const tag of tags) {
        const s = tag.w / 55; // this crop's scale vs the full-list geometry
        const cx = tag.cx;
        const glyphZone = { x: Math.round(tag.x - 7 * s), y: Math.round(tag.y - 4 * s), w: Math.round(tag.w + 14 * s), h: Math.round(tag.h * 0.60) };
        const glyphCanvas = armyCropCanvas(canvas, glyphZone.x, glyphZone.y, glyphZone.w, glyphZone.h, 2);
        const glyphMat = armyMatFromCanvas(glyphCanvas);
        const gm = armyMatchGlyph(glyphMat, templates);
        glyphMat.delete();
        // Numeral crop mirrors the production framing exactly
        // (parseArmyListImage: 36u x 25u at tag centre, top at
        // tag.y + 0.60 * tag.h, dy search +/-8) with s in the role
        // of u. The pre-v1.170 tile path used a tighter 32s x 20s
        // crop at +44s, which is NOT the geometry that ships and
        // scored the templates ~0.1-0.3 lower.
        const numeralY = Math.round(tag.y + tag.h * 0.60);
        const variants = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map(dy => {
            const cnv = armyCropCanvas(canvas, cx - 18 * s, numeralY + dy * s, 36 * s, 25 * s, 3);
            return { canvas: cnv, mat: armyMatFromCanvas(cnv) };
        });
        const numeral = await armyReadNumeral(variants, templates);
        variants.forEach(v => v.mat.delete());
        const stripBox = { x: Math.round(cx - 34 * s), y: Math.round(tag.y - 36 * s), w: Math.round(68 * s), h: Math.round(34 * s) };
        const stripCanvas = armyCropCanvas(canvas, stripBox.x, stripBox.y, stripBox.w, stripBox.h, 2);
        const stripMat = armyMatFromCanvas(stripCanvas);
        const strip = armyClassifyStrip(stripMat, templates, s);
        stripMat.delete();
        const countBox = { x: Math.round(cx - 28 * s), y: Math.round(tag.y + tag.h + 15 * s), w: Math.round(56 * s), h: Math.round(24 * s) };
        const countCanvas = armyCropCanvas(canvas, countBox.x, countBox.y, countBox.w, countBox.h, 4);
        const rawText = await armyOcr(countCanvas, '0123456789.kKmM', 7);
        const prepText = await armyOcr(countCanvas, '0123456789.kKmM', 7, true);
        const parsed = armyPickCountParse(rawText, prepText);
        troops.push({
            unitClass: (gm.best.id && gm.best.score >= ARMY_GLYPH_THRESHOLD) ? gm.best.id : null,
            glyphScore: gm.best.score,
            tier: numeral.tier,
            numeralMethod: numeral.method,
            numeralScores: numeral.templateScores || null,
            count: parsed ? parsed.count : 0,
            countApprox: parsed ? parsed.countApprox : false,
            weaponElement: strip.weaponElement,
            armorElement: strip.armorElement,
            elementScores: strip.scores
        });
    }
    srcMat.delete();
    return { tagCount: tags.length, troops };
}, '/screenshot-tests/army/fixtures/' + EXPECTED3.fixture);
check('fixture3 finds all 7 tags', parse3.tagCount === EXPECTED3.troops.length, 'tags=' + parse3.tagCount);
let f3Total = 0, f3Ok = 0, f3ClassOk = 0;
EXPECTED3.troops.forEach((exp, ti) => {
    const g = parse3.troops[ti] || {};
    for (const f of ['unitClass', 'tier', 'count', 'countApprox', 'weaponElement', 'armorElement']) {
        f3Total++;
        if (g[f] === exp[f]) f3Ok++;
        else console.log(`    fixture3 field miss troop${ti} ${f}: got ${JSON.stringify(g[f])} want ${JSON.stringify(exp[f])} (glyph score ${g.glyphScore}, elements ${JSON.stringify(g.elementScores)})`);
        if (f === 'unitClass' && g[f] === exp[f]) f3ClassOk++;
    }
});
console.log(`  fixture3 fields: ${f3Ok}/${f3Total} correct, classes ${f3ClassOk}/${EXPECTED3.troops.length}`);
check('fixture3 class accuracy 100%', f3ClassOk === EXPECTED3.troops.length, `${f3ClassOk}/${EXPECTED3.troops.length}`);
check('fixture3 field accuracy 100%', f3Ok === f3Total, `${f3Ok}/${f3Total}`);
});

// ---------------- Phase A5: fixture 4 numeral row ----------------
// Matthew's row of 7 tiles carrying tiers I, II, III, IV, V, VI, VI
// at one consistent scale (2026-12-02), supplied to complete the
// numeral template set (I-VI extracted from these very tags) and to
// pin the II->I bug: tile 2 (Swordsmen II) must read tier 2 BY
// TEMPLATE, with the II template beating the I template on its crop
// by argmax; tile 1 (Cavalry I) is the mirror check. Same tile-level
// readers as Phase A4.
await phase('Phase A5: fixture 4 numeral row', true, async () => {
console.log('Phase A5: fixture 4 numeral row');
const EXPECTED4 = JSON.parse(fs.readFileSync(path.join(HERE, 'expected4.json'), 'utf8'));
const parse4 = await page.evaluate(async (fixtureUrl) => {
    const img = new Image();
    await new Promise(res => { img.onload = res; img.onerror = res; img.src = fixtureUrl; });
    const W = img.naturalWidth, H = img.naturalHeight;
    const u = W / 945;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const srcMat = cv.imread(canvas);
    const templates = await loadArmyImportTemplates();
    const tags = findArmyTags(srcMat, Math.round(33 - 140 * u), u, W, H);
    const troops = [];
    for (const tag of tags) {
        const s = tag.w / 55;
        const cx = tag.cx;
        const glyphZone = { x: Math.round(tag.x - 7 * s), y: Math.round(tag.y - 4 * s), w: Math.round(tag.w + 14 * s), h: Math.round(tag.h * 0.60) };
        const glyphCanvas = armyCropCanvas(canvas, glyphZone.x, glyphZone.y, glyphZone.w, glyphZone.h, 2);
        const glyphMat = armyMatFromCanvas(glyphCanvas);
        const gm = armyMatchGlyph(glyphMat, templates);
        glyphMat.delete();
        const numeralY = Math.round(tag.y + tag.h * 0.60);
        const variants = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map(dy => {
            const cnv = armyCropCanvas(canvas, cx - 18 * s, numeralY + dy * s, 36 * s, 25 * s, 3);
            return { canvas: cnv, mat: armyMatFromCanvas(cnv) };
        });
        const numeral = await armyReadNumeral(variants, templates);
        variants.forEach(v => v.mat.delete());
        const stripBox = { x: Math.round(cx - 34 * s), y: Math.round(tag.y - 36 * s), w: Math.round(68 * s), h: Math.round(34 * s) };
        const stripCanvas = armyCropCanvas(canvas, stripBox.x, stripBox.y, stripBox.w, stripBox.h, 2);
        const stripMat = armyMatFromCanvas(stripCanvas);
        const strip = armyClassifyStrip(stripMat, templates, s);
        stripMat.delete();
        const countBox = { x: Math.round(cx - 28 * s), y: Math.round(tag.y + tag.h + 15 * s), w: Math.round(56 * s), h: Math.round(24 * s) };
        const countCanvas = armyCropCanvas(canvas, countBox.x, countBox.y, countBox.w, countBox.h, 4);
        const rawText = await armyOcr(countCanvas, '0123456789.kKmM', 7);
        const prepText = await armyOcr(countCanvas, '0123456789.kKmM', 7, true);
        const parsed = armyPickCountParse(rawText, prepText);
        troops.push({
            unitClass: (gm.best.id && gm.best.score >= ARMY_GLYPH_THRESHOLD) ? gm.best.id : null,
            glyphScore: gm.best.score,
            tier: numeral.tier,
            numeralMethod: numeral.method,
            numeralScores: numeral.templateScores || null,
            count: parsed ? parsed.count : 0,
            countApprox: parsed ? parsed.countApprox : false,
            weaponElement: strip.weaponElement,
            armorElement: strip.armorElement,
            elementScores: strip.scores
        });
    }
    srcMat.delete();
    return { tagCount: tags.length, troops };
}, '/screenshot-tests/army/fixtures/' + EXPECTED4.fixture);
check('fixture4 finds all 7 tags', parse4.tagCount === EXPECTED4.troops.length, 'tags=' + parse4.tagCount);
let f4Total = 0, f4Ok = 0, f4ClassOk = 0;
EXPECTED4.troops.forEach((exp, ti) => {
    const g = parse4.troops[ti] || {};
    for (const f of ['unitClass', 'tier', 'count', 'countApprox', 'weaponElement', 'armorElement']) {
        f4Total++;
        if (g[f] === exp[f]) f4Ok++;
        else console.log(`    fixture4 field miss troop${ti} ${f}: got ${JSON.stringify(g[f])} want ${JSON.stringify(exp[f])} (glyph score ${g.glyphScore}, elements ${JSON.stringify(g.elementScores)})`);
        if (f === 'unitClass' && g[f] === exp[f]) f4ClassOk++;
    }
});
console.log(`  fixture4 fields: ${f4Ok}/${f4Total} correct, classes ${f4ClassOk}/${EXPECTED4.troops.length}`);
check('fixture4 class accuracy 100%', f4ClassOk === EXPECTED4.troops.length, `${f4ClassOk}/${EXPECTED4.troops.length}`);
check('fixture4 field accuracy 100%', f4Ok === f4Total, `${f4Ok}/${f4Total}`);
const f4t1 = parse4.troops[0] || {};
const f4t2 = parse4.troops[1] || {};
check('fixture4 tile 2 (II) reads by template, not OCR', f4t2.numeralMethod === 'template', JSON.stringify(f4t2.numeralMethod));
check('fixture4 tile 2: II template beats I template on the II crop', !!(f4t2.numeralScores && f4t2.numeralScores['2'] > f4t2.numeralScores['1']), JSON.stringify(f4t2.numeralScores));
check('fixture4 tile 1 (I) reads by template, not OCR', f4t1.numeralMethod === 'template', JSON.stringify(f4t1.numeralMethod));
check('fixture4 tile 1: I template beats II template on the I crop', !!(f4t1.numeralScores && f4t1.numeralScores['1'] > f4t1.numeralScores['2']), JSON.stringify(f4t1.numeralScores));
});

// ---------------- Phase A6: fixture 5 (list-scale tiers) ----------------
// Matthew's third real list screenshot (2026-12-02): Etta's Army
// carries tiers I–VI at LIST scale and read 1 1 (nothing) 4 5 6 on
// v1.171 — the close-up numeral templates erode on thin strokes at
// this scale (list I scored 0.461, OCR read II/III as "1"). The
// numeralList-* exemplars (extracted from this very panel) plus the
// bannerless top panel (banner scrolled off-screen, tags readable)
// must make the whole screenshot parse field-perfect.
await phase('Phase A6: fixture 5 parse', true, async () => {
console.log('Phase A6: fixture 5 parse');
const EXPECTED5 = JSON.parse(fs.readFileSync(path.join(HERE, 'expected5.json'), 'utf8'));
const parse5 = await page.evaluate(async (fixtureUrl) => {
    const img = new Image();
    await new Promise(res => { img.onload = res; img.onerror = res; img.src = fixtureUrl; });
    const result = await window.ArmyImport.parseImage(img);
    return JSON.parse(JSON.stringify(result, (k, v) => (k === 'crops' || k === 'sourceCanvas') ? undefined : v));
}, '/screenshot-tests/army/fixtures/' + EXPECTED5.fixture);
check('fixture5 suggested template name', normName(parse5.suggestedName) === normName(EXPECTED5.suggestedName), JSON.stringify(parse5.suggestedName));
check('fixture5 complete panels parsed (incl. bannerless top panel)', parse5.panels.length === EXPECTED5.armies.length, 'got ' + parse5.panels.length);
check('fixture5 partial panel skipped', parse5.skippedPanels === 1, 'skipped=' + parse5.skippedPanels);
let f5Total = 0, f5Ok = 0;
EXPECTED5.armies.forEach((expArmy, ai) => {
    const got = parse5.panels[ai] || { troops: [] };
    check(`fixture5 army ${ai} name`, normName(got.name) === normName(expArmy.name), JSON.stringify(got.name));
    check(`fixture5 army ${ai} power`, (got.power || '') === expArmy.power, JSON.stringify(got.power));
    check(`fixture5 army ${ai} total troops cross-check read`, got.totalTroopsRead === expArmy.totalTroops, JSON.stringify(got.totalTroopsRead));
    check(`fixture5 army ${ai} troop count`, got.troops.length === expArmy.troops.length, 'got ' + got.troops.length);
    expArmy.troops.forEach((exp, ti) => {
        const g = got.troops[ti] || {};
        for (const f of ['unitClass', 'tier', 'count', 'countApprox', 'weaponElement', 'armorElement']) {
            f5Total++;
            if (g[f] === exp[f]) f5Ok++;
            else console.log(`    fixture5 field miss army${ai} troop${ti} ${f}: got ${JSON.stringify(g[f])} want ${JSON.stringify(exp[f])}`);
        }
    });
});
console.log(`  fixture5 fields: ${f5Ok}/${f5Total} correct`);
check('fixture5 field accuracy 100%', f5Total > 0 && f5Ok === f5Total, `${f5Ok}/${f5Total}`);
const etta = parse5.panels[2] || { troops: [] };
[0, 1, 2].forEach(ti => {
    const n = (etta.troops[ti] || {}).scores && etta.troops[ti].scores.numeral;
    const want = ti + 1;
    check(`fixture5 Etta troop ${ti} (tier ${want}) reads by template argmax`,
        !!n && n.method === 'template' && n.templateTier === want && n.templateScores && n.templateScores[String(want)] > (n.templateSecondScore || 0),
        JSON.stringify(n && { method: n.method, templateTier: n.templateTier, score: n.templateScore, second: n.templateSecondScore }));
    if (n && n.templateScores) console.log(`    Etta tier ${want} margins: best ${n.templateScore.toFixed(3)} vs runner-up ${n.templateSecondScore.toFixed(3)} (tier ${n.templateSecondTier})`);
});
});

// ---------------- Phase B: immediate import + detection report ----------------
// No review/accept state: the file input lands the armies straight
// into a template (created from the list title when none is active),
// the cards render, and a detection report is presented.
await phase('Phase B: immediate import + report', true, async () => {
console.log('Phase B: immediate import + report');
await page.evaluate(() => {
    window.__spinnerSeen = false;
    const obs = new MutationObserver(() => {
        const s = document.querySelector('.army-import-spinner .loading-spinner-label');
        if (s && s.textContent.includes('Importing armies')) window.__spinnerSeen = true;
    });
    obs.observe(document.body, { childList: true, subtree: true });
    window.__spinnerObs = obs;
});
await page.evaluate(() => { document.getElementById('armyImportSection').style.display = 'block'; });
await page.setInputFiles('#armyImportFile', FIXTURE);
await page.waitForFunction(() => window.ArmyImport && window.ArmyImport.getReport() && window.ArmyTemplates && window.ArmyTemplates['Ice/Fire'] && window.ArmyTemplates['Ice/Fire'].armies.length === 3, null, { timeout: 300000 });
const imported = await page.evaluate(() => {
    const t = window.ArmyTemplates['Ice/Fire'];
    const holder = document.getElementById('armyImportReport');
    const canvas = document.getElementById('armyReportCanvas');
    return {
        spinnerSeen: window.__spinnerSeen,
        spinnerGone: !document.querySelector('.army-import-spinner'),
        reviewGone: !document.getElementById('armyImportReview'),
        armies: t.armies.length,
        birdieClasses: t.armies[0].troops.map(x => x.unitClass),
        persisted: (localStorage['ArmyTemplates'] || '').includes('Ice/Fire'),
        configsGone: localStorage['SavedArmyConfigs'] === undefined,
        cardsRendered: document.querySelectorAll('#armyTemplateHolder .armyCard').length,
        reportVisible: !!holder && holder.style.display !== 'none',
        reportRows: holder ? holder.querySelectorAll('.armyReportRow').length : 0,
        canvasBoxes: canvas ? Number(canvas.dataset.boxCount || 0) : 0,
        canvasTileBoxes: canvas ? Number(canvas.dataset.tileBoxes || 0) : 0,
        galleryImgs: holder ? holder.querySelectorAll('.armyReportTemplateImg').length : 0,
        reportText: (document.getElementById('armyReportText') || {}).value || '',
        // Rendered armor-slot icons of the first imported army's
        // card, per troop slot: the img src, or the glyph text when
        // the slot shows a glyph instead of an image.
        birdieArmorIcons: (() => {
            const card = document.querySelectorAll('#armyTemplateHolder .armyCard')[0];
            if (!card) return [];
            return [...card.querySelectorAll('[data-troop-slot]')].map(slot => {
                const armor = slot.querySelector('[data-equip-field="armorElement"]');
                if (!armor) return 'missing';
                const img = armor.querySelector('img.armyEquipIcon');
                if (img) return img.getAttribute('src');
                const glyph = armor.querySelector('.armyEquipGlyph');
                return glyph ? 'glyph:' + glyph.innerText : 'empty';
            });
        })()
    };
});
check('fullscreen spinner with "Importing armies" shown during import', imported.spinnerSeen);
check('spinner removed after import', imported.spinnerGone);
check('no review/accept state remains', imported.reviewGone);
check('import landed immediately in a template', imported.armies === 3, 'armies=' + imported.armies);
check('imported Birdie classes correct', JSON.stringify(imported.birdieClasses) === JSON.stringify(EXPECTED.armies[0].troops.map(x => x.unitClass)), JSON.stringify(imported.birdieClasses));
check('template persisted to localStorage', imported.persisted);
check('SavedArmyConfigs store dropped', imported.configsGone);
check('template cards rendered after import', imported.cardsRendered >= 3, 'cards=' + imported.cardsRendered);
check('detection report presented', imported.reportVisible);
check('report lists every imported slot', imported.reportRows === 21, 'rows=' + imported.reportRows);
check('report annotated canvas has a box per troop tile', imported.canvasTileBoxes === 21, 'tileBoxes=' + imported.canvasTileBoxes);
check('report annotated canvas has detection boxes', imported.canvasBoxes > 21, 'boxes=' + imported.canvasBoxes);
check('report shows the matcher template gallery', imported.galleryImgs === 27, 'imgs=' + imported.galleryImgs);
// Imported armor icons must match the parsed armor elements: the
// armor slot shows the shield-form art OF THE ELEMENT (v1.170
// regression: it always showed a fire shield badge).
const armorIconFor = el => el === 'Physical' ? 'glyph:🛡'
    : (el === 'Fire' || el === 'Ice' || el === 'Lightning') ? 'elemiconshield-' + el.toLowerCase() + '.png'
    : 'glyph:?';
const birdieArmorWant = EXPECTED.armies[0].troops.map(x => armorIconFor(x.armorElement));
const birdieArmorOk = imported.birdieArmorIcons.length === birdieArmorWant.length
    && imported.birdieArmorIcons.every((got, i) => got === 'glyph:🛡' || got === 'glyph:?' ? got === birdieArmorWant[i] : (got || '').includes(birdieArmorWant[i]));
check('imported Birdie armor icons match parsed armor elements', birdieArmorOk, JSON.stringify(imported.birdieArmorIcons) + ' want ' + JSON.stringify(birdieArmorWant));
check('report text summary is copyable plain text', imported.reportText.includes("Birdie's Army") && imported.reportText.includes('glyph 0.'), imported.reportText.slice(0, 120));
});

// ---------------- Phase B2: corrupted glyph -> report crops ----------------
// Birdie tile 5's glyph is painted out in this fixture: the slot must
// import as Unknown and the report must show its tile + glyph crops.
await phase('Phase B2: corrupted glyph report', true, async () => {
console.log('Phase B2: corrupted glyph report');
const CORRUPT = path.join(HERE, 'fixtures', 'armies-list-corrupt-glyph.jpg');
await page.setInputFiles('#armyImportFile', CORRUPT);
await page.waitForFunction(() => window.ArmyTemplates && window.ArmyTemplates['Ice/Fire'] && window.ArmyTemplates['Ice/Fire'].armies.length === 6, null, { timeout: 300000 });
const corrupt = await page.evaluate(() => {
    const t = window.ArmyTemplates['Ice/Fire'];
    const holder = document.getElementById('armyImportReport');
    const lowRows = [...holder.querySelectorAll('.armyReportRow.armyReportLow')];
    return {
        slotClass: t.armies[3].troops[4].unitClass,
        otherClass: t.armies[3].troops[0].unitClass,
        lowRowCount: lowRows.length,
        cropImgs: holder.querySelectorAll('.armyReportCrop').length,
        tileCrop: !!holder.querySelector('.armyReportCropTile'),
        glyphCrop: !!holder.querySelector('.armyReportCropGlyph'),
        reportText: (document.getElementById('armyReportText') || {}).value || ''
    };
});
check('corrupted glyph slot imports as Unknown', corrupt.slotClass === null, JSON.stringify(corrupt.slotClass));
check('uncorrupted slots in the same import still classify', corrupt.otherClass === 'glyph-coin', JSON.stringify(corrupt.otherClass));
check('report flags the corrupted slot low-confidence', corrupt.lowRowCount >= 1, 'lowRows=' + corrupt.lowRowCount);
check('report shows the tile crop for the unknown slot', corrupt.tileCrop);
check('report shows the zoomed glyph crop for the unknown slot', corrupt.glyphCrop);
check('report text marks the slot Unknown', /5\. Unknown/.test(corrupt.reportText), corrupt.reportText.split('\n').slice(0, 10).join(' | '));
});

// ---------------- Phase C: CRUD, limits, uniqueness ----------------
await phase('Phase C: store behaviour', false, async () => {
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
    // Forward-looking only: the D5 legacy migration is gone.
    out.migrationGone = typeof migrateArmyCompositions === 'undefined';
    out.legacyHolderGone = !document.getElementById('armyHolder');
    // Nobles keep no army data: an old per-noble army moves into a
    // template army that names the noble as commander, once.
    window.ArmyTemplates = {}; window.ActiveArmyTemplate = null;
    localStorage.removeItem('LegacyNobleArmies');
    const legacy = JSON.parse(JSON.stringify(new ArmyComposition()));
    legacy.Level0Slot1.Unit = { Type: 'Royal Cavalry', Quantity: 900 };
    legacy.Level25.Champion = { Name: champName, Level: 3 };
    stashLegacyNobleArmy({ Name: 'Old Noble', UUID: 'uuid-old', ArmyComposition: legacy });
    stashLegacyNobleArmy({ Name: 'Default Noble', UUID: 'uuid-def', ArmyComposition: new ArmyComposition() });
    out.migratedCount = migrateLegacyNobleArmies();
    const mt = ArmyTemplates['From nobles'];
    const ma = mt && mt.armies[0];
    out.migratedArmy = !!ma && mt.armies.length === 1 && ma.name === 'Old Noble'
        && ma.troops[0].unitClass === 'glyph-shield' && ma.troops[0].tier === 6 && ma.troops[0].count === 900
        && !ma.troops[1].unitClass && ma.champions.Level25 === champName && ma.champions.Level40 === null;
    out.migrationOnce = !localStorage.getItem('LegacyNobleArmies') && migrateLegacyNobleArmies() === 0;
    out.applyGone = typeof applyTemplateArmyToNoble === 'undefined';
    return out;
});
check('old per-noble army moved into a template (default one skipped)', store.migratedCount === 1 && store.migratedArmy, String(store.migratedCount));
check('legacy army migration runs once', store.migrationOnce);
check('Apply to army card is gone', store.applyGone);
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
check('legacy migration removed', store.migrationGone);
check('legacy Noble Army Cards section removed', store.legacyHolderGone);
});

// ---------------- Phase D: count-text parser regression ----------------
// Matthew (2026-12-01): the importer read "2.2k" troops as 220. The
// suffixed forms must scale with decimals; plain integers pass through.
await phase('Phase D: count parser', false, async () => {
console.log('Phase D: count parser');
const counts = await page.evaluate(() => {
    const texts = ['2.2k', '1.5k', '12k', '12K', '2.2K', '450', '9600', '722', '0', '2.2m', '1.5m', '2,2k', ' 2.2 k '];
    const parse = {};
    texts.forEach(t => { parse[t] = armyParseCountText(t); });
    return {
        parse,
        pickGarble: armyPickCountParse('220', '2.2k'),
        pickGarbleReverse: armyPickCountParse('2.2k', '220'),
        pickPlainWins: armyPickCountParse('722', '122'),
        pickRawFallback: armyPickCountParse('junk', '112'),
        pickBothNull: armyPickCountParse('junk', '')
    };
});
const expectCount = (text, count, approx) => {
    const p = counts.parse[text];
    check(`count "${text}" -> ${count}`, !!p && p.count === count && p.countApprox === approx, JSON.stringify(p));
};
expectCount('2.2k', 2200, true);
expectCount('1.5k', 1500, true);
expectCount('12k', 12000, true);
expectCount('12K', 12000, true);
expectCount('2.2K', 2200, true);
expectCount('450', 450, false);
expectCount('9600', 9600, false);
expectCount('722', 722, false);
expectCount('0', 0, false);
expectCount('2.2m', 2200000, true);
expectCount('1.5m', 1500000, true);
expectCount('2,2k', 2200, true);
expectCount(' 2.2 k ', 2200, true);
check('pick: suffixed prep beats the 220 garble', !!counts.pickGarble && counts.pickGarble.count === 2200, JSON.stringify(counts.pickGarble));
check('pick: suffixed raw beats the 220 garble', !!counts.pickGarbleReverse && counts.pickGarbleReverse.count === 2200, JSON.stringify(counts.pickGarbleReverse));
check('pick: raw wins a plain disagreement (prep 7->1 clip)', !!counts.pickPlainWins && counts.pickPlainWins.count === 722, JSON.stringify(counts.pickPlainWins));
check('pick: prep used when raw does not parse', !!counts.pickRawFallback && counts.pickRawFallback.count === 112, JSON.stringify(counts.pickRawFallback));
check('pick: null when neither parses', counts.pickBothNull === null);
});

// ---------------- Phase E: existing-layout template cards ----------------
await phase('Phase E: template card layout', false, async () => {
console.log('Phase E: template card layout');
const cardUi = await page.evaluate(() => {
    window.ArmyTemplates = {}; window.ActiveArmyTemplate = null;
    const t = createArmyTemplate('Cards', 'manual');
    t.armies[0].troops[0] = { unitClass: 'glyph-shield', tier: 6, count: 100, countApprox: false, weaponElement: 'Fire', armorElement: 'Ice' };
    t.armies[0].troops[3] = { unitClass: 'glyph-coin', tier: 6, count: 50, countApprox: true, weaponElement: 'Physical', armorElement: 'Physical' };
    saveArmyTemplates();
    renderArmyTemplateCards();
    const holder = document.getElementById('armyTemplateHolder');
    const slots = [...holder.querySelectorAll('[data-troop-slot]')];
    const first = slots[0];
    const equip = first ? [...first.querySelectorAll('.armyEquipSlot')] : [];
    const out = {
        troopSlots: slots.length,
        equipRows: holder.querySelectorAll('.armyEquipRow').length,
        champSelects: holder.querySelectorAll('.champCardSelect').length,
        bannerSelects: holder.querySelectorAll('.bannerCardSelect').length,
        portrait: first ? (first.querySelector('img.unitTypePreview') || {}).getAttribute?.('src') ?? null : null,
        tierBadge: first ? (first.querySelector('.armyTierBadge') || {}).innerText ?? null : null,
        comboValue: first ? (first.querySelector('select.armyCardBattalion') || {}).value ?? null : null,
        equipCount: equip.length,
        weaponIcon: equip[0] ? (equip[0].querySelector('img.armyEquipIcon') || {}).getAttribute?.('src') ?? null : null,
        armorIcon: equip[1] ? (equip[1].querySelector('img.armyEquipIcon') || {}).getAttribute?.('src') ?? null : null,
        thirdEmpty: equip[2] ? equip[2].classList.contains('armyEquipEmpty') && !equip[2].querySelector('img') : false,
        titleColor: (() => {
            const nameEl = holder.querySelector('.armyTemplateArmyName');
            return nameEl ? getComputedStyle(nameEl).color : null;
        })(),
        badgeSide: (() => {
            // The sheet is display:none in this page state, so layout
            // geometry is unavailable; assert the anchoring itself:
            // bottom-left means left:0 + bottom:0 with right unset.
            const badge = first ? first.querySelector('.armyTierBadge') : null;
            if (!badge) return 'missing';
            const cs = getComputedStyle(badge);
            return (cs.left === '0px' && cs.bottom === '0px' && cs.right === 'auto') ? 'left'
                : `left=${cs.left} right=${cs.right} bottom=${cs.bottom}`;
        })()
    };
    // Armor cycle regression (v1.170): the armor slot's visible icon
    // must track the armor element through the full cycle. Starting
    // from Ice: Lightning (shield art) -> Physical (glyph) -> Fire
    // (shield art) -> Ice (shield art), changing at every step.
    const armorDesc = () => {
        const img = equip[1].querySelector('img.armyEquipIcon');
        if (img) return img.getAttribute('src');
        const glyph = equip[1].querySelector('.armyEquipGlyph');
        return glyph ? 'glyph:' + glyph.innerText : 'empty';
    };
    out.armorCycle = [armorDesc()];
    for (let i = 0; i < 4; i++) { equip[1].click(); out.armorCycle.push(armorDesc()); }
    out.armorValueAfterCycle = t.armies[0].troops[0].armorElement;
    if (equip[0]) equip[0].click();
    out.cycledWeapon = t.armies[0].troops[0].weaponElement;
    return out;
});
check('card renders 7 troop slots in the existing layout', cardUi.troopSlots === 7, 'slots=' + cardUi.troopSlots);
check('every troop slot has an equipment row', cardUi.equipRows === 7, 'rows=' + cardUi.equipRows);
check('card has 4 champion selects', cardUi.champSelects === 4, 'champs=' + cardUi.champSelects);
check('card has a banner select', cardUi.bannerSelects >= 1, 'banners=' + cardUi.bannerSelects);
check('template card shows Cavalry portrait', (cardUi.portrait || '').includes('assets/UnitPortraits/cavalry-6.png'), cardUi.portrait);
check('tier badge shows the roman numeral', cardUi.tierBadge === 'VI', cardUi.tierBadge);
check('class combo carries class|tier', cardUi.comboValue === 'glyph-shield|6', cardUi.comboValue);
check('3 equipment slots per troop', cardUi.equipCount === 3, 'equip=' + cardUi.equipCount);
check('weapon slot shows the Fire element art', (cardUi.weaponIcon || '').includes('assets/ArmyTemplates/elemicon-fire.png'), cardUi.weaponIcon);
check('armor slot shows the ICE SHIELD art for Ice armor', (cardUi.armorIcon || '').includes('assets/ArmyTemplates/elemiconshield-ice.png'), cardUi.armorIcon);
check('third equipment slot renders empty', cardUi.thirdEmpty);
check('tapping the weapon slot cycles Fire -> Ice', cardUi.cycledWeapon === 'Ice', cardUi.cycledWeapon);
check('army title renders white', cardUi.titleColor === 'rgb(255, 255, 255)', cardUi.titleColor);
check('tier badge sits at the bottom LEFT of the icon', cardUi.badgeSide === 'left', cardUi.badgeSide);
const armorCycleWant = ['elemiconshield-ice.png', 'elemiconshield-lightning.png', 'glyph:🛡', 'elemiconshield-fire.png', 'elemiconshield-ice.png'];
const armorCycleOk = cardUi.armorCycle.length === 5 && cardUi.armorCycle.every((d, i) => (d || '').includes(armorCycleWant[i]) || d === armorCycleWant[i])
    && new Set(cardUi.armorCycle.slice(0, 4)).size === 4;
check('armor icon changes at every step of the element cycle', armorCycleOk, JSON.stringify(cardUi.armorCycle));
check('armor value cycles back to Ice after 4 taps', cardUi.armorValueAfterCycle === 'Ice', cardUi.armorValueAfterCycle);
});

if (browser) { try { await browser.close(); } catch {} }
server.close();
console.log(`\nARMY TESTS: ${passes} passed, ${failures} failed, ${notRuns} not run`);
if (notRuns) {
    console.log('NOT RUN checks:');
    for (const r of results.filter(r => r.status === 'NOT RUN')) console.log('  NOT RUN', r.name, '— ' + r.reason);
}
console.log(`NUMERAL BENCHMARK: template ${numeralBench.template.ok}/${numeralBench.template.n}, OCR ${numeralBench.ocr.ok}/${numeralBench.ocr.n}`);
const verdict = failures ? 'FAIL' : (passes ? (notRuns ? 'PASS WITH NOT RUN' : 'PASS') : 'INCOMPLETE');
console.log('VERDICT: ' + verdict);
process.exit(failures ? 1 : (passes ? 0 : 2));
