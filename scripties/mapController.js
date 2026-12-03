// Interactive world map — replaces the old static mining-map sheet.
// Data: developer-supplied world geometry (county outlines + land parcels),
// generated into lazy datasets by screenshot-tests/gen-map-data.mjs
// (scripties/mapData7.js / mapData3.js / mapData6.js). Datasets load on
// first open with the splash-guard pattern: a fired script onload is NOT
// proof the data arrived (the host's bot check can answer with an HTML
// splash), so the load only counts if the dataset global registered.
//
// Maps registry: add a map by generating its dataset and adding one entry
// to KM_MAPS. An entry with countiesFrom reuses another map's county layer
// (continent 6 is the same landmass template as continent 3 — identical
// county geometry, its own parcel layer).

var MapHome = { X: 1000, Y: 1000 }; // kept for kmSync/mainController compat (old map's home pin)

var KM_MAPS = [
    { id: 'continent7', label: 'Continent 7', file: 'scripties/mapData7.js?v=1', varName: 'KmMapData_continent7' },
    { id: 'continent3', label: 'New — Continent 3', file: 'scripties/mapData3.js?v=1', varName: 'KmMapData_continent3' },
    { id: 'continent6', label: 'Large — Continent 6', file: 'scripties/mapData6.js?v=1', varName: 'KmMapData_continent6', countiesFrom: 'continent3' },
];

var KM_PT_COLORS = {
    0: '#e6194B', 1: '#3cb44b', 2: '#ffe119', 3: '#4363d8', 4: '#f58231',
    5: '#911eb4', 7: '#42d4f4', 9: '#7a9a52', 11: '#f032e6', 12: '#bfef45',
    13: '#fabed4', 14: '#469990', 15: '#dcbeff', 16: '#9A6324', 17: '#fffac8',
    18: '#800000',
};
var KM_PT_FALLBACK = '#aaaaaa';
var KM_COUNTY_TINTS = ['#a8c48a', '#c4b280', '#96b4a0', '#bca478', '#acc478', '#ccc07c', '#a0b094', '#d8c896'];

var kmMapState = {
    built: false,
    currentId: 'continent7',
    datasets: {},        // id -> dataset object (counties resolved)
    loading: {},
    layers: { fills: true, borders: true, names: true, capitals: true, parcels: true, legend: true },
    view: { cx: 0, cy: 0, scale: 0.02 },
    fitted: false,
    renderCount: 0,
};

// ---------------------------------------------------------------------------
// Entry points (called from navigationLogic / sheet markup)
// ---------------------------------------------------------------------------
function initializeMapScreen() {
    $('#kmTopNav').hide();
    $('#mapTitle').hide();
    kmMapBuildChrome();
    kmMapEnsureDataset(kmMapState.currentId, function (ok) {
        if (!ok) { kmMapShowLoading('Could not load the map data — close and open the map again to retry.'); return; }
        kmMapHideLoading();
        kmMapBuildLegend();
        kmMapFitView();
        kmMapResize();
        kmMapRender();
    });
    // The sheet becomes visible right after this call; size on the next frame too.
    requestAnimationFrame(function () { kmMapResize(); kmMapRender(); });
}

function closeMapScreen() {
    $('#kmTopNav').show();
    $('#mapTitle').show();
    window.location.href = "./#tools";
}

// ---------------------------------------------------------------------------
// Chrome: map switcher + layer toggles + legend
// ---------------------------------------------------------------------------
function kmMapBuildChrome() {
    if (kmMapState.built) return;
    kmMapState.built = true;
    var sw = document.getElementById('mapSwitcher');
    sw.innerHTML = '';
    KM_MAPS.forEach(function (m) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'mapSwitchBtn' + (m.id === kmMapState.currentId ? ' active' : '');
        b.textContent = m.label;
        b.setAttribute('data-mapid', m.id);
        b.onclick = function () { kmMapSwitch(m.id); };
        sw.appendChild(b);
    });
    var bar = document.getElementById('mapLayerBar');
    bar.innerHTML = '';
    [['fills', 'County fills'], ['borders', 'Borders'], ['names', 'County names'],
     ['capitals', 'State capitals'], ['parcels', 'Parcels'], ['legend', 'Legend']
    ].forEach(function (pair) {
        var key = pair[0], label = pair[1];
        var lab = document.createElement('label');
        lab.className = 'mapLayerToggle';
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = kmMapState.layers[key];
        cb.setAttribute('data-layer', key);
        cb.onchange = function () {
            kmMapState.layers[key] = cb.checked;
            if (key === 'legend') kmMapApplyLegendVisibility();
            kmMapRender();
        };
        lab.appendChild(cb);
        lab.appendChild(document.createTextNode(' ' + label));
        bar.appendChild(lab);
    });
    kmMapWireCanvas();
}

function kmMapSwitch(id) {
    if (id === kmMapState.currentId && kmMapState.datasets[id]) return;
    kmMapState.currentId = id;
    document.querySelectorAll('.mapSwitchBtn').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-mapid') === id);
    });
    kmMapHideInfo();
    kmMapShowLoading('Loading map data…');
    kmMapEnsureDataset(id, function (ok) {
        if (!ok) { kmMapShowLoading('Could not load the map data — close and open the map again to retry.'); return; }
        kmMapHideLoading();
        kmMapBuildLegend();
        kmMapFitView();
        kmMapResize();
        kmMapRender();
    });
}

// ---------------------------------------------------------------------------
// Dataset loading (splash-guarded)
// ---------------------------------------------------------------------------
function kmMapRegistryEntry(id) { return KM_MAPS.find(function (m) { return m.id === id; }); }

function kmMapLoadScript(entry, done) {
    if (window[entry.varName]) { done(true); return; }
    if (kmMapState.loading[entry.id]) { // another call is loading it; wait for the global
        var iv = setInterval(function () {
            if (window[entry.varName]) { clearInterval(iv); done(true); }
        }, 100);
        setTimeout(function () { clearInterval(iv); if (!window[entry.varName]) done(false); }, 30000);
        return;
    }
    kmMapState.loading[entry.id] = true;
    var s = document.createElement('script');
    s.src = entry.file;
    s.onload = function () {
        kmMapState.loading[entry.id] = false;
        // A fired load event is NOT proof the dataset arrived: the host's bot
        // check can answer with an HTML splash page instead of the script.
        var d = window[entry.varName];
        done(!!(d && d.parcels && d.parcels.meta));
    };
    s.onerror = function () { kmMapState.loading[entry.id] = false; done(false); };
    document.head.appendChild(s);
}

function kmMapEnsureDataset(id, done) {
    if (kmMapState.datasets[id]) { done(true); return; }
    var entry = kmMapRegistryEntry(id);
    kmMapLoadScript(entry, function (ok) {
        if (!ok) { done(false); return; }
        var d = window[entry.varName];
        var finish = function () {
            kmMapPrepareDataset(id, d);
            kmMapState.datasets[id] = d;
            done(true);
        };
        if (d.counties) { finish(); return; }
        // County layer comes from another map's dataset (shared landmass).
        var srcEntry = kmMapRegistryEntry(d.countiesFrom || entry.countiesFrom);
        kmMapLoadScript(srcEntry, function (ok2) {
            if (!ok2) { done(false); return; }
            d.counties = window[srcEntry.varName].counties;
            finish();
        });
    });
}

// Per-county parcel stats + bboxes, computed once per dataset.
function kmMapPrepareDataset(id, d) {
    if (d._prepared) return;
    d._prepared = true;
    d.countyStats = d.counties.map(function () { return { total: 0, byPt: {} }; });
    var meta = d.parcels.meta;
    for (var i = 0; i < meta.length; i += 4) {
        var st = d.countyStats[meta[i + 3]];
        st.total++;
        st.byPt[meta[i + 2]] = (st.byPt[meta[i + 2]] || 0) + 1;
    }
    d.countyBbox = d.counties.map(function (c) {
        var mnx = 1e18, mny = 1e18, mxx = -1e18, mxy = -1e18;
        for (var j = 0; j < c.poly.length; j += 2) {
            if (c.poly[j] < mnx) mnx = c.poly[j]; if (c.poly[j] > mxx) mxx = c.poly[j];
            if (c.poly[j + 1] < mny) mny = c.poly[j + 1]; if (c.poly[j + 1] > mxy) mxy = c.poly[j + 1];
        }
        return [mnx, mny, mxx, mxy];
    });
    // Spatial hash of parcel pois (cell 300 world units) for tap hit-testing.
    d.parcelGrid = {};
    for (var k = 0; k < meta.length; k += 4) {
        var key = Math.floor(meta[k] / 300) + ',' + Math.floor(meta[k + 1] / 300);
        (d.parcelGrid[key] = d.parcelGrid[key] || []).push(k / 4);
    }
    d.ptCounts = {};
    for (var m = 2; m < meta.length; m += 4) d.ptCounts[meta[m]] = (d.ptCounts[meta[m]] || 0) + 1;
}

// ---------------------------------------------------------------------------
// View + rendering
// ---------------------------------------------------------------------------
function kmMapCanvas() { return document.getElementById('worldMapCanvas'); }

function kmMapResize() {
    var cv = kmMapCanvas(); if (!cv) return;
    var wrap = document.getElementById('mapCanvasWrap');
    var w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
}

function kmMapFitView() {
    var d = kmMapState.datasets[kmMapState.currentId]; if (!d) return;
    var wrap = document.getElementById('mapCanvasWrap');
    var w = wrap.clientWidth || 800;
    var h = wrap.clientHeight || 600;
    var bw = d.bounds[2] - d.bounds[0], bh = d.bounds[3] - d.bounds[1];
    kmMapState.view.cx = (d.bounds[0] + d.bounds[2]) / 2;
    kmMapState.view.cy = (d.bounds[1] + d.bounds[3]) / 2;
    kmMapState.view.scale = Math.min(w / bw, h / bh) * 0.98;
    kmMapState.fitted = true;
}

// World -> screen. World y grows north; screen y grows down (matches the
// developer-geometry reference render Matthew approved).
function kmMapWorldToScreen(wx, wy) {
    var cv = kmMapCanvas();
    var w = cv.clientWidth, h = cv.clientHeight, v = kmMapState.view;
    return [w / 2 + (wx - v.cx) * v.scale, h / 2 - (wy - v.cy) * v.scale];
}
function kmMapScreenToWorld(sx, sy) {
    var cv = kmMapCanvas();
    var w = cv.clientWidth, h = cv.clientHeight, v = kmMapState.view;
    return [v.cx + (sx - w / 2) / v.scale, v.cy - (sy - h / 2) / v.scale];
}

function kmMapCountyTint(i) { return KM_COUNTY_TINTS[i % KM_COUNTY_TINTS.length]; }

function kmMapRender() {
    var cv = kmMapCanvas(); if (!cv) return;
    var d = kmMapState.datasets[kmMapState.currentId]; if (!d) return;
    var dpr = window.devicePixelRatio || 1;
    var ctx = cv.getContext('2d');
    var w = cv.clientWidth, h = cv.clientHeight, v = kmMapState.view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#18345a';
    ctx.fillRect(0, 0, w, h);
    var L = kmMapState.layers;
    var toX = function (wx) { return w / 2 + (wx - v.cx) * v.scale; };
    var toY = function (wy) { return h / 2 - (wy - v.cy) * v.scale; };

    if (L.fills) {
        var byTint = {};
        d.counties.forEach(function (c, i) {
            var t = kmMapCountyTint(i);
            (byTint[t] = byTint[t] || []).push(c);
        });
        Object.keys(byTint).forEach(function (t) {
            ctx.beginPath();
            byTint[t].forEach(function (c) {
                for (var j = 0; j < c.poly.length; j += 2) {
                    var x = toX(c.poly[j]), y = toY(c.poly[j + 1]);
                    if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.closePath();
            });
            ctx.fillStyle = t; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
        });
    }

    if (L.parcels) {
        var meta = d.parcels.meta, corners = d.parcels.corners, starts = d.parcels.cornerStart;
        var byPt = {};
        for (var i = 0; i < meta.length; i += 4) {
            var pt = meta[i + 2];
            (byPt[pt] = byPt[pt] || []).push(i / 4);
        }
        Object.keys(byPt).forEach(function (ptKey) {
            ctx.beginPath();
            byPt[ptKey].forEach(function (pi) {
                var px = meta[pi * 4], py = meta[pi * 4 + 1];
                var s0 = starts[pi], s1 = starts[pi + 1];
                for (var k = s0; k < s1; k += 2) {
                    var x = toX(px + corners[k]), y = toY(py + corners[k + 1]);
                    if (k === s0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.closePath();
            });
            ctx.fillStyle = KM_PT_COLORS[ptKey] || KM_PT_FALLBACK;
            ctx.globalAlpha = ptKey === '9' ? 0.35 : 0.85;
            ctx.fill(); ctx.globalAlpha = 1;
        });
    }

    if (L.borders) {
        ctx.beginPath();
        d.counties.forEach(function (c) {
            for (var j = 0; j < c.poly.length; j += 2) {
                var x = toX(c.poly[j]), y = toY(c.poly[j + 1]);
                if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
        });
        ctx.strokeStyle = 'rgba(20,20,20,0.8)';
        ctx.lineWidth = Math.max(0.6, v.scale * 14);
        ctx.stroke();
    }

    // County names: only when they can be legible (a typical county is
    // ~2,500 world units wide; below ~0.028 px/unit labels turn to mush).
    if (L.names && v.scale > 0.028) {
        ctx.fillStyle = '#14213d';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '11px sans-serif';
        d.counties.forEach(function (c) {
            if (c.c && L.capitals) return; // capitals drawn emphasised below
            var p = kmMapWorldToScreen(c.poi[0], c.poi[1]);
            if (p[0] < -40 || p[0] > w + 40 || p[1] < -20 || p[1] > h + 20) return;
            ctx.fillText(c.n, p[0], p[1]);
        });
    }

    if (L.capitals) {
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        d.counties.forEach(function (c) {
            if (!c.c) return;
            var p = kmMapWorldToScreen(c.poi[0], c.poi[1]);
            if (p[0] < -60 || p[0] > w + 60 || p[1] < -20 || p[1] > h + 20) return;
            ctx.beginPath();
            ctx.arc(p[0], p[1], 5, 0, Math.PI * 2);
            ctx.fillStyle = '#d42a2a'; ctx.fill();
            ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
            ctx.font = 'bold 13px sans-serif';
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
            ctx.strokeText(c.n, p[0] + 9, p[1]);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(c.n, p[0] + 9, p[1]);
        });
    }
    kmMapState.renderCount++;
}

// ---------------------------------------------------------------------------
// Legend
// ---------------------------------------------------------------------------
function kmMapBuildLegend() {
    var el = document.getElementById('mapLegend'); if (!el) return;
    var d = kmMapState.datasets[kmMapState.currentId];
    if (!d) { el.innerHTML = ''; return; }
    var pts = Object.keys(d.ptCounts).map(Number).sort(function (a, b) { return a - b; });
    el.innerHTML = '<div class="mapLegendTitle">Parcel types</div>' + pts.map(function (pt) {
        var col = KM_PT_COLORS[pt] || KM_PT_FALLBACK;
        return '<div class="mapLegendRow"><span class="mapLegendSwatch" style="background:' + col + '"></span>'
            + 'Type ' + pt + ' — ' + d.ptCounts[pt].toLocaleString() + '</div>';
    }).join('');
    kmMapApplyLegendVisibility();
}
function kmMapApplyLegendVisibility() {
    var el = document.getElementById('mapLegend'); if (!el) return;
    el.style.display = kmMapState.layers.legend ? 'block' : 'none';
}

// ---------------------------------------------------------------------------
// Interaction: pan / zoom / pinch / tap
// ---------------------------------------------------------------------------
function kmMapWireCanvas() {
    var cv = kmMapCanvas();
    var pointers = {};
    var dragDist = 0, lastPinch = 0;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', function (e) {
        pointers[e.pointerId] = [e.offsetX, e.offsetY];
        dragDist = 0;
        cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', function (e) {
        if (!pointers[e.pointerId]) return;
        var prev = pointers[e.pointerId];
        pointers[e.pointerId] = [e.offsetX, e.offsetY];
        var ids = Object.keys(pointers);
        if (ids.length === 2) {
            var a = pointers[ids[0]], b = pointers[ids[1]];
            var dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
            if (lastPinch > 0) kmMapZoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dist / lastPinch);
            lastPinch = dist;
            dragDist += 10;
            return;
        }
        var dx = e.offsetX - prev[0], dy = e.offsetY - prev[1];
        dragDist += Math.abs(dx) + Math.abs(dy);
        if (dx || dy) {
            kmMapState.view.cx -= dx / kmMapState.view.scale;
            kmMapState.view.cy += dy / kmMapState.view.scale;
            kmMapRender();
        }
    });
    var endPointer = function (e) {
        var wasTap = dragDist < 6 && pointers[e.pointerId];
        delete pointers[e.pointerId];
        if (Object.keys(pointers).length < 2) lastPinch = 0;
        if (wasTap) kmMapHandleTap(e.offsetX, e.offsetY);
    };
    cv.addEventListener('pointerup', endPointer);
    cv.addEventListener('pointercancel', function (e) { delete pointers[e.pointerId]; lastPinch = 0; });
    cv.addEventListener('wheel', function (e) {
        e.preventDefault();
        kmMapZoomAt(e.offsetX, e.offsetY, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
    window.addEventListener('resize', function () { kmMapResize(); kmMapRender(); });
}

function kmMapZoomAt(sx, sy, factor) {
    var before = kmMapScreenToWorld(sx, sy);
    kmMapState.view.scale = Math.min(2.5, Math.max(0.002, kmMapState.view.scale * factor));
    var after = kmMapScreenToWorld(sx, sy);
    kmMapState.view.cx += before[0] - after[0];
    kmMapState.view.cy += before[1] - after[1];
    kmMapRender();
}

function kmMapHandleTap(sx, sy) {
    var d = kmMapState.datasets[kmMapState.currentId]; if (!d) return;
    var wpt = kmMapScreenToWorld(sx, sy);
    // Parcel hit wins when hexes are big enough to tap deliberately.
    if (kmMapState.layers.parcels && kmMapState.view.scale * 260 >= 13) {
        var pi = kmMapHitParcel(d, wpt[0], wpt[1]);
        if (pi >= 0) { kmMapShowParcelInfo(d, pi); return; }
    }
    var ci = kmMapHitCounty(d, wpt[0], wpt[1]);
    if (ci >= 0) kmMapShowCountyInfo(d, ci);
    else kmMapHideInfo();
}

function kmMapPointInPoly(wx, wy, flat) {
    var inside = false;
    for (var i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
        var xi = flat[i], yi = flat[i + 1], xj = flat[j], yj = flat[j + 1];
        if (((yi > wy) !== (yj > wy)) && (wx < (xj - xi) * (wy - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
}

function kmMapHitCounty(d, wx, wy) {
    for (var i = 0; i < d.counties.length; i++) {
        var bb = d.countyBbox[i];
        if (wx < bb[0] || wx > bb[2] || wy < bb[1] || wy > bb[3]) continue;
        if (kmMapPointInPoly(wx, wy, d.counties[i].poly)) return i;
    }
    return -1;
}

function kmMapHitParcel(d, wx, wy) {
    var meta = d.parcels.meta, corners = d.parcels.corners, starts = d.parcels.cornerStart;
    var cellX = Math.floor(wx / 300), cellY = Math.floor(wy / 300);
    var best = -1, bestDist = 1e18;
    for (var gx = cellX - 1; gx <= cellX + 1; gx++) for (var gy = cellY - 1; gy <= cellY + 1; gy++) {
        var list = d.parcelGrid[gx + ',' + gy]; if (!list) continue;
        for (var n = 0; n < list.length; n++) {
            var pi = list[n], px = meta[pi * 4], py = meta[pi * 4 + 1];
            var flat = [];
            for (var k = starts[pi]; k < starts[pi + 1]; k += 2) flat.push(px + corners[k], py + corners[k + 1]);
            if (kmMapPointInPoly(wx, wy, flat)) {
                var dd = (px - wx) * (px - wx) + (py - wy) * (py - wy);
                if (dd < bestDist) { bestDist = dd; best = pi; }
            }
        }
    }
    return best;
}

// ---------------------------------------------------------------------------
// Info panel
// ---------------------------------------------------------------------------
function kmMapShowCountyInfo(d, ci) {
    var c = d.counties[ci], st = d.countyStats[ci];
    var rows = Object.keys(st.byPt).map(Number).sort(function (a, b) { return a - b; }).map(function (pt) {
        var col = KM_PT_COLORS[pt] || KM_PT_FALLBACK;
        return '<div class="mapInfoRow"><span class="mapLegendSwatch" style="background:' + col + '"></span>Type ' + pt + ': ' + st.byPt[pt].toLocaleString() + '</div>';
    }).join('');
    kmMapShowInfo('<div class="mapInfoTitle">' + c.n + (c.c ? ' <span class="mapCapitalBadge">State capital</span>' : '')
        + '</div><div class="mapInfoRow">Parcels: ' + st.total.toLocaleString() + '</div>' + rows);
}
function kmMapShowParcelInfo(d, pi) {
    var meta = d.parcels.meta;
    var pt = meta[pi * 4 + 2], ci = meta[pi * 4 + 3];
    var col = KM_PT_COLORS[pt] || KM_PT_FALLBACK;
    kmMapShowInfo('<div class="mapInfoTitle"><span class="mapLegendSwatch" style="background:' + col + '"></span>Parcel — Type ' + pt + '</div>'
        + '<div class="mapInfoRow">County: ' + d.counties[ci].n + (d.counties[ci].c ? ' (state capital)' : '') + '</div>');
}
function kmMapShowInfo(html) {
    var p = document.getElementById('mapInfoPanel');
    p.innerHTML = html + '<button type="button" class="mapInfoClose" onclick="kmMapHideInfo()">X</button>';
    p.style.display = 'block';
}
function kmMapHideInfo() {
    var p = document.getElementById('mapInfoPanel');
    if (p) p.style.display = 'none';
}
function kmMapShowLoading(msg) {
    var el = document.getElementById('mapLoading');
    if (el) { el.textContent = msg; el.style.display = 'block'; }
}
function kmMapHideLoading() {
    var el = document.getElementById('mapLoading');
    if (el) el.style.display = 'none';
}

// Debug/testing handle (used by the kmh harness; harmless in production).
window.__kmMap = {
    state: kmMapState,
    switchMap: kmMapSwitch,
    worldToScreen: kmMapWorldToScreen,
    screenToWorld: kmMapScreenToWorld,
    hitCounty: kmMapHitCounty,
    render: kmMapRender,
};
