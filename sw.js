// Guarda la app completa en el teléfono y trae los datos nuevos cuando hay internet. Generado por construir.py.
const ARCHIVOS = {"app.js": "71959b5cd9fd6431", "app.webmanifest": "63832f147901ed9f", "calle.js": "ea5f090b46bb1aef", "estilo.css": "df4da9a475a3f80d", "guia.js": "30bd1e26ee54717c", "hidro.js": "6af59bcd09970af6", "instalable.css": "76568d0142a3cd70", "instalable.js": "399b0c4d4351ec90", "mapa3d.js": "94e426947808b8fa", "piloto.js": "f31448e6a3fbe5b9", "v4.js": "a12f6ae3754a136f", "data/aerea_inundacion.jpg": "60d7d6e8621ba8be", "data/agua_8dic2026.png": "607baad88cb5233e", "data/calle_30cm.jpg": "d16521046d809a9e", "data/calle_80cm.jpg": "514ebf0b55f662a9", "data/calle_ref_astra.jpg": "14582cefd495e2e7", "data/cuenca_relieve.jpg": "389442b4c462410a", "data/cuenca_rios.json": "f055e49fe88edbaf", "data/cuenca_rutas_agua.json": "7aee27d2b79b0dc4", "data/edificios_c.json": "59ba3c56a666d162", "data/inundacion.json": "42c94d10666b44b7", "data/lugares.json": "5262fa6f50460e64", "data/mapa_claro.json": "95df1e7c89dfa0a3", "data/piloto.json": "e3ba0b639837fb52", "data/resumen.json": "7fbc32891de47567", "data/rios.json": "15501fbff4cdf5ef", "data/rutas.json": "0a8a1985433010e8", "data/satelite_dic2026.jpg": "820e110c05532158", "data/satelite_jun2025.jpg": "821a22f035633969", "data/sectores.json": "799681d0e0c01e2a", "data/terreno.jpg": "a30000db03e8a5fe", "data/vias_c.json": "173f2154e64294bd", "data/fonts/NotoSans-Italic/0-255.pbf": "43edfca91c285ba1", "data/fonts/NotoSans-Italic/8192-8447.pbf": "5dc4e6680116fef0", "data/fonts/NotoSans-Medium/0-255.pbf": "ba2f0118dd024e30", "data/fonts/NotoSans-Medium/8192-8447.pbf": "cc38e4956207f0ed", "data/fonts/NotoSans-Regular/0-255.pbf": "62c6d49b15fa836e", "data/fonts/NotoSans-Regular/8192-8447.pbf": "8ea977a587352fe3", "iconos/192.png": "1f8b18378f35c909", "iconos/512.png": "f378836e616d6d13", "iconos/apple.png": "e411b6a8e68b5015", "iconos/mascara.png": "96a7fac006ba2b57", "vendor/LICENCIA-hanken.txt": "e02ccb89a86839b2", "vendor/LICENCIA-maplibre.txt": "ee5fc05a0677eaf6", "vendor/LICENCIA-three.txt": "852e0e8699169bf9", "vendor/hanken.css": "99e71869be1b400a", "vendor/hanken.woff2": "d13336905b9d4300", "vendor/maplibre-gl.css": "576b085fdd9487a6", "vendor/maplibre-gl.js": "e877fe22fdfac649", "vendor/three.min.js": "8a5f7249903b54d3", "index.html": "79fe187768d84ba8"}; // ruta -> huella del contenido
const APP = "babahoyo-app", DATOS = "babahoyo-datos", VIVOS = ["data/estado.json", "data/caudales.json"];
const BASE = new URL("./", self.location).href, clave = p => BASE + p + "?h=" + ARCHIVOS[p];

self.addEventListener("install", e => e.waitUntil((async () => {
  // Solo se descarga lo que cambió. Si se corta la conexión, la próxima vez sigue donde quedó.
  const c = await caches.open(APP), falta = [];
  for (const p in ARCHIVOS) if (!(await c.match(clave(p)))) falta.push(p);
  const bajar = async () => { for (let p; (p = falta.shift());) {
    const r = await fetch(clave(p), { cache: "no-cache" }); if (!r.ok) throw new Error(p + " " + r.status);
    const b = await r.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
    if (h !== ARCHIVOS[p]) throw new Error("contenido distinto: " + p); // p. ej. la página de acceso de un wifi público
    await c.put(clave(p), new Response(b, { headers: { "Content-Type": r.headers.get("Content-Type") || "" } })); } };
  await Promise.all([bajar(), bajar(), bajar(), bajar()]);
  const d = await caches.open(DATOS); for (const p of VIVOS) if (!(await d.match(BASE + p))) await d.put(BASE + p, await fetch(BASE + p, { cache: "no-store" }).then(r => valido(p, r)));
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  const c = await caches.open(APP), bien = new Set(Object.keys(ARCHIVOS).map(clave));
  for (const k of await c.keys()) if (!bien.has(k.url)) await c.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("message", e => { if (e.data === "activar") self.skipWaiting(); });

const fechaDe = j => String(j?.at || j?.generado || "");
async function valido(p, r) { // solo se guarda si de verdad son los datos de la app
  if (!r.ok) throw new Error(p); const t = await r.text(), j = JSON.parse(t); if (!fechaDe(j)) throw new Error("sin fecha");
  return new Response(t, { headers: { "Content-Type": "application/json" } });
}
const con = async (r, de) => new Response(await r.text(), { headers: { "Content-Type": "application/json", "X-Datos": de } });
async function vivo(p) {
  const c = await caches.open(DATOS), g = await c.match(BASE + p);
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), g ? 6000 : 30000);
    const r = await fetch(BASE + p + "?t=" + Date.now(), { cache: "no-store", signal: ctl.signal }).then(x => valido(p, x)).finally(() => clearTimeout(t));
    if (g && fechaDe(await g.clone().json()) > fechaDe(await r.clone().json())) return con(g, "red"); // una copia intermedia atrasada no pisa datos más nuevos
    await c.put(BASE + p, r.clone()); return con(r, "red");
  } catch (e) { if (g) return con(g, "guardado"); throw e; }
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(BASE)) return;
  let p = decodeURIComponent(e.request.url.slice(BASE.length).replace(/[?#].*$/, "")); if (p === "" || e.request.mode === "navigate") p = "index.html";
  if (VIVOS.includes(p)) e.respondWith(vivo(p));
  else if (ARCHIVOS[p]) e.respondWith(caches.open(APP).then(c => c.match(clave(p))).then(r => r || fetch(e.request)));
});
