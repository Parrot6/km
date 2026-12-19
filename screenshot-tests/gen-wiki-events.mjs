// Generates the Events dataset (scripties/wikiData/events.js) from the
// Kingdom Maker build extraction. NOT part of the app runtime: run manually
// when the extraction is refreshed.
//
//   node screenshot-tests/gen-wiki-events.mjs [extractedDir] [dataVersion]
//
// dataVersion (e.g. 49.13.0) stamps events that are new since the previous
// payload: the existing events.json.gz is read first and each event keeps the
// `nv` it already had, so run it against the old payload, once per refresh.
//
// One file, two consumers (Matthew, 2026-12-03):
//   - WikiSecData.events — the wiki Events browser: one entry per distinct
//     event NAME (the extraction holds 5,302 event records but only ~1,126
//     distinct names; instances are seasonal/shard reruns of the same
//     event). Each entry carries every distinct points table its quests
//     define and, per player-level band, the representative payout bracket
//     table (the prize list most instances of that band use; the variant
//     count is kept so reruns that changed the numbers are not hidden).
//   - KmEventPayouts — the Trading Post fill data: per event + band, the
//     points-per-unit map for SPEND objectives whose material is one of
//     the app's trade resources (resourceToImage keys), in exactly the
//     shape the Trading Post Event.Rewards table consumes.
//
// Bracket rewards resolve prize list -> lt loot table -> item names
// (materials locName, then the loc table, then a humanised id). A loot
// group with a single drop is a guaranteed reward; a group with several
// drops is a weighted pick and each drop carries its % chance.
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';
import zlib from 'zlib';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extractedDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/extracted';
const outPath = path.join(repoRoot, 'scripties', 'wikiData', 'events.json.gz');
const dataVersion = process.argv[3] || '';

const stats = {
    evRecords: 0, entries: 0, unnamed: 0, bands: 0, bracketRows: 0,
    pointsVariants: 0, pointsRows: 0, questsReferenced: 0, questsMissing: 0,
    prizeReferenced: 0, prizeMissing: 0, ltReferenced: 0, ltMissing: 0,
    itemsHumanised: 0, zeroCountDrops: 0,
    tpEvents: 0, tpBands: 0, tpRows: 0, tpFractionalSkipped: 0,
    tpUnmappableObjectives: 0
};

async function* jsonl(file) {
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(extractedDir, file)), crlfDelay: Infinity });
    for await (const line of rl) {
        if (line.trim()) yield JSON.parse(line);
    }
}

const loc = JSON.parse(fs.readFileSync(path.join(extractedDir, 'loc-en-US/localization/kmdata.en-US.json'), 'utf8'));
const materials = JSON.parse(fs.readFileSync(path.join(extractedDir, 'materials.json'), 'utf8'));
const matById = {}, matByNameLevel = {};
for (const m of materials) {
    if (!m || !m.id) continue;
    if (m.locName) {
        matById[m.id] = m.locName;
        if (m.name && m.level) matByNameLevel[m.name + '|' + m.level] = m.locName;
    }
}

// The app's trade-resource universe (Trading Post Event.Rewards keys).
const dataJs = fs.readFileSync(path.join(repoRoot, 'scripties', 'data.js'), 'utf8');
const appResources = new Set();
{
    const block = dataJs.match(/var resourceToImage = \{([\s\S]*?)\n\}/);
    if (block) for (const m of block[1].matchAll(/'([^']+)':/g)) appResources.add(m[1]);
}

function itemName(id) {
    if (matById[id]) return matById[id];
    if (loc[id]) return loc[id];
    stats.itemsHumanised++;
    const tail = String(id).split('.').slice(1).join(' ') || String(id);
    return tail.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// Loc strings can embed {ref:<record id>} (v49.13.0 winter events name a
// champion this way); swap in that record's display name.
function refText(s) {
    return String(s).replace(/\{ref:([^}]+)\}/g, (m, id) => loc[id] || itemName(id));
}

// --- objectives (obj.ev.*) ---------------------------------------------------
const objectives = {};   // id -> { trigger, pf }
for await (const r of jsonl('prototypes/obj.jsonl')) {
    if (r.id && r.id.startsWith('obj.ev.')) objectives[r.id] = { trigger: r.trigger, pf: r.prototypeFilter || {} };
}

// --- event quests (q.ev.*) ---------------------------------------------------
// steps -> rows [actionName, eventPoints, units, objectiveId]
const quests = {};
for await (const r of jsonl('prototypes/q.jsonl')) {
    if (!r.id || !r.id.startsWith('q.ev.')) continue;
    const steps = r.steps || {};
    const rows = Object.keys(steps).sort((a, b) => Number(a) - Number(b)).map(k => {
        const s = steps[k];
        const action = loc[r.id + '.' + k] || fallbackAction(s.objectiveId);
        return [action, s.eventPoints, s.units || 1, s.objectiveId];
    });
    quests[r.id] = rows;
}
function fallbackAction(objectiveId) {
    const obj = objectives[objectiveId];
    if (obj && obj.trigger === 'spendresource') {
        const res = spendResourceName(obj);
        if (res) return 'Spend ' + res;
    }
    return String(objectiveId || 'Objective').replace(/^obj\.ev\./, '').replace(/[._]/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase());
}

// Map a spend objective to an app trade-resource name, or null.
function spendResourceName(obj) {
    const pf = obj.pf || {};
    let name = null;
    if (pf.name) {
        if (Array.isArray(pf.level) && pf.level.length === 2 && pf.level[0] === pf.level[1]) {
            name = matByNameLevel[pf.name + '|' + pf.level[0]] || null;
        }
        if (!name) name = matById[pf.name] || loc[pf.name] || null;
        if (!name && /^[a-z]+$/.test(pf.name)) name = pf.name.charAt(0).toUpperCase() + pf.name.slice(1);
    }
    return name && appResources.has(name) ? name : null;
}

// --- prize lists (list.ev.*) --------------------------------------------------
// id -> { items: [[points, [[ltId, qty], ...]], ...], sig }
const prizeLists = {};
for await (const r of jsonl('prototypes/list.jsonl')) {
    if (!r.id || !r.id.startsWith('list.ev.')) continue;
    const items = (r.items || []).map(i => [i.eventPoints, Object.entries(i.outputs || {})]);
    prizeLists[r.id] = { items, sig: JSON.stringify(items) };
}

// --- festival themes and age (2026-12-19) -------------------------------------
// The game data has no dates on events. What it does have is naming: event ids
// and banner sprites carry the festival and often the season, e.g.
// ev.blitz.pve.armies.v2.christmas25.3.slb, ev.prewh26.dg.boss.ams (pre-
// Winterholm 2026) with sprite event_bp44_wintercoming_winterboss_ams, or the
// old numbered events with sprites like xmas_tribute / valentine_boink.
// An event (grouped by name) gets a festival when ANY of its runs matches, so a
// generic event that also ran during a festival shows under that festival too.
const THEMES = [
    // [key, id/sprite pattern, display-name pattern]
    ['winter', /christmas|xmas|winter|mistletoe|goldenbell|evergreen|prewh|(^|[._])wh([._]|$)|(?<!lunar[._])newyear/, /winterholm|winter is coming/i],
    ['lunar', /lunar|golden_?steed|luckycoin/, /golden steed/i],
    ['valentine', /valentine|passionfaire/, /passion faire/i],
    ['stpat', /stpat|fortunejubilee|(^|[._])fj\d\d|clover/, /fortune.s jubilee/i],
    ['spring', /easter|springfirth|springmark/, /springfirth|eostertide/i],
    ['midsommer', /midsommer|sunflare|beach_party/, /midsommer/i],
    ['fishing', /fishing/, /fishing/i],
    ['worldcup', /worldcup|(^|[._])wc26|soccer/, null],
    ['souls', /halloween|festsoul|(^|[._])fos(\d\d)?([._]|$)|dosoul|(^|_)dos(_|$)|trickortreat|soulmark/, /festival of souls|dawn of soul/i],
    ['harvest', /harvestfaire|(^|[._])hf(\d\d)?([._]|$)|thanksgiving|harvest24/, /harvest faire/i],
    ['blackfriday', /blackfriday/, null],
    ['skyfire', /skyfire/, /skyfire/i],
    ['shield', /(^|[._])tos\d\d|tournament_shield|shieldmark/, /tournament of shield/i],
    ['tradesman', /tradesman/, /tradesman/i],
    ['hunt', /festivalhunt|(^|[._])eg[._]festival/, /hunt festival/i],
];
function eventThemes(r, name) {
    const s = (r.id + ' ' + (r.sprite || '')).toLowerCase();
    return THEMES.filter(([, re, nameRe]) => re.test(s) || (nameRe && nameRe.test(name))).map(t => t[0]);
}
// Year an event record ran, from its id (the banner sprite is only a fallback:
// art is reused across years). Sources, most to least exact:
//   month+year tokens (dec23, sept24, bpjan24, marbp24), festival+year tokens
//   (christmas25, fos26, hf26, prewh26, ...), battle pass numbers (bp32 is
//   January 2026 and they run about monthly, so bp20-31 = 2025, bp32+ = 2026),
//   the 2023 release tags r34-r36 (r35 ships festsoul2023 art, r36 Winterholm
//   with dec23),
//   and the old numbered events (ev.1250-1269 are the 2023 Winterholm, ev.1270
//   -1499 the 2024 calendar; lower numbers and the 3000s predate them).
const MONTHS = 'jan|feb|mar|apr|may|june|jun|july|jul|aug|sept|sep|oct|nov|dec';
const FEST_YEAR = 'christmas|xmas|winter|thanksgiving|harvest|lunarnewyear|newyear|passionfaire|springfirth|midsommer|fishingseason|fishing|worldcup|fos|dosoul|hf|tos|skyfire|tradesman|festival|fortunejubilee|fortune|fj|regentwar|amuster|bannerweek|banners|bw|goldenbell|evergreen|prewh';
const YEAR_RES = [
    new RegExp('(?:^|[._]|bp)(?:' + MONTHS + ')(?:bp)?(2[3-9])(?=[._]|$|bp)'),
    new RegExp('(?:^|[._])(?:' + FEST_YEAR + ')(2[3-9])(?=[._]|$)'),
];
function yearFrom(s) {
    for (const re of YEAR_RES) { const m = s.match(re); if (m) return 2000 + Number(m[1]); }
    const bp = s.match(/(?:^|[._])bp(\d\d)(?:v\d)?(?=[._]|$)/);
    if (bp) { const n = Number(bp[1]); if (n >= 32) return 2026; if (n >= 20) return 2025; }
    if (/(?:^|[._])r3[0-6](?=[._]|$)/.test(s)) return 2023;
    return 0;
}
function eventYear(r) {
    const id = r.id.toLowerCase();
    const num = id.match(/^ev\.(?:ab\.)?(\d+)$/);
    if (num) { const n = Number(num[1]); return n >= 1270 && n < 1500 ? 2024 : 2023; }
    return yearFrom(id) || yearFrom((r.sprite || '').toLowerCase());
}

// --- events: group instances by display name ---------------------------------
const evRecs = [];
for await (const r of jsonl('prototypes/ev.jsonl')) evRecs.push(r);
stats.evRecords = evRecs.length;

const bandLabel = (lo, hi) => (lo === hi ? 'Level ' + lo : 'Levels ' + lo + '–' + hi);
const groups = new Map();   // name -> group accumulator
for (const r of evRecs) {
    let name = loc[r.id];
    let unnamed = false;
    if (!name) {
        unnamed = true;
        const g0 = (r.group || [])[0];
        const q = g0 && quests[g0.questId];
        name = 'Event: ' + (q && q.length ? q[0][0] : r.id);
    }
    let g = groups.get(name);
    if (!g) {
        g = {
            n: name, d: refText(loc[r.id + '.desc'] || ''), ty: r.type || '', bp: false,
            inst: 0, ids: [], unnamed, sprites: new Map(), themes: new Set(), years: new Set(),
            ptsVars: new Map(),          // sig -> { rows, bands: Set, quests: Set }
            bands: new Map(),            // levelKey -> { lo, hi, prizes: Map(sig -> {n, listId}), quests: Map(sig -> n) }
        };
        groups.set(name, g);
    }
    if (unnamed) stats.unnamed++;
    g.inst++;
    if (g.ids.length < 4) g.ids.push(r.id);
    if (r.sprite) { const sp = r.sprite.toLowerCase(); g.sprites.set(sp, (g.sprites.get(sp) || 0) + 1); }
    for (const t of eventThemes(r, name)) g.themes.add(t);
    const yr = eventYear(r);
    if (yr) g.years.add(yr);
    if (!g.d && loc[r.id + '.desc']) g.d = refText(loc[r.id + '.desc']);
    if ((r.coding || []).includes('battlepass') || r.type === 'battle-pass') g.bp = true;
    for (const band of r.group || []) {
        const lv = band.levels || [];
        const lo = lv[0], hi = lv.length > 1 ? lv[1] : lv[0];
        if (lo == null) continue;
        const key = lo + '-' + hi;
        let b = g.bands.get(key);
        if (!b) { b = { lo, hi, prizes: new Map(), quests: new Map() }; g.bands.set(key, b); }
        if (band.questId) {
            stats.questsReferenced++;
            const q = quests[band.questId];
            if (!q) stats.questsMissing++;
            else {
                const sig = JSON.stringify(q);
                if (!g.ptsVars.has(sig)) g.ptsVars.set(sig, { rows: q, bands: new Set(), quests: new Set() });
                const pv = g.ptsVars.get(sig);
                pv.bands.add(bandLabel(lo, hi));
                pv.quests.add(band.questId);
                b.quests.set(sig, (b.quests.get(sig) || 0) + 1);
            }
        }
        if (band.prizeListId) {
            stats.prizeReferenced++;
            const pl = prizeLists[band.prizeListId];
            if (!pl) stats.prizeMissing++;
            else {
                const cur = b.prizes.get(pl.sig);
                if (cur) cur.n++;
                else b.prizes.set(pl.sig, { n: 1, listId: band.prizeListId });
            }
        }
    }
}

// Representative prize list per (group, band): most instances wins; the
// first-seen list breaks ties (stable, matches the canonical instance).
const repLists = new Set();
for (const g of groups.values()) {
    for (const b of g.bands.values()) {
        let best = null;
        for (const v of b.prizes.values()) if (!best || v.n > best.n) best = v;
        b.rep = best;
        if (best) repLists.add(best.listId);
    }
}

// --- loot tables for representative lists only --------------------------------
const neededLt = new Set();
for (const id of repLists) {
    for (const [, outs] of prizeLists[id].items) for (const [ltId] of outs) neededLt.add(ltId);
}
stats.ltReferenced = neededLt.size;
const ltRewards = {};   // ltId -> [[itemName, count, chancePct|null], ...]
for await (const r of jsonl('prototypes/lt.jsonl')) {
    if (!r.id || !neededLt.has(r.id)) continue;
    const byGroup = new Map();
    for (const d of r.drops || []) {
        if (!byGroup.has(d.groupId)) byGroup.set(d.groupId, []);
        byGroup.get(d.groupId).push(d);
    }
    const out = [];
    for (const drops of byGroup.values()) {
        const totalTickets = drops.reduce((s, d) => s + (d.tickets || 0), 0);
        for (const d of drops) {
            if (!d.count) stats.zeroCountDrops++;
            out.push([itemName(d.itemId), d.count || 0,
                drops.length > 1 && totalTickets > 0 ? Math.round(1000 * (d.tickets || 0) / totalTickets) / 10 : null]);
        }
    }
    ltRewards[r.id] = out;
}
stats.ltMissing = [...neededLt].filter(id => !ltRewards[id]).length;

// Item + action dictionaries for compact rows.
const itemDict = [];
const itemIdx = new Map();
function idxOf(name) {
    if (!itemIdx.has(name)) { itemIdx.set(name, itemDict.length); itemDict.push(name); }
    return itemIdx.get(name);
}
const actionDict = [];
const actionIdx = new Map();
function aIdxOf(name) {
    if (!actionIdx.has(name)) { actionIdx.set(name, actionDict.length); actionDict.push(name); }
    return actionIdx.get(name);
}
function bracketRows(listId) {
    const pl = prizeLists[listId];
    if (!pl) return [];
    return pl.items.map(([points, outs]) => {
        const rewards = [];
        for (const [ltId, qty] of outs) {
            for (const [nm, count, chance] of ltRewards[ltId] || []) {
                const row = [idxOf(nm), count * qty];
                if (chance != null) row.push(chance);
                rewards.push(row);
            }
        }
        return [points, rewards];
    }).sort((a, b) => a[0] - b[0]);
}

// --- emit ----------------------------------------------------------------------
const entries = [];
// Event art (2026-12-16): each ev record names a banner sprite. The banners
// were pulled from the web client's asset bundles and saved as 360px-wide
// webp thumbnails in assets/EventArt/<sprite>.webp (see that folder's
// README). An event gets the sprite its instances use most that has a
// thumbnail; '' when none does (old art the client no longer ships).
const eventArtDir = path.join(repoRoot, 'assets', 'EventArt');
const eventArtFiles = new Set(fs.existsSync(eventArtDir)
    ? fs.readdirSync(eventArtDir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)) : []);
stats.withArt = 0; stats.namedSpriteNoArt = 0;
function eventArtFor(g) {
    const ranked = [...g.sprites.entries()].sort((a, b) => b[1] - a[1]);
    const hit = ranked.find(([sp]) => eventArtFiles.has(sp));
    if (hit) { stats.withArt++; return hit[0]; }
    if (ranked.length) stats.namedSpriteNoArt++;
    return '';
}

// First-seen data version, carried over from the payload being replaced.
const prevNv = {};
if (fs.existsSync(outPath)) {
    try {
        const prev = JSON.parse(zlib.gunzipSync(fs.readFileSync(outPath)).toString('utf8'));
        for (const e of prev.entries || []) prevNv[e.n] = e.nv || '';
    } catch (err) { console.warn('previous payload unreadable, every event counts as new:', err.message); }
}
stats.newEvents = 0;

const tpOut = [];
const sortedGroups = [...groups.values()].sort((a, b) => a.n.localeCompare(b.n));
for (const g of sortedGroups) {
    const bands = [...g.bands.values()].sort((a, b) => a.lo - b.lo || a.hi - b.hi);
    const entry = {
        n: g.n,
        d: g.d,
        ty: g.ty,
        bp: g.bp ? 1 : 0,
        inst: g.inst,
        ids: g.ids,
        img: eventArtFor(g),
        th: [...g.themes],
        yr: g.years.size ? [Math.min(...g.years), Math.max(...g.years)] : [],
        nv: g.n in prevNv ? prevNv[g.n] : dataVersion,
        pv: g.ptsVars.size,
        pts: [...g.ptsVars.values()]
            .sort((a, b) => b.bands.size - a.bands.size)
            .slice(0, 8)
            .map(pv => ({
                b: pv.bands.size,
                bl: [...pv.bands].slice(0, 3),
                r: pv.rows.map(([a, p, u]) => [aIdxOf(a), p, u])
            })),
        bands: bands.map(b => {
            const rows = b.rep ? bracketRows(b.rep.listId) : [];
            stats.bracketRows += rows.length;
            return { l: bandLabel(b.lo, b.hi), lo: b.lo, hi: b.hi, v: b.prizes.size, r: rows };
        })
    };
    if (dataVersion && entry.nv === dataVersion) stats.newEvents++;
    stats.pointsVariants += entry.pts.length;
    stats.pointsVariantsTotal = (stats.pointsVariantsTotal || 0) + g.ptsVars.size;
    stats.pointsRows += entry.pts.reduce((s, pv) => s + pv.r.length, 0);
    stats.bands += entry.bands.length;
    entries.push(entry);

    // Trading Post fill data for this event: per band, the modal quest's
    // spend rows mapped to app resources (points per single unit).
    const tpBands = [];
    for (const b of bands) {
        let bestSig = null, bestN = 0;
        for (const [sig, n] of b.quests) if (n > bestN) { bestN = n; bestSig = sig; }
        if (!bestSig) continue;
        const rows = JSON.parse(bestSig);
        const rewards = {};
        for (const [, p, u, objectiveId] of rows) {
            const obj = objectives[objectiveId];
            if (!obj || obj.trigger !== 'spendresource') continue;
            const res = spendResourceName(obj);
            if (!res) { stats.tpUnmappableObjectives++; continue; }
            if (p % u !== 0) { stats.tpFractionalSkipped++; continue; }
            rewards[res] = (rewards[res] || 0) + p / u;
        }
        if (Object.keys(rewards).length) {
            tpBands.push({ l: bandLabel(b.lo, b.hi), r: rewards });
            stats.tpRows += Object.keys(rewards).length;
        }
    }
    // Dedupe identical bands (same label + same rewards).
    const seen = new Set();
    const deduped = tpBands.filter(b => {
        const k = b.l + '|' + JSON.stringify(b.r);
        if (seen.has(k)) return false;
        seen.add(k); return true;
    });
    if (deduped.length) { tpOut.push({ n: g.n, ty: g.ty, bands: deduped }); stats.tpBands += deduped.length; }
}
stats.entries = entries.length;
stats.tpEvents = tpOut.length;

// The full dataset is ~11 MB of JSON — far too big for a script-tag dataset
// (the largest existing one is 4.1 MB) — so it ships gzipped, exactly like
// the All Game Data family chunks: consumers fetch events.json.gz, gunzip
// (DecompressionStream) and JSON.parse. One dataset, both consumers:
// { entries, items, actions, tp }.
const payload = JSON.stringify({ entries, items: itemDict, actions: actionDict, tp: tpOut });
const gz = zlib.gzipSync(Buffer.from(payload, 'utf8'), { level: 9 });
fs.writeFileSync(outPath, gz);
stats.datasetKB = Math.round(gz.length / 1024);
stats.datasetRawKB = Math.round(Buffer.byteLength(payload) / 1024);
stats.themed = entries.filter(e => e.th.length).length;
stats.dated = entries.filter(e => e.yr.length).length;
console.log(JSON.stringify(stats, null, 1));
