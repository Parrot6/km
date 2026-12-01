// Screenshot-to-noble detection test suite.
//
// Runs the app's REAL detection pipeline (scripties/uploadScreenshot.js +
// OpenCV) in headless Chromium against the fixture screenshots in
// fixtures/, and compares the detected traits with expected.json.
// Tesseract OCR is stubbed with each fixture's recorded OCR text (the
// text drives findText's role/category/threshold decisions exactly as
// the real OCR result would).
//
// This suite is NOT part of the app build and the app never references
// it; the deploy workflows exclude this folder. See README.md.
//
// Usage:  node screenshot-tests/run.mjs [fixture-substring]
// Needs:  npm i playwright-core   (in this folder)
//         a Chromium: set CHROME_PATH, or have a Playwright Chromium
//         under ~/.cache/ms-playwright.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const CACHE = path.join(HERE, '.cache');
fs.mkdirSync(CACHE, { recursive: true });

const LIBS = {
    'jquery': 'https://cdnjs.cloudflare.com/ajax/libs/jquery/3.5.1/jquery.min.js',
    'underscore': 'https://cdn.jsdelivr.net/npm/underscore@1.13.6/umd/underscore-min.js',
    'backbone': 'https://cdnjs.cloudflare.com/ajax/libs/backbone.js/1.5.0/backbone-min.js'
};
async function ensureLib(name) {
    const file = path.join(CACHE, name + '.js');
    if (!fs.existsSync(file)) {
        const res = await fetch(LIBS[name]);
        if (!res.ok) throw new Error('could not download ' + name + ' from ' + LIBS[name]);
        fs.writeFileSync(file, await res.text());
    }
    return file;
}

function chromePath() {
    if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
    const base = path.join(process.env.HOME, '.cache/ms-playwright');
    if (fs.existsSync(base)) {
        for (const dir of fs.readdirSync(base).sort().reverse()) {
            const p = path.join(base, dir, 'chrome-headless-shell-linux64/chrome-headless-shell');
            if (fs.existsSync(p)) return p;
            const p2 = path.join(base, dir, 'chrome-linux/chrome');
            if (fs.existsSync(p2)) return p2;
        }
    }
    throw new Error('No Chromium found - set CHROME_PATH.');
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp' };
const expected = JSON.parse(fs.readFileSync(path.join(HERE, 'expected.json'), 'utf8'));
const only = process.argv[2] || '';
const fixtures = Object.keys(expected).filter(f => f.includes(only));
if (!fixtures.length) { console.log('No fixtures match.'); process.exit(1); }

let fixturePath = '';
const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/fixture') { fs.readFile(fixturePath, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': fixturePath.endsWith('.png') ? 'image/png' : 'image/jpeg' }); res.end(d); }); return; }
    if (p === '/') p = '/index.html';
    fs.readFile(path.join(ROOT, p), (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
        res.end(data);
    });
});
await new Promise(r => server.listen(8934, r));

const { chromium } = await import('playwright-core');
const libFiles = {};
for (const name of Object.keys(LIBS)) libFiles[name] = await ensureLib(name);

const TESSERACT_STUB = `window.Tesseract = { createWorker: async () => ({
    setParameters: async () => {},
    recognize: async () => ({ data: { text: window.__fixtureOcr || '' } }),
    terminate: async () => {}
}) };`;

let failures = 0;
for (const fixture of fixtures) {
    const exp = expected[fixture];
    fixturePath = path.join(HERE, 'fixtures', fixture);
    const browser = await chromium.launch({ executablePath: chromePath() });
    const page = await browser.newPage({ viewport: { width: 412, height: 900 } });
    await page.route('**/*', (route) => {
        const url = route.request().url();
        if (url.includes('tesseract')) return route.fulfill({ status: 200, body: TESSERACT_STUB, contentType: 'text/javascript' });
        if (url.startsWith('http://localhost')) return route.continue();
        for (const name of Object.keys(LIBS)) if (url.includes(name)) return route.fulfill({ path: libFiles[name], contentType: 'text/javascript' });
        return route.fulfill({ status: 200, body: '', contentType: 'text/javascript' });
    });
    await page.addInitScript((ocr) => { window.__fixtureOcr = ocr; }, exp.ocr);
    await page.goto('http://localhost:8934/index.html#uploadScreenshot', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof cv !== 'undefined' && !!cv.Mat, null, { timeout: 60000 });
    await page.waitForTimeout(500);
    // The screenshot sheet must be VISIBLE: cv.imread reads template imgs
    // at their laid-out size (136px); hidden, they read at natural size.
    await page.evaluate(() => {
        document.querySelectorAll('.sheet').forEach(s => s.style.display = 'none');
        document.getElementById('uploadScreenshotSheet').style.display = 'block';
        initializeUploadScreenshot();
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.getElementById('imageSrc').src = 'http://localhost:8934/fixture'; });
    let sawSpinner = false;
    for (let i = 0; i < 900; i++) {
        const present = await page.evaluate(() => !!document.querySelector('.loading-spinner'));
        if (present) sawSpinner = true;
        if (sawSpinner && !present) break;
        await new Promise(r => setTimeout(r, 500));
    }
    const got = await page.evaluate(() => ({
        inherited: window.Inhereted, innate: window.Innate,
        tier: document.getElementById('screenshotNobleTierSelector').value,
        // The Additional screenshot input stays hidden (2026-12-01) even
        // after a primary parse completes.
        addRowDisplay: window.getComputedStyle(document.getElementById('additionalImageInputRow')).display
    }));
    await browser.close();

    const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
    const tierOk = !exp.tier || got.tier === exp.tier;
    const ok = sawSpinner && tierOk && got.addRowDisplay === 'none' && sameSet(got.inherited, exp.inherited) && sameSet(got.innate, exp.innate);
    console.log((ok ? 'PASS' : 'FAIL') + '  ' + fixture);
    if (!ok) {
        failures++;
        const diff = (label, g, e) => {
            const missing = e.filter(x => !g.includes(x));
            const extra = g.filter(x => !e.includes(x));
            if (missing.length) console.log('  ' + label + ' missing: ' + missing.join(', '));
            if (extra.length) console.log('  ' + label + ' extra:   ' + extra.join(', '));
        };
        diff('inherited', got.inherited, exp.inherited);
        diff('innate', got.innate, exp.innate);
        if (!tierOk) console.log('  tier: got "' + got.tier + '", expected "' + exp.tier + '"');
        if (!sawSpinner) console.log('  (pipeline never ran)');
    }
}

// Two-parse sequences in ONE page session (regression for the v1.109
// second-parse bugs: the template pool and the icon-scale estimate both
// carried state from the first parse, so a second screenshot - above
// all of a different class - found few or no traits). B-after-A must
// equal B's fresh expected lists and tier. The FIRST parse of each
// sequence is asserted too: it goes through the real file input on a
// fresh page (the v1.112 hang regression - etta's Captain pool is the
// pool pre-built at sheet open, and etta -> mithra is a same-role
// repeat parse; both must complete, spinner cleared, with the fresh
// expected traits).
const SEQUENCES = [
    ['loraine-surveyor.jpg', 'sheridan-ranger.jpg'],
    ['joachim-normal.jpg', 'joachim-squished.jpg'],
    ['etta-captain.jpg', 'mithra-sentinel.jpg']
];
if (!only) {
    for (const [fa, fb] of SEQUENCES) {
        const browser = await chromium.launch({ executablePath: chromePath() });
        const page = await browser.newPage({ viewport: { width: 412, height: 900 } });
        await page.route('**/*', (route) => {
            const url = route.request().url();
            if (url.includes('tesseract')) return route.fulfill({ status: 200, body: TESSERACT_STUB, contentType: 'text/javascript' });
            if (url.startsWith('http://localhost')) return route.continue();
            for (const name of Object.keys(LIBS)) if (url.includes(name)) return route.fulfill({ path: libFiles[name], contentType: 'text/javascript' });
            return route.fulfill({ status: 200, body: '', contentType: 'text/javascript' });
        });
        await page.addInitScript(() => { window.__fixtureOcr = ''; });
        await page.goto('http://localhost:8934/index.html#uploadScreenshot', { waitUntil: 'load' });
        await page.waitForFunction(() => typeof cv !== 'undefined' && !!cv.Mat, null, { timeout: 60000 });
        await page.waitForTimeout(500);
        await page.evaluate(() => {
            document.querySelectorAll('.sheet').forEach(s => s.style.display = 'none');
            document.getElementById('uploadScreenshotSheet').style.display = 'block';
            initializeUploadScreenshot();
        });
        const waitParseDone = async () => {
            let saw = false;
            for (let i = 0; i < 900; i++) {
                const present = await page.evaluate(() => !!document.querySelector('.loading-spinner'));
                if (present) saw = true;
                if (saw && !present) return true;
                await new Promise(r => setTimeout(r, 400));
            }
            return false;
        };
        const parseViaFileInput = async (fixture) => {
            await page.evaluate((ocr) => { window.__fixtureOcr = ocr; }, expected[fixture].ocr);
            await page.setInputFiles('#fileInput2', path.join(HERE, 'fixtures', fixture));
            const okParse = await waitParseDone();
            const res = await page.evaluate(() => ({
                inherited: window.Inhereted, innate: window.Innate,
                tier: document.getElementById('screenshotNobleTierSelector').value
            }));
            return { okParse, ...res };
        };
        const ra = await parseViaFileInput(fa);
        const rb = await parseViaFileInput(fb);
        await browser.close();
        const ea = expected[fa];
        const eb = expected[fb];
        const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
        const okA = ra.okParse && sameSet(ra.inherited, ea.inherited) && sameSet(ra.innate, ea.innate) && (!ea.tier || ra.tier === ea.tier);
        const okSeq = okA && rb.okParse && sameSet(rb.inherited, eb.inherited) && sameSet(rb.innate, eb.innate) && (!eb.tier || rb.tier === eb.tier);
        console.log((okSeq ? 'PASS' : 'FAIL') + '  sequence ' + fa + ' -> ' + fb);
        if (!okSeq) {
            failures++;
            if (!okA) {
                const missingA = ea.inherited.filter(x => !ra.inherited.includes(x)).concat(ea.innate.filter(x => !ra.innate.includes(x)));
                const extraA = ra.inherited.filter(x => !ea.inherited.includes(x)).concat(ra.innate.filter(x => !ea.innate.includes(x)));
                if (missingA.length) console.log('  A (fresh, file input) missing: ' + missingA.join(', '));
                if (extraA.length) console.log('  A (fresh, file input) extra:   ' + extraA.join(', '));
                if (ea.tier && ra.tier !== ea.tier) console.log('  A tier: got "' + ra.tier + '", expected "' + ea.tier + '"');
                if (!ra.okParse) console.log('  (first parse never finished)');
            }
            const missing = eb.inherited.filter(x => !rb.inherited.includes(x)).concat(eb.innate.filter(x => !rb.innate.includes(x)));
            const extra = rb.inherited.filter(x => !eb.inherited.includes(x)).concat(rb.innate.filter(x => !eb.innate.includes(x)));
            if (missing.length) console.log('  B-after-A missing: ' + missing.join(', '));
            if (extra.length) console.log('  B-after-A extra:   ' + extra.join(', '));
            if (eb.tier && rb.tier !== eb.tier) console.log('  tier: got "' + rb.tier + '", expected "' + eb.tier + '"');
            if (!rb.okParse) console.log('  (second parse never finished)');
        }
    }
}
server.close();
console.log(failures ? failures + ' fixture(s) FAILED' : 'All fixtures passed.');
process.exit(failures ? 1 : 0);
