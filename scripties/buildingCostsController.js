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
//
// Prerequisites (since v1.362): buildingData[key][i].pre lists the game's
// building prerequisites for that level, Keep included, as [key, level] or
// [key, level, howMany]. A target rolls in every prerequisite level it needs,
// recursively, skipping levels you already have. Levels you already own also
// imply their own prerequisites (Keep 20 means its Watchtowers are built),
// so those are never charged. The Build Order tab schedules every upgrade
// (targets + prerequisites) one at a time; see bcBuildOrder for the rule.

var bcPlan = {};
var bcOpen = {};          // key -> per-level table expanded
var bcPlannedOnly = false;
var bcTab = 'calc';       // 'calc' | 'order'
var bcCache = null;       // per-refresh plan maths (bcCompute)
// Setting a Current level also fills in the Current levels it implies on
// other buildings (bcFillImplied, v1.363).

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
        // The target is never below what is already built.
        if (bcPlan[key].d < bcPlan[key].c) bcPlan[key].d = bcPlan[key].c;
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
// Every building key, Keep first (it gates everything else).
function bcKeys() {
    var keys = Object.keys(buildingData);
    var i = keys.indexOf('Keep');
    if (i > 0) { keys.splice(i, 1); keys.unshift('Keep'); }
    return keys;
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
        r.keep = Math.max(r.keep, bcPreKeep(lv));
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
// The Keep level the game requires for one upgrade (0 when it lists none).
function bcPreKeep(lv) {
    var k = 0;
    (lv.pre || []).forEach(function (q) { if (q[0] === 'Keep') k = Math.max(k, q[1]); });
    return k;
}
// Prerequisites that are not buildings (research, alliance role) — shown,
// never costed.
function bcOtherReqs(lv) {
    return (lv.req || []).filter(function (q) { return /^(Research:|Alliance )/.test(q); });
}
function bcPreText(q) {
    return (q[2] > 1 ? q[2] + '&times; ' : '') + bcEsc(bcName(q[0])) + ' ' + q[1];
}

// ---------------------------------------------------------------------------
// Prerequisite maths. A city state is { key: [levels...] }: one entry per
// building you own of that type, highest first (most types have one).
// ---------------------------------------------------------------------------
function bcCopyState(S) {
    var o = {};
    Object.keys(S).forEach(function (k) { o[k] = S[k].slice(); });
    return o;
}
function bcCountAtLeast(S, key, level) {
    var n = 0, a = S[key] || [];
    for (var i = 0; i < a.length; i++) if (a[i] >= level) n++;
    return n;
}
// Raise state S until every level in it has its building prerequisites met
// (recursively). Raises the highest buildings of a type first and adds new
// ones at level 0 when the game wants more than you have. Keeps every list
// highest-first. Returns S.
function bcClose(S) {
    var changed = true, guard = 0;
    while (changed && guard++ < 200) {
        changed = false;
        Object.keys(S).forEach(function (key) {
            var rows = buildingData[key];
            var top = S[key].length ? S[key][0] : 0;
            // Each instance below the top shares the top's prerequisites, so
            // checking levels 1..top once covers them all.
            for (var lv = 1; lv <= top; lv++) {
                (rows[lv - 1].pre || []).forEach(function (q) {
                    var k2 = q[0], L = q[1], cnt = q[2] || 1, a = S[k2];
                    if (!a) return;
                    while (a.length < cnt) a.push(0);
                    for (var j = 0; j < cnt; j++) if (a[j] < L) { a[j] = L; changed = true; }
                });
            }
        });
    }
    return S;
}
// Your city as entered: n buildings at the current level, plus whatever
// those levels imply you already built.
function bcInitialState() {
    var S = {};
    Object.keys(buildingData).forEach(function (key) {
        var p = bcPlan[key];
        var n = bcHasCount(key) ? p.n : 1;
        S[key] = [];
        for (var i = 0; i < n; i++) S[key].push(p.c);
    });
    return bcClose(S);
}
// S with the given buildings raised to their targets, prerequisites included.
function bcTargetState(I, keys) {
    var F = bcCopyState(I);
    keys.forEach(function (key) {
        var d = bcPlan[key].d, n = bcHasCount(key) ? bcPlan[key].n : 1, a = F[key];
        while (a.length < n) a.push(0);
        for (var i = 0; i < n; i++) if (a[i] < d) a[i] = d;
    });
    return bcClose(F);
}
// Sum of every upgrade between two states, per building.
function bcDiff(I, F) {
    var out = { costs: {}, time: 0, power: 0, levels: 0, by: {} };
    Object.keys(F).forEach(function (key) {
        var rows = buildingData[key];
        F[key].forEach(function (to, i) {
            var from = (I[key] && I[key][i]) || 0;
            if (to <= from) return;
            var r = bcRange(key, from, to);
            Object.keys(r.costs).forEach(function (res) { out.costs[res] = (out.costs[res] || 0) + r.costs[res]; });
            out.time += r.time;
            out.power += r.power;
            out.levels += r.levels;
            var b = out.by[key] || (out.by[key] = { from: from, to: to, n: 0, levels: 0 });
            b.from = Math.min(b.from, from); b.to = Math.max(b.to, to); b.n++; b.levels += r.levels;
        });
    });
    return out;
}
function bcSubtract(a, b) {
    var out = { costs: {}, time: a.time - b.time, power: a.power - b.power, levels: a.levels - b.levels };
    Object.keys(a.costs).forEach(function (res) {
        var v = a.costs[res] - (b.costs[res] || 0);
        if (v > 0) out.costs[res] = v;
    });
    return out;
}
function bcIsTarget(key) { return bcPlan[key].d > bcPlan[key].c; }
// All the plan maths for one refresh.
function bcCompute() {
    var I = bcInitialState();
    var targets = bcKeys().filter(bcIsTarget);
    var F = bcTargetState(I, targets);
    var c = { I: I, F: F, targets: targets, all: bcDiff(I, F), card: {} };
    targets.forEach(function (key) {
        var Fk = bcTargetState(I, [key]);
        var with_ = bcDiff(I, Fk);
        var ownOnly = {}; ownOnly[key] = Fk[key];
        var own = bcDiff(I, ownOnly);
        c.card[key] = { withPre: with_, own: own, pre: bcSubtract(with_, own), by: with_.by };
    });
    var ownSum = { costs: {}, time: 0, power: 0, levels: 0 };
    targets.forEach(function (key) {
        var o = c.card[key].own;
        Object.keys(o.costs).forEach(function (res) { ownSum.costs[res] = (ownSum.costs[res] || 0) + o.costs[res]; });
        ownSum.time += o.time; ownSum.power += o.power; ownSum.levels += o.levels;
    });
    c.own = ownSum;
    c.pre = bcSubtract(c.all, ownSum);
    return c;
}

// Build order: every upgrade from your city to the target state, one level
// at a time, each only once its prerequisites are met. Rule:
//  1. Keep first: while a Keep target remains, do the upgrades the NEXT Keep
//     level needs (quickest first), then that Keep level.
//  2. Otherwise the quickest available upgrade next (shortest build time,
//     then lowest level), so many small wins land early and long builds last.
// Total cost is the same in any valid order; the order changes when you
// unlock things.
function bcBuildOrder(c) {
    var cur = bcCopyState(c.I), F = c.F, steps = [], keys = bcKeys();
    var crit = null, critKeep = -1;
    for (var guard = 0; guard < 20000; guard++) {
        var keepNow = cur.Keep ? cur.Keep[0] : 0;
        var keepGoal = F.Keep ? F.Keep[0] : 0;
        if (keepNow < keepGoal && critKeep !== keepNow) {
            var G = bcCopyState(cur);
            G.Keep[0] = keepNow + 1;
            crit = bcClose(G);
            critKeep = keepNow;
        } else if (keepNow >= keepGoal) crit = null;
        var best = null, bestScore = null;
        keys.forEach(function (key) {
            var a = cur[key], f = F[key];
            for (var i = 0; i < f.length; i++) {
                var from = a[i] || 0;
                if (from >= f[i]) continue;
                if (i > 0 && (a[i - 1] || 0) <= from) continue; // keep highest-first
                var lv = buildingData[key][from];
                var ok = (lv.pre || []).every(function (q) { return bcCountAtLeast(cur, q[0], q[1]) >= (q[2] || 1); });
                if (!ok) continue;
                var isCrit = crit && (crit[key][i] || 0) > from ? 0 : 1;
                var score = [isCrit, lv.time || 0, from, keys.indexOf(key), i];
                if (!best || bcLess(score, bestScore)) { best = { key: key, i: i, from: from }; bestScore = score; }
            }
        });
        if (!best) break;
        while (cur[best.key].length <= best.i) cur[best.key].push(0);
        cur[best.key][best.i] = best.from + 1;
        steps.push(best);
    }
    // Anything left unbuilt means the data has a loop — report it.
    var stuck = keys.some(function (key) {
        return F[key].some(function (to, i) { return (cur[key][i] || 0) < to; });
    });
    return { steps: steps, stuck: stuck };
}
function bcLess(a, b) {
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
    return false;
}
// Merge consecutive steps: one building's run of levels, or the same level
// on several buildings of a type, become one row.
function bcOrderRows(c, steps) {
    var rows = [];
    steps.forEach(function (s) {
        var last = rows[rows.length - 1];
        var to = s.from + 1;
        if (last && last.key === s.key) {
            if (last.n === 1 && last.i === s.i && last.to === s.from) { last.to = to; last.steps.push(s); return; }
            if (last.from === s.from && last.to === to && last.insts.indexOf(s.i) < 0) { last.n++; last.insts.push(s.i); last.steps.push(s); return; }
        }
        rows.push({ key: s.key, i: s.i, insts: [s.i], from: s.from, to: to, n: 1, steps: [s] });
    });
    rows.forEach(function (r) {
        r.costs = {}; r.time = 0; r.other = [];
        r.steps.forEach(function (s) {
            var lv = buildingData[s.key][s.from];
            var cs = bcLevelCosts(lv);
            Object.keys(cs).forEach(function (res) { r.costs[res] = (r.costs[res] || 0) + cs[res]; });
            r.time += lv.time || 0;
            bcOtherReqs(lv).forEach(function (q) { if (r.other.indexOf(q) < 0) r.other.push(q); });
        });
        var p = bcPlan[r.key];
        r.target = bcIsTarget(r.key) && r.to <= p.d && r.insts.every(function (i) { return i < (bcHasCount(r.key) ? p.n : 1); });
    });
    return rows;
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
    html += '<div class="bcTabs" role="tablist">' +
        '<button type="button" role="tab" id="bcTab-calc" class="bcTab" onclick="bcSetTab(\'calc\')">Calculator</button>' +
        '<button type="button" role="tab" id="bcTab-order" class="bcTab" onclick="bcSetTab(\'order\')">Build Order</button>' +
        '</div>';
    html += '<div id="bcOrderPane"></div><div id="bcCalcPane">';
    html += '<div class="bcToolbar">' +
        '<label class="bcToggle"><input type="checkbox" id="bcPlannedOnly"' + (bcPlannedOnly ? ' checked' : '') +
        ' onchange="bcSetPlannedOnly(this.checked)"> Only show planned</label>' +
        '<button class="rtBtn rtBtnDanger" onclick="bcResetAll()">Reset All</button>' +
        '</div>';
    html += '<div class="bcNote">Base game costs and build times, before research, trait and event discounts or speed-ups. ' +
        'Targets include every prerequisite building level from the game files; enter your current levels so ones you already have are skipped.</div>';
    BC_GROUPS.forEach(function (g) {
        var keys = bcKeys().filter(function (k) {
            return ((buildingInfo[k] && buildingInfo[k].category) || 'core') === g[0];
        });
        if (!keys.length) return;
        html += '<div class="bcGroup" data-group="' + g[0] + '"><h5 class="bcGroupTitle">' + g[1] + '</h5><div class="bcCards">';
        keys.forEach(function (key) { html += bcCardHtml(key); });
        html += '</div></div>';
    });
    html += '</div>';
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
    bcCache = bcCompute();
    Object.keys(buildingData).forEach(bcRefreshCard);
    bcRefreshTotals();
    bcRefreshTab();
}
function bcRefreshTab() {
    ['calc', 'order'].forEach(function (t) {
        var b = document.getElementById('bcTab-' + t);
        if (b) { b.classList.toggle('active', bcTab === t); b.setAttribute('aria-selected', bcTab === t); }
    });
    var calc = document.getElementById('bcCalcPane'), order = document.getElementById('bcOrderPane');
    if (!calc || !order) return;
    calc.style.display = bcTab === 'calc' ? '' : 'none';
    order.style.display = bcTab === 'order' ? '' : 'none';
    order.innerHTML = bcTab === 'order' ? bcOrderHtml() : '';
}
function bcSetTab(t) {
    bcTab = t;
    bcRefreshTab();
}

function bcByText(by, skip) {
    return Object.keys(by).filter(function (k) { return k !== skip; }).sort(function (a, b) {
        return bcKeys().indexOf(a) - bcKeys().indexOf(b);
    }).map(function (k) {
        var b = by[k];
        return (b.n > 1 ? b.n + '&times; ' : '') + bcEsc(bcName(k)) + ' ' + b.from + '&rarr;' + b.to;
    }).join(', ');
}

function bcOrderHtml() {
    var c = bcCache || bcCompute();
    if (!c.all.levels) {
        return '<div class="bcOrderEmpty">Set a target level on the Calculator tab and the build order shows up here.</div>';
    }
    var o = bcBuildOrder(c);
    var rows = bcOrderRows(c, o.steps);
    var html = '<div class="bcNote">Every upgrade needed for your targets, prerequisites included, in an order the game allows. ' +
        'Rule: Keep first (when you have a Keep target, finish what the next Keep level needs, then the Keep), ' +
        'otherwise the quickest available upgrade next. The total cost is the same in any order.</div>';
    if (o.stuck) html += '<div class="bcNote bcNeedShort">Some upgrades could not be placed: their prerequisites loop in the game data.</div>';
    html += '<div class="bcDetails"><table class="bcLevelTable bcOrderTable"><thead><tr><th>#</th><th>Upgrade</th><th>Why</th><th>Cost</th><th>Time</th><th>Done after (one builder)</th></tr></thead><tbody>';
    var elapsed = 0;
    rows.forEach(function (r, idx) {
        elapsed += r.time;
        var name = (r.n > 1 ? r.n + '&times; ' : '') + '<b>' + bcEsc(bcName(r.key)) + '</b> ' +
            (r.to - r.from > 1 ? 'Lv ' + (r.from + 1) + '&ndash;' + r.to : 'Lv ' + r.to);
        if (r.other.length) name += '<div class="bcOrderOther">Also needs: ' + r.other.map(bcEsc).join(', ') + '</div>';
        html += '<tr class="' + (r.target ? 'bcOrderTarget' : 'bcOrderPre') + '"><td>' + (idx + 1) + '</td>' +
            '<td>' + name + '</td>' +
            '<td class="bcNowrap">' + (r.target ? 'Target' : 'Prerequisite') + '</td>' +
            '<td>' + bcCostsHtml(r.costs) + '</td>' +
            '<td class="bcNowrap">' + (r.time ? bcTime(r.time) : '') + '</td>' +
            '<td class="bcNowrap">' + bcTime(elapsed) + '</td></tr>';
    });
    return html + '</tbody></table></div>';
}

function bcRefreshCard(key) {
    var card = document.getElementById('bc-card-' + key);
    if (!card) return;
    var p = bcPlan[key];
    var r = bcPlanned(key);
    var planned = p.d > p.c;
    var c = bcCache || bcCompute();
    var have = c.I[key][0] || 0, need = c.F[key][0] || 0;
    var auto = !planned && need > have;
    card.classList.toggle('bcPlanned', planned);
    card.classList.toggle('bcAuto', auto);
    card.style.display = (bcPlannedOnly && !planned && !auto) ? 'none' : '';

    var s = '';
    if (have > p.c) {
        s += '<div class="bcMuted">You already have Lv ' + have + (c.I[key].length > 1 ? ' (highest)' : '') +
            ': your other current levels require it.</div>';
    }
    if (auto) {
        var nAuto = c.F[key].filter(function (lv, i) { return lv > (c.I[key][i] || 0); }).length;
        s += '<div class="bcAutoNote">Needed for your targets: ' + (nAuto > 1 ? nAuto + '&times; ' : '') + 'Lv ' + need +
            '. Counted in the total and the build order.</div>';
    }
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
        (buildingData[key][p.d - 1].pre || []).forEach(function (q) { if (q[0] !== 'Keep') needs.push(bcPreText(q)); });
        bcOtherReqs(buildingData[key][p.d - 1]).forEach(function (q) { needs.push(bcEsc(q)); });
        if (needs.length) s += '<div class="bcNeeds">Lv ' + p.d + ' needs: ' + needs.join(', ') + '</div>';
        var cc = c.card[key];
        if (cc && cc.pre.levels > 0) {
            s += '<div class="bcPreBox"><div class="bcPreTitle">+ prerequisites (' + bcByText(cc.by, key) + ')</div>' +
                '<div>' + bcCostsHtml(cc.pre.costs) + '</div>' +
                '<div class="bcPreTitle">Total with prerequisites</div><div class="bcSumCosts">' + bcCostsHtml(cc.withPre.costs) + '</div>' +
                '<div class="bcMeta">' + cc.withPre.levels + ' upgrades &middot; &#9203; ' + bcTime(cc.withPre.time) + '</div></div>';
        }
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
        (lv.pre || []).forEach(function (q) { needs.push(bcPreText(q)); });
        bcOtherReqs(lv).forEach(function (q) { needs.push(bcEsc(q)); });
        html += '<tr class="' + (i < p.c ? 'bcDone' : '') + '"><td>' + (i + 1) + '</td>' +
            '<td>' + bcCostsHtml(bcLevelCosts(lv)) + '</td>' +
            '<td class="bcNowrap">' + (lv.time ? bcTime(lv.time) : '') + '</td>' +
            '<td>' + bcNum(lv.power || 0) + '</td>' +
            '<td class="bcNeedsCell">' + needs.join(', ') + '</td></tr>';
    }
    return html + '</tbody></table>';
}

function bcRefreshTotals() {
    var c = bcCache || bcCompute();
    var totals = c.all.costs, time = c.all.time, power = c.all.power, levels = c.all.levels;
    var buildings = Object.keys(c.all.by).length;
    var keep = (c.F.Keep && c.F.Keep[0] > c.I.Keep[0]) ? c.F.Keep[0] : 0;
    var html = '<div class="rtTotalsBar"><span class="rtTotalsTitle">Total Cost:</span>';
    if (!levels) {
        html += 'Nothing planned yet &mdash; set a target level above the current one.';
    } else {
        html += bcCostsHtml(totals);
        var meta = [levels + ' upgrade' + (levels === 1 ? '' : 's') + ' across ' + buildings + ' building' + (buildings === 1 ? '' : 's')];
        if (time) meta.push('total build time ' + bcTime(time));
        if (power) meta.push('+' + bcNum(power) + ' power');
        if (keep) meta.push('takes Keep to ' + keep);
        html += '<span class="rtTime">' + meta.join(' &middot; ') + '</span>';
    }
    html += '</div>';
    if (levels && c.pre.levels > 0) {
        html += '<div class="rtTotalsBar bcPreBar"><span class="rtTotalsTitle">Of which prerequisites:</span>' +
            bcCostsHtml(c.pre.costs) + '<span class="rtTime">' + c.pre.levels + ' upgrade' + (c.pre.levels === 1 ? '' : 's') +
            ' you did not set as targets &middot; see the Build Order tab</span></div>';
    }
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
    var min = field === 'n' ? 1 : field === 'd' ? bcPlan[key].c : 0;
    if (input.value === '' && !commit) return; // mid-edit: wait for a number
    // Mid-edit a target below current may be the first digit of a bigger one.
    if (!commit && field === 'd' && parseInt(input.value, 10) < min) return;
    var v = bcClamp(input.value, min, max);
    if (commit || String(v) !== input.value) input.value = v;
    bcSet(key, field, v);
}
function bcStep(key, field, delta) {
    var max = field === 'n' ? 99 : buildingData[key].length;
    var min = field === 'n' ? 1 : field === 'd' ? bcPlan[key].c : 0;
    var v = bcClamp(bcPlan[key][field] + delta, min, max);
    document.getElementById('bc-' + key + '-' + field).value = v;
    bcSet(key, field, v);
}
function bcSet(key, field, v) {
    bcPlan[key][field] = v;
    // The target is always at least the current level: raising current
    // past it drags the target along.
    if (field === 'c' && bcPlan[key].d < v) {
        bcPlan[key].d = v;
        document.getElementById('bc-' + key + '-d').value = v;
    }
    if (field === 'c' || field === 'n') bcFillImplied();
    bcSavePlan();
    bcRefreshAll(); // prerequisites tie every card to every other
}
// A current level means its prerequisites are already built: raise every
// other building's Current (and How many) to what your levels require, so
// Keep 35 fills in the Watchtowers, Academy etc. it needed. Only raises.
function bcFillImplied() {
    var I = bcInitialState();
    Object.keys(bcPlan).forEach(function (key) {
        var p = bcPlan[key], a = I[key].filter(function (lv) { return lv > 0; });
        if (!a.length) return;
        var changed = false;
        if (bcHasCount(key)) {
            if (a.length > p.n) { p.n = Math.min(99, a.length); changed = true; }
            var lo = Math.min.apply(null, a.slice(0, p.n).concat(a.length < p.n ? [p.c] : []));
            if (lo > p.c) { p.c = lo; changed = true; }
        } else if (a[0] > p.c) { p.c = a[0]; changed = true; }
        if (!changed) return;
        if (p.d < p.c) p.d = p.c;
        ['c', 'd', 'n'].forEach(function (f) {
            var el = document.getElementById('bc-' + key + '-' + f);
            if (el) el.value = p[f];
        });
    });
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
