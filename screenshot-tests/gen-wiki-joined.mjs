// Generates the wiki's Joined Reference datasets (scripties/wikiData/
// joined-*.js) in the generic wiki-engine shape, from the joined
// reference tables the data-tools job materialised out of the Kingdom
// Maker build extraction (~/workspace/km-gamedata/joined/wiki-ready/*.js,
// see manifest.json there). NOT part of the app runtime: run manually
// when the joined tables are refreshed.
//
//   node screenshot-tests/gen-wiki-joined.mjs [wikiReadyDir]
//
// These are JOINED views over several prototype families (e.g. champions
// with their unit slots, ability and blueprint totals resolved in). They
// sit alongside the curated wiki sections as clearly-named reference
// sections; they do not replace them. Every entry's detail ends with a
// Full Record block carrying the complete joined row (every column),
// per the wiki depth rule. Cells that hold JSON text (costs, mods,
// inputs/outputs, members) are parsed back into objects so the record
// renders structurally; anything that does not parse stays a string.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readyDir = process.argv[2] || process.env.HOME + '/workspace/km-gamedata/joined/wiki-ready';
const outDir = path.join(repoRoot, 'scripties/wikiData');

function loadReady(file) {
    const ctx = {};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(readyDir, file), 'utf8'), ctx);
    const v = Object.values(ctx)[0];
    if (!v || !Array.isArray(v.columns) || !Array.isArray(v.rows)) throw new Error('bad wiki-ready file: ' + file);
    return v;
}

function maybeJson(v) {
    if (typeof v !== 'string') return v;
    const t = v.trim();
    if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
        try { return JSON.parse(t); } catch { return v; }
    }
    return v;
}

const title = s => s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : s;
const tierChip = t => (t == null || t === '') ? null : 'Tier ' + t;
const lvlChip = t => (t == null || t === '') ? null : 'Level ' + t;
const compact = arr => arr.filter(x => x !== null && x !== undefined && x !== '');

function toRecord(cols, row) {
    const rec = {};
    cols.forEach((c, i) => { rec[c] = maybeJson(row[i]); });
    return rec;
}

// Per-table presentation: how a joined row becomes a wiki entry.
const TABLES = [
    {
        file: 'champions-with-slots-abilities-blueprints.js', id: 'joined-champions',
        title: 'Champions — Joined Reference', facets: [['role', 'All Roles'], ['tier', 'All Tiers']],
        name: r => r.display_name || r.champion_id,
        sub: r => r.champion_id,
        chips: r => compact([title(r.role), title(r.race), tierChip(r.tier), r.ability_name]),
        fac: r => ({ role: title(r.role), tier: tierChip(r.tier) }),
        img: r => r.sprite && fs.existsSync(path.join(repoRoot, 'assets/ChampionPortraits', r.sprite + '.png'))
            ? 'assets/ChampionPortraits/' + r.sprite + '.png' : null,
        summary: r => compact([r.display_name, title(r.role), title(r.race), tierChip(r.tier),
            r.slot_names, r.ability_name ? 'Ability: ' + r.ability_name : null,
            r.total_shards_to_max != null ? 'Shards to max: ' + r.total_shards_to_max : null]).join(' · ')
    },
    {
        file: 'blueprints-resolved.js', id: 'joined-blueprints',
        title: 'Blueprints — Joined Reference', facets: [['family', 'All Families']],
        name: r => r.unlocks_name || r.shard_name || r.blueprint_id,
        sub: r => r.blueprint_id,
        chips: r => compact([lvlChip(r.level), r.unlocks_family, r.shard_name ? r.shard_name + ' ×' + r.shards_required : null]),
        fac: r => ({ family: r.unlocks_family || null }),
        summary: r => compact([r.blueprint_id, 'unlocks ' + (r.unlocks_name || r.unlocks_id),
            lvlChip(r.level), r.shards_required != null ? 'needs ' + r.shards_required + ' ' + (r.shard_name || r.shard_id) : null]).join(' · ')
    },
    {
        file: 'buildings-with-prereqs-costs.js', id: 'joined-buildings',
        title: 'Buildings — Joined Reference', facets: [['buildable', 'All Buildings'], ['tier', 'All Tiers']],
        name: r => r.building_id,
        sub: r => r.name,
        chips: r => compact([lvlChip(r.level), tierChip(r.tier), r.player_buildable ? 'Player buildable' : 'Not buildable', r.size]),
        fac: r => ({ buildable: r.player_buildable ? 'Player buildable' : 'Not buildable', tier: tierChip(r.tier) }),
        summary: r => compact([r.building_id, lvlChip(r.level), tierChip(r.tier),
            r.player_buildable ? 'Player buildable' : 'Not buildable', r.size ? 'Size ' + r.size : null,
            r.pop != null ? 'Pop ' + r.pop : null, r.power != null ? 'Power ' + r.power : null]).join(' · ')
    },
    {
        file: 'battle-equipment-with-blueprints.js', id: 'joined-equipment',
        title: 'Battle Equipment — Joined Reference', facets: [['tier', 'All Tiers']],
        name: r => r.item_id,
        sub: r => r.name,
        chips: r => compact([tierChip(r.tier), lvlChip(r.level), r.power != null ? 'Power ' + r.power : null, r.points != null ? 'Points ' + r.points : null]),
        fac: r => ({ tier: tierChip(r.tier) }),
        summary: r => compact([r.item_id, tierChip(r.tier), lvlChip(r.level),
            r.power != null ? 'Power ' + r.power : null, r.blueprints ? 'Blueprint: ' + r.blueprints : null]).join(' · ')
    },
    {
        file: 'crafting-recipes-resolved.js', id: 'joined-recipes',
        title: 'Crafting Recipes — Joined Reference', facets: [['queue', 'All Queues'], ['tier', 'All Tiers']],
        name: r => r.recipe_id,
        sub: r => r.name,
        chips: r => compact([lvlChip(r.level), tierChip(r.tier), r.queue, r.time != null ? 'Time ' + r.time : null]),
        fac: r => ({ queue: r.queue || null, tier: tierChip(r.tier) }),
        summary: r => compact([r.recipe_id, lvlChip(r.level), tierChip(r.tier), r.queue,
            r.time != null ? 'Time ' + r.time : null]).join(' · ')
    },
    {
        file: 'mines-with-resource-output.js', id: 'joined-mines',
        title: 'Mines — Joined Reference', facets: [['rss', 'All Resources']],
        name: r => r.name || r.mine_id,
        sub: r => r.mine_id,
        chips: r => compact([lvlChip(r.level), r.rss_name]),
        fac: r => ({ rss: r.rss_name || null }),
        summary: r => compact([r.mine_id, lvlChip(r.level), r.rss_name,
            r.base_rate_formula ? 'Rate: ' + r.base_rate_formula : null]).join(' · ')
    },
    {
        file: 'dungeons-with-biomes.js', id: 'joined-dungeons',
        title: 'Dungeons — Joined Reference', facets: [['biome', 'All Biomes'], ['tier', 'All Tiers']],
        name: r => r.dungeon_id,
        sub: r => r.name,
        chips: r => compact([lvlChip(r.level), tierChip(r.tier), title(r.biome), r.waves != null ? r.waves + ' waves' : null]),
        fac: r => ({ biome: title(r.biome), tier: tierChip(r.tier) }),
        summary: r => compact([r.dungeon_id, lvlChip(r.level), tierChip(r.tier), title(r.biome),
            r.waves != null ? r.waves + ' waves' : null]).join(' · ')
    },
    {
        file: 'store-offers.js', id: 'joined-store',
        title: 'Store Offers — Joined Reference', facets: [['tier', 'All Tiers']],
        name: r => r.name || r.store_id,
        sub: r => r.store_id,
        chips: r => compact([tierChip(r.tier), r.price_usd != null ? 'USD ' + r.price_usd : 'No price in data']),
        fac: r => ({ tier: tierChip(r.tier) }),
        summary: r => compact([r.store_id, tierChip(r.tier),
            r.price_usd != null ? 'Price: USD ' + r.price_usd : 'No price recorded in the game data']).join(' · ')
    }
];

// ---------------------------------------------------------------------------
// The five tables Matthew added on top (2026-12-03 10:06 EST: "I want the
// drop list tables too"). Four are small enough for the same generic
// treatment; their source is the joined JSON export (arrays of record
// objects) rather than the wiki-ready columnar files. The county/city/
// parcel/pin tables are groupings and templates — the data carries NO
// coordinates, and the section copy says so.
// ---------------------------------------------------------------------------
const joinedDir = path.join(process.env.HOME, 'workspace/km-gamedata/joined');
function loadJoined(file) {
    const arr = JSON.parse(fs.readFileSync(path.join(joinedDir, file), 'utf8'));
    if (!Array.isArray(arr) || !arr.length) throw new Error('bad joined file: ' + file);
    const cols = [];
    for (const r of arr) for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
    return { columns: cols, rows: arr.map(r => cols.map(c => (c in r) ? r[c] : null)) };
}

const JOINED_TABLES = [
    {
        file: 'county-groups.json', id: 'joined-counties',
        title: 'County Groups — Joined Reference', facets: [],
        name: r => r.group_id,
        sub: r => r.name,
        chips: r => compact([r.county_count != null ? r.county_count + ' counties' : null, r.coding]),
        fac: () => ({}),
        summary: r => compact([r.group_id, r.county_count != null ? r.county_count + ' counties' : null,
            (r.county_min != null && r.county_max != null) ? 'Counties ' + r.county_min + '–' + r.county_max : null]).join(' · ')
    },
    {
        file: 'city-templates-by-type.json', id: 'joined-cities',
        title: 'City Templates — Joined Reference', facets: [['type', 'All Types']],
        name: r => r.template_id,
        sub: r => r.name,
        chips: r => compact([title(r.type), lvlChip(r.level), r.power_value != null ? 'Power ' + r.power_value : null,
            (r.width && r.height) ? r.width + '×' + r.height : null]),
        fac: r => ({ type: title(r.type) }),
        summary: r => compact([r.template_id, title(r.type), lvlChip(r.level),
            r.power_value != null ? 'Power ' + r.power_value : null,
            (r.width && r.height) ? 'Footprint ' + r.width + '×' + r.height : null]).join(' · ')
    },
    {
        file: 'county-parcels.json', id: 'joined-parcels',
        title: 'County Parcels — Joined Reference', facets: [['kind', 'All Kinds']],
        name: r => r.parcel_id,
        sub: r => r.name,
        chips: r => compact([lvlChip(r.level), r.power_value != null ? 'Power ' + r.power_value : null, r.coding]),
        fac: r => ({ kind: r.coding || null }),
        summary: r => compact([r.parcel_id, lvlChip(r.level),
            r.power_value != null ? 'Power ' + r.power_value : null,
            r.combat_id ? 'Combat: ' + r.combat_id : null]).join(' · ')
    },
    {
        file: 'key-moments-map-pins.json', id: 'joined-keymoments',
        title: 'Key Moments — Joined Reference', facets: [],
        name: r => r.name || r.kmo_id,
        sub: r => r.kmo_id,
        chips: r => compact([lvlChip(r.level), r.map_pin_name]),
        fac: () => ({}),
        summary: r => compact([r.kmo_id, lvlChip(r.level), r.map_pin_name ? 'Pin art: ' + r.map_pin_name : null,
            r.loot_id ? 'Loot: ' + r.loot_id : null]).join(' · ')
    }
];

let total = 0;
for (const t of TABLES.concat(JOINED_TABLES)) {
    const data = t.file.endsWith('.json') ? loadJoined(t.file) : loadReady(t.file);
    const entries = data.rows.map(row => {
        const rec = toRecord(data.columns, row);
        const e = {
            n: t.name(rec),
            sub: t.sub(rec),
            chips: t.chips(rec),
            img: t.img ? t.img(rec) : null,
            fac: {},
            det: [
                { h: 'Details', txt: t.summary(rec) },
                { h: 'Full Record', raw: rec }
            ]
        };
        const fac = t.fac(rec);
        for (const [k, v] of Object.entries(fac)) if (v) e.fac[k] = v;
        return e;
    });
    const body = '/* GENERATED by screenshot-tests/gen-wiki-joined.mjs — do not hand-edit. */\n'
        + 'var WikiSecData = WikiSecData || {};\n'
        + 'WikiSecData[' + JSON.stringify(t.id) + '] = ' + JSON.stringify(entries) + ';\n';
    fs.writeFileSync(path.join(outDir, t.id + '.js'), body);
    total += entries.length;
    console.log(t.id + ': ' + entries.length + ' entries, ' + Math.round(body.length / 1024) + ' KB');
}
console.log('total joined entries:', total);

// ---------------------------------------------------------------------------
// Trait pools (129,064 rows) ship as a gzipped columnar payload, loaded by
// the wiki's custom joined-pools section via fetch + gunzip (the events
// pattern) — far too large for the generic card datasets.
// ---------------------------------------------------------------------------
import zlib from 'zlib';
{
    const tp = JSON.parse(fs.readFileSync(path.join(joinedDir, 'trait-pools-by-role-quality.json'), 'utf8'));
    const cols = ['role_id', 'role_name', 'table_kind', 'quality_index', 'table_id', 'trait_id', 'trait_name', 'trait_tier', 'tickets', 'drop_extra'];
    const payload = { columns: cols, rows: tp.map(r => cols.map(c => (c in r) ? r[c] : null)) };
    const gz = zlib.gzipSync(Buffer.from(JSON.stringify(payload), 'utf8'), { level: 9 });
    fs.writeFileSync(path.join(outDir, 'joined-pools.json.gz'), gz);
    console.log('joined-pools: ' + tp.length + ' rows, ' + Math.round(JSON.stringify(payload).length / 1024) + ' KB raw, ' + Math.round(gz.length / 1024) + ' KB gz');
}
