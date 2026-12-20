// Alliance Portal — replaces the Noble Marketplace sheet (route #noblesOnline
// kept). Account-owned alliances on the KM cloud identity: public directory,
// founding/joining by private code, member views over cloud-synced nobles,
// and read-only noble pools for Nobles Rank + the Nursery breeder picker.
//
// FLAG GATING: everything here is inert until an alliance endpoint answers
// without 503 {"error":"disabled"} (KM_ALLIANCES_ENABLED on the server, the
// kmSync/kmAuth pattern). While disabled the sheet renders an "unavailable"
// state and the Rank / Nursery integrations stay hidden.
var AlliancePortalState = {
    enabled: null,          // null = not probed yet, true/false after probe
    probePromise: null,
    mine: null,             // cached allianceMine rows (memory only)
    minePromise: null,
    displayName: null,
    directory: { page: 1, q: '', shard: '', rows: [], hasMore: false, shards: [] },
    homeTab: null,          // 'browse' | 'mine' — last portal tab shown
    homeTabChosen: false,   // true once the user taps a tab this session
    view: null,             // current allianceView payload
    viewNobles: null,       // summaries payload for the open alliance
    viewArmies: null,       // allianceArmies summaries for the open alliance
    expandedOwners: {}      // member_handle -> true once full nobles drawn
};
// Pooled nobles for the currently selected alliance, keyed for rank lookups.
// Memory only — never localStorage, never merged into the persisted Nobles.
var AlliancePoolNobles = {};
var AlliancePoolCache = {}; // alliance_id -> { byKey, list, name }
var ALLIANCE_COMPARE_POOL_CAP = 300;

function allianceSignedIn() {
    return !!(window.kmAuth && window.kmAuth.isSignedIn());
}

function allianceApi(path, options) {
    options = options || {};
    var headers = {};
    var token = window.kmAuth ? window.kmAuth.getToken() : null;
    if (token) {
        headers['Authorization'] = 'Bearer ' + token;
        headers['X-Arcade-Token'] = token;
    }
    var fetchOpts = { method: options.method || 'GET', headers: headers };
    if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        fetchOpts.body = JSON.stringify(options.body);
    }
    var url = ApiUrl(path);
    if (options.query) {
        var qs = Object.keys(options.query).filter(function (k) { return options.query[k] !== undefined && options.query[k] !== null && options.query[k] !== ''; })
            .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(options.query[k]); }).join('&');
        if (qs) url += '?' + qs;
    }
    return fetch(url, fetchOpts).then(function (res) {
        return res.text().then(function (text) {
            var json = null;
            var trimmed = (text || '').trim();
            if (trimmed && trimmed.charAt(0) !== '<') {
                try { json = JSON.parse(trimmed); } catch (e) { /* not json */ }
            }
            // A 2xx whose body is not JSON is the host's bot-check splash
            // (or another non-answer): never "ok". Callers that check
            // res.ok alone (the flag probe above all) read it as data.
            var html = json === null && trimmed.length > 0;
            return { ok: res.ok && !html, status: res.status, json: json, html: html };
        });
    }).catch(function () {
        return { ok: false, status: 0, json: null, networkError: true };
    });
}

function allianceIsDisabledResponse(res) {
    return res && res.status === 503 && res.json && res.json.error === 'disabled';
}

// Probe the flag via the public directory (the only signed-out endpoint).
// Resolves true only when the server answers enabled.
function allianceProbe() {
    if (AlliancePortalState.enabled !== null) return Promise.resolve(AlliancePortalState.enabled);
    if (AlliancePortalState.probePromise) return AlliancePortalState.probePromise;
    AlliancePortalState.probePromise = allianceApi('allianceDirectory', { query: { page: 1 } }).then(function (res) {
        if (allianceIsDisabledResponse(res)) {
            AlliancePortalState.enabled = false;
        } else if (res.ok) {
            AlliancePortalState.enabled = true;
            if (res.json && Array.isArray(res.json.alliances)) {
                AlliancePortalState.directory.rows = res.json.alliances;
                AlliancePortalState.directory.hasMore = !!res.json.has_more;
                if (Array.isArray(res.json.shards)) AlliancePortalState.directory.shards = res.json.shards;
            }
        } else {
            // Unreachable / unexpected: stay inert, allow a later re-probe.
            AlliancePortalState.enabled = false;
            AlliancePortalState.probePromise = null;
            return false;
        }
        return AlliancePortalState.enabled;
    });
    return AlliancePortalState.probePromise;
}

function alliancePortalEnabled() {
    return AlliancePortalState.enabled === true;
}

// Idempotent startup for surfaces that borrow portal data WITHOUT opening
// the portal sheet (the Rank popup's Noble Pool section, the Nursery
// breeder sources): runs the same initialization the sheet performs — the
// flag probe, then loading my alliances when signed in. The probe and the
// mine load are both cached/shared underneath, so calling this on every
// Rank open costs nothing after the first time and never double-inits.
function ensureAlliancePortalReady() {
    var probe;
    try { probe = allianceProbe(); } catch (e) { return Promise.resolve(false); }
    return probe.then(function (enabled) {
        if (!enabled || !allianceSignedIn()) return enabled;
        return ensureAllianceMine().then(function () { return true; });
    }).catch(function () { return false; });
}

function allianceEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

function allianceEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
}

// Small icon-only button (pencil, trash, ...) for the manage rows.
// `icon` is a Bootstrap Icons name without the "bi-" prefix.
function allianceIconBtn(icon, label, extraCls) {
    var b = allianceEl('button', 'allianceIconBtn' + (extraCls ? ' ' + extraCls : ''));
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    var i = allianceEl('i', 'bi bi-' + icon);
    i.setAttribute('aria-hidden', 'true');
    b.appendChild(i);
    return b;
}

// In-app confirmation (same look as the other kmPopup dialogs) for
// deletes and other changes that can't be undone. Resolves true only
// when the confirm button is pressed; Cancel, the close button and
// Escape resolve false.
function allianceConfirm(opts) {
    return new Promise(function (resolve) {
        var prevFocus = document.activeElement;
        var pop = allianceEl('div', 'kmPopup allianceConfirmPopup');
        pop.setAttribute('role', 'alertdialog');
        pop.setAttribute('aria-modal', 'true');
        pop.style.setProperty('--kmPopupAccent', opts.danger === false ? '#7cc4ff' : '#ff8a8a');
        var header = allianceEl('div', 'kmPopupHeader');
        var h = allianceEl('h2', '', opts.title || 'Are you sure?');
        h.id = 'allianceConfirmTitle';
        pop.setAttribute('aria-labelledby', h.id);
        header.appendChild(h);
        pop.appendChild(header);
        if (opts.message) pop.appendChild(allianceEl('p', 'allianceConfirmMessage', opts.message));
        var btns = allianceEl('div', 'allianceConfirmButtons');
        var cancel = allianceEl('button', 'kmPopupButton kmPopupSecondary', opts.cancelLabel || 'Cancel');
        cancel.type = 'button';
        var ok = allianceEl('button', 'kmPopupButton' + (opts.danger === false ? '' : ' kmPopupWarn'), opts.confirmLabel || 'Delete');
        ok.type = 'button';
        btns.appendChild(cancel);
        btns.appendChild(ok);
        pop.appendChild(btns);
        function close(result) {
            document.removeEventListener('keydown', onKey, true);
            pop.remove();
            if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus();
            resolve(result);
        }
        function onKey(e) {
            if (e.key === 'Escape') { e.preventDefault(); close(false); }
        }
        cancel.addEventListener('click', function () { close(false); });
        ok.addEventListener('click', function () { close(true); });
        document.addEventListener('keydown', onKey, true);
        document.body.appendChild(pop);
        pop.style.display = 'block';
        cancel.focus();
    });
}

function allianceRelTime(iso) {
    if (!iso) return '';
    var t = Date.parse(iso);
    if (isNaN(t)) return '';
    var secs = Math.max(0, Math.floor((Date.now() - t) / 1000));
    if (secs < 60) return 'just now';
    if (secs < 3600) return Math.floor(secs / 60) + 'm ago';
    if (secs < 86400) return Math.floor(secs / 3600) + 'h ago';
    return Math.floor(secs / 86400) + 'd ago';
}

function allianceMsg(root, text) {
    var msg = root.querySelector('.alliancePortalMsg');
    if (!msg) {
        msg = allianceEl('div', 'alliancePortalMsg');
        root.appendChild(msg);
    }
    msg.textContent = text || '';
}

// Friendly text for server errors, incl. the unique-name rule (D9).
function allianceErrorText(res, fallback) {
    var err = res && res.json && (res.json.error || res.json.message);
    if (err === 'name_taken' || (typeof err === 'string' && /name.*taken|already.*name/i.test(err))) {
        return 'That alliance name is taken — please choose another.';
    }
    if (res && res.status === 429) return 'Too many attempts — please wait a bit and try again.';
    if (res && res.status === 401) return 'Please sign in first.';
    if (res && res.status === 403) return 'You are not a member of this alliance.';
    if (typeof err === 'string' && err && err !== 'disabled') return err;
    return fallback;
}

// ---------------- Imgur image flow (Recipe Hero method, §6) ----------------
// Same direct browser upload as scripties/upload.js: POST the file to the
// RapidAPI Imgur proxy with the site's Client-ID + RapidAPI key. The key
// itself lives only in upload.js, which index.html loads as a script before
// this controller, exposing it as the KmImgurApiKey global — read it from
// that loaded copy. NEVER scrape it by fetching scripties/upload.js: the
// host pins stale bytes at fixed URLs, and the untagged URL kept serving
// the pre-v1.144 file (foreign key, RapidAPI 403 "not subscribed") on live
// long after the tagged script had the current key (fixed v1.164).
var allianceImgurKeyPromise = null;
function allianceImgurKey() {
    if (!allianceImgurKeyPromise) {
        if (typeof KmImgurApiKey === 'string' && KmImgurApiKey) {
            allianceImgurKeyPromise = Promise.resolve(KmImgurApiKey);
        } else {
            // Fallback (upload.js failed to load as a script): fetch the exact
            // cache-busted URL of the upload.js script tag index.html used, so
            // the scraped bytes are the current build's, never the pinned
            // untagged copy.
            var tag = document.querySelector('script[src*="upload.js"]');
            var url = tag ? tag.getAttribute('src') : BaseUrl('scripties/upload.js');
            allianceImgurKeyPromise = fetch(url).then(function (r) { return r.text(); }).then(function (text) {
                var m = text.match(/KmImgurApiKey\s*=\s*'([^']+)'/) || text.match(/apiKey\s*=\s*'([^']+)'/);
                return m ? m[1] : null;
            }).catch(function () { return null; });
        }
    }
    return allianceImgurKeyPromise;
}

// Picked photos are cropped square in-app and re-encoded to a 512px JPEG
// before upload, so a full-size phone photo can't fail on size limits and
// the canvas normalizes whatever format the phone produced.
var ALLIANCE_IMAGE_MAX = 512;
var allianceLastUploadError = '';
function allianceCropImageFile(file) {
    return new Promise(function (resolve) {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () { allianceOpenCropper(img, url, resolve); };
        img.onerror = function () {
            URL.revokeObjectURL(url);
            alert('Could not read that image — please try a different one.');
            resolve(null);
        };
        img.src = url;
    });
}

function allianceOpenCropper(img, url, resolve) {
    var old = document.getElementById('allianceCropPop');
    if (old) old.remove();
    var pop = allianceEl('div');
    pop.id = 'allianceCropPop';
    pop.appendChild(allianceEl('h3', 'mb-2', 'Crop Alliance Image'));
    var size = Math.min(Math.floor(window.innerWidth * 0.78), 320);
    var canvas = document.createElement('canvas');
    canvas.id = 'allianceCropCanvas';
    canvas.width = size; canvas.height = size;
    pop.appendChild(canvas);
    var zoomRow = allianceEl('div', 'allianceCropZoomRow');
    zoomRow.appendChild(allianceEl('span', '', 'Zoom'));
    var zoom = document.createElement('input');
    zoom.type = 'range'; zoom.min = '1'; zoom.max = '3'; zoom.step = '0.01'; zoom.value = '1';
    zoom.className = 'allianceCropZoom';
    zoomRow.appendChild(zoom);
    pop.appendChild(zoomRow);
    pop.appendChild(allianceEl('div', 'allianceCropHint', 'Drag the image to position it — the square is what gets uploaded.'));
    var btnRow = allianceEl('div', 'row g-0 justify-content-center mt-2');
    var useBtn = allianceEl('button', 'col-auto', 'Use Image');
    var cancelBtn = allianceEl('button', 'col-auto ms-2 deleteBtn', 'Cancel');
    useBtn.type = 'button'; cancelBtn.type = 'button';
    btnRow.appendChild(useBtn); btnRow.appendChild(cancelBtn);
    pop.appendChild(btnRow);
    document.body.appendChild(pop);

    var baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    var state = { scale: baseScale, x: (size - img.naturalWidth * baseScale) / 2, y: (size - img.naturalHeight * baseScale) / 2 };
    function clamp() {
        var w = img.naturalWidth * state.scale, h = img.naturalHeight * state.scale;
        state.x = Math.min(0, Math.max(size - w, state.x));
        state.y = Math.min(0, Math.max(size - h, state.y));
    }
    function draw() {
        clamp();
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, state.x, state.y, img.naturalWidth * state.scale, img.naturalHeight * state.scale);
    }
    zoom.addEventListener('input', function () {
        var cx = size / 2, cy = size / 2;
        var ix = (cx - state.x) / state.scale, iy = (cy - state.y) / state.scale;
        state.scale = baseScale * parseFloat(zoom.value);
        state.x = cx - ix * state.scale;
        state.y = cy - iy * state.scale;
        draw();
    });
    var drag = null;
    canvas.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { } });
    canvas.addEventListener('pointermove', function (e) {
        if (!drag) return;
        state.x += e.clientX - drag.x; state.y += e.clientY - drag.y;
        drag = { x: e.clientX, y: e.clientY };
        draw();
    });
    canvas.addEventListener('pointerup', function () { drag = null; });
    canvas.addEventListener('pointercancel', function () { drag = null; });
    function close(result) {
        pop.remove();
        URL.revokeObjectURL(url);
        resolve(result);
    }
    cancelBtn.onclick = function () { close(null); };
    useBtn.onclick = function () {
        var out = document.createElement('canvas');
        out.width = ALLIANCE_IMAGE_MAX; out.height = ALLIANCE_IMAGE_MAX;
        var octx = out.getContext('2d');
        octx.fillStyle = '#fff';
        octx.fillRect(0, 0, ALLIANCE_IMAGE_MAX, ALLIANCE_IMAGE_MAX);
        var k = ALLIANCE_IMAGE_MAX / size;
        octx.drawImage(img, state.x * k, state.y * k, img.naturalWidth * state.scale * k, img.naturalHeight * state.scale * k);
        if (out.toBlob) out.toBlob(function (blob) { close(blob); }, 'image/jpeg', 0.85);
        else close(null);
    };
    draw();
}

function allianceUploadImage(blob) {
    if (!blob) return Promise.resolve(null);
    allianceLastUploadError = '';
    return allianceImgurKey().then(function (apiKey) {
        if (!apiKey) { allianceLastUploadError = 'no image key available'; return null; }
        var formData = new FormData();
        formData.append('image', blob, 'alliance-image.jpg');
        return new Promise(function (resolve) {
            $.ajax({
                async: true,
                crossDomain: true,
                url: 'https://imgur-apiv3.p.rapidapi.com/3/image',
                method: 'POST',
                datatype: 'json',
                headers: {
                    'Authorization': 'Client-ID d977a7cc9464eca',
                    'x-rapidapi-key': apiKey,
                    'x-rapidapi-host': 'imgur-apiv3.p.rapidapi.com'
                },
                processData: false,
                contentType: false,
                data: formData,
                success: function (res) { resolve(res && res.data && res.data.link ? res.data.link : null); },
                error: function (xhr) {
                    try {
                        var j = xhr && xhr.responseJSON;
                        allianceLastUploadError = (j && (j.message || (j.data && j.data.error))) || '';
                        if (!allianceLastUploadError && xhr && xhr.responseText) {
                            var parsed = JSON.parse(xhr.responseText);
                            allianceLastUploadError = parsed.message || '';
                        }
                    } catch (e) { /* keep blank */ }
                    if (!allianceLastUploadError) allianceLastUploadError = 'HTTP ' + ((xhr && xhr.status) || '?');
                    resolve(null);
                }
            });
        });
    });
}

// Resolve the image_url for a create/update call: a picked file goes
// through the crop/compress step and is uploaded first; an existing Imgur
// URL is kept as-is (Recipe Hero policy); cancelling the crop or a failed
// upload leaves the alliance imageless rather than blocking the save.
function allianceResolveImage(fileInput, currentUrl) {
    var file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) return Promise.resolve(currentUrl || null);
    return allianceCropImageFile(file).then(function (blob) {
        if (!blob) return currentUrl || null;
        return allianceUploadImage(blob).then(function (link) {
            if (!link) alert('Image upload failed' + (allianceLastUploadError ? ' (' + allianceLastUploadError + ')' : '') + ' — saving without a new image. You can retry from Manage.');
            return link || currentUrl || null;
        });
    });
}

// The portal display name and the Tools sheet "Name:" field
// (#playerNameInput, localStorage['playerNameInput'], a cloud-synced
// settings key) are ONE value: the server profile (km_profiles) is the
// account-level copy, and every edit path writes both. Editing either
// field edits the same name other alliance members see.
function allianceSyncSharedDisplayName(name) {
    var input = document.getElementById('playerNameInput');
    // Never yank the field out from under someone typing in it.
    if (input && document.activeElement === input) return;
    if (input && input.value !== name) input.value = name;
    try { localStorage.setItem('playerNameInput', name); } catch (e) { /* ignore */ }
    if (typeof saveState === 'function') { try { saveState(); } catch (e) { /* ignore */ } }
}

// ---------------- Data: mine / view / pooled nobles ----------------
function ensureAllianceMine(force) {
    if (!allianceSignedIn()) return Promise.resolve([]);
    if (!force && AlliancePortalState.mine) return Promise.resolve(AlliancePortalState.mine);
    if (!force && AlliancePortalState.minePromise) return AlliancePortalState.minePromise;
    AlliancePortalState.minePromise = allianceApi('allianceMine').then(function (res) {
        AlliancePortalState.minePromise = null;
        if (allianceIsDisabledResponse(res)) { AlliancePortalState.enabled = false; return []; }
        if (!res.ok || !res.json) return AlliancePortalState.mine || [];
        var rows = Array.isArray(res.json) ? res.json : (res.json.alliances || []);
        AlliancePortalState.mine = rows;
        if (res.json.display_name) {
            AlliancePortalState.displayName = res.json.display_name;
            allianceSyncSharedDisplayName(res.json.display_name);
            var dn = document.getElementById('allianceDisplayNameInput');
            if (dn && document.activeElement !== dn) dn.value = res.json.display_name;
        }
        return rows;
    });
    return AlliancePortalState.minePromise;
}

function allianceMineById(id) {
    return (AlliancePortalState.mine || []).find(function (a) { return String(a.alliance_id) === String(id); }) || null;
}

function allianceFetchView(allianceId) {
    return allianceApi('allianceView', { query: { alliance_id: allianceId } }).then(function (res) {
        if (allianceIsDisabledResponse(res)) { AlliancePortalState.enabled = false; return null; }
        if (!res.ok || !res.json) return null;
        return res.json;
    });
}

// Summaries for every member (light call), per §7.1.
function allianceFetchNobleSummaries(allianceId) {
    return allianceApi('allianceNobles', { query: { alliance_id: allianceId } }).then(function (res) {
        if (!res.ok || !res.json) return null;
        return res.json;
    });
}

// Full noble docs for one member (paged by member, §7.1).
function allianceFetchMemberNobles(allianceId, memberHandle) {
    return allianceApi('allianceNobles', { query: { alliance_id: allianceId, member: memberHandle } }).then(function (res) {
        if (!res.ok || !res.json) return [];
        var rows = res.json.nobles || (Array.isArray(res.json) ? res.json : []);
        return rows.map(function (r) { return (r && (r.noble !== undefined ? r.noble : r)); });
    });
}

// Army templates, shared like nobles (allianceArmies): summaries for
// every member, then one member's full templates on expand.
function allianceFetchArmySummaries(allianceId) {
    return allianceApi('allianceArmies', { query: { alliance_id: allianceId } }).then(function (res) {
        if (!res.ok || !res.json) return null;
        return res.json;
    });
}
function allianceFetchMemberArmies(allianceId, memberHandle) {
    return allianceApi('allianceArmies', { query: { alliance_id: allianceId, member: memberHandle } }).then(function (res) {
        if (!res.ok || !res.json || !Array.isArray(res.json.templates)) return null;
        return res.json.templates;
    });
}

// Build a real Noble object from a raw cloud noble_json via the same
// reloadTraits path the marketplace import uses. Pool-only fields ride on
// the object (AllianceOwner etc.) — the object is never persisted.
function buildAlliancePoolNoble(raw, ownerName, ownerIsSelf, allianceId, allianceName) {
    if (!raw) return null;
    if (typeof raw === 'string') {
        try { raw = JSON.parse(raw); } catch (e) { return null; }
    }
    var data = JSON.parse(JSON.stringify(raw));
    if (typeof repairNobleJson === 'function') repairNobleJson(data);
    reloadTraits(data);
    var noble = new Noble(data.Name, data.Tier, data.InheretedTraits, data.InnateTraits,
        data.Role != null ? data.Role : Roles.Captain, data.Level != null ? data.Level : 1,
        true, data.UUID || null, data.OnlineTags || {}, null, data.Gender);
    noble.AllianceOwner = ownerName;
    noble.AllianceOwnerIsSelf = !!ownerIsSelf;
    noble.AllianceId = allianceId;
    noble.AllianceName = allianceName || '';
    return noble;
}

// Fetch (once per session per alliance) and build the deduped pool.
// Dedupe by uuid: a local copy wins; cross-member duplicates keep the
// first owner alphabetically. Returns { byKey, list }.
function ensureAlliancePool(allianceId, force) {
    if (!force && AlliancePoolCache[allianceId]) return Promise.resolve(AlliancePoolCache[allianceId]);
    var mineRow = allianceMineById(allianceId);
    var allianceName = mineRow ? mineRow.name : '';
    return allianceFetchNobleSummaries(allianceId).then(function (summary) {
        if (!summary) return { byKey: {}, list: [] };
        var members = summary.members || [];
        // The viewer's OWN nobles never enter the pool: "Mine" already
        // covers the local roster, and a server-only copy of an own
        // noble (e.g. a legacy-uploaded row sync never adopted) must
        // not surface as a phantom pool entry. Other members only.
        members = members.filter(function (m) { return !m.owner_is_self; });
        // Alphabetical owner order makes cross-member dedupe deterministic.
        var ordered = members.slice().sort(function (a, b) {
            return String(a.owner_display_name || '').localeCompare(String(b.owner_display_name || ''));
        });
        return Promise.all(ordered.map(function (m) {
            return allianceFetchMemberNobles(allianceId, m.member_handle).then(function (docs) {
                return { member: m, docs: docs };
            });
        })).then(function (perMember) {
            var localUuids = {};
            for (var k in Nobles) { if (Nobles[k] && Nobles[k].UUID) localUuids[Nobles[k].UUID] = true; }
            var seenUuid = {};
            var byKey = {};
            var list = [];
            perMember.forEach(function (pm) {
                pm.docs.forEach(function (doc) {
                    var noble = buildAlliancePoolNoble(doc, pm.member.owner_display_name, pm.member.owner_is_self, allianceId, allianceName);
                    if (!noble) return;
                    if (noble.UUID && localUuids[noble.UUID]) return; // local copy wins
                    if (noble.UUID && seenUuid[noble.UUID]) return;   // first owner alphabetically wins
                    if (noble.UUID) seenUuid[noble.UUID] = true;
                    var key = noble.Name;
                    if (byKey[key] || Nobles[key]) key = noble.Name + ' [' + (pm.member.owner_display_name || 'Player') + ']';
                    var i = 1;
                    while (byKey[key] || Nobles[key]) { key = noble.Name + '(' + i + ') [' + (pm.member.owner_display_name || 'Player') + ']'; i++; }
                    noble.__poolKey = key;
                    byKey[key] = noble;
                    list.push(noble);
                });
            });
            var pool = { byKey: byKey, list: list, name: allianceName };
            AlliancePoolCache[allianceId] = pool;
            return pool;
        });
    });
}

function allianceOwnerChip(noble) {
    if (!noble || !noble.AllianceOwner) return null;
    var chip = allianceEl('div', 'allianceOwnerChip', noble.AllianceOwnerIsSelf ? 'from You' : 'from ' + noble.AllianceOwner);
    return chip;
}

// ---------------- Sheet rendering ----------------
function initializeAlliancePortalScreen() {
    var root = document.getElementById('alliancePortalRoot');
    if (!root) return;
    root.innerHTML = '';
    root.appendChild(allianceEl('div', 'text-center', 'Loading Alliance Portal…'));
    allianceProbe().then(function (enabled) {
        if (!enabled) { renderAlliancePortalDisabled(root); return; }
        renderAlliancePortalHome(root);
    });
}

function renderAlliancePortalDisabled(root) {
    root.innerHTML = '';
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.appendChild(allianceEl('h3', '', 'Alliance Portal'));
    box.appendChild(allianceEl('div', 'text-center', "The Alliance Portal can't be reached right now. Please try again later."));
    root.appendChild(box);
}

function renderAlliancePortalHome(root) {
    root.innerHTML = '';
    AlliancePortalState.view = null;
    AlliancePortalState.viewNobles = null;
    AlliancePortalState.expandedOwners = {};
    var signedIn = allianceSignedIn();
    if (!AlliancePortalState.homeTabChosen) {
        AlliancePortalState.homeTab = signedIn ? 'mine' : 'browse';
    }
    if (signedIn) root.appendChild(renderAllianceDisplayNameRow(root));
    // In-sheet tab switch, styled after the Trading Post sheet's tab
    // bar (.tradeTableTab): Browse Alliances (public directory) and My
    // Alliances (memberships + founding) are separate panes under the
    // tab row; the alliance detail view replaces the whole home as its
    // own screen, as before.
    var tabs = allianceEl('div', 'alliancePortalTabs row g-0');
    var browseBtn = allianceEl('button', 'alliancePortalTab col text-center', 'Browse Alliances');
    var mineBtn = allianceEl('button', 'alliancePortalTab col text-center', 'My Alliances');
    browseBtn.type = 'button'; mineBtn.type = 'button';
    browseBtn.id = 'allianceTabBtnBrowse'; mineBtn.id = 'allianceTabBtnMine';
    tabs.appendChild(browseBtn); tabs.appendChild(mineBtn);
    root.appendChild(tabs);
    var browsePane = allianceEl('div', 'alliancePortalPane'); browsePane.id = 'allianceTabBrowse';
    var minePane = allianceEl('div', 'alliancePortalPane'); minePane.id = 'allianceTabMine';
    root.appendChild(browsePane); root.appendChild(minePane);
    var applyTab = function () {
        var mine = AlliancePortalState.homeTab === 'mine';
        browsePane.style.display = mine ? 'none' : '';
        minePane.style.display = mine ? '' : 'none';
        browseBtn.classList.toggle('selected', !mine);
        mineBtn.classList.toggle('selected', mine);
    };
    browseBtn.onclick = function () { AlliancePortalState.homeTab = 'browse'; AlliancePortalState.homeTabChosen = true; applyTab(); };
    mineBtn.onclick = function () { AlliancePortalState.homeTab = 'mine'; AlliancePortalState.homeTabChosen = true; applyTab(); };
    browsePane.appendChild(renderAllianceDirectory(root));
    if (!signedIn) {
        minePane.appendChild(renderAllianceSignInBlock());
    } else {
        var loading = allianceEl('div', 'text-center', 'Loading your alliances…');
        minePane.appendChild(loading);
        ensureAllianceMine().then(function (mine) {
            minePane.innerHTML = '';
            minePane.appendChild(renderAllianceMineList(root, mine));
            minePane.appendChild(renderAllianceCreateBlock(root));
        });
    }
    applyTab();
}

function renderAllianceSignInBlock() {
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.appendChild(allianceEl('h3', '', 'Join the Alliance Portal'));
    box.appendChild(allianceEl('div', 'kmAccountText text-center', 'Sign in with Google to found or join an alliance.'));
    var host = allianceEl('div', 'kmGoogleBtnHost');
    host.id = 'allianceGoogleBtnHost';
    box.appendChild(host);
    if (window.kmAuth) {
        window.kmAuth.mountButton(host, function () { initializeAlliancePortalScreen(); }, function (msg) {
            alert('Problem: ' + msg);
        });
    }
    return box;
}

function renderAllianceDisplayNameRow(root) {
    // Presentation mirrors the Tools sheet Name row exactly ("Name:" +
    // input, toolsUserInputs styling) — it is the SAME field: edits
    // write through to the shared value (localStorage + the Tools
    // input + saveState) as you type, and commit pushes the server
    // profile (kmProfileUpdate), exactly like the Tools field. No
    // save button.
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    var wrap = allianceEl('div', 'col-12 p-0 g-0 toolsUserInputs mt-1 mx-auto');
    var row = allianceEl('div', 'row g-0 align-items-center');
    var labelCol = allianceEl('div', 'col-auto');
    var label = allianceEl('label', '', 'Name: ');
    label.htmlFor = 'allianceDisplayNameInput';
    labelCol.appendChild(label);
    var inputCol = allianceEl('div', 'col g-0 me-1');
    var input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 60;
    input.id = 'allianceDisplayNameInput';
    var profile = window.kmAuth && window.kmAuth.getProfile ? window.kmAuth.getProfile() : null;
    input.value = AlliancePortalState.displayName || (profile && profile.name) ||
        (document.getElementById('playerNameInput') ? document.getElementById('playerNameInput').value : '') || '';
    input.addEventListener('input', function () {
        allianceSyncSharedDisplayName(input.value);
    });
    input.addEventListener('change', function () {
        var name = input.value.trim();
        if (!name || AlliancePortalState.displayName === name) return;
        allianceApi('kmProfileUpdate', { method: 'POST', body: { display_name: name } }).then(function (res) {
            if (res.ok) {
                AlliancePortalState.displayName = name;
                allianceSyncSharedDisplayName(name);
            } else {
                allianceMsg(root, allianceErrorText(res, 'Could not save display name.'));
            }
        });
    });
    inputCol.appendChild(input);
    row.appendChild(labelCol);
    row.appendChild(inputCol);
    wrap.appendChild(row);
    box.appendChild(wrap);
    var info = allianceEl('div', 'allianceNameInfo', 'Only seen by your alliance members');
    box.appendChild(info);
    return box;
}

function renderAllianceMineList(root, mine) {
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.appendChild(allianceEl('h3', '', 'My Alliances'));
    if (!mine || !mine.length) {
        box.appendChild(allianceEl('div', 'text-center', 'You have not joined any alliances yet — found one below or join from the directory.'));
        return box;
    }
    mine.forEach(function (a) {
        var card = allianceEl('div', 'allianceCard');
        var row = allianceEl('div', 'row g-0 align-items-center');
        var imgCol = allianceEl('div', 'col-auto');
        var img = document.createElement('img');
        img.className = 'allianceCardImg';
        img.src = a.image_url || BaseUrl('assets/Icons/alliancePortal.png?v=4');
        img.alt = '';
        imgCol.appendChild(img);
        var mid = allianceEl('div', 'col ms-2');
        mid.appendChild(allianceEl('div', '', a.name));
        var sub = allianceEl('div', '', (a.shard_code ? 'Shard ' + a.shard_code + ' · ' : '') + (a.member_count != null ? a.member_count + ' members' : ''));
        sub.style.fontSize = '13px';
        mid.appendChild(sub);
        var roleCol = allianceEl('div', 'col-auto');
        roleCol.appendChild(allianceEl('span', 'allianceRoleBadge', a.my_role || 'member'));
        row.appendChild(imgCol);
        row.appendChild(mid);
        row.appendChild(roleCol);
        card.appendChild(row);
        card.onclick = function () { openAllianceView(a.alliance_id); };
        box.appendChild(card);
    });
    return box;
}

// Shard inputs are combo boxes over the app's Known Shards list
// (data.js): picking from the dropdown or typing freely both work, and
// typed values are forced lowercase as you type (shard codes are
// lowercase-only; the server normalizes too).
function allianceShardDatalist() {
    var dl = document.getElementById('allianceKnownShards');
    if (!dl) {
        dl = document.createElement('datalist');
        dl.id = 'allianceKnownShards';
        if (typeof KnownShards !== 'undefined' && Array.isArray(KnownShards)) {
            KnownShards.forEach(function (sh) {
                if (sh) { var o = document.createElement('option'); o.value = String(sh).toLowerCase(); dl.appendChild(o); }
            });
        }
        document.body.appendChild(dl);
    }
    return dl;
}

function allianceWireShardInput(input) {
    if (!input) return;
    allianceShardDatalist();
    input.setAttribute('list', 'allianceKnownShards');
    input.addEventListener('input', function () {
        var lower = input.value.toLowerCase();
        if (input.value !== lower) input.value = lower;
    });
    input.value = (input.value || '').toLowerCase();
}

function renderAllianceCreateBlock(root) {
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.appendChild(allianceEl('h3', '', 'Create Alliance'));
    var form = allianceEl('div', 'row g-0 justify-content-center');
    var name = document.createElement('input');
    name.type = 'text'; name.className = 'alliancePortalInput col-10 mt-1'; name.maxLength = 80;
    name.placeholder = 'Alliance name (unique)'; name.id = 'allianceCreateName';
    var shard = document.createElement('input');
    shard.type = 'text'; shard.className = 'alliancePortalInput'; shard.maxLength = 64;
    shard.placeholder = 'Shard'; shard.id = 'allianceCreateShard';
    shard.style.flex = '1 1 auto'; shard.style.minWidth = '0';
    try { shard.value = localStorage.getItem('loadShardInput') || ''; } catch (e) { /* ignore */ }
    allianceWireShardInput(shard);
    // Known Shards combo BESIDE the free-text input, taking half the row:
    // picking a shard fills the input (the lowercase handling applies);
    // free-text entry in the input keeps working as before.
    var shardPick = document.createElement('select');
    shardPick.className = 'alliancePortalInput ms-1'; shardPick.id = 'allianceCreateShardPick';
    shardPick.style.width = '50%'; shardPick.style.flex = '0 0 50%';
    var shardPickBlank = document.createElement('option');
    shardPickBlank.value = ''; shardPickBlank.textContent = 'Known Shards';
    shardPick.appendChild(shardPickBlank);
    if (typeof KnownShards !== 'undefined' && Array.isArray(KnownShards)) {
        KnownShards.forEach(function (sh) {
            if (!sh) return;
            var o = document.createElement('option');
            o.value = String(sh).toLowerCase(); o.textContent = String(sh).toLowerCase();
            shardPick.appendChild(o);
        });
    }
    shardPick.addEventListener('change', function () {
        if (!shardPick.value) return;
        // NB: no synthetic 'input' event — the app's data.js shadows the
        // global Event class, so `new Event()` is not a DOM event here.
        // The combo values are already lowercase; force it anyway.
        shard.value = String(shardPick.value).toLowerCase();
    });
    var shardRow = allianceEl('div', 'col-10 mt-1 d-flex');
    shardRow.appendChild(shard);
    shardRow.appendChild(shardPick);
    var summary = document.createElement('textarea');
    summary.className = 'alliancePortalInput col-10 mt-1'; summary.maxLength = 1000; summary.rows = 3;
    summary.placeholder = 'Summary (public)'; summary.id = 'allianceCreateSummary';
    var file = document.createElement('input');
    file.type = 'file'; file.accept = 'image/*'; file.className = 'col-10 mt-1'; file.id = 'allianceCreateImage';
    file.setAttribute('data-max-size', '10240');
    var btn = allianceEl('button', 'col-10 mt-2', 'Create Alliance');
    btn.type = 'button';
    btn.onclick = function () {
        var nm = name.value.trim();
        if (!nm) { allianceMsg(root, 'Alliance name is required.'); return; }
        btn.disabled = true;
        allianceResolveImage(file, null).then(function (imageUrl) {
            var body = { name: nm, summary: summary.value || '', shard_code: shard.value.trim().toLowerCase() };
            if (imageUrl) body.image_url = imageUrl;
            return allianceApi('allianceCreate', { method: 'POST', body: body });
        }).then(function (res) {
            btn.disabled = false;
            if (allianceIsDisabledResponse(res)) { AlliancePortalState.enabled = false; initializeAlliancePortalScreen(); return; }
            if (!res.ok || !res.json) { allianceMsg(root, allianceErrorText(res, 'Could not create the alliance.')); return; }
            AlliancePortalState.mine = null;
            var code = res.json.join_code;
            ensureAllianceMine(true).then(function () {
                renderAlliancePortalHome(root);
                if (code) allianceMsg(root, 'Alliance founded! Your join code is ' + code + ' — share it with players you want to invite.');
                if (res.json.alliance_id) openAllianceView(res.json.alliance_id);
            });
        });
    };
    [name, shardRow, summary, file, btn].forEach(function (el) { form.appendChild(el); });
    box.appendChild(form);
    return box;
}

function renderAllianceDirectory(root) {
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.id = 'allianceDirectoryBlock';
    box.appendChild(allianceEl('h3', '', 'Browse Alliances'));
    var controls = allianceEl('div', 'row g-0 justify-content-center flex-nowrap');
    // Search field mirrors the Nobles sheet's "Search nobles…" bar
    // (.nobleSearchWrap pattern: magnifier + light rounded input);
    // behaviour unchanged.
    var searchWrap = allianceEl('div', 'allianceSearchWrap col');
    var searchIcon = allianceEl('span', 'allianceSearchIcon', '🔎');
    var q = document.createElement('input');
    q.type = 'text'; q.className = 'allianceSearchInput'; q.placeholder = 'Search name…';
    q.value = AlliancePortalState.directory.q;
    searchWrap.appendChild(searchIcon);
    searchWrap.appendChild(q);
    // Shard filter combo: the distinct shards alliances actually have
    // (server-provided in the directory response), "All Shards" default.
    // Selecting one filters immediately; pagination stays server-side,
    // so has_more remains correct for the filtered result.
    var shard = document.createElement('select');
    shard.className = 'alliancePortalInput allianceShardSelect ms-1';
    shard.id = 'allianceDirectoryShardSelect';
    allianceRefreshShardOptions(shard);
    var go = allianceEl('button', 'col-auto ms-1', 'Search');
    go.type = 'button';
    go.onclick = function () {
        AlliancePortalState.directory.q = q.value.trim();
        AlliancePortalState.directory.shard = shard.value;
        AlliancePortalState.directory.page = 1;
        loadAllianceDirectory(root, box);
    };
    shard.onchange = function () {
        AlliancePortalState.directory.q = q.value.trim();
        AlliancePortalState.directory.shard = shard.value;
        AlliancePortalState.directory.page = 1;
        loadAllianceDirectory(root, box);
    };
    controls.appendChild(searchWrap); controls.appendChild(shard); controls.appendChild(go);
    box.appendChild(controls);
    var list = allianceEl('div');
    list.id = 'allianceDirectoryList';
    box.appendChild(list);
    var pager = allianceEl('div', 'row g-0 justify-content-center mt-2');
    var prev = allianceEl('button', 'col-auto alliancePagerBtn', '‹ Prev');
    var next = allianceEl('button', 'col-auto ms-2 alliancePagerBtn', 'Next ›');
    prev.type = 'button'; next.type = 'button';
    prev.id = 'allianceDirPrev'; next.id = 'allianceDirNext';
    prev.onclick = function () { if (AlliancePortalState.directory.page > 1) { AlliancePortalState.directory.page--; loadAllianceDirectory(root, box); } };
    next.onclick = function () { if (AlliancePortalState.directory.hasMore) { AlliancePortalState.directory.page++; loadAllianceDirectory(root, box); } };
    pager.appendChild(prev); pager.appendChild(next);
    box.appendChild(pager);
    loadAllianceDirectory(root, box, true);
    return box;
}

// (Re)build the Browse shard combo from the last known distinct shard
// list, keeping the current filter selected (a selected shard that no
// longer exists stays as an option so the filter state stays honest).
function allianceRefreshShardOptions(sel) {
    if (!sel) sel = document.getElementById('allianceDirectoryShardSelect');
    if (!sel) return;
    var current = AlliancePortalState.directory.shard || '';
    var shards = AlliancePortalState.directory.shards || [];
    sel.innerHTML = '';
    var all = document.createElement('option');
    all.value = '';
    all.textContent = 'All Shards';
    sel.appendChild(all);
    shards.forEach(function (sh) {
        var o = document.createElement('option');
        o.value = sh;
        o.textContent = sh;
        sel.appendChild(o);
    });
    if (current && shards.indexOf(current) === -1) {
        var extra = document.createElement('option');
        extra.value = current;
        extra.textContent = current;
        sel.appendChild(extra);
    }
    sel.value = current;
}

function loadAllianceDirectory(root, box, useCached) {
    var list = box.querySelector('#allianceDirectoryList');
    if (!list) return;
    var render = function (rows) {
        list.innerHTML = '';
        if (!rows || !rows.length) {
            list.appendChild(allianceEl('div', 'text-center mt-2', 'No alliances found.'));
        } else {
            rows.forEach(function (a) { list.appendChild(renderAllianceDirectoryRow(root, a)); });
        }
        // Prev is dead on page 1 and Next is dead when the server says
        // there is no next page — disable them rather than no-op clicks.
        var prevBtn = box.querySelector('#allianceDirPrev');
        var nextBtn = box.querySelector('#allianceDirNext');
        if (prevBtn) prevBtn.disabled = AlliancePortalState.directory.page <= 1;
        if (nextBtn) nextBtn.disabled = !AlliancePortalState.directory.hasMore;
    };
    var d = AlliancePortalState.directory;
    if (useCached && d.rows.length && d.page === 1 && !d.q && !d.shard) { render(d.rows); return; }
    list.innerHTML = '';
    list.appendChild(allianceEl('div', 'text-center mt-2', 'Loading…'));
    allianceApi('allianceDirectory', { query: { page: d.page, q: d.q, shard: d.shard } }).then(function (res) {
        if (allianceIsDisabledResponse(res)) {
            AlliancePortalState.enabled = false;
            initializeAlliancePortalScreen();
            return;
        }
        if (!res.ok || !res.json) { list.innerHTML = ''; list.appendChild(allianceEl('div', 'text-center mt-2', 'Could not load the directory.')); return; }
        d.rows = res.json.alliances || [];
        d.hasMore = !!res.json.has_more;
        if (Array.isArray(res.json.shards)) {
            d.shards = res.json.shards;
            allianceRefreshShardOptions(box.querySelector('#allianceDirectoryShardSelect'));
        }
        render(d.rows);
    });
}

function renderAllianceDirectoryRow(root, a) {
    var row = allianceEl('div', 'allianceDirectoryRow row g-0 align-items-center');
    var imgCol = allianceEl('div', 'col-auto');
    var img = document.createElement('img');
    img.className = 'allianceCardImg';
    img.src = a.image_url || BaseUrl('assets/Icons/alliancePortal.png?v=4');
    img.alt = '';
    imgCol.appendChild(img);
    var mid = allianceEl('div', 'col ms-2');
    mid.appendChild(allianceEl('div', '', a.name));
    var sub = allianceEl('div', '', (a.shard_code ? 'Shard ' + a.shard_code + ' · ' : '') + (a.member_count != null ? a.member_count + ' members' : ''));
    sub.style.fontSize = '13px';
    mid.appendChild(sub);
    if (a.summary) {
        var sum = allianceEl('div', '', a.summary);
        sum.style.fontSize = '13px';
        mid.appendChild(sum);
    }
    var btnCol = allianceEl('div', 'col-auto');
    var join = allianceEl('button', '', 'Join');
    join.type = 'button';
    join.onclick = function () { allianceJoinFlow(root, a); };
    btnCol.appendChild(join);
    row.appendChild(imgCol); row.appendChild(mid); row.appendChild(btnCol);
    return row;
}

function allianceJoinFlow(root, a) {
    if (!allianceSignedIn()) {
        alert('Sign in with Google to found or join an alliance.');
        return;
    }
    var code = window.prompt('Enter the join code for ' + a.name + ':');
    if (!code) return;
    var wasMember = !!allianceMineById(a.alliance_id);
    allianceApi('allianceJoin', { method: 'POST', body: { alliance_id: a.alliance_id, code: code } }).then(function (res) {
        if (res.json) {
            // A real server answer — trust it either way.
            if (!res.ok) { allianceMsg(root, allianceErrorText(res, "That code didn't work for this alliance.")); return; }
            allianceAfterJoin(root, a, res.json.status === 'already-member');
            return;
        }
        // Ambiguous outcome: no JSON came back — the host's splash page
        // (HTTP 200 HTML) or a network drop can swallow the response of
        // a join that DID land server-side. Never declare failure from
        // this alone: verify against allianceMine first, so the screen
        // shows the true membership state.
        allianceConfirmJoin(root, a, wasMember);
    });
}

function allianceAfterJoin(root, a, already) {
    AlliancePortalState.mine = null;
    delete AlliancePoolCache[a.alliance_id];
    ensureAllianceMine(true).then(function () {
        renderAlliancePortalHome(root);
        allianceMsg(root, already ? "You're already in " + a.name + '.' : 'Welcome to ' + a.name + '!');
        openAllianceView(a.alliance_id);
    });
}

// Ground-truth check after an ambiguous join response: a fresh
// allianceMine either confirms the membership (show the joined
// state), confirms non-membership (the code really didn't work), or
// itself fails to load — in which case say so honestly instead of
// blaming the code.
function allianceConfirmJoin(root, a, wasMember) {
    allianceApi('allianceMine').then(function (res) {
        if (!res.ok || !res.json) {
            renderAlliancePortalHome(root);
            allianceMsg(root, "Couldn't confirm whether the join went through — please check My Alliances in a moment.");
            return;
        }
        var rows = Array.isArray(res.json) ? res.json : (res.json.alliances || []);
        AlliancePortalState.mine = rows;
        if (res.json.display_name) {
            AlliancePortalState.displayName = res.json.display_name;
            allianceSyncSharedDisplayName(res.json.display_name);
            var dn = document.getElementById('allianceDisplayNameInput');
            if (dn && document.activeElement !== dn) dn.value = res.json.display_name;
        }
        if (allianceMineById(a.alliance_id)) {
            allianceAfterJoin(root, a, wasMember);
        } else {
            allianceMsg(root, "That code didn't work for this alliance.");
        }
    });
}

function allianceCopyTextFallback(text, done) {
    try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
    } catch (e) { /* ignore */ }
    if (done) done();
}

// ---------------- Alliance view + manage ----------------
function openAllianceView(allianceId) {
    var root = document.getElementById('alliancePortalRoot');
    if (!root) return;
    root.innerHTML = '';
    root.appendChild(allianceEl('div', 'text-center', 'Loading alliance…'));
    Promise.all([allianceFetchView(allianceId), allianceFetchNobleSummaries(allianceId), allianceFetchArmySummaries(allianceId)]).then(function (results) {
        var view = results[0];
        if (!view) {
            root.innerHTML = '';
            root.appendChild(allianceEl('div', 'text-center', 'Could not load that alliance.'));
            var back = allianceEl('button', '', 'Back');
            back.type = 'button';
            back.onclick = function () { renderAlliancePortalHome(root); };
            root.appendChild(back);
            return;
        }
        AlliancePortalState.view = view;
        AlliancePortalState.viewNobles = results[1];
        AlliancePortalState.viewArmies = results[2];
        AlliancePortalState.expandedOwners = {};
        renderAllianceView(root, view);
    });
}

function allianceMyRole(view) {
    if (view.my_role) return view.my_role;
    var mine = allianceMineById(view.alliance_id);
    return mine ? mine.my_role : 'member';
}

function renderAllianceView(root, view) {
    root.innerHTML = '';
    var back = allianceEl('button', '', '‹ back');
    back.type = 'button';
    back.onclick = function () { renderAlliancePortalHome(root); };
    root.appendChild(back);

    // Header composition modelled on the in-game Alliance Profile:
    // the alliance's own uploaded image as a tall banner down the left
    // (centre-cropped to the slot; the gauntlets icon on a card
    // background when none was uploaded), the name large beside it,
    // the leader's display name with an "Alliance Leader" label under
    // the name, a stat chip with shard + member count, and the summary
    // in a bordered panel directly below. KM colours/type throughout.
    var head = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    var headRow = allianceEl('div', 'allianceViewHeadRow');
    var banner = allianceEl('div', 'allianceBanner');
    if (view.image_url) {
        var bimg = document.createElement('img');
        bimg.className = 'allianceBannerImg';
        bimg.src = view.image_url;
        bimg.alt = '';
        banner.appendChild(bimg);
    } else {
        banner.classList.add('allianceBannerFallback');
        var fimg = document.createElement('img');
        fimg.className = 'allianceBannerFallbackIcon';
        fimg.src = BaseUrl('assets/Icons/alliancePortal.png?v=4');
        fimg.alt = '';
        banner.appendChild(fimg);
    }
    headRow.appendChild(banner);
    var headInfo = allianceEl('div', 'allianceViewHeadInfo');
    var nameEl = allianceEl('div', 'allianceViewName', view.name);
    headInfo.appendChild(nameEl);
    var leader = (view.members || []).find(function (m) { return m.role === 'leader'; });
    if (leader) {
        var leaderBlock = allianceEl('div', 'allianceLeaderBlock');
        leaderBlock.appendChild(allianceEl('div', 'allianceLeaderName', leader.display_name + (leader.is_self ? ' (You)' : '')));
        leaderBlock.appendChild(allianceEl('div', 'allianceLeaderLabel', 'Alliance Leader'));
        headInfo.appendChild(leaderBlock);
    }
    var chipRow = allianceEl('div', 'allianceChipRow');
    var chipText = (view.shard_code ? 'Shard ' + view.shard_code + ' · ' : '') + ((view.members || []).length) + ' members';
    chipRow.appendChild(allianceEl('span', 'allianceStatChip', chipText));
    chipRow.appendChild(allianceEl('span', 'allianceStatChip', 'Your role: ' + allianceMyRole(view)));
    headInfo.appendChild(chipRow);
    headRow.appendChild(headInfo);
    head.appendChild(headRow);
    if (view.summary) {
        var panel = allianceEl('div', 'allianceSummaryPanel', view.summary);
        head.appendChild(panel);
    }
    root.appendChild(head);

    var role = allianceMyRole(view);
    if (role === 'leader' || role === 'manager') {
        root.appendChild(renderAllianceManage(root, view, role));
        // Discord webhooks for the alliance (scripties/discordShare.js).
        if (typeof renderAllianceWebhooksSection === 'function') root.appendChild(renderAllianceWebhooksSection(root, view));
    }

    var membersBox = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    membersBox.appendChild(allianceEl('h4', '', 'Members'));
    (view.members || []).forEach(function (m) {
        membersBox.appendChild(renderAllianceMemberRow(root, view, m, role));
    });
    root.appendChild(membersBox);

    root.appendChild(renderAlliancePooledNobles(root, view));
    root.appendChild(renderAllianceArmies(root, view));

    var leaveBox = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove text-center');
    if (role === 'leader') {
        leaveBox.appendChild(allianceEl('div', '', 'As leader, you can only leave by transferring leadership to another member first (Manage, above).'));
    } else {
        var leave = allianceEl('button', 'deleteBtn', 'Leave Alliance');
        leave.type = 'button';
        leave.onclick = function () {
            if (!confirm('Leave ' + view.name + '?')) return;
            allianceApi('allianceLeave', { method: 'POST', body: { alliance_id: view.alliance_id } }).then(function (res) {
                if (!res.ok) { allianceMsg(root, allianceErrorText(res, 'Could not leave.')); return; }
                AlliancePortalState.mine = null;
                delete AlliancePoolCache[view.alliance_id];
                renderAlliancePortalHome(root);
            });
        };
        leaveBox.appendChild(leave);
    }
    root.appendChild(leaveBox);
}

function renderAllianceMemberRow(root, view, m, myRole) {
    var row = allianceEl('div', 'allianceMemberRow');
    var who = allianceEl('div', 'allianceMemberWho');
    who.appendChild(allianceEl('div', 'allianceMemberName', m.display_name + (m.is_self ? ' (You)' : '')));
    var meta = allianceEl('div', 'allianceMemberMeta');
    meta.appendChild(allianceEl('span', 'allianceRoleChip allianceRole-' + (m.role || 'member'), m.role || 'member'));
    if (m.joined_at) meta.appendChild(allianceEl('span', '', 'joined ' + new Date(m.joined_at).toLocaleDateString()));
    who.appendChild(meta);
    row.appendChild(who);
    var canManage = (myRole === 'leader' || myRole === 'manager') && !m.is_self && m.role !== 'leader' && m.member_handle;
    var leaderCan = myRole === 'leader' && !m.is_self && m.role !== 'leader' && m.member_handle;
    if (canManage || leaderCan) {
        var actions = allianceEl('div', 'allianceMemberActions');
        if (leaderCan) {
            var roleSel = document.createElement('select');
            roleSel.className = 'alliancePortalInput allianceRoleSelect';
            roleSel.setAttribute('aria-label', 'Role for ' + m.display_name);
            ['member', 'manager'].forEach(function (r) {
                var o = document.createElement('option');
                o.value = r; o.textContent = r;
                if (m.role === r) o.selected = true;
                roleSel.appendChild(o);
            });
            // Role changes apply immediately on selection — no button.
            // On failure the selector reverts and the error surfaces like
            // the other manage actions.
            roleSel.onchange = function () {
                allianceApi('allianceSetRole', { method: 'POST', body: { alliance_id: view.alliance_id, member_handle: m.member_handle, role: roleSel.value } }).then(function (res) {
                    if (!res.ok) {
                        roleSel.value = m.role;
                        allianceMsg(root, allianceErrorText(res, 'Could not change role.'));
                        return;
                    }
                    openAllianceView(view.alliance_id);
                });
            };
            actions.appendChild(roleSel);
            var transfer = allianceEl('button', 'allianceSmallBtn', 'Make leader');
            transfer.type = 'button';
            transfer.title = 'Transfer leadership to ' + m.display_name;
            transfer.onclick = function () {
                allianceConfirm({
                    title: 'Transfer leadership?',
                    message: m.display_name + ' becomes the leader of ' + view.name + '.',
                    confirmLabel: 'Transfer leadership',
                    danger: false
                }).then(function (yes) {
                    if (!yes) return;
                    allianceApi('allianceTransferLeadership', { method: 'POST', body: { alliance_id: view.alliance_id, member_handle: m.member_handle } }).then(function (res) {
                        if (!res.ok) { allianceMsg(root, allianceErrorText(res, 'Could not transfer leadership.')); return; }
                        AlliancePortalState.mine = null;
                        ensureAllianceMine(true).then(function () { openAllianceView(view.alliance_id); });
                    });
                });
            };
            actions.appendChild(transfer);
        }
        // Removal per matrix: leader removes anyone but the leader; a
        // manager removes members only.
        if (myRole === 'leader' || m.role === 'member') {
            var remove = allianceIconBtn('trash3', 'Remove ' + m.display_name, 'allianceIconBtnDanger');
            remove.onclick = function () {
                allianceConfirm({
                    title: 'Remove member?',
                    message: 'Remove ' + m.display_name + ' from ' + view.name + '?',
                    confirmLabel: 'Remove'
                }).then(function (yes) {
                    if (!yes) return;
                    allianceApi('allianceRemoveMember', { method: 'POST', body: { alliance_id: view.alliance_id, member_handle: m.member_handle } }).then(function (res) {
                        if (!res.ok) { allianceMsg(root, allianceErrorText(res, 'Could not remove member.')); return; }
                        delete AlliancePoolCache[view.alliance_id];
                        openAllianceView(view.alliance_id);
                    });
                });
            };
            actions.appendChild(remove);
        }
        row.appendChild(actions);
    }
    return row;
}

function renderAllianceManage(root, view, role) {
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.appendChild(allianceEl('h4', '', 'Manage'));
    if (view.join_code) {
        var codeRow = allianceEl('div', 'text-center');
        codeRow.appendChild(allianceEl('span', '', 'Join code: '));
        var codeEl = allianceEl('span', 'allianceJoinCode', view.join_code);
        codeEl.id = 'allianceCurrentJoinCode';
        codeRow.appendChild(codeEl);
        var copyBtn = allianceEl('button', 'allianceCopyCodeBtn ms-1', 'Copy');
        copyBtn.type = 'button';
        copyBtn.onclick = function () {
            var code = view.join_code || codeEl.textContent || '';
            var done = function () {
                copyBtn.textContent = 'Copied!';
                setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).then(done, function () { allianceCopyTextFallback(code, done); });
            } else {
                allianceCopyTextFallback(code, done);
            }
        };
        codeRow.appendChild(copyBtn);
        var rotate = allianceEl('button', 'ms-2', 'Rotate');
        rotate.type = 'button';
        rotate.onclick = function () {
            if (!confirm('Rotate the join code? The old code stops working immediately.')) return;
            allianceApi('allianceRotateCode', { method: 'POST', body: { alliance_id: view.alliance_id } }).then(function (res) {
                if (!res.ok || !res.json) { allianceMsg(root, allianceErrorText(res, 'Could not rotate the code.')); return; }
                view.join_code = res.json.join_code;
                codeEl.textContent = res.json.join_code || '';
                allianceMsg(root, 'New join code: ' + (res.json.join_code || ''));
            });
        };
        codeRow.appendChild(rotate);
        box.appendChild(codeRow);
    }
    var name = document.createElement('input');
    name.type = 'text'; name.className = 'alliancePortalInput col-10 mt-2'; name.maxLength = 80; name.value = view.name || '';
    var shard = document.createElement('input');
    shard.type = 'text'; shard.className = 'alliancePortalInput col-10 mt-1'; shard.maxLength = 64; shard.value = view.shard_code || '';
    shard.placeholder = 'Shard'; shard.id = 'allianceManageShard';
    allianceWireShardInput(shard);
    var summary = document.createElement('textarea');
    summary.className = 'alliancePortalInput col-10 mt-1'; summary.maxLength = 1000; summary.rows = 3; summary.value = view.summary || '';
    var file = document.createElement('input');
    file.type = 'file'; file.accept = 'image/*'; file.className = 'col-10 mt-1';
    file.setAttribute('data-max-size', '10240');
    var save = allianceEl('button', 'col-10 mt-2', 'Save Changes');
    save.type = 'button';
    save.onclick = function () {
        save.disabled = true;
        allianceResolveImage(file, view.image_url).then(function (imageUrl) {
            var body = { alliance_id: view.alliance_id, name: name.value.trim(), summary: summary.value || '', shard_code: shard.value.trim().toLowerCase() };
            if (imageUrl) body.image_url = imageUrl;
            return allianceApi('allianceUpdate', { method: 'POST', body: body });
        }).then(function (res) {
            save.disabled = false;
            if (!res.ok) { allianceMsg(root, allianceErrorText(res, 'Could not save changes.')); return; }
            AlliancePortalState.mine = null;
            ensureAllianceMine(true).then(function () { openAllianceView(view.alliance_id); });
        });
    };
    // Same centred form structure as the create form (a col-10 field is
    // only centred inside a justify-content-center row; appended bare to
    // the section it sits flush left).
    var form = allianceEl('div', 'row g-0 justify-content-center');
    [name, shard, summary, file, save].forEach(function (el) { form.appendChild(el); });
    box.appendChild(form);
    return box;
}

function renderAlliancePooledNobles(root, view) {
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.appendChild(allianceEl('h4', '', 'Members'));
    var summary = AlliancePortalState.viewNobles;
    if (!summary || !Array.isArray(summary.members)) {
        box.appendChild(allianceEl('div', 'text-center', 'Could not load alliance nobles.'));
        return box;
    }
    summary.members.forEach(function (m) {
        // Each member is a pronounced tile that STARTS COLLAPSED; tapping
        // its header expands it and the member's nobles load/show inline
        // (no "View nobles" step — the header toggle is the only interaction).
        var group = allianceEl('div', 'allianceOwnerGroup allianceMemberTile');
        var count = (m.nobles || []).length;
        var headerText = (m.owner_display_name || 'Player') + (m.owner_is_self ? ' (You)' : '') + ' — ' + count + (count === 1 ? ' noble' : ' nobles');
        if (m.synced_at) headerText += ' · synced ' + allianceRelTime(m.synced_at);
        var header = allianceEl('div', 'allianceMemberTileHeader');
        header.appendChild(allianceEl('span', '', headerText));
        var chevron = allianceEl('span', 'allianceMemberTileChevron', '▸');
        header.appendChild(chevron);
        group.appendChild(header);
        var holder = allianceEl('div');
        holder.id = 'allianceOwnerNobles-' + m.member_handle;
        holder.style.display = 'none';
        group.appendChild(holder);
        if (count === 0) {
            if (m.owner_is_self) {
                holder.appendChild(allianceEl('div', '', 'Your nobles appear here once cloud sync is on — Tools → Account'));
            } else {
                holder.appendChild(allianceEl('div', '', 'No nobles synced yet'));
            }
        }
        var noblesLoaded = count === 0;
        header.onclick = function () {
            var collapsed = holder.style.display === 'none';
            holder.style.display = collapsed ? '' : 'none';
            chevron.textContent = collapsed ? '▾' : '▸';
            if (collapsed && !noblesLoaded) {
                noblesLoaded = true;
                holder.appendChild(allianceEl('div', '', 'Loading…'));
                allianceFetchMemberNobles(view.alliance_id, m.member_handle).then(function (docs) {
                    holder.innerHTML = '';
                    docs.forEach(function (doc) {
                        var noble = buildAlliancePoolNoble(doc, m.owner_display_name, m.owner_is_self, view.alliance_id, view.name);
                        if (!noble) return;
                        noble.DrawNoble(holder, true);
                    });
                    if (!docs.length) holder.appendChild(allianceEl('div', '', 'No nobles synced yet'));
                });
            }
        };
        box.appendChild(group);
    });
    return box;
}

// Armies section: one collapsed tile per member, same pattern as the
// nobles tiles above; expanding loads that member's templates read-only.
function renderAllianceArmies(root, view) {
    var summary = AlliancePortalState.viewArmies;
    // No answer (older server without allianceArmies, or a failed read):
    // leave the section out rather than show an error block.
    if (!summary || !Array.isArray(summary.members)) return document.createComment('alliance armies unavailable');
    var box = allianceEl('div', 'alliancePortalSection gradientFromAbove hrAbove');
    box.appendChild(allianceEl('h4', '', 'Armies'));
    summary.members.forEach(function (m) {
        var group = allianceEl('div', 'allianceOwnerGroup allianceMemberTile');
        var templates = m.templates || [];
        var armyCount = templates.reduce(function (n, t) { return n + (t.army_count || 0); }, 0);
        var headerText = (m.owner_display_name || 'Player') + (m.owner_is_self ? ' (You)' : '') + ' — ' + armyCount + (armyCount === 1 ? ' army' : ' armies');
        if (templates.length > 1) headerText += ' in ' + templates.length + ' templates';
        if (m.synced_at) headerText += ' · synced ' + allianceRelTime(m.synced_at);
        var header = allianceEl('div', 'allianceMemberTileHeader');
        header.appendChild(allianceEl('span', '', headerText));
        var chevron = allianceEl('span', 'allianceMemberTileChevron', '▸');
        header.appendChild(chevron);
        group.appendChild(header);
        var holder = allianceEl('div');
        holder.style.display = 'none';
        group.appendChild(holder);
        var empty = !templates.length;
        if (empty) {
            holder.appendChild(allianceEl('div', '', m.owner_is_self
                ? 'Your armies appear here once cloud sync is on — Tools → Account'
                : 'No armies synced yet'));
        }
        var loaded = empty;
        header.onclick = function () {
            var collapsed = holder.style.display === 'none';
            holder.style.display = collapsed ? '' : 'none';
            chevron.textContent = collapsed ? '▾' : '▸';
            if (collapsed && !loaded) {
                loaded = true;
                holder.appendChild(allianceEl('div', '', 'Loading…'));
                allianceFetchMemberArmies(view.alliance_id, m.member_handle).then(function (list) {
                    holder.innerHTML = '';
                    if (list === null) {
                        loaded = false;
                        holder.appendChild(allianceEl('div', '', 'Could not load these armies. Close and reopen to retry.'));
                        return;
                    }
                    list.forEach(function (t) {
                        if (typeof buildSharedArmyTemplate === 'function') holder.appendChild(buildSharedArmyTemplate(t, m.owner_display_name, m.owner_is_self));
                    });
                    if (!list.length) holder.appendChild(allianceEl('div', '', 'No armies synced yet'));
                });
            }
        };
        box.appendChild(group);
    });
    return box;
}

// ---------------- Rank integration (§8.2) ----------------
// The pool selection is a saved setting: it survives restarts, so a player
// who picked "Mine + Alliance" finds the pool (Rank section AND the main
// list's pooled nobles) working on a cold start — no portal visit needed.
var RankPoolSettingKey = 'kmRankPool';
function saveRankPoolSetting() {
    try {
        localStorage.setItem(RankPoolSettingKey, JSON.stringify({
            on: !!nobleView.poolAlliance,
            id: nobleView.poolAllianceId != null ? String(nobleView.poolAllianceId) : null,
            restrictCat: nobleView.restrictCat || null
        }));
    } catch (e) { /* storage unavailable */ }
}
function clearRankPoolSetting() {
    try { localStorage.removeItem(RankPoolSettingKey); } catch (e) { /* ignore */ }
}
// Restore at script load (noblesController.js loads before this file, so
// nobleView exists; the first drawNobles happens later, in engage).
(function restoreRankPoolSetting() {
    try {
        var raw = localStorage.getItem(RankPoolSettingKey);
        if (!raw) return;
        var saved = JSON.parse(raw);
        if (!saved) return;
        if (saved.on && saved.id) {
            nobleView.poolAlliance = true;
            nobleView.poolAllianceId = saved.id;
        }
        // The class restriction restores independently of the alliance
        // pool selection — it applies to the whole ranking pool.
        // Current shape: one restrictCat (or null). The pre-v1.315 shape
        // saved a restrict flag + a cats array; translate it only when
        // it names exactly one category, otherwise fall back to All.
        if (typeof RANK_RESTRICT_CATEGORIES !== 'undefined') {
            if (RANK_RESTRICT_CATEGORIES.indexOf(saved.restrictCat) >= 0) {
                nobleView.restrictCat = saved.restrictCat;
            } else if (saved.restrict) {
                var oldCats = (saved.cats || []).filter(function (c) {
                    return RANK_RESTRICT_CATEGORIES.indexOf(c) >= 0;
                });
                nobleView.restrictCat = oldCats.length === 1 ? oldCats[0] : null;
            }
        }
    } catch (e) { /* ignore */ }
})();

// Cold-start pool load for the main noble list: the pool is switched on
// (restored setting) but this session has not built it yet — initialize
// the controller, build the pool, and re-draw when it lands. Guarded
// in-flight per alliance so repeated list renders never stack fetches.
var alliancePoolAutoLoads = {};
function ensurePoolForNobleList() {
    if (!nobleView.poolAlliance || !nobleView.poolAllianceId) return;
    if (!allianceSignedIn()) return;
    var id = nobleView.poolAllianceId;
    if (AlliancePoolCache[id] || alliancePoolAutoLoads[id]) return;
    // The tried-flag stays set on failure too: no retry on every list
    // render (the Rank refresh button can still force a reload).
    alliancePoolAutoLoads[id] = true;
    ensureAlliancePortalReady().then(function (ready) {
        if (!ready) return null;
        return ensureAlliancePool(id).then(function (pool) {
            AlliancePoolNobles = pool.byKey;
            if (typeof drawNobles === 'function') drawNobles();
        });
    }).catch(function () { /* stay silent; flag remains set */ });
}

// Called from renderNobleRankPop(). Hidden entirely while the flag is off,
// signed out, or the user belongs to no alliance — no dead UI.
function renderRankPoolControls() {
    var block = document.getElementById('nobleRankPoolBlock');
    if (!block) return;
    if (AlliancePortalState.enabled === null) {
        // The portal sheet has never been opened this session, so the flag
        // was never probed and the section would stay hidden even for a
        // signed-in member. Fire up the controller now and re-render when
        // ready; until then keep the section hidden (no dead UI flash).
        // One wait per session: if the probe somehow cannot settle, stay
        // hidden instead of re-rendering in a loop.
        block.style.display = 'none';
        if (AlliancePortalState.rankPoolInitWait || AlliancePortalState.rankPoolInitDone) return;
        AlliancePortalState.rankPoolInitWait = true;
        ensureAlliancePortalReady().then(function () {
            AlliancePortalState.rankPoolInitWait = false;
            AlliancePortalState.rankPoolInitDone = true;
            renderRankPoolControls();
        });
        return;
    }
    if (!alliancePortalEnabled() || !allianceSignedIn()) { block.style.display = 'none'; return; }
    ensureAllianceMine().then(function (mine) {
        if (!mine || !mine.length) { block.style.display = 'none'; return; }
        block.style.display = '';
        var poolSwitch = document.getElementById('nobleRankPoolSwitch');
        if (poolSwitch) poolSwitch.checked = !!nobleView.poolAlliance;
        var sel = document.getElementById('nobleRankPoolSelect');
        sel.innerHTML = '';
        mine.forEach(function (a) {
            var o = document.createElement('option');
            o.value = a.alliance_id;
            o.textContent = a.name;
            if (String(nobleView.poolAllianceId) === String(a.alliance_id)) o.selected = true;
            sel.appendChild(o);
        });
        sel.style.display = nobleView.poolAlliance ? '' : 'none';
        var refreshBtn = document.getElementById('nobleRankPoolRefresh');
        refreshBtn.style.display = nobleView.poolAlliance ? '' : 'none';
        updateRankPoolNotice();
    });
}

// The "Include alliance nobles" switch drives exactly the pool state the
// old Mine / Mine + Alliance chips did (off = Mine only, on = Mine +
// Alliance), saved setting included.
function setRankPoolInclude(on) {
    if (on) {
        nobleView.poolAlliance = true;
        if (!nobleView.poolAllianceId) {
            ensureAllianceMine().then(function (mine) {
                if (!nobleView.poolAllianceId && mine && mine.length) nobleView.poolAllianceId = mine[0].alliance_id;
                loadRankPoolSelection();
            });
            return;
        }
        loadRankPoolSelection();
    } else {
        nobleView.poolAlliance = false;
        AlliancePoolNobles = {};
        saveRankPoolSetting();
        drawNobles(); renderNobleRankPop();
    }
}

function updateRankPoolNotice() {
    var notice = document.getElementById('nobleRankPoolNotice');
    if (!notice) return;
    var text = '';
    if (nobleView.poolAlliance && nobleView.poolAllianceId && AlliancePoolCache[nobleView.poolAllianceId]) {
        var pool = AlliancePoolCache[nobleView.poolAllianceId];
        text = 'Pool: ' + pool.list.length + ' alliance nobles from ' + (pool.name || 'this alliance') + '.';
        if (nobleView.compareAll && pool.list.length > ALLIANCE_COMPARE_POOL_CAP) {
            text += ' Compare All uses the first ' + ALLIANCE_COMPARE_POOL_CAP + ' pool nobles for pairing (singles ranking is uncapped).';
        }
    }
    notice.textContent = text;
    notice.style.display = text ? '' : 'none';
}

function loadRankPoolSelection(force) {
    var sel = document.getElementById('nobleRankPoolSelect');
    if (sel && sel.value) nobleView.poolAllianceId = sel.value;
    saveRankPoolSetting();
    if (!nobleView.poolAllianceId) { renderNobleRankPop(); return; }
    ensureAlliancePool(nobleView.poolAllianceId, force).then(function (pool) {
        AlliancePoolNobles = pool.byKey;
        updateRankPoolNotice();
        drawNobles();
        renderNobleRankPop();
        // If the breeder picker is open it shares this pool — refresh it
        // and its notice so the two surfaces never disagree.
        updateBreederPoolNotice();
        var bp = document.getElementById('breederPicker');
        if (bp && bp.style.display !== 'none' && typeof renderBreederPickerList === 'function') renderBreederPickerList();
    });
}

// ---------------- Nursery integration (§8.3) ----------------
// The breeder picker uses the SAME pool control as the Rank popup: an
// "Include alliance nobles" switch with the alliance combo below it,
// driven by the shared pool state (nobleView.poolAlliance /
// poolAllianceId, the saved kmRankPool setting and AlliancePoolCache),
// so the picker and the Rank popup never disagree about the selection.
function renderBreederPickerPoolControls() {
    var block = document.getElementById('breederPickerPoolBlock');
    if (!block) return;
    // A picker opened without the pool (the Trading Post's merchant swap).
    var noPool = function () { return typeof breederPickTarget !== 'undefined' && breederPickTarget && breederPickTarget.noPool; };
    if (noPool()) { block.style.display = 'none'; return; }
    if (AlliancePortalState.enabled === null) {
        block.style.display = 'none';
        if (AlliancePortalState.breederPoolInitWait || AlliancePortalState.breederPoolInitDone) return;
        AlliancePortalState.breederPoolInitWait = true;
        ensureAlliancePortalReady().then(function () {
            AlliancePortalState.breederPoolInitWait = false;
            AlliancePortalState.breederPoolInitDone = true;
            renderBreederPickerPoolControls();
        });
        return;
    }
    if (!alliancePortalEnabled() || !allianceSignedIn()) { block.style.display = 'none'; return; }
    ensureAllianceMine().then(function (mine) {
        if (!mine || !mine.length || noPool()) { block.style.display = 'none'; return; }
        block.style.display = '';
        var poolSwitch = document.getElementById('breederPoolSwitch');
        if (poolSwitch) poolSwitch.checked = !!nobleView.poolAlliance;
        var sel = document.getElementById('breederPoolSelect');
        sel.innerHTML = '';
        mine.forEach(function (a) {
            var o = document.createElement('option');
            o.value = a.alliance_id;
            o.textContent = a.name;
            if (String(nobleView.poolAllianceId) === String(a.alliance_id)) o.selected = true;
            sel.appendChild(o);
        });
        sel.style.display = nobleView.poolAlliance ? '' : 'none';
        var refreshBtn = document.getElementById('breederPoolRefresh');
        refreshBtn.style.display = nobleView.poolAlliance ? '' : 'none';
        updateBreederPoolNotice();
    });
}

// The picker switch drives the exact shared pool state the Rank popup's
// switch does (setRankPoolInclude handles the state, the saved setting,
// the main list and the Rank popup); the picker then re-renders itself.
function setBreederPoolInclude(on) {
    setRankPoolInclude(on);
    renderBreederPickerPoolControls();
    if (typeof renderBreederPickerList === 'function') renderBreederPickerList();
}

function updateBreederPoolNotice() {
    var notice = document.getElementById('breederPoolNotice');
    if (!notice) return;
    var text = '';
    if (nobleView.poolAlliance && nobleView.poolAllianceId && AlliancePoolCache[nobleView.poolAllianceId]) {
        var pool = AlliancePoolCache[nobleView.poolAllianceId];
        text = 'Pool: ' + pool.list.length + ' alliance nobles from ' + (pool.name || 'this alliance') + '.';
    }
    notice.textContent = text;
    notice.style.display = text ? '' : 'none';
}

function loadBreederPoolSelection(force) {
    var sel = document.getElementById('breederPoolSelect');
    if (sel && sel.value) nobleView.poolAllianceId = sel.value;
    saveRankPoolSetting();
    if (!nobleView.poolAllianceId) { if (typeof renderBreederPickerList === 'function') renderBreederPickerList(); return; }
    ensureAlliancePool(nobleView.poolAllianceId, force).then(function (pool) {
        AlliancePoolNobles = pool.byKey;
        updateBreederPoolNotice();
        updateRankPoolNotice();
        drawNobles();
        if (typeof renderBreederPickerList === 'function') renderBreederPickerList();
    });
}

// Re-fetch a borrowed breeder from the pool on load; a noble that is gone
// (owner left, noble deleted, user left) leaves the slot empty with a note.
function restoreBorrowedBreeder(slot, descriptor) {
    if (!descriptor || !descriptor.alliance_id || !descriptor.uuid) return;
    allianceProbe().then(function (enabled) {
        if (!enabled) {
            if (typeof BorrowedBreederNotes !== 'undefined') BorrowedBreederNotes[slot] = 'That borrowed breeder is no longer available (Alliance Portal is off).';
            if (typeof initializeNurseryScreen === 'function') initializeNurseryScreen();
            return;
        }
        ensureAllianceMine().then(function () {
            return ensureAlliancePool(descriptor.alliance_id, true);
        }).then(function (pool) {
            var found = null;
            pool.list.forEach(function (n) { if (n.UUID === descriptor.uuid) found = n; });
            if (found) {
                found.AllianceBorrowed = {
                    source: 'alliance',
                    alliance_id: descriptor.alliance_id,
                    uuid: descriptor.uuid,
                    owner_display_name: descriptor.owner_display_name || found.AllianceOwner || ''
                };
                if (slot === 'XX') SelectedXX = found; else SelectedXY = found;
            } else if (typeof BorrowedBreederNotes !== 'undefined') {
                BorrowedBreederNotes[slot] = 'That borrowed breeder is no longer available.';
            }
            if (typeof initializeNurseryScreen === 'function') initializeNurseryScreen();
        });
    });
}

// The Tools sheet Name field is the same value as the portal display
// name (see allianceSyncSharedDisplayName): committing an edit there
// pushes it to the server profile too, so either surface can be used.
(function () {
    var input = document.getElementById('playerNameInput');
    if (!input || input.__allianceNameSyncWired) return;
    input.__allianceNameSyncWired = true;
    input.addEventListener('change', function () {
        var name = input.value.trim();
        if (!name) return;
        allianceProbe().then(function (enabled) {
            if (!enabled || !allianceSignedIn()) return;
            if (AlliancePortalState.displayName === name) return;
            allianceApi('kmProfileUpdate', { method: 'POST', body: { display_name: name } }).then(function (res) {
                if (res.ok) AlliancePortalState.displayName = name;
            });
        });
    });
})();

// Fill a blank Tools "Name:" field from the server profile. The field is
// restored from localStorage at startup and from cloud sync, but a device
// that never had the name locally (or pulled a blank one) stayed empty until
// the Alliance screen happened to load the profile. Run this at startup, on
// sign-in, and after a sync pull so the name shows without that detour.
function allianceFillBlankName() {
    var input = document.getElementById('playerNameInput');
    if (!input || input.value.trim() || !allianceSignedIn()) return;
    if (AlliancePortalState.displayName) {
        allianceSyncSharedDisplayName(AlliancePortalState.displayName);
        return;
    }
    // ensureAllianceMine copies the profile's display_name into the field.
    ensureAlliancePortalReady();
}
if (typeof $ === 'function') $(function () { allianceFillBlankName(); });
else allianceFillBlankName();

// Sign-out drops every cached pool/mine (other people's nobles are never
// kept on the device beyond the session).
if (window.kmAuth && window.kmAuth.onChange) {
    window.kmAuth.onChange(function () {
        if (!allianceSignedIn()) {
            AlliancePortalState.mine = null;
            AlliancePortalState.displayName = null;
            for (var k in AlliancePoolCache) delete AlliancePoolCache[k];
            AlliancePoolNobles = {};
            if (typeof nobleView !== 'undefined') { nobleView.poolAlliance = false; nobleView.poolAllianceId = null; }
            clearRankPoolSetting();
        }
        else allianceFillBlankName();
        var root = document.getElementById('alliancePortalRoot');
        if (root && AlliancePortalState.enabled) renderAlliancePortalHome(root);
    });
}

window.AlliancePortal = {
    probe: allianceProbe,
    ensureReady: ensureAlliancePortalReady,
    isEnabled: alliancePortalEnabled,
    ensureMine: ensureAllianceMine,
    ensurePool: ensureAlliancePool,
    fillBlankName: allianceFillBlankName,
    restoreBorrowed: restoreBorrowedBreeder,
    state: AlliancePortalState
};
