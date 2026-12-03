// Generates the Trading Post trade dataset (scripties/tradeData.js)
// from the Kingdom Maker build extraction.
// NOT part of the app runtime: run manually when the extraction is refreshed.
//
//   node screenshot-tests/gen-trade-data.mjs [extractedDir]
//
// Inputs (from the extraction dir, default ~/workspace/km-gamedata/extracted):
//   prototypes/et.jsonl — the et.tp.* trade records (Trading Post barter
//                         downs, Wandering Merchant refine trades and the
//                         Mysterious Ore purification/conversion trades)
//   materials.json      — material records; locName is the display name
//   loc-en-US/localization/kmdata.en-US.json — trade display names
//
// Every value in the output traces to one et.tp.* record: costs are the
// record's `cost` map, payouts are the source part's `rewardV3` map, and
// the duration is the record's `time`. Formula values resolve to their
// base (the rmod/mod default argument — the value before noble/research
// modifiers, exactly the "base" numbers the tool plans with); the Noble
// XP reward formula ceil(N * (tradexp + xprate - 1)) resolves to N at
// base mods of 1. The generator ABORTS on any value it cannot resolve,
// on a missing/del-flagged record, and on any refine trade whose ".ab."
// twin record disagrees (the game ships duplicate records for these
// trades; they must agree or the pick is ambiguous).
//
// The app's trade set was the 65 trades the Trading Post tool has always
// modelled (APP_TRADES below): the 4 gem trade-downs from the Trading
// Post barter menu, the 54 Wandering Merchant refine trades, and the 7
// Large Mysterious Ore trades. v1.215 (Matthew's order) adds every other
// live et.tp.* family as its own dataset section — see NEW FAMILIES at
// the bottom: common sells, bulk buys, protected sells, barter
// exchanges, unmodded trade-downs, Small/Medium Mysterious Ore and the
// special trades, each carrying its family in `kind` for the filter.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';

const etRecs = new Map();
for (const line of fs.readFileSync(path.join(extractedDir, 'prototypes/et.jsonl'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    etRecs.set(r.id, r);
}
const materials = new Map(JSON.parse(fs.readFileSync(path.join(extractedDir, 'materials.json'), 'utf8')).map(m => [m.id, m]));
const loc = JSON.parse(fs.readFileSync(path.join(extractedDir, 'loc-en-US/localization/kmdata.en-US.json'), 'utf8'));

// Resource ids that are not materials (currencies / plain resources).
const NON_MATERIAL_NAMES = { 'silver': 'Silver', 'wood': 'Wood', 'stone': 'Stone', 'food': 'Food' };
// Item outputs with no display name of their own anywhere in the data
// (not a material, no loc entry): the elite underwear trade's product is
// named by the trade's own loc name ("Exceptional Noble Underwear
// Trade"), which is what the game calls the thing being traded for.
const RESOURCE_NAME_OVERRIDES = { 'ee.uw.t02.exceptional01.1': 'Exceptional Noble Underwear' };
// The app spells this resource "Sulphur" (resourceToImage keys); the
// game's locName is "Sulfur". Keep the app's spelling so the built
// Cost/Payout maps keep matching the app's resource table.
const APP_NAME_OVERRIDES = { 'Sulfur': 'Sulphur' };

function resourceName(resourceId) {
    let name;
    if (RESOURCE_NAME_OVERRIDES[resourceId]) name = RESOURCE_NAME_OVERRIDES[resourceId];
    else if (materials.has(resourceId)) name = materials.get(resourceId).locName;
    else if (NON_MATERIAL_NAMES[resourceId]) name = NON_MATERIAL_NAMES[resourceId];
    else if (loc[resourceId]) name = loc[resourceId];
    else throw new Error('no display name for resource ' + resourceId);
    for (const [from, to] of Object.entries(APP_NAME_OVERRIDES)) {
        if (name === from) name = to;
        else if (name.endsWith(' ' + from)) name = name.slice(0, -from.length) + to;
    }
    return name;
}

function baseValue(v, ctx) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
        let m = v.match(/^formula:ceil\(rmod\(source,'[^']+',([\d.]+)\)\)$/);
        if (m) return parseFloat(m[1]);
        m = v.match(/^formula:ceil\(mod\(source,'[^']+',([\d.]+)\)\)$/);
        if (m) return parseFloat(m[1]);
        m = v.match(/^formula:ceil\((\d+) \* \(mod\(source,'tradexp',1\) \+ mod\(source,'xprate',1\) - 1\)\)$/);
        if (m) return parseInt(m[1], 10);
    }
    throw new Error('unresolvable value ' + JSON.stringify(v) + ' at ' + ctx);
}

function resolveTrade(rec, dropOutputPrefixes) {
    const inputs = Object.entries(rec.cost || {}).map(([k, v]) => ({ resourceId: k, resource: resourceName(k), quantity: baseValue(v, rec.id + ' cost ' + k) }));
    const sourcePart = (rec.parts || []).find(p => p.id === 'source');
    if (!sourcePart || !sourcePart.rewardV3) throw new Error(rec.id + ': no source rewardV3');
    const outputs = Object.entries(sourcePart.rewardV3)
        .filter(([k]) => !(dropOutputPrefixes || []).some(p => k.startsWith(p)))
        .map(([k, v]) => ({ resourceId: k, resource: resourceName(k), quantity: baseValue(v, rec.id + ' reward ' + k) }));
    return { inputs, outputs, durationSeconds: baseValue(rec.time, rec.id + ' time') };
}

const APP_TRADES = [
 {
  "id": "et.tp.gem.b1.down.20",
  "name": "Common Emerald Trade Down",
  "description": "Trade Down Common Emerald into Common Ruby",
  "icon": "https://i.imgur.com/e54BK8u.png",
  "type": null
 },
 {
  "id": "et.tp.gem.b2.down.20",
  "name": "Uncommon Emerald Trade Down",
  "description": "Trade Down Uncommon Emerald into Uncommon Ruby",
  "icon": "https://i.imgur.com/Fsj6f5k.png",
  "type": null
 },
 {
  "id": "et.tp.gem.c1.down.30",
  "name": "Common Sapphire Trade Down",
  "description": "Trade Down Common Sapphire into Common Emerald",
  "icon": "https://i.imgur.com/qbJojl9.png",
  "type": null
 },
 {
  "id": "et.tp.gem.c2.down.30",
  "name": "Uncommon Sapphire Trade Down",
  "description": "Trade Down Uncommon Sapphire into Uncommon Emerald",
  "icon": "https://i.imgur.com/uHo98IQ.png",
  "type": null
 },
 {
  "id": "et.tp.mys.ore.low.lowp.3",
  "name": "Large Low-Grade Purification",
  "description": "Trade impure low-grade Mysterious Ore for pure low-grade Myserious Ore.",
  "icon": "https://i.imgur.com/kny8asn.png",
  "type": "Wandering"
 },
 {
  "id": "et.tp.mys.ore.mid.midp.3",
  "name": "Large Mid-Grade Purification",
  "description": "Trade impure mid-grade Mysterious Ore for pure mid-grade Myserious Ore.",
  "icon": "https://i.imgur.com/kny8asn.png",
  "type": "Wandering"
 },
 {
  "id": "et.tp.mys.ore.high.highp.3",
  "name": "Large High-Grade Purification",
  "description": "Trade impure high-grade Mysterious Ore for pure high-grade Myserious Ore.",
  "icon": "https://i.imgur.com/kny8asn.png",
  "type": "Wandering"
 },
 {
  "id": "et.tp.mys.ore.low.midi.3",
  "name": "Large Impure Mid-Grade Trade",
  "description": "Trade impure low-grade Mysterious Ore for impure mid-grade Mysterious Ore.",
  "icon": "https://i.imgur.com/8Dxcejn.png",
  "type": "Wandering"
 },
 {
  "id": "et.tp.mys.ore.low.midp.3",
  "name": "Large Pure Mid-Grade Trade",
  "description": "Trade pure low-grade Mysterious Ore for pure mid-grade Mysterious Ore.",
  "icon": "https://i.imgur.com/kny8asn.png",
  "type": "Wandering"
 },
 {
  "id": "et.tp.mys.ore.mid.highi.3",
  "name": "Large Impure High-Grade Trade",
  "description": "Trade impure mid-grade Mysterious Ore for impure high-grade Mysterious Ore.",
  "icon": "https://i.imgur.com/8Dxcejn.png",
  "type": "Wandering"
 },
 {
  "id": "et.tp.mys.ore.mid.highp.3",
  "name": "Large Pure High-Grade Trade",
  "description": "Trade pure mid-grade Mysterious Ore for pure high-grade Mysterious Ore.",
  "icon": "https://i.imgur.com/kny8asn.png",
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.sap.23",
  "name": "Large Rare Sapphire Trade",
  "description": "Convert Uncommon Sapphire to Rare Sapphire",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.sap.22",
  "name": "Medium Rare Sapphire Trade",
  "description": "Convert Uncommon Sapphire to Rare Sapphire",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.sap.21",
  "name": "Small Rare Sapphire Trade",
  "description": "Convert Uncommon Sapphire to Rare Sapphire",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.emr.23",
  "name": "Large Rare Emerald Trade",
  "description": "Convert Uncommon Emerald to Rare Emerald",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.emr.22",
  "name": "Medium Rare Emerald Trade",
  "description": "Convert Uncommon Emerald to Rare Emerald",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.emr.21",
  "name": "Small Rare Emerald Trade",
  "description": "Convert Uncommon Emerald to Rare Emerald",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.rub.23",
  "name": "Large Rare Ruby Trade",
  "description": "Convert Uncommon Ruby to Rare Ruby",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.rub.22",
  "name": "Medium Rare Ruby Trade",
  "description": "Convert Uncommon Ruby to Rare Ruby",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.rub.21",
  "name": "Small Rare Ruby Trade",
  "description": "Convert Uncommon Ruby to Rare Ruby",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.stl.23",
  "name": "Large Rare Steel Trade",
  "description": "Convert Uncommon Steel to Rare Steel",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.stl.22",
  "name": "Medium Rare Steel Trade",
  "description": "Convert Uncommon Steel to Rare Steel",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.stl.21",
  "name": "Small Rare Steel Trade",
  "description": "Convert Uncommon Steel to Rare Steel",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.irn.23",
  "name": "Large Rare Iron Trade",
  "description": "Convert Uncommon Iron to Rare Iron",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.irn.22",
  "name": "Medium Rare Iron Trade",
  "description": "Convert Uncommon Iron to Rare Iron",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.irn.21",
  "name": "Small Rare Iron Trade",
  "description": "Convert Uncommon Iron to Rare Iron",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.brz.23",
  "name": "Large Rare Bronze Trade",
  "description": "Convert Uncommon Bronze to Rare Bronze",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.brz.22",
  "name": "Medium Rare Bronze Trade",
  "description": "Convert Uncommon Bronze to Rare Bronze",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.brz.21",
  "name": "Small Rare Bronze Trade",
  "description": "Convert Uncommon Bronze to Rare Bronze",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.mrc.23",
  "name": "Large Rare Mercury Trade",
  "description": "Convert Uncommon Mercury to Rare Mercury",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.mrc.22",
  "name": "Medium Rare Mercury Trade",
  "description": "Convert Uncommon Mercury to Rare Mercury",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.mrc.21",
  "name": "Small Rare Mercury Trade",
  "description": "Convert Uncommon Mercury to Rare Mercury",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.sfr.23",
  "name": "Large Rare Sulphur Trade",
  "description": "Convert Uncommon Sulphur to Rare Sulphur",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.sfr.22",
  "name": "Medium Rare Sulphur Trade",
  "description": "Convert Uncommon Sulphur to Rare Sulphur",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.sfr.21",
  "name": "Small Rare Sulphur Trade",
  "description": "Convert Uncommon Sulphur to Rare Sulphur",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.slt.23",
  "name": "Large Rare Salt Trade",
  "description": "Convert Uncommon Salt to Rare Salt",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.slt.22",
  "name": "Medium Rare Salt Trade",
  "description": "Convert Uncommon Salt to Rare Salt",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.slt.21",
  "name": "Small Rare Salt Trade",
  "description": "Convert Uncommon Salt to Rare Salt",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.brz.13",
  "name": "Large Uncommon Bronze Trade",
  "description": "Convert Uncommon Bronze to Uncommon Bronze",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.brz.12",
  "name": "Medium Uncommon Bronze Trade",
  "description": "Convert Uncommon Bronze to Uncommon Bronze",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.brz.11",
  "name": "Small Uncommon Bronze Trade",
  "description": "Convert Uncommon Bronze to Uncommon Bronze",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.irn.13",
  "name": "Large Uncommon Iron Trade",
  "description": "Convert Uncommon Iron to Uncommon Iron",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.irn.12",
  "name": "Medium Uncommon Iron Trade",
  "description": "Convert Uncommon Iron to Uncommon Iron",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.irn.11",
  "name": "Small Uncommon Iron Trade",
  "description": "Convert Uncommon Iron to Uncommon Iron",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.stl.13",
  "name": "Large Uncommon Steel Trade",
  "description": "Convert Uncommon Steel to Uncommon Steel",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.stl.12",
  "name": "Medium Uncommon Steel Trade",
  "description": "Convert Uncommon Steel to Uncommon Steel",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.metal.stl.11",
  "name": "Small Uncommon Steel Trade",
  "description": "Convert Uncommon Steel to Uncommon Steel",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.sap.13",
  "name": "Large Uncommon Sapphire Trade",
  "description": "Convert Uncommon Sapphire to Uncommon Sapphire",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.sap.12",
  "name": "Medium Uncommon Sapphire Trade",
  "description": "Convert Uncommon Sapphire to Uncommon Sapphire",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.sap.11",
  "name": "Small Uncommon Sapphire Trade",
  "description": "Convert Uncommon Sapphire to Uncommon Sapphire",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.emr.13",
  "name": "Large Uncommon Emerald Trade",
  "description": "Convert Uncommon Emerald to Uncommon Emerald",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.emr.12",
  "name": "Medium Uncommon Emerald Trade",
  "description": "Convert Uncommon Emerald to Uncommon Emerald",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.emr.11",
  "name": "Small Uncommon Emerald Trade",
  "description": "Convert Uncommon Emerald to Uncommon Emerald",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.rub.13",
  "name": "Large Uncommon Ruby Trade",
  "description": "Convert Uncommon Ruby to Uncommon Ruby",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.rub.12",
  "name": "Medium Uncommon Ruby Trade",
  "description": "Convert Uncommon Ruby to Uncommon Ruby",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.gem.rub.11",
  "name": "Small Uncommon Ruby Trade",
  "description": "Convert Uncommon Ruby to Uncommon Ruby",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.mrc.13",
  "name": "Large Uncommon Mercury Trade",
  "description": "Convert Uncommon Mercury to Uncommon Mercury",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.mrc.12",
  "name": "Medium Uncommon Mercury Trade",
  "description": "Convert Uncommon Mercury to Uncommon Mercury",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.mrc.11",
  "name": "Small Uncommon Mercury Trade",
  "description": "Convert Uncommon Mercury to Uncommon Mercury",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.sfr.13",
  "name": "Large Uncommon Sulphur Trade",
  "description": "Convert Uncommon Sulphur to Uncommon Sulphur",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.sfr.12",
  "name": "Medium Uncommon Sulphur Trade",
  "description": "Convert Uncommon Sulphur to Uncommon Sulphur",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.sfr.11",
  "name": "Small Uncommon Sulphur Trade",
  "description": "Convert Uncommon Sulphur to Uncommon Sulphur",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.slt.13",
  "name": "Large Uncommon Salt Trade",
  "description": "Convert Uncommon Salt to Uncommon Salt",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.slt.12",
  "name": "Medium Uncommon Salt Trade",
  "description": "Convert Uncommon Salt to Uncommon Salt",
  "icon": null,
  "type": "Wandering"
 },
 {
  "id": "et.tp.mineral.slt.11",
  "name": "Small Uncommon Salt Trade",
  "description": "Convert Uncommon Salt to Uncommon Salt",
  "icon": null,
  "type": "Wandering"
 }
];

const out = [];
for (const app of APP_TRADES) {
    const rec = etRecs.get(app.id);
    if (!rec) throw new Error('record missing from extraction: ' + app.id);
    if (rec.del) throw new Error('record is del-flagged: ' + app.id);
    const t = resolveTrade(rec);
    // Game display name must agree with the app name (modulo the game's
    // hyphenated "Trade-Down" spelling).
    const gameName = (loc[app.id] || '').replace('Trade-Down', 'Trade Down').replace('Sulfur', 'Sulphur');
    if (gameName !== app.name) throw new Error(app.id + ': game name "' + gameName + '" != app name "' + app.name + '"');
    // Refine trades ship as duplicate ".ab." records with identical
    // values; if a twin exists it must agree, or the pick is ambiguous.
    const twin = etRecs.get(app.id.replace(/\.(\d)(\d)$/, '.ab.$1$2'));
    if (twin && !twin.del) {
        const tt = resolveTrade(twin);
        if (JSON.stringify(tt) !== JSON.stringify(t)) throw new Error(app.id + ': .ab. twin ' + twin.id + ' disagrees');
    }
    const kind = app.id.includes('.down.') ? 'trade-down' : (app.id.startsWith('et.tp.mys.') ? 'mysterious' : 'refine');
    const entry = {
        id: app.id,
        name: app.name,
        description: app.description,
        kind,
        menu: rec.menu || null,
        durationSeconds: t.durationSeconds,
        inputs: t.inputs,
        outputs: t.outputs,
        // The headline output the tool optimises for: the material the
        // trade exists to produce (first non-XP, non-merit output).
        payoutPrimary: (t.outputs.find(o => o.resourceId !== 'mat.elite.xp' && o.resourceId !== 'mat.np.role.vert.barter') || t.outputs[0]).resource,
    };
    // Icon convention of the old hand-typed table (preserved): a refine
    // trade whose output is a level-2 (Uncommon) material shows the
    // level-1 (Common) input's icon; every other derived icon is the
    // payoutPrimary resource's. Emitted only where it differs.
    if (!app.icon) {
        const primary = t.outputs.find(o => o.resource === entry.payoutPrimary);
        if (kind === 'refine' && primary && /\.2$/.test(primary.resourceId)) {
            const matInput = t.inputs.find(i => i.resourceId.startsWith('mat.'));
            if (matInput && matInput.resource !== entry.payoutPrimary) entry.iconResource = matInput.resource;
        }
    }
    if (app.icon) entry.icon = app.icon;
    if (app.type) entry.type = app.type;
    out.push(entry);
}

// Every resource name used must exist in the app's resource table
// (resourceToImage in data.js), or the built trades would reference
// resources the tool cannot price/display.
const dataJs = fs.readFileSync(path.join(repoRoot, 'scripties/data.js'), 'utf8');
const rtiBlock = dataJs.slice(dataJs.indexOf('var resourceToImage = {'), dataJs.indexOf('}', dataJs.indexOf('var resourceToImage = {')));
const rtiKeys = new Set([...rtiBlock.matchAll(/'([^']+)':/g)].map(m => m[1]));
for (const e of out) {
    for (const io of [...e.inputs, ...e.outputs]) {
        if (!rtiKeys.has(io.resource)) throw new Error(e.id + ': resource "' + io.resource + '" not in resourceToImage');
    }
}

// ---------------------------------------------------------------------------
// NEW FAMILIES (v1.215, Matthew's order): every other live et.tp.* trade
// joins the dataset in its own family (`kind`), so the Trading Post
// filter can offer each family as its own section. Families are
// enumerated by id pattern from the extraction itself and the counts
// asserted — if a game update changes the families, this aborts loudly
// instead of silently shipping a partial set.
//
// Level model: the levelled families carry NO level-scaling formula —
// each level is its own record with its own hand-set base values (food
// sell cost runs 44 at level 1, 3,756 at 20, 54,435 at 40; no formula
// produces that curve). So each record ships as its own entry carrying
// its `level`, and the level is part of the display name wherever the
// game's loc name repeats across levels. Nothing is flattened and no
// scaling law is invented.
//
// Record accounting (asserted in the coverage check at the bottom):
// every et.tp.* record is either a dataset entry, del-flagged (dead
// content: the .11/.21 gem downs and the whole sell.uw line), a verified
// identical duplicate of an entry (the .ab. twins of the refine /
// mysterious / protected trades and the .scap. shadow records of the
// trade-downs — resolved values equal the base record's; the raw
// formula spellings may differ), or an A/B arm (.ab. records anywhere
// in the et.tp.sell.* tree — the same trade slot at different values
// for tradeab-tagged cities, some at level bands the canonical record
// does not split out; the dataset models the canonical non-ab record,
// as it always has for twins).
const NEW_RESOURCE_ALLOWLIST = new Set(['Wood', 'Food',
    'Protected Food', 'Protected Stone', 'Protected Wood', 'Protected Silver',
    '1 Minute Build', '1 Minute General', 'Exceptional Noble Underwear']);

// Resources with trade-card display art outside resourceToImage (the
// controller's tradeResourceImage map in tradingPostController.js —
// keep the two in sync): Food / Wood carry their own app icons and the
// Protected variants show the base resource's icon. A resource in
// this set counts as icon-bearing for the card-icon derivation below,
// so a trade whose headline resource is one of these shows that
// resource's art instead of falling back to a generic icon.
const TRADE_DISPLAY_ART = new Set(['Food', 'Wood',
    'Protected Food', 'Protected Stone', 'Protected Wood', 'Protected Silver']);

function gameDisplayName(id) {
    const n = (loc[id] || '').replace('Trade-Down', 'Trade Down').replace('Sulfur', 'Sulphur');
    if (!n) throw new Error(id + ': no loc display name');
    return n;
}

function verifyTwin(rec) {
    const twin = etRecs.get(rec.id.replace(/\.(\d+)$/, '.ab.$1'));
    if (twin && !twin.del) {
        if (JSON.stringify(resolveTrade(twin)) !== JSON.stringify(resolveTrade(rec)))
            throw new Error(rec.id + ': .ab. twin ' + twin.id + ' disagrees');
    }
}

const newEntries = [];
function addNewFamily(kind, recs, describe, opts) {
    opts = opts || {};
    for (const rec of recs) {
        if (rec.del) throw new Error(rec.id + ': del-flagged record in family ' + kind);
        if (opts.twin) verifyTwin(rec);
        // The speedup trades also "reward" an etr.tp.hide.* trait — that
        // is a daily-limit marker (its loc text: "Limit one (1) per
        // day"), not a payout resource; it is carried in the trade's
        // description instead of the Payout map.
        const t = resolveTrade(rec, opts.dropOutputs);
        const entry = {
            id: rec.id,
            name: gameDisplayName(rec.id),
            description: describe(rec, t),
            kind,
            menu: rec.menu || null,
            durationSeconds: t.durationSeconds,
            inputs: t.inputs,
            outputs: t.outputs,
            payoutPrimary: (t.outputs.find(o => o.resourceId !== 'mat.elite.xp' && o.resourceId !== 'mat.np.role.vert.barter') || t.outputs[0]).resource,
        };
        if (typeof rec.level === 'number') entry.level = rec.level;
        // Card icon: derived from payoutPrimary unless that resource has
        // no icon in the app's tables (resourceToImage or the trade-card
        // display map) — then the first trade resource that does
        // (outputs, then inputs; the XP/merit riders every trade carries
        // are never a trade's identity), else Silver.
        if (!rtiKeys.has(entry.payoutPrimary) && !TRADE_DISPLAY_ART.has(entry.payoutPrimary)) {
            const cand = [...t.outputs, ...t.inputs].map(io => io.resource)
                .find(r => (rtiKeys.has(r) || TRADE_DISPLAY_ART.has(r)) && r !== 'Noble XP' && r !== 'Barter Merit');
            entry.iconResource = cand || 'Silver';
        }
        if (opts.type) entry.type = opts.type;
        newEntries.push(entry);
    }
}

const tpIds = [...etRecs.keys()].filter(id => id.startsWith('et.tp.'));
const pick = rx => tpIds.filter(id => rx.test(id)).map(id => etRecs.get(id));

// Common sells: sell Food / Wood / Stone for Silver, one record per
// level, plus the .scap. variants (different values, same menu).
addNewFamily('sell', pick(/^et\.tp\.sell\.(fd|stn|wd)\.(\d+)$/), (rec, t) =>
    'Sell ' + t.inputs[0].resource + ' for Silver — level ' + rec.level + ' trade.');
const scapSells = pick(/^et\.tp\.sell\.(fd|stn|wd)\.scap\.(\d+)$/);
addNewFamily('sell', scapSells, (rec, t) =>
    'Sell ' + t.inputs[0].resource + ' for Silver — level ' + rec.level + ' Scap trade.');
for (const e of newEntries.filter(e => scapSells.some(r => r.id === e.id))) e.name += ' (Scap Lv ' + e.level + ')';

// Bulk buys: pay Silver, receive the resource in bulk.
addNewFamily('bulk', pick(/^et\.tp\.bulk\.(fd|stn|wd)\.(\d+)$/), (rec, t) =>
    'Buy ' + t.outputs[0].resource + ' in bulk with Silver — level ' + rec.level + ' trade.');

// Protected sells (Wandering Merchant): convert a resource (+ Barter
// Merit) into its Protected form. .ab. twins verified identical.
addNewFamily('protected', pick(/^et\.tp\.sell\.ex\.(fd\.pfd|stn\.pstn|wd\.pwd|svr\.psvr)\.(\d+)$/), (rec, t) =>
    'Convert ' + t.inputs.find(i => i.resource !== 'Barter Merit').resource + ' into ' + t.outputs[0].resource + ' (Wandering Merchant protected trade).',
    { twin: true, type: 'Wandering' });

// Barter exchanges (Trading Post barter menu): one resource for another,
// plus the three Trade Silver for X exchanges. Their .ab. records are
// A/B arms of the same slots (see accounting note above), not entries.
addNewFamily('barter', pick(/^et\.tp\.sell\.(ex\.(fd|stn|wd)\.(fd|stn|wd)|sm\.(fd|stn|wd))\.(\d+)$/), (rec) =>
    gameDisplayName(rec.id) + ' — Trading Post barter exchange.');

// Unmodded trade-downs: fixed cost / payout / time (plain numbers in the
// records — noble trade modifiers do not apply). Their loc names equal
// the modded trade-downs' names, so the family is part of the name.
addNewFamily('unmodded', pick(/^et\.tp\.(gem|metal|mineral)\.(b1|b2|c1|c2)\.down\.unmod\.(\d+)$/), (rec, t) =>
    'Trade Down ' + t.inputs[0].resource + ' into ' + t.outputs[0].resource + ' — unmodded: fixed cost, payout and time; noble trade modifiers do not apply.');
for (const e of newEntries.filter(e => e.kind === 'unmodded')) e.name += ' (Unmodded)';

// Mysterious Ore Small / Medium: the .1 / .2 sizes of the seven trades
// whose Large (.3) versions the tool already models. The Large entries'
// descriptions are size-agnostic (the size word lives in the name), so
// they carry over verbatim. .ab. twins verified identical (all sizes).
addNewFamily('mysterious-sm', pick(/^et\.tp\.mys\.ore\.(low\.lowp|mid\.midp|high\.highp|low\.midi|low\.midp|mid\.highi|mid\.highp)\.(1|2)$/), (rec, t) => {
    const large = out.find(e => e.id === rec.id.replace(/\.\d+$/, '.3'));
    if (!large) throw new Error(rec.id + ': no Large counterpart in the dataset');
    return large.description;
}, { twin: true, type: 'Wandering' });

// Special trades: the Wandering Merchant's underwear trade and the two
// Trading Post speedup bundles (hand-written descriptions — these are
// one-offs, and the speedup limit text comes from the hide trait's loc).
const SPECIAL_DESCRIBE = {
    'et.tp.elite.uw.exceptional.15': 'Trade Uncommon Ruby for Exceptional noble underwear (Wandering Merchant special trade).',
    'et.tp.speedup.build.t1.1': 'Buy 10 × 1 Minute Build speedups with Silver (Trading Post special trade). Limit one (1) per day.',
    'et.tp.speedup.gen.t1.1': 'Buy 20 × 1 Minute General speedups with Silver (Trading Post special trade). Limit one (1) per day.',
};
addNewFamily('special', Object.keys(SPECIAL_DESCRIBE).map(id => {
    const rec = etRecs.get(id);
    if (!rec) throw new Error('special trade missing from extraction: ' + id);
    return rec;
}), rec => SPECIAL_DESCRIBE[rec.id], { dropOutputs: ['etr.'] });
for (const e of newEntries.filter(e => e.kind === 'special' && e.id.startsWith('et.tp.elite.'))) e.type = 'Wandering';

// Display-name collisions (the loc name repeats across levels) resolve
// with the level — every member of a colliding set gets the suffix, so
// no trade hides its level. The final set must be globally unique:
// AvailableTrades is keyed by name.
const nameCounts = {};
for (const e of [...out, ...newEntries]) nameCounts[e.name] = (nameCounts[e.name] || 0) + 1;
const usedNames = new Set(out.map(e => e.name));
for (const e of newEntries) {
    if (nameCounts[e.name] > 1) e.name += ' (Lv ' + e.level + ')';
    if (usedNames.has(e.name)) throw new Error(e.id + ': display name still not unique: ' + e.name);
    usedNames.add(e.name);
}

// Family counts, asserted against this extraction.
const kindCounts = {};
for (const e of newEntries) kindCounts[e.kind] = (kindCounts[e.kind] || 0) + 1;
const EXPECTED_KINDS = { sell: 48, bulk: 6, protected: 12, barter: 9, unmodded: 12, 'mysterious-sm': 14, special: 3 };
if (JSON.stringify(kindCounts) !== JSON.stringify(EXPECTED_KINDS))
    throw new Error('new family counts differ: ' + JSON.stringify(kindCounts) + ' (expected ' + JSON.stringify(EXPECTED_KINDS) + ')');

// Every resource the new trades reference must be displayable: either it
// has an icon in the app's resource table or it is a known icon-less
// resource (rendered as a text label, like the building calculator's).
for (const e of newEntries) {
    for (const io of [...e.inputs, ...e.outputs]) {
        if (!rtiKeys.has(io.resource) && !NEW_RESOURCE_ALLOWLIST.has(io.resource))
            throw new Error(e.id + ': resource "' + io.resource + '" is neither in resourceToImage nor the known icon-less set');
    }
}

out.push(...newEntries);

// Coverage: every et.tp.* record in the extraction is accounted for.
const entryIds = new Set(out.map(e => e.id));
const accounting = { entry: 0, 'del-flagged': 0, 'verified duplicate': 0, 'A/B arm': 0 };
for (const [id, rec] of etRecs) {
    if (!id.startsWith('et.tp.')) continue;
    if (entryIds.has(id)) { accounting.entry++; continue; }
    if (rec.del) { accounting['del-flagged']++; continue; }
    if (id.includes('.scap.')) {
        const base = etRecs.get(id.replace('.scap', ''));
        if (!base || !entryIds.has(base.id)) throw new Error(id + ': scap shadow without an entry base');
        if (JSON.stringify(resolveTrade(rec)) !== JSON.stringify(resolveTrade(base)))
            throw new Error(id + ': scap shadow values differ from ' + base.id);
        accounting['verified duplicate']++; continue;
    }
    if (id.includes('.ab.')) {
        const base = etRecs.get(id.replace('.ab.', '.'));
        if (base && entryIds.has(base.id)) {
            if (JSON.stringify(resolveTrade(rec)) === JSON.stringify(resolveTrade(base))) { accounting['verified duplicate']++; continue; }
            if (!id.startsWith('et.tp.sell.')) throw new Error(id + ': .ab. record disagrees with ' + base.id + ' outside the sell A/B tree');
            accounting['A/B arm']++; continue;
        }
        // Level-band A/B variants (sell.*.ab.12 / .22 / .32): the base
        // record is the same trade stem at its canonical level.
        const stem = id.slice(0, id.indexOf('.ab.')) + '.';
        if (id.startsWith('et.tp.sell.') && [...entryIds].some(e => e.startsWith(stem))) { accounting['A/B arm']++; continue; }
        throw new Error(id + ': unaccounted .ab. record');
    }
    throw new Error(id + ': et.tp.* record not accounted for');
}
console.log('et.tp.* coverage:', JSON.stringify(accounting), 'of', tpIds.length, 'records');

const header = `/* GENERATED by screenshot-tests/gen-trade-data.mjs — do not hand-edit.
   Trading Post trades from the game extraction (et.tp.* records):
   inputs/outputs are { resourceId, resource, quantity } with the game's
   base values (formula costs/rewards resolved to their base argument,
   before noble/research modifiers). durationSeconds is the base trade
   time. payoutPrimary is the material the trade exists to produce.
   icon is present only where the tool uses an external icon; otherwise
   the controller derives it from iconResource (present where the old
   table keyed the icon off the input resource, or where payoutPrimary
   has no icon of its own) or payoutPrimary.
   type "Wandering" marks the Wandering Merchant trades. kind is the
   trade family (trade-down / refine / mysterious for the original set;
   sell / bulk / protected / barter / unmodded / mysterious-sm / special
   for the v1.215 families) and drives the filter's family sections.
   Levelled families carry their record level in the level field: each
   level is its own game record with its own values — there is no
   scaling formula in the data. */\n`;
fs.writeFileSync(path.join(repoRoot, 'scripties/tradeData.js'), header + 'var TradeData = ' + JSON.stringify(out, null, 1) + ';\n');
console.log('wrote scripties/tradeData.js with', out.length, 'trades');
