// Multi-Simulator sheet: breeding odds for up to 50 noble pairs, taken
// from the nobles sheet's current display/ranking settings.
// Two engines: Predictive (exact count distribution) and Monte Carlo
// (count-only dice rolls, like the nursery's Stats Only mode).
var multiSimPairs = [];
var multiSimSource = '';
var multiSimEngine = 'predictive'; // 'predictive' | 'montecarlo'
var multiSimMetric = 'expected';   // 'expected' | 'exact' | 'atleast'
var multiSimCount = 1;
var multiSimMcTrials = 10000;
var multiSimMcRunId = 0;

function multiSimGenderBlocked(a, b) {
    // The pairing rule from the nobles sheet: only defined + equal blocks.
    return !!(a.Gender && b.Gender && a.Gender == b.Gender);
}

// Per-trait inheritance chances for a pair, following makeBaby() exactly:
// every trait entry in either parent's Inherited/Innate lists (skipping
// the 'Other' category) rolls at TraitInheretChance; a trait carried by
// both parents (or twice by one) gets one roll per entry.
function multiSimPairTraitData(a, b) {
    var rolls = {};
    [a, b].forEach(function (n) {
        [n.InheretedTraits, n.InnateTraits].forEach(function (list) {
            for (var id in list) {
                var t = list[id];
                if (t.Catagory && t.Catagory.includes('Other')) continue;
                rolls[id] = (rolls[id] || 0) + 1;
            }
        });
    });
    var probs = [];
    var matching = 0, unique = 0;
    var idsA = {};
    [a.InheretedTraits, a.InnateTraits].forEach(function (list) {
        for (var id in list) {
            var t = list[id];
            if (t.Catagory && t.Catagory.includes('Other')) continue;
            idsA[id] = true;
        }
    });
    for (var id in rolls) {
        var inB = false;
        if (idsA[id]) {
            // present in a; matching only if also in b
            inB = !!((b.InheretedTraits && b.InheretedTraits[id]) || (b.InnateTraits && b.InnateTraits[id]));
        }
        var p = 1 - Math.pow(1 - TraitInheretChance / 100, rolls[id]);
        probs.push(p);
        if (rolls[id] > 1 && inB) matching++; else unique++;
    }
    return { probs: probs, matching: matching, unique: unique };
}

// Exact distribution of the inherited-trait count: DP convolution of the
// per-trait Bernoulli probabilities (Poisson-binomial).
function multiSimDistribution(probs) {
    var dist = [1];
    probs.forEach(function (p) {
        var next = new Array(dist.length + 1).fill(0);
        for (var k = 0; k < dist.length; k++) {
            next[k] += dist[k] * (1 - p);
            next[k + 1] += dist[k] * p;
        }
        dist = next;
    });
    return dist;
}

function multiSimExpected(dist) {
    var e = 0;
    for (var k = 0; k < dist.length; k++) e += k * dist[k];
    return e;
}

function multiSimBuildPairs() {
    rankNobles();
    var pairs = [];
    if (SelectedSuitor && nobleView.rankCategory) {
        multiSimSource = 'Suitor ' + SelectedSuitor.Name + ' · ' + nobleView.rankCategory + ' ranking';
        NoblesByRank.forEach(function (e) {
            if (e.name2) return;
            if (e.name == SelectedSuitor.Name) return;
            pairs.push({ a: SelectedSuitor.Name, b: e.name, score: parseFloat(e.score) });
        });
    } else if (nobleView.compareAll && nobleView.rankCategory) {
        multiSimSource = 'Compare All · ' + nobleView.rankCategory + ' · Ranked by ' + nobleView.rankMetric;
        NoblesByRank.forEach(function (e) {
            if (!e.name2) return;
            pairs.push({ a: e.name, b: e.name2, score: parseFloat(e.score) });
        });
    } else {
        // All allowed pairs among the visible nobles, in the governing
        // order: the ranked singles order when a category is set, else
        // the plain display order.
        var names;
        if (nobleView.rankCategory) {
            multiSimSource = nobleView.rankCategory + ' ranking order';
            names = NoblesByRank.filter(function (e) { return !e.name2; }).map(function (e) { return e.name; });
        } else {
            multiSimSource = 'All visible nobles · ' + (nobleView.sort == 'oldest' ? 'Oldest first' : 'Newest first');
            names = Object.keys(Nobles).filter(nobleListVisible);
            if (nobleView.sort != 'oldest') names.reverse();
        }
        for (var i = 0; i < names.length; i++) {
            for (var j = i + 1; j < names.length; j++) {
                var A = Nobles[names[i]], B = Nobles[names[j]];
                if (!A || !B) continue;
                if (multiSimGenderBlocked(A, B)) continue;
                pairs.push({ a: names[i], b: names[j], score: null });
            }
        }
    }
    pairs = pairs.slice(0, 50);
    pairs.forEach(function (p) {
        var A = Nobles[p.a], B = Nobles[p.b];
        var td = multiSimPairTraitData(A, B);
        p.unique = td.unique;
        p.matching = td.matching;
        p.probs = td.probs;
        p.dist = multiSimDistribution(td.probs);
        p.expected = multiSimExpected(p.dist);
        p.selected = true;
        p.mcDist = null;
    });
    return pairs;
}

function initializeMultiSimScreen() {
    multiSimMcRunId++; // cancel any Monte Carlo run in flight
    multiSimPairs = multiSimBuildPairs();
    document.getElementById('multiSimResults').style.display = 'none';
    document.getElementById('multiSimMain').style.display = 'block';
    document.getElementById('multiSimSource').innerText = multiSimPairs.length
        ? multiSimSource + ' · ' + multiSimPairs.length + ' pair' + (multiSimPairs.length == 1 ? '' : 's')
        : 'No breedable pairs under the current nobles settings.';
    renderMultiSimPairList();
}

function renderMultiSimPairList() {
    var list = document.getElementById('multiSimPairList');
    list.innerHTML = '';
    multiSimPairs.forEach(function (p, idx) {
        var row = document.createElement('label');
        row.className = 'multiSimPairRow';
        var meta = 'Expected IT ' + p.expected.toFixed(2) + ' · Matching ' + p.matching + ' · Unique ' + p.unique;
        if (p.score != null && !isNaN(p.score)) meta = 'Score ' + p.score.toFixed(1) + ' · ' + meta;
        row.innerHTML = '<input type="checkbox" class="multiSimPairCheck" data-idx="' + idx + '"' + (p.selected ? ' checked' : '') + '>'
            + '<span class="multiSimPairNames">' + p.a + ' × ' + p.b + '</span>'
            + '<span class="multiSimPairMeta">' + meta + '</span>';
        list.appendChild(row);
    });
    list.querySelectorAll('.multiSimPairCheck').forEach(function (cb) {
        cb.addEventListener('change', function () {
            multiSimPairs[parseInt(cb.getAttribute('data-idx'))].selected = cb.checked;
            multiSimSyncRunBar();
        });
    });
    multiSimSyncRunBar();
}

function multiSimSyncRunBar() {
    var n = multiSimPairs.filter(function (p) { return p.selected; }).length;
    document.getElementById('multiSimSelectedCount').innerText = 'Selected: ' + n + ' / ' + multiSimPairs.length;
    var btn = document.getElementById('multiSimRunBtn');
    btn.innerText = 'Run Multi-Simulation (' + n + ')';
    btn.disabled = n == 0;
}

function multiSimSelectAll(on) {
    multiSimPairs.forEach(function (p) { p.selected = on; });
    renderMultiSimPairList();
}

function multiSimApplyBulkFilters() {
    var minU = parseInt(document.getElementById('multiSimMinUnique').value);
    var maxM = parseInt(document.getElementById('multiSimMaxMatching').value);
    multiSimPairs.forEach(function (p) {
        var ok = true;
        if (!isNaN(minU) && p.unique < minU) ok = false;
        if (!isNaN(maxM) && p.matching > maxM) ok = false;
        p.selected = ok;
    });
    renderMultiSimPairList();
}

function openMultiSimFromRank() {
    toggleNobleRankPop();
    document.location.href = BaseUrl('#multiSim');
}

function multiSimShowResults() {
    document.getElementById('multiSimMain').style.display = 'none';
    document.getElementById('multiSimResults').style.display = 'block';
    renderMultiSimResults();
    if (multiSimEngine == 'montecarlo' && multiSimPairs.some(function (p) { return p.selected && !p.mcDist; })) {
        multiSimRunMonteCarlo();
    }
}

function multiSimBackToPairs() {
    multiSimMcRunId++;
    document.getElementById('multiSimResults').style.display = 'none';
    document.getElementById('multiSimMain').style.display = 'block';
}

function multiSimSetEngine(engine) {
    multiSimEngine = engine;
    multiSimMcRunId++;
    renderMultiSimResults();
    if (engine == 'montecarlo' && multiSimPairs.some(function (p) { return p.selected && !p.mcDist; })) {
        multiSimRunMonteCarlo();
    }
}

function multiSimSetMetric(metric) {
    multiSimMetric = metric;
    renderMultiSimResults();
}

function multiSimSetCount(k) {
    multiSimCount = k;
    renderMultiSimResults();
}

function multiSimSetTrials(trials) {
    multiSimMcTrials = trials;
    multiSimPairs.forEach(function (p) { p.mcDist = null; });
    renderMultiSimResults();
    if (multiSimEngine == 'montecarlo') multiSimRunMonteCarlo();
}

function multiSimDistFor(p) {
    return multiSimEngine == 'montecarlo' && p.mcDist ? p.mcDist : p.dist;
}

function multiSimMetricValue(p) {
    var dist = multiSimDistFor(p);
    if (multiSimMetric == 'expected') return multiSimExpected(dist);
    if (multiSimMetric == 'exact') return (dist[multiSimCount] || 0) * 100;
    var s = 0;
    for (var k = multiSimCount; k < dist.length; k++) s += dist[k];
    return s * 100;
}

function multiSimFormatValue(v) {
    return multiSimMetric == 'expected' ? v.toFixed(2) : v.toFixed(3) + '%';
}

function renderMultiSimResults() {
    var wrap = document.getElementById('multiSimResultsBody');
    var selected = multiSimPairs.filter(function (p) { return p.selected; });
    var maxK = 0;
    selected.forEach(function (p) { maxK = Math.max(maxK, p.dist.length - 1); });
    if (multiSimCount > maxK) multiSimCount = maxK;

    var html = '';
    // Engine toggle
    html += '<div class="nobleChipRow">'
        + '<span class="noblePopLabel multiSimInlineLabel">Engine</span>'
        + '<button type="button" class="nobleChip' + (multiSimEngine == 'predictive' ? ' selected' : '') + '" onclick="multiSimSetEngine(\'predictive\')">Predictive</button>'
        + '<button type="button" class="nobleChip' + (multiSimEngine == 'montecarlo' ? ' selected' : '') + '" onclick="multiSimSetEngine(\'montecarlo\')">Monte Carlo</button>'
        + '</div>';
    if (multiSimEngine == 'montecarlo') {
        html += '<div class="nobleChipRow">'
            + '<span class="noblePopLabel multiSimInlineLabel">Trials per pair</span>'
            + [1000, 10000, 100000].map(function (t) {
                return '<button type="button" class="nobleChip' + (multiSimMcTrials == t ? ' selected' : '') + '" onclick="multiSimSetTrials(' + t + ')">' + t.toLocaleString() + '</button>';
            }).join('')
            + '</div>'
            + '<div id="multiSimProgress" class="multiSimProgress"></div>';
    }
    // Metric chips
    html += '<div class="nobleChipRow">'
        + '<span class="noblePopLabel multiSimInlineLabel">Show</span>'
        + '<button type="button" class="nobleChip' + (multiSimMetric == 'expected' ? ' selected' : '') + '" onclick="multiSimSetMetric(\'expected\')">Expected IT</button>'
        + '<button type="button" class="nobleChip' + (multiSimMetric == 'exact' ? ' selected' : '') + '" onclick="multiSimSetMetric(\'exact\')">Chance of K IT</button>'
        + '<button type="button" class="nobleChip' + (multiSimMetric == 'atleast' ? ' selected' : '') + '" onclick="multiSimSetMetric(\'atleast\')">Chance of K+ IT</button>'
        + '</div>';
    // Count chips
    if (multiSimMetric != 'expected') {
        html += '<div class="nobleChipRow multiSimCountRow">';
        for (var k = 0; k <= maxK; k++) {
            html += '<button type="button" class="nobleChip' + (multiSimCount == k ? ' selected' : '') + '" onclick="multiSimSetCount(' + k + ')">' + k + ' IT</button>';
        }
        html += '</div>';
    }
    if (!selected.length) {
        html += '<p class="multiSimEmpty">No pairs selected.</p>';
        wrap.innerHTML = html;
        return;
    }
    // Chart — selected pairs in pair order
    var maxV = 0;
    selected.forEach(function (p) { maxV = Math.max(maxV, multiSimMetricValue(p)); });
    html += '<div class="multiSimChart">';
    selected.forEach(function (p) {
        var v = multiSimMetricValue(p);
        var h = maxV > 0 ? Math.max(2, Math.round(v / maxV * 64)) : 2;
        html += '<div class="multiSimChartCol" data-a="' + p.a + '" data-b="' + p.b + '">'
            + '<div class="multiSimChartVal">' + multiSimFormatValue(v) + '</div>'
            + '<div class="multiSimChartBar" style="height:' + h + 'px"></div>'
            + '<div class="multiSimChartLab">' + p.a + ' × ' + p.b + '</div></div>';
    });
    html += '</div>';
    // Ranking — sorted desc by the current metric
    var ranked = selected.slice().sort(function (x, y) { return multiSimMetricValue(y) - multiSimMetricValue(x); });
    html += '<h3 class="multiSimRankTitle">Results Ranking</h3><div class="multiSimRankList">';
    ranked.forEach(function (p, i) {
        html += '<div class="multiSimRankRow" data-a="' + p.a + '" data-b="' + p.b + '">'
            + '<span class="multiSimRankNum">' + (i + 1) + '</span>'
            + '<span class="multiSimRankNames">' + p.a + ' × ' + p.b + '</span>'
            + '<span class="multiSimRankVal">' + multiSimFormatValue(multiSimMetricValue(p)) + '</span></div>';
    });
    html += '</div><p class="builderSettingsHint">Tap a pair to load it into the Nursery.</p>';
    wrap.innerHTML = html;
    wrap.querySelectorAll('.multiSimRankRow, .multiSimChartCol').forEach(function (el) {
        el.addEventListener('click', function () {
            multiSimLoadNurseryPair(el.getAttribute('data-a'), el.getAttribute('data-b'));
        });
    });
}

// Chunked count-only Monte Carlo: each trial rolls once per trait at its
// exact inheritance probability (equivalent for counts, much faster than
// rolling every parent entry). Progress + cancel via multiSimMcRunId.
function multiSimRunMonteCarlo() {
    var runId = ++multiSimMcRunId;
    var targets = multiSimPairs.filter(function (p) { return p.selected && !p.mcDist; });
    if (!targets.length) { renderMultiSimResults(); return; }
    var pairIdx = 0, trialsDone = 0, tallies = null;
    var progressEl = function () { return document.getElementById('multiSimProgress'); };
    function startPair() {
        var p = targets[pairIdx];
        tallies = new Array(p.probs.length + 1).fill(0);
        trialsDone = 0;
    }
    startPair();
    function slice() {
        if (runId != multiSimMcRunId) return; // cancelled / superseded
        var deadline = performance.now() + 12;
        while (performance.now() < deadline) {
            var p = targets[pairIdx];
            for (var t = 0; t < 400 && trialsDone < multiSimMcTrials; t++) {
                var c = 0;
                for (var i = 0; i < p.probs.length; i++) if (Math.random() < p.probs[i]) c++;
                tallies[c]++;
                trialsDone++;
            }
            if (trialsDone >= multiSimMcTrials) {
                p.mcDist = tallies.map(function (n) { return n / multiSimMcTrials; });
                pairIdx++;
                if (pairIdx >= targets.length) {
                    var el = progressEl(); if (el) el.innerText = '';
                    renderMultiSimResults();
                    return;
                }
                startPair();
            }
        }
        var el2 = progressEl();
        if (el2) el2.innerText = 'Simulating pair ' + (pairIdx + 1) + ' / ' + targets.length + ' · ' + Math.floor(trialsDone / multiSimMcTrials * 100) + '%';
        setTimeout(slice, 0);
    }
    slice();
}

function multiSimCancelMonteCarlo() {
    multiSimMcRunId++;
    renderMultiSimResults();
}

// Load a pair into the nursery: defined Female → XX, defined Male → XY,
// an undefined-gender noble takes the slot that is left.
function multiSimLoadNurseryPair(nameA, nameB) {
    var A = Nobles[nameA], B = Nobles[nameB];
    if (!A || !B) return;
    var xx = null, xy = null;
    [A, B].forEach(function (n) {
        if (n.Gender == 'Female' && !xx) xx = n;
        else if (n.Gender == 'Male' && !xy) xy = n;
    });
    [A, B].forEach(function (n) {
        if (n != xx && n != xy) { if (!xx) xx = n; else if (!xy) xy = n; }
    });
    SelectedXX = xx;
    SelectedXY = xy;
    saveState();
    deleteBabies();
    document.location.href = BaseUrl('#nursery');
}
