function initializeNoblesScreen() {
    loadState();
    drawNobles();
    initializeEfficiencySettings();

    if (!nobleScreenInitialized) {
        var search = document.getElementById('nobleSearchInput');
        if (search) {
            search.addEventListener('input', (e) => {
                nobleView.search = e.target.value;
                syncNobleSearchChrome();
                drawNobles();
            });
        }
    }

    setAvailableNobleName();
    nobleScreenInitialized = true;
}
var nobleScreenInitialized = false;

// Saved Nobles view state (v1.52 top bar). The scoring engine below reads
// this object; the old selects + globals (currentFilter etc.) are gone.
var nobleView = {
    search: "",
    sort: "newest",            // "newest" | "oldest" | "name"
    gender: "all",             // "all" | "Male" | "Female"
    showCat: "all",            // Filter "Show": "all" | "Combat" | "Trading" | "Mining" | "Exploring"
    rankCategory: null,        // null | "Combat" | "Exploring" | "Trading" | "Mining"
    rankSub: "None",
    rankMetric: "Breeding Score",
    compareAll: false,
    poolAlliance: false,       // Rank pool: false = Mine only, true = Mine + Alliance
    poolAllianceId: null,
    restrictCat: null          // Rank pool: null = all classes, else the one RANK_RESTRICT_CATEGORIES entry the pool is limited to
};
var SelectedBreedingScore = false;

// Rank sub-filter "None" means ALL specialties (labelled as such in the
// Rank popup): every specialty stat counts at its full specialty
// weight, max per stat across specialties so a stat listed under two
// specialties (e.g. Ranged Unit Damage, Mining Rate (Gem)) is never
// double-counted. An explicitly chosen specialty counts only itself.
// The stored value stays "None", so existing state needs no migration.
function rankSpecialtyWeights(source) {
    var weights = {};
    if (!source || !source.Specialty) return weights;
    if (nobleView.rankSub && nobleView.rankSub != "None") {
        var chosen = source.Specialty[nobleView.rankSub] || {};
        for (var item in chosen) weights[item] = chosen[item];
        return weights;
    }
    for (var sub in source.Specialty) {
        for (var stat in source.Specialty[sub]) {
            var w = source.Specialty[sub][stat];
            if (!(stat in weights) || w > weights[stat]) weights[stat] = w;
        }
    }
    return weights;
}

// Elite trait swap dataset (scripties/swapData.js, generated from the
// game's con.elite.trait.swap.* consumables by
// screenshot-tests/gen-rank-swaps.mjs). Loaded lazily the first time a
// Compare All / Rank mates ranking is drawn; until it arrives, results simply
// have no "Swaps" sections. A splashed or failed load leaves the flag
// cleared so the next draw retries (same pattern as the wiki datasets).
var SwapDataLoading = false;
function ensureSwapData() {
    if (typeof SwapData !== 'undefined' && SwapData) return;
    if (SwapDataLoading) return;
    SwapDataLoading = true;
    var s = document.createElement('script');
    s.src = 'scripties/swapData.js?v=2';
    s.onload = function () {
        SwapDataLoading = false;
        if (typeof SwapData !== 'undefined' && SwapData && SwapData.length) {
            // Re-draw so the pair results gain their Swaps sections.
            if (nobleView.rankCategory != null && (nobleView.compareAll || SelectedSuitor)) drawNobles();
        }
    };
    s.onerror = function () { SwapDataLoading = false; };
    document.head.appendChild(s);
}

const NobleFilterOptions = {
    Combat: "Rank Combat",
    Exploring: "Rank Exploring",
    Trading: "Rank Trading",
    Mining: "Rank Mining"
}
const ResultsFilterOptions = {
    Score: "Breeding Score",
    ClassicScore: "Classic Score",
    ScoreTotal: "Score Total",
    TotalTraits: "Total Traits",
    AvgIT: "Avg IT Baby",
    TopIT: "Top IT Score",
    Uniques: "Unique Traits"
}

// Search box chrome: magnifier shows while the box is empty, the (x)
// clear button shows once there is text.
function syncNobleSearchChrome() {
    var has = nobleView.search.trim() != "";
    var icon = document.getElementById('nobleSearchIcon');
    var clear = document.getElementById('nobleSearchClear');
    if (icon) icon.style.display = has ? 'none' : '';
    if (clear) clear.style.display = has ? '' : 'none';
    var wrap = document.querySelector('.nobleSearchWrap');
    if (wrap) wrap.classList.toggle('hasText', has);
}
function clearNobleSearch() {
    nobleView.search = "";
    var search = document.getElementById('nobleSearchInput');
    if (search) { search.value = ""; search.focus(); }
    syncNobleSearchChrome();
    drawNobles();
}

function nobleSearchMatches(name) {
    var q = nobleView.search.trim().toLowerCase();
    return q == "" || name.toLowerCase().includes(q);
}
// Search + gender + Show-category gate for the plain list and ranked
// singles. Gender: a noble with no gender set stays visible under Male
// and Female. Show: a noble whose role maps to no category is visible
// only under "all".
function nobleListVisible(name) {
    if (!nobleSearchMatches(name)) return false;
    var n = nobleByKey(name);
    if (nobleView.gender != "all") {
        var g = n ? n.Gender : null;
        if (g && g != nobleView.gender) return false;
    }
    if (nobleView.showCat != "all") {
        if (nobleRankCategory(n) !== nobleView.showCat) return false;
    }
    return true;
}

// Display order for a list of noble keys under the current Filter sort.
// "newest"/"oldest" ride the Nobles map's insertion order (reversed for
// newest); "name" is A-Z on the noble's name.
function nobleSortName(key) {
    var n = nobleByKey(key);
    return (n && n.Name) ? n.Name : key;
}
function sortNobleKeys(keys) {
    var out = keys.slice();
    if (nobleView.sort == "name") {
        out.sort(function (a, b) { return nobleSortName(a).localeCompare(nobleSortName(b)); });
    } else if (nobleView.sort != "oldest") {
        out.reverse();
    }
    return out;
}

// Local nobles win; alliance pool entries (memory-only, never persisted)
// are reachable by their pool key while the Rank pool includes them.
function nobleByKey(key) {
    if (Nobles[key]) return Nobles[key];
    if (typeof AlliancePoolNobles !== 'undefined' && AlliancePoolNobles[key]) return AlliancePoolNobles[key];
    return null;
}

// The four categories the Rank "Restrict classes" filter offers — the
// same labels as the Rank By categories. A noble belongs to a category
// through its Role, via the app's existing class->category mapping
// (classCategoryForRole in traitBuilderController.js: Captain / Knight /
// Subjugator -> Combat, Merchant -> Trading, Collier -> Mining,
// Explorer -> Exploration). "Exploration" is the TraitCatagories name
// for the category the Rank UI calls "Exploring". A noble whose role
// maps to no category (or has no role) belongs to none and is excluded
// while the restriction is on.
var RANK_RESTRICT_CATEGORIES = ["Combat", "Trading", "Mining", "Exploring"];
function nobleRankCategory(noble) {
    if (!noble || typeof classCategoryForRole !== 'function') return null;
    var cat = classCategoryForRole(noble.Role);
    if (cat == "Exploration") cat = "Exploring";
    return RANK_RESTRICT_CATEGORIES.indexOf(cat) >= 0 ? cat : null;
}
function noblePassesClassRestriction(noble) {
    if (!nobleView.restrictCat) return true;
    return nobleRankCategory(noble) === nobleView.restrictCat;
}

// The candidate map ranking runs over: local Nobles plus, when the Rank
// pool is "Mine + Alliance", the selected alliance's pooled nobles.
// Compare All pairing caps pool entries (singles ranking is uncapped).
// With "Restrict classes" set to a category, only nobles in it remain.
function rankCandidateMap(forCompareAll) {
    var map = {};
    for (var k in Nobles) map[k] = Nobles[k];
    if (nobleView.poolAlliance && nobleView.poolAllianceId && typeof AlliancePoolCache !== 'undefined') {
        var pool = AlliancePoolCache[nobleView.poolAllianceId];
        if (pool) {
            var entries = pool.list;
            if (forCompareAll && typeof ALLIANCE_COMPARE_POOL_CAP !== 'undefined') {
                entries = entries.slice(0, ALLIANCE_COMPARE_POOL_CAP);
            }
            entries.forEach(function (n) { map[n.__poolKey] = n; });
        }
    }
    if (nobleView.restrictCat) {
        for (var key in map) {
            if (!noblePassesClassRestriction(map[key])) delete map[key];
        }
    }
    return map;
}

function resetNobleView() {
    nobleView.search = "";
    nobleView.sort = "newest";
    nobleView.gender = "all";
    nobleView.showCat = "all";
    nobleView.rankCategory = null;
    nobleView.rankSub = "None";
    nobleView.rankMetric = "Breeding Score";
    nobleView.compareAll = false;
    nobleView.poolAlliance = false;
    nobleView.poolAllianceId = null;
    nobleView.restrictCat = null;
    if (typeof AlliancePoolNobles !== 'undefined') AlliancePoolNobles = {};
    if (typeof clearRankPoolSetting === 'function') clearRankPoolSetting();
    SelectedSuitor = null;
    var search = document.getElementById('nobleSearchInput');
    if (search) search.value = "";
    syncNobleSearchChrome();
    drawNobles();
}

// A reset button greys out (disabled-style) while its scope is already
// at defaults — nothing to reset.
function setResetBtnState(id, atDefaults) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.disabled = atDefaults;
    btn.classList.toggle('nobleBtnDisabled', atDefaults);
}
function nobleViewIsDefault() {
    return nobleView.search == "" && nobleView.sort == "newest" && nobleView.gender == "all" && nobleView.showCat == "all"
        && nobleView.rankCategory == null && nobleView.rankSub == "None"
        && nobleView.rankMetric == "Breeding Score" && !nobleView.compareAll && !nobleView.poolAlliance && !nobleView.restrictCat && !SelectedSuitor;
}

// Per-popup resets: each restores only its own controls to defaults.
function resetNobleFilter() {
    nobleView.sort = "newest";
    nobleView.gender = "all";
    nobleView.showCat = "all";
    drawNobles();
    renderNobleFilterPop();
}
function resetNobleRank() {
    nobleView.rankCategory = SelectedSuitor ? "Combat" : null;
    nobleView.rankSub = "None";
    nobleView.rankMetric = "Breeding Score";
    nobleView.compareAll = false;
    nobleView.poolAlliance = false;
    nobleView.poolAllianceId = null;
    nobleView.restrictCat = null;
    if (typeof AlliancePoolNobles !== 'undefined') AlliancePoolNobles = {};
    if (typeof clearRankPoolSetting === 'function') clearRankPoolSetting();
    drawNobles();
    renderNobleRankPop();
}

function setCompareAll(on) {
    if (SelectedSuitor) on = false;
    nobleView.compareAll = on;
    if (on && !nobleView.rankCategory) nobleView.rankCategory = "Combat";
    drawNobles();
    renderNobleRankPop();
}

function syncSuitorBanner() {
    var banner = document.getElementById('suitorBanner');
    if (!banner) return;
    if (SelectedSuitor) {
        document.getElementById('suitorBannerName').innerText = SelectedSuitor.Name;
        banner.style.display = '';
    } else {
        banner.style.display = 'none';
    }
}

function updateNobleBarStates() {
    // Active state is a green gradient on the button itself (no dots).
    var filterBtnEl = document.getElementById('nobleFilterBtn');
    if (filterBtnEl) filterBtnEl.classList.toggle('nobleBtnActive', nobleView.sort != "newest" || nobleView.gender != "all" || nobleView.showCat != "all");
    var rankBtnEl = document.getElementById('nobleRankBtn');
    if (rankBtnEl) rankBtnEl.classList.toggle('nobleBtnActive', nobleView.rankCategory != null || nobleView.compareAll || nobleView.poolAlliance || !!nobleView.restrictCat);
    // While ranking is active the Filter button greys out, disabled-style:
    // sort order is meaningless under a ranking and the list is rank-driven.
    var filterBtn = document.getElementById('nobleFilterBtn');
    if (filterBtn) {
        var rankActive = nobleView.rankCategory != null;
        filterBtn.disabled = rankActive;
        filterBtn.classList.toggle('nobleBtnDisabled', rankActive);
        if (rankActive) {
            var pop = document.getElementById('nobleFilterPop');
            if (pop) pop.style.display = 'none';
        }
    }
    setResetBtnState('nobleResetBtn', nobleViewIsDefault());
}

// Anchor a .nobleViewPop-style popup just below its button, constrained
// to the viewport (the popup scrolls internally). Shared by the Nobles
// Rank/Filter popups and the Nursery Stats/Filter popups.
function anchorPopUnderButton(pop, btn) {
    if (!pop || !btn) return;
    var rect = btn.getBoundingClientRect();
    pop.style.top = (rect.bottom + 6) + 'px';
    pop.style.maxHeight = Math.max(220, window.innerHeight - rect.bottom - 16) + 'px';
}

function toggleNobleFilterPop() {
    var pop = document.getElementById('nobleFilterPop');
    if (!pop) return;
    var opening = pop.style.display !== 'block';
    pop.style.display = opening ? 'block' : 'none';
    var other = document.getElementById('nobleRankPop');
    if (other) other.style.display = 'none';
    if (opening) {
        anchorPopUnderButton(pop, document.getElementById('nobleFilterBtn'));
        renderNobleFilterPop();
    }
}
function toggleNobleRankPop() {
    var pop = document.getElementById('nobleRankPop');
    if (!pop) return;
    var opening = pop.style.display !== 'block';
    pop.style.display = opening ? 'block' : 'none';
    var other = document.getElementById('nobleFilterPop');
    if (other) other.style.display = 'none';
    if (opening) {
        anchorPopUnderButton(pop, document.getElementById('nobleRankBtn'));
        renderNobleRankPop();
    }
}

// Outside-click dismissal for the five anchored popups (Nobles Rank,
// Nobles Filter, Nobles Settings, Nursery Filter, Nursery Stats): one document listener
// closes any of them that is open when a click lands outside both the
// popup and its own button. Clicks on the button are left to the
// button's own toggle, and clicks inside the popup do nothing. Closing
// goes through each popup's own close path so button active-states and
// cross-popup hiding stay exactly as the toggles leave them.
var kmDismissiblePops = [
    { popId: 'nobleRankPop', btnId: 'nobleRankBtn', close: function () { toggleNobleRankPop(); } },
    { popId: 'nobleFilterPop', btnId: 'nobleFilterBtn', close: function () { toggleNobleFilterPop(); } },
    { popId: 'noblesSettingsPop', btnId: 'nobleSettingsBtn', close: function () { toggleNoblesSettings(); } },
    { popId: 'nurseryFilterPop', btnId: 'nurseryFilterBtn', close: function () { if (typeof toggleNurseryFilterPop === 'function') toggleNurseryFilterPop(); } },
    { popId: 'babySummaryHolder', btnId: 'showBabySummaryButton', close: function () { if (typeof hideBabySummaryPop === 'function') hideBabySummaryPop(); } }
];
// Inside/outside must be decided at CAPTURE time, while the DOM is still
// intact: a chip click inside a popup re-renders the chip rows
// (innerHTML = ''), detaching the clicked node before the event bubbles
// to the document, so a bubble-phase contains() check sees a detached
// target and misjudges the click as outside — the popup closed on every
// option click. The capture listener records where the click started;
// the bubble listener below trusts that record, so a click that began
// inside a popup can never close it, however the handlers re-render.
var kmPopClickOrigin = null;
document.addEventListener('click', function (e) {
    kmPopClickOrigin = {};
    if (!e.target || !e.target.closest) return;
    for (var i = 0; i < kmDismissiblePops.length; i++) {
        var cfg = kmDismissiblePops[i];
        var pop = document.getElementById(cfg.popId);
        var btn = document.getElementById(cfg.btnId);
        kmPopClickOrigin[cfg.popId] = !!((pop && pop.contains(e.target)) || (btn && btn.contains(e.target)));
    }
}, true);
document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    for (var i = 0; i < kmDismissiblePops.length; i++) {
        var cfg = kmDismissiblePops[i];
        var pop = document.getElementById(cfg.popId);
        if (!pop || window.getComputedStyle(pop).display === 'none') continue;
        var inside;
        if (kmPopClickOrigin && kmPopClickOrigin[cfg.popId] !== undefined) {
            inside = kmPopClickOrigin[cfg.popId];
        } else {
            // No capture record for this event: fall back to live checks.
            var btn = document.getElementById(cfg.btnId);
            inside = pop.contains(e.target) || (btn && btn.contains(e.target));
        }
        if (inside) continue;
        cfg.close();
    }
});

function makeNobleChip(label, selected, onclick, disabled) {
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.innerText = label;
    chip.classList = 'nobleChip' + (selected ? ' selected' : '');
    if (disabled) chip.disabled = true;
    chip.onclick = onclick;
    return chip;
}

// Filter "Show" combo: "All" or one category ("Combat Only", ...).
// The list shows only nobles whose role maps to the chosen category
// (nobleListVisible applies it next to the gender gate).
function setNobleShowCat(value) {
    nobleView.showCat = RANK_RESTRICT_CATEGORIES.indexOf(value) >= 0 ? value : "all";
    drawNobles();
    renderNobleFilterPop();
}

function renderNobleFilterPop() {
    var sortRow = document.getElementById('nobleSortChips');
    if (!sortRow) return;
    sortRow.innerHTML = '';
    sortRow.appendChild(makeNobleChip('Newest first', nobleView.sort == "newest", () => { nobleView.sort = "newest"; drawNobles(); renderNobleFilterPop(); }));
    sortRow.appendChild(makeNobleChip('Oldest first', nobleView.sort == "oldest", () => { nobleView.sort = "oldest"; drawNobles(); renderNobleFilterPop(); }));
    sortRow.appendChild(makeNobleChip('Name A-Z', nobleView.sort == "name", () => { nobleView.sort = "name"; drawNobles(); renderNobleFilterPop(); }));
    var genderRow = document.getElementById('nobleGenderChips');
    genderRow.innerHTML = '';
    genderRow.appendChild(makeNobleChip('All', nobleView.gender == "all", () => { nobleView.gender = "all"; drawNobles(); renderNobleFilterPop(); }));
    genderRow.appendChild(makeNobleChip('Male', nobleView.gender == "Male", () => { nobleView.gender = "Male"; drawNobles(); renderNobleFilterPop(); }));
    genderRow.appendChild(makeNobleChip('Female', nobleView.gender == "Female", () => { nobleView.gender = "Female"; drawNobles(); renderNobleFilterPop(); }));
    var showSel = document.getElementById('nobleShowSelect');
    if (showSel) {
        var showValues = [{ value: 'all', label: 'All' }];
        RANK_RESTRICT_CATEGORIES.forEach(function (cat) {
            showValues.push({ value: cat, label: cat + ' Only' });
        });
        fillRankSelect(showSel, showValues, nobleView.showCat);
    }
    setResetBtnState('nobleFilterResetBtn', nobleView.sort == "newest" && nobleView.gender == "all" && nobleView.showCat == "all");
}

// Rank popup controls: Category / Sub-filter / pair metric are selects
// and Compare All is a switch; each setter applies exactly the state
// change the old chips did.
function setRankCategory(value) {
    nobleView.rankCategory = value ? value : null;
    nobleView.rankSub = "None";
    if (!nobleView.rankCategory) nobleView.compareAll = false;
    drawNobles();
    renderNobleRankPop();
}
function setRankSub(value) {
    nobleView.rankSub = value;
    drawNobles();
    renderNobleRankPop();
}
function setRankMetric(value) {
    nobleView.rankMetric = value;
    drawNobles();
    renderNobleRankPop();
}
// "Restrict classes" pool filter: a single-select combo — "All classes"
// (no restriction) or one category ("Combat only", "Trading only", ...).
// The pool becomes the nobles whose role maps to the chosen category.
// State rides the saved kmRankPool setting.
function setRankRestrictCat(value) {
    nobleView.restrictCat = RANK_RESTRICT_CATEGORIES.indexOf(value) >= 0 ? value : null;
    if (typeof saveRankPoolSetting === 'function') saveRankPoolSetting();
    drawNobles();
    renderNobleRankPop();
}
function renderRankRestrictControls() {
    var sel = document.getElementById('nobleRankRestrictSelect');
    if (!sel) return;
    var values = [{ value: '', label: 'All classes' }];
    RANK_RESTRICT_CATEGORIES.forEach(function (cat) {
        values.push({ value: cat, label: cat + ' only' });
    });
    fillRankSelect(sel, values, nobleView.restrictCat || '');
}
function fillRankSelect(sel, values, current) {
    sel.innerHTML = '';
    for (var i = 0; i < values.length; i++) {
        var o = document.createElement('option');
        o.value = values[i].value;
        o.textContent = values[i].label;
        sel.appendChild(o);
    }
    sel.value = current;
    if (sel.value !== current) sel.selectedIndex = 0;
}

function renderNobleRankPop() {
    var catSel = document.getElementById('nobleRankCatSelect');
    if (!catSel) return;
    var catValues = [{ value: '', label: 'Off' }];
    for (var key of Object.keys(NobleFilterOptions)) catValues.push({ value: key, label: key });
    fillRankSelect(catSel, catValues, nobleView.rankCategory || '');
    // Sub-filter select: only when the category has specialties
    var subBlock = document.getElementById('nobleRankSubBlock');
    var source = nobleView.rankCategory ? NobleFilterEfficiencies[nobleView.rankCategory]?.Specialty : null;
    if (source) {
        subBlock.style.display = '';
        var subValues = [{ value: 'None', label: 'All specialties' }];
        for (var sub in source) subValues.push({ value: sub, label: sub });
        fillRankSelect(document.getElementById('nobleRankSubSelect'), subValues, nobleView.rankSub);
    } else {
        subBlock.style.display = 'none';
    }
    // Compare All switch (disabled in suitor mode, as before)
    var cmpSwitch = document.getElementById('nobleCompareSwitch');
    if (cmpSwitch) {
        cmpSwitch.checked = !!nobleView.compareAll;
        cmpSwitch.disabled = !!SelectedSuitor;
    }
    // Pair metric select: pair rankings (Compare All or a suitor);
    // both rank by pair Breeding Score by default.
    var metricBlock = document.getElementById('nobleRankMetricBlock');
    if (nobleView.compareAll || SelectedSuitor) {
        metricBlock.style.display = '';
        var metricValues = [];
        for (var mkey in ResultsFilterOptions) metricValues.push({ value: ResultsFilterOptions[mkey], label: ResultsFilterOptions[mkey] });
        fillRankSelect(document.getElementById('nobleRankMetricSelect'), metricValues, nobleView.rankMetric);
        // The top-10% restriction is Compare All pair rows only;
        // suitor candidates all rank on the chosen metric.
        document.getElementById('nobleMetricNote').style.display = (nobleView.compareAll && rankMetricUsesTopTenth()) ? '' : 'none';
        var topItNote = document.getElementById('nobleTopItNote');
        if (topItNote) topItNote.style.display = nobleView.rankMetric == ResultsFilterOptions.TopIT ? '' : 'none';
    } else {
        metricBlock.style.display = 'none';
    }
    // Inherit-chance model: only pair rankings (Compare All or a suitor)
    // have a breeding score for it to change.
    var modelBlock = document.getElementById('nobleRankModelBlock');
    if (modelBlock) {
        var showModel = nobleView.rankCategory != null && (nobleView.compareAll || !!SelectedSuitor);
        modelBlock.style.display = showModel ? '' : 'none';
        if (showModel) {
            fillRankSelect(document.getElementById('nobleRankModelSelect'), [
                { value: 'classic', label: 'Classic (every trait 7.5%)' },
                { value: 'recorded', label: 'Recorded (chance by rarity)' }
            ], breedingModelIsRecorded() ? 'recorded' : 'classic');
            document.getElementById('nobleModelNote').style.display = breedingModelIsRecorded() ? '' : 'none';
        }
    }
    setResetBtnState('nobleRankResetBtn',
        nobleView.rankCategory == (SelectedSuitor ? "Combat" : null)
        && nobleView.rankSub == "None"
        && nobleView.rankMetric == "Breeding Score"
        && !nobleView.compareAll
        && !nobleView.poolAlliance
        && !nobleView.restrictCat);
    // Alliance pool row (hidden unless the portal flag is on, signed in,
    // and the user belongs to at least one alliance).
    if (typeof renderRankPoolControls === 'function') renderRankPoolControls();
    renderRankRestrictControls();
}

var NoblesByRank = new Array();
NobleFilterEfficiencies = {
    Exploring: {
        "Dungeon Payout": 1,
        "Explore Recovery": .8,
        "Explore Recovery (Large Dungeon)": .8,
        "Specialty": {
            "Grass": {
                "Dungeon Payout (Grass)": 1
            },
            "Sand": {
                "Dungeon Payout (Sand)": 1
            },
            "Snow": {
                "Dungeon Payout (Snow)": 1
            },
            "Lava": {
                "Dungeon Payout (Lava)": 1
            },
        }
    },
    Combat: {
        "Army Damage": 1,
        "Army Health": 1,
        "Troop Damage": 1,
        "Troop Health": 1,
        "Army Speed": 0,
        "Army Healing Speed": 0,
        "Bonus Damage to Structures": 0,
        "Specialty": {
            "Captain": {
                "Infantry Unit Damage": .5,
                "Ranged Unit Damage": .5,
                "DPS (Arrow) Damage": .5,
                "DPS (Arrow) Health": .5,
                "Tank (Medium) Health": .5,
                "Tank (Medium) Damage": .5
            },
            "Knight": {
                "Ranged Unit Damage": .5,
                "Mounted Unit Damage": .5,
                "DPS (Bolt) Damage": .5,
                "DPS (Bolt) Health": .5,
                "Tank (Heavy) Health": .5,
                "Tank (Heavy) Damage": .5
            },
            "Subjugator": {
                "Infantry Unit Damage": .5,
                "Machine Unit Damage": .5,
                "DPS (Boulder) Damage": .5,
                "DPS (Boulder) Health": .5,
                "Tank (Light) Health": .5,
                "Tank (Light) Damage": .5
            }
        }
    },
    Trading: {
        "Trade Payout": 1,
        "Trade Cost Efficiency": .6,
    },
    Mining: {
        "Mining Rate": 1,
        "Specialty": {
            "Gem": {
                "Mining Rate (Gem)": 1,
                "Mining Rate (Sapphire)": 1,
                "Mining Rate (Ruby)": 1,
                "Mining Rate (Emerald)": 1
            },
            "Rich Gem": {
                "Mining Rate (Special)": 1,
                "Mining Rate (Gem)": 1,
                "Mining Rate (Rich Gem)": 1,
                "Mining Rate (Sapphire)": 1,
                "Mining Rate (Ruby)": 1,
                "Mining Rate (Emerald)": 1
            },
            "Metal": {
                "Mining Rate (Metal)": 1,
                "Mining Rate (Bronze)": 1,
                "Mining Rate (Iron)": 1,
                "Mining Rate (Steel)": 1
            },
            "Rich Metal": {
                "Mining Rate (Special)": 1,
                "Mining Rate (Metal)": 1,
                "Mining Rate (Rich Metal)": 1,
                "Mining Rate (Bronze)": 1,
                "Mining Rate (Iron)": 1,
                "Mining Rate (Steel)": 1
            },
            "Mineral": {
                "Mining Rate (Mineral)": 1,
                "Mining Rate (Salt)": 1,
                "Mining Rate (Sulfur)": 1,
                "Mining Rate (Mercury)": 1
            },
            "Rich Mineral": {
                "Mining Rate (Special)": 1,
                "Mining Rate (Mineral)": 1,
                "Mining Rate (Rich Mineral)": 1,
                "Mining Rate (Salt)": 1,
                "Mining Rate (Sulfur)": 1,
                "Mining Rate (Mercury)": 1
            },
            "Orc Hoard": {
                "Mining Rate (Hoards)": 1,
                "Mining Rate (Orc Hoard)": 1,
                "Mining Rate (Special)": 1,
            },
            "Undead Hoard": {
                "Mining Rate (Hoards)": 1,
                "Mining Rate (Undead Hoard)": 1,
                "Mining Rate (Special)": 1,
            },
            "Dragon Hoard": {
                "Mining Rate (Hoards)": 1,
                "Mining Rate (Dragon Hoard)": 1,
                "Mining Rate (Special)": 1,
            },
        }
    },
}

// Add default efficiency settings
const DefaultNobleFilterEfficiencies = JSON.parse(JSON.stringify(NobleFilterEfficiencies));

function initializeEfficiencySettings() {
    // Load saved settings or use defaults
    loadEfficiencySettings();

    // Generate inputs dynamically
    const container = document.getElementById('efficiencyInputsContainer');
    container.innerHTML = ''; // Clear existing content

    // Get the default settings structure
    const defaultSettings = JSON.parse(JSON.stringify(window.DefaultNobleFilterEfficiencies || NobleFilterEfficiencies));

    // For each category in NobleFilterEfficiencies
    for (const [category, settings] of Object.entries(defaultSettings)) {
        const colDiv = document.createElement('div');
        colDiv.className = 'col-md-3';

        // Create category header — each TOP-LEVEL section is a
        // collapsed-by-default expander: the header (with its rule)
        // toggles the section open/closed. Nested subsections inside
        // the group (Specialty etc.) stay exactly as they were.
        const h5 = document.createElement('h5');
        h5.className = 'efficiencySectionHeader';
        const headerText = document.createElement('span');
        headerText.textContent = category;
        const chevron = document.createElement('span');
        chevron.className = 'efficiencySectionChevron';
        chevron.textContent = '▸';
        h5.appendChild(headerText);
        h5.appendChild(chevron);
        colDiv.appendChild(h5);

        // Create efficiency group (starts collapsed)
        const groupDiv = document.createElement('div');
        groupDiv.className = 'efficiency-group';
        groupDiv.style.display = 'none';
        h5.onclick = () => {
            const collapsed = groupDiv.style.display === 'none';
            groupDiv.style.display = collapsed ? '' : 'none';
            chevron.textContent = collapsed ? '▾' : '▸';
        };

        // Add inputs for each setting in this category
        for (const [setting, value] of Object.entries(settings)) {
            if (setting === 'Specialty' && typeof value === 'object') {
                // Handle specialty subcategories
                const specialtyDiv = document.createElement('div');
                specialtyDiv.className = 'specialty-group';

                // Add specialty header
                const specialtyHeader = document.createElement('h6');
                specialtyHeader.textContent = 'Specialty';
                specialtyHeader.className = 'specialty-header';
                specialtyDiv.appendChild(specialtyHeader);

                // Add inputs for each specialty subcategory
                for (const [subCategory, subSettings] of Object.entries(value)) {
                    if (typeof subSettings === 'object') {
                        const subCategoryDiv = document.createElement('div');
                        subCategoryDiv.className = 'subcategory-group';

                        // Add subcategory header
                        const subHeader = document.createElement('label');
                        subHeader.textContent = subCategory;
                        subHeader.className = 'subcategory-header';
                        subCategoryDiv.appendChild(subHeader);

                        // Add inputs for each setting in the subcategory
                        for (const [subSetting, subValue] of Object.entries(subSettings)) {
                            if (typeof subValue === 'number') {
                                const label = document.createElement('label');
                                label.textContent = formatSettingName(subSetting) + ':';
                                label.className = 'sub-setting-label';

                                const input = document.createElement('input');
                                input.type = 'number';
                                input.step = '0.1';
                                input.className = 'efficiency-input';
                                input.id = `${category.toLowerCase()}_${subCategory.toLowerCase()}_${subSetting.toLowerCase().replace(/\s+/g, '_')}`;
                                input.value = NobleFilterEfficiencies[category]?.Specialty?.[subCategory]?.[subSetting] ?? subValue;

                                // Add input event listener for auto-save
                                input.addEventListener('input', () => {
                                    if (!NobleFilterEfficiencies[category]) NobleFilterEfficiencies[category] = {};
                                    if (!NobleFilterEfficiencies[category].Specialty) NobleFilterEfficiencies[category].Specialty = {};
                                    if (!NobleFilterEfficiencies[category].Specialty[subCategory]) NobleFilterEfficiencies[category].Specialty[subCategory] = {};
                                    NobleFilterEfficiencies[category].Specialty[subCategory][subSetting] = parseFloat(input.value);
                                    saveEfficiencySettings();
                                });

                                subCategoryDiv.appendChild(label);
                                subCategoryDiv.appendChild(input);
                            }
                        }

                        if (subCategoryDiv.children.length > 1) { // Only add if it has settings (>1 because of header)
                            specialtyDiv.appendChild(subCategoryDiv);
                        }
                    }
                }

                if (specialtyDiv.children.length > 1) { // Only add if it has subcategories (>1 because of header)
                    groupDiv.appendChild(specialtyDiv);
                }
            } else if (typeof value === 'number') {
                // Handle regular settings
                const label = document.createElement('label');
                label.textContent = formatSettingName(setting) + ':';

                const input = document.createElement('input');
                input.type = 'number';
                input.step = '0.1';
                input.className = 'efficiency-input';
                input.id = `${category.toLowerCase()}_${setting.toLowerCase().replace(/\s+/g, '_')}`;
                input.value = NobleFilterEfficiencies[category]?.[setting] ?? value;

                // Add input event listener for auto-save
                input.addEventListener('input', () => {
                    if (!NobleFilterEfficiencies[category]) NobleFilterEfficiencies[category] = {};
                    NobleFilterEfficiencies[category][setting] = parseFloat(input.value);
                    saveEfficiencySettings();
                });

                groupDiv.appendChild(label);
                groupDiv.appendChild(input);
            }
        }

        if (groupDiv.children.length > 0) {
            colDiv.appendChild(groupDiv);
            container.appendChild(colDiv);
        }
    }
}

// Helper function to format setting names for display
function formatSettingName(name) {
    return name.replace(/([A-Z])/g, '$1').trim();
}

function saveEfficiencySettings() {
    // Save to localStorage
    localStorage['NobleFilterEfficiencies'] = JSON.stringify(NobleFilterEfficiencies);

    // Refresh the nobles display
    drawNobles();

    // Refresh builder screen traits
    RefreshTraits();
}

function loadEfficiencySettings() {
    // Load saved settings or use defaults
    const savedSettings = localStorage['NobleFilterEfficiencies'] ? JSON.parse(localStorage['NobleFilterEfficiencies']) : null;

    // Get a fresh copy of default settings
    const defaultSettings = JSON.parse(JSON.stringify(window.DefaultNobleFilterEfficiencies || NobleFilterEfficiencies));

    if (savedSettings) {
        // "Trading Costs" was renamed to "Trade Cost Efficiency"
        // (same stat); carry a saved weight across the rename.
        if (savedSettings.Trading && savedSettings.Trading['Trading Costs'] !== undefined
            && savedSettings.Trading['Trade Cost Efficiency'] === undefined) {
            savedSettings.Trading['Trade Cost Efficiency'] = savedSettings.Trading['Trading Costs'];
        }
        // "DPS (Bldr) Damage/Health" were the same stats as the
        // "DPS (Boulder)" weights (one deduped, one renamed); carry a
        // saved weight across when the Boulder key wasn't saved.
        var savedSub = savedSettings.Combat && savedSettings.Combat.Specialty
            && savedSettings.Combat.Specialty.Subjugator;
        if (savedSub) {
            if (savedSub['DPS (Bldr) Damage'] !== undefined
                && savedSub['DPS (Boulder) Damage'] === undefined) {
                savedSub['DPS (Boulder) Damage'] = savedSub['DPS (Bldr) Damage'];
            }
            if (savedSub['DPS (Bldr) Health'] !== undefined
                && savedSub['DPS (Boulder) Health'] === undefined) {
                savedSub['DPS (Boulder) Health'] = savedSub['DPS (Bldr) Health'];
            }
        }
        // Only copy over values that exist in both structures
        for (const [category, settings] of Object.entries(defaultSettings)) {
            for (const [setting, value] of Object.entries(settings)) {
                if (setting === 'Specialty' && typeof value === 'object') {
                    // Handle specialty subcategories
                    for (const [subCategory, subSettings] of Object.entries(value)) {
                        if (typeof subSettings === 'object') {
                            for (const [subSetting, subValue] of Object.entries(subSettings)) {
                                if (typeof subValue === 'number' &&
                                    savedSettings[category]?.Specialty?.[subCategory]?.[subSetting] !== undefined) {
                                    defaultSettings[category].Specialty[subCategory][subSetting] =
                                        savedSettings[category].Specialty[subCategory][subSetting];
                                }
                            }
                        }
                    }
                } else if (typeof value === 'number' && savedSettings[category]?.[setting] !== undefined) {
                    defaultSettings[category][setting] = savedSettings[category][setting];
                }
            }
        }
    }

    // Update NobleFilterEfficiencies with cleaned structure
    NobleFilterEfficiencies = defaultSettings;
}

function resetEfficiencySettings() {
    // Reset to default values
    NobleFilterEfficiencies = JSON.parse(JSON.stringify(DefaultNobleFilterEfficiencies));

    // Update input fields
    initializeEfficiencySettings();

    // Clear saved settings
    localStorage.removeItem('NobleFilterEfficiencies');

    // Refresh the nobles display
    drawNobles();
}

// Helper function to deep merge objects
function mergeDeep(target, source) {
    if (typeof target !== 'object' || typeof source !== 'object') return source;

    for (const key in source) {
        if (typeof source[key] === 'object' && source[key] !== null) {
            if (!target[key]) Object.assign(target, { [key]: {} });
            mergeDeep(target[key], source[key]);
        } else {
            Object.assign(target, { [key]: source[key] });
        }
    }

    return target;
}

function rankNobles() {
    switch (nobleView.rankCategory) {
        case "Combat": {
            getScoreAndSort(NobleFilterEfficiencies.Combat)
            break;
        }
        case "Exploring": {
            getScoreAndSort(NobleFilterEfficiencies.Exploring)
            break;
        }
        case "Trading": {
            getScoreAndSort(NobleFilterEfficiencies.Trading)
            break;
        }
        case "Mining": {
            getScoreAndSort(NobleFilterEfficiencies.Mining)
            break;
        }
        case "None":
        default: {
            NoblesByRank = [];
            var candidates = rankCandidateMap(false);
            for (key in candidates) {
                if (!nobleListVisible(key)) continue;
                var thisGuy = {
                    name: key,
                    score: 0
                }
                if (candidates[key].AllianceOwner) thisGuy.src = candidates[key];
                NoblesByRank.push(thisGuy);
            }
        }
    }
    function getScoreAndSort(source) {
        NoblesByRank = new Array();
        if (nobleView.compareAll) {
            return compareAllRankedMates(source);
        }
        if (SelectedSuitor) {
            return getSuitorScoreAndSort(source);
        }
        // Just plain ranking
        var specialtyWeights = rankSpecialtyWeights(source);
        var candidates = rankCandidateMap(false);
        for (var index in candidates) {
            if (!nobleListVisible(index)) continue;
            var thisScore = 0;
            var thisNoble = candidates[index];
            var scoreCatagories = {};
            for (key in source) {
                if (key == "Specialty") {
                    // "None" = All specialties (max weight per stat);
                    // an explicit sub-filter counts only itself.
                    var thisSpecialty = specialtyWeights;
                    for (var item in thisSpecialty) {
                        var score = thisNoble.GetStatTotal(item) * thisSpecialty[item];
                        if (score > 0) {
                            scoreCatagories[item] = {
                                score: (scoreCatagories[item]?.score ?? 0) + score,
                                ratio: thisSpecialty[item]
                            }
                        }
                        thisScore += score;
                    }
                } else {
                    var score = thisNoble.GetStatTotal(key) * source[key];
                    if (score > 0) {
                        scoreCatagories[key] = {
                            score: (scoreCatagories[key]?.score ?? 0) + score,
                            ratio: source[key]
                        }
                    }
                    thisScore += score;
                }
            }
            var thisGuy = {
                name: index,
                score: thisScore,
                breakdown: scoreCatagories
            }
            if (thisNoble.AllianceOwner) thisGuy.src = thisNoble;
            NoblesByRank.push(thisGuy);
        }
        NoblesByRank.sort(compareNobles)
    }
    function getSuitorScoreAndSort(source) {
        var specialtyWeights = rankSpecialtyWeights(source);
        //The Suitor
        var thisGuy = {
            name: SelectedSuitor.Name,
            message: "The Suitor (" + (SelectedSuitor.Gender ?? "???") + ")",
            src: SelectedSuitor
        }
        NoblesByRank.push(thisGuy);

        var candidates = rankCandidateMap(false);
        for (var index in candidates) {
            if (!nobleSearchMatches(index)) continue; // search filters candidates; gender is handled by the suitor logic itself
            var totalSoFar = 0;
            var otherNoble = candidates[index];
            var scoreCatagories = {};
            var unsureGender = false;
            if (SelectedSuitor.Gender) {
                if (otherNoble.Gender) {
                    if (SelectedSuitor.Gender == otherNoble.Gender) {
                        continue; //same gender
                    }
                } else {
                    unsureGender = true;
                }
            }

            if (SelectedSuitor == otherNoble) continue; //Skip himself
            var totalMatching = 0;
            // Inbred/Bastard/Married excluded from Unique/Matching/Avg IT counts
            var totalTraits = countableTraitTotal(SelectedSuitor) + countableTraitTotal(otherNoble);
            // Pair Score Total, counted exactly as Compare All counts
            // it: both parents summed, a matching trait halved on each
            // side (0.5 + 0.5 = full). The halving lives only here;
            // the ranking itself is the pair Breeding Score below
            // (Parrot6, 2026-12-21), which values a unique trait over
            // a matching one through the high-IT tail instead of a
            // flat half on the candidate alone.
            var pairScoreTotal = 0;
            // Upgrade suggestions per side, collected in the same pass;
            // only the candidate's are shown on the card (the suitor's
            // would repeat on every card), but the suitor's are still
            // computed so duplicate marking matches Compare All for
            // the same pair.
            var candidateUpgrades = {};
            var suitorUpgrades = {};
            [otherNoble, SelectedSuitor].forEach(function (noble, side) {
                var partner = side == 0 ? SelectedSuitor : otherNoble;
                [noble.InheretedTraits, noble.InnateTraits].forEach(function (list) {
                    for (var key in list) {
                        var thisTrait = list[key];
                        var isMatching = !!(partner.InheretedTraits[key] || partner.InnateTraits[key]);
                        if (side == 0 && isMatching && !traitIsNonInheritable(key, thisTrait)) totalMatching++;
                        var sco = getScoreFromTrait(thisTrait, isMatching);
                        pairScoreTotal += sco;
                        var potentialUpgrades = compareTraitToUpgradedVersions(thisTrait, sco, isMatching, noble, partner, getScoreFromTrait);
                        if (side == 0) candidateUpgrades = { ...candidateUpgrades, ...potentialUpgrades };
                        else suitorUpgrades = { ...suitorUpgrades, ...potentialUpgrades };
                    }
                });
            });

            var uniq = totalTraits - totalMatching;
            // Breakdown order matches the Compare All card
            // (Parrot6, 2026-12-20): Score Total, Unique, Matching,
            // Total, Avg IT, Top IT Score, Top IT Value, Top IT Odds.
            scoreCatagories["Score Total"] = {
                score: pairScoreTotal.toFixed(3),
                ratio: null
            }
            scoreCatagories["Unique Traits"] = {
                score: uniq,
                ratio: null
            }
            scoreCatagories["Matching"] = {
                score: totalMatching,
                ratio: null
            }
            scoreCatagories["Total Traits"] = {
                score: totalTraits,
                ratio: null
            }
            var avgIt = ((((uniq - totalMatching) + (2 * totalMatching)) * TraitInheretChance) / 100).toFixed(3); // matching: one roll at doubled % (Parrot6, 2026-12-21)
            scoreCatagories["Avg IT Baby"] = {
                score: avgIt,
                ratio: null
            }
            // Same pair numbers Compare All shows, from the same
            // functions, so the same pair scores identically on both
            // screens: category-only Top IT, matching trait one roll
            // at doubled %, Breeding Score = Top IT Score +
            // log10(Top IT Value). 0/negative-value traits earn no
            // Breeding credit, consistent with Compare All.
            var pairTop = topItScore(nobleTraitList(SelectedSuitor), nobleTraitList(otherNoble), function (t) { return getScoreFromTrait(t, false); });
            scoreCatagories["Top IT Score"] = {
                score: pairTop.score.toFixed(3),
                ratio: null
            }
            var vw = valueWeightedTopIt(nobleTraitList(SelectedSuitor), nobleTraitList(otherNoble), function (t) { return getScoreFromTrait(t, false); });
            scoreCatagories["Top IT Value"] = {
                score: vw.value.toFixed(1),
                ratio: null
            }
            scoreCatagories["Top IT Odds"] = {
                score: topItOddsText(pairTop.dist),
                ratio: null
            }
            if (unsureGender) {
                scoreCatagories["Gender"] = {
                    score: "???",
                    ratio: null
                }
            }
            // Candidate Upgrades/Swaps expanders, same as the
            // Compare All pair card for this pair (Parrot6,
            // 2026-12-21): collapsed, and only listed when at least
            // one actually helps. The candidate is the noble being
            // upgraded/swapped, named as Compare All names it.
            var candidateUpgradesMarked = markDuplicateValues(candidateUpgrades, suitorUpgrades);
            annotateUpgradeEffects(candidateUpgradesMarked, otherNoble, SelectedSuitor, getScoreFromTrait);
            if (Object.keys(candidateUpgradesMarked).length) {
                scoreCatagories[otherNoble.Name + " Upgrades"] = {
                    html: createUpgradeSkillHtml(candidateUpgradesMarked),
                    score: Object.values(candidateUpgradesMarked).join(' & '),
                    ratio: null
                }
            }
            var candidateSwaps = swapsThatHelp(otherNoble, SelectedSuitor, getScoreFromTrait);
            candidateSwaps.forEach(function (h) { h.effect = pairChangeEffect(otherNoble, SelectedSuitor, h.sacrifice, TraitList[h.swap.appTraitId], function (t) { return getScoreFromTrait(t, false); }); });
            if (candidateSwaps.length) {
                scoreCatagories[otherNoble.Name + " Swaps"] = {
                    html: createSwapSkillHtml(candidateSwaps),
                    score: candidateSwaps.map(function (h) { return h.swap.appTraitId; }).join(' & '),
                    ratio: null
                }
            }
            // Classic Score, hidden like Compare All: kept in the
            // breakdown for rank-metric sorting, not displayed.
            var avgRoll;
            if (breedingModelIsRecorded()) {
                var rec = recordedPairExpectation(SelectedSuitor, otherNoble, function (t) { return getScoreFromTrait(t, false); });
                scoreCatagories["Avg IT Baby"].score = rec.count.toFixed(3);
                avgRoll = rec.score;
            } else {
                avgRoll = uniq ? (pairScoreTotal / uniq) * avgIt : 0;
            }
            scoreCatagories["Classic Score"] = {
                score: ((pairScoreTotal + avgRoll) / 2).toFixed(3),
                ratio: null,
                hidden: true
            }
            var thisGuy = {
                name: index,
                score: vw.score.toFixed(3),
                scoreLabel: "Breeding Score",
                breakdown: scoreCatagories
            }
            if (otherNoble.AllianceOwner) thisGuy.src = otherNoble;
            NoblesByRank.push(thisGuy);
        }
        // #rank is the Breeding Score rank (as in Compare All), even
        // when another metric orders the list; the suitor row itself
        // stays pinned first and unranked.
        var candidatesByBreeding = NoblesByRank.filter(function (e) { return !e.message; })
            .sort(function (a, b) { return b.score - a.score; });
        candidatesByBreeding.forEach(function (e, i) { e.rank = i + 1; });
        NoblesByRank.sort(compareNobles)

        function getScoreFromTrait(thisTrait, isMatching) {
            // Breeding score only: status traits a baby can never
            // inherit earn no breeding credit. Regular (non-breeding)
            // ranking scores via GetStatTotal and still counts them.
            // Identical to the Compare All copy, MythicTier max-tier
            // handling included, so a pair scores the same here.
            if (traitIsNonInheritable(thisTrait && thisTrait.ID, thisTrait)) return 0;
            var thisTraitAbilityList = thisTrait.TraitAbilityList;
            if (thisTrait.MythicTier) {
                var maxTierIndex = Math.max(0, ultraTierCount(thisTrait.Name) - 1);
                if (MythicalTiers[maxTierIndex] !== thisTrait.MythicTier) {
                    thisTraitAbilityList = getUltraTraitAbilityList(thisTrait.Name, thisTrait.Catagory, maxTierIndex) ?? thisTraitAbilityList;
                }
            }
            var thisTotalSoFar = 0;
            thisTraitAbilityList.forEach(ability => {
                var thisAbilityEFfectType = ability.EffectType;
                if (source[thisAbilityEFfectType]) {
                    var efficiency = source[thisAbilityEFfectType] * (isMatching ? .5 : 1);
                    var thisScore = parseInt(ability.EffectMultiplier) * efficiency;
                    thisTotalSoFar += thisScore;
                } else if (specialtyWeights[thisAbilityEFfectType]) {
                    var efficiency = specialtyWeights[thisAbilityEFfectType] * (isMatching ? .5 : 1);
                    var thisScore = parseInt(ability.EffectMultiplier) * efficiency;
                    thisTotalSoFar += thisScore;
                }
            });
            return thisTotalSoFar;
        }
    }

    function compareAllRankedMates(source) {
        var specialtyWeights = rankSpecialtyWeights(source);
        var candidates = rankCandidateMap(true);
        for (var index1 in candidates) {
            var noble1 = candidates[index1];

            for (var index2 in candidates) {
                var totalSoFar = 0;
                var otherNoble = candidates[index2];
                if (noble1 == otherNoble) continue; //Skip himself
                var alreadyExists = false;
                for (var index in NoblesByRank) { //Skip same combination
                    var thisNobleByRank = NoblesByRank[index];
                    if (thisNobleByRank.name == index2 && thisNobleByRank.name2 == index1) {
                        alreadyExists = true;
                    }
                    if (thisNobleByRank.name == index1 && thisNobleByRank.name2 == index2) {
                        alreadyExists = true;
                    }
                }
                if (alreadyExists) continue;

                var unsureGender = false;

                if (noble1.Gender) {
                    if (otherNoble.Gender) {
                        if (noble1.Gender == otherNoble.Gender) {
                            continue; //same gender
                        }
                    } else {
                        unsureGender = true;
                    }
                } else {
                    unsureGender = true;
                }
                var scoreCatagories = {};


                var totalMatching = 0;
                var noble1Score = 0;
                var noble1ScoreUpgrades = {};
                var otherNobleScore = 0;
                var otherNobleUpgrades = {};
                // Inbred/Bastard/Married excluded from Unique/Matching/Total/Avg IT counts
                var totalTraits = countableTraitTotal(noble1) + countableTraitTotal(otherNoble);
                var totalMythicTraits = 0;
                var mythicTraitsCount = {};
                //Right hand side noble
                for (var key in otherNoble.InheretedTraits) {
                    var thisTrait = otherNoble.InheretedTraits[key];
                    // console.log(thisTrait, thisTrait.Tier);

                    var isMatching = false;
                    if (noble1.InheretedTraits[key]) {
                        isMatching = true;
                    }
                    if (noble1.InnateTraits[key]) {
                        isMatching = true;
                    }

                    if (isMatching && !traitIsNonInheritable(key, thisTrait)) {
                        totalMatching++;
                    }

                    var sco = getScoreFromTrait(thisTrait, isMatching);
                    // check upgrades scores
                    var potentialUpgrades = compareTraitToUpgradedVersions(thisTrait, sco, isMatching, otherNoble, noble1, getScoreFromTrait);
                    otherNobleUpgrades = { ...otherNobleUpgrades, ...potentialUpgrades };


                    otherNobleScore += sco;
                    totalSoFar += sco;

                    if (thisTrait.Tier == TierQualityNumerical.Mythical) {
                        totalMythicTraits++;
                        mythicTraitsCount[thisTrait.Name] ? mythicTraitsCount[thisTrait.Name] = 1 : mythicTraitsCount[thisTrait.Name] = mythicTraitsCount[thisTrait.Name] + 1;
                    }
                }

                for (var key in otherNoble.InnateTraits) {
                    var thisTrait = otherNoble.InnateTraits[key];
                    var isMatching = false;
                    if (noble1.InheretedTraits[key]) {
                        isMatching = true;
                    }
                    if (noble1.InnateTraits[key]) {
                        isMatching = true;
                    }

                    if (isMatching && !traitIsNonInheritable(key, thisTrait)) totalMatching++;
                    var sco = getScoreFromTrait(thisTrait, isMatching);

                    // check upgrades scores
                    var potentialUpgrades = compareTraitToUpgradedVersions(thisTrait, sco, isMatching, otherNoble, noble1, getScoreFromTrait);
                    otherNobleUpgrades = { ...otherNobleUpgrades, ...potentialUpgrades };

                    otherNobleScore += sco;
                    totalSoFar += sco;

                    if (thisTrait.Tier == TierQualityNumerical.Mythical) {
                        totalMythicTraits++;
                        mythicTraitsCount[thisTrait.Name] ? mythicTraitsCount[thisTrait.Name] = 1 : mythicTraitsCount[thisTrait.Name] = mythicTraitsCount[thisTrait.Name] + 1;
                    }
                }

                // Skip if garbage pairing
                if (otherNobleScore <= 0) continue;

                //Left hand side noble
                for (var key in noble1.InheretedTraits) {
                    var thisTrait = noble1.InheretedTraits[key];
                    var isMatching = false;
                    if (otherNoble.InheretedTraits[key]) {
                        isMatching = true;
                    }
                    if (otherNoble.InnateTraits[key]) {
                        isMatching = true;
                    }

                    var sco = getScoreFromTrait(thisTrait, isMatching);

                    // check upgrades scores
                    var potentialUpgrades = compareTraitToUpgradedVersions(thisTrait, sco, isMatching, noble1, otherNoble, getScoreFromTrait);
                    noble1ScoreUpgrades = { ...noble1ScoreUpgrades, ...potentialUpgrades };
                    noble1Score += sco;
                    totalSoFar += sco;

                    if (thisTrait.Tier == TierQualityNumerical.Mythical) {
                        totalMythicTraits++;
                        mythicTraitsCount[thisTrait.name] ? mythicTraitsCount[thisTrait.name] = 1 : mythicTraitsCount[thisTrait.name] = mythicTraitsCount[thisTrait.name] + 1;
                    }
                }

                for (var key in noble1.InnateTraits) {
                    var thisTrait = noble1.InnateTraits[key];
                    var isMatching = false;
                    if (otherNoble.InheretedTraits[key]) {
                        isMatching = true;
                    }
                    if (otherNoble.InnateTraits[key]) {
                        isMatching = true;
                    }

                    var sco = getScoreFromTrait(thisTrait, isMatching);

                    // check upgrades scores
                    var potentialUpgrades = compareTraitToUpgradedVersions(thisTrait, sco, isMatching, noble1, otherNoble, getScoreFromTrait);
                    noble1ScoreUpgrades = { ...noble1ScoreUpgrades, ...potentialUpgrades };
                    noble1Score += sco;
                    totalSoFar += sco;

                    if (thisTrait.Tier == TierQualityNumerical.Mythical) {
                        totalMythicTraits++;
                        mythicTraitsCount[thisTrait.name] ? mythicTraitsCount[thisTrait.name] = 1 : mythicTraitsCount[thisTrait.name] = mythicTraitsCount[thisTrait.name] + 1;
                    }
                }
                // Skip if garbage pairing
                if (noble1Score <= 0) continue;
                scoreCatagories["Score Total"] = {
                    score: totalSoFar.toFixed(3),
                    ratio: null
                }
                var uniq = totalTraits - totalMatching;
                scoreCatagories["Unique Traits"] = {
                    score: uniq,
                    ratio: null
                }
                scoreCatagories["Matching"] = {
                    score: totalMatching,
                    ratio: null
                }
                scoreCatagories["Total Traits"] = {
                    score: totalTraits,
                    ratio: null
                }
                var avgIt = (((totalTraits - (2 * totalMatching)) + (2 * totalMatching)) * (TraitInheretChance / 100)).toFixed(3); // matching: one roll at doubled %
                scoreCatagories["Avg IT Baby"] = {
                    score: avgIt,
                    ratio: null
                }
                // Experimental: IT-weighted score of the whole inherited
                // count distribution (see topItScore).
                var pairTop = topItScore(nobleTraitList(noble1), nobleTraitList(otherNoble), function (t) { return getScoreFromTrait(t, false); });
                scoreCatagories["Top IT Score"] = {
                    score: pairTop.score.toFixed(3),
                    ratio: null
                }
                // Top IT Value sits beside Top IT Score, before the
                // odds line (Parrot6, 2026-12-20); computed here so
                // the breakdown insertion order is the display order.
                var vw = valueWeightedTopIt(nobleTraitList(noble1), nobleTraitList(otherNoble), function (t) { return getScoreFromTrait(t, false); });
                scoreCatagories["Top IT Value"] = {
                    score: vw.value.toFixed(1),
                    ratio: null
                }
                scoreCatagories["Top IT Odds"] = {
                    score: topItOddsText(pairTop.dist),
                    ratio: null
                }

                if (unsureGender) {
                    scoreCatagories["Gender"] = {
                        score: "???",
                        ratio: null
                    }
                }
                // Only list a noble's upgrades when it actually has some:
                // an all-Mythical noble has nothing to upgrade to, and an
                // empty "X Upgrades" line just looks broken.
                var noble1UpgradesMarked = markDuplicateValues(noble1ScoreUpgrades, otherNobleUpgrades);
                annotateUpgradeEffects(noble1UpgradesMarked, noble1, otherNoble, getScoreFromTrait);
                if (Object.keys(noble1UpgradesMarked).length) {
                    scoreCatagories[noble1.Name + " Upgrades"] = {
                        html: createUpgradeSkillHtml(noble1UpgradesMarked),
                        score: Object.values(noble1UpgradesMarked).join(' & '),
                        ratio: null
                    }
                }
                var otherUpgradesMarked = markDuplicateValues(otherNobleUpgrades, noble1ScoreUpgrades);
                annotateUpgradeEffects(otherUpgradesMarked, otherNoble, noble1, getScoreFromTrait);
                if (Object.keys(otherUpgradesMarked).length) {
                    scoreCatagories[otherNoble.Name + " Upgrades"] = {
                        html: createUpgradeSkillHtml(otherUpgradesMarked),
                        score: Object.values(otherUpgradesMarked).join(' & '),
                        ratio: null
                    }
                }
                // Elite trait swaps that would raise this noble's score
                // against the other noble of the pair (role-restricted
                // consumables; see swapsThatHelp). Only listed when at
                // least one swap actually helps.
                var noble1Swaps = swapsThatHelp(noble1, otherNoble, getScoreFromTrait);
                noble1Swaps.forEach(function (h) { h.effect = pairChangeEffect(noble1, otherNoble, h.sacrifice, TraitList[h.swap.appTraitId], function (t) { return getScoreFromTrait(t, false); }); });
                if (noble1Swaps.length) {
                    scoreCatagories[noble1.Name + " Swaps"] = {
                        html: createSwapSkillHtml(noble1Swaps),
                        score: noble1Swaps.map(function (h) { return h.swap.appTraitId; }).join(' & '),
                        ratio: null
                    }
                }
                var otherSwaps = swapsThatHelp(otherNoble, noble1, getScoreFromTrait);
                otherSwaps.forEach(function (h) { h.effect = pairChangeEffect(otherNoble, noble1, h.sacrifice, TraitList[h.swap.appTraitId], function (t) { return getScoreFromTrait(t, false); }); });
                if (otherSwaps.length) {
                    scoreCatagories[otherNoble.Name + " Swaps"] = {
                        html: createSwapSkillHtml(otherSwaps),
                        score: otherSwaps.map(function (h) { return h.swap.appTraitId; }).join(' & '),
                        ratio: null
                    }
                }

                // Scoring formula: the average of the max roll (every
                // trait inherited, totalSoFar) and the average roll.
                //   Classic average roll:  (totalSoFar / uniq) * avgIt —
                //     the mean trait score times the flat-7.5% expected
                //     trait count.
                //   Recorded average roll: sum(trait score x its own
                //     inherit chance) — the same quantity, but each trait
                //     weighed by its rarity's recorded rate (shared
                //     traits roll once at doubled %).
                var avgRoll;
                if (breedingModelIsRecorded()) {
                    var rec = recordedPairExpectation(noble1, otherNoble, function (t) { return getScoreFromTrait(t, false); });
                    scoreCatagories["Avg IT Baby"].score = rec.count.toFixed(3);
                    avgRoll = rec.score;
                } else {
                    avgRoll = (totalSoFar / uniq) * avgIt;
                }
                totalSoFar = (totalSoFar + avgRoll) / 2;
                // The formula above is kept as "Classic Score"; Breeding
                // Score is now value-weighted Top IT (see
                // valueWeightedTopIt): every possible baby weighed by
                // 10^IT and by the ranked value of the traits it carries.
                // Classic Score stays in the breakdown for rank-metric
                // sorting but is no longer displayed on the card
                // (Parrot6, 2026-12-20); renderers skip hidden rows.
                scoreCatagories["Classic Score"] = {
                    score: totalSoFar.toFixed(3),
                    ratio: null,
                    hidden: true
                }
                var thisSet = {
                    name: index1,
                    name2: index2,
                    score: vw.score.toFixed(3),
                    breakdown: scoreCatagories,
                    nameScore: noble1Score,
                    name2Score: otherNobleScore
                }

                NoblesByRank.push(thisSet);
            }

            function getScoreFromTrait(thisTrait, isMatching) {
                // Breeding score only: status traits a baby can never
                // inherit earn no breeding credit (Score Total / Classic
                // numerator agree with the Unique denominator). Regular
                // (non-breeding) ranking scores via GetStatTotal and
                // still counts them.
                if (traitIsNonInheritable(thisTrait && thisTrait.ID, thisTrait)) return 0;
                var thisTraitAbilityList = thisTrait.TraitAbilityList;
                if (thisTrait.MythicTier) {
                    // Score the trait at its max ultra tier WITHOUT
                    // mutating the stored trait. This used to call
                    // SetMythicTier(max) on the player's live trait
                    // object, so a Compare All run silently maxed every
                    // Mythical trait's level and the next save/sync
                    // persisted the maxed values (player report
                    // 2026-12-08: "it sets it to max lvl").
                    var maxTierIndex = Math.max(0, ultraTierCount(thisTrait.Name) - 1);
                    if (MythicalTiers[maxTierIndex] !== thisTrait.MythicTier) {
                        thisTraitAbilityList = getUltraTraitAbilityList(thisTrait.Name, thisTrait.Catagory, maxTierIndex) ?? thisTraitAbilityList;
                    }
                }
                var thisTotalSoFar = 0;
                thisTraitAbilityList.forEach(ability => {
                    var thisAbilityEFfectType = ability.EffectType;
                    if (source[thisAbilityEFfectType]) {
                        var efficiency = source[thisAbilityEFfectType] * (isMatching ? .5 : 1);
                        var thisScore = parseInt(ability.EffectMultiplier) * efficiency;
                        thisTotalSoFar += thisScore;
                    } else if (specialtyWeights[thisAbilityEFfectType]) {
                        var efficiency = specialtyWeights[thisAbilityEFfectType] * (isMatching ? .5 : 1);
                        var thisScore = parseInt(ability.EffectMultiplier) * efficiency;
                        thisTotalSoFar += thisScore;
                    }
                });
                return thisTotalSoFar;
            }

        }
        NoblesByRank.sort((a, b) => { return b.score - a.score; });
        NoblesByRank.forEach((item, index) => {
            item.rank = index + 1;
        })
        NoblesByRank.sort(compareNobles)
    }
}


// ---------------------------------------------------------------------------
// Inherit-chance model for pair scoring (shared with the Multi-Simulator,
// saved as kmBreedingModel — see setBreedingModelPref there).
//   Classic:  every trait entry at the flat TraitInheretChance (7.5%);
//             Breeding Score = avg of the max roll and the average roll.
//             A trait both parents carry rolls ONCE at doubled %
//             (Parrot6, 2026-12-21), in both models.
//   Recorded: every trait entry at its rarity's recorded rate
//             (TraitRecordedRates); same Breeding Score formula, with
//             the average roll = sum(trait score x inherit chance).
function breedingModelIsRecorded() {
    return typeof multiSimModel !== 'undefined' && multiSimModel == 'recorded';
}
function setBreedingModel(value) {
    if (typeof setBreedingModelPref === 'function') setBreedingModelPref(value);
    drawNobles();
    renderNobleRankPop();
}

// Recorded expectation for a couple: each unique trait (by ID, 'Other'
// category skipped) inherits on ONE roll at the summed chance
// p = min(1, pA + pB) — a trait both parents carry rolls once at
// doubled % (Parrot6, 2026-12-21, from recorded data), not two
// independent rolls. pA/pB are the carrying parents' per-entry rarity
// rates (0 if not carried).
// scoreOf(trait) gives the trait's full score in the current ranking.
// Returns { score: sum(score x p), count: sum(p), mythic: sum(p) over
// Mythical traits }.
function recordedPairExpectation(a, b, scoreOf) {
    var byId = {};
    var order = [];
    [a, b].forEach(function (n) {
        var seen = {};
        [n.InheretedTraits, n.InnateTraits].forEach(function (list) {
            for (var id in list) {
                if (seen[id]) continue;
                seen[id] = true;
                var t = list[id];
                if (!t || (t.Catagory && t.Catagory.includes && t.Catagory.includes('Other'))) continue;
                if (traitIsNonInheritable(id, t)) continue; // Married (Special) never rolls
                var p = multiSimRecordedChance(t.Tier);
                if (!byId[id]) { byId[id] = { trait: t, p: 0 }; order.push(id); }
                byId[id].p = Math.min(1, byId[id].p + p);
            }
        });
    });
    var out = { score: 0, count: 0, mythic: 0 };
    order.forEach(function (id) {
        var e = byId[id];
        out.score += scoreOf(e.trait) * e.p;
        out.count += e.p;
        if (e.trait.Tier == TierQualityNumerical.Mythical) out.mythic += e.p;
    });
    return out;
}

// ---------------------------------------------------------------------------
// Experimental "Top IT Score" (Parrot6, 2026-12-15): the goal of breeding
// is the highest IT baby possible, so a 1-in-10,000 chance of a 9 IT has to
// count for far more than the same chance of an 8 IT. The score weights
// every possible inherited-trait count k by TopItBase^k and reports
//     log_base( sum over k of P(k) x base^k )
// in IT units. Each extra IT is worth base (10) times the one below it, so
// the sum is carried by the highest counts the pair can still roll at a
// real (if tiny) chance: roughly its top three reachable IT values. Lower
// counts barely move it. With base -> 1 it would collapse to the plain
// average IT, which is why it tracks Avg IT Baby but rewards pairs whose
// odds stretch further out. P(k) is the exact Poisson-binomial count
// distribution under the selected inherit-chance model (Classic 7.5% per
// trait entry, or Recorded rates by rarity), 'Other' markers skipped.
var TopItBase = 10;

function nobleTraitList(noble) {
    var out = [];
    [noble.InheretedTraits, noble.InnateTraits].forEach(function (map) {
        for (var id in map) if (map[id]) out.push(map[id]);
    });
    return out;
}

function traitIsOtherCategory(t) {
    return !!(t && t.Catagory && t.Catagory.includes && t.Catagory.includes('Other'));
}

// Per unique trait ID: { trait, p }, p its chance to land on the baby:
// ONE roll, at the summed per-entry chances of the carrying parents
// (matching trait = doubled %, capped at 100%).
function pairTraitRolls(listA, listB) {
    var recorded = breedingModelIsRecorded() && typeof multiSimRecordedChance === 'function';
    var byId = {};
    var order = [];
    [listA, listB].forEach(function (list) {
        var seen = {};
        list.forEach(function (t) {
            if (!t || seen[t.ID] || traitIsOtherCategory(t) || traitIsNonInheritable(t.ID, t)) return;
            seen[t.ID] = true;
            var p = recorded ? multiSimRecordedChance(t.Tier) : TraitInheretChance / 100;
            if (!byId[t.ID]) { byId[t.ID] = { trait: t, p: 0 }; order.push(t.ID); }
            byId[t.ID].p = Math.min(1, byId[t.ID].p + p);
        });
    });
    return order.map(function (id) { return { trait: byId[id].trait, p: byId[id].p }; });
}

// With valueOf given, only traits worth points in the ranked category
// count (Parrot6, 2026-12-21: Top IT Score/Odds follow Breeding Score's
// category-only rule from v1.446, so the card composes again:
// Breeding Score = Top IT Score + log10(Top IT Value)).
function pairItProbs(listA, listB, valueOf) {
    var rolls = pairTraitRolls(listA, listB);
    if (valueOf) rolls = rolls.filter(function (r) { return valueOf(r.trait) > 0; });
    return rolls.map(function (r) { return r.p; });
}

// Breeding Score (Parrot6, 2026-12-15: "value-weighted Top IT"):
//     log10( E[ 10^IT x V ] )
// over every possible baby, where IT is its inherited-trait count and V
// the summed ranked value of the traits it carries (each trait at its
// full, unmatched score). The 10^IT factor is the Top IT weighting, so
// the highest IT babies a pair can roll dominate, and among those the
// ones carrying the valuable traits score more. Because 10^IT factors
// over traits, it has a closed form:
//     E[10^IT x V] = E[10^IT] x sum_i v_i q_i,  q_i = 10 p_i / (1 + 9 p_i)
// q_i is trait i's chance under that high-IT weighting, so
//     Breeding Score = Top IT Score + log10(Top IT Value),
//     Top IT Value   = sum_i v_i q_i
// i.e. the trait value of a typical high-IT baby from the pair.
// IT here counts only traits worth points in the ranked category
// (Parrot6, 2026-12-20: a Merchant/Explorer pair ranked high for
// Trading because the Explorer's traits, worth 0 for Trading, still
// raised the pair's IT possibilities). A 0-value trait now adds
// nothing, so a parent scores only for what it brings to the category.
function valueWeightedTopIt(listA, listB, valueOf) {
    var rolls = pairTraitRolls(listA, listB);
    var logW = 0, value = 0;
    rolls.forEach(function (r) {
        var v = valueOf(r.trait);
        if (!(v > 0)) return;
        var m = 1 + (TopItBase - 1) * r.p;
        logW += Math.log10(m);
        value += v * (TopItBase * r.p / m);
    });
    return { score: value > 0 ? logW + Math.log10(value) : 0, value: value, topIt: logW };
}

function itCountDistribution(probs) {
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

function topItScore(listA, listB, valueOf) {
    var dist = itCountDistribution(pairItProbs(listA, listB, valueOf));
    var sum = 0;
    for (var k = 0; k < dist.length; k++) sum += dist[k] * Math.pow(TopItBase, k);
    return { score: sum > 0 ? Math.log(sum) / Math.log(TopItBase) : 0, dist: dist };
}

// "8+ IT 1 in 2.3k · 9+ IT 1 in 31k · 10+ IT 1 in 410k": the three
// highest counts the pair reaches at better than one in a million.
function topItOddsText(dist) {
    var tail = new Array(dist.length + 1).fill(0);
    for (var k = dist.length - 1; k >= 0; k--) tail[k] = tail[k + 1] + dist[k];
    var ks = [];
    for (var k = dist.length - 1; k >= 1 && ks.length < 3; k--) {
        if (tail[k] >= 1e-6) ks.unshift(k);
    }
    if (!ks.length) return "";
    return ks.map(function (k) { return k + "+ IT 1 in " + formatOneIn(1 / tail[k]); }).join(" · ");
}

function formatOneIn(n) {
    if (n < 10) return (Math.round(n * 10) / 10).toString();
    if (n < 1000) return Math.round(n).toString();
    if (n < 1e6) return (n < 1e4 ? (Math.round(n / 100) / 10) : Math.round(n / 1000)) + "k";
    return (n < 1e7 ? (Math.round(n / 1e5) / 10) : Math.round(n / 1e6)) + "M";
}

// The Compare All pair stats, counted the way the ranking counts them:
// every countable trait entry of both nobles (Inbred/Bastard/Married
// excluded); Matching = the second noble's
// traits the first also holds; Unique = Total - Matching.
function pairCountStats(listA, listB) {
    // Inbred/Bastard/Married are not inheritance entries (shared
    // exclusion): they count toward neither total nor matching.
    listA = listA.filter(function (t) { return t && !traitIsNonInheritable(t.ID, t); });
    listB = listB.filter(function (t) { return t && !traitIsNonInheritable(t.ID, t); });
    var idsA = {};
    listA.forEach(function (t) { idsA[t.ID] = true; });
    var matching = 0, mythic = 0;
    listB.forEach(function (t) { if (idsA[t.ID]) matching++; });
    listA.concat(listB).forEach(function (t) { if (t.Tier == TierQualityNumerical.Mythical) mythic++; });
    var total = listA.length + listB.length;
    return { total: total, matching: matching, unique: total - matching, mythic: mythic };
}

// Chance of rolling at least k IT, for every k.
function itTailChances(dist) {
    var tail = new Array(dist.length + 1).fill(0);
    for (var k = dist.length - 1; k >= 0; k--) tail[k] = tail[k + 1] + dist[k];
    return tail;
}

// The IT counts the Top IT Odds line names: the three highest the pair
// reaches at better than one in a million.
function topItTargets(dist) {
    var tail = itTailChances(dist);
    var ks = [];
    for (var k = dist.length - 1; k >= 1 && ks.length < 3; k--) {
        if (tail[k] >= 1e-6) ks.push(k);
    }
    return ks; // highest first
}

// "+18%" / "-9%" / "x2.4" (big gains read as a multiple), "" when the
// change rounds to nothing.
function itOddsChangeText(before, after) {
    if (before <= 0) return after > 0 ? "new" : "";
    var ratio = after / before;
    if (ratio >= 2) return "x" + (Math.round(ratio * 10) / 10);
    var pct = Math.round((ratio - 1) * 100);
    if (!pct) return "";
    return (pct > 0 ? "+" : "") + pct + "%";
}

// What replacing `removeTrait` with `addTrait` on `owner` does to the
// pair: "Unique Traits +1, Matching -1 · 9+ IT +30%, 8+ IT +25%, 7+ IT
// +20%". The IT part is the relative change in the chance of a baby with
// at least that many IT, for the pair's top three IT counts (the ones
// its Top IT Odds line shows). worse = the change costs uniques or
// lowers the chance of the pair's best IT count.
// ---------------------------------------------------------------------------
// Pair upgrade/swap suggestions, shared by Compare All pair cards and
// Rank mates (suitor) candidate cards (Parrot6, 2026-12-21). The pair's
// own getScoreFromTrait is passed in, since it closes over the ranked
// category's weights; effects are judged against the pair exactly as
// Compare All judges them.
// Each upgrade row gains the pair-stat changes it causes
// (Unique Traits / Matching and the per-IT odds
// changes), computed after duplicate marking so the marking
// still compares the bare upgrade.
function annotateUpgradeEffects(marked, owner, other, getScoreFromTrait) {
    for (var uk in marked) {
        var u = marked[uk];
        if (TraitList[u.from] && TraitList[u.to]) {
            u.effect = pairChangeEffect(owner, other, TraitList[u.from], TraitList[u.to], function (t) { return getScoreFromTrait(t, false); });
        }
    }
}

function markDuplicateValues(obj1, obj2) {
    const result = structuredClone(obj1);

    for (const [key, value1] of Object.entries(obj1)) {
        if (key in obj2) {
            const value2 = obj2[key];

            // Deep equality check for everything
            if (JSON.stringify(value1) === JSON.stringify(value2)) {
                // You can choose how to mark it
                result[key] = { ...value1, duplicate: true };
            }
        }
    }

    return result;
}

function compareTraitToUpgradedVersions(thisTrait, score, matching, thisNoble, theOtherNoble, getScoreFromTrait) {
    var upgrades = {};
    //console.log(thisTrait.Name, thisTrait.Tier < 4, thisTrait.Tier >= 2, thisTrait.copy().ID.replaceAll("Exceptional", "Legendary").replaceAll("Legendary", "Mythical"));

    // Check if ultra exists and this trait is < tier 4 >= tier 2
    if (thisTrait.Tier < 4 && thisTrait.Tier >= 2 && TraitList[thisTrait.copy().ID.replaceAll("Exceptional", "Legendary").replaceAll("Legendary", "Mythical")]) {
        var upgradedTrait = thisTrait.copy();
        var upgradedTrait = TraitList[upgradedTrait.ID.replaceAll("Legendary", "Mythical").replaceAll("Exceptional", "Legendary")];
        if (!(thisNoble.InheretedTraits[upgradedTrait.ID] || thisNoble.InnateTraits[upgradedTrait.ID])) {
            var isMatchingUpgraded = false;
            if (theOtherNoble.InheretedTraits[upgradedTrait.ID]) {
                isMatchingUpgraded = true;
            }
            if (theOtherNoble.InnateTraits[upgradedTrait.ID]) {
                isMatchingUpgraded = true;
            }
            var scoUpgraded = getScoreFromTrait(upgradedTrait, isMatchingUpgraded);
            if (scoUpgraded > score) {
                upgrades[upgradedTrait.ID] = {
                    description: thisTrait.ID + " to " + upgradedTrait.ID + " (+" + (scoUpgraded - score) + "pts) " + (!isMatchingUpgraded && matching ? " (Uniques +1)" : ""),
                    from: thisTrait.ID,
                    to: upgradedTrait.ID,
                    score: (scoUpgraded - score),
                    addUniques: !isMatchingUpgraded && matching,
                    removeUniques: !matching && isMatchingUpgraded
                };
            }

            if (upgradedTrait.Tier < 4) {
                var upgradedTrait2 = upgradedTrait.copy();
                var upgradedTrait2 = TraitList[upgradedTrait2.ID.replaceAll("Legendary", "Mythical").replaceAll("Exceptional", "Legendary")];
                if (!(thisNoble.InheretedTraits[upgradedTrait2.ID] || thisNoble.InnateTraits[upgradedTrait2.ID])) {
                    var isMatchingUpgraded2 = false;
                    if (theOtherNoble.InheretedTraits[upgradedTrait2.ID]) {
                        isMatchingUpgraded2 = true;
                    }
                    if (theOtherNoble.InnateTraits[upgradedTrait2.ID]) {
                        isMatchingUpgraded2 = true;
                    }
                    var scoUpgraded2 = getScoreFromTrait(upgradedTrait2, isMatchingUpgraded2);
                    if (scoUpgraded2 > score) {
                        upgrades[upgradedTrait2.ID] = {
                            description: thisTrait.ID + " to " + upgradedTrait2.ID + " (+" + (scoUpgraded2 - score) + "pts) " + (!isMatchingUpgraded2 && matching ? " (Uniques +1)" : ""),
                            from: thisTrait.ID,
                            to: upgradedTrait2.ID,
                            score: (scoUpgraded2 - score),
                            addUniques: !isMatchingUpgraded2 && matching,
                            removeUniques: !matching && isMatchingUpgraded2
                        };
                    }
                }
            }
        }
    }
    return upgrades;
}

function createUpgradeSkillHtml(json) {
    var ul = document.createElement('div');
    ul.style.display = 'flex';
    ul.style.flexWrap = 'wrap';
    ul.style.gap = '2px';
    ul.style.alignItems = 'center';
    ul.style.padding = '0px';

    for (const [key, value] of Object.entries(json)) {
        var holder = document.createElement('div');
        holder.style.display = 'flex';
        holder.style.alignItems = 'center';
        holder.style.gap = '4px';
        holder.style.padding = '0px 4px';
        holder.style.borderRadius = '8px';
        holder.style.backgroundColor = '#1e1e1e';
        holder.style.border = '1px solid #444';

        if (value.duplicate === true) {
            var duplicate = document.createElement('div');
            duplicate.innerText = "[Duplicate]";
            duplicate.style.color = '#ff5555';
            duplicate.style.fontWeight = 'bold';
            duplicate.style.marginRight = '0px';
            holder.appendChild(duplicate);
        }

        // From trait
        var fromTrait = TraitList[value.from].copy();
        var fromHtml = fromTrait.TraitCardHTML;

        // Force image size + border thickness only
        var fromImages = fromHtml.querySelectorAll('img');
        fromImages.forEach(img => {
            img.style.width = '30px';
            img.style.height = '30px';
            img.style.borderWidth = '2px';
        });

        holder.appendChild(fromHtml);

        // "to" arrow
        var to = document.createElement('div');
        to.innerHTML = "&rarr;";
        to.style.color = '#77ffaa';
        to.style.fontSize = '2em';
        to.style.margin = '-4px -4px 0px -4px';
        holder.appendChild(to);

        // To trait
        var toTrait = TraitList[value.to].copy();
        var toHtml = toTrait.TraitCardHTML;

        // Force image size + border thickness only
        var toImages = toHtml.querySelectorAll('img');
        toImages.forEach(img => {
            img.style.width = '30px';
            img.style.height = '30px';
            img.style.borderWidth = '2px';
        });
        var toSpans = toHtml.querySelectorAll('span');
        toSpans.forEach(span => {
            span.style.display = 'none';
        });
        holder.appendChild(toHtml);

        // Score text
        var text = document.createElement('div');
        var scoreText = "+" + (Math.round(value.score * 1000) / 1000) + " score";
        if (value.effect) {
            text.innerText = " (" + scoreText + " · " + value.effect.text + ")";
            text.style.color = value.effect.worse ? '#ffb055' : '#77ffaa';
        } else if (value.addUniques) {
            text.innerText = " (" + scoreText + " & +1 uniques)";
            text.style.color = '#77ffaa';
        } else if (value.removeUniques) {
            text.innerText = " (" + scoreText + " & -1 uniques)";
            text.style.color = '#ff5555';
        } else {
            text.innerText = " (" + scoreText + ")";
            text.style.color = '#77ffaa';
        }

        text.style.marginLeft = '2px';
        text.style.fontWeight = '500';
        holder.appendChild(text);

        ul.appendChild(holder);
    }

    return ul;
}

// Elite trait swaps judged by NET score. A swap never
// adds a trait: it replaces one of thisNoble's INNATE
// traits. A swap is only worth suggesting when thisNoble's
// actual pair score — the same getScoreFromTrait sum the
// ranking itself totals for the noble — goes UP after the
// exchange: score after (innates minus the sacrificed one,
// plus the granted trait) minus score before. Matching the
// other noble's trait is not a criterion on its own; it
// only matters through the matching flag inside
// getScoreFromTrait. The sacrifice is the best case: the
// innate whose removal costs the least score, and the
// reason names it. A noble with no innate traits has
// nothing to swap out, so it gets no suggestions. The swap
// must also be usable on thisNoble's role.
function swapsThatHelp(thisNoble, theOtherNoble, getScoreFromTrait) {
    var helps = [];
    if (typeof SwapData === 'undefined' || !SwapData) return helps;
    var innates = [];
    for (var ik in thisNoble.InnateTraits) innates.push(thisNoble.InnateTraits[ik]);
    if (!innates.length) return helps;
    // Each trait's contribution to thisNoble's pair score,
    // computed once per trait id with the pair's own
    // scoring function (matching judged against the other
    // noble, exactly as the ranking loops above judge it).
    // Contributions are independent — a trait's matching
    // flag depends only on the other noble's fixed set —
    // so before/after sums built from them are the real
    // before/after scores.
    var contribCache = {};
    function contribution(trait) {
        if (!(trait.ID in contribCache)) {
            var matching = !!(theOtherNoble.InheretedTraits[trait.ID] || theOtherNoble.InnateTraits[trait.ID]);
            contribCache[trait.ID] = getScoreFromTrait(trait, matching);
        }
        return contribCache[trait.ID];
    }
    var sacrifice = null;
    var sacrificeLoss = null;
    innates.forEach(function (t) {
        var c = contribution(t);
        if (sacrificeLoss === null || c < sacrificeLoss) {
            sacrifice = t;
            sacrificeLoss = c;
        }
    });
    SwapData.forEach(function (sw) {
        if (sw.roles && sw.roles.indexOf(thisNoble.Role) < 0) return;
        var granted = TraitList[sw.appTraitId];
        if (!granted) return;
        // Already holding this trait line at the same or a
        // higher tier (in either list) — the swap would
        // grant nothing new.
        var heldSameOrBetter = false;
        [thisNoble.InheretedTraits, thisNoble.InnateTraits].forEach(function (map) {
            for (var k in map) {
                var t = map[k];
                if (t.Name === granted.Name && t.Tier >= granted.Tier) heldSameOrBetter = true;
            }
        });
        if (heldSameOrBetter) return;
        var net = contribution(granted) - sacrificeLoss;
        if (net > 0) {
            helps.push({
                swap: sw,
                delta: net,
                sacrifice: sacrifice,
                reason: "Gain " + granted.Name + " " + NumericalTierQuality[granted.Tier] + ", replace " + sacrifice.Name + " " + NumericalTierQuality[sacrifice.Tier]
            });
        }
    });
    helps.sort(function (a, b) { return b.delta - a.delta; });
    return helps;
}

function createSwapSkillHtml(helps) {
    var ul = document.createElement('div');
    ul.style.display = 'flex';
    ul.style.flexWrap = 'wrap';
    ul.style.gap = '2px';
    ul.style.alignItems = 'center';
    ul.style.padding = '0px';

    helps.forEach(function (h) {
        var holder = document.createElement('div');
        holder.style.display = 'flex';
        holder.style.alignItems = 'center';
        holder.style.gap = '4px';
        holder.style.padding = '0px 4px';
        holder.style.borderRadius = '8px';
        holder.style.backgroundColor = '#1e1e1e';
        holder.style.border = '1px solid #444';
        holder.setAttribute('data-swap-id', h.swap.id);

        var trait = TraitList[h.swap.appTraitId].copy();
        var traitHtml = trait.TraitCardHTML;
        traitHtml.querySelectorAll('img').forEach(img => {
            img.style.width = '30px';
            img.style.height = '30px';
            img.style.borderWidth = '2px';
        });
        traitHtml.querySelectorAll('span').forEach(span => {
            span.style.display = 'none';
        });
        holder.appendChild(traitHtml);

        var text = document.createElement('div');
        text.innerText = h.reason + " — net +" + (Math.round(h.delta * 1000) / 1000) + " score"
            + (h.effect ? " · " + h.effect.text : "");
        text.style.color = h.effect && h.effect.worse ? '#ffb055' : '#77ffaa';
        text.style.marginLeft = '2px';
        text.style.fontWeight = '500';
        holder.appendChild(text);

        ul.appendChild(holder);
    });

    return ul;
}

function pairChangeEffect(owner, other, removeTrait, addTrait, valueOf) {
    var before = nobleTraitList(owner);
    var otherList = nobleTraitList(other);
    var after = before.filter(function (t) { return t.ID !== removeTrait.ID; });
    if (!after.some(function (t) { return t.ID === addTrait.ID; })) after.push(addTrait);
    var s0 = pairCountStats(before, otherList);
    var s1 = pairCountStats(after, otherList);
    var d0 = topItScore(before, otherList, valueOf).dist;
    var d1 = topItScore(after, otherList, valueOf).dist;
    var t0 = itTailChances(d0), t1 = itTailChances(d1);
    var parts = [];
    function d(label, v) { if (v) parts.push(label + " " + (v > 0 ? "+" : "") + v); }
    d("Unique Traits", s1.unique - s0.unique);
    d("Matching", s1.matching - s0.matching);
    var targets = topItTargets(d1.length > d0.length ? d1 : d0);
    var itParts = [];
    targets.forEach(function (k) {
        var c = itOddsChangeText(t0[k] || 0, t1[k] || 0);
        if (c) itParts.push(k + "+ IT " + c);
    });
    var text = parts.join(", ");
    if (itParts.length) text += (text ? " · " : "") + itParts.join(", ");
    if (!text) text = "IT odds unchanged";
    var bestK = targets.length ? targets[0] : 0;
    return {
        text: text,
        unique: s1.unique - s0.unique,
        matching: s1.matching - s0.matching,
        worse: (s1.unique < s0.unique) || (bestK && (t1[bestK] || 0) < (t0[bestK] || 0))
    };
}

// Metrics other than the three scores only rank the top 10% of pairs by
// Breeding Score; Top IT Score and Classic Score rank every scored pair.
function rankMetricUsesTopTenth() {
    return nobleView.rankMetric != "Breeding Score" && nobleView.rankMetric != ResultsFilterOptions.TopIT
        && nobleView.rankMetric != ResultsFilterOptions.ClassicScore;
}

// The ranked-mode summary line (also shown atop the Multi-Simulator).
function nobleRankSummaryText() {
        var how;
    if ((nobleView.compareAll || SelectedSuitor) && nobleView.rankMetric == "Breeding Score") how = " [value-weighted Top IT: each extra category IT counts 10x, times the traits' value]";
    else if (nobleView.rankMetric == ResultsFilterOptions.TopIT) how = " ranked - experimental, weights the highest category-IT rolls (every scored pair considered)";
    else if (nobleView.rankMetric == ResultsFilterOptions.ClassicScore && breedingModelIsRecorded()) how = " [avg of max roll and avg roll, Recorded chances by rarity]";
    else if (nobleView.rankMetric == ResultsFilterOptions.ClassicScore) how = " [avg of max roll and avg min roll]";
    else if (SelectedSuitor && !nobleView.compareAll) how = " ranked";
    else if (nobleView.rankMetric != "Breeding Score") how = " ranked - (Only top 10% of scored pairs considered)";
    else how = " [avg of max roll and avg min roll]";
    var catLabel = nobleView.rankCategory;
    var catSource = NobleFilterEfficiencies[nobleView.rankCategory];
    if (catSource && catSource.Specialty) {
        catLabel += (nobleView.rankSub && nobleView.rankSub != "None")
            ? " \u2013 " + nobleView.rankSub
            : " \u2013 All specialties";
    }
    return 'Showing (best "' + catLabel + '" partner) ' + nobleView.rankMetric + how
        + (NoblesByRank.length > 49 ? " - showing 50 results of" : "") + " " + NoblesByRank.length + " matches";
}

function compareNobles(a, b) {
    // The suitor row itself stays pinned first, whatever the metric.
    if (a.message && !b.message) return -1;
    if (b.message && !a.message) return 1;
    switch (nobleView.rankMetric) {
        case "Breeding Score":
            return b.score - a.score;
        default:
            if (!a.breakdown || !a.breakdown[nobleView.rankMetric]
                || !b.breakdown || !b.breakdown[nobleView.rankMetric]) return b.score - a.score;
            return b.breakdown[nobleView.rankMetric].score - a.breakdown[nobleView.rankMetric].score;
    }
}
// When the Rank pool is "Mine + Alliance", the selected alliance's
// nobles also appear in the plain (unranked) list for browsing:
// view-only copies with the owner chip, appended after the local
// roster (same treatment as the breeder picker's alliance source).
// Pool off -> the list is the local roster only. Returns the number
// of pool nobles drawn.
function drawAlliancePoolIntoList(nobleHolder) {
    if (!nobleView.poolAlliance || !nobleView.poolAllianceId) return 0;
    if (typeof AlliancePoolCache === 'undefined') return 0;
    var pool = AlliancePoolCache[nobleView.poolAllianceId];
    if (!pool) {
        // Pool is on (e.g. the restored saved setting) but this session has
        // not built it — kick off the cold-start load; it re-draws on arrival.
        if (typeof ensurePoolForNobleList === 'function') ensurePoolForNobleList();
        return 0;
    }
    var shown = 0;
    pool.list.forEach(function (n) {
        if (!nobleSearchMatches(n.Name)) return;
        if (nobleView.gender != "all" && n.Gender && n.Gender != nobleView.gender) return;
        var holder = document.createElement('div');
        holder.className = 'alliancePoolListEntry';
        holder.setAttribute('data-poolkey', n.__poolKey);
        n.DrawNoble(holder, true);
        if (typeof allianceOwnerChip === 'function') {
            var chip = allianceOwnerChip(n);
            if (chip) holder.appendChild(chip);
        }
        nobleHolder.appendChild(holder);
        shown++;
    });
    return shown;
}

// "<Name> Upgrades" / "<Name> Swaps" breakdown rows start COLLAPSED
// behind a tappable header (alliance tile pattern); the rows only show
// once expanded. Shared by Compare All pair cards and Rank mates
// candidate cards.
function breakdownExpanderLi(key, thisBreakdown) {
    var li = document.createElement('li');
    const upgradeHeader = document.createElement('div');
    upgradeHeader.classList = "upgradeExpanderHeader";
    const upgradeTitle = document.createElement('span');
    upgradeTitle.innerText = key;
    const upgradeChevron = document.createElement('span');
    upgradeChevron.classList = "upgradeExpanderChevron";
    upgradeChevron.innerText = "▸";
    upgradeHeader.appendChild(upgradeTitle);
    upgradeHeader.appendChild(upgradeChevron);
    const upgradeBody = document.createElement('div');
    upgradeBody.classList = "upgradeExpanderBody";
    upgradeBody.style.display = 'none';
    upgradeBody.appendChild(thisBreakdown.html);
    upgradeHeader.onclick = () => {
        var collapsed = upgradeBody.style.display === 'none';
        upgradeBody.style.display = collapsed ? '' : 'none';
        upgradeChevron.innerText = collapsed ? '▾' : '▸';
    };
    li.appendChild(upgradeHeader);
    li.appendChild(upgradeBody);
    return li;
}
function isBreakdownExpander(key, thisBreakdown) {
    return !!(thisBreakdown.html && (key.endsWith(" Upgrades") || key.endsWith(" Swaps")));
}

function drawNobles() {
    rankNobles();
    syncSuitorBanner();
    updateNobleBarStates();
    syncNobleSearchChrome();
    var ranked = nobleView.rankCategory != null;
    if (ranked && (nobleView.compareAll || SelectedSuitor)) ensureSwapData();
    var nobleHolder = document.getElementById('NobleHolder');
    nobleHolder.innerHTML = '';
    if (ranked) {
        var row = document.createElement('div');
        row.classList = "row gx-1 my-0 py-0"
        row.style.color = "greenyellow";
        row.style.justifyContent = "center";
        row.style.fontSize = "small";
        row.innerText = nobleRankSummaryText();
        nobleHolder.append(row);
    }
    var count = 0;

    if (ranked) {
        for (var i = 0; i < NoblesByRank.length; i++) { // Only show top 50
            if (NoblesByRank[i] == undefined) continue;
            if (count >= 50) continue;
            if (NoblesByRank[i].name2) { //SECOND NAME EXISTS ON SET
                if (!nobleSearchMatches(NoblesByRank[i].name) && !nobleSearchMatches(NoblesByRank[i].name2)) continue;
                if (rankMetricUsesTopTenth()) {
                    if (NoblesByRank.length > 10 && NoblesByRank[i].rank > (NoblesByRank.length / 10)) {
                        continue;
                    }
                }
                var row = document.createElement('div');
                row.classList = "row gx-1 noblePairRow"
                var col1 = document.createElement('div');
                var col2 = document.createElement('div');
                var col3 = document.createElement('div');
                col1.classList = "col-6";
                col2.classList = "col-6";
                col3.classList = "col-12";
                row.appendChild(col1);
                row.appendChild(col2);
                row.appendChild(col3);
                var ul = document.createElement('ul');
                ul.classList = "breakdownList text-center ps-0";
                ul.style.color = "white";

                for (var key in NoblesByRank[i].breakdown) {
                    var thisBreakdown = NoblesByRank[i].breakdown[key];
                    if (thisBreakdown.hidden) continue;
                    var li = document.createElement('li');
                    if (isBreakdownExpander(key, thisBreakdown)) {
                        ul.appendChild(breakdownExpanderLi(key, thisBreakdown));
                    } else if (thisBreakdown.html) {
                        li.innerHTML = "<span style='font-size:10'>" + key + "</span>";
                        li.appendChild(thisBreakdown.html);
                        ul.appendChild(li);
                    } else {
                        li.innerHTML = key + ": " + thisBreakdown.score;

                        if (thisBreakdown.score != "") {
                            ul.appendChild(li);
                        }
                    }
                }
                var thisBreakdown = NoblesByRank[i].score;
                var li = document.createElement('li');
                li.innerHTML = "Breeding Score" + ": " + thisBreakdown;
                ul.prepend(li);
                var li = document.createElement('li');
                li.innerHTML = "#" + NoblesByRank[i].rank;
                ul.prepend(li);

                col3.appendChild(ul);
                nobleByKey(NoblesByRank[i].name).DrawRankedNoble(col1, { score: NoblesByRank[i].nameScore }, true);
                nobleByKey(NoblesByRank[i].name2).DrawRankedNoble(col2, { score: NoblesByRank[i].name2Score }, true);
                nobleHolder.appendChild(row);
                count++;
                continue;
            }
            if (NoblesByRank[i].src) {
                NoblesByRank[i].src.DrawRankedNoble(nobleHolder, NoblesByRank[i], true);
            } else {
                nobleByKey(NoblesByRank[i].name).DrawRankedNoble(nobleHolder, NoblesByRank[i], true);
            }
            count++;
        }
        if (count == 0 && Object.keys(Nobles).length > 0) {
            nobleHolder.innerHTML += '<div class="row my-5"><h1 class="text-center my-5">No nobles match.</h1></div>';
        }
    } else {
        var keys = sortNobleKeys(Object.keys(Nobles).filter(nobleListVisible));
        for (var i = 0; i < keys.length; i++) {
            Nobles[keys[i]].DrawNoble(nobleHolder);
        }
        var poolShown = drawAlliancePoolIntoList(nobleHolder);
        if (keys.length == 0 && poolShown == 0 && Object.keys(Nobles).length > 0) {
            nobleHolder.innerHTML = '<div class="row my-5"><h1 class="text-center my-5">No nobles match.</h1></div>';
        }
    }
    if (Object.keys(Nobles).length == 0 && !poolShown) {
        nobleHolder.innerHTML = '<div class="row my-5" style="height: 50%;"><h1 class="text-center my-5">No Nobles Saved Yet!</h1></div>';
    }
    // Every list render ends with the compact class in sync with the
    // setting. Startup draws via initializeNoblesScreen (no
    // refreshNobles), so without this the Compact view silently
    // stayed off after an app restart until the switch was toggled.
    applyNoblesCompact();
}

class Noble {
    Name = "John";
    UUID = null;
    Tier = TierQuality.Normal;
    Level = 1;
    Role = Roles.Captain; //nullable
    TalentRank = 1;
    TalentsUpraded = {};
    // Highest rank each talent has been bought at in the planner, keyed
    // by talent name (names are unique within a role's classes). Unlike
    // TalentsUpraded — the current rank's working selection, which the
    // Promote button clears for the next rank's purchases — this record
    // is never cleared by a promote, so Talent Stats can total every
    // talent in effect across all bands. Only the Reset buttons clear it
    // (they reset the whole plan). v1.213.
    TalentRanks = {};
    // Gear lives in Equipped (set by screenshot imports and the Details >
    // Gear tab, scripties/nobleGear.js); there is no separate planned
    // Gear any more (2026-12-20). Reset buttons leave it alone.
    InheretedTraits = [];
    InnateTraits = [];
    NobleHTML = null;
    Selected = false;
    Gender = null;
    OnlineTags = {
        "Online": false,
        "Trade": false,
        "Free": false,
        "Showoff": true,
        "Imported": false,
        "Alliance": false
    };
    constructor(name, tier = TierQuality.Normal, inhertedTraits, innateTraits, role, level = 1, copy = false, uuid = null, tags = {}, armyComposition = null, gender = null) {
        // A caller still on the pre-v1.211 layout (a stat summary
        // before the role: a stale cached script next to this file)
        // shifts every argument one slot, and the noble was saved with
        // Level = its role, Gender = its army, UUID = false. Recognise
        // that layout (a role name arriving as the level) and read the
        // arguments where that caller put them.
        var roleNames = (typeof Roles !== 'undefined') ? Object.values(Roles) : [];
        if (typeof level === 'string' && roleNames.indexOf(level) !== -1 && roleNames.indexOf(role) === -1) {
            var a = arguments;
            role = a[5];
            level = a[6] === undefined ? 1 : a[6];
            copy = a[7] === undefined ? false : a[7];
            uuid = a[8] === undefined ? null : a[8];
            tags = a[9] === undefined ? {} : a[9];
            armyComposition = a[10] === undefined ? null : a[10];
            gender = a[11] === undefined ? null : a[11];
        }
        this.Name = name;
        this.Tier = tier ?? TierQuality.Normal;
        this.InheretedTraits = inhertedTraits ?? [];
        this.InnateTraits = innateTraits ?? [];
        this.Selected = false;
        this.Role = role;
        this.Level = level ?? 0;
        // Nobles keep no army data (Parrot6, 2026-12-10): army templates
        // reference their commander noble, never the other way round. The
        // armyComposition argument stays only so positional callers line
        // up; stored legacy compositions are moved into army templates by
        // stashLegacyNobleArmy / migrateLegacyNobleArmies.
        this.Gender = gender;
        // Stats are DERIVED (Matthew, 2026-12-03): the summary is
        // computed here, at initialization, from the noble's own
        // traits — it is never recorded with the noble. The value is
        // held in a NON-ENUMERABLE property, so it stays readable as
        // noble.StatSummaryHTML (sheet render, Discord share) but
        // never enters the serialized record: localStorage saves,
        // cloud noble_json uploads and marketplace uploads all carry
        // only the noble's source fields. Older saves that still hold
        // a stored StatSummaryHTML have it ignored on load (no caller
        // passes one in any more) and it drops out of the record on
        // the next save. (Before this, the summary was a stored field:
        // builder nobles stored the builder preview's HTML and
        // summary-less nobles — the screenshot path passed null —
        // self-healed through this same computation on load.)
        Object.defineProperty(this, 'StatSummaryHTML', {
            value: updateStatsPanel(this),
            writable: true,
            enumerable: false,
            configurable: true
        });
        if (tags != null && Object.keys(tags).length > 0) {
            for (key in tags) {
                this.OnlineTags[key] = tags[key];
            }
        }

        if (!copy) {
            this.nobleHtmlBuilder();
        } else {
            this.connectToHTML();
        }

        // `||`, not `??`: a false/empty uuid is no identity.
        this.UUID = uuid || (Date.now().toString(36) + Math.random().toString(36).slice(2));
    }
    copy() {
        return new Noble(this.Name, this.Tier, this.InheretedTraits, this.InnateTraits, this.Role, this.Level, true, this.UUID, this.OnlineTags, null, this.Gender)
    }
    connectToHTML() {
        for (key in this.InheretedTraits) {
            this.InheretedTraits[key].TraitCardHTML = TraitList[key].TraitCardHTML;
        }
        for (key in this.InnateTraits) {
            this.InnateTraits[key].TraitCardHTML = TraitList[key].TraitCardHTML;
        }
        this.nobleHtmlBuilder();
    }
    toggleNobleTag(tag) {
        this.OnlineTags["Showoff"] = false;
        this.OnlineTags["Trade"] = false;
        this.OnlineTags["Free"] = false;
        this.OnlineTags[tag] = true;
        refreshNobles();
    }
    nobleHtmlBuilder(copy = false) {
        var row = document.createElement('div');
        row.classList = "row nobleRow " + this.Tier + "NobleTitle";
        row.id = this.Name + "NobleRow"; //Used to find block to share to discord
        //left col
        var mainCard = document.createElement('div');
        mainCard.classList = "col-sm-12 col-lg-9 g-0";
        if (copy) mainCard.classList = "col-12 g-0";
        //right col
        var rightCard = document.createElement('div');
        rightCard.classList = "col-sm-12 col-lg ms-lg-4 mt-lg-1 g-0";
        rightCard.style.position = "relative";
        rightCard.style.overflowY = "auto";

        var statsRow = document.createElement('div');
        statsRow.classList = "row g-0 nobleStatsRow";
        statsRow.style.maxHeight = "200px";
        // The stats box scrolls itself now that it lives inside the
        // bottom expander (v1.189) instead of the side column.
        statsRow.style.overflowY = "auto";



        //TITLE ROW
        var titleRowHolder = document.createElement('div');
        titleRowHolder.classList = "row";
        var titleRow = document.createElement('div');
        titleRow.innerText = this.Name;
        titleRow.classList = "nobleRowTitle col-auto pe-0";
        titleRowHolder.appendChild(titleRow);

        var desc = document.createElement('div');
        desc.innerText = "Level " + this.Level + " - " + this.Role;
        desc.classList = "nobleRowRoleLevel col-auto";
        titleRowHolder.appendChild(desc);

        var spacer = document.createElement('div');
        spacer.classList = "col";
        titleRowHolder.appendChild(spacer);

        var tier = document.createElement('div');
        tier.innerText = this.Tier;
        tier.classList = "nobleRowTier col-auto";
        titleRowHolder.appendChild(tier);
        mainCard.appendChild(titleRowHolder);

        //CATAGORY ROW
        var catagoryRow = document.createElement('div');
        catagoryRow.classList = "row nobleRowCatagory";
        var catagoryInhereted = document.createElement('div');
        catagoryInhereted.innerText = "♕Inherited";
        catagoryInhereted.classList = "col-6 text-left";
        var catagoryInnate = document.createElement('div');
        catagoryInnate.innerText = "Innate";
        catagoryInnate.classList = "col-6 text-left";
        catagoryRow.append(catagoryInhereted);
        catagoryRow.append(catagoryInnate);
        mainCard.appendChild(catagoryRow);

        //TRAIT ROW
        var traitRow = document.createElement('div');
        traitRow.classList = "row g-0"
        var traitCatagoryInhereted = document.createElement('div');
        traitCatagoryInhereted.classList = "col-6 text-left";
        var traitCatagoryInheretedHolder = document.createElement('div');
        traitCatagoryInheretedHolder.classList = "row text-left g-0";
        traitCatagoryInhereted.appendChild(traitCatagoryInheretedHolder);

        var traitCatagoryInnate = document.createElement('div');
        traitCatagoryInnate.classList = "col-6 text-left";
        var traitCatagoryInnateHolder = document.createElement('div');
        traitCatagoryInnateHolder.classList = "row text-left g-0";
        traitCatagoryInnate.appendChild(traitCatagoryInnateHolder);

        for (key in this.InheretedTraits) {
            traitCatagoryInheretedHolder.appendChild(this.InheretedTraits[key].copy().TraitCardHTML);
        }
        for (key in this.InnateTraits) {
            traitCatagoryInnateHolder.appendChild(this.InnateTraits[key].copy().TraitCardHTML);
        }
        traitRow.appendChild(traitCatagoryInhereted);
        traitRow.appendChild(traitCatagoryInnate);
        mainCard.appendChild(traitRow);

        //BUTTON ROW
        var buttonRow = document.createElement('div');
        buttonRow.classList = "row g-0 mt-1 mb-1 nobleButtonRow"
        // (The stats row no longer lives in the right card — it moved
        // into the collapsed Stats expander at the bottom of the sheet,
        // built below; the right card stays for layout.)
        row.appendChild(mainCard);
        row.appendChild(rightCard);

        //RIGHT CARD COL
        //stats panel (strip the builder's copy hint out of summaries saved while it leaked in)
        statsRow.innerHTML = (this.StatSummaryHTML || '').replace(/<div class="statsCopyHint"[^>]*>[\s\S]*?<\/div>/, '');

        //HR
        var hr = document.createElement('div');
        hr.classList = "row g-0 mb-2 nobleDividerRow " + this.Tier + "Divider";;
        hr.style.height = "3px";

        var buttonHolder2 = createButtonHolder("Breeding", SelectedXY == this || SelectedXX == this);
        buttonHolder2.holder.classList.add('ms-1')
        var BestPartner = document.createElement('button');
        BestPartner.innerText = "Best";
        BestPartner.onclick = () => { showCreateBestPartner(this); };
        BestPartner.classList = "col-auto ms-1 mt-1 px-1 selectBtn";

        var Gender = document.createElement('button');
        Gender.classList = "col-auto ms-1 mt-1 px-1 selectBtn";
        if (this.Gender) {
            Gender.innerText = this.Gender;
            if (this.Gender == "Male") {
                Gender.classList += " MaleGender"
            } else {
                Gender.classList += " FemaleGender"
            }
        } else {
            Gender.innerText = "Gender";
        }
        Gender.onclick = () => { selectGender(this); };

        var Suitor = document.createElement('button');
        Suitor.innerText = "Rank Mates";
        Suitor.onclick = () => { SetSelectedSuitor(this); };
        Suitor.classList = "col-auto ms-1 mt-1 px-1 selectBtn";

        buttonHolder2.buttonHolderRow.appendChild(Gender);
        buttonHolder2.buttonHolderRow.appendChild(BestPartner);
        buttonHolder2.buttonHolderRow.appendChild(Suitor);
        buttonRow.appendChild(buttonHolder2.holder);


        //Details (v1.362, was "Level Up"): Level Up / Gear / Rolls each
        //open the noble's Details window on that tab. Rolls is this
        //noble's own trait roll pool (the FREE / Gold pools for its
        //role x quality); hidden when the role or quality is unknown —
        //never show a wrong pool.
        var buttonHolderLevel = createButtonHolder("Details", false);
        buttonHolderLevel.holder.classList.add('ms-1')
        var detailTabs = [['levelup', 'Level Up'], ['gear', 'Gear']];
        if (this.Role && typeof multiSimPoolQualityIndex !== 'undefined' && multiSimPoolQualityIndex[this.Tier] !== undefined) {
            detailTabs.push(['rolls', 'Rolls']);
        }
        detailTabs.forEach(([tab, label], i) => {
            var btn = document.createElement('button');
            btn.innerText = label;
            btn.setAttribute('data-noble-details', tab);
            btn.onclick = () => { this.levelUpNoble(null, tab); };
            btn.classList = "col-auto mt-1 px-1 selectBtn" + (i ? " ms-1" : "");
            buttonHolderLevel.buttonHolderRow.appendChild(btn);
        });
        buttonRow.appendChild(buttonHolderLevel.holder);

        //*share buttons
        var buttonHolder3 = createButtonHolder("Share", false);
        buttonHolder3.holder.classList.add('ms-1', 'nobleShareHolder')
        // A real button (not an img): the compact list's tap handler
        // lets clicks on buttons through, so Share opens the pop-up
        // instead of collapsing the noble. Same share icon as Armies.
        var Share = makeNobleShareButton(this);
        Share.classList.add("col-auto", "mt-1")
        buttonHolder3.buttonHolderRow.appendChild(Share);
        buttonRow.appendChild(buttonHolder3.holder);

        //button row spacer
        var spacer = document.createElement('div');
        spacer.classList = "col col-lg-1";
        buttonRow.appendChild(spacer);

        //edit button
        var buttonHolder3 = createButtonHolder(this.Name);
        buttonHolder3.holder.classList.add('mb-0')
        var edit = document.createElement('button');
        edit.innerText = "Edit";
        edit.onclick = () => { editNoble(this); };
        edit.classList = "col-auto mt-1 editBtn"
        buttonHolder3.buttonHolderRow.appendChild(edit);

        //delete button
        var btn = document.createElement('button');
        btn.innerText = "Delete";
        btn.onclick = () => {
            deleteNoble(this);
        };
        btn.classList = "col-auto mt-1 ms-1 deleteBtn"
        buttonHolder3.buttonHolderRow.appendChild(btn);
        buttonRow.appendChild(buttonHolder3.holder);
        



        mainCard.appendChild(buttonRow);
        mainCard.appendChild(hr);

        //Stats expander (v1.189, one foldable since 2026-12-16): the
        //collapsed-by-default Stats foldable at the bottom of the sheet,
        //the same one the Details window shows — every trait, talent,
        //level and gear stat summed into icon / stat / bonus rows, with a
        //Breakdown foldable holding the Trait / Talent / Level / Gear
        //Stats foldables (Parrot6). Its header is a real <button>, which
        //the compact list's deselect branch needs. Copies hide it.
        var statsFold = buildNobleCombinedStatsExpander(this, "nobleStatsExpander");
        var statsExpander = statsFold.expander;
        row.appendChild(statsExpander);

        if (!copy) {
            row.onmousemove = () => { };
            row.onmousedown = () => { };
        } else {
            buttonRow.innerHTML = "";
            statsRow.innerHTML = "";
            statsExpander.style.display = "none";
            //return noble copy and do not overwrite nobles
            return row;
        }

        if (!copy && noblesCompactEnabled() && compactSelectedNobleName === this.Name) {
            row.classList.add('selected');
        }

        this.NobleHTML = row;
    }

    DrawNoble(container, copy = false) {
        if (copy) {
            container.appendChild(this.nobleHtmlBuilder(true));
            return;
        }
        container.appendChild(this.NobleHTML);
    }
    DrawRankedNoble(container, rankedNoble) {
        var rightSide = document.createElement('div');
        rightSide.classList = "col-12 nobleScoreBlock mb-2 py-0";
        var ul = document.createElement('ul');
        ul.classList = "breakdownList justify-items-center";
        if (rankedNoble) {
            var stringSofar = "";
            if (rankedNoble.message) {
                stringSofar = rankedNoble.message + "<br>";
            } else {
                stringSofar = (rankedNoble.rank ? "#" + rankedNoble.rank + "<br>" : "")
                    + (rankedNoble.scoreLabel || "Score") + ": " + rankedNoble.score + "<br>";
                for (var item in rankedNoble.breakdown) {
                    if (rankedNoble.breakdown[item].hidden) continue;
                    if (isBreakdownExpander(item, rankedNoble.breakdown[item])) {
                        ul.appendChild(breakdownExpanderLi(item, rankedNoble.breakdown[item]));
                    } else {
                        // DOM li, not ul.innerHTML += : re-parsing the
                        // ul would destroy an expander's click handler.
                        var breakdownLi = document.createElement('li');
                        breakdownLi.innerHTML = item + ": " + rankedNoble.breakdown[item].score
                            + (rankedNoble.breakdown[item].ratio != null
                                ? "<b class='ratio'>(" + rankedNoble.breakdown[item].ratio + ":1)</b>" : "");
                        ul.appendChild(breakdownLi);
                    }
                }
            }
            rightSide.innerHTML = stringSofar;
        }


        var li = document.createElement('li');
        var Share = makeNobleShareButton(this);
        if (!rankedNoble) {
            li.appendChild(Share);
            ul.appendChild(li);
        }

        if (this == SelectedSuitor) {
            var li = document.createElement('li');
            li.innerText = "Share Compare Link: "
            li.style.cursor = "pointer"
            var Share = document.createElement('img');
            Share.src = "assets/Icons/marketplace.png";
            Share.style.background = "white";
            Share.style.borderRadius = "5px";
            Share.style.width = "30px";
            Share.style.height = "30px";
            if (this.OnlineTags.Online || this.OnlineTags.Imported) {
                Share.onclick = () => { copyTextToClipboard("https://parrot6.com/km/#nobles/" + this.UUID) };
            } else {
                li.innerText = "Upload + Share Compare Link: "
                Share.onclick = () => {
                    if (uploadNoble(this, copyTextToClipboard("https://parrot6.com/km/#nobles/" + this.UUID))) {
                        copyTextToClipboard("https://parrot6.com/km/#nobles/" + this.UUID)
                    };
                };
            }
            li.appendChild(Share);
            ul.appendChild(li);
        }
        if (rankedNoble?.name) {
            rightSide.appendChild(ul);
        }

        var original = this.nobleHtmlBuilder(true);
        if (this.AllianceOwner) {
            // Alliance pool entry: owner attribution chip ("from You" for
            // the viewer's own nobles that only exist via the pool).
            var ownerChip = document.createElement('div');
            ownerChip.classList = "allianceOwnerChip";
            ownerChip.innerText = this.AllianceOwnerIsSelf ? "from You" : "from " + this.AllianceOwner;
            original.appendChild(ownerChip);
        }
        original.appendChild(rightSide);
        container.appendChild(original);
    }
    SetSelected(isSelected) {
        this.Selected = isSelected;
    }

    GetStatTotal(EffectType) {
        var totalSoFar = 0;
        var want = canonicalStatName(EffectType);
        for (var key in this.InheretedTraits) {
            this.InheretedTraits[key].TraitAbilityList.forEach(TraitAbility => {
                if (canonicalStatName(TraitAbility.EffectType) == want) {
                    totalSoFar += parseInt(TraitAbility.EffectMultiplier);
                }
            })
        };
        for (var key in this.InnateTraits) {
            this.InnateTraits[key].TraitAbilityList.forEach(TraitAbility => {
                if (canonicalStatName(TraitAbility.EffectType) == want) {
                    totalSoFar += parseInt(TraitAbility.EffectMultiplier);
                }
            })
        };
        return totalSoFar;
    }
    GetTraitIdArray() {
        var array = new Array();
        for (var key in this.InheretedTraits) {
            array.push(key);
        }
        for (var key in this.InnateTraits) {
            array.push(key);
        }
        return array;
    }
    // onClose: called after the popup closes and the roster is saved.
    // Without it the Nobles screen is refreshed (the Army page passes its
    // own re-render so it can level a commander in place).
    // The Details window (v1.362, was "Level Up"): tabs Level Up / Gear /
    // Rolls. startTab picks the open tab ('levelup' | 'gear' | 'rolls');
    // without it the last tab used this session opens. army is the army
    // card it was opened from (Army tab), for the stats panel's champion
    // and banner buffs; without it the panel looks the commander up.
    levelUpNoble(onClose, startTab, army) {
        // Close any gear picker / stats panel left open over a previous window.
        var strayPicker = document.getElementById('nobleGearPicker');
        if (strayPicker) strayPicker.remove();
        var strayStats = document.getElementById('nobleDetailsStats');
        if (strayStats) strayStats.remove();
        // Create modal overlay
        let modal = document.createElement('div');
        modal.className = 'modal fade show';
        modal.style.display = 'block';
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100vw';
        modal.style.height = '100vh';
        modal.style.background = 'rgba(0,0,0,0.5)';
        modal.style.zIndex = '9999';
        const closeModal = () => {
            if (modal.parentNode) modal.parentNode.removeChild(modal);
            var openPicker = document.getElementById('nobleGearPicker');
            if (openPicker) openPicker.remove();
            var openStats = document.getElementById('nobleDetailsStats');
            if (openStats) openStats.remove();
            saveState();
            if (typeof onClose === 'function') onClose();
            else refreshNobles();
        };
        // Save state when modal closes by clicking overlay
        modal.onclick = (e) => {
            if (e.target === modal) closeModal();
        };

        // Modal content
        let modalContent = document.createElement('div');
        modalContent.className = 'modal-content';
        modalContent.style.background = '#222';
        modalContent.style.margin = '5vh auto';
        // Narrow phones: less padding so the five Reset/Max buttons fit.
        modalContent.style.padding = 'clamp(10px, 4vw, 24px)';
        modalContent.style.borderRadius = '16px';
        modalContent.style.maxWidth = '600px';
        modalContent.style.boxShadow = '0 4px 32px #0008';
        modalContent.style.display = 'flex';
        modalContent.style.flexDirection = 'column';
        modalContent.style.alignItems = 'stretch';

        // Close button
        let closeBtn = document.createElement('i');
        closeBtn.innerText = 'close';
        closeBtn.className = "closeIcon material-icons";
        closeBtn.style.cursor = 'pointer';
        closeBtn.style.position = 'absolute';
        closeBtn.style.top = '12px';
        closeBtn.style.right = '16px';
        closeBtn.style.fontSize = '2em';
        closeBtn.style.color = '#fff';
        closeBtn.onclick = closeModal;
        modalContent.appendChild(closeBtn);

        // Noble HTML at the bottom
        let nobleHtmlHolder = document.createElement('div');
        nobleHtmlHolder.style.marginTop = '16px';
        nobleHtmlHolder.style.background = '#181818';
        nobleHtmlHolder.style.borderRadius = '8px';
        nobleHtmlHolder.style.padding = '0px';
        nobleHtmlHolder.style.boxShadow = '0 2px 8px #0004';
        nobleHtmlHolder.appendChild(this.nobleHtmlBuilder(true));
        modalContent.appendChild(nobleHtmlHolder);

        // Bottom section
        let wholeTalentSection = document.createElement('div');
        wholeTalentSection.style.borderRadius = "8px 8px 0px 0px";
        wholeTalentSection.style.background = "linear-gradient(to right, rgb(46,100,174) 0%, rgb(24,57,128) 80%)";
        wholeTalentSection.style.padding = "0px 10px";

        // Tabs (Parrot6, 2026-12-12): the bottom half is tabbed —
        // Level Up (rank + talent planner), Gear (helmet / weapon /
        // armor, scripties/nobleGear.js) and Rolls (the noble's trait
        // roll pool, v1.362). The level row stays under every tab. The
        // open tab is remembered for the session.
        let tabBar = document.createElement('div');
        tabBar.className = 'nobleLevelTabs';
        let talentsTab = document.createElement('div');
        let gearTab = document.createElement('div');
        gearTab.className = 'nobleLevelGearTab';
        let rollsTab = document.createElement('div');
        rollsTab.className = 'nobleLevelRollsTab';
        let rollsBuilt = false;
        const tabButtons = {};
        // Shown only on the Level Up tab: the total cost and the
        // Reset / Max buttons (Parrot6, 2026-12-12).
        const levelUpOnly = [];
        const showTab = (key) => {
            if (key === 'talents') key = 'levelup';
            if (!tabButtons[key]) key = 'levelup';
            levelUpNobleTab = key;
            talentsTab.style.display = key === 'levelup' ? '' : 'none';
            gearTab.style.display = key === 'gear' ? '' : 'none';
            rollsTab.style.display = key === 'rolls' ? '' : 'none';
            levelUpOnly.forEach(el => el.classList.toggle('nobleLevelUpOnlyHidden', key !== 'levelup'));
            if (key === 'rolls' && !rollsBuilt) {
                rollsBuilt = true;
                buildNobleRollPoolInto(rollsTab, this);
            }
            Object.keys(tabButtons).forEach(k => tabButtons[k].classList.toggle('active', k === key));
        };
        [['levelup', 'Level Up'], ['gear', 'Gear'], ['rolls', 'Rolls']].forEach(([key, label]) => {
            let b = document.createElement('button');
            b.type = 'button';
            b.className = 'nobleLevelTab';
            b.setAttribute('data-noble-tab', key);
            b.innerText = label;
            b.onclick = () => showTab(key);
            tabButtons[key] = b;
            tabBar.appendChild(b);
        });
        wholeTalentSection.appendChild(tabBar);
        wholeTalentSection.appendChild(talentsTab);
        wholeTalentSection.appendChild(gearTab);
        wholeTalentSection.appendChild(rollsTab);
        let gearPanel = typeof buildNobleGearPanel === 'function'
            ? buildNobleGearPanel(this, () => { updateModal(); saveState(); })
            : document.createElement('div');
        gearTab.appendChild(gearPanel);

        // Rank row
        let rankRow = document.createElement('div');
        rankRow.style.display = 'flex';
        rankRow.style.justifyContent = 'space-between';
        let rankLabel = document.createElement('label');
        rankLabel.style.background = 'linear-gradient(to bottom, rgb(245,244,224) 20%, rgb(228,222,174) 100%)';
        rankLabel.style.color = '#111';
        rankLabel.style.padding = '4px 12px';
        rankLabel.style.borderRadius = '0px 6px 6px 0px';
        rankLabel.style.fontWeight = 'bold';
        rankLabel.style.boxShadow = '0 1px 4px #0002';
        rankLabel.style.marginRight = '8px';

        let promoteButton = document.createElement('button');
        promoteButton.innerText = 'Promote';
        promoteButton.style.padding = '6px 12px';

        promoteButton.onclick = () => {
            const currentRank = this.TalentRank;
            const thisNobleTalentTier = TalentTiers[this.Role];
            var currentClass;
            if (this.Level <= 40) {
                currentClass = Object.keys(thisNobleTalentTier)[0];
            } else if (this.Level <= 80) {
                currentClass = Object.keys(thisNobleTalentTier)[1];
            } else {
                currentClass = Object.keys(thisNobleTalentTier)[2];
            }
            if (this.TalentRank < 4) {
                this.TalentRank++;
                this.TalentsUpraded = {};
                addPromoteCostToTotal(currentRank, currentClass);
                updateModal();
            } else {
                if (this.TalentRank == 4 && this.Level < 40) {
                    alert("Level to 40 first!");
                } else if (this.TalentRank == 4 && this.Level > 40 && this.Level < 80) {
                    alert("Level to 80 first!");
                } else if (this.TalentRank == 4 && this.Level > 80) {
                    alert("Max rank reached!");
                }

                if (this.TalentRank == 4 && this.Level == 40) {
                    this.TalentRank = 1;
                    this.TalentsUpraded = {};
                    this.Level = 41;
                    addPromoteCostToTotal(currentRank, currentClass);
                    updateModal();
                }

                if (this.TalentRank == 4 && this.Level == 80) {
                    this.TalentRank = 1;
                    this.TalentsUpraded = {};
                    this.Level = 81;
                    addPromoteCostToTotal(currentRank, currentClass);
                    updateModal();
                }
            }
        };

        // Tooltip logic for promoteButton (reuse icon tooltip logic, but with CaptainPromoteCosts)
        let promoteTooltip;
        promoteButton.onmouseenter = (e) => {
            const thisNobleTalentTier = TalentTiers[this.Role];
            var currentClass;
            if (this.Level <= 40) {
                currentClass = Object.keys(thisNobleTalentTier)[0];
            } else if (this.Level <= 80) {
                currentClass = Object.keys(thisNobleTalentTier)[1];
            } else {
                currentClass = Object.keys(thisNobleTalentTier)[2];
            }
            // Remove any existing tooltip
            if (promoteTooltip && promoteTooltip.parentNode) promoteTooltip.parentNode.removeChild(promoteTooltip);
            promoteTooltip = document.createElement('div');
            promoteTooltip.style.position = 'fixed';
            promoteTooltip.style.zIndex = '10000';
            promoteTooltip.style.background = 'rgba(30,40,60,0.98)';
            promoteTooltip.style.color = '#fff';
            promoteTooltip.style.padding = '10px 16px';
            promoteTooltip.style.borderRadius = '8px';
            promoteTooltip.style.boxShadow = '0 2px 12px #0008';
            promoteTooltip.style.fontSize = '1em';
            promoteTooltip.style.pointerEvents = 'none';
            promoteTooltip.style.maxWidth = '320px';

            // Get promote cost
            let cost = TalentPromoteCosts[currentClass] && TalentPromoteCosts[currentClass][this.TalentRank] ? TalentPromoteCosts[currentClass][this.TalentRank] : null;
            let costHtml = '';
            if (cost && typeof cost === 'object') {
                costHtml = '<ul style="margin:0 0 0 1em;padding:0;">';
                for (let costKey in cost) {
                    let iconHtml = '';
                    try {
                        let iconOrString = costKey === "Merit" ? GetStringOrResource(MeritType[currentClass]) : GetStringOrResource(costKey);
                        if (typeof iconOrString === 'string' && iconOrString.startsWith('<img')) {
                            iconHtml = iconOrString;
                        } else {
                            iconHtml = `<span style='margin-right:4px;'>${iconOrString}</span>`;
                        }
                    } catch (e) {
                        iconHtml = `<span style='margin-right:4px;'>${costKey}</span>`;
                    }
                    costHtml += `<li class='talentTooltipLi' style='margin:0;padding:0;display:flex;align-items:center;'>${iconHtml}<b style='margin-left: 4px;'>${cost[costKey]}</b></li>`;
                }
                costHtml += '</ul>';
            } else if (cost) {
                costHtml = `<div>${cost}</div>`;
            } else {
                costHtml = 'N/A';
            }
            promoteTooltip.innerHTML = `<b>Promotion Cost:</b> ${costHtml}`;
            // Position tooltip near mouse
            let mouseX = e.clientX;
            let mouseY = e.clientY;
            promoteTooltip.style.left = (mouseX + 18) + 'px';
            promoteTooltip.style.top = (mouseY + 8) + 'px';
            document.body.appendChild(promoteTooltip);
        };
        promoteButton.onmousemove = (e) => {
            if (promoteTooltip) {
                promoteTooltip.style.left = (e.clientX + 18) + 'px';
                promoteTooltip.style.top = (e.clientY + 8) + 'px';
            }
        };
        promoteButton.onmouseleave = () => {
            if (promoteTooltip && promoteTooltip.parentNode) promoteTooltip.parentNode.removeChild(promoteTooltip);
        };

        let rankHolder = document.createElement('div');
        rankHolder.style.background = 'rgb(7,26,84)';
        rankHolder.style.borderRadius = "4px";
        rankHolder.style.padding = '4px';
        let rankTitle = document.createElement('div');
        rankTitle.innerText = 'Rank';
        rankTitle.style.display = 'inline-block';
        rankTitle.style.color = '#fff';
        rankTitle.style.fontWeight = 'bold';
        rankTitle.classList = "mx-1";
        rankHolder.appendChild(rankTitle);
        for (let i = 1; i < 5; i++) {
            let star = document.createElement('div');
            star.style.display = 'inline-block';
            star.style.padding = '0px 4px';
            star.style.borderRadius = '4px';
            star.style.margin = '0 2px';
            star.style.background = (i == this.TalentRank) ? 'rgb(65,134,199)' : 'rgb(25,61,119)';
            star.style.color = (i == this.TalentRank) ? 'gold' : 'darkgoldenrod';
            let svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('width', '24');
            svg.setAttribute('height', '24');
            svg.setAttribute('viewBox', '0 0 100 100');
            let path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            if (i === 1) {
                path.setAttribute('d', 'M30 60 L50 40 L70 60');
                path.setAttribute('stroke', 'darkgoldenrod');
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke-width', '10');
                path.setAttribute('stroke-linecap', 'round');
            } else if (i === 2) {
                path.setAttribute('d', 'M30 70 L50 50 L70 70 M30 50 L50 30 L70 50');
                path.setAttribute('stroke', 'darkgoldenrod');
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke-width', '10');
                path.setAttribute('stroke-linecap', 'round');
            } else if (i === 3) {
                path.setAttribute('d', 'M30 80 L50 60 L70 80 M30 60 L50 40 L70 60 M30 40 L50 20 L70 40');
                path.setAttribute('stroke', 'darkgoldenrod');
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke-width', '10');
                path.setAttribute('stroke-linecap', 'round');
            } else if (i === 4) {
                path.setAttribute('d', 'M30 90 L50 70 L70 90 M30 70 L50 50 L70 70 M30 50 L50 30 L70 50 M30 30 L50 10 L70 30');
                path.setAttribute('stroke', 'darkgoldenrod');
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke-width', '10');
                path.setAttribute('stroke-linecap', 'round');
            }
            svg.appendChild(path);
            star.appendChild(svg);
            rankHolder.appendChild(star);
        }

        rankRow.appendChild(rankLabel);
        rankRow.appendChild(promoteButton);
        rankRow.appendChild(rankHolder);
        talentsTab.appendChild(rankRow);


        // Icons row
        let iconsRow = document.createElement('div');
        iconsRow.style.display = 'flex';
        iconsRow.style.justifyContent = 'center';
        iconsRow.style.gap = '12px';
        iconsRow.style.borderRadius = "4px";
        iconsRow.style.marginBottom = '12px';
        iconsRow.style.background = 'rgb(18,40,97)';
        iconsRow.style.padding = '8px';
        // Talent Icons
        // Done in UpdateModal
        talentsTab.appendChild(iconsRow);

        // Noble level input
        let levelRow = document.createElement('div');
        levelRow.style.display = 'flex';
        levelRow.style.justifyContent = 'center';
        levelRow.style.alignItems = 'center';
        levelRow.style.marginBottom = '16px';
        let levelLabel = document.createElement('label');
        levelLabel.innerText = 'LVL:';

        // Core diamond styling
        levelLabel.style.background = 'linear-gradient(135deg, darkgoldenrod 0%, darkgoldenrod 50%, darkgoldenrod 100%)';
        levelLabel.style.borderRadius = '2px';       // soft corners
        levelLabel.style.fontWeight = 'bold';
        levelLabel.style.fontSize = '14px';
        levelLabel.style.display = 'inline-flex';
        levelLabel.style.alignItems = 'center';
        levelLabel.style.justifyContent = 'center';
        levelLabel.style.border = '3px inset #c9a12e';

        // Diamond shape via rotation + inner compensation
        levelLabel.style.transform = 'rotate(45deg)';
        levelLabel.style.position = 'relative';
        levelLabel.style.minWidth = '30px';
        levelLabel.style.height = '30px';           // square base before rotation → diamond
        levelLabel.style.lineHeight = '1';

        // Undo rotation for the text only (using ::before pseudo or inner span is cleaner)
        const innerSpan = document.createElement('span');
        innerSpan.innerText = 'LVL';
        innerSpan.style.fontSize = '10px';
        innerSpan.style.transform = 'rotate(-45deg)';
        innerSpan.style.display = 'inline-block';
        innerSpan.style.whiteSpace = 'nowrap';
        innerSpan.style.color = '#e0e0e0';

        // Optional: shine / shadow
        levelLabel.style.boxShadow = '0 4px 12px rgba(0,0,0,0.35), inset 0 2px 5px rgba(255,255,255,0.6)';
        levelLabel.style.marginRight = '8px';

        // Replace text with rotated span
        levelLabel.innerHTML = '';
        levelLabel.appendChild(innerSpan);

        let levelInput = document.createElement('input');
        levelInput.type = 'number';
        levelInput.value = this.Level;
        levelInput.min = 1;
        levelInput.max = 120;
        levelInput.style.setProperty("color", "white", "important");
        levelInput.style.maxWidth = '70px';
        levelInput.style.fontSize = '1.2em';
        levelInput.style.borderRadius = '6px';
        levelInput.style.border = '1px solid #888';
        levelInput.style.backgroundColor = "darkgoldenrod";
        levelInput.style.fontWeight = 'bold';
        levelInput.style.padding = '4px 8px';
        levelInput.onchange = () => {
            let val = parseInt(levelInput.value);
            let currentMin = 1;
            let currentMax = 40;
            if (parseInt(this.Level) <= 40) {
                currentMin = 1;
                currentMax = 40;
            } else if (parseInt(this.Level) <= 80) {
                currentMin = 41;
                currentMax = 80;
            } else {
                currentMin = 81;
                currentMax = 120;
            }

            if (isNaN(val)) val = 1;
            if (val > currentMax) {
                val = currentMax;
            } else if (val < currentMin) {
                val = currentMin;
            }

            if (!runningTotal["Noble XP"]) runningTotal["Noble XP"] = 0;
            if (val > this.Level) {
                for (let i = this.Level + 1; i <= val; i++) {
                    runningTotal["Noble XP"] += XPcosts[i];
                }
            } else {
                for (let i = this.Level; i > val; i--) {
                    runningTotal["Noble XP"] -= XPcosts[i];
                }
                if (runningTotal["Noble XP"] <= 0) delete (runningTotal["Noble XP"]);
            }
            this.Level = val;
            levelInput.value = val;
            updateRunningTotalDisplay();
            updateModal();
        };
        let levelDisplay = document.createElement('div');
        levelDisplay.style.padding = '2px 12px';
        levelDisplay.style.border = '2px solid black';
        levelDisplay.style.width = '150px';
        levelDisplay.style.borderRadius = '4px';
        levelDisplay.style.backgroundColor = '#1a1a1a';
        levelDisplay.style.color = 'white';
        levelDisplay.style.textAlign = 'center';
        levelDisplay.style.fontSize = '0.9em';
        levelDisplay.style.fontWeight = 'bold';

        levelRow.appendChild(levelLabel);
        levelRow.appendChild(levelInput);
        levelRow.appendChild(levelDisplay);
        wholeTalentSection.appendChild(levelRow);
        modalContent.appendChild(wholeTalentSection);

        // Running total cost holder
        let runningTotalHolder = document.createElement('div');
        runningTotalHolder.style.background = '#181818';
        runningTotalHolder.style.color = 'white';
        runningTotalHolder.style.fontWeight = 'bold';
        runningTotalHolder.style.padding = '8px 12px';
        runningTotalHolder.style.borderRadius = '8px';
        runningTotalHolder.style.marginBottom = '12px';
        runningTotalHolder.style.fontSize = '1.1em';
        runningTotalHolder.innerText = 'Total Cost: 0';
        modalContent.appendChild(runningTotalHolder);

        // Reset buttons container
        let resetBtnsContainer = document.createElement('div');
        resetBtnsContainer.style.display = 'flex';
        resetBtnsContainer.style.flexDirection = 'row';
        resetBtnsContainer.style.justifyContent = 'center';
        resetBtnsContainer.style.flexWrap = 'wrap';
        resetBtnsContainer.style.gap = '8px';
        resetBtnsContainer.style.marginBottom = '8px';

        // Reset total cost button
        let resetTotalCost = document.createElement('button');
        resetTotalCost.innerText = 'Reset Total Cost';
        resetTotalCost.classList = "deleteBtn";
        resetTotalCost.onclick = () => {
            runningTotal = {};
            updateRunningTotalDisplay();
            updateModal();
        };
        resetBtnsContainer.appendChild(resetTotalCost);

        // Reset button
        let resetBtn = document.createElement('button');
        resetBtn.innerText = 'Reset to LVL 1';
        resetBtn.classList = "deleteBtn";
        resetBtn.onclick = () => {
            this.TalentRank = 1;
            this.TalentsUpraded = {};
            this.TalentRanks = {};
            this.Level = 1;
            runningTotal = {};
            updateRunningTotalDisplay();
            updateModal();
        };
        resetBtnsContainer.appendChild(resetBtn);

        // fortyOneBtn button
        let fortyOneBtn = document.createElement('button');
        fortyOneBtn.innerText = 'Reset to LVL 41';
        fortyOneBtn.classList = "deleteBtn";
        fortyOneBtn.onclick = () => {
            this.TalentRank = 1;
            this.TalentsUpraded = {};
            this.TalentRanks = {};
            this.Level = 41;
            runningTotal = {};
            updateRunningTotalDisplay();
            updateModal();
        };
        resetBtnsContainer.appendChild(fortyOneBtn);

        if (Object.keys(TalentTiers[this.Role])[2]) {
            // eightyOneBtn button
            let eightyOneBtn = document.createElement('button');
            eightyOneBtn.innerText = 'Reset to LVL 81';
            eightyOneBtn.classList = "deleteBtn";
            eightyOneBtn.onclick = () => {
                this.TalentRank = 1;
                this.TalentsUpraded = {};
                this.TalentRanks = {};
                this.Level = 81;
                runningTotal = {};
                updateRunningTotalDisplay();
                updateModal();
            };
            resetBtnsContainer.appendChild(eightyOneBtn);
        }

        // Max button (v1.202, Matthew): plan everything maxed. It walks
        // the exact steps the talent toggles and the Promote button take
        // — select every talent of the current class at the current rank
        // (each adding its upgrade cost), promote through ranks 2-4 and
        // across class boundaries (adding each promote cost) — then
        // raises the level to the final class band's cap, adding XP
        // costs the same way the level input does. Planner-only, like
        // the Resets: it writes nothing they don't (Level / TalentRank /
        // TalentsUpraded on the noble, saved when the window closes).
        let maxBtn = document.createElement('button');
        maxBtn.innerText = 'Max';
        maxBtn.classList = "deleteBtn";
        maxBtn.onclick = () => {
            const tiers = TalentTiers[this.Role];
            if (!tiers) return;
            const classKeys = Object.keys(tiers);
            let guard = 0;
            while (guard++ < 20) {
                const classKey = talentClassKeyFor(this);
                if (!classKey || !TalentDesciptions[classKey]) break;
                Object.keys(TalentDesciptions[classKey]).forEach((talentName, idx) => {
                    if (!this.TalentsUpraded[talentName]) {
                        addTalentUpgradeCostToTotal(String(idx + 1), false);
                        this.TalentsUpraded[talentName] = true;
                        if (!this.TalentRanks) this.TalentRanks = {};
                        if ((this.TalentRanks[talentName] || 0) < this.TalentRank) {
                            this.TalentRanks[talentName] = this.TalentRank;
                        }
                    }
                });
                const isLastClass = classKey === classKeys[classKeys.length - 1];
                if (this.TalentRank < 4) {
                    const fromRank = this.TalentRank;
                    this.TalentRank++;
                    addPromoteCostToTotal(fromRank, classKey);
                } else if (!isLastClass) {
                    addPromoteCostToTotal(this.TalentRank, classKey);
                    this.TalentRank = 1;
                    this.TalentsUpraded = {};
                    this.Level = classKey === classKeys[0] ? 41 : 81;
                } else {
                    break;
                }
            }
            const finalCap = classKeys.length >= 3 ? 120 : 80;
            if (this.Level < finalCap) {
                if (!runningTotal["Noble XP"]) runningTotal["Noble XP"] = 0;
                for (let i = this.Level + 1; i <= finalCap; i++) {
                    runningTotal["Noble XP"] += XPcosts[i];
                }
                this.Level = finalCap;
            }
            updateRunningTotalDisplay();
            updateModal();
        };
        resetBtnsContainer.appendChild(maxBtn);

        // Share the row evenly and wrap instead of running off the
        // right edge on a phone (Parrot6, 2026-12-11).
        Array.prototype.forEach.call(resetBtnsContainer.children, (b) => {
            b.style.flex = '1 1 64px';
            b.style.minWidth = '0';
            b.style.maxWidth = '140px';
        });
        modalContent.appendChild(resetBtnsContainer);
        // Stats foldable below the five Reset / Max buttons (Parrot6,
        // 2026-12-13): one combined list of talent + level + gear stats
        // with a Breakdown holding the Talent / Level / Gear Stats
        // foldables (Parrot6, 2026-12-15). updateModal refreshes it on
        // every toggle / promote / reset / Max.
        var statsFold = buildNobleCombinedStatsExpander(this);
        statsFold.expander.style.marginBottom = '12px';
        statsFold.expander.style.color = '#fff';
        modalContent.appendChild(statsFold.expander);

        levelUpOnly.push(runningTotalHolder, resetBtnsContainer);
        showTab(startTab || levelUpNobleTab);

        var info = document.createElement('div');
        info.innerHTML = "Closing the window will save your current level/talents.";
        info.style.textAlign = 'center';
        info.style.fontSize = '0.8em';
        info.style.color = '#fff';
        modalContent.appendChild(info);

        // Running total cost object
        let runningTotal = {};

        // Helper to add or subtract a cost object to the running total
        const addCostObject = (costObj, subtract = false) => {
            if (!costObj) return;
            const thisNobleTalentTier = TalentTiers[this.Role];
            var currentRole;
            if (this.Level <= 40) {
                currentRole = Object.keys(thisNobleTalentTier)[0];
            } else if (this.Level <= 80) {
                currentRole = Object.keys(thisNobleTalentTier)[1];
            } else {
                currentRole = Object.keys(thisNobleTalentTier)[2];
            }

            for (let key in costObj) {
                var finalKey = key === "Merit" ? MeritType[currentRole] : key;
                if (!runningTotal[finalKey]) runningTotal[finalKey] = 0;
                let val = parseInt(costObj[key]) || 0;
                runningTotal[finalKey] += subtract ? -val : val;
                if (runningTotal[finalKey] < 0) runningTotal[finalKey] = 0;
            }
            updateRunningTotalDisplay();
        }

        // Helper to add promote cost to running total
        const addPromoteCostToTotal = (talentRank, classKey) => {
            let cost = TalentPromoteCosts[classKey] && TalentPromoteCosts[classKey][talentRank] ? TalentPromoteCosts[classKey][talentRank] : null;
            if (cost && typeof cost === 'object') {
                addCostObject(cost);
            }
        }

        // Helper to add talent upgrade cost to running total
        const addTalentUpgradeCostToTotal = (tierKey, subtract = false) => {
            const thisNobleTalentTier = TalentTiers[this.Role];
            var CurrentTier = this.Level <= 40 ? Object.keys(thisNobleTalentTier)[0] : this.Level <= 80 ? Object.keys(thisNobleTalentTier)[1] : Object.keys(thisNobleTalentTier)[2];
            var CurrentTalentTier = thisNobleTalentTier[CurrentTier];
            let talentTier = CurrentTalentTier[tierKey];
            let tierData = talentTier && talentTier.tiers && talentTier.tiers[this.TalentRank];
            let cost = tierData && tierData.cost ? tierData.cost : null;
            if (cost && typeof cost === 'object') {
                addCostObject(cost, subtract);
            }
        }

        // Helper to update running total display
        function updateRunningTotalDisplay() {
            let html = 'Total Cost: ';
            runningTotalHolder.style.minHeight = '60px';
            runningTotalHolder.style.display = 'flex';
            runningTotalHolder.style.alignItems = 'center';
            runningTotalHolder.style.flexWrap = 'wrap';
            runningTotalHolder.style.gap = '8px';
            let keys = Object.keys(runningTotal);
            if (keys.length === 0) {
                html += '-';
            } else {
                html += keys.map(k => {
                    let label;
                    try {
                        label = GetStringOrResource(k);
                    } catch (e) {
                        label = k;
                    }
                    // If label is an <img> tag, show it inline, else just text
                    if (typeof label === 'string' && label.startsWith('<img')) {
                        return `<span style="display: inline-flex; align-items: center; gap: 4px;">${label} <b>${runningTotal[k].toLocaleString()}</b></span>`;
                    } else {
                        return `<span style="display: inline-flex; align-items: center; gap: 4px;"><b>${label}:</b> ${runningTotal[k].toLocaleString()}</span>`;
                    }
                }).join('');
            }
            runningTotalHolder.innerHTML = html;
        }

        // Helper to update modal content
        const updateModal = () => {
            // Update rank label
            const thisNobleTalentTier = TalentTiers[this.Role];
            var currentRole;
            if (this.Level <= 40) {
                currentRole = Object.keys(thisNobleTalentTier)[0];
            } else if (this.Level <= 80) {
                currentRole = Object.keys(thisNobleTalentTier)[1];
            } else {
                currentRole = Object.keys(thisNobleTalentTier)[2];
            }
            rankLabel.innerText = currentRole;
            // Update stars
            for (let i = 1; i < 5; i++) {
                let star = rankHolder.children[i]; // 0 is rankTitle
                if (star) {
                    star.style.background = (i == this.TalentRank) ? 'rgb(65,134,199)' : 'rgb(25,61,119)';
                    star.style.color = (i == this.TalentRank) ? 'gold' : 'darkgoldenrod';
                }
            }
            // var CurrentTier = this.Level <= 40 ? Object.keys(thisNobleTalentTier)[0] : this.Level <= 80 ? Object.keys(thisNobleTalentTier)[1] : Object.keys(thisNobleTalentTier)[2];
            var NextTier = this.Level <= 40 ? Object.keys(thisNobleTalentTier)[1] : this.Level <= 80 ? Object.keys(thisNobleTalentTier)[2] : null;
            var CurrentTalentTier = thisNobleTalentTier[currentRole];
            iconsRow.innerHTML = '';
            Object.keys(CurrentTalentTier).forEach(tierKey => {
                // Create a wrapper for the icon and overlay
                let iconWrapper = document.createElement('div');
                iconWrapper.style.position = 'relative';
                iconWrapper.style.display = 'inline-block';
                iconWrapper.style.width = '40px';
                iconWrapper.style.height = '40px';
                // Icon image
                const ThisRolesTalentDesciptions = TalentDesciptions[currentRole];
                const TalentDescriptionKey = Object.keys(ThisRolesTalentDesciptions)[parseInt(tierKey) - 1];
                const TalentDescription = ThisRolesTalentDesciptions[TalentDescriptionKey];
                let icon = document.createElement('img');
                if (TalentDescription.icon) {
                    icon.src = 'assets/Talents/icon_talents_' + TalentDescription.icon + '_mRes.png';
                } else {
                    icon.src = 'assets/Talents/icon_talents_' + (TalentDescriptionKey.includes(" ") ? TalentDescriptionKey.replaceAll(" ", "-").replaceAll("(", "").replaceAll(")", "") : TalentDescriptionKey.toLowerCase()) + '_mRes.png';
                }
                icon.onerror = () => {
                    icon.src = 'assets/Talents/icon_talents_PLACEHOLDER_mRes.png';
                    icon.onerror = null;
                }
                icon.style.width = '40px';
                icon.style.height = '40px';
                icon.style.borderRadius = '8px 0px 8px 0px';
                icon.style.background = '#333';
                icon.style.border = '4px ridge darkgoldenrod';
                icon.style.opacity = this.TalentsUpraded[TalentDescriptionKey] ? '1' : '0.5';
                // Tooltip logic
                let tooltip;
                icon.onmouseenter = (e) => {
                    icon.style.opacity = '1';
                    // Remove any existing tooltip
                    if (tooltip && tooltip.parentNode) tooltip.parentNode.removeChild(tooltip);
                    // Create tooltip
                    tooltip = document.createElement('div');
                    tooltip.style.position = 'fixed';
                    tooltip.style.zIndex = '10000';
                    tooltip.style.background = 'rgba(30,40,60,0.98)';
                    tooltip.style.color = '#fff';
                    tooltip.style.padding = '10px 16px';
                    tooltip.style.borderRadius = '8px';
                    tooltip.style.boxShadow = '0 2px 12px #0008';
                    tooltip.style.fontSize = '1em';
                    tooltip.style.pointerEvents = 'none';
                    tooltip.style.maxWidth = '320px';
                    // Get cost and stats
                    let talentTier = CurrentTalentTier[tierKey];
                    let tierData = talentTier && talentTier.tiers && talentTier.tiers[this.TalentRank];
                    let cost = tierData && tierData.cost ? tierData.cost : null;
                    let stats = tierData && tierData.stats ? tierData.stats : null;
                    let costHtml = '';
                    if (cost && typeof cost === 'object') {
                        costHtml = '<ul style="margin:0 0 0 1em;padding:0;">';
                        for (let costKey in cost) {
                            let iconHtml = '';
                            try {
                                let iconOrString = costKey === "Merit" ? GetStringOrResource(MeritType[currentRole]) : GetStringOrResource(costKey);
                                if (typeof iconOrString === 'string' && iconOrString.startsWith('<img')) {
                                    iconHtml = iconOrString;
                                } else {
                                    iconHtml = `<span style='margin-right:4px;'>${iconOrString}</span>`;
                                }
                            } catch (e) {
                                iconHtml = `<span style='margin-right:4px;'>${costKey}</span>`;
                            }
                            costHtml += `<li class='talentTooltipLi' style='margin:0;padding:0;display:flex;align-items:center;'>${iconHtml}<b style='margin-left: 4px;'>${cost[costKey]}</b></li>`;
                        }
                        costHtml += '</ul>';
                    } else if (cost) {
                        costHtml = `<div>${cost}</div>`;
                    } else {
                        costHtml = 'N/A';
                    }
                    // Stats (v1.202): the talent's real effects from the
                    // game data (TalentRankStats) at the planner's current
                    // rank, plus the next rank's when there is one. The
                    // old tierData.stats path was placeholder data and
                    // never shipped; this replaces it.
                    let statsHtml = '';
                    const curStats = getTalentRankStats(currentRole, TalentDescriptionKey, this.TalentRank);
                    if (curStats && curStats.length) {
                        statsHtml = '<b>Stats:</b> <ul style="margin:0 0 0 1em;padding:0;">'
                            + curStats.map(s => `<li class='talentTooltipLi' style='margin:0;padding:0;'>${formatTalentStat(s)}</li>`).join('')
                            + '</ul>';
                        const nextStats = this.TalentRank < 4 ? getTalentRankStats(currentRole, TalentDescriptionKey, this.TalentRank + 1) : null;
                        if (nextStats && nextStats.length) {
                            statsHtml += '<b>Next rank:</b> <ul style="margin:0 0 0 1em;padding:0;">'
                                + nextStats.map(s => `<li class='talentTooltipLi' style='margin:0;padding:0;'>${formatTalentStat(s)}</li>`).join('')
                                + '</ul>';
                        }
                    }
                    tooltip.innerHTML = `<div style='color: goldenrod; font-weight: bold; margin-bottom: -4px;'>${TalentDescriptionKey}</div><b>Cost:</b> ${costHtml}` + statsHtml;
                    // Position tooltip near mouse
                    let mouseX = e.clientX;
                    let mouseY = e.clientY;
                    tooltip.style.left = (mouseX + 18) + 'px';
                    tooltip.style.top = (mouseY + 8) + 'px';
                    document.body.appendChild(tooltip);
                };
                icon.onmousemove = (e) => {
                    if (tooltip) {
                        tooltip.style.left = (e.clientX + 18) + 'px';
                        tooltip.style.top = (e.clientY + 8) + 'px';
                    }
                };
                icon.onmouseleave = () => {
                    icon.style.opacity = this.TalentsUpraded[TalentDescriptionKey] ? '1' : '0.5';
                    if (tooltip && tooltip.parentNode) tooltip.parentNode.removeChild(tooltip);
                };
                icon.onclick = () => {
                    if (tooltip && tooltip.parentNode) tooltip.parentNode.removeChild(tooltip);
                    // Add or subtract talent upgrade cost to running total
                    const isSelected = !!(this.TalentsUpraded[TalentDescriptionKey]);
                    addTalentUpgradeCostToTotal(tierKey, isSelected); // subtract if already selected
                    this.TalentsUpraded[TalentDescriptionKey] = !isSelected;
                    // Maintain the in-effect record (TalentRanks): buying
                    // at this rank puts the talent in effect at this rank
                    // for good (promotes never clear it); un-buying the
                    // current rank's purchase steps it back one rank.
                    if (!this.TalentRanks) this.TalentRanks = {};
                    if (!isSelected) {
                        if ((this.TalentRanks[TalentDescriptionKey] || 0) < this.TalentRank) {
                            this.TalentRanks[TalentDescriptionKey] = this.TalentRank;
                        }
                    } else if (this.TalentRanks[TalentDescriptionKey] === this.TalentRank) {
                        if (this.TalentRank <= 1) delete this.TalentRanks[TalentDescriptionKey];
                        else this.TalentRanks[TalentDescriptionKey] = this.TalentRank - 1;
                    }
                    updateModal();
                };
                iconWrapper.appendChild(icon);
                // Overlay diamond if not upgraded
                if (!this.TalentsUpraded[TalentDescriptionKey]) {
                    let overlaySvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                    overlaySvg.setAttribute('width', '18');
                    overlaySvg.setAttribute('height', '18');
                    overlaySvg.setAttribute('viewBox', '0 0 100 100');
                    overlaySvg.style.position = 'absolute';
                    overlaySvg.style.top = '-6px';
                    overlaySvg.style.right = '-6px';
                    overlaySvg.style.pointerEvents = 'none';
                    let overlayPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                    overlayPath.setAttribute('d', 'M50 10 L80 40 L65 40 L65 70 L35 70 L35 40 L20 40 Z');
                    overlayPath.setAttribute('fill', 'greenyellow');
                    overlayPath.setAttribute('stroke', 'none');
                    overlaySvg.appendChild(overlayPath);
                    iconWrapper.appendChild(overlaySvg);
                }
                iconsRow.appendChild(iconWrapper);
            });
            var showPromoteButton = true;
            Object.keys(TalentDesciptions[currentRole]).forEach(talent => {
                if (!this.TalentsUpraded[talent]) {
                    showPromoteButton = false;
                }
            });
            if (!NextTier && this.TalentRank == 4) {
                showPromoteButton = false;
            }
            if (showPromoteButton) {
                promoteButton.style.display = 'block';
            } else {
                promoteButton.style.display = 'none';
            }

            // Refresh icon opacity
            Array.from(iconsRow.children).forEach((icon, idx) => {
                if (icon.tagName === 'IMG') {
                    const tierKey = Object.keys(CurrentTalentTier)[idx];
                    icon.style.opacity = this.TalentsUpraded[tierKey] ? '1' : '0.5';
                }
            });

            levelInput.value = this.Level;
            levelDisplay.innerHTML = `${XPcosts[this.Level + 1] ? '0 / ' + XPcosts[this.Level + 1] + ' xp' : 'Max Level!'}`;
            if(!XPcosts[this.Level + 1]){
                 levelDisplay.style.background = "rgb(38,183,214)";
            } else {
                levelDisplay.style.background = "#1a1a1a";
            }
            statsFold.refresh();
        };

        updateModal();
        // Reset running total when modal opens
        runningTotal = {};
        updateRunningTotalDisplay();
        modal.appendChild(modalContent);
        document.body.appendChild(modal);
    }
}
// --- Elite talent stats (v1.202) ---------------------------------------
// TalentRankStats (scripties/talentStatsData.js, generated from the game
// extraction by screenshot-tests/gen-talent-stats.mjs) maps
// class -> talent -> rank -> [[statName, value, isPct], ...]. Each rank's
// list is the talent's whole effect at that rank (not what the rank
// adds), and percent values are pre-scaled (10 means +10%). A talent at
// rank r gives rank r's list.

// The noble's current talent class, resolved exactly the way the Level
// Up planner resolves it (level band over TalentTiers[Role]'s keys).
// Details window's open tab ('levelup' | 'gear' | 'rolls') for this session.
var levelUpNobleTab = 'levelup';

function talentClassKeyFor(noble) {
    if (typeof TalentTiers === 'undefined' || !noble || !TalentTiers[noble.Role]) return null;
    const keys = Object.keys(TalentTiers[noble.Role]);
    let idx = noble.Level <= 40 ? 0 : noble.Level <= 80 ? 1 : 2;
    if (idx > keys.length - 1) idx = keys.length - 1;
    return keys[idx];
}

function getTalentRankStats(classKey, talentName, rank) {
    if (typeof TalentRankStats === 'undefined' || !classKey) return null;
    const byTalent = TalentRankStats[classKey];
    const byRank = byTalent && byTalent[talentName];
    return (byRank && byRank[rank]) || null;
}

function formatTalentStat(stat) {
    return stat[0] + ': ' + (stat[1] > 0 ? '+' : '') + stat[1] + (stat[2] ? '%' : '');
}

// Totalled stats from every talent the noble has in effect, across ALL
// of its role's talent classes (bands), each at the highest rank it was
// bought at (noble.TalentRanks — maintained by the Level Up planner and
// never cleared by a promote; see the field's note on the Noble class).
// One line per distinct stat, summed, in first-seen order (bands in
// progression order, talents in class order).
// A talent selected in the current band counts at the noble's current
// TalentRank (see the inline note), which also keeps nobles saved
// before TalentRanks existed reading exactly as the pre-v1.213 totals
// read them.
//
// Progression floor: a noble can only be in a later band (or a
// later rank of its band) by having completed everything before it, so
// totals no longer depend on the planner having recorded each purchase.
// Every talent of every band BEFORE the current one counts at rank 4
// (the band's max: a level 120 noble carries every lower class maxed),
// and every talent of the current band counts at least at the rank
// below the current TalentRank (ranks already promoted through). The
// recorded TalentRanks / current selection can only raise that floor.
// A talent counts at its top rank only (each rank's list is its whole
// effect, see above), and the bands add up: a maxed Agent = every
// Merchant talent at rank 4 + every Agent talent at its rank.
function computeTalentStatTotals(noble) {
    const classKey = talentClassKeyFor(noble);
    const totals = new Map();
    if (noble && typeof TalentTiers !== 'undefined' && TalentTiers[noble.Role]
        && typeof TalentDesciptions !== 'undefined') {
        const bandKeys = Object.keys(TalentTiers[noble.Role]);
        const currentIdx = bandKeys.indexOf(classKey);
        for (let bandIdx = 0; bandIdx < bandKeys.length; bandIdx++) {
            const bandKey = bandKeys[bandIdx];
            const byClass = TalentDesciptions[bandKey];
            if (!byClass) continue;
            let floor = 0;
            if (currentIdx >= 0 && bandIdx < currentIdx) floor = 4;
            else if (bandIdx === currentIdx) floor = Math.max(0, (noble.TalentRank || 1) - 1);
            for (const talentName of Object.keys(byClass)) {
                let rank = noble.TalentRanks ? noble.TalentRanks[talentName] : undefined;
                rank = Math.max(rank || 0, floor);
                if (bandKey === classKey && noble.TalentsUpraded && noble.TalentsUpraded[talentName]) {
                    // A talent selected in the current band is in effect
                    // at the noble's current TalentRank: selections are
                    // only ever made at the current rank, and the flows
                    // that raise the rank either clear them (Promote) or
                    // carry them as the new rank's purchases (Max). This
                    // also covers nobles saved before TalentRanks, whose
                    // only record is the current band's selection.
                    rank = Math.max(rank || 0, noble.TalentRank || 0);
                }
                if (!rank || rank < 1) continue;
                // Each rank's record is the talent's whole effect at that
                // rank, so only the top rank counts. Checked against the
                // game's trade Modifiers screen (Parrot6, 2026-12-16): a
                // rank-4 Proficient (Trading) shows +5% payout and +5%
                // speed, rank 4's record exactly. Summing ranks 1..4, as
                // #92 did, gave +10% and +15%.
                const stats = getTalentRankStats(bandKey, talentName, Math.min(rank, 4));
                if (!stats) continue;
                for (const stat of stats) {
                    const name = canonicalStatName(stat[0]);
                    const key = name + '|' + stat[2];
                    if (!totals.has(key)) totals.set(key, [name, 0, stat[2]]);
                    totals.get(key)[1] += stat[1];
                }
            }
        }
    }
    const lines = [...totals.values()].map(l => [l[0], Math.round(l[1] * 100) / 100, l[2]]);
    return { classKey, lines };
}

// The collapsed-by-default "Talent Stats" foldable (same pattern as the
// v1.189 Stats expander: a real <button> header so compact-list taps
// toggle it instead of deselecting the noble). refresh() re-reads the
// noble's CURRENT talent state, so the Level Up planner calls it on
// every updateModal while the sheet's instance shows the saved state.
function buildTalentStatsExpander(noble) {
    var expander = document.createElement('div');
    expander.classList = "col-12 g-0 nobleTalentStatsExpander";
    var header = document.createElement('button');
    header.type = "button";
    header.classList = "upgradeExpanderHeader";
    header.style.cssText = "background:none;border:none;width:100%;color:inherit;";
    var title = document.createElement('span');
    title.innerText = "Talent Stats";
    var chevron = document.createElement('span');
    chevron.classList = "upgradeExpanderChevron";
    chevron.innerText = "▸";
    header.appendChild(title);
    header.appendChild(chevron);
    var body = document.createElement('div');
    body.classList = "upgradeExpanderBody nobleTalentStatsExpanderBody";
    body.style.display = 'none';
    header.onclick = () => {
        var collapsed = body.style.display === 'none';
        body.style.display = collapsed ? '' : 'none';
        chevron.innerText = collapsed ? '▾' : '▸';
    };
    expander.appendChild(header);
    expander.appendChild(body);
    var refresh = () => {
        const { lines } = computeTalentStatTotals(noble);
        body.innerHTML = '';
        if (!lines.length) {
            var empty = document.createElement('div');
            empty.classList = "talentStatsEmpty";
            empty.innerText = "No talents unlocked yet.";
            body.appendChild(empty);
        } else {
            lines.forEach(l => { body.appendChild(nobleStatPreviewRow(l)); });
        }
    };
    refresh();
    return { expander, refresh };
}

// ---------------------------------------------------------------------
// Details stats panel (v1.362): the Details window's top-left Stats
// button. Three sections:
//   Noble Bonuses  — talent + level + gear stats summed into one list
//                    (same stat name and unit = one line);
//   Champion Buffs — the commander's army's champions: their passives at
//                    the rank and level bonuses at the level saved in
//                    Champion Inventory;
//   Banner Buffs   — the army's banners (level 45 / 100 slots).
// The army is the one the window was opened from (Army tab), else the
// first army this noble commands (active template first).
// ---------------------------------------------------------------------
var nobleDetailsScriptWaiters = {};
// Load a data script once; cb() when the global exists (or it failed).
function nobleDetailsLoadScript(src, globalName, cb) {
    if (typeof window[globalName] !== 'undefined') { cb(); return; }
    if (nobleDetailsScriptWaiters[src]) { nobleDetailsScriptWaiters[src].push(cb); return; }
    nobleDetailsScriptWaiters[src] = [cb];
    var s = document.createElement('script');
    s.src = src;
    s.onload = s.onerror = function () {
        var w = nobleDetailsScriptWaiters[src] || [];
        delete nobleDetailsScriptWaiters[src];
        w.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    };
    document.head.appendChild(s);
}

function nobleKeyOf(noble) {
    if (typeof Nobles === 'undefined' || !noble) return null;
    if (Nobles[noble.Name] === noble) return noble.Name;
    for (var k in Nobles) if (Nobles[k] === noble) return k;
    return noble.Name || null;
}

// The army this noble commands: active template first, then any other.
function nobleCommandedArmy(noble) {
    var key = nobleKeyOf(noble);
    if (!key || typeof ArmyTemplates === 'undefined' || !ArmyTemplates) return null;
    var names = Object.keys(ArmyTemplates);
    if (typeof ActiveArmyTemplate !== 'undefined' && ActiveArmyTemplate && ArmyTemplates[ActiveArmyTemplate]) {
        names = [ActiveArmyTemplate].concat(names.filter(function (n) { return n !== ActiveArmyTemplate; }));
    }
    for (var i = 0; i < names.length; i++) {
        var armies = (ArmyTemplates[names[i]] && ArmyTemplates[names[i]].armies) || [];
        for (var j = 0; j < armies.length; j++) {
            if (armies[j] && armies[j].commander === key) return armies[j];
        }
    }
    return null;
}

// Trait stats (Parrot6, 2026-12-13): every inherited and innate trait's
// abilities summed per stat, as [name, value, isPct] lines like the
// talent lines. Trait values are percents ("+20% Army Damage" -> 20);
// non-stacking abilities (no number) are left out.
function computeNobleTraitStats(noble) {
    var totals = new Map();
    [noble && noble.InheretedTraits, noble && noble.InnateTraits].forEach(function (pool) {
        for (var k in (pool || {})) {
            var t = pool[k];
            ((t && t.TraitAbilityList) || []).forEach(function (a) {
                var v = parseFloat(String(a.EffectMultiplier).replace('%', ''));
                var name = canonicalStatName(String(a.EffectType || '').replace(/[`\s]+$/, '').trim());
                if (!name || !isFinite(v)) return;
                if (!totals.has(name)) totals.set(name, 0);
                totals.set(name, totals.get(name) + v);
            });
        }
    });
    return Array.from(totals.entries()).map(function (e) { return [e[0], Math.round(e[1] * 100) / 100, true]; });
}

// Talent + trait + level + gear lines summed into one list, first-seen
// order. sources (optional) receives each part's own lines:
// { talents, traits, level, gear }.
function computeNobleCombinedStats(noble, sources) {
    var totals = new Map();
    var add = function (lines) {
        (lines || []).forEach(function (l) {
            var name = canonicalStatName(l[0]);
            var k = name + '|' + (l[2] ? 1 : 0);
            if (!totals.has(k)) totals.set(k, [name, 0, !!l[2]]);
            totals.get(k)[1] += l[1];
        });
    };
    var parts = {
        talents: computeTalentStatTotals(noble).lines,
        traits: computeNobleTraitStats(noble),
        level: typeof computeNobleLevelStats === 'function' ? computeNobleLevelStats(noble) : [],
        gear: typeof computeNobleGearStats === 'function' ? computeNobleGearStats(noble) : []
    };
    if (sources) Object.assign(sources, parts);
    add(parts.talents);
    add(parts.traits);
    add(parts.level);
    add(parts.gear);
    return Array.from(totals.values())
        .map(function (l) { return [l[0], Math.round(l[1] * 100) / 100, l[2]]; })
        .filter(function (l) { return l[1] !== 0; });
}

function nobleDetailsFmt(v, pct) {
    var n = pct ? v * 100 : v;
    n = Math.round(n * 10) / 10;
    return (n >= 0 ? '+' : '') + n.toLocaleString('en-US') + (pct ? '%' : '');
}

// Champion buff sections for an army: [{ name, sub, lines: [text], note }].
function computeArmyChampionBuffs(army) {
    var out = [];
    if (!army || !army.champions) return out;
    var byName = {};
    if (typeof ChampionCosts !== 'undefined') {
        for (var id in ChampionCosts) {
            var c = ChampionCosts[id];
            if (c && c.name && !byName[c.name]) byName[c.name] = id;
        }
    }
    var inv = {};
    try { inv = JSON.parse(localStorage['ChampionInventory'] || '{}') || {}; } catch (e) { inv = {}; }
    (typeof ARMY_CHAMP_SLOTS !== 'undefined' ? ARMY_CHAMP_SLOTS : ['Level25', 'Level40', 'Level60', 'Level80']).forEach(function (slot) {
        var name = army.champions[slot];
        if (!name) return;
        var id = byName[name] || (typeof canonicalChampionName === 'function' ? byName[canonicalChampionName(name)] : null);
        var det = id && typeof ChampionDetails !== 'undefined' ? ChampionDetails[id] : null;
        var mine = id ? inv[id] : null;
        var rank = mine ? (parseInt(mine.rank, 10) || 0) : 0;
        var level = mine ? (parseInt(mine.level, 10) || 0) : 0;
        var sec = { name: name, sub: mine ? 'Lv ' + (level || 1) + ' · Rank ' + rank : '', lines: [], note: '' };
        if (!det) {
            sec.note = 'No buff data for this champion.';
            out.push(sec);
            return;
        }
        if (!mine) sec.note = 'Add this champion in Champion Inventory to see its amounts.';
        (det.passives || []).forEach(function (p) {
            if (!mine) { sec.lines.push(p.name + ': ' + p.desc); return; }
            if (rank < p.unlock) return;
            var v = p.amounts[Math.min(rank - p.unlock, p.amounts.length - 1)];
            if (v == null) return;
            sec.lines.push(p.name + ': ' + nobleDetailsFmt(v, p.pct));
        });
        (det.levels || []).forEach(function (b) {
            if (!mine) { sec.lines.push(b.name + ': ' + b.desc); return; }
            var v = b.amounts[Math.min(Math.max(level, 1), b.amounts.length) - 1];
            if (v == null) return;
            sec.lines.push(b.name + ': ' + nobleDetailsFmt(v, b.pct));
        });
        if (mine && !sec.lines.length) sec.note = 'No passives unlocked yet.';
        out.push(sec);
    });
    return out;
}

// Banner buff sections for an army (slots the commander's level opens).
function computeArmyBannerBuffs(army, noble) {
    var out = [];
    if (!army || !army.banners) return out;
    var level = parseInt(noble && noble.Level, 10) || 1;
    [['Level45', 45], ['Level100', 100]].forEach(function (s) {
        var b = army.banners[s[0]];
        if (!b || !b.Type || level < s[1]) return;
        var type = typeof canonicalBannerName === 'function' ? canonicalBannerName(b.Type) : b.Type;
        var info = typeof Banners !== 'undefined' ? Banners[type] : null;
        // The banner's stats at its saved level (default: its top level),
        // from the Blacksmith Planner's data, then its description.
        var rec = typeof armyBannerRecord === 'function' ? armyBannerRecord(type) : null;
        var lv = rec && typeof armyBannerLevel === 'function' ? armyBannerLevel(b, rec) : null;
        var lines = rec ? armyBannerStatLines(rec, lv).map(function (x) { return x.text; }) : [];
        if (info && info.Desc) lines.push(info.Desc);
        var sub = [(info && info.Tier) || b.Tier || '', lv ? 'Lv ' + lv + ' / ' + rec.lv.length : ''].filter(Boolean).join(' · ');
        out.push({ name: type, sub: sub, lines: lines, note: info ? '' : 'No description for this banner.' });
    });
    return out;
}

function showNobleDetailsStats(noble, army) {
    var old = document.getElementById('nobleDetailsStats');
    if (old) old.remove();
    var overlay = document.createElement('div');
    overlay.id = 'nobleDetailsStats';
    overlay.className = 'nobleDetailsStatsOverlay';
    var panel = document.createElement('div');
    panel.className = 'nobleDetailsStatsPanel';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'nobleDetailsStatsClose';
    close.textContent = '✕';
    close.setAttribute('aria-label', 'Close');
    close.onclick = function () { overlay.remove(); };
    var title = document.createElement('div');
    title.className = 'nobleDetailsStatsTitle';
    title.textContent = (noble.Name || 'Noble') + ' — Stats';
    var body = document.createElement('div');
    body.innerHTML = '<div class="talentStatsEmpty">Loading&hellip;</div>';
    panel.appendChild(close);
    panel.appendChild(title);
    panel.appendChild(body);
    overlay.appendChild(panel);
    overlay.addEventListener('click', function (ev) { if (ev.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);

    var theArmy = army || nobleCommandedArmy(noble);
    var pending = 1;
    var done = function () { if (--pending === 0) render(); };
    if (typeof nobleGearData === 'function') { pending++; nobleGearData(function () { done(); }); }
    // Banner stats come from the Blacksmith Planner's item data.
    if (theArmy && theArmy.banners && (theArmy.banners.Level45 || theArmy.banners.Level100) && typeof armyGearData === 'function') {
        pending++;
        armyGearData(function () { done(); });
    }
    if (theArmy && theArmy.champions && Object.keys(theArmy.champions).some(function (s) { return theArmy.champions[s]; })) {
        pending += 2;
        nobleDetailsLoadScript('scripties/championCosts.js?v=7', 'ChampionCosts', done);
        nobleDetailsLoadScript('scripties/championDetails.js?v=3', 'ChampionDetails', done);
    }
    done();

    // Each section is a collapsed expander (Parrot6, 2026-12-13): tap
    // the header to open it.
    function section(label, cls) {
        var h = document.createElement('button');
        h.type = 'button';
        h.className = 'nobleDetailsStatsHeader nobleDetailsStatsToggle';
        h.setAttribute('aria-expanded', 'false');
        var t = document.createElement('span');
        t.textContent = label;
        var chev = document.createElement('span');
        chev.className = 'upgradeExpanderChevron';
        chev.textContent = '▸';
        h.appendChild(t);
        h.appendChild(chev);
        body.appendChild(h);
        var box = document.createElement('div');
        box.className = 'nobleDetailsStatsSection ' + (cls || '');
        box.style.display = 'none';
        h.onclick = function () {
            var open = box.style.display === 'none';
            box.style.display = open ? '' : 'none';
            chev.textContent = open ? '▾' : '▸';
            h.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        body.appendChild(box);
        return box;
    }
    function lineEl(text, cls) {
        var d = document.createElement('div');
        d.className = cls || 'talentStatsLine';
        d.textContent = text;
        return d;
    }
    function groups(box, list, emptyText) {
        if (!list.length) { box.appendChild(lineEl(emptyText, 'talentStatsEmpty')); return; }
        list.forEach(function (g) {
            var head = document.createElement('div');
            head.className = 'nobleDetailsStatsGroup';
            head.textContent = g.name + (g.sub ? ' · ' + g.sub : '');
            box.appendChild(head);
            g.lines.forEach(function (t) { box.appendChild(lineEl(t)); });
            if (g.note) box.appendChild(lineEl(g.note, 'talentStatsEmpty'));
        });
    }
    function render() {
        if (!overlay.parentNode) return;
        body.innerHTML = '';
        var nb = section('Noble Bonuses', 'nobleDetailsStatsNoble');
        var parts = {};
        var lines = computeNobleCombinedStats(noble, parts);
        if (!lines.length) nb.appendChild(lineEl('No bonuses yet.', 'talentStatsEmpty'));
        lines.forEach(function (l) { nb.appendChild(nobleStatPreviewRow(l)); });
        // Where they come from: talents, traits, level and gear.
        var nbs = section('Noble Bonuses by Source', 'nobleDetailsStatsNobleSources');
        [['Talents', parts.talents], ['Traits', parts.traits], ['Level', parts.level], ['Gear', parts.gear]].forEach(function (p) {
            var head = document.createElement('div');
            head.className = 'nobleDetailsStatsGroup';
            head.textContent = p[0];
            nbs.appendChild(head);
            var ls = (p[1] || []).filter(function (l) { return l[1] !== 0; });
            if (!ls.length) nbs.appendChild(lineEl('None.', 'talentStatsEmpty'));
            ls.forEach(function (l) { nbs.appendChild(nobleStatPreviewRow(l)); });
        });
        var cb = section('Champion Buffs', 'nobleDetailsStatsChampions');
        var bb = section('Banner Buffs', 'nobleDetailsStatsBanners');
        if (!theArmy) {
            cb.appendChild(lineEl('This noble doesn\'t command an army.', 'talentStatsEmpty'));
            bb.appendChild(lineEl('This noble doesn\'t command an army.', 'talentStatsEmpty'));
            return;
        }
        groups(cb, computeArmyChampionBuffs(theArmy), 'No champions in this army.');
        groups(bb, computeArmyBannerBuffs(theArmy, noble), 'No banners in this army.');
    }
}

function SetSelectedSuitor(noble) {
    SelectedSuitor = noble;
    if (noble) {
        if (!nobleView.rankCategory) nobleView.rankCategory = "Combat";
        nobleView.rankSub = "None";
        nobleView.compareAll = false;
    } else {
        nobleView.rankCategory = null;
        nobleView.rankSub = "None";
        nobleView.compareAll = false;
    }
    drawNobles();
}

function createButtonHolder(label, selected = false) {
    var buttonBarSection3 = document.createElement('div');
    buttonBarSection3.classList = "col-auto g-0 mt-auto mt-sm-0 buttonHolder"
    var buttonBarSection3Label = document.createElement('div');
    buttonBarSection3Label.classList = "col-12 text-center buttonHolderLabel" + (selected == true ? " selected" : "");
    buttonBarSection3Label.innerText = label;
    var buttowHolderRow = document.createElement('div');
    buttowHolderRow.classList = "row g-0 thisNobleButtonHolder";
    buttonBarSection3.appendChild(buttonBarSection3Label);
    buttonBarSection3.appendChild(buttowHolderRow);
    buttonBarSection3.onmouseenter = () => { buttonBarSection3.classList.add("hover"); };
    buttonBarSection3.onmouseleave = () => { buttonBarSection3.classList.remove("hover"); };
    return {
        "holder": buttonBarSection3,
        "buttonHolderRow": buttowHolderRow
    }
}

function saveNoble() {
    var name = document.getElementById('SaveNobleName').value;
    if (name == '') {
        alert('Name your noble first!');
        return;
    }
    if (Nobles[name] !== undefined) {
        if (!confirm("Do you want to overwrite " + name + "?")) return;
    }
    var inheretedCopy = {};
    var innateCopy = {};
    for (key in InheretedTraitPool) {
        var copy = InheretedTraitPool[key].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); });
        inheretedCopy[copy.ID] = copy;
    }
    for (key in InnateTraitPool) {
        var copy = InnateTraitPool[key].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); });
        innateCopy[copy.ID] = copy;
    }

    // Level: the edited noble's carried level (screenshot badge
    // read or roster level) wins, then the existing noble's,
    // then the new-noble default. Never reset an existing
    // noble to 1 just for saving it in the builder.
    var carriedLevel = (window._builderNobleLevel && window._builderNobleLevel.name === name)
        ? window._builderNobleLevel.level : null;
    Nobles[name] = new Noble(name, document.getElementById('nobleTierSelector').value, inheretedCopy, innateCopy, document.getElementById('roleTypeSelector').value,
        carriedLevel != null ? carriedLevel : (Nobles[name]?.Level ?? 1),
        false, Nobles[name]?.UUID ?? null, Nobles[name]?.OnlineTags ?? {}, null, Nobles[name]?.Gender ?? null)
    window._builderNobleLevel = null;
    editingNobleName = null;
    setAvailableNobleName();
    saveState();
    initializeTraitScreen();
}

function setAvailableNobleName() {
    // While a noble is loaded in the builder for editing, never stomp the
    // name field with a fresh suggestion — screen refreshes (including
    // cloud-sync refreshes) run this and silently renamed the noble being
    // edited to the next free Android<N>.
    if (editingNobleName) return;
    for (var i = 1; i < 100; i++) {
        var name = 'Android' + i;
        if (Nobles[name] == null) {
            document.getElementById('SaveNobleName').value = name;
            break;
        }
    }
}

function reloadTraits(thisNoble) {

    for (it in thisNoble.InheretedTraits) {
        thisNoble.InheretedTraits[it] = TraitList[it].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); }, thisNoble.InheretedTraits[it].MythicTier);
    }
    for (inn in thisNoble.InnateTraits) {
        thisNoble.InnateTraits[inn] = TraitList[inn].copy(x => { previewTraitBox(x); }, x => { hideNoblePreviewCard(x); }, thisNoble.InnateTraits[inn].MythicTier);
    }
}

var SelectedNoble = null;
var editingNobleName = null;
function select(obc) {
    for (key in Nobles) {
        Nobles[key].SetSelected(false);
    }
    obc.SetSelected(true);
    SelectedNoble = obc;
}

var SelectedSuitor = null;
function selectSuitor(obc) {
    SelectedSuitor = obc;
}

function editNoble(obc) {
    initializeTraitScreen(obc.Role);
    editingNobleName = obc.Name;
    // The builder has no level input, so the level of the noble
    // being edited (roster noble, or the screenshot badge read)
    // rides along to Save Noble — it used to be dropped for a
    // hardcoded level 1 on every builder save.
    window._builderNobleLevel = (obc.Level != null && obc.Level > 0)
        ? { name: obc.Name, level: obc.Level } : null;

    document.getElementById('innateContainer').parentElement.onclick();
    for (key in obc.InnateTraits) {
        TraitList[key].TraitCardHTML.onclick();
        TraitList[key].TraitCardHTML.onclick();
    }

    document.getElementById('inheretedContainer').parentElement.onclick();
    for (key in obc.InheretedTraits) {
        TraitList[key].TraitCardHTML.onclick();
        TraitList[key].TraitCardHTML.onclick();
    }
    window.location.href = BaseUrl("#icons");
    document.getElementById('SaveNobleName').value = obc.Name;
    document.getElementById('roleTypeSelector').value = obc.Role;
    document.getElementById('nobleTierSelector').value = obc.Tier;
}
function deleteNoble(noble) {
    if (noble.OnlineTags["Online"] == true) {
        delistNoble(noble);
    }
    // Record the deletion intent explicitly: cloud sync tombstones are
    // derived only from these journal entries, never from a noble merely
    // being absent locally (an absent roster can mean a failed load).
    if (window.kmSync && noble.UUID) kmSync.noteLocalDeletion(noble.UUID);
    delete Nobles[noble.Name];
    saveState(true);
    initializeNoblesScreen();
}

var SelectedXX = null;
var SelectedXY = null;
function selectSimulate(noble) {
    if (noble == SelectedXX) {
        if (SelectedXY) {
            SelectedXX = SelectedXY;
        } else {
            SelectedXX = null;
        }
        SelectedXY = null;
    } else if (noble == SelectedXY) {
        SelectedXY = null;
    } else {
        if (SelectedXX && SelectedXY) {
            SelectedXX = SelectedXY;
            SelectedXY = noble;
        } else if (SelectedXX) {
            SelectedXY = noble;
        } else {
            SelectedXX = noble;
        }
    }
    saveState();
    refreshNobles();
}
function selectGender(noble) {
    if (noble.Gender) {
        switch (noble.Gender) {
            case "Female":
                noble.Gender = null;
                break;
            case "Male":
                noble.Gender = "Female";
                break;
        }
    } else {
        noble.Gender = "Male";
    }
    saveState();
    refreshNobles();
}
var compactSelectedNobleName = null;
function noblesCompactEnabled() {
    return localStorage.getItem('NoblesCompactView') !== 'false';
}
function setNoblesCompactEnabled(on) {
    localStorage.setItem('NoblesCompactView', on ? 'true' : 'false');
    if (!on) compactSelectedNobleName = null;
    applyNoblesCompact();
    if (window.kmSync && kmSync.notifyDirty) kmSync.notifyDirty();
}
function applyNoblesCompact() {
    var holder = document.getElementById('NobleHolder');
    if (holder) holder.classList.toggle('noblesCompact', noblesCompactEnabled());
}
function toggleNoblesSettings() {
    var pop = document.getElementById('noblesSettingsPop');
    if (!pop) return;
    var opening = pop.style.display !== 'block';
    pop.style.display = opening ? 'block' : 'none';
    if (opening) {
        var sw = document.getElementById('noblesCompactSwitch');
        if (sw) sw.checked = noblesCompactEnabled();
        // Sit just below the Settings button, constrained to the
        // viewport — the same anchored treatment as the other popups.
        anchorPopUnderButton(pop, document.getElementById('nobleSettingsBtn'));
    }
}
(function () {
    var holder = document.getElementById('NobleHolder');
    if (!holder) return;
    holder.addEventListener('click', function (e) {
        if (!noblesCompactEnabled()) return;
        // Compact tap-to-select belongs to the plain list only: ranked
        // displays (singles, pairs, suitor, compare all) render noble rows
        // too, and selecting there showed a stray green border, swallowed
        // the tap, and leaked the selection back into the plain list.
        if (nobleView.rankCategory != null) return;
        var row = e.target.closest('.nobleRow');
        if (!row || !holder.contains(row)) return;
        if (!row.classList.contains('selected')) {
            holder.querySelectorAll('.nobleRow.selected').forEach(r => r.classList.remove('selected'));
            row.classList.add('selected');
            compactSelectedNobleName = row.id.replace(/NobleRow$/, '');
            e.stopPropagation();
            e.preventDefault();
        } else if (!e.target.closest('button, a, select, input, textarea, label, .traitIconHolder')) {
            row.classList.remove('selected');
            compactSelectedNobleName = null;
            e.stopPropagation();
            e.preventDefault();
        }
    }, true);
})();

function refreshNobles() {
    for (key in Nobles) {
        Nobles[key].nobleHtmlBuilder();
    }
    initializeNoblesScreen();
    applyNoblesCompact();
}

function makeNobleShareButton(noble) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'px-1 selectBtn';
    b.title = 'Share to Discord';
    b.setAttribute('aria-label', 'Share ' + noble.Name + ' to Discord');
    b.innerHTML = '<i class="bi bi-send"></i>';
    b.onclick = function (e) { e.stopPropagation(); showShareNobleDiscord(noble); };
    return b;
}
function showShareNobleDiscord(targetNoble) {
    // One pop-up for every share: alliance channels, then your own
    // webhooks (scripties/discordShare.js). A combo box picks what
    // to share: Noble Only (default), or Noble/Equipment/Stats
    // (equipment plus the full Stats box and Breakdown sections).
    // Last choice remembered; the old Compact/Full details values
    // migrate to Noble Only / Noble/Equipment/Stats.
    var name = targetNoble.Name;
    if (typeof nobleGearData === 'function') nobleGearData(null);
    var detail = 'nobleOnly';
    try {
        var savedDetail = localStorage.getItem('KmNobleShareDetail');
        if (savedDetail === 'full' || savedDetail === 'nobleEquipmentStats') detail = 'nobleEquipmentStats';
    } catch (e) { }
    showKmShareDiscord({
        kind: 'nobles',
        title: name,
        showMessage: false,
        message: Nobles[name] ? kmNobleShareText(Nobles[name], detail === 'nobleEquipmentStats') : '',
        detailSelect: {
            options: [
                { value: 'nobleOnly', label: 'Noble Only' },
                { value: 'nobleEquipmentStats', label: 'Noble/Equipment/Stats' }
            ],
            value: detail,
            onChange: function (value) {
                detail = value;
                try { localStorage.setItem('KmNobleShareDetail', value); } catch (e) { }
                if (typeof nobleGearData === 'function') nobleGearData(null);
                return Nobles[name] ? kmNobleShareText(Nobles[name], value === 'nobleEquipmentStats') : '';
            }
        },
        send: function (target, optionalMessage, optionalTitle) {
            return printNobleToDiscord(name, target, optionalMessage, optionalTitle,
                detail === 'nobleEquipmentStats');
        }
    });
}
function printNobleToDiscord(noble, targetWebhook, optionalMessage, optionalTitle, full) {
    // Drawn straight onto a canvas (kmShareImages.js) like the base
    // share, not photographed from the page: the same card on every
    // phone, whatever the screen width. Noble/Equipment/Stats adds
    // the equipment tile and styled stats panels to the picture, so
    // its message is just the header line (no written-out stats).
    var n = typeof Nobles !== 'undefined' ? Nobles[noble] : null;
    if (!n) return Promise.reject(new Error('Could not find ' + noble + '.'));
    return kmDrawNobleCanvas(n, full).then(function (canvas) {
        return kmCanvasToDiscord(canvas, targetWebhook, optionalMessage, optionalTitle);
    });
}

function calculateBestMate(targetNoble) {
    var usedTraits = {};
    var bestMateRole = document.getElementById('createBestPartnerTraitCatagory').value;
    var bestMateSubFilter = document.getElementById('createBestPartnerTraitSubCatagory').value;
    var AllTraitList = buildTraitCopy();
    var availableTraits = buildTraitCopy();
    for (var key in targetNoble.InheretedTraits) {
        usedTraits[key] = targetNoble.InheretedTraits[key];
        delete availableTraits[key];
    }
    for (var key in targetNoble.InnateTraits) {
        usedTraits[key] = targetNoble.InnateTraits[key];
        delete availableTraits[key];
    }

    var usedTraitsScores = getBestTrait(usedTraits, bestMateRole, bestMateSubFilter);
    var usedTraitsScoresArray = [];
    for (var key in usedTraitsScores) {
        usedTraitsScoresArray.push(usedTraitsScores[key]);
    }
    usedTraitsScoresArray.sort(function (a, b) {
        return b[Object.keys(b)[0]] - a[Object.keys(a)[0]];
    });

    var unusedTraits = getBestTrait(availableTraits, bestMateRole, bestMateSubFilter);
    var unusedTraitsArray = [];
    for (var key in unusedTraits) {
        unusedTraitsArray.push(unusedTraits[key]);
    }
    unusedTraitsArray.sort(function (a, b) {
        return b[Object.keys(b)[0]] - a[Object.keys(a)[0]];
    });

    var targetNobleNumTraits = $('#createBestPartnerTraitNumber').val();
    var maxInheretedChance = [];
    var maxInheretedChanceScore = 0;
    var count = 0;
    var resultHolder = document.getElementById('calculateBestMateResult');
    resultHolder.innerHTML = "";

    var calculateChoice = $('#createBestPartnerTraitStrategy').val();
    switch (calculateChoice) {
        case "MaxCount":
            for (var index in unusedTraitsArray) {
                if (AllTraitList[Object.keys(unusedTraitsArray[index])[0]].Catagory.includes('Other')) continue;
                if (traitIsNonInheritable(Object.keys(unusedTraitsArray[index])[0], AllTraitList[Object.keys(unusedTraitsArray[index])[0]])) continue; // Special never a mate trait
                count++;
                maxInheretedChance.push(unusedTraitsArray[index]);
                maxInheretedChanceScore += unusedTraitsArray[index][Object.keys(unusedTraitsArray[index])[0]];
                AllTraitList[Object.keys(unusedTraitsArray[index])[0]].copy().DrawTrait(resultHolder);
                if (count >= targetNobleNumTraits) {
                    return maxInheretedChance;
                }
            }
            break;
        case "AvgScore":
            var usedTraitsIndex = 0;
            for (var index in unusedTraitsArray) {
                if (AllTraitList[Object.keys(unusedTraitsArray[index])[0]].Catagory.includes('Other')) continue;
                if (traitIsNonInheritable(Object.keys(unusedTraitsArray[index])[0], AllTraitList[Object.keys(unusedTraitsArray[index])[0]])) continue; // Special never a mate trait
                count++;
                if (unusedTraitsArray[index][Object.keys(unusedTraitsArray[index])[0]] < (usedTraitsScoresArray[usedTraitsIndex][Object.keys(usedTraitsScoresArray[usedTraitsIndex])[0]] / 2)) {
                    maxInheretedChance.push(usedTraitsScoresArray[usedTraitsIndex]);
                    maxInheretedChanceScore += usedTraitsScoresArray[usedTraitsIndex][Object.keys(usedTraitsScoresArray[usedTraitsIndex])[0]];
                    AllTraitList[Object.keys(usedTraitsScoresArray[usedTraitsIndex])[0]].copy().DrawTrait(resultHolder);
                    usedTraitsIndex++;
                } else {
                    maxInheretedChance.push(unusedTraitsArray[index]);
                    maxInheretedChanceScore += unusedTraitsArray[index][Object.keys(unusedTraitsArray[index])[0]];
                    AllTraitList[Object.keys(unusedTraitsArray[index])[0]].copy().DrawTrait(resultHolder);
                }

                if (count >= targetNobleNumTraits) {
                    return maxInheretedChance;
                }
            }
            break;
    }
}


// ---------------------------------------------------------------------------
// Noble Roll Pool (v1.188; reworked v1.191; Free/Gold toggle v1.195):
// the traits THIS noble can roll when it gains a new trait — the pools
// for its own role x quality from the same breeding dataset the wiki's
// Breeding Pools section renders (loaded on demand with the splash-safe
// registration check). v1.191 (Matthew): traits the noble ALREADY HAS
// are excluded, and the remaining chances are renormalized with the
// owned traits' tickets removed from both sub-tables — recomputed
// through the branch derivation (50/50 role-vs-generic branch,
// ticket-weighted pick in the chosen sub-table) from the dataset's
// per-entry role/generic ticket split (entry[4]/entry[5]). Display is
// an icon grid like the game's Traits popup: icon in its rarity frame,
// % below, no names. v1.195 (Matthew): a Free / Gold toggle — Free is
// the free-roll pool (the default, exactly the v1.191 view); Gold is
// the paid reroll pool (Trait Reroll Coin rolls), given the same
// exclusion + renormalization treatment from the paid sub-tables.

// The noble's roll pool as a panel (the Details window's Rolls tab):
// fills `host` once the breeding pool data is loaded. Before v1.362 this
// was its own popup behind a "Roll Pool" button.
function buildNobleRollPoolInto(host, noble) {
    host.innerHTML = '<div class="nobleRollsNote">Loading the roll pool&hellip;</div>';
    if (!noble || typeof multiSimEnsurePoolData !== 'function') {
        host.innerHTML = '<div class="nobleRollsNote">No roll pool data for this noble.</div>';
        return;
    }
    multiSimEnsurePoolData(function (ok) {
        if (!ok) { host.innerHTML = '<div class="nobleRollsNote">Could not load the breeding pool data. Try again in a moment.</div>'; return; }
        var roleRec = multiSimPoolRoleFor(noble);
        var qualityIdx = multiSimPoolQualityIndex[noble.Tier];
        if (!roleRec || qualityIdx === undefined) {
            host.innerHTML = '<div class="nobleRollsNote">No roll pool data for this noble\'s role and quality.</div>';
            return;
        }
        host.innerHTML = '';
        host.appendChild(buildNobleRollPoolPanel(noble, roleRec, qualityIdx));
    });
}

function buildNobleRollPoolPanel(noble, roleRec, qualityIdx) {
    var traits = (typeof WikiBreedTraits !== 'undefined' && WikiBreedTraits) || [];
    var qnames = (typeof WikiBreedQualities !== 'undefined' && WikiBreedQualities)
        || ['Runt', 'Normal', 'Impressive', 'Exceptional', 'Legendary', 'Mythical'];
    // Traits this noble already has (inherited + innate, either stored
    // shape), keyed the dataset way (lowercase name | level, where the
    // dataset level is the app tier + 1 — the same key the pool builder
    // uses). An owned trait leaves the pool AND its tickets leave both
    // sub-table totals, so the remaining chances renormalize. The same
    // owned set applies to both the Free and the Gold pool.
    var ownedKeys = {};
    multiSimPoolEntriesOf(noble).forEach(function (e) {
        if (e.name != null && e.tier != null) ownedKeys[e.name.toLowerCase() + '|' + (e.tier + 1)] = true;
    });
    var panel = document.createElement('div');
    panel.className = 'nobleRollsPanel';
    var title = document.createElement('div');
    title.style.cssText = 'font-size:16px;font-weight:700;';
    title.textContent = roleRec.n + ' · ' + qnames[qualityIdx] + ' Roll Pool';
    panel.appendChild(title);
    var sub = document.createElement('div');
    sub.style.cssText = 'font-size:12px;opacity:0.85;margin:4px 0 10px;';
    sub.textContent = 'The traits this noble can still roll when it gains a new trait. Traits it already has are left out, and the odds are recalculated without them.';
    panel.appendChild(sub);
    // Free / Gold toggle (v1.195): Free = free rolls, Gold = gold rolls
    // (the paid reroll pool). Same exclusion + renormalization either way.
    var toggleRow = document.createElement('div');
    toggleRow.style.cssText = 'display:flex;gap:8px;margin:0 0 12px;';
    var freeBtn = document.createElement('button');
    freeBtn.type = 'button';
    freeBtn.textContent = 'Free';
    freeBtn.className = 'nobleRollPoolToggleBtn';
    freeBtn.setAttribute('data-rollpool-kind', 'free');
    var goldBtn = document.createElement('button');
    goldBtn.type = 'button';
    goldBtn.textContent = 'Gold';
    goldBtn.className = 'nobleRollPoolToggleBtn';
    goldBtn.setAttribute('data-rollpool-kind', 'gold');
    toggleRow.appendChild(freeBtn);
    toggleRow.appendChild(goldBtn);
    panel.appendChild(toggleRow);
    var body = document.createElement('div');
    body.className = 'nobleRollPoolBody';
    panel.appendChild(body);
    function styleToggle(activeKind) {
        [freeBtn, goldBtn].forEach(function (b) {
            var active = b.getAttribute('data-rollpool-kind') === activeKind;
            b.style.cssText = 'flex:1;padding:7px 0;font-size:14px;font-weight:700;border-radius:8px;cursor:pointer;'
                + (active
                    ? 'background:#3d5a80;color:#fff;border:1px solid #7fa8d9;'
                    : 'background:#101f38;color:#9db8d6;border:1px solid #2c4562;');
        });
    }
    function renderPool(kind) {
        body.innerHTML = '';
        var entries = (kind === 'gold'
            ? (roleRec.p && roleRec.p[qualityIdx])
            : (roleRec.f && roleRec.f[qualityIdx])) || [];
        var roleTotal = 0, genTotal = 0, ownedRole = 0, ownedGen = 0;
        entries.forEach(function (en) { roleTotal += en[4] || 0; genTotal += en[5] || 0; });
        var remaining = [];
        entries.forEach(function (en) {
            var t = traits[en[0]] || ['?', null, ''];
            if (ownedKeys[multiSimPoolDatasetKey(t[0])]) { ownedRole += en[4] || 0; ownedGen += en[5] || 0; return; }
            remaining.push(en);
        });
        var roleLeft = roleTotal - ownedRole, genLeft = genTotal - ownedGen;
        var cells = remaining.map(function (en) {
            var pct = (roleLeft > 0 ? 0.5 * (en[4] || 0) / roleLeft * 100 : 0)
                + (genLeft > 0 ? 0.5 * (en[5] || 0) / genLeft * 100 : 0);
            return { en: en, pct: pct };
        });
        cells.sort(function (a, b) { return b.pct - a.pct; });
        if (!cells.length) {
            var none = document.createElement('div');
            none.textContent = entries.length ? 'No traits left to roll' : 'No traits roll from this pool.';
            body.appendChild(none);
            return;
        }
        // Icon grid like the game's Traits popup: the trait icon in its
        // rarity frame (the app's traitIcon / TraitTier classes), the
        // recalculated % below it, sorted by % descending. No names in
        // the grid — the name rides on the cell's tooltip.
        var grid = document.createElement('div');
        grid.setAttribute('data-rollpool-grid', kind);
        grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px 10px;justify-content:center;';
        cells.forEach(function (c) {
            var en = c.en;
            var t = traits[en[0]] || ['?', null, ''];
            var cell = document.createElement('div');
            cell.setAttribute('data-rollpool-trait', t[0]);
            cell.setAttribute('data-rollpool-pct', c.pct.toFixed(2));
            cell.title = t[0];
            cell.style.cssText = 'width:68px;text-align:center;';
            if (t[1]) {
                var img = document.createElement('img');
                img.src = t[1];
                img.alt = t[0];
                img.className = 'traitIcon TraitTier' + (en[1] - 2);
                cell.appendChild(img);
            } else {
                var tile = document.createElement('div');
                tile.className = 'traitIcon TraitTier' + (en[1] - 2);
                tile.style.cssText = 'display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;background:#16283f;box-sizing:border-box;';
                tile.textContent = (t[0] || '?').charAt(0);
                cell.appendChild(tile);
            }
            var pctEl = document.createElement('div');
            pctEl.style.cssText = 'font-size:12.5px;margin-top:3px;color:#fff;';
            pctEl.textContent = c.pct.toFixed(2) + '%';
            cell.appendChild(pctEl);
            grid.appendChild(cell);
        });
        body.appendChild(grid);
    }
    freeBtn.onclick = function () { styleToggle('free'); renderPool('free'); };
    goldBtn.onclick = function () { styleToggle('gold'); renderPool('gold'); };
    styleToggle('free');
    renderPool('free');
    return panel;
}

function showCreateBestPartner(targetNoble) {
    $('#createBestPartnerPopup').show();
    var targetNoblePreview = document.getElementById('bestPartnerTargetNoble');
    targetNoblePreview.innerHTML = "";
    targetNoble.DrawNoble(targetNoblePreview, true);

    var usedTraits = {};
    for (var key in targetNoble.InheretedTraits) {
        usedTraits[key] = targetNoble.InheretedTraits[key];
    }
    for (var key in targetNoble.InnateTraits) {
        usedTraits[key] = targetNoble.InnateTraits[key];
    }

    var catagorySelect = document.getElementById('createBestPartnerTraitCatagory');
    catagorySelect.innerHTML = "";
    for (var key in Roles) {
        var option = document.createElement('option');
        option.value = key;
        option.innerHTML = key;
        catagorySelect.appendChild(option);
    }
    PopulateSubRoleSelector(catagorySelect.value, "createBestPartnerTraitSubCatagory");
    catagorySelect.onchange = () => {
        //*** Sub Catagory only show if exists *****/
        PopulateSubRoleSelector(catagorySelect.value, "createBestPartnerTraitSubCatagory");
    }
    $('#createBestPartnerTraitNumber').val(Object.keys(usedTraits).length)
    var bestMate = document.getElementById('calculateBestMateButton');
    bestMate.onclick = () => {
        calculateBestMate(targetNoble);
    }

    var resultHolder = document.getElementById('calculateBestMateResult');
    resultHolder.innerHTML = "";
}

function hideCreateBestPartner() {
    $('#createBestPartnerPopup').hide();
}