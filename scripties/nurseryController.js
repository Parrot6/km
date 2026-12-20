function initializeNurseryScreen() {
    // The pair previews are the shared breeder-pair control's slots
    // (see renderBreederPairSlot below), bound to the Nursery's own
    // SelectedXX / SelectedXY via NurseryPairControl.
    renderBreederPairSlot(NurseryPairControl, 'XX', document.getElementById('SelectedXXPreview'));
    renderBreederPairSlot(NurseryPairControl, 'XY', document.getElementById('SelectedXYPreview'));

    renderNurseryFilterPop();
    updateNurseryBarStates();

    /* var parentSelect = document.getElementById('selectedParents');
    parentSelect.innerHTML = "";
    var parentSelectOptions = document.createDocumentFragment();
    for(var key in RecordedBabyCouples){
        var thisOption = document.createElement('option');
        thisOption.innerHTML = key;
        thisOption.value = key;
        parentSelectOptions.appendChild(thisOption);
    }
    parentSelect.appendChild(parentSelectOptions);
    parentSelect.value = SelectedRecordBabyCouple;
    if(!recordBabyInitialized){
        parentSelect.oninput = (e) => {
            SelectedRecordBabyCouple = e.target.value;
                if(RecordedBabyCouples[SelectedRecordBabyCouple].XX != undefined){
                var XX = Nobles[RecordedBabyCouples[SelectedRecordBabyCouple].XX];
                var XY = Nobles[RecordedBabyCouples[SelectedRecordBabyCouple].XY];
            }
            SelectedXXOverride = XX;
            SelectedXYOverride = XY;
            initializeNurseryScreen();
        }
    }  */
   if(DoNotDisplayAnyBabies){
        summarizeBabies();
   } else {
        flattenBabies();
        drawBabies();
        summarizeBabies();
   }

    createBabyResultHeader('recordBabyHistoryTableHead', "Quality", "Legendary", "Exceptional", "Impressive", "Normal");
    populateRecordHistoryDatatable();
    drawBabies();
}
var SelectedXXOverride;
var SelectedXYOverride;
var fliterBabyBy = {
    "Show All": -1,
    "1 Inherited": 1,
    "2 Inherited": 2,
    "3 Inherited": 3,
    "4 Inherited": 4,
    "5 Inherited": 5,
    "6 Inherited": 6,
    "7 Inherited": 7,
    "8 Inherited": 8,
    "9 Inherited": 9,
    "10+ Inherited": 10,
    "Stats Only (Fast)": -2
}
var selectedFilterBabyBy = -2;
// Simulation model for baby generation, chosen in the Filter Babies
// popup: Classic (per-trait independent rolls at TraitInheretChance —
// the original engine, and the default) or Recorded (the
// Multi-Simulator's recorded model, reused via multiSimRecordedParent:
// per-parent independent rolls at the flat per-tier rates fitted to
// the recorded-babies table). The nursery engine is always
// Monte Carlo; only the model is selectable.
var nurserySimModel = 'classic'; // 'classic' | 'recorded'
// Effective-rate stats from the most recent Make Babies run, computed
// from the simulated babies themselves: for each parent trait entry,
// how often THAT ENTRY'S OWN roll succeeded (plus the average
// inherited count). The Stats popup averages these per parent entry
// (see summarizeBabies) — the same per-entry definition as the Record
// Babies rates, so a trait both parents carry counts as two entries
// at the model rate, not one trait at the two-roll combined chance.
var NurserySimStats = null;
var Babies = {};
var BabyCount = {};
var TotalBabies = 0;
const TraitInheretChance = 7.5;
var DoNotDisplayAnyBabies = true;

// Nursery filter popup (sticky bar): single-select chips mirroring the
// old combo box values. Default is Stats Only (Fast) — tally only, no
// baby cards are built or drawn until a display filter is picked.
var nurseryFilterOptions = [
    { label: 'All', value: -1 },
    { label: '1', value: 1 },
    { label: '2', value: 2 },
    { label: '3', value: 3 },
    { label: '4', value: 4 },
    { label: '5', value: 5 },
    { label: '6', value: 6 },
    { label: '7', value: 7 },
    { label: '8', value: 8 },
    { label: '9', value: 9 },
    { label: '10+', value: 10 },
    { label: 'Stats Only (Fast)', value: -2 }
];
function renderNurseryFilterPop() {
    var row = document.getElementById('nurseryFilterChips');
    if (!row) return;
    row.innerHTML = '';
    nurseryFilterOptions.forEach(function (opt) {
        row.appendChild(makeNobleChip(opt.label, selectedFilterBabyBy == opt.value, function () { setNurseryFilter(opt.value); }));
    });
    setResetBtnState('nurseryFilterResetBtn', selectedFilterBabyBy == -2);
    var modelSel = document.getElementById('nurseryModelSelect');
    if (modelSel) modelSel.value = nurserySimModel;
}
function setNurserySimModel(value) {
    nurserySimModel = value == 'recorded' ? 'recorded' : 'classic';
    renderNurseryFilterPop();
    updateNurseryBarStates();
}
function setNurseryFilter(value) {
    var wasStatsOnly = DoNotDisplayAnyBabies;
    selectedFilterBabyBy = value;
    DoNotDisplayAnyBabies = value == -2;
    if (DoNotDisplayAnyBabies && !wasStatsOnly) {
        // Entering Stats Only clears the drawn babies (the tally and the
        // baby objects are separate data; nothing converts between them).
        deleteBabies();
    } else {
        drawBabies();
    }
    renderNurseryFilterPop();
    updateNurseryBarStates();
}
function resetNurseryFilter() {
    setNurseryFilter(-2);
}
function toggleNurseryFilterPop() {
    var pop = document.getElementById('nurseryFilterPop');
    if (!pop) return;
    var opening = pop.style.display != 'block';
    if (opening) {
        renderNurseryFilterPop();
        hideBabySummaryPop();
    }
    pop.style.display = opening ? 'block' : 'none';
    if (opening) {
        // Sit just below the Filter button, constrained to the viewport
        // — the same anchored treatment as the Nobles Rank/Filter popups.
        anchorPopUnderButton(pop, document.getElementById('nurseryFilterBtn'));
    }
}
function updateNurseryBarStates() {
    var filterBtn = document.getElementById('nurseryFilterBtn');
    if (filterBtn) filterBtn.classList.toggle('nobleBtnActive', selectedFilterBabyBy != -2);
    updateNurseryResetState();
}

// The nursery Reset button clears results/stats/options but keeps
// the selected breeders (see resetNursery), so it greys out while
// there is nothing to clear — the pair alone is not resettable.
function nurseryIsDefault() {
    return Object.keys(Babies).length === 0
        && Object.keys(BabyCount).length === 0
        && Object.keys(NoVisibleBabyList).length === 0
        && selectedFilterBabyBy == -2
        && nurserySimModel == 'classic'
        && babyNumberInput.value === "";
}
function updateNurseryResetState() {
    setResetBtnState('deleteBabyButton', nurseryIsDefault());
}

var babyNumberInput = document.getElementById('makeBabyInput');
babyNumberInput.addEventListener('input', updateNurseryResetState);
// The parent trait entries a simulation run rolls over, per model —
// the denominator of the effective-rate stats. Classic: every
// inheritable (non-'Other') entry of both parents, exactly the set the
// classic loops roll. Recorded: the entries of the two per-parent
// recorded lists the model builder produces (its own roll universe).
function nurserySimEntryList(useRecorded) {
    var entries = [];
    if (useRecorded) {
        [SelectedXX, SelectedXY].forEach(function (n) {
            multiSimRecordedParent(n).forEach(function (e) {
                entries.push({ id: e.id, tier: e.tier });
            });
        });
        return entries;
    }
    [SelectedXX, SelectedXY].forEach(function (n) {
        [n.InheretedTraits, n.InnateTraits].forEach(function (list) {
            for (var id in list) {
                var t = list[id];
                if (t.Catagory && t.Catagory.includes('Other')) continue;
                if (traitIsNonInheritable(id, t)) continue; // Married (Special) never rolls
                entries.push({ id: id, tier: t.Tier });
            }
        });
    });
    return entries;
}
function makeBaby() {
    if (SelectedXX != null && SelectedXY != null) {
    } else {
        if(SelectedXX || SelectedXY){
            alert("Select a second parent on the nobles tab first!  Press [Simulate] on another noble!");

        } else {
            alert("Select two parents on the Nobles tab first! Press [Simulate] on two different nobles!");
        }
        return;
    }

    const loadingSpinner = document.createElement('div');
    loadingSpinner.className = 'loading-spinner';
    loadingSpinner.innerHTML = '<div class="spinner"></div>';
    document.body.appendChild(loadingSpinner);
    
    // Add CSS for the spinner if not already present
    if (!document.getElementById('spinner-styles')) {
        const style = document.createElement('style');
        style.id = 'spinner-styles';
        style.textContent = `
            .loading-spinner {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                gap: 12px;
                z-index: 9999;
            }
            .loading-spinner-label {
                color: #f3f3f3;
                font-size: 16px;
            }
            .spinner {
                width: 50px;
                height: 50px;
                border: 5px solid #f3f3f3;
                border-top: 5px solid #3498db;
                border-radius: 50%;
                animation: spin 1s linear infinite;
            }
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }

    // Remove spinner when processing is complete
    const removeSpinner = () => {
        const spinner = document.querySelector('.loading-spinner');
        if (spinner) {
            spinner.remove();
        }
    };
    
    setTimeout(() => {
        // Recorded needs no dataset load — its flat per-tier rates are
        // constants, so generation starts immediately either way.
        runGeneration(nurserySimModel == 'recorded');
    }, 10); // 10ms is enough to let the browser render the spinner

    function runGeneration(useRecorded) {
        var number = babyNumberInput.value;

        var mythicRate = {
            Mythic: 7,
            Legendary: 7000,
            Exceptional: 2500,
            Impressive: 500,
            Normal: 100
        }
        var legRate = {
            Mythic: 5,
            Legendary: 6500,
            Exceptional: 2500,
            Impressive: 1000,
            Normal: 100
        }
        var exceptionalRate = {
            Mythic: 3,
            Legendary: 2000,
            Exceptional: 6500,
            Impressive: 1500,
            Normal: 100
        }
        var impressiveRate = {
            Mythic: 3,
            Legendary: 500,
            Exceptional: 3000,
            Impressive: 6500,
            Normal: 100
        }
        var normalRate = {
            Mythic: 0,
            Legendary: 100,
            Exceptional: 1000,
            Impressive: 2500,
            Normal: 6500
        }
        
        var thisCouplesRate = {

        };
        switch(SelectedXX.Tier){
            case TierQuality.Mythic:
                for(key in mythicRate){
                    thisCouplesRate[key] = mythicRate[key];
                }
            break;
            case TierQuality.Legendary:
                for(key in legRate){
                    thisCouplesRate[key] = legRate[key];
                }
            break;
            case TierQuality.Exceptional:
                for(key in exceptionalRate){
                    thisCouplesRate[key] = exceptionalRate[key];
                }
            break;
            case TierQuality.Impressive:
                for(key in impressiveRate){
                    thisCouplesRate[key] = impressiveRate[key];
                }
            break;
            case TierQuality.Normal:
                for(key in normalRate){
                    thisCouplesRate[key] = normalRate[key];
                }
            break;
        }
        switch(SelectedXY.Tier){
            case TierQuality.Mythic:
                for(key in mythicRate){
                    thisCouplesRate[key] += mythicRate[key];
                }
            break;
            case TierQuality.Legendary:
                for(key in legRate){
                    thisCouplesRate[key] += legRate[key];
                }
            break;
            case TierQuality.Exceptional:
                for(key in exceptionalRate){
                    thisCouplesRate[key] += exceptionalRate[key];
                }
            break;
            case TierQuality.Impressive:
                for(key in impressiveRate){
                    thisCouplesRate[key] += impressiveRate[key];
                }
            break;
            case TierQuality.Normal:
                for(key in normalRate){
                    thisCouplesRate[key] += normalRate[key];
                }
            break;
        }
        for(key in thisCouplesRate){
            thisCouplesRate[key] = (thisCouplesRate[key] / 2);
        }

        // Recorded setup: each parent's trait entries with their
        // per-entry inherit chance (the flat per-tier recorded rates,
        // from multiSimRecordedParent), plus a lookup turning
        // inherited trait IDs back into baby trait objects.
        var recordedParents = null, traitById = null;
        if (useRecorded) {
            traitById = {};
            [SelectedXX, SelectedXY].forEach(function (n) {
                [n.InheretedTraits, n.InnateTraits].forEach(function (list) {
                    for (var tid in list) { if (!traitById[tid]) traitById[tid] = list[tid]; }
                });
            });
            recordedParents = [SelectedXX, SelectedXY].map(function (n) {
                return multiSimRecordedParent(n);
            });
        }
        // Effective-rate stats for this run (shown in the Stats popup).
        var simEntries = nurserySimEntryList(useRecorded);
        NurserySimStats = {
            model: useRecorded ? 'recorded' : 'classic',
            babies: 0,
            totalInherited: 0,
            entries: simEntries,
            hits: simEntries.map(function () { return 0; })
        };

        for (let i = 0; i < number; i++) {
            var babyInheretedTraits = []
            // Per-entry roll outcomes for the effective-rate stats,
            // aligned with simEntries: the loops below visit entries
            // in exactly nurserySimEntryList's order under both
            // models, so a running index maps each roll to its entry.
            // An entry is credited only when its OWN roll succeeds —
            // crediting by "baby carries the trait" would hand both
            // parents' entries the two-roll combined chance (~13% for
            // a shared Mythical) instead of the per-entry model rate.
            var entryRollHits = simEntries.map(function () { return false; });
            var entryIdx = 0;
            if (useRecorded) {
                recordedParents.forEach(function (entries) {
                    entries.forEach(function (e) {
                        if (Math.random() < e.p && traitById[e.id]) {
                            babyInheretedTraits[e.id] = traitById[e.id].copy();
                            entryRollHits[entryIdx] = true;
                        }
                        entryIdx++;
                    });
                });
            } else {
            for (key in SelectedXX.InheretedTraits) {
                if (SelectedXX.InheretedTraits[key].Catagory.includes('Other')) continue; // Other is non-inheretable catagory
                if (traitIsNonInheritable(key, SelectedXX.InheretedTraits[key])) continue; // Married (Special) never rolls
                let x = Math.random() * 10000; //100.00%
                if (x < (TraitInheretChance * 100)) {
                    babyInheretedTraits[key] = SelectedXX.InheretedTraits[key].copy();
                    entryRollHits[entryIdx] = true;
                }
                entryIdx++;
            }
            for (key in SelectedXX.InnateTraits) {
                if (SelectedXX.InnateTraits[key].Catagory.includes('Other')) continue;
                if (traitIsNonInheritable(key, SelectedXX.InnateTraits[key])) continue;
                let x = Math.random() * 10000; //100.00%
                if (x < (TraitInheretChance * 100)) {
                    babyInheretedTraits[key] = SelectedXX.InnateTraits[key].copy();
                    entryRollHits[entryIdx] = true;
                }
                entryIdx++;
            }
            for (key in SelectedXY.InheretedTraits) {
                if (SelectedXY.InheretedTraits[key].Catagory.includes('Other')) continue;
                if (traitIsNonInheritable(key, SelectedXY.InheretedTraits[key])) continue;
                let x = Math.random() * 10000; //100.00%
                if (x < (TraitInheretChance * 100)) {
                    babyInheretedTraits[key] = SelectedXY.InheretedTraits[key].copy();
                    entryRollHits[entryIdx] = true;
                }
                entryIdx++;
            }
            for (key in SelectedXY.InnateTraits) {
                if (SelectedXY.InnateTraits[key].Catagory.includes('Other')) continue;
                if (traitIsNonInheritable(key, SelectedXY.InnateTraits[key])) continue;
                let x = Math.random() * 10000; //100.00%
                if (x < (TraitInheretChance * 100)) {
                    babyInheretedTraits[key] = SelectedXY.InnateTraits[key].copy();
                    entryRollHits[entryIdx] = true;
                }
                entryIdx++;
            }
            }
            // Record this baby in the run's effective-rate stats.
            if (NurserySimStats) {
                NurserySimStats.babies++;
                NurserySimStats.totalInherited += Object.keys(babyInheretedTraits).length;
                entryRollHits.forEach(function (hit, ei) {
                    if (hit) NurserySimStats.hits[ei]++;
                });
            }

            let innateTraitCount = 2;
            var rolledTier = TierQuality.Normal;
            //Assumed Leg/Leg
            let x = Math.random() * 10000; //100.00%
    /*         var MythicRate = 7; // 0.07% for myth/myth 1/1500
            var LegendaryRate = 6500; // 65%
            var ExceptionalRate = 2500; // 20% 
            var ImpressiveRate = 1000; // 15%
            var NormalRate = 100; // 1% */
            var MythicRate = thisCouplesRate.Mythic; 
            var LegendaryRate =  thisCouplesRate.Legendary; 
            var ExceptionalRate =  thisCouplesRate.Exceptional;
            var ImpressiveRate = thisCouplesRate.Impressive;  
            var NormalRate = thisCouplesRate.Normal;  
            if (x <= MythicRate) {
                rolledTier = TierQuality.Mythic;
                innateTraitCount = 4;
            } else if (x <= LegendaryRate + MythicRate) {//63.5% legendary
                rolledTier = TierQuality.Legendary;
                innateTraitCount = 3;
            } else if (x <= ExceptionalRate + LegendaryRate + MythicRate) {//20% Exceptional
                rolledTier = TierQuality.Exceptional;
                innateTraitCount = 3;
            } else if (x <= ImpressiveRate + ExceptionalRate + LegendaryRate + MythicRate) {//15% impressive
                rolledTier = TierQuality.Impressive;
                innateTraitCount = 2;
            } else if (x <= NormalRate + ImpressiveRate + ExceptionalRate + LegendaryRate + MythicRate) { //1% chance normal
                    rolledTier = TierQuality.Normal;
                    innateTraitCount = 2;
            }
                    
                        
            if (DoNotDisplayAnyBabies) {
                if(!NoVisibleBabyList[Object.keys(babyInheretedTraits).length]){
                    NoVisibleBabyList[Object.keys(babyInheretedTraits).length] = 1;
                } else {
                    NoVisibleBabyList[Object.keys(babyInheretedTraits).length] += 1;
                }
                continue;
            }               
            var name = makeRandomBabyName();
            Babies[name] = new Noble(name, rolledTier, babyInheretedTraits, null, null, 0);
            Babies[name].Duplicates = 1;
        }

        initializeNurseryScreen();
        removeSpinner();
        // Generation finished: open the baby Stats popup automatically.
        // If it is already open, leave it exactly as it is.
        var summaryHolder = document.getElementById('babySummaryHolder');
        if (summaryHolder && summaryHolder.style.display == 'none') {
            showBabySummaryPop();
        }
    }
}

function drawBabies() {
    var holder = document.getElementById('babyNobleHolder');
    if (Object.keys(Babies).length === 0) {
        if (DoNotDisplayAnyBabies) {
            holder.innerHTML = '<h6 class="text-center my-auto" style="color: lightgreen">No babies will be simulated with "Stats Only" filter turned on.</h6>'
        } else {
            holder.innerHTML = '<h6 class="text-center my-auto" style="color: lightgreen">Select nobles to breed on the Nobles Tab!<br> (Simulate Button)</h1>'
        }
    } else {
        holder.innerHTML = ""
    }

    TotalBabies = 0;
    for (keys in Babies) {
        TotalBabies += (Babies[keys].Duplicates ?? 1);
    }

    var printedAlready = {};
    var fragment = document.createDocumentFragment();
    while (Object.keys(printedAlready).length < Object.keys(Babies).length) {
        var largestCount = 0;
        var printThis = "null";
        for (baby in Babies) {
            if (printedAlready[baby] == undefined) {
                if (Babies[baby].Duplicates > largestCount) {
                    largestCount = Babies[baby].Duplicates;
                    printThis = baby;
                }
            }
        }
        printBaby(printThis);
        printedAlready[printThis] = true;
    }

    function printBaby(babyName) {
        var length = Object.keys(Babies[babyName].InheretedTraits)?.length ?? 0;
        if (selectedFilterBabyBy != -1) {
            if (selectedFilterBabyBy == 10) { if (length < 10) return; }
            else if (length != selectedFilterBabyBy) return;
        }
        var row = document.createElement('div');
        row.classList = "row babyNobleRow my-auto";
        var colLeft = document.createElement('div');
        colLeft.classList = "col-10";
        Babies[babyName].DrawNoble(colLeft, true);

        var count = document.createElement('div');
        count.classList = "";
        count.innerText = "x" + (Babies[babyName].Duplicates) + "\n(" + ((Babies[babyName].Duplicates / TotalBabies) * 100).toFixed(2) + "%" + ")";
        var countHolder = document.createElement('div');
        countHolder.classList = "col babyCountHolder text-center";
        countHolder.appendChild(count);
        row.appendChild(colLeft);
        row.appendChild(countHolder);
        fragment.appendChild(row);
    }
    holder.appendChild(fragment);
}

function makeRandomBabyName() {
    var name = names[Math.floor(Math.random() * names.length)] + nameSuffixes[Math.floor(Math.random() * nameSuffixes.length)];
    if (Babies[name] == undefined) {
        return name;
    } else {
        return makeRandomBabyName();
    }
}

function flattenBabies() {
    var babyArray = [];
    for (key in Babies) {
        babyArray.push(Babies[key]);
    }

    for (var i = 0; i < babyArray.length; i++) {
        for (var j = babyArray.length - 1; j > i; j--) {
            if (isEqualBaby(babyArray[i], babyArray[j])) {
                babyArray[i].Duplicates = babyArray[i].Duplicates + 1;
                babyArray.splice(j, 1);
            }
        }
    }
    /*for(keys in BabyCount){
        for(var i = babyArray.length - 1; i >= 0; i--){
            if(key = babyArray[i].Name) continue;
            if(isEqualBaby(babyArray[i], Babies[keys])){
                BabyCount[keys] += 1;
                babyArray.splice(index, 1);
            }
            if(BabyCount[babyArray[i].Name] != undefined) continue;
        }
    }
    var clean = babyArray.filter((arr, index, self) =>
    index === self.findIndex((t) => {
        if(isEqualBaby(arr, t)){
            if(BabyCount[t.Name] == undefined){
                BabyCount[t.Name] = 1;
            } else {
                if(t.Name == arr.name) return true;
                BabyCount[t.Name] += 1;
            }
            return true;
        }
        return false;
    }))*/
    Babies = {};
    babyArray.forEach(noble => {
        Babies[noble.Name] = noble;
    })
}
NoVisibleBabyList = {};
function summarizeBabies() {
    if(SelectedXX == null || SelectedXY == null){
        return;
    }
    var inhereted = {
        "0 Inherited": 0,
        "1 Inherited": 0,
        "2 Inherited": 0,
        "3 Inherited": 0,
        "4 Inherited": 0,
        "5 Inherited": 0,
        "6 Inherited": 0,
    };
    if(DoNotDisplayAnyBabies){
        inhereted = NoVisibleBabyList;
        TotalBabies = 0;
        Object.keys(NoVisibleBabyList).forEach(key => {
            TotalBabies += NoVisibleBabyList[key];
        })
    } else {
    for (var baby in Babies) {
            var length = Object.keys(Babies[baby].InheretedTraits)?.length ?? 0;
            var keyToSave = length + " Inherited";
            if (inhereted[keyToSave] == undefined) {
                inhereted[keyToSave] = Babies[baby].Duplicates;
            } else {
                inhereted[keyToSave] += Babies[baby].Duplicates;
            }
        }
    }
    
    var matching = 0;
    // Inbred/Bastard/Married are not inheritance entries: excluded
    // from Total/Matching/Unique, matching what the rolls can land.
    var totalTraits = countableTraitTotal(SelectedXX) + countableTraitTotal(SelectedXY);
    for (var key in SelectedXX.InheretedTraits) {
        if (!traitIsNonInheritable(key, SelectedXX.InheretedTraits[key]) && SelectedXY.InheretedTraits[key] != undefined) matching++;
    }
    for (var key in SelectedXX.InheretedTraits) {
        if (!traitIsNonInheritable(key, SelectedXX.InheretedTraits[key]) && SelectedXY.InnateTraits[key] != undefined) matching++;
    }
    for (var key in SelectedXX.InnateTraits) {
        if (!traitIsNonInheritable(key, SelectedXX.InnateTraits[key]) && SelectedXY.InheretedTraits[key] != undefined) matching++;
    }
    for (var key in SelectedXX.InnateTraits) {
        if (!traitIsNonInheritable(key, SelectedXX.InnateTraits[key]) && SelectedXY.InnateTraits[key] != undefined) matching++;
    }
    // The listed-out stats text no longer renders above the chart (the
    // chart shows the same numbers); the composed text is kept only as
    // the double-click copy payload for the stats button.
    var text = "Total babies: " + TotalBabies + "<br>";
    text += SelectedXX.Name + "(" + Object.keys(SelectedXX.InheretedTraits).length + "/" + Object.keys(SelectedXX.InnateTraits).length + ")  " + SelectedXY.Name + "(" + Object.keys(SelectedXY.InheretedTraits).length + "/" + Object.keys(SelectedXY.InnateTraits).length + ")<br>";
    text += "Matching Traits: " + matching + "<br>";
    var uniques = (totalTraits - matching);
    text += "Unique Traits: " + uniques + "<br>";
    text += "Total Traits: " + totalTraits + "<br>";
    // Effective inherit rates from the last simulation run itself,
    // per trait tier: the average PER-PARENT-ENTRY inheritance rate —
    // every trait entry on either parent counted once (a trait both
    // parents carry is two entries), its rate being the share of
    // simulated babies where that entry's own roll succeeded,
    // averaged across the tier's entries — plus the average inherited
    // count. This is the same per-entry definition as the Record
    // Babies rates and the Recorded model itself (Mythical 7%), NOT
    // the two-roll chance of landing a trait both parents share
    // (~13.5% at 7%) and not the chance a baby lands at least one
    // trait of the tier. Shown under the chart in the same centred
    // small-text style as the pair totals, and included in this copy
    // payload.
    var ratesText = '';
    if (NurserySimStats && NurserySimStats.babies > 0) {
        var simStats = NurserySimStats;
        var avgInherited = simStats.totalInherited / simStats.babies;
        var tierParts = [];
        ['Normal', 'Impressive', 'Exceptional', 'Legendary', 'Mythical'].forEach(function (tierName) {
            var tierNum = TierQualityNumerical[tierName];
            var hitSum = 0, traitCount = 0;
            simStats.entries.forEach(function (e, ei) {
                if (e.tier == tierNum) { hitSum += simStats.hits[ei]; traitCount++; }
            });
            if (traitCount) tierParts.push(tierName + ' ' + (hitSum / traitCount / simStats.babies * 100).toFixed(1) + '%');
        });
        ratesText = "Avg Inherited per Baby: " + avgInherited.toFixed(2) + (tierParts.length ? " · per parent trait — " + tierParts.join(' · ') : '');
        var modelLabel = simStats.model == 'recorded' ? "Recorded" : "Classic";
        text += "Model: " + modelLabel + "<br>";
        text += "Avg Inherited per Baby: " + avgInherited.toFixed(2) + "<br>";
        if (tierParts.length) text += "Effective Inherit Rates (per parent trait): " + tierParts.join(', ') + "<br>";
    }
    for (quants in inhereted) {
        var lineCount = parseInt(quants, 10);
        var line = quants + ": x(" + inhereted[quants] + ") (" + ((inhereted[quants]/TotalBabies)*100).toFixed(3) + "%)";
        text += isNaN(lineCount) ? line + "<Br>" : "<span style=\"color:" + babyCountColor(lineCount, true) + "\">" + line + "</span><Br>";
    }
    BabySummaryTextHtml = text;
    // Pair totals under the chart — same computed values as the copy
    // payload above (unique / matching / total across both parents).
    var totalBabiesEl = document.getElementById('babySummaryTotalBabies');
    if (totalBabiesEl) totalBabiesEl.innerText = "Total babies: " + TotalBabies;
    var totalsEl = document.getElementById('babySummaryTotals');
    if (totalsEl) totalsEl.innerText = "Total Unique: " + uniques + " · Total Matching: " + matching + " · Total Traits: " + totalTraits;
    var ratesEl = document.getElementById('babySummaryRates');
    if (ratesEl) ratesEl.innerText = ratesText;
    renderBabyChart(inhereted, TotalBabies);
}
var BabySummaryTextHtml = '';

// Fixed colour per inherited count — the summary line and the chart
// bar for a count always share it (0 is red, rising counts step
// through the spectrum). Counts past the table get a deterministic
// hue so they are stable too.
var babyCountBarColors = ['#d9534f', '#e8862e', '#e3c341', '#7cb342', '#3fa34d', '#2ea39a', '#4aa3e8', '#6a6fd0', '#9b59c9', '#d1549e'];
var babyCountTextColors = ['#f2a49f', '#f7bd8a', '#f2dd8f', '#bcd99a', '#93cf9f', '#8fd0ca', '#9cc8ef', '#b3b6ea', '#cfa9e8', '#efa9cd'];
function babyCountColor(count, lighter) {
    if (count < babyCountBarColors.length) return lighter ? babyCountTextColors[count] : babyCountBarColors[count];
    return 'hsl(' + ((count * 47) % 360) + ', 65%, ' + (lighter ? 78 : 55) + '%)';
}

// Horizontal bar chart of the inherited-count distribution — one row
// per count: "N IT" label, a bar running horizontally (length scaled
// to the biggest bucket), then the count and percentage. Same data and
// colour coding as before. Keys of `dist` are "N Inherited" (drawn
// babies) or plain "N" (Stats Only tally); both parse to N.
function renderBabyChart(dist, total) {
    var holder = document.getElementById('babySummaryChart');
    if (!holder) return;
    holder.innerHTML = '';
    if (!total) return;
    var byCount = {};
    Object.keys(dist || {}).forEach(function (k) {
        var n = parseInt(k, 10);
        if (!isNaN(n)) byCount[n] = (byCount[n] || 0) + (dist[k] || 0);
    });
    // The 0 IT row is always shown; other counts only when they
    // actually occurred — no zero rows, matching the displayed stats.
    var entries = [0];
    Object.keys(byCount).forEach(function (k) {
        var n = Number(k);
        if (n > 0 && byCount[k] > 0) entries.push(n);
    });
    entries.sort(function (a, b) { return a - b; });
    var maxVal = 0, modal = -1;
    entries.forEach(function (n) { if (byCount[n] > maxVal) { maxVal = byCount[n]; modal = n; } });
    for (var ci = 0; ci < entries.length; ci++) {
        var c = entries[ci];
        var val = byCount[c] || 0;
        var row = document.createElement('div');
        // NOT 'modal': Bootstrap's .modal class (datatableTheme.css) is
        // position:fixed + display:none, which made the biggest bucket
        // vanish entirely (Matthew's 0 IT bar, 2026-11-30).
        row.className = 'babyChartRow' + (c == modal ? ' babyChartModal' : '');
        var lab = document.createElement('div');
        lab.className = 'babyChartLab';
        lab.style.color = babyCountColor(c, true);
        lab.innerText = c + ' IT';
        var barWrap = document.createElement('div');
        barWrap.className = 'babyChartBarWrap';
        var bar = document.createElement('div');
        bar.className = 'babyChartBar';
        bar.style.backgroundColor = babyCountColor(c, false);
        bar.style.width = (maxVal ? Math.max(1, (val / maxVal) * 100) : 1) + '%';
        barWrap.appendChild(bar);
        var valEl = document.createElement('div');
        valEl.className = 'babyChartVal';
        valEl.style.color = babyCountColor(c, true);
        valEl.innerText = val + ' (' + ((val / total) * 100).toFixed(3) + '%)';
        row.appendChild(lab);
        row.appendChild(barWrap);
        row.appendChild(valEl);
        holder.appendChild(row);
    }
}
// ---- Breeder picker ----
// Full-screen popup listing very condensed noble cards; tapping one
// makes it the breeder for the slot the picker was opened from.
var breederPickSlot = 'XX';
var breederPickerWired = false;
// Picker pool: the shared Rank-popup pool state (nobleView.poolAlliance /
// poolAllianceId) decides whether alliance nobles join the local list
// (§8.3 pool control in alliancePortalController.js).
// slot -> message when a borrowed breeder could not be re-fetched on load.
var BorrowedBreederNotes = {};

// ---- Shared breeder-pair control ----
// ONE control, several instances. A pair control is two slots
// (Breeder 1 / Breeder 2) rendered the Nursery's way by
// renderBreederPairSlot: placeholder or noble card, owner chip for a
// borrowed breeder, and a swap button floating over the card that
// opens the breeder picker for THAT slot (tapping an empty slot opens
// it too). An instance is only state — get/set per slot — plus an
// onPicked callback, so each sheet holds its OWN pair: the Nursery
// instance wraps SelectedXX / SelectedXY; the Record Babies instance
// (recordBabiesController.js) wraps its own private state. Picking or
// swapping in one instance never touches the other. The picker popup
// itself is shared and serves whichever control opened it
// (breederPickTarget).
var NurseryPairControl = {
    showNotes: true,
    get: function (slot) { return slot == 'XX' ? SelectedXX : SelectedXY; },
    set: function (slot, noble) { if (slot == 'XX') SelectedXX = noble; else SelectedXY = noble; },
    onPicked: function () {
        saveState();
        refreshNobles();
        // A new pairing invalidates the old babies and stats — clear them.
        deleteBabies();
    }
};
var breederPickTarget = NurseryPairControl;

function openBreederPickerFor(control, slot) {
    breederPickTarget = control || NurseryPairControl;
    openBreederPicker(slot);
}

// Render one pair-control slot into holder: the card (or placeholder),
// the borrowed-owner chip / re-fetch note, the empty-slot tap handler
// and the swap-button overlay — exactly the Nursery's slot behaviour.
function renderBreederPairSlot(control, slot, holder) {
    if (!holder) return;
    var noble = control.get(slot);
    holder.innerHTML = '';
    if (noble) noble.copy().DrawNoble(holder, true);
    else holder.innerHTML = '<div class="breederPlaceholder"><div class="breederPlaceholderTitle">' + (control.placeholderTitle || (slot == 'XX' ? 'Breeder 1' : 'Breeder 2')) + '</div><div>' + (control.placeholderText || 'Tap to select a breeder') + '</div></div>';
    // Borrowed (alliance) breeders carry owner attribution on the preview;
    // a borrowed breeder that could not be re-fetched leaves a note
    // (Nursery instance only — its notes are load-time state).
    if (noble && noble.AllianceBorrowed) {
        var chip = document.createElement('div');
        chip.className = 'allianceOwnerChip';
        chip.innerText = noble.Name + ' — from ' + (noble.AllianceBorrowed.owner_display_name || noble.AllianceOwner || '') + ' · ' + (noble.AllianceName || 'Alliance');
        holder.appendChild(chip);
    } else if (!noble && control.showNotes && BorrowedBreederNotes[slot]) {
        var note = document.createElement('div');
        note.className = 'breederBorrowedNote';
        note.innerText = BorrowedBreederNotes[slot];
        holder.appendChild(note);
    }
    // Tapping an EMPTY slot (the "Tap to select a breeder" placeholder)
    // opens the picker. Once a breeder is selected, tapping its card does
    // nothing — only the swap button overlaid on the card opens the picker.
    holder.onclick = function () { if (!control.get(slot)) openBreederPickerFor(control, slot); };
    // One swap button floating over each breeder card (and each
    // placeholder): it opens the full-screen picker for THAT slot so a
    // different noble can be swapped in. Its click must not also
    // trigger the card's own picker handler.
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'breederSwapBtn';
    var swapLabel = control.swapLabel || 'Swap breeder';
    btn.title = swapLabel;
    btn.setAttribute('aria-label', swapLabel);
    btn.innerHTML = '<img src="assets/Icons/swap.png?v=1" alt="' + swapLabel + '">';
    btn.onclick = function (e) { e.stopPropagation(); openBreederPickerFor(control, slot); };
    holder.appendChild(btn);
}

function openBreederPicker(slot) {
    breederPickSlot = slot;
    // A control may retitle the picker and narrow it (the Trading Post's
    // merchant control: merchants only, no alliance pool).
    var control = breederPickTarget || NurseryPairControl;
    document.getElementById('breederPickerTitle').innerText = control.pickerTitle || (slot == 'XX' ? 'Select Breeder 1' : 'Select Breeder 2');
    var search = document.getElementById('breederPickerSearch');
    if (search) {
        search.value = '';
        search.placeholder = control.searchPlaceholder || 'Search nobles…';
    }
    if (!breederPickerWired) {
        breederPickerWired = true;
        search.addEventListener('input', renderBreederPickerList);
        document.getElementById('breederPickerList').addEventListener('click', function (e) {
            var row = e.target.closest('.breederPickCard');
            if (!row) return;
            if (row.getAttribute('data-poolkey')) pickBorrowedBreeder(row.getAttribute('data-poolkey'));
            else pickBreeder(row.getAttribute('data-name'));
        });
    }
    renderBreederPickerList();
    document.getElementById('breederPicker').style.display = 'flex';
}
function closeBreederPicker() {
    document.getElementById('breederPicker').style.display = 'none';
}
var breederPickerRenderToken = 0;
function renderBreederPickerList() {
    var list = document.getElementById('breederPickerList');
    if (!list) return;
    if ((breederPickTarget || NurseryPairControl).noPool) {
        var poolBlock = document.getElementById('breederPickerPoolBlock');
        if (poolBlock) poolBlock.style.display = 'none';
    } else if (typeof renderBreederPickerPoolControls === 'function') renderBreederPickerPoolControls();
    // The pool appends happen in a promise callback; only the newest
    // render may append, so a stale pool load never mixes into a list
    // that has since been re-filtered or switched back to Mine only.
    var token = ++breederPickerRenderToken;
    var q = (document.getElementById('breederPickerSearch').value || '').toLowerCase();
    var control = breederPickTarget || NurseryPairControl;
    var emptyText = control.emptyText && !q ? control.emptyText : 'No nobles match.';
    var current = control.get(breederPickSlot);
    var other = control.get(breederPickSlot == 'XX' ? 'XY' : 'XX');
    list.innerHTML = '';
    var shown = 0;
    function appendCard(n, poolKey) {
        var holder = document.createElement('div');
        holder.className = 'breederPickCard' + (n == current ? ' current' : '');
        if (poolKey) holder.setAttribute('data-poolkey', poolKey);
        else holder.setAttribute('data-name', n.Name);
        if (n == current || n == other) {
            var badge = document.createElement('div');
            badge.className = 'breederPickBadge';
            badge.innerText = n == current ? 'Selected' : (breederPickSlot == 'XX' ? 'Breeder 2' : 'Breeder 1');
            holder.appendChild(badge);
        }
        n.copy().DrawNoble(holder, true);
        if (poolKey) {
            var chip = document.createElement('div');
            chip.className = 'allianceOwnerChip';
            chip.innerText = n.AllianceOwnerIsSelf ? 'from You' : 'from ' + n.AllianceOwner;
            holder.appendChild(chip);
        }
        // No trait tooltips in the picker — a tap anywhere on the card
        // just picks the noble, so strip the icons' hover/click previews.
        holder.querySelectorAll('.traitIconHolder').forEach(function (el) {
            el.onmouseenter = null;
            el.onmouseleave = null;
            el.onclick = null;
        });
        list.appendChild(holder);
    }
    Object.keys(Nobles).reverse().forEach(function (name) {
        var n = Nobles[name];
        if (control.filter && !control.filter(n)) return;
        if (q && name.toLowerCase().indexOf(q) == -1) return;
        shown++;
        appendCard(n, null);
    });
    var poolOn = !control.noPool && typeof nobleView !== 'undefined' && nobleView.poolAlliance && nobleView.poolAllianceId
        && typeof ensureAlliancePool === 'function';
    if (!poolOn) {
        if (!shown) list.innerHTML = '<div class="breederPickEmpty">' + emptyText + '</div>';
        return;
    }
    var allianceId = nobleView.poolAllianceId;
    var loading = document.createElement('div');
    loading.className = 'breederPickEmpty';
    loading.textContent = 'Loading alliance nobles…';
    list.appendChild(loading);
    ensureAlliancePool(allianceId).then(function (pool) {
        if (token !== breederPickerRenderToken) return;
        AlliancePoolNobles = pool.byKey;
        loading.remove();
        var shownPool = 0;
        pool.list.forEach(function (n) {
            if (q && n.Name.toLowerCase().indexOf(q) == -1) return;
            shownPool++;
            appendCard(n, n.__poolKey);
        });
        if (!shown && !shownPool) list.innerHTML = '<div class="breederPickEmpty">No nobles match.</div>';
        if (typeof updateBreederPoolNotice === 'function') updateBreederPoolNotice();
    });
}
function pickBreeder(name) {
    var noble = Nobles[name];
    if (!noble) { closeBreederPicker(); return; }
    var control = breederPickTarget || NurseryPairControl;
    var current = control.get(breederPickSlot);
    if (noble == current) { closeBreederPicker(); return; }
    var otherSlot = breederPickSlot == 'XX' ? 'XY' : 'XX';
    var other = control.get(otherSlot);
    control.set(breederPickSlot, noble);
    if (noble == other) {
        // Picked the other breeder — the two swap slots.
        control.set(otherSlot, current);
    }
    // Cross-source (other slot holds a borrowed copy of this noble): no
    // swap — the slots simply hold their own source's noble (§8.3).
    if (control === NurseryPairControl) delete BorrowedBreederNotes[breederPickSlot];
    closeBreederPicker();
    control.onPicked();
}

// Pick a pooled alliance noble as a borrowed breeder: the Noble object is
// held in the slot only; saveState records just the descriptor
// {source:'alliance', alliance_id, uuid, owner_display_name} (§8.3).
function pickBorrowedBreeder(poolKey) {
    var noble = (typeof AlliancePoolNobles !== 'undefined' && AlliancePoolNobles[poolKey]) || null;
    if (!noble) { closeBreederPicker(); return; }
    var control = breederPickTarget || NurseryPairControl;
    var current = control.get(breederPickSlot);
    if (noble == current) { closeBreederPicker(); return; }
    var otherSlot = breederPickSlot == 'XX' ? 'XY' : 'XX';
    var other = control.get(otherSlot);
    noble.AllianceBorrowed = {
        source: 'alliance',
        alliance_id: noble.AllianceId,
        uuid: noble.UUID,
        owner_display_name: noble.AllianceOwner || ''
    };
    control.set(breederPickSlot, noble);
    if (other && other.UUID && noble.UUID && other.UUID === noble.UUID && other.AllianceBorrowed && String(other.AllianceBorrowed.alliance_id) === String(noble.AllianceId)) {
        // Same noble picked for the other slot from the same source — the
        // existing same-noble rule applies: the two swap slots.
        control.set(otherSlot, current);
    }
    // Cross-source same-uuid in the other slot: no swap (§8.3).
    if (control === NurseryPairControl) delete BorrowedBreederNotes[breederPickSlot];
    closeBreederPicker();
    control.onPicked();
}
function confirmResetNursery() {
    if (confirm('Reset the nursery? This clears the filter, the baby count, every simulated baby and the current counts. The selected breeders stay.')) {
        resetNursery();
    }
}
function resetNursery() {
    // The two selected breeders stay selected (Matthew, 2026-12-15) —
    // Reset clears results/stats/options only, so the pair (and any
    // borrowed-breeder notes on their slots) is left in place.
    saveState();
    babyNumberInput.value = "";
    selectedFilterBabyBy = -2;
    DoNotDisplayAnyBabies = true;
    nurserySimModel = 'classic';
    renderNurseryFilterPop();
    hideBabySummaryPop();
    deleteBabies();
}
function deleteBabies() {
    Babies = {};
    BabyCount = {};
    NoVisibleBabyList = {};
    NurserySimStats = null;
    initializeNurseryScreen();
}
function isEqualBaby(Noble1, Noble2) {
    if (Noble1.Tier != Noble2.Tier) {
        return false;
    }
    for (key in Noble1.InheretedTraits) {
        if (Noble2.InheretedTraits[key] == undefined) return false;
    }
    for (key in Noble1.InnateTraits) {
        if (Noble2.InnateTraits[key] == undefined) return false;
    }
    for (key in Noble2.InheretedTraits) {
        if (Noble1.InheretedTraits[key] == undefined) return false;
    }
    for (key in Noble2.InnateTraits) {
        if (Noble1.InnateTraits[key] == undefined) return false;
    }
    return true;
}
function compareInheretedCount(Noble1, Noble2) {
    if (Noble1.InheretedTraits.length < Noble2.InheretedTraits.length)
        return -1;
    if (Noble1.InheretedTraits.length > Noble2.InheretedTraits.length)
        return 1;
    return 0;
}

function toggleBabySummary(){
    var holder = document.getElementById('babySummaryHolder');
    if (holder.style.display != 'none') {
        hideBabySummaryPop();
        return;
    }
    showBabySummaryPop();
}

function showBabySummaryPop(){
    var holder = document.getElementById('babySummaryHolder');
    if (!holder) return;
    var btn = document.getElementById('showBabySummaryButton');
    var pop = document.getElementById('nurseryFilterPop');
    if (pop) pop.style.display = 'none';
    holder.style.display = '';
    // Sit just below the Stats button, constrained to the viewport —
    // the same anchored treatment as the Nobles Rank/Filter popups.
    // Runs for the auto-open on breed completion too (same entry point).
    anchorPopUnderButton(holder, btn);
    if (btn) btn.classList.add('nobleBtnActive');
}

function hideBabySummaryPop(){
    var holder = document.getElementById('babySummaryHolder');
    if (holder) holder.style.display = "none";
    var btn = document.getElementById('showBabySummaryButton');
    if (btn) btn.classList.remove('nobleBtnActive');
}
function copyBabySummary(){
    // Copy the text summary only — the chart is not part of it. The
    // text no longer renders in the popup; it is composed by
    // summarizeBabies() into BabySummaryTextHtml for this copy.
    if (!BabySummaryTextHtml) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = BabySummaryTextHtml;
    copyTextToClipboard(tmp.innerText);
}


$("#showBabySummaryButton").on("click", function () {
    if (touchtime == 0) {
        // set first click
        touchtime = new Date().getTime();
    } else {
        // compare first click to this click and see if they occurred within double click threshold
        if (((new Date().getTime()) - touchtime) < 800) {
            copyBabySummary();
            touchtime = 0;
        } else {
            // not a double click so set as a new first click
            touchtime = new Date().getTime();
        }
    }
});

var RecordedBabyCouples = {
    "Current Selected XX and XY": null,
}
var SelectedRecordBabyCouple = "Current Selected XX and XY";
var recordBabyInitialized = false;
function recordBaby(){
    document.getElementById('babyStatsSelectQuality').value = "Legendary";
    document.getElementById('InhetedLegendaryInput').value = 0;
    document.getElementById('InhetedExceptionalInput').value = 0;
    document.getElementById('InhetedImpressiveInput').value = 0;
    document.getElementById('InhetedNormalInput').value = 0;

    $('#recordBabyPopup').show();
    var parent1 = document.getElementById('recordBabyParent1');
    var parent2 = document.getElementById('recordBabyParent2');
    parent1.innerHTML = "";
    parent2.innerHTML = "";
    if(RecordedBabyCouples[SelectedRecordBabyCouple] === null){
        if(SelectedXX == undefined || SelectedXY == undefined){
            alert('Select a XX and XY breeding noble on the Noble tab.');
            hideRecordBaby();
            window.location.href = "#nobles"
        }
        SelectedXX.copy().DrawNoble(parent1, true);
        SelectedXY.copy().DrawNoble(parent2, true);
    } else {
        if(RecordedBabyCouples[SelectedRecordBabyCouple].XX == undefined ||
            RecordedBabyCouples[SelectedRecordBabyCouple].XY == undefined){
                alert("One of these parents no longer exists");
                return;
            }
        var XX = Nobles[RecordedBabyCouples[SelectedRecordBabyCouple].XX];
        var XY = Nobles[RecordedBabyCouples[SelectedRecordBabyCouple].XY];
        XX.copy().DrawNoble(parent1, true);
        XY.copy().DrawNoble(parent2, true);
    }
    var parentSelect = document.getElementById('recordBabyParentSelect');
    parentSelect.innerHTML = "";
    var parentSelectOptions = document.createDocumentFragment();
    for(var key in RecordedBabyCouples){
        var thisOption = document.createElement('option');
        thisOption.innerHTML = key;
        thisOption.value = key;
        parentSelectOptions.appendChild(thisOption);
    }
    parentSelect.appendChild(parentSelectOptions);
    parentSelect.value = SelectedRecordBabyCouple;
    if(!recordBabyInitialized){
        parentSelect.oninput = (e) => {
            SelectedRecordBabyCouple = e.target.value;
            var parent1 = document.getElementById('recordBabyParent1');
            var parent2 = document.getElementById('recordBabyParent2');
            parent1.innerHTML = "";
            parent2.innerHTML = "";
            if(RecordedBabyCouples[SelectedRecordBabyCouple] == null){
                SelectedXX.copy().DrawNoble(parent1, true);
                SelectedXY.copy().DrawNoble(parent2, true);
            } else {
                if(RecordedBabyCouples[SelectedRecordBabyCouple].XX == undefined ||
                    RecordedBabyCouples[SelectedRecordBabyCouple].XY == undefined){
                        alert("One of these parents no longer exists");
                        return;
                    }
                var XX = Nobles[RecordedBabyCouples[SelectedRecordBabyCouple].XX];
                var XY = Nobles[RecordedBabyCouples[SelectedRecordBabyCouple].XY];
                XX.copy().DrawNoble(parent1, true);
                XY.copy().DrawNoble(parent2, true);
            }
            updateRecordHistoryDatatable(recordHistoryDatatable, SelectedRecordBabyCouple);
        }
        recordBabyInitialized = true;
    } 
    $("#uploadDataCheckbox").prop('checked', currentUploadBabyConfig);
    updateRecordHistoryDatatable(recordHistoryDatatable, SelectedRecordBabyCouple);
}
function hideRecordBaby(){
    $('#recordBabyPopup').hide();
}
function submitBabyResult(){
    var Quality = document.getElementById('babyStatsSelectQuality');
    var Legendary = document.getElementById('InhetedLegendaryInput');
    var Exceptional = document.getElementById('InhetedExceptionalInput');
    var Impressive = document.getElementById('InhetedImpressiveInput');
    var Normal = document.getElementById('InhetedNormalInput');
    var SelectedCouple = document.getElementById('recordBabyParentSelect');
    var AddedMythic = document.getElementById('AddedInhetedLegendaryInput');
    var AddedLegendary = document.getElementById('AddedInhetedLegendaryInput');
    var AddedExceptional = document.getElementById('AddedInhetedExceptionalInput');
    var AddedImpressive = document.getElementById('AddedInhetedImpressiveInput');
    var AddedNormal = document.getElementById('AddedInhetedNormalInput');

    var XX;
    var XY;
    var saveTo = "";
    if(RecordedBabyCouples[SelectedCouple.value] == null){
            XX = SelectedXX;
            XY = SelectedXY;
            // Pair labels carry owner attribution for borrowed breeders,
            // so old records stay intelligible (§8.3).
            var labelFor = function (n) {
                return n.AllianceBorrowed ? n.Name + " (from " + (n.AllianceBorrowed.owner_display_name || n.AllianceOwner || '') + ")" : n.Name;
            };
            saveTo = labelFor(SelectedXX)+"+"+labelFor(SelectedXY);
    } else {
        XX = Nobles[RecordedBabyCouples[SelectedCouple.value].XX];
        XY = Nobles[RecordedBabyCouples[SelectedCouple.value].XY];
        saveTo = SelectedCouple.value;
    }
    var thisResult = {
        ParentTier: JSON.stringify({ XX: XX.Tier, XY: XY.Tier}),
        XX: JSON.stringify(XX.GetTraitIdArray()),
        XY: JSON.stringify(XY.GetTraitIdArray()),
        Quality: Quality.value,
        Legendary: Legendary.value,
        Exceptional: Exceptional.value,
        Impressive: Impressive.value,
        Normal: Normal.value,
        Added: JSON.stringify({
            Mythic: AddedMythic.value,
            Legendary: AddedLegendary.value,
            Exceptional: AddedExceptional.value,
            Impressive: AddedImpressive.value,
            Normal: AddedNormal.value,
        })
    }
    var slimResult = {
        Quality: Quality.value,
        Legendary: Legendary.value,
        Exceptional: Exceptional.value,
        Impressive: Impressive.value,
        Normal: Normal.value 
    }
    //Save Locally
    if(RecordedBabyCouples[saveTo] == undefined){
        RecordedBabyCouples[saveTo] = {};
        RecordedBabyCouples[saveTo].XX = SelectedXX.Name;
        RecordedBabyCouples[saveTo].XY = SelectedXY.Name;
        RecordedBabyCouples[saveTo].Babies = {};
        var babies = RecordedBabyCouples[saveTo].Babies;
        var length = Object.keys(babies).length;
        babies[length+1] = slimResult;
    } else {
        var babies = RecordedBabyCouples[saveTo].Babies ?? {};
        var length = Object.keys(babies).length;
        babies[length+1] = slimResult;
        RecordedBabyCouples[saveTo].Babies = babies;
    }
    //Upload
    if($("#uploadDataCheckbox").prop('checked')){
        var playerName = document.getElementById('playerNameInput').value;
        var shardName = localStorage.getItem('loadShardInput') || '';
        thisResult['shard_code'] = shardName;
        thisResult['player_name'] = playerName;
        
        $.ajax({
            url : this.ApiUrl("recordBaby"),
            type : "POST",
            data : thisResult,
            success : function(data) {
                window.alert("Recorded!");
                recordBaby();
            },
            error : function(data) {
                console.log(data)
                window.alert("Failed to record..");
            }
        }); 
    } else {
        recordBaby();
    }
    localStorage['RecordedBabyCouples'] = JSON.stringify(RecordedBabyCouples);
}

var currentUploadBabyConfig = true;
function changeUploadBabyConfig(checkbox){
    currentUploadBabyConfig = $(checkbox).prop('checked');
    localStorage['currentUploadBabyConfig'] = currentUploadBabyConfig;
}
var recordHistoryDatatable;
function populateRecordHistoryDatatable() {
    if (!$.fn.dataTable.isDataTable("#recordBabyHistoryTable")) {
        recordHistoryDatatable = $("#recordBabyHistoryTable").dataTable({
        searching: false,
        fixedColumns: true,
        paging: false,
        scrollCollapse: true,
        scrollX: true,
        scrollY: 300
        });
    } else {
        recordHistoryDatatable.fnDraw();
    }
}
function updateRecordHistoryDatatable(dataTable, parentIndex) {
    dataTable.fnClearTable();
    if (RecordedBabyCouples[parentIndex] == null) return;
    var babies = RecordedBabyCouples[parentIndex].Babies;
    for (var i = Object.keys(babies).length; i >= 1; i--) {
        var thisBaby = babies[i];

        var row = document.createElement('tr');
        var quality = document.createElement('td');
        quality.appendChild(document.createTextNode(thisBaby.Quality));
        row.appendChild(quality);
        var leg = document.createElement('td');
        leg.appendChild(document.createTextNode(thisBaby.Legendary));
        row.appendChild(leg);
        var ex = document.createElement('td');
        ex.appendChild(document.createTextNode(thisBaby.Exceptional));
        row.appendChild(ex);
        var imp = document.createElement('td');
        imp.appendChild(document.createTextNode(thisBaby.Impressive));
        row.appendChild(imp);
        var nor = document.createElement('td');
        nor.appendChild(document.createTextNode(thisBaby.Normal));
        row.appendChild(nor);
        dataTable.fnAddData(row);
    }
}
function createBabyResultHeader(headId, colOneLabel, colTwolabel, colThreeLabel, colFourLabel, ColFiveLabel) {
    var tableHead = document.getElementById(headId)
    var headRow = document.createElement('tr');
    var quant = document.createElement('td');
    quant.appendChild(document.createTextNode(colOneLabel));
    var totalBonus = document.createElement('td');
    totalBonus.appendChild(document.createTextNode(colTwolabel));
    var thirdCol = document.createElement('td');
    thirdCol.appendChild(document.createTextNode(colThreeLabel));
    var fourthCol = document.createElement('td');
    fourthCol.appendChild(document.createTextNode(colFourLabel));
    var fifthCol = document.createElement('td');
    fifthCol.appendChild(document.createTextNode(ColFiveLabel));
    tableHead.innerHTML = "";
    tableHead.appendChild(headRow);
    headRow.appendChild(quant);
    headRow.appendChild(totalBonus);
    headRow.appendChild(thirdCol);
    headRow.appendChild(fourthCol);
    headRow.appendChild(fifthCol);
}