// Breeding score inherit-chance model suite (Nobles Rank popup).
//
// Composes the REAL app (index.html in headless Chromium, real
// noblesController.js + multiSimController.js); only the network is
// stubbed. Checks, against independent arithmetic:
//   VALUE    Compare All Breeding Score = log10(E[10^IT x trait value]).
//   CLASSIC  Compare All Classic Score (the old Breeding Score): avg of the max
//            roll and the flat-7.5% average roll.
//   RECORDED same formula (avg of max roll and average roll), the
//            average roll = sum(trait score x inherit chance), the
//            chance from the trait's rarity (TraitRecordedRates), a
//            trait both parents carry rolled once per parent; Avg IT
//            Baby = sum of chances.
//   SUITOR   a suitor's score has no chance term, so it is the same in
//            both models; its Avg IT Baby uses the Recorded chances.
//   MODEL    the popup select switches the model, it is saved
//            (kmBreedingModel) and the Multi-Simulator shares it.
//   OTHER    'Other' category entries (Inbred ...) never roll under
//            Recorded.
//   TOPIT    experimental Top IT Score = log10(sum P(k) x 10^k) over the
//            exact inherited-count distribution; ranks every scored
//            pair; upgrade/swap rows name their Unique/Matching and
//            per-IT odds changes.
//
// Run:
//   npm i --prefix /tmp/rbdeps jquery@3.5.1 underscore@1.13.6 backbone@1.5.0 chart.js@2.9.4   # once
//   RB_DEPS=/tmp/rbdeps/node_modules node screenshot-tests/breeding/run.mjs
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
const LIBS = {
    jquery: path.join(DEPS, 'jquery', 'dist/jquery.min.js'),
    underscore: path.join(DEPS, 'underscore', 'underscore-umd-min.js'),
    backbone: path.join(DEPS, 'backbone', 'backbone.js'),
    chartjs: path.join(DEPS, 'chart.js', 'dist/Chart.js')
};
for (const [k, f] of Object.entries(LIBS)) {
    if (!fs.existsSync(f)) { console.log('NOT RUN — missing ' + k + ' at ' + f + ' (set RB_DEPS)'); process.exit(2); }
}

let failures = 0, passes = 0;
function check(name, ok, detail) {
    if (ok) { passes++; console.log('  PASS', name); }
    else { failures++; console.log('  FAIL', name, detail ? '— ' + detail : ''); }
}
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const near3 = (a, b) => Math.abs(a - b) <= 0.0006; // values shown with toFixed(3)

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

async function newPage(seeds) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 900 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.route('**/*', async (route) => {
        const url = route.request().url();
        if (url.startsWith('http://localhost')) return route.continue();
        if (url.includes('/jquery')) return route.fulfill({ path: LIBS.jquery, contentType: 'text/javascript' });
        if (url.includes('underscore')) return route.fulfill({ path: LIBS.underscore, contentType: 'text/javascript' });
        if (url.includes('backbone')) return route.fulfill({ path: LIBS.backbone, contentType: 'text/javascript' });
        if (url.includes('Chart.js/2.9.4')) return route.fulfill({ path: LIBS.chartjs, contentType: 'text/javascript' });
        if (url.includes('parrot6.com/KM/')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
        return route.fulfill({ status: 200, body: '', contentType: 'text/javascript' });
    });
    await page.addInitScript((s) => {
        if (sessionStorage.getItem('bsSeeded')) return;
        sessionStorage.setItem('bsSeeded', '1');
        localStorage.setItem('playerNameInput', 'Tester');
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }, seeds);
    page.on('pageerror', e => { if (process.env.RB_DEBUG) console.log('  PAGEERROR:', String(e.stack).slice(0, 600)); });
    await page.goto('http://localhost:' + PORT + '/index.html#nobles', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof rankNobles === 'function' && typeof multiSimRecordedChance === 'function'
        && typeof TraitList !== 'undefined', null, { timeout: 20000 });
    return { ctx, page };
}

const mk = (name, gender, inh, inn) => ({ Name: name, UUID: 'u-' + name, Tier: 'Legendary', Level: 10, Role: 'Captain', Gender: gender, TalentRank: 1,
    OnlineTags: { Online: false, Trade: false, Free: false, Showoff: true, Imported: false, Alliance: false },
    InheretedTraits: Object.fromEntries(inh.map(t => [t, {}])), InnateTraits: Object.fromEntries((inn || []).map(t => [t, {}])) });

// Pick real trait ids that score under Rank Combat: one Legendary,
// one Normal (different lines so the pair has no accidental match).
const probe = await newPage({});
const picks = await probe.page.evaluate(() => {
    const src = NobleFilterEfficiencies.Combat;
    const scores = (t) => (t.TraitAbilityList || []).some(a => src[a.EffectType] > 0 && parseInt(a.EffectMultiplier) > 0);
    const out = {};
    for (const id in TraitList) {
        const t = TraitList[id];
        if (!t || (t.Catagory && t.Catagory.includes && t.Catagory.includes('Other'))) continue;
        if (!scores(t)) continue;
        if (t.Tier === TierQualityNumerical.Legendary && !out.leg) out.leg = id;
    }
    for (const id in TraitList) {
        const t = TraitList[id];
        if (!t || (t.Catagory && t.Catagory.includes && t.Catagory.includes('Other'))) continue;
        if (!scores(t)) continue;
        if (t.Tier === TierQualityNumerical.Normal && !out.norm && TraitList[out.leg].Name !== t.Name) out.norm = id;
    }
    // A trait worth 0 under Rank Combat (e.g. a Trading/Exploring line).
    for (const id in TraitList) {
        const t = TraitList[id];
        if (!t || (t.Catagory && t.Catagory.includes && t.Catagory.includes('Other'))) continue;
        if (traitIsNonInheritable(id, t) || scores(t) || !(t.TraitAbilityList || []).length) continue;
        if (t.Tier === TierQualityNumerical.Legendary && !out.zero) out.zero = id;
    }
    const inbred = Object.keys(TraitList).find(id => /^Inbred/.test(id));
    return Object.assign(out, { inbred, rates: TraitRecordedRates });
});
await probe.ctx.close();
console.log('  traits:', picks.leg, picks.norm, picks.inbred, picks.zero);
check('SETUP: found a Legendary and a Normal Combat trait', !!picks.leg && !!picks.norm);
check('SETUP: baseline rates are the recorded baseline', picks.rates[0] === 0.09 && picks.rates[1] === 0.09 && picks.rates[2] === 0.08 && picks.rates[3] === 0.07 && picks.rates[4] === 0.07);

// A (male): Leg.  B (female): Norm.  C (female): Leg.  D (female): Leg + Inbred.
const roster = { A: mk('A', 'Male', [picks.leg]), B: mk('B', 'Female', [picks.norm]), C: mk('C', 'Female', [picks.leg]),
    D: mk('D', 'Female', [picks.leg], picks.inbred ? [picks.inbred] : []),
    E: mk('E', 'Female', [picks.leg, picks.zero]) };

async function compareAll(page, model) {
    return page.evaluate((model) => {
        setBreedingModelPref(model);
        nobleView.rankCategory = 'Combat'; nobleView.compareAll = true; nobleView.rankMetric = 'Classic Score';
        SelectedSuitor = null;
        drawNobles();
        const out = {};
        NoblesByRank.forEach(e => {
            const k = [e.name, e.name2].sort().join('x');
            out[k] = { score: parseFloat(e.breakdown['Classic Score'].score), bs: parseFloat(e.score), value: parseFloat(e.breakdown['Top IT Value'].score), total: parseFloat(e.breakdown['Score Total'].score), avgIt: parseFloat(e.breakdown['Avg IT Baby'].score),
                uniq: e.breakdown['Unique Traits'].score };
        });
        out.summary = nobleRankSummaryText();
        return out;
    }, model);
}

console.log('CLASSIC / RECORDED: Compare All');
{
    const { ctx, page } = await newPage({ Nobles: roster });
    const cl = await compareAll(page, 'classic');
    const AB = cl.AxB, AC = cl.AxC;
    check('CLASSIC: both pairs ranked', !!AB && !!AC, JSON.stringify(Object.keys(cl)));
    const sLeg = AC.total;                // shared trait: halves on both sides = full once
    const sNorm = AB.total - sLeg;
    check('CLASSIC: score is avg of max roll and flat average roll', near(AB.score, (AB.total + AB.total / AB.uniq * AB.avgIt) / 2), AB.score);
    const rec = await compareAll(page, 'recorded');
    const r = picks.rates;
    const expAB = sLeg * r[3] + sNorm * r[0];
    const pShared = 1 - (1 - r[3]) * (1 - r[3]);
    const expAC = sLeg * pShared;
    const scAB = (AB.total + expAB) / 2, scAC = (AC.total + expAC) / 2;
    check('RECORDED: A×B = (max roll + Leg×7% + Normal×9%) / 2', near3(rec.AxB.score, scAB), rec.AxB.score + ' vs ' + scAB);
    check('RECORDED: shared trait rolls once per parent (1-(1-p)^2)', near3(rec.AxC.score, scAC), rec.AxC.score + ' vs ' + scAC);
    check('RECORDED: same scale as Classic (within 10%)', Math.abs(rec.AxB.score / AB.score - 1) < 0.1, rec.AxB.score + ' vs ' + AB.score);
    check('RECORDED: Avg IT Baby = sum of chances (A×B)', near(rec.AxB.avgIt, Number((r[3] + r[0]).toFixed(3))), rec.AxB.avgIt);
    check('RECORDED: shared trait Avg IT Baby (A×C)', near(rec.AxC.avgIt, Number(pShared.toFixed(3))), rec.AxC.avgIt);
    check('OTHER: Inbred never rolls under Recorded (A×D average roll = A×C)', near(rec.AxD.avgIt, rec.AxC.avgIt) && near3(rec.AxD.score, (rec.AxD.total + expAC) / 2), JSON.stringify(rec.AxD));
    check('RECORDED: summary line names the model', /Recorded chances/.test(rec.summary), rec.summary);
    check('CLASSIC: summary line unchanged', /avg of max roll/.test(cl.summary), cl.summary);

    console.log('VALUE: Breeding Score = value-weighted Top IT');
    {
        const p = 0.075, m = 1 + 9 * p;
        const expBS_AB = 2 * Math.log10(m) + Math.log10((sLeg + sNorm) * 10 * p / m);
        const q = 1 - (1 - p) * (1 - p), mq = 1 + 9 * q;
        const expBS_AC = Math.log10(mq) + Math.log10(sLeg * 10 * q / mq);
        check('VALUE: A×B = log10(E[10^IT]) + log10(sum v·10p/(1+9p))', near3(AB.bs, expBS_AB), AB.bs + ' vs ' + expBS_AB);
        check('VALUE: shared trait uses its two-roll chance (A×C)', near3(AC.bs, expBS_AC), AC.bs + ' vs ' + expBS_AC);
        check('VALUE: Top IT Value shown (A×B)', Math.abs(AB.value - (sLeg + sNorm) * 10 * p / m) <= 0.06, AB.value);
        // Brute force over all 4 babies of A×B: E[10^k · V]
        let e = 0;
        for (const a of [0, 1]) for (const b of [0, 1]) {
            const pr = (a ? p : 1 - p) * (b ? p : 1 - p);
            e += pr * Math.pow(10, a + b) * (a * sLeg + b * sNorm);
        }
        check('VALUE: closed form equals brute force E[10^IT x V]', near3(AB.bs, Math.log10(e)), AB.bs + ' vs ' + Math.log10(e));
        // A trait worth 0 in the ranked category adds no IT weight
        // (Parrot6, 2026-12-20: Merchant x Explorer ranked high for
        // Trading on the Explorer's IT possibilities alone).
        check('VALUE: a 0-value trait adds nothing (A×E = A×C)', !!picks.zero && near3(cl.AxE.bs, AC.bs), JSON.stringify([picks.zero, cl.AxE, AC.bs]));
        const bsSummary = await page.evaluate(() => { nobleView.rankMetric = 'Breeding Score'; return nobleRankSummaryText(); });
        check('VALUE: summary line names value-weighted Top IT', /value-weighted Top IT/.test(bsSummary), bsSummary);
    }

    console.log('SUITOR');
    const suFor = (model) => page.evaluate((model) => {
        setBreedingModelPref(model);
        nobleView.compareAll = false; nobleView.rankCategory = 'Combat';
        SelectedSuitor = Nobles['A'];
        drawNobles();
        const o = {};
        NoblesByRank.forEach(e => { if (e.breakdown) o[e.name] = { score: parseFloat(e.score), avgIt: parseFloat(e.breakdown['Avg IT Baby'].score) }; });
        SelectedSuitor = null;
        return o;
    }, model);
    const suC = await suFor('classic'), suR = await suFor('recorded');
    check('SUITOR: score is the same in both models', near(suC.B.score, suR.B.score) && near(suC.C.score, suR.C.score), JSON.stringify([suC, suR]));
    check('SUITOR: Avg IT Baby uses Recorded chances', near3(suR.B.avgIt, r[3] + r[0]) && near3(suR.C.avgIt, pShared), JSON.stringify(suR));

    console.log('MODEL: popup select, saved, shared');
    const ui = await page.evaluate(() => {
        setBreedingModelPref('classic');
        nobleView.rankCategory = 'Combat'; nobleView.compareAll = true; nobleView.rankMetric = 'Classic Score';
        drawNobles();
        toggleNobleRankPop();
        const block = document.getElementById('nobleRankModelBlock');
        const sel = document.getElementById('nobleRankModelSelect');
        const shownClassic = block.style.display !== 'none' && sel.value === 'classic';
        const noteHiddenClassic = document.getElementById('nobleModelNote').style.display === 'none';
        sel.value = 'recorded';
        sel.onchange();
        return { shownClassic, noteHiddenClassic, model: multiSimModel, saved: localStorage.getItem('kmBreedingModel'),
            noteShown: document.getElementById('nobleModelNote').style.display !== 'none',
            summary: document.querySelector('#NobleHolder .row').innerText };
    });
    check('MODEL: select shows under Compare All, Classic by default', ui.shownClassic && ui.noteHiddenClassic);
    check('MODEL: choosing Recorded switches and saves it', ui.model === 'recorded' && ui.saved === 'recorded', JSON.stringify(ui));
    check('MODEL: rates note shows under Recorded', ui.noteShown);
    check('MODEL: ranked list redraws under Recorded', /Recorded chances/.test(ui.summary), ui.summary);
    const hidden = await page.evaluate(() => {
        nobleView.compareAll = false; SelectedSuitor = null; renderNobleRankPop();
        return document.getElementById('nobleRankModelBlock').style.display === 'none';
    });
    check('MODEL: hidden for a plain singles ranking', hidden);
    await ctx.close();
    const again = await newPage({ Nobles: roster, kmBreedingModel: 'recorded' });
    const persisted = await again.page.evaluate(() => multiSimModel);
    check('MODEL: saved choice is restored on load (Multi-Simulator shares it)', persisted === 'recorded', persisted);
    const other = await again.page.evaluate(() => multiSimRecordedParent(Nobles['D']).map(e => e.id));
    check('OTHER: multiSimRecordedParent skips Inbred', picks.inbred ? other.indexOf(picks.inbred) < 0 && other.length === 1 : true, JSON.stringify(other));
    await again.ctx.close();
}

console.log('TOPIT: experimental score and upgrade breakdown');
{
    const { ctx, page } = await newPage({ Nobles: roster, kmBreedingModel: 'classic' });
    const res = await page.evaluate(() => {
        setBreedingModelPref('classic');
        nobleView.rankCategory = 'Combat'; nobleView.compareAll = true; nobleView.rankMetric = 'Top IT Score';
        SelectedSuitor = null;
        drawNobles();
        renderNobleRankPop();
        const out = { rows: {} };
        NoblesByRank.forEach(e => {
            const k = [e.name, e.name2].sort().join('x');
            out.rows[k] = { top: parseFloat(e.breakdown['Top IT Score'].score), odds: e.breakdown['Top IT Odds'].score };
        });
        out.order = NoblesByRank.map(e => parseFloat(e.breakdown['Top IT Score'].score));
        out.topTenth = rankMetricUsesTopTenth();
        out.noteShown = document.getElementById('nobleTopItNote').style.display !== 'none';
        out.tenthNoteHidden = document.getElementById('nobleMetricNote').style.display === 'none';
        out.summary = nobleRankSummaryText();
        out.listed = document.querySelectorAll('#NobleHolder .noblePairRow').length;
        out.pairs = NoblesByRank.length;
        // Exponential weighting: same 1-in-10,000 chance one IT higher
        // must weigh 10x more.
        const w = (d) => { let s = 0; d.forEach((p, k) => s += p * Math.pow(TopItBase, k)); return s; };
        out.w8 = w([0, 0, 0, 0, 0, 0, 0, 0, 1e-4]); out.w9 = w([0, 0, 0, 0, 0, 0, 0, 0, 0, 1e-4]);
        // Upgrade breakdown: a Legendary carried by both nobles, upgraded
        // on one side to its Mythical line.
        let legId = null;
        for (const id in TraitList) {
            const t = TraitList[id];
            if (t && t.Tier === TierQualityNumerical.Legendary && TraitList[id.replace('Legendary', 'Mythical')]) { legId = id; break; }
        }
        const mythId = legId.replace('Legendary', 'Mythical');
        const X = { InheretedTraits: { [legId]: TraitList[legId] }, InnateTraits: {} };
        const Y = { InheretedTraits: { [legId]: TraitList[legId] }, InnateTraits: {} };
        out.effect = pairChangeEffect(X, Y, TraitList[legId], TraitList[mythId]);
        out.chg = [itOddsChangeText(1e-4, 1.3e-4), itOddsChangeText(1e-4, 0.91e-4), itOddsChangeText(1e-4, 2.4e-4), itOddsChangeText(1e-4, 1.002e-4), itOddsChangeText(0, 1e-5)];
        out.noMythic = NoblesByRank.every(e => !('Mythic Total' in e.breakdown) && !('Avg Mythic' in e.breakdown)) && Object.values(ResultsFilterOptions).indexOf('Mythic Total') < 0;
        out.fmt = [formatOneIn(3.27), formatOneIn(2345), formatOneIn(31234), formatOneIn(4.1e6)];
        return out;
    });
    const p = 0.075;
    const dAB = [(1 - p) * (1 - p), 2 * p * (1 - p), p * p];
    const expAB = Math.log10(dAB[0] + dAB[1] * 10 + dAB[2] * 100);
    const q = 1 - Math.pow(1 - p, 2); // A×C: one shared trait, two rolls
    const expAC = Math.log10((1 - q) + q * 10);
    check('TOPIT: A×B = log10(sum P(k)·10^k) over the 7.5% count distribution', near3(res.rows.AxB.top, expAB), res.rows.AxB.top + ' vs ' + expAB);
    check('TOPIT: shared trait rolls once per parent (A×C)', near3(res.rows.AxC.top, expAC), res.rows.AxC.top + ' vs ' + expAC);
    check('TOPIT: 1-in-10,000 at 9 IT weighs 10x the same chance at 8 IT', near(res.w9, 10 * res.w8));
    check('TOPIT: ranked list is ordered by Top IT Score', res.order.every((v, i) => i === 0 || res.order[i - 1] >= v), JSON.stringify(res.order));
    check('TOPIT: every scored pair is considered (no top-10% cut)', !res.topTenth && res.listed === res.pairs && res.tenthNoteHidden, JSON.stringify(res));
    check('TOPIT: experimental note shows', res.noteShown);
    check('TOPIT: summary line names it', /experimental/.test(res.summary), res.summary);
    check('TOPIT: odds line lists the top IT tails', /^1\+ IT 1 in \d/.test(res.rows.AxB.odds) && /2\+ IT 1 in 178$/.test(res.rows.AxB.odds), res.rows.AxB.odds);
    check('TOPIT: 1-in-N formatting', JSON.stringify(res.fmt) === JSON.stringify(['3.3', '2.3k', '31k', '4.1M']), JSON.stringify(res.fmt));
    check('BREAKDOWN: upgrading a shared Legendary reads Unique +1, Matching -1 and the per-IT odds change',
        res.effect.text === 'Unique Traits +1, Matching -1 · 2+ IT new' && !res.effect.worse, JSON.stringify(res.effect));
    check('BREAKDOWN: odds change wording', JSON.stringify(res.chg) === JSON.stringify(['+30%', '-9%', 'x2.4', '', 'new']), JSON.stringify(res.chg));
    check('STATS: Mythic Total / Avg Mythic are gone from the pair stats and the metric list', res.noMythic, '');
    await ctx.close();
}

await browser.close();
server.close();
console.log((failures ? 'FAILED' : 'PASSED') + ' — ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
