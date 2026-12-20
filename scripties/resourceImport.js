// My Resources — the player's on-hand stock, read from screenshots of
// the game's Resources screen.
//
// The game's Resources screen is one scrollable list of sections
// (Currencies, Materials, Mined Resources, Noble Trait Resources, ...),
// each a 4-column grid of icon tiles with a count beside each tile.
// The tile's background colour is its rarity (tan / green / blue /
// purple / orange); trait tokens are round badges instead of tiles.
//
// How a screenshot is read:
// 1. GRID. The tile column comb (4 columns, pitch 0.2 x width) is fitted
//    to the screenshot; tile rows are the runs where the comb's first
//    column is tile-coloured for a tile's height. Section headers are
//    found by their full-width underline and OCR'd. Everything scales
//    with the screenshot width, so any phone resolution works.
// 2. WHICH RESOURCE, from two kinds of evidence:
//    - ART: each tile is compared with real game tiles (the atlas,
//      assets/Images/resourceAtlas.png, cut from players' screenshots by
//      screenshot-tests/resources/build-atlas.mjs, plus tiles this
//      browser learned from earlier imports) and the trait tokens with
//      the game's own trait art.
//    - POSITION: the game lists each section in its data order
//      (scripties/resourceCatalog.js, generated from the game data), so
//      in a section whose live order has been checked, a tile's place
//      under the header names it. A position is only trusted when the
//      tile's rarity colour agrees with the catalog.
//    Items that look identical (the six Mysterious Ores) are only ever
//    named by position.
// 3. HOW MANY: OCR of the count text beside each tile (the armies
//    importer's dual-read arbitration). k/m values are flagged
//    approximate.
// Nothing is saved until the player reviews the import.
//
// Store: localStorage['MyResources'] = { key: { qty, approx, updatedAt } }
// (synced by kmSync). Learned tile pictures: localStorage
// ['MyResourcesIcons'] = { key: dataURL } (this browser only).

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

var ResourceSections = (typeof ResourceCatalog !== 'undefined')
    ? ResourceCatalog.sections.map(function (s) { return s.name; })
    : ['Currencies', 'Materials', 'Mined Resources', 'Noble Trait Resources',
        'Temporary Resources', 'Quest Crafting Materials', 'Crafting Materials'];

function resourceSection(name) {
    if (typeof ResourceCatalog === 'undefined') return null;
    for (var i = 0; i < ResourceCatalog.sections.length; i++) {
        if (ResourceCatalog.sections[i].name === name) return ResourceCatalog.sections[i];
    }
    return null;
}

var _resourceItemByKey = null, _resourceItemById = null;
function resourceIndexCatalog() {
    if (_resourceItemByKey) return;
    _resourceItemByKey = {}; _resourceItemById = {};
    if (typeof ResourceCatalog === 'undefined') return;
    ResourceCatalog.sections.forEach(function (sec) {
        sec.items.forEach(function (it, idx) {
            var entry = { item: it, section: sec.name, index: idx };
            _resourceItemByKey[it.key] = entry;
            _resourceItemById[it.id] = entry;
        });
        sec.manual.forEach(function (key) {
            if (!_resourceItemByKey[key]) {
                _resourceItemByKey[key] = { item: { key: key, colour: 'none', manual: true }, section: sec.name, index: -1 };
            }
        });
    });
}
function resourceItemForKey(key) { resourceIndexCatalog(); return _resourceItemByKey[key] || null; }

function resourceLearnedIcons() {
    try { return JSON.parse(localStorage['MyResourcesIcons'] || '{}') || {}; } catch (e) { return {}; }
}

// Picture for a stock key: a learned game tile, else the atlas tile,
// else the app's icon. Returns {src} or {atlas: index} or null.
function resourceArtForKey(key) {
    var entry = resourceItemForKey(key);
    // The game's own clean icon (scripties/resourceIcons.js) beats both the
    // tile pictures learned from the player's screenshots and the
    // screenshot-captured atlas tile for display. Those still drive
    // screenshot matching, and a learned picture still shows for a
    // resource the game icons don't cover.
    if (entry && entry.item.id && typeof ResourceIconsById !== 'undefined' && ResourceIconsById[entry.item.id]) {
        return { src: BaseUrl('assets/' + ResourceIconsById[entry.item.id]) };
    }
    var learned = resourceLearnedIcons();
    if (learned[key]) return { src: learned[key] };
    if (entry && entry.item.id && typeof ResourceAtlas !== 'undefined') {
        var ai = ResourceAtlas.ids.indexOf(entry.item.id);
        if (ai >= 0) return { atlas: ai };
    }
    var icon = resourceIconForKey(key);
    return icon ? { src: BaseUrl('assets/' + icon) } : null;
}

function resourceIconForKey(key) {
    var entry = resourceItemForKey(key);
    if (entry && entry.item.id && typeof ResourceIconsById !== 'undefined' && ResourceIconsById[entry.item.id]) return ResourceIconsById[entry.item.id];
    if (entry && entry.item.icon) return entry.item.icon;
    if (typeof resourceToImage !== 'undefined' && resourceToImage[key]) return resourceToImage[key];
    if (typeof tradeResourceImage !== 'undefined' && tradeResourceImage[key]) return tradeResourceImage[key];
    return null;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

function loadMyResources() {
    try {
        var parsed = JSON.parse(localStorage['MyResources'] || '{}');
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
        return {};
    }
}

function saveMyResources(store) {
    localStorage['MyResources'] = JSON.stringify(store);
    // Mirror quantities into the Trading Post's flat Resources store for
    // the keys it carries, so its resource panel never disagrees.
    if (typeof resourceToImage !== 'undefined') {
        try {
            var flat = JSON.parse(localStorage['Resources'] || '{}');
            var changed = false;
            Object.keys(store).forEach(function (key) {
                if (resourceToImage[key] && flat[key] !== store[key].qty) {
                    flat[key] = store[key].qty;
                    changed = true;
                }
            });
            if (changed) localStorage['Resources'] = JSON.stringify(flat);
        } catch (e) { /* mirror is best-effort */ }
    }
    if (window.kmSync && typeof kmSync.notifyDirty === 'function') kmSync.notifyDirty();
}

// {qty, approx} for a stock key, or null when never recorded.
function resourceStockFor(key) {
    var store = loadMyResources();
    var entry = store[key];
    if (!entry || typeof entry.qty !== 'number') return null;
    return entry;
}

// Building Cost Calculator totals are keyed by display name; research
// totals by game resource id. Both resolve to stock keys here.
var ResourceBuildingAliases = {
    'EnchantedMaterials': 'Enchanted Materials',
    'DungeonKey': 'Dungeon Key',
    'DragonEgg': 'Dragon Egg'
};
function resourceStockKeyForBuilding(displayKey) {
    return ResourceBuildingAliases[displayKey] || displayKey;
}
function resourceStockKeyForResearch(resId) {
    if (resId === 'wood') return 'Wood';
    resourceIndexCatalog();
    var entry = _resourceItemById[resId];
    return entry ? entry.item.key : null;
}

function resourceFmtQty(n) {
    return (Math.round(n * 100) / 100).toLocaleString('en-US');
}

// The game's own short form: 4419, 34.3k, 81.0k, 1.49m, 16.30m.
function resourceFmtShort(n) {
    if (n == null || isNaN(n)) return '';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'm';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
    return String(Math.round(n));
}

// One "have / shortfall" fragment used by both calculator integrations.
// Returns '' when no stock is recorded for the key.
function resourceStockHtml(key, need) {
    var stock = resourceStockFor(key);
    if (!stock) return '';
    var have = stock.qty;
    var approxMark = stock.approx ? '&asymp;' : '';
    if (have >= need) {
        return '<span class="resStockOk">have ' + approxMark + resourceFmtQty(have) + ' &#10003;</span>';
    }
    return '<span class="resStockHave">have ' + approxMark + resourceFmtQty(have) + '</span> ' +
        '<span class="resStockShort">short ' + resourceFmtQty(need - have) + '</span>';
}

// ---------------------------------------------------------------------------
// Pixels
// ---------------------------------------------------------------------------

var RESOURCE_MATCH_SIZE = 32;

function resourceLoadImage(src) {
    return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = src;
    });
}

function resourceCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}

// A square region of a canvas/image scaled to size x size, as a
// Float32Array of RGB values.
function resourceSample(source, x, y, s, size) {
    var c = resourceCanvas(size, size);
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, x, y, s, s, 0, 0, size, size);
    var d = ctx.getImageData(0, 0, size, size).data;
    var out = new Float32Array(size * size * 3);
    for (var i = 0, j = 0; i < d.length; i += 4) {
        out[j++] = d[i]; out[j++] = d[i + 1]; out[j++] = d[i + 2];
    }
    return out;
}

// Pearson correlation of two equal-length RGB vectors (one global
// mean, so colour differences count, not just shape).
function resourceCorr(a, b) {
    var n = a.length, ma = 0, mb = 0, i;
    for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
    ma /= n; mb /= n;
    var num = 0, va = 0, vb = 0;
    for (i = 0; i < n; i++) {
        var da = a[i] - ma, db = b[i] - mb;
        num += da * db; va += da * da; vb += db * db;
    }
    var den = Math.sqrt(va * vb);
    return den > 1e-6 ? num / den : 0;
}

// Panel background: the screen's dark blues (tile, badge and text
// pixels are everything else).
function resourceIsPanel(r, g, b) {
    return r < 75 && b > r + 35;
}

// Rarity colour of one pixel.
function resourcePixelColour(r, g, b) {
    if (resourceIsPanel(r, g, b)) return 'none';
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx === mn) return 'grey';
    var s = (mx - mn) / mx, h;
    if (mx === r) h = 60 * (((g - b) / (mx - mn)) % 6);
    else if (mx === g) h = 60 * ((b - r) / (mx - mn) + 2);
    else h = 60 * ((r - g) / (mx - mn) + 4);
    if (h < 0) h += 360;
    if (h >= 15 && h <= 60) return s > 0.55 ? 'orange' : 'tan';
    if (h >= 90 && h <= 170) return 'green';
    if (h >= 180 && h <= 235) return 'blue';
    if (h >= 240 && h <= 320) return 'purple';
    return 'other';
}

// ---------------------------------------------------------------------------
// Grid detection
// ---------------------------------------------------------------------------

// Find the tile grid and section underlines in a screenshot canvas.
// Returns { W, H, tile, cols: [x], rows: [{top, bottom, cy}], lines: [y], fg, data }.
function resourceDetectGrid(canvas) {
    var W = canvas.width, H = canvas.height;
    var data = canvas.getContext('2d').getImageData(0, 0, W, H).data;
    var fg = new Uint8Array(W * H), bright = new Uint8Array(W * H);
    for (var p = 0, q = 0; q < W * H; p += 4, q++) {
        var r = data[p], g = data[p + 1], b = data[p + 2];
        fg[q] = resourceIsPanel(r, g, b) ? 0 : 1;
        bright[q] = (r + g + b > 420) ? 1 : 0;
    }
    // Section underlines: thin rows bright across most of the panel.
    var groups = [];
    var lx0 = Math.round(0.06 * W), lx1 = Math.round(0.80 * W);
    var group = null;
    for (var y = 0; y < H; y++) {
        var cnt = 0;
        for (var x = lx0; x < lx1; x++) cnt += bright[y * W + x];
        if (cnt > 0.85 * (lx1 - lx0)) {
            if (group && y - group[1] <= 3) group[1] = y;
            else { group = [y, y]; groups.push(group); }
        }
    }
    var lines = groups.filter(function (l) { return l[1] - l[0] <= Math.max(3, 0.008 * W); })
        .map(function (l) { return l[0]; });

    // Column comb.
    var tile = Math.round(0.0815 * W), pitch = 0.2003 * W;
    var colProj = new Float64Array(W);
    for (var yy = 0; yy < H; yy++) {
        var base = yy * W;
        for (var xx = 0; xx < W; xx++) colProj[xx] += fg[base + xx];
    }
    var bestOff = Math.round(0.0407 * W), bestScore = -1;
    for (var off = Math.round(0.02 * W); off <= Math.round(0.07 * W); off++) {
        var sc = 0;
        for (var k = 0; k < 4; k++) {
            var tx = off + Math.round(k * pitch);
            for (var px = tx; px < tx + tile && px < W; px++) sc += colProj[px];
        }
        if (sc > bestScore) { bestScore = sc; bestOff = off; }
    }
    var cols = [0, 1, 2, 3].map(function (k) { return bestOff + Math.round(k * pitch); });

    // Rows: runs where the first column's tile edges (or its centre, for
    // round badges) are tile-coloured.
    var c0 = cols[0];
    var e1a = c0 + Math.round(tile * 0.06), e1b = c0 + Math.round(tile * 0.16);
    var e2a = c0 + Math.round(tile * 0.84), e2b = c0 + Math.round(tile * 0.94);
    var cca = c0 + Math.round(tile * 0.30), ccb = c0 + Math.round(tile * 0.70);
    function frac(row, a, b) {
        var n = 0;
        for (var i = a; i < b; i++) n += fg[row * W + i];
        return n / Math.max(1, b - a);
    }
    var runs = [], start = -1;
    for (var ry = 0; ry < H; ry++) {
        var on = Math.max((frac(ry, e1a, e1b) + frac(ry, e2a, e2b)) / 2, frac(ry, cca, ccb)) > 0.6;
        if (on && start < 0) start = ry;
        if (!on && start >= 0) { runs.push([start, ry - 1]); start = -1; }
    }
    if (start >= 0) runs.push([start, H - 1]);
    var merged = [];
    var gapMax = Math.round(0.006 * W);
    runs.forEach(function (r) {
        var last = merged[merged.length - 1];
        if (last && r[0] - last[1] <= gapMax) last[1] = r[1];
        else merged.push([r[0], r[1]]);
    });
    var rows = merged.filter(function (r) {
        var h = r[1] - r[0] + 1;
        return h >= 0.07 * W && h <= 0.095 * W && r[0] > 1 && r[1] < H - 2;
    }).map(function (r) { return { top: r[0], bottom: r[1], cy: (r[0] + r[1]) / 2 }; });

    return { W: W, H: H, tile: tile, cols: cols, rows: rows, lines: lines, fg: fg, data: data };
}

// Cells of the grid, in reading order: {row, col, x, y, s, cy, empty, colour}.
function resourceGridCells(grid) {
    var cells = [];
    var W = grid.W, H = grid.H, s = grid.tile;
    var pts = [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86], [0.5, 0.08], [0.08, 0.5], [0.92, 0.5], [0.5, 0.93]];
    grid.rows.forEach(function (row, ri) {
        grid.cols.forEach(function (x, ci) {
            var y = Math.max(0, Math.min(H - s, Math.round(row.cy - s / 2)));
            var n = 0, on = 0;
            for (var yy = y; yy < y + s; yy += 2) {
                for (var xx = x; xx < x + s && xx < W; xx += 2) { n++; on += grid.fg[yy * W + xx]; }
            }
            var votes = {};
            pts.forEach(function (pt) {
                var px = Math.min(W - 1, Math.round(x + pt[0] * s)), py = Math.round(y + pt[1] * s);
                var i = (py * W + px) * 4;
                var c = resourcePixelColour(grid.data[i], grid.data[i + 1], grid.data[i + 2]);
                votes[c] = (votes[c] || 0) + 1;
            });
            var colour = 'other', best = 0;
            Object.keys(votes).forEach(function (c) { if (votes[c] > best) { best = votes[c]; colour = c; } });
            if (best < 5) colour = 'mixed';
            cells.push({ row: ri, col: ci, x: x, y: y, s: s, cy: row.cy, empty: on / Math.max(1, n) < 0.3, colour: colour });
        });
    });
    return cells;
}

// ---------------------------------------------------------------------------
// Art references
// ---------------------------------------------------------------------------

var _resourceRefsPromise = null;

// [{key, id, look, kind: 'tile'|'badge', vec}] — atlas tiles, learned
// tiles and the trait-token art.
function resourceReferences() {
    if (_resourceRefsPromise) return _resourceRefsPromise;
    _resourceRefsPromise = (async function () {
        resourceIndexCatalog();
        var refs = [];
        var M = RESOURCE_MATCH_SIZE;
        var haveTile = {};
        var learned = resourceLearnedIcons();
        var jobs = Object.keys(learned).map(function (key) {
            return resourceLoadImage(learned[key]).then(function (img) {
                if (!img) return;
                var entry = _resourceItemByKey[key];
                // Round badges (trait tokens) share one laurel frame, so a
                // learned badge would match other badges: those are
                // identified by their trait art only.
                if (!entry || entry.item.colour === 'none') return;
                haveTile[key] = true;
                refs.push({ key: key, id: entry && entry.item.id, look: (entry && entry.item.look) || null, kind: 'tile',
                    vec: resourceSample(img, 0, 0, img.naturalWidth, M) });
            });
        });
        await Promise.all(jobs);
        if (typeof ResourceAtlas !== 'undefined') {
            var atlas = await resourceLoadImage(BaseUrl('assets/' + ResourceAtlas.image));
            if (atlas) {
                ResourceAtlas.ids.forEach(function (id, i) {
                    var entry = _resourceItemById[id];
                    if (!entry || haveTile[entry.item.key]) return;
                    var ax = (i % ResourceAtlas.cols) * ResourceAtlas.size;
                    var ay = Math.floor(i / ResourceAtlas.cols) * ResourceAtlas.size;
                    refs.push({ key: entry.item.key, id: id, look: entry.item.look || null, kind: 'tile',
                        vec: resourceSample(atlas, ax, ay, ResourceAtlas.size, M) });
                });
            }
        }
        // Trait tokens: the game's own badge art. The badge picture is the
        // central 60% of the icon; on the Resources screen it fills the
        // central ~58% of the tile box.
        var badgeJobs = [];
        if (typeof ResourceCatalog !== 'undefined') {
            ResourceCatalog.sections.forEach(function (sec) {
                sec.items.forEach(function (it) {
                    if (!it.icon || it.icon.indexOf('icon_lg_traits_') < 0) return;
                    badgeJobs.push(resourceLoadImage(BaseUrl('assets/' + it.icon)).then(function (img) {
                        if (!img) return;
                        var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h) * 0.6;
                        refs.push({ key: it.key, id: it.id, look: null, kind: 'badge',
                            vec: resourceSample(img, (w - s) / 2, (h - s) / 2, s, 24) });
                    }));
                });
            });
        }
        await Promise.all(badgeJobs);
        return refs;
    })();
    return _resourceRefsPromise;
}

var RESOURCE_TILE_MIN = 0.85, RESOURCE_TILE_MARGIN = 0.03;
var RESOURCE_BADGE_MIN = 0.80, RESOURCE_BADGE_MARGIN = 0.10;

// Best art match for one cell: {key, id, look, score, kind, confident}.
function resourceMatchCell(source, cell, refs) {
    if (!refs.length) return null;
    var tileVec = resourceSample(source, cell.x, cell.y, cell.s, RESOURCE_MATCH_SIZE);
    var badgeVecs = [0.54, 0.58, 0.62].map(function (f) {
        var s = cell.s * f;
        return resourceSample(source, cell.x + (cell.s - s) / 2, cell.y + (cell.s - s) / 2, s, 24);
    });
    var byKey = {};
    refs.forEach(function (ref) {
        var sc;
        if (ref.kind === 'badge') {
            sc = Math.max.apply(null, badgeVecs.map(function (v) { return resourceCorr(v, ref.vec); }));
        } else sc = resourceCorr(tileVec, ref.vec);
        if (!byKey[ref.key] || sc > byKey[ref.key].score) byKey[ref.key] = { ref: ref, score: sc };
    });
    var list = Object.keys(byKey).map(function (k) { return byKey[k]; });
    list.sort(function (a, b) { return b.score - a.score; });
    var top = list[0];
    // The runner-up that is a different picture (same-look items are the
    // same picture and cannot veto each other).
    var next = null;
    for (var i = 1; i < list.length; i++) {
        if (top.ref.look && list[i].ref.look === top.ref.look) continue;
        next = list[i]; break;
    }
    var minS = top.ref.kind === 'badge' ? RESOURCE_BADGE_MIN : RESOURCE_TILE_MIN;
    var minM = top.ref.kind === 'badge' ? RESOURCE_BADGE_MARGIN : RESOURCE_TILE_MARGIN;
    var margin = top.score - (next ? next.score : 0);
    return {
        key: top.ref.key, id: top.ref.id, look: top.ref.look, kind: top.ref.kind, score: top.score,
        confident: top.score >= minS && margin >= minM
    };
}

// ---------------------------------------------------------------------------
// Screenshot parsing
// ---------------------------------------------------------------------------

function resourceWaitForCv() {
    return new Promise(function (resolve, reject) {
        var tries = 0;
        (function poll() {
            if (typeof cv !== 'undefined' && cv.Mat) { resolve(); return; }
            if (++tries > 300) { reject(new Error('OpenCV did not load')); return; }
            setTimeout(poll, 100);
        })();
    });
}

function resourceMatchSection(text) {
    if (!text) return null;
    var lower = ' ' + text.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    // Longest full name found ("Quest Crafting Materials" also contains
    // "Crafting Materials" and "Materials").
    var best = null;
    ResourceSections.forEach(function (name) {
        if (lower.indexOf(' ' + name.toLowerCase() + ' ') >= 0 && (!best || name.length > best.length)) best = name;
    });
    if (best) return best;
    // Partial reads: the distinctive word of each header. Order matters:
    // "Quest Crafting Materials" before "Crafting Materials" before
    // "Materials".
    var hints = [
        ['currenc', 'Currencies'], ['mined', 'Mined Resources'], ['trait', 'Noble Trait Resources'],
        ['noble', 'Noble Trait Resources'], ['temporar', 'Temporary Resources'],
        ['quest', 'Quest Crafting Materials'], ['crafting', 'Crafting Materials'], ['material', 'Materials']
    ];
    for (var i = 0; i < hints.length; i++) {
        if (lower.indexOf(hints[i][0]) >= 0) return hints[i][1];
    }
    return null;
}

// Parse one screenshot (HTMLImageElement or canvas) into
// { entries: [{key, section, qty, approx, how, thumb}],
//   unread: [{section, reason, thumb, key?, guess?}], grid, skipped }.
// `known` (optional) is the batch elimination map from
// resourceBatchKnown: a resource already read with a count in an
// earlier screenshot of the same batch is not re-read here — no
// count OCR, no duplicate entry (the merge keeps the earlier read,
// exactly as resourceMergeParses would). An art read blocks any
// later read; a positional-only read blocks only a later positional
// read, never a later art read (art beats positional at merge).
// Tiles whose count was unread, or that were not identified, are
// never in `known`, so they are always retried.
async function resourceParseScreenshot(img, refs, onProgress, known) {
    resourceIndexCatalog();
    var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    var source = resourceCanvas(W, H);
    source.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
    var grid = resourceDetectGrid(source);
    var cells = resourceGridCells(grid);

    // Section headers above each underline.
    var headers = [];
    for (var li = 0; li < grid.lines.length; li++) {
        var ly = grid.lines[li];
        var hTop = Math.max(0, Math.round(ly - 0.055 * W));
        var hCanvas = armyCropCanvas(source, Math.round(0.02 * W), hTop, Math.round(0.72 * W),
            Math.max(4, Math.round(ly - hTop - 0.003 * W)), 1);
        var text = await armyOcr(hCanvas, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ', 7, true);
        headers.push({ y: ly, text: text, name: resourceMatchSection(text) });
    }

    // Art evidence for every non-empty cell.
    var nonEmpty = cells.filter(function (c) { return !c.empty; });
    nonEmpty.forEach(function (c) { c.match = resourceMatchCell(source, c, refs); });

    // Segments: the rows between underlines. A segment under a header
    // is anchored at its top; the segment above the first header ends
    // where its section ends.
    var segments = [];
    var bounds = [-1].concat(headers.map(function (h) { return h.y; }));
    bounds.forEach(function (by, bi) {
        var nextY = bi + 1 < bounds.length ? bounds[bi + 1] : Infinity;
        var segCells = nonEmpty.filter(function (c) { return c.cy > by && c.cy < nextY; });
        if (!segCells.length) return;
        segments.push({
            header: bi > 0 ? headers[bi - 1] : null,
            below: bi < headers.length ? headers[bi] : null,
            cells: segCells
        });
    });
    // Name each segment: its header's OCR, else the section before the
    // header below it, else the section its confident art matches name.
    segments.forEach(function (seg) {
        var name = seg.header ? seg.header.name : null;
        if (!name && !seg.header && seg.below && seg.below.name) {
            var bi = ResourceSections.indexOf(seg.below.name);
            if (bi > 0) name = ResourceSections[bi - 1];
        }
        if (!name) {
            var votes = {};
            seg.cells.forEach(function (c) {
                if (c.match && c.match.confident) {
                    var e = _resourceItemByKey[c.match.key];
                    if (e) votes[e.section] = (votes[e.section] || 0) + 1;
                }
            });
            Object.keys(votes).forEach(function (s) { if (!name || votes[s] > votes[name]) name = s; });
        }
        seg.name = name || 'Unknown';
    });

    var entries = [], unread = [], skipped = 0;
    var done = 0;
    for (var si = 0; si < segments.length; si++) {
        var seg = segments[si];
        var sec = resourceSection(seg.name);
        var firstRow = seg.cells[0].row;
        seg.cells.forEach(function (c) { c.segIndex = (c.row - firstRow) * 4 + c.col; });
        var offset = resourceSegmentOffset(seg, sec);
        for (var ci = 0; ci < seg.cells.length; ci++) {
            var cell = seg.cells[ci];
            done++;
            if (onProgress && done % 4 === 0) {
                onProgress(done, nonEmpty.length);
                await new Promise(function (res) { setTimeout(res, 0); });
            }
            var key = null, how = null;
            var posItem = (offset !== null && sec) ? sec.items[offset + cell.segIndex] : null;
            var m = cell.match;
            if (m && m.confident && !m.look) {
                key = m.key; how = 'art';
            } else if (posItem && (posItem.pos || (m && m.look && m.look === posItem.look)) &&
                (posItem.colour === 'none' || posItem.colour === cell.colour)) {
                key = posItem.key; how = 'position';
            }
            if (key && known && known[key] && (known[key] === 'art' || how === 'position')) {
                skipped++;
                continue;
            }
            var thumb = resourceThumb(source, cell);
            var count = await resourceReadCount(source, cell, grid);
            if (!key) {
                // Kept for the review step, where the player can name it.
                unread.push({ section: seg.name, reason: 'not identified', thumb: thumb,
                    vec: resourceSample(source, cell.x, cell.y, cell.s, 16),
                    colour: cell.colour,
                    qty: count ? count.count : null, approx: count ? !!count.countApprox : false,
                    guess: (m && m.score > 0.6) ? m.key : (posItem ? posItem.key : null) });
                continue;
            }
            if (count) {
                entries.push({ key: key, section: _resourceItemByKey[key] ? _resourceItemByKey[key].section : seg.name,
                    qty: count.count, approx: !!count.countApprox, how: how, thumb: thumb });
            } else {
                unread.push({ section: seg.name, reason: 'count unread', key: key, thumb: thumb });
            }
        }
    }
    return {
        entries: entries, unread: unread, skipped: skipped,
        grid: { rows: grid.rows.length, cells: nonEmpty.length, headers: headers.map(function (h) { return h.name || ('?' + h.text); }) }
    };
}

// Batch elimination map: key -> how it was read ('art' | 'position'),
// for resources read WITH a count. Feed each screenshot's parse in
// after it finishes; later screenshots skip those tiles (see
// resourceParseScreenshot). Art outranks positional, as at merge.
function resourceBatchKnown() { return {}; }
function resourceBatchKnownAdd(known, parse) {
    (parse.entries || []).forEach(function (e) {
        if (!known[e.key] || e.how === 'art') known[e.key] = e.how;
    });
    return known;
}

// Where a segment's first cell sits in its section's catalog list, or
// null when position can't be used (section not checked, no anchor).
function resourceSegmentOffset(seg, sec) {
    if (!sec || !sec.positional) return null;
    var offset = null;
    if (seg.header) offset = 0;
    else if (seg.below) offset = sec.items.length - seg.cells.length;
    // Confident, distinct art votes override the anchor when two or more
    // agree on another offset (the live screen differs from the data),
    // and supply one when there is no anchor.
    var votes = {};
    seg.cells.forEach(function (c) {
        if (!c.match || !c.match.confident || c.match.look) return;
        var e = _resourceItemByKey[c.match.key];
        if (!e || e.section !== seg.name || !e.item.pos) return;
        var o = e.index - c.segIndex;
        votes[o] = (votes[o] || 0) + 1;
    });
    var bestO = null;
    Object.keys(votes).forEach(function (o) { if (bestO === null || votes[o] > votes[bestO]) bestO = o; });
    if (bestO === null) return offset;
    bestO = Number(bestO);
    if (offset === null) return bestO;
    if (bestO !== offset && votes[bestO] >= 2 && !((votes[offset] || 0) >= votes[bestO])) return bestO;
    return offset;
}

function resourceThumb(source, cell) {
    var c = resourceCanvas(48, 48);
    var ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, cell.x, cell.y, cell.s, cell.s, 0, 0, 48, 48);
    return c.toDataURL('image/png');
}

// Tight box around the count text inside a search region: the count is
// cream/gold text on the dark panel. Empty space around the digits
// makes Tesseract invent extra characters ("757" read as "7 5 7 3").
function resourceTextBox(source, x, y, w, h) {
    var d = source.getContext('2d', { willReadFrequently: true }).getImageData(x, y, w, h).data;
    var minX = w, maxX = -1, minY = h, maxY = -1;
    for (var yy = 0; yy < h; yy++) {
        for (var xx = 0; xx < w; xx++) {
            var i = (yy * w + xx) * 4;
            if (d[i] > 140 && d[i] > d[i + 2] + 30) {
                if (xx < minX) minX = xx; if (xx > maxX) maxX = xx;
                if (yy < minY) minY = yy; if (yy > maxY) maxY = yy;
            }
        }
    }
    if (maxX < 0) return null;
    var pad = Math.max(3, Math.round((maxY - minY + 1) * 0.35));
    var bx = Math.max(0, minX - pad), by = Math.max(0, minY - pad);
    return { x: x + bx, y: y + by, w: Math.min(w - bx, maxX - minX + 1 + 2 * pad), h: Math.min(h - by, maxY - minY + 1 + 2 * pad) };
}

// OCR the count beside a tile: four reads of the tight text box (raw
// 3x as one word, thresholded 2x as one word, thresholded 1x as a line,
// raw 2x as a raw line), measured best on the fixture; the value most
// reads agree on wins (ties: the earlier read).
async function resourceReadCount(source, cell, grid) {
    // From just past the tile (round badges' laurels reach ~6px beyond
    // the tile box) to just before the next column's tile.
    var countX = Math.round(cell.x + cell.s + 0.011 * grid.W), countY = Math.round(cell.cy - cell.s * 0.30);
    var countW = Math.round(cell.x + 0.2003 * grid.W - 0.01 * grid.W) - countX, countH = Math.round(cell.s * 0.60);
    countW = Math.min(countW, grid.W - countX - 1);
    var box = resourceTextBox(source, countX, countY, countW, countH);
    if (!box) return null;
    var wl = '0123456789.kKmM';
    var variants = [[3, 8, false], [2, 8, true], [1, 7, true], [2, 13, false]];
    var tally = [];
    for (var v = 0; v < variants.length; v++) {
        var text = await armyOcr(armyCropCanvas(source, box.x, box.y, box.w, box.h, variants[v][0]), wl, variants[v][1], variants[v][2]);
        var parsed = armyParseCountText(text);
        if (!parsed) continue;
        var found = null;
        tally.forEach(function (t) { if (t.p.count === parsed.count && t.p.countApprox === parsed.countApprox) found = t; });
        if (found) found.n++;
        else tally.push({ p: parsed, n: 1 });
    }
    if (!tally.length) return null;
    var best = tally[0];
    tally.forEach(function (t) { if (t.n > best.n) best = t; });
    return best.p;
}

// Merge the parses of several screenshots: one entry per resource key
// (overlapping screenshots repeat rows). An art identification beats a
// positional one; otherwise the later screenshot wins.
function resourceMergeParses(parses) {
    var byKey = {};
    var unread = [];
    parses.forEach(function (parse) {
        parse.entries.forEach(function (e) {
            var cur = byKey[e.key];
            if (!cur || !(cur.how === 'art' && e.how !== 'art')) byKey[e.key] = e;
        });
        parse.unread.forEach(function (ur) { unread.push(ur); });
    });
    // A tile unread in one screenshot but read in another is not unread,
    // and overlapping screenshots show the same unknown tile twice.
    unread = unread.filter(function (ur) { return !(ur.key && byKey[ur.key]); });
    var kept = [];
    unread.forEach(function (ur) {
        var dup = ur.vec && kept.some(function (k) {
            return k.vec && k.qty === ur.qty && resourceCorr(k.vec, ur.vec) > 0.95;
        });
        if (!dup) kept.push(ur);
    });
    unread = kept;
    var entries = Object.keys(byKey).map(function (k) { return byKey[k]; });
    entries.sort(function (a, b) { return resourceOrder(a.key) - resourceOrder(b.key); });
    return { entries: entries, unread: unread };
}

function resourceOrder(key) {
    var e = resourceItemForKey(key);
    if (!e) return 1e6;
    return ResourceSections.indexOf(e.section) * 1000 + (e.index < 0 ? 900 : e.index);
}

// ---------------------------------------------------------------------------
// Sheet UI
// ---------------------------------------------------------------------------

var _resourceReview = null; // {entries, unread} awaiting save
var _resourceShowAll = false;

function initializeMyResources() {
    resourceRenderStock();
    var input = document.getElementById('resourceImportInput');
    if (input && !input.dataset.wired) {
        input.dataset.wired = '1';
        input.addEventListener('change', function () {
            // Copy first: clearing the input empties its live FileList.
            var files = input.files ? Array.prototype.slice.call(input.files) : [];
            input.value = '';
            if (files.length) resourceImportFiles(files);
        });
    }
}

function resourceImportFiles(files) {
    var status = document.getElementById('resourceImportStatus');
    var reviewBox = document.getElementById('resourceReviewContainer');
    status.textContent = '';
    reviewBox.innerHTML = '';
    _resourceReview = null;
    kmImportProgressShow('Importing resources…');
    kmImportProgressUpdate(['Loading screenshots…']);
    return (async function () {
        try {
            await resourceWaitForCv();
            var refs = await resourceReferences();
            var parses = [];
            // Queue in selection order; one bad file fails on its own
            // line and never kills the rest. Parses merge into one
            // result (resourceMergeParses: newest quantity wins per
            // resource, unread tiles never overwrite a read).
            var fileStatus = files.map(function (f, i) {
                return (i + 1) + '. ' + (f.name || 'screenshot') + ' — queued';
            });
            kmImportProgressUpdate(fileStatus);
            var known = resourceBatchKnown();
            for (var i = 0; i < files.length; i++) {
                var label = (i + 1) + '. ' + (files[i].name || 'screenshot');
                fileStatus[i] = label + ' — processing…';
                kmImportProgressUpdate(fileStatus);
                var url = URL.createObjectURL(files[i]);
                try {
                    var img = await resourceLoadImage(url);
                    if (!img) throw new Error('that image could not be loaded');
                    var parse = await resourceParseScreenshot(img, refs, function (done, total) {
                        kmImportProgressUpdate(fileStatus.concat(['Reading screenshot ' + (i + 1) +
                            ' of ' + files.length + ' · ' + done + '/' + total + ' tiles…']));
                    }, known);
                    resourceBatchKnownAdd(known, parse);
                    parses.push(parse);
                    fileStatus[i] = label + ' — done (' + parse.entries.length + ' resources read'
                        + (parse.skipped ? ', ' + parse.skipped + ' already read' : '')
                        + (parse.unread.length ? ', ' + parse.unread.length + ' tiles not read' : '') + ')';
                } catch (fileError) {
                    fileStatus[i] = label + ' — FAILED: ' + (fileError && fileError.message ? fileError.message : fileError);
                }
                URL.revokeObjectURL(url);
                kmImportProgressUpdate(fileStatus);
            }
            if (typeof armyOcrTerminate === 'function') await armyOcrTerminate();
            _resourceReview = resourceMergeParses(parses);
            // Queue done: summary + failures in the popup, nothing
            // written on the page; the review renders behind it.
            var failedLines = fileStatus.filter(function (l) { return l.indexOf(' — FAILED') !== -1; });
            resourceRenderReview();
            kmImportProgressFinish('Read ' + _resourceReview.entries.length + ' resources' +
                (_resourceReview.unread.length ? ' · ' + _resourceReview.unread.length + ' tiles not read' : '') +
                '. Check the values, then save.', failedLines.join('\n'));
        } catch (e) {
            kmImportProgressFinish('Import failed: ' + (e && e.message ? e.message : e));
        }
    })();
}

function resourceEsc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// The tile picture for a key, drawn like the game's tile.
function resourceTileHtml(key, thumb) {
    var entry = resourceItemForKey(key);
    var colour = entry ? entry.item.colour : 'none';
    var art = thumb ? { src: thumb } : resourceArtForKey(key);
    var inner;
    if (art && art.src) {
        inner = '<img src="' + resourceEsc(art.src) + '" alt="">';
    } else if (art && art.atlas != null && typeof ResourceAtlas !== 'undefined') {
        var col = art.atlas % ResourceAtlas.cols, row = Math.floor(art.atlas / ResourceAtlas.cols);
        var rows = Math.ceil(ResourceAtlas.ids.length / ResourceAtlas.cols);
        inner = '<span class="resAtlasImg" style="background-image:url(\'' + BaseUrl('assets/' + ResourceAtlas.image) + '\');' +
            'background-size:' + (ResourceAtlas.cols * 100) + '% ' + (rows * 100) + '%;' +
            'background-position:' + (ResourceAtlas.cols > 1 ? col / (ResourceAtlas.cols - 1) * 100 : 0) + '% ' +
            (rows > 1 ? row / (rows - 1) * 100 : 0) + '%"></span>';
    } else {
        inner = '<span class="resTileText">' + resourceEsc(resourceInitials(key)) + '</span>';
    }
    return '<span class="resTile resTile-' + colour + '" title="' + resourceEsc(key) + '">' + inner + '</span>';
}

function resourceInitials(key) {
    return String(key).replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean).slice(0, 2)
        .map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
}

// One grid cell: tile + editable count pill, like the game's layout.
// The count shows in the game's own short form (34.3k, 1.49m) and
// accepts either form when typed.
function resourceCellHtml(key, value, approx, attrs, thumb, changed) {
    var has = value != null && value !== '';
    var full = has ? Number(value).toLocaleString('en-US') : '';
    return '<div class="resCell' + (changed ? ' resCellChanged' : '') + '" title="' +
        resourceEsc(key + (has ? ': ' + (approx ? 'about ' : '') + full : '')) + '">' +
        resourceTileHtml(key, thumb) +
        '<input type="text" inputmode="decimal" autocomplete="off" class="resQtyInput" ' + attrs +
        ' value="' + (has ? resourceFmtShort(Number(value)) : '') + '" placeholder="0">' +
        '</div>';
}

// A typed count: "34300", "34,300", "34.3k", "1.49m". Returns
// {qty, approx} or null for blank/invalid.
function resourceParseTyped(text) {
    var t = String(text == null ? '' : text).replace(/,/g, '').trim();
    if (!t) return null;
    var p = armyParseCountText(t);
    if (!p || p.count < 0) return null;
    return { qty: p.count, approx: /[kKmM]$/.test(t) };
}

function resourcePanelHtml(title, cellsHtml) {
    return '<div class="resPanel"><div class="resPanelTitle">' + resourceEsc(title) + '</div>' +
        '<div class="resGrid">' + cellsHtml + '</div></div>';
}

// Name picker for an unrecognised tile: the resources of its section
// that this import didn't already read (matching rarity colour first),
// then everything else.
function resourceNameSelect(ur, idx, readKeys) {
    resourceIndexCatalog();
    var html = '<select class="resNameSelect" data-unread-key="' + idx + '"><option value="">Name…</option>';
    var sections = (typeof ResourceCatalog !== 'undefined') ? ResourceCatalog.sections : [];
    var own = sections.filter(function (s) { return s.name === ur.section; });
    var rest = sections.filter(function (s) { return s.name !== ur.section; });
    own.concat(rest).forEach(function (sec) {
        var keys = sec.items.filter(function (it) { return !readKeys[it.key]; })
            .sort(function (a, b) {
                var ma = (a.colour === ur.colour) ? 0 : 1, mb = (b.colour === ur.colour) ? 0 : 1;
                return ma - mb || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
            }).map(function (it) { return it.key; });
        sec.manual.forEach(function (k) { if (!readKeys[k]) keys.push(k); });
        if (!keys.length) return;
        html += '<optgroup label="' + resourceEsc(sec.name) + '">' + keys.map(function (k) {
            return '<option value="' + resourceEsc(k) + '"' + '>' + resourceEsc(k) + '</option>';
        }).join('') + '</optgroup>';
    });
    return html + '</select>';
}

function resourceRenderReview() {
    var box = document.getElementById('resourceReviewContainer');
    if (!_resourceReview) { box.innerHTML = ''; return; }
    var store = loadMyResources();
    var html = '<div class="resReview">';
    html += '<div class="resReviewTitle">Review import</div>' +
        '<div class="resReviewHint">Highlighted values differ from your saved stock. Fix any misread number, then save.</div>';
    var bySection = {};
    _resourceReview.entries.forEach(function (e) {
        (bySection[e.section] = bySection[e.section] || []).push(e);
    });
    ResourceSections.concat(['Unknown']).forEach(function (section) {
        var list = bySection[section];
        if (!list) return;
        var cellsHtml = list.map(function (e) {
            var prev = store[e.key];
            return resourceCellHtml(e.key, e.qty, e.approx, 'data-review-key="' + resourceEsc(e.key) + '"',
                e.thumb, !prev || prev.qty !== e.qty);
        }).join('');
        html += resourcePanelHtml(section, cellsHtml);
    });
    if (_resourceReview.unread.length) {
        var readKeys = {};
        _resourceReview.entries.forEach(function (e) { readKeys[e.key] = true; });
        var cellsHtml = _resourceReview.unread.map(function (ur, idx) {
            if (!ur.thumb) return '';
            return '<div class="resCell resCellUnread" title="' + resourceEsc(ur.section + ': ' + ur.reason) + '">' +
                '<span class="resTile resTile-none"><img src="' + ur.thumb + '" alt=""></span>' +
                '<div class="resUnreadBody">' +
                '<input type="text" inputmode="decimal" autocomplete="off" class="resQtyInput" data-unread-qty="' + idx + '" value="' +
                (ur.qty != null ? resourceFmtShort(ur.qty) : '') + '" placeholder="?">' +
                resourceNameSelect(ur, idx, readKeys) + '</div></div>';
        }).join('');
        html += resourcePanelHtml('Not recognised: pick a name to save it (remembered next time)', cellsHtml);
    }
    html += '<div class="text-center mt-2"><button class="resSaveBtn" onclick="resourceSaveReview()">Save stock</button> ' +
        '<button class="resCancelBtn" onclick="resourceCancelReview()">Discard</button></div>';
    html += '</div>';
    box.innerHTML = html;
}

function resourceSaveReview() {
    if (!_resourceReview) return;
    var store = loadMyResources();
    var learned = resourceLearnedIcons();
    var now = Date.now();
    document.querySelectorAll('[data-review-key]').forEach(function (input) {
        var key = input.getAttribute('data-review-key');
        var entry = _resourceReview.entries.find(function (e) { return e.key === key; });
        var typed = resourceParseTyped(input.value);
        if (!entry || !typed) return;
        // Unchanged short form: keep the exact read value.
        var unchanged = input.value === resourceFmtShort(entry.qty);
        store[key] = unchanged ? { qty: entry.qty, approx: entry.approx, updatedAt: now }
            : { qty: typed.qty, approx: typed.approx, updatedAt: now };
        if (entry.thumb) learned[key] = entry.thumb;
    });
    document.querySelectorAll('[data-unread-key]').forEach(function (sel) {
        var key = sel.value;
        if (!key) return;
        var idx = Number(sel.getAttribute('data-unread-key'));
        var ur = _resourceReview.unread[idx];
        var qtyInput = document.querySelector('[data-unread-qty="' + idx + '"]');
        var typed = resourceParseTyped(qtyInput ? qtyInput.value : '');
        if (!ur || !typed) return;
        var unchanged = ur.qty != null && qtyInput.value === resourceFmtShort(ur.qty);
        store[key] = { qty: unchanged ? ur.qty : typed.qty, approx: unchanged ? ur.approx : typed.approx, updatedAt: now };
        learned[key] = ur.thumb;
    });
    saveMyResources(store);
    try { localStorage['MyResourcesIcons'] = JSON.stringify(learned); } catch (e) { /* quota: pictures are optional */ }
    _resourceRefsPromise = null; // learned tiles join the references
    _resourceReview = null;
    document.getElementById('resourceReviewContainer').innerHTML = '';
    document.getElementById('resourceImportStatus').textContent = 'Stock saved.';
    resourceRenderStock();
}

function resourceCancelReview() {
    _resourceReview = null;
    document.getElementById('resourceReviewContainer').innerHTML = '';
    document.getElementById('resourceImportStatus').textContent = '';
}

function resourceToggleShowAll(cb) {
    _resourceShowAll = !!cb.checked;
    resourceRenderStock();
}

// The stock sheet: the game's sections as panels of tile + count cells.
// By default a section shows what the importer can read, what has a
// value, and the hand-entered base resources; "Show every resource"
// lists the whole catalog.
function resourceRenderStock() {
    var box = document.getElementById('resourceStockContainer');
    if (!box) return;
    resourceIndexCatalog();
    var store = loadMyResources();
    var latest = 0;
    Object.keys(store).forEach(function (k) { if (store[k].updatedAt > latest) latest = store[k].updatedAt; });
    var asOf = document.getElementById('resourceStockAsOf');
    if (asOf) {
        asOf.textContent = latest
            ? 'Stock as of ' + new Date(latest).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) +
              ' ' + new Date(latest).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
            : 'No stock recorded yet. Import screenshots of the game\'s Resources screen.';
    }
    var html = '<label class="resShowAll"><input type="checkbox" onchange="resourceToggleShowAll(this)"' +
        (_resourceShowAll ? ' checked' : '') + '> Show every resource</label>';
    var listed = {};
    var sections = (typeof ResourceCatalog !== 'undefined') ? ResourceCatalog.sections : [];
    var atlasIds = (typeof ResourceAtlas !== 'undefined') ? ResourceAtlas.ids : [];
    var learned = resourceLearnedIcons();
    var appKeys = (typeof resourceToImage !== 'undefined') ? resourceToImage : {};
    sections.forEach(function (sec) {
        var keys = [];
        sec.items.forEach(function (it) {
            var show = _resourceShowAll || store[it.key] || sec.positional || atlasIds.indexOf(it.id) >= 0 ||
                learned[it.key] || appKeys[it.key] || it.icon;
            if (show) keys.push(it.key);
        });
        sec.manual.forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
        if (!keys.length) return;
        var cellsHtml = keys.map(function (k) {
            listed[k] = true;
            var entry = store[k];
            return resourceCellHtml(k, entry ? entry.qty : null, entry && entry.approx,
                'data-stock-key="' + resourceEsc(k) + '" onchange="resourceSaveStockField(this)"', null, false);
        }).join('');
        html += resourcePanelHtml(sec.name, cellsHtml);
    });
    // Stock recorded under keys the catalog does not list.
    var other = Object.keys(store).filter(function (k) { return !listed[k]; });
    if (other.length) {
        html += resourcePanelHtml('Other', other.map(function (k) {
            return resourceCellHtml(k, store[k].qty, store[k].approx,
                'data-stock-key="' + resourceEsc(k) + '" onchange="resourceSaveStockField(this)"', null, false);
        }).join(''));
    }
    box.innerHTML = html;
}

function resourceSaveStockField(input) {
    var key = input.getAttribute('data-stock-key');
    var store = loadMyResources();
    var typed = resourceParseTyped(input.value);
    if (!typed) {
        delete store[key];
    } else {
        store[key] = { qty: typed.qty, approx: typed.approx, updatedAt: Date.now() };
    }
    saveMyResources(store);
    resourceRenderStock();
}
