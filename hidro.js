{
// ---------- Ríos, crecidas aguas arriba e historia (versión 2) ----------
const B = window.BBH;
const { $, esc, fmt, fdate, link } = B;
let C = null, est = null;
const H = 3600e3;
const today0 = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const iso = d => d.toLocaleDateString("en-CA", {timeZone:"America/Guayaquil"}); // AAAA-MM-DD, siempre hora de Ecuador
const stageOf = Q => C.modelo_nivel.H0 + C.modelo_nivel.K * Math.log(Q / C.modelo_nivel.Q0);
const hhmm = d => d.toLocaleString("es-EC",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const NAME = { quevedo:"Quevedo", ventanas:"Ventanas", puebloviejo:"Puebloviejo", babahoyo:"Babahoyo", vinces:"Vinces", catarama:"Catarama", montalvo:"Montalvo", vinces_bajo:"Confluencia sur" };
const LOCAL = { catarama:"Barrios junto al río Catarama: La Puntilla, Av. Universitaria y el lado este del centro.", montalvo:"Río San Pablo: Barreiro, Malecón de Barreiro, El Salto y la vía a Montalvo." };
const ratioCol = r => r>=1 ? "#D9475C" : r>=0.9 ? "#F07832" : r>=0.75 ? "#F2C14E" : "#2F9E72";

function computeEst(){
  const t = iso(new Date()); let i = C.dias.indexOf(t);
  if (i < 0) i = C.dias.findIndex(d => d > t) - 1;
  if (i < 0) i = C.dias.length - 1;
  const q = C.est.babahoyo.qs || C.est.babahoyo.q; let pk = i;
  for (let j = i; j < Math.min(q.length, i + 11); j++) if (q[j] > q[pk]) pk = j;
  est = { dia: C.dias[i], i, q: q[i], h: stageOf(q[i]), u: C.modelo_nivel.incert_m, pico: { dia: C.dias[pk], h: stageOf(q[pk]) }, aguaje: aguajeEn(C.dias[i]) || aguajeProx(C.dias[i]) };
  B.est = est; B.C = C;
}

const aguajeEn = d => (C.aguajes||[]).find(a => d >= a[0] && d <= a[1]);
const aguajeProx = d => (C.aguajes||[]).find(a => a[0] >= d);
function alerts(){
  const out = [], i0 = Math.max(1, est.i);
  for (const t of C.tributarios) {
    if (["Caracol","San Juan","Baba","Mocache"].includes(t.ciudad)) continue;
    const q = C.est[t.estacion]?.q; if (!q) continue;
    for (let j = i0; j < Math.min(q.length, est.i + 15); j++) {
      if (q[j] == null || q[j-1] == null) continue;
      const r = q[j] / q[j-1] - 1;
      if (r < 0.08) continue;
      const base = new Date(C.dias[j] + "T12:00:00");
      const a = new Date(+base + t.h_min * H), b = new Date(+base + t.h_max * H);
      const dh = t.share ? C.modelo_nivel.K * Math.log(1 + t.share * r) : null;
      out.push({ t, j, r, a, b, dh, q: q[j] });
    }
  }
  return out.sort((x,y)=>x.a-y.a).slice(0, 12);
}

function chart(){
  const s0 = Math.max(0, est.i - 10), dias = C.dias.slice(s0);
  const n = dias.length, W = 640, Hh = 230, L = 42, R = 10, T = 12, Bt = 28;
  const hs = (C.est.babahoyo.qs || C.est.babahoyo.q).slice(s0).map(q => q ? stageOf(q) : null);
  const ag = dias.map(d => aguajeEn(d) ? C.modelo_nivel.aguaje_m || 0 : 0);
  const lo = 5, hi = 8.6, x = i => L + i * (W - L - R) / (n - 1), y = v => T + (hi - Math.max(lo, Math.min(hi, v))) * (Hh - T - Bt) / (hi - lo);
  const u = C.modelo_nivel.incert_m;
  const band = hs.map((v,i)=>`${x(i)},${y(v+u+ag[i])}`).join(" ") + " " + hs.map((v,i)=>[i,v]).reverse().map(([i,v])=>`${x(i)},${y(v-u)}`).join(" ");
  const line = hs.map((v,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const ths = B.TH.map(t=>`<line x1="${L}" x2="${W-R}" y1="${y(t.v)}" y2="${y(t.v)}" stroke="${t.v>=7.4?"#D9475C":t.v>=7.1?"#F07832":"#F2C14E"}" stroke-dasharray="4 4" stroke-width="1"/><text x="${W-R-2}" y="${y(t.v)-3}" text-anchor="end" font-size="10" fill="currentColor" opacity=".7">${fmt(t.v)} m</text>`).join("");
  const agr = dias.map((d,i)=> ag[i] ? `<rect x="${x(i)-(W-L-R)/(n-1)/2}" y="${T}" width="${(W-L-R)/(n-1)}" height="${Hh-T-Bt}" fill="#E85D91" opacity=".08"/>` : "").join("");
  const ticks = dias.map((d,i)=> i%7===0 ? `<text x="${x(i)}" y="${Hh-8}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".7">${new Date(d+"T12:00:00").toLocaleDateString("es-EC",{day:"numeric",month:"short"})}</text>` : "").join("");
  const yt = [5,6,7,8].map(v=>`<text x="${L-6}" y="${y(v)+3}" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">${v} m</text>`).join("");
  return `<svg class="ch" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Nivel estimado del río Babahoyo por día, con banda de incertidumbre y umbrales">
    ${agr}<polygon points="${band}" fill="#3F7F86" opacity=".18"/>${ths}${(C.modelo_nivel.validacion||[]).map(([d,h])=>{const j=dias.indexOf(d);return j<0?"":`<circle cx="${x(j)}" cy="${y(h)}" r="3.5" fill="#fff" stroke="#09283D" stroke-width="1.5"/>`}).join("")}
    <path d="${line}" fill="none" stroke="#3F7F86" stroke-width="2.5"/>
    <line x1="${x(est.i-s0)}" x2="${x(est.i-s0)}" y1="${T}" y2="${Hh-Bt}" stroke="#E85D91" stroke-width="1.5"/><text x="${x(est.i-s0)+4}" y="${T+10}" font-size="10" fill="#E85D91">hoy</text>
    ${ticks}${yt}</svg>`;
}

function renderRios(){
  const st = Object.entries(C.est).filter(([k])=>k!=="vinces_bajo").sort((a,b)=>b[1].ratio-a[1].ratio);
  const al = alerts();
  const trs = C.tributarios;
  $("v-rios").innerHTML = `
  <h2>Ríos y crecidas que llegan a Babahoyo</h2>
  <p class="mute">Babahoyo nace de la unión del río <b>San Pablo</b> (viene de Montalvo y Las Juntas) y el río <b>Catarama</b> (viene de Ventanas, Zapotal y Caracol). El <b>Puebloviejo</b> se une bajo la ciudad y el <b>Vinces</b> (que recibe al Quevedo y al embalse Baba) se junta aguas abajo: no empuja agua hacia la ciudad, pero la represa y frena la salida.</p>

  <h3>¿Qué río está más cerca de desbordarse?</h3>
  <p class="mute">Caudal máximo previsto en los próximos 10 días frente al caudal que solo se supera 1 de cada 100 días (2000–2026). 100 % o más es una crecida extrema.</p>
  ${st.map(([k,s])=>`<div style="display:grid;grid-template-columns:minmax(0,10em) minmax(0,1fr) 3.5em;gap:8px;align-items:center;margin:5px 0"><span>${esc(s.nombre)}</span><div class="bar"><i style="width:${Math.min(100,s.ratio*100)}%;background:${ratioCol(s.ratio)}"></i></div><b>${Math.round(s.ratio*100)} %</b></div>`).join("")}
  <p class="mute">Compáralo con el último reporte de la Secretaría de Gestión de Riesgos (${esc(C.sngr_corte||"14 dic 2026")}). El 14 de diciembre el San Pablo y el Catarama ya estaban desbordados, igual que marca el ranking.</p>
  <table class="t"><tr><th>Río</th><th>Lugar</th><th>Estado</th><th>Desde</th></tr>
  ${C.sngr_14dic.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td><span class="tag" style="background:${r[2]==="Desbordado"?"#D9475C":"#F07832"}">${esc(r[2])}</span></td><td>${esc(r[3])}</td></tr>`).join("")}</table>
  <p class="mute">${link(C.sngr_url||"https://www.teleamazonas.com/uploads/files/2026/12/14/Reporte-de-estado-de-cuerpos-hidricos-92-1-.pdf","SNGR, reporte de cuerpos hídricos, corte "+(C.sngr_corte||"14 dic 2026 07h03"))} <span class="chip v">verificado</span></p>

  <h3>Nivel previsto del río en Babahoyo</h3>
  <p class="mute">Línea: nivel estimado con el caudal de GloFAS (Copernicus). Banda: error probable de ± ${fmt(C.modelo_nivel.incert_m,1)} m, que sube ${fmt(C.modelo_nivel.aguaje_m||0,1)} m más en los días de aguaje (franjas rosadas). Puntos blancos: lecturas reales de EMSABA. Más allá de 10 días el pronóstico es poco confiable.</p>
  ${chart()}
  <p>Hoy: <b>${fmt(est.h)} m ± ${fmt(est.u,1)}</b>.${est.aguaje ? ` Aguaje del ${fdate(est.aguaje[0])} al ${fdate(est.aguaje[1])}: la marea alta frena la salida del río y puede sumar hasta ${fmt(C.modelo_nivel.aguaje_m||0,1)} m.` : ""} Máximo de los próximos 10 días: <b>${fmt(est.pico.h)} m</b> el ${fdate(est.pico.dia)}. <button id="usarest" style="min-height:36px;background:var(--line);color:var(--ink)">Ver ese nivel en el mapa 3D</button></p>

  <details><summary class="mute" style="cursor:pointer">Comparar el modelo con las lecturas reales</summary>
  <table class="t"><tr><th>Fecha</th><th>EMSABA</th><th>Modelo</th></tr>${(C.modelo_nivel.validacion||[]).map(([d,h])=>{const j=C.dias.indexOf(d);const qq=(C.est.babahoyo.qs||[])[j];return `<tr><td>${fdate(d)}</td><td>${fmt(h)} m</td><td>${qq?fmt(stageOf(qq))+" m":"—"}</td></tr>`}).join("")}</table>
  <p class="mute">Lecturas del 4, 6, 10 y 14 de diciembre: EMSABA vía Radio Libre 93.9 FM, encontradas por Astra <span class="chip p">por confirmar</span>. 9 nov: El Universo. 26 nov: Radio Pichincha. 2 dic: La Hora y Extra.</p></details>
  <h3>Avisos automáticos: crecidas aguas arriba</h3>
  <p class="mute">Cuando el pronóstico muestra que un río de arriba sube más de 8 % en un día, se calcula cuándo llega esa agua a Babahoyo y cuánto subiría aquí.</p>
  ${al.length ? `<ul class="clean">${al.map(x=>`<li class="item" style="cursor:default"><div class="t">${esc(x.t.ciudad)}, ${fdate(C.dias[x.j])}: el ${esc(x.t.rio)} sube ${Math.round(x.r*100)} %</div>
     <div>Llega a Babahoyo entre <b>${esc(hhmm(x.a))}</b> y <b>${esc(hhmm(x.b))}</b>${x.dh!=null?`; el río aquí subiría unos <b>${Math.round(x.dh*100)} cm</b>`:""}.</div>
     ${x.dh==null?`<div class="mute">${esc(LOCAL[x.t.estacion]||"")}</div>`:""}${x.t.rol==="remanso aguas abajo"?`<div class="mute">Efecto indirecto: frena la salida del río (remanso).</div>`:""}</li>`).join("")}</ul>` : `<p>No hay subidas fuertes previstas en los ríos de arriba para los próximos 14 días.</p>`}

  <h3>Calculadora: “si sube en tal ciudad, ¿cuándo y cuánto sube aquí?”</h3>
  <div class="sim">
    <label>Ciudad aguas arriba<select id="simc">${trs.map((t,i)=>`<option value="${i}">${esc(t.ciudad)} (${esc(t.rio)})</option>`).join("")}</select></label>
    <label>Hora de la crecida allá<input type="datetime-local" id="simt"></label>
    <label>Cuánto subió el caudal allá (%)<input type="number" id="simp" min="1" max="300" value="20" inputmode="numeric"></label>
    <label>Nivel actual en Babahoyo (m)<input type="number" id="simh" step="0.05" min="4" max="10"></label>
  </div>
  <div class="out" id="simout" aria-live="polite"></div>

  <h3>Distancias y tiempos de viaje del agua</h3>
  <table class="t"><tr><th>Desde</th><th>Río</th><th>Km por el río</th><th>Tarda en llegar</th></tr>
  ${trs.map(t=>`<tr><td>${esc(t.ciudad)}</td><td>${esc(t.rio)}</td><td>${t.km??"—"}</td><td>${t.h_min}–${t.h_max} h${t.rol!=="directo"?`<div class="mute">${esc(t.rol)}</div>`:""}</td></tr>`).join("")}</table>
  <p class="mute">Distancia medida sobre la red de ríos de Overture Maps. Velocidad de la onda de crecida entre 0,7 y 1,4 m/s, típica de ríos de llanura con desborde. Los picos diarios de GloFAS 2000–2026 llegan a Babahoyo el mismo día o al siguiente, lo que confirma el rango. Ninguna institución publica estos tiempos; son una estimación propia.</p>

  <h3>Embalse Baba</h3>
  <p>El 5 de diciembre de 2026 llegó a <b>117,60 m s.n.m.</b>, su nivel más alto registrado, con unos 1.500 m³/s saliendo por el vertedero hacia el río Quevedo (CELEC EP, vía ${link("https://www.extra.ec/noticia/ecuador/embalse-baba-enciende-alertas-rios-cinco-cantones-estan-vigilancia-169933.html","Extra")}). El vertedero no tiene compuertas: desde la cota 116 m el agua sale sola. Esa agua baja por el Quevedo y el Vinces, y se une al sistema aguas abajo de Babahoyo en 1 a 3 días. <span class="chip v">verificado</span></p>
  <div class="note">Modelo de nivel: nivel = ${fmt(C.modelo_nivel.H0)} m + ${fmt(C.modelo_nivel.K)} × ln(caudal medio de ${C.modelo_nivel.ventana_dias} días / ${C.modelo_nivel.Q0.toLocaleString("es-EC")} m³/s), ajustado con ${(C.modelo_nivel.validacion||[]).length} lecturas de EMSABA entre el 9 nov y el 14 dic 2026. Se usa el promedio de ${C.modelo_nivel.ventana_dias} días porque el río en Babahoyo responde lento: con el caudal de un solo día el error era de 0,7 m; con el promedio baja a ${fmt(C.modelo_nivel.error_loo_m)} m (prueba dejando cada lectura fuera). El 10 de diciembre, en pleno aguaje, el río marcó 7,20 m con un caudal normal: por eso los días de aguaje suman hasta ${fmt(C.modelo_nivel.aguaje_m||0,1)} m al margen. Con tan pocas lecturas, el modelo debe recalibrarse cada vez que EMSABA publique un nivel nuevo. Caudales: GloFAS v4, ${esc(C.fuente)}, actualizado ${fdate(C.generado)}.</div>`;
  const now = new Date(); now.setMinutes(0,0,0);
  $("simt").value = new Date(+now - now.getTimezoneOffset()*6e4).toISOString().slice(0,16);
  $("simh").value = (B.hoyH?.() || est.h).toFixed(2);
  ["simc","simt","simp","simh"].forEach(id => $(id).addEventListener("input", sim));
  $("usarest").addEventListener("click", () => B.setLevel(+est.pico.h.toFixed(2)));
  sim();
}

function sim(){
  const t = C.tributarios[+$("simc").value], p = Math.max(0, +$("simp").value || 0) / 100, h0 = +$("simh").value || est.h;
  const t0 = new Date($("simt").value);
  const a = new Date(+t0 + t.h_min*H), b = new Date(+t0 + t.h_max*H);
  const share = t.share ?? 0.12;
  const dh = C.modelo_nivel.K * Math.log(1 + share * p) * (t.rol === "remanso aguas abajo" ? 0.5 : 1);
  const h1 = h0 + dh, w0 = B.wet(h0), w1 = B.wet(h1);
  const crossed = B.TH.filter(x => x.v > h0 && x.v <= h1);
  $("simout").innerHTML = isNaN(t0) ? "Elige la hora." : `
    <div>El agua de ${esc(t.ciudad)} llega entre <b>${esc(hhmm(a))}</b> y <b>${esc(hhmm(b))}</b>.</div>
    <div style="margin-top:6px">El río en Babahoyo subiría unos <b class="n">${Math.round(dh*100)} cm</b>, de ${fmt(h0)} a <b>${fmt(h1)} m</b> (etapa ${esc(B.stageName(h1))}).</div>
    <div>Edificios con agua: de ${w0.toLocaleString("es-EC")} a <b>${w1.toLocaleString("es-EC")}</b> (+${(w1-w0).toLocaleString("es-EC")}).</div>
    ${crossed.length ? `<div style="color:var(--red);font-weight:700;margin-top:6px">Cruza: ${crossed.map(x=>`${fmt(x.v)} m, ${esc(x.t.toLowerCase())}`).join(" · ")}</div>` : ""}
    ${t.share==null ? `<div class="mute">${esc(LOCAL[t.estacion]||"")} Para este río el aporte a la ciudad es una estimación gruesa (12 % del caudal).</div>` : `<div class="mute">Este río aporta en promedio el ${Math.round(t.share*100)} % del caudal que pasa por Babahoyo.</div>`}
    ${t.rol==="remanso aguas abajo" ? `<div class="mute">Efecto indirecto: el agua no entra por arriba, sino que frena la salida del río. Se cuenta a la mitad.</div>` : ""}
    <button id="simmap" style="min-height:36px;margin-top:8px;background:var(--pink);color:#fff;font-weight:700">Ver ${fmt(h1)} m en el mapa 3D</button>`;
  $("simmap")?.addEventListener("click", () => B.setLevel(+h1.toFixed(2)));
}

function renderHistoria(){
  $("v-historia").innerHTML = `
  <h2>Historia y cifras</h2>
  <p class="mute">Lo que dejó cada gran El Niño en Ecuador y lo que va de este. Etiquetas: <span class="chip v">verificado</span> con fuente oficial o prensa con dato oficial; <span class="chip p">por confirmar</span> sin documento primario.</p>
  <h3>Grandes El Niño en Ecuador</h3>
  <table class="t"><tr><th>Evento</th><th>Daños</th><th>Fuente</th></tr>
  <tr><td>1982–1983</td><td>165 millones USD solo hasta el 15 feb 1983 (corte parcial). Babahoyo entre las zonas inundadas.</td><td>CEPAL <span class="chip v">verificado</span></td></tr>
  <tr><td>1997–1998</td><td><b>2.869,3 millones USD</b> (783,2 directos y 2.086,1 indirectos), cerca del 14,6 % del PIB. Babahoyo, Barreiro, El Salto, Pimocha, Vinces y Baba inundados.</td><td>CEPAL y ReliefWeb <span class="chip v">verificado</span></td></tr>
  <tr><td>2023–2024</td><td>Babahoyo: 200 viviendas en Mesada de Arriba (29 ene 2024); 109 viviendas y 297 personas por el río Babahoyo (marzo 2024); desborde del río La Clementina en La Unión (20 feb 2024).</td><td>SNGR, SitRep 49, 24 y 03 <span class="chip v">verificado</span></td></tr>
  <tr><td>2025</td><td>Babahoyo: 310 familias y 1.240 personas por los ríos Babahoyo, Pita y estero Tomasito (corte 24 abr 2025).</td><td>SNGR, SitRep 45 <span class="chip v">verificado</span></td></tr>
  <tr><td>Marzo 2026</td><td>Río a 7,50–7,80 m con lluvia: 80 % de la ciudad bajo el agua.</td><td>El Comercio <span class="chip v">verificado</span></td></tr></table>
  <h3>El Niño 2026–2027, día a día</h3>
  <table class="t"><tr><th>Fecha</th><th>Qué pasó</th><th>Fuente</th></tr>
  <tr><td>9 nov</td><td>Río a 5,80 m; 109 mm de lluvia; calles del centro y el IESS anegados.</td><td>${link("https://www.eluniverso.com/comunidad/ecuador/babahoyo-registra-109-milimetros-de-lluvia-en-promedio-y-mantiene-bajo-vigilancia-el-nivel-del-rio-nota/","El Universo / EMSABA")}</td></tr>
  <tr><td>25 nov</td><td>25 ríos desbordados en cuatro provincias; Babahoyo marca cota histórica; dos fallecidos en Mocache.</td><td>${link("https://centrotvecuador.com/2026/11/25/rios-desbordados-inundaciones-babahoyo-mocache-el-nino-2026/","Centro TV")}</td></tr>
  <tr><td>26 nov</td><td>Río a <b>7,39 m</b>; San Pablo, Brisas del Río, El Mamey y Av. Universitaria afectados.</td><td>${link("https://www.radiopichincha.com/babahoyo-bajo-agua-inundaciones-emergencia-noviembre-2026/","Radio Pichincha / EMSABA")}</td></tr>
  <tr><td>27 nov</td><td>80 % del territorio afectado; familias en albergues.</td><td>${link("https://www.metroecuador.com.ec/noticias/2026/11/27/inundaciones-en-babahoyo-afectan-al-80-de-su-territorio-y-obligan-a-familias-a-buscar-refugio/","Metro Ecuador")}</td></tr>
  <tr><td>30 nov</td><td>706 o 609 personas afectadas en Babahoyo según dos cortes distintos.</td><td>SNGR, SitRep 37 <span class="chip p">por confirmar</span></td></tr>
  <tr><td>5 dic</td><td>Embalse Baba en 117,60 m, récord; alerta en Buena Fe, Quevedo, Valencia, Mocache y Palenque.</td><td>${link("https://www.extra.ec/noticia/ecuador/embalse-baba-enciende-alertas-rios-cinco-cantones-estan-vigilancia-169933.html","Extra / CELEC EP")}</td></tr>
  <tr><td>4–6 dic</td><td>Río estable entre 6,49 y 6,50 m.</td><td>EMSABA vía Radio Libre (Astra) <span class="chip p">por confirmar</span></td></tr>
  <tr><td>8 dic</td><td>Imagen satelital: el 59 % de la zona de Babahoyo con agua, sobre todo campos y riberas.</td><td>Copernicus Sentinel-2 (análisis propio)</td></tr>
  <tr><td>10 dic</td><td>Río a 7,20 m durante el aguaje del 8 al 11 dic; luego baja.</td><td>EMSABA vía Radio Libre (Astra) <span class="chip p">por confirmar</span></td></tr>
  <tr><td>11–12 dic</td><td>Desbordan el San Pablo (vía a Montalvo), el Chilintomo (Las Juntas) y el Catarama (Ricaurte).</td><td>${link("https://www.teleamazonas.com/uploads/files/2026/12/14/Reporte-de-estado-de-cuerpos-hidricos-92-1-.pdf","SNGR")}</td></tr>
  <tr><td>18 dic</td><td>4 ríos desbordados en Los Ríos y 6 en Guayas; 45 a 53 cm de agua en la vía Babahoyo–Jujan; 75 fallecidos en el país (cifra preliminar).</td><td>${link("https://www.elcomercio.com/actualidad/ecuador/rios-desbordados-carreteras-lluvias-sabado-diciembre/","El Comercio / SNGR / ECU 911")}</td></tr>
  <tr><td>14 dic</td><td>Río en 6,51 m.</td><td>EMSABA vía Radio Libre (Astra) <span class="chip p">por confirmar</span></td></tr>
  <tr><td>18 dic</td><td>INAMHI emite la advertencia meteorológica Nº 93: lluvias fuertes a intensas en Los Ríos. En Los Ríos hay 11 albergues abiertos en cinco cantones; Babahoyo es el que tiene más personas albergadas.</td><td>INAMHI y La Hora (Astra) <span class="chip p">por confirmar</span></td></tr>
  <tr><td>23–26 dic</td><td>Aguaje máximo (marea base de 4,74 m en Guayaquil). Siguientes: 7–10 y 22–25 de enero.</td><td>INOCAR vía prensa (Astra) <span class="chip p">por confirmar</span></td></tr></table>
  <h3>Fotos reales</h3>
  <p class="mute">Los medios no permiten copiar sus fotos, así que aquí van los enlaces a las galerías originales. Las imágenes satelitales del mapa sí son libres (Copernicus).</p>
  <ul class="steps">
    <li>${link("https://www.primicias.ec/sociedad/fenomeno-nino-ecuador-inundaciones-babahoyo-mochache-losrios-bucay-guayas-lluvias-138004/","Primicias: Babahoyo bajo el agua tras el desborde de ríos")}</li>
    <li>${link("https://www.ecuanoticias.com/babahoyo-queda-practicamente-aislado-por-las-inundaciones-habitantes-se-movilizan-en-canoas/","Ecuanoticias: Babahoyo aislado, la gente se moviliza en canoas")}</li>
    <li>${link("https://www.teleamazonas.com/actualidad/noticias/ecuador/emergencia-babahoyo-acumulacion-agua-jujan-134411/","Teleamazonas: 1,25 m de agua en la vía a Jujan")}</li>
    <li>${link("https://www.extra.ec/noticia/ecuador/babahoyo-agua-lluvia-inunda-calles-dificulta-acceso-hospital-iess-169637.html","Extra: calles inundadas y acceso al hospital del IESS")}</li>
  </ul>
  <h3>Qué aportó cada IA</h3>
  <table class="t"><tr><th>Tema</th><th>Astra</th><th>Claude</th><th>Se usó</th></tr>
  <tr><td>Desastres 2023–2025 en Babahoyo</td><td>Tabla de SitReps por fecha, río y familias</td><td>No los tenía</td><td>Astra</td></tr>
  <tr><td>Cifras CEPAL de 1982 y 1997</td><td>Encontradas, con aviso de no sumar cifras distintas</td><td>Confirmó las mismas</td><td>Astra</td></tr>
  <tr><td>Tiempos de viaje del agua</td><td>No halló estudios publicados</td><td>Los calculó con la red de ríos y 26 años de caudales</td><td>Claude</td></tr>
  <tr><td>Embalse Baba</td><td>Cota de vertedero 116 m; no confirmó el récord</td><td>Confirmó 117,60 m el 5 dic con CELEC</td><td>Ambas</td></tr>
  <tr><td>Fotos</td><td>Descartó fotos sin licencia y explicó por qué</td><td>Imágenes satelitales libres de 2025 y 2026</td><td>Ambas</td></tr>
  <tr><td>Nivel del río</td><td>Encontró 4 lecturas de EMSABA en diciembre (6,49 a 7,20 m)</td><td>Con ellas recalibró el modelo de nivel y bajó su error de 0,7 a ${fmt(C.modelo_nivel.error_loo_m)} m</td><td>Ambas</td></tr>
  <tr><td>Aguajes y lluvia</td><td>Fechas de aguaje de diciembre y enero (INOCAR) y advertencia Nº 93 del INAMHI</td><td>Mostró que el pico del 10 dic coincidió con el aguaje y lo sumó al pronóstico</td><td>Ambas</td></tr></table>`;
}

function mapReady(map){
  fetch("data/cuenca_relieve.jpg").then(r=>r.blob()).then(b=>{
    map.addSource("crel",{type:"image",url:URL.createObjectURL(b),coordinates:[[-79.95,-0.85],[-79.05,-0.85],[-79.05,-2.0],[-79.95,-2.0]]});
    map.addLayer({id:"crel",type:"raster",source:"crel",paint:{"raster-opacity":0.9}},map.getLayer("sat25")?"sat25":undefined);
  }).catch(()=>{});
  Promise.all([fetch("data/cuenca_rios.json").then(r=>r.json()), fetch("data/cuenca_rutas_agua.json").then(r=>r.json())]).then(([rios, rutas]) => {
    map.addSource("crios",{type:"geojson",data:rios});
    map.addLayer({id:"crios",type:"line",source:"crios",paint:{"line-color":"#6C9188","line-width":["interpolate",["linear"],["zoom"],9,1.2,13,2.5],"line-opacity":0.9}},"bld");
    map.addSource("cagua",{type:"geojson",data:rutas});
    map.addLayer({id:"cagua",type:"line",source:"cagua",paint:{"line-color":["match",["get","rol"],"directo","#E85D91","#F2C14E"],"line-width":3,"line-opacity":0.85,"line-dasharray":[2,1]}},"bld");
    for (const t of C.tributarios) {
      const s = C.est[t.estacion], el = document.createElement("div");
      el.className = "mk town"; el.style.borderColor = ratioCol(s.ratio); el.textContent = `${t.ciudad} · ${t.h_min}–${t.h_max} h`;
      new maplibregl.Marker({element:el}).setLngLat([t.lon,t.lat]).setPopup(new maplibregl.Popup({offset:14}).setText(`${t.ciudad}: ${t.rio}. ${t.km ? t.km+" km por el río, " : ""}el agua tarda ${t.h_min} a ${t.h_max} h en llegar a Babahoyo. Caudal previsto al ${Math.round(s.ratio*100)} % de una crecida extrema.`)).addTo(map);
    }
  }).catch(()=>{});
  const ENTRY = [
    [-79.5235,-1.7945,"Entrada de agua: Barreiro","El río San Pablo desborda por el Malecón de Barreiro. Es de lo primero que se moja: las primeras casas desde unos 6,30 m. Casi la mitad del sector es zona baja de dato incierto."],
    [-79.53643,-1.79386,"Entrada de agua: El Salto","Con el río a 6,75 m el agua entra a las casas de El Salto (El Comercio)."],
    [-79.49462,-1.81029,"Entrada de agua: Brisas del Río","Desborde del Babahoyo aguas abajo: 80 % del sector con agua a 7,10 m y 98 % a 7,40 m (sin contar la zona baja de dato incierto)."],
    [-79.51556,-1.80313,"Entrada de agua: Av. Universitaria","Los ríos San Pablo, Catarama y Babahoyo han inundado la avenida Universitaria y La Puntilla (RTU, investigación de Astra)."]
  ];
  for (const [lon,lat,t,d] of ENTRY) {
    const el = document.createElement("div"); el.className = "mk entry"; el.textContent = t.replace("Entrada de agua: ","Entra agua · ");
    new maplibregl.Marker({element:el}).setLngLat([lon,lat]).setPopup(new maplibregl.Popup({offset:14}).setText(t+". "+d)).addTo(map);
  }
  let far = false;
  $("cuencabtn").addEventListener("click", () => {
    far = !far;
    if (far) map.fitBounds([[-79.85,-1.88],[-79.2,-0.98]], {padding:40, pitch:0, bearing:0});
    else map.flyTo({center:[-79.528,-1.802], zoom:13.6, pitch:55, bearing:-20});
    $("cuencabtn").textContent = far ? "Volver a la ciudad" : "Ver la cuenca y los ríos";
  });
}
B.mapReady = mapReady; B.stageOf = Q => stageOf(Q); B.alerts = () => (C && est ? alerts() : []);
B.onData = () => { if (C && $("simc")) { $("simh").value = (B.hoyH?.() || est.h).toFixed(2); sim(); } B.onData2?.(); };
if (B.map && B.map.loaded && B.map.loaded() && B.map.getLayer("bld")) mapReady(B.map);

async function initDB(){
  try {
    const db = await claude.use("db"); if (!db) return;
    db.doc("estado/caudales").onSnapshot(snap => {
      if (!snap.exists) return; const d = snap.data();
      try { const j = JSON.parse(d.json); if (j?.dias && j?.est && (!C || j.generado >= C.generado)) { C = j; computeEst(); renderRios(); B.rerender(); } } catch(e) {}
    }, ()=>{});
  } catch(e) {}
}

fetch("data/caudales.json").then(r=>r.json()).then(j => {
  C = j; computeEst(); renderRios(); renderHistoria(); B.rerender();
  initDB();
}).catch(e => { $("v-rios").innerHTML = `<p class="err">No se pudieron cargar los caudales: ${esc(e.message)}</p>`; });
}
