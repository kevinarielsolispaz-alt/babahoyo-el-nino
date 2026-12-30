// Versión instalable: barra con la fecha de los datos, botón «Actualizar», aviso de sin internet e instalación.
(() => {
"use strict";
const $ = id => document.getElementById(id), LIVE = ["data/estado.json", "data/caudales.json"];
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const barra = $("barra"), txt = $("bartxt"), btn = $("barbtn");
let vista = null, nueva = null, sinRed = false, ocupado = false, ultima = Date.now(), msg = "";

// ---------- Datos: el service worker dice si vinieron de la red o del teléfono ----------
async function traer() {
  const r = await Promise.all(LIVE.map(async p => { const x = await fetch(p, { cache: "no-store" }); if (!x.ok) throw new Error(p); return [await x.json(), x.headers.get("X-Datos") || "red"]; }));
  return { at: r[0][0].at, gen: r[1][0].generado, red: r.every(x => x[1] === "red") };
}
const firma = d => d.at + "|" + d.gen;
const fecha = at => new Date(at).toLocaleString("es-EC", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).replace(/,? (\d\d):(\d\d)$/, ", $1h$2");
function hace(at) { const m = Math.max(0, (Date.now() - new Date(at)) / 6e4); if (m < 60) return "hace menos de 1 hora"; const h = Math.round(m / 60); if (h < 48) return `hace ${h} ${h === 1 ? "hora" : "horas"}`; return `hace ${Math.floor(h / 24)} días`; }
function pintar() {
  if (!vista) { txt.innerHTML = "<b>No hay datos guardados todavía</b>Conéctese a internet y abra la app otra vez."; return; }
  const h = (Date.now() - new Date(vista.at)) / 36e5;
  barra.className = nueva ? "nueva" : h > 36 ? "vieja" : (h > 14 || sinRed) ? "media" : "";
  const t = nueva ? "Hay datos más nuevos" : (sinRed ? "Sin internet. " : "") + (h > 36 ? "Datos viejos: llame al 911" : sinRed ? "Ve los datos guardados" : msg || "Datos de la app");
  txt.innerHTML = "<b></b><span></span>"; txt.firstChild.textContent = t; txt.lastChild.textContent = `${fecha(vista.at)} · ${hace(vista.at)}`;
  btn.textContent = ocupado ? "Buscando…" : nueva ? "Ver ahora" : "Actualizar"; btn.disabled = ocupado;
}
new ResizeObserver(() => document.body.style.setProperty("--barra", barra.offsetHeight + "px")).observe(barra);
function recargar() { LS.set("bbh_msg", "Datos actualizados"); location.reload(); }
async function buscar(manual) {
  if (ocupado) return; ocupado = true; msg = ""; pintar(); ultima = Date.now();
  try { const d = await traer(); sinRed = !d.red; if (d.red && vista && firma(d) !== firma(vista)) nueva = d; else if (d.red && manual) msg = "Ya tiene lo más reciente"; if (!vista) vista = d; }
  catch (e) { sinRed = true; }
  ocupado = false; if (manual && !sinRed) { reg?.update().catch(() => {}); if (nueva) return recargar(); if (reg?.waiting) return cambiarVersion(); }
  pintar();
}
btn.addEventListener("click", () => nueva ? recargar() : buscar(true));
addEventListener("online", () => buscar(false)); addEventListener("offline", () => { sinRed = true; pintar(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { pintar(); if (Date.now() - ultima > 10 * 6e4) buscar(false); } });
setInterval(() => { pintar(); if (!document.hidden && Date.now() - ultima > 30 * 6e4) buscar(false); }, 6e4);

// ---------- Guardado para usar sin internet ----------
let reg = null;
function cambiarVersion() { navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true }); reg.waiting.postMessage("activar"); }
async function progreso() {
  const el = $("lista"); if (!el) return;
  try {
    const n = window.PWA_TOTAL, c = await caches.open("babahoyo-app"), k = (await c.keys()).length;
    if (reg?.active && k >= n) { el.textContent = "Lista para usar sin internet en este celular."; LS.set("bbh_lista", "1"); return; }
    el.textContent = `Guardando la app para usarla sin internet: ${Math.min(99, Math.round(k / n * 100))} %. No la cierre todavía.`;
  } catch (e) { el.textContent = "Este navegador no permite guardar la app para usarla sin internet."; return; }
  setTimeout(progreso, 1200);
}
async function registrar() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const tenia = !!navigator.serviceWorker.controller; reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    navigator.storage?.persist?.().catch(() => {});
    if (tenia && reg.waiting) return cambiarVersion(); // al abrir, se pasa a la versión nueva de la app si ya está descargada
  } catch (e) { console.warn("sin modo sin internet", e); }
  progreso();
}

// ---------- Instalar ----------
const instalada = matchMedia("(display-mode:standalone)").matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let pedir = null;
const PASOS = ios ? `<ol><li>Abra esta página en <b>Safari</b>.</li><li>Toque <b>Compartir</b> (el cuadro con la flecha hacia arriba).</li><li>Elija <b>Agregar a inicio</b> y toque <b>Agregar</b>.</li><li>Abra la app desde el ícono nuevo <b>una vez con internet</b>, para que se guarde.</li></ol>`
  : `<ol><li>Abra esta página en <b>Chrome</b>.</li><li>Toque el menú de los tres puntos.</li><li>Elija <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.</li></ol>`;
function tarjeta(forzar) {
  $("insta")?.remove(); if (instalada || (!forzar && LS.get("bbh_noinst"))) return;
  const s = document.createElement("section"); s.id = "insta";
  s.innerHTML = `<b class="t">Instale la app en su celular</b><p>Quedará con su propio ícono y mostrará los últimos datos guardados aunque no haya internet.</p>${pedir ? "" : PASOS}<div class="r">${pedir ? '<button data-i="si">Instalar</button>' : ""}<button class="no" data-i="no">Ahora no</button></div>`;
  s.addEventListener("click", async e => { const k = e.target.dataset?.i; if (k === "no") { LS.set("bbh_noinst", "1"); s.remove(); } if (k === "si") { pedir.prompt(); const r = await pedir.userChoice; if (r.outcome === "accepted") s.remove(); pedir = null; } });
  if (matchMedia("(max-width:900px)").matches || forzar) $("v-inicio").before(s);
}
addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedir = e; if ($("insta") || !LS.get("bbh_noinst")) tarjeta(); });
addEventListener("appinstalled", () => $("insta")?.remove());
const ver = () => { const s = $("insta"); if (s) s.hidden = matchMedia("(max-width:900px)").matches && document.body.dataset.v !== "inicio"; }; new MutationObserver(ver).observe(document.body, { attributes: true, attributeFilter: ["data-v"] });
if (!instalada) { const b = document.createElement("button"); b.className = "hbtn"; b.textContent = "Instalar en este celular"; b.style.gridColumn = "1/-1"; b.addEventListener("click", () => { document.querySelector('#bnav [data-b="inicio"]')?.click(); tarjeta(true); }); $("masbtns").append(b); }

msg = LS.get("bbh_msg") || ""; LS.set("bbh_msg", "");
const m0 = msg; traer().then(d => { vista = d; sinRed = !d.red; msg = m0; pintar(); }).catch(() => { sinRed = true; pintar(); });
tarjeta(); if (document.readyState === "complete") registrar(); else addEventListener("load", registrar);
})();
