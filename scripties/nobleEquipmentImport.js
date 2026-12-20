// Noble equipment screenshots (multi-select on Upload Screenshot):
// port of Screen Parrot's NobleEquipmentReader. Only the left strip
// is read — hat / weapon / armor slots, level number bottom-right,
// rarity background colour, item by masked template match against
// the noble gear icons. Background colour is part of identity:
// candidates are restricted to templates whose own background
// colour class equals the slot's, so the purple version is never
// named on a blue slot. An item is named only when confident
// (score >= 0.75 with >= 0.15 margin); otherwise item=null with
// the guess/score kept for the report, never a guessed item.
// Applying goes through screenParrotApplyEquipment (attach by
// noble name, never create, ambiguous/unknown reported).
// Noble name from an OCR name line ("Paz Parrot6 7" -> "Paz
// Parrot6"). Keep words of 3+ letters: short first names are
// real (Paz), and the old 4+ filter dropped them, leaving the
// surname alone — every such noble collapsed onto one
// same-name record in a batch. The junk after the surname
// (pencil icon reads as "7", "Vd", "4") is 1-2 chars or
// digit-only, so it still falls away. Shared by the trait
// screenshot name read (uploadScreenshot.js findText) and the
// equipment strip name vote below — both must agree or the
// equipment cannot match the noble the batch just added.
function nobleNameFromOcrLine(line) {
    // OCR sometimes merges the name into one token ("EttaParrot6"
    // on the Etta equipment fixture): split a lower->Upper camel
    // boundary when both sides are real-word length, so the read
    // matches the trait screenshot's "Etta Parrot6".
    var toks = String(line || '').split(/\s+/).filter(function (tok) { return tok; })
        .reduce(function (out, tok) {
            var m = tok.match(/^([A-Za-z]{3,}?)([A-Z][A-Za-z0-9]{2,})$/);
            if (m && /[a-z]$/.test(m[1])) out.push(m[1], m[2]);
            else out.push(tok);
            return out;
        }, []);
    return toks.filter(function (tok, i) {
        if (!/[A-Za-z]/.test(tok)) return false;
        if (tok.length >= 3) return true;
        // A 2-letter FIRST word followed by a longer word is a real
        // short first name (Jo, Al, Ed); pencil junk is trailing,
        // never leading, so position keeps it out.
        return i === 0 && tok.length === 2 && toks.length > 1 && toks[1].length >= 3;
    }).join(' ');
}
// Pick the winning name from OCR vote candidates. A surname-only
// candidate ("Parrot6") is the same read with the first name
// dropped, not a rival name: its votes merge into the fuller
// candidate it is a suffix of, and ties prefer more words. Without
// this, one variant dropping "Paz" could outvote or tie-break
// ahead of the full "Paz Parrot6" and the equipment would attach
// to nobody (or the wrong same-surname noble).
function nobleNameVote(tally) {
    var cands = Object.keys(tally || {});
    var merged = {};
    cands.forEach(function (cand) {
        var fuller = cands.filter(function (other) {
            return other !== cand && other.length > cand.length &&
                other.slice(other.length - cand.length - 1) === ' ' + cand;
        }).sort(function (a, b) { return tally[b] - tally[a]; })[0];
        var key = fuller || cand;
        merged[key] = (merged[key] || 0) + tally[cand];
    });
    var name = '';
    Object.keys(merged).forEach(function (cand) {
        if (!name || merged[cand] > merged[name] ||
            (merged[cand] === merged[name] && cand.split(' ').length > name.split(' ').length)) name = cand;
    });
    return name;
}
// Noble level from the badge left of the rarity banner, same row
// (Matthew, 2026-12-20): "110" under the shield on the Paz
// fixture, x ~0.03-0.16, y ~0.155-0.21 of the screenshot. Digit
// reads vote like the equipment slot levels; a failed read
// returns null and callers leave the noble's level untouched.
async function nobleLevelFromScreenshot(canvas) {
    if (typeof armyOcr !== 'function' || typeof armyCropCanvas !== 'function') return null;
    var W = canvas.width, H = canvas.height;
    if (!W || !H) return null;
    var tally = {};
    // Tight on the badge digits (measured on Paz: wider crops
    // catch the shield art above and read junk); unprepared reads
    // are the ones that land.
    // PSM 11 variants included: on the Etta fixture the badge
    // reads "10" twice under the old variants and "110" under
    // PSM 11 — early-breaking on the first agreement locked in
    // the truncated read, so every variant votes and ties prefer
    // the longer digit string.
    var variants = [[2, 8, false], [3, 8, false], [2, 13, true], [3, 7, true], [2, 11, false], [3, 11, false]];
    for (var vi = 0; vi < variants.length; vi++) {
        var t = await armyOcr(armyCropCanvas(canvas, W * 0.045, H * 0.175, W * 0.10, H * 0.035, variants[vi][0]),
            '0123456789', variants[vi][1], variants[vi][2]);
        var digits = String(t || '').replace(/\D/g, '').slice(0, 3);
        if (digits) tally[digits] = (tally[digits] || 0) + 1;
    }
    var level = null;
    Object.keys(tally).forEach(function (d) {
        if (level == null || tally[d] > tally[String(level)] ||
            (tally[d] === tally[String(level)] && d.length > String(level).length)) level = parseInt(d, 10);
    });
    return level != null && level >= 1 && level <= 999 ? level : null;
}
var NobleEquipmentSlots = ['hat', 'weapon', 'armor'];
var NobleEquipmentSlotKeys = { hat: 'head', weapon: 'hand', armor: 'body' };
var _nobleEquipTemplates = null; // {head:[{icon,vec,colour}], hand:[], body:[]}

function nobleEquipPixelColour(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx === mn || mx < 70) return 'grey';
    if ((mx - mn) / mx < 0.28) return 'grey';
    var hue;
    if (mx === r) hue = 60 * (((g - b) / (mx - mn)) % 6);
    else if (mx === g) hue = 60 * ((b - r) / (mx - mn) + 2);
    else hue = 60 * ((r - g) / (mx - mn) + 4);
    if (hue < 0) hue += 360;
    if (hue >= 15 && hue <= 60) return 'orange';
    if (hue >= 80 && hue <= 170) return 'green';
    if (hue >= 175 && hue <= 240) return 'blue';
    if (hue >= 240 && hue <= 330) return 'purple';
    return 'grey';
}
// Rarity background colour from a slot crop's edge pixels (canvas).
function nobleEquipSlotColour(canvas) {
    var w = canvas.width, h = canvas.height;
    var data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    var votes = {};
    function vote(x, y) {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        var i = (y * w + x) * 4;
        var c = nobleEquipPixelColour(data[i], data[i + 1], data[i + 2]);
        votes[c] = (votes[c] || 0) + 1;
    }
    var stepX = Math.max(1, Math.floor(w / 12)), stepY = Math.max(1, Math.floor(h / 12));
    for (var x = Math.floor(w * 0.08); x <= w * 0.92; x += stepX) {
        vote(x, Math.floor(h * 0.06));
        vote(x, Math.floor(h * 0.16));
    }
    for (var y = Math.floor(h * 0.1); y <= h * 0.9; y += stepY) vote(Math.floor(w * 0.06), y);
    var best = 'grey', bestN = -1;
    Object.keys(votes).forEach(function (c) { if (votes[c] > bestN) { bestN = votes[c]; best = c; } });
    return best;
}
// Area-averaged RGB downscale to n x n (floats), as the parrot does.
function nobleEquipDownscale(canvas, n) {
    var small = document.createElement('canvas');
    small.width = n; small.height = n;
    var ctx = small.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, n, n);
    var data = ctx.getImageData(0, 0, n, n).data;
    var rgb = new Float32Array(n * n * 3);
    var alpha = new Float32Array(n * n);
    for (var i = 0; i < n * n; i++) {
        rgb[i * 3] = data[i * 4];
        rgb[i * 3 + 1] = data[i * 4 + 1];
        rgb[i * 3 + 2] = data[i * 4 + 2];
        alpha[i] = data[i * 4 + 3];
    }
    return { rgb: rgb, alpha: alpha };
}
// Pearson correlation over the template's non-background pixels,
// excluding the slot's level-number triangle (bottom-right).
// Single pass over sums — the alignment search below runs this
// thousands of times per slot.
function nobleEquipMaskedCorr(slot, template) {
    var n = 48, count = 0;
    var sumS = 0, sumT = 0, sumSS = 0, sumTT = 0, sumST = 0;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        if (y >= n * 3 / 4 && x >= n * 7 / 10) continue;
        var i = y * n + x;
        if (template.alpha[i] < 128) continue;
        count++;
        for (var k = 0; k < 3; k++) {
            var s = slot.rgb[i * 3 + k], t = template.rgb[i * 3 + k];
            sumS += s; sumT += t; sumSS += s * s; sumTT += t * t; sumST += s * t;
        }
    }
    if (count < 80) return 0;
    var m = count * 3;
    var num = sumST - sumS * sumT / m;
    var den = Math.sqrt((sumSS - sumS * sumS / m) * (sumTT - sumT * sumT / m));
    return den > 1e-6 ? num / den : 0;
}
// One alignment variant of a template icon in the 48x48 grid:
// aspect-preserving fit (the ItemIcons are NOT square — the
// Justicar helm is 52x96; stretching it to 48x48 was why the
// correct template scored 0.18 on Etta's helmet), scaled and
// offset. The slot icon is inset inside its frame at a size and
// position that varies by item, so the match searches a small
// scale/offset grid and keeps the best alignment, the same way
// the army parser sweeps offsets. Grid measured on the Etta
// (all-Justicar) and Levi fixtures: correct items 0.80-0.89,
// second place <= 0.60, seasonal hat stays ~0.40 unidentified.
var _nobleEquipVariantCanvas = null;
function nobleEquipTemplateVariant(source, scale, dx, dy) {
    var n = 48;
    if (!_nobleEquipVariantCanvas) {
        _nobleEquipVariantCanvas = document.createElement('canvas');
        _nobleEquipVariantCanvas.width = n; _nobleEquipVariantCanvas.height = n;
    }
    var ctx = _nobleEquipVariantCanvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, n, n);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    var s = Math.min(n / source.width, n / source.height) * scale;
    var nw = Math.max(1, Math.round(source.width * s));
    var nh = Math.max(1, Math.round(source.height * s));
    ctx.drawImage(source, Math.floor((n - nw) / 2) + dx, Math.floor((n - nh) / 2) + dy, nw, nh);
    var data = ctx.getImageData(0, 0, n, n).data;
    var rgb = new Float32Array(n * n * 3);
    var alpha = new Float32Array(n * n);
    for (var i = 0; i < n * n; i++) {
        rgb[i * 3] = data[i * 4];
        rgb[i * 3 + 1] = data[i * 4 + 1];
        rgb[i * 3 + 2] = data[i * 4 + 2];
        alpha[i] = data[i * 4 + 3];
    }
    return { rgb: rgb, alpha: alpha };
}
var NobleEquipAlignScales = [0.85, 0.95, 1.05, 1.15];
var NobleEquipAlignDx = [-2, 0, 2];
var NobleEquipAlignDy = [-1, 1];
function nobleEquipLoadTemplates() {
    if (_nobleEquipTemplates) return Promise.resolve(_nobleEquipTemplates);
    return new Promise(function (resolve) {
        nobleGearData(function () {
            var bySlot = { head: {}, hand: {}, body: {} };
            (typeof NobleGearItems !== 'undefined' ? NobleGearItems : []).forEach(function (it) {
                if (it.icon && bySlot[it.slot]) {
                    if (!bySlot[it.slot][it.icon]) bySlot[it.slot][it.icon] = [];
                    if (bySlot[it.slot][it.icon].indexOf(it.tier) < 0) bySlot[it.slot][it.icon].push(it.tier);
                }
            });
            var jobs = [];
            var out = { head: [], hand: [], body: [] };
            Object.keys(bySlot).forEach(function (slot) {
                Object.keys(bySlot[slot]).forEach(function (icon) {
                    jobs.push(new Promise(function (res) {
                        var img = new Image();
                        img.onload = function () {
                            var c = document.createElement('canvas');
                            c.width = img.naturalWidth; c.height = img.naturalHeight;
                            c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
                            out[slot].push({ icon: icon, canvas: c, tiers: bySlot[slot][icon] });
                            res();
                        };
                        img.onerror = function () { res(); };
                        img.src = 'assets/ItemIcons/' + icon + '.webp';
                    }));
                });
            });
            Promise.all(jobs).then(function () { _nobleEquipTemplates = out; resolve(out); });
        });
    });
}
function nobleEquipMatch(crop, slotKey, colour, templates) {
    // Slot icon inset varies; try a few inner crops of the slot
    // (frame border excluded) against every template alignment.
    var slotVecs = [0.02, 0.05, 0.08].map(function (f) {
        var m = Math.floor(crop.width * f);
        var inner = document.createElement('canvas');
        inner.width = crop.width - m * 2; inner.height = crop.height - m * 2;
        inner.getContext('2d', { willReadFrequently: true })
            .drawImage(crop, m, m, inner.width, inner.height, 0, 0, inner.width, inner.height);
        return nobleEquipDownscale(inner, 48);
    });
    function templateScore(t) {
        var best = -2;
        NobleEquipAlignScales.forEach(function (scale) {
            NobleEquipAlignDx.forEach(function (dx) {
                NobleEquipAlignDy.forEach(function (dy) {
                    var vec = nobleEquipTemplateVariant(t.canvas, scale, dx, dy);
                    slotVecs.forEach(function (slotVec) {
                        var score = nobleEquipMaskedCorr(slotVec, vec);
                        if (score > best) best = score;
                    });
                });
            });
        });
        return best;
    }
    function bestOf(pool) {
        var best = -2, second = -2, bestIcon = null;
        pool.forEach(function (t) {
            var score = templateScore(t);
            if (score > best) { second = best; best = score; bestIcon = t.icon; }
            else if (score > second) second = score;
        });
        return bestIcon ? { score: best, icon: bestIcon, second: second === -2 ? 0 : second, colourMatch: true } : null;
    }
    var pool = templates[slotKey] || [];
    // KM icons are transparent; the tier version is the colour:
    // grey/green/blue/purple/orange = tier 1/2/3/4/5-6.
    var tiers = { grey: [1], green: [2], blue: [3], purple: [4], orange: [5, 6] }[colour] || [];
    var sameColour = pool.filter(function (t) {
        return t.tiers.some(function (tier) { return tiers.indexOf(tier) >= 0; });
    });
    if (sameColour.length) return bestOf(sameColour);
    var m = bestOf(pool);
    if (m) m.colourMatch = false;
    return m;
}
// Slot boxes as fractions of the screenshot (Levi fixture 945x2048:
// x 24..172, y 522..672 / 692..842 / 862..1012).
function nobleEquipSlotBox(w, h, index) {
    var tops = [0.255, 0.338, 0.421];
    var y0 = Math.floor(h * tops[index]);
    return [Math.floor(w * 0.025), y0, Math.floor(w * 0.182), Math.min(y0 + Math.floor(h * 0.073), h)];
}
async function parseNobleEquipmentImage(img) {
    var canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    var W = canvas.width, H = canvas.height;
    var name = '';
    if (typeof armyOcr === 'function' && typeof armyCropCanvas === 'function') {
        // A few reads vote, as the count reads do.
        var tally = {};
        var variants = [[2, 7, false], [1, 7, false], [2, 6, true], [3, 7, true], [2, 11, false], [3, 11, true]];
        for (var vi = 0; vi < variants.length; vi++) {
            // Same character whitelist as the trait screenshot name
            // read (uploadScreenshot.js findText): without it the
            // crop OCR reads "Parrot6" as "Parroté" and the
            // equipment name never string-matches the noble the
            // trait screenshot just created.
            var t = await armyOcr(armyCropCanvas(canvas, W * 0.18, H * 0.09, W * 0.6, H * 0.045, variants[vi][0]),
                'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ,', variants[vi][1], variants[vi][2]);
            var cand = nobleNameFromOcrLine(String(t || '').split('\n')[0].split(',')[0]);
            if (cand) tally[cand] = (tally[cand] || 0) + 1;
        }
        name = nobleNameVote(tally);
    }
    var templates = await nobleEquipLoadTemplates();
    var slots = [];
    for (var i = 0; i < NobleEquipmentSlots.length; i++) {
        var slotName = NobleEquipmentSlots[i];
        var box = nobleEquipSlotBox(W, H, i);
        var crop = document.createElement('canvas');
        crop.width = box[2] - box[0]; crop.height = box[3] - box[1];
        crop.getContext('2d', { willReadFrequently: true }).drawImage(canvas, box[0], box[1], crop.width, crop.height, 0, 0, crop.width, crop.height);
        var colour = nobleEquipSlotColour(crop);
        var level = null;
        if (typeof armyOcr === 'function' && typeof armyCropCanvas === 'function') {
            var tally = {};
            // PSM 11 variants read the two-digit level the old set
            // missed entirely (Etta weapon "16": old variants all
            // empty, armor truncated to "1" and outvoted "16").
            // No early break; ties prefer more digits.
            var variants = [[3, 8, true], [2, 8, false], [3, 7, true], [2, 13, true], [2, 11, false], [3, 11, true]];
            for (var lvi = 0; lvi < variants.length; lvi++) {
                var lt = await armyOcr(armyCropCanvas(canvas,
                    box[0] + crop.width * 0.52, box[1] + crop.height * 0.68,
                    crop.width * 0.48, crop.height * 0.32, variants[lvi][0]),
                    '0123456789', variants[lvi][1], variants[lvi][2]);
                var digits = String(lt || '').replace(/\D/g, '').slice(0, 3);
                if (digits) tally[digits] = (tally[digits] || 0) + 1;
            }
            Object.keys(tally).forEach(function (d) {
                if (level == null || tally[d] > tally[String(level)] ||
                    (tally[d] === tally[String(level)] && d.length > String(level).length)) level = parseInt(d, 10);
            });
        }
        var match = nobleEquipMatch(crop, NobleEquipmentSlotKeys[slotName], colour, templates);
        var confident = match && match.colourMatch && match.score >= 0.75 && match.score - match.second >= 0.15;
        slots.push({
            slot: slotName,
            item: confident ? match.icon : null,
            guess: match ? match.icon : null,
            score: match ? Math.round(match.score * 1000) / 1000 : 0,
            secondScore: match ? Math.round(match.second * 1000) / 1000 : 0,
            level: level, colour: colour,
            colourMatch: match ? match.colourMatch : false
        });
    }
    var level = await nobleLevelFromScreenshot(canvas);
    return { name: name, level: level, equipment: { read: 'strip', slots: slots } };
}

// Attach by name: exact first; OCR is imperfect, so a unique close
// match against existing noble names (normalised containment or
// edit distance <= 2) also attaches, and the report shows both the
// read name and the noble it landed on. Ambiguous stays ambiguous.
function nobleEquipFindNoble(name) {
    var exact = typeof screenParrotFindNobleByName === 'function' ? screenParrotFindNobleByName(name) : [];
    if (exact.length) return exact;
    function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
    function dist(a, b) {
        var row = [];
        for (var j = 0; j <= b.length; j++) row[j] = j;
        for (var i = 1; i <= a.length; i++) {
            var prev = row[0]; row[0] = i;
            for (var k = 1; k <= b.length; k++) {
                var cur = row[k];
                row[k] = Math.min(row[k] + 1, row[k - 1] + 1, prev + (a[i - 1] === b[k - 1] ? 0 : 1));
                prev = cur;
            }
        }
        return row[b.length];
    }
    var want = norm(name);
    if (want.length < 4) return [];
    var best = null, bestD = 99, ties = 0;
    Object.keys(typeof Nobles !== 'undefined' ? Nobles : {}).forEach(function (k) {
        var n = Nobles[k];
        if (!n) return;
        var have = norm(n.Name || k);
        var d = (have.indexOf(want) >= 0 || want.indexOf(have) >= 0) ? 0 : dist(want, have);
        if (d < bestD) { bestD = d; best = n; ties = 1; }
        else if (d === bestD && best !== n) ties++;
    });
    return best && bestD <= 2 && ties === 1 ? [best] : [];
}

// Which noble screen is this? The bottom tab row: the lit tab is
// bright cyan (green channel ~150-160 on fixtures) against ~86-92
// for the unlit tabs. Traits lit = trait screenshot; Details or
// Talents lit = equipment screenshot (the strip shows on both,
// Screen Parrot v1.14 routing). No tab clearly lit = unknown.
function nobleScreenshotKind(img) {
    var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    if (!W || !H) return 'unknown';
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    var data;
    try { data = ctx.getImageData(0, 0, W, H).data; } catch (ex) { return 'unknown'; }
    function tabGreen(x0, x1) {
        var sum = 0, n = 0;
        for (var i = 0; i <= 20; i++) for (var j = 0; j <= 6; j++) {
            var x = Math.min(W - 1, Math.floor(W * (x0 + (x1 - x0) * i / 20)));
            var y = Math.min(H - 1, Math.floor(H * (0.905 + 0.025 * j / 6)));
            sum += data[(y * W + x) * 4 + 1]; n++;
        }
        return sum / n;
    }
    var greens = [tabGreen(0.04, 0.32), tabGreen(0.37, 0.63), tabGreen(0.68, 0.96)];
    var lit = -1;
    greens.forEach(function (g, i) {
        var others = greens.filter(function (_, k) { return k !== i; });
        if (g - Math.max(others[0], others[1]) >= 25) lit = i;
    });
    if (lit === 2) return 'traits';
    if (lit === 0 || lit === 1) return 'equipment';
    return 'unknown';
}

// Add/update a noble from a reviewed trait parse. Same-name noble
// updates in place, keeping its Equipped (equipment from this batch
// attaches after, on top). result carries the review-edited fields:
// name, gender (null = Unknown), level (null = not read / left
// blank), role, tier. Returns 'added' or 'updated'.
function nobleBatchAddNoble(result) {
    var name = String(result.name || '').trim();
    function copies(list) {
        var out = {};
        (list || []).forEach(function (traitName) {
            if (!TraitList[traitName]) return;
            var copy = TraitList[traitName].copy(function (x) { previewTraitBox(x); }, function (x) { hideNoblePreviewCard(x); });
            out[copy.ID] = copy;
        });
        return out;
    }
    var existing = Nobles[name];
    var gender = result.gender != null ? result.gender
        : (existing && existing.Gender != null ? existing.Gender : null);
    // An update keeps the noble's identity and planner state: a
    // fresh UUID made sync treat the cloud copy as a different
    // noble and install it back over this one (without the
    // equipment just attached), and Level/TalentRank reset to
    // 0/1. Only traits/tier/role come from the screenshot.
    Nobles[name] = new Noble(name, result.tier || (existing && existing.Tier) || 'Normal',
        copies(result.inhereted), copies(result.innate),
        result.role || (existing && existing.Role) || 'Captain',
        // Level from the review field (prefilled from the badge
        // read); blank keeps the existing level, and a brand-new
        // noble with no level read starts at 1, never 0.
        result.level != null ? result.level : (existing ? existing.Level : 1), null,
        existing ? existing.UUID : null,
        existing ? existing.OnlineTags : null, null, gender);
    if (existing) {
        if (existing.Equipped) Nobles[name].Equipped = existing.Equipped;
        if (existing.Gear) Nobles[name].Gear = existing.Gear;
        if (existing.TalentRank != null) Nobles[name].TalentRank = existing.TalentRank;
        if (existing.TalentRanks) Nobles[name].TalentRanks = existing.TalentRanks;
        if (existing.TalentsUpraded) Nobles[name].TalentsUpraded = existing.TalentsUpraded;
    }
    if (Nobles[name].OnlineTags && Nobles[name].OnlineTags.Online) delistNoble(Nobles[name], true);
    return existing ? 'updated' : 'added';
}

function nobleReviewEsc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function nobleReviewTraitLabel(traitName) {
    return String(traitName).replace(/(Mythical|Legendary|Exceptional|Impressive|Normal)$/, ' $1');
}
// Really small trait icons for the review card (Matthew,
// 2026-12-20): same framed icon + rarity border as the noble
// card elsewhere (img.traitIcon.TraitTierN, 30px in
// .smallNobleCard), name+rarity on the tooltip. A trait id with
// no TraitList entry shows as a text chip — never dropped.
function nobleReviewTraitIconsHtml(traitIds) {
    return (traitIds || []).map(function (id) {
        var t = (typeof TraitList !== 'undefined') ? TraitList[id] : null;
        if (!t) return '<span class="nobleReviewTraitChip" title="' + nobleReviewEsc(id) + '">'
            + nobleReviewEsc(nobleReviewTraitLabel(id)) + '</span>';
        return '<span class="traitIconHolder" title="' + nobleReviewEsc(nobleReviewTraitLabel(id)) + '">'
            + '<img class="traitIcon TraitTier' + t.Tier + '" src="' + nobleReviewEsc(t.ImageUrl)
            + '" alt="' + nobleReviewEsc(nobleReviewTraitLabel(id)) + '"></span>';
    }).join('');
}
// One equipment read as slot tiles inside the noble's review
// block: item art on its rarity-colour background, level badge,
// slot + item name under it. Unidentified slots keep their
// colour/level and say so — no guessed item.
var NobleReviewEquipColours = {
    purple: '#7d3c98', blue: '#2471a3', green: '#1e8449',
    orange: '#b9770e', grey: '#5d6d7e'
};
function nobleReviewEquipItemName(icon) {
    if (typeof NobleGearItems !== 'undefined' && icon) {
        var it = NobleGearItems.filter(function (x) { return x.icon === icon; })[0];
        if (it) return it.name;
    }
    return icon || '';
}
function nobleReviewEquipHtml(read) {
    var slots = read.parsed.equipment.slots.map(function (s) {
        var bg = NobleReviewEquipColours[s.colour] || NobleReviewEquipColours.grey;
        var art = s.item
            ? '<img class="nobleReviewEquipArt" src="assets/ItemIcons/' + nobleReviewEsc(s.item)
                + '.webp" alt="" onerror="this.style.display=\'none\'">'
            : '<span class="nobleReviewEquipUnknown">?</span>';
        return '<div class="nobleReviewEquipSlot">'
            + '<div class="nobleReviewEquipTile" style="background:' + bg + ';">' + art
            + (s.level ? '<span class="nobleReviewEquipLv">' + s.level + '</span>' : '')
            + '</div>'
            + '<div class="nobleReviewEquipName">' + nobleReviewEsc(s.slot) + ' — '
            + (s.item
                ? '<span data-equip-icon="' + nobleReviewEsc(s.item) + '">'
                    + nobleReviewEsc(nobleReviewEquipItemName(s.item)) + '</span>'
                : 'unidentified ' + nobleReviewEsc(s.colour || ''))
            + (s.level ? ' Lv ' + s.level : '') + '</div></div>';
    }).join('');
    return '<div class="nobleReviewEquip"><div class="nobleReviewEquipHead">Equipment to attach on Confirm'
        + ' <span class="nobleReviewEquipFile">(' + nobleReviewEsc(read.label) + ')</span></div>'
        + '<div class="nobleReviewEquipSlots">' + slots + '</div></div>';
}

// A screenshot badge level read must never LOWER a stored level:
// the known OCR failure is truncation ("110" read as "10"), and
// equipment attaching after a trait parse clobbered the level the
// trait screenshot had just set (Matthew, 2026-12-20). A read
// fills an unset/default level or raises it; a lower read is
// reported as kept-existing, never applied. The review field is
// the exception — it is user-edited, so it always wins.
function screenshotLevelApplies(readLevel, existingLevel) {
    if (readLevel == null) return false;
    if (existingLevel == null || existingLevel <= 1) return true;
    return readLevel >= existingLevel;
}

// Review prompt (Matthew, 2026-12-20): after parsing, every parsed
// noble is listed as a noble card with the really small trait
// icons (not traits written out in text) and its equipment to
// attach inside the same block, with editable name / gender /
// level / role / rarity under it; equipment that matches no
// parsed noble and failures are named below with the reason.
// Confirm at the bottom adds them all (then equipment attaches);
// Cancel adds nothing. Resolves with the apply summary, or
// {cancelled: true}.
// Critical overlay styles are injected here, not left to
// imageDetection.css: on Matthew's phone the review never showed
// as a popup (only the progress OK popup did) — with a stale or
// pinned stylesheet tag the overlay is a static block at the
// bottom of the page. Same pattern as kmImportProgressEnsureStyles.
function nobleReviewEnsureStyles() {
    if (document.getElementById('nobleReviewStyles')) return;
    var style = document.createElement('style');
    style.id = 'nobleReviewStyles';
    style.textContent =
        '#nobleScreenshotReviewOverlay{position:fixed;top:0;left:0;width:100%;height:100%;'
        + 'background:rgba(0,0,0,0.55);display:flex;justify-content:center;align-items:center;z-index:10001;}'
        + '#nobleScreenshotReviewPanel{background:#16233f;color:#f3f3f3;border:2px solid #3498db;'
        + 'border-radius:12px;padding:16px;width:min(94vw,560px);max-height:88vh;display:flex;'
        + 'flex-direction:column;gap:10px;box-shadow:0 8px 32px rgba(0,0,0,0.6);}'
        + '#nobleScreenshotReviewTitle{font-size:19px;font-weight:bold;text-align:center;}'
        + '#nobleScreenshotReviewBody{overflow-y:auto;}'
        + '#nobleScreenshotReviewButtons{display:flex;gap:10px;justify-content:center;}'
        // Noble card preview + equipment tiles (Matthew,
        // 2026-12-20): injected here like the overlay itself, so
        // a stale stylesheet cannot leave the card unstyled.
        // Trait icons are the really small 30px ones with the
        // rarity border (frame colour = rarity).
        + '.nobleReviewPreview{border:1px solid #3498db;border-radius:8px;padding:6px 8px;margin:4px 0;background:rgba(255,255,255,0.04);}'
        + '.nobleReviewPreviewTitle{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;}'
        + '.nobleReviewPreviewName{font-weight:bold;font-size:16px;}'
        + '.nobleReviewPreviewDesc{opacity:0.85;font-size:13px;}'
        + '.nobleReviewPreviewTier{margin-left:auto;font-weight:bold;}'
        + '.nobleReviewPreviewCats{display:flex;font-size:12px;opacity:0.85;margin-top:2px;}'
        + '.nobleReviewPreviewCats>div{width:50%;box-sizing:border-box;}'
        + '.nobleReviewPreviewTraits{display:flex;}'
        + '.nobleReviewPreviewTraits>div{width:50%;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start;}'
        + '.nobleReviewPreviewTraits>div+div{border-left:1px dashed rgba(255,255,255,0.25);padding-left:6px;}'
        + '#nobleScreenshotReviewOverlay .traitIcon{width:30px;height:30px;border-radius:15px;border:2px solid #888;}'
        + '#nobleScreenshotReviewOverlay .traitIcon.TraitTier0{border-color:#9e9e9e;}'
        + '#nobleScreenshotReviewOverlay .traitIcon.TraitTier1{border-color:#2ecc71;}'
        + '#nobleScreenshotReviewOverlay .traitIcon.TraitTier2{border-color:#1abc9c;}'
        + '#nobleScreenshotReviewOverlay .traitIcon.TraitTier3{border-color:#9b59b6;}'
        + '#nobleScreenshotReviewOverlay .traitIcon.TraitTier4{border-color:#f1c40f;}'
        + '#nobleScreenshotReviewOverlay .traitIconHolder{border:none;display:inline-block;line-height:0;}'
        + '.nobleReviewTraitChip{font-size:11px;border:1px solid #888;border-radius:8px;padding:2px 6px;line-height:1.4;}'
        + '.nobleReviewEquip{margin-top:6px;border-top:1px dashed rgba(255,255,255,0.35);padding-top:6px;}'
        + '.nobleReviewEquipHead{font-weight:bold;font-size:13px;}'
        + '.nobleReviewEquipFile{font-weight:normal;opacity:0.75;}'
        + '.nobleReviewEquipSlots{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;}'
        + '.nobleReviewEquipSlot{text-align:center;max-width:110px;}'
        + '.nobleReviewEquipTile{position:relative;width:52px;height:52px;border-radius:8px;margin:0 auto;display:flex;align-items:center;justify-content:center;overflow:hidden;}'
        + '.nobleReviewEquipArt{width:100%;height:100%;object-fit:contain;}'
        + '.nobleReviewEquipUnknown{font-size:26px;font-weight:bold;color:#fff;}'
        + '.nobleReviewEquipLv{position:absolute;right:0;bottom:0;background:rgba(0,0,0,0.65);color:#fff;font-size:11px;font-weight:bold;padding:0 4px;border-top-left-radius:6px;}'
        + '.nobleReviewEquipName{font-size:11px;margin-top:2px;line-height:1.25;}';
    document.head.appendChild(style);
}
function showNobleScreenshotReview(review) {
    nobleReviewEnsureStyles();
    return new Promise(function (resolve) {
        var old = document.getElementById('nobleScreenshotReviewOverlay');
        if (old) old.remove();
        var overlay = document.createElement('div');
        overlay.id = 'nobleScreenshotReviewOverlay';
        var roles = (typeof Roles !== 'undefined') ? Object.values(Roles)
            : ['Captain', 'Knight', 'Merchant', 'Subjugator', 'Explorer', 'Collier'];
        var tiers = (typeof TierQuality !== 'undefined') ? Object.values(TierQuality)
            : ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'];
        function options(values, selected) {
            return values.map(function (v) {
                return '<option value="' + nobleReviewEsc(v) + '"'
                    + (v === selected ? ' selected' : '') + '>' + nobleReviewEsc(v) + '</option>';
            }).join('');
        }
        // Equipment belongs in the same block as the noble it
        // will attach to (Matthew, 2026-12-20): a read whose name
        // matches exactly one parsed noble's read name goes in
        // that noble's card (apply attaches it under the edited
        // name). Anything else — attaches to a roster noble, or
        // unmatched — stays in its own section below with the
        // reason, mirroring applyNobleScreenshotReview.
        var equipByNoble = review.nobles.map(function () { return []; });
        var looseEquip = [];
        review.equipment.forEach(function (read) {
            var name = String(read.parsed.name || '').trim().toLowerCase();
            var matches = [];
            if (name) review.nobles.forEach(function (entry, i) {
                if (String(entry.result.name || '').trim().toLowerCase() === name) matches.push(i);
            });
            if (matches.length === 1) equipByNoble[matches[0]].push(read);
            else looseEquip.push({ read: read, batchMatches: matches.length });
        });
        var cards = review.nobles.map(function (entry, i) {
            var r = entry.result;
            var existing = Nobles[String(r.name || '').trim()];
            var gender = existing && existing.Gender ? existing.Gender : 'Unknown';
            var role = r.role || (existing && existing.Role) || 'Captain';
            var tier = r.tier || (existing && existing.Tier) || 'Normal';
            // The noble card: title row, ♕Inherited / Innate
            // columns of really small trait icons — no traits
            // written out in text.
            var preview = '<div class="nobleReviewPreview smallNobleCard">'
                + '<div class="nobleReviewPreviewTitle">'
                + '<span class="nobleReviewPreviewName">' + nobleReviewEsc(r.name) + '</span>'
                + '<span class="nobleReviewPreviewDesc">'
                + (r.level != null ? 'Level ' + r.level + ' - ' : '') + nobleReviewEsc(role) + '</span>'
                + '<span class="nobleReviewPreviewTier">' + nobleReviewEsc(tier) + '</span></div>'
                + '<div class="nobleReviewPreviewCats"><div>♕Inherited ('
                + (r.inhereted || []).length + ')</div><div>Innate ('
                + (r.innate || []).length + ')</div></div>'
                + '<div class="nobleReviewPreviewTraits"><div>'
                + nobleReviewTraitIconsHtml(r.inhereted) + '</div><div>'
                + nobleReviewTraitIconsHtml(r.innate) + '</div></div>'
                + equipByNoble[i].map(nobleReviewEquipHtml).join('')
                + '</div>';
            return '<div class="nobleReviewCard" data-review-index="' + i + '">'
                + '<div class="nobleReviewFile">' + nobleReviewEsc(entry.label) + '</div>'
                + preview
                + '<label class="nobleReviewField nobleReviewNameField">Name'
                + '<input type="text" class="nobleReviewName" value="' + nobleReviewEsc(r.name) + '"></label>'
                + '<div class="nobleReviewRow">'
                + '<label class="nobleReviewField">Gender<select class="nobleReviewGender">'
                + options(['Unknown', 'Male', 'Female'], gender) + '</select></label>'
                + '<label class="nobleReviewField">Level<input type="number" class="nobleReviewLevel"'
                + ' min="1" max="999" inputmode="numeric" placeholder="not read" value="'
                + (r.level != null ? r.level : '') + '"></label>'
                + '<label class="nobleReviewField">Role<select class="nobleReviewRole">'
                + options(roles, role) + '</select></label>'
                + '<label class="nobleReviewField">Rarity<select class="nobleReviewTier">'
                + options(tiers, tier) + '</select></label>'
                + '</div>'
                + '<div class="nobleReviewExisting">' + (existing
                    ? 'Will update the existing noble of this name.'
                    : 'New noble.') + '</div>'
                + '</div>';
        }).join('');
        var equipHtml = looseEquip.length
            ? '<div class="nobleReviewSection"><h4>Equipment to attach on Confirm</h4>'
            + looseEquip.map(function (item) {
                var read = item.read;
                var slots = read.parsed.equipment.slots.map(function (s) {
                    return nobleReviewEsc(s.slot + ' ' + s.colour + (s.level ? ' Lv ' + s.level : ''))
                        + (s.item ? ' (<span data-equip-icon="' + nobleReviewEsc(s.item) + '">'
                            + nobleReviewEsc(nobleReviewEquipItemName(s.item)) + '</span>)'
                            : ' (unidentified)');
                }).join(', ');
                var where;
                if (!read.parsed.name) where = 'equipment name not read — will not be stored';
                else if (item.batchMatches > 1) where = item.batchMatches
                    + ' parsed nobles share that name — attaches only if exactly one keeps it';
                else {
                    var found = (typeof nobleEquipFindNoble === 'function')
                        ? nobleEquipFindNoble(read.parsed.name) : [];
                    if (found.length === 1) where = 'attaches to existing noble "' + found[0].Name + '"';
                    else if (found.length > 1) where = found.length
                        + ' nobles share that name — will not be stored';
                    else where = 'no noble of that name — will not be stored';
                }
                return '<div class="nobleReviewLine">' + nobleReviewEsc(read.label)
                    + ' — equipment for "' + nobleReviewEsc(read.parsed.name || '(name not read)')
                    + '": ' + slots + ' (' + nobleReviewEsc(where) + ')</div>';
            }).join('') + '</div>'
            : '';
        var failHtml = review.failures.length
            ? '<div class="nobleReviewSection nobleReviewFailures"><h4>Could not parse</h4>'
            + review.failures.map(function (f) {
                return '<div class="nobleReviewLine">' + nobleReviewEsc(f.label)
                    + ' — ' + nobleReviewEsc(f.reason) + '</div>';
            }).join('') + '</div>'
            : '';
        overlay.innerHTML = '<div id="nobleScreenshotReviewPanel" role="dialog" aria-label="Review parsed nobles">'
            + '<div id="nobleScreenshotReviewTitle">'
            + nobleReviewEsc(review.title || (review.nobles.length
                + (review.nobles.length === 1 ? ' noble' : ' nobles') + ' parsed')) + '</div>'
            + '<div class="nobleReviewHint">Check each noble — gender, level, anything the screenshot '
            + 'read wrong — then Confirm to add them all. Cancel adds nothing.</div>'
            + '<div id="nobleScreenshotReviewBody">' + cards + equipHtml + failHtml + '</div>'
            + '<div class="nobleReviewError" style="display:none;"></div>'
            + '<div id="nobleScreenshotReviewButtons">'
            + '<button type="button" id="nobleReviewCancelBtn" class="deleteBtn">Cancel</button>'
            + '<button type="button" id="nobleReviewConfirmBtn" class="selectBtn"'
            + ((review.nobles.length || review.equipment.length) ? '' : ' disabled') + '>Confirm</button>'
            + '</div></div>';
        document.body.appendChild(overlay);

        // The update/new note and the card title follow the
        // edited name.
        overlay.querySelectorAll('.nobleReviewCard').forEach(function (card) {
            var nameInput = card.querySelector('.nobleReviewName');
            var note = card.querySelector('.nobleReviewExisting');
            var title = card.querySelector('.nobleReviewPreviewName');
            nameInput.addEventListener('input', function () {
                note.textContent = Nobles[nameInput.value.trim()]
                    ? 'Will update the existing noble of this name.' : 'New noble.';
                if (title) title.textContent = nameInput.value.trim();
            });
        });
        // Item names in the equipment tiles: gear data may not
        // be loaded yet at review time (tiles start with the
        // icon name) — fill in real names when it arrives.
        if (typeof nobleGearData === 'function') nobleGearData(function (ok) {
            if (!ok || !overlay.isConnected) return;
            overlay.querySelectorAll('[data-equip-icon]').forEach(function (el) {
                el.textContent = nobleReviewEquipItemName(el.getAttribute('data-equip-icon'));
            });
        });

        overlay.querySelector('#nobleReviewCancelBtn').onclick = function () {
            overlay.remove();
            resolve({ cancelled: true, noblesAdded: 0, noblesUpdated: 0, equipmentAttached: 0 });
        };
        overlay.querySelector('#nobleReviewConfirmBtn').onclick = function () {
            var errorEl = overlay.querySelector('.nobleReviewError');
            var edited = [];
            var cardsEls = overlay.querySelectorAll('.nobleReviewCard');
            for (var i = 0; i < cardsEls.length; i++) {
                var card = cardsEls[i];
                var name = card.querySelector('.nobleReviewName').value.trim();
                var levelRaw = card.querySelector('.nobleReviewLevel').value.trim();
                var level = levelRaw === '' ? null : parseInt(levelRaw, 10);
                if (!name) {
                    errorEl.textContent = 'Every noble needs a name — one is blank.';
                    errorEl.style.display = 'block';
                    return;
                }
                if (levelRaw !== '' && (!isFinite(level) || level < 1 || level > 999)) {
                    errorEl.textContent = 'Level for "' + name + '" must be a number from 1 to 999, or blank.';
                    errorEl.style.display = 'block';
                    return;
                }
                var genderSel = card.querySelector('.nobleReviewGender').value;
                edited.push({
                    entry: review.nobles[i],
                    result: {
                        name: name,
                        gender: genderSel === 'Unknown' ? null : genderSel,
                        level: level,
                        role: card.querySelector('.nobleReviewRole').value,
                        tier: card.querySelector('.nobleReviewTier').value,
                        inhereted: review.nobles[i].result.inhereted,
                        innate: review.nobles[i].result.innate
                    }
                });
            }
            overlay.remove();
            resolve(applyNobleScreenshotReview(review, edited));
        };
    });
}

// Confirm: add/update every reviewed noble first, then attach
// equipment. Equipment matches the review-edited noble: a read
// whose name matches a parsed noble's ORIGINAL read name attaches
// to that noble under its edited name; otherwise it matches the
// roster by name as before (never creates, unknown/ambiguous
// reported, nothing stored).
function applyNobleScreenshotReview(review, edited) {
    var report = [];
    var noblesAdded = 0, noblesUpdated = 0, equipmentAttached = 0;
    var created = []; // {originalName, noble, levelSet}
    edited.forEach(function (item) {
        var how = nobleBatchAddNoble(item.result);
        if (how === 'added') noblesAdded++; else noblesUpdated++;
        created.push({
            originalName: String(item.entry.result.name || '').trim(),
            noble: Nobles[item.result.name],
            levelSet: item.result.level != null
        });
        report.push(item.result.name + ' ' + how + ': ' + item.result.inhereted.length + ' inherited, '
            + item.result.innate.length + ' innate traits'
            + (item.result.level != null ? ', level ' + item.result.level : ', level not read (kept existing)') + '.');
    });
    var attachFailures = [];
    review.equipment.forEach(function (read) {
        var parsedEq = read.parsed;
        try {
            var target = null, levelSet = false;
            if (parsedEq.name) {
                var matches = created.filter(function (c) {
                    return c.originalName.toLowerCase() === String(parsedEq.name).trim().toLowerCase();
                });
                if (matches.length === 1) { target = matches[0].noble; levelSet = matches[0].levelSet; }
            }
            if (!target) {
                var found = nobleEquipFindNoble(parsedEq.name);
                if (!parsedEq.name) {
                    attachFailures.push(read.label + ': equipment name not read, nothing stored. Slots read: '
                        + parsedEq.equipment.slots.map(function (s) { return s.slot + ' ' + s.colour + (s.level ? ' Lv ' + s.level : ''); }).join(', '));
                    return;
                }
                if (!found.length) {
                    attachFailures.push(read.label + ': no noble of that name ("' + parsedEq.name + '"), equipment not stored.');
                    return;
                }
                if (found.length > 1) {
                    attachFailures.push(read.label + ': ' + found.length + ' nobles share that name ("' + parsedEq.name + '"), equipment not stored.');
                    return;
                }
                target = found[0];
                levelSet = created.some(function (c) { return c.noble === target && c.levelSet; });
            }
            var lines = screenParrotApplyEquipment(target, parsedEq, new Date().toISOString());
            // The review level wins: the equipment badge read only
            // fills a level the review left blank (or an
            // equipment-only attach to an existing noble), and it
            // never lowers a stored level — a truncated read
            // ("110" as "10") clobbered the trait level on
            // Matthew's phone.
            if (!levelSet && screenshotLevelApplies(parsedEq.level, target.Level)) {
                target.Level = parsedEq.level;
                lines.push('level ' + parsedEq.level);
            } else if (!levelSet && parsedEq.level != null) {
                lines.push('level read ' + parsedEq.level + ' below stored ' + target.Level + ' (kept existing)');
            } else if (parsedEq.level == null && !levelSet) {
                lines.push('level not read (kept existing)');
            }
            equipmentAttached++;
            report.push(target.Name + ' equipment'
                + (target.Name !== parsedEq.name ? ' (name read as "' + parsedEq.name + '")' : '') + ':');
            lines.forEach(function (l) { report.push('  ' + l); });
        } catch (ex) {
            console.log(ex);
            attachFailures.push(read.label + ' — FAILED: ' + (ex && ex.message ? ex.message : ex));
        }
    });
    if (typeof saveState === 'function') saveState();
    if (typeof refreshNobles === 'function') refreshNobles();
    var failedLines = review.failures.map(function (f) { return f.label + ' — FAILED: ' + f.reason; })
        .concat(attachFailures);
    // Screen Parrot import reports in its own review box instead.
    if (!review.suppressProgressFinish) kmImportProgressFinish('Noble screenshots: ' + noblesAdded + ' noble(s) added'
        + (noblesUpdated ? ', ' + noblesUpdated + ' updated' : '')
        + ', ' + equipmentAttached + ' equipment attached'
        + (failedLines.length ? ', ' + failedLines.length + ' failed' : '') + '.',
        (failedLines.length ? failedLines.join('\n') + (report.length ? '\n\n' : '') : '')
        + report.join('\n'));
    return {
        cancelled: false, report: report, failures: failedLines,
        noblesAdded: noblesAdded, noblesUpdated: noblesUpdated,
        equipmentAttached: equipmentAttached
    };
}

// Screenshot queue (Matthew, 2026-12-19/20): one or several
// screenshots in any order. Each is classified by its lit tab —
// trait screenshots parse their noble, equipment screenshots are
// read for attaching — all behind the blocking progress popup.
// Nothing is added during the parse: the review prompt lists the
// parsed nobles for editing, Confirm adds them all and attaches
// equipment (matched by name, order-independent), Cancel adds
// nothing. One bad file fails on its own line in the review and
// never kills the queue. A single screenshot with no lit tab
// (e.g. cropped) still gets the trait parse it always got.
async function handleNobleScreenshotFiles(files) {
    var status = files.map(function (f, i) { return (i + 1) + '. ' + (f.name || 'screenshot') + ' — queued'; });
    var review = { nobles: [], equipment: [], failures: [] };
    kmImportProgressShow('Importing noble screenshots…');
    function render() { kmImportProgressUpdate(status); }
    render();
    for (var i = 0; i < files.length; i++) {
        var label = (i + 1) + '. ' + (files[i].name || 'screenshot');
        status[i] = label + ' — processing…';
        render();
        try {
            var url = URL.createObjectURL(files[i]);
            var img = new Image();
            await new Promise(function (resolve) { img.onload = resolve; img.onerror = resolve; img.src = url; });
            if (!img.naturalWidth) { URL.revokeObjectURL(url); throw new Error('that image could not be loaded'); }
            var kind = nobleScreenshotKind(img);
            if (kind === 'unknown' && files.length === 1) kind = 'traits';
            if (kind === 'traits') {
                status[i] = label + ' — traits, reading…';
                render();
                var result = await parseImage(img, { batch: true });
                URL.revokeObjectURL(url);
                var name = String(result.name || '').trim();
                if (!name) throw new Error('noble name not read');
                if (!result.inhereted.length && !result.innate.length) {
                    throw new Error('no traits found for "' + name + '" — not added');
                }
                review.nobles.push({ index: i, label: label, result: result });
                status[i] = label + ' — done (' + name + ', '
                    + (result.inhereted.length + result.innate.length) + ' traits'
                    + (result.level != null ? ', level ' + result.level : '') + ')';
            } else if (kind === 'equipment') {
                status[i] = label + ' — equipment, reading…';
                render();
                var parsed = await parseNobleEquipmentImage(img);
                URL.revokeObjectURL(url);
                review.equipment.push({ index: i, label: label, parsed: parsed });
                status[i] = label + ' — equipment read' + (parsed.name ? ' (' + parsed.name + ')' : '');
            } else {
                URL.revokeObjectURL(url);
                throw new Error('could not tell a traits screen from an equipment screen (no lit tab found)');
            }
        } catch (ex) {
            console.log(ex);
            var reason = ex && ex.message ? ex.message : String(ex);
            status[i] = label + ' — FAILED: ' + reason;
            review.failures.push({ index: i, label: label, reason: reason });
        }
        render();
    }
    // Parse done: review prompt up FIRST (it sits above the
    // progress popup), then progress down — no gap where neither
    // is on screen, and a review that fails to build surfaces in
    // the progress popup instead of vanishing silently.
    var reviewPromise;
    try {
        reviewPromise = showNobleScreenshotReview(review);
    } catch (ex) {
        console.log(ex);
        kmImportProgressFinish('Noble screenshots parsed, but the review prompt failed to open: '
            + (ex && ex.message ? ex.message : ex) + '. Nothing was added.', status.join('\n'));
        return { cancelled: true, noblesAdded: 0, noblesUpdated: 0, equipmentAttached: 0 };
    }
    kmImportProgressClose();
    return reviewPromise;
}
// Equipment-only batches go through the same queue now.
var handleNobleEquipmentFiles = handleNobleScreenshotFiles;
