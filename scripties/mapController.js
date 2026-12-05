// Interactive world map — replaces the old static mining-map sheet.
// Data: developer-supplied world geometry (county outlines + land parcels),
// generated into lazy datasets by screenshot-tests/gen-map-data.mjs
// (scripties/mapData7.js / mapData3.js / mapData6.js). Datasets load on
// first open with the splash-guard pattern: a fired script onload is NOT
// proof the data arrived (the host's bot check can answer with an HTML
// splash), so the load only counts if the dataset global registered.
//
// Maps registry: add a map by generating its dataset and adding one entry
// to KM_MAPS. An entry with countiesFrom reuses another map's county layer
// (continent 6 is the same landmass template as continent 3 — identical
// county geometry, its own parcel layer).

var MapHome = { X: 1000, Y: 1000 }; // kept for kmSync/mainController compat (old map's home pin)

var KM_MAPS = [
    { id: 'continent7', label: 'Continent 7', file: 'scripties/mapData7.js?v=1', varName: 'KmMapData_continent7' },
    { id: 'continent3', label: 'New — Continent 3', file: 'scripties/mapData3.js?v=1', varName: 'KmMapData_continent3' },
    { id: 'continent6', label: 'Large — Continent 6', file: 'scripties/mapData6.js?v=1', varName: 'KmMapData_continent6', countiesFrom: 'continent3' },
];

// Flat fallback fills (below the icon zoom threshold, and the county
// tint source). Matthew's zoom rule (2026-12-04): a tile must NOT change
// appearance when zooming out — if it reads white zoomed in, it reads
// white zoomed out. v1.238 implemented this as the area-MEAN of the art
// composited over the ground, drawn at 0.35/0.85 alpha over the county
// fills — and on Matthew's phone the terrain read WHITE zoomed in (the
// ground art is a pale sage hex and the pale mean fill framed it with
// more pale) and GREEN zoomed out (the 0.35-alpha pale fill let the
// green county palette underneath dominate; the sampled colour never
// actually appeared). v1.239 fixes both halves by construction:
//  (a) parcel fills are drawn OPAQUE (alpha = parcelsOpacity only), so
//      the zoomed-out hex colour IS KM_PT_COLORS, independent of what
//      county fill lies beneath;
//  (b) every fallback is the DOMINANT colour of that type's own wired
//      art — the per-channel median of its opaque pixels, sampled from
//      the actual PNGs (pt1/pt11/pt14 use the alpha-weighted mean, where
//      the median lands on a single crop/terrace tone; pt16's median is
//      read on the 96px pre-render the renderer actually draws, whose
//      downscale blends its dark crust toward the lava crack) — i.e. the
//      colour the tile's subject reads as zoomed in, not a diluted mean.
// The ground tile itself was recoloured to a mid grass sage in v1.239
// (its pale near-white sage was the zoomed-in whitewash); pt9/pt18 take
// the recoloured art's median. pt17's slabs are genuinely pale grey
// stone, so its light grey is the art's real colour, kept as-is.
// v1.240: the ground is per-biome now (Matthew, 2026-12-04: "The grass
// ground tile needs to change based on the territory type. Lava, snow,
// grass, desert.") — each county's biome comes from the generated
// KmMapBiomes store (scripties/mapBiomes.js; assignments in
// screenshot-tests/map-biomes.json, keyed by state via its capital,
// read from the game's own State view). pt9/pt18 ARE the ground, so
// their flat fill is the county biome's ground colour; the table value
// below is the GRASS ground (the default biome and the legend swatch).
// The other types' colours are medians of their own art's opaque
// pixels — a property of the art, not of the ground under it — so they
// stay single-valued across biomes by the same construction.
// v1.259 (Matthew, 2026-12-04): the Farm / Woodland / Quarry tiles are
// FORTS now — occupiable fort art with the resource kept in the details
// (wheat + crops inside stone walls; a log palisade with lumber and
// treetops; stone walls with cut blocks and the pit), snow forts for
// farm/woodland included. A fort is mostly wall, so the three types'
// dominants moved with the art and were recomputed with the same
// recipe (alpha-weighted mean of the 96px pre-render, as pt1/11/14
// have always used): Farm #a09631 -> #59672d, Quarry #ac9b78 ->
// #6d6552, Woodland #0c8730 -> #6c5d36. Tile URLs moved to fresh tags
// (canonical ?v=4, named variants ?v=2) in the same commit.
// v1.261: pt5 (Ore) wears the SPOKE art Matthew approved — a rocky
// V/fan wedge whose blunted top end carries the mine doorway, one
// variant per ore (see KM_SPOKE_ICON_FILES below); the canonical
// minespoke tile is the Sapphire variant, so pt5's dominant was
// recomputed from it with the standing recipe (per-channel median
// of the 96px pre-render): #7c7565 -> #726e59. The variants' own
// dominants all sit within a few points of it, so the one flat
// colour stands for the whole set.
// v1.290: pt2 (Gate) wears the ROAD-GATE art Matthew approved — a
// dirt road running through a stone gate (the gatecity.png file now
// carries that art; the FIRST version, the solid road — he rejected
// the sparse revision). Its dominant was recomputed with the same
// recipe (per-channel median of the 96px pre-render): the dirt road
// dominates the opaque pixels, #7a7777 -> #967933. Tile URL moved
// to a fresh tag (?v=5) in the same commit.
var KM_PT_COLORS = {
    0: '#583d3d', 1: '#59672d', 2: '#967933', 3: '#2a2e31', 4: '#633d12',
    5: '#726e59', 7: '#524842', 9: '#7c822c', 11: '#6d6552', 12: '#524842',
    13: '#52513f', 14: '#6c5d36', 15: '#2b2c30', 16: '#772f1e', 17: '#c1cfcd',
    18: '#7c822c',
};
// Per-biome ground colours = the median of each wired ground tile
// (assets/MapTiles/ground-*.png): the AI traversable variants Matthew
// approved, given a full-bleed pass and recoloured to the territory
// colours of his in-game State-view reference (brown volcanic / olive
// grass / orange-tan desert), the snow kept near-white, and a grey-tan
// rock for the highland states the game paints grey-tan (a fifth
// territory colour found in-game beyond the four Matthew named).
var KM_GROUND_COLORS = {
    grass: '#7c822c', lava: '#7a5842', snow: '#ecf2f8',
    desert: '#98682a', rock: '#a89880',
};
var KM_MAP_BIOME_DEFAULT = 'grass';
// County biome for a parcel: the generated store is keyed by the map
// whose COUNTY layer is on screen (continent 6 reuses continent 3's
// counties, so it reads continent 3's assignments).
function kmMapBiomeOfCounty(d, countyIdx) {
    var store = window.KmMapBiomes;
    if (!store) return KM_MAP_BIOME_DEFAULT;
    var arr = store[d.countiesFrom || d.id];
    return (arr && arr[countyIdx]) || KM_MAP_BIOME_DEFAULT;
}
var KM_PT_FALLBACK = '#aaaaaa';
// Parcel-type names (complete table, 2026-12-03). The first six were
// identified from the extraction's pl (parcel) family by geometric tests
// against the developer geometry: pt4/pt5 form hub-and-spoke hex flowers
// (every spoke touches exactly one hub, hubs have exactly 6 spokes); pt0
// sits exactly once per county and is the centre of every pt18 ring; pt18
// rings (exactly 6) occur only around pt0 in state-capital counties; pt13
// is a single parcel per world inside the one county dominated by the
// pt7/pt12 complex; pt2 was pinned as Gate City by the realm-export gates
// table (every gate joins a pt2 cell to a pt2 cell, 868 = 434 × 2 on
// Continent 7, 100% of pt2 parcels on county borders); pt17 is the rubble
// obstruction beside the capital (pl.obstructed). The rest are Matthew's
// own in-game identifications, settled 2026-12-03 evening: pt1 Farm,
// pt11 Quarry, pt14 Woodland (the resource-node tiles on his map), pt3
// Rubble (lava pool/rubble — blocking terrain, NOT a resource node), pt15
// Fire spike, pt16 Lava split (a closed mine tile), and pt7 + pt12 both
// simply Volcano terrain. Codes 6/8/10 never appear in the datasets (buff
// parcels placed at runtime), so every parcel in the shipped datasets now
// resolves to a name; the "Type N" fallback below is a safety net only.
var KM_PT_NAMES = {
    0: 'Capital', 1: 'Farm', 2: 'Gate', 3: 'Rubble', 4: 'Mine hub',
    5: 'Ore', 7: 'Volcano terrain', 9: 'Open Field', 11: 'Quarry',
    12: 'Volcano terrain', 13: 'Volcano', 14: 'Woodland', 15: 'Fire spike',
    16: 'Lava split', 17: 'Obstructed', 18: 'Capital padding',
};
// Legend swatch colours: identical to KM_PT_COLORS by construction —
// legend = zoomed-out fill = the tile art's dominant colour over ground
// (Matthew's zoom rule, see KM_PT_COLORS). Kept as its own table so the
// legend builder's override path stays explicit; the worldmap harness
// asserts all three agree for every type.
var KM_PT_LEGEND_COLORS = {
    0: '#583d3d', 1: '#59672d', 2: '#967933', 3: '#2a2e31', 4: '#633d12',
    5: '#726e59', 7: '#524842', 9: '#7c822c', 11: '#6d6552', 12: '#524842',
    13: '#52513f', 14: '#6c5d36', 15: '#2b2c30', 16: '#772f1e', 17: '#c1cfcd',
    18: '#7c822c',
};
// Buff/stat lines for the tap panel, taken ONLY from what the game's
// pl (parcel) prototype records actually state (extracted pl.jsonl):
// nodeCost + canPlayerOccupy on the resource/capital/gate prototypes,
// and minespoke's campId link to the cp.mine mine-camp prototype.
// Types whose records carry no stats (or whose prototype mapping is
// not established — pt3/7/12/15/16) get NO lines; nothing is invented.
var KM_PT_INFO = {
    0: ['Cost: 300 Food · 350 Wood · 400 Stone', 'Can be occupied by a player'],
    1: ['Cost: 30 Silver', 'Can be occupied by a player'],
    2: ['Cost: 150 Food · 225 Wood · 300 Stone'],
    5: ['Mine camp — camp an army here to mine'],
    11: ['Cost: 50 Silver', 'Can be occupied by a player'],
    14: ['Cost: 40 Silver', 'Can be occupied by a player'],
};
// Plain display name for the detail panel: the name by itself when known
// ("Mine hub"), the honest "Type N" when not (Matthew's wording spec).
function kmMapPtName(pt) {
    return KM_PT_NAMES[pt] || ('Type ' + pt);
}
// Flat 2D tile icons for the identified parcel types (assets/MapTiles/):
// the AI-generated set Matthew approved for use 2026-12-04 (256×256
// transparent PNGs — the art model he specced: every special is a bare
// asset with NO ground baked in, printed over the ground tile). The
// blocking types (pt3/7/12/13/15/16/17 + the rubble/obstructed biome
// variants) wear the v2 OBJECT set he approved later the same day —
// small scattered debris sitting on the terrain, not full-parcel
// textures (byte-identical to ~/workspace/your_files/km-parcel-tiles-blocked).
// Canonical variant per type: farm/woodland use their grass variants;
// rubble/obstructed use their volcano variants (both types were
// identified in volcanic Ordowns). Since v1.240 the county biome
// (KmMapBiomes) switches both the ground tile and the variants that
// exist — see KM_PT_ICON_VARIANTS / kmMapGroundIcon below. pt18 (Capital padding) has NO asset of
// its own — blank ground with relocate blocked (Matthew) — so it maps
// to the ground tile itself. Each icon is pre-rendered once to a 96px
// bitmap; the Parcels layer draws it clipped inside the hex when hexes
// are big enough on screen to read. Types without an icon — and any
// icon that fails to load — keep the flat colour fill, so the layer
// degrades gracefully.
var KM_PT_ICONS = {
    0: 'capital', 1: 'farm', 2: 'gatecity', 3: 'rubble', 4: 'minehub',
    5: 'minespoke', 7: 'volcano-terrain', 9: 'traversable', 11: 'quarry',
    12: 'volcano-terrain', 13: 'volcano', 14: 'woodland', 15: 'firespike',
    16: 'lavasplit', 17: 'obstructed', 18: 'traversable',
};
// Blocking-only parcel types (v1.243, Matthew, 2026-12-04): pure
// terrain obstacles nothing can occupy or harvest. Through v1.246
// they rendered faded (down to ~10% opacity) because their art was
// full-parcel terrain textures that jolted against the occupiable
// types. That art is replaced (v1.275, Matthew approved the v2 set
// 2026-12-04): the blocked types are now small OBJECTS — scattered
// stones, rubble, spikes — printed on the parcel's biome ground like
// every other special, at FULL strength, flat fill included. The
// set itself stays: it names the blocking class (nothing can occupy
// or harvest these) for the harness and any future treatment. The
// selection highlight is drawn separately in kmMapPaint at full
// strength, so a tapped blocking parcel reads clearly.
var KM_PT_BLOCKING = { 3: true, 7: true, 12: true, 13: true, 15: true, 16: true, 17: true };
// Mine picture overflow (v1.258 drew the per-ore mine pictures at 2x
// the hub parcel's width like the capital art; Matthew, 2026-12-04:
// at 2x they overlap too much — 25% smaller, so 1.5x). The capital
// art keeps its own sizing; only the mine pictures use this factor.
// Shipped in v1.265; the v1.267 build's rebase resolution silently
// dropped the constant, its use and its harness export — restored
// here in v1.275 so main carries the 1.5x size again.
var KM_MINE_OVERFLOW_FACTOR = 1.5;
// Fort types (v1.276, Matthew 2026-12-04): Farm / Quarry / Woodland
// wear the fort art since v1.259 — a whole picture he wants to SEE
// whole. The parcels are irregular (a typical parcel's own footprint
// is only ~0.65x the dataset hex width the standard icon box is
// sized from), so at the standard size the fort's corners were cut
// by the hex clip. These types therefore draw FITTED: per parcel,
// the draw box is scaled down (never up) until the icon's subject
// bounding box sits inside the parcel's own polygon with a small
// margin — see kmMapSubjectFit.
var KM_PT_FORT = { 1: true, 11: true, 14: true };
// Largest fraction of the standard icon box (0.72 x parcelHexW) at
// which icon's subject bounding box still fits inside parcel pi's
// polygon, with a 5% margin. The test points are the subject box's
// corners and edge midpoints; for each, a ray from the parcel centre
// to the polygon boundary gives the exact box size at which that
// point would touch the boundary, and the smallest such size wins.
// Parcels are star-shaped about their centre, so containing those
// points contains the subject.
function kmMapSubjectFit(icon, d, pi) {
    if (!icon || !icon.bbox || !d || !d.parcels) return 1;
    var bb = icon.bbox;
    var fxs = [bb[0], (bb[0] + bb[2]) / 2, bb[2]];
    var fys = [bb[1], (bb[1] + bb[3]) / 2, bb[3]];
    var corners = d.parcels.corners;
    var s0 = d.parcels.cornerStart[pi], s1 = d.parcels.cornerStart[pi + 1];
    if (s0 === undefined || s1 === undefined || s1 - s0 < 6) return 1;
    var best = Infinity;
    for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) {
        if (a === 1 && b === 1) continue;
        var ux = fxs[a] - 0.5, uy = 0.5 - fys[b];
        if (ux === 0 && uy === 0) continue;
        for (var j = s0; j < s1; j += 2) {
            var nx = (j + 2 < s1) ? j + 2 : s0;
            var ax = corners[j], ay = corners[j + 1];
            var ex = corners[nx] - ax, ey = corners[nx + 1] - ay;
            var den = ux * ey - uy * ex; // cross(u, e)
            if (den === 0) continue;
            var t = (ax * ey - ay * ex) / den; // cross(a, e) / cross(u, e)
            var s = (ax * uy - ay * ux) / den; // cross(a, u) / cross(u, e)
            if (t > 0.0001 && s >= -0.001 && s <= 1.001 && t < best) best = t;
        }
    }
    if (!isFinite(best)) return 1;
    var std = 0.72 * (d.parcelHexW || 500);
    var f = best * 0.95 / std;
    return f < 0.05 ? 0.05 : (f > 1 ? 1 : f);
}
// Mob/faction zone colours (Matthew's zone map, v1.240 data): used for
// the county panel's Zone line and the Zone highlight layer. The panel
// sits on a near-black background, so Cinderbones' dark red is
// brightened to a legible red of the same family; the other two are
// the map's own light blue / purple.
var KM_FACTION_COLORS = {
    'Graveborn': '#7ec8f7',
    'Cinderbones': '#e5484d',
    "Ga'shari": '#b388ff',
};
// Faction icons: MATTHEW's own supplied art. Cinderbones and
// Graveborn carry his hoard resource icons (uploaded 2026-12-04,
// purple backgrounds removed, first wired in v1.263) — the Orc
// Hoard mask and the Undead Hoard skull. Ga'shari carries the
// CREST from the banner image he supplied on the 2026-12-04 call
// (desert background trimmed from the corners, crest untouched):
// his correction of 2026-12-04 15:28 — the Dragon Hoard egg that
// v1.280 placed here belongs to the Dragon Hoard ORE only
// (KM_ORE_ICON_URLS below) and is NOT the Ga'shari faction icon.
// Shown inline before the faction name wherever the map UI prints
// one (county panel Zone line, Enemy Zones gear labels, the
// on-map Enemy Zones legend). The v1.273 wiring pointed these at
// the GENERATED ore icons (Orcore/Undeadore/Dragonore.webp);
// Matthew's order of 2026-12-04 14:51 put his supplied icons back
// in every hoard resource-icon spot, faction spots included
// (v1.280).
var KM_FACTION_BANNERS = {
    'Cinderbones': 'assets/Icons/horde-orc.png?v=2',
    'Graveborn': 'assets/Icons/horde-undead.png?v=2',
    "Ga'shari": 'assets/Icons/horde-gashari.png?v=2',
};
function kmMapFactionBannerHtml(faction) {
    var url = KM_FACTION_BANNERS[faction];
    return url ? '<img class="mapFactionBanner" src="' + url + '" alt="">' : '';
}
// localStorage key for one faction's Zone-highlight toggle (v1.245):
// the faction name minus its punctuation (Ga'shari -> Gashari).
function kmMapZoneTypePrefKey(faction) {
    return 'KmMapZoneType_' + faction.replace(/[^A-Za-z]/g, '');
}
// Ore types for the Ores layer's per-ore gear toggles (v1.268,
// Matthew 2026-12-04): every BASE ore the app knows — the ten
// resource ores plus Mysterious, and the three hoards as their own
// entries. "Rich X" is not an entry of its own: it follows its base
// ore's toggle, exactly as it follows the base ore's icon, spoke
// variant and mine picture everywhere else (kmMapOreBaseName). The
// list is the known ore set, NOT per-map: an ore with no counties
// on the currently open map still gets its checkbox, so the gear
// looks the same on every continent.
var KM_ORE_TYPES = ['Ruby', 'Bronze', 'Salt', 'Emerald', 'Iron', 'Sulfur', 'Sapphire', 'Steel', 'Mercury', 'Gold', 'Mysterious', 'Dragon Hoard', 'Undead Hoard', 'Orc Hoard'];
// The Ores gear PANEL's rows (v1.283, Matthew): Gold and Mysterious
// are removed — "Those dont exist anymore" (no county carries Gold;
// the golden nugget icon was Bronze all along — and no county was
// ever confirmed Mysterious). The panel shows, and Deselect all
// clears, exactly this visible set: the nine regular ores plus the
// three hoards. KM_ORE_TYPES above still carries Gold/Mysterious
// for marker resolution, so a persisted toggle for either stays
// harmless and no ore data or marker logic changes.
var KM_ORE_PANEL_TYPES = KM_ORE_TYPES.filter(function (t) { return t !== 'Gold' && t !== 'Mysterious'; });
// localStorage key for one ore type's Ores-layer toggle: the ore
// name minus its spaces/punctuation (Dragon Hoard -> DragonHoard).
function kmMapOreTypePrefKey(ore) {
    return 'KmMapOreType_' + ore.replace(/[^A-Za-z]/g, '');
}
// Are this ore's markers shown by the Ores layer? Resolved on the
// BASE name, so a stored "Rich Steel" answers with Steel's toggle.
// An ore missing from the state table (none today) defaults ON.
function kmMapOreTypeOn(ore) {
    var t = kmMapState.oreTypes[kmMapOreBaseName(ore)];
    return t === undefined ? true : !!t;
}
// Levels band colouring (v1.246, Matthew): the band's numbers are
// coloured on a 1-50 scale — green at the low end, scaling smoothly
// through yellow and orange to red at 50 — and the colouring is PER
// NUMBER: each endpoint of the band gets the colour of its OWN value
// (in "31-50" the 31 renders in 31's orange-yellow and the 50 in
// full red), with the dash between them left plain. The label stays
// plain too; only the value's digits are coloured (the same
// treatment the Zone value gets). Hue runs 120 (green) -> 0 (red)
// as the value runs 1 -> 50.
function kmMapLevelColor(n) {
    var t = Math.max(0, Math.min(1, (n - 1) / 49));
    return 'hsl(' + Math.round(120 * (1 - t)) + ',85%,55%)';
}
function kmMapBandHtml(band) {
    var m = String(band).match(/(\d+)\s*[-–]\s*(\d+)/);
    if (!m) return band;
    return '<span style="color:' + kmMapLevelColor(+m[1]) + '; font-weight:600">' + m[1] + '</span>-'
        + '<span style="color:' + kmMapLevelColor(+m[2]) + '; font-weight:600">' + m[2] + '</span>';
}
function kmMapCountyFaction(mapId, countyName) {
    var store = (typeof KmCountyNotes !== 'undefined' && KmCountyNotes) ? KmCountyNotes[mapId] : null;
    var ex = store && store.counties[countyName];
    return (ex && ex.faction) || null;
}
function kmMapCountyBand(mapId, countyName) {
    var store = (typeof KmCountyNotes !== 'undefined' && KmCountyNotes) ? KmCountyNotes[mapId] : null;
    var ex = store && store.counties[countyName];
    return (ex && ex.band) || null;
}
// The level a band shades by: its UPPER end ("38-40" -> 40). A lone
// number shades by itself; an unparseable band shades by nothing.
function kmMapBandUpper(band) {
    if (!band) return null;
    var m = String(band).match(/(\d+)\s*[-–]\s*(\d+)/);
    if (m) return +m[2];
    var s = String(band).match(/(\d+)/);
    return s ? +s[1] : null;
}
function kmMapHexToHsl(hex) {
    var rgb = kmMapHexRgb(hex);
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        var dd = max - min;
        s = l > 0.5 ? dd / (2 - max - min) : dd / (max + min);
        if (max === r) h = (g - b) / dd + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / dd + 2;
        else h = (r - g) / dd + 4;
        h *= 60;
    }
    return [h, s, l];
}
function kmMapHslToRgb(h, s, l) {
    var r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
        var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        var p = 2 * l - q;
        var hk = h / 360;
        function conv(t) {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        }
        r = conv(hk + 1 / 3); g = conv(hk); b = conv(hk - 1 / 3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}
// Enemy Zones level shading (Matthew, 2026-12-04 voice call): within
// a faction the fill keeps the faction HUE, but higher-level zones
// are DARKER than lower-level ones — "all the cinderbone zones will
// be red still but the ones that have higher level mobs will be
// darker". The shade is driven by the band's upper end normalised
// over 1-50: the faction colour's HSL lightness is scaled from
// 1.25x at level 1 down to 0.55x at level 50 (clamped to 0.05-0.92
// so the lightest low-level fills stay saturated colour, never
// near-white), so the scale is monotonic — a 38-40 county is darker
// than a 25-30 of the same faction and a 31-50 is darkest. The 60%
// tint alpha is unchanged, as is the full-colour border (drawn by
// the caller). A county with NO band recorded keeps the plain base
// shade exactly as before this change.
var KM_ZONE_TINT_ALPHA = 0.60;
function kmMapZoneFillStyle(faction, band) {
    var col = faction && KM_FACTION_COLORS[faction];
    if (!col) return null;
    var upper = kmMapBandUpper(band);
    if (upper === null) return kmMapRgba(col, KM_ZONE_TINT_ALPHA);
    var t = Math.max(0, Math.min(1, (upper - 1) / 49));
    var hsl = kmMapHexToHsl(col);
    var l = Math.max(0.05, Math.min(0.92, hsl[2] * (1.25 - 0.70 * t)));
    var rgb = kmMapHslToRgb(hsl[0], hsl[1], l);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + KM_ZONE_TINT_ALPHA + ')';
}
function kmMapRgba(hex, alpha) {
    var rgb = kmMapHexRgb(hex);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha + ')';
}
// Icon URLs + VERIFIED icon loading (v1.267 — Matthew's phone
// report, 2026-12-04: on v1.262 he could see the new mine spokes
// but Ordowns' hub never drew the dragon head). Two failure layers
// combined: (1) the host's edge cache pinned the WebShield HTML
// splash it answered with on an early fetch of the brand-new
// Dragonmine / Dragonore ?v=1 tags (the v1.262 build itself saw
// Dragonore's first served fetch come back as a splash), and a
// pinned tag can serve that answer indefinitely on that node;
// (2) these loaders used a bare Image() whose onerror simply gave
// up, so one splash meant the icon never registered and the
// fallback (generic hub tile / disc-only marker) stuck for every
// session. Cure, by construction: the dragon files move to the
// FRESH, never-fetched ?v=2 tag (per-file override, the same
// pattern as KM_PT_ICON_TAG), and every mine / ore icon now loads
// through kmMapLoadIconImage, which FETCHES the bytes, refuses
// anything that is not a real image (a splash is HTTP 200
// text/html), and keeps retrying with backoff until the real
// image arrives — a poisoned first fetch can no longer latch a
// fallback.
var KM_ICON_TAG = { Dragonmine: 2, Dragonore: 2, Orcmine: 2, Undeadmin: 2 };
function kmMapIconUrl(file) {
    return 'assets/Icons/' + file + '.webp?v=' + (KM_ICON_TAG[file] || 1);
}
function kmMapLoadIconImage(url, onOk) {
    var delays = [700, 1800, 4000, 9000, 20000];
    var attempt = 0;
    function schedule() {
        if (attempt >= 30) return; // ~13 minutes of retries: beyond any splash window
        var d = attempt <= delays.length ? delays[attempt - 1] : 30000;
        setTimeout(tryOnce, d);
    }
    function tryOnce() {
        attempt++;
        fetch(url, { cache: 'no-store' }).then(function (resp) {
            var ct = resp.headers.get('content-type') || '';
            if (!resp.ok || ct.indexOf('image/') !== 0) throw new Error('not an image: ' + ct);
            return resp.blob();
        }).then(function (blob) {
            var img = new Image();
            img.onload = function () {
                if (img.naturalWidth > 0) onOk(img); else schedule();
            };
            img.onerror = schedule;
            img.src = URL.createObjectURL(blob);
        }).catch(schedule);
    }
    tryOnce();
}
// Ore icons (v1.243): the app's own resource icons (assets/Icons, the
// same files resourceToImage points at) — one per ore name used by the
// county-notes data. 'Gold' has no *ore.webp; its plain Gold.webp is
// the handmade map's gold-nugget icon.
var KM_ORE_ICON_FILES = {
    Ruby: 'Rubyore', Bronze: 'Bronzeore', Salt: 'Saltore', Emerald: 'Emeraldore',
    Iron: 'Ironore', Sulfur: 'Sulfurore', Sapphire: 'Sapphireore', Steel: 'Steelore',
    Mercury: 'Mercuryore', Mysterious: 'Mysteriousore', Gold: 'Gold',
};
// Hoard resource icons (v1.280, Matthew 2026-12-04 14:51): the three
// HOARD ores do NOT use the generated ore icons (Dragonore.webp —
// "the orange pumpkin" — Undeadore.webp, Orcore.webp). Their resource
// icon is the icon Matthew supplied (uploaded 2026-12-04, purple
// backgrounds removed, first wired in v1.263): the dragon-egg icon
// for Dragon Hoard, the skull for Undead Hoard, the red mask for Orc
// Hoard. These full URLs (transparent PNGs, not the webp-only
// KM_ORE_ICON_FILES shape) feed every spot a hoard resource icon is
// drawn: the map ore markers (both zoom regimes, via kmMapOreIcons
// below), the county panel Ore row, the parcel popup ore line and
// the Ores layer gear (all via kmMapOreIconUrl). The faction spots
// (KM_FACTION_BANNERS above) share the Cinderbones/Graveborn files,
// but Ga'shari's faction icon is its own crest, NOT this egg. The generated
// *ore.webp files stay in the repo unused; the MINE HUB pictures
// (Dragonmine/Undeadmin/Orcmine) are NOT affected.
var KM_ORE_ICON_URLS = {
    'Dragon Hoard': 'assets/Icons/horde-dragon.png?v=2',
    'Undead Hoard': 'assets/Icons/horde-undead.png?v=2',
    'Orc Hoard': 'assets/Icons/horde-orc.png?v=2',
};
var kmMapOreIcons = {}; // ore name -> {img, ready}
function kmMapLoadOreIcons() {
    Object.keys(KM_ORE_ICON_FILES).forEach(function (ore) {
        kmMapLoadIconImage(kmMapIconUrl(KM_ORE_ICON_FILES[ore]), function (img) {
            kmMapOreIcons[ore] = { img: img, ready: true };
            if (kmMapState.built) { kmMapState.scene = null; kmMapRender(); }
        });
    });
    Object.keys(KM_ORE_ICON_URLS).forEach(function (ore) {
        kmMapLoadIconImage(KM_ORE_ICON_URLS[ore], function (img) {
            kmMapOreIcons[ore] = { img: img, ready: true };
            if (kmMapState.built) { kmMapState.scene = null; kmMapRender(); }
        });
    });
}
kmMapLoadOreIcons();
// Mine pictures for the Mine hub tile (v1.256, Matthew 2026-12-04):
// the app's per-ore MINE pictures (assets/Icons/<Ore>mine.webp, the
// same asset family data.js's resourceToImage points at). A Mine hub
// parcel (pt 4) in a county whose zone data names an ore draws THAT
// ore's mine picture as its parcel image instead of the generic
// mine-hub tile — a Steel county's hub IS the steel mine. "Rich X"
// counties use the base ore's picture (resolved in
// kmMapPrepareDataset via kmMapOreBaseName). Ores with no mine
// picture (Mysterious) and counties with no ore data
// keep the generic tile; while a picture is still loading the
// generic tile shows too (the verified loader above keeps retrying
// until the real picture registers).
// Dragon Hoard joined the set in v1.262 with generated art Matthew
// approved (assets/Icons/Dragonmine.webp), so a Dragon Hoard
// county's hub draws the dragon mine. Orc Hoard joined the same
// way in v1.270 (approved art in assets/Icons/Orcmine.webp, drawn
// from Matthew's screenshot of the real Orc Hoard mine): an Orc
// Hoard county's hub draws the orc mine; it is not a "Rich " ore,
// so its markers ride the standard dark disc like Dragon Hoard's.
// The mine pictures load through the verified loader above — the
// orc files are brand new, so ?v=1 is their fresh, never-fetched
// tag (Dragonmine needed the ?v=2 override only because its ?v=1
// had already been fetched and pinned).
// Undead Hoard joined the set in v1.275 with generated art Matthew
// approved (assets/Icons/Undeadmin.webp, from his Undead Horde mine
// screenshot), so an Undead Hoard county's hub draws the undead
// fortress mine.
// (Since v1.280 the three hoards' RESOURCE icons — markers, panel
// rows, popup, gear — are Matthew's supplied horde-*.png, NOT the
// generated *ore.webp; see KM_ORE_ICON_URLS above. Only the hub
// pictures here still use the generated mine art.)
// Pre-rendered to 96px canvases exactly like the tile icons, and
// loaded under a version tag like every other map asset.
var KM_MINE_ICON_FILES = {
    Ruby: 'Rubymine', Bronze: 'Bronzemine', Salt: 'Saltmine', Emerald: 'Emeraldmine',
    Iron: 'Ironmine', Sulfur: 'Sulfurmine', Sapphire: 'Sapphiremine', Steel: 'Steelmine',
    Mercury: 'Mercurymine', Gold: 'Goldmine', 'Dragon Hoard': 'Dragonmine', 'Orc Hoard': 'Orcmine',
    'Undead Hoard': 'Undeadmin',
};
var kmMapMineIcons = {}; // base ore name -> {canvas, ready}
function kmMapLoadMineIcons() {
    Object.keys(KM_MINE_ICON_FILES).forEach(function (ore) {
        kmMapLoadIconImage(kmMapIconUrl(KM_MINE_ICON_FILES[ore]), function (img) {
            var c = document.createElement('canvas');
            c.width = 96; c.height = 96;
            c.getContext('2d').drawImage(img, 0, 0, 96, 96);
            kmMapMineIcons[ore] = { canvas: c, ready: true };
            if (kmMapState.built) { kmMapState.scene = null; kmMapRender(); }
        });
    });
}
kmMapLoadMineIcons();
// The mine-picture entry for a county's Mine hub parcels, or null
// when the generic tile applies (no ore, no picture for the ore, or
// the picture has not loaded yet).
function kmMapMineHubIcon(d, ci) {
    if (!d || !d.countyMineOre) return null;
    var ore = d.countyMineOre[ci];
    if (!ore) return null;
    var e = kmMapMineIcons[ore];
    return (e && e.ready) ? e : null;
}
// Mine SPOKE art per ore (v1.261, Matthew 2026-12-04): the pt 5
// (Ore) parcels no longer share one generic tile — each spoke draws
// the variant for ITS COUNTY's ore, from the set Matthew approved:
// a rocky V/fan wedge, blunted flat end at the TOP carrying a big
// timber doorway, a dirt track running from the door through the
// widening body. Crystal ores (Sapphire / Ruby / Emerald) carry
// crystals along the arms; the other ores carry a small pile of
// the ore itself beside the door; the Neutral variant is plain
// rock. Resolution mirrors the mine-hub rule (v1.256): the
// county's first known ore, base-named ("Rich Steel" -> "Steel"),
// resolved in kmMapPrepareDataset as d.countySpokeOre. Counties
// with no ore data — and ores with no variant (Dragon Hoard,
// Orc Hoard, Mysterious, Gold) — draw the NEUTRAL spoke. The canonical pt 5
// tile (minespoke.png) is the Sapphire variant and stays as the
// fallback while a variant is still loading or if one fails.
// Every spoke tile is ROTATED so its TOP (the door end) faces its
// mine hub — see d.spokeAngle in kmMapPrepareDataset.
var KM_SPOKE_ICON_FILES = {
    Neutral: 'minespoke-neutral', Ruby: 'minespoke-ruby', Bronze: 'minespoke-bronze',
    Salt: 'minespoke-salt', Emerald: 'minespoke-emerald', Iron: 'minespoke-iron',
    Sulfur: 'minespoke-sulfur', Sapphire: 'minespoke-sapphire', Steel: 'minespoke-steel',
    Mercury: 'minespoke-mercury',
};
var kmMapSpokeIcons = {}; // base ore name (or 'Neutral') -> {canvas, ready}
function kmMapLoadSpokeIcons() {
    Object.keys(KM_SPOKE_ICON_FILES).forEach(function (ore) {
        var img = new Image();
        img.onload = function () {
            var c = document.createElement('canvas');
            c.width = 96; c.height = 96;
            c.getContext('2d').drawImage(img, 0, 0, 96, 96);
            kmMapSpokeIcons[ore] = { canvas: c, ready: true };
            if (kmMapState.built) { kmMapState.scene = null; kmMapRender(); }
        };
        img.onerror = function () { /* canonical / neutral fallback stays */ };
        img.src = 'assets/MapTiles/' + KM_SPOKE_ICON_FILES[ore] + '.png?v=1';
    });
}
kmMapLoadSpokeIcons();
// The spoke tile entry for a county's pt 5 parcels: the county
// ore's variant, the Neutral variant for ore-less / variant-less
// counties, or null while neither has loaded (the caller then
// keeps the canonical tile).
function kmMapSpokeIcon(d, ci) {
    if (!d || !d.countySpokeOre) return null;
    var ore = d.countySpokeOre[ci];
    var e = ore ? kmMapSpokeIcons[ore] : kmMapSpokeIcons.Neutral;
    if (e && e.ready) return e;
    if (ore) { var n = kmMapSpokeIcons.Neutral; if (n && n.ready) return n; }
    return null;
}
// Ore icon regimes (v1.248, Matthew 2026-12-04: "I should be able
// to see ores at .006 zoom level and they should be the same size
// as the capitols red dots"; sized up in v1.251, Matthew
// 2026-12-04: "make the ores 30px, at .006 until .125 or whenever
// they switch to the big ones") — supersedes the v1.245 gate,
// which only drew icons in the parcel-detail range (40px/hex,
// scale ~= 0.104 on Continent 7): Matthew could not see any ores
// at the zooms he actually browses. Two regimes now:
//   DOT regime — from scale 0.006 (the renderer's scale, the unit
//   the v1.246 zoom readout shows) up to the crossover at scale
//   0.125, each county's ore is a screen-size marker: 30px on a
//   desktop-width viewport, scaling down in proportion to the
//   viewport's CSS width on narrower screens (v1.289, Matthew
//   2026-12-04: the fixed 30px was "a bit aggressive" on mobile —
//   a ~390px phone gets the 14px floor, about half). Screen size
//   means zooming in through this regime neither grows nor
//   multiplies the markers. (v1.248 shipped this regime at 10px —
//   the state-capital red dot's exact size — but at browsing
//   zooms that read too small, so Matthew set 30px in v1.251.)
//   CLUSTER regime — from scale 0.125 upward, the icons take the
//   v1.245/v1.246 cluster sizing: world span of the hub+spokes
//   box clamped into the capital-style screen band
//   (kmMapOreIconPx below), covering the mine at parcel detail.
// The gate is scale 0.006, or the dataset's fitted full-continent
// scale when that is LOWER (a map whose fitted view sits below
// 0.006 still shows its ores in that fitted view).
var KM_ORE_ICON_DOT_SCALE = 0.006;
var KM_ORE_ICON_DOT_PX = 30;
// Dot-regime size vs viewport width (v1.289): the full 30px is
// earned at KM_ORE_ICON_DOT_REF_W CSS px of viewport width and
// scales down linearly below it, floored at
// KM_ORE_ICON_DOT_MIN_PX so the marker stays readable/tappable
// on any phone. 768px wide -> 23px; 390px wide -> the 14px floor
// (~half the desktop size, as Matthew asked). An unknown width
// (0 / not passed) earns the full size, so desktop callers that
// don't pass a width are unchanged.
var KM_ORE_ICON_DOT_REF_W = 1024;
var KM_ORE_ICON_DOT_MIN_PX = 14;
function kmMapOreDotPx(viewW) {
    if (!viewW || viewW >= KM_ORE_ICON_DOT_REF_W) return KM_ORE_ICON_DOT_PX;
    return Math.max(KM_ORE_ICON_DOT_MIN_PX, Math.round(KM_ORE_ICON_DOT_PX * viewW / KM_ORE_ICON_DOT_REF_W));
}
var KM_ORE_ICON_CLUSTER_SCALE = 0.125;
function kmMapOreGateScale(fittedScale) {
    return (fittedScale && fittedScale < KM_ORE_ICON_DOT_SCALE) ? fittedScale : KM_ORE_ICON_DOT_SCALE;
}
function kmMapOreIconsVisible(scale, fittedScale) {
    return scale >= kmMapOreGateScale(fittedScale);
}
function kmMapOreIconSize(scale, parcelHexW, sizeWorld, fittedScale, viewW) {
    if (!kmMapOreIconsVisible(scale, fittedScale)) return 0;
    if (scale < KM_ORE_ICON_CLUSTER_SCALE) return kmMapOreDotPx(viewW);
    return kmMapOreIconPx(scale, sizeWorld);
}
// Ore icon SIZE in the CLUSTER regime (v1.246, Matthew 2026-12-04:
// "scaled appropriately sort of like the capitol red dots scale").
// How the capital markers actually scale (see the capitals pass in
// kmMapDrawScene): the red DOT is a fixed screen-size marker (5px
// radius at every zoom), and the glow stroke around the capital
// county is world-scaled (lineWidth = max(1, scale * 10)) — a
// screen FLOOR under a world-scaled size, i.e. a hybrid: the
// marker tracks the world through the working zoom range but can
// never shrink below a readable screen size. The cluster-regime
// ore icons mirror that hybrid: the pure world size (cluster span
// x scale, v1.245) is clamped into a screen band — never below
// 34px (the readable-marker floor) and never above 170px (so at
// very high zoom the icon sits ON the mine cluster instead of
// swamping it). Through the parcel-detail range most clusters sit
// inside the band and scale with the map exactly as before.
var KM_ORE_ICON_MIN_PX = 34;
var KM_ORE_ICON_MAX_PX = 170;
function kmMapOreIconPx(scale, sizeWorld) {
    return Math.max(KM_ORE_ICON_MIN_PX, Math.min(KM_ORE_ICON_MAX_PX, sizeWorld * scale));
}
// The fitted full-continent scale of a dataset on a w x h canvas —
// the same computation kmMapFitView applies (kept in one place so
// the ore gate and the fit can never drift apart).
function kmMapFittedScale(d, w, h) {
    if (!d || !d.bounds || !w || !h) return 0;
    return Math.min(w / (d.bounds[2] - d.bounds[0]), h / (d.bounds[3] - d.bounds[1])) * 0.98;
}
// Ore base name (v1.252): a "Rich X" ore stored in the data
// (Rich Steel / Rich Sapphire / Rich Mercury, Matthew 2026-12-04)
// uses the BASE ore's icon in the panel and popup; the printed
// name keeps the full "Rich X" form. An ore with no entry in
// KM_ORE_ICON_FILES at all resolves to null and renders
// name-only (Dragon Hoard had no icon until v1.262, when
// Matthew approved the generated Dragonore / Dragonmine art).
function kmMapOreBaseName(ore) {
    return (typeof ore === 'string' && ore.indexOf('Rich ') === 0) ? ore.slice(5) : ore;
}
function kmMapOreIconUrl(ore) {
    var base = kmMapOreBaseName(ore);
    if (KM_ORE_ICON_URLS[base]) return KM_ORE_ICON_URLS[base];
    var f = KM_ORE_ICON_FILES[base];
    return f ? kmMapIconUrl(f) : null;
}
// A county's known ores from the same notes data the Ores layer uses
// (handmade notes on 3/6, zone data on 7) — [] when unknown.
function kmMapCountyOres(mapId, countyName) {
    var store = (typeof KmCountyNotes !== 'undefined' && KmCountyNotes) ? KmCountyNotes[mapId] : null;
    var ex = store && store.counties[countyName];
    return (ex && ex.ores && ex.ores.length) ? ex.ores : [];
}
// Rich Sulfur (v1.249, Matthew 2026-12-04): in Cinderbones territory
// a Sulfur deposit is a RICH sulfur deposit — the county panel and
// the parcel popup name it "Rich Sulfur". A display-name rule only:
// the stored data keeps the plain ore name, the icon is the same
// Sulfur icon, and Sulfur in any other faction's territory (and on
// the handmade maps, which carry no factions) stays plain "Sulfur".
function kmMapOreDisplayName(faction, ore) {
    return (faction === 'Cinderbones' && ore === 'Sulfur') ? 'Rich Sulfur' : ore;
}
// Rich ores (v1.251, Matthew 2026-12-04): a county whose ore's
// DISPLAY name starts with "Rich " (Rich Sulfur today; the zone
// data may also carry Rich Steel / Rich Sapphire names directly)
// gets a GOLD marker backdrop on the map instead of the usual
// dark disc — in both marker regimes. Coded against the name
// prefix so it works however the name got there: stored in the
// data with the prefix, or produced by the display-name rule
// above.
var KM_ORE_RICH_BACKDROP = 'rgba(212,175,55,0.9)';
function kmMapOreIsRich(faction, ore) {
    if (!ore) return false;
    if (ore.indexOf('Rich ') === 0) return true;
    return kmMapOreDisplayName(faction, ore).indexOf('Rich ') === 0;
}
// "icon + name" HTML for an ore list — the same rendering in the Ores
// layer, the parcel popup and the county panel (Matthew, 2026-12-04).
// The icon is keyed on the base ore name; the printed name passes
// through kmMapOreDisplayName for the county's faction.
function kmMapOreRowHtml(ores, faction) {
    return ores.map(function (o) {
        var url = kmMapOreIconUrl(o);
        return (url ? '<img class="mapOreIcon" src="' + url + '" alt="">' : '') + kmMapOreDisplayName(faction, o);
    }).join(', ');
}
var kmMapTileIcons = {}; // pt -> {canvas, ready}
// Named assets beyond the canonical per-type icons: the per-biome
// ground tiles (v1.240) and the biome variants of the types that have
// them. Snow counties draw the snow variants; lava counties keep the
// canonical volcano variants (rubble/obstructed were identified in
// volcanic Ordowns); grass/desert/rock counties draw the grass
// variants of rubble/obstructed; farm/woodland have no desert/rock
// variant, so their grass art serves there.
var KM_PT_ICON_VARIANTS = {
    1: { snow: 'farm-snow' },
    14: { snow: 'woodland-snow' },
    3: { grass: 'rubble-grass', snow: 'rubble-snow', desert: 'rubble-grass', rock: 'rubble-grass' },
    17: { grass: 'obstructed-grass', snow: 'obstructed-snow', desert: 'obstructed-grass', rock: 'obstructed-grass' },
};
var KM_NAMED_ICONS = [
    'ground-grass', 'ground-lava', 'ground-snow', 'ground-desert', 'ground-rock',
    'farm-snow', 'woodland-snow', 'rubble-grass', 'rubble-snow',
    'obstructed-grass', 'obstructed-snow',
    // County-border dead-band art (v1.290, re-pointed v1.291,
    // Matthew 2026-12-04): the mountain ridge and wall segment drawn
    // along the no-parcel bands between counties, and the wall
    // run-end tower (a crop of the wall segment's own centre tower,
    // v1.291) — see the dead-band pass in kmMapPrepareDataset. Not
    // per-type tiles — they live here with the other named assets.
    'mountain-ridge', 'wall-segment', 'wall-tower',
];
var kmMapNamedIcons = {}; // asset name -> {canvas, ready}
function kmMapGroundIcon(biome) {
    return kmMapNamedIcons['ground-' + biome] || kmMapTileIcons[9];
}
function kmMapSpecialIcon(pt, biome) {
    var variants = KM_PT_ICON_VARIANTS[pt];
    if (variants && variants[biome] && kmMapNamedIcons[variants[biome]]) {
        return kmMapNamedIcons[variants[biome]];
    }
    return kmMapTileIcons[pt];
}
// Per-type tag overrides for the canonical tiles: a type whose
// bytes changed moves to a fresh tag while the rest stay put
// (pt5's minespoke became the Sapphire spoke art in v1.261; the
// blocking types' canonical tiles became the v2 object art in
// v1.275). Same rule for the named biome variants below.
var KM_PT_ICON_TAG = { 2: 5, 5: 5, 3: 5, 7: 5, 12: 5, 13: 5, 15: 5, 16: 5, 17: 5 };
var KM_NAMED_ICON_TAG = { 'rubble-grass': 3, 'rubble-snow': 3, 'obstructed-grass': 3, 'obstructed-snow': 3, 'mountain-ridge': 1, 'wall-segment': 1, 'wall-tower': 1 };
function kmMapLoadTileIcons() {
    var prerender = function (store, key, src) {
        var img = new Image();
        img.onload = function () {
            var c = document.createElement('canvas');
            c.width = 96; c.height = 96;
            var cx2 = c.getContext('2d');
            cx2.drawImage(img, 0, 0, 96, 96);
            // Subject bounding box (fractions of the canvas, alpha
            // above a faint-fringe threshold): the fort fit below
            // scales a fort's draw so this box — the actual picture,
            // not the transparent canvas around it — sits inside
            // the parcel (v1.276).
            var bb = null;
            try {
                var px = cx2.getImageData(0, 0, 96, 96).data;
                var bx0 = 96, by0 = 96, bx1 = -1, by1 = -1;
                for (var by = 0; by < 96; by++) for (var bx = 0; bx < 96; bx++) {
                    if (px[(by * 96 + bx) * 4 + 3] > 16) {
                        if (bx < bx0) bx0 = bx; if (bx > bx1) bx1 = bx;
                        if (by < by0) by0 = by; if (by > by1) by1 = by;
                    }
                }
                if (bx1 >= 0) bb = [bx0 / 96, by0 / 96, (bx1 + 1) / 96, (by1 + 1) / 96];
            } catch (e) { /* bbox stays null — fit falls back to 1 */ }
            store[key] = { canvas: c, ready: true, bbox: bb };
            if (kmMapState.built) { kmMapState.scene = null; kmMapRender(); }
        };
        img.onerror = function () { /* flat colour fallback stays */ };
        img.src = src;
    };
    Object.keys(KM_PT_ICONS).forEach(function (pt) {
        prerender(kmMapTileIcons, pt, 'assets/MapTiles/' + KM_PT_ICONS[pt] + '.png?v=' + (KM_PT_ICON_TAG[pt] || 4));
    });
    KM_NAMED_ICONS.forEach(function (name) {
        prerender(kmMapNamedIcons, name, 'assets/MapTiles/' + name + '.png?v=' + (KM_NAMED_ICON_TAG[name] || 2));
    });
}
kmMapLoadTileIcons();
var KM_COUNTY_PALETTE = [
    [168, 190, 139], [190, 177, 126], [145, 170, 151], [198, 164, 105],
    [174, 148, 105], [129, 159, 120], [210, 190, 140], [159, 181, 166],
    [183, 150, 124], [202, 177, 106], [170, 183, 113], [188, 196, 150],
];

function kmMapStoredPref(key, fallback) {
    try {
        var v = localStorage.getItem(key);
        return v === null ? fallback : v;
    } catch (e) { return fallback; }
}
function kmMapStorePref(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
}
function kmMapNumPref(key, dflt) {
    var v = parseFloat(kmMapStoredPref(key, ''));
    return isNaN(v) ? dflt : v;
}
// Parcel types that get the SPECIAL (glowing) outline in the Parcel
// outlines layer instead of the normal outline: the capital / city-slot
// parcels (Capital + its padding ring) and the ore tiles (Mine hub +
// Mine spokes). Each type can be switched in the outlines gear; the
// defaults live here, the live choices in kmMapState.specialOutlines.
var KM_SPECIAL_OUTLINE_TYPES = [0, 18, 4, 5];
function kmMapBoolPref(key, dflt) {
    var v = kmMapStoredPref(key, '');
    return v === '' ? dflt : v === '1';
}
function kmMapHashString(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
}
function kmMapHexRgb(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// Polygon centroid (shoelace) of a flat [x0,y0,x1,y1,...] ring.
function kmMapPolyCentroid(flat) {
    var a = 0, cx = 0, cy = 0;
    for (var i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
        var cross = flat[j] * flat[i + 1] - flat[i] * flat[j + 1];
        a += cross;
        cx += (flat[j] + flat[i]) * cross;
        cy += (flat[j + 1] + flat[i + 1]) * cross;
    }
    if (!a) return [flat[0], flat[1]];
    return [cx / (3 * a), cy / (3 * a)];
}

// One-time settings migrations. Each step flips ONLY the toggles its
// release named, once; every other persisted toggle, gear setting,
// colour choice and map choice is preserved untouched. Runs before the
// state below reads any layer pref. A user who later turns a migrated
// toggle back on stores '1' again under the new settings version, and
// the migration never runs twice.
//   v2 (v1.243): parcel outlines default OFF (Matthew, 2026-12-04).
//   v3 (v1.254): Enemy Zones, parcel outlines, zoom level and legend
//   all default OFF (Matthew, 2026-12-04) — existing profiles get
//   exactly those four switched off, nothing else.
//   v4 (v1.266, restored v1.271 after the v1.267 build's older
//   mapController copy dropped it): Enemy Zones per-faction
//   toggles all ON with the
//   layer itself OFF (Matthew, 2026-12-04) — a profile that picked
//   up persisted '0' faction values while the gear was being tested
//   lands back on the stated defaults: layer off, all three enemy
//   types checked. Only those four keys are written.
(function kmMapMigrateSettings() {
    var ver = parseInt(kmMapStoredPref('KmMapSettingsVersion', '1'), 10) || 1;
    if (ver < 2) {
        kmMapStorePref('KmMapLayer_parcelOutlines', '0');
        ver = 2;
    }
    if (ver < 3) {
        kmMapStorePref('KmMapLayer_zoneHighlight', '0');
        kmMapStorePref('KmMapLayer_parcelOutlines', '0');
        kmMapStorePref('KmMapLayer_zoomLevel', '0');
        kmMapStorePref('KmMapLayer_legend', '0');
        ver = 3;
    }
    if (ver < 4) {
        kmMapStorePref('KmMapLayer_zoneHighlight', '0');
        kmMapStorePref(kmMapZoneTypePrefKey('Cinderbones'), '1');
        kmMapStorePref(kmMapZoneTypePrefKey('Graveborn'), '1');
        kmMapStorePref(kmMapZoneTypePrefKey("Ga'shari"), '1');
        ver = 4;
    }
    if (ver !== (parseInt(kmMapStoredPref('KmMapSettingsVersion', '1'), 10) || 1)) {
        kmMapStorePref('KmMapSettingsVersion', String(ver));
    }
})();

var kmMapState = {
    built: false,
    currentId: kmMapStoredPref('KmMapCurrentId', 'continent7'),
    datasets: {},        // id -> dataset object (counties resolved)
    loading: {},
    selected: -1,        // county index highlighted while its info panel is open
    selectedParcel: -1,  // parcel index highlighted (neon blue) alongside it
    // Layers on by default (Matthew, 2026-12-03: "by default I want
    // all the settings on") — with later exceptions (Matthew,
    // 2026-12-04; existing profiles are moved by the one-time
    // migrations above): Parcel outlines, the Enemy Zones highlight,
    // the Zoom level readout and the Legend all default OFF. Ores is
    // its own first-class layer, default ON. The cached-scene renderer
    // carries the cost either way: gestures blit the cached scene,
    // only settles re-render vectors.
    layers: {
        fills: kmMapBoolPref('KmMapLayer_fills', true),
        borders: kmMapBoolPref('KmMapLayer_borders', true),
        names: kmMapBoolPref('KmMapLayer_names', true),
        capitals: kmMapBoolPref('KmMapLayer_capitals', true),
        parcels: kmMapBoolPref('KmMapLayer_parcels', true),
        ores: kmMapBoolPref('KmMapLayer_ores', true),
        zoneHighlight: kmMapBoolPref('KmMapLayer_zoneHighlight', false),
        zoomLevel: kmMapBoolPref('KmMapLayer_zoomLevel', false),
        parcelOutlines: kmMapBoolPref('KmMapLayer_parcelOutlines', false),
        legend: kmMapBoolPref('KmMapLayer_legend', false),
    },
    specialOutlines: {
        0: kmMapBoolPref('KmMapSpecialOutlineType_0', true),
        18: kmMapBoolPref('KmMapSpecialOutlineType_18', true),
        4: kmMapBoolPref('KmMapSpecialOutlineType_4', true),
        5: kmMapBoolPref('KmMapSpecialOutlineType_5', true),
    },
    // Parcel outlines gear: "Show non-special" (v1.288, Matthew,
    // 2026-12-04). Default ON: every parcel gets its outline line as
    // always. OFF: outline lines draw ONLY for the special types
    // enabled above — non-special parcels (and special types switched
    // off in the gear) get NO outline line. Fills and parcel art are
    // unaffected; this gates outline strokes only.
    showNonSpecial: kmMapBoolPref('KmMapShowNonSpecial', true),
    // Zone highlight per-faction toggles (v1.245, Matthew): inside the
    // Zone highlight layer's gear, each enemy type's tint can be
    // switched off independently (e.g. highlight on with only
    // Ga'shari showing). All three default ON; the layer itself still
    // defaults OFF. These gate ONLY the map tint — the county panel's
    // coloured Zone line is not the highlight layer and is unaffected.
    zoneTypes: {
        'Cinderbones': kmMapBoolPref(kmMapZoneTypePrefKey('Cinderbones'), true),
        'Graveborn': kmMapBoolPref(kmMapZoneTypePrefKey('Graveborn'), true),
        "Ga'shari": kmMapBoolPref(kmMapZoneTypePrefKey("Ga'shari"), true),
    },
    // Ores layer per-ore toggles (v1.268, Matthew): inside the Ores
    // layer's gear, each ore type's markers can be switched off
    // independently (e.g. Ores on with only Sapphire hidden). All
    // default ON; the Ores layer toggle above remains the master
    // switch exactly as before. These gate ONLY the Ores layer's
    // markers — mine-hub pictures, spokes, the county panel's Ore
    // row and the parcel popup are not the Ores layer and are
    // unaffected.
    oreTypes: (function () {
        var o = {};
        KM_ORE_TYPES.forEach(function (t) { o[t] = kmMapBoolPref(kmMapOreTypePrefKey(t), true); });
        return o;
    })(),
    borderColor: kmMapStoredPref('KmMapBorderColor', '#141414'),
    borderWidth: parseFloat(kmMapStoredPref('KmMapBorderWidth', '1')) || 1,
    outlineOpacity: parseFloat(kmMapStoredPref('KmMapOutlineOpacity', '0.5')) || 0.5,
    // Per-layer style settings (Layers-menu gears), all persisted.
    fillsOpacity: kmMapNumPref('KmMapSetFillsOpacity', 1),
    namesSize: kmMapNumPref('KmMapSetNamesSize', 12),
    namesGlow: kmMapNumPref('KmMapSetNamesGlow', 7),
    capitalsGlow: kmMapNumPref('KmMapSetCapitalsGlow', 16),
    parcelsOpacity: kmMapNumPref('KmMapSetParcelsOpacity', 1),
    legendSize: kmMapNumPref('KmMapSetLegendSize', 12),
    // Per-type special-outline colours (outlines gear, v1.233): each
    // special type has its OWN colour, defaulting to the red glow — or
    // to the old single shared colour if one was set before v1.233.
    specialOutlineColors: {
        // Default per type = that type's legend colour (Matthew,
        // 2026-12-04). Precedence: a saved per-type colour wins, then
        // the legacy shared colour (v1.233), then the legend default.
        0: kmMapStoredPref('KmMapSpecialOutlineColor_0', kmMapStoredPref('KmMapSpecialOutlineColor', KM_PT_LEGEND_COLORS[0])),
        18: kmMapStoredPref('KmMapSpecialOutlineColor_18', kmMapStoredPref('KmMapSpecialOutlineColor', KM_PT_LEGEND_COLORS[18])),
        4: kmMapStoredPref('KmMapSpecialOutlineColor_4', kmMapStoredPref('KmMapSpecialOutlineColor', KM_PT_LEGEND_COLORS[4])),
        5: kmMapStoredPref('KmMapSpecialOutlineColor_5', kmMapStoredPref('KmMapSpecialOutlineColor', KM_PT_LEGEND_COLORS[5])),
    },
    view: { cx: 0, cy: 0, scale: 0.02 },
    fitted: false,
    renderCount: 0,      // paints (blits) of the visible canvas
    scene: null,         // cached offscreen scene: {canvas, mapId, layerKey, cx, cy, scale, cssW, cssH, dpr}
    sceneCanvas: null,
    sceneRenderCount: 0, // full vector renders into the scene cache
    lastSceneMs: 0,
    settleTimer: null,
};

if (!KM_MAPS.some(function (m) { return m.id === kmMapState.currentId; })) kmMapState.currentId = 'continent7';

// ---------------------------------------------------------------------------
// Entry points (called from navigationLogic / sheet markup)
// ---------------------------------------------------------------------------
function initializeMapScreen() {
    $('#kmTopNav').hide();
    $('#mapTitle').hide();
    kmMapBuildChrome();
    kmMapRefreshZoneLegend();
    kmMapEnsureDataset(kmMapState.currentId, function (ok) {
        if (!ok) { kmMapShowLoading('Could not load the map data — close and open the map again to retry.'); return; }
        kmMapHideLoading();
        kmMapBuildLegend();
        kmMapFitView();
        kmMapResize();
        kmMapRender();
    });
    // The sheet becomes visible right after this call; size on the next frame too.
    requestAnimationFrame(function () { kmMapResize(); kmMapRender(); });
}

function closeMapScreen() {
    $('#kmTopNav').show();
    $('#mapTitle').show();
    window.location.href = "./#tools";
}

// ---------------------------------------------------------------------------
// Chrome: map switcher + layer toggles + legend
// ---------------------------------------------------------------------------
function kmMapBuildChrome() {
    if (kmMapState.built) return;
    kmMapState.built = true;
    document.getElementById('mapMenuBtn').onclick = function () { kmMapToggleMenu(); };
    // Map switcher (v1.245, Matthew): a single COMBO BOX where the
    // three continent buttons used to sit — same place in the menu
    // panel, same three choices with the same labels, the current
    // map as the selected value. Changing it goes through the same
    // kmMapSwitch path as the buttons did, so the persisted choice
    // (KmMapCurrentId) behaves exactly as before: the saved map
    // pre-selects here on open, and a change switches + persists.
    var sw = document.getElementById('mapSwitcher');
    sw.innerHTML = '';
    var sel = document.createElement('select');
    sel.id = 'mapSwitcherSelect';
    sel.className = 'mapSwitchSelect';
    sel.setAttribute('aria-label', 'Choose map');
    KM_MAPS.forEach(function (m) {
        var opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.label;
        sel.appendChild(opt);
    });
    sel.value = kmMapState.currentId;
    sel.onchange = function () { kmMapSwitch(sel.value); };
    sw.appendChild(sel);
    var bar = document.getElementById('mapLayerBar');
    bar.innerHTML = '';

    // Each layer row: checkbox + label + (for the layers that have
    // style settings) a settings GEAR. The gear expands that layer's
    // style inputs inline (kmMapBuildLayerSettings). The Zone
    // highlight gear holds its per-faction toggles (v1.245); the
    // Ores gear holds its per-ore toggles (v1.268).
    // Toggle states AND every style setting persist (localStorage).
    var GEAR_KEYS = { fills: 1, borders: 1, names: 1, capitals: 1, parcels: 1, parcelOutlines: 1, legend: 1, zoneHighlight: 1, ores: 1 };
    // NOTE (v1.246, Matthew): there is deliberately NO 'County fills'
    // row — he doesn't find the setting useful, so the control is
    // hidden from the panel. The fills layer itself is untouched:
    // kmMapState.layers.fills, its persisted pref and its opacity
    // gear setting all behave exactly as before (fills render as
    // they currently do); only the panel row is gone.
    [['borders', 'County border'], ['names', 'County names'],
     ['capitals', 'State capitals'], ['parcels', 'Parcels'], ['ores', 'Ores'], ['zoneHighlight', 'Enemy Zones'],
     ['parcelOutlines', 'Parcel outlines'], ['legend', 'Legend'], ['zoomLevel', 'Zoom level']
    ].forEach(function (pair) {
        var key = pair[0], label = pair[1];
        var row = document.createElement('div');
        row.className = 'mapLayerRow';
        var lab = document.createElement('label');
        lab.className = 'mapLayerToggle';
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = kmMapState.layers[key];
        cb.setAttribute('data-layer', key);
        cb.onchange = function () {
            kmMapState.layers[key] = cb.checked;
            kmMapStorePref('KmMapLayer_' + key, cb.checked ? '1' : '0');
            if (key === 'zoneHighlight') kmMapRefreshZoneLegend();
            if (key === 'legend') { kmMapApplyLegendVisibility(); return; }
            if (key === 'zoomLevel') { kmMapApplyZoomReadout(); return; }
            kmMapState.scene = null; // layer set changed: scene cache is stale
            kmMapRender();
        };
        lab.appendChild(cb);
        lab.appendChild(document.createTextNode(' ' + label));
        row.appendChild(lab);
        if (GEAR_KEYS[key]) {
            var gear = document.createElement('button');
            gear.type = 'button';
            gear.className = 'mapGearBtn';
            gear.textContent = '⚙';
            gear.setAttribute('data-gear', key);
            gear.setAttribute('aria-label', label + ' settings');
            var settings = document.createElement('div');
            settings.className = 'mapLayerSettings';
            settings.style.display = 'none';
            settings.setAttribute('data-settings', key);
            gear.onclick = function () {
                settings.style.display = (settings.style.display === 'none') ? 'flex' : 'none';
            };
            row.appendChild(gear);
            row.appendChild(settings);
            kmMapBuildLayerSettings(key, settings);
        }
        bar.appendChild(row);
    });
    kmMapApplyZoomReadout();
    kmMapWireCanvas();
}

// ---------------------------------------------------------------------------
// Zoom level readout (v1.246, Matthew): a small on-map label showing
// the CURRENT zoom in the renderer's own units — the view scale (the
// number every zoom gate in this file is keyed to) plus the on-screen
// hex width in px — so feedback can quote an exact level ("ores at
// hex 40px") instead of "zoomed in a bit". Behind its own Layers
// toggle (default OFF, persisted); the text refreshes on every paint,
// so it stays live through pinch / wheel / drag zoom.
// ---------------------------------------------------------------------------
function kmMapApplyZoomReadout() {
    var el = document.getElementById('mapZoomReadout');
    if (!el) return;
    el.style.display = kmMapState.layers.zoomLevel ? 'block' : 'none';
    kmMapUpdateZoomReadout();
}
var kmMapZoomText = '';
function kmMapUpdateZoomReadout() {
    if (!kmMapState.layers.zoomLevel) return;
    var el = document.getElementById('mapZoomReadout');
    if (!el) return;
    var d = kmMapState.datasets[kmMapState.currentId];
    var hexPx = (d && d.parcelHexW ? d.parcelHexW : 500) * kmMapState.view.scale;
    var txt = 'Zoom ' + kmMapState.view.scale.toFixed(3) + ' · hex ' + Math.round(hexPx) + 'px';
    if (txt !== kmMapZoomText) { kmMapZoomText = txt; el.textContent = txt; }
}

// Per-layer gear settings: builds the style inputs for one layer's
// gear panel. Every control changes the render (or the legend), and
// every value persists to localStorage as it changes.
function kmMapBuildLayerSettings(key, box) {
    var S = kmMapState;
    function scene() { kmMapState.scene = null; kmMapRender(); }
    function rangeRow(label, id, min, max, step, value) {
        var wrap = document.createElement('label');
        wrap.className = 'mapBorderControl';
        var name = document.createElement('span');
        name.textContent = label;
        var inp = document.createElement('input');
        inp.type = 'range'; inp.id = id; inp.min = min; inp.max = max; inp.step = step; inp.value = value;
        var val = document.createElement('span');
        val.className = 'mapBorderValue'; val.id = id + 'Value';
        wrap.appendChild(name); wrap.appendChild(inp); wrap.appendChild(val);
        box.appendChild(wrap);
        return { inp: inp, val: val };
    }
    function bindRange(r, fmt, apply) {
        var show = function () { r.val.textContent = fmt(parseFloat(r.inp.value)); };
        r.inp.oninput = function () { apply(parseFloat(r.inp.value)); show(); };
        show();
    }
    function colorRow(label, id, value, apply) {
        var wrap = document.createElement('label');
        wrap.className = 'mapBorderControl';
        var name = document.createElement('span');
        name.textContent = label;
        var inp = document.createElement('input');
        inp.type = 'color'; inp.id = id; inp.value = value;
        inp.oninput = function () { apply(inp.value); };
        wrap.appendChild(name); wrap.appendChild(inp);
        box.appendChild(wrap);
    }
    var pct = function (v) { return Math.round(v * 100) + '%'; };
    if (key === 'fills') {
        var r = rangeRow('Opacity', 'mapFillsOpacity', 0.1, 1, 0.05, S.fillsOpacity);
        bindRange(r, pct, function (v) { S.fillsOpacity = v; kmMapStorePref('KmMapSetFillsOpacity', String(v)); scene(); });
    } else if (key === 'borders') {
        colorRow('Colour', 'mapBorderColor', S.borderColor, function (v) { S.borderColor = v; kmMapStorePref('KmMapBorderColor', v); scene(); });
        var rb = rangeRow('Thickness', 'mapBorderWidth', 0.5, 3, 0.25, S.borderWidth);
        bindRange(rb, function (v) { return v.toFixed(2).replace(/0$/, '') + '×'; }, function (v) { S.borderWidth = v; kmMapStorePref('KmMapBorderWidth', String(v)); scene(); });
    } else if (key === 'names') {
        var rn = rangeRow('Text size', 'mapNamesSize', 9, 20, 1, S.namesSize);
        bindRange(rn, function (v) { return v + 'px'; }, function (v) { S.namesSize = v; kmMapStorePref('KmMapSetNamesSize', String(v)); scene(); });
        var rg = rangeRow('Glow', 'mapNamesGlow', 0, 16, 1, S.namesGlow);
        bindRange(rg, function (v) { return String(v); }, function (v) { S.namesGlow = v; kmMapStorePref('KmMapSetNamesGlow', String(v)); scene(); });
    } else if (key === 'capitals') {
        var rc = rangeRow('Glow', 'mapCapitalsGlow', 0, 32, 2, S.capitalsGlow);
        bindRange(rc, function (v) { return String(v); }, function (v) { S.capitalsGlow = v; kmMapStorePref('KmMapSetCapitalsGlow', String(v)); scene(); });
    } else if (key === 'parcels') {
        var rp = rangeRow('Opacity', 'mapParcelsOpacity', 0.1, 1, 0.05, S.parcelsOpacity);
        bindRange(rp, pct, function (v) { S.parcelsOpacity = v; kmMapStorePref('KmMapSetParcelsOpacity', String(v)); scene(); });
    } else if (key === 'parcelOutlines') {
        var ro = rangeRow('Opacity', 'mapOutlineOpacity', 0.1, 1, 0.05, S.outlineOpacity);
        bindRange(ro, pct, function (v) { S.outlineOpacity = v; kmMapStorePref('KmMapOutlineOpacity', String(v)); scene(); });
        var nsRow = document.createElement('div');
        nsRow.className = 'mapSpecialRow';
        var nsLab = document.createElement('label');
        nsLab.className = 'mapLayerToggle';
        var nsCbx = document.createElement('input');
        nsCbx.type = 'checkbox';
        nsCbx.id = 'mapShowNonSpecial';
        nsCbx.checked = !!S.showNonSpecial;
        nsCbx.setAttribute('data-show-nonspecial', '1');
        nsCbx.onchange = function () {
            S.showNonSpecial = nsCbx.checked;
            kmMapStorePref('KmMapShowNonSpecial', nsCbx.checked ? '1' : '0');
            scene();
        };
        nsLab.appendChild(nsCbx);
        nsLab.appendChild(document.createTextNode(' Show non-special'));
        nsRow.appendChild(nsLab);
        box.appendChild(nsRow);
        var title = document.createElement('div');
        title.className = 'mapBorderTitle';
        title.textContent = 'Special outlines (glowing)';
        box.appendChild(title);
        KM_SPECIAL_OUTLINE_TYPES.forEach(function (pt) {
            var row = document.createElement('div');
            row.className = 'mapSpecialRow';
            var lab = document.createElement('label');
            lab.className = 'mapLayerToggle';
            var cbx = document.createElement('input');
            cbx.type = 'checkbox';
            cbx.checked = !!S.specialOutlines[pt];
            cbx.setAttribute('data-special-pt', pt);
            cbx.onchange = function () {
                S.specialOutlines[pt] = cbx.checked;
                kmMapStorePref('KmMapSpecialOutlineType_' + pt, cbx.checked ? '1' : '0');
                scene();
            };
            lab.appendChild(cbx);
            lab.appendChild(document.createTextNode(' ' + kmMapPtName(pt)));
            var col = document.createElement('input');
            col.type = 'color';
            col.id = 'mapSpecialOutlineColor_' + pt;
            col.className = 'mapSpecialColor';
            col.value = S.specialOutlineColors[pt];
            col.setAttribute('data-special-color-pt', pt);
            col.oninput = function () {
                S.specialOutlineColors[pt] = col.value;
                kmMapStorePref('KmMapSpecialOutlineColor_' + pt, col.value);
                scene();
            };
            row.appendChild(lab);
            row.appendChild(col);
            box.appendChild(row);
        });
    } else if (key === 'zoneHighlight') {
        // Per-faction toggles (v1.245, Matthew): one checkbox per
        // enemy type, in the faction's own colour; each persists like
        // the other gear settings. Turning a type off removes only
        // that faction's tint from the map.
        Object.keys(KM_FACTION_COLORS).forEach(function (f) {
            var row = document.createElement('div');
            row.className = 'mapSpecialRow';
            var lab = document.createElement('label');
            lab.className = 'mapLayerToggle';
            var cbx = document.createElement('input');
            cbx.type = 'checkbox';
            cbx.checked = !!S.zoneTypes[f];
            cbx.setAttribute('data-zone-type', f);
            cbx.onchange = function () {
                S.zoneTypes[f] = cbx.checked;
                kmMapStorePref(kmMapZoneTypePrefKey(f), cbx.checked ? '1' : '0');
                scene();
                kmMapRefreshZoneLegend();
            };
            lab.appendChild(cbx);
            // Faction horde icon inline before the label (v1.263,
            // Matthew) — all three factions carry their horde icon.
            var bannerUrl = KM_FACTION_BANNERS[f];
            if (bannerUrl) {
                var bimg = document.createElement('img');
                bimg.className = 'mapFactionBanner';
                bimg.src = bannerUrl;
                bimg.alt = '';
                lab.appendChild(bimg);
            }
            var nm = document.createElement('span');
            nm.textContent = ' ' + f;
            nm.style.color = KM_FACTION_COLORS[f];
            nm.style.fontWeight = '600';
            lab.appendChild(nm);
            row.appendChild(lab);
            box.appendChild(row);
        });
    } else if (key === 'ores') {
        // Per-ore toggles (v1.268, Matthew): one checkbox per ore
        // type, with the ore's own icon before its name — the same
        // presentation as the Enemy Zones gear's faction rows. Each
        // persists like the other gear settings. Turning a type off
        // removes only that ore's markers from the Ores layer (both
        // zoom regimes draw from the same filtered list); "Rich X"
        // follows its base ore. An ore whose icon is not wired yet
        // (none once the hoard icons land) stays text-only, like
        // Ga'shari's banner in the zone gear.
        KM_ORE_PANEL_TYPES.forEach(function (t) {
            var row = document.createElement('div');
            row.className = 'mapSpecialRow';
            var lab = document.createElement('label');
            lab.className = 'mapLayerToggle';
            var cbx = document.createElement('input');
            cbx.type = 'checkbox';
            cbx.checked = !!S.oreTypes[t];
            cbx.setAttribute('data-ore-type', t);
            cbx.onchange = function () {
                S.oreTypes[t] = cbx.checked;
                kmMapStorePref(kmMapOreTypePrefKey(t), cbx.checked ? '1' : '0');
                scene();
            };
            lab.appendChild(cbx);
            var url = kmMapOreIconUrl(t);
            if (url) {
                var oimg = document.createElement('img');
                oimg.className = 'mapOreIcon';
                oimg.src = url;
                oimg.alt = '';
                lab.appendChild(oimg);
            }
            lab.appendChild(document.createTextNode(' ' + t));
            row.appendChild(lab);
            box.appendChild(row);
        });
        // Deselect all (v1.282, Matthew): a button at the BOTTOM of
        // the Ores gear panel that unchecks every ore in one tap —
        // each type persists '0' exactly as if its own checkbox had
        // been unticked, the panel's checkboxes follow, and the map
        // redraws at once, so he can then tick just the one ore he
        // wants. Ores panel only (Enemy Zones has no such button).
        var dRow = document.createElement('div');
        dRow.className = 'mapSpecialRow';
        var dBtn = document.createElement('button');
        dBtn.type = 'button';
        dBtn.className = 'mapOreDeselectBtn';
        dBtn.textContent = 'Deselect all';
        dBtn.setAttribute('data-ore-deselect-all', '1');
        dBtn.onclick = function () {
            KM_ORE_PANEL_TYPES.forEach(function (t) {
                S.oreTypes[t] = false;
                kmMapStorePref(kmMapOreTypePrefKey(t), '0');
            });
            var boxes = box.querySelectorAll('input[data-ore-type]');
            for (var i = 0; i < boxes.length; i++) boxes[i].checked = false;
            scene();
        };
        dRow.appendChild(dBtn);
        box.appendChild(dRow);
    } else if (key === 'legend') {
        var rl = rangeRow('Text size', 'mapLegendSize', 10, 18, 1, S.legendSize);
        bindRange(rl, function (v) { return v + 'px'; }, function (v) { S.legendSize = v; kmMapStorePref('KmMapSetLegendSize', String(v)); kmMapApplyLegendVisibility(); });
    }
}

// The map fills the whole sheet; one floating button opens the menu panel
// (map switcher + layer toggles + legend) over the canvas.
function kmMapToggleMenu() {
    var p = document.getElementById('mapMenuPanel');
    p.style.display = (p.style.display === 'block') ? 'none' : 'block';
    if (p.style.display === 'block') kmMapPositionMenuPanel();
}
// On phone-width screens the menu (bottom right) must never cover the
// county info panel (bottom left): when the info panel is open, lift the
// menu above it and shrink its max-height to fit what remains.
function kmMapPositionMenuPanel() {
    var panel = document.getElementById('mapMenuPanel'); if (!panel) return;
    panel.style.bottom = ''; panel.style.maxHeight = '';
    if (window.innerWidth > 640) return;
    var info = document.getElementById('mapInfoPanel');
    if (!info || info.style.display === 'none') return;
    var ih = info.offsetHeight || 0;
    if (ih <= 0) return;
    panel.style.bottom = 'calc(' + (ih + 62) + 'px + env(safe-area-inset-bottom))';
    panel.style.maxHeight = 'calc(100% - ' + (ih + 74) + 'px)';
}
function kmMapHideMenu() {
    var p = document.getElementById('mapMenuPanel');
    if (p) p.style.display = 'none';
}

function kmMapSwitch(id) {
    kmMapStorePref('KmMapCurrentId', id);
    if (id === kmMapState.currentId && kmMapState.datasets[id]) return;
    kmMapState.currentId = id;
    var sel = document.getElementById('mapSwitcherSelect');
    if (sel) sel.value = id;
    kmMapHideInfo();
    kmMapShowLoading('Loading map data…');
    kmMapEnsureDataset(id, function (ok) {
        if (!ok) { kmMapShowLoading('Could not load the map data — close and open the map again to retry.'); return; }
        kmMapHideLoading();
        kmMapBuildLegend();
        kmMapFitView();
        kmMapResize();
        kmMapRender();
    });
}

// ---------------------------------------------------------------------------
// Dataset loading (splash-guarded)
// ---------------------------------------------------------------------------
function kmMapRegistryEntry(id) { return KM_MAPS.find(function (m) { return m.id === id; }); }

function kmMapLoadScript(entry, done) {
    if (window[entry.varName]) { done(true); return; }
    if (kmMapState.loading[entry.id]) { // another call is loading it; wait for the global
        var iv = setInterval(function () {
            if (window[entry.varName]) { clearInterval(iv); done(true); }
        }, 100);
        setTimeout(function () { clearInterval(iv); if (!window[entry.varName]) done(false); }, 30000);
        return;
    }
    kmMapState.loading[entry.id] = true;
    var s = document.createElement('script');
    s.src = entry.file;
    s.onload = function () {
        kmMapState.loading[entry.id] = false;
        // A fired load event is NOT proof the dataset arrived: the host's bot
        // check can answer with an HTML splash page instead of the script.
        var d = window[entry.varName];
        done(!!(d && d.parcels && d.parcels.meta));
    };
    s.onerror = function () { kmMapState.loading[entry.id] = false; done(false); };
    document.head.appendChild(s);
}

function kmMapEnsureDataset(id, done) {
    if (kmMapState.datasets[id]) { done(true); return; }
    var entry = kmMapRegistryEntry(id);
    kmMapLoadScript(entry, function (ok) {
        if (!ok) { done(false); return; }
        var d = window[entry.varName];
        var finish = function () {
            kmMapPrepareDataset(id, d);
            kmMapState.datasets[id] = d;
            done(true);
        };
        if (d.counties) { finish(); return; }
        // County layer comes from another map's dataset (shared landmass).
        var srcEntry = kmMapRegistryEntry(d.countiesFrom || entry.countiesFrom);
        kmMapLoadScript(srcEntry, function (ok2) {
            if (!ok2) { done(false); return; }
            d.counties = window[srcEntry.varName].counties;
            finish();
        });
    });
}

// Per-county parcel stats + bboxes, computed once per dataset.
function kmMapPrepareDataset(id, d) {
    if (d._prepared) return;
    d._prepared = true;
    d.countyStats = d.counties.map(function () { return { total: 0, byPt: {} }; });
    var meta = d.parcels.meta;
    for (var i = 0; i < meta.length; i += 4) {
        var st = d.countyStats[meta[i + 3]];
        st.total++;
        st.byPt[meta[i + 2]] = (st.byPt[meta[i + 2]] || 0) + 1;
    }
    d.countyBbox = d.counties.map(function (c) {
        var mnx = 1e18, mny = 1e18, mxx = -1e18, mxy = -1e18;
        for (var j = 0; j < c.poly.length; j += 2) {
            if (c.poly[j] < mnx) mnx = c.poly[j]; if (c.poly[j] > mxx) mxx = c.poly[j];
            if (c.poly[j + 1] < mny) mny = c.poly[j + 1]; if (c.poly[j + 1] > mxy) mxy = c.poly[j + 1];
        }
        return [mnx, mny, mxx, mxy];
    });
    // Hex footprint width (world units), for the tile-icon size gate.
    var hxMin = 1e18, hxMax = -1e18;
    for (var hk = 0; hk < d.parcels.corners.length; hk += 2) {
        if (d.parcels.corners[hk] < hxMin) hxMin = d.parcels.corners[hk];
        if (d.parcels.corners[hk] > hxMax) hxMax = d.parcels.corners[hk];
    }
    d.parcelHexW = hxMax - hxMin;
    // Deliberate county fills: a curated earthy palette chosen by a stable
    // name hash (not list order), a small hash-driven shade step, and a
    // subtle blend toward the county's dominant non-standard parcel type.
    // Precomputed once here so the cached scene draw stays a grouped fill.
    d.countyFillStyles = d.counties.map(function (c, i) {
        var st = d.countyStats[i];
        var hash = kmMapHashString(c.n || String(i));
        var base = KM_COUNTY_PALETTE[hash % KM_COUNTY_PALETTE.length].slice();
        var shade = ((hash >> 5) % 3 - 1) * 7;
        var dominantPt = null, dominantCount = 0;
        Object.keys(st.byPt).forEach(function (pt) {
            if (Number(pt) !== 9 && st.byPt[pt] > dominantCount) { dominantPt = pt; dominantCount = st.byPt[pt]; }
        });
        if (dominantPt !== null && st.total && dominantCount / st.total >= 0.02) {
            var tint = kmMapHexRgb(KM_PT_COLORS[dominantPt] || KM_PT_FALLBACK);
            for (var ch = 0; ch < 3; ch++) base[ch] = Math.round(base[ch] * 0.84 + tint[ch] * 0.16);
        }
        for (var k = 0; k < 3; k++) base[k] = Math.max(0, Math.min(255, base[k] + shade));
        var alpha = 0.58 + ((hash >> 9) % 3) * 0.05;
        return 'rgba(' + base.join(',') + ',' + alpha.toFixed(2) + ')';
    });
    // Spatial hash of parcel pois (cell 300 world units) for tap hit-testing.
    d.parcelGrid = {};
    for (var k = 0; k < meta.length; k += 4) {
        var key = Math.floor(meta[k] / 300) + ',' + Math.floor(meta[k + 1] / 300);
        (d.parcelGrid[key] = d.parcelGrid[key] || []).push(k / 4);
    }
    d.ptCounts = {};
    for (var m = 2; m < meta.length; m += 4) d.ptCounts[meta[m]] = (d.ptCounts[meta[m]] || 0) + 1;
    // Per-parcel footprint size (v1.258): the max corner extent of
    // the parcel's own polygon — the parcel's OWN width measure for
    // the oversized special art below (parcels are irregular, so the
    // dataset-wide parcelHexW overstates most of them).
    d.parcelSize = new Array(meta.length / 4);
    for (var zi = 0; zi < d.parcelSize.length; zi++) {
        var zx0 = 1e18, zx1 = -1e18, zy0 = 1e18, zy1 = -1e18;
        for (var zk = d.parcels.cornerStart[zi]; zk < d.parcels.cornerStart[zi + 1]; zk += 2) {
            var zcx = d.parcels.corners[zk], zcy = d.parcels.corners[zk + 1];
            if (zcx < zx0) zx0 = zcx; if (zcx > zx1) zx1 = zcx;
            if (zcy < zy0) zy0 = zcy; if (zcy > zy1) zy1 = zcy;
        }
        d.parcelSize[zi] = Math.max(zx1 - zx0, zy1 - zy0);
    }
    // Gate pairing (v1.258, Matthew 2026-12-04): GATE parcels (pt 2)
    // come in adjacent PAIRS — one gate city straddling two parcels
    // (usually across a county border). Pair them up here so the
    // tile pass can draw ONE gate icon spanning the pair instead of
    // one icon per parcel. Two parcels share an edge iff their
    // polygons have two corner points in common (the parcels are
    // irregular, so centre distance proves nothing). Greedy matching
    // in parcel order; a gate with no adjacent gate partner keeps
    // the single-parcel icon (gatePairOf -1).
    d.gatePairs = [];
    d.gatePairOf = new Array(meta.length / 4).fill(-1);
    (function () {
        var gateSet = {};
        for (var gi = 0; gi < meta.length; gi += 4) if (meta[gi + 2] === 2) gateSet[gi / 4] = true;
        // Corner point -> gate parcels touching it (0.5-unit grid).
        var owners = {};
        Object.keys(gateSet).forEach(function (gk) {
            var pi = +gk, px = meta[pi * 4], py = meta[pi * 4 + 1];
            for (var k = d.parcels.cornerStart[pi]; k < d.parcels.cornerStart[pi + 1]; k += 2) {
                var key = Math.round((px + d.parcels.corners[k]) * 2) + ',' + Math.round((py + d.parcels.corners[k + 1]) * 2);
                (owners[key] = owners[key] || []).push(pi);
            }
        });
        // Shared-corner counts between gate parcels; >= 2 = an edge.
        var adj = {};
        Object.keys(owners).forEach(function (key) {
            var list = owners[key];
            if (list.length < 2) return;
            for (var a = 0; a < list.length; a++) for (var b = a + 1; b < list.length; b++) {
                if (list[a] === list[b]) continue;
                var pk = list[a] + '_' + list[b];
                adj[pk] = (adj[pk] || 0) + 1;
            }
        });
        var partners = {};
        Object.keys(adj).forEach(function (pk) {
            if (adj[pk] < 2) return;
            var ab = pk.split('_'), a = +ab[0], b = +ab[1];
            (partners[a] = partners[a] || []).push(b);
            (partners[b] = partners[b] || []).push(a);
        });
        for (var qi = 0; qi < meta.length; qi += 4) {
            var qpi = qi / 4;
            if (meta[qi + 2] !== 2 || d.gatePairOf[qpi] !== -1 || !partners[qpi]) continue;
            for (var qj = 0; qj < partners[qpi].length; qj++) {
                var partner = partners[qpi][qj];
                if (d.gatePairOf[partner] !== -1) continue;
                var pIdx = d.gatePairs.length;
                d.gatePairOf[qpi] = pIdx; d.gatePairOf[partner] = pIdx;
                var ax = meta[qi], ay = meta[qi + 1], bx = meta[partner * 4], by = meta[partner * 4 + 1];
                d.gatePairs.push({
                    a: qpi, b: partner,
                    x: (ax + bx) / 2, y: (ay + by) / 2,
                    angle: Math.atan2(-(by - ay), bx - ax),
                    span: Math.hypot(bx - ax, by - ay) + (d.parcelSize[qpi] + d.parcelSize[partner]) / 2,
                });
                break;
            }
        }
    })();
    // County-border DEAD BANDS (v1.291, Matthew 2026-12-04): the
    // "dead tiles" in Matthew's screenshot are not parcels at all —
    // they are the gaps where the parcel tiling stops short of the
    // county polygons: bands of no-parcel ground hugging every
    // county border, showing on the map as dark-blue strips (the
    // scene background under the county tint). In the game those
    // dead bands are the border mountains and walls.
    // This REPLACES the v1.290 rule, which wrongly keyed the same
    // art off the blocking parcel types (KM_PT_BLOCKING): that
    // treatment is completely removed — no ridge or wall is derived
    // from a parcel type, nothing suppresses a blocking parcel's
    // scattered object, and border blocking parcels (Georidge's
    // volcano ring included) draw exactly as they did in v1.289.
    // Detection, from the geometry alone:
    //   - A parcel-mesh BOUNDARY EDGE (a polygon edge used by
    //     exactly one parcel) is a BAND edge when a point just past
    //     it, away from its own parcel, still lies inside a county
    //     polygon — the tiling stopped short inside the county.
    //     Boundary edges whose outside is outside every county are
    //     the continent coast and get nothing.
    //   - Each band edge is paired with the band edge it FACES
    //     across the band: a ray cast from its midpoint, away from
    //     its parcel, hitting a band edge of a DIFFERENT county
    //     (greedy one-to-one, like the gate pairing). The pair's
    //     thickness — the facing distance projected on the ray, so
    //     a diagonal crossing of a thin band still measures thin —
    //     is the band's width there: one dead tile (~215 world
    //     units between facing edges) or two (~430).
    //   - Matthew's rule: a ONE-tile band takes a WALL segment on
    //     the band's centre line; a TWO-tile (or wider) band takes
    //     a MOUNTAIN RIDGE down its centre line.
    //   - Band edges that win no facing pair (band ends, junctions)
    //     take a fallback WALL segment on their own edge, shifted
    //     toward the band — but only when a different county's band
    //     edge is nearby and no paired segment already covers the
    //     spot; edges ringing a hole inside ONE county (the volcano
    //     crater) get nothing.
    //   - Contiguous wall segments chain into RUNS, and each run
    //     ends with a TOWER at both ends (Matthew, v1.291: "the
    //     wall sections should end with a tower that extends past
    //     the walls"): the cap sits past the run's last segment,
    //     along the run's direction.
    // Outputs:
    //   d.ridgeSegs   — {x, y, angle, len, width} centre-line segs
    //   d.wallSegs    — same shape (paired + fallback)
    //   d.wallTowers  — {x, y, angle, size} run-end caps
    //   d.wallRunCount
    // The band's dark-blue base stays as shipped: the county tint
    // over the scene background — the ridge/wall art draws over it
    // in the after-loop pass, like the gate spans.
    d.ridgeSegs = [];
    d.wallSegs = [];
    d.wallTowers = [];
    d.wallRunCount = 0;
    (function () {
        var N = meta.length / 4;
        var corners = d.parcels.corners, starts = d.parcels.cornerStart;
        var cornerKey = function (x, y) { return Math.round(x * 2) + ',' + Math.round(y * 2); };
        // County polygons with bboxes, for the band point test.
        var polys = (d.counties || []).map(function (c) {
            var pts = [];
            for (var j = 0; j < c.poly.length; j += 2) pts.push([c.poly[j], c.poly[j + 1]]);
            return pts;
        });
        var pbbox = polys.map(function (pts) {
            var b = [Infinity, Infinity, -Infinity, -Infinity];
            pts.forEach(function (p) {
                if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1];
                if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1];
            });
            return b;
        });
        var inAnyCounty = function (x, y) {
            for (var ci = 0; ci < polys.length; ci++) {
                var b = pbbox[ci];
                if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
                var pts = polys[ci], ins = false;
                for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                    var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
                    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins;
                }
                if (ins) return true;
            }
            return false;
        };
        // Boundary edges: polygon edges used by exactly one parcel.
        var edgeUse = {}, edgeList = [];
        var addEdge = function (x1, y1, x2, y2, owner) {
            var ka = cornerKey(x1, y1), kb = cornerKey(x2, y2);
            var key = ka < kb ? ka + '|' + kb : kb + '|' + ka;
            var rec = edgeUse[key];
            if (rec) { rec.count++; return; }
            rec = { count: 1, owner: owner, x1: x1, y1: y1, x2: x2, y2: y2 };
            edgeUse[key] = rec; edgeList.push(rec);
        };
        for (var pi = 0; pi < N; pi++) {
            var px = meta[pi * 4], py = meta[pi * 4 + 1];
            var fx = 0, fy = 0, pvx = 0, pvy = 0, firstPt = true;
            for (var k = starts[pi]; k < starts[pi + 1]; k += 2) {
                var vx = px + corners[k], vy = py + corners[k + 1];
                if (firstPt) { fx = vx; fy = vy; firstPt = false; }
                else addEdge(pvx, pvy, vx, vy, pi);
                pvx = vx; pvy = vy;
            }
            if (!firstPt) addEdge(pvx, pvy, fx, fy, pi);
        }
        // Band edges: the ground just past the edge is still inside
        // a county polygon.
        var band = [];
        edgeList.forEach(function (e) {
            if (e.count !== 1) return;
            e.mx = (e.x1 + e.x2) / 2; e.my = (e.y1 + e.y2) / 2;
            e.county = meta[e.owner * 4 + 3];
            var ox = meta[e.owner * 4], oy = meta[e.owner * 4 + 1];
            var ux = e.mx - ox, uy = e.my - oy, ul = Math.hypot(ux, uy) || 1;
            e.ux = ux / ul; e.uy = uy / ul;
            e.len = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
            e.used = false;
            if (inAnyCounty(e.mx + e.ux * 45, e.my + e.uy * 45)) band.push(e);
        });
        // Spatial hash of band edges by midpoint (350-unit cells).
        var hash = {};
        band.forEach(function (e, idx) {
            var k = Math.floor(e.mx / 350) + ',' + Math.floor(e.my / 350);
            (hash[k] = hash[k] || []).push(idx);
        });
        var eachNear = function (x, y, fn) {
            var gx = Math.floor(x / 350), gy = Math.floor(y / 350);
            for (var a = -3; a <= 3; a++) for (var b = -3; b <= 3; b++) {
                var lst = hash[(gx + a) + ',' + (gy + b)];
                if (!lst) continue;
                for (var q = 0; q < lst.length; q++) fn(band[lst[q]]);
            }
        };
        // Ray cast across the band: the nearest different-county
        // band edge the outward ray from e's midpoint hits.
        var rayHit = function (e) {
            var best = null, bestT = 700;
            eachNear(e.mx, e.my, function (o) {
                if (o === e || o.county === e.county) return;
                var vx = o.x2 - o.x1, vy = o.y2 - o.y1;
                var den = e.ux * vy - e.uy * vx;
                if (Math.abs(den) < 1e-9) return;
                var dx = o.x1 - e.mx, dy = o.y1 - e.my;
                var t = (dx * vy - dy * vx) / den;
                var s = (dx * e.uy - dy * e.ux) / den;
                if (t > 5 && t < bestT && s >= -0.05 && s <= 1.05) { bestT = t; best = o; }
            });
            return best ? { o: best, t: bestT } : null;
        };
        var pushSeg = function (list, e, o, width) {
            var dx = (e.x2 - e.x1) + (o.x2 - o.x1), dy = (e.y2 - e.y1) + (o.y2 - o.y1);
            if (Math.hypot(dx, dy) < 1) { dx = e.x2 - e.x1; dy = e.y2 - e.y1; }
            list.push({
                x: (e.mx + o.mx) / 2, y: (e.my + o.my) / 2,
                angle: Math.atan2(-dy, dx),
                len: Math.max(e.len, o.len) * 1.45,
                width: width,
            });
        };
        band.forEach(function (e) {
            if (e.used) return;
            var hit = rayHit(e);
            if (!hit) return;
            e.used = true; hit.o.used = true;
            var w = (hit.o.mx - e.mx) * e.ux + (hit.o.my - e.my) * e.uy;
            pushSeg(w < 320 ? d.wallSegs : d.ridgeSegs, e, hit.o, w);
        });
        // Fallback wall segments for unpaired band edges that sit
        // against a different county (band ends and junctions) AND
        // have no paired segment nearby — an edge whose facing
        // partner was consumed by a staggered neighbour's pairing
        // is already covered by that pair's segment and gets none.
        var pairedHash = {};
        d.ridgeSegs.concat(d.wallSegs).forEach(function (s) {
            var k = Math.floor(s.x / 260) + ',' + Math.floor(s.y / 260);
            (pairedHash[k] = pairedHash[k] || []).push(s);
        });
        var pairedNear = function (x, y) {
            var gx = Math.floor(x / 260), gy = Math.floor(y / 260);
            for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
                var lst = pairedHash[(gx + a) + ',' + (gy + b)];
                if (!lst) continue;
                for (var q = 0; q < lst.length; q++) {
                    if (Math.hypot(lst[q].x - x, lst[q].y - y) < 260) return true;
                }
            }
            return false;
        };
        band.forEach(function (e) {
            if (e.used) return;
            if (pairedNear(e.mx, e.my)) return;
            var near = false;
            eachNear(e.mx, e.my, function (o) {
                if (o !== e && o.county !== e.county && Math.hypot(o.mx - e.mx, o.my - e.my) < 450) near = true;
            });
            if (!near) return;
            e.used = true;
            d.wallSegs.push({
                x: e.mx + e.ux * 110, y: e.my + e.uy * 110,
                angle: Math.atan2(-(e.y2 - e.y1), e.x2 - e.x1),
                len: e.len * 1.3, width: 215, fallback: true,
            });
        });
        // Wall runs and their end towers: chain wall segments by
        // centre proximity (centres sit about one edge length apart
        // along the band), growing each run from both ends; a tower
        // caps each run end, placed past the end segment along the
        // run's direction so it protrudes beyond the wall line.
        (function () {
            var segs = d.wallSegs;
            var inRun = new Array(segs.length).fill(false);
            var hashS = {};
            segs.forEach(function (s, idx) {
                var k = Math.floor(s.x / 300) + ',' + Math.floor(s.y / 300);
                (hashS[k] = hashS[k] || []).push(idx);
            });
            var nearestFree = function (x, y, maxD) {
                var best = -1, bd = maxD;
                var gx = Math.floor(x / 300), gy = Math.floor(y / 300);
                for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) {
                    var lst = hashS[(gx + a) + ',' + (gy + b)];
                    if (!lst) continue;
                    for (var q = 0; q < lst.length; q++) {
                        if (inRun[lst[q]]) continue;
                        var dd = Math.hypot(segs[lst[q]].x - x, segs[lst[q]].y - y);
                        if (dd < bd) { bd = dd; best = lst[q]; }
                    }
                }
                return best;
            };
            for (var si = 0; si < segs.length; si++) {
                if (inRun[si]) continue;
                var run = [si]; inRun[si] = true;
                for (var end = 0; end < 2; end++) {
                    for (;;) {
                        var tip = run[end === 0 ? 0 : run.length - 1];
                        var nx = nearestFree(segs[tip].x, segs[tip].y, 420);
                        if (nx < 0) break;
                        inRun[nx] = true;
                        if (end === 0) run.unshift(nx); else run.push(nx);
                    }
                }
                d.wallRunCount++;
                // Both ends get a tower; a one-segment run still
                // has two distinct ends (the same segment visited
                // twice, once per direction).
                [0, run.length - 1].forEach(function (pos, which) {
                    var s = segs[run[pos]];
                    var nb = run.length === 1 ? undefined : segs[run[pos === 0 ? 1 : run.length - 2]];
                    var dx, dy;
                    if (nb === undefined) {
                        var sgn = which === 0 ? -1 : 1;
                        dx = Math.cos(s.angle) * sgn; dy = -Math.sin(s.angle) * sgn;
                    } else {
                        dx = s.x - nb.x; dy = s.y - nb.y;
                        var dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
                    }
                    d.wallTowers.push({
                        x: s.x + dx * s.len * 0.62, y: s.y + dy * s.len * 0.62,
                        angle: s.angle, size: 250,
                    });
                });
            }
        })();
    })();
    // Spoke -> hub rotation (v1.261, Matthew 2026-12-04): every
    // Mine spoke (pt 5) belongs to a mine cluster — the Mine hub
    // (pt 4) it surrounds. Each spoke is assigned its NEAREST hub
    // in its OWN county (the cluster association the ore-icon
    // sizing above is built on: a county's hub + its spokes), and
    // d.spokeAngle[pi] is the CANVAS rotation that turns the spoke
    // tile's TOP — the door end — toward that hub: the screen-space
    // direction to the hub is atan2(-(hy-sy), hx-sx) (world y flips
    // on screen), and the image's up vector after rotate(a) is
    // (sin a, -cos a), so a = that angle + 90 degrees. A spoke in
    // a county with no hub parcel keeps rotation 0.
    d.spokeAngle = new Array(meta.length / 4).fill(0);
    (function () {
        var hubsByCounty = {};
        for (var si = 0; si < meta.length; si += 4) {
            if (meta[si + 2] === 4) (hubsByCounty[meta[si + 3]] = hubsByCounty[meta[si + 3]] || []).push(si / 4);
        }
        for (var sj = 0; sj < meta.length; sj += 4) {
            if (meta[sj + 2] !== 5) continue;
            var list = hubsByCounty[meta[sj + 3]];
            if (!list || !list.length) continue;
            var sx = meta[sj], sy = meta[sj + 1], bd = Infinity, hx = 0, hy = 0;
            for (var sk = 0; sk < list.length; sk++) {
                var px = meta[list[sk] * 4], py = meta[list[sk] * 4 + 1];
                var dd = (px - sx) * (px - sx) + (py - sy) * (py - sy);
                if (dd < bd) { bd = dd; hx = px; hy = py; }
            }
            d.spokeAngle[sj / 4] = Math.atan2(-(hy - sy), hx - sx) + Math.PI / 2;
        }
    })();
    // Ore icon anchors (v1.243; cluster sizing v1.245): for every
    // county with known ores in THIS map's county-notes data, the Ores
    // layer draws the ore icon over the county's MINE CLUSTER — the
    // Mine hub parcel (pt 4) nearest the county centroid plus that
    // county's Mine spokes (pt 5). The icon is WORLD-sized: its span
    // is the cluster's bounding box, computed from the parcels' real
    // corner geometry plus a 10% margin, and it is centred on that
    // box, so at parcel-detail zoom it approximately covers hub +
    // spokes and scales naturally with the map. A hub with no spokes
    // gets a generous span of 2.5 hex widths; a county with ore data
    // but no hub parcel anchors at its poi with the same
    // parcel-cluster-equivalent span. Counties with no known ore get
    // no anchor and draw nothing.
    d.countyOreAnchors = {};
    var notes = (typeof KmCountyNotes !== 'undefined' && KmCountyNotes) ? KmCountyNotes[id] : null;
    // Mine hub picture per county (v1.256): the county's first known
    // ore, base-named ("Rich Steel" -> "Steel"), when that ore has a
    // mine picture; null when the county has no ore data or the ore
    // has none (Mysterious) — those hubs keep the
    // generic mine-hub tile (see kmMapMineHubIcon).
    d.countyMineOre = d.counties.map(function (c) {
        var ex = notes && notes.counties[c.n];
        if (!ex || !ex.ores || !ex.ores.length) return null;
        var base = kmMapOreBaseName(ex.ores[0]);
        return KM_MINE_ICON_FILES[base] ? base : null;
    });
    // Mine SPOKE variant per county (v1.261): the same first-ore,
    // base-named resolution against the SPOKE variant table —
    // counties whose ore has no variant (Gold, Mysterious, Dragon
    // Hoard) and counties with no ore data resolve null, and their
    // spokes draw the Neutral variant (see kmMapSpokeIcon).
    d.countySpokeOre = d.counties.map(function (c) {
        var ex = notes && notes.counties[c.n];
        if (!ex || !ex.ores || !ex.ores.length) return null;
        var base = kmMapOreBaseName(ex.ores[0]);
        return KM_SPOKE_ICON_FILES[base] ? base : null;
    });
    if (notes && notes.counties) {
        var hubsByCounty = {}, spokesByCounty = {};
        for (var hi = 0; hi < meta.length; hi += 4) {
            if (meta[hi + 2] === 4) (hubsByCounty[meta[hi + 3]] = hubsByCounty[meta[hi + 3]] || []).push(hi / 4);
            if (meta[hi + 2] === 5) (spokesByCounty[meta[hi + 3]] = spokesByCounty[meta[hi + 3]] || []).push(hi / 4);
        }
        var oCorners = d.parcels.corners, oStarts = d.parcels.cornerStart;
        var clusterBox = function (parcelIdxs) {
            var mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity;
            parcelIdxs.forEach(function (pi) {
                var px = meta[pi * 4], py = meta[pi * 4 + 1];
                for (var k = oStarts[pi]; k < oStarts[pi + 1]; k += 2) {
                    var gx = px + oCorners[k], gy = py + oCorners[k + 1];
                    if (gx < mnx) mnx = gx; if (gx > mxx) mxx = gx;
                    if (gy < mny) mny = gy; if (gy > mxy) mxy = gy;
                }
            });
            return { cx: (mnx + mxx) / 2, cy: (mny + mxy) / 2, span: Math.max(mxx - mnx, mxy - mny) };
        };
        d.counties.forEach(function (c, ci) {
            var ex = notes.counties[c.n];
            if (!ex || !ex.ores || !ex.ores.length) return;
            var entry = null;
            var hubs = hubsByCounty[ci];
            if (hubs && hubs.length) {
                var cen = kmMapPolyCentroid(c.poly);
                var anchor = null, bd = Infinity;
                hubs.forEach(function (pi) {
                    var hx = meta[pi * 4], hy = meta[pi * 4 + 1];
                    var dd = (hx - cen[0]) * (hx - cen[0]) + (hy - cen[1]) * (hy - cen[1]);
                    if (dd < bd) { bd = dd; anchor = pi; }
                });
                var spokes = spokesByCounty[ci] || [];
                if (spokes.length) {
                    var cl = clusterBox([anchor].concat(spokes));
                    entry = { x: cl.cx, y: cl.cy, sizeWorld: cl.span * 1.1, hubX: meta[anchor * 4], hubY: meta[anchor * 4 + 1] };
                } else {
                    entry = { x: meta[anchor * 4], y: meta[anchor * 4 + 1], sizeWorld: (d.parcelHexW || 500) * 2.5, hubX: meta[anchor * 4], hubY: meta[anchor * 4 + 1] };
                }
            }
            if (!entry) entry = { x: c.poi[0], y: c.poi[1], sizeWorld: (d.parcelHexW || 500) * 2.5 };
            entry.ores = ex.ores.slice();
            d.countyOreAnchors[ci] = entry;
        });
    }
}

// ---------------------------------------------------------------------------
// View + rendering
// ---------------------------------------------------------------------------
function kmMapCanvas() { return document.getElementById('worldMapCanvas'); }

function kmMapResize() {
    var cv = kmMapCanvas(); if (!cv) return;
    var wrap = document.getElementById('mapCanvasWrap');
    var w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    var dpr = window.devicePixelRatio || 1;
    var nw = Math.round(w * dpr), nh = Math.round(h * dpr);
    if (cv.width !== nw || cv.height !== nh) kmMapState.scene = null;
    cv.width = nw; cv.height = nh;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    kmMapPositionZoneLegend();
}

function kmMapFitView() {
    var d = kmMapState.datasets[kmMapState.currentId]; if (!d) return;
    var wrap = document.getElementById('mapCanvasWrap');
    var w = wrap.clientWidth || 800;
    var h = wrap.clientHeight || 600;
    kmMapState.view.cx = (d.bounds[0] + d.bounds[2]) / 2;
    kmMapState.view.cy = (d.bounds[1] + d.bounds[3]) / 2;
    kmMapState.view.scale = kmMapFittedScale(d, w, h);
    kmMapState.fitted = true;
}

// World -> screen. World y grows north; screen y grows down (matches the
// developer-geometry reference render Matthew approved).
function kmMapWorldToScreen(wx, wy) {
    var cv = kmMapCanvas();
    var w = cv.clientWidth, h = cv.clientHeight, v = kmMapState.view;
    return [w / 2 + (wx - v.cx) * v.scale, h / 2 - (wy - v.cy) * v.scale];
}
function kmMapScreenToWorld(sx, sy) {
    var cv = kmMapCanvas();
    var w = cv.clientWidth, h = cv.clientHeight, v = kmMapState.view;
    return [v.cx + (sx - w / 2) / v.scale, v.cy - (sy - h / 2) / v.scale];
}

function kmMapCountyTint(d, i) {
    return (d.countyFillStyles && d.countyFillStyles[i]) || 'rgba(168,196,138,0.60)';
}

// ---------------------------------------------------------------------------
// Rendering: the vector scene is drawn ONCE into an offscreen canvas that
// covers the viewport plus overscan. Pan/zoom gestures only blit that cached
// scene (one drawImage per frame); the vector scene is re-rendered when the
// gesture settles outside the cached coverage, when the zoom ratio drifts
// too far, or when the layer set / map changes. Redrawing 31–40k parcel
// paths per pointermove is what made v1.220 lag on phones.
// ---------------------------------------------------------------------------
function kmMapLayerKey() {
    var L = kmMapState.layers;
    return [L.fills, L.borders, L.names, L.capitals, L.parcels, L.ores, L.zoneHighlight, L.parcelOutlines].map(function (b) { return b ? 1 : 0; }).join('')
        + '|' + kmMapState.borderColor + '|' + kmMapState.borderWidth
        + '|' + kmMapState.outlineOpacity + '|' + KM_SPECIAL_OUTLINE_TYPES.map(function (pt) { return kmMapState.specialOutlineColors[pt]; }).join(',')
        + '|' + KM_SPECIAL_OUTLINE_TYPES.map(function (pt) { return kmMapState.specialOutlines[pt] ? 1 : 0; }).join('')
        + '|' + (kmMapState.showNonSpecial ? 1 : 0)
        + '|' + kmMapState.fillsOpacity + '|' + kmMapState.namesSize + '|' + kmMapState.namesGlow
        + '|' + kmMapState.capitalsGlow + '|' + kmMapState.parcelsOpacity;
}

function kmMapSceneValid() {
    var s = kmMapState.scene;
    if (!s) return false;
    return s.mapId === kmMapState.currentId
        && s.layerKey === kmMapLayerKey()
        && s.dpr === (window.devicePixelRatio || 1);
}

function kmMapRender() {
    var cv = kmMapCanvas(); if (!cv) return;
    if (!kmMapState.datasets[kmMapState.currentId]) return;
    if (!kmMapSceneValid()) kmMapRenderScene();
    kmMapPaint();
    kmMapState.renderCount++;
}

function kmMapRenderScene() {
    var cv = kmMapCanvas(); if (!cv) return;
    var d = kmMapState.datasets[kmMapState.currentId]; if (!d) return;
    var wrap = document.getElementById('mapCanvasWrap');
    var w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    var dpr = window.devicePixelRatio || 1;
    var v = kmMapState.view;
    // Coverage: viewport x overscan, capped so the offscreen canvas stays
    // under 4096 device px per side.
    var cssW = w * 1.6, cssH = h * 1.6;
    var cap = Math.min(1, 4096 / (cssW * dpr), 4096 / (cssH * dpr));
    cssW = Math.round(cssW * cap); cssH = Math.round(cssH * cap);
    var sc = kmMapState.sceneCanvas || (kmMapState.sceneCanvas = document.createElement('canvas'));
    sc.width = Math.round(cssW * dpr); sc.height = Math.round(cssH * dpr);
    var ctx = sc.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var t0 = performance.now();
    kmMapDrawScene(ctx, cssW, cssH, { cx: v.cx, cy: v.cy, scale: v.scale }, d);
    kmMapState.lastSceneMs = performance.now() - t0;
    kmMapState.scene = {
        canvas: sc, mapId: kmMapState.currentId, layerKey: kmMapLayerKey(),
        cx: v.cx, cy: v.cy, scale: v.scale, cssW: cssW, cssH: cssH, dpr: dpr,
    };
    kmMapState.sceneRenderCount++;
}

function kmMapPaint() {
    var cv = kmMapCanvas();
    var ctx = cv.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var w = cv.clientWidth, h = cv.clientHeight, v = kmMapState.view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#18345a';
    ctx.fillRect(0, 0, w, h);
    var s = kmMapState.scene;
    if (!s) return;
    var r = v.scale / s.scale;
    var dx = w / 2 + (s.cx - v.cx) * v.scale - (s.cssW / 2) * r;
    var dy = h / 2 - (s.cy - v.cy) * v.scale - (s.cssH / 2) * r;
    ctx.drawImage(s.canvas, dx, dy, s.cssW * r, s.cssH * r);
    kmMapUpdateZoomReadout();
    // Selected-county highlight: an overlay draw (not part of the cached
    // scene) so it tracks pan/zoom blits for free. BORDER ONLY (Matthew,
    // 2026-12-04, v1.246): the bright yellow stroke + its amber glow —
    // NO interior fill tint any more (the ~20% parchment fill the
    // selection used to add is gone; nothing inside the county changes
    // colour when it is selected). The parcel highlight below keeps
    // its own fill — that one is untouched.
    var d = kmMapState.datasets[kmMapState.currentId];
    var ci = kmMapState.selected;
    if (d && ci >= 0 && d.counties[ci]) {
        var c = d.counties[ci];
        ctx.beginPath();
        for (var j = 0; j < c.poly.length; j += 2) {
            var sx = w / 2 + (c.poly[j] - v.cx) * v.scale;
            var sy = h / 2 - (c.poly[j + 1] - v.cy) * v.scale;
            if (j === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.save();
        ctx.shadowColor = 'rgba(255,176,0,0.95)';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#ffe97a';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.stroke();
        ctx.restore();
    }
    // Selected-parcel highlight: neon blue with a small glow, drawn over
    // the county highlight — the parcel counterpart of the county border.
    var ppi = kmMapState.selectedParcel;
    if (d && ppi >= 0 && d.parcels && d.parcels.meta[ppi * 4] !== undefined) {
        var pMeta = d.parcels.meta, pCorners = d.parcels.corners, pStarts = d.parcels.cornerStart;
        var ppx = pMeta[ppi * 4], ppy = pMeta[ppi * 4 + 1];
        var ps0 = pStarts[ppi], ps1 = pStarts[ppi + 1];
        ctx.beginPath();
        for (var pk = ps0; pk < ps1; pk += 2) {
            var qx = w / 2 + (ppx + pCorners[pk] - v.cx) * v.scale;
            var qy = h / 2 - (ppy + pCorners[pk + 1] - v.cy) * v.scale;
            if (pk === ps0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(41,197,255,0.30)';
        ctx.fill();
        ctx.save();
        ctx.shadowColor = 'rgba(41,197,255,0.95)';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#29c5ff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.stroke();
        ctx.restore();
    }
}

// After a gesture ends, re-render the vector scene if the view has drifted
// outside the cached coverage or the zoom ratio moved too far from the
// scene's native scale (the blit would otherwise stay soft / run out).
function kmMapSceneCoversView() {
    var s = kmMapState.scene; if (!s) return false;
    var cv = kmMapCanvas(); if (!cv) return false;
    var v = kmMapState.view;
    var r = v.scale / s.scale;
    if (r < 0.5 || r > 2) return false;
    var slackX = (s.cssW * r - cv.clientWidth) / 2, slackY = (s.cssH * r - cv.clientHeight) / 2;
    if (slackX < 0 || slackY < 0) return false;
    return Math.abs((s.cx - v.cx) * v.scale) <= slackX * 0.7
        && Math.abs((s.cy - v.cy) * v.scale) <= slackY * 0.7;
}

function kmMapScheduleSettle(ms) {
    if (kmMapState.settleTimer) clearTimeout(kmMapState.settleTimer);
    kmMapState.settleTimer = setTimeout(function () {
        kmMapState.settleTimer = null;
        if (!kmMapSceneCoversView()) { kmMapState.scene = null; kmMapRender(); }
    }, ms || 180);
}

function kmMapDrawScene(ctx, w, h, v, d) {
    ctx.fillStyle = '#18345a';
    ctx.fillRect(0, 0, w, h);
    var L = kmMapState.layers;
    var toX = function (wx) { return w / 2 + (wx - v.cx) * v.scale; };
    var toY = function (wy) { return h / 2 - (wy - v.cy) * v.scale; };
    // World rect this scene covers (for culling off-screen geometry).
    var minWx = v.cx - w / (2 * v.scale), maxWx = v.cx + w / (2 * v.scale);
    var minWy = v.cy - h / (2 * v.scale), maxWy = v.cy + h / (2 * v.scale);
    var countyVisible = function (i) {
        var bb = d.countyBbox[i];
        return bb[2] >= minWx && bb[0] <= maxWx && bb[3] >= minWy && bb[1] <= maxWy;
    };

    if (L.fills) {
        ctx.globalAlpha = kmMapState.fillsOpacity;
        var byTint = {};
        d.counties.forEach(function (c, i) {
            if (!countyVisible(i)) return;
            // Parcels OFF (v1.246, Matthew): the county fill falls
            // back to the county's TERRAIN (biome) ground colour —
            // snow counties stay white, lava counties stay brown —
            // instead of the generic palette, so turning the parcel
            // layer off keeps the territory look the parcels showed.
            // Parcels ON: the curated palette tint, unchanged.
            var t = L.parcels ? kmMapCountyTint(d, i)
                : (KM_GROUND_COLORS[kmMapBiomeOfCounty(d, i)] || kmMapCountyTint(d, i));
            (byTint[t] = byTint[t] || []).push(c);
        });
        Object.keys(byTint).forEach(function (t) {
            ctx.beginPath();
            byTint[t].forEach(function (c) {
                for (var j = 0; j < c.poly.length; j += 2) {
                    var x = toX(c.poly[j]), y = toY(c.poly[j + 1]);
                    if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.closePath();
            });
            ctx.fillStyle = t; ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    if (L.parcels) {
        var meta = d.parcels.meta, corners = d.parcels.corners, starts = d.parcels.cornerStart;
        // Group by RESOLVED fill colour: most types resolve to their
        // KM_PT_COLORS entry, but the ground types (pt9 Traversable,
        // pt18 Capital padding) resolve to their county's biome ground
        // colour (v1.240), so they form one group per biome present.
        var fillGroups = {};
        for (var i = 0; i < meta.length; i += 4) {
            // Cull parcels whose centre is outside the coverage (hex
            // corners reach at most ~200 world units from the centre).
            if (meta[i] < minWx - 220 || meta[i] > maxWx + 220 || meta[i + 1] < minWy - 220 || meta[i + 1] > maxWy + 220) continue;
            var pt = meta[i + 2];
            var gKey, gColor;
            if (pt === 9 || pt === 18) {
                var biome = kmMapBiomeOfCounty(d, meta[i + 3]);
                gKey = 'g:' + biome;
                gColor = KM_GROUND_COLORS[biome] || KM_PT_COLORS[pt];
            } else {
                gKey = 'p:' + pt;
                gColor = KM_PT_COLORS[pt] || KM_PT_FALLBACK;
            }
            var grp = fillGroups[gKey];
            if (!grp) {
                grp = fillGroups[gKey] = { color: gColor, list: [] };
            }
            grp.list.push(i / 4);
        }
        // Fill each hex individually: one compound path per type measured
        // ~90x slower than per-parcel fills in the harness browser (the
        // rasteriser rescans every edge of a 26k-subpath path).
        Object.keys(fillGroups).forEach(function (gKey) {
            ctx.fillStyle = fillGroups[gKey].color;
            // Opaque fills (v1.239): the zoomed-out hex must BE its
            // resolved colour — the old 0.35/0.85 alphas let the county
            // fills blend through, so the rendered colour was neither
            // the sampled colour nor the zoomed-in look (Matthew's
            // "green when you zoom out"). The user's parcelsOpacity
            // slider still applies on top, as their explicit choice.
            // (The v1.243–v1.246 blocking-type fade exception is
            // retired in v1.275: the blocked types are objects on
            // the ground now and fill at full strength like every
            // other type.)
            ctx.globalAlpha = kmMapState.parcelsOpacity;
            fillGroups[gKey].list.forEach(function (pi) {
                var px = meta[pi * 4], py = meta[pi * 4 + 1];
                var s0 = starts[pi], s1 = starts[pi + 1];
                ctx.beginPath();
                for (var k = s0; k < s1; k += 2) {
                    var x = toX(px + corners[k]), y = toY(py + corners[k + 1]);
                    if (k === s0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.fill();
            });
            ctx.globalAlpha = 1;
        });
    }

    if (L.parcels) {
        // Tile icons for the identified types, clipped inside each hex
        // (exceptions collected for the after-loop overflow pass:
        // mine pictures, capital art, paired gates — v1.258).
        // Only when a hex is big enough on screen for the icon to read
        // (at the fitted view a hex is ~10px — flat colour stays there).
        var hexScreenW = (d.parcelHexW || 500) * v.scale;
        if (hexScreenW >= 16) {
            var iMeta = d.parcels.meta, iCorners = d.parcels.corners, iStarts = d.parcels.cornerStart;
            var iHalf = hexScreenW * 0.36;
            var overflowIcons = []; // oversized art drawn after the loop (v1.258)
            for (var ii = 0; ii < iMeta.length; ii += 4) {
                // Per-biome resolution (v1.240): the ground types draw
                // their county's biome ground tile; special types draw
                // their biome variant where one exists, over the same
                // biome ground.
                var ptI = iMeta[ii + 2];
                var groundIcon = kmMapGroundIcon(kmMapBiomeOfCounty(d, iMeta[ii + 3]));
                var icon = (ptI === 9 || ptI === 18) ? groundIcon
                    : kmMapSpecialIcon(ptI, kmMapBiomeOfCounty(d, iMeta[ii + 3]));
                // Mine hub (v1.256): a county with a known ore draws
                // THAT ore's mine picture as its hub image instead of
                // the generic mine-hub tile; counties without one
                // keep the generic tile. The spokes (pt 5) are
                // untouched. The picture prints over the biome ground
                // below like every other special asset.
                var mineIcon = null;
                if (ptI === 4) {
                    mineIcon = kmMapMineHubIcon(d, iMeta[ii + 3]);
                    if (mineIcon) icon = mineIcon;
                }
                // Mine spokes (v1.261): a spoke draws the variant
                // for ITS county's ore (Neutral when the county has
                // no ore / no variant), rotated so the tile's door
                // end faces its mine hub (d.spokeAngle, resolved in
                // dataset prep). While the variant is loading the
                // canonical tile stands in, rotated the same way.
                var spokeIcon = null;
                if (ptI === 5) {
                    spokeIcon = kmMapSpokeIcon(d, iMeta[ii + 3]);
                    if (spokeIcon) icon = spokeIcon;
                }
                // Oversized / unclipped special art, collected here
                // and drawn AFTER this loop, over the neighbouring
                // parcels; in this pass only their ground underlay
                // is laid down. Two kinds (Matthew 2026-12-04):
                // - The per-ore MINE PICTURES (v1.258) draw wider
                //   than the hub parcel's own width, overflowing
                //   into the mine-spoke ring around them, at
                //   KM_MINE_OVERFLOW_FACTOR (1.5x since v1.265 —
                //   the original 2x overlapped too much).
                // - The CAPITAL art (v1.276) is back at its PREVIOUS
                //   standard size (the in-parcel box, 0.72 x the hex
                //   width — the 2x overflow it briefly had in v1.258
                //   is undone) but it is still drawn UNCLIPPED in
                //   this after-loop pass, so the whole picture shows
                //   even where it crosses the parcel's borders.
                // The generic fallback hub tile (no mine picture)
                // keeps the in-parcel rendering below, as do all
                // other types. A PAIRED gate parcel likewise skips
                // its own icon here — the pair's single spanning
                // icon is drawn in the same after-loop pass. (The
                // v1.290 border-covered skip that suppressed border
                // blocking parcels' objects is REMOVED in v1.291 —
                // every blocking parcel draws its scattered object
                // again, on borders exactly as in v1.289.)
                var deferIcon = (ptI === 0 || (ptI === 4 && mineIcon)) ? icon : null;
                var skipIcon = ptI === 2 && d.gatePairOf && d.gatePairOf[ii / 4] >= 0;
                if (!icon || !icon.ready) continue;
                var ipx = iMeta[ii], ipy = iMeta[ii + 1];
                if (ipx < minWx - 220 || ipx > maxWx + 220 || ipy < minWy - 220 || ipy > maxWy + 220) continue;
                var is0 = iStarts[ii / 4], is1 = iStarts[ii / 4 + 1];
                ctx.beginPath();
                for (var ik = is0; ik < is1; ik += 2) {
                    var ix = toX(ipx + iCorners[ik]), iy = toY(ipy + iCorners[ik + 1]);
                    if (ik === is0) ctx.moveTo(ix, iy); else ctx.lineTo(ix, iy);
                }
                ctx.closePath();
                ctx.save();
                ctx.clip();
                ctx.globalAlpha = kmMapState.parcelsOpacity;
                // Special tiles sit ON the ground (Matthew, v1.234): the
                // ground tile art is the hex's background, with the
                // special type's own icon drawn over it — so the special
                // art's transparent parts show ground, not flat colour.
                // Since v1.240 that ground is the county's BIOME ground
                // (groundIcon, resolved above). Since v1.275 that holds
                // for the blocking types too: their v2 art is objects
                // ON the ground (scattered debris), so they get the
                // underlay and draw at full strength like every other
                // special (the v1.239 terrain-class no-underlay rule
                // and the v1.243–v1.246 blocking fade are both retired
                // with the full-parcel textures they belonged to).
                if (ptI !== 9 && ptI !== 18 && groundIcon && groundIcon.ready) {
                    ctx.drawImage(groundIcon.canvas, toX(ipx) - iHalf, toY(ipy) - iHalf, iHalf * 2, iHalf * 2);
                }
                if (deferIcon) {
                    overflowIcons.push({ canvas: deferIcon.canvas, x: ipx, y: ipy, size: ptI === 0
                        ? 0.72 * (d.parcelHexW || 500)
                        : KM_MINE_OVERFLOW_FACTOR * ((d.parcelSize && d.parcelSize[ii / 4]) || (d.parcelHexW || 500)) });
                } else if (!skipIcon) {
                    if (ptI === 5) {
                        ctx.save();
                        ctx.translate(toX(ipx), toY(ipy));
                        ctx.rotate(d.spokeAngle ? (d.spokeAngle[ii / 4] || 0) : 0);
                        ctx.drawImage(icon.canvas, -iHalf, -iHalf, iHalf * 2, iHalf * 2);
                        ctx.restore();
                    } else {
                        // Fort types (v1.276): fitted per parcel so
                        // the whole fort picture sits inside the hex
                        // (see KM_PT_FORT); every other type keeps
                        // the standard box.
                        var drawHalf = KM_PT_FORT[ptI] ? iHalf * kmMapSubjectFit(icon, d, ii / 4) : iHalf;
                        ctx.drawImage(icon.canvas, toX(ipx) - drawHalf, toY(ipy) - drawHalf, drawHalf * 2, drawHalf * 2);
                    }
                }
                ctx.restore();
            }
            // Gate pairs (v1.258): ONE gate icon spanning each pair,
            // centred on the pair's midpoint and rotated so the
            // icon's LONG dimension lies along the pair's
            // centre-to-centre line, sized to cover both parcels
            // together (span = centre distance + one parcel width).
            // Drawn here, after the per-parcel pass, so it lies over
            // both parcels' ground like the other special art.
            // Orientation (v1.260, Matthew 2026-12-04): gatecity.png's
            // long dimension runs down the image's VERTICAL axis
            // (the v1.290 road-gate art's opaque subject is ~171
            // wide x 256 tall — the dirt road runs along the file's
            // vertical, through the stone gate at its centre), while g.angle is
            // the pair axis itself — rotating by g.angle alone laid
            // the long axis ACROSS the centre line (the gates sat
            // 90 degrees off). Rotating by g.angle - 90 degrees maps
            // the image's vertical onto the centre-to-centre line,
            // so the long axis is parallel to it by construction.
            var gateIcon = kmMapTileIcons[2];
            if (gateIcon && gateIcon.ready && d.gatePairs && d.gatePairs.length) {
                ctx.globalAlpha = kmMapState.parcelsOpacity;
                d.gatePairs.forEach(function (g) {
                    if (g.x < minWx - g.span || g.x > maxWx + g.span || g.y < minWy - g.span || g.y > maxWy + g.span) return;
                    var gs = g.span * v.scale;
                    ctx.save();
                    ctx.translate(toX(g.x), toY(g.y));
                    ctx.rotate(g.angle - Math.PI / 2);
                    ctx.drawImage(gateIcon.canvas, -gs / 2, -gs / 2, gs, gs);
                    ctx.restore();
                });
                ctx.globalAlpha = 1;
            }
            // County-border dead bands (v1.291, Matthew
            // 2026-12-04): the mountain ridges, walls and wall-run
            // end towers computed in dataset prep, drawn here in
            // the same after-loop style as the gate spans so they
            // sit over the terrain and over the county tint that
            // fills the band. Each segment is drawn as a RECTANGLE:
            // the asset's long axis (the file's vertical) lies
            // along the band (rotate angle - 90 degrees, as the
            // gates), the drawn length along the band is the
            // segment length, and the drawn width across is scaled
            // from the MEASURED band width so the asset's rock band
            // covers it: the ridge subject is ~41% of its frame,
            // so the frame is drawn at width x 2.0 across (rock
            // about 0.82 of the band); the wall subject is ~59% of
            // its frame, drawn at width x 1.05 across (rock about
            // 0.62 of the band). The run-end towers draw last, over
            // the wall ends they cap.
            var drawBandSeg = function (icon, s, acrossFactor) {
                if (s.x < minWx - 900 || s.x > maxWx + 900 || s.y < minWy - 900 || s.y > maxWy + 900) return;
                var lenPx = s.len * v.scale, widPx = s.width * acrossFactor * v.scale;
                ctx.save();
                ctx.translate(toX(s.x), toY(s.y));
                ctx.rotate(s.angle - Math.PI / 2);
                ctx.drawImage(icon.canvas, -widPx / 2, -lenPx / 2, widPx, lenPx);
                ctx.restore();
            };
            var ridgeIcon = kmMapNamedIcons['mountain-ridge'];
            if (ridgeIcon && ridgeIcon.ready && d.ridgeSegs && d.ridgeSegs.length) {
                ctx.globalAlpha = kmMapState.parcelsOpacity;
                d.ridgeSegs.forEach(function (s) { drawBandSeg(ridgeIcon, s, 2.0); });
                ctx.globalAlpha = 1;
            }
            var wallIcon = kmMapNamedIcons['wall-segment'];
            if (wallIcon && wallIcon.ready && d.wallSegs && d.wallSegs.length) {
                ctx.globalAlpha = kmMapState.parcelsOpacity;
                d.wallSegs.forEach(function (s) { drawBandSeg(wallIcon, s, 1.05); });
                ctx.globalAlpha = 1;
            }
            var towerIcon = kmMapNamedIcons['wall-tower'];
            if (towerIcon && towerIcon.ready && d.wallTowers && d.wallTowers.length) {
                ctx.globalAlpha = kmMapState.parcelsOpacity;
                d.wallTowers.forEach(function (t) {
                    if (t.x < minWx - 400 || t.x > maxWx + 400 || t.y < minWy - 400 || t.y > maxWy + 400) return;
                    var ts = t.size * v.scale;
                    ctx.save();
                    ctx.translate(toX(t.x), toY(t.y));
                    ctx.rotate(t.angle - Math.PI / 2);
                    ctx.drawImage(towerIcon.canvas, -ts / 2, -ts / 2, ts, ts);
                    ctx.restore();
                });
                ctx.globalAlpha = 1;
            }
            // Unclipped art collected above (v1.258, sizes since
            // corrected): the mine pictures at 1.5x their hub
            // parcel's width (v1.265), the capital art at its
            // standard in-parcel size (v1.276) — both drawn
            // unclipped over whatever surrounds them. Parcel
            // outlines and the later passes still draw on top.
            if (overflowIcons.length) {
                ctx.globalAlpha = kmMapState.parcelsOpacity;
                overflowIcons.forEach(function (o) {
                    var os = o.size * v.scale;
                    ctx.drawImage(o.canvas, toX(o.x) - os / 2, toY(o.y) - os / 2, os, os);
                });
                ctx.globalAlpha = 1;
            }
        }
    }

    if (L.parcelOutlines) {
        var oMeta = d.parcels.meta, oCorners = d.parcels.corners, oStarts = d.parcels.cornerStart;
        ctx.lineJoin = 'round';
        var drawOutline = function (oi) {
            var opx = oMeta[oi], opy = oMeta[oi + 1], opi = oi / 4;
            var os0 = oStarts[opi], os1 = oStarts[opi + 1];
            ctx.beginPath();
            for (var ok = os0; ok < os1; ok += 2) {
                var ox = toX(opx + oCorners[ok]), oy = toY(opy + oCorners[ok + 1]);
                if (ok === os0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
            }
            ctx.closePath();
            ctx.stroke();
        };
        // Normal parcels: parchment outline at the gear-set opacity.
        // Skipped entirely when the gear's "Show non-special" is OFF
        // (v1.288): then only the enabled special types below draw an
        // outline line — this pass is also what gives a DISABLED
        // special type its plain outline, so gating the whole pass is
        // exactly Matthew's rule.
        if (kmMapState.showNonSpecial) {
            ctx.strokeStyle = 'rgba(255,241,196,' + kmMapState.outlineOpacity + ')';
            ctx.lineWidth = Math.max(0.45, v.scale * 2.2);
            for (var oi = 0; oi < oMeta.length; oi += 4) {
                if (kmMapState.specialOutlines[oMeta[oi + 2]]) continue;
                if (oMeta[oi] < minWx - 220 || oMeta[oi] > maxWx + 220 || oMeta[oi + 1] < minWy - 220 || oMeta[oi + 1] > maxWy + 220) continue;
                drawOutline(oi);
            }
        }
        // Special parcels (capital / city-slot / ore set): glowing
        // outline in each type's OWN colour from the outlines gear.
        ctx.save();
        ctx.shadowBlur = 9;
        ctx.lineWidth = Math.max(0.6, v.scale * 3);
        KM_SPECIAL_OUTLINE_TYPES.forEach(function (pt) {
            if (!kmMapState.specialOutlines[pt]) return;
            ctx.strokeStyle = kmMapState.specialOutlineColors[pt];
            ctx.shadowColor = kmMapState.specialOutlineColors[pt];
            for (var si = 0; si < oMeta.length; si += 4) {
                if (oMeta[si + 2] !== pt) continue;
                if (oMeta[si] < minWx - 220 || oMeta[si] > maxWx + 220 || oMeta[si + 1] < minWy - 220 || oMeta[si + 1] > maxWy + 220) continue;
                drawOutline(si);
            }
        });
        ctx.restore();
    }

    // Enemy Zones (v1.243 as "Zone highlight"; renamed + strengthened
    // in v1.246, Matthew): a STRONG tint in each county's mob/faction
    // colour over the county — 60% (was 30%: the zones must read
    // unmistakably) — PLUS a strong county border in the full faction
    // colour, drawn here with the county outline so it survives zoom
    // like the Borders layer does. Counties with no faction data stay
    // untouched. Only Continent 7 carries faction data (the
    // county-notes store for 3/6 has none), so on those maps this
    // layer draws nothing. The FILL shade is level-graded
    // (kmMapZoneFillStyle): same faction hue, darker for
    // higher-level bands; the border keeps the full faction colour.
    if (L.zoneHighlight) {
        ctx.lineJoin = 'round';
        d.counties.forEach(function (c, i) {
            var faction = kmMapCountyFaction(kmMapState.currentId, c.n);
            // Per-faction gear toggles (v1.245): a type switched off
            // in the Enemy Zones gear drops only its own fill + border.
            if (faction && !kmMapState.zoneTypes[faction]) return;
            var col = faction && KM_FACTION_COLORS[faction];
            if (!col || !countyVisible(i)) return;
            ctx.beginPath();
            for (var j = 0; j < c.poly.length; j += 2) {
                var zx = toX(c.poly[j]), zy = toY(c.poly[j + 1]);
                if (j === 0) ctx.moveTo(zx, zy); else ctx.lineTo(zx, zy);
            }
            ctx.closePath();
            ctx.fillStyle = kmMapZoneFillStyle(faction, kmMapCountyBand(kmMapState.currentId, c.n));
            ctx.fill();
            ctx.strokeStyle = col;
            ctx.lineWidth = Math.max(2, Math.min(4, v.scale * 30));
            ctx.stroke();
        });
    }

    // Ores (v1.243; world sizing v1.245; hybrid band v1.246; dot
    // regime v1.248, 30px since v1.251, width-scaled since
    // v1.289): each county with a known ore shows the resource's
    // own icon over its mine cluster (precomputed in
    // kmMapPrepareDataset). From scale 0.006 up to the 0.125
    // crossover the marker is a screen-size icon (30px at desktop
    // widths, proportionally smaller on narrow viewports —
    // kmMapOreDotPx), so ores are visible at browsing zooms; from
    // the crossover up, the icon takes its cluster size
    // (kmMapOreIconSize).
    // Below the gate the layer draws nothing. A county with
    // several known ores draws them in a row. Rich ores (display
    // name starting "Rich ") get a gold backdrop disc instead of
    // the dark one (kmMapOreIsRich). Per-ore gear toggles (v1.268)
    // filter the county's ore list before anything draws — both
    // regimes share this one pass, so an unchecked ore loses its
    // markers at every zoom, and a county whose ores are ALL
    // unchecked draws nothing (not even the icon-less disc below).
    var oreFittedScale = kmMapFittedScale(d, w, h);
    if (L.ores && d.countyOreAnchors && kmMapOreIconsVisible(v.scale, oreFittedScale)) {
        Object.keys(d.countyOreAnchors).forEach(function (ciKey) {
            var entry = d.countyOreAnchors[ciKey];
            var shownOres = entry.ores.filter(function (o) { return kmMapOreTypeOn(o); });
            if (!shownOres.length) return;
            var oreSize = kmMapOreIconSize(v.scale, d.parcelHexW, entry.sizeWorld, oreFittedScale, w);
            var ax = toX(entry.x), ay = toY(entry.y);
            var oreFaction = kmMapCountyFaction(kmMapState.currentId, d.counties[ciKey] ? d.counties[ciKey].n : null);
            var ready = shownOres.map(function (o) {
                // Icon keyed on the base ore name (a data-carried
                // "Rich X" name falls back to X's icon).
                return { rich: kmMapOreIsRich(oreFaction, o), icon: kmMapOreIcons[o] || kmMapOreIcons[o.replace(/^Rich /, '')] };
            }).filter(function (e) { return e.icon && e.icon.ready; });
            if (!ready.length) {
                // Known ore with no icon asset (the state Dragon
                // Hoard was in from v1.252 until its Dragonore icon
                // landed in v1.262): draw the neutral backdrop disc
                // alone as its marker, so the county still reads as
                // ore-bearing on the map.
                if (ax + oreSize / 2 < -20 || ax - oreSize / 2 > w + 20 || ay + oreSize / 2 < -20 || ay - oreSize / 2 > h + 20) return;
                ctx.beginPath();
                ctx.arc(ax, ay, oreSize * 0.62, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(8,14,24,0.45)';
                ctx.fill();
                return;
            }
            var gapPx = oreSize * 0.08;
            var totalW = ready.length * oreSize + (ready.length - 1) * gapPx;
            if (ax + totalW / 2 < -20 || ax - totalW / 2 > w + 20 || ay + oreSize / 2 < -20 || ay - oreSize / 2 > h + 20) return;
            ready.forEach(function (e, k) {
                var cxp = ax - totalW / 2 + oreSize / 2 + k * (oreSize + gapPx);
                ctx.beginPath();
                ctx.arc(cxp, ay, oreSize * 0.62, 0, Math.PI * 2);
                ctx.fillStyle = e.rich ? KM_ORE_RICH_BACKDROP : 'rgba(8,14,24,0.45)';
                ctx.fill();
                ctx.drawImage(e.icon.img, cxp - oreSize / 2, ay - oreSize / 2, oreSize, oreSize);
            });
        });
    }

    if (L.borders) {
        ctx.beginPath();
        d.counties.forEach(function (c, i) {
            if (!countyVisible(i)) return;
            for (var j = 0; j < c.poly.length; j += 2) {
                var x = toX(c.poly[j]), y = toY(c.poly[j + 1]);
                if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
        });
        ctx.strokeStyle = kmMapState.borderColor;
        ctx.globalAlpha = 0.86;
        ctx.lineWidth = Math.max(0.5, v.scale * 14 * kmMapState.borderWidth);
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    // County names: only when they can be legible (a typical county is
    // ~2,500 world units wide; below ~0.028 px/unit labels turn to mush).
    if (L.names && v.scale > 0.028) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '600 ' + kmMapState.namesSize + 'px sans-serif';
        ctx.shadowColor = 'rgba(255,174,0,0.95)';
        ctx.shadowBlur = kmMapState.namesGlow;
        d.counties.forEach(function (c) {
            if (c.c && L.capitals) return; // capitals drawn emphasised below
            var px = toX(c.poi[0]), py = toY(c.poi[1]);
            if (px < -40 || px > w + 40 || py < -20 || py > h + 20) return;
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(74,42,0,0.62)';
            ctx.strokeText(c.n, px, py);
            ctx.fillStyle = '#fff3c4';
            ctx.fillText(c.n, px, py);
        });
        ctx.shadowBlur = 0;
    }

    if (L.capitals) {
        // Area glow from each capital county's own outline (the old map's
        // per-county highlight region), under the dot + name.
        d.counties.forEach(function (c, i) {
            if (!c.c || !countyVisible(i)) return;
            ctx.beginPath();
            for (var j = 0; j < c.poly.length; j += 2) {
                var gx = toX(c.poly[j]), gy = toY(c.poly[j + 1]);
                if (j === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(255,64,64,0.10)';
            ctx.fill();
            ctx.save();
            ctx.shadowColor = 'rgba(255,64,64,0.9)';
            ctx.shadowBlur = kmMapState.capitalsGlow;
            ctx.strokeStyle = 'rgba(255,80,80,0.55)';
            ctx.lineWidth = Math.max(1, v.scale * 10);
            ctx.stroke();
            ctx.restore();
        });
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        d.counties.forEach(function (c) {
            if (!c.c) return;
            var px = toX(c.poi[0]), py = toY(c.poi[1]);
            if (px < -60 || px > w + 60 || py < -20 || py > h + 20) return;
            ctx.beginPath();
            ctx.arc(px, py, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#d42a2a'; ctx.fill();
            ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
            ctx.font = 'bold 13px sans-serif';
            ctx.shadowColor = 'rgba(255,174,0,0.95)';
            ctx.shadowBlur = Math.max(2, Math.round(kmMapState.capitalsGlow / 2));
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(74,42,0,0.68)';
            ctx.strokeText(c.n, px + 9, py);
            ctx.fillStyle = '#ffedb0';
            ctx.fillText(c.n, px + 9, py);
            ctx.shadowBlur = 0;
        });
    }
}

// ---------------------------------------------------------------------------
// Legend
// ---------------------------------------------------------------------------
function kmMapBuildLegend() {
    var el = document.getElementById('mapLegend'); if (!el) return;
    var d = kmMapState.datasets[kmMapState.currentId];
    if (!d) { el.innerHTML = ''; return; }
    var pts = Object.keys(d.ptCounts).map(Number).sort(function (a, b) { return a - b; });
    el.innerHTML = '<div class="mapLegendTitle">Parcel types</div>' + pts.map(function (pt) {
        var col = KM_PT_LEGEND_COLORS[pt] || KM_PT_COLORS[pt] || KM_PT_FALLBACK;
        return '<div class="mapLegendRow"><span class="mapLegendSwatch" style="background:' + col + '"></span>'
            + kmMapPtName(pt) + ' — ' + d.ptCounts[pt].toLocaleString() + '</div>';
    }).join('');
    kmMapApplyLegendVisibility();
}
function kmMapApplyLegendVisibility() {
    var el = document.getElementById('mapLegend'); if (!el) return;
    el.style.display = kmMapState.layers.legend ? 'block' : 'none';
    el.style.fontSize = kmMapState.legendSize + 'px';
}

// ---------------------------------------------------------------------------
// Enemy Zones on-map legend (v1.279, Matthew 2026-12-04): while the
// Enemy Zones layer is ON, a small legend sits on the LEFT side of
// the map, stacked ABOVE the county info panel, listing exactly the
// factions whose per-faction checkbox in the Enemy Zones gear is
// currently checked — horde icon + faction name in the faction's own
// colour, the same presentation as the county panel's Zone line. A
// faction unchecked in the gear drops out of the legend; the layer
// OFF (or every faction unchecked) hides it entirely. Refreshed on
// every layer-toggle and gear-checkbox change, and repositioned
// whenever the county panel opens, closes or resizes, so the two
// never overlap. This is NOT the parcel-type Legend layer above —
// that toggle and its menu-panel legend are untouched.
// ---------------------------------------------------------------------------
function kmMapRefreshZoneLegend() {
    var el = document.getElementById('mapZoneLegend'); if (!el) return;
    if (!kmMapState.layers.zoneHighlight) { el.style.display = 'none'; return; }
    var rows = Object.keys(KM_FACTION_COLORS).filter(function (f) { return kmMapState.zoneTypes[f]; });
    if (!rows.length) { el.style.display = 'none'; return; }
    el.innerHTML = '<button type="button" class="mapZoneLegendClose" onclick="kmMapZoneLegendClose()" aria-label="Turn off Enemy Zones">X</button>'
        + '<div class="mapZoneLegendTitle">Enemy Zones</div>' + rows.map(function (f) {
        return '<div class="mapZoneLegendRow">' + kmMapFactionBannerHtml(f)
            + '<span style="color:' + KM_FACTION_COLORS[f] + '; font-weight:600">' + f + '</span></div>';
    }).join('');
    el.style.display = 'block';
    kmMapPositionZoneLegend();
}
// The legend's own close X (v1.287, Matthew's order): turns the
// Enemy Zones LAYER off — the same state the Layers panel checkbox
// drives, so the persisted pref flips, the panel checkbox follows,
// the legend hides and the zone tints/borders stop rendering.
function kmMapZoneLegendClose() {
    if (!kmMapState.layers.zoneHighlight) return;
    kmMapState.layers.zoneHighlight = false;
    kmMapStorePref('KmMapLayer_zoneHighlight', '0');
    var cb = document.querySelector('#mapLayerBar input[data-layer="zoneHighlight"]');
    if (cb) cb.checked = false;
    kmMapRefreshZoneLegend();
    kmMapState.scene = null; // layer set changed: scene cache is stale
    kmMapRender();
}
function kmMapPositionZoneLegend() {
    var el = document.getElementById('mapZoneLegend'); if (!el || el.style.display === 'none') return;
    var info = document.getElementById('mapInfoPanel');
    var bottom = 8;
    if (info && info.style.display !== 'none' && info.offsetHeight > 0) bottom = info.offsetHeight + 16;
    el.style.bottom = bottom + 'px';
}

// ---------------------------------------------------------------------------
// Interaction: pan / zoom / pinch / tap
// ---------------------------------------------------------------------------
function kmMapWireCanvas() {
    var cv = kmMapCanvas();
    var pointers = {};
    var dragDist = 0, lastPinch = 0;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', function (e) {
        pointers[e.pointerId] = [e.offsetX, e.offsetY];
        dragDist = 0;
        cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', function (e) {
        if (!pointers[e.pointerId]) return;
        var prev = pointers[e.pointerId];
        pointers[e.pointerId] = [e.offsetX, e.offsetY];
        var ids = Object.keys(pointers);
        if (ids.length === 2) {
            var a = pointers[ids[0]], b = pointers[ids[1]];
            var dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
            if (lastPinch > 0) kmMapZoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dist / lastPinch);
            lastPinch = dist;
            dragDist += 10;
            kmMapHideParcelPopup(); // a real drag/pinch dismisses the parcel popup
            return;
        }
        var dx = e.offsetX - prev[0], dy = e.offsetY - prev[1];
        dragDist += Math.abs(dx) + Math.abs(dy);
        if (dragDist > 6) kmMapHideParcelPopup(); // panning dismisses the parcel popup
        if (dx || dy) {
            kmMapState.view.cx -= dx / kmMapState.view.scale;
            kmMapState.view.cy += dy / kmMapState.view.scale;
            kmMapRender();
        }
    });
    var endPointer = function (e) {
        var wasTap = dragDist < 6 && pointers[e.pointerId];
        delete pointers[e.pointerId];
        if (Object.keys(pointers).length < 2) lastPinch = 0;
        if (wasTap) kmMapHandleTap(e.offsetX, e.offsetY);
        else kmMapScheduleSettle(120);
    };
    cv.addEventListener('pointerup', endPointer);
    cv.addEventListener('pointercancel', function (e) { delete pointers[e.pointerId]; lastPinch = 0; kmMapScheduleSettle(120); });
    cv.addEventListener('wheel', function (e) {
        e.preventDefault();
        kmMapHideParcelPopup(); // zooming dismisses the parcel popup
        kmMapZoomAt(e.offsetX, e.offsetY, e.deltaY < 0 ? 1.12 : 1 / 1.12);
        kmMapScheduleSettle(200);
    }, { passive: false });
    window.addEventListener('resize', function () { kmMapResize(); kmMapRender(); });
}

function kmMapZoomAt(sx, sy, factor) {
    var before = kmMapScreenToWorld(sx, sy);
    kmMapState.view.scale = Math.min(2.5, Math.max(0.002, kmMapState.view.scale * factor));
    var after = kmMapScreenToWorld(sx, sy);
    kmMapState.view.cx += before[0] - after[0];
    kmMapState.view.cy += before[1] - after[1];
    kmMapRender();
}

function kmMapHandleTap(sx, sy) {
    var d = kmMapState.datasets[kmMapState.currentId]; if (!d) return;
    var wpt = kmMapScreenToWorld(sx, sy);
    // Parcel hit wins when hexes are big enough to tap deliberately.
    if (kmMapState.layers.parcels && kmMapState.view.scale * 260 >= 5) {
        var pi = kmMapHitParcel(d, wpt[0], wpt[1]);
        if (pi >= 0) { kmMapShowParcelInfo(d, pi); return; }
    }
    var ci = kmMapHitCounty(d, wpt[0], wpt[1]);
    if (ci >= 0) kmMapShowCountyInfo(d, ci);
    else kmMapHideInfo();
}

function kmMapPointInPoly(wx, wy, flat) {
    var inside = false;
    for (var i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
        var xi = flat[i], yi = flat[i + 1], xj = flat[j], yj = flat[j + 1];
        if (((yi > wy) !== (yj > wy)) && (wx < (xj - xi) * (wy - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
}

function kmMapHitCounty(d, wx, wy) {
    for (var i = 0; i < d.counties.length; i++) {
        var bb = d.countyBbox[i];
        if (wx < bb[0] || wx > bb[2] || wy < bb[1] || wy > bb[3]) continue;
        if (kmMapPointInPoly(wx, wy, d.counties[i].poly)) return i;
    }
    return -1;
}

function kmMapHitParcel(d, wx, wy) {
    var meta = d.parcels.meta, corners = d.parcels.corners, starts = d.parcels.cornerStart;
    var cellX = Math.floor(wx / 300), cellY = Math.floor(wy / 300);
    var best = -1, bestDist = 1e18;
    for (var gx = cellX - 1; gx <= cellX + 1; gx++) for (var gy = cellY - 1; gy <= cellY + 1; gy++) {
        var list = d.parcelGrid[gx + ',' + gy]; if (!list) continue;
        for (var n = 0; n < list.length; n++) {
            var pi = list[n], px = meta[pi * 4], py = meta[pi * 4 + 1];
            var flat = [];
            for (var k = starts[pi]; k < starts[pi + 1]; k += 2) flat.push(px + corners[k], py + corners[k + 1]);
            if (kmMapPointInPoly(wx, wy, flat)) {
                var dd = (px - wx) * (px - wx) + (py - wy) * (py - wy);
                if (dd < bestDist) { bestDist = dd; best = pi; }
            }
        }
    }
    return best;
}

// ---------------------------------------------------------------------------
// Info panel
// ---------------------------------------------------------------------------
// The county block: shown for EVERY selection (county tap or parcel
// tap). The county name is rendered in the county highlight's yellow;
// a selected parcel adds its own section below in the parcel
// highlight's neon blue, so the two read apart at a glance.
function kmMapCountyInfoHtml(d, ci) {
    var c = d.counties[ci], st = d.countyStats[ci];
    return '<div class="mapInfoTitle" style="color:#ffe97a">' + c.n + (c.c ? ' <span class="mapCapitalBadge">State capital</span>' : '')
        + '</div><div class="mapInfoRow">Parcels: ' + st.total.toLocaleString() + '</div>'
        + kmMapCountyExtrasHtml(d, ci);
}
// Per-county field data, keyed PER MAP + county name in the
// KmCountyNotes store (scripties/countyNotes.js): for Continent 3/6 it
// holds Matthew's HANDMADE map ore data (joined by county name and
// labelled as such in the panel); for Continent 7 it holds the data
// read from Matthew's ZONE MAPS (faction zone, level band, ores —
// only fields that could be read confidently are present). Shape:
// { faction, band, ores: [...], troops: [...], wars: [...] }. Nothing
// renders while no data exists for the county — no empty placeholder
// rows.
function kmMapCountyExtrasHtml(d, ci) {
    var store = (typeof KmCountyNotes !== 'undefined' && KmCountyNotes) ? KmCountyNotes[kmMapState.currentId] : null;
    var ex = store && store.counties[d.counties[ci].n];
    if (!ex) return '';
    // The "From …:" heading prints only when the store carries a
    // label — the zone-data store's label is null (Matthew, 2026-12-04:
    // no "From Matthew's zone maps:" line over the Zone/Levels/Ore
    // rows); the handmade-map store keeps its label.
    var out = store.label
        ? '<div class="mapInfoRow" style="opacity:0.75; font-style:italic">From ' + store.label + ':</div>'
        : '';
    if (ex.faction) {
        // The Zone value is coloured with its faction's own colour
        // (v1.243, Matthew): Graveborn light blue, Cinderbones red,
        // Ga'shari purple — shades chosen to stay readable on the
        // panel's dark background.
        var fc = KM_FACTION_COLORS[ex.faction];
        out += '<div class="mapInfoRow">Zone: ' + kmMapFactionBannerHtml(ex.faction) + (fc
            ? '<span style="color:' + fc + '; font-weight:600">' + ex.faction + '</span>'
            : ex.faction) + '</div>';
    }
    if (ex.band) out += '<div class="mapInfoRow">Levels: ' + kmMapBandHtml(ex.band) + '</div>';
    // The Ore row carries the resource icon beside the name (Matthew,
    // 2026-12-04) — the same icon assets as the Ores layer.
    if (ex.ores && ex.ores.length) out += '<div class="mapInfoRow">Ore: ' + kmMapOreRowHtml(ex.ores, ex.faction) + '</div>';
    [['troops', 'Troops'], ['wars', 'Wars']].forEach(function (pair) {
        var v = ex[pair[0]];
        if (v && v.length) out += '<div class="mapInfoRow">' + pair[1] + ': ' + [].concat(v).join(', ') + '</div>';
    });
    return out;
}
function kmMapShowCountyInfo(d, ci) {
    kmMapHideParcelPopup();
    kmMapState.selected = ci;
    kmMapState.selectedParcel = -1;
    kmMapShowInfo(kmMapCountyInfoHtml(d, ci));
}
// v1.244 (Matthew, 2026-12-04): the parcel details live in their OWN
// small floating popup anchored under the tapped parcel — the county
// panel (bottom-left) shows county info only.
function kmMapShowParcelInfo(d, pi) {
    var meta = d.parcels.meta;
    var ci = meta[pi * 4 + 3];
    kmMapState.selected = ci;
    kmMapState.selectedParcel = pi;
    kmMapShowInfo(kmMapCountyInfoHtml(d, ci));
    kmMapShowParcelPopup(d, pi);
}
function kmMapShowParcelPopup(d, pi) {
    var el = document.getElementById('mapParcelPopup');
    if (!el) return;
    var meta = d.parcels.meta;
    var pt = meta[pi * 4 + 2], ci = meta[pi * 4 + 3];
    var html = '<div class="mapParcelPopupTitle">' + kmMapPtName(pt) + '</div>';
    var stats = KM_PT_INFO[pt];
    if (stats) {
        html += stats.map(function (line) {
            return '<div class="mapInfoRow mapParcelStat">' + line + '</div>';
        }).join('');
    }
    // Ore (pt 5) and Mine hub (pt 4) parcels name the county's ore,
    // with its resource icon (Matthew, 2026-12-04) — from the same
    // notes data that drives the Ores layer. No known ore, no line.
    if (pt === 4 || pt === 5) {
        var ores = kmMapCountyOres(kmMapState.currentId, d.counties[ci].n);
        if (ores.length) html += '<div class="mapInfoRow mapParcelOre">' + kmMapOreRowHtml(ores, kmMapCountyFaction(kmMapState.currentId, d.counties[ci].n)) + '</div>';
    }
    el.innerHTML = html;
    el.style.display = 'block';
    kmMapPositionParcelPopup(d, pi);
}
function kmMapPositionParcelPopup(d, pi) {
    var el = document.getElementById('mapParcelPopup');
    var wrap = document.getElementById('mapCanvasWrap');
    if (!el || !wrap || el.style.display === 'none') return;
    var meta = d.parcels.meta;
    var s = kmMapWorldToScreen(meta[pi * 4], meta[pi * 4 + 1]);
    var hexH = (d.parcelHexW || 500) * kmMapState.view.scale;
    var pw = el.offsetWidth, ph = el.offsetHeight;
    var wrapW = wrap.clientWidth, wrapH = wrap.clientHeight;
    var left = Math.max(8, Math.min(wrapW - pw - 8, s[0] - pw / 2));
    // Under the parcel; flips ABOVE it near the bottom edge so the
    // popup always stays fully on screen.
    var top = s[1] + hexH * 0.55 + 8;
    if (top + ph > wrapH - 6) top = s[1] - hexH * 0.55 - 8 - ph;
    top = Math.max(6, Math.min(wrapH - ph - 6, top));
    el.style.left = left + 'px';
    el.style.top = top + 'px';
}
function kmMapHideParcelPopup() {
    var el = document.getElementById('mapParcelPopup');
    if (el) el.style.display = 'none';
    if (kmMapState.selectedParcel !== -1) { kmMapState.selectedParcel = -1; kmMapPaint(); }
}
function kmMapShowInfo(html) {
    var p = document.getElementById('mapInfoPanel');
    p.innerHTML = html + '<button type="button" class="mapInfoClose" onclick="kmMapHideInfo()">X</button>';
    p.style.display = 'block';
    kmMapPaint();
    kmMapPositionMenuPanel();
    kmMapPositionZoneLegend();
}
function kmMapHideInfo() {
    var p = document.getElementById('mapInfoPanel');
    if (p) p.style.display = 'none';
    var pp = document.getElementById('mapParcelPopup');
    if (pp) pp.style.display = 'none';
    if (kmMapState.selected !== -1 || kmMapState.selectedParcel !== -1) {
        kmMapState.selected = -1; kmMapState.selectedParcel = -1; kmMapPaint();
    }
    kmMapPositionMenuPanel();
    kmMapPositionZoneLegend();
}
function kmMapShowLoading(msg) {
    var el = document.getElementById('mapLoading');
    if (el) { el.textContent = msg; el.style.display = 'block'; }
}
function kmMapHideLoading() {
    var el = document.getElementById('mapLoading');
    if (el) el.style.display = 'none';
}

// Debug/testing handle (used by the kmh harness; harmless in production).
window.__kmMap = {
    state: kmMapState,
    tileIcons: kmMapTileIcons,
    namedIcons: kmMapNamedIcons,
    oreIcons: kmMapOreIcons,
    mineIcons: kmMapMineIcons,
    spokeIcons: kmMapSpokeIcons,
    spokeIcon: function (ci) {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? kmMapSpokeIcon(d, ci) : null;
    },
    countySpokeOre: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.countySpokeOre : null;
    },
    spokeAngle: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.spokeAngle : null;
    },
    mineHubIcon: function (ci) {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? kmMapMineHubIcon(d, ci) : null;
    },
    countyMineOre: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.countyMineOre : null;
    },
    gatePairs: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.gatePairs : null;
    },
    gatePairOf: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.gatePairOf : null;
    },
    ridgeSegs: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.ridgeSegs : null;
    },
    wallSegs: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.wallSegs : null;
    },
    wallTowers: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.wallTowers : null;
    },
    wallRunCount: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.wallRunCount : null;
    },
    // v1.290's blocking-type border structures are GONE in v1.291
    // (the dead-band rule replaced them); the old accessors stay as
    // aliases/null so stale probes fail loudly instead of reading a
    // structure that no longer exists.
    ridgePairs: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.ridgeSegs : null;
    },
    wallSegments: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.wallSegs : null;
    },
    borderCovered: function () {
        return null;
    },
    parcelSize: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? d.parcelSize : null;
    },
    overflowFactor: 2,
    mineOverflowFactor: KM_MINE_OVERFLOW_FACTOR,
    subjectFit: function (icon, parcelIdx) {
        var d = kmMapState.datasets[kmMapState.currentId];
        return d ? kmMapSubjectFit(icon, d, parcelIdx) : 1;
    },
    oreIconsVisible: function (scale) {
        var d = kmMapState.datasets[kmMapState.currentId];
        var cv = kmMapCanvas();
        return kmMapOreIconsVisible(scale, d ? kmMapFittedScale(d, cv.clientWidth, cv.clientHeight) : 0);
    },
    oreIconSize: function (scale, sizeWorld, viewW) {
        var d = kmMapState.datasets[kmMapState.currentId];
        var cv = kmMapCanvas();
        return kmMapOreIconSize(scale, d ? d.parcelHexW : 500, sizeWorld, d ? kmMapFittedScale(d, cv.clientWidth, cv.clientHeight) : 0, viewW === undefined ? cv.clientWidth : viewW);
    },
    oreDotPxForWidth: kmMapOreDotPx,
    fittedScale: function () {
        var d = kmMapState.datasets[kmMapState.currentId];
        var cv = kmMapCanvas();
        return d ? kmMapFittedScale(d, cv.clientWidth, cv.clientHeight) : 0;
    },
    oreIconPx: kmMapOreIconPx,
    oreIconBand: [KM_ORE_ICON_MIN_PX, KM_ORE_ICON_MAX_PX],
    levelColor: kmMapLevelColor,
    bandHtml: kmMapBandHtml,
    oreDisplayName: kmMapOreDisplayName,
    oreBaseName: kmMapOreBaseName,
    oreIconUrl: kmMapOreIconUrl,
    oreTypeOn: kmMapOreTypeOn,
    oreTypeList: KM_ORE_TYPES,
    oreTypePrefKey: kmMapOreTypePrefKey,
    oreIsRich: kmMapOreIsRich,
    countyFaction: kmMapCountyFaction,
    countyBand: kmMapCountyBand,
    bandUpper: kmMapBandUpper,
    zoneFillStyle: kmMapZoneFillStyle,
    oreDotScale: KM_ORE_ICON_DOT_SCALE,
    oreDotPx: KM_ORE_ICON_DOT_PX,
    oreDotRefW: KM_ORE_ICON_DOT_REF_W,
    oreDotMinPx: KM_ORE_ICON_DOT_MIN_PX,
    oreCrossoverScale: KM_ORE_ICON_CLUSTER_SCALE,
    factionColors: KM_FACTION_COLORS,
    blockingTypes: KM_PT_BLOCKING,
    biomeOfCounty: kmMapBiomeOfCounty,
    switchMap: kmMapSwitch,
    worldToScreen: kmMapWorldToScreen,
    screenToWorld: kmMapScreenToWorld,
    hitCounty: kmMapHitCounty,
    render: kmMapRender,
    invalidate: function () { kmMapState.scene = null; },
};
