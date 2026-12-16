// Army detail screenshot tests (scripties/armyDetailImport.js).
//
//   RB_DEPS=/tmp/kmdeps/node_modules node screenshot-tests/army-detail/run.mjs [--dump]
//
// Drives the real app in headless Chromium with real OpenCV + Tesseract
// (harness: ../resources/lib.mjs) and checks every fixture in
// expected.json: army name, power, each troop (unit, tier, count,
// elements, gear item + level), each champion (name, level, stars) and
// banner (type, level). --dump prints the full parse and writes it to
// pwa-reference.json, which Screen Parrot's Kotlin port is tested
// against (same fixtures, same OCR texts).
// Results are PASS / FAIL / NOT RUN.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, openApp } from '../resources/lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const EXPECTED = JSON.parse(fs.readFileSync(path.join(HERE, 'expected.json'), 'utf8'));
const dump = process.argv.includes('--dump');
let pass = 0, fail = 0;
let label = '';
const check = (name0, ok, detail) => {
    const name = name0 + label;
    if (ok) { pass++; console.log('  PASS', name); }
    else { fail++; console.log('  FAIL', name, detail ? '— ' + detail : ''); }
};
const server = await serve(8962);
let browser, page;
try {
    ({ browser, page } = await openApp(8962, ''));
    await page.waitForFunction(() => window.parseArmyDetailImage && window.CraftItems !== undefined || true);
    await page.evaluate(() => new Promise(r => { if (window.CraftItems) return r(); armyGearData(() => r()); }));
} catch (e) {
    console.log('  NOT RUN all — ' + String(e.message || e).slice(0, 200));
    server.close();
    process.exit(2);
}
const reference = { generatedFrom: 'Parrot6/km scripties/armyDetailImport.js', fixtures: {} };
for (const fixture of Object.keys(EXPECTED.fixtures)) {
    console.log(fixture);
  for (const [scale, q] of [[1, 1], [0.667, 0.8], [1.333, 0.7]]) {
    label = scale === 1 ? '' : ' @' + scale + 'x q' + q;
    console.log(label ? ' rescaled' + label : '');
    const r = await page.evaluate(async ({ url, scale, q }) => {
        let img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = url; });
        if (scale !== 1) {
            const c = document.createElement('canvas');
            c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
            const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
            img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = c.toDataURL('image/jpeg', q); });
        }
        const calls = [];
        const orig = window.armyOcr;
        window.armyOcr = async (c, wl, psm, prep) => { const t = await orig(c, wl, psm, prep); calls.push({ w: c.width, h: c.height, wl, psm, prep, text: t }); return t; };
        const t0 = performance.now();
        const parsed = await parseArmyDetailImage(img);
        window.armyOcr = orig;
        await armyOcrTerminate();
        return { parsed, ocr: calls, ms: Math.round(performance.now() - t0), jpeg: scale !== 1 ? img.src : null };
    }, { url: '/screenshot-tests/army-detail/fixtures/' + fixture, scale, q });
    const refName = scale === 1 ? fixture : fixture.replace('.jpg', '@' + scale + 'q' + q + '.jpg');
    if (r.jpeg && dump) fs.writeFileSync(path.join(HERE, 'rescaled', refName), Buffer.from(r.jpeg.split(',')[1], 'base64'));
    delete r.jpeg;
    reference.fixtures[refName] = r;
    console.log('  parsed in ' + r.ms + ' ms');
    if (dump) console.log(JSON.stringify(r.parsed, null, 1));
    const exp = EXPECTED.fixtures[fixture], got = r.parsed;
    check('name', got.name === exp.name, got.name);
    if (exp.power != null) check('power', got.power === exp.power, String(got.power));
    for (const slot of Object.keys(exp.troops || {})) {
        const e = exp.troops[slot], g = got.troops[slot];
        if (!g) { check(slot + ' troop found', false); continue; }
        const bad = [];
        if (g.unit !== e.unit) bad.push('unit ' + g.unit);
        if (g.count !== e.count) bad.push('count ' + g.count);
        if (e.weaponElement && g.weaponElement !== e.weaponElement) bad.push('weapon el ' + g.weaponElement);
        if (e.armorElement && g.armorElement !== e.armorElement) bad.push('armor el ' + g.armorElement);
        for (const gs of Object.keys(e.gear || {})) {
            const eg = e.gear[gs], gg = g.gear[gs];
            if (!gg) { bad.push(gs + ' missing'); continue; }
            if (eg.icon && gg.icon !== eg.icon) bad.push(gs + ' icon ' + gg.icon);
            if (eg.lv != null && gg.lv !== eg.lv) bad.push(gs + ' lv ' + gg.lv);
        }
        check(slot + ' ' + e.unit + ' x' + e.count, !bad.length, bad.join('; '));
    }
    for (const slot of Object.keys(exp.champions || {})) {
        const e = exp.champions[slot], g = got.champions[slot];
        check(slot + ' champion ' + e.name, g && g.name === e.name && (e.level == null || g.level === e.level) && (e.stars == null || g.stars === e.stars),
            g ? g.name + ' lv ' + g.level + ' stars ' + g.stars : 'none');
    }
    for (const slot of Object.keys(exp.banners || {})) {
        const e = exp.banners[slot], g = got.banners[slot];
        check(slot + ' banner ' + e.icon, g && g.icon === e.icon && (e.lv == null || g.lv === e.lv), g ? g.icon + ' lv ' + g.lv : 'none');
    }
    const extraSlots = Object.keys(got.troops).filter(s => !(exp.troops || {})[s]);
    check('no troops beyond the expected slots', !extraSlots.length, extraSlots.join(', '));
  }
}
// ---- other screens are not taken for the detail screen ----
label = '';
console.log('screen detection');
for (const f of ['../army/fixtures/armies-list-icefire.jpg', '../resources/fixtures/resources-mined-traits.jpg', 'fixtures/army-detail-lorie-2.jpg']) {
    const isDetail = await page.evaluate(async url => {
        const img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = url; });
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        const r = await armyDetailLooksLike(c); await armyOcrTerminate(); return r;
    }, '/screenshot-tests/army-detail/' + f);
    const want = f.includes('army-detail');
    check(path.basename(f) + (want ? ' is' : ' is not') + ' an army detail screen', isDetail === want);
}

// ---- the import flow: both screenshots through the armies importer ----
label = '';
console.log('import flow');
try {
    const after = await page.evaluate(async (files) => {
        window.alert = () => {};
        window.confirm = () => true;
        localStorage.removeItem('ArmyTemplates'); localStorage.removeItem('ActiveArmyTemplate');
        loadArmyTemplates();
        for (const f of files) {
            const blob = await (await fetch('/screenshot-tests/army-detail/fixtures/' + f)).blob();
            await handleArmyImportFile(new File([blob], f, { type: 'image/jpeg' }));
        }
        const t = ArmyTemplates[ActiveArmyTemplate];
        return { templates: Object.keys(ArmyTemplates).length, armies: t ? t.armies : [], report: (document.getElementById('armyImportReport') || {}).innerText };
    }, Object.keys(EXPECTED.fixtures));
    const a = after.armies[0] || {};
    check('one army, named from the title', after.armies.length === 1 && a.name === "Lorie's Army", after.armies.map(x => x.name).join(', '));
    check('all 7 troops filled from the two screenshots', (a.troops || []).every(t => t.unitClass && t.count > 0), JSON.stringify((a.troops || []).map(t => t.unitClass + ' ' + t.count)));
    check('troop gear saved (21 pieces with levels)', (a.troops || []).reduce((n, t) => n + Object.keys(t.gear || {}).filter(k => t.gear[k].id && t.gear[k].lv).length, 0) === 21);
    check('4 champions', a.champions && ['Level25', 'Level40', 'Level60', 'Level80'].every(s => a.champions[s]), JSON.stringify(a.champions));
    check('2 banners with levels', a.banners && a.banners.Level45 && a.banners.Level45.Lv === 15 && a.banners.Level100 && a.banners.Level100.Lv === 16, JSON.stringify(a.banners));
    check('power', a.power === 193940000, String(a.power));
    check('report shown', /Updated "Lorie's Army"/.test(after.report || ''), (after.report || '').slice(0, 200));
} catch (e) { fail++; console.log('  FAIL import flow — ' + String(e.message || e).slice(0, 300)); }

if (dump) fs.writeFileSync(path.join(HERE, 'pwa-reference.json'), JSON.stringify(reference));
await browser.close();
server.close();
console.log(`\n${pass} PASS · ${fail} FAIL · 0 NOT RUN`);
process.exit(fail ? 1 : 0);
