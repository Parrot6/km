// baseDesignController.js - Dropdown generated from BUILDING_TYPES (external in Data.js)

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

const WORLD_WIDTH = 6000; // 200 columns × logicalGridSize (30)
const WORLD_HEIGHT = 6000; // 200 rows × logicalGridSize (30)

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
// Diagonal connection gap (edge-to-edge) in grid cells
const TOWER_DIAG_GAP = 35;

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
// Preload unit images (uses external Units from Data.js)
const unitImages = {};

function preloadUnitImages() {
    Object.keys(Units).forEach(unitName => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = Units[unitName].Url.split('/revision/')[0].split('?')[0];
        unitImages[unitName] = img;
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
    const cols = Math.floor(WORLD_WIDTH / logicalGridSize);
    const rows = Math.floor(WORLD_HEIGHT / logicalGridSize);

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
    console.log("Initializing base design screen...");
    if (IsBaseDesignInitialized) return;

    canvas = document.getElementById('baseCanvas');
    if (!canvas) return console.error("Canvas not found");

    ctx = canvas.getContext('2d');
    if (!ctx) return console.error("No 2D context");

    preloadUnitImages();

    resizeCanvas();

    new ResizeObserver(resizeCanvas).observe(document.getElementById('canvasContainer'));
    window.addEventListener('resize', resizeCanvas);

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseleave', onMouseLeave);
    canvas.addEventListener('click', onClick);

    // Dynamically populate building dropdown from BUILDING_TYPES
    const select = document.getElementById('buildingTypeSelect');
    if (select) {
        select.innerHTML = '<option value="">No Building Selected</option>';

        Object.keys(BUILDING_TYPES).forEach(typeKey => {
            if (typeKey === 'wall') return; // skip wall (special handling)
            const def = BUILDING_TYPES[typeKey];
            const option = document.createElement('option');
            option.value = typeKey;
            option.textContent = `${def.id.charAt(0).toUpperCase() + def.id.slice(1)} ${def.size.w}x${def.size.h}`;
            select.appendChild(option);
        });

        select.addEventListener('change', (e) => {
            selectedBuildingType = e.target.value || null;
            document.getElementById('selectedTypeDisplay').textContent =
                selectedBuildingType ? BUILDING_TYPES[selectedBuildingType].id.charAt(0).toUpperCase() + BUILDING_TYPES[selectedBuildingType].id.slice(1) : 'None';
            needsRedraw = true;
            scheduleRedraw();
        });
    }

    // Modes removed: building deletion/rotation are handled in the building popup now.

    // Zoom controls
    document.getElementById('zoomIn')?.addEventListener('click', () => zoom(1.25));
    document.getElementById('zoomOut')?.addEventListener('click', () => zoom(0.8));
    document.getElementById('resetZoom')?.addEventListener('click', () => {
        scale = 1;
        document.getElementById('zoomLevel').textContent = '100%';
        resizeCanvas();
    });

    // Adjust All button opens popup
    document.getElementById('adjustAllBtn')?.addEventListener('click', openAdjustAllPopup);

    // Save / Load / Clear
    document.getElementById('saveBase')?.addEventListener('click', saveBase);
    document.getElementById('loadBase')?.addEventListener('click', loadBase);
    document.getElementById('savedBasesBtn')?.addEventListener('click', openSavedBasesPopup);
    document.getElementById('clearBase')?.addEventListener('click', () => {
        if (confirm("Clear entire base?")) {
            baseState.buildings = [];
            renderBase();
            autosaveState();
        }
    });

    // Populate saved-bases popup list
    try { populateSavedBasesPopup(); } catch (e) { }

    // Load autosave if present (restore state after refresh)
    try { loadAutoStateIfPresent(); } catch (e) { console.error('load autosave failed', e); }

    // Popup controls
    document.getElementById('popupClose')?.addEventListener('click', closePopup);
    document.getElementById('popupOverlay')?.addEventListener('click', closePopup);

    document.getElementById('popupLevel')?.addEventListener('input', autoSavePopup);
    document.getElementById('popupUnits')?.addEventListener('change', () => {
        autoSavePopup();
        updateUnitPreview(document.getElementById('popupUnits').value);
    });
    document.querySelector('.armyCardBattalionInput')?.addEventListener('input', autoSavePopup);
    document.getElementById('popupRotateBtn')?.addEventListener('click', () => {
        rotatePopupBuilding();
        autoSavePopup();
    });

    // Ensure directional pads are consistent and sized to fit text
    try { ensureDirectionalPads(); } catch (e) { console.error('ensure pads failed', e); }

    populateUnitDropdown();

    renderBase();
    IsBaseDesignInitialized = true;
}

// Create HTML for a directional pad. prefix is used to name the element ids (e.g. 'move' or 'adjust')
function createDirectionalPadHTML(prefix, stepId) {
    const upId = prefix + 'UpBtn';
    const leftId = prefix + 'LeftBtn';
    const rightId = prefix + 'RightBtn';
    const downId = prefix + 'DownBtn';
    const stepInputId = stepId || (prefix + 'Step');
    return `
        <div style="display:inline-grid; grid-template-columns: 70px 70px 70px; gap:8px; align-items:center;">
            <div></div>
            <button id="${upId}" class="btn btn-sm btn-outline-light" style="min-width:64px;">Up</button>
            <div></div>
            <button id="${leftId}" class="btn btn-sm btn-outline-light" style="min-width:64px;">Left</button>
            <input id="${stepInputId}" type="number" min="1" value="1" style="width:56px; text-align:center;" />
            <button id="${rightId}" class="btn btn-sm btn-outline-light" style="min-width:64px;">Right</button>
            <div></div>
            <button id="${downId}" class="btn btn-sm btn-outline-light" style="min-width:64px;">Down</button>
            <div></div>
        </div>
    `;
}

// Install directional pads for popup move and adjust-all popup and wire their events
function ensureDirectionalPads() {
    // Popup move pad: replace parent of existing moveUpBtn if present
    const mu = document.getElementById('moveUpBtn');
    if (mu && mu.parentNode) {
        const padContainer = mu.parentNode;
        // Replace with standardized HTML
        padContainer.innerHTML = createDirectionalPadHTML('move', 'moveStep');
        // Wire events
        document.getElementById('moveUpBtn').onclick = () => moveCurrentBuilding(0, -1);
        document.getElementById('moveDownBtn').onclick = () => moveCurrentBuilding(0, 1);
        document.getElementById('moveLeftBtn').onclick = () => moveCurrentBuilding(-1, 0);
        document.getElementById('moveRightBtn').onclick = () => moveCurrentBuilding(1, 0);
    }

    // Adjust-all pad: find adjustUpBtn or its parent and replace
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
// Popup & unit handling (unchanged)
// ───────────────────────────────────────────────

function populateUnitDropdown() {
    const select = document.getElementById('popupUnits');
    if (!select) return;

    select.innerHTML = '<option value="-">Empty</option>';
    Object.keys(Units).forEach(unitName => {
        const opt = document.createElement('option');
        opt.value = unitName;
        opt.className = unitName.replace(/ /g, '') + 'Unit t' + (Units[unitName].Tier || '1');
        opt.textContent = unitName;
        select.appendChild(opt);
    });
}

function updateUnitPreview(unitName) {
    const img = document.querySelector('.unitTypePreview');
    if (!img) return;

    if (unitName !== '-' && Units[unitName]) {
        let cleanUrl = Units[unitName].Url.split('/revision/')[0].split('?')[0];
        img.src = cleanUrl;
        img.style.display = 'block';
    } else {
        img.style.display = 'none';
    }
}

function openPopup(building) {
    currentEditingBuilding = building;
    renderPopupFor(building);

    const pop = document.getElementById('buildingPopup');
    const overlay = document.getElementById('popupOverlay');
    if (pop) { pop.style.display = 'block'; pop.style.position = 'fixed'; pop.style.transform = 'none'; }
    if (overlay) overlay.style.display = 'block';

    // Wire popup buttons (assign to avoid stacking listeners)
    const delBtn = document.getElementById('popupDelete'); if (delBtn) delBtn.onclick = deleteCurrentBuilding;
    const closeBtn = document.getElementById('popupClose'); if (closeBtn) closeBtn.onclick = closePopup;
    const up = document.getElementById('moveUpBtn'); if (up) up.onclick = () => moveCurrentBuilding(0, -1);
    const down = document.getElementById('moveDownBtn'); if (down) down.onclick = () => moveCurrentBuilding(0, 1);
    const leftBtn = document.getElementById('moveLeftBtn'); if (leftBtn) leftBtn.onclick = () => moveCurrentBuilding(-1, 0);
    const rightBtn = document.getElementById('moveRightBtn'); if (rightBtn) rightBtn.onclick = () => moveCurrentBuilding(1, 0);

    // Position popup near the building (below when possible)
    try { positionBuildingPopup(building); } catch (e) { console.error('position popup failed', e); }
}

// Build popup contents dynamically based on building type
function renderPopupFor(building) {
    if (!building) return;
    const def = BUILDING_TYPES[building.type] || {};

    // Basic fields
    const titleEl = document.getElementById('popupTitle');
    if (titleEl) titleEl.textContent = `Edit ${def.id ? def.id.toUpperCase() : building.type} (Lv ${building.level || 1})`;
    const stateEl = document.getElementById('popupState'); if (stateEl) stateEl.textContent = building.state || 0;
    const levelEl = document.getElementById('popupLevel'); if (levelEl) { levelEl.value = building.level || 1; }

    // Populate units dropdown if present
    const select = document.getElementById('popupUnits');
    const input = document.querySelector('.armyCardBattalionInput');
    if (select) {
        // ensure options exist
        if (!select.children || select.children.length === 0) populateUnitDropdown();
        if (building.units && building.units.length > 0) {
            const u = building.units[0];
            select.value = u.name;
            if (input) input.value = u.count || 1;
            updateUnitPreview(u.name);
        } else {
            select.value = '-';
            if (input) input.value = '';
            updateUnitPreview('-');
        }
    }

    // Helper: find the top-level child under #buildingPopup that contains the element
    function topPopupContainerFor(el) {
        if (!el) return null;
        const popup = document.getElementById('buildingPopup');
        if (!popup) return el;
        let top = el;
        while (top && top.parentNode && top.parentNode !== popup) top = top.parentNode;
        if (top && top.parentNode === popup) return top;
        return el;
    }

    // Helper: show/hide a section by id or by class name (pass class name without dot)
    function showSectionById(idOrClass, visible) {
        let el = document.getElementById(idOrClass);
        if (!el) el = document.querySelector('.' + idOrClass);
        if (!el) return;
        const sec = topPopupContainerFor(el);
        if (sec) sec.style.display = visible ? '' : 'none';
        else el.style.display = visible ? '' : 'none';
    }

    // Start by hiding known sections (level, units, garrison, move, rotate, delete)
    showSectionById('popupLevel', false);
    showSectionById('armyCardBattalionHolder', false);
    showSectionById('popupUnits', false);
    showSectionById('popupGarrison', false);
    showSectionById('popupGarrisonWarning', false);
    // move buttons container: derive from an existing move button
    let moveContainer = null;
    const _mu = document.getElementById('moveUpBtn');
    if (_mu) moveContainer = topPopupContainerFor(_mu);
    if (moveContainer) moveContainer.style.display = 'none';
    showSectionById('popupRotateBtn', false);
    showSectionById('popupDelete', false);

    // Per-type layout rules (operate on whole rows/containers for consistency)
    switch (building.type) {
        case 'tower':
            // towers: show level, move, rotate, delete. Garrison/unit shown only if tower has a door
            showSectionById('popupLevel', true);
            // by default hide garrison warning
            showSectionById('popupGarrisonWarning', false);
            // if tower has door (not state 8) show garrison and units
            if (Number(building.state) !== 8) {
                showSectionById('armyCardBattalionHolder', true);
                showSectionById('popupUnits', true);
                showSectionById('popupGarrison', true);
            } else {
                // tower without door: hide unit/garrison selectors and show warning
                showSectionById('armyCardBattalionHolder', false);
                showSectionById('popupUnits', false);
                showSectionById('popupGarrison', false);
                showSectionById('popupGarrisonWarning', true);
            }
            if (moveContainer) {
                moveContainer.style.display = '';
                // ensure individual move buttons are visible
                ['moveUpBtn','moveDownBtn','moveLeftBtn','moveRightBtn'].forEach(id=>{ const b=document.getElementById(id); if(b) b.style.display='inline-block'; });
            }
            // rotate only if building def supports it
            if (def.canRotate) showSectionById('popupRotateBtn', true);
            showSectionById('popupDelete', true);
            break;
        case 'keep':
            // keeps: level and delete
            showSectionById('popupLevel', true);
            showSectionById('popupDelete', true);
            if (def.canRotate) showSectionById('popupRotateBtn', true);
            break;
        case 'platform':
            // platforms: show delete (garrison shown if baseGarrison > 0)
            showSectionById('popupDelete', true);
            break;
        case 'wall':
            // walls use openWallPopup elsewhere; keep default minimal
            break;
        default:
            // generic: show delete and rotate if available
            showSectionById('popupDelete', true);
            if (def.canRotate) showSectionById('popupRotateBtn', true);
            break;
    }

    // If building type has garrison capacity, show garrison/unit rows
    if (def && def.baseGarrison && def.baseGarrison > 0) {
        showSectionById('armyCardBattalionHolder', true);
        showSectionById('popupUnits', true);
        showSectionById('popupGarrison', true);
    }

    // Refresh any dynamic section content (garrison preview, unit list, etc.)
    updatePopupGarrison();
}

function positionBuildingPopup(building) {
    const pop = document.getElementById('buildingPopup');
    if (!pop || !canvas || !building) return;
    const canvasRect = canvas.getBoundingClientRect();
    const px = canvasRect.left + (building.x * logicalGridSize) * scale;
    const py = canvasRect.top + (building.y * logicalGridSize + building.height * logicalGridSize) * scale + 8;

    pop.style.transform = 'none';
    pop.style.position = 'fixed';
    pop.style.left = px + 'px';
    pop.style.top = py + 'px';

    // Measure and clamp to viewport
    const pr = pop.getBoundingClientRect();
    let left = px;
    let top = py;
    const pad = 8;
    if (left + pr.width > window.innerWidth - pad) left = Math.max(pad, window.innerWidth - pr.width - pad);
    if (left < pad) left = pad;
    if (top + pr.height > window.innerHeight - pad) {
        // try position above the building
        const alt = canvasRect.top + (building.y * logicalGridSize) * scale - pr.height - 8;
        if (alt >= pad) top = alt; else top = Math.max(pad, window.innerHeight - pr.height - pad);
    }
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
    autosaveState();
    closePopup();
}

// Move the currently edited building by dx,dy grid cells multiplied by the move step
function moveCurrentBuilding(dx, dy) {
    if (!currentEditingBuilding) return;
    const step = Math.max(1, parseInt(document.getElementById('moveStep')?.value || '1', 10) || 1);
    const nx = currentEditingBuilding.x + dx * step;
    const ny = currentEditingBuilding.y + dy * step;

    const maxCols = Math.floor(WORLD_WIDTH / logicalGridSize);
    const maxRows = Math.floor(WORLD_HEIGHT / logicalGridSize);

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
    autosaveState();
    // Keep popup in the same screen position when moving via popup controls
}

function shiftAllBuildings(dx, dy) {
    // Read step from adjust popup first, fall back to toolbar step if present
    const stepInput = document.getElementById('adjustStep') || document.getElementById('moveAllStep');
    const step = Math.max(1, parseInt(stepInput?.value || '1', 10) || 1);
    const shiftX = dx * step;
    const shiftY = dy * step;

    const maxCols = Math.floor(WORLD_WIDTH / logicalGridSize);
    const maxRows = Math.floor(WORLD_HEIGHT / logicalGridSize);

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
    autosaveState();
    closeAdjustAllPopup();
    alert('Rotated all buildings 90° clockwise');
}

function autoSavePopup() {
    if (!currentEditingBuilding) return;

    const level = parseInt(document.getElementById('popupLevel').value) || 1;
    currentEditingBuilding.level = Math.max(1, Math.min(50, level));

    const unitName = document.getElementById('popupUnits').value;
    const count = parseInt(document.querySelector('.armyCardBattalionInput').value) || 0;

    if (unitName && unitName !== '-' && count > 0) {
        currentEditingBuilding.units = [{ name: unitName, count }];
    } else {
        currentEditingBuilding.units = [];
    }

    updatePopupGarrison();
    renderBase();
    autosaveState();
}

function rotatePopupBuilding() {
    if (!currentEditingBuilding) return;

    const def = BUILDING_TYPES[currentEditingBuilding.type];
    if (!def.canRotate) return;

    currentEditingBuilding.state = ((currentEditingBuilding.state || 0) + 1) % def.doorPositions;
    document.getElementById('popupState').textContent = currentEditingBuilding.state;
    // rotating a tower can change door-facing cells — invalidate wall cache
    wallCacheValid = false;
    renderBase();
    autosaveState();
}

function updatePopupGarrison() {
    if (!currentEditingBuilding) return;

    const def = BUILDING_TYPES[currentEditingBuilding.type];
    const level = parseInt(document.getElementById('popupLevel').value) || 1;
    // If tower is in doorless state (8), it cannot hold troops: hide selectors and show warning
    const isDoorlessTower = (currentEditingBuilding.type === 'tower' && Number(currentEditingBuilding.state) === 8);

    // Toggle armyCardBattalionHolder row(s)
    try {
        const holders = document.querySelectorAll('.armyCardBattalionHolder');
        holders.forEach(h => { h.style.display = isDoorlessTower ? 'none' : ''; });
    } catch (e) { /* ignore */ }

    // Toggle popupUnits and garrison display
    const popupUnitsEl = document.getElementById('popupUnits');
    const popupGarrisonEl = document.getElementById('popupGarrison');
    const popupWarning = document.getElementById('popupGarrisonWarning');
    if (isDoorlessTower) {
        if (popupGarrisonEl) popupGarrisonEl.textContent = 'N/A';
        if (popupUnitsEl) { popupUnitsEl.value = '-'; popupUnitsEl.style.display = 'none'; }
        const input = document.querySelector('.armyCardBattalionInput'); if (input) { input.value = ''; input.style.display = 'none'; }
        if (popupWarning) popupWarning.style.display = 'block';
        updateUnitPreview('-');
        return;
    } else {
        if (popupUnitsEl) popupUnitsEl.style.display = '';
        const input = document.querySelector('.armyCardBattalionInput'); if (input) input.style.display = '';
        if (popupWarning) popupWarning.style.display = 'none';
    }

    let capacity = def.baseGarrison + def.garrisonPerLevel * level;

    const unitName = document.getElementById('popupUnits').value;
    const count = parseInt(document.querySelector('.armyCardBattalionInput').value) || 0;
    if (unitName !== '-' && count > 0 && Units[unitName]) {
        const weight = parseInt(Units[unitName].Weight) || 0;
        capacity -= count * weight;
    }

    document.getElementById('popupGarrison').textContent = Math.max(0, capacity);
}

// ───────────────────────────────────────────────
// Drawing & logic
// ───────────────────────────────────────────────

function resizeCanvas() {
    const container = document.getElementById('canvasContainer');
    if (!container) return;

    canvas.width = WORLD_WIDTH * scale;
    canvas.height = WORLD_HEIGHT * scale;
    canvas.style.width = (WORLD_WIDTH * scale) + 'px';
    canvas.style.height = (WORLD_HEIGHT * scale) + 'px';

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
            minScale = Math.min(1, container.clientWidth / WORLD_WIDTH);
        }
    } catch (e) { /* ignore */ }
    scale = Math.max(minScale, Math.min(scale, 10));
    document.getElementById('zoomLevel').textContent = Math.round(scale * 100) + '%';
    resizeCanvas();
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

function onClick() {
    // Mode-based click actions removed — use popup to delete/rotate buildings.

    if (selectedBuildingType) {
        const canPlace = canPlaceBuilding(mouseGridX, mouseGridY, selectedBuildingType);
        if (canPlace) {
            placeBuilding(selectedBuildingType, mouseGridX, mouseGridY, 0, 0, 1);
            renderBase();
            return;
        }

        // If placement is invalid but the click is on an existing building,
        // cancel selection and act on that building as if no type was selected.
        for (let b of baseState.buildings) {
            if (mouseGridX >= b.x && mouseGridX < b.x + b.width &&
                mouseGridY >= b.y && mouseGridY < b.y + b.height) {
                // Deselect the building tool
                selectedBuildingType = null;
                const buildingTypeSelect = document.getElementById('buildingTypeSelect');
                if (buildingTypeSelect) buildingTypeSelect.value = '';
                const disp = document.getElementById('selectedTypeDisplay');
                if (disp) disp.textContent = 'None';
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
        selectedBuildingType = null;
        const buildingTypeSelect = document.getElementById('buildingTypeSelect');
        if (buildingTypeSelect) buildingTypeSelect.value = '';
        const disp2 = document.getElementById('selectedTypeDisplay');
        if (disp2) disp2.textContent = 'None';
        needsRedraw = true;
        scheduleRedraw();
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

// Open a minimal popup for a cached wall allowing toggle of gate state
function openWallPopup(wall) {
    if (!wall) return;
    const pop = document.getElementById('buildingPopup');
    const overlay = document.getElementById('popupOverlay');
    if (!pop) return;

    // Save current children display states
    const children = Array.from(pop.children);
    const saved = children.map(el => ({ el, display: el.style.display || '' }));

    // Ensure title/state elements exist (create temporary if missing)
    const created = [];
    let titleEl = document.getElementById('popupTitle');
    if (!titleEl) {
        titleEl = document.createElement('div');
        titleEl.id = 'popupTitle';
        pop.appendChild(titleEl);
        created.push(titleEl);
    }
    titleEl.textContent = 'Wall';

    let stateEl = document.getElementById('popupState');
    if (!stateEl) {
        stateEl = document.createElement('div');
        stateEl.id = 'popupState';
        pop.appendChild(stateEl);
        created.push(stateEl);
    }
    stateEl.textContent = wall.state || 0;

    // Keep only the close button, title, state and a single toggle control; create them if missing
    const keepIds = new Set(['popupClose', 'popupTitle', 'popupState', 'popupToggleGate']);
    // create missing keep elements
    let closeBtn = document.getElementById('popupClose');
    if (!closeBtn) {
        closeBtn = document.createElement('button');
        closeBtn.id = 'popupClose';
        closeBtn.textContent = 'Close';
        pop.appendChild(closeBtn);
        created.push(closeBtn);
    }
    // Use a dedicated toggle button id so we don't clash with the rotate button used in other popups
    let toggleBtn = document.getElementById('popupToggleGate');
    if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.id = 'popupToggleGate';
        pop.appendChild(toggleBtn);
        created.push(toggleBtn);
    }

    // Hide all top-level children except those that contain our keep elements
    // First, compute the set of top-level child nodes to keep (ancestors of keep elements)
    const keepTopChildren = new Set();
    for (const id of keepIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        let top = el;
        while (top && top.parentNode && top.parentNode !== pop) top = top.parentNode;
        if (top && top.parentNode === pop) keepTopChildren.add(top);
    }

    // Ensure move controls and delete are hidden for wall popup even if they share the same
    // top-level container as the close button.
    const moveIds = ['moveUpBtn','moveDownBtn','moveLeftBtn','moveRightBtn','moveStep'];
    for (const id of moveIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        let top = el;
        while (top && top.parentNode && top.parentNode !== pop) top = top.parentNode;
        if (top && top.parentNode === pop) {
            // hide the whole top-level move container
            top.style.display = 'none';
            // ensure it's not in the keep set
            keepTopChildren.delete(top);
        } else {
            el.style.display = 'none';
        }
    }
    const delBtn = document.getElementById('popupDelete');
    if (delBtn) {
        let top = delBtn;
        while (top && top.parentNode && top.parentNode !== pop) top = top.parentNode;
        if (top && top.parentNode === pop) { top.style.display = 'none'; keepTopChildren.delete(top); }
        else delBtn.style.display = 'none';
    }

    // Ensure rotate control is hidden for wall popup (never allow rotate on walls)
    const rotateEl = document.getElementById('popupRotateBtn');
    if (rotateEl) {
        let topR = rotateEl;
        while (topR && topR.parentNode && topR.parentNode !== pop) topR = topR.parentNode;
        if (topR && topR.parentNode === pop) { topR.style.display = 'none'; keepTopChildren.delete(topR); }
        else rotateEl.style.display = 'none';
    }

    for (const c of children) {
        if (!keepTopChildren.has(c)) c.style.display = 'none';
    }

    // Configure toggle button
    const prevToggleText = toggleBtn ? toggleBtn.textContent : null;
    const prevToggleHandler = toggleBtn ? toggleBtn.onclick : null;
    if (toggleBtn) {
        toggleBtn.style.display = 'inline-block';
        toggleBtn.textContent = 'Toggle Gate';
        toggleBtn.onclick = () => {
            wall.state = (wall.state === 1) ? 0 : 1;
            if (stateEl) stateEl.textContent = wall.state || 0;
            // Persist toggle: cached walls use wall.cacheKey -> wallOverrides; real walls update baseState
            if (wall.cacheKey) {
                baseState.wallOverrides = baseState.wallOverrides || {};
                baseState.wallOverrides[wall.cacheKey] = wall.state;
                autosaveState();
            } else {
                // attempt to find a matching real wall in baseState.buildings by geometry
                for (let i = 0; i < baseState.buildings.length; i++) {
                    const bw = baseState.buildings[i];
                    if (!bw || bw.type !== 'wall') continue;
                    if (bw.orient === 'diagonal' && Array.isArray(bw.cells) && Array.isArray(wall.cells)) {
                        const sigA = (bw.cells || []).map(c => `${c.x},${c.y}`).sort().join('|');
                        const sigB = (wall.cells || []).map(c => `${c.x},${c.y}`).sort().join('|');
                        if (sigA === sigB) { bw.state = wall.state; autosaveState(); break; }
                    } else {
                        if (bw.x === wall.x && bw.y === wall.y && bw.width === wall.width && bw.height === wall.height) { bw.state = wall.state; autosaveState(); break; }
                    }
                }
            }
            try { ensureGatesForEnclosedRegions(); } catch (e) { console.error('ensure after popup toggle failed', e); }
            renderBase();
        };
    }

    pop.style.display = 'block'; pop.style.position = 'fixed'; pop.style.transform = 'none';
    if (overlay) overlay.style.display = 'block';

    // restore function
    const restore = () => {
        for (const s of saved) s.el.style.display = s.display;
        if (toggleBtn) { toggleBtn.textContent = prevToggleText || ''; toggleBtn.onclick = prevToggleHandler; }
        if (overlay) overlay.style.display = 'none';
        pop.style.display = 'none';
        // remove any temporary elements we created
        if (Array.isArray(created)) {
            for (const el of created) {
                if (el && el.parentNode) el.parentNode.removeChild(el);
            }
        }
    };

    // Wire close to restore
    closeBtn = document.getElementById('popupClose');
    if (closeBtn) {
        const prevClose = closeBtn.onclick;
        closeBtn.onclick = () => { if (typeof prevClose === 'function') prevClose(); restore(); };
    }
    if (overlay) {
        const onOverlay = (e) => { overlay.removeEventListener('click', onOverlay); restore(); };
        overlay.addEventListener('click', onOverlay);
    }
}

function renderBase() {
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(scale, scale);

    const visibleW = canvas.width / scale;
    const visibleH = canvas.height / scale;

    ctx.fillStyle = "#0a1f0a";
    ctx.fillRect(0, 0, visibleW, visibleH);

    ctx.strokeStyle = "#ff8800";
    ctx.lineWidth = 2 / scale;
    for (let x = 0; x < visibleW; x += logicalGridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, visibleH);
        ctx.stroke();
    }
    for (let y = 0; y < visibleH; y += logicalGridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(visibleW, y);
        ctx.stroke();
    }

    if (mouseGridX >= -100 && mouseGridY >= -100) {
        const hx = mouseGridX * logicalGridSize;
        const hy = mouseGridY * logicalGridSize;

        let fillColor = "rgba(100, 180, 255, 0.25)";
        let borderColor = "rgba(100, 180, 255, 0.7)";

        // Simplified hover style (modes removed)

        ctx.fillStyle = fillColor;
        ctx.fillRect(hx, hy, logicalGridSize, logicalGridSize);

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 3 / scale;
        ctx.strokeRect(hx, hy, logicalGridSize, logicalGridSize);
    }

    // Draw all non-wall buildings
    baseState.buildings.forEach(b => {
        if (b.type !== 'wall') drawBuilding(b);
    });

    // Draw walls from cache
    if (!wallCacheValid) {
        updateWallCache();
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

        ctx.fillStyle = 'white';
        ctx.font = `${16 / scale}px Arial`;
        ctx.fillText(def.id.toUpperCase(), px + 8, py + 28);

        ctx.globalAlpha = 1.0;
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

function drawBuilding(b) {
    if (b.type === 'wall') return; // drawn in drawTowerConnections

    const def = BUILDING_TYPES[b.type];
    if (!def) return;

    const px = b.x * logicalGridSize;
    const py = b.y * logicalGridSize;
    const w = b.width * logicalGridSize;
    const h = b.height * logicalGridSize;

    ctx.save();

    ctx.fillStyle = def.color;
    ctx.fillRect(px, py, w, h);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 / scale;
    ctx.strokeRect(px, py, w, h);

    // Row heights (logical)
    const topRowHeight = h * 0.15;
    const centerRowHeight = h * 0.70;
    const bottomRowHeight = h * 0.15;

    // Top row: name + level
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(px, py, w, topRowHeight);
    ctx.fillStyle = 'white';
    ctx.font = `${Math.min(14 / scale, topRowHeight * 0.8)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${def.id.toUpperCase()} Lv${b.level || 1}`, px + w / 2, py + topRowHeight / 2);

    // Center row: unit icon (centered)
    if (b.units && b.units.length > 0) {
        const u = b.units[0];
        const img = unitImages[u.name];
        if (img && img.complete) {
            const iconSize = Math.min(w, h) * 0.70;
            const iconX = px + (w - iconSize) / 2;
            const iconY = py + topRowHeight + (centerRowHeight - iconSize) / 2;

            ctx.drawImage(img, iconX, iconY, iconSize, iconSize);
        }
    }

    // Bottom row: unit count
    if (b.units && b.units.length > 0) {
        const u = b.units[0];
        const bottomY = py + h - bottomRowHeight;

        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(px, bottomY, w, bottomRowHeight);

        ctx.fillStyle = 'white';
        ctx.font = `${Math.min(14 / scale, bottomRowHeight * 0.8)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`x${u.count || 1}`, px + w / 2, bottomY + bottomRowHeight / 2);
    }

    drawDoor(ctx, b.x, b.y, b.type, b.state || 0);

    ctx.restore();
}

function drawDoor(ctx, gx, gy, type, state) {
    if (type !== 'tower' && type !== 'keep') return;

    const px = gx * logicalGridSize;
    const py = gy * logicalGridSize;
    const w = BUILDING_TYPES[type].size.w * logicalGridSize;
    const h = BUILDING_TYPES[type].size.h * logicalGridSize;

    const doorSize = logicalGridSize * 0.7;
    ctx.fillStyle = '#ff4444';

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
        else if (state === 8) { dx = w / 2; dy = h / 2; ctx.fillStyle = '#545454' }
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
        // Ensure wallOverrides exists after loading (backwards compatibility)
        baseState.wallOverrides = baseState.wallOverrides || {};
        // Normalize override values to numeric 0/1
        for (const k of Object.keys(baseState.wallOverrides)) {
            baseState.wallOverrides[k] = Number(baseState.wallOverrides[k]) || 0;
        }
        wallCacheValid = false;
        renderBase();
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
            // Ensure wallOverrides exists after loading (backwards compatibility)
            baseState.wallOverrides = baseState.wallOverrides || {};
            for (const k of Object.keys(baseState.wallOverrides)) {
                baseState.wallOverrides[k] = Number(baseState.wallOverrides[k]) || 0;
            }
            wallCacheValid = false;
            renderBase();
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