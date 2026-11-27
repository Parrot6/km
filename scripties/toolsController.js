function initializeToolsScreen() {
    $(".toolSheet").hide();
    $("#toolSheetOptions").show();
    updateBuildingCosts();

    if (!initializedArmyScreen) {
        selectFaction = document.getElementById('armyGuideFactionSelect');
        selectType = document.getElementById('armyGuideTypeSelect');
        selectLevel = document.getElementById('armyGuideLevelSelect');
        selectAttackType = document.getElementById('armyGuideAttackStyleSelect');

        selectFaction.oninput = (e) => {
            currentArmyGuideSelection.Faction = e.target.value;
            currentArmyGuideSelection.Type = null;
            currentArmyGuideSelection.Level = null;
            populateArmyGuideSelects();
        }
        selectType.oninput = (e) => {
            currentArmyGuideSelection.Type = e.target.value;
            currentArmyGuideSelection.Level = null;
            populateArmyGuideSelects();
        }
        selectLevel.oninput = (e) => {
            currentArmyGuideSelection.Level = e.target.value;
            populateArmyGuideSelects();
        }
        selectAttackType.oninput = (e) => {
            currentArmyGuideSelection.Attack = e.target.value;
        }
        initializedArmyScreen = true;

        const fileInput = document.getElementById('fileInput');

        fileInput.addEventListener('change', (event) => {
          const selectedFile = event.target.files[0];
          loadLoadStorageFromFile(selectedFile);
        });

        document.getElementById('allianceCodeInput').addEventListener('input', function(e) {
            // Replace any non-alphanumeric characters with an empty string
            this.value = this.value.replace(/[^A-Za-z0-9]/g, '');
            saveState(); // Call your existing saveState function
        });
    }
    var sel = document.getElementById('knownShardsSelect');
    sel.innerHTML = "";
    KnownShards.forEach(string => {
        var opt = document.createElement('option')
        opt.value = string;
        opt.innerText = string == "" ? "X" : string;
        sel.appendChild(opt);
    })
    sel.value = document.getElementById('loadShardInput').value;
    populateArmyGuideSelects();
    selectBrowseArmyGuide();
    populateSearchResultGuides();
    drawColors();
    drawKeywords();

    refreshParrotAds();
}

var initializedArmyScreen = false;

//TEMPLE COSTS TAB
function updateBuildingCosts() {
    document.getElementById('buildingCostsContainer').innerHTML = "";
    
    var table = document.createElement('table');
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    table.style.color = "#ffffff";
    
    // Create table header
    var thead = document.createElement('thead');
    var headerRow = document.createElement('tr');
    headerRow.style.borderBottom = "2px solid #ccc";
    
    var headers = ["Building", "Current Level", "Desired Level"];
    headers.forEach(headerText => {
        var th = document.createElement('th');
        th.innerText = headerText;
        th.style.padding = "0px 0px 0px 4px";
        th.style.textAlign = "left";
        th.style.fontWeight = "bold";
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);
    
    // Create table body
    var tbody = document.createElement('tbody');
    
    Object.keys(buildingData).forEach((key) => {
        var building = buildingData[key];
        var row = document.createElement('tr');
        row.style.borderBottom = "1px solid #eee";
        
        // Building name cell
        var nameCell = document.createElement('td');
        nameCell.innerText = key.match(/[A-Z][a-z]+|[0-9]+/g).join(" ");
        nameCell.style.padding = "1px 1px 1px 4px";
        nameCell.style.minWidth = "120px";
        row.appendChild(nameCell);
        
        // Current level cell
        var currentCell = document.createElement('td');
        currentCell.style.padding = "1px 10px 1px 1px";
        var input = document.createElement('input');
        input.type = "number";
        input.id = key + "CurrentLevel";
        input.style.width = "stretch";
        input.min = 0;
        input.max = building.length;
        input.value = 0;
        input.oninput = () => {
            updateBuildingCostsTotal(input);
        }
        currentCell.appendChild(input);
        row.appendChild(currentCell);
        
        // Desired level cell
        var desiredCell = document.createElement('td');
        desiredCell.style.padding = "1px 10px 1px 1px";
        var input2 = document.createElement('input');
        input2.type = "number";
        input2.style.width = "stretch";
        input2.id = key + "DesiredLevel";
        input2.min = 0;
        input2.max = building.length;
        input2.value = 0;
        input2.oninput = () => {
            updateBuildingCostsTotal(input2);
        }
        desiredCell.appendChild(input2);
        row.appendChild(desiredCell);
        
        tbody.appendChild(row);
    });
    
    table.appendChild(tbody);
    document.getElementById('buildingCostsContainer').appendChild(table);
    
    updateBuildingCostsTotal();
}
function updateBuildingCostsTotal(input) {
    if (input != null && input.value < 0) input.value = 0;
    if (input != null && input.value > parseInt(input.max)) input.value = parseInt(input.max);
    var totalSoFar = {};
    Object.keys(buildingData).forEach((key) => {
            var building = buildingData[key];
            var currLevel = parseInt(document.getElementById(key + 'CurrentLevel').value);
            var desLevel = parseInt(document.getElementById(key + 'DesiredLevel').value);
            for (var x = currLevel; x < desLevel; x++) {
                if (building[x] != undefined) {
                    var metalType = capitalizeFirstLetter(building[x].metalType);
                    Object.keys(building[x]).forEach((key) => {
                        var keyString = capitalizeFirstLetter(key);
                        if (key == "keepLevel") return;
                        if (key == "metalType") return;
                        if (key == "count") return;
                        if (key == "common") keyString = "Common " + metalType;
                        if (key == "uncommon") keyString = "Uncommon " + metalType;
                        if (totalSoFar[keyString] == undefined) {
                            totalSoFar[keyString] = 0;
                        }
                        totalSoFar[keyString] += building[x][key];
                    });
                }
            }
    });
    var stringSoFar = "";
    var count = 0;
    Object.keys(totalSoFar).forEach((key) => {
        stringSoFar += GetStringOrResource(key) + totalSoFar[key].toLocaleString('en-US') + "&nbsp;&nbsp;&nbsp;&nbsp;";
        count++;
        if (count % 4 == 0) {
            stringSoFar += "<br>";
        }
    });
    document.getElementById('totalbuildingCostsContainer').innerHTML = totalSoFar == {} ? "No Costs" : "Total Costs: <br>" + stringSoFar;
}
function capitalizeFirstLetter(val) {
    return String(val).charAt(0).toUpperCase() + String(val).slice(1);
}
function showTool(id) {
    document.getElementById('toolSheetOptions').style.display = "none";
    $('.toolSheet').hide();
    document.getElementById(id).style.display = "flex";
}

/****** ARMY GUIDES ***********************/
/**************** ARMY GUIDES *************/
/************************** ARMY GUIDES ***/
var AttackTypes = {
    "Full Auto": "Full Auto",
    "Modified Drop": "Modified Drop",
    "Continuous Control": "Continuous Control"
}

var Factions = {
    Cinderbone: {
        Forts: {
            'Level 8': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 13': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 18': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 23': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 28': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 33': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 38': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
        },
        Camps: {
            'Level 11': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 13': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 16': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 21': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 23': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 28': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 31': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 33': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 36': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
        },
        Army: {
            'Level 12': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 14': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 22': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 24': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 27': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 29': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 32': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 34': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 37': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
        },
        'Enforcers (Boss)': {
            'Level 10': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 20': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 30': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 40': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
        Farm: {
            'Level 15': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 25': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 35': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
        Quarry: {
            'Level 15': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 25': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 35': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
        Sawmill: {
            'Level 15': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 25': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 35': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
    },
    Graveborn: {
        Forts: {
            'Level 13': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 18': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 23': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 28': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 33': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 38': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
        },
        Camps: {
            'Level 11': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 13': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 16': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 18': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 21': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 23': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 26': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 28': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 31': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 33': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 36': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 38': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
        },
        Army: {
            'Level 12': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 17': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 19': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 22': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 24': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 27': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 29': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 32': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 34': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 37': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
            'Level 39': { Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null } },
        },
        'Council (Boss)': {
            'Level 10': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 20': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 30': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 40': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
        Farm: {
            'Level 15': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 25': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 35': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
        Quarry: {
            'Level 15': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 25': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 35': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
        Sawmill: {
            'Level 15': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 25': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 35': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        },
    },
    Stonecrusher: {
        'Lair (Boss)': {
            'Level 10': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 20': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 30': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
            'Level 40': {
                Units: { Unit1: null, Unit2: null }, Element: null, TroopType: { Type1: null, Type2: null }
            },
        }
    }
}

var selectFaction;
var selectType;
var selectLevel;
var selectAttackType;
var currentArmyGuideSelection = {
    Faction: "Cinderbone",
    Type: "Forts",
    Level: "Level 8",
    Army: null, //Army needs to start as null.
    Description: "Instructions",
    Attack: AttackTypes["Continuous Control"],
    Role: null
}
function populateArmyGuideSelects() {
    selectFaction.innerHTML = "";
    selectType.innerHTML = "";
    selectLevel.innerHTML = "";
    selectAttackType.innerHTML = "";
    var noChoice = "-";
    for (key in Factions) {
        var option = document.createElement('option');
        option.innerText = key;
        option.value = key;
        selectFaction.appendChild(option);
    }
    if (currentArmyGuideSelection.Faction == null) {
        if (selectFaction.selectedIndex != 0) selectFaction.selectedIndex = 0;
    } else {
        if (selectFaction.value != currentArmyGuideSelection.Faction) selectFaction.value = currentArmyGuideSelection.Faction;
    }

    for (key in Factions[selectFaction.value]) {
        var option = document.createElement('option');
        option.innerText = key;
        option.value = key;
        selectType.appendChild(option);
    }
    var option = document.createElement('option');
    option.innerText = noChoice;
    option.value = noChoice;
    selectType.prepend(option);
    if (currentArmyGuideSelection.Type == null) {
        if (selectType.selectedIndex != 0) selectType.selectedIndex = 0;
    } else {
        if (selectType.value != currentArmyGuideSelection.Faction) selectType.value = currentArmyGuideSelection.Type;
    }

    var selectedFaction = Factions[selectFaction.value];
    for (key in selectedFaction[selectType.value]) {
        var option = document.createElement('option');
        option.innerText = key;
        option.value = key;
        selectLevel.appendChild(option);
    }
    var option = document.createElement('option');
    option.innerText = noChoice;
    option.value = noChoice;
    selectLevel.prepend(option);
    if (currentArmyGuideSelection.Level == null) {
        if (selectLevel.selectedIndex != 0) selectLevel.selectedIndex = 0;
    } else {
        if (selectLevel.value != currentArmyGuideSelection.Level) selectLevel.value = currentArmyGuideSelection.Level;
    }

    for (key in AttackTypes) {
        var option = document.createElement('option');
        option.innerText = key;
        option.value = key;
        selectAttackType.appendChild(option);
    }
    var option = document.createElement('option');
    option.innerText = noChoice;
    option.value = noChoice;
    selectAttackType.prepend(option);
    if (currentArmyGuideSelection.Attack == null) {
        if (selectAttackType.selectedIndex != 0) selectAttackType.selectedIndex = 0;
    } else {
        if (selectAttackType.value != currentArmyGuideSelection.Level) selectAttackType.value = currentArmyGuideSelection.Attack;
    }

    var armyHolder = document.getElementById('armyGuidesPreview');
    armyHolder.innerHTML = "";
    if (currentArmyGuideSelection.Army != null) {
        var armyCont = createArmyContainerCard(SavedArmyConfigs[currentArmyGuideSelection.Army], currentArmyGuideSelection.Army, true);
        var buttonHolder = armyCont.getElementsByClassName('armyCardButtonHolder')[0];
        buttonHolder.innerHTML = "";
        armyHolder.appendChild(armyCont);
    } else {
        var selectArmy = document.createElement("button");
        selectArmy.innerHTML = "Select Army Configuration";
        selectArmy.onclick = () => {
            showLoadArmyGuideConfig();
        }
        armyHolder.appendChild(selectArmy);
    }

    var desc = document.getElementById('armyGuidesDescription');
    desc.innerText = currentArmyGuideSelection.Description;
}
function resetArmyGuideSelects() {
    currentArmyGuideSelection = {
        Faction: "Cinderbone",
        Type: "Forts",
        Level: "Level 8",
        Army: null,
        Description: "Instructions",
        Attack: AttackTypes["Continuous Control"]
    }
    populateArmyGuideSelects();
}
var searchArmyGuideResults = [
    /* {
        "id": "4",
        "uuid": "lp4sdlxsmvz1xubyq5h",
        "army_json": "{\"Level0Slot1\":{\"Unit\":{\"Type\":\"Swordsmen\",\"Quantity\":450}},\"Level0Slot2\":{\"Unit\":{\"Type\":\"Swordsmen\",\"Quantity\":450}},\"Level0Slot3\":{\"Unit\":{\"Type\":\"Swordsmen\",\"Quantity\":450}},\"Level25\":{\"Champion\":{\"Name\":\"Basilea\",\"Level\":1},\"Unit\":{\"Type\":\"Swordsmen\",\"Quantity\":450}},\"Level40\":{\"Champion\":{\"Name\":\"Rowan\",\"Level\":1},\"Unit\":{\"Type\":\"Archers\",\"Quantity\":450}},\"Level45\":{\"Banner\":{\"Type\":\"Hammerhead Banner\",\"Level\":1,\"Tier\":\"Common\"}},\"Level60\":{\"Champion\":{\"Name\":\"Robert\",\"Level\":1},\"Unit\":{\"Type\":\"Swordsmen\",\"Quantity\":450}},\"Level80\":{\"Champion\":{\"Name\":\"Terric\",\"Level\":1},\"Unit\":{\"Type\":\"Swordsmen\",\"Quantity\":450}},\"Level100\":{\"Banner\":{\"Type\":\"Shrieking Hawk\",\"Level\":1}},\"Level\":120,\"Description\":\"\"}",
        "Attack": "Continuous Control",
        "player_name": "axszAQWS",
        "created_at": "2023-11-18 18:15:33",
        "created_by": "2023-11-18 19:15:33",
        "updated_at": "2023-11-18 19:15:33",
        "Description": "Instructions",
        "Faction": "Cinderbone",
        "Level": "Level 18",
        "Type": "Forts"
    } */
];
/****** CREATE GUIDES ***********************/
function selectCreateArmyGuide() {
    $('.armyGuideOptions').removeClass("selected");
    $('#createArmyGuidesOption').addClass("selected");
    $('#armyGuidesPreview').show();
    $('#armyGuidesButtons').show();
    $('#browseArmyGuidesPreview').hide();
    $('#armyGuidesDescription').show();
    $('#armyGuidesBrowseButtons').hide();
}
function showLoadArmyGuideConfig() {
    $('#loadArmyConfigPopup').show();
    var holder = document.getElementById('loadArmyConfigButtonHolder');
    holder.innerHTML = "";
    for (key in SavedArmyConfigs) {
        var thisConfig = document.createElement('button');
        thisConfig.classList = "loadConfigArmyOption"
        thisConfig.innerText = key;
        thisConfig.setAttribute('data-source', key);
        thisConfig.onclick = (e) => {
            hideLoadConfig();
            var source = e.target.getAttribute('data-source');
            currentArmyGuideSelection.Army = source;
            currentArmyGuideSelection.Role = SavedArmyConfigs[source].Role ?? "Unknown";
            currentArmyGuideSelection.Description = SavedArmyConfigs[source].Description ?? "Instructions";
            populateArmyGuideSelects();
        }
        holder.prepend(thisConfig);
    }
    if (Object.keys(SavedArmyConfigs).length == 0) {
        var thisConfig = document.createElement('div');
        thisConfig.classList = "mx-3 mt-3 text-center"
        thisConfig.style.color = "red";
        thisConfig.style.fontSize = "20px";
        thisConfig.style.fontWeight = 600;
        thisConfig.innerText = "You have not saved any army configurations yet. To save configurations, go to the Army (Sword) tab, create an army and click 'Save Config'!";
        holder.prepend(thisConfig);
    }
}
function deleteArmyGuideArmy() {
    currentArmyGuideSelection['Army'] = null;
    populateArmyGuideSelects();
}
/****** BROWSE GUIDES ***********************/
function selectBrowseArmyGuide() {
    $('.armyGuideOptions').removeClass("selected");
    $('#browseArmyGuidesOption').addClass("selected");
    $('#armyGuidesPreview').hide();
    $('#armyGuidesButtons').hide();
    $('#browseArmyGuidesPreview').show();
    $('#armyGuidesDescription').hide();
    $('#armyGuidesBrowseButtons').show();
}
function populateSearchResultGuides() {

    var armyHolder = document.getElementById('browseArmyGuidesPreview');
    armyHolder.innerHTML = "";
    var myUploadedGuides = localStorage['uploadedGuides'] == undefined ? {} : JSON.parse(localStorage['uploadedGuides']);

    if (Object.keys(searchArmyGuideResults).length == 0) return;
    for (item in searchArmyGuideResults) {
        var thisSearchResultCardHolder = document.createElement('div');
        thisSearchResultCardHolder.classList = "col-12 col-xl-6 p-1";
        var thisSearchResultCard = document.createElement('div');
        thisSearchResultCard.classList = "armyGuideResultCard p-1 text-center";
        var cardTitle = document.createElement('h4');
        cardTitle.innerText = searchArmyGuideResults[item].player_name + "'s " + searchArmyGuideResults[item].Faction + "-" + searchArmyGuideResults[item].Type + "-" + searchArmyGuideResults[item].Level;
        cardTitle.classList = "mb-0"
        var attackType = document.createElement('div');
        attackType.innerText = searchArmyGuideResults[item].Attack;
        attackType.classList = searchArmyGuideResults[item].Attack.replaceAll(" ", "");
        var Army = JSON.parse(searchArmyGuideResults[item].army_json);
        thisSearchResultCard.appendChild(cardTitle);
        thisSearchResultCard.appendChild(attackType);
        var armyCard = createArmyContainerCard(Army, searchArmyGuideResults[item].Role ?? "Noble", true);
        armyCard.classList.remove("col-xl-6");
        var buttonHolder = armyCard.getElementsByClassName('armyCardButtonHolder')[0];
        buttonHolder.innerHTML = "";
        var saveConfig = document.createElement('button');
        saveConfig.innerText = "Save Config";
        saveConfig.onclick = () => {
            showBrowseSaveConfig(item);
        }
        buttonHolder.appendChild(saveConfig);

        if (myUploadedGuides[searchArmyGuideResults[item].uuid] != undefined) {
            var delist = document.createElement('button');
            delist.classList = "deleteBtn mt-2";
            delist.innerText = "Remove Guide";
            delist.onclick = () => {
                delistArmyGuide(searchArmyGuideResults[item].uuid);
            }
            buttonHolder.appendChild(delist);
        }
        thisSearchResultCard.appendChild(armyCard)


        var desc = document.createElement('div');
        desc.classList = "browseArmyDescription";
        desc.innerText = searchArmyGuideResults[item].Description;
        thisSearchResultCard.appendChild(desc);

        thisSearchResultCardHolder.appendChild(thisSearchResultCard);
        armyHolder.appendChild(thisSearchResultCardHolder);
    }
}
function showBrowseSaveConfig(item) {
    var nobleName = searchArmyGuideResults[item].player_name + "@" + searchArmyGuideResults[item].Faction + "-" + searchArmyGuideResults[item].Type + "-" + searchArmyGuideResults[item].Level;
    $('#saveBrowseArmyConfigPopup').show();
    document.getElementById('saveBrowseArmyConfigPopupTitle').innerText = "Save \n" + searchArmyGuideResults[item].player_name + "'s Configuration?"
    var unusedName = getAvailableBrowseSaveConfigName(nobleName);
    document.getElementById('saveBrowseArmyConfigPopupInput').value = unusedName;
    document.getElementById('saveBrowseArmyConfigPopupInput').setAttribute('data-id', item);
    document.getElementById('saveBrowseArmyConfigPopupInput').setAttribute('data-target', unusedName);
    document.getElementById('saveBrowseArmyConfigPopupDesc').value = searchArmyGuideResults[item].Description;
}
function getAvailableBrowseSaveConfigName(name, n = 0) {
    console.log(SavedArmyConfigs[name], name)
    var nameToTry = name + (n == 0 ? "" : "(" + n + ")");
    console.log(nameToTry, n);
    if (SavedArmyConfigs[nameToTry] != undefined) {
        return getAvailableBrowseSaveConfigName(name, ++n);
    }
    return nameToTry;
}
function hideBrowseSaveConfig() {
    $('#saveBrowseArmyConfigPopup').hide();
}
function saveBrowseConfig() {
    var key = document.getElementById('saveBrowseArmyConfigPopupInput').getAttribute('data-id');
    var target = document.getElementById('saveBrowseArmyConfigPopupInput').getAttribute('data-target');
    console.log(key, target);
    SavedArmyConfigs[target] = JSON.parse(searchArmyGuideResults[key].army_json);
    SavedArmyConfigs[target].Description = searchArmyGuideResults[key].Description;
    saveArmyConfigurations();
    hideBrowseSaveConfig();
}

/************** Database Stuff *************/
function uploadArmyGuide() {
    var playerName = document.getElementById('playerNameInput').value;

    if (playerName == "") {
        window.location.href = BaseUrl('#noblesOnline');
        alert('You must input a player name before uploading or loading')
        return;
    }
    if (currentArmyGuideSelection.Type == "-" || currentArmyGuideSelection.Level == "-") {
        alert('Please select an option for Type and Level!')
        return;
    }
    if (currentArmyGuideSelection.Army == null) {
        alert('You must choose an army configuration before submitting.')
        return;
    }
    currentArmyGuideSelection['army_json'] = JSON.stringify(SavedArmyConfigs[currentArmyGuideSelection['Army']]);
    delete (currentArmyGuideSelection['Army']);
    currentArmyGuideSelection['uuid'] = currentArmyGuideSelection.uuid ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
    currentArmyGuideSelection['player_name'] = playerName;
    $.ajax({
        url: this.ApiUrl("saveArmyGuide"),
        type: "POST",
        data: currentArmyGuideSelection,
        success: function (data) {
            var uploadedGuides = localStorage['uploadedGuides'] != null ? JSON.parse(localStorage['uploadedGuides']) : {};
            uploadedGuides[currentArmyGuideSelection['uuid']] = currentArmyGuideSelection;
            localStorage['uploadedGuides'] = JSON.stringify(uploadedGuides);
            resetArmyGuideSelects();
            window.alert("Army Guide Uploaded!");
        },
        error: function (data) {
            console.log(data)
            window.alert("Failed to upload army guide..");
            // do something
        }
    });
}

function searchArmyGuides() {
    let postObj = {
        Faction: selectFaction.value,
        Type: selectType.value,
        Level: selectLevel.value,
        Attack: selectAttackType.value,
    }

    $.ajax({
        url: this.ApiUrl("browseArmyGuide"),
        type: "POST",
        data: postObj,
        success: function (data) {
            searchArmyGuideResults = JSON.parse(data);
            populateSearchResultGuides();
            if (Object.keys(searchArmyGuideResults).length == 0) {
                window.alert("No army guides found! :(");
            }
            return true;
        },
        error: function (data) {
            window.alert("Error or Army Guide is not already listed already...");
        }
    });
}

function delistArmyGuide(uuid) {
    console.log(uuid);
    let postObj = {
        uuid: uuid
    }

    $.ajax({
        url: this.ApiUrl("delistArmyGuide"),
        type: "POST",
        data: postObj,
        success: function (data) {
            var uploadedGuides = localStorage['uploadedGuides'] != null ? JSON.parse(localStorage['uploadedGuides']) : {};
            delete (uploadedGuides[uuid]);
            localStorage['uploadedGuides'] = JSON.stringify(uploadedGuides);
            window.alert("Army Guide Delisted Successfully!");
            searchArmyGuides();
            return true;
        },
        error: function (data) {
            window.alert("Error or Army Guide is not already listed already...");
        }
    });
}

function uploadPlayerUserData(){
    var playerName = document.getElementById('playerNameInput').value;
    var email = document.getElementById('userDataPopupKeyInput').value;
    var pin = document.getElementById('userDataPopupPinInput').value;

    if(email == ""){
        window.location.href = BaseUrl('#tools');
        alert('You must input a email before uploading or loading.')
        return;
    }
    var noblePack = {};
    for(var noble in Nobles){
        noblePack[noble] = Nobles[noble];
    }

    var postObj = {
        'email' : email,
        'pin': pin,
        'localStorage': JSON.stringify(localStorage['Nobles']),
        'player_name': playerName,
        'created_by': playerName,
    }
    $.ajax({
        url : this.ApiUrl("recordBaby"),
        type : "POST",
        data : postObj,

        processData: false,
        contentType: 'application/json',
        success : function(data) {
            window.alert("Recorded!");
            recordBaby();
        },
        error : function(data) {
            console.log(data)
            window.alert("Failed to record..");
        }
    }); 
}
function loadPlayerUserData(){
    var email = document.getElementById('userDataPopupKeyInput').value;
    var pin = document.getElementById('userDataPopupPinInput').value;

    if(email == ""){
        window.location.href = BaseUrl('#tools');
        alert('You must input a email before uploading or loading.')
        return;
    }

    let postObj = {
        'email' : email,
        'pin': pin
    }
    
    $.ajax({
        url : this.ApiUrl("loadUserData"),
        type : "POST",
        data : postObj,
        success : function(data) {
            console.log(data);
            var result = JSON.parse(data);
            console.log(data, result);
            window.alert("User Data Loaded!");
            hideUserDataPopup();
        },
        error : function(data) {
            console.log(data)
            window.alert("Failed to load user data..");
            // do something
        }
    }); 
}
function showUserDataPopup(){
    $('#userDataPopup').show();
    document.getElementById('userDataPopupKeyInput').value = playerNameInput.value;
    document.getElementById('fileInput').value = "";
}
function hideUserDataPopup(){
    $('#userDataPopup').hide();
}
function saveLocalStorageToFile() {
    // Step 1: Create an <a> element
    const downloadLink = document.createElement('a');

    // Step 2: Get the content to add to the text file
    const content = JSON.stringify(localStorage);

    // Step 3: Create a Blob object of the content
    const blob = new Blob([content], { type: 'text/plain' });

    // Step 4: Create a URL for the Blob object
    const url = URL.createObjectURL(blob);

    var filename = document.getElementById('userDataPopupKeyInput').value;

    // Step 5: Set the download attribute of the <a> element
    downloadLink.setAttribute('download', filename + '.parrot6');

    // Step 6: Append the <a> element to the document
    document.body.appendChild(downloadLink);

    // Step 7: Trigger the file download
    downloadLink.href = url;
    downloadLink.click();
}
function loadLoadStorageFromFile(file){
    const reader = new FileReader();

    reader.onload = (event) => {
      const fileContents = event.target.result;
      const newLocalStorage = JSON.parse(event.target.result)
      if(newLocalStorage.Nobles != undefined){
        for(var key in newLocalStorage){
            localStorage[key] = newLocalStorage[key]; //Only overwrite fields that exist on load in.
        }
        alert('User data loaded in!!');
        hideUserDataPopup();
      } else {
        alert('Invalid File! Contact Parrot6 on Discord if you think this is not right.');
      }
      //localStorage = newLocalStorage;
      console.log(newLocalStorage); // Do something with the file contents
    };
    
    reader.readAsText(file);
}
function testUpload(){
    var textContent = "This is the content of the text file";
   var blob = new Blob([textContent], { type: 'text/plain' });
   var file = new File([blob], 'example.txt', { type: 'text/plain' });
   var formData = new FormData();
   formData.append('file', file);

   var xhr = new XMLHttpRequest();
   xhr.open('POST', this.ApiUrl("uploadUserDataFile"), true);

   xhr.onload = function() {
       if (xhr.status === 200) {
           console.log('File uploaded successfully');
       } else {
           console.error('File upload failed');
       }
   };

   xhr.send(formData);
}

var parrotAdLastUpdate = null;
function refreshParrotAds(){  
    var days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday', 'Sunday'];
    var lastUpdate =  parrotAdLastUpdate == null ? null : days[parrotAdLastUpdate.getDay()];
    var current = days[new Date().getDay()];
    if(lastUpdate !== current){
        parrotAdLastUpdate = new Date(new Date().toLocaleString())
        let postObj = {
        }
        
        $.ajax({
            url : 'https://parrot6.com/Paintings/forSale',
            type : "POST",
            data : postObj,
            success : function(data) {
                adPaintings = data;
                updateParrotAd(data);
            },
            error : function(data) {
                console.log(data)
                window.alert("Failed to load painting ad..");
                // do something
            }
        }); 
    }
}
var adPaintings = null;
function updateParrotAd(data = null) {
    if(!data){
        data = adPaintings;
    }
    var result = JSON.parse(data);
    var obj_keys = Object.keys(result);
    var ran_key = obj_keys[Math.floor(Math.random() * obj_keys.length)];
    var adTitle = document.getElementById('parrot6adTitle');
    var adImage = document.getElementById('parrot6adImage');
    var adHolder = document.getElementById('parrot6ad');
    var catagoryHolder = document.getElementById('parrot6adCatagories');
    var catagoriesArray = JSON.parse(result[ran_key].availableSizes);
    var formatted = [];
    var dic = flipJson(AvailableSizes);
    for (var index in catagoriesArray) {

        formatted.push(dic[catagoriesArray[index]]);
    }
    var catString = formatted.join(", ");
    adTitle.style.whiteSpace = "pre";
    adTitle.style.textDecoration = "none";
    adTitle.innerHTML = "Parrot6 Art  &#9829;  " + result[ran_key].title + "  &#9829;";
    catagoryHolder.innerHTML = "&#9829;  " + catString + "  &#9829;";
    if (result[ran_key].description != null) {
        //adTitle.innerHTML += " | " + result[ran_key].description;
    }
    //adTitle.href = result[ran_key].shop_url;
    adImage.src = PaintingUrl(JSON.parse(result[ran_key].images)[0]);
    adImage.style.cursor = "pointer";
    adImage.onclick = () => {
        window.open('https://parrot6.com/shop/#product/' + result[ran_key].sku);
    };
    adTitle.onclick = () => {
        window.open('https://parrot6.com/shop/#product/' + result[ran_key].sku);
    };
}

function manualRefresh(){

}
var colors = [
    "#FF0000",
    "#FFA500",
    "#FFFF00",
    "#00FF00",
    "#0000FF",
    "#4B0082",
    "#9400D3"
];
function TextDecorator(inputString, colorStringArray = null) {
    const mc = 512;
    
    if(colorStringArray != null){
        colors = colorStringArray;
    }

    const gabLength = 24;

    const string = inputString;
    let length = string.length;
    let divider = 1;
    if (length%2 !== 0) length++;

    while (mc < (length / divider) * gabLength + divider) {
        divider++;
    }

    const components = Array.from(string)
        .reduce((acc, char, index) => {
            if (index % divider === 0) {
                acc.push([char]);
            } else {
                acc[acc.length - 1].push(char);
            }
            return acc;
        }, [])
        .map(chunk => chunk.join(''));

    let final = "";
    let colorCounter = 0;

    components.forEach((component) => {
        final += `<color=${colors[colorCounter % colors.length]}>${component}</color>`;
        colorCounter++;
    });

    return final;
}

function generateRainbowText(){
    var input = document.getElementById('rainbowTextInput').value;
    var output = TextDecorator(input);
    document.getElementById('rainbowTextOutput').value = output;
    $('#rainbowTextOutput').height(0);
    $('#rainbowTextOutput').height($('#rainbowTextOutput')[0].scrollHeight);
}
function copyRainbowText(){
    var text = document.getElementById('rainbowTextOutput').value;
    copyTextToClipboard(text);
}
var keywordColoringDic = {
    Legendary: "purple",
    Exceptional: "blue",
    Impressive: "green",
    Normal: "gray",
    Female: "pink",
    " Male": "lightblue",
    Available: "green",
    Attack: "red",
    Mythic: "gold"
}
function drawKeywords(){
    var holder = document.getElementById('keywordList');
    holder.innerHTML = "";
    for(var key in keywordColoringDic){
        var span = document.createElement('span');
        span.classList = "col-auto"
        span.style.color = keywordColoringDic[key];
        span.innerText = key;
        holder.appendChild(span);
    }
}
function drawColors(){
    var holder = document.getElementById('colorList');
    holder.innerHTML = "";
    for(var color in colors){
        var thisColor = document.createElement('input');
        thisColor.classList = "rainbowColor col p-0"
        thisColor.type = "color";
        thisColor.value = colors[color];
        thisColor.oninput = () => {updateColors();};
        holder.appendChild(thisColor);
    }
}
function updateColors(){
    var newList = [];
    $('.rainbowColor').each((input, item) => {
        newList.push(item.value)
    });
    colors = newList;
    console.log(colors);
}
function generateKeywordColoredText(){
    var value = document.getElementById('keywordColoringInput').value;
    for(var key in keywordColoringDic){
        var regEx = new RegExp(key, "ig");
        var newString = value.replaceAll(regEx, `<color=${keywordColoringDic[key]}>${key}</color>`);
        if(newString.length < 512){
            value = newString;
        }
    }
    document.getElementById('keywordColoringOutput').value = value;
    $('#keywordColoringOutput').height(0);
    $('#keywordColoringOutput').height($('#keywordColoringOutput')[0].scrollHeight);
}
function copyKeywordColoredText(){
    var text = document.getElementById('keywordColoringOutput').value;
    copyTextToClipboard(text);
}
function addKeyword(){
    var key = document.getElementById('addKeywordKey').value;
    var color = document.getElementById('addKeywordColor').value;
    if(color == ""){
        if(keywordColoringDic[key] != undefined) delete(keywordColoringDic[key]);
    } else {
        keywordColoringDic[key] = color;
    }
    saveToolsState();
    drawKeywords();
    document.getElementById('addKeywordKey').value = "";
    document.getElementById('addKeywordColor').value = "";
}

//save tools tab states - load in from loadState()
function saveToolsState(){
    localStorage['keywordColoringDic'] = JSON.stringify(keywordColoringDic);
}

function showErrorLog(){
    document.getElementById('errorLogHolder').style.display = "block";
}

async function sendErrorLogToDiscord() {
    var WebhookUrl = "https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN"
    var message = "From: " +document.getElementById('playerNameInput').value + "\n" + "<@142545223396884480>\n" + document.getElementById('errorLog').value;
    var params = {
        content: message
    }
    const request = new XMLHttpRequest();
    request.open("POST", WebhookUrl);
    // replace the url in the "open" method with yours
    request.setRequestHeader('Content-type', 'application/json');
    request.onreadystatechange = function () {
        if (request.readyState === 4) {
            if (request.status === 200 || request.status === 204 ) {
                alert("Shared Succesfully!");
            } else {
                alert("Share to discord failed.\n")
            }
        }
    }
    request.send(JSON.stringify(params));
}