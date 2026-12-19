// Share to Discord — one pop-up for every share (Nobles, Base Designer,
// Armies). It lists the member's ALLIANCE channels first (webhooks a
// leader or manager added on the Alliance page, for this kind of share),
// then their own saved webhooks (Tools > Discord Webhook).
//
// Shares post from this browser (Parrot6, 2026-12-19). An alliance
// webhook's URL is never shown to a plain member: the app asks the
// server for it at the moment of sharing and keeps it in memory only —
// never in SavedDiscordWebHooks or cloud sync. Leaders and managers see
// and edit URLs in the alliance's Discord webhooks section.
//
// Server: /KM/allianceWebhooks, allianceWebhookUrl, allianceWebhookSave,
// allianceWebhookDelete (Parrot6Site docs/km/API.md A13). Until the
// server has them (503/404), alliance channels simply do not show.

var KmDiscordShare = {
    cache: {},              // alliance_id -> { at, rows, canManage } | { at, missing: true }
    CACHE_MS: 5 * 60 * 1000,
    KIND_LABELS: { nobles: 'Nobles', armies: 'Armies', bases: 'Bases' },
    MAX_PIXELS: 2500000,    // keeps the PNG under the 5 MB upload cap
    // Army shares are drawn as on a wide screen (two armies a row), not
    // squeezed into the phone's single column (Parrot6, 2026-12-19).
    CAPTURE_WIDTH: 1300
};

function kmShareEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
}

// ---------------- Server reads ----------------

function kmAllianceWebhooksFetch(allianceId, force) {
    var hit = KmDiscordShare.cache[allianceId];
    if (!force && hit && Date.now() - hit.at < KmDiscordShare.CACHE_MS) return Promise.resolve(hit);
    if (typeof allianceApi !== 'function') return Promise.resolve({ at: Date.now(), missing: true, rows: [] });
    return allianceApi('allianceWebhooks', { query: { alliance_id: allianceId } }).then(function (res) {
        var entry;
        if (res.ok && res.json && Array.isArray(res.json.webhooks)) {
            entry = { at: Date.now(), rows: res.json.webhooks, canManage: !!res.json.can_manage };
        } else {
            // 503 unavailable (table not created yet), 404 (older server),
            // 403 (left the alliance): no alliance channels.
            entry = { at: Date.now(), missing: true, rows: [], status: res.status, res: res };
        }
        KmDiscordShare.cache[allianceId] = entry;
        return entry;
    });
}

function kmAllianceWebhooksForget(allianceId) {
    delete KmDiscordShare.cache[allianceId];
}

// [{ alliance, webhook }] for every alliance channel that takes `kind`.
function kmShareAllianceTargets(kind) {
    if (typeof ensureAlliancePortalReady !== 'function' || typeof allianceSignedIn !== 'function' || !allianceSignedIn()) {
        return Promise.resolve([]);
    }
    return ensureAlliancePortalReady().then(function (enabled) {
        if (!enabled) return [];
        var mine = (AlliancePortalState && AlliancePortalState.mine) || [];
        return Promise.all(mine.map(function (a) {
            return kmAllianceWebhooksFetch(a.alliance_id).then(function (entry) {
                return (entry.rows || []).filter(function (w) {
                    return (w.kinds || []).indexOf(kind) >= 0;
                }).map(function (w) { return { alliance: a, webhook: w }; });
            });
        })).then(function (lists) {
            return [].concat.apply([], lists);
        });
    }).catch(function () { return []; });
}

function kmAllianceWebhookUrl(allianceId, webhookId, kind) {
    return allianceApi('allianceWebhookUrl', { query: { alliance_id: allianceId, webhook_id: webhookId, kind: kind } }).then(function (res) {
        if (res.ok && res.json && res.json.url) return res.json.url;
        var err = res && res.json && res.json.error;
        throw new Error(typeof err === 'string' && err ? err : 'Could not reach your alliance channel.');
    });
}

// ---------------- Posting ----------------

function kmShareFooterText(sharedBy) {
    var hash = (window.location.href.split('#')[1] || '');
    return (sharedBy ? 'Shared by ' + sharedBy + ' · ' : '') + 'Share yours @ Parrot6.com/km/#' + hash;
}

// Post one image embed. Resolves true on Discord's 2xx.
function kmPostImageEmbed(imageUrl, webhookUrl, message, title, sharedBy) {
    var embed = {
        image: { url: imageUrl },
        footer: { text: kmShareFooterText(sharedBy).slice(0, 2000), icon_url: 'https://www.parrot6.com/Images/Icons/parrot.png' }
    };
    if (title) embed.title = String(title).slice(0, 250);
    if (message) embed.description = String(message).slice(0, 4000);
    return fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ embeds: [embed] })
    }).then(function (r) { return { ok: r.ok, status: r.status }; })
      .catch(function () { return { ok: false, status: 0 }; });
}

// A copy no bigger than MAX_PIXELS, so a tall army template still fits
// the upload size cap.
function kmShareFitCanvas(canvas) {
    var px = canvas.width * canvas.height;
    if (px <= KmDiscordShare.MAX_PIXELS) return canvas;
    var k = Math.sqrt(KmDiscordShare.MAX_PIXELS / px);
    var out = document.createElement('canvas');
    out.width = Math.max(1, Math.floor(canvas.width * k));
    out.height = Math.max(1, Math.floor(canvas.height * k));
    out.getContext('2d').drawImage(canvas, 0, 0, out.width, out.height);
    return out;
}

// target: a webhook URL string (personal), or
// { allianceId, webhookId, kind, label } (alliance channel).
// Resolves once Discord accepted the post; rejects with an Error whose
// message says what went wrong (shown in the share status bar).
function kmCanvasToDiscord(canvas, target, message, title) {
    var isAlliance = target && typeof target === 'object';
    var urlPromise = isAlliance
        ? kmAllianceWebhookUrl(target.allianceId, target.webhookId, target.kind)
        : Promise.resolve(target);
    var sharedBy = isAlliance && AlliancePortalState ? (AlliancePortalState.displayName || null) : null;
    return urlPromise.then(function (webhookUrl) {
        if (!webhookUrl) throw new Error('No webhook URL.');
        return new Promise(function (resolve, reject) {
            Promise.resolve(upload(kmShareFitCanvas(canvas), webhookUrl, message, title, {
                onImage: resolve,
                onError: function () { reject(new Error('The picture upload failed. Please try again.')); }
            })).then(function (ret) {
                if (ret === false) reject(new Error('The picture is too big to share.'));
            }, reject);
        }).then(function (imageUrl) {
            return kmPostImageEmbed(imageUrl, webhookUrl, message, title, sharedBy);
        }).then(function (res) {
            if (res.ok) return true;
            if (isAlliance && (res.status === 401 || res.status === 404)) {
                kmAllianceWebhooksForget(target.allianceId);
                throw new Error('That alliance webhook no longer exists in Discord. Ask your alliance leader to update it.');
            }
            if (res.status === 401 || res.status === 404) throw new Error('Discord says that webhook does not exist. Check the URL under Tools > Discord Webhook.');
            if (res.status === 429) throw new Error('Discord is rate limiting this channel. Wait a moment and try again.');
            throw new Error('Discord did not accept the post' + (res.status ? ' (' + res.status + ')' : '') + '.');
        });
    });
}

// A small status bar at the bottom of the screen: Sending… then
// Shared ✓ or Failed, with where it went.
function kmShareStatus(text, state) {
    var bar = document.getElementById('kmShareStatus');
    if (!bar) {
        bar = kmShareEl('div', '');
        bar.id = 'kmShareStatus';
        bar.setAttribute('role', 'status');
        bar.setAttribute('aria-live', 'polite');
        document.body.appendChild(bar);
    }
    bar.className = 'kmShareStatus kmShareStatus-' + state;
    bar.textContent = text;
    bar.style.display = 'block';
    clearTimeout(KmDiscordShare.statusTimer);
    if (state !== 'sending') {
        KmDiscordShare.statusTimer = setTimeout(function () { bar.style.display = 'none'; }, state === 'ok' ? 4000 : 8000);
    }
}

// ---------------- The pop-up ----------------

// opts: {
//   kind: 'nobles' | 'armies' | 'bases',
//   title: default title,
//   showMessage: show the Message box (otherwise opts.message is sent),
//   message: fixed message when the box is hidden,
//   capture: function () -> Promise<canvas> (or a canvas),
//   send: optional function (target, message, title) replacing capture
// }
function showKmShareDiscord(opts) {
    $('#shareDiscordPopup').show();
    var holder = document.getElementById('shareDiscordPopupHolder');
    var messageInput = document.getElementById('optionalShareDiscordMessage');
    var titleInput = document.getElementById('optionalShareDiscordTitle');
    titleInput.value = opts.title || '';
    messageInput.value = '';
    if (opts.showMessage) { $(messageInput).show(); $(messageInput).prev().show(); }
    else { $(messageInput).hide(); $(messageInput).prev().hide(); }
    holder.innerHTML = '';

    function go(target, destName) {
        var message = opts.showMessage ? messageInput.value : (opts.message || '');
        var title = titleInput.value;
        hideShareDiscordPopup();
        kmShareStatus('Sending to ' + destName + '…', 'sending');
        var work;
        try {
            work = typeof opts.send === 'function'
                ? Promise.resolve(opts.send(target, message, title))
                : Promise.resolve(opts.capture()).then(function (canvas) {
                    if (!canvas) throw new Error('Nothing to share.');
                    return kmCanvasToDiscord(canvas, target, message, title);
                });
        } catch (e) { work = Promise.reject(e); }
        work.then(function () {
            kmShareStatus('Shared to ' + destName + ' ✓', 'ok');
        }, function (e) {
            console.error('Share to Discord failed', e);
            kmShareStatus('Couldn\'t share to ' + destName + ': ' + (e && e.message ? e.message : 'something went wrong.'), 'fail');
        });
    }

    // Alliance channels (filled in when they load).
    var allianceBox = kmShareEl('div', 'kmShareAllianceBox');
    holder.appendChild(allianceBox);
    var signedIn = typeof allianceSignedIn === 'function' && allianceSignedIn();
    if (signedIn) {
        var loading = kmShareEl('div', 'kmShareAllianceLoading', 'Loading your alliance channels…');
        allianceBox.appendChild(loading);
        kmShareAllianceTargets(opts.kind).then(function (targets) {
            allianceBox.innerHTML = '';
            if (!targets.length) return;
            allianceBox.appendChild(kmShareEl('div', 'kmShareGroupLabel', 'Your alliances'));
            targets.forEach(function (t) {
                var b = kmShareEl('button', 'kmShareAllianceBtn');
                b.type = 'button';
                var icon = document.createElement('img');
                icon.className = 'kmShareAllianceIcon';
                icon.alt = '';
                icon.src = t.alliance.image_url || BaseUrl('assets/Icons/alliancePortal.png?v=4');
                b.appendChild(icon);
                var text = kmShareEl('span', 'kmShareAllianceText');
                text.appendChild(kmShareEl('span', 'kmShareAllianceName', t.alliance.name || 'Alliance'));
                text.appendChild(kmShareEl('span', 'kmShareAllianceChannel', t.webhook.label || t.webhook.discord_name || 'Discord'));
                b.appendChild(text);
                b.title = 'Share to ' + (t.alliance.name || 'your alliance') + ' — ' + (t.webhook.label || '');
                b.onclick = function () {
                    go({ allianceId: t.alliance.alliance_id, webhookId: t.webhook.webhook_id, kind: opts.kind, label: t.webhook.label },
                        (t.alliance.name || 'your alliance') + ' ' + (t.webhook.label || ''));
                };
                allianceBox.appendChild(b);
            });
        });
    }

    // Personal webhooks.
    var names = Object.keys(typeof SavedDiscordWebHooks !== 'undefined' ? SavedDiscordWebHooks : {});
    if (names.length) {
        var label = kmShareEl('div', 'kmShareGroupLabel', 'Your webhooks');
        holder.appendChild(label);
    }
    names.forEach(function (name) {
        var b = kmShareEl('button', 'loadConfigArmyOption', 'Share to ' + name);
        b.type = 'button';
        b.onclick = function () { go(SavedDiscordWebHooks[name], name); };
        holder.appendChild(b);
    });
}

// ---------------- Armies: share a whole template or one army ----------------

function kmShareBackground() {
    var bg = window.getComputedStyle(document.body).backgroundColor;
    return (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') ? '#1d2230' : bg;
}

function kmCaptureElement(el, opts) {
    return html2canvas(el, {
        useCORS: true,
        backgroundColor: kmShareBackground(),
        scale: Math.min(window.devicePixelRatio || 1, 2),
        windowWidth: opts && opts.windowWidth ? opts.windowWidth : undefined,
        onclone: function (doc) {
            if (!opts || !opts.armyGrid) return;
            // Pin the army card grid in the copy that is drawn: three
            // equal columns that never wrap, two armies a row. Some phone
            // browsers laid the copy out differently from the screen and
            // the third column wrapped under the first, which gave the
            // long, squished picture (Parrot6, 2026-12-19).
            var st = doc.createElement('style');
            st.textContent =
                '#armyTemplateHolder{display:flex!important;flex-wrap:wrap!important;width:' + KmDiscordShare.CAPTURE_WIDTH + 'px!important;max-width:none!important}' +
                '#armyTemplateHolder>div{flex:0 0 50%!important;width:50%!important;max-width:50%!important;min-width:0!important}' +
                '#armyTemplateHolder>div:only-child{flex-basis:640px!important;width:640px!important;max-width:640px!important}' +
                '.armyCard .armyCardRow{display:flex!important;flex-wrap:nowrap!important}' +
                '.armyCard .armyCardRow>.col-4{flex:0 0 33.3333%!important;width:33.3333%!important;max-width:33.3333%!important;min-width:0!important}' +
                '.armyCard img{max-width:100%}';
            doc.head.appendChild(st);
        },
        ignoreElements: function (node) {
            return !!(node.classList && (node.classList.contains('kmShareHideOnCapture') || node.classList.contains('deleteBtn')));
        }
    });
}

function kmArmyTemplateSummary(template, armies) {
    return armies.map(function (a) {
        var bits = [a.name || 'Army'];
        if (a.commander) bits.push(a.commander);
        if (a.power) bits.push('⚔ ' + a.power);
        return bits.join(' · ');
    }).join('\n');
}

function showShareArmyTemplateDiscord() {
    var template = typeof activeArmyTemplate === 'function' ? activeArmyTemplate() : null;
    if (!template || !(template.armies || []).length) { alert('Add an army to this template first.'); return; }
    showKmShareDiscord({
        kind: 'armies',
        title: template.name || ActiveArmyTemplate || 'Armies',
        showMessage: true,
        capture: function () {
            var holder = document.getElementById('armyTemplateHolder');
            return holder ? kmCaptureElement(holder, { windowWidth: KmDiscordShare.CAPTURE_WIDTH, armyGrid: true }) : null;
        }
    });
}

function showShareArmyDiscord(template, armyIdx) {
    var army = (template.armies || [])[armyIdx];
    if (!army) return;
    showKmShareDiscord({
        kind: 'armies',
        title: (army.name || 'Army') + (army.commander ? ' — ' + army.commander : ''),
        showMessage: true,
        capture: function () {
            var card = document.querySelector('#armyTemplateHolder [data-template-army="' + armyIdx + '"]');
            return card ? kmCaptureElement(card, { windowWidth: KmDiscordShare.CAPTURE_WIDTH, armyGrid: true }) : null;
        }
    });
}

// ---------------- Alliance page: Discord webhooks (leader / manager) ----------------

function kmMaskWebhookUrl(url) {
    var s = String(url || '');
    return s.length > 12 ? '••••••' + s.slice(-6) : '••••••';
}

// The section under Manage on the alliance view. Leaders and managers
// add, edit, test and delete; nobody else gets here (and the server
// checks again).
function renderAllianceWebhooksSection(root, view) {
    var box = kmShareEl('div', 'alliancePortalSection gradientFromAbove hrAbove allianceWebhooksSection');
    var head = kmShareEl('h4', '');
    var dImg = document.createElement('img');
    dImg.src = 'assets/Icons/discord.png';
    dImg.alt = '';
    dImg.className = 'allianceWebhooksHeadIcon';
    head.appendChild(dImg);
    head.appendChild(document.createTextNode(' Discord webhooks'));
    box.appendChild(head);
    box.appendChild(kmShareEl('div', 'allianceWebhooksNote',
        'Members can share Nobles, Armies and Bases to these channels from the Share to Discord pop-up. ' +
        'Only leaders and managers see the webhook URLs here. A member\'s app still receives the URL when it shares, ' +
        'so if someone you removed keeps posting, reset the webhook in Discord and paste the new URL with Edit.'));
    var list = kmShareEl('div', 'allianceWebhooksList', 'Loading…');
    box.appendChild(list);
    var formHolder = kmShareEl('div', 'allianceWebhooksFormHolder');
    box.appendChild(formHolder);

    function refresh(force) {
        kmAllianceWebhooksFetch(view.alliance_id, force).then(function (entry) {
            list.innerHTML = '';
            formHolder.innerHTML = '';
            if (entry.missing) {
                if (entry.status === 503 || entry.status === 404 || entry.status === 0) {
                    box.style.display = 'none'; // server not ready for webhooks yet
                } else {
                    list.appendChild(kmShareEl('div', 'allianceWebhooksEmpty', allianceErrorText(entry.res, 'Could not load webhooks.')));
                }
                return;
            }
            box.style.display = '';
            if (!entry.rows.length) list.appendChild(kmShareEl('div', 'allianceWebhooksEmpty', 'No webhooks yet.'));
            entry.rows.forEach(function (w) { list.appendChild(renderWebhookRow(w)); });
            if (entry.rows.length < 10) {
                var add = kmShareEl('button', 'allianceWebhookAddBtn', '+ Add webhook');
                add.type = 'button';
                add.onclick = function () { formHolder.innerHTML = ''; formHolder.appendChild(renderWebhookForm(null)); add.remove(); };
                formHolder.appendChild(add);
            }
        });
    }

    function kindChips(kinds) {
        var row = kmShareEl('div', 'allianceWebhookKinds');
        (kinds || []).forEach(function (k) { row.appendChild(kmShareEl('span', 'allianceWebhookKind', KmDiscordShare.KIND_LABELS[k] || k)); });
        return row;
    }

    function renderWebhookRow(w) {
        var row = kmShareEl('div', 'allianceWebhookRow');
        var top = kmShareEl('div', 'allianceWebhookTop');
        var av = document.createElement('img');
        av.className = 'allianceWebhookAvatar';
        av.alt = '';
        av.src = w.discord_avatar_url || 'assets/Icons/discord.png';
        top.appendChild(av);
        var info = kmShareEl('div', 'allianceWebhookInfo');
        info.appendChild(kmShareEl('div', 'allianceWebhookLabel', w.label));
        if (w.discord_name) info.appendChild(kmShareEl('div', 'allianceWebhookDiscordName', 'Posts as ' + w.discord_name));
        info.appendChild(kindChips(w.kinds));
        top.appendChild(info);
        row.appendChild(top);

        // URL: plain text for leaders/managers, behind a Show toggle so it
        // is not on screen by default (e.g. while streaming).
        var urlRow = kmShareEl('div', 'allianceWebhookUrlRow');
        var urlText = kmShareEl('code', 'allianceWebhookUrl', kmMaskWebhookUrl(w.url));
        var shown = false;
        var show = kmShareEl('button', '', 'Show');
        show.type = 'button';
        show.onclick = function () {
            shown = !shown;
            urlText.textContent = shown ? (w.url || '') : kmMaskWebhookUrl(w.url);
            show.textContent = shown ? 'Hide' : 'Show';
        };
        var copy = kmShareEl('button', '', 'Copy');
        copy.type = 'button';
        copy.onclick = function () {
            var done = function () { copy.textContent = 'Copied!'; setTimeout(function () { copy.textContent = 'Copy'; }, 1500); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(w.url || '').then(done, function () { allianceCopyTextFallback(w.url || '', done); });
            else allianceCopyTextFallback(w.url || '', done);
        };
        urlRow.appendChild(urlText);
        if (w.url) { urlRow.appendChild(show); urlRow.appendChild(copy); }
        row.appendChild(urlRow);

        var actions = kmShareEl('div', 'allianceWebhookActions');
        var test = kmShareEl('button', '', 'Test');
        test.type = 'button';
        test.onclick = function () {
            if (!w.url || test.disabled) return;
            test.disabled = true;
            test.textContent = 'Sending…';
            test.classList.remove('allianceWebhookTestOk', 'allianceWebhookTestFail');
            fetch(w.url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: 'Test from ' + (view.name || 'your alliance') + ' on Parrot6.com/km — Nobles, Armies and Bases shared to "' + w.label + '" will appear here.' })
            }).then(function (r) { return r.ok; }).catch(function () { return false; }).then(function (ok) {
                test.textContent = ok ? 'Sent ✓' : 'Failed ✗';
                test.classList.add(ok ? 'allianceWebhookTestOk' : 'allianceWebhookTestFail');
                testStatus.textContent = ok ? 'Test message sent to ' + w.label + '. Check the channel in Discord.' : 'Discord did not accept the test. Check the webhook still exists.';
                testStatus.className = 'allianceWebhookTestStatus ' + (ok ? 'allianceWebhookTestOk' : 'allianceWebhookTestFail');
                // Stays disabled a few seconds so it can't be fired repeatedly.
                setTimeout(function () {
                    test.disabled = false;
                    test.textContent = 'Test';
                    test.classList.remove('allianceWebhookTestOk', 'allianceWebhookTestFail');
                }, 4000);
            });
        };
        var edit = kmShareEl('button', '', 'Edit');
        edit.type = 'button';
        edit.onclick = function () { row.replaceWith(renderWebhookForm(w)); };
        var del = kmShareEl('button', 'deleteBtn', 'Delete');
        del.type = 'button';
        del.onclick = function () {
            if (!confirm('Delete the webhook "' + w.label + '"? Members will no longer see it.')) return;
            allianceApi('allianceWebhookDelete', { method: 'POST', body: { alliance_id: view.alliance_id, webhook_id: w.webhook_id } }).then(function (res) {
                if (!res.ok) { allianceMsg(root, allianceErrorText(res, 'Could not delete the webhook.')); return; }
                refresh(true);
            });
        };
        [test, edit, del].forEach(function (b) { actions.appendChild(b); });
        row.appendChild(actions);
        var testStatus = kmShareEl('div', 'allianceWebhookTestStatus');
        row.appendChild(testStatus);
        return row;
    }

    function renderWebhookForm(w) {
        var form = kmShareEl('div', 'allianceWebhookForm');
        form.appendChild(kmShareEl('div', 'allianceWebhookFormTitle', w ? 'Edit webhook' : 'Add a webhook'));
        var label = document.createElement('input');
        label.type = 'text'; label.className = 'alliancePortalInput'; label.maxLength = 80;
        label.placeholder = 'Channel name, e.g. #noble-showcase';
        label.value = w ? w.label : '';
        var url = document.createElement('input');
        url.type = 'url'; url.className = 'alliancePortalInput'; url.autocomplete = 'off';
        url.placeholder = 'https://discord.com/api/webhooks/...';
        url.value = w ? (w.url || '') : '';
        form.appendChild(kmShareEl('label', 'allianceWebhookFieldLabel', 'Channel name'));
        form.appendChild(label);
        form.appendChild(kmShareEl('label', 'allianceWebhookFieldLabel', 'Webhook URL'));
        form.appendChild(url);
        form.appendChild(kmShareEl('div', 'allianceWebhookFieldLabel', 'Members can share'));
        var checks = kmShareEl('div', 'allianceWebhookChecks');
        var boxes = {};
        ['nobles', 'armies', 'bases'].forEach(function (k) {
            var lab = kmShareEl('label', 'allianceWebhookCheck');
            var cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = w ? (w.kinds || []).indexOf(k) >= 0 : true;
            boxes[k] = cb;
            lab.appendChild(cb);
            lab.appendChild(document.createTextNode(' ' + KmDiscordShare.KIND_LABELS[k]));
            checks.appendChild(lab);
        });
        form.appendChild(checks);
        var how = document.createElement('details');
        how.className = 'allianceWebhookHow';
        how.appendChild(kmShareEl('summary', '', 'How to get a webhook URL'));
        how.appendChild(kmShareEl('div', '', 'In Discord: Server Settings → Integrations → Webhooks → New Webhook. Pick the channel, then Copy Webhook URL and paste it above.'));
        form.appendChild(how);
        var btns = kmShareEl('div', 'allianceWebhookActions');
        var save = kmShareEl('button', '', w ? 'Save' : 'Add webhook');
        save.type = 'button';
        save.onclick = function () {
            var kinds = Object.keys(boxes).filter(function (k) { return boxes[k].checked; });
            if (!label.value.trim()) { allianceMsg(root, 'Give the channel a name.'); label.focus(); return; }
            if (!kinds.length) { allianceMsg(root, 'Pick at least one kind of share.'); return; }
            var body = { alliance_id: view.alliance_id, label: label.value.trim(), kinds: kinds };
            var u = url.value.trim();
            if (!w || u !== (w.url || '')) body.url = u;
            if (!w && !u) { allianceMsg(root, 'Paste the webhook URL.'); url.focus(); return; }
            if (w) body.webhook_id = w.webhook_id;
            save.disabled = true;
            allianceApi('allianceWebhookSave', { method: 'POST', body: body }).then(function (res) {
                save.disabled = false;
                if (!res.ok) { allianceMsg(root, allianceErrorText(res, 'Could not save the webhook.')); return; }
                allianceMsg(root, 'Webhook saved.');
                refresh(true);
            });
        };
        var cancel = kmShareEl('button', '', 'Cancel');
        cancel.type = 'button';
        cancel.onclick = function () { refresh(false); };
        btns.appendChild(save);
        btns.appendChild(cancel);
        form.appendChild(btns);
        return form;
    }

    refresh(true);
    return box;
}
