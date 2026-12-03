// Generates the Wiki's complete-coverage family layer (v1.180):
//   scripties/wikiData/fam-index.js        — WikiFamIndex: every prototype
//                                            family, its record count, its
//                                            chunk row-counts and the display
//                                            columns for the generic table.
//   scripties/wikiData/fam/<fam>.<i>.gz    — the family's records, packed
//                                            columnar ({$k,$r}, same scheme
//                                            as the curated datasets),
//                                            JSON-stringified, split into
//                                            ~5 MB chunks and gzipped.
// NOT part of the app runtime: run manually when the extraction is
// refreshed.
//
//   node screenshot-tests/gen-wiki-families.mjs [prototypesDir]
//
// Why gzip: the raw prototype export is 404 MB; columnar packing brings
// it to ~338 MB of JSON, and gzip (the records are extremely repetitive)
// brings the shipped total to ~19 MB. The app fetches a family's chunks
// only when the family is opened, decompresses with DecompressionStream
// and parses chunk-by-chunk — every one of the 802,600 records is present
// and reachable; nothing is sampled or dropped. The one transform applied
// is the lossless columnar packing (wikiUnpack in wikiController.js
// reverses it); record key order inside a packed set follows the union
// key order, which is cosmetic only.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const protoDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted/prototypes';
const outDir = path.join(repoRoot, 'scripties', 'wikiData', 'fam');
fs.mkdirSync(outDir, { recursive: true });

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

const CHUNK_TARGET = 5 * 1024 * 1024;
const index = JSON.parse(fs.readFileSync(path.join(protoDir, '_index.json'), 'utf8'));
const famIds = Object.keys(index).sort();
const outIndex = [];
let totalRecords = 0, totalGz = 0, totalPlain = 0;

const COL_PRIORITY = ['name', 'tier', 'level', 'type', 'coding', 'title', 'desc'];
function pickCols(recs, keys) {
    const cols = [];
    if (keys.includes('id')) cols.push('id');
    const sample = recs.slice(0, 300);
    const scalarish = (k) => {
        let have = 0, scalar = 0;
        for (const r of sample) {
            if (!(k in r)) continue;
            have++;
            const v = r[k];
            if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') scalar++;
        }
        return have > 0 && scalar / have >= 0.7;
    };
    const ordered = [...COL_PRIORITY.filter(k => keys.includes(k)), ...keys.filter(k => !COL_PRIORITY.includes(k))];
    for (const k of ordered) {
        if (cols.length >= 4) break;
        if (k === 'id' || cols.includes(k)) continue;
        if (scalarish(k)) cols.push(k);
    }
    return cols;
}

for (const fam of famIds) {
    const file = path.join(protoDir, fam + '.jsonl');
    const lines = fs.readFileSync(file, 'utf8').split('\n').filter(l => l.trim());
    const recs = lines.map(l => JSON.parse(l));
    if (recs.length !== index[fam].count) {
        console.error('COUNT MISMATCH', fam, 'index:', index[fam].count, 'file:', recs.length);
        process.exit(1);
    }
    totalRecords += recs.length;
    const packed = packVal(recs);
    const cols = pickCols(recs, index[fam].keys || []);
    // Slice $r into chunks whose serialized payload stays near the target.
    const chunks = [];
    if (Array.isArray(packed.$r)) {
        let start = 0;
        const avgRow = JSON.stringify(packed).length / Math.max(1, packed.$r.length);
        let per = Math.max(1, Math.floor(CHUNK_TARGET / Math.max(1, avgRow)));
        while (start < packed.$r.length) {
            let slice = packed.$r.slice(start, start + per);
            let body = JSON.stringify({ $k: packed.$k, $r: slice });
            while (body.length > CHUNK_TARGET * 1.4 && slice.length > 1) {
                slice = slice.slice(0, Math.ceil(slice.length / 2));
                body = JSON.stringify({ $k: packed.$k, $r: slice });
            }
            chunks.push({ rows: slice.length, body });
            start += slice.length;
        }
    } else {
        chunks.push({ rows: recs.length, body: JSON.stringify(packed) });
    }
    const rowCounts = [];
    chunks.forEach((c, i) => {
        const gz = zlib.gzipSync(c.body, { level: 9 });
        fs.writeFileSync(path.join(outDir, fam + '.' + i + '.gz'), gz);
        totalGz += gz.length;
        totalPlain += c.body.length;
        rowCounts.push(c.rows);
    });
    outIndex.push({ f: fam, n: recs.length, chunks: rowCounts, cols });
    console.log(fam + ': ' + recs.length + ' records, ' + chunks.length + ' chunk(s), cols ' + cols.join(','));
}

const idxBody = '/* GENERATED by screenshot-tests/gen-wiki-families.mjs — do not hand-edit. */\n'
    + 'var WikiFamIndex = ' + JSON.stringify(outIndex) + ';\n';
fs.writeFileSync(path.join(repoRoot, 'scripties', 'wikiData', 'fam-index.js'), idxBody);
console.log('families:', outIndex.length, '| total records:', totalRecords,
    '| plain JSON MB:', (totalPlain / 1048576).toFixed(1),
    '| shipped gz MB:', (totalGz / 1048576).toFixed(2));
