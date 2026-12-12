// Generates scripties/nobleGearData.js — noble (elite) gear for the Level
// Up planner's Gear tab, plus the per-level noble stats (role level mods)
// for its stats foldables, from the Kingdom Maker game-data extraction.
// NOT part of the app runtime: run manually when the extraction refreshes.
//
//   node screenshot-tests/gen-noble-gear.mjs [extractedDir]
//
// extractedDir is the release zip's extracted/ folder (prototypes/ and
// loc-en-US/ inside it); modifiers.json comes from data/gamedata/.
//
// Sources:
//   prototypes/ee.jsonl   noble equipment, one record per item level.
//                         Gear for the head / hand / body slots (helmet,
//                         weapon, armor) is kept; deleted lines (del) and
//                         cosmetic lines with no stats at any level are
//                         dropped. Any noble can wear any head/hand/body
//                         item in game (slot entityFilter only excludes the
//                         explorer2 role); the role tags are what the item
//                         is "for" and drive the picker's role filter.
//   prototypes/art.jsonl  item art id -> icon sprite name.
//   prototypes/erol.jsonl role records: levelModIds names the role's level
//                         mod record (emod) for each class.
//   prototypes/emod.jsonl per-level noble stats. Each mod has a formula in
//                         qualitylevel(source) (noble quality 1 Runt ..
//                         6 Mythical) and upgrades (how many of the mod's
//                         upgradeLevels the noble's level has reached).
//
// Data shape emitted (consumed by noblesController.js):
//   NobleGearItems = [ { id, name, ds, slot: 'head'|'hand'|'body', tier,
//       roles: [roleTag], icon: sprite, lv: [ { p: points, m: { modKey: value } } ] } ]
//   NobleGearStatNames = { modKey: [displayName, isPct] }
//   NobleLevelMods = { roleTag: [ [modKey, kind, a, b, upgradeLevels] ] }
//     kind 'q'   : a * (q + u)
//          'lin' : a + u * b
//          'q2'  : q*q + u
//          'gte' : (u >= 1 ? a : 0) + u * b
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';
const jsonl = (f) => fs.readFileSync(path.join(extractedDir, 'prototypes', f), 'utf8')
    .split('\n').filter(Boolean).map((l) => JSON.parse(l));
const loc = JSON.parse(fs.readFileSync(path.join(extractedDir, 'loc-en-US/localization/kmdata.en-US.json'), 'utf8'));
const modInfo = {};
for (const m of JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/gamedata/modifiers.json'), 'utf8'))) modInfo[m.id] = m;

const statNames = {};
function stat(key, emodId) {
    if (!statNames[key]) {
        const info = modInfo[key];
        let name = info && info.locName;
        if (!name) name = loc[key];
        if (!name && emodId) name = loc[emodId + '.' + key];
        if (!name) name = key.split('.').slice(1).join(' ');
        name = String(name).replace(/^--\s*/, '').replace(/\.$/, '').trim();
        const isPct = info ? (info.displayType === '%' ? 1 : 0) : (key.startsWith('bst.') ? 1 : 0);
        statNames[key] = [name, isPct];
    }
    return key;
}
const round = (v) => Math.round(v * 10000) / 10000;

// ---- gear ----
const art = {};
for (const r of jsonl('art.jsonl')) art[r.id] = r;
const lines = new Map();
for (const r of jsonl('ee.jsonl')) {
    if (r.del) continue;
    const st = r.slotTags || [];
    const slot = ['head', 'hand', 'body'].find((s) => st.includes(s));
    if (!slot) continue;
    if (!lines.has(r.name)) lines.set(r.name, { slot, recs: [] });
    lines.get(r.name).recs.push(r);
}
const ROLE_TAGS = new Set(['knight', 'paladin', 'sentinel', 'sentinal', 'captain', 'marshal', 'justicar',
    'subjugator', 'rogue', 'conqueror', 'executioner', 'vanquisher', 'explorer', 'ranger',
    'merchant', 'agent', 'magnate', 'collier', 'prospector', 'surveyor', 'surveryor']);
const items = [];
for (const [name, line] of lines) {
    const recs = line.recs.sort((a, b) => a.level - b.level);
    if (!recs.some((r) => r.mods && Object.keys(r.mods).length)) continue;
    const roles = new Set();
    for (const r of recs) for (const t of r.tags || []) if (ROLE_TAGS.has(t)) roles.add(t === 'sentinal' ? 'sentinel' : t === 'surveryor' ? 'surveyor' : t);
    // Role named only in the line id (e.g. ee.m3.hn.t02.surveryor01).
    if (!roles.size) for (const t of ROLE_TAGS) if (name.includes('.' + t)) roles.add(t === 'sentinal' ? 'sentinel' : t === 'surveryor' ? 'surveyor' : t);
    const a = art[recs[0].artId] || {};
    const lv = recs.map((r) => {
        const m = {};
        for (const [k, v] of Object.entries(r.mods || {})) m[stat(k)] = round(v);
        const o = { m };
        if (r.points) o.p = r.points;
        return o;
    });
    items.push({
        id: name,
        name: loc[name] || name,
        ds: loc[name + '.desc'] || '',
        slot: line.slot,
        tier: recs[0].tier || 1,
        roles: [...roles],
        icon: a.spritev2 || a.sprite || null,
        lv
    });
}
items.sort((x, y) => x.slot.localeCompare(y.slot) || y.tier - x.tier || x.name.localeCompare(y.name));

// ---- per-level noble stats ----
const emods = {};
for (const r of jsonl('emod.jsonl')) emods[r.id] = r;
function encode(key, v, emodId) {
    if (typeof v !== 'object') return [stat(key, emodId), 'lin', Number(v) || 0, 0, []];
    const f = String(v.value).replace(/^formula:/, '').replace(/\s+/g, '');
    const ul = v.upgradeLevels || [];
    let m;
    if ((m = f.match(/^([\d.]+)\*\(qualitylevel\(source\)\+upgrades\)$/))) return [stat(key, emodId), 'q', +m[1], 0, ul];
    if ((m = f.match(/^([\d.]+)\+upgrades\*([\d.]+)$/))) return [stat(key, emodId), 'lin', +m[1], +m[2], ul];
    if (f === 'pow(qualitylevel(source),2)+upgrades') return [stat(key, emodId), 'q2', 0, 0, ul];
    if ((m = f.match(/^gte\(upgrades,1,([\d.]+),0\)\+upgrades\*([\d.]+)$/))) return [stat(key, emodId), 'gte', +m[1], +m[2], ul];
    throw new Error('Unknown level mod formula for ' + emodId + ' ' + key + ': ' + v.value);
}
const levelMods = {};
for (const r of jsonl('erol.jsonl')) {
    const role = r.name.replace(/^erol\./, '');
    if (levelMods[role] || role === 'none' || role === 'explorer2') continue;
    const id = (r.levelModIds || [])[0];
    const em = emods[id];
    if (!em) continue;
    levelMods[role] = Object.entries(em.mods).map(([k, v]) => encode(k, v, id));
}

const out = '/* GENERATED by screenshot-tests/gen-noble-gear.mjs — do not hand-edit.\n'
    + '   Noble gear (helmet / weapon / armor) and per-level noble stats from the\n'
    + '   game extraction. See the generator for the data shape. */\n'
    + 'var NobleGearItems = ' + JSON.stringify(items) + ';\n'
    + 'var NobleGearStatNames = ' + JSON.stringify(statNames) + ';\n'
    + 'var NobleLevelMods = ' + JSON.stringify(levelMods) + ';\n';
fs.writeFileSync(path.join(repoRoot, 'scripties/nobleGearData.js'), out);
const bySlot = {};
for (const it of items) bySlot[it.slot] = (bySlot[it.slot] || 0) + 1;
console.log('items', items.length, bySlot, 'roles with level mods', Object.keys(levelMods).length, 'bytes', out.length);
