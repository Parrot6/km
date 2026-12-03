"use strict";
/* KM Map Stitcher — layered chunk compositor.
   Chunk offsets (x, y) are the position of the chunk's UNTRIMMED top-left
   corner in world coordinates (from the registration solve in the manifest).
   Bulk trim source-crops every chunk when drawn; the drawn position is
   compensated by (+trim.left, +trim.top) so the map content stays anchored
   exactly where it was — only the framing shrinks. Stored offsets never
   change when trim changes. */
const CHUNK_W = 1280, CHUNK_H = 720;
const LS_KEY = "mapstitcher-layout-v1";
const BG = "#385251";

const cv = document.getElementById("cv");
const ctx = cv.getContext("2d");
const stage = document.getElementById("stage");

let state = null;          // { trim:{left,right,top,bottom}, chunks:[{file,x,y,z,visible,img,loaded}] }
let view = { scale: 0.1, ox: 0, oy: 0 };  // screen = (world - o) * scale
let selected = null;       // chunk object or null
let loadedCount = 0;

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function freshDefault() {
  const d = JSON.parse(JSON.stringify(window.DEFAULT_LAYOUT));
  d.chunks.forEach(c => { c.img = null; c.loaded = false; });
  return d;
}

function loadState() {
  let s = null;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      const base = freshDefault();
      const byFile = {};
      base.chunks.forEach(c => byFile[c.file] = c);
      if (saved && Array.isArray(saved.chunks)) {
        saved.chunks.forEach(sc => {
          const c = byFile[sc.file];
          if (c) { c.x = +sc.x || 0; c.y = +sc.y || 0; c.z = +sc.z || 0; c.visible = sc.visible !== false; }
        });
      }
      if (saved && saved.trim) base.trim = sanitizeTrim(saved.trim, false);
      s = base;
    }
  } catch (e) { /* fall through to default */ }
  return s || freshDefault();
}

function sanitizeTrim(t, writeBack) {
  const out = {
    left: clamp(Math.round(+t.left) || 0, 0, CHUNK_W - 1),
    right: clamp(Math.round(+t.right) || 0, 0, CHUNK_W - 1),
    top: clamp(Math.round(+t.top) || 0, 0, CHUNK_H - 1),
    bottom: clamp(Math.round(+t.bottom) || 0, 0, CHUNK_H - 1)
  };
  if (out.left + out.right > CHUNK_W - 1) out.right = CHUNK_W - 1 - out.left;
  if (out.top + out.bottom > CHUNK_H - 1) out.bottom = CHUNK_H - 1 - out.top;
  if (writeBack) {
    $("trimLeft").value = out.left; $("trimRight").value = out.right;
    $("trimTop").value = out.top; $("trimBottom").value = out.bottom;
  }
  return out;
}

function save() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      trim: state.trim,
      chunks: state.chunks.map(c => ({ file: c.file, x: c.x, y: c.y, z: c.z, visible: c.visible }))
    }));
  } catch (e) { /* storage full/blocked — session still works */ }
}

function layoutJSON() {
  return {
    trim: { left: state.trim.left, right: state.trim.right, top: state.trim.top, bottom: state.trim.bottom },
    chunks: state.chunks.slice().sort((a, b) => a.z - b.z)
      .map(c => ({ file: c.file, x: Math.round(c.x), y: Math.round(c.y), z: c.z, visible: c.visible }))
  };
}

function drawnRect(c) {
  const t = state.trim;
  return {
    dx: c.x + t.left, dy: c.y + t.top,
    dw: CHUNK_W - t.left - t.right, dh: CHUNK_H - t.top - t.bottom
  };
}

function drawChunk(g, c, originX, originY) {
  if (!c.loaded || !c.visible) return;
  const t = state.trim;
  const sw = CHUNK_W - t.left - t.right, sh = CHUNK_H - t.top - t.bottom;
  if (sw <= 0 || sh <= 0) return;
  g.drawImage(c.img, t.left, t.top, sw, sh, c.x + t.left - originX, c.y + t.top - originY, sw, sh);
}

function worldBounds() {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, any = false;
  state.chunks.forEach(c => {
    if (!c.visible) return;
    const r = drawnRect(c);
    x0 = Math.min(x0, r.dx); y0 = Math.min(y0, r.dy);
    x1 = Math.max(x1, r.dx + r.dw); y1 = Math.max(y1, r.dy + r.dh); any = true;
  });
  if (!any) state.chunks.forEach(c => {
    const r = drawnRect(c);
    x0 = Math.min(x0, r.dx); y0 = Math.min(y0, r.dy);
    x1 = Math.max(x1, r.dx + r.dw); y1 = Math.max(y1, r.dy + r.dh);
  });
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

function render() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = BG; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(view.scale * dpr, 0, 0, view.scale * dpr, -view.ox * view.scale * dpr, -view.oy * view.scale * dpr);
  const sorted = state.chunks.slice().sort((a, b) => a.z - b.z);
  sorted.forEach(c => drawChunk(ctx, c, 0, 0));
  if (selected) {
    const r = drawnRect(selected);
    ctx.lineWidth = 3 / view.scale;
    ctx.strokeStyle = "#ffd94d";
    ctx.strokeRect(r.dx, r.dy, r.dw, r.dh);
  }
}

function fitView() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  const b = worldBounds();
  view.scale = clamp(Math.min(w / b.w, h / b.h) * 0.99, 0.01, 3);
  view.ox = b.x0 + b.w / 2 - w / view.scale / 2;
  view.oy = b.y0 + b.h / 2 - h / view.scale / 2;
  render();
}

function view100() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const b = worldBounds();
  view.scale = 1;
  view.ox = b.x0 + b.w / 2 - w / 2;
  view.oy = b.y0 + b.h / 2 - h / 2;
  render();
}

function screenToWorld(px, py) {
  const r = cv.getBoundingClientRect();
  return { x: view.ox + (px - r.left) / view.scale, y: view.oy + (py - r.top) / view.scale };
}

function hitTest(wx, wy) {
  const sorted = state.chunks.slice().sort((a, b) => b.z - a.z);
  for (const c of sorted) {
    if (!c.visible) continue;
    const r = drawnRect(c);
    if (wx >= r.dx && wx < r.dx + r.dw && wy >= r.dy && wy < r.dy + r.dh) return c;
  }
  return null;
}

/* ---------- selection / list UI ---------- */
function select(c) {
  selected = c;
  const dis = !c;
  $("inX").disabled = dis; $("inY").disabled = dis;
  $("btnZUp").disabled = dis; $("btnZDown").disabled = dis;
  if (c) {
    $("selInfo").textContent = c.file + " — x " + Math.round(c.x) + ", y " + Math.round(c.y) + ", z " + c.z;
    $("inX").value = Math.round(c.x); $("inY").value = Math.round(c.y);
  } else {
    $("selInfo").textContent = "None selected — click a chunk on the canvas or in the list.";
  }
  document.querySelectorAll("#chunkList li").forEach(li => {
    li.classList.toggle("sel", !!c && li.dataset.file === c.file);
  });
  render();
}

function buildList() {
  const ul = $("chunkList");
  ul.innerHTML = "";
  const sorted = state.chunks.slice().sort((a, b) => b.z - a.z);
  sorted.forEach(c => {
    const li = document.createElement("li");
    li.dataset.file = c.file;
    if (!c.visible) li.className = "off";
    const eye = document.createElement("button");
    eye.type = "button"; eye.textContent = c.visible ? "👁" : "🚫";
    eye.title = c.visible ? "Hide chunk" : "Show chunk";
    eye.addEventListener("click", ev => {
      ev.stopPropagation();
      c.visible = !c.visible; save(); buildList(); render();
    });
    const nm = document.createElement("span");
    nm.className = "nm"; nm.textContent = c.file;
    const zv = document.createElement("span");
    zv.className = "zv"; zv.textContent = "z " + c.z;
    const dn = document.createElement("button");
    dn.type = "button"; dn.textContent = "▼"; dn.title = "Lower (draw earlier)";
    dn.addEventListener("click", ev => { ev.stopPropagation(); shiftZ(c, -1); });
    const up = document.createElement("button");
    up.type = "button"; up.textContent = "▲"; up.title = "Raise (draw on top)";
    up.addEventListener("click", ev => { ev.stopPropagation(); shiftZ(c, 1); });
    li.append(eye, nm, zv, dn, up);
    li.addEventListener("click", () => select(c));
    ul.appendChild(li);
  });
  $("chunkCount").textContent = "(" + state.chunks.length + ")";
}

function shiftZ(c, dir) {
  const sorted = state.chunks.slice().sort((a, b) => a.z - b.z);
  const i = sorted.indexOf(c);
  const j = i + dir;
  if (j < 0 || j >= sorted.length) return;
  const other = sorted[j];
  const t = c.z; c.z = other.z; other.z = t;
  save(); buildList(); select(c);
}

/* ---------- pointer / wheel / keys ---------- */
let drag = null;
cv.addEventListener("pointerdown", e => {
  cv.setPointerCapture(e.pointerId);
  const w = screenToWorld(e.clientX, e.clientY);
  const hit = e.altKey ? null : hitTest(w.x, w.y);
  if (hit) {
    select(hit);
    drag = { mode: "move", c: hit, sx: w.x, sy: w.y, cx: hit.x, cy: hit.y };
  } else {
    drag = { mode: "pan", sx: e.clientX, sy: e.clientY, ox: view.ox, oy: view.oy };
  }
});
cv.addEventListener("pointermove", e => {
  if (!drag) return;
  if (drag.mode === "move") {
    const w = screenToWorld(e.clientX, e.clientY);
    drag.c.x = Math.round(drag.cx + (w.x - drag.sx));
    drag.c.y = Math.round(drag.cy + (w.y - drag.sy));
    $("inX").value = drag.c.x; $("inY").value = drag.c.y;
    $("selInfo").textContent = drag.c.file + " — x " + drag.c.x + ", y " + drag.c.y + ", z " + drag.c.z;
    render();
  } else {
    view.ox = drag.ox - (e.clientX - drag.sx) / view.scale;
    view.oy = drag.oy - (e.clientY - drag.sy) / view.scale;
    render();
  }
});
cv.addEventListener("pointerup", () => { if (drag && drag.mode === "move") save(); drag = null; });
cv.addEventListener("wheel", e => {
  e.preventDefault();
  const before = screenToWorld(e.clientX, e.clientY);
  view.scale = clamp(view.scale * Math.exp(-e.deltaY * 0.0012), 0.01, 3);
  const r = cv.getBoundingClientRect();
  view.ox = before.x - (e.clientX - r.left) / view.scale;
  view.oy = before.y - (e.clientY - r.top) / view.scale;
  render();
}, { passive: false });

document.addEventListener("keydown", e => {
  if (!selected) return;
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  const step = e.shiftKey ? 10 : 1;
  let used = true;
  if (e.key === "ArrowLeft") selected.x -= step;
  else if (e.key === "ArrowRight") selected.x += step;
  else if (e.key === "ArrowUp") selected.y -= step;
  else if (e.key === "ArrowDown") selected.y += step;
  else used = false;
  if (used) {
    e.preventDefault();
    $("inX").value = selected.x; $("inY").value = selected.y;
    $("selInfo").textContent = selected.file + " — x " + selected.x + ", y " + selected.y + ", z " + selected.z;
    save(); render();
  }
});

/* ---------- controls ---------- */
$("inX").addEventListener("change", () => { if (selected) { selected.x = Math.round(+$("inX").value) || 0; save(); select(selected); } });
$("inY").addEventListener("change", () => { if (selected) { selected.y = Math.round(+$("inY").value) || 0; save(); select(selected); } });
$("btnZUp").addEventListener("click", () => { if (selected) shiftZ(selected, 1); });
$("btnZDown").addEventListener("click", () => { if (selected) shiftZ(selected, -1); });
$("btnFit").addEventListener("click", fitView);
$("btn100").addEventListener("click", view100);
$("btnReset").addEventListener("click", () => {
  if (!confirm("Reset to the original registered layout and zero trim?")) return;
  try { localStorage.removeItem(LS_KEY); } catch (e) {}
  const imgs = {};
  state.chunks.forEach(c => imgs[c.file] = { img: c.img, loaded: c.loaded });
  state = freshDefault();
  state.chunks.forEach(c => { if (imgs[c.file]) { c.img = imgs[c.file].img; c.loaded = imgs[c.file].loaded; } });
  $("trimLeft").value = 0; $("trimRight").value = 0; $("trimTop").value = 0; $("trimBottom").value = 0;
  selected = null; select(null); buildList(); save(); fitView();
});

["Left", "Right", "Top", "Bottom"].forEach(side => {
  $("trim" + side).addEventListener("change", () => {
    const t = {
      left: $("trimLeft").value, right: $("trimRight").value,
      top: $("trimTop").value, bottom: $("trimBottom").value
    };
    state.trim = sanitizeTrim(t, true);
    save(); render();
  });
});

$("btnExportPng").addEventListener("click", () => {
  const b = worldBounds();
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(b.w)); off.height = Math.max(1, Math.round(b.h));
  const g = off.getContext("2d");
  g.fillStyle = BG; g.fillRect(0, 0, off.width, off.height);
  state.chunks.slice().sort((a, c) => a.z - c.z).forEach(c => drawChunk(g, c, b.x0, b.y0));
  off.toBlob(blob => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "km-map-stitch.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, "image/png");
});

function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: type || "application/json" }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

$("btnExportJson").addEventListener("click", () => {
  const txt = JSON.stringify(layoutJSON(), null, 1);
  $("importText").value = txt;
  $("importPanel").hidden = false;
  download("map-stitcher-layout.json", txt);
});
$("btnImportToggle").addEventListener("click", () => { $("importPanel").hidden = !$("importPanel").hidden; });

function applyLayout(data) {
  let chunksArr = null, trim = null;
  if (Array.isArray(data)) chunksArr = data;
  else if (data && Array.isArray(data.chunks)) { chunksArr = data.chunks; trim = data.trim; }
  if (!chunksArr) throw new Error("no chunks array");
  const byFile = {};
  state.chunks.forEach(c => byFile[c.file] = c);
  let applied = 0;
  chunksArr.forEach(sc => {
    const c = byFile[sc.file];
    if (c) { c.x = +sc.x || 0; c.y = +sc.y || 0; c.z = +sc.z || 0; c.visible = sc.visible !== false; applied++; }
  });
  if (!applied) throw new Error("no chunk names matched");
  if (trim) {
    state.trim = sanitizeTrim(trim, true);
  }
  save(); buildList(); select(null); render();
  return applied;
}

$("btnImportApply").addEventListener("click", () => {
  try {
    const n = applyLayout(JSON.parse($("importText").value));
    $("importMsg").textContent = "Applied " + n + " chunks.";
  } catch (e) { $("importMsg").textContent = "Import failed: " + e.message; }
});
$("importFile").addEventListener("change", () => {
  const f = $("importFile").files[0];
  if (!f) return;
  f.text().then(txt => {
    try {
      const n = applyLayout(JSON.parse(txt));
      $("importMsg").textContent = "Applied " + n + " chunks from file.";
    } catch (e) { $("importMsg").textContent = "Import failed: " + e.message; }
  });
});

/* ---------- boot ---------- */
function init() {
  state = loadState();
  $("trimLeft").value = state.trim.left; $("trimRight").value = state.trim.right;
  $("trimTop").value = state.trim.top; $("trimBottom").value = state.trim.bottom;
  buildList();
  state.chunks.forEach(c => {
    const img = new Image();
    img.onload = () => {
      c.loaded = true; loadedCount++;
      $("loadStatus").textContent = loadedCount + " / " + state.chunks.length + " chunks loaded";
      render();
    };
    img.onerror = () => { $("loadStatus").textContent = "FAILED to load " + c.file; };
    img.src = "chunks/" + c.file;
    c.img = img;
  });
  fitView();
  window.addEventListener("resize", render);
}
init();

/* Test/debug hook (also handy in devtools). */
window.MapStitcher = {
  getState: () => JSON.parse(JSON.stringify({ trim: state.trim, chunks: state.chunks.map(c => ({ file: c.file, x: c.x, y: c.y, z: c.z, visible: c.visible, loaded: c.loaded })) })),
  drawnRect: file => { const c = state.chunks.find(k => k.file === file); return c ? drawnRect(c) : null; },
  applyLayout, layoutJSON,
  setTrim: t => { state.trim = sanitizeTrim(t, true); save(); render(); },
  select: file => select(state.chunks.find(k => k.file === file) || null),
  fitView, view100
};
