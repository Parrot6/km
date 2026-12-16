// Generates scripties/talentStatsData.js — per-talent, per-rank elite
// talent STATS for the Level Up screen (hover stats + the "Talent Stats"
// totals foldable), from the Kingdom Maker build extraction.
// NOT part of the app runtime: run manually when the extraction refreshes.
//
//   node screenshot-tests/gen-talent-stats.mjs [extractedDir]
//
// Matching policy (Matthew, 2026-12-03): exact locName matches first.
// App talents with no exact etal name match get a best-effort ASSUMED
// match (icon/sprite agreement + name similarity) — the stats always
// come from the actual etal record matched, never invented. The full
// match report (exact / assumed with basis / unmatched, plus etal lines
// the app lacks) is written to screenshot-tests/talent-stats-match-report.json
// and printed to stdout.
//
// Data shape emitted (consumed by noblesController.js):
//   var TalentRankStats = {
//     "<ClassKey>": { "<Talent Name>": { "1": [[statName, value, isPct], ...], ... } }
//   }
// value is the DISPLAY value: percent mods are pre-scaled (0.1 -> 10 with
// isPct=1, mirroring the wiki generator's fmtMods rounding); flat mods
// keep their raw value (isPct=0). Each etal level record's mods are the
// talent's whole effect at that level (checked against the game's trade
// Modifiers screen, 2026-12-16), so the app counts rank r's record only
// (noblesController computeTalentStatTotals). Rank r emits level r's record verbatim. App ranks are 1..4, so levels 1..4 are used even for
// the six feat lines that carry levels 5..8 (those later levels carry a
// different mod family and no power — a later progression stage the app
// does not model; noted in the report as an assumption).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';
const load = (f) => JSON.parse(fs.readFileSync(path.join(extractedDir, f), 'utf8'));

// App talent descriptions (class -> ordered talent name -> {icon, Stats})
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(repoRoot, 'scripties/data.js'), 'utf8'), sandbox);
const TalentDesciptions = sandbox.TalentDesciptions;

// Extraction sources
const etal = load('elite-talents.json');
const modifiers = load('modifiers.json');
const loc = load('loc-en-US/localization/kmdata.en-US.json');
const modInfo = {};
for (const m of modifiers) modInfo[m.id] = m;

// etal lines: name -> { locName, sprite, levels: Map(level -> record) }
const lines = new Map();
for (const r of etal) {
    if (!lines.has(r.name)) lines.set(r.name, { id: r.name, locName: r.locName, sprite: r.sprite, levels: new Map() });
    lines.get(r.name).levels.set(r.level, r);
}
// locName -> [lines]
const byName = new Map();
for (const line of lines.values()) {
    if (!byName.has(line.locName)) byName.set(line.locName, []);
    byName.get(line.locName).push(line);
}

function statName(modKey) {
    const info = modInfo[modKey];
    if (info && info.locName) return info.locName.replace(/\.$/, '');
    if (loc[modKey]) return String(loc[modKey]).replace(/\.$/, '');
    return modKey.split('.').slice(1).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
}
function statEntry(modKey, v) {
    const info = modInfo[modKey];
    const isPct = (info && info.displayType === '%') || (!info && modKey.startsWith('bst.')) ? 1 : 0;
    const value = isPct ? Math.round(v * 1000) / 10 : (Number.isInteger(v) ? v : Math.round(v * 100) / 100);
    return [statName(modKey), value, isPct];
}
function rankStats(line, rank) {
    const rec = line.levels.get(rank);
    if (!rec || !rec.mods) return null;
    const out = [];
    for (const [k, v] of Object.entries(rec.mods)) {
        if (typeof v !== 'number' || v === 0) continue;
        out.push(statEntry(k, v));
    }
    return out.length ? out : null;
}
// The icon filename stem the app would use for a talent: explicit icon
// field, else the name-derived fallback from noblesController.js.
function appIconStem(talentName, desc) {
    if (desc && desc.icon) return desc.icon;
    return talentName.includes(' ')
        ? talentName.replaceAll(' ', '-').replaceAll('(', '').replaceAll(')', '')
        : talentName.toLowerCase();
}
function spriteStem(line) {
    return (line.sprite || '').replace(/^icon_talents_/, '');
}
function normName(s) {
    return s.toLowerCase().replace(/^(adv\.|refined|improved|fundamental)\s+/i, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
function nameSimilarity(a, b) {
    const ta = new Set(normName(a).split(' ')), tb = new Set(normName(b).split(' '));
    let hit = 0;
    for (const t of ta) if (tb.has(t)) hit++;
    return hit / Math.max(ta.size, tb.size);
}

const report = { exact: [], assumed: [], unmatched: [], matchedNoStats: [], multiLevelLines: [], etalLinesNotInApp: [] };
const out = {};
const usedLines = new Set();

for (const [classKey, talents] of Object.entries(TalentDesciptions)) {
    for (const [talentName, desc] of Object.entries(talents)) {
        const stem = appIconStem(talentName, desc).toLowerCase();
        let line = null, kind = null, basis = '';
        const exactCandidates = byName.get(talentName) || [];
        if (exactCandidates.length === 1) {
            line = exactCandidates[0]; kind = 'exact'; basis = 'locName identical';
        } else if (exactCandidates.length > 1) {
            line = exactCandidates.find(l => spriteStem(l).toLowerCase() === stem) || exactCandidates[0];
            kind = 'exact'; basis = 'locName identical (' + exactCandidates.length + ' lines share the name; picked by icon/sprite agreement)';
        }
        if (!line) {
            // Assumed matching: prefer icon/sprite agreement, then name similarity.
            let best = null, bestScore = 0, bestBasis = '';
            for (const cand of lines.values()) {
                if (usedLines.has(cand.id) && (byName.get(cand.locName) || []).length === 0) continue;
                const iconAgree = spriteStem(cand).toLowerCase() === stem;
                const sim = nameSimilarity(talentName, cand.locName || '');
                const score = (iconAgree ? 0.6 : 0) + sim * 0.4;
                if (score > bestScore) { bestScore = score; best = cand; bestBasis = (iconAgree ? 'icon/sprite match (' + cand.sprite + '); ' : '') + 'name similarity ' + sim.toFixed(2) + ' vs "' + cand.locName + '"'; }
            }
            if (best && bestScore >= 0.55) { line = best; kind = 'assumed'; basis = bestBasis; }
        }
        if (!line) { report.unmatched.push({ class: classKey, talent: talentName }); continue; }
        usedLines.add(line.id);
        const entry = { class: classKey, talent: talentName, etal: line.id, etalName: line.locName, basis };
        (kind === 'exact' ? report.exact : report.assumed).push(entry);
        if (line.levels.size > 4) report.multiLevelLines.push({ etal: line.id, name: line.locName, levels: [...line.levels.keys()].sort((a, b) => a - b), usedRanks: [1, 2, 3, 4] });
        const perRank = {};
        for (let r = 1; r <= 4; r++) {
            const s = rankStats(line, r);
            if (s) perRank[String(r)] = s;
        }
        if (Object.keys(perRank).length) {
            out[classKey] = out[classKey] || {};
            out[classKey][talentName] = perRank;
        } else {
            // Matched, but the etal records themselves carry no mods
            // (e.g. etal.feat.merchant / etal.feat.agent: mods is null in
            // the game data — the feat's effect is not a stat mod).
            report.matchedNoStats.push({ class: classKey, talent: talentName, etal: line.id });
        }
    }
}
for (const line of lines.values()) {
    if (!usedLines.has(line.id) && line.locName && line.locName !== 'None') {
        report.etalLinesNotInApp.push({ etal: line.id, name: line.locName });
    }
}

const body = '/* GENERATED by screenshot-tests/gen-talent-stats.mjs — do not hand-edit.\n'
    + '   Per-talent per-rank elite talent stats from the game extraction:\n'
    + '   TalentRankStats[class][talent][rank] = [[statName, value, isPct], ...].\n'
    + '   Percent values are pre-scaled (10 means +10%). Each rank\'s list is the\n'
    + '   talent\'s whole effect at that rank (only the top rank counts). */\n'
    + 'var TalentRankStats = ' + JSON.stringify(out, null, 1) + ';\n';
fs.writeFileSync(path.join(repoRoot, 'scripties/talentStatsData.js'), body);
fs.writeFileSync(path.join(repoRoot, 'screenshot-tests/talent-stats-match-report.json'), JSON.stringify(report, null, 1));
console.log('talentStatsData.js:', (body.length / 1024).toFixed(1) + ' KB');
console.log('exact:', report.exact.length, '| assumed:', report.assumed.length, '| unmatched:', report.unmatched.length, '| matched-but-no-mods:', report.matchedNoStats.length, '| etal lines not in app:', report.etalLinesNotInApp.length);
for (const n of report.matchedNoStats) console.log('  NO MODS IN GAME DATA', n.class + '/' + n.talent, '->', n.etal);
for (const a of report.assumed) console.log('  ASSUMED', a.class + '/' + a.talent, '->', a.etal, '(' + a.etalName + '):', a.basis);
for (const u of report.unmatched) console.log('  UNMATCHED', u.class + '/' + u.talent);
for (const m of report.multiLevelLines) console.log('  MULTILEVEL', m.etal, m.name, 'levels', m.levels.join(','), '-> ranks 1..4 used');
