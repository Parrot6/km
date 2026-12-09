// Record Babies — standalone sheet (Tools > Record Babies, in the menu's
// "Other" section). Re-added 2026-12-08 at Matthew's order as its own
// sheet instead of the old Nursery popup.
//
// Parents: the sheet's Breeder 1 / Breeder 2 are its own instance of
// the shared breeder-pair control — same slots, swap buttons and
// breeder picker popup (with the alliance pool control) as the
// Nursery, but independent state: this pair is NOT the Nursery's
// SelectedXX / SelectedXY, and neither pair's picks affect the other.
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
    set: function (slot, noble) { RecordBabyPairState[slot] = noble; },
    onPicked: function () { renderRecordBabyParents(); }
};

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
function recordBabyResponseIsSuccess(res, text) {
    if (!res || !res.ok) return false;
    var contentType = '';
    try { contentType = res.headers.get('content-type') || ''; } catch (e) { /* ignore */ }
    var trimmed = (text || '').trim();
    if (!trimmed || trimmed.charAt(0) === '<' || contentType.indexOf('text/html') >= 0) return false;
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
