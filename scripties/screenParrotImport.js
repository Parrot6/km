// ---- Import from Screen Parrot (Tools sheet) ---------------------------
// One button for everything Screen Parrot has read on the phone. The
// parrot serves two lists on http://127.0.0.1:<port>:
//   /babies.json   noble babies (merged per baby) -> Record Babies popup
//   /screens.json  every other screen it read, newest first:
//                  { id, kind, capturedAt, data, bubble }
//     kind armyList   -> armies added to the active army template
//     kind armyDetail -> one army's troops/gear/champions/banners
//     kind noble      -> a new noble (same path as the screenshot upload);
//                        may carry an equipment half (see below)
//     kind nobleEquipment -> equipment strip only, no traits half yet
//     kind resources  -> merged into My Resources
//
// Parrot v1.13+ merges consecutive captures of one subject into ONE
// record carrying data.assembly {state, parts, ...}: resources and
// armies-list records stay "partial" (more panels may follow) and are
// imported as the merged whole; an armyDetail "partial" is part 1
// only and an "unreconciled" one has slots that read differently in
// its two parts (part 1 kept, conflicts listed) — neither is ticked
// by default, so neither imports silently as a complete army.
// "superseded"/"expired" records were replaced by a newer capture
// and are never imported. A noble's equipment half lands in the
// noble's own Equipped field (2026-12-18, per noble — head/hand/
// body), separate from the Level Up planner's planned Gear, which
// import never touches. Equipment-only records attach to the
// existing noble of that name and never create one; an unknown or
// ambiguous name is reported, not guessed. A slot is stored as an
// identified item only when the parrot was confident (item set,
// colourMatch not false) AND the icon maps to exactly one KM gear
// item (slot background colour breaks tier ties); seasonal icons
// with no KM item and ambiguous icons keep their raw icon/colour/
// level, and unidentified slots keep colour/level only — the guess
// is never stored or presented as gear.
// Each record's data is the same shape the PWA's own reader returns for
// that screenshot (the parrot's readers are ports of these, tested
// against the same fixtures), so it goes through the same apply code.
// A noble record (traits half, equipment half, or both merged) may
// carry the noble's level read from the badge left of the rarity
// banner as data.level (data.nobleLevel also accepted, either at the
// top level or inside data.equipment): when it is a readable level
// it is applied on noble add, overwrite and equipment attach; when
// absent/null/unreadable the existing noble's Level is left
// untouched — a failed read never overwrites a known level.
//
// Records newer than the last import (a persisted watermark) are
// listed; babies/armies/resources keep a tick box each, while noble
// and noble-equipment records go through the same confirmation card
// as screenshot upload (Matthew, 2026-12-20): noble card with the
// small trait icons, equipment tiles inside the noble's block,
// editable name/gender/level/role/rarity, Confirm adds them all,
// Cancel adds nothing (and nothing else imports either, so the
// watermark stays put and the offer can be retried). Import applies
// the ticked ones and only then advances the watermark. Babies keep
// their own watermark and popup.

var ScreenParrotScreensWatermarkKey = 'ScreenParrotScreensWatermark';
var ScreenParrotKindLabels = {
    armyList: 'Armies list',
    armyDetail: 'Army detail',
    noble: 'Noble',
    nobleEquipment: 'Noble equipment',
    resources: 'Resources'
};
var screenParrotImportBusy = false;
var screenParrotOffer = null; // { screens: [...], newBabies: n, newest: ms }

function screenParrotImportInit() {
    var portField = document.getElementById('screenParrotPort');
    if (portField && typeof recordBabyCollectPort === 'function') portField.value = recordBabyCollectPort();
}

// Status/result messages go in a little popup (the shared import
// progress popup), never as text below the button (Matthew,
// 2026-12-20). onOkay runs after the popup is dismissed (the
// babies collect popup chains from the import report this way).
function screenParrotPopup(message, detail, onOkay) {
    kmImportProgressShow('Screen Parrot');
    kmImportProgressFinish(message, detail || '');
    if (onOkay) {
        var okay = document.getElementById('kmImportProgressOkay');
        if (okay) okay.onclick = function () { kmImportProgressClose(); onOkay(); };
    }
}

function screenParrotScreensWatermark() {
    var ms = Date.parse(localStorage.getItem(ScreenParrotScreensWatermarkKey) || '');
    return isNaN(ms) ? 0 : ms;
}

function screenParrotFetchJson(port, path) {
    var opts = { cache: 'no-store' };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        opts.signal = AbortSignal.timeout(8000);
    }
    return fetch('http://127.0.0.1:' + port + path, opts).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
    });
}

// Normalised screen records newer than the watermark, oldest first
// (the order they were captured, and the order they are applied).
function screenParrotNewScreens(raw, watermark) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.records) ? raw.records : []);
    var out = [];
    list.forEach(function (r) {
        if (!r || typeof r !== 'object' || !ScreenParrotKindLabels[r.kind] || !r.data) return;
        var at = Date.parse(r.capturedAt || '');
        if (isNaN(at) || at <= watermark) return;
        out.push({ id: String(r.id || at), kind: r.kind, at: at, data: r.data, bubble: String(r.bubble || '') });
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return out;
}

function screenParrotAssemblyState(data) {
    var a = data && data.assembly;
    return a && typeof a.state === 'string' ? a.state : null;
}

// Short state label for the review list; '' when nothing to warn about.
function screenParrotStateNote(s) {
    var state = screenParrotAssemblyState(s.data);
    if (state === 'superseded' || state === 'expired') return 'replaced by a newer capture — will not import';
    if (s.kind === 'armyDetail' && state === 'partial') return 'PARTIAL — part 1 only, lower slots not captured yet';
    if (s.kind === 'armyDetail' && state === 'unreconciled') {
        var n = s.data.assembly && Array.isArray(s.data.assembly.conflicts) ? s.data.assembly.conflicts.length : 0;
        return 'UNRECONCILED — ' + n + ' slot(s) read differently in the two parts';
    }
    if (s.kind === 'nobleEquipment') return 'equipment only — attaches to the existing noble of that name';
    if (s.kind === 'noble' && state === 'partial') return 'traits only — equipment half not captured';
    if ((s.kind === 'resources' || s.kind === 'armyList') && state === 'partial') {
        var parts = s.data.assembly && s.data.assembly.parts;
        return parts > 1 ? 'merged from ' + parts + ' captures' : '';
    }
    return '';
}

// Records that must not import on a blind "Import ticked": replaced
// records and incomplete/conflicting armies.
function screenParrotDefaultTick(s) {
    var state = screenParrotAssemblyState(s.data);
    if (state === 'superseded' || state === 'expired') return false;
    if (s.kind === 'armyDetail' && (state === 'partial' || state === 'unreconciled')) return false;
    return true;
}

// ---- noble equipment -> noble.Equipped --------------------------------
// Parrot slot names are the strip's hat/weapon/armor; KM gear slots
// are head/hand/body. Slot background colour is the item tier
// version (grey/green/blue/purple/orange = tier 1/2/3/4/5-6).
var ScreenParrotEquipmentSlots = { hat: 'head', weapon: 'hand', armor: 'body' };
var ScreenParrotColourTiers = { grey: [1], green: [2], blue: [3], purple: [4], orange: [5, 6] };

// One parrot slot -> the Equipped entry to store plus a report
// phrase. Identified only on a confident parrot read whose icon
// maps to exactly one KM item for that slot (colour breaks tier
// ties, e.g. the surveyor chest/pickaxe icons span tiers 2-4).
// Anything else keeps the raw read: icon+colour+level when the
// icon itself was confident (seasonal / ambiguous), colour+level
// only when it wasn't (the guess is dropped, never stored).
function screenParrotResolveEquipmentSlot(slot, capturedAt) {
    var key = ScreenParrotEquipmentSlots[slot && slot.slot];
    if (!key) return null;
    var lv = typeof slot.level === 'number' && slot.level > 0 ? Math.round(slot.level) : null;
    var colour = typeof slot.colour === 'string' && slot.colour ? slot.colour : null;
    var entry = { lv: lv, colour: colour, capturedAt: capturedAt };
    var lvText = lv != null ? ' Lv ' + lv : '';
    if (!slot.item || slot.colourMatch === false) {
        entry.unidentified = true;
        return { key: key, entry: entry, identified: false,
            text: key + ': unidentified' + (colour ? ' ' + colour : '') + lvText + ' (stored raw)' };
    }
    entry.icon = String(slot.item);
    if (typeof NobleGearItems === 'undefined') {
        return { key: key, entry: entry, identified: false,
            text: key + ': ' + entry.icon + lvText + ' (stored raw — gear data not loaded)' };
    }
    var candidates = NobleGearItems.filter(function (it) { return it.icon === entry.icon && it.slot === key; });
    if (candidates.length > 1) {
        var tiers = ScreenParrotColourTiers[colour] || [];
        var byTier = candidates.filter(function (it) { return tiers.indexOf(it.tier) >= 0; });
        if (byTier.length === 1) candidates = byTier;
    }
    if (candidates.length === 1) {
        var it = candidates[0];
        entry.id = it.id;
        if (lv != null) entry.lv = Math.max(1, Math.min(lv, it.lv.length));
        return { key: key, entry: entry, identified: true,
            text: key + ': ' + it.name + (entry.lv != null ? ' Lv ' + entry.lv : '') };
    }
    return { key: key, entry: entry, identified: false,
        text: key + ': ' + entry.icon + lvText + ' (stored raw — '
            + (candidates.length ? 'icon matches ' + candidates.length + ' KM items' : 'no KM gear item for this icon') + ')' };
}

// Write an equipment half into one noble's Equipped. An identified
// slot already stored is never downgraded by a later raw read of
// the same slot (reported as kept); everything else takes the
// newest read. Returns report lines.
function screenParrotApplyEquipment(noble, data, capturedAt) {
    var slots = data && data.equipment && Array.isArray(data.equipment.slots) ? data.equipment.slots : [];
    if (!slots.length) return [];
    if (!noble.Equipped || typeof noble.Equipped !== 'object' || Array.isArray(noble.Equipped)) noble.Equipped = {};
    var lines = [];
    slots.forEach(function (slot) {
        var r = screenParrotResolveEquipmentSlot(slot, capturedAt);
        if (!r) return;
        var before = noble.Equipped[r.key];
        if (before && before.id && !r.identified) {
            lines.push(r.text + ' — kept the identified item already stored');
            return;
        }
        noble.Equipped[r.key] = r.entry;
        lines.push(r.text);
    });
    return lines;
}

// The existing noble an equipment record belongs to, by name.
// Nobles are keyed by name but conflict copies can share a Name:
// more than one distinct noble matching is ambiguous — report it,
// never guess which one the equipment belongs to.
function screenParrotFindNobleByName(name) {
    var want = String(name || '').trim().toLowerCase();
    var found = [];
    Object.keys(typeof Nobles !== 'undefined' ? Nobles : {}).forEach(function (k) {
        var n = Nobles[k];
        if (!n) return;
        if (String(n.Name || k).trim().toLowerCase() === want && found.indexOf(n) < 0) found.push(n);
    });
    return found;
}

// The noble level a parrot record carries, or null when it carries
// none / an unreadable one. Same 1-999 sanity range the PWA's own
// badge reader (nobleLevelFromScreenshot) accepts.
function screenParrotNobleLevel(data) {
    if (!data || typeof data !== 'object') return null;
    var candidates = [data.level, data.nobleLevel,
        data.equipment && data.equipment.level,
        data.equipment && data.equipment.nobleLevel];
    for (var i = 0; i < candidates.length; i++) {
        var v = candidates[i];
        if (typeof v === 'string' && v.trim() !== '') v = Number(v);
        if (typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 1 && v <= 999) return v;
    }
    return null;
}

function screenParrotNewBabyCount(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.babies) ? raw.babies : []);
    var mark = typeof recordBabyCollectWatermark === 'function' ? recordBabyCollectWatermark() : 0;
    return list.filter(function (b) {
        var t = Date.parse((b && (b.lastSeen || b.firstSeen)) || '');
        return !isNaN(t) && t > mark;
    }).length;
}

async function importFromScreenParrot() {
    if (screenParrotImportBusy) return;
    screenParrotImportBusy = true;
    if (typeof recordBabyCollectPortChanged === 'function') recordBabyCollectPortChanged();
    var port = typeof recordBabyCollectPort === 'function' ? recordBabyCollectPort() : 8765;
    kmImportProgressShow('Asking Screen Parrot what it has read…');
    document.getElementById('screenParrotImportReview').innerHTML = '';
    try {
        var screensRaw = null, babiesRaw = null, reached = false;
        try { screensRaw = await screenParrotFetchJson(port, '/screens.json'); reached = true; } catch (e) { screensRaw = null; }
        try { babiesRaw = await screenParrotFetchJson(port, '/babies.json'); reached = true; } catch (e) { babiesRaw = null; }
        if (!reached) {
            screenParrotPopup('Screen Parrot not reachable on port ' + port
                + ' — check the app is running and the port matches, then try again.');
            return;
        }
        var screens = screenParrotNewScreens(screensRaw, screenParrotScreensWatermark());
        var newBabies = babiesRaw ? screenParrotNewBabyCount(babiesRaw) : 0;
        if (!screens.length && !newBabies) {
            screenParrotPopup('Nothing new — everything Screen Parrot has read was already imported.');
            return;
        }
        // Equipment mapping needs the gear item data; load it before
        // the review so applying is synchronous. A failed load still
        // imports — slots then store their raw icon read.
        if (screens.some(function (s) { return s.kind === 'noble' || s.kind === 'nobleEquipment'; })
            && typeof nobleGearData === 'function') {
            await new Promise(function (resolve) {
                var done = false;
                var finish = function () { if (!done) { done = true; resolve(); } };
                setTimeout(finish, 8000);
                nobleGearData(finish);
            });
        }
        screenParrotOffer = {
            screens: screens,
            newBabies: newBabies,
            newest: screens.length ? screens[screens.length - 1].at : 0
        };
        kmImportProgressClose();
        renderScreenParrotReview();
    } finally {
        screenParrotImportBusy = false;
    }
}

function screenParrotEscape(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

function renderScreenParrotReview() {
    var box = document.getElementById('screenParrotImportReview');
    var offer = screenParrotOffer;
    if (!box || !offer) return;
    var html = '<div class="screenParrotReview">';
    if (offer.newBabies) {
        html += '<label class="d-block text-start"><input type="checkbox" id="screenParrotBabiesTick" checked> '
            + offer.newBabies + (offer.newBabies === 1 ? ' new baby' : ' new babies')
            + ' (you pick the parents next)</label>';
    }
    offer.screens.forEach(function (s, i) {
        var when = new Date(s.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
        var note = screenParrotStateNote(s);
        if (s.kind === 'noble' || s.kind === 'nobleEquipment') {
            // No tick box: nobles confirm on the card prompt (name/
            // gender/level editable there), equipment rides in the
            // noble's block. Cancel on that prompt imports nothing.
            html += '<div class="d-block text-start">'
                + '<b>' + ScreenParrotKindLabels[s.kind] + '</b> · ' + screenParrotEscape(s.bubble || '')
                + (note ? ' · <b>' + screenParrotEscape(note) + '</b>' : '')
                + ' · confirmation card on Import'
                + ' <span style="opacity:.7">' + when + '</span></div>';
            return;
        }
        html += '<label class="d-block text-start"><input type="checkbox" data-sp-screen="' + i + '"'
            + (screenParrotDefaultTick(s) ? ' checked' : '') + '> '
            + '<b>' + ScreenParrotKindLabels[s.kind] + '</b> · ' + screenParrotEscape(s.bubble || '')
            + (note ? ' · <b>' + screenParrotEscape(note) + '</b>' : '')
            + ' <span style="opacity:.7">' + when + '</span></label>';
    });
    html += '<div class="text-center mt-2"><button type="button" onclick="screenParrotApplyReview()">Import ticked</button> '
        + '<button type="button" onclick="screenParrotCancelReview()">Cancel</button></div></div>';
    box.innerHTML = html;
}

function screenParrotCancelReview() {
    screenParrotOffer = null;
    document.getElementById('screenParrotImportReview').innerHTML = '';
    screenParrotPopup('Import cancelled — nothing imported.');
}

// ---- applying one record of each kind ---------------------------------

function screenParrotApplyArmyList(data, ctx) {
    var armies = Array.isArray(data.armies) ? data.armies : [];
    if (!armies.length) return 'Armies list: no complete armies in that screen.';
    var template = armyImportEnsureTemplate(data.suggestedName);
    if (!template) return 'Armies list: you already have the maximum of ' + ARMY_TEMPLATE_MAX_TEMPLATES + ' templates.';
    var room = ARMY_TEMPLATE_MAX_ARMIES - template.armies.length;
    var added = 0, updated = 0, overflow = 0;
    armies.forEach(function (panel) {
        // A merged list re-imported after more panels were captured
        // carries armies already in the template: refresh those in
        // place (keeping their champions/banners/commander) instead
        // of appending duplicates.
        var existing = null;
        template.armies.forEach(function (a) {
            if (!existing && panel.name && String(a.name || '').toLowerCase() === String(panel.name).toLowerCase()) existing = a;
        });
        var fresh = armyImportToTemplateArmy({
            name: panel.name, power: panel.power, troops: Array.isArray(panel.troops) ? panel.troops : []
        });
        if (existing) {
            existing.power = fresh.power;
            existing.troops = fresh.troops;
            updated++;
            return;
        }
        if (added >= room) { overflow++; return; }
        template.armies.push(fresh);
        added++;
    });
    template.updatedAt = Date.now();
    ctx.armies = true;
    return 'Armies list: ' + added + (added === 1 ? ' army' : ' armies') + ' added to "' + template.name + '"'
        + (updated ? ', ' + updated + ' already there updated' : '')
        + (overflow ? ' (' + overflow + ' did not fit)' : '') + '.';
}

function screenParrotApplyArmyDetail(data, ctx) {
    var state = screenParrotAssemblyState(data);
    if (state === 'superseded' || state === 'expired') {
        return 'Army detail: not imported — replaced by a newer capture.';
    }
    ctx.armies = true;
    var lines = [];
    if (state === 'partial') {
        lines.push('⚠ PARTIAL army — only part 1 was captured; the lower slots are missing. '
            + 'Scroll the army screen down, tap the parrot again, then import the completed record.');
    } else if (state === 'unreconciled') {
        lines.push('⚠ UNRECONCILED army — its two captures disagreed; part 1 was kept for:');
        ((data.assembly && data.assembly.conflicts) || []).forEach(function (c) { lines.push('  ' + c); });
    }
    lines.push(armyDetailImportRecord(data));
    var unverified = 0;
    Object.keys(data.troops || {}).forEach(function (slot) {
        var gear = (data.troops[slot] || {}).gear || {};
        Object.keys(gear).forEach(function (gs) { if (gear[gs] && gear[gs].colourMatch === false) unverified++; });
    });
    if (unverified) {
        lines.push('⚠ ' + unverified + ' gear item(s) named from art alone — slot background colour '
            + 'could not be read, so the colour version is unverified.');
    }
    return lines.join('\n');
}

// Noble / noble-equipment records -> the screenshot-upload review
// shape ({nobles, equipment, failures}), so they confirm on the
// same card: small trait icons, equipment tiles in the noble's
// block, editable name/gender/level. A noble record's equipment
// half becomes an equipment entry under the same name, so it
// renders in-block and attaches on Confirm. Level prefills from
// the parrot's badge read, except a read below the stored level
// (truncated OCR) prefills the stored level instead — the badge
// never lowers a level; only the user's own edit can.
function screenParrotBuildNobleReview(screens) {
    var review = { nobles: [], equipment: [], failures: [], suppressProgressFinish: true };
    screens.forEach(function (s) {
        var data = s.data || {};
        var name = String(data.name || '').trim();
        var label = ScreenParrotKindLabels[s.kind] + (s.bubble ? ' · ' + s.bubble : '');
        var level = screenParrotNobleLevel(data);
        if (s.kind === 'noble') {
            if (!name) {
                review.failures.push({ label: label, reason: 'noble name not read — import that one from a screenshot instead' });
                return;
            }
            var existing = Nobles[name];
            review.nobles.push({
                label: label,
                result: {
                    name: name,
                    tier: data.tier || 'Normal',
                    role: data.role || 'Explorer',
                    level: (level != null && existing && existing.Level > 1 && level < existing.Level)
                        ? existing.Level : level,
                    inhereted: Array.isArray(data.inherited) ? data.inherited : [],
                    innate: Array.isArray(data.innate) ? data.innate : []
                }
            });
        }
        var slots = data.equipment && Array.isArray(data.equipment.slots) ? data.equipment.slots : [];
        if (slots.length) {
            review.equipment.push({
                label: label,
                parsed: { name: name, level: level, equipment: data.equipment }
            });
        } else if (s.kind === 'nobleEquipment') {
            review.failures.push({ label: label, reason: 'no equipment slots read — nothing stored' });
        }
    });
    review.title = review.nobles.length
        ? review.nobles.length + (review.nobles.length === 1 ? ' noble' : ' nobles') + ' from Screen Parrot'
        : 'Equipment from Screen Parrot';
    return review;
}

function screenParrotApplyResources(data, ctx) {
    var entries = Array.isArray(data.entries) ? data.entries : [];
    var store = loadMyResources();
    var now = Date.now();
    var n = 0;
    entries.forEach(function (e) {
        if (!e || !e.key || typeof e.qty !== 'number') return;
        store[e.key] = { qty: e.qty, approx: !!e.approx, updatedAt: now };
        n++;
    });
    saveMyResources(store);
    ctx.resources = true;
    // Unread cells are never applied, even when the parrot has a
    // key/guess and a quantity for them: an unread value must not
    // overwrite a stored one.
    var unread = Array.isArray(data.unread) ? data.unread : [];
    var unreadNames = unread.map(function (u) {
        return (u && (u.key || u.guess)) || (u && u.section) || '?';
    });
    return 'Resources: ' + n + ' saved to My Resources'
        + (unread.length ? ' (' + unread.length + ' not read, left unchanged: ' + unreadNames.join(', ') + ')' : '') + '.';
}

var ScreenParrotAppliers = {
    armyList: screenParrotApplyArmyList,
    armyDetail: screenParrotApplyArmyDetail,
    resources: screenParrotApplyResources
};

async function screenParrotApplyReview() {
    var offer = screenParrotOffer;
    if (!offer) return;
    var lines = [];
    var ctx = {};
    // Noble records confirm on the card prompt FIRST: Cancel there
    // adds nothing at all (ticked kinds included) and leaves the
    // offer and watermark untouched, so the import can be retried.
    var nobleScreens = offer.screens.filter(function (s) {
        return s.kind === 'noble' || s.kind === 'nobleEquipment';
    });
    var liveNobleScreens = nobleScreens.filter(function (s) {
        var state = screenParrotAssemblyState(s.data);
        if (state === 'superseded' || state === 'expired') {
            lines.push(ScreenParrotKindLabels[s.kind] + ': not imported — replaced by a newer capture.');
            return false;
        }
        return true;
    });
    if (liveNobleScreens.length) {
        if (typeof showNobleScreenshotReview !== 'function') {
            screenParrotPopup('Noble confirmation card unavailable — nothing imported.');
            return;
        }
        var reviewResult;
        try {
            reviewResult = await showNobleScreenshotReview(screenParrotBuildNobleReview(liveNobleScreens));
        } catch (ex) {
            screenParrotPopup('Noble confirmation failed to open (' + (ex && ex.message ? ex.message : ex)
                + ') — nothing imported.');
            return;
        }
        if (!reviewResult || reviewResult.cancelled) {
            screenParrotPopup('Import cancelled — nothing imported.');
            return;
        }
        (reviewResult.failures || []).forEach(function (f) { lines.push(f); });
        (reviewResult.report || []).forEach(function (l) { lines.push(l); });
        ctx.nobles = true;
    }
    offer.screens.forEach(function (s, i) {
        if (s.kind === 'noble' || s.kind === 'nobleEquipment') return;
        var tick = document.querySelector('[data-sp-screen="' + i + '"]');
        if (tick && !tick.checked) return;
        try {
            var state = screenParrotAssemblyState(s.data);
            if (state === 'superseded' || state === 'expired') {
                lines.push(ScreenParrotKindLabels[s.kind] + ': not imported — replaced by a newer capture.');
                return;
            }
            ctx.capturedAt = new Date(s.at).toISOString();
            lines.push(ScreenParrotAppliers[s.kind](s.data, ctx));
        } catch (ex) {
            lines.push(ScreenParrotKindLabels[s.kind] + ': failed (' + (ex && ex.message ? ex.message : ex) + ').');
        }
    });
    if (ctx.armies) {
        if (typeof saveArmyTemplates === 'function') saveArmyTemplates();
        if (typeof renderArmyTemplateBar === 'function') renderArmyTemplateBar();
        if (typeof renderArmyTemplateCards === 'function') renderArmyTemplateCards();
    }
    if (ctx.nobles && typeof saveState === 'function') saveState();
    if (ctx.resources && typeof resourceRenderStock === 'function') resourceRenderStock();
    if (offer.newest) localStorage.setItem(ScreenParrotScreensWatermarkKey, new Date(offer.newest).toISOString());
    var babiesTick = document.getElementById('screenParrotBabiesTick');
    var wantBabies = offer.newBabies && (!babiesTick || babiesTick.checked);
    screenParrotOffer = null;
    document.getElementById('screenParrotImportReview').innerHTML = '';
    var collectBabies = (wantBabies && typeof collectBabiesFromParrot === 'function') ? function () {
        if (typeof restoreRecordBabyPair === 'function' && !RecordBabyPairState.XX && !RecordBabyPairState.XY) {
            try { restoreRecordBabyPair(); } catch (e) { /* the popup lets you pick */ }
        }
        collectBabiesFromParrot();
    } : null;
    if (lines.length) {
        // Import report in the popup, not under the button; the
        // babies collect popup chains from its Okay.
        screenParrotPopup('Imported ' + lines.length + (lines.length === 1 ? ' screen.' : ' screens.'),
            lines.join('\n'), collectBabies);
    } else if (collectBabies) {
        collectBabies();
    }
}

document.addEventListener('DOMContentLoaded', screenParrotImportInit);
