// baseDesignController.js - Base Design sheet (#base).
// Game numbers (city size, per-Keep-level building caps, footprints, garrison
// capacity, troop weights) come from scripties/baseDesignData.js, which is
// GENERATED from data/gamedata by screenshot-tests/gen-base-design-data.mjs.

let IsBaseDesignInitialized = false;

let canvas, ctx;
const logicalGridSize = 30;
let scale = 1;
let selectedBuildingType = null;

let mouseGridX = -999;
let mouseGridY = -999;
let needsRedraw = false;
let rafScheduled = false;
let wallCacheValid = false;
let cachedWallBuildings = [];
// number of empty grid cells to leave between tower and wall at each end
const WALL_END_GAP = 0; // set 0 so walls reach the connecting tower; increase to 1 to leave one-cell gap

// The player city is BD_CITY.width x BD_CITY.height cells (125 x 125). The
// drawing area is the city, grown only if an older save has buildings
// beyond it (the old sheet used a 200 x 200 area), so nothing is cut off.
let WORLD_COLS = BD_CITY.width;
let WORLD_ROWS = BD_CITY.height;
let WORLD_WIDTH = WORLD_COLS * logicalGridSize;
let WORLD_HEIGHT = WORLD_ROWS * logicalGridSize;
function updateWorldSize() {
    let cols = BD_CITY.width, rows = BD_CITY.height;
    for (const b of baseState.buildings || []) {
        cols = Math.max(cols, (b.x || 0) + (b.width || 0) + 2);
        rows = Math.max(rows, (b.y || 0) + (b.height || 0) + 2);
    }
    WORLD_COLS = cols; WORLD_ROWS = rows;
    WORLD_WIDTH = cols * logicalGridSize;
    WORLD_HEIGHT = rows * logicalGridSize;
}

// Building definitions: footprint, caps and garrison from BD_LINES (game
// data); door/rotation/wall behaviour is the sheet's own.
const BD_STYLE = {
    keep:           { short: 'Keep',     color: '#6d4bd8' },
    tower:          { short: 'Tower',    color: '#8e5bc4' },
    platform:       { short: 'Platform', color: '#6a3a9e' },
    defenceOutpost: { short: 'Outpost',  color: '#3f5fa8' },
    housing:        { short: 'Housing',  color: '#5d7a3a' },
    barracks:       { short: 'Barracks', color: '#a8483f' },
    range:          { short: 'Range',    color: '#a8483f' },
    stable:         { short: 'Stables',  color: '#a8483f' },
    seige:          { short: 'Siege',    color: '#b25c3a' },
    lair:           { short: 'Lair',     color: '#9c2f2c' },
    titan:          { short: 'Titans',   color: '#8a3b5c' },
    academy:        { short: 'Academy',  color: '#3d6f8c' },
    blacksmith:     { short: 'Smith',    color: '#56606b' },
    tavern:         { short: 'Tavern',   color: '#7a5a34' },
    temple:         { short: 'Temple',   color: '#a3862f' },
    farm:           { short: 'Farm',     color: '#4f7d4a' },
    fieldPlot:      { short: 'Plot',     color: '#6b8a3e' },
    sawmill:        { short: 'Sawmill',  color: '#6b5236' },
    stonemason:     { short: 'Mason',    color: '#6f6f6f' },
};
// Buildings the old sheet let you turn (4 door positions); towers have 9
// states (8 door positions + 8 = no door).
const BD_DOORS = { tower: 9, keep: 4, stable: 4, barracks: 4, range: 4, seige: 4, lair: 4 };
const BUILDING_TYPES = (() => {
    const out = {};
    for (const [key, l] of Object.entries(BD_LINES)) {
        const st = BD_STYLE[key] || { short: l.name, color: '#666' };
        out[key] = {
            id: l.name,
            name: l.name,
            short: st.short,
            color: st.color,
            category: l.category,
            size: { w: l.w, h: l.h },
            maxLevel: l.maxLevel,
            // how many the chosen Keep level allows (game: ct.plc max table)
            maxCount: (keepLevel) => {
                const k = Math.max(1, Math.min(l.caps.length, Number(keepLevel) || l.caps.length));
                return l.caps[k - 1];
            },
            unlockKeep: l.caps.findIndex(n => n > 0) + 1,
            garrison: l.garrison || null,
            garrisonClasses: l.garrisonClasses || [],
            champion: !!l.champion,
            canRotate: !!BD_DOORS[key],
            doorPositions: BD_DOORS[key] || 0,
        };
    }
    // Straight wall range between towers (edge-to-edge cells): the game's
    // city wallLength (35).
    out.tower.connectionRange = BD_CITY.wallLength;
    out.wall = {
        id: 'wall', name: 'Wall', short: 'Wall',
        color: '#777777',
        maxCount: () => Infinity,
        canRotate: false,
        doorPositions: 2 // 0 = open, 1 = gate closed
    };
    return out;
})();

function bdGarrisonCapacity(type, level) {
    const def = BUILDING_TYPES[type];
    if (!def || !def.garrison) return 0;
    const l = Math.max(1, Math.min(def.garrison.length, Number(level) || 1));
    return def.garrison[l - 1];
}

// Troops that may garrison a building type (game garrison filter).
function bdUnitsFor(type) {
    const def = BUILDING_TYPES[type];
    if (!def || !def.garrison) return [];
    const cls = def.garrisonClasses;
    return BD_UNITS.filter(u => cls.includes('any') || cls.includes(u.cls));
}

// Troop names used by the old sheet (wiki list) -> current game names.
const BD_OLD_UNIT_NAMES = {
    'Swordsmen': 'Trained Swordsmen', 'Archers': 'Trained Archers', 'Cavalry': 'Trained Cavalry',
    'Axemen': 'Trained Axemen', 'Crossbowmen': 'Trained Crossbowmen'
};
function bdUnit(name) {
    const n = BD_OLD_UNIT_NAMES[name] || name;
    return BD_UNITS.find(u => u.name === n) || null;
}

const BD_CLASS_LABEL = { infantry: 'Infantry', ranged: 'Ranged', mounted: 'Cavalry', any: 'Any troops' };

// Preview drawing style constants (single source of truth)
const PREVIEW_STYLE = {
    guideAlpha: 1,
    guideColor: 'rgba(0, 229, 255, 0.85)',
    guideDash: [8,6],
    guideCells: null, // if null, use tower connection range
    guideLineWidth: 2,
    connColorOpen: 'rgb(0, 255, 13)',
    connColorGate: 'rgb(0, 183, 255)',
    connLineWidth: 20,
    connGlow: 8
};
// Diagonal connection gap (edge-to-edge, per axis) in grid cells. The game
// data only gives wallLength 35 (used for straight walls). 42 is the range
// the sheet always had; it was meant for diagonals, not straight walls.
const TOWER_DIAG_GAP = 42;

// Helper: compute edge gaps between two buildings (grid cells)
function getBuildingGaps(b1, b2) {
    const cx1 = b1.x + b1.width / 2;
    const cy1 = b1.y + b1.height / 2;
    const cx2 = b2.x + b2.width / 2;
    const cy2 = b2.y + b2.height / 2;
    let gapX = Math.abs(cx2 - cx1) - (b1.width / 2 + b2.width / 2);
    let gapY = Math.abs(cy2 - cy1) - (b1.height / 2 + b2.height / 2);
    gapX = Math.max(0, gapX);
    gapY = Math.max(0, gapY);
    return { gapX, gapY, dist: Math.hypot(gapX, gapY) };
}

let currentEditingBuilding = null;
let currentEditingWall = null;
var baseState = {
    keepLevel: 40,
    buildings: [],
    // persistent overrides for cached/virtual walls: key -> state (0/1)
    wallOverrides: {}
}

// Autosave helpers: persist current `baseState` to localStorage and restore on init
function autosaveState() {
    try {
        // ensure view metadata is present so we can restore zoom/other view prefs
        baseState.view = baseState.view || {};
        baseState.view.scale = scale;
        localStorage.setItem('baseDesignState:auto', JSON.stringify(baseState));
        localStorage.setItem('baseDesignState:auto_ts', Date.now().toString());
    } catch (e) {
        console.error('autosave failed', e);
    }
}

function loadAutoStateIfPresent() {
    try {
        const s = localStorage.getItem('baseDesignState:auto');
        if (!s) return false;
        const parsed = JSON.parse(s);
        if (!parsed || !Array.isArray(parsed.buildings)) return false;
        baseState = parsed;
        bdNormalizeState();
        // restore view settings
        if (parsed.view && parsed.view.scale) {
            scale = parsed.view.scale;
            try { document.getElementById('zoomLevel').textContent = Math.round(scale * 100) + '%'; } catch (e) {}
            try { resizeCanvas(); } catch (e) {}
        }
        wallCacheValid = false;
        console.log('Restored autosave state (including view)');
        return true;
    } catch (e) {
        console.error('loadAutoStateIfPresent failed', e);
        return false;
    }
}
// Bring any saved state (autosave or a named save, possibly from the old
// sheet) up to date: Keep level, the Range's real 10x14 footprint, troop
// names, and the drawing area.
function bdNormalizeState() {
    baseState.buildings = Array.isArray(baseState.buildings) ? baseState.buildings : [];
    baseState.wallOverrides = baseState.wallOverrides || {};
    for (const k of Object.keys(baseState.wallOverrides)) {
        baseState.wallOverrides[k] = Number(baseState.wallOverrides[k]) || 0;
    }
    const keep = baseState.buildings.find(b => b.type === 'keep');
    let kl = Number(baseState.keepLevel) || (keep && Number(keep.level)) || BD_CITY.maxKeepLevel;
    baseState.keepLevel = Math.max(1, Math.min(BD_CITY.maxKeepLevel, kl));
    for (const b of baseState.buildings) {
        // old sheet drew the Range 10x15; the game footprint is 10x14
        if (b.type === 'range') {
            if (b.width === 10 && b.height === 15) b.height = 14;
            else if (b.width === 15 && b.height === 10) b.width = 14;
        }
        if (Array.isArray(b.units)) {
            b.units.forEach(u => { if (u && BD_OLD_UNIT_NAMES[u.name]) u.name = BD_OLD_UNIT_NAMES[u.name]; });
        }
    }
    updateWorldSize();
    wallCacheValid = false;
}

// Preload troop portraits (local art from assets/UnitPortraits)
const unitImages = {};

function preloadUnitImages() {
    BD_UNITS.forEach(u => {
        if (!u.portrait) return;
        const img = new Image();
        img.onload = () => { needsRedraw = true; scheduleRedraw(); };
        img.src = u.portrait;
        unitImages[u.name] = img;
    });
}

// Update cached walls based on current tower positions. Kept as a separate function
// so renderBase can call it only when needed.
function updateWallCache() {
    const towers = baseState.buildings.filter(b => b.type === 'tower');
    const desiredWalls = new Map();

    // Temporarily clear the existing cached walls while we compute the new desired walls.
    // Using the previous cache as blockers while computing a full recompute can cause
    // alternating/toggling states when multiple new walls interact. We'll rebuild the
    // cache from scratch and assign at the end.
    const _prevCachedWalls = cachedWallBuildings;
    cachedWallBuildings = [];

    for (let i = 0; i < towers.length; i++) {
        for (let j = i + 1; j < towers.length; j++) {
            const t1 = towers[i];
            const t2 = towers[j];

            const dx = t2.x - t1.x;
            const dy = t2.y - t1.y;
            const absDx = Math.abs(dx);
            const absDy = Math.abs(dy);

            if (!((absDx === 0 && absDy >= 1) || (absDy === 0 && absDx >= 1) || (absDx === absDy && absDx >= 1))) {
                continue;
            }

            // Use edge-to-edge gaps: for diagonal-aligned towers use TOWER_DIAG_GAP per-axis,
            // otherwise use the scalar connectionRange (euclidean gap).
            const gaps = getBuildingGaps(t1, t2);
            if (absDx === absDy) {
                if (Math.max(gaps.gapX, gaps.gapY) > TOWER_DIAG_GAP) continue;
            } else {
                if (gaps.dist > BUILDING_TYPES.tower.connectionRange) continue;
            }
            if (!isLineOfSightClearBetweenTowers(t1, t2)) continue;
            if (hasDoorBlocking(t1, t2) || hasDoorBlocking(t2, t1)) continue;

            let wallX, wallY, wallW, wallH, orient;
            let diagonalCells;
            const THICKNESS = 2;

            if (absDy === 0) { // Horizontal
                orient = 'horizontal';
                const left = dx > 0 ? t1 : t2;
                const right = dx > 0 ? t2 : t1;
                // start WALL_END_GAP cells after left tower, end WALL_END_GAP cells before right tower
                wallX = left.x + left.width + WALL_END_GAP;
                wallY = Math.round(
                    Math.min(left.y + (left.height - THICKNESS) / 2,
                        right.y + (right.height - THICKNESS) / 2)
                );
                wallW = (right.x - (left.x + left.width)) - (WALL_END_GAP * 2);
                wallH = THICKNESS;
                if (wallW < 1) continue;

                // If either tower's door faces the connection, block this wall
                if (hasDoorBlocking(left, right) || hasDoorBlocking(right, left)) continue;
            } else if (absDx === 0) { // Vertical
                orient = 'vertical';
                const top = dy > 0 ? t1 : t2;
                const bot = dy > 0 ? t2 : t1;
                // start WALL_END_GAP cells after top tower, end WALL_END_GAP cells before bottom tower
                wallY = top.y + top.height + WALL_END_GAP;
                wallX = Math.round(
                    Math.min(top.x + (top.width - THICKNESS) / 2,
                        bot.x + (bot.width - THICKNESS) / 2)
                );
                wallH = (bot.y - (top.y + top.height)) - (WALL_END_GAP * 2);
                wallW = THICKNESS;
                if (wallH < 1) continue;

                // If either tower's door faces the connection, block this wall
                if (hasDoorBlocking(top, bot) || hasDoorBlocking(bot, top)) continue;
            } else if (absDx === absDy) { // Diagonal
                orient = 'diagonal';
                // Test all corner-to-corner candidates and pick the closest valid diagonal
                const corners = (t) => [
                    { x: t.x, y: t.y },
                    { x: t.x + t.width - 1, y: t.y },
                    { x: t.x, y: t.y + t.height - 1 },
                    { x: t.x + t.width - 1, y: t.y + t.height - 1 }
                ];

                let best = null;
                const c1 = corners(t1);
                const c2 = corners(t2);
                for (const p1 of c1) {
                    for (const p2 of c2) {
                        const sx = p1.x;
                        const sy = p1.y;
                        const ex = p2.x;
                        const ey = p2.y;
                        const ddx = ex - sx;
                        const ddy = ey - sy;
                        if (Math.abs(ddx) !== Math.abs(ddy) || Math.abs(ddx) < 1) continue; // must be exact diagonal

                        const stepX = Math.sign(ddx);
                        const stepY = Math.sign(ddy);
                        // Start/end one cell outside the tower corners, then apply WALL_END_GAP
                        const sX = sx + stepX + WALL_END_GAP * stepX;
                        const sY = sy + stepY + WALL_END_GAP * stepY;
                        const eX = ex - stepX - WALL_END_GAP * stepX;
                        const eY = ey - stepY - WALL_END_GAP * stepY;
                        const steps = Math.abs(eX - sX);
                        if (steps < 0) continue;

                        const cells = [];
                        for (let s = 0; s <= steps; s++) {
                            const cx = sX + s * stepX;
                            const cy = sY + s * stepY;
                            // only center diagonal cell (1-cell-wide band)
                            cells.push({ x: cx, y: cy });
                        }

                        const unique = new Map();
                        for (const c of cells) unique.set(`${c.x},${c.y}`, c);
                        const finalCells = Array.from(unique.values());

                        // Collision check (ignore the two towers)
                        let blocked = false;
                        for (const b of baseState.buildings) {
                            if (b === t1 || b === t2) continue;
                            for (const c of finalCells) {
                                if (c.x >= b.x && c.x < b.x + b.width && c.y >= b.y && c.y < b.y + b.height) {
                                    blocked = true; break;
                                }
                            }
                            if (blocked) break;
                        }
                        // Also treat existing cached walls as blockers so walls block other walls.
                        // Allow a single-cell intersection (crossing) between diagonal and rect walls — only block if overlap > 1 cell.
                        if (!blocked && Array.isArray(cachedWallBuildings)) {
                            const isInsideEitherTower = (cell) => {
                                if (!cell) return false;
                                const in1 = (cell.x >= t1.x && cell.x < t1.x + t1.width && cell.y >= t1.y && cell.y < t1.y + t1.height);
                                const in2 = (cell.x >= t2.x && cell.x < t2.x + t2.width && cell.y >= t2.y && cell.y < t2.y + t2.height);
                                return in1 || in2;
                            };

                            for (const wb of cachedWallBuildings) {
                                if (!wb) continue;
                                if (wb.orient === 'diagonal' && Array.isArray(wb.cells)) {
                                    // count how many diagonal cells intersect our candidate diagonal
                                    let intersectCount = 0;
                                    for (const wc of wb.cells) {
                                        for (const c of finalCells) {
                                            // ignore intersections that occur inside either tower bounding box
                                            if (isInsideEitherTower(c) || isInsideEitherTower(wc)) continue;
                                            if (c.x === wc.x && c.y === wc.y) { intersectCount++; if (intersectCount > 1) break; }
                                        }
                                        if (intersectCount > 1) break;
                                    }
                                    if (intersectCount > 1) { blocked = true; }
                                } else {
                                    const wx = wb.x || 0;
                                    const wy = wb.y || 0;
                                    const ww = wb.width || 0;
                                    const wh = wb.height || 0;
                                    // count how many of our diagonal cells fall inside the rect
                                    let insideCount = 0;
                                    for (const c of finalCells) {
                                        if (isInsideEitherTower(c)) continue; // ignore cells inside the towers
                                        if (c.x >= wx && c.x < wx + ww && c.y >= wy && c.y < wy + wh) { insideCount++; if (insideCount > 1) break; }
                                    }
                                    if (insideCount > 1) blocked = true;
                                }
                                if (blocked) break;
                            }
                        }
                        // Also block if final diagonal cells would include the door-adjacent cell of either tower
                        const t1Door = getDoorAdjacentCell(t1);
                        const t2Door = getDoorAdjacentCell(t2);
                        if (t1Door) {
                            for (const c of finalCells) if (c.x === t1Door.x && c.y === t1Door.y) { blocked = true; break; }
                        }
                        if (!blocked && t2Door) {
                            for (const c of finalCells) if (c.x === t2Door.x && c.y === t2Door.y) { blocked = true; break; }
                        }

                        if (blocked || finalCells.length === 0) continue;

                        // Keep the shortest valid candidate
                        if (!best || finalCells.length < (best.finalCells ? best.finalCells.length : Infinity)) {
                            best = { sX, sY, eX, eY, steps, finalCells };
                        }
                    }
                }

                if (!best) continue; // no valid diagonal found

                const finalCells = best.finalCells;
                // Expand each diagonal center cell to include its orthogonal neighbors
                // (up/down/left/right) so diagonals visually occupy adjacent cells and
                // will conflict appropriately with other walls.
                const expandMap = new Map();
                for (const c of finalCells) {
                    const neighbors = [
                        `${c.x},${c.y}`,
                        `${c.x - 1},${c.y}`,
                        `${c.x + 1},${c.y}`,
                        `${c.x},${c.y - 1}`,
                        `${c.x},${c.y + 1}`
                    ];
                    for (const s of neighbors) {
                        if (!expandMap.has(s)) {
                            const [sx, sy] = s.split(',').map(n => parseInt(n, 10));
                            expandMap.set(s, { x: sx, y: sy });
                        }
                    }
                }
                const expandedCells = Array.from(expandMap.values());
                diagonalCells = expandedCells;
                const minX = Math.min(...expandedCells.map(c => c.x));
                const minY = Math.min(...expandedCells.map(c => c.y));
                const maxX = Math.max(...expandedCells.map(c => c.x));
                const maxY = Math.max(...expandedCells.map(c => c.y));
                wallX = minX;
                wallY = minY;
                wallW = maxX - minX + 1;
                wallH = maxY - minY + 1;
                const sortedCells = diagonalCells.slice().sort((a, b) => a.x - b.x || a.y - b.y);
                console.log('[updateWallCache] diagonal wall chosen (expanded):', { t1: `${t1.x},${t1.y}`, t2: `${t2.x},${t2.y}`, cells: sortedCells.map(c => `${c.x},${c.y}`) });
            } else {
                continue;
            }

            wallX = Math.round(wallX);
            wallY = Math.round(wallY);
            wallW = Math.round(wallW);
            wallH = Math.round(wallH);

            if (wallW < 1 || wallH < 1) continue;

            const state = getWallStateBetween(t1, t2);

            if (orient === 'diagonal' && Array.isArray(diagonalCells) && diagonalCells.length > 0) {
                // store cells for diagonal rendering
                // Use a signature-based key for diagonals so two different diagonals
                // that share the same bounding box don't overwrite each other.
                const sig = diagonalCells.slice().map(c => `${c.x},${c.y}`).sort().join('|');
                const diagKey = `diag:${sig}`;
                if (!desiredWalls.has(diagKey)) {
                    desiredWalls.set(diagKey, { key: diagKey, state, orient, t1, t2, x: wallX, y: wallY, width: wallW, height: wallH, cells: diagonalCells, sig });
                }
            } else {
                const key = `${wallX},${wallY},${wallW},${wallH}`;
                // Allow overlap with the two towers for placement check
                canPlaceBuilding._ignoreTowers = new Set([t1, t2]);
                const canPlace = canPlaceBuilding(wallX, wallY, 'wall', wallW, wallH);
                canPlaceBuilding._ignoreTowers = null;

                if (canPlace) {
                    // Also ensure this new wall doesn't overlap any existing cached wall
                    let overlapWithCached = false;
                    if (Array.isArray(cachedWallBuildings)) {
                        const isInsideEitherTower = (cell) => {
                            if (!cell) return false;
                            const in1 = (cell.x >= t1.x && cell.x < t1.x + t1.width && cell.y >= t1.y && cell.y < t1.y + t1.height);
                            const in2 = (cell.x >= t2.x && cell.x < t2.x + t2.width && cell.y >= t2.y && cell.y < t2.y + t2.height);
                            return in1 || in2;
                        };

                        for (const wb of cachedWallBuildings) {
                            if (!wb) continue;
                            if (wb.orient === 'diagonal' && Array.isArray(wb.cells)) {
                                for (const wc of wb.cells) {
                                    if (wc.x >= wallX && wc.x < wallX + wallW && wc.y >= wallY && wc.y < wallY + wallH) {
                                        if (!isInsideEitherTower(wc)) { overlapWithCached = true; break; }
                                    }
                                }
                            } else {
                                const wx = wb.x || 0;
                                const wy = wb.y || 0;
                                const ww = wb.width || 0;
                                const wh = wb.height || 0;
                                if (!(wx >= wallX + wallW || wx + ww <= wallX || wy >= wallY + wallH || wy + wh <= wallY)) {
                                    // compute intersection area and subtract any area that lies inside the two towers
                                    const ix1 = Math.max(wallX, wx);
                                    const iy1 = Math.max(wallY, wy);
                                    const ix2 = Math.min(wallX + wallW, wx + ww);
                                    const iy2 = Math.min(wallY + wallH, wy + wh);
                                    let interArea = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
                                    if (interArea > 0) {
                                        const overlapWithTower = (tx, ty, tw, th) => {
                                            const ox1 = Math.max(ix1, tx);
                                            const oy1 = Math.max(iy1, ty);
                                            const ox2 = Math.min(ix2, tx + tw);
                                            const oy2 = Math.min(iy2, ty + th);
                                            return Math.max(0, ox2 - ox1) * Math.max(0, oy2 - oy1);
                                        };
                                        interArea -= overlapWithTower(t1.x, t1.y, t1.width, t1.height);
                                        interArea -= overlapWithTower(t2.x, t2.y, t2.width, t2.height);
                                    }
                                    if (interArea > 0) overlapWithCached = true;
                                }
                            }
                            if (overlapWithCached) break;
                        }
                    }

                    if (!overlapWithCached) {
                        desiredWalls.set(key, { key, state, orient, t1, t2, x: wallX, y: wallY, width: wallW, height: wallH });
                    } else {
                        // If overlapWithCached was detected only because of a single-cell intersection
                        // (e.g. crossing diagonal), allow the wall — only block on multi-cell overlap.
                        // Recompute fine-grained check: count overlapping cached cells.
                        let overlapCells = 0;
                        if (Array.isArray(cachedWallBuildings)) {
                            for (const wb of cachedWallBuildings) {
                                if (!wb) continue;
                                if (wb.orient === 'diagonal' && Array.isArray(wb.cells)) {
                                    for (const wc of wb.cells) {
                                        // ignore cells that lie inside either tower
                                        const inT1 = (wc.x >= t1.x && wc.x < t1.x + t1.width && wc.y >= t1.y && wc.y < t1.y + t1.height);
                                        const inT2 = (wc.x >= t2.x && wc.x < t2.x + t2.width && wc.y >= t2.y && wc.y < t2.y + t2.height);
                                        if (inT1 || inT2) continue;
                                        if (wc.x >= wallX && wc.x < wallX + wallW && wc.y >= wallY && wc.y < wallY + wallH) { overlapCells++; if (overlapCells > 1) break; }
                                    }
                                } else {
                                    const wx = wb.x || 0;
                                    const wy = wb.y || 0;
                                    const ww = wb.width || 0;
                                    const wh = wb.height || 0;
                                    const ix1 = Math.max(wallX, wx);
                                    const iy1 = Math.max(wallY, wy);
                                    const ix2 = Math.min(wallX + wallW, wx + ww);
                                    const iy2 = Math.min(wallY + wallH, wy + wh);
                                    let area = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
                                    if (area > 0) {
                                        const overlapWithTower = (tx, ty, tw, th) => {
                                            const ox1 = Math.max(ix1, tx);
                                            const oy1 = Math.max(iy1, ty);
                                            const ox2 = Math.min(ix2, tx + tw);
                                            const oy2 = Math.min(iy2, ty + th);
                                            return Math.max(0, ox2 - ox1) * Math.max(0, oy2 - oy1);
                                        };
                                        area -= overlapWithTower(t1.x, t1.y, t1.width, t1.height);
                                        area -= overlapWithTower(t2.x, t2.y, t2.width, t2.height);
                                    }
                                    if (area > 1) { overlapCells = 2; }
                                }
                                if (overlapCells > 1) break;
                            }
                        }
                        if (overlapCells <= 1) {
                            desiredWalls.set(key, { key, state, orient, t1, t2, x: wallX, y: wallY, width: wallW, height: wallH });
                        }
                    }
                }
            }
        }
    }

    // Detect conflicts: if two desired walls would occupy the same grid cell,
    // invalidate all walls involved in that conflict (remove them from desiredWalls).
    const cellOwners = new Map();
    for (const [key, info] of desiredWalls.entries()) {
        if (info.orient === 'diagonal' && Array.isArray(info.cells)) {
            for (const c of info.cells) {
                const sig = `${c.x},${c.y}`;
                if (!cellOwners.has(sig)) cellOwners.set(sig, []);
                cellOwners.get(sig).push(key);
            }
        } else {
            const sx = info.x || 0;
            const sy = info.y || 0;
            const sw = info.width || 0;
            const sh = info.height || 0;
            for (let cx = sx; cx < sx + sw; cx++) {
                for (let cy = sy; cy < sy + sh; cy++) {
                    const sig = `${cx},${cy}`;
                    if (!cellOwners.has(sig)) cellOwners.set(sig, []);
                    cellOwners.get(sig).push(key);
                }
            }
        }
    }
    const conflictedKeys = new Set();
    for (const [sig, owners] of cellOwners.entries()) {
        if (owners.length > 1) {
            for (const k of owners) conflictedKeys.add(k);
        }
    }
    if (conflictedKeys.size > 0) {
        for (const k of conflictedKeys) desiredWalls.delete(k);
        console.log('[updateWallCache] removed conflicted desired walls:', Array.from(conflictedKeys));
    }

    // Apply any persisted overrides and produce cached wall objects with cacheKey
    cachedWallBuildings = Array.from(desiredWalls.entries()).map(([k, info]) => {
        // apply override if present
        if (baseState && baseState.wallOverrides && baseState.wallOverrides[k] !== undefined) {
            info.state = baseState.wallOverrides[k];
        }
        if (info.orient === 'diagonal' && info.cells) {
            return {
                cacheKey: k,
                type: 'wall',
                orient: 'diagonal',
                cells: info.cells,
                state: info.state
            };
        }
        return {
            cacheKey: k,
            type: 'wall',
            x: info.x,
            y: info.y,
            width: info.width,
            height: info.height,
            orient: info.orient,
            state: info.state,
            level: 1,
            units: []
        };
    });
    // Deduplicate diagonal cached walls by signature to avoid duplicates from different tower pairs
    const seenDiag = new Set();
    const deduped = [];
    for (const b of cachedWallBuildings) {
        if (b.orient === 'diagonal' && Array.isArray(b.cells)) {
            const sig = b.cells.slice().map(c => `${c.x},${c.y}`).sort().join('|');
            if (seenDiag.has(sig)) continue;
            seenDiag.add(sig);
            deduped.push(b);
        } else {
            deduped.push(b);
        }
    }
    cachedWallBuildings = deduped;
    // After building cached walls, ensure every fully-enclosed region has at least one gate
    try { ensureGatesForEnclosedRegions(); } catch (e) { console.error('ensureGatesForEnclosedRegions failed', e); }
    wallCacheValid = true;
    console.log('[updateWallCache] cachedWallBuildings:', cachedWallBuildings.map(b => {
        if (b.orient === 'diagonal') return { orient: 'diagonal', cells: b.cells ? b.cells.map(c => `${c.x},${c.y}`) : [] };
        return { orient: b.orient, x: b.x, y: b.y, w: b.width, h: b.height };
    }));
}

function drawWall(b) {
    ctx.globalAlpha = 0.9;
    if (b.orient === 'diagonal' && b.cells && b.cells.length) {
        // Draw each cell in the diagonal wall
        ctx.fillStyle = '#666666';
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 2 / scale;
        for (const c of b.cells) {
            const cx = c.x * logicalGridSize;
            const cy = c.y * logicalGridSize;
            ctx.fillRect(cx, cy, logicalGridSize, logicalGridSize);
            ctx.strokeRect(cx, cy, logicalGridSize, logicalGridSize);
        }

        if (b.state === 1) {
            // Draw gate as red block in center of bounding box of cells
            const xs = b.cells.map(c => c.x);
            const ys = b.cells.map(c => c.y);
            const minX = Math.min(...xs);
            const minY = Math.min(...ys);
            const maxX = Math.max(...xs);
            const maxY = Math.max(...ys);
            const gx = (minX + maxX) / 2 * logicalGridSize;
            const gy = (minY + maxY) / 2 * logicalGridSize;
            const gw = logicalGridSize * 2;
            const gh = logicalGridSize * 2;
            ctx.fillStyle = '#8b0000';
            ctx.fillRect(gx - gw / 2, gy - gh / 2, gw, gh);
            ctx.strokeStyle = '#550000';
            ctx.lineWidth = 2 / scale;
            ctx.strokeRect(gx - gw / 2, gy - gh / 2, gw, gh);
        }
    } else {
        const px = (b.x || 0) * logicalGridSize;
        const py = (b.y || 0) * logicalGridSize;
        const pw = (b.width || 0) * logicalGridSize;
        const ph = (b.height || 0) * logicalGridSize;

        ctx.fillStyle = '#666666';
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 2 / scale;
        ctx.strokeRect(px, py, pw, ph);

        if (b.state === 1) {
            const gateSizeGrids = 2;
            const gw = gateSizeGrids * logicalGridSize;
            const gh = gateSizeGrids * logicalGridSize;
            const gx = px + (pw - gw) / 2;
            const gy = py + (ph - gh) / 2;

            ctx.fillStyle = '#8b0000';
            ctx.fillRect(gx, gy, gw, gh);
            ctx.strokeStyle = '#550000';
            ctx.lineWidth = 2 / scale;
            ctx.strokeRect(gx, gy, gw, gh);
        }
    }
    ctx.globalAlpha = 1.0;
}

// Detect fully enclosed regions (cells not reachable from the world border) and ensure
// each region has at least one gate on its surrounding walls. If no surrounding wall
// has a gate, pick one and persist via baseState.wallOverrides (so it survives recompute).
function ensureGatesForEnclosedRegions() {
    // Rotate within the city square (or the grown area for older saves)
    const cols = WORLD_COLS;
    const rows = WORLD_ROWS;

    // grid helpers
    const idx = (x, y) => `${x},${y}`;
    const inBounds = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;

    // blocked map and mapping from blocked cell -> set of wall keys that occupy it
    const blocked = new Map();
    const wallsAtCell = new Map();

    // Mark building footprints (non-wall buildings) as blocked
    baseState.buildings.forEach((b, bi) => {
        if (b.type === 'wall') return; // handled below
        for (let x = b.x; x < b.x + b.width; x++) {
            for (let y = b.y; y < b.y + b.height; y++) {
                blocked.set(idx(x, y), true);
            }
        }
    });

    // Helper to mark wall cells and register wall key
    function markWallCell(x, y, wkey) {
        const k = idx(x, y);
        // record that this cell is occupied by this wall
        if (!wallsAtCell.has(k)) wallsAtCell.set(k, new Set());
        wallsAtCell.get(k).add(wkey);
    }

    // Process cached (virtual) walls
    (cachedWallBuildings || []).forEach(w => {
        const wkey = w.cacheKey || (`cached:${Math.random().toString(36).slice(2,9)}`);
        if (w.orient === 'diagonal' && Array.isArray(w.cells)) {
            // compute gate cells if state===1 (allow those cells passable)
            let gateCells = new Set();
            if (w.state === 1) {
                const mid = Math.floor(w.cells.length / 2);
                const c = w.cells[mid];
                gateCells.add(idx(c.x, c.y));
            }
            for (const c of w.cells) {
                const k = idx(c.x, c.y);
                if (!(w.state === 1 && gateCells.has(k))) {
                    blocked.set(k, true);
                }
                markWallCell(c.x, c.y, wkey);
            }
        } else {
            const wx = w.x || 0; const wy = w.y || 0; const ww = w.width || 0; const wh = w.height || 0;
            // compute gate cell for rect/axis-aligned walls
            let gateX = Math.floor(wx + ww / 2);
            let gateY = Math.floor(wy + wh / 2);
            const gateSet = new Set();
            if (w.state === 1) gateSet.add(idx(gateX, gateY));
            for (let x = wx; x < wx + ww; x++) {
                for (let y = wy; y < wy + wh; y++) {
                    const k = idx(x, y);
                    if (!(w.state === 1 && gateSet.has(k))) blocked.set(k, true);
                    markWallCell(x, y, wkey);
                }
            }
        }
    });

    // Process real (persisted) wall buildings in baseState
    baseState.buildings.forEach((b, bi) => {
        if (b.type !== 'wall') return;
        const wkey = `real:${bi}`;
        // gate cells for real walls
        if (b.orient === 'diagonal' && Array.isArray(b.cells)) {
            let gateCells = new Set();
            if (b.state === 1) {
                const mid = Math.floor(b.cells.length / 2);
                const c = b.cells[mid];
                gateCells.add(idx(c.x, c.y));
            }
            for (const c of b.cells) {
                const k = idx(c.x, c.y);
                if (!(b.state === 1 && gateCells.has(k))) blocked.set(k, true);
                if (!wallsAtCell.has(k)) wallsAtCell.set(k, new Set());
                wallsAtCell.get(k).add(wkey);
            }
        } else {
            const wx = b.x || 0; const wy = b.y || 0; const ww = b.width || 0; const wh = b.height || 0;
            let gateX = Math.floor(wx + ww / 2);
            let gateY = Math.floor(wy + wh / 2);
            const gateSet = new Set();
            if (b.state === 1) gateSet.add(idx(gateX, gateY));
            for (let x = wx; x < wx + ww; x++) {
                for (let y = wy; y < wy + wh; y++) {
                    const k = idx(x, y);
                    if (!(b.state === 1 && gateSet.has(k))) blocked.set(k, true);
                    if (!wallsAtCell.has(k)) wallsAtCell.set(k, new Set());
                    wallsAtCell.get(k).add(wkey);
                }
            }
        }
    });

    // Flood fill from border to find reachable cells
    const visited = new Set();
    const q = [];
    for (let x = 0; x < cols; x++) {
        for (const y of [0, rows - 1]) {
            const k = idx(x, y);
            if (!blocked.has(k) && !visited.has(k)) { visited.add(k); q.push([x, y]); }
        }
    }
    for (let y = 0; y < rows; y++) {
        for (const x of [0, cols - 1]) {
            const k = idx(x, y);
            if (!blocked.has(k) && !visited.has(k)) { visited.add(k); q.push([x, y]); }
        }
    }
    const nbors = [[1,0],[-1,0],[0,1],[0,-1]];
    while (q.length) {
        const [cx, cy] = q.shift();
        for (const d of nbors) {
            const nx = cx + d[0], ny = cy + d[1];
            if (!inBounds(nx, ny)) continue;
            const k = idx(nx, ny);
            if (blocked.has(k) || visited.has(k)) continue;
            visited.add(k); q.push([nx, ny]);
        }
    }

    // Any non-blocked cell not visited is enclosed; group into regions
    const processed = new Set();
    const regions = [];
    for (let x = 0; x < cols; x++) {
        for (let y = 0; y < rows; y++) {
            const k = idx(x, y);
            if (blocked.has(k) || visited.has(k) || processed.has(k)) continue;
            // BFS to collect region
            const regionCells = [];
            const rq = [[x,y]]; processed.add(k);
            while (rq.length) {
                const [cx, cy] = rq.shift();
                const ck = idx(cx, cy);
                regionCells.push([cx, cy]);
                for (const d of nbors) {
                    const nx = cx + d[0], ny = cy + d[1];
                    if (!inBounds(nx, ny)) continue;
                    const nk = idx(nx, ny);
                    if (blocked.has(nk) || visited.has(nk) || processed.has(nk)) continue;
                    processed.add(nk); rq.push([nx, ny]);
                }
            }
            regions.push(regionCells);
        }
    }

    if (regions.length === 0) return;

    // For each region, find adjacent wall keys
    let changed = false;
    const regionAdjWalls = [];
    for (const region of regions) {
        const adjWalls = new Set();
        for (const [cx, cy] of region) {
            for (const d of nbors) {
                const nx = cx + d[0], ny = cy + d[1];
                if (!inBounds(nx, ny)) continue;
                const nk = idx(nx, ny);
                if (wallsAtCell.has(nk)) {
                    for (const wkey of wallsAtCell.get(nk)) adjWalls.add(wkey);
                }
            }
        }
        regionAdjWalls.push(adjWalls);
    }

    // Group regions that share adjacent walls so we only add one gate per connected enclosure
    const visitedRegions = new Set();
    for (let i = 0; i < regionAdjWalls.length; i++) {
        if (visitedRegions.has(i)) continue;
        // component BFS
        const queue = [i];
        const comp = [];
        const compWalls = new Set();
        visitedRegions.add(i);
        while (queue.length) {
            const r = queue.shift();
            comp.push(r);
            for (const wkey of regionAdjWalls[r]) compWalls.add(wkey);
            for (let j = 0; j < regionAdjWalls.length; j++) {
                if (visitedRegions.has(j)) continue;
                // if j shares any wall key with r, join
                let shares = false;
                for (const wk of regionAdjWalls[j]) { if (regionAdjWalls[r].has(wk)) { shares = true; break; } }
                if (shares) { visitedRegions.add(j); queue.push(j); }
            }
        }

        if (compWalls.size === 0) continue;

        // Check if any adjacent wall in the component already has a gate
        let hasGate = false;
        let pickKey = null;
        for (const wkey of compWalls) {
            if (!wkey) continue;
            if (wkey.startsWith && wkey.startsWith('real:')) {
                const bi = parseInt(wkey.split(':')[1], 10);
                const bw = baseState.buildings[bi];
                if (bw && bw.state === 1) { hasGate = true; break; }
                if (!pickKey) pickKey = wkey;
            } else {
                if (baseState.wallOverrides && baseState.wallOverrides[wkey] === 1) { hasGate = true; break; }
                const cw = (cachedWallBuildings || []).find(x => x.cacheKey === wkey);
                if (cw && cw.state === 1) { hasGate = true; break; }
                if (!pickKey) pickKey = wkey;
            }
        }
        if (hasGate) continue;
        if (!pickKey) continue;

        // Apply a single gate for the whole component
        if (pickKey.startsWith && pickKey.startsWith('real:')) {
            const bi = parseInt(pickKey.split(':')[1], 10);
            const bw = baseState.buildings[bi];
            if (bw) { bw.state = 1; changed = true; }
        } else {
            baseState.wallOverrides = baseState.wallOverrides || {};
            baseState.wallOverrides[pickKey] = 1;
            const cw = (cachedWallBuildings || []).find(x => x.cacheKey === pickKey);
            if (cw) { cw.state = 1; }
            changed = true;
        }
    }

    if (changed) {
        wallCacheValid = false; // force recompute if needed
        autosaveState();
        renderBase();
    }
}

// ───────────────────────────────────────────────
// Initialization
// ───────────────────────────────────────────────

function initializeBaseScreen() {
    if (IsBaseDesignInitialized) return;

    canvas = document.getElementById('baseCanvas');
    if (!canvas) return console.error("Canvas not found");

    ctx = canvas.getContext('2d');
    if (!ctx) return console.error("No 2D context");

    preloadUnitImages();

    // Load autosave if present (restore state after refresh)
    let restored = false;
    try { restored = loadAutoStateIfPresent(); } catch (e) { console.error('load autosave failed', e); }
    if (!restored) bdNormalizeState();

    // Keep level picker: drives every building cap on the sheet
    const keepSel = document.getElementById('bdKeepLevel');
    if (keepSel) {
        keepSel.innerHTML = '';
        for (let k = 1; k <= BD_CITY.maxKeepLevel; k++) {
            const o = document.createElement('option');
            o.value = k; o.textContent = 'Keep ' + k;
            keepSel.appendChild(o);
        }
        keepSel.addEventListener('change', () => bdSetKeepLevel(parseInt(keepSel.value, 10)));
    }

    canvas.addEventListener('pointermove', onMouseMove);
    bdInstallDrag();
    canvas.addEventListener('mouseleave', onMouseLeave);
    canvas.addEventListener('click', onClick);

    // Zoom controls
    document.getElementById('zoomIn')?.addEventListener('click', () => zoom(1.25));
    document.getElementById('zoomOut')?.addEventListener('click', () => zoom(0.8));
    document.getElementById('resetZoom')?.addEventListener('click', bdFitToView);

    document.getElementById('adjustAllBtn')?.addEventListener('click', openAdjustAllPopup);

    // Save / Load / Clear
    document.getElementById('saveBase')?.addEventListener('click', saveBase);
    document.getElementById('loadBase')?.addEventListener('click', loadBase);
    document.getElementById('savedBasesBtn')?.addEventListener('click', openSavedBasesPopup);
    document.getElementById('clearBase')?.addEventListener('click', () => {
        if (confirm("Clear entire base?")) {
            baseState.buildings = [];
            baseState.wallOverrides = {};
            updateWorldSize();
            wallCacheValid = false;
            resizeCanvas();
            bdAfterStateChange();
            autosaveState();
        }
    });

    try { populateSavedBasesPopup(); } catch (e) { }

    // Popup controls
    document.getElementById('popupClose')?.addEventListener('click', closePopup);
    document.getElementById('popupOverlay')?.addEventListener('click', closePopup);
    document.getElementById('popupLevel')?.addEventListener('input', autoSavePopup);
    document.getElementById('popupUnitBtn')?.addEventListener('click', bdOpenTroopPicker);
    document.getElementById('popupCount')?.addEventListener('input', autoSavePopup);
    document.getElementById('popupFillBtn')?.addEventListener('click', bdFillGarrison);
    document.getElementById('popupRotateBtn')?.addEventListener('click', () => {
        rotatePopupBuilding();
        autoSavePopup();
    });
    document.getElementById('popupDelete')?.addEventListener('click', deleteCurrentBuilding);

    try { ensureDirectionalPads(); } catch (e) { console.error('ensure pads failed', e); }

    bdAfterStateChange();
    IsBaseDesignInitialized = true;

    // First visit (no saved zoom): fit the whole city on screen. Done after
    // the sheet is shown so the container has its real width.
    requestAnimationFrame(() => {
        if (!(baseState.view && baseState.view.scale)) bdFitToView();
        else resizeCanvas();
    });
}

// Zoom so the whole city fits the canvas box.
function bdFitToView() {
    const container = document.getElementById('canvasContainer');
    if (!container) return;
    // the box shrinks to the canvas, so measure the sheet it sits in
    const host = container.parentElement || container;
    const cs = getComputedStyle(host);
    const availW = Math.max(200, host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4);
    const availH = Math.max(200, Math.min(900, window.innerHeight * 0.72) - 4);
    scale = Math.max(0.05, Math.min(availW / WORLD_WIDTH, availH / WORLD_HEIGHT));
    document.getElementById('zoomLevel').textContent = Math.round(scale * 100) + '%';
    resizeCanvas();
    autosaveState();
}

function bdSetKeepLevel(level) {
    baseState.keepLevel = Math.max(1, Math.min(BD_CITY.maxKeepLevel, Number(level) || 1));
    const keep = baseState.buildings.find(b => b.type === 'keep');
    if (keep) keep.level = baseState.keepLevel;
    bdAfterStateChange();
    renderBase();
    autosaveState();
}

// Refresh everything outside the canvas that depends on the base: Keep
// picker, building palette (count / cap badges) and the summary.
function bdAfterStateChange() {
    const keepSel = document.getElementById('bdKeepLevel');
    if (keepSel) keepSel.value = String(baseState.keepLevel);
    renderPalette();
    renderSummary();
}

function bdCount(type) {
    return baseState.buildings.filter(b => b.type === type).length;
}

function renderPalette() {
    const pal = document.getElementById('bdPalette');
    if (!pal) return;
    pal.innerHTML = '';
    const kl = baseState.keepLevel;
    Object.keys(BUILDING_TYPES).forEach(type => {
        if (type === 'wall') return;
        const def = BUILDING_TYPES[type];
        const cap = def.maxCount(kl);
        const n = bdCount(type);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bdChip' + (selectedBuildingType === type ? ' selected' : '') +
            (cap === 0 ? ' locked' : n >= cap ? ' full' : '');
        btn.dataset.type = type;
        btn.title = cap === 0
            ? `${def.name} unlocks at Keep ${def.unlockKeep}`
            : `${def.name} (${def.size.w}x${def.size.h}): ${n} of ${cap} placed at Keep ${kl}`;
        const sw = document.createElement('span'); sw.className = 'bdChipSwatch'; sw.style.background = def.color;
        const nm = document.createElement('span'); nm.className = 'bdChipName'; nm.textContent = def.name;
        const ct = document.createElement('span'); ct.className = 'bdChipCount';
        ct.textContent = cap === 0 ? 'Keep ' + def.unlockKeep : `${n}/${cap}`;
        btn.append(sw, nm, ct);
        btn.addEventListener('click', () => setSelectedType(selectedBuildingType === type ? null : type));
        pal.appendChild(btn);
    });
    const hint = document.getElementById('bdPlaceHint');
    if (hint) {
        if (selectedBuildingType) {
            const d = BUILDING_TYPES[selectedBuildingType];
            hint.textContent = `Tap the map to place ${d.name} (${d.size.w}x${d.size.h}). Tap the chip again to stop.`;
            hint.classList.add('active');
        } else {
            hint.textContent = 'Pick a building to place it. Tap a building to edit it, or long-press and drag to move it.';
            hint.classList.remove('active');
        }
    }
}

function setSelectedType(type) {
    selectedBuildingType = type || null;
    renderPalette();
    needsRedraw = true;
    scheduleRedraw();
}

// Findings about the current base, checked against the game data.
function bdIssues() {
    const issues = [];
    const kl = baseState.keepLevel;
    Object.keys(BUILDING_TYPES).forEach(type => {
        if (type === 'wall') return;
        const def = BUILDING_TYPES[type];
        const n = bdCount(type);
        if (!n) return;
        const cap = def.maxCount(kl);
        if (cap === 0) issues.push(`${def.name} is not available until Keep ${def.unlockKeep}.`);
        else if (n > cap) issues.push(`${n} ${def.name} placed, Keep ${kl} allows ${cap}.`);
    });
    const outside = baseState.buildings.filter(b => b.x < 0 || b.y < 0 ||
        b.x + b.width > BD_CITY.width || b.y + b.height > BD_CITY.height).length;
    if (outside) issues.push(`${outside} building${outside > 1 ? 's are' : ' is'} outside the ${BD_CITY.width}x${BD_CITY.height} city. Use Adjust all to shift the layout.`);
    for (const b of baseState.buildings) {
        const def = BUILDING_TYPES[b.type];
        if (!def || !def.garrison || !b.units || !b.units.length) continue;
        const cap = bdGarrisonCapacity(b.type, b.level);
        const used = bdGarrisonUsed(b);
        if (used > cap) issues.push(`${def.name} Lv ${b.level || 1} holds ${used.toLocaleString()} weight of troops, capacity is ${cap.toLocaleString()}.`);
        const bad = b.units.filter(u => { const uu = bdUnit(u.name); return !uu || !bdUnitsFor(b.type).includes(uu); });
        if (bad.length) issues.push(`${def.name} cannot garrison ${bad.map(u => u.name).join(', ')}.`);
    }
    return issues;
}

function bdGarrisonUsed(b) {
    return (b.units || []).reduce((sum, u) => {
        const uu = bdUnit(u.name);
        return sum + (Number(u.count) || 0) * (uu ? uu.weight : 1);
    }, 0);
}

function renderSummary() {
    const el = document.getElementById('bdSummary');
    if (!el) return;
    let capTotal = 0, usedTotal = 0;
    for (const b of baseState.buildings) {
        const def = BUILDING_TYPES[b.type];
        if (!def || !def.garrison) continue;
        if (b.type === 'tower' && Number(b.state) === 8) continue; // no door, no troops
        capTotal += bdGarrisonCapacity(b.type, b.level);
        usedTotal += bdGarrisonUsed(b);
    }
    const towers = bdCount('tower');
    const towerCap = BUILDING_TYPES.tower.maxCount(baseState.keepLevel);
    const issues = bdIssues();
    el.innerHTML = '';
    const stats = document.createElement('div');
    stats.className = 'bdStats';
    const stat = (label, value) => {
        const d = document.createElement('div'); d.className = 'bdStat';
        const v = document.createElement('div'); v.className = 'bdStatValue'; v.textContent = value;
        const l = document.createElement('div'); l.className = 'bdStatLabel'; l.textContent = label;
        d.append(v, l); return d;
    };
    stats.append(
        stat('Buildings', String(baseState.buildings.length)),
        stat('Watchtowers', `${towers}/${towerCap}`),
        stat('Walls', String(cachedWallBuildings.length)),
        stat('Garrisoned', capTotal ? `${usedTotal.toLocaleString()} / ${capTotal.toLocaleString()}` : '0')
    );
    el.appendChild(stats);
    const list = document.createElement('ul');
    list.className = 'bdIssues' + (issues.length ? '' : ' ok');
    if (!issues.length) {
        const li = document.createElement('li');
        li.textContent = `Everything fits the game's limits for Keep ${baseState.keepLevel}.`;
        list.appendChild(li);
    } else {
        issues.forEach(t => { const li = document.createElement('li'); li.textContent = t; list.appendChild(li); });
    }
    el.appendChild(list);
}

// Create HTML for a directional pad. prefix is used to name the element ids (e.g. 'move' or 'adjust')
function createDirectionalPadHTML(prefix, stepId) {
    const upId = prefix + 'UpBtn';
    const leftId = prefix + 'LeftBtn';
    const rightId = prefix + 'RightBtn';
    const downId = prefix + 'DownBtn';
    const stepInputId = stepId || (prefix + 'Step');
    return `
        <div class="bdPad">
            <span></span>
            <button id="${upId}" type="button" class="bdBtn" aria-label="Up"><i class="bi bi-arrow-up"></i></button>
            <span></span>
            <button id="${leftId}" type="button" class="bdBtn" aria-label="Left"><i class="bi bi-arrow-left"></i></button>
            <input id="${stepInputId}" type="number" min="1" value="1" title="Cells per step" />
            <button id="${rightId}" type="button" class="bdBtn" aria-label="Right"><i class="bi bi-arrow-right"></i></button>
            <span></span>
            <button id="${downId}" type="button" class="bdBtn" aria-label="Down"><i class="bi bi-arrow-down"></i></button>
            <span></span>
        </div>
    `;
}

// Install directional pads for popup move and adjust-all popup and wire their events
function ensureDirectionalPads() {
    const mu = document.getElementById('moveUpBtn');
    if (mu && mu.parentNode) {
        const padContainer = mu.parentNode;
        padContainer.innerHTML = createDirectionalPadHTML('move', 'moveStep');
        document.getElementById('moveUpBtn').onclick = () => moveCurrentBuilding(0, -1);
        document.getElementById('moveDownBtn').onclick = () => moveCurrentBuilding(0, 1);
        document.getElementById('moveLeftBtn').onclick = () => moveCurrentBuilding(-1, 0);
        document.getElementById('moveRightBtn').onclick = () => moveCurrentBuilding(1, 0);
    }
    const au = document.getElementById('adjustUpBtn');
    if (au && au.parentNode) {
        const padContainer = au.parentNode;
        padContainer.innerHTML = createDirectionalPadHTML('adjust', 'adjustStep');
        document.getElementById('adjustUpBtn').onclick = () => shiftAllBuildings(0, -1);
        document.getElementById('adjustDownBtn').onclick = () => shiftAllBuildings(0, 1);
        document.getElementById('adjustLeftBtn').onclick = () => shiftAllBuildings(-1, 0);
        document.getElementById('adjustRightBtn').onclick = () => shiftAllBuildings(1, 0);
    }
}

// ───────────────────────────────────────────────
// Building popup
// ───────────────────────────────────────────────

// Troop picker: the Army screen's unit picker (openTemplateUnitPicker in
// armyTemplates.js), limited to the troop lines the building can hold.
let bdPopupUnit = '-';
const BD_CLASS_GLYPHS = {
    infantry: ['glyph-heatershield', 'glyph-coin'],
    ranged: ['glyph-triplearrows', 'glyph-arrows'],
    mounted: ['glyph-shield'],
};
function bdGlyphOf(unitName) {
    if (typeof ARMY_TROOP_TIER_NAMES === 'undefined') return null;
    for (const [cls, names] of Object.entries(ARMY_TROOP_TIER_NAMES)) {
        const i = names.indexOf(unitName);
        if (i >= 0) return { unitClass: cls, tier: i + 1 };
    }
    return null;
}
function bdOpenTroopPicker() {
    const b = currentEditingBuilding;
    const def = b && BUILDING_TYPES[b.type];
    if (!def || !def.garrison || typeof openTemplateUnitPicker !== 'function') return;
    const container = document.getElementById('champPickerContainer');
    if (!container) return;
    // The picker lives on the Army sheet; lift it to the page so it shows
    // here, above the building editor.
    if (container.parentElement !== document.body) document.body.appendChild(container);
    container.classList.add('bdPickerOnTop');
    const classes = [];
    bdUnitsFor(b.type).forEach(u => (BD_CLASS_GLYPHS[u.cls] || []).forEach(g => { if (!classes.includes(g)) classes.push(g); }));
    const allowed = { classes, champ: def.name };
    const current = bdGlyphOf(bdUnit(bdPopupUnit) ? bdUnit(bdPopupUnit).name : null);
    // the Army screen blocks its picker while viewing an ally's armies
    const prevMode = typeof ArmyView !== 'undefined' ? ArmyView.mode : null;
    if (prevMode) ArmyView.mode = 'mine';
    try {
        openTemplateUnitPicker(current, (classId, tier) => {
            container.classList.remove('bdPickerOnTop');
            const name = classId ? (ARMY_TROOP_TIER_NAMES[classId] || [])[tier - 1] : null;
            bdSetPopupUnit(name && bdUnit(name) ? name : '-');
            const input = document.getElementById('popupCount');
            if (bdPopupUnit !== '-' && input && !(parseInt(input.value, 10) > 0)) {
                bdFillGarrison();
                return;
            }
            autoSavePopup();
        }, allowed);
    } finally {
        if (prevMode) ArmyView.mode = prevMode;
    }
}
function bdSetPopupUnit(name) {
    bdPopupUnit = name || '-';
    const u = bdUnit(bdPopupUnit);
    const label = document.getElementById('popupUnitName');
    if (label) label.textContent = u ? u.name : 'Choose troops';
    updateUnitPreview(bdPopupUnit);
}

function updateUnitPreview(unitName) {
    const img = document.querySelector('.unitTypePreview');
    if (!img) return;
    const u = bdUnit(unitName);
    if (u && u.portrait) {
        img.src = u.portrait;
        img.style.visibility = 'visible';
    } else {
        img.src = 'assets/Images/empty_battalion.png';
        img.style.visibility = 'visible';
    }
}

function bdShowRow(id, visible) {
    const el = document.getElementById(id);
    if (el) el.style.display = visible ? '' : 'none';
}

function bdShowPopup(anchorBuilding) {
    const pop = document.getElementById('buildingPopup');
    const overlay = document.getElementById('popupOverlay');
    if (pop) pop.style.display = 'block';
    if (overlay) overlay.style.display = 'block';
    try { positionBuildingPopup(anchorBuilding); } catch (e) { console.error('position popup failed', e); }
}

function openPopup(building) {
    currentEditingBuilding = building;
    renderPopupFor(building);
    bdShowPopup(building);
}

function renderPopupFor(building) {
    if (!building) return;
    const def = BUILDING_TYPES[building.type] || {};
    const pop = document.getElementById('buildingPopup');
    if (pop) pop.dataset.mode = 'building';

    const titleEl = document.getElementById('popupTitle');
    if (titleEl) titleEl.textContent = def.name || building.type;
    const sub = document.getElementById('popupSubtitle');
    if (sub) sub.textContent = def.size ? `${def.size.w}x${def.size.h} cells` : '';

    const levelEl = document.getElementById('popupLevel');
    if (levelEl) {
        levelEl.max = def.maxLevel || 40;
        levelEl.value = building.level || 1;
    }
    const levelMax = document.getElementById('popupLevelMax');
    if (levelMax) levelMax.textContent = `of ${def.maxLevel || 40}`;

    bdShowRow('bdPopLevelRow', building.type !== 'wall');
    bdShowRow('bdPopDoorRow', !!def.canRotate);
    bdShowRow('bdPopGateRow', false);
    bdShowRow('bdPopMoveRow', true);
    bdShowRow('popupDelete', true);
    const stateEl = document.getElementById('popupState');
    if (stateEl) stateEl.textContent = bdDoorLabel(building);

    const hasGarrison = !!def.garrison;
    bdShowRow('bdPopGarrisonRow', hasGarrison);
    if (hasGarrison) {
        const input = document.getElementById('popupCount');
        const u = building.units && building.units[0];
        if (u && bdUnit(u.name)) {
            bdSetPopupUnit(bdUnit(u.name).name);
            if (input) input.value = u.count || 1;
        } else {
            bdSetPopupUnit('-');
            if (input) input.value = '';
        }
        const accepts = document.getElementById('popupAccepts');
        if (accepts) {
            const cls = def.garrisonClasses.map(c => BD_CLASS_LABEL[c] || c).join(', ');
            accepts.textContent = `Accepts: ${cls}${def.champion ? ' + 1 champion' : ''}`;
        }
    }
    updatePopupGarrison();
}

function bdDoorLabel(b) {
    const def = BUILDING_TYPES[b.type] || {};
    if (!def.canRotate) return '';
    const s = Number(b.state) || 0;
    if (b.type === 'tower') return s === 8 ? 'No door' : `Position ${s + 1} of 8`;
    return `Position ${s + 1} of ${def.doorPositions}`;
}

function positionBuildingPopup(building) {
    const pop = document.getElementById('buildingPopup');
    if (!pop) return;
    pop.style.transform = 'none';
    // Phones: a bottom sheet (CSS) is easier to use than a floating box.
    if (window.innerWidth < 600 || !canvas || !building) {
        pop.classList.add('bdSheet');
        pop.style.left = ''; pop.style.top = '';
        return;
    }
    pop.classList.remove('bdSheet');
    const canvasRect = canvas.getBoundingClientRect();
    const bx = canvasRect.left + ((building.x || 0) + (building.width || 0)) * logicalGridSize * scale + 12;
    const by = canvasRect.top + (building.y || 0) * logicalGridSize * scale;
    const pr = pop.getBoundingClientRect();
    const pad = 8;
    let left = bx, top = by;
    if (left + pr.width > window.innerWidth - pad) {
        left = canvasRect.left + (building.x || 0) * logicalGridSize * scale - pr.width - 12;
    }
    left = Math.max(pad, Math.min(left, window.innerWidth - pr.width - pad));
    top = Math.max(pad, Math.min(top, window.innerHeight - pr.height - pad));
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
}

// Share base canvas to Discord via configured webhook (captures current canvas image)
function printBase(key, targetWebhook, optionalMessage, optionalTitle) {
    // hide active popups/overlays while capturing
    const pop = document.getElementById('buildingPopup');
    const overlay = document.getElementById('popupOverlay');
    const prevPopDisplay = pop ? pop.style.display : null;
    const prevOverlayDisplay = overlay ? overlay.style.display : null;
    if (pop) pop.style.display = 'none';
    if (overlay) overlay.style.display = 'none';

    // ensure canvas exists
    if (typeof canvas === 'undefined' || !canvas) {
        alert('No canvas available to share');
        if (pop) pop.style.display = prevPopDisplay;
        if (overlay) overlay.style.display = prevOverlayDisplay;
        return;
    }

    // Call existing upload helper which converts the canvas to a blob, uploads to Imgur,
    // then calls the Discord webhook helper with the resulting image URL.
    try {
        upload(canvas, targetWebhook, optionalMessage || '', optionalTitle || 'Base Share');
    } catch (e) {
        console.error('Failed to share base canvas', e);
        alert('Failed to share base to Discord. See console for details.');
    } finally {
        // restore UI
        if (pop) pop.style.display = prevPopDisplay;
        if (overlay) overlay.style.display = prevOverlayDisplay;
    }
}

// Show share popup for base canvas and call printBase for selected webhook
function showShareBaseDiscord() {
    $('#shareDiscordPopup').show();
    var holder = document.getElementById('shareDiscordPopupHolder');
    var message = document.getElementById('optionalShareDiscordMessage');
    $(message).show();
    $(message).prev().show();
    message.value = "";
    document.getElementById('optionalShareDiscordTitle').value = "";
    holder.innerHTML = '';
    for (key in SavedDiscordWebHooks) {
        var thisConfig = document.createElement('button');
        thisConfig.classList = 'loadConfigArmyOption'
        thisConfig.innerText = 'Share to ' + key;
        thisConfig.setAttribute('data-source', key);
        thisConfig.onclick = (e) => {
            var source = e.target.getAttribute('data-source');
            var optionalMessage = document.getElementById('optionalShareDiscordMessage').value;
            var optionalTitle = document.getElementById('optionalShareDiscordTitle').value;
            printBase(null, SavedDiscordWebHooks[source], optionalMessage, optionalTitle);
            hideShareDiscordPopup();
        }
        holder.prepend(thisConfig);
    }
}

function closePopup() {
    currentEditingBuilding = null;
    currentEditingWall = null;
    document.getElementById('buildingPopup').style.display = 'none';
    document.getElementById('popupOverlay').style.display = 'none';
}

function deleteCurrentBuilding() {
    if (!currentEditingBuilding) return;
    if (!confirm('Delete this building?')) return;
    const idx = baseState.buildings.indexOf(currentEditingBuilding);
    if (idx >= 0) baseState.buildings.splice(idx, 1);
    wallCacheValid = false;
    renderBase();
    bdAfterStateChange();
    autosaveState();
    closePopup();
}

// Move the currently edited building by dx,dy grid cells multiplied by the move step
function moveCurrentBuilding(dx, dy) {
    if (!currentEditingBuilding) return;
    const step = Math.max(1, parseInt(document.getElementById('moveStep')?.value || '1', 10) || 1);
    const nx = currentEditingBuilding.x + dx * step;
    const ny = currentEditingBuilding.y + dy * step;

    const maxCols = WORLD_COLS;
    const maxRows = WORLD_ROWS;

    // Bounds check
    if (nx < 0 || ny < 0 || nx + currentEditingBuilding.width > maxCols || ny + currentEditingBuilding.height > maxRows) {
        alert('Move would put building out of bounds.');
        return;
    }

    // Simple collision check against other buildings
    function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    for (const b of baseState.buildings) {
        if (b === currentEditingBuilding) continue;
        if (overlaps(nx, ny, currentEditingBuilding.width, currentEditingBuilding.height, b.x, b.y, b.width, b.height)) {
            alert('Move would collide with another building.');
            return;
        }
    }

    // Apply move
    currentEditingBuilding.x = nx;
    currentEditingBuilding.y = ny;
    wallCacheValid = false;
    renderBase();
    renderSummary();
    autosaveState();
    // Keep popup in the same screen position when moving via popup controls
}

function shiftAllBuildings(dx, dy) {
    // Read step from adjust popup first, fall back to toolbar step if present
    const stepInput = document.getElementById('adjustStep') || document.getElementById('moveAllStep');
    const step = Math.max(1, parseInt(stepInput?.value || '1', 10) || 1);
    const shiftX = dx * step;
    const shiftY = dy * step;

    const maxCols = WORLD_COLS;
    const maxRows = WORLD_ROWS;

    // Validate bounds for all buildings
    for (const b of baseState.buildings) {
        const nx = b.x + shiftX;
        const ny = b.y + shiftY;
        if (nx < 0 || ny < 0 || nx + b.width > maxCols || ny + b.height > maxRows) {
            alert('Shift would move some buildings out of bounds; operation cancelled.');
            return;
        }
    }

    // Apply shift
    for (const b of baseState.buildings) {
        b.x += shiftX;
        b.y += shiftY;
    }
    wallCacheValid = false;
    renderBase();
    renderSummary();
    autosaveState();
}

function openAdjustAllPopup() {
    const pop = document.getElementById('adjustAllPopup');
    const overlay = document.getElementById('adjustAllOverlay');
    if (!pop) return;
    pop.style.display = 'block';
    overlay && (overlay.style.display = 'block');

    // wire buttons
    document.getElementById('adjustUpBtn')?.addEventListener('click', () => shiftAllBuildings(0, -1));
    document.getElementById('adjustDownBtn')?.addEventListener('click', () => shiftAllBuildings(0, 1));
    document.getElementById('adjustLeftBtn')?.addEventListener('click', () => shiftAllBuildings(-1, 0));
    document.getElementById('adjustRightBtn')?.addEventListener('click', () => shiftAllBuildings(1, 0));
    document.getElementById('rotateAllBtn')?.addEventListener('click', rotateAllBuildings);
    document.getElementById('adjustAllClose')?.addEventListener('click', closeAdjustAllPopup);
    document.getElementById('adjustAllOverlay')?.addEventListener('click', closeAdjustAllPopup);
}

function closeAdjustAllPopup() {
    const pop = document.getElementById('adjustAllPopup');
    const overlay = document.getElementById('adjustAllOverlay');
    if (pop) pop.style.display = 'none';
    if (overlay) overlay.style.display = 'none';
    // remove handlers to avoid duplicates next open
    document.getElementById('adjustUpBtn')?.replaceWith(document.getElementById('adjustUpBtn')?.cloneNode(true));
    document.getElementById('adjustDownBtn')?.replaceWith(document.getElementById('adjustDownBtn')?.cloneNode(true));
    document.getElementById('adjustLeftBtn')?.replaceWith(document.getElementById('adjustLeftBtn')?.cloneNode(true));
    document.getElementById('adjustRightBtn')?.replaceWith(document.getElementById('adjustRightBtn')?.cloneNode(true));
    document.getElementById('rotateAllBtn')?.replaceWith(document.getElementById('rotateAllBtn')?.cloneNode(true));
    document.getElementById('adjustAllClose')?.replaceWith(document.getElementById('adjustAllClose')?.cloneNode(true));
    document.getElementById('adjustAllOverlay')?.replaceWith(document.getElementById('adjustAllOverlay')?.cloneNode(true));
}

function rotateAllBuildings() {
    // Rotate 90 deg clockwise: newX = rows - (y + height), newY = x, newWidth = height, newHeight = width
    const cols = Math.floor(WORLD_WIDTH / logicalGridSize);
    const rows = Math.floor(WORLD_HEIGHT / logicalGridSize);

    const candidates = baseState.buildings.map(b => {
        return {
            b,
            nx: rows - (b.y + b.height),
            ny: b.x,
            nw: b.height,
            nh: b.width
        };
    });

    // Validate bounds and collisions
    for (const c of candidates) {
        if (c.nx < 0 || c.ny < 0 || c.nx + c.nw > cols || c.ny + c.nh > rows) {
            alert('Rotation would move some buildings out of bounds; operation cancelled.');
            return;
        }
    }

    // Check pairwise collisions
    for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
            const a = candidates[i];
            const b = candidates[j];
            if (a.nx < b.nx + b.nw && a.nx + a.nw > b.nx && a.ny < b.ny + b.nh && a.ny + a.nh > b.ny) {
                alert('Rotation would cause building overlap; operation cancelled.');
                return;
            }
        }
    }

    // Apply rotation
    for (const c of candidates) {
        c.b.x = c.nx;
        c.b.y = c.ny;
        c.b.width = c.nw;
        c.b.height = c.nh;
    }
    // Rotate door states for buildings that support rotation. A 90° CW turn
    // corresponds to a quarter-turn of the doorPositions cycle. For types
    // that have more granular door positions (e.g. 8), this will advance by
    // the appropriate number of steps (e.g. 2 for 8 -> 90°).
    for (const b of baseState.buildings) {
        const def = BUILDING_TYPES[b.type] || {};
        if (!def || !def.canRotate) continue;
        const positions = Number(def.doorPositions) || 1;
        // compute steps equivalent to 90 degrees
        const steps = Math.max(1, Math.round(positions / 4));
        let newState = ((Number(b.state) || 0) + steps) % positions;
        // (No special skipping here; rotate-all follows normal modular rotation)
        b.state = newState;
    }
    wallCacheValid = false;
    renderBase();
    renderSummary();
    autosaveState();
    closeAdjustAllPopup();
}

function autoSavePopup() {
    if (!currentEditingBuilding) return;
    const def = BUILDING_TYPES[currentEditingBuilding.type] || {};

    const levelEl = document.getElementById('popupLevel');
    const level = parseInt(levelEl.value, 10);
    if (!isNaN(level)) {
        currentEditingBuilding.level = Math.max(1, Math.min(def.maxLevel || 40, level));
        // The Keep's level is the base's Keep level (drives every cap)
        if (currentEditingBuilding.type === 'keep' && currentEditingBuilding.level !== baseState.keepLevel) {
            baseState.keepLevel = Math.min(BD_CITY.maxKeepLevel, currentEditingBuilding.level);
            bdAfterStateChange();
        }
    }

    if (def.garrison) {
        const unitName = bdPopupUnit;
        const count = parseInt(document.getElementById('popupCount').value, 10) || 0;
        if (unitName && unitName !== '-' && count > 0) {
            currentEditingBuilding.units = [{ name: unitName, count }];
        } else {
            currentEditingBuilding.units = [];
        }
    }

    updatePopupGarrison();
    renderBase();
    renderSummary();
    autosaveState();
}

// Fill the garrison with as many of the chosen troop as fit.
function bdFillGarrison() {
    if (!currentEditingBuilding) return;
    const u = bdUnit(bdPopupUnit);
    if (!u) return;
    const cap = bdGarrisonCapacity(currentEditingBuilding.type, currentEditingBuilding.level);
    document.getElementById('popupCount').value = Math.floor(cap / u.weight);
    autoSavePopup();
}

function rotatePopupBuilding() {
    if (!currentEditingBuilding) return;
    const def = BUILDING_TYPES[currentEditingBuilding.type];
    if (!def.canRotate) return;
    currentEditingBuilding.state = ((Number(currentEditingBuilding.state) || 0) + 1) % def.doorPositions;
    document.getElementById('popupState').textContent = bdDoorLabel(currentEditingBuilding);
    // rotating a tower can change door-facing cells — invalidate wall cache
    wallCacheValid = false;
    // a tower's door decides whether it can hold troops
    renderPopupFor(currentEditingBuilding);
    renderBase();
    autosaveState();
}

function updatePopupGarrison() {
    const b = currentEditingBuilding;
    if (!b) return;
    const def = BUILDING_TYPES[b.type] || {};
    if (!def.garrison) return;
    const doorless = b.type === 'tower' && Number(b.state) === 8;
    bdShowRow('popupGarrisonWarning', doorless);
    bdShowRow('bdPopTroops', !doorless);
    const cap = bdGarrisonCapacity(b.type, b.level);
    const used = doorless ? 0 : bdGarrisonUsed(b);
    const capEl = document.getElementById('popupGarrison');
    if (capEl) capEl.textContent = doorless ? 'No door, no troops' : `${used.toLocaleString()} / ${cap.toLocaleString()} weight`;
    const bar = document.getElementById('popupGarrisonBar');
    if (bar) {
        const pct = cap ? Math.min(100, used / cap * 100) : 0;
        bar.style.width = pct + '%';
        bar.classList.toggle('over', used > cap);
    }
    const note = document.getElementById('popupGarrisonNote');
    if (note) {
        const u = bdUnit(b.units && b.units[0] && b.units[0].name);
        note.textContent = used > cap
            ? `Over capacity by ${(used - cap).toLocaleString()}.`
            : u ? `Room for ${Math.floor((cap - used) / u.weight).toLocaleString()} more ${u.name}.` : `Base capacity at level ${b.level || 1}, before research bonuses.`;
        note.classList.toggle('over', used > cap);
    }
}

// ───────────────────────────────────────────────
// Drawing & logic
// ───────────────────────────────────────────────

let canvasDpr = 1;
function resizeCanvas() {
    const container = document.getElementById('canvasContainer');
    if (!container) return;

    // Back the canvas at the screen's pixel ratio so text and lines stay
    // sharp on phones, capped so a deep zoom never makes a giant canvas.
    const cssW = WORLD_WIDTH * scale, cssH = WORLD_HEIGHT * scale;
    canvasDpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 8192 / Math.max(cssW, cssH)));
    canvas.width = Math.round(cssW * canvasDpr);
    canvas.height = Math.round(cssH * canvasDpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    renderBase();
}

function zoom(factor) {
    scale *= factor;
    // Allow zooming out until the entire canvas width fits the container.
    // Compute a dynamic minimum scale based on the canvas container width.
    let minScale = 0.01; // safe fallback
    try {
        const container = document.getElementById('canvasContainer');
        if (container) {
            const host = container.parentElement || container;
            minScale = Math.min(1, (host.clientWidth - 24) / WORLD_WIDTH, (Math.min(900, window.innerHeight * 0.72) - 4) / WORLD_HEIGHT);
        }
    } catch (e) { /* ignore */ }
    scale = Math.max(minScale, Math.min(scale, 4));
    document.getElementById('zoomLevel').textContent = Math.round(scale * 100) + '%';
    resizeCanvas();
    autosaveState();
}

function scheduleRedraw() {
    if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(() => {
            rafScheduled = false;
            if (needsRedraw) {
                needsRedraw = false;
                renderBase();
            }
        });
    }
}

function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const pixelX = e.clientX - rect.left;
    const pixelY = e.clientY - rect.top;

    const logicalX = pixelX / scale;
    const logicalY = pixelY / scale;

    const gx = Math.floor(logicalX / logicalGridSize);
    const gy = Math.floor(logicalY / logicalGridSize);

    if (gx !== mouseGridX || gy !== mouseGridY) {
        mouseGridX = gx;
        mouseGridY = gy;
        needsRedraw = true;
        scheduleRedraw();
    }
}

function onMouseLeave() {
    mouseGridX = -999;
    mouseGridY = -999;
    needsRedraw = true;
    scheduleRedraw();
}

// ───────────────────────────────────────────────
// Drag to move: long-press a building (touch) or press and drag it (mouse)
// ───────────────────────────────────────────────
let bdDrag = null;          // active drag
let bdPress = null;         // pending long-press
let bdSuppressClick = false;
const BD_LONG_PRESS_MS = 400;

function bdGridFromClient(cx, cy) {
    const r = canvas.getBoundingClientRect();
    return { gx: (cx - r.left) / scale / logicalGridSize, gy: (cy - r.top) / scale / logicalGridSize };
}
function bdBuildingAt(gx, gy) {
    const x = Math.floor(gx), y = Math.floor(gy);
    for (let i = baseState.buildings.length - 1; i >= 0; i--) {
        const b = baseState.buildings[i];
        if (b.type === 'wall') continue;
        if (x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height) return b;
    }
    return null;
}
function bdFits(b, x, y) {
    if (x < 0 || y < 0 || x + b.width > BD_CITY.width || y + b.height > BD_CITY.height) return false;
    for (const o of baseState.buildings) {
        if (o === b || o.type === 'wall') continue;
        if (x < o.x + o.width && x + b.width > o.x && y < o.y + o.height && y + b.height > o.y) return false;
    }
    return true;
}
function bdStartDrag(b, g) {
    bdDrag = { b, offX: g.gx - b.x, offY: g.gy - b.y, origX: b.x, origY: b.y, valid: true };
    bdPress = null;
    if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) { } }
    renderBase();
}
function bdMoveDrag(cx, cy) {
    if (!bdDrag) return;
    const g = bdGridFromClient(cx, cy);
    const b = bdDrag.b;
    const nx = Math.max(0, Math.min(BD_CITY.width - b.width, Math.round(g.gx - bdDrag.offX)));
    const ny = Math.max(0, Math.min(BD_CITY.height - b.height, Math.round(g.gy - bdDrag.offY)));
    if (nx === b.x && ny === b.y) return;
    b.x = nx; b.y = ny;
    bdDrag.valid = bdFits(b, nx, ny);
    wallCacheValid = false;
    needsRedraw = true;
    scheduleRedraw();
}
function bdEndDrag(cancel) {
    if (!bdDrag) return;
    const d = bdDrag;
    bdDrag = null;
    if (cancel || !d.valid) { d.b.x = d.origX; d.b.y = d.origY; }
    bdSuppressClick = true;
    setTimeout(() => { bdSuppressClick = false; }, 350);
    wallCacheValid = false;
    renderBase();
    renderSummary();
    if (d.b.x !== d.origX || d.b.y !== d.origY) autosaveState();
}
function bdInstallDrag() {
    canvas.addEventListener('contextmenu', e => { if (bdPress || bdDrag) e.preventDefault(); });
    // Touch: long-press, then drag. touchmove is non-passive so the page
    // doesn't scroll while a building is being dragged.
    canvas.addEventListener('touchstart', e => {
        if (e.touches.length !== 1 || selectedBuildingType) { bdPress = null; return; }
        const t = e.touches[0];
        const g = bdGridFromClient(t.clientX, t.clientY);
        const b = bdBuildingAt(g.gx, g.gy);
        if (!b) return;
        bdPress = { b, x: t.clientX, y: t.clientY, timer: setTimeout(() => { if (bdPress && bdPress.b === b) bdStartDrag(b, bdGridFromClient(bdPress.x, bdPress.y)); }, BD_LONG_PRESS_MS) };
    }, { passive: true });
    canvas.addEventListener('touchmove', e => {
        const t = e.touches[0];
        if (bdDrag) { e.preventDefault(); bdMoveDrag(t.clientX, t.clientY); return; }
        if (bdPress && Math.hypot(t.clientX - bdPress.x, t.clientY - bdPress.y) > 8) { clearTimeout(bdPress.timer); bdPress = null; }
    }, { passive: false });
    const touchEnd = (cancel) => () => {
        if (bdPress) { clearTimeout(bdPress.timer); bdPress = null; }
        if (bdDrag) bdEndDrag(cancel);
    };
    canvas.addEventListener('touchend', touchEnd(false));
    canvas.addEventListener('touchcancel', touchEnd(true));
    // Mouse: press on a building and move to drag it.
    canvas.addEventListener('mousedown', e => {
        if (e.button !== 0 || selectedBuildingType) return;
        if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
        const g = bdGridFromClient(e.clientX, e.clientY);
        const b = bdBuildingAt(g.gx, g.gy);
        if (b) bdPress = { b, x: e.clientX, y: e.clientY, mouse: true };
    });
    window.addEventListener('mousemove', e => {
        if (bdDrag) { bdMoveDrag(e.clientX, e.clientY); return; }
        if (bdPress && bdPress.mouse && Math.hypot(e.clientX - bdPress.x, e.clientY - bdPress.y) > 4) {
            bdStartDrag(bdPress.b, bdGridFromClient(bdPress.x, bdPress.y));
            bdMoveDrag(e.clientX, e.clientY);
        }
    });
    window.addEventListener('mouseup', () => {
        if (bdPress && bdPress.mouse) bdPress = null;
        if (bdDrag) bdEndDrag(false);
    });
}

function onClick(e) {
    if (bdSuppressClick) { bdSuppressClick = false; return; }
    // Use the tap/click position itself (touch screens may not send a
    // pointer move first).
    if (e && typeof e.clientX === 'number') {
        const rect = canvas.getBoundingClientRect();
        mouseGridX = Math.floor((e.clientX - rect.left) / scale / logicalGridSize);
        mouseGridY = Math.floor((e.clientY - rect.top) / scale / logicalGridSize);
    }

    if (selectedBuildingType) {
        const canPlace = canPlaceBuilding(mouseGridX, mouseGridY, selectedBuildingType);
        if (canPlace) {
            const lvl = selectedBuildingType === 'keep' ? baseState.keepLevel : 1;
            placeBuilding(selectedBuildingType, mouseGridX, mouseGridY, 0, 0, lvl);
            // Stop placing once the cap for this Keep level is reached
            const d = BUILDING_TYPES[selectedBuildingType];
            if (bdCount(selectedBuildingType) >= d.maxCount(baseState.keepLevel)) selectedBuildingType = null;
            renderBase();
            bdAfterStateChange();
            return;
        }

        // If placement is invalid but the click is on an existing building,
        // cancel selection and act on that building as if no type was selected.
        for (let b of baseState.buildings) {
            if (mouseGridX >= b.x && mouseGridX < b.x + b.width &&
                mouseGridY >= b.y && mouseGridY < b.y + b.height) {
                // Deselect the building tool
                setSelectedType(null);
                // Perform normal click action on the building
                if (b.type === 'wall') {
                    b.state = (b.state === 1) ? 0 : 1;
                    autosaveState();
                    try { ensureGatesForEnclosedRegions(); } catch (e) { console.error('ensure after toggle failed', e); }
                    renderBase();
                    return;
                } else {
                    openPopup(b);
                    return;
                }
            }
        }

        // Otherwise, simply cancel selection and ignore the click
        setSelectedType(null);
        return;
    }

    for (let b of baseState.buildings) {
        if (mouseGridX >= b.x && mouseGridX < b.x + b.width &&
            mouseGridY >= b.y && mouseGridY < b.y + b.height) {
            if (b.type === 'wall') {
                b.state = (b.state === 1) ? 0 : 1;
                autosaveState();
                try { ensureGatesForEnclosedRegions(); } catch (e) { console.error('ensure after toggle failed', e); }
                renderBase();
                return;
            } else {
                openPopup(b);
                return;
            }
        }
    }

    // If click didn't hit a placed building, check cached (virtual) walls
    if (Array.isArray(cachedWallBuildings)) {
        for (const wb of cachedWallBuildings) {
            if (!wb) continue;
            if (wb.orient === 'diagonal' && Array.isArray(wb.cells)) {
                for (const c of wb.cells) {
                    if (c.x === mouseGridX && c.y === mouseGridY) {
                        // open wall popup for this cached wall
                        openWallPopup(wb);
                        return;
                    }
                }
            } else {
                const wx = wb.x || 0;
                const wy = wb.y || 0;
                const ww = wb.width || 0;
                const wh = wb.height || 0;
                if (mouseGridX >= wx && mouseGridX < wx + ww && mouseGridY >= wy && mouseGridY < wy + wh) {
                    openWallPopup(wb);
                    return;
                }
            }
        }
    }
}

// Popup for a wall between two towers: switch it between wall and gate.
function openWallPopup(wall) {
    if (!wall) return;
    currentEditingBuilding = null;
    currentEditingWall = wall;
    const pop = document.getElementById('buildingPopup');
    if (!pop) return;
    pop.dataset.mode = 'wall';
    ['bdPopLevelRow', 'bdPopDoorRow', 'bdPopGarrisonRow', 'bdPopMoveRow', 'popupDelete'].forEach(id => bdShowRow(id, false));
    bdShowRow('bdPopGateRow', true);
    const sub = document.getElementById('popupSubtitle');
    if (sub) sub.textContent = 'Between two watchtowers';
    const paint = () => {
        document.getElementById('popupTitle').textContent = wall.state === 1 ? 'Gate' : 'Wall';
        const btn = document.getElementById('popupToggleGate');
        if (btn) btn.textContent = wall.state === 1 ? 'Make it a wall' : 'Make it a gate';
    };
    paint();
    const btn = document.getElementById('popupToggleGate');
    if (btn) btn.onclick = () => {
        wall.state = (wall.state === 1) ? 0 : 1;
        // cached walls persist through wallOverrides; placed walls update baseState
        if (wall.cacheKey) {
            baseState.wallOverrides = baseState.wallOverrides || {};
            baseState.wallOverrides[wall.cacheKey] = wall.state;
        } else {
            for (const bw of baseState.buildings) {
                if (!bw || bw.type !== 'wall') continue;
                if (bw.orient === 'diagonal' && Array.isArray(bw.cells) && Array.isArray(wall.cells)) {
                    const sigA = bw.cells.map(c => `${c.x},${c.y}`).sort().join('|');
                    const sigB = wall.cells.map(c => `${c.x},${c.y}`).sort().join('|');
                    if (sigA === sigB) { bw.state = wall.state; break; }
                } else if (bw.x === wall.x && bw.y === wall.y && bw.width === wall.width && bw.height === wall.height) {
                    bw.state = wall.state; break;
                }
            }
        }
        autosaveState();
        try { ensureGatesForEnclosedRegions(); } catch (e) { console.error('ensure after popup toggle failed', e); }
        paint();
        renderBase();
    };
    const anchor = wall.orient === 'diagonal' && wall.cells && wall.cells.length
        ? { x: wall.cells[0].x, y: wall.cells[0].y, width: 1, height: 1 }
        : wall;
    bdShowPopup(anchor);
}

function renderBase() {
    if (!ctx) return;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(scale * canvasDpr, scale * canvasDpr);

    const visibleW = WORLD_WIDTH;
    const visibleH = WORLD_HEIGHT;
    const cityW = BD_CITY.width * logicalGridSize;
    const cityH = BD_CITY.height * logicalGridSize;

    // Outside the city (only older saves that spill over have any)
    ctx.fillStyle = '#0b0f0b';
    ctx.fillRect(0, 0, visibleW, visibleH);
    // City ground
    ctx.fillStyle = '#1a2a1c';
    ctx.fillRect(0, 0, cityW, cityH);

    // Grid: faint cell lines (only when cells are big enough to see), a
    // stronger line every 5 cells, and the city edge.
    const cellPx = logicalGridSize * scale;
    const drawLines = (step, color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width / scale;
        ctx.beginPath();
        for (let x = 0; x <= visibleW; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, visibleH); }
        for (let y = 0; y <= visibleH; y += step) { ctx.moveTo(0, y); ctx.lineTo(visibleW, y); }
        ctx.stroke();
    };
    if (cellPx >= 6) drawLines(logicalGridSize, 'rgba(255,255,255,0.06)', 1);
    drawLines(logicalGridSize * 5, 'rgba(255,255,255,0.13)', 1);
    ctx.strokeStyle = 'rgba(232,196,104,0.9)';
    ctx.lineWidth = 2 / scale;
    ctx.strokeRect(0, 0, cityW, cityH);

    if (selectedBuildingType && mouseGridX >= -100 && mouseGridY >= -100) {
        const hx = mouseGridX * logicalGridSize;
        const hy = mouseGridY * logicalGridSize;
        ctx.fillStyle = "rgba(100, 180, 255, 0.25)";
        ctx.fillRect(hx, hy, logicalGridSize, logicalGridSize);
    }

    // Draw all non-wall buildings
    baseState.buildings.forEach(b => {
        if (b.type !== 'wall') drawBuilding(b);
    });

    // Draw walls from cache
    if (!wallCacheValid) {
        updateWallCache();
        try { renderSummary(); } catch (e) { }
    }
    cachedWallBuildings.forEach(b => drawWall(b));

    if (selectedBuildingType && mouseGridX > -500 && mouseGridY > -500) {
        const def = BUILDING_TYPES[selectedBuildingType];
        const valid = canPlaceBuilding(mouseGridX, mouseGridY, selectedBuildingType);

        const px = mouseGridX * logicalGridSize;
        const py = mouseGridY * logicalGridSize;
        const w = def.size.w * logicalGridSize;
        const h = def.size.h * logicalGridSize;

        ctx.globalAlpha = 0.5;
        ctx.fillStyle = valid ? '#88ffaa' : '#ff5555';
        ctx.fillRect(px, py, w, h);

        ctx.strokeStyle = valid ? '#ffffff' : '#ff8888';
        ctx.lineWidth = 3 / scale;
        ctx.strokeRect(px, py, w, h);

        ctx.globalAlpha = 1.0;
        ctx.fillStyle = 'white';
        ctx.font = `600 ${12 / scale}px system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(valid ? def.name : (bdCount(selectedBuildingType) >= def.maxCount(baseState.keepLevel) ? `${def.name}: limit reached` : `${def.name}: no room here`), px, py + h + 4 / scale);
    }

    // Preview connection walls when placing a tower
    if (selectedBuildingType === 'tower' && mouseGridX > -500 && mouseGridY > -500) {
        const preview = { x: mouseGridX, y: mouseGridY, width: BUILDING_TYPES.tower.size.w, height: BUILDING_TYPES.tower.size.h };
        const range = BUILDING_TYPES.tower.connectionRange;
        const PREVIEW_FILL = 'rgba(100,180,255,0.7)';
        const PREVIEW_STROKE = 'rgba(100,180,255,0.95)';
        const THICK = 2;

        ctx.save();
        ctx.fillStyle = PREVIEW_FILL;
        ctx.strokeStyle = PREVIEW_STROKE;
        ctx.lineWidth = 2 / scale;

        // faint directional guide lines from the preview tower (all 8 directions)
        (function(){
            const cx = (preview.x + preview.width/2) * logicalGridSize;
            const cy = (preview.y + preview.height/2) * logicalGridSize;
            // use connection range to determine guide length (in grid cells)
            const dirs = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[1,1],[-1,1]];
            ctx.save();
            ctx.globalAlpha = PREVIEW_STYLE.guideAlpha;
            ctx.strokeStyle = PREVIEW_STYLE.guideColor;
            ctx.lineWidth = PREVIEW_STYLE.guideLineWidth / scale;
            ctx.setLineDash(PREVIEW_STYLE.guideDash.map(d => d / scale));
            for (const d of dirs) {
                // choose per-direction guide length: diagonal uses TOWER_DIAG_GAP, orthogonal uses range
                const isDiag = (Math.abs(d[0]) === 1 && Math.abs(d[1]) === 1);
                const guideCells = PREVIEW_STYLE.guideCells != null ? PREVIEW_STYLE.guideCells : (isDiag ? TOWER_DIAG_GAP : range);
                const maxLen = Math.max(1, guideCells) * logicalGridSize;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + d[0]*maxLen, cy + d[1]*maxLen);
                ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.restore();
        })();

        for (const b of baseState.buildings) {
            if (b.type !== 'tower') continue;
            const dx = b.x - preview.x;
            const dy = b.y - preview.y;
            const absDx = Math.abs(dx);
            const absDy = Math.abs(dy);
            if (!((absDx === 0 && absDy >= 1) || (absDy === 0 && absDx >= 1) || (absDx === absDy && absDx >= 1))) continue;
            const gaps = getBuildingGaps(preview, b);
            if (absDx === absDy) {
                if (Math.max(gaps.gapX, gaps.gapY) > TOWER_DIAG_GAP) continue;
            } else {
                if (gaps.dist > range) continue;
            }
            if (!isLineOfSightClearBetweenTowers(preview, b)) continue;
            // For preview only: ignore doors on existing towers so the preview
            // shows potential connections even if the other tower's door faces
            // the preview location. Only consider the preview's own door.
            if (hasDoorBlocking(preview, b)) continue;

            if (absDy === 0) { // horizontal preview
                const left = dx > 0 ? preview : b;
                const right = dx > 0 ? b : preview;
                const wallX = left.x + left.width + WALL_END_GAP;
                const wallY = Math.round(Math.min(left.y + (left.height - THICK) / 2, right.y + (right.height - THICK) / 2));
                const wallW = (right.x - (left.x + left.width)) - (WALL_END_GAP * 2);
                const wallH = THICK;
                if (wallW > 0) {
                    const px2 = wallX * logicalGridSize;
                    const py2 = wallY * logicalGridSize;
                    const pw2 = wallW * logicalGridSize;
                    const ph2 = wallH * logicalGridSize;
                    ctx.globalAlpha = 0.6;
                    ctx.fillRect(px2, py2, pw2, ph2);
                    ctx.strokeRect(px2, py2, pw2, ph2);

                    // bright connection indicator line between preview and tower
                    const centerX = (preview.x + preview.width/2) * logicalGridSize;
                    const centerY = (preview.y + preview.height/2) * logicalGridSize;
                    const bx = (b.x + b.width/2) * logicalGridSize;
                    const by = (b.y + b.height/2) * logicalGridSize;
                    const state = getWallStateBetween(preview, b);
                    const activeColor = state === 1 ? PREVIEW_STYLE.connColorGate : PREVIEW_STYLE.connColorOpen;
                    ctx.save();
                    ctx.globalAlpha = 1.0;
                    ctx.strokeStyle = activeColor;
                    ctx.lineWidth = PREVIEW_STYLE.connLineWidth / scale;
                    ctx.shadowColor = activeColor;
                    ctx.shadowBlur = PREVIEW_STYLE.connGlow;
                    ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.lineTo(bx, by); ctx.stroke();
                    ctx.shadowBlur = 0;
                    ctx.restore();
                }
            } else if (absDx === 0) { // vertical preview
                const top = dy > 0 ? preview : b;
                const bot = dy > 0 ? b : preview;
                const wallY = top.y + top.height + WALL_END_GAP;
                const wallX = Math.round(Math.min(top.x + (top.width - THICK) / 2, bot.x + (bot.width - THICK) / 2));
                const wallH = (bot.y - (top.y + top.height)) - (WALL_END_GAP * 2);
                const wallW = THICK;
                if (wallH > 0) {
                    const px2 = wallX * logicalGridSize;
                    const py2 = wallY * logicalGridSize;
                    const pw2 = wallW * logicalGridSize;
                    const ph2 = wallH * logicalGridSize;
                    ctx.globalAlpha = 0.6;
                    ctx.fillRect(px2, py2, pw2, ph2);
                    ctx.strokeRect(px2, py2, pw2, ph2);

                    // bright connection indicator line between preview and tower
                    const centerX = (preview.x + preview.width/2) * logicalGridSize;
                    const centerY = (preview.y + preview.height/2) * logicalGridSize;
                    const bx = (b.x + b.width/2) * logicalGridSize;
                    const by = (b.y + b.height/2) * logicalGridSize;
                    const state = getWallStateBetween(preview, b);
                    const activeColor = state === 1 ? PREVIEW_STYLE.connColorGate : PREVIEW_STYLE.connColorOpen;
                    ctx.save();
                    ctx.globalAlpha = 1.0;
                    ctx.strokeStyle = activeColor;
                    ctx.lineWidth = PREVIEW_STYLE.connLineWidth / scale;
                    ctx.shadowColor = activeColor;
                    ctx.shadowBlur = PREVIEW_STYLE.connGlow;
                    ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.lineTo(bx, by); ctx.stroke();
                    ctx.shadowBlur = 0;
                    ctx.restore();
                }
            } else if (absDx === absDy) { // diagonal preview (1-cell-wide)
                const stepX = Math.sign(b.x - preview.x);
                const stepY = Math.sign(b.y - preview.y);
                let sx = (dx > 0) ? (preview.x + preview.width - 1) : preview.x;
                let sy = (dy > 0) ? (preview.y + preview.height - 1) : preview.y;
                let ex = (dx > 0) ? b.x : (b.x + b.width - 1);
                let ey = (dy > 0) ? b.y : (b.y + b.height - 1);
                // start outside tower corners
                sx += stepX;
                sy += stepY;
                ex -= stepX;
                ey -= stepY;
                const steps = Math.abs(ex - sx);
                if (steps >= 0) {
                    // collect center diagonal cells
                    const centers = [];
                    for (let s = 0; s <= steps; s++) centers.push({ x: sx + s * stepX, y: sy + s * stepY });

                    // expand each center to include orthogonal neighbors (up/down/left/right)
                    const expandMap = new Map();
                    for (const c of centers) {
                        const neighbors = [
                            `${c.x},${c.y}`,
                            `${c.x - 1},${c.y}`,
                            `${c.x + 1},${c.y}`,
                            `${c.x},${c.y - 1}`,
                            `${c.x},${c.y + 1}`
                        ];
                        for (const s of neighbors) {
                            if (!expandMap.has(s)) {
                                const [sx2, sy2] = s.split(',').map(n => parseInt(n, 10));
                                expandMap.set(s, { x: sx2, y: sy2 });
                            }
                        }
                    }
                    const expanded = Array.from(expandMap.values());
                    // bright connection indicator line for diagonal preview
                    const centerX = (preview.x + preview.width/2) * logicalGridSize;
                    const centerY = (preview.y + preview.height/2) * logicalGridSize;
                    const bx = (b.x + b.width/2) * logicalGridSize;
                    const by = (b.y + b.height/2) * logicalGridSize;
                    const state = getWallStateBetween(preview, b);
                    const activeColor = state === 1 ? PREVIEW_STYLE.connColorGate : PREVIEW_STYLE.connColorOpen;
                    ctx.save();
                    ctx.globalAlpha = 1.0;
                    ctx.strokeStyle = activeColor;
                    ctx.lineWidth = PREVIEW_STYLE.connLineWidth / scale;
                    ctx.shadowColor = activeColor;
                    ctx.shadowBlur = PREVIEW_STYLE.connGlow;
                    ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.lineTo(bx, by); ctx.stroke();
                    ctx.shadowBlur = 0;
                    ctx.restore();

                    ctx.globalAlpha = 0.6;
                    for (const c of expanded) {
                        const px2 = c.x * logicalGridSize;
                        const py2 = c.y * logicalGridSize;
                        ctx.fillRect(px2, py2, logicalGridSize, logicalGridSize);
                        ctx.strokeRect(px2, py2, logicalGridSize, logicalGridSize);
                    }
                }
            }
        }

        ctx.restore();
    }

    ctx.restore();
}

function bdRoundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function drawBuilding(b) {
    if (b.type === 'wall') return; // walls are drawn from the wall cache

    const def = BUILDING_TYPES[b.type];
    if (!def) return;

    const px = b.x * logicalGridSize;
    const py = b.y * logicalGridSize;
    const w = b.width * logicalGridSize;
    const h = b.height * logicalGridSize;
    const garrisonCap = def.garrison ? bdGarrisonCapacity(b.type, b.level) : 0;
    const over = def.garrison && bdGarrisonUsed(b) > garrisonCap;

    ctx.save();
    const r = Math.min(w, h) * 0.08;
    bdRoundRect(px + 1, py + 1, w - 2, h - 2, r);
    const grad = ctx.createLinearGradient(px, py, px, py + h);
    grad.addColorStop(0, def.color);
    grad.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = def.color;
    ctx.fill();
    ctx.fillStyle = grad;
    ctx.fill();
    const dragging = bdDrag && bdDrag.b === b;
    ctx.lineWidth = (dragging ? 3 : over ? 3 : 1.5) / scale;
    ctx.strokeStyle = dragging ? (bdDrag.valid ? '#e8c468' : '#ff5a5a') : over ? '#ff5a5a' : 'rgba(255,255,255,0.75)';
    if (dragging) { ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 12; }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Troop portrait + count for garrisoned buildings
    const u = b.units && b.units[0];
    const img = u && unitImages[(bdUnit(u.name) || {}).name];
    const screenW = w * scale;
    if (u && img && img.complete && img.naturalWidth > 0) {
        const tiny = b.type === 'tower' || b.type === 'defenceOutpost';
        const iconSize = Math.min(w, h) * (tiny ? 0.78 : 0.55);
        ctx.save();
        bdRoundRect(px + (w - iconSize) / 2, py + (h - iconSize) / 2, iconSize, iconSize, iconSize * 0.12);
        ctx.clip();
        ctx.drawImage(img, px + (w - iconSize) / 2, py + (h - iconSize) / 2, iconSize, iconSize);
        ctx.restore();
    }

    // Labels: drawn at a fixed screen size, and only when they fit.
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 3;
    const screenH = h * scale;
    const fontPx = Math.max(9, Math.min(13, screenW / 6));
    const fpx = (n) => n / scale; // screen px -> logical units
    ctx.font = `600 ${fpx(fontPx)}px system-ui, sans-serif`;
    const label = ctx.measureText(def.name).width < w * 0.92 ? def.name : def.short;
    const fits = ctx.measureText(label).width < w * 0.95;
    const small = b.type === 'tower' || b.type === 'defenceOutpost';
    if (u) {
        // garrisoned: portrait (above), troop count at the bottom, and the
        // name on top only when the building is tall enough on screen
        if (!small && fits && screenH >= 80) ctx.fillText(`${label} ${b.level || 1}`, px + w / 2, py + fpx(fontPx * 0.9));
        if (!small && screenW >= 30) {
            ctx.font = `700 ${fpx(fontPx)}px system-ui, sans-serif`;
            ctx.fillText(`x${Number(u.count || 0).toLocaleString()}`, px + w / 2, py + h - fpx(fontPx * 0.9));
        }
    } else if (small) {
        if (screenW >= 18) ctx.fillText(`${b.level || 1}`, px + w / 2, py + h / 2);
    } else if (fits && screenW >= 22) {
        ctx.fillText(label, px + w / 2, py + h / 2 - fpx(fontPx * 0.6));
        ctx.font = `${fpx(fontPx - 1)}px system-ui, sans-serif`;
        ctx.fillText(`Lv ${b.level || 1}`, px + w / 2, py + h / 2 + fpx(fontPx * 0.7));
    }
    ctx.shadowBlur = 0;

    drawDoor(ctx, b.x, b.y, b.type, b.state || 0);

    ctx.restore();
}

function drawDoor(ctx, gx, gy, type, state) {
    if (type !== 'tower' && type !== 'keep') return;

    const px = gx * logicalGridSize;
    const py = gy * logicalGridSize;
    const w = BUILDING_TYPES[type].size.w * logicalGridSize;
    const h = BUILDING_TYPES[type].size.h * logicalGridSize;

    const doorSize = logicalGridSize * 0.8;
    ctx.fillStyle = '#ffb347';

    let dx = 0, dy = 0;

    if (type === 'tower') {
        state = state % 9;

        if (state === 0) { dx = 0; dy = 0; }
        else if (state === 1) { dx = w / 2; dy = 0; }
        else if (state === 2) { dx = w; dy = 0; }
        else if (state === 3) { dx = w; dy = h / 2; }
        else if (state === 4) { dx = w; dy = h; }
        else if (state === 5) { dx = w / 2; dy = h; }
        else if (state === 6) { dx = 0; dy = h; }
        else if (state === 7) { dx = 0; dy = h / 2; }
        else if (state === 8) return; // no door
    } else if (type === 'keep') {
        const side = state % 4;
        if (side === 0) { dx = w / 2; dy = 0; }
        else if (side === 1) { dx = w; dy = h / 2; }
        else if (side === 2) { dx = w / 2; dy = h; }
        else { dx = 0; dy = h / 2; }
    }

    ctx.fillRect(px + dx - doorSize / 2, py + dy - doorSize / 2, doorSize, doorSize);
}

// Helper: checks if any building (except the two towers themselves) intersects
// the straight line segment between the centers of two towers
function isLineOfSightClearBetweenTowers(t1, t2) {
    const cx1 = t1.x + t1.width / 2;
    const cy1 = t1.y + t1.height / 2;
    const cx2 = t2.x + t2.width / 2;
    const cy2 = t2.y + t2.height / 2;

    // We use a simple supercover / DDA-like line traversal over grid cells
    // This is conservative — if the line even grazes a building cell, we block
    const dx = cx2 - cx1;
    const dy = cy2 - cy1;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.001) return true; // same position (shouldn't happen)

    const nx = Math.abs(dx);
    const ny = Math.abs(dy);
    const signX = Math.sign(dx);
    const signY = Math.sign(dy);

    let ix = Math.floor(cx1);
    let iy = Math.floor(cy1);

    let tMaxX = (ix + (signX > 0 ? 1 : 0) - cx1) / (dx || 1e-10);
    let tMaxY = (iy + (signY > 0 ? 1 : 0) - cy1) / (dy || 1e-10);
    const tDeltaX = Math.abs(1 / (dx || 1e-10));
    const tDeltaY = Math.abs(1 / (dy || 1e-10));

    const steps = Math.max(nx, ny) * 2 + 2; // safety

    for (let step = 0; step < steps; step++) {
        // Skip the starting and ending tower cells themselves
        const isStart = (ix === Math.floor(cx1) && iy === Math.floor(cy1));
        const isEnd = (ix === Math.floor(cx2) && iy === Math.floor(cy2));

        if (!isStart && !isEnd) {
            // Check if any building overlaps this grid cell (ix,iy)
            for (const b of baseState.buildings) {
                if (b === t1 || b === t2) continue;
                if (
                    ix >= b.x && ix < b.x + b.width &&
                    iy >= b.y && iy < b.y + b.height
                ) {
                    return false; // blocked by building
                }
            }

            // Also consider cached walls as blockers (both diagonal cells and rect walls)
            if (Array.isArray(cachedWallBuildings)) {
                for (const wb of cachedWallBuildings) {
                    if (!wb) continue;
                    if (wb.orient === 'diagonal' && Array.isArray(wb.cells)) {
                        for (const c of wb.cells) {
                            if (ix === c.x && iy === c.y) return false;
                        }
                    } else {
                        const wx = wb.x || 0;
                        const wy = wb.y || 0;
                        const ww = wb.width || 0;
                        const wh = wb.height || 0;
                        if (ix >= wx && ix < wx + ww && iy >= wy && iy < wy + wh) return false;
                    }
                }
            }
        }

        // Advance to next cell
        if (tMaxX < tMaxY) {
            tMaxX += tDeltaX;
            ix += signX;
        } else {
            tMaxY += tDeltaY;
            iy += signY;
        }

        // Early exit if we've gone past the target
        if ((signX > 0 && ix > cx2) || (signX < 0 && ix < cx2) ||
            (signY > 0 && iy > cy2) || (signY < 0 && iy < cy2)) {
            break;
        }
    }

    return true;
}

function drawTowerConnections() {
    // Old implementation disabled — using `updateWallCache` + `drawWall` instead.
    return;
}
function hasDoorBlocking(t1, t2) {
    if (t1.type !== 'tower' || t1.state == null) return false;

    // state 8 means no door at all (treated as always open)
    if (t1.state === 8) return false;

    const dx = t2.x - t1.x;
    const dy = t2.y - t1.y;

    if (dx === 0) {
        if (dy < 0) return t1.state === 1;
        if (dy > 0) return t1.state === 5;
    }

    if (dy === 0) {
        if (dx < 0) return t1.state === 7;
        if (dx > 0) return t1.state === 3;
    }

    if (Math.abs(dx) === Math.abs(dy)) {
        if (dx < 0 && dy < 0) return t1.state === 0;
        if (dx > 0 && dy < 0) return t1.state === 2;
        if (dx > 0 && dy > 0) return t1.state === 4;
        if (dx < 0 && dy > 0) return t1.state === 6;
    }

    return false;
}

// Return the grid cell (x,y) just outside the tower where its door faces (the cell a wall would occupy if connecting)
function getDoorAdjacentCell(t) {
    if (!t || t.type !== 'tower') return null;
    // state 8 means no door at all
    if (t.state === 8) return null;
    const w = t.width || BUILDING_TYPES[t.type].size.w;
    const h = t.height || BUILDING_TYPES[t.type].size.h;
    const s = t.state || 0;
    const midX = t.x + Math.floor(w / 2);
    const midY = t.y + Math.floor(h / 2);

    switch (s % 8) {
        case 0: return { x: t.x - 1, y: t.y - 1 }; // top-left
        case 1: return { x: midX, y: t.y - 1 }; // top-middle
        case 2: return { x: t.x + w, y: t.y - 1 }; // top-right
        case 3: return { x: t.x + w, y: midY };     // right-middle
        case 4: return { x: t.x + w, y: t.y + h }; // bottom-right
        case 5: return { x: midX, y: t.y + h }; // bottom-middle
        case 6: return { x: t.x - 1, y: t.y + h }; // bottom-left
        case 7: return { x: t.x - 1, y: midY };     // left-middle
        default: return null;
    }
}
function getWallStateBetween(t1, t2) {
    // For simplicity: gate only if one of the towers has door facing the connection
    // You can refine this logic later (e.g. both towers closed → gate required)
    const dx = t2.x - t1.x;
    const dy = t2.y - t1.y;
    const dirFromT1 = getDirectionFromDelta(dx, dy);

    // Check if t1's door blocks toward t2
    const blockedByT1 = hasDoorBlocking(t1, t2);
    const blockedByT2 = hasDoorBlocking(t2, t1);

    return (blockedByT1 || blockedByT2) ? 1 : 0;  // 1 = gate closed, 0 = open/no gate
}

function getDirectionFromDelta(dx, dy) {
    if (dx === 0 && dy > 0) return 'down';
    if (dx === 0 && dy < 0) return 'up';
    if (dy === 0 && dx > 0) return 'right';
    if (dy === 0 && dx < 0) return 'left';
    if (dx > 0 && dy > 0) return 'down-right';
    if (dx > 0 && dy < 0) return 'up-right';
    if (dx < 0 && dy > 0) return 'down-left';
    if (dx < 0 && dy < 0) return 'up-left';
    return null;
}
function getBuildingDistance(b1, b2) {
    // Return edge-to-edge distance in grid cells between two axis-aligned rectangles.
    // This measures the shortest straight-line gap between their edges (0 if touching/overlapping).
    const cx1 = b1.x + b1.width / 2;
    const cy1 = b1.y + b1.height / 2;
    const cx2 = b2.x + b2.width / 2;
    const cy2 = b2.y + b2.height / 2;

    // compute gap along each axis: center distance minus half-sizes; clamp to >= 0
    let gapX = Math.abs(cx2 - cx1) - (b1.width / 2 + b2.width / 2);
    let gapY = Math.abs(cy2 - cy1) - (b1.height / 2 + b2.height / 2);
    gapX = Math.max(0, gapX);
    gapY = Math.max(0, gapY);
    return Math.hypot(gapX, gapY);
}

function placeBuilding(type, x, y, rotation = 0, state = 0, level = 1) {
    const def = BUILDING_TYPES[type];
    if (!def) return false;
    // Newly placed towers should default to state 8 (no door)
    if (type === 'tower' && (typeof state === 'undefined' || state === null || Number(state) === 0)) {
        state = 8;
    }
    baseState.buildings.push({
        type,
        x,
        y,
        width: def.size.w,
        height: def.size.h,
        rotation,
        state,
        level: level || 1,
        units: []
    });
    wallCacheValid = false;
    autosaveState();
    return true;
}

function canPlaceBuilding(gx, gy, type, customW = null, customH = null) {
    const def = BUILDING_TYPES[type];
    if (!def) return false;

    const w = customW ?? def.size?.w ?? 1;
    const h = customH ?? def.size?.h ?? 1;

    // New buildings must sit inside the city
    if (type !== 'wall' && (gx < 0 || gy < 0 || gx + w > BD_CITY.width || gy + h > BD_CITY.height)) return false;

    // Collision with existing buildings
    // For wall placement between two towers, allow overlap with those towers
    if (type === 'wall' && canPlaceBuilding._ignoreTowers) {
        for (const b of baseState.buildings) {
            if (canPlaceBuilding._ignoreTowers.has(b)) continue;
            if (gx < b.x + b.width && gx + w > b.x &&
                gy < b.y + b.height && gy + h > b.y) {
                return false;
            }
        }
    } else {
        for (const b of baseState.buildings) {
            if (gx < b.x + b.width && gx + w > b.x &&
                gy < b.y + b.height && gy + h > b.y) {
                return false;
            }
        }
    }

    // Count limit (walls have Infinity, others use maxCount)
    if (def.maxCount !== undefined) {
        const count = baseState.buildings.filter(b => b.type === type).length;
        if (count >= def.maxCount(baseState.keepLevel)) return false;
    }

    return true;
}

function saveBase() {
    try {
        const name = prompt('Enter a name for this base save:');
        if (!name) { alert('Save cancelled'); return; }
        const key = 'baseDesignState:' + name;
        const existing = localStorage.getItem(key);
        if (existing && !confirm(`A save named "${name}" already exists. Overwrite?`)) {
            return;
        }
        localStorage.setItem(key, JSON.stringify(baseState));

        // Maintain an index of save names
        const indexKey = 'baseDesignSaveNames';
        let names = [];
        try { names = JSON.parse(localStorage.getItem(indexKey) || '[]'); } catch (e) { names = []; }
        if (!names.includes(name)) {
            names.push(name);
            localStorage.setItem(indexKey, JSON.stringify(names));
        }

        // Refresh saved-bases popup list if present
        try { populateSavedBasesPopup(); } catch (e) { }

        alert('Saved as ' + name);
    } catch (e) {
        console.error('saveBase error', e);
        alert('Save failed');
    }
}

function loadBase() {
    // Open the saved-bases popup for selection if available
    try {
        if (document.getElementById('savedBasesPopup')) {
            openSavedBasesPopup();
            return;
        }

        // Fallback: prompt-based loader
        const indexKey = 'baseDesignSaveNames';
        let names = [];
        try { names = JSON.parse(localStorage.getItem(indexKey) || '[]'); } catch (e) { names = []; }
        if (!names || names.length === 0) { alert('No saved bases'); return; }

        let listText = 'Select a saved base to load:\n';
        for (let i = 0; i < names.length; i++) {
            listText += `${i + 1}: ${names[i]}\n`;
        }
        listText += '\nEnter the number or the name (case-sensitive):';

        const choice = prompt(listText);
        if (!choice) { return; }

        let selectedName = null;
        const num = parseInt(choice, 10);
        if (!isNaN(num) && num >= 1 && num <= names.length) {
            selectedName = names[num - 1];
        } else if (names.includes(choice)) {
            selectedName = choice;
        } else {
            alert('Invalid selection');
            return;
        }

        const key = 'baseDesignState:' + selectedName;
        const saved = localStorage.getItem(key);
        if (!saved) { alert('Save not found: ' + selectedName); return; }

        baseState = JSON.parse(saved);
        bdNormalizeState();
        bdAfterStateChange();
        resizeCanvas();
        alert('Loaded ' + selectedName);
    } catch (e) {
        console.error('loadBase error', e);
        alert('Load failed');
    }
}

function populateSavedBasesPopup() {
    const indexKey = 'baseDesignSaveNames';
    let names = [];
    try { names = JSON.parse(localStorage.getItem(indexKey) || '[]'); } catch (e) { names = []; }
    const container = document.getElementById('savedBasesList');
    if (!container) return;
    container.innerHTML = '';
    if (!names || names.length === 0) {
        const p = document.createElement('div'); p.textContent = 'No saved bases'; container.appendChild(p); return;
    }

    names.forEach(name => {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        row.style.padding = '6px 4px';
        row.style.borderBottom = '1px solid rgba(255,255,255,0.06)';

        const left = document.createElement('div'); left.textContent = name; left.style.flex = '1'; left.style.overflow = 'hidden'; left.style.textOverflow = 'ellipsis'; left.style.whiteSpace = 'nowrap';
        const actions = document.createElement('div'); actions.style.flex = '0 0 auto';

        const loadBtn = document.createElement('button'); loadBtn.className = 'btn btn-sm btn-outline-light'; loadBtn.textContent = 'Load';
        loadBtn.style.marginRight = '6px';
        loadBtn.addEventListener('click', () => {
            const key = 'baseDesignState:' + name;
            const saved = localStorage.getItem(key);
            if (!saved) { alert('Save not found: ' + name); populateSavedBasesPopup(); return; }
            baseState = JSON.parse(saved);
            bdNormalizeState();
            bdAfterStateChange();
            resizeCanvas();
            closeSavedBasesPopup();
            alert('Loaded ' + name);
        });

        const delBtn = document.createElement('button'); delBtn.className = 'btn btn-sm btn-outline-danger'; delBtn.textContent = 'X';
        delBtn.addEventListener('click', () => {
            if (!confirm(`Delete saved base "${name}"? This cannot be undone.`)) return;
            const key = 'baseDesignState:' + name;
            try {
                localStorage.removeItem(key);
                let idx = [];
                try { idx = JSON.parse(localStorage.getItem(indexKey) || '[]'); } catch (e) { idx = []; }
                idx = idx.filter(n => n !== name);
                localStorage.setItem(indexKey, JSON.stringify(idx));
                populateSavedBasesPopup();
            } catch (e) { console.error('delete in popup failed', e); alert('Delete failed'); }
        });

        actions.appendChild(loadBtn);
        actions.appendChild(delBtn);
        row.appendChild(left);
        row.appendChild(actions);
        container.appendChild(row);
    });
}

function openSavedBasesPopup() {
    populateSavedBasesPopup();
    const pop = document.getElementById('savedBasesPopup');
    const overlay = document.getElementById('savedBasesOverlay');
    if (pop) pop.style.display = 'block';
    if (overlay) overlay.style.display = 'block';
    document.getElementById('savedBasesClose')?.addEventListener('click', closeSavedBasesPopup);
    document.getElementById('savedBasesOverlay')?.addEventListener('click', closeSavedBasesPopup);
}

function closeSavedBasesPopup() {
    const pop = document.getElementById('savedBasesPopup');
    const overlay = document.getElementById('savedBasesOverlay');
    if (pop) pop.style.display = 'none';
    if (overlay) overlay.style.display = 'none';
}

function deleteSave(name) {
    // If name provided, delete that save; otherwise try to prompt (legacy)
    const indexKey = 'baseDesignSaveNames';
    if (!name) {
        alert('No save specified to delete');
        return;
    }
    if (!confirm(`Delete saved base "${name}"? This cannot be undone.`)) return;
    const key = 'baseDesignState:' + name;
    try {
        localStorage.removeItem(key);
        let names = [];
        try { names = JSON.parse(localStorage.getItem(indexKey) || '[]'); } catch (e) { names = []; }
        names = names.filter(n => n !== name);
        localStorage.setItem(indexKey, JSON.stringify(names));
        try { populateSavedBasesPopup(); } catch (e) { }
        alert('Deleted ' + name);
    } catch (e) {
        console.error('deleteSave error', e);
        alert('Delete failed');
    }
}

// Start when ready
// initializeBaseScreen();