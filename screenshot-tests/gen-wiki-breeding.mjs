// Generates the Wiki subsection's Breeding Pools dataset
// (scripties/wikiData/breeding.js) from the resolved breeding-pool data.
// NOT part of the app runtime: run manually when the breeding data is
// refreshed.
//
//   node screenshot-tests/gen-wiki-breeding.mjs [sourceJson]
//
// Source: ~/workspace/your_files/km-breeding-wiki-data.json — per role
// (18 roles, loc display names) -> free/paid -> quality 1-6 -> entries
// { trait_id, trait_name, tier, effective_pct }, plus quality_names.
// Resolved from the game build's erol -> lt.traits.* loot-table chain by
// ~/workspace/km-gamedata/resolve-breeding.py (see km-breeding-data.md).
//
// Output shape (consumed by the custom breeding renderer in
// wikiController.js):
//   WikiSecData.breeding = [ { r: roleId, n: displayName,
//       f: [ [entry x6 qualities] ], p: [ ... ] } ]
//       // entry = [traitIdx, tier, pct, tickets]  (tickets added v1.180;
//       // roleTickets/genericTickets appended v1.191)
//   WikiBreedTraits = [ [traitName, iconPath | null, traitId], ... ]
//   WikiBreedQualities = [ 'Runt', 'Normal', ... ]
// Entries are sorted by chance descending, pct rounded to 2 decimals.
// Tickets (the trait's ticket weight within its sub-table — the number the
// chance is derived from) come from the resolver's CSV export
// (~/workspace/your_files/km-breeding-data.csv, columns:
// role,paid,quality,quality_name,trait_id,trait_name,tier,tickets,
// effective_pct), joined on role|paid|quality|trait_id. The generator
// FAILS if any entry has no CSV row: a missing join would silently ship
// a table whose chances have no visible source.
// Sub-table decomposition (v1.191): entry[4]/entry[5] are the trait's
// tickets in the ROLE sub-table and the GENERIC sub-table respectively
// (0 when absent from that sub-table), from
// ~/workspace/your_files/km-breeding-subtables.csv (same join key).
// The root table drops the two sub-tables at 1 ticket each, so the
// branch derivation is pct = 0.5*roleTickets/roleTotal +
// 0.5*genericTickets/genericTotal, with each total the sum over the
// pool's entries — this is what lets the noble Roll Pool view remove
// owned traits' tickets and renormalize exactly. (The shipped pct is
// the resolver's full-chain value; the branch model agrees with it to
// within 0.03pp — the only difference is the role sub-table's 1-ticket
// fall-through drop into the generic pool.)
// Trait icons resolve at generation time against the app's icon library
// using the app's own name convention (mainController.js:
// icon_lg_traits_<name>_mRes.png, name lowercased with -/space/()/. stripped),
// matched case-insensitively against the files actually in assets/Icons —
// only icons that exist are referenced.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = process.argv[2] || process.env.HOME + '/workspace/your_files/km-breeding-wiki-data.json';
const outPath = path.join(repoRoot, 'scripties', 'wikiData', 'breeding.js');

const src = JSON.parse(fs.readFileSync(srcPath, 'utf8'));

// --- tickets join (v1.180) ---------------------------------------------------
const csvPath = process.argv[3] || process.env.HOME + '/workspace/your_files/km-breeding-data.csv';
const csvLines = fs.readFileSync(csvPath, 'utf8').trim().split('\n');
const csvHead = csvLines[0].split(',');
const ticketsByKey = new Map();
for (const line of csvLines.slice(1)) {
    const cells = line.split(',');
    const row = {};
    csvHead.forEach((h, i) => { row[h] = cells[i]; });
    ticketsByKey.set([row.role, row.paid, row.quality, row.trait_id].join('|'), Number(row.tickets));
}
console.log('tickets CSV:', ticketsByKey.size, 'rows from', csvPath);

// --- sub-table decomposition join (v1.191) -----------------------------------
const subPath = process.argv[4] || process.env.HOME + '/workspace/your_files/km-breeding-subtables.csv';
const subLines = fs.readFileSync(subPath, 'utf8').trim().split('\n');
const subHead = subLines[0].split(',').map(h => h.trim());
const subByKey = new Map();
for (const line of subLines.slice(1)) {
    const cells = line.split(',').map(c => c.trim());
    const row = {};
    subHead.forEach((h, i) => { row[h] = cells[i]; });
    subByKey.set([row.role, row.paid, row.quality, row.trait_id].join('|'),
        [Number(row.role_tickets), Number(row.generic_tickets)]);
}
console.log('subtables CSV:', subByKey.size, 'rows from', subPath);

// Case-insensitive map of the icon library: lowercased filename -> actual.
const iconsDir = path.join(repoRoot, 'assets', 'Icons');
const iconFiles = {};
for (const f of fs.readdirSync(iconsDir)) iconFiles[f.toLowerCase()] = f;

// Sprite stems per trait id, from the extracted trait records
// (~/workspace/km-gamedata/extracted/traits.json). The game's data is
// not always spelled consistently: etr.inn.char.disin.* has locName
// "Disingenuous" but sprite "icon_lg_traits_disingenious" — the icon
// file follows the SPRITE spelling, so a display-name-derived lookup
// misses it. The sprite stem is the authoritative filename; use it as
// the fallback whenever the name-derived file does not exist (v1.193).
const spriteByTraitId = new Map();
try {
    const extractedTraits = JSON.parse(fs.readFileSync(
        process.env.HOME + '/workspace/km-gamedata/extracted/traits.json', 'utf8'));
    for (const r of extractedTraits) if (r.id && r.sprite) spriteByTraitId.set(r.id, r.sprite);
    console.log('sprite stems:', spriteByTraitId.size, 'trait records');
} catch (e) {
    console.log('sprite stems unavailable (' + e.message + ') — name-derived icons only');
}

function traitIcon(traitName, traitId) {
    // "Charismatic 2" rolls the Charismatic icon: strip the trailing
    // level number, then apply the app's slug rule.
    const base = traitName.replace(/\s+\d+$/, '');
    const slug = base.toLowerCase().replaceAll('-', '').replaceAll(' ', '')
        .replaceAll('(', '_').replaceAll(')', '').replaceAll('.', '');
    const actual = iconFiles[('icon_lg_traits_' + slug + '_mRes.png').toLowerCase()];
    if (actual) return 'assets/Icons/' + actual;
    const sprite = traitId ? spriteByTraitId.get(traitId) : null;
    if (sprite) {
        const bySprite = iconFiles[(sprite + '_mRes.png').toLowerCase()];
        if (bySprite) return 'assets/Icons/' + bySprite;
    }
    return null;
}

const traitIndex = new Map();   // trait_name -> idx
const traitRows = [];           // [name, icon|null, traitId]
function traitIdx(name, traitId) {
    if (!traitIndex.has(name)) {
        traitIndex.set(name, traitRows.length);
        traitRows.push([name, traitIcon(name, traitId), traitId]);
    }
    return traitIndex.get(name);
}

let totalEntries = 0, entriesWithIcon = 0, joinMisses = 0;
function convertPool(pool, roleId, paidLabel) {
    const out = [];
    for (let q = 1; q <= 6; q++) {
        const entries = (pool && pool[String(q)]) || [];
        const conv = entries.map(e => {
            const ti = traitIdx(e.trait_name, e.trait_id);
            totalEntries++;
            if (traitRows[ti][1]) entriesWithIcon++;
            const tickets = ticketsByKey.get([roleId, paidLabel, String(q), e.trait_id].join('|'));
            if (tickets === undefined) {
                joinMisses++;
                console.error('NO TICKETS ROW for', roleId, paidLabel, q, e.trait_id);
            }
            const sub = subByKey.get([roleId, paidLabel, String(q), e.trait_id].join('|'));
            if (sub === undefined || !Number.isFinite(sub[0]) || !Number.isFinite(sub[1])) {
                joinMisses++;
                console.error('NO SUBTABLE ROW for', roleId, paidLabel, q, e.trait_id);
            }
            return [ti, e.tier, Math.round(e.effective_pct * 100) / 100, tickets === undefined ? null : tickets,
                sub === undefined ? null : sub[0], sub === undefined ? null : sub[1]];
        });
        conv.sort((a, b) => b[2] - a[2]);
        out.push(conv);
    }
    return out;
}

const roles = src.roles.map(r => ({
    r: r.role,
    n: r.display_name,
    f: convertPool(r.free, r.role, 'free'),
    p: convertPool(r.paid, r.role, 'paid')
}));
if (joinMisses) {
    console.error('ABORT: ' + joinMisses + ' entries had no tickets row in the CSV — refusing to ship chances without their source numbers.');
    process.exit(1);
}
console.log('tickets join: ' + totalEntries + '/' + totalEntries + ' entries matched a CSV row');
const qualities = [1, 2, 3, 4, 5, 6].map(q => src.quality_names[String(q)]);

const body = '/* GENERATED by screenshot-tests/gen-wiki-breeding.mjs — do not hand-edit. */\n'
    + 'var WikiSecData = WikiSecData || {};\n'
    + 'WikiSecData.breeding = ' + JSON.stringify(roles) + ';\n'
    + 'var WikiBreedTraits = ' + JSON.stringify(traitRows) + ';\n'
    + 'var WikiBreedQualities = ' + JSON.stringify(qualities) + ';\n';
fs.writeFileSync(outPath, body);

const traitsWithIcon = traitRows.filter(t => t[1]).length;
console.log('wrote', outPath, '(' + body.length + ' bytes)');
console.log('roles:', roles.length, '| entries:', totalEntries,
    '| distinct traits:', traitRows.length,
    '| traits with icon:', traitsWithIcon,
    '| entries with icon:', entriesWithIcon);
