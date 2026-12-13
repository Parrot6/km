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
// no manual step. The post is authenticated (the kmSync api path):
// the server stamps the row's account_id column with the signed-in
// account id, so the sheet can fetch the account's rows back via
// /KM/recordedBabies and merge them in — server rows are the truth
// for uploaded records. The list on this device is a local outbox +
// cache of that table (localStorage['RecordedBabies'], never synced
// through the profile blob): a record whose post has not landed yet
// is retried when the sheet opens and when the app comes back
// online / to the foreground.

var RecordedBabyRarities = ['Normal', 'Impressive', 'Exceptional', 'Legendary', 'Mythical'];

function loadRecordedBabies() {
    var parsed;
    try {
        parsed = JSON.parse(localStorage['RecordedBabies'] || '[]');
    } catch (e) {
        return [];
    }
    if (!Array.isArray(parsed)) return [];
    // Heal any stored record whose parent trait lists are not plain
    // string arrays (see recordBabyNormalizeRecord) and persist the
    // healed shape once, so every reader — stats, list, export, the
    // outbox payload — sees the same arrays a fresh save would write.
    var healed = false;
    parsed.forEach(function (r) { if (r && recordBabyNormalizeRecord(r)) healed = true; });
    if (healed) storeRecordedBabies(parsed);
    return parsed;
}

function storeRecordedBabies(list) {
    localStorage['RecordedBabies'] = JSON.stringify(list);
}

function visibleRecordedBabies() {
    // A record deleted on ANY device is hidden here too: the hidden
    // server-id / client-ref lists ride the nursery sync group, so a
    // delete made on another device takes the record out of this
    // device's list, stats and outbox as well.
    var hidden = loadRecordBabyHiddenServerIds();
    var hiddenRefs = loadRecordBabyHiddenClientRefs();
    return loadRecordedBabies().filter(function (r) {
        if (!r || r.deleted) return false;
        if (r.serverId && hidden.indexOf(r.serverId) !== -1) return false;
        var ref = r.clientRef || null;
        if (ref && hiddenRefs.indexOf(ref) !== -1) return false;
        return true;
    });
}

// ---- account scoping --------------------------------------------------
// The local list belongs to the DEVICE, but each uploaded record belongs
// to the account it was posted under. Records carry that account
// (lower-cased email): the outbox only sends a record under its own
// account, and a fetch only binds, re-queues or prunes records of the
// signed-in account. Before this, signing into a second Google account
// re-queued every record of the first (their rows are not in the second
// account's table) and uploaded them into it.
var RecordBabyAccountsKey = 'RecordBabyAccounts';

function recordBabyAccount() {
    var e = window.kmAuth && typeof window.kmAuth.getEmail === 'function' ? window.kmAuth.getEmail() : null;
    return e ? String(e).trim().toLowerCase() : null;
}

function recordBabyAccountsSeen() {
    try {
        var parsed = JSON.parse(localStorage[RecordBabyAccountsKey] || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function noteRecordBabyAccount(account) {
    if (!account) return;
    var seen = recordBabyAccountsSeen();
    if (seen.indexOf(account) === -1) {
        seen.push(account);
        try { localStorage[RecordBabyAccountsKey] = JSON.stringify(seen); } catch (e) { /* ignore */ }
    }
}

// True when the record may be treated as the signed-in account's own.
// A record stamped with another account never is. An unstamped record
// (made before records carried an account) is only when this device has
// never used more than one account.
function recordBabyOwnedBy(record, account) {
    if (!record || !account) return false;
    if (record.account) return record.account === account;
    var seen = recordBabyAccountsSeen();
    return seen.length <= 1 && (seen.length === 0 || seen[0] === account);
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
    // Screen Parrot auto-read: toggle/port/status sync + polling
    // while this sheet is the one on screen.
    recordBabyParrotInit();
    // Restore the remembered pair first (it renders the slots itself);
    // renderRecordBabyParents below covers the nothing-remembered case.
    restoreRecordBabyPair();
    renderRecordBabyParents();
    renderRecordedBabiesList();
    // Opening the sheet is one of the outbox retry triggers; once the
    // outbox settles, fetch the account's server rows and merge them
    // in (they are the truth for uploaded records).
    flushRecordBabyOutbox().then(function () { fetchRecordedBabies(); });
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

// The roster is only loaded into Nobles when a roster sheet (Saved
// Nobles, Army) initializes. Opening this sheet straight from the
// menu or a reload left Nobles empty, so every roster lookup here —
// the remembered pair and the parent-list recovery — saw "no such
// noble" (and the pair memory was forgotten). Load it on demand.
function recordBabyEnsureRoster() {
    try {
        if (typeof Nobles === 'undefined' || !Nobles || Object.keys(Nobles).length) return;
        if (typeof loadState === 'function' && localStorage['Nobles']) loadState();
    } catch (e) { /* the lookups below just find nothing */ }
}

function findLocalNobleByUuid(uuid) {
    if (!uuid || typeof Nobles === 'undefined') return null;
    recordBabyEnsureRoster();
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
    if (!RecordBabyPairState.XX || !RecordBabyPairState.XY) {
        alert('Select Breeder 1 and Breeder 2 first.');
        return;
    }
    saveRecordedBabyRecord(readRecordBabyCounts(), null);
    resetRecordBabyCounts();
}

// The one save path: manual count entry and a Screen Parrot pending
// baby both land here, so the record shape and the auto-post are
// identical either way. babyName is local-only (the post payload
// whitelists its fields; the table has no baby-name column).
function saveRecordedBabyRecord(counts, babyName) {
    var xx = RecordBabyPairState.XX;
    var xy = RecordBabyPairState.XY;
    var now = Date.now();
    var record = {
        id: recordedBabyNewId(),
        ts: now,
        date: new Date(now).toISOString(),
        breeder1: recordBabyParentSnapshot(xx),
        breeder2: recordBabyParentSnapshot(xy),
        counts: counts,
        sent: false
    };
    if (babyName) record.babyName = babyName;
    var recordAccount = recordBabyAccount();
    if (recordAccount) record.account = recordAccount;
    var list = loadRecordedBabies();
    list.push(record);
    storeRecordedBabies(list);
    // A new save is the most recent record — jump back to page 1.
    RecordBabyPage = 1;
    renderRecordedBabiesList();
    // Auto-post to the record_babies table (no toggle). On failure the
    // record stays in the outbox and the retry triggers pick it up.
    flushRecordBabyOutbox();
}

function deleteRecordedBaby(id) {
    // Local list only: the server table is append-only history, so a
    // delete is a plain drop from this device. If the record was an
    // uploaded one, its server id is remembered as hidden so the next
    // fetch doesn't resurrect a row the player just removed here.
    var list = loadRecordedBabies();
    var removed = null;
    var kept = list.filter(function (r) {
        if (r && r.id === id) { removed = r; return false; }
        return true;
    });
    if (kept.length !== list.length) {
        if (removed && removed.serverId) hideRecordBabyServerId(removed.serverId);
        // Hide its ref as well: an unsent record can still land
        // (a flush already in flight), and a ref-carrying row from
        // that post must not bring the record back.
        if (removed) hideRecordBabyClientRef(recordBabyClientRefOf(removed));
        storeRecordedBabies(kept);
        renderRecordedBabiesList();
    }
}

// Server ids the player deleted locally (see deleteRecordedBaby):
// the fetch merge skips them, so a local delete sticks even though
// the append-only table still holds the row.
var RecordBabyHiddenServerIdsKey = 'RecordBabyHiddenServerIds';

function loadRecordBabyHiddenServerIds() {
    try {
        var parsed = JSON.parse(localStorage[RecordBabyHiddenServerIdsKey] || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function hideRecordBabyServerId(serverId) {
    var hidden = loadRecordBabyHiddenServerIds();
    if (hidden.indexOf(serverId) === -1) {
        hidden.push(serverId);
        try { localStorage[RecordBabyHiddenServerIdsKey] = JSON.stringify(hidden); } catch (e) { /* ignore */ }
    }
}

// The client_ref a record posts under (and is recognised by in a
// fetch): its own local id. A fetched record keeps the ref its row
// came with.
function recordBabyClientRefOf(record) {
    if (!record) return null;
    if (record.clientRef) return record.clientRef;
    return (typeof record.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(record.id)) ? record.id : null;
}

var RecordBabyHiddenClientRefsKey = 'RecordBabyHiddenClientRefs';

function loadRecordBabyHiddenClientRefs() {
    try {
        var parsed = JSON.parse(localStorage[RecordBabyHiddenClientRefsKey] || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function hideRecordBabyClientRef(ref) {
    if (!ref) return;
    var hidden = loadRecordBabyHiddenClientRefs();
    if (hidden.indexOf(ref) === -1) {
        hidden.push(ref);
        try { localStorage[RecordBabyHiddenClientRefsKey] = JSON.stringify(hidden); } catch (e) { /* ignore */ }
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
    // The wire carries trait ID STRINGS only (the historical shape):
    // a stored entry that carries no readable id is left out of the
    // post rather than sent as a raw object the table would store
    // verbatim and no reader could parse back.
    function idArray(breeder) {
        if (!breeder || !Array.isArray(breeder.traits)) return [];
        var out = [];
        breeder.traits.forEach(function (entry) {
            var id = recordBabyTraitIdOf(entry);
            if (id !== null) out.push(id);
        });
        return out;
    }
    var payload = {
        XX: JSON.stringify(idArray(record.breeder1)),
        XY: JSON.stringify(idArray(record.breeder2)),
        Legendary: counts.Legendary,
        Exceptional: counts.Exceptional,
        Impressive: counts.Impressive,
        Normal: counts.Normal,
        Mythical: counts.Mythical,
        // The idempotency key: the record's own local id. A retried
        // post (lost answer, splash, 5xx) carries the same ref, and
        // the server answers it with the row the first attempt
        // landed instead of inserting a copy.
        client_ref: recordBabyClientRefOf(record)
    };
    // Who the parents were: noble uuid + name at recording time, so any
    // device can name them without matching trait lists.
    Object.assign(payload, recordBabyIdentityPayload(record));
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

// The sheet's server calls ride kmSync's authenticated api path
// (the app's session token, the splash discipline, the
// {ok, status, json, html} result shape). The api function attaches
// whatever token kmAuth holds, exactly like every sync call — so
// this path deliberately does NOT gate on a token read of its own:
// a second, private session test here can disagree with the app's
// actual signed-in state (and did: the sheet announced "Sign in to
// fetch your records" on a signed-in device whose sync was working).
// Signed-in-ness is asked once, through kmAuth.isSignedIn() — the
// app's public predicate, the same one the Alliance Portal uses —
// and the server's own answer (a 401) is the only other authority
// allowed to call a fetch "signed out".
function recordBabyApi() {
    if (!window.kmSync || typeof window.kmSync.api !== 'function') return null;
    return window.kmSync.api;
}

function recordBabySignedIn() {
    return !!(window.kmAuth && typeof window.kmAuth.isSignedIn === 'function' && window.kmAuth.isSignedIn());
}

var recordBabyFlushInFlight = false;
var recordBabyFlushAgain = false;

// ---- bulk drain -------------------------------------------------------
// The outbox posts through POST /KM/recordBabiesBulk: one request
// carries a whole chunk of the queue, so draining N records costs
// ceil(N / cap) hits against the server gate's write budget
// (60/min per account, shared with every sync write) instead of N.
// The old one-POST-per-record drain could never land a 130-record
// queue inside one window: it burned a write per record, hit the
// gate's 429 partway, and the whole flush failed with the queue
// still sitting there. The bulk answer carries a per-record result
// in request order; a record flips to sent only with its OWN
// returned id — exactly-once is preserved per record, and a record
// the server refused stays queued with the refusal surfaced.
// The cap mirrors the server's MAX_BULK_RECORD_BABIES.
var RecordBabyBulkCap = 100;
var RecordBabyBulkPath = 'recordBabiesBulk';
// Latched for the session when the bulk endpoint answers 404 (a
// server predating it): from then on the flush posts singly
// through recordBaby, so the client never hard-depends on bulk.
var recordBabyBulkUnavailable = false;

// Pacing for one call's transient answers: wait and retry the
// SAME call inside the flush. Two schedules, picked by the latest
// answer's class. A 429 is the gate asking for the rest of its
// 60-second window, so its schedule sums past the window — a queue
// that arrives while the window is spent usually drains in the
// same flush after all. The gate sends no Retry-After hint (its
// 429 is a bare JSON body, and kmApi does not surface headers), so
// the schedule is the hint. Splashes, network failures and 5xx get
// the fetch's shorter schedule, so a genuine refusal surfaces in
// seconds, not a minute. A call still refused after its schedule
// is a stopped flush, not a failed record.
var RecordBabyOutboxRetryDelaysMs = [700, 1500, 3000, 6000];
var RecordBabyOutbox429DelaysMs = [3000, 8000, 20000, 45000];
var RecordBabyOutboxMaxRetries = 4;
// A flush that ends with records still queued purely because of
// rate limiting schedules its own continuation for when the window
// has rolled — the gate's window length — instead of depending on
// the sheet-open / online / foreground triggers, none of which
// fire while the player is looking at the sheet.
var RecordBabyOutboxContinuationMs = 60000;
var recordBabyOutboxContinuationTimer = null;

function recordBabyOutboxDelay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function recordBabyScheduleOutboxContinuation() {
    if (recordBabyOutboxContinuationTimer !== null) return;
    recordBabyOutboxContinuationTimer = setTimeout(function () {
        recordBabyOutboxContinuationTimer = null;
        flushRecordBabyOutbox();
    }, RecordBabyOutboxContinuationMs);
}

function recordBabyClearOutboxContinuation() {
    if (recordBabyOutboxContinuationTimer !== null) {
        clearTimeout(recordBabyOutboxContinuationTimer);
        recordBabyOutboxContinuationTimer = null;
    }
}

// The status line under the list title is shared with the fetch
// flow, which reconciles its own lines there (v1.330/v1.333). The
// upload path only ever writes over a line that is empty or one of
// its own (an Uploading… progress line or a Couldn’t upload…
// refusal): a flush the fetch's re-queue triggered runs INSIDE the
// fetch, and its progress must not stomp the fetch's result line
// ("Fetched your records — N new.") that lands right behind it.
function recordBabySetUploadStatus(message) {
    var el = document.getElementById('recordBabyFetchStatus');
    if (!el) return;
    var current = el.textContent || '';
    if (current === '' || current.indexOf('Uploading') === 0 || current.indexOf('Couldn\u2019t upload') === 0) {
        el.textContent = message;
    }
}

function recordBabyUploadProgress(sent, total) {
    if (total > 1) {
        recordBabySetUploadStatus('Uploading your records… ' + sent + ' of ' + total + ' uploaded.');
    }
}

// A landed post pins the server row id onto the local record.
function recordBabyMarkSent(record, serverId) {
    var list = loadRecordedBabies();
    var account = recordBabyAccount();
    list.forEach(function (r) {
        if (r && r.id === record.id) {
            r.sent = true;
            if (!r.account && account) r.account = account;
            if (serverId) r.serverId = serverId;
            // The post carried the record's current (recovered) lists.
            delete r.repairPending;
        }
    });
    storeRecordedBabies(list);
}

function recordBabyResIsTransient(res) {
    return !res || res.html || !!res.networkError || res.status === 0 || res.status === 429 || res.status >= 500;
}

function recordBabyRealStatus(res) {
    return (res && typeof res.status === 'number' && res.status >= 400) ? res.status : null;
}

// One bulk call for one chunk, paced past transient answers.
// Resolves {kind:'ok', results} | {kind:'missing'} (404 — the
// caller falls back to single posts) | {kind:'rateLimited'} (a 429
// outlasted the pacing schedule) | {kind:'refused', status}.
function recordBabyPostBulkChunk(api, chunk) {
    var body = { records: chunk.map(function (record) { return recordBabyPostPayload(record); }) };
    var retries = 0;
    function attempt() {
        return api(RecordBabyBulkPath, { method: 'POST', body: body }).then(function (res) {
            if (res && res.status === 404) return { kind: 'missing' };
            if (res && res.ok && !res.html && res.json && Array.isArray(res.json.results)) {
                return { kind: 'ok', results: res.json.results };
            }
            if (recordBabyResIsTransient(res) && retries < RecordBabyOutboxMaxRetries) {
                var schedule = (res && res.status === 429) ? RecordBabyOutbox429DelaysMs : RecordBabyOutboxRetryDelaysMs;
                var delay = schedule[Math.min(retries, schedule.length - 1)];
                retries++;
                return recordBabyOutboxDelay(delay).then(attempt);
            }
            if (res && res.status === 429) return { kind: 'rateLimited' };
            return { kind: 'refused', status: recordBabyRealStatus(res) };
        });
    }
    return attempt();
}

// One single post (the fallback path), with a 429 paced the same
// way: wait and retry the SAME record inside the flush instead of
// burning the remaining budget on the records behind it.
// Resolves {kind:'ok', id} | {kind:'rateLimited'} | {kind:'failed', status}.
function recordBabyPostOne(api, record) {
    var retries = 0;
    function attempt() {
        return api('recordBaby', { method: 'POST', body: recordBabyPostPayload(record) }).then(function (res) {
            if (res && res.ok && !res.html && res.json && res.json.ok === true) {
                return { kind: 'ok', id: res.json.id || null };
            }
            if (res && res.status === 429) {
                if (retries < RecordBabyOutboxMaxRetries) {
                    var delay = RecordBabyOutbox429DelaysMs[Math.min(retries, RecordBabyOutbox429DelaysMs.length - 1)];
                    retries++;
                    return recordBabyOutboxDelay(delay).then(attempt);
                }
                return { kind: 'rateLimited' };
            }
            return { kind: 'failed', status: recordBabyRealStatus(res) };
        });
    }
    return attempt();
}

// The single-post drain: every unsent record, oldest first. A
// definitive server refusal (a real status, not a splash or a
// dropped connection) is worth surfacing: silently retrying a
// refused post forever reads as "uploads are broken" with no clue
// which side refused. A 429 stops the drain (the records behind
// this one would only earn the same answer).
function recordBabyDrainSingle(api, records, state) {
    var chain = Promise.resolve();
    records.forEach(function (record) {
        chain = chain.then(function () {
            if (state.stopped) return;
            return recordBabyPostOne(api, record).then(function (outcome) {
                if (outcome.kind === 'ok') {
                    state.sent++;
                    recordBabyMarkSent(record, outcome.id);
                    recordBabyUploadProgress(state.sent, state.total);
                } else if (outcome.kind === 'rateLimited') {
                    state.rateLimited = true;
                    state.stopped = true;
                } else if (outcome.status !== null && state.refusedStatus === null) {
                    state.refusedStatus = outcome.status;
                }
            });
        });
    });
    return chain;
}

// The bulk drain: chunk the queue at the cap and post each chunk.
// A 404 hands the REMAINING queue (this chunk included) to the
// single-post drain — nothing in the chunk was marked sent, so
// nothing can double-post.
function recordBabyDrainBulk(api, pending, state) {
    var chunks = [];
    for (var i = 0; i < pending.length; i += RecordBabyBulkCap) {
        chunks.push(pending.slice(i, i + RecordBabyBulkCap));
    }
    var chain = Promise.resolve();
    chunks.forEach(function (chunk, chunkIndex) {
        chain = chain.then(function () {
            if (state.stopped || state.bulkDone) return;
            return recordBabyPostBulkChunk(api, chunk).then(function (outcome) {
                if (outcome.kind === 'ok') {
                    outcome.results.forEach(function (entry) {
                        var record = chunk[entry && entry.index];
                        if (!record || !entry) return;
                        if (entry.ok === true && entry.id) {
                            state.sent++;
                            recordBabyMarkSent(record, entry.id);
                        } else if (state.refusedError === null) {
                            state.refusedError = entry.error || 'the server refused a record';
                        }
                    });
                    recordBabyUploadProgress(state.sent, state.total);
                    return;
                }
                if (outcome.kind === 'missing') {
                    recordBabyBulkUnavailable = true;
                    state.bulkDone = true;
                    var remaining = [];
                    for (var c = chunkIndex; c < chunks.length; c++) remaining = remaining.concat(chunks[c]);
                    return recordBabyDrainSingle(api, remaining, state);
                }
                if (outcome.kind === 'rateLimited') {
                    state.rateLimited = true;
                    state.stopped = true;
                    return;
                }
                state.refusedStatus = outcome.status;
                state.stopped = true;
            });
        });
    });
    return chain;
}

// Settles the status line (and the continuation timer) at the end
// of a flush. The line stays honest: a fully drained queue clears
// any upload line; a queue stopped by rate limiting says it will
// retry on its own — and now actually does, on the continuation
// timer armed here; a genuine refusal names the server's answer.
function recordBabyFinishFlush(state) {
    var remaining = state.total - state.sent;
    if (state.repairsLeft && state.rateLimited) recordBabyScheduleOutboxContinuation();
    if (remaining <= 0) {
        if (!state.repairsLeft) recordBabyClearOutboxContinuation();
        var el = document.getElementById('recordBabyFetchStatus');
        if (el && (el.textContent.indexOf('Uploading') === 0 || el.textContent.indexOf('Couldn\u2019t upload') === 0)) {
            el.textContent = '';
        }
        return;
    }
    if (state.rateLimited) recordBabyScheduleOutboxContinuation();
    if (state.refusedStatus !== null) {
        recordBabySetUploadStatus('Couldn\u2019t upload your records — the server answered '
            + state.refusedStatus + '. They stay saved on this device and will retry on their own.');
    } else if (state.refusedError !== null) {
        recordBabySetUploadStatus('Couldn\u2019t upload ' + remaining + (remaining === 1 ? ' record' : ' records')
            + ' — ' + state.refusedError + '. They stay saved on this device and will retry on their own.');
    } else if (state.rateLimited) {
        recordBabySetUploadStatus('Uploading paused — the server is rate limiting. '
            + remaining + (remaining === 1 ? ' record stays' : ' records stay')
            + ' saved on this device and will retry on their own.');
    }
}

// The repair drain: recovered parent lists for records already in the
// table go up through POST /KM/recordBabiesRepair in capped chunks.
// Only the recovered sides are sent, and the server only ever fills a
// stored list that is unusable. A 404 (a server predating the
// endpoint) latches repairs off for the session and leaves them
// pending; 'not_found' means the row is gone — the fetch's re-queue
// re-posts that record with its full lists, so the repair is dropped.
var RecordBabyRepairPath = 'recordBabiesRepair';
var recordBabyRepairUnavailable = false;

var recordBabyIdentityUnsupported = false;

// The parents' identity fields as the server names them.
function recordBabyIdentityPayload(record) {
    var out = {};
    [['breeder1', 'xx'], ['breeder2', 'xy']].forEach(function (p) {
        var b = record && record[p[0]];
        if (!b) return;
        if (typeof b.uuid === 'string' && b.uuid) out[p[1] + '_uuid'] = b.uuid;
        if (typeof b.name === 'string' && b.name.trim()) out[p[1] + '_name'] = b.name.trim().slice(0, 100);
    });
    return out;
}

// Take the parents' identity from a fetched row where the record has
// none; true when the record knows an identity the row lacks (the row
// predates the columns) and the server can store it, so it is sent up
// once as a repair (which only fills empty columns).
function recordBabyAdoptRowIdentity(record, row) {
    var serverHasColumns = row && Object.prototype.hasOwnProperty.call(row, 'xx_uuid');
    var missing = false;
    [['breeder1', 'xx'], ['breeder2', 'xy']].forEach(function (p) {
        var b = record[p[0]];
        if (!b) return;
        var u = row[p[1] + '_uuid'], n = row[p[1] + '_name'];
        if (typeof u === 'string' && u && !b.uuid) b.uuid = u;
        if (typeof n === 'string' && n && !b.name) b.name = n;
        if ((b.uuid && !u) || (b.name && !n)) missing = true;
    });
    return !!(serverHasColumns && missing);
}

function recordBabyRepairPayload(record) {
    var out = { id: record.serverId };
    if (record.identityPending) Object.assign(out, recordBabyIdentityPayload(record));
    var sides = (record.recovered && Array.isArray(record.recovered.sides)) ? record.recovered.sides : [];
    if (sides.indexOf('breeder1') !== -1 && record.breeder1 && Array.isArray(record.breeder1.traits)) {
        out.XX = record.breeder1.traits.filter(function (id) { return typeof id === 'string'; });
    }
    if (sides.indexOf('breeder2') !== -1 && record.breeder2 && Array.isArray(record.breeder2.traits)) {
        out.XY = record.breeder2.traits.filter(function (id) { return typeof id === 'string'; });
    }
    return out;
}

function recordBabyClearRepair(recordId) {
    var list = loadRecordedBabies();
    list.forEach(function (r) { if (r && r.id === recordId) { delete r.repairPending; delete r.identityPending; } });
    storeRecordedBabies(list);
}

function recordBabyDrainRepairs(api, records, state) {
    var chunks = [];
    for (var i = 0; i < records.length; i += RecordBabyBulkCap) chunks.push(records.slice(i, i + RecordBabyBulkCap));
    var chain = Promise.resolve();
    chunks.forEach(function (chunk) {
        chain = chain.then(function () {
            if (state.stopped) { state.repairsLeft = true; return; }
            var body = { repairs: chunk.map(recordBabyRepairPayload) };
            var retries = 0;
            function attempt() {
                return api(RecordBabyRepairPath, { method: 'POST', body: body }).then(function (res) {
                    if (res && res.status === 404 && !(res.json && res.json.error)) {
                        recordBabyRepairUnavailable = true;
                        state.stopped = true;
                        state.repairsLeft = true;
                        return;
                    }
                    if (res && res.ok && !res.html && res.json && Array.isArray(res.json.results)) {
                        res.json.results.forEach(function (entry) {
                            var record = entry && chunk[entry.index];
                            if (!record) return;
                            // Identity sent but no identity column filled:
                            // the table lacks the columns yet (their
                            // migration is run by hand). Stop sending it
                            // for this session.
                            if (entry.ok === true && record.identityPending && Array.isArray(entry.repaired)
                                && !entry.repaired.some(function (c) { return /^x[xy]_/.test(c); })) {
                                recordBabyIdentityUnsupported = true;
                            }
                            if (entry.ok === true || entry.error === 'not_found') recordBabyClearRepair(record.id);
                            else state.repairsLeft = true;
                        });
                        return;
                    }
                    if (recordBabyResIsTransient(res) && retries < RecordBabyOutboxMaxRetries) {
                        var schedule = (res && res.status === 429) ? RecordBabyOutbox429DelaysMs : RecordBabyOutboxRetryDelaysMs;
                        var delay = schedule[Math.min(retries, schedule.length - 1)];
                        retries++;
                        return recordBabyOutboxDelay(delay).then(attempt);
                    }
                    if (res && res.status === 429) state.rateLimited = true;
                    state.stopped = true;
                    state.repairsLeft = true;
                });
            }
            return attempt();
        });
    });
    return chain;
}

// Posts every unsent record, oldest first — through the bulk
// endpoint in capped chunks, or singly when bulk is unavailable.
// Success is the endpoint's real answer only: kmApi already refuses
// to hand back a WebShield splash as data (html flag set, json
// null), and anything short of a per-record {"ok": true, "id": N}
// leaves that record unsent to retry later.
//
// A call that arrives while a flush is already running is NOT
// dropped: it arms one coalesced re-run for when the current flush
// settles. The fetch's re-queue depends on this — its records only
// became unsent mid-flight (the running flush captured its pending
// list before they were re-queued), so a dropped call would leave
// them sitting in the outbox until some unrelated trigger.
function flushRecordBabyOutbox() {
    if (recordBabyFlushInFlight) { recordBabyFlushAgain = true; return Promise.resolve(); }
    var outboxAccount = recordBabyAccount();
    // Only this account's records (or unstamped ones, which are stamped
    // with the account they are sent under) ever go out.
    var pending = visibleRecordedBabies().filter(function (r) {
        return r.sent !== true && (!r.account || r.account === outboxAccount);
    });
    var repairs = recordBabyRepairUnavailable ? [] : visibleRecordedBabies().filter(function (r) {
        return (r.repairPending || (r.identityPending && !recordBabyIdentityUnsupported))
            && r.sent === true && r.serverId && recordBabyOwnedBy(r, outboxAccount);
    });
    if (!pending.length && !repairs.length) { recordBabyClearOutboxContinuation(); return Promise.resolve(); }
    var api = recordBabyApi();
    if (!api || !recordBabySignedIn() || !outboxAccount) return Promise.resolve();
    noteRecordBabyAccount(outboxAccount);
    recordBabyFlushInFlight = true;
    var state = {
        total: pending.length, sent: 0,
        refusedStatus: null, refusedError: null,
        rateLimited: false, stopped: false, bulkDone: false
    };
    recordBabyUploadProgress(0, state.total);
    var drain = !pending.length ? Promise.resolve() : (recordBabyBulkUnavailable
        ? recordBabyDrainSingle(api, pending, state)
        : recordBabyDrainBulk(api, pending, state));
    if (repairs.length) {
        drain = drain.then(function () {
            if (state.stopped) { state.repairsLeft = true; return; }
            return recordBabyDrainRepairs(api, repairs, state);
        });
    }
    // Whatever happens inside the drain (a storage write that
    // throws, a render error), the in-flight latch is released: a
    // flush that rejected used to leave it set for the rest of the
    // session, and every later flush then quietly did nothing.
    return drain.catch(function (e) {
        state.stopped = true;
        if (window.console) console.warn('Record Babies upload stopped:', e);
    }).then(function () {
        recordBabyFlushInFlight = false;
        try {
            recordBabyFinishFlush(state);
            if (document.getElementById('recordBabiesSheet')) renderRecordedBabiesList();
        } catch (e) { /* the latch is already released */ }
        if (recordBabyFlushAgain) {
            recordBabyFlushAgain = false;
            return flushRecordBabyOutbox();
        }
    });
}

// ---- fetch: the account's rows from the table -------------------------
// GET /KM/recordedBabies returns the signed-in account's rows (the
// server stamps account_id with the account id at post time). Those
// rows are the truth for uploaded records: a local copy known by its
// server id is refreshed from the row; a local copy posted before
// the fetch existed (sent, but no server id yet) adopts the id of a
// content-identical row; a row this device has never seen joins the
// list as a fetched record. Local UNSENT records are never touched
// by a fetch — they are still this device's outbox. A splash, a 401
// or a network failure changes nothing at all: the local list is
// never treated as replaceable by an answer that isn't data.

function recordBabyParseTraitArray(json) {
    if (Array.isArray(json)) return json.slice();
    try {
        var parsed = JSON.parse(json || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

// The strict sibling: null when the stored value is not a readable
// trait array at all (absent, or a string that does not parse — the
// table's XX/XY columns truncate a long parent list at their length,
// and a truncated JSON string parses as NOTHING). Callers that would
// otherwise overwrite a good local list with the lenient [] use this
// to tell "the row genuinely has no list" from "the row's list is
// damaged": damaged keeps the local copy, which is the better one.
function recordBabyParseTraitArrayStrict(json) {
    if (Array.isArray(json)) return json.slice();
    if (typeof json !== 'string' || !json) return null;
    try {
        var parsed = JSON.parse(json);
        return Array.isArray(parsed) ? parsed : null;
    } catch (e) {
        return null;
    }
}

// A record's parent trait lists must be arrays of trait-id strings —
// that is what the save path writes and what the server-row merge
// produces (it parses the table's XX / XY JSON strings). A list that
// reaches storage in any other shape — the raw JSON string unparsed,
// or trait objects instead of id strings — is invisible to the
// inheritance stats, which only count array entries: the record
// lists and exports fine but contributes nothing, and a list made
// only of such records shows every percentage as a dash. Normalize
// defensively wherever records are read, so the shape heals itself
// on any device no matter which build or path stored it.
// The trait-id string for one stored entry, or null when the entry
// carries no readable id. Shared by the load-time healing (which
// rewrites mappable entries to plain id strings) and the post
// payload (which must send id strings, the historical wire shape).
function recordBabyTraitIdOf(entry) {
    if (typeof entry === 'string') return entry;
    if (entry && typeof entry === 'object') {
        if (typeof entry.ID === 'string' && entry.ID) return entry.ID;
        if (entry.name && entry.rarity) return String(entry.name) + String(entry.rarity);
        if (entry.Name && entry.Rarity) return String(entry.Name) + String(entry.Rarity);
    }
    return null;
}

function recordBabyNormalizeTraits(value) {
    if (typeof value === 'string') {
        // A string-stored list heals into an array only when it
        // parses whole. An unparseable string (a clipped table copy
        // that reached storage) is kept VERBATIM: rewriting it to []
        // here would persist the loss on every load, and the stats
        // already leave a record with a non-array list out of both
        // sides of the math, so keeping it costs nothing.
        var parsed = recordBabyParseTraitArrayStrict(value);
        return parsed === null ? value : parsed;
    }
    if (!Array.isArray(value)) return [];
    var out = [];
    value.forEach(function (entry) {
        var id = recordBabyTraitIdOf(entry);
        // An entry that cannot be mapped is KEPT VERBATIM, never
        // dropped. Dropping it (the old behaviour) silently shrank
        // the stored list — and with it the stats' parent-entry
        // denominators — and the healed (smaller) list was then
        // persisted, so the loss survived every later load. The
        // stats skip entries that are not id strings; storage is
        // not theirs to edit down.
        out.push(id !== null ? id : entry);
    });
    return out;
}

function recordBabyNormalizeRecord(record) {
    var changed = false;
    ['breeder1', 'breeder2'].forEach(function (key) {
        var breeder = record[key];
        if (!breeder) return;
        // Only a PRESENT list is normalized. A breeder with no trait
        // list at all stays list-less on purpose: the stats exclude
        // such records entirely (their denominator is unknowable),
        // and inventing an empty array here would pull them in.
        if (typeof breeder.traits !== 'string' && !Array.isArray(breeder.traits)) return;
        var normalized = recordBabyNormalizeTraits(breeder.traits);
        if (JSON.stringify(normalized) !== JSON.stringify(breeder.traits)) {
            breeder.traits = normalized;
            changed = true;
        }
    });
    return changed;
}

function recordBabyCountsFromServerRow(row) {
    function n(v) { var x = parseInt(v, 10); return isNaN(x) ? 0 : x; }
    return {
        Normal: n(row.Normal),
        Impressive: n(row.Impressive),
        Exceptional: n(row.Exceptional),
        Legendary: n(row.Legendary),
        // Mythical is null while the column is missing from the table:
        // the count is unknown server-side, not zero.
        Mythical: (row.Mythical === null || row.Mythical === undefined) ? null : n(row.Mythical)
    };
}

// The identity of a record's content: both parents' trait arrays and
// the baby's five counts. When the server row's Mythical is unknown
// (null), Mythical is left out of the key on BOTH sides — a local
// record whose Mythical the server never stored still matches.
function recordBabyContentKey(traits1, traits2, counts, mythicalUnknown) {
    return JSON.stringify(traits1 || []) + '|' + JSON.stringify(traits2 || []) + '|'
        + (mythicalUnknown ? '?' : String(counts.Mythical || 0))
        + ',' + (counts.Legendary || 0) + ',' + (counts.Exceptional || 0)
        + ',' + (counts.Impressive || 0) + ',' + (counts.Normal || 0);
}

// The lists a fetched row may hand a local record, per parent.
// Adoption is one-directional: a row's list replaces the local one
// only when it parses AND is at least as long as the local list.
// Anything else — an unparseable (clipped) value, or a parseable
// list that is SHORTER than the local one — keeps the local list.
// A shorter row list is damaged goods, not a correction: the table
// clipped long XX/XY at their column length, the pre-widening post
// payload could drop entries it could not map, and an earlier merge
// build parsed a clipped row to [] and overwrote good local lists
// with it, permanently — the record kept its baby counts, lost
// every parent entry, and the inheritance stats inflated a little
// more on every fetch that returned the row. Local device-born
// lists are never shortened by any sync path, by construction.
function recordBabyAdoptRowTraits(localTraits, rowJson) {
    var parsed = recordBabyParseTraitArrayStrict(rowJson);
    if (parsed === null) return localTraits;
    // An EMPTY row list is never adopted. "[]" in the table means "the
    // device had no readable list when it posted" (a damaged local
    // list is re-uploaded as "[]"), not "this parent has no traits".
    // Adopting it turned an unreadable local list — left out of the
    // stats — into an empty array, and a record with one good parent
    // and one empty one then counted against half its entries.
    if (parsed.length === 0) return localTraits;
    if (!Array.isArray(localTraits)) return parsed;
    return parsed.length >= localTraits.length ? parsed : localTraits;
}

function applyRecordBabyServerRow(record, row, keepLocalMythical) {
    var counts = recordBabyCountsFromServerRow(row);
    record.breeder1 = record.breeder1 || { name: '', uuid: null, traits: [] };
    record.breeder2 = record.breeder2 || { name: '', uuid: null, traits: [] };
    // A row whose stored XX/XY does not parse (truncated at the
    // column length) must not wipe the local parent lists: the
    // record would keep its baby counts but lose every parent
    // entry, and the inheritance stats would inflate on the spot.
    // The local lists stay; the row's counts still refresh below.
    // A row that parses but is SHORTER than the local list is kept
    // out for the same reason (see recordBabyAdoptRowTraits).
    record.breeder1.traits = recordBabyAdoptRowTraits(record.breeder1.traits, row.XX);
    record.breeder2.traits = recordBabyAdoptRowTraits(record.breeder2.traits, row.XY);
    var localCounts = recordBabyCountsOf(record);
    record.counts = {
        Normal: counts.Normal,
        Impressive: counts.Impressive,
        Exceptional: counts.Exceptional,
        Legendary: counts.Legendary,
        // Keep the local Mythical when the server's is unknown — the
        // local copy is the only place that number survived. The
        // loose-adoption path (see mergeRecordedBabiesFromServer)
        // asks for the same treatment when the server's Mythical is
        // a defaulted 0 the record never had.
        Mythical: (counts.Mythical === null || keepLocalMythical) ? localCounts.Mythical : counts.Mythical
    };
    delete record.traits; // the legacy trait-list shape is superseded
    record.sent = true;
    record.serverId = row.id;
    if (recordBabyAdoptRowIdentity(record, row)) record.identityPending = true;
}

// How many brand-new records the last successful fetch added, and
// how many duplicate fetched copies it pruned (the manual fetch
// button reports the added count; adoptions and refreshes of records
// already on this device do not count as added). Requeued counts the
// device-born records the fetch sent back to the outbox because
// their server rows are gone (phase 5 of the merge).
var recordBabyLastFetchAdded = 0;
var recordBabyLastFetchPruned = 0;
var recordBabyLastFetchRequeued = 0;

// Reconcile the local list with the account's server rows. The rows
// are the truth for uploaded records, and the merge is one-to-one:
// every row binds at most one local record, and every local record
// absorbs at most one row — so a fetch can never inflate the list.
//
//   Phase 1 — a local record carrying the row's server id is that
//     row's record; the row refreshes it.
//   Phase 1b — a row carrying a client_ref (every post since v1.339)
//     belongs to the local record whose own id is that ref. Identity
//     is proven by the ref, not by content: all of a player's babies
//     from one pair share parents, so content (the five counts) is
//     NOT an identity — two different babies with the same counts
//     are byte-identical. A ref row whose record is already bound to
//     another row is a surplus copy (a pre-unique-key retry) and is
//     skipped; a ref the player deleted locally stays hidden.
//   Phase 2 — LEGACY rows only (no client_ref): a row with no id
//     match adopts a local record that was posted by a build that
//     never pinned server ids — sent, but carrying no server id —
//     with identical parents' trait arrays and baby counts, paired
//     chronologically. A second pass relaxes only the Mythical count
//     for the lost-Mythical signature. UNSENT records are never
//     candidates: they are this device's outbox, and letting a
//     same-counts row (a duplicate, or another baby altogether)
//     claim one marked it sent under someone else's row id, so it
//     never uploaded.
//   Phase 3 — a still-unmatched ref row is a record made on another
//     device and joins as a fetched record. A still-unmatched LEGACY
//     row whose content matches a device-born uploaded record is
//     treated as a surplus retry-storm copy and skipped; otherwise it
//     joins as a fetched record.
//   Phase 4 — prune legacy fetched copies (no ref) that duplicate a
//     device-born uploaded record — the heal for lists an earlier
//     merge inflated. Ref-carrying fetched records are never pruned
//     by content.
//   Phase 5 — re-queue: a device-born record marked sent whose
//     server id is ABSENT from the returned rows has lost its table
//     row. Only run when the fetch read EVERY page (complete): the
//     endpoint pages at 500 rows, and treating "on a later page" as
//     "gone" re-posted the oldest records on every fetch.
//
// Local UNSENT records with no server counterpart are never touched:
// they are still this device's outbox.
function mergeRecordedBabiesFromServer(rows, complete) {
    if (complete === undefined) complete = true;
    var hidden = loadRecordBabyHiddenServerIds();
    var hiddenRefs = loadRecordBabyHiddenClientRefs();
    var mergeAccount = recordBabyAccount();
    noteRecordBabyAccount(mergeAccount);
    var allRecords = loadRecordedBabies();
    // Records of another account sit out the whole merge untouched:
    // they are never bound to, pruned by or re-queued for this
    // account's rows. Records deleted on another device (hidden
    // server id or ref, synced) leave the list here.
    var foreignRecords = [];
    var list = [];
    allRecords.forEach(function (r) {
        if (r && r.account && mergeAccount && r.account !== mergeAccount) { foreignRecords.push(r); return; }
        if (r && r.serverId && hidden.indexOf(r.serverId) !== -1) return;
        if (r && r.clientRef && hiddenRefs.indexOf(r.clientRef) !== -1) return;
        list.push(r);
    });
    var added = 0;
    var pruned = 0;
    var byServerId = {};
    var byClientRef = {};
    list.forEach(function (r) {
        if (!r || r.deleted) return;
        if (r.serverId) byServerId[r.serverId] = r;
        var ref = recordBabyClientRefOf(r);
        if (ref && !byClientRef[ref]) byClientRef[ref] = r;
    });
    var boundRecords = {};
    var boundRowIds = {};

    function keyForRecord(record, loose) {
        return recordBabyContentKey(
            record.breeder1 ? record.breeder1.traits : [],
            record.breeder2 ? record.breeder2.traits : [],
            recordBabyCountsOf(record), !!loose);
    }
    function keyForRow(row, loose) {
        var mythicalUnknown = !!loose || row.Mythical === null || row.Mythical === undefined;
        return recordBabyContentKey(
            recordBabyParseTraitArray(row.XX), recordBabyParseTraitArray(row.XY),
            recordBabyCountsFromServerRow(row), mythicalUnknown);
    }
    function isUploadedDeviceBorn(record) {
        return !!(record && !record.deleted && !record.fetched
            && (record.sent === true || record.serverId));
    }
    function rowRef(row) {
        return (row && typeof row.client_ref === 'string' && row.client_ref) ? row.client_ref : null;
    }

    // Ascending id is the table's insert order — pair rows and
    // records chronologically, never arbitrarily.
    var ordered = (rows || []).filter(function (row) {
        if (!row || !row.id || hidden.indexOf(row.id) !== -1) return false;
        var ref = rowRef(row);
        return !(ref && hiddenRefs.indexOf(ref) !== -1);
    }).slice().sort(function (a, b) { return a.id - b.id; });

    // Phase 1: match by server id.
    ordered.forEach(function (row) {
        var target = byServerId[row.id];
        if (target && !boundRecords[target.id]) {
            applyRecordBabyServerRow(target, row);
            boundRecords[target.id] = true;
            boundRowIds[row.id] = true;
        }
    });

    // Phase 1b: match by client_ref.
    ordered.forEach(function (row) {
        if (boundRowIds[row.id]) return;
        var ref = rowRef(row);
        if (!ref) return;
        var target = byClientRef[ref];
        if (!target) return;
        if (boundRecords[target.id]) {
            // The record already has its row: this one is a surplus
            // copy of the same post. Skip it.
            boundRowIds[row.id] = true;
            return;
        }
        applyRecordBabyServerRow(target, row);
        boundRecords[target.id] = true;
        boundRowIds[row.id] = true;
        byServerId[row.id] = target;
    });

    // Phase 2: legacy adoption, strict content first, then the
    // lost-Mythical relaxation.
    [false, true].forEach(function (loose) {
        ordered.forEach(function (row) {
            if (boundRowIds[row.id] || rowRef(row)) return;
            var rowKey = keyForRow(row, loose);
            var candidates = list.filter(function (cand) {
                if (!cand || cand.deleted || cand.serverId || cand.fetched || boundRecords[cand.id]) return false;
                if (cand.sent !== true) return false;
                if (keyForRecord(cand, loose) !== rowKey) return false;
                if (loose && !((row.Mythical || 0) === 0 && recordBabyCountsOf(cand).Mythical > 0)) return false;
                return true;
            });
            if (!candidates.length) return;
            candidates.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
            var target = candidates[0];
            applyRecordBabyServerRow(target, row, loose);
            boundRecords[target.id] = true;
            boundRowIds[row.id] = true;
            byServerId[row.id] = target;
        });
    });

    // Phase 3: add genuinely new rows; suppress legacy surplus copies.
    ordered.forEach(function (row) {
        if (boundRowIds[row.id]) return;
        var ref = rowRef(row);
        if (!ref) {
            var surplus = [false, true].some(function (loose) {
                var rowKey = keyForRow(row, loose);
                return list.some(function (r) {
                    return isUploadedDeviceBorn(r) && keyForRecord(r, loose) === rowKey;
                });
            });
            if (surplus) return;
        }
        var counts = recordBabyCountsFromServerRow(row);
        var fresh = {
            id: 'srv-' + row.id,
            serverId: row.id,
            // The API returns no post time for a row; the row id is
            // chronological, so it orders fetched records among
            // themselves.
            ts: row.id,
            date: null,
            fetched: true,
            // Strict parse: a damaged row (truncated XX/XY) joins
            // with NO trait list rather than an empty one, so the
            // stats leave the record out entirely.
            breeder1: { name: '', uuid: null, traits: recordBabyParseTraitArrayStrict(row.XX) },
            breeder2: { name: '', uuid: null, traits: recordBabyParseTraitArrayStrict(row.XY) },
            counts: {
                Normal: counts.Normal, Impressive: counts.Impressive,
                Exceptional: counts.Exceptional, Legendary: counts.Legendary,
                Mythical: counts.Mythical === null ? 0 : counts.Mythical
            },
            sent: true
        };
        if (ref) fresh.clientRef = ref;
        // Parents named by the row; a row from before the identity
        // columns is backfilled once from an EXACT trait-list match
        // (a near match only labels the tile, it is never stored).
        recordBabyAdoptRowIdentity(fresh, row);
        var guessed = false;
        ['breeder1', 'breeder2'].forEach(function (side) {
            var b = fresh[side];
            if (b.uuid || b.name) return;
            var who = recordBabyIdentityForTraits(b.traits);
            if (who && who.exact) { b.name = who.name; b.uuid = who.uuid || null; guessed = true; }
        });
        if (guessed && Object.prototype.hasOwnProperty.call(row, 'xx_uuid')) fresh.identityPending = true;
        list.push(fresh);
        byServerId[row.id] = fresh;
        if (ref) byClientRef[ref] = fresh;
        boundRecords[fresh.id] = true;
        boundRowIds[row.id] = true;
        added++;
    });

    // Phase 4: prune LEGACY fetched copies that duplicate a
    // device-born uploaded record.
    var uploadedKeys = {};
    var uploadedLooseKeys = {};
    list.forEach(function (r) {
        if (isUploadedDeviceBorn(r)) {
            uploadedKeys[keyForRecord(r, false)] = true;
            uploadedLooseKeys[keyForRecord(r, true)] = true;
        }
    });
    list = list.filter(function (r) {
        if (!r || r.deleted || !r.fetched || r.clientRef) return true;
        if (uploadedKeys[keyForRecord(r, false)] || uploadedLooseKeys[keyForRecord(r, true)]) {
            pruned++;
            return false;
        }
        return true;
    });

    // Phase 5: re-queue device-born records whose server row is gone
    // — only on a complete read of every page.
    var requeued = 0;
    if (complete) {
        var returnedIds = {};
        (rows || []).forEach(function (row) { if (row && row.id) returnedIds[row.id] = true; });
        list.forEach(function (r) {
            if (!r || r.deleted || r.fetched) return;
            if (r.sent !== true || !r.serverId) return;
            if (returnedIds[r.serverId]) return;
            // Never re-send a record that may belong to another account.
            if (!recordBabyOwnedBy(r, mergeAccount)) return;
            r.sent = false;
            delete r.serverId;
            requeued++;
        });
    }

    recordBabyLastFetchAdded = added;
    recordBabyLastFetchPruned = pruned;
    recordBabyLastFetchRequeued = requeued;
    // Records bound to (or added from) this account's rows are its own.
    if (mergeAccount) {
        list.forEach(function (r) {
            if (r && !r.account && r.serverId && boundRecords[r.id]) r.account = mergeAccount;
        });
    }
    storeRecordedBabies(list.concat(foreignRecords));
}

var recordBabyFetchInFlight = false;

// One fetch of the account's rows, retried past transient answers.
// The host's bot check intermittently answers this GET with its HTML
// splash page at HTTP 200 (probed live 2026-12-09: a clean JSON 401
// and two splashes interleaved from the same egress), and kmApi flags
// that as html — never data. Every neighbouring flow survives a
// splash by retrying (sync backs off and retries; the outbox retries
// on its triggers); this fetch originally made ONE attempt, so a
// single splash — or a dropped connection — surfaced as "Couldn't
// fetch your records" even though the endpoint and the session were
// fine. Retry only the transient classes (splash, network failure,
// 429, 5xx) on a backoff; a definitive answer (a 401, or a 200 whose
// body is not the records shape) fails at once. The 429 class matters:
// the server gate rate-limits reads per account (120/min, shared with
// every sync call), and its 429 is an explicit "slow down", not a
// verdict — the first build of this retry loop left 429 out of the
// transient set, so a fetch that arrived while sync had the read
// budget spent failed on the spot with no retry at all, while sync
// itself backed off and recovered around it.
var RecordBabyFetchRetryDelaysMs = [700, 1500, 3000, 6000];

var recordBabyFetchPromise = null;

// The last fetch's outcome, in the app's own terms: 'ok' (the server
// answered with the records), 'unauthorized' (there is no session,
// or the server definitively rejected it with a 401 — the only two
// paths allowed to put a sign-in line on the sheet), or 'failed'
// (a transient failure exhausted its retries; says nothing about
// the session). The status line under the list title is reconciled
// from this outcome after EVERY fetch — sheet-open or button —
// because the line used to be written only by button clicks: a
// sign-in note from an earlier tap survived a later successful
// sheet-open fetch untouched, so the sheet could announce "Sign in"
// directly above a list it had just synced.
var recordBabyLastFetchOutcome = null;

function reconcileRecordBabyFetchStatus() {
    var el = document.getElementById('recordBabyFetchStatus');
    if (!el) return;
    if (recordBabyLastFetchOutcome === 'ok') {
        if (el.textContent === 'Sign in to fetch your records.') el.textContent = '';
    } else if (recordBabyLastFetchOutcome === 'unauthorized') {
        el.textContent = 'Sign in to fetch your records.';
    }
}

function fetchRecordedBabies() {
    var api = recordBabyApi();
    if (!api) {
        recordBabyLastFetchOutcome = 'failed';
        return Promise.resolve(false);
    }
    if (!recordBabySignedIn()) {
        // No session: no request is issued at all, and the outcome
        // is known without asking the server.
        recordBabyLastFetchOutcome = 'unauthorized';
        reconcileRecordBabyFetchStatus();
        return Promise.resolve(false);
    }
    // A fetch is already running: hand back ITS promise instead of a
    // silent false, so a caller arriving mid-flight (the download
    // button while the sheet-open fetch is still out) still gets the
    // outcome — and its feedback — when the fetch lands.
    if (recordBabyFetchInFlight && recordBabyFetchPromise) return recordBabyFetchPromise;
    recordBabyFetchInFlight = true;
    recordBabyLastFetchAdded = 0;
    recordBabyLastFetchRequeued = 0;
    // The endpoint pages at 500 rows (newest first). Every page is
    // read before the merge runs, and the merge is told whether the
    // read was complete: only a complete read may conclude that a
    // row is gone (phase 5). A server predating paging answers with
    // no "complete" flag; a page shorter than the cap is then the
    // whole set, a full one is not.
    var RecordBabyFetchPageCap = 500;
    var RecordBabyFetchMaxPages = 40;
    var collected = [];
    var pagesRead = 0;
    var retriesUsed = 0;
    function finish(ok, outcome) {
        recordBabyFetchInFlight = false;
        recordBabyLastFetchOutcome = outcome;
        return ok;
    }
    function tryOnce(beforeId) {
        var path = 'recordedBabies' + (beforeId ? '?before_id=' + encodeURIComponent(beforeId) : '');
        return api(path).then(function (res) {
            if (res && res.ok && !res.html && res.json && Array.isArray(res.json.records)) {
                var page = res.json.records;
                collected = collected.concat(page);
                pagesRead++;
                retriesUsed = 0;
                var complete = res.json.complete === true
                    || (res.json.complete === undefined && page.length < RecordBabyFetchPageCap);
                var next = res.json.next_before_id;
                if (!complete && next && pagesRead < RecordBabyFetchMaxPages) {
                    return tryOnce(next);
                }
                finish(true, 'ok');
                mergeRecordedBabiesFromServer(collected, complete);
                if (document.getElementById('recordBabiesSheet')) renderRecordedBabiesList();
                // Records the merge re-queued (their server rows
                // are gone) go straight back out through the normal
                // outbox, which re-posts each exactly once and pins
                // its fresh row id.
                if (recordBabyLastFetchRequeued > 0) flushRecordBabyOutbox();
                return true;
            }
            if (res && res.status === 401) {
                // Definitive: the server rejected the session. Not
                // retried, and the only mid-fetch path that may call
                // the fetch "signed out".
                return finish(false, 'unauthorized');
            }
            var transient = !res || res.html || !!res.networkError || res.status === 0 || res.status === 429 || res.status >= 500;
            if (transient && retriesUsed < RecordBabyFetchRetryDelaysMs.length) {
                var delay = RecordBabyFetchRetryDelaysMs[retriesUsed++];
                return new Promise(function (resolve) { setTimeout(resolve, delay); }).then(function () { return tryOnce(beforeId); });
            }
            // A failure part-way through the pages merges nothing:
            // a partial set must never be judged.
            return finish(false, 'failed');
        }, function () {
            return finish(false, 'failed');
        });
    }
    recordBabyFetchPromise = tryOnce(null).then(function (ok) {
        recordBabyFetchPromise = null;
        reconcileRecordBabyFetchStatus();
        return ok;
    }, function () {
        recordBabyFetchPromise = null;
        reconcileRecordBabyFetchStatus();
        return false;
    });
    return recordBabyFetchPromise;
}

// ---- manual fetch button (beside the list title) ----------------------
// Recorded babies are NOT tied to profile sync, so the sheet carries
// this explicit download button as a manual fetch trigger alongside
// the sheet-open fetch. A click always fetches fresh, then the button
// cools down for 15 seconds (disabled + greyed) before it can be
// clicked again. A failed fetch shows a short error line under the
// title and leaves the local list exactly as it was.

var RecordBabyFetchCooldownMs = 15000;
var recordBabyFetchCooldownEnd = 0;
var recordBabyFetchCooldownTimer = null;

function setRecordBabyFetchStatus(message) {
    var el = document.getElementById('recordBabyFetchStatus');
    if (el) el.textContent = message || '';
}

function recordBabyFetchCooldownFinish() {
    recordBabyFetchCooldownEnd = 0;
    recordBabyFetchCooldownTimer = null;
    var btn = document.getElementById('recordBabyFetchBtn');
    if (btn) {
        btn.disabled = false;
        btn.classList.remove('recordBabyFetchCooling');
    }
}

function recordBabyFetchButton() {
    if (Date.now() < recordBabyFetchCooldownEnd) return;
    recordBabyFetchCooldownEnd = Date.now() + RecordBabyFetchCooldownMs;
    var btn = document.getElementById('recordBabyFetchBtn');
    if (btn) {
        btn.disabled = true;
        btn.classList.add('recordBabyFetchCooling');
        btn.classList.add('recordBabyFetchBusy');
    }
    if (recordBabyFetchCooldownTimer) clearTimeout(recordBabyFetchCooldownTimer);
    recordBabyFetchCooldownTimer = setTimeout(recordBabyFetchCooldownFinish, RecordBabyFetchCooldownMs);
    // Every click gets visible feedback: a "fetching" line and the
    // pulsing icon while the fetch is out, then a result line — new
    // records counted, an explicit up-to-date note when the fetch
    // lands with nothing new, the error line on failure, and a
    // sign-in note when there is no session to fetch with. (Before,
    // a click that arrived while the sheet-open fetch was in flight
    // returned silently, and a successful fetch said nothing at all,
    // so the button could look completely dead.)
    // The sign-in note has exactly two sources: the app's own
    // signed-in predicate says there is no session (no request is
    // issued), or the server definitively answered 401. A missing
    // api (the sync script did not load) is a load failure, not a
    // sign-in state, and reports as one.
    if (!recordBabyApi()) {
        if (btn) btn.classList.remove('recordBabyFetchBusy');
        setRecordBabyFetchStatus("Couldn't fetch your records — your saved records are unchanged.");
        return;
    }
    if (!recordBabySignedIn()) {
        if (btn) btn.classList.remove('recordBabyFetchBusy');
        setRecordBabyFetchStatus('Sign in to fetch your records.');
        return;
    }
    setRecordBabyFetchStatus('Fetching your records…');
    fetchRecordedBabies().then(function (ok) {
        var b = document.getElementById('recordBabyFetchBtn');
        if (b) b.classList.remove('recordBabyFetchBusy');
        if (!ok && recordBabyLastFetchOutcome === 'unauthorized') {
            setRecordBabyFetchStatus('Sign in to fetch your records.');
        } else if (!ok) {
            setRecordBabyFetchStatus("Couldn't fetch your records — your saved records are unchanged.");
        } else if (recordBabyLastFetchAdded > 0) {
            setRecordBabyFetchStatus('Fetched your records — ' + recordBabyLastFetchAdded + ' new.');
        } else {
            setRecordBabyFetchStatus('Your records are up to date.');
        }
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

// ---- re-snapshot recovery ------------------------------------------------
// Records saved before the XX/XY columns were widened could lose a
// parent's stored trait list: the table clipped long lists at 255
// characters, and merges up to v1.334 copied the clipped (unreadable)
// or emptied list back over the phone's copy. Those records are left
// out of the stats (their denominator is unknowable). When the player
// confirms the parents' traits have not changed since the breedings,
// the lost lists can be re-snapshotted from the parents as they are on
// the roster now. Only a DAMAGED side is ever written (no countable
// entries: empty, unreadable or missing); a usable list is never
// touched. Every recovered record is marked (record.recovered) so it
// stays identifiable in the list, the export, and here. An uploaded
// record's table row is repaired to match through
// POST /KM/recordBabiesRepair (which, likewise, only fills an
// unusable stored list); an unsent record simply posts its recovered
// lists with its normal upload.

function recordBabyCountableEntries(list) {
    if (!Array.isArray(list)) return 0;
    var n = 0;
    list.forEach(function (id) {
        if (typeof id !== 'string') return;
        if (RecordBabyNonInheritableTraits[recordBabyBaseNameOfTraitId(id)]) return;
        if (recordBabyRarityOfTraitId(id)) n++;
    });
    return n;
}

function recordBabySideDamaged(breeder) {
    return !breeder || recordBabyCountableEntries(breeder.traits) === 0;
}

// The roster noble a stored parent snapshot names: by uuid first, by
// exact name as a fallback. Borrowed (alliance) breeders and fetched
// records with no stored identity resolve to nothing.
function recordBabyRosterNobleFor(breeder) {
    if (!breeder) return null;
    recordBabyEnsureRoster();
    var noble = breeder.uuid ? findLocalNobleByUuid(breeder.uuid) : null;
    if (!noble && breeder.name && typeof Nobles !== 'undefined' && Nobles
        && Nobles[breeder.name] && Nobles[breeder.name].Name === breeder.name) {
        noble = Nobles[breeder.name];
    }
    return noble || null;
}

// The name a stored parent goes by, normalised for matching: trimmed,
// case-folded, and without the "(from this device, …)" suffix old sync
// conflict copies carried.
function recordBabyNameKey(name) {
    return String(name || '').replace(/\s*\(from this device[^)]*\)\s*$/i, '').trim().toLowerCase();
}

// The stored roster (localStorage['Nobles']), read directly: the
// in-memory roster can lose a noble mid-session (cloud sync removes a
// noble whose cloud row is deleted), and on 2026-12-10 that left the
// sheet listing parents it could no longer find a moment later.
function recordBabyStoredRosterList(breeder) {
    var stored;
    try { stored = JSON.parse(localStorage['Nobles'] || '{}'); } catch (e) { return null; }
    if (!stored || typeof stored !== 'object') return null;
    var want = recordBabyNameKey(breeder.name);
    var hit = null;
    Object.keys(stored).forEach(function (key) {
        var n = stored[key];
        if (!n || hit) return;
        if ((breeder.uuid && n.UUID === breeder.uuid) || (want && recordBabyNameKey(n.Name || key) === want)) hit = n;
    });
    if (!hit) return null;
    return Object.keys(hit.InheretedTraits || {}).concat(Object.keys(hit.InnateTraits || {}));
}

// Where a damaged parent's list can come from, best first:
//   1. the parent on the roster now (its current traits);
//   2. the stored roster, if the in-memory one has lost it;
//   3. the most recent record of the SAME parent (by id or name) whose
//      list for it is intact — the parent's traits at an actual
//      breeding, which needs no roster at all.
// Returns {traits, source} or null.
function recordBabyRecoverySource(breeder, records) {
    if (!breeder) return null;
    var noble = recordBabyRosterNobleFor(breeder);
    if (noble) {
        var snap = recordBabyParentSnapshot(noble);
        if (snap && recordBabyCountableEntries(snap.traits) > 0) return { traits: snap.traits.slice(), source: 'roster' };
    }
    var stored = recordBabyStoredRosterList(breeder);
    if (stored && recordBabyCountableEntries(stored) > 0) return { traits: stored, source: 'roster' };
    var want = recordBabyNameKey(breeder.name);
    var best = null;
    (records || []).forEach(function (r) {
        ['breeder1', 'breeder2'].forEach(function (side) {
            var b = r && r[side];
            if (!b || recordBabySideDamaged(b) || (r.recovered && (r.recovered.sides || []).indexOf(side) !== -1)) return;
            var same = (breeder.uuid && b.uuid === breeder.uuid) || (want && recordBabyNameKey(b.name) === want);
            if (!same) return;
            if (!best || (r.ts || 0) > best.ts) best = { ts: r.ts || 0, traits: b.traits.slice() };
        });
    });
    return best ? { traits: best.traits, source: 'record' } : null;
}

// What a recovery would do, without doing it: the records it can
// restore (with the list and source for each damaged side), and, for
// those it can't, which parents could not be found anywhere.
function recordBabyRecoveryPlan() {
    var plan = { items: [], unidentified: 0, parentNames: {}, missingNames: {}, fromRecords: 0 };
    var records = visibleRecordedBabies();
    records.forEach(function (r) {
        var damaged = ['breeder1', 'breeder2'].filter(function (side) { return recordBabySideDamaged(r[side]); });
        if (!damaged.length) return;
        var lists = {}, sources = {};
        var ok = true;
        damaged.forEach(function (side) {
            var src = recordBabyRecoverySource(r[side], records);
            var label = (r[side] && r[side].name) || 'an unnamed parent';
            if (!src) { ok = false; plan.missingNames[label] = true; return; }
            lists[side] = src.traits;
            sources[side] = src.source;
            plan.parentNames[label] = true;
        });
        if (ok) {
            plan.items.push({ id: r.id, lists: lists, sources: sources });
            if (Object.keys(sources).some(function (k) { return sources[k] === 'record'; })) plan.fromRecords++;
        } else {
            plan.unidentified++;
        }
    });
    return plan;
}

function recoverRecordedBabyParentLists() {
    var plan = recordBabyRecoveryPlan();
    var result = { restored: 0, plan: plan };
    if (!plan.items.length) {
        if (document.getElementById('recordBabiesSheet')) renderRecordedBabiesList();
        return result;
    }
    var byId = {};
    plan.items.forEach(function (item) { byId[item.id] = item; });
    var list = loadRecordedBabies();
    var now = Date.now();
    list.forEach(function (r) {
        var item = r && !r.deleted && byId[r.id];
        if (!item) return;
        var sides = [];
        Object.keys(item.lists).forEach(function (side) {
            // Re-check at write time: never overwrite a usable list.
            if (!recordBabySideDamaged(r[side])) return;
            r[side] = r[side] || { name: '', uuid: null, traits: [] };
            r[side].traits = item.lists[side].slice();
            sides.push(side);
        });
        if (!sides.length) return;
        var prior = (r.recovered && Array.isArray(r.recovered.sides)) ? r.recovered.sides : [];
        var sources = Object.assign({}, (r.recovered && r.recovered.sources) || {});
        sides.forEach(function (side) { sources[side] = item.sources[side]; });
        r.recovered = {
            at: now,
            source: sides.some(function (side) { return item.sources[side] === 'record'; }) ? 'record' : 'roster',
            sources: sources,
            sides: prior.concat(sides.filter(function (s) { return prior.indexOf(s) === -1; }))
        };
        if (r.sent === true && r.serverId) r.repairPending = true;
        result.restored++;
    });
    storeRecordedBabies(list);
    if (document.getElementById('recordBabiesSheet')) renderRecordedBabiesList();
    flushRecordBabyOutbox();
    return result;
}

function recordBabyRecoveryMessage(result) {
    var plan = result.plan;
    var missing = Object.keys(plan.missingNames);
    var parts = [];
    if (result.restored) {
        parts.push('Restored ' + result.restored + (result.restored === 1 ? ' record.' : ' records.'));
    }
    if (missing.length) {
        parts.push((result.restored ? 'Couldn’t restore ' + plan.unidentified + ' more: ' : 'Couldn’t restore: ')
            + missing.join(' and ') + (missing.length === 1 ? ' isn’t' : ' aren’t')
            + ' on this device’s roster, and no record still has '
            + (missing.length === 1 ? 'its' : 'their') + ' trait list.');
    }
    if (!parts.length) parts.push('Nothing to restore — every record has both parents’ trait lists.');
    return parts.join(' ');
}

function recordBabyRecoveryButton() {
    var result = recoverRecordedBabyParentLists();
    var el = document.getElementById('recordBabyRecoveryStatus');
    if (el) el.textContent = recordBabyRecoveryMessage(result);
}

function renderRecordBabyRecovery() {
    var holder = document.getElementById('recordBabyRecovery');
    if (!holder) return;
    var status = document.getElementById('recordBabyRecoveryStatus');
    var keep = status ? status.textContent : '';
    holder.innerHTML = '';
    var plan = recordBabyRecoveryPlan();
    if (plan.items.length) {
        var names = Object.keys(plan.parentNames).join(' + ');
        var p = document.createElement('div');
        p.className = 'recordBabyHint';
        p.textContent = plan.items.length + (plan.items.length === 1 ? ' record is' : ' records are')
            + ' missing a parent’s trait list (lost to an old upload bug), so '
            + (plan.items.length === 1 ? 'it is' : 'they are') + ' left out of the stats. If '
            + names + ' have the same traits now as when you bred them, Restore fills the lists in from '
            + (plan.fromRecords ? 'their current traits, or from your intact records of them.' : 'their current traits.');
        holder.appendChild(p);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'editBtn mt-1';
        btn.textContent = 'Restore from current traits';
        btn.onclick = recordBabyRecoveryButton;
        holder.appendChild(btn);
    }
    if (plan.unidentified) {
        var u = document.createElement('div');
        u.className = 'recordBabyHint';
        u.textContent = plan.unidentified + (plan.unidentified === 1 ? ' record' : ' records')
            + ' with a missing parent list can\u2019t be restored: ' + Object.keys(plan.missingNames).join(' and ')
            + (Object.keys(plan.missingNames).length === 1 ? ' isn\u2019t' : ' aren\u2019t')
            + ' on this device\u2019s roster, and no record still has its trait list.';
        holder.appendChild(u);
    }
    var s = document.createElement('div');
    s.id = 'recordBabyRecoveryStatus';
    s.className = 'recordBabyHint';
    s.textContent = keep;
    holder.appendChild(s);
}

// ---- parent names and pairs -------------------------------------------
// A record's parents by name: the names stored with the record (every
// device-born record has them), else — for a record fetched from the
// table, which stores only the trait lists — the roster noble whose
// current trait list is exactly the stored list. '?' when neither
// identifies the parent.
var recordBabyRosterSigCache = null;

function recordBabyTraitSignature(list) {
    if (!Array.isArray(list) || !list.length) return null;
    return list.filter(function (id) { return typeof id === 'string'; }).slice().sort().join('|');
}

// Every named trait list this device knows, for naming a parent that
// a record stores no name for (rows fetched from the table carry only
// the trait lists): the in-memory roster, the stored roster (the two
// can differ when sync has removed a noble from memory), and the lists
// of records that DO carry names (any record made on this device).
function recordBabyRosterSignatures() {
    if (recordBabyRosterSigCache) return recordBabyRosterSigCache;
    var entries = [];
    function add(name, list, uuid) {
        if (!name || !Array.isArray(list)) return;
        var ids = list.filter(function (id) { return typeof id === 'string'; });
        if (!ids.length) return;
        entries.push({ name: String(name), uuid: uuid || null, sig: ids.slice().sort().join('|'), set: ids });
    }
    recordBabyEnsureRoster();
    if (typeof Nobles !== 'undefined' && Nobles) {
        Object.keys(Nobles).forEach(function (key) {
            var n = Nobles[key];
            if (!n || !n.Name || typeof n.GetTraitIdArray !== 'function') return;
            try { add(n.Name, n.GetTraitIdArray(), n.UUID); } catch (e) { /* skip */ }
        });
    }
    try {
        var stored = JSON.parse(localStorage['Nobles'] || '{}');
        Object.keys(stored || {}).forEach(function (key) {
            var n = stored[key];
            if (!n) return;
            add(n.Name || key, Object.keys(n.InheretedTraits || {}).concat(Object.keys(n.InnateTraits || {})), n.UUID);
        });
    } catch (e) { /* no stored roster */ }
    loadRecordedBabies().forEach(function (r) {
        if (!r || r.deleted) return;
        ['breeder1', 'breeder2'].forEach(function (side) {
            if (r[side] && r[side].name) add(r[side].name, r[side].traits, r[side].uuid);
        });
    });
    recordBabyRosterSigCache = entries;
    return entries;
}

// The name for a stored trait list: an exact match first; otherwise
// the closest list (by shared traits, at least 80% overlap) — a roster
// copy can differ by a trait or two from the list saved at breeding
// time. Two different names tied for best name neither.
function recordBabyNameForTraits(list) {
    var who = recordBabyIdentityForTraits(list);
    return who ? who.name : null;
}

// {name, uuid, exact} for a stored trait list, or null.
function recordBabyIdentityForTraits(list) {
    if (!Array.isArray(list) || !list.length) return null;
    var ids = list.filter(function (id) { return typeof id === 'string'; });
    if (!ids.length) return null;
    var sig = ids.slice().sort().join('|');
    var entries = recordBabyRosterSignatures();
    entries.memo = entries.memo || {};
    if (Object.prototype.hasOwnProperty.call(entries.memo, sig)) return entries.memo[sig];
    var found = recordBabyNameForTraitsUncached(ids, sig, entries);
    entries.memo[sig] = found;
    return found;
}

function recordBabyNameForTraitsUncached(ids, sig, entries) {
    var exact = {};
    entries.forEach(function (e) { if (e.sig === sig) exact[e.name] = true; });
    function who(name, isExact) {
        var uuid = null;
        entries.forEach(function (e) { if (!uuid && e.name === name && e.uuid) uuid = e.uuid; });
        return { name: name, uuid: uuid, exact: isExact };
    }
    var exactNames = Object.keys(exact);
    if (exactNames.length === 1) return who(exactNames[0], true);
    if (exactNames.length > 1) return null;
    var mine = {};
    ids.forEach(function (id) { mine[id] = true; });
    var best = 0, bestNames = {};
    entries.forEach(function (e) {
        var shared = 0, union = ids.length;
        var seen = {};
        e.set.forEach(function (id) {
            if (seen[id]) return;
            seen[id] = true;
            if (mine[id]) shared++; else union++;
        });
        var score = union ? shared / union : 0;
        if (score > best + 1e-9) { best = score; bestNames = {}; bestNames[e.name] = true; }
        else if (Math.abs(score - best) <= 1e-9) bestNames[e.name] = true;
    });
    var names = Object.keys(bestNames);
    return (best >= 0.8 && names.length === 1) ? who(names[0], false) : null;
}

// A parent's name: the roster noble with the stored uuid (its current
// name, so a rename shows), else the name stored with the record, else
// a trait-list match. Uuids are the cloud nobles key and survive sync;
// a noble deleted and made again, or re-minted on an account clash,
// gets a new one, which is why the name is stored too.
function recordBabyParentName(breeder) {
    if (breeder && breeder.uuid) {
        recordBabyEnsureRoster();
        var noble = findLocalNobleByUuid(breeder.uuid);
        if (noble && noble.Name) return noble.Name;
    }
    if (breeder && breeder.name) return breeder.name;
    return (breeder && recordBabyNameForTraits(breeder.traits)) || '?';
}

function recordBabyPairNames(record) {
    return [recordBabyParentName(record && record.breeder1), recordBabyParentName(record && record.breeder2)];
}

// The pair a record belongs to, order-free (a swapped pair is the same
// pair): "Abdiel + Ailia Auriel".
function recordBabyPairKey(record) {
    var names = recordBabyPairNames(record);
    if (names[0] === '?' && names[1] === '?') return 'Unknown parents';
    return names.slice().sort(function (a, b) { return a.localeCompare(b); }).join(' + ');
}

// The stats' pair filter: '' = every pair. Remembered across reloads.
var RecordBabyPairFilterKey = 'RecordBabyPairFilter';

function recordBabyPairFilter() {
    try { return localStorage[RecordBabyPairFilterKey] || ''; } catch (e) { return ''; }
}

function setRecordBabyPairFilter(value) {
    try { localStorage[RecordBabyPairFilterKey] = value || ''; } catch (e) { /* ignore */ }
    renderRecordBabyStats();
}

function renderRecordBabyPairFilter() {
    var sel = document.getElementById('recordBabyPairFilter');
    if (!sel) return;
    var counts = {};
    var all = visibleRecordedBabies();
    all.forEach(function (r) {
        var key = recordBabyPairKey(r);
        counts[key] = (counts[key] || 0) + 1;
    });
    var current = recordBabyPairFilter();
    if (current && !counts[current]) current = '';
    sel.innerHTML = '';
    var opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'All pairs (' + all.length + ')';
    sel.appendChild(opt);
    Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); }).forEach(function (key) {
        var o = document.createElement('option');
        o.value = key;
        o.textContent = key + ' (' + counts[key] + ')';
        sel.appendChild(o);
    });
    sel.value = current;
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
// Status traits a baby can never inherit (Inbred / Bastard / Married)
// are not entries at all: they describe the parent, never had a chance
// to be inherited, and would only dilute every denominator. Uploads
// still carry them in XX/XY untouched — only the stats skip them.

var RecordBabyTierNames = ['Exceptional', 'Impressive', 'Legendary', 'Mythical', 'Normal'];
var RecordBabyNonInheritableTraits = { Inbred: true, Bastard: true, Married: true };

function recordBabyRarityOfTraitId(id) {
    // Trait ID = trait name + tier name; the rarity is read off the
    // ID's tail, as a pure function of the stored record. This used
    // to consult the live TraitList first — but TraitList is only
    // populated once the Trait Builder has been opened, so the same
    // stored records could compute different percentages depending
    // on where the app had been in the session (the stats changed
    // across a refresh with the records untouched). The tail reading
    // was verified to agree with TraitList's Tier for every trait
    // the app's data defines, so nothing is lost by dropping the
    // live lookup — and the stats are now identical before and
    // after any reload, by construction.
    for (var i = 0; i < RecordBabyTierNames.length; i++) {
        if (id.length > RecordBabyTierNames[i].length && id.slice(-RecordBabyTierNames[i].length) === RecordBabyTierNames[i]) return RecordBabyTierNames[i];
    }
    return null;
}

function recordBabyBaseNameOfTraitId(id) {
    // Trait ID = trait name + tier name; the base name is what is left
    // once the tier name comes off the tail.
    for (var i = 0; i < RecordBabyTierNames.length; i++) {
        if (id.length > RecordBabyTierNames[i].length && id.slice(-RecordBabyTierNames[i].length) === RecordBabyTierNames[i]) {
            return id.slice(0, id.length - RecordBabyTierNames[i].length);
        }
    }
    return id;
}

function recordBabyInheritanceStats(pairKey) {
    var entries = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    var babies = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    // The breakdown's spelled-out components, accumulated in the
    // same pass under the same per-record gate: each parent's
    // entries counted separately (Parent 1 is the sheet's Breeder 1,
    // Parent 2 its Breeder 2), and the Inbred / Bastard / Married
    // entries that were left out, counted on their own instead of
    // vanishing into the explanation text.
    var entriesParent1 = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    var entriesParent2 = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    var excluded = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    var usable = 0;
    var pairNames = null;
    // ONE pass over ONE record set, with the numerator and the
    // denominator accumulated together inside a single per-record
    // gate — structurally, not by two filters that can drift
    // apart. The gate is the v1.322 "excluded entirely" rule,
    // enforced at the record level: a record whose parent lists
    // yield NO countable entries at all — lists missing, or lists
    // an old damaged merge emptied to [] — is excluded ENTIRELY,
    // babies and entries alike. (The old shape of this function
    // counted the babies of any record whose lists were merely
    // arrays, so a wiped record added its babies against zero
    // entries; pooled over a list where most records were wiped,
    // the rates ran past 100% — 266 babies against the 10
    // surviving records' 290 entries read as 91.7%.)
    var considered = 0;
    visibleRecordedBabies().forEach(function (r) {
        if (pairKey && recordBabyPairKey(r) !== pairKey) return;
        considered++;
        if (!r || !r.breeder1 || !r.breeder2) return;
        if (!Array.isArray(r.breeder1.traits) || !Array.isArray(r.breeder2.traits)) return;
        var recEntries = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        var recEntriesParent1 = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        var recEntriesParent2 = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        var recExcluded = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        // Parent 1 / Parent 2 follow the pair's name order (the order
        // of the pair key), not the Breeder 1 / Breeder 2 slot: the same
        // pair is recorded in both slot orders, and splitting by slot
        // mixed both nobles into each column (one parent's single Normal
        // trait read as "182 + 161").
        var names = recordBabyPairNames(r);
        var swapped = names[0].localeCompare(names[1]) > 0;
        if (!pairNames && pairKey) pairNames = swapped ? [names[1], names[0]] : names.slice();
        [[swapped ? r.breeder2.traits : r.breeder1.traits, recEntriesParent1],
         [swapped ? r.breeder1.traits : r.breeder2.traits, recEntriesParent2]].forEach(function (side) {
            side[0].forEach(function (id) {
                id = String(id);
                var rarity = recordBabyRarityOfTraitId(id);
                if (RecordBabyNonInheritableTraits[recordBabyBaseNameOfTraitId(id)]) {
                    if (rarity) recExcluded[rarity]++;
                    return;
                }
                if (rarity) { recEntries[rarity]++; side[1][rarity]++; }
            });
        });
        // The gate is PER PARENT: both parents must contribute at
        // least one countable entry. A record with one usable list
        // and one empty one (a damaged list a server copy emptied, or
        // a re-upload of an unreadable list as "[]") would otherwise
        // count ALL of the baby's inherited traits against only ONE
        // parent's entries — roughly doubling every rate it touched.
        var recTotalParent1 = 0, recTotalParent2 = 0;
        RecordedBabyRarities.forEach(function (rarity) {
            recTotalParent1 += recEntriesParent1[rarity];
            recTotalParent2 += recEntriesParent2[rarity];
        });
        if (recTotalParent1 === 0 || recTotalParent2 === 0) return;
        var counts = recordBabyCountsOf(r);
        RecordedBabyRarities.forEach(function (rarity) {
            entries[rarity] += recEntries[rarity];
            entriesParent1[rarity] += recEntriesParent1[rarity];
            entriesParent2[rarity] += recEntriesParent2[rarity];
            excluded[rarity] += recExcluded[rarity];
            babies[rarity] += counts[rarity];
        });
        usable++;
    });
    var totalEntries = 0, totalBabies = 0, totalExcluded = 0;
    RecordedBabyRarities.forEach(function (rarity) {
        totalEntries += entries[rarity];
        totalBabies += babies[rarity];
        totalExcluded += excluded[rarity];
    });
    return {
        usable: usable, considered: considered, entries: entries, babies: babies,
        entriesParent1: entriesParent1, entriesParent2: entriesParent2,
        excluded: excluded, totalExcluded: totalExcluded,
        totalEntries: totalEntries, totalBabies: totalBabies,
        pairNames: pairNames
    };
}

// ---- confidence ----------------------------------------------------------
// How sure a rate is, from how much data backs it: the 95% Wilson score
// interval for k inherited out of n parent entries, shown as ± its
// half-width. Wilson (not the plain normal approximation) stays sane
// for small counts and rates near 0%, which is exactly the rare-rarity
// case (a handful of Mythical entries). It treats each parent entry as
// an independent chance; it says nothing about traits changing between
// breedings.
function recordBabyWilson(k, n) {
    if (!n) return null;
    var z = 1.959964;
    var p = k / n;
    var z2 = z * z;
    var denom = 1 + z2 / n;
    var centre = (p + z2 / (2 * n)) / denom;
    var half = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / denom;
    return { lo: Math.max(0, centre - half), hi: Math.min(1, centre + half), half: half };
}

// "±3.1%" for a rate, '' when there is no data.
function recordBabyPlusMinus(k, n) {
    var w = recordBabyWilson(k, n);
    return w ? '±' + (100 * w.half).toFixed(1) + '%' : '';
}

// ---- recording order -----------------------------------------------------
// The record's date; rows fetched from the table carry none and sort by
// their row id, first.
function recordBabyRecordTime(r) {
    var t = r && r.date ? Date.parse(r.date) : NaN;
    return isNaN(t) ? (r && r.ts) || 0 : t;
}


// A record's countable parent entries per rarity, or null when the
// stats leave it out (either parent without a countable entry) — the
// same rule recordBabyInheritanceStats applies.
function recordBabyEntriesOfRecord(r) {
    if (!r || !r.breeder1 || !r.breeder2) return null;
    if (!Array.isArray(r.breeder1.traits) || !Array.isArray(r.breeder2.traits)) return null;
    var e = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    var p1 = 0, p2 = 0;
    [[r.breeder1.traits, 1], [r.breeder2.traits, 2]].forEach(function (side) {
        side[0].forEach(function (id) {
            id = String(id);
            if (RecordBabyNonInheritableTraits[recordBabyBaseNameOfTraitId(id)]) return;
            var rarity = recordBabyRarityOfTraitId(id);
            if (!rarity) return;
            e[rarity]++;
            if (side[1] === 1) p1++; else p2++;
        });
    });
    return (p1 && p2) ? e : null;
}

// ---- shared vs one-parent traits ------------------------------------------
// Is a trait BOTH parents have inherited more often than one only one
// parent has? Counted per unique trait (a shared trait is one chance,
// not two: a baby can't get the same trait twice). Records store only
// how many traits of each rarity the baby got, not which ones, so a
// rarity group can only be attributed when it is "pure": every trait
// of that rarity in that record is shared, or every one is one-parent.
// Mixed groups are counted separately and left out.
function recordBabySharedStats(pairKey) {
    var cells = {};
    RecordedBabyRarities.forEach(function (r) { cells[r] = { sharedK: 0, sharedN: 0, singleK: 0, singleN: 0 }; });
    var mixed = 0;
    visibleRecordedBabies().forEach(function (r) {
        if (pairKey && recordBabyPairKey(r) !== pairKey) return;
        if (!recordBabyEntriesOfRecord(r)) return; // the headline's gate
        var sets = [{}, {}];
        [r.breeder1.traits, r.breeder2.traits].forEach(function (list, i) {
            list.forEach(function (id) {
                id = String(id);
                if (RecordBabyNonInheritableTraits[recordBabyBaseNameOfTraitId(id)]) return;
                if (recordBabyRarityOfTraitId(id)) sets[i][id] = true;
            });
        });
        var counts = recordBabyCountsOf(r);
        RecordedBabyRarities.forEach(function (rarity) {
            var shared = 0, single = 0, seen = {};
            Object.keys(sets[0]).concat(Object.keys(sets[1])).forEach(function (id) {
                if (seen[id] || recordBabyRarityOfTraitId(id) !== rarity) return;
                seen[id] = true;
                if (sets[0][id] && sets[1][id]) shared++; else single++;
            });
            if (!shared && !single) return;
            if (shared && single) { mixed++; return; }
            var c = cells[rarity];
            if (shared) { c.sharedK += counts[rarity]; c.sharedN += shared; }
            else { c.singleK += counts[rarity]; c.singleN += single; }
        });
    });
    var all = { sharedK: 0, sharedN: 0, singleK: 0, singleN: 0 };
    RecordedBabyRarities.forEach(function (r) {
        ['sharedK', 'sharedN', 'singleK', 'singleN'].forEach(function (k) { all[k] += cells[r][k]; });
    });
    // Like-for-like test: only rarities that have BOTH kinds, so a
    // rarity difference can't pose as a sharing difference
    // (Cochran-Mantel-Haenszel, one degree of freedom).
    var num = 0, varSum = 0, strata = 0;
    RecordedBabyRarities.forEach(function (r) {
        var c = cells[r];
        if (!c.sharedN || !c.singleN) return;
        var n1 = c.sharedN, n2 = c.singleN, N = n1 + n2, m1 = Math.min(c.sharedK, n1) + Math.min(c.singleK, n2);
        if (N < 2) return;
        strata++;
        num += Math.min(c.sharedK, n1) - n1 * m1 / N;
        varSum += n1 * n2 * m1 * (N - m1) / (N * N * (N - 1));
    });
    var p = (strata && varSum > 0) ? 2 * (1 - recordBabyNormalCdf(Math.abs(num) / Math.sqrt(varSum))) : null;
    return { cells: cells, all: all, mixed: mixed, strata: strata, p: p };
}

// Standard normal CDF (Abramowitz-Stegun 7.1.26 erf, |error| < 1.5e-7).
function recordBabyNormalCdf(z) {
    var x = Math.abs(z) / Math.SQRT2;
    var t = 1 / (1 + 0.3275911 * x);
    var erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

function renderRecordBabySharedBreakdown(parent, pairKey) {
    var st = recordBabySharedStats(pairKey);
    if (!st.all.sharedN && !st.all.singleN) return;
    var body = document.createElement('div');
    body.id = 'recordBabySharedBreakdown';
    parent.appendChild(body);
    var title = document.createElement('div');
    title.className = 'recordBabyChartTitle';
    title.textContent = 'Traits both parents have vs one parent';
    body.appendChild(title);
    var table = document.createElement('table');
    table.className = 'recordBabyBreakdownTable recordBabySharedTable';
    var head = document.createElement('tr');
    ['Rarity', 'Both parents', 'One parent'].forEach(function (h) {
        var th = document.createElement('th');
        th.textContent = h;
        head.appendChild(th);
    });
    table.appendChild(head);
    function cell(k, n) {
        if (!n) return '\u2014';
        return recordBabyPct(k, n) + ' ' + recordBabyPlusMinus(k, n) + ' (' + k + '/' + n + ')';
    }
    function row(label, cls, c) {
        var tr = document.createElement('tr');
        [label, cell(c.sharedK, c.sharedN), cell(c.singleK, c.singleN)].forEach(function (text, i) {
            var td = document.createElement('td');
            if (i === 0 && cls) {
                var span = document.createElement('span');
                span.className = cls;
                span.textContent = text;
                td.appendChild(span);
            } else td.textContent = text;
            tr.appendChild(td);
        });
        table.appendChild(tr);
        return tr;
    }
    ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'].forEach(function (r) {
        var c = st.cells[r];
        if (c.sharedN || c.singleN) row(r, 'recordBabyStat' + r, c);
    });
    row('All', null, st.all).className = 'recordBabyBreakdownTotal';
    body.appendChild(table);
    var note = document.createElement('div');
    note.className = 'recordBabyBreakdownRules';
    var text = 'Chance per trait; a trait both parents have counts once.';
    if (st.p !== null) {
        text += ' Same-rarity comparison: ' + recordBabyFmtP(st.p)
            + (st.p < 0.05 ? ' (a real difference, not chance).' : ' (could still be chance).');
    } else {
        text += ' No rarity has both kinds yet, so sharing can\u2019t be told apart from rarity.';
    }
    if (st.mixed) text += ' ' + st.mixed + ' rarity group' + (st.mixed === 1 ? '' : 's') + ' mixing both kinds left out (records don\u2019t say which trait was inherited).';
    note.textContent = text;
    body.appendChild(note);
}

// ---- the chart -------------------------------------------------------------
// "Chance over time": one line per rarity plus the average, each point
// the running rate after that baby, with the average's 95% range as a
// faint band. Rarity colours are the sheet's own (they carry identity
// everywhere else on this sheet); Impressive and Exceptional sit close
// in hue, so each line also has its own dash pattern, and the legend
// names every line. Drawn with the app's Chart.js (2.9) — when that
// CDN script is unavailable the expander says so and the table above
// still carries every number.
var recordBabyChart = null;

// ---- streaks and drift -------------------------------------------------
// Replaces the running-average chart (a cumulative average flattens out
// and hides everything after the first few dozen babies). Per counted
// baby, in recording order: k = traits it inherited, n = countable
// traits on both parents (the headline's gate and counting).
//   Drift  the rate over a rolling window of babies, against the
//          overall rate and the range chance alone would give a window
//          that size; plus earlier half vs recent half.
//   Streaks a baby is "good" when it inherited more than its expected
//          share (k > n x overall rate). Longest good / poor runs vs
//          what chance predicts, and a runs test for streakiness.
function recordBabyPerBaby(pairKey) {
    var out = [];
    visibleRecordedBabies().filter(function (r) {
        return !pairKey || recordBabyPairKey(r) === pairKey;
    }).sort(function (a, b) { return recordBabyRecordTime(a) - recordBabyRecordTime(b); }).forEach(function (r) {
        var e = recordBabyEntriesOfRecord(r);
        if (!e) return;
        var c = recordBabyCountsOf(r), k = 0, n = 0;
        RecordedBabyRarities.forEach(function (rar) { k += c[rar]; n += e[rar]; });
        out.push({ k: k, n: n });
    });
    return out;
}

function recordBabyLongestRun(flags, value) {
    var best = 0, cur = 0;
    flags.forEach(function (f) { cur = f === value ? cur + 1 : 0; if (cur > best) best = cur; });
    return best;
}

// Typical longest run of a result with probability q over N tries.
function recordBabyExpectedLongestRun(N, q) {
    if (!(q > 0) || !(q < 1) || N < 1) return null;
    return Math.max(1, Math.log(N * (1 - q)) / Math.log(1 / q));
}

function recordBabyStreakDrift(pairKey) {
    var babies = recordBabyPerBaby(pairKey);
    var N = babies.length, K = 0, M = 0;
    babies.forEach(function (b) { K += b.k; M += b.n; });
    var out = { N: N, rate: M ? K / M : null, window: 0, labels: [], rolling: [], lo: [], hi: [], outside: 0 };
    if (!M || N < 2) return out;
    var p = K / M;
    // Drift: rolling window.
    var W = Math.max(10, Math.min(40, Math.round(N / 6)));
    out.window = W;
    if (N >= W + 5) {
        var wk = 0, wn = 0;
        for (var i = 0; i < N; i++) {
            wk += babies[i].k; wn += babies[i].n;
            if (i >= W) { wk -= babies[i - W].k; wn -= babies[i - W].n; }
            if (i < W - 1) continue;
            var half = 1.959964 * Math.sqrt(p * (1 - p) / wn);
            var rate = wk / wn;
            out.labels.push(i + 1);
            out.rolling.push(100 * rate);
            out.lo.push(100 * Math.max(0, p - half));
            out.hi.push(100 * Math.min(1, p + half));
            if (rate < p - half || rate > p + half) out.outside++;
        }
    }
    // Drift: earlier half vs recent half (two-proportion z test).
    var h = Math.floor(N / 2), k1 = 0, n1 = 0, k2 = 0, n2 = 0;
    babies.forEach(function (b, i) { if (i < h) { k1 += b.k; n1 += b.n; } else { k2 += b.k; n2 += b.n; } });
    if (n1 && n2) {
        var pp = (k1 + k2) / (n1 + n2);
        var se = Math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2));
        out.halves = { early: k1 / n1, recent: k2 / n2, p: se > 0 ? 2 * (1 - recordBabyNormalCdf(Math.abs(k1 / n1 - k2 / n2) / se)) : 1 };
    }
    // Streaks.
    var flags = babies.map(function (b) { return b.k > b.n * p; });
    var good = flags.filter(Boolean).length, poor = N - good;
    var q = good / N;
    out.streaks = {
        good: good, poor: poor,
        hot: recordBabyLongestRun(flags, true), cold: recordBabyLongestRun(flags, false),
        hotExpected: recordBabyExpectedLongestRun(N, q), coldExpected: recordBabyExpectedLongestRun(N, 1 - q)
    };
    // Wald-Wolfowitz runs test.
    if (good && poor) {
        var R = 1;
        for (var j = 1; j < N; j++) if (flags[j] !== flags[j - 1]) R++;
        var mu = 2 * good * poor / N + 1;
        var v = 2 * good * poor * (2 * good * poor - N) / (N * N * (N - 1));
        var z = v > 0 ? (R - mu) / Math.sqrt(v) : 0;
        out.runs = { R: R, expected: mu, z: z, p: 2 * (1 - recordBabyNormalCdf(Math.abs(z))) };
    }
    return out;
}

function recordBabyFmtP(p) {
    return p < 0.001 ? 'p < 0.001' : 'p = ' + p.toFixed(p < 0.01 ? 3 : 2);
}

function renderRecordBabyChart(holder, pairKey) {
    var wrap = document.createElement('div');
    wrap.className = 'recordBabyChartWrap';
    var title = document.createElement('div');
    title.className = 'recordBabyChartTitle';
    title.textContent = 'Streaks and drift';
    wrap.appendChild(title);
    holder.appendChild(wrap);
    if (recordBabyChart) { try { recordBabyChart.destroy(); } catch (e) { /* ignore */ } recordBabyChart = null; }
    var d = recordBabyStreakDrift(pairKey);
    function line(text, id) {
        var div = document.createElement('div');
        div.className = 'recordBabyBreakdownRules';
        if (id) div.id = id;
        div.textContent = text;
        wrap.appendChild(div);
        return div;
    }
    if (d.N < 20 || d.rate === null) {
        line('Streaks and drift appear once 20 or more babies are counted (' + d.N + ' so far).');
        return;
    }
    var pct = function (x) { return (100 * x).toFixed(1) + '%'; };
    // Drift summary.
    var drift = 'Drift: ';
    if (d.halves) {
        drift += 'earlier half ' + pct(d.halves.early) + ', recent half ' + pct(d.halves.recent)
            + ' (' + recordBabyFmtP(d.halves.p) + (d.halves.p < 0.05 ? ', a real change).' : ', no real change).');
    }
    line(drift, 'recordBabyDriftLine');
    // Streak summary.
    var st = d.streaks;
    var streak = 'Streaks: a good baby beat its expected share (' + st.good + ' good, ' + st.poor + ' poor). Longest good run '
        + st.hot + (st.hotExpected ? ' (chance: about ' + Math.round(st.hotExpected) + ')' : '')
        + ', longest poor run ' + st.cold + (st.coldExpected ? ' (chance: about ' + Math.round(st.coldExpected) + ')' : '') + '.';
    if (d.runs) {
        streak += d.runs.p < 0.05
            ? (d.runs.z < 0 ? ' Streakier than chance' : ' Alternates more than chance') + ' (' + recordBabyFmtP(d.runs.p) + ').'
            : ' No sign of streaks beyond chance (' + recordBabyFmtP(d.runs.p) + ').';
    }
    line(streak, 'recordBabyStreakLine');
    if (!d.rolling.length) return;
    if (typeof window.Chart !== 'function') {
        line('The chart couldn’t load right now; the lines above have the numbers.');
        return;
    }
    var box = document.createElement('div');
    box.className = 'recordBabyChartBox';
    var canvas = document.createElement('canvas');
    canvas.id = 'recordBabyChartCanvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Inheritance chance over the last ' + d.window + ' babies, against the overall ' + pct(d.rate));
    box.appendChild(canvas);
    wrap.appendChild(box);
    line('Line: chance over the last ' + d.window + ' babies. Shaded: where chance alone keeps it around the overall '
        + pct(d.rate) + '. Outside the shading ' + d.outside + ' of ' + d.rolling.length + ' times (about '
        + Math.round(0.05 * d.rolling.length) + ' expected; neighbouring points share babies).', 'recordBabyDriftNote');
    var ink = getComputedStyle(holder).color || '#e8e8e8';
    var overall = d.rolling.map(function () { return 100 * d.rate; });
    recordBabyChart = new window.Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: d.labels,
            datasets: [
                { label: 'Chance range', data: d.hi, borderWidth: 0, pointRadius: 0, fill: '+1',
                  backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(0,0,0,0)', recordBabyBand: true },
                { label: 'range low', data: d.lo, borderWidth: 0, pointRadius: 0, fill: false,
                  borderColor: 'rgba(0,0,0,0)', recordBabyBand: true },
                { label: 'Overall', data: overall, borderColor: 'rgba(200,200,200,0.8)', borderDash: [6, 4], borderWidth: 2,
                  pointRadius: 0, fill: false, lineTension: 0 },
                { label: 'Last ' + d.window + ' babies', data: d.rolling, borderColor: '#19c2c2', borderWidth: 3,
                  pointRadius: 0, pointHitRadius: 8, fill: false, lineTension: 0 }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false, animation: false,
            legend: {
                position: 'bottom',
                labels: {
                    fontColor: ink, boxWidth: 18,
                    filter: function (item, chart) { return item.text !== 'range low'; }
                }
            },
            tooltips: {
                mode: 'index', intersect: false,
                filter: function (item, chart) { return !chart.datasets[item.datasetIndex].recordBabyBand; },
                callbacks: {
                    title: function (items) { return items.length ? 'Babies ' + Math.max(1, items[0].label - d.window + 1) + '–' + items[0].label : ''; },
                    label: function (item, chart) { return chart.datasets[item.datasetIndex].label + ': ' + Number(item.yLabel).toFixed(1) + '%'; }
                }
            },
            hover: { mode: 'index', intersect: false },
            scales: {
                xAxes: [{
                    scaleLabel: { display: true, labelString: 'Baby', fontColor: ink },
                    ticks: { fontColor: ink, maxTicksLimit: 8, autoSkip: true, maxRotation: 0 },
                    gridLines: { display: false }
                }],
                yAxes: [{
                    ticks: { fontColor: ink, beginAtZero: true, maxTicksLimit: 6, callback: function (v) { return v + '%'; } },
                    gridLines: { color: 'rgba(128,128,128,0.18)', zeroLineColor: 'rgba(128,128,128,0.35)' }
                }]
            }
        }
    });
}

function recordBabyPct(num, den) {
    if (!den) return '—';
    return (100 * num / den).toFixed(1) + '%';
}

function renderRecordBabyStats() {
    var holder = document.getElementById('recordBabyStats');
    if (!holder) return;
    recordBabyRosterSigCache = null; // the roster may have changed since the last render
    renderRecordBabyPairFilter();
    var s = recordBabyInheritanceStats(recordBabyPairFilter());
    holder.innerHTML = '';
    var avg = document.createElement('div');
    avg.className = 'recordBabyStatsAvg';
    avg.textContent = 'Average inheritance chance: ' + recordBabyPct(s.totalBabies, s.totalEntries)
        + (s.totalEntries ? ' ' + recordBabyPlusMinus(s.totalBabies, s.totalEntries) : '');
    holder.appendChild(avg);
    var line = document.createElement('div');
    ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'].forEach(function (rarity, i) {
        if (i) line.appendChild(document.createTextNode(' · '));
        var word = document.createElement('span');
        word.className = 'recordBabyStat' + rarity;
        word.textContent = rarity;
        line.appendChild(word);
        line.appendChild(document.createTextNode(' ' + recordBabyPct(s.babies[rarity], s.entries[rarity])
            + (s.entries[rarity] ? ' ' + recordBabyPlusMinus(s.babies[rarity], s.entries[rarity]) : '')));
    });
    holder.appendChild(line);
    var basis = document.createElement('div');
    basis.className = 'recordBabyStatsBasis';
    basis.textContent = 'From ' + s.usable + ' of ' + s.considered + (s.considered === 1 ? ' record' : ' records')
        + (s.usable < s.considered ? ' (' + (s.considered - s.usable) + ' missing a parent\u2019s trait list)' : '')
        + '. \u00b1 = 95% range; more babies narrow it.';
    holder.appendChild(basis);
    renderRecordBabyStatsBreakdown(s);
    renderRecordBabyRecovery();
}

// The worked calculation behind the stats block, in the collapsed
// expander at the bottom of the sheet. It reads the SAME computed
// object the headline renders (recordBabyInheritanceStats' return),
// so the breakdown and the headline can never disagree, and it is
// re-rendered on every stats render — new record, delete, fetch
// merge — because renderRecordBabyStats is the sheet's one stats
// entry point.
// ---- KaTeX for the breakdown's equations -----------------------------
// Loaded lazily, the first time the breakdown expander is opened —
// the app has no reason to carry a math library for a sheet most
// sessions never expand. The load follows the app's splash-guard
// discipline (the wiki / map dataset loaders): a fired load event
// is NOT proof the library arrived — the host's bot check can
// answer a script request with its HTML splash — so the load counts
// only when the katex global has actually registered. Anything
// short of that leaves the state unloaded (the next open retries)
// and the breakdown keeps its plain-text spelled-out lines, which
// carry every number with its label either way: the typesetting is
// presentation, never the only copy of the math.
var RecordBabyKatexCssUrl = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
var RecordBabyKatexJsUrl = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
var recordBabyKatexState = 'idle'; // idle | loading | loaded

function recordBabyKatexReady() {
    return typeof window !== 'undefined' && !!window.katex && typeof window.katex.render === 'function';
}

function ensureRecordBabyKatex() {
    if (recordBabyKatexReady()) { recordBabyKatexState = 'loaded'; return; }
    if (recordBabyKatexState === 'loading') return;
    recordBabyKatexState = 'loading';
    if (!document.getElementById('recordBabyKatexCss')) {
        var link = document.createElement('link');
        link.id = 'recordBabyKatexCss';
        link.rel = 'stylesheet';
        link.href = RecordBabyKatexCssUrl;
        document.head.appendChild(link);
    }
    var s = document.createElement('script');
    s.src = RecordBabyKatexJsUrl;
    s.onload = function () {
        if (recordBabyKatexReady()) {
            recordBabyKatexState = 'loaded';
            // Re-render so the equations typeset now the library is
            // here (a no-op if the sheet is not on screen).
            renderRecordBabyStats();
        } else {
            // A splash or an empty answer: not loaded, not latched —
            // the next expander open tries again, and the plain-text
            // lines stay up in the meantime.
            recordBabyKatexState = 'idle';
        }
    };
    s.onerror = function () { recordBabyKatexState = 'idle'; };
    document.head.appendChild(s);
}

// One equation element: typeset with KaTeX when the library is
// ready, the same equation as plain text when it is not (or if the
// typeset itself throws) — the expander is never left broken or
// blank waiting on a CDN.
function recordBabyFormulaElement(tex, plainText) {
    var div = document.createElement('div');
    div.className = 'recordBabyFormula';
    if (recordBabyKatexReady()) {
        try {
            window.katex.render(tex, div, { throwOnError: false });
            if (div.textContent) return div;
        } catch (e) { /* fall through to the plain text */ }
        div.innerHTML = '';
    }
    div.textContent = plainText;
    return div;
}

function renderRecordBabyStatsBreakdown(s) {
    var body = document.getElementById('recordBabyStatsBreakdownBody');
    if (!body) return;
    body.innerHTML = '';
    // One rule, one table. Every number in the headline comes from
    // the same computed object, so the two can never disagree.
    var rule = document.createElement('div');
    rule.className = 'recordBabyBreakdownRules';
    rule.textContent = 'Chance at a rarity = traits the babies inherited at that rarity \u00f7 that rarity\u2019s traits on both parents, added up over every counted record. Inbred, Bastard and Married never count (they can\u2019t be inherited).';
    body.appendChild(rule);
    body.appendChild(recordBabyFormulaElement(
        '\\text{chance} = \\frac{\\text{traits inherited}}{\\text{Parent 1 traits} + \\text{Parent 2 traits}}',
        'chance = traits inherited \u00f7 (Parent 1 traits + Parent 2 traits)'));
    var table = document.createElement('table');
    table.className = 'recordBabyBreakdownTable';
    var head = document.createElement('tr');
    // One pair: a column per noble, by name. Every pair: the parents
    // differ from record to record, so only the combined count means
    // anything.
    var named = !!(s.pairNames && s.pairNames.length === 2);
    var parentHead = named ? s.pairNames[0] + ' + ' + s.pairNames[1] : 'Both parents';
    ['Rarity', 'Inherited', parentHead, 'Chance'].forEach(function (h) {
        var th = document.createElement('th');
        th.textContent = h;
        head.appendChild(th);
    });
    table.appendChild(head);
    function addRow(label, cls, inherited, p1, p2, pct) {
        var tr = document.createElement('tr');
        var cells = [label, String(inherited), named ? p1 + ' + ' + p2 + ' = ' + (p1 + p2) : String(p1 + p2), pct];
        cells.forEach(function (text, i) {
            var td = document.createElement('td');
            if (i === 0 && cls) {
                var span = document.createElement('span');
                span.className = cls;
                span.textContent = text;
                td.appendChild(span);
            } else {
                td.textContent = text;
            }
            tr.appendChild(td);
        });
        table.appendChild(tr);
        return tr;
    }
    var p1Total = 0, p2Total = 0;
    ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'].forEach(function (rarity) {
        p1Total += s.entriesParent1[rarity];
        p2Total += s.entriesParent2[rarity];
        addRow(rarity, 'recordBabyStat' + rarity, s.babies[rarity], s.entriesParent1[rarity], s.entriesParent2[rarity],
            recordBabyPct(s.babies[rarity], s.entries[rarity]) + (s.entries[rarity] ? ' ' + recordBabyPlusMinus(s.babies[rarity], s.entries[rarity]) : ''));
    });
    addRow('All', null, s.totalBabies, p1Total, p2Total, recordBabyPct(s.totalBabies, s.totalEntries)
        + (s.totalEntries ? ' ' + recordBabyPlusMinus(s.totalBabies, s.totalEntries) : '')).className = 'recordBabyBreakdownTotal';
    body.appendChild(table);
    var notes = document.createElement('div');
    notes.className = 'recordBabyBreakdownRules';
    notes.textContent = 'Records counted: ' + s.usable + ' of ' + s.considered
        + '. A record is left out when either parent\u2019s trait list is missing.'
        + (s.totalExcluded ? ' Inbred/Bastard/Married traits skipped: ' + s.totalExcluded + '.' : '')
        + ' \u00b1 is a 95% range.';
    body.appendChild(notes);
    renderRecordBabySharedBreakdown(body, recordBabyPairFilter());
    // The chart draws only while the expander is open (a canvas in a
    // hidden box has no size); opening the expander re-renders.
    var section = document.getElementById('recordBabyStatsBreakdown');
    if (section && section.style.display !== 'none') renderRecordBabyChart(body, recordBabyPairFilter());
}

function toggleRecordBabyBreakdown() {
    var body = document.getElementById('recordBabyStatsBreakdown');
    if (!body) return;
    var opening = body.style.display === 'none';
    body.style.display = opening ? '' : 'none';
    var btn = document.getElementById('recordBabyBreakdownToggle');
    if (btn) btn.setAttribute('aria-expanded', opening ? 'true' : 'false');
    // First open starts the KaTeX lazy load; when it lands, the
    // breakdown re-renders typeset (see ensureRecordBabyKatex).
    if (opening) ensureRecordBabyKatex();
    if (opening) renderRecordBabyStats();
}

// ---- records list -----------------------------------------------------
// Titled "Recorded Babies (N)", paged 10 at a time, most recent first,
// inside a bounded scroll container. The stats block above it (and the
// Export button at the very bottom of the sheet, below the pager)
// always cover ALL records, not the page.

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
        // Parent names: stored with device-born records; for a row
        // fetched from the table (trait lists only) they are matched
        // from the roster by trait list. Fetched rows carry no date.
        var names = recordBabyPairNames(r);
        var pairText = (names[0] === '?' && names[1] === '?') ? 'Unknown parents' : names[0] + ' + ' + names[1];
        if (r.date || !r.fetched) {
            var when = r.date ? new Date(r.date) : new Date(r.ts || 0);
            head.textContent = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                + ' \u2014 ' + pairText;
        } else {
            head.textContent = pairText;
        }
        row.appendChild(head);
        if (r.sent !== true) {
            var unsent = document.createElement('div');
            unsent.className = 'recordBabyHint';
            unsent.textContent = 'Not uploaded yet — it retries on its own.';
            row.appendChild(unsent);
        }
        if (r.recovered) {
            var rec = document.createElement('div');
            rec.className = 'recordBabyHint';
            rec.textContent = 'Parent traits restored from ' + (r.recovered.source === 'record' ? 'another record of the same parent' : 'the roster')
                + (r.repairPending ? ' — updating the server copy.' : '.');
            row.appendChild(rec);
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
        'BabyTraits', 'Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal', 'RestoredParentLists'];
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
            counts.Mythical, counts.Legendary, counts.Exceptional, counts.Impressive, counts.Normal,
            (r.recovered && Array.isArray(r.recovered.sides)) ? r.recovered.sides.join(' ') : ''
        ];
        lines.push(row.map(recordBabyCsvCell).join(','));
    });
    return lines.join('\n');
}

function exportRecordedBabiesCsv() {
    recordBabyDeliverCsv(buildRecordedBabiesCsv(), 'record_babies');
}

// The old code called a global download() from downloadObjects.js —
// a file index.html never loads — so tapping Export threw and did
// nothing at all. Delivery is self-contained here now. In an
// installed (standalone) Android PWA, programmatic blob-anchor
// downloads are often swallowed, so standalone mode hands the CSV to
// the share sheet as a file when the device supports file sharing —
// that always lands somewhere the player can keep it. Everywhere
// else the anchor download runs, with the anchor IN the document (a
// detached anchor's click is dropped by some Android browsers) and
// the object URL revoked only after a delay.
function recordBabyDeliverCsv(csv, filename) {
    // A plain download is what the player asked for, in every mode:
    // the anchor download runs FIRST, always. (The earlier build led
    // with the share sheet in standalone/PWA mode, which reads as
    // "send it to someone", not "save the file".) The share sheet is
    // only a fallback for an engine where the download demonstrably
    // cannot trigger — creating the object URL or clicking the
    // anchor throws — and it is never offered otherwise.
    try {
        recordBabyAnchorDownload(csv, filename);
        return;
    } catch (e) { /* download could not trigger — fall through to share */ }
    var file = null;
    try { file = new File([csv], filename + '.csv', { type: 'text/csv' }); } catch (e) { /* older engines */ }
    if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function () { /* nothing left to try */ });
    }
}

function recordBabyAnchorDownload(csv, filename) {
    var url = window.URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = filename + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); window.URL.revokeObjectURL(url); }, 4000);
}

// ---- Screen Parrot baby auto-read -------------------------------------
// Matthew's overlay app serves the latest tap-capture at
// http://127.0.0.1:<port>/latest.png and its timestamp at /status.
// While this sheet is open and the toggle is on, poll /status about
// once a second; a capture newer than the last one processed
// (persisted, so reopening the sheet never re-reads the same shot —
// including one taken before the sheet was opened) is read FAST:
// only the baby's name plate and the inherited-trait icon row are
// looked at, and icon matching checks only the selected parents'
// trait pool. Reads accumulate per baby name (a second screenshot
// of the same baby — e.g. after scrolling its trait row — merges
// in, duplicates ignored) as a pending entry he saves or clears by
// hand; nothing auto-saves. An unreachable parrot is a quiet status
// line, never an error, and the manual count flow is untouched.
// (This lived on the Upload Screenshot sheet in v1.364/v1.365;
// Matthew moved it here — the noble-sheet auto-read is hidden for
// now, the service worker's loopback passthrough stays.)
//
// The two read regions, as fractions of the capture (the game UI is
// fixed-proportion in portrait, so fractions hold across phone
// resolutions; validated against Matthew's 945x2048 Noble Baby
// screenshot). The preview under the toggle outlines exactly these
// boxes on the last capture.
var RecordBabyParrotRegions = {
    name: { x0: 0.195, x1: 0.685, y0: 0.098, y1: 0.148 },
    traits: { x0: 0.305, x1: 0.975, y0: 0.745, y1: 0.855 }
};
var RecordBabyParrotPendingKey = 'RecordBabyParrotPending';
var recordBabyParrotTimer = null;
var recordBabyParrotPollBusy = false;
var recordBabyParrotInitDone = false;
var recordBabyParrotPreviewUrl = null;
var recordBabyParrotOcrWorkerPromise = null;
var recordBabyParrotTemplateEls = {}; // trait name -> template <img>

function recordBabyParrotEnabled() {
    var toggle = document.getElementById('screenParrotToggle');
    return !toggle || toggle.checked;
}
function recordBabyParrotPort() {
    var port = parseInt(localStorage.getItem('screenParrotPort'), 10);
    return (port >= 1 && port <= 65535) ? port : 8765;
}
function recordBabyParrotSetStatus(text) {
    var el = document.getElementById('screenParrotStatus');
    if (el && el.textContent !== text) el.textContent = text;
}
// The steady-state line must not stomp a capture result he hasn't
// read yet: it only replaces the checking / unreachable / connected
// family of messages.
function recordBabyParrotSetConnected(text) {
    var el = document.getElementById('screenParrotStatus');
    if (!el) return;
    var cur = el.textContent || '';
    if (cur.indexOf('Screen Parrot connected') === 0
        || cur.indexOf('Screen Parrot: checking') === 0
        || cur.indexOf('Screen Parrot not reachable') === 0
        || cur.indexOf('Screen Parrot not running') === 0
        || cur === '') {
        el.textContent = text;
    }
}
function recordBabyParrotSheetOpen() {
    var sheet = document.getElementById('recordBabiesSheet');
    return !!(sheet && sheet.style.display === 'block' && sheet.classList.contains('active'));
}
function recordBabyParrotInit() {
    var toggle = document.getElementById('screenParrotToggle');
    if (toggle) toggle.checked = localStorage.getItem('screenParrotEnabled') !== '0';
    var portField = document.getElementById('screenParrotPort');
    if (portField) portField.value = recordBabyParrotPort();
    recordBabyParrotPositionRegions();
    renderRecordBabyParrotPending();
    if (!recordBabyParrotInitDone) {
        recordBabyParrotInitDone = true;
        window.addEventListener('hashchange', recordBabyParrotSyncPolling);
    }
    recordBabyParrotSyncPolling();
}
function recordBabyParrotToggleChanged() {
    localStorage.setItem('screenParrotEnabled', recordBabyParrotEnabled() ? '1' : '0');
    recordBabyParrotSyncPolling();
}
function recordBabyParrotPortChanged() {
    var portField = document.getElementById('screenParrotPort');
    var port = portField ? parseInt(portField.value, 10) : NaN;
    if (!(port >= 1 && port <= 65535)) port = 8765;
    localStorage.setItem('screenParrotPort', String(port));
    if (portField) portField.value = port;
    if (recordBabyParrotTimer) recordBabyParrotPoll();
}
function recordBabyParrotSyncPolling() {
    var shouldPoll = recordBabyParrotEnabled() && window.location.hash === '#recordBabies';
    if (shouldPoll && !recordBabyParrotTimer) {
        recordBabyParrotPoll();
        recordBabyParrotTimer = setInterval(recordBabyParrotPoll, 1000);
    } else if (!shouldPoll && recordBabyParrotTimer) {
        clearInterval(recordBabyParrotTimer);
        recordBabyParrotTimer = null;
        if (!recordBabyParrotEnabled()) recordBabyParrotSetStatus('Screen Parrot auto-read off');
    }
}
async function recordBabyParrotFetch(path) {
    var controller = (typeof AbortController === 'function') ? new AbortController() : null;
    var abortTimer = controller ? setTimeout(function () { controller.abort(); }, 3000) : null;
    try {
        return await fetch('http://127.0.0.1:' + recordBabyParrotPort() + path, {
            cache: 'no-store',
            signal: controller ? controller.signal : undefined
        });
    } finally {
        if (abortTimer) clearTimeout(abortTimer);
    }
}
async function recordBabyParrotPoll() {
    if (recordBabyParrotPollBusy) return;
    recordBabyParrotPollBusy = true;
    try {
        var res = await recordBabyParrotFetch('/status');
        if (!res.ok) throw new Error('status ' + res.status);
        var status = await res.json();
        if (!status || typeof status !== 'object') throw new Error('bad status payload');
        if (status.running === false) {
            recordBabyParrotSetConnected('Screen Parrot not running');
            return;
        }
        var lastCapture = status.lastCapture || null;
        var processed = localStorage.getItem('screenParrotLastCapture');
        var isNew = !!lastCapture && lastCapture !== processed
            && (!processed || !(Date.parse(lastCapture) <= Date.parse(processed)));
        if (!isNew) {
            recordBabyParrotSetConnected(lastCapture
                ? 'Screen Parrot connected'
                : 'Screen Parrot connected — waiting for a capture');
            return;
        }
        // The sheet must be the one on screen while reading; defer
        // this capture to a later poll without marking it processed.
        if (!recordBabyParrotSheetOpen()) return;
        var imgRes = await recordBabyParrotFetch('/latest.png');
        if (!imgRes.ok) throw new Error('latest.png ' + imgRes.status);
        var blob = await imgRes.blob();
        if (!blob || !blob.size || (blob.type && blob.type.indexOf('image/') !== 0)) {
            throw new Error('latest.png was not an image');
        }
        // Mark processed once fetched: a capture that fails to read
        // is reported once in the status line, never retried every
        // second.
        localStorage.setItem('screenParrotLastCapture', lastCapture);
        await recordBabyParrotProcess(blob);
    } catch (e) {
        // Not reachable (app off, wrong port, no capture server):
        // one quiet line, keep polling, never disturb the sheet. The
        // error name rides along so a phone report is self-describing
        // (TypeError = network/PNA block, AbortError = timeout).
        var why = (e && e.name && e.name !== 'Error') ? e.name
            : (e && e.message) ? e.message : 'Error';
        recordBabyParrotSetConnected('Screen Parrot not reachable (' + why + ')');
    } finally {
        recordBabyParrotPollBusy = false;
    }
}

// The preview outlines are positioned from the same region fractions
// the reader crops, so what he sees is exactly what is read.
function recordBabyParrotPositionRegions() {
    [['recordBabyParrotRegionName', RecordBabyParrotRegions.name],
     ['recordBabyParrotRegionTraits', RecordBabyParrotRegions.traits]].forEach(function (pair) {
        var el = document.getElementById(pair[0]);
        if (!el) return;
        var r = pair[1];
        el.style.left = (r.x0 * 100) + '%';
        el.style.top = (r.y0 * 100) + '%';
        el.style.width = ((r.x1 - r.x0) * 100) + '%';
        el.style.height = ((r.y1 - r.y0) * 100) + '%';
    });
}
function recordBabyParrotShowPreview(blob) {
    var wrap = document.getElementById('recordBabyParrotPreviewWrap');
    var img = document.getElementById('recordBabyParrotPreviewImg');
    if (!wrap || !img) return;
    if (recordBabyParrotPreviewUrl) URL.revokeObjectURL(recordBabyParrotPreviewUrl);
    recordBabyParrotPreviewUrl = URL.createObjectURL(blob);
    img.src = recordBabyParrotPreviewUrl;
    wrap.style.display = 'block';
}
function recordBabyParrotHidePreview() {
    var wrap = document.getElementById('recordBabyParrotPreviewWrap');
    if (wrap) wrap.style.display = 'none';
}

// ---- pending babies (accumulate per name, save by hand) -------------

function loadRecordBabyParrotPending() {
    try {
        var parsed = JSON.parse(localStorage[RecordBabyParrotPendingKey] || '[]');
        return Array.isArray(parsed) ? parsed.filter(function (e) {
            return e && e.name && Array.isArray(e.traits);
        }) : [];
    } catch (e) {
        return [];
    }
}
function storeRecordBabyParrotPending(list) {
    try { localStorage[RecordBabyParrotPendingKey] = JSON.stringify(list); } catch (e) { /* ignore */ }
}
function recordBabyParrotCountsOf(entry) {
    var counts = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    entry.traits.forEach(function (t) {
        if (counts[t.rarity] !== undefined) counts[t.rarity]++;
    });
    return counts;
}
function renderRecordBabyParrotPending() {
    var holder = document.getElementById('recordBabyParrotPending');
    if (!holder) return;
    var list = loadRecordBabyParrotPending();
    if (!list.length) {
        holder.innerHTML = '';
        return;
    }
    holder.innerHTML = list.map(function (entry, i) {
        var chips = entry.traits.map(function (t) {
            return '<span class="recordBabyTraitChip recordBabyStat' + t.rarity + '">'
                + recordBabyEsc(t.name) + ' ' + t.rarity + '</span>';
        }).join('');
        return '<div class="recordBabyRecordRow recordBabyParrotPendingRow">'
            + '<div class="recordBabyRecordHead">' + recordBabyEsc(entry.name)
            + ' — ' + recordBabyEsc(recordBabyCountsText({ counts: recordBabyParrotCountsOf(entry) }))
            + ' (' + (entry.screenshots || 1) + ' screenshot' + ((entry.screenshots || 1) === 1 ? '' : 's') + ')</div>'
            + '<div>' + chips + '</div>'
            + '<button type="button" class="editBtn" onclick="saveRecordBabyParrotPending(' + i + ')">Save</button> '
            + '<button type="button" class="recordBabyDelete" onclick="clearRecordBabyParrotPending(' + i + ')">Clear</button>'
            + '</div>';
    }).join('');
}
function saveRecordBabyParrotPending(index) {
    var list = loadRecordBabyParrotPending();
    var entry = list[index];
    if (!entry) return;
    if (!RecordBabyPairState.XX || !RecordBabyPairState.XY) {
        alert('Select Breeder 1 and Breeder 2 first.');
        return;
    }
    saveRecordedBabyRecord(recordBabyParrotCountsOf(entry), entry.name);
    list.splice(index, 1);
    storeRecordBabyParrotPending(list);
    renderRecordBabyParrotPending();
    recordBabyParrotSetStatus('Saved ' + entry.name + ' — record posted.');
}
function clearRecordBabyParrotPending(index) {
    var list = loadRecordBabyParrotPending();
    if (!list[index]) return;
    list.splice(index, 1);
    storeRecordBabyParrotPending(list);
    renderRecordBabyParrotPending();
}

// ---- the fast read: name plate + trait row only ----------------------

// The selected parents' trait pool: name -> rarities carried. Trait
// IDs are name+rarity ("WiseLegendary"); parse the rarity suffix off
// directly — TraitList is only built once the Trait Builder opens,
// so it cannot be the source here.
function recordBabyParrotParentPool() {
    var pool = {};
    [RecordBabyPairState.XX, RecordBabyPairState.XY].forEach(function (noble) {
        if (!noble || typeof noble.GetTraitIdArray !== 'function') return;
        var ids = [];
        try { ids = noble.GetTraitIdArray() || []; } catch (e) { ids = []; }
        ids.forEach(function (id) {
            if (typeof id !== 'string') return;
            for (var i = 0; i < RecordedBabyRarities.length; i++) {
                var rarity = RecordedBabyRarities[i];
                if (id.length > rarity.length && id.slice(-rarity.length) === rarity) {
                    var name = id.slice(0, -rarity.length);
                    if (!pool[name]) pool[name] = {};
                    pool[name][rarity] = true;
                    break;
                }
            }
        });
    });
    return pool;
}

// One persistent OCR worker for the sheet: creating a Tesseract
// worker is the slow part (core + language load), recognising the
// small name crop is not. The noble parser creates and terminates
// its own worker per parse; this one is kept for the session.
function recordBabyParrotOcrWorker() {
    if (!recordBabyParrotOcrWorkerPromise) {
        recordBabyParrotOcrWorkerPromise = (async function () {
            var worker = await Tesseract.createWorker('eng');
            await worker.setParameters({
                tessedit_pageseg_mode: '6',
                tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 \',.-'
            });
            return worker;
        })().catch(function (e) {
            recordBabyParrotOcrWorkerPromise = null;
            throw e;
        });
    }
    return recordBabyParrotOcrWorkerPromise;
}

async function recordBabyParrotReadName(img) {
    if (typeof Tesseract === 'undefined') return '';
    var r = RecordBabyParrotRegions.name;
    var sx = Math.round(r.x0 * img.naturalWidth);
    var sy = Math.round(r.y0 * img.naturalHeight);
    var sw = Math.round((r.x1 - r.x0) * img.naturalWidth);
    var sh = Math.round((r.y1 - r.y0) * img.naturalHeight);
    // Upscale the small crop ~2x: OCR reads the plate's bold name far
    // more reliably at that size, and the crop is tiny either way.
    var scale = Math.max(1, Math.min(3, 1000 / sw));
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    // Grayscale: dark text on the pale plate, colour only adds noise.
    var data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    var px = data.data;
    for (var i = 0; i < px.length; i += 4) {
        var g = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) | 0;
        px[i] = px[i + 1] = px[i + 2] = g;
    }
    ctx.putImageData(data, 0, 0);
    var worker = await recordBabyParrotOcrWorker();
    var ret = await worker.recognize(canvas);
    var text = (ret && ret.data && ret.data.text) || '';
    // The plate's first line is the name; "No Role, Single" sits
    // under it. Take the first line that reads like a name.
    var lines = text.split('\n');
    for (var j = 0; j < lines.length; j++) {
        var line = lines[j].replace(/[^A-Za-z0-9 '.-]/g, ' ').replace(/\s+/g, ' ').trim();
        if (line.length >= 2 && /[A-Za-z]/.test(line)) return line;
    }
    return '';
}

// Template <img> per pool trait name, cached for the session in a
// rendered-but-invisible holder on this sheet (cv.imread reads the
// element's rendered size, so the holder must not be display:none).
// Same icon URLs as the noble parser, including Formidable's
// parser-only template.
function recordBabyParrotTemplateUrl(name) {
    if (name === 'Formidable') {
        return BaseUrl('assets/Templates/icon_lg_traits_formidable_template.png') + '?v=1';
    }
    return BaseUrl('assets/Icons/icon_lg_traits_')
        + name.toLowerCase().replaceAll('-', '').replaceAll(' ', '')
            .replaceAll('(', '_').replaceAll(')', '').replaceAll('.', '')
        + IconUrlSuffix;
}
async function recordBabyParrotEnsureTemplates(names) {
    var holder = document.getElementById('recordBabyParrotTemplates');
    var fresh = [];
    names.forEach(function (name) {
        if (recordBabyParrotTemplateEls[name]) return;
        var img = document.createElement('img');
        img.id = 'babyParrotTemplate-' + name.replace(/[^A-Za-z0-9]/g, '');
        img.setAttribute('data-name', name);
        img.src = recordBabyParrotTemplateUrl(name);
        img.style.width = '136px';
        holder.appendChild(img);
        recordBabyParrotTemplateEls[name] = img;
        fresh.push(img);
    });
    // Settle from current state, exactly like waitForTemplateImages:
    // an already-finished image never fires load/error again.
    await Promise.all(fresh.map(function (img) {
        return img.complete ? Promise.resolve() : new Promise(function (res) {
            img.addEventListener('load', res, { once: true });
            img.addEventListener('error', res, { once: true });
        });
    }));
    return names.map(function (name) { return recordBabyParrotTemplateEls[name]; })
        .filter(function (el) { return el && el.naturalWidth; });
}

// Match ONLY the parents' pool against the trait-row band. The
// baby screen's icons are far smaller than a noble screen's: on
// the 945px reference capture the art matches the trait templates
// at ~0.58 of the parser's 136px reference (icon art ~79px), so
// scale is pinned to image width by the fixed-proportion UI
// (cols/1630) and probed at four nearby scales per template.
// Matching is grayscale on a right-hand crop of the template
// (x .40-.85, y .25-.75): the crown badge covers the icon's
// top-left and the Mythical badge its bottom centre, and on the
// reference capture this crop separates the four real traits
// (0.77-0.86) from every pool distractor (<=0.72, and those peak
// below the icon row). Peaks are therefore also restricted to the
// row's vertical window inside the band. Threshold 0.74 sits
// between the two groups; a native Screen Parrot PNG is cleaner
// than the chat-compressed reference JPEG these numbers came from.
var recordBabyParrotTemplateMats = {};
function recordBabyParrotTemplateMat(el) {
    var name = el.getAttribute('data-name');
    if (recordBabyParrotTemplateMats[name]) return recordBabyParrotTemplateMats[name];
    el.style.width = el.naturalWidth + 'px';
    void el.offsetWidth;
    var full = cv.imread(el.id);
    var roi = new cv.Rect(full.cols * 0.40, full.rows * 0.25,
        full.cols * 0.45, full.rows * 0.50);
    var crop = full.roi(roi);
    var gray = new cv.Mat();
    cv.cvtColor(crop, gray, cv.COLOR_RGBA2GRAY, 0);
    crop.delete();
    full.delete();
    recordBabyParrotTemplateMats[name] = gray;
    return gray;
}

async function recordBabyParrotMatchTraits(img, pool) {
    var names = Object.keys(pool);
    var els = await recordBabyParrotEnsureTemplates(names);
    var debug = { scale: null, candidates: [] };
    if (!els.length || typeof cv === 'undefined' || !cv.Mat) {
        return { traits: [], debug: debug };
    }
    var full = cv.imread(img);
    var r = RecordBabyParrotRegions.traits;
    var bx = Math.round(r.x0 * full.cols);
    var by = Math.round(r.y0 * full.rows);
    var bw = Math.round((r.x1 - r.x0) * full.cols);
    var bh = Math.round((r.y1 - r.y0) * full.rows);
    var band = full.roi(new cv.Rect(bx, by, bw, bh));
    var bandGray = new cv.Mat();
    cv.cvtColor(band, bandGray, cv.COLOR_RGBA2GRAY, 0);
    try {
        var prior = Math.max(0.35, Math.min(1.1, full.cols / 1630));
        debug.scale = prior;
        var candidates = [];
        els.forEach(function (el) {
            var name = el.getAttribute('data-name');
            var base = recordBabyParrotTemplateMat(el);
            [0.88, 0.96, 1.04, 1.12].forEach(function (factor) {
                var scale = prior * factor;
                var templ = new cv.Mat();
                cv.resize(base, templ, new cv.Size(
                    Math.max(4, Math.round(136 * scale * 0.45)),
                    Math.max(4, Math.round(136 * scale * 0.50))),
                    0, 0, cv.INTER_AREA);
                var dst = new cv.Mat();
                var mask = new cv.Mat();
                cv.matchTemplate(bandGray, templ, dst, cv.TM_CCOEFF_NORMED, mask);
                // Icon row window: crop-top y for a real icon sits
                // at ~0.44 of the band height on the reference;
                // text and panels below the row are not icons.
                var yMin = Math.round(0.28 * band.rows);
                var yMax = Math.round(0.60 * band.rows);
                if (yMin > 0) {
                    var above = dst.roi(new cv.Rect(0, 0, dst.cols, Math.min(yMin, dst.rows)));
                    above.setTo(new cv.Scalar(-1));
                    above.delete();
                }
                if (yMax < dst.rows) {
                    var below = dst.roi(new cv.Rect(0, yMax, dst.cols, dst.rows - yMax));
                    below.setTo(new cv.Scalar(-1));
                    below.delete();
                }
                // Peaks for this name at this scale: the same trait
                // can appear at two rarities in the row, never
                // twice at one rarity. Blank each peak's
                // neighbourhood and repeat (bounded).
                for (var peak = 0; peak < 4; peak++) {
                    var mm = cv.minMaxLoc(dst);
                    if (mm.maxVal < 0.74) break;
                    candidates.push({
                        name: name,
                        x: mm.maxLoc.x,
                        y: mm.maxLoc.y,
                        score: mm.maxVal,
                        scale: scale
                    });
                    var blank = Math.round(0.45 * 136 * scale);
                    var x0 = Math.max(0, mm.maxLoc.x - blank);
                    var y0 = Math.max(0, mm.maxLoc.y - blank);
                    var x1 = Math.min(dst.cols, mm.maxLoc.x + blank);
                    var y1 = Math.min(dst.rows, mm.maxLoc.y + blank);
                    var region = dst.roi(new cv.Rect(x0, y0, x1 - x0, y1 - y0));
                    region.setTo(new cv.Scalar(-1));
                    region.delete();
                }
                dst.delete();
                mask.delete();
                templ.delete();
            });
        });

        // Rarity from the frame ring (the noble parser's
        // classifier). The match locates the icon centre (crop
        // x .40-.85 / y .25-.75 of the template, centre at .5/.5);
        // the coloured frame ring sits at ~0.10 of image width
        // across on the reference capture, so the classifier is
        // handed geometry for that frame size, retrying a step
        // either side if the ring is inconclusive. Accepted only
        // at a rarity the parents actually carry for that trait —
        // a baby inherits parent entries, so a read outside the
        // pool is a misread, not a record.
        candidates.sort(function (a, b) { return b.score - a.score; });
        var accepted = [];
        var usedKeys = {};
        candidates.forEach(function (cand) {
            var tw = 136 * cand.scale;
            var ccx = cand.x + 0.10 * tw;
            var ccy = cand.y + 0.25 * tw;
            var rarity = null;
            var paleGold = false;
            if (typeof classifyTraitFrameRarity === 'function') {
                [0.10, 0.09, 0.11].forEach(function (frameFrac) {
                    if (rarity) return;
                    var frame = frameFrac * full.cols;
                    var tCols = 0.56 * frame;
                    var tRows = 0.48 * frame;
                    var cls = classifyTraitFrameRarity(band,
                        ccx + 0.5 * tCols - frame / 2,
                        ccy + (0.27 / 0.48) * tRows - frame / 2,
                        tCols, tRows);
                    if (cls.rarity) rarity = cls.rarity;
                    if (cls.paleGold) paleGold = true;
                });
            }
            if (!rarity && paleGold) rarity = 'Normal';
            var poolRarities = Object.keys(pool[cand.name] || {});
            if (!rarity && poolRarities.length === 1) rarity = poolRarities[0];
            debug.candidates.push({
                name: cand.name, rarity: rarity, score: cand.score,
                x: cand.x, y: cand.y, scale: cand.scale
            });
            if (!rarity || !pool[cand.name][rarity]) return;
            var key = cand.name + rarity;
            if (usedKeys[key]) return;
            for (var i = 0; i < accepted.length; i++) {
                var dx = cand.x - accepted[i].x;
                var dy = cand.y - accepted[i].y;
                if (Math.hypot(dx, dy) < 50 * cand.scale) return;
            }
            usedKeys[key] = true;
            accepted.push({ name: cand.name, rarity: rarity, x: cand.x, y: cand.y, score: cand.score });
        });
        accepted.sort(function (a, b) { return a.x - b.x; });
        return {
            traits: accepted.map(function (a) { return { name: a.name, rarity: a.rarity }; }),
            debug: debug
        };
    } finally {
        bandGray.delete();
        band.delete();
        full.delete();
    }
}

async function recordBabyParrotProcess(blob) {
    var started = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    recordBabyParrotShowPreview(blob);
    var img = new Image();
    var objectUrl = URL.createObjectURL(blob);
    try {
        await new Promise(function (resolve, reject) {
            img.onload = resolve;
            img.onerror = reject;
            img.src = objectUrl;
        });
    } catch (e) {
        URL.revokeObjectURL(objectUrl);
        recordBabyParrotSetStatus('Screen Parrot capture could not be decoded — nothing recorded.');
        return;
    }
    try {
        var name = '';
        try {
            name = await recordBabyParrotReadName(img);
        } catch (e) {
            name = '';
        }
        if (!RecordBabyPairState.XX || !RecordBabyPairState.XY) {
            recordBabyParrotSetStatus(name
                ? 'Read “' + name + '” — pick Breeder 1 and Breeder 2 first, then tap the parrot again.'
                : 'Screen Parrot capture received — pick Breeder 1 and Breeder 2 first, then tap the parrot again.');
            window.__recordBabyParrotLastRead = { name: name, traits: [], ms: 0, blocked: 'no-pair' };
            return;
        }
        if (!name) {
            recordBabyParrotSetStatus('Capture read: no baby name found — not a Noble Baby screen? Nothing recorded.');
            window.__recordBabyParrotLastRead = { name: '', traits: [], ms: 0, blocked: 'no-name' };
            return;
        }
        var pool = recordBabyParrotParentPool();
        var result = await recordBabyParrotMatchTraits(img, pool);
        var elapsed = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - started);
        window.__recordBabyParrotLastRead = {
            name: name, traits: result.traits, ms: elapsed,
            scale: result.debug.scale, candidates: result.debug.candidates
        };
        if (!result.traits.length) {
            recordBabyParrotSetStatus('Read “' + name + '” but no parent-pool traits found in the trait row — nothing recorded.');
            return;
        }
        var list = loadRecordBabyParrotPending();
        var entry = null;
        list.forEach(function (e) {
            if (e.name.toLowerCase() === name.toLowerCase()) entry = e;
        });
        if (!entry) {
            entry = { name: name, traits: [], screenshots: 0 };
            list.push(entry);
        }
        var have = {};
        entry.traits.forEach(function (t) { have[t.name + t.rarity] = true; });
        var added = 0;
        result.traits.forEach(function (t) {
            if (!have[t.name + t.rarity]) {
                entry.traits.push(t);
                have[t.name + t.rarity] = true;
                added++;
            }
        });
        entry.screenshots = (entry.screenshots || 0) + 1;
        storeRecordBabyParrotPending(list);
        renderRecordBabyParrotPending();
        recordBabyParrotSetStatus('Read ' + entry.name + ': '
            + recordBabyCountsText({ counts: recordBabyParrotCountsOf(entry) })
            + ' (' + elapsed + ' ms' + (added < result.traits.length ? ', duplicates ignored' : '')
            + ') — pending below, tap Save when done.');
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
