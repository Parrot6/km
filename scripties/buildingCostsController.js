// Building Cost Calculator — its own sheet (#buildingCosts) since v1.352.
// Data: scripties/buildingData.js (buildingInfo + buildingData), generated
// by screenshot-tests/gen-building-costs.mjs from data/gamedata. Each
// buildingData[key][i] is the upgrade TO level i + 1: its base costs, the
// Keep level it needs (keepLevel), other prerequisites (req), base build
// time in seconds (time) and the building's power at that level (power).
//
// Plan persistence: localStorage['BuildingPlan'] =
//   { key: { c: currentLevel, d: desiredLevel, n: howMany } }
// (n only for buildings you can own several of). Local to this device.

var bcPlan = {};
var bcOpen = {};          // key -> per-level table expanded
var bcPlannedOnly = false;

var BC_GROUPS = [
    ['core', 'Core'],
    ['production', 'Production'],
    ['military', 'Military'],
    ['alliance', 'Alliance']
];
var BC_RESOURCE_ORDER = ['Stone', 'Common Bronze', 'Uncommon Bronze', 'Common Iron', 'Uncommon Iron',
    'Common Steel', 'Uncommon Steel', 'Brick', 'Block', 'Slab', 'Dragon Egg', 'Enchanted Materials', 'Dungeon Key'];
var BC_SIMPLE_KEYS = {
    stone: 'Stone', brick: 'Brick', block: 'Block', slab: 'Slab',
    dragonEgg: 'Dragon Egg', enchantedMaterials: 'Enchanted Materials', dungeonKey: 'Dungeon Key'
};

function initializeBuildingCosts() {
    bcLoadPlan();
    bcRender();
}

// ---------------------------------------------------------------------------
// Plan storage
// ---------------------------------------------------------------------------
function bcLoadPlan() {
    var raw = null;
    try { raw = JSON.parse(localStorage['BuildingPlan'] || '{}'); } catch (e) { raw = {}; }
    bcPlan = {};
    Object.keys(buildingData).forEach(function (key) {
        var p = raw && raw[key] ? raw[key] : {};
        var max = buildingData[key].length;
        bcPlan[key] = {
            c: bcClamp(p.c, 0, max),
            d: bcClamp(p.d, 0, max),
            n: bcClamp(p.n == null ? 1 : p.n, 1, 99)
        };
    });
}
function bcSavePlan() {
    var out = {};
    Object.keys(bcPlan).forEach(function (key) {
        var p = bcPlan[key];
        if (p.c || p.d || p.n !== 1) out[key] = p;
    });
    localStorage['BuildingPlan'] = JSON.stringify(out);
}
function bcClamp(v, lo, hi) {
    v = parseInt(v, 10);
    if (isNaN(v)) v = lo;
    return Math.max(lo, Math.min(hi, v));
}
function bcHasCount(key) {
    return buildingData[key].some(function (lv) { return lv.count !== undefined; });
}

// ---------------------------------------------------------------------------
// Maths
// ---------------------------------------------------------------------------
function bcLevelCosts(lv) {
    var out = {};
    Object.keys(lv).forEach(function (k) {
        if (BC_SIMPLE_KEYS[k]) {
            if (lv[k]) out[BC_SIMPLE_KEYS[k]] = lv[k];
        } else if (k === 'common' || k === 'uncommon') {
            if (lv[k]) out[(k === 'common' ? 'Common ' : 'Uncommon ') + capitalizeFirstLetter(lv.metalType)] = lv[k];
        }
    });
    return out;
}
// Cost of one building from level c up to level d (levels c+1 .. d).
function bcRange(key, c, d) {
    var rows = buildingData[key];
    var r = { costs: {}, time: 0, power: 0, keep: 0, levels: 0, req: [] };
    if (d <= c) return r;
    for (var i = c; i < d; i++) {
        var lv = rows[i];
        var costs = bcLevelCosts(lv);
        Object.keys(costs).forEach(function (res) { r.costs[res] = (r.costs[res] || 0) + costs[res]; });
        r.time += lv.time || 0;
        if (key !== 'Keep') r.keep = Math.max(r.keep, lv.keepLevel || 0);
        r.levels++;
    }
    r.power = (rows[d - 1].power || 0) - (c > 0 ? (rows[c - 1].power || 0) : 0);
    r.req = rows[d - 1].req || [];
    return r;
}
function bcPlanned(key) {
    var p = bcPlan[key];
    var r = bcRange(key, p.c, p.d);
    var n = bcHasCount(key) ? p.n : 1;
    if (n !== 1) {
        Object.keys(r.costs).forEach(function (res) { r.costs[res] *= n; });
        r.time *= n;
        r.power *= n;
        r.levels *= n;
    }
    r.n = n;
    return r;
}
function bcPlannedKeep() {
    var p = bcPlan.Keep;
    return p ? Math.max(p.c, p.d) : 0;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
function bcNum(n) { return Math.round(n).toLocaleString('en-US'); }
function bcTime(sec) {
    sec = Math.round(sec);
    var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600),
        m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var parts = [];
    if (d) parts.push(d + 'd');
    if (h) parts.push(h + 'h');
    if (m) parts.push(m + 'm');
    if (!d && !h && !m) parts.push(s + 's');
    return parts.join(' ');
}
function bcEsc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function bcResIcon(res) {
    // resourceToImage first, then any game material icon by its in-game name.
    var path = (typeof resourceToImage !== 'undefined' && resourceToImage[res])
        || (typeof ResourceIconsByName !== 'undefined' && ResourceIconsByName[res]);
    if (path && typeof GetResourceIconHTML === 'function') return GetResourceIconHTML(path, res);
    return '<span class="bcResName">' + bcEsc(res) + '</span> ';
}
function bcCostsHtml(costs) {
    var keys = Object.keys(costs).sort(function (a, b) {
        var ia = BC_RESOURCE_ORDER.indexOf(a), ib = BC_RESOURCE_ORDER.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    if (!keys.length) return '<span class="bcMuted">Free</span>';
    return keys.map(function (res) {
        return '<span class="bcCost">' + bcResIcon(res) + bcNum(costs[res]) + '</span>';
    }).join(' ');
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function bcRender() {
    var html = '<div id="bcTotals"></div>';
    html += '<div class="bcToolbar">' +
        '<label class="bcToggle"><input type="checkbox" id="bcPlannedOnly"' + (bcPlannedOnly ? ' checked' : '') +
        ' onchange="bcSetPlannedOnly(this.checked)"> Only show planned</label>' +
        '<button class="rtBtn rtBtnDanger" onclick="bcResetAll()">Reset All</button>' +
        '</div>';
    html += '<div class="bcNote">Base game costs and build times, before research, trait and event discounts or speed-ups.</div>';
    BC_GROUPS.forEach(function (g) {
        var keys = Object.keys(buildingData).filter(function (k) {
            return ((buildingInfo[k] && buildingInfo[k].category) || 'core') === g[0];
        });
        if (!keys.length) return;
        html += '<div class="bcGroup" data-group="' + g[0] + '"><h5 class="bcGroupTitle">' + g[1] + '</h5><div class="bcCards">';
        keys.forEach(function (key) { html += bcCardHtml(key); });
        html += '</div></div>';
    });
    document.getElementById('buildingCostsContainer').innerHTML = html;
    bcRefreshAll();
}

function bcName(key) {
    return (buildingInfo[key] && buildingInfo[key].name) || key;
}

function bcStepper(key, field, label) {
    var max = field === 'n' ? 99 : buildingData[key].length;
    var min = field === 'n' ? 1 : 0;
    return '<div class="bcStepper"><div class="bcStepLabel">' + label + '</div>' +
        '<button class="bcStepBtn" onclick="bcStep(\'' + key + '\',\'' + field + '\',-1)" aria-label="' + label + ' down">&minus;</button>' +
        '<input type="number" inputmode="numeric" class="bcLevelInput" id="bc-' + key + '-' + field + '" min="' + min + '" max="' + max + '"' +
        ' value="' + bcPlan[key][field] + '" oninput="bcInput(\'' + key + '\',\'' + field + '\',this,false)"' +
        ' onchange="bcInput(\'' + key + '\',\'' + field + '\',this,true)">' +
        '<button class="bcStepBtn" onclick="bcStep(\'' + key + '\',\'' + field + '\',1)" aria-label="' + label + ' up">+</button></div>';
}

function bcCardHtml(key) {
    var max = buildingData[key].length;
    var html = '<div class="bcCard" id="bc-card-' + key + '">' +
        '<div class="bcCardHead"><span class="bcCardName">' + bcEsc(bcName(key)) + '</span>' +
        '<span class="bcMax">max Lv ' + max + '</span></div>' +
        '<div class="bcSteppers">' +
        bcStepper(key, 'c', 'Current') +
        '<div class="bcArrow">&rarr;</div>' +
        bcStepper(key, 'd', 'Target') +
        '<button class="bcMaxBtn" onclick="bcSetMax(\'' + key + '\')">Max</button>' +
        '</div>';
    if (bcHasCount(key)) {
        html += '<div class="bcSteppers bcCountRow">' + bcStepper(key, 'n', 'How many') +
            '<div class="bcAllowed" id="bc-' + key + '-allowed"></div></div>';
    }
    html += '<div class="bcSummary" id="bc-' + key + '-summary"></div>' +
        '<button class="bcDetailsBtn" id="bc-' + key + '-detailsBtn" onclick="bcToggleDetails(\'' + key + '\')"></button>' +
        '<div class="bcDetails" id="bc-' + key + '-details"></div>' +
        '</div>';
    return html;
}

function bcRefreshAll() {
    Object.keys(buildingData).forEach(bcRefreshCard);
    bcRefreshTotals();
}

function bcRefreshCard(key) {
    var card = document.getElementById('bc-card-' + key);
    if (!card) return;
    var p = bcPlan[key];
    var r = bcPlanned(key);
    var planned = p.d > p.c;
    card.classList.toggle('bcPlanned', planned);
    card.style.display = (bcPlannedOnly && !planned) ? 'none' : '';

    var s = '';
    if (planned) {
        s += '<div class="bcSumCosts">' + bcCostsHtml(r.costs) + '</div>';
        var meta = [r.levels + ' upgrade' + (r.levels === 1 ? '' : 's')];
        if (r.time) meta.push('&#9203; ' + bcTime(r.time));
        if (r.power) meta.push('&#9876; +' + bcNum(r.power) + ' power');
        s += '<div class="bcMeta">' + meta.join(' &middot; ') + '</div>';
        var needs = [];
        var keepNow = bcPlannedKeep();
        if (r.keep) {
            var short = key !== 'Keep' && keepNow > 0 && keepNow < r.keep;
            needs.push('<span class="' + (short ? 'bcNeedShort' : '') + '">Keep ' + r.keep + '</span>');
        }
        r.req.forEach(function (q) { needs.push(bcEsc(q)); });
        if (needs.length) s += '<div class="bcNeeds">Lv ' + p.d + ' needs: ' + needs.join(', ') + '</div>';
    } else if (p.d && p.d <= p.c) {
        s += '<div class="bcMuted">Target is not above current level.</div>';
    }
    document.getElementById('bc-' + key + '-summary').innerHTML = s;

    var allowed = document.getElementById('bc-' + key + '-allowed');
    if (allowed) {
        var kl = bcPlannedKeep();
        var row = null;
        buildingData[key].forEach(function (lv) { if (lv.count !== undefined && (!kl || lv.keepLevel <= kl)) row = lv; });
        allowed.innerHTML = kl && row ? 'Keep ' + kl + ' allows ' + row.count : '';
    }

    var btn = document.getElementById('bc-' + key + '-detailsBtn');
    btn.innerHTML = (bcOpen[key] ? '&#9662; Hide' : '&#9656; Show') + (planned ? ' planned levels' : ' all levels');
    var det = document.getElementById('bc-' + key + '-details');
    det.innerHTML = bcOpen[key] ? bcDetailsHtml(key) : '';
}

function bcDetailsHtml(key) {
    var p = bcPlan[key];
    var rows = buildingData[key];
    var from = 0, to = rows.length;
    if (p.d > p.c) { from = p.c; to = p.d; }
    var html = '<table class="bcLevelTable"><thead><tr><th>Lv</th><th>Cost</th><th>Time</th><th>Power</th><th>Needs</th></tr></thead><tbody>';
    for (var i = from; i < to; i++) {
        var lv = rows[i];
        var needs = [];
        if (key !== 'Keep' && lv.keepLevel) needs.push('Keep ' + lv.keepLevel);
        (lv.req || []).forEach(function (q) { needs.push(bcEsc(q)); });
        html += '<tr class="' + (i < p.c ? 'bcDone' : '') + '"><td>' + (i + 1) + '</td>' +
            '<td>' + bcCostsHtml(bcLevelCosts(lv)) + '</td>' +
            '<td class="bcNowrap">' + (lv.time ? bcTime(lv.time) : '') + '</td>' +
            '<td>' + bcNum(lv.power || 0) + '</td>' +
            '<td class="bcNeedsCell">' + needs.join(', ') + '</td></tr>';
    }
    return html + '</tbody></table>';
}

function bcRefreshTotals() {
    var totals = {}, time = 0, power = 0, levels = 0, keep = 0, buildings = 0;
    Object.keys(buildingData).forEach(function (key) {
        var r = bcPlanned(key);
        if (!r.levels) return;
        buildings++;
        Object.keys(r.costs).forEach(function (res) { totals[res] = (totals[res] || 0) + r.costs[res]; });
        time += r.time;
        power += r.power;
        levels += r.levels;
        keep = Math.max(keep, r.keep);
    });
    var html = '<div class="rtTotalsBar"><span class="rtTotalsTitle">Total Cost:</span>';
    if (!levels) {
        html += 'Nothing planned yet &mdash; set a target level above the current one.';
    } else {
        html += bcCostsHtml(totals);
        var meta = [levels + ' upgrade' + (levels === 1 ? '' : 's') + ' across ' + buildings + ' building' + (buildings === 1 ? '' : 's')];
        if (time) meta.push('total build time ' + bcTime(time));
        if (power) meta.push('+' + bcNum(power) + ' power');
        if (keep) meta.push('needs Keep ' + keep);
        html += '<span class="rtTime">' + meta.join(' &middot; ') + '</span>';
    }
    html += '</div>';
    if (levels && typeof resourceStockFor === 'function' && typeof resourceStockHtml === 'function') {
        var stockParts = [];
        Object.keys(totals).forEach(function (res) {
            var stockKey = typeof resourceStockKeyForBuilding === 'function' ? resourceStockKeyForBuilding(res) : res;
            var sh = resourceStockHtml(stockKey, totals[res]);
            if (sh) stockParts.push(bcResIcon(res) + sh);
        });
        if (stockParts.length) {
            html += '<div class="rtTotalsBar rtStockBar"><span class="rtTotalsTitle">Your Stock:</span>' +
                stockParts.join('&nbsp;&nbsp;&nbsp;') + '</div>';
        }
    }
    document.getElementById('bcTotals').innerHTML = html;
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
function bcInput(key, field, input, commit) {
    var max = field === 'n' ? 99 : buildingData[key].length;
    var min = field === 'n' ? 1 : 0;
    if (input.value === '' && !commit) return; // mid-edit: wait for a number
    var v = bcClamp(input.value, min, max);
    if (commit || String(v) !== input.value) input.value = v;
    bcSet(key, field, v);
}
function bcStep(key, field, delta) {
    var max = field === 'n' ? 99 : buildingData[key].length;
    var min = field === 'n' ? 1 : 0;
    var v = bcClamp(bcPlan[key][field] + delta, min, max);
    document.getElementById('bc-' + key + '-' + field).value = v;
    bcSet(key, field, v);
}
function bcSet(key, field, v) {
    bcPlan[key][field] = v;
    // Raising current past target drags the target along.
    if (field === 'c' && bcPlan[key].d < v && bcPlan[key].d !== 0) {
        bcPlan[key].d = v;
        document.getElementById('bc-' + key + '-d').value = v;
    }
    bcSavePlan();
    if (key === 'Keep') bcRefreshAll();
    else { bcRefreshCard(key); bcRefreshTotals(); }
}
function bcSetMax(key) {
    var max = buildingData[key].length;
    document.getElementById('bc-' + key + '-d').value = max;
    bcSet(key, 'd', max);
}
function bcToggleDetails(key) {
    bcOpen[key] = !bcOpen[key];
    bcRefreshCard(key);
}
function bcSetPlannedOnly(on) {
    bcPlannedOnly = on;
    bcRefreshAll();
}
function bcResetAll() {
    if (!confirm('Clear every current and target level?')) return;
    Object.keys(bcPlan).forEach(function (key) { bcPlan[key] = { c: 0, d: 0, n: 1 }; });
    bcSavePlan();
    bcRender();
}
