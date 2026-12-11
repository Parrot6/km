// Shared harness for the My Resources screenshot tools: serves the repo,
// opens the real app in headless Chromium, and fulfils the CDN files
// (jQuery, underscore, backbone, bootstrap, Tesseract worker/core/
// language data) from a local node_modules, since test VMs and CI
// cannot rely on CDNs.
//
// Dependencies (once): npm i --no-save --prefix /tmp/kmdeps \
//   jquery@3.5.1 underscore@1.13.6 backbone@1.5.0 bootstrap@5.0.2 \
//   playwright@1 tesseract.js@5.0.5 tesseract.js-core@5.0.0 @tesseract.js-data/eng
// then run with RB_DEPS=/tmp/kmdeps/node_modules (the CI convention).
// Chromium: Playwright's own, or CHROME_PATH.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..', '..');
export const DEPS = process.env.RB_DEPS || '/tmp/kmdeps/node_modules';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.csv': 'text/csv', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

export async function serve(port) {
    const server = http.createServer((req, res) => {
        let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        if (p === '/') p = '/index.html';
        // /__deps/... serves the local node_modules (Tesseract worker,
        // core and language data load from inside a web worker, which
        // request routing cannot reach).
        const inDeps = p.startsWith('/__deps/');
        const baseDir = inDeps ? DEPS : ROOT;
        const file = path.join(baseDir, inDeps ? p.slice(8) : p);
        if (!file.startsWith(baseDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
    });
    await new Promise(r => server.listen(port, r));
    return server;
}

function loadPlaywright() {
    const req = createRequire(path.join(DEPS, 'x.js'));
    for (const name of ['playwright', 'playwright-core']) {
        try { return req(name); } catch (e) { /* next */ }
    }
    try { return createRequire(import.meta.url)('playwright'); } catch (e) { /* none */ }
    throw new Error('playwright not found under ' + DEPS);
}

const LIBS = {
    'jquery.min.js': 'jquery/dist/jquery.min.js',
    'underscore-umd-min.js': 'underscore/underscore-umd-min.js',
    'backbone.js': 'backbone/backbone.js',
    'bootstrap.bundle.min.js': 'bootstrap/dist/js/bootstrap.bundle.min.js',
};

// Open the app at #hash and wait for OpenCV + Tesseract.
export async function openApp(port, hash) {
    const { chromium } = loadPlaywright();
    const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
    const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
    page.on('pageerror', e => { if (!/is not defined/.test(String(e))) console.log('  [pageerror]', String(e).slice(0, 200)); });
    await page.route(u => !/^http:\/\/(127\.0\.0\.1|localhost)/.test(u.href), async r => {
        const u = r.request().url();
        const lib = Object.keys(LIBS).find(k => u.includes(k));
        if (lib && fs.existsSync(path.join(DEPS, LIBS[lib]))) return r.fulfill({ path: path.join(DEPS, LIBS[lib]), contentType: 'text/javascript' });
        const m = u.match(/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^@/]+)(?:@[^/]+)?\/(.*)$/);
        if (m) {
            const f = path.join(DEPS, m[1], m[2]);
            if (fs.existsSync(f)) return r.fulfill({ path: f, contentType: f.endsWith('.wasm') ? 'application/wasm' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
        }
        return r.fulfill({ status: 404, body: '' });
    });
    await page.goto(`http://127.0.0.1:${port}/index.html${hash || ''}`);
    await page.waitForFunction(() => window.cv && cv.Mat && window.Tesseract && window.resourceDetectGrid, null, { timeout: 90000 });
    await page.evaluate(() => {
        const orig = window.Tesseract.createWorker.bind(window.Tesseract);
        window.Tesseract.createWorker = (langs, oem, opts) => orig(langs, oem, Object.assign({}, opts, {
            workerPath: '/__deps/tesseract.js/dist/worker.min.js',
            corePath: '/__deps/tesseract.js-core',
            langPath: '/__deps/@tesseract.js-data/eng/4.0.0_best_int',
            cacheMethod: 'none'
        }));
    });
    return { browser, page };
}
