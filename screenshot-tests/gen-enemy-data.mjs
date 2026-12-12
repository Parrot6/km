// Generates scripties/enemyData.js — the Enemies sheet's data: every NPC
// enemy unit in the game data (Cinderbone orcs, Graveborn undead, bandits
// and Frostraiders, Blood Dune elves, titans, bosses and dragons), one
// entry per enemy with a row per tier or level, its unit type, element
// and race, how it trades damage against each troop class, and the map
// places and quest battles that show it.
// NOT part of the app runtime: run manually when the extraction refreshes.
//
//   node screenshot-tests/gen-enemy-data.mjs <gamedata-zip-root>
//
// <gamedata-zip-root> is the unzipped km-gamedata release (it has
// joined/ and extracted/). Units come from the committed
// data/gamedata/units.json; the places that show a unit come from the
// city templates (ct.*: largeUnitId / smallUnitId) and camps (cp.*:
// centerUnitId) in the release's raw prototypes, named from the en-US
// table (cityinfo.<name>.familyname).
//
// HP, DPS, speed and range are BASE values (the default of each
// formula:mod(...)), before research, talents and event boosts.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const zipRoot = process.argv[2];
if (!zipRoot) { console.error('usage: gen-enemy-data.mjs <gamedata-zip-root>'); process.exit(1); }
const readJsonl = (p) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const proto = (n) => readJsonl(path.join(zipRoot, 'extracted/prototypes', n + '.jsonl'));
const loc = JSON.parse(fs.readFileSync(path.join(zipRoot, 'extracted/loc-en-US/localization/kmdata.en-US.json'), 'utf8'));
const units = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/gamedata/units.json'), 'utf8'));

// formula:mod(source,'unithp',1080) -> 1080
const base = (v) => {
    if (v == null) return null;
    if (typeof v === 'number') return v;
    const m = String(v).match(/(-?[\d.]+)\)\s*$/) || String(v).match(/^formula:\s*(-?[\d.]+)\s*$/);
    return m ? +m[1] : null;
};
const IMMORTAL_HP = 1e12; // the "immortal" bosses carry 10^16 HP

// ---------------------------------------------------------------------------
// Which units are enemies: every NPC unit, minus the injured copies.
// ---------------------------------------------------------------------------
const enemies = units.filter((u) => !u.playerBuildable && /(^|\.)npc(\.|$)/.test(u.id) && !/\.inj$/.test(u.id));

// One entry per enemy: the unit id with its tier/level number taken out
// (un.npc.rps.orc.axe.lrg3 -> un.npc.rps.orc.axe.lrg,
//  un.npc.rps.hum.boss20.immortal -> un.npc.rps.hum.boss.immortal).
// Season/event codes (sf2, gen1s3, fos26) are part of the name, not a tier.
const familyKey = (id) => id.split('.').filter((seg, i, all) => !(i === all.length - 1 && /^\d+$/.test(seg))).map((seg, i, all) => {
    if (i < 2) return seg;
    if (/^(sf|gen|fos|s)\d/.test(seg)) return seg;
    const m = seg.match(/^([a-z]+)\d+([a-z]?)$/);
    return m ? m[1] + (m[2] && i === all.length - 1 ? '' : m[2]) : seg;
}).join('.');

const tagsOf = (u) => new Set([...(u.tags || []), ...(u.combatTags || [])]);
const raceOf = (u, t) => {
    if (u.coding[0] === 'dragon') return 'dragon';
    if (t.has('elf')) return 'elf';
    if (t.has('und') || t.has('undead') || /\.(und|frund)\./.test(u.id)) return 'und';
    if (t.has('orc') || /\.(orc|forc|redt|nux)\./.test(u.id)) return 'orc';
    return 'hum';
};
const elementOf = (u, t) => {
    if (u.elementalType) return u.elementalType;
    if (t.has('fire')) return 'fire';
    if (t.has('frst') || t.has('frost')) return 'frost';
    if (t.has('lightning')) return 'lightning';
    if (/\.(forc)\./.test(u.id)) return 'fire';
    if (/\.(frst|frund)\./.test(u.id)) return 'frost';
    return 'normal';
};
const classOf = (u) => {
    const [a, b] = u.coding;
    if (a === 'dragon') return 'dragon';
    if (a === 'titan') return 'titan';
    if (a === 'machine') return b === 'siege' ? 'siege' : 'assault';
    if (/^boss/.test(b)) return 'boss';
    return { infantry: 'infantry', ranged: 'ranged', mounted: 'cavalry' }[b] || b;
};
// The game's damage/armour type (its rock-paper-scissors type).
const typeOf = (u, t) => {
    const r = u.rpsType;
    if (['light', 'medium', 'heavy', 'arrow', 'bolt', 'boulder'].includes(r)) return r;
    if (r === 'dragon') return 'dragon';
    if (t.has('arr')) return 'arrow';
    if (t.has('blt')) return 'bolt';
    if (t.has('bldr')) return 'boulder';
    if (t.has('hvy') || t.has('heavy')) return 'heavy';
    if (t.has('med') || t.has('medium')) return 'medium';
    if (t.has('light') || t.has('lt')) return 'light';
    return null;
};
const isBoss = (u, t) => u.rpsType === 'boss' || t.has('boss') || /\.boss/.test(u.id) || /^boss/.test(u.coding[1]);

// Icon: the game's own unit art where the repo or the icon pack has it,
// else the faction crest (the sheet falls back on race).
const RESEARCH_ICONS = new Set(fs.readdirSync(path.join(repoRoot, 'assets/ResearchIcons')));
const ENEMY_ICONS = new Set(fs.readdirSync(path.join(repoRoot, 'assets/EnemyIcons')));
// Checked in this order: 'arc' also marks arcing shots (catapults,
// trebuchets) and 'swd' also marks sword-armed cavalry.
const HUM_ICON = [['cav', 'cavalry'], ['lan', null], ['cat', 'catapult'], ['trb', 'trebuchet'], ['ram', 'batteringram'], ['bal', null], ['xbw', 'crossbowman'], ['arc', 'archer'], ['bow', 'archer'], ['axe', 'axmen'], ['swd', 'swordsman']];
const TITAN_ICON = { sparkgolem: 'sparkgolems', frostgiant: 'frostgiants', nightstalker: 'nightstalkers', dunerider: 'duneriders' };
const iconOf = (u, t) => {
    const s = String(u.sprite || '').toLowerCase();
    if (raceOf(u, t) === 'elf' && /^unit_undead/.test(s)) return null; // stand-in undead art in the game data
    if (ENEMY_ICONS.has(s + '.webp')) return 'EnemyIcons/' + s + '.webp';
    if (s === 'combat_hillgiant') return 'EnemyIcons/unit_hillgiant.webp';
    const ti = s.match(/(sparkgolem|frostgiant|nightstalker|dunerider)_tier(\d)/);
    if (ti) return 'UnitPortraits/' + TITAN_ICON[ti[1]] + '-' + ti[2] + '.png';
    if (raceOf(u, t) === 'hum') {
        const hit = HUM_ICON.find(([k]) => t.has(k));
        const f = hit && hit[1];
        if (f) {
            for (let n = Math.min(u.tier || 1, 4); n >= 1; n--) {
                if (RESEARCH_ICONS.has('unit-' + f + n + '.webp')) return 'ResearchIcons/unit-' + f + n + '.webp';
            }
            for (let n = 1; n <= 4; n++) {
                if (RESEARCH_ICONS.has('unit-' + f + n + 'b.webp')) return 'ResearchIcons/unit-' + f + n + 'b.webp';
            }
        }
    }
    return null;
};

// Damage multipliers against each troop class, from the unit's vs table.
const VS_CLASSES = [['unit,infantry', 'Infantry'], ['unit,ranged', 'Ranged'], ['unit,mounted', 'Cavalry'], ['machine,assault', 'Machines'], ['machine,siege', 'Siege'], ['building,gate', 'Gates'], ['building,wall', 'Walls']];
const vsOf = (u) => {
    const out = [];
    for (const [k, label] of VS_CLASSES) {
        const e = (u.vs || []).find((v) => v.filter.join(',') === k);
        if (e && e.damage != null && e.damage !== 1) out.push([label, e.damage]);
    }
    return out;
};

// ---------------------------------------------------------------------------
// Where each unit shows up: map places (ct.*) and camps/bosses (cp.*).
// ---------------------------------------------------------------------------
const placeName = (name) => loc['cityinfo.' + name + '.familyname'] || loc['cityinfo.' + name + '.msg'] || null;
const isQuest = (name) => /^ct\.(b\d|alkaz|harv|qst|tut)\./.test(name) || /\.(c\d+)\.(cmp|view)\./.test(name);
const seenAt = {}; // unit id -> Map(placeName -> {q, lo, hi})
for (const r of [...proto('ct'), ...proto('cp')]) {
    const ids = [r.largeUnitId, r.smallUnitId, r.centerUnitId].filter(Boolean);
    if (!ids.length) continue;
    const name = placeName(r.name);
    if (!name) continue;
    for (const id of ids) {
        const m = (seenAt[id] = seenAt[id] || new Map());
        const p = m.get(name) || { q: isQuest(r.name), lo: Infinity, hi: -Infinity };
        if (r.level != null) { p.lo = Math.min(p.lo, r.level); p.hi = Math.max(p.hi, r.level); }
        m.set(name, p);
    }
}

// ---------------------------------------------------------------------------
// Build the entries.
// ---------------------------------------------------------------------------
const fams = new Map();
for (const u of enemies) {
    const k = familyKey(u.id);
    if (!fams.has(k)) fams.set(k, []);
    fams.get(k).push(u);
}

// The level a boss or dragon row stands for: bossNN in the id, else its
// level field, else its tier.
const rowLevel = (u) => {
    const m = u.id.match(/\.boss(\d+)/);
    // boss1-boss4 are tiers; boss10-boss40 are the camp level.
    if (m) return { kind: +m[1] >= 5 ? 'Lv' : 'T', n: +m[1] };
    if (u.level != null && u.coding[0] === 'dragon') return { kind: 'Lv', n: u.level };
    return { kind: 'T', n: u.tier || 1 };
};
const r1 = (n) => n == null ? null : Math.round(n * 100) / 100;

const list = [];
for (const [key, us] of fams) {
    us.sort((a, b) => rowLevel(a).n - rowLevel(b).n || a.id.localeCompare(b.id));
    let rows = us.map((u) => {
        const lv = rowLevel(u);
        const hp = base(u.hp);
        return [lv.kind === 'T' ? 'T' + lv.n : 'Lv ' + lv.n, u.locName || u.id, u.power || 0, hp != null && hp >= IMMORTAL_HP ? -1 : hp, r1(base(u.dps)), r1(base(u.speed)), r1(base(u.range))];
    });
    // Dragons carry 110 levels: keep every 10th (and the first) so the
    // table stays readable.
    if (rows.length > 20) rows = rows.filter((r, i) => i === 0 || (parseInt(r[0].replace(/\D+/, ''), 10) % 10 === 0) || i === rows.length - 1);
    const u0 = us[0];
    const t = tagsOf(u0);
    const at = new Map();
    for (const u of us) for (const [n, p] of seenAt[u.id] || []) {
        const q = at.get(n) || { q: p.q, lo: Infinity, hi: -Infinity };
        q.lo = Math.min(q.lo, p.lo); q.hi = Math.max(q.hi, p.hi);
        at.set(n, q);
    }
    list.push({
        k: key,
        n: u0.locName || key,
        race: raceOf(u0, t),
        el: elementOf(u0, t),
        cls: classOf(u0),
        type: typeOf(u0, t),
        boss: isBoss(u0, t),
        imm: us.some((u) => (base(u.hp) || 0) >= IMMORTAL_HP),
        lrg: t.has('lrg') || t.has('large') || /\.lrg/.test(key),
        icon: iconOf(u0, t),
        vs: vsOf(u0),
        rows,
        at: [...at].map(([n, p]) => [n, p.q ? 1 : 0, isFinite(p.lo) ? p.lo : null, isFinite(p.hi) ? p.hi : null]),
    });
}

// One card per enemy: every unit family with the same name, race and
// element. Families whose numbers differ become versions inside the card
// (e.g. the world-map Ember Maul and the sentry-camp Ember Maul).
const VERSION_HINT = [[/\.immortal/, 'Immortal'], [/\.event/, 'Event'], [/\.rotr/, 'Rise of the Rot'], [/\.(sf\d|gen\d)/, 'Season'], [/^un\.dragon\.npc\.sf/, 'Season'], [/\.fc\./, 'Sentry camps'], [/\.pve\./, 'Quest battles'], [/\.rps\./, 'World map']];
const cards = new Map();
for (const f of list) {
    const ck = f.n + '|' + f.race + '|' + f.el;
    let c = cards.get(ck);
    if (!c) {
        c = { n: f.n, race: f.race, el: f.el, cls: [], type: [], boss: false, imm: false, lrg: false, icon: null, v: [] };
        cards.set(ck, c);
    }
    if (!c.cls.includes(f.cls)) c.cls.push(f.cls);
    if (f.type && !c.type.includes(f.type)) c.type.push(f.type);
    c.boss = c.boss || f.boss; c.imm = c.imm || f.imm; c.lrg = c.lrg || f.lrg;
    c.icon = c.icon || f.icon;
    const sig = JSON.stringify([f.rows.map((r) => r.slice(1)), f.vs]);
    const same = c.v.find((v) => v.sig === sig);
    if (same) {
        for (const a of f.at) if (!same.at.some((b) => b[0] === a[0])) same.at.push(a);
        same.keys.push(f.k);
        continue;
    }
    c.v.push({ sig, keys: [f.k], rows: f.rows, vs: f.vs, at: f.at.slice() });
}
const merged = [];
for (const c of cards.values()) {
    for (const v of c.v) {
        v.at.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
        if (c.v.length > 1) {
            const hint = VERSION_HINT.find(([re]) => v.keys.some((k) => re.test(k)));
            v.h = hint ? hint[1] : v.at.length ? v.at[0][0] + (v.at[0][2] != null ? ' Lv ' + v.at[0][2] : '') : 'Standard';
        }
        delete v.sig; delete v.keys;
        if (!v.vs.length) delete v.vs;
        if (!v.at.length) delete v.at;
    }
    // Versions that are placed on the map first, then by power.
    c.v.sort((a, b) => (b.at ? 1 : 0) - (a.at ? 1 : 0) || (a.rows[0][2] - b.rows[0][2]));
    const seen = {};
    for (const v of c.v) if (v.h) { seen[v.h] = (seen[v.h] || 0) + 1; }
    const n = {};
    for (const v of c.v) if (v.h && seen[v.h] > 1) { n[v.h] = (n[v.h] || 0) + 1; v.h += ' ' + n[v.h]; }
    const out = { n: c.n, race: c.race, el: c.el, cls: c.cls, type: c.type };
    if (c.boss) out.boss = 1;
    if (c.imm) out.imm = 1;
    if (c.lrg) out.lrg = 1;
    if (c.icon) out.icon = c.icon;
    out.v = c.v;
    merged.push(out);
}
const RACE_ORDER = { orc: 0, und: 1, hum: 2, elf: 3, dragon: 4 };
merged.sort((a, b) => RACE_ORDER[a.race] - RACE_ORDER[b.race] || (a.boss ? 1 : 0) - (b.boss ? 1 : 0) || a.n.localeCompare(b.n));

const out = '/* GENERATED by screenshot-tests/gen-enemy-data.mjs — do not hand-edit. */\n' +
    '// Rows: [tier or level, name, power, base HP (-1 = immortal), base DPS, speed, range].\n' +
    '// v: versions (same name, different numbers); h: what tells them apart.\n' +
    '// at: [place, 1 if a story-quest battle, lowest level, highest level].\n' +
    'var EnemyData = ' + JSON.stringify(merged) + ';\n';
fs.writeFileSync(path.join(repoRoot, 'scripties/enemyData.js'), out);
console.log('enemies:', merged.length, 'units:', enemies.length, 'bytes:', out.length);
