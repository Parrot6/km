// Builds assets/Data/armyDetailRefs.json + .bin: the game-art vectors the
// army detail reader (scripties/armyDetailImport.js, and Screen Parrot's
// Kotlin port of it) compares screenshot pictures against.
//
//   RB_DEPS=/tmp/kmdeps/node_modules node screenshot-tests/army-detail/build-refs.mjs
//
// Each picture's matching window (KINDS[].win, fractions of the art) is
// shrunk to n x n with the reader's own adBoxVec, in Chromium, from the
// art at native size. .bin holds per reference n*n*3 RGB bytes then n*n
// alpha bytes, in refs[] order (refs[i].off is its byte offset).
// scale = on-screen size of one art pixel at 1080 px screenshot width,
// measured on the fixtures. Re-run when the art or the lists change.
import fs from 'node:fs';
import path from 'node:path';
import { HERE, ROOT, serve } from '../resources/lib.mjs';
import { createRequire } from 'node:module';

const KINDS = {
    unit: { n: 24, win: [0.2, 0.12, 0.85, 0.62], scale: 1.0 },
    champ: { n: 24, win: [0.25, 0.15, 0.75, 0.7], scale: 1.15 },
    banner: { n: 24, win: [0.1, 0.05, 0.75, 0.85], scale: 1.9 },
    gear: { n: 20, win: [0.05, 0.05, 0.7, 0.75], scale: 0.85 }
};
const DEPS = process.env.RB_DEPS || '/tmp/kmdeps/node_modules';
const req = createRequire(path.join(DEPS, 'x.js'));
let pw; for (const n of ['playwright', 'playwright-core']) { try { pw = req(n); break; } catch (e) { } }
if (!pw) pw = createRequire(import.meta.url)('playwright');
const server = await serve(8961);
const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8961/screenshot-tests/army-detail/harness.html');
await page.waitForFunction(() => window.adBoxVec && window.CraftItems && window.CraftIcons && window.ChampionCosts && window.Banners);
const units = fs.readdirSync(path.join(ROOT, 'assets/UnitPortraits')).filter(f => f.endsWith('.png')).sort();
const out = await page.evaluate(async ({ KINDS, units }) => {
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
    const meta = { version: 1, kinds: KINDS, refs: [], gear: {}, banners: {} };
    const bytes = [];
    async function add(kind, id, src) {
        const img = await load(src);
        if (!img) return;
        const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas');
        c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
        const R = adRaster(c), k = KINDS[kind];
        const v = adBoxVec(R, k.win[0] * w, k.win[1] * h, (k.win[2] - k.win[0]) * w, (k.win[3] - k.win[1]) * h, k.n);
        meta.refs.push({ kind, id, w, h, off: bytes.length });
        for (let i = 0; i < v.length; i++) bytes.push(Math.round(v[i]));
    }
    for (const f of units) await add('unit', f.replace('.png', ''), '/assets/UnitPortraits/' + f);
    const champs = Object.keys(ChampionCosts).map(k => ChampionCosts[k]).filter(c => c.img);
    const seenChamp = {};
    for (const c of champs) { if (seenChamp[c.name]) continue; seenChamp[c.name] = 1; await add('champ', c.name, '/' + c.img.split('?')[0]); }
    for (const t of Object.keys(Banners)) {
        const icon = CraftIcons[Banners[t].Id];
        if (!icon) continue;
        if (!meta.banners[icon]) { meta.banners[icon] = []; await add('banner', icon, '/assets/ItemIcons/' + icon + '.webp'); }
        meta.banners[icon].push({ type: t, tier: Banners[t].Tier });
    }
    const KIND = { wpn: 'weapon', wgt: 'weapon', arm: 'armor', frm: 'armor', shd: 'extra', amo: 'extra', plt: 'extra' };
    for (const it of CraftItems) {
        if (it.id.indexOf('beq.') !== 0) continue;
        const icon = CraftIcons[it.id];
        if (!icon) continue;
        const parts = it.id.split('.');
        const k = parts[1] === 'titan' ? (parts.indexOf('wpn') >= 0 ? 'weapon' : parts.indexOf('arm') >= 0 ? 'armor' : null)
            : KIND[parts[1] === 't01' ? parts[2] : parts[1]];
        if (!k) continue;
        if (!meta.gear[icon]) { meta.gear[icon] = []; await add('gear', icon, '/assets/ItemIcons/' + icon + '.webp'); }
        meta.gear[icon].push({ id: it.id, u: it.u || [], k, t: it.tier, el: it.el || null });
    }
    return { meta, bytes };
}, { KINDS, units });
fs.writeFileSync(path.join(ROOT, 'assets/Data/armyDetailRefs.json'), JSON.stringify(out.meta));
fs.writeFileSync(path.join(ROOT, 'assets/Data/armyDetailRefs.bin'), Buffer.from(out.bytes));
const count = k => out.meta.refs.filter(r => r.kind === k).length;
console.log('refs:', ['unit', 'champ', 'banner', 'gear'].map(k => k + ' ' + count(k)).join(', '), '·', out.bytes.length, 'bytes');
await browser.close(); server.close();
