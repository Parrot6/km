// Generates scripties/buildingData.js — the Building Cost Calculator's data
// (scripties/buildingCostsController.js) — from the Kingdom Maker build
// extraction. NOT part of the app runtime: run
// manually when the extraction is refreshed.
//
//   node screenshot-tests/gen-building-costs.mjs [extractedDir]
//
// extractedDir defaults to the repo's data/gamedata/ (the committed
// extraction package; it is never deployed, so its data reaches the app
// only through generated files like this one).
// Source: <extractedDir>/buildings.json (playerBuildable lines only), plus
// <extractedDir>/research-tree.json to name research prerequisites.
//
// Besides costs, each level carries:
//   time  = base build time in seconds (queuerate rmod default, or exact)
//   power = the building's power AT that level (absolute, not a delta)
//   req   = prerequisites other than the Keep, as display strings
//           ("3x Watchtower 9", "Research: Advanced Training I",
//           "Alliance Temple role"); the Keep requirement stays in keepLevel.
//   pre   = the game's building prerequisites (Keep included) as
//           [appKey, level] or [appKey, level, howMany] — see preReqs().
// buildingInfo gives each app key its in-game name and menu category.
// Cost resolution mirrors ~/workspace/km-gamedata/tools/costs.py exactly:
// a plain number is EXACT; a "formula:ceil(rmod(source,'buildcost',N))" (or
// 'buildcostadv') value resolves to its rmod DEFAULT argument N — the game's
// shipped base cost before runtime modifiers (research / traits / events).
// Any other formula shape is reported as UNRESOLVABLE and aborts the run
// rather than being guessed.
//
// Game resource -> calculator schema (the schema is fixed by
// the calculator and must not change):
//   stone                    -> stone
//   mat.metal.a.1 / a.2      -> common / uncommon with metalType 'bronze'
//   mat.metal.b.1 / b.2      -> common / uncommon with metalType 'iron'
//   mat.metal.c.1 / c.2      -> common / uncommon with metalType 'steel'
//   mat.ally.bld.1 / 2 / 3   -> brick / block / slab   (Temple Brick/Block/Slab)
//   mat.dragon.egg.token     -> dragonEgg              (Dragon Lair level 19)
//   mat.feb2024.invasiontower-> enchantedMaterials     (Defense Outpost 11+)
//   dungeon.building.key     -> dungeonKey             (Tavern)
// The totals renderer capitalises any other key and displays it as text, so
// the three special resources above render as "DragonEgg: ", etc.
//
// keepLevel = the Keep level in the record's req (bld.kp.N) — the Keep level
// the game requires for that upgrade — or the building's own level where the
// game lists no Keep prerequisite. (The calculator never reads keepLevel; it
// is carried for parity with the old hand-maintained data.)
//
// count (Housing / Platform / WatchTower only) is NOT a cost; it is the
// number of buildings of that type allowed at that Keep level, from the
// player city records (<extractedDir>/player-city.json, ct.plc.N `max`).
// The calculator skips count when totalling.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || path.join(repoRoot, 'data', 'gamedata');
const outPath = path.join(repoRoot, 'scripties', 'buildingData.js');

const load = (f) => JSON.parse(fs.readFileSync(path.join(extractedDir, f), 'utf8'));

// --- formula resolution (mirror of km-gamedata/tools/costs.py) -------------
const RMOD = /(?:r?mod)\(source,'[^']+',(-?[\d.]+)\)/;
function resolveCost(value) {
    if (typeof value === 'number') return { n: value, kind: 'exact' };
    if (typeof value === 'string' && value.startsWith('formula:')) {
        const m = value.replace(/\s+/g, '').match(RMOD);
        if (m) return { n: parseFloat(m[1]), kind: 'base' };
    }
    return { n: null, kind: 'unresolvable' };
}

// --- app key -> game line, in the old file's key order ----------------------
const LINE_MAP = [
    ['Academy', 'bld.acad'],
    ['Archery', 'bld.arch'],
    ['Barracks', 'bld.barr'],
    ['Blacksmith', 'bld.blks'],
    ['DragonLair', 'bld.lair'],
    ['Farm', 'bld.frm'],
    ['HallOfTitans', 'bld.titan'],
    ['Housing', 'bld.hou'],
    ['Keep', 'bld.kp'],
    ['Platform', 'bld.plt'],
    ['Sawmill', 'bld.saw'],
    ['SeigeFactory', 'bld.sgfc'],
    ['Stables', 'bld.stbl'],
    ['StoneMason', 'bld.msn'],
    ['WatchTower', 'bld.wt'],
    ['Temple', 'bld.temple'],
    // Player-buildable lines the old hand data never had:
    ['Tavern', 'bld.dungeon'],
    ['FieldPlot', 'bld.plo.fld'],
    ['DefenseOutpost', 'bld.wt.night'],
];
const METAL = { a: 'bronze', b: 'iron', c: 'steel' };
// count tables, keyed by keepLevel (see header note): the player city's
// per-Keep-level caps (player-city.json, ct.plc.N `max`)
const CITY = load('player-city.json');
const capAt = (line) => (kl) => (CITY.find(c => c.level === kl) || CITY[CITY.length - 1]).max[line];
const COUNT_FN = {
    Housing: capAt('bld.hou'),
    Platform: capAt('bld.plt'),
    WatchTower: capAt('bld.wt'),
};
const FIELD_ORDER = ['keepLevel', 'stone', 'common', 'metalType', 'uncommon', 'brick', 'block', 'slab', 'dragonEgg', 'enchantedMaterials', 'dungeonKey', 'count', 'time', 'power', 'req', 'pre'];
const COST_KEYS = ['stone', 'common', 'uncommon', 'metalType', 'brick', 'block', 'slab', 'dragonEgg', 'enchantedMaterials', 'dungeonKey'];

// --- build entries -----------------------------------------------------------
const buildings = load('buildings.json');
const researchNodes = {};
for (const n of load('research-tree.json').nodes) researchNodes[n.id] = n;
const lineName = {};
for (const b of buildings) if (b.playerBuildable && b.locName) lineName[b.name] = b.locName;
function reqStrings(b, problems) {
    const counts = new Map();
    for (const r of b.req || []) {
        if (/^bld\.kp\.\d+$/.test(r)) continue; // carried as keepLevel
        counts.set(r, (counts.get(r) || 0) + 1);
    }
    const out = [];
    for (const [r, n] of counts) {
        let m;
        if ((m = /^(bld\..+)\.(\d+)$/.exec(r)) && lineName[m[1]]) {
            out.push((n > 1 ? n + 'x ' : '') + lineName[m[1]] + ' ' + m[2]);
        } else if ((m = /^(re\..+)\.(\d+)$/.exec(r)) && researchNodes[m[1]]) {
            const node = researchNodes[m[1]];
            out.push('Research: ' + node.name + ((node.maxLevel || 1) > 1 ? ' Lv ' + m[2] : ''));
        } else if (r === 'ally.role.temple') {
            out.push('Alliance Temple role');
        } else {
            problems.push(`${b.id}: unknown prerequisite ${r}`);
        }
    }
    return out;
}
// pre = the building prerequisites (Keep included) as app keys, exactly as
// the game lists them: [key, level] or [key, level, howMany] — e.g.
// ['WatchTower', 9, 3] = three Watchtowers at level 9 or higher. The
// calculator rolls these into target costs and the build order. Unlike
// keepLevel, a level with no Keep prerequisite in the game has no Keep entry.
const appKeyOfLine = Object.fromEntries(LINE_MAP.map(([k, l]) => [l, k]));
function preReqs(b) {
    const counts = new Map();
    for (const r of b.req || []) {
        const m = /^(bld\..+)\.(\d+)$/.exec(r);
        if (!m || !appKeyOfLine[m[1]]) continue;
        const id = appKeyOfLine[m[1]] + '|' + m[2];
        counts.set(id, (counts.get(id) || 0) + 1);
    }
    return [...counts].map(([id, n]) => {
        const [k, lv] = id.split('|');
        return n > 1 ? [k, parseInt(lv, 10), n] : [k, parseInt(lv, 10)];
    });
}
const lines = {};
for (const b of buildings) if (b.playerBuildable) (lines[b.name] ||= []).push(b);
for (const n in lines) lines[n].sort((a, b) => a.level - b.level);

const problems = [];
const newData = {};
const kindCounts = {}; // appKey -> {exact, base}
for (const [appKey, line] of LINE_MAP) {
    const rows = lines[line];
    if (!rows) { problems.push(`line ${line} for ${appKey} not found / not player-buildable`); continue; }
    rows.forEach((b, i) => {
        if (b.level !== i + 1) problems.push(`${b.id}: level ${b.level} at position ${i + 1} (levels not contiguous from 1)`);
    });
    kindCounts[appKey] = { exact: 0, base: 0 };
    newData[appKey] = rows.map((b) => {
        const kpReq = (b.req || []).map(r => /^bld\.kp\.(\d+)$/.exec(r)).find(Boolean);
        const e = { keepLevel: kpReq ? parseInt(kpReq[1], 10) : b.level };
        const t = resolveCost(b.time);
        if (t.n === null) problems.push(`${b.id}: unresolvable time ${JSON.stringify(b.time)}`);
        else e.time = Math.ceil(t.n);
        e.power = b.power || 0;
        const rq = reqStrings(b, problems);
        if (rq.length) e.req = rq;
        const pr = preReqs(b);
        if (pr.length) e.pre = pr;
        for (const [res, v] of Object.entries(b.cost || {})) {
            const { n, kind } = resolveCost(v);
            if (n === null) { problems.push(`${b.id}: unresolvable cost ${res} = ${JSON.stringify(v)}`); continue; }
            if (!Number.isInteger(n)) problems.push(`${b.id}: non-integer cost ${res} = ${n}`);
            kindCounts[appKey][kind]++;
            if (res === 'stone') e.stone = n;
            else if (res === 'mat.ally.bld.1') e.brick = n;
            else if (res === 'mat.ally.bld.2') e.block = n;
            else if (res === 'mat.ally.bld.3') e.slab = n;
            else if (res === 'mat.dragon.egg.token') e.dragonEgg = n;
            else if (res === 'mat.feb2024.invasiontower') e.enchantedMaterials = n;
            else if (res === 'dungeon.building.key') e.dungeonKey = n;
            else {
                const m = /^mat\.metal\.([abc])\.([12])$/.exec(res);
                if (m) {
                    const mt = METAL[m[1]];
                    if (e.metalType && e.metalType !== mt) problems.push(b.id + ': two metal tiers in one level (' + e.metalType + ' + ' + mt + ') - schema holds one');
                    e.metalType = mt;
                    e[m[2] === '1' ? 'common' : 'uncommon'] = n;
                } else problems.push(`${b.id}: unknown cost resource ${res}`);
            }
        }
        if (appKey === 'Temple') { // old Temple style: all three keys always present
            e.brick ??= 0; e.block ??= 0; e.slab ??= 0;
        }
        if (COUNT_FN[appKey]) e.count = COUNT_FN[appKey](e.keepLevel);
        return e;
    });
}
const mappedLines = new Set(LINE_MAP.map(([, l]) => l));
for (const n of Object.keys(lines)) if (!mappedLines.has(n)) problems.push(`player-buildable line ${n} has no app mapping`);

if (problems.length) {
    console.error('PROBLEMS — buildingData.js NOT written:');
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
}

// --- diff against the current file -------------------------------------------
let oldData = null;
if (fs.existsSync(outPath)) {
    oldData = new Function(fs.readFileSync(outPath, 'utf8') + '; return buildingData;')();
}
const norm = (e) => {
    const o = {};
    for (const k of COST_KEYS) if (e[k] !== undefined && e[k] !== 0) o[k] = e[k];
    return o;
};
let totChanged = 0, totUnchanged = 0, totNewLevels = 0;
console.log('=== building cost diff (old hand data -> extraction) ===');
for (const [appKey] of LINE_MAP) {
    const rows = newData[appKey];
    const old = oldData?.[appKey];
    if (!old) { console.log(`${appKey}: NEW BUILDING (${rows.length} levels)`); totNewLevels += rows.length; continue; }
    let ch = 0, un = 0, klCh = 0; const chLv = [];
    rows.forEach((e, i) => {
        const o = old[i];
        if (!o) { totNewLevels++; chLv.push(e.keepLevel && (i + 1) + '*'); return; }
        if (JSON.stringify(norm(o)) === JSON.stringify(norm(e))) un++; else { ch++; chLv.push(i + 1); }
        if (o.keepLevel !== e.keepLevel) klCh++;
    });
    totChanged += ch; totUnchanged += un;
    console.log(`${appKey}: ${rows.length} levels, costs changed=${ch} [${chLv.join(',')}] unchanged=${un}` + (klCh ? `, keepLevel corrected on ${klCh}` : ''));
}
if (oldData) for (const k of Object.keys(oldData)) if (!newData[k]) console.log(`${k}: APP-ONLY (no game line) — kept? NO: not in LINE_MAP, would be dropped`);
console.log(`TOTAL: changed=${totChanged} unchanged=${totUnchanged} newLevels=${totNewLevels}`);

// --- write ---------------------------------------------------------------------
const fmtVal = (v) => Array.isArray(v) ? '[' + v.map(fmtVal).join(', ') + ']' : typeof v === 'string' ? `'${v.replace(/'/g, "\\'")}'` : String(v);
const linesOut = [
    '// Building upgrade costs for the Building Cost Calculator (buildingCostsController.js).',
    '// GENERATED by screenshot-tests/gen-building-costs.mjs from the Kingdom Maker',
    '// build extraction (buildings.json, player-buildable lines) — do not hand-edit;',
    '// re-run the generator when the extraction is refreshed.',
    '// Costs are the game\'s base values: formula costs resolve to the rmod default',
    '// argument (before research/trait/event modifiers); plain numbers are exact.',
    '// keepLevel = Keep level the game requires for that upgrade (the record\'s',
    '// bld.kp req), or the building\'s own level where no Keep prerequisite is listed.',
    '// count (Housing/Platform/WatchTower) is not a cost: buildings of that type',
    '// allowed at that Keep level, from the game\'s player city caps (player-city.json).',
    '// time = base build seconds (before speed-ups); power = building power AT',
    '// that level; req = prerequisites besides the Keep (display strings);',
    '// pre = building prerequisites incl. the Keep: [key, level(, howMany)].',
    'const buildingInfo = {',
    ...LINE_MAP.map(([appKey, line]) => {
        const b = lines[line][0];
        return `  ${appKey}: { name: ${fmtVal(b.locName || appKey)}, category: ${fmtVal(b.menuCategory || 'core')} },`;
    }),
    '};',
    'const buildingData = {',
];
const keys = Object.keys(newData);
keys.forEach((appKey, ki) => {
    linesOut.push(`  ${appKey}: [`);
    for (const e of newData[appKey]) {
        const parts = FIELD_ORDER.filter(f => e[f] !== undefined).map(f => `${f}: ${fmtVal(e[f])}`);
        linesOut.push(`    { ${parts.join(', ')} },`);
    }
    linesOut.push(`  ]${ki < keys.length - 1 ? ',' : ''}`);
});
linesOut.push('};');
fs.writeFileSync(outPath, linesOut.join('\n') + '\n');
console.log(`Wrote ${outPath}`);
console.log('cost value kinds per building (exact = plain number in game data, base = formula rmod default):');
for (const [appKey] of LINE_MAP) console.log(`  ${appKey}: exact=${kindCounts[appKey].exact} base=${kindCounts[appKey].base}`);
