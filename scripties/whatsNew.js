// ─── What's New ─────────────────────────────────────────────────────────────
// Patch notes are written BY HAND, only for major releases. To announce a
// release, add ONE entry below keyed by its version ("1.126" announces the
// km-optimizer-v1.126 build) with a short title and player-friendly lines —
// plain language, no internal jargon. Minor patches get NO entry, and a
// version with no entry shows nothing. That is the whole format:
//
//     "1.130": {
//         title: "Big Feature Update",
//         lines: ["First note.", "Second note."]
//     },
//
// Behaviour: on load, the running version is read from the service-worker
// cache name (the same source as the Tools version label) and compared with
// the localStorage marker below. The popup shows the NEWEST entry whose
// version is <= the running version AND newer than the marker — so a
// device that updates past the build carrying an entry still sees that
// note exactly once, and a device already past the newest entry sees
// nothing. The ONLY dismissal is the "Okay!" button, and the marker is
// written (to the running version) only when Okay! is clicked — close the
// app without clicking and the note shows again next launch. (Plus one
// silent marker write on a device's first-ever run, so a fresh install
// never gets an "upgrade" popup.)
var WhatsNewNotes = {
    "1.132": {
        title: "New Icons & Popup Improvements",
        lines: [
            "Fresh crown icons for the Nobles and Noble Builder pages.",
            "Menu icons are trimmed to fill their frames — bigger and clearer.",
            "Popups like Rank, Filter and Nursery Stats now open right under their buttons, and close when you tap outside them."
        ]
    },
    "1.126": {
        title: "Alliance Portal Improvements",
        lines: [
            "Browse Alliances and My Alliances are now proper tabs, with a new search bar and roomier shard picker.",
            "Alliance members now show as tiles — expand one to see their nobles right inside it.",
            "Set Noble Pool to Mine + Alliance and your allies' nobles appear in your main noble list too, even before you rank — and the pool now remembers your choice between visits.",
            "The Noble Pool section shows up in the Rank popup straight away — no need to open the Alliance Portal first.",
            "Changing a member's role applies the instant you pick it — no Set Role button.",
            "The alliance Manage form is centred, and its shard box suggests the known shards with yours already filled in."
        ]
    }
};

var WhatsNewSeenKey = 'kmWhatsNewSeenVersion';

// The running build's version, from the same source the Tools version label
// uses: the km-optimizer-vX.Y service-worker cache names, highest wins.
function kmRunningVersion() {
    if (!('caches' in window)) return Promise.resolve(null);
    return caches.keys().then((keys) => {
        const versions = keys
            .map((k) => { const m = k.match(/^km-optimizer-v(.+)$/); return m ? m[1] : null; })
            .filter(Boolean)
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        return versions.length ? versions[versions.length - 1] : null;
    }).catch(() => null);
}

function kmSetWhatsNewSeen(version) {
    try { localStorage.setItem(WhatsNewSeenKey, version); } catch (e) { /* storage unavailable */ }
}

function kmVersionCmp(a, b) {
    return String(a).localeCompare(String(b), undefined, { numeric: true });
}

// The running version captured when the popup is shown; the marker is set
// to it when (and only when) the player clicks "Okay!".
var WhatsNewPendingVersion = null;

// Called once from mainControllerEngage(), after the app has loaded.
function maybeShowWhatsNew() {
    var seen = null;
    try { seen = localStorage.getItem(WhatsNewSeenKey); } catch (e) { return; }
    kmRunningVersion().then((version) => {
        if (!version) return;
        if (seen === null) {
            // First-ever run on this device: initialize silently, no popup.
            kmSetWhatsNewSeen(version);
            return;
        }
        if (kmVersionCmp(seen, version) >= 0) return;
        // Newest entry in (seen, version] — skipped builds still surface
        // the latest note exactly once; nothing qualifies -> no popup.
        var best = null;
        Object.keys(WhatsNewNotes).forEach((k) => {
            if (kmVersionCmp(k, seen) > 0 && kmVersionCmp(k, version) <= 0 &&
                (best === null || kmVersionCmp(k, best) > 0)) best = k;
        });
        if (best === null) return;
        WhatsNewPendingVersion = version;
        showWhatsNewPopup(best, WhatsNewNotes[best]);
        // Marker deliberately NOT written here — only Okay! writes it.
    });
}

// The popup's single dismissal: writes the seen-marker to the running
// version and hides the popup.
function dismissWhatsNew() {
    if (WhatsNewPendingVersion) kmSetWhatsNewSeen(WhatsNewPendingVersion);
    WhatsNewPendingVersion = null;
    hideWhatsNewPopup();
}

function showWhatsNewPopup(version, entry) {
    const lines = Array.isArray(entry) ? entry : (entry.lines || []);
    const entryTitle = Array.isArray(entry) ? null : entry.title;
    const title = document.getElementById('whatsNewTitle');
    if (title) title.textContent = entryTitle || ("What's New in Version " + version);
    const list = document.getElementById('whatsNewList');
    if (list) {
        list.innerHTML = '';
        lines.forEach((line) => {
            const li = document.createElement('li');
            li.textContent = line;
            li.style.marginBottom = '8px';
            list.appendChild(li);
        });
    }
    const popup = document.getElementById('whatsNewPopup');
    if (popup) popup.style.display = 'flex';
}

function hideWhatsNewPopup() {
    const popup = document.getElementById('whatsNewPopup');
    if (popup) popup.style.display = 'none';
}
