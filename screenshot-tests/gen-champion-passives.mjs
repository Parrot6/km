// Champion passives → scripties/data.js Champions[*].Passive1-3.
// NOT part of the app runtime: run by hand when the extraction changes.
//
// Input: data/gamedata/champion-passives.json (built from the extraction
// by data/gamedata/export-champion-passives.py; see data/gamedata/README.md). One record per
// champions.json entry: { championId, championName, passives: [ {slot,
// passiveId, name, description, unlockRank, ranks:[{rank, amount}]} |
// null ] }. The passives are the mod streams on each champion's
// per-rank records in heroes.jsonl: a new mod key appears at rank 5, 10
// and 15 (slots 1, 2, 3); names/descriptions come from the en-US
// localization table.
//
// For every app champion matched by name, writes:
//   PassiveN      the passive's localized name ('' for an empty slot)
//   PassiveNInfo  "<description> (unlocks at rank R)"
//   Active1       the ability's localized name (champions.json abilityName)
//   ActiveDesc    the ability's in-game card text at max rank (locDesc from
//                 abilities-full.jsonl, game markup: <b> <i> <br> <color=#hex>)
// Champions with no export record (app-only legacy entries) are left
// as they are. Re-running is idempotent.
//
// Run: node screenshot-tests/gen-champion-passives.mjs [export.json]
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exportPath = process.argv[2] || path.join(ROOT, 'data/gamedata/champion-passives.json');
const dataPath = path.join(ROOT, 'scripties/data.js');

const records = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
const gameDir = path.dirname(exportPath);
// championId -> { abilityName, desc } at the ability's highest level.
const abilityOf = {};
try {
    const champs = JSON.parse(fs.readFileSync(path.join(gameDir, 'champions.json'), 'utf8'));
    const best = {};
    for (const line of fs.readFileSync(path.join(gameDir, 'abilities-full.jsonl'), 'utf8').split('\n')) {
        if (!line.trim()) continue;
        const a = JSON.parse(line);
        if (!a.name || !a.locDesc) continue;
        if (!best[a.name] || a.level > best[a.name].level) best[a.name] = { level: a.level, desc: a.locDesc };
    }
    for (const c of champs) {
        if (c.abilityBase && best[c.abilityBase]) abilityOf[c.id] = { name: c.abilityName || '', desc: best[c.abilityBase].desc, level: best[c.abilityBase].level };
    }
} catch (e) {
    console.warn('No champions.json / abilities-full.jsonl next to the export; ability text left as is.');
}
const abilityByName = {};
const norm = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const byName = {};
for (const r of records) {
    const ps = (r.passives || []).filter(Boolean);
    if (!ps.length) continue; // NPC / boss records carry no passives
    const k = norm(r.championName);
    if (byName[k]) throw new Error('Two export records with passives share the name ' + r.championName);
    byName[k] = ps;
    if (abilityOf[r.championId]) abilityByName[k] = abilityOf[r.championId];
}

let src = fs.readFileSync(dataPath, 'utf8');
const start = src.indexOf('var Champions');
const end = src.indexOf('\nvar ', start + 5);
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src.slice(start, end).replace('var Champions', 'Champions'), ctx);
const names = Object.keys(ctx.Champions);

let body = src.slice(start, end);
const changed = [], unmatched = [];
for (const name of names) {
    const ps = byName[norm(name)];
    if (!ps) { unmatched.push(name); continue; }
    const key = '    ' + JSON.stringify(name) + ': {\n';
    const i = body.indexOf(key);
    const j = body.indexOf('\n    }', i);
    if (i < 0 || j < 0) throw new Error('Could not find the data.js block for ' + name);
    let blk = body.slice(i, j);
    const before = blk;
    // Drop earlier generated Info lines so a re-run rewrites them cleanly.
    blk = blk.replace(/\n\s*"Passive[123]Info": [^\n]*,/g, '');
    for (let s = 1; s <= 3; s++) {
        const p = ps.find(x => x.slot === s);
        const val = p ? p.name : '';
        const re = new RegExp('"Passive' + s + '": "(?:[^"\\\\]|\\\\.)*"');
        if (!re.test(blk)) throw new Error(name + ' has no Passive' + s + ' field');
        blk = blk.replace(re, '"Passive' + s + '": ' + JSON.stringify(val));
    }
    const m = blk.match(/\n(\s*)"Passive3": [^\n]*,/);
    const indent = m[1];
    const info = [1, 2, 3].map(s => {
        const p = ps.find(x => x.slot === s);
        return p ? '\n' + indent + '"Passive' + s + 'Info": ' + JSON.stringify(p.description + ' (unlocks at rank ' + p.unlockRank + ')') + ',' : '';
    }).join('');
    blk = blk.replace(m[0], m[0] + info);
    const ab = abilityByName[norm(name)];
    blk = blk.replace(/\n\s*"ActiveDesc": [^\n]*,/g, '');
    if (ab) {
        if (ab.name) blk = blk.replace(/"Active1": "(?:[^"\\]|\\.)*"/, '"Active1": ' + JSON.stringify(ab.name));
        const am = blk.match(/\n(\s*)"ActiveTrigger": [^\n]*,/);
        if (am) blk = blk.replace(am[0], am[0] + '\n' + am[1] + '"ActiveDesc": ' + JSON.stringify(ab.desc) + ',');
    }
    if (blk !== before) changed.push(name);
    body = body.slice(0, i) + blk + body.slice(j);
}
src = src.slice(0, start) + body + src.slice(end);
fs.writeFileSync(dataPath, src);
console.log('Champions: ' + names.length + ', updated: ' + changed.length + ', no export record: ' + (unmatched.join(', ') || 'none'));
