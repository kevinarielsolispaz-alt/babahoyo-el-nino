{
// ---------- Estado base (verificado el 20 dic 2026; se reemplaza al actualizar) ----------
const SEED = {
  fecha_consulta: "2026-12-20T08:30:00-05:00",
  nivel_rio: { valor_m: 7.39, fecha: "2026-11-26 06:15", fuente: "EMSABA EP (vía Radio Pichincha)", url: "https://www.radiopichincha.com/babahoyo-bajo-agua-inundaciones-emergencia-noviembre-2026/" },
  tendencia: "desconocida",
  alerta: { color: "roja", ambito: "Nacional por El Niño (SNGR); emergencia cantonal en Babahoyo por 90 días desde el 23 nov", fuente: "El Diario / COE cantonal", url: "https://www.eldiario.ec/ecuador/ecuador-habilita-alojamientos-temporales-con-capacidad-para-mas-de-567000-personas-ante-la-alerta-roja-por-el-nino-26092026/" },
  lluvia_72h_mm: { valor: null, fuente: "Sin dato" },
  enso: { fase: "El Niño activo en fase madura, fuerte a muy fuerte", resumen: "ERFEN (8 dic): Niño 1+2 con anomalía de +6,4 °C; probabilidad alta de lluvias en el 20 % más lluvioso entre enero y marzo de 2027.", url: "https://www.eldiario.ec/ecuador/erfen-advierte-que-los-mayores-impactos-del-fenomeno-de-el-nino-en-ecuador-aun-podrian-estar-por-ocurrir-09122026/" },
  marea: { aguaje_desde: "2026-12-23", aguaje_hasta: "2026-12-26" },
  pico_estimado: { desde: "2026-12-23", hasta: "2026-12-26", razon: "Máximo aguaje (23 al 26 dic) tras la intensificación de lluvias desde el 17 dic, según ERFEN. La temporada más crítica sigue siendo enero a marzo de 2027." },
  vias: [
    { id: "sur", estado: "habilitada", detalle: "En crecidas anteriores hubo 50 a 80 cm de agua sobre la vía Jujan–Babahoyo.", url: "https://www.elcomercio.com/actualidad/ecuador/babahoyo-se-inunda-aunque-no-llueva-sobre-ciudad/" },
    { id: "norte", estado: "desconocido", detalle: "Sin reporte verificado reciente.", url: "" },
    { id: "este", estado: "desconocido", detalle: "Sin reporte verificado reciente.", url: "" },
    { id: "sureste", estado: "desconocido", detalle: "Comparte el tramo sur de la Troncal.", url: "" },
    { id: "noroeste", estado: "desconocido", detalle: "Vía rural, sin reporte.", url: "" }
  ],
  albergues: [],
  noticias: [
    { titulo: "Babahoyo se inunda aunque no llueva sobre la ciudad", fecha: "2026-12-18", medio: "El Comercio", url: "https://www.elcomercio.com/actualidad/ecuador/babahoyo-se-inunda-aunque-no-llueva-sobre-ciudad/" },
    { titulo: "ERFEN advierte que los mayores impactos de El Niño aún podrían estar por ocurrir", fecha: "2026-12-09", medio: "El Diario", url: "https://www.eldiario.ec/ecuador/erfen-advierte-que-los-mayores-impactos-del-fenomeno-de-el-nino-en-ecuador-aun-podrian-estar-por-ocurrir-09122026/" },
    { titulo: "Babahoyo bajo el agua: río alcanza los 7,39 metros", fecha: "2026-11-26", medio: "Radio Pichincha", url: "https://www.radiopichincha.com/babahoyo-bajo-agua-inundaciones-emergencia-noviembre-2026/" },
    { titulo: "SitRep 147: lluvias del 29 ago al 15 dic 2026", fecha: "2026-12-15", medio: "Secretaría Nacional de Gestión de Riesgos", url: "https://www.gestionderiesgos.gob.ec/wp-content/uploads/2026/12/SitRep_No_147_Lluvias_29082026_al_15122026_15h30.pdf" }
  ],
  resumen: "El río llegó a 7,39 m el 26 de noviembre, 29 cm sobre su umbral de peligro (7,10 m). El Niño sigue en fase madura y lo más fuerte puede venir de enero a marzo de 2027. Toca prepararse para el aguaje del 23 al 26 de diciembre."
};
const TH = [ {v:6.5,t:"Primeros sectores bajo el agua"},{v:6.75,t:"Entra a casas de El Salto y Barreiro"},{v:7.1,t:"Umbral de peligro"},{v:7.4,t:"Referencia municipal"},{v:7.8,t:"Marzo 2026: 80 % de la ciudad"} ];
const ALERTC = { verde:"#2F9E72", amarilla:"#F2C14E", naranja:"#F07832", roja:"#D9475C" };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl = u => /^https:\/\//.test(u || "") ? u : "";
const link = (u, t) => safeUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
const fmt = (n, d=2) => Number(n).toLocaleString("es-EC", {minimumFractionDigits:d, maximumFractionDigits:d});
const fdate = s => { if(!s) return "—"; const d = new Date(String(s).length<=10 ? s+"T12:00:00" : s); return isNaN(d) ? esc(s) : d.toLocaleDateString("es-EC",{day:"numeric",month:"short",year:"numeric"}); };

let S = structuredClone(SEED), level = SEED.nivel_rio.valor_m, map, D = {}, bTotal = 0, uArr = [], lowN = 0;
// Zona baja de dato incierto: el relieve de 30 m pone estos edificios bajo el nivel normal del río (≤ 6 m),
// pero con el río a 5,80 m (9 nov 2026) no hubo reportes de inundación: probablemente hay bordes o rellenos que el modelo no ve.
const LOW = 6.0, LOWC = "#6E8796";

// ---------- Hoy y simulación: mover la barra del mapa nunca cambia lo que la app dice de hoy ----------
let userSim = false;
const hoyL = () => { const h = window.BBH?.hoyH?.(); return h > 0 ? h : level; };
const markSim = L => { userSim = Math.abs(L - hoyL()) > 0.03; };
const syncLevel = () => { if (!userSim) { level = hoyL(); $("level").value = level; } applyLevel(level); };
const simBanner = () => userSim ? `<div class="simb" role="status"><div><b>Simulación: río a ${fmt(level)} m.</b> No es la situación de hoy (${fmt(hoyL())} m).</div><button data-hoy>Volver a hoy</button></div>` : "";
document.addEventListener("click", e => { if (e.target.closest("[data-hoy]")) window.BBH.setLevel(hoyL()); });

// ---------- Datos ----------
async function getJSON(p, label){
  const r = await fetch(p); const reader = r.body.getReader(); let got = 0, chunks = [];
  for(;;){ const {done,value} = await reader.read(); if(done) break; chunks.push(value); got += value.length; $("loadpct").textContent = `${label}: ${(got/1e6).toFixed(1)} MB`; }
  const blob = new Blob(chunks); return JSON.parse(await blob.text());
}

// ---------- Índice de peligro ----------
function danger(st, L){
  const parts = [];
  const lv = Math.max(0, Math.min(1, (L-6.0)/2.0)) * 50; parts.push(["Nivel del río", lv, 50]);
  const tr = st.tendencia === "sube" ? 10 : st.tendencia === "estable" ? 4 : st.tendencia === "baja" ? 0 : 5; parts.push(["Tendencia", tr, 10]);
  const rain = st.lluvia_72h_mm?.valor; const rs = rain == null ? 8 : Math.min(1, rain/100)*20; parts.push(["Lluvia prevista 72 h", rs, 20]);
  const al = {verde:0,amarilla:5,naranja:10,roja:15}[String(st.alerta?.color||"").toLowerCase()] ?? 8; parts.push(["Alerta oficial", al, 15]);
  const today = new Date(); const a0 = new Date((st.marea?.aguaje_desde||"")+"T00:00:00"), a1 = new Date((st.marea?.aguaje_hasta||"")+"T23:59:59");
  const tide = (!isNaN(a0) && today >= new Date(a0-3*864e5) && today <= a1) ? 5 : 0; parts.push(["Aguaje cercano", tide, 5]);
  const tot = Math.round(parts.reduce((s,p)=>s+p[1],0));
  const cat = tot>=75?["Muy alto","#D9475C"]:tot>=50?["Alto","#F07832"]:tot>=25?["Moderado","#F2C14E"]:["Bajo","#2F9E72"];
  return {tot, cat, parts};
}
function stageName(L){ return L>=7.8?"Extremo":L>=7.4?"Peligro":L>=7.1?"Alerta":L>=6.5?"Vigilancia":"Normal"; }
const ACTIONS = {
  Normal:["Arme la mochila de emergencia: agua, documentos en funda hermética, medicinas, linterna, cargador.","Ubique su albergue más cercano y la salida de la ciudad que le corresponde.","Limpie sumideros y canales de su cuadra."],
  Vigilancia:["Eleve enseres, electrodomésticos y documentos a más de 1 m.","Prepare la salida de adultos mayores, niños y personas con discapacidad de sectores bajos.","Siga los reportes de EMSABA y del COE cantonal cada pocas horas."],
  Alerta:["Evacuación preventiva de las viviendas que se mojan por debajo de 7,40 m (vea su sector).","No cruce calles con agua en movimiento: 15 cm pueden tumbar a una persona.","Corte la electricidad si el agua se acerca a los tomacorrientes, solo si el piso y sus manos están secos."],
  Peligro:["Vaya a un albergue o a casa de familiares en zona alta.","Si debe salir de la ciudad, use solo las rutas marcadas como habilitadas.","Llame al 911 ante cualquier persona atrapada."],
  Extremo:["El centro también puede inundarse: diríjase a albergues en terreno sobre 8 m.","Evite los puentes y la Troncal en tramos bajos.","Quédese en el piso más alto si no puede evacuar y pida ayuda al 911."]
};

// ---------- Vistas ----------
const IMGS = {};
let imgsOn = false;
const loadImgs = async () => { if (imgsOn) return; imgsOn = true;
  for (const [k, f] of [["c30","calle_30cm.jpg"],["c80","calle_80cm.jpg"],["aerea","aerea_inundacion.jpg"]]) {
    try { IMGS[k] = await fetch("data/"+f).then(r=>r.blob()).then(b=>URL.createObjectURL(b)); } catch(e) {}
  }
  try { renderAhora(); } catch(e) {}
};
function shareText(){
  const L = hoyL(), st = window.BBH?.hoySt?.() || stageName(L), m = window.BBH?.hoyPlain?.() || MEAN.find(x=>L>=x[0])[1];
  const nr = S.nivel_rio || {};
  return `Babahoyo frente a El Niño. Situación del ${new Date().toLocaleDateString("es-EC",{day:"numeric",month:"long"})}. Última lectura publicada del río: ${fmt(nr.valor_m)} m (${fdate(nr.fecha)}${window.BBH?.pubOk?.(nr) === false ? ", de prensa, sin confirmar por Emsaba" : ""}). `
    + (window.BBH?.est ? `Estimado hoy por modelo: ${fmt(BBH.est.h)} m ± ${fmt(BBH.est.u,1)}. ` : "")
    + (window.BBH?.avisoLluvia?.() ? BBH.avisoLluvia() + " " : window.BBH?.lluviaVencida?.() ? BBH.lluviaVencida() + " " : "") + `Etapa: ${st}. Qué significa: ${m} Emergencias: 911.`;
}
// El marco de Claude no permite el menú de compartir ni window.open: se usa un enlace normal y un botón Copiar.
document.addEventListener("click", async e => {
  const c = e.target.closest(".copyshare"); if (!c) return;
  try { await navigator.clipboard.writeText(shareText()); c.textContent = "Texto copiado"; } catch(err) { c.textContent = "No se pudo copiar"; }
  setTimeout(() => c.textContent = "Copiar el texto", 2500);
});
function renderAhora(){
  const L = hoyL(), d = danger(S, L), st = window.BBH?.hoySt?.() || stageName(L); // siempre hoy, aunque el mapa esté en simulación
  const n = uArr.filter(u => u < L).length;
  $("v-ahora").innerHTML = `
    <h2>${esc(S.resumen ? "Situación ahora" : "")}</h2>
    <p>${esc(S.resumen||"")}</p>
    <div class="gauge"><span class="n" style="color:${d.cat[1]}">${d.tot}</span><div style="flex:1"><b style="font-size:20px">Peligro ${esc(d.cat[0])}</b><div class="bar" style="margin-top:6px"><i style="width:${d.tot}%;background:${d.cat[1]}"></i></div><div class="mute">Índice de 0 a 100 calculado con los datos de abajo</div></div></div>
    <div class="kv">
      <div><span>Último nivel reportado</span><b>${fmt(S.nivel_rio.valor_m)} m</b><span>${esc(S.nivel_rio.fecha)} · ${link(S.nivel_rio.url, S.nivel_rio.fuente)}</span></div>
      ${window.BBH?.est ? `<div class="est"><span>Nivel estimado hoy (modelo de caudales)</span><b>${fmt(BBH.est.h)} m ± ${fmt(BBH.est.u,1)}</b><span>Por caudales GloFAS, ${fdate(BBH.est.dia)} · máximo en 10 días ${fmt(BBH.est.pico.h)} m el ${fdate(BBH.est.pico.dia)}${BBH.est.aguaje?` · aguaje ${fdate(BBH.est.aguaje[0])} al ${fdate(BBH.est.aguaje[1])}: hasta +0,5 m`:""}</span></div>` : ""}
      <div><span>Edificios con agua hoy, a ${fmt(L)} m (modelo)</span><b>${n.toLocaleString("es-EC")} de ${bTotal.toLocaleString("es-EC")}</b><span>${Math.round(n/bTotal*100)} % del modelo</span></div>
      <div><span>${/propia/i.test(S.alerta.ambito||"") ? "Color de alerta (clasificación de la app)" : "Alerta oficial"}</span><b style="color:${ALERTC[String(S.alerta.color).toLowerCase()]||"inherit"}">${esc(S.alerta.color)}</b><span>${link(S.alerta.url, S.alerta.ambito)}</span></div>
      <div><span>Próximo pico estimado</span><b>${picoTxt()}</b><span>${esc(S.pico_estimado?.razon || (window.BBH?.est?.aguaje ? "Aguaje máximo según INOCAR; la marea alta frena la salida del río." : ""))}</span></div>
    </div>
    <h3>Qué significa la profundidad del agua</h3>
    <div class="depth">
      <div style="--c:#F2C14E">${IMGS.c30?`<img src="${IMGS.c30}" alt="Calle de barrio con agua por debajo de la rodilla, motos rodeadas de agua">`:""}<b>Hasta 30 cm</b><span>Cubre los tobillos y parte de las ruedas. Peligro para motos y autos pequeños; no camine si hay corriente.</span></div>
      <div style="--c:#F07832">${IMGS.c80?`<img src="${IMGS.c80}" alt="Calle con agua hasta la mitad de las puertas y autos medio hundidos">`:""}<b>30 a 80 cm</b><span>Entra en viviendas bajas y tapa media rueda. No cruce en vehículo; suba documentos, medicinas y electrodomésticos.</span></div>
      <div style="--c:#D9475C">${IMGS.aerea?`<img src="${IMGS.aerea}" alt="Vista aérea de barrios ribereños con el agua cubriendo calles y casas">`:""}<b>Más de 80 cm</b><span>Riesgo para la vida. Salga a un albergue o por una salida habilitada antes de que suba más; no espere a que el agua llegue a su casa.</span></div>
    </div>
    <div class="mute" style="font-size:12px">Imágenes ilustrativas generadas por Astra (chatex.ai, Nano Banana 2) con colores tomados de fotos reales de Babahoyo. No son fotografías de un lugar ni de una fecha concretos.</div>
    <div style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:8px;margin:6px 0 4px"><a id="share" href="https://wa.me/?text=${encodeURIComponent(shareText())}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;min-height:48px;background:#2F9E72;color:#fff;font-weight:700;font-size:16px;border-radius:10px;text-decoration:none">Compartir por WhatsApp</a><button class="copyshare" style="min-height:48px;background:var(--line);color:var(--ink);font-weight:700">Copiar el texto</button></div>
    <div class="mute" style="font-size:12px;margin-bottom:8px">Envía a tu familia el nivel del río, qué significa y qué hacer. No envía tu ubicación.</div>
    <h3>Qué hacer en etapa ${esc(st)}</h3>
    <ol class="steps">${ACTIONS[st].map(a=>`<li>${esc(a)}</li>`).join("")}</ol>
    <h3>El Niño</h3><p>${esc(S.enso.fase)}. ${esc(S.enso.resumen)} ${link(S.enso.url,"Fuente")}</p>
    <h3>Cómo se calcula el índice</h3>
    ${d.parts.map(p=>`<div style="display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr) 3.5em;gap:8px;align-items:center;margin:4px 0"><span class="mute">${esc(p[0])}</span><div class="bar"><i style="width:${p[1]/p[2]*100}%;background:var(--sky)"></i></div><span>${Math.round(p[1])}/${p[2]}</span></div>`).join("")}
    <h3>Noticias y reportes</h3>
    <ul class="clean">${(S.noticias||[]).map(x=>`<li class="item" style="cursor:default"><div class="t">${link(x.url,x.titulo)}</div><div class="mute">${esc(x.medio)} · ${fdate(x.fecha)}</div></li>`).join("")}</ul>
    <div class="note">Emergencias: <b>911</b> (ECU 911). Bomberos de Babahoyo: 05 273 7456. Alcaldía: 05 273 4828. Esta app es una herramienta de apoyo y no reemplaza las disposiciones del COE cantonal ni de la Secretaría Nacional de Gestión de Riesgos.</div>`;
}
let selSector = null;
function sectorPct(s, L){ // % de edificios evaluables (fuera de la zona baja) con agua
  if (s.ua) { const a = s.ua; if (!a.length) return 0; let lo = 0, hi = a.length; while (lo < hi) { const m = (lo+hi)>>1; if (a[m] < L) lo = m+1; else hi = m; } return lo / a.length * 100; }
  const ks = Object.keys(s.pct).map(Number).sort((a,b)=>a-b);
  if (L <= ks[0]) return s.pct[String(ks[0])] * Math.max(0,(L-6)/(ks[0]-6));
  for (let i=1;i<ks.length;i++) if (L <= ks[i]) { const a=ks[i-1], b=ks[i]; return s.pct[String(a)] + (s.pct[String(b)]-s.pct[String(a)])*(L-a)/(b-a); }
  return s.pct[String(ks[ks.length-1])];
}
const riskCol = p => p>=60?"#D9475C":p>=30?"#F07832":p>=10?"#F2C14E":"#2F9E72";
function renderSectores(){
  $("simsec").innerHTML = simBanner();
  const q = ($("q").value||"").toLowerCase();
  const list = D.sect.map(s=>({s,p:sectorPct(s,level)})).filter(x=>x.s.name.toLowerCase().includes(q)).sort((a,b)=>b.p*(1-(b.s.low||0))-a.p*(1-(a.s.low||0)));
  $("seclist").innerHTML = list.map(({s,p})=>{ const lowS = (s.low||0) >= 0.5;
    return `<li class="item" data-id="${s.id}">${lowS?`<span class="tag" style="background:#6E8796">Zona baja</span>`:`<span class="tag" style="background:${riskCol(p)}">${Math.round(p)} %</span>`}<span class="t">${esc(s.name)}</span><div class="mute">${s.n.toLocaleString("es-EC")} edificios · ${s.u10>9?"seco hasta 9 m según el modelo":`el agua empieza a entrar con el río a ${fmt(Math.max(6,s.u10))} m`}${(s.low||0)>=0.1?` · ${Math.round(s.low*100)} % en zona baja de dato incierto`:""}</div></li>`; }).join("");
  if (selSector) renderSecDetail(selSector);
}
// Un albergue está cerrado si el último reporte (estado/actual) lo dice: su "estado" empieza por "cerrado".
function albLive(a){ return (S.albergues||[]).find(x=>x.nombre && a.n.toLowerCase().includes(String(x.nombre).toLowerCase().slice(0,12))); }
function albClosed(a){ return /^\s*cerrad/i.test(albLive(a)?.estado || ""); }
function albOpen(a){ return /(^|[ ,])abiert[oa]\b/i.test(albLive(a)?.estado || "") && !albClosed(a); }
function albFor(s){ // primero los que el último reporte da por abiertos; si no hay, los no confirmados; nunca uno cerrado
  const a = D.lug.albergues[s.alb], op = D.lug.albergues.filter(albOpen);
  const o = (op.length ? op : D.lug.albergues.filter(x=>!albClosed(x))).map(x=>({a:x, km:Math.hypot((x.lon-s.lon)*111.32*Math.cos(s.lat*Math.PI/180), (x.lat-s.lat)*110.57)})).sort((x,y)=>x.km-y.km)[0];
  return o || {a, km:s.albkm};
}
let albMk = [];
function markAlb(){ albMk.forEach(({a,el,pop})=>{ const shut=albClosed(a); el.textContent=shut?"Cerrado":"Albergue"; el.style.background=shut?"#5B6770":""; el.style.color=shut?"#fff":""; el.title=a.n+(shut?" (cerrado)":"");
  pop.setText(shut?`${a.n}. ${albLive(a).estado}`:`${a.n}. ${albLive(a)?.estado||a.e}. Seguro hasta ≈ ${fmt(a.u)} m.`); }); }
function renderSecDetail(s){
  const {a, km:akm} = albFor(s), p = sectorPct(s, level);
  const ex = D.rutas.slice().sort((x,y)=>dist(s,x.lowpt)-dist(s,y.lowpt)).filter(r=>["ok","restringida"].includes(routeStatus(r).k))[0];
  const L10 = Math.max(6, s.u10), L50 = s.u50;
  $("secdetail").innerHTML = `<div class="item" style="border-color:var(--pink);cursor:default">
    <h2>${esc(s.name)}</h2>
    ${window.BBH?.oficialEn?.(s) ? `<p><b>Reporte oficial:</b> ${esc(BBH.oficialEn(s).txt)}.</p>` : ""}<p><b>${Math.round(p)} %</b> de sus edificios evaluables tendrían agua del río con un nivel de ${fmt(level)} m.</p>${window.BBH?.avisoLluvia?.() ? `<p><b>Lluvia:</b> ${esc(BBH.avisoLluvia())} Este porcentaje no la cuenta: las calles pueden anegarse aunque el río no llegue.</p>` : window.BBH?.lluviaVencida?.() ? `<p><b>Lluvia:</b> ${esc(BBH.lluviaVencida())} Este porcentaje solo cuenta el agua del río.</p>` : ""}
    <ul class="steps">
      ${s.u10>9?"":`<li>Las primeras casas se mojan con el río a <b>${fmt(L10)} m</b>.</li>
      <li>La mitad del sector se moja con el río a <b>${L50>9?"más de 9":fmt(L50)} m</b>.</li>`}
      ${s.low>=0.1?`<li>${Math.round(s.low*100)} % de sus edificios están en zona baja de dato incierto (gris azulado en el mapa): el relieve los pone bajo el nivel normal del río, pero pueden estar protegidos por bordes o rellenos que el modelo no ve.</li>`:""}
      ${s.prot>30?`<li>${s.prot} % del sector está en la zona con muros y bombeo del centro, protegida según el Municipio hasta unos 7,80 m.</li>`:""}
      ${albClosed(a)?`<li>No hay un albergue abierto confirmado: llame al <b>911</b> para que le indiquen a dónde ir.</li>`:`<li>Albergue ${albOpen(a)?"abierto":"sin confirmar"} más cercano: <b>${esc(a.n)}</b>, a ${fmt(akm,1)} km en línea recta.</li>`}
      ${ex?`<li>Salida con reporte más cercana: ${esc(ex.name)}. ${esc(routeStatus(ex).t)}${routeStatus(ex).e?`; reporte ${esc(routeStatus(ex).e.txt)}`:""}.</li>`:""}
    </ul>
    <h3>Plan del sector</h3>
    <ol class="steps">
      <li>Con el río a ${fmt(Math.max(6,L10-0.3))} m: eleva enseres y prepara la mochila.</li>
      <li>Con el río a ${fmt(Math.max(6,L10))} m: evacúen adultos mayores, niños y personas enfermas.</li>
      <li>Con el río a ${fmt(Math.min(L50,8.5))} m: evacuación general hacia ${albClosed(a)?"el albergue que indique el 911":esc(a.n)}.</li>
    </ol>
    <button class="lnk onlym" data-mapa="sec:${s.id}">Ver en el mapa</button> <button id="secclose" style="background:var(--line);color:var(--ink)">Cerrar</button></div>`;
  $("secclose").addEventListener("click",()=>{selSector=null;$("secdetail").innerHTML="";});
}
// ---------- De cuándo es cada reporte: la primera fecha escrita en el texto ("28 de diciembre, 11h00" o "a las 07h00 del 28 de diciembre") ----------
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
function repEdad(t){
  const m = new RegExp(`(?:(\\d{1,2})[h:](\\d{2}) del (?:\\p{L}+ )?)?\\b(\\d{1,2}) de (${MESES.join("|")})(?:(?: de \\d{4})?[,(\\s]+(?:a las )?(\\d{1,2})[h:](\\d{2}))?`, "iu").exec(t || ""); if (!m) return null;
  const n = new Date(), hoy0 = new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12), d = new Date(n.getFullYear(), MESES.indexOf(m[4].toLowerCase()), +m[3], 12);
  if (d - hoy0 > 180*864e5) d.setFullYear(d.getFullYear()-1);
  const dias = Math.round((hoy0 - d) / 864e5); if (dias < 0) return null;
  const hora = m[1] ? `${m[1]}h${m[2]}` : m[5] ? `${m[5]}h${m[6]}` : "";
  const cuando = dias === 0 ? "hoy" : dias === 1 ? "ayer" : `hace ${dias} días`;
  return { dias, cuando, hora, fecha: `${+m[3]} de ${m[4].toLowerCase()}`, txt: `${cuando === "hoy" ? "de hoy" : cuando === "ayer" ? `de ayer, ${+m[3]} de ${m[4].toLowerCase()}` : `del ${+m[3]} de ${m[4].toLowerCase()} (${cuando})`}${hora ? `, ${hora}` : ""}` };
}
// El reporte puede ser de días atrás y seguir publicado: «Seguía en la lista del ECU 911 el 1 de enero, 12h20». Eso dice cuándo se miró la lista, no cuándo se revisó la vía.
function enLista(t){
  const m = new RegExp(`segu(?:ía|ían) en la lista del ECU 911 el (\\d{1,2} de (?:${MESES.join("|")})(?:, \\d{1,2}h\\d{2})?)`, "iu").exec(t || ""), e = m && repEdad(m[1]); if (!e) return "";
  return `Seguía en la lista del ECU 911 ${e.dias ? `el ${e.fecha}` : "hoy"}${e.hora ? ` a las ${e.hora}` : ""}.`;
}
// «el ECU 911 no cambia el dato de … desde el 30 de noviembre»: se avisa a la vista si pasó más de una semana.
function datoQuieto(t){
  const m = new RegExp(`no cambia el dato[^.]*? desde el (\\d{1,2} de (?:${MESES.join("|")}))`, "iu").exec(t || ""), e = m && repEdad(m[1]);
  return e && e.dias > 7 ? `Ese dato del ECU 911 no cambia desde el ${e.fecha}: puede estar desactualizado.` : "";
}
// Línea con la fecha del reporte de una vía. Si no es de hoy, avisa que puede haber cambiado.
function edadVia(s){
  if (!["ok","restringida","cerrada"].includes(s.k)) return "";
  if (!s.e) return `<div class="edad vieja">El reporte no indica su fecha. Confirme con el 911.</div>`;
  const q = datoQuieto(s.v?.detalle), l = [enLista(s.v?.detalle), q].filter(Boolean).join(" ");
  return `<div class="edad ${s.e.dias || q ? "vieja" : ""}">Reporte ${esc(s.e.txt)}.${l ? ` <span class="lis">${esc(l)}</span>` : ""}${s.e.dias || q ? ` ${q ? "Confirme" : "Puede haber cambiado: confirme"} con el 911.` : ""}</div>`;
}
// Texto largo de un reporte: la primera frase a la vista y el resto plegado.
function detalleVia(v){
  if (!v?.detalle) return "";
  const [a, ...r] = v.detalle.split(/(?<=\.)\s+(?=\p{Lu})/u), f = v.url ? " " + link(v.url, "Fuente") : "";
  return `<p class="dv">${esc(a)}${r.length ? "" : f}</p>${r.length ? `<details class="pq"><summary>Ver el reporte completo</summary>${esc(r.join(" "))}${f}</details>` : ""}`;
}
const dist = (s, pt) => Math.hypot((s.lon-pt[0])*111.3,(s.lat-pt[1])*110.6);
function routeStatus(r, L = level){
  const v = (S.vias||[]).find(x=>x.id===r.id) || {};
  const live = String(v.estado||"desconocido").toLowerCase(), e = repEdad(v.detalle);
  if (live==="cerrada") return {k:"cerrada",c:"#D9475C",t:"Cerrada (reporte)",v,e};
  if (live==="restringida") return {k:"restringida",c:"#F07832",t:"Restringida (reporte)",v,e};
  if (L >= r.corte) return {k:"riesgo",c:"#F07832",t:`Probable agua en la vía (modelo, corte ≈ ${fmt(r.corte)} m)`,v};
  if (live==="habilitada") return e?.dias === 0 ? {k:"ok",c:"#2F9E72",t:"Habilitada (reporte de hoy)",v,e} : {k:"ok",c:"#F2C14E",t:e ? `Habilitada ${e.cuando}, sin confirmar hoy` : "Habilitada, reporte sin fecha",v,e}; // verde solo con un reporte de hoy
  return {k:"sinreporte",c:"#6E8796",t:"Sin reporte reciente",v};
}
function antesDeSalir(){
  const con = D.rutas.map(r=>routeStatus(r, hoyL())).filter(s=>["ok","restringida","cerrada"].includes(s.k)), hoy = con.filter(s=>s.e?.dias===0).length, ll = window.BBH?.avisoLluvia?.();
  return `<div class="antes"><b>${!con.length ? "No hay reportes recientes de las vías" : hoy === con.length ? "Los reportes de abajo son de hoy" : hoy ? `Solo ${hoy} de ${con.length} vías con reporte tienen uno de hoy` : "Ningún reporte de vías es de hoy"}</b><p>${ll ? `${esc(ll)} El paso puede cambiar en pocas horas. ` : ""}${con.some(s=>enLista(s.v?.detalle)) ? "Que un dato siga en la lista del ECU 911 no quiere decir que alguien haya revisado la vía ese día. " : ""}Llame antes de salir.</p><a class="wbtn" href="tel:911">Llamar al 911</a></div>`;
}
function renderSalidas(){
  $("v-salidas").innerHTML = `<h2>Salidas de la ciudad</h2>${simBanner()}${antesDeSalir()}<p class="mute">Estado según el último análisis y el nivel del río elegido. Ruta calculada desde el parque central por la red vial.</p>` +
    D.rutas.map(r=>{const s=routeStatus(r);return `<div class="item" data-r="${esc(r.id)}"><span class="tag" style="background:${s.c}">${esc(s.t)}</span><div class="t">${esc(r.name)}</div><div class="mute">${fmt(r.km,1)} km hasta el borde del mapa · por ${esc(r.via.slice(0,4).join(", "))}</div>${edadVia(s)}${detalleVia(s.v)}<button class="lnk onlym" data-mapa="ruta:${esc(r.id)}">Ver en el mapa</button></div>`}).join("") +
    `<div class="note">El corte de cada vía es una estimación: el modelo de terreno de 30 m no ve los terraplenes. El tramo sur se calibró con el reporte de 50 a 80 cm de agua en la vía Jujan–Babahoyo. Confirme siempre con la Policía, la ANT o el MTOP antes de viajar.</div>`;
  updateRoutes();
}
function renderAlbergues(){
  markAlb();
  const al = D.lug.albergues;
  $("v-albergues").innerHTML = `<h2>Albergues y refugios</h2>${simBanner()}<p class="mute">El plan municipal prevé 37 espacios. Primero van los que el último reporte oficial da por abiertos. La altura del terreno sale del modelo.</p>` +
    al.map((a,i)=>({a,i})).sort((x,y)=>(albClosed(x.a)-albClosed(y.a))||(albOpen(y.a)-albOpen(x.a))).map(({a,i})=>{const live=albLive(a),shut=albClosed(a);const safe=level<a.u;
      return `<div class="item" data-a="${i}"><span class="tag" style="background:${shut?"#5B6770":!safe?"#D9475C":albOpen(a)?"#23805B":"#F2C14E"}">${shut?"Cerrado":!safe?"Riesgo de agua":albOpen(a)?"Abierto, según reporte":"Sin confirmar"}</span><div class="t">${esc(a.n)}</div>${!shut&&live&&repEdad(live.estado)?.dias>=1?`<div class="edad ${repEdad(live.estado).dias>2?"vieja":""}">Último dato: ${esc(repEdad(live.estado).txt)}.</div>`:""}<div class="mute">${esc(live?.estado||a.e)} · seguro hasta ≈ ${fmt(a.u)} m · ${link(live?.url||a.fu, live?"Fuente":a.f)}</div><button class="lnk onlym" data-mapa="alb:${i}">Ver en el mapa</button></div>`}).join("") +
    ((S.albergues||[]).filter(x=>!al.some(a=>a.n.toLowerCase().includes(String(x.nombre).toLowerCase().slice(0,12)))).map(x=>`<div class="item" style="cursor:default"><span class="tag" style="background:#3F7F86">Reportado</span><div class="t">${esc(x.nombre)}</div><div class="mute">${esc(x.estado)} ${link(x.url,"Fuente")} · sin ubicación en el mapa</div></div>`).join("")) +
    `<div class="note">También hay albergue en Pimocha, coordinado con los GAD parroquiales. Antes de ir, confirme con el COE cantonal o la Alcaldía (05 273 4828) que el albergue esté abierto.</div>`;
}
function picoTxt(){
  const p = S.pico_estimado || {};
  if (p.desde) return `${fdate(p.desde)} – ${fdate(p.hasta || p.desde)}`;
  const ag = window.BBH?.est?.aguaje;
  return ag ? `${fdate(ag[0])} – ${fdate(ag[1])} (aguaje)` : "sin dato";
}
function renderFechas(){
  const today = new Date();
  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`, t0 = iso(today);
  const ph = [
    {b:"2026-12-22",d:"Hasta el 22 dic 2026",t:"Preparación inmediata",x:"Lluvias moderadas a fuertes en el Litoral y caudales sobre lo normal hasta el 21 de diciembre, según ERFEN. Revise su plan familiar y limpie sumideros.",h:false},
    {b:"2026-12-26",d:"23 – 26 dic 2026",t:"Máximo aguaje",x:"La marea alta del Golfo frena la salida del río. Si coincide con lluvia en la cuenca alta, el nivel puede subir en menos de 24 horas. Sectores bajos: tengan lista la evacuación.",h:true},
    {b:"2026-12-31",d:"27 – 31 dic 2026",t:"Vigilancia",x:"Siga los reportes diarios del nivel del río. El agua de la parte alta de la cuenca puede tardar días en llegar.",h:false},
    {b:"2027-03-31",d:"Enero – marzo 2027",t:"Temporada más crítica",x:"Alta probabilidad de lluvias dentro del 20 % más lluvioso. En marzo de 2026 el río llegó a 7,80 m y cubrió el 80 % de la ciudad: este es el escenario a preparar.",h:true},
    {b:"9999",d:"Abril 2027 en adelante",t:"Descenso gradual",x:"Se espera que El Niño se debilite. Mantener vigilancia por crecidas tardías.",h:false}
  ];
  $("v-fechas").innerHTML = `<h2>Plan por fecha</h2><p class="mute">Fechas basadas en ERFEN e INOCAR. El próximo pico estimado se recalcula en cada actualización: <b>${picoTxt()}</b>.</p>` +
    ph.map((p,i)=>({...p,past:p.b<t0,now:p.b>=t0&&(i===0||ph[i-1].b<t0)})).sort((a,b)=>a.past-b.past).map(p=>`<div class="phase ${p.h?"hot":""}" style="${p.past?"opacity:.6":""}"><div class="mute">${p.now?`<span class="tag" style="background:#C23A6E">Ahora</span>`:p.past?"Ya pasó · ":""}${esc(p.d)}</div><div class="t" style="font-weight:700">${esc(p.t)}</div><div>${esc(p.x)}</div></div>`).join("");
}
function renderFuentes(){
  $("v-fuentes").innerHTML = `<h2>Fuentes y método</h2>
  <h3>Novedades de la versión 6.6 (2 ene 2027)</h3>
  <ul><li>Cuando la noticia de un aviso de lluvia no da la hora («la noche del viernes y la madrugada del sábado»), la app lo retira al terminar esa parte del día. Antes podía seguir como vigente todo el día o más.</li>
  <li>En las horas siguientes a un aviso, Inicio recuerda mirar la calle antes de salir, porque puede quedar agua.</li></ul>
  <h3>Versión 6.5 (1 ene 2027)</h3>
  <ul><li>Cada vía separa la fecha del dato de la última vez que se vio en la lista del ECU 911. Antes, un dato de hace días o semanas podía aparecer como «de hoy» solo porque seguía publicado.</li>
  <li>Si el ECU 911 no cambia un dato desde hace más de una semana, la app avisa que puede estar desactualizado.</li></ul>
  <h3>Versión 6.4 (1 ene 2027)</h3>
  <ul><li>Cuando termina el último aviso de lluvia que tiene la app, Inicio, «Mi barrio», la voz y los mensajes de WhatsApp lo dicen, con un enlace al pronóstico del INAMHI. Antes el aviso desaparecía y podía parecer que no iba a llover.</li>
  <li>Si la app queda abierta, el semáforo y «Mi barrio» cambian a la hora en que empieza o termina un aviso.</li></ul>
  <h3>Versión 6.3 (31 dic 2026)</h3>
  <ul><li>«¿Qué hago si…?», en Inicio: pasos cortos para nueve casos (entra agua a la casa, carro atrapado, cable caído, serpiente, ahogado, agua segura, diarrea, fiebre y limpieza), con lo que no se debe hacer y sus fuentes de salud y emergencias. Funciona sin internet una vez cargada la app.</li>
  <li>El consejo de cortar la luz aclara que solo se hace con el piso y las manos secos.</li></ul>
  <h3>Versión 6.2 (31 dic 2026)</h3>
  <ul><li>«Necesito ayuda», en Inicio: arma lo que debe decir al 911 (dónde está, cuántos son, hasta dónde llega el agua) y un mensaje con su ubicación para enviar por SMS o WhatsApp. La app no avisa al 911: hay que llamar.</li>
  <li>«Los próximos 10 días» dice también hasta dónde podría llegar el río en el peor caso.</li>
  <li>Dos avisos seguidos de lluvia fuerte se leen como uno solo.</li></ul>
  <h3>Versión 6.1 (30 dic 2026)</h3>
  <ul><li>«Plan para esta noche»: cuando el INAMHI avisa de lluvias fuertes para la noche, Inicio muestra desde las 16h00 qué dejar listo antes de dormir, según su barrio, y permite enviarlo por WhatsApp.</li>
  <li>El aviso de lluvias dice si ya está vigente o cuánto falta para que empiece.</li>
  <li>«¿Dónde está mi albergue?» advierte que Google Maps no sabe qué calles tienen agua.</li></ul>
  <h3>Versión 6 (30 dic 2026)</h3>
  <ul><li>Inicio abre con un dibujo del río al nivel de hoy, que muestra qué partes de la ciudad se mojan primero, y el 911 está a la vista. Es un esquema, no está a escala.</li>
  <li>El mapa 3D tiene agua con ondas, techos con textura y sombras. De cerca, las paredes y los techos llevan el color de riesgo de la leyenda. Las texturas son ilustrativas.</li>
  <li>El panel del nivel ocupa menos espacio en el celular y su barra muestra los colores de cada etapa.</li></ul>
  <h3>Versión 5.5 (29 dic 2026)</h3><ul class="steps"><li>Tarjeta de emergencia de su barrio en una sola pantalla: cuándo salir, albergue, salida, teléfonos y su punto de encuentro. Guárdela como captura para tenerla sin internet.</li><li>El resumen dice de qué día es cuando todavía no hay una revisión de hoy.</li></ul><h3>Versión 5.4</h3><ul class="steps"><li>Cada vía dice de cuándo es su reporte. Una vía «habilitada» solo sale en verde si el reporte es de hoy; si es de otro día, la app pide confirmar con el 911.</li><li>En Salidas, primero va lo esencial y el reporte completo se abre aparte.</li><li>«Mi barrio», «¿Puedo salir ahora?», la voz y WhatsApp también dicen la fecha del reporte.</li></ul><h3>Versión 5.3</h3><ul class="steps"><li>Mientras hay un aviso de lluvias fuertes del INAMHI, «Mi barrio», las respuestas, la lectura en voz alta y los mensajes de WhatsApp aclaran que el modelo solo mira el río y que la lluvia puede anegar calles.</li><li>«Qué hacer hoy» agrega qué preparar antes de la lluvia.</li></ul><h3>Versión 5.2</h3><ul class="steps"><li>Botón «Escuchar» en Inicio: lee en voz alta la situación de hoy, su barrio y qué hacer.</li><li>«Qué hacer hoy» aparece en Inicio, según el semáforo y su barrio.</li><li>Un desborde del río Babahoyo se sigue avisando mientras figure en un reporte reciente de la Secretaría de Riesgos, aunque haya empezado hace varios días.</li><li>«Detalle de hoy» y el mensaje de WhatsApp usan la misma etapa que el semáforo.</li><li>El día de hoy se calcula con la hora de Ecuador también en la noche.</li></ul><h3>Versión 5.1</h3><ul class="steps"><li>El aviso de lluvias del INAMHI aparece en Inicio mientras está vigente.</li><li>Si usted simula otro nivel en el mapa, la app lo avisa en cada pantalla; «Mi barrio», «¿Puedo salir ahora?», «Detalle de hoy» y los mensajes de WhatsApp usan siempre el nivel de hoy.</li><li>Las lecturas de prensa se muestran aparte de los datos oficiales.</li></ul><h3>Versión 5</h3><ul class="steps"><li>Tarjeta «Mi barrio» con riesgo, albergue y salida, y mensaje para avisar a la familia.</li><li>Pronóstico de 10 días con el margen del modelo.</li><li>En celular, el mapa 3D se descarga solo al abrirlo.</li><li>Los albergues cerrados ya no se recomiendan y las vías sin reporte ya no aparecen como transitables.</li></ul>
  <h3>Modelo 3D</h3><p>22.083 edificios de Overture Maps (diciembre 2026), con su altura cuando existe o estimada por superficie. Terreno: Copernicus GLO-30 (resolución de 30 m). Ríos y vías: Overture Maps.</p>
  <h3>Cómo se estima el agua</h3><p class="note" style="border:0;margin:0 0 6px;padding:0"><b>Zona baja de dato incierto (versión 4):</b> el relieve de 30 m pone a un tercio de los edificios por debajo del nivel normal del río (6 m). Como con el río a 5,80 m (9 nov 2026) no hubo reportes de inundación, esos edificios se muestran en gris azulado y no se cuentan como mojados: pueden estar protegidos por bordes o rellenos que el modelo no ve. Con el río muy alto probablemente sí se anegan (en marzo de 2026 se reportó el 80 % de la ciudad bajo el agua).</p><p>Para cada edificio se calcula su altura sobre el río más cercano y se convierte a la regla de EMSABA. El modelo se calibró con tres hechos reportados: con 6,75 m el agua entra a El Salto y Barreiro; el 26 de noviembre de 2026, con 7,39 m, se afectaron San Pablo, Brisas del Río, El Mamey y la avenida Universitaria; en marzo de 2026, con 7,50 a 7,80 m y lluvia, se cubrió el 80 % de la ciudad. El centro consolidado tiene muros y bombeo, así que el modelo lo considera protegido hasta 7,80 m.</p>
  <h3>Límites</h3><ul class="steps"><li>El terreno de 30 m incluye techos y árboles; el error puede ser de 1 a 2 m en un punto, menor en promedios por sector.</li><li>No simula lluvia local ni fallas de bombeo: con lluvia fuerte, las calles se anegan aunque el río esté bajo.</li><li>Los nombres de sectores vienen de puntos de referencia; los límites son aproximados.</li></ul>
  <h3>Actualización en vivo</h3><p>El botón “Actualizar análisis ahora” pide a Claude buscar en la web los últimos reportes de EMSABA, el COE, la SNGR, INAMHI, ERFEN, MTOP y la prensa, y recalcula el índice, el nivel, las vías y el pico estimado. El resultado se guarda para todos los que abren la app.</p>
  <h3>Fuentes principales</h3><ul class="steps">
  <li>${link("https://www.elcomercio.com/actualidad/ecuador/babahoyo-se-inunda-aunque-no-llueva-sobre-ciudad/","El Comercio: umbrales de 6,50, 6,75, 7,10 y 7,40 m")}</li>
  <li>${link("https://www.radiopichincha.com/babahoyo-bajo-agua-inundaciones-emergencia-noviembre-2026/","Radio Pichincha: 7,39 m, sectores y albergues, 26 nov")}</li>
  <li>${link("https://www.eldiario.ec/ecuador/erfen-advierte-que-los-mayores-impactos-del-fenomeno-de-el-nino-en-ecuador-aun-podrian-estar-por-ocurrir-09122026/","ERFEN, 8 dic 2026")}</li>
  <li>${link("https://babahoyo.gob.ec/noticia/1162","Alcaldía de Babahoyo: albergues y 37 sitios previstos")}</li>
  <li>${link("https://www.gestionderiesgos.gob.ec/wp-content/uploads/2026/12/SitRep_No_147_Lluvias_29082026_al_15122026_15h30.pdf","SNGR: SitRep 147")}</li>
  <li>${link("https://alertasecuador.gob.ec/el_nino/wp-content/uploads/2026/08/Plan-de-accion-Nacional-El-Nino-signed-signed-signed-signed-signed-signed-signed-signed-signed-signed-1.pdf","SNGR: Plan de acción nacional ante El Niño")}</li>
  </ul>
  <div class="note">Hecho por Claude con apoyo de Astra (chatex.ai) para el área de TICS. Herramienta de apoyo; no reemplaza al COE ni a la SNGR.</div>`;
}
function renderHeader(){
  const c = String(S.alerta.color||"").toLowerCase();
  $("alertdot").style.background = ALERTC[c] || "#F2C14E";
  $("alerttxt").textContent = `Alerta ${S.alerta.color || "—"} · río ${fmt(S.nivel_rio.valor_m)} m`;
  $("updpill").textContent = "Actualizado: " + new Date(S.fecha_consulta).toLocaleString("es-EC",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
}
function renderAll(){ renderHeader(); renderAhora(); renderSectores(); renderSalidas(); renderAlbergues(); renderFechas(); renderFuentes(); window.BBH?.onData?.(); }

// ---------- Nivel ----------
function setTicks(){
  $("ticks").innerHTML = TH.map(t=>`<span style="left:${(t.v-6)/3*100}%" title="${esc(t.t)}">${fmt(t.v)}</span>`).join("");
}
const DRY = ["match",["get","r"],0,["interpolate",["linear"],["get","v"],-1,"#848C86",1,"#9AA49E"],1,["interpolate",["linear"],["get","v"],-1,"#A9A79B",1,"#C7C5B5"],2,["interpolate",["linear"],["get","v"],-1,"#969186",1,"#B0AB9E"],3,["interpolate",["linear"],["get","v"],-1,"#7F4E3B",1,"#955C45"],4,["interpolate",["linear"],["get","v"],-1,"#43656A",1,"#4F777C"],5,["interpolate",["linear"],["get","v"],-1,"#904E3F",1,"#A85C4B"],"#A39E92"];
const MEAN = [
  [7.8, "Como en marzo de 2026: gran parte de la ciudad bajo el agua. Evacúe hacia un albergue o fuera de la ciudad por una salida habilitada."],
  [7.4, "Peligro: el agua entra en viviendas de muchos barrios bajos. Suba documentos y medicinas, y prepárese para salir."],
  [7.1, "Alerta: calles bajas con agua a la rodilla en sectores ribereños. No cruce en moto ni en auto pequeño."],
  [6.75, "El agua entra en casas de El Salto y Barreiro y en calles cerca del malecón. Eleve muebles y electrodomésticos."],
  [6.5, "Primeras calles bajas con agua junto a los ríos. Evite las orillas y esté atento a los avisos."],
  [-1, "El río está dentro de su cauce en casi toda la ciudad."]];
function pintarEdificios(){
  const c = ["case",["<",["get","u"],LOW],LOWC,["<",["get","u"],level],["interpolate",["linear"],["-",level,["get","u"]],0,"#DDB352",0.3,"#D8743A",0.8,"#C44A5C"],DRY], f = window.BBH?.colorEdificios;
  map.setPaintProperty("bld","fill-extrusion-color", f ? f(c, level) : c);
}
function applyLevel(L){
  level = L; try { window.BBH?.onLevel?.(L); } catch(e) {} $("lvlv").textContent = fmt(L)+" m"; $("lvlstat").textContent = "Etapa: "+stageName(L); const sim = window.BBH?.est && Math.abs(L-window.BBH.hoyH?.()) > 0.03; $("lvlkind").textContent = sim ? "Simulación" : {oficial:"Última lectura oficial",prensa:"Última cifra de prensa"}[window.BBH?.hoySrc?.()] || "Hoy, estimado"; $("lvlkind").classList.toggle("on", !!sim);
  const n = uArr.filter(u=>u<L).length;
  $("lvlsum").textContent = `${n.toLocaleString("es-EC")} edificios con agua (${Math.round(n/bTotal*100)} %), más ${lowN.toLocaleString("es-EC")} en zona baja de dato incierto. Desliza para simular otro nivel.`;
  $("lvlmean").innerHTML = "<b>Qué significa:</b> " + esc(MEAN.find(m=>L>=m[0])[1]);
  if (map && map.getLayer("bld")) {
    pintarEdificios(); window.BBH?.mapa3d?.nivel(L);
    const st = Math.round(Math.min(9,Math.max(6,L))*4)/4;
    map.setFilter("flood", ["==",["get","L"],st]); if (map.getLayer("floodl")) map.setFilter("floodl", ["==",["get","L"],st]);
  }
}
function updateRoutes(){
  if (!map || !map.getSource("rutas")) return;
  map.getSource("rutas").setData({type:"FeatureCollection",features:D.rutas.map(r=>({type:"Feature",properties:{c:routeStatus(r).c},geometry:{type:"LineString",coordinates:r.coords}}))});
}
let lvlT;
$("level").addEventListener("input", e => { markSim(+e.target.value); applyLevel(+e.target.value); clearTimeout(lvlT); lvlT = setTimeout(()=>{renderAhora();renderSectores();renderSalidas();renderAlbergues();},120); });
$("q").addEventListener("input", renderSectores);
document.querySelectorAll("nav.tabs button").forEach(b=>b.addEventListener("click",()=>{ if (b.dataset.v === "ahora") loadImgs();
  document.querySelectorAll("nav.tabs button").forEach(x=>x.setAttribute("aria-selected", x===b));
  document.querySelectorAll(".view").forEach(v=>v.hidden = v.id !== "v-"+b.dataset.v);
}));
$("seclist").addEventListener("click", e=>{ const li=e.target.closest("[data-id]"); if(!li) return; const s=D.sect.find(x=>x.id==li.dataset.id); selSector=s; renderSecDetail(s); $("v-sectores").scrollTop=0; map?.flyTo({center:[s.lon,s.lat],zoom:15.5,pitch:60}); });
$("v-albergues").addEventListener("click", e=>{ const it=e.target.closest("[data-a]"); if(!it||e.target.closest("a")) return; const a=D.lug.albergues[+it.dataset.a]; map?.flyTo({center:[a.lon,a.lat],zoom:16.5,pitch:60}); });
$("v-salidas").addEventListener("click", e=>{ const it=e.target.closest("[data-r]"); if(!it||e.target.closest("a,summary")) return; const r=D.rutas.find(x=>x.id===it.dataset.r); const c=r.coords; const b=c.reduce((bb,p)=>[[Math.min(bb[0][0],p[0]),Math.min(bb[0][1],p[1])],[Math.max(bb[1][0],p[0]),Math.max(bb[1][1],p[1])]],[[180,90],[-180,-90]]); map?.fitBounds(b,{padding:60,pitch:30}); });

// ---------- Mapa ----------
let openGate; const mqM = matchMedia("(max-width:900px)");
const mapGate = mqM.matches ? new Promise(r => { openGate = r; mqM.addEventListener("change", e => { if (!e.matches) r(); }); }) : Promise.resolve();
function decodeC(j, closed, nProps, props){ // formato compacto de tools/compactar.py
  const [ox, oy] = j.o;
  return {type:"FeatureCollection", features:j.f.map(a => { let x=0, y=0; const c=[];
    for (let i=nProps; i<a.length; i+=2) { x+=a[i]; y+=a[i+1]; c.push([ox+x/1e5, oy+y/1e5]); }
    if (closed) c.push(c[0]);
    return {type:"Feature", properties:props(a), geometry: closed ? {type:"Polygon",coordinates:[c]} : {type:"LineString",coordinates:c}}; })};
}
async function initMap(){
  // 1) Lo liviano primero: los paneles (semáforo, barrios, salidas, albergues) funcionan antes de que llegue el 3D.
  const [sect, rutas, lug, res] = await Promise.all([getJSON("data/sectores.json","Sectores"), getJSON("data/rutas.json","Rutas"), getJSON("data/lugares.json","Lugares"), getJSON("data/resumen.json","Resumen")]);
  D = {sect, rutas, lug}; bTotal = res.total; uArr = res.ua; lowN = res.low;
  setTicks(); renderAll(); applyLevel(level); window.BBH?.onData?.();
  // 2) El modelo 3D y las capas del mapa. En celular esperan a que la persona abra el mapa (ahorra datos).
  await mapGate;
  const [bc, fl, rios, vc] = await Promise.all([
    getJSON("data/edificios_c.json","Edificios 3D"), getJSON("data/inundacion.json","Zona anegada"), getJSON("data/rios.json","Ríos"), getJSON("data/vias_c.json","Vías")]);
  let bk = 0; const bld = decodeC(bc, true, 6, a => ({h:a[0]/10, s:a[1], u:a[2]/100, r:a[3], v:a[4]/10, p:a[5], k:bk++}));
  const vias = decodeC(vc, false, 1, a => ({c:vc.c[a[0]]}));
  if (!window.maplibregl) { $("load").textContent = "No se pudo cargar el visor 3D. Revisa tu conexión y recarga."; return; }
  map = new maplibregl.Map({ container:"map", center:[-79.528,-1.802], zoom:13.6, pitch:55, bearing:-20, antialias:true,
    style:{version:8, sources:{}, layers:[{id:"bg",type:"background",paint:{"background-color":"#315C4A"}}]}, attributionControl:false });
  map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),"top-right");
  map.addControl(new maplibregl.AttributionControl({compact:mqM.matches||undefined, customAttribution:"Overture Maps · © colaboradores de OpenStreetMap · Copernicus DEM · ERFEN · SNGR"}), mqM.matches?"top-right":"bottom-right");
  map.on("load", async () => {
    try { map.setSky({"sky-color":"#91A9AA","horizon-color":"#B7C3BE","fog-color":"#C7D0CA","sky-horizon-blend":0.6,"horizon-fog-blend":0.7,"fog-ground-blend":0.85,"atmosphere-blend":0.8}); } catch(e) {}
    try { map.setLight({anchor:"map",position:[1.3,250,35],color:"#FFE3C2",intensity:0.45}); } catch(e) {}
    if ($("base").value !== "claro") await addRaster("sat25", true);
    map.addSource("flood",{type:"geojson",data:fl});
    map.addLayer({id:"flood",type:"fill",source:"flood",paint:{"fill-color":"#3F7F86","fill-opacity":0.52}});
    map.addLayer({id:"floodl",type:"line",source:"flood",paint:{"line-color":"#81715B","line-width":["interpolate",["linear"],["zoom"],12,1,16,4],"line-blur":["interpolate",["linear"],["zoom"],12,1,16,4],"line-opacity":0.7,"line-dasharray":[3,2]}});
    map.addSource("rios",{type:"geojson",data:rios});
    map.addLayer({id:"rios",type:"fill",source:"rios",filter:["==",["geometry-type"],"Polygon"],paint:{"fill-color":"#527A78"}});
    map.addLayer({id:"riosl",type:"line",source:"rios",filter:["==",["geometry-type"],"LineString"],paint:{"line-color":"#527A78","line-width":2}});
    map.addSource("vias",{type:"geojson",data:vias});
    map.addLayer({id:"vias",type:"line",source:"vias",paint:{"line-color":"#f4f1e8","line-opacity":0.75,"line-width":["match",["get","c"],["trunk","motorway"],3,["primary","secondary"],2,0.7]}});
    map.addSource("rutas",{type:"geojson",data:{type:"FeatureCollection",features:[]}});
    map.addLayer({id:"rutas",type:"line",source:"rutas",paint:{"line-color":["get","c"],"line-width":5,"line-opacity":0.9}});
    map.addSource("bld",{type:"geojson",data:bld});
    map.addLayer({id:"bld",type:"fill-extrusion",source:"bld",paint:{"fill-extrusion-color":DRY,"fill-extrusion-height":["get","h"],"fill-extrusion-opacity":0.92}});
    applyLevel(level); updateRoutes();
    lug.albergues.forEach(a=>{ const el=document.createElement("div"); el.className="mk alb"; const pop=new maplibregl.Popup({offset:14});
      new maplibregl.Marker({element:el}).setLngLat([a.lon,a.lat]).setPopup(pop).addTo(map); albMk.push({a,el,pop}); });
    markAlb();
    rutas.forEach(r=>{ const c=r.coords[r.coords.length-1]; const el=document.createElement("div"); el.className="mk exit"; el.textContent="Salida "+r.id; el.title=r.name;
      new maplibregl.Marker({element:el}).setLngLat(c).setPopup(new maplibregl.Popup({offset:14}).setText(r.name)).addTo(map); });
    map.on("click","bld", e => { const p=e.features[0].properties; const dpt=level-p.u;
      if (p.u < LOW) { new maplibregl.Popup().setLngLat(e.lngLat).setText("Zona baja, dato incierto: el relieve de 30 m pone este edificio bajo el nivel normal del río, pero con el río a 5,80 m no hubo reportes de inundación. Puede estar protegido por bordes o rellenos que el modelo no ve. Confirme con el Municipio.").addTo(map); return; }
      new maplibregl.Popup().setLngLat(e.lngLat).setText(dpt>0?`Con el río a ${fmt(level)} m: agua aprox. ${Math.round(dpt*100)} cm. Empieza a mojarse con ${fmt(p.u)} m.`:`Seco con el río a ${fmt(level)} m. Se mojaría con ${p.u>9?"más de 9":fmt(p.u)} m.`).addTo(map); });
    map.on("mouseenter","bld",()=>map.getCanvas().style.cursor="pointer"); map.on("mouseleave","bld",()=>map.getCanvas().style.cursor="");
    $("load").remove(); if (mqM.matches) document.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
    window.BBH?.mapReady?.(map);
  });
}

// Capas de imagen que se cargan solo cuando se piden (ahorra datos en celulares)
const RBB = [[-79.575,-1.75],[-79.48,-1.75],[-79.48,-1.86],[-79.575,-1.86]];
const RASTER = { sat25:["satelite_jun2025.jpg",{"raster-opacity":1,"raster-saturation":-0.1}], sat26:["satelite_dic2026.jpg",{"raster-opacity":1,"raster-saturation":-0.1}], terr:["terreno.jpg",{"raster-opacity":0.85}], obs:["agua_8dic2026.png",{"raster-opacity":0.85}] };
const rasterP = {};
function addRaster(id, visible){
  if (!map) return Promise.resolve();
  return rasterP[id] ||= fetch("data/"+RASTER[id][0]).then(r=>r.blob()).then(b=>{
    map.addSource(id,{type:"image",url:URL.createObjectURL(b),coordinates:RBB});
    const before = id === "obs" ? (map.getLayer("flood") ? "flood" : undefined) : (map.getLayer("obs") ? "obs" : map.getLayer("flood") ? "flood" : undefined);
    map.addLayer({id,type:"raster",source:id,paint:RASTER[id][1],layout:{visibility:visible?"visible":"none"}}, before);
  }).catch(()=>{});
}

// ---------- Actualización en vivo ----------
const PROMPT = () => `Eres el analista de una app pública de contingencia ante inundaciones para Babahoyo (provincia de Los Ríos, Ecuador) durante El Niño 2026-2027. Hoy es ${new Date().toLocaleDateString("es-EC",{day:"numeric",month:"long",year:"numeric"})}. Busca en la web los datos MÁS RECIENTES, priorizando fuentes oficiales: EMSABA EP y Alcaldía de Babahoyo (nivel del río Babahoyo en metros de su regla), COE cantonal y provincial, Secretaría Nacional de Gestión de Riesgos (alertas y SitRep), INAMHI (pronóstico de lluvia de las próximas 72 horas para Los Ríos), ERFEN e INOCAR (estado de El Niño y aguajes), MTOP y ECU 911 (estado de vías), y prensa ecuatoriana (El Universo, El Comercio, Primicias, Expreso, La Hora Los Ríos, Radio Pichincha). No inventes: si un dato no aparece, usa null o "desconocido". Umbrales de referencia: 7,10 m peligro, 7,40 m referencia municipal. Las salidas son: "sur" (Troncal hacia Jujan y Guayaquil), "sureste" (vía a Mata de Cacao), "norte" (hacia Ventanas y Quevedo), "este" (vía a Montalvo, Guaranda, Ambato), "noroeste" (vía rural hacia Baba y Vinces).
Responde SOLO con un objeto JSON con esta forma exacta:
{"nivel_rio":{"valor_m":number|null,"fecha":"AAAA-MM-DD HH:MM","fuente":string,"url":string},"tendencia":"sube"|"estable"|"baja"|"desconocida","alerta":{"color":"verde"|"amarilla"|"naranja"|"roja","ambito":string,"fuente":string,"url":string},"lluvia_72h_mm":{"valor":number|null,"fuente":string},"enso":{"fase":string,"resumen":string,"url":string},"marea":{"aguaje_desde":"AAAA-MM-DD","aguaje_hasta":"AAAA-MM-DD"},"pico_estimado":{"desde":"AAAA-MM-DD","hasta":"AAAA-MM-DD","razon":string},"vias":[{"id":"sur"|"sureste"|"norte"|"este"|"noroeste","estado":"habilitada"|"restringida"|"cerrada"|"desconocido","detalle":string,"url":string}],"albergues":[{"nombre":string,"estado":string,"url":string}],"noticias":[{"titulo":string,"fecha":"AAAA-MM-DD","medio":string,"url":string}],"resumen":string}
En "lluvia_72h_mm.fuente", cada aviso dice cuándo empieza y cuándo termina: "desde las 19h00 del viernes 1 hasta las 07h00 del sábado 2 de enero", o, si la fuente no da la hora, "desde la noche del viernes 1 hasta la madrugada del sábado 2 de enero"; no invente horas. En "detalle" de cada vía, la primera frase dice el estado y la fecha y hora del reporte con esta forma: "28 de diciembre, 11h00". Esa fecha es la del dato, no la de su consulta; si el dato es anterior y sigue publicado, agregue como segunda frase "Seguía en la lista del ECU 911 el 1 de enero, 12h20" con la fecha de la consulta. En "albergues", el "estado" empieza por "CERRADO" si está cerrado, o contiene la palabra "abierto" si está abierto, con la fecha del reporte. "resumen" en 2 o 3 frases simples para la ciudadanía. Máximo 6 noticias, todas de los últimos 10 días si existen.`;
function mergeLive(j){
  const o = structuredClone(S);
  o.fecha_consulta = new Date().toISOString();
  if (j?.nivel_rio?.valor_m != null && j.nivel_rio.valor_m > 3 && j.nivel_rio.valor_m < 12) o.nivel_rio = j.nivel_rio;
  for (const k of ["tendencia","alerta","lluvia_72h_mm","enso","marea","pico_estimado","resumen"]) if (j?.[k] != null) o[k] = j[k];
  if (Array.isArray(j?.vias) && j.vias.length) o.vias = j.vias;
  if (Array.isArray(j?.albergues)) o.albergues = j.albergues;
  if (Array.isArray(j?.noticias) && j.noticias.length) o.noticias = j.noticias.slice(0,6);
  return o;
}
// Botón «Actualizar análisis»: la búsqueda rápida puede traer menos que la revisión programada. Solo entra lo que sea más nuevo; nada se pierde.
const CLAVES = ["nivel_rio","tendencia","alerta","lluvia_72h_mm","enso","marea","pico_estimado","vias","albergues","noticias","resumen"];
const masNuevo = (a, b) => { const x = repEdad(a), y = repEdad(b); if (!x) return false; if (!y) return true;
  return x.dias !== y.dias ? x.dias < y.dias : (x.hora ? x.hora.padStart(5,"0") : "") > (y.hora ? y.hora.padStart(5,"0") : ""); };
const GENERICO = /^(albergue|temporal|unidad|educativa|escuela|recinto|iglesia|catequesis|coliseo|babahoyo|pimocha|futbol|refugio|municipal|centro|barrio)$/;
const palabras = n => String(n||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/z/g,"s").split(/[^a-z0-9]+/).filter(w => w.length > 4 && !GENERICO.test(w));
function fusionar(j){
  const o = structuredClone(S), h = (Date.now() - new Date(S.fecha_consulta)) / 36e5; let n = 0;
  const vm = j?.nivel_rio?.valor_m, nivel = vm > 3 && vm < 12 && String(j.nivel_rio.fecha||"").slice(0,10) > String(S.nivel_rio?.fecha||"").slice(0,10);
  if (nivel) { o.nivel_rio = j.nivel_rio; n++; }
  const base = nivel || !(h < 14); // textos generales: los nuevos entran solo si hay otra lectura del río o la última revisión ya es vieja
  if (base) { for (const k of ["tendencia","alerta","lluvia_72h_mm","enso","marea","pico_estimado","resumen"]) if (j?.[k] != null) o[k] = j[k]; o.fecha_consulta = new Date().toISOString(); n++; }
  for (const v of Array.isArray(j?.vias) ? j.vias : []) { const i = (o.vias||[]).findIndex(x => x.id === v.id);
    if (i >= 0 && v.estado && v.estado !== "desconocido" && masNuevo(v.detalle, o.vias[i].detalle)) { o.vias[i] = v; n++; } }
  for (const a of Array.isArray(j?.albergues) ? j.albergues : []) {
    if (!/^\s*cerrad|(^|[ ,])abiert[oa]\b/i.test(a?.estado||"")) continue; // sin decir abierto o cerrado no sirve para recomendar
    const w = palabras(a.nombre), x = (o.albergues||[]).find(b => b.nombre === a.nombre || palabras(b.nombre).some(p => w.includes(p)));
    if (x) { if (masNuevo(a.estado, x.estado)) { x.estado = a.estado; x.url = a.url; n++; } }
    else if (a.nombre && repEdad(a.estado)) { (o.albergues ||= []).push(a); n++; } }
  const urls = new Set((o.noticias||[]).map(x => x.url)), nu = (Array.isArray(j?.noticias) ? j.noticias : []).filter(x => x?.url && x.titulo && !urls.has(x.url));
  if (nu.length) { const fijas = (o.noticias||[]).filter(x => /inamhi/i.test(x.titulo)), otras = (o.noticias||[]).filter(x => !fijas.includes(x)).concat(nu).sort((a,b) => String(b.fecha).localeCompare(String(a.fecha)));
    const l = fijas.concat(otras).slice(0,6).sort((a,b) => String(b.fecha).localeCompare(String(a.fecha))); if (l.some(x => nu.includes(x))) n++; o.noticias = l; }
  return { o, n };
}
let db = null;
async function initLive(){
  // Copia estática del último análisis: la ven también quienes abren la app sin sesión de Claude (sin base de datos).
  try { const e = await fetch("data/estado.json").then(r=>r.ok?r.json():null);
    if (e?.json && (!db || !S._live)) { S = mergeLive(JSON.parse(e.json)); S.fecha_consulta = e.at || S.fecha_consulta; syncLevel(); if (D.sect) renderAll(); } } catch(e) {}
  try {
    db = await claude.use("db");
    if (db) {
      db.doc("estado/actual").onSnapshot(snap => {
        if (snap.exists) { const d = snap.data(); if (d?.json) { try { S = mergeLive(JSON.parse(d.json)); S._live = true; S.fecha_consulta = d.at || S.fecha_consulta; syncLevel(); if (D.sect) renderAll(); } catch(e){} } }
      }, ()=>{});
    }
  } catch(e) { db = null; }
  let sample = null;
  try { sample = await claude.use("sample"); } catch(e) {}
  if (!sample) return;
  const btn = $("refresh"); btn.hidden = false;
  btn.addEventListener("click", async () => {
    btn.disabled = true; btn.textContent = "Buscando en fuentes oficiales…";
    try {
      const lim = await sample.limits?.().catch(()=>({}));
      const j = await sample.json(PROMPT(), {webSearch: !!lim?.webSearch, modelTier:"default"});
      const { o, n } = fusionar(j); S = o; syncLevel(); renderAll();
      if (db && n) { try { await db.doc("estado/actual").set({json: JSON.stringify(Object.fromEntries(CLAVES.filter(k => S[k] != null).map(k => [k, S[k]]))), at: S.fecha_consulta}); } catch(e){} }
      btn.textContent = n ? "Listo: hay datos nuevos" : "Listo: no hay datos más nuevos";
    } catch(e) {
      btn.textContent = e?.code === "rate_limited" ? "Límite alcanzado, intenta más tarde" : "No se pudo actualizar";
    }
    setTimeout(()=>{ btn.disabled=false; btn.textContent="Actualizar análisis ahora"; }, 4000);
  });
}
window.BBH = Object.defineProperties(window.BBH||{}, Object.getOwnPropertyDescriptors({ pintarEdificios, albLive, albClosed, albOpen, openGate(){ openGate?.(); }, get map(){return map;}, get S(){return S;}, get level(){return level;}, get D(){return D;}, get uArr(){return uArr;}, get lowN(){return lowN;}, LOW,
  get sim(){return userSim;}, setLevel(L){ markSim(L); level=L; $("level").value=L; applyLevel(L); if (D.sect) { renderAhora(); renderSectores(); renderSalidas(); renderAlbergues(); } },
  rerender(){ if (D.sect) { renderAhora(); renderFechas(); } window.BBH?.onRerender?.(); }, wet(L){ return uArr.filter(u=>u<L).length; }, get total(){return bTotal;}, fmt, esc, link, fdate, $, TH, stageName,
  routeStatus, repEdad, edadVia, detalleVia, sectorPct, dist, ACTIONS, MEAN, ALERTC, danger, renderSecDetail, get IMGS(){return IMGS;} }));
$("base").addEventListener("change", async e => { if(!map || e.target.value==="claro") return; await addRaster(e.target.value, false); for (const id of ["sat25","sat26","terr"]) map.getLayer(id) && map.setLayoutProperty(id,"visibility",id===e.target.value?"visible":"none"); });
$("obs").addEventListener("change", async e => { if(!map) return; await addRaster("obs", false); map.getLayer("obs") && map.setLayoutProperty("obs","visibility",e.target.checked?"visible":"none"); });
$("mod").addEventListener("change", e => map?.getLayer("flood") && map.setLayoutProperty("flood","visibility",e.target.checked?"visible":"none"));
initMap().catch(e => { const h = `<p class="err">No se pudieron cargar los datos (${esc(e.message)}). Revise su conexión y recargue la página. Emergencias: 911.</p>`; if ($("load")) $("load").innerHTML = h; if (!D.sect) $("v-inicio").innerHTML = h; });
initLive();
}
