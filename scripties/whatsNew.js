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
// A line may also be an object { menu, icon, text }: it then shows the
// menu item's icon (a blank slot if it has none), the menu item's name
// in bold, and the text after it. Use { menu, emoji, text } when the
// menu item's icon is an emoji (e.g. Site Tour's compass).
//
// An entry may also carry an optional "icon" (image path): the popup then
// shows that icon on both sides of the entry title, inline on its row.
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
    "1.442": {
        title: "New Menu, Bulk Uploads & Discord Shares",
        lines: [
            { menu: "New Menu", icon: "parrot.ico", text: "A fresh new look, with every page grouped by section with its icon and a short description" },
            { menu: "Site Tour", emoji: "🧭", text: "Take the guided tour, with the upgraded helper parrot showing you around" },
            { menu: "Alliance Discord", icon: "assets/Icons/alliancePortal.png?v=4", text: "Leaders and managers can set up shared Discord channels, so members can share straight to the right place" },
            { menu: "Bulk Screenshot Uploads", icon: "assets/Icons/uploadScreenshot.svg", text: "Upload multiple nobles at once, or multiple resource screenshots at once, or multiple armies at once — each kind in its own upload. Noble equipment is matched to each noble, then you confirm them together" },
            { menu: "Discord Shares", icon: "assets/Icons/discord.png", text: "Share full army templates with their commander noble and equipment, or share a noble with their equipment and full stats" }
        ]
    },
    "1.400": {
        title: "New Menu, Tools & More",
        lines: [
            { menu: "Trading Calculator", icon: "assets/Images/trade.png", text: "Find game events faster with one filter box" },
            { menu: "Enemies", icon: "assets/Icons/horde-orc.png?v=2", text: "Frostspire Dragon added" },
            { icon: "parrot.ico", text: "New menu: every page with its icon and a short description, grouped by section" },
            { menu: "Tools", icon: "assets/Images/settings2.png?v=1", text: "Cleaner layout, Account first, clearer Backup and Discord buttons" },
            { menu: "Colored Text Generator", icon: "assets/Icons/coloredText.svg?v=1", text: "Redone, can be pinned to your quickbar like My Resources" }
        ]
    },
    "1.380": {
        title: "Nobles, Trading Post & Army Update",
        lines: [
            { icon: "assets/Icons/nobles.png?v=4", text: "Better compare nobles stats" },
            { icon: "assets/Images/trade.png", text: "Better trading post/event images and details" },
            { menu: "Army", icon: "assets/Images/army2.png", text: "Estimate damage against a target, visual banner picker" },
            { menu: "Building Cost Planner", icon: "assets/Icons/Stoneicon.webp", text: "upgrade steps and costs" },
            { icon: "assets/Icons/blacksmith.png", text: "Noble equipments and picker" },
            { icon: "assets/Icons/researchPlanner.png?v=2", text: "Full stats and breakdowns available, applies research and all stats to trading post/army dps estimates" },
            { icon: "assets/Images/km_parrot.png?v=2", text: "Sideloaded android app for easy army/nobles/baby collection" },
            { icon: "assets/Icons/nobleBuilder.png?v=6", text: "New Trait Added (Ruthless)" }
        ]
    },
    "1.361": {
        title: "Enemies, Dungeons & More",
        lines: [
            { menu: "Enemies", icon: "assets/Icons/horde-orc.png?v=2", text: "Look up every enemy by type and copy its info for chat" },
            { menu: "Dungeons", icon: "assets/Icons/icon_lg_traits_lgdungeoncooldown_mRes.png", text: "Every dungeon with its rewards and cooldowns" },
            { menu: "Blacksmith Planner", icon: "assets/Icons/blacksmith.png", text: "Plan your gear and banners from the game's items" },
            { menu: "News", icon: "assets/Icons/news.webp", text: "Season 5 update and game news in one place" },
            { menu: "Game Icons", icon: "assets/Icons/researchPlanner.png?v=2", text: "The game's own icons for research, champions and resources. Tap a resource icon for info" },
            { menu: "Your Armies", icon: "assets/Images/army2.png", text: "Pick a weapon, armor and shield for each troop" }
        ]
    },
    "1.360": {
        title: "Base Design & Army Update",
        lines: [
            { menu: "Base Design", icon: "assets/Icons/icon_lg_traits_wallhpbuff_mRes.png", text: "Rebuilt with real buildings, limits and the full map" },
            { menu: "Your Armies", icon: "assets/Images/army2.png", text: "Browse and copy your alliance's armies" },
            { menu: "Champion Inventory", icon: "assets/Icons/championInventory.png?v=3", text: "Abilities, passives and level bonuses" },
            { menu: "My Resources", text: "Import a screenshot of your Resources screen" },
            { menu: "Record Babies", icon: "assets/Icons/recordBabies.png?v=1", text: "Inheritance stats, streaks and drift" }
        ]
    },
    "1.303": {
        title: "The World Map is here!!",
        lines: [
            "Remade Map",
            "Explore every county, mine and ore",
            "Research Tree Planner",
            "Champion Inventory keeps your champions"
        ]
    },
    "1.158": {
        title: "Alliances are here!!",
        icon: "assets/Icons/alliancePortal.png",
        lines: [
            "Include alliance nobles in your rankings and breeding",
            "New Icons",
            "Polished Upload Screenshots and Noble view"
        ]
    },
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

// ─── kmtest commit log ──────────────────────────────────────────────────────
// kmtest only. The kmtest deploy (deploy.yml) bakes the last 7 commits on
// main into index.html (<script id="kmCommitLog">), newest first. Whenever
// the newest commit's sha differs from the one this browser last dismissed,
// the What's New popup shows them with their times, so each kmtest update
// lists what to check. Live /km ships the empty [] and never shows this.
var WhatsNewSeenCommitKey = 'kmWhatsNewSeenCommit';
var WhatsNewPendingCommit = null;

function kmCommitLog() {
    if (window.KmWikiPublic === false) return []; // live /km
    try {
        const el = document.getElementById('kmCommitLog');
        const list = el ? JSON.parse(el.textContent || '[]') : [];
        return Array.isArray(list) ? list.filter((c) => c && c.sha && c.msg) : [];
    } catch (e) { return []; }
}

// The commits to show, or null when the newest one was already seen.
function kmUnseenCommits() {
    const commits = kmCommitLog();
    if (!commits.length) return null;
    let seen = null;
    try { seen = localStorage.getItem(WhatsNewSeenCommitKey); } catch (e) { return null; }
    if (seen === commits[0].sha) return null;
    const seenAt = commits.findIndex((c) => c.sha === seen);
    return { commits: commits, newCount: seenAt < 0 ? commits.length : seenAt };
}

function kmCommitTime(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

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
// Called at boot and again when a new service worker takes control (the
// running version can move up a moment after boot); shows at most once
// per page.
var WhatsNewShownThisPage = false;
function maybeShowWhatsNew() {
    if (WhatsNewShownThisPage) return;
    var seen = null;
    try { seen = localStorage.getItem(WhatsNewSeenKey); } catch (e) { return; }
    kmRunningVersion().then((version) => {
        // Release note: newest entry in (seen, version] — skipped builds
        // still surface the latest note exactly once.
        var best = null;
        if (version && seen === null) {
            // First-ever run on this device: initialize silently, no note.
            kmSetWhatsNewSeen(version);
        } else if (version && kmVersionCmp(seen, version) < 0) {
            Object.keys(WhatsNewNotes).forEach((k) => {
                if (kmVersionCmp(k, seen) > 0 && kmVersionCmp(k, version) <= 0 &&
                    (best === null || kmVersionCmp(k, best) > 0)) best = k;
            });
        }
        // kmtest: recent commits, when the newest hasn't been seen here.
        var unseen = kmUnseenCommits();
        if (best === null && !unseen) return;
        if (WhatsNewShownThisPage) return;
        WhatsNewShownThisPage = true;
        if (best !== null) WhatsNewPendingVersion = version;
        if (unseen) WhatsNewPendingCommit = unseen.commits[0].sha;
        showWhatsNewPopup(best, best !== null ? WhatsNewNotes[best] : null, unseen);
        // Markers deliberately NOT written here — only Okay! writes them.
    });
}

// The popup's single dismissal: writes the seen-marker to the running
// version and hides the popup.
function dismissWhatsNew() {
    if (WhatsNewPendingVersion) kmSetWhatsNewSeen(WhatsNewPendingVersion);
    WhatsNewPendingVersion = null;
    if (WhatsNewPendingCommit) {
        try { localStorage.setItem(WhatsNewSeenCommitKey, WhatsNewPendingCommit); } catch (e) { /* storage unavailable */ }
    }
    WhatsNewPendingCommit = null;
    hideWhatsNewPopup();
}

// entry may be null when only the kmtest commit log (unseen) is shown.
function showWhatsNewPopup(version, entry, unseen) {
    if (!entry) entry = { title: 'kmtest updated', lines: [] };
    const lines = Array.isArray(entry) ? entry : (entry.lines || []);
    const entryTitle = Array.isArray(entry) ? null : entry.title;
    // The popup heading is the fixed "What's New" (#whatsNewHeading in
    // index.html); the entry's own title sits under the <hr> as a subheading.
    // An entry may name an "icon" — it then flanks the title on both sides,
    // inline on the same row, vertically centred with the title text.
    const title = document.getElementById('whatsNewTitle');
    if (title) {
        title.textContent = '';
        title.style.display = 'flex';
        title.style.alignItems = 'center';
        title.style.justifyContent = 'center';
        title.style.gap = '10px';
        const entryIcon = Array.isArray(entry) ? null : entry.icon;
        const makeTitleIcon = () => {
            const img = document.createElement('img');
            img.className = 'whatsNewTitleIcon';
            img.src = entryIcon;
            img.alt = '';
            img.style.cssText = 'height: 30px; width: 30px; object-fit: contain; flex: none;';
            return img;
        };
        if (entryIcon) title.appendChild(makeTitleIcon());
        const titleText = document.createElement('span');
        titleText.className = 'whatsNewTitleText';
        titleText.textContent = entryTitle || ("Version " + version);
        title.appendChild(titleText);
        if (entryIcon) title.appendChild(makeTitleIcon());
    }
    const list = document.getElementById('whatsNewList');
    if (list) {
        list.innerHTML = '';
        lines.forEach((line) => {
            const li = document.createElement('li');
            li.style.display = 'flex';
            li.style.alignItems = 'center';
            li.style.marginBottom = '8px';
            // The app's global `ul li` rule draws left/right borders (the
            // "brackets" around each row) — clear them so badge + line sit
            // plainly on the parchment.
            li.style.border = 'none';
            li.style.borderRadius = '0';
            // Each line is bulleted with a small "NEW" badge tag instead of
            // a dot/dash, vertically centred with the line's text.
            const isObj = line && typeof line === 'object';
            if (isObj) {
                // Icon slot (blank when the menu item has no icon) keeps
                // every line's text aligned. A line may carry an "emoji"
                // instead of an icon image — the menu's own icon for some
                // items (Site Tour's compass) is an emoji.
                const img = document.createElement(line.icon ? 'img' : 'span');
                img.className = 'whatsNewLineIcon';
                if (line.icon) { img.src = line.icon; img.alt = ''; }
                if (line.emoji) img.textContent = line.emoji;
                img.style.cssText = 'flex: none; width: 28px; height: 28px; object-fit: contain; margin: 0 8px 0 0;'
                    + (line.emoji ? ' font-size: 22px; line-height: 28px; text-align: center;' : '');
                li.appendChild(img);
                li.appendChild(whatsNewLineText(line));
                list.appendChild(li);
                return;
            }
            const badge = document.createElement('span');
            badge.className = 'whatsNewBadge';
            badge.textContent = 'NEW';
            badge.style.cssText = 'flex: none; margin: 0 8px 0 0; padding: 2px 6px; font-size: 9px; font-weight: 800; letter-spacing: 0.6px; line-height: 1.2; color: #ffffff; background: linear-gradient(180deg, #e2574c, #c0392b); border: 1px solid #96281b; border-radius: 8px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);';
            li.appendChild(badge);
            li.appendChild(Object.assign(document.createElement('span'), { textContent: line }));
            list.appendChild(li);
        });
        if (unseen) whatsNewAppendCommits(list, unseen, lines.length > 0);
    }
    const popup = document.getElementById('whatsNewPopup');
    if (popup) popup.style.display = 'flex';
}

// The kmtest commit list: newest first, each with its local time and short
// sha; commits this browser hasn't seen get the NEW badge.
function whatsNewAppendCommits(list, unseen, afterNotes) {
    const head = document.createElement('li');
    head.className = 'whatsNewCommitsHead';
    head.textContent = 'Recent commits';
    head.style.cssText = 'border: none; border-radius: 0; font-weight: bold; color: #5a3a12; margin: ' + (afterNotes ? '12px' : '0') + ' 0 6px;';
    list.appendChild(head);
    unseen.commits.forEach((c, i) => {
        const li = document.createElement('li');
        li.className = 'whatsNewCommit';
        li.style.cssText = 'display: flex; align-items: flex-start; margin-bottom: 8px; border: none; border-radius: 0;';
        const badge = document.createElement('span');
        badge.className = 'whatsNewBadge';
        badge.textContent = 'NEW';
        badge.style.cssText = 'flex: none; margin: 2px 8px 0 0; padding: 2px 6px; font-size: 9px; font-weight: 800; letter-spacing: 0.6px; line-height: 1.2; color: #ffffff; background: linear-gradient(180deg, #e2574c, #c0392b); border: 1px solid #96281b; border-radius: 8px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);';
        if (i >= unseen.newCount) badge.style.visibility = 'hidden';
        li.appendChild(badge);
        const body = document.createElement('span');
        body.appendChild(document.createTextNode(c.msg));
        const meta = document.createElement('div');
        meta.className = 'whatsNewCommitMeta';
        meta.textContent = [kmCommitTime(c.date), String(c.sha).slice(0, 7)].filter(Boolean).join(' · ');
        meta.style.cssText = 'font-size: 0.8em; opacity: 0.7;';
        body.appendChild(meta);
        li.appendChild(body);
        list.appendChild(li);
    });
}

// "Menu item: text" for an object line, the menu name in bold.
function whatsNewLineText(line) {
    const span = document.createElement('span');
    if (line.menu) {
        const b = document.createElement('b');
        b.textContent = line.menu + ': ';
        span.appendChild(b);
    }
    span.appendChild(document.createTextNode(line.text || ''));
    return span;
}

function hideWhatsNewPopup() {
    const popup = document.getElementById('whatsNewPopup');
    if (popup) popup.style.display = 'none';
}
