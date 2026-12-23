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
var multiSimPairSort = 'source'; // 'source' | 'totalDesc' | 'matchingDesc' | 'uniqueDesc'
// Sheet-preservation state: the context signature the current pairs were
// built from, the summary line rendered for them, and which view (pair
// list vs results) the user left on screen. initializeMultiSimScreen
// compares the signature on entry: unchanged context restores the sheet
// exactly as left instead of rebuilding (and wiping) the simulation.
var multiSimBuiltSignature = null;
var multiSimBuiltSummary = '';
var multiSimView = 'pairs'; // 'pairs' | 'results'

function multiSimGenderBlocked(a, b) {
    // The pairing rule from the nobles sheet: only defined + equal blocks.
    return !!(a.Gender && b.Gender && a.Gender == b.Gender);
}

// Per-trait inheritance chances for a pair, following makeBaby() exactly:
// every trait entry in either parent's Inherited/Innate lists (skipping
// the 'Other' category) contributes TraitInheretChance; a trait carried
// by both parents rolls ONCE at doubled % (Parrot6, 2026-12-21).
function multiSimPairTraitData(a, b) {
    var rolls = {};
    [a, b].forEach(function (n) {
        [n.InheretedTraits, n.InnateTraits].forEach(function (list) {
            for (var id in list) {
                var t = list[id];
                if (t.Catagory && t.Catagory.includes('Other')) continue;
                if (traitIsNonInheritable(id, t)) continue; // Married (Special) never rolls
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
            if (traitIsNonInheritable(id, t)) continue; // Married (Special) never rolls
            idsA[id] = true;
        }
    });
    for (var id in rolls) {
        var inB = false;
        if (idsA[id]) {
            // present in a; matching only if also in b
            inB = !!((b.InheretedTraits && b.InheretedTraits[id]) || (b.InnateTraits && b.InnateTraits[id]));
        }
        var p = Math.min(1, rolls[id] * TraitInheretChance / 100);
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
            var sortLabels = { newest: 'Newest first', oldest: 'Oldest first', name: 'Name A-Z', role: 'Role / Class' };
            multiSimSource = 'All visible nobles · ' + (sortLabels[nobleView.sort] || 'Newest first');
            names = sortNobleKeys(Object.keys(Nobles).filter(nobleListVisible));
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
        p.rProbs = null;
        p.rDist = null;
        p.rMcDist = null;
    });
    return pairs;
}

// The nobles sheet's ranked-mode summary line, verbatim (text + colour),
// shown at the top of the Multi-Simulator whenever ranking is active.
function multiSimSummaryText() {
    if (nobleView.rankCategory == null) return '';
    return nobleRankSummaryText();
}

// Everything the built pairs (and their trait data) depend on: the
// ranking settings, the pool/restriction state, the list filters, and a
// per-noble fingerprint (tier, level, trait ids). If none of it changed
// while the user was away, the simulation is still valid as left.
function multiSimContextSignature() {
    var parts = [
        nobleView.rankCategory || '',
        nobleView.compareAll ? 'cmp' : '',
        nobleView.rankSub || '',
        nobleView.rankMetric || '',
        SelectedSuitor ? SelectedSuitor.Name : '',
        nobleView.poolAlliance ? ('pool:' + nobleView.poolAllianceId) : '',
        nobleView.restrictCat ? ('res:' + nobleView.restrictCat) : '',
        nobleView.sort, nobleView.gender, nobleView.search,
        multiSimModel
    ];
    Object.keys(Nobles).sort().forEach(function (k) {
        var n = Nobles[k];
        var ids = [];
        [n.InheretedTraits, n.InnateTraits].forEach(function (list) {
            for (var id in list) ids.push(id);
        });
        parts.push(k + ':' + n.Tier + ':' + n.Level + ':' + ids.sort().join(','));
    });
    return parts.join('::');
}

function initializeMultiSimScreen() {
    document.getElementById('multiSimPairPreview').style.display = 'none';
    // Returning to the sheet with the context unchanged (e.g. after
    // loading a pair into the Nursery): restore the simulation exactly
    // as left — pairs, selections, results view, engine/metric/count —
    // instead of rebuilding it from scratch.
    if (multiSimPairs.length && multiSimBuiltSignature === multiSimContextSignature()) {
        document.getElementById('multiSimNoRanking').style.display = 'none';
        document.getElementById('multiSimControls').style.display = 'block';
        document.getElementById('multiSimSource').innerText = multiSimBuiltSummary;
        if (multiSimView == 'results') {
            multiSimShowResults();
        } else {
            document.getElementById('multiSimResults').style.display = 'none';
            document.getElementById('multiSimMain').style.display = 'block';
            renderMultiSimPairList();
        }
        return;
    }
    multiSimMcRunId++; // cancel any Monte Carlo run in flight
    document.getElementById('multiSimResults').style.display = 'none';
    document.getElementById('multiSimMain').style.display = 'block';
    // Pairs come only from a breeding-pairs ranking on the nobles page:
    // Compare All Breeding Combinations, or a suitor's ranked candidates.
    // A plain singles ranking (e.g. Rank by Combat) has no pairs → prompt.
    if (nobleView.rankCategory == null || (!nobleView.compareAll && !SelectedSuitor)) {
        multiSimPairs = [];
        multiSimBuiltSignature = null;
        multiSimBuiltSummary = '';
        multiSimView = 'pairs';
        document.getElementById('multiSimSource').innerText = '';
        document.getElementById('multiSimControls').style.display = 'none';
        document.getElementById('multiSimNoRanking').style.display = 'block';
        return;
    }
    document.getElementById('multiSimNoRanking').style.display = 'none';
    document.getElementById('multiSimControls').style.display = 'block';
    multiSimPairs = multiSimBuildPairs();
    multiSimSortPairs();
    multiSimBuiltSignature = multiSimContextSignature();
    multiSimBuiltSummary = multiSimSummaryText();
    multiSimView = 'pairs';
    document.getElementById('multiSimSource').innerText = multiSimBuiltSummary;
    renderMultiSimPairList();
}

// Pair-row Average IT follows the saved Classic/Recorded model, like
// the results screen and Compare All's Avg IT Baby: Recorded uses the
// per-rarity recorded distribution, Classic the flat-rate one.
function multiSimPairAverageIT(p) {
    if (multiSimModel == 'recorded') {
        if (!p.rDist) multiSimRecordedCompute(p);
        if (p.rDist) return multiSimExpected(p.rDist);
    }
    return p.expected;
}

function renderMultiSimPairList() {
    var sortSel = document.getElementById('multiSimPairSortSelect');
    if (sortSel) sortSel.value = multiSimPairSort;
    var list = document.getElementById('multiSimPairList');
    list.innerHTML = '';
    multiSimPairs.forEach(function (p, idx) {
        var row = document.createElement('div');
        row.className = 'multiSimPairRow';
        var meta = 'Average IT ' + multiSimPairAverageIT(p).toFixed(2) + ' · Matching ' + p.matching + ' · Unique ' + multiSimPairTraitTotals(p).unique;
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
            if (thisBreakdown.hidden) continue;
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

// The Nursery's pair totals for a Multi-Sim pair, derived from the
// per-pair counts multiSimPairTraitData already computed: p.matching is
// the number of distinct traits both parents carry, p.unique the number
// carried by exactly one parent. In Nursery terms: Matching = matching,
// Unique (the pair's union) = matching + unique, and Total (every trait
// entry on both parents combined) = 2 * matching + unique.
function multiSimPairTraitTotals(p) {
    return {
        total: 2 * p.matching + p.unique,
        matching: p.matching,
        unique: p.matching + p.unique
    };
}

// Pair-picker ordering. Sorting reorders multiSimPairs itself, so the
// rendered checkboxes, the results and the selection state (carried on
// the pair objects) all follow the same order.
function multiSimSortPairs() {
    var key = null;
    if (multiSimPairSort == 'totalDesc') key = 'total';
    else if (multiSimPairSort == 'matchingDesc') key = 'matching';
    else if (multiSimPairSort == 'uniqueDesc') key = 'unique';
    if (key) {
        multiSimPairs.sort(function (x, y) {
            return multiSimPairTraitTotals(y)[key] - multiSimPairTraitTotals(x)[key];
        });
    }
}

function multiSimSetPairSort(mode) {
    multiSimPairSort = mode;
    multiSimSortPairs();
    renderMultiSimPairList();
}

function multiSimApplyBulkFilters() {
    var minU = parseInt(document.getElementById('multiSimMinUnique').value);
    var maxM = parseInt(document.getElementById('multiSimMaxMatching').value);
    multiSimPairs.forEach(function (p) {
        var ok = true;
        if (!isNaN(minU) && multiSimPairTraitTotals(p).unique < minU) ok = false;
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
    multiSimView = 'results';
    document.getElementById('multiSimMain').style.display = 'none';
    document.getElementById('multiSimResults').style.display = 'block';
    renderMultiSimResults();
    if (multiSimModel == 'recorded') {
        multiSimEnsureRecorded();
        renderMultiSimResults();
        if (multiSimEngine == 'montecarlo') multiSimRunMonteCarlo();
    } else if (multiSimEngine == 'montecarlo' && multiSimPairs.some(function (p) { return p.selected && !p.mcDist; })) {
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
    multiSimView = 'pairs';
    multiSimMcRunId++;
    document.getElementById('multiSimResults').style.display = 'none';
    document.getElementById('multiSimMain').style.display = 'block';
    renderMultiSimPairList(); // model may have switched on the results screen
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
    multiSimPairs.forEach(function (p) { p.mcDist = null; p.rMcDist = null; });
    renderMultiSimResults();
    if (multiSimEngine == 'montecarlo') multiSimRunMonteCarlo();
}

function multiSimDistFor(p) {
    if (multiSimModel == 'recorded') {
        return multiSimEngine == 'montecarlo' && p.rMcDist ? p.rMcDist : (p.rDist || p.dist);
    }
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
    var mcDist = multiSimModel == 'recorded' ? p.rMcDist : p.mcDist;
    if (multiSimEngine == 'montecarlo' && mcDist && multiSimMetric != 'expected') {
        var prob = multiSimMetric == 'exact'
            ? (mcDist[multiSimCount] || 0)
            : mcDist.slice(multiSimCount).reduce(function (s, x) { return s + x; }, 0);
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
    // Model switch (Classic <-> Recorded) — Classic is the
    // original engine and the default. Both models feed both engines.
    html += '<div class="multiSimControlRow">'
        + '<span class="multiSimControlLabel">Model</span>'
        + '<select id="multiSimModelSelect" onchange="multiSimSetModel(this.value)">'
        + '<option value="classic"' + (multiSimModel == 'classic' ? ' selected' : '') + '>Classic</option>'
        + '<option value="recorded"' + (multiSimModel == 'recorded' ? ' selected' : '') + '>Recorded</option>'
        + '</select>'
        + '</div>';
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

// The per-unique-trait probabilities the Monte Carlo engine rolls for
// the current model, and the pair field its finished distribution
// lands in. Classic: p.probs -> p.mcDist. Recorded: p.rProbs -> p.rMcDist.
function multiSimActiveProbs(p) {
    return multiSimModel == 'recorded' ? (p.rProbs || []) : p.probs;
}
function multiSimMcDistField() {
    return multiSimModel == 'recorded' ? 'rMcDist' : 'mcDist';
}

// Chunked count-only Monte Carlo: each trial rolls once per trait at its
// exact inheritance probability (equivalent for counts, much faster than
// rolling every parent entry). Progress + cancel via multiSimMcRunId.
function multiSimRunMonteCarlo() {
    // Recorded needs its per-trait probabilities computed first
    // (flat per-tier rates — computed synchronously, no dataset load).
    if (multiSimModel == 'recorded' && multiSimPairs.some(function (p) { return p.selected && !p.rDist; })) {
        multiSimEnsureRecorded();
        renderMultiSimResults();
    }
    var runId = ++multiSimMcRunId;
    var field = multiSimMcDistField();
    var targets = multiSimPairs.filter(function (p) { return p.selected && !p[field]; });
    if (!targets.length) { renderMultiSimResults(); return; }
    var pairIdx = 0, trialsDone = 0, tallies = null, probs = null;
    var progressEl = function () { return document.getElementById('multiSimProgress'); };
    function startPair() {
        var p = targets[pairIdx];
        probs = multiSimActiveProbs(p);
        tallies = new Array(probs.length + 1).fill(0);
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
                for (var i = 0; i < probs.length; i++) if (Math.random() < probs[i]) c++;
                tallies[c]++;
                trialsDone++;
            }
            if (trialsDone >= multiSimMcTrials) {
                p[field] = tallies.map(function (n) { return n / multiSimMcTrials; });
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
// an undefined-gender noble takes the slot that is left. Pair names are
// ranking keys: a local noble's key is its Nobles key, but an alliance
// pool noble's key is its pool key ("Name [Owner]") — resolve through
// nobleByKey (the same lookup the pair building uses), NOT Nobles[]
// directly, or a pair containing a pool noble silently loads nothing.
// Pool nobles ride along as borrowed breeders, with the same descriptor
// the nursery's own breeder picker records for them.
function multiSimLoadNurseryPair(nameA, nameB) {
    var A = nobleByKey(nameA), B = nobleByKey(nameB);
    if (!A || !B) return;
    [[A, nameA], [B, nameB]].forEach(function (pair) {
        var n = pair[0];
        if (!Nobles[pair[1]] && typeof AlliancePoolNobles !== 'undefined' && AlliancePoolNobles[pair[1]] == n) {
            n.AllianceBorrowed = {
                source: 'alliance',
                alliance_id: n.AllianceId,
                uuid: n.UUID,
                owner_display_name: n.AllianceOwner || ''
            };
        }
    });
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
    if (typeof BorrowedBreederNotes !== 'undefined') {
        if (xx && xx.AllianceBorrowed) delete BorrowedBreederNotes.XX;
        if (xy && xy.AllianceBorrowed) delete BorrowedBreederNotes.XY;
    }
    saveState();
    deleteBabies();
    document.location.href = BaseUrl('#nursery');
}

// ---------------------------------------------------------------------------
// Breeding-dataset ticket machinery, shared by the noble sheet's Roll
// Pool view: a carried trait's tickets come from the carrying parent's
// own role x quality breeding table (the resolved game data in
// scripties/wikiData/breeding.js, the Breeding Pools wiki dataset),
// with the established stand-ins for traits the table does not carry
// (see multiSimPoolBuildParent). The Recorded model below uses only
// multiSimPoolEntriesOf from this section — its chances come from the
// recorded-babies rates, not from tickets.
// The inherit-chance model is one shared, saved preference: the Nobles
// Rank popup (breeding score) and the Multi-Simulator both read and
// set it (kmBreedingModel in localStorage).
var multiSimModel = (function () {
    try { return localStorage['kmBreedingModel'] == 'recorded' ? 'recorded' : 'classic'; } catch (e) { return 'classic'; }
})(); // 'classic' | 'recorded'
function setBreedingModelPref(model) {
    multiSimModel = model == 'recorded' ? 'recorded' : 'classic';
    try { localStorage['kmBreedingModel'] = multiSimModel; } catch (e) { }
}
var multiSimPoolDataState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
var multiSimPoolTableCache = {}; // roleIdx|qualityIdx -> { traitKey: tickets }

// Quality source: the noble's stored Tier (its quality). The app's Tier
// names sit on the game's 1-6 quality scale shifted by one (the app has
// no Runt): Normal -> game quality 2 ... Mythical -> game quality 6,
// i.e. WikiBreedQualities indexes 1..5. Unknown/missing Tier -> Normal.
var multiSimPoolQualityIndex = { Normal: 1, Impressive: 2, Exceptional: 3, Legendary: 4, Mythical: 5 };

function multiSimPoolDataReady() {
    return typeof WikiSecData !== 'undefined' && !!WikiSecData.breeding
        && typeof WikiBreedTraits !== 'undefined';
}

// Load the Breeding Pools dataset at the same tagged URL the wiki uses
// (scripties/wikiData/breeding.js?v=7) when it has not been loaded yet.
function multiSimEnsurePoolData(done) {
    if (multiSimPoolDataReady()) { multiSimPoolDataState = 'ready'; done(true); return; }
    if (multiSimPoolDataState == 'loading') {
        var wait = setInterval(function () {
            if (multiSimPoolDataState != 'loading') {
                clearInterval(wait);
                done(multiSimPoolDataState == 'ready');
            }
        }, 100);
        return;
    }
    multiSimPoolDataState = 'loading';
    var s = document.createElement('script');
    s.src = 'scripties/wikiData/breeding.js?v=7';
    s.onload = function () {
        // The host's bot-check can answer a script request with an HTML
        // splash that still fires onload — verify the dataset registered.
        if (multiSimPoolDataReady()) { multiSimPoolDataState = 'ready'; done(true); }
        else { multiSimPoolDataState = 'failed'; done(false); }
    };
    s.onerror = function () { multiSimPoolDataState = 'failed'; done(false); };
    document.head.appendChild(s);
}

// Dataset trait key: WikiBreedTraits entries are [displayName, icon,
// gameTraitId]; the display name is the trait name plus a " N" level
// suffix for levels above 1 (level 1 has no suffix). Dataset level =
// app trait Tier + 1 (app Normal -> level 1, Impressive -> 2,
// Exceptional -> 3, Legendary -> 4). App Mythical (Tier 4) is dataset
// level 5, which appears in NO loot table (verified by full scan: all
// 641,373 lt records drop levels 1-4 only) — the stand-in rule below
// gives a Mythical trait the tickets of its own line's level-4
// (Legendary) entry in the same table.
function multiSimPoolDatasetKey(displayName) {
    var m = /^(.*?)(?: (\d+))?$/.exec(displayName);
    var level = m[2] ? parseInt(m[2]) : 1;
    return m[1].toLowerCase() + '|' + level;
}

// traitKey -> tickets for one role record + quality index (free pools).
function multiSimPoolTable(roleRec, qualityIdx) {
    var cacheKey = roleRec.r + '|' + qualityIdx;
    if (multiSimPoolTableCache[cacheKey]) return multiSimPoolTableCache[cacheKey];
    var map = {};
    var entries = (roleRec.f && roleRec.f[qualityIdx]) || [];
    entries.forEach(function (en) {
        var t = WikiBreedTraits[en[0]];
        if (!t) return;
        map[multiSimPoolDatasetKey(t[0])] = en[3];
    });
    multiSimPoolTableCache[cacheKey] = map;
    return map;
}

function multiSimPoolRoleFor(noble) {
    if (!multiSimPoolDataReady() || !noble) return null;
    var roles = WikiSecData.breeding;
    for (var i = 0; i < roles.length; i++) {
        if (roles[i].n == noble.Role) return roles[i];
    }
    var lk = String(noble.Role || '').toLowerCase();
    for (var j = 0; j < roles.length; j++) {
        if (roles[j].r == lk) return roles[j];
    }
    return null;
}

// Every trait entry a noble carries, in either stored shape: an object
// keyed by trait ID (values may be bare {} — the ID is the key) or an
// array of trait objects. Returns [{ id, name, tier }] with name/tier
// resolved from TraitList first, then the entry's own fields, then the ID.
function multiSimPoolEntriesOf(noble) {
    var out = [];
    if (!noble) return out;
    [noble.InheretedTraits, noble.InnateTraits].forEach(function (list) {
        if (!list) return;
        var ids = Array.isArray(list) ? list.map(function (t, i) { return (t && t.ID) || String(i); }) : Object.keys(list);
        ids.forEach(function (id) {
            var t = Array.isArray(list) ? list[parseInt(id)] || list.find(function (x) { return x && x.ID == id; }) : list[id];
            var canon = (typeof TraitList !== 'undefined' && TraitList[id]) || null;
            var name = (canon && canon.Name) || (t && t.Name) || null;
            var tier = canon ? canon.Tier : (t && typeof t.Tier === 'number' ? t.Tier : null);
            if (name == null || tier == null) {
                // Parse "Name<tierName>" IDs (Trait ID = name + tier name).
                var parsed = null;
                for (var tn in TierQualityNumerical) {
                    if (id.length > tn.length && id.slice(-tn.length) == tn) {
                        parsed = { name: id.slice(0, -tn.length), tier: TierQualityNumerical[tn] };
                        break;
                    }
                }
                if (parsed) { name = name == null ? parsed.name : name; tier = tier == null ? parsed.tier : tier; }
            }
            out.push({ id: id, name: name, tier: tier, catagory: (canon && canon.Catagory) || (t && t.Catagory) || null, trait: t || canon || null });
        });
    });
    return out;
}

// Modal ticket weights per (quality, dataset tier field), derived from
// the whole breeding dataset: for each quality, the ticket value the
// game gives MOST traits of that tier (the lt.traits weight matrix —
// e.g. Legendary-quality tables weigh most level-4 traits at 175).
// Computed once from WikiSecData.breeding; null until the dataset loads.
var multiSimPoolModalCache = null;
function multiSimPoolModalTickets() {
    if (multiSimPoolModalCache) return multiSimPoolModalCache;
    if (typeof WikiSecData === 'undefined' || !WikiSecData.breeding) return null;
    var counts = {}; // qualityIdx -> tierField -> tickets -> n
    WikiSecData.breeding.forEach(function (role) {
        for (var q = 0; q < 6; q++) {
            (role.f[q] || []).forEach(function (en) {
                if (!counts[q]) counts[q] = {};
                if (!counts[q][en[1]]) counts[q][en[1]] = {};
                counts[q][en[1]][en[3]] = (counts[q][en[1]][en[3]] || 0) + 1;
            });
        }
    });
    var modal = {};
    for (var q in counts) {
        modal[q] = {};
        for (var tf in counts[q]) {
            var best = null, bestN = -1;
            for (var t in counts[q][tf]) {
                if (counts[q][tf][t] > bestN) { bestN = counts[q][tf][t]; best = Number(t); }
            }
            modal[q][tf] = best;
        }
    }
    multiSimPoolModalCache = modal;
    return modal;
}

// One parent's pool: its own trait entries (deduped by trait ID — the
// same trait+tier never appears twice on one noble), each with the
// tickets it carries in this parent's own role x quality table.
function multiSimPoolBuildParent(noble) {
    var entries = multiSimPoolEntriesOf(noble);
    var roleRec = multiSimPoolRoleFor(noble);
    var qualityIdx = multiSimPoolQualityIndex[noble && noble.Tier];
    if (qualityIdx === undefined) qualityIdx = multiSimPoolQualityIndex.Normal;
    var table = roleRec ? multiSimPoolTable(roleRec, qualityIdx) : null;
    var seen = {};
    var pool = [];
    var missing = 0;
    var standins = 0;
    var filled = 0;
    entries.forEach(function (e) {
        if (seen[e.id]) return;
        seen[e.id] = true;
        var tickets = 0;
        var key = e.name != null && e.tier != null ? e.name.toLowerCase() + '|' + (e.tier + 1) : null;
        if (table && key && table[key] !== undefined) tickets = table[key];
        else if (table && e.tier == 4 && e.name != null && table[e.name.toLowerCase() + '|4'] !== undefined) {
            // Mythical stand-in (flagged assumption): no level-5 roll
            // data exists anywhere, so a Mythical trait weighs as its
            // own line's Legendary (level-4) tickets in this table.
            tickets = table[e.name.toLowerCase() + '|4'];
            standins++;
        }
        else if (table && e.name != null && e.tier != null) {
            // Matrix fallback (v1.187): a carried trait that is absent
            // from this parent's own role x quality table has no weight
            // of its own in the game data, but the baby must still be
            // able to inherit it — the pool is the parents' trait union.
            // Weigh it with the modal tickets for its tier at this
            // quality (the lt.traits weight matrix: the value the game
            // gives most traits of that tier in that quality's tables).
            // Mythical traits fall back to the Legendary-tier modal,
            // matching the stand-in rule above. Before this fallback
            // such traits weighed 0 and could NEVER be picked, which
            // capped every baby's inherited count at the number of
            // in-table traits and piled the whole tail of the
            // distribution onto that one bucket.
            var modal = multiSimPoolModalTickets();
            var tf = e.tier == 4 ? 5 : e.tier + 2;
            var mt = modal && modal[qualityIdx] ? modal[qualityIdx][tf] : undefined;
            if (mt !== undefined && mt !== null) { tickets = mt; filled++; }
            else missing++;
        }
        else missing++;
        pool.push({ key: e.id, name: e.name, tier: e.tier, tickets: tickets });
    });
    return { entries: entries.length, pool: pool, missing: missing, standins: standins, filled: filled };
}

// ---------------------------------------------------------------------------
// Recorded model: each unique trait gets ONE roll at the summed
// per-entry chances of the carrying parents — a trait both parents
// carry rolls once at doubled % (Parrot6, 2026-12-21, from recorded
// data; supersedes the two-independent-rolls structure from v1.197):
// p = min(1, pA + pB). There is no fixed roll count, no pick
// competition and no removal. Classic follows the same rule.
//
// Rates (v1.373): a STATIC baseline from Parrot6's own Record Babies
// data, refit 2026-12-14 on the much larger collected set — measured
// per-parent-entry rates Mythical 6.6% ±0.5, Legendary 6.9% ±0.5,
// Exceptional 7.8% ±0.7, Impressive 9.4% ±1.4, Normal 8.9% ±1.9 —
// rounded to whole percents at Parrot6's word. Every player uses this
// same baseline; it is not recomputed from anyone's live records.
// Each rate is the per-parent-entry rate for that rarity (inherited /
// parent entries, a shared trait counting as two entries), so sharing
// doubles the roll's %, not baked into the rarity rates: a Mythical
// trait both parents carry lands at 2 x 7% = 14%.
// Rates by app trait Tier (TierQualityNumerical: Normal 0, Impressive
// 1, Exceptional 2, Legendary 3, Mythical 4):
var TraitRecordedRates = {
    0: 0.09,  // Normal (measured 8.9%)
    1: 0.09,  // Impressive (measured 9.4%)
    2: 0.08,  // Exceptional (measured 7.8%)
    3: 0.07,  // Legendary (measured 6.9%)
    4: 0.07   // Mythical (measured 6.6%)
};

function multiSimRecordedChance(tier) {
    var p = TraitRecordedRates[tier];
    // An entry whose tier could not be resolved rolls at the Normal
    // placeholder rate rather than never inheriting.
    return p === undefined ? TraitRecordedRates[0] : p;
}

// 'Other' category entries (Bastard, Inbred ...) plus Married by name
// (it is 'Special' category) are status
// markers, not inheritable traits: Classic skips them and the Record
// Babies counts skip them, so the Recorded model does too.
function multiSimIsOtherCategory(cat) {
    return !!(cat && cat.includes && cat.includes('Other'));
}

// One parent's recorded entries: [{ id, name, tier, p }] — the
// parent's own trait entries (deduped by trait ID — the same
// trait+tier never appears twice on one noble), each with its flat
// per-tier recorded chance. Needs no breeding dataset: entries and
// tiers resolve from TraitList / the trait IDs themselves.
function multiSimRecordedParent(noble) {
    var seen = {};
    var out = [];
    multiSimPoolEntriesOf(noble).forEach(function (e) {
        if (seen[e.id]) return;
        seen[e.id] = true;
        if (multiSimIsOtherCategory(e.catagory)) return;
        if (traitIsNonInheritable(e.id, { Name: e.name })) return; // Married (Special) never rolls
        out.push({ id: e.id, name: e.name, tier: e.tier, p: multiSimRecordedChance(e.tier) });
    });
    return out;
}

// Combined per-unique-trait probabilities for a pair: { traits, probs }
// with probs aligned to traits. Feeds both engines — Predictive runs
// the Poisson-binomial DP over probs; Monte Carlo rolls each trait
// once at its combined probability.
function multiSimRecordedPairData(a, b) {
    var byId = {};
    var order = [];
    [a, b].forEach(function (n) {
        multiSimRecordedParent(n).forEach(function (e) {
            if (!byId[e.id]) {
                byId[e.id] = { id: e.id, name: e.name, tier: e.tier, p: 0 };
                order.push(e.id);
            }
            var cur = byId[e.id];
            cur.p = Math.min(1, cur.p + e.p);
        });
    });
    var traits = order.map(function (id) { return byId[id]; });
    return { traits: traits, probs: traits.map(function (t) { return t.p; }) };
}

function multiSimRecordedCompute(p) {
    var A = nobleByKey(p.a), B = nobleByKey(p.b);
    if (!A || !B) return;
    var rd = multiSimRecordedPairData(A, B);
    p.rTraits = rd.traits;
    p.rProbs = rd.probs;
    p.rDist = multiSimDistribution(rd.probs);
}

// Compute every pair's recorded probabilities that are still missing.
// Synchronous — the recorded rates need no dataset load.
function multiSimEnsureRecorded() {
    multiSimPairs.forEach(function (p) {
        if (!p.rDist) multiSimRecordedCompute(p);
    });
}

function multiSimSetModel(model) {
    // A switch made here rebuilds the pairs under the new model — Score,
    // pair order and the eye-preview breakdown are all model-dependent
    // (Breeding Score uses the model's rarity rates) — while selections
    // (and finished Monte Carlo / Recorded distributions, which do not
    // depend on which model is showing) carry over by pair. If the sheet
    // was current, re-stamp its signature under the new model so coming
    // back from the Nursery restores it as left.
    var wasCurrent = multiSimPairs.length && multiSimBuiltSignature !== null && multiSimBuiltSignature === multiSimContextSignature();
    var carry = {};
    multiSimPairs.forEach(function (p) {
        carry[p.a + '\u0000' + p.b] = p;
    });
    setBreedingModelPref(model);
    if (wasCurrent) {
        multiSimPairs = multiSimBuildPairs();
        multiSimPairs.forEach(function (p) {
            var old = carry[p.a + '\u0000' + p.b];
            if (!old) return;
            p.selected = old.selected;
            p.mcDist = old.mcDist;
            p.rMcDist = old.rMcDist;
            p.rProbs = old.rProbs;
            p.rDist = old.rDist;
            p.rTraits = old.rTraits;
        });
        multiSimSortPairs();
        multiSimBuiltSignature = multiSimContextSignature();
        multiSimBuiltSummary = multiSimSummaryText();
        var src = document.getElementById('multiSimSource');
        if (src) src.innerText = multiSimBuiltSummary;
    }
    multiSimMcRunId++;
    if (multiSimModel == 'recorded') multiSimEnsureRecorded();
    renderMultiSimResults();
    if (multiSimEngine == 'montecarlo' && multiSimPairs.some(function (p) { return p.selected && !p[multiSimMcDistField()]; })) {
        multiSimRunMonteCarlo();
    }
}
