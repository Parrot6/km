// Your Armies — armies-list screenshot import (Phase 1).
//
// Reads the game's high-level armies-list screenshot and builds a DRAFT
// armies template: per army panel, 7 troop tiles with (unitClass, tier,
// count≈, weaponElement, armorElement). Nothing is saved until the user
// reviews and corrects the draft and presses Save. The noble screenshot
// parser (uploadScreenshot.js) is a separate pipeline and is not touched.
//
// Geometry (measured on Matthew's 945x2048 list screenshot; everything
// scales with u = imageWidth / 945 and hangs off the parchment name
// banner, which is the panel anchor):
//   tile i centre x  = (391 + 77*i) * u
//   element strip    = bannerTop + 183u .. +228u
//   glyph            = bannerTop + 233u .. +269u
//   numeral          = bannerTop + 268u .. +293u
//   count            = bannerTop + 318u .. +358u
//   panel complete   = bannerTop + 430u <= imageHeight

var ARMY_IMPORT_TILE_X0 = 391, ARMY_IMPORT_TILE_DX = 77, ARMY_IMPORT_REF_W = 945;
var ArmyImportDraft = null; // { name, armies: [draftArmy] }
var _armyImportTemplatesPromise = null;
var _armyOcrWorker = null;

// Which numeral reader is primary. D10: decided by benchmark on the
// fixture set (see army-tests/README) — template matching won on the
// supplied fixtures; OCR remains the fallback for numerals with no
// template art yet (I, II, III, V, VII) and for low template scores.
var ARMY_NUMERAL_PRIMARY = 'template';
var ARMY_GLYPH_THRESHOLD = 0.62;
var ARMY_NUMERAL_TEMPLATE_THRESHOLD = 0.55;

var ARMY_IMPORT_ART = {
    'glyph-coin': 'assets/ArmyTemplates/glyph-coin.png',
    'glyph-boulder': 'assets/ArmyTemplates/glyph-boulder.png',
    'glyph-shield': 'assets/ArmyTemplates/glyph-shield.png',
    'glyph-arrows': 'assets/ArmyTemplates/glyph-arrows.png',
    'glyph-triplearrows': 'assets/ArmyTemplates/glyph-triplearrows.png',
    'glyph-trebuchet': 'assets/ArmyTemplates/glyph-trebuchet.png',
    'glyph-heatershield': 'assets/ArmyTemplates/glyph-heatershield.png',
    'glyph-ram': 'assets/ArmyTemplates/glyph-ram.png',
    'numeral-IV': 'assets/ArmyTemplates/numeral-IV.png',
    'numeral-VI': 'assets/ArmyTemplates/numeral-VI.png',
    'elem-fire': 'assets/ArmyTemplates/elem-fire.png',
    'elem-lightning': 'assets/ArmyTemplates/elem-lightning.png',
    'elem-ice': 'assets/ArmyTemplates/elem-ice.png',
    'elem-shield': 'assets/ArmyTemplates/elem-shield.png'
};

function loadArmyImportTemplates() {
    if (_armyImportTemplatesPromise) return _armyImportTemplatesPromise;
    _armyImportTemplatesPromise = new Promise(function (resolve) {
        var holder = document.getElementById('armyImportTemplateHolder');
        var mats = {};
        var names = Object.keys(ARMY_IMPORT_ART);
        var pending = names.length;
        if (!pending) { resolve(mats); return; }
        names.forEach(function (name) {
            var img = holder ? holder.querySelector('img[data-art="' + name + '"]') : null;
            function done() {
                try {
                    if (img && img.complete && img.naturalWidth) mats[name] = cv.imread(img);
                } catch (e) { /* failed template images are skipped */ }
                if (--pending === 0) resolve(mats);
            }
            if (!img) { done(); return; }
            if (img.complete) done();
            else { img.onload = done; img.onerror = done; }
        });
    });
    return _armyImportTemplatesPromise;
}

var _armyOcrUses = 0;
async function armyOcrWorker() {
    // A Tesseract worker degrades after a few dozen recognitions (a
    // full list parse needs ~50); recycle it periodically, and callers
    // retry once on a fresh worker when a recognition throws.
    if (_armyOcrWorker && _armyOcrUses >= 15) await armyOcrTerminate();
    if (_armyOcrWorker) return _armyOcrWorker;
    _armyOcrWorker = await Tesseract.createWorker('eng');
    _armyOcrUses = 0;
    return _armyOcrWorker;
}
async function armyOcrTerminate() {
    if (_armyOcrWorker) {
        try { await _armyOcrWorker.terminate(); } catch (e) { /* ignore */ }
        _armyOcrWorker = null;
        _armyOcrUses = 0;
    }
}
// Prepare a crop for OCR: grayscale, upscale, threshold, and invert
// when the source is bright text on a dark background (counts,
// numerals, helmet totals) so Tesseract sees dark text on white. (A
// fixed threshold, not Otsu: this OpenCV build's Otsu threshold
// returns 0 and whites the crop out.) The whitelist is ALWAYS set
// (empty clears it): parameters persist on the shared worker, and a
// digits whitelist left over from a count read once garbled the next
// army's name.
async function armyOcr(canvas, whitelist, psm, prep) {
    try {
        var input = canvas;
        if (prep) {
            var mat = armyMatFromCanvas(canvas);
            var gray = new cv.Mat(), big = new cv.Mat(), th = new cv.Mat();
            cv.cvtColor(mat, gray, cv.COLOR_RGBA2GRAY);
            cv.resize(gray, big, new cv.Size(gray.cols * 2, gray.rows * 2), 0, 0, cv.INTER_CUBIC);
            var mean = cv.mean(big)[0];
            cv.threshold(big, th, 150, 255, cv.THRESH_BINARY);
            if (mean < 128) { var inv = new cv.Mat(); cv.bitwise_not(th, inv); inv.copyTo(th); inv.delete(); }
            input = document.createElement('canvas');
            input.width = th.cols; input.height = th.rows;
            cv.imshow(input, th);
            mat.delete(); gray.delete(); big.delete(); th.delete();
        }
        var params = {
            tessedit_pageseg_mode: String(psm || 7),
            tessedit_char_whitelist: whitelist || ''
        };
        try {
            var worker = await armyOcrWorker();
            await worker.setParameters(params);
            _armyOcrUses++;
            var ret = await worker.recognize(input);
            return (ret.data.text || '').trim();
        } catch (firstError) {
            // One retry on a fresh worker (see armyOcrWorker note).
            await armyOcrTerminate();
            var worker2 = await armyOcrWorker();
            await worker2.setParameters(params);
            _armyOcrUses++;
            var ret2 = await worker2.recognize(input);
            return (ret2.data.text || '').trim();
        }
    } catch (e) {
        return '';
    }
}

function armyCropCanvas(sourceCanvas, x, y, w, h, scale) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * (scale || 1)));
    c.height = Math.max(1, Math.round(h * (scale || 1)));
    var ctx = c.getContext('2d');
    ctx.drawImage(sourceCanvas, x, y, w, h, 0, 0, c.width, c.height);
    return c;
}
function armyMatFromCanvas(canvas) {
    return cv.imread(canvas);
}
// TM_CCOEFF_NORMED score of template inside crop (both resized to a
// canonical size first — the targets are tiny and rendered identically).
function armyMatchScore(cropMat, templateMat, cw, ch) {
    var a = new cv.Mat(), b = new cv.Mat(), ag = new cv.Mat(), bg = new cv.Mat(), res = new cv.Mat();
    try {
        cv.resize(cropMat, a, new cv.Size(cw, ch), 0, 0, cv.INTER_AREA);
        cv.resize(templateMat, b, new cv.Size(cw, ch), 0, 0, cv.INTER_AREA);
        cv.cvtColor(a, ag, cv.COLOR_RGBA2GRAY);
        cv.cvtColor(b, bg, cv.COLOR_RGBA2GRAY);
        cv.matchTemplate(ag, bg, res, cv.TM_CCOEFF_NORMED);
        var mm = cv.minMaxLoc(res);
        return { score: mm.maxVal, loc: mm.maxLoc };
    } finally {
        a.delete(); b.delete(); ag.delete(); bg.delete(); res.delete();
    }
}

// Locate army panels by their parchment name banners.
function findArmyPanels(srcMat) {
    var W = srcMat.cols, H = srcMat.rows;
    var rgb = new cv.Mat(), hsv = new cv.Mat(), mask = new cv.Mat();
    var lo = new cv.Mat(H, W, cv.CV_8UC3, new cv.Scalar(13, 25, 165));
    var hi = new cv.Mat(H, W, cv.CV_8UC3, new cv.Scalar(34, 115, 255));
    var rects = [];
    try {
        cv.cvtColor(srcMat, rgb, cv.COLOR_RGBA2RGB);
        cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
        cv.inRange(hsv, lo, hi, mask);
        var kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(15, 5));
        cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);
        kernel.delete();
        var contours = new cv.MatVector(), hierarchy = new cv.Mat();
        cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        for (var i = 0; i < contours.size(); i++) {
            var r = cv.boundingRect(contours.get(i));
            if (r.width > 0.30 * W && r.height > 0.012 * H && r.height < 0.07 * H) rects.push(r);
        }
        contours.delete(); hierarchy.delete();
    } finally {
        rgb.delete(); hsv.delete(); mask.delete(); lo.delete(); hi.delete();
    }
    rects.sort(function (a, b) { return a.y - b.y; });
    // Merge rects that overlap or nearly touch vertically (banner trim
    // and parchment body can come out as separate contours).
    var merged = [];
    rects.forEach(function (r) {
        var last = merged[merged.length - 1];
        if (last && r.y - (last.y + last.height) < 14 && Math.abs(r.x - last.x) < 0.2 * W) {
            var bottom = Math.max(last.y + last.height, r.y + r.height);
            last.x = Math.min(last.x, r.x);
            last.width = Math.max(last.width, r.width);
            last.height = bottom - last.y;
        } else {
            merged.push({ x: r.x, y: r.y, width: r.width, height: r.height });
        }
    });
    var u = W / ARMY_IMPORT_REF_W;
    return merged.map(function (r) {
        return { bannerTop: r.y, bannerX: r.x, bannerWidth: r.width, complete: (r.y + 430 * u) <= H + 6 };
    });
}

function armyParseCountText(text) {
    if (!text) return null;
    var cleaned = String(text).replace(/\s+/g, '');
    // OCR sometimes renders the decimal point as a comma ("2,2k").
    cleaned = cleaned.replace(/(\d),(\d)/g, '$1.$2');
    var m = cleaned.match(/^(\d+(?:\.\d+)?)([kKmM]?)\.?$/);
    if (!m) return null;
    var value = parseFloat(m[1]);
    var approx = false;
    if (m[2] === 'k' || m[2] === 'K') { value *= 1000; approx = true; }
    else if (m[2] === 'm' || m[2] === 'M') { value *= 1000000; approx = true; }
    if (m[1].indexOf('.') >= 0) approx = true;
    return { count: Math.round(value), countApprox: approx };
}
// Pick between the raw and thresholded-prep OCR reads of one count.
// The raw read wins ties and plain disagreements (the prep read can
// clip a 7 into a 1) — EXCEPT the known suffix garble: a read that
// dropped the decimal point and read the "k" as a "0" turns "2.2k"
// into a plain 220, which parses cleanly and used to win by default.
// When one read carries a k/m suffix and the other is plain at
// exactly one tenth of it, the suffixed read is the true one.
function armyPickCountParse(rawText, prepText) {
    var raw = armyParseCountText(rawText);
    var prep = armyParseCountText(prepText);
    if (!raw) return prep;
    if (!prep) return raw;
    if (raw.count === prep.count) return raw;
    var rawSuffixed = /[kKmM]\.?$/.test(String(rawText || '').replace(/\s+/g, ''));
    var prepSuffixed = /[kKmM]\.?$/.test(String(prepText || '').replace(/\s+/g, ''));
    if (rawSuffixed !== prepSuffixed) {
        var suffixed = rawSuffixed ? raw : prep;
        var plain = rawSuffixed ? prep : raw;
        if (plain.count * 10 === suffixed.count) return suffixed;
    }
    return raw;
}
function armyCommanderFromName(name) {
    if (!name) return null;
    var m = String(name).match(/^(.*?)[’']s\s+Army$/i);
    if (!m) return null;
    var candidate = m[1].trim();
    if (typeof Nobles !== 'undefined' && candidate && Nobles[candidate] != undefined) return candidate;
    return null;
}
function armyHueFamily(h) {
    // OpenCV hue 0..179. Fire flame reads orange; lightning lavender-
    // purple; ice cyan.
    if (h <= 35) return 'Fire';
    if (h >= 85 && h <= 108) return 'Ice';
    if (h >= 122 && h <= 168) return 'Lightning';
    return null;
}

// Classify one tile's element strip. Returns {weaponElement,
// armorElement, flags:[], scores:{}} — absent icon = Physical (D1);
// present-but-unrecognised = null + flag.
function armyClassifyStrip(stripMat, templates, u) {
    var out = { weaponElement: 'Physical', armorElement: 'Physical', flags: [], scores: {} };
    var hsv = new cv.Mat(), rgb = new cv.Mat();
    var clusters = [];
    try {
        cv.cvtColor(stripMat, rgb, cv.COLOR_RGBA2RGB);
        cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
        var cols = hsv.cols, rows = hsv.rows;
        // Column projection of "icon pixels". The strip background is a
        // SATURATED dark navy (S~170), so saturation alone cannot
        // separate icons from background — brightness can: the icons
        // are bright (V>130), the background is dark (V~85).
        var colHas = new Array(cols).fill(0);
        for (var x = 0; x < cols; x++) {
            var n = 0;
            for (var y = 0; y < rows; y++) {
                var s = hsv.ucharPtr(y, x)[1], v = hsv.ucharPtr(y, x)[2];
                if (s > 60 && v > 130) n++;
            }
            colHas[x] = n;
        }
        var inRun = false, start = 0;
        for (var x2 = 0; x2 <= cols; x2++) {
            var on = x2 < cols && colHas[x2] >= 2;
            if (on && !inRun) { start = x2; inRun = true; }
            if (!on && inRun) {
                if (x2 - start >= 5) clusters.push({ x0: start, x1: x2 });
                inRun = false;
            }
        }
        // Merge clusters separated by tiny gaps (icon sub-parts).
        var mergedClusters = [];
        clusters.forEach(function (c) {
            var last = mergedClusters[mergedClusters.length - 1];
            if (last && c.x0 - last.x1 <= 3) last.x1 = c.x1;
            else mergedClusters.push({ x0: c.x0, x1: c.x1 });
        });
        clusters = mergedClusters;
        // Two same-hue icons can touch and merge into one wide cluster
        // (bare snowflake + ice shield is the known case): split a
        // lone over-wide cluster at its projection valley.
        if (clusters.length === 1 && (clusters[0].x1 - clusters[0].x0) > Math.round(cols * 0.44)) {
            var c0 = clusters[0], valley = -1, valleyVal = Infinity;
            for (var vx = c0.x0 + Math.round(cols * 0.11); vx < c0.x1 - Math.round(cols * 0.11); vx++) {
                if (colHas[vx] < valleyVal) { valleyVal = colHas[vx]; valley = vx; }
            }
            if (valley > c0.x0) clusters = [{ x0: c0.x0, x1: valley }, { x0: valley, x1: c0.x1 }];
        }
        clusters = clusters.slice(0, 2);

        clusters.forEach(function (c) {
            // Icon-pixel stats for the cluster: median hue, pixel bbox
            // and fill ratio. The shield is a SOLID shape (fill ~0.7 of
            // its bbox) while the bare glyphs are sparse line art
            // (snowflake ~0.25, bolt ~0.4) — fill separates them where
            // template matching against the shield art could not
            // (scores sat at ~0 for shields and bare glyphs alike,
            // because the tight shield crop is mostly background).
            var hues = [], pix = 0, yMin = rows, yMax = -1;
            for (var x3 = c.x0; x3 < c.x1; x3++) {
                for (var y3 = 0; y3 < rows; y3++) {
                    var px = hsv.ucharPtr(y3, x3);
                    if (px[1] > 60 && px[2] > 130) {
                        hues.push(px[0]); pix++;
                        if (y3 < yMin) yMin = y3;
                        if (y3 > yMax) yMax = y3;
                    }
                }
            }
            if (!pix || (yMax - yMin + 1) < Math.round(rows * 0.35)) return; // sliver, not an icon
            hues.sort(function (a, b) { return a - b; });
            var medianHue = hues[Math.floor(hues.length / 2)];
            var element = armyHueFamily(medianHue);
            var fill = pix / ((c.x1 - c.x0) * (yMax - yMin + 1));
            // Calibrated on the fixture set: shields fill 0.53 (ice,
            // whose dark snowflake cutout is large) to 0.76 (lightning)
            // of their bbox at widths 35-38; the densest bare glyph
            // (flame) reaches 0.50 at width ~30; snowflakes are 0.30.
            var isShield = fill >= 0.52 && (c.x1 - c.x0) >= Math.round(cols * 0.24);
            var rec = { element: element, isShield: isShield, fill: fill, hue: medianHue };
            if (isShield) { out.armorElement = element; out.scores.armor = rec; }
            else { out.weaponElement = element; out.scores.weapon = rec; }
            if (element === null) out.flags.push(isShield ? 'armorElement' : 'weaponElement');
        });
    } finally {
        hsv.delete(); rgb.delete();
    }
    return out;
}

// Binary shape match: the numeral is white text on the green tag, and
// raw grayscale correlation is dominated by the background and by the
// glyph tip intruding at the top of the crop. Thresholding both sides
// to bright-pixel masks makes the letter shapes decide.
function armyBinaryMatchScore(cropMat, templateMat, cw, ch) {
    var a = new cv.Mat(), b = new cv.Mat(), ag = new cv.Mat(), bg = new cv.Mat(), res = new cv.Mat();
    try {
        cv.resize(cropMat, a, new cv.Size(cw, ch), 0, 0, cv.INTER_AREA);
        cv.resize(templateMat, b, new cv.Size(cw, ch), 0, 0, cv.INTER_AREA);
        cv.cvtColor(a, ag, cv.COLOR_RGBA2GRAY);
        cv.cvtColor(b, bg, cv.COLOR_RGBA2GRAY);
        cv.threshold(ag, ag, 165, 255, cv.THRESH_BINARY);
        cv.threshold(bg, bg, 165, 255, cv.THRESH_BINARY);
        cv.matchTemplate(ag, bg, res, cv.TM_CCOEFF_NORMED);
        return cv.minMaxLoc(res).maxVal;
    } finally {
        a.delete(); b.delete(); ag.delete(); bg.delete(); res.delete();
    }
}
// Read a numeral crop two ways (D10 benchmark + fallback pair).
// variants: [{canvas, mat}] at small vertical offsets around the
// nominal anchor — the parchment mask's panel anchor jitters by a few
// px per panel, and the tight numeral box is sensitive to it, so the
// template method scores every offset and keeps the best.
async function armyReadNumeral(variants, templates) {
    var result = { tier: null, templateScore: 0, templateTier: null, ocrTier: null, method: null };
    var romans = { 'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7 };
    // Template method (only IV/VI art exists so far).
    var best = { score: 0, tier: null };
    variants.forEach(function (v) {
        [['numeral-IV', 4], ['numeral-VI', 6]].forEach(function (pair) {
            if (!templates[pair[0]]) return;
            var s = armyBinaryMatchScore(v.mat, templates[pair[0]], 72, 50);
            if (s > best.score) best = { score: s, tier: pair[1] };
        });
    });
    result.templateScore = best.score;
    if (best.score >= ARMY_NUMERAL_TEMPLATE_THRESHOLD) result.templateTier = best.tier;
    // OCR method (on the nominal-offset crop).
    var text = await armyOcr(variants[Math.floor(variants.length / 2)].canvas, 'IV', 7, true);
    var cleaned = (text || '').toUpperCase().replace(/[^IV]/g, '');
    if (romans[cleaned] != undefined) result.ocrTier = romans[cleaned];
    // Decide.
    if (ARMY_NUMERAL_PRIMARY === 'template') {
        if (result.templateTier != null) { result.tier = result.templateTier; result.method = 'template'; }
        else if (result.ocrTier != null) { result.tier = result.ocrTier; result.method = 'ocr'; }
    } else {
        if (result.ocrTier != null) { result.tier = result.ocrTier; result.method = 'ocr'; }
        else if (result.templateTier != null) { result.tier = result.templateTier; result.method = 'template'; }
    }
    return result;
}

// Parse one armies-list screenshot image element. Returns
// { titleText, suggestedName, panels: [draftArmy], skippedPanels }.
async function parseArmyListImage(imgElement) {
    var templates = await loadArmyImportTemplates();
    var W = imgElement.naturalWidth, H = imgElement.naturalHeight;
    var u = W / ARMY_IMPORT_REF_W;
    var sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = W; sourceCanvas.height = H;
    sourceCanvas.getContext('2d').drawImage(imgElement, 0, 0);
    var srcMat = cv.imread(sourceCanvas);
    var out = { titleText: '', suggestedName: null, panels: [], skippedPanels: 0 };
    try {
        // Title (suggested template name + sanity signal).
        var titleCanvas = armyCropCanvas(sourceCanvas, 0, Math.round(0.015 * H), Math.round(0.72 * W), Math.round(0.075 * H), 1.5);
        var titleText = await armyOcr(titleCanvas, null, 6);
        out.titleText = titleText || '';
        var titleMatch = out.titleText.match(/(.+?)\s+Armies/i);
        if (titleMatch) out.suggestedName = titleMatch[1].trim();

        var panels = findArmyPanels(srcMat);
        for (var p = 0; p < panels.length; p++) {
            var panel = panels[p];
            if (!panel.complete) { out.skippedPanels++; continue; }
            var BT = panel.bannerTop;
            var army = {
                name: '', commander: null, power: null,
                troops: [], champions: { Level25: null, Level40: null, Level60: null, Level80: null },
                banners: { Level45: null, Level100: null },
                warnings: [], totalTroopsRead: null
            };
            // Name + power. The parchment mask only anchors the panel's
            // top; the banner text crop uses fixed fractions because the
            // mask box can cover only part of the parchment.
            var bannerCanvas = armyCropCanvas(sourceCanvas, Math.round(0.28 * W), BT, Math.round(0.62 * W), Math.round(58 * u), 2);
            var nameText = await armyOcr(bannerCanvas, null, 7);
            if (!nameText) nameText = await armyOcr(bannerCanvas, null, 7, true);
            // OCR picks up junk from the medallion/badge overlapping the
            // banner's left edge ("oo) Dave...", "4 | Lorie's..."). Army
            // names in this view are "<Owner>'s Army": when that pattern
            // is present, take the name from its start; otherwise strip
            // leading/trailing non-name characters.
            var cleanedName = (nameText || '').replace(/\s+/g, ' ').replace(/'sArmy\b/, "'s Army").trim();
            var possessive = cleanedName.match(/[A-Z][A-Za-z0-9]*['’]s Army/);
            army.name = possessive
                ? cleanedName.slice(possessive.index).replace(/[^A-Za-z']+$/, '').trim()
                : cleanedName.replace(/^[^A-Za-z]+/, '').replace(/[^A-Za-z']+$/, '').trim();
            army.commander = armyCommanderFromName(army.name);
            var powerCanvas = armyCropCanvas(sourceCanvas, Math.round(460 * u), BT + Math.round(52 * u), Math.round(290 * u), Math.round(48 * u), 2);
            var powerText = await armyOcr(powerCanvas, '0123456789.kmKM', 7);
            var pm = (powerText || '').match(/(\d+(?:\.\d+)?)\s*([km])/i);
            if (pm) army.power = pm[1] + pm[2].toLowerCase();
            // Summary helmet total (cross-check only).
            var helmetCanvas = armyCropCanvas(sourceCanvas, Math.round(720 * u), BT + Math.round(118 * u), Math.round(190 * u), Math.round(55 * u), 2);
            var helmetText = await armyOcr(helmetCanvas, '0123456789.kKmM', 7, true);
            var helmetParsed = armyParseCountText(helmetText);
            if (helmetParsed) army.totalTroopsRead = helmetParsed.count;

            var countSum = 0, countsKnown = true;
            for (var i = 0; i < 7; i++) {
                var cx = (ARMY_IMPORT_TILE_X0 + ARMY_IMPORT_TILE_DX * i) * u;
                var troop = { unitClass: null, tier: null, count: 0, countApprox: false, weaponElement: 'Physical', armorElement: 'Physical', scores: {}, flags: [], crops: {} };

                // Glyph.
                var glyphCanvas = armyCropCanvas(sourceCanvas, cx - 20 * u, BT + 233 * u, 40 * u, 36 * u, 3);
                troop.crops.glyph = glyphCanvas.toDataURL();
                var glyphMat = armyMatFromCanvas(glyphCanvas);
                var glyphBest = { score: 0, id: null }, glyphSecond = 0;
                ['glyph-coin', 'glyph-boulder', 'glyph-shield', 'glyph-arrows', 'glyph-triplearrows', 'glyph-trebuchet', 'glyph-heatershield', 'glyph-ram'].forEach(function (gid) {
                    if (!templates[gid]) return;
                    var s = armyMatchScore(glyphMat, templates[gid], 80, 72).score;
                    if (s > glyphBest.score) { glyphSecond = glyphBest.score; glyphBest = { score: s, id: gid }; }
                    else if (s > glyphSecond) glyphSecond = s;
                });
                glyphMat.delete();
                troop.scores.glyph = glyphBest.score;
                troop.scores.glyphRunnerUp = glyphSecond;
                if (glyphBest.id && glyphBest.score >= ARMY_GLYPH_THRESHOLD) troop.unitClass = glyphBest.id;
                else troop.flags.push('unitClass');

                // Numeral (scored at small vertical offsets — the panel
                // anchor jitters by a few px between panels).
                var numeralVariants = [-4, -2, 0, 2, 4].map(function (dy) {
                    var cnv = armyCropCanvas(sourceCanvas, cx - 18 * u, BT + (268 + dy) * u, 36 * u, 25 * u, 3);
                    return { canvas: cnv, mat: armyMatFromCanvas(cnv) };
                });
                var numeral = await armyReadNumeral(numeralVariants, templates);
                numeralVariants.forEach(function (v) { v.mat.delete(); });
                troop.tier = numeral.tier;
                troop.scores.numeral = numeral;
                if (numeral.tier == null) troop.flags.push('tier');

                // Elements.
                var stripCanvas = armyCropCanvas(sourceCanvas, cx - 34 * u, BT + 183 * u, 68 * u, 45 * u, 2);
                troop.crops.strip = stripCanvas.toDataURL();
                var stripMat = armyMatFromCanvas(stripCanvas);
                var strip = armyClassifyStrip(stripMat, templates, u);
                stripMat.delete();
                troop.weaponElement = strip.weaponElement;
                troop.armorElement = strip.armorElement;
                troop.scores.elements = strip.scores;
                strip.flags.forEach(function (f) { troop.flags.push(f); });

                // Count. Both OCR reads are taken and armyPickCountParse
                // arbitrates: raw wins plain disagreements (the prep
                // read occasionally clips a 7 into a 1), but a suffixed
                // read beats the plain one-tenth garble of it ("2.2k"
                // misread as 220 — the decimal dropped, the k read as 0).
                var countCanvas = armyCropCanvas(sourceCanvas, cx - 32 * u, BT + 318 * u, 64 * u, 40 * u, 2.5);
                var countText = await armyOcr(countCanvas, '0123456789.kKmM', 7);
                var prepText = await armyOcr(countCanvas, '0123456789.kKmM', 7, true);
                var parsed = armyPickCountParse(countText, prepText);
                if (parsed) { troop.count = parsed.count; troop.countApprox = parsed.countApprox; }
                else { troop.count = 0; troop.flags.push('count'); }
                if (parsed) countSum += parsed.count; else countsKnown = false;

                army.troops.push(troop);
            }
            if (army.totalTroopsRead && countsKnown && countSum > 0) {
                var diff = Math.abs(countSum - army.totalTroopsRead) / army.totalTroopsRead;
                if (diff > 0.10) army.warnings.push('Troop counts sum to ~' + countSum + ' but the army total reads ' + army.totalTroopsRead + ' — check the counts.');
            }
            if (!army.name) army.warnings.push('Army name could not be read — please fill it in.');
            out.panels.push(army);
        }
    } finally {
        srcMat.delete();
        await armyOcrTerminate();
    }
    return out;
}

// ---------------------------------------------------------------------
// Draft + review UI
// ---------------------------------------------------------------------
function showArmyImport() {
    var section = document.getElementById('armyImportSection');
    if (section) section.style.display = 'block';
    var input = document.getElementById('armyImportFile');
    if (input) input.click();
}
function hideArmyImport() {
    var section = document.getElementById('armyImportSection');
    if (section) section.style.display = 'none';
}
function armyImportSpinner(show, label) {
    document.querySelectorAll('.army-import-spinner').forEach(function (s) { s.remove(); });
    if (!show) return;
    var el = document.createElement('div');
    el.className = 'loading-spinner army-import-spinner';
    el.innerHTML = '<div class="spinner"></div><div class="loading-spinner-label">' + (label || 'Scanning screenshot&hellip;') + '</div>';
    document.body.appendChild(el);
}

async function handleArmyImportFile(file) {
    if (!file) return;
    armyImportSpinner(true, 'Scanning armies screenshot&hellip;');
    try {
        var url = URL.createObjectURL(file);
        var img = new Image();
        await new Promise(function (resolve) {
            img.onload = resolve;
            img.onerror = resolve;
            img.src = url;
        });
        if (!img.naturalWidth) { alert('That image could not be loaded.'); return; }
        var result = await parseArmyListImage(img);
        URL.revokeObjectURL(url);
        if (!result.panels.length) {
            alert("Couldn't find any complete armies in that screenshot — use the game's armies list screen, ideally scrolled so each army is fully visible.");
            return;
        }
        if (!ArmyImportDraft) {
            ArmyImportDraft = { name: result.suggestedName || 'Imported Armies', armies: [] };
        }
        var duplicates = [];
        result.panels.forEach(function (panel) {
            var existing = ArmyImportDraft.armies.findIndex(function (a) { return a.name && panel.name && a.name.toLowerCase() === panel.name.toLowerCase(); });
            if (existing >= 0) { panel.duplicateOf = existing; duplicates.push(panel.name); }
            ArmyImportDraft.armies.push(panel);
        });
        if (result.skippedPanels) {
            alert(result.skippedPanels + ' partially-visible ' + (result.skippedPanels === 1 ? 'army was' : 'armies were') + ' skipped — add another screenshot scrolled down to include ' + (result.skippedPanels === 1 ? 'it' : 'them') + '.');
        }
        if (duplicates.length) {
            alert('Duplicate ' + (duplicates.length === 1 ? 'army' : 'armies') + ' in this import: ' + duplicates.join(', ') + '. Both copies are in the review list — remove the one you don\'t want.');
        }
        renderArmyImportReview();
    } catch (ex) {
        console.log(ex);
        alert('Import failed: ' + (ex && ex.message ? ex.message : ex));
    } finally {
        armyImportSpinner(false);
    }
}

function renderArmyImportReview() {
    var holder = document.getElementById('armyImportReview');
    if (!holder) return;
    holder.innerHTML = '';
    if (!ArmyImportDraft) { holder.style.display = 'none'; return; }
    holder.style.display = 'block';
    var draft = ArmyImportDraft;

    var head = document.createElement('div');
    head.className = 'row armyCardTitle pb-2';
    var title = document.createElement('span');
    title.className = 'col-auto my-auto';
    title.style.color = 'white';
    title.innerText = 'Review import — save as template:';
    head.appendChild(title);
    var nameInput = document.createElement('input');
    nameInput.className = 'col';
    nameInput.id = 'armyImportTemplateName';
    nameInput.value = draft.name || '';
    nameInput.oninput = function (e) { draft.name = e.target.value; };
    head.appendChild(nameInput);
    holder.appendChild(head);

    draft.armies.forEach(function (army, ai) {
        holder.appendChild(buildArmyImportArmyReview(draft, army, ai));
    });

    var btnRow = document.createElement('div');
    btnRow.className = 'row mt-2 justify-content-center';
    function mkBtn(text, cls, fn) {
        var b = document.createElement('button');
        b.className = 'col-auto mx-1 ' + cls;
        b.innerText = text;
        b.onclick = fn;
        btnRow.appendChild(b);
        return b;
    }
    mkBtn('Add Another Screenshot', 'armyCardButton', function () {
        var input = document.getElementById('armyImportFile');
        if (input) { input.value = ''; input.click(); }
    });
    mkBtn('Save as Template', 'armyCardButton', function () { saveArmyImportDraft(); });
    mkBtn('Discard', 'deleteBtn', function () {
        if (!confirm('Discard this import draft?')) return;
        ArmyImportDraft = null;
        renderArmyImportReview();
        hideArmyImport();
    });
    holder.appendChild(btnRow);
}

function buildArmyImportArmyReview(draft, army, ai) {
    var card = document.createElement('div');
    card.className = 'armyCard mx-1 my-2';
    var titleRow = document.createElement('div');
    titleRow.className = 'row pb-1 armyCardTitle';
    var nameInput = document.createElement('input');
    nameInput.className = 'col mx-2';
    nameInput.value = army.name || '';
    nameInput.placeholder = "Army name (e.g. Birdie's Army)";
    if (!army.name) nameInput.classList.add('armyImportFlagged');
    nameInput.oninput = function (e) { army.name = e.target.value; army.commander = armyCommanderFromName(army.name); };
    titleRow.appendChild(nameInput);
    if (army.power) {
        var power = document.createElement('span');
        power.className = 'col-auto my-auto pe-2';
        power.style.color = 'white';
        power.innerText = '⚔ ' + army.power;
        titleRow.appendChild(power);
    }
    var removeBtn = document.createElement('button');
    removeBtn.className = 'col-auto deleteBtn me-2';
    removeBtn.innerText = 'X';
    removeBtn.title = 'Remove this army from the draft';
    removeBtn.onclick = function () {
        draft.armies.splice(ai, 1);
        renderArmyImportReview();
    };
    titleRow.appendChild(removeBtn);
    card.appendChild(titleRow);

    if (army.duplicateOf != undefined) {
        var dup = document.createElement('div');
        dup.className = 'px-2 armyImportFlagged';
        dup.innerText = 'Duplicate of army #' + (army.duplicateOf + 1) + ' above — keep one, remove the other.';
        card.appendChild(dup);
    }
    (army.warnings || []).forEach(function (w) {
        var warn = document.createElement('div');
        warn.className = 'px-2';
        warn.style.color = '#ffd7d7';
        warn.innerText = '⚠ ' + w;
        card.appendChild(warn);
    });

    var cmdRow = document.createElement('div');
    cmdRow.className = 'row px-2 pb-1';
    var cmdLabel = document.createElement('span');
    cmdLabel.className = 'col-auto my-auto';
    cmdLabel.style.color = 'white';
    cmdLabel.innerText = 'Commander:';
    cmdRow.appendChild(cmdLabel);
    var cmdSelect = document.createElement('select');
    cmdSelect.className = 'col';
    var noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.innerText = '(none)';
    cmdSelect.appendChild(noneOpt);
    if (typeof Nobles !== 'undefined') {
        for (var nkey in Nobles) {
            var o = document.createElement('option');
            o.value = nkey;
            o.innerText = nkey;
            cmdSelect.appendChild(o);
        }
    }
    cmdSelect.value = army.commander || '';
    cmdSelect.onchange = function (e) { army.commander = e.target.value || null; };
    cmdRow.appendChild(cmdSelect);
    card.appendChild(cmdRow);

    army.troops.forEach(function (troop, ti) {
        card.appendChild(buildArmyImportTroopReview(draft, army, troop, ti));
    });
    return card;
}

function buildArmyImportTroopReview(draft, army, troop, ti) {
    var row = document.createElement('div');
    row.className = 'row armyCardBattalionHolder mb-1 px-1';
    function flag(el, field) {
        if ((troop.flags || []).indexOf(field) >= 0) el.classList.add('armyImportFlagged');
        return el;
    }
    // Display icon: the unit's Info-popup portrait where one has been
    // supplied for this (class, tier); otherwise the glyph crop the
    // importer actually read from this screenshot.
    var iconImg = document.createElement('img');
    iconImg.className = 'armyTroopIcon col-auto px-0';
    function refreshReviewIcon() {
        var portrait = (typeof armyTroopPortraitUrl === 'function') ? armyTroopPortraitUrl(troop) : null;
        if (portrait) {
            iconImg.src = portrait;
            iconImg.title = armyTroopLabel(troop) + ' portrait';
        } else if (troop.crops && troop.crops.glyph) {
            iconImg.src = troop.crops.glyph;
            iconImg.title = 'Unit glyph as read from the screenshot';
        } else {
            iconImg.src = armyTroopIconUrl(troop);
            iconImg.title = armyTroopLabel(troop);
        }
    }
    refreshReviewIcon();
    row.appendChild(iconImg);
    var classSel = document.createElement('select');
    classSel.className = 'col-3 armyCardBattalion';
    var classOpts = [{ v: '', label: 'Unknown' }].concat(armyClassOptions(troop.unitClass).map(function (c) { return { v: c.id, label: c.label }; }));
    classOpts.push({ v: '__custom', label: 'Name it…' });
    fillSelect(classSel, classOpts, troop.unitClass || '');
    flag(classSel, 'unitClass');
    classSel.onchange = function (e) {
        if (e.target.value === '__custom') {
            var name = prompt('Name this unit class (as it appears in game):');
            if (name && name.trim()) {
                troop.unitClass = 'custom:' + name.trim();
                renderArmyImportReview();
            } else {
                e.target.value = troop.unitClass || '';
            }
        } else {
            troop.unitClass = e.target.value || null;
            fillReviewTierOptions();
            refreshReviewIcon();
        }
    };
    row.appendChild(classSel);

    var tierSel = document.createElement('select');
    tierSel.className = 'col-2 armyCardBattalion';
    function fillReviewTierOptions() {
        var tierOpts = [{ v: '', label: '—' }];
        var tiers = armyClassTiers(troop.unitClass);
        if (troop.tier && tiers.indexOf(troop.tier) < 0) tiers = tiers.concat([troop.tier]).sort();
        tiers.forEach(function (t) { tierOpts.push({ v: String(t), label: ARMY_ROMAN[t - 1] }); });
        fillSelect(tierSel, tierOpts, troop.tier ? String(troop.tier) : '');
    }
    fillReviewTierOptions();
    flag(tierSel, 'tier');
    tierSel.onchange = function (e) { troop.tier = e.target.value ? parseInt(e.target.value, 10) : null; refreshReviewIcon(); };
    row.appendChild(tierSel);

    var count = document.createElement('input');
    count.type = 'number';
    count.min = '0';
    count.className = 'col-2 armyCardBattalionInput text-center';
    count.value = troop.count || 0;
    flag(count, 'count');
    count.oninput = function (e) { troop.count = parseInt(e.target.value, 10) || 0; troop.countApprox = false; };
    row.appendChild(count);
    if (troop.countApprox) {
        var approx = document.createElement('span');
        approx.className = 'col-auto my-auto px-0';
        approx.style.color = 'white';
        approx.innerText = '≈';
        row.appendChild(approx);
    }

    var wSel = document.createElement('select');
    wSel.className = 'col armyCardBattalion';
    wSel.title = 'Weapon element';
    fillSelect(wSel, elementSelectOptions(troop.weaponElement, true).map(function (o) { return { v: o.v, label: o.v === '' ? '—' : '⚔ ' + o.label }; }), troop.weaponElement);
    flag(wSel, 'weaponElement');
    wSel.onchange = function (e) { troop.weaponElement = e.target.value || null; };
    row.appendChild(wSel);

    var aSel = document.createElement('select');
    aSel.className = 'col armyCardBattalion';
    aSel.title = 'Armor element';
    fillSelect(aSel, elementSelectOptions(troop.armorElement, true).map(function (o) { return { v: o.v, label: o.v === '' ? '—' : '🛡 ' + o.label }; }), troop.armorElement);
    flag(aSel, 'armorElement');
    aSel.onchange = function (e) { troop.armorElement = e.target.value || null; };
    row.appendChild(aSel);
    return row;
}

function saveArmyImportDraft() {
    if (!ArmyImportDraft) return;
    var name = (ArmyImportDraft.name || '').trim();
    if (!name) { alert('Give the template a name first.'); return; }
    if (!ArmyImportDraft.armies.length) { alert('There are no armies in this draft.'); return; }
    var armies = ArmyImportDraft.armies.slice(0, ARMY_TEMPLATE_MAX_ARMIES);
    if (ArmyImportDraft.armies.length > armies.length) {
        alert('Only the first ' + ARMY_TEMPLATE_MAX_ARMIES + ' armies fit in one template — the rest were not saved.');
    }
    var template = createArmyTemplate(name, 'import');
    if (!template) return;
    template.armies = armies.map(function (a) {
        return {
            name: a.name || 'Unnamed Army',
            commander: a.commander || null,
            power: a.power || null,
            troops: a.troops.map(function (t) {
                return {
                    unitClass: t.unitClass || null,
                    tier: t.tier || null,
                    count: t.count || 0,
                    countApprox: !!t.countApprox,
                    weaponElement: t.weaponElement,
                    armorElement: t.armorElement
                };
            }),
            champions: { Level25: null, Level40: null, Level60: null, Level80: null },
            banners: { Level45: null, Level100: null }
        };
    });
    template.updatedAt = Date.now();
    saveArmyTemplates();
    ArmyImportDraft = null;
    renderArmyImportReview();
    hideArmyImport();
    renderArmyTemplateBar();
    renderArmyTemplateCards();
    alert('Saved template "' + name + '" with ' + template.armies.length + (template.armies.length === 1 ? ' army.' : ' armies.'));
}

// Exposed for the army-tests harness.
window.ArmyImport = {
    parseImage: parseArmyListImage,
    getDraft: function () { return ArmyImportDraft; },
    setDraft: function (d) { ArmyImportDraft = d; },
    renderReview: renderArmyImportReview,
    saveDraft: saveArmyImportDraft,
    handleFile: handleArmyImportFile
};
