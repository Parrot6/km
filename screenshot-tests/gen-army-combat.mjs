// Generates scripties/armyCombatData.js — the data behind the Army card's
// target "DPS / health estimate" popup: each player troop's damage-vs-type
// table and combat tags, the enemy units behind each Army target, the
// game's modifier / boost definitions (what a stat applies to and what
// target tag it counts against), element gear presets, and the lookups
// that turn noble, champion and banner stats back into game modifier keys.
// NOT part of the app runtime: run manually when the extraction refreshes.
//
//   node screenshot-tests/gen-army-combat.mjs <gamedata-zip-root>
//
// <gamedata-zip-root> is the unzipped km-gamedata release (it has
// joined/ and extracted/). Units, battle equipment, banners, elite
// talents and champion passives come from the committed data/gamedata/;
// modifier (mod.*) and boost (bst.*) definitions, camps (cp.*), city
// templates (ct.*), army records and the en-US table come from the
// release's raw prototypes.
//
// What the game data says (and the popup uses):
//  - unit dps / hp are formula:mod(source,'unitdps'|'unithp',BASE): BASE
//    times (1 + the sum of matching mult mods of that type).
//  - each attacker has a "vs" table keyed by the target's coding
//    (unit/infantry, unit/ranged, machine/siege, ...) with a damage factor.
//  - boosts (bst.*) are offensive or defensive against a combat TAG:
//    offensive = more damage to targets carrying the tag, defensive = less
//    damage taken from attackers carrying it.
//  - an elemental weapon swaps the unit's "nrml" tag for its element
//    (unitCombatTags fire / frst / lightning, "-nrml") and carries an
//    offensive boost against another element (fire -> nrml + lightning,
//    frost -> fire, lightning -> frst); elemental armor carries a
//    defensive boost against its own element.
// What it does not say (assumed in the app, and labelled there): how
// offensive and defensive boosts combine (assumed x(1+off)/(1+def)), crit
// chance, ability damage, research, and the gear's exact tier and level
// (the army only stores the element; the popup offers a gear tier).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const zipRoot = process.argv[2];
if (!zipRoot) { console.error('usage: gen-army-combat.mjs <gamedata-zip-root>'); process.exit(1); }
const readJsonl = (p) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const proto = (n) => readJsonl(path.join(zipRoot, 'extracted/prototypes', n + '.jsonl'));
const gd = (f) => JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/gamedata', f), 'utf8'));
const loc = JSON.parse(fs.readFileSync(path.join(zipRoot, 'extracted/loc-en-US/localization/kmdata.en-US.json'), 'utf8'));
const runScript = (rel, names) => {
    const sb = {};
    vm.createContext(sb);
    vm.runInContext(fs.readFileSync(path.join(repoRoot, rel), 'utf8') + '\n;' + names.map((n) => 'this.' + n + '=' + n + ';').join(''), sb);
    return sb;
};

const units = gd('units.json');
const unitById = Object.fromEntries(units.map((u) => [u.id, u]));
const base = (v) => {
    if (v == null) return null;
    if (typeof v === 'number') return v;
    const m = String(v).match(/(-?[\d.]+)\)\s*$/) || String(v).match(/^formula:\s*(-?[\d.]+)\s*$/);
    return m ? +m[1] : null;
};
const r3 = (n) => Math.round(n * 1000) / 1000;

// ---------------------------------------------------------------------------
// Modifier / boost definitions (combat-relevant only).
//   mods[key] = [kind, tag, filter]
//   kind: 'dps' | 'hp' (mult mods of type unitdps / unithp),
//         'off' | 'def' (boosts; tag = the combat tag they count against)
//   filter: { t: [unit tags, any-of], c: [codings], ct / bt: [combat tags
//             the unit must carry, any-of], k: ['pve'|'pvp'] battle kinds,
//             bio: 1 = only in some biomes (the app skips these) }
// ---------------------------------------------------------------------------
const modRecs = Object.fromEntries(proto('mod').map((r) => [r.id, r]));
const bstRecs = Object.fromEntries(proto('bst').map((r) => [r.id, r]));
const modDef = (key) => {
    const m = modRecs[key];
    if (m) {
        if (m.modType !== 'mult' || (m.type !== 'unitdps' && m.type !== 'unithp')) return null;
        const f = {};
        const pf = m.prototypeFilter || {};
        if (pf.tags) f.t = pf.tags;
        if (pf.codings) f.c = pf.codings.map((c) => c.join('.'));
        if (m.modifierFilter && m.modifierFilter.combatTags) f.ct = m.modifierFilter.combatTags;
        if (m.battalionFilter && m.battalionFilter.combatTags) f.bt = m.battalionFilter.combatTags;
        const ef = m.entityFilter || {};
        if (ef.biomes) f.bio = 1; // only in some biomes: not counted
        if (ef.kinds && ef.kinds.some((k) => k === 'pve' || k === 'pvp')) f.k = ef.kinds;
        return [m.type === 'unitdps' ? 'dps' : 'hp', null, f];
    }
    const b = bstRecs[key];
    if (b) {
        const f = {};
        if (b.battalionPrototypeFilter && b.battalionPrototypeFilter.tags) f.t = b.battalionPrototypeFilter.tags;
        return [b.boostType === 'offensive' ? 'off' : 'def', b.boostTag, f];
    }
    return null;
};
const mods = {};
const useMod = (key) => {
    if (key in mods) return !!mods[key];
    const d = modDef(key);
    mods[key] = d;
    return !!d;
};

// ---------------------------------------------------------------------------
// Units.
// ---------------------------------------------------------------------------
const vsTable = (u) => {
    const out = {};
    for (const v of u.vs || []) if (v.damage != null) out[v.filter.join('.')] = v.damage;
    return out;
};
const unitMods = (u) => {
    const out = {};
    for (const [k, v] of Object.entries(u.mods || {})) if (useMod(k)) out[k] = v;
    return out;
};
const unitTags = (u) => [...new Set([...(u.tags || []), ...(u.combatTags || [])])];

const { ARMY_UNIT_STATS } = runScript('scripties/unitStatsData.js', ['ARMY_UNIT_STATS']);
const player = {};
for (const byTier of Object.values(ARMY_UNIT_STATS)) {
    for (const s of Object.values(byTier)) {
        const u = unitById[s.id];
        if (!u) continue;
        player[u.id] = { c: u.coding.join('.'), t: unitTags(u), ct: u.combatTags || [], vs: vsTable(u), m: unitMods(u) };
    }
}

const IMMORTAL_HP = 1e12;
const enemy = {};
const addEnemy = (id) => {
    const u = unitById[id];
    if (!u) return false;
    if (!enemy[id]) {
        const hp = base(u.hp);
        enemy[id] = {
            n: u.locName || id, hp: hp != null && hp >= IMMORTAL_HP ? -1 : hp, dps: base(u.dps),
            c: u.coding.join('.'), ct: u.combatTags || [], vs: vsTable(u), m: unitMods(u), el: u.elementalType || null
        };
    }
    return true;
};

// ---------------------------------------------------------------------------
// Targets: the Army tab's target names -> level -> enemy unit ids.
// ---------------------------------------------------------------------------
const tsrc = fs.readFileSync(path.join(repoRoot, 'scripties/armyTemplates.js'), 'utf8');
const groups = vm.runInNewContext('(' + tsrc.match(/var ARMY_TARGET_GROUPS = (\[[\s\S]*?\n\]);/)[1] + ')');
const placeName = (name) => loc['cityinfo.' + name + '.familyname'] || loc['cityinfo.' + name + '.msg'] || null;
const combatTime = Object.fromEntries(proto('combat').map((c) => [c.id, c.damageTimeMS]));
const camps = proto('cp');
const cities = proto('ct');

// Bosses: the Army tab's names -> the camp records (cp.*) behind them.
// The tab's older generic names are the same camps: "Bandit Boss" is the
// Stonecrusher (army.hum.boss.easy, bandit sigil), "Cinderbone Boss" the
// Cinderbone Enforcers (cp.orc.boss.easy), "Graveborn Boss" the Bleakfrost
// Council (cp.und.boss.easy).
const BOSS_CAMPS = {
    'Stonecrusher': ['cp.hum.boss.easy'],
    'Bandit Boss': ['cp.hum.boss.easy'],
    'Cinderbone Boss': ['cp.orc.boss.easy'],
    'Graveborn Boss': ['cp.und.boss.easy'],
    'Graveborn Queen': ['cp.und.boss.med'],
    'Immortal Cinderbone Enforcer': ['cp.orc.boss.easy.unbeatable'],
    'Immortal Bleakfrost Council': ['cp.und.boss.easy.unbeatable'],
    'Immortal Bleakfrost Warden': ['cp.und.boss.easy.unbeatable.gen1s3'],
    'Immortal Hill Giant': ['cp.hg.boss.unbeatable'],
    'Immortal Tarum': ['cp.hg.boss.unbeatable'],
    'Tarum the Immortal': ['cp.hg.boss.unbeatable', 'cp.hum.boss.easy.unbeatable.gen2s4']
};
const targets = {};
const setLevel = (t, lv, ids, note) => {
    ids = ids.filter(addEnemy);
    if (!ids.length) return;
    const e = (t.lv[lv] = t.lv[lv] || []);
    for (const id of ids) if (e.indexOf(id) < 0) e.push(id);
    if (note) t.note = note;
};
for (const g of groups) {
    for (const [name, levels, el] of g.targets) {
        const t = { el: el || g.element || null, lv: {} };
        if (g.group === 'Bosses') t.boss = 1;
        const want = new Set(levels);
        if (BOSS_CAMPS[name]) {
            for (const r of camps) {
                if (BOSS_CAMPS[name].indexOf(r.name) < 0 || !r.centerUnitId) continue;
                setLevel(t, r.level, [r.centerUnitId]);
                if (r.combatId && combatTime[r.combatId]) t.fight = combatTime[r.combatId] / 1000;
            }
        } else if (name === 'Cinderbone Vanguard') {
            // The event camp carries no unit; its army records name the four
            // "Cinderbone Vanguard" units (boss1-4.event). Level -> unit by
            // tens (10-19 -> boss1 ... 40 -> boss4): an assumption.
            for (const lv of levels) setLevel(t, lv, ['un.npc.rps.forc.lit.boss' + Math.min(4, Math.max(1, Math.floor(lv / 10))) + '.event']);
            t.guess = 1;
        } else {
            // Camps, forts and armies: the units the city template shows
            // (largeUnitId / smallUnitId). They stand for the garrison's
            // unit types; the garrison's size is not in the data.
            for (const r of [...cities, ...camps]) {
                if (placeName(r.name) !== name || !want.has(r.level)) continue;
                setLevel(t, r.level, [r.largeUnitId, r.smallUnitId, r.centerUnitId].filter(Boolean));
            }
        }
        targets[name] = t;
    }
}

// ---------------------------------------------------------------------------
// Element gear presets: the typical (median) max-level weapon / armor of
// each element and tier, and the tags an elemental weapon gives its unit.
// ---------------------------------------------------------------------------
const EL = { normal: 'Physical', fire: 'Fire', frost: 'Ice', lightning: 'Lightning' };
const beq = gd('battle-equipment.json').filter((r) => !/event|kvk|bp[a-z]{3}\d/.test(r.id));
const beqLines = new Map();
for (const r of beq) {
    const slot = (r.tags || []).includes('mnu_wpn') ? 'wpn' : (r.tags || []).includes('mnu_arm') ? 'arm' : null;
    if (!slot || !EL[r.elementalType] || !r.tier) continue;
    const k = r.name;
    const cur = beqLines.get(k);
    if (!cur || r.level > cur.level) beqLines.set(k, { ...r, slot });
}
const median = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };
const gear = { wpn: {}, arm: {}, tags: {} };
const buckets = {};
for (const r of beqLines.values()) {
    const k = r.slot + '|' + EL[r.elementalType] + '|' + r.tier;
    (buckets[k] = buckets[k] || []).push(r);
    if (r.slot === 'wpn' && r.unitCombatTags && r.unitCombatTags.length) gear.tags[EL[r.elementalType]] = r.unitCombatTags;
}
for (const [k, list] of Object.entries(buckets)) {
    const [slot, el, tier] = k.split('|');
    const keys = {};
    for (const r of list) for (const mk of Object.keys(r.mods || {})) (keys[mk] = keys[mk] || []).push(r.mods[mk]);
    const out = {};
    for (const [mk, vals] of Object.entries(keys)) {
        if (vals.length * 2 < list.length || !useMod(mk)) continue;
        // pvp-only boosts don't change a PvE estimate's shape; keep them anyway.
        out[mk] = r3(median(vals));
    }
    (gear[slot][el] = gear[slot][el] || {})[tier] = out;
}

// ---------------------------------------------------------------------------
// Stat name -> modifier key, for the noble's talent / level / gear lines
// (the app keeps those as display names). Same naming as
// gen-talent-stats.mjs (modifier locName, else the en-US string).
// ---------------------------------------------------------------------------
const modifiers = Object.fromEntries(gd('modifiers.json').map((m) => [m.id, m]));
const statName = (k) => {
    const info = modifiers[k];
    if (info && info.locName) return info.locName.replace(/\.$/, '');
    if (loc[k]) return String(loc[k]).replace(/\.$/, '');
    return k.split('.').slice(1).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
};
const names = {};
const nameKey = (n, k) => { if (!(n in names) && useMod(k)) names[n] = k; };
const { NobleGearStatNames } = runScript('scripties/nobleGearData.js', ['NobleGearStatNames']);
for (const [k, v] of Object.entries(NobleGearStatNames || {})) nameKey(v[0], k);
for (const r of gd('elite-talents.json')) for (const k of Object.keys(r.mods || {})) nameKey(statName(k), k);

// Champions: passive / level-bonus name -> [key, 1 if army-wide], per
// champion. A hero record's "mods" reach the champion's own battalion,
// its "armyMods" the whole army (heroes.jsonl).
const heroRecs = readJsonl(path.join(repoRoot, 'data/gamedata/heroes.jsonl'));
const armyWide = {};
for (const r of heroRecs) for (const k of Object.keys(r.armyMods || {})) (armyWide[r.name] = armyWide[r.name] || {})[k] = 1;
const champ = {};
for (const c of gd('champion-passives.json')) {
    const m = {};
    for (const p of c.passives || []) {
        if (p && p.passiveId && useMod(p.passiveId)) m[p.name] = [p.passiveId, (armyWide[c.championId] || {})[p.passiveId] ? 1 : 0];
    }
    if (Object.keys(m).length) champ[c.championId] = m;
}
// Level bonuses: the hero's level records (heroes.jsonl rank 1 names
// them, levelName) carry the mods; the app's ChampionDetails names each by
// its en-US string, else the modifier's locName (gen-champion-details.mjs).
const levelRows = {};
for (const r of gd('hero-levels.json')) (levelRows[r.name] = levelRows[r.name] || []).push(r);
const heroRank1 = {};
for (const r of heroRecs) if (r.level === 1) heroRank1[r.name] = r;
const lvName = (k) => loc[k] || (modifiers[k] || {}).locName || k;
for (const [hid, r] of Object.entries(heroRank1)) {
    const rows = levelRows[r.levelName || ('level.' + hid)] || [];
    for (const row of rows) {
        for (const [stream, wide] of [['mods', 0], ['armyMods', 1]]) {
            for (const k of Object.keys(row[stream] || {})) {
                if (!useMod(k)) continue;
                const m = (champ[hid] = champ[hid] || {});
                const n = lvName(k);
                if (!(n in m)) m[n] = [k, wide];
            }
        }
    }
}

// Banners: id -> mods at the banner's highest level.
const banners = {};
for (const b of gd('banners.json')) {
    if (banners[b.name] && banners[b.name].lv >= b.level) continue;
    const m = {};
    for (const [k, v] of Object.entries(b.mods || {})) if (useMod(k)) m[k] = v;
    banners[b.name] = { lv: b.level, m };
}

// Only ship the definitions something references.
const out = {
    mods: Object.fromEntries(Object.entries(mods).filter(([, v]) => v)),
    player, enemy, targets: Object.fromEntries(Object.entries(targets).filter(([, v]) => v)),
    gear, names, champ, banners
};
const js = '/* GENERATED by screenshot-tests/gen-army-combat.mjs — do not hand-edit.\n' +
    '   Army target DPS / health estimate data, from the game extraction. */\n' +
    'var ArmyCombatData = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(repoRoot, 'scripties/armyCombatData.js'), js);
const withUnits = Object.entries(out.targets).filter(([, t]) => Object.keys(t.lv).length).length;
console.log('wrote scripties/armyCombatData.js', (js.length / 1024).toFixed(1) + ' KB',
    '| mods', Object.keys(out.mods).length, '| player', Object.keys(player).length, '| enemy', Object.keys(enemy).length,
    '| targets', Object.keys(out.targets).length, '(' + withUnits + ' with units)', '| names', Object.keys(names).length,
    '| champs', Object.keys(champ).length, '| banners', Object.keys(banners).length);
