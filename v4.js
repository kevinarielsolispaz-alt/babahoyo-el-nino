{
// ---------- Versión 4: inicio fácil, asistente, oficial vs estimado, presentación ----------
const B = window.BBH;
const { $, esc, fmt, fdate, link, stageName } = B;
const LS = { get(k){ try { return localStorage.getItem(k); } catch(e) { return null; } }, set(k,v){ try { localStorage.setItem(k,v); } catch(e) {} } };
const DAY = 864e5;
const SEM = { Normal:["Verde","#2F9E72"], Vigilancia:["Amarillo","#F2C14E"], Alerta:["Naranja","#F07832"], Peligro:["Rojo","#D9475C"], Extremo:["Rojo intenso","#9B1D45"] };
const ORDER = ["Normal","Vigilancia","Alerta","Peligro","Extremo"];
const pct = x => Math.round(x).toLocaleString("es-EC");
const km = (a, b) => Math.hypot((a[0]-b[0])*111.3, (a[1]-b[1])*110.6);
const daysAgo = s => { const d = new Date(String(s).slice(0,10)+"T12:00:00"); return isNaN(d) ? null : Math.round((Date.now()-d)/DAY); };
const parseDMY = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s||""); return m ? `${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}` : null; };

// ---------- Nivel de hoy: oficial reciente o estimado ----------
const pubOk = nr => !/sin confirmar|no se encontró confirmaci[oó]n|no dice quién midió/i.test(nr?.fuente || "");
B.hoyH = () => +hoy().h.toFixed(2); B.hoySrc = () => hoy().src; B.pubOk = pubOk;
function hoy(){
  const S = B.S, nr = S.nivel_rio || {}, e = B.est;
  const age = daysAgo(nr.fecha);
  if (nr.valor_m != null && age != null && age <= 3) return { h: nr.valor_m, u: 0.05, src: pubOk(nr) ? "oficial" : "prensa", txt: `${pubOk(nr) ? "lectura oficial" : "lectura publicada en prensa"} del ${fdate(nr.fecha)}` };
  if (e) return { h: e.h, u: e.u, src: "estimado", txt: "estimado hoy por el modelo de caudales" };
  return { h: nr.valor_m ?? 6.5, u: 0.3, src: pubOk(nr) ? "oficial" : "prensa", txt: `última lectura ${pubOk(nr) ? "oficial" : "publicada en prensa"} (${fdate(nr.fecha)})` };
}
function sngrRows(){ return (B.C?.sngr_14dic || []).map(r => ({ rio:r[0], lugar:r[1], estado:r[2], fecha:r[3], iso:parseDMY(r[3]) })); }
// La fecha de cada fila es cuándo empezó. Lo que dice si sigue vigente es el corte del reporte ("27 dic 2026 23h00").
function corteDias(){
  const m = /(\d{1,2}) (\p{L}{3})\p{L}* (\d{4})/u.exec(B.C?.sngr_corte || ""), k = m ? MES.findIndex(x => x.startsWith(m[2].toLowerCase())) : -1;
  return k < 0 ? null : daysAgo(`${m[3]}-${String(k+1).padStart(2,"0")}-${m[1].padStart(2,"0")}`);
}
const vigente = r => { const c = corteDias(); return c != null ? c <= 3 : !!r.iso && daysAgo(r.iso) <= 4; };
function localOverflow(){
  return sngrRows().filter(r => r.rio === "Río Babahoyo" && r.estado === "Desbordado" && vigente(r));
}
// Desborde o crecida que el reporte oficial ubica en este barrio: compara el nombre del barrio con cada parte del lugar («Barreiro, calle…»).
const plano = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const sitio = r => r.lugar.replace("Babahoyo – ","");
const fechaFila = r => { const [d,m] = r.fecha.split("/"); return MES[+m-1] ? `${+d} de ${MES[+m-1]}` : r.fecha; };
function oficialEn(s){
  const rs = sngrRows().filter(r => r.lugar.startsWith("Babahoyo – ") && vigente(r) && sitio(r).split(",").some(x => plano(x) === plano(s.name)));
  const r = rs.find(x => x.estado === "Desbordado") || rs.find(x => /aumento/i.test(x.estado)); if (!r) return null;
  const des = r.estado === "Desbordado", det = sitio(r).split(",").map(x=>x.trim()).filter(x => plano(x) !== plano(s.name)).join(", ");
  return { des, r, txt: `${r.rio} ${des ? "desbordado" : "con tendencia a subir"}${det ? ` en ${det}` : ""}, registrado el ${fechaFila(r)} (Secretaría de Gestión de Riesgos${B.C?.sngr_corte ? `, corte ${B.C.sngr_corte}` : ""})` };
}
B.oficialEn = s => { try { return B.C ? oficialEn(s) : null; } catch(e) { return null; } };
function riverRising(){
  return sngrRows().filter(r => r.rio === "Río Babahoyo" && /aumento/i.test(r.estado) && vigente(r));
}
// "… hasta las 16h00 del viernes 1 de enero": true si esa fecha ya pasó.
const MES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
// Muchas notas de prensa no dan la hora: «la noche del viernes 1 y la madrugada del sábado 2 de enero». Horas que toma la app para cada parte del día; en pantalla queda el texto original, sin hora inventada.
const PARTE = { madrugada:[0,7], mañana:[7,12], tarde:[12,19], noche:[19,24] }, PT = Object.keys(PARTE).join("|"), MS = MES.join("|");
const cerca = (mes, d, h, mi) => { const n = new Date(), x = new Date(n.getFullYear(), MES.indexOf(mes.toLowerCase()), d, h, mi); if (x - n > 180*DAY) x.setFullYear(x.getFullYear()-1); else if (n - x > 180*DAY) x.setFullYear(x.getFullYear()+1); return x; };
// Cuándo termina un aviso y cómo decirlo. null si la frase no trae fecha de fin.
function finDe(f){
  const q = (re, fl = "iu") => new RegExp(re, fl), F = `((?:\\p{L}+ )?(\\d{1,2}) de (${MS}))`; let m;
  if (m = q(`hasta (las (\\d{1,2})[h:](\\d{2}) (?:del? |el )?${F})`).exec(f)) return { fin: cerca(m[6], +m[5], +m[2], +m[3]), hasta: m[1] };
  const porParte = (p, txt, d, mes) => ({ fin: cerca(mes, +d, PARTE[p.toLowerCase()][1], 0), hasta: `la ${p.toLowerCase()} del ${txt}` });
  if (m = q(`hasta (?:del? |el )?${F}(?:,? (?:en|por|de) la (${PT}))?`).exec(f)) return m[4] ? porParte(m[4], m[1], m[2], m[3]) : { fin: cerca(m[3], +m[2], 23, 59), hasta: `el ${m[1]}` };
  if (m = q(`hasta la (${PT}) del? ${F}`).exec(f)) return porParte(m[1], m[2], m[3], m[4]);
  if (/hasta (?:las|el|la) /i.test(f)) return null;
  m = [...f.matchAll(q(`(${PT}) del? ${F}`, "giu"))].pop(); return m ? porParte(m[1], m[2], m[3], m[4]) : null;
}
const vencida = f => { const v = finDe(f); return !!v && v.fin < new Date(); };
// Un pronóstico sin «hasta» («más lluvia en la tarde y la noche del viernes 1 de enero») deja de valer al terminar ese día.
function pasada(f){
  if (vencida(f)) return true; if (/hasta (?:las|el) /i.test(f)) return false;
  const l = [...f.matchAll(new RegExp(`(?:madrugada|mañana|tarde|noche|día) del (?:\\p{L}+ )?(\\d{1,2}) de (${MES.join("|")})`, "giu"))].pop(); return !!l && vencida(`hasta el ${l[1]} de ${l[2]}`);
}
const PRON = "https://servicios.inamhi.gob.ec/pronostico/";
// Aviso de lluvias del INAMHI en Inicio: solo mientras está vigente. Sin aviso, muestra el pronóstico como texto normal.
function lluvia(){
  const S = B.S, t = (S.lluvia_72h_mm?.fuente || "").split(/(?<=\.)\s+/).filter(f => !pasada(f) && !/^No se encontró/i.test(f)).join(" "), w = officialWarn(), V = avisoVencido();
  if (V) return `<div class="av fin" role="status"><b>El último aviso de lluvia ya terminó</b><p>El aviso del INAMHI que tiene la app regía ${esc(V.hasta)}. ${SIN_AVISO}</p>${V.reciente ? "<p><b>Antes de salir:</b> si llovió fuerte, puede quedar agua en las calles bajas. Mire su calle y no cruce agua en movimiento.</p>" : ""}${t && (daysAgo(S.fecha_consulta) ?? 9) <= 2 ? `<p>${esc(t)}</p>` : ""}${nocheHora() ? "<p><b>Antes de dormir:</b> cargue el celular y deje la mochila, los documentos y una linterna junto a la puerta.</p>" : ""}<p>${link(PRON, "Ver el pronóstico del INAMHI")}</p></div>`;
  if (!t || /^sin dato/i.test(t) || (daysAgo(S.fecha_consulta) ?? 9) > 2) return "";
  if (!w.inamhi) return `<div class="av" style="border-width:1px"><b>Lluvia prevista</b><p>${esc(t)}</p></div>`;
  const f = w.frase.trim().replace(/\.$/, ""), i = t.indexOf(f), rest = i < 0 ? "" : (t.slice(0,i) + t.slice(i+f.length)).replace(/^[.\s]+/, "").replace(/\s+\.$/, "").replace(/\.\s+\.\s/g, ". ");
  // La fuente enlazada es la de ese aviso: si la frase trae número («N.º 95»), la noticia debe traer el mismo.
  const num = /N\.º \d+/.exec(f)?.[0], n = (S.noticias||[]).find(x => /inamhi/i.test(x.titulo) && (num ? x.titulo.includes(num) : !/N\.º \d+/.test(x.titulo)));
  return `<div class="av" role="status"><b>Aviso de lluvias del INAMHI</b>${estadoAviso(f) ? `<p class="cuando">${esc(estadoAviso(f))}.</p>` : ""}<p>${esc(f)}. ${n ? link(n.url, "Fuente: " + n.medio) : ""}</p>${rest ? `<details class="pq"><summary>Más sobre la lluvia prevista</summary>${esc(rest)}</details>` : ""}</div>`;
}
// Aviso oficial de lluvias (INAMHI) o alerta oficial vigente que nombra a Babahoyo
function officialWarn(){
  const S = B.S || {}, a = S.alerta || {}, ll = S.lluvia_72h_mm || {};
  const fresh = (daysAgo(S.fecha_consulta) ?? 9) <= 2;
  const txt = `${a.ambito||""} ${ll.fuente||""}`;
  // La frase que nombra al INAMHI debe decir ella misma que la lluvia es fuerte y nombrar a Babahoyo o Los Ríos.
  const frase = !fresh ? null : txt.split(/\.\s+/).find(f => !vencida(f) && /INAMHI/i.test(f) && /(Babahoyo|Los Ríos)/i.test(f) && /(advertencia|nivel rojo|lluvias? (muy )?(fuertes|intensas)|tormentas)/i.test(f) && !/(rigió hasta|ya no|finaliz|no nombra a Babahoyo|sin advertencia)/i.test(f));
  const color = String(a.color||"").toLowerCase();
  return { inamhi: !!frase, frase, color, nac: /nacional/i.test(a.ambito||""), oficial: !/propia/i.test(a.ambito||"") && ["roja","naranja","amarilla"].includes(color) };
}
// Aviso de lluvia vigente, en una frase. El modelo de la app solo mira el río: con lluvia fuerte las calles se anegan aunque el río no llegue.
const frasesLluvia = (fin = false) => (B.S.lluvia_72h_mm?.fuente || "").split(/\.\s+/).filter(f => /INAMHI/i.test(f) && /(Babahoyo|Los Ríos)/i.test(f) && /(advertencia|lluvias? (muy )?(fuertes|intensas)|tormentas)/i.test(f) && !/(no nombra a Babahoyo|sin advertencia|ya no|finaliz)/i.test(f) && vencida(f) === fin);
// Sin aviso vigente, el último que terminó. Que la app no tenga un aviso no significa que no lloverá: puede haber uno más nuevo que la última revisión.
const SIN_AVISO = "Puede haber uno nuevo que la app todavía no tiene: no dé por hecho que no va a llover.";
const nocheHora = () => { const h = new Date().getHours(); return h >= 16 || h < 6; };
function avisoVencido(){
  if (officialWarn().inamhi) return null;
  const v = frasesLluvia(true).map(finDe).filter(Boolean).sort((a,b) => b.fin - a.fin)[0]; if (!v) return null;
  return { fin: v.fin, hasta: `hasta ${v.hasta}`, reciente: new Date() - v.fin < 12*36e5 };
}
B.lluviaVencida = () => { try { const V = B.S?.nivel_rio && avisoVencido(); return V ? `El último aviso de lluvia del INAMHI que tiene la app regía ${V.hasta}. ${SIN_AVISO}` : null; } catch(e) { return null; } };
// Inicio y fin de un aviso: «desde las 19h00 del miércoles 30 hasta las 07h00 del jueves 31 de diciembre» o «la noche del viernes 1 y la madrugada del sábado 2 de enero». null si falta el inicio o el fin.
function ventana(f){
  const e = finDe(f); if (!e) return null; const u = new Date(e.fin - 1); // una noche termina a las 24h00: su fecha es la del día que acaba
  const G = `((?:\\p{L}+ )?(\\d{1,2})(?: de (${MS}))?)`, en = (d, mes, h, mi) => { const x = new Date(u.getFullYear(), mes ? MES.indexOf(mes.toLowerCase()) : d > u.getDate() ? u.getMonth()-1 : u.getMonth(), d, h, mi); if (x > e.fin) x.setFullYear(x.getFullYear()-1); return x; };
  let m = new RegExp(`desde (las (\\d{1,2})[h:](\\d{2})(?: del? ${G})?)`, "iu").exec(f);
  if (m) return { ...e, ini: en(m[5] ? +m[5] : u.getDate(), m[6], +m[2], +m[3]), desde: m[1] };
  m = new RegExp(`desde la (?:(${PT}) y (?:en )?(?:la )?)?(${PT}) del? ${G}`, "iu").exec(f) || (/desde|hasta/i.test(f) ? null : new RegExp(`(?:(${PT}) y (?:en )?(?:la )?)?(${PT}) del? ${G}`, "iu").exec(f)); if (!m) return null;
  const p = (m[1] || m[2]).toLowerCase(); return { ...e, ini: en(+m[4], m[5], PARTE[p][0], 0), desde: `la ${p} del ${m[3]}` };
}
// Dos avisos seguidos de la misma lluvia y el mismo lugar (19h00 a 07h00 y 07h00 a 19h00) son uno solo para quien lo lee.
const fuerza = f => /de moderadas a fuertes/i.test(f) ? "lluvias de moderadas a fuertes" : /lluvias? (muy )?(fuertes|intensas)/i.test(f) ? "lluvias fuertes" : "lluvias";
const enBabahoyo = f => /Babahoyo/i.test(f) ? "Babahoyo" : "Los Ríos";
function tramo(f){
  let v = ventana(f); if (!v) return null;
  const l = frasesLluvia().filter(x => x !== f && fuerza(x) === fuerza(f) && enBabahoyo(x) === enBabahoyo(f)).map(ventana).filter(Boolean);
  for (let k = 0; k <= l.length; k++) for (const x of l) if (x.ini <= v.fin && x.fin >= v.ini) v = { ini: x.ini < v.ini ? x.ini : v.ini, desde: x.ini < v.ini ? x.desde : v.desde, fin: x.fin > v.fin ? x.fin : v.fin, hasta: x.fin > v.fin ? x.hasta : v.hasta };
  return v;
}
function avisoLluvia(){
  const w = officialWarn(); if (!w.inamhi) return null;
  const fs = frasesLluvia();
  const t = [...new Set((fs.length ? fs : [w.frase]).map(f => { const v = tramo(f), h = (v || finDe(f))?.hasta;
    return `${fuerza(f)} en ${enBabahoyo(f)}${v && v.ini > new Date() ? ` desde ${v.desde}` : ""}${h ? ` hasta ${h}` : ""}`; }))].slice(0,2);
  return `El INAMHI prevé ${t.join(", y ")}.`;
}
// «Empieza a las 19h00 de hoy, en unas 2 horas» o «Vigente ahora, hasta las 07h00 del jueves 31 de diciembre».
function estadoAviso(f){
  const v = tramo(f), n = new Date(); if (!v) return "";
  if (n >= v.ini) return `Vigente ahora, hasta ${v.hasta}`;
  const min = (v.ini - n) / 6e4, h = Math.round(min / 60), hoyMismo = v.ini.toDateString() === n.toDateString();
  if (!/^las /.test(v.desde)) return `Empieza en ${hoyMismo ? v.desde.replace(/ del? .*/, "") + " de hoy" : v.desde}`;
  return `Empieza a ${hoyMismo ? v.desde.replace(/ del? .*/, "") + " de hoy" : v.desde}${min < 60 ? ", en menos de 1 hora" : h <= 12 ? `, en ${h === 1 ? "cerca de 1 hora" : `unas ${h} horas`}` : ""}`;
}
B.avisoLluvia = () => { try { return B.S?.nivel_rio ? avisoLluvia() : null; } catch(e) { return null; } };
const SOLO_RIO = "El modelo de la app solo mira el río: con lluvia fuerte, las calles y casas bajas pueden anegarse aunque el río no llegue.";
const PASO_LLUVIA = "Antes de que llueva: cargue el celular, suba lo que esté en el piso y despeje el sumidero de su cuadra. Durante la lluvia no salga a limpiarlo ni cruce calles con agua.";
function semaforo(){
  const H = hoy(); const rio = stageName(H.h); let st = rio; let why = `Nivel ${H.txt}: ${fmt(H.h)} m.`;
  const lo = localOverflow(), up = riverRising(), w = officialWarn(), causes = [];
  if (lo.length) causes.push(`la Secretaría de Riesgos reporta el río Babahoyo desbordado en ${lo.map(r=>r.lugar.replace("Babahoyo – ","")).join(", ")} (desde el ${lo[0].fecha})`);
  else if (up.length) causes.push(`la Secretaría de Riesgos reporta el río Babahoyo con tendencia a subir en ${up.map(r=>r.lugar.replace("Babahoyo – ","")).join(", ")} (desde el ${up[0].fecha})`);
  if (w.inamhi) causes.push(`el INAMHI emitió un aviso de lluvias para ${/Babahoyo/i.test(w.frase) ? "Babahoyo" : "Los Ríos"}`);
  if (causes.length && ORDER.indexOf(st) < 1) { st = "Vigilancia"; why += ` Sube a amarillo porque ${causes.join(" y ")}.`; }
  else if (causes.length) why += ` Además, ${causes.join(" y ")}.`;
  if (w.oficial) why += ` Alerta oficial vigente: ${w.color}${w.nac ? " en todo el país por El Niño" : ""} (Secretaría de Gestión de Riesgos).`;
  const plain = lo.length && ORDER.indexOf(rio) < 2 ? `El río Babahoyo está desbordado en ${lo.map(sitio).join(" y en ")}, según la Secretaría de Riesgos. Si vive junto a la orilla, prepárese para salir y no cruce agua en movimiento.`
    : st === "Vigilancia" && !lo.length && ORDER.indexOf(rio) < 1
    ? "El río todavía está en su cauce, pero hay un aviso de lluvias o el río está subiendo. No es momento de confiarse: prepárese y esté atento."
    : PLAIN[st];
  return { st, sem: SEM[st], H, why, lo, plain, rio };
}
const PLAIN = {
  Normal: "El río está dentro de su cauce, según los últimos datos, y la app no tiene un aviso de lluvia fuerte vigente. Es buen momento para prepararse.",
  Vigilancia: "El río está alto y el agua puede entrar en los sectores más bajos junto a la orilla. Prepárese y esté atento.",
  Alerta: "El agua entra en calles y casas de varios barrios bajos. Prepare la salida de su familia.",
  Peligro: "Muchos barrios con agua dentro de las casas. Si su sector se moja, salga hacia un albergue.",
  Extremo: "Inundación como la de marzo de 2026. Evacúe hacia un albergue o fuera de la ciudad por una salida habilitada."
};

B.hoySt = () => B.S?.nivel_rio && B.D?.sect ? semaforo().st : null; B.hoyPlain = () => B.S?.nivel_rio && B.D?.sect ? semaforo().plain : null;

// ---------- Qué hacer hoy (semáforo y barrio) ----------
const miSector = () => B.D.sect.find(x => String(x.id) === (LS.get("bbh_sector") ?? ""));
function etapaPara(s, st){
  if (!s) return st; const H = hoy(), moja = oficialEn(s)?.des || B.sectorPct(s, H.h) >= 10 || B.sectorPct(s, H.h + H.u) >= 10;
  return moja && ORDER.indexOf(st) < 2 ? "Alerta" : st;
}
const acciones = k => (avisoLluvia() ? [PASO_LLUVIA] : []).concat(B.ACTIONS[k]);
function renderHacer(){
  const el = $("hacer"); if (!el) return; const s = miSector(), k = etapaPara(s, semaforo().st);
  el.innerHTML = `<h3>Qué hacer hoy${s ? ` en ${esc(s.name)}` : ""}</h3><ol class="steps">${acciones(k).filter(a => a !== PASO_LLUVIA || !noche()).map(a=>`<li>${esc(a)}</li>`).join("")}</ol><p class="mute" style="margin:-6px 0 14px">Orientación de la app, no una orden oficial. Si el COE o el 911 indican otra cosa, haga eso.</p>`;
}

// ---------- Plan para esta noche: entre las 16h00 y las 06h00, si un aviso de lluvia fuerte del INAMHI cubre la noche ----------
function noche(){
  try {
    if (!officialWarn().inamhi) return null; const n = new Date(), h = n.getHours(); if (h < 16 && h >= 6) return null;
    const a = new Date(n.getFullYear(), n.getMonth(), n.getDate() - (h < 6 ? 1 : 0), 19), b = new Date(a.getFullYear(), a.getMonth(), a.getDate()+1, 6);
    const c = frasesLluvia().map(f => ({ f, v: tramo(f) })).filter(x => x.v && x.v.ini < b && x.v.fin > a && x.v.fin > n); if (!c.length) return null;
    const x = c.find(y => /Babahoyo/i.test(y.f)) || c[0];
    return { ...x, id: `${a.getFullYear()}-${a.getMonth()+1}-${a.getDate()}`, antes: n < x.v.ini, fuerza: fuerza(x.f), lugar: enBabahoyo(x.f) };
  } catch(e) { return null; }
}
function pasosNoche(N, s){
  const r = s && resumenBarrio(s), baja = r && (r.of?.des || r.pw >= 10 || r.unc), alb = r && !r.alb.shut ? `${r.alb.a.n}, a ${fmt(r.alb.d,1)} km${r.alb.open ? "" : " (sin confirmar que esté abierto)"}` : "";
  return [
    ...(baja ? [N.antes ? `${s.name} tiene zonas que se mojan primero. Si su casa es baja y tiene a dónde ir, vaya antes de que empiece la lluvia.` : `${s.name} tiene zonas que se mojan primero. Si el agua llega a su calle, llame al 911 y no espere a que entre a la casa.`] : []),
    "Acuerden turnos para mirar la calle cada 2 horas. Pongan la alarma y dejen los celulares cargados y con sonido.",
    "Dejen junto a la puerta la mochila, los documentos, las medicinas, una linterna y zapatos cerrados.",
    "Niños, adultos mayores y enfermos duermen en la parte más alta de la casa.",
    (N.antes ? "Antes de que llueva, despejen el sumidero de la cuadra. " : "Durante la lluvia no salgan a limpiar el sumidero. ") + "Suban lo que esté en el piso. Corten la luz si el agua se acerca a los tomacorrientes, solo si el piso y las manos están secos.",
    `De noche no crucen calles con agua: no se ven los huecos ni la corriente. Si quedan atrapados, suban a lo más alto y llamen al 911.${alb ? ` Albergue: ${alb}. Confirmen antes de ir.` : ""}` ];
}
const hechosNoche = N => { try { const x = JSON.parse(LS.get("bbh_noche") || "{}"); return x.id === N.id ? x.k : []; } catch(e) { return []; } };
function renderNoche(){
  const el = $("noche"); if (!el) return; const N = noche(); if (!N) { el.innerHTML = ""; return; }
  const s = miSector(), ps = pasosNoche(N, s), ok = hechosNoche(N), ex = ps.length === 6 ? 0 : 1; // la clave de cada paso no cambia si se elige otro barrio
  const wa = [`Plan para esta noche${s ? ` (${s.name}, Babahoyo)` : " en Babahoyo"}. El INAMHI prevé ${N.fuerza} en ${N.lugar} desde ${N.v.desde} hasta ${N.v.hasta}.`, ...ps.map((p,j) => `${j+1}. ${p}`), "Orientación de una app de apoyo, no una orden oficial. Emergencias: 911."].join("\n");
  el.innerHTML = `<section class="plnoche" aria-labelledby="noct"><h3 id="noct">Plan para esta noche${s ? ` en ${esc(s.name)}` : ""}</h3>
    <p>El INAMHI prevé ${N.fuerza} en ${N.lugar}. ${esc(estadoAviso(N.f))}.</p>
    <ul>${ps.map((p,j) => `<li><label><input type="checkbox" data-noc="${j+ex}" ${ok.includes(j+ex)?"checked":""}><span>${esc(p)}</span></label></li>`).join("")}</ul>
    <a class="wbtn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(wa)}">Enviar el plan a mi familia</a>
    <p class="pie">Orientación de la app, no una orden oficial. Si el COE o el 911 indican otra cosa, haga eso.</p></section>`;
}
document.addEventListener("change", e => { const b = e.target.closest?.("[data-noc]"), N = b && noche(); if (!N) return; const k = new Set(hechosNoche(N)); b.checked ? k.add(+b.dataset.noc) : k.delete(+b.dataset.noc); LS.set("bbh_noche", JSON.stringify({ id: N.id, k: [...k] })); });
// Con la app abierta, el aviso y el plan siguen la hora: «empieza en…», «vigente ahora», y se quitan al terminar.
let sello = "", rige = null;
const alDia = () => { if (document.hidden || !$("lluv") || !B.S?.nivel_rio || !B.D?.sect) return; const a = `${avisoLluvia()}|${B.lluviaVencida()}`, ocupado = document.querySelector("dialog[open]") || /^(SELECT|INPUT)$/.test(document.activeElement?.tagName || "") && $("v-inicio").contains(document.activeElement);
  if (rige !== null && a !== rige && !ocupado) renderInicio(); if (!ocupado || rige === null) rige = a;
  const h = lluvia(), N = noche(), k = h + (N ? N.id + N.antes : ""); if (k !== sello) { sello = k; $("lluv").innerHTML = h; renderNoche(); renderHacer(); } };
setInterval(alDia, 6e4); document.addEventListener("visibilitychange", alDia);

// ---------- Escuchar: lee en voz alta lo esencial ----------
const TTS = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? window.speechSynthesis : null;
let leyendo = 0, vozSid;
const hablado = t => t.replace(/ \((?:vía|vea) [^)]*\)/g,"").replace(/ \/ /g,", ").replace(/(\d) cm\b/g,"$1 centímetros").replace(/N\.º/g,"número").replace(/(\d{1,2})h(\d{2})/g,(_,h,m)=>`${+h} horas${+m?` ${+m}`:""}`).replace(/±\s*/g,"más o menos ").replace(/(\d) m\b(?!³)/g,"$1 metros").replace(/(\d) km\b/g,"$1 kilómetros").replace(/\b911\b/g,"nueve once").replace(/INAMHI/g,"Inamhi");
function textoVoz(){
  const sm = semaforo(), w = officialWarn(), s = miSector(), H = sm.H, out = [`Hoy en Babahoyo. Semáforo ${sm.sem[0].toLowerCase()}: ${sm.st}.`, sm.plain, `Nivel del río, ${H.txt}: ${fmt(H.h)} m${H.src === "estimado" ? `, con un margen de ${fmt(H.u,1)} m` : ""}.`];
  if ((Date.now() - new Date(B.S.fecha_consulta)) / 36e5 > 20) out.unshift("Atención: estos datos no se han actualizado. Confirme con el 911.");
  if (w.inamhi) out.push(w.frase.trim().replace(/\.?$/, ".")); else if (B.lluviaVencida()) out.push(B.lluviaVencida());
  if (s) { const r = resumenBarrio(s);
    out.push(`Su barrio, ${s.name}: ${r.v[0].toLowerCase()}.`, ...(r.of ? [`Reporte oficial: ${r.of.txt.replace(/ \(.*$/,"")}, según la Secretaría de Gestión de Riesgos.`] : []), ...(r.ll ? [SOLO_RIO] : []), r.alb.shut ? "No hay un albergue abierto confirmado. Llame al 911." : `Albergue ${r.alb.open ? "abierto según el último reporte" : "sin confirmar"}: ${r.alb.a.n}, a ${fmt(r.alb.d,1)} km. Confirme el cupo antes de ir.`,
      r.sal ? `Salida: ${r.sal.r.name}. ${r.sal.st.k === "ok" ? "Habilitada" : "Paso restringido"}, según ${r.sal.st.e ? `el reporte ${r.sal.st.e.txt}` : "un reporte sin fecha"}.${r.sal.st.e?.dias === 0 ? "" : " Puede haber cambiado: confirme con el 911."}` : "Ninguna salida tiene paso confirmado."); }
  out.push("Qué hacer hoy.", ...acciones(etapaPara(s, sm.st)).filter(a => a !== PASO_LLUVIA || !noche()), ...(noche() ? ["Plan para esta noche.", ...pasosNoche(noche(), s)] : []), "En una emergencia llame al 911.");
  return out.flatMap(t => hablado(t).split(/(?<=[.;])(?<!\b\p{Lu}\.)\s+/u)).filter(Boolean); // frases cortas: algunos celulares cortan las largas
}
function pintarVoz(msg){
  const b = $("oir"); if (!b) return; b.setAttribute("aria-pressed", !!leyendo);
  b.innerHTML = leyendo ? `${ICO.parar}Detener la lectura` : `${ICO.voz}Escuchar la situación de hoy`; if (msg != null) $("oirmsg").textContent = msg;
}
function callar(msg = ""){ leyendo = 0; TTS?.cancel(); pintarVoz(msg); }
async function leer(){
  if (leyendo) return callar();
  const id = leyendo = Date.now(); pintarVoz("");
  let vs = TTS.getVoices(); if (!vs.length) { await new Promise(r => { const f = () => { TTS.removeEventListener?.("voiceschanged", f); r(); }; TTS.addEventListener?.("voiceschanged", f); setTimeout(f, 800); }); vs = TTS.getVoices(); }
  if (id !== leyendo) return;
  const es = vs.filter(v => /^es/i.test(v.lang)), voz = es.find(v => /^es.(EC|CO|PE|MX|US|419)/i.test(v.lang)) || es[0];
  if (!voz) return callar("Este dispositivo no tiene una voz en español. Puede instalarla en los ajustes de texto a voz.");
  TTS.cancel(); const fr = textoVoz();
  fr.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = voz.lang; u.voice = voz; u.rate = 0.95;
    u.onend = () => { if (id === leyendo && i === fr.length-1) callar(); };
    u.onerror = e => { if (id === leyendo && !/interrupted|canceled/.test(e.error)) callar("No se pudo leer en voz alta en este dispositivo."); };
    TTS.speak(u); });
}
document.addEventListener("click", e => { if (e.target.closest("#oir")) leer(); });
addEventListener("pagehide", () => TTS?.cancel());

// ---------- Subida rápida ----------
function rapid(){
  const C = B.C, e = B.est; if (!C || !e) return null;
  const q = C.est.babahoyo.q, i = e.i, out = [];
  const back = q[i-2], fwd = q[Math.min(q.length-1, i+2)];
  if (back && q[i]/back - 1 >= 0.08) {
    let pk = i; while (pk+1 < q.length && q[pk+1] > q[pk]) pk++;
    out.push(`El caudal del río Babahoyo subió ${pct((q[i]/back-1)*100)} % en 48 horas (${pct(q[i])} m³/s hoy, ${pct(C.est.babahoyo.ratio*100)} % de una crecida grande). ` +
      (pk === i ? `Según el pronóstico, hoy sería el pico y empezaría a bajar desde el ${fdate(C.dias[i+1])}.` : `Seguiría subiendo hasta el ${fdate(C.dias[pk])}.`));
  } else if (fwd && fwd/q[i] - 1 >= 0.08) {
    out.push(`El pronóstico indica que el caudal del río Babahoyo subirá ${pct((fwd/q[i]-1)*100)} % en las próximas 48 horas.`);
  }
  const al = (B.alerts() || []).filter(a => a.a - Date.now() < 2*DAY && a.b > Date.now());
  for (const a of al.slice(0,2)) out.push(`Crecida en ${a.t.ciudad} (${a.t.rio}): llegaría a Babahoyo entre ${a.a.toLocaleString("es-EC",{weekday:"long",hour:"2-digit",minute:"2-digit"})} y ${a.b.toLocaleString("es-EC",{weekday:"long",hour:"2-digit",minute:"2-digit"})}.`);
  return out.length ? out : null;
}

// ---------- Gráfico de lecturas oficiales y estimación ----------
function histChart(){
  const C = B.C, S = B.S; if (!C) return "";
  const M = C.modelo_nivel, off = (M.validacion || []).map(([d,h]) => ({d, h}));
  const nr = S.nivel_rio; if (nr?.valor_m != null && nr.fecha && !off.some(o => o.d === nr.fecha.slice(0,10))) off.push({d: nr.fecha.slice(0,10), h: nr.valor_m});
  off.sort((a,b) => a.d < b.d ? -1 : 1);
  const e = B.est, end = C.dias[Math.min(C.dias.length-1, e.i+10)];
  const t0 = new Date(off[0].d+"T12:00:00").getTime(), t1 = new Date(end+"T12:00:00").getTime();
  const W = 660, H = 260, L = 40, R = 12, T = 14, Bt = 30, lo = 5.5, hi = 8.2;
  const x = d => L + (new Date(d+"T12:00:00").getTime()-t0)/(t1-t0)*(W-L-R);
  const y = v => T + (hi - Math.max(lo, Math.min(hi, v)))*(H-T-Bt)/(hi-lo);
  const qs = C.est.babahoyo.qs || C.est.babahoyo.q;
  const pts = C.dias.map((d,j) => [d, qs[j]]).filter(([d,q]) => q && d <= end);
  const line = pts.map(([d,q],k) => `${k?"L":"M"}${x(d).toFixed(1)},${y(B.stageOf(q)).toFixed(1)}`).join("");
  const band = pts.map(([d,q]) => `${x(d).toFixed(1)},${y(B.stageOf(q)+M.incert_m).toFixed(1)}`).join(" ") + " " + pts.slice().reverse().map(([d,q]) => `${x(d).toFixed(1)},${y(B.stageOf(q)-M.incert_m).toFixed(1)}`).join(" ");
  const ths = B.TH.map(t => `<line x1="${L}" x2="${W-R}" y1="${y(t.v)}" y2="${y(t.v)}" stroke="${t.v>=7.4?"#D9475C":t.v>=7.1?"#F07832":"#F2C14E"}" stroke-dasharray="4 4"/><text x="${L+4}" y="${y(t.v)-3}" font-size="10" fill="currentColor" opacity=".75">${fmt(t.v)} m · ${esc(t.t)}</text>`).join("");
  const months = []; for (let t = t0; t <= t1; t += DAY) { const d = new Date(t); if (d.getDate() === 1 || t === t0) months.push(d); }
  const ticks = []; for (let t = t0; t <= t1; t += 7*DAY) ticks.push(new Date(t).toISOString().slice(0,10));
  const tk = ticks.map(d => `<text x="${x(d)}" y="${H-10}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".75">${new Date(d+"T12:00:00").toLocaleDateString("es-EC",{day:"numeric",month:"short"})}</text>`).join("");
  const yt = [6,7,8].map(v => `<text x="${L-6}" y="${y(v)+3}" font-size="10" text-anchor="end" fill="currentColor" opacity=".75">${v} m</text>`).join("");
  const dots = off.map(o => `<circle cx="${x(o.d)}" cy="${y(o.h)}" r="5" fill="#fff" stroke="#09283D" stroke-width="2"><title>${fdate(o.d)}: ${fmt(o.h)} m (lectura publicada)</title></circle><text x="${x(o.d)}" y="${y(o.h)-9}" font-size="10.5" font-weight="700" text-anchor="middle" fill="currentColor">${fmt(o.h)}</text>`).join("");
  const xi = x(C.dias[e.i]);
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Nivel del río Babahoyo: lecturas publicadas como puntos y estimación del modelo como línea con banda de incertidumbre">
    <polygon points="${band}" fill="#3F7F86" opacity=".16"/>${ths}
    <path d="${line}" fill="none" stroke="#3F7F86" stroke-width="2.5" stroke-dasharray="6 3"/>
    <line x1="${xi}" x2="${xi}" y1="${T}" y2="${H-Bt}" stroke="#E85D91" stroke-width="1.5"/><text x="${xi+4}" y="${H-Bt-4}" font-size="10" fill="#E85D91">hoy</text>
    ${dots}${tk}${yt}</svg>
    <div class="mute" style="font-size:12.5px">Puntos blancos: lecturas de la regla publicadas (Municipio, Prefectura y medios); la del 21 de diciembre es de prensa y no está confirmada por EMSABA. Línea punteada: nivel estimado por el modelo de caudales GloFAS, con su margen de ± ${fmt(M.incert_m,1)} m. El modelo acierta en promedio con ${fmt(M.error_loo_m,2)} m de error frente a esas lecturas.</div>`;
}

// ---------- Inicio ----------
const BAG = ["Agua: 4 litros por persona por día, para 3 días","Comida que no se dañe y abrelatas","Cédulas, escrituras y papeles en funda hermética","Medicinas de uso diario y recetas","Linterna y pilas de repuesto","Cargador portátil para el celular","Radio a pilas","Botiquín de primeros auxilios","Ropa, botas de caucho y poncho de agua","Silbato para pedir ayuda","Dinero en efectivo en billetes pequeños","Pañales, leche o artículos de adultos mayores","Comida y correa para mascotas","Lista de teléfonos escrita en papel"];
const GLOS = [
  ["Nivel del río o cota (regla EMSABA)","Altura del agua del río Babahoyo medida en una regla junto al malecón. Todos los números en metros de esta app se refieren a esa regla."],
  ["Umbral de peligro (7,10 m)","Nivel a partir del cual el agua entra en calles y viviendas de varios barrios bajos. Por debajo de 6,50 m el río suele estar en su cauce."],
  ["Desbordado (Secretaría de Riesgos)","El río salió de su cauce en un lugar concreto. Puede pasar en una orilla baja aunque el nivel general del río esté bajo el umbral."],
  ["Caudal (m³/s)","Cuánta agua pasa por el río cada segundo. Si el caudal sube, el nivel sube unas horas o días después."],
  ["Aguaje","Mareas más altas de lo normal. La marea alta del golfo frena la salida del río y lo hace subir en Babahoyo."],
  ["GloFAS","Sistema europeo Copernicus que pronostica el caudal de los ríos del mundo con 30 días de anticipación. La app lo usa para estimar el nivel."],
  ["Zona anegada estimada","Área que se cubriría de agua según el relieve (modelo de terreno de 30 m). Es una estimación: no ve muros, rellenos ni bombas."],
  ["Margen ± 0,6 m","El nivel estimado puede estar 60 cm por encima o por debajo del real. Por eso la app muestra también el peor caso."],
  ["Albergue","Lugar habilitado por el Municipio o el COE para recibir familias evacuadas."],
  ["COE cantonal","Comité de Operaciones de Emergencia de Babahoyo. Sus disposiciones mandan sobre cualquier dato de esta app."],
  ["El Niño (ERFEN)","Calentamiento del océano frente a Ecuador que trae lluvias fuertes a la Costa. El comité ERFEN lo vigila y emite boletines."]
];
function renderInicio(){
  const v = $("v-inicio"); if (!v || !B.D?.sect) return;
  const sm = semaforo(), S = B.S, C = B.C, e = B.est, rp = rapid();
  const rows = sngrRows(), bbh = rows.filter(r => r.lugar.startsWith("Babahoyo")), des = rows.filter(r => r.estado === "Desbordado");
  const nr = S.nivel_rio || {}, age = daysAgo(nr.fecha);
  const lectura = `<p><b>Última lectura publicada del río:</b> ${fmt(nr.valor_m)} m el ${fdate(nr.fecha)}${age!=null?` (hace ${age} ${age===1?"día":"días"})`:""}. ${link(nr.url,"Fuente")}</p>`;
  const qmax = C ? Math.max(...C.est.babahoyo.q.slice(0, e.i+1).filter(Boolean)) : 0;
  const bag = JSON.parse(LS.get("bbh_bag") || "[]");
  v.innerHTML = `
  ${rp ? `<div class="rapid" role="alert"><b>Aviso de subida rápida</b>${rp.map(t=>`<p>${esc(t)}</p>`).join("")}<span class="mute">Estimación por pronóstico de caudales, no es un aviso oficial.</span></div>` : ""}
  ${viejo()}
  <section class="hoy" style="--c:${sm.sem[1]}">
    ${escena(sm)}
    <div class="sem ${["Vigilancia","Alerta"].includes(sm.st)?"osc":""}">
      <div class="st1"><div class="mute" style="color:inherit">${(Date.now() - new Date(S.fecha_consulta)) / 36e5 > 36 ? `Estimado con datos de hace ${Math.floor((Date.now() - new Date(S.fecha_consulta)) / 864e5)} días` : "Hoy en Babahoyo"}</div><div class="lights" aria-hidden="true">${ORDER.slice(0,4).map((k,j)=>`<i style="background:${SEM[k][1]};opacity:${(ORDER.indexOf(sm.st)===j||(sm.st==="Extremo"&&j===3))?1:.18}"></i>`).join("")}</div></div>
      <div class="semt">${esc(sm.sem[0])} · ${esc(sm.st)}</div>
      <p style="margin:6px 0 0">${esc(sm.plain)}</p>
      <details class="pq"><summary>Por qué</summary>${esc(sm.why)}</details><div class="mute" style="color:inherit;font-size:13px">Datos revisados: ${esc(new Date(S.fecha_consulta).toLocaleString("es-EC",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))}</div>
    </div>
  </section>
  <div class="ask">
    <button data-ask="barrio">${ICO.casa}¿Mi barrio se inunda?</button>
    <button data-ask="salir">${ICO.via}¿Puedo salir ahora?</button>
    <button data-ask="albergue">${ICO.alb}¿Dónde está mi albergue?</button>
    <a class="sos" href="tel:911">${ICO.tel}Llamar al 911</a>
  </div>
  <button class="pedir" data-ay="abrir">${ICO.pin}<span><b>Necesito ayuda</b>Prepare qué decir al 911 y envíe su ubicación a su familia</span></button>
  <button class="pedir gui" data-guia="abrir">${ICO.lib}<span><b>¿Qué hago si…?</b>Entra agua, hay un cable caído, una serpiente, falta agua segura</span></button>
  <div id="wiz"></div>
  ${TTS ? `<button id="oir" class="oir"></button><div id="oirmsg" class="mute" role="status"></div>` : ""}
  <div id="lluv">${lluvia()}</div>
  <div id="noche"></div>
  <div id="cambios"></div>
  <div id="mio"></div>
  <div id="hacer"></div>
  <div class="calls">
    <a href="tel:911" class="c911">Llamar al 911</a><a href="tel:052737456">Bomberos 05 273 7456</a><a href="tel:052734828">Alcaldía 05 273 4828</a>
  </div>
  <div class="mute" style="font-size:12.5px;margin-bottom:6px">Si el botón no abre el marcador de su teléfono, marque el número que aparece en él.</div>

  ${S.resumen ? `<h3>${esc(tituloResumen())}</h3><p class="lead">${esc(S.resumen)}</p>` : ""}
  ${dias10()}

  <h3>Lo oficial, lo estimado y lo que dice la prensa</h3>
  <div class="oe">
    <div class="of"><span class="chip v">oficial</span>
      ${pubOk(nr) ? lectura : ""}
      ${C ? `<p><b>Secretaría de Riesgos</b>, reporte con corte ${esc(C.sngr_corte||"—")}: ${des.length} ríos o esteros desbordados en la provincia. En el cantón Babahoyo:</p>
      <ul class="mini">${bbh.map(r=>`<li><span class="tag" style="background:${r.estado==="Desbordado"?"#D9475C":"#F07832"}">${esc(r.estado)}</span>${esc(r.rio)}, ${esc(r.lugar.replace("Babahoyo – ",""))} (${esc(r.fecha)})</li>`).join("")}</ul>
      <p class="mute">${link(C.sngr_url,"Reporte de estado de ríos (PDF)")}</p>` : ""}
    </div>
    <div class="es"><span class="chip p">estimado</span>
      ${e ? `<p><b>Nivel estimado hoy:</b> ${fmt(e.h)} m ± ${fmt(e.u,1)} (entre ${fmt(e.h-e.u)} y ${fmt(e.h+e.u)} m). Es el promedio de 15 días del caudal, que suaviza los picos.</p>
      <p><b>Caudal de hoy:</b> ${pct(e.q ? C.est.babahoyo.q[e.i] : 0)} m³/s, ${pct(C.est.babahoyo.ratio*100)} % de una crecida grande${C.est.babahoyo.q[e.i] >= qmax ? `, el más alto desde el ${fdate(C.dias[0])}` : ""}.</p>
      <p><b>Máximo estimado en 10 días:</b> ${fmt(e.pico.h)} m el ${fdate(e.pico.dia)}.</p>` : `<p class="mute">Cargando el modelo de caudales…</p>`}
    </div>
    ${pubOk(nr) ? "" : `<div class="pr"><span class="chip">prensa, sin confirmar</span>${lectura}<p class="mute">EMSABA no ha confirmado esta cifra.</p></div>`}
  </div>
  ${sm.lo.length && e ? `<div class="why"><b>¿Por qué la Secretaría dice «desbordado» si el modelo marca ${fmt(e.h)} m?</b>
    <ol class="steps">
      <li><b>Miden cosas distintas.</b> La Secretaría informa un desborde en un lugar concreto (${esc(sm.lo.map(sitio).join("; "))}). El ${fmt(e.h)} m es el nivel general en la regla del malecón.</li>
      <li><b>Las orillas se mojan antes que el resto.</b> Según el modelo de terreno, el agua entra en casas de El Salto desde unos 6,75 m y en Barreiro desde 6,50 m, por debajo del umbral de peligro de 7,10 m.</li>
      <li>${C.est.babahoyo.qs && C.est.babahoyo.q[e.i] > C.est.babahoyo.qs[e.i]*1.02 ? "<b>Hoy hay un pico de caudal.</b> El caudal de hoy es mayor que el promedio de 15 días que usa el modelo." : "<b>El modelo tiene margen de error.</b> No ve lo que pasa en cada orilla ni el agua que suman la lluvia y los esteros."} Dentro del margen de ± ${fmt(e.u,1)} m, el nivel real puede estar cerca de ${fmt(e.h+e.u)} m, suficiente para desbordar en las orillas más bajas.</li>
    </ol>
    <p style="margin:0"><b>Conclusión:</b> los dos datos son compatibles. Para decidir, manda el reporte oficial; el modelo sirve para ver qué barrios siguen y cuándo.</p></div>` : ""}

  <h3>El río en el último mes</h3>
  ${histChart()}

  <h3>Mochila de emergencia <span class="mute" id="bagn">${bag.length} de ${BAG.length}</span></h3>
  <div class="bar" style="margin-bottom:8px"><i id="bagbar" style="width:${bag.length/BAG.length*100}%;background:#2F9E72"></i></div>
  <ul class="clean bag">${BAG.map((t,j)=>`<li><label><input type="checkbox" data-bag="${j}" ${bag.includes(j)?"checked":""}> ${esc(t)}</label></li>`).join("")}</ul>
  <div class="mute" style="font-size:12px">Se guarda solo en este dispositivo.</div>

  <h3>Palabras que usa la app</h3>
  ${GLOS.map(([t,d])=>`<details class="glos"><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join("")}
  <div class="note">Esta app es una herramienta de apoyo y no reemplaza las disposiciones del COE cantonal ni de la Secretaría Nacional de Gestión de Riesgos. Ante una emergencia llame al 911.</div>`;
  if (wizState) renderWiz();
  renderMio(); renderCambios(); pintarVoz();
  $("alerttxt").innerHTML = `<span class="noc">Hoy: ${sm.sem[0]} · r</span><span class="onc">R</span>ío ${fmt(sm.H.h)} m<span class="noc"> (${sm.H.src})</span>`;
  $("alertdot").style.background = sm.sem[1];
}

// ---------- Escena del río: corte de la ciudad con el nivel de hoy (esquema, no a escala) ----------
function escena(sm){
  const H = sm.H, y = h => +(218 - (Math.min(8.3, Math.max(5.7, h)) - 5.7) / 2.6 * 142).toFixed(1), a = y(H.h), hi = y(H.h + H.u), lo = y(H.h - H.u);
  const o = y(6.5), c = y(7.1), k = y(7.8), hr = new Date().getHours(), luz = hr >= 18 || hr < 6 ? "noche" : hr >= 17 ? "tarde" : "", ven = luz ? "#FFD98A" : "#2C5568";
  const suelo = `M0 232H112C124 232 128 ${o} 142 ${o}H214C224 ${o} 226 ${c} 236 ${c}H300C310 ${c} 312 ${k} 322 ${k}H400V240H0Z`;
  const ola = (dy, d) => `M-10 ${a+dy}` + Array.from({length: 9}, () => `q15 ${-d} 30 0t30 0`).join("") + "V240H-10Z";
  const casa = (x, b, w, h, col, techo, z = 0) => `${z ? `<path d="M${x+3} ${b}v${-z}M${x+w/2} ${b}v${-z}M${x+w-3} ${b}v${-z}" stroke="#5E4636" stroke-width="2.4"/>` : ""}<path d="M${x} ${b-z}v${-h}h${w}v${h}z" fill="${col}"/><path d="M${x-4} ${b-z-h}l${w*.3+4} -9h${w*.4}l${w*.3+4} 9z" fill="${techo}"/><path d="M${x+5} ${b-z-h+6}h7v7h-7zM${x+w-12} ${b-z-h+6}h7v7h-7z" fill="${ven}"/>`;
  const edif = (x, b, w, n, col) => `<path d="M${x} ${b}v${-n*13-4}h${w}v${n*13+4}z" fill="${col}"/>` + Array.from({length: n}, (_, j) => `<path d="M${x+4} ${b-j*13-12}h${w/2-6}v7h${6-w/2}zM${x+w/2+2} ${b-j*13-12}h${w/2-6}v7h${6-w/2}z" fill="${ven}"/>`).join("");
  const arbol = (x, b) => `<path d="M${x} ${b}q2 -14 -1 -26" stroke="#5E4636" stroke-width="2.6" fill="none"/><path d="M${x-1} ${b-26}q-12 -5 -16 5q9 -5 16 -5q-9 -12 -17 -7q11 0 17 7q1 -12 11 -11q-9 4 -11 11q11 -8 17 1q-9 -4 -17 -1q10 1 11 10q-5 -8 -11 -10" fill="#3E7F5A"/>`;
  const marca = (h, t) => `<path d="M30 ${y(h)}h11" stroke="#fff" stroke-width="2"/><text x="45" y="${y(h)+4}" font-size="11.5" font-weight="700" fill="#fff" stroke="#0B2F45" stroke-width="3" paint-order="stroke">${t}</text>`;
  return `<div class="esc ${luz}"><svg viewBox="0 0 390 240" role="img" aria-label="Esquema: río a ${fmt(H.h)} metros, con un margen de ${fmt(H.u,1)}. Las orillas se mojan desde unos 6,50 metros, las calles bajas desde 7,10 y gran parte de la ciudad desde 7,80.">
    <defs><clipPath id="escag"><path d="M0 0H400V${k}H322C312 ${k} 310 ${c} 300 ${c}H236C226 ${c} 224 ${o} 214 ${o}H142C128 ${o} 124 232 112 232V240H0Z"/></clipPath><linearGradient id="esca" x2="0" y2="1"><stop stop-color="#3F93A6"/><stop offset="1" stop-color="#12465C"/></linearGradient></defs>
    <path d="M0 150Q60 116 130 134T270 120T400 104V240H0Z" fill="#2F6B6A" opacity=".45"/>
    ${avisoLluvia() ? `<g class="gotas" stroke="#E4F2F7" stroke-width="1.3" opacity=".5">${Array.from({length: 46}, (_, j) => `<path d="M${(j*67)%410} ${(j*41)%200-46}l-3 14"/>`).join("")}</g>` : ""}
    ${casa(150, o, 28, 17, "#D9B98E", "#8F5842", 9)}${casa(184, o, 24, 15, "#9FC0B8", "#7E8A86", 6)}${arbol(222, c+8)}
    ${edif(240, c, 26, 2, "#E9DCC2")}${casa(271, c, 25, 18, "#D8A48A", "#4C7277")}
    ${edif(328, k, 24, 3, "#C9D7DA")}${edif(355, k, 28, 2, "#E3CDA8")}
    <path d="${suelo}" fill="#6B5644"/><path d="M142 ${o}H214C224 ${o} 226 ${c} 236 ${c}H300C310 ${c} 312 ${k} 322 ${k}H400" fill="none" stroke="#9DBB7A" stroke-width="4"/>
    <path d="M27 ${y(8.2)}h6V232h-6z" fill="#F4F1E8"/>${Array.from({length: 6}, (_, j) => `<path d="M27 ${y(8.2)+4+j*24}h6v11h-6z" fill="#C93A50"/>`).join("")}
    <g clip-path="url(#escag)"><path d="M0 ${hi}H400V${lo}H0Z" fill="#CFEAF2" opacity=".28"/><path class="ola b" d="${ola(-1.5, 5)}" fill="#7FC0CB" opacity=".75"/><path class="ola" d="${ola(1.5, 4)}" fill="url(#esca)" opacity=".88"/></g>
    ${marca(7.8, "7,80")}${marca(7.1, "7,10 peligro")}
    <g font-size="11.5" font-weight="700" fill="#fff" stroke="#3A2C20" stroke-width="2.6" paint-order="stroke" text-anchor="middle"><text x="178" y="232">Orillas</text><text x="268" y="232">Calles bajas</text><text x="354" y="232">Centro</text></g>
  </svg><div class="num"><b>${fmt(H.h)}<small>m</small></b><span>Río Babahoyo, ${H.src === "estimado" ? `estimado ± ${fmt(H.u,1)} m` : esc(H.txt)}</span></div></div>`;
}

// ---------- Íconos ----------
const svg = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO = { lib: svg('<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.500 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/>'), pin: svg('<path d="M12 21c4.500-5 7-8.300 7-11.500a7 7 0 0 0-14 0C5 12.700 7.500 16 12 21z"/><path d="M12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"/>'), voz: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'), parar: svg('<path d="M7 7h10v10H7z"/>'), casa: svg('<path d="M4 10.5 12 4l8 6.5V17H4z"/><path d="M10 17v-4h4v4M3 21c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0"/>'), via: svg('<path d="M8 3 4 21M16 3l4 18M12 4v3M12 10.5v3M12 17v3"/>'), tel: svg('<path d="M6.5 3.5 9 4l1.2 4-2 1.6a12 12 0 0 0 6.2 6.2l1.6-2 4 1.2.5 2.5c0 1.6-1.4 3-3 3C10.500 20 4 13.500 3.500 6.500c0-1.600 1.400-3 3-3z"/>'), alb: svg('<path d="M12 4 3 20h18z"/><path d="M12 11l-4 9M12 11l4 9"/>') };

// ---------- Aviso de datos viejos ----------
function viejo(){
  const h = (Date.now() - new Date(B.S.fecha_consulta)) / 36e5; if (!(h > 20)) return "";
  return `<div class="rapid" role="alert"><b>Datos de hace ${h > 48 ? Math.floor(h/24) + " días" : pct(h) + " horas"}</b><p>La revisión automática no se ha actualizado. Confirme la situación con el 911 o la Alcaldía.</p></div>`;
}

// ---------- Pronóstico de 10 días (barra = margen del modelo) ----------
function dias10(){
  const C = B.C, e = B.est; if (!C || !e) return "";
  const qs = C.est.babahoyo.qs || C.est.babahoyo.q, lo = 5.4, hi = 8.2, X = v => Math.max(0, Math.min(100, (v-lo)/(hi-lo)*100));
  const rows = C.dias.slice(e.i, e.i+10).map((d,j) => ({ d, j, h: qs[e.i+j] ? B.stageOf(qs[e.i+j]) : null, ag: (C.aguajes||[]).some(a => d >= a[0] && d <= a[1]) })).filter(r => r.h != null).map(r => ({ ...r, up: r.h + e.u + (r.ag ? (C.modelo_nivel.aguaje_m||0) : 0) }));
  const top = rows.reduce((a,b) => b.h > a.h ? b : a, rows[0]), last = rows[rows.length-1];
  const frase = top.j === 0 ? `El nivel estimado baja desde hoy: de ${fmt(rows[0].h)} a ${fmt(last.h)} m en ${rows.length} días.` : `El nivel estimado llega a su máximo el ${dia(top.d)}, con ${fmt(top.h)} m, y luego baja.`;
  const pc = rows.reduce((a,b) => b.up > a.up + 0.005 ? b : a, rows[0]);
  const peor = pc.up >= 7.1 ? ` Con el margen del modelo${pc.ag ? " y el aguaje" : ""}, en el peor caso podría llegar a ${fmt(pc.up)} m ${pc.j ? `el ${dia(pc.d)}` : "hoy"}, sobre el umbral de peligro de 7,10 m.` : "";
  return `<h3>Los próximos 10 días</h3><p class="lead">${frase}${peor}</p>
  <div class="d10" role="list">${rows.map(r => { const { ag, up } = r, [n,c] = [stageName(r.h), SEM[stageName(r.h)][1]];
    return `<div role="listitem"><span class="dd">${r.j ? dia(r.d) : "Hoy"}${ag ? `<small>aguaje</small>` : ""}</span><span class="rg" aria-hidden="true"><i class="um" style="left:${X(7.1)}%"></i><i class="mg" style="left:${X(r.h-e.u)}%;width:${X(up)-X(r.h-e.u)}%"></i><i class="pt" style="left:${X(r.h)}%;background:${c}"></i></span><b>${fmt(r.h)} m</b><span class="et">${n}<small>hasta ${fmt(up)}</small></span></div>`; }).join("")}</div>
  <p class="mute">Punto: nivel estimado. Franja y «hasta»: margen del modelo (± ${fmt(e.u,1)} m, más en días de aguaje). Raya roja: umbral de peligro, 7,10 m. Es una estimación propia, no un pronóstico oficial.</p>`;
}
const dia = d => new Date(d+"T12:00:00").toLocaleDateString("es-EC",{weekday:"short",day:"numeric"}).replace(/[.,]/g,"");

// ---------- Mi barrio ----------
const pickAlb = al => al.find(x => x.open && x.safe) || al.find(x => x.open) || al.find(x => !x.shut && x.safe) || al.find(x => !x.shut) || al[0];
function resumenBarrio(s){
  const H = hoy(), worst = H.h + H.u, p = B.sectorPct(s, H.h), pw = B.sectorPct(s, worst), unc = (s.low||0) >= 0.5, ll = avisoLluvia(), lv = B.lluviaVencida(), of = oficialEn(s);
  const v = of?.des ? ["El río está desbordado en este barrio","#C93A50"] : p >= 10 ? ["Hay riesgo hoy","#C93A50"] : unc ? ["Zona baja: dato incierto","#5B7383"] : pw >= 10 ? ["Puede mojarse hoy","#C9551A"] : ll ? ["El río no llega hoy, según el modelo; cuidado con la lluvia","#8A5A00"] : ["Sin agua del río hoy, según el modelo","#23805B"];
  const alb = pickAlb(B.D.lug.albergues.map(a => ({ a, d: km([s.lon,s.lat],[a.lon,a.lat]), shut: B.albClosed(a), open: B.albOpen(a), safe: a.u > worst+0.3 })).sort((x,y)=>x.d-y.d));
  const via = B.D.rutas.map(r => ({ r, st: B.routeStatus(r, hoy().h), d: routeKm(s, r) })).sort((a,b)=>a.d-b.d), sal = via.find(x=>x.st.k==="ok") || via.find(x=>x.st.k==="restringida");
  return { H, worst, p, pw, unc, v, alb, sal, ll, lv, of };
}
function msgBarrio(s){
  const r = resumenBarrio(s);
  return `${s.name}, Babahoyo (${new Date().toLocaleDateString("es-EC",{day:"numeric",month:"long"})}): ${r.v[0].toLowerCase()}. ${r.of ? `Reporte oficial: ${r.of.txt}. ` : ""}Río ${r.H.src === "estimado" ? "estimado" : "reportado"} en ${fmt(r.H.h)} m, con margen de ${fmt(r.H.u,r.H.u<0.1?2:1)} m. ` + (r.ll ? `${r.ll} Las calles pueden anegarse por la lluvia aunque el río no llegue. ` : r.lv ? `${r.lv} ` : "")
    + (r.alb.shut ? "No hay albergue abierto confirmado: llamar al 911. " : `Albergue ${r.alb.open ? "abierto según el último reporte" : "sin confirmar"}: ${r.alb.a.n}. `)
    + (r.sal ? `${r.sal.r.name}: ${r.sal.st.k === "ok" ? "habilitada" : "paso restringido"}, ${r.sal.st.e ? `reporte ${r.sal.st.e.txt}` : "reporte sin fecha"}${r.sal.st.e?.dias === 0 ? "" : "; confirmar antes con el 911"}. ` : "Sin salida con paso confirmado. ") + "Emergencias: 911.";
}
function renderMio(){
  renderNoche(); renderHacer(); if (leyendo && miSector()?.id !== vozSid) callar();
  vozSid = miSector()?.id;
  const el = $("mio"); if (!el) return; const s = B.D.sect.find(x => String(x.id) === (LS.get("bbh_sector") ?? ""));
  if (!s) { el.innerHTML = `<div class="mio"><b class="mt">Mi barrio</b><label class="mute" for="msel">Elíjalo una vez y aquí verá su riesgo, su albergue y su salida.</label><select id="msel"><option value="">Elegir barrio o ciudadela</option>${sectorOptions("")}</select></div>`; return; }
  const r = resumenBarrio(s);
  el.innerHTML = `<div class="mio" style="--c:${r.v[1]}"><div class="mh"><b class="mt">${esc(s.name)}</b><button class="lnk" data-go="cambiar">Cambiar</button></div>
    <div class="mv">${esc(r.v[0])}</div>
    <dl>${r.of ? `<dt>Reporte oficial</dt><dd>${esc(r.of.txt)}. ${link(B.C.sngr_url,"Ver el reporte")}</dd>` : ""}${r.ll ? `<dt>Lluvia</dt><dd>Hay un aviso vigente del INAMHI <span class="ll">${SOLO_RIO}</span></dd>` : r.lv ? `<dt>Lluvia</dt><dd>La app no tiene un aviso vigente <span class="ll">El último regía ${esc(avisoVencido().hasta)}. Puede haber uno nuevo: no dé por hecho que no va a llover.</span></dd>` : ""}<dt>Edificios con agua del río</dt><dd>${r.unc ? `${pct(r.p)} % hoy de los que se pueden evaluar. El ${pct(s.low*100)} % del barrio está en zona baja y no se puede estimar: pregunte al Municipio si su calle se anega.` : `${pct(r.p)} % hoy; ${pct(r.pw)} % en el peor caso del margen`}</dd>
    <dt>Albergue</dt><dd>${r.alb.shut ? `Ninguno abierto confirmado. Llame al 911.` : `${esc(r.alb.a.n)}, a ${fmt(r.alb.d,1)} km. ${r.alb.open ? "Abierto según el último reporte" : "Sin confirmar"}`}</dd>
    <dt>Salida</dt><dd>${r.sal ? `${esc(r.sal.r.name)}. ${esc(r.sal.st.t)}${B.edadVia(r.sal.st)}` : "Ninguna con paso confirmado"}</dd></dl>
    <div class="mb"><button class="wbtn" data-go="sim" data-sid="${s.id}">Ver en el mapa 3D</button><a class="wbtn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msgBarrio(s))}">Avisar por WhatsApp</a></div><button class="wbtn tjo" data-tj="abrir">Tarjeta de emergencia para guardar sin internet</button></div>`;
}

// El resumen nombra el día en que se revisaron los datos: en la mañana, antes de la primera revisión, todavía es el de ayer.
function tituloResumen(){
  const d = new Date(B.S.fecha_consulta); if (isNaN(d) || d.toDateString() === new Date().toDateString()) return "Resumen de hoy";
  return `Resumen del ${d.toLocaleDateString("es-EC",{weekday:"long",day:"numeric",month:"long"}).replace(",","")}`;
}

// ---------- Tarjeta de emergencia: una sola pantalla para guardar como captura y usar sin internet ----------
// Todas las fechas van completas («29 de diciembre»), nunca «hoy» ni «ayer»: la captura se lee días después.
const RUMBO = ["al norte","al noreste","al este","al sureste","al sur","al suroeste","al oeste","al noroeste"];
const rumbo = (a, b) => RUMBO[Math.round(((Math.atan2((b[0]-a[0])*Math.cos(a[1]*Math.PI/180), b[1]-a[1])*180/Math.PI)+360)%360/45)%8];
const fam = () => { try { return JSON.parse(LS.get("bbh_fam") || "{}") || {}; } catch(e) { return {}; } };
const fechaRep = e => e ? `reporte del ${e.fecha}${e.hora ? `, ${e.hora}` : ""}` : "reporte sin fecha";
const salCorta = n => { const [a, b] = n.split(/:\s*/), h = /hacia (.+)$/.exec(b || ""); return h ? `${a}, hacia ${h[1]}` : n; };
function datosTarjeta(s){
  const H = hoy(), worst = H.h + H.u, r = resumenBarrio(s), hoyTxt = new Date().toLocaleDateString("es-EC",{day:"numeric",month:"long",year:"numeric"});
  const alb = B.D.lug.albergues.map(a => ({ a, d: km([s.lon,s.lat],[a.lon,a.lat]), shut: B.albClosed(a), open: B.albOpen(a), safe: a.u > worst+0.3 })).filter(x => !x.shut).sort((x,y)=>x.d-y.d);
  const a1 = alb.length ? pickAlb(alb) : null, a2 = a1 && alb.find(x => x !== a1 && x.open);
  const lin = x => `${x.a.n}, a ${fmt(x.d,1)} km ${rumbo([s.lon,s.lat],[x.a.lon,x.a.lat])}. ${x.open ? `Abierto, ${fechaRep(B.repEdad(B.albLive(x.a)?.estado))}` : "Sin confirmar que esté abierto"}`;
  const L10 = Math.max(6, s.u10), L50 = Math.max(L10, Math.min(s.u50, 8.5));
  const niv = (s.low||0) >= 0.5 ? ["Su barrio está en zona baja y la app no puede dar un nivel de aviso fiable."]
    : s.u10 > 9 ? ["Según el modelo, el río no llega a su barrio, pero la lluvia puede anegar calles."]
    : L50 <= H.h ? [`Río a ${fmt(L50)} m: salen todos. El modelo indica que ya se alcanzó: si su casa es baja, llame al 911 y coordine la salida.`]
    : L10 <= H.h ? [`Río a ${fmt(L10)} m: salen adultos mayores, niños y enfermos. El modelo indica que ya se alcanzó: si su casa es baja, prepare la salida y llame al 911.`, `Río a ${fmt(L50)} m: salen todos.`]
    : L50 - L10 < 0.05 ? [`Río a ${fmt(L10)} m: salen todos.`]
    : [`Río a ${fmt(L10)} m: salen adultos mayores, niños y enfermos.`, `Río a ${fmt(L50)} m: salen todos.`];
  if (r.of?.des) niv.unshift(`Reporte oficial del ${fechaFila(r.of.r)}: río desbordado en este barrio. Si vive junto a la orilla o el agua llega a su calle, salga sin esperar estos niveles.`);
  return { hoyTxt, alb: a1 ? [lin(a1), ...(a2 ? [`Otra opción: ${lin(a2)}`] : [])] : ["No hay uno abierto confirmado. Llame al 911."],
    sal: r.sal ? `${salCorta(r.sal.r.name)}. ${r.sal.st.k === "ok" ? "Habilitada" : "Paso restringido"}, ${fechaRep(r.sal.st.e)}` : "Ninguna con paso confirmado. Llame al 911.",
    niv, ref: `Al hacer esta tarjeta, el río ${H.src === "estimado" ? "se estimaba" : "se reportó"} en ${fmt(H.h)} m. Niveles del modelo, margen ± ${fmt(B.est?.u ?? 0.6,1)} m.` };
}
const AGUA = "Si el agua ya sube en su calle, no espere: llame al 911 y no cruce agua en movimiento.";
function textoTarjeta(s){
  const t = datosTarjeta(s), f = fam();
  return [`Plan de emergencia de mi familia. ${s.name}, Babahoyo (${t.hoyTxt}).`, f.punto ? `Punto de encuentro: ${f.punto}.` : "", f.tel ? `Contacto familiar: ${f.tel}.` : "", `Albergue: ${t.alb[0]}.`, `${/^Salida/.test(t.sal) ? "" : "Salida: "}${t.sal.replace(/\.$/,"")}.`, `Cuándo salir: ${t.niv.join(" ")} ${AGUA}`, "Confirme albergue y vía con el 911 antes de ir. Emergencias: 911. Bomberos: 05 273 7456."].filter(Boolean).join("\n");
}
function abrirTarjeta(){
  const s = miSector(); if (!s) return; const t = datosTarjeta(s), f = fam(), d = $("tarj");
  d.innerHTML = `<div class="tj"><div class="tjh"><div><span>Plan de emergencia</span><h2 id="tjt">${esc(s.name)}</h2></div><b>911</b></div>
    <dl><dt><label for="tjp">Punto de encuentro</label></dt><dd><input id="tjp" maxlength="60" autocomplete="off" placeholder="Escriba un lugar alto y cercano" value="${esc(f.punto||"")}"></dd>
    <dt><label for="tjc">Contacto familiar</label></dt><dd><input id="tjc" maxlength="60" autocomplete="off" placeholder="Nombre y teléfono" value="${esc(f.tel||"")}"></dd>
    <dt>Cuándo salir</dt><dd>${t.niv.map(x=>`<p>${esc(x)}</p>`).join("")}<p class="tjs">${AGUA} ${esc(t.ref)}</p></dd>
    <dt>Albergue</dt><dd>${t.alb.map(x=>`<p>${esc(x)}${/\.$/.test(x)?"":"."}</p>`).join("")}</dd>
    <dt>Salida</dt><dd><p>${esc(t.sal)}${/\.$/.test(t.sal)?"":"."}</p></dd>
    <dt>Teléfonos</dt><dd><p><span>Bomberos 05 273 7456</span> <span>Alcaldía 05 273 4828</span></p></dd></dl>
    <p class="tjf">Hecha el ${esc(t.hoyTxt)}. Albergues y vías cambian: confirme con el 911. No es una orden oficial.</p></div>
    <div class="tjb"><p><b>Tómele una captura de pantalla.</b> Así la tiene aunque se quede sin internet. Lo que escriba se guarda solo en este dispositivo.</p>
    <a class="wbtn wa" id="tjwa" target="_blank" rel="noopener">Enviar por WhatsApp</a><button class="wbtn" data-tj="x">Cerrar</button></div>`;
  $("tjwa").href = `https://wa.me/?text=${encodeURIComponent(textoTarjeta(s))}`;
  if (!d.open) d.showModal(); d.scrollTop = 0; d.focus();
}
$("tarj").addEventListener("input", () => { LS.set("bbh_fam", JSON.stringify({ punto: $("tjp").value.trim(), tel: $("tjc").value.trim() })); const s = miSector(); if (s) $("tjwa").href = `https://wa.me/?text=${encodeURIComponent(textoTarjeta(s))}`; });
document.addEventListener("click", e => { const b = e.target.closest("[data-tj]"); if (b) b.dataset.tj === "x" ? $("tarj").close() : abrirTarjeta(); });

// ---------- Necesito ayuda: qué decir al 911 y mensaje con la ubicación (SMS o WhatsApp). La app no avisa a nadie por su cuenta. ----------
const AY = document.body.appendChild(Object.assign(document.createElement("dialog"), { id: "ayu", tabIndex: -1 })); AY.setAttribute("aria-labelledby", "ayt");
const CON = ["Niños","Adultos mayores","Una embarazada","Alguien que no puede caminar","Alguien herido o enfermo"], ALTO = ["No ha entrado","Al tobillo","A la rodilla","A la cintura","Más arriba"];
let ay = { con: [], agua: "", n: "", gps: null }, vigia = null;
const h24 = t => new Date(t).toLocaleTimeString("es-EC",{hour:"2-digit",minute:"2-digit",hour12:false}).replace(":","h");
const ayBarrio = () => ay.sid ? B.D.sect.find(x => String(x.id) === ay.sid) : null;
const ayCoord = () => `${ay.gps.lat.toFixed(5)}, ${ay.gps.lon.toFixed(5)}`;
function ayDatos(){
  const s = ayBarrio(), dir = (LS.get("bbh_dir") || "").trim();
  return [ [dir, s && `barrio ${s.name}`].filter(Boolean).join(", ") || (ay.gps ? "" : "falta su dirección o barrio"), ay.gps ? `Coordenadas ${ayCoord()}` : "",
    ay.n ? `Somos ${ay.n} ${ay.n === "1" ? "persona" : "personas"}` : "", ay.con.length ? `Hay: ${ay.con.join(", ").toLowerCase()}` : "", ay.agua ? (ay.agua === ALTO[0] ? "El agua no ha entrado a la casa" : ay.agua === ALTO[4] ? "El agua pasa de la cintura" : `El agua llega ${ay.agua.toLowerCase()}`) : "" ];
}
function ayMsg(){
  const [l, , ...r] = ayDatos();
  return [`NECESITO AYUDA por inundación${ay.lejos ? "" : " en Babahoyo"}.`, l && !/^falta/.test(l) ? `Estoy en: ${l}.` : "", ay.gps ? `Mi ubicación a las ${h24(ay.gps.t)} (margen ${Math.round(ay.gps.m)} m): https://maps.google.com/?q=${ay.gps.lat.toFixed(5)},${ay.gps.lon.toFixed(5)}` : "", ...r.filter(Boolean).map(x => x + "."), "Llame al 911 y dé estos datos."].filter(Boolean).join("\n");
}
function ayPinta(){
  const d = ayDatos(), g = ay.gps;
  $("aydi").innerHTML = `<p>«Necesito rescate por inundación${ay.lejos ? "" : " en Babahoyo"}.»</p>` + d.filter(Boolean).map(x => `<p${/^falta/.test(x) ? ' class="falta"' : ""}>${esc(x[0].toUpperCase() + x.slice(1))}.</p>`).join("");
  const m = encodeURIComponent(ayMsg()); $("aysms").href = `sms:?&body=${m}`; $("aywa").href = `https://wa.me/?text=${m}`;
  if (g) $("aygm").textContent = `Ubicación tomada a las ${h24(g.t)}, con un margen de ${Math.round(g.m)} m.${g.m > 100 ? " Es poco precisa: escriba también su dirección." : ""}${Date.now() - g.t > 6e5 ? " Ya es vieja: tómela otra vez si se movió." : ""}`;
}
function ayGps(){
  const b = $("aygps"), no = t => { b.disabled = false; $("aygm").textContent = t; };
  if (!navigator.geolocation) return no("Este navegador no da la ubicación. Escriba su dirección y elija su barrio.");
  b.disabled = true; $("aygm").textContent = "Buscando su ubicación. Sin internet puede tardar hasta un minuto; acérquese a una ventana.";
  let mejor = null; const fin = () => { if (vigia == null) return; navigator.geolocation.clearWatch(vigia); vigia = null; clearTimeout(tope); b.disabled = false; b.textContent = "Tomar mi ubicación otra vez"; };
  const tope = setTimeout(() => { fin(); if (!mejor) no("No se pudo tomar la ubicación. Escriba su dirección y elija su barrio."); }, 6e4);
  vigia = navigator.geolocation.watchPosition(p => {
    const c = p.coords; if (mejor && c.accuracy >= mejor.m) return;
    mejor = ay.gps = { lat: c.latitude, lon: c.longitude, m: c.accuracy, t: p.timestamp || Date.now() };
    const s = nearestSector(c.longitude, c.latitude), dk = km([s.lon,s.lat],[c.longitude,c.latitude]);
    if (dk < 1) { ay.sid = String(s.id); $("aysel").value = ay.sid; } else if (dk > 4) { ay.sid = ""; $("aysel").value = ""; }
    ay.lejos = dk > 15; ayPinta(); if (c.accuracy <= 25) fin();
  }, e => { if (e.code === 3 && !mejor) return; fin(); if (!mejor) no(e.code === 1 ? "La ubicación está bloqueada aquí. Escriba su dirección y elija su barrio, o permita la ubicación en los ajustes del navegador." : "No se pudo tomar la ubicación. Escriba su dirección y elija su barrio."); }, { enableHighAccuracy: true, timeout: 55000, maximumAge: 0 });
}
function abrirAyuda(){
  if (!B.D?.sect) return; ay.sid ??= LS.get("bbh_sector") || "";
  AY.innerHTML = `<div class="ayh"><h2 id="ayt">Necesito ayuda</h2><button class="ayx" data-ay="x" aria-label="Cerrar">✕</button></div>
  <div class="ayb"><a class="ay911" href="tel:911">${ICO.tel}Llamar al 911</a>
  <p class="ayn"><b>Esta app no avisa al 911 ni a los bomberos.</b> Si hay peligro, llame ya. Llene lo demás solo si tiene tiempo.</p>
  <h3>Lea esto al 911</h3><div id="aydi" class="aydi" aria-live="polite"></div>
  <button class="wbtn" id="aygps" data-ay="gps">${ay.gps ? "Tomar mi ubicación otra vez" : "Agregar mi ubicación"}</button><p id="aygm" class="mute" role="status"></p>
  <label for="aydir">Dirección o algo que se vea desde afuera</label><input id="aydir" maxlength="120" autocomplete="off" placeholder="Calle, color de la casa, qué hay al lado" value="${esc(LS.get("bbh_dir") || "")}">
  <label for="aysel">Barrio</label><select id="aysel"><option value="">Elegir barrio</option>${sectorOptions(ay.sid)}</select>
  <label for="aynum">Cuántas personas son</label><input id="aynum" type="number" inputmode="numeric" min="1" max="99" value="${esc(ay.n)}">
  <fieldset><legend>Quiénes necesitan más ayuda</legend>${CON.map(x => `<label class="chk"><input type="checkbox" name="aycon" value="${x}" ${ay.con.includes(x)?"checked":""}><span>${x}</span></label>`).join("")}</fieldset>
  <fieldset><legend>Hasta dónde llega el agua</legend>${ALTO.map(x => `<label class="chk"><input type="radio" name="ayagua" value="${x}" ${ay.agua === x?"checked":""}><span>${x}</span></label>`).join("")}</fieldset>
  <h3>Avise a su familia o a un vecino</h3><a class="wbtn" id="aysms">Enviar por mensaje de texto (SMS)</a><a class="wbtn wa" id="aywa" target="_blank" rel="noopener">Enviar por WhatsApp</a>
  <p class="mute">El SMS puede salir con poca señal y sin datos móviles. Usted elige a quién se envía.</p>
  <h3>Mientras llega la ayuda</h3><ol class="steps"><li>Suban a lo más alto con salida al exterior. No se encierren en un tumbado sin salida.</li><li>No entren al agua ni toquen cables o aparatos mojados.</li><li>Háganse ver: linterna, silbato o una tela de color en la ventana.</li><li>Ahorren batería: bajen el brillo y usen el teléfono solo para pedir ayuda.</li></ol>
  <p class="mute">Orientación de la app, no una orden oficial. Si el 911 indica otra cosa, haga eso. La dirección se guarda solo en este dispositivo y la ubicación no se guarda.</p></div>`;
  ayPinta(); if (!AY.open) AY.showModal(); AY.scrollTop = 0; AY.focus();
}
AY.addEventListener("input", e => { const t = e.target;
  if (t.id === "aydir") LS.set("bbh_dir", t.value.trim()); if (t.id === "aysel") ay.sid = t.value; if (t.id === "aynum") ay.n = /^[1-9]\d?$/.test(t.value) ? t.value : "";
  if (t.name === "aycon") ay.con = [...AY.querySelectorAll("[name=aycon]:checked")].map(x => x.value); if (t.name === "ayagua") ay.agua = t.value; ayPinta(); });
AY.addEventListener("close", () => { if (vigia != null) { navigator.geolocation.clearWatch(vigia); vigia = null; } });
document.addEventListener("click", e => { const b = e.target.closest("[data-ay]"); if (!b) return; const k = b.dataset.ay; k === "x" ? AY.close() : k === "gps" ? ayGps() : abrirAyuda(); });

// ---------- Qué cambió desde su última visita ----------
function foto(){
  const S = B.S, v = Object.fromEntries((S.vias||[]).map(x => [x.id, x.estado])), rows = sngrRows();
  return { at: S.fecha_consulta, h: +hoy().h.toFixed(2), st: semaforo().st, des: rows.filter(r=>r.estado==="Desbordado").length, desB: rows.filter(r=>r.estado==="Desbordado" && r.lugar.startsWith("Babahoyo – ")).map(r=>`${r.rio} en ${sitio(r).split(",")[0]}`), up: rows.filter(r=>/aumento/i.test(r.estado)).length, v, alb: B.D.lug.albergues.filter(B.albClosed).map(a=>a.n) };
}
let cambios = null, visto = null;
function renderCambios(){
  const el = $("cambios"); if (!el || !B.C || !B.est || !B.S.nivel_rio || B.S.fecha_consulta < "2026-12-21") return;
  if (visto === null) { try { visto = JSON.parse(LS.get("bbh_visto") || "0"); } catch(e) { visto = 0; } }
  const n = foto(), o = visto;
  if (o && o.at !== n.at) { const c = [];
    if (o.st !== n.st) c.push(`El semáforo pasó de ${SEM[o.st]?.[0].toLowerCase()} a ${SEM[n.st][0].toLowerCase()}.`);
    if (Math.abs(o.h - n.h) >= 0.03) c.push(`El nivel del río ${n.h > o.h ? "subió" : "bajó"} ${pct(Math.abs(n.h-o.h)*100)} cm: de ${fmt(o.h)} a ${fmt(n.h)} m.`);
    if (Array.isArray(o.desB)) { const nu = n.desB.filter(x => !o.desB.includes(x)), ya = o.desB.filter(x => !n.desB.includes(x));
      if (nu.length) c.push(`Nuevo desborde en el cantón: ${nu.join("; ")}.`); if (ya.length) c.push(`Ya no figura como desbordado en el reporte: ${ya.join("; ")}.`); }
    if (o.des !== n.des) c.push(`Ríos o esteros desbordados en la provincia: de ${o.des} a ${n.des}.`);
    for (const r of B.D.rutas) if (o.v?.[r.id] && n.v[r.id] && o.v[r.id] !== n.v[r.id]) c.push(`${r.name}: de ${o.v[r.id]} a ${n.v[r.id]}.`);
    for (const a of n.alb) if (!(o.alb||[]).includes(a)) c.push(`Cerró un albergue: ${a}.`);
    cambios = c;
    el.innerHTML = `<div class="cam"><b>Desde su última visita</b> ${c.length ? `<ul>${c.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>` : "no hubo cambios importantes."}</div>`;
  }
  LS.set("bbh_visto", JSON.stringify(n));
}

// ---------- Asistente: barrio, salir, albergue ----------
let wizState = null, here = null;
function sectorOptions(sel){
  return B.D.sect.slice().sort((a,b)=>a.name.localeCompare(b.name,"es")).map(s=>`<option value="${s.id}" ${sel!=="" && sel!=null && String(sel)===String(s.id)?"selected":""}>${esc(s.name)}</option>`).join("");
}
function nearestSector(lon, lat){ return B.D.sect.slice().sort((a,b)=>km([a.lon,a.lat],[lon,lat])-km([b.lon,b.lat],[lon,lat]))[0]; }
function routeKm(s, r){ let m = 1e9; for (const p of r.coords) m = Math.min(m, km([s.lon,s.lat], p)); return m; }
function renderWiz(){
  const w = $("wiz"); if (!w) return;
  const { ask, sid } = wizState, s = B.D.sect.find(x => String(x.id) === String(sid ?? ""));
  const titles = { barrio:"¿Mi barrio se inunda?", salir:"¿Puedo salir ahora?", albergue:"¿Dónde está mi albergue?" };
  let body = "";
  if (s) {
    const H = hoy(), worst = H.h + H.u;
    const p = B.sectorPct(s, H.h), pw = B.sectorPct(s, worst), L10 = Math.max(6, s.u10);
    if (ask === "barrio") {
      const of = oficialEn(s), yes = of?.des || p >= 10, maybe = !yes && pw >= 10, unc = !yes && !maybe && s.low >= 0.5;
      const ll = avisoLluvia(), c = yes ? "#D9475C" : maybe ? "#F07832" : unc ? "#6E8796" : ll ? "#F2C14E" : "#2F9E72";
      body = `<div class="ans" style="--c:${c}"><b>${of?.des ? "Sí: el río está desbordado en este barrio" : yes ? "Sí, hay riesgo hoy" : maybe ? "Puede mojarse hoy" : unc ? "Dato incierto: zona baja" : ll ? "El río no llega hoy, pero la lluvia puede anegar calles" : "El río no llega hoy, según el modelo"}</b>
        ${of ? `<p><b>Reporte oficial:</b> ${esc(of.txt)}. ${link(B.C.sngr_url,"Ver el reporte")}</p>` : ""}
        ${ll ? `<p><b>Lluvia:</b> ${esc(ll)} ${SOLO_RIO}</p>` : ""}
        <p>Con el río a ${fmt(H.h)} m (${esc(H.txt)}) tendrían agua del río cerca del <b>${pct(p)} %</b> de los edificios evaluables de ${esc(s.name)}. En el peor caso del margen (${fmt(worst)} m), el <b>${pct(pw)} %</b>.</p>
        ${s.u10 > 9 ? "" : `<p>Las primeras casas se mojan con el río a <b>${fmt(L10)} m</b>${H.h < L10 ? ` (faltan ${pct((L10-H.h)*100)} cm)` : ""}; la mitad del sector con <b>${s.u50 > 9 ? "más de 9" : fmt(s.u50)} m</b>.</p>`}
        ${s.low >= 0.1 ? `<p class="mute">${pct(s.low*100)} % del sector está en zona baja de dato incierto (gris azulado en el mapa). El relieve lo pone bajo el nivel normal del río, pero puede estar protegido por bordes o rellenos. Si usted vive ahí, consulte al Municipio si su calle se anega.</p>` : ""}</div>
        <div class="meter">${[6,6.5,7,7.5,8,8.5].map(L=>`<div><i style="height:${Math.max(3,B.sectorPct(s,L))}%;background:${L<=H.h?c:"#7f97a8"}"></i><span>${fmt(L,1)}</span></div>`).join("")}</div>
        <div class="mute" style="font-size:12.5px">Barras: % de edificios del sector con agua según el nivel del río (en metros).</div>
        <h4>Qué hacer</h4><ol class="steps">${acciones(etapaPara(s, semaforo().st)).map(a=>`<li>${esc(a)}</li>`).join("")}</ol>
        <button class="wbtn" data-go="sim">Ver mi barrio en el mapa 3D con el agua de hoy</button>`;
    } else if (ask === "salir") {
      const rs = B.D.rutas.map(r => ({ r, st: B.routeStatus(r, hoy().h), d: routeKm(s, r) })).sort((a,b)=>a.d-b.d);
      const ok = rs.filter(x => x.st.k === "ok"), rest = rs.filter(x => x.st.k === "restringida");
      const best = ok[0] || rest[0], sinR = rs.filter(x => x.st.k === "sinreporte");
      const of = oficialEn(s), wetHere = p >= 30;
      const verdict = !best ? ["No hay una salida con paso confirmado. No salga de la ciudad sin consultar al 911.","#D9475C"]
        : best.st.k === "ok" && best.st.e?.dias !== 0 ? [`Confirme antes con el 911: la ${best.r.name.split(":")[0].toLowerCase()} estaba habilitada${best.st.e ? ` ${best.st.e.cuando}` : ""}, pero no hay un reporte de hoy.`,"#F2C14E"]
        : best.st.k === "ok" ? [`Sí, con precaución, por la ${best.r.name.split(":")[0].toLowerCase()}.`,"#2F9E72"]
        : [`Solo si es indispensable: la ${best.r.name.split(":")[0].toLowerCase()} tiene paso restringido. Consulte antes al 911.`,"#C9551A"];
      body = `<div class="ans" style="--c:${verdict[1]}"><b>${esc(verdict[0])}</b>
        ${of?.des ? `<p><b>El río está desbordado en su barrio</b>, según el reporte oficial. No cruce agua en movimiento: si su calle ya tiene agua, llame al 911 antes de salir.</p>` : ""}
        ${wetHere ? `<p>Ojo: su sector ya tendría agua en las calles (${pct(p)} % de edificios). Salga a pie por calles altas o espere ayuda; no cruce agua en movimiento.</p>` : ""}
        ${best ? `<p>${esc(best.r.name)}. ${esc(best.st.t)}.</p>${B.edadVia(best.st)}${B.detalleVia(best.st.v)}<a class="wbtn" href="tel:911">Llamar al 911</a>` : ""}</div>
        <ul class="clean">${rs.map(x=>`<li class="item" data-route="${esc(x.r.id)}"><span class="tag" style="background:${x.st.c}">${esc(x.st.t)}</span><div class="t">${esc(x.r.name)}</div><div class="mute">A ${fmt(x.d,1)} km de ${esc(s.name)}${x.st.e && ["ok","restringida","cerrada"].includes(x.st.k) ? ` · reporte ${esc(x.st.e.txt)}` : ""}</div></li>`).join("")}</ul>
        <div class="mute" style="font-size:12.5px">${sinR.length?`${sinR.length} salidas no tienen reporte reciente: eso no significa que estén libres. `:""}Estado según reportes de vías y el modelo. Confirme con el ECU 911, la ANT o el MTOP antes de viajar.</div>`;
    } else {
      const al = B.D.lug.albergues.map((a,j) => ({ a, j, d: km([s.lon,s.lat],[a.lon,a.lat]), shut: B.albClosed(a), open: B.albOpen(a), safe: a.u > worst + 0.3 })).sort((x,y)=>x.d-y.d);
      const best = pickAlb(al), x911 = best.shut;
      body = `<div class="ans" style="--c:#27A6A6"><b>${esc(best.a.n)}</b><p>${x911?`No hay un albergue abierto confirmado. <b>Llame al 911</b> para que le indiquen a dónde ir. `:best.open?"Abierto según el último reporte oficial. ":"Sin confirmar que esté abierto: llame antes al 911. "}A ${fmt(best.d,1)} km en línea recta de ${esc(s.name)}. Su terreno se mojaría recién con el río a ${fmt(best.a.u)} m.</p>
        <a class="wbtn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${best.a.lat},${best.a.lon}&travelmode=walking">Cómo llegar (abre Google Maps)</a><p class="mute">Google Maps no sabe qué calles tienen agua. Si encuentra agua en el camino, regrese y llame al 911.</p></div>
        <ul class="clean">${al.map(x=>{const lv=B.albLive(x.a);return `<li class="item" data-alb="${x.j}"><div class="t">${esc(x.a.n)}${x.shut?" (cerrado)":""}</div><div class="mute">${fmt(x.d,1)} km · ${esc(lv?lv.estado:x.a.e)}</div></li>`}).join("")}</ul>
        <div class="mute" style="font-size:12.5px">Confirme con el 911 o el Municipio que el albergue esté abierto antes de ir.</div>`;
      setTimeout(() => showSel(s, { alb: best.a }), 0);
    }
    if (ask === "salir") { const r = B.D.rutas.map(r=>({r,d:routeKm(s,r)})).sort((a,b)=>a.d-b.d)[0]; setTimeout(() => showSel(s, { route: (B.D.rutas.map(r=>({r,st:B.routeStatus(r, hoy().h),d:routeKm(s,r)})).filter(x=>x.st.k==="ok"||x.st.k==="restringida").sort((a,b)=>a.d-b.d)[0]||{r:r.r}).r }), 0); }
    if (ask === "barrio") setTimeout(() => showSel(s, {}), 0);
  }
  w.innerHTML = `<div class="wiz">
    <div class="wh"><b>${titles[ask]}</b><button class="x" data-go="close" aria-label="Cerrar">✕</button></div>
    <label class="mute" for="wsel">Elija su barrio o ciudadela</label>
    <div class="wrow"><select id="wsel"><option value="">— Elegir —</option>${sectorOptions(sid)}</select></div>
    <div class="mute" style="font-size:12.5px">${sid ? "La app recuerda su barrio solo en este dispositivo." : "¿No ve su barrio? Elija el más cercano."}</div>
    ${body}${body && ask !== "barrio" ? `<button class="wbtn onlym" data-go="sel">Ver en el mapa</button>` : ""}</div>`;
}
document.addEventListener("click", e => {
  const a = e.target.closest("[data-ask]");
  if (a) { const prev = wizState?.sid || LS.get("bbh_sector") || ""; wizState = { ask: a.dataset.ask, sid: prev }; renderWiz(); $("wiz").scrollIntoView({behavior:"smooth", block:"start"}); return; }
  const g = e.target.closest("[data-go]"); if (!g) return;
  const k = g.dataset.go;
  if (k === "close") { wizState = null; $("wiz").innerHTML = ""; clearSel(); }
  if (k === "gps") {
    $("gpsmsg").textContent = "Buscando su ubicación…";
    if (!navigator.geolocation) { $("gpsmsg").textContent = "Su navegador no permite la ubicación. Elija su barrio en la lista."; return; }
    navigator.geolocation.getCurrentPosition(p => {
      const s = nearestSector(p.coords.longitude, p.coords.latitude);
      if (km([s.lon,s.lat],[p.coords.longitude,p.coords.latitude]) > 4) { $("gpsmsg").textContent = "Parece que no está en Babahoyo. Elija un barrio en la lista."; return; }
      here = true; wizState.sid = String(s.id); LS.set("bbh_sector", wizState.sid); renderWiz();
    }, () => { $("gpsmsg").textContent = "No se pudo obtener la ubicación (permiso denegado o no disponible aquí). Elija su barrio en la lista."; }, { timeout: 10000, maximumAge: 300000 });
  }
  if (k === "sim") { const s = B.D.sect.find(x => x.id == (g.dataset.sid || wizState?.sid)); B.setLevel(+hoy().h.toFixed(2)); B.openMap(() => { showSel(s, {}); B.map.flyTo({center:[s.lon,s.lat], zoom:15.8, pitch:62, bearing:-25, duration:2500}); }); }
  if (k === "sel" && lastSel) B.openMap(() => showSel(...lastSel));
  if (k === "cambiar") { LS.set("bbh_sector", ""); renderInicio(); }
});
document.addEventListener("change", e => {
  if (e.target.id === "wsel") { here = null; wizState.sid = e.target.value; LS.set("bbh_sector", e.target.value); renderWiz(); renderMio(); }
  if (e.target.id === "msel" && e.target.value) { LS.set("bbh_sector", e.target.value); renderMio(); if (wizState) { wizState.sid = e.target.value; renderWiz(); } }
  const b = e.target.closest?.("[data-bag]");
  if (b) { const set = new Set(JSON.parse(LS.get("bbh_bag") || "[]")); b.checked ? set.add(+b.dataset.bag) : set.delete(+b.dataset.bag); LS.set("bbh_bag", JSON.stringify([...set]));
    $("bagn").textContent = `${set.size} de ${BAG.length}`; $("bagbar").style.width = set.size/BAG.length*100 + "%"; }
});
document.addEventListener("click", e => {
  const r = e.target.closest("#wiz [data-route]"); if (r) { const s = B.D.sect.find(x=>x.id==wizState.sid); showSel(s, { route: B.D.rutas.find(x=>x.id===r.dataset.route) }); }
  const al = e.target.closest("#wiz [data-alb]"); if (al && !e.target.closest("a")) { const s = B.D.sect.find(x=>x.id==wizState.sid); showSel(s, { alb: B.D.lug.albergues[+al.dataset.alb] }); }
});

// ---------- Capas del mapa v4 ----------
let selMk = null, lastSel = null;
function clearSel(){ selMk?.remove(); selMk = null; B.map?.getSource("sel")?.setData({type:"FeatureCollection",features:[]}); }
function showSel(s, o){
  lastSel = [s, o]; const m = B.map; if (!m || !m.getSource("sel") || !mapVisible()) return;
  selMk?.remove(); const el = document.createElement("div"); el.className = "pulse"; el.innerHTML = `<i></i><span>${esc(s.name)}</span>`;
  selMk = new maplibregl.Marker({element: el}).setLngLat([s.lon, s.lat]).addTo(m);
  const f = []; let pts = [[s.lon, s.lat]];
  if (o.route) { f.push({type:"Feature",properties:{k:"route"},geometry:{type:"LineString",coordinates:o.route.coords}}); pts = pts.concat(o.route.coords); }
  if (o.alb) { f.push({type:"Feature",properties:{k:"alb"},geometry:{type:"LineString",coordinates:[[s.lon,s.lat],[o.alb.lon,o.alb.lat]]}}); pts.push([o.alb.lon, o.alb.lat]); }
  m.getSource("sel").setData({type:"FeatureCollection",features:f});
  if (pts.length > 1) { const b = pts.reduce((bb,p)=>[[Math.min(bb[0][0],p[0]),Math.min(bb[0][1],p[1])],[Math.max(bb[1][0],p[0]),Math.max(bb[1][1],p[1])]],[[180,90],[-180,-90]]); m.fitBounds(b, {padding:80, pitch:45, maxZoom:16, duration:1800}); }
  else m.flyTo({center:[s.lon,s.lat], zoom:15.5, pitch:60, duration:1800});
}
const rc = p => p>=60?"#D9475C":p>=30?"#F07832":p>=10?"#F2C14E":"#2F9E72";
function bubbles(){
  const m = B.map; if (!m || !m.getSource("secb")) return;
  m.getSource("secb").setData({type:"FeatureCollection",features:B.D.sect.map(s=>{const p=B.sectorPct(s,B.level);return {type:"Feature",properties:{n:s.n,c:(s.low||0)>=0.5?"#6E8796":rc(p),p:Math.round(p),name:s.name},geometry:{type:"Point",coordinates:[s.lon,s.lat]}}})});
}
function v4Map(m){
  if (m.getSource("sel")) return;
  m.addSource("secb",{type:"geojson",data:{type:"FeatureCollection",features:[]}});
  m.addLayer({id:"secb",type:"circle",source:"secb",paint:{"circle-color":["get","c"],"circle-radius":["interpolate",["linear"],["zoom"],11,["*",0.35,["sqrt",["get","n"]]],14,["*",0.9,["sqrt",["get","n"]]]],
    "circle-opacity":["interpolate",["linear"],["zoom"],12.5,0.55,14.6,0],"circle-stroke-color":"#fff","circle-stroke-width":1.2,"circle-stroke-opacity":["interpolate",["linear"],["zoom"],12.5,0.8,14.6,0]}},"bld");
  m.addSource("sel",{type:"geojson",data:{type:"FeatureCollection",features:[]}});
  m.addLayer({id:"selc",type:"line",source:"sel",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#fff","line-width":10,"line-opacity":0.9}});
  m.addLayer({id:"sell",type:"line",source:"sel",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":["match",["get","k"],"alb","#27A6A6","#4C83D1"],"line-width":6,"line-dasharray":[1.5,1]}});
  bubbles();
  m.on("click","secb",ev=>{ const p = ev.features[0].properties; new maplibregl.Popup().setLngLat(ev.lngLat).setText(`${p.name}: ${p.p} % de edificios con agua con el río a ${fmt(B.level)} m.`).addTo(m); });
}
const prevMR = B.mapReady; B.mapReady = m => { prevMR?.(m); v4Map(m); };
if (B.map?.getLayer?.("bld")) v4Map(B.map);
let bT; B.onLevel = () => { clearTimeout(bT); bT = setTimeout(bubbles, 80); };
B.onData2 = () => { try {
  if (!B.sim && B.est && B.D?.sect) { const h = +hoy().h.toFixed(2); if (Math.abs(B.level - h) > 0.005) B.setLevel(h); }
  renderInicio(); } catch(e) { console.error(e); } };
B.onRerender = B.onData2;

// ---------- Navegación de celular: respuesta primero, mapa en su propia pantalla ----------
const mqM = matchMedia("(max-width:900px)");
const mapVisible = () => !mqM.matches || document.body.dataset.v === "mapa";
function goTab(v){
  const btn = document.querySelector(`nav.tabs button[data-v="${v}"]`); if (v !== "mapa" && v !== "mas") btn?.click();
  document.body.dataset.v = v; $("mas").hidden = v !== "mas";
  document.querySelectorAll("#bnav button").forEach(b => { const on = b.dataset.b === v || (b.dataset.b === "mas" && !["inicio","mapa","albergues","salidas"].includes(v)); on ? b.setAttribute("aria-current","page") : b.removeAttribute("aria-current"); });
  if (v === "mapa") { B.openGate(); setTimeout(() => B.map?.resize(), 0); } else scrollTo(0, 0);
}
B.openMap = fn => {
  if (mqM.matches) goTab("mapa"); else B.openGate();
  const go = () => { if (B.map?.getSource?.("sel") && !$("load")) setTimeout(() => { B.map.resize(); fn?.(); }, 60); else setTimeout(go, 200); }; go();
};
document.body.dataset.v = "inicio";
document.querySelectorAll("#bnav button, #mas [data-b]").forEach(b => b.addEventListener("click", () => goTab(b.dataset.b)));
document.addEventListener("click", e => {
  const m = e.target.closest("[data-mapa]"); if (m) { const [k, id] = m.dataset.mapa.split(":");
    B.openMap(() => { if (k === "ruta") { const c = B.D.rutas.find(r=>r.id===id).coords, x = c.map(p=>p[0]), y = c.map(p=>p[1]); B.map.fitBounds([[Math.min(...x),Math.min(...y)],[Math.max(...x),Math.max(...y)]], {padding:50, pitch:30}); }
      else { const o = k === "alb" ? B.D.lug.albergues[+id] : B.D.sect.find(s=>s.id==id); B.map.flyTo({center:[o.lon,o.lat], zoom:k==="alb"?16.5:15.5, pitch:60}); } }); }
  if (mqM.matches && e.target.closest("#usarest,#simmap")) B.openMap();
});
// En celular, los botones del encabezado viven en «Más»
const placeBtns = () => { const to = mqM.matches ? $("masbtns") : document.querySelector(".hdr-r"); ["bigtxt","helpbtn","presbtn","refresh"].forEach(id => to.append($(id))); };
placeBtns(); mqM.addEventListener("change", () => { placeBtns(); setTimeout(() => B.map?.resize(), 50); });

// ---------- Letra grande, ayuda ----------
if (LS.get("bbh_big") === "1") document.documentElement.classList.add("big");
$("bigtxt").addEventListener("click", () => { const on = document.documentElement.classList.toggle("big"); LS.set("bbh_big", on ? "1" : "0"); $("bigtxt").setAttribute("aria-pressed", on); });
function help(show){ $("help").hidden = !show; if (show) $("helpok").focus(); else LS.set("bbh_help4","1"); }
$("helpbtn").addEventListener("click", () => help(true));
$("helpok").addEventListener("click", () => help(false));

// ---------- Modo presentación ----------
let run = 0;
const wait = (ms, id) => new Promise((res, rej) => setTimeout(() => id === run ? res() : rej("stop"), ms));
function cap(t, sub, k, n){ $("pcap").innerHTML = `<b>${esc(t)}</b>${sub?`<span>${esc(sub)}</span>`:""}`; $("pprog").style.width = (k/n*100)+"%"; }
function animLevel(a, b, ms, id){
  return new Promise(res => { const t0 = performance.now(); let last = 0;
    const f = t => { if (id !== run) return res(); const k = Math.min(1, (t-t0)/ms), L = a + (b-a)*k*k*(3-2*k);
      if (t - last > 90 || k === 1) { last = t; $("level").value = L; $("level").dispatchEvent(new Event("input")); }
      k < 1 ? requestAnimationFrame(f) : res(); };
    requestAnimationFrame(f); });
}
async function tour(){
  const id = ++run, m = B.map, N = 10, e = B.est, sm = semaforo();
  const fly = (o, ms=4000) => m.flyTo({...o, duration: ms, essential: true});
  try {
    const L0 = 6.2; $("level").value = L0; $("level").dispatchEvent(new Event("input"));
    cap("Babahoyo frente a El Niño", `${B.total.toLocaleString("es-EC")} edificios reconstruidos en 3D con el color real de sus techos`, 1, N);
    fly({center:[-79.528,-1.802], zoom:13.4, pitch:58, bearing:-40}, 3500); await wait(3600, id);
    m.easeTo({bearing:20, duration:6000, easing:t=>t}); await wait(6200, id);
    cap("El agua viene de lejos", "Quevedo, Ventanas, Catarama y Montalvo: una crecida tarda de 11 a 40 horas en llegar a Babahoyo", 2, N);
    m.fitBounds([[-79.85,-1.88],[-79.2,-0.98]], {padding:60, pitch:0, bearing:0, duration:4000}); await wait(7500, id);
    const enSitio = n => { const o = oficialEn({name:n}); return o ? `${o.des ? "Desbordado" : "Río en aumento"} según la Secretaría de Riesgos (${o.r.fecha}). ` : ""; };
    cap("Barreiro: lo primero que se moja", enSitio("Barreiro") + "Con el río a 6,50 m, el San Pablo desborda por el malecón de Barreiro", 3, N);
    fly({center:[-79.5235,-1.7945], zoom:15.6, pitch:62, bearing:-10}, 4500); await wait(4600, id);
    await animLevel(L0, 6.5, 2500, id); await wait(2500, id);
    cap("El Salto: de las orillas más bajas", `${enSitio("El Salto")}Aquí el agua entra en las casas desde unos 6,75 m`, 4, N);
    fly({center:[-79.53643,-1.79386], zoom:16, pitch:64, bearing:30}, 4000); await wait(4100, id);
    await animLevel(6.5, 6.75, 2000, id); await wait(3000, id);
    cap("Si el río sube a 7,40 m", "Así se vería la ciudad con el nivel del 26 de noviembre de 2026", 5, N);
    fly({center:[-79.525,-1.802], zoom:14.2, pitch:60, bearing:-30}, 4000);
    await animLevel(6.75, 7.4, 5000, id); cap("Con el río a 7,40 m", `${B.wet(7.4).toLocaleString("es-EC")} edificios con agua (${Math.round(B.wet(7.4)/B.total*100)} %), y hasta ${Math.round((B.wet(7.4)+B.lowN)/B.total*100)} % si también se anega la zona baja`, 5, N); await wait(3500, id);
    cap("Si llega a 7,80 m, como en marzo de 2026", "Gran parte de la ciudad bajo el agua", 6, N);
    m.easeTo({bearing:30, duration:5000}); await animLevel(7.4, 7.8, 4000, id);
    cap("Con el río a 7,80 m", `${B.wet(7.8).toLocaleString("es-EC")} edificios con agua (${Math.round(B.wet(7.8)/B.total*100)} %), y hasta ${Math.round((B.wet(7.8)+B.lowN)/B.total*100)} % si también se anega la zona baja`, 6, N); await wait(3500, id);
    const a = B.D.lug.albergues.find(x=>!B.albClosed(x)) || B.D.lug.albergues[0];
    cap("Albergues en terreno alto", `${B.D.lug.albergues.length} albergues en el mapa. ${a.n}: seguro hasta unos ${fmt(a.u)} m`, 7, N);
    fly({center:[a.lon,a.lat], zoom:16.3, pitch:60, bearing:0}, 4500); await wait(7000, id);
    cap("Salidas de la ciudad", "Verde: habilitada · Naranja: restringida o con agua probable · Rojo: cerrada · Gris: sin reporte", 8, N);
    fly({center:[-79.525,-1.805], zoom:12.6, pitch:35, bearing:0}, 4000); await wait(7000, id);
    const h = +hoy().h.toFixed(2);
    cap(`Hoy: ${sm.sem[0]} · ${sm.st}`, `${sm.plain} Nivel ${hoy().txt}: ${fmt(h)} m.`, 9, N);
    fly({center:[-79.528,-1.802], zoom:14, pitch:55, bearing:-20}, 4000); await animLevel(7.8, h, 4000, id); await wait(5000, id);
    cap("Cada ciudadano puede preguntar", "¿Mi barrio se inunda? · ¿Puedo salir ahora? · ¿Dónde está mi albergue? Emergencias: 911", 10, N); await wait(7000, id);
    stopTour();
  } catch(err) { if (err !== "stop") console.error(err); }
}
function startTour(){
  document.body.classList.add("pres"); $("pres").hidden = false;
  try { document.documentElement.requestFullscreen?.().catch(()=>{}); } catch(e) {}
  setTimeout(() => { B.map?.resize(); tour(); }, 400);
}
function stopTour(){
  run++; document.body.classList.remove("pres"); $("pres").hidden = true; B.setLevel(B.hoyH());
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch(e) {}
  setTimeout(() => B.map?.resize(), 300);
}
$("presbtn").addEventListener("click", () => B.openMap(startTour));
$("pstop").addEventListener("click", stopTour);
document.addEventListener("keydown", e => { if (e.key === "Escape") { if (document.body.classList.contains("pres")) stopTour(); else if (!$("help").hidden) help(false); } });

// Leyenda plegable en celular
$("legend").addEventListener("click", e => { if (matchMedia("(max-width:600px)").matches && !e.target.closest("select,input,button,label")) $("legend").classList.toggle("open"); });
// Ver el nivel de hoy en el mapa
$("todaybtn").addEventListener("click", () => B.setLevel(+hoy().h.toFixed(2)));
renderInicio();
}
