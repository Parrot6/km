// Discord share pictures for nobles and armies (Parrot6, 2026-12-19).
// Drawn straight onto a canvas at a fixed size, like the base share,
// instead of photographing the page: the picture is the same on every
// phone and never squishes or wraps. All art is this site's own.

var KmShareArt = {
    FONT: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    SCALE: 2,
    TIER_COLORS: { Normal: '#8f8f8f', Impressive: '#7fd67f', Exceptional: '#149ac0', Legendary: '#824cbb', Mythical: '#e59a35', Mythic: '#e59a35' },
    TRAIT_TIER_COLORS: ['#8f8f8f', '#7fd67f', '#149ac0', '#824cbb', '#e59a35'],
    CHAMP_FRAME: { Common: ['#d8dde2', '#6c7682'], Uncommon: ['#cfd6de', '#3f8a3a'], Rare: ['#cfd6de', '#3767c4'], Epic: ['#cfd6de', '#6c3fb5'], Legendary: ['#ffd27a', '#c9731d'] },
    BANNER_FRAME: { Common: ['#c5ccd3', '#8b949e'], Uncommon: ['#a6dc8c', '#4f9a45'], Rare: ['#9cc0ff', '#4677d6'], Epic: ['#c7b0f5', '#8c63e0'], Legendary: ['#ffd28a', '#e08a2a'] },
    GEAR_TIER: ['#66707b', '#66707b', '#3f8a3a', '#3364c2', '#6c3fb5', '#d27618', '#b8361a'],
    TARGET_COLORS: { Fire: '#ff7a3d', Ice: '#5fc8ff', Lightning: '#d7b7ff', Physical: '#c9c9c9', Game: '#e0b84f' }
};

// ---------- small canvas helpers ----------

function kmArtFont(size, weight) {
    return (weight || 600) + ' ' + size + 'px ' + KmShareArt.FONT;
}
function kmArtImage(src) {
    return new Promise(function (resolve) {
        if (!src) { resolve(null); return; }
        var img = new Image();
        var done = false;
        var t = setTimeout(function () { if (!done) { done = true; resolve(null); } }, 8000);
        img.onload = function () { if (!done) { done = true; clearTimeout(t); resolve(img); } };
        img.onerror = function () { if (!done) { done = true; clearTimeout(t); resolve(null); } };
        img.src = src;
    });
}
// Load every url once; returns { url: Image|null }.
function kmArtImages(urls) {
    var uniq = [];
    urls.forEach(function (u) { if (u && uniq.indexOf(u) < 0) uniq.push(u); });
    return Promise.all(uniq.map(kmArtImage)).then(function (imgs) {
        var map = {};
        uniq.forEach(function (u, i) { map[u] = imgs[i]; });
        return map;
    });
}
function kmArtRoundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
function kmArtFillRound(ctx, x, y, w, h, r, fill, stroke, lw) {
    kmArtRoundRect(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function kmArtVGrad(ctx, y, h, stops) {
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    stops.forEach(function (s, i) { g.addColorStop(i / Math.max(1, stops.length - 1), s); });
    return g;
}
// Draw an image to cover a box (crop, keep aspect).
function kmArtCover(ctx, img, x, y, w, h) {
    if (!img) return;
    var s = Math.max(w / img.width, h / img.height);
    var sw = w / s, sh = h / s;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function kmArtContain(ctx, img, x, y, w, h) {
    if (!img) return;
    var s = Math.min(w / img.width, h / img.height);
    var dw = img.width * s, dh = img.height * s;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
// Text cut with "…" to fit a width.
function kmArtFit(ctx, text, maxW) {
    text = String(text == null ? '' : text);
    if (ctx.measureText(text).width <= maxW) return text;
    while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
    return text + '…';
}
// Up to maxLines lines, word-wrapped, the last one cut with "…".
function kmArtWrap(ctx, text, maxW, maxLines) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
        var test = cur ? cur + ' ' + words[i] : words[i];
        if (!cur || ctx.measureText(test).width <= maxW) { cur = test; continue; }
        if (lines.length === maxLines - 1) { cur = words.slice(i - cur.split(' ').length).join(' '); break; }
        lines.push(cur);
        cur = words[i];
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines).map(function (l) { return kmArtFit(ctx, l, maxW); });
}
function kmArtText(ctx, text, x, y, opts) {
    opts = opts || {};
    ctx.font = kmArtFont(opts.size || 16, opts.weight);
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = opts.baseline || 'alphabetic';
    var t = opts.maxW ? kmArtFit(ctx, text, opts.maxW) : String(text);
    if (opts.shadow) {
        ctx.fillStyle = opts.shadow;
        ctx.fillText(t, x, y + 2);
    }
    ctx.fillStyle = opts.color || '#fff';
    ctx.fillText(t, x, y);
}
function kmArtCanvas(w, h) {
    var c = document.createElement('canvas');
    var s = KmShareArt.SCALE;
    c.width = Math.round(w * s);
    c.height = Math.round(h * s);
    var ctx = c.getContext('2d');
    ctx.scale(s, s);
    return { canvas: c, ctx: ctx };
}
// The small "made with" line along the bottom.
function kmArtFooter(ctx, w, h) {
    kmArtText(ctx, 'parrot6.com/km', w - 14, h - 10, { size: 12, weight: 500, align: 'right', color: 'rgba(220,230,255,0.55)' });
}

// ---------- data the army pictures need ----------

// Gear, banner icons and champion portraits load on demand. Wait (a
// little) for them so the picture has its art.
function kmArtArmyDataReady() {
    var waits = [];
    if (typeof armyGearData === 'function') {
        waits.push(new Promise(function (resolve) {
            if (armyGearData(function () { resolve(); })) resolve();
        }));
    }
    if (typeof armyChampGameInfo === 'function') {
        armyChampGameInfo('');
        waits.push(new Promise(function (resolve) {
            var tries = 0;
            (function check() {
                if (typeof champCostsState === 'undefined' || champCostsState !== 'loading' || ++tries > 40) resolve();
                else setTimeout(check, 100);
            })();
        }));
    }
    if (typeof nobleGearData === 'function') {
        waits.push(new Promise(function (resolve) {
            if (nobleGearData(function () { resolve(); })) resolve();
        }));
    }
    var timeout = new Promise(function (resolve) { setTimeout(resolve, 5000); });
    return Promise.race([Promise.all(waits), timeout]);
}

var KM_ART_CHAMP_SLOTS = [['Level25', 3, 1], ['Level40', 4, 20], ['Level60', 5, 60], ['Level80', 6, 80]];

function kmArtArmyModel(army) {
    var level = typeof templateArmyLevel === 'function' ? templateArmyLevel(army) : 120;
    var troops = [];
    for (var i = 0; i < 7; i++) {
        var t = (army.troops || [])[i] || {};
        var gear = ['weapon', 'armor', 'extra'].map(function (slot) {
            var label = typeof armyGearSlotLabel === 'function' ? armyGearSlotLabel(t, slot) : null;
            var g = t.gear && t.gear[slot];
            var item = g && typeof armyGearItem === 'function' ? armyGearItem(g.id) : null;
            var el = slot === 'weapon' ? t.weaponElement : slot === 'armor' ? t.armorElement : (item ? item.el : null);
            return {
                locked: !label && !!t.unitClass,
                art: g && typeof armyGearIconUrl === 'function' ? armyGearIconUrl(g.id) : null,
                tier: item ? Math.min(item.tier || 1, 6) : 0,
                lv: g ? (g.lv || 1) : null,
                elem: typeof armyElemIconUrl === 'function' ? armyElemIconUrl(el, false) : null
            };
        });
        troops.push({
            empty: t.unitClass == null || t.unitClass === '',
            portrait: typeof armyTroopIconUrl === 'function' ? armyTroopIconUrl(t) : null,
            glyph: typeof armyTroopGlyphUrl === 'function' ? armyTroopGlyphUrl(t) : null,
            tier: t.tier ? ARMY_ROMAN[t.tier - 1] : '',
            count: t.count || 0,
            approx: !!t.countApprox,
            label: typeof armyTroopLabel === 'function' ? armyTroopLabel(t) : '',
            gear: gear
        });
    }
    var champs = {};
    KM_ART_CHAMP_SLOTS.forEach(function (s) {
        var name = army.champions ? army.champions[s[0]] : null;
        var champ = name && typeof Champions !== 'undefined' ? Champions[name] : null;
        var game = name && typeof armyChampGameInfo === 'function' ? armyChampGameInfo(name) : null;
        champs[s[0]] = {
            open: level >= s[2],
            name: name || '',
            img: name ? ((game && game.img) || (champ && champ.Url) || null) : null,
            frame: champ ? (ARMY_CHAMP_FRAME[champ.Rarity] || 'Common') : null,
            level: game && game.level ? game.level : null,
            stars: game && game.rank != null ? Math.min(5, Math.floor(game.rank / 5)) : 0
        };
    });
    var banners = ['Level45', 'Level100'].map(function (slot) {
        var b = army.banners ? army.banners[slot] : null;
        var type = b && b.Type && typeof canonicalBannerName === 'function' ? canonicalBannerName(b.Type) : (b && b.Type) || '';
        var info = type && typeof Banners !== 'undefined' ? Banners[type] : null;
        var rec = type && typeof armyBannerRecord === 'function' ? armyBannerRecord(type) : null;
        return {
            open: level >= (slot === 'Level100' ? 100 : 45),
            slotLv: slot === 'Level100' ? 100 : 45,
            type: type,
            tier: (info && info.Tier) || (b && b.Tier) || 'Common',
            icon: type && typeof bannerIconUrl === 'function' ? bannerIconUrl(type) : null,
            lv: type && typeof armyBannerLevel === 'function' ? armyBannerLevel(b, rec) : null
        };
    });
    var targets = typeof armyTargetTags === 'function' ? armyTargetTags(army) : [];
    return {
        name: army.name || 'Army',
        commander: army.commander || '',
        level: army.commander ? level : null,
        power: army.power || '',
        troops: troops,
        champs: champs,
        banners: banners,
        targets: targets.map(function (t) {
            var cls = typeof armyTargetElementClass === 'function' ? armyTargetElementClass(t).trim().replace('armyTarget', '') : '';
            return { text: t, color: KmShareArt.TARGET_COLORS[cls] || '#9fb0e0' };
        })
    };
}
function kmArtArmyUrls(m) {
    var urls = [];
    m.troops.forEach(function (t) {
        urls.push(t.portrait, t.glyph);
        t.gear.forEach(function (g) { urls.push(g.art, g.elem); });
    });
    for (var k in m.champs) urls.push(m.champs[k].img);
    m.banners.forEach(function (b) { urls.push(b.icon); });
    urls.push('assets/Images/empty_battalion.png');
    return urls;
}

// ---------- one army ----------

var KM_ART_ARMY = { W: 840, PAD: 14, HEAD: 74, GAP: 10 };
KM_ART_ARMY.COL = (KM_ART_ARMY.W - KM_ART_ARMY.PAD * 2 - KM_ART_ARMY.GAP * 2) / 3; // 264
KM_ART_ARMY.TROOP_H = 240;
KM_ART_ARMY.CHAMP_H = 156;
KM_ART_ARMY.H = KM_ART_ARMY.HEAD + KM_ART_ARMY.TROOP_H + (KM_ART_ARMY.CHAMP_H + KM_ART_ARMY.TROOP_H) * 2 + KM_ART_ARMY.GAP * 4 + KM_ART_ARMY.PAD;

function kmArtPanel(ctx, x, y, w, h) {
    kmArtFillRound(ctx, x, y, w, h, 8, kmArtVGrad(ctx, y, h, ['#213680', '#182a68']), 'rgba(120,160,255,0.18)', 1);
}

function kmArtDrawTroop(ctx, imgs, t, x, y, w) {
    var h = KM_ART_ARMY.TROOP_H;
    kmArtPanel(ctx, x, y, w, h);
    var P = 112, px = x + (w - P) / 2, py = y + 20;
    // Portrait frame: pale-blue border on a sky backdrop.
    kmArtFillRound(ctx, px - 4, py - 4, P + 8, P + 8, 5, '#a8d4e8');
    ctx.fillStyle = kmArtVGrad(ctx, py, P, ['#cdeefa', '#8cc3e2', '#5d97c4']);
    ctx.fillRect(px, py, P, P);
    var pic = imgs[t.portrait] || imgs['assets/Images/empty_battalion.png'];
    if (pic) {
        ctx.save();
        if (t.empty) ctx.globalAlpha = 0.5;
        kmArtCover(ctx, pic, px, py, P, P);
        ctx.restore();
    }
    if (!t.empty) {
        // Count pill on the top edge.
        var pw = 84, ph = 26, pxl = x + (w - pw) / 2, pyl = py - 16;
        kmArtFillRound(ctx, pxl, pyl, pw, ph, 13, kmArtVGrad(ctx, pyl, ph, ['#47c6d8', '#1f8fa3', '#187a8c']), '#0c4757', 2);
        kmArtText(ctx, (t.approx ? '≈' : '') + Number(t.count || 0).toLocaleString(), x + w / 2, pyl + 19, { size: 17, weight: 800, align: 'center', shadow: '#0c3d4a' });
        // Class / tier shield, bottom-left.
        if (t.glyph || t.tier) {
            var bw = 36, bh = 44, bx = px - 6, by = py + P - bh + 8;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + bh * 0.68);
            ctx.lineTo(bx + bw / 2, by + bh); ctx.lineTo(bx, by + bh * 0.68); ctx.closePath();
            ctx.fillStyle = kmArtVGrad(ctx, by, bh, ['#6fae45', '#4c8a2c']);
            ctx.fill();
            ctx.lineWidth = 2; ctx.strokeStyle = '#d6efb0'; ctx.stroke();
            ctx.restore();
            if (imgs[t.glyph]) kmArtContain(ctx, imgs[t.glyph], bx + 6, by + 3, bw - 12, bw - 12);
            if (t.tier) kmArtText(ctx, t.tier, bx + bw / 2, by + bh - 9, { size: 11, weight: 800, align: 'center', shadow: '#2a4f16' });
        }
    }
    // Name under the portrait.
    kmArtText(ctx, t.empty ? 'Empty' : t.label, x + w / 2, py + P + 24, { size: 15, weight: 700, align: 'center', color: t.empty ? '#7f8cc0' : '#e8eeff', maxW: w - 12 });
    // Three gear squares with their element under each.
    var gs = 46, gg = 8, gx = x + (w - (gs * 3 + gg * 2)) / 2, gy = py + P + 34;
    t.gear.forEach(function (g, i) {
        var sx = gx + i * (gs + gg);
        var fill = g.tier ? KmShareArt.GEAR_TIER[g.tier] : '#2a3d86';
        kmArtFillRound(ctx, sx, gy, gs, gs, 5, fill, 'rgba(160,190,255,0.25)', 1);
        if (g.locked) {
            kmArtText(ctx, '🔒', sx + gs / 2, gy + gs / 2 + 7, { size: 18, align: 'center', color: 'rgba(255,255,255,0.35)' });
        } else if (imgs[g.art]) {
            kmArtContain(ctx, imgs[g.art], sx + 3, gy + 3, gs - 6, gs - 6);
        }
        if (g.lv) {
            kmArtFillRound(ctx, sx + gs - 20, gy + gs - 15, 20, 15, 4, 'rgba(0,0,0,0.65)');
            kmArtText(ctx, g.lv, sx + gs - 10, gy + gs - 3, { size: 11, weight: 800, align: 'center' });
        }
        if (imgs[g.elem]) kmArtContain(ctx, imgs[g.elem], sx + gs / 2 - 9, gy + gs + 2, 18, 18);
    });
}

function kmArtDrawChamp(ctx, imgs, c, x, y, w) {
    var h = KM_ART_ARMY.CHAMP_H;
    kmArtPanel(ctx, x, y, w, h);
    var S = 96, sx = x + (w - S) / 2, sy = y + 10;
    var fr = c.frame ? KmShareArt.CHAMP_FRAME[c.frame] : ['#4b5a92', '#1a2658'];
    kmArtFillRound(ctx, sx - 4, sy - 4, S + 8, S + 8, 6, fr[0]);
    ctx.fillStyle = fr[1];
    ctx.fillRect(sx, sy, S, S);
    if (imgs[c.img]) kmArtCover(ctx, imgs[c.img], sx, sy, S, S);
    else kmArtText(ctx, c.open ? '+' : '🔒', sx + S / 2, sy + S / 2 + 12, { size: 34, weight: 400, align: 'center', color: 'rgba(255,255,255,0.35)' });
    if (c.level) {
        kmArtFillRound(ctx, sx + S / 2 - 18, sy + S - 12, 36, 20, 6, '#0f1b4b', fr[0], 2);
        kmArtText(ctx, c.level, sx + S / 2, sy + S + 3, { size: 13, weight: 800, align: 'center' });
    }
    if (c.name) {
        ctx.font = kmArtFont(16, 400);
        ctx.textAlign = 'center';
        var stars = '';
        for (var i = 0; i < 5; i++) stars += '★';
        var starW = ctx.measureText(stars).width, st0 = x + w / 2 - starW / 2;
        ctx.textAlign = 'left';
        for (var j = 0; j < 5; j++) {
            ctx.fillStyle = j < c.stars ? '#ffd23f' : '#0b1230';
            ctx.fillText('★', st0 + j * starW / 5, sy + S + 22);
            ctx.lineWidth = 0.8; ctx.strokeStyle = j < c.stars ? '#8a5a00' : '#d9a52a';
            ctx.strokeText('★', st0 + j * starW / 5, sy + S + 22);
        }
        kmArtText(ctx, c.name, x + w / 2, sy + S + 42, { size: 14, weight: 700, align: 'center', color: '#dfe7ff', maxW: w - 12 });
    } else {
        kmArtText(ctx, c.open ? 'Champion' : 'Locked', x + w / 2, sy + S + 34, { size: 14, weight: 600, align: 'center', color: '#7f8cc0' });
    }
}

function kmArtDrawBanners(ctx, imgs, banners, x, y, w, h) {
    var T = 84, each = h / 2;
    banners.forEach(function (b, i) {
        var by = y + i * each + (each - T - 28) / 2, bx = x + (w - T) / 2;
        var fr = b.type ? (KmShareArt.BANNER_FRAME[ARMY_CHAMP_FRAME[b.tier] || 'Common'] || KmShareArt.BANNER_FRAME.Common) : ['#3a4a8a', '#24346e'];
        kmArtFillRound(ctx, bx, by, T, T, 8, kmArtVGrad(ctx, by, T, [fr[1], fr[1]]), fr[0], 3);
        if (imgs[b.icon]) kmArtContain(ctx, imgs[b.icon], bx + 6, by + 6, T - 12, T - 12);
        else if (b.type) kmArtText(ctx, b.type, bx + T / 2, by + T / 2 + 5, { size: 12, weight: 700, align: 'center', maxW: T - 8 });
        else kmArtText(ctx, b.open ? '+' : '🔒', bx + T / 2, by + T / 2 + 10, { size: 28, weight: 400, align: 'center', color: 'rgba(255,255,255,0.35)' });
        kmArtFillRound(ctx, bx + T - 34, by + T - 18, 34, 18, 5, 'rgba(8,14,46,0.85)');
        kmArtText(ctx, b.slotLv, bx + T - 17, by + T - 4, { size: 12, weight: 800, align: 'center' });
        if (b.type && b.lv) {
            kmArtFillRound(ctx, bx, by, 24, 18, 5, 'rgba(0,0,0,0.65)');
            kmArtText(ctx, b.lv, bx + 12, by + 14, { size: 12, weight: 800, align: 'center' });
        }
        kmArtText(ctx, b.type || ('Banner (Lv ' + b.slotLv + ')'), x + w / 2, by + T + 20, { size: 14, weight: 700, align: 'center', color: b.type ? '#e8eeff' : '#7f8cc0', maxW: w - 8 });
    });
}

function kmArtDrawTargets(ctx, targets, x, y, w, h) {
    kmArtText(ctx, 'TARGETS', x + w / 2, y + 22, { size: 12, weight: 800, align: 'center', color: '#8fa2dc' });
    if (!targets.length) {
        kmArtText(ctx, 'None set', x + w / 2, y + 50, { size: 14, weight: 600, align: 'center', color: '#6f7cb0' });
        return;
    }
    var cy = y + 34;
    targets.forEach(function (t) {
        if (cy + 30 > y + h) return;
        kmArtFillRound(ctx, x + 10, cy, w - 20, 28, 14, 'rgba(8,14,46,0.6)', t.color, 2);
        kmArtText(ctx, t.text, x + w / 2, cy + 19, { size: 14, weight: 700, align: 'center', color: '#fff', maxW: w - 40 });
        cy += 36;
    });
}

// Draw one army at (ox, oy) on ctx, KM_ART_ARMY.W x KM_ART_ARMY.H.
function kmArtDrawArmy(ctx, imgs, m, ox, oy) {
    var A = KM_ART_ARMY, W = A.W, H = A.H;
    kmArtFillRound(ctx, ox, oy, W, H, 12, kmArtVGrad(ctx, oy, H, ['#1c2f74', '#15255f', '#0f1b4b']), '#2d4a9e', 2);
    // Header: name, commander and level, power.
    kmArtText(ctx, m.name, ox + A.PAD + 4, oy + 34, { size: 26, weight: 800, maxW: W - 220, shadow: 'rgba(0,0,0,0.45)' });
    var sub = m.commander ? m.commander + (m.level ? '  ·  Lv ' + m.level : '') : 'No commander';
    kmArtText(ctx, sub, ox + A.PAD + 4, oy + 60, { size: 16, weight: 600, color: m.commander ? '#c8d6ff' : '#7f8cc0', maxW: W - 220 });
    if (m.power) {
        kmArtFillRound(ctx, ox + W - A.PAD - 170, oy + 16, 170, 40, 20, 'rgba(8,14,46,0.6)', '#e0b84f', 2);
        kmArtText(ctx, '⚔ ' + m.power, ox + W - A.PAD - 85, oy + 43, { size: 19, weight: 800, align: 'center', color: '#ffe08a', maxW: 150 });
    }
    var col = function (i) { return ox + A.PAD + i * (A.COL + A.GAP); };
    var y1 = oy + A.HEAD;
    for (var i = 0; i < 3; i++) kmArtDrawTroop(ctx, imgs, m.troops[i], col(i), y1, A.COL);
    // Rows two and three: champion over its troop on each side; banners
    // and targets in the middle.
    var y2 = y1 + A.TROOP_H + A.GAP;
    var block = A.CHAMP_H + A.GAP + A.TROOP_H;
    [['Level25', 3, 0, y2], ['Level40', 4, 2, y2], ['Level60', 5, 0, y2 + block + A.GAP], ['Level80', 6, 2, y2 + block + A.GAP]].forEach(function (s) {
        kmArtDrawChamp(ctx, imgs, m.champs[s[0]], col(s[2]), s[3], A.COL);
        kmArtDrawTroop(ctx, imgs, m.troops[s[1]], col(s[2]), s[3] + A.CHAMP_H + A.GAP, A.COL);
    });
    kmArtPanel(ctx, col(1), y2, A.COL, block);
    kmArtDrawBanners(ctx, imgs, m.banners, col(1), y2, A.COL, block);
    kmArtPanel(ctx, col(1), y2 + block + A.GAP, A.COL, block);
    kmArtDrawTargets(ctx, m.targets, col(1), y2 + block + A.GAP, A.COL, block);
}

// ---------- commander equipment (tile below the noble card) ----------

// The commander's equipment, read fresh from the noble at share
// time: actually-equipped gear (noble.Equipped, read by Screen
// Parrot) first; a slot with no Equipped read falls back to the
// planned Gear pick for that slot, labelled "(planned)" — updating
// equipment in the Gear tab writes Gear, and the share must not
// silently show "not read" for a slot the player just set.
// Unidentified/raw slots show colour and level honestly; no
// guessed item name.
var KM_ART_EQUIP = { HEAD: 42, SLOT_H: 112, PAD: 12 };
KM_ART_EQUIP.H = KM_ART_EQUIP.HEAD + KM_ART_EQUIP.SLOT_H + KM_ART_EQUIP.PAD;
var KM_ART_EQUIP_SLOTS = [['head', 'Helmet'], ['hand', 'Weapon'], ['body', 'Armor']];
var KM_ART_EQUIP_COLOUR = { grey: '#66707b', green: '#3f8a3a', blue: '#3364c2', purple: '#6c3fb5', orange: '#d27618' };

function kmArtEquippedModel(noble) {
    return KM_ART_EQUIP_SLOTS.map(function (s) {
        var e = noble && noble.Equipped ? noble.Equipped[s[0]] : null;
        var planned = !e && noble && noble.Gear ? noble.Gear[s[0]] : null;
        if (planned && planned.id) e = { id: planned.id, lv: planned.lv != null ? planned.lv : null, planned: true };
        var item = e && e.id && typeof nobleGearItem === 'function' ? nobleGearItem(e.id) : null;
        var icon = item && typeof nobleGearIconUrl === 'function' ? nobleGearIconUrl(item)
            : (e && e.icon ? 'assets/ItemIcons/' + e.icon + '.webp' : null);
        var text = e && e.planned
            ? ((item ? item.name : e.id) + (e.lv != null ? ' Lv ' + e.lv : '') + ' (planned)')
            : (typeof nobleEquippedSlotText === 'function' ? nobleEquippedSlotText(noble, s[0]) : null);
        return {
            key: s[0], label: s[1], read: !!e, icon: icon,
            lv: e && e.lv != null ? e.lv : null,
            colour: e && e.colour ? KM_ART_EQUIP_COLOUR[e.colour] || null : null,
            tier: item ? Math.min(item.tier || 1, 6) : 0,
            text: text
        };
    });
}

function kmArtDrawEquipped(ctx, imgs, slots, x, y, W) {
    var E = KM_ART_EQUIP, H = E.H;
    kmArtFillRound(ctx, x, y, W, H, 12, kmArtVGrad(ctx, y, H, ['#1c2f74', '#15255f', '#0f1b4b']), '#2d4a9e', 2);
    kmArtText(ctx, 'EQUIPPED', x + W / 2, y + 28, { size: 14, weight: 800, align: 'center', color: '#8fa2dc' });
    var colW = (W - E.PAD * 2) / 3;
    slots.forEach(function (s, i) {
        var cx = x + E.PAD + i * colW;
        var S = 76, sx = cx + 4, syy = y + E.HEAD + 8;
        var fill = s.colour || (s.tier ? KmShareArt.GEAR_TIER[s.tier] : '#2a3d86');
        kmArtFillRound(ctx, sx, syy, S, S, 8, s.read ? fill : 'rgba(20,32,84,0.7)', 'rgba(160,190,255,0.3)', 2);
        if (imgs[s.icon]) kmArtContain(ctx, imgs[s.icon], sx + 4, syy + 4, S - 8, S - 8);
        else kmArtText(ctx, s.read ? '?' : '—', sx + S / 2, syy + S / 2 + 10, { size: 28, weight: 700, align: 'center', color: 'rgba(255,255,255,0.45)' });
        if (s.lv) {
            kmArtFillRound(ctx, sx + S - 30, syy + S - 20, 30, 20, 5, 'rgba(0,0,0,0.65)');
            kmArtText(ctx, s.lv, sx + S - 15, syy + S - 5, { size: 13, weight: 800, align: 'center' });
        }
        var tx = sx + S + 10, tw = cx + colW - 6 - tx;
        kmArtText(ctx, s.label, tx, syy + 18, { size: 13, weight: 800, color: '#8fa2dc', maxW: tw });
        ctx.font = kmArtFont(14, 600);
        kmArtWrap(ctx, s.read ? (s.text || 'unidentified') : 'not read', tw, 3).forEach(function (line, li) {
            kmArtText(ctx, line, tx, syy + 40 + li * 18, { size: 14, weight: 600, color: s.read ? '#e8eeff' : '#6f7cb0', maxW: tw });
        });
    });
}

// ---------- noble card ----------

function kmArtTraitList(traits) {
    var out = [];
    for (var key in traits || {}) {
        var t = traits[key] || {};
        var base = typeof TraitList !== 'undefined' ? TraitList[key] : null;
        var name = t.Name || (base && base.Name) || key;
        var tier = t.Tier != null ? t.Tier : (base ? base.Tier : 0);
        out.push({
            name: name,
            tier: tier,
            mythic: t.MythicTier || null,
            img: t.ImageUrl || (base && base.ImageUrl) || null
        });
    }
    return out;
}

// Card geometry at a given width: two trait columns under a header.
function kmArtNobleLayout(noble, W) {
    var M = 18, HEAD = 96, colW = (W - M * 2 - 16) / 2;
    var perRow = 3, cellW = colW / perRow, ICON = Math.min(70, cellW - 12), cellH = ICON + 50;
    var inh = kmArtTraitList(noble.InheretedTraits), inn = kmArtTraitList(noble.InnateTraits);
    var rows = Math.max(1, Math.ceil(inh.length / perRow), Math.ceil(inn.length / perRow));
    return {
        W: W, M: M, HEAD: HEAD, colW: colW, perRow: perRow, cellW: cellW,
        ICON: ICON, cellH: cellH, inh: inh, inn: inn,
        H: HEAD + 44 + rows * cellH + M + 18
    };
}

// Draw the noble card at (ox, oy), W wide; returns its height.
function kmArtDrawNoble(ctx, imgs, noble, ox, oy, W, radius) {
    var L = kmArtNobleLayout(noble, W), H = L.H, M = L.M, HEAD = L.HEAD;
    var tc = KmShareArt.TIER_COLORS[noble.Tier] || '#8f8f8f';
    ctx.save();
    kmArtRoundRect(ctx, ox, oy, W, H, radius || 0);
    ctx.clip();
    // Background: the noble's quality colour fading into the app's blue.
    ctx.fillStyle = '#101a44';
    ctx.fillRect(ox, oy, W, H);
    var g = ctx.createLinearGradient(0, oy, 0, oy + HEAD + 40);
    g.addColorStop(0, tc);
    g.addColorStop(1, '#224f93');
    ctx.fillStyle = g;
    ctx.fillRect(ox, oy, W, HEAD);
    ctx.fillStyle = '#224f93';
    ctx.fillRect(ox, oy + HEAD, W, 4);
    ctx.fillStyle = tc;
    ctx.fillRect(ox, oy + HEAD, W, 3);
    // Header text.
    var gender = noble.Gender === 'Male' ? '♂' : noble.Gender === 'Female' ? '♀' : '';
    kmArtText(ctx, noble.Name, ox + M, oy + 44, { size: 30, weight: 800, maxW: W - M * 2 - 170, shadow: 'rgba(0,0,0,0.45)' });
    var sub = noble._notFound ? 'Commander — not in your nobles'
        : 'Level ' + (noble.Level || '?') + (noble.Role ? '  ·  ' + noble.Role : '') + (gender ? '  ·  ' + gender + ' ' + noble.Gender : '');
    kmArtText(ctx, sub, ox + M, oy + 76, { size: 18, weight: 600, color: '#eef3ff', shadow: 'rgba(0,0,0,0.35)', maxW: W - M * 2 });
    if (noble.Tier) {
        ctx.font = kmArtFont(17, 800);
        var pw = ctx.measureText(noble.Tier).width + 30;
        kmArtFillRound(ctx, ox + W - M - pw, oy + 24, pw, 34, 17, 'rgba(8,14,46,0.55)', tc, 3);
        kmArtText(ctx, noble.Tier, ox + W - M - pw / 2, oy + 47, { size: 17, weight: 800, align: 'center' });
    }
    // Two columns of traits.
    [['♕ Inherited', L.inh, ox + M], ['Innate', L.inn, ox + M + L.colW + 16]].forEach(function (colDef) {
        var cx = colDef[2], list = colDef[1], cy = oy + HEAD + 14;
        kmArtText(ctx, colDef[0], cx + 2, cy + 18, { size: 16, weight: 800, color: '#bcd0ff' });
        if (!list.length) kmArtText(ctx, 'None', cx + 2, cy + 52, { size: 14, weight: 600, color: '#6f7cb0' });
        list.forEach(function (t, i) {
            var x = cx + (i % L.perRow) * L.cellW, y = cy + 32 + Math.floor(i / L.perRow) * L.cellH;
            var ix = x + (L.cellW - L.ICON) / 2;
            var ring = KmShareArt.TRAIT_TIER_COLORS[t.tier] || '#8f8f8f';
            ctx.save();
            ctx.beginPath();
            ctx.arc(ix + L.ICON / 2, y + L.ICON / 2, L.ICON / 2, 0, Math.PI * 2);
            ctx.fillStyle = '#0b1230';
            ctx.fill();
            ctx.clip();
            if (imgs[t.img]) kmArtCover(ctx, imgs[t.img], ix, y, L.ICON, L.ICON);
            ctx.restore();
            ctx.beginPath();
            ctx.arc(ix + L.ICON / 2, y + L.ICON / 2, L.ICON / 2 - 2, 0, Math.PI * 2);
            ctx.lineWidth = 4; ctx.strokeStyle = ring; ctx.stroke();
            if (t.mythic) {
                ctx.beginPath();
                ctx.arc(ix + L.ICON - 4, y + L.ICON - 16, 14, 0, Math.PI * 2);
                ctx.fillStyle = '#010306'; ctx.fill();
                ctx.lineWidth = 2; ctx.strokeStyle = KmShareArt.TRAIT_TIER_COLORS[4]; ctx.stroke();
                kmArtText(ctx, t.mythic, ix + L.ICON - 4, y + L.ICON - 12, { size: 11, weight: 700, align: 'center' });
            }
            ctx.font = kmArtFont(12, 600);
            kmArtWrap(ctx, t.name, L.cellW - 6, 2).forEach(function (line, li) {
                kmArtText(ctx, line, x + L.cellW / 2, y + L.ICON + 20 + li * 15, { size: 12, weight: 600, align: 'center', color: '#dfe7ff' });
            });
        });
    });
    ctx.restore();
    if (radius) {
        kmArtRoundRect(ctx, ox, oy, W, H, radius);
        ctx.lineWidth = 2; ctx.strokeStyle = '#2d4a9e'; ctx.stroke();
    }
    return H;
}

// ---------- noble stats panels (rendered into the share image) ----------

// Stats drawn into the picture itself: ANSI colours don't render in
// Discord's phone apps, pixels do. Same sources as the share text
// (discordShare.js): combined Stats box, then Breakdown sections,
// scored stats green from the Rank scoring weights. Section headers
// get distinct colours and a drawn marker dot — no emoji-font
// dependency, so it renders the same on every phone.
var KM_ART_STAT_SECTIONS = [
    { key: 'stats', title: 'Stats', color: '#f2c94c' },
    { key: 'trait', title: 'Trait Stats', color: '#57f287' },
    { key: 'talent', title: 'Talent Stats', color: '#5fc8ff' },
    { key: 'level', title: 'Level Stats', color: '#ff7a7a' },
    { key: 'gear', title: 'Gear Stats', color: '#eb459e' }
];

function kmArtStatSections(noble) {
    var scored = typeof kmNobleScoredStats === 'function' ? kmNobleScoredStats(noble) : {};
    var combined = typeof computeNobleCombinedStats === 'function'
        ? computeNobleCombinedStats(noble).filter(function (l) { return l[1] !== 0; }) : [];
    var nonStacking = (typeof nobleTraitStatLines === 'function' ? nobleTraitStatLines(noble) : [])
        .filter(function (l) { return typeof l[1] === 'string'; });
    var raw = {
        stats: combined.concat(nonStacking),
        trait: typeof nobleTraitStatLines === 'function' ? nobleTraitStatLines(noble) : [],
        talent: typeof computeTalentStatTotals === 'function' ? computeTalentStatTotals(noble).lines : [],
        level: typeof computeNobleLevelStats === 'function' ? computeNobleLevelStats(noble) : [],
        gear: typeof computeNobleGearStats === 'function' ? computeNobleGearStats(noble) : []
    };
    return KM_ART_STAT_SECTIONS.map(function (s) {
        var lines = (raw[s.key] || []).slice().sort(function (a, b) {
            return (scored[b[0]] ? 1 : 0) - (scored[a[0]] ? 1 : 0);
        }).map(function (l) {
            return {
                name: String(l[0]),
                value: typeof l[1] === 'string' ? l[1]
                    : (l[1] > 0 ? '+' : '') + l[1] + (l[2] ? '%' : ''),
                scored: !!scored[l[0]]
            };
        });
        return { title: s.title, color: s.color, lines: lines };
    });
}

// Panel geometry: two stat columns, header bar per section.
var KM_ART_STATS = { PAD: 16, HEAD: 40, ROW: 27, SECTION_GAP: 14 };
function kmArtStatsHeight(sections) {
    var S = KM_ART_STATS, h = 0;
    sections.forEach(function (s) {
        var rows = Math.max(1, Math.ceil(s.lines.length / 2));
        h += S.HEAD + rows * S.ROW + 10 + S.SECTION_GAP;
    });
    return h - S.SECTION_GAP;
}

function kmArtDrawStats(ctx, sections, x, y, W) {
    var S = KM_ART_STATS, cy = y;
    sections.forEach(function (s) {
        var rows = Math.max(1, Math.ceil(s.lines.length / 2));
        var h = S.HEAD + rows * S.ROW + 10;
        kmArtFillRound(ctx, x, cy, W, h, 12, kmArtVGrad(ctx, cy, h, ['#1c2f74', '#12225a']), 'rgba(120,160,255,0.25)', 1);
        // Header: coloured marker dot + title + rule in section colour.
        ctx.beginPath();
        ctx.arc(x + S.PAD + 7, cy + 21, 7, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
        kmArtText(ctx, s.title, x + S.PAD + 24, cy + 28, { size: 19, weight: 800, color: s.color });
        ctx.fillStyle = s.color;
        ctx.fillRect(x + S.PAD, cy + S.HEAD - 4, W - S.PAD * 2, 2);
        if (!s.lines.length) {
            kmArtText(ctx, 'None', x + S.PAD, cy + S.HEAD + 20, { size: 15, weight: 600, color: '#6f7cb0' });
        }
        var colW = (W - S.PAD * 2 - 20) / 2;
        s.lines.forEach(function (l, i) {
            var cx = x + S.PAD + (i % 2) * (colW + 20);
            var ry = cy + S.HEAD + 20 + Math.floor(i / 2) * S.ROW;
            if (l.scored) {
                ctx.beginPath();
                ctx.arc(cx + 5, ry - 5, 5, 0, Math.PI * 2);
                ctx.fillStyle = '#57f287';
                ctx.fill();
            }
            kmArtText(ctx, l.name, cx + 16, ry, {
                size: 15, weight: l.scored ? 800 : 600,
                color: l.scored ? '#57f287' : '#c8d6ff', maxW: colW - 86
            });
            kmArtText(ctx, l.value, cx + colW, ry, {
                size: 15, weight: 800, align: 'right',
                color: l.scored ? '#57f287' : '#ffffff', maxW: 76
            });
        });
        cy += h + S.SECTION_GAP;
    });
    return cy - S.SECTION_GAP - y;
}

function kmDrawNobleCanvas(noble, full) {
    if (!full) {
        var W = 760;
        var L = kmArtNobleLayout(noble, W);
        var urls = L.inh.concat(L.inn).map(function (t) { return t.img; });
        return kmArtImages(urls).then(function (imgs) {
            var c = kmArtCanvas(W, L.H), ctx = c.ctx;
            kmArtDrawNoble(ctx, imgs, noble, 0, 0, W, 0);
            kmArtFooter(ctx, W, L.H);
            return c.canvas;
        });
    }
    // Noble/Equipment/Stats: noble card + equipment tile on the
    // left, styled stats + breakdown panels on the right. The text
    // version still posts alongside; this is the coloured copy
    // every Discord client can see.
    return kmArtArmyDataReady().then(function () {
        var M = 16, G = 16, NOBLE_W = 560, STATS_W = 680;
        var W = M * 2 + NOBLE_W + G + STATS_W;
        var sections = kmArtStatSections(noble);
        var equip = kmArtEquippedModel(noble);
        var nobleH = kmArtNobleLayout(noble, NOBLE_W).H;
        var leftH = nobleH + G + KM_ART_EQUIP.H;
        var rightH = kmArtStatsHeight(sections);
        var H = M + Math.max(leftH, rightH) + M + 16;
        var L = kmArtNobleLayout(noble, NOBLE_W);
        var urls = L.inh.concat(L.inn).map(function (t) { return t.img; })
            .concat(equip.map(function (s) { return s.icon; }));
        return kmArtImages(urls).then(function (imgs) {
            var c = kmArtCanvas(W, H), ctx = c.ctx;
            ctx.fillStyle = '#0a1238';
            ctx.fillRect(0, 0, W, H);
            kmArtDrawNoble(ctx, imgs, noble, M, M, NOBLE_W, 12);
            kmArtDrawEquipped(ctx, imgs, equip, M, M + nobleH + G, NOBLE_W);
            kmArtDrawStats(ctx, sections, M + NOBLE_W + G, M, STATS_W);
            kmArtFooter(ctx, W, H);
            return c.canvas;
        });
    });
}

// ---------- armies, one row each ----------

// Picture of some armies: one row per army, two columns. An army
// with a commander assigned prints [army][commander noble card with
// the equipment tile below it]; with no commander the army stands
// alone on the row. The commander noble is looked up fresh at
// share time (by roster key, else by unique name match — a sync
// conflict copy can hold the updated equipment under a suffixed
// key while the army still points at the plain name), so equipment
// updated just before sharing is what prints.
function kmArtCommanderNoble(commander) {
    if (!commander || typeof Nobles === 'undefined') return null;
    if (Nobles[commander]) return Nobles[commander];
    var want = String(commander).trim().toLowerCase(), found = null, count = 0;
    Object.keys(Nobles).forEach(function (k) {
        var n = Nobles[k];
        if (n && String(n.Name || k).trim().toLowerCase() === want) { found = n; count++; }
    });
    return count === 1 ? found : null;
}

function kmDrawArmiesCanvas(armies, title) {
    return kmArtArmyDataReady().then(function () {
        var A = KM_ART_ARMY, G = 16, M = 16, NOBLE_W = 560;
        var rows = armies.map(function (army) {
            var model = kmArtArmyModel(army);
            var noble = null, equip = null;
            if (army.commander) {
                noble = kmArtCommanderNoble(army.commander) || { Name: army.commander, _notFound: true };
                equip = kmArtEquippedModel(noble);
            }
            var nobleH = noble ? kmArtNobleLayout(noble, NOBLE_W).H : 0;
            return {
                army: army, model: model, noble: noble, equip: equip, nobleH: nobleH,
                w: A.W + (noble ? G + NOBLE_W : 0),
                h: Math.max(A.H, noble ? nobleH + G + KM_ART_EQUIP.H : 0)
            };
        });
        var urls = [];
        rows.forEach(function (r) {
            urls = urls.concat(kmArtArmyUrls(r.model));
            if (r.noble) {
                var L = kmArtNobleLayout(r.noble, NOBLE_W);
                urls = urls.concat(L.inh.concat(L.inn).map(function (t) { return t.img; }));
                urls = urls.concat(r.equip.map(function (s) { return s.icon; }));
            }
        });
        return kmArtImages(urls).then(function (imgs) {
            var top = title ? 56 : 0;
            var W = M * 2 + rows.reduce(function (m, r) { return Math.max(m, r.w); }, A.W);
            var H = M + top + rows.reduce(function (s, r) { return s + r.h; }, 0)
                + Math.max(0, rows.length - 1) * G + M + 16;
            var c = kmArtCanvas(W, H), ctx = c.ctx;
            ctx.fillStyle = '#0a1238';
            ctx.fillRect(0, 0, W, H);
            if (title) {
                kmArtText(ctx, title, M + 4, M + 34, { size: 30, weight: 800, maxW: W - 260, shadow: 'rgba(0,0,0,0.5)' });
                kmArtText(ctx, rows.length + (rows.length === 1 ? ' army' : ' armies'), W - M - 4, M + 34, { size: 18, weight: 600, align: 'right', color: '#9fb0e0' });
            }
            var y = M + top;
            rows.forEach(function (r) {
                kmArtDrawArmy(ctx, imgs, r.model, M, y);
                if (r.noble) {
                    kmArtDrawNoble(ctx, imgs, r.noble, M + A.W + G, y, NOBLE_W, 12);
                    kmArtDrawEquipped(ctx, imgs, r.equip, M + A.W + G, y + r.nobleH + G, NOBLE_W);
                }
                y += r.h + G;
            });
            kmArtFooter(ctx, W, H);
            return c.canvas;
        });
    });
}
