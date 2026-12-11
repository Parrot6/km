// Army banners → scripties/data.js `var Banners = {...}`.
// NOT part of the app runtime: run by hand when the extraction changes.
//
// Input: the game-data release's extracted/prototypes/aeq.jsonl (army
// equipment; every banner is an `aeq.ban.*` record, one per level) and
// extracted/loc-en-US/localization/kmdata.en-US.json for the names.
// Writes one entry per banner (its first record), keyed by the in-game
// name:
//   Type   the in-game name (also the key; saved on army templates)
//   Tier   Common / Uncommon / Rare / Epic (from the record's tier 1-4)
//   Id     the game's banner id (aeq.ban.…)
//   Group  'Mining' for the mining banners, else 'Army'
//   Desc   the in-game description, markup stripped
// Skips aeq.ban.test. Order: game order within tier, Common first,
// mining banners last.
//
// Run: node screenshot-tests/gen-banners.mjs <aeq.jsonl> <kmdata.en-US.json>
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [aeqPath, locPath] = process.argv.slice(2);
if (!aeqPath || !locPath) { console.error('usage: gen-banners.mjs <aeq.jsonl> <kmdata.en-US.json>'); process.exit(1); }
const dataPath = path.join(ROOT, 'scripties/data.js');

const loc = JSON.parse(fs.readFileSync(locPath, 'utf8'));
const TIERS = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Epic' };
const firstByName = new Map();
for (const line of fs.readFileSync(aeqPath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (!r.name || !r.name.startsWith('aeq.ban.') || r.name === 'aeq.ban.test') continue;
    if (!firstByName.has(r.name)) firstByName.set(r.name, r);
}
const plain = s => String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const list = [];
let order = 0;
for (const [id, r] of firstByName) {
    const name = loc[id];
    if (!name || !TIERS[r.tier]) { console.warn('skipped (no name/tier):', id); continue; }
    list.push({ Type: name, Tier: TIERS[r.tier], Id: id, Group: id.startsWith('aeq.ban.min.') ? 'Mining' : 'Army', Desc: plain(loc[id + '.desc']), order: order++, tier: r.tier });
}
list.sort((a, b) => (a.Group === b.Group ? 0 : a.Group === 'Mining' ? 1 : -1) || a.tier - b.tier || a.order - b.order);
const out = {};
for (const b of list) {
    if (out[b.Type]) { console.warn('duplicate name, kept the first:', b.Type, b.Id); continue; }
    out[b.Type] = { Type: b.Type, Tier: b.Tier, Id: b.Id, Group: b.Group, Desc: b.Desc };
}
const src = fs.readFileSync(dataPath, 'utf8');
const start = src.indexOf('var Banners = {');
if (start < 0) throw new Error('var Banners not found in data.js');
let depth = 0, i = src.indexOf('{', start);
for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}' && --depth === 0) break; }
let end = i + 1;
if (src[end] === ';') end++;
fs.writeFileSync(dataPath, src.slice(0, start) + 'var Banners = ' + JSON.stringify(out, null, 4) + ';' + src.slice(end));
console.log('wrote', Object.keys(out).length, 'banners');
