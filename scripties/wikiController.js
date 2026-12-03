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
    buildWikiSections();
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

// ---------------------------------------------------------------------------
// Collapsible sections + generic data sections (v1.176).
// Every wiki section starts collapsed. Champions (above) is bundled with the
// app; the sections below lazy-load their dataset on first expand from a
// tagged URL (scripties/wikiData/<id>.js?v=1, generated by
// screenshot-tests/gen-wiki-sections.mjs) and render through one generic
// engine: search + facet filters + paged card grid + detail overlay whose
// blocks (text / list / costs / tables) come from the dataset itself.

var WIKI_PAGE_SIZE = 48;

var WikiSectionDefs = [
    { id: 'units', title: 'Units (Troops)', count: 293, facets: [['cat', 'All Categories'], ['elem', 'All Elements']] },
    { id: 'buildings', title: 'Buildings', count: 70, facets: [['cat', 'All Categories']] },
    { id: 'equipment', title: 'Battle Equipment', count: 338, facets: [['elem', 'All Elements'], ['tier', 'All Tiers']] },
    { id: 'banners', title: 'Banners', count: 76, facets: [['elem', 'All Elements'], ['tier', 'All Tiers']] },
    { id: 'traits', title: 'Traits', count: 205, facets: [['inf', 'All Traits']] },
    { id: 'talents', title: 'Elite Talents', count: 112, facets: [] },
    { id: 'materials', title: 'Materials & Resources', count: 881, facets: [['cat', 'All Categories']] },
    { id: 'dungeons', title: 'Dungeons', count: 80, facets: [['kind', 'All Kinds']] },
    { id: 'armies', title: 'Enemy Armies', count: 67, facets: [['race', 'All Races']] },
    { id: 'quests', title: 'Quest Lines', count: 156, facets: [['type', 'All Types']] },
    { id: 'families', title: 'Noble Families', count: 156, facets: [['tier', 'All Tiers']] },
    { id: 'glossary', title: 'Stats Glossary', count: 1173, facets: [['type', 'All Types']] }
];

var wikiSecState = {};   // id -> { loaded, loading, search, fac: {}, shown }
var wikiSectionsBuilt = false;

function wikiDefById(id) {
    for (var i = 0; i < WikiSectionDefs.length; i++) if (WikiSectionDefs[i].id === id) return WikiSectionDefs[i];
    return null;
}

function wikiSecSt(id) {
    if (!wikiSecState[id]) wikiSecState[id] = { loaded: false, loading: false, search: '', fac: {}, shown: WIKI_PAGE_SIZE };
    return wikiSecState[id];
}

function buildWikiSections() {
    if (wikiSectionsBuilt) return;
    wikiSectionsBuilt = true;
    var holder = document.getElementById('wikiSections');
    if (!holder) return;
    var html = '';
    WikiSectionDefs.forEach(function (def) {
        html += '<div class="wikiSection" id="wikiSec-' + def.id + '">'
            + '<button class="wikiSectionHead" data-wiki-toggle="' + def.id + '" aria-expanded="false">'
            + '<span class="wikiSectionName">' + wikiEsc(def.title) + '</span>'
            + '<span class="wikiSectionMeta" id="wikiSecMeta-' + def.id + '">' + def.count + ' entries</span>'
            + '<span class="wikiChevron">▸</span></button>'
            + '<div class="wikiSectionBody" id="wikiSecBody-' + def.id + '" style="display:none">'
            + '<div class="wikiFilters"><input type="search" id="wikiSecSearch-' + def.id + '" placeholder="Search ' + wikiEsc(def.title.toLowerCase()) + '...">'
            + '<span id="wikiSecFacets-' + def.id + '"></span></div>'
            + '<div class="wikiCount" id="wikiSecCount-' + def.id + '">Loading…</div>'
            + '<div class="wikiChampGrid" id="wikiSecGrid-' + def.id + '"></div>'
            + '<button class="wikiMoreBtn" id="wikiSecMore-' + def.id + '" style="display:none">Show more</button>'
            + '</div></div>';
    });
    holder.innerHTML = html;
    WikiSectionDefs.forEach(function (def) {
        document.getElementById('wikiSecSearch-' + def.id).addEventListener('input', function () {
            var st = wikiSecSt(def.id);
            st.search = this.value.toLowerCase();
            st.shown = WIKI_PAGE_SIZE;
            wikiRenderSection(def);
        });
        document.getElementById('wikiSecGrid-' + def.id).addEventListener('click', function (ev) {
            var card = ev.target.closest('.wikiChampCard');
            if (card) openWikiEntry(def.id, Number(card.getAttribute('data-gidx')));
        });
        document.getElementById('wikiSecMore-' + def.id).addEventListener('click', function () {
            wikiSecSt(def.id).shown += WIKI_PAGE_SIZE;
            wikiRenderSection(def);
        });
    });
    // One delegated toggle handler for every section head (Champions included).
    document.getElementById('wikiSheet').addEventListener('click', function (ev) {
        var head = ev.target.closest('[data-wiki-toggle]');
        if (head) wikiToggleSection(head.getAttribute('data-wiki-toggle'));
    });
}

function wikiToggleSection(id) {
    var isChamp = id === 'champions';
    var body = document.getElementById(isChamp ? 'wikiSecChampionsBody' : 'wikiSecBody-' + id);
    var head = document.querySelector('[data-wiki-toggle="' + id + '"]');
    if (!body || !head) return;
    var opening = body.style.display === 'none';
    body.style.display = opening ? 'block' : 'none';
    head.setAttribute('aria-expanded', String(opening));
    var sec = head.closest('.wikiSection');
    if (sec) sec.classList.toggle('open', opening);
    if (opening && !isChamp) wikiLoadSection(wikiDefById(id));
}

function wikiLoadSection(def) {
    if (!def) return;
    var st = wikiSecSt(def.id);
    if (st.loaded || st.loading) return;
    st.loading = true;
    var s = document.createElement('script');
    s.src = 'scripties/wikiData/' + def.id + '.js?v=1';
    s.onload = function () {
        st.loading = false;
        st.loaded = true;
        wikiBuildSectionControls(def);
        wikiRenderSection(def);
    };
    s.onerror = function () {
        st.loading = false;
        var countEl = document.getElementById('wikiSecCount-' + def.id);
        if (countEl) countEl.textContent = 'Could not load this section\'s data.';
    };
    document.head.appendChild(s);
}

function wikiBuildSectionControls(def) {
    var data = (typeof WikiSecData !== 'undefined' && WikiSecData[def.id]) || [];
    var meta = document.getElementById('wikiSecMeta-' + def.id);
    if (meta) meta.textContent = data.length + ' entries';
    var facetHolder = document.getElementById('wikiSecFacets-' + def.id);
    if (!facetHolder) return;
    facetHolder.innerHTML = '';
    def.facets.forEach(function (facet) {
        var key = facet[0];
        var values = [];
        data.forEach(function (e) {
            var v = e.fac && e.fac[key];
            if (v && values.indexOf(v) < 0) values.push(v);
        });
        values.sort();
        if (values.length < 2) return;
        var sel = document.createElement('select');
        sel.id = 'wikiSecFacet-' + def.id + '-' + key;
        var all = document.createElement('option');
        all.value = ''; all.textContent = facet[1];
        sel.appendChild(all);
        values.forEach(function (v) {
            var o = document.createElement('option');
            o.value = v; o.textContent = v;
            sel.appendChild(o);
        });
        sel.addEventListener('change', function () {
            var st = wikiSecSt(def.id);
            st.fac[key] = this.value;
            st.shown = WIKI_PAGE_SIZE;
            wikiRenderSection(def);
        });
        facetHolder.appendChild(sel);
    });
}

function wikiFilteredEntries(def) {
    var st = wikiSecSt(def.id);
    var data = (typeof WikiSecData !== 'undefined' && WikiSecData[def.id]) || [];
    var out = [];
    data.forEach(function (e, idx) {
        for (var k in st.fac) {
            if (st.fac[k] && (!e.fac || e.fac[k] !== st.fac[k])) return;
        }
        if (st.search) {
            var hay = (e.n + ' ' + (e.sub || '') + ' ' + (e.chips || []).join(' ')).toLowerCase();
            if (hay.indexOf(st.search) < 0) return;
        }
        out.push([e, idx]);
    });
    return out;
}

function wikiEntryPortrait(e, cls) {
    if (e.img) {
        return '<img class="' + cls + '" loading="lazy" src="' + wikiEsc(e.img) + '" alt="" '
            + 'onerror="this.outerHTML=wikiInitialTile(\'' + wikiEsc(e.n).replace(/'/g, "\\'") + '\',\'' + cls + '\')">';
    }
    return wikiInitialTile(e.n, cls);
}

function wikiRenderSection(def) {
    var st = wikiSecSt(def.id);
    var grid = document.getElementById('wikiSecGrid-' + def.id);
    var countEl = document.getElementById('wikiSecCount-' + def.id);
    var moreBtn = document.getElementById('wikiSecMore-' + def.id);
    if (!grid) return;
    var filtered = wikiFilteredEntries(def);
    var html = '';
    filtered.slice(0, st.shown).forEach(function (pair) {
        var e = pair[0];
        html += '<div class="wikiChampCard" data-gidx="' + pair[1] + '">'
            + wikiEntryPortrait(e, 'wikiChampPortrait')
            + '<div class="wikiChampCardBody">'
            + '<div class="wikiChampName">' + wikiEsc(e.n) + '</div>'
            + (e.chips && e.chips.length ? '<div class="wikiChipRow">' + e.chips.map(function (c) {
                return '<span class="wikiChip">' + wikiEsc(c) + '</span>';
            }).join('') + '</div>' : '')
            + (e.sub ? '<div class="wikiChampSlot">' + wikiEsc(e.sub) + '</div>' : '')
            + '</div></div>';
    });
    grid.innerHTML = html || '<div class="wikiEmpty">No entries match those filters.</div>';
    var total = ((typeof WikiSecData !== 'undefined' && WikiSecData[def.id]) || []).length;
    if (countEl) countEl.textContent = filtered.length + ' of ' + total + ' entries';
    if (moreBtn) moreBtn.style.display = filtered.length > st.shown ? 'block' : 'none';
}

function wikiDetailBlockHtml(b) {
    var html = '<div class="wikiDetailSection"><h5>' + wikiEsc(b.h) + '</h5>';
    if (b.txt) html += '<div>' + wikiEsc(b.txt) + '</div>';
    if (b.list) {
        html += '<ul class="wikiDetailList">' + b.list.map(function (li) {
            return '<li>' + wikiEsc(li) + '</li>';
        }).join('') + '</ul>';
    }
    if (b.costs) {
        html += b.costs.map(function (c) {
            return '<div class="wikiCostRow">'
                + (c.i ? '<img class="wikiCostIcon" src="assets/Icons/' + wikiEsc(c.i) + '" alt="">' : '<span class="wikiCostIconSpacer"></span>')
                + '<span class="wikiCostName">' + wikiEsc(c.r) + '</span>'
                + '<span class="wikiCostVal">' + wikiFmt(c.v) + '</span></div>';
        }).join('');
    }
    if (b.tbl) {
        html += '<table class="wikiTable"><thead><tr>' + b.tbl.hd.map(function (h) {
            return '<th>' + wikiEsc(h) + '</th>';
        }).join('') + '</tr></thead><tbody>' + b.tbl.rows.map(function (row) {
            return '<tr>' + row.map(function (cell) { return '<td>' + wikiEsc(cell) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    }
    return html + '</div>';
}

function openWikiEntry(secId, gidx) {
    var data = (typeof WikiSecData !== 'undefined' && WikiSecData[secId]) || [];
    var e = data[gidx];
    if (!e) return;
    var detail = document.getElementById('wikiDetail');
    detail.innerHTML =
        '<button class="wikiDetailClose" onclick="closeWikiDetail()" aria-label="Close">✕</button>'
        + '<div class="wikiDetailHead">'
        + wikiEntryPortrait(e, 'wikiDetailPortrait')
        + '<div><div class="wikiDetailName">' + wikiEsc(e.n) + '</div>'
        + (e.chips && e.chips.length ? '<div class="wikiChipRow">' + e.chips.map(function (c) {
            return '<span class="wikiChip">' + wikiEsc(c) + '</span>';
        }).join('') + '</div>' : '')
        + (e.sub ? '<div class="wikiDetailPower">' + wikiEsc(e.sub) + '</div>' : '')
        + '</div></div>'
        + (e.det || []).map(wikiDetailBlockHtml).join('');
    detail.style.display = 'block';
    detail.scrollTop = 0;
}

function closeWikiDetail() {
    var detail = document.getElementById('wikiDetail');
    if (detail) detail.style.display = 'none';
}
