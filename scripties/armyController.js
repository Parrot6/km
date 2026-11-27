function initializeArmyScreen() {
    loadState();
    loadArmies();
    buildArmyCards();
}
var Armies = {
    NobleName: {

    }
}
function wipeAllArmies() {
    for (item in Nobles) {
        Nobles[item].ArmyComposition = null;
    }
    initializeArmyScreen();
}
function loadArmies() {
    Armies = {};
    for (item in Nobles) {
        var thisArmyComposition = Nobles[item].ArmyComposition;
        if (thisArmyComposition == null || thisArmyComposition == undefined) {
            thisArmyComposition = new ArmyComposition();
            Nobles[item].ArmyComposition = thisArmyComposition;
        }
        thisArmyComposition["Level"] = Nobles[item].Level;
        Armies[item] = thisArmyComposition;
    }
}

function buildArmyCards(holder = 'armyHolder') {
    var armyHolder = document.getElementById(holder);
    armyHolder.innerHTML = "";
    for (item in Armies) {
        var thisCard = createArmyContainerCard(Armies[item], item);
        armyHolder.appendChild(thisCard);
    }
}
function createArmyContainerCard(thisArmy, updatekey, copy = false) {
    var thisCardHolder = document.createElement('div');
    thisCardHolder.classList = "col-12 col-xl-6 mx-auto px-2";
    
    var thisCard = document.createElement('div');
    thisCard.classList = "armyCard mx-1";
    thisCard.id = updatekey + "ArmyHolder";
    //Row1
    var titleRow = document.createElement('div');
    titleRow.classList = "row pb-2 armyCardTitle";
    var spacer = document.createElement('div');
    spacer.classList = "col";
    var title = document.createElement('div');
    title.classList = "col-auto text-right pt-1 me-0 pe-1";
    title.innerText = updatekey + "  -  Lvl";
    var level = document.createElement('input');
    level.classList = "col-auto armyLevelInput";
    level.style.width = 70;
    level.style.paddingRight = 2;
    level.style.borderRadius = "0px 16px 16px 0px";
    level.value = thisArmy.Level;
    level.type = "number";
    level.setAttribute('data-id', updatekey);
    level.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            // Cancel the default action, if needed
            e.preventDefault();
            var id = e.target.dataset.id;
            var lvl = parseInt(e.target.value);
            Armies[id].Level = lvl;
            Nobles[id].Level = lvl;
            initializeArmyScreen();
            saveState();
        }
    });
    level.addEventListener("focusout", (e) => {
        e.preventDefault();
        var id = e.target.dataset.id;
        var lvl = parseInt(e.target.value);
        Armies[id].Level = lvl;
        Nobles[id].Level = lvl;
        initializeArmyScreen();
        saveState();
    });
    // min and max val
    level.addEventListener("change", function () {
        let v = parseInt(this.value);
        if (v < 1) this.value = 1;
        if (v > 120) this.value = 120;
    });
    var spacer2 = document.createElement('div');
    spacer2.classList = "col";
    titleRow.appendChild(spacer);
    titleRow.appendChild(title);
    titleRow.appendChild(level);
    titleRow.appendChild(spacer2);
    thisCard.appendChild(titleRow);
    var thisArmyComposition = thisArmy;

    //Row1
    var row1 = document.createElement('div');
    row1.classList = "row px-2 armyCardRow";
    var row1box1 = inCol4(getArmyCard(thisArmyComposition.Level0Slot1.Unit.Quantity, thisArmyComposition.Level0Slot1.Unit.Type,
        updatekey, "Level0Slot1").Holder);
    var row1box2 = inCol4(getArmyCard(thisArmyComposition.Level0Slot2.Unit.Quantity, thisArmyComposition.Level0Slot2.Unit.Type,
        updatekey, "Level0Slot2").Holder);
    var row1box3 = inCol4(getArmyCard(thisArmyComposition.Level0Slot3.Unit.Quantity, thisArmyComposition.Level0Slot3.Unit.Type,
        updatekey, "Level0Slot3").Holder);
    row1.appendChild(row1box1);
    row1.appendChild(row1box2);
    row1.appendChild(row1box3);
    thisCard.appendChild(row1);

    //Row2
    var row2 = document.createElement('div');
    row2.classList = "row px-2 armyCardRow";
    var row2box1 = inCol4(getChampCard(thisArmyComposition.Level25.Champion.Name, thisArmyComposition.Level25.Unit.Type,
        thisArmyComposition.Level25.Unit.Quantity, updatekey, "Level25").Holder);
    var row2box2 = inCol4(getBannerCard(thisArmyComposition.Level, thisArmyComposition.Level45.Banner.Type, thisArmyComposition.Level100.Banner.Type, updatekey).Holder);
    var row2box3 = inCol4(getChampCard(thisArmyComposition.Level40.Champion.Name, thisArmyComposition.Level40.Unit.Type,
        thisArmyComposition.Level40.Unit.Quantity, updatekey, "Level40").Holder);
    if (thisArmy.Level >= 25) row2.appendChild(row2box1); else row2.appendChild(inCol4(getEmptyCard().Holder));
    if (thisArmy.Level >= 45) row2.appendChild(row2box2); else row2.appendChild(inCol4(getEmptyCard().Holder));
    if (thisArmy.Level >= 40) row2.appendChild(row2box3); else row2.appendChild(inCol4(getEmptyCard().Holder));
    thisCard.appendChild(row2);

    //Row3
    var row3 = document.createElement('div');
    row3.classList = "row px-2 mb-0 armyCardRow";
    var row3box1 = inCol4(getChampCard(thisArmyComposition.Level60.Champion.Name, thisArmyComposition.Level60.Unit.Type,
        thisArmyComposition.Level60.Unit.Quantity, updatekey, "Level60").Holder);
    var row3box2 = inCol4(getButtonCard(updatekey).Holder);
    var row3box3 = inCol4(getChampCard(thisArmyComposition.Level80.Champion.Name, thisArmyComposition.Level80.Unit.Type,
        thisArmyComposition.Level80.Unit.Quantity, updatekey, "Level80").Holder);
    if (thisArmy.Level >= 60) row3.appendChild(row3box1); else row3.appendChild(inCol4(getEmptyCard().Holder));
    row3.appendChild(row3box2);
    if (thisArmy.Level >= 80) row3.appendChild(row3box3); else row3.appendChild(inCol4(getEmptyCard().Holder));
    thisCard.appendChild(row3);
    if (copy) {
        var inputs = thisCard.getElementsByTagName("input");
        for (var i = 0; i < inputs.length; i++) {
            inputs[i].disabled = true;
        }
        var selects = thisCard.getElementsByTagName("select");
        for (var i = 0; i < selects.length; i++) {
            selects[i].disabled = true;
        }
        var textareas = thisCard.getElementsByTagName("textarea");
        for (var i = 0; i < textareas.length; i++) {
            textareas[i].disabled = true;
        }
        var buttons = thisCard.getElementsByTagName("button");
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].disabled = true;
        }
    }

    thisCardHolder.appendChild(thisCard);
    return thisCardHolder;
}

function updateNoblesArmy(key) {
    Nobles[key].ArmyComposition = Armies[key];
    localStorage['Nobles'] = JSON.stringify(Nobles);
}
var Champion = {
    "Name": "Arga",
    "Rarity": "Uncommon",
    "Class": "Officer",
    "Troop": "all",
    "Passive1": "Speed",
    "Passive2": "",
    "Passive3": "",
    "Active1": "Speeddebufftonearbyenemy",
    "ActiveTrigger": "Time/FullCharge",
    "Special": "",
    "Rating": "",
    "Reason": "",
    "Url": "https://static.wikia.nocookie.net/kingdommaker/images/4/43/Champ_arga.png/revision/latest/scale-to-width-down/58?cb=20230105194755"
}
class ArmyComposition {
    constructor(ArmyJson = null) {
        if (ArmyJson == null) return;
        for (key in ArmyJson) {
            this.key = ArmyJson[key];
        }
    }
    Level0Slot1 = {
        Unit: {
            Type: "Swordsmen",
            Quantity: 450
        }
    };
    Level0Slot2 = {
        Unit: {
            Type: "Swordsmen",
            Quantity: 450
        }
    };
    Level0Slot3 = {
        Unit: {
            Type: "Swordsmen",
            Quantity: 450
        }
    };
    Level25 = {
        Champion: {
            Name: "Basilea",
            Level: 1
        },
        Unit: {
            Type: "Swordsmen",
            Quantity: 450
        }
    };
    Level40 = {
        Champion: {
            Name: "Rowan",
            Level: 1
        },
        Unit: {
            Type: "Swordsmen",
            Quantity: 450
        }
    };
    Level45 = {
        Banner: {
            Type: "Shrieking Hawk",
            Tier: "Common"
        }
    };
    Level60 = {
        Champion: {
            Name: "Robert",
            Level: 1
        },
        Unit: {
            Type: "Swordsmen",
            Quantity: 450
        }
    };
    Level80 = {
        Champion: {
            Name: "Terric",
            Level: 1
        },
        Unit: {
            Type: "Swordsmen",
            Quantity: 450
        }
    };
    Level100 = {
        Banner: {
            Type: "Shrieking Hawk",
            Tier: "Common"
        }
    };
}

//Run this manually to regenerate "Units" object.. make modifications as needed.
function buildTroopTypes() {
    BattalionType = {};
    const unitRows = wikiMilitaryUnits.split(/\r?\n/);
    const names = unitNames.replaceAll('\n', '').split(',');
    for (var i = 0; i < unitRows.length; i += 2) {
        var thisUnit = {};
        var titleRow = unitRows[i].replaceAll('"', '').split('&');
        var dataRow = unitRows[i + 1].replaceAll('"', '').split('&');
        for (var j = 1; j < titleRow.length - 1; j++) { //skip first col
            thisUnit[titleRow[j]] = dataRow[j]?.trim();
        }
        var name = names[i / 2]; //skip row between each unit values
        thisUnit["Tier"] = "2"; //no prefix for archer, sword, axe
        if (name.indexOf("Militia") != -1) {
            thisUnit["Tier"] = "1";
        } else if (name.indexOf("Veteran") != -1 || name.indexOf("Heavy") != -1) {
            thisUnit["Tier"] = "3";
        } else if (name.indexOf("Royal") != -1 || name.indexOf("Giant") != -1) {
            thisUnit["Tier"] = "4";
        }
        Units[names[i / 2]] = thisUnit;
    }
    console.log(Units);
}
var Units = {
    "Militia Swordsmen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/8/89/Icon_troop_swd1.png/revision/latest/scale-to-width-down/64?cb=20230227183725",
        "Power": "480",
        "Damage": "12",
        "Health": "1,500",
        "Range": "0",
        "Speed": "22",
        "Weight": "1",
        "Tier": "1"
    },
    "Swordsmen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/c/c1/Icon_troop_swd2.png/revision/latest/scale-to-width-down/64?cb=20230227191211",
        "Power": "1,444",
        "Damage": "23",
        "Health": "2,600",
        "Range": "0",
        "Speed": "22",
        "Weight": "1",
        "Tier": "2"
    },
    "Veteran Swordsmen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/2/2a/Icon_troop_swd3.png/revision/latest/scale-to-width-down/64?cb=20230227191230",
        "Power": "4,320",
        "Damage": "40",
        "Health": "4,500",
        "Range": "0",
        "Speed": "22",
        "Weight": "1",
        "Tier": "3"
    },
    "Royal Swordsmen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/e/e2/Icon_troop_swd4.png/revision/latest/scale-to-width-down/64?cb=20230227191245",
        "Power": "12,967",
        "Damage": "67",
        "Health": "7,800",
        "Range": "0",
        "Speed": "22",
        "Weight": "1",
        "Tier": "4"
    },
    "Militia Archers": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/a/a5/Icon_troop_arc1.png/revision/latest/scale-to-width-down/64?cb=20230227203220",
        "Power": "278",
        "Damage": "28",
        "Health": "314",
        "Range": "150",
        "Speed": "21",
        "Weight": "1",
        "Tier": "1"
    },
    "Archers": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/0/00/Icon_troop_arc2.png/revision/latest/scale-to-width-down/64?cb=20230227203245",
        "Power": "835",
        "Damage": "50",
        "Health": "545",
        "Range": "150",
        "Speed": "21",
        "Weight": "1",
        "Tier": "2"
    },
    "Veteran Archers": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/4/4b/Icon_troop_arc3.png/revision/latest/scale-to-width-down/64?cb=20230227203310",
        "Power": "2,503",
        "Damage": "87",
        "Health": "942",
        "Range": "150",
        "Speed": "21",
        "Weight": "1",
        "Tier": "3"
    },
    "Royal Archers": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/6/61/Icon_troop_arc4.png/revision/latest/scale-to-width-down/64?cb=20230227203338",
        "Power": "7,509",
        "Damage": "147",
        "Health": "1,600",
        "Range": "150",
        "Speed": "21",
        "Weight": "1",
        "Tier": "4"
    },
    "Militia Cavalry": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/9/92/Icon_troop_cav1.png/revision/latest/scale-to-width-down/64?cb=20230228001936",
        "Power": "1,228",
        "Damage": "28",
        "Health": "5,000",
        "Range": "0",
        "Speed": "23",
        "Weight": "3",
        "Tier": "1"
    },
    "Cavalry": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/0/0e/Icon_troop_cav2.png/revision/latest/scale-to-width-down/64?cb=20230228001959",
        "Power": "3,669",
        "Damage": "52",
        "Health": "8,600",
        "Range": "0",
        "Speed": "23",
        "Weight": "3",
        "Tier": "2"
    },
    "Veteran Cavalry": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/d/dd/Icon_troop_cav3.png/revision/latest/scale-to-width-down/64?cb=20230228002031",
        "Power": "11,048",
        "Damage": "91",
        "Health": "14,900",
        "Range": "0",
        "Speed": "23",
        "Weight": "3",
        "Tier": "3"
    },
    "Royal Cavalry": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/0/04/Icon_troop_cav4.png/revision/latest/scale-to-width-down/64?cb=20230228002050",
        "Power": "33,124",
        "Damage": "150",
        "Health": "25,800",
        "Range": "0",
        "Speed": "23",
        "Weight": "3",
        "Tier": "4"
    },
    "Axemen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/4/40/Icon_troop_axe2.png/revision/latest/scale-to-width-down/64?cb=20230228002334",
        "Power": "1,421",
        "Damage": "25",
        "Health": "2,300",
        "Range": "0",
        "Speed": "22",
        "Weight": "1",
        "Tier": "2"
    },
    "Veteran Axemen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/55/Icon_troop_axe3.png/revision/latest/scale-to-width-down/64?cb=20230228002353",
        "Power": "4,277",
        "Damage": "45",
        "Health": "4,100",
        "Range": "0",
        "Speed": "22",
        "Weight": "1",
        "Tier": "3"
    },
    "Royal Axemen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/9/9f/Icon_troop_axe4.png/revision/latest/scale-to-width-down/64?cb=20230228002412",
        "Power": "12,823",
        "Damage": "74",
        "Health": "7,000",
        "Range": "0",
        "Speed": "22",
        "Weight": "1",
        "Tier": "4"
    },
    "Crossbowmen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/a/a7/Icon_troop_xbw2.png/revision/latest/scale-to-width-down/64?cb=20230228002219",
        "Power": "1,303",
        "Damage": "50",
        "Health": "607",
        "Range": "150",
        "Speed": "21",
        "Weight": "1",
        "Tier": "2"
    },
    "Veteran Crossbowmen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/3/31/Icon_troop_xbw3.png/revision/latest/scale-to-width-down/64?cb=20230228002241",
        "Power": "3,925",
        "Damage": "86",
        "Health": "1,100",
        "Range": "150",
        "Speed": "21",
        "Weight": "1",
        "Tier": "3"
    },
    "Royal Crossbowmen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/3/32/Icon_troop_xbw4.png/revision/latest/scale-to-width-down/64?cb=20230228002300",
        "Power": "11,760",
        "Damage": "144",
        "Health": "1,800",
        "Range": "150",
        "Speed": "21",
        "Weight": "1",
        "Tier": "4"
    },
    "Catapults": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/3/3f/Icon_mac_cat2.png/revision/latest/scale-to-width-down/64?cb=20230228002547",
        "Power": "30,189",
        "Damage": "816",
        "Health": "4,700",
        "Range": "180",
        "Speed": "20",
        "Weight": "25",
        "Tier": "2"
    },
    "Heavy Catapults": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/5b/Icon_mac_cat3.png/revision/latest/scale-to-width-down/64?cb=20230228002609",
        "Power": "100.7k",
        "Damage": "1,500",
        "Health": "8,200",
        "Range": "180",
        "Speed": "20",
        "Weight": "25",
        "Tier": "3"
    },
    "Giant Catapults": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/0/07/Icon_mac_cat4.png/revision/latest/scale-to-width-down/64?cb=20230228002632",
        "Power": "336.2k",
        "Damage": "2,500",
        "Health": "14,200",
        "Range": "180",
        "Speed": "20",
        "Weight": "25",
        "Tier": "4"
    },
    "Rockbreakers": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/5d/Icon_mac_ram2.png/revision/latest/scale-to-width-down/64?cb=20230228002703",
        "Power": "955",
        "Damage": "132",
        "Health": "6,100",
        "Range": "0",
        "Speed": "20",
        "Weight": "25",
        "Tier": "2"
    },
    "Heavy Rockbreakers": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/1/16/Icon_mac_ram3.png/revision/latest/scale-to-width-down/64?cb=20230228002724",
        "Power": "2,475",
        "Damage": "198",
        "Health": "10,600",
        "Range": "0",
        "Speed": "20",
        "Weight": "25",
        "Tier": "3"
    },
    "Giant Rockbreakers": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/5e/Icon_mac_ram4.png/revision/latest/scale-to-width-down/64?cb=20230228002750",
        "Power": "7,150",
        "Damage": "331",
        "Health": "18,300",
        "Range": "0",
        "Speed": "20",
        "Weight": "25",
        "Tier": "4"
    },
    "Trebuchets": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/4/46/Icon_mac_tre2.png/revision/latest/scale-to-width-down/64?cb=20230228002822",
        "Power": "190.2k",
        "Damage": "3,800",
        "Health": "22,200",
        "Range": "270",
        "Speed": "10",
        "Weight": "50",
        "Tier": "2"
    },
    "Heavy Trebuchets": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/7/72/Icon_mac_tre3.png/revision/latest/scale-to-width-down/64?cb=20230228002845",
        "Power": "757.4k",
        "Damage": "6,800",
        "Health": "38,500",
        "Range": "324",
        "Speed": "10",
        "Weight": "50",
        "Tier": "3"
    },
    "Giant Trebuchets": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/9/9d/Icon_mac_tre4.png/revision/latest/scale-to-width-down/64?cb=20230228002915",
        "Power": "2.263mil",
        "Damage": "11,700",
        "Health": "66,600",
        "Range": "324",
        "Speed": "10",
        "Weight": "50",
        "Tier": "4"
    }
}
//Run this manually to regenerate "Units" object.. make modifications as needed.
function buildTroopTypes() {
    BattalionType = {};
    const unitRows = wikiMilitaryUnits.split(/\r?\n/);
    const names = unitNames.replaceAll('\n', '').split(',');
    for (var i = 0; i < unitRows.length; i += 2) {
        var thisUnit = {};
        thisUnit['Url'] = "";
        var titleRow = unitRows[i].replaceAll('"', '').split('&');
        var dataRow = unitRows[i + 1].replaceAll('"', '').split('&');
        for (var j = 1; j < titleRow.length - 1; j++) { //skip first col
            thisUnit[titleRow[j]] = dataRow[j]?.trim();
        }
        var name = names[i / 2]; //skip row between each unit values
        thisUnit["Tier"] = "2"; //no prefix for archer, sword, axe
        if (name.indexOf("Militia") != -1) {
            thisUnit["Tier"] = "1";
        } else if (name.indexOf("Veteran") != -1 || name.indexOf("Heavy") != -1) {
            thisUnit["Tier"] = "3";
        } else if (name.indexOf("Royal") != -1 || name.indexOf("Giant") != -1) {
            thisUnit["Tier"] = "4";
        }
        Units[names[i / 2]] = thisUnit;
    }
    console.log(Units);
}
var Enemy = {
    "Ember Maul": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639",
        "Type": "Small",
        "Damage": "Medium",
        "Health": "Low",
        "Range": "0",
        "Tier": "2"
    },
    "Bonewrecker": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/e/ee/Icon_orc_tanklight_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234622",
        "Type": "Large",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Enforcer": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/f/fb/Icon_boss_orc_heavy.jpg/revision/latest/scale-to-width-down/64?cb=20231104024743",
        "Type": "Boss",
        "Damage": "Very High",
        "Health": "Very High",
        "Range": "0",
        "Tier": "2"
    },
    "Magmamancer": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639",
        "Type": "Small",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Volcanus": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639",
        "Type": "Large",
        "Damage": "High",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Slagrider": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639",
        "Type": "Small",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Igneous Brute": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Icon_orc_tankmed_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234644",
        "Type": "Large",
        "Damage": "Medium",
        "Health": "High",
        "Range": "0",
        "Tier": "2"
    },
    "Flame Flinger": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/e/ef/Icon_orc_dpsarrow_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234411",
        "Type": "Small",
        "Damage": "Low",
        "Health": "Low",
        "Range": "0",
        "Tier": "2"
    },
    "Firestorm": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/4/41/Icon_orc_dpsarrow_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234352",
        "Type": "Large",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Blazerker": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639",
        "Type": "Small",
        "Damage": "High",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Molten Fiend": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/d/d6/Icon_orc_tankheavy_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234457",
        "Type": "Large",
        "Damage": "High",
        "Health": "High",
        "Range": "0",
        "Tier": "2"
    },
    "Doom Watch": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/52/Unknown.jpg/revision/latest/scale-to-width-down/64?cb=20221215234639",
        "Type": "Small",
        "Damage": "High",
        "Health": "Low",
        "Range": "0",
        "Tier": "2"
    },
    "Lava Lord": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/f/f8/Icon_orc_dpsbolt_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234431",
        "Type": "Large",
        "Damage": "High",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Frostfallen": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/9/94/Icon_und_tanklight_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234928",
        "Type": "Small",
        "Damage": "Medium",
        "Health": "Low",
        "Range": "0",
        "Tier": "2"
    },
    "Grave Warden": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/0/06/Icon_und_tanklight_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234908",
        "Type": "Large",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Councilor": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/6/60/Icon_boss_und_heavy.jpg/revision/latest/scale-to-width-down/64?cb=20231104024834",
        "Type": "Boss",
        "Damage": "Very High",
        "Health": "Very High",
        "Range": "0",
        "Tier": "2"
    },
    "Doom Slinger": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/5/5b/Icon_und_dpsboulder_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234826",
        "Type": "Small",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Abominable Fiend": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/7/79/Icon_und_dpsboulder_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234811",
        "Type": "Large",
        "Damage": "High",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Shatter Spine": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/0/08/Icon_und_tankmed_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234956",
        "Type": "Small",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Shambling Fiend": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/9/9e/Icon_und_tankmed_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234941",
        "Type": "Large",
        "Damage": "Medium",
        "Health": "High",
        "Range": "0",
        "Tier": "2"
    },
    "Wraith": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/1/1e/Icon_und_dpsarrow_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234715",
        "Type": "Small",
        "Damage": "Low",
        "Health": "Low",
        "Range": "0",
        "Tier": "2"
    },
    "Ice Banshee": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/b/bc/Icon_und_dpsarrow_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234700",
        "Type": "Large",
        "Damage": "Medium",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Death Knight": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/e/ec/Icon_und_tankheavy_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234855",
        "Type": "Small",
        "Damage": "High",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    },
    "Frozen Horror": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/1/1c/Icon_und_tankheavy_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234840",
        "Type": "Large",
        "Damage": "High",
        "Health": "High",
        "Range": "0",
        "Tier": "2"
    },
    "Fright Fang": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/1/1e/Icon_und_dpsbolt_sm.jpg/revision/latest/scale-to-width-down/64?cb=20231103234751",
        "Type": "Small",
        "Damage": "High",
        "Health": "Low",
        "Range": "0",
        "Tier": "2"
    },
    "Lich": {
        "Url": "https://static.wikia.nocookie.net/kingdommaker/images/d/d0/Icon_und_dpsbolt_lrg.jpg/revision/latest/scale-to-width-down/64?cb=20231103234732",
        "Type": "Large",
        "Damage": "High",
        "Health": "Medium",
        "Range": "0",
        "Tier": "2"
    }
};

//Run this manually to regenerate "Enemy" object.. make modifications as needed.
function buildEnemyTypes() {
    BattalionType = {};
    const unitRows = wikiMiltaryUnitsScrape;
    const names = unitNames.replaceAll('\n', '').split(',');
    for (var i = 0; i < unitRows.length; i += 2) {
        var thisUnit = {};
        var titleRow = unitRows[i].replaceAll('"', '').split('&&');
        var dataRow = unitRows[i + 1].replaceAll('"', '').split('&&');
        thisUnit['Url'] = titleRow[0]; //first col image
        for (var j = 1; j < titleRow.length - 1; j++) { //skip first col
            thisUnit[titleRow[j]] = dataRow[j]?.trim();
        }
        thisUnit["Tier"] = "2"; //?????
        Enemy[dataRow[0]] = thisUnit;
    }
    console.log(Enemy);
}

//Run this manually to regenerate "Banners" object.. make modifications as needed.
function buildBanners() {
    Banners = {};
    for (var i = 0; i < wikiBanners.length; i++) {
        var cols = wikiBanners[i].split(',');
        var thisBanner = {
            Type: cols[0],
            Tier: cols[1]
        }
        Banners[cols[0]] = thisBanner;
    }
    console.log(Banners);
}
//manually run to build the "Champions" object from csv file
function buildChampionsFromCsv() {
    $.ajax({
        type: "GET",
        url: BaseUrl('assets/Data/veradisChampsWithUrls.csv'),
        dataType: "text",
        success: function (data) { processCSV(data); }
    });
}

function processCSV(allText) {
    var allTextLines = allText.split(/\r\n|\n/);
    var headers = allTextLines[0].replaceAll(" ", "").split(',');
    for (var i = 1; i < allTextLines.length; i++) {
        var thisChamp = {};
        var thisRow = allTextLines[i].replaceAll(" ", "").split(",");
        for (var j = 0; j < headers.length; j++) {
            thisChamp[headers[j]] = thisRow[j];
            if (headers[j] == "Url") {
                var index = thisRow[j].indexOf('.png');
                thisChamp[headers[j]] = thisRow[j].slice(0, index + 4);
            }
        }
        thisChamp['Level'] = 1; //Add Level to csv
        Champions[thisRow[0]] = thisChamp;
    }

    console.log(Champions);
}
var BattalionType = {
    Swordsmen: "Swordsmen",
    VeteranSwordsmen: "Veteran Swordsmen",
}
function inCol4(element) {
    var outer = document.createElement('div');
    outer.classList = "col-4"
    outer.appendChild(element);
    return outer;
}

var isArmySelectEnabled = false;

function showSaveConfig(nobleName) {
    console.log(nobleName)
    $('#saveArmyConfigPopup').show();
    document.getElementById('saveArmyConfigPopupTitle').innerText = "Save \n" + nobleName + "'s Configuration?"
    document.getElementById('saveArmyConfigPopupInput').value = getAvailableSaveConfigName(nobleName);
    document.getElementById('saveArmyConfigPopupInput').setAttribute('data-id', nobleName);
    document.getElementById('saveArmyConfigPopupDesc').value = Armies[nobleName].Description;
}
function getAvailableSaveConfigName(nobleName) {
    var invalidName = true;
    var count = 1;
    while (invalidName) {
        if (SavedArmyConfigs[nobleName + "Configuration" + count] == undefined) {
            return nobleName + "Configuration" + count;
        } else {
            count++;
        }
    }
}
function showLoadConfig(targetArmy) {
    $('#loadArmyConfigPopup').show();
    var holder = document.getElementById('loadArmyConfigButtonHolder');
    var title = document.getElementById('loadArmyConfigPopupTitle');
    title.innerHTML = "Select a saved <br>army configuration."
    holder.innerHTML = "";
    for (key in SavedArmyConfigs) {
        var thisConfig = document.createElement('button');
        thisConfig.classList = "loadConfigArmyOption"
        thisConfig.innerText = key;
        thisConfig.setAttribute('data-target', targetArmy);
        thisConfig.setAttribute('data-source', key);
        thisConfig.onclick = (e) => {
            hideLoadConfig();
            var target = e.target.getAttribute('data-target');
            var source = e.target.getAttribute('data-source');
            Armies[target] = SavedArmyConfigs[source];
            updateNoblesArmy(target);
            initializeArmyScreen();
        }
        holder.prepend(thisConfig);
    }
}
function showManageSavedConfig() {
    $('#loadArmyConfigPopup').show();
    var holder = document.getElementById('loadArmyConfigButtonHolder');
    holder.innerHTML = "";
    var title = document.getElementById('loadArmyConfigPopupTitle');
    title.innerHTML = "Manage Saved Configs."
    for (key in SavedArmyConfigs) {
        var thisConfig = document.createElement('button');
        var deleteConfig = document.createElement('button');
        deleteConfig.classList = "col-2 deleteBtn";
        deleteConfig.innerText = "X";
        thisConfig.classList = "col-10"
        thisConfig.innerText = key;
        deleteConfig.setAttribute('data-source', key);
        deleteConfig.onclick = (e) => {
            hideLoadConfig();
            var source = e.target.getAttribute('data-source');
            delete (SavedArmyConfigs[source]);
            showManageSavedConfig();
            saveArmyConfigurations();
        }
        holder.prepend(deleteConfig);
        holder.prepend(thisConfig);
    }
}
function hideSaveConfig() {
    $('#saveArmyConfigPopup').hide();
}
function hideLoadConfig() {
    $('#loadArmyConfigPopup').hide();
}
var SavedArmyConfigs = {};
function saveConfig() {
    hideSaveConfig();
    var name = document.getElementById('saveArmyConfigPopupInput').value;
    var key = document.getElementById('saveArmyConfigPopupInput').getAttribute('data-id');
    SavedArmyConfigs[name] = Armies[key];
    SavedArmyConfigs[name].Description = document.getElementById('saveArmyConfigPopupDesc').value;
    SavedArmyConfigs[name].Role = Nobles[key].Role ?? "Unknown";
    saveArmyConfigurations();
}

//************DISCORD SHARE***********************/
var SavedDiscordWebHooks = {
    "Parrot6 Test Channel": "https://discordapp.com/api/webhooks/1179951124816613456/3gzgWz2OwJC7xKf6CNZ9j-_CFOgHADi2_VahMV-eOYsO6Z21zNl67ELK_OYxqHJNaquM"
};

function showShareArmyDiscord(targetArmy) {
    $('#shareDiscordPopup').show();
    var holder = document.getElementById('shareDiscordPopupHolder');
    var message = document.getElementById('optionalShareDiscordMessage');
    $(message).show();
    $(message).prev().show();
    message.value = "";
    document.getElementById('optionalShareDiscordTitle').value = "";
    holder.innerHTML = "";
    for (key in SavedDiscordWebHooks) {
        var thisConfig = document.createElement('button');
        thisConfig.classList = "loadConfigArmyOption"
        thisConfig.innerText = "Share to " + key;
        thisConfig.setAttribute('data-target', targetArmy);
        thisConfig.setAttribute('data-source', key);
        thisConfig.onclick = (e) => {
            hideLoadConfig();
            var target = e.target.getAttribute('data-target');
            var source = e.target.getAttribute('data-source');
            var optionalMessage = document.getElementById('optionalShareDiscordMessage').value;
            var optionalTitle = document.getElementById('optionalShareDiscordTitle').value;
            printArmy(target, SavedDiscordWebHooks[source], optionalMessage, optionalTitle);
            hideShareDiscordPopup();
        }
        holder.prepend(thisConfig);
    }
}
function hideShareDiscordPopup(){
    $('#shareDiscordPopup').hide();
}
function showSaveDiscordWebhook() {
    var key = getAvailableDiscordConfigName("Discord Webhook");
    $('#saveDiscordWebhookPopup').show();
    document.getElementById('saveDiscordWebhookPopupTitle').innerText = "Save a discord Webhook?"
    document.getElementById('saveDiscordWebhookPopupKeyInput').value = key;
    document.getElementById('saveDiscordWebhookPopupValueInput').value = "";
    document.getElementById('saveDiscordWebhookPopupValueInput').placeholder = "https://discordapp.com/api/webhooks/1179951124816613456/3gzgWz2OwJC7xKf6CNZ9j-_CFOgHADi2_VahMV-eOYsO6Z21zNl67ELK_OYxqHJNaquM";
    
    var holder = document.getElementById('saveDiscordWebhookPopupManageHolder');
    holder.innerHTML = "";
    //Manage Hooks
    for (key in SavedDiscordWebHooks) {
        var thisConfig = document.createElement('button');
        var deleteConfig = document.createElement('button');
        deleteConfig.classList = "col-2 deleteBtn";
        deleteConfig.innerText = "X";
        thisConfig.classList = "col-10"
        thisConfig.innerText = key;
        deleteConfig.setAttribute('data-source', key);
        deleteConfig.onclick = (e) => {
            hideLoadConfig();
            var source = e.target.getAttribute('data-source');
            delete (SavedDiscordWebHooks[source]);
            showSaveDiscordWebhook();
            saveDiscordWebhookConfigurations();
        }
        holder.prepend(deleteConfig);
        holder.prepend(thisConfig);
    }
}
function hideSaveDiscordWebhookPopup(){
    $('#saveDiscordWebhookPopup').hide();
}
function getAvailableDiscordConfigName(key) {
    var invalidName = true;
    var count = 1;
    while (invalidName) {
        if (SavedDiscordWebHooks[key + count] == undefined) {
            return key + count;
        } else {
            count++;
        }
    }
}
function saveDiscordWebhook(){
    var name = document.getElementById('saveDiscordWebhookPopupKeyInput').value;
    var value = document.getElementById('saveDiscordWebhookPopupValueInput').value;
    if(value == "" || value.indexOf("discord") < 0){
        alert("Please input a valid Discord Webhook Url!\nIt should begin with https://discordapp.com/api/webhooks/.....");
        return;
    }
    SavedDiscordWebHooks[name] = value;
    hideSaveDiscordWebhookPopup();
    saveDiscordWebhookConfigurations();
}
function saveDiscordWebhookConfigurations() {
    localStorage['SavedDiscordWebHooks'] = JSON.stringify(SavedDiscordWebHooks);
}

//***************** ARMY CARD PIECES *******************************/
function getButtonCard(key = "NobleName") {
    var outer = document.createElement('div');
    outer.classList = "row armyCardButtonHolder";
    if (isArmySelectEnabled) {
        var btn1 = document.createElement('button');
        btn1.classList = "col-12 armyCardButton mt-auto";
        btn1.textContent = "Select";
        outer.appendChild(btn1);
    }
    var btn2 = document.createElement('button');
    btn2.classList = "col-auto mx-auto armyCardButton";
    btn2.textContent = "Save Config";
    btn2.onclick = () => {
        showSaveConfig(key);
    }
    outer.appendChild(btn2);

    var btn3 = document.createElement('button');
    btn3.classList = "col-auto mx-auto armyCardButton";
    btn3.textContent = "Load Config";
    btn3.onclick = () => {
        showLoadConfig(key);
    }
    outer.appendChild(btn3);

    var Share = document.createElement('img');
    Share.src = "assets/Icons/discord.png";
    Share.onclick = () => { showShareArmyDiscord(key); };
    Share.classList = "col-auto mx-auto shareBtn";
    outer.appendChild(Share);

    var desc = document.createElement('div');
    desc.classList = "mt-1 armyDescription";
    desc.innerText = Armies[key]?.Description ?? "No Description";
    desc.title = Armies[key]?.Description ?? "No Description";
    outer.appendChild(desc);
    return { Holder: outer };
}
function getArmyCard(battalionSize = 0, type = "Swordsmen", updateKey = "NobleName", updateSlot = "Level0Slot1") {
    var outer = document.createElement('div');
    outer.classList = "row armyCardBattalionHolder mb-2 px-1 px-sm-2";
    var battalionPicHolder = document.createElement('div');
    battalionPicHolder.classList = "col-auto px-0";
    var battalionPic = document.createElement('img');
    battalionPic.classList = "unitTypePreview";
    battalionPic.setAttribute('data-id', type);
    var index = Units[type]?.Url.indexOf('/revision');
    battalionPic.src = Units[type]?.Url.slice(0, index) ?? "assets/Images/empty_battalion.png";
    battalionPic.onmouseenter = (e) => {
        showBattalionUnitPreview(e);
    }
    battalionPic.onmouseleave = (e) => {
        hideBattalionUnitPreview(e);
    }
    battalionPicHolder.appendChild(battalionPic);
    outer.appendChild(battalionPicHolder);

    var tier = (Units[type]?.Tier ?? "0")
    var quant = document.createElement('input');
    quant.classList = "col armyCardBattalionInput px-0 text-center t" + tier;
    quant.value = battalionSize;
    quant.oninput = (e) => {
        var thisArmy = Armies[updateKey];
        thisArmy[updateSlot].Unit.Quantity = e.target.value;
    }
    var temp2 = document.createElement('select');
    temp2.classList = "col-12 mx-auto armyCardBattalion mx-auto justify-content-center t" + tier;
    temp2.onchange = (e) => {
        temp2.classList.remove("t0");
        temp2.classList.remove("t1");
        temp2.classList.remove("t2");
        temp2.classList.remove("t3");
        temp2.classList.remove("t4");
        var tier = (Units[e.target.value]?.Tier ?? "0");
        if (tier == 0) e.target.previousSibling.value = 0;
        e.target.classList.add("t" + tier);
        e.target.previousSibling.classList.remove("t1");
        e.target.previousSibling.classList.remove("t2");
        e.target.previousSibling.classList.remove("t3");
        e.target.previousSibling.classList.remove("t4");
        e.target.previousSibling.classList.add("t" + tier);
        var thisArmy = Armies[updateKey];
        thisArmy[updateSlot].Unit.Type = e.target.value;
        var index = Units[e.target.value]?.Url.indexOf('/revision');
        battalionPic.src = Units[e.target.value]?.Url.slice(0, index) ?? "assets/Images/empty_battalion.png";
        battalionPic.setAttribute('data-id', e.target.value);
        updateNoblesArmy(updateKey);
    }

    for (var key of Object.keys(Units)) {
        var opt = document.createElement('option');
        opt.classList = key.replaceAll(" ", "") + "Unit" + " t" + (Units[key]?.Tier ?? "0");
        opt.value = key;
        opt.innerHTML = key;
        temp2.appendChild(opt);
    }
    var opt = document.createElement('option'); //Empty choice
    opt.classList = "t0";
    opt.value = "-";
    opt.innerHTML = "Empty";
    temp2.prepend(opt);

    outer.appendChild(quant);
    outer.appendChild(temp2);
    temp2.value = type;

    return { Holder: outer, Battalion: temp2 };
}
function getChampCard(champName = "Arga", type = "Swordsmen", battalionSize = 0, updateKey = "NobleName", updateSlot = "Level0Slot1") {
    var tier = Champions[champName]?.Rarity ?? "Common";
    var outer = document.createElement('div');
    outer.classList = "row justify-content-center text-center px-0";
    var champHolder = document.createElement('div');
    champHolder.classList = "col-12";
    var champ = document.createElement('img');
    champ.setAttribute('data-id', champName);
    champ.setAttribute('data-updateKey', updateKey);
    champ.setAttribute('data-updateSlot', updateSlot);
    champ.classList = "armyChampImage " + tier;
    champ.src = Champions[champName]?.Url ?? "assets/Images/empty_champ.png";
    champ.onmouseenter = (e) => {
        showChampPreview(e);
    }
    champ.onmouseleave = (e) => {
        hideChampPreview(e);
    }
    champ.onclick = (e) => {
        showChampPicker(e);
    }
    champHolder.appendChild(champ);
    outer.appendChild(champHolder);

    var temp2 = document.createElement('select');
    temp2.classList = "col-10 champCardSelect text-center " + tier;
    temp2.setAttribute('is', "ms-dropdown");
    temp2.onchange = (e) => {
        temp2.classList.remove("t0");
        temp2.classList.remove("Common");
        temp2.classList.remove("Uncommon");
        temp2.classList.remove("Rare");
        temp2.classList.remove("Epic");
        var rarity = Champions[e.target.value]?.Rarity ?? "t0";
        var value = e.target.value
        console.log(e.target.value)
        var url = Champions[e.target.value]?.Url ?? "assets/Images/empty_champ.png";
        e.target.classList.add(rarity);
        champ.src = url;
        champ.setAttribute('data-id', e.target.value);
        var thisArmy = Armies[updateKey];
        thisArmy[updateSlot].Champion.Name = e.target.value;
        if (value == "Empty") {

        }
        updateNoblesArmy(updateKey);
    }

    for (var key of Object.keys(Champions)) {
        var opt = document.createElement('option');
        opt.classList = "col-4 " + Champions[key].Rarity;
        opt.setAttribute("data-image", Champions[key].Url);
        opt.value = key;
        opt.innerHTML = key;
        temp2.appendChild(opt);
    }
    var opt = document.createElement('option');
    opt.classList = "col-4 t0";
    opt.value = "Empty";
    opt.innerHTML = "Empty";
    temp2.prepend(opt);
    outer.appendChild(temp2);
    temp2.value = champName;

    var inner = getArmyCard(battalionSize, type, updateKey, updateSlot);
    inner.Holder.classList += " mx-auto";
    outer.appendChild(inner.Holder);
    return { Holder: outer, Battalion: inner.Holder };
}
function getBannerCard(level = 1, name = "Shrieking Hawk", name2 = "Shrieking Hawk", updateKey = "NobleName", updateSlot = "Level45", updateSlot2 = "Level100") {
    var outer = document.createElement('div');
    outer.classList = "row armyCardBattalionHolder h-100";
    var row1 = document.createElement('div');
    row1.classList = "col-12 p-0";
    var temp1 = document.createElement('select');
    temp1.classList = "col-12 bannerCardSelect p-0 text-center " + Banners[name].Tier;
    temp1.onclick = (e) => {
        temp1.classList.remove("Common");
        temp1.classList.remove("Uncommon");
        temp1.classList.remove("Rare");
        temp1.classList.remove("Epic");
        e.target.classList.add(Banners[e.target.value].Tier);
        var thisArmy = Armies[updateKey];
        thisArmy[updateSlot].Banner.Type = e.target.value;
        thisArmy[updateSlot].Banner.Tier = Banners[e.target.value].Tier;
        updateNoblesArmy(updateKey);
    }

    for (var key of Object.keys(Banners)) {
        var opt = document.createElement('option');
        opt.classList = Banners[key].Tier;
        opt.value = key;
        opt.innerHTML = key;
        temp1.appendChild(opt);
    }
    temp1.value = name;
    row1.appendChild(temp1);
    outer.appendChild(row1);

    if (level >= 100) {
        var temp2 = document.createElement('select');
        temp2.classList = "col-12 bannerCardSelect p-0 text-center " + Banners[name2].Tier;
        temp2.onclick = (e) => {
            temp2.classList.remove("Common");
            temp2.classList.remove("Uncommon");
            temp2.classList.remove("Rare");
            temp2.classList.remove("Epic");
            e.target.classList.add(Banners[e.target.value].Tier);
            var thisArmy = Armies[updateKey];
            thisArmy[updateSlot2].Banner.Type = e.target.value;
            thisArmy[updateSlot2].Banner.Tier = Banners[e.target.value].Tier;
            updateNoblesArmy(updateKey);
        }
        for (var key of Object.keys(Banners)) {
            var opt = document.createElement('option');
            opt.classList = Banners[key].Tier;
            opt.value = key;
            opt.innerHTML = key;
            temp2.appendChild(opt);
        }
        temp2.value = name2;
        outer.appendChild(temp2);
    } else {
        var temp2 = document.createElement('img');
        temp2.style.height = "80px";
        temp2.style.width = "90px";
        temp2.src = "assets/Images/locked_banner.png";
        outer.appendChild(temp2);
    }
    return { Holder: outer, Banner1: temp1, Banner2: temp2 };
}
function getEmptyCard() {
    var outer = document.createElement('div');
    outer.classList = "col-4 armyCardBattalionHolder mb-2";
    return { Holder: outer };
}
function updateChampionSelection(updateKey, updateSlot, newValue) {
    var thisArmy = Armies[updateKey];
    console.log(thisArmy[updateSlot])
    if(newValue != "Empty"){
        thisArmy[updateSlot].Champion = Champions[newValue];
    } else {
        thisArmy[updateSlot].Champion.Name = newValue;
    }
    updateNoblesArmy(updateKey);
    initializeArmyScreen();
}

/**************** POP UPS **************/
function showChampPreview(e) {
    var popupTitle = document.getElementById('previewChampionTitle')
    var champName = e.target.getAttribute('data-id');
    popupTitle.innerText = (champName.trim() == "-" ? "Empty" : champName);
    var popupPreview = document.getElementById('previewChampion');
    popupPreview.style.display = "block";
    var width = popupPreview.offsetWidth;
    var rarity = Champions[champName]?.Rarity ?? "t0";
    popupPreview.style.top = $(e.target).offset().top - $(window).scrollTop() + e.target.height;
    popupPreview.style.left = Math.min(Math.max(0, $(e.target).offset().left), $(window).width() - width);
    popupPreview.classList.remove("t0");
    popupPreview.classList.remove("t1");
    popupPreview.classList.remove("t2");
    popupPreview.classList.remove("t3");
    popupPreview.classList.remove("t4"); popupPreview.classList.remove("Common");
    popupPreview.classList.remove("Uncommon");
    popupPreview.classList.remove("Rare");
    popupPreview.classList.remove("Epic");
    popupPreview.classList.add(rarity);
    var popupPreviewHolder = document.getElementById('previewChampionHolder');
    popupPreviewHolder.innerText = "";
    if (Champions[champName] == undefined) {
        popupPreviewHolder.innerHTML = "<img src='assets/Images/empty_champ.png'/>";
        return;
    }
    var thisChamp = Champions[champName];
    for (key in thisChamp) {
        if (thisChamp[key] != "" && key != "Url" && key != "Name") popupPreviewHolder.innerText += key + ": " + thisChamp[key] + "\n";
    }
}
function showBattalionUnitPreview(e) {
    var popupTitle = document.getElementById('previewChampionTitle')
    var unitName = e.target.getAttribute('data-id');
    popupTitle.innerText = (unitName == "-" ? "Empty" : unitName);;
    var popupPreview = document.getElementById('previewChampion');
    popupPreview.style.display = "block";
    var width = popupPreview.offsetWidth;
    var rarity = Units[unitName]?.Tier ?? "t0";
    popupPreview.style.top = $(e.target).offset().top - $(window).scrollTop() + e.target.height;
    popupPreview.style.left = Math.min(Math.max(0, $(e.target).offset().left), $(window).width() - width);
    popupPreview.classList.remove("t0");
    popupPreview.classList.remove("t1");
    popupPreview.classList.remove("t2");
    popupPreview.classList.remove("t3");
    popupPreview.classList.remove("t4");
    popupPreview.classList.remove("Common");
    popupPreview.classList.remove("Uncommon");
    popupPreview.classList.remove("Rare");
    popupPreview.classList.remove("Epic");
    popupPreview.classList.add("t" + rarity);
    var popupPreviewHolder = document.getElementById('previewChampionHolder');
    popupPreviewHolder.innerText = "";
    if (Units[unitName] == undefined) {
        popupPreviewHolder.innerHTML = "<img class='mt-2' src='assets/Images/empty_battalion.png'/>";
        return;
    }
    var thisChamp = Units[unitName];
    for (key in thisChamp) {
        if (thisChamp[key] != "" && key != "Url" && key != "Name" && key != "Tier") popupPreviewHolder.innerText += key + ": " + thisChamp[key] + "\n";
    }
}
function hideBattalionUnitPreview(champName, e) {
    var popupPreview = document.getElementById('previewChampion');
    popupPreview.style.display = "none";
}
function hideChampPreview(champName, e) {
    var popupPreview = document.getElementById('previewChampion');
    popupPreview.style.display = "none";
}
function saveArmyConfigurations() {
    localStorage['SavedArmyConfigs'] = JSON.stringify(SavedArmyConfigs);
}

function showBannerPicker(e) {
    var champPickerContainer = document.getElementById('champPickerContainer');
    champPickerContainer.innerHTML = "";
    var closeBtn = document.createElement('button');
    closeBtn.innerHTML = "X"
    closeBtn.style.position = "absolute";
    closeBtn.style.right = "20px";
    closeBtn.style.top = "20px";
    closeBtn.onclick = () => { hideChampPicker(); };
    champPickerContainer.appendChild(closeBtn);
    
    var updateKey = e.target.getAttribute('data-updateKey');
    var updateSlot = e.target.getAttribute('data-updateSlot');

    var titleRow = document.createElement('div');
    titleRow.classList = "row text-center";
    var title = document.createElement('h6');
    title.classList = "mb-0";
    title.innerText = "Swap Champion";
    title.style.color = "white";
    var thisChamp = Armies[updateKey];
    thisChamp = Champions[thisChamp[updateSlot].Champion.Name];
    var toSwap = document.createElement('img');
    toSwap.classList = "champReplaceImage mb-2 mx-auto " + (thisChamp?.Rarity ?? "t0");
    toSwap.src = thisChamp?.Url ?? "assets/Images/empty_champ.png";
    titleRow.appendChild(title);
    titleRow.appendChild(toSwap);

    for (champ in Champions) {
        var imgHolder = document.createElement('div');
        imgHolder.classList = "col-auto"
        var img = document.createElement('img');
        img.src = Champions[champ]?.Url ?? "assets/Images/empty_champ.png";
        img.setAttribute('data-id', champ);
        img.classList = "champPickerImage " + (Champions[champ]?.Rarity ?? "t0");
        img.onclick = (e) => {
            var newValue = e.target.getAttribute('data-id');
            updateChampionSelection(updateKey, updateSlot, newValue);
            hideChampPicker(e);
        }
        img.onmouseenter = (e) => {
            showChampPreview(e);
        }
        img.onmouseleave = (e) => {
            hideChampPreview(e);
        }
        imgHolder.appendChild(img);
        champPickerContainer.appendChild(img);
    }
    var opt = document.createElement('img');
    opt.classList = "champPickerImage t0";
    opt.src = "assets/Images/empty_champ.png";
    opt.setAttribute('data-id', "Empty");
    opt.value = "Empty";
    opt.innerHTML = "Empty";
    opt.onclick = (e) => {
        var newValue = e.target.getAttribute('data-id');
        updateChampionSelection(updateKey, updateSlot, newValue);
        hideChampPicker(e);
    }
    champPickerContainer.prepend(opt);
    champPickerContainer.prepend(titleRow);

    champPickerContainer.style.display = "block";
}
function showChampPicker(e) {
    var champPickerContainer = document.getElementById('champPickerContainer');
    champPickerContainer.innerHTML = "";
    var closeBtn = document.createElement('button');
    closeBtn.innerHTML = "X"
    closeBtn.style.position = "absolute";
    closeBtn.style.right = "20px";
    closeBtn.style.top = "20px";
    closeBtn.onclick = () => { hideChampPicker(); };
    champPickerContainer.appendChild(closeBtn);
    var updateKey = e.target.getAttribute('data-updateKey');
    var updateSlot = e.target.getAttribute('data-updateSlot');

    var titleRow = document.createElement('div');
    titleRow.classList = "row text-center";
    var title = document.createElement('h6');
    title.classList = "mb-0";
    title.innerText = "Swap Champion";
    title.style.color = "white";
    var thisChamp = Armies[updateKey];
    thisChamp = Champions[thisChamp[updateSlot].Champion.Name];
    var toSwap = document.createElement('img');
    toSwap.classList = "champReplaceImage mb-2 mx-auto " + (thisChamp?.Rarity ?? "t0");
    toSwap.src = thisChamp?.Url ?? "assets/Images/empty_champ.png";
    titleRow.appendChild(title);
    titleRow.appendChild(toSwap);

    for (champ in Champions) {
        var imgHolder = document.createElement('div');
        imgHolder.classList = "col-auto"
        var img = document.createElement('img');
        img.src = Champions[champ]?.Url ?? "assets/Images/empty_champ.png";
        img.setAttribute('data-id', champ);
        img.classList = "champPickerImage " + (Champions[champ]?.Rarity ?? "t0");
        img.onclick = (e) => {
            var newValue = e.target.getAttribute('data-id');
            updateChampionSelection(updateKey, updateSlot, newValue);
            hideChampPicker(e);
        }
        img.onmouseenter = (e) => {
            showChampPreview(e);
        }
        img.onmouseleave = (e) => {
            hideChampPreview(e);
        }
        imgHolder.appendChild(img);
        champPickerContainer.appendChild(img);
    }
    var opt = document.createElement('img');
    opt.classList = "champPickerImage t0";
    opt.src = "assets/Images/empty_champ.png";
    opt.setAttribute('data-id', "Empty");
    opt.value = "Empty";
    opt.innerHTML = "Empty";
    opt.onclick = (e) => {
        var newValue = e.target.getAttribute('data-id');
        updateChampionSelection(updateKey, updateSlot, newValue);
        hideChampPicker(e);
    }
    champPickerContainer.prepend(opt);
    champPickerContainer.prepend(titleRow);

    champPickerContainer.style.display = "block";
}
function hideChampPicker(e) {
    var champPickerContainer = document.getElementById('champPickerContainer');
    champPickerContainer.style.display = "none";
}

function printArmy(key, targetWebhook, optionalMessage, optionalTitle){
    var targ = $("#" + key + "ArmyHolder")[0];
    $('.armyCardButtonHolder > .armyCardButton').hide();
    $('.armyCardButtonHolder > .shareBtn').hide();
    html2canvas(targ, { 
        useCORS: true, //By passing this option in function Cross origin images will be rendered properly in the downloaded version of the PDF
        onrendered: function (canvas) {
         //your functions here
        }
        }).then((canvas) => {
            upload(canvas, targetWebhook, optionalMessage, optionalTitle);
    }).finally(()=>{
        $('.armyCardButtonHolder > .armyCardButton').show();
        $('.armyCardButtonHolder > .shareBtn').show();
    });
}

