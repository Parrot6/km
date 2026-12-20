// Your Armies — armies-list screenshot import.
//
// Reads the game's high-level armies-list screenshot and loads the
// armies it finds IMMEDIATELY into the active armies template (no
// review/accept step — the template cards are the editor). A detection
// report is built for every import: per-slot results with glyph match
// scores, crops for anything unrecognised or low-confidence, an
// annotated copy of the screenshot with detection squares, and the
// template art the matcher searches for. The noble screenshot parser
// (uploadScreenshot.js) is a separate pipeline and is not touched.
//
// Panel anchoring: army panels are located by their parchment name
// banners. Troop tiles are located by their GREEN TAGS inside the
// panel (the tag carries the class glyph above the tier numeral) —
// never by fixed slot positions: the game spreads a 6-troop army
// across the row at a wider pitch than a 7-troop army, and the banner
// anchor jitters by a few px per panel, either of which silently
// broke fixed-geometry glyph crops on real phone screenshots
// (Matthew's report 2026-12-01: tiers/counts/elements read fine,
// every class came through "Empty").

var ARMY_IMPORT_TILE_X0 = 391, ARMY_IMPORT_TILE_DX = 77, ARMY_IMPORT_REF_W = 945;
var _armyImportTemplatesPromise = null;
var _armyOcrWorker = null;
var ArmyImportReport = null; // last import's detection report (data)

// Which numeral reader is primary. D10: decided by benchmark on the
// fixture set (see screenshot-tests/army/README.md) — template
// matching won on the supplied fixtures; OCR remains the fallback
// for low template scores. Since v1.170 the template set covers
// I–VII: I–VI extracted from one photo at one scale, VII from a
// tag close-up at a different resolution, scale-normalised by the
// same tag-relative framing (Matthew, 2026-12-02). With an I
// template present, a II crop is separated from I by argmax instead
// of falling through to OCR, which merges II's strokes into a
// single I (the II->I bug).
// Since v1.172 each tier I–VI ALSO has a list-scale exemplar
// (numeralList-*), extracted from a real armies-list screenshot in
// the identical production framing. The close-up templates score
// 0.9+ on close-up crops but erode at list scale — the thin strokes
// of I/II/III fall under the binary threshold (a list-scale I crop
// scored 0.46 against the close-up I template and OCR read list
// II/III crops as "1"), so a tier's score is the max over BOTH
// exemplars and the argmax decides across the union.
var ARMY_NUMERAL_PRIMARY = 'template';
var ARMY_GLYPH_THRESHOLD = 0.55;
var ARMY_GLYPH_CONFIDENT = 0.7;
var ARMY_NUMERAL_TEMPLATE_THRESHOLD = 0.55;
var ARMY_GLYPH_IDS = ['glyph-coin', 'glyph-boulder', 'glyph-shield', 'glyph-arrows', 'glyph-triplearrows', 'glyph-trebuchet', 'glyph-heatershield', 'glyph-ram'];

var ARMY_IMPORT_ART = {
    'glyph-coin': 'assets/ArmyTemplates/glyph-coin.png',
    'glyph-boulder': 'assets/ArmyTemplates/glyph-boulder.png',
    'glyph-shield': 'assets/ArmyTemplates/glyph-shield.png',
    'glyph-arrows': 'assets/ArmyTemplates/glyph-arrows.png',
    'glyph-triplearrows': 'assets/ArmyTemplates/glyph-triplearrows.png',
    'glyph-trebuchet': 'assets/ArmyTemplates/glyph-trebuchet.png',
    'glyph-heatershield': 'assets/ArmyTemplates/glyph-heatershield.png',
    'glyph-ram': 'assets/ArmyTemplates/glyph-ram.png',
    'numeral-I': 'assets/ArmyTemplates/numeral-I.png',
    'numeral-II': 'assets/ArmyTemplates/numeral-II.png',
    'numeral-III': 'assets/ArmyTemplates/numeral-III.png',
    'numeral-IV': 'assets/ArmyTemplates/numeral-IV.png',
    'numeral-V': 'assets/ArmyTemplates/numeral-V.png',
    'numeral-VI': 'assets/ArmyTemplates/numeral-VI.png',
    'numeral-VII': 'assets/ArmyTemplates/numeral-VII.png',
    'numeralList-I': 'assets/ArmyTemplates/numeral-list-I.png',
    'numeralList-II': 'assets/ArmyTemplates/numeral-list-II.png',
    'numeralList-III': 'assets/ArmyTemplates/numeral-list-III.png',
    'numeralList-IV': 'assets/ArmyTemplates/numeral-list-IV.png',
    'numeralList-V': 'assets/ArmyTemplates/numeral-list-V.png',
    'numeralList-VI': 'assets/ArmyTemplates/numeral-list-VI.png',
    'elem-fire': 'assets/ArmyTemplates/elem-fire.png',
    'elem-lightning': 'assets/ArmyTemplates/elem-lightning.png',
    'elem-ice': 'assets/ArmyTemplates/elem-ice.png',
    'elemshield-fire': 'assets/ArmyTemplates/elemshield-fire.png',
    'elemshield-ice': 'assets/ArmyTemplates/elemshield-ice.png',
    'elemshield-lightning': 'assets/ArmyTemplates/elemshield-lightning.png'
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

// Panels whose parchment banner is scrolled off the top of the
// screenshot are invisible to findArmyPanels, but their troop tiles
// are fully on screen (Matthew's 2026-12-02 list screenshot: the
// first army's banner is above the fold, all 7 tags readable). The
// green tags are the game's own anchor, so scan the full height for
// tag rows no banner panel covers and synthesise a panel for each.
// Its bannerTop is inferred from the tag row using the tag offset
// calibrated on THIS image's own banner panels (median), so the
// banner-relative crops (power, helmet total) still land; the name
// itself is off-screen and stays unread.
function findBannerlessPanels(srcMat, bannerPanels, u, W, H) {
    var all = [];
    for (var bt = Math.round(-140 * u); bt < H; bt += Math.round(220 * u)) {
        findArmyTags(srcMat, bt, u, W, H).forEach(function (t) {
            var dup = all.some(function (a) { return Math.abs(a.cx - t.cx) < 30 * u && Math.abs(a.cy - t.cy) < 30 * u; });
            if (!dup) all.push(t);
        });
    }
    if (!all.length) return [];
    all.sort(function (a, b) { return a.cy - b.cy; });
    var rows = [];
    all.forEach(function (t) {
        var row = rows[rows.length - 1];
        if (row && Math.abs(t.cy - row.cy) < 40 * u) {
            row.tags.push(t);
            row.cy = row.tags.reduce(function (s, x) { return s + x.cy; }, 0) / row.tags.length;
        } else rows.push({ cy: t.cy, tags: [t] });
    });
    var offsets = [];
    bannerPanels.forEach(function (p) {
        var tags = findArmyTags(srcMat, p.bannerTop, u, W, H);
        if (tags.length) offsets.push(tags[0].y - p.bannerTop);
    });
    offsets.sort(function (a, b) { return a - b; });
    var tagOffset = offsets.length ? offsets[Math.floor(offsets.length / 2)] : Math.round(233 * u);
    var out = [];
    rows.forEach(function (row) {
        if (row.tags.length < 3) return;
        var covered = bannerPanels.some(function (p) {
            return row.cy >= p.bannerTop + 140 * u && row.cy <= p.bannerTop + 470 * u;
        });
        if (covered) return;
        var rowY = Math.min.apply(null, row.tags.map(function (t) { return t.y; }));
        var BT = Math.round(rowY - tagOffset);
        out.push({ bannerTop: BT, bannerX: 0, bannerWidth: W, complete: (BT + 430 * u) <= H + 6, bannerless: true });
    });
    return out;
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
            // Calibrated on both list fixtures (measured at the 2x
            // strip scale): shields are 36-39 wide with fill 0.49
            // (ice, whose dark snowflake cutout is large and whose
            // pale body sits near the saturation threshold, so its
            // fill wobbles a few points between JPEG decoders) to
            // 0.73 (lightning); the densest bare glyph (flame)
            // reaches fill 0.50 but is only 30-31 wide; snowflakes
            // fill 0.29-0.32; bolts are 19-21 wide. Fill AND width
            // together separate the forms: the width gate keeps
            // flames out on their own, the fill gate keeps
            // snowflakes out on theirs.
            var isShield = fill >= 0.46 && (c.x1 - c.x0) >= Math.round(cols * 0.25);
            // Shield-form samples (extracted from Matthew's tile
            // close-up, 2026-12-01): a cluster the fill/width gates
            // reject can still be a shield whose pale body partly
            // fell under the icon-pixel test (the ice shield is the
            // known wobble), so an ambiguous cluster is shape-checked
            // against the sample for its hue. The bar is high on
            // purpose: measured on the fixtures, real shields score
            // 0.91-0.97 against their sample while bare bolts/flames
            // score 0.51-0.55 (the glyph inside the shield art is
            // similar enough to cross a low bar and flip weapons
            // into armor), and bare bolts are tall (aspect ~0.52)
            // where shields are near-square (~0.85).
            var shieldDice = null;
            if (!isShield && element) {
                shieldDice = armyShieldFormDice(stripMat, c.x0, c.x1, yMin, yMax, templates, element);
                var aspect = (c.x1 - c.x0) / Math.max(1, yMax - yMin + 1);
                if (shieldDice != null && shieldDice >= 0.75 && fill >= 0.34 && aspect >= 0.6 && (c.x1 - c.x0) >= Math.round(cols * 0.15)) isShield = true;
            }
            var rec = { element: element, isShield: isShield, fill: fill, hue: medianHue };
            if (shieldDice != null) rec.shieldDice = shieldDice;
            if (isShield) { out.armorElement = element; out.scores.armor = rec; }
            else { out.weaponElement = element; out.scores.weapon = rec; }
            if (element === null) out.flags.push(isShield ? 'armorElement' : 'weaponElement');
        });
    } finally {
        hsv.delete(); rgb.delete();
    }
    return out;
}

// ---------------------------------------------------------------------
// Green-tag tile detection + glyph shape matching
// ---------------------------------------------------------------------
// The troop tiles' green tags are the one part of the panel whose
// position the game itself guarantees: the glyph sits in the tag's
// upper half, the numeral below it, the element strip directly above
// the tag and the count directly below. Detecting the tags absorbs
// both real-world failure modes of the old fixed geometry: armies
// with fewer than 7 troops are spread at a different pitch, and the
// parchment anchor jitters per panel.
function findArmyTags(srcMat, bannerTop, u, W, H) {
    var bandY0 = Math.max(0, Math.round(bannerTop + 140 * u));
    var bandY1 = Math.min(H, Math.round(bannerTop + 470 * u));
    if (bandY1 - bandY0 < 40) return [];
    var band = srcMat.roi(new cv.Rect(0, bandY0, W, bandY1 - bandY0));
    var rgb = new cv.Mat(), hsv = new cv.Mat(), mask = new cv.Mat();
    // Tag green ~ RGB(130,163,94) -> HSV(44, 108, 163); the pale tier
    // frame around it shares the hue at low saturation and is welcome
    // (it completes the tag outline). Teal (health bar, ice art) sits
    // at hue ~92 and stays out.
    var lo = new cv.Mat(band.rows, band.cols, cv.CV_8UC3, new cv.Scalar(33, 50, 80));
    var hi = new cv.Mat(band.rows, band.cols, cv.CV_8UC3, new cv.Scalar(57, 255, 220));
    var boxes = [];
    try {
        cv.cvtColor(band, rgb, cv.COLOR_RGBA2RGB);
        cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
        cv.inRange(hsv, lo, hi, mask);
        var kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(7, 7));
        cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);
        kernel.delete();
        var contours = new cv.MatVector(), hierarchy = new cv.Mat();
        cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        for (var i = 0; i < contours.size(); i++) {
            var r = cv.boundingRect(contours.get(i));
            if (r.width >= 38 * u && r.width <= 100 * u && r.height >= 62 * u && r.height <= 135 * u) {
                var ratio = r.width / r.height;
                if (ratio >= 0.42 && ratio <= 0.98) {
                    boxes.push({ x: r.x, y: r.y + bandY0, w: r.width, h: r.height });
                }
            }
        }
        contours.delete(); hierarchy.delete();
    } finally {
        band.delete(); rgb.delete(); hsv.delete(); mask.delete(); lo.delete(); hi.delete();
    }
    // Merge near-duplicates (frame fragments of the same tag).
    boxes.sort(function (a, b) { return (a.x + a.w / 2) - (b.x + b.w / 2); });
    var merged = [];
    boxes.forEach(function (b) {
        var last = merged[merged.length - 1];
        if (last && Math.abs((b.x + b.w / 2) - (last.x + last.w / 2)) < 30 * u && Math.abs(b.y - last.y) < 30 * u) {
            var x0 = Math.min(last.x, b.x), y0 = Math.min(last.y, b.y);
            var x1 = Math.max(last.x + last.w, b.x + b.w), y1 = Math.max(last.y + last.h, b.y + b.h);
            last.x = x0; last.y = y0; last.w = x1 - x0; last.h = y1 - y0;
        } else merged.push(b);
    });
    return merged.slice(0, 7).map(function (b) {
        return { x: b.x, y: b.y, w: b.w, h: b.h, cx: b.x + b.w / 2, cy: b.y + b.h / 2 };
    });
}

// Binary bright-pixel mask: the glyph (and numeral) art is pale cream
// on the mid-green tag, so a fixed threshold isolates the shape — the
// same trick the numeral reader uses. Raw grayscale correlation over
// the whole crop was dominated by the green background and collapsed
// under a few px of offset or a recompression pass.
function armyBrightMask(mat) {
    var gray = new cv.Mat(), bin = new cv.Mat();
    try {
        cv.cvtColor(mat, gray, cv.COLOR_RGBA2GRAY);
        cv.threshold(gray, bin, 165, 255, cv.THRESH_BINARY);
        return bin;
    } finally {
        gray.delete();
    }
}
var _armyGlyphShapes = {};
// A glyph template reduced to its tight bright-shape mask, so art
// cropped with different amounts of background (list crops vs Info-
// popup tag crops) all compare as pure shapes.
function armyGlyphShape(templates, gid) {
    if (_armyGlyphShapes[gid] !== undefined) return _armyGlyphShapes[gid];
    var shape = null;
    var tpl = templates[gid];
    if (tpl) {
        var mask = armyBrightMask(tpl);
        var minX = mask.cols, minY = mask.rows, maxX = -1, maxY = -1;
        for (var y = 0; y < mask.rows; y++) {
            for (var x = 0; x < mask.cols; x++) {
                if (mask.ucharPtr(y, x)[0] > 0) {
                    if (x < minX) minX = x; if (x > maxX) maxX = x;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX >= minX && maxY >= minY) {
            var roi = mask.roi(new cv.Rect(minX, minY, maxX - minX + 1, maxY - minY + 1));
            shape = { mask: roi.clone(), w: roi.cols, h: roi.rows };
            roi.delete();
        }
        mask.delete();
    }
    _armyGlyphShapes[gid] = shape;
    return shape;
}
// Icon-pixel mask of a mat: the element icons are saturated and
// bright; the strip background (dark navy, V~85) stays out.
function armyIconMask(mat) {
    var rgb = new cv.Mat(), hsv = new cv.Mat(), mask = new cv.Mat();
    try {
        cv.cvtColor(mat, rgb, cv.COLOR_RGBA2RGB);
        cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
        var lo = new cv.Mat(hsv.rows, hsv.cols, cv.CV_8UC3, new cv.Scalar(0, 60, 130));
        var hi = new cv.Mat(hsv.rows, hsv.cols, cv.CV_8UC3, new cv.Scalar(179, 255, 255));
        cv.inRange(hsv, lo, hi, mask);
        lo.delete(); hi.delete();
        return mask;
    } finally {
        rgb.delete(); hsv.delete();
    }
}
var _armyShieldShapes = {};
// A shield-form element sample reduced to its tight icon mask (the
// same treatment as the glyph shapes above).
function armyShieldShape(templates, artId) {
    if (_armyShieldShapes[artId] !== undefined) return _armyShieldShapes[artId];
    var shape = null;
    var tpl = templates ? templates[artId] : null;
    if (tpl) {
        var mask = armyIconMask(tpl);
        var minX = mask.cols, minY = mask.rows, maxX = -1, maxY = -1;
        for (var y = 0; y < mask.rows; y++) {
            for (var x = 0; x < mask.cols; x++) {
                if (mask.ucharPtr(y, x)[0] > 0) {
                    if (x < minX) minX = x; if (x > maxX) maxX = x;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX >= minX && maxY >= minY) {
            var roi = mask.roi(new cv.Rect(minX, minY, maxX - minX + 1, maxY - minY + 1));
            shape = { mask: roi.clone(), w: roi.cols, h: roi.rows };
            roi.delete();
        }
        mask.delete();
    }
    _armyShieldShapes[artId] = shape;
    return shape;
}
// Dice overlap between a strip cluster's icon mask and an element's
// shield-form sample, both normalised to 24x24 with a 1px shift
// search. Returns null when no sample is loaded for the element.
function armyShieldFormDice(stripMat, x0, x1, y0, y1, templates, element) {
    var shape = armyShieldShape(templates, 'elemshield-' + String(element).toLowerCase());
    if (!shape) return null;
    var roi = stripMat.roi(new cv.Rect(x0, y0, x1 - x0, y1 - y0 + 1));
    var mask = armyIconMask(roi);
    roi.delete();
    var a = new cv.Mat(), b = new cv.Mat();
    try {
        cv.resize(mask, a, new cv.Size(24, 24), 0, 0, cv.INTER_AREA);
        cv.threshold(a, a, 127, 255, cv.THRESH_BINARY);
        cv.resize(shape.mask, b, new cv.Size(24, 24), 0, 0, cv.INTER_AREA);
        cv.threshold(b, b, 127, 255, cv.THRESH_BINARY);
        var inkA = cv.countNonZero(a), inkB = cv.countNonZero(b);
        if (!inkA || !inkB) return 0;
        var best = 0;
        for (var dy = -1; dy <= 1; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
                var inter = 0;
                for (var y = 0; y < 24; y++) {
                    for (var x = 0; x < 24; x++) {
                        var sx = x + dx, sy = y + dy;
                        if (sx < 0 || sy < 0 || sx >= 24 || sy >= 24) continue;
                        if (a.ucharPtr(y, x)[0] > 0 && b.ucharPtr(sy, sx)[0] > 0) inter++;
                    }
                }
                var dice = (2 * inter) / (inkA + inkB);
                if (dice > best) best = dice;
            }
        }
        return best;
    } finally {
        mask.delete(); a.delete(); b.delete();
    }
}
// Match every class glyph against a tag's glyph zone. The score is
// the Dice overlap between the template's bright shape and the
// zone's bright pixels at the best position and scale:
//   dice = 2|A∩B| / (|A| + |B|)
// TM_CCORR of two 0/255 masks gives 255²·|A∩B| per position, and an
// integral image of the zone gives |B| per position, so the whole
// search is exact. Dice is used instead of TM_CCOEFF_NORMED because
// correlation over mostly-empty binary masks saturates (every pale
// blob scored 0.55–0.66 and similar shapes — the Axemen octagon vs
// the Archers' arrows — tied), while Dice separates them cleanly and
// penalises size mismatch, which also pins the scale.
function armyMatchGlyph(zoneMat, templates) {
    var region = armyBrightMask(zoneMat);
    var best = { score: 0, id: null, loc: null, size: null, scale: null };
    var second = 0;
    try {
        var regionF = new cv.Mat(), integral = new cv.Mat();
        region.convertTo(regionF, cv.CV_32FC1, 1 / 255);
        cv.integral(regionF, integral);
        var idata = integral.data64F || integral.data32F;
        var iw = integral.cols;
        function patchInk(x, y, w, h) {
            return idata[(y + h) * iw + (x + w)] - idata[y * iw + (x + w)] - idata[(y + h) * iw + x] + idata[y * iw + x];
        }
        ARMY_GLYPH_IDS.forEach(function (gid) {
            var shape = armyGlyphShape(templates, gid);
            if (!shape) return;
            [0.55, 0.65, 0.75, 0.85, 0.95].forEach(function (rel) {
                var th = Math.round(region.rows * rel);
                if (th < 8) return;
                var tw = Math.round(shape.w * th / shape.h);
                if (tw < 6 || tw >= region.cols || th >= region.rows) return;
                var t = new cv.Mat(), res = new cv.Mat();
                try {
                    cv.resize(shape.mask, t, new cv.Size(tw, th), 0, 0, cv.INTER_AREA);
                    cv.threshold(t, t, 127, 255, cv.THRESH_BINARY);
                    var tplInk = cv.countNonZero(t);
                    if (!tplInk) return;
                    cv.matchTemplate(region, t, res, cv.TM_CCORR);
                    var rd = res.data32F;
                    for (var yy = 0; yy < res.rows; yy++) {
                        for (var xx = 0; xx < res.cols; xx++) {
                            var inter = rd[yy * res.cols + xx] / 65025;
                            if (inter <= 0) continue;
                            var dice = (2 * inter) / (tplInk + patchInk(xx, yy, tw, th));
                            if (dice > best.score) {
                                second = best.score;
                                best = { score: dice, id: gid, loc: { x: xx, y: yy }, size: { w: tw, h: th }, scale: rel };
                            } else if (dice > second) second = dice;
                        }
                    }
                } finally {
                    t.delete(); res.delete();
                }
            });
        });
        regionF.delete(); integral.delete();
    } finally {
        region.delete();
    }
    return { best: best, second: second };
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
    // Template method (I–VII art, two exemplars per tier where both
    // exist: close-up + list-scale). Argmax across the full set is
    // what separates II from I: both templates are scored on the
    // same crop, and the two-stroke template wins its own crop
    // outright. A tier's score is the max over its exemplars, so a
    // crop is claimed by whichever scale's art actually matches it.
    var best = { score: 0, tier: null };
    var bestByTier = {};
    var NUMERAL_TEMPLATES = [
        ['numeral-I', 'numeralList-I', 1], ['numeral-II', 'numeralList-II', 2],
        ['numeral-III', 'numeralList-III', 3], ['numeral-IV', 'numeralList-IV', 4],
        ['numeral-V', 'numeralList-V', 5], ['numeral-VI', 'numeralList-VI', 6],
        ['numeral-VII', null, 7]
    ];
    variants.forEach(function (v) {
        NUMERAL_TEMPLATES.forEach(function (pair) {
            [pair[0], pair[1]].forEach(function (artId) {
                if (!artId || !templates[artId]) return;
                var s = armyBinaryMatchScore(v.mat, templates[artId], 72, 50);
                if (!bestByTier[pair[2]] || s > bestByTier[pair[2]]) bestByTier[pair[2]] = s;
                if (s > best.score) best = { score: s, tier: pair[2] };
            });
        });
    });
    result.templateScore = best.score;
    // Runner-up among the OTHER templates: the argmax margin. For a
    // II crop this is the I template's score — the number that has to
    // stay well below II's own for the II->I separation to hold.
    var second = { score: 0, tier: null };
    Object.keys(bestByTier).forEach(function (t) {
        if (Number(t) !== best.tier && bestByTier[t] > second.score) second = { score: bestByTier[t], tier: Number(t) };
    });
    result.templateSecondScore = second.score;
    result.templateSecondTier = second.tier;
    result.templateScores = bestByTier;
    if (best.score >= ARMY_NUMERAL_TEMPLATE_THRESHOLD) result.templateTier = best.tier;
    // OCR method (on the nominal-offset crop). The prep read first;
    // if it yields no numeral, a raw read gets a chance — heavy JPEG
    // recompression defeats one or the other unpredictably.
    var midCanvas = variants[Math.floor(variants.length / 2)].canvas;
    var text = await armyOcr(midCanvas, 'IV', 7, true);
    var cleaned = (text || '').toUpperCase().replace(/[^IV]/g, '');
    // A lone 'I' gets a second opinion too: the threshold prep can
    // drop a stroke and read II/III as I, while the raw read (no
    // threshold) keeps both strokes. A longer valid raw numeral wins.
    if (romans[cleaned] == undefined || cleaned === 'I') {
        var rawText = await armyOcr(midCanvas, 'IV', 7);
        var rawCleaned = (rawText || '').toUpperCase().replace(/[^IV]/g, '');
        if (romans[rawCleaned] != undefined && (romans[cleaned] == undefined || rawCleaned.length > cleaned.length)) cleaned = rawCleaned;
    }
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
// { titleText, suggestedName, panels: [army], skippedPanels,
//   sourceCanvas } — each army's troops carry scores, flags, crops
//   and boxes (source-image coordinates) for the detection report.
async function parseArmyListImage(imgElement) {
    var templates = await loadArmyImportTemplates();
    var W = imgElement.naturalWidth, H = imgElement.naturalHeight;
    var u = W / ARMY_IMPORT_REF_W;
    var sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = W; sourceCanvas.height = H;
    sourceCanvas.getContext('2d').drawImage(imgElement, 0, 0);
    var srcMat = cv.imread(sourceCanvas);
    var out = { titleText: '', suggestedName: null, panels: [], skippedPanels: 0, sourceCanvas: sourceCanvas };
    try {
        // Title (suggested template name + sanity signal).
        var titleCanvas = armyCropCanvas(sourceCanvas, 0, Math.round(0.015 * H), Math.round(0.72 * W), Math.round(0.075 * H), 1.5);
        var titleText = await armyOcr(titleCanvas, null, 6);
        out.titleText = titleText || '';
        var titleMatch = out.titleText.match(/(.+?)\s+Armies/i);
        if (titleMatch) out.suggestedName = titleMatch[1].trim();

        var panels = findArmyPanels(srcMat);
        panels = panels.concat(findBannerlessPanels(srcMat, panels, u, W, H));
        panels.sort(function (a, b) { return a.bannerTop - b.bannerTop; });
        for (var p = 0; p < panels.length; p++) {
            var panel = panels[p];
            if (!panel.complete) { out.skippedPanels++; continue; }
            var BT = panel.bannerTop;
            var army = {
                name: '', commander: null, power: null,
                troops: [], champions: { Level25: null, Level40: null, Level60: null, Level80: null },
                banners: { Level45: null, Level100: null },
                warnings: [], totalTroopsRead: null,
                boxes: { panel: { x: 0, y: BT, w: W, h: Math.round(430 * u) } }
            };
            // Name + power. The parchment mask only anchors the panel's
            // top; the banner text crop uses fixed fractions because the
            // mask box can cover only part of the parchment.
            var bannerCanvas = armyCropCanvas(sourceCanvas, Math.round(0.28 * W), Math.max(0, BT - Math.round(14 * u)), Math.round(0.62 * W), Math.round(72 * u), 2);
            var nameText = '';
            if (!panel.bannerless) {
                nameText = await armyOcr(bannerCanvas, null, 7);
                if (!nameText) nameText = await armyOcr(bannerCanvas, null, 7, true);
            }
            // OCR picks up junk from the medallion/badge overlapping the
            // banner's left edge ("oo) Dave...", "4 | Lorie's..."). Army
            // names in this view are "<Owner>'s Army": when that pattern
            // is present, the name is exactly the matched span (junk can
            // also trail it — "Disappointment's Army [il"); otherwise
            // strip leading/trailing non-name characters.
            var cleanedName = (nameText || '').replace(/\s+/g, ' ').replace(/'sArmy\b/, "'s Army").trim();
            var possessive = cleanedName.match(/[A-Z][A-Za-z0-9]*['’]s Army/);
            if (!possessive) {
                // OCR sometimes drops the apostrophe entirely,
                // merging the possessive into the owner name
                // ("EttasArmy", "Ettas Army" for "Etta's Army").
                var bare = cleanedName.match(/([A-Z][A-Za-z0-9]*)s Army/) || cleanedName.match(/([A-Z][A-Za-z0-9]*)sArmy\b/);
                if (bare) possessive = [bare[1] + "'s Army"];
            }
            army.name = possessive
                ? possessive[0]
                : cleanedName.replace(/^[^A-Za-z]+/, '').replace(/[^A-Za-z']+$/, '').trim();
            army.commander = armyCommanderFromName(army.name);
            var powerCanvas = armyCropCanvas(sourceCanvas, Math.round(460 * u), BT + Math.round(52 * u), Math.round(290 * u), Math.round(48 * u), 2);
            var powerText = await armyOcr(powerCanvas, '0123456789.kmKM', 7);
            var pm = (powerText || '').match(/(\d+(?:\.\d+)?)\s*([km])/i);
            if (pm) army.power = pm[1] + pm[2].toLowerCase();
            // The power pill is small and the panel anchor jitters by
            // a few px — worst for bannerless panels, whose anchor is
            // inferred from the tag row — and a shifted crop clips
            // digits ("163.05m" reads as "103.0m" or nothing). Power
            // in this view is always two-decimal, so when the nominal
            // read is not in that strict format, search small
            // vertical offsets for a read that is (the same
            // jitter-absorption pattern as the numeral reader).
            if (!/^\d+\.\d{2}[km]$/.test(army.power || '')) {
                var pdyList = [-4, -3, -2, -1, 1, 2, 3, 4];
                for (var pi = 0; pi < pdyList.length; pi++) {
                    var pCanvas = armyCropCanvas(sourceCanvas, Math.round(460 * u), BT + Math.round(52 * u) + Math.round(pdyList[pi] * u), Math.round(290 * u), Math.round(48 * u), 2);
                    var pText = await armyOcr(pCanvas, '0123456789.kmKM', 7);
                    var pMatch = (pText || '').match(/(\d+\.\d{2})\s*([km])/i);
                    if (pMatch) { army.power = pMatch[1] + pMatch[2].toLowerCase(); break; }
                }
            }
            // Summary helmet total (cross-check only).
            // Summary helmet total (cross-check only). Two crops are
            // read — the full pill (helmet icon + label) and the
            // label alone — because each defeats the OCR on different
            // panels (the icon crop misreads 8 as 5 on one fixture
            // panel, the tight crop misreads 7 as 1 on another).
            // Both parses are kept as candidates; the troop count
            // sum arbitrates after the troop loop below.
            var helmetCanvas = armyCropCanvas(sourceCanvas, Math.round(720 * u), BT + Math.round(118 * u), Math.round(190 * u), Math.round(55 * u), 2);
            var helmetText = await armyOcr(helmetCanvas, '0123456789.kKmM', 7, true);
            var helmetLabelCanvas = armyCropCanvas(sourceCanvas, Math.round(782 * u), BT + Math.round(120 * u), Math.round(132 * u), Math.round(52 * u), 2);
            var helmetLabelText = await armyOcr(helmetLabelCanvas, '0123456789.kKmM', 7, true);
            var helmetCandidates = [];
            [helmetText, helmetLabelText].forEach(function (t) {
                var hp = armyParseCountText(t);
                if (hp && helmetCandidates.indexOf(hp.count) < 0) helmetCandidates.push(hp.count);
            });

            // Troop tiles: from the detected green tags. If tag
            // detection finds nothing (unexpected art change), fall
            // back to the old fixed 7-slot geometry so the import
            // still produces a correctable result.
            var tags = findArmyTags(srcMat, BT, u, W, H);
            var slots = tags.map(function (t) { return { tag: t }; });
            if (!slots.length) {
                for (var fi = 0; fi < 7; fi++) {
                    var fcx = (ARMY_IMPORT_TILE_X0 + ARMY_IMPORT_TILE_DX * fi) * u;
                    slots.push({ tag: null, fallbackCx: fcx });
                }
            }

            var countSum = 0, countsKnown = true;
            for (var i = 0; i < slots.length; i++) {
                var slot = slots[i];
                var tag = slot.tag;
                var cx = tag ? tag.cx : slot.fallbackCx;
                // Anchor points (source px). With a tag: everything
                // hangs off the tag box. Without: the original fixed
                // offsets from the banner top.
                var glyphZone = tag
                    ? { x: Math.round(tag.x - 7 * u), y: Math.round(tag.y - 4 * u), w: Math.round(tag.w + 14 * u), h: Math.round(tag.h * 0.60) }
                    : { x: Math.round(cx - 31 * u), y: Math.round(BT + 229 * u), w: Math.round(62 * u), h: Math.round(58 * u) };
                var numeralY = tag ? Math.round(tag.y + tag.h * 0.60) : Math.round(BT + 268 * u);
                var stripBox = tag
                    ? { x: Math.round(cx - 34 * u), y: Math.round(tag.y - 36 * u), w: Math.round(68 * u), h: Math.round(34 * u) }
                    : { x: Math.round(cx - 34 * u), y: Math.round(BT + 183 * u), w: Math.round(68 * u), h: Math.round(45 * u) };
                var countBox = tag
                    ? { x: Math.round(cx - 32 * u), y: Math.round(tag.y + 85 * u), w: Math.round(64 * u), h: Math.round(34 * u) }
                    : { x: Math.round(cx - 32 * u), y: Math.round(BT + 318 * u), w: Math.round(64 * u), h: Math.round(40 * u) };
                var troop = {
                    unitClass: null, tier: null, count: 0, countApprox: false,
                    weaponElement: 'Physical', armorElement: 'Physical',
                    scores: {}, flags: [], crops: {},
                    boxes: {
                        tag: tag ? { x: tag.x, y: tag.y, w: tag.w, h: tag.h } : null,
                        glyph: glyphZone,
                        numeral: { x: Math.round(cx - 18 * u), y: numeralY, w: Math.round(36 * u), h: Math.round(25 * u) },
                        strip: stripBox,
                        count: countBox
                    }
                };

                // Glyph (class) — template matching over the tag's
                // glyph zone, multi-scale, on binary shape masks.
                var glyphCanvas = armyCropCanvas(sourceCanvas, glyphZone.x, glyphZone.y, glyphZone.w, glyphZone.h, 2);
                troop.crops.glyph = glyphCanvas.toDataURL();
                var glyphMat = armyMatFromCanvas(glyphCanvas);
                var gm = armyMatchGlyph(glyphMat, templates);
                glyphMat.delete();
                troop.scores.glyph = gm.best.score;
                troop.scores.glyphRunnerUp = gm.second;
                troop.scores.glyphTemplate = gm.best.id;
                if (gm.best.id && gm.best.loc) {
                    var gs = 2; // glyphCanvas scale factor
                    troop.boxes.glyphMatch = {
                        x: glyphZone.x + Math.round(gm.best.loc.x / gs), y: glyphZone.y + Math.round(gm.best.loc.y / gs),
                        w: Math.round(gm.best.size.w / gs), h: Math.round(gm.best.size.h / gs)
                    };
                }
                if (gm.best.id && gm.best.score >= ARMY_GLYPH_THRESHOLD) troop.unitClass = gm.best.id;
                else troop.flags.push('unitClass');

                // Numeral (tier), anchored to the tag.
                var numeralVariants = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map(function (dy) {
                    var cnv = armyCropCanvas(sourceCanvas, cx - 18 * u, numeralY + dy * u, 36 * u, 25 * u, 3);
                    return { canvas: cnv, mat: armyMatFromCanvas(cnv) };
                });
                var numeral = await armyReadNumeral(numeralVariants, templates);
                numeralVariants.forEach(function (v) { v.mat.delete(); });
                troop.tier = numeral.tier;
                troop.scores.numeral = numeral;
                if (numeral.tier == null) troop.flags.push('tier');

                // Elements (strip directly above the tag).
                var stripCanvas = armyCropCanvas(sourceCanvas, stripBox.x, stripBox.y, stripBox.w, stripBox.h, 2);
                troop.crops.strip = stripCanvas.toDataURL();
                var stripMat = armyMatFromCanvas(stripCanvas);
                var strip = armyClassifyStrip(stripMat, templates, u);
                stripMat.delete();
                troop.weaponElement = strip.weaponElement;
                troop.armorElement = strip.armorElement;
                troop.scores.elements = strip.scores;
                strip.flags.forEach(function (f) { troop.flags.push(f); });

                // Tile crop for the detection report (strip + tag +
                // count in one frame).
                var tileBox = {
                    x: Math.round(cx - 42 * u), y: Math.round(stripBox.y - 4 * u),
                    w: Math.round(84 * u), h: Math.round((countBox.y + countBox.h) - stripBox.y + 8 * u)
                };
                troop.boxes.tile = tileBox;
                troop.crops.tile = armyCropCanvas(sourceCanvas, tileBox.x, tileBox.y, tileBox.w, tileBox.h, 2).toDataURL();

                // Count. Both OCR reads are taken and armyPickCountParse
                // arbitrates: raw wins plain disagreements (the prep
                // read occasionally clips a 7 into a 1), but a suffixed
                // read beats the plain one-tenth garble of it ("2.2k"
                // misread as 220 — the decimal dropped, the k read as 0).
                var countCanvas = armyCropCanvas(sourceCanvas, countBox.x, countBox.y, countBox.w, countBox.h, 2.5);
                var countText = await armyOcr(countCanvas, '0123456789.kKmM', 7);
                var prepText = await armyOcr(countCanvas, '0123456789.kKmM', 7, true);
                var parsed = armyPickCountParse(countText, prepText);
                if (parsed) { troop.count = parsed.count; troop.countApprox = parsed.countApprox; }
                else { troop.count = 0; troop.flags.push('count'); }
                if (parsed) countSum += parsed.count; else countsKnown = false;

                army.troops.push(troop);
            }
            // Helmet total: pick the candidate that agrees with the
            // troop count sum (the counts are the reliable read; the
            // label is only a cross-check). A dropped decimal point
            // in the label inflates it exactly 10x ("13.1k" read as
            // "131k"), so a candidate at ~10x the sum is corrected,
            // not rejected. With no agreeing candidate, fall back to
            // the full-pill read.
            if (helmetCandidates.length) {
                var pickedTotal = null;
                if (countsKnown && countSum > 0) {
                    var bestDiff = Infinity;
                    helmetCandidates.forEach(function (cand) {
                        [cand, cand / 10].forEach(function (v) {
                            if (v < 100) return;
                            var d = Math.abs(countSum - v) / v;
                            if (d < bestDiff) { bestDiff = d; pickedTotal = v; }
                        });
                    });
                    if (bestDiff > 0.10) pickedTotal = null;
                }
                army.totalTroopsRead = pickedTotal != null ? Math.round(pickedTotal) : helmetCandidates[0];
            }
            if (army.totalTroopsRead && countsKnown && countSum > 0) {
                var diff = Math.abs(countSum - army.totalTroopsRead) / army.totalTroopsRead;
                if (diff > 0.10) army.warnings.push('Troop counts sum to ~' + countSum + ' but the army total reads ' + army.totalTroopsRead + ' — check the counts.');
            }
            if (!army.name) army.warnings.push('Army name could not be read — rename it on its card.');
            out.panels.push(army);
        }
    } finally {
        srcMat.delete();
        await armyOcrTerminate();
    }
    return out;
}

// ---------------------------------------------------------------------
// Import flow — immediate load, no review/accept step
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
// Shared modal import-progress popup (army / resources / noble
// equipment queues): blocks the screen while importing, spinner
// (the app's shared .spinner style — first injector of
// #spinner-styles wins, same CSS as uploadScreenshot.js and
// nurseryController.js) plus per-file status lines inside the
// popup. Nothing is written as status text on the page. When the
// queue finishes the popup shows the summary (+ failures/report)
// with an Okay button; it cannot be dismissed while processing.
function kmImportProgressEnsureStyles() {
    if (!document.getElementById('spinner-styles')) {
        var style = document.createElement('style');
        style.id = 'spinner-styles';
        style.textContent = '.loading-spinner{position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;flex-direction:column;justify-content:center;align-items:center;gap:12px;z-index:9999;}'
            + '.loading-spinner-label{color:#f3f3f3;font-size:16px;}'
            + '.spinner{width:50px;height:50px;border:5px solid #f3f3f3;border-top:5px solid #3498db;border-radius:50%;animation:spin 1s linear infinite;}'
            + '@keyframes spin{0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}';
        document.head.appendChild(style);
    }
    if (!document.getElementById('km-import-progress-styles')) {
        var ps = document.createElement('style');
        ps.id = 'km-import-progress-styles';
        ps.textContent = '#kmImportProgressOverlay{position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:10000;}'
            + '#kmImportProgressPanel{background:#16233f;color:#f3f3f3;border:2px solid #3498db;border-radius:12px;padding:18px;max-width:min(92vw,560px);max-height:85vh;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:12px;box-shadow:0 8px 32px rgba(0,0,0,0.6);}'
            + '#kmImportProgressTitle{font-size:18px;font-weight:bold;text-align:center;}'
            + '#kmImportProgressLines,#kmImportProgressDetail{white-space:pre-wrap;word-break:break-word;align-self:stretch;margin:0;font-size:14px;text-align:left;}'
            + '#kmImportProgressSummary{font-size:16px;text-align:center;}'
            + '#kmImportProgressOkay{min-width:120px;}';
        document.head.appendChild(ps);
    }
}
function kmImportProgressShow(title) {
    kmImportProgressEnsureStyles();
    kmImportProgressClose();
    var overlay = document.createElement('div');
    overlay.id = 'kmImportProgressOverlay';
    var panel = document.createElement('div');
    panel.id = 'kmImportProgressPanel';
    var titleEl = document.createElement('div');
    titleEl.id = 'kmImportProgressTitle';
    titleEl.textContent = title || 'Importing…';
    var spin = document.createElement('div');
    spin.className = 'spinner';
    spin.id = 'kmImportProgressSpinner';
    var lines = document.createElement('pre');
    lines.id = 'kmImportProgressLines';
    var summary = document.createElement('div');
    summary.id = 'kmImportProgressSummary';
    summary.style.display = 'none';
    var detail = document.createElement('pre');
    detail.id = 'kmImportProgressDetail';
    detail.style.display = 'none';
    var okay = document.createElement('button');
    okay.id = 'kmImportProgressOkay';
    okay.className = 'selectBtn';
    okay.textContent = 'Okay';
    okay.style.display = 'none';
    okay.onclick = function () { kmImportProgressClose(); };
    panel.appendChild(titleEl);
    panel.appendChild(spin);
    panel.appendChild(lines);
    panel.appendChild(summary);
    panel.appendChild(detail);
    panel.appendChild(okay);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
}
function kmImportProgressUpdate(lines) {
    var el = document.getElementById('kmImportProgressLines');
    if (el) el.textContent = (lines || []).join('\n');
}
// Queue finished: spinner down, per-file lines replaced by the
// summary (+ failures/report detail), Okay dismisses.
function kmImportProgressFinish(summary, detail) {
    var overlay = document.getElementById('kmImportProgressOverlay');
    if (!overlay) { kmImportProgressShow('Import'); overlay = document.getElementById('kmImportProgressOverlay'); }
    var spin = document.getElementById('kmImportProgressSpinner');
    if (spin) spin.style.display = 'none';
    var lines = document.getElementById('kmImportProgressLines');
    if (lines) lines.style.display = 'none';
    var sum = document.getElementById('kmImportProgressSummary');
    if (sum) { sum.textContent = summary || ''; sum.style.display = 'block'; }
    var det = document.getElementById('kmImportProgressDetail');
    if (det) {
        det.textContent = detail || '';
        det.style.display = detail ? 'block' : 'none';
    }
    var okay = document.getElementById('kmImportProgressOkay');
    if (okay) okay.style.display = 'block';
}
function kmImportProgressClose() {
    var overlay = document.getElementById('kmImportProgressOverlay');
    if (overlay) overlay.remove();
}

function armyImportToTemplateArmy(panel) {
    var troops = panel.troops.map(function (t) {
        return {
            unitClass: t.unitClass || null,
            tier: t.tier || null,
            count: t.count || 0,
            countApprox: !!t.countApprox,
            weaponElement: t.weaponElement,
            armorElement: t.armorElement
        };
    });
    while (troops.length < 7) troops.push(emptyTemplateTroop());
    return {
        name: panel.name || 'Unnamed Army',
        commander: panel.commander || null,
        power: panel.power || null,
        troops: troops.slice(0, 7),
        champions: { Level25: null, Level40: null, Level60: null, Level80: null },
        banners: { Level45: null, Level100: null }
    };
}
// The template an import lands in: the active one, or a fresh one
// named from the screenshot's list title when there is none.
function armyImportEnsureTemplate(suggested) {
    if (typeof ArmyTemplates !== 'undefined' && ActiveArmyTemplate && ArmyTemplates[ActiveArmyTemplate]) {
        return ArmyTemplates[ActiveArmyTemplate];
    }
    var base = (suggested || 'Imported Armies').trim() || 'Imported Armies';
    var name = base, n = 2;
    while (ArmyTemplates[name] != undefined) { name = base + ' ' + (n++); }
    if (Object.keys(ArmyTemplates).length >= ARMY_TEMPLATE_MAX_TEMPLATES) return null;
    var t = createArmyTemplate(name, 'import');
    if (t) t.armies = []; // a fresh import template starts empty
    return t;
}

// ---------------------------------------------------------------------
// Multi-screenshot queue: pick 2 screenshots of one detailed army
// (top + scrolled) or many for several armies. Files process in
// selection order; detailed-army parts with the same army name are
// assembled into one army (slots merged, overlap counted once,
// disagreements reported as conflicts and the first read kept —
// never guessed). Armies-list screenshots import as before. One
// bad file fails on its own line and never kills the queue.
// ---------------------------------------------------------------------
function armyDetailTroopRichness(t) {
    if (!t) return -1;
    var gear = Object.keys(t.gear || {}).filter(function (gs) { return t.gear[gs] && t.gear[gs].id; }).length;
    return gear * 2 + (t.unitClass ? 2 : 0) + (t.count ? 1 : 0);
}
function armyDetailTroopConflict(slot, a, b) {
    if (a.unitClass && b.unitClass && (a.unitClass !== b.unitClass || a.tier !== b.tier))
        return slot + ': unit read as ' + a.unitClass + ' ' + (a.tier || '?') + ' and ' + b.unitClass + ' ' + (b.tier || '?');
    if (a.count && b.count && a.count !== b.count)
        return slot + ': count read as ' + a.count + ' and ' + b.count;
    if (a.weaponElement && b.weaponElement && a.weaponElement !== b.weaponElement)
        return slot + ': weapon element read as ' + a.weaponElement + ' and ' + b.weaponElement;
    if (a.armorElement && b.armorElement && a.armorElement !== b.armorElement)
        return slot + ': armor element read as ' + a.armorElement + ' and ' + b.armorElement;
    var ga = a.gear || {}, gb = b.gear || {};
    for (var gs in ga) {
        if (ga[gs] && gb[gs] && ga[gs].id && gb[gs].id && ga[gs].id !== gb[gs].id)
            return slot + ' ' + gs + ': gear read as ' + ga[gs].id + ' and ' + gb[gs].id;
    }
    return null;
}
// Assemble the parts of one detailed army into a single record.
function armyDetailMergeParts(parts) {
    var merged = { kind: 'armyDetail', name: '', power: null, powerApprox: false,
        commanderGuess: null, commanderLevel: null, troops: {}, champions: {}, banners: {}, warnings: [] };
    var conflicts = [], overlap = 0;
    parts.forEach(function (p) {
        if (!merged.name && p.name) merged.name = p.name;
        if (!merged.commanderGuess && p.commanderGuess) merged.commanderGuess = p.commanderGuess;
        if (merged.commanderLevel == null && p.commanderLevel != null) merged.commanderLevel = p.commanderLevel;
        if (p.power != null) {
            if (merged.power == null) { merged.power = p.power; merged.powerApprox = !!p.powerApprox; }
            else if (Math.abs(p.power - merged.power) > Math.max(merged.power, p.power) * 0.02)
                conflicts.push('power read as ' + merged.power + ' and ' + p.power);
        }
        (p.warnings || []).forEach(function (w) { if (merged.warnings.indexOf(w) < 0) merged.warnings.push(w); });
        Object.keys(p.troops || {}).forEach(function (slot) {
            var t = p.troops[slot];
            if (!merged.troops[slot]) { merged.troops[slot] = t; return; }
            overlap++;
            var c = armyDetailTroopConflict(slot, merged.troops[slot], t);
            if (c) conflicts.push(c);
            else if (armyDetailTroopRichness(t) > armyDetailTroopRichness(merged.troops[slot])) merged.troops[slot] = t;
        });
        Object.keys(p.champions || {}).forEach(function (slot) {
            var c = p.champions[slot];
            if (!merged.champions[slot]) { merged.champions[slot] = c; return; }
            overlap++;
            if (merged.champions[slot].name !== c.name)
                conflicts.push(slot + ' champion read as ' + merged.champions[slot].name + ' and ' + c.name);
            else if (merged.champions[slot].level == null && c.level != null) merged.champions[slot] = c;
        });
        Object.keys(p.banners || {}).forEach(function (slot) {
            var b = p.banners[slot];
            if (!merged.banners[slot]) { merged.banners[slot] = b; return; }
            overlap++;
            if (merged.banners[slot].type !== b.type)
                conflicts.push(slot + ' banner read as ' + merged.banners[slot].type + ' and ' + b.type);
            else if (merged.banners[slot].lv == null && b.lv != null) merged.banners[slot] = b;
        });
    });
    conflicts.forEach(function (c) {
        merged.warnings.push('Parts disagree — kept the first read: ' + c + '.');
    });
    return { merged: merged, conflicts: conflicts, overlapSlots: overlap };
}

async function handleArmyImportFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    var multi = files.length > 1;
    var status = files.map(function (f, i) {
        return (i + 1) + '. ' + (f.name || 'screenshot') + ' — queued';
    });
    var detailGroups = {};   // normalised army name -> {parts:[], files:[]}
    // Gear icons identified so far in this batch: battalions tend to
    // equip the same pieces, so later searches try these first.
    var foundGear = (typeof adFoundGearSet === 'function') ? adFoundGearSet() : null;
    var detailOrder = [];
    var reportBlocks = [];
    var anyListReport = false;
    kmImportProgressShow('Importing armies…');
    kmImportProgressUpdate(status);
    try {
        for (var i = 0; i < files.length; i++) {
            var file = files[i];
            var label = (i + 1) + '. ' + (file.name || 'screenshot');
            status[i] = label + ' — processing…';
            kmImportProgressUpdate(status);
            try {
                var url = URL.createObjectURL(file);
                var img = new Image();
                await new Promise(function (resolve) {
                    img.onload = resolve;
                    img.onerror = resolve;
                    img.src = url;
                });
                if (!img.naturalWidth) {
                    URL.revokeObjectURL(url);
                    throw new Error('that image could not be loaded');
                }
                // One army's own screen ("<name>'s Army": troops with
                // gear, champions, banners) goes to the detail reader.
                var handled = false;
                if (typeof parseArmyDetailImage === 'function') {
                    var probe = document.createElement('canvas');
                    probe.width = img.naturalWidth; probe.height = img.naturalHeight;
                    probe.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
                    if (await armyDetailLooksLike(probe)) {
                        await new Promise(function (res) { armyGearData(function () { res(); }); });
                        var detail = await parseArmyDetailImage(probe, foundGear);
                        var key = String(detail.name || '').toLowerCase() || ('unnamed-' + i);
                        if (!detailGroups[key]) {
                            detailGroups[key] = { parts: [], files: [] };
                            detailOrder.push(key);
                        }
                        detailGroups[key].parts.push(detail);
                        detailGroups[key].files.push(i);
                        status[i] = label + ' — done (' + (detail.name || 'unnamed army') + ' detail'
                            + (detailGroups[key].parts.length > 1 ? ', part ' + detailGroups[key].parts.length : '') + ')';
                        handled = true;
                    }
                }
                if (!handled) {
                    var result = await parseArmyListImage(img);
                    if (!result.panels.length) {
                        throw new Error("couldn't find any complete armies — use an army's own screen or the armies list, scrolled so each army is fully visible");
                    }
                    var template = armyImportEnsureTemplate(result.suggestedName);
                    if (!template) {
                        throw new Error('you already have the maximum of ' + ARMY_TEMPLATE_MAX_TEMPLATES + ' templates — delete one before importing');
                    }
                    var room = ARMY_TEMPLATE_MAX_ARMIES - template.armies.length;
                    var added = 0, duplicates = [], overflow = 0;
                    result.panels.forEach(function (panel) {
                        if (added >= room) { overflow++; return; }
                        if (panel.name && template.armies.some(function (a) { return a.name && a.name.toLowerCase() === panel.name.toLowerCase(); })) {
                            duplicates.push(panel.name);
                        }
                        template.armies.push(armyImportToTemplateArmy(panel));
                        added++;
                    });
                    template.updatedAt = Date.now();
                    saveArmyTemplates();
                    renderArmyTemplateBar();
                    renderArmyTemplateCards();
                    ArmyImportReport = buildArmyImportReport(result, {
                        templateName: template.name, added: added, duplicates: duplicates, overflow: overflow
                    });
                    anyListReport = true;
                    reportBlocks.push(ArmyImportReport.text);
                    status[i] = label + ' — done (' + added + (added === 1 ? ' army' : ' armies') + ' from list)';
                }
                URL.revokeObjectURL(url);
            } catch (ex) {
                console.log(ex);
                var reason = (ex && ex.message ? ex.message : String(ex));
                status[i] = label + ' — FAILED: ' + reason;
            }
            kmImportProgressUpdate(status);
        }
        // Assemble + apply each detailed army once, parts merged.
        for (var g = 0; g < detailOrder.length; g++) {
            var group = detailGroups[detailOrder[g]];
            var assembled = armyDetailMergeParts(group.parts);
            var text = armyDetailImportRecord(assembled.merged);
            if (group.parts.length > 1) {
                text = 'Assembled ' + group.parts.length + ' screenshots into one army ('
                    + assembled.overlapSlots + ' overlapping slot(s) counted once'
                    + (assembled.conflicts.length ? ', ' + assembled.conflicts.length + ' conflict(s) below' : '') + ').\n' + text;
            }
            reportBlocks.push(text);
        }
        // Queue done: summary + failures/report fold into the
        // progress popup; nothing is written on the page.
        var doneCount = status.filter(function (l) { return l.indexOf(' — done') !== -1; }).length;
        var failedLines = status.filter(function (l) { return l.indexOf(' — FAILED') !== -1; });
        var detail = (failedLines.length ? failedLines.join('\n') + (reportBlocks.length ? '\n\n' : '') : '')
            + reportBlocks.join('\n\n');
        kmImportProgressFinish('Imported ' + doneCount + ' of ' + files.length + ' screenshot(s).', detail);
    } catch (ex) {
        console.log(ex);
        kmImportProgressFinish('Import failed: ' + (ex && ex.message ? ex.message : ex));
    }
}
async function handleArmyImportFile(file) {
    if (!file) return;
    return handleArmyImportFiles([file]);
}

// ---------------------------------------------------------------------
// Detection report (informational only — never gates the import)
// ---------------------------------------------------------------------
function armyReportTroopLine(troop, idx) {
    var label = (typeof armyClassLabel === 'function') ? armyClassLabel(troop.unitClass) : (troop.unitClass || 'Unknown');
    if (!troop.unitClass) label = 'Unknown';
    var tier = troop.tier ? ARMY_ROMAN[troop.tier - 1] : '?';
    var score = (troop.scores && troop.scores.glyph != null) ? Number(troop.scores.glyph).toFixed(2) : '—';
    return '  ' + (idx + 1) + '. ' + label + ' · tier ' + tier + ' · ' + (troop.count || 0) + (troop.countApprox ? '≈' : '')
        + ' · weapon ' + troop.weaponElement + ' · armor ' + troop.armorElement + ' · glyph ' + score;
}
function buildArmyImportReport(result, ctx) {
    var report = {
        templateName: ctx.templateName,
        added: ctx.added,
        duplicates: ctx.duplicates || [],
        overflow: ctx.overflow || 0,
        skippedPanels: result.skippedPanels || 0,
        sourceCanvas: result.sourceCanvas,
        armies: [],
        boxes: [],
        text: ''
    };
    var lines = [];
    lines.push('Army import — ' + ctx.added + (ctx.added === 1 ? ' army' : ' armies') + ' added to template "' + ctx.templateName + '"');
    if (report.duplicates.length) lines.push('Note: duplicate army name(s) added anyway: ' + report.duplicates.join(', '));
    if (report.overflow) lines.push('Note: ' + report.overflow + ' army(ies) did not fit (template cap ' + ARMY_TEMPLATE_MAX_ARMIES + ') and were not added.');
    if (report.skippedPanels) lines.push('Note: ' + report.skippedPanels + ' partially-visible army(ies) skipped — import another screenshot scrolled to include them.');
    result.panels.forEach(function (panel) {
        var armyRep = { name: panel.name, power: panel.power, troops: [] };
        if (panel.boxes && panel.boxes.panel) report.boxes.push({ kind: 'panel', box: panel.boxes.panel, label: panel.name || 'Army' });
        lines.push('');
        lines.push((panel.name || 'Unnamed Army') + (panel.power ? ' (power ' + panel.power + ')' : ''));
        panel.troops.forEach(function (troop, ti) {
            var low = !troop.unitClass || (troop.scores.glyph != null && troop.scores.glyph < ARMY_GLYPH_CONFIDENT);
            armyRep.troops.push({
                slot: ti + 1, unitClass: troop.unitClass, tier: troop.tier,
                count: troop.count, countApprox: troop.countApprox,
                weaponElement: troop.weaponElement, armorElement: troop.armorElement,
                glyphScore: troop.scores.glyph, glyphRunnerUp: troop.scores.glyphRunnerUp,
                lowConfidence: low, crops: troop.crops
            });
            var b = troop.boxes || {};
            if (b.tile) report.boxes.push({ kind: 'tile', box: b.tile, label: '' });
            if (b.glyphMatch) report.boxes.push({ kind: 'glyph', box: b.glyphMatch, label: (troop.unitClass ? armyClassLabel(troop.unitClass) : 'Unknown') + ' ' + Number(troop.scores.glyph || 0).toFixed(2) });
            else if (b.glyph) report.boxes.push({ kind: 'glyph', box: b.glyph, label: 'glyph zone' });
            if (b.numeral) report.boxes.push({ kind: 'numeral', box: b.numeral, label: troop.tier ? ARMY_ROMAN[troop.tier - 1] : '?' });
            if (b.count) report.boxes.push({ kind: 'count', box: b.count, label: String(troop.count || 0) + (troop.countApprox ? '≈' : '') });
            if (b.strip) report.boxes.push({ kind: 'strip', box: b.strip, label: troop.weaponElement + '/' + troop.armorElement });
            lines.push(armyReportTroopLine(troop, ti) + (low ? '  * LOW CONFIDENCE — see crops in the report *' : ''));
        });
        report.armies.push(armyRep);
    });
    report.text = lines.join('\n');
    return report;
}

function renderArmyImportReport() {
    var holder = document.getElementById('armyImportReport');
    if (!holder || !ArmyImportReport) return;
    var report = ArmyImportReport;
    var section = document.getElementById('armyImportSection');
    if (section) section.style.display = 'block';
    holder.innerHTML = '';
    holder.style.display = 'block';

    var head = document.createElement('div');
    head.className = 'armyReportHead';
    var title = document.createElement('span');
    title.innerText = 'Import complete — ' + report.added + (report.added === 1 ? ' army' : ' armies') + ' added to "' + report.templateName + '"';
    head.appendChild(title);
    var closeBtn = document.createElement('button');
    closeBtn.className = 'deleteBtn armyReportClose';
    closeBtn.innerText = 'X';
    closeBtn.title = 'Dismiss this report';
    closeBtn.onclick = function () { holder.style.display = 'none'; };
    head.appendChild(closeBtn);
    holder.appendChild(head);
    var sub = document.createElement('div');
    sub.className = 'armyReportSub';
    sub.innerText = 'Detection report (debug): what the importer found, per troop slot. Slots marked LOW CONFIDENCE show the crops it read — tell us what those units actually are and we can teach the matcher.';
    holder.appendChild(sub);
    report.duplicates.forEach(function (n) {
        var d = document.createElement('div');
        d.className = 'armyReportNote';
        d.innerText = '⚠ Duplicate army added anyway: ' + n;
        holder.appendChild(d);
    });
    if (report.overflow) {
        var o = document.createElement('div');
        o.className = 'armyReportNote';
        o.innerText = '⚠ ' + report.overflow + ' army(ies) did not fit in the template (cap ' + ARMY_TEMPLATE_MAX_ARMIES + ') and were not added.';
        holder.appendChild(o);
    }
    if (report.skippedPanels) {
        var sk = document.createElement('div');
        sk.className = 'armyReportNote';
        sk.innerText = '⚠ ' + report.skippedPanels + ' partially-visible army(ies) skipped — import another screenshot scrolled to include them.';
        holder.appendChild(sk);
    }

    // Annotated screenshot — detection squares, mirroring the noble
    // parser's debug display (boxes + name/score labels on the image).
    if (report.sourceCanvas) {
        var canvas = document.createElement('canvas');
        canvas.id = 'armyReportCanvas';
        canvas.className = 'armyReportCanvas';
        var scale = Math.min(1, 945 / report.sourceCanvas.width);
        canvas.width = Math.round(report.sourceCanvas.width * scale);
        canvas.height = Math.round(report.sourceCanvas.height * scale);
        var ctx2 = canvas.getContext('2d');
        ctx2.drawImage(report.sourceCanvas, 0, 0, canvas.width, canvas.height);
        var colors = { panel: '#ffffff', tile: '#ff00ff', glyph: '#ffe600', numeral: '#00e5ff', count: '#69f0ae', strip: '#ff9100' };
        ctx2.lineWidth = 2;
        ctx2.font = 'bold 19px sans-serif';
        report.boxes.forEach(function (entry) {
            var b = entry.box, color = colors[entry.kind] || '#ffffff';
            var x = b.x * scale, y = b.y * scale, w = b.w * scale, h = b.h * scale;
            ctx2.strokeStyle = color;
            ctx2.strokeRect(x, y, w, h);
            if (entry.label) {
                var ly = y - 5 < 14 ? y + h + 16 : y - 5;
                ctx2.fillStyle = '#000000';
                ctx2.fillText(entry.label, x + 2, ly + 1);
                ctx2.fillStyle = color;
                ctx2.fillText(entry.label, x + 1, ly);
            }
        });
        canvas.dataset.boxCount = String(report.boxes.length);
        canvas.dataset.tileBoxes = String(report.boxes.filter(function (e) { return e.kind === 'tile'; }).length);
        holder.appendChild(canvas);
    }

    // Template gallery — the art the matcher searches for, labelled,
    // so it can be eyeballed against the screenshot (mirrors the
    // noble sheet's search-icon display).
    var galleryTitle = document.createElement('div');
    galleryTitle.className = 'armyReportSub';
    galleryTitle.innerText = 'What the matcher searches for:';
    holder.appendChild(galleryTitle);
    var gallery = document.createElement('div');
    gallery.className = 'armyReportGallery';
    function galleryItem(art, label) {
        var item = document.createElement('div');
        item.className = 'armyReportTemplate';
        var img = document.createElement('img');
        img.className = 'armyReportTemplateImg';
        img.src = ARMY_IMPORT_ART[art];
        img.alt = label;
        item.appendChild(img);
        var lab = document.createElement('div');
        lab.innerText = label;
        item.appendChild(lab);
        gallery.appendChild(item);
    }
    ARMY_GLYPH_IDS.forEach(function (gid) { galleryItem(gid, armyClassLabel(gid)); });
    galleryItem('numeral-I', 'Tier I');
    galleryItem('numeral-II', 'Tier II');
    galleryItem('numeral-III', 'Tier III');
    galleryItem('numeral-IV', 'Tier IV');
    galleryItem('numeral-V', 'Tier V');
    galleryItem('numeral-VI', 'Tier VI');
    galleryItem('numeral-VII', 'Tier VII');
    galleryItem('numeralList-I', 'Tier I (list)');
    galleryItem('numeralList-II', 'Tier II (list)');
    galleryItem('numeralList-III', 'Tier III (list)');
    galleryItem('numeralList-IV', 'Tier IV (list)');
    galleryItem('numeralList-V', 'Tier V (list)');
    galleryItem('numeralList-VI', 'Tier VI (list)');
    galleryItem('elem-fire', 'Fire');
    galleryItem('elem-ice', 'Ice');
    galleryItem('elem-lightning', 'Lightning');
    galleryItem('elemshield-fire', 'Armor: Fire shield');
    galleryItem('elemshield-ice', 'Armor: Ice shield');
    galleryItem('elemshield-lightning', 'Armor: Lightning shield');
    holder.appendChild(gallery);

    // Per-slot listing; low-confidence slots carry their crops.
    report.armies.forEach(function (armyRep) {
        var h = document.createElement('div');
        h.className = 'armyReportArmyName';
        h.innerText = (armyRep.name || 'Unnamed Army') + (armyRep.power ? ' — ⚔ ' + armyRep.power : '');
        holder.appendChild(h);
        armyRep.troops.forEach(function (t) {
            var row = document.createElement('div');
            row.className = 'armyReportRow' + (t.lowConfidence ? ' armyReportLow' : '');
            var txt = document.createElement('span');
            txt.innerText = t.slot + '. ' + (t.unitClass ? armyClassLabel(t.unitClass) : 'Unknown')
                + ' · tier ' + (t.tier ? ARMY_ROMAN[t.tier - 1] : '?')
                + ' · ' + (t.count || 0) + (t.countApprox ? '≈' : '')
                + ' · weapon ' + t.weaponElement + ' · armor ' + t.armorElement
                + ' · glyph ' + (t.glyphScore != null ? Number(t.glyphScore).toFixed(2) : '—');
            row.appendChild(txt);
            if (t.lowConfidence && t.crops) {
                var crops = document.createElement('div');
                crops.className = 'armyReportCrops';
                if (t.crops.tile) {
                    var tileImg = document.createElement('img');
                    tileImg.className = 'armyReportCrop armyReportCropTile';
                    tileImg.src = t.crops.tile;
                    tileImg.title = 'Troop tile as read from the screenshot';
                    crops.appendChild(tileImg);
                }
                if (t.crops.glyph) {
                    var glyphImg = document.createElement('img');
                    glyphImg.className = 'armyReportCrop armyReportCropGlyph';
                    glyphImg.src = t.crops.glyph;
                    glyphImg.title = 'Green-banner glyph, zoomed';
                    crops.appendChild(glyphImg);
                }
                row.appendChild(crops);
            }
            holder.appendChild(row);
        });
    });

    // Plain-text summary to copy/share back.
    var ta = document.createElement('textarea');
    ta.id = 'armyReportText';
    ta.className = 'armyReportText';
    ta.readOnly = true;
    ta.rows = 10;
    ta.value = report.text;
    holder.appendChild(ta);
    var copyBtn = document.createElement('button');
    copyBtn.className = 'armyCardButton armyReportCopy';
    copyBtn.innerText = 'Copy report text';
    copyBtn.onclick = function () {
        ta.select();
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(report.text);
        else document.execCommand('copy');
    };
    holder.appendChild(copyBtn);
}

// Exposed for the army-tests harness.
window.ArmyImport = {
    parseImage: parseArmyListImage,
    handleFile: handleArmyImportFile,
    handleFiles: handleArmyImportFiles,
    mergeDetailParts: armyDetailMergeParts,
    getReport: function () { return ArmyImportReport; },
    renderReport: renderArmyImportReport
};
