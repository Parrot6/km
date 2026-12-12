// Generates the Champion Inventory dataset (scripties/championCosts.js)
// from the Kingdom Maker build extraction.
// NOT part of the app runtime: run manually when the extraction is refreshed.
//
//   node screenshot-tests/gen-champion-costs.mjs [extractedDir]
//
// Inputs (from the extraction dir, default ~/workspace/km-gamedata/extracted):
//   champions.json   — champion records (name/race/role/tier/levels, each
//                      level carrying power/points and a blueprint req)
//   blueprints.json  — blueprint records; a level's blueprint shardsRequired
//                      is that level's shard cost (level 1 = unlock cost)
//   hero-levels.json — per-champion level rows; the mat.hero.xp cost on the
//                      level-L row is the XP needed to reach level L
//                      (the level-1 row carries no cost). Rows are keyed by
//                      the champion's level-table name, which is NOT always
//                      "level."+champion id — the raw hero records in
//                      prototypes/hero.jsonl carry it as `levelName`
//                      (e.g. Isadora -> level.hero.hum.eng.t04.bram.nrml.o1)
// Display metadata (Rarity, Class) is merged from the app's own data.js
// Champions table, matched by name. Portraits are the local full-tile
// crops in assets/ChampionPortraits (one per roster champion, keyed by
// the extraction sprite name).
//
// v1.230 (Champion Inventory rework): the dataset also carries heroXp —
// the hero-level XP curve for levels 1..40 from the same hero-levels
// table (the first 25 entries are the values v1.210 shipped as `xp`) —
// plus the preview fields desc (champion description incl. ability text),
// ability (ability name) and slots (unit-slot display names from the
// extraction's en-US loc table), all from champions.json / the loc file,
// the same source the wiki datasets are generated from.
//
// The roster is Matthew's 107 (the v1.206 rule): has a sprite, has a tags
// list, not npc-tagged, and not a placeholder (OLD Rowan / OLD Julia /
// Officer 1-4 / Engineer 1-4) or one of the two tag-less legacy records
// (Vogi Icecrasher, The Grave Queen). Asserted to be exactly 107.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';

const champions = JSON.parse(fs.readFileSync(path.join(extractedDir, 'champions.json'), 'utf8'));
const blueprints = JSON.parse(fs.readFileSync(path.join(extractedDir, 'blueprints.json'), 'utf8'));
const heroLevels = JSON.parse(fs.readFileSync(path.join(extractedDir, 'hero-levels.json'), 'utf8'));
// en-US loc table (slot display names for the preview)
let locTable = {};
try {
    locTable = JSON.parse(fs.readFileSync(path.join(extractedDir, 'loc-en-US/localization/kmdata.en-US.json'), 'utf8'));
} catch (e) { /* slot names fall back to raw slot ids */ }

const bpById = {};
for (const b of blueprints) bpById[b.id] = b;
// champion id -> level-table name, from the raw per-level hero records
const levelNameByChamp = {};
for (const line of fs.readFileSync(path.join(extractedDir, 'prototypes/hero.jsonl'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (!r.levelName || !r.id) continue;
    const base = r.id.replace(/\.\d+$/, '');
    if (!levelNameByChamp[base]) levelNameByChamp[base] = r.levelName;
}
// level-table name -> { level: xpCost }
const xpByTable = {};
for (const r of heroLevels) {
    (xpByTable[r.name] = xpByTable[r.name] || {})[r.level] =
        (r.cost && typeof r.cost['mat.hero.xp'] === 'number') ? r.cost['mat.hero.xp'] : 0;
}

// --- data.js Champions matching (normalized: case/space-insensitive) ---
const dataJs = fs.readFileSync(path.join(repoRoot, 'scripties/data.js'), 'utf8');
const start = dataJs.indexOf('var Champions');
let depth = 0, end = -1;
const braceAt = dataJs.indexOf('{', start);
for (let j = braceAt; j < dataJs.length; j++) {
    if (dataJs[j] === '{') depth++;
    else if (dataJs[j] === '}') { depth--; if (depth === 0) { end = j; break; } }
}
const Champions = vm.runInNewContext('(' + dataJs.slice(braceAt, end + 1) + ')');
const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
const byNorm = {};
for (const key of Object.keys(Champions)) {
    byNorm[norm(key)] = Champions[key];
    if (Champions[key].Name) byNorm[norm(Champions[key].Name)] = Champions[key];
}
// Display metadata (Rarity, Class) comes from the data.js entry matched
// by name. The portrait is the app's LOCAL full-tile crop
// (assets/ChampionPortraits/<sprite>.png, re-cropped from the grid frames
// in v1.230) — every roster champion has one; the ?v=2 tag is the cache
// bust for the re-cropped content under the existing filenames.
function dataFor(displayName) {
    return { entry: byNorm[norm(displayName)] || null };
}

const PLACEHOLDER_NAMES = new Set(['OLD Rowan', 'OLD Julia', 'Officer 1', 'Officer 2', 'Officer 3', 'Officer 4', 'Engineer 1', 'Engineer 2', 'Engineer 3', 'Engineer 4']);
const LEGACY_NAMES = new Set(['Vogi Icecrasher', 'The Grave Queen']);
function isRoster(c) {
    const tags = c.tags || null;
    if (!c.sprite || !tags) return false;
    if (tags.includes('npc')) return false;
    const n = String(c.displayName || '').trim();
    return !PLACEHOLDER_NAMES.has(n) && !LEGACY_NAMES.has(n);
}
const TIER_RARITY = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Epic', 5: 'Mythical' };

const out = {};
const problems = [];
for (const c of champions) {
    if (!isRoster(c)) continue;
    const name = String(c.displayName || '').trim();
    const levels = [...(c.levels || [])].sort((a, b) => a.level - b.level);
    if (levels.length !== 25) { problems.push(name + ': ' + levels.length + ' levels'); continue; }
    const shards = [], power = [], points = [];
    for (const l of levels) {
        const bpId = (l.req || [])[0];
        const bp = bpById[bpId];
        if (!bp || typeof bp.shardsRequired !== 'number') { problems.push(name + ' L' + l.level + ': blueprint ' + bpId); break; }
        shards.push(bp.shardsRequired);
        power.push(l.power);
        points.push(l.points);
    }
    if (shards.length !== 25) continue;
    // Hero-level XP curve, levels 1..40 (level 1 = 0; the level-1 row
    // carries no cost). Every roster champion's table must run to 40.
    const table = xpByTable[levelNameByChamp[c.id] || ''];
    const heroXp = [];
    for (let L = 1; L <= 40; L++) {
        if (!table || !(L in table)) { problems.push(name + ': no hero-level row for level ' + L + ' (table ' + levelNameByChamp[c.id] + ')'); break; }
        heroXp.push(table[L]);
    }
    if (heroXp.length !== 40) continue;
    const { entry } = dataFor(name);
    if (!entry) problems.push(name + ': no data.js entry');
    const img = 'assets/ChampionPortraits/' + c.sprite + '.png?v=5';
    if (!fs.existsSync(path.join(repoRoot, 'assets/ChampionPortraits', c.sprite + '.png'))) {
        problems.push(name + ': no local portrait file for sprite ' + c.sprite);
    }
    out[c.id] = {
        name,
        img,
        rarity: (entry && entry.Rarity) || TIER_RARITY[c.tier] || '',
        cls: (entry && entry.Class) || '',
        role: c.role || '',
        race: c.race || '',
        shards, heroXp, power, points,
        ability: c.abilityName || '',
        desc: c.description || '',
        slots: (c.slots || []).map(s => locTable[s.id] || s.id)
    };
}
if (problems.length) throw new Error('dataset problems:\n  ' + problems.join('\n  '));
const ids = Object.keys(out);
if (ids.length !== 107) throw new Error('roster assertion failed: ' + ids.length + ' (expected 107)');

// --- Kalathar anchors (cross-validated against costs.py and the joined
// champions table by two independent pipelines, 2026-12-03) ---
const kal = Object.values(out).find(e => e.name === 'Kalathar Duskweaver');
const cum = (arr, n) => arr.slice(0, n).reduce((a, b) => a + b, 0);
const checks = [
    ['shards@10', cum(kal.shards, 10), 300], ['shards@25', cum(kal.shards, 25), 3600],
    ['heroXp@10', cum(kal.heroXp, 10), 55500], ['heroXp@25', cum(kal.heroXp, 25), 3037400],
    ['heroXp@40', cum(kal.heroXp, 40), 33180400]
];
for (const [label, got, want] of checks) {
    if (got !== want) throw new Error('Kalathar anchor failed: ' + label + ' = ' + got + ' (expected ' + want + ')');
}

const body = '/* GENERATED by screenshot-tests/gen-champion-costs.mjs — do not hand-edit.\n'
    + '   Per-champion costs from the game extraction: shards[i] is the blueprint\n'
    + '   shard cost of RANK i+1 (rank 1 = unlock), heroXp[i] is the hero XP needed\n'
    + '   to reach hero LEVEL i+1 (level 1 = 0; levels run to 40), power/points are\n'
    + '   the champion\'s stats at each rank (1..25). ability/desc/slots feed the\n'
    + '   champion preview (same extraction source as the wiki datasets). */\n'
    + 'var ChampionCosts = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(repoRoot, 'scripties/championCosts.js'), body);
console.log('championCosts.js written: ' + ids.length + ' champions; Kalathar anchors OK '
    + '(shards@10 ' + cum(kal.shards, 10) + ', shards@25 ' + cum(kal.shards, 25)
    + ', heroXp@25 ' + cum(kal.heroXp, 25) + ', heroXp@40 ' + cum(kal.heroXp, 40) + ')');
const noImg = ids.filter(id => !out[id].img).length;
console.log('portraits: ' + (ids.length - noImg) + '/' + ids.length + ' have a real portrait Url');
