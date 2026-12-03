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
//       // entry = [traitIdx, tier, pct, tickets]  (tickets added v1.180)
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

// Case-insensitive map of the icon library: lowercased filename -> actual.
const iconsDir = path.join(repoRoot, 'assets', 'Icons');
const iconFiles = {};
for (const f of fs.readdirSync(iconsDir)) iconFiles[f.toLowerCase()] = f;

function traitIcon(traitName) {
    // "Charismatic 2" rolls the Charismatic icon: strip the trailing
    // level number, then apply the app's slug rule.
    const base = traitName.replace(/\s+\d+$/, '');
    const slug = base.toLowerCase().replaceAll('-', '').replaceAll(' ', '')
        .replaceAll('(', '_').replaceAll(')', '').replaceAll('.', '');
    const actual = iconFiles[('icon_lg_traits_' + slug + '_mRes.png').toLowerCase()];
    return actual ? 'assets/Icons/' + actual : null;
}

const traitIndex = new Map();   // trait_name -> idx
const traitRows = [];           // [name, icon|null, traitId]
function traitIdx(name, traitId) {
    if (!traitIndex.has(name)) {
        traitIndex.set(name, traitRows.length);
        traitRows.push([name, traitIcon(name), traitId]);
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
            return [ti, e.tier, Math.round(e.effective_pct * 100) / 100, tickets === undefined ? null : tickets];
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
