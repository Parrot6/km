// Your Armies — named armies templates (Phase 1).
//
// A template is a named set of up to ARMY_TEMPLATE_MAX_ARMIES armies. Each
// army holds a commander (a key into Nobles, or null), 7 troops stored as
// (unitClass, tier) pairs with counts and weapon/armor elements, plus
// champion and banner slots. Templates are the source of truth for this
// feature; the legacy per-noble ArmyComposition editor is untouched and a
// template army reaches it only through the explicit Apply action.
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
    // Rockbreakers: II/IV/VI are the tiers supplied; whether I/III/V/VII
    // exist was not stated, so this is the KNOWN set — an imported tier
    // outside it is still kept (the UI keeps out-of-set tiers selectable).
    'glyph-ram': [2, 4, 6],
    // Axemen: II–VI supplied; I and VII existence unstated — known set.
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
// only Cavalry supplied so far). Used for troop labels and for the Apply
// projection's catalog lookup.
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
    // (migrated legacy classes, review-named custom classes).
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
function armyTroopLabel(troop) {
    if (!troop || troop.unitClass == null) return 'Empty';
    var names = ARMY_TROOP_TIER_NAMES[troop.unitClass];
    if (names && troop.tier >= 1 && troop.tier <= 7 && names[troop.tier - 1]) return names[troop.tier - 1];
    var lbl = armyClassLabel(troop.unitClass);
    return troop.tier ? lbl + ' · Tier ' + ARMY_ROMAN[troop.tier - 1] : lbl;
}
// Best legacy Units-catalog name for a troop, for the Apply projection.
// Game tier names win where the catalog actually carries them; otherwise
// null (caller writes a clearly-labelled placeholder).
function armyTroopCatalogName(troop) {
    var names = ARMY_TROOP_TIER_NAMES[troop.unitClass];
    if (names && troop.tier >= 1 && troop.tier <= 7 && names[troop.tier - 1]) {
        var gameName = names[troop.tier - 1];
        if (typeof Units !== 'undefined' && Units[gameName]) return gameName;
        return null;
    }
    if (troop.unitClass && troop.unitClass.indexOf('legacy:') === 0) {
        var base = troop.unitClass.slice('legacy:'.length);
        var prefixes = { 1: 'Militia ', 2: '', 3: 'Veteran ', 4: 'Royal ' };
        var candidate = (prefixes[troop.tier] || '') + base;
        if (typeof Units !== 'undefined' && Units[candidate]) return candidate;
        if (typeof Units !== 'undefined' && Units[base]) return base;
    }
    return null;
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
        banners: { Level45: null, Level100: null }
    };
}

function loadArmyTemplates() {
    // D6: the retired SavedArmyConfigs store is dropped wherever it is
    // still lying around (local saves and pre-removal cloud blobs).
    try { localStorage.removeItem('SavedArmyConfigs'); } catch (e) { /* ignore */ }
    try {
        ArmyTemplates = localStorage['ArmyTemplates'] != undefined ? JSON.parse(localStorage['ArmyTemplates']) : {};
    } catch (e) { ArmyTemplates = {}; }
    ActiveArmyTemplate = localStorage['ActiveArmyTemplate'] != undefined ? localStorage['ActiveArmyTemplate'] : null;
    if (ActiveArmyTemplate != null && ArmyTemplates[ActiveArmyTemplate] == undefined) ActiveArmyTemplate = null;
    if (ActiveArmyTemplate == null) {
        var names = Object.keys(ArmyTemplates);
        if (names.length) ActiveArmyTemplate = names[0];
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
// Apply: project a template army into its commander's legacy
// ArmyComposition (explicit, user-initiated; elements have no home in
// the legacy model and are not projected).
// ---------------------------------------------------------------------
function applyTemplateArmyToNoble(templateName, armyIdx) {
    var template = ArmyTemplates[templateName];
    if (!template || !template.armies[armyIdx]) return false;
    var army = template.armies[armyIdx];
    if (!army.commander || typeof Nobles === 'undefined' || Nobles[army.commander] == undefined) return false;
    var key = army.commander;
    var comp = (typeof Armies !== 'undefined' && Armies[key]) ? Armies[key] : new ArmyComposition();
    for (var i = 0; i < 7; i++) {
        var slot = ARMY_TROOP_SLOTS[i];
        var troop = army.troops[i] || emptyTemplateTroop();
        var catalogName = armyTroopCatalogName(troop);
        comp[slot].Unit.Type = catalogName || (troop.unitClass ? armyTroopLabel(troop) : '-');
        comp[slot].Unit.Quantity = troop.count || 0;
    }
    for (var c = 0; c < ARMY_CHAMP_SLOTS.length; c++) {
        var cslot = ARMY_CHAMP_SLOTS[c];
        var champName = army.champions ? army.champions[cslot] : null;
        if (champName) {
            var prevLevel = comp[cslot].Champion && comp[cslot].Champion.Level ? comp[cslot].Champion.Level : 1;
            comp[cslot].Champion = { Name: champName, Level: prevLevel };
        }
    }
    if (army.banners) {
        if (army.banners.Level45) comp.Level45.Banner = { Type: army.banners.Level45.Type, Tier: army.banners.Level45.Tier };
        if (army.banners.Level100) comp.Level100.Banner = { Type: army.banners.Level100.Type, Tier: army.banners.Level100.Tier };
    }
    if (typeof Armies !== 'undefined') Armies[key] = comp;
    if (typeof updateNoblesArmy === 'function') updateNoblesArmy(key);
    return true;
}

// ---------------------------------------------------------------------
// Migration (D5): non-default per-noble ArmyCompositions are copied once
// into "Existing Armies N" templates. Nothing is deleted; the per-noble
// data itself is left exactly as it was. Idempotent via a localStorage
// flag, and migrated templates carry source: 'migrated'.
// ---------------------------------------------------------------------
function armyCompositionIsDefault(comp) {
    if (!comp) return true;
    try {
        var fresh = new ArmyComposition();
        var slots = ARMY_TROOP_SLOTS.concat(['Level45', 'Level100']);
        for (var i = 0; i < slots.length; i++) {
            var a = JSON.stringify(comp[slots[i]]);
            var b = JSON.stringify(fresh[slots[i]]);
            if (a !== b) return false;
        }
        return true;
    } catch (e) { return false; }
}
function templateArmyFromComposition(nobleKey, comp) {
    var army = emptyTemplateArmy(nobleKey + "'s Army");
    army.commander = nobleKey;
    for (var i = 0; i < 7; i++) {
        var slot = ARMY_TROOP_SLOTS[i];
        var unit = comp[slot] && comp[slot].Unit ? comp[slot].Unit : {};
        var type = unit.Type || '-';
        var tier = null, classId = null;
        if (type !== '-') {
            if (typeof Units !== 'undefined' && Units[type]) {
                tier = parseInt(Units[type].Tier, 10) || null;
                var base = type.replace(/^(Militia|Veteran|Royal|Heavy|Giant)\s+/, '');
                classId = 'legacy:' + base;
            } else {
                classId = 'legacy:' + type;
            }
        }
        army.troops[i] = {
            unitClass: classId,
            tier: tier,
            count: parseInt(unit.Quantity, 10) || 0,
            countApprox: false,
            weaponElement: null,
            armorElement: null
        };
    }
    for (var c = 0; c < ARMY_CHAMP_SLOTS.length; c++) {
        var cslot = ARMY_CHAMP_SLOTS[c];
        var champ = comp[cslot] && comp[cslot].Champion ? comp[cslot].Champion.Name : null;
        army.champions[cslot] = (champ && champ !== 'Empty' && champ !== '-') ? champ : null;
    }
    var b45 = comp.Level45 && comp.Level45.Banner ? comp.Level45.Banner : null;
    var b100 = comp.Level100 && comp.Level100.Banner ? comp.Level100.Banner : null;
    army.banners.Level45 = (b45 && b45.Type) ? { Type: b45.Type, Tier: b45.Tier } : null;
    army.banners.Level100 = (b100 && b100.Type) ? { Type: b100.Type, Tier: b100.Tier } : null;
    return army;
}
function migrateArmyCompositions() {
    if (localStorage['ArmyTemplatesMigrated'] === '1') return 0;
    var created = 0;
    try {
        if (typeof Nobles === 'undefined') return 0;
        var migratedArmies = [];
        for (var key in Nobles) {
            var comp = Nobles[key].ArmyComposition;
            if (comp && !armyCompositionIsDefault(comp)) {
                migratedArmies.push(templateArmyFromComposition(key, comp));
            }
        }
        if (migratedArmies.length) {
            var chunks = [];
            for (var i = 0; i < migratedArmies.length; i += ARMY_TEMPLATE_MAX_ARMIES) {
                chunks.push(migratedArmies.slice(i, i + ARMY_TEMPLATE_MAX_ARMIES));
            }
            var n = 1;
            chunks.forEach(function (chunk) {
                var name = 'Existing Armies ' + n;
                while (ArmyTemplates[name] != undefined) { n++; name = 'Existing Armies ' + n; }
                if (Object.keys(ArmyTemplates).length >= ARMY_TEMPLATE_MAX_TEMPLATES) return;
                ArmyTemplates[name] = {
                    name: name,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                    source: 'migrated',
                    armies: chunk
                };
                created++;
                n++;
            });
            if (ActiveArmyTemplate == null && created) ActiveArmyTemplate = Object.keys(ArmyTemplates)[0];
            saveArmyTemplates();
        }
    } finally {
        localStorage['ArmyTemplatesMigrated'] = '1';
    }
    return created;
}

// ---------------------------------------------------------------------
// Sheet UI: template bar + template army cards.
// ---------------------------------------------------------------------
function initializeArmyTemplates() {
    loadArmyTemplates();
    migrateArmyCompositions();
    renderArmyTemplateBar();
    renderArmyTemplateCards();
}

function renderArmyTemplateBar() {
    var bar = document.getElementById('armyTemplateBar');
    if (!bar) return;
    bar.innerHTML = '';
    var label = document.createElement('span');
    label.className = 'col-auto my-auto pe-1';
    label.style.color = 'white';
    label.innerText = 'Template:';
    bar.appendChild(label);

    var select = document.createElement('select');
    select.id = 'armyTemplateSelect';
    select.className = 'col-auto';
    var names = Object.keys(ArmyTemplates);
    if (!names.length) {
        var opt = document.createElement('option');
        opt.value = '';
        opt.innerText = '(none yet)';
        select.appendChild(opt);
        select.disabled = true;
    }
    names.forEach(function (name) {
        var opt = document.createElement('option');
        opt.value = name;
        opt.innerText = name;
        select.appendChild(opt);
    });
    if (ActiveArmyTemplate) select.value = ActiveArmyTemplate;
    select.onchange = function (e) {
        ActiveArmyTemplate = e.target.value || null;
        saveArmyTemplates();
        renderArmyTemplateCards();
    };
    bar.appendChild(select);

    function barButton(text, fn, disabled) {
        var b = document.createElement('button');
        b.className = 'col-auto ms-1';
        b.innerText = text;
        b.disabled = !!disabled;
        b.onclick = fn;
        bar.appendChild(b);
        return b;
    }
    barButton('New', function () {
        var name = prompt('Name the new armies template:');
        if (name == null) return;
        if (createArmyTemplate(name, 'manual')) { renderArmyTemplateBar(); renderArmyTemplateCards(); }
    });
    barButton('Rename', function () {
        if (!ActiveArmyTemplate) return;
        var name = prompt('Rename template:', ActiveArmyTemplate);
        if (name == null) return;
        if (renameArmyTemplate(ActiveArmyTemplate, name)) { renderArmyTemplateBar(); renderArmyTemplateCards(); }
    }, !ActiveArmyTemplate);
    barButton('Delete', function () {
        if (!ActiveArmyTemplate) return;
        if (!confirm('Delete the template "' + ActiveArmyTemplate + '"? This cannot be undone.')) return;
        deleteArmyTemplate(ActiveArmyTemplate);
        renderArmyTemplateBar();
        renderArmyTemplateCards();
    }, !ActiveArmyTemplate);
    barButton('Import Screenshot', function () {
        if (typeof showArmyImport === 'function') showArmyImport();
    });
    barButton('Add Army', function () {
        var t = activeArmyTemplate();
        if (!t) { alert('Create a template first.'); return; }
        if (t.armies.length >= ARMY_TEMPLATE_MAX_ARMIES) { alert('A template holds at most ' + ARMY_TEMPLATE_MAX_ARMIES + ' armies.'); return; }
        t.armies.push(emptyTemplateArmy('Army ' + (t.armies.length + 1)));
        t.updatedAt = Date.now();
        saveArmyTemplates();
        renderArmyTemplateCards();
    }, !ActiveArmyTemplate);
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
    var template = activeArmyTemplate();
    if (!template) {
        var empty = document.createElement('div');
        empty.className = 'col-12 text-center my-2';
        empty.style.color = 'white';
        empty.innerText = 'No armies template yet. Create one with New, or Import Screenshot from the game\'s armies list.';
        holder.appendChild(empty);
        return;
    }
    template.armies.forEach(function (army, armyIdx) {
        holder.appendChild(buildTemplateArmyCard(template, army, armyIdx));
    });
}

function buildTemplateArmyCard(template, army, armyIdx) {
    var tname = template.name;
    var wrap = document.createElement('div');
    wrap.className = 'col-12 col-xl-6 mx-auto px-2';
    var card = document.createElement('div');
    card.className = 'armyCard mx-1';
    card.setAttribute('data-template-army', armyIdx);

    // Title row: army name + commander + power + remove
    var titleRow = document.createElement('div');
    titleRow.className = 'row pb-2 armyCardTitle';
    var nameInput = document.createElement('input');
    nameInput.className = 'col mx-2 armyTemplateArmyName';
    nameInput.value = army.name || '';
    nameInput.onchange = function (e) {
        army.name = e.target.value;
        template.updatedAt = Date.now();
        saveArmyTemplates();
    };
    titleRow.appendChild(nameInput);
    if (army.power) {
        var power = document.createElement('span');
        power.className = 'col-auto my-auto pe-2';
        power.style.color = 'white';
        power.innerText = '⚔ ' + army.power;
        titleRow.appendChild(power);
    }
    var removeBtn = document.createElement('button');
    removeBtn.className = 'col-auto deleteBtn me-2';
    removeBtn.innerText = 'X';
    removeBtn.title = 'Remove this army from the template';
    removeBtn.onclick = function () {
        if (!confirm('Remove "' + army.name + '" from this template?')) return;
        template.armies.splice(armyIdx, 1);
        template.updatedAt = Date.now();
        saveArmyTemplates();
        renderArmyTemplateCards();
    };
    titleRow.appendChild(removeBtn);
    card.appendChild(titleRow);

    // Commander row
    var cmdRow = document.createElement('div');
    cmdRow.className = 'row px-2 pb-1';
    var cmdLabel = document.createElement('span');
    cmdLabel.className = 'col-auto my-auto';
    cmdLabel.style.color = 'white';
    cmdLabel.innerText = 'Commander:';
    cmdRow.appendChild(cmdLabel);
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
    cmdSelect.onchange = function (e) {
        army.commander = e.target.value || null;
        template.updatedAt = Date.now();
        saveArmyTemplates();
        renderArmyTemplateCards();
    };
    cmdRow.appendChild(cmdSelect);
    if (army.commander) {
        var applyBtn = document.createElement('button');
        applyBtn.className = 'col-auto ms-1 armyCardButton';
        applyBtn.innerText = "Apply to " + army.commander + "'s army card";
        applyBtn.onclick = function () {
            if (applyTemplateArmyToNoble(tname, armyIdx)) {
                if (typeof initializeArmyScreen === 'function') initializeArmyScreen();
            }
        };
        cmdRow.appendChild(applyBtn);
    }
    card.appendChild(cmdRow);

    // Troops
    var troopsHolder = document.createElement('div');
    troopsHolder.className = 'px-2';
    army.troops.forEach(function (troop, ti) {
        troopsHolder.appendChild(buildTemplateTroopRow(template, army, troop, ti));
    });
    card.appendChild(troopsHolder);

    // Champions
    var champRow = document.createElement('div');
    champRow.className = 'row px-2 pt-1 justify-content-around';
    ARMY_CHAMP_SLOTS.forEach(function (slot) {
        champRow.appendChild(buildTemplateChampSlot(template, armyIdx, army, slot));
    });
    card.appendChild(champRow);

    // Banners
    var bannerRow = document.createElement('div');
    bannerRow.className = 'row px-2 pb-2';
    ['Level45', 'Level100'].forEach(function (bslot) {
        var lbl = document.createElement('span');
        lbl.className = 'col-auto my-auto';
        lbl.style.color = 'white';
        lbl.innerText = bslot === 'Level45' ? 'Banner:' : 'Banner 2:';
        bannerRow.appendChild(lbl);
        var sel = document.createElement('select');
        sel.className = 'col';
        var bo = document.createElement('option');
        bo.value = '';
        bo.innerText = '(none)';
        sel.appendChild(bo);
        if (typeof Banners !== 'undefined') {
            for (var bkey in Banners) {
                var opt = document.createElement('option');
                opt.value = bkey;
                opt.innerText = bkey;
                sel.appendChild(opt);
            }
        }
        sel.value = army.banners && army.banners[bslot] ? army.banners[bslot].Type : '';
        sel.onchange = function (e) {
            if (!army.banners) army.banners = { Level45: null, Level100: null };
            army.banners[bslot] = e.target.value ? { Type: e.target.value, Tier: Banners[e.target.value].Tier } : null;
            template.updatedAt = Date.now();
            saveArmyTemplates();
        };
        bannerRow.appendChild(sel);
    });
    card.appendChild(bannerRow);

    wrap.appendChild(card);
    return wrap;
}

function buildTemplateTroopRow(template, army, troop, ti) {
    var row = document.createElement('div');
    row.className = 'row armyCardBattalionHolder mb-1 px-1';
    var icon = buildArmyTroopIcon(troop);
    row.appendChild(icon);
    function refreshIcon() {
        icon.src = armyTroopIconUrl(troop);
        icon.title = armyTroopLabel(troop);
        icon.alt = armyTroopLabel(troop);
    }
    var classSel = document.createElement('select');
    classSel.className = 'col-3 armyCardBattalion';
    fillSelect(classSel, [{ v: '', label: 'Empty' }].concat(armyClassOptions(troop.unitClass).map(function (c) { return { v: c.id, label: c.label }; })), troop.unitClass || '');
    classSel.onchange = function (e) {
        troop.unitClass = e.target.value || null;
        template.updatedAt = Date.now();
        saveArmyTemplates();
        fillTierOptions();
        refreshIcon();
    };
    row.appendChild(classSel);

    var tierSel = document.createElement('select');
    tierSel.className = 'col-2 armyCardBattalion';
    function fillTierOptions() {
        // Only the tiers the troop's class actually has (e.g. no tier 1
        // Crossbowmen); a stored tier outside the set stays selectable.
        var tierOpts = [{ v: '', label: '—' }];
        var tiers = armyClassTiers(troop.unitClass);
        if (troop.tier && tiers.indexOf(troop.tier) < 0) tiers = tiers.concat([troop.tier]).sort();
        tiers.forEach(function (t) { tierOpts.push({ v: String(t), label: ARMY_ROMAN[t - 1] }); });
        fillSelect(tierSel, tierOpts, troop.tier ? String(troop.tier) : '');
    }
    fillTierOptions();
    tierSel.onchange = function (e) {
        troop.tier = e.target.value ? parseInt(e.target.value, 10) : null;
        template.updatedAt = Date.now();
        saveArmyTemplates();
        refreshIcon();
    };
    row.appendChild(tierSel);

    var count = document.createElement('input');
    count.type = 'number';
    count.min = '0';
    count.className = 'col-2 armyCardBattalionInput text-center';
    count.value = troop.count || 0;
    count.title = troop.countApprox ? 'Approximate (from the list view)' : '';
    count.oninput = function (e) {
        troop.count = parseInt(e.target.value, 10) || 0;
        troop.countApprox = false;
        template.updatedAt = Date.now();
        saveArmyTemplates();
    };
    row.appendChild(count);
    if (troop.countApprox) {
        var approx = document.createElement('span');
        approx.className = 'col-auto my-auto px-0';
        approx.style.color = 'white';
        approx.innerText = '≈';
        row.appendChild(approx);
    }

    var wSel = document.createElement('select');
    wSel.className = 'col armyCardBattalion';
    wSel.title = 'Weapon element';
    fillSelect(wSel, elementSelectOptions(troop.weaponElement, true).map(function (o) { return { v: o.v, label: o.v === '' ? '—' : '⚔ ' + o.label }; }), troop.weaponElement);
    wSel.onchange = function (e) {
        troop.weaponElement = e.target.value || null;
        template.updatedAt = Date.now();
        saveArmyTemplates();
    };
    row.appendChild(wSel);

    var aSel = document.createElement('select');
    aSel.className = 'col armyCardBattalion';
    aSel.title = 'Armor element';
    fillSelect(aSel, elementSelectOptions(troop.armorElement, true).map(function (o) { return { v: o.v, label: o.v === '' ? '—' : '🛡 ' + o.label }; }), troop.armorElement);
    aSel.onchange = function (e) {
        troop.armorElement = e.target.value || null;
        template.updatedAt = Date.now();
        saveArmyTemplates();
    };
    row.appendChild(aSel);
    return row;
}

function buildTemplateChampSlot(template, armyIdx, army, slot) {
    var holder = document.createElement('div');
    holder.className = 'col-3 text-center px-0';
    var champName = army.champions ? army.champions[slot] : null;
    var img = document.createElement('img');
    img.className = 'armyChampImage ' + ((typeof Champions !== 'undefined' && champName && Champions[champName]) ? Champions[champName].Rarity : 't0');
    img.src = (typeof Champions !== 'undefined' && champName && Champions[champName]) ? Champions[champName].Url : 'assets/Images/empty_champ.png';
    img.setAttribute('data-id', champName || 'Empty');
    img.onclick = function () {
        openTemplateChampPicker(template.name, armyIdx, slot);
    };
    holder.appendChild(img);
    var sel = document.createElement('select');
    sel.className = 'col-12 champCardSelect text-center';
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
        var res = setTemplateChampion(template.name, armyIdx, slot, e.target.value || null);
        if (res === 'cancelled') { renderArmyTemplateCards(); return; }
        renderArmyTemplateCards();
    };
    holder.appendChild(sel);
    return holder;
}

// Champion picker for template slots: same container and look as the
// legacy picker, but the write goes through the template uniqueness rule.
function openTemplateChampPicker(templateName, armyIdx, slot) {
    var container = document.getElementById('champPickerContainer');
    if (!container) return;
    container.innerHTML = '';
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

    function pickerImg(name, url, rarity) {
        var img = document.createElement('img');
        img.src = url;
        img.setAttribute('data-id', name);
        img.className = 'champPickerImage ' + rarity;
        img.onclick = function () {
            setTemplateChampion(templateName, armyIdx, slot, name === 'Empty' ? null : name);
            hideChampPicker();
            renderArmyTemplateCards();
        };
        return img;
    }
    container.appendChild(pickerImg('Empty', 'assets/Images/empty_champ.png', 't0'));
    if (typeof Champions !== 'undefined') {
        for (var champ in Champions) {
            container.appendChild(pickerImg(champ, Champions[champ].Url, Champions[champ].Rarity || 't0'));
        }
    }
    container.style.display = 'block';
}
