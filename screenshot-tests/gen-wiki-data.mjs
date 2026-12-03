// Generates the Wiki Champions datasets (scripties/wikiData/champions-*.js,
// one per tag-derived category: playable / specialist / npc / boss) in the
// generic wiki-engine shape, from the Kingdom Maker build extraction.
// NOT part of the app runtime: run manually when the extraction is refreshed.
//
//   node screenshot-tests/gen-wiki-data.mjs [extractedDir]
//
// Inputs (from the extraction dir, default ~/workspace/km-gamedata/extracted):
//   champions.json        — champion records (name/race/role/tier/slots/levels)
//   abilities-full.jsonl  — per-level ability records (locName/locDesc)
// Portrait imagery: the extraction contains no portrait images, so each
// champion is matched by name against the app's own data.js Champions
// table and inherits its Url (the Fandom-hosted portrait the champion
// picker already uses). Unmatched champions get img: null and the wiki
// renders an initial-letter tile instead.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';

const champions = JSON.parse(fs.readFileSync(path.join(extractedDir, 'champions.json'), 'utf8'));

// --- ability records: highest-level locDesc per ability base id, plus the
// full per-level records (they ship in each champion's Full Record block) ---
const abilityDesc = {};
const abilityRecords = {};
for (const line of fs.readFileSync(path.join(extractedDir, 'abilities-full.jsonl'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let rec; try { rec = JSON.parse(line); } catch { continue; }
    if (!rec.name) continue;
    (abilityRecords[rec.name] = abilityRecords[rec.name] || []).push(rec);
    if (!rec.locDesc) continue;
    if (!abilityDesc[rec.name] || (rec.level || 0) > abilityDesc[rec.name].level) {
        abilityDesc[rec.name] = { level: rec.level || 0, desc: cleanLoc(rec.locDesc) };
    }
}
for (const list of Object.values(abilityRecords)) list.sort((a, b) => (a.level || 0) - (b.level || 0));

// --- Full-record packing (v1.180; same scheme as gen-wiki-sections.mjs) ---
// Arrays of plain objects ship as { $k: [field names], $r: [[cells]] } with
// '\u0000' marking a field a record does not carry; wikiController's
// wikiUnpack restores the plain value losslessly at render time.
const PACK_MISSING = '\u0000';
function packVal(v) {
    if (Array.isArray(v)) {
        if (v.length && v.every(x => x && typeof x === 'object' && !Array.isArray(x))) {
            const keys = [];
            const seen = new Set();
            for (const o of v) for (const k of Object.keys(o)) {
                if (!seen.has(k)) { seen.add(k); keys.push(k); }
            }
            return { $k: keys, $r: v.map(o => keys.map(k => (k in o) ? packVal(o[k]) : PACK_MISSING)) };
        }
        return v.map(packVal);
    }
    if (v && typeof v === 'object') {
        const o = {};
        for (const [k, val] of Object.entries(v)) o[k] = packVal(val);
        return o;
    }
    return v;
}
function cleanLoc(s) {
    return String(s).replace(/<color=[^>]*>/gi, '').replace(/<\/color>/gi, '');
}

// --- data.js Champions Url matching (full name, then unique first name) ---
const dataJs = fs.readFileSync(path.join(repoRoot, 'scripties/data.js'), 'utf8');
const start = dataJs.indexOf('var Champions');
let depth = 0, end = -1;
const braceAt = dataJs.indexOf('{', start);
for (let j = braceAt; j < dataJs.length; j++) {
    if (dataJs[j] === '{') depth++;
    else if (dataJs[j] === '}') { depth--; if (depth === 0) { end = j; break; } }
}
const Champions = vm.runInNewContext('(' + dataJs.slice(braceAt, end + 1) + ')');
const byFull = {}, byFirst = {};
for (const key of Object.keys(Champions)) {
    byFull[key.toLowerCase()] = Champions[key];
    const f = key.split(' ')[0].toLowerCase();
    (byFirst[f] = byFirst[f] || []).push(key);
}
function portraitFor(displayName) {
    const dn = String(displayName || '').trim().toLowerCase();
    if (byFull[dn] && byFull[dn].Url) return byFull[dn].Url;
    const first = dn.split(' ')[0];
    const hits = byFirst[first] || [];
    if (hits.length === 1 && Champions[hits[0]].Url) return Champions[hits[0]].Url;
    return null;
}

// --- human-readable unit slot labels ---
const SLOT_LABELS = {
    'slot.army.hum.arc': 'Human — Archers',
    'slot.army.hum.axe': 'Human — Axemen',
    'slot.army.hum.cat': 'Human — Catapults',
    'slot.army.hum.cav': 'Human — Cavalry',
    'slot.army.hum.dps': 'Human — DPS',
    'slot.army.hum.dps.mac.old': 'Human — DPS Machine (legacy)',
    'slot.army.hum.dps.trp': 'Human — DPS Troops',
    'slot.army.hum.mac': 'Human — Machine',
    'slot.army.hum.mnr': 'Human — Mining',
    'slot.army.hum.swd': 'Human — Swordsmen',
    'slot.army.hum.tank': 'Human — Tank',
    'slot.army.hum.tank.mac.old': 'Human — Tank Machine (legacy)',
    'slot.army.hum.tank.trp': 'Human — Tank Troops',
    'slot.army.hum.trb': 'Human — Trebuchets',
    'slot.army.hum.trp': 'Human — Troops',
    'slot.army.hum.xbw': 'Human — Crossbowmen',
    'slot.army.titan.elf1.rng.arrow': 'Titan (Elf) — Ranged, Arrows',
    'slot.army.titan.elf1.tank.medium': 'Titan (Elf) — Medium Tank',
    'slot.army.titan.orc1.rng.bolt': 'Titan (Orc) — Ranged, Bolts',
    'slot.army.titan.orc1.tank.heavy': 'Titan (Orc) — Heavy Tank',
    'slot.army.titan.tank': 'Titan — Tank',
    'slot.army.titan.und1.rng.bldr': 'Titan (Undead) — Ranged, Boulders',
    'slot.army.titan.und1.tank.light': 'Titan (Undead) — Light Tank'
};
function slotLabel(id) {
    if (SLOT_LABELS[id]) return SLOT_LABELS[id];
    return id.replace(/^slot\.army\./, '').split('.').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' — ');
}

const RACES = { hum: 'Human', elf: 'Elf', orc: 'Orc', und: 'Undead', titan: 'Titan' };
const title = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

// v1.176 final form: champions ship as FOUR independent generic-engine
// datasets (scripties/wikiData/champions-<cat>.js), split by record tags:
//   playable   — no sp/npc/boss tag (166)
//   specialist — tag sp1, sp2 or sp (10)
//   npc        — tag npc (27)
//   boss       — tag boss (10)
// A champion with multiple category tags appears in each of its lists.
function categoriesOf(c) {
    const tags = new Set(c.tags || []);
    const cats = [];
    if (tags.has('sp1') || tags.has('sp2') || tags.has('sp')) cats.push('specialist');
    if (tags.has('npc')) cats.push('npc');
    if (tags.has('boss')) cats.push('boss');
    return cats.length ? cats : ['playable'];
}
const fmt = (v) => v == null ? '—' : Number(v).toLocaleString('en-US');
function toEntry(c) {
    const slots = (c.slots || []).map(s => slotLabel(s.id));
    const role = c.role ? title(c.role) : '';
    const race = c.race ? (RACES[c.race] || title(c.race)) : '';
    const det = [];
    if (slots.length) det.push({ h: 'Unit Slot', txt: slots.join(' · ') });
    if (c.description) det.push({ h: 'About', html: c.description });
    if (c.abilityName) {
        const desc = c.abilityBase && abilityDesc[c.abilityBase] ? abilityDesc[c.abilityBase].desc : '';
        det.push({ h: 'Ability — ' + c.abilityName, html: desc || '<i>No ability text available.</i>' });
    }
    if (c.levels && c.levels.length) {
        det.push({
            h: 'Level Progression',
            tbl: { hd: ['Level', 'Power', 'Champion XP'], rows: c.levels.map(l => [String(l.level), fmt(l.power), fmt(l.points)]) }
        });
    }
    // Full Record (v1.180): the complete extracted champion record plus its
    // complete per-level ability records — nothing curated out.
    const rawPayload = [c, ...(c.abilityBase && abilityRecords[c.abilityBase] ? abilityRecords[c.abilityBase] : [])];
    det.push({ h: 'Full Record', raw: packVal(rawPayload) });
    return {
        n: String(c.displayName || '').trim(),
        sub: slots.join(' · '),
        chips: [role, race, c.tier ? 'Tier ' + c.tier : '', c.elementalType ? title(c.elementalType) : ''].filter(Boolean),
        img: portraitFor(c.displayName),
        fac: { role, race },
        det
    };
}
const byCat = { playable: [], specialist: [], npc: [], boss: [] };
for (const c of champions) for (const cat of categoriesOf(c)) byCat[cat].push(toEntry(c));
const outDir2 = path.join(repoRoot, 'scripties', 'wikiData');
fs.mkdirSync(outDir2, { recursive: true });
let withImg = 0;
for (const [cat, entries] of Object.entries(byCat)) {
    entries.sort((a, b) => a.n.localeCompare(b.n));
    withImg += entries.filter(e => e.img).length;
    const body = '/* GENERATED by screenshot-tests/gen-wiki-data.mjs — do not hand-edit. */\n'
        + 'var WikiSecData = WikiSecData || {};\n'
        + 'WikiSecData["champions-' + cat + '"] = ' + JSON.stringify(entries) + ';\n';
    fs.writeFileSync(path.join(outDir2, 'champions-' + cat + '.js'), body);
    console.log('champions-' + cat + ': ' + entries.length + ' entries, ' + (body.length / 1024).toFixed(0) + ' KB');
}
console.log('portrait imagery on', withImg, 'category entries');
