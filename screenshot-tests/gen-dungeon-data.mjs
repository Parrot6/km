// Generates scripties/dungeonData.js — the Dungeons sheet's data: every
// dungeon that sits on the county map today, with who may enter, how long
// each room takes, the noble XP and the player rewards per room, and the
// cooldown it leaves on the nobles.
// NOT part of the app runtime: run manually when the extraction refreshes.
//
//   node screenshot-tests/gen-dungeon-data.mjs <gamedata-zip-root>
//
// <gamedata-zip-root> is the unzipped km-gamedata release (it has
// joined/ and extracted/).
//
// Map records ct.dun.* name a dungeon config (dun.ct.*.rps.N). Each config
// has 20 events, one per room; an event may carry a filter (a Delve
// talent, a Perceptive trait) that the party needs before that room opens.
// Times, XP and cooldowns are BASE values (formula rmod/mod defaults),
// before research, talents and event boosts. Player rewards come from the
// resolved loot CSV (probability %, average count).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const zipRoot = process.argv[2];
if (!zipRoot) { console.error('usage: gen-dungeon-data.mjs <gamedata-zip-root>'); process.exit(1); }
const readJsonl = (p) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const proto = (n) => readJsonl(path.join(zipRoot, 'extracted/prototypes', n + '.jsonl'));
const loc = JSON.parse(fs.readFileSync(path.join(zipRoot, 'extracted/loc-en-US/localization/kmdata.en-US.json'), 'utf8'));

const lastNum = (v) => {
    if (typeof v === 'number') return v;
    const m = String(v).match(/(-?[\d.]+)\)\s*$/) || String(v).match(/^formula:\s*(-?[\d.]+)/);
    if (!m) throw new Error('unreadable value ' + v);
    return +m[1];
};
const xpBase = (v) => {
    const m = String(v).match(/^formula:\s*([\d.]+)\s*\*/);
    if (!m) throw new Error('unreadable xp ' + v);
    return +m[1];
};

// Loot: table_id -> [[item_id, pct, avg]]
const loot = {};
const itemNames = {};
const csv = fs.readFileSync(path.join(zipRoot, 'joined/loot/lt.ct.csv'), 'utf8').split('\n');
for (const line of csv.slice(1)) {
    if (!line.startsWith('lt.ct.dun.')) continue;
    const [tid, id, name, pct, avg] = line.split(',');
    (loot[tid] = loot[tid] || []).push([id, +pct, +avg]);
    itemNames[id] = name;
}

// Talent and trait tags -> readable requirement text.
const talentByTag = {};
for (const t of proto('etal')) for (const tag of t.tags || []) {
    if (!talentByTag[tag]) talentByTag[tag] = loc[t.id] || loc[t.name];
}
const reqText = (f) => {
    if (!f) return '';
    const out = [];
    for (const tag of f.talentTags || []) {
        if (tag === 'delve') out.push('a Delve talent');
        else out.push((talentByTag[tag] || tag) + ' talent');
    }
    for (const tag of f.traitTags || []) {
        if (tag === 'extra.room') out.push('a Perceptive trait');
        else if (!tag.startsWith('!')) out.push(tag + ' trait');
    }
    return out.join(' + ');
};

const traits = Object.fromEntries(proto('etr').map((t) => [t.id, t]));
const duns = Object.fromEntries(proto('dun').map((d) => [d.id, d]));

// Group the live map records by the config they point at.
const byConfig = {};
for (const c of proto('ct')) {
    if (!c.id.startsWith('ct.dun.') || !c.dungeon || c.deleted) continue;
    const name = loc[c.id] || loc[c.name];
    if (!name) continue;
    // .ab copies are alternate map spawns; their names only count when the
    // config has no regular record (beq.ab.1 calls itself "Small Dungeon").
    const ab = /\.ab(\.|$)/.test(c.id);
    const g = (byConfig[c.dungeon] = byConfig[c.dungeon] || { main: new Set(), ab: new Set() });
    g[ab ? 'ab' : 'main'].add(name);
}

const KIND = { beq: 'Battleground', neq: 'Dungeon', ruin: 'Ruins', mon: 'Monument' };
const KIND_ORDER = ['neq', 'beq', 'ruin', 'mon'];
// The game's map-building sprites (ui bundle, building.dungeon.*), saved
// as assets/DungeonIcons/building_dungeon_<x>.webp.
const DUN_ICON = (kind, tier) => 'DungeonIcons/building_dungeon_' +
    (kind === 'mon' ? 'monument1' : kind === 'ruin' ? 'ruins1' : kind + Math.min(tier, 4)) + '.webp';
const assetExists = (p) => fs.existsSync(path.join(repoRoot, 'assets', p));
const out = [];
for (const [cfgId, g] of Object.entries(byConfig)) {
    const names = g.main.size ? g.main : g.ab;
    const d = duns[cfgId];
    if (!d) throw new Error('missing dungeon config ' + cfgId);
    const kind = cfgId.split('.')[2];
    let exh = null;
    const rooms = d.events.map((e, i) => {
        const pen = Object.keys(e.elitePenalty || {})[0]
            || Object.keys(e.eliteRewardV3 || {}).find((k) => k.startsWith('etr.'));
        if (pen && !exh) exh = pen;
        const lt = Object.keys(e.playerRewardV3 || {})[0];
        if (lt && !loot[lt]) throw new Error('no loot rows for ' + lt);
        return {
            t: lastNum(e.timeV3),
            xp: xpBase(e.eliteRewardV3['mat.elite.xp']),
            req: reqText(e.filter),
            loot: lt ? loot[lt].map(([id, p, a]) => [id, p, Math.round(a * 100) / 100]) : [],
        };
    });
    const tr = traits[exh];
    const entryReq = reqText({ talentTags: d.filter.talentTags });
    out.push({
        id: cfgId,
        kind,
        kindName: KIND[kind] || kind,
        tier: d.level,
        names: [...names].sort(),
        lvl: d.filter.level,
        nobles: [d.minElites, d.maxElites],
        roomsNeeded: d.roomsNeeded,
        entryReq,
        icon: assetExists(DUN_ICON(kind, d.level)) ? DUN_ICON(kind, d.level) : '',
        cooldown: tr ? {
            name: loc[tr.id] || tr.id, secs: lastNum(tr.time),
            icon: tr.sprite && assetExists('ResourceIcons/' + tr.sprite + '.webp') ? 'ResourceIcons/' + tr.sprite + '.webp' : '',
        } : null,
        rooms,
    });
}
out.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.tier - b.tier);

const body = '/* GENERATED by screenshot-tests/gen-dungeon-data.mjs — do not hand-edit. */\n'
    + 'var DungeonData = ' + JSON.stringify(out) + ';\n'
    + 'var DungeonItemNames = ' + JSON.stringify(itemNames) + ';\n';
fs.writeFileSync(path.join(repoRoot, 'scripties/dungeonData.js'), body);
console.log('dungeons', out.length, 'bytes', body.length);
for (const d of out) console.log(d.id, d.names.join(' / '), d.lvl, d.nobles, d.entryReq, d.cooldown && d.cooldown.name, d.rooms.length);
