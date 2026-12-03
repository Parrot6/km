// Generates the Research Tree planner dataset (scripties/researchData.js)
// from the Kingdom Maker build extraction. NOT part of the app runtime:
// run manually when the extraction is refreshed.
//
//   node screenshot-tests/gen-research-data.mjs [extractedDir]
//
// Source: <extractedDir>/prototypes/re.jsonl (one record per research LEVEL;
// node id = record "name", level = record "level") + the en-US loc table for
// display names / descriptions / mod names.
//
// Live set: records in the five real trees (mnu.tree.noble / combat / city /
// siege / titan) that are NOT flagged "del". Deleted nodes are dropped whole
// (deletion is per-node in the data: no node is partially deleted). The dummy
// tree and tree-less records are test/hidden content and are excluded.
// VERIFIED against the game's own Research screen (Matthew's screenshot,
// 2026-12-03): live level sums are Nobles 259, Combat 533, City 711,
// Siege 320, Titan 12 — exactly the totals the game displays.
//
// Costs and research times are formula: strings of the shape
// "formula:ceil(rmod(source,'techcost',1435))"; per the costs.py analysis the
// rmod/mod default argument is the shipped base value, so the resolved number
// below IS the game's base cost (runtime modifiers like research discounts
// are the player's own business — a planner totals base costs). Every live
// input and time resolved exactly at generation time (0 unresolvable); the
// generator fails loudly if that ever stops being true.
//
// Prerequisites are PER LEVEL: the req list of the level-L record gates
// researching level L. Research reqs ("re.x.y.3") name a node + required
// level; building reqs ("bld.acad.22") are external gates (Academy level),
// carried as display data, never forced by the planner.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';
const outPath = path.join(repoRoot, 'scripties', 'researchData.js');

const TREES = [
    ['mnu.tree.noble', 'noble', 'Nobles', 259],
    ['mnu.tree.combat', 'combat', 'Combat', 533],
    ['mnu.tree.city', 'city', 'City', 711],
    ['mnu.tree.siege', 'siege', 'Siege', 320],
    ['mnu.tree.titan', 'titan', 'Titan', 12],
];
const treeCat = Object.fromEntries(TREES.map(([t, c]) => [t, c]));

const RESOURCES = [
    ['wood', 'Icons/Woodicon.webp'],
    ['mat.mineral.a.1', 'Icons/Salt1.webp'],
    ['mat.mineral.a.2', 'Icons/Salt2.webp'],
    ['mat.mineral.b.1', 'Icons/Sulfur1.webp'],
    ['mat.mineral.b.2', 'Icons/Sulfur2.webp'],
    ['mat.mineral.c.1', 'Icons/Mercury1.webp'],
    ['mat.mineral.c.2', 'Icons/Mercury2.webp'],
];

const loc = JSON.parse(fs.readFileSync(path.join(extractedDir, 'loc-en-US/localization/kmdata.en-US.json'), 'utf8'));
const rows = fs.readFileSync(path.join(extractedDir, 'prototypes/re.jsonl'), 'utf8')
    .trim().split('\n').map((l) => JSON.parse(l));

const RMOD = /(?:r?mod)\(source,'[^']+',(-?[\d.]+)\)/;
function resolveFormula(v, what, id) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && v.startsWith('formula:')) {
        const m = v.replace(/\s+/g, '').match(RMOD);
        if (m) return parseFloat(m[1]);
    }
    throw new Error(`Unresolvable ${what} for ${id}: ${JSON.stringify(v)}`);
}

// --- live set ---------------------------------------------------------------
const live = rows.filter((r) => treeCat[r.tree] && !r.del);
const nodes = new Map();
for (const r of live) {
    if (!nodes.has(r.name)) nodes.set(r.name, []);
    nodes.get(r.name).push(r);
}
const nodeIds = new Set(nodes.keys());

function parseReq(q, ownerId) {
    const m = /^(.*)\.(\d+)$/.exec(q);
    if (!m) throw new Error(`Unparseable req ${q} on ${ownerId}`);
    return [m[1], parseInt(m[2], 10)];
}

const outNodes = {};
const modNames = {};
let totalLevels = 0;
const catLevels = {};
const problems = [];

for (const [id, lv] of nodes) {
    lv.sort((a, b) => a.level - b.level);
    const first = lv[0];
    const cat = treeCat[first.tree];
    // contiguity check: levels must be exactly 1..N
    for (let i = 0; i < lv.length; i++) {
        if (lv[i].level !== i + 1) problems.push(`${id}: level gap at index ${i} (level ${lv[i].level})`);
        if (lv[i].tree !== first.tree) problems.push(`${id}: level ${lv[i].level} in a different tree`);
    }
    const levels = lv.map((r) => {
        const cost = {};
        for (const [res, v] of Object.entries(r.inputs || {})) {
            cost[res] = resolveFormula(v, 'cost', r.id);
        }
        const rq = [];
        const bq = [];
        for (const q of r.req || []) {
            const [base, lvl] = parseReq(q, r.id);
            if (base.startsWith('re.')) {
                if (!nodeIds.has(base)) throw new Error(`${r.id}: research req to non-live node ${q}`);
                rq.push([base, lvl]);
            } else {
                bq.push([loc[base] || base, lvl]);
            }
        }
        const mods = {};
        for (const [k, v] of Object.entries(r.mods || {})) {
            mods[k] = v;
            if (!(k in modNames)) modNames[k] = loc[k] || k;
        }
        return { c: cost, tm: r.time !== undefined ? resolveFormula(r.time, 'time', r.id) : null, rq, bq, md: mods };
    });
    totalLevels += levels.length;
    catLevels[cat] = (catLevels[cat] || 0) + levels.length;
    outNodes[id] = {
        n: loc[id] || id,
        d: loc[id + '.desc'] || '',
        c: cat,
        s: first.sprite || '',
        t: (first.tags || [])[0] || '',
        yx: first.treeYX || null,
        lv: levels,
    };
}

// --- cycle check on the node-level prereq graph ------------------------------
{
    const edges = new Map();
    for (const [id, n] of Object.entries(outNodes)) {
        const deps = new Set();
        for (const l of n.lv) for (const [pre] of l.rq) deps.add(pre);
        edges.set(id, [...deps]);
    }
    const state = new Map();
    const stack = [];
    function visit(u) {
        state.set(u, 1); stack.push(u);
        for (const v of edges.get(u) || []) {
            if (state.get(v) === 1) throw new Error('Prereq cycle: ' + stack.concat(v).join(' -> '));
            if (!state.get(v)) visit(v);
        }
        stack.pop(); state.set(u, 2);
    }
    for (const id of edges.keys()) if (!state.get(id)) visit(id);
}

// --- cross-check names against the parallel analysis' research-tree.json ----
let nameCheck = 'research-tree.json not found, skipped';
try {
    const rt = JSON.parse(fs.readFileSync(path.join(process.env.HOME, 'workspace/km-gamedata/research-tree.json'), 'utf8'));
    const rtNames = Object.fromEntries(rt.nodes.map((n) => [n.id, n.name]));
    let agree = 0, disagree = [];
    for (const [id, n] of Object.entries(outNodes)) {
        if (rtNames[id] === undefined) continue;
        if (rtNames[id] === n.n) agree++;
        else disagree.push(`${id}: mine=${JSON.stringify(n.n)} theirs=${JSON.stringify(rtNames[id])}`);
    }
    nameCheck = `agree ${agree}, disagree ${disagree.length}${disagree.length ? ' — ' + disagree.slice(0, 5).join('; ') : ''}`;
} catch (e) { /* keep default note */ }

// --- emit --------------------------------------------------------------------
const resources = RESOURCES.map(([id, icon]) => ({ id, name: loc[id] || id, icon }));
const cats = TREES.map(([, id, name]) => ({ id, name, total: catLevels[id] || 0 }));
const data = { v: 1, resources, cats, mods: modNames, nodes: outNodes };
const body = '/* GENERATED by screenshot-tests/gen-research-data.mjs — do not hand-edit. */\n' +
    'var ResearchData = ' + JSON.stringify(data) + ';\n';
fs.writeFileSync(outPath, body);

console.log('Wrote', outPath, `(${(body.length / 1024).toFixed(0)} KB)`);
for (const [, id, name, anchor] of TREES) {
    const got = catLevels[id] || 0;
    console.log(`${name}: nodes ${cats.find((c) => c.id === id) ? Object.values(outNodes).filter((n) => n.c === id).length : 0}, levels ${got}, game anchor ${anchor} — ${got === anchor ? 'MATCH' : 'MISMATCH'}`);
}
console.log(`Total: ${Object.keys(outNodes).length} nodes, ${totalLevels} levels`);
console.log('Name cross-check vs research-tree.json:', nameCheck);
if (problems.length) { console.log('PROBLEMS:'); problems.forEach((p) => console.log(' -', p)); process.exitCode = 1; }
