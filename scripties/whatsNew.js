// ─── What's New ─────────────────────────────────────────────────────────────
// HOW TO UPDATE: every release adds ONE entry below for its new version, in
// the same commit as the version bump (see the parrot6_km_work skill's ship
// checklist). Keys are app versions ("1.125" = the km-optimizer-v1.125 build);
// values are player-friendly note lines — plain language, no internal jargon.
//
// Only the CURRENT version's entry is ever shown, and only once per device:
// on load, the running version is read from the service-worker cache name
// (the same source as the Tools version label) and compared with the
// localStorage marker below. A player who skipped versions sees just the
// latest notes — never a stack of old ones. A version with no entry here
// shows nothing. First-ever run on a device sets the marker silently, so a
// fresh install never gets an "upgrade" popup.
var WhatsNewNotes = {
    "1.125": [
        "Alliance Portal: Browse Alliances and My Alliances are now proper tabs, and Browse has a new search bar.",
        "Alliance members now show as tiles — expand one to see their nobles right inside it.",
        "Set Noble Pool to Mine + Alliance and alliance nobles now appear in your main noble list too, even before you run a ranking.",
        "Changing a member's role now applies the instant you pick it — no Set Role button.",
        "The alliance Manage form is centred, and its shard box suggests the known shards with yours already filled in.",
        "This What's New popup will now appear once after each update."
    ]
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

// Called once from mainControllerEngage(), after the app has loaded.
function maybeShowWhatsNew() {
    var seen = null;
    try { seen = localStorage.getItem(WhatsNewSeenKey); } catch (e) { return; }
    kmRunningVersion().then((version) => {
        if (!version) return;
        if (seen === null) {
            // First-ever run on this device: remember silently, no popup.
            kmSetWhatsNewSeen(version);
            return;
        }
        if (seen === version) return;
        // A newer build is running. Move the marker first so the popup can
        // never show twice, and so versions without notes stay silent.
        kmSetWhatsNewSeen(version);
        const notes = WhatsNewNotes[version];
        if (notes && notes.length) showWhatsNewPopup(version, notes);
    });
}

function showWhatsNewPopup(version, notes) {
    const title = document.getElementById('whatsNewTitle');
    if (title) title.textContent = "What's New in Version " + version;
    const list = document.getElementById('whatsNewList');
    if (list) {
        list.innerHTML = '';
        notes.forEach((line) => {
            const li = document.createElement('li');
            li.textContent = line;
            list.appendChild(li);
        });
    }
    $('#whatsNewPopup').show();
}

function hideWhatsNewPopup() {
    $('#whatsNewPopup').hide();
}
