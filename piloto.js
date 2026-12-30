// Zona piloto con detalle de calle: Malecón, Hospital Martín Icaza y Av. 5 de Junio.
// Se carga solo al acercarse (zoom >= 15,3 sobre la zona). Fachadas, personas, vehículos, árboles y postes
// son representación ilustrativa generada por reglas (guía de estilo de Astra); la forma y altura de los
// edificios y el nivel de agua vienen de los datos de la app.
(() => {
"use strict";
const B = () => window.BBH || {};
const THREE_URL = "vendor/three.min.js";
const ZMIN = 15.3;
const RECS = [], MESH = {};
let lastL = null, T, D, map, layer = null, state = "idle", visible = false, water = null, ks = null, badge = null;

// ---------- Guía de estilo (Astra) ----------
const TYP = {
  1: { wall: "#D8D0BE", alt: "#78978D", door: "#6B5142", reja: "#343D3D", zoc: "#746A5C" },
  2: { wall: "#C9B28D", alt: "#B8B6A8", door: "#5D5045", reja: "#4B514D", zoc: "#665B4D" },
  3: { wall: "#D8D0BE", alt: "#657E87", door: "#6A4638", reja: "#283738", zoc: "#746A5C" },
  4: { wall: "#C7C1B2", alt: "#78978D", door: "#4D5960", reja: "#34383A", zoc: "#6E675B" },
  5: { wall: "#C9B28D", alt: "#D8D0BE", door: "#5A6262", reja: "#303638", zoc: "#665B4D" },
  6: { wall: "#B8B6A8", alt: "#A77C5C", door: "#6B5142", reja: "#4C5550", zoc: "#5E564A" },
};
const ROOF = ["#8F978F", "#B8B6A8", "#A39E92", "#8A5540", "#496E73", "#9C5545"];
const TOLDO = ["#5F8B78", "#547D91", "#C9A64B", "#A95B4D", "#D8C59E", "#5E9B9A"];
const ENROLL = ["#7D8581", "#415D68", "#466A5A", "#815A48"];
const LETRERO = [["#F2E8D2", "#26383B"], ["#315D70", "#F7F4E9"], ["#4F755F", "#F7F4E9"]];
const NOMBRES = ["Tienda El Malecón", "Despensa San Pablo", "Puesto La Ribera", "Bazar Los Ríos", "Comedor La Esquina",
  "Frutas La Cosecha", "Pan Caliente", "Farmacia del Barrio", "Abarrotes La Unión", "Repuestos Babahoyo"];
const ROPA = ["#2F4F6F", "#B24A3C", "#E3D9C6", "#3E6B48", "#D9A441", "#6D4C7D", "#1F2A33", "#C8C8C8", "#7A8F9E", "#A0522D"];
const PIEL = ["#8D5B3E", "#A86E4B", "#6E452E", "#C08A63"];

// Números pseudoaleatorios con semilla fija (misma ciudad en cada visita)
let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const shade = (hex, f) => { const c = new T.Color(hex); c.offsetHSL(0, 0, f); return c; };

// ---------- Texturas de fachada dibujadas por código ----------
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function stains(x, w, h, n, base) {
  for (let i = 0; i < n; i++) {
    const cx = rnd() * w, cy = base ? h - rnd() * h * 0.35 : rnd() * h, r = 8 + rnd() * 40;
    const g = x.createRadialGradient(cx, cy, 1, cx, cy, r); g.addColorStop(0, `rgba(40,35,25,${0.05 + rnd() * 0.09})`); g.addColorStop(1, "rgba(40,35,25,0)");
    x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
}
function reja(x, X, Y, W, H, col) { x.strokeStyle = col; x.lineWidth = 2.2; x.strokeRect(X, Y, W, H); x.lineWidth = 1.6; for (let k = X + 7; k < X + W; k += 9) { x.beginPath(); x.moveTo(k, Y); x.lineTo(k, Y + H); x.stroke(); } x.beginPath(); x.moveTo(X, Y + H / 2); x.lineTo(X + W, Y + H / 2); x.stroke(); }
function ventana(x, X, Y, W, H, P) {
  x.fillStyle = "#2B3437"; x.fillRect(X, Y, W, H);
  const g = x.createLinearGradient(X, Y, X + W, Y + H); g.addColorStop(0, "rgba(160,190,200,0.35)"); g.addColorStop(0.5, "rgba(80,100,110,0.05)"); g.addColorStop(1, "rgba(160,190,200,0.2)");
  x.fillStyle = g; x.fillRect(X, Y, W, H); reja(x, X, Y, W, H, P.reja);
  x.fillStyle = "rgba(0,0,0,0.18)"; x.fillRect(X - 3, Y + H, W + 6, 4);
  const s = x.createLinearGradient(0, Y + H, 0, Y + H + 40); s.addColorStop(0, "rgba(50,45,35,0.18)"); s.addColorStop(1, "rgba(50,45,35,0)"); x.fillStyle = s; x.fillRect(X + 4, Y + H + 4, W - 8, 40);
}
// Planta baja residencial: 7,2 m de ancho x 3,2 m de alto (512 x 228 px, 71 px por metro)
const VAR = t => t % 10 > 0 ? Object.assign({}, TYP[t % 10], { wall: TYP[t % 10].alt, alt: TYP[t % 10].wall }) : TYP[t];
function texBaja(t) {
  const P = t > 10 ? VAR(t) : TYP[t], [c, x] = canvas(512, 228), M = 71;
  x.fillStyle = P.wall; x.fillRect(0, 0, 512, 228);
  x.fillStyle = P.alt; x.fillRect(0, 0, 512, 10);
  x.fillStyle = P.zoc; x.fillRect(0, 228 - 0.55 * M, 512, 0.55 * M);
  stains(x, 512, 228, 14, true);
  const hum = x.createLinearGradient(0, 228, 0, 120); hum.addColorStop(0, "rgba(60,55,40,0.28)"); hum.addColorStop(1, "rgba(60,55,40,0)"); x.fillStyle = hum; x.fillRect(0, 120, 512, 108);
  // puerta con reja
  const dx = 0.9 * M, dw = 1.0 * M, dh = 2.15 * M; x.fillStyle = P.door; x.fillRect(dx, 228 - dh, dw, dh); reja(x, dx + 4, 228 - dh + 6, dw - 8, dh - 12, P.reja);
  // dos ventanas
  ventana(x, 3.0 * M, 228 - 2.35 * M, 1.2 * M, 1.15 * M, P); ventana(x, 5.4 * M, 228 - 2.35 * M, 1.2 * M, 1.15 * M, P);
  return c;
}
// Planta baja comercial: 8 m de ancho (dos locales de 4 m)
function texComercio(t, k) {
  const P = TYP[t], [c, x] = canvas(512, 205), M = 64;
  x.fillStyle = P.wall; x.fillRect(0, 0, 512, 205); stains(x, 512, 205, 10, true);
  for (let i = 0; i < 2; i++) {
    const X = i * 4 * M + 0.35 * M, W = 3.3 * M, H = 2.55 * M, Y = 205 - H, abierto = (k + i) % 3 !== 0;
    // letrero
    const [bg, fg] = LETRERO[(k + i) % 3]; x.fillStyle = bg; x.fillRect(X, 6, W, 0.48 * M); x.strokeStyle = "#6E6256"; x.lineWidth = 2; x.strokeRect(X, 6, W, 0.48 * M);
    x.fillStyle = fg; x.font = "bold 15px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(NOMBRES[(k * 2 + i) % NOMBRES.length], X + W / 2, 6 + 0.24 * M);
    if (abierto) {
      x.fillStyle = "#2A2622"; x.fillRect(X, Y, W, H);
      for (let s = 0; s < 3; s++) { x.fillStyle = "#4A4038"; x.fillRect(X + 6, Y + 22 + s * 38, W - 12, 5); for (let p = 0; p < 9; p++) { x.fillStyle = ROPA[(p * 3 + s + k) % ROPA.length]; x.fillRect(X + 10 + p * (W - 20) / 9, Y + 6 + s * 38, (W - 30) / 9, 15); } }
      x.fillStyle = ENROLL[(k + i) % 4]; x.fillRect(X, Y, W, 18); for (let y = Y; y < Y + 18; y += 4) { x.fillStyle = "rgba(0,0,0,0.18)"; x.fillRect(X, y, W, 1); }
    } else {
      x.fillStyle = ENROLL[(k + i) % 4]; x.fillRect(X, Y, W, H); for (let y = Y; y < Y + H; y += 5) { x.fillStyle = "rgba(0,0,0,0.16)"; x.fillRect(X, y, W, 1.4); x.fillStyle = "rgba(255,255,255,0.08)"; x.fillRect(X, y + 2, W, 1); }
      x.fillStyle = "rgba(60,50,40,0.25)"; x.fillRect(X, 205 - 12, W, 12);
    }
  }
  return c;
}
// Piso alto: 3,2 m de ancho x 3,0 m de alto
function texAlta(t, balcon) {
  const P = t > 10 ? VAR(t) : TYP[t], [c, x] = canvas(256, 240), M = 80;
  x.fillStyle = P.wall; x.fillRect(0, 0, 256, 240);
  x.fillStyle = shade(P.wall, -0.06).getStyle(); x.fillRect(0, 0, 256, 9);
  stains(x, 256, 240, 6, false);
  if (balcon) { const W = 0.95 * M, H = 2.1 * M; x.fillStyle = P.door; x.fillRect(128 - W / 2, 240 - H, W, H); x.fillStyle = "rgba(180,200,205,0.25)"; x.fillRect(128 - W / 2 + 8, 240 - H + 10, W - 16, H * 0.45); }
  else ventana(x, 128 - 0.6 * M, 240 - 2.2 * M, 1.2 * M, 1.2 * M, P);
  return c;
}
function texZinc() {
  const [c, x] = canvas(128, 128); x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 8) { const g = x.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, "#D9D9D9"); g.addColorStop(0.5, "#FFFFFF"); g.addColorStop(1, "#C4C4C4"); x.fillStyle = g; x.fillRect(i, 0, 8, 128); }
  for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(120,70,40,${0.05 + rnd() * 0.12})`; x.beginPath(); x.ellipse(rnd() * 128, rnd() * 128, 10 + rnd() * 25, 6 + rnd() * 15, 0, 0, 7); x.fill(); }
  return c;
}
function mkTex(cv, aniso) { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; t.encoding = T.sRGBEncoding; return t; }

// ---------- Geometría ----------
class Acc { constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; }
  tri(a, b, c, n, ua, ub, uc, col) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.n.push(...n); this.uv.push(...ua, ...ub, ...uc); for (let i = 0; i < 3; i++) this.c.push(col.r, col.g, col.b); }
  quad(a, b, c, d, n, u0, u1, v0, v1, col) { this.tri(a, b, c, n, [u0, v0], [u1, v0], [u1, v1], col); this.tri(a, c, d, n, [u0, v0], [u1, v1], [u0, v1], col); }
  box(cx, cy, z0, sx, sy, sz, ang, col) { // caja orientada
    const ca = Math.cos(ang), sa = Math.sin(ang), P = (x, y, z) => [cx + x * ca - y * sa, cy + x * sa + y * ca, z];
    const hx = sx / 2, hy = sy / 2, z1 = z0 + sz;
    const v = [P(-hx, -hy, z0), P(hx, -hy, z0), P(hx, hy, z0), P(-hx, hy, z0), P(-hx, -hy, z1), P(hx, -hy, z1), P(hx, hy, z1), P(-hx, hy, z1)];
    const R = (x, y) => [x * ca - y * sa, x * sa + y * ca, 0];
    this.quad(v[0], v[1], v[5], v[4], R(0, -1), 0, 1, 0, 1, col); this.quad(v[1], v[2], v[6], v[5], R(1, 0), 0, 1, 0, 1, col);
    this.quad(v[2], v[3], v[7], v[6], R(0, 1), 0, 1, 0, 1, col); this.quad(v[3], v[0], v[4], v[7], R(-1, 0), 0, 1, 0, 1, col);
    this.quad(v[4], v[5], v[6], v[7], [0, 0, 1], 0, 1, 0, 1, col);
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); return g; }
}

function decodeB(a) { let x = 0, y = 0; const pts = []; for (let i = 5; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; pts.push([x / 10, y / 10]); } return pts; }

function build() {
  const aniso = 4, scene = new T.Scene();
  const mats = {}, acc = {};
  const get = (key, mk) => (acc[key] ||= (mats[key] = mk(), new Acc()));
  const wallMat = cv => new T.MeshLambertMaterial({ map: mkTex(cv, aniso), vertexColors: true, side: T.DoubleSide });
  const solid = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const zinc = mkTex(texZinc(), aniso);
  ks = [];
  for (const a of D.b) {
    const [k, h10, u100, r, t] = a, h = Math.max(2.6, h10 / 10), pts = decodeB(a); ks.push(k);
    const P = TYP[t], tint = new T.Color(1, 1, 1).offsetHSL(0, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.08);
    const com = t === 5, GH = Math.min(h, com ? 3.6 : 3.2), TW = com ? 8 : 7.2, k3 = k % 3;
    const tv = !com && t !== 4 && (k % 7) < 3 ? t + 10 : t; // ~40 % de casas con el color de acento como pared
    const gKey = com ? "c" + t + "_" + k3 : "g" + tv, uKey = "u" + tv + (t === 3 || t === 5 ? "b" : "");
    const G = get(gKey, () => wallMat(com ? texComercio(t, k3 * 3 + 1) : texBaja(tv)));
    const U = h > GH + 0.5 ? get(uKey, () => wallMat(texAlta(tv, uKey.endsWith("b")))) : null;
    const rec = { u: u100 / 100, parts: [] }; RECS.push(rec);
    const g0 = G.p.length / 3, u0 = U ? U.p.length / 3 : 0;
    let along = rnd() * TW, longest = -1, li = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
      if (L < 0.3) continue; if (L > longest) { longest = L; li = i; }
      const n = [dy / L, -dx / L, 0];
      G.quad([x0, y0, 0], [x1, y1, 0], [x1, y1, GH], [x0, y0, GH], n, along / TW, (along + L) / TW, 0, 1, tint);
      if (U) U.quad([x0, y0, GH], [x1, y1, GH], [x1, y1, h], [x0, y0, h], n, along / 3.2, (along + L) / 3.2, 0, (h - GH) / 3.0, tint);
      along += L;
    }
    rec.parts.push([gKey, g0, G.p.length / 3 - g0, tint.clone(), 0.4]); if (U) rec.parts.push([uKey, u0, U.p.length / 3 - u0, tint.clone(), 0.4]);
    // techo
    const losa = t === 4 || r === 2, R = get(losa ? "losa" : "zinc", () => losa ? solid : new T.MeshLambertMaterial({ map: zinc, vertexColors: true, side: T.DoubleSide }));
    const roofCol = shade(ROOF[r] || "#A39E92", (rnd() - 0.5) * 0.08), contour = pts.map(p => new T.Vector2(p[0], p[1]));
    let tris = []; try { tris = T.ShapeUtils.triangulateShape(contour, []); } catch (e) {}
    const rz = h + (losa ? 0 : 0.05), ca = Math.cos(k), sa = Math.sin(k);
    const r0 = R.p.length / 3, rKey = losa ? "losa" : "zinc";
    if (u100 < 600) roofCol.set("#6E8796"); // zona baja de dato incierto (mismo gris azulado que el mapa)
    for (const [i0, i1, i2] of tris) { const q = [pts[i0], pts[i1], pts[i2]];
      R.tri([q[0][0], q[0][1], rz], [q[1][0], q[1][1], rz], [q[2][0], q[2][1], rz], [0, 0, 1], ...q.map(p => [(p[0] * ca - p[1] * sa) / 3, (p[0] * sa + p[1] * ca) / 3]), roofCol); }
    rec.parts.push([rKey, r0, R.p.length / 3 - r0, roofCol.clone(), 1]); if (u100 < 600) rec.u = 99;
    // detalles sobre la fachada más larga (se asume la del frente)
    const [x0, y0] = pts[li], [x1, y1] = pts[(li + 1) % pts.length], L = longest, ex = (x1 - x0) / L, ey = (y1 - y0) / L, nx = ey, ny = -ex, ang = Math.atan2(ey, ex);
    const S = get("solid", () => solid), rej = new T.Color(P.reja), loza = new T.Color("#B9B3A6");
    if ((t === 3 || t === 5 || t === 6) && h > GH + 2 && L > 4) { // balcón con baranda
      const bw = Math.min(L * 0.6, 6), d = t === 6 ? 1.2 : 1.1, mx = (x0 + x1) / 2 + nx * d / 2, my = (y0 + y1) / 2 + ny * d / 2;
      S.box(mx, my, GH, bw, d, 0.15, ang, loza);
      S.box(mx + nx * d / 2, my + ny * d / 2, GH + 0.95, bw, 0.06, 0.06, ang, rej);
      for (let s = -bw / 2; s <= bw / 2 + 0.01; s += 0.35) S.box(mx + nx * d / 2 + ex * s, my + ny * d / 2 + ey * s, GH + 0.15, 0.04, 0.04, 0.8, ang, rej);
    }
    if ((com || t === 6 || (t === 1 && rnd() < 0.4)) && L > 3) { // soportal: columnas y cubierta
      const d = com ? 2.0 : 1.5, sh = com ? GH : Math.min(GH, 2.7);
      for (let s = 0.4; s < L - 0.2; s += com ? 3.2 : 2.6) S.box(x0 + ex * s + nx * (d - 0.15), y0 + ey * s + ny * (d - 0.15), 0, 0.25, 0.25, sh, ang, new T.Color(com ? P.alt : P.wall).multiply(tint));
      S.box((x0 + x1) / 2 + nx * d / 2, (y0 + y1) / 2 + ny * d / 2, sh, L, d, 0.18, ang, com ? loza : roofCol);
      S.box((x0 + x1) / 2 + nx * d / 2, (y0 + y1) / 2 + ny * d / 2, 0, L, d, 0.12, ang, new T.Color("#A8A29A"));
    }
    if (com && L > 4) { // toldos en el otro lado de los locales
      const j = (li + 2) % pts.length, [a0, b0] = pts[j], [a1, b1] = pts[(j + 1) % pts.length], L2 = Math.hypot(a1 - a0, b1 - b0);
      if (L2 > 3) { const fx = (a1 - a0) / L2, fy = (b1 - b0) / L2, gx = fy, gy = -fx, A = get("toldo", () => solid), col = new T.Color(TOLDO[k % TOLDO.length]);
        for (let s = 0.4; s + 3 < L2; s += 4) A.quad([a0 + fx * s, b0 + fy * s, 2.9], [a0 + fx * (s + 3.2), b0 + fy * (s + 3.2), 2.9], [a0 + fx * (s + 3.2) + gx * 1.4, b0 + fy * (s + 3.2) + gy * 1.4, 2.35], [a0 + fx * s + gx * 1.4, b0 + fy * s + gy * 1.4, 2.35], [gx * 0.4, gy * 0.4, 0.9], 0, 1, 0, 1, col); }
    }
    if (!losa ? rnd() < 0.28 : rnd() < 0.5) { // tanque de agua en el techo
      const cxr = pts.reduce((s, p) => s + p[0], 0) / pts.length, cyr = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      S.box(cxr, cyr, rz, 1.0, 1.0, 1.05, k, new T.Color(rnd() < 0.7 ? "#1F3550" : "#3A3D3E"));
    }
  }
  for (const key in acc) { const m = new T.Mesh(acc[key].geo(), mats[key]); m.frustumCulled = false; scene.add(m); MESH[key] = m; }

  // Árboles (tronco + copa), postes con cables, personas sin rostro y vehículos: instancias
  const it = D.it, dummy = new T.Object3D();
  const inst = (geo, mat, list, fn) => { const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((e, i) => { const col = fn(e, dummy); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (col) m.setColorAt(i, col); }); m.frustumCulled = false; scene.add(m); return m; };
  const trunk = new T.CylinderGeometry(0.12, 0.18, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const crown = new T.IcosahedronGeometry(1, 1);
  const lam = c => new T.MeshLambertMaterial({ color: c });
  inst(trunk, lam("#6B5640"), it.arb, (e, o) => { const s = 2.2 + (e[2] % 10) / 5; o.position.set(e[0] / 10, e[1] / 10, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, s); });
  inst(crown, lam("#FFFFFF"), it.arb, (e, o) => { const s = 1.6 + (e[2] % 13) / 8; o.position.set(e[0] / 10, e[1] / 10, 2 + (e[2] % 10) / 5 + s * 0.6); o.rotation.set(e[2], e[2] * 2, 0); o.scale.set(s, s, s * 0.85); return new T.Color(["#4F7A43", "#5E8B4B", "#3F6B3A", "#6E9455"][e[2] % 4]); });
  const pole = new T.CylinderGeometry(0.1, 0.13, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  inst(pole, lam("#8E8B83"), it.pos, (e, o) => { o.position.set(e[0] / 10, e[1] / 10, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 8.5); });
  inst(new T.BoxGeometry(1.6, 0.1, 0.1), lam("#6F6C66"), it.pos, (e, o) => { o.position.set(e[0] / 10, e[1] / 10, 8); o.rotation.set(0, 0, e[2] / 100 + Math.PI / 2); o.scale.set(1, 1, 1); });
  const cab = [];
  for (let i = 1; i < it.pos.length; i++) { const a = it.pos[i - 1], b = it.pos[i]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]) / 10; if (d > 8 && d < 45)
    for (const z of [7.6, 8.0]) { const mx = (a[0] + b[0]) / 20, my = (a[1] + b[1]) / 20; cab.push(a[0] / 10, a[1] / 10, z, mx, my, z - 0.5, mx, my, z - 0.5, b[0] / 10, b[1] / 10, z); } }
  const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.Float32BufferAttribute(cab, 3));
  const cl = new T.LineSegments(cg, new T.LineBasicMaterial({ color: "#2B2B2B", transparent: true, opacity: 0.7 })); cl.frustumCulled = false; scene.add(cl);
  const body = new T.CapsuleGeometry(0.2, 0.85, 3, 8).rotateX(Math.PI / 2).translate(0, 0, 0.62);
  inst(body, lam("#FFFFFF"), it.per, (e, o) => { const s = 0.9 + (e[3] % 20) / 100; o.position.set(e[0] / 10, e[1] / 10, 0); o.rotation.set(0, 0, e[2] / 100); o.scale.set(s, s * 0.8, s); return new T.Color(ROPA[e[3] % ROPA.length]); });
  inst(new T.SphereGeometry(0.12, 10, 8), lam("#FFFFFF"), it.per, (e, o) => { const s = 0.9 + (e[3] % 20) / 100; o.position.set(e[0] / 10, e[1] / 10, 1.47 * s); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1.1); return new T.Color(PIEL[e[3] % PIEL.length]); });
  // vehículos: motos, mototaxis (con techo de lona) y autos pequeños
  const V = new Acc();
  for (const e of it.mot) { const x = e[0] / 10, y = e[1] / 10, a = e[2] / 100, kind = e[3] % 10;
    if (kind < 5) { V.box(x, y, 0.3, 1.8, 0.32, 0.5, a, new T.Color(["#B3261E", "#1F2A33", "#2D5DA1", "#C9C9C9", "#2E7D32"][e[3] % 5])); V.box(x - Math.cos(a) * 0.2, y - Math.sin(a) * 0.2, 0.8, 0.7, 0.28, 0.12, a, new T.Color("#1C1C1C")); V.box(x, y, 0, 0.6, 0.12, 0.3, a, new T.Color("#222")); }
    else if (kind < 8) { const c = new T.Color(["#C62828", "#1565C0", "#F9A825"][e[3] % 3]); V.box(x, y, 0.25, 2.5, 1.2, 0.9, a, c); V.box(x, y, 1.15, 2.4, 1.25, 0.08, a, new T.Color("#2E3B44")); for (const s of [-1.1, 1.1]) V.box(x + Math.cos(a) * s, y + Math.sin(a) * s, 0.25, 0.08, 1.1, 0.9, a, new T.Color("#3A3A3A")); }
    else { const c = new T.Color(["#E0E0E0", "#9E9E9E", "#B71C1C", "#283593"][e[3] % 4]); V.box(x, y, 0.2, 4.0, 1.7, 0.75, a, c); V.box(x - Math.cos(a) * 0.3, y - Math.sin(a) * 0.3, 0.95, 2.1, 1.55, 0.55, a, new T.Color("#33414A")); } }
  const vm = new T.Mesh(V.geo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); vm.frustumCulled = false; scene.add(vm);

  // Agua: superficie a la altura de la profundidad estimada (nivel del río menos cota de mojado)
  const g = D.g, NX = g.nx, NY = g.ny, wp = new Float32Array(NX * NY * 3), wc = new Float32Array(NX * NY * 4), idx = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const v = j * NX + i; wp[v * 3] = g.x0 + (i + 0.5) * g.cell; wp[v * 3 + 1] = g.y0 + (j + 0.5) * g.cell; }
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1; if (g.u[a] < 0 && g.u[b] < 0 && g.u[c] < 0 && g.u[d] < 0) continue; idx.push(a, b, d, a, d, c); }
  const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.BufferAttribute(wp, 3)); wg.setAttribute("color", new T.BufferAttribute(wc, 4)); wg.setIndex(idx); wg.computeVertexNormals();
  const wm = new T.Mesh(wg, new T.MeshPhongMaterial({ vertexColors: true, transparent: true, shininess: 60, specular: new T.Color("#9FB3AE"), depthWrite: false, side: T.DoubleSide }));
  wm.frustumCulled = false; wm.renderOrder = 10; scene.add(wm); water = wg;

  scene.add(new T.HemisphereLight("#E3ECF2", "#6F6552", 0.62));
  const sun = new T.DirectionalLight("#FFE1BC", 0.95); sun.position.set(-0.9, -0.5, 0.9); scene.add(sun);
  return scene;
}

const DC = [[0, "#DDB352"], [0.3, "#D8743A"], [0.8, "#C44A5C"]];
function depthColor(d) { if (d >= 0.8) return new T.Color(DC[2][1]); const i = d < 0.3 ? 0 : 1, a = DC[i], b = DC[i + 1]; return new T.Color(a[1]).lerp(new T.Color(b[1]), (d - a[0]) / (b[0] - a[0])); }
function recolor(L) {
  const touched = new Set();
  for (const r of RECS) { const d = L - r.u, wet = d > 0 && r.u < 90, dc = wet ? depthColor(d) : null;
    for (const [key, st, n, base, f] of r.parts) { const ca = MESH[key].geometry.attributes.color, c = wet ? base.clone().lerp(dc, f) : base;
      for (let v = st; v < st + n; v++) ca.setXYZ(v, c.r, c.g, c.b); touched.add(ca); } }
  touched.forEach(a => a.needsUpdate = true);
}
function setWater(L) {
  if (!water) return; recolor(L); const g = D.g, p = water.attributes.position.array, c = water.attributes.color.array, col = new T.Color("#5F7D6B"), deep = new T.Color("#4A6152");
  for (let v = 0; v < g.u.length; v++) { const u = g.u[v] / 100, d = u > 0 ? L - u : -1;
    const z = d > 0 ? Math.min(d, 4) + 0.03 : 0.0, a = d > 0.02 ? Math.min(0.82, 0.45 + d * 0.4) : 0; const cc = d > 0.8 ? deep : col;
    p[v * 3 + 2] = z; c[v * 4] = cc.r; c[v * 4 + 1] = cc.g; c[v * 4 + 2] = cc.b; c[v * 4 + 3] = a; }
  water.attributes.position.needsUpdate = true; water.attributes.color.needsUpdate = true; water.computeVertexNormals();
  map?.triggerRepaint();
}

function makeLayer(scene) {
  const o = maplibregl.MercatorCoordinate.fromLngLat(D.c, 0), s = o.meterInMercatorCoordinateUnits();
  const Lm = new T.Matrix4().makeTranslation(o.x, o.y, o.z).scale(new T.Vector3(s, -s, s));
  return { id: "piloto3d", type: "custom", renderingMode: "3d",
    onAdd(m, gl) { this.cam = new T.Camera(); this.r = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); this.r.autoClear = false; this.r.outputEncoding = T.sRGBEncoding; },
    render(gl, matrix) { const L = B().level; if (L !== lastL) { lastL = L; setWater(L); } this.cam.projectionMatrix = new T.Matrix4().fromArray(matrix).multiply(Lm); this.r.resetState(); this.r.render(scene, this.cam); } };
}

function inZone() { const z = map.getZoom(), c = map.getCenter(), bb = D ? D.bb : [-79.5415, -1.8035, -79.528, -1.7925];
  return z >= ZMIN && c.lng > bb[0] - 0.004 && c.lng < bb[2] + 0.004 && c.lat > bb[1] - 0.004 && c.lat < bb[3] + 0.004; }

function show(on) {
  if (on === visible || !layer) return; visible = on;
  map.setLayoutProperty("piloto3d", "visibility", on ? "visible" : "none");
  if (map.getLayer("bld")) map.setFilter("bld", on ? ["!", ["in", ["get", "k"], ["literal", ks]]] : null);
  badge.style.display = on ? "" : "none";
}

async function ensure() {
  if (state === "loading") return;
  if (state === "ready") { show(inZone()); return; }
  if (!inZone()) return;
  state = "loading"; badge.textContent = "Cargando detalle de calle…"; badge.style.display = "";
  try {
    const [, d] = await Promise.all([new Promise((res, rej) => { if (window.THREE) return res(); const s = document.createElement("script"); s.src = THREE_URL; s.onload = res; s.onerror = rej; document.head.appendChild(s); }),
      fetch("data/piloto.json").then(r => r.json())]);
    T = window.THREE; D = d;
    const scene = build(); layer = makeLayer(scene);
    const before = ["mc-agua-txt", "mc-nombres", "mc-poi"].find(id => map.getLayer(id));
    map.addLayer(layer, before); setWater(B().level ?? 6.4);
    badge.innerHTML = "<b>Zona piloto con detalle de calle.</b> Forma, altura y agua vienen de los datos; fachadas, personas y vehículos son representación ilustrativa.";
    state = "ready"; visible = true; show(false); show(inZone());
    setTimeout(() => { badge.innerHTML = "Zona piloto · fachadas y personas: representación ilustrativa · "; badge.style.fontSize = "12px"; badge.appendChild(refBtn()); }, 7000);
  } catch (e) { console.error("piloto", e); state = "error"; badge.textContent = "No se pudo cargar el detalle de calle."; setTimeout(() => badge.style.display = "none", 4000); }
}

// Imagen de referencia de Astra: cómo se vería una calle de la Costa con agua (ilustración IA, no foto real)
function refBtn() {
  const b = document.createElement("button"); b.textContent = "Ver calle realista (IA)";
  b.style.cssText = "margin-left:4px;background:#F2C14E;color:#123B53;border:0;border-radius:7px;padding:3px 8px;font:600 12px system-ui,sans-serif;cursor:pointer";
  b.addEventListener("click", showRef); return b;
}
function showRef() {
  const o = document.createElement("div");
  o.style.cssText = "position:fixed;inset:0;background:rgba(8,20,30,.88);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:10px";
  const img = document.createElement("img"); img.src = "data/calle_ref_astra.jpg"; img.alt = "Ilustración de una calle costeña con agua a la altura de las veredas";
  img.style.cssText = "max-width:min(1100px,96vw);max-height:76vh;border-radius:12px;box-shadow:0 6px 30px rgba(0,0,0,.5)";
  const cap = document.createElement("div"); cap.style.cssText = "color:#fff;font:14px/1.45 system-ui,sans-serif;max-width:900px;text-align:center";
  cap.textContent = "Ilustración generada con IA por Astra (Nano Banana 2) para mostrar cómo se ve el agua contra veredas, puertas y vehículos en una calle típica de la Costa. No es una foto real de Babahoyo ni de una calle específica.";
  const x = document.createElement("button"); x.textContent = "Cerrar"; x.style.cssText = "background:#E85D91;color:#fff;border:0;border-radius:9px;padding:8px 18px;font:600 15px system-ui,sans-serif;cursor:pointer";
  const close = () => o.remove(); x.addEventListener("click", close); o.addEventListener("click", e => { if (e.target === o) close(); });
  o.append(img, cap, x); document.body.appendChild(o);
}

function init() {
  map = B().map;
  try { map.setMaxPitch(80); } catch (e) {}
  badge = document.createElement("div"); badge.id = "pilotbadge";
  badge.style.cssText = "position:absolute;left:50%;top:12px;transform:translateX(-50%);max-width:min(560px,80%);background:rgba(18,59,83,.92);color:#fff;font:12.5px/1.35 system-ui,sans-serif;padding:6px 11px;border-radius:10px;z-index:5;display:none;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.25)";
  map.getContainer().appendChild(badge);
  map.on("moveend", ensure); map.on("zoomend", ensure);
  window.BBH.piloto = { ensure, get state() { return state; }, goto: () => map.flyTo({ center: [-79.5362, -1.7945], zoom: 18.6, pitch: 74, bearing: 20, duration: 2500 }) };
  ensure();
}
function wait() { const m = B().map; if (m && m.getLayer && m.getLayer("bld")) init(); else setTimeout(wait, 400); }
wait();
})();
