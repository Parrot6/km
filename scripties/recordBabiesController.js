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
    list.forEach(function (r) {
        if (r && r.id === record.id) {
            r.sent = true;
            if (serverId) r.serverId = serverId;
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
    if (remaining <= 0) {
        recordBabyClearOutboxContinuation();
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
    var pending = visibleRecordedBabies().filter(function (r) { return r.sent !== true; });
    if (!pending.length) { recordBabyClearOutboxContinuation(); return Promise.resolve(); }
    var api = recordBabyApi();
    if (!api || !recordBabySignedIn()) return Promise.resolve();
    recordBabyFlushInFlight = true;
    var state = {
        total: pending.length, sent: 0,
        refusedStatus: null, refusedError: null,
        rateLimited: false, stopped: false, bulkDone: false
    };
    recordBabyUploadProgress(0, state.total);
    var drain = recordBabyBulkUnavailable
        ? recordBabyDrainSingle(api, pending, state)
        : recordBabyDrainBulk(api, pending, state);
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
    var list = loadRecordedBabies();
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
            r.sent = false;
            delete r.serverId;
            requeued++;
        });
    }

    recordBabyLastFetchAdded = added;
    recordBabyLastFetchPruned = pruned;
    recordBabyLastFetchRequeued = requeued;
    storeRecordedBabies(list);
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

function recordBabyInheritanceStats() {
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
    visibleRecordedBabies().forEach(function (r) {
        if (!r || !r.breeder1 || !r.breeder2) return;
        if (!Array.isArray(r.breeder1.traits) || !Array.isArray(r.breeder2.traits)) return;
        var recEntries = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        var recEntriesParent1 = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        var recEntriesParent2 = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        var recExcluded = { Normal: 0, Impressive: 0, Exceptional: 0, Legendary: 0, Mythical: 0 };
        [[r.breeder1.traits, recEntriesParent1], [r.breeder2.traits, recEntriesParent2]].forEach(function (side) {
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
        usable: usable, entries: entries, babies: babies,
        entriesParent1: entriesParent1, entriesParent2: entriesParent2,
        excluded: excluded, totalExcluded: totalExcluded,
        totalEntries: totalEntries, totalBabies: totalBabies
    };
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
    ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'].forEach(function (rarity, i) {
        if (i) line.appendChild(document.createTextNode(' · '));
        var word = document.createElement('span');
        word.className = 'recordBabyStat' + rarity;
        word.textContent = rarity;
        line.appendChild(word);
        line.appendChild(document.createTextNode(' ' + recordBabyPct(s.babies[rarity], s.entries[rarity])));
    });
    holder.appendChild(line);
    renderRecordBabyStatsBreakdown(s);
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
    var order = ['Mythical', 'Legendary', 'Exceptional', 'Impressive', 'Normal'];
    // Every number on screen is a real counted thing with its own
    // label — nothing is condensed into a single merged figure.
    // Per rarity: the traits inherited (the sheet's counts are
    // TRAIT counts — one baby can inherit 2 Mythical, and it is the
    // 2 that is counted), each parent's entries shown separately
    // before they are added, the per-record structure stated (each
    // parent's entries are counted once for every record), the
    // records counted, and the Inbred / Bastard / Married entries
    // left out shown as their own count.
    var counted = document.createElement('div');
    counted.className = 'recordBabyBreakdownParts';
    counted.textContent = 'Records counted: ' + s.usable;
    body.appendChild(counted);
    order.forEach(function (rarity) {
        var block = document.createElement('div');
        block.className = 'recordBabyBreakdownRarity';
        var parts = document.createElement('div');
        parts.className = 'recordBabyBreakdownParts';
        var word = document.createElement('span');
        word.className = 'recordBabyStat' + rarity;
        word.textContent = rarity;
        parts.appendChild(word);
        parts.appendChild(document.createTextNode(
            ' traits inherited: ' + s.babies[rarity]
            + '. ' + rarity + ' entries on Parent 1: ' + s.entriesParent1[rarity]
            + ', counted once for each of the ' + s.usable + ' records'
            + '. ' + rarity + ' entries on Parent 2: ' + s.entriesParent2[rarity]
            + ', counted once for each of the ' + s.usable + ' records'
            + '. Inbred, Bastard and Married entries left out of the ' + rarity + ' entries: ' + s.excluded[rarity] + '.'));
        block.appendChild(parts);
        var tex = '\\frac{\\text{' + s.babies[rarity] + ' ' + rarity + ' traits inherited}}'
            + '{\\text{' + s.entriesParent1[rarity] + ' ' + rarity + ' entries on Parent 1} + \\text{'
            + s.entriesParent2[rarity] + ' ' + rarity + ' entries on Parent 2}} = '
            + recordBabyPct(s.babies[rarity], s.entries[rarity]).replace('%', '\\%');
        var plain = s.babies[rarity] + ' ÷ (' + s.entriesParent1[rarity] + ' + ' + s.entriesParent2[rarity]
            + ') = ' + recordBabyPct(s.babies[rarity], s.entries[rarity]);
        block.appendChild(recordBabyFormulaElement(tex, plain));
        body.appendChild(block);
    });
    // The Average, spelled out the same way: the sum of the five
    // rarities' traits inherited over the sum of the five
    // rarities' entry pairs, every component visible.
    var avgBlock = document.createElement('div');
    avgBlock.className = 'recordBabyBreakdownRarity';
    var numSum = order.map(function (rarity) { return s.babies[rarity]; }).join(' + ');
    var denPairs = order.map(function (rarity) {
        return '(' + s.entriesParent1[rarity] + ' + ' + s.entriesParent2[rarity] + ')';
    }).join(' + ');
    var avgParts = document.createElement('div');
    avgParts.className = 'recordBabyBreakdownParts';
    avgParts.textContent = 'Average: traits inherited in total: ' + numSum + ' = ' + s.totalBabies
        + '. Parent entries in total: ' + denPairs + ' = ' + s.totalEntries
        + '. Inbred, Bastard and Married entries left out in total: ' + s.totalExcluded + '.';
    avgBlock.appendChild(avgParts);
    var avgTex = '\\frac{\\text{(' + numSum + ') traits inherited in total}}'
        + '{\\text{' + denPairs + ' parent entries in total}} = '
        + recordBabyPct(s.totalBabies, s.totalEntries).replace('%', '\\%');
    var avgPlain = '(' + numSum + ') ÷ ' + denPairs + ' = ' + recordBabyPct(s.totalBabies, s.totalEntries);
    avgBlock.appendChild(recordBabyFormulaElement(avgTex, avgPlain));
    body.appendChild(avgBlock);
    var rules = document.createElement('div');
    rules.className = 'recordBabyBreakdownRules';
    rules.textContent = 'Each percentage is the traits inherited at that rarity divided by the '
        + 'parent trait entries counted at that rarity. An entry is one trait on one parent, '
        + 'counted once per record — a trait on both parents counts twice. Inbred, Bastard and '
        + 'Married entries are left out of the entry counts, because a baby can never inherit '
        + 'them. Records without both parents\u2019 trait lists, and records whose lists hold no '
        + 'countable entries, are left out entirely.';
    body.appendChild(rules);
}

function toggleRecordBabyBreakdown() {
    var body = document.getElementById('recordBabyStatsBreakdown');
    if (!body) return;
    var opening = body.style.display === 'none';
    body.style.display = opening ? '' : 'none';
    // First open starts the KaTeX lazy load; when it lands, the
    // breakdown re-renders typeset (see ensureRecordBabyKatex).
    if (opening) ensureRecordBabyKatex();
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
        var b1Name = r.breeder1 ? r.breeder1.name : '';
        var b2Name = r.breeder2 ? r.breeder2.name : '';
        if (b1Name || b2Name) {
            var when = r.date ? new Date(r.date) : new Date(r.ts || 0);
            head.textContent = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                + ' — ' + (b1Name || '?') + ' + ' + (b2Name || '?');
        } else {
            // A row fetched from the table: it never stored parent
            // names or a post date (only the trait arrays), so there
            // is no name/date line to show — the counts below are
            // the record.
            head.textContent = 'Server record' + (r.serverId ? ' #' + r.serverId : '');
        }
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
