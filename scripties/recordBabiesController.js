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
    // Screen Parrot collect row: sync the remembered port. No
    // polling or detection — collecting is one manual button.
    recordBabyCollectInit();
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

// The one save path: manual count entry and a Screen Parrot
// collected baby both land here, so the record shape and the
// auto-post are identical either way. babyName (collected babies)
// rides the post payload into the baby_name column so table rows
// can be matched back to Screen Parrot records by name.
// babyTraits, when the baby's actual inherited traits are
// known (collected), is the trait-id list in the same shape as the
// parents' lists; manual count entry leaves it absent.
function buildRecordedBabyRecord(pair, counts, babyName, babyTraits, ts) {
    var now = ts || Date.now();
    var record = {
        id: recordedBabyNewId(),
        ts: now,
        date: new Date(now).toISOString(),
        breeder1: recordBabyParentSnapshot(pair.XX),
        breeder2: recordBabyParentSnapshot(pair.XY),
        counts: counts,
        sent: false
    };
    if (babyName) record.babyName = babyName;
    // An explicitly collected list is stored even when empty: a
    // baby read with zero inherited traits is a valid record with
    // all-zero counts and an empty list, distinct from a manual
    // count entry that never had a list (null here).
    if (Array.isArray(babyTraits)) record.babyTraits = babyTraits.slice();
    var recordAccount = recordBabyAccount();
    if (recordAccount) record.account = recordAccount;
    return record;
}

function saveRecordedBabyRecord(counts, babyName) {
    saveRecordedBabyRecords([buildRecordedBabyRecord(RecordBabyPairState, counts, babyName, null, null)]);
}

// Store a batch of built records and kick the outbox once — a
// Screen Parrot collect importing X babies is one list write and
// one bulk drain, not X of each.
function saveRecordedBabyRecords(records) {
    if (!records.length) return;
    var list = loadRecordedBabies();
    records.forEach(function (record) { list.push(record); });
    storeRecordedBabies(list);
    // A new save is the most recent record — jump back to page 1.
    RecordBabyPage = 1;
    renderRecordedBabiesList();
    // Auto-post to the record_babies table (no toggle). On failure
    // the records stay in the outbox and the retry triggers pick
    // them up.
    flushRecordBabyOutbox();
}

function deleteRecordedBaby(id) {
    // Delete here AND on the server (account-scoped endpoint), so
    // cleanup never needs SQL. The server id/ref are still hidden
    // locally: if the server call fails, or an unsent post lands
    // late, the next fetch must not resurrect the record here.
    var list = loadRecordedBabies();
    var removed = null;
    list.forEach(function (r) { if (r && r.id === id) removed = r; });
    if (!removed) return;
    var label = removed.babyName ? '"' + removed.babyName + '"' : 'this record';
    if (!window.confirm('Delete ' + label + '? This removes it from this device and the server.')) return;
    var kept = list.filter(function (r) { return !(r && r.id === id); });
    if (removed.serverId) hideRecordBabyServerId(removed.serverId);
    hideRecordBabyClientRef(recordBabyClientRefOf(removed));
    storeRecordedBabies(kept);
    renderRecordedBabiesList();
    var api = recordBabyApi();
    if (removed.serverId && api && recordBabySignedIn()) {
        api('deleteRecordBaby', { method: 'POST', body: { id: removed.serverId } }).then(function (res) {
            if (!(res && res.ok && !res.html && res.json && res.json.ok === true)) {
                setRecordBabyFetchStatus('Deleted here; the server delete did not go through \u2014 the row stays hidden on this device.');
            }
        }, function () {
            setRecordBabyFetchStatus('Deleted here; the server delete did not go through \u2014 the row stays hidden on this device.');
        });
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
    // The baby's own inherited traits, when they were read (Screen
    // Parrot collect) rather than counted by hand: trait-id strings
    // as a JSON string, the XX / XY shape. The server stores it in
    // the baby_traits column once that migration has run and drops
    // it before — the counts above land either way.
    if (Array.isArray(record.babyTraits)) {
        var babyIds = [];
        record.babyTraits.forEach(function (entry) {
            var id = recordBabyTraitIdOf(entry);
            if (id !== null && babyIds.indexOf(id) === -1) babyIds.push(id);
        });
        // Sent even when empty ("[]"): a collected zero-trait baby
        // is a real empty list, not a missing one.
        payload.babyTraits = JSON.stringify(babyIds);
    }
    // The baby's name, when it was read (Screen Parrot collect):
    // stored in baby_name so a table row can be matched back to the
    // parrot record it came from. Manual records have no name and
    // post none. The server drops it until the column exists.
    if (record.babyName) payload.babyName = String(record.babyName).slice(0, 128);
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
    // The baby's own trait list heals like a parent's, when present.
    if (typeof record.babyTraits === 'string' || Array.isArray(record.babyTraits)) {
        var normalizedBaby = recordBabyNormalizeTraits(record.babyTraits);
        if (JSON.stringify(normalizedBaby) !== JSON.stringify(record.babyTraits)) {
            record.babyTraits = normalizedBaby;
            changed = true;
        }
    }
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
    // The baby's own trait list, same one-directional discipline: a
    // row list replaces the local one only when it parses and is at
    // least as long; a row without one (count-only record, or the
    // column not added yet) never wipes a local list. One difference
    // from the parents: an EMPTY row list is meaningful here — a
    // collected zero-trait baby posts "[]", while a manual record
    // posts no babyTraits at all and its row stays null — so "[]"
    // is adopted when the local record has no list (or an empty
    // one), marking it as a baby whose traits are known to be none.
    if (typeof row.baby_traits === 'string' && row.baby_traits) {
        var adoptedBabyTraits = recordBabyAdoptRowTraits(record.babyTraits, row.baby_traits);
        if (Array.isArray(adoptedBabyTraits) && adoptedBabyTraits.length) {
            record.babyTraits = adoptedBabyTraits;
        } else if (!Array.isArray(record.babyTraits)
            && Array.isArray(recordBabyParseTraitArrayStrict(row.baby_traits))) {
            record.babyTraits = [];
        }
    }
    // The baby's name, same one-directional discipline: a row name
    // fills a missing local name, a null row name (manual record,
    // or the column not added yet) never wipes a known one.
    if (!record.babyName && typeof row.baby_name === 'string' && row.baby_name) {
        record.babyName = row.baby_name;
    }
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
// already on this device do not count as added). Missing counts the
// device-born records whose server rows are gone (phase 5); they are
// flagged for the sheet prompt, never auto-re-uploaded.
var recordBabyLastFetchAdded = 0;
var recordBabyLastFetchPruned = 0;
var recordBabyLastFetchMissing = 0;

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
//   Phase 5 — missing-on-server flag: a device-born record marked
//     sent whose server id is ABSENT from the returned rows has
//     lost its table row (deleted by SQL, or a server wipe). It is
//     FLAGGED, never silently re-queued: auto-re-upload resurrected
//     rows Matthew had deliberately deleted. The sheet surfaces
//     "N local records are not on the server" with explicit
//     Re-upload / Discard actions; until he chooses, list and
//     stats are unchanged. Only run when the fetch read EVERY page
//     (complete): the endpoint pages at 500 rows, and treating "on
//     a later page" as "gone" re-posted the oldest records.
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
        // The baby's own trait list when the row carries one. An
        // empty list is kept: "[]" is a collected zero-trait baby
        // (its traits are known to be none), distinct from a null
        // count-only row that never had a list.
        var freshBabyTraits = (typeof row.baby_traits === 'string' && row.baby_traits)
            ? recordBabyParseTraitArrayStrict(row.baby_traits) : null;
        if (Array.isArray(freshBabyTraits)) fresh.babyTraits = freshBabyTraits;
        if (typeof row.baby_name === 'string' && row.baby_name) fresh.babyName = row.baby_name;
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

    // Phase 5: flag device-born records whose server row is gone —
    // only on a complete read of every page. No auto-requeue (see
    // the phase note above): the prompt in the sheet decides.
    var missing = 0;
    if (complete) {
        var returnedIds = {};
        (rows || []).forEach(function (row) { if (row && row.id) returnedIds[row.id] = true; });
        list.forEach(function (r) {
            if (!r || r.deleted || r.fetched) return;
            if (r.sent !== true || !r.serverId) return;
            if (returnedIds[r.serverId]) { delete r.missingOnServer; return; }
            if (!recordBabyOwnedBy(r, mergeAccount)) return;
            r.missingOnServer = true;
            missing++;
        });
    }

    recordBabyLastFetchAdded = added;
    recordBabyLastFetchPruned = pruned;
    recordBabyLastFetchMissing = missing;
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
    recordBabyLastFetchMissing = 0;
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
                // Missing-on-server records are NOT re-uploaded
                // here: renderRecordedBabiesList surfaces the
                // prompt and Matthew chooses Re-upload or Discard.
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
var RecordBabyNonInheritableTraits = NonInheritableTraitNames; // shared exclusion (mainController.js)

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

// Rolling-window size for the drift chart. Unset = auto
// (a sixth of the babies, between 10 and 40); a set value is used
// exactly, clamped to 5..N so the chart always has a window.
var RecordBabyStreakWindowKey = 'RecordBabyStreakWindow';
function recordBabyStreakWindowSetting() {
    try {
        var v = parseInt(localStorage.getItem(RecordBabyStreakWindowKey), 10);
        return isFinite(v) && v > 0 ? v : null;
    } catch (e) { return null; }
}
function recordBabySetStreakWindow(v) {
    try {
        if (v === null) localStorage.removeItem(RecordBabyStreakWindowKey);
        else localStorage.setItem(RecordBabyStreakWindowKey, String(v));
    } catch (e) { /* storage unavailable: window just won't persist */ }
}

function recordBabyStreakDrift(pairKey) {
    var babies = recordBabyPerBaby(pairKey);
    var N = babies.length, K = 0, M = 0;
    babies.forEach(function (b) { K += b.k; M += b.n; });
    var out = { N: N, rate: M ? K / M : null, window: 0, windowAuto: true, labels: [], rolling: [], lo: [], hi: [], outside: 0 };
    if (!M || N < 2) return out;
    var p = K / M;
    // Drift: rolling window — Matthew's set size when he has chosen
    // one, else auto (a sixth of the babies, 10..40).
    var setW = recordBabyStreakWindowSetting();
    var W = setW === null
        ? Math.max(10, Math.min(40, Math.round(N / 6)))
        : Math.max(5, Math.min(N, setW));
    out.window = W;
    out.windowAuto = setW === null;
    if (N >= W) {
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
    // Re-rendering (window change) replaces the previous section in
    // place instead of stacking a second one.
    var prior = document.getElementById('recordBabyChartWrap');
    if (prior && prior.parentNode === holder) holder.removeChild(prior);
    var wrap = document.createElement('div');
    wrap.className = 'recordBabyChartWrap';
    wrap.id = 'recordBabyChartWrap';
    var head = document.createElement('div');
    head.className = 'recordBabyChartHead';
    var title = document.createElement('div');
    title.className = 'recordBabyChartTitle';
    title.textContent = 'Streaks and drift';
    head.appendChild(title);
    wrap.appendChild(head);
    holder.appendChild(wrap);
    if (recordBabyChart) { try { recordBabyChart.destroy(); } catch (e) { /* ignore */ } recordBabyChart = null; }
    var d = recordBabyStreakDrift(pairKey);
    if (d.N >= 20 && d.rate !== null) {
        // Compact window control on the title row: Window [-][40][+]
        // babies, plus a quiet "auto" to hand the size back. The
        // input always shows the effective window.
        var ctl = document.createElement('div');
        ctl.className = 'recordBabyWindowCtl';
        var lab = document.createElement('label');
        lab.htmlFor = 'recordBabyWindowInput';
        lab.textContent = 'Window';
        ctl.appendChild(lab);
        function stepBtn(text, delta, label) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'recordBabyWindowStep';
            b.textContent = text;
            b.setAttribute('aria-label', label);
            b.addEventListener('click', function () {
                recordBabySetStreakWindow(Math.max(5, d.window + delta));
                renderRecordBabyChart(holder, pairKey);
            });
            return b;
        }
        ctl.appendChild(stepBtn('\u2212', -5, 'Smaller window'));
        var input = document.createElement('input');
        input.id = 'recordBabyWindowInput';
        input.type = 'number';
        input.min = '5';
        input.max = String(Math.max(5, d.N));
        input.step = '1';
        input.value = String(d.window);
        input.setAttribute('aria-label', 'Rolling window, in babies');
        input.title = d.windowAuto
            ? 'Auto: a sixth of the babies, between 10 and 40. Type a size to fix it; clear it to return to auto.'
            : 'Fixed window. Clear it (or tap auto) to return to auto.';
        input.addEventListener('change', function () {
            var v = parseInt(input.value, 10);
            recordBabySetStreakWindow(isFinite(v) && v > 0 ? Math.max(5, v) : null);
            renderRecordBabyChart(holder, pairKey);
        });
        ctl.appendChild(input);
        ctl.appendChild(stepBtn('+', 5, 'Larger window'));
        var unit = document.createElement('span');
        unit.textContent = 'babies';
        ctl.appendChild(unit);
        var auto = document.createElement('button');
        auto.type = 'button';
        auto.className = 'recordBabyWindowAuto' + (d.windowAuto ? ' recordBabyWindowAutoOn' : '');
        auto.textContent = 'auto';
        auto.disabled = d.windowAuto;
        auto.title = 'Let the window size itself (a sixth of the babies, between 10 and 40)';
        auto.addEventListener('click', function () {
            recordBabySetStreakWindow(null);
            renderRecordBabyChart(holder, pairKey);
        });
        ctl.appendChild(auto);
        head.appendChild(ctl);
    }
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
    renderRecordBabyTraitBreakdown();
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

// ---- per-trait breakdown --------------------------------------------------
// The headline stats pool by rarity because count-only records never
// say WHICH traits a baby got. Records collected with Screen Parrot
// carry the baby's actual trait list (babyTraits), so for those the
// same math can run per individual trait+rarity: inherited = times
// the trait appears in the babies' lists, parent entries = times it
// appears across both parents' lists over the same records (a trait
// on both parents is 2 entries, exactly as the headline counts), and
// chance = inherited / parent entries. Only records with a non-null
// babyTraits take part — an empty list counts (a zero-trait baby
// still had parents whose traits could have been inherited, so it
// contributes denominators) — and the headline's per-parent gate
// applies unchanged: a record whose parent lists yield no countable
// entries on either side is left out entirely, since its
// denominators are unknowable. Inbred / Bastard / Married are
// excluded from both sides, as everywhere on this sheet. Traits the
// parents carry but no baby inherited stay in the table at 0% —
// that is the interesting data — and a trait a baby has that neither
// parent list shows (a misread, or a parent changed since) shows
// with 0 entries rather than vanishing.
function recordBabyPerTraitStats(pairKey) {
    var traits = {}; // traitId -> { id, name, rarity, inherited, entries }
    function cell(id) {
        if (!traits[id]) {
            traits[id] = {
                id: id,
                name: recordBabyBaseNameOfTraitId(id),
                rarity: recordBabyRarityOfTraitId(id),
                inherited: 0,
                entries: 0
            };
        }
        return traits[id];
    }
    function countableId(entry) {
        var id = recordBabyTraitIdOf(entry);
        if (!id || !recordBabyRarityOfTraitId(id)) return null;
        if (RecordBabyNonInheritableTraits[recordBabyBaseNameOfTraitId(id)]) return null;
        return id;
    }
    var withLists = 0;
    var included = 0;
    visibleRecordedBabies().forEach(function (r) {
        if (pairKey && recordBabyPairKey(r) !== pairKey) return;
        if (!r || !Array.isArray(r.babyTraits)) return;
        withLists++;
        if (!r.breeder1 || !r.breeder2) return;
        if (!Array.isArray(r.breeder1.traits) || !Array.isArray(r.breeder2.traits)) return;
        // The headline's per-parent gate, counted before anything is
        // accumulated so an excluded record touches neither side.
        var parentEntries = [[], []];
        [r.breeder1.traits, r.breeder2.traits].forEach(function (list, i) {
            list.forEach(function (entry) {
                var id = countableId(entry);
                if (id) parentEntries[i].push(id);
            });
        });
        if (!parentEntries[0].length || !parentEntries[1].length) return;
        included++;
        parentEntries.forEach(function (ids) {
            ids.forEach(function (id) { cell(id).entries++; });
        });
        // A baby never holds the same trait+rarity twice; count each
        // id once per record even if stored data repeats it.
        var seen = {};
        r.babyTraits.forEach(function (entry) {
            var id = countableId(entry);
            if (!id || seen[id]) return;
            seen[id] = true;
            cell(id).inherited++;
        });
    });
    var rarityRank = { Normal: 0, Impressive: 1, Exceptional: 2, Legendary: 3, Mythical: 4 };
    var rows = Object.keys(traits).map(function (id) { return traits[id]; });
    rows.sort(function (a, b) {
        return a.name.localeCompare(b.name) || rarityRank[b.rarity] - rarityRank[a.rarity];
    });
    return { withLists: withLists, included: included, rows: rows };
}

function renderRecordBabyTraitBreakdown() {
    var body = document.getElementById('recordBabyTraitBreakdownBody');
    if (!body) return;
    body.innerHTML = '';
    var st = recordBabyPerTraitStats(recordBabyPairFilter());
    var basis = document.createElement('div');
    basis.className = 'recordBabyBreakdownRules';
    if (!st.withLists) {
        basis.textContent = 'No babies with trait lists yet. Babies collected with Screen Parrot carry their actual traits, and each trait’s inheritance shows here.';
        body.appendChild(basis);
        return;
    }
    basis.textContent = 'Based on ' + st.included + (st.included === 1 ? ' baby' : ' babies') + ' with trait lists'
        + (st.included < st.withLists
            ? ' (' + (st.withLists - st.included) + ' left out: a parent’s trait list is missing)'
            : '')
        + '. Chance = times inherited ÷ times on the parents, over those babies. Inbred, Bastard and Married never count.';
    body.appendChild(basis);
    if (!st.rows.length) return;
    var table = document.createElement('table');
    table.className = 'recordBabyBreakdownTable recordBabyTraitTable';
    var head = document.createElement('tr');
    ['Trait', 'Inherited', 'Parent entries', 'Chance'].forEach(function (h) {
        var th = document.createElement('th');
        th.textContent = h;
        head.appendChild(th);
    });
    table.appendChild(head);
    st.rows.forEach(function (row) {
        var tr = document.createElement('tr');
        // Trait + rarity as the framed icon (Matthew, 2026-12-14):
        // the same icon asset and TraitTier frame classes the noble
        // cards use, frame colour carrying the rarity. Name + rarity
        // stay as title/alt so a long-press still identifies it, and
        // a missing icon file falls back to that text.
        var iconTd = document.createElement('td');
        var tier = { Normal: 0, Impressive: 1, Exceptional: 2, Legendary: 3, Mythical: 4 }[row.rarity];
        var img = document.createElement('img');
        img.className = 'traitIcon TraitTier' + tier;
        img.src = BaseUrl('assets/Icons/icon_lg_traits_')
            + row.name.toLowerCase().replaceAll('-', '').replaceAll(' ', '')
                .replaceAll('(', '_').replaceAll(')', '').replaceAll('.', '')
            + IconUrlSuffix;
        img.alt = row.name + ' ' + row.rarity;
        img.title = row.name + ' ' + row.rarity;
        img.onerror = function () {
            var span = document.createElement('span');
            span.className = 'recordBabyStat' + row.rarity;
            span.textContent = row.name + ' ' + row.rarity;
            iconTd.replaceChildren(span);
        };
        iconTd.appendChild(img);
        tr.appendChild(iconTd);
        [String(row.inherited), String(row.entries),
         recordBabyPct(row.inherited, row.entries)
            + (row.entries ? ' ' + recordBabyPlusMinus(row.inherited, row.entries) : '')
        ].forEach(function (text) {
            var td = document.createElement('td');
            td.textContent = text;
            tr.appendChild(td);
        });
        table.appendChild(tr);
    });
    body.appendChild(table);
}

function toggleRecordBabyTraitBreakdown() {
    var body = document.getElementById('recordBabyTraitBreakdown');
    if (!body) return;
    var opening = body.style.display === 'none';
    body.style.display = opening ? '' : 'none';
    var btn = document.getElementById('recordBabyTraitBreakdownToggle');
    if (btn) btn.setAttribute('aria-expanded', opening ? 'true' : 'false');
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

// Records flagged missing-on-server by a complete fetch (phase 5):
// surfaced with explicit Re-upload / Discard actions. Nothing is
// auto-re-uploaded (that resurrected SQL-deleted rows) and nothing
// is auto-discarded (a server wipe must stay recoverable).
function recordBabyMissingRecords() {
    return loadRecordedBabies().filter(function (r) { return r && r.missingOnServer; });
}

function renderRecordBabyMissingPrompt() {
    var el = document.getElementById('recordBabyMissingPrompt');
    if (!el) return;
    var missing = recordBabyMissingRecords();
    el.innerHTML = '';
    if (!missing.length) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    var text = document.createElement('div');
    text.textContent = missing.length + ' local record' + (missing.length === 1 ? ' is' : 's are')
        + ' not on the server (deleted there, or the server lost them).';
    el.appendChild(text);
    var reupload = document.createElement('button');
    reupload.type = 'button';
    reupload.id = 'recordBabyMissingReupload';
    reupload.textContent = 'Re-upload them';
    reupload.onclick = reuploadMissingRecordBabies;
    el.appendChild(reupload);
    var discard = document.createElement('button');
    discard.type = 'button';
    discard.id = 'recordBabyMissingDiscard';
    discard.textContent = 'Discard them';
    discard.onclick = discardMissingRecordBabies;
    el.appendChild(discard);
}

function reuploadMissingRecordBabies() {
    var list = loadRecordedBabies();
    var changed = 0;
    list.forEach(function (r) {
        if (r && r.missingOnServer) {
            delete r.missingOnServer;
            r.sent = false;
            delete r.serverId;
            changed++;
        }
    });
    if (!changed) return;
    storeRecordedBabies(list);
    renderRecordedBabiesList();
    flushRecordBabyOutbox();
}

function discardMissingRecordBabies() {
    var list = loadRecordedBabies();
    var kept = list.filter(function (r) {
        if (r && r.missingOnServer) {
            hideRecordBabyClientRef(recordBabyClientRefOf(r));
            return false;
        }
        return true;
    });
    if (kept.length === list.length) return;
    storeRecordedBabies(kept);
    renderRecordedBabiesList();
}

function renderRecordedBabiesList() {
    renderRecordBabyStats();
    renderRecordBabyMissingPrompt();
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
        var headText;
        if (r.date || !r.fetched) {
            var when = r.date ? new Date(r.date) : new Date(r.ts || 0);
            headText = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                + ' \u2014 ' + pairText;
        } else {
            headText = pairText;
        }
        // Collected babies carry their name — lead with it so a list
        // row matches the Screen Parrot record it came from.
        if (r.babyName) headText = r.babyName + ' \u2014 ' + headText;
        head.textContent = headText;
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
// then the baby's per-rarity inherited-trait counts. (BabyTraits is
// the baby's trait id list for records that have one — collected
// from Screen Parrot, or legacy v1.313 trait-list records; manual
// count records have no trait list — the counts are the data.)
function buildRecordedBabiesCsv() {
    var records = visibleRecordedBabies().slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    var header = ['Id', 'Date', 'BabyName', 'Breeder1', 'Breeder2', 'Breeder1Traits', 'Breeder2Traits',
        'BabyTraits', 'Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal', 'RestoredParentLists'];
    var lines = [header.map(recordBabyCsvCell).join(',')];
    records.forEach(function (r, i) {
        var counts = recordBabyCountsOf(r);
        var babyTraits = Array.isArray(r.babyTraits)
            ? r.babyTraits.map(function (entry) { return recordBabyTraitIdOf(entry); })
                .filter(function (id) { return id !== null; })
            : (Array.isArray(r.traits)
                ? r.traits.map(function (t) { return t.name + t.rarity; })
                : []);
        var row = [
            i + 1,
            r.date || '',
            r.babyName || '',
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

// ---- Screen Parrot: Collect Babies -----------------------------------
// Matthew's redesign (2026-12-13): the parrot does the reading on
// the phone and keeps the babies it has read (merged per baby) in
// its own saved list, served at http://127.0.0.1:<port>/babies.json.
// This sheet no longer watches captures or reads screenshots — one
// manual "Collect Babies" button fetches that list, offers the
// babies newer than the last collect (a persisted watermark, so
// coming back after recording 100 more never re-offers the whole
// list), and a popup report asks to import them as babies of a
// chosen pair — pre-filled with this sheet's pair, switchable in
// the popup before confirming. Confirming creates one record per
// baby through the normal save path (counts derived from the
// baby's trait list, the list itself stored on the record) and
// only then advances the watermark. Cancel changes nothing.

var RecordBabyCollectWatermarkKey = 'RecordBabyCollectWatermark';
var recordBabyCollectBusy = false;
var recordBabyCollectOffer = null; // { babies: [...], newestLastSeen: ms }

// The popup's own breeder-pair instance: starts as a copy of the
// sheet's pair, switchable without touching the sheet's pair (or
// the Nursery's) until the import is confirmed.
var RecordBabyCollectPairState = { XX: null, XY: null };
var RecordBabyCollectPairControl = {
    showNotes: false,
    get: function (slot) { return RecordBabyCollectPairState[slot]; },
    set: function (slot, noble) { RecordBabyCollectPairState[slot] = noble; },
    onPicked: function () { renderRecordBabyCollectParents(); }
};

function recordBabyCollectPort() {
    var port = parseInt(localStorage.getItem('screenParrotPort'), 10);
    return (port >= 1 && port <= 65535) ? port : 8765;
}

function recordBabyCollectInit() {
    var portField = document.getElementById('screenParrotPort');
    if (portField) portField.value = recordBabyCollectPort();
}

function recordBabyCollectPortChanged() {
    var portField = document.getElementById('screenParrotPort');
    var port = portField ? parseInt(portField.value, 10) : NaN;
    if (!(port >= 1 && port <= 65535)) port = 8765;
    if (portField) portField.value = port;
    localStorage.setItem('screenParrotPort', String(port));
}

function recordBabyCollectSetStatus(text) {
    var el = document.getElementById('recordBabyCollectStatus');
    if (el) el.textContent = text;
}

// The last-collected watermark: the newest parrot lastSeen already
// imported, as epoch ms (0 = never collected, offer everything).
function recordBabyCollectWatermark() {
    var stored = localStorage.getItem(RecordBabyCollectWatermarkKey);
    var ms = stored ? Date.parse(stored) : NaN;
    return isNaN(ms) ? 0 : ms;
}

function recordBabyCollectTimeText(ms) {
    return new Date(ms).toLocaleString([], {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
    });
}

// One parrot baby record, normalised: name, trait list (ids +
// display), counts derived from the trait list, seen times.
// Returns null for a record with no usable timestamp — it can
// never be watermark-filtered, so it is never offered.
function recordBabyCollectNormalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var lastSeen = Date.parse(raw.lastSeen || raw.firstSeen || '');
    if (isNaN(lastSeen)) return null;
    var firstSeen = Date.parse(raw.firstSeen || '');
    var traits = [];
    var seenIds = {};
    (Array.isArray(raw.traits) ? raw.traits : []).forEach(function (t) {
        if (!t || typeof t !== 'object') return;
        var rarity = RecordedBabyRarities.indexOf(t.rarity) !== -1 ? t.rarity : null;
        var name = t.traitName || t.name || '';
        var id = t.traitId || (name && rarity ? name + rarity : '');
        if (!id) return;
        // Screen Parrot v1.15 counts a detected-but-unidentified card
        // as traitId "Unknown<Rarity>": two of them share that id and
        // both count, so they are never deduped away.
        if (seenIds[id] && !/^Unknown/.test(id)) return;
        seenIds[id] = true;
        traits.push({ id: String(id), name: String(name || id), rarity: rarity });
    });
    var counts = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
    if (traits.length) {
        traits.forEach(function (t) { if (t.rarity) counts[t.rarity]++; });
    } else if (raw.counts && typeof raw.counts === 'object') {
        RecordedBabyRarities.forEach(function (rarity) {
            var n = parseInt(raw.counts[rarity], 10);
            counts[rarity] = (isNaN(n) || n < 0) ? 0 : n;
        });
    }
    var captureCount = parseInt(raw.captureCount, 10);
    return {
        name: String(raw.name || 'Unnamed baby'),
        traits: traits,
        counts: counts,
        firstSeen: isNaN(firstSeen) ? lastSeen : firstSeen,
        lastSeen: lastSeen,
        captureCount: (isNaN(captureCount) || captureCount < 1) ? 1 : captureCount
    };
}

async function collectBabiesFromParrot() {
    if (recordBabyCollectBusy) return;
    recordBabyCollectBusy = true;
    var port = recordBabyCollectPort();
    recordBabyCollectSetStatus('Asking Screen Parrot for its babies…');
    try {
        var fetchOpts = { cache: 'no-store' };
        if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
            fetchOpts.signal = AbortSignal.timeout(8000);
        }
        var res = await fetch('http://127.0.0.1:' + port + '/babies.json', fetchOpts);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var data = await res.json();
        var rawList = Array.isArray(data) ? data
            : (data && Array.isArray(data.babies) ? data.babies : null);
        if (!rawList) throw new Error('unexpected answer');
        var watermark = recordBabyCollectWatermark();
        var babies = [];
        var skipped = 0;
        rawList.forEach(function (raw) {
            var baby = recordBabyCollectNormalize(raw);
            if (!baby) { skipped++; return; }
            if (baby.lastSeen > watermark) babies.push(baby);
        });
        // Oldest first: the order they were recorded in, and the
        // order the records are created in.
        babies.sort(function (a, b) { return a.lastSeen - b.lastSeen; });
        if (!babies.length) {
            recordBabyCollectSetStatus(rawList.length
                ? 'No new babies — everything Screen Parrot has saved was already collected'
                    + (watermark ? ' (last collected up to ' + recordBabyCollectTimeText(watermark) + ').' : '.')
                : 'Screen Parrot has no babies saved yet — tap him over a Noble Baby screen first.');
            return;
        }
        recordBabyCollectOffer = {
            babies: babies,
            newestLastSeen: babies[babies.length - 1].lastSeen,
            skipped: skipped
        };
        RecordBabyCollectPairState.XX = RecordBabyPairState.XX;
        RecordBabyCollectPairState.XY = RecordBabyPairState.XY;
        recordBabyCollectSetStatus('');
        openRecordBabyCollectPopup();
    } catch (e) {
        recordBabyCollectSetStatus('Screen Parrot not reachable on port ' + port
            + ' — check the app is running and the port matches, then try again.');
    } finally {
        recordBabyCollectBusy = false;
    }
}

function recordBabyCollectParentName(slot) {
    var noble = RecordBabyCollectPairState[slot];
    return noble && noble.Name ? noble.Name : (slot === 'XX' ? 'Breeder 1' : 'Breeder 2');
}

// The selected parents' trait pool: the union of both nobles'
// trait ids (inherited + innate, the same list snapshotted onto
// the record at import). Null until both parents are picked —
// with one slot empty the pool is incomplete and flagging would
// cry wolf, so nothing flags until the pair is whole.
function recordBabyCollectParentPool() {
    var xx = RecordBabyCollectPairState.XX;
    var xy = RecordBabyCollectPairState.XY;
    if (!xx || !xy) return null;
    var pool = {};
    [xx, xy].forEach(function (noble) {
        var ids = [];
        try { ids = noble.GetTraitIdArray() || []; } catch (e) { ids = []; }
        ids.forEach(function (id) { pool[id] = true; });
    });
    return pool;
}

// A collected trait is out of pool when the selected parents
// carry no such trait+rarity — the tell of a misread (a junk
// non-baby capture once imported Brilliant Normal from parents
// with no Brilliant Normal). A trait whose rarity never read is
// out of pool by definition: it cannot be matched to the pool.
// Flagging is a warning only; importing stays Matthew's call.
function recordBabyCollectTraitOutOfPool(trait, pool) {
    if (!pool) return false;
    return !trait.rarity || !pool[trait.id];
}

function renderRecordBabyCollectList() {
    var offer = recordBabyCollectOffer;
    var list = document.getElementById('recordBabyCollectList');
    if (!list || !offer) return;
    var pool = recordBabyCollectParentPool();
    list.innerHTML = offer.babies.map(function (baby) {
        var totalTraits = baby.traits.length
            ? baby.traits.length
            : RecordedBabyRarities.reduce(function (sum, rarity) {
                return sum + (baby.counts[rarity] || 0);
            }, 0);
        var outOfPool = 0;
        var chips = baby.traits.length
            ? baby.traits.map(function (t) {
                var flagged = recordBabyCollectTraitOutOfPool(t, pool);
                if (flagged) outOfPool++;
                return '<span class="recordBabyCollectChip recordBabyCollectChip'
                    + recordBabyEsc(t.rarity || 'Normal')
                    + (flagged ? ' recordBabyCollectChipOutOfPool' : '') + '"'
                    + (flagged
                        ? ' title="' + (t.rarity
                            ? 'Not in the selected parents’ trait pool'
                            : 'Rarity not read — cannot match the parents’ trait pool') + '"'
                        : '')
                    + '>'
                    + (flagged ? '⚠ ' : '')
                    + recordBabyEsc(t.name)
                    + (t.rarity ? ' · ' + recordBabyEsc(t.rarity) : ' · rarity not read')
                    + '</span>';
            }).join('')
            : '<span class="recordBabyCollectCounts">'
                + recordBabyEsc(recordBabyCountsText({ counts: baby.counts })) + '</span>';
        return '<div class="recordBabyCollectBaby">'
            + '<div class="recordBabyCollectBabyHead">' + recordBabyEsc(baby.name)
            + ' <span class="recordBabyCollectBabyMeta">'
            + recordBabyEsc(recordBabyCollectTimeText(baby.lastSeen))
            + (baby.captureCount > 1 ? ' · ' + baby.captureCount + ' captures' : '')
            + '</span></div>'
            + '<div class="recordBabyCollectTraitCount">Traits: ' + totalTraits + '</div>'
            + (outOfPool
                ? '<div class="recordBabyCollectPoolNote">⚠ ' + outOfPool
                    + (outOfPool === 1 ? ' trait' : ' traits')
                    + ' not in parents’ pool</div>'
                : '')
            + '<div>' + chips + '</div>'
            + '</div>';
    }).join('')
    + (offer.skipped
        ? '<div class="recordBabyCollectBabyMeta">' + offer.skipped
            + ' saved record(s) had no timestamp and were not offered.</div>'
        : '');
}

function renderRecordBabyCollectParents() {
    if (typeof renderBreederPairSlot === 'function') {
        renderBreederPairSlot(RecordBabyCollectPairControl, 'XX', document.getElementById('collectBreeder1'));
        renderBreederPairSlot(RecordBabyCollectPairControl, 'XY', document.getElementById('collectBreeder2'));
    }
    var offer = recordBabyCollectOffer;
    var title = document.getElementById('recordBabyCollectTitle');
    if (title && offer) {
        var n = offer.babies.length;
        title.textContent = 'Import ' + n + (n === 1 ? ' baby' : ' babies')
            + ' as babies produced by ' + recordBabyCollectParentName('XX')
            + ' and ' + recordBabyCollectParentName('XY') + '?';
    }
    var bothPicked = !!(RecordBabyCollectPairState.XX && RecordBabyCollectPairState.XY);
    var confirm = document.getElementById('recordBabyCollectConfirm');
    if (confirm) confirm.disabled = !bothPicked;
    var note = document.getElementById('recordBabyCollectNote');
    if (note) {
        note.textContent = bothPicked
            ? 'Tap a breeder card’s swap button to change a parent before importing.'
            : 'Pick both parents to import.';
    }
    // Flags are judged against the selected pair, so switching a
    // parent re-renders the baby list against the new pool.
    renderRecordBabyCollectList();
}

function openRecordBabyCollectPopup() {
    var offer = recordBabyCollectOffer;
    if (!offer) return;
    // Renders the parent slots, the title, and the baby list with
    // its out-of-pool flags judged against the selected pair.
    renderRecordBabyCollectParents();
    var popup = document.getElementById('recordBabyCollectPopup');
    if (popup) popup.style.display = 'flex';
}

function closeRecordBabyCollectPopup() {
    var popup = document.getElementById('recordBabyCollectPopup');
    if (popup) popup.style.display = 'none';
    recordBabyCollectOffer = null;
}

function recordBabyCollectCancel() {
    closeRecordBabyCollectPopup();
    recordBabyCollectSetStatus('Collect cancelled — nothing imported.');
}

function recordBabyCollectConfirm() {
    var offer = recordBabyCollectOffer;
    if (!offer) return;
    if (!RecordBabyCollectPairState.XX || !RecordBabyCollectPairState.XY) return;
    var pair = { XX: RecordBabyCollectPairState.XX, XY: RecordBabyCollectPairState.XY };
    var records = offer.babies.map(function (baby) {
        return buildRecordedBabyRecord(
            pair,
            baby.counts,
            baby.name,
            // Unidentified cards keep their rarity count (baby.counts)
            // but no fake "Unknown<Rarity>" trait id is stored.
            baby.traits.filter(function (t) { return !/^Unknown/.test(t.id); })
                .map(function (t) { return t.id; }),
            baby.lastSeen
        );
    });
    // Records are stored (and queued for upload) first; only then
    // does the watermark advance past them, so a failure here can
    // never mark babies collected that were not recorded.
    saveRecordedBabyRecords(records);
    localStorage.setItem(
        RecordBabyCollectWatermarkKey,
        new Date(offer.newestLastSeen).toISOString()
    );
    var n = records.length;
    closeRecordBabyCollectPopup();
    recordBabyCollectSetStatus('Imported ' + n + (n === 1 ? ' baby' : ' babies')
        + ' as babies of ' + pair.XX.Name + ' and ' + pair.XY.Name + '.');
}
