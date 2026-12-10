function initializeArmyScreen() {
    loadState();
    loadArmies();
    // Forward-looking only (Matthew, 2026-12-01): armies templates are
    // the single armies model — the legacy per-noble army cards are no
    // longer rendered on this sheet. loadArmies still maintains the
    // Armies/ArmyComposition data the Apply action projects into.
    if (typeof initializeArmyTemplates === 'function') initializeArmyTemplates();
}
var Armies = {
    NobleName: {

    }
}
// Champions removed from data.js as duplicates of the game's spelling.
// Saved armies (templates and per-noble compositions) that still name
// them are moved to the real entry on load.
var CHAMPION_RENAMES = { 'Farrah Silverstar': 'Farah Silverstar', 'Thorvald Uronbol': 'Thorvald Ironbolt' };
function canonicalChampionName(name) {
    return (name && CHAMPION_RENAMES[name]) || name;
}
function loadArmies() {
    Armies = {};
    for (item in Nobles) {
        var thisArmyComposition = Nobles[item].ArmyComposition;
        if (thisArmyComposition == null || thisArmyComposition == undefined) {
            thisArmyComposition = new ArmyComposition();
            Nobles[item].ArmyComposition = thisArmyComposition;
        }
        ['Level25', 'Level40', 'Level60', 'Level80'].forEach(function (slot) {
            var c = thisArmyComposition[slot] && thisArmyComposition[slot].Champion;
            if (c && c.Name) c.Name = canonicalChampionName(c.Name);
        });
        thisArmyComposition["Level"] = Nobles[item].Level;
        Armies[item] = thisArmyComposition;
    }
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

//************DISCORD SHARE***********************/
var SavedDiscordWebHooks = {
    "Parrot6 Test Channel": "https://discordapp.com/api/webhooks/1179951124816613456/3gzgWz2OwJC7xKf6CNZ9j-_CFOgHADi2_VahMV-eOYsO6Z21zNl67ELK_OYxqHJNaquM"
};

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

function getEmptyCard() {
    var outer = document.createElement('div');
    outer.classList = "col-4 armyCardBattalionHolder mb-2";
    return { Holder: outer };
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
    // Readable labels; internal fields (portrait URL, slot ids, level)
    // stay out. Champions added from the game extraction carry the game's
    // own description as About; passives come from the game data
    // (screenshot-tests/gen-champion-passives.mjs).
    var thisChamp = Champions[champName];
    var labels = { Passive1: 'Passive 1', Passive2: 'Passive 2', Passive3: 'Passive 3', Active1: 'Ability', ActiveTrigger: 'Trigger' };
    var skip = { Url: 1, Name: 1, Slots: 1, Level: 1 };
    var lines = [];
    for (var key in thisChamp) {
        var v = thisChamp[key];
        if (skip[key] || /^Passive\dInfo$/.test(key) || v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
        var line = (labels[key] || key) + ': ' + v;
        // PassiveNInfo (game description + unlock rank) sits under its passive.
        if (thisChamp[key + 'Info']) line += '\n    ' + thisChamp[key + 'Info'];
        lines.push(line);
    }
    popupPreviewHolder.innerText = lines.join('\n');
}
function hideChampPreview(champName, e) {
    var popupPreview = document.getElementById('previewChampion');
    popupPreview.style.display = "none";
}
// ---------------------------------------------------------------------
// Champion picker role filter (v1.174), mirroring the game's Assign
// Champion filter combo: ALL / DPS / TANK / ENGINEER / MINER / TITAN.
// v1.206: data.js now carries the full real 107-champion roster from
// the game-data extraction, and every roster entry carries its real
// game Role (plus Race and unit Slots) — classification reads Role:
// dps -> DPS, tank -> TANK, engineer -> ENGINEER, miner -> MINER,
// titan -> TITAN. Any other role (garrison) matches no category and
// shows under ALL only. An entry with no Role falls back to the
// v1.174 Class rule below.
// (History: v1.174 classified from Class alone — Officer 51 / Miner 9
// / Engineer 8 of the old 68 — because no role data existed yet; DPS,
// TANK and TITAN matched nothing. The extraction supplied the roles.)
// ---------------------------------------------------------------------
var CHAMP_PICKER_ROLES = ['ALL', 'DPS', 'TANK', 'ENGINEER', 'MINER', 'TITAN'];
var CHAMP_ROLE_TO_FILTER = { dps: 'DPS', tank: 'TANK', engineer: 'ENGINEER', miner: 'MINER', titan: 'TITAN' };
// Champion tier sort (v1.213, Matthew's order): the pickers list champions
// by rarity tier DESCENDING — Mythical (tier 5) first, down through Epic,
// Rare, Uncommon to Common (tier 1) — then name A–Z within a tier. The
// rarity names are the game's tiers: Common 1, Uncommon 2, Rare 3,
// Epic 4, Mythical 5 (verified against the extraction's hero ids).
var CHAMP_RARITY_TIER = { Mythical: 5, Epic: 4, Rare: 3, Uncommon: 2, Common: 1 };
function champTierOf(champName) {
    var c = (typeof Champions !== 'undefined') ? Champions[champName] : null;
    return (c && CHAMP_RARITY_TIER[c.Rarity]) || 0;
}
function champPickerSortedNames() {
    if (typeof Champions === 'undefined') return [];
    return Object.keys(Champions).sort(function (a, b) {
        return (champTierOf(b) - champTierOf(a)) || a.localeCompare(b);
    });
}
function champPickerRoleOf(champName) {
    if (champName === 'Empty') return 'ALL'; // Empty is always shown
    var c = (typeof Champions !== 'undefined') ? Champions[champName] : null;
    if (!c) return 'NONE';
    if (c.Role) return CHAMP_ROLE_TO_FILTER[c.Role] || 'NONE';
    if (c.Class === 'Engineer') return 'ENGINEER';
    if (c.Class === 'Miner') return 'MINER';
    return 'NONE';
}
function applyChampPickerFilter() {
    var container = document.getElementById('champPickerContainer');
    var sel = document.getElementById('champPickerFilter');
    if (!container || !sel) return;
    var role = sel.value;
    var imgs = container.querySelectorAll('.champPickerImage');
    for (var i = 0; i < imgs.length; i++) {
        var r = imgs[i].getAttribute('data-role');
        imgs[i].style.display = (role === 'ALL' || r === 'ALL' || r === role) ? '' : 'none';
    }
}
function buildChampPickerFilter() {
    var row = document.createElement('div');
    row.classList = 'row text-center champPickerFilterRow';
    var sel = document.createElement('select');
    sel.id = 'champPickerFilter';
    sel.classList = 'champPickerFilter';
    for (var i = 0; i < CHAMP_PICKER_ROLES.length; i++) {
        var o = document.createElement('option');
        o.value = CHAMP_PICKER_ROLES[i];
        o.innerText = CHAMP_PICKER_ROLES[i];
        sel.appendChild(o);
    }
    sel.value = 'ALL';
    sel.onchange = applyChampPickerFilter;
    row.appendChild(sel);
    return row;
}
function hideChampPicker(e) {
    var champPickerContainer = document.getElementById('champPickerContainer');
    champPickerContainer.style.display = "none";
    champPickerContainer.classList.remove('armyUnitPickerMode');
}
