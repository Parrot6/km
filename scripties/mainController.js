//Hijack error logger for mobile debugging
// var originalError = console.error;
//   console.error = function (...args){
//     originalError(args);
//     document.getElementById('errorLog').innerHTML += "Error: " + args.toString() + "\n";
//   }
// var originalLogger = console.log;
//   console.log = function (...args){
//     originalLogger(args);
//     document.getElementById('errorLog').innerHTML += "- " + args.toString() + "\n";
//   }
// Get the textarea element
const consoleOutput = document.getElementById('errorLog');

window.onerror = function (message, source, lineno, colno, error) {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: true });
    const errorMsg = `[${timestamp}] [ERROR] ${message} at ${source}:${lineno}:${colno}\n`;
    consoleOutput.value += errorMsg;
    consoleOutput.scrollTop = consoleOutput.scrollHeight;
    return false;
};

//#region NETWORK
// Trait icons are loaded by name convention (icon_lg_traits_<name>_mRes.png)
// with no per-file versioning. When an icon's CONTENT is replaced under the
// same name — e.g. the Formidable template art (2026-11-29) — bump this
// suffix, or browsers keep serving the old art from cache and screenshot
// detection silently matches against the wrong picture.
var IconUrlSuffix = "_mRes.png?v=6";

// Same underlying mod, different display names by source: trait text
// says "Trading Costs" / "Trading Payout", talents and gear say
// "Trade Cost Efficiency" / "Trade Payout" (mod.*.trade.cost /
// .payout). Canonicalise so they stack as ONE stat everywhere stats
// are summed, scored or displayed (Parrot6, 2026-12-19).
// Same split, audited 2026-12-19: traits say "Army Deploy Cost Eff."
// and "Jailbreak" where talents say "Army Deploy Cost Efficiency" /
// "Jailbreak Success"; traits use the long DPS (Arrow/Bolt/Boulder)
// and Tank (Medium/Heavy/Light) forms where talents and gear use
// DPS (Arr/Blt/Bldr) and Tank (M/H/L) — gear even spells some
// "Tank (L)  Health" with a double space. Canonical form is the long
// one (it matches the Rank scoring weights). Gear's "Offense vs.
// Structures" is the trait/Rank name "Bonus Damage to Structures"
// (armyEstimate already aliased that pair).
var StatNameAliases = {
    "Trading Costs": "Trade Cost Efficiency",
    "Trading Payout": "Trade Payout",
    "Trading speed": "Trading Speed",
    "Army Deploy Cost Eff.": "Army Deploy Cost Efficiency",
    "Jailbreak": "Jailbreak Success",
    "Offense vs. Structures": "Bonus Damage to Structures"
};
function canonicalStatName(name) {
    var n = String(name || '').trim().replace(/\s+/g, ' ');
    if (StatNameAliases[n]) return StatNameAliases[n];
    return n
        .replace(/\(Arr\)/g, '(Arrow)')
        .replace(/\(Blt\)/g, '(Bolt)')
        .replace(/\(Bldr\)/g, '(Boulder)')
        .replace(/Tank \(M\)/g, 'Tank (Medium)')
        .replace(/Tank \(H\)/g, 'Tank (Heavy)')
        .replace(/Tank \(L\)/g, 'Tank (Light)');
}

// Status traits a baby can never inherit: Inbred / Bastard and the
// whole 'Special' category (Married, Heartbreak, Frail, Prisoner,
// Ransomed, Condemned, dungeon cooldowns, potions) describe the
// parent, so they are not inheritance entries anywhere — not in
// Unique/Matching/Total pair counts, not in Classic Avg IT, and
// never rolled by a simulation. One shared exclusion, by name
// (the sim engines' 'Other' category skip alone let 'Special'
// leak in as inheritable; Inbred/Bastard are 'Other'). Record
// Babies excluded Inbred/Bastard/Married by name; every
// counting/sim site now matches, Special included (Matthew,
// 2026-12-20). The traits themselves stay on the noble; breeding
// scores (Rank suitor, Compare All Classic) give them no credit,
// while regular non-breeding rankings and the noble's own stats
// still count them fully. 'Other' negatives are unchanged: sims
// skip the category, counts still include them.
var NonInheritableTraitNames = {
    Inbred: true, Bastard: true,
    'Small Dungeon Cooldown': true, 'Med. Dungeon Cooldown': true,
    'Large Dungeon Cooldown': true, Married: true, Heartbreak: true,
    Frail: true, Prisoner: true, Ransomed: true, Condemned: true,
    'Drink Me Drink': true, 'Eat Me Cookie': true,
    'Head Shrinking Powder': true
};
var NonInheritableTierSuffixes = ['Exceptional', 'Impressive', 'Legendary', 'Mythical', 'Normal'];
function traitBaseNameOfId(id) {
    id = String(id || '');
    for (var i = 0; i < NonInheritableTierSuffixes.length; i++) {
        var tn = NonInheritableTierSuffixes[i];
        if (id.length > tn.length && id.slice(-tn.length) === tn) return id.slice(0, id.length - tn.length);
    }
    return id;
}
// id and/or trait object, either may be missing: the stored entry's
// Name wins, else the ID's base name (Trait ID = name + tier name).
function traitIsNonInheritable(id, t) {
    var name = (t && t.Name) || traitBaseNameOfId(id || (t && t.ID));
    if (NonInheritableTraitNames[name]) return true;
    // Whole 'Special' category, in case a stored entry's name
    // spelling drifts from the list above.
    return !!(t && t.Catagory && t.Catagory.includes && t.Catagory.includes('Special'));
}
// Countable (inheritable) trait entries on a noble, both lists,
// either stored shape (map keyed by trait ID, or array).
function countableTraitTotal(noble) {
    var total = 0;
    [noble && noble.InheretedTraits, noble && noble.InnateTraits].forEach(function (list) {
        if (!list) return;
        if (Array.isArray(list)) {
            list.forEach(function (t) { if (t && !traitIsNonInheritable(t.ID, t)) total++; });
        } else {
            for (var id in list) if (!traitIsNonInheritable(id, list[id])) total++;
        }
    });
    return total;
}

function BaseUrl(path) {
    if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
        return '../' + path;
    } else {
        return './' + path;
    }
}
function ApiUrl(path) {
    return 'https://parrot6.com/KM/' + path;
}
//#endregion NETWORK

// START ENGINES
function kmRefreshVersionLabel() {
    if (!('caches' in window)) return;
    caches.keys().then((keys) => {
        const versions = keys
            .map((k) => { const m = k.match(/^km-optimizer-v(.+)$/); return m ? m[1] : null; })
            .filter(Boolean)
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        const label = document.getElementById('kmVersionLabel');
        if (label && versions.length) {
            label.textContent = 'v' + versions[versions.length - 1] + ' - Click To Clear Cache';
        }
    }).catch(() => { /* keep the static label */ });
}

function mainControllerEngage() {
    //Trait Builder Tab
    initializeTraitScreen();

    //Trait Table Tab
    //populateDatatable();

    //Nobles Tab
    initializeNoblesScreen();

    //Trading Post
    //initializeTradingScreen();

    // The version label reflects the actually-running service worker cache
    // (km-optimizer-vX.Y), so it can never drift from the real build again.
    // It is re-read when a new worker takes control: on the load that
    // installs a new build the worker activates a moment AFTER this runs,
    // and the label used to show the previous version until a second
    // refresh, which read as "the update needs two refreshes".
    kmRefreshVersionLabel();
    // What's New popup: once per release, latest version only (whatsNew.js).
    if (typeof maybeShowWhatsNew === 'function') { maybeShowWhatsNew(); }

    if ('serviceWorker' in navigator) {
        if (window.location.hostname != 'localhost') {
        // The worker script is registered under a URL that carries the
        // deploy's build stamp (index.html <meta name="km-build">): this
        // host's server cache pins fixed URLs, so every deploy registers a
        // URL the host has never served and the worker always updates.
        // Bump v together with the cache name inside sw.js.
        const kmBuild = (window.kmUpdate && kmUpdate.runningBuild()) || 'dev';
        const swUrl = new URL('sw.js?v=455&b=' + encodeURIComponent(kmBuild), window.location.href);
        const swScope = new URL('./', window.location.href).href;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            kmRefreshVersionLabel();
            if (typeof maybeShowWhatsNew === 'function') { maybeShowWhatsNew(); }
        });
        navigator.serviceWorker.register(swUrl, { scope: swScope })
            .then((reg) => {
                console.log('Service Worker Registered', reg);
                if (reg.update) { try { const p = reg.update(); if (p && p.catch) p.catch(() => { /* offline */ }); } catch (e) { /* noop */ } }
                reg.addEventListener('updatefound', () => {
                    const newWorker = reg.installing;
                    newWorker.onstatechange = () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // The worker skipWaiting()s on install; fallback.
                            newWorker.postMessage({ action: 'skipWaiting' });
                        }
                    };
                });
            })
            .catch((error) => {
                console.error('Service Worker Registration Failed:', error.message);
            });
        }
    }

    // Foreground-return update check (kmUpdate.js): reloads once into a
    // newer deploy when the app comes back from the background.
    // [km-resume-update]
    if (window.kmUpdate) { kmUpdate.create().install(); }

    if (window.kmSync) kmSync.init();
}

//#region GLOBALS
const TierQuality = {
    Mythical: "Mythical",
    Legendary: "Legendary",
    Exceptional: "Exceptional",
    Impressive: "Impressive",
    Normal: "Normal"
}
const NumericalTierQuality = {
    4: "Mythical",
    3: "Legendary",
    2: "Exceptional",
    1: "Impressive",
    0: "Normal"
}
const TierQualityNumerical = {
    "Mythical" : 4,
    "Legendary" : 3,
    "Exceptional" : 2,
    "Impressive" : 1,
    "Normal" : 0
}
const MythicalTiers = {
    0: "1-1",
    1: "1-2",
    2: "1-3",
    3: "2-1",
    4: "2-2",
    5: "2-3",
    6: "3-1",
    7: "3-2",
    8: "3-3",
    9: "4-1",
    10: "4-2",
    11: "4-3",
    12: "5-1",
    13: "5-2",
    14: "5-3",
}
const TraitPoolsType = {
    Mythical: "Mythical",
    Legendary: "Legendary",
    Exceptional: "Exceptional",
    Impressive: "Impressive",
    Normal: "Normal",
    Inhereted: "Inhereted",
    Innate: "Innate"
}
const TraitCatagories = {
    Combat: "Combat",
    Interaction: "Interaction",
    Trading: "Trading",
    Exploration: "Exploration",
    Mining: "Mining",
    Other: "Other",
    Special: "Special"
};
const TraitAbilityType = {
    Percent: "Percent",
    Multiplier: "Multiplier"
};
var Nobles = {};
var Noble1 = null;
var Noble2 = null;
var TraitList = {}; //Traits
var InheretedTraitPool = {};
var InnateTraitPool = {};
var MythicalTraitPool = {}; //Unselected Traits
var LegendaryTraitPool = {}; //Unselected Traits
var ExceptionalTraitPool = {}; //Unselected Traits
var ImpressiveTraitPool = {}; //Unselected Traits
var NormalTraitPool = {}; //Unselected Traits
var SelectedPool = InnateTraitPool;
var SelectedPoolType = TraitPoolsType.Innate;
const wikiTables = [Combat, Interaction, Trading, Exploration, Mining, Other, Special];
//#endregion


//#region CLASSES AND TYPES
class Trait {
    ID = null;
    Name = null;
    Catagory = [TraitCatagories.Other];
    TraitAbilityList = [];
    ImageUrl = null;
    TraitCardHTML = null;
    MythicTier = null;
    Owner = null;
    Tier = 0;
    Visible = false;
    constructor(name, catagory, trait, tier, MythicTier = null, copy = false, onEnterLambda = null, onLeaveLambda = null) {
        this.Name = name;
        this.Catagory = catagory;
        this.TraitAbilityList = trait;
        this.ImageUrl = BaseUrl("assets/Icons/icon_lg_traits_") + name.toLowerCase().replaceAll('-', '').replaceAll(' ', '').replaceAll('(', '_').replaceAll(')', '').replaceAll('.', '') + IconUrlSuffix;
        this.Tier = tier;
        this.SetMythicTier(MythicTier);
        switch (tier) {
            case 4:
                this.ID = name + TraitPoolsType.Mythical;
                this.Owner = TraitPoolsType.Mythical;
                if(this.MythicTier == null) this.SetMythicTier(MythicalTiers[0]);
                MythicalTraitPool[this.ID] = this;
                break;
            case 3:
                this.ID = name + TraitPoolsType.Legendary;
                this.Owner = TraitPoolsType.Legendary;
                LegendaryTraitPool[this.ID] = this;
                break;
            case 2:
                this.ID = name + TraitPoolsType.Exceptional;
                this.Owner = TraitPoolsType.Exceptional;
                ExceptionalTraitPool[this.ID] = this;
                break;
            case 1:
                this.ID = name + TraitPoolsType.Impressive;
                this.Owner = TraitPoolsType.Impressive;
                ImpressiveTraitPool[this.ID] = this;
                break;
            case 0:
                this.ID = name + TraitPoolsType.Normal;
                this.Owner = TraitPoolsType.Normal;
                NormalTraitPool[this.ID] = this;
                break;
            default:

        }

        this.traitCardHtmlBuilder(copy, onEnterLambda, onLeaveLambda);
    }
    copy(onEnterLambda = null, onLeaveLambda = null, mythicTier = null) {
        var copy = new Trait(this.Name, this.Catagory, this.TraitAbilityList, this.Tier, this.MythicTier, true, onEnterLambda, onLeaveLambda);
        if(mythicTier) copy.SetMythicTier(mythicTier);
        return copy;
    }
    traitCardHtmlBuilder(copy = false, onEnterLambda, onLeaveLambda) {
        var newCol = document.createElement('div')
        newCol.className = "col-auto traitIconHolder g-0"
        if (this.MythicTier) {
            newCol.className += " mythicTier mythicTier" + this.MythicTier;

            const badge = document.createElement('span');
            badge.className = 'mythic-badge';
            badge.textContent = this.MythicTier;

            if (!copy){
            badge.className = 'mythic-badge editable';
            badge.addEventListener('click', (event) => {
                event.stopPropagation();

                // Prevent multiple dropdowns
                if (newCol.querySelector('.mythic-dropdown')) return;

                // Create dropdown
                const dropdown = document.createElement('select');
                dropdown.className = 'mythic-dropdown';
                dropdown.style.position = 'absolute';
                dropdown.style.bottom = '30px';
                dropdown.style.right = '0';
                dropdown.style.zIndex = '20';

                // Populate dropdown (only tiers this trait actually has ultra data for)
                var tierCount = ultraTierCount(this.Name);
                Object.entries(MythicalTiers).forEach(([key, value]) => {
                    if (tierCount > 0 && parseInt(key) >= tierCount) return;
                    const option = document.createElement('option');
                    option.value = value;
                    option.textContent = value;
                    if (value === this.MythicTier) option.selected = true;
                    dropdown.appendChild(option);
                });

                // Handle selection
                dropdown.addEventListener('change', () => {
                    this.SetMythicTier(dropdown.value);
                    badge.textContent = this.MythicTier;
                    newCol.className = newCol.className.replace(/mythicTier\d-\d/g, `mythicTier${this.MythicTier}`);
                    dropdown.remove(); // Remove on selection
                });

                // Append and focus dropdown
                newCol.appendChild(dropdown);
                dropdown.focus();
            });
            }

            newCol.appendChild(badge);
        }
        var img = document.createElement('img');
        img.className = "traitIcon TraitTier" + this.Tier;
        img.id = this.Name + this.Tier;
        img.src = this.ImageUrl;
        
        newCol.appendChild(img);
        this.TraitCardHTML = newCol;

        //hover on for copies as well.
        this.TraitCardHTML.onmouseenter = () => { previewTraitBox(this); };
        this.TraitCardHTML.onmouseleave = () => { hideNoblePreviewCard(this); };
        if (!copy) {
            this.TraitCardHTML.onclick = () => {
                if (traittouchtime[this.Name] == undefined || traittouchtime[this.Name] == 0) {
                    // set first click
                    previewTraitBox(this);
                    traittouchtime[this.Name] = new Date().getTime();
                } else {
                    // compare first click to this click and see if they occurred within double click threshold
                    if (((new Date().getTime()) - traittouchtime[this.Name]) < 800) {
                        handleCardClick(this);
                        hideNoblePreviewCard(this);
                        traittouchtime[this.Name] = 0;
                    } else {
                        // not a double click so set as a new first click
                        traittouchtime[this.Name] = new Date().getTime();
                    }
                }
            };
        } else {
            if (onEnterLambda != null) this.TraitCardHTML.onmouseenter = () => { onEnterLambda(this); };
            if (onLeaveLambda != null) this.TraitCardHTML.onmouseleave = () => { onLeaveLambda(this); };
        }
    }
    SetMythicTier(value) {
        if(this.MythicTier == value) return;
        this.MythicTier = value;
        if(this.MythicTier) {
           this.TraitAbilityList = getUltraTraitAbilityList(this.Name, this.Catagory, Object.keys(MythicalTiers).find(key => MythicalTiers[key] === value)) ?? this.TraitAbilityList;
        }
    }
    Deselect() {
        switch (this.Tier) {
            case 4:
                this.Owner = TraitPoolsType.Mythical;
                break;
            case 3:
                this.Owner = TraitPoolsType.Legendary;
                break;
            case 2:
                this.Owner = TraitPoolsType.Exceptional;
                break;
            case 1:
                this.Owner = TraitPoolsType.Impressive;
                break;
            case 0:
                this.Owner = TraitPoolsType.Normal;
                break;
            default:

        }
    }
    DrawTrait(container) {
        container.appendChild(this.TraitCardHTML);
    }
    GetTraitTotal(type) {
        var totalSoFar = 0;
        var want = canonicalStatName(type);
        this.TraitAbilityList.forEach(ability => {
            if (canonicalStatName(ability.EffectType) == want) {
                totalSoFar += parseInt(ability.EffectMultiplier);
            }
        });
        return totalSoFar;
    }
    GetTraitCount(type) {
        var totalSoFar = 0;
        var want = canonicalStatName(type);
        this.TraitAbilityList.forEach(ability => {
            if (canonicalStatName(ability.EffectType) == want) {
                if (parseInt(ability.EffectMultiplier) > 0) {
                    totalSoFar += 1;
                } else {
                    totalSoFar -= 1;
                }
            }
        });
        return totalSoFar;
    }
}
var traittouchtime = {};
class TraitAbility {
    EffectMultiplier = 0;
    EffectType = null;
    EffectMultiplierType = TraitAbilityType.Percent;

    constructor(effectMultiplier, effectType) {
        this.EffectMultiplier = effectMultiplier;
        this.EffectType = effectType;
    }
    toString() {
        return this.EffectMultiplier + " " + this.EffectType;
    }
}
//#endregion CLASSES AND TYPES

//Raw Traits List
function buildTraitList() {
    TraitList = {};

    doList(Combat, TraitCatagories.Combat);
    doList(Interaction, TraitCatagories.Interaction);
    doList(Trading, TraitCatagories.Trading);
    doList(Exploration, TraitCatagories.Exploration);
    doList(Mining, TraitCatagories.Mining);
    doList(Other, TraitCatagories.Other);
    doList(Special, TraitCatagories.Special);

    function doList(rawTraitList, catagory) {
        rawTraitList.forEach(row => {
            var traits = traitFactory(row, catagory);
            traits.forEach(trait => {
                if (TraitList[trait.ID] !== undefined) {
                    TraitList[trait.ID].Catagory = TraitList[trait.ID].Catagory.concat(trait.Catagory);
                } else {
                    TraitList[trait.ID] = trait;
                }
            })
        })
    }
}

//Raw Traits List Copy
function buildTraitCopy() {
    var AllTraitList = {};

    doList(Combat, TraitCatagories.Combat);
    doList(Interaction, TraitCatagories.Interaction);
    doList(Trading, TraitCatagories.Trading);
    doList(Exploration, TraitCatagories.Exploration);
    doList(Mining, TraitCatagories.Mining);
    doList(Other, TraitCatagories.Other);
    doList(Special, TraitCatagories.Special);

    function doList(rawTraitList, catagory) {
        rawTraitList.forEach(row => {
            var traits = traitFactory(row, catagory);

            traits.forEach(trait => {
                if (AllTraitList[trait.ID] !== undefined) {
                    AllTraitList[trait.ID].Catagory = AllTraitList[trait.ID].Catagory.concat(trait.Catagory);
                } else {
                    AllTraitList[trait.ID] = trait;
                }
            })
        })
    }

    return AllTraitList;

}

function traitFactory(rowString, traitCatagory) {
    var { effectList, name } = traitAbilityListFactory(rowString);
    var TraitCluster = [];
    var tier = 0;
    effectList.forEach(effect => {
        if (effect.length > 0) {
            TraitCluster.push(new Trait(name, [traitCatagory], effect, tier))
        }
        tier++;
    })
    return TraitCluster;
}

function traitAbilityListFactory(rowString) {
    var rowPieces = rowString.split(',');
    var name = rowPieces[0];
    var effectList = [];
    for (var x = 1; x < rowPieces.length; x++) {
        var traitAbilityList = [];
        var effects = rowPieces[x] == "" ? [] : rowPieces[x].split('&');

        for (var y = 0; y < effects.length; y++) {
            var thisEffect = effects[y].trim();
            var traitEffectMult = thisEffect.substring(0, thisEffect.indexOf(' '));
            var traitType = thisEffect.substring(thisEffect.indexOf(' ') + 1);
            traitAbilityList.push(new TraitAbility(traitEffectMult, traitType));
        }
        effectList.push(traitAbilityList);
    }
    return { effectList, name };
}

function ultraTierCount(traitname){
    var count = 0;
    Ultras.forEach(row => {
        var rowPieces = row.split(',');
        if (rowPieces[0] === traitname){
            count = traitAbilityListFactory(row).effectList.length;
        }
    });
    return count;
}

function getUltraTraitAbilityList(traitname, traitcatagory, index){
    var value = null;
    Ultras.forEach(row => {
        var rowPieces = row.split(',');
        if (rowPieces[0] === traitname){
            var { effectList, name } = traitAbilityListFactory(row);
            value = effectList[index];
        }     
    });
    if(!value) {
        console.log("Could not find ultra ability for ", traitname, index);
    }
    return value;
}

function previewTraitBox(trait) {
    const previewBox = document.getElementById('nobleTraitPreviewBox');
    previewBox.style.display = "block";
    if ($(window).width() < 600) {
        previewBox.style.position = "fixed"
        previewBox.style.left = 0;
        previewBox.style.top = "10%";
        previewBox.style.width = "100%";
        if ($(trait.TraitCardHTML).offset().top < $('#nobleTraitPreviewBox').offset().top + $('#nobleTraitPreviewBox').height()) {
            previewBox.style.top = "40%";
        }
    } else {
        //console.log(X, Y);
        previewBox.style.position = "absolute";
        previewBox.style.width = "250px";
        previewBox.style.left = Math.min($(trait.TraitCardHTML).offset().left + 60, $(window).width() - 250);
        if ($(trait.TraitCardHTML).offset().top + 60 > window.outerHeight - 300) {
            previewBox.style.top = $(trait.TraitCardHTML).offset().top - 160;
        } else {
            previewBox.style.top = $(trait.TraitCardHTML).offset().top + 60;
        }
    }
    document.getElementById('nobleTraitPreviewImage').src = trait.ImageUrl;
    document.getElementById('nobleTraitPreviewImage').classList = "traitIcon TraitTier" + trait.Tier;
    document.getElementById('nobleTraitPreviewName').innerText = trait.Name + " (" +  NumericalTierQuality[trait.Tier] + ")";
    document.getElementById('nobleTraitPreviewTextContaier').innerHTML = '';
    for (var x = 0; x < trait.TraitAbilityList.length; x++) {
        var effect = trait.TraitAbilityList[x].toString();
        var row = document.createElement('div');
        row.className = "col-12";
        row.innerText = effect;
        row.style.color = "black";
        row.style.fontWeight = "500";
        row.style.marginTop = "4px";
        row.style.borderRadius = "8px";
        row.style.padding = "0 4 0 4";
        switch (trait.Tier) {
            case 0:
                row.style.marginTop = "8px";
                row.style.backgroundColor = 'gray';
                break;
            case 1:
                row.style.backgroundColor = 'lightgreen';
                break;
            case 2:
                row.style.backgroundColor = 'lightblue';
                break;
            case 3:
                row.style.backgroundColor = 'purple';
                break;
            default:
                row.style.backgroundColor = 'gray';
        }

        document.getElementById('nobleTraitPreviewTextContaier').appendChild(row)
    }
}

function hideNoblePreviewCard(trait) {
    document.getElementById('nobleTraitPreviewBox').style.display = "none";
    document.getElementById('nobleTraitPreviewBox').blur();
}


function createJsonInput(json, container, onupdate = () => { console.log("update") }) {
    for (key in json) {
        var row = document.createElement('div');
        row.classList = "row mb-1";
        var label = document.createElement('label');
        label.classList = "col-auto";
        label.innerText = key + " :";
        label.style.display = "flex";
        label.style.alignItems = "center";
        label.style.fontWeight = "800";

        var input = document.createElement('input');
        input.classList = "col me-3";
        input.style.borderEndEndRadius = "16px";
        input.style.borderStartEndRadius = "16px";
        input.value = json[key]
        row.appendChild(label);
        row.appendChild(input);

        input.setAttribute('data-id', key);
        input.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                // Cancel the default action, if needed
                e.preventDefault();
                const modalId = e.target.dataset.id;
                json[modalId] = parseInt(e.target.value);
                onupdate();
            }
        })
        input.addEventListener("focusout", (e) => {
            e.preventDefault();
            const modalId = e.target.dataset.id;
            json[modalId] = parseInt(e.target.value);
            onupdate();
        })
        container.appendChild(row);
    }
}

window.mobileCheck = function () {
    let check = false;
    (function (a) { if (/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i.test(a) || /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0, 4))) check = true; })(navigator.userAgent || navigator.vendor || window.opera);
    return check;
};


function saveState(allowEmptyRoster) {
    if (Nobles == {} || Nobles == [] || Nobles == null || JSON.stringify(Nobles) == "" || JSON.stringify(Nobles) == '[]') {
        return;
    }
    // Never let an empty in-memory roster overwrite a stored one: an empty
    // Nobles here can mean the roster failed to load (e.g. a script failed
    // on a half-deployed build), not that the player deleted everyone.
    // The deliberate delete paths (deleteNoble, deleteAllImportedNobles)
    // pass allowEmptyRoster after journaling the deletions for sync.
    var skipRosterWrite = false;
    if (!allowEmptyRoster && Object.keys(Nobles).length === 0) {
        var storedCount = 0;
        try { storedCount = Object.keys(JSON.parse(localStorage['Nobles'] || '{}')).length; } catch (e) { storedCount = 0; }
        if (storedCount > 0) {
            skipRosterWrite = true;
            if (window.console && console.warn) console.warn('[saveState] refused to overwrite a stored roster of ' + storedCount + ' nobles with an empty in-memory roster');
        }
    }
    // A roster that was never loaded is never written: the in-memory
    // copy then holds only what something else put there (a cloud
    // install), and writing it would replace the whole stored roster.
    if (!allowEmptyRoster && !NoblesRosterLoaded && localStorage['Nobles']) {
        skipRosterWrite = true;
        if (window.console && console.warn) console.warn('[saveState] roster not loaded yet; stored roster left untouched');
    }
    if (!skipRosterWrite) {
        var toStore = Nobles;
        var skippedKeys = Object.keys(NoblesLoadSkipped);
        if (skippedKeys.length) {
            // Keep records that failed to load, unless the same key or
            // uuid now holds a live noble.
            var liveUuids = {};
            Object.keys(Nobles).forEach(function (k) { if (Nobles[k] && Nobles[k].UUID) liveUuids[Nobles[k].UUID] = true; });
            toStore = Object.assign({}, Nobles);
            skippedKeys.forEach(function (k) {
                var rec = NoblesLoadSkipped[k];
                if (toStore[k] || (rec && rec.UUID && liveUuids[rec.UUID])) { delete NoblesLoadSkipped[k]; return; }
                toStore[k] = rec;
            });
        }
        localStorage['Nobles'] = JSON.stringify(toStore);
    }
    // Borrowed (alliance) breeders are never persisted as nobles: only the
    // descriptor {source:'alliance', alliance_id, uuid, owner_display_name}
    // is recorded, and the noble is re-fetched from the pool on load (§8.3).
    localStorage['SelectedXX'] = (SelectedXX && !SelectedXX.AllianceBorrowed) ? SelectedXX.Name : null;
    localStorage['SelectedXY'] = (SelectedXY && !SelectedXY.AllianceBorrowed) ? SelectedXY.Name : null;
    if (SelectedXX && SelectedXX.AllianceBorrowed) {
        localStorage['SelectedXXBorrowed'] = JSON.stringify(SelectedXX.AllianceBorrowed);
    } else {
        localStorage.removeItem('SelectedXXBorrowed');
    }
    if (SelectedXY && SelectedXY.AllianceBorrowed) {
        localStorage['SelectedXYBorrowed'] = JSON.stringify(SelectedXY.AllianceBorrowed);
    } else {
        localStorage.removeItem('SelectedXYBorrowed');
    }

    localStorage['playerNameInput'] = document.getElementById('playerNameInput').value;
    // The Tools-sheet Shard / Alliance Code inputs were removed (the
    // Alliance Portal supersedes them); their last saved localStorage
    // values are left in place for the legacy readers that still use
    // them (kmSync identity claim, legacy noble listings).

    localStorage['mapHomeX'] = MapHome.X;
    localStorage['mapHomeY'] = MapHome.Y;

    localStorage['quickbarLinks'] = JSON.stringify(quickbarLinks);
    if (window.kmSync) kmSync.notifyDirty();
}


Tutorials = {
    icons: {
        "#1": "Select a Noble role.",
        "Img1": "iconStep1",
        "hr1": "",
        "#2": "Select Inherited or Innate Box to add traits to it.",
        "Img2": "iconStep2",
        "hr2": "",
        "#3": "Double click traits to add or remove them from the noble.",
        "hr3": "",
        "[  Stats  ]": "Mouse over this button to preview stats, double click to copy to clipboard.",
        "hr4": "",
        "[ Save Noble ]": "Add or Update (same name) a noble! View existing nobles on the noble tab.",
        "Img3": "iconStep3",
        "hr5": "",
        "[ Reset ]": "Reset the noble builder back to default."
    },
    nobles: {
        "[  Select  ]": "Select this noble to use in the Trading tab. Navigate there after.",
        "hr1": "",
        "[ Breeding ]": "Select one XY noble and one XX noble to breed with on the Nursery tab.",
        "Img1": "noblesStep1",
        "Img2": "noblesStep2",
        "hr2": "",
        "[ Share ]": "Click the discord button to view available discords to share the noble to.",
        "hr3": "",
        "[ Edit ]": "Load this noble into the Builder tab. Make changes and press [Save Noble].",
        "hr4": "",
        "[ Delete ]": "Delete this noble."
    },
    nursery: {
        "#1": "First go to the Nobles tab and select a (XX) and (XY) nobles to breed with.",
        "hr1": "",
        "#2": "Enter a number of babies to simulate (suggest max batches of 1,000-10,000), then press [Make X Babies].",
        "Img1": "nurseryStep1",
        "hr2": "",
        "#3": "Scroll down to browse results. Hover [Stats Summary] to get a summary. Use the Filter drop down to show specific IT babies.",
        "hr3": "",
        "[ Stats Summary ]": "Mouse over this to see current baby summary. Double click to copy to your clipboard.",
        "hr4": "",
        "[ Delete Babies ]": "Clear all baby results.",
        "hr5": "",
        "[ Record Baby ]": "Open window to record baby results.",
        "br1": "",
        "-#1": "Select a XX and XY couple on the nobles tab to match your in game couple.",
        "-#2": "Click [ Record Baby ]. At the top select: 'Current Selected XX and XY'.",
        "-#3": "Produce your baby in-game then fill out the inputs below marking how many of each quality trait you inhereted.",
        "Img2": "nurseryStep3",
        "br2": "",
        "-#4": "You may also input your Added Quality Bonuses from Underwear and Research (both partners with lvl 4 exceptional underwear = 150% exceptional chance). If you have suspicious offspring all the 'Added %' inputs should be 100% or greater.",
        "[ Submit ]": "Press Submit!",
        "br3": "",
        "-#5": "The dropdown at the top should now include a new couple. Select an existing couple to see their baby history and add new babies. Babies created via 'Current Selected XX and XY' will still add the their respective couples results even if that couple is not specifically selected."
    },
    army: {
        "#1": "Plan your armies in templates. Pick a template from the list at the top, or choose \"+ New template\u2026\" to start one. The pencil renames it and the bin deletes it.",
        "hr1": "",
        "[ + Army ]": "Add another army to the selected template.",
        "hr2": "",
        "[ Import ]": "Fill a template from screenshots of an army's own screen.",
        "hr3": "",
        "#2": "Tap a troop's picture to choose its unit type (one row per type, highest tier first), or use the dropdown under it. Tap a champion picture to pick a champion.",
        "hr4": "",
        "#3": "Set a Commander to use that noble's level."
    },
    map: {
        "[ Show Legend ]": "View List of Ores. Hover ore options to see highlighted locations on the map. Click ore options to keep those selections toggled on.",
        "hr6": "",
        "[ Add Pins ]": "Add pins to mark things on the map. Select the Home pin to change your default map/home location. Press print pins to copy all pin locations to your clipboard. You can share these with Parrot6 to add them to the map.",
        "Img1": "mapStep1",
        "hr7": "",
        "[ Select States ]": "Select states on the map with various colors. This can be useful for Capitol Arbitration talks and coordinating. Press [Print Selections] to get a text CSV breakdown of the selections.",
        "Img2": "mapStep2",
        "hr8": "",
        "[ Disable/Enable Zoom ]": "Toggle between fullscreen and zoomed map.",
        "hr1": "",
        "[ Zoom In ]": "Increase the zoom level. (zoom closer)",
        "hr2": "",
        "[ Zoom out ]": "Decrease the zoom level. (zoom out)",
        "hr3": "",
        "[ Home ]": "Move map to your Home location.",
        "hr4": "",
        "[ Following Cursor ]": "Toggle whether the map should follow your cursor while Zoom is enabled. If Following cursor is disabled you can move the map with Arrow Directional Pad(below) instead.",
        "hr5": "",
    },
    trading: {
        "#1": "First, [Select] a noble on the Nobles tab.",
        "hr1": "",
        "#2": "Press [Tune Input] to match your ingame values with that nobles to the calculator.",
        "Img1": "tradingStep1",
        "hr2": "",
        "#3": "Inputs will appear inside of the common emerald trade down option. Open the marketplace in game and input the values you see in game.",
        "Img2": "tradingStep2",
        "hr3": "",
        "#4": "Press Tune Inputs again to hide inputs when finished.",
        "hr4": "",
        "#5": "Look below at the Trade Payout and Trade Cost tables to see what additional payout and cost you need to get improved trades."
    },
    tools: {

    },
    noblesOnline: {
        "Enable Marketplace Options in Nobles Tab": "Enter a username to attach with your uploaded nobles. I suggest matching your ingame name.",
        "hr0": "",
        "Selected Shard": "Enter your shard ID (ie: b035).",
        "Find your Shard": "In game to to Player Profile > Settings > Account > Shard",
        "hr1": "",
        "[ Load Nobles from Shard ]": "Press to load any saved nobles from the the 'Selected Shard' input."
    },
    tools: {
        Tools: "All other tabs, tools, resources will be on this catch-all menu!"
    }
}
function showHelpPopup() {
    $('#helpPopup').show();
    var contentHolder = document.getElementById('helpPopupContent');
    contentHolder.innerHTML = "";
    var tab = window.location.href.split("#")[1];
    var title = document.getElementById('helpPopupTitle');
    title.innerText = "Help";
    switch (tab) {
        case "icons": {
            title.innerText = "Noble Builder Help";
            createHelpDialog(Tutorials.icons);
            break;
        }
        case "nobles": {
            title.innerText = "Nobles Help";
            createHelpDialog(Tutorials.nobles);
            break;
        }
        case "nursery": {
            title.innerText = "Nursery Help";
            createHelpDialog(Tutorials.nursery);
            break;
        }
        case "army": {
            title.innerText = "Army Help";
            createHelpDialog(Tutorials.army);
            break;
        }
        case "map": {
            title.innerText = "Map Help";
            createHelpDialog(Tutorials.map);
            break;
        }
        case "trading": {
            title.innerText = "Tading Help";
            createHelpDialog(Tutorials.trading);
            break;
        }
        case "noblesOnline": {
            title.innerText = "Noble Marketplace Help";
            createHelpDialog(Tutorials.noblesOnline);
            break;
        }
        case "tools": {
            title.innerText = "Tools Help";
            createHelpDialog(Tutorials.tools);
            break;
        }
        default: {
            hideHelpPopup();
        }
    }

    function createHelpDialog(source) {
        for (key in source) {
            var thisItem = source[key];
            if (key.indexOf("Img") >= 0) {
                var imgHolder = document.createElement('div');
                imgHolder.classList = "col-auto";
                var img = document.createElement('img');
                img.src = BaseUrl("assets/Images/Tutorials/" + thisItem + ".png");
                img.classList = "helpPopupImg";
                imgHolder.appendChild(img);
                contentHolder.appendChild(imgHolder);
            } else if (key.indexOf("hr") >= 0) {
                var hr = document.createElement('hr');
                contentHolder.appendChild(hr); //Add a breaker after each image
            } else if (key.indexOf("br") >= 0) {
                var imgHolder = document.createElement('div');
                imgHolder.classList = "col-*";
                contentHolder.appendChild(imgHolder); //Add a line breaker
            } else {
                var stepTitle = document.createElement('div');
                stepTitle.innerText = key;
                stepTitle.classList = "col-auto me-1 helpStepTitle";
                contentHolder.appendChild(stepTitle);
                var stepDesc = document.createElement('div');
                stepDesc.innerText = thisItem;
                stepDesc.classList = "col-auto helpStepDesc";
                contentHolder.appendChild(stepDesc);
            }
        }
    }
}
function hideHelpPopup() {
    $('#helpPopup').hide();
}
// Floating help parrot (#helpWidget): tapping it starts the guided tour
// for the page you're on (scripties/tour.js). On by default; the switch on
// the Tools page turns it off. Stored in localStorage['kmHelpParrot']
// ('on' / 'off'). v1.402 moved off the old 'IsHelpShown' key because the
// old code wrote false for every device on its first run, so the parrot
// had been hidden for everyone.
var IsHelpShown = true;
function setHelpWidgetShown(show) {
    IsHelpShown = !!show;
    if (show) $('#helpWidget').show(); else { hideHelpPopup(); $('#helpWidget').hide(); }
    try { localStorage['kmHelpParrot'] = show ? 'on' : 'off'; } catch (e) { /* storage unavailable */ }
    var sw = document.getElementById('helpParrotSwitch');
    if (sw) sw.checked = !!show;
}
function dontShowHelpWidget() { setHelpWidgetShown(false); }
function ShowHelpWidget() { setHelpWidgetShown(true); }
function helpWidgetClicked() {
    if (window.KmTour) KmTour.startHere(); else showHelpPopup();
}
// Put back a noble record saved with shifted fields (see
// kmSyncPure.repairNobleRecord). Returns true when it changed.
function repairNobleJson(thisNoble) {
    try {
        return !!(window.kmSyncPure && typeof window.kmSyncPure.repairNobleRecord === 'function'
            && window.kmSyncPure.repairNobleRecord(thisNoble));
    } catch (e) {
        if (window.console && console.error) console.error('[repairNobleJson] repair failed', e);
        return false;
    }
}
var NobleRecordsRepaired = 0;
// Stored records that still carried a legacy per-noble army on this load.
var NobleArmiesStripped = 0;
function rehydrateNobleJson(thisNoble) {
    if (repairNobleJson(thisNoble)) NobleRecordsRepaired++;
    if (thisNoble.ArmyComposition != null && typeof stashLegacyNobleArmy === 'function') {
        stashLegacyNobleArmy(thisNoble);
        NobleArmiesStripped++;
    }
    var noble = new Noble(thisNoble.Name, thisNoble.Tier, thisNoble.InheretedTraits, thisNoble.InnateTraits, thisNoble.Role ?? Roles.Captain, thisNoble.Level ?? 1, false, thisNoble.UUID, thisNoble.OnlineTags, thisNoble.ArmyComposition ?? null, thisNoble.Gender ?? null);
    // The Level Up planner's saved state (talent rank / selections /
    // in-effect ranks, and the planned gear) rides on the stored record;
    // the constructor doesn't take it, so put it back here. Before this
    // a reload (or a cloud install) dropped it back to rank 1, no talents.
    var plain = function (o) { return o && typeof o === 'object' && !Array.isArray(o); };
    if (thisNoble.TalentRank != null && !isNaN(parseInt(thisNoble.TalentRank, 10))) noble.TalentRank = parseInt(thisNoble.TalentRank, 10);
    if (plain(thisNoble.TalentsUpraded)) noble.TalentsUpraded = thisNoble.TalentsUpraded;
    if (plain(thisNoble.TalentRanks)) noble.TalentRanks = thisNoble.TalentRanks;
    if (plain(thisNoble.Gear)) noble.Gear = thisNoble.Gear;
    if (plain(thisNoble.Equipped)) noble.Equipped = thisNoble.Equipped;
    // One equipped set only (2026-12-20): old planned Gear fills the
    // slots nothing was equipped/read for, then goes away.
    if (typeof nobleFoldPlannedGear === 'function') nobleFoldPlannedGear(noble);
    return noble;
}
// True once loadState has read the stored roster into Nobles. Cloud sync
// installs nothing into the roster before this (kmSync rosterReady), and
// saveState never writes a roster that was never loaded.
var NoblesRosterLoaded = false;
// Stored records that failed to rehydrate on load, by roster key. They are
// not in Nobles, so without this every later saveState dropped them from
// storage for good; saveState writes them back untouched instead.
var NoblesLoadSkipped = {};

function loadState() {
    var stored = localStorage['Nobles'];
    if (stored) stored = JSON.parse(stored);
    else stored = { a: 'test', b: [1, 2, 3] };
    var repairedBefore = NobleRecordsRepaired;
    var strippedBefore = NobleArmiesStripped;

    for (key in stored) {
        var thisNoble = stored[key];
        // One noble failing to rehydrate must not abort the whole roster
        // load — an aborted load leaves the roster empty, which used to be
        // indistinguishable from "player deleted everything".
        try {
            reloadTraits(thisNoble);
            if (Nobles[key] == null) {
                if (thisNoble.Name) {
                    Nobles[key] = rehydrateNobleJson(thisNoble);
                }
            }
        } catch (e) {
            if (window.console && console.error) console.error('[loadState] noble failed to load, skipping', key, e);
            if (thisNoble && thisNoble.Name && Nobles[key] == null) NoblesLoadSkipped[key] = thisNoble;
        }
    }
    NoblesRosterLoaded = true;

    // Name cleanup (Matthew, 2026-12-08): the "(from this device,
    // <date>)" suffix sync's old conflict copies baked into stored
    // names comes off — plain names only. Nobles are identified by
    // uuid, so re-keying by the plain name is safe; when two nobles
    // clean down to the same plain name the later one takes "(2)",
    // "(3)", ... rather than overwriting the first in the roster.
    // The cleaned names persist via saveState, and the one-time
    // content change rides the next sync as an ordinary edit.
    if (window.kmSyncPure && typeof window.kmSyncPure.stripDeviceSuffix === 'function') {
        var renamedAny = false;
        Object.keys(Nobles).forEach(function (k) {
            var n = Nobles[k];
            if (!n || !n.Name) return;
            var plain = window.kmSyncPure.stripDeviceSuffix(n.Name);
            if (plain === n.Name && plain === k) return;
            delete Nobles[k];
            var target = plain;
            if (Nobles[target] && Nobles[target] !== n) {
                var ri = 2;
                while (Nobles[plain + ' (' + ri + ')'] && Nobles[plain + ' (' + ri + ')'] !== n) ri++;
                target = plain + ' (' + ri + ')';
            }
            n.Name = target;
            Nobles[target] = n;
            renamedAny = true;
        });
        if (renamedAny && typeof saveState === 'function') saveState();
    }
    // Records repaired on this load (shifted fields put back) are
    // written back once, so the fix sticks and syncs like an edit.
    // Legacy per-noble armies were stashed for the army templates (see
    // stashLegacyNobleArmy); write the roster back without them once.
    if (NobleArmiesStripped > strippedBefore && NobleRecordsRepaired === repairedBefore && typeof saveState === 'function') {
        saveState();
    }
    if (NobleRecordsRepaired > repairedBefore && typeof saveState === 'function') {
        if (window.console && console.warn) console.warn('[loadState] repaired ' + (NobleRecordsRepaired - repairedBefore) + ' noble record(s) with shifted fields');
        saveState();
    }

    setHelpWidgetShown(localStorage['kmHelpParrot'] !== 'off');
    //Navigation
    if (localStorage['currentUploadBabyConfig'] == undefined) {
        quickbarLinks = { "#icons": true, "#nobles": true, "#tools": true, "#contactMe": true };
    } else {
        try {
            quickbarLinks = JSON.parse(localStorage['quickbarLinks']);
        } catch (ex) {
            quickbarLinks = { "#icons": true, "#nobles": true, "#tools": true, "#contactMe": true };
        }
    }

    //Nursery Tab
    SelectedXX = Nobles[localStorage['SelectedXX']];
    SelectedXY = Nobles[localStorage['SelectedXY']];
    SelectedXX?.nobleHtmlBuilder(); //refresh html
    SelectedXY?.nobleHtmlBuilder();
    // Borrowed breeders: re-fetch from the alliance pool (async); a noble
    // that is gone leaves the slot empty with a note (§8.3).
    try {
        var borrowedXX = JSON.parse(localStorage['SelectedXXBorrowed'] || 'null');
        var borrowedXY = JSON.parse(localStorage['SelectedXYBorrowed'] || 'null');
        if (borrowedXX && window.AlliancePortal) AlliancePortal.restoreBorrowed('XX', borrowedXX);
        if (borrowedXY && window.AlliancePortal) AlliancePortal.restoreBorrowed('XY', borrowedXY);
    } catch (ex) { /* borrowed restore is best-effort */ }
    if (localStorage['currentUploadBabyConfig'] == undefined) {
        currentUploadBabyConfig = true;
        localStorage['currentUploadBabyConfig'] = currentUploadBabyConfig;
    } else {
        currentUploadBabyConfig = JSON.parse(localStorage['currentUploadBabyConfig']);
    }
    if (localStorage['RecordedBabyCouples'] == undefined) {
        RecordedBabyCouples = {
            "Current Selected XX and XY": null,
        };
        localStorage['RecordedBabyCouples'] = JSON.stringify(RecordedBabyCouples);
    } else {
        RecordedBabyCouples = JSON.parse(localStorage['RecordedBabyCouples']);
    }

    //Tools settings: the account Name (the same value as the Alliance
    //Portal display name). The legacy Shard / Alliance Code inputs that
    //used to be restored here were removed with the old marketplace.
    document.getElementById('playerNameInput').value = localStorage['playerNameInput'] ?? "";

    //Map Tab
    MapHome.X = localStorage['mapHomeX'] ?? 1000;
    MapHome.Y = localStorage['mapHomeY'] ?? 1000;

    //Army Tab
    if (typeof loadArmyTemplates === 'function') loadArmyTemplates();
    if (localStorage['SavedDiscordWebHooks'] != undefined) SavedDiscordWebHooks = JSON.parse(localStorage['SavedDiscordWebHooks']); //preserve default

    //Tools Tab
    if (localStorage['keywordColoringDic'] != undefined) keywordColoringDic = JSON.parse(localStorage['keywordColoringDic']);
    if (typeof migrateKeywordColoringDic === 'function') migrateKeywordColoringDic();
}

function fallbackCopyTextToClipboard(text) {
    var textArea = document.createElement("textarea");
    textArea.value = text;

    // Avoid scrolling to bottom
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
        var successful = document.execCommand('copy');
        var msg = successful ? 'successful' : 'unsuccessful';
        console.log('Fallback: Copying text command was ' + msg);
    } catch (err) {
        console.error('Fallback: Oops, unable to copy', err);
    }

    document.body.removeChild(textArea);
}
function copyTextToClipboard(text) {
    if (!navigator.clipboard) {
        fallbackCopyTextToClipboard(text);
        return;
    }
    navigator.clipboard.writeText(text).then(function () {
        alert("Copy Sucessful!");
    }, function (err) {
        window.prompt("Failed to copy, Manual copy it here:", text);
    });
}


