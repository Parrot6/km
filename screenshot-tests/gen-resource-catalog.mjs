// Generates scripties/resourceCatalog.js — the My Resources catalog —
// from data/gamedata/materials.json (the game's Resources-screen menus).
//
//   node screenshot-tests/gen-resource-catalog.mjs
//
// The game's Resources screen lists each section's materials sorted by
// menuOrder (a missing menuOrder sorts first). Each catalog item
// carries the store key the app already uses (Common Sulphur, Noble XP,
// ...) where one exists, otherwise the game's own name, plus the tile
// rarity colour and a "look" id: items that share art AND tile colour
// cannot be told apart by their picture (the six Mysterious Ores), so
// only their position identifies them.
//
// positional: true on a section means its live order was checked
// against a real screenshot, so a tile's position under the section
// header identifies it. Sections not yet checked identify tiles by
// art only. Items in a tie group (several items share one menuOrder —
// the game's tie order is not in the data) are pos: false: their slot
// count is known, their order is not, so they need art.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mats = JSON.parse(fs.readFileSync(path.join(root, 'data/gamedata/materials.json'), 'utf8'));

const SECTIONS = [
    { name: 'Currencies', menu: 'mnu.rss.cur', positional: false },
    { name: 'Materials', menu: 'mnu.rss.mat', positional: false },
    { name: 'Mined Resources', menu: 'mnu.rss.min', positional: true },
    { name: 'Noble Trait Resources', menu: 'mnu.rss.trait', positional: true },
    { name: 'Temporary Resources', menu: 'mnu.rss.season', positional: false },
    { name: 'Quest Crafting Materials', menu: 'mnu.rss.qst', positional: false },
    { name: 'Crafting Materials', menu: 'mnu.tree.cr.mat', positional: false },
];

// The app's existing stock keys (data.js resourceToImage, the Building
// Cost Calculator) for game ids — saved stock stays readable.
const KEY_ALIASES = {
    'mat.elite.xp.g': 'Noble XP',
    'mat.mineral.b.1': 'Common Sulphur', 'mat.mineral.b.2': 'Uncommon Sulphur',
    'mat.mineral.b.3': 'Rare Sulphur', 'mat.mineral.b.raw': 'Sulphur Ore',
    'mat.feb2024.invasiontower': 'Enchanted Materials',
    'mat.ally.bld.1': 'Brick', 'mat.ally.bld.2': 'Block', 'mat.ally.bld.3': 'Slab',
};

// Live-game items the extraction (v49.11.0) does not have, placed
// where the live screen shows them. Checked against the player's
// screenshot of 2026-12-11: a purple gold-nugget tile sits between
// the Orc and Undead hoards.
const LIVE_INSERTS = {
    'mat.hoard.orc.raw': [{ id: 'live.hoard.goldnugget', key: 'Unlisted Treasure', bgSprite: 'crafting_bg_epic', sprite: 'live_gold_nugget' }],
};

// Stock keys the calculators need that have no material record
// (base resources): listed in Currencies, entered by hand.
const MANUAL = {
    'Currencies': ['Silver', 'Stone', 'Wood', 'Food', 'Gold'],
    'Materials': ['Dungeon Key', 'Dragon Egg'],
};

const TIER_COLOUR = {
    crafting_bg_common: 'tan', crafting_bg_uncommon: 'green', crafting_bg_rare: 'blue',
    crafting_bg_epic: 'purple', crafting_bg_legendary: 'orange',
    'art.bg.mat.t1': 'tan', 'art.bg.mat.t2': 'green', 'art.bg.mat.t3': 'blue',
    'art.bg.mat.t4': 'purple', 'art.bg.mat.t5': 'orange',
};

// App art for an item, where the app has it: the game's own trait
// token art (Icons/icon_lg_traits_*_mRes.png — also used to identify
// those tokens), else the icon data.js already maps the key to.
const dataJs = fs.readFileSync(path.join(root, 'scripties/data.js'), 'utf8');
const r2i = {};
const r2iBlock = dataJs.slice(dataJs.indexOf('var resourceToImage'), dataJs.indexOf('}', dataJs.indexOf('var resourceToImage')));
for (const mm of r2iBlock.matchAll(/'([^']+)':\s*'([^']+)'/g)) r2i[mm[1]] = mm[2];
r2i['Champion XP'] = 'Icons/Champion_XP.webp';
function appIcon(m, key) {
    const sp = m.sprite || '';
    if (sp.startsWith('icon_lg_traits_')) {
        const f = 'Icons/' + sp.replace(/_min$/, '_mineral') + '_mRes.png';
        if (fs.existsSync(path.join(root, 'assets', f))) return f;
    }
    return r2i[key] || null;
}

const out = [];
for (const sec of SECTIONS) {
    const rows = mats.filter(m => m.menu === sec.menu && !m.del && !m.isHidden);
    rows.sort((a, b) => (a.menuOrder ?? 0) - (b.menuOrder ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const orderCount = {};
    rows.forEach(m => { const o = m.menuOrder ?? 0; orderCount[o] = (orderCount[o] || 0) + 1; });
    const items = [];
    const push = (m, extra) => {
        const bg = m.bgSprite || m.bgArtId || null;
        const item = Object.assign({
            id: m.id,
            key: KEY_ALIASES[m.id] || m.key || m.locName,
            colour: TIER_COLOUR[bg] || 'none',
            look: (m.sprite || m.id) + '|' + (TIER_COLOUR[bg] || 'none'),
        }, extra);
        const icon = appIcon(m, item.key);
        if (icon) item.icon = icon;
        items.push(item);
    };
    for (const m of rows) {
        push(m, { pos: orderCount[m.menuOrder ?? 0] === 1 });
        (LIVE_INSERTS[m.id] || []).forEach(x => push(x, { pos: true }));
    }
    out.push({ name: sec.name, positional: sec.positional, items,
        manual: MANUAL[sec.name] || [] });
}

// Looks shared by more than one item in a section are ambiguous.
for (const sec of out) {
    const n = {};
    sec.items.forEach(i => { n[i.look] = (n[i.look] || 0) + 1; });
    sec.items.forEach(i => { if (n[i.look] < 2) delete i.look; });
}

const banner = `// My Resources catalog — GENERATED by screenshot-tests/gen-resource-catalog.mjs
// from data/gamedata/materials.json. Do not hand-edit; re-run the generator.
// sections[]: the game's Resources screen, top to bottom. items[] in screen
// order. key = stock key; colour = tile rarity colour; pos = the item's
// position identifies it (false inside a menuOrder tie); look = shared by
// items whose picture is identical (only position tells them apart).
`;
const lines = ['var ResourceCatalog = { sections: ['];
out.forEach((sec, si) => {
    lines.push(' { name: ' + JSON.stringify(sec.name) + ', positional: ' + sec.positional +
        ', manual: ' + JSON.stringify(sec.manual) + ', items: [');
    sec.items.forEach((it, ii) => lines.push('  ' + JSON.stringify(it) + (ii < sec.items.length - 1 ? ',' : '')));
    lines.push(' ] }' + (si < out.length - 1 ? ',' : ''));
});
lines.push('] };');
const js = banner + lines.join('\n') + '\n';
fs.writeFileSync(path.join(root, 'scripties/resourceCatalog.js'), js);
console.log(out.map(s => s.name + ': ' + s.items.length).join('\n'));
