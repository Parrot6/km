// Multi-Simulator sheet: breeding odds for up to 50 noble pairs, taken
// from the nobles sheet's current display/ranking settings.
// Two engines: Predictive (exact count distribution) and Monte Carlo
// (count-only dice rolls, like the nursery's Stats Only mode).
var multiSimPairs = [];
var multiSimSource = '';
var multiSimEngine = 'montecarlo'; // 'predictive' | 'montecarlo' - defaults to Monte Carlo Simulation
var multiSimMetric = 'atleast';   // 'expected' | 'exact' | 'atleast' - default "% of # IT or higher"
var multiSimCount = 1;
var multiSimCountChosen = false;   // until the user picks a count, the count sits at the 2nd-highest IT on offer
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
            pairs.push({ a: e.name, b: e.name2, score: parseFloat(e.score), rankEntry: e });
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
                var A = nobleByKey(names[i]), B = nobleByKey(names[j]);
                if (!A || !B) continue;
                if (multiSimGenderBlocked(A, B)) continue;
                pairs.push({ a: names[i], b: names[j], score: null });
            }
        }
    }
    pairs = pairs.slice(0, 50);
    pairs.forEach(function (p) {
        var A = nobleByKey(p.a), B = nobleByKey(p.b);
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

// The nobles sheet's ranked-mode summary line, verbatim (text + colour),
// shown at the top of the Multi-Simulator whenever ranking is active.
function multiSimSummaryText() {
    if (nobleView.rankCategory == null) return '';
    return 'Showing (best "' + nobleView.rankCategory + '" partner) ' + nobleView.rankMetric
        + (nobleView.rankMetric != "Breeding Score" ? " ranked - (Only top 10% of scored pairs considered)" : " [avg of max roll and avg min roll]")
        + (NoblesByRank.length > 49 ? " - showing 50 results of" : "") + " " + NoblesByRank.length + " matches";
}

function initializeMultiSimScreen() {
    multiSimMcRunId++; // cancel any Monte Carlo run in flight
    document.getElementById('multiSimResults').style.display = 'none';
    document.getElementById('multiSimMain').style.display = 'block';
    document.getElementById('multiSimPairPreview').style.display = 'none';
    // Pairs come only from a breeding-pairs ranking on the nobles page:
    // Compare All Breeding Combinations, or a suitor's ranked candidates.
    // A plain singles ranking (e.g. Rank by Combat) has no pairs → prompt.
    if (nobleView.rankCategory == null || (!nobleView.compareAll && !SelectedSuitor)) {
        multiSimPairs = [];
        document.getElementById('multiSimSource').innerText = '';
        document.getElementById('multiSimControls').style.display = 'none';
        document.getElementById('multiSimNoRanking').style.display = 'block';
        return;
    }
    document.getElementById('multiSimNoRanking').style.display = 'none';
    document.getElementById('multiSimControls').style.display = 'block';
    multiSimPairs = multiSimBuildPairs();
    document.getElementById('multiSimSource').innerText = multiSimSummaryText();
    renderMultiSimPairList();
}

function renderMultiSimPairList() {
    var list = document.getElementById('multiSimPairList');
    list.innerHTML = '';
    multiSimPairs.forEach(function (p, idx) {
        var row = document.createElement('div');
        row.className = 'multiSimPairRow';
        var meta = 'Average IT ' + p.expected.toFixed(2) + ' · Matching ' + p.matching + ' · Unique ' + p.unique;
        if (p.score != null && !isNaN(p.score)) meta = 'Score ' + p.score.toFixed(1) + ' · ' + meta;
        row.innerHTML = '<input type="checkbox" class="multiSimPairCheck" data-idx="' + idx + '"' + (p.selected ? ' checked' : '') + '>'
            + '<span class="multiSimPairNames">' + p.a + ' × ' + p.b + '</span>'
            + '<span class="multiSimPairMeta">' + meta + '</span>'
            + '<button type="button" class="multiSimEyeBtn" data-idx="' + idx + '" title="Preview this pair" aria-label="Preview this pair"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg></button>';
        list.appendChild(row);
    });
    list.querySelectorAll('.multiSimPairCheck').forEach(function (cb) {
        cb.addEventListener('change', function () {
            multiSimPairs[parseInt(cb.getAttribute('data-idx'))].selected = cb.checked;
            multiSimSyncRunBar();
        });
    });
    list.querySelectorAll('.multiSimPairNames').forEach(function (el) {
        el.addEventListener('click', function () {
            var cb = el.parentElement.querySelector('.multiSimPairCheck');
            cb.checked = !cb.checked;
            cb.dispatchEvent(new Event('change'));
        });
    });
    list.querySelectorAll('.multiSimEyeBtn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            multiSimPreviewPair(multiSimPairs[parseInt(btn.getAttribute('data-idx'))]);
        });
    });
    multiSimSyncRunBar();
}

// Popup showing the couple exactly as a Compare All pair renders on the
// nobles sheet — the two ranked tiles side by side with the compare stat
// panel below — ultra condensed so the whole couple fits at once.
function multiSimPreviewPair(pair) {
    var body = document.getElementById('multiSimPairPreviewBody');
    body.innerHTML = '';
    var zoom = document.createElement('div');
    zoom.className = 'multiSimPreviewZoom';
    var row = document.createElement('div');
    row.classList = "row gx-1";
    var col1 = document.createElement('div');
    var col2 = document.createElement('div');
    var col3 = document.createElement('div');
    col1.classList = "col-6";
    col2.classList = "col-6";
    col3.classList = "col-12";
    row.appendChild(col1);
    row.appendChild(col2);
    row.appendChild(col3);
    var entry = pair.rankEntry;
    if (entry) {
        var ul = document.createElement('ul');
        ul.classList = "breakdownList text-center ps-0";
        ul.style.color = "white";
        for (var key in entry.breakdown) {
            var thisBreakdown = entry.breakdown[key];
            var li = document.createElement('li');
            if (thisBreakdown.html) {
                li.innerHTML = "<span style='font-size:10'>" + key + "</span>";
                li.appendChild(thisBreakdown.html.cloneNode(true)); // clone: the originals stay on the nobles sheet
                ul.appendChild(li);
            } else {
                li.innerHTML = key + ": " + thisBreakdown.score;
                if (thisBreakdown.score != "") {
                    ul.appendChild(li);
                }
            }
        }
        var liScore = document.createElement('li');
        liScore.innerHTML = "Breeding Score" + ": " + entry.score;
        ul.prepend(liScore);
        var liRank = document.createElement('li');
        liRank.innerHTML = "#" + entry.rank;
        ul.prepend(liRank);
        col3.appendChild(ul);
        Nobles[entry.name].DrawRankedNoble(col1, { score: entry.nameScore }, true);
        Nobles[entry.name2].DrawRankedNoble(col2, { score: entry.name2Score }, true);
    } else {
        Nobles[pair.a].copy().DrawNoble(col1, true);
        Nobles[pair.b].copy().DrawNoble(col2, true);
    }
    zoom.appendChild(row);
    // The zoomed couple scrolls horizontally if it still cannot fit
    // (very narrow screens) instead of being clipped by the card.
    var scroll = document.createElement('div');
    scroll.className = 'multiSimPreviewScroll';
    scroll.appendChild(zoom);
    body.appendChild(scroll);
    document.getElementById('multiSimPairPreview').style.display = 'block';
}

function closeMultiSimPairPreview() {
    document.getElementById('multiSimPairPreview').style.display = 'none';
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

// Modify Pairs: go to the Nobles sheet with the Rank panel open and the
// Compare All Breeding Combinations section highlighted - that section
// is what decides which pairs the Multi-Simulator gets.
function multiSimModifyPairs() {
    location.hash = '#nobles';
    setTimeout(function () {
        var pop = document.getElementById('nobleRankPop');
        if (pop && pop.style.display != 'block') toggleNobleRankPop();
        var block = document.getElementById('nobleCompareBlock');
        if (block) {
            block.classList.add('nobleCompareHighlight');
            setTimeout(function () { block.classList.remove('nobleCompareHighlight'); }, 2600);
        }
    }, 60);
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
    multiSimCountChosen = true;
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

// Monte Carlo percentage values also carry their raw tally: 1,234 [0.001%]
function multiSimFormatPairValue(p) {
    var v = multiSimMetricValue(p);
    if (multiSimEngine == 'montecarlo' && p.mcDist && multiSimMetric != 'expected') {
        var prob = multiSimMetric == 'exact'
            ? (p.mcDist[multiSimCount] || 0)
            : p.mcDist.slice(multiSimCount).reduce(function (s, x) { return s + x; }, 0);
        return Math.round(prob * multiSimMcTrials).toLocaleString('en-US') + ' [' + multiSimFormatValue(v) + ']';
    }
    return multiSimFormatValue(v);
}

function multiSimFormatValue(v) {
    return multiSimMetric == 'expected' ? v.toFixed(2) : v.toFixed(3) + '%';
}

// Highest inherited count worth offering: one a baby could realistically
// be born with — some selected pair must have a real chance of it
// (Monte Carlo: it actually happened; Predictive: at least 0.01%).
function multiSimMaxCount(selected) {
    var threshold = multiSimEngine == 'montecarlo' ? 0 : 0.0001;
    var maxK = 0;
    selected.forEach(function (p) {
        var dist = multiSimDistFor(p);
        for (var k = 0; k < dist.length; k++) {
            if (dist[k] > threshold && k > maxK) maxK = k;
        }
    });
    return maxK;
}

function renderMultiSimResults() {
    var wrap = document.getElementById('multiSimResultsBody');
    var selected = multiSimPairs.filter(function (p) { return p.selected; });
    var maxK = multiSimMaxCount(selected);
    if (!multiSimCountChosen) multiSimCount = Math.max(0, maxK - 1);
    else if (multiSimCount > maxK) multiSimCount = maxK;

    var html = '';
    // Engine switch (Predictive <-> Monte Carlo)
    html += '<div class="multiSimControlRow">'
        + '<span class="multiSimControlLabel">Predictive</span>'
        + '<label class="multiSimSwitch"><input type="checkbox" id="multiSimEngineSwitch" onchange="multiSimSetEngine(this.checked ? \'montecarlo\' : \'predictive\')"' + (multiSimEngine == 'montecarlo' ? ' checked' : '') + '><span class="multiSimSlider"></span></label>'
        + '<span class="multiSimControlLabel">Monte Carlo Simulation</span>'
        + '</div>';
    if (multiSimEngine == 'montecarlo') {
        html += '<div class="multiSimControlRow">'
            + '<span class="multiSimControlLabel">Babies per breeding pair</span>'
            + '<select id="multiSimTrialsSelect" onchange="multiSimSetTrials(parseInt(this.value))">'
            + [1000, 10000, 100000, 1000000, 10000000].map(function (t) {
                return '<option value="' + t + '"' + (multiSimMcTrials == t ? ' selected' : '') + '>' + t.toLocaleString() + '</option>';
            }).join('')
            + '</select></div>'
            + '<div id="multiSimProgress" class="multiSimProgress"></div>';
    }
    // Metric + count combo boxes
    html += '<div class="multiSimControlRow">'
        + '<span class="multiSimControlLabel">Show</span>'
        + '<select id="multiSimMetricSelect" onchange="multiSimSetMetric(this.value)">'
        + '<option value="expected"' + (multiSimMetric == 'expected' ? ' selected' : '') + '>Average IT</option>'
        + '<option value="exact"' + (multiSimMetric == 'exact' ? ' selected' : '') + '>% of # IT</option>'
        + '<option value="atleast"' + (multiSimMetric == 'atleast' ? ' selected' : '') + '>% of # IT or higher</option>'
        + '</select>';
    if (multiSimMetric != 'expected') {
        html += '<select id="multiSimCountSelect" onchange="multiSimSetCount(parseInt(this.value))">';
        for (var k = 0; k <= maxK; k++) {
            html += '<option value="' + k + '"' + (multiSimCount == k ? ' selected' : '') + '>' + k + ' IT</option>';
        }
        html += '</select>';
    }
    html += '</div>';
    html += '<p class="builderSettingsHint">Tap a pair to load it into the Nursery.</p>';
    if (!selected.length) {
        html += '<p class="multiSimEmpty">No pairs selected.</p>';
        wrap.innerHTML = html;
        return;
    }
    // Horizontal bar chart — selected pairs in pair order, label inside.
    // Its title states what the values mean for the current metric.
    var chartTitle = multiSimMetric == 'expected'
        ? 'Average Number of Traits per Baby'
        : multiSimMetric == 'exact'
            ? 'Number of exactly ' + multiSimCount + ' IT Babies'
            : 'Number of ' + multiSimCount + '+ IT Babies produced';
    var maxV = 0;
    selected.forEach(function (p) { maxV = Math.max(maxV, multiSimMetricValue(p)); });
    html += '<h3 class="multiSimRankTitle multiSimChartTitle">' + chartTitle + '</h3><div class="multiSimHChart">';
    selected.forEach(function (p) {
        var v = multiSimMetricValue(p);
        var w = maxV > 0 ? Math.max(2, v / maxV * 100) : 2;
        html += '<div class="multiSimHBar" data-a="' + p.a + '" data-b="' + p.b + '">'
            + '<div class="multiSimHFill" style="width:' + w + '%"></div>'
            + '<span class="multiSimHName">' + p.a + ' × ' + p.b + '</span>'
            + '<span class="multiSimHVal">' + multiSimFormatPairValue(p) + '</span></div>';
    });
    html += '</div>';
    // Ranking — sorted desc by the current metric
    var ranked = selected.slice().sort(function (x, y) { return multiSimMetricValue(y) - multiSimMetricValue(x); });
    html += '<h3 class="multiSimRankTitle">Results Ranking</h3><div class="multiSimRankList">';
    ranked.forEach(function (p, i) {
        html += '<div class="multiSimRankRow" data-a="' + p.a + '" data-b="' + p.b + '">'
            + '<span class="multiSimRankNum">' + (i + 1) + '</span>'
            + '<span class="multiSimRankNames">' + p.a + ' × ' + p.b + '</span>'
            + '<span class="multiSimRankVal">' + multiSimFormatPairValue(p) + '</span></div>';
    });
    html += '</div>';
    wrap.innerHTML = html;
    wrap.querySelectorAll('.multiSimRankRow, .multiSimHBar').forEach(function (el) {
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
