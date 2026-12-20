// Army detail screenshot reader ("<Name>'s Army" screen: one army's
// commander, troops with gear, champions and banners).
//
// SYMMETRY: Screen Parrot (Android) runs a line-for-line Kotlin port of
// this file (ocr/armydetail/ArmyDetailReader.kt). Both read the same
// reference data, assets/Data/armyDetailRefs.{json,bin}, which
// screenshot-tests/army-detail/build-refs.mjs makes from the game art
// with THIS file's adBoxVec, so the two sides compare identical numbers.
// Both are tested on the same fixtures and expected.json
// (screenshot-tests/army-detail/). Change one, change the other.
//
// How a screenshot is read (all geometry scales with width / 1080):
// 1. ANCHORS. Every troop card has a teal count badge at a fixed place
//    above its portrait. Badges are found per column (x 200 / 540 / 878);
//    a row of three is the top row (Level0Slot1-3), a row of two (left +
//    right) is a champion row, its troops in slots Level25/40 (first
//    champion row, the one with banners beside it) or Level60/80.
// 2. ART. Each picture (troop portrait, gear square, champion hex,
//    banner) is cut at its place relative to the badge, shrunk to an
//    n x n RGB vector by exact area averaging, and compared (masked
//    Pearson correlation) with the game art's vectors, trying a few
//    pixels of offset. Gear is compared only with gear the matched unit
//    can wear in that slot; the gear square's rarity colour and the
//    element icon under it pick between items sharing one picture.
// 3. TEXT. Counts, levels, army name and power: Tesseract via armyOcr
//    (the armies-list importer's reads and count arbitration).

var ArmyDetailRefs = null; // {meta, vecs: Uint8Array}

var AD_COLS = [200, 540, 878];        // badge column centres at 1080 wide
var AD_GEOM = {
    // centres relative to a troop badge's top-left (bx, by)
    unit: [62.5, 133],
    gear: [-49.2, 314.8], gearPitch: 105,
    elem: [-49.2, 391],
    champ: [56.6, -288.4],             // relative to the badge of the troop below
    banner1: [395.2, -306.8],          // relative to the left badge of the first champion row
    banner2: [395.2, 183.2],
    // text boxes [x, y, w, h] relative to (bx, by)
    count: [5, -8, 100, 48],
    gearLv: [-30, 331, 36, 29],        // + gearPitch per slot
    champLv: [28, -207, 58, 50],
    bannerLv1: [454, -238, 55, 45],
    bannerLv2: [454, 252, 55, 45],
    stars: [-80, -130], starPitch: 53, starBox: 36,
    // absolute boxes at 1080 wide
    // Wide enough for a long commander name: "Disappointment's
    // Army" runs to ~780 at 1080 wide, and the old 640 box cut it
    // to "Disappointment's A" — detail detection failed and the
    // screenshot fell through to the armies-list reader, which
    // made two unnamed armies from it (Matthew, 2026-12-20).
    title: [25, 95, 800, 95],
    power: [85, 220, 160, 45],
    cmdLv: [398, 345, 82, 46]
};
var AD_SEARCH = { unit: [6, 2], gear: [8, 2], champ: [8, 2], banner: [8, 2] }; // [radius, step] in 1080-px units
var AD_MIN_SCORE = { unit: 0.5, gear: 0.45, champ: 0.5, banner: 0.5 };
var AD_UNIT_CLASS = {
    archers: 'glyph-triplearrows', crossbowmen: 'glyph-arrows', cavalry: 'glyph-shield', swordsmen: 'glyph-heatershield',
    axemen: 'glyph-coin', catapults: 'glyph-boulder', trebuchets: 'glyph-trebuchet', rockbreakers: 'glyph-ram',
    frostgiants: 'titan-frostgiants', nightstalkers: 'titan-nightstalkers', sparkgolems: 'titan-sparkgolems',
    duneriders: 'titan-duneriders', forgeettins: 'titan-forgeettins', gruknchuks: 'titan-gruknchuks'
};
// Craft Planner unit names, as CraftItems[].u (armyTemplates.js ARMY_GEAR_UNIT).
var AD_GEAR_UNIT = {
    'glyph-heatershield': 'Swordsmen', 'glyph-coin': 'Axemen', 'glyph-triplearrows': 'Archers',
    'glyph-arrows': 'Crossbowmen', 'glyph-shield': 'Cavalry', 'glyph-boulder': 'Catapults',
    'glyph-ram': 'Rockbreakers', 'glyph-trebuchet': 'Trebuchets',
    'titan-frostgiants': 'Frost Giant', 'titan-nightstalkers': 'Nightstalker', 'titan-sparkgolems': 'Spark Golem',
    'titan-duneriders': 'Dunerider', 'titan-forgeettins': 'Forge Ettin', 'titan-gruknchuks': "Gruk N' Chuk"
};
var AD_GEAR_SLOTS = ['weapon', 'armor', 'extra'];
// Gear square colour -> item tier (craftData tier: 2 Uncommon .. 5 Legendary).
var AD_COLOUR_TIER = { green: 2, blue: 3, purple: 4, orange: 5 };

// ---------------------------------------------------------------------
// Pixels (shared with the Kotlin port: keep the arithmetic identical)
// ---------------------------------------------------------------------

// Raster {w, h, d} from a canvas.
function adRaster(canvas) {
    return { w: canvas.width, h: canvas.height, d: canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data };
}

// The window (x, y, w, h) shrunk to n x n by exact area averaging:
// RGB in out[0 .. 3n²), alpha in out[3n² .. 4n²). Pixels outside the
// raster count as transparent black.
function adBoxVec(R, x, y, w, h, n) {
    var out = new Float64Array(n * n * 4);
    var cw = w / n, ch = h / n;
    for (var j = 0; j < n; j++) {
        var y0 = y + j * ch, y1 = y0 + ch;
        for (var i = 0; i < n; i++) {
            var x0 = x + i * cw, x1 = x0 + cw;
            var r = 0, g = 0, b = 0, a = 0, wt = 0;
            for (var py = Math.floor(y0); py < Math.ceil(y1); py++) {
                var wy = Math.min(py + 1, y1) - Math.max(py, y0);
                for (var px = Math.floor(x0); px < Math.ceil(x1); px++) {
                    var wgt = wy * (Math.min(px + 1, x1) - Math.max(px, x0));
                    wt += wgt;
                    if (px < 0 || py < 0 || px >= R.w || py >= R.h) continue;
                    var k = (py * R.w + px) * 4;
                    r += R.d[k] * wgt; g += R.d[k + 1] * wgt; b += R.d[k + 2] * wgt; a += R.d[k + 3] * wgt;
                }
            }
            var c = j * n + i;
            out[c * 3] = r / wt; out[c * 3 + 1] = g / wt; out[c * 3 + 2] = b / wt;
            out[n * n * 3 + c] = a / wt;
        }
    }
    return out;
}

// Pearson correlation of a screenshot vector with reference `ri` over
// the reference's opaque cells (alpha >= 128), one global mean.
function adCorr(vec, refs, ri, n) {
    var base = refs.meta.refs[ri].off, v = refs.vecs, nn = n * n;
    var ma = 0, mb = 0, cnt = 0, c, k;
    for (c = 0; c < nn; c++) {
        if (v[base + nn * 3 + c] < 128) continue;
        for (k = 0; k < 3; k++) { ma += vec[c * 3 + k]; mb += v[base + c * 3 + k]; }
        cnt += 3;
    }
    if (cnt < 30) return 0;
    ma /= cnt; mb /= cnt;
    var num = 0, va = 0, vb = 0;
    for (c = 0; c < nn; c++) {
        if (v[base + nn * 3 + c] < 128) continue;
        for (k = 0; k < 3; k++) {
            var da = vec[c * 3 + k] - ma, db = v[base + c * 3 + k] - mb;
            num += da * db; va += da * da; vb += db * db;
        }
    }
    var den = Math.sqrt(va * vb);
    return den > 1e-6 ? num / den : 0;
}

// Best reference of `kind` (limited to `only`, a list of ref ids, when
// given) for a picture centred at (cx, cy) in screenshot pixels.
// Returns {id, ref, score, second, dx, dy} or null.
// Focused scan: the first confident match of each kind anchors the
// offset for the rest of the screenshot (same grid, same scale), so
// later pictures search only +-2 around that offset instead of the
// full sweep. A focused search that finds nothing confident falls
// back to the wide sweep unless it still scores >= 0.95 (offsets
// drift a little across the grid), so anchoring can only save time, never
// return less. Reset per parse (adParse).
var _adOffsetHints = {};
// Gear icons already identified in this batch (this parse, and
// earlier screenshots of the same import queue when the caller
// passes one set through parseArmyDetailImage). Battalions tend to
// equip the same pieces, so a gear search tries the already-found
// icons first and accepts one scoring >= AD_GEAR_FOUND_ACCEPT
// without sweeping every candidate; otherwise the full sweep runs
// exactly as before. Colour/tier identity is unchanged: the found
// set only reorders candidates, the square's colour still picks
// the item. (Screen Parrot's Kotlin twin needs the same port.)
var _adFoundGear = [];
var AD_GEAR_FOUND_ACCEPT = 0.90;
function adFoundGearSet() { return []; }
// Cut vectors for one picture, shared by the focused, found-first
// and wide sweeps of a single adMatchArt call (same centre): the
// same size+offset window is never cut twice.
var _adVecCache = null;
function adMatchArt(R, u, kind, cx, cy, only) {
    _adVecCache = {};
    try {
        return adMatchArtTop(R, u, kind, cx, cy, only);
    } finally {
        _adVecCache = null;
    }
}
function adMatchArtTop(R, u, kind, cx, cy, only) {
    if (kind === 'gear' && only && _adFoundGear.length) {
        var first = only.filter(function (id) { return _adFoundGear.indexOf(id) >= 0; });
        if (first.length && first.length < only.length) {
            var hint = _adOffsetHints[kind];
            if (hint) {
                var focused = adMatchArtSweep(R, u, kind, cx, cy, first, hint.dx, hint.dy, 2);
                if (focused && focused.score >= 0.95) return focused;
            }
            var found = adMatchArtSweep(R, u, kind, cx, cy, first, 0, 0, AD_SEARCH[kind][0]);
            if (found && found.score >= AD_GEAR_FOUND_ACCEPT) {
                _adOffsetHints[kind] = { dx: found.dx, dy: found.dy };
                return found;
            }
        }
    }
    return adMatchArtInner(R, u, kind, cx, cy, only);
}
function adMatchArtInner(R, u, kind, cx, cy, only) {
    var hint = _adOffsetHints[kind];
    if (hint) {
        var focused = adMatchArtSweep(R, u, kind, cx, cy, only, hint.dx, hint.dy, 2);
        if (focused && focused.score >= 0.95) return focused;
    }
    var wide = adMatchArtSweep(R, u, kind, cx, cy, only, 0, 0, AD_SEARCH[kind][0]);
    if (wide && wide.score >= AD_MIN_SCORE[kind]) _adOffsetHints[kind] = { dx: wide.dx, dy: wide.dy };
    return wide;
}
function adMatchArtSweep(R, u, kind, cx, cy, only, centreDx, centreDy, rad) {
    var refs = ArmyDetailRefs, meta = refs.meta, k = meta.kinds[kind];
    var n = k.n, win = k.win, s = k.scale * u;
    var step = AD_SEARCH[kind][1];
    var cand = [];
    meta.refs.forEach(function (r, i) { if (r.kind === kind && (!only || only.indexOf(r.id) >= 0)) cand.push(i); });
    if (!cand.length) return null;
    var best = {}; // id -> {score, dx, dy, ri}
    // Pictures of one size share a window; vectors are cut once per size and offset.
    var bySize = {};
    cand.forEach(function (ri) { var r = meta.refs[ri]; var key = r.w + 'x' + r.h; (bySize[key] = bySize[key] || []).push(ri); });
    Object.keys(bySize).forEach(function (key) {
        var r0 = meta.refs[bySize[key][0]];
        var aw = r0.w * s, ah = r0.h * s;
        for (var dy = centreDy - rad; dy <= centreDy + rad; dy += step) {
            for (var dx = centreDx - rad; dx <= centreDx + rad; dx += step) {
                var cacheKey = kind + '|' + key + '|' + dx + '|' + dy;
                var vec = _adVecCache ? _adVecCache[cacheKey] : null;
                if (!vec) {
                    var ax = cx + dx * u - aw / 2, ay = cy + dy * u - ah / 2;
                    vec = adBoxVec(R, ax + win[0] * aw, ay + win[1] * ah, (win[2] - win[0]) * aw, (win[3] - win[1]) * ah, n);
                    if (_adVecCache) _adVecCache[cacheKey] = vec;
                }
                bySize[key].forEach(function (ri) {
                    var sc = adCorr(vec, refs, ri, n), id = meta.refs[ri].id;
                    if (!best[id] || sc > best[id].score) best[id] = { score: sc, dx: dx, dy: dy, ri: ri };
                });
            }
        }
    });
    var ids = Object.keys(best).sort(function (a, b) { return best[b].score - best[a].score || (a < b ? -1 : a > b ? 1 : 0); });
    var top = best[ids[0]];
    return { id: ids[0], score: top.score, second: ids.length > 1 ? best[ids[1]].score : 0, dx: top.dx, dy: top.dy };
}

// Rarity colour of one pixel (resourceImport.js resourcePixelColour rules).
function adPixelColour(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx === mn) return 'grey';
    var s = (mx - mn) / mx, h;
    if (mx === r) h = 60 * (((g - b) / (mx - mn)) % 6);
    else if (mx === g) h = 60 * ((b - r) / (mx - mn) + 2);
    else h = 60 * ((r - g) / (mx - mn) + 4);
    if (h < 0) h += 360;
    if (s < 0.25 || mx < 80) return 'grey';
    if (h >= 15 && h <= 60) return 'orange';
    if (h >= 90 && h <= 170) return 'green';
    if (h >= 180 && h <= 235) return 'blue';
    if (h >= 240 && h <= 320) return 'purple';
    return 'other';
}

// Majority colour of a gear square's background (centre cx, cy; half size hs).
function adSquareColour(R, cx, cy, hs) {
    var pts = [[-0.8, -0.3], [-0.8, 0.0], [-0.3, -0.8], [0.0, -0.8], [-0.8, -0.6], [-0.6, -0.8], [0.8, -0.8], [-0.8, 0.3]];
    var votes = {}, best = 'grey', bn = 0;
    pts.forEach(function (p) {
        var x = Math.round(cx + p[0] * hs), y = Math.round(cy + p[1] * hs);
        if (x < 0 || y < 0 || x >= R.w || y >= R.h) return;
        var k = (y * R.w + x) * 4;
        var c = adPixelColour(R.d[k], R.d[k + 1], R.d[k + 2]);
        votes[c] = (votes[c] || 0) + 1;
        if (votes[c] > bn) { bn = votes[c]; best = c; }
    });
    return bn >= 4 ? best : 'mixed';
}

// The element icon under a gear square: Fire / Ice / Lightning / Physical.
function adElement(R, u, cx, cy) {
    var half = Math.round(20 * u), n = { Fire: 0, Ice: 0, Lightning: 0 };
    for (var y = Math.round(cy) - half; y < Math.round(cy) + half; y++) {
        for (var x = Math.round(cx) - half; x < Math.round(cx) + half; x++) {
            if (x < 0 || y < 0 || x >= R.w || y >= R.h) continue;
            var k = (y * R.w + x) * 4, r = R.d[k], g = R.d[k + 1], b = R.d[k + 2];
            if (r > 200 && g >= 60 && g <= 170 && b < 90) n.Fire++;
            else if (b > 165 && g > 145 && r < 120 && b > g) n.Ice++;
            else if (b > 170 && r > 110 && g < 160 && b > r + 20) n.Lightning++;
        }
    }
    var best = 'Physical', bn = Math.round(25 * u * u);
    ['Fire', 'Ice', 'Lightning'].forEach(function (e) { if (n[e] > bn) { bn = n[e]; best = e; } });
    return best;
}

// Filled stars under a champion (fraction of each star box that is gold).
function adStars(R, u, bx, by) {
    var full = 0, partial = 0, half = Math.round(AD_GEOM.starBox / 2 * u);
    for (var s = 0; s < 5; s++) {
        var cx = Math.round(bx + (AD_GEOM.stars[0] + 30 + s * AD_GEOM.starPitch) * u), cy = Math.round(by + (AD_GEOM.stars[1] + 22) * u);
        var gold = 0, tot = 0;
        for (var y = cy - half; y < cy + half; y++) for (var x = cx - half; x < cx + half; x++) {
            if (x < 0 || y < 0 || x >= R.w || y >= R.h) continue;
            var k = (y * R.w + x) * 4;
            tot++;
            if (R.d[k] > 190 && R.d[k + 1] > 150 && R.d[k + 2] < 110) gold++;
        }
        var f = tot ? gold / tot : 0;
        if (f > 0.09) full++; else if (f > 0.03) partial++;
    }
    return { full: full, partial: partial };
}

// Tight box [x, y, w, h] around near-white text inside (x, y, w, h), padded
// by a third of the text height; null when there is none.
function adTextBox(R, x, y, w, h) {
    var minX = w, maxX = -1, minY = h, maxY = -1;
    for (var yy = 0; yy < h; yy++) {
        for (var xx = 0; xx < w; xx++) {
            var px = x + xx, py = y + yy;
            if (px < 0 || py < 0 || px >= R.w || py >= R.h) continue;
            var k = (py * R.w + px) * 4;
            if (R.d[k] > 200 && R.d[k + 1] > 200 && R.d[k + 2] > 200) {
                if (xx < minX) minX = xx; if (xx > maxX) maxX = xx;
                if (yy < minY) minY = yy; if (yy > maxY) maxY = yy;
            }
        }
    }
    if (maxX < 0 || maxY - minY < 4) return null;
    var pad = Math.max(3, Math.round((maxY - minY + 1) * 0.35));
    var bx = Math.max(0, minX - pad), by = Math.max(0, minY - pad);
    return [x + bx, y + by, Math.min(w - bx, maxX - minX + 1 + 2 * pad), Math.min(h - by, maxY - minY + 1 + 2 * pad)];
}

// Teal count badges: [{col, bx, by}] in reading order.
function adFindBadges(R) {
    var u = R.w / 1080, out = [];
    AD_COLS.forEach(function (cx0, col) {
        var cx = Math.round(cx0 * u), half = Math.round(60 * u), need = 40 * u, gap = Math.max(2, Math.round(4 * u));
        // Rows with a run of teal; the digits split a badge's rows, so
        // runs closer than `gap` rows are one badge.
        var y = 0;
        while (y < R.h) {
            if (adTealCount(R, cx - half, cx + half, y) <= need) { y++; continue; }
            var y0 = y, last = y;
            while (y < R.h && y - last <= gap) {
                if (adTealCount(R, cx - half, cx + half, y) > need) last = y;
                y++;
            }
            var y1 = last + 1;
            if (y1 - y0 >= 12 * u && y1 - y0 <= 40 * u) {
                var minX = R.w;
                for (var yy = y0; yy < y1; yy++) {
                    for (var xx = Math.max(0, cx - Math.round(80 * u)); xx < Math.min(R.w, cx + Math.round(80 * u)); xx++) {
                        if (adIsTeal(R, xx, yy) && xx < minX) minX = xx;
                    }
                }
                out.push({ col: col, bx: minX, by: y0 });
            }
            y = y1;
        }
    });
    out.sort(function (a, b) { return a.by - b.by || a.col - b.col; });
    return out;
}
function adIsTeal(R, x, y) {
    var k = (y * R.w + x) * 4, r = R.d[k], g = R.d[k + 1], b = R.d[k + 2];
    return r < 60 && g > 130 && b > 160 && b - g > 10 && b - g < 50;
}
function adTealCount(R, x0, x1, y) {
    var n = 0;
    for (var x = Math.max(0, x0); x < Math.min(R.w, x1); x++) if (adIsTeal(R, x, y)) n++;
    return n;
}

// Badge rows: badges within 10 px (at 1080) of each other.
function adBadgeRows(badges, u) {
    var rows = [];
    badges.forEach(function (b) {
        var row = rows.length ? rows[rows.length - 1] : null;
        if (row && Math.abs(b.by - row.by) <= 10 * u) row.badges.push(b);
        else rows.push({ by: b.by, badges: [b] });
    });
    rows.forEach(function (r) {
        var cols = r.badges.map(function (b) { return b.col; });
        r.top = cols.indexOf(1) >= 0;
        r.left = r.badges.filter(function (b) { return b.col === 0; })[0] || null;
    });
    return rows;
}

// ---------------------------------------------------------------------
// Parse
// ---------------------------------------------------------------------

// `ocr(x, y, w, h, scale, whitelist, psm, prep)` reads text from the
// screenshot box (the PWA passes armyOcr over armyCropCanvas; Screen
// Parrot its Kotlin twin). Resolves to the army record described in
// screenshot-tests/army-detail/README.md.
async function adParse(R, ocr) {
    _adOffsetHints = {};
    var u = R.w / 1080, G = AD_GEOM, meta = ArmyDetailRefs.meta;
    function box(b, x0, y0) { return [(x0 || 0) + b[0] * u, (y0 || 0) + b[1] * u, b[2] * u, b[3] * u]; }
    async function read(b, scale, wl, psm, prep) { return ocr(b[0], b[1], b[2], b[3], scale, wl, psm, prep); }
    // A level number: white digits. Cut tight around them (stray edges
    // make Tesseract invent digits), then four reads vote, as the
    // Resources importer reads its counts (resourceReadCount).
    async function readInt(b) {
        var t = adTextBox(R, Math.round(b[0]), Math.round(b[1]), Math.round(b[2]), Math.round(b[3]));
        if (!t) return null;
        var variants = [[3, 8, false], [2, 8, true], [1, 7, true], [2, 13, false]];
        var tally = [];
        for (var v = 0; v < variants.length; v++) {
            var txt = (await ocr(t[0], t[1], t[2], t[3], variants[v][0], '0123456789', variants[v][1], variants[v][2])).replace(/\D/g, '');
            if (!txt) continue;
            var n = parseInt(txt, 10), found = null;
            tally.forEach(function (e) { if (e.n === n) found = e; });
            if (found) found.votes++; else tally.push({ n: n, votes: 1 });
            if (found && found.votes >= 2) break; // two agreeing reads cannot be outvoted
        }
        if (!tally.length) return null;
        var best = tally[0];
        tally.forEach(function (e) { if (e.votes > best.votes) best = e; });
        return best.n;
    }
    var result = { kind: 'armyDetail', name: '', power: null, powerApprox: false, commanderGuess: null, commanderLevel: null,
        troops: {}, champions: {}, banners: {}, warnings: [] };

    var title = await read(box(G.title), 1, '', 7, false);
    result.name = armyDetailCleanName(title);
    var m = result.name.match(/^(.+?)'s Army$/);
    result.commanderGuess = m ? m[1] : null;
    var power = armyParseCountText(await read(box(G.power), 2, '0123456789.kKmM', 7, false));
    if (power) { result.power = power.count; result.powerApprox = power.countApprox; }
    result.commanderLevel = await readInt(box(G.cmdLv));

    var rows = adBadgeRows(adFindBadges(R), u);
    var topIndex = -1;
    rows.forEach(function (r, i) { if (r.top && r.badges.length === 3) topIndex = i; });
    var champRows = rows.filter(function (r) { return !r.top && r.badges.length >= 1 && r.badges.every(function (b) { return b.col !== 1; }); });

    // Which champion row is the first (Level25/40)? It has the banners.
    var champRowSlot = [];
    for (var ci = 0; ci < champRows.length; ci++) {
        var cr = champRows[ci];
        var idx = null;
        if (topIndex >= 0) idx = ci;
        else if (cr.left || cr.badges[0]) {
            var bx0 = cr.left ? cr.left.bx : cr.badges[0].bx - Math.round((AD_COLS[2] - AD_COLS[0]) * u);
            var b1 = adMatchArt(R, u, 'banner', bx0 + G.banner1[0] * u, cr.by + G.banner1[1] * u);
            var b2 = adMatchArt(R, u, 'banner', bx0 + G.banner2[0] * u, cr.by + G.banner2[1] * u);
            if ((b1 && b1.score >= AD_MIN_SCORE.banner) || (b2 && b2.score >= AD_MIN_SCORE.banner)) idx = 0;
            else if (champRows.length === 2) idx = ci;
            else { idx = 1; result.warnings.push('Champion row order guessed (no banners or top row in view).'); }
        }
        champRowSlot.push(idx);
    }

    if (topIndex >= 0) {
        for (var t = 0; t < 3; t++) {
            var b = rows[topIndex].badges[t];
            result.troops['Level0Slot' + (b.col + 1)] = await adReadTroop(R, u, b, read, readInt);
        }
    }
    for (var ri = 0; ri < champRows.length; ri++) {
        var row = champRows[ri], slotIdx = champRowSlot[ri];
        if (slotIdx == null || slotIdx > 1) continue;
        for (var bi = 0; bi < row.badges.length; bi++) {
            var bb = row.badges[bi];
            var slot = ['Level25', 'Level40', 'Level60', 'Level80'][slotIdx * 2 + (bb.col === 2 ? 1 : 0)];
            result.troops[slot] = await adReadTroop(R, u, bb, read, readInt);
            var champ = adMatchArt(R, u, 'champ', bb.bx + G.champ[0] * u, bb.by + G.champ[1] * u);
            if (champ && champ.score >= AD_MIN_SCORE.champ && bb.by + (G.champ[1] - 100) * u >= 0) {
                var stars = adStars(R, u, bb.bx, bb.by);
                result.champions[slot] = { name: champ.id, score: round4(champ.score), level: await readInt(box(G.champLv, bb.bx, bb.by)),
                    stars: stars.full, starPartial: stars.partial };
            }
        }
        if (slotIdx === 0) {
            var lb = row.left ? row.left.bx : row.badges[0].bx - Math.round((AD_COLS[2] - AD_COLS[0]) * u);
            var specs = [['Level45', G.banner1, G.bannerLv1], ['Level100', G.banner2, G.bannerLv2]];
            for (var si = 0; si < specs.length; si++) {
                var sp = specs[si];
                var cy = row.by + sp[1][1] * u;
                if (cy - 95 * u < 0 || cy + 95 * u > R.h) continue;
                var ban = adMatchArt(R, u, 'banner', lb + sp[1][0] * u, cy);
                if (!ban || ban.score < AD_MIN_SCORE.banner) continue;
                var info = (meta.banners[ban.id] || [])[0] || { type: ban.id, tier: null };
                result.banners[sp[0]] = { type: info.type, tier: info.tier, icon: ban.id, score: round4(ban.score),
                    lv: await readInt(box(sp[2], lb, row.by)) };
            }
        }
    }
    return result;
}

// A troop count (white digits on the teal badge): tight box, then the
// four reads of resourceReadCount vote; armyParseCountText parses k/m.
async function adReadCount(R, b, read) {
    var t = adTextBox(R, Math.round(b[0]), Math.round(b[1]), Math.round(b[2]), Math.round(b[3]));
    if (!t) return null;
    var variants = [[3, 8, false], [2, 8, true], [1, 7, true], [2, 13, false]];
    var tally = [];
    for (var v = 0; v < variants.length; v++) {
        var p = armyParseCountText(await read(t, variants[v][0], '0123456789.kKmM', variants[v][1], variants[v][2]));
        if (!p) continue;
        var found = null;
        tally.forEach(function (e) { if (e.p.count === p.count && e.p.countApprox === p.countApprox) found = e; });
        if (found) found.n++; else tally.push({ p: p, n: 1 });
        if (found && found.n >= 2) break; // two agreeing reads cannot be outvoted
    }
    if (!tally.length) return null;
    var best = tally[0];
    tally.forEach(function (e) { if (e.n > best.n) best = e; });
    return best.p;
}

function round4(v) { return Math.round(v * 10000) / 10000; }

async function adReadTroop(R, u, b, read, readInt) {
    var G = AD_GEOM, meta = ArmyDetailRefs.meta;
    var troop = { unitClass: null, tier: null, unit: null, score: null, count: 0, countApprox: false,
        weaponElement: 'Physical', armorElement: 'Physical', gear: {} };
    var cb = [b.bx + G.count[0] * u, b.by + G.count[1] * u, G.count[2] * u, G.count[3] * u];
    var cnt = await adReadCount(R, cb, read);
    if (cnt) { troop.count = cnt.count; troop.countApprox = cnt.countApprox; }
    var unit = adMatchArt(R, u, 'unit', b.bx + G.unit[0] * u, b.by + G.unit[1] * u);
    if (unit && unit.score >= AD_MIN_SCORE.unit) {
        var parts = unit.id.split('-');
        troop.unit = unit.id; troop.score = round4(unit.score);
        troop.unitClass = AD_UNIT_CLASS[parts[0]] || null; troop.tier = parseInt(parts[1], 10);
    }
    var unitName = troop.unitClass ? AD_GEAR_UNIT[troop.unitClass] : null;
    for (var g = 0; g < 3; g++) {
        var slot = AD_GEAR_SLOTS[g];
        var gx = b.bx + (G.gear[0] + g * G.gearPitch) * u, gy = b.by + G.gear[1] * u;
        var el = g < 2 ? adElement(R, u, b.bx + (G.elem[0] + g * G.gearPitch) * u, b.by + G.elem[1] * u) : null;
        if (g === 0) troop.weaponElement = el; else if (g === 1) troop.armorElement = el;
        if (!unitName) continue;
        var icons = Object.keys(meta.gear).filter(function (icon) {
            return meta.gear[icon].some(function (it) { return it.k === slot && it.u.indexOf(unitName) >= 0; });
        });
        var gm = adMatchArt(R, u, 'gear', gx, gy, icons);
        if (!gm || gm.score < AD_MIN_SCORE.gear) continue;
        if (_adFoundGear.indexOf(gm.id) < 0) _adFoundGear.push(gm.id);
        var colour = adSquareColour(R, gx + gm.dx * u, gy + gm.dy * u, 41 * u);
        var items = meta.gear[gm.id].filter(function (it) { return it.k === slot && it.u.indexOf(unitName) >= 0; });
        var byTier = items.filter(function (it) { return AD_COLOUR_TIER[colour] && it.t === AD_COLOUR_TIER[colour]; });
        if (byTier.length) items = byTier;
        if (el) {
            var byEl = items.filter(function (it) { return (it.el || 'Physical') === el; });
            if (byEl.length) items = byEl;
        }
        var lb = [b.bx + (G.gearLv[0] + g * G.gearPitch) * u, b.by + G.gearLv[1] * u, G.gearLv[2] * u, G.gearLv[3] * u];
        troop.gear[slot] = { id: items[0].id, icon: gm.id, lv: await readInt(lb), score: round4(gm.score), colour: colour,
            alternatives: items.length - 1 };
    }
    return troop;
}

function armyDetailCleanName(text) {
    var t = String(text || '').replace(/\s+/g, ' ').replace(/[‘’`]/g, "'").trim();
    t = t.replace(/'\s*s\s*Army\b/i, "'s Army").replace(/\s*'s Army.*$/, "'s Army");
    // A long name truncated by the title box ("Disappointment's A")
    // is still that army: complete the suffix so both parts of the
    // pair key on the same top name.
    t = t.replace(/'\s*s\s*A(?:r|rm)?$/i, "'s Army");
    return t;
}

// Reference data, loaded once.
var _armyDetailRefsPromise = null;
function armyDetailLoadRefs(base) {
    if (_armyDetailRefsPromise) return _armyDetailRefsPromise;
    var root = base || (typeof BaseUrl === 'function' ? BaseUrl('assets/Data/') : 'assets/Data/');
    _armyDetailRefsPromise = Promise.all([
        fetch(root + 'armyDetailRefs.json?v=1').then(function (r) { return r.json(); }),
        fetch(root + 'armyDetailRefs.bin?v=1').then(function (r) { return r.arrayBuffer(); })
    ]).then(function (res) {
        ArmyDetailRefs = { meta: res[0], vecs: new Uint8Array(res[1]) };
        return ArmyDetailRefs;
    }, function (e) { _armyDetailRefsPromise = null; throw e; });
    return _armyDetailRefsPromise;
}

// Is this the detail screen? Title "<name>'s Army" plus at least one
// troop badge. Cheap: one title read.
async function armyDetailLooksLike(canvas) {
    var R = adRaster(canvas), u = R.w / 1080, b = AD_GEOM.title;
    var t = await armyOcr(armyCropCanvas(canvas, b[0] * u, b[1] * u, b[2] * u, b[3] * u, 1), '', 7, false);
    // "'s Army", or a long name truncated to "'s A…" by the box.
    return /'\s*s\s*A(?:rmy|r|rm)?\b/i.test(t) && adFindBadges(R).length > 0;
}

// PWA entry point: image or canvas -> army record. `foundGear`
// (optional, from adFoundGearSet) carries gear icons identified in
// earlier screenshots of the same batch; it is updated in place.
async function parseArmyDetailImage(img, foundGear) {
    _adFoundGear = foundGear || [];
    await armyDetailLoadRefs();
    var canvas = img;
    if (!(img instanceof HTMLCanvasElement)) {
        canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width; canvas.height = img.naturalHeight || img.height;
        canvas.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
    }
    var R = adRaster(canvas);
    return adParse(R, function (x, y, w, h, scale, wl, psm, prep) {
        return armyOcr(armyCropCanvas(canvas, x, y, w, h, scale), wl, psm, prep);
    });
}

// ---------------------------------------------------------------------
// Applying a read to the armies (PWA only)
// ---------------------------------------------------------------------

// Write one army detail read into `template`: the army whose name
// matches (else a new army), only the slots the screenshot showed.
// The game lets a champion lead one army only, so a champion read here
// leaves any other army of the template. Returns a summary.
function armyDetailApply(template, parsed) {
    var key = String(parsed.name || '').toLowerCase();
    var idx = -1;
    template.armies.forEach(function (a, i) { if (idx < 0 && key && String(a.name || '').toLowerCase() === key) idx = i; });
    var created = false;
    if (idx < 0) {
        if (template.armies.length >= ARMY_TEMPLATE_MAX_ARMIES) return { error: 'The template is full (' + ARMY_TEMPLATE_MAX_ARMIES + ' armies).' };
        template.armies.push(emptyTemplateArmy(parsed.name || 'Imported Army'));
        idx = template.armies.length - 1;
        created = true;
    }
    var army = template.armies[idx];
    if (!army.champions) army.champions = { Level25: null, Level40: null, Level60: null, Level80: null };
    if (!army.banners) army.banners = { Level45: null, Level100: null };
    if (parsed.power != null) army.power = parsed.power;
    if (!army.commander && parsed.commanderGuess && typeof Nobles !== 'undefined' && Nobles[parsed.commanderGuess]) army.commander = parsed.commanderGuess;
    var summary = { army: army.name, created: created, troops: 0, gear: 0, champions: 0, banners: 0 };
    Object.keys(parsed.troops || {}).forEach(function (slot) {
        var ti = ARMY_TROOP_SLOTS.indexOf(slot), t = parsed.troops[slot];
        if (ti < 0 || !t) return;
        var tr = army.troops[ti] || emptyTemplateTroop();
        if (t.unitClass) { tr.unitClass = t.unitClass; tr.tier = t.tier; }
        if (t.count) { tr.count = t.count; tr.countApprox = !!t.countApprox; }
        tr.weaponElement = t.weaponElement || 'Physical';
        tr.armorElement = t.armorElement || 'Physical';
        var gear = {};
        Object.keys(t.gear || {}).forEach(function (gs) {
            var g = t.gear[gs];
            gear[gs] = { id: g.id, lv: g.lv || 1 };
            summary.gear++;
        });
        if (Object.keys(gear).length) tr.gear = gear;
        army.troops[ti] = tr;
        summary.troops++;
    });
    Object.keys(parsed.champions || {}).forEach(function (slot) {
        var name = parsed.champions[slot].name;
        if (typeof canonicalChampionName === 'function') name = canonicalChampionName(name);
        template.armies.forEach(function (a, i) {
            if (i === idx || !a.champions) return;
            Object.keys(a.champions).forEach(function (s) { if (a.champions[s] === name) a.champions[s] = null; });
        });
        army.champions[slot] = name;
        summary.champions++;
    });
    Object.keys(parsed.banners || {}).forEach(function (slot) {
        var b = parsed.banners[slot];
        army.banners[slot] = { Type: b.type, Tier: b.tier, Lv: b.lv || 1 };
        summary.banners++;
    });
    template.updatedAt = Date.now();
    return summary;
}

function armyDetailReportText(parsed, summary) {
    var lines = [];
    lines.push((summary.created ? 'Added ' : 'Updated ') + '"' + summary.army + '": ' + summary.troops + ' troops, ' +
        summary.gear + ' gear, ' + summary.champions + ' champions, ' + summary.banners + ' banners.');
    Object.keys(parsed.troops).forEach(function (slot) {
        var t = parsed.troops[slot];
        var label = t.unitClass && typeof armyClassLabel === 'function' ? armyClassLabel(t.unitClass) : (t.unit || 'Unknown');
        var gear = AD_GEAR_SLOTS.map(function (gs) { var g = t.gear[gs]; return g ? (armyGearItem(g.id) || { name: g.id }).name + ' lv ' + g.lv : '—'; });
        lines.push(slot + ': ' + label + ' ' + (t.tier ? ARMY_ROMAN[t.tier - 1] : '?') + ' × ' + t.count + ' · ' + gear.join(' / '));
    });
    Object.keys(parsed.champions).forEach(function (slot) {
        var c = parsed.champions[slot];
        lines.push(slot + ' champion: ' + c.name + (c.level ? ' lv ' + c.level : '') + ' · ' + c.stars + '★');
    });
    Object.keys(parsed.banners).forEach(function (slot) {
        var b = parsed.banners[slot];
        lines.push(slot + ' banner: ' + b.type + (b.lv ? ' lv ' + b.lv : ''));
    });
    (parsed.warnings || []).forEach(function (w) { lines.push('⚠ ' + w); });
    lines.push('Scroll and import another screenshot of the same army for the slots not in view.');
    return lines.join('\n');
}

function renderArmyDetailReport(text, titleText) {
    var holder = document.getElementById('armyImportReport');
    if (!holder) return;
    var section = document.getElementById('armyImportSection');
    if (section) section.style.display = 'block';
    holder.innerHTML = '';
    holder.style.display = 'block';
    var head = document.createElement('div');
    head.className = 'armyReportHead';
    var title = document.createElement('span');
    title.innerText = titleText || 'Army detail import';
    head.appendChild(title);
    var closeBtn = document.createElement('button');
    closeBtn.className = 'deleteBtn armyReportClose';
    closeBtn.innerText = 'X';
    closeBtn.onclick = function () { holder.style.display = 'none'; };
    head.appendChild(closeBtn);
    holder.appendChild(head);
    var pre = document.createElement('pre');
    pre.className = 'armyReportText';
    pre.style.whiteSpace = 'pre-wrap';
    pre.innerText = text;
    holder.appendChild(pre);
}

// Import one army detail record (from a screenshot here or from Screen
// Parrot) into the active template. Returns the report text.
function armyDetailImportRecord(parsed) {
    var template = armyImportEnsureTemplate(parsed.name ? 'Imported Armies' : null);
    if (!template) return 'You already have the maximum of ' + ARMY_TEMPLATE_MAX_TEMPLATES + ' templates — delete one before importing.';
    armyGearData(null);
    var summary = armyDetailApply(template, parsed);
    if (summary.error) return summary.error;
    saveArmyTemplates();
    if (typeof renderArmyTemplateBar === 'function') renderArmyTemplateBar();
    if (typeof renderArmyTemplateCards === 'function') renderArmyTemplateCards();
    return armyDetailReportText(parsed, summary);
}
