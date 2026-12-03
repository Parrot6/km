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
// The app's trade set is the 65 trades the Trading Post tool has always
// modelled (APP_TRADES below): the 4 gem trade-downs from the Trading
// Post barter menu, the 54 Wandering Merchant refine trades, and the 7
// Large Mysterious Ore trades. Other et.tp.* families (common resource
// sells, protected trades, bulk trades, unmodded trade-downs, Small/
// Medium Mysterious Ore trades) exist in the game but are NOT part of
// the tool's set — see the v1.212 audit notes. APP_TRADES carries only
// presentation data (app display name, description, icon, Type flag);
// all numbers come from the extraction.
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
// The app spells this resource "Sulphur" (resourceToImage keys); the
// game's locName is "Sulfur". Keep the app's spelling so the built
// Cost/Payout maps keep matching the app's resource table.
const APP_NAME_OVERRIDES = { 'Sulfur': 'Sulphur' };

function resourceName(resourceId) {
    let name;
    if (materials.has(resourceId)) name = materials.get(resourceId).locName;
    else if (NON_MATERIAL_NAMES[resourceId]) name = NON_MATERIAL_NAMES[resourceId];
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

function resolveTrade(rec) {
    const inputs = Object.entries(rec.cost || {}).map(([k, v]) => ({ resourceId: k, resource: resourceName(k), quantity: baseValue(v, rec.id + ' cost ' + k) }));
    const sourcePart = (rec.parts || []).find(p => p.id === 'source');
    if (!sourcePart || !sourcePart.rewardV3) throw new Error(rec.id + ': no source rewardV3');
    const outputs = Object.entries(sourcePart.rewardV3).map(([k, v]) => ({ resourceId: k, resource: resourceName(k), quantity: baseValue(v, rec.id + ' reward ' + k) }));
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

const header = `/* GENERATED by screenshot-tests/gen-trade-data.mjs — do not hand-edit.
   Trading Post trades from the game extraction (et.tp.* records):
   inputs/outputs are { resourceId, resource, quantity } with the game's
   base values (formula costs/rewards resolved to their base argument,
   before noble/research modifiers). durationSeconds is the base trade
   time. payoutPrimary is the material the trade exists to produce.
   icon is present only where the tool uses an external icon; otherwise
   the controller derives it from iconResource (present where the old
   table keyed the icon off the input resource) or payoutPrimary.
   type "Wandering" marks the Wandering Merchant trades. */\n`;
fs.writeFileSync(path.join(repoRoot, 'scripties/tradeData.js'), header + 'var TradeData = ' + JSON.stringify(out, null, 1) + ';\n');
console.log('wrote scripties/tradeData.js with', out.length, 'trades');
