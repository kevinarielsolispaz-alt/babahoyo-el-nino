// Aspecto del mapa 3D: agua con ondas, techos con textura, paredes y sombra al pie de las casas.
// Todo se dibuja por código (sin imágenes que descargar). Los colores de riesgo son los mismos de la leyenda.
(() => {
"use strict";
const B = () => window.BBH || {};
const calmo = matchMedia("(prefers-reduced-motion:reduce)");
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
const datos = (x, w, h) => ({ width: w, height: h, data: new Uint8Array(x.getImageData(0, 0, w, h).data.buffer) });
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// ---------- Agua: suma de ondas periódicas, así el mosaico no muestra uniones ----------
const N = 128, F = 16;
const ONDAS = [[1, 2, 1, 0, 1], [3, -1, 1, 2.1, .8], [-2, 3, -1, 4, .7], [4, 3, 2, 1.3, .45], [-5, 2, 1, 5.2, .4], [2, -6, -2, .6, .35], [7, 5, 1, 3.3, .18], [-6, 8, -1, 2.7, .16]];
function cuadros(base, luz, sombra, fuerza) {
  const b = hex(base), l = hex(luz), s = hex(sombra), T = 2 * Math.PI, out = [];
  for (let f = 0; f < F; f++) {
    const d = new Uint8Array(N * N * 4);
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) {
      let v = 0; for (const [a, c, t, p, w] of ONDAS) v += w * Math.sin(T * (a * x / N + c * y / N + t * f / F) + p);
      v /= 2.6; const br = Math.pow(Math.max(0, 1 - Math.abs(v) * 3.2), 3) * fuerza, so = Math.max(0, -v) * .35 * fuerza;
      for (let i = 0; i < 3; i++) d[k + i] = Math.max(0, Math.min(255, b[i] + (l[i] - b[i]) * br + (s[i] - b[i]) * so));
      d[k + 3] = 255;
    }
    out.push(d);
  }
  return out;
}
let activo = 0; // la animación corre solo unos segundos tras mover el mapa o el nivel: cuida la batería
function imagenAgua(map, fr) {
  let n = 0, t = 0;
  return { width: N, height: N, data: fr[0].slice(), render() {
    const now = performance.now(); if (now > activo || calmo.matches) return false;
    if (now - t < 110) { map.triggerRepaint(); return false; }
    t = now; n = (n + 1) % F; this.data.set(fr[n]); map.triggerRepaint(); return true; } };
}

// ---------- Techos ----------
let sem = 7; const rnd = () => ((sem = (sem * 16807) % 2147483647) - 1) / 2147483646;
function manchas(x, n, col) { for (let i = 0; i < n; i++) { const cx = rnd() * 64, cy = rnd() * 64, r = 4 + rnd() * 9;
  for (const ox of [-64, 0, 64]) for (const oy of [-64, 0, 64]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } } }
function techo(color, tipo) {
  const [, x] = cv(64, 64); x.fillStyle = color; x.fillRect(0, 0, 64, 64);
  if (tipo === "zinc") for (let i = 0; i < 64; i += 8) { x.fillStyle = "rgba(255,255,255,.30)"; x.fillRect(i, 0, 2.5, 64); x.fillStyle = "rgba(0,0,0,.20)"; x.fillRect(i + 5, 0, 2.5, 64); }
  if (tipo === "zinc") { x.fillStyle = "rgba(0,0,0,.16)"; x.fillRect(0, 31, 64, 1.5); }
  if (tipo === "teja") for (let y = 0; y < 64; y += 8) { x.fillStyle = "rgba(0,0,0,.22)"; x.fillRect(0, y + 6, 64, 2); for (let i = (y / 8 % 2) * 4; i < 64; i += 8) { x.fillStyle = "rgba(255,255,255,.16)"; x.fillRect(i, y, 3, 6); } }
  if (tipo === "losa") { x.strokeStyle = "rgba(0,0,0,.13)"; x.lineWidth = 1; x.strokeRect(.5, .5, 63, 63); }
  manchas(x, tipo === "losa" ? 9 : 5, tipo === "zinc" ? "rgba(112,62,32,.20)" : "rgba(40,34,26,.14)");
  return datos(x, 64, 64);
}
const TECHOS = { 0: ["#8F9892", "zinc"], 1: ["#C2C0B1", "zinc"], 2: ["#ABA699", "losa"], 3: ["#8F5842", "teja"], 4: ["#4C7277", "zinc"], 5: ["#A05747", "teja"] };
const RIESGO = { w1: "#E6B43C", w2: "#E9742F", w3: "#D0465A" }, BAJO = "#6E8796";
const u = ["get", "u"], bandas = (L, seco, bajo, a, b, c) => ["case", ["<", u, 6], bajo, [">=", u, L], seco, ["<", ["-", L, u], .3], a, ["<", ["-", L, u], .8], b, c];
const patron = L => bandas(L, ["match", ["get", "r"], 0, "rf-0", 1, "rf-1", 3, "rf-3", 4, "rf-4", 5, "rf-5", "rf-2"], "rf-b", "rf-w1", "rf-w2", "rf-w3");
const PARED = ["match", ["%", ["get", "k"], 9], 0, "#EADFC8", 1, "#DDE3DC", 2, "#E8D3B4", 3, "#CFDCDD", 4, "#EFE8D8", 5, "#E3C9B0", 6, "#D5DAC6", 7, "#E9E4DA", "#D9CDB8"];
// De lejos cada casa tiene un solo color (el del techo o el de riesgo); de cerca, la pared va aparte del techo.
const cerca = L => bandas(L, PARED, "#8FA3AE", "#F0CB70", "#F39A63", "#E27585");
const Z = 14.6;

let m = null, tP;
function nivel(L) {
  if (!m) return; activo = performance.now() + 7000; clearTimeout(tP);
  tP = setTimeout(() => { if (m.getLayer("bldt")) m.setPaintProperty("bldt", "fill-extrusion-pattern", patron(L)); }, 90);
}
function init(map) {
  m = map; const L = B().level;
  map.addImage("agua-rio", imagenAgua(map, cuadros("#4F9FB0", "#CFEAEC", "#256A7E", .42)), { pixelRatio: 2 });
  map.addImage("agua-alta", imagenAgua(map, cuadros("#3F7F86", "#B9D6D2", "#275B63", .34)), { pixelRatio: 2 });
  for (const [k, [c, t]] of Object.entries(TECHOS)) map.addImage("rf-" + k, techo(c, t), { pixelRatio: 2 });
  for (const [k, c] of Object.entries(RIESGO)) map.addImage("rf-" + k, techo(c, "zinc"), { pixelRatio: 2 });
  map.addImage("rf-b", techo(BAJO, "zinc"), { pixelRatio: 2 });
  if (map.getLayer("rios")) map.setPaintProperty("rios", "fill-pattern", "agua-rio");
  if (map.getLayer("mc-agua")) map.setPaintProperty("mc-agua", "fill-pattern", "agua-rio");
  map.setPaintProperty("flood", "fill-pattern", "agua-alta"); map.setPaintProperty("flood", "fill-opacity", .62);
  // Orilla: franja clara difusa donde termina el agua
  map.addLayer({ id: "orilla", type: "line", source: "rios", filter: ["==", ["geometry-type"], "Polygon"], minzoom: 13, paint: { "line-color": "#E9F3EF", "line-width": ["interpolate", ["linear"], ["zoom"], 13, 1, 17, 5], "line-blur": ["interpolate", ["linear"], ["zoom"], 13, 1, 17, 4], "line-opacity": .7 } }, "bld");
  // Sombra al pie de cada casa
  map.addLayer({ id: "sombra", type: "line", source: "bld", minzoom: 14.2, paint: { "line-color": "#17303A", "line-width": ["interpolate", ["exponential", 2], ["zoom"], 14.2, 1.5, 17, 7, 19, 20], "line-blur": ["interpolate", ["exponential", 2], ["zoom"], 14.2, 1.5, 17, 6, 19, 18], "line-opacity": ["interpolate", ["linear"], ["zoom"], 14.2, 0, 15, .38], "line-translate": [2, 3] } }, "bld");
  // Techo con textura, de cerca
  map.addLayer({ id: "bldt", type: "fill-extrusion", source: "bld", minzoom: Z, paint: { "fill-extrusion-pattern": patron(L), "fill-extrusion-base": ["get", "h"], "fill-extrusion-height": ["+", ["get", "h"], .35], "fill-extrusion-vertical-gradient": false } }, map.getLayer("piloto3d") ? "piloto3d" : undefined);
  const arriba = ["mc-agua-txt", "mc-nombres", "mc-poi", "mc-poi-txt", "barrios"]; for (const id of arriba) map.getLayer(id) && map.moveLayer(id);
  map.setPaintProperty("bld", "fill-extrusion-opacity", 1);
  try { map.setLight({ anchor: "map", position: [1.4, 235, 42], color: "#FFF0DC", intensity: .42 }); } catch (e) {}
  B().colorEdificios = (lejos, L) => ["step", ["zoom"], lejos, Z, cerca(L)];
  map.setFilter("bldt", map.getFilter("bld") || null);
  const sf = map.setFilter.bind(map); map.setFilter = (id, f, o) => { const r = sf(id, f, o); if (id === "bld") for (const q of ["bldt", "sombra"]) if (map.getLayer(q)) sf(q, f, o); return r; };
  map.on("movestart", () => activo = performance.now() + 7000);
  B().pintarEdificios?.(); nivel(L); map.triggerRepaint();
}
const esperar = () => { const x = B().map; if (x?.getLayer?.("bld") && x.getLayer("mc-poi-txt")) { try { init(x); } catch (e) { console.error("mapa3d", e); } } else setTimeout(esperar, 250); };
esperar();
B().mapa3d = { nivel };
})();
