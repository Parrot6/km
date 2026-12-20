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
function nobleEquipMaskedCorr(slot, template) {
    var n = 48;
    function px(vec, x, y, k) { return vec.rgb[(y * n + x) * 3 + k]; }
    var mask = new Uint8Array(n * n), count = 0, meanSlot = 0, meanTpl = 0;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        if (y >= n * 3 / 4 && x >= n * 7 / 10) continue;
        if (template.alpha[y * n + x] < 128) continue;
        mask[y * n + x] = 1; count++;
        for (var k2 = 0; k2 < 3; k2++) { meanSlot += px(slot, x, y, k2); meanTpl += px(template, x, y, k2); }
    }
    if (count < 80) return 0;
    meanSlot /= count * 3; meanTpl /= count * 3;
    var num = 0, varSlot = 0, varTpl = 0;
    for (var y2 = 0; y2 < n; y2++) for (var x2 = 0; x2 < n; x2++) {
        if (!mask[y2 * n + x2]) continue;
        for (var k3 = 0; k3 < 3; k3++) {
            var ds = px(slot, x2, y2, k3) - meanSlot;
            var dt = px(template, x2, y2, k3) - meanTpl;
            num += ds * dt; varSlot += ds * ds; varTpl += dt * dt;
        }
    }
    var den = Math.sqrt(varSlot * varTpl);
    return den > 1e-6 ? num / den : 0;
}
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
                            out[slot].push({ icon: icon, vec: nobleEquipDownscale(c, 48), tiers: bySlot[slot][icon] });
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
    var slotVec = nobleEquipDownscale(crop, 48);
    function bestOf(pool) {
        var best = -2, second = -2, bestIcon = null;
        pool.forEach(function (t) {
            var score = nobleEquipMaskedCorr(slotVec, t.vec);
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
        var variants = [[2, 7, false], [1, 7, false], [2, 6, true], [3, 7, true]];
        for (var vi = 0; vi < variants.length; vi++) {
            var t = await armyOcr(armyCropCanvas(canvas, W * 0.18, H * 0.09, W * 0.6, H * 0.045, variants[vi][0]),
                '', variants[vi][1], variants[vi][2]);
            var cand = String(t || '').split('\n')[0].split(',')[0].split(/\s+/)
                .filter(function (tok) { return tok.length >= 4; }).join(' ');
            if (cand) tally[cand] = (tally[cand] || 0) + 1;
        }
        Object.keys(tally).forEach(function (cand) { if (!name || tally[cand] > tally[name]) name = cand; });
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
            var variants = [[3, 8, true], [2, 8, false], [3, 7, true], [2, 13, true]];
            for (var lvi = 0; lvi < variants.length; lvi++) {
                var lt = await armyOcr(armyCropCanvas(canvas,
                    box[0] + crop.width * 0.52, box[1] + crop.height * 0.68,
                    crop.width * 0.48, crop.height * 0.32, variants[lvi][0]),
                    '0123456789', variants[lvi][1], variants[lvi][2]);
                var digits = String(lt || '').replace(/\D/g, '').slice(0, 3);
                if (digits) {
                    tally[digits] = (tally[digits] || 0) + 1;
                    if (tally[digits] >= 2) break;
                }
            }
            Object.keys(tally).forEach(function (d) {
                if (level == null || tally[d] > tally[String(level)]) level = parseInt(d, 10);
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
    return { name: name, equipment: { read: 'strip', slots: slots } };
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

// Queue: several equipment screenshots, one per noble. Each attaches
// to the existing noble of that name (never creates one); unknown or
// ambiguous names are reported with nothing stored. One bad file
// fails on its own line and never kills the queue.
async function handleNobleEquipmentFiles(files) {
    var statusEl = document.getElementById('nobleEquipmentQueueStatus');
    if (!statusEl) {
        statusEl = document.createElement('pre');
        statusEl.id = 'nobleEquipmentQueueStatus';
        statusEl.style.whiteSpace = 'pre-wrap';
        statusEl.style.textAlign = 'left';
        var sheet = document.getElementById('uploadScreenshotSheet');
        if (sheet) sheet.insertBefore(statusEl, sheet.children[1] || null);
    }
    var status = files.map(function (f, i) { return (i + 1) + '. ' + (f.name || 'screenshot') + ' — queued'; });
    var report = [];
    function render() { statusEl.textContent = status.join('\n') + (report.length ? '\n\n' + report.join('\n') : ''); }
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
            var parsed = await parseNobleEquipmentImage(img);
            URL.revokeObjectURL(url);
            var found = nobleEquipFindNoble(parsed.name);
            if (!parsed.name) {
                status[i] = label + ' — FAILED: noble name not read';
                report.push(label + ': name not read, nothing stored. Slots read: '
                    + parsed.equipment.slots.map(function (s) { return s.slot + ' ' + s.colour + (s.level ? ' Lv ' + s.level : ''); }).join(', '));
            } else if (!found.length) {
                status[i] = label + ' — FAILED: no noble named "' + parsed.name + '"';
                report.push(label + ': no noble of that name ("' + parsed.name + '"), nothing stored.');
            } else if (found.length > 1) {
                status[i] = label + ' — FAILED: ' + found.length + ' nobles share the name "' + parsed.name + '"';
                report.push(label + ': ' + found.length + ' nobles share that name ("' + parsed.name + '"), nothing stored.');
            } else {
                var lines = screenParrotApplyEquipment(found[0], parsed, new Date().toISOString());
                status[i] = label + ' — done (' + parsed.name + ' equipment)';
                report.push(found[0].Name + ' equipment' + (found[0].Name !== parsed.name ? ' (name read as "' + parsed.name + '")' : '') + ':');
                lines.forEach(function (l) { report.push('  ' + l); });
            }
        } catch (ex) {
            console.log(ex);
            status[i] = label + ' — FAILED: ' + (ex && ex.message ? ex.message : ex);
        }
        render();
    }
    // Queue done: drop the per-file lines, keep failures + report.
    var doneCount = status.filter(function (l) { return l.indexOf(' — done') !== -1; }).length;
    var failedLines = status.filter(function (l) { return l.indexOf(' — FAILED') !== -1; });
    statusEl.textContent = 'Equipment import: ' + doneCount + ' of ' + files.length + ' screenshot(s) applied.'
        + (failedLines.length ? '\n' + failedLines.join('\n') : '')
        + (report.length ? '\n\n' + report.join('\n') : '');
    if (typeof saveState === 'function') saveState();
    if (typeof refreshNobles === 'function') refreshNobles();
    return { status: status, report: report };
}
