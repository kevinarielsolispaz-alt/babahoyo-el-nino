// Vista de lejos tipo mapa de calles: fondo claro, calles por jerarquía con nombres,
// ríos celestes, áreas verdes e íconos de lugares. Datos: Overture Maps (incluye OpenStreetMap).
(() => {
"use strict";
const B = () => window.BBH || {};
const BASE = location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, "");
const F_REG = ["NotoSans-Regular"], F_MED = ["NotoSans-Medium"], F_IT = ["NotoSans-Italic"];

// Paleta (guía de estilo v1; se ajusta con la guía de Astra)
const P = {
  bg: "#E8E5DC", urbano: "#DCDDD7", parque: "#C7D7BE", parqueFuerte: "#9DBB8D", cultivo: "#D3DDC6", cementerio: "#C9D4C0",
  educacion: "#E6E0D3", salud: "#EBDAD8", agua: "#70B7C2", aguaTxt: "#2C6E78",
  calle: "#F3F1EA", borde: "#A5A7A2", troncal: "#F7F3E9", troncalBorde: "#B08E52", avenida: "#F3EEDF", avBorde: "#8F918B",
  sendero: "#B5B3AA", txt: "#34444A", txtAv: "#203B48", halo: "#F5F2E9",
};
// Colores de íconos de la guía de Astra
const GC = { salud: "#C94455", emergencia: "#A83245", educacion: "#7557A6", gobierno: "#557A88", parque: "#4F8C5D",
  comercio: "#D9823B", comida: "#C9733A", religion: "#7A6A8C", hotel: "#A0577E", transporte: "#4C83D1" };
const GN = { salud: "Salud", emergencia: "Emergencias", educacion: "Educación", gobierno: "Gobierno", parque: "Parque",
  comercio: "Comercio", comida: "Comida", religion: "Iglesia", hotel: "Hospedaje", transporte: "Transporte" };

function dec(a, start, n, o) { const out = []; let x = 0, y = 0; for (let i = start; i < start + n; i += 2) { x += a[i]; y += a[i + 1]; out.push([+(o[0] + x / 1e5).toFixed(5), +(o[1] + y / 1e5).toFixed(5)]); } return out; }

function decode(d) {
  const o = d.o, calles = [], areas = [], wl = [], pois = [];
  for (const l of d.lines) calles.push({ type: "Feature", properties: { c: l[0], n: l[1] >= 0 ? d.names[l[1]] : "", r: l[2], h: l[3] }, geometry: { type: "LineString", coordinates: dec(l, 4, l.length - 4, o) } });
  for (const a of d.area) {
    const nr = a[1]; let p = 2 + nr; const rings = [];
    for (let k = 0; k < nr; k++) { const len = a[2 + k]; const r = dec(a, p, len, o); if (r.length > 2) { r.push(r[0]); rings.push(r); } p += len; }
    if (rings.length) areas.push({ type: "Feature", properties: { t: d.at[a[0]] }, geometry: { type: "Polygon", coordinates: rings } });
  }
  for (const w of d.wl) wl.push({ type: "Feature", properties: { n: w[0] }, geometry: { type: "LineString", coordinates: dec(w, 1, w.length - 1, o) } });
  for (const p of d.pois) pois.push({ type: "Feature", properties: { g: d.g[p[0]], i: p[1], n: p[2] }, geometry: { type: "Point", coordinates: [+(o[0] + p[3] / 1e5).toFixed(5), +(o[1] + p[4] / 1e5).toFixed(5)] } });
  const fc = f => ({ type: "FeatureCollection", features: f });
  return { calles: fc(calles), areas: fc(areas), wl: fc(wl), pois: fc(pois) };
}

// Íconos dibujados por código (sin imágenes externas)
function icon(g, big) {
  const R = big ? 15 : 11, S = 2, W = (R * 2 + 6) * S, c = document.createElement("canvas"); c.width = c.height = W;
  const x = c.getContext("2d"); x.scale(S, S); const m = W / S / 2;
  x.beginPath(); x.arc(m, m, R, 0, 7); x.fillStyle = GC[g]; x.fill(); x.lineWidth = 2; x.strokeStyle = "#fff"; x.stroke();
  x.fillStyle = "#fff"; x.strokeStyle = "#fff"; x.lineCap = "round"; x.lineJoin = "round";
  const k = R / 11; x.save(); x.translate(m, m); x.scale(k, k);
  const r = (a, b, w, h) => x.fillRect(a, b, w, h);
  switch (g) {
    case "salud": r(-1.8, -6, 3.6, 12); r(-6, -1.8, 12, 3.6); break;
    case "emergencia": x.beginPath(); x.moveTo(0, -6.5); x.lineTo(5.5, -3.5); x.lineTo(4.5, 3); x.lineTo(0, 6.5); x.lineTo(-4.5, 3); x.lineTo(-5.5, -3.5); x.closePath(); x.fill();
      x.fillStyle = GC[g]; r(-1, -3.5, 2, 5); r(-1, 2.3, 2, 2); break;
    case "educacion": x.beginPath(); x.moveTo(-7, -1.5); x.lineTo(0, -5); x.lineTo(7, -1.5); x.lineTo(0, 2); x.closePath(); x.fill(); r(-4, 0, 8, 3.5); x.lineWidth = 1.2; x.beginPath(); x.moveTo(6, -1); x.lineTo(6, 4); x.stroke(); break;
    case "gobierno": x.beginPath(); x.moveTo(-6.5, -2.5); x.lineTo(0, -6.5); x.lineTo(6.5, -2.5); x.closePath(); x.fill(); r(-5, -1.5, 2, 6); r(-1, -1.5, 2, 6); r(3, -1.5, 2, 6); r(-6.5, 4.8, 13, 1.7); break;
    case "parque": x.beginPath(); x.arc(0, -2, 5, 0, 7); x.fill(); r(-1, 2, 2, 5); break;
    case "comercio": x.lineWidth = 1.6; x.beginPath(); x.arc(0, -2.5, 2.6, Math.PI, 0); x.stroke(); r(-5, -2, 10, 8); break;
    case "comida": x.lineWidth = 1.6; x.beginPath(); x.moveTo(-3, -6); x.lineTo(-3, 6); x.moveTo(-5, -6); x.lineTo(-5, -2); x.lineTo(-1, -2); x.lineTo(-1, -6); x.stroke();
      x.beginPath(); x.moveTo(3.5, 6); x.lineTo(3.5, -6); x.quadraticCurveTo(6, -3, 5, 0); x.lineTo(3.5, 0); x.stroke(); break;
    case "religion": r(-1.2, -6.5, 2.4, 13); r(-4.5, -3.5, 9, 2.4); break;
    case "hotel": r(-6.5, -4.5, 2, 10); r(-6.5, 1, 13, 2.2); r(-6.5, 3, 13, 1.5); r(5, 1, 1.5, 4.5); x.beginPath(); x.arc(-2.3, -0.8, 1.9, 0, 7); x.fill(); r(0.5, -2.8, 6, 3.6); break;
    case "transporte": x.beginPath(); x.roundRect ? x.roundRect(-5, -6, 10, 10.5, 2) : x.rect(-5, -6, 10, 10.5); x.fill(); x.fillStyle = GC[g]; r(-3.5, -4.5, 7, 3.5); x.fillStyle = "#fff"; r(-4.5, 4.5, 2, 2); r(2.5, 4.5, 2, 2); break;
  }
  x.restore();
  return { width: W, height: W, data: new Uint8Array(x.getImageData(0, 0, W, W).data.buffer) };
}

// Anchos por clase de vía en cada nivel de zoom: [troncal, principal, secundaria, terciaria, residencial, servicio, sendero]
const ZW = { 12: [2.4, 1.8, 1.4, 1.2, 0.5, 0.3, 0.3], 15: [7, 6, 5, 4.5, 3, 1.6, 0.9], 17: [16, 14, 12, 11, 8, 4.5, 1.8], 19: [40, 34, 30, 28, 22, 12, 3] };
const byClass = (arr, add = 0) => ["match", ["get", "c"], 0, arr[0] + add, 1, arr[1] + add, 2, arr[2] + add, 3, arr[3] + add, 4, arr[4] + add, 5, arr[5] + add, arr[6] + add];
const widthExpr = (add = 0) => ["interpolate", ["exponential", 1.6], ["zoom"], ...Object.entries(ZW).flatMap(([z, a]) => [+z, byClass(a, add)])];

let ready = false, data = null, mode = "claro";
const CLARO_LAYERS = ["mc-areas", "mc-agua", "mc-sendero", "mc-casing", "mc-calles", "mc-troncal-c", "mc-troncal"];
const ALWAYS = ["mc-agua-txt", "mc-nombres", "mc-poi", "mc-poi-txt"];

function firstOf(m, ids) { for (const id of ids) if (m.getLayer(id)) return id; }

async function init() {
  const m = B().map; if (!m || ready) return; ready = true;
  try { m.setGlyphs(BASE + "data/fonts/{fontstack}/{range}.pbf"); } catch (e) { console.warn("glyphs", e); }
  data = decode(await (await fetch("data/mapa_claro.json")).json());
  for (const g of Object.keys(GC)) { m.addImage("ic-" + g, icon(g, false), { pixelRatio: 2 }); m.addImage("icb-" + g, icon(g, true), { pixelRatio: 2 }); }
  m.addSource("mc-areas", { type: "geojson", data: data.areas });
  m.addSource("mc-calles", { type: "geojson", data: data.calles });
  m.addSource("mc-wl", { type: "geojson", data: data.wl });
  m.addSource("mc-pois", { type: "geojson", data: data.pois });
  // Debajo de la inundación: fondo de áreas, agua y calles (la inundación queda encima y se distingue)
  const under = firstOf(m, ["flood", "rios", "bld"]);
  m.addLayer({ id: "mc-areas", type: "fill", source: "mc-areas", filter: ["!=", ["get", "t"], "agua"],
    paint: { "fill-color": ["match", ["get", "t"], "parque", P.parque, "cultivo", P.cultivo, "cementerio", P.cementerio, "educacion", P.educacion, "salud", P.salud, P.urbano], "fill-opacity": 0.95 } }, under);
  m.addLayer({ id: "mc-agua", type: "fill", source: "mc-areas", filter: ["==", ["get", "t"], "agua"], paint: { "fill-color": P.agua } }, under);
  const lay = { "line-cap": "round", "line-join": "round" };
  const notTr = ["!=", ["get", "h"], 1];
  m.addLayer({ id: "mc-casing", type: "line", source: "mc-calles", filter: ["all", notTr, ["<", ["get", "c"], 6]], layout: lay,
    paint: { "line-color": ["case", ["<=", ["get", "c"], 1], P.avBorde, P.borde], "line-width": widthExpr(1.4) } }, under);
  m.addLayer({ id: "mc-sendero", type: "line", source: "mc-calles", filter: ["==", ["get", "c"], 6], paint: { "line-color": P.sendero, "line-width": widthExpr(), "line-dasharray": [2, 1.5] } }, under);
  m.addLayer({ id: "mc-calles", type: "line", source: "mc-calles", filter: ["all", notTr, ["<", ["get", "c"], 6]], layout: lay, paint: { "line-color": ["case", ["<=", ["get", "c"], 1], P.avenida, P.calle], "line-width": widthExpr() } }, under);
  m.addLayer({ id: "mc-troncal-c", type: "line", source: "mc-calles", filter: ["==", ["get", "h"], 1], layout: lay, paint: { "line-color": P.troncalBorde, "line-width": widthExpr(1.4) } }, under);
  m.addLayer({ id: "mc-troncal", type: "line", source: "mc-calles", filter: ["==", ["get", "h"], 1], layout: lay, paint: { "line-color": P.troncal, "line-width": widthExpr() } }, under);
  // Encima de todo: nombres y lugares
  m.addLayer({ id: "mc-agua-txt", type: "symbol", source: "mc-wl", filter: ["!=", ["get", "n"], ""], minzoom: 11,
    layout: { "symbol-placement": "line", "text-field": ["get", "n"], "text-font": F_IT, "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 16, 15], "text-letter-spacing": 0.08, "symbol-spacing": 400 },
    paint: { "text-color": P.aguaTxt, "text-halo-color": "rgba(255,255,255,0.85)", "text-halo-width": 1.4 } });
  m.addLayer({ id: "mc-nombres", type: "symbol", source: "mc-calles", filter: ["all", ["!=", ["get", "n"], ""],
      ["any", ["==", ["get", "r"], 0], ["all", ["==", ["get", "r"], 1], [">=", ["zoom"], 14]], ["all", ["==", ["get", "r"], 2], [">=", ["zoom"], 15]], [">=", ["zoom"], 16]]],
    minzoom: 12.5,
    layout: { "symbol-placement": "line", "text-field": ["get", "n"], "text-font": ["case", ["==", ["get", "r"], 0], ["literal", F_MED], ["literal", F_REG]],
      "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, ["case", ["==", ["get", "r"], 0], 11.5, 10], 17, ["case", ["==", ["get", "r"], 0], 16, 13.5]],
      "symbol-sort-key": ["get", "r"], "text-max-angle": 35, "symbol-spacing": 260, "text-pitch-alignment": "viewport", "text-rotation-alignment": "map" },
    paint: { "text-color": ["case", ["==", ["get", "r"], 0], P.txtAv, P.txt], "text-halo-color": P.halo, "text-halo-width": 1.6 } });
  const imp = ["get", "i"];
  const vis = ["any", ["==", imp, 0], ["all", ["==", imp, 1], [">=", ["zoom"], 14.3]], [">=", ["zoom"], 15.6]];
  m.addLayer({ id: "mc-poi", type: "symbol", source: "mc-pois", filter: vis, minzoom: 12,
    layout: { "icon-image": ["case", ["==", imp, 0], ["concat", "icb-", ["get", "g"]], ["concat", "ic-", ["get", "g"]]], "icon-size": ["interpolate", ["linear"], ["zoom"], 12, 0.75, 16, 1],
      "symbol-sort-key": imp, "icon-allow-overlap": false, "icon-padding": 2, "icon-pitch-alignment": "viewport" } });
  m.addLayer({ id: "mc-poi-txt", type: "symbol", source: "mc-pois", filter: ["all", vis, ["any", ["<=", imp, 0], [">=", ["zoom"], 15.2]], ["any", ["<=", imp, 1], [">=", ["zoom"], 16.4]]], minzoom: 13,
    layout: { "text-field": ["get", "n"], "text-font": F_MED, "text-size": ["interpolate", ["linear"], ["zoom"], 13, 10.5, 17, 13], "text-anchor": "left", "text-offset": [1.3, 0],
      "text-max-width": 9, "symbol-sort-key": imp, "text-optional": true, "text-variable-anchor": ["left", "right", "top"], "text-radial-offset": 1.3, "text-justify": "auto" },
    paint: { "text-color": ["match", ["get", "g"], ...Object.entries(GC).flat(), "#333"], "text-halo-color": P.halo, "text-halo-width": 1.5 } });
  // Barrios: texto del mapa, así nunca se encima con otros nombres. Los que ya tienen marcador de «Entra agua» no se repiten.
  const conMarca = ["Barreiro", "El Salto", "Brisas del Río"], sect = (B().D?.sect || []).filter(s => !conMarca.includes(s.name));
  m.addSource("barrios", { type: "geojson", data: { type: "FeatureCollection", features: sect.map(s => ({ type: "Feature", properties: { n: s.name.replace(/ \(.*/, ""), k: s.n }, geometry: { type: "Point", coordinates: [s.lon, s.lat] } })) } });
  m.addLayer({ id: "barrios", type: "symbol", source: "barrios", minzoom: 13.4, maxzoom: 17,
    layout: { "text-field": ["get", "n"], "text-font": F_MED, "text-size": ["interpolate", ["linear"], ["zoom"], 13.4, 12, 16, 16], "text-transform": "uppercase", "text-letter-spacing": 0.1, "text-max-width": 8, "symbol-sort-key": ["-", 0, ["get", "k"]], "text-padding": 6 },
    paint: { "text-color": "#fff", "text-halo-color": "rgba(9,40,61,.85)", "text-halo-width": 1.8 } });
  m.on("click", "mc-poi", e => { const p = e.features[0].properties; new maplibregl.Popup({ offset: 12 }).setLngLat(e.features[0].geometry.coordinates).setText(`${p.n} · ${GN[p.g] || ""}`).addTo(m); });
  m.on("mouseenter", "mc-poi", () => m.getCanvas().style.cursor = "pointer");
  m.on("mouseleave", "mc-poi", () => m.getCanvas().style.cursor = "");
  setMode(document.getElementById("base")?.value === "claro" ? "claro" : "sat");
  // La capa de relieve de la cuenca llega aparte: cuando aparezca, se reacomoda
  let tries = 0; const t = setInterval(() => { if (m.getLayer("crel") || ++tries > 60) { clearInterval(t); setMode(mode); } }, 500);
}

const SAV = {};
function setMode(md) {
  const m = B().map; if (!m) return; mode = md;
  const claro = md === "claro";
  for (const id of CLARO_LAYERS) m.getLayer(id) && m.setLayoutProperty(id, "visibility", claro ? "visible" : "none");
  const nm = document.getElementById("mcnames"); const showTxt = !nm || nm.checked;
  for (const id of ALWAYS) m.getLayer(id) && m.setLayoutProperty(id, "visibility", showTxt ? "visible" : "none");
  for (const id of ["sat25", "sat26", "terr"]) if (claro && m.getLayer(id)) m.setLayoutProperty(id, "visibility", "none");
  m.getLayer("barrios") && m.setLayoutProperty("barrios", "visibility", showTxt ? "visible" : "none");
  m.getLayer("vias") && m.setLayoutProperty("vias", "visibility", claro ? "none" : "visible");
  m.setPaintProperty("bg", "background-color", claro ? P.bg : "#315C4A");
  // Ríos en celeste en el mapa claro; la inundación conserva su color propio y borde punteado
  if (m.getLayer("rios")) { SAV.rios ??= m.getPaintProperty("rios", "fill-color"); m.setPaintProperty("rios", "fill-color", claro ? P.agua : SAV.rios); }
  if (m.getLayer("riosl")) { SAV.riosl ??= m.getPaintProperty("riosl", "line-color"); m.setPaintProperty("riosl", "line-color", claro ? P.agua : SAV.riosl); }
  // Agua modelada: se mantiene #3F7F86 con borde discontinuo (guía de Astra): distinta del río celeste
  try { m.setSky(claro ? { "sky-color": "#BFD9EC", "horizon-color": "#E4EEF3", "fog-color": "#EEF1EE", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.7, "fog-ground-blend": 0.9, "atmosphere-blend": 0.8 }
    : { "sky-color": "#91A9AA", "horizon-color": "#B7C3BE", "fog-color": "#C7D0CA", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.7, "fog-ground-blend": 0.85, "atmosphere-blend": 0.8 }); } catch (e) {}
  if (m.getLayer("crel")) {
    if (claro) { m.moveLayer("crel", "mc-areas"); m.setPaintProperty("crel", "raster-opacity", ["interpolate", ["linear"], ["zoom"], 10.5, 0.9, 12, 0]); }
    else { m.moveLayer("crel", m.getLayer("sat25") ? "sat25" : m.getLayer("sat26") ? "sat26" : "mc-areas"); m.setPaintProperty("crel", "raster-opacity", 0.9); }
  }
  const lg = document.getElementById("mclegend"); if (lg) lg.style.display = claro ? "" : "none";
}

function hookUI() {
  const sel = document.getElementById("base");
  if (sel && !sel.querySelector('option[value="claro"]')) {
    const o = document.createElement("option"); o.value = "claro"; o.textContent = "Mapa de calles (claro)"; sel.prepend(o); sel.value = "claro";
    sel.addEventListener("change", e => { if (e.target.value === "claro") setMode("claro"); else setMode("sat"); });
    const lab = document.createElement("label"); lab.className = "lg";
    lab.innerHTML = '<input type="checkbox" id="mcnames" checked> Nombres de calles y lugares';
    sel.closest("label").after(lab);
    lab.querySelector("input").addEventListener("change", () => setMode(mode));
  }
}

function wait() { const m = B().map; if (m && m.getLayer && m.getLayer("bld")) init().catch(e => console.error("mapa claro", e)); else setTimeout(wait, 300); }
hookUI(); wait();
window.BBH && (window.BBH.mapaClaro = { setMode, get data() { return data; } });
})();
