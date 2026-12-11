// Generates scripties/nobleCostData.js — noble talent upgrade costs,
// class promote costs and Noble XP per level, from the Kingdom Maker
// build extraction (erol = noble classes, etag = talent groups).
// NOT part of the app runtime: run manually when the extraction refreshes.
//
//   node screenshot-tests/gen-noble-costs.mjs [extractedDir]
//
// extractedDir is the release zip's extracted/ folder (it needs
// prototypes/erol.jsonl and prototypes/etag.jsonl).
//
// What it replaces (all three were hand-entered in data.js):
// - TalentTiers: talent rank costs. data.js shared one table between
//   Captain/Knight/Subjugator (and between the non-combat classes), with
//   rounded numbers and the talents in the wrong order for some classes.
//   Here every class gets its own table; each app talent (in
//   TalentDesciptions order, which is what the planner indexes by) is
//   matched to its game talent through the talent-stats match report,
//   and rank r's cost is that talent's cost in talent group etag.<class>.<r>.
// - TalentPromoteCosts: rank r -> r+1 costs are erol.<class>.<r+1>.cost;
//   rank 4 (move to the next class) is the next class's advanceCosts.
//   Top classes (and Ranger/Agent, whose line has no third class) get no
//   rank-4 entry.
// - XPcosts: XP to reach each level 1..120, from the game's per-level
//   cumulative xpLevels (one table shared by every class).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';
const jsonl = (f) => fs.readFileSync(path.join(extractedDir, 'prototypes', f), 'utf8')
    .split('\n').filter(Boolean).map((l) => JSON.parse(l));
const erol = Object.fromEntries(jsonl('erol.jsonl').map((r) => [r.id, r]));
const etag = Object.fromEntries(jsonl('etag.jsonl').map((r) => [r.id, r]));

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(repoRoot, 'scripties/data.js'), 'utf8')
    + '\n;this.__out = { TalentTiers, TalentDesciptions };', sandbox);
const { TalentTiers, TalentDesciptions } = sandbox.__out;

const report = JSON.parse(fs.readFileSync(path.join(repoRoot, 'screenshot-tests/talent-stats-match-report.json'), 'utf8'));
const etalFor = {};
for (const m of [...report.exact, ...report.assumed, ...report.matchedNoStats]) etalFor[m.class + '|' + m.talent] = m.etal;

// App class name -> game erol/etag key.
const GAME = {
    Captain: 'captain', Marshall: 'marshal', Justicar: 'justicar',
    Knight: 'knight', Paladin: 'paladin', Sentinel: 'sentinel',
    Subjugator: 'rogue', Conquerer: 'executioner', Vanquisher: 'vanquisher',
    Explorer: 'explorer', Ranger: 'ranger',
    Merchant: 'merchant', Agent: 'agent',
    Collier: 'collier', Prospector: 'prospector', Excavator: 'surveyor',
};
const NEXT = {
    Captain: 'Marshall', Marshall: 'Justicar', Knight: 'Paladin', Paladin: 'Sentinel',
    Subjugator: 'Conquerer', Conquerer: 'Vanquisher', Explorer: 'Ranger', Merchant: 'Agent',
    Collier: 'Prospector', Prospector: 'Excavator',
};
const MAT = {
    silver: 'Silver',
    'mat.gem.a.1': 'Common Ruby', 'mat.gem.a.2': 'Uncommon Ruby',
    'mat.gem.b.1': 'Common Emerald', 'mat.gem.b.2': 'Uncommon Emerald',
    'mat.gem.c.1': 'Common Sapphire', 'mat.gem.c.2': 'Uncommon Sapphire',
};
function appCost(cost) {
    const out = {};
    for (const [k, v] of Object.entries(cost || {})) {
        const name = k.startsWith('mat.np.role.vert.') ? 'Merit' : MAT[k];
        if (!name) throw new Error('unmapped cost key ' + k);
        out[name] = v;
    }
    return out;
}

const problems = [];
const talentTiers = {};
for (const [role, classes] of Object.entries(TalentTiers)) {
    talentTiers[role] = {};
    for (const cls of Object.keys(classes)) {
        const g = GAME[cls];
        const names = Object.keys(TalentDesciptions[cls]);
        const table = {};
        names.forEach((talent, i) => {
            const etal = etalFor[cls + '|' + talent];
            if (!etal) { problems.push('no game talent for ' + cls + ' / ' + talent); return; }
            const tiers = {};
            for (let rank = 1; rank <= 4; rank++) {
                const group = etag['etag.' + g + '.' + rank];
                const t = group && group.talents[etal + '.' + rank];
                if (!t) { problems.push('no cost for ' + cls + ' / ' + talent + ' rank ' + rank); continue; }
                tiers[rank] = { cost: appCost(t.cost) };
            }
            table[String(i + 1)] = { tiers };
        });
        talentTiers[role][cls] = table;
    }
}

const promote = {};
for (const cls of Object.keys(GAME)) {
    const g = GAME[cls];
    const out = {};
    for (let rank = 1; rank <= 3; rank++) {
        const r = erol['erol.' + g + '.' + (rank + 1)];
        if (r && r.cost) out[rank] = appCost(r.cost);
    }
    const next = NEXT[cls] && erol['erol.' + GAME[NEXT[cls]] + '.1'];
    if (next && next.advanceCosts) out[4] = appCost(next.advanceCosts);
    promote[cls] = out;
}

const full = Object.values(erol).find((r) => (r.xpLevels || []).length === 120).xpLevels;
const xp = { 1: 0 };
for (let lvl = 2; lvl <= 120; lvl++) xp[lvl] = full[lvl - 1] - full[lvl - 2];

const js = `/* GENERATED by screenshot-tests/gen-noble-costs.mjs — do not hand-edit.
   Noble talent rank costs, class promote costs and Noble XP per level from
   the game extraction (erol / etag records). Loaded after data.js and
   replaces its hand-entered TalentTiers, TalentPromoteCosts and XPcosts.
   TalentTiers[Role][Class][talentIndex].tiers[rank].cost — talentIndex
   follows TalentDesciptions[Class] order (1-based). XPcosts[level] is the
   XP needed to reach that level from the one below. */
var TalentTiers = ${JSON.stringify(talentTiers)};
var TalentPromoteCosts = ${JSON.stringify(promote)};
(function () {
    var xp = ${JSON.stringify(xp)};
    Object.keys(xp).forEach(function (k) { XPcosts[k] = xp[k]; });
})();
`;
fs.writeFileSync(path.join(repoRoot, 'scripties/nobleCostData.js'), js);
console.log('wrote scripties/nobleCostData.js');
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
