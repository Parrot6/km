// Wiki subsection — Champions (v1.175, first area of the wiki).
// Data: scripties/wikiData.js (WikiChampions), generated from the Kingdom
// Maker build extraction by screenshot-tests/gen-wiki-data.mjs. Portrait
// imagery comes from data.js Champions Url values matched by name (the
// extraction itself contains no portrait images); champions without a
// match render an initial-letter tile.
// Everything renders on sheet open (initializeWikiScreen is called by the
// router on every #wiki navigation) so the section can never show a
// stale startup-built copy.

var wikiState = { built: false, search: '', role: '', race: '' };

function wikiEsc(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function wikiFmt(n) {
    if (n == null) return '';
    return Number(n).toLocaleString('en-US');
}

function wikiPortraitHtml(c, cls) {
    if (c.img) {
        return '<img class="' + cls + '" loading="lazy" src="' + wikiEsc(c.img) + '" alt="" '
            + 'onerror="this.outerHTML=wikiInitialTile(\'' + wikiEsc(c.name).replace(/'/g, "\\'") + '\',\'' + cls + '\')">';
    }
    return wikiInitialTile(c.name, cls);
}

function wikiInitialTile(name, cls) {
    var initial = (String(name || '?').trim().charAt(0) || '?').toUpperCase();
    return '<div class="' + cls + ' wikiInitialTile">' + wikiEsc(initial) + '</div>';
}

function wikiChipsHtml(c) {
    var chips = '';
    if (c.role) chips += '<span class="wikiChip wikiChipRole">' + wikiEsc(c.role) + '</span>';
    if (c.race) chips += '<span class="wikiChip">' + wikiEsc(c.race) + '</span>';
    if (c.tier) chips += '<span class="wikiChip">Tier ' + c.tier + '</span>';
    if (c.element) chips += '<span class="wikiChip">' + wikiEsc(c.element) + '</span>';
    return chips;
}

function initializeWikiScreen() {
    var listEl = document.getElementById('wikiChampList');
    if (!listEl) return;
    if (!wikiState.built) {
        wikiState.built = true;
        var roles = [], races = [];
        WikiChampions.forEach(function (c) {
            if (c.role && roles.indexOf(c.role) < 0) roles.push(c.role);
            if (c.race && races.indexOf(c.race) < 0) races.push(c.race);
        });
        roles.sort(); races.sort();
        var roleSel = document.getElementById('wikiRoleFilter');
        var raceSel = document.getElementById('wikiRaceFilter');
        roles.forEach(function (r) {
            var o = document.createElement('option'); o.value = r; o.textContent = r; roleSel.appendChild(o);
        });
        races.forEach(function (r) {
            var o = document.createElement('option'); o.value = r; o.textContent = r; raceSel.appendChild(o);
        });
        document.getElementById('wikiSearch').addEventListener('input', function () {
            wikiState.search = this.value.toLowerCase(); renderWikiChampList();
        });
        roleSel.addEventListener('change', function () { wikiState.role = this.value; renderWikiChampList(); });
        raceSel.addEventListener('change', function () { wikiState.race = this.value; renderWikiChampList(); });
        listEl.addEventListener('click', function (ev) {
            var card = ev.target.closest('.wikiChampCard');
            if (card) openWikiChampion(Number(card.getAttribute('data-idx')));
        });
    }
    renderWikiChampList();
}

function renderWikiChampList() {
    var listEl = document.getElementById('wikiChampList');
    var countEl = document.getElementById('wikiChampCount');
    if (!listEl) return;
    var html = '', shown = 0;
    WikiChampions.forEach(function (c, idx) {
        if (wikiState.role && c.role !== wikiState.role) return;
        if (wikiState.race && c.race !== wikiState.race) return;
        if (wikiState.search && c.name.toLowerCase().indexOf(wikiState.search) < 0) return;
        shown++;
        html += '<div class="wikiChampCard" data-idx="' + idx + '">'
            + wikiPortraitHtml(c, 'wikiChampPortrait')
            + '<div class="wikiChampCardBody">'
            + '<div class="wikiChampName">' + wikiEsc(c.name) + '</div>'
            + '<div class="wikiChipRow">' + wikiChipsHtml(c) + '</div>'
            + (c.slots.length ? '<div class="wikiChampSlot">' + wikiEsc(c.slots.join(' · ')) + '</div>' : '')
            + '</div></div>';
    });
    listEl.innerHTML = html || '<div class="wikiEmpty">No champions match those filters.</div>';
    if (countEl) countEl.textContent = shown + ' of ' + WikiChampions.length + ' champions';
}

function openWikiChampion(idx) {
    var c = WikiChampions[idx];
    if (!c) return;
    var detail = document.getElementById('wikiChampDetail');
    var maxLvl = c.levels.length ? c.levels[c.levels.length - 1] : null;
    var rows = '';
    c.levels.forEach(function (l) {
        rows += '<tr><td>' + l[0] + '</td><td>' + wikiFmt(l[1]) + '</td><td>' + wikiFmt(l[2]) + '</td></tr>';
    });
    detail.innerHTML =
        '<button class="wikiDetailClose" onclick="closeWikiChampion()" aria-label="Close">✕</button>'
        + '<div class="wikiDetailHead">'
        + wikiPortraitHtml(c, 'wikiDetailPortrait')
        + '<div><div class="wikiDetailName">' + wikiEsc(c.name) + '</div>'
        + '<div class="wikiChipRow">' + wikiChipsHtml(c) + '</div>'
        + (maxLvl ? '<div class="wikiDetailPower">Max level ' + maxLvl[0] + ' · Power ' + wikiFmt(maxLvl[1]) + '</div>' : '')
        + '</div></div>'
        + (c.slots.length ? '<div class="wikiDetailSection"><h5>Unit Slot</h5><div>' + wikiEsc(c.slots.join(' · ')) + '</div></div>' : '')
        + (c.desc ? '<div class="wikiDetailSection"><h5>About</h5><div>' + c.desc + '</div></div>' : '')
        + (c.ability ? '<div class="wikiDetailSection"><h5>Ability — ' + wikiEsc(c.ability) + '</h5>'
            + (c.abilityDesc ? '<div>' + c.abilityDesc + '</div>' : '<div class="wikiMuted">No ability text available.</div>') + '</div>' : '')
        + (c.levels.length ? '<div class="wikiDetailSection"><h5>Level Progression</h5>'
            + '<table class="wikiLevelTable"><thead><tr><th>Level</th><th>Power</th>'
            + '<th><img class="wikiXpIcon" src="assets/Icons/Champion_XP.webp" alt=""> Champion XP</th></tr></thead>'
            + '<tbody>' + rows + '</tbody></table></div>' : '');
    detail.style.display = 'block';
    detail.scrollTop = 0;
}

function closeWikiChampion() {
    var detail = document.getElementById('wikiChampDetail');
    if (detail) detail.style.display = 'none';
}
