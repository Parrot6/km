//#region View Interactions
function selectContainer(thisCont, containerCount) {
    var boxes = document.getElementsByClassName('boxes');
    Array.from(boxes).forEach((box) => {
        box.classList.remove("active");
    });
    thisCont.classList.add("active");

    if (thisCont.classList.contains("active")) {
        if (containerCount == 0) {
            SelectedPool = InheretedTraitPool;
            SelectedPoolType = TraitPoolsType.Inhereted;
        }
        if (containerCount == 1) {
            SelectedPool = InnateTraitPool;
            SelectedPoolType = TraitPoolsType.Innate;
        }
    }
}

function handleCardClick(trait) {
    switch (trait.Owner) {
        case TraitPoolsType.Innate:
            delete InnateTraitPool[trait.ID];
            trait.Deselect();
            break;
        case TraitPoolsType.Inhereted:
            delete InheretedTraitPool[trait.ID];
            trait.Deselect();
            break;
        case TraitPoolsType.Mythical:
            delete MythicalTraitPool[trait.ID];
            trait.Owner = SelectedPoolType;
            SelectedPool[trait.ID] = trait;
            break;
        case TraitPoolsType.Legendary:
            delete LegendaryTraitPool[trait.ID];
            trait.Owner = SelectedPoolType;
            SelectedPool[trait.ID] = trait;
            break;
        case TraitPoolsType.Exceptional:
            delete ExceptionalTraitPool[trait.ID];
            trait.Owner = SelectedPoolType;
            SelectedPool[trait.ID] = trait;
            break;
        case TraitPoolsType.Impressive:
            delete ImpressiveTraitPool[trait.ID];
            trait.Owner = SelectedPoolType;
            SelectedPool[trait.ID] = trait;
            break;
        case TraitPoolsType.Normal:
            delete NormalTraitPool[trait.ID];
            trait.Owner = SelectedPoolType;
            SelectedPool[trait.ID] = trait;
            break;
    }


    RefreshTraits();
}
function positionPopupContainer(elementId, anchor) {
    var element = document.getElementById(elementId);
    var $anchor = $(anchor);
    element.style.display = "block";
    if(window.innerWidth > 576){
        element.style.left = (window.innerWidth / 4); //using col-6 and adding 25% margin;
    } else {
        element.style.left = 0;
    }
    if ($anchor.offset().top + 60 > window.innerHeight - 300) {
        element.style.top = $anchor.offset().top - 200;
    } else {
        element.style.top = $anchor.offset().top + 30;

    }
}
var touchtime = 0;
$("#statsbutton").on("click", function () {
    if (touchtime == 0) {
        // set first click
        touchtime = new Date().getTime();
    } else {
        // compare first click to this click and see if they occurred within double click threshold
        if (((new Date().getTime()) - touchtime) < 800) {
            copyStats();
            touchtime = 0;
        } else {
            // not a double click so set as a new first click
            touchtime = new Date().getTime();
        }
    }
});
function displayStats(anchor) {
    $(anchor).text("2x Click To Copy");
    positionPopupContainer('statsPreviewBox', anchor);
}
function hideStats(anchor) {
    var $anchor = $(anchor);
    document.getElementById('statsPreviewBox').style.display = "none";
    anchor.innerText = "STATS";
    $anchor.removeClass("active");
}
function displayHelp(anchor) {
    positionPopupContainer('helpBox', anchor);
}
function hideHelp(anchor) {
    document.getElementById('helpBox').style.display = "none";
}
function copyStats() {
    // Get the text field
    var copyText = document.getElementById("statsPreviewBox");

    // Copy the text inside the text field
    copyTextToClipboard(copyText.innerText);
}
//#endregion View Interactions

//#region VARIABLES
const Roles = {
    Captain: "Captain",
    Knight: "Knight",
    Merchant: "Merchant",
    Subjugator: "Subjugator",
    Explorer: "Explorer",
    Collier: "Collier"
}
var SelectedRole = Roles.Captain;
//#endregion VARIABLES

function initializeTraitScreen(selectedRole = Roles.Captain) {
    InheretedTraitPool = {};
    InnateTraitPool = {};
    document.getElementById('TraitPoolMythical').innerHTML = "";
    document.getElementById('TraitPoolLegendary').innerHTML = "";
    document.getElementById('TraitPoolExceptional').innerHTML = "";
    document.getElementById('TraitPoolImpressive').innerHTML = "";
    document.getElementById('TraitPoolNormal').innerHTML = "";
    document.getElementById('TraitPoolMythicalGeneral').innerHTML = "";
    document.getElementById('TraitPoolLegendaryGeneral').innerHTML = "";
    document.getElementById('TraitPoolExceptionalGeneral').innerHTML = "";
    document.getElementById('TraitPoolImpressiveGeneral').innerHTML = "";
    document.getElementById('TraitPoolNormalGeneral').innerHTML = "";
    document.getElementById('inheretedContainer').innerHTML = "";
    document.getElementById('innateContainer').innerHTML = "";
    document.getElementById('defaultContainer').onclick();
    SelectedPool = InnateTraitPool;
    SelectedRole = selectedRole;
    showAllBest = false;
    buildTraitList();
    buildTraitPoolByRole(SelectedRole);
    RefreshTraits();
    populateRoleType();
}

//#region CLASS / ALL-CLASS SPLIT (builder setting)
// The role's class category: the data.js list whose traits are specific to
// the role. Every other visible trait (Interaction / Other lists) is
// all-class. Same partition the screenshot importer uses by list.
function classCategoryForRole(role) {
    switch (role) {
        case Roles.Captain:
        case Roles.Knight:
        case Roles.Subjugator:
            return TraitCatagories.Combat;
        case Roles.Explorer:
            return TraitCatagories.Exploration;
        case Roles.Merchant:
            return TraitCatagories.Trading;
        case Roles.Collier:
            return TraitCatagories.Mining;
        default:
            return null;
    }
}

const CLASS_SPLIT_KEY = 'BuilderSeparateClassTraits';
function classSplitEnabled() {
    try { return localStorage.getItem(CLASS_SPLIT_KEY) !== '0'; } catch (e) { return true; }
}
function setClassSplitEnabled(on) {
    try { localStorage.setItem(CLASS_SPLIT_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (window.kmSync && kmSync.notifyDirty) kmSync.notifyDirty();
    RefreshTraits();
}
function toggleBuilderSettings() {
    var pop = document.getElementById('builderSettingsPop');
    if (!pop) return;
    var opening = pop.style.display !== 'block';
    pop.style.display = opening ? 'block' : 'none';
    if (opening) {
        var sw = document.getElementById('classSplitSwitch');
        if (sw) sw.checked = classSplitEnabled();
    }
}
//#endregion

function buildTraitPoolByRole(Role) {
    var classCatagory = classCategoryForRole(Role);
    //Change Trait Pool Based On Role
    for (key in TraitList) {
        TraitList[key].Visible = false;
        TraitList[key].ClassSpecific = classCatagory != null && TraitList[key].Catagory.includes(classCatagory);
        TraitList[key].Catagory.forEach((catagory) => {
            switch (catagory) {
                case TraitCatagories.Combat:
                    if (Role == Roles.Captain || Role == Roles.Knight || Role == Roles.Subjugator) {
                        TraitList[key].Visible = true;
                    }
                    break;
                case TraitCatagories.Exploration:
                    if (Role == Roles.Explorer) {
                        TraitList[key].Visible = true;
                    }
                    break;
                case TraitCatagories.Interaction:
                    TraitList[key].Visible = true;
                    break;
                case TraitCatagories.Mining:
                    if (Role == Roles.Collier) {
                        TraitList[key].Visible = true;
                    }
                    break;
                case TraitCatagories.Trading:
                    if (Role == Roles.Merchant) {
                        TraitList[key].Visible = true;
                    }
                    break;
                case TraitCatagories.Other:
                    TraitList[key].Visible = true;
                    break;
                case TraitCatagories.Special:
                    //To Do
                    break;
            }
        });
    }
}

function RefreshTraits() {
    var split = classSplitEnabled();
    var tierNames = ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'];
    document.getElementById('TraitPoolMythical').innerHTML = "";
    document.getElementById('TraitPoolLegendary').innerHTML = "";
    document.getElementById('TraitPoolExceptional').innerHTML = "";
    document.getElementById('TraitPoolImpressive').innerHTML = "";
    document.getElementById('TraitPoolNormal').innerHTML = "";
    document.getElementById('TraitPoolMythicalGeneral').innerHTML = "";
    document.getElementById('TraitPoolLegendaryGeneral').innerHTML = "";
    document.getElementById('TraitPoolExceptionalGeneral').innerHTML = "";
    document.getElementById('TraitPoolImpressiveGeneral').innerHTML = "";
    document.getElementById('TraitPoolNormalGeneral').innerHTML = "";
    document.getElementById('inheretedContainer').innerHTML = "";
    document.getElementById('innateContainer').innerHTML = "";
    var classCounts = { Mythical: 0, Legendary: 0, Exceptional: 0, Impressive: 0, Normal: 0 };
    var generalCounts = { Mythical: 0, Legendary: 0, Exceptional: 0, Impressive: 0, Normal: 0 };
    for (key in TraitList) {
        var trait = TraitList[key];
        var owner = trait.Owner;
        switch (owner) {
            case TraitPoolsType.Mythical:
            case TraitPoolsType.Legendary:
            case TraitPoolsType.Exceptional:
            case TraitPoolsType.Impressive:
            case TraitPoolsType.Normal:
                if (!trait.Visible) continue;
                if (split && !trait.ClassSpecific) {
                    trait.DrawTrait(document.getElementById('TraitPool' + owner + 'General'));
                    generalCounts[owner]++;
                } else {
                    trait.DrawTrait(document.getElementById('TraitPool' + owner));
                    classCounts[owner]++;
                }
                break;
            case TraitPoolsType.Innate:
                trait.DrawTrait(document.getElementById('innateContainer'));
                break;
            case TraitPoolsType.Inhereted:
                trait.DrawTrait(document.getElementById('inheretedContainer'));
                break;
        }
    }
    // In split mode an empty rarity box (either section) hides, and the
    // divider hides when the whole all-class section is empty. In classic
    // mode the five boxes always show and the second section never does.
    var anyGeneral = false;
    tierNames.forEach(function (tier) {
        var classParent = document.getElementById('TraitPool' + tier + 'Parent');
        var generalParent = document.getElementById('TraitPool' + tier + 'GeneralParent');
        if (generalCounts[tier] > 0) anyGeneral = true;
        if (split) {
            classParent.style.display = classCounts[tier] > 0 ? '' : 'none';
            generalParent.style.display = generalCounts[tier] > 0 ? '' : 'none';
        } else {
            classParent.style.display = '';
            generalParent.style.display = 'none';
        }
    });
    var divider = document.getElementById('allClassDivider');
    if (divider) divider.style.display = split && anyGeneral ? '' : 'none';
    updateStatsPanel();
    drawNextBestSkills();
}

//#region STATS SUMMARY PANEL
var TraitAbilityCollectionSummary = {};
var StatsFlattened = {};
function updateStatsPanel(specificNoble = null) {
    TraitAbilityCollectionSummary = {};
    StatsFlattened = {};
    
    if(specificNoble){
        for (var key in specificNoble.InheretedTraits) {
            specificNoble.InheretedTraits[key].TraitAbilityList.forEach(TraitAbility => {
                if (TraitAbilityCollectionSummary[TraitAbility.EffectType] == undefined) {
                    TraitAbilityCollectionSummary[TraitAbility.EffectType] = [TraitAbility];
                } else {
                    var array = TraitAbilityCollectionSummary[TraitAbility.EffectType]
                    array.push(TraitAbility)
                }
            })
        };
        for (var key in specificNoble.InnateTraits) {
            specificNoble.InnateTraits[key].TraitAbilityList.forEach(TraitAbility => {
                if (TraitAbilityCollectionSummary[TraitAbility.EffectType] == undefined) {
                    TraitAbilityCollectionSummary[TraitAbility.EffectType] = [TraitAbility];
                } else {
                    var array = TraitAbilityCollectionSummary[TraitAbility.EffectType]
                    array.push(TraitAbility)
                }
            })
        };
    } else {
        for (var key in InheretedTraitPool) {
            InheretedTraitPool[key].TraitAbilityList.forEach(TraitAbility => {
                if (TraitAbilityCollectionSummary[TraitAbility.EffectType] == undefined) {
                    TraitAbilityCollectionSummary[TraitAbility.EffectType] = [TraitAbility];
                } else {
                    var array = TraitAbilityCollectionSummary[TraitAbility.EffectType]
                    array.push(TraitAbility)
                }
            })
        };
        for (var key in InnateTraitPool) {
            InnateTraitPool[key].TraitAbilityList.forEach(TraitAbility => {
                if (TraitAbilityCollectionSummary[TraitAbility.EffectType] == undefined) {
                    TraitAbilityCollectionSummary[TraitAbility.EffectType] = [TraitAbility];
                } else {
                    var array = TraitAbilityCollectionSummary[TraitAbility.EffectType]
                    array.push(TraitAbility)
                }
            })
        };
    }
    
    for (var key in TraitAbilityCollectionSummary) {
        var arr = TraitAbilityCollectionSummary[key];
        var effMultSoFar = 0;
        arr.forEach(bonus => {
            var mult = parseInt(bonus.EffectMultiplier);
            effMultSoFar += mult;
        })
        StatsFlattened[key] = isNaN(effMultSoFar) ? "(Non Stacking)\n" : effMultSoFar + "%\n";
    };
    var stringSoFar = ""
    stringSoFar += '<ul>';
    for (var key in StatsFlattened) {
        stringSoFar += '<li>' + key + ": " + StatsFlattened[key] + '</li>'
    }
    stringSoFar += '</ul>';
    if(specificNoble){
        return stringSoFar;
    }
    document.getElementById('statsPreviewBox').innerHTML = stringSoFar;
}
//#endregion STATS SUMMARY PANEL

//#region NEXT BEST SKILL PANBEL
var NextBestTraits = {};
function getBestTrait(availableTraits, selectedRole, subFilter) {
    var nextBestTraits = {}
    var validSubFilter = (subFilter != "-" && subFilter != "" && subFilter != null);
    switch (selectedRole) {
        case Roles.Captain:
        case Roles.Knight:
        case Roles.Subjugator:
            getScoreAndSort(NobleFilterEfficiencies.Combat, selectedRole);
            break;
        case Roles.Collier:
            if(validSubFilter){
                getScoreAndSort(NobleFilterEfficiencies.Mining, subFilter);
            } else {
                for (key in availableTraits) {
                    var thisTrait = availableTraits[key];
                    var gen = thisTrait.GetTraitTotal('Mining Rate');
                    var gem = thisTrait.GetTraitTotal('Mining Rate (Gem)') * .9;
                    var met = thisTrait.GetTraitTotal('Mining Rate (Metal)') * .9;
                    var min = thisTrait.GetTraitTotal('Mining Rate (Mineral)') * .9;
                    var rub = thisTrait.GetTraitTotal('Mining Rate (Ruby)') * .4;
                    var sap = thisTrait.GetTraitTotal('Mining Rate (Sapphire)') * .4;
                    var eme = thisTrait.GetTraitTotal('Mining Rate (Emerald)') * .4;
                    var totalScore = gen + gem + min + met + rub + sap + eme;
                    var json = {};
                    json[thisTrait.ID] = totalScore;
                    nextBestTraits[thisTrait.ID] = json;
                }
            }
            break;
        case Roles.Explorer:
            if(validSubFilter){
                getScoreAndSort(NobleFilterEfficiencies.Exploring, subFilter);
            } else {
                for (key in availableTraits) {
                    var thisTrait = availableTraits[key];
                    var dmgTotal = thisTrait.GetTraitTotal('Explore Recovery') * NobleFilterEfficiencies.Exploring['Explore Recovery'];
                    var healthTotal = thisTrait.GetTraitTotal('Dungeon Payout');
                    var totalScore = dmgTotal + healthTotal;
                    var json = {};
                    json[thisTrait.ID] = totalScore;
                    nextBestTraits[thisTrait.ID] = json;
                }
            }
            break;
        case Roles.Merchant:
            for (key in availableTraits) {
                var thisTrait = availableTraits[key];
                var dmgTotal = thisTrait.GetTraitTotal('Trading Costs') * .6;
                var healthTotal = thisTrait.GetTraitTotal('Trade Payout');
                var totalScore = dmgTotal + healthTotal;
                var json = {};
                json[thisTrait.ID] = totalScore;
                nextBestTraits[thisTrait.ID] = json;
            }
            break;
    }

    function getScoreAndSort(filterEfficiencies, selectedRole){
        for (var key in availableTraits) {
            var thisTrait = availableTraits[key];
            var json = {}
            var scoreSoFar = 0;
            for(var eff in filterEfficiencies){
                if (eff == "Specialty") {
                    var specialties = filterEfficiencies.Specialty;
                    if(selectedRole != null){
                        var thisSpecialty = specialties[selectedRole];
                        for (var item in thisSpecialty) {
                            scoreSoFar += thisTrait.GetTraitTotal(item) * thisSpecialty[item];
                        }
                    } else {
                        for(var spec in specialties){
                            for (var item in specialties[spec]) {
                                scoreSoFar += thisTrait.GetTraitTotal(item) * specialties[spec][item];
                            }
                        }
                    }
                    
                } else {
                    scoreSoFar += thisTrait.GetTraitTotal(eff) * filterEfficiencies[eff];
                }
            }
            json[thisTrait.ID] = scoreSoFar;
            nextBestTraits[thisTrait.ID] = json;
        }
    }
    return nextBestTraits;
}

var nextBestArray = [];
var showAllBest = true;
function drawNextBestSkills() {
    var subFilter = document.getElementById('roleSubTypeSelector').value;
    NextBestTraits = getBestTrait(TraitList, SelectedRole, subFilter);
    nextBestArray = [];
    for (key in NextBestTraits) {
        nextBestArray.push(NextBestTraits[key]);
    }
    nextBestArray.sort(function (a, b) {
        return b[Object.keys(b)[0]] - a[Object.keys(a)[0]];
    });
    var holder = document.getElementById('nextBestTraitHolder');
    holder.innerHTML = '';
    var pointContainer = 100;
    var lastContainer = null;
    var count = 0;
    var countMax = Math.min(20, Math.floor(window.innerWidth / 70)); //only print one trait on row per 70 pixels available width
    for (var index in nextBestArray) {
        var trait = nextBestArray[index];
        var score = trait[Object.keys(trait)[0]];
                
        if (InnateTraitPool[Object.keys(trait)[0]] != undefined) continue;
        if (InheretedTraitPool[Object.keys(trait)[0]] != undefined) continue;
        if (!TraitList[Object.keys(trait)[0]].Visible) continue;
        if (count >= countMax && !showAllBest) break;
        if(showAllBest){
            if (score < pointContainer){
                pointContainer = score;
                var newCont = document.createElement('div');
                newCont.classList = "row g-0 position-relative hrBelow hrAbove bestScoreContainers";
                holder.appendChild(newCont);
                lastContainer = newCont;
                var newContLabel = document.createElement('div');
                newContLabel.classList = "bestContainerLabel col-auto hrAbove hrBelow";
                newContLabel.innerText = (score > 0 ? "+" : "") + score;
                lastContainer.appendChild(newContLabel);
            }
        }

        if(showAllBest){
            TraitList[Object.keys(trait)[0]].DrawTrait(lastContainer);
        } else {
            TraitList[Object.keys(trait)[0]].DrawTrait(holder);
        }
        count++;
    }
    if(showAllBest){
        holder.style.paddingLeft = "0px";
        holder.classList.remove("flex-nowrap");
        $("#TraitPoolMythicalParent").hide();
        $("#TraitPoolLegendaryParent").hide();
        $("#TraitPoolExceptionalParent").hide();
        $("#TraitPoolImpressiveParent").hide();
        $("#TraitPoolNormalParent").hide();
        $(".verticalBestUpgradeLabel ").hide();
    } else {
        holder.style.paddingLeft = "12px";
        holder.classList.add("flex-nowrap");
        if($("#TraitPoolMythical").children().length > 0){
            $("#TraitPoolMythicalParent").show();
        } else {
            $("#TraitPoolMythicalParent").hide();
        }
        $("#TraitPoolLegendaryParent").show();
        $("#TraitPoolExceptionalParent").show();
        $("#TraitPoolImpressiveParent").show();
        $("#TraitPoolNormalParent").show();
        $(".verticalBestUpgradeLabel ").show();
    }
}

function toggleTraitRanking(button){
    showAllBest = !showAllBest;
    if(!showAllBest){
        button.innerText = "Rank By Score"
        button.style.background = "green";
        button.style.borderColor = "darkgreen";
    } else {
        button.innerText = "Rank By Tier"
        button.style.background = "";
        button.style.borderColor = "";
    }
    RefreshTraits();
}
//#endregion NEXT BEST SKILL PANEL

//#region BUTTON CONTROLS
function populateRoleType() {
    var temp = document.createDocumentFragment();
    for (var key of Object.keys(Roles)) {
        var opt = document.createElement('option');
        opt.value = Roles[key];
        opt.innerHTML = Roles[key];
        temp.appendChild(opt);
    }
    document.getElementById('roleTypeSelector').innerHTML = '';
    document.getElementById('roleTypeSelector').appendChild(temp);
    document.getElementById('roleTypeSelector').onchange = function () {
        SelectedRole = this.value;
        buildTraitPoolByRole(this.value)
        PopulateSubRoleSelector(this.value);
        RefreshTraits();
    }
    PopulateSubRoleSelector(SelectedRole);
    document.getElementById('roleSubTypeSelector').onchange = function () {
        RefreshTraits();
    }

    var temp2 = document.createDocumentFragment();
    for (var key of Object.keys(TierQuality)) {
        var opt = document.createElement('option');
        opt.classList = TierQuality[key].toLowerCase();
        opt.value = TierQuality[key];
        opt.innerHTML = TierQuality[key];
        temp2.appendChild(opt);
    }
    document.getElementById('nobleTierSelector').innerHTML = '';
    document.getElementById('nobleTierSelector').appendChild(temp2);
}

function PopulateSubRoleSelector(role, selectContainer = "roleSubTypeSelector"){
    switch(role){
        case Roles.Captain:
        case Roles.Subjugator:
        case Roles.Knight:
        case Roles.Merchant:
            $('#' + selectContainer).hide();
            break;
        case Roles.Collier:
        case Roles.Explorer:
            var selectSubCatagory = document.getElementById(selectContainer);
            selectSubCatagory.innerHTML = "";
            var val;
            switch(role){
                case Roles.Collier:
                    val = NobleFilterOptions.Mining;
                    break;
                case Roles.Explorer:
                    val = NobleFilterOptions.Exploring;
                    break;
            }
            var source = NobleFilterEfficiencies[val]?.Specialty;
            if (source != null) {
                $(selectSubCatagory).show();
                for (key in source) {
                    var opt = document.createElement('option');
                    opt.value = key;
                    opt.innerHTML = key;
                    selectSubCatagory.appendChild(opt);
                }
                var opt = document.createElement('option');
                    opt.value = "-";
                    opt.innerHTML = "-";
                    selectSubCatagory.prepend(opt);
                    selectSubCatagory.value = "-";
            } else {
                $(selectSubCatagory).hide();
            }
    }
}

//#endregion BUTTON CONTROLS
