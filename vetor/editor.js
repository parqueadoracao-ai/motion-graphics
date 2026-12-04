<script>
// Vetor — editor vetorial (Paper.js). Fonte: vetor/editor.js, embutido no HTML pelo build.
{
const P = paper;
const $ = (id) => document.getElementById(id);
const ACC = "#4F8CFF";
const toast = (t) => { const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 3200); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const typing = (e) => { const t = e.target; return t.tagName === "TEXTAREA" || t.isContentEditable || (t.tagName === "INPUT" && /^(text|number|search|email|url)$/i.test(t.type)); };

// ---------- estado ----------
const ed = {
  ready: false, active: false,
  tool: "select", prevTool: null,
  ab: { x: 0, y: 0, w: 1000, h: 1000 },
  name: "Sem título", dirty: false, fh: null,
  sel: [],
  nodePath: null,
  hist: [], hi: -1,
  clip: null,
  style: { fill: "#1d3557", stroke: "#000000", sw: 2, op: 1, cap: "round", dash: "" },
  opt: {
    shape: "ret", sp: {}, brush: "redondo", bSize: 14, bSmooth: 50, bOp: 100,
    pSmooth: 50, pClose: false, eSize: 24, eMode: "area", eAll: true,
    font: "Inter, Arial, sans-serif", fSize: 64, fWeight: "700", fAlign: "left", fLead: 1.2,
  },
};
let bgL, uiL; // camadas internas: prancheta (embaixo) e interface (em cima)

// ---------- ícones (traço 24×24) ----------
const I = {
  select: '<path d="M5 3l14 8-6 1.6L10 19z"/>',
  node: '<path d="M4 20C8 8 16 16 20 4"/><rect x="2.5" y="18.5" width="3" height="3"/><rect x="18.5" y="2.5" width="3" height="3"/><circle cx="12" cy="12" r="1.6"/>',
  pen: '<path d="M12 3l5 9-5 9-5-9z"/><circle cx="12" cy="12" r="1.5"/><path d="M12 3v7"/>',
  pencil: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
  brush: '<path d="M20 4c-3 1-8 6-10 9l2 2c3-2 8-7 9-10z"/><path d="M9 14c-3 0-4 2-4 4s-1 2-2 2c3 1 7 0 7-4z"/>',
  shape: '<rect x="3" y="10" width="11" height="11" rx="1"/><circle cx="15" cy="8" r="5"/>',
  text: '<path d="M5 5h14M12 5v15M9 20h6"/>',
  eraser: '<path d="M8 20l-4-4L15 5l5 5-9 10z"/><path d="M11 20h9M9 10l5 5"/>',
  knife: '<path d="M3 21L14 10l3 3L6 21z"/><path d="M14 10l6-6c1 3 0 6-3 9"/>',
  crop: '<path d="M6 2v16h16"/><path d="M2 6h16v16"/>',
  eyedrop: '<path d="M14 4l6 6-2 2-6-6z"/><path d="M12 8l-8 8v4h4l8-8"/>',
  zoom: '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6M10 7v6M7 10h6"/>',
  hand: '<path d="M8 13V5a1.5 1.5 0 013 0v6V4a1.5 1.5 0 013 0v7V6a1.5 1.5 0 013 0v8c0 4-3 7-6.5 7S6 19 4.5 16L3 13.5a1.5 1.5 0 012.5-1.5L8 14"/>',
};
const SHI = {
  ret: '<rect x="3" y="5" width="18" height="14" rx="1"/>', eli: '<ellipse cx="12" cy="12" rx="9" ry="7"/>',
  tri: '<path d="M12 4l9 16H3z"/>', los: '<path d="M12 3l8 9-8 9-8-9z"/>', tra: '<path d="M7 6h10l4 13H3z"/>',
  pol: '<path d="M12 3l8 5v8l-8 5-8-5V8z"/>', est: '<path d="M12 3l2.6 6 6.4.6-4.9 4.3 1.5 6.4L12 17l-5.6 3.3 1.5-6.4L3 9.6 9.4 9z"/>',
  ros: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', piz: '<path d="M12 12V3a9 9 0 11-9 9z"/>',
  set: '<path d="M3 9h10V5l8 7-8 7v-4H3z"/>', cor: '<path d="M12 20S3 14 3 8.5A4.5 4.5 0 0112 7a4.5 4.5 0 019 1.5C21 14 12 20 12 20z"/>',
  got: '<path d="M12 3c3 4 6 8 6 11a6 6 0 01-12 0c0-3 3-7 6-11z"/>', bal: '<path d="M4 5h16v10H10l-4 4v-4H4z"/>',
  eng: '<path d="M12 2l2 3 3-1 1 3 3 1-1 3 3 2-3 2 1 3-3 1-1 3-3-1-2 3-2-3-3 1-1-3-3-1 1-3-3-2 3-2-1-3 3-1 1-3 3 1z"/><circle cx="12" cy="12" r="3"/>',
  lua: '<path d="M15 3a9 9 0 100 18A7 7 0 0115 3z"/>', nuv: '<path d="M7 18h11a4 4 0 000-8 6 6 0 00-11-1 4.5 4.5 0 000 9z"/>',
  lin: '<path d="M4 20L20 4"/>',
};
const svgI = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

// ---------- formas paramétricas ----------
const R = (x, y, w, h) => new P.Rectangle(x, y, w, h);
const fitTo = (it, w, h) => { it.bounds = R(-w / 2, -h / 2, Math.max(w, 0.01), Math.max(h, 0.01)); return it; };
const rev = (p) => { p.reverse(); return p; };
const poly = (pts) => new P.Path({ segments: pts, closed: true });
const ring = (n, rx, ry, rot = -90) => Array.from({ length: n }, (_, i) => { const a = ((rot + (360 * i) / n) * Math.PI) / 180; return [Math.cos(a) * rx, Math.sin(a) * ry]; });
const SH = {
  ret: { n: "Retângulo", p: { r: 0 }, ui: [["r", "Raio dos cantos", 0, 1000, 1]],
    g: (w, h, p) => new P.Path.Rectangle({ rectangle: R(-w / 2, -h / 2, w, h), radius: Math.min(p.r, w / 2, h / 2) }) },
  eli: { n: "Elipse", g: (w, h) => new P.Path.Ellipse(R(-w / 2, -h / 2, w, h)) },
  tri: { n: "Triângulo", p: { t: 50 }, ui: [["t", "Topo (%)", 0, 100, 1]],
    g: (w, h, p) => poly([[-w / 2 + (w * p.t) / 100, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) },
  los: { n: "Losango", g: (w, h) => poly([[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]]) },
  tra: { n: "Trapézio", p: { t: 25 }, ui: [["t", "Recuo do topo (%)", 0, 50, 1]],
    g: (w, h, p) => poly([[-w / 2 + (w * p.t) / 100, -h / 2], [w / 2 - (w * p.t) / 100, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) },
  pol: { n: "Polígono", p: { n: 6 }, ui: [["n", "Lados", 3, 40, 1]], g: (w, h, p) => fitTo(poly(ring(p.n, 1, 1)), w, h) },
  est: { n: "Estrela", p: { n: 5, i: 45 }, ui: [["n", "Pontas", 3, 40, 1], ["i", "Raio interno (%)", 5, 95, 1]],
    g: (w, h, p) => { const o = ring(p.n, 1, 1), q = ring(p.n, p.i / 100, p.i / 100, -90 + 180 / p.n); const pts = []; o.forEach((v, i) => pts.push(v, q[i])); const s = poly(pts); s.scale(w / 2, h / 2, new P.Point(0, 0)); return s; } },
  ros: { n: "Rosca", p: { i: 50 }, ui: [["i", "Furo (%)", 5, 95, 1]],
    g: (w, h, p) => new P.CompoundPath({ children: [new P.Path.Ellipse(R(-w / 2, -h / 2, w, h)), rev(new P.Path.Ellipse(R((-w / 2) * p.i / 100, (-h / 2) * p.i / 100, (w * p.i) / 100, (h * p.i) / 100)))], fillRule: "evenodd" }) },
  piz: { n: "Pizza", p: { a: 270 }, ui: [["a", "Ângulo", 1, 359, 1]],
    g: (w, h, p) => { const pts = [[0, 0]]; const n = Math.max(8, Math.round(p.a / 6)); for (let i = 0; i <= n; i++) { const a = ((-90 + (p.a * i) / n) * Math.PI) / 180; pts.push([Math.cos(a), Math.sin(a)]); } const s = poly(pts); s.smooth({ type: "catmull-rom", from: 1, to: n + 1 }); s.firstSegment.handleIn = s.firstSegment.handleOut = null; s.segments[1].handleIn = null; s.lastSegment.handleOut = null; s.scale(w / 2, h / 2, new P.Point(0, 0)); return s; } },
  set: { n: "Seta", p: { c: 40, e: 40 }, ui: [["c", "Espessura (%)", 5, 100, 1], ["e", "Ponta (%)", 5, 95, 1]],
    g: (w, h, p) => { const t = (h * p.c) / 200, x = w / 2 - (w * p.e) / 100; return poly([[-w / 2, -t], [x, -t], [x, -h / 2], [w / 2, 0], [x, h / 2], [x, t], [-w / 2, t]]); } },
  cor: { n: "Coração", g: (w, h) => fitTo(new P.Path("M0 -0.45C0 -1 -1 -1.05 -1 -0.3C-1 0.25 -0.35 0.6 0 1C0.35 0.6 1 0.25 1 -0.3C1 -1.05 0 -1 0 -0.45Z"), w, h) },
  got: { n: "Gota", g: (w, h) => fitTo(new P.Path("M0 -1C0.25 -0.55 0.75 -0.15 0.75 0.28C0.75 0.7 0.4 1 0 1C-0.4 1 -0.75 0.7 -0.75 0.28C-0.75 -0.15 -0.25 -0.55 0 -1Z"), w, h) },
  bal: { n: "Balão de fala", p: { r: 18 }, ui: [["r", "Raio dos cantos", 0, 500, 1]],
    g: (w, h, p) => { const b = new P.Path.Rectangle({ rectangle: R(-w / 2, -h / 2, w, h * 0.78), radius: Math.min(p.r, w / 2, h * 0.39) }); const t = poly([[-w * 0.3, h * 0.2], [-w * 0.32, h / 2], [-w * 0.08, h * 0.2]]); const u = b.unite(t, { insert: false }); return u; } },
  eng: { n: "Engrenagem", p: { n: 10, i: 30 }, ui: [["n", "Dentes", 4, 40, 1], ["i", "Furo (%)", 0, 70, 1]],
    g: (w, h, p) => { const pts = []; const n = p.n; for (let k = 0; k < n; k++) { const a0 = (k / n) * 360 - 90, st = 360 / n; [[a0, 0.78], [a0 + st * 0.15, 1], [a0 + st * 0.45, 1], [a0 + st * 0.6, 0.78]].forEach(([a, r]) => pts.push([Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r])); } let s = poly(pts); if (p.i > 0) s = new P.CompoundPath({ children: [s, rev(new P.Path.Circle(new P.Point(0, 0), p.i / 100))], fillRule: "evenodd" }); s.scale(w / 2, h / 2, new P.Point(0, 0)); return s; } },
  lua: { n: "Lua crescente", p: { c: 35 }, ui: [["c", "Recorte (%)", 5, 95, 1]],
    g: (w, h, p) => { const a = new P.Path.Circle(new P.Point(0, 0), 1), b = new P.Path.Circle(new P.Point((p.c / 100) * 1.6, -0.15), 0.95); return fitTo(a.subtract(b, { insert: false }), w, h); } },
  nuv: { n: "Nuvem", g: (w, h) => { let u = null; [[-0.55, 0.2, 0.42], [-0.15, -0.15, 0.55], [0.4, -0.05, 0.45], [0.7, 0.3, 0.3], [0.05, 0.35, 0.4], [-0.85, 0.42, 0.22]].forEach(([x, y, r]) => { const c = new P.Path.Circle(new P.Point(x, y), r); u = u ? u.unite(c, { insert: false }) : c; }); return fitTo(u, w, h); } },
  lin: { n: "Linha" },
};
const shapeParams = (k) => Object.assign({}, SH[k].p || {}, ed.opt.sp[k] || {});
function makeShape(d) {
  const it = SH[d.k].g(Math.max(d.w, 0.5), Math.max(d.h, 0.5), Object.assign({}, SH[d.k].p, d.p));
  it.applyMatrix = false;
  return it;
}
function rebuildShape(it) {
  const n = makeShape(it.data.shape);
  n.matrix = it.matrix.clone();
  copyStyle(it, n); n.data = JSON.parse(JSON.stringify(it.data)); n.name = it.name; n.strokeScaling = false;
  n.insertAbove(it); it.remove();
  ed.sel = ed.sel.map((s) => (s === it ? n : s));
  return n;
}
// tira o "molde" paramétrico: vira curva comum, editável nó a nó
function toCurves(it) {
  if (it.data && it.data.shape) { it.applyMatrix = true; delete it.data.shape; it.strokeScaling = true; }
  return it;
}

// ---------- estilos ----------
function copyStyle(a, b) {
  b.fillColor = a.fillColor; b.strokeColor = a.strokeColor; b.strokeWidth = a.strokeWidth; b.opacity = a.opacity;
  b.strokeCap = a.strokeCap; b.strokeJoin = a.strokeJoin; b.dashArray = a.dashArray; b.fillRule = a.fillRule;
}
function newStyle(it, kind) {
  const s = ed.style;
  const openPath = kind === "open";
  it.fillColor = openPath ? null : s.fill;
  it.strokeColor = s.stroke || (openPath || !s.fill ? "#000000" : null);
  it.strokeWidth = s.sw; it.opacity = s.op; it.strokeCap = s.cap; it.strokeJoin = "round";
  it.dashArray = s.dash ? s.dash.split(",").map((v) => +v * Math.max(1, s.sw)) : [];
}
const hex = (c) => (c ? c.toCSS(true).toUpperCase() : null);
const leaves = (it) => (it instanceof P.Group || (it instanceof P.Layer) ? it.children.flatMap(leaves) : [it]);

// ---------- camadas ----------
const userLayers = () => P.project.layers.filter((l) => l !== bgL && l !== uiL);
function newLayer(name) {
  const L = new P.Layer();
  if (!L.parent && !P.project.layers.includes(L)) P.project.addLayer(L);
  L.name = name || "Camada " + (userLayers().length);
  L.selectedColor = ACC;
  uiL.bringToFront();
  L.activate();
  return L;
}
function activeLayer() {
  let L = P.project.activeLayer;
  if (!L || L === bgL || L === uiL || !userLayers().includes(L)) { L = userLayers().slice(-1)[0] || newLayer("Camada 1"); L.activate(); }
  return L;
}
const addItem = (it) => { activeLayer().addChild(it); return it; };
const editable = (it) => { const L = it.layer; return L && L !== bgL && L !== uiL && L.visible && !L.locked && !it.locked && !(it.data && it.data.ref && L.locked); };
function topOf(it) { while (it.parent && !(it.parent instanceof P.Layer)) it = it.parent; return it; }

// ---------- prancheta ----------
function drawArtboard() {
  bgL.removeChildren();
  const { x, y, w, h } = ed.ab;
  const r = new P.Path.Rectangle(R(x, y, w, h));
  r.fillColor = "#ffffff"; r.shadowColor = new P.Color(0, 0, 0, 0.45); r.shadowBlur = 18; r.shadowOffset = new P.Point(0, 4);
  bgL.addChild(r); bgL.sendToBack(); bgL.locked = true;
}
const abRect = () => R(ed.ab.x, ed.ab.y, ed.ab.w, ed.ab.h);

// ---------- vista ----------
const view = () => P.view;
function zoomTo(z, at) {
  const v = view(); at = at || v.center;
  const before = at, k = clamp(z, 0.02, 64);
  const off = v.center.subtract(before).multiply(v.zoom / k);
  v.zoom = k; v.center = before.add(off);
  afterView();
}
function zoomBy(f, viewPt) {
  const v = view(); const at = viewPt ? v.viewToProject(viewPt) : v.center;
  zoomTo(v.zoom * f, at);
}
function fitRect(r, pad = 40) {
  const v = view(); const s = v.viewSize;
  v.zoom = clamp(Math.min((s.width - pad * 2) / r.width, (s.height - pad * 2) / r.height), 0.02, 64);
  v.center = r.center; afterView();
}
const fitArtboard = () => fitRect(abRect());
function afterView() { $("zPct").textContent = Math.round(view().zoom * 100) + "%"; drawUI(); placeTextEditor(); }
const tol = () => 6 / view().zoom;

// ---------- seleção / interface ----------
function setSel(items) {
  ed.sel = items.filter(Boolean);
  if (ed.sel[0] && ed.sel[0].layer && userLayers().includes(ed.sel[0].layer)) ed.sel[0].layer.activate();
  drawUI(); panels();
}
let handles = [];
function drawUI() {
  if (!ed.ready) return;
  uiL.removeChildren(); handles = [];
  const z = view().zoom, k = 1 / z;
  if (ed.tool === "pen" && pen.path && pen.hover) {
    const last = pen.path.lastSegment;
    const rb = new P.Path({ segments: [[last.point, null, last.handleOut], [pen.hover, null, null]] });
    rb.strokeColor = ACC; rb.strokeWidth = k; rb.dashArray = [4 * k, 3 * k]; uiL.addChild(rb);
  }
  if (ed.tool === "pen" && pen.path) {
    pen.path.segments.forEach((s, i) => { const d = new P.Path.Rectangle(R(s.point.x - 3 * k, s.point.y - 3 * k, 6 * k, 6 * k)); d.fillColor = i === 0 ? ACC : "#fff"; d.strokeColor = ACC; d.strokeWidth = k; uiL.addChild(d); });
  }
  if (marquee) { const m = new P.Path.Rectangle(marquee); m.strokeColor = ACC; m.strokeWidth = k; m.dashArray = [4 * k, 3 * k]; m.fillColor = new P.Color(0.31, 0.55, 1, 0.08); uiL.addChild(m); }
  if (cropDrag) { const m = new P.Path.Rectangle(cropDrag); m.strokeColor = "#FFC24B"; m.strokeWidth = 2 * k; m.dashArray = [6 * k, 4 * k]; uiL.addChild(m); }
  if (ed.tool === "crop") { const a = new P.Path.Rectangle(abRect()); a.strokeColor = "#FFC24B"; a.strokeWidth = 2 * k; uiL.addChild(a); }
  ed.sel = ed.sel.filter((s) => s.parent);
  if (!ed.sel.length || !["select", "shape", "text"].includes(ed.tool)) return;
  const b = selBounds();
  if (ed.sel.length > 1) ed.sel.forEach((s) => { const r = new P.Path.Rectangle(s.bounds); r.strokeColor = ACC; r.strokeWidth = k; r.opacity = 0.5; uiL.addChild(r); });
  const box = new P.Path.Rectangle(b); box.strokeColor = ACC; box.strokeWidth = k; uiL.addChild(box);
  if (ed.tool !== "select") return;
  const pts = { nw: b.topLeft, n: b.topCenter, ne: b.topRight, e: b.rightCenter, se: b.bottomRight, s: b.bottomCenter, sw: b.bottomLeft, w: b.leftCenter };
  for (const [id, p] of Object.entries(pts)) {
    const h = new P.Path.Rectangle(R(p.x - 4 * k, p.y - 4 * k, 8 * k, 8 * k)); h.fillColor = "#fff"; h.strokeColor = ACC; h.strokeWidth = k; uiL.addChild(h);
    handles.push({ id, p });
  }
  const rp = b.topCenter.subtract(new P.Point(0, 24 * k));
  const ln = new P.Path.Line(b.topCenter, rp); ln.strokeColor = ACC; ln.strokeWidth = k; uiL.addChild(ln);
  const rc = new P.Path.Circle(rp, 5 * k); rc.fillColor = ACC; rc.strokeColor = "#fff"; rc.strokeWidth = k; uiL.addChild(rc);
  handles.push({ id: "rot", p: rp });
}
function selBounds() { let b = null; ed.sel.forEach((s) => { b = b ? b.unite(s.bounds) : s.bounds.clone(); }); return b; }
function hitItem(p, opts = {}) {
  const res = P.project.hitTest(p, Object.assign({ fill: true, stroke: true, segments: true, tolerance: tol(), match: (r) => r.item.layer !== bgL && r.item.layer !== uiL && editable(r.item) }, opts));
  if (res) return res;
  // imagens (referência) e textos: teste pela área
  for (const L of userLayers().slice().reverse()) {
    if (!L.visible || L.locked) continue;
    for (const c of L.children.slice().reverse()) if (c.visible && !c.locked && (c instanceof P.Raster || c instanceof P.PointText) && c.bounds.contains(p)) return { item: c, type: "fill" };
  }
  return null;
}

// ---------- histórico ----------
function docState() {
  return JSON.stringify({
    app: "Vetor", v: 2, ab: ed.ab, name: ed.name,
    layers: userLayers().map((l) => ({ name: l.name, visible: l.visible, locked: l.locked, ref: !!l.data.ref, json: l.exportJSON({ asString: true }) })),
    active: userLayers().indexOf(P.project.activeLayer),
  });
}
function loadState(str, keepName) {
  const d = typeof str === "string" ? JSON.parse(str) : str;
  ed.sel = []; ed.nodePath = null;
  userLayers().forEach((l) => l.remove());
  for (const s of d.layers) {
    const L = newLayer(s.name);
    L.importJSON(s.json);
    L.name = s.name; L.visible = s.visible; L.locked = s.locked; L.data.ref = s.ref; L.selectedColor = ACC;
  }
  if (!userLayers().length) newLayer("Camada 1");
  (userLayers()[d.active] || userLayers().slice(-1)[0]).activate();
  ed.ab = d.ab || ed.ab; if (!keepName && d.name) ed.name = d.name;
  uiL.bringToFront(); drawArtboard(); drawUI(); panels(); renderLayers(); docTitle();
}
let autoT;
function commit() {
  const s = docState();
  if (ed.hist[ed.hi] === s) return;
  ed.hist = ed.hist.slice(0, ed.hi + 1); ed.hist.push(s);
  if (ed.hist.length > 60) ed.hist.shift();
  ed.hi = ed.hist.length - 1;
  ed.dirty = true; docTitle(); renderLayers(); panels();
  clearTimeout(autoT); autoT = setTimeout(() => { try { localStorage.setItem("vetor-doc", s); } catch {} }, 800);
}
function undo() { if (ed.hi > 0) { ed.hi--; loadState(ed.hist[ed.hi], true); ed.dirty = true; docTitle(); } }
function redo() { if (ed.hi < ed.hist.length - 1) { ed.hi++; loadState(ed.hist[ed.hi], true); ed.dirty = true; docTitle(); } }
function resetHistory() { ed.hist = [docState()]; ed.hi = 0; }
function docTitle() { $("docName").textContent = ed.active ? (ed.name || "Sem título") + (ed.dirty ? " •" : "") : ""; }

// ======================================================================
// FERRAMENTAS
// ======================================================================
let marquee = null, cropDrag = null;
const T = {};

// ---- Mover / selecionar ----
T.select = {
  name: "Mover", key: "V", hint: "Clique para selecionar, Shift soma; arraste para mover (Alt duplica). Alças: tamanho; bolinha: girar. Duplo clique: editar nós ou texto.",
  down(p, e) {
    const h = handles.find((h) => h.p.getDistance(p) < 7 / view().zoom);
    if (h && ed.sel.length) {
      const b = selBounds();
      this.drag = { mode: h.id === "rot" ? "rot" : "scale", id: h.id, b, start: p, center: b.center, last: { sx: 1, sy: 1, a: 0 } };
      this.drag.a0 = p.subtract(b.center).angle;
      return;
    }
    const hit = hitItem(p);
    if (hit) {
      const it = topOf(hit.item);
      if (e.shiftKey) setSel(ed.sel.includes(it) ? ed.sel.filter((s) => s !== it) : [...ed.sel, it]);
      else if (!ed.sel.includes(it)) setSel([it]);
      if (e.altKey && ed.sel.length) { const cl = ed.sel.map((s) => { const c = s.clone(); c.insertAbove(s); return c; }); setSel(cl); }
      this.drag = { mode: "move", start: p, last: p };
    } else {
      if (!e.shiftKey) setSel([]);
      this.drag = { mode: "marq", start: p };
    }
  },
  move(p, e) {
    const d = this.drag; if (!d) return;
    if (d.mode === "move") {
      let to = p;
      if (e.shiftKey) { const v = p.subtract(d.start); to = Math.abs(v.x) > Math.abs(v.y) ? new P.Point(p.x, d.start.y) : new P.Point(d.start.x, p.y); }
      const delta = to.subtract(d.last); d.last = to; d.moved = true;
      ed.sel.forEach((s) => s.translate(delta)); drawUI(); panelsTransform();
    } else if (d.mode === "marq") {
      marquee = new P.Rectangle(d.start, p); drawUI();
    } else if (d.mode === "rot") {
      let a = p.subtract(d.center).angle - d.a0;
      if (e.shiftKey) a = Math.round(a / 15) * 15;
      const da = a - d.last.a; d.last.a = a; d.moved = true;
      ed.sel.forEach((s) => { s.rotate(da, d.center); s.data.rot = ((s.data.rot || 0) + da) % 360; });
      drawUI(); panelsTransform();
    } else if (d.mode === "scale") {
      const b = d.b, id = d.id;
      const anchor = new P.Point(id.includes("w") ? b.right : id.includes("e") ? b.left : b.center.x, id.includes("n") ? b.bottom : id.includes("s") ? b.top : b.center.y);
      const ctr = e.altKey ? b.center : anchor;
      let sx = 1, sy = 1;
      const dx = p.x - ctr.x, dy = p.y - ctr.y;
      const ox = (id.includes("w") ? b.left : b.right) - ctr.x, oy = (id.includes("n") ? b.top : b.bottom) - ctr.y;
      if (id.includes("e") || id.includes("w")) sx = ox ? dx / ox : 1;
      if (id.includes("n") || id.includes("s")) sy = oy ? dy / oy : 1;
      if (e.shiftKey && id.length === 2) { const m = Math.max(Math.abs(sx), Math.abs(sy)); sx = m * Math.sign(sx || 1); sy = m * Math.sign(sy || 1); }
      if (Math.abs(sx) < 0.001) sx = 0.001 * Math.sign(sx || 1); if (Math.abs(sy) < 0.001) sy = 0.001 * Math.sign(sy || 1);
      const fx = sx / d.last.sx, fy = sy / d.last.sy; d.last.sx = sx; d.last.sy = sy; d.moved = true;
      ed.sel.forEach((s) => s.scale(fx, fy, ctr));
      drawUI(); panelsTransform();
    }
  },
  up() {
    const d = this.drag; this.drag = null;
    if (!d) return;
    if (d.mode === "marq") {
      if (marquee && marquee.width + marquee.height > 2 / view().zoom) {
        const hits = [];
        userLayers().forEach((L) => { if (L.visible && !L.locked) L.children.forEach((c) => { if (c.visible && !c.locked && c.bounds.intersects(marquee)) hits.push(c); }); });
        setSel([...new Set([...ed.sel, ...hits])]);
      }
      marquee = null; drawUI(); return;
    }
    if (d.mode === "scale") ed.sel.forEach(normalizeShape);
    if (d.moved) commit();
    drawUI(); panels();
  },
  dbl(p) {
    const hit = hitItem(p); if (!hit) return;
    const it = topOf(hit.item);
    if (it instanceof P.PointText) { setTool("text"); editText(it); return; }
    if (it instanceof P.Path || it instanceof P.CompoundPath) { setTool("node"); node.pick(it); }
    else if (it instanceof P.Group) { const leaf = hit.item; if (leaf instanceof P.Path || leaf instanceof P.CompoundPath) { setTool("node"); node.pick(leaf.parent instanceof P.CompoundPath ? leaf.parent : leaf); } }
  },
};
// depois de esticar uma forma paramétrica sem giro, devolve a escala para os parâmetros (cantos continuam redondos)
function normalizeShape(it) {
  const d = it.data && it.data.shape; if (!d || d.k === "lin") return;
  const sc = it.scaling, rot = it.rotation;
  if (!sc || Math.abs(rot % 90) > 0.01) return;
  if (Math.abs(Math.abs(sc.x) - 1) < 1e-6 && Math.abs(Math.abs(sc.y) - 1) < 1e-6) return;
  const flipX = sc.x < 0, flipY = sc.y < 0;
  d.w *= Math.abs(sc.x); d.h *= Math.abs(sc.y);
  const pos = it.position.clone();
  const n = rebuildShape(it);
  n.matrix = new P.Matrix().translate(pos).rotate(rot).scale(flipX ? -1 : 1, flipY ? -1 : 1);
}

// ---- Nós ----
const node = T.node = {
  name: "Nós", key: "A", hint: "Clique numa curva para ver os nós. Arraste nós e alças (Alt quebra a simetria); arraste a curva para entortá-la. Duplo clique: adiciona nó / alterna canto e curva. Delete apaga nós.",
  pick(it) {
    P.project.deselectAll();
    if (it && it.data && it.data.shape) { if (it.data.shape.k === "lin") delete it.data.shape; else { toCurves(it); commit(); } }
    ed.nodePath = it || null;
    if (it) { it.selected = true; ed.sel = [it]; it.layer && it.layer.activate(); } else ed.sel = [];
    panels(); drawUI();
  },
  segs() { const n = ed.nodePath; if (!n) return []; return (n.children ? n.children.flatMap((c) => c.segments) : n.segments).filter((s) => s.selected); },
  down(p, e) {
    const n = ed.nodePath;
    if (n && n.parent) {
      const h = n.hitTest(p, { segments: true, handles: true, stroke: true, fill: false, tolerance: tol() });
      if (h && (h.type === "handle-in" || h.type === "handle-out")) {
        const s = h.segment; const other = h.type === "handle-in" ? s.handleOut : s.handleIn;
        const mine = h.type === "handle-in" ? s.handleIn : s.handleOut;
        const smooth = !other.isZero() && !mine.isZero() && Math.abs(Math.abs(mine.getDirectedAngle(other)) - 180) < 6;
        this.drag = { mode: "handle", seg: s, which: h.type, smooth };
        return;
      }
      if (h && h.type === "segment") {
        if (e.shiftKey) h.segment.selected = !h.segment.selected;
        else if (!h.segment.selected) { this.segs().forEach((s) => (s.selected = false)); h.segment.selected = true; }
        n.selected = true;
        this.drag = { mode: "segs", last: p };
        return;
      }
      if (h && h.type === "stroke" && h.location) {
        const t = clamp(h.location.time, 0.1, 0.9);
        this.drag = { mode: "bend", curve: h.location.curve, t, last: p };
        return;
      }
    }
    const hit = hitItem(p, { segments: false });
    if (hit) {
      let it = hit.item;
      if (it.parent instanceof P.CompoundPath) it = it.parent;
      if (it instanceof P.Path || it instanceof P.CompoundPath) { this.pick(it); this.drag = { mode: "none" }; return; }
    }
    this.drag = { mode: "marq", start: p };
  },
  move(p, e) {
    const d = this.drag; if (!d) return;
    if (d.mode === "segs") { const delta = p.subtract(d.last); d.last = p; this.segs().forEach((s) => (s.point = s.point.add(delta))); d.moved = true; }
    else if (d.mode === "handle") {
      const s = d.seg; let v = p.subtract(s.point);
      if (e.shiftKey) { const a = Math.round(v.angle / 45) * 45; v = new P.Point({ angle: a, length: v.length }); }
      if (d.which === "handle-in") { s.handleIn = v; if (d.smooth && !e.altKey) s.handleOut = v.normalize(-s.handleOut.length || -v.length); }
      else { s.handleOut = v; if (d.smooth && !e.altKey) s.handleIn = v.normalize(-s.handleIn.length || -v.length); }
      d.moved = true;
    } else if (d.mode === "bend") {
      const delta = p.subtract(d.last); d.last = p; const t = d.t;
      const c = 1 / (3 * t * (1 - t) * ((1 - t) * (1 - t) + t * t));
      const c1 = c * (1 - t), c2 = c * t;
      d.curve.segment1.handleOut = d.curve.segment1.handleOut.add(delta.multiply(c1 * (1 - t)));
      d.curve.segment2.handleIn = d.curve.segment2.handleIn.add(delta.multiply(c2 * t));
      d.moved = true;
    } else if (d.mode === "marq") { marquee = new P.Rectangle(d.start, p); drawUI(); }
  },
  up() {
    const d = this.drag; this.drag = null; if (!d) return;
    if (d.mode === "marq") {
      if (marquee && marquee.width + marquee.height > 2 / view().zoom && ed.nodePath) {
        const n = ed.nodePath; (n.children ? n.children.flatMap((c) => c.segments) : n.segments).forEach((s) => { if (marquee.contains(s.point)) s.selected = true; });
      } else if (!marquee || marquee.width + marquee.height <= 2 / view().zoom) this.pick(null);
      marquee = null; drawUI(); return;
    }
    if (d.moved) commit();
  },
  dbl(p) {
    const n = ed.nodePath; if (!n) return;
    const h = n.hitTest(p, { segments: true, stroke: true, tolerance: tol() });
    if (h && h.type === "segment") { const s = h.segment; if (s.handleIn.isZero() && s.handleOut.isZero()) s.smooth({ type: "catmull-rom" }); else { s.handleIn = null; s.handleOut = null; } commit(); return; }
    if (h && h.type === "stroke" && h.location) {
      const path = h.location.path; const loc = path.getNearestLocation(p);
      const ns = path.divideAt(loc);
      this.segs().forEach((s) => (s.selected = false));
      if (ns && ns.segment1) ns.segment1.selected = true; else if (ns && ns.selected !== undefined) ns.selected = true;
      commit();
    }
  },
  del() {
    const n = ed.nodePath; if (!n) return false;
    const segs = this.segs(); if (!segs.length) return false;
    segs.forEach((s) => s.remove());
    (n.children ? n.children.slice() : [n]).forEach((c) => { if (c.segments.length < 2) c.remove(); });
    if (!n.parent || (n.children && !n.children.length)) { n.remove(); this.pick(null); }
    commit(); return true;
  },
};

// ---- Caneta ----
const pen = T.pen = {
  name: "Caneta", key: "P", hint: "Clique = canto; clique e arraste = curva (Alt: só a alça de saída). Shift trava 45°. Clique no 1º nó fecha a forma. Enter ou Esc termina.",
  path: null, hover: null,
  down(p, e) {
    if (this.path && this.path.segments.length > 1 && p.getDistance(this.path.firstSegment.point) < 8 / view().zoom) {
      this.path.closed = true; if (!this.path.fillColor && ed.style.fill) this.path.fillColor = ed.style.fill;
      this.finish(); return;
    }
    if (!this.path) { this.path = new P.Path(); newStyle(this.path, "open"); addItem(this.path); }
    if (e.shiftKey && this.path.segments.length) p = snap45(this.path.lastSegment.point, p);
    this.cur = this.path.add(p); this.drag = { start: p };
    drawUI();
  },
  move(p, e) {
    if (this.drag && this.cur) {
      const v = p.subtract(this.drag.start);
      this.cur.handleOut = v; if (!e.altKey) this.cur.handleIn = v.multiply(-1);
    }
    this.hover = this.path ? (e.shiftKey ? snap45(this.path.lastSegment.point, p) : p) : null;
    drawUI();
  },
  hoverMove(p, e) { if (this.path) { this.hover = e.shiftKey ? snap45(this.path.lastSegment.point, p) : p; drawUI(); } },
  up() { this.drag = null; },
  finish() {
    if (this.path) { if (this.path.segments.length < 2) this.path.remove(); else { setSel([this.path]); commit(); } }
    this.path = null; this.cur = null; this.hover = null; drawUI();
  },
};
const snap45 = (a, p) => { const v = p.subtract(a); const ang = Math.round(v.angle / 45) * 45; return a.add(new P.Point({ angle: ang, length: v.length })); };

// ---- Lápis ----
T.pencil = {
  name: "Lápis", key: "N", hint: "Desenhe à mão livre. O traço é suavizado quando você solta. Termine perto do início para fechar.",
  down(p) { this.path = new P.Path(); newStyle(this.path, "open"); this.path.add(p); addItem(this.path); },
  move(p) { if (this.path) this.path.add(p); },
  up() {
    const path = this.path; this.path = null; if (!path) return;
    if (path.segments.length < 2) { path.remove(); return; }
    path.simplify(0.5 + (ed.opt.pSmooth / 100) * 8 / view().zoom);
    if (ed.opt.pClose || (path.length > 30 / view().zoom && path.firstSegment.point.getDistance(path.lastSegment.point) < 10 / view().zoom)) { path.closed = true; if (ed.style.fill) path.fillColor = ed.style.fill; }
    setSel([path]); commit();
  },
};

// ---- Pincel artístico ----
// cada pincel devolve a largura em cada ponto; alguns também desenham "textura" (cerdas, grão, gotas)
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const noise1 = (x) => { const i = Math.floor(x), f = x - i; const h = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; const u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
const tp = (x) => (x >= 1 ? 1 : 0.12 + 0.88 * Math.sin((Math.max(0, x) * Math.PI) / 2));
const BR = {
  redondo: { n: "Redondo", w: (s, q) => s * (0.35 + 0.65 * q.p) * tp(q.d / (s * 2)) * tp((q.L - q.d) / (s * 2)) },
  tecnica: { n: "Caneta técnica", w: (s) => s },
  nanquim: { n: "Nanquim", w: (s, q) => s * clamp(1.25 - q.v * 0.35, 0.25, 1.15) * tp(q.d / (s * 1.5)) * tp((q.L - q.d) / (s * 4)) },
  caligrafia: { n: "Caligrafia", cap: "flat", w: (s, q) => s * (0.1 + 0.9 * Math.abs(Math.sin(((q.ang - 45) * Math.PI) / 180))) },
  marcador: { n: "Marcador", op: 0.72, w: (s) => s },
  seco: { n: "Pincel seco", make: dryBrush },
  giz: { n: "Giz / carvão", make: chalk },
  aquarela: { n: "Aquarela", make: watercolor },
  spray: { n: "Spray", make: spray },
};
function outline(pts, ws, cap) {
  const n = pts.length, Lp = [], Rp = [], N = [];
  for (let i = 0; i < n; i++) {
    let t = pts[Math.min(n - 1, i + 1)].subtract(pts[Math.max(0, i - 1)]);
    if (t.length < 1e-9) t = new P.Point(1, 0);
    t = t.normalize(); const nn = new P.Point(-t.y, t.x).multiply(Math.max(ws[i], 0.05) / 2);
    N.push(nn); Lp.push(pts[i].add(nn)); Rp.push(pts[i].subtract(nn));
  }
  const seg = [...Lp];
  if (cap !== "flat") for (let k = 1; k < 6; k++) seg.push(pts[n - 1].add(N[n - 1].rotate(-k * 30)));
  for (let i = n - 1; i >= 0; i--) seg.push(Rp[i]);
  if (cap !== "flat") for (let k = 1; k < 6; k++) seg.push(pts[0].add(N[0].multiply(-1).rotate(-k * 30)));
  const path = new P.Path({ segments: seg, closed: true });
  return path;
}
function cleanFill(path, tolv) {
  path.simplify(tolv);
  try { const r = path.resolveCrossings(); const o = r.reorient(true, true); return o || r; } catch { return path; }
}
function sampleInfo(raw) {
  // raw: [{pt, p, t}] → acrescenta distância acumulada, velocidade e ângulo
  let d = 0; const out = raw.map((r, i) => { if (i) d += r.pt.getDistance(raw[i - 1].pt); return { ...r, d }; });
  const L = d;
  out.forEach((o, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)];
    const dt = Math.max(1, b.t - a.t); o.v = (b.d - a.d) * view().zoom / dt; o.L = L;
    o.ang = b.pt.subtract(a.pt).angle || 0;
  });
  return out;
}
function brushItem(raw, preset, size, color, opacity) {
  seed = 1 + Math.floor(raw.length * 7919 + size * 31) % 100000;
  const B = BR[preset]; const s = size;
  const q = sampleInfo(raw);
  let it;
  if (q.length < 2 || q[q.length - 1].d < 0.5) {
    it = new P.Path.Circle(q[0].pt, s / 2);
  } else if (B.make) {
    it = B.make(q, s);
  } else {
    const ws = q.map((o) => Math.max(0.3, B.w(s, o)));
    it = cleanFill(outline(q.map((o) => o.pt), ws, B.cap), Math.max(0.15, s * 0.025));
  }
  it.data.brush = preset;
  const paint = (x) => { if (x instanceof P.Group) x.children.forEach(paint); else { x.fillColor = color; x.strokeColor = null; } };
  paint(it);
  it.opacity = opacity * (B.op || 1);
  return it;
}
function offsetLine(q, off, s) { // pontos deslocados na normal
  return q.map((o, i) => { const a = q[Math.max(0, i - 1)].pt, b = q[Math.min(q.length - 1, i + 1)].pt; let t = b.subtract(a); if (t.length < 1e-9) t = new P.Point(1, 0); t = t.normalize(); return o.pt.add(new P.Point(-t.y, t.x).multiply(off(o, i))); });
}
function dryBrush(q, s) {
  const k = 7, kids = [];
  for (let b = 0; b < k; b++) {
    const base = (b / (k - 1) - 0.5) * s * 0.9, bw = s * 0.13 * (0.6 + rnd() * 0.9), ph = rnd() * 100;
    const pts = offsetLine(q, (o) => base * (0.7 + 0.3 * tp(o.d / (s * 2)) * tp((o.L - o.d) / (s * 3))), s);
    let run = [];
    const flush = () => { if (run.length > 2) kids.push(cleanFill(outline(run.map((r) => r.pt), run.map((r) => r.w), "round"), 0.2)); run = []; };
    pts.forEach((pt, i) => { const o = q[i]; const gap = noise1(o.d / (s * 0.9) + ph) < 0.22 + 0.5 * (o.d / o.L) * (b % 3 === 0 ? 1 : 0.4); if (gap) flush(); else run.push({ pt, w: bw * tp((o.L - o.d) / (s * 3)) }); });
    flush();
  }
  return new P.CompoundPath({ children: kids.flatMap((c) => (c.children ? c.children.slice() : [c])), fillRule: "nonzero" });
}
function chalk(q, s) {
  const pts = q.map((o) => o.pt), ws = q.map((o) => s * (0.75 + 0.5 * noise1(o.d / (s * 0.25))) * tp(o.d / s) * tp((o.L - o.d) / s));
  const main = cleanFill(outline(pts, ws, "round"), 0.2);
  const holes = []; const L = q[q.length - 1].d; const n = Math.min(500, Math.floor((L * s) / 35));
  for (let i = 0; i < n; i++) {
    const d = rnd() * L; const j = q.findIndex((o) => o.d >= d); const o = q[Math.max(0, j)];
    const ang = rnd() * Math.PI * 2, r = (rnd() * 0.55) * s;
    holes.push(new P.Path.Circle(o.pt.add(new P.Point(Math.cos(ang) * r, Math.sin(ang) * r)), s * (0.02 + rnd() * 0.06)));
  }
  return new P.CompoundPath({ children: [...(main.children ? main.children.slice() : [main]), ...holes], fillRule: "evenodd" });
}
function watercolor(q, s) {
  const g = new P.Group();
  for (let k = 0; k < 5; k++) {
    const ph = rnd() * 50, sc = 0.8 + rnd() * 0.5;
    const pts = offsetLine(q, (o) => (noise1(o.d / (s * 1.5) + ph) - 0.5) * s * 0.35, s);
    const ws = q.map((o) => s * sc * (0.75 + 0.5 * noise1(o.d / (s * 2) + ph * 2)) * tp(o.d / (s * 1.2)) * tp((o.L - o.d) / (s * 1.2)));
    const p = cleanFill(outline(pts, ws, "round"), 0.4); p.opacity = 0.2; g.addChild(p);
  }
  return g;
}
function spray(q, s) {
  const L = q[q.length - 1].d; const n = Math.min(1400, Math.max(12, Math.floor((L / s) * 28)));
  const dots = [];
  for (let i = 0; i < n; i++) {
    const d = rnd() * L; const j = q.findIndex((o) => o.d >= d); const o = q[Math.max(0, j)];
    const ang = rnd() * Math.PI * 2, r = Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * 0.22 * s;
    dots.push(new P.Path.Circle(o.pt.add(new P.Point(Math.cos(ang) * r, Math.sin(ang) * r)), s * (0.015 + rnd() * 0.045)));
  }
  return new P.CompoundPath({ children: dots, fillRule: "nonzero" });
}
function stabilize(list, p, ev) {
  const sm = ed.opt.bSmooth / 100, a = 1 - 0.88 * sm;
  const last = list[list.length - 1];
  const pt = last ? last.pt.add(p.subtract(last.pt).multiply(a)) : p;
  const minD = Math.max(0.8 / view().zoom, ed.opt.bSize * 0.06);
  if (last && pt.getDistance(last.pt) < minD) return;
  const real = ev.pointerType === "pen" && ev.pressure > 0;
  let pr = real ? ev.pressure : 0.7;
  if (!real && last) { const v = pt.getDistance(last.pt) * view().zoom / Math.max(1, ev.timeStamp - last.t); pr = clamp(1.1 - v * 0.25, 0.3, 1); pr = last.p * 0.7 + pr * 0.3; }
  list.push({ pt, p: pr, t: ev.timeStamp });
}
T.brush = {
  name: "Pincel", key: "B", hint: "Pinte com o pincel escolhido; a cor é a do contorno. [ e ] mudam o tamanho. Com caneta de mesa digitalizadora, a pressão conta.",
  down(p, e) { this.pts = []; stabilize(this.pts, p, e); this.prev = new P.Path(); this.prev.strokeColor = brushColor(); this.prev.strokeWidth = ed.opt.bSize; this.prev.strokeCap = "round"; this.prev.strokeJoin = "round"; this.prev.opacity = 0.6; this.prev.add(p); uiL.addChild(this.prev); },
  move(p, e) { if (!this.pts) return; const n = this.pts.length; stabilize(this.pts, p, e); if (this.pts.length > n) this.prev.add(this.pts[this.pts.length - 1].pt); },
  up() {
    if (!this.pts) return; const pts = this.pts; this.pts = null; this.prev.remove();
    const it = brushItem(pts, ed.opt.brush, ed.opt.bSize, brushColor(), ed.opt.bOp / 100);
    addItem(it); setSel([it]); commit();
  },
};
const brushColor = () => ed.style.stroke || ed.style.fill || "#000000";

// ---- Formas ----
T.shape = {
  name: "Formas", key: "M", hint: "Arraste para desenhar. Shift: proporção igual; Alt: a partir do centro. Os parâmetros ficam editáveis no painel Forma.",
  down(p) { this.start = p; this.it = null; },
  move(p, e) {
    if (!this.start) return;
    const k = ed.opt.shape;
    if (k === "lin") {
      const to = e.shiftKey ? snap45(this.start, p) : p;
      if (!this.it) { this.it = new P.Path.Line(this.start, to); newStyle(this.it, "open"); this.it.data.shape = { k: "lin" }; addItem(this.it); }
      else this.it.lastSegment.point = to;
      return;
    }
    let r = new P.Rectangle(this.start, p);
    if (e.shiftKey) { const m = Math.max(r.width, r.height); r = new P.Rectangle(this.start, this.start.add(new P.Point(Math.sign(p.x - this.start.x || 1) * m, Math.sign(p.y - this.start.y || 1) * m))); }
    if (e.altKey) r = new P.Rectangle(this.start.x - Math.abs(p.x - this.start.x), this.start.y - Math.abs(p.y - this.start.y), Math.abs(p.x - this.start.x) * 2, Math.abs(p.y - this.start.y) * 2);
    const d = { k, w: Math.max(1, r.width), h: Math.max(1, r.height), p: shapeParams(k) };
    const n = makeShape(d); n.data.shape = d; n.strokeScaling = false; newStyle(n, "closed");
    n.matrix = new P.Matrix().translate(r.center);
    if (this.it) { n.insertAbove(this.it); this.it.remove(); } else addItem(n);
    this.it = n;
  },
  up(p) {
    if (!this.start) return;
    if (!this.it) { // clique simples: forma de 100×100
      const k = ed.opt.shape; const s = 100 / view().zoom;
      if (k === "lin") { this.start = null; return; }
      const d = { k, w: s, h: s, p: shapeParams(k) }; const n = makeShape(d); n.data.shape = d; n.strokeScaling = false; newStyle(n, "closed");
      n.matrix = new P.Matrix().translate(p); addItem(n); this.it = n;
    }
    setSel([this.it]); this.start = null; this.it = null; commit();
  },
};

// ---- Texto ----
let txt = null;
T.text = {
  name: "Texto", key: "T", hint: "Clique para escrever (Enter quebra linha; Esc ou clique fora termina). Clique num texto para editar. A cor é a do preenchimento.",
  down(p) {
    if (txt) { endText(); return; }
    const hit = hitItem(p);
    if (hit && topOf(hit.item) instanceof P.PointText) { editText(topOf(hit.item)); return; }
    const o = ed.opt;
    const t = new P.PointText({ point: p, content: "", fillColor: ed.style.fill || "#000000", fontFamily: o.font, fontWeight: o.fWeight, fontSize: o.fSize, justification: o.fAlign, leading: o.fSize * o.fLead });
    addItem(t); editText(t, true);
  },
};
function editText(t, isNew) {
  txt = { t, isNew, before: t.content };
  setSel([t]);
  const ta = $("txtEd"); ta.hidden = false; ta.value = t.content;
  placeTextEditor(); ta.focus(); ta.select();
}
function placeTextEditor() {
  if (!txt) return;
  const t = txt.t, ta = $("txtEd"), z = view().zoom;
  const b = t.content ? t.bounds : new P.Rectangle(t.point.subtract(new P.Point(0, t.fontSize * 0.8)), new P.Size(t.fontSize * 0.6, t.fontSize));
  const tl = view().projectToView(b.topLeft);
  ta.style.left = tl.x - 3 + "px"; ta.style.top = tl.y - 3 + "px";
  ta.style.font = `${t.fontWeight} ${t.fontSize * z}px ${t.fontFamily}`;
  ta.style.lineHeight = (t.leading / t.fontSize).toFixed(3);
  ta.style.width = Math.max(60, b.width * z + 30) + "px"; ta.style.height = Math.max(t.fontSize * z * 1.3, b.height * z + 10) + "px";
  ta.style.color = "transparent"; ta.style.caretColor = ACC; ta.style.background = "transparent";
}
$("txtEd").addEventListener("input", () => { if (!txt) return; txt.t.content = $("txtEd").value; placeTextEditor(); drawUI(); });
$("txtEd").addEventListener("keydown", (e) => { if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); endText(); } e.stopPropagation(); });
$("txtEd").addEventListener("blur", () => setTimeout(() => { if (txt && document.activeElement !== $("txtEd")) endText(); }, 100));
function endText() {
  if (!txt) return; const { t } = txt; txt = null;
  $("txtEd").hidden = true;
  if (!t.content.trim()) { t.remove(); setSel([]); } else setSel([t]);
  commit();
}

// ---- Borracha ----
T.eraser = {
  name: "Borracha", key: "E", hint: "Passe por cima para apagar: corta formas preenchidas e divide linhas. No modo Objeto, apaga o objeto inteiro que tocar.",
  down(p, e) { this.pts = []; this.prev = new P.Path(); this.prev.strokeColor = new P.Color(1, 0.36, 0.48, 0.55); this.prev.strokeWidth = ed.opt.eSize; this.prev.strokeCap = "round"; this.prev.strokeJoin = "round"; uiL.addChild(this.prev); this.add(p, e); },
  add(p, e) { const l = this.pts[this.pts.length - 1]; if (l && l.pt.getDistance(p) < Math.max(0.5 / view().zoom, ed.opt.eSize * 0.08)) return; this.pts.push({ pt: p, p: 1, t: e.timeStamp }); this.prev.add(p); },
  move(p, e) { if (this.pts) this.add(p, e); },
  up() {
    if (!this.pts) return; const pts = this.pts; this.pts = null; this.prev.remove();
    const s = ed.opt.eSize;
    const er = pts.length < 2 ? new P.Path.Circle(pts[0].pt, s / 2) : cleanFill(outline(pts.map((o) => o.pt), pts.map(() => s), "round"), 0.2);
    const n = eraseWith(er); if (n) { setSel([]); commit(); }
  },
};
function targets(area) {
  const Ls = ed.opt.eAll ? userLayers() : [activeLayer()];
  const out = [];
  Ls.forEach((L) => { if (!L.visible || L.locked) return; L.children.slice().forEach((c) => { if (c.visible && !c.locked && c.bounds.intersects(area)) out.push(c); }); });
  return out;
}
function eraseWith(er) {
  let n = 0;
  for (const top of targets(er.strokeBounds || er.bounds)) {
    if (ed.opt.eMode === "obj") { if (touches(top, er)) { top.remove(); n++; } continue; }
    if (top instanceof P.Raster || top.data.ref) continue;
    for (const it of leaves(top)) {
      if (!it.bounds.intersects(er.bounds)) continue;
      if (it instanceof P.PointText) { if (er.contains(it.bounds.center)) { it.remove(); n++; } continue; }
      if (!(it instanceof P.Path || it instanceof P.CompoundPath)) continue;
      toCurves(it);
      if (it.fillColor && (it.closed || it instanceof P.CompoundPath)) {
        const r = it.subtract(er, { insert: false });
        r.copyAttributes ? null : 0; copyStyle(it, r); r.data = it.data;
        if (r.isEmpty && r.isEmpty()) it.remove(); else { r.insertAbove(it); it.remove(); }
        n++;
      } else { if (splitBy(it, er, true)) n++; }
    }
  }
  return n;
}
function touches(it, er) { return leaves(it).some((l) => (l.getIntersections ? l.getIntersections(er).length : false) || er.contains(l.bounds.center) || (l.contains && l.contains(er.bounds.center))); }
// divide um caminho aberto nos cruzamentos com "cutter"; com removeInside, tira os pedaços que ficam dentro
function splitBy(path, cutter, removeInside) {
  const paths = path.children ? path.children.slice() : [path];
  let changed = false;
  for (const pth of paths) {
    const locs = pth.getIntersections(cutter).map((l) => l.offset).sort((a, b) => b - a);
    if (!locs.length) { if (removeInside && cutter.contains(pth.getPointAt(pth.length / 2) || pth.firstSegment.point)) { pth.remove(); changed = true; } continue; }
    const pieces = []; let cur = pth;
    if (cur.closed) { const first = locs.pop(); cur.splitAt(first); const rest = locs.map((o) => (o - first + cur.length) % cur.length).sort((a, b) => b - a); locs.length = 0; locs.push(...rest); }
    for (const off of locs) { if (off <= 0.01 || off >= cur.length - 0.01) continue; const rest = cur.splitAt(off); if (rest) { if (!rest.parent) rest.insertAbove(cur); pieces.push(rest); } }
    pieces.push(cur);
    if (removeInside) pieces.forEach((pc) => { const m = pc.getPointAt(pc.length / 2); if (!m || cutter.contains(m)) pc.remove(); });
    changed = true;
  }
  return changed;
}

// ---- Faca ----
T.knife = {
  name: "Faca", key: "Y", hint: "Arraste um corte por cima das formas: cada uma se divide em partes separadas. Shift: corte reto.",
  down(p) { this.pts = [p]; this.prev = new P.Path({ segments: [p] }); this.prev.strokeColor = "#FF5C7A"; this.prev.strokeWidth = 1.5 / view().zoom; this.prev.dashArray = [5 / view().zoom, 3 / view().zoom]; uiL.addChild(this.prev); this.start = p; },
  move(p, e) {
    if (!this.pts) return;
    if (e.shiftKey) { this.pts = [this.start, snap45(this.start, p)]; this.prev.segments = this.pts; }
    else { this.pts.push(p); this.prev.add(p); }
  },
  up() {
    if (!this.pts) return; const pts = this.pts; this.pts = null; this.prev.remove();
    if (pts.length < 2) return;
    const line = new P.Path({ segments: pts }); line.simplify(1 / view().zoom);
    const band = cleanFill(outline(pts, pts.map(() => 0.6 / view().zoom), "flat"), 0.05);
    let n = 0;
    for (const top of targets(line.bounds.expand(2))) {
      if (top instanceof P.Raster || top instanceof P.PointText) continue;
      for (const it of leaves(top)) {
        if (!(it instanceof P.Path || it instanceof P.CompoundPath) || !it.bounds.intersects(line.bounds)) continue;
        if (!it.getIntersections(line).length) continue;
        toCurves(it);
        if (it.fillColor && (it.closed || it instanceof P.CompoundPath)) {
          const r = it.subtract(band, { insert: false });
          explode(r).forEach((pc) => { copyStyle(it, pc); pc.insertAbove(it); });
          it.remove(); n++;
        } else if (splitBy(it, line, false)) n++;
      }
    }
    if (n) { setSel([]); commit(); toast(n === 1 ? "1 forma cortada." : n + " formas cortadas."); }
  },
};
// separa um CompoundPath em formas independentes (cada contorno externo leva seus furos)
function explode(item) {
  if (!(item instanceof P.CompoundPath)) return [item];
  const ch = item.children.slice().filter((c) => Math.abs(c.area) > 1e-6);
  const inner = (c) => c.interiorPoint || c.bounds.center;
  const depth = ch.map((c) => ch.filter((o) => o !== c && o.contains(inner(c))).length);
  const outers = ch.filter((c, i) => depth[i] % 2 === 0);
  return outers.map((o) => {
    const holes = ch.filter((c, i) => depth[ch.indexOf(c)] % 2 === 1 && o.contains(inner(c)) && depth[i] === depth[ch.indexOf(o)] + 1);
    if (!holes.length) { const pth = o.clone({ insert: false }); return pth; }
    return new P.CompoundPath({ children: [o.clone({ insert: false }), ...holes.map((h) => h.clone({ insert: false }))], fillRule: item.fillRule });
  });
}

// ---- Recorte da prancheta ----
T.crop = {
  name: "Recortar", key: "C", hint: "Arraste para definir a nova prancheta (a área que vai para o arquivo). Use os botões para ajustar à arte ou cortar o que ficou fora.",
  down(p) { this.start = p; },
  move(p, e) { if (!this.start) return; let r = new P.Rectangle(this.start, p); if (e.shiftKey) { const m = Math.max(r.width, r.height); r = new P.Rectangle(r.topLeft, new P.Size(m, m)); } cropDrag = r; drawUI(); },
  up() {
    if (cropDrag && cropDrag.width > 2 && cropDrag.height > 2) { setArtboard(cropDrag); commit(); }
    cropDrag = null; this.start = null; drawUI();
  },
};
function setArtboard(r) { ed.ab = { x: Math.round(r.x), y: Math.round(r.y), w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) }; drawArtboard(); drawUI(); ctxBar(); }
function contentBounds() { let b = null; userLayers().forEach((L) => { if (!L.visible || L.data.ref) return; L.children.forEach((c) => { if (c.visible) b = b ? b.unite(c.strokeBounds) : c.strokeBounds.clone(); }); }); return b; }
function clipToArtboard() {
  const ab = new P.Path.Rectangle(abRect()); let n = 0;
  userLayers().forEach((L) => {
    if (L.locked) return;
    L.children.slice().forEach((top) => {
      if (top.data.ref) return;
      if (!top.bounds.intersects(abRect())) { top.remove(); n++; return; }
      if (abRect().contains(top.strokeBounds)) return;
      leaves(top).forEach((it) => {
        if (!(it instanceof P.Path || it instanceof P.CompoundPath)) return;
        toCurves(it);
        if (it.fillColor && (it.closed || it instanceof P.CompoundPath)) { const r = it.intersect(ab, { insert: false }); copyStyle(it, r); r.insertAbove(it); it.remove(); }
        else { const before = it.length; splitBy(it, ab, false); [it, ...(it.parent ? it.parent.children : [])].forEach((pc) => { if (pc instanceof P.Path && pc.length && !ab.contains(pc.getPointAt(pc.length / 2))) pc.remove(); }); void before; }
        n++;
      });
    });
  });
  setSel([]); commit(); toast(n ? "Arte cortada na prancheta." : "Nada fora da prancheta.");
}

// ---- Conta-gotas, zoom, mão ----
T.eyedrop = {
  name: "Conta-gotas", key: "I", hint: "Clique num objeto para copiar a cor dele (preenchimento e contorno). Se houver seleção, ela recebe as cores.",
  down(p) {
    const hit = hitItem(p); if (!hit) return;
    const it = hit.item;
    ed.style.fill = hex(it.fillColor) || ed.style.fill; ed.style.stroke = hex(it.strokeColor); ed.style.sw = it.strokeWidth || ed.style.sw;
    if (ed.sel.length) { applyStyle({ fill: ed.style.fill, stroke: ed.style.stroke }); commit(); }
    syncStylePanel();
  },
};
T.zoom = {
  name: "Zoom", key: "Z", hint: "Clique aproxima, Alt+clique afasta, arraste um retângulo para enquadrar. Roda do mouse com Ctrl também dá zoom.",
  down(p) { this.start = p; },
  move(p) { if (this.start) { marquee = new P.Rectangle(this.start, p); drawUI(); } },
  up(p, e) {
    const m = marquee; marquee = null; const s = this.start; this.start = null;
    if (m && m.width * view().zoom > 6) fitRect(m, 10); else zoomTo(view().zoom * (e.altKey ? 0.5 : 2), s || p);
  },
};
T.hand = { name: "Mão", key: "H", hint: "Arraste para mover a vista. Atalho: segure Espaço com qualquer ferramenta." };

// ---------- barra de ferramentas ----------
const TOOLS = ["select", "node", "|", "pen", "pencil", "brush", "|", "shape", "text", "|", "eraser", "knife", "crop", "|", "eyedrop", "zoom", "hand"];
function buildToolbar() {
  const tb = $("tb"); tb.innerHTML = "";
  TOOLS.forEach((id) => {
    if (id === "|") { tb.appendChild(document.createElement("hr")); return; }
    const b = document.createElement("button"); b.dataset.t = id;
    b.title = `${T[id].name} (${T[id].key})`;
    b.innerHTML = id === "shape" ? svgI(SHI[ed.opt.shape]) + '<span class="more"></span>' : svgI(I[id]);
    b.onclick = (e) => { if (id === "shape" && (ed.tool === "shape" || e.detail === 0)) toggleFly(b); else setTool(id); };
    if (id === "shape") b.oncontextmenu = (e) => { e.preventDefault(); toggleFly(b); };
    tb.appendChild(b);
  });
  markTool();
}
function toggleFly(btn) {
  let f = document.querySelector(".fly");
  if (f) { f.remove(); return; }
  f = document.createElement("div"); f.className = "fly";
  Object.keys(SH).forEach((k) => {
    const b = document.createElement("button"); b.title = SH[k].n; b.innerHTML = svgI(SHI[k]); if (k === ed.opt.shape) b.className = "on";
    b.onclick = () => { ed.opt.shape = k; f.remove(); buildToolbar(); setTool("shape"); };
    f.appendChild(b);
  });
  const r = btn.getBoundingClientRect(); f.style.left = r.right + 6 + "px"; f.style.top = r.top + "px";
  document.body.appendChild(f);
  setTimeout(() => document.addEventListener("pointerdown", function off(e) { if (!f.contains(e.target)) { f.remove(); document.removeEventListener("pointerdown", off); } }), 0);
}
function markTool() { document.querySelectorAll("#tb button").forEach((b) => b.classList.toggle("on", b.dataset.t === ed.tool)); }
function setTool(id) {
  if (ed.tool === "pen" && id !== "pen") pen.finish();
  if (txt && id !== "text") endText();
  if (ed.tool === "node" && id !== "node") { P.project.deselectAll(); ed.nodePath = null; }
  ed.tool = id; markTool(); ctxBar();
  $("cv").style.cursor = { hand: "grab", zoom: "zoom-in", text: "text", eyedrop: "crosshair", select: "default", node: "default" }[id] || "crosshair";
  if (id === "node" && ed.sel.length === 1 && (ed.sel[0] instanceof P.Path || ed.sel[0] instanceof P.CompoundPath)) node.pick(ed.sel[0]);
  drawUI(); panels();
}

// ---------- barra de contexto ----------
function ctxBar() {
  const c = $("ctx"), t = ed.tool, o = ed.opt;
  let h = `<span class="tname">${esc(T[t].name)}${t === "shape" ? " · " + esc(SH[o.shape].n) : ""}</span>`;
  if (t === "brush") {
    h += `<label>Pincel <select id="cBr">${Object.entries(BR).map(([k, b]) => `<option value="${k}"${k === o.brush ? " selected" : ""}>${esc(b.n)}</option>`).join("")}</select></label>
      <label>Tamanho <input type="range" id="cBs" min="1" max="200" value="${o.bSize}"><input type="number" class="num" id="cBsN" min="1" max="1000" value="${o.bSize}"></label>
      <label>Suavização <input type="range" id="cBm" min="0" max="100" value="${o.bSmooth}"></label>
      <label>Opacidade <input type="range" id="cBo" min="5" max="100" value="${o.bOp}"></label>`;
  } else if (t === "pencil") {
    h += `<label>Suavização <input type="range" id="cPs" min="0" max="100" value="${o.pSmooth}"></label><label><input type="checkbox" id="cPc"${o.pClose ? " checked" : ""}> Fechar forma</label>`;
  } else if (t === "eraser") {
    h += `<label>Tamanho <input type="range" id="cEs" min="2" max="300" value="${o.eSize}"><input type="number" class="num" id="cEsN" min="1" max="1000" value="${o.eSize}"></label>
      <label>Modo <select id="cEm"><option value="area"${o.eMode === "area" ? " selected" : ""}>Apagar área</option><option value="obj"${o.eMode === "obj" ? " selected" : ""}>Apagar objeto inteiro</option></select></label>
      <label><input type="checkbox" id="cEa"${o.eAll ? " checked" : ""}> Todas as camadas</label>`;
  } else if (t === "text") {
    const fonts = ["Inter, Arial, sans-serif", "Arial, sans-serif", "Helvetica, Arial, sans-serif", "Verdana, sans-serif", "Trebuchet MS, sans-serif", "Georgia, serif", "Times New Roman, serif", "Garamond, serif", "Courier New, monospace", "Impact, sans-serif", "Comic Sans MS, cursive", "Brush Script MT, cursive"];
    h += `<label>Fonte <select id="cFf">${fonts.map((f) => `<option value="${esc(f)}"${f === o.font ? " selected" : ""}>${esc(f.split(",")[0])}</option>`).join("")}</select></label>
      <label>Tamanho <input type="number" class="num" id="cFs" min="4" max="2000" value="${o.fSize}"></label>
      <label>Peso <select id="cFw">${[["300", "Leve"], ["400", "Normal"], ["600", "Seminegrito"], ["700", "Negrito"], ["900", "Black"]].map(([v, n]) => `<option value="${v}"${v === o.fWeight ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label>Alinhar <select id="cFa">${[["left", "Esquerda"], ["center", "Centro"], ["right", "Direita"]].map(([v, n]) => `<option value="${v}"${v === o.fAlign ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label>Entrelinha <input type="number" class="num" id="cFl" min="0.6" max="4" step="0.1" value="${o.fLead}"></label>`;
  } else if (t === "shape") {
    h += `<span class="hint">Forma: </span>` + Object.keys(SH).map((k) => `<button class="btn" data-sk="${k}" title="${esc(SH[k].n)}" style="padding:0 6px${k === o.shape ? ";border-color:" + ACC : ""}">${svgI(SHI[k]).replace("<svg", '<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6"')}</button>`).join("");
  } else if (t === "node") {
    h += `<span class="ibtns"><button id="nCorner">Canto</button><button id="nSmooth">Suave</button><button id="nDel">Excluir nó</button><button id="nBreak">Quebrar no nó</button><button id="nClose">Fechar/abrir</button><button id="nRev">Inverter sentido</button></span>`;
  } else if (t === "crop") {
    h += `<label>L <input type="number" class="num" id="cAw" value="${ed.ab.w}"></label><label>A <input type="number" class="num" id="cAh" value="${ed.ab.h}"></label>
      <button class="btn" id="cFit">Ajustar à arte</button><button class="btn" id="cClip">Cortar o que está fora</button>`;
  }
  h += `<span class="hint">${esc(T[t].hint)}</span>`;
  c.innerHTML = h;
  const on = (id, ev, f) => { const el = $(id); if (el) el.addEventListener(ev, f); };
  on("cBr", "change", (e) => (o.brush = e.target.value));
  on("cBs", "input", (e) => { o.bSize = +e.target.value; $("cBsN").value = o.bSize; });
  on("cBsN", "change", (e) => { o.bSize = clamp(+e.target.value, 1, 1000); $("cBs").value = o.bSize; });
  on("cBm", "input", (e) => (o.bSmooth = +e.target.value));
  on("cBo", "input", (e) => (o.bOp = +e.target.value));
  on("cPs", "input", (e) => (o.pSmooth = +e.target.value));
  on("cPc", "change", (e) => (o.pClose = e.target.checked));
  on("cEs", "input", (e) => { o.eSize = +e.target.value; $("cEsN").value = o.eSize; });
  on("cEsN", "change", (e) => { o.eSize = clamp(+e.target.value, 1, 1000); $("cEs").value = o.eSize; });
  on("cEm", "change", (e) => (o.eMode = e.target.value));
  on("cEa", "change", (e) => (o.eAll = e.target.checked));
  const textOpt = (key, prop, conv) => (e) => { o[key] = conv ? conv(e.target.value) : e.target.value; const ts = ed.sel.filter((s) => s instanceof P.PointText); ts.forEach((t) => { t[prop] = o[key]; if (prop === "fontSize") t.leading = o.fSize * o.fLead; }); if (key === "fLead") ts.forEach((t) => (t.leading = t.fontSize * o.fLead)); if (ts.length) { commit(); drawUI(); placeTextEditor(); } };
  on("cFf", "change", textOpt("font", "fontFamily")); on("cFs", "change", textOpt("fSize", "fontSize", Number));
  on("cFw", "change", textOpt("fWeight", "fontWeight")); on("cFa", "change", textOpt("fAlign", "justification"));
  on("cFl", "change", textOpt("fLead", "leading", Number));
  c.querySelectorAll("[data-sk]").forEach((b) => (b.onclick = () => { o.shape = b.dataset.sk; buildToolbar(); ctxBar(); }));
  on("nCorner", "click", () => { node.segs().forEach((s) => { s.handleIn = null; s.handleOut = null; }); commit(); });
  on("nSmooth", "click", () => { node.segs().forEach((s) => s.smooth({ type: "catmull-rom" })); commit(); });
  on("nDel", "click", () => node.del());
  on("nBreak", "click", () => { const s = node.segs()[0]; if (!s) return toast("Selecione um nó."); const pth = s.path; if (pth.closed) { pth.splitAt(pth.getLocationOf(s.point)); } else { const r = pth.splitAt(pth.getLocationOf(s.point)); if (r && !r.parent) r.insertAbove(pth); } commit(); });
  on("nClose", "click", () => { const n = ed.nodePath; if (!n) return; (n.children || [n]).forEach((c) => (c.closed = !c.closed)); commit(); });
  on("nRev", "click", () => { const n = ed.nodePath; if (n) { (n.children || [n]).forEach((c) => c.reverse()); commit(); } });
  on("cAw", "change", (e) => { setArtboard(new P.Rectangle(ed.ab.x, ed.ab.y, +e.target.value, ed.ab.h)); commit(); });
  on("cAh", "change", (e) => { setArtboard(new P.Rectangle(ed.ab.x, ed.ab.y, ed.ab.w, +e.target.value)); commit(); });
  on("cFit", "click", () => { const b = contentBounds(); if (b) { setArtboard(b); commit(); fitArtboard(); } });
  on("cClip", "click", clipToArtboard);
}

// ---------- painel: cor ----------
const SWATCHES = ["#000000", "#FFFFFF", "#1D3557", "#457B9D", "#A8DADC", "#E63946", "#FF5C7A", "#F4A261", "#FFC24B", "#2FD3A5", "#2A9D8F", "#4F8CFF", "#6C4AB6", "#8D99AE", "#264653", "#6B4226"];
function swatches() {
  const doc = new Set();
  userLayers().forEach((L) => leaves(L).forEach((l) => { const f = hex(l.fillColor); if (f) doc.add(f); }));
  const list = [...new Set([...SWATCHES, ...[...doc].slice(0, 16)])];
  $("pSwatches").innerHTML = list.map((c) => `<button style="background:${c}" data-c="${c}" title="${c} · clique: preenchimento · Shift+clique: contorno"></button>`).join("");
}
$("pSwatches").addEventListener("click", (e) => {
  const c = e.target.dataset && e.target.dataset.c; if (!c) return;
  if (e.shiftKey) { ed.style.stroke = c; applyStyle({ stroke: c }); } else { ed.style.fill = c; applyStyle({ fill: c }); }
  syncStylePanel(); if (ed.sel.length) commit();
});
function applyStyle(s) {
  ed.sel.forEach((top) => leaves(top).forEach((it) => {
    if (it instanceof P.Raster) return;
    if ("fill" in s) { if (it.data.brush || (it.parent && it.parent.data && it.parent.data.brush)) it.fillColor = s.fill || it.fillColor; else it.fillColor = s.fill; }
    if ("stroke" in s) { if (it.data.brush || (it.parent && it.parent.data && it.parent.data.brush)) it.fillColor = s.stroke || it.fillColor; else it.strokeColor = s.stroke; }
    if ("sw" in s) it.strokeWidth = s.sw;
    if ("cap" in s) it.strokeCap = s.cap;
    if ("dash" in s) it.dashArray = s.dash ? s.dash.split(",").map((v) => +v * Math.max(1, it.strokeWidth)) : [];
  }));
  if ("op" in s) ed.sel.forEach((top) => (top.opacity = s.op));
}
function syncStylePanel() {
  const s = ed.style;
  $("pFill").value = (s.fill || "#ffffff").toLowerCase().slice(0, 7); $("pFillNone").checked = !s.fill;
  $("pStroke").value = (s.stroke || "#000000").toLowerCase().slice(0, 7); $("pStrokeNone").checked = !s.stroke;
  $("pSw").value = s.sw; $("pSwN").value = s.sw; $("pOp").value = Math.round(s.op * 100); $("pOpO").textContent = Math.round(s.op * 100) + "%";
  $("pCap").value = s.cap; $("pDash").value = s.dash;
}
let styleT;
const styleCommit = () => { clearTimeout(styleT); styleT = setTimeout(() => { if (ed.sel.length) commit(); }, 350); };
$("pFill").addEventListener("input", (e) => { ed.style.fill = e.target.value.toUpperCase(); $("pFillNone").checked = false; applyStyle({ fill: ed.style.fill }); styleCommit(); });
$("pFillNone").addEventListener("change", (e) => { ed.style.fill = e.target.checked ? null : $("pFill").value.toUpperCase(); applyStyle({ fill: ed.style.fill }); styleCommit(); });
$("pStroke").addEventListener("input", (e) => { ed.style.stroke = e.target.value.toUpperCase(); $("pStrokeNone").checked = false; applyStyle({ stroke: ed.style.stroke }); styleCommit(); });
$("pStrokeNone").addEventListener("change", (e) => { ed.style.stroke = e.target.checked ? null : $("pStroke").value.toUpperCase(); applyStyle({ stroke: ed.style.stroke }); styleCommit(); });
const setSw = (v) => { ed.style.sw = clamp(+v || 0, 0, 500); $("pSw").value = ed.style.sw; $("pSwN").value = ed.style.sw; applyStyle({ sw: ed.style.sw }); styleCommit(); };
$("pSw").addEventListener("input", (e) => setSw(e.target.value)); $("pSwN").addEventListener("change", (e) => setSw(e.target.value));
$("pOp").addEventListener("input", (e) => { ed.style.op = +e.target.value / 100; $("pOpO").textContent = e.target.value + "%"; applyStyle({ op: ed.style.op }); styleCommit(); });
$("pCap").addEventListener("change", (e) => { ed.style.cap = e.target.value; applyStyle({ cap: ed.style.cap }); styleCommit(); });
$("pDash").addEventListener("change", (e) => { ed.style.dash = e.target.value; applyStyle({ dash: ed.style.dash }); styleCommit(); });
function styleFromSel() {
  const top = ed.sel[0]; if (!top) return;
  const it = leaves(top).find((l) => !(l instanceof P.Raster)); if (!it) return;
  const isBrush = it.data.brush || (it.parent && it.parent.data && it.parent.data.brush);
  ed.style.fill = isBrush ? ed.style.fill : hex(it.fillColor);
  ed.style.stroke = isBrush ? hex(it.fillColor) : hex(it.strokeColor);
  if (!isBrush) ed.style.sw = +(it.strokeWidth || 0).toFixed(2);
  ed.style.op = top.opacity; ed.style.cap = it.strokeCap || "round";
  syncStylePanel();
}

// ---------- painel: transformar, forma, organizar ----------
function panelsTransform() {
  const b = ed.sel.length ? selBounds() : null;
  [["tX", b && b.x], ["tY", b && b.y], ["tW", b && b.width], ["tH", b && b.height], ["tR", ed.sel.length === 1 ? Math.round(ed.sel[0].data.rot || 0) : ""]].forEach(([id, v]) => {
    const el = $(id); if (document.activeElement === el) return; el.value = v === null || v === "" || v === undefined ? "" : Math.round(v * 100) / 100; el.disabled = !b;
  });
}
function onTransform(id) {
  if (!ed.sel.length) return;
  const b = selBounds(), v = +$(id).value;
  if (id === "tX") ed.sel.forEach((s) => s.translate(new P.Point(v - b.x, 0)));
  if (id === "tY") ed.sel.forEach((s) => s.translate(new P.Point(0, v - b.y)));
  if (id === "tW" || id === "tH") {
    if (v <= 0) return;
    let sx = id === "tW" ? v / b.width : 1, sy = id === "tH" ? v / b.height : 1;
    if ($("tLock").checked) { if (id === "tW") sy = sx; else sx = sy; }
    ed.sel.forEach((s) => s.scale(sx, sy, b.topLeft)); ed.sel.forEach(normalizeShape);
  }
  if (id === "tR") ed.sel.forEach((s) => { const cur = s.data.rot || 0; s.rotate(v - cur, s.bounds.center); s.data.rot = v; });
  commit(); drawUI(); panelsTransform();
}
["tX", "tY", "tW", "tH", "tR"].forEach((id) => $(id).addEventListener("change", () => onTransform(id)));
function panelShape() {
  const it = ed.sel.length === 1 ? ed.sel[0] : null, d = it && it.data && it.data.shape;
  $("shpBox").hidden = !d || d.k === "lin";
  if (!d || d.k === "lin") return;
  const S = SH[d.k];
  $("shpBox").querySelector("summary").textContent = "Forma · " + S.n;
  $("shpParams").innerHTML = `<div class="grid4"><label>Largura <input type="number" class="num" data-sp="w" value="${Math.round(d.w * 100) / 100}"></label><label>Altura <input type="number" class="num" data-sp="h" value="${Math.round(d.h * 100) / 100}"></label></div>` +
    (S.ui || []).map(([k, lab, mn, mx, st]) => `<div class="prow"><span>${esc(lab)}</span><input type="range" data-sp="${k}" min="${mn}" max="${mx}" step="${st}" value="${d.p[k] !== undefined ? d.p[k] : S.p[k]}"><input type="number" class="num" data-spn="${k}" min="${mn}" max="${mx}" step="${st}" value="${d.p[k] !== undefined ? d.p[k] : S.p[k]}" style="width:60px"></div>`).join("");
  $("shpParams").querySelectorAll("input").forEach((inp) => {
    const k = inp.dataset.sp || inp.dataset.spn;
    inp.addEventListener("input", () => {
      const cur = ed.sel[0]; const dd = cur.data.shape; const v = +inp.value;
      if (k === "w" || k === "h") { if (v > 0) dd[k] = v; } else { dd.p[k] = v; ed.opt.sp[dd.k] = Object.assign({}, ed.opt.sp[dd.k] || {}, { [k]: v }); const twin = $("shpParams").querySelector(inp.dataset.sp ? `[data-spn="${k}"]` : `[data-sp="${k}"]`); if (twin) twin.value = v; }
      const n = rebuildShape(cur); ed.sel = [n]; drawUI(); styleCommit();
    });
  });
}
$("bToCurves").onclick = () => { ed.sel.forEach(toCurves); commit(); panels(); toast("Agora é curva: edite com a ferramenta Nós (A)."); };
const ARR = [
  ["front", "Trazer para frente (Ctrl+Shift+])", '<path d="M8 8h12v12H8z"/><path d="M4 4h12v4"/><path d="M4 4v12h4"/>', () => ed.sel.forEach((s) => s.bringToFront())],
  ["fwd", "Avançar (Ctrl+])", '<path d="M12 19V5M6 11l6-6 6 6"/>', () => ed.sel.slice().reverse().forEach((s) => { const n = s.nextSibling; if (n && !ed.sel.includes(n)) s.insertAbove(n); })],
  ["bwd", "Recuar (Ctrl+[)", '<path d="M12 5v14M6 13l6 6 6-6"/>', () => ed.sel.forEach((s) => { const n = s.previousSibling; if (n && !ed.sel.includes(n)) s.insertBelow(n); })],
  ["back", "Enviar para trás (Ctrl+Shift+[)", '<path d="M4 4h12v12H4z"/><path d="M20 8v12H8v-4"/>', () => ed.sel.slice().reverse().forEach((s) => s.sendToBack())],
  ["group", "Agrupar (Ctrl+G)", '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/><path d="M2 2h20v20H2z" stroke-dasharray="2 2"/>', group],
  ["ungroup", "Desagrupar (Ctrl+Shift+G)", '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>', ungroup],
  ["flipH", "Espelhar na horizontal", '<path d="M12 3v18"/><path d="M9 7L4 12l5 5zM15 7l5 5-5 5z"/>', () => { const c = selBounds().center; ed.sel.forEach((s) => s.scale(-1, 1, c)); }],
  ["flipV", "Espelhar na vertical", '<path d="M3 12h18"/><path d="M7 9l5-5 5 5zM7 15l5 5 5-5z"/>', () => { const c = selBounds().center; ed.sel.forEach((s) => s.scale(1, -1, c)); }],
  ["mask", "Máscara de recorte (o objeto de cima recorta os de baixo)", '<circle cx="12" cy="12" r="8"/><path d="M4 4h16v16H4z" stroke-dasharray="2 2"/>', clipMask],
  ["dup", "Duplicar (Ctrl+D)", '<rect x="8" y="8" width="12" height="12"/><path d="M4 16V4h12"/>', () => duplicate()],
  ["del", "Excluir (Delete)", '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', () => { ed.sel.forEach((s) => s.remove()); setSel([]); }],
];
const ALN = [
  ["l", "Alinhar à esquerda", '<path d="M4 3v18M8 7h12M8 15h7"/>'], ["ch", "Centralizar na horizontal", '<path d="M12 3v18M6 7h12M8 15h8"/>'], ["r", "Alinhar à direita", '<path d="M20 3v18M4 7h12M9 15h7"/>'],
  ["t", "Alinhar ao topo", '<path d="M3 4h18M7 8v12M15 8v7"/>'], ["cv", "Centralizar na vertical", '<path d="M3 12h18M7 6v12M15 8v8"/>'], ["b", "Alinhar à base", '<path d="M3 20h18M7 4v12M15 9v7"/>'],
  ["dh", "Distribuir na horizontal", '<path d="M4 4v16M20 4v16M10 8h4v8h-4z"/>'], ["dv", "Distribuir na vertical", '<path d="M4 4h16M4 20h16M8 10h8v4H8z"/>'],
];
const BOO = [
  ["unite", "Unir", '<path d="M3 9h8V3h10v12h-8v6H3z"/>'], ["subtract", "Subtrair (as de cima furam a de baixo)", '<path d="M3 3h12v6H9v6H3z"/><path d="M9 9h12v12H9z" stroke-dasharray="2 2"/>'],
  ["intersect", "Interseção", '<path d="M9 9h6v6H9z"/><path d="M3 3h12v12H3zM9 9h12v12H9z" stroke-dasharray="2 2"/>'], ["exclude", "Excluir sobreposição", '<path d="M3 3h12v6H9v6H3zM15 9h6v12H9v-6h6z"/>'],
  ["divide", "Dividir em partes", '<path d="M3 3h12v12H3zM9 9h12v12H9z"/>'],
];
function buildOrganize() {
  $("arrange").innerHTML = ARR.map(([k, t, ic]) => `<button data-ar="${k}" title="${esc(t)}">${svgI(ic)}</button>`).join("");
  $("align").innerHTML = ALN.map(([k, t, ic]) => `<button data-al="${k}" title="${esc(t)}">${svgI(ic)}</button>`).join("");
  $("bool").innerHTML = BOO.map(([k, t, ic]) => `<button data-bo="${k}" title="${esc(t)}">${svgI(ic)}</button>`).join("");
  $("arrange").onclick = (e) => { const b = e.target.closest("button"); if (!b || !ed.sel.length) return; ARR.find((a) => a[0] === b.dataset.ar)[3](); commit(); drawUI(); panels(); };
  $("align").onclick = (e) => { const b = e.target.closest("button"); if (b) align(b.dataset.al); };
  $("bool").onclick = (e) => { const b = e.target.closest("button"); if (b) boolOp(b.dataset.bo); };
}
function align(k) {
  if (!ed.sel.length) return;
  const ref = ed.sel.length > 1 ? selBounds() : abRect();
  if (k === "dh" || k === "dv") {
    if (ed.sel.length < 3) return toast("Selecione 3 ou mais objetos para distribuir.");
    const ax = k === "dh" ? "x" : "y"; const s = ed.sel.slice().sort((a, b) => a.bounds.center[ax] - b.bounds.center[ax]);
    const a0 = s[0].bounds.center[ax], a1 = s[s.length - 1].bounds.center[ax];
    s.forEach((it, i) => { const target = a0 + ((a1 - a0) * i) / (s.length - 1); const d = target - it.bounds.center[ax]; it.translate(ax === "x" ? new P.Point(d, 0) : new P.Point(0, d)); });
  } else ed.sel.forEach((it) => {
    const b = it.bounds; let dx = 0, dy = 0;
    if (k === "l") dx = ref.left - b.left; if (k === "r") dx = ref.right - b.right; if (k === "ch") dx = ref.center.x - b.center.x;
    if (k === "t") dy = ref.top - b.top; if (k === "b") dy = ref.bottom - b.bottom; if (k === "cv") dy = ref.center.y - b.center.y;
    it.translate(new P.Point(dx, dy));
  });
  commit(); drawUI(); panelsTransform();
}
function group() {
  if (ed.sel.length < 2) return;
  const items = ed.sel.slice().sort((a, b) => (a.isAbove(b) ? 1 : -1));
  const top = items[items.length - 1]; const g = new P.Group(); g.insertAbove(top); g.addChildren(items);
  setSel([g]);
}
function ungroup() {
  const out = [];
  ed.sel.slice().forEach((g) => {
    if (!(g instanceof P.Group)) { out.push(g); return; }
    const kids = g.removeChildren(); const parent = g.parent, idx = g.index;
    kids.forEach((k) => { if (k.clipMask) { k.clipMask = false; k.strokeColor = k.strokeColor || "#999999"; } if (g.opacity !== 1) k.opacity *= g.opacity; });
    parent.insertChildren(idx, kids); g.remove(); out.push(...kids);
  });
  setSel(out);
}
function clipMask() {
  if (ed.sel.length === 1 && ed.sel[0] instanceof P.Group && ed.sel[0].clipped) { ungroup(); return; }
  if (ed.sel.length < 2) return toast("Selecione a forma da máscara (em cima) e o que ela recorta.");
  const items = ed.sel.slice().sort((a, b) => (a.isAbove(b) ? 1 : -1));
  const mask = items.pop(); toCurves(mask);
  const g = new P.Group(); g.insertAbove(mask); g.addChild(mask); g.addChildren(items);
  mask.sendToBack(); g.clipped = true; setSel([g]);
}
function duplicate(off = 10) {
  if (!ed.sel.length) return;
  const cl = ed.sel.map((s) => { const c = s.clone(); c.insertAbove(s); c.translate(new P.Point(off, off)); return c; });
  setSel(cl);
}
function boolOp(k) {
  const items = ed.sel.filter((s) => s instanceof P.Path || s instanceof P.CompoundPath).sort((a, b) => (a.isAbove(b) ? 1 : -1));
  if (items.length < 2) return toast("Selecione 2 ou mais formas (caminhos) para essa operação.");
  items.forEach(toCurves);
  const base = items[0], rest = items.slice(1);
  const uni = (arr) => arr.reduce((a, b) => a.unite(b, { insert: false }));
  let res = [];
  if (k === "unite") res = [uni(items)];
  else if (k === "subtract") res = [base.subtract(uni(rest), { insert: false })];
  else if (k === "intersect") res = [rest.reduce((a, b) => a.intersect(b, { insert: false }), base)];
  else if (k === "exclude") res = [rest.reduce((a, b) => a.exclude(b, { insert: false }), base)];
  else if (k === "divide") {
    let fr = [{ p: base, src: base }];
    rest.forEach((o) => {
      const nf = [];
      fr.forEach((f) => { nf.push({ p: f.p.intersect(o, { insert: false }), src: o }); nf.push({ p: f.p.subtract(o, { insert: false }), src: f.src }); });
      nf.push({ p: o.subtract(uni(fr.map((f) => f.p)), { insert: false }), src: o });
      fr = nf;
    });
    res = []; fr.forEach((f) => explode(f.p).forEach((pc) => { if (Math.abs(pc.area) > 0.01) { copyStyle(f.src, pc); res.push(pc); } }));
    res.forEach((r) => r.insertBelow(base));
    items.forEach((i) => i.remove()); setSel(res); commit(); return;
  }
  res.forEach((r) => { copyStyle(base, r); r.insertBelow(base); });
  items.forEach((i) => i.remove());
  setSel(res.filter((r) => !(r.isEmpty && r.isEmpty()))); commit();
}

// ---------- painel: camadas ----------
function renderLayers() {
  if (!ed.ready) return;
  const box = $("lys"); box.innerHTML = "";
  userLayers().slice().reverse().forEach((L) => {
    const row = document.createElement("div"); row.className = "lyr" + (L === P.project.activeLayer ? " on" : "");
    const eye = document.createElement("button"); eye.textContent = "👁"; eye.title = L.visible ? "Ocultar" : "Mostrar"; eye.className = L.visible ? "" : "off";
    const lock = document.createElement("button"); lock.textContent = L.locked ? "🔒" : "🔓"; lock.title = L.locked ? "Destravar" : "Travar"; lock.className = L.locked ? "" : "off";
    const nm = document.createElement("span"); nm.className = "n"; nm.textContent = L.name; nm.title = "Duplo clique para renomear";
    const ct = document.createElement("small"); ct.textContent = L.children.length;
    row.append(eye, lock, nm, ct);
    eye.onclick = (e) => { e.stopPropagation(); L.visible = !L.visible; if (!L.visible) setSel(ed.sel.filter((s) => s.layer !== L)); commit(); };
    lock.onclick = (e) => { e.stopPropagation(); L.locked = !L.locked; if (L.locked) setSel(ed.sel.filter((s) => s.layer !== L)); commit(); };
    row.onclick = () => { L.activate(); renderLayers(); };
    nm.ondblclick = () => {
      const inp = document.createElement("input"); inp.value = L.name; nm.replaceWith(inp); inp.focus(); inp.select();
      const done = () => { L.name = inp.value.trim() || L.name; commit(); renderLayers(); };
      inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") inp.blur(); if (e.key === "Escape") { inp.value = L.name; inp.blur(); } };
      inp.onblur = done;
    };
    box.appendChild(row);
  });
}
$("lyAdd").onclick = () => { const a = activeLayer(); const L = newLayer(); L.insertAbove(a); commit(); };
$("lyDup").onclick = () => { const a = activeLayer(); const c = a.clone(); c.insertAbove(a); c.name = a.name + " cópia"; c.activate(); commit(); };
$("lyDel").onclick = () => { const a = activeLayer(); if (userLayers().length < 2) { a.removeChildren(); } else { a.remove(); userLayers().slice(-1)[0].activate(); } setSel([]); commit(); };
$("lyUp").onclick = () => { const a = activeLayer(); const n = a.nextSibling; if (n && n !== uiL) a.insertAbove(n); commit(); };
$("lyDown").onclick = () => { const a = activeLayer(); const n = a.previousSibling; if (n && n !== bgL) a.insertBelow(n); commit(); };
$("lyMove").onclick = () => { const a = activeLayer(); if (!ed.sel.length) return toast("Selecione objetos primeiro."); a.addChildren(ed.sel); a.activate(); commit(); };

function panels() {
  if (!ed.ready) return;
  styleFromSel(); panelsTransform(); panelShape(); swatches();
  const txts = ed.sel.filter((s) => s instanceof P.PointText);
  if (txts.length && ed.tool === "text") { const t = txts[0]; Object.assign(ed.opt, { fSize: t.fontSize, fWeight: String(t.fontWeight), fAlign: t.justification }); }
}

// ======================================================================
// ARQUIVOS
// ======================================================================
const META = "vetor-doc";
function exportSVG(withMeta) {
  const { x, y, w, h } = ed.ab;
  let body = "";
  for (const L of userLayers()) {
    if (!withMeta && (!L.visible || L.data.ref)) continue;
    // exporta a camada inteira (o Paper põe no <g> o estilo comum e omite nos filhos), depois troca a etiqueta do <g>
    const vis = L.visible; L.visible = true;
    let g = L.children.length ? L.exportSVG({ asString: true, precision: 3 }).replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "") : "<g></g>";
    L.visible = vis;
    const id = L.name.replace(/[^\p{L}\p{N}_-]+/gu, "_");
    const open = g.match(/^<g[^>]*>/)[0];
    const attrs = open.replace(/^<g/, "").replace(/>$/, "").replace(/\s(id|display|visibility)="[^"]*"/g, "");
    const inner = g.slice(open.length, g.length - 4);
    body += `<g id="${esc(id)}" serif:id="${esc(L.name)}"${L.visible ? "" : ' display="none"'}${attrs}>${inner}</g>\n`;
  }
  body = body.replace(/ (font-family|font-weight|font-size|text-anchor)="none"/g, "").replace(/ data-paper-data="[^"]*"/g, "").replace(/ stroke-dasharray=""/g, "").replace(/ style="mix-blend-mode: normal"/g, "");
  const meta = withMeta ? `<metadata id="${META}">${esc(docState())}</metadata>\n` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:serif="http://www.serif.com/" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">\n${meta}${body}</svg>\n`;
}
async function saveBlob(blob, filename) {
  try {
    const dl = window.claude && window.claude.use ? await Promise.race([window.claude.use("downloads"), new Promise((r) => setTimeout(() => r(null), 1500))]) : null;
    if (dl) { await dl.save({ filename, data: blob }); return true; }
  } catch (e) { if (e && e.name === "AbortError") return false; console.warn(e); }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}
const fileName = () => (ed.name || "desenho").replace(/[\\/:*?"<>|]+/g, "-");
async function save(as) {
  if (txt) endText(); if (pen.path) pen.finish();
  const svg = exportSVG(true);
  if (!as && ed.fh) {
    try { const wr = await ed.fh.createWritable(); await wr.write(svg); await wr.close(); ed.dirty = false; docTitle(); toast("Salvo em " + ed.fh.name); return; } catch (e) { console.warn(e); }
  }
  if (window.showSaveFilePicker) {
    try {
      const fh = await window.showSaveFilePicker({ suggestedName: fileName() + ".svg", types: [{ description: "Desenho do Vetor (SVG)", accept: { "image/svg+xml": [".svg"] } }] });
      const wr = await fh.createWritable(); await wr.write(svg); await wr.close();
      ed.fh = fh; ed.name = fh.name.replace(/\.svg$/i, ""); ed.dirty = false; docTitle(); toast("Salvo em " + fh.name); return;
    } catch (e) { if (e && e.name === "AbortError") return; console.warn(e); }
  }
  if (await saveBlob(new Blob([svg], { type: "image/svg+xml" }), fileName() + ".svg")) { ed.dirty = false; docTitle(); }
}
async function exportPNG() {
  const svg = exportSVG(false), { w, h } = ed.ab;
  const k = Math.min(4, Math.max(1, 4000 / Math.max(w, h)));
  // o SVG é rasterizado já no tamanho final (senão o navegador desenha pequeno e amplia, borrando)
  const big = svg.replace(/(<svg[^>]*?) width="[^"]*" height="[^"]*"/, `$1 width="${Math.round(w * k)}" height="${Math.round(h * k)}"`);
  const img = new Image(); img.src = URL.createObjectURL(new Blob([big], { type: "image/svg+xml" }));
  await img.decode().catch(() => {});
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  c.toBlob((b) => saveBlob(b, fileName() + ".png"), "image/png");
}
function openSVGText(text, name, fh) {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const meta = doc.getElementById(META);
  if (meta) {
    try { const st = JSON.parse(meta.textContent); loadState(st); ed.name = name || st.name; ed.fh = fh || null; resetHistory(); ed.dirty = false; docTitle(); fitArtboard(); toast("Desenho aberto com todas as camadas editáveis."); return; } catch (e) { console.warn(e); }
  }
  const root = doc.documentElement; const vb = (root.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
  const w = vb.length === 4 ? vb[2] : parseFloat(root.getAttribute("width")) || 1000, h = vb.length === 4 ? vb[3] : parseFloat(root.getAttribute("height")) || 1000;
  ed.sel = []; userLayers().forEach((l) => l.remove());
  ed.ab = { x: vb.length === 4 ? vb[0] : 0, y: vb.length === 4 ? vb[1] : 0, w, h };
  importSVGLayers(text);
  ed.name = name || "Sem título"; ed.fh = fh || null; drawArtboard(); resetHistory(); ed.dirty = false; docTitle(); renderLayers(); fitArtboard(); panels();
}
// cada <g> de primeiro nível vira uma camada; o resto vai para "Camada 1"
function importSVGLayers(text, prefix) {
  const g = P.project.importSVG(text, { insert: false, expandShapes: true });
  let kids = g.children.slice();
  if (kids.length === 1 && kids[0] instanceof P.Group && !kids[0].name) kids = kids[0].children.slice();
  kids = kids.filter((k) => !k.clipMask);
  let loose = null; const made = [];
  kids.forEach((k) => {
    if (k instanceof P.Group && !k.clipped) {
      const L = newLayer((prefix || "") + (k.name || "Camada " + (userLayers().length + 1)).replace(/_/g, " "));
      L.addChildren(k.removeChildren()); made.push(L);
    } else { if (!loose) { loose = newLayer((prefix || "") + "Camada 1"); made.push(loose); } loose.addChild(k); }
  });
  if (!userLayers().length) newLayer("Camada 1");
  uiL.bringToFront();
  return made;
}
async function readFile(f) { return await f.text(); }
function wants(f) { return /svg/i.test(f.type) || /\.svg$/i.test(f.name) || ed.active; }
async function openAny(f, fh) {
  if (/svg/i.test(f.type) || /\.svg$/i.test(f.name)) {
    if (ed.dirty && !(await ask("Abrir outro arquivo?", "As alterações não salvas deste desenho serão perdidas.", "Abrir"))) return;
    showEditor(); openSVGText(await readFile(f), f.name.replace(/\.svg$/i, ""), fh);
  } else if (/^image\//.test(f.type)) {
    if (ed.active) { placeRef(f); return; }
    window.__vetor.openFile(f);
  } else toast("Formato não suportado: use SVG, PNG, JPG ou WebP.");
}
async function openDialog() {
  if (window.showOpenFilePicker) {
    try {
      const [fh] = await window.showOpenFilePicker({ types: [{ description: "SVG ou imagem", accept: { "image/svg+xml": [".svg"], "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"] } }] });
      const f = await fh.getFile(); openAny(f, /\.svg$/i.test(f.name) ? fh : null); return;
    } catch (e) { if (e && e.name === "AbortError") return; console.warn(e); }
  }
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".svg,image/svg+xml,image/png,image/jpeg,image/webp";
  inp.onchange = () => inp.files[0] && openAny(inp.files[0]); inp.click();
}
function imageCanvas(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0); res(c); }; im.onerror = rej; im.src = src; });
}
async function placeRef(f) {
  const c = await imageCanvas(URL.createObjectURL(f));
  const L = newLayer("Referência"); L.data.ref = true; L.insertBelow(userLayers()[0] === L ? uiL : userLayers()[0]);
  const r = new P.Raster(c); L.addChild(r); r.data.ref = true; r.opacity = 0.5;
  const s = Math.min(ed.ab.w / c.width, ed.ab.h / c.height, 1); r.scale(s); r.position = abRect().center;
  L.locked = true; (userLayers().filter((l) => l !== L).slice(-1)[0] || newLayer("Camada 1")).activate();
  commit(); toast("Imagem colocada numa camada travada \"Referência\" (50%). Desenhe por cima com a Caneta.");
}
async function importTraced(svg, w, h, imgSrc, name) {
  showEditor();
  const empty = !userLayers().some((l) => l.children.length);
  if (empty) { userLayers().forEach((l) => l.remove()); ed.ab = { x: 0, y: 0, w, h }; ed.name = name + " (vetor)"; ed.fh = null; drawArtboard(); }
  if (imgSrc) {
    try {
      const c = await imageCanvas(imgSrc); const L = newLayer("Original (referência)"); L.data.ref = true;
      const r = new P.Raster(c); r.data.ref = true; L.addChild(r); r.bounds = new P.Rectangle(0, 0, w, h); L.visible = false; L.locked = true;
    } catch (e) { console.warn(e); }
  }
  const made = importSVGLayers(svg);
  made.forEach((L) => { const m = L.name.match(/^Cor-(\d+)-([0-9A-F]{6})(-fundo)?$/i) || L.name.match(/^Cor (\d+) ([0-9A-F]{6})( fundo)?$/i); if (m) L.name = `Cor ${m[1]} #${m[2].toUpperCase()}${m[3] ? " (fundo)" : ""}`; });
  (made.slice(-1)[0] || activeLayer()).activate();
  if (empty) resetHistory(); commit(); fitArtboard(); docTitle();
  toast("Vetor aberto no editor: cada cor é uma camada. A imagem original está numa camada oculta de referência.");
}
function newDocDialog() {
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<div class="box" role="dialog" aria-label="Novo documento"><h3>Novo documento</h3>
    <div class="pres">${[["Quadrado", 1000, 1000], ["Logo", 500, 500], ["Full HD", 1920, 1080], ["Story 9:16", 1080, 1920], ["Post 4:5", 1080, 1350], ["A4 300 dpi", 2480, 3508]].map(([n, w, h]) => `<button data-w="${w}" data-h="${h}">${n} <small>${w}×${h}</small></button>`).join("")}</div>
    <div class="grid4"><label>Largura <input type="number" class="num" id="ndW" value="${ed.ab.w}" min="1"></label><label>Altura <input type="number" class="num" id="ndH" value="${ed.ab.h}" min="1"></label></div>
    <div class="prow" style="margin-top:10px"><span>Nome</span><input type="text" id="ndN" value="Sem título" style="flex:1"></div>
    ${ed.dirty ? '<p style="color:var(--warn);font-size:13px">As alterações não salvas do desenho atual serão perdidas.</p>' : ""}
    <div class="acts"><button class="btn" id="ndC">Cancelar</button><button class="btn pri" id="ndOk">Criar</button></div></div>`;
  document.body.appendChild(m);
  m.querySelectorAll(".pres button").forEach((b) => (b.onclick = () => { $("ndW").value = b.dataset.w; $("ndH").value = b.dataset.h; }));
  const close = () => m.remove();
  $("ndC").onclick = close; m.onclick = (e) => { if (e.target === m) close(); };
  $("ndOk").onclick = () => {
    const w = Math.max(1, +$("ndW").value || 1000), h = Math.max(1, +$("ndH").value || 1000);
    showEditor(); ed.sel = []; userLayers().forEach((l) => l.remove()); newLayer("Camada 1");
    ed.ab = { x: 0, y: 0, w, h }; ed.name = $("ndN").value.trim() || "Sem título"; ed.fh = null;
    drawArtboard(); resetHistory(); ed.dirty = false; docTitle(); renderLayers(); fitArtboard(); panels(); close();
  };
  $("ndW").focus();
}
function ask(title, msg, okLabel) {
  return new Promise((res) => {
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="box" role="dialog"><h3>${esc(title)}</h3><p>${esc(msg)}</p><div class="acts"><button class="btn" data-r="0">Cancelar</button><button class="btn pri" data-r="1">${esc(okLabel)}</button></div></div>`;
    m.onclick = (e) => { const b = e.target.closest("[data-r]"); if (b || e.target === m) { m.remove(); res(!!(b && b.dataset.r === "1")); } };
    document.body.appendChild(m);
  });
}

// ======================================================================
// ENTRADA (mouse, caneta, teclado)
// ======================================================================
let pan = null, space = false;
function evPoint(e) { const r = $("cv").getBoundingClientRect(); return new P.Point(e.clientX - r.left, e.clientY - r.top); }
function bindCanvas() {
  const cv = $("cv");
  cv.addEventListener("pointerdown", (e) => {
    if (txt && ed.tool !== "text") endText();
    const vp = evPoint(e); const p = view().viewToProject(vp);
    cv.setPointerCapture(e.pointerId); ed.down = true;
    if (space || ed.tool === "hand" || e.button === 1) { pan = { x: e.clientX, y: e.clientY }; cv.style.cursor = "grabbing"; return; }
    if (e.button === 2) return;
    if (e.detail === 2 && T[ed.tool].dbl) { T[ed.tool].dbl(p, e); return; }
    T[ed.tool].down && T[ed.tool].down(p, e);
  });
  cv.addEventListener("pointermove", (e) => {
    const p = view().viewToProject(evPoint(e));
    if (pan) { const v = view(); v.center = v.center.subtract(new P.Point(e.clientX - pan.x, e.clientY - pan.y).divide(v.zoom)); pan = { x: e.clientX, y: e.clientY }; afterView(); return; }
    if (ed.down) { const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ce of (evs.length ? evs : [e])) T[ed.tool].move && T[ed.tool].move(view().viewToProject(evPoint(ce)), ce); }
    else if (ed.tool === "pen") pen.hoverMove(p, e);
  });
  const end = (e) => {
    if (!ed.down) return; ed.down = false;
    if (pan) { pan = null; $("cv").style.cursor = space ? "grab" : ""; setTool(ed.tool); return; }
    T[ed.tool].up && T[ed.tool].up(view().viewToProject(evPoint(e)), e);
  };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  cv.addEventListener("mousedown", (e) => e.preventDefault());
  cv.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey || e.altKey) zoomBy(Math.exp(-e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 50 ? 0.01 : 0.0015)), evPoint(e));
    else { const v = view(); const dx = e.shiftKey ? e.deltaY : e.deltaX, dy = e.shiftKey ? 0 : e.deltaY; v.center = v.center.add(new P.Point(dx, dy).divide(v.zoom)); afterView(); }
  }, { passive: false });
}
const KEYS = { v: "select", a: "node", p: "pen", n: "pencil", b: "brush", m: "shape", t: "text", e: "eraser", y: "knife", c: "crop", i: "eyedrop", z: "zoom", h: "hand" };
document.addEventListener("keydown", (e) => {
  if (!ed.active || typing(e) || document.querySelector(".modal")) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod) {
    const act = {
      z: () => (e.shiftKey ? redo() : undo()), y: redo, s: () => save(e.shiftKey), o: openDialog,
      c: () => { if (ed.sel.length) ed.clip = ed.sel.map((s) => s.exportJSON({ asString: true })); },
      x: () => { if (ed.sel.length) { ed.clip = ed.sel.map((s) => s.exportJSON({ asString: true })); ed.sel.forEach((s) => s.remove()); setSel([]); commit(); } },
      v: () => { if (!ed.clip) return; const L = activeLayer(); const its = ed.clip.map((j) => { const it = P.Base.importJSON(j); L.addChild(it); it.translate(new P.Point(10, 10)); return it; }); setSel(its); commit(); },
      d: () => { duplicate(); commit(); },
      a: () => { setTool(ed.tool === "node" ? "node" : "select"); if (ed.tool === "node" && ed.nodePath) { (ed.nodePath.children ? ed.nodePath.children.flatMap((c) => c.segments) : ed.nodePath.segments).forEach((s) => (s.selected = true)); } else setSel(userLayers().filter((L) => L.visible && !L.locked).flatMap((L) => L.children.filter((c) => c.visible && !c.locked))); },
      g: () => { e.shiftKey ? ungroup() : group(); commit(); },
      "0": fitArtboard, "1": () => zoomTo(1), "=": () => zoomBy(1.25), "+": () => zoomBy(1.25), "-": () => zoomBy(0.8),
      "]": () => { ARR.find((a) => a[0] === (e.shiftKey ? "front" : "fwd"))[3](); commit(); }, "[": () => { ARR.find((a) => a[0] === (e.shiftKey ? "back" : "bwd"))[3](); commit(); },
      "}": () => { ARR.find((a) => a[0] === "front")[3](); commit(); }, "{": () => { ARR.find((a) => a[0] === "back")[3](); commit(); },
    }[k];
    if (act) { e.preventDefault(); act(); drawUI(); }
    return;
  }
  if (k === " ") { if (!space) { space = true; $("cv").style.cursor = "grab"; } e.preventDefault(); return; }
  if (k === "escape") { if (ed.tool === "pen") pen.finish(); else if (ed.tool === "node" && ed.nodePath) node.pick(null); else setSel([]); return; }
  if (k === "enter" && ed.tool === "pen") { pen.finish(); return; }
  if (k === "delete" || k === "backspace") { e.preventDefault(); if (ed.tool === "node" && node.del()) return; if (ed.tool === "pen" && pen.path) { pen.path.lastSegment.remove(); if (!pen.path.segments.length) { pen.path.remove(); pen.path = null; } drawUI(); return; } if (ed.sel.length) { ed.sel.forEach((s) => s.remove()); setSel([]); commit(); } return; }
  if (k.startsWith("arrow")) {
    e.preventDefault(); const d = e.shiftKey ? 10 : 1; const v = { arrowleft: [-d, 0], arrowright: [d, 0], arrowup: [0, -d], arrowdown: [0, d] }[k];
    if (ed.tool === "node" && node.segs().length) node.segs().forEach((s) => (s.point = s.point.add(new P.Point(v)))); else ed.sel.forEach((s) => s.translate(new P.Point(v)));
    drawUI(); panelsTransform(); clearTimeout(styleT); styleT = setTimeout(commit, 400); return;
  }
  if (k === "[" || k === "]") { const f = k === "]" ? 1.15 : 1 / 1.15; if (ed.tool === "eraser") ed.opt.eSize = clamp(Math.round(ed.opt.eSize * f), 1, 1000); else ed.opt.bSize = clamp(Math.round(ed.opt.bSize * f), 1, 1000); ctxBar(); return; }
  if (KEYS[k] && !e.altKey) { if (k === "m" && ed.tool === "shape") { const ks = Object.keys(SH); ed.opt.shape = ks[(ks.indexOf(ed.opt.shape) + 1) % ks.length]; buildToolbar(); } setTool(KEYS[k]); }
});
document.addEventListener("keyup", (e) => { if (e.key === " ") { space = false; if (ed.active) setTool(ed.tool); } });
window.addEventListener("beforeunload", (e) => { if (ed.dirty) { e.preventDefault(); e.returnValue = ""; } });

// ======================================================================
// ABAS, MENU, INÍCIO
// ======================================================================
function init() {
  if (ed.ready) return;
  P.setup($("cv"));
  P.settings.insertItems = false;
  P.settings.hitTolerance = 0;
  bgL = P.project.activeLayer; bgL.name = "__prancheta";
  uiL = new P.Layer(); if (!P.project.layers.includes(uiL)) P.project.addLayer(uiL); uiL.name = "__ui";
  ed.ready = true;
  let restored = false;
  try { const s = localStorage.getItem("vetor-doc"); if (s) { loadState(s); restored = true; } } catch (e) { console.warn(e); }
  if (!restored) { newLayer("Camada 1"); drawArtboard(); }
  resetHistory(); ed.dirty = false;
  buildToolbar(); buildOrganize(); bindCanvas(); syncStylePanel(); ctxBar(); setTool("select");
  const ro = new ResizeObserver(() => { const r = $("cvw").getBoundingClientRect(); if (r.width && r.height) { P.view.viewSize = new P.Size(r.width, r.height); afterView(); } });
  ro.observe($("cvw"));
  const r = $("cvw").getBoundingClientRect(); P.view.viewSize = new P.Size(r.width, r.height);
  fitArtboard(); renderLayers(); panels();
  if (restored) toast("Último desenho recuperado.");
}
function showEditor() { setTab("ed"); }
function setTab(t) {
  ed.active = t === "ed";
  $("vVet").hidden = ed.active; $("vEd").hidden = !ed.active; $("hVet").hidden = ed.active; $("hEd").hidden = !ed.active;
  $("tabVet").classList.toggle("on", !ed.active); $("tabEd").classList.toggle("on", ed.active);
  if (ed.active) { init(); const r = $("cvw").getBoundingClientRect(); if (r.width) { P.view.viewSize = new P.Size(r.width, r.height); afterView(); } }
  docTitle();
}
$("tabVet").onclick = () => setTab("vet");
$("tabEd").onclick = () => setTab("ed");
$("bUndo").onclick = undo; $("bRedo").onclick = redo; $("bSaveEd").onclick = () => save(false);
$("zIn").onclick = () => zoomBy(1.25); $("zOut").onclick = () => zoomBy(0.8); $("zFit").onclick = fitArtboard; $("z100").onclick = () => zoomTo(1);
$("mFile").onclick = (e) => { e.stopPropagation(); $("ddFile").hidden = !$("ddFile").hidden; };
document.addEventListener("click", (e) => { if (!e.target.closest(".menu")) $("ddFile").hidden = true; });
$("ddFile").onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return; $("ddFile").hidden = true;
  const a = b.dataset.a;
  if (a === "novo") newDocDialog();
  if (a === "abrir") openDialog();
  if (a === "salvar") { showEditor(); save(false); }
  if (a === "salvarComo") { showEditor(); save(true); }
  if (a === "refImg") { showEditor(); const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.onchange = () => inp.files[0] && placeRef(inp.files[0]); inp.click(); }
  if (a === "expSvg") { showEditor(); saveBlob(new Blob([exportSVG(false)], { type: "image/svg+xml" }), fileName() + ".svg"); }
  if (a === "expPng") { showEditor(); exportPNG(); }
};
document.addEventListener("keydown", (e) => { if (ed.active) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o" && !typing(e)) { e.preventDefault(); openDialog(); } });

window.VE = { saveBlob, importTraced, wants, openAny, active: () => ed.active, ed, T, P, setTool, commit, undo, redo, exportSVG, docState, loadState, openSVGText, boolOp, align, setTab, node, pen };
}
</script>
