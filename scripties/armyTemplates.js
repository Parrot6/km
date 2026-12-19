// Your Armies — named armies templates (Phase 1).
//
// A template is a named set of up to ARMY_TEMPLATE_MAX_ARMIES armies. Each
// army holds a commander (a key into Nobles, or null), 7 troops stored as
// (unitClass, tier) pairs with counts and weapon/armor elements, plus
// champion and banner slots. Templates are the only armies model: an
// army points at its commander noble, and nobles keep no army data.
//
// Persistence: localStorage['ArmyTemplates'] + localStorage
// ['ActiveArmyTemplate'], synced via the cloud 'army' blob group (kmSync).

var ARMY_TEMPLATE_MAX_ARMIES = 15;
var ARMY_TEMPLATE_MAX_TEMPLATES = 10;
var ARMY_ELEMENTS = ['Physical', 'Fire', 'Ice', 'Lightning'];
var ARMY_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
var ARMY_TROOP_SLOTS = ['Level0Slot1', 'Level0Slot2', 'Level0Slot3', 'Level25', 'Level40', 'Level60', 'Level80'];
var ARMY_CHAMP_SLOTS = ['Level25', 'Level40', 'Level60', 'Level80'];

// Unit classes are glyph classes from the armies-list screenshot, NOT Units
// catalog names (the catalog fuses class+tier and stops at tier 4, and is
// out of sync with the game). Labels are descriptive until a glyph is
// identified from the game's own unit Info popups: rounded shield +
// ring = Cavalry, pointed shield + dot = Swordsmen, octagon + dot =
// Axemen, two thick bolts = Crossbowmen, three slim arrows = Archers,
// boulder = Catapults, trebuchet silhouette = Trebuchets, battering
// ram = Rockbreakers (see km-troops-*.md). Several glyphs are easy to
// confuse — the Info-popup tier tags are the authority.
var ARMY_UNIT_CLASSES = [
    { id: 'glyph-shield', label: 'Cavalry' },
    { id: 'glyph-heatershield', label: 'Swordsmen' },
    { id: 'glyph-coin', label: 'Axemen' },
    { id: 'glyph-triplearrows', label: 'Archers' },
    { id: 'glyph-arrows', label: 'Crossbowmen' },
    { id: 'glyph-boulder', label: 'Catapults' },
    { id: 'glyph-trebuchet', label: 'Trebuchets' },
    { id: 'glyph-ram', label: 'Rockbreakers' },
    // Titans are special troops (they belong under specific champions —
    // that mapping is deferred, so no restriction logic yet). Each type
    // is its own class with only tiers III/IV; they have no list glyph
    // of their own, so imported tiles land on their role glyph and are
    // corrected to the Titan class in the review screen.
    { id: 'titan-frostgiants', label: 'Frost Giants (Titan)' },
    { id: 'titan-nightstalkers', label: 'Nightstalkers (Titan)' },
    { id: 'titan-sparkgolems', label: 'Spark Golems (Titan)' },
    { id: 'titan-duneriders', label: 'Duneriders (Titan)' },
    { id: 'titan-forgeettins', label: 'Forge Ettins (Titan)' },
    { id: 'titan-gruknchuks', label: "Gruk N' Chuks (Titan)" }
];
// Tier sets per class: not every line runs I–VII. Crossbowmen start at
// II (no tier 1 exists); Catapults run II–VI (no tier 1, no tier 7).
// Classes not listed here allow all tiers 1–7.
var ARMY_CLASS_TIERS = {
    'glyph-arrows': [2, 3, 4, 5, 6, 7],
    'glyph-boulder': [2, 3, 4, 5, 6],
    'glyph-trebuchet': [3, 5, 7],
    // Rockbreakers exist only at II/IV/VI and Axemen only at II-VI: the
    // game data (units.json) has no other player-buildable tiers. An
    // imported tier outside the set is still kept selectable.
    'glyph-ram': [2, 4, 6],
    'glyph-coin': [2, 3, 4, 5, 6],
    // Titans exist only at III (base) and IV (Elite).
    'titan-frostgiants': [3, 4],
    'titan-nightstalkers': [3, 4],
    'titan-sparkgolems': [3, 4],
    'titan-duneriders': [3, 4],
    'titan-forgeettins': [3, 4],
    'titan-gruknchuks': [3, 4]
};
function armyClassTiers(classId) {
    return ARMY_CLASS_TIERS[classId] || [1, 2, 3, 4, 5, 6, 7];
}
// Game ground-truth tier names per class (from the game's Info popups;
// all eight lines plus the six Titans supplied). Used for troop labels
// and to read old per-noble armies into templates.
var ARMY_TROOP_TIER_NAMES = {
    'glyph-shield': ['Militia Cavalry', 'Trained Cavalry', 'Senior Cavalry', 'Veteran Cavalry', 'Campaign Cavalry', 'Royal Cavalry', 'Elite Cavalry'],
    'glyph-triplearrows': ['Militia Archers', 'Trained Archers', 'Senior Archers', 'Veteran Archers', 'Campaign Archers', 'Royal Archers', 'Elite Archers'],
    'glyph-arrows': [null, 'Trained Crossbowmen', 'Senior Crossbowmen', 'Veteran Crossbowmen', 'Campaign Crossbowmen', 'Royal Crossbowmen', 'Elite Crossbowmen'],
    'glyph-boulder': [null, 'Light Catapults', 'Medium Catapults', 'Heavy Catapults', 'Huge Catapults', 'Giant Catapults', null],
    'glyph-trebuchet': [null, null, 'Light Trebuchets', null, 'Heavy Trebuchets', null, 'Giant Trebuchets'],
    'glyph-ram': [null, 'Rockbreakers', null, 'Heavy Rockbreakers', null, 'Giant Rockbreakers', null],
    'glyph-heatershield': ['Militia Swordsmen', 'Trained Swordsmen', 'Senior Swordsmen', 'Veteran Swordsmen', 'Campaign Swordsmen', 'Royal Swordsmen', 'Elite Swordsmen'],
    'glyph-coin': [null, 'Trained Axemen', 'Senior Axemen', 'Veteran Axemen', 'Campaign Axemen', 'Royal Axemen', null],
    'titan-frostgiants': [null, null, 'Frost Giants', 'Elite Frost Giants', null, null, null],
    'titan-nightstalkers': [null, null, 'Nightstalkers', 'Elite Nightstalkers', null, null, null],
    'titan-sparkgolems': [null, null, 'Spark Golems', 'Elite Spark Golems', null, null, null],
    'titan-duneriders': [null, null, 'Duneriders', 'Elite Duneriders', null, null, null],
    'titan-forgeettins': [null, null, 'Forge Ettins', 'Elite Forge Ettins', null, null, null],
    'titan-gruknchuks': [null, null, "Gruk N' Chuks", "Elite Gruk N' Chuks", null, null, null]
};
// Display portraits: the unit's portrait artwork from inside the frame on
// its game Info popup, extracted per troop line as
// assets/UnitPortraits/<line>-<tier>.png. The green-tag glyph remains the
// importer's matching signal; the portrait is the display icon wherever a
// (class, tier) portrait has been supplied, with the class glyph art as
// the fallback for lines whose portraits have not arrived yet.
var ARMY_CLASS_PORTRAIT_LINES = {
    'glyph-shield': 'cavalry',
    'glyph-triplearrows': 'archers',
    'glyph-arrows': 'crossbowmen',
    'glyph-boulder': 'catapults',
    'glyph-trebuchet': 'trebuchets',
    'glyph-ram': 'rockbreakers',
    'glyph-heatershield': 'swordsmen',
    'glyph-coin': 'axemen',
    'titan-frostgiants': 'frostgiants',
    'titan-nightstalkers': 'nightstalkers',
    'titan-sparkgolems': 'sparkgolems',
    'titan-duneriders': 'duneriders',
    'titan-forgeettins': 'forgeettins',
    'titan-gruknchuks': 'gruknchuks'
};
function armyTroopPortraitUrl(troop) {
    if (!troop) return null;
    var line = ARMY_CLASS_PORTRAIT_LINES[troop.unitClass];
    if (!line || armyClassTiers(troop.unitClass).indexOf(troop.tier) < 0) return null;
    return 'assets/UnitPortraits/' + line + '-' + troop.tier + '.png?v=1';
}
function armyTroopGlyphUrl(troop) {
    if (!troop || !troop.unitClass) return null;
    if (String(troop.unitClass).indexOf('glyph-') === 0) return 'assets/ArmyTemplates/' + troop.unitClass + '.png';
    return null;
}
// What a troop row shows: portrait art where supplied, else the class
// glyph, else the empty-slot art.
function armyTroopIconUrl(troop) {
    return armyTroopPortraitUrl(troop) || armyTroopGlyphUrl(troop) || 'assets/Images/empty_battalion.png';
}
function buildArmyTroopIcon(troop) {
    var img = document.createElement('img');
    img.className = 'armyTroopIcon col-auto px-0';
    img.src = armyTroopIconUrl(troop);
    img.title = armyTroopLabel(troop);
    img.alt = armyTroopLabel(troop);
    return img;
}

var ArmyTemplates = {};
var ActiveArmyTemplate = null;

function armyClassLabel(classId) {
    if (classId == null || classId === '') return 'Unknown';
    for (var i = 0; i < ARMY_UNIT_CLASSES.length; i++) {
        if (ARMY_UNIT_CLASSES[i].id === classId) return ARMY_UNIT_CLASSES[i].label;
    }
    if (classId.indexOf('legacy:') === 0) return classId.slice('legacy:'.length);
    if (classId.indexOf('custom:') === 0) return classId.slice('custom:'.length);
    return classId;
}
function armyClassOptions(selected) {
    var ids = ARMY_UNIT_CLASSES.map(function (c) { return c.id; });
    // Include any non-catalog classes already present in stored templates
    // (review-named custom classes).
    for (var tname in ArmyTemplates) {
        (ArmyTemplates[tname].armies || []).forEach(function (a) {
            (a.troops || []).forEach(function (t) {
                if (t.unitClass && ids.indexOf(t.unitClass) < 0) ids.push(t.unitClass);
            });
        });
    }
    if (selected && ids.indexOf(selected) < 0) ids.push(selected);
    return ids.map(function (id) {
        return { id: id, label: armyClassLabel(id) };
    });
}
// Base game stats for a troop pick (unitStatsData.js), or null.
function armyTroopStats(troop) {
    if (!troop || troop.unitClass == null || typeof ARMY_UNIT_STATS === 'undefined') return null;
    var byTier = ARMY_UNIT_STATS[troop.unitClass];
    return (byTier && byTier[troop.tier]) || null;
}
function armyFmtStat(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (n >= 1e4) return Math.round(n / 1e3) + 'k';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(Math.round(n * 10) / 10);
}
// One-line summary used in tooltips: "Power 480 · HP 600 · DPS 8 · ...".
function armyTroopStatsText(troop) {
    var s = armyTroopStats(troop);
    if (!s) return '';
    var parts = ['Power ' + s.power.toLocaleString(), 'HP ' + s.hp.toLocaleString(), 'DPS ' + s.dps];
    parts.push(s.range ? 'Range ' + s.range : 'Melee');
    parts.push('Speed ' + s.speed, 'Weight ' + s.weight);
    return parts.join(' · ');
}
function armyTroopTitle(troop) {
    var st = armyTroopStatsText(troop);
    return armyTroopLabel(troop) + (st ? '\n' + st + ' (base, per unit)' : '');
}
function armyTroopLabel(troop) {
    if (!troop || troop.unitClass == null) return 'Empty';
    var names = ARMY_TROOP_TIER_NAMES[troop.unitClass];
    if (names && troop.tier >= 1 && troop.tier <= 7 && names[troop.tier - 1]) return names[troop.tier - 1];
    var lbl = armyClassLabel(troop.unitClass);
    return troop.tier ? lbl + ' · Tier ' + ARMY_ROMAN[troop.tier - 1] : lbl;
}
// Which troops a battalion slot takes, from the game data (slot.army.*
// filters checked against each unit line's codings and tags in the
// 2026-12-02 extraction). Plain slots (slot.army.hum.any) take human
// troops and machines only, so a titan needs a titan champion. A
// champion's slot (Champions[name].Slots) decides the troop under it.
var ARMY_HUMAN_CLASSES = ['glyph-shield', 'glyph-heatershield', 'glyph-coin', 'glyph-triplearrows', 'glyph-arrows', 'glyph-boulder', 'glyph-trebuchet', 'glyph-ram'];
var ARMY_SLOT_UNIT_CLASSES = {
    "slot.army.hum.arc": ["glyph-triplearrows"],
    "slot.army.hum.axe": ["glyph-coin"],
    "slot.army.hum.cat": ["glyph-boulder"],
    "slot.army.hum.cav": ["glyph-shield"],
    "slot.army.hum.dps": ["glyph-triplearrows", "glyph-arrows", "glyph-boulder"],
    "slot.army.hum.dps.mac.old": ["glyph-triplearrows", "glyph-arrows", "glyph-boulder", "glyph-trebuchet", "glyph-ram"],
    "slot.army.hum.dps.trp": ["glyph-shield", "glyph-heatershield", "glyph-coin", "glyph-triplearrows", "glyph-arrows", "glyph-boulder"],
    "slot.army.hum.mnr": ["glyph-shield", "glyph-heatershield", "glyph-coin", "glyph-triplearrows", "glyph-arrows", "glyph-ram"],
    "slot.army.hum.swd": ["glyph-heatershield"],
    "slot.army.hum.tank": ["glyph-shield", "glyph-heatershield", "glyph-coin"],
    "slot.army.hum.tank.mac.old": ["glyph-shield", "glyph-heatershield", "glyph-coin", "glyph-boulder", "glyph-trebuchet", "glyph-ram"],
    "slot.army.hum.tank.trp": ["glyph-shield", "glyph-heatershield", "glyph-coin", "glyph-triplearrows", "glyph-arrows"],
    "slot.army.hum.trb": ["glyph-trebuchet"],
    "slot.army.hum.trp": ["glyph-shield", "glyph-heatershield", "glyph-coin", "glyph-triplearrows", "glyph-arrows"],
    "slot.army.hum.xbw": ["glyph-arrows"],
    "slot.army.titan.elf1.rng.arrow": ["glyph-triplearrows", "titan-duneriders"],
    "slot.army.titan.elf1.tank.medium": ["glyph-heatershield", "titan-sparkgolems"],
    "slot.army.titan.orc1.rng.bolt": ["glyph-arrows", "titan-gruknchuks"],
    "slot.army.titan.orc1.tank.heavy": ["glyph-shield", "titan-forgeettins"],
    "slot.army.titan.tank": ["glyph-shield", "glyph-heatershield", "glyph-coin", "titan-sparkgolems", "titan-forgeettins", "titan-nightstalkers"],
    "slot.army.titan.und1.rng.bldr": ["glyph-boulder", "titan-frostgiants"],
    "slot.army.titan.und1.tank.light": ["glyph-coin", "titan-nightstalkers"]
};
// { classes: [...] | null (no limit known), champ: name | null }
function armyTroopAllowed(army, ti) {
    if (ti < 3) return { classes: ARMY_HUMAN_CLASSES, champ: null };
    var champ = army && army.champions ? army.champions[ARMY_CHAMP_SLOTS[ti - 3]] : null;
    var c = champ && typeof Champions !== 'undefined' ? Champions[champ] : null;
    if (!c) return { classes: ARMY_HUMAN_CLASSES, champ: null };
    var slots = Array.isArray(c.Slots) ? c.Slots : [];
    var out = [], known = false;
    slots.forEach(function (sl) {
        var list = ARMY_SLOT_UNIT_CLASSES[sl];
        if (!list) return;
        known = true;
        list.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });
    });
    return { classes: known ? out : null, champ: champ };
}
// Classes outside the game's list (legacy:/custom:) are never flagged.
function armyTroopClassAllowed(allowed, classId) {
    if (!classId || !allowed || !allowed.classes) return true;
    var gameClass = ARMY_UNIT_CLASSES.some(function (c) { return c.id === classId; });
    return !gameClass || allowed.classes.indexOf(classId) >= 0;
}
function armyAllowedLabel(allowed) {
    if (!allowed || !allowed.classes) return '';
    return allowed.classes.map(armyClassLabel).join(', ');
}

function emptyTemplateTroop() {
    return { unitClass: null, tier: null, count: 0, countApprox: false, weaponElement: 'Physical', armorElement: 'Physical' };
}
function emptyTemplateArmy(name) {
    var troops = [];
    for (var i = 0; i < 7; i++) troops.push(emptyTemplateTroop());
    return {
        name: name || 'New Army',
        commander: null,
        power: null,
        troops: troops,
        champions: { Level25: null, Level40: null, Level60: null, Level80: null },
        banners: { Level45: null, Level100: null },
        tags: []
    };
}

// The banner list comes from the game data (screenshot-tests/gen-banners.mjs).
// The old wiki list named the four Rare human Fist banners by terrain;
// the game calls them Noble / Hammer / Regal / Iron Fist Banner.
var BANNER_RENAMES = {
    'Mud Fist Banner': 'Noble Fist Banner',
    'Obsidian Fist Banner': 'Hammer Fist Banner',
    'Sand Fist Banner': 'Regal Fist Banner',
    'Ice Fist Banner': 'Iron Fist Banner'
};
function canonicalBannerName(name) {
    return BANNER_RENAMES[name] || name;
}

function loadArmyTemplates() {
    // D6: the retired SavedArmyConfigs store is dropped wherever it is
    // still lying around (local saves and pre-removal cloud blobs).
    try { localStorage.removeItem('SavedArmyConfigs'); } catch (e) { /* ignore */ }
    try {
        ArmyTemplates = localStorage['ArmyTemplates'] != undefined ? JSON.parse(localStorage['ArmyTemplates']) : {};
    } catch (e) { ArmyTemplates = {}; }
    // Move champions saved under a removed duplicate name to the real entry.
    if (typeof canonicalChampionName === 'function') {
        var renamed = false;
        for (var tn in ArmyTemplates) {
            (ArmyTemplates[tn].armies || []).forEach(function (a) {
                ARMY_CHAMP_SLOTS.forEach(function (s) {
                    if (a.champions && a.champions[s] && canonicalChampionName(a.champions[s]) !== a.champions[s]) {
                        a.champions[s] = canonicalChampionName(a.champions[s]);
                        renamed = true;
                    }
                });
            });
        }
        if (renamed) { try { localStorage['ArmyTemplates'] = JSON.stringify(ArmyTemplates); } catch (e) { /* ignore */ } }
    }
    // Banners saved under a retired list name move to the in-game name.
    var bannersRenamed = false;
    for (var btn in ArmyTemplates) {
        (ArmyTemplates[btn].armies || []).forEach(function (a) {
            if (!a.banners) return;
            ['Level45', 'Level100'].forEach(function (s) {
                var b = a.banners[s];
                if (b && b.Type && canonicalBannerName(b.Type) !== b.Type) {
                    b.Type = canonicalBannerName(b.Type);
                    if (typeof Banners !== 'undefined' && Banners[b.Type]) b.Tier = Banners[b.Type].Tier;
                    bannersRenamed = true;
                }
            });
        });
    }
    if (bannersRenamed) { try { localStorage['ArmyTemplates'] = JSON.stringify(ArmyTemplates); } catch (e) { /* ignore */ } }
    ActiveArmyTemplate = localStorage['ActiveArmyTemplate'] != undefined ? localStorage['ActiveArmyTemplate'] : null;
    if (ActiveArmyTemplate != null && ArmyTemplates[ActiveArmyTemplate] == undefined) ActiveArmyTemplate = null;
    if (ActiveArmyTemplate == null) {
        var names = Object.keys(ArmyTemplates);
        if (names.length) ActiveArmyTemplate = names[0];
    }
}
// Re-read the templates from storage (cloud sync just wrote them) and
// redraw the sheet when it is showing. Without the redraw the cards keep
// editing the template objects from before the reload, and the next
// save writes the reloaded copy, dropping that edit (a commander pick
// that "doesn't switch").
function refreshArmyTemplatesFromStorage() {
    // A pull that brings back what is already loaded (often the echo of
    // our own push) changes nothing: skip the redraw, which would swap
    // the cards out from under an open commander list.
    var storedActive = localStorage['ActiveArmyTemplate'];
    if (localStorage['ArmyTemplates'] === JSON.stringify(ArmyTemplates)
        && (storedActive == null || storedActive === ActiveArmyTemplate)) return;
    loadArmyTemplates();
    var sheet = document.getElementById('armySheet');
    if (sheet && sheet.offsetParent !== null) {
        renderArmyTemplateBar();
        renderArmyTemplateCards();
    }
}
function saveArmyTemplates() {
    localStorage['ArmyTemplates'] = JSON.stringify(ArmyTemplates);
    if (ActiveArmyTemplate != null) localStorage['ActiveArmyTemplate'] = ActiveArmyTemplate;
    else localStorage.removeItem('ActiveArmyTemplate');
    if (window.kmSync && typeof kmSync.notifyDirty === 'function') kmSync.notifyDirty();
}

function createArmyTemplate(name, source) {
    name = (name || '').trim();
    if (!name) return null;
    if (ArmyTemplates[name] != undefined) { alert('A template named "' + name + '" already exists.'); return null; }
    if (Object.keys(ArmyTemplates).length >= ARMY_TEMPLATE_MAX_TEMPLATES) {
        alert('You can keep at most ' + ARMY_TEMPLATE_MAX_TEMPLATES + ' armies templates.');
        return null;
    }
    ArmyTemplates[name] = {
        name: name,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        source: source || 'manual',
        armies: [emptyTemplateArmy('New Army')]
    };
    ActiveArmyTemplate = name;
    saveArmyTemplates();
    return ArmyTemplates[name];
}
function renameArmyTemplate(oldName, newName) {
    newName = (newName || '').trim();
    if (!newName || ArmyTemplates[oldName] == undefined) return false;
    if (newName !== oldName && ArmyTemplates[newName] != undefined) { alert('A template named "' + newName + '" already exists.'); return false; }
    if (newName !== oldName) {
        ArmyTemplates[newName] = ArmyTemplates[oldName];
        ArmyTemplates[newName].name = newName;
        delete ArmyTemplates[oldName];
        if (ActiveArmyTemplate === oldName) ActiveArmyTemplate = newName;
    }
    ArmyTemplates[newName].updatedAt = Date.now();
    saveArmyTemplates();
    return true;
}
function deleteArmyTemplate(name) {
    if (ArmyTemplates[name] == undefined) return false;
    delete ArmyTemplates[name];
    if (ActiveArmyTemplate === name) {
        var names = Object.keys(ArmyTemplates);
        ActiveArmyTemplate = names.length ? names[0] : null;
    }
    saveArmyTemplates();
    return true;
}
function activeArmyTemplate() {
    if (ActiveArmyTemplate == null) return null;
    return ArmyTemplates[ActiveArmyTemplate] || null;
}

// ---------------------------------------------------------------------
// Champion uniqueness (template-level invariant): within one template a
// champion may occupy at most one slot across all armies.
// ---------------------------------------------------------------------
function findChampionInTemplate(template, champName, exceptArmyIdx, exceptSlot) {
    if (!template || !champName || champName === 'Empty') return null;
    for (var i = 0; i < template.armies.length; i++) {
        var champs = template.armies[i].champions || {};
        for (var s = 0; s < ARMY_CHAMP_SLOTS.length; s++) {
            var slot = ARMY_CHAMP_SLOTS[s];
            if (i === exceptArmyIdx && slot === exceptSlot) continue;
            if (champs[slot] === champName) return { armyIndex: i, armyName: template.armies[i].name, slot: slot };
        }
    }
    return null;
}
// Attempts to set a champion slot. Returns 'ok', 'moved' (after the user
// confirms moving), or 'cancelled' when the pick was refused.
function setTemplateChampion(templateName, armyIdx, slot, champName) {
    var template = ArmyTemplates[templateName];
    if (!template || !template.armies[armyIdx]) return 'cancelled';
    if (champName === 'Empty') champName = null;
    var clash = findChampionInTemplate(template, champName, armyIdx, slot);
    if (clash) {
        var move = confirm(champName + " is already in " + clash.armyName + ".\n\nMove " + champName + " here instead?");
        if (!move) return 'cancelled';
        template.armies[clash.armyIndex].champions[clash.slot] = null;
        template.armies[armyIdx].champions[slot] = champName;
        template.updatedAt = Date.now();
        saveArmyTemplates();
        return 'moved';
    }
    template.armies[armyIdx].champions[slot] = champName;
    template.updatedAt = Date.now();
    saveArmyTemplates();
    return 'ok';
}

// ---------------------------------------------------------------------
// Nobles keep no army data (Parrot6, 2026-12-10): a template army
// references its commander noble, never the other way round. Nobles
// saved by older builds may still carry a per-noble ArmyComposition.
// loadState hands each one to stashLegacyNobleArmy and saves the roster
// without it; the stash is local only (not synced). The next time the
// army screen opens, migrateLegacyNobleArmies turns every stashed army
// whose noble commands no template army yet into a template army, so
// nothing set up only on a noble is lost.
// ---------------------------------------------------------------------
var LEGACY_NOBLE_ARMIES_KEY = 'LegacyNobleArmies';
function stashLegacyNobleArmy(nobleJson) {
    var comp = nobleJson && nobleJson.ArmyComposition;
    if (!comp || typeof comp !== 'object' || !legacyArmyHasData(comp)) return;
    var stash = {};
    try { stash = JSON.parse(localStorage[LEGACY_NOBLE_ARMIES_KEY] || '{}') || {}; } catch (e) { stash = {}; }
    var id = nobleJson.UUID || nobleJson.Name;
    stash[id] = { uuid: nobleJson.UUID || null, name: nobleJson.Name, army: comp };
    try { localStorage[LEGACY_NOBLE_ARMIES_KEY] = JSON.stringify(stash); } catch (e) { /* ignore */ }
}
function legacyArmyDefaults() {
    return (typeof ArmyComposition === 'function') ? JSON.parse(JSON.stringify(new ArmyComposition())) : {};
}
function legacySlotValue(comp, defaults, slot, part) {
    var v = comp[slot] && comp[slot][part];
    if (!v || typeof v !== 'object') return null;
    var d = defaults[slot] && defaults[slot][part];
    if (part === 'Unit') {
        if (!v.Type || v.Type === '-' || v.Type === 'Empty') return null;
        if (d && v.Type === d.Type && Number(v.Quantity) === Number(d.Quantity)) return null;
    } else if (part === 'Champion') {
        if (!v.Name || v.Name === '-') return null;
        if (d && v.Name === d.Name) return null;
    } else if (part === 'Banner') {
        if (!v.Type || v.Type === '-') return null;
        if (d && v.Type === d.Type && v.Tier === d.Tier) return null;
    }
    return v;
}
function legacyArmyHasData(comp) {
    var d = legacyArmyDefaults();
    return ARMY_TROOP_SLOTS.some(function (s) { return legacySlotValue(comp, d, s, 'Unit'); })
        || ARMY_CHAMP_SLOTS.some(function (s) { return legacySlotValue(comp, d, s, 'Champion'); })
        || ['Level45', 'Level100'].some(function (s) { return legacySlotValue(comp, d, s, 'Banner'); });
}
function legacyUnitToTroop(unit) {
    var troop = emptyTemplateTroop();
    if (!unit) return troop;
    for (var cls in ARMY_TROOP_TIER_NAMES) {
        var i = ARMY_TROOP_TIER_NAMES[cls].indexOf(unit.Type);
        if (i >= 0) { troop.unitClass = cls; troop.tier = i + 1; break; }
    }
    if (!troop.unitClass) {
        // Old catalog names without a rank ("Swordsmen", "Catapults") were
        // the second tier; take the class's nearest real tier from there.
        for (var c = 0; c < ARMY_UNIT_CLASSES.length; c++) {
            if (ARMY_UNIT_CLASSES[c].label !== unit.Type) continue;
            troop.unitClass = ARMY_UNIT_CLASSES[c].id;
            troop.tier = armyClassTiers(troop.unitClass).filter(function (t) { return t >= 2; })[0] || null;
        }
    }
    if (!troop.unitClass) troop.unitClass = 'legacy:' + unit.Type;
    troop.count = Number(unit.Quantity) || 0;
    return troop;
}
function legacyCompToTemplateArmy(comp, nobleKey, nobleName) {
    var d = legacyArmyDefaults();
    var army = emptyTemplateArmy(nobleName || nobleKey || 'Army');
    army.commander = nobleKey || null;
    ARMY_TROOP_SLOTS.forEach(function (s, i) { army.troops[i] = legacyUnitToTroop(legacySlotValue(comp, d, s, 'Unit')); });
    var used = {};
    ARMY_CHAMP_SLOTS.forEach(function (s) {
        var c = legacySlotValue(comp, d, s, 'Champion');
        var name = c ? canonicalChampionName(c.Name) : null;
        if (name && !used[name]) { army.champions[s] = name; used[name] = true; }
    });
    ['Level45', 'Level100'].forEach(function (s) {
        var b = legacySlotValue(comp, d, s, 'Banner');
        if (b) army.banners[s] = { Type: b.Type, Tier: b.Tier };
    });
    return army;
}
// Returns the number of armies moved into templates.
function migrateLegacyNobleArmies() {
    var raw = localStorage[LEGACY_NOBLE_ARMIES_KEY];
    if (!raw) return 0;
    var stash;
    try { stash = JSON.parse(raw) || {}; } catch (e) { stash = {}; }
    var commanded = {};
    for (var tn in ArmyTemplates) {
        (ArmyTemplates[tn].armies || []).forEach(function (a) { if (a.commander) commanded[a.commander] = true; });
    }
    var nobleKeyFor = function (entry) {
        if (typeof Nobles === 'undefined') return entry.name;
        if (entry.uuid) {
            for (var k in Nobles) { if (Nobles[k] && Nobles[k].UUID === entry.uuid) return k; }
        }
        return Nobles[entry.name] ? entry.name : null;
    };
    var moved = 0, base = 'From nobles', targets = [];
    function templateFor(army) {
        var champs = ARMY_CHAMP_SLOTS.map(function (s) { return army.champions[s]; }).filter(Boolean);
        for (var i = 0; i < targets.length; i++) {
            var t = targets[i];
            if (t.armies.length >= ARMY_TEMPLATE_MAX_ARMIES) continue;
            if (champs.some(function (c) { return findChampionInTemplate(t, c, -1, null); })) continue;
            return t;
        }
        var name = base, n = 2;
        while (ArmyTemplates[name]) name = base + ' ' + (n++);
        var t = { name: name, createdAt: Date.now(), updatedAt: Date.now(), source: 'nobles', armies: [] };
        ArmyTemplates[name] = t;
        targets.push(t);
        return t;
    }
    Object.keys(stash).forEach(function (id) {
        var entry = stash[id];
        if (!entry || !entry.army || !legacyArmyHasData(entry.army)) return;
        var key = nobleKeyFor(entry);
        if (key && commanded[key]) return;
        var army = legacyCompToTemplateArmy(entry.army, key, entry.name);
        var t = templateFor(army);
        t.armies.push(army);
        t.updatedAt = Date.now();
        if (key) commanded[key] = true;
        moved++;
    });
    if (moved) {
        if (!ActiveArmyTemplate) ActiveArmyTemplate = targets[0].name;
        saveArmyTemplates();
    }
    localStorage.removeItem(LEGACY_NOBLE_ARMIES_KEY);
    return moved;
}

// ---------------------------------------------------------------------
// Sheet UI: template bar + template army cards.
// (Forward-looking only per Matthew 2026-12-01: templates are the single
// armies model — the D5 migration of legacy per-noble ArmyCompositions
// and the legacy per-noble card list are gone.)
// ---------------------------------------------------------------------
function initializeArmyTemplates() {
    loadArmyTemplates();
    migrateLegacyNobleArmies();
    renderArmyTemplateBar();
    renderArmyTemplateCards();
}

// Top bar, one tidy row: template switcher with its own small rename /
// delete icons (they act on the selected template), then the two
// actions you actually use per session — add an army, import a
// screenshot. "New template" lives at the bottom of the switcher so it
// does not need a button of its own.
var ARMY_NEW_TEMPLATE_OPTION = '__new__';
function promptNewArmyTemplate() {
    var name = prompt('Name the new armies template:');
    if (name == null) return;
    if (createArmyTemplate(name, 'manual')) { renderArmyTemplateBar(); renderArmyTemplateCards(); }
}
function renderArmyTemplateBar() {
    var bar = document.getElementById('armyTemplateBar');
    if (!bar) return;
    bar.innerHTML = '';
    if (ArmyView.mode === 'alliance') { renderAllianceArmyBar(bar); return; }
    var hasActive = !!ActiveArmyTemplate;

    function barButton(parent, html, title, fn, disabled, extraClass) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'armyBarBtn' + (extraClass ? ' ' + extraClass : '');
        b.innerHTML = html;
        b.title = title;
        b.setAttribute('aria-label', title);
        b.disabled = !!disabled;
        b.onclick = fn;
        parent.appendChild(b);
        return b;
    }

    var tgroup = document.createElement('div');
    tgroup.className = 'armyBarGroup armyBarTemplate';
    var select = document.createElement('select');
    select.id = 'armyTemplateSelect';
    select.title = 'Armies template';
    select.setAttribute('aria-label', 'Armies template');
    var names = Object.keys(ArmyTemplates);
    if (!names.length) {
        var none = document.createElement('option');
        none.value = '';
        none.innerText = '(no templates yet)';
        select.appendChild(none);
    }
    names.forEach(function (name) {
        var opt = document.createElement('option');
        opt.value = name;
        opt.innerText = name;
        select.appendChild(opt);
    });
    var newOpt = document.createElement('option');
    newOpt.value = ARMY_NEW_TEMPLATE_OPTION;
    newOpt.innerText = '+ New template…';
    select.appendChild(newOpt);
    select.value = ActiveArmyTemplate || '';
    select.onchange = function (e) {
        var v = e.target.value;
        if (v === ARMY_NEW_TEMPLATE_OPTION) {
            select.value = ActiveArmyTemplate || '';
            promptNewArmyTemplate();
            return;
        }
        ActiveArmyTemplate = v || null;
        saveArmyTemplates();
        renderArmyTemplateCards();
    };
    tgroup.appendChild(select);
    barButton(tgroup, '<i class="bi bi-pencil"></i>', 'Rename template', function () {
        if (!ActiveArmyTemplate) return;
        var name = prompt('Rename template:', ActiveArmyTemplate);
        if (name == null) return;
        if (renameArmyTemplate(ActiveArmyTemplate, name)) { renderArmyTemplateBar(); renderArmyTemplateCards(); }
    }, !hasActive, 'armyBarIcon');
    barButton(tgroup, '<i class="bi bi-trash"></i>', 'Delete template', function () {
        if (!ActiveArmyTemplate) return;
        if (!confirm('Delete the template "' + ActiveArmyTemplate + '"? This cannot be undone.')) return;
        deleteArmyTemplate(ActiveArmyTemplate);
        renderArmyTemplateBar();
        renderArmyTemplateCards();
    }, !hasActive, 'armyBarIcon armyBarDanger');
    bar.appendChild(tgroup);

    var agroup = document.createElement('div');
    agroup.className = 'armyBarGroup armyBarActions';
    barButton(agroup, '<i class="bi bi-plus-lg"></i> Army', 'Add an army to this template', function () {
        var t = activeArmyTemplate();
        if (!t) { alert('Create a template first.'); return; }
        if (t.armies.length >= ARMY_TEMPLATE_MAX_ARMIES) { alert('A template holds at most ' + ARMY_TEMPLATE_MAX_ARMIES + ' armies.'); return; }
        t.armies.push(emptyTemplateArmy('Army ' + (t.armies.length + 1)));
        t.updatedAt = Date.now();
        saveArmyTemplates();
        renderArmyTemplateCards();
    }, !hasActive);
    // Share the whole template (every army card) to Discord: alliance
    // channels or your own webhooks (scripties/discordShare.js).
    if (typeof showShareArmyTemplateDiscord === 'function') {
        barButton(agroup, '<i class="bi bi-send"></i>', 'Share this whole template to Discord', function () {
            showShareArmyTemplateDiscord();
        }, !hasActive || !(activeArmyTemplate() || { armies: [] }).armies.length, 'armyBarIcon');
    }
    // The screenshot-example button next to it opens the same import, so
    // the separate "Import" button is gone (Parrot6, 2026-12-12).
    if (typeof imageExampleButton === 'function') agroup.appendChild(imageExampleButton('army'));
    barButton(agroup, '<img class="armyBarIcon" src="assets/Icons/alliancePortal.png?v=4" alt=""> Alliance', "View your alliance members' armies", function () {
        enterAllianceArmyView();
    });
    bar.appendChild(agroup);
}

function elementSelectOptions(selected, allowNull) {
    var opts = [];
    if (allowNull) opts.push({ v: '', label: '—' });
    ARMY_ELEMENTS.forEach(function (el) { opts.push({ v: el, label: el }); });
    return opts;
}
function fillSelect(select, options, value) {
    select.innerHTML = '';
    options.forEach(function (o) {
        var opt = document.createElement('option');
        opt.value = o.v;
        opt.innerText = o.label;
        select.appendChild(opt);
    });
    select.value = value == null ? '' : value;
}

function renderArmyTemplateCards() {
    var holder = document.getElementById('armyTemplateHolder');
    if (!holder) return;
    holder.innerHTML = '';
    if (ArmyView.mode === 'alliance') { renderAllianceArmyCards(holder); return; }
    var template = activeArmyTemplate();
    if (!template) {
        var empty = document.createElement('div');
        empty.className = 'col-12 text-center my-2';
        empty.style.color = 'white';
        empty.innerText = 'No armies template yet. Pick "+ New template…" in the template list, or Import a screenshot of the game\'s armies list.';
        holder.appendChild(empty);
        return;
    }
    template.armies.forEach(function (army, armyIdx) {
        holder.appendChild(buildTemplateArmyCard(template, army, armyIdx));
    });
}

// Template armies render in the EXISTING army-card layout (Matthew,
// 2026-12-01): the same slot arrangement as the per-noble card — three
// troop slots across the top, champion cells (each with its troop slot
// underneath) around the banner cell — with portrait + count + class
// combo per troop slot, plus three small equipment slots under each
// combo (weapon element, armor element, and a third left empty for the
// Phase 2 detail import).
// Every edit on a card goes to the army as loaded NOW (Parrot6,
// 2026-12-13: "not sure it's saving my equipment and targets"). A sync
// pull reloads the templates into new objects; a card, picker or dialog
// opened before it still holds the old ones, and an edit written there
// was dropped by the next save (which writes the reloaded copy). The
// commander list already did this; now every write does. Returns
// { template, army, stale } (stale: the card was out of date and has
// been redrawn), or null when the army is gone.
function armyLiveTarget(template, army) {
    if (!template || !army || armyViewReadOnly()) return null;
    for (var k in ArmyTemplates) if (ArmyTemplates[k] === template) return { template: template, army: army, stale: false };
    var idx = (template.armies || []).indexOf(army);
    var live = template.name != null ? ArmyTemplates[template.name] : null;
    var la = live && idx >= 0 ? (live.armies || [])[idx] : null;
    return la ? { template: live, army: la, stale: true } : null;
}
function armyEdit(template, army, fn) {
    var t = armyLiveTarget(template, army);
    if (!t) { renderArmyTemplateCards(); return null; }
    fn(t.army, t.template);
    t.template.updatedAt = Date.now();
    saveArmyTemplates();
    if (t.stale) renderArmyTemplateCards();
    return t;
}
// The army a button should read now (stats, estimate).
function armyLiveArmy(template, army) {
    var t = armyLiveTarget(template, army);
    return t ? t.army : army;
}

var ARMY_NOBLE_MAX_LEVEL = 120;
function templateArmyLevel(army) {
    if (army.commander && typeof Nobles !== 'undefined' && Nobles[army.commander]) {
        var lvl = parseInt(Nobles[army.commander].Level, 10);
        if (lvl >= 1) return lvl;
    }
    // No commander to take a level from: templates are planning tools,
    // so every slot shows.
    return 120;
}
function templateTroopAt(army, i) {
    if (!army.troops) army.troops = [];
    while (army.troops.length < 7) army.troops.push(emptyTemplateTroop());
    return army.troops[i];
}

function buildTemplateArmyCard(template, army, armyIdx) {
    var tname = template.name;
    var level = templateArmyLevel(army);
    var wrap = document.createElement('div');
    wrap.className = 'col-12 col-xl-6 mx-auto px-2';
    var card = document.createElement('div');
    card.className = 'armyCard armyGameLook mx-1';
    card.setAttribute('data-template-army', armyIdx);

    // Title row: army name + commander level + power + remove
    var titleRow = document.createElement('div');
    titleRow.className = 'row pb-2 armyCardTitle';
    var readOnly = armyViewReadOnly();
    var nameInput = document.createElement('input');
    nameInput.className = 'col mx-2 armyTemplateArmyName';
    nameInput.value = army.name || '';
    nameInput.readOnly = readOnly;
    nameInput.onchange = function (e) {
        var v = e.target.value;
        armyEdit(template, army, function (a) { a.name = v; });
    };
    // Stats button (top left, Parrot6 2026-12-12): the commander's
    // noble bonuses combined, then this army's champion and banner buffs.
    // It reads the army and noble as they are when tapped, not as drawn.
    var cmdNoble = army.commander && !readOnly && typeof Nobles !== 'undefined' ? Nobles[army.commander] : null;
    if (cmdNoble && typeof showNobleDetailsStats === 'function') {
        var statsBtn = document.createElement('button');
        statsBtn.type = 'button';
        statsBtn.className = 'col-auto my-auto ms-2 armyCardStatsBtn';
        statsBtn.title = 'Stats: ' + army.commander + ' with this army\'s champion and banner buffs';
        statsBtn.setAttribute('aria-label', 'Stats');
        statsBtn.innerHTML = '<img src="assets/Icons/stats.png?v=2" alt="" width="16" height="16">';
        statsBtn.onclick = function () {
            var a = armyLiveArmy(template, army);
            showNobleDetailsStats((a.commander && Nobles[a.commander]) || cmdNoble, a);
        };
        titleRow.appendChild(statsBtn);
    }
    titleRow.appendChild(nameInput);
    if (army.power) {
        var power = document.createElement('span');
        power.className = 'col-auto my-auto pe-2';
        power.innerText = '⚔ ' + army.power;
        titleRow.appendChild(power);
    }
    var removeBtn = document.createElement('button');
    removeBtn.className = 'col-auto deleteBtn me-2';
    removeBtn.innerText = 'X';
    removeBtn.title = 'Remove this army from the template';
    removeBtn.onclick = function () {
        if (!confirm('Remove "' + army.name + '" from this template?')) return;
        var res = armyEdit(template, army, function (a, t) {
            var i = t.armies.indexOf(a);
            if (i >= 0) t.armies.splice(i, 1);
        });
        if (res && !res.stale) renderArmyTemplateCards();
    };
    // Share just this army to Discord (left of the X).
    if (!readOnly && typeof showShareArmyDiscord === 'function') {
        var shareBtn = document.createElement('button');
        shareBtn.type = 'button';
        shareBtn.className = 'col-auto my-auto me-1 kmShareIconBtn armyCardShareBtn kmShareHideOnCapture';
        shareBtn.title = 'Share this army to Discord';
        shareBtn.setAttribute('aria-label', 'Share this army to Discord');
        shareBtn.innerHTML = '<i class="bi bi-send"></i>';
        shareBtn.onclick = function () { showShareArmyDiscord(template, armyIdx); };
        titleRow.appendChild(shareBtn);
    }
    if (!readOnly) titleRow.appendChild(removeBtn);
    card.appendChild(titleRow);

    // Commander row
    var cmdRow = document.createElement('div');
    cmdRow.className = 'row px-2 pb-1';
    var cmdSelect = document.createElement('select');
    cmdSelect.className = 'col';
    var noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.innerText = '(none)';
    cmdSelect.appendChild(noneOpt);
    if (typeof Nobles !== 'undefined') {
        for (var nkey in Nobles) {
            var o = document.createElement('option');
            o.value = nkey;
            o.innerText = nkey;
            cmdSelect.appendChild(o);
        }
    }
    cmdSelect.value = army.commander || '';
    var templateName = null;
    for (var tk in ArmyTemplates) { if (ArmyTemplates[tk] === template) { templateName = tk; break; } }
    cmdSelect.onchange = function (e) {
        // A sync pull can reload the templates while the list is open
        // (phones keep the native picker up a while). This card then
        // holds the old objects, and the pick would be saved onto them
        // and lost. Write to the army that is loaded now instead.
        var liveTemplate = template, liveArmy = army;
        if (templateName && ArmyTemplates[templateName] && ArmyTemplates[templateName] !== template) {
            liveTemplate = ArmyTemplates[templateName];
            liveArmy = (liveTemplate.armies || [])[armyIdx] || null;
        }
        if (!liveArmy) { renderArmyTemplateCards(); return; }
        liveArmy.commander = e.target.value || null;
        liveTemplate.updatedAt = Date.now();
        saveArmyTemplates();
        renderArmyTemplateCards();
    };
    if (readOnly) {
        // Their commander is one of their nobles, not one of yours.
        var cmdName = document.createElement('span');
        cmdName.className = 'col my-auto armyReadOnlyCommander';
        cmdName.innerText = army.commander || '(none)';
        cmdRow.appendChild(cmdName);
    } else cmdRow.appendChild(cmdSelect);
    // The commander's level between the box and Details: "Lv120".
    if (army.commander && !readOnly) {
        var lvl = document.createElement('span');
        lvl.className = 'col-auto my-auto ms-2 px-0 armyCmdLevel';
        lvl.innerText = 'Lv' + level;
        lvl.title = army.commander + ' is level ' + level;
        cmdRow.appendChild(lvl);
    }
    // Details (Level Up / Gear / Rolls) sits right of the commander box.
    if (cmdNoble && typeof cmdNoble.levelUpNoble === 'function') {
        var upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'col-auto my-auto ms-2 armyLevelUpBtn armyDetailsBtn';
        upBtn.innerHTML = '<i class="bi bi-person-badge"></i> Details';
        upBtn.title = army.commander + ': level up, gear and rolls';
        upBtn.onclick = function () {
            cmdNoble.levelUpNoble(function () { renderArmyTemplateCards(); }, null, army);
        };
        cmdRow.appendChild(upBtn);
    }
    card.appendChild(cmdRow);

    function emptyCell() { return inCol4(getEmptyCard().Holder); }

    // Row 1: the three level-0 troop slots
    var row1 = document.createElement('div');
    row1.className = 'row px-2 armyCardRow';
    for (var i = 0; i < 3; i++) {
        row1.appendChild(inCol4(buildTemplateTroopSlot(template, army, templateTroopAt(army, i), i)));
    }
    card.appendChild(row1);

    // Row 2: champion + banners + champion. Slot keys keep their old names
    // (Level25/Level40) so saved armies still load; the game opens them at
    // noble level 1 and 20 (banners at 45, second banner at 100).
    var row2 = document.createElement('div');
    row2.className = 'row px-2 armyCardRow';
    row2.appendChild(level >= 1 ? inCol4(buildTemplateChampCell(template, armyIdx, army, 'Level25', 3)) : emptyCell());
    row2.appendChild(level >= 45 ? inCol4(buildTemplateBannerCell(template, army, level)) : emptyCell());
    row2.appendChild(level >= 20 ? inCol4(buildTemplateChampCell(template, armyIdx, army, 'Level40', 4)) : emptyCell());
    card.appendChild(row2);

    // Row 3: champion (Level60) + centre + champion (Level80)
    var row3 = document.createElement('div');
    row3.className = 'row px-2 mb-0 armyCardRow';
    row3.appendChild(level >= 60 ? inCol4(buildTemplateChampCell(template, armyIdx, army, 'Level60', 5)) : emptyCell());
    var center = document.createElement('div');
    center.className = 'row armyCardButtonHolder';
    var desc = document.createElement('div');
    desc.className = 'mt-1 armyDescription';
    // The power shows once, in the title row (not again over the targets).
    desc.appendChild(buildArmyTargetsEditor(template, army));
    // Estimate button (Parrot6, 2026-12-13): top left over the targets,
    // a DPS / health estimate vs one of them (scripties/armyEstimate.js).
    if (typeof showArmyTargetEstimate === 'function') {
        desc.classList.add('armyDescriptionWithEst');
        var estBtn = document.createElement('button');
        estBtn.type = 'button';
        estBtn.className = 'armyCardStatsBtn armyTargetEstBtn';
        estBtn.title = 'DPS / health estimate vs this army\'s targets';
        estBtn.setAttribute('aria-label', 'Target estimate');
        estBtn.innerHTML = '<img src="assets/Icons/stats.png?v=2" alt="" width="16" height="16">';
        estBtn.onclick = function () { showArmyTargetEstimate(armyLiveArmy(template, army)); };
        desc.appendChild(estBtn);
    }
    center.appendChild(desc);
    row3.appendChild(inCol4(center));
    row3.appendChild(level >= 80 ? inCol4(buildTemplateChampCell(template, armyIdx, army, 'Level80', 6)) : emptyCell());
    card.appendChild(row3);

    wrap.appendChild(card);
    return wrap;
}

// One troop slot, laid out like the retired per-noble card: portrait + count on the first
// line, the class combo under it, then the equipment slots row.
function buildTemplateTroopSlot(template, army, troop, ti) {
    var outer = document.createElement('div');
    outer.className = 'row armyCardBattalionHolder mb-2 px-1 px-sm-2';
    outer.setAttribute('data-troop-slot', ti);

    // Game look (Parrot6, 2026-12-12): a framed portrait with the count
    // pill on its top edge and the class/tier shield bottom-left, then
    // the three gear squares with their element cells underneath.
    outer.classList.add('armyTroopTile');
    var picHolder = document.createElement('div');
    picHolder.className = 'col-12 px-0 armyTroopFrame';
    var img = buildArmyTroopIcon(troop);
    img.className = 'unitTypePreview armyTroopIcon armyTroopPickable';
    img.setAttribute('role', 'button');
    img.tabIndex = 0;
    picHolder.appendChild(img);
    var badge = document.createElement('span');
    badge.className = 'armyTierBadge';
    var badgeGlyph = document.createElement('img');
    badgeGlyph.className = 'armyTierGlyph';
    badgeGlyph.alt = '';
    var badgeNum = document.createElement('span');
    badgeNum.className = 'armyTierNum';
    badge.appendChild(badgeGlyph);
    badge.appendChild(badgeNum);
    function refreshBadge() {
        var g = armyTroopGlyphUrl(troop);
        badgeGlyph.src = g || '';
        badgeGlyph.style.display = g ? '' : 'none';
        badgeNum.innerText = troop.tier ? ARMY_ROMAN[troop.tier - 1] : '';
        badge.style.display = troop.tier || g ? '' : 'none';
    }
    refreshBadge();
    picHolder.appendChild(badge);
    outer.appendChild(picHolder);

    function tierClass() { return troop.tier ? ' t' + Math.min(troop.tier, 4) : ' t0'; }
    function refreshIcon() {
        img.src = armyTroopIconUrl(troop);
        img.title = armyTroopTitle(troop);
        img.alt = armyTroopLabel(troop);
        refreshBadge();
    }

    var quant = document.createElement('input');
    quant.type = 'number';
    quant.min = '0';
    quant.className = 'col armyCardBattalionInput armyTroopCount px-0 text-center' + tierClass();
    quant.value = troop.count || 0;
    quant.title = troop.countApprox ? 'Approximate (from the list view)' : '';
    quant.oninput = function (e) {
        var n = parseInt(e.target.value, 10) || 0;
        var res = armyEdit(template, army, function (a) {
            var tr = templateTroopAt(a, ti);
            tr.count = n;
            tr.countApprox = false;
        });
        if (!res || res.stale) return;
        quant.title = '';
        if (approxMark) approxMark.style.display = 'none';
    };
    picHolder.appendChild(quant);
    var approxMark = null;
    if (troop.countApprox) {
        approxMark = document.createElement('span');
        approxMark.className = 'armyTroopApprox';
        approxMark.innerText = '≈';
        picHolder.appendChild(approxMark);
    }

    // Class combo: one option per (class, tier) the class actually has,
    // labelled with the game's tier name — the template equivalent of
    // the legacy card's unit-type combo.
    var sel = document.createElement('select');
    sel.className = 'col-12 mx-auto armyCardBattalion mx-auto justify-content-center' + tierClass();
    var emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.innerText = 'Empty';
    emptyOpt.className = 't0';
    sel.appendChild(emptyOpt);
    var allowed = armyTroopAllowed(army, ti);
    armyClassOptions(troop.unitClass).forEach(function (c) {
        if (!armyTroopClassAllowed(allowed, c.id) && c.id !== troop.unitClass) return;
        var tiers = armyClassTiers(c.id).slice();
        if (troop.unitClass === c.id && troop.tier && tiers.indexOf(troop.tier) < 0) tiers.push(troop.tier);
        if (!tiers.length) tiers = [null];
        tiers.forEach(function (t) {
            var opt = document.createElement('option');
            opt.value = c.id + '|' + (t || '');
            var names = ARMY_TROOP_TIER_NAMES[c.id];
            opt.innerText = (t && names && names[t - 1]) ? names[t - 1] : (t ? c.label + ' ' + ARMY_ROMAN[t - 1] : c.label);
            opt.className = 't' + (t ? Math.min(t, 4) : 0);
            sel.appendChild(opt);
        });
    });
    sel.value = troop.unitClass ? troop.unitClass + '|' + (troop.tier || '') : '';
    // One write path for both the combo and the portrait picker. A new
    // unit type drops gear it can't use and redraws the squares.
    var equipRow = null;
    function setTroopType(classId, tier) {
        var res = armyEdit(template, army, function (a) {
            var tr = templateTroopAt(a, ti);
            tr.unitClass = classId || null;
            tr.tier = (classId && tier) ? tier : null;
            armyPruneTroopGear(tr);
        });
        if (!res || res.stale) return;
        sel.value = troop.unitClass ? troop.unitClass + '|' + (troop.tier || '') : '';
        sel.className = 'col-12 mx-auto armyCardBattalion mx-auto justify-content-center' + tierClass();
        quant.className = 'col armyCardBattalionInput armyTroopCount px-0 text-center' + tierClass();
        refreshIcon();
        refreshAllowed();
        if (equipRow) equipRow.refreshGear();
    }
    sel.onchange = function (e) {
        var parts = (e.target.value || '').split('|');
        setTroopType(parts[0], parts[1] ? parseInt(parts[1], 10) : null);
    };
    outer.appendChild(sel);
    // A troop the slot can't take in game (wrong type for its champion,
    // or a titan without a titan champion) is kept but flagged.
    var warn = document.createElement('div');
    warn.className = 'col-12 armyTroopWarn';
    function refreshAllowed() {
        var bad = !armyTroopClassAllowed(allowed, troop.unitClass);
        outer.classList.toggle('armyTroopInvalid', bad);
        warn.style.display = bad ? '' : 'none';
        var titan = bad && String(troop.unitClass).indexOf('titan-') === 0 && !allowed.classes.some(function (x) { return x.indexOf('titan-') === 0; });
        warn.innerText = !bad ? '' : titan ? 'Titans need a titan champion in this slot'
            : (allowed.champ ? allowed.champ + ' takes ' : 'This slot takes ') + armyAllowedLabel(allowed);
        warn.title = warn.innerText;
    }
    outer.appendChild(warn);
    refreshAllowed();
    img.onclick = function () { openTemplateUnitPicker(troop, setTroopType, allowed); };
    img.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.onclick(); }
    };

    equipRow = buildTemplateEquipRow(template, army, troop, ti);
    outer.appendChild(equipRow);
    return outer;
}

// ---------------------------------------------------------------------
// Troop gear (Parrot6, 2026-12-12): each troop tile has three gear
// squares — weapon, armor, and a third slot that is a shield, ammo or
// plating depending on the unit. Tapping a square opens the gear picker
// (the Blacksmith Planner's item list, limited to gear the unit's game
// slot accepts). The pick is saved on the troop as
//   troop.gear = { weapon: { id, lv }, armor: { id, lv }, extra: { id, lv } }
// (item line id from craftData.js, level 1..max). The element cell
// under the weapon and armor squares still shows troop.weaponElement /
// armorElement (what the screenshot import reads); equipping gear sets
// them to the item's element, and with no gear in the slot tapping the
// cell cycles the element as before.
// ---------------------------------------------------------------------
var ARMY_GEAR_SLOTS = ['weapon', 'armor', 'extra'];
// Craft Planner unit names (CraftItems[].u) per army class.
var ARMY_GEAR_UNIT = {
    'glyph-heatershield': 'Swordsmen', 'glyph-coin': 'Axemen', 'glyph-triplearrows': 'Archers',
    'glyph-arrows': 'Crossbowmen', 'glyph-shield': 'Cavalry', 'glyph-boulder': 'Catapults',
    'glyph-ram': 'Rockbreakers', 'glyph-trebuchet': 'Trebuchets',
    'titan-frostgiants': 'Frost Giant', 'titan-nightstalkers': 'Nightstalker', 'titan-sparkgolems': 'Spark Golem',
    'titan-duneriders': 'Dunerider', 'titan-forgeettins': 'Forge Ettin', 'titan-gruknchuks': "Gruk N' Chuk"
};
// Each class's gear slots, from units.json equipSlots: the label of each
// square, the item kind its third slot takes, and the slot tier I units
// lack (Militia Swordsmen have no shield, Militia Cavalry and Archers no
// armor). Titans have a weapon and armor only.
var ARMY_GEAR_LAYOUT = {
    'glyph-heatershield': { weapon: 'Weapon', armor: 'Armor', extra: 'Shield', extraKind: 'shield', t1Missing: 'extra' },
    'glyph-coin': { weapon: 'Weapon', armor: 'Armor', extra: 'Shield', extraKind: 'shield' },
    'glyph-shield': { weapon: 'Weapon', armor: 'Armor', extra: 'Shield', extraKind: 'shield', t1Missing: 'armor' },
    'glyph-triplearrows': { weapon: 'Weapon', armor: 'Armor', extra: 'Ammo', extraKind: 'ammo', t1Missing: 'armor' },
    'glyph-arrows': { weapon: 'Weapon', armor: 'Armor', extra: 'Ammo', extraKind: 'ammo' },
    'glyph-boulder': { weapon: 'Counterweight', armor: 'Frame', extra: 'Ammo', extraKind: 'ammo' },
    'glyph-trebuchet': { weapon: 'Counterweight', armor: 'Frame', extra: 'Ammo', extraKind: 'ammo' },
    'glyph-ram': { weapon: 'Ram', armor: 'Frame', extra: 'Plating', extraKind: 'plating' }
};
var ARMY_GEAR_TITAN_LAYOUT = { weapon: 'Weapon', armor: 'Armor', extra: null };
var ARMY_GEAR_TIER_NAMES = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Epic', 5: 'Legendary', 6: 'Mythical' };
// Placeholder art for an empty square, by the kind it takes.
var ARMY_GEAR_PLACEHOLDER = {
    weapon: 'itemicon_weapon_t01_sword01', armor: 'itemicon_armor_t01_plate01', shield: 'itemicon_shield_t01_shield01',
    ammo: 'itemicon_ammo_t01_arrow01', plating: 'itemicon_armor_t01_plate01'
};

function armyGearLayout(troop) {
    if (!troop || !troop.unitClass) return null;
    if (ARMY_GEAR_LAYOUT[troop.unitClass]) return ARMY_GEAR_LAYOUT[troop.unitClass];
    if (String(troop.unitClass).indexOf('titan-') === 0) return ARMY_GEAR_TITAN_LAYOUT;
    return null;
}
// The label of a troop's gear slot, or null when the unit has no such
// slot (a titan's third square, a tier I unit's missing slot).
function armyGearSlotLabel(troop, slot) {
    var lay = armyGearLayout(troop);
    if (!lay || !lay[slot]) return null;
    if (troop.tier === 1 && lay.t1Missing === slot) return null;
    return lay[slot];
}
function armyGearSlotKind(troop, slot) {
    if (slot === 'extra') { var lay = armyGearLayout(troop); return lay ? lay.extraKind : null; }
    return slot;
}
// Which kind of slot an item goes in, from its line id.
function armyGearItemKind(id) {
    var parts = String(id).split('.');
    if (parts[1] === 'titan') return parts.indexOf('wpn') >= 0 ? 'weapon' : parts.indexOf('arm') >= 0 ? 'armor' : null;
    var head = parts[1] === 't01' ? parts[2] : parts[1];
    return { wpn: 'weapon', wgt: 'weapon', arm: 'armor', frm: 'armor', shd: 'shield', amo: 'ammo', plt: 'plating' }[head] || null;
}

// Gear data is the Blacksmith Planner's (craftData.js, ~700 KB), loaded
// the first time an army shows gear or a gear square is tapped.
var armyGearState = typeof CraftItems !== 'undefined' ? 'ready' : 'idle';
var armyGearById = null;
var armyGearWaiters = [];
function armyGearData(cb) {
    if (typeof CraftItems !== 'undefined' && typeof CraftIcons !== 'undefined') armyGearState = 'ready';
    if (armyGearState === 'ready') {
        if (!armyGearById) {
            armyGearById = {};
            CraftItems.forEach(function (it) { if (it.id.indexOf('beq.') === 0 || it.id.indexOf('aeq.') === 0) armyGearById[it.id] = it; });
        }
        if (cb) cb(true);
        return true;
    }
    if (cb) armyGearWaiters.push(cb);
    if (armyGearState === 'loading') return false;
    if (armyGearState === 'failed') { armyGearFlush(false); return false; }
    armyGearState = 'loading';
    function loadIcons() {
        if (typeof CraftIcons !== 'undefined') { done(); return; }
        var ic = document.createElement('script');
        ic.src = 'scripties/craftIcons.js?v=4';
        ic.onload = done;
        ic.onerror = done;
        document.head.appendChild(ic);
    }
    function done() {
        armyGearState = 'ready';
        if (typeof CraftIcons === 'undefined') window.CraftIcons = {};
        armyGearData(null);
        armyGearFlush(true);
    }
    if (typeof CraftItems !== 'undefined') { loadIcons(); return false; }
    var s = document.createElement('script');
    s.src = 'scripties/craftData.js?v=8';
    s.onload = loadIcons;
    s.onerror = function () { armyGearState = 'failed'; armyGearFlush(false); };
    document.head.appendChild(s);
    return false;
}
function armyGearFlush(ok) {
    var w = armyGearWaiters;
    armyGearWaiters = [];
    w.forEach(function (f) { try { f(ok); } catch (e) { console.error(e); } });
}
function armyGearItem(id) {
    return armyGearById && id ? armyGearById[id] || null : null;
}
function armyGearIconUrl(id) {
    var ic = typeof CraftIcons !== 'undefined' && CraftIcons[id];
    return ic ? 'assets/ItemIcons/' + ic + '.webp' : null;
}
// Does this item go in this troop's slot? (unit type and slot kind)
function armyGearFits(troop, slot, item) {
    if (!item || !armyGearSlotLabel(troop, slot)) return false;
    var unit = ARMY_GEAR_UNIT[troop.unitClass];
    return !!unit && (item.u || []).indexOf(unit) >= 0 && armyGearItemKind(item.id) === armyGearSlotKind(troop, slot);
}
function armyGearOptions(troop, slot) {
    if (!armyGearData(null)) return [];
    return CraftItems.filter(function (it) { return it.id.indexOf('beq.') === 0 && armyGearFits(troop, slot, it); });
}
// After a unit type change: drop gear the new unit can't use. Without
// the item data only the slot check runs; the render flags the rest.
function armyPruneTroopGear(troop) {
    if (!troop || !troop.gear) return false;
    var changed = false;
    ARMY_GEAR_SLOTS.forEach(function (slot) {
        var g = troop.gear[slot];
        if (!g) return;
        var drop = !armyGearSlotLabel(troop, slot)
            || armyGearItemKind(g.id) !== armyGearSlotKind(troop, slot)
            || (armyGearById && armyGearItem(g.id) && !armyGearFits(troop, slot, armyGearItem(g.id)));
        if (drop) { delete troop.gear[slot]; changed = true; }
    });
    if (!Object.keys(troop.gear).length) delete troop.gear;
    return changed;
}
function armyTroopHasGear(troop) {
    return !!(troop && troop.gear && ARMY_GEAR_SLOTS.some(function (s) { return troop.gear[s]; }));
}
function armyElemIconUrl(el, shield) {
    if (el !== 'Fire' && el !== 'Ice' && el !== 'Lightning') return null;
    return 'assets/ArmyTemplates/' + (shield ? 'elemiconshield-' : 'elemicon-') + el.toLowerCase() + '.png?v=1';
}

function buildTemplateEquipRow(template, army, troop, ti) {
    var wrap = document.createElement('div');
    wrap.className = 'col-12 px-0';
    var row = document.createElement('div');
    row.className = 'armyEquipRow';
    wrap.appendChild(row);
    // Writes go to the live army's troop (see armyEdit).
    var editTroop = function (fn) {
        return armyEdit(template, army, function (a) { fn(templateTroopAt(a, ti)); });
    };
    wrap.refreshGear = function () {
        row.innerHTML = '';
        ARMY_GEAR_SLOTS.forEach(function (slot) { row.appendChild(buildTemplateEquipSlot(editTroop, troop, slot, wrap.refreshGear)); });
    };
    wrap.refreshGear();
    // Saved gear needs the item data for its art: load it, then redraw.
    if (armyTroopHasGear(troop) && !armyGearData(null)) armyGearData(function (ok) { if (ok) wrap.refreshGear(); });
    return wrap;
}
// One gear column like the game: the gear square on top and the element
// cell under it.
function buildTemplateEquipSlot(editTroop, troop, slot, refresh) {
    var col = document.createElement('div');
    col.className = 'armyEquipSlot';
    col.setAttribute('data-gear-slot', slot);
    var label = armyGearSlotLabel(troop, slot);
    var kind = armyGearSlotKind(troop, slot);
    var g = troop.gear && troop.gear[slot];
    var item = g ? armyGearItem(g.id) : null;
    var readOnly = armyViewReadOnly();
    var sq = document.createElement('div');
    sq.className = 'armyGearSq';
    col.appendChild(sq);
    var cell = document.createElement('div');
    cell.className = 'armyGearElem';
    col.appendChild(cell);

    if (!label) {
        // No such slot for this unit (or no unit picked yet).
        col.classList.add('armyEquipEmpty');
        if (troop.unitClass) {
            col.classList.add('armyGearNone');
            sq.innerHTML = '<i class="bi bi-lock-fill armyGearLock"></i>';
            col.title = armyTroopLabel(troop) + ' have no ' + (slot === 'armor' ? 'armor' : slot === 'extra' ? 'third gear' : 'weapon') + ' slot';
        } else {
            sq.innerHTML = '<img class="armyGearPh" alt="" src="assets/ItemIcons/' + ARMY_GEAR_PLACEHOLDER[slot === 'extra' ? 'shield' : slot] + '.webp">';
            col.title = 'Pick a unit first';
        }
        return col;
    }

    var el = slot === 'weapon' ? troop.weaponElement : slot === 'armor' ? troop.armorElement : (item ? item.el : null);
    if (g) {
        var art = document.createElement('img');
        art.alt = '';
        var url = armyGearIconUrl(g.id);
        if (item) sq.classList.add('armyGearT' + Math.min(item.tier || 1, 6));
        if (url) { art.className = 'armyGearArt'; art.src = url; sq.appendChild(art); }
        else { art.className = 'armyGearPh'; art.src = 'assets/ItemIcons/' + ARMY_GEAR_PLACEHOLDER[kind] + '.webp'; sq.appendChild(art); }
        var lv = document.createElement('span');
        lv.className = 'armyGearLv';
        lv.innerText = g.lv || 1;
        sq.appendChild(lv);
        var bad = item && !armyGearFits(troop, slot, item);
        col.classList.toggle('armyGearBad', !!bad);
        col.title = label + ': ' + (item ? item.name : g.id) + ' (Lv ' + (g.lv || 1) + ')'
            + (bad ? ' — ' + armyTroopLabel(troop) + ' can\'t use this' : '') + (readOnly ? '' : ' — tap to change');
    } else {
        col.classList.add('armyEquipEmpty');
        sq.innerHTML = '<img class="armyGearPh" alt="" src="assets/ItemIcons/' + ARMY_GEAR_PLACEHOLDER[kind] + '.webp">';
        col.title = label + ': none' + (readOnly ? '' : ' — tap to pick');
        if (slot !== 'extra') col.classList.toggle('armyImportFlagged', el == null);
    }
    var ic = armyElemIconUrl(el, slot === 'armor');
    if (ic) {
        var im = document.createElement('img');
        im.className = 'armyEquipIcon';
        im.src = ic;
        im.alt = el;
        cell.appendChild(im);
    } else if (slot !== 'extra' && el !== 'Physical') {
        var q = document.createElement('span');
        q.className = 'armyEquipGlyph';
        q.innerText = '?';
        cell.appendChild(q);
    }
    if (readOnly) return col;
    sq.setAttribute('role', 'button');
    sq.tabIndex = 0;
    sq.setAttribute('aria-label', label + (item ? ': ' + item.name : ''));
    sq.onclick = function () {
        openTemplateGearPicker(troop, slot, function (pick) {
            var res = editTroop(function (tr) {
                if (!tr.gear) tr.gear = {};
                if (pick) {
                    tr.gear[slot] = { id: pick.id, lv: pick.lv };
                    var it = armyGearItem(pick.id);
                    if (it && it.el && slot === 'weapon') tr.weaponElement = it.el;
                    if (it && it.el && slot === 'armor') tr.armorElement = it.el;
                } else {
                    delete tr.gear[slot];
                    if (!Object.keys(tr.gear).length) delete tr.gear;
                }
            });
            if (res && !res.stale) refresh();
        });
    };
    sq.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sq.onclick(); }
    };
    // With no gear in the slot the element cell cycles the element in
    // Matthew's order (Physical > Fire > Ice > Lightning), as before.
    if (!g && slot !== 'extra') {
        var field = slot === 'weapon' ? 'weaponElement' : 'armorElement';
        cell.classList.add('armyGearElemTap');
        cell.title = (slot === 'weapon' ? 'Weapon' : 'Armor') + ' element: ' + (el || 'unrecognised') + ' — tap to change';
        cell.onclick = function () {
            var res = editTroop(function (tr) {
                var idx = ARMY_ELEMENTS.indexOf(tr[field]);
                tr[field] = ARMY_ELEMENTS[(idx + 1) % ARMY_ELEMENTS.length];
            });
            if (res && !res.stale) refresh();
        };
    }
    return col;
}

// Gear picker: the champion picker's fullscreen container, one row per
// rarity (best first) of the items this troop's slot takes, with an
// element filter. Tapping an item shows its stats with a level stepper
// and an Equip button. onPick({ id, lv }) or onPick(null) to unequip.
var armyGearPickerEl = '';
function openTemplateGearPicker(troop, slot, onPick) {
    if (armyViewReadOnly()) return;
    if (typeof hideChampPreview === 'function') hideChampPreview();
    var container = document.getElementById('champPickerContainer');
    if (!container) return;
    var label = armyGearSlotLabel(troop, slot);
    if (!label) return;
    armyGearPickerEl = '';
    container.innerHTML = '';
    container.classList.add('armyUnitPickerMode');
    var closeBtn = document.createElement('button');
    closeBtn.innerHTML = 'X';
    closeBtn.style.position = 'absolute';
    closeBtn.style.right = '20px';
    closeBtn.style.top = '20px';
    closeBtn.onclick = function () { hideChampPicker(); };
    container.appendChild(closeBtn);
    var title = document.createElement('h6');
    title.className = 'mb-2 text-center';
    title.style.color = 'white';
    title.innerText = 'Choose ' + label;
    container.appendChild(title);
    var note = document.createElement('div');
    note.className = 'armyUnitPickerNote';
    note.innerText = label + ' for ' + armyTroopLabel(troop) + '.';
    container.appendChild(note);
    var body = document.createElement('div');
    body.className = 'armyUnitPickerList armyGearPicker';
    container.appendChild(body);
    container.style.display = 'block';
    container.scrollTop = 0;

    if (!armyGearData(null)) {
        body.innerHTML = '<div class="armyUnitPickerNote">Loading gear&hellip;</div>';
        armyGearData(function (ok) {
            if (container.style.display === 'none' || !body.isConnected) return;
            if (!ok) { body.innerHTML = '<div class="armyUnitPickerNote">Could not load the gear list. Check your connection and try again.</div>'; return; }
            fill();
        });
    } else fill();

    function fill() {
        body.innerHTML = '';
        var items = armyGearOptions(troop, slot);
        var current = troop.gear && troop.gear[slot] ? troop.gear[slot] : null;
        var sel = null, selLv = 1;

        // Element filter, only when the list has more than one element.
        var els = [];
        items.forEach(function (it) { if (els.indexOf(it.el || 'Physical') < 0) els.push(it.el || 'Physical'); });
        els = ARMY_ELEMENTS.filter(function (e) { return els.indexOf(e) >= 0; });
        if (els.indexOf(armyGearPickerEl) < 0) armyGearPickerEl = '';
        var chips = document.createElement('div');
        chips.className = 'armyGearFilter';
        if (els.length > 1) {
            [''].concat(els).forEach(function (e) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'armyGearChip' + (armyGearPickerEl === e ? ' active' : '');
                var ic = armyElemIconUrl(e, false);
                b.innerHTML = (ic ? '<img src="' + ic + '" alt="">' : '') + (e || 'All');
                b.onclick = function () { armyGearPickerEl = e; fill(); };
                chips.appendChild(b);
            });
            body.appendChild(chips);
        }

        var list = document.createElement('div');
        body.appendChild(list);
        var detail = document.createElement('div');
        detail.className = 'armyGearDetail';
        detail.style.display = 'none';

        function tile(it) {
            var cell = document.createElement('div');
            cell.className = 'armyGearPickCell';
            var b = document.createElement('button');
            b.type = 'button';
            var isCur = it ? current && current.id === it.id : !current;
            b.className = 'armyGearPickTile ' + (it ? 'armyGearT' + Math.min(it.tier || 1, 6) : 'armyGearPickNone') + (isCur ? ' armyUnitPickerCurrent' : '');
            b.title = it ? it.name + ' (' + (it.el || 'Physical') + ', ' + (ARMY_GEAR_TIER_NAMES[it.tier] || 'Tier ' + it.tier) + ')' : 'No ' + label.toLowerCase();
            b.setAttribute('aria-label', b.title);
            if (it) {
                var url = armyGearIconUrl(it.id);
                b.innerHTML = url ? '<img src="' + url + '" alt="" loading="lazy">' : '<span class="armyGearPickName">' + it.name + '</span>';
                var ic = armyElemIconUrl(it.el, false);
                if (ic) b.innerHTML += '<img class="armyGearPickEl" src="' + ic + '" alt="">';
            } else b.innerHTML = '<i class="bi bi-x-lg"></i>';
            b.onclick = function () {
                if (!it) { hideChampPicker(); onPick(null); return; }
                list.querySelectorAll('.armyGearPickSel').forEach(function (x) { x.classList.remove('armyGearPickSel'); });
                b.classList.add('armyGearPickSel');
                sel = it;
                selLv = current && current.id === it.id ? Math.min(current.lv || 1, it.lv.length) : it.lv.length;
                showDetail();
                if (detail.scrollIntoView && !b.armyGearAuto) detail.scrollIntoView({ block: 'nearest' });
            };
            cell.appendChild(b);
            var cap = document.createElement('div');
            cap.className = 'armyGearPickCap';
            cap.innerText = it ? it.name : 'None';
            cell.appendChild(cap);
            return cell;
        }
        function row(text, tiles) {
            var r = document.createElement('div');
            r.className = 'armyUnitPickerRow';
            var l = document.createElement('div');
            l.className = 'armyUnitPickerLabel';
            l.innerText = text;
            r.appendChild(l);
            var holder = document.createElement('div');
            holder.className = 'armyUnitPickerTiles';
            tiles.forEach(function (x) { holder.appendChild(x); });
            r.appendChild(holder);
            list.appendChild(r);
        }
        row('Remove', [tile(null)]);
        var shown = items.filter(function (it) { return !armyGearPickerEl || (it.el || 'Physical') === armyGearPickerEl; });
        var tiers = [];
        shown.forEach(function (it) { if (tiers.indexOf(it.tier) < 0) tiers.push(it.tier); });
        tiers.sort(function (a, b) { return b - a; });
        tiers.forEach(function (t) {
            var inTier = shown.filter(function (it) { return it.tier === t; })
                .sort(function (a, b) { return a.name.localeCompare(b.name); });
            row((ARMY_GEAR_TIER_NAMES[t] || 'Tier ' + t) + ' (' + ARMY_ROMAN[t - 1] + ')', inTier.map(tile));
        });
        if (!items.length) {
            var none = document.createElement('div');
            none.className = 'armyUnitPickerNote';
            none.innerText = 'No ' + label.toLowerCase() + ' in the game data fits ' + armyTroopLabel(troop) + '.';
            list.appendChild(none);
        }
        body.appendChild(detail);

        function showDetail() {
            var it = sel;
            var max = it.lv.length;
            var lvRec = it.lv[selLv - 1] || {};
            var url = armyGearIconUrl(it.id);
            var stats = Object.keys(lvRec.m || {}).map(function (k) {
                var name = (typeof CraftStatNames !== 'undefined' && CraftStatNames[k]) || k;
                var val = typeof cpStatValue === 'function' ? cpStatValue(lvRec.m[k]) : String(lvRec.m[k]);
                var icon = typeof cpStatIcon === 'function' ? cpStatIcon(k) : '';
                return '<div class="armyGearStat">' + icon + '<span class="armyGearStatName">' + armyGearEsc(name) + '</span><span class="armyGearStatVal">' + val + '</span></div>';
            }).join('');
            var elIc = armyElemIconUrl(it.el, false);
            detail.innerHTML =
                '<div class="armyGearDetailHead">' +
                '<div class="armyGearPickTile armyGearT' + Math.min(it.tier || 1, 6) + '">' + (url ? '<img src="' + url + '" alt="">' : '') + '</div>' +
                '<div class="armyGearDetailName"><b>' + armyGearEsc(it.name) + '</b><div class="armyGearDetailSub">' +
                (elIc ? '<img src="' + elIc + '" alt=""> ' : '') + armyGearEsc(it.el || 'Physical') + ' · ' + armyGearEsc(ARMY_GEAR_TIER_NAMES[it.tier] || ('Tier ' + it.tier)) +
                (lvRec.p ? ' · Power ' + Number(lvRec.p).toLocaleString() : '') + '</div></div></div>' +
                '<div class="armyGearLvRow"><span>Level</span>' +
                '<button type="button" class="armyGearLvBtn" data-d="-1" aria-label="Level down"' + (selLv <= 1 ? ' disabled' : '') + '>&minus;</button>' +
                '<span class="armyGearLvNum">' + selLv + ' / ' + max + '</span>' +
                '<button type="button" class="armyGearLvBtn" data-d="1" aria-label="Level up"' + (selLv >= max ? ' disabled' : '') + '>+</button></div>' +
                '<div class="armyGearStats">' + (stats || '<div class="armyGearStat">No stats</div>') + '</div>' +
                '<button type="button" class="armyGearEquip">Equip</button>';
            detail.style.display = '';
            detail.querySelectorAll('.armyGearLvBtn').forEach(function (btn) {
                btn.onclick = function () {
                    selLv = Math.max(1, Math.min(max, selLv + parseInt(btn.getAttribute('data-d'), 10)));
                    showDetail();
                };
            });
            detail.querySelector('.armyGearEquip').onclick = function () {
                hideChampPicker();
                onPick({ id: it.id, lv: selLv });
            };
        }
        if (current && armyGearItem(current.id)) {
            var curBtn = list.querySelector('.armyUnitPickerCurrent');
            if (curBtn && curBtn.onclick) { curBtn.armyGearAuto = true; curBtn.onclick(); curBtn.armyGearAuto = false; }
        }
    }
}
function armyGearEsc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}


// Champion cell, laid out like the retired per-noble card: champion portrait + select,
// with the slot's troop underneath.
// Game portraits and the player's own level / rank for a champion, from
// the Champion Inventory (championCosts.js loads on first use).
var champCostsState = typeof ChampionCosts !== 'undefined' ? 'ready' : 'idle';
var champGameByName = null;
function armyChampGameInfo(name) {
    if (champCostsState === 'idle') {
        champCostsState = 'loading';
        var s = document.createElement('script');
        s.src = 'scripties/championCosts.js?v=7';
        s.onload = function () { champCostsState = 'ready'; champGameByName = null; renderArmyTemplateCards(); };
        s.onerror = function () { champCostsState = 'failed'; };
        document.head.appendChild(s);
    }
    if (!name || typeof ChampionCosts === 'undefined') return null;
    if (!champGameByName) {
        champGameByName = {};
        for (var id in ChampionCosts) {
            var c = ChampionCosts[id];
            if (c && c.name && !champGameByName[c.name]) champGameByName[c.name] = { id: id, img: c.img };
        }
    }
    var info = champGameByName[name] || champGameByName[typeof canonicalChampionName === 'function' ? canonicalChampionName(name) : name];
    if (!info) return null;
    var inv = null;
    try { inv = (JSON.parse(localStorage['ChampionInventory'] || '{}') || {})[info.id] || null; } catch (e) { inv = null; }
    return { img: info.img, level: inv && inv.level > 0 ? inv.level : null, rank: inv ? (inv.rank || 0) : null };
}
var ARMY_CHAMP_FRAME = { Common: 'Common', Uncommon: 'Uncommon', Rare: 'Rare', Epic: 'Epic', Legendary: 'Legendary', Mythical: 'Legendary', Mythic: 'Legendary' };

// Champion cell like the game: a hex portrait framed in the rarity's
// colour, the champion's level on a shield at its foot and five rank
// stars under it, then the slot's troop tile.
function buildTemplateChampCell(template, armyIdx, army, slot, troopIdx) {
    var outer = document.createElement('div');
    outer.className = 'row justify-content-center text-center px-0';
    var champName = army.champions ? army.champions[slot] : null;
    var champ = (typeof Champions !== 'undefined' && champName && Champions[champName]) ? Champions[champName] : null;
    var game = champName ? armyChampGameInfo(champName) : null;
    var panel = document.createElement('div');
    panel.className = 'col-12 armyChampPanel';
    var hex = document.createElement('div');
    hex.className = 'armyChampHex ' + (champ ? 'armyFrame' + (ARMY_CHAMP_FRAME[champ.Rarity] || 'Common') : 'armyFrameEmpty');
    var inner = document.createElement('div');
    inner.className = 'armyChampHexInner';
    var img = document.createElement('img');
    img.className = 'armyChampImage ' + (champ ? champ.Rarity : 't0');
    img.src = game && game.img ? game.img : champ ? champ.Url : 'assets/Images/empty_champ.png';
    img.alt = champName || 'Empty champion slot';
    img.setAttribute('data-id', champName || 'Empty');
    img.onclick = function () {
        openTemplateChampPicker(template.name, armyIdx, slot);
    };
    // Hover preview for a real mouse only. On a phone a tap fires an
    // emulated mouseenter but never the mouseleave (the tap opens the
    // picker over the card), so the preview stuck on top of the picker.
    if (typeof showChampPreview === 'function') {
        img.onpointerenter = function (e) { if (e.pointerType === 'mouse') showChampPreview(e); };
        img.onpointerleave = function (e) { if (e.pointerType === 'mouse') hideChampPreview(e); };
    }
    inner.appendChild(img);
    hex.appendChild(inner);
    if (game && game.level) {
        var lv = document.createElement('span');
        lv.className = 'armyChampLevel';
        lv.innerText = game.level;
        lv.title = 'Champion level (from Champion Inventory)';
        hex.appendChild(lv);
    }
    panel.appendChild(hex);
    if (champ) {
        var stars = document.createElement('div');
        stars.className = 'armyChampStars';
        var full = game && game.rank != null ? Math.min(5, Math.floor(game.rank / 5)) : 0;
        for (var si = 0; si < 5; si++) {
            var st = document.createElement('span');
            st.className = si < full ? 'armyStar armyStarOn' : 'armyStar';
            st.innerText = '★';
            stars.appendChild(st);
        }
        stars.title = game && game.rank != null ? 'Rank ' + game.rank + ' (from Champion Inventory)' : 'Add this champion in Champion Inventory to show its rank';
        panel.appendChild(stars);
        var nm = document.createElement('div');
        nm.className = 'armyChampName';
        nm.innerText = champName;
        panel.appendChild(nm);
    } else {
        var add = document.createElement('div');
        add.className = 'armyChampName armyChampNameEmpty';
        add.innerText = 'Champion';
        panel.appendChild(add);
    }
    outer.appendChild(panel);

    var sel = document.createElement('select');
    sel.className = 'col-10 champCardSelect text-center ' + ((typeof Champions !== 'undefined' && champName && Champions[champName]) ? Champions[champName].Rarity : 't0');
    var eo = document.createElement('option');
    eo.value = '';
    eo.innerText = 'Empty';
    sel.appendChild(eo);
    if (typeof Champions !== 'undefined') {
        for (var ckey in Champions) {
            var o = document.createElement('option');
            o.value = ckey;
            o.innerText = ckey;
            sel.appendChild(o);
        }
    }
    sel.value = champName || '';
    sel.onchange = function (e) {
        setTemplateChampion(template.name, armyIdx, slot, e.target.value || null);
        renderArmyTemplateCards();
    };
    panel.appendChild(sel);

    var troopSlot = buildTemplateTroopSlot(template, army, templateTroopAt(army, troopIdx), troopIdx);
    troopSlot.classList.add('mx-auto');
    outer.appendChild(troopSlot);
    return outer;
}

// ---------------------------------------------------------------------
// Targets: short tags saying what an army is for ("38 Ice Fort",
// "33 Fire Army", or any custom text). Stored on the army as tags[], so
// they sync with the template and show in the alliance views.
// ---------------------------------------------------------------------
var ARMY_TARGET_MAX = 6;
var ARMY_TARGET_MAX_LEN = 40;
// What an army can be aimed at, from the game data: city templates
// (ct.*) and army compositions (army.*) in the 2026-12-02 extraction,
// names from the en-US localization table. Each target lists the levels
// that exist as records in that data (forts step 13/18/23/28/33/38, most
// bosses 10/20/30/40 or 10..40 by 5), not a guessed range. Elements come
// from the records' tags: cinder = Fire, frost = Ice, lightning = Lightning.
var ARMY_TARGET_GROUPS = [
    { group: "Cinderbone", element: "Fire", targets: [
        ["Cinderbone Camp", [1, 2, 4, 6, 8, 11, 13, 16, 18, 21, 23, 26, 28, 31, 33, 36, 38]],
        ["Cinderbone Army", [1, 2, 4, 5, 7, 9, 12, 14, 17, 19, 22, 24, 27, 29, 32, 34, 35, 37, 39, 42, 44, 47, 49, 51]],
        ["Cinderbone Fort", [8, 13, 18, 23, 28, 33, 36, 38, 43]],
        ["Frenzied Cinderbone Fort", [13, 18, 23, 28, 33, 36, 38]],
        ["Cinderbone Lair", [8, 13, 15, 18, 23, 25, 28, 33, 35, 38]],
        ["Cinderbone Raiders", [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]]
    ] },
    { group: "Graveborn", element: "Ice", targets: [
        ["Graveborn Camp", [11, 13, 16, 18, 21, 23, 26, 28, 31, 33, 36, 38]],
        ["Graveborn Army", [12, 14, 17, 19, 22, 24, 27, 29, 32, 34, 35, 37, 39, 42, 44, 47, 49, 51]],
        ["Graveborn Fort", [13, 18, 23, 28, 33, 36, 38, 43]],
        ["Frenzied Graveborn Fort", [13, 18, 23, 28, 33, 36, 38, 43]],
        ["Graveborn Invaders", [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42]]
    ] },
    { group: "Ga'shari", element: "Lightning", targets: [
        ["Ga'shari Fortress", [13, 18, 23, 28, 33, 36, 38]],
        ["Frenzied Ga'shari Fortress", [13, 18, 23, 28, 33, 36, 38]]
    ] },
    { group: "Frostraiders", targets: [
        ["Expert Frostraiders", [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45]],
        ["Nightmarish Frostraiders", [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45]]
    ] },
    { group: "Red Tusks", targets: [
        ["Red Tusks Outpost", [8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30]],
        ["Red Tusks Fort", [8, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47]],
        ["Red Tusk Army", [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42]]
    ] },
    { group: "Bosses", targets: [
        ["Cinderbone Vanguard", [10, 15, 20, 25, 30, 35, 40], "Fire"],
        ["Immortal Cinderbone Enforcer", [10, 15, 20, 25, 30, 35, 40], "Fire"],
        ["Immortal Cinderbone Raiders", [10, 15, 20, 25, 30, 35, 40], "Fire"],
        ["Graveborn Queen", [10, 20, 30, 40], "Ice"],
        ["Immortal Bleakfrost Council", [10, 15, 20, 25, 30, 35, 40], "Ice"],
        ["Immortal Bleakfrost Warden", [10, 15, 20, 25, 30, 35, 40], "Ice"],
        ["Cinderbone Boss", [10, 20, 30, 40], "Fire"],
        ["Graveborn Boss", [10, 20, 30, 40], "Ice"],
        ["Stonecrusher", [10, 20, 30, 40]],
        ["Immortal Hill Giant", [10, 15, 20, 25, 30, 35, 40]],
        ["Immortal Tarum", [10, 15, 20, 25, 30, 35, 40]],
        ["Tarum the Immortal", [25]]
    ] },
    { group: "Event forts", targets: [
        ["Hellspire Fort", [12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40]],
        ["Doomfang Fort", [21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 44, 45]],
        ["Night Thrall Fort", [21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 44, 45]],
        ["Blood Dune Fort", [21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 44, 45, 46, 47, 48]],
        ["Tarum's Bandit Fort", [15, 20, 25, 30, 35, 40]],
        ["Frenzied Fort", [15, 20, 25, 30, 35, 40]]
    ] },
    { group: "Kingdom", targets: [
        ["Marauder Camp", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Ravager Camp", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Separatist Army", [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Separatist City", [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Royal Army", [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Royal City", [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Royal Stronghold", [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Night Bringer Army", [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]],
        ["Night Bringer Citadel", [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]]
    ] },
    { group: "PvP", targets: [
        ["Player City", []],
        ["Player Army", []],
        ["Rally", []],
        ["Defense", []]
    ] }
];
// Older names a saved target may still carry.
var ARMY_TARGET_ALIASES = { 'bandit boss': 'stonecrusher' };
function armyTargetLookup(tag) {
    var t = String(tag || '').replace(/^\s*(Lv\.?\s*)?\d+\s+/i, '').trim().toLowerCase();
    if (ARMY_TARGET_ALIASES[t]) t = ARMY_TARGET_ALIASES[t];
    for (var g = 0; g < ARMY_TARGET_GROUPS.length; g++) {
        var grp = ARMY_TARGET_GROUPS[g];
        for (var i = 0; i < grp.targets.length; i++) {
            if (grp.targets[i][0].toLowerCase() === t) return { group: grp, target: grp.targets[i], element: grp.targets[i][2] || grp.element || null };
        }
    }
    return null;
}
function armyTargetElementClass(tag) {
    var hit = armyTargetLookup(tag);
    var el = hit && hit.element;
    if (!el) {
        var m = /\b(Physical|Fire|Ice|Lightning)\b/i.exec(tag || '');
        el = m ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() : null;
    }
    return el ? ' armyTarget' + el : (hit ? ' armyTargetGame' : '');
}
// "+ Target" dialog: Target (group → target → level, from the game data)
// or Custom (free text). Calls onAdd(text).
function openArmyTargetDialog(onAdd) {
    var old = document.getElementById('armyTargetDialog');
    if (old) old.remove();
    var overlay = document.createElement('div');
    overlay.id = 'armyTargetDialog';
    overlay.className = 'armyDialogOverlay';
    var panel = document.createElement('div');
    panel.className = 'armyDialogPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Add a target');
    overlay.appendChild(panel);
    function close() { overlay.remove(); }
    overlay.onclick = function (e) { if (e.target === overlay) close(); };
    var h = document.createElement('h5');
    h.innerText = 'Add a target';
    panel.appendChild(h);

    var tabs = document.createElement('div');
    tabs.className = 'armyDialogTabs';
    var mode = 'target';
    var tabTarget = document.createElement('button');
    var tabCustom = document.createElement('button');
    [tabTarget, tabCustom].forEach(function (b, i) {
        b.type = 'button';
        b.className = 'armyDialogTab';
        b.innerText = i ? 'Custom' : 'Target';
        b.onclick = function () { mode = i ? 'custom' : 'target'; draw(); };
        tabs.appendChild(b);
    });
    panel.appendChild(tabs);

    var targetBox = document.createElement('div');
    targetBox.className = 'armyDialogFields';
    function field(label, el) {
        var l = document.createElement('label');
        l.className = 'armyDialogField';
        var sp = document.createElement('span');
        sp.innerText = label;
        l.appendChild(sp);
        l.appendChild(el);
        targetBox.appendChild(l);
        return el;
    }
    var groupSel = field('Type', document.createElement('select'));
    ARMY_TARGET_GROUPS.forEach(function (g, i) {
        var o = document.createElement('option');
        o.value = String(i);
        o.innerText = g.group + (g.element ? ' (' + g.element + ')' : '');
        groupSel.appendChild(o);
    });
    var targetSel = field('Target', document.createElement('select'));
    var levelSel = field('Level', document.createElement('select'));
    function fillTargets() {
        var g = ARMY_TARGET_GROUPS[parseInt(groupSel.value, 10) || 0];
        targetSel.innerHTML = '';
        g.targets.forEach(function (t, i) {
            var o = document.createElement('option');
            o.value = String(i);
            o.innerText = t[0];
            targetSel.appendChild(o);
        });
        fillLevels();
    }
    function fillLevels() {
        var g = ARMY_TARGET_GROUPS[parseInt(groupSel.value, 10) || 0];
        var t = g.targets[parseInt(targetSel.value, 10) || 0];
        var keep = levelSel.value;
        levelSel.innerHTML = '';
        var any = document.createElement('option');
        any.value = '';
        any.innerText = 'Any level';
        levelSel.appendChild(any);
        var levels = (t[1] || []).slice().sort(function (x, y) { return y - x; });
        levels.forEach(function (lv) {
            var o = document.createElement('option');
            o.value = String(lv);
            o.innerText = 'Level ' + lv;
            levelSel.appendChild(o);
        });
        levelSel.disabled = !levels.length;
        if (keep && levels.indexOf(Number(keep)) >= 0) levelSel.value = keep;
    }
    groupSel.onchange = fillTargets;
    targetSel.onchange = fillLevels;
    fillTargets();
    panel.appendChild(targetBox);

    var customBox = document.createElement('div');
    customBox.className = 'armyDialogFields';
    var custom = document.createElement('input');
    custom.type = 'text';
    custom.maxLength = ARMY_TARGET_MAX_LEN;
    custom.placeholder = 'e.g. KvK rally lead';
    custom.setAttribute('aria-label', 'Custom tag');
    custom.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    customBox.appendChild(custom);
    panel.appendChild(customBox);

    var actions = document.createElement('div');
    actions.className = 'armyDialogActions';
    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'armyBarBtn';
    cancel.innerText = 'Cancel';
    cancel.onclick = close;
    var ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'armyBarBtn armyDialogOk';
    ok.innerText = 'Add';
    function add() {
        var text;
        if (mode === 'custom') text = custom.value;
        else {
            var g = ARMY_TARGET_GROUPS[parseInt(groupSel.value, 10) || 0];
            var t = g.targets[parseInt(targetSel.value, 10) || 0];
            text = (levelSel.value ? levelSel.value + ' ' : '') + t[0];
        }
        text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, ARMY_TARGET_MAX_LEN);
        if (!text) { if (mode === 'custom') custom.focus(); return; }
        close();
        onAdd(text);
    }
    ok.onclick = add;
    actions.appendChild(cancel);
    actions.appendChild(ok);
    panel.appendChild(actions);

    function draw() {
        tabTarget.classList.toggle('active', mode === 'target');
        tabCustom.classList.toggle('active', mode === 'custom');
        tabTarget.setAttribute('aria-pressed', mode === 'target');
        tabCustom.setAttribute('aria-pressed', mode === 'custom');
        targetBox.style.display = mode === 'target' ? '' : 'none';
        customBox.style.display = mode === 'custom' ? '' : 'none';
        if (mode === 'custom') custom.focus();
    }
    document.body.appendChild(overlay);
    draw();
}
function armyTargetTags(army) {
    return Array.isArray(army && army.tags) ? army.tags.filter(function (t) { return typeof t === 'string' && t.trim(); }) : [];
}
function buildArmyTargetChip(tag, onRemove) {
    var chip = document.createElement('span');
    chip.className = 'armyTarget' + armyTargetElementClass(tag);
    var txt = document.createElement('span');
    txt.innerText = tag;
    chip.appendChild(txt);
    if (onRemove) {
        var x = document.createElement('button');
        x.type = 'button';
        x.className = 'armyTargetRemove';
        x.innerText = '×';
        x.title = 'Remove "' + tag + '"';
        x.setAttribute('aria-label', x.title);
        x.onclick = onRemove;
        chip.appendChild(x);
    }
    return chip;
}
function buildArmyTargetsEditor(template, army) {
    var box = document.createElement('div');
    box.className = 'armyTargets';
    if (armyViewReadOnly()) {
        armyTargetTags(army).forEach(function (t) { box.appendChild(buildArmyTargetChip(t, null)); });
        return box;
    }
    // Writes go to the live army (see armyEdit); a stale card redraws.
    function edit(fn) {
        var res = armyEdit(template, army, fn);
        if (res && !res.stale) draw();
    }
    function draw() {
        box.innerHTML = '';
        var tags = armyTargetTags(army);
        tags.forEach(function (t) {
            box.appendChild(buildArmyTargetChip(t, function () {
                edit(function (a) { a.tags = armyTargetTags(a).filter(function (x) { return x !== t; }); });
            }));
        });
        if (tags.length >= ARMY_TARGET_MAX) return;
        var addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'armyTargetInput';
        addBtn.innerText = '+ Target';
        addBtn.title = 'What this army is for: a target from the game, or your own tag';
        addBtn.onclick = function () {
            openArmyTargetDialog(function (v) {
                edit(function (a) {
                    var cur = armyTargetTags(a);
                    if (cur.some(function (t) { return t.toLowerCase() === v.toLowerCase(); })) return;
                    a.tags = cur.concat([v]).slice(0, ARMY_TARGET_MAX);
                });
            });
        };
        var input = addBtn;
        box.appendChild(input);
    }
    draw();
    return box;
}

// Banner icons come from the Blacksmith Planner's icon map (CraftIcons,
// keyed by banner id). It loads on first use; cards redraw once it lands.
var bannerIconsState = typeof CraftIcons !== 'undefined' ? 'ready' : 'idle';
function bannerIconUrl(type) {
    if (bannerIconsState === 'idle') {
        bannerIconsState = 'loading';
        var s = document.createElement('script');
        s.src = 'scripties/craftIcons.js?v=4';
        s.onload = function () { bannerIconsState = 'ready'; renderArmyTemplateCards(); };
        s.onerror = function () { bannerIconsState = 'failed'; };
        document.head.appendChild(s);
    }
    if (typeof CraftIcons === 'undefined' || typeof Banners === 'undefined' || !Banners[type]) return null;
    var ic = CraftIcons[Banners[type].Id];
    return ic ? 'assets/ItemIcons/' + ic + '.webp' : null;
}

// Banner records from the Blacksmith Planner's data (craftData.js, loaded
// with the gear data): name, description, rarity and stats per level.
function armyBannerRecord(type) {
    if (typeof Banners === 'undefined' || !Banners[type]) return null;
    return armyGearItem(Banners[type].Id);
}
// A saved banner's level: its own Lv, else the banner's top level.
function armyBannerLevel(b, rec) {
    var max = rec && rec.lv ? rec.lv.length : null;
    var lv = b && b.Lv > 0 ? b.Lv : max;
    return max && lv > max ? max : lv;
}
// "Damage to Human Targets Bonus: +21%" lines for a banner at a level.
function armyBannerStatLines(rec, lv) {
    var m = rec && rec.lv && rec.lv[(lv || rec.lv.length) - 1] ? rec.lv[(lv || rec.lv.length) - 1].m || {} : {};
    return Object.keys(m).map(function (k) {
        var name = (typeof CraftStatNames !== 'undefined' && CraftStatNames[k]) || k;
        var v = m[k];
        var num = typeof cpStatNum === 'function' ? cpStatNum(k, Math.abs(v)) : String(Math.abs(v));
        return { key: k, name: name, value: v, text: name + ': ' + (v < 0 ? '-' : '+') + num };
    });
}
var ARMY_BANNER_TIER_ORDER = ['Mythical', 'Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'];
var ARMY_BANNER_TIER_NUM = { Common: 1, Uncommon: 2, Rare: 3, Epic: 4, Legendary: 5, Mythical: 6 };

// Banner cell (Parrot6, 2026-12-13): the level 45 banner, plus the level
// 100 banner once the commander reaches level 100 (locked art below
// that). Tapping a banner opens the banner picker, like the troop and
// champion pictures do. Saved as army.banners[slot] = { Type, Tier, Lv }.
function buildTemplateBannerCell(template, army, level) {
    var outer = document.createElement('div');
    outer.className = 'row armyCardBattalionHolder h-100';
    var readOnly = armyViewReadOnly();
    // Saved banners need the item data for their level and stats.
    var anySaved = army.banners && (army.banners.Level45 || army.banners.Level100);
    if (anySaved && !armyGearData(null)) armyGearData(function (ok) { if (ok) renderArmyTemplateCards(); });
    function bannerBox(bslot) {
        var current = army.banners && army.banners[bslot] ? army.banners[bslot] : null;
        var lvl = bslot === 'Level100' ? '100' : '45';
        var currentType = current && current.Type ? canonicalBannerName(current.Type) : '';
        var info = currentType && typeof Banners !== 'undefined' ? Banners[currentType] : null;
        var rec = currentType ? armyBannerRecord(currentType) : null;
        var bLv = current ? armyBannerLevel(current, rec) : null;
        var tile = document.createElement('div');
        var tier = (info && info.Tier) || (current && current.Tier) || '';
        tile.className = 'armyBannerTile ' + (currentType ? 'armyFrame' + (ARMY_CHAMP_FRAME[tier] || 'Common') : 'armyBannerEmpty');
        var icon = currentType ? bannerIconUrl(currentType) : null;
        if (icon) {
            var art = document.createElement('img');
            art.className = 'armyBannerArt';
            art.src = icon;
            art.alt = '';
            tile.appendChild(art);
        } else {
            var ph = document.createElement('span');
            ph.className = 'armyBannerPlaceholder';
            ph.innerText = currentType ? currentType : '+';
            tile.appendChild(ph);
        }
        var lvTag = document.createElement('span');
        lvTag.className = 'armyBannerLvl';
        lvTag.innerText = lvl;
        lvTag.title = 'Banner slot opens at noble level ' + lvl;
        tile.appendChild(lvTag);
        if (currentType && bLv) {
            var own = document.createElement('span');
            own.className = 'armyGearLv armyBannerItemLv';
            own.innerText = bLv;
            tile.appendChild(own);
        }
        tile.title = currentType
            ? currentType + (bLv ? ' (Lv ' + bLv + ')' : '') + (info && info.Desc ? ': ' + info.Desc : '') + (readOnly ? '' : ' — tap to change')
            : 'Banner (level ' + lvl + ' slot)' + (readOnly ? '' : ' — tap to pick');
        var label = document.createElement('div');
        label.className = 'armyBannerName';
        label.innerText = currentType || ('Banner (Lv ' + lvl + ')');
        var box = document.createElement('div');
        box.className = 'armyBannerBox';
        box.appendChild(tile);
        box.appendChild(label);
        if (readOnly) return box;
        tile.classList.add('armyBannerPickable');
        tile.setAttribute('role', 'button');
        tile.tabIndex = 0;
        tile.setAttribute('aria-label', tile.title);
        tile.onclick = function () {
            var other = army.banners && army.banners[bslot === 'Level45' ? 'Level100' : 'Level45'];
            openTemplateBannerPicker(lvl, current, other && other.Type ? canonicalBannerName(other.Type) : null, function (pick) {
                armyEdit(template, army, function (a) {
                    if (!a.banners) a.banners = { Level45: null, Level100: null };
                    a.banners[bslot] = pick ? { Type: pick.type, Tier: Banners[pick.type] ? Banners[pick.type].Tier : null, Lv: pick.lv || null } : null;
                });
                renderArmyTemplateCards();
            });
        };
        tile.onkeydown = function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tile.onclick(); }
        };
        return box;
    }
    var row1 = document.createElement('div');
    row1.className = 'col-12 p-0';
    row1.appendChild(bannerBox('Level45'));
    outer.appendChild(row1);
    if (level >= 100) {
        outer.appendChild(bannerBox('Level100'));
    } else {
        var lockedBox = document.createElement('div');
        lockedBox.className = 'armyBannerBox';
        lockedBox.innerHTML = '<div class="armyBannerTile armyBannerLocked" title="Second banner opens at noble level 100"><i class="bi bi-lock-fill"></i><span class="armyBannerLvl">100</span></div><div class="armyBannerName">Opens at Lv 100</div>';
        outer.appendChild(lockedBox);
    }
    return outer;
}

// Banner picker: the troop / gear pickers' fullscreen container, one row
// per rarity (best first, mining banners last). Tapping a banner shows
// its description and stats with a level stepper and an Equip button.
// onPick({ type, lv }) or onPick(null) to clear the slot.
var armyBannerPickerGroup = 'Army';
function openTemplateBannerPicker(slotLvl, current, otherType, onPick) {
    if (armyViewReadOnly()) return;
    if (typeof hideChampPreview === 'function') hideChampPreview();
    var container = document.getElementById('champPickerContainer');
    if (!container || typeof Banners === 'undefined') return;
    container.innerHTML = '';
    container.classList.add('armyUnitPickerMode');
    var closeBtn = document.createElement('button');
    closeBtn.innerHTML = 'X';
    closeBtn.style.position = 'absolute';
    closeBtn.style.right = '20px';
    closeBtn.style.top = '20px';
    closeBtn.onclick = function () { hideChampPicker(); };
    container.appendChild(closeBtn);
    var title = document.createElement('h6');
    title.className = 'mb-2 text-center';
    title.style.color = 'white';
    title.innerText = 'Choose Banner';
    container.appendChild(title);
    var note = document.createElement('div');
    note.className = 'armyUnitPickerNote';
    note.innerText = 'Level ' + slotLvl + ' banner slot.';
    container.appendChild(note);
    var body = document.createElement('div');
    body.className = 'armyUnitPickerList armyGearPicker armyBannerPicker';
    container.appendChild(body);
    container.style.display = 'block';
    container.scrollTop = 0;
    var curType = current && current.Type ? canonicalBannerName(current.Type) : null;
    if (curType && Banners[curType] && Banners[curType].Group === 'Mining') armyBannerPickerGroup = 'Mining';

    if (!armyGearData(null)) {
        body.innerHTML = '<div class="armyUnitPickerNote">Loading banners&hellip;</div>';
        armyGearData(function (ok) {
            if (container.style.display === 'none' || !body.isConnected) return;
            fill();
        });
    } else fill();

    function fill() {
        body.innerHTML = '';
        var sel = null, selLv = 1;
        var chips = document.createElement('div');
        chips.className = 'armyGearFilter';
        ['Army', 'Mining'].forEach(function (g) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'armyGearChip' + (armyBannerPickerGroup === g ? ' active' : '');
            b.innerText = g === 'Army' ? 'Army' : 'Mining';
            b.onclick = function () { armyBannerPickerGroup = g; fill(); };
            chips.appendChild(b);
        });
        body.appendChild(chips);
        var list = document.createElement('div');
        body.appendChild(list);
        var detail = document.createElement('div');
        detail.className = 'armyGearDetail';
        detail.style.display = 'none';

        function tile(type) {
            var info = type ? Banners[type] : null;
            var cell = document.createElement('div');
            cell.className = 'armyGearPickCell';
            var b = document.createElement('button');
            b.type = 'button';
            var isCur = type ? curType === type : !curType;
            b.className = 'armyGearPickTile armyBannerPickTile ' + (info ? 'armyGearT' + (ARMY_BANNER_TIER_NUM[info.Tier] || 1) : 'armyGearPickNone') + (isCur ? ' armyUnitPickerCurrent' : '');
            b.title = type ? type + ' (' + info.Tier + ')' + (info.Desc ? ': ' + info.Desc : '') : 'No banner';
            b.setAttribute('aria-label', b.title);
            if (type) {
                var url = bannerIconUrl(type);
                b.innerHTML = url ? '<img src="' + url + '" alt="" loading="lazy">' : '<span class="armyGearPickName">' + armyGearEsc(type) + '</span>';
                if (otherType === type) {
                    b.innerHTML += '<span class="champSlottedBadge" title="In this army\'s other banner slot"><i class="bi bi-flag-fill"></i></span>';
                }
            } else b.innerHTML = '<i class="bi bi-x-lg"></i>';
            b.onclick = function () {
                if (!type) { hideChampPicker(); onPick(null); return; }
                list.querySelectorAll('.armyGearPickSel').forEach(function (x) { x.classList.remove('armyGearPickSel'); });
                b.classList.add('armyGearPickSel');
                sel = type;
                var rec = armyBannerRecord(type);
                var max = rec && rec.lv ? rec.lv.length : 1;
                selLv = curType === type ? (armyBannerLevel(current, rec) || max) : max;
                showDetail();
                if (detail.scrollIntoView && !b.armyGearAuto) detail.scrollIntoView({ block: 'nearest' });
            };
            cell.appendChild(b);
            var cap = document.createElement('div');
            cap.className = 'armyGearPickCap';
            cap.innerText = type || 'None';
            cell.appendChild(cap);
            return cell;
        }
        function row(text, tiles) {
            var r = document.createElement('div');
            r.className = 'armyUnitPickerRow';
            var l = document.createElement('div');
            l.className = 'armyUnitPickerLabel';
            l.innerText = text;
            r.appendChild(l);
            var holder = document.createElement('div');
            holder.className = 'armyUnitPickerTiles';
            tiles.forEach(function (x) { holder.appendChild(x); });
            r.appendChild(holder);
            list.appendChild(r);
        }
        row('Remove', [tile(null)]);
        var names = Object.keys(Banners).filter(function (k) {
            return (Banners[k].Group === 'Mining' ? 'Mining' : 'Army') === armyBannerPickerGroup;
        });
        ARMY_BANNER_TIER_ORDER.forEach(function (t) {
            var inTier = names.filter(function (k) { return Banners[k].Tier === t; }).sort(function (a, b) { return a.localeCompare(b); });
            if (inTier.length) row(t, inTier.map(tile));
        });
        body.appendChild(detail);

        function showDetail() {
            var type = sel;
            var info = Banners[type] || {};
            var rec = armyBannerRecord(type);
            var max = rec && rec.lv ? rec.lv.length : 0;
            var url = bannerIconUrl(type);
            var lvRec = rec && rec.lv ? rec.lv[selLv - 1] || {} : {};
            var stats = armyBannerStatLines(rec, selLv).map(function (s) {
                var icon = typeof cpStatIcon === 'function' ? cpStatIcon(s.key) : '';
                var val = s.text.slice(s.name.length + 2);
                return '<div class="armyGearStat">' + icon + '<span class="armyGearStatName">' + armyGearEsc(s.name) + '</span><span class="armyGearStatVal">' + armyGearEsc(val) + '</span></div>';
            }).join('');
            detail.innerHTML =
                '<div class="armyGearDetailHead">' +
                '<div class="armyGearPickTile armyGearT' + (ARMY_BANNER_TIER_NUM[info.Tier] || 1) + '">' + (url ? '<img src="' + url + '" alt="">' : '') + '</div>' +
                '<div class="armyGearDetailName"><b>' + armyGearEsc(type) + '</b><div class="armyGearDetailSub">' + armyGearEsc(info.Tier || '') +
                (lvRec.p ? ' · Power ' + Number(lvRec.p).toLocaleString() : '') + '</div></div></div>' +
                (info.Desc ? '<div class="armyBannerDesc">' + armyGearEsc(info.Desc) + '</div>' : '') +
                (max ? '<div class="armyGearLvRow"><span>Level</span>' +
                '<button type="button" class="armyGearLvBtn" data-d="-1" aria-label="Level down"' + (selLv <= 1 ? ' disabled' : '') + '>&minus;</button>' +
                '<span class="armyGearLvNum">' + selLv + ' / ' + max + '</span>' +
                '<button type="button" class="armyGearLvBtn" data-d="1" aria-label="Level up"' + (selLv >= max ? ' disabled' : '') + '>+</button></div>' : '') +
                '<div class="armyGearStats">' + (stats || '<div class="armyGearStat">No stats in the game data</div>') + '</div>' +
                '<button type="button" class="armyGearEquip">Equip</button>';
            detail.style.display = '';
            detail.querySelectorAll('.armyGearLvBtn').forEach(function (btn) {
                btn.onclick = function () {
                    selLv = Math.max(1, Math.min(max, selLv + parseInt(btn.getAttribute('data-d'), 10)));
                    showDetail();
                };
            });
            detail.querySelector('.armyGearEquip').onclick = function () {
                hideChampPicker();
                onPick({ type: type, lv: max ? selLv : null });
            };
        }
        if (curType) {
            var curBtn = list.querySelector('.armyUnitPickerCurrent');
            if (curBtn && curBtn.onclick) { curBtn.armyGearAuto = true; curBtn.onclick(); curBtn.armyGearAuto = false; }
        }
    }
}

// Champion picker for template slots: same container and look as the
// legacy picker, but the write goes through the template uniqueness rule.
function openTemplateChampPicker(templateName, armyIdx, slot) {
    if (armyViewReadOnly()) return;
    if (typeof hideChampPreview === 'function') hideChampPreview();
    var container = document.getElementById('champPickerContainer');
    if (!container) return;
    container.innerHTML = '';
    container.classList.remove('armyUnitPickerMode');
    var closeBtn = document.createElement('button');
    closeBtn.innerHTML = 'X';
    closeBtn.style.position = 'absolute';
    closeBtn.style.right = '20px';
    closeBtn.style.top = '20px';
    closeBtn.onclick = function () { hideChampPicker(); };
    container.appendChild(closeBtn);

    var template = ArmyTemplates[templateName];
    var current = template && template.armies[armyIdx] ? template.armies[armyIdx].champions[slot] : null;
    var titleRow = document.createElement('div');
    titleRow.className = 'row text-center';
    var title = document.createElement('h6');
    title.className = 'mb-0';
    title.innerText = 'Swap Champion';
    title.style.color = 'white';
    titleRow.appendChild(title);
    container.appendChild(titleRow);
    container.appendChild(buildChampPickerFilter());

    function pickerImg(name, url, rarity) {
        var img = document.createElement('img');
        img.src = url;
        img.setAttribute('data-id', name);
        img.setAttribute('data-role', champPickerRoleOf(name));
        img.className = 'champPickerImage ' + rarity;
        img.onclick = function () {
            setTemplateChampion(templateName, armyIdx, slot, name === 'Empty' ? null : name);
            hideChampPicker();
            renderArmyTemplateCards();
        };
        // Already slotted somewhere in this template: a small badge in the
        // corner (cyan = this slot, orange = another slot or army).
        var used = name !== 'Empty' ? findChampionInTemplate(template, name, -1, null) : null;
        if (!used) return img;
        var here = used.armyIndex === armyIdx && used.slot === slot;
        var cell = document.createElement('span');
        cell.className = 'champPickerCell';
        cell.appendChild(img);
        var badge = document.createElement('span');
        badge.className = 'champSlottedBadge' + (here ? ' champSlottedHere' : '');
        badge.innerHTML = here ? '<i class="bi bi-check-lg"></i>' : '<i class="bi bi-person-fill-check"></i>';
        var where = here ? 'this slot' : '"' + (used.armyName || ('Army ' + (used.armyIndex + 1))) + '" (Lv ' + String(used.slot).replace('Level', '') + ')';
        cell.title = name + ' is already slotted in ' + where;
        badge.setAttribute('aria-label', 'Already slotted in ' + where);
        badge.setAttribute('role', 'img');
        cell.appendChild(badge);
        return cell;
    }
    container.appendChild(pickerImg('Empty', 'assets/Images/empty_champ.png', 't0'));
    if (typeof Champions !== 'undefined') {
        // v1.213: same tier sort as the army champion pickers (rarity tier
        // descending, name A–Z within a tier) — helper in armyController.js.
        champPickerSortedNames().forEach(function (champ) {
            container.appendChild(pickerImg(champ, Champions[champ].Url, Champions[champ].Rarity || 't0'));
        });
    }
    container.style.display = 'block';
}

// Unit-type picker for template troop slots, opened by tapping a slot's
// portrait (the troop counterpart of the champion picker above, in the
// same fullscreen container). One row per unit type, its tiers highest
// first; the slot's current pick is outlined.
function armyUnitPickerRows(troop) {
    return armyClassOptions(troop && troop.unitClass).map(function (c) {
        var tiers = armyClassTiers(c.id).slice();
        if (troop && troop.unitClass === c.id && troop.tier && tiers.indexOf(troop.tier) < 0) tiers.push(troop.tier);
        tiers.sort(function (a, b) { return b - a; });
        return { classId: c.id, label: c.label, tiers: tiers };
    });
}
function openTemplateUnitPicker(troop, onPick, allowed) {
    if (armyViewReadOnly()) return;
    if (typeof hideChampPreview === 'function') hideChampPreview();
    var container = document.getElementById('champPickerContainer');
    if (!container) return;
    container.innerHTML = '';
    container.classList.add('armyUnitPickerMode');
    var closeBtn = document.createElement('button');
    closeBtn.innerHTML = 'X';
    closeBtn.style.position = 'absolute';
    closeBtn.style.right = '20px';
    closeBtn.style.top = '20px';
    closeBtn.onclick = function () { hideChampPicker(); };
    container.appendChild(closeBtn);

    var title = document.createElement('h6');
    title.className = 'mb-2 text-center';
    title.style.color = 'white';
    title.innerText = 'Choose Unit Type';
    container.appendChild(title);
    if (allowed && allowed.classes) {
        var note = document.createElement('div');
        note.className = 'armyUnitPickerNote';
        note.innerText = (allowed.champ ? allowed.champ + ' takes ' : 'This slot takes ') + armyAllowedLabel(allowed) + '.';
        container.appendChild(note);
    }

    if (typeof ARMY_UNIT_STATS !== 'undefined') {
        var statNote = document.createElement('div');
        statNote.className = 'armyUnitPickerNote';
        statNote.innerText = '\u2665 health and \u2694 damage per second of one unit, before bonuses.';
        container.appendChild(statNote);
    }
    var list = document.createElement('div');
    list.className = 'armyUnitPickerList';

    function tile(classId, tier) {
        var t = classId ? { unitClass: classId, tier: tier } : null;
        var b = document.createElement('button');
        b.type = 'button';
        var isCurrent = classId
            ? (troop && troop.unitClass === classId && troop.tier === tier)
            : !(troop && troop.unitClass);
        b.className = 'armyUnitPickerTile t' + (tier ? Math.min(tier, 4) : 0) + (isCurrent ? ' armyUnitPickerCurrent' : '');
        b.title = classId ? armyTroopTitle(t) : 'Empty';
        b.setAttribute('aria-label', b.title);
        var im = document.createElement('img');
        im.src = classId ? armyTroopIconUrl(t) : 'assets/Images/empty_battalion.png';
        im.alt = '';
        b.appendChild(im);
        if (tier) {
            var badge = document.createElement('span');
            badge.className = 'armyTierBadge';
            badge.innerText = ARMY_ROMAN[tier - 1];
            b.appendChild(badge);
        }
        b.onclick = function () {
            hideChampPicker();
            onPick(classId || null, tier || null);
        };
        // Base health and damage under each troop, from the game data.
        var cell = document.createElement('div');
        cell.className = 'armyUnitPickerCell';
        cell.appendChild(b);
        var st = classId ? armyTroopStats(t) : null;
        if (st) {
            var cap = document.createElement('div');
            cap.className = 'armyUnitPickerStats';
            cap.innerHTML = '<span title="Health">\u2665 ' + armyFmtStat(st.hp) + '</span><span title="Damage per second">\u2694 ' + armyFmtStat(st.dps) + '</span>';
            cell.appendChild(cap);
        }
        return cell;
    }
    function row(label, tiles) {
        var r = document.createElement('div');
        r.className = 'armyUnitPickerRow';
        var l = document.createElement('div');
        l.className = 'armyUnitPickerLabel';
        l.innerText = label;
        r.appendChild(l);
        var holder = document.createElement('div');
        holder.className = 'armyUnitPickerTiles';
        tiles.forEach(function (x) { holder.appendChild(x); });
        r.appendChild(holder);
        list.appendChild(r);
    }

    row('Empty', [tile(null, null)]);
    armyUnitPickerRows(troop).forEach(function (r) {
        if (!armyTroopClassAllowed(allowed, r.classId)) return;
        row(r.label, r.tiers.map(function (t) { return tile(r.classId, t); }));
    });
    container.appendChild(list);
    container.style.display = 'block';
    container.scrollTop = 0;
}

// ---------------------------------------------------------------------
// Read-only view of another player's template (Alliance Portal →
// Armies). Nothing here writes to the viewer's ArmyTemplates except the
// explicit "Copy to my templates" button.
// ---------------------------------------------------------------------
function copySharedArmyTemplate(template, ownerName) {
    if (Object.keys(ArmyTemplates).length >= ARMY_TEMPLATE_MAX_TEMPLATES) {
        alert('You can keep at most ' + ARMY_TEMPLATE_MAX_TEMPLATES + ' armies templates. Delete one on the Army screen first.');
        return null;
    }
    var base = (template.name || 'Template') + ' (from ' + (ownerName || 'ally') + ')';
    var name = base, n = 2;
    while (ArmyTemplates[name] != undefined) name = base + ' ' + (n++);
    var armies = (template.armies || []).slice(0, ARMY_TEMPLATE_MAX_ARMIES).map(function (a) { return sharedArmyToMine(a); });
    ArmyTemplates[name] = { name: name, createdAt: Date.now(), updatedAt: Date.now(), source: 'alliance', armies: armies };
    ActiveArmyTemplate = name;
    saveArmyTemplates();
    return name;
}
// A clean copy of someone else's army in this app's template shape.
// Commanders are the owner's nobles, not the viewer's, so it has none.
function sharedArmyToMine(src, name) {
    var a = JSON.parse(JSON.stringify(src || {}));
    var army = emptyTemplateArmy(name || a.name);
    army.power = a.power || null;
    army.commander = null;
    for (var i = 0; i < 7; i++) {
        var t = a.troops && a.troops[i];
        if (t && typeof t === 'object') army.troops[i] = Object.assign(emptyTemplateTroop(), t);
    }
    if (a.champions && typeof a.champions === 'object') ARMY_CHAMP_SLOTS.forEach(function (s) { army.champions[s] = a.champions[s] || null; });
    if (a.banners && typeof a.banners === 'object') army.banners = { Level45: a.banners.Level45 || null, Level100: a.banners.Level100 || null };
    army.tags = armyTargetTags(a).slice(0, ARMY_TARGET_MAX).map(function (t) { return t.slice(0, ARMY_TARGET_MAX_LEN); });
    return army;
}
// Adds one shared army to one of my templates. A champion the template
// already uses elsewhere is left off the copy (one champion per
// template). Returns { ok, message }.
function copySharedArmyToTemplate(srcArmy, ownerName, templateName) {
    var t = ArmyTemplates[templateName];
    if (!t) return { ok: false, message: 'That template no longer exists.' };
    if (t.armies.length >= ARMY_TEMPLATE_MAX_ARMIES) return { ok: false, message: '"' + templateName + '" already has ' + ARMY_TEMPLATE_MAX_ARMIES + ' armies.' };
    var army = sharedArmyToMine(srcArmy, (srcArmy.name || 'Army') + (ownerName ? ' (' + ownerName + ')' : ''));
    var dropped = [];
    ARMY_CHAMP_SLOTS.forEach(function (s) {
        var c = army.champions[s];
        if (c && findChampionInTemplate(t, c, -1, null)) { army.champions[s] = null; dropped.push(c); }
    });
    t.armies.push(army);
    t.updatedAt = Date.now();
    saveArmyTemplates();
    return { ok: true, message: 'Added to "' + templateName + '"' + (dropped.length ? '. Left off ' + dropped.join(', ') + ', already used in that template.' : '.') };
}
// ---------------------------------------------------------------------
// Alliance view of the Army page: the same cards as your own armies,
// read-only, for one alliance member's template at a time. The bar shows
// a player picker (grouped by alliance, since you can be in several) and
// that player's templates; each card can be copied into one of yours.
// Uses the allianceArmies endpoint (alliancePortalController.js).
// ---------------------------------------------------------------------
var ArmyView = { mode: 'mine', status: null, groups: [], member: null, templates: null, templateIdx: 0, cache: {} };
function armyViewReadOnly() { return ArmyView.mode === 'alliance'; }
function allianceMemberKey(allianceId, handle) { return allianceId + '|' + handle; }
function enterAllianceArmyView() {
    ArmyView.mode = 'alliance';
    ArmyView.status = 'Loading…';
    if (typeof hideChampPicker === 'function') hideChampPicker();
    renderArmyTemplateBar();
    renderArmyTemplateCards();
    if (typeof allianceSignedIn !== 'function' || typeof ensureAllianceMine !== 'function') return allianceArmyStatus('The alliance feature is not available.');
    if (!allianceSignedIn()) return allianceArmyStatus("Sign in under Tools → Account to see your alliance's armies.");
    ensureAllianceMine().then(function (mine) {
        mine = mine || [];
        if (!mine.length) return allianceArmyStatus('Join an alliance in the Alliance Portal to see its armies here.');
        return Promise.all(mine.map(function (a) {
            return allianceFetchArmySummaries(a.alliance_id).then(function (sum) {
                var members = sum && Array.isArray(sum.members) ? sum.members.filter(function (m) { return !m.owner_is_self; }) : [];
                return { alliance_id: a.alliance_id, name: a.name || ('Alliance ' + a.alliance_id), failed: !sum, members: members.map(function (m) {
                    var templates = m.templates || [];
                    return { handle: m.member_handle, name: m.owner_display_name || 'Player', count: templates.reduce(function (n, t) { return n + (t.army_count || 0); }, 0) };
                }) };
            });
        })).then(function (groups) {
            if (ArmyView.mode !== 'alliance') return;
            ArmyView.groups = groups;
            var first = null;
            groups.forEach(function (g) { g.members.forEach(function (m) { if (!first && m.count) first = { allianceId: g.alliance_id, handle: m.handle, name: m.name }; }); });
            if (!first) {
                var anyFailed = groups.some(function (g) { return g.failed; });
                return allianceArmyStatus(anyFailed ? 'Could not load the alliance armies. Try again later.' : 'None of your alliance mates have synced any armies yet.');
            }
            selectAllianceArmyMember(first);
        });
    });
}
function exitAllianceArmyView() {
    ArmyView.mode = 'mine';
    ArmyView.status = null;
    renderArmyTemplateBar();
    renderArmyTemplateCards();
}
function allianceArmyStatus(text) {
    ArmyView.status = text;
    renderArmyTemplateBar();
    renderArmyTemplateCards();
}
function selectAllianceArmyMember(member) {
    ArmyView.member = member;
    ArmyView.templateIdx = 0;
    var key = allianceMemberKey(member.allianceId, member.handle);
    if (ArmyView.cache[key]) {
        ArmyView.templates = ArmyView.cache[key];
        ArmyView.status = null;
        renderArmyTemplateBar();
        renderArmyTemplateCards();
        return;
    }
    ArmyView.templates = null;
    allianceArmyStatus('Loading ' + member.name + "'s armies…");
    allianceFetchMemberArmies(member.allianceId, member.handle).then(function (list) {
        if (ArmyView.mode !== 'alliance' || ArmyView.member !== member) return;
        if (list === null) return allianceArmyStatus('Could not load ' + member.name + "'s armies. Pick them again to retry.");
        ArmyView.cache[key] = list;
        ArmyView.templates = list;
        ArmyView.status = list.length ? null : member.name + ' has no armies synced yet.';
        renderArmyTemplateBar();
        renderArmyTemplateCards();
    });
}
function renderAllianceArmyBar(bar) {
    var group = document.createElement('div');
    group.className = 'armyBarGroup armyBarTemplate armyBarAlliance';
    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'armyBarBtn';
    back.innerHTML = '<i class="bi bi-arrow-left"></i> Mine';
    back.title = 'Back to my armies';
    back.setAttribute('aria-label', back.title);
    back.onclick = exitAllianceArmyView;
    group.appendChild(back);

    var player = document.createElement('select');
    player.id = 'armyAlliancePlayerSelect';
    player.title = 'Alliance member';
    player.setAttribute('aria-label', 'Alliance member');
    if (!ArmyView.groups.length) {
        var o0 = document.createElement('option');
        o0.innerText = ArmyView.status || 'Loading…';
        player.appendChild(o0);
        player.disabled = true;
    }
    ArmyView.groups.forEach(function (g) {
        var og = document.createElement('optgroup');
        og.label = g.name;
        if (!g.members.length) {
            var none = document.createElement('option');
            none.disabled = true;
            none.innerText = g.failed ? '(could not load)' : '(no other members)';
            og.appendChild(none);
        }
        g.members.forEach(function (m) {
            var o = document.createElement('option');
            o.value = allianceMemberKey(g.alliance_id, m.handle);
            o.innerText = m.name + ' (' + m.count + (m.count === 1 ? ' army)' : ' armies)');
            o.disabled = !m.count;
            og.appendChild(o);
        });
        player.appendChild(og);
    });
    if (ArmyView.member) player.value = allianceMemberKey(ArmyView.member.allianceId, ArmyView.member.handle);
    player.onchange = function (e) {
        var parts = String(e.target.value).split('|');
        var gid = parts[0], handle = parts.slice(1).join('|');
        ArmyView.groups.forEach(function (g) {
            if (String(g.alliance_id) !== gid) return;
            g.members.forEach(function (m) { if (m.handle === handle) selectAllianceArmyMember({ allianceId: g.alliance_id, handle: m.handle, name: m.name }); });
        });
    };
    group.appendChild(player);
    bar.appendChild(group);

    var tgroup = document.createElement('div');
    tgroup.className = 'armyBarGroup armyBarTemplate';
    var tsel = document.createElement('select');
    tsel.id = 'armyAllianceTemplateSelect';
    tsel.title = "Member's template";
    tsel.setAttribute('aria-label', "Member's template");
    (ArmyView.templates || []).forEach(function (t, i) {
        var o = document.createElement('option');
        o.value = String(i);
        o.innerText = (t.name || 'Template') + ' (' + (t.armies || []).length + ')';
        tsel.appendChild(o);
    });
    tsel.disabled = !(ArmyView.templates && ArmyView.templates.length);
    tsel.value = String(ArmyView.templateIdx);
    tsel.onchange = function (e) {
        ArmyView.templateIdx = parseInt(e.target.value, 10) || 0;
        renderArmyTemplateCards();
    };
    tgroup.appendChild(tsel);
    var t = ArmyView.templates && ArmyView.templates[ArmyView.templateIdx];
    if (t && ArmyView.member) {
        var copyAll = document.createElement('button');
        copyAll.type = 'button';
        copyAll.className = 'armyBarBtn';
        copyAll.innerHTML = '<i class="bi bi-copy"></i> Copy all';
        copyAll.title = 'Copy this whole template to my templates';
        copyAll.setAttribute('aria-label', copyAll.title);
        copyAll.onclick = function () {
            var keepActive = ActiveArmyTemplate;
            var name = copySharedArmyTemplate(t, ArmyView.member.name);
            if (!name) return;
            ActiveArmyTemplate = keepActive || name;
            saveArmyTemplates();
            copyAll.disabled = true;
            copyAll.innerText = 'Copied';
            copyAll.title = 'Saved as "' + name + '" in my templates';
            document.querySelectorAll('.allianceArmiesCopy select').forEach(function (sl) { if (sl.kmFill) { var v = sl.value; sl.kmFill(); if (ArmyTemplates[v]) sl.value = v; } });
        };
        tgroup.appendChild(copyAll);
    }
    bar.appendChild(tgroup);
}
function renderAllianceArmyCards(holder) {
    var t = ArmyView.templates && ArmyView.templates[ArmyView.templateIdx];
    if (ArmyView.status || !t) {
        var note = document.createElement('div');
        note.className = 'col-12 text-center my-3 allianceArmiesNote';
        note.innerText = ArmyView.status || 'Pick an alliance member above.';
        holder.appendChild(note);
        return;
    }
    var owner = ArmyView.member ? ArmyView.member.name : 'Ally';
    var view = { name: '\u0000alliance', armies: (t.armies || []).map(function (a) {
        var copy = sharedArmyToMine(a);
        copy.commander = a.commander || null;
        return copy;
    }) };
    if (!view.armies.length) {
        var none = document.createElement('div');
        none.className = 'col-12 text-center my-3 allianceArmiesNote';
        none.innerText = 'This template has no armies.';
        holder.appendChild(none);
        return;
    }
    view.armies.forEach(function (army, i) {
        var wrap = buildTemplateArmyCard(view, army, i);
        var card = wrap.querySelector('.armyCard');
        card.classList.add('armyCardReadOnly');
        card.querySelectorAll('select, input, textarea').forEach(function (el) { el.disabled = true; });
        card.appendChild(buildCopyArmyControl((t.armies || [])[i], owner));
        holder.appendChild(wrap);
    });
}
function buildCopyArmyControl(army, owner) {
    var row = document.createElement('div');
    row.className = 'allianceArmiesCopy';
    var sel = document.createElement('select');
    sel.title = 'Template to copy this army into';
    sel.setAttribute('aria-label', 'Template to copy this army into');
    function fill() {
        sel.innerHTML = '';
        Object.keys(ArmyTemplates).forEach(function (n) {
            var o = document.createElement('option');
            o.value = n;
            o.innerText = n;
            sel.appendChild(o);
        });
        var nw = document.createElement('option');
        nw.value = ARMY_NEW_TEMPLATE_OPTION;
        nw.innerText = '+ New template…';
        sel.appendChild(nw);
        sel.value = ActiveArmyTemplate && ArmyTemplates[ActiveArmyTemplate] ? ActiveArmyTemplate : (Object.keys(ArmyTemplates)[0] || ARMY_NEW_TEMPLATE_OPTION);
    }
    fill();
    sel.kmFill = fill;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'armyBarBtn';
    btn.innerHTML = '<i class="bi bi-copy"></i> Copy to template';
    var msg = document.createElement('div');
    msg.className = 'sharedArmyMeta allianceArmiesMsg';
    btn.onclick = function () {
        var target = sel.value;
        if (target === ARMY_NEW_TEMPLATE_OPTION) {
            var name = prompt('Name the new armies template:', (owner || 'Ally') + "'s armies");
            if (name == null) return;
            var keepActive = ActiveArmyTemplate;
            var t = createArmyTemplate(name, 'alliance');
            if (!t) return;
            t.armies = [];
            if (keepActive) ActiveArmyTemplate = keepActive;
            saveArmyTemplates();
            target = t.name;
        }
        var res = copySharedArmyToTemplate(army, owner, target);
        msg.innerText = res.message;
        msg.classList.toggle('allianceArmiesErr', !res.ok);
        // A new template shows up in every army's list.
        document.querySelectorAll('.allianceArmiesCopy select').forEach(function (s) {
            if (typeof s.kmFill !== 'function') return;
            var keep = s === sel ? target : s.value;
            s.kmFill();
            if (ArmyTemplates[keep]) s.value = keep;
        });
    };
    row.appendChild(sel);
    row.appendChild(btn);
    row.appendChild(msg);
    return row;
}
function buildSharedArmyTemplate(template, ownerName, ownerIsSelf) {
    var box = document.createElement('div');
    box.className = 'sharedArmyTemplate';
    var head = document.createElement('div');
    head.className = 'sharedArmyTemplateHead';
    var title = document.createElement('span');
    title.className = 'sharedArmyTemplateName';
    title.innerText = (template.name || 'Template') + ' — ' + (template.armies || []).length + ((template.armies || []).length === 1 ? ' army' : ' armies');
    head.appendChild(title);
    if (!ownerIsSelf) {
        var copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'armyBarBtn';
        copy.innerHTML = '<i class="bi bi-copy"></i> Copy';
        copy.title = 'Copy to my army templates';
        copy.onclick = function () {
            var name = copySharedArmyTemplate(template, ownerName);
            if (name) {
                copy.disabled = true;
                copy.innerText = 'Copied';
                copy.title = 'Saved as "' + name + '" on your Army screen';
            }
        };
        head.appendChild(copy);
    }
    box.appendChild(head);
    (template.armies || []).forEach(function (army) { box.appendChild(buildSharedArmyRow(army)); });
    return box;
}
function buildSharedArmyRow(army) {
    var row = document.createElement('div');
    row.className = 'sharedArmy';
    var head = document.createElement('div');
    head.className = 'sharedArmyHead';
    var nm = document.createElement('span');
    nm.className = 'sharedArmyName';
    nm.innerText = army.name || 'Army';
    head.appendChild(nm);
    var meta = [];
    if (army.commander) meta.push('Commander: ' + army.commander);
    if (army.power) meta.push('⚔ ' + army.power);
    if (meta.length) {
        var m = document.createElement('span');
        m.className = 'sharedArmyMeta';
        m.innerText = meta.join(' · ');
        head.appendChild(m);
    }
    row.appendChild(head);
    var tags = armyTargetTags(army);
    if (tags.length) {
        var tagRow = document.createElement('div');
        tagRow.className = 'armyTargets sharedArmyTargets';
        tags.forEach(function (t) { tagRow.appendChild(buildArmyTargetChip(t, null)); });
        row.appendChild(tagRow);
    }

    var troops = document.createElement('div');
    troops.className = 'sharedArmyTroops';
    (army.troops || []).forEach(function (t) {
        if (!t || !t.unitClass) return;
        var chip = document.createElement('div');
        chip.className = 'sharedArmyTroop';
        chip.title = armyTroopLabel(t) + (t.count ? ' × ' + t.count : '');
        var pic = document.createElement('div');
        pic.style.position = 'relative';
        var img = document.createElement('img');
        img.className = 'armyTroopIcon';
        img.src = armyTroopIconUrl(t);
        img.alt = armyTroopLabel(t);
        pic.appendChild(img);
        if (t.tier) {
            var badge = document.createElement('span');
            badge.className = 'armyTierBadge';
            badge.innerText = ARMY_ROMAN[t.tier - 1] || '';
            pic.appendChild(badge);
        }
        chip.appendChild(pic);
        var c = document.createElement('div');
        c.className = 'sharedArmyCount';
        c.innerText = (t.countApprox ? '≈' : '') + (t.count || 0);
        chip.appendChild(c);
        troops.appendChild(chip);
    });
    if (!troops.childNodes.length) {
        var none = document.createElement('span');
        none.className = 'sharedArmyMeta';
        none.innerText = 'No troops set';
        troops.appendChild(none);
    }
    row.appendChild(troops);

    var champs = ARMY_CHAMP_SLOTS.map(function (s) { return army.champions ? army.champions[s] : null; }).filter(Boolean);
    if (champs.length) {
        var ch = document.createElement('div');
        ch.className = 'sharedArmyMeta';
        ch.innerText = 'Champions: ' + champs.join(', ');
        row.appendChild(ch);
    }
    return row;
}
