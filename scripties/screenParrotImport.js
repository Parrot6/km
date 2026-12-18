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
// and are never imported. A noble's equipment half has no KM field
// to land in yet: it is listed and reported, never silently dropped
// and never stored as guessed gear (item=null slots stay unnamed).
// Each record's data is the same shape the PWA's own reader returns for
// that screenshot (the parrot's readers are ports of these, tested
// against the same fixtures), so it goes through the same apply code.
//
// Records newer than the last import (a persisted watermark) are listed
// with a tick box each; Import applies the ticked ones and only then
// advances the watermark. Babies keep their own watermark and popup.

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

function screenParrotSetStatus(text) {
    var el = document.getElementById('screenParrotImportStatus');
    if (el) el.textContent = text;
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
    if (s.kind === 'nobleEquipment') return 'equipment only — KM has no equipment field to store it in yet';
    if (s.kind === 'noble' && state === 'partial') return 'traits only — equipment half not captured';
    if ((s.kind === 'resources' || s.kind === 'armyList') && state === 'partial') {
        var parts = s.data.assembly && s.data.assembly.parts;
        return parts > 1 ? 'merged from ' + parts + ' captures' : '';
    }
    return '';
}

// Records that must not import on a blind "Import ticked": replaced
// records, incomplete/conflicting armies, equipment with nowhere to go.
function screenParrotDefaultTick(s) {
    var state = screenParrotAssemblyState(s.data);
    if (state === 'superseded' || state === 'expired') return false;
    if (s.kind === 'armyDetail' && (state === 'partial' || state === 'unreconciled')) return false;
    if (s.kind === 'nobleEquipment') return false;
    return true;
}

// One line describing an equipment half: named items only where the
// parrot was confident (item set); item=null slots are reported by
// level/colour as unidentified, the guess is never presented as gear.
function screenParrotEquipmentSummary(data) {
    var slots = data && data.equipment && Array.isArray(data.equipment.slots) ? data.equipment.slots : [];
    if (!slots.length) return '';
    var parts = slots.map(function (slot) {
        var lv = slot.level != null ? ' Lv ' + slot.level : '';
        var colour = slot.colour ? ' ' + slot.colour : '';
        return slot.slot + lv + colour + (slot.item ? ' (' + slot.item + ')' : ' (item not identified)');
    });
    return 'Equipment read: ' + parts.join(', ') + ' — not stored, KM nobles have no equipment field yet.';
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
    screenParrotSetStatus('Asking Screen Parrot what it has read…');
    document.getElementById('screenParrotImportReview').innerHTML = '';
    try {
        var screensRaw = null, babiesRaw = null, reached = false;
        try { screensRaw = await screenParrotFetchJson(port, '/screens.json'); reached = true; } catch (e) { screensRaw = null; }
        try { babiesRaw = await screenParrotFetchJson(port, '/babies.json'); reached = true; } catch (e) { babiesRaw = null; }
        if (!reached) {
            screenParrotSetStatus('Screen Parrot not reachable on port ' + port
                + ' — check the app is running and the port matches, then try again.');
            return;
        }
        var screens = screenParrotNewScreens(screensRaw, screenParrotScreensWatermark());
        var newBabies = babiesRaw ? screenParrotNewBabyCount(babiesRaw) : 0;
        if (!screens.length && !newBabies) {
            screenParrotSetStatus('Nothing new — everything Screen Parrot has read was already imported.');
            return;
        }
        screenParrotOffer = {
            screens: screens,
            newBabies: newBabies,
            newest: screens.length ? screens[screens.length - 1].at : 0
        };
        screenParrotSetStatus('');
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
    screenParrotSetStatus('Import cancelled — nothing imported.');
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

function screenParrotApplyNoble(data) {
    var name = String(data.name || '').trim();
    if (!name) return 'Noble: no name read — import that one from a screenshot instead.';
    if (Nobles[name] !== undefined && !confirm('Do you want to overwrite ' + name + '?')) return 'Noble ' + name + ': kept the existing one.';
    var make = function (list) {
        var out = {}, missing = [];
        (Array.isArray(list) ? list : []).forEach(function (traitName) {
            var base = TraitList[traitName];
            if (!base) { missing.push(traitName); return; }
            var copy = base.copy(function (x) { previewTraitBox(x); }, function (x) { hideNoblePreviewCard(x); });
            out[copy.ID] = copy;
        });
        return { traits: out, missing: missing };
    };
    var inh = make(data.inherited), inn = make(data.innate);
    var tier = data.tier || 'Normal';
    var role = data.role || 'Explorer';
    Nobles[name] = new Noble(name, tier, inh.traits, inn.traits, role, null, null, null, null, null, null);
    if (Nobles[name].OnlineTags && Nobles[name].OnlineTags.Online && typeof delistNoble === 'function') delistNoble(Nobles[name], true);
    var missing = inh.missing.concat(inn.missing);
    var line = 'Noble ' + name + ' (' + tier + ' ' + role + ') added with '
        + Object.keys(inh.traits).length + ' inherited and ' + Object.keys(inn.traits).length + ' innate traits'
        + (missing.length ? '; unknown traits skipped: ' + missing.join(', ') : '') + '.';
    var equipment = screenParrotEquipmentSummary(data);
    if (equipment) line += '\n' + equipment;
    else if (screenParrotAssemblyState(data) === 'partial') {
        line += '\nTraits only — capture the Equipment/Details tab to read the gear half.';
    }
    return line;
}

function screenParrotApplyNobleEquipment(data) {
    var name = String(data.name || '').trim();
    var equipment = screenParrotEquipmentSummary(data);
    return 'Noble equipment' + (name ? ' for ' + name : '') + ': nothing stored — KM nobles have no '
        + 'equipment field yet, and no noble is created from equipment alone.'
        + (equipment ? '\n' + equipment : '');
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
    noble: screenParrotApplyNoble,
    nobleEquipment: screenParrotApplyNobleEquipment,
    resources: screenParrotApplyResources
};

function screenParrotApplyReview() {
    var offer = screenParrotOffer;
    if (!offer) return;
    var lines = [];
    var ctx = {};
    var nobles = false;
    offer.screens.forEach(function (s, i) {
        var tick = document.querySelector('[data-sp-screen="' + i + '"]');
        if (tick && !tick.checked) return;
        try {
            var state = screenParrotAssemblyState(s.data);
            if (state === 'superseded' || state === 'expired') {
                lines.push(ScreenParrotKindLabels[s.kind] + ': not imported — replaced by a newer capture.');
                return;
            }
            lines.push(ScreenParrotAppliers[s.kind](s.data, ctx));
            if (s.kind === 'noble') nobles = true;
        } catch (ex) {
            lines.push(ScreenParrotKindLabels[s.kind] + ': failed (' + (ex && ex.message ? ex.message : ex) + ').');
        }
    });
    if (ctx.armies) {
        if (typeof saveArmyTemplates === 'function') saveArmyTemplates();
        if (typeof renderArmyTemplateBar === 'function') renderArmyTemplateBar();
        if (typeof renderArmyTemplateCards === 'function') renderArmyTemplateCards();
    }
    if (nobles && typeof saveState === 'function') saveState();
    if (ctx.resources && typeof resourceRenderStock === 'function') resourceRenderStock();
    if (offer.newest) localStorage.setItem(ScreenParrotScreensWatermarkKey, new Date(offer.newest).toISOString());
    var babiesTick = document.getElementById('screenParrotBabiesTick');
    var wantBabies = offer.newBabies && (!babiesTick || babiesTick.checked);
    screenParrotOffer = null;
    var box = document.getElementById('screenParrotImportReview');
    box.innerHTML = '';
    if (lines.length) {
        var pre = document.createElement('pre');
        pre.className = 'screenParrotReport';
        pre.style.whiteSpace = 'pre-wrap';
        pre.style.textAlign = 'left';
        pre.textContent = lines.join('\n');
        box.appendChild(pre);
    }
    screenParrotSetStatus(lines.length ? 'Imported ' + lines.length + (lines.length === 1 ? ' screen.' : ' screens.') : '');
    if (wantBabies && typeof collectBabiesFromParrot === 'function') {
        if (typeof restoreRecordBabyPair === 'function' && !RecordBabyPairState.XX && !RecordBabyPairState.XY) {
            try { restoreRecordBabyPair(); } catch (e) { /* the popup lets you pick */ }
        }
        collectBabiesFromParrot();
    }
}

document.addEventListener('DOMContentLoaded', screenParrotImportInit);
