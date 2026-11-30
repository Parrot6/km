// Throwaway probe: run one fixture through the real parser and print the
// per-template console lines (best scores / candidate counts).
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const LIBS = {
    'jquery': 'https://code.jquery.com/jquery-3.6.0.min.js',
    'underscore': 'https://cdn.jsdelivr.net/npm/underscore@1.13.6/umd/underscore-min.js',
    'backbone': 'https://cdn.jsdelivr.net/npm/backbone@1.4.1/backbone-min.js'
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp' };
const fixture = process.argv[2];
const exp = JSON.parse(fs.readFileSync(path.join(HERE, 'expected.json'), 'utf8'))[fixture];
const fixturePath = path.join(HERE, 'fixtures', fixture);
const CACHE = path.join(HERE, '.cache');
fs.mkdirSync(CACHE, { recursive: true });
async function ensureLib(name) {
    const f = path.join(CACHE, name + '.js');
    if (!fs.existsSync(f)) {
        const r = await fetch(LIBS[name]);
        fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    }
    return f;
}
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
await new Promise(r => server.listen(8942, r));
const { chromium } = await import('playwright-core');
const libFiles = {};
for (const name of Object.keys(LIBS)) libFiles[name] = await ensureLib(name);
const TESSERACT_STUB = `window.Tesseract = { createWorker: async () => ({ setParameters: async () => {}, recognize: async () => ({ data: { text: window.__fixtureOcr || '' } }), terminate: async () => {} }) };`;
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell' });
const page = await browser.newPage({ viewport: { width: 412, height: 900 } });
const filter = process.argv[3] ? new RegExp(process.argv[3], 'i') : /no match above threshold|distinct candidate|Inherited:|Innate:/;
page.on('console', m => {
    const t = m.text();
    if (filter.test(t)) console.log('PAGE:', t.slice(0, 200));
});
await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.includes('tesseract')) return route.fulfill({ status: 200, body: TESSERACT_STUB, contentType: 'text/javascript' });
    if (url.startsWith('http://localhost')) return route.continue();
    for (const name of Object.keys(LIBS)) if (url.includes(name)) return route.fulfill({ path: libFiles[name], contentType: 'text/javascript' });
    return route.fulfill({ status: 200, body: '', contentType: 'text/javascript' });
});
await page.addInitScript((ocr) => { window.__fixtureOcr = ocr; }, exp.ocr);
await page.goto('http://localhost:8942/index.html#uploadScreenshot', { waitUntil: 'load' });
await page.waitForFunction(() => typeof cv !== 'undefined' && !!cv.Mat, null, { timeout: 60000 });
await page.waitForTimeout(500);
await page.evaluate(() => {
    document.querySelectorAll('.sheet').forEach(s => s.style.display = 'none');
    document.getElementById('uploadScreenshotSheet').style.display = 'block';
    initializeUploadScreenshot();
});
await page.waitForTimeout(500);
await page.evaluate(() => { document.getElementById('imageSrc').src = 'http://localhost:8942/fixture'; });
let sawSpinner = false;
for (let i = 0; i < 900; i++) {
    const present = await page.evaluate(() => !!document.querySelector('.loading-spinner'));
    if (present) sawSpinner = true;
    if (sawSpinner && !present) break;
    await new Promise(r => setTimeout(r, 500));
}
const shot = await page.evaluate(() => {
    const cvs = [...document.querySelectorAll('canvas')];
    const big = cvs.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    return big ? big.toDataURL('image/png') : null;
});
if (shot) fs.writeFileSync('/tmp/annotated-' + fixture + '.png', Buffer.from(shot.split(',')[1], 'base64'));
const got = await page.evaluate(() => ({ inherited: window.Inhereted, innate: window.Innate }));
console.log('RESULT inherited:', JSON.stringify(got.inherited));
console.log('RESULT innate:   ', JSON.stringify(got.innate));
await browser.close();
server.close();
