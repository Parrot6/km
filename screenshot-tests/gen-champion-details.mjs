// Generates the Champion Inventory detail dataset (scripties/championDetails.js)
// from the packaged game-data extraction. NOT part of the app runtime: run
// by hand when the extraction changes.
//
//   node screenshot-tests/gen-champion-details.mjs [locJson] [bstJsonl]
//
// Inputs:
//   data/gamedata/heroes.jsonl            per-rank hero records (abilityId per rank)
//   data/gamedata/abilities-full.jsonl    per-rank ability records (locName, locDesc)
//   data/gamedata/champion-passives.json  passive slots 1-3 with per-rank amounts
//   data/gamedata/hero-levels.json        per-level hero records (`mods` = level bonuses)
//   data/gamedata/modifiers.json          mod.* records (displayType, locName fallback, sprite)
//   assets/PassiveIcons/*.webp            game icons for the mod/bst sprites (icon = file name)
//   locJson   en-US loc table, from the gamedata release zip:
//             extracted/loc-en-US/localization/kmdata.en-US.json
//             (names + .desc for the level-bonus mods, bst.* included)
//   bstJsonl  extracted/prototypes/bst.jsonl from the same zip (bst.* displayType)
//
// Output, keyed by champion id (the ChampionCosts ids):
//   ability:  { name, intro: [html per rank] | html, stats: [[line html, ...] per rank] }
//             The game's own ability text per rank (rank i at index i-1): intro is the
//             description, stats the "Charge: / Trigger: / Damage: ..." lines. Unity rich
//             text is converted to HTML (<color=#x> -> span, <b>/<i>/<br> kept).
//   passives: [ { slot, icon, name, desc, unlock, pct, amounts: [amount at rank unlock..25] } ]
//   levels:   [ { name, icon, desc, pct, amounts: [amount at level 1..40] } ]
// pct: the game shows the value as a percent (displayType "%"): amounts are
// fractions, 0.16 = +16%. Otherwise the amount is shown as a flat number (+60).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GD = path.join(ROOT, 'data/gamedata');
const locPath = process.argv[2];
const bstPath = process.argv[3];
if (!locPath || !bstPath) {
    console.error('usage: node screenshot-tests/gen-champion-details.mjs <kmdata.en-US.json> <bst.jsonl>  (both from the gamedata release zip)');
    process.exit(2);
}
const jsonl = f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const loc = JSON.parse(fs.readFileSync(locPath, 'utf8'));
const mods = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(GD, 'modifiers.json'), 'utf8')).map(m => [m.id, m]));
const bst = Object.fromEntries(jsonl(bstPath).map(m => [m.id, m]));
const abilities = Object.fromEntries(jsonl(path.join(GD, 'abilities-full.jsonl')).map(a => [a.id, a]));
const heroes = {};
for (const r of jsonl(path.join(GD, 'heroes.jsonl'))) (heroes[r.name] ||= {})[r.level] = r;
const levelRows = {};
for (const r of JSON.parse(fs.readFileSync(path.join(GD, 'hero-levels.json'), 'utf8'))) (levelRows[r.name] ||= {})[r.level] = r;
const passives = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(GD, 'champion-passives.json'), 'utf8')).map(r => [r.championId, r.passives]));

// The roster: the ids the inventory already knows.
const costsSrc = fs.readFileSync(path.join(ROOT, 'scripties/championCosts.js'), 'utf8');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(costsSrc.replace(/^var ChampionCosts/m, 'this.ChampionCosts'), ctx);
const ids = Object.keys(ctx.ChampionCosts);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Unity rich text -> safe HTML: escape everything, then re-open the tags we allow.
function rich(s) {
    let h = esc(String(s || '').trim());
    h = h.replace(/&lt;color=(#[0-9a-fA-F]{3,8})&gt;/g, '<span style="color:$1">').replace(/&lt;\/color&gt;/g, '</span>');
    h = h.replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>').replace(/&lt;br\s*\/?&gt;/g, '<br>');
    h = h.replace(/&lt;\/?[a-z]+(=[^&]*)?&gt;/gi, ''); // any other rich-text tag
    return h;
}
// Game icon for a passive / level-bonus mod: its sprite, when the file was
// extracted to assets/PassiveIcons/ (<sprite lowercased>.webp).
const passiveIconFiles = new Set(fs.readdirSync(path.join(ROOT, 'assets/PassiveIcons')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));
const iconOf = id => { const s = ((mods[id] || bst[id] || {}).sprite || '').toLowerCase(); return passiveIconFiles.has(s) ? s : undefined; };
const isPct = id => ((mods[id] || bst[id] || {}).displayType === '%');
const nameOf = id => loc[id] || (mods[id] || {}).locName || id;
const descOf = id => loc[id + '.desc'] || '';
const r4 = v => Math.round(v * 10000) / 10000;

const out = {};
let noAbility = 0;
for (const id of ids) {
    const d = {};
    const ranks = heroes[id] || {};
    const descs = [];
    let abName = '';
    for (let n = 1; n <= 25; n++) {
        const a = abilities[(ranks[n] || {}).abilityId];
        if (!a || !a.locDesc) { descs.length = 0; break; }
        abName = a.locName;
        descs.push(rich(a.locDesc));
    }
    if (descs.length === 25) {
        // The stat list is the last <br><br>-separated block; the rest is the description.
        const intro = [], stats = [];
        for (const h of descs) {
            const k = h.lastIndexOf('<br><br>');
            const head = k >= 0 ? h.slice(0, k) : h, tail = k >= 0 ? h.slice(k + 8) : '';
            const lines = tail.split('<br>').map(s => s.trim()).filter(Boolean);
            const looksLikeStats = lines.length && lines.every(l => /:/.test(l));
            intro.push(looksLikeStats ? head.trim() : h.trim());
            stats.push(looksLikeStats ? lines : []);
        }
        d.ability = { name: abName, intro: intro.every(x => x === intro[0]) ? intro[0] : intro, stats };
    } else noAbility++;

    d.passives = (passives[id] || []).filter(Boolean).map(p => ({
        slot: p.slot, icon: iconOf(p.passiveId), name: p.name || nameOf(p.passiveId), desc: rich(p.description || descOf(p.passiveId)),
        unlock: p.unlockRank, pct: isPct(p.passiveId),
        amounts: p.ranks.map(x => r4(x.amount))
    }));
    for (const p of d.passives) {
        if (p.amounts.length !== 26 - p.unlock) throw new Error(id + ': passive ' + p.name + ' does not cover rank ' + p.unlock + '..25');
    }

    const lvName = (ranks[1] || {}).levelName || ('level.' + id);
    const lv = levelRows[lvName] || {};
    const keys = [];
    for (let n = 1; n <= 40; n++) for (const k of Object.keys((lv[n] || {}).mods || {})) if (!keys.includes(k)) keys.push(k);
    d.levels = keys.map(k => ({
        name: nameOf(k), icon: iconOf(k), desc: rich(descOf(k)), pct: isPct(k),
        amounts: Array.from({ length: 40 }, (_, i) => r4(((lv[i + 1] || {}).mods || {})[k] || 0))
    }));
    out[id] = d;
}

const header = '/* GENERATED by screenshot-tests/gen-champion-details.mjs — do not hand-edit.\n'
    + '   Champion Inventory detail panel: per-rank ability text, passive amounts by\n'
    + '   rank and level-bonus amounts by level, from the game-data extraction. */\n';
fs.writeFileSync(path.join(ROOT, 'scripties/championDetails.js'), header + 'var ChampionDetails = ' + JSON.stringify(out) + ';\n');
console.log('wrote', ids.length, 'champions;', noAbility, 'without an ability;',
    fs.statSync(path.join(ROOT, 'scripties/championDetails.js')).size, 'bytes');
