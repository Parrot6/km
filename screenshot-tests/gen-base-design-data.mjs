// Generates scripties/baseDesignData.js — the game numbers behind the Base
// Design sheet (scripties/baseDesignController.js) — from the Kingdom Maker
// extraction. NOT part of the app runtime: run manually when the
// extraction is refreshed.
//
//   node screenshot-tests/gen-base-design-data.mjs [extractedDir]
//
// extractedDir defaults to the repo's data/gamedata/. Sources:
//   player-city.json  the player city records (ct.plc.1-40): grid size,
//                     wall length limits, and the per-Keep-level building
//                     caps (`max`), e.g. bld.wt 4 at Keep 1 -> 21 at Keep 38.
//   buildings.json    footprint (width x height), level count, garrison
//                     capacity per level (garrisonMaxWeight rmod default),
//                     garrison filters (which unit classes may garrison) and
//                     whether a champion can garrison (garrisonHeroFilter).
//   units.json        player troops: name, class coding, tier and weight.
//
// Garrison capacity is the game's base value (the rmod default) before
// research / trait modifiers, in troop WEIGHT (infantry and archers 1,
// cavalry 3), not a troop count.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2] || path.join(repoRoot, 'data', 'gamedata');
const outPath = path.join(repoRoot, 'scripties', 'baseDesignData.js');
const load = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

const RMOD = /(?:r?mod)\(source,'[^']+',(-?[\d.]+)\)/;
function base(v) {
    if (typeof v === 'number') return v;
    const m = typeof v === 'string' && v.replace(/\s+/g, '').match(RMOD);
    if (!m) throw new Error('unresolvable value ' + v);
    return parseFloat(m[1]);
}

// ---- city ------------------------------------------------------------------
const city = load('player-city.json').sort((a, b) => a.level - b.level);
const c1 = city[0];
for (const c of city) {
    for (const k of ['width', 'height', 'wallLength', 'wallMinLength', 'moraleMinTowers']) {
        if (c[k] !== c1[k]) throw new Error(`city ${k} varies by level; generator assumes constant`);
    }
}

// ---- building lines --------------------------------------------------------
// app type key -> game line. Order = palette order.
const LINES = [
    ['keep', 'bld.kp'],
    ['tower', 'bld.wt'],
    ['platform', 'bld.plt'],
    ['defenceOutpost', 'bld.wt.night'],
    ['housing', 'bld.hou'],
    ['barracks', 'bld.barr'],
    ['range', 'bld.arch'],
    ['stable', 'bld.stbl'],
    ['seige', 'bld.sgfc'],
    ['lair', 'bld.lair'],
    ['titan', 'bld.titan'],
    ['academy', 'bld.acad'],
    ['blacksmith', 'bld.blks'],
    ['tavern', 'bld.dungeon'],
    ['temple', 'bld.temple'],
    ['farm', 'bld.frm'],
    ['fieldPlot', 'bld.plo.fld'],
    ['sawmill', 'bld.saw'],
    ['stonemason', 'bld.msn'],
];
// city `max` keys are the line name, except Field Plot which is capped as bld.plo
const CAP_KEY = { 'bld.plo.fld': 'bld.plo' };

const buildings = load('buildings.json');
const lineOut = {};
for (const [key, line] of LINES) {
    const recs = buildings.filter(r => r.name === line).sort((a, b) => a.level - b.level);
    if (!recs.length) throw new Error('no records for ' + line);
    const r1 = recs[0];
    const capKey = CAP_KEY[line] || line;
    const o = {
        line,
        name: r1.locName,
        w: r1.width,
        h: r1.height,
        maxLevel: recs[recs.length - 1].level,
        category: r1.menuCategory,
        caps: city.map(c => c.max[capKey] ?? 0),
    };
    if (r1.garrisonMaxWeight !== undefined) {
        o.garrison = recs.map(r => Math.round(base(r.garrisonMaxWeight)));
        // garrisonFilter2 is the filter the game applies to player troops
        o.garrisonClasses = (r1.garrisonFilter2?.codings || r1.garrisonFilter).map(c => c[1] || 'any');
        o.champion = !!r1.garrisonHeroFilter;
        o.rangeBoost = base(recs[recs.length - 1].rangeBoost);
    }
    if (r1.hasDoor !== undefined) o.hasDoor = !!r1.hasDoor;
    lineOut[key] = o;
}

// ---- garrisonable troops ---------------------------------------------------
// Tier ladder as the game names it (two variants per tier from 2 up).
const RANKS = ['Militia', 'Trained', 'Senior', 'Veteran', 'Campaign', 'Royal', 'Elite'];
const PLURAL = { Swordsman: 'Swordsmen', Axeman: 'Axemen', Archer: 'Archers', Crossbowman: 'Crossbowmen', Cavalry: 'Cavalry' };
const PORTRAIT = { Swordsmen: 'swordsmen', Axemen: 'axemen', Archers: 'archers', Crossbowmen: 'crossbowmen', Cavalry: 'cavalry' };
const units = load('units.json').filter(u => u.playerBuildable && (u.coding || [])[0] === 'unit' && !(u.tags || []).includes('npc'));
const unitOut = [];
for (const u of units) {
    const [rank, kind] = u.locName.split(' ');
    const step = RANKS.indexOf(rank) + 1;
    if (!step || !PLURAL[kind]) throw new Error('unexpected unit name ' + u.locName);
    const plural = PLURAL[kind];
    const portrait = `assets/UnitPortraits/${PORTRAIT[plural]}-${step}.png`;
    unitOut.push({
        name: `${rank} ${plural}`,
        cls: u.coding[1],
        step,
        weight: u.weight,
        portrait: fs.existsSync(path.join(repoRoot, portrait)) ? portrait + '?v=1' : null,
    });
}
const CLS_ORDER = ['infantry', 'ranged', 'mounted'];
unitOut.sort((a, b) => CLS_ORDER.indexOf(a.cls) - CLS_ORDER.indexOf(b.cls) || a.name.split(' ')[1].localeCompare(b.name.split(' ')[1]) || a.step - b.step);

// ---- write -----------------------------------------------------------------
const j = (v) => JSON.stringify(v);
const out = [
    '// Base Design game data. GENERATED by screenshot-tests/gen-base-design-data.mjs',
    '// from data/gamedata (player-city.json, buildings.json, units.json) — do not',
    '// hand-edit; re-run the generator when the extraction is refreshed.',
    '//',
    '// BD_CITY: the player city (ct.plc) grid and wall rules.',
    '// BD_LINES[type].caps[k-1] = how many of that building Keep level k allows.',
    '// BD_LINES[type].garrison[l-1] = garrison capacity at building level l, in',
    '//   troop weight (base value, before research/trait bonuses).',
    '// garrisonClasses = troop classes the building accepts; champion = a',
    '//   champion can garrison there too.',
    '// BD_UNITS: player troops that can garrison (infantry, ranged, mounted).',
    `const BD_CITY = ${j({ width: c1.width, height: c1.height, wallLength: c1.wallLength, wallMinLength: c1.wallMinLength, moraleMinTowers: c1.moraleMinTowers, maxKeepLevel: city.length })};`,
    'const BD_LINES = {',
    ...Object.entries(lineOut).map(([k, v]) => `    ${k}: ${j(v)},`),
    '};',
    'const BD_UNITS = [',
    ...unitOut.map(u => `    ${j(u)},`),
    '];',
    '',
];
fs.writeFileSync(outPath, out.join('\n'));
console.log(`Wrote ${outPath}: ${Object.keys(lineOut).length} building lines, ${unitOut.length} troops`);
