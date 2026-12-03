// Generates scripties/wikiData.js (the Wiki subsection's bundled dataset)
// from the Kingdom Maker build extraction. NOT part of the app runtime:
// run manually when the extraction is refreshed.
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

// --- ability text: highest-level locDesc per ability base id ---
const abilityDesc = {};
for (const line of fs.readFileSync(path.join(extractedDir, 'abilities-full.jsonl'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let rec; try { rec = JSON.parse(line); } catch { continue; }
    if (!rec.name || !rec.locDesc) continue;
    if (!abilityDesc[rec.name] || (rec.level || 0) > abilityDesc[rec.name].level) {
        abilityDesc[rec.name] = { level: rec.level || 0, desc: cleanLoc(rec.locDesc) };
    }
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

const out = champions.map(c => ({
    id: c.id,
    name: String(c.displayName || '').trim(),
    desc: c.description || '',
    race: c.race ? (RACES[c.race] || title(c.race)) : '',
    role: c.role ? title(c.role) : '',
    tier: c.tier || null,
    element: c.elementalType ? title(c.elementalType) : '',
    slots: (c.slots || []).map(s => slotLabel(s.id)),
    ability: c.abilityName || '',
    abilityDesc: c.abilityBase && abilityDesc[c.abilityBase] ? abilityDesc[c.abilityBase].desc : '',
    img: portraitFor(c.displayName),
    levels: (c.levels || []).map(l => [l.level, l.power, l.points])
}));
out.sort((a, b) => a.name.localeCompare(b.name));

const withImg = out.filter(c => c.img).length;
const banner = '// GENERATED by screenshot-tests/gen-wiki-data.mjs from the Kingdom Maker build\n'
    + '// extraction (champions.json + abilities-full.jsonl) and data.js portrait URLs.\n'
    + '// Do not hand-edit; re-run the generator when the extraction is refreshed.\n';
fs.writeFileSync(path.join(repoRoot, 'scripties/wikiData.js'),
    banner + 'var WikiChampions = ' + JSON.stringify(out) + ';\n');
console.log('wrote scripties/wikiData.js:', out.length, 'champions,', withImg, 'with portrait imagery');
