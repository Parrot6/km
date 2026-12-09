// Record Babies — standalone sheet (Tools > Record Babies, in the menu's
// "Other" section). Re-added 2026-12-08 at Matthew's order as its own
// sheet instead of the old Nursery popup.
//
// Parents: the sheet's Breeder 1 / Breeder 2 are its own instance of
// the shared breeder-pair control — same slots, swap buttons and
// breeder picker popup (with the alliance pool control) as the
// Nursery, but independent state: this pair is NOT the Nursery's
// SelectedXX / SelectedXY, and neither pair's picks affect the other.
// The pair is remembered across reloads (localStorage, by uuid).
//
// Baby: how many inherited traits it got at each rarity — Normal /
// Impressive / Exceptional / Legendary / Mythical — as count inputs,
// like the old form (and the record_babies table's own shape). No baby
// quality and no quality-bonus inputs (Matthew: not wanted).
//
// Records live ONLY in the server record_babies table (Matthew's call,
// 2026-12-08: not on the profile / cloud-sync side). Saving a record
// posts it automatically to the /KM/recordBaby endpoint — no toggle,
// no manual step. The list on this device is a local outbox + history
// (localStorage['RecordedBabies'], never synced): a record whose post
// has not landed yet is retried when the sheet opens and when the app
// comes back online / to the foreground.

var RecordedBabyRarities = ['Normal', 'Impressive', 'Exceptional', 'Legendary', 'Mythical'];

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
    // Restore the remembered pair first (it renders the slots itself);
    // renderRecordBabyParents below covers the nothing-remembered case.
    restoreRecordBabyPair();
    renderRecordBabyParents();
    renderRecordedBabiesList();
    // Opening the sheet is one of the outbox retry triggers.
    flushRecordBabyOutbox();
}

// ---- parents (shared breeder-pair control) ---------------------------
// This sheet's pair is its OWN instance of the shared breeder-pair
// control (nurseryController.js): same slots, same swap buttons, same
// picker popup and pool control — but private state. It does NOT use
// the Nursery's SelectedXX / SelectedXY: picking or swapping here
// never touches the Nursery pair, and vice versa.

var RecordBabyPairState = { XX: null, XY: null };
var RecordBabyPairControl = {
    showNotes: false,
    get: function (slot) { return RecordBabyPairState[slot]; },
    set: function (slot, noble) { RecordBabyPairState[slot] = noble; persistRecordBabyPair(); },
    onPicked: function () { renderRecordBabyParents(); }
};

// ---- pair persistence -------------------------------------------------
// The sheet remembers its pair across reloads and app restarts: the
// two slots' noble uuids live in localStorage['RecordBabyPair']. A
// borrowed (alliance) breeder also keeps its descriptor — the same
// shape saveState persists for the Nursery pair — so it can be
// re-fetched from the pool on load. This is the sheet's OWN pair only:
// the Nursery's SelectedXX / SelectedXY persistence is untouched.
var RecordBabyPairStorageKey = 'RecordBabyPair';

function persistRecordBabyPair() {
    var stored = { XX: null, XY: null };
    ['XX', 'XY'].forEach(function (slot) {
        var noble = RecordBabyPairState[slot];
        if (noble && noble.UUID) {
            stored[slot] = { uuid: noble.UUID };
            if (noble.AllianceBorrowed) stored[slot].borrowed = noble.AllianceBorrowed;
        }
    });
    try { localStorage[RecordBabyPairStorageKey] = JSON.stringify(stored); } catch (e) { /* storage unavailable — the pair just won't persist */ }
}

function readRecordBabyPairStorage() {
    try {
        var stored = JSON.parse(localStorage[RecordBabyPairStorageKey] || 'null');
        return (stored && typeof stored === 'object') ? stored : null;
    } catch (e) {
        return null;
    }
}

function findLocalNobleByUuid(uuid) {
    if (!uuid || typeof Nobles === 'undefined') return null;
    for (var name in Nobles) {
        if (Nobles[name] && Nobles[name].UUID === uuid) return Nobles[name];
    }
    return null;
}

// Forget one remembered slot (its noble is definitively gone), leaving
// the other slot's memory untouched.
function forgetRecordBabyPairSlot(slot, uuid) {
    var stored = readRecordBabyPairStorage();
    if (stored && stored[slot] && stored[slot].uuid === uuid) {
        stored[slot] = null;
        try { localStorage[RecordBabyPairStorageKey] = JSON.stringify(stored); } catch (e) { /* ignore */ }
    }
}

function restoreRecordBabyPair() {
    var stored = readRecordBabyPairStorage();
    if (!stored) return;
    ['XX', 'XY'].forEach(function (slot) {
        var entry = stored[slot];
        if (!entry || !entry.uuid) return;
        if (RecordBabyPairState[slot]) return; // a pick this session already filled it
        if (entry.borrowed) {
            restoreRecordBabyBorrowed(slot, entry);
            return;
        }
        var noble = findLocalNobleByUuid(entry.uuid);
        if (noble) {
            RecordBabyPairState[slot] = noble;
        } else {
            // The remembered noble no longer exists on this device —
            // clear just this slot (state and memory), keep the other.
            forgetRecordBabyPairSlot(slot, entry.uuid);
        }
    });
    renderRecordBabyParents();
}

// A remembered borrowed breeder is re-fetched from its alliance pool,
// mirroring the Nursery's restoreBorrowed. A pool that loads without
// the noble means it is gone for good (forget the slot); a load that
// fails (offline, portal off) leaves the memory in place to retry on
// a later open.
var recordBabyBorrowedRestoreInFlight = {};
function restoreRecordBabyBorrowed(slot, entry) {
    if (recordBabyBorrowedRestoreInFlight[slot]) return;
    var descriptor = entry.borrowed;
    if (!descriptor || !descriptor.alliance_id || !window.AlliancePortal
        || typeof AlliancePortal.ensurePool !== 'function' || typeof AlliancePortal.ensureMine !== 'function') {
        return;
    }
    recordBabyBorrowedRestoreInFlight[slot] = true;
    var chain = (typeof AlliancePortal.probe === 'function') ? AlliancePortal.probe() : Promise.resolve(true);
    chain.then(function (enabled) {
        if (!enabled) throw new Error('alliance portal off');
        return AlliancePortal.ensureMine();
    }).then(function () {
        return AlliancePortal.ensurePool(descriptor.alliance_id, true);
    }).then(function (pool) {
        delete recordBabyBorrowedRestoreInFlight[slot];
        if (RecordBabyPairState[slot]) return; // picked someone else meanwhile
        var found = null;
        (pool.list || []).forEach(function (n) { if (n.UUID === entry.uuid) found = n; });
        if (found) {
            found.AllianceBorrowed = {
                source: 'alliance',
                alliance_id: descriptor.alliance_id,
                uuid: descriptor.uuid,
                owner_display_name: descriptor.owner_display_name || found.AllianceOwner || ''
            };
            RecordBabyPairState[slot] = found;
            renderRecordBabyParents();
        } else {
            forgetRecordBabyPairSlot(slot, entry.uuid);
            renderRecordBabyParents();
        }
    }).catch(function () {
        delete recordBabyBorrowedRestoreInFlight[slot];
    });
}

function renderRecordBabyParents() {
    if (typeof renderBreederPairSlot !== 'function') return;
    renderBreederPairSlot(RecordBabyPairControl, 'XX', document.getElementById('recordBabyBreeder1'));
    renderBreederPairSlot(RecordBabyPairControl, 'XY', document.getElementById('recordBabyBreeder2'));
}

// The pair swap: Breeder 1 and Breeder 2 exchange places (this
// instance only).
function swapRecordBabyPair() {
    var tmp = RecordBabyPairState.XX;
    RecordBabyPairState.XX = RecordBabyPairState.XY;
    RecordBabyPairState.XY = tmp;
    persistRecordBabyPair();
    renderRecordBabyParents();
}

// ---- baby trait counts (the old form's shape) -------------------------
// The baby's inherited traits are recorded as a count per rarity —
// Normal / Impressive / Exceptional / Legendary / Mythical — exactly
// the record_babies table's columns. No individual trait picking.

function recordBabyCountInput(rarity) {
    return document.getElementById('recordBabyCount' + rarity);
}

function readRecordBabyCounts() {
    var counts = {};
    RecordedBabyRarities.forEach(function (rarity) {
        var el = recordBabyCountInput(rarity);
        var n = el ? parseInt(el.value, 10) : 0;
        counts[rarity] = (isNaN(n) || n < 0) ? 0 : n;
    });
    return counts;
}

// The quick buttons on each rarity row: +1 / +2 / +3 add to that
// row's count (never below zero), and the 0 button resets the row.
function addRecordBabyCount(rarity, amount) {
    var el = recordBabyCountInput(rarity);
    if (!el) return;
    var n = parseInt(el.value, 10);
    if (isNaN(n) || n < 0) n = 0;
    el.value = String(n + amount);
}

function resetRecordBabyCount(rarity) {
    var el = recordBabyCountInput(rarity);
    if (el) el.value = '0';
}

function resetRecordBabyCounts() {
    RecordedBabyRarities.forEach(function (rarity) {
        var el = recordBabyCountInput(rarity);
        if (el) el.value = '0';
    });
}

// A record's counts: stored directly on new records; records saved by
// the short-lived trait-list form (v1.313) carry a traits array
// instead — derive their counts so they list, export and post the
// same way.
function recordBabyCountsOf(record) {
    var counts = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    if (record.counts) {
        RecordedBabyRarities.forEach(function (rarity) {
            var n = parseInt(record.counts[rarity], 10);
            counts[rarity] = isNaN(n) ? 0 : n;
        });
    } else if (Array.isArray(record.traits)) {
        record.traits.forEach(function (t) {
            if (t && counts[t.rarity] !== undefined) counts[t.rarity]++;
        });
    }
    return counts;
}

function recordBabyCountsText(record) {
    var counts = recordBabyCountsOf(record);
    var parts = [];
    ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'].forEach(function (rarity) {
        if (counts[rarity] > 0) parts.push(rarity + ' ' + counts[rarity]);
    });
    return parts.length ? parts.join(' · ') : 'No inherited traits';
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
    var xx = RecordBabyPairState.XX;
    var xy = RecordBabyPairState.XY;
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
        counts: readRecordBabyCounts(),
        sent: false
    };
    var list = loadRecordedBabies();
    list.push(record);
    storeRecordedBabies(list);
    resetRecordBabyCounts();
    // A new save is the most recent record — jump back to page 1.
    RecordBabyPage = 1;
    renderRecordedBabiesList();
    // Auto-post to the record_babies table (no toggle). On failure the
    // record stays in the outbox and the retry triggers pick it up.
    flushRecordBabyOutbox();
}

function deleteRecordedBaby(id) {
    // Local list only: the server table is append-only history, and the
    // local list no longer syncs anywhere, so a delete is a plain drop.
    var list = loadRecordedBabies();
    var kept = list.filter(function (r) { return !r || r.id !== id; });
    if (kept.length !== list.length) {
        storeRecordedBabies(kept);
        renderRecordedBabiesList();
    }
}

// ---- outbox: auto-post to the record_babies table ---------------------

// The endpoint's historical field shape (the old Nursery form's post):
// XX / XY are the parents' trait id arrays as JSON strings, the rarity
// fields are counts of the BABY's inherited traits at that rarity, and
// player_name attributes the row. No Quality / ParentTier — the form
// has no such inputs and the endpoint doesn't require them.
function recordBabyPostPayload(record) {
    var counts = recordBabyCountsOf(record);
    var payload = {
        XX: JSON.stringify(record.breeder1 ? (record.breeder1.traits || []) : []),
        XY: JSON.stringify(record.breeder2 ? (record.breeder2.traits || []) : []),
        Legendary: counts.Legendary,
        Exceptional: counts.Exceptional,
        Impressive: counts.Impressive,
        Normal: counts.Normal,
        Mythical: counts.Mythical
    };
    // The player name lives in the Settings input (saveState mirrors it
    // into localStorage from there) — read the input first, like the
    // old form and the online screens do, stored value as fallback.
    var playerName = '';
    try {
        var nameInput = document.getElementById('playerNameInput');
        playerName = (nameInput && nameInput.value) || localStorage.getItem('playerNameInput') || '';
    } catch (e) { playerName = ''; }
    if (playerName) payload.player_name = playerName;
    return payload;
}

// Success is the endpoint's real answer only: HTTP 2xx with the JSON
// {"ok":true} body (or the legacy bare "1"). The host's WebShield bot
// check answers some requests with an HTML splash at HTTP 200 — that
// is NOT a success, and neither is a network failure; the record stays
// unsent in both cases.
//
// The splash test is the BODY, never the content type: the endpoint
// returns its JSON as a plain string, which the framework serves as
// text/html — a content-type veto marks every real success a failure
// (the v1.314 "Not uploaded yet" bug: the insert landed every time and
// the record still never flipped to sent). A splash is an HTML
// document, so a body that is or starts as markup is the splash test.
function recordBabyResponseIsSuccess(res, text) {
    if (!res || !res.ok) return false;
    var trimmed = (text || '').trim();
    if (!trimmed || trimmed.charAt(0) === '<') return false;
    try {
        var json = JSON.parse(trimmed);
        return !!(json && json.ok === true);
    } catch (e) {
        return trimmed === '1';
    }
}

var recordBabyFlushInFlight = false;

function flushRecordBabyOutbox() {
    if (recordBabyFlushInFlight) return;
    var pending = visibleRecordedBabies().filter(function (r) { return r.sent !== true; });
    if (!pending.length) return;
    if (typeof fetch !== 'function' || typeof ApiUrl !== 'function') return;
    recordBabyFlushInFlight = true;
    var chain = Promise.resolve();
    pending.forEach(function (record) {
        chain = chain.then(function () {
            var body = new URLSearchParams();
            var payload = recordBabyPostPayload(record);
            Object.keys(payload).forEach(function (k) { body.append(k, String(payload[k])); });
            return fetch(ApiUrl('recordBaby'), { method: 'POST', body: body }).then(function (res) {
                return res.text().then(function (text) {
                    if (!recordBabyResponseIsSuccess(res, text)) return;
                    var list = loadRecordedBabies();
                    list.forEach(function (r) { if (r && r.id === record.id) r.sent = true; });
                    storeRecordedBabies(list);
                });
            }).catch(function () { /* offline / network error — stays unsent */ });
        });
    });
    chain.then(function () {
        recordBabyFlushInFlight = false;
        if (document.getElementById('recordBabies')) renderRecordedBabiesList();
    });
}

// Retry triggers: coming back online, and the app returning to the
// foreground (the sheet-open trigger is in initializeRecordedBabies).
if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('online', function () { flushRecordBabyOutbox(); });
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) flushRecordBabyOutbox();
    });
}

// ---- running inheritance stats ----------------------------------------
// Calculated exactly the way the "Recorded" simulation model was fit
// (km-record-babies-fit.md): an "entry" is one trait on one parent — a
// trait on both parents counts as 2 entries — and a rarity's rate is
// the babies that inherited at that rarity divided by the parent
// entries at that rarity, pooled over every record. The overall
// average is total baby traits over total parent entries. A record
// whose parent trait arrays are missing is excluded from the math
// entirely (its baby counts would have no knowable denominator).

var RecordBabyTierByNumber = { 0: 'Normal', 1: 'Impressive', 2: 'Exceptional', 3: 'Legendary', 4: 'Mythical' };

function recordBabyRarityOfTraitId(id) {
    if (typeof TraitList !== 'undefined' && TraitList[id] && typeof TraitList[id].Tier === 'number') {
        return RecordBabyTierByNumber[TraitList[id].Tier] || null;
    }
    // Trait ID = trait name + tier name; read the rarity off the tail.
    var names = ['Exceptional', 'Impressive', 'Legendary', 'Mythical', 'Normal'];
    for (var i = 0; i < names.length; i++) {
        if (id.length > names[i].length && id.slice(-names[i].length) === names[i]) return names[i];
    }
    return null;
}

function recordBabyInheritanceStats() {
    var entries = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    var babies = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    var usable = 0;
    visibleRecordedBabies().forEach(function (r) {
        if (!r || !r.breeder1 || !r.breeder2) return;
        if (!Array.isArray(r.breeder1.traits) || !Array.isArray(r.breeder2.traits)) return;
        usable++;
        [r.breeder1.traits, r.breeder2.traits].forEach(function (arr) {
            arr.forEach(function (id) {
                var rarity = recordBabyRarityOfTraitId(String(id));
                if (rarity) entries[rarity]++;
            });
        });
        var counts = recordBabyCountsOf(r);
        RecordedBabyRarities.forEach(function (rarity) { babies[rarity] += counts[rarity]; });
    });
    var totalEntries = 0, totalBabies = 0;
    RecordedBabyRarities.forEach(function (rarity) {
        totalEntries += entries[rarity];
        totalBabies += babies[rarity];
    });
    return { usable: usable, entries: entries, babies: babies, totalEntries: totalEntries, totalBabies: totalBabies };
}

function recordBabyPct(num, den) {
    if (!den) return '—';
    return (100 * num / den).toFixed(1) + '%';
}

function renderRecordBabyStats() {
    var holder = document.getElementById('recordBabyStats');
    if (!holder) return;
    var s = recordBabyInheritanceStats();
    holder.innerHTML = '';
    var avg = document.createElement('div');
    avg.className = 'recordBabyStatsAvg';
    avg.textContent = 'Average inheritance chance: ' + recordBabyPct(s.totalBabies, s.totalEntries);
    holder.appendChild(avg);
    var line = document.createElement('div');
    line.textContent = ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'].map(function (rarity) {
        return rarity + ' ' + recordBabyPct(s.babies[rarity], s.entries[rarity]);
    }).join(' · ');
    holder.appendChild(line);
}

// ---- records list -----------------------------------------------------
// Titled "Recorded Babies (N)", paged 10 at a time, most recent first,
// inside a bounded scroll container. The stats block above it (and the
// Export button above that) always cover ALL records, not the page.

var RecordBabyPageSize = 10;
var RecordBabyPage = 1;

function recordBabySetPage(page) {
    RecordBabyPage = page;
    renderRecordedBabiesList();
}

function renderRecordBabyPager(totalRecords) {
    var pager = document.getElementById('recordBabyPager');
    if (!pager) return;
    pager.innerHTML = '';
    if (!totalRecords) return;
    var totalPages = Math.max(1, Math.ceil(totalRecords / RecordBabyPageSize));
    var prev = document.createElement('button');
    prev.type = 'button';
    prev.textContent = 'Prev';
    prev.disabled = RecordBabyPage <= 1;
    prev.onclick = function () { recordBabySetPage(RecordBabyPage - 1); };
    pager.appendChild(prev);
    var label = document.createElement('span');
    label.className = 'recordBabyPageLabel';
    label.textContent = 'Page ' + RecordBabyPage + ' of ' + totalPages;
    pager.appendChild(label);
    var next = document.createElement('button');
    next.type = 'button';
    next.textContent = 'Next';
    next.disabled = RecordBabyPage >= totalPages;
    next.onclick = function () { recordBabySetPage(RecordBabyPage + 1); };
    pager.appendChild(next);
}

function renderRecordedBabiesList() {
    renderRecordBabyStats();
    var title = document.getElementById('recordBabyListTitle');
    var holder = document.getElementById('recordBabyRecordsList');
    var records = visibleRecordedBabies().slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    if (title) title.textContent = 'Recorded Babies (' + records.length + ')';
    if (!holder) { renderRecordBabyPager(records.length); return; }
    holder.innerHTML = '';
    if (!records.length) {
        holder.innerHTML = '<div class="recordBabyHint">No babies recorded yet.</div>';
        renderRecordBabyPager(0);
        return;
    }
    var totalPages = Math.max(1, Math.ceil(records.length / RecordBabyPageSize));
    if (RecordBabyPage > totalPages) RecordBabyPage = totalPages;
    if (RecordBabyPage < 1) RecordBabyPage = 1;
    var pageRecords = records.slice((RecordBabyPage - 1) * RecordBabyPageSize, RecordBabyPage * RecordBabyPageSize);
    pageRecords.forEach(function (r) {
        var row = document.createElement('div');
        row.className = 'recordBabyRecordRow';
        var head = document.createElement('div');
        head.className = 'recordBabyRecordHead';
        var when = r.date ? new Date(r.date) : new Date(r.ts || 0);
        head.textContent = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
            + ' — ' + (r.breeder1 ? r.breeder1.name : '?') + ' + ' + (r.breeder2 ? r.breeder2.name : '?');
        row.appendChild(head);
        if (r.sent !== true) {
            var unsent = document.createElement('div');
            unsent.className = 'recordBabyHint';
            unsent.textContent = 'Not uploaded yet — it retries on its own.';
            row.appendChild(unsent);
        }
        var countsLine = document.createElement('div');
        countsLine.textContent = recordBabyCountsText(r);
        row.appendChild(countsLine);
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'deleteBtn recordBabyDelete';
        del.textContent = 'Delete';
        del.onclick = function () { deleteRecordedBaby(r.id); };
        row.appendChild(del);
        holder.appendChild(row);
    });
    renderRecordBabyPager(records.length);
}

// ---- CSV export ---------------------------------------------------------

function recordBabyCsvCell(value) {
    var s = value == null ? '' : String(value);
    return '"' + s.replace(/"/g, '""') + '"';
}

// All records, one CSV, in the historical record_babies column spirit:
// parents (with their trait id arrays, like the old XX / XY columns),
// then the baby's per-rarity inherited-trait counts. (BabyTraits keeps
// the trait id list for legacy records saved by the v1.313 trait-list
// form; count records have no trait list — the counts are the data.)
function buildRecordedBabiesCsv() {
    var records = visibleRecordedBabies().slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    var header = ['Id', 'Date', 'Breeder1', 'Breeder2', 'Breeder1Traits', 'Breeder2Traits',
        'BabyTraits', 'Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'];
    var lines = [header.map(recordBabyCsvCell).join(',')];
    records.forEach(function (r, i) {
        var counts = recordBabyCountsOf(r);
        var babyTraits = Array.isArray(r.traits)
            ? r.traits.map(function (t) { return t.name + t.rarity; })
            : [];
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
