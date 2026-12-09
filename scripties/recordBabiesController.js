// Record Babies — standalone sheet (Tools > Record Babies, in the menu's
// "Other" section). Re-added 2026-12-08 at Matthew's order as its own
// sheet instead of the old Nursery popup.
//
// Parents: the sheet's Breeder 1 / Breeder 2 ARE the Nursery's
// SelectedXX / SelectedXY, chosen through the Nursery's own breeder
// picker (openBreederPicker — same popup, same alliance pool control).
// No parallel picker exists.
//
// Baby: the baby's inherited traits, each with its rarity — Normal /
// Impressive / Exceptional / Legendary / Mythical. No baby quality and
// no quality-bonus inputs (Matthew: not wanted).
//
// Records persist in localStorage['RecordedBabies'] (a JSON array) and
// ride the cloud sync settings group (kmSync settings.keys), so a saved
// record uploads automatically on the normal sync cycle. Each record
// carries a stable id + ts; kmSync merges the list per record on apply,
// so two devices' records union instead of overwriting, and a deletion
// (a tombstone record state) propagates the same way.

var RecordedBabyRarities = ['Normal', 'Impressive', 'Exceptional', 'Legendary', 'Mythical'];
var recordBabyDraftTraits = [];

function loadRecordedBabies() {
    try {
        var parsed = JSON.parse(localStorage['RecordedBabies'] || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function storeRecordedBabies(list) {
    localStorage['RecordedBabies'] = JSON.stringify(list);
    // The key rides the settings sync group; notifyDirty is what makes
    // the upload automatic (debounced flush, no manual step).
    if (window.kmSync && typeof kmSync.notifyDirty === 'function') kmSync.notifyDirty();
}

function visibleRecordedBabies() {
    return loadRecordedBabies().filter(function (r) { return r && !r.deleted; });
}

function recordedBabyNewId() {
    return 'rb-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 0xffffffff).toString(36);
}

function recordBabyEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

// ---- sheet lifecycle ------------------------------------------------

function initializeRecordedBabies() {
    populateRecordBabyTraitNames();
    renderRecordBabyParents();
    renderRecordBabyDraftTraits();
    renderRecordedBabiesList();
}

// Called from kmSync when a settings doc carrying RecordedBabies is
// applied (same refresh-hook pattern as ChampionInventory): the merged
// list is already in localStorage; just re-render if the sheet exists.
function refreshRecordedBabiesFromSync() {
    if (!document.getElementById('recordBabies')) return;
    renderRecordBabyParents();
    renderRecordedBabiesList();
}

// ---- parents (Nursery picker) ---------------------------------------

function openRecordBabyPicker(slot) {
    // The exact Nursery mechanism: same popup, same pool behaviour.
    openBreederPicker(slot);
}

// Hook called by nurseryController's pick functions after a pick lands,
// so an open Record Babies sheet re-renders its parent slots at once.
function onBreederPickerPicked(slot) {
    if (!document.getElementById('recordBabies')) return;
    renderRecordBabyParents();
}

function renderRecordBabyParents() {
    renderRecordBabyParent('recordBabyBreeder1', typeof SelectedXX !== 'undefined' ? SelectedXX : null);
    renderRecordBabyParent('recordBabyBreeder2', typeof SelectedXY !== 'undefined' ? SelectedXY : null);
}

function renderRecordBabyParent(holderId, noble) {
    var holder = document.getElementById(holderId);
    if (!holder) return;
    holder.innerHTML = '';
    if (!noble) {
        var empty = document.createElement('div');
        empty.className = 'recordBabyNoBreeder';
        empty.textContent = 'No breeder selected yet.';
        holder.appendChild(empty);
        return;
    }
    var card = document.createElement('div');
    holder.appendChild(card);
    noble.copy().DrawNoble(card, true);
}

// ---- baby trait editor ----------------------------------------------

function recordBabyTraitNames() {
    var seen = {};
    var names = [];
    if (typeof TraitList !== 'undefined') {
        Object.keys(TraitList).forEach(function (id) {
            var t = TraitList[id];
            if (t && t.Name && !seen[t.Name]) {
                seen[t.Name] = true;
                names.push(t.Name);
            }
        });
    }
    names.sort();
    return names;
}

function populateRecordBabyTraitNames() {
    var select = document.getElementById('recordBabyTraitName');
    if (!select || select.options.length) return;
    recordBabyTraitNames().forEach(function (name) {
        var opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        select.appendChild(opt);
    });
}

function addRecordBabyTrait() {
    var nameEl = document.getElementById('recordBabyTraitName');
    var rarityEl = document.getElementById('recordBabyTraitRarity');
    if (!nameEl || !rarityEl) return;
    var name = nameEl.value;
    var rarity = rarityEl.value;
    if (!name) return;
    // A noble can never hold the same trait at the same rarity twice;
    // the same trait at a different rarity is a different entry.
    var dupe = recordBabyDraftTraits.some(function (t) { return t.name === name && t.rarity === rarity; });
    if (dupe) return;
    recordBabyDraftTraits.push({ name: name, rarity: rarity });
    renderRecordBabyDraftTraits();
}

function removeRecordBabyTrait(index) {
    recordBabyDraftTraits.splice(index, 1);
    renderRecordBabyDraftTraits();
}

function renderRecordBabyDraftTraits() {
    var holder = document.getElementById('recordBabyDraftTraits');
    if (!holder) return;
    holder.innerHTML = '';
    if (!recordBabyDraftTraits.length) {
        holder.innerHTML = '<div class="recordBabyHint">No traits added yet — a baby with no inherited traits can be saved too.</div>';
        return;
    }
    recordBabyDraftTraits.forEach(function (t, i) {
        var chip = document.createElement('span');
        chip.className = 'recordBabyTraitChip';
        var label = document.createElement('span');
        label.className = t.rarity.toLowerCase();
        label.textContent = t.name + ' ' + t.rarity;
        chip.appendChild(label);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'recordBabyTraitRemove';
        btn.textContent = 'X';
        btn.onclick = function () { removeRecordBabyTrait(i); };
        chip.appendChild(btn);
        holder.appendChild(chip);
    });
}

// ---- save / delete ----------------------------------------------------

function recordBabyParentSnapshot(noble) {
    if (!noble) return null;
    var traits = [];
    try { traits = noble.GetTraitIdArray() || []; } catch (e) { traits = []; }
    return {
        name: noble.Name || '',
        uuid: noble.UUID || null,
        traits: traits
    };
}

function saveRecordedBaby() {
    var xx = typeof SelectedXX !== 'undefined' ? SelectedXX : null;
    var xy = typeof SelectedXY !== 'undefined' ? SelectedXY : null;
    if (!xx || !xy) {
        alert('Select Breeder 1 and Breeder 2 first.');
        return;
    }
    var now = Date.now();
    var record = {
        id: recordedBabyNewId(),
        ts: now,
        date: new Date(now).toISOString(),
        breeder1: recordBabyParentSnapshot(xx),
        breeder2: recordBabyParentSnapshot(xy),
        traits: recordBabyDraftTraits.map(function (t) { return { name: t.name, rarity: t.rarity }; })
    };
    var list = loadRecordedBabies();
    list.push(record);
    storeRecordedBabies(list);
    recordBabyDraftTraits = [];
    renderRecordBabyDraftTraits();
    renderRecordedBabiesList();
}

function deleteRecordedBaby(id) {
    var list = loadRecordedBabies();
    var changed = false;
    list.forEach(function (r) {
        if (r && r.id === id && !r.deleted) {
            // Tombstone, don't drop: the deletion has to travel through
            // sync or another device would resurrect the record.
            r.deleted = true;
            r.ts = Date.now();
            changed = true;
        }
    });
    if (changed) {
        storeRecordedBabies(list);
        renderRecordedBabiesList();
    }
}

// ---- records list -----------------------------------------------------

function renderRecordedBabiesList() {
    var holder = document.getElementById('recordBabyRecordsList');
    if (!holder) return;
    holder.innerHTML = '';
    var records = visibleRecordedBabies().slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    if (!records.length) {
        holder.innerHTML = '<div class="recordBabyHint">No babies recorded yet.</div>';
        return;
    }
    records.forEach(function (r) {
        var row = document.createElement('div');
        row.className = 'recordBabyRecordRow';
        var head = document.createElement('div');
        head.className = 'recordBabyRecordHead';
        var when = r.date ? new Date(r.date) : new Date(r.ts || 0);
        head.textContent = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
            + ' — ' + (r.breeder1 ? r.breeder1.name : '?') + ' + ' + (r.breeder2 ? r.breeder2.name : '?');
        row.appendChild(head);
        var traits = document.createElement('div');
        if (r.traits && r.traits.length) {
            r.traits.forEach(function (t) {
                var chip = document.createElement('span');
                chip.className = 'recordBabyTraitChip ' + String(t.rarity || '').toLowerCase();
                chip.textContent = t.name + ' ' + t.rarity;
                traits.appendChild(chip);
            });
        } else {
            traits.innerHTML = '<span class="recordBabyHint">No inherited traits</span>';
        }
        row.appendChild(traits);
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'deleteBtn recordBabyDelete';
        del.textContent = 'Delete';
        del.onclick = function () { deleteRecordedBaby(r.id); };
        row.appendChild(del);
        holder.appendChild(row);
    });
}

// ---- CSV export ---------------------------------------------------------

function recordBabyCsvCell(value) {
    var s = value == null ? '' : String(value);
    return '"' + s.replace(/"/g, '""') + '"';
}

// All records, one CSV, in the historical record_babies column spirit:
// parents (with their trait id arrays, like the old XX / XY columns),
// then the baby's traits as "NameRarity" ids plus per-rarity counts.
function buildRecordedBabiesCsv() {
    var records = visibleRecordedBabies().slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    var header = ['Id', 'Date', 'Breeder1', 'Breeder2', 'Breeder1Traits', 'Breeder2Traits',
        'BabyTraits', 'Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'];
    var lines = [header.map(recordBabyCsvCell).join(',')];
    records.forEach(function (r, i) {
        var counts = { Mythical: 0, Legendary: 0, Exceptional: 0, Impressive: 0, Normal: 0 };
        var babyTraits = (r.traits || []).map(function (t) {
            if (counts[t.rarity] !== undefined) counts[t.rarity]++;
            return t.name + t.rarity;
        });
        var row = [
            i + 1,
            r.date || '',
            r.breeder1 ? r.breeder1.name : '',
            r.breeder2 ? r.breeder2.name : '',
            JSON.stringify(r.breeder1 ? (r.breeder1.traits || []) : []),
            JSON.stringify(r.breeder2 ? (r.breeder2.traits || []) : []),
            JSON.stringify(babyTraits),
            counts.Mythical, counts.Legendary, counts.Exceptional, counts.Impressive, counts.Normal
        ];
        lines.push(row.map(recordBabyCsvCell).join(','));
    });
    return lines.join('\n');
}

function exportRecordedBabiesCsv() {
    download(buildRecordedBabiesCsv(), 'record_babies');
}
