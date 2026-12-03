// My Resources — screenshot import of the game's Resources screen.
//
// The player screenshots the game's one scrollable Resources screen
// (Currencies / Materials / Mined Resources / Noble Trait Resources /
// Temporary Resources / Quest Crafting Materials / Crafting Materials,
// ~186 entries in a strict 4-column grid of icon tile + count). This
// module reads the on-hand stock from 1-4 overlapping screenshots into
// the MyResources store so the calculators can show have / need /
// shortfall instead of cost alone.
//
// Method (the scope doc's trust model):
// - WHICH resource: icon template matching against the app's own
//   resource icon art, never OCR of names. Mined resources are tiered
//   by TILE BACKGROUND COLOUR — the same gem/ingot/bottle art sits on
//   tan / green / blue tiles and each colour is a different resource
//   (Common / Uncommon / Rare), so mined identification is art + tile
//   colour together. Purple mined tiles are the Mysterious Ore set,
//   whose six grades share two icons and cannot be told apart — those
//   are reported unread, never guessed.
// - HOW MANY: OCR of the count text beside each tile, reusing the
//   armies importer's dual-read arbitration (armyOcr +
//   armyPickCountParse / armyParseCountText) — k/m-suffixed values are
//   flagged approximate, plain integers exact.
// - Imports land in an editable review list before anything is saved;
//   a re-import overwrites only the resources it actually read.
//
// Store: localStorage['MyResources'] =
//   { resourceKey: { qty, approx, updatedAt } }
// keyed on the app's resource vocabulary (resourceToImage keys plus
// Food / Wood / Gold / Champion XP and the icon-less building inputs).
// It rides the kmSync TRADING blob group (no server change), and saves
// also mirror quantities into the Trading Post's 'Resources' store for
// the keys that store carries.

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

// Mined families: one badge icon carries the family art (the tier
// variants in the app are the same art); the tile colour picks the key.
var ResourceMinedFamilies = [
    { name: 'Ruby', icon: 'Icons/Ruby1.webp' },
    { name: 'Bronze', icon: 'Icons/Bronze1.webp' },
    { name: 'Salt', icon: 'Icons/Salt1.webp' },
    { name: 'Emerald', icon: 'Icons/Emerald1.webp' },
    { name: 'Iron', icon: 'Icons/Iron1.webp' },
    { name: 'Sulphur', icon: 'Icons/Sulfur1.webp' },
    { name: 'Sapphire', icon: 'Icons/Sapphire1.webp' },
    { name: 'Steel', icon: 'Icons/Steel1.webp' },
    { name: 'Mercury', icon: 'Icons/Mercury1.webp' }
];
var ResourceTierByTileColour = { tan: 'Common', green: 'Uncommon', blue: 'Rare' };

// Single resources matched by their own art.
// mode 'badge': circular badge icon — match the central art only.
// mode 'art':   transparent art — match the opaque pixels.
// mode 'tile':  the icon IS the whole game tile — compare whole tiles.
// NOTE: Silver / Gold / Wood / Food / Stone are NOT here — the app's
// icons for them (a crown button, gold bars, logs, meat-and-wheat,
// smooth boulders) are not the art the game's Resources screen uses,
// so they can never be read honestly; they live in the manual list
// below instead (verified against the fixture screenshots).
var ResourceSingles = [
    { key: 'Noble XP', icon: 'Icons/Family_XP.webp', mode: 'tile', section: 'Currencies' },
    { key: 'Champion XP', icon: 'Icons/Champion_XP.webp', mode: 'tile', section: 'Currencies' },
    { key: 'Enforcer Merit', icon: 'Icons/Enforcer_Merit.webp', mode: 'tile', section: 'Currencies' },
    { key: 'Guardian Merit', icon: 'Icons/Guardian_Merit.webp', mode: 'tile', section: 'Currencies' },
    { key: 'Harbinger Merit', icon: 'Icons/Harbinger_Merit.webp', mode: 'tile', section: 'Currencies' },
    { key: 'Barter Merit', icon: 'Icons/Barter_Merit.webp', mode: 'tile', section: 'Currencies' },
    { key: 'Delve Merit', icon: 'Icons/Delve_Merit.webp', mode: 'tile', section: 'Currencies' },
    { key: 'Automation Merit', icon: 'Icons/Automation_Merit.webp', mode: 'tile', section: 'Currencies' }
];
// Mined ores: distinct art per family, always on a tan tile.
var ResourceOres = [
    { key: 'Ruby Ore', icon: 'Icons/Rubyore.webp' },
    { key: 'Bronze Ore', icon: 'Icons/Bronzeore.webp' },
    { key: 'Salt Ore', icon: 'Icons/Saltore.webp' },
    { key: 'Emerald Ore', icon: 'Icons/Emeraldore.webp' },
    { key: 'Iron Ore', icon: 'Icons/Ironore.webp' },
    { key: 'Sulphur Ore', icon: 'Icons/Sulfurore.webp' },
    { key: 'Sapphire Ore', icon: 'Icons/Sapphireore.webp' },
    { key: 'Steel Ore', icon: 'Icons/Steelore.webp' },
    { key: 'Mercury Ore', icon: 'Icons/Mercuryore.webp' }
];
// Stock keys with no app icon art: the importer can never read these;
// they exist so the stock sheet can hold hand-entered values for the
// building inputs the calculators need.
var ResourceManualKeys = [
    { key: 'Silver', section: 'Currencies' },
    { key: 'Stone', section: 'Currencies' },
    { key: 'Wood', section: 'Currencies' },
    { key: 'Food', section: 'Currencies' },
    { key: 'Gold', section: 'Currencies' },
    { key: 'Slab', section: 'Crafting Materials' },
    { key: 'Brick', section: 'Crafting Materials' },
    { key: 'Block', section: 'Crafting Materials' },
    { key: 'Enchanted Materials', section: 'Materials' },
    { key: 'Dungeon Key', section: 'Materials' },
    { key: 'Dragon Egg', section: 'Materials' },
    { key: 'Mysterious Ore (Low-Grade, Impure)', section: 'Mined Resources' },
    { key: 'Mysterious Ore (Mid-Grade, Impure)', section: 'Mined Resources' },
    { key: 'Mysterious Ore (High-Grade, Impure)', section: 'Mined Resources' },
    { key: 'Mysterious Ore (Low-Grade, Pure)', section: 'Mined Resources' },
    { key: 'Mysterious Ore (Mid-Grade, Pure)', section: 'Mined Resources' },
    { key: 'Mysterious Ore (High-Grade, Pure)', section: 'Mined Resources' }
];

var ResourceSections = ['Currencies', 'Materials', 'Mined Resources',
    'Noble Trait Resources', 'Temporary Resources',
    'Quest Crafting Materials', 'Crafting Materials'];

// Every stock key the sheet lists, grouped by home section.
function resourceCatalogKeys() {
    var out = [];
    ResourceSingles.forEach(function (s) { out.push({ key: s.key, section: s.section, icon: s.icon }); });
    ResourceMinedFamilies.forEach(function (f) {
        ['Common', 'Uncommon', 'Rare'].forEach(function (tier) {
            out.push({ key: tier + ' ' + f.name, section: 'Mined Resources', icon: f.icon });
        });
    });
    ResourceOres.forEach(function (o) { out.push({ key: o.key, section: 'Mined Resources', icon: o.icon }); });
    ResourceManualKeys.forEach(function (m) { out.push({ key: m.key, section: m.section, icon: null }); });
    return out;
}

function resourceIconForKey(key) {
    if (typeof resourceToImage !== 'undefined' && resourceToImage[key]) return resourceToImage[key];
    if (typeof tradeResourceImage !== 'undefined' && tradeResourceImage[key]) return tradeResourceImage[key];
    var found = null;
    resourceCatalogKeys().forEach(function (e) { if (e.key === key && e.icon) found = e.icon; });
    return found;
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
// totals by dataset resource id. Both resolve to stock keys here.
var ResourceBuildingAliases = {
    'EnchantedMaterials': 'Enchanted Materials',
    'DungeonKey': 'Dungeon Key',
    'DragonEgg': 'Dragon Egg'
};
function resourceStockKeyForBuilding(displayKey) {
    return ResourceBuildingAliases[displayKey] || displayKey;
}
var ResourceResearchAliases = {
    'wood': 'Wood',
    'mat.mineral.a.1': 'Common Salt',
    'mat.mineral.a.2': 'Uncommon Salt',
    'mat.mineral.b.1': 'Common Sulphur',
    'mat.mineral.b.2': 'Uncommon Sulphur',
    'mat.mineral.c.1': 'Common Mercury',
    'mat.mineral.c.2': 'Uncommon Mercury'
};
function resourceStockKeyForResearch(resId) {
    return ResourceResearchAliases[resId] || null;
}

function resourceFmtQty(n) {
    return (Math.round(n * 100) / 100).toLocaleString('en-US');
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
// Templates (built once from the app's icon files)
// ---------------------------------------------------------------------------

var RESOURCE_TEMPLATE_SIZE = 56;
var _resourceTemplatesPromise = null;

function resourceLoadImage(src) {
    return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = src;
    });
}

// A template: per-channel pixel arrays at RESOURCE_TEMPLATE_SIZE^2, a
// 0/1 mask, and the masked per-channel mean/variance precomputed.
function resourceMakeTemplate(img, mode) {
    var S = RESOURCE_TEMPLATE_SIZE;
    var canvas = document.createElement('canvas');
    canvas.width = S; canvas.height = S;
    var ctx = canvas.getContext('2d');
    if (mode === 'badge') {
        // Central 66% of the badge: the family art lives there; the
        // badge ring and disc are not in the game tile.
        var sw = img.naturalWidth, sh = img.naturalHeight;
        var cw = sw * 0.66, ch = sh * 0.66;
        ctx.drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, S, S);
    } else {
        ctx.drawImage(img, 0, 0, S, S);
    }
    var data = ctx.getImageData(0, 0, S, S).data;
    var mask = new Float32Array(S * S);
    if (mode === 'tile') {
        mask.fill(1);
    } else if (mode === 'art') {
        for (var i = 0; i < S * S; i++) mask[i] = data[i * 4 + 3] > 127 ? 1 : 0;
    } else { // badge: opaque AND far from the badge disc colour
        // Disc reference = median of the four crop corners (edge
        // midpoints can land on wide art — Steel's ingot reaches the
        // left edge and would make the art its own reference).
        var cornerIdx = [[3, 3], [S - 4, 3], [3, S - 4], [S - 4, S - 4]].map(function (pt) {
            return (pt[1] * S + pt[0]) * 4;
        });
        var cornerSums = cornerIdx.map(function (ci) { return data[ci] + data[ci + 1] + data[ci + 2]; });
        var order = [0, 1, 2, 3].sort(function (a, b) { return cornerSums[a] - cornerSums[b]; });
        var ciA = cornerIdx[order[1]], ciB = cornerIdx[order[2]];
        var dr = (data[ciA] + data[ciB]) / 2, dg = (data[ciA + 1] + data[ciB + 1]) / 2, db = (data[ciA + 2] + data[ciB + 2]) / 2;
        for (var j = 0; j < S * S; j++) {
            if (data[j * 4 + 3] <= 127) { mask[j] = 0; continue; }
            var dist = Math.abs(data[j * 4] - dr) + Math.abs(data[j * 4 + 1] - dg) + Math.abs(data[j * 4 + 2] - db);
            mask[j] = dist > 70 ? 1 : 0;
        }
    }
    var channels = [new Float32Array(S * S), new Float32Array(S * S), new Float32Array(S * S)];
    var count = 0;
    for (var p = 0; p < S * S; p++) {
        channels[0][p] = data[p * 4];
        channels[1][p] = data[p * 4 + 1];
        channels[2][p] = data[p * 4 + 2];
        count += mask[p];
    }
    if (count < 30) return null;
    var mean = [0, 0, 0], variance = [0, 0, 0];
    var satSum = 0;
    var brightVals = [];
    for (var sp = 0; sp < S * S; sp++) {
        if (!mask[sp]) continue;
        var mxC = Math.max(channels[0][sp], channels[1][sp], channels[2][sp]);
        var mnC = Math.min(channels[0][sp], channels[1][sp], channels[2][sp]);
        satSum += mxC === 0 ? 0 : (mxC - mnC) / mxC;
        brightVals.push((channels[0][sp] + channels[1][sp] + channels[2][sp]) / 3);
    }
    brightVals.sort(function (a, b) { return a - b; });
    var dqCount = Math.max(1, Math.floor(brightVals.length / 4));
    var dqSum = 0;
    for (var dq = 0; dq < dqCount; dq++) dqSum += brightVals[dq];
    var darkQ = dqSum / dqCount;
    for (var c = 0; c < 3; c++) {
        var sum = 0;
        for (var q = 0; q < S * S; q++) sum += channels[c][q] * mask[q];
        mean[c] = sum / count;
        var vsum = 0;
        for (var r = 0; r < S * S; r++) {
            var d = (channels[c][r] - mean[c]) * mask[r];
            vsum += d * d;
        }
        variance[c] = vsum;
    }
    return { channels: channels, mask: mask, count: count, mean: mean, variance: variance, mode: mode, meanSat: satSum / count, darkQ: darkQ };
}

function resourceTemplates() {
    if (_resourceTemplatesPromise) return _resourceTemplatesPromise;
    _resourceTemplatesPromise = (async function () {
        var templates = [];
        var jobs = [];
        ResourceMinedFamilies.forEach(function (f) {
            jobs.push(resourceLoadImage(BaseUrl('assets/' + f.icon)).then(function (img) {
                if (!img) return;
                var t = resourceMakeTemplate(img, 'badge');
                if (t) templates.push({ kind: 'family', name: f.name, template: t });
            }));
        });
        ResourceOres.forEach(function (o) {
            jobs.push(resourceLoadImage(BaseUrl('assets/' + o.icon)).then(function (img) {
                if (!img) return;
                var t = resourceMakeTemplate(img, 'art');
                if (t) templates.push({ kind: 'key', key: o.key, template: t });
            }));
        });
        ResourceSingles.forEach(function (s) {
            jobs.push(resourceLoadImage(BaseUrl('assets/' + s.icon)).then(function (img) {
                if (!img) return;
                var t = resourceMakeTemplate(img, s.mode);
                if (t) templates.push({ kind: 'key', key: s.key, template: t });
            }));
        });
        await Promise.all(jobs);
        return templates;
    })();
    return _resourceTemplatesPromise;
}

// Masked correlation of a cell crop (ImageData at template size)
// against one template. colour=false gives the grayscale score used
// for the cheap first pass.
function resourceScoreCell(cellData, template, colour) {
    var S = RESOURCE_TEMPLATE_SIZE;
    var mask = template.mask, count = template.count;
    if (!colour) {
        var tGray = template.gray;
        if (!tGray) {
            tGray = new Float32Array(S * S);
            for (var i = 0; i < S * S; i++) {
                tGray[i] = 0.299 * template.channels[0][i] + 0.587 * template.channels[1][i] + 0.114 * template.channels[2][i];
            }
            template.gray = tGray;
            var gm = 0;
            for (var j = 0; j < S * S; j++) gm += tGray[j] * mask[j];
            template.grayMean = gm / count;
            var gv = 0;
            for (var k = 0; k < S * S; k++) { var gd = (tGray[k] - template.grayMean) * mask[k]; gv += gd * gd; }
            template.grayVariance = gv;
        }
        var sum = 0;
        for (var p = 0; p < S * S; p++) {
            sum += (0.299 * cellData[p * 4] + 0.587 * cellData[p * 4 + 1] + 0.114 * cellData[p * 4 + 2]) * mask[p];
        }
        var meanI = sum / count;
        var num = 0, varI = 0;
        for (var q = 0; q < S * S; q++) {
            var g = 0.299 * cellData[q * 4] + 0.587 * cellData[q * 4 + 1] + 0.114 * cellData[q * 4 + 2];
            var dI = (g - meanI) * mask[q];
            num += (tGray[q] - template.grayMean) * dI;
            varI += dI * dI;
        }
        var den = Math.sqrt(template.grayVariance * varI);
        return den > 1e-6 ? num / den : 0;
    }
    var total = 0;
    for (var c = 0; c < 3; c++) {
        var s = 0;
        for (var p2 = 0; p2 < S * S; p2++) s += cellData[p2 * 4 + c] * mask[p2];
        var mI = s / count;
        var n2 = 0, v2 = 0;
        for (var q2 = 0; q2 < S * S; q2++) {
            var d2 = (cellData[q2 * 4 + c] - mI) * mask[q2];
            n2 += (template.channels[c][q2] - template.mean[c]) * d2;
            v2 += d2 * d2;
        }
        var dn = Math.sqrt(template.variance[c] * v2);
        total += dn > 1e-6 ? n2 / dn : 0;
    }
    return total / 3;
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

// Bands of "tile-bright" rows/columns from a 0/1 mask projection.
function resourceBands(projection, threshold, minLength) {
    var out = [], start = -1;
    for (var i = 0; i < projection.length; i++) {
        if (projection[i] > threshold && start < 0) start = i;
        if (projection[i] <= threshold && start >= 0) {
            if (i - start >= minLength) out.push([start, i - 1]);
            start = -1;
        }
    }
    if (start >= 0 && projection.length - start >= minLength) out.push([start, projection.length - 1]);
    return out;
}

// Split an over-tall band at its internal projection valley: long
// count strings (641.06m) are bright enough to bridge the gap
// between two tile rows into one band.
function resourceSplitBands(bands, projection, u) {
    var out = [];
    bands.forEach(function (b) {
        if (b[1] - b[0] <= 110 * u) { out.push(b); return; }
        var peak = 0;
        for (var i = b[0]; i <= b[1]; i++) peak = Math.max(peak, projection[i]);
        var mid0 = b[0] + Math.floor((b[1] - b[0]) * 0.2), mid1 = b[1] - Math.floor((b[1] - b[0]) * 0.2);
        var minRow = -1, minVal = Infinity;
        for (var j = mid0; j <= mid1; j++) {
            if (projection[j] < minVal) { minVal = projection[j]; minRow = j; }
        }
        if (minRow > 0 && minVal < peak * 0.4) {
            out.push([b[0], minRow - 1], [minRow + 1, b[1]]);
        } else out.push(b);
    });
    return out;
}

// Fit a regular pitch to band starts and fill a single missing row
// where a gap is about two pitches. Larger gaps are section
// boundaries (header + panel padding) — never filled.
function resourceFitPitch(tops) {
    if (tops.length < 3) return tops;
    var diffs = [];
    for (var i = 1; i < tops.length; i++) {
        var d = tops[i] - tops[i - 1];
        if (d > 60 && d < 160) diffs.push(d);
    }
    if (!diffs.length) return tops;
    diffs.sort(function (a, b) { return a - b; });
    var pitch = diffs[Math.floor(diffs.length / 2)];
    var filled = [tops[0]];
    for (var j = 1; j < tops.length; j++) {
        var gap = tops[j] - filled[filled.length - 1];
        if (gap > pitch * 1.6 && gap < pitch * 2.4) {
            filled.push(Math.round(filled[filled.length - 1] + pitch));
        }
        filled.push(tops[j]);
    }
    return filled;
}

// Tile background colour class from RGB samples around the art.
function resourceTileColour(mat, cx, cy, w, h) {
    var pts = [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38], [0, -0.42], [0, 0.42]];
    var samples = [];
    var data = mat.data;
    for (var i = 0; i < pts.length; i++) {
        var px = Math.max(0, Math.min(mat.cols - 1, Math.round(cx + pts[i][0] * w)));
        var py = Math.max(0, Math.min(mat.rows - 1, Math.round(cy + pts[i][1] * h)));
        var idx = (py * mat.cols + px) * mat.channels();
        samples.push([data[idx], data[idx + 1], data[idx + 2]]); // R, G, B (cv.imread order)
    }
    samples.sort(function (a, b) { return (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]); });
    var mid = samples[Math.floor(samples.length / 2)];
    var r = mid[0], g = mid[1], b = mid[2];
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var sat = mx === 0 ? 0 : (mx - mn) / mx * 255;
    if (sat < 42) return 'grey';
    var hue;
    if (mx === r) hue = 30 * (((g - b) / (mx - mn)) % 6);
    else if (mx === g) hue = 30 * ((b - r) / (mx - mn) + 2);
    else hue = 30 * ((r - g) / (mx - mn) + 4);
    if (hue < 0) hue += 180;
    if (hue <= 32) return 'tan';
    if (hue <= 80) return 'green';
    if (hue <= 112) return 'blue';
    return 'purple';
}

function resourceCellImageData(mat, cx, cy, size) {
    var S = RESOURCE_TEMPLATE_SIZE;
    var x = Math.round(cx - size / 2), y = Math.round(cy - size / 2);
    var roi = mat.roi(new cv.Rect(
        Math.max(0, Math.min(mat.cols - size, x)),
        Math.max(0, Math.min(mat.rows - size, y)), size, size));
    var resized = new cv.Mat();
    cv.resize(roi, resized, new cv.Size(S, S), 0, 0, cv.INTER_AREA);
    var canvas = document.createElement('canvas');
    canvas.width = S; canvas.height = S;
    cv.imshow(canvas, resized);
    roi.delete(); resized.delete();
    return canvas.getContext('2d').getImageData(0, 0, S, S).data;
}

var RESOURCE_MIN_SCORE = 0.48;
var RESOURCE_MIN_MARGIN = 0.06;

// Parse one screenshot (HTMLImageElement) into
// { entries: [{key, section, qty, approx, score}], unread: [{section, row, col, thumb}] }
async function resourceParseScreenshot(img, templates, onProgress) {
    var W = img.naturalWidth, H = img.naturalHeight;
    var u = W / 945; // fixtures are 945 wide; scale all geometry by u
    var source = document.createElement('canvas');
    source.width = W; source.height = H;
    source.getContext('2d').drawImage(img, 0, 0);
    var mat = cv.imread(source);
    var hsv = new cv.Mat();
    cv.cvtColor(mat, hsv, cv.COLOR_RGB2HSV);
    var channels = new cv.MatVector();
    cv.split(hsv, channels);
    var vChan = channels.get(2), sChan = channels.get(1);
    var bright = new cv.Mat(), unsaturated = new cv.Mat();
    cv.threshold(vChan, bright, 132, 255, cv.THRESH_BINARY);
    cv.threshold(sChan, unsaturated, 195, 255, cv.THRESH_BINARY_INV);
    var mask = new cv.Mat();
    cv.bitwise_and(bright, unsaturated, mask);
    bright.delete(); unsaturated.delete(); channels.delete(); hsv.delete();
    // The scrollbar strip on the right edge is bright too — exclude it.
    var scrollRoi = mask.roi(new cv.Rect(Math.floor(W * 0.95), 0, W - Math.floor(W * 0.95), H));
    scrollRoi.setTo(new cv.Scalar(0));
    scrollRoi.delete();

    var maskData = mask.data;
    var rowProj = new Array(H).fill(0), colProj = new Array(W).fill(0);
    for (var y = 0; y < H; y++) {
        var rowBase = y * W;
        for (var x = 0; x < W; x++) {
            if (maskData[rowBase + x]) { rowProj[y]++; colProj[x]++; }
        }
    }
    var rowBands = resourceSplitBands(resourceBands(rowProj, 150 * u, 24 * u), rowProj, u);
    // Tall bands are tile rows (a tile's bright core is ~73 tall).
    // Short bands are either dim tile rows (dark gems/ingots read
    // shorter) or section header text (~44-57 tall). A short band
    // that overlaps an existing row's tile span is that row's band;
    // any other short band is OCR'd — a section-name match makes it
    // a header, otherwise (away from the screen edges) it is a dim
    // tile row the tall-band pass missed.
    var tallTops = rowBands.filter(function (b) { return b[1] - b[0] >= 62 * u; })
        .map(function (b) { return b[0]; });
    var rowTops = resourceFitPitch(tallTops);
    var headerBands = [];
    rowBands.forEach(function (b) {
        var h = b[1] - b[0];
        if (h < 28 * u || h >= 62 * u) return;
        var overlaps = rowTops.some(function (t) {
            return b[0] < t + Math.round(66 * u) && b[1] > t - Math.round(10 * u);
        });
        if (!overlaps) headerBands.push(b);
    });
    // OCR the candidate bands: headers set the section for the rows
    // below them; unmatched bands in the screen's middle are dim
    // tile rows and join the grid.
    var headerEvents = [];
    for (var hb = 0; hb < headerBands.length; hb++) {
        var hbTop = Math.max(0, headerBands[hb][0] - Math.round(6 * u));
        var headerCanvas = armyCropCanvas(source, Math.round(8 * u), hbTop,
            Math.round(552 * u), (headerBands[hb][1] - headerBands[hb][0]) + Math.round(14 * u), 1);
        var headerText = await armyOcr(headerCanvas, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ', 7, true);
        var found = resourceMatchSection(headerText);
        if (found) { headerEvents.push({ bottom: headerBands[hb][1], name: found }); continue; }
        var bandMid = (headerBands[hb][0] + headerBands[hb][1]) / 2;
        if (bandMid > H * 0.09 && bandMid < H * 0.93) {
            rowTops.push(headerBands[hb][0]);
            rowTops.sort(function (a, c) { return a - c; });
        }
    }
    var sections = rowTops.map(function () { return 'Unknown'; });
    headerEvents.forEach(function (ev) {
        for (var si = 0; si < rowTops.length; si++) {
            if (rowTops[si] > ev.bottom) sections[si] = ev.name;
        }
    });
    // Columns: reproject using only pixels inside tile rows, then fit
    // the regular 4-column pitch and extend it across the panel.
    var colProjRows = new Array(W).fill(0);
    rowTops.forEach(function (top) {
        var y0 = Math.max(0, top - Math.round(4 * u)), y1 = Math.min(H, top + Math.round(72 * u));
        for (var yy = y0; yy < y1; yy++) {
            var base = yy * W;
            for (var xx = 0; xx < W; xx++) if (maskData[base + xx]) colProjRows[xx]++;
        }
    });
    // Columns: the grid is a strict 4-column comb (tile 73u wide,
    // pitch 189u — tile plus its count text) — but the count text
    // beside each tile is as bright as the tile and nearly as wide,
    // so band detection locks onto count columns. Fit the comb to
    // the column projection instead: the offset whose four teeth
    // cover the most bright pixels wins.
    var tileW = Math.round(73 * u);
    var combBest = -1, combOffset = Math.round(41 * u);
    for (var off = Math.round(25 * u); off <= Math.round(65 * u); off += 2) {
        var combScore = 0;
        for (var k = 0; k < 4; k++) {
            var tx = off + Math.round(k * 189 * u);
            for (var px = tx; px < tx + tileW && px < W; px++) combScore += colProjRows[px];
        }
        if (combScore > combBest) { combBest = combScore; combOffset = off; }
    }
    var cols = [0, 1, 2, 3].map(function (k) { return combOffset + Math.round(k * 189 * u); });
    var colPitch = Math.round(189 * u);

    var entries = [], unread = [];
    var totalCells = rowTops.length * cols.length, doneCells = 0;
    for (var r = 0; r < rowTops.length; r++) {
        var tileY = rowTops[r] - Math.round(4 * u);
        if (tileY < 2 || tileY + tileW > H - 2) { doneCells += cols.length; continue; }
        var section = sections[r];
        var rowCells = [];
        for (var cix = 0; cix < cols.length; cix++) {
            doneCells++;
            if (onProgress && doneCells % 6 === 0) {
                onProgress(doneCells, totalCells);
                await new Promise(function (res) { setTimeout(res, 0); });
            }
            var tileX = cols[cix];
            // An empty grid slot (no tile drawn) is not an unread
            // tile: skip cells with almost no tile-bright pixels.
            var brightPx = 0, boxPx = 0;
            for (var by = tileY; by < tileY + tileW; by += 3) {
                for (var bx = tileX; bx < tileX + tileW; bx += 3) {
                    boxPx++;
                    if (maskData[by * W + bx]) brightPx++;
                }
            }
            if (boxPx && brightPx / boxPx < 0.08) continue;
            var cx = tileX + tileW / 2, cy = tileY + tileW / 2;
            var colour = resourceTileColour(mat, cx, cy, tileW, tileW);
            // Candidate set: the Mined section holds only mined
            // families, ores and the (unreadable) mysterious set; a
            // known non-mined section holds none of them; an unread
            // header leaves the cell unscoped (the tile-colour rules
            // still guard the mined identifications there).
            var inMined = section === 'Mined Resources';
            var candidates = templates.filter(function (t) {
                var isMinedKind = t.kind === 'family' || (t.key && / Ore$/.test(t.key));
                if (section === 'Unknown') return true;
                return inMined ? isMinedKind : !isMinedKind;
            });
            if (!candidates.length) candidates = templates;
            // Precompute the cell's crops once: badge/art templates
            // match the tile's central art at a small set of scales
            // (the game's art scale varies by family) with a ±3px
            // offset search at the middle scale; tile templates match
            // the full tile.
            var artCrops = [];
            [0.60, 0.68, 0.78, 0.90, 1.02].forEach(function (f) {
                var size = Math.round(tileW * f);
                var offs = f === 0.68 ? [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3], [0, -6], [0, -9], [0, 6]] : [[0, 0]];
                offs.forEach(function (off) {
                    artCrops.push(resourceCellImageData(mat, cx + off[0] * u, cy + off[1] * u, size));
                });
            });
            var tileCrops = [resourceCellImageData(mat, cx, cy, tileW),
                resourceCellImageData(mat, cx, cy, Math.round(tileW * 0.85))];
            var scored = [];
            candidates.forEach(function (t) {
                var crops = t.template.mode === 'tile' ? tileCrops : artCrops;
                var best = -2, bestData = null;
                crops.forEach(function (d) {
                    var v = resourceScoreCell(d, t.template, false);
                    if (v > best) { best = v; bestData = d; }
                });
                scored.push({ t: t, gray: best, data: bestData });
            });
            scored.sort(function (a, b) { return b.gray - a.gray; });
            var finalists = scored.slice(0, 5).map(function (s) {
                // Colour correlation at the candidate's best crop,
                // discounted by the distance between the template's
                // masked mean colour / saturation / darkest-quartile
                // brightness and the cell's: shape alone lets grey
                // ore chunks score on coloured gems, and the two
                // bottle families (Salt white-filled, Mercury
                // dark-filled) differ almost only in fill brightness.
                var crops = s.t.template.mode === 'tile' ? tileCrops : artCrops;
                var colourScore = -2, bestData = null;
                crops.forEach(function (d) {
                    var v = resourceScoreCell(d, s.t.template, true);
                    if (v > colourScore) { colourScore = v; bestData = d; }
                });
                var cellMean = [0, 0, 0], cellSat = 0, mCount = 0;
                var brightVals = [];
                var msk = s.t.template.mask;
                for (var mp = 0; mp < msk.length; mp++) {
                    if (!msk[mp]) continue;
                    var pr = bestData[mp * 4], pg = bestData[mp * 4 + 1], pb = bestData[mp * 4 + 2];
                    cellMean[0] += pr; cellMean[1] += pg; cellMean[2] += pb;
                    var mxP = Math.max(pr, pg, pb), mnP = Math.min(pr, pg, pb);
                    cellSat += mxP === 0 ? 0 : (mxP - mnP) / mxP;
                    brightVals.push((pr + pg + pb) / 3);
                    mCount++;
                }
                if (mCount) {
                    cellMean = cellMean.map(function (v) { return v / mCount; });
                    brightVals.sort(function (a, b) { return a - b; });
                    var dqN = Math.max(1, Math.floor(brightVals.length / 4)), dqS = 0;
                    for (var dqi = 0; dqi < dqN; dqi++) dqS += brightVals[dqi];
                    var dist = Math.abs(cellMean[0] - s.t.template.mean[0])
                        + Math.abs(cellMean[1] - s.t.template.mean[1])
                        + Math.abs(cellMean[2] - s.t.template.mean[2])
                        + Math.abs(cellSat / mCount - s.t.template.meanSat) * 220
                        + Math.abs(dqS / dqN - s.t.template.darkQ) * 6;
                    colourScore *= (1 - dist / 900);
                }
                // The key this candidate would produce on this cell
                // (null when it can never be identified here — an ore
                // on a non-tan tile, a family on a purple/grey tile).
                var key = null;
                if (s.t.kind === 'family') {
                    var tier = ResourceTierByTileColour[colour];
                    if (tier) key = tier + ' ' + s.t.name;
                } else if (s.t.key && / Ore$/.test(s.t.key)) {
                    if (colour === 'tan') key = s.t.key;
                } else key = s.t.key;
                return { t: s.t, score: colourScore, key: key };
            });
            finalists.sort(function (a, b) { return b.score - a.score; });
            rowCells.push({ cix: cix, tileX: tileX, cy: cy, colour: colour, finalists: finalists, identified: null, winScore: 0 });
        }
        // Individual identification: the winner must be identifiable
        // on this cell, clear the score floor, and beat the best
        // OTHER identifiable candidate by the margin (a candidate
        // that could never be named here — an ore on a blue tile —
        // does not veto the family it shadows).
        rowCells.forEach(function (cell) {
            var identifiable = cell.finalists.filter(function (f) { return f.key; });
            if (!identifiable.length) return;
            var top = identifiable[0];
            var next = identifiable.length > 1 ? identifiable[1].score : 0;
            if (top.score >= RESOURCE_MIN_SCORE && top.score - next >= RESOURCE_MIN_MARGIN) {
                cell.identified = top.key;
                cell.winScore = top.score;
            }
        });
        if (section === 'Mined Resources') {
            // A mined row is one family across its three tiles (the
            // fourth cell is the family's ore): when the same family
            // tops at least two of the row's cells it is the row's
            // family, and its still-unidentified cells identify with
            // it on a lower floor — the two bottle families (Salt /
            // Mercury) are near-identical art and need the row's
            // combined evidence.
            var topFamCount = {}, topFam = null;
            rowCells.forEach(function (cell) {
                var fam = cell.finalists.filter(function (f) { return f.key && f.t.kind === 'family'; })[0];
                if (fam) topFamCount[fam.t.name] = (topFamCount[fam.t.name] || 0) + 1;
            });
            Object.keys(topFamCount).forEach(function (name) {
                if (topFamCount[name] >= 2 && (!topFam || topFamCount[name] > topFamCount[topFam])) topFam = name;
            });
            if (topFam) {
                rowCells.forEach(function (cell) {
                    if (cell.identified) return;
                    var famEntry = null;
                    cell.finalists.forEach(function (f) {
                        if (f.t.kind === 'family' && f.t.name === topFam && f.key) famEntry = f;
                    });
                    if (famEntry && famEntry.score >= 0.35) {
                        cell.identified = famEntry.key;
                        cell.winScore = famEntry.score;
                    }
                });
            }
        }
        // Counts for the identified cells.
        for (var ci2 = 0; ci2 < rowCells.length; ci2++) {
            var cell2 = rowCells[ci2];
            var identified = cell2.identified;
            if (!identified) {
                unread.push({ section: section, row: r, col: cell2.cix, key: null, reason: 'not identified' });
                continue;
            }
            {
                var tileX = cell2.tileX, cy = cell2.cy;
                var countX = Math.round(tileX + tileW + 3 * u), countY = Math.round(cy - tileW * 0.30);
                var countW = Math.round(colPitch - tileW - 9 * u), countH = Math.round(tileW * 0.60);
                var countCanvas = armyCropCanvas(source, countX, countY, countW, countH, 1);
                var rawText = await armyOcr(armyCropCanvas(source, countX, countY, countW, countH, 2),
                    '0123456789.kKmM', 7, false);
                var prepText = await armyOcr(countCanvas, '0123456789.kKmM', 7, true);
                var parsed = resourcePickCount(rawText, prepText);
                // When the two reads disagree (or one is empty), take
                // a third read, raw-style as a single word (the
                // thresholded prep can grow a leading "1" out of the
                // tile edge). It only replaces the pick when it
                // completes it: the current value's digits are a
                // suffix of the third read's with exactly one more
                // digit in front (a clipped first digit — "731" read
                // as "31" — is the failure this repairs).
                var rawParsed = armyParseCountText(rawText), prepParsed = armyParseCountText(prepText);
                if (!rawText || (rawParsed && prepParsed && rawParsed.count !== prepParsed.count)) {
                    var thirdText = await armyOcr(armyCropCanvas(source, countX, countY, countW, countH, 3),
                        '0123456789.kKmM', 8, false);
                    var thirdParsed = armyParseCountText(thirdText);
                    if (thirdParsed && !parsed) parsed = thirdParsed;
                    else if (thirdParsed && parsed) {
                        var curDigits = String(parsed.count), thirdDigits = String(thirdParsed.count);
                        if (thirdDigits.length === curDigits.length + 1 && thirdDigits.endsWith(curDigits)
                            && thirdDigits.charAt(0) !== '1'
                            && parsed.countApprox === thirdParsed.countApprox) {
                            parsed = thirdParsed;
                        }
                    }
                }
                if (parsed) {
                    entries.push({
                        key: identified, section: section, qty: parsed.count,
                        approx: !!parsed.countApprox, score: cell2.winScore
                    });
                } else {
                    unread.push({ section: section, row: r, col: cell2.cix, key: identified, reason: 'count unread' });
                }
            }
        }
    }
    mat.delete();
    mask.delete();
    return { entries: entries, unread: unread };
}

// Resource count arbitration, tuned for this screen (the armies
// picker it builds on prefers the raw read; here the thresholded
// prep read is the reliable one in every observed disagreement).
// Rules, in order:
// - A leading-"1" difference is a phantom: the tile edge reads as a
//   "1" in one read ("98.1k" -> "198.1k", "2843" -> "12843"); the
//   shorter read is the true one.
// - A leading non-"1" digit difference is a clipped first digit in
//   the shorter read ("731" -> "31"); the longer read is the true
//   one.
// - A suffixed whole read beats a plain fragment worth less than a
//   hundredth of it ("128.0k" vs a garbled "1 4" -> 14).
// - Otherwise the prep read wins.
function resourcePickCount(rawText, prepText) {
    var raw = armyParseCountText(rawText);
    var prep = armyParseCountText(prepText);
    if (!raw) return prep;
    if (!prep) return raw;
    if (raw.count === prep.count) return raw;
    var rawDigits = String(rawText || '').replace(/[^0-9]/g, '');
    var prepDigits = String(prepText || '').replace(/[^0-9]/g, '');
    if (rawDigits.length === prepDigits.length + 1 && rawDigits.endsWith(prepDigits)) {
        return rawDigits.charAt(0) === '1' ? prep : raw;
    }
    if (prepDigits.length === rawDigits.length + 1 && prepDigits.endsWith(rawDigits)) {
        return prepDigits.charAt(0) === '1' ? raw : prep;
    }
    var rawSuffixed = /[kKmM]\.?$/.test(String(rawText || '').replace(/\s+/g, ''));
    var prepSuffixed = /[kKmM]\.?$/.test(String(prepText || '').replace(/\s+/g, ''));
    if (rawSuffixed !== prepSuffixed) {
        var suffixed = rawSuffixed ? raw : prep;
        var plain = rawSuffixed ? prep : raw;
        if (plain.count * 100 < suffixed.count) return suffixed;
    }
    return prep;
}

function resourceMatchSection(text) {
    if (!text) return null;
    var lower = ' ' + text.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var best = null;
    ResourceSections.forEach(function (name) {
        var needle = name.toLowerCase();
        if (lower.indexOf(' ' + needle + ' ') >= 0) best = name;
    });
    if (best) return best;
    // Partial reads: match on the distinctive word of each header.
    var hints = [
        ['currenc', 'Currencies'], ['material', 'Materials'], ['mined', 'Mined Resources'],
        ['trait', 'Noble Trait Resources'], ['temporary', 'Temporary Resources'],
        ['quest', 'Quest Crafting Materials'], ['crafting', 'Crafting Materials']
    ];
    for (var i = 0; i < hints.length; i++) {
        if (lower.indexOf(hints[i][0]) >= 0) return hints[i][1];
    }
    return null;
}

// Merge the parses of several screenshots: one entry per resource
// key; the read with the higher identification score wins (overlap
// rows repeat between consecutive shots).
function resourceMergeParses(parses) {
    var byKey = {};
    var unread = [];
    parses.forEach(function (parse) {
        parse.entries.forEach(function (e) {
            var cur = byKey[e.key];
            if (!cur || e.score > cur.score) byKey[e.key] = e;
        });
        parse.unread.forEach(function (ur) { unread.push(ur); });
    });
    return { entries: Object.keys(byKey).map(function (k) { return byKey[k]; }), unread: unread };
}

// ---------------------------------------------------------------------------
// Sheet UI: import flow, review list, stock list
// ---------------------------------------------------------------------------

var _resourceReview = null; // {entries, unread} awaiting save

function initializeMyResources() {
    resourceRenderStock();
    var input = document.getElementById('resourceImportInput');
    if (input && !input.dataset.wired) {
        input.dataset.wired = '1';
        input.addEventListener('change', function () {
            if (input.files && input.files.length) resourceImportFiles(input.files);
            input.value = '';
        });
    }
}

function resourceImportFiles(files) {
    var status = document.getElementById('resourceImportStatus');
    var reviewBox = document.getElementById('resourceReviewContainer');
    status.textContent = 'Loading screenshots…';
    reviewBox.innerHTML = '';
    _resourceReview = null;
    (async function () {
        try {
            await resourceWaitForCv();
            var templates = await resourceTemplates();
            var parses = [];
            for (var i = 0; i < files.length; i++) {
                status.textContent = 'Reading screenshot ' + (i + 1) + ' of ' + files.length + '…';
                var url = URL.createObjectURL(files[i]);
                var img = await resourceLoadImage(url);
                if (!img) continue;
                var parse = await resourceParseScreenshot(img, templates, function (done, total) {
                    status.textContent = 'Reading screenshot ' + (i + 1) + ' of ' + files.length +
                        ' — ' + done + '/' + total + ' tiles…';
                });
                parses.push(parse);
                URL.revokeObjectURL(url);
            }
            if (typeof armyOcrTerminate === 'function') await armyOcrTerminate();
            _resourceReview = resourceMergeParses(parses);
            status.textContent = 'Read ' + _resourceReview.entries.length + ' resources · ' +
                _resourceReview.unread.length + ' tiles not identified. ' +
                'Check the values, then save.';
            resourceRenderReview();
        } catch (e) {
            status.textContent = 'Import failed: ' + (e && e.message ? e.message : e);
        }
    })();
}

function resourceEsc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function resourceRenderReview() {
    var box = document.getElementById('resourceReviewContainer');
    if (!_resourceReview) { box.innerHTML = ''; return; }
    var html = '<div class="resReview">';
    html += '<div class="resReviewTitle">Review import</div>';
    var bySection = {};
    _resourceReview.entries.forEach(function (e) {
        (bySection[e.section] = bySection[e.section] || []).push(e);
    });
    Object.keys(bySection).forEach(function (section) {
        html += '<div class="resSectionName">' + resourceEsc(section) + '</div>';
        bySection[section].forEach(function (e, idx) {
            var icon = resourceIconForKey(e.key);
            html += '<div class="resRow">' +
                (icon ? '<img class="resIcon" src="' + BaseUrl('assets/' + icon) + '">' : '<span class="resIcon"></span>') +
                '<span class="resName">' + resourceEsc(e.key) + '</span>' +
                (e.approx ? '<span class="resApprox" title="The game rounds this count">&asymp;</span>' : '') +
                '<input type="number" class="resQtyInput" data-review-key="' + resourceEsc(e.key) +
                '" value="' + e.qty + '">' +
                '</div>';
        });
    });
    if (_resourceReview.unread.length) {
        var byReason = {};
        _resourceReview.unread.forEach(function (ur) {
            var label = ur.section + ' — ' + ur.reason;
            byReason[label] = (byReason[label] || 0) + 1;
        });
        html += '<div class="resSectionName">Not read</div>';
        Object.keys(byReason).forEach(function (label) {
            html += '<div class="resUnread">' + resourceEsc(label) + ': ' + byReason[label] + ' tile(s)</div>';
        });
    }
    html += '<div class="text-center mt-2"><button class="resSaveBtn" onclick="resourceSaveReview()">Save stock</button> ' +
        '<button class="resCancelBtn" onclick="resourceCancelReview()">Discard</button></div>';
    html += '</div>';
    box.innerHTML = html;
}

function resourceSaveReview() {
    if (!_resourceReview) return;
    var store = loadMyResources();
    var now = Date.now();
    document.querySelectorAll('[data-review-key]').forEach(function (input) {
        var key = input.getAttribute('data-review-key');
        var entry = _resourceReview.entries.find(function (e) { return e.key === key; });
        var qty = parseInt(input.value, 10);
        if (!entry || isNaN(qty) || qty < 0) return;
        store[key] = { qty: qty, approx: entry.approx, updatedAt: now };
    });
    saveMyResources(store);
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

function resourceRenderStock() {
    var box = document.getElementById('resourceStockContainer');
    if (!box) return;
    var store = loadMyResources();
    var latest = 0;
    Object.keys(store).forEach(function (k) { if (store[k].updatedAt > latest) latest = store[k].updatedAt; });
    var asOf = document.getElementById('resourceStockAsOf');
    if (asOf) {
        asOf.textContent = latest
            ? 'Stock as of ' + new Date(latest).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) +
              ' ' + new Date(latest).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
            : 'No stock recorded yet — import screenshots of the game\'s Resources screen.';
    }
    var bySection = {};
    resourceCatalogKeys().forEach(function (e) {
        (bySection[e.section] = bySection[e.section] || []).push(e);
    });
    var html = '';
    ResourceSections.concat(['Unknown']).forEach(function (section) {
        var rows = bySection[section];
        if (!rows) return;
        html += '<div class="resSectionName">' + resourceEsc(section) + '</div>';
        rows.forEach(function (e) {
            var entry = store[e.key];
            var icon = resourceIconForKey(e.key);
            html += '<div class="resRow">' +
                (icon ? '<img class="resIcon" src="' + BaseUrl('assets/' + icon) + '">' : '<span class="resIcon"></span>') +
                '<span class="resName">' + resourceEsc(e.key) + '</span>' +
                (entry && entry.approx ? '<span class="resApprox" title="The game rounds this count">&asymp;</span>' : '') +
                '<input type="number" class="resQtyInput" data-stock-key="' + resourceEsc(e.key) +
                '" value="' + (entry ? entry.qty : '') + '" placeholder="0" ' +
                'onchange="resourceSaveStockField(this)">' +
                '</div>';
        });
    });
    box.innerHTML = html;
}

function resourceSaveStockField(input) {
    var key = input.getAttribute('data-stock-key');
    var store = loadMyResources();
    var qty = parseInt(input.value, 10);
    if (isNaN(qty) || qty < 0) {
        delete store[key];
    } else {
        store[key] = { qty: qty, approx: store[key] ? !!store[key].approx : false, updatedAt: Date.now() };
    }
    saveMyResources(store);
    resourceRenderStock();
}
