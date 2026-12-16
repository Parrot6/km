// Generates scripties/craftData.js — the Craft Planner's data: every
// craftable army banner (aeq.ban.*), battalion equipment line (beq.*)
// and noble gear line (ee.*, helmet / weapon / armor)
// with its per-level crafting cost, power and stats, and the one-time
// blueprint shard cost that unlocks the line.
// NOT part of the app runtime: run manually when the extraction refreshes.
//
//   node screenshot-tests/gen-craft-data.mjs <gamedata-zip-root>
//
// <gamedata-zip-root> is the unzipped km-gamedata release (it has
// joined/ and extracted/). Item records (power, stats, tier, element)
// come from data/gamedata/battle-equipment.json and banners.json.
//
// Costs: recipe inputs are formula:ceil(rmod(source,'craftcost',N)) or,
// for Power Rune upgrades since Season 5, formula:ceil(N*ifshardtag(…)) —
// N is the base cost before research/event discounts, so totals are BASE
// costs. Each line carries exactly one blueprint, at level 1; later
// levels are recipe-only upgrades. Lines with soft-deleted records,
// "(OLD)" names or internal names (bp…/test) are left out.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const zipRoot = process.argv[2];
if (!zipRoot) { console.error('usage: gen-craft-data.mjs <gamedata-zip-root>'); process.exit(1); }
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const asList = (d) => (Array.isArray(d) ? d : Object.values(d));

const loc = readJson(path.join(zipRoot, 'extracted/loc-en-US/localization/kmdata.en-US.json'));
const recipes = readJson(path.join(zipRoot, 'joined/crafting-recipes-resolved.json'));
const blueprints = readJson(path.join(zipRoot, 'joined/blueprints-resolved.json'));
const items = [
    ...asList(readJson(path.join(repoRoot, 'data/gamedata/battle-equipment.json'))),
    ...asList(readJson(path.join(repoRoot, 'data/gamedata/banners.json'))),
];
const itemById = Object.fromEntries(items.map((r) => [r.id, r]));

const base = (v) => {
    if (typeof v === 'number') return v;
    // Season 5 upgrade costs: formula:ceil(N*ifshardtag('s6m1',0.7,1)*…) —
    // N is the full cost; each ifshardtag factor is a later-season discount.
    const m = String(v).match(/^formula:ceil\((-?[\d.]+)\*ifshardtag\(/) || String(v).match(/,\s*(-?[\d.]+)\)\)?\s*$/) || String(v).match(/^formula:\s*(-?[\d.]+)$/);
    if (!m) throw new Error('unreadable value ' + v);
    return Number(m[1]);
};
const nameOf = (id) => {
    const n = loc[id];
    return n && !n.startsWith('$') ? n : null;
};

// Recipes grouped by item line (output id minus its .level suffix).
const lines = new Map();
for (const r of recipes) {
    // A ".promo" recipe is a cheaper alternative level-1 craft offered by
    // a research unlock; the planner uses the regular recipe.
    if (/\.promo(\.[a-z]+)?\.\d+$/.test(r.recipe_id)) continue;
    for (const out of Object.keys(r.outputs || {})) {
        if (!/^(aeq\.ban|beq)\./.test(out)) continue;
        const line = out.replace(/\.\d+$/, '');
        const lvl = Number(out.match(/\.(\d+)$/)[1]);
        if (!lines.has(line)) lines.set(line, []);
        lines.get(line).push({ lvl, r, item: itemById[out] });
    }
}
const bpByUnlock = {};
for (const b of blueprints) bpByUnlock[b.unlocks_id] = b;

const CAT = [
    [/^aeq\.ban\.min\./, 'Mining Banners'],
    [/^aeq\.ban\./, 'Banners'],
    [/^beq\.titan\./, 'Titan Gear'],
    [/^beq\.(wpn|t01\.wpn)/, 'Weapons'],
    [/^beq\.(arm|t01\.arm)/, 'Armor'],
    [/^beq\.(amo|t01\.amo)/, 'Ammo'],
    [/^beq\.shd/, 'Shields'],
    [/^beq\.(frm|plt|spr|wgt)/, 'Machine Parts'],
];
// Unit classes an item fits: every player-buildable unit lists equipment
// slots (un.equipSlots), and each slot (slot.jsonl) accepts items by tag
// (any filter; every tag in a filter). Units are grouped into the classes
// the game's crafting menu filters by; titans keep their own names.
const UNIT_BY_CODE = { swdm: 'Swordsmen', axem: 'Axemen', arch: 'Archers', xbwm: 'Crossbowmen', cavl: 'Cavalry' };
const MACHINE = [[/Catapult/, 'Catapults'], [/Rockbreaker/, 'Rockbreakers'], [/Trebuchet/, 'Trebuchets'], [/Ballista/, 'Ballistas']];
const readProto = (n) => fs.readFileSync(path.join(zipRoot, 'extracted/prototypes', n + '.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const slotById = Object.fromEntries(readProto('slot').map((x) => [x.id, x]));
const classSlots = new Map(); // class name -> Set(slot id)
for (const u of readProto('un')) {
    if (!u.playerBuildable || !u.equipSlots || u.deleted) continue;
    const uname = loc[u.name] || loc[u.id] || '';
    let cls = null;
    const code = u.equipSlots[0].split('.')[2];
    if (UNIT_BY_CODE[code]) cls = UNIT_BY_CODE[code];
    else if (code === 'titan') cls = uname.replace(/^Elite /, '');
    else { const m = MACHINE.find(([re]) => re.test(uname)); cls = m && m[1]; }
    if (!cls) continue;
    if (!classSlots.has(cls)) classSlots.set(cls, new Set());
    u.equipSlots.forEach((sid) => classSlots.get(cls).add(sid));
}
const ARMY_CLASSES = ['Swordsmen', 'Axemen', 'Archers', 'Crossbowmen', 'Cavalry', 'Catapults', 'Rockbreakers', 'Trebuchets', 'Ballistas'];
const UNIT_ORDER = [...ARMY_CLASSES.filter((c) => classSlots.has(c)),
    ...[...classSlots.keys()].filter((c) => !ARMY_CLASSES.includes(c)).sort()];
const slotAccepts = (sid, tags) => ((slotById[sid] && slotById[sid].filters) || [])
    .some((f) => f.type === 'equipment' && f.filter && (f.filter.tags || []).length && f.filter.tags.every((t) => tags.includes(t)));
const unitsOf = (rec) => {
    const tags = (rec && rec.tags) || [];
    return UNIT_ORDER.filter((c) => [...classSlots.get(c)].some((sid) => slotAccepts(sid, tags)));
};

const catOf = (line) => (CAT.find(([re]) => re.test(line)) || [null, 'Other'])[1];
const ELEMENT = { normal: 'Physical', fire: 'Fire', frost: 'Ice', ice: 'Ice', light: 'Lightning', lightning: 'Lightning' };

// Game icons for stats and materials, resolved to files the app ships.
// Stats: the mod./bst. record's sprite in assets/PassiveIcons (or
// ResearchIcons / AbilityIcons). Materials: the material's sprite in
// assets/ResourceIcons (refined metals/minerals carry a _t<tier> suffix).
const statSprite = Object.fromEntries([...readProto('mod'), ...readProto('bst')].filter((r) => r.sprite).map((r) => [r.id, r.sprite.toLowerCase()]));
const matSprite = Object.fromEntries(readProto('mat').filter((r) => r.sprite).map((r) => [r.id, r.sprite.toLowerCase()]));
const listIcons = (dir) => new Set(fs.readdirSync(path.join(repoRoot, 'assets', dir)).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5).toLowerCase()));
const iconDirs = { PassiveIcons: listIcons('PassiveIcons'), ResearchIcons: listIcons('ResearchIcons'), AbilityIcons: listIcons('AbilityIcons') };
const resIcons = listIcons('ResourceIcons');
const statIconOf = (id) => {
    const s = statSprite[id];
    for (const [dir, set] of Object.entries(iconDirs)) if (s && set.has(s)) return dir + '/' + s;
    return null;
};
// Season 5 merged the seasonal runes into one Power Rune: same id and sprite
// name, new blue-green crystal art (assets/ResourceIcons/powerrune_128x128).
const MAT_ICON_FIX = { 'mat.s4.powerrune': 'powerrune_128x128' };
const matIconOf = (id) => {
    if (id === 'silver') return 'silver_128x128';
    if (MAT_ICON_FIX[id]) return MAT_ICON_FIX[id];
    const s = matSprite[id];
    if (!s) return null;
    const t = (id.match(/\.(\d)$/) || [])[1];
    return [s, t && s + '_t' + t].find((c) => c && resIcons.has(c)) || null;
};
// Item description from the loc table. Keeps <b> (the game bolds numbers);
// every other tag is dropped.
const descOf = (line) => {
    const d = loc[line + '.desc'];
    if (!d || d.startsWith('$')) return null;
    return d.replace(/<(?!\/?b>)[^>]*>/g, '').replace(/\s+/g, ' ').trim() || null;
};

// Corrections where the extraction disagrees with what the game shows
// (checked in game, 2026-12): Emberwrath gear shows as Mythical (the
// extraction says tier 4 / Epic), and the S4 rune it costs is labelled
// "Power Runes" in the crafting menu (the loc table says "Power Rune (S4)").
const TIER_FIX = [[/^Emberwrath /, 6]];
const MAT_NAME_FIX = { 'mat.s4.powerrune': 'Power Runes' };
const tierOf = (name, t) => (TIER_FIX.find(([re]) => re.test(name)) || [null, t || null])[1];

const mats = {};
const statNames = {};
const matIcons = {};
const statIcons = {};
const out = [];
const skipped = [];
for (const [line, levels] of lines) {
    levels.sort((a, b) => a.lvl - b.lvl);
    const first = levels[0].item;
    const name = (first && first.locName) || nameOf(line) || nameOf(line + '.1');
    if (!name || /\(OLD\)|^bp\d|test/i.test(name) || /test/.test(line)) { skipped.push(line + ' (name ' + name + ')'); continue; }
    if (levels.some((l) => !l.item || l.item.del)) { skipped.push(line + ' (deleted or missing records)'); continue; }
    if (levels[0].lvl !== 1 || levels.some((l, i) => l.lvl !== i + 1)) { skipped.push(line + ' (level gaps)'); continue; }
    const bp = bpByUnlock[line + '.1'];
    const entry = {
        id: line, name, ds: descOf(line), cat: catOf(line), tier: tierOf(name, first.tier),
        el: ELEMENT[first.elementalType] || null,
        u: /^beq\./.test(line) ? unitsOf(first) : [],
        mc: first.maxCraft || 1,
        bp: bp && bp.shards_required ? { s: bp.shard_id, n: bp.shards_required } : null,
        lv: levels.map(({ r, item }) => {
            const c = {};
            for (const [k, v] of Object.entries(r.inputs || {})) {
                c[k] = base(v);
                if (!mats[k]) mats[k] = nameOf(k) || k.replace(/^mat\./, '');
                if (!(k in matIcons)) matIcons[k] = matIconOf(k);
            }
            const m = {};
            for (const [k, v] of Object.entries(item.mods || {})) {
                m[k] = v;
                if (!statNames[k]) statNames[k] = nameOf(k) || k;
                if (!(k in statIcons)) statIcons[k] = statIconOf(k);
            }
            return { p: item.power || 0, c, m };
        }),
    };
    if (entry.bp && !mats[entry.bp.s]) mats[entry.bp.s] = nameOf(entry.bp.s) ? nameOf(entry.bp.s) + (/shard/i.test(nameOf(entry.bp.s)) ? '' : ' Blueprint Shard') : name + ' Blueprint Shard';
    out.push(entry);
}
// ---- Noble gear (helmet / weapon / armor) ----
// The same blacksmith crafts noble equipment (prototypes/ee.jsonl, the
// lines the Level Up Gear tab lists: head / hand / body slots). Recipe
// outputs are <line>.<level>. Lines with no recipe at all (event or quest
// drops only) are left out. A few quest items are handed out at level 1
// and only their upgrades are crafted: those keep level 1 with no cost
// and carry q: 1. Roles (what the item is "for") fill `u`, so the unit
// dropdown becomes a role dropdown for noble gear. Noble items show no
// power (their records carry noble points, not army power).
const NOBLE_CAT = { head: 'Noble Helmets', hand: 'Noble Weapons', body: 'Noble Armor' };
const NOBLE_ROLE_TAGS = ['knight', 'paladin', 'sentinel', 'captain', 'marshal', 'justicar',
    'subjugator', 'rogue', 'conqueror', 'executioner', 'vanquisher', 'explorer', 'ranger',
    'merchant', 'agent', 'magnate', 'collier', 'prospector', 'surveyor'];
const NOBLE_ROLE_FIX = { sentinal: 'sentinel', surveryor: 'surveyor' };
const roleName = (t) => nameOf('erol.' + t) || t[0].toUpperCase() + t.slice(1);
const modInfo = Object.fromEntries(readJson(path.join(repoRoot, 'data/gamedata/modifiers.json')).map((m) => [m.id, m]));
const statPct = {};
const eeRecipe = {};
for (const r of recipes) {
    if (/\.promo(\.[a-z]+)?\.\d+$/.test(r.recipe_id)) continue;
    for (const o of Object.keys(r.outputs || {})) if (o.startsWith('ee.')) eeRecipe[o] = r;
}
const eeLines = new Map();
for (const r of readProto('ee')) {
    if (r.del) continue;
    const slot = ['head', 'hand', 'body'].find((s) => (r.slotTags || []).includes(s));
    if (!slot) continue;
    if (!eeLines.has(r.name)) eeLines.set(r.name, { slot, recs: [] });
    eeLines.get(r.name).recs.push(r);
}
const nobleRoleSet = new Set();
for (const [line, { slot, recs }] of eeLines) {
    recs.sort((a, b) => a.level - b.level);
    if (!recs.some((r) => r.mods && Object.keys(r.mods).length)) continue;
    if (recs.some((r, i) => r.level !== i + 1)) { skipped.push(line + ' (level gaps)'); continue; }
    const rec = recs.map((r) => eeRecipe[line + '.' + r.level]);
    if (!rec.some(Boolean)) continue; // not crafted at all
    if (rec.slice(1).some((r) => !r)) { skipped.push(line + ' (missing upgrade recipes)'); continue; }
    const name = nameOf(line);
    if (!name) { skipped.push(line + ' (no name)'); continue; }
    const roles = new Set();
    for (const r of recs) for (const t of r.tags || []) {
        const tt = NOBLE_ROLE_FIX[t] || t;
        if (NOBLE_ROLE_TAGS.includes(tt)) roles.add(tt);
    }
    if (!roles.size) for (const t of [...NOBLE_ROLE_TAGS, ...Object.keys(NOBLE_ROLE_FIX)]) if (line.includes('.' + t)) roles.add(NOBLE_ROLE_FIX[t] || t);
    const u = [...new Set(NOBLE_ROLE_TAGS.filter((t) => roles.has(t)).map(roleName))];
    u.forEach((n) => nobleRoleSet.add(n));
    const entry = {
        id: line, name, ds: descOf(line), cat: NOBLE_CAT[slot], tier: recs[0].tier || null, el: null,
        u, mc: recs[0].maxCraft || 1, bp: null,
        lv: recs.map((r, i) => {
            const c = {};
            for (const [k, v] of Object.entries((rec[i] && rec[i].inputs) || {})) {
                c[k] = base(v);
                if (!mats[k]) mats[k] = nameOf(k) || k.replace(/^mat\./, '');
                if (!(k in matIcons)) matIcons[k] = matIconOf(k);
            }
            const m = {};
            for (const [k, v] of Object.entries(r.mods || {})) {
                m[k] = Math.round(v * 10000) / 10000;
                if (!statNames[k]) statNames[k] = (modInfo[k] && modInfo[k].locName) || nameOf(k) || k;
                if (!(k in statIcons)) statIcons[k] = statIconOf(k);
                if (!(k in statPct)) statPct[k] = modInfo[k] ? (modInfo[k].displayType === '%' ? 1 : 0) : (k.startsWith('bst.') ? 1 : 0);
            }
            return { p: 0, c, m };
        }),
    };
    if (!rec[0]) entry.q = 1;
    out.push(entry);
}
const nobleRoleOrder = [...new Set(NOBLE_ROLE_TAGS.map(roleName))].filter((n) => nobleRoleSet.has(n));
UNIT_ORDER.push(...nobleRoleOrder.filter((n) => !UNIT_ORDER.includes(n)));

const CAT_ORDER = ['Banners', 'Mining Banners', 'Weapons', 'Armor', 'Ammo', 'Shields', 'Machine Parts', 'Titan Gear', 'Noble Helmets', 'Noble Weapons', 'Noble Armor', 'Other'];
out.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || (b.tier || 0) - (a.tier || 0) || a.name.localeCompare(b.name));
// Material display names the loc table spells as ids or not at all.
mats.silver = 'Silver';
for (const [k, v] of Object.entries(MAT_NAME_FIX)) if (mats[k]) mats[k] = v;

const js = `/* GENERATED by screenshot-tests/gen-craft-data.mjs — do not hand-edit.
   Craft Planner data from the game extraction. CraftItems[i] = { id, name,
   ds (in-game description, may hold <b>), cat, tier, el (element), u (unit classes with a slot that takes it), mc (most copies you can craft), bp: { s: shard material id, n: shards } or null,
   lv: [ { p: power, c: { materialId: baseCost }, m: { statId: value } } ] }
   where lv[0] is the level-1 craft. Costs are base values (before
   research/event discounts). CraftMaterialNames / CraftStatNames map ids
   to in-game names; CraftMaterialIcons (assets/ResourceIcons/<name>.webp)
   and CraftStatIcons (assets/<dir/name>.webp) to game icons, null if none.
   Noble gear (cat Noble Helmets / Weapons / Armor): u lists noble roles,
   q: 1 marks a quest item whose level 1 is not crafted, and
   CraftStatPct[statId] = 1 / 0 says whether a noble stat is a percent. */
var CraftItems = ${JSON.stringify(out)};
var CraftMaterialNames = ${JSON.stringify(mats)};
var CraftStatNames = ${JSON.stringify(statNames)};
var CraftMaterialIcons = ${JSON.stringify(Object.fromEntries(Object.entries(matIcons).filter(([, v]) => v)))};
var CraftStatIcons = ${JSON.stringify(Object.fromEntries(Object.entries(statIcons).filter(([, v]) => v)))};
var CraftUnitOrder = ${JSON.stringify(UNIT_ORDER)};
var CraftStatPct = ${JSON.stringify(statPct)};
`;
fs.writeFileSync(path.join(repoRoot, 'scripties/craftData.js'), js);
const byCat = {};
out.forEach((e) => { byCat[e.cat] = (byCat[e.cat] || 0) + 1; });
console.log('wrote scripties/craftData.js:', out.length, 'lines', JSON.stringify(byCat), (js.length / 1024).toFixed(0) + ' KB');
console.log('skipped', skipped.length + ':\n  ' + skipped.join('\n  '));
