/* OnlineDesktop — js/od-system.js
   Controles do SISTEMA: volume, brilho, rede (Wi-Fi/cabo), Bluetooth, bateria, energia, teclado, fuso horário e informações.
   Só existe no aplicativo de desktop / no OnlineDesktop OS (precisa de window.odDesktop.sys, que vem do processo principal).
   No navegador comum este arquivo não faz nada: nenhum botão aparece.
   Peças: (1) botão de status na barra de cima  (2) "Central do sistema" (popover de controles rápidos)  (3) tela "Sistema" com tudo. */
(function(){
"use strict";
const D = window.odDesktop, B = D && typeof D.sys === "function" ? D.sys : null;
if(!B){ window.ODSystem = {available:false, settingsHtml:() => "", run:() => false, act:() => null, label:() => ""}; return; }

/* ---------- textos ---------- */
const S = {
  sys:["Sistema","System","Sistema"], settings:["Ajustes do sistema","System settings","Ajustes del sistema"], quick:["Central do sistema","System center","Centro del sistema"],
  vol:["Som","Sound","Sonido"], volume:["Volume","Volume","Volumen"], mute:["Silenciar","Mute","Silenciar"], unmute:["Ativar som","Unmute","Activar sonido"], output:["Saída de áudio","Audio output","Salida de audio"],
  scr:["Tela","Display","Pantalla"], bright:["Brilho","Brightness","Brillo"],
  net:["Rede","Network","Red"], wifi:["Wi-Fi","Wi-Fi","Wi-Fi"], eth:["Cabo de rede","Wired network","Red por cable"],
  on:["Ligado","On","Activado"], off:["Desligado","Off","Desactivado"], connected:["Conectado","Connected","Conectado"], saved:["Salva","Saved","Guardada"], openNet:["Aberta","Open","Abierta"],
  scan:["Procurar","Scan","Buscar"], scanning:["Procurando…","Scanning…","Buscando…"], connect:["Conectar","Connect","Conectar"], connecting:["Conectando…","Connecting…","Conectando…"],
  disconnect:["Desconectar","Disconnect","Desconectar"], forget:["Esquecer","Forget","Olvidar"], pass:["Senha da rede","Network password","Contraseña de la red"],
  pwBad:["Senha incorreta.","Wrong password.","Contraseña incorrecta."], pwShort:["A senha precisa ter de 8 a 63 caracteres.","The password must be 8 to 63 characters.","La contraseña debe tener de 8 a 63 caracteres."],
  nf:["Rede não encontrada.","Network not found.","Red no encontrada."], cf:["Não consegui conectar.","Could not connect.","No pude conectar."],
  nonet:["Nenhuma rede encontrada.","No networks found.","No se encontraron redes."], offline:["Sem conexão","Not connected","Sin conexión"], wifiOff:["Wi-Fi desligado","Wi-Fi is off","Wi-Fi desactivado"],
  bt:["Bluetooth","Bluetooth","Bluetooth"], btNone:["Nenhum dispositivo.","No devices.","Ningún dispositivo."], btOff:["Bluetooth desligado","Bluetooth is off","Bluetooth desactivado"], paired:["Pareado","Paired","Emparejado"], nearby:["Por perto","Nearby","Cerca"],
  btFail:["Não consegui conectar. Confira se o aparelho está ligado e em modo de pareamento.","Could not connect. Check that the device is on and in pairing mode.","No pude conectar. Comprueba que el aparato esté encendido y en modo de emparejamiento."],
  nConn:["{n} conectado(s)","{n} connected","{n} conectado(s)"],
  bat:["Bateria","Battery","Batería"], charging:["Carregando","Charging","Cargando"], discharging:["Usando a bateria","On battery","Usando la batería"], full:["Carga completa","Fully charged","Carga completa"], ac:["Na tomada","Plugged in","Enchufado"],
  left:["restantes","remaining","restantes"], untilFull:["até a carga completa","until full","hasta la carga completa"],
  pwr:["Energia","Power","Energía"], suspend:["Suspender","Sleep","Suspender"], reboot:["Reiniciar","Restart","Reiniciar"], poweroff:["Desligar","Shut down","Apagar"],
  sure:["Toque de novo para confirmar","Tap again to confirm","Toca de nuevo para confirmar"], saving:["Salvando o disco…","Saving the disk…","Guardando el disco…"],
  pwrNote:["O sistema salva o seu disco antes de desligar ou reiniciar.","The system saves your disk before shutting down or restarting.","El sistema guarda tu disco antes de apagar o reiniciar."],
  pwrOnlyOs:["Desligar, reiniciar e suspender só funcionam no OnlineDesktop OS (instalado no computador). Aqui o botão fica desativado para não desligar o seu computador por engano.","Shut down, restart and sleep only work in OnlineDesktop OS (installed on the computer). Here they stay off so your computer isn't switched off by accident.","Apagar, reiniciar y suspender solo funcionan en OnlineDesktop OS (instalado en el ordenador). Aquí quedan desactivados para no apagar tu ordenador por error."],
  kb:["Teclado","Keyboard","Teclado"], kbNote:["Escolha o layout do seu teclado.","Choose your keyboard layout.","Elige la distribución de tu teclado."],
  tm:["Data e hora","Date & time","Fecha y hora"], tz:["Fuso horário","Time zone","Zona horaria"], tzNow:["Agora","Now","Ahora"],
  about:["Sobre","About","Acerca de"], aSys:["Sistema","System","Sistema"], aKernel:["Núcleo (kernel)","Kernel","Núcleo (kernel)"], aCpu:["Processador","Processor","Procesador"], aMem:["Memória","Memory","Memoria"], aDisk:["Disco","Disk","Disco"], aUp:["Ligado há","Uptime","Encendido hace"], aHost:["Nome do computador","Computer name","Nombre del equipo"],
  lowT:["Bateria fraca","Low battery","Batería baja"], lowP:["Restam {n}%. Conecte o carregador.","{n}% left. Plug in the charger.","Queda el {n}%. Conecta el cargador."],
  none:["Indisponível neste computador.","Not available on this computer.","No disponible en este ordenador."], fail:["Não deu certo.","That didn't work.","No funcionó."],
  intro:["Volume, rede, Bluetooth, bateria e energia do computador.","Your computer's volume, network, Bluetooth, battery and power.","Volumen, red, Bluetooth, batería y energía del ordenador."], open:["Abrir ajustes do sistema","Open system settings","Abrir ajustes del sistema"],
  mockNote:["Modo de teste: tudo aqui é simulado.","Test mode: everything here is simulated.","Modo de prueba: todo aquí es simulado."]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0), x = (k, o) => { let s = (S[k] || [k, k, k])[li()]; if(o) for(const q in o) s = s.replace("{" + q + "}", o[q]); return s; };
const call = (m, ...a) => B(m, ...a).then(r => r || {ok:false, error:"ipc"}, () => ({ok:false, error:"ipc"}));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmtMin = m => m == null ? "" : (m >= 60 ? Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "min" : m + " min");
const fmtB = n => n >= 1073741824 ? (n / 1073741824).toFixed(1) + " GB" : Math.round(n / 1048576) + " MB";
const fmtUp = s => { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return (d ? d + "d " : "") + (h || d ? h + "h " : "") + m + "min"; };

/* ---------- ícones ---------- */
const I = {
  wifi: l => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2.5 9a14 14 0 0 1 19 0" opacity="${l >= 4 ? 1 : .28}"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" opacity="${l >= 3 ? 1 : .28}"/><path d="M8.6 15.8a5 5 0 0 1 6.8 0" opacity="${l >= 2 ? 1 : .28}"/><circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none" opacity="${l >= 1 ? 1 : .28}"/></svg>`,
  wifiOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2.5 9a14 14 0 0 1 19 0" opacity=".3"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" opacity=".3"/><path d="M8.6 15.8a5 5 0 0 1 6.8 0" opacity=".3"/><path d="M4 4l16 16"/></svg>`,
  eth: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="9" rx="2"/><path d="M10 7v2M14 7v2M12 12v3M7 18h10M12 15v3"/></svg>`,
  vol: (v, m) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" fill-opacity=".18"/>${m || v === 0 ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : (v < 34 ? '<path d="M15.5 9.8a3.6 3.6 0 0 1 0 4.4"/>' : v < 67 ? '<path d="M15.5 9.8a3.6 3.6 0 0 1 0 4.4M18 7.6a6.6 6.6 0 0 1 0 8.8"/>' : '<path d="M15.5 9.8a3.6 3.6 0 0 1 0 4.4M18 7.6a6.6 6.6 0 0 1 0 8.8M20.4 5.6a9.6 9.6 0 0 1 0 12.8"/>')}</svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/></svg>`,
  bt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7.5l10 9-5 4.5V3l5 4.5-10 9"/></svg>`,
  bat: (p, ch) => { const w = Math.max(0, Math.min(100, p == null ? 0 : p)) / 100 * 13; return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="16" height="10" rx="2.4"/><path d="M21 10.5v3"/><rect x="4.5" y="9" width="${w.toFixed(1)}" height="6" rx="1" fill="${p != null && p <= 15 && !ch ? "#ff5a6a" : "currentColor"}" stroke="none"/>${ch ? '<path d="M11.6 8.2l-2.4 4h3.2l-1.6 3.6" stroke="var(--panel,#fff)" stroke-width="1.6"/>' : ""}</svg>`; },
  power: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.3 6.6a8 8 0 1 0 11.4 0"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 6.8 6.8 0 0 0 20 14.5z"/></svg>`,
  restart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v5h-5"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.4"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>`
};

/* ---------- estado ---------- */
let caps = null, st = null, tab = "vol", lastErr = "", timer = 0;
const wf = {list:null, scanning:false, busy:"", pw:"", err:{}, sel:""};
const bt = {list:null, scanning:false, busy:"", err:{}};
const info = {data:null}, kbs = {list:null, cur:null}, tzs = {list:null, cur:null};
let dragging = false, holdUntil = 0, openAtDown = false, inited = false;
const open = () => !$("#pop-sys").hidden || (dlg.open && sheet.dataset.view === "system");
const pop = () => $("#pop-sys");

/* ---------- consulta ---------- */
async function refresh(force){
  if(!inited) return null;
  const s = await call("status"); if(!s || !s.caps) return null;
  st = s; caps = s.caps; paintBtn(); batteryWatch();
  if(open() && !dragging && Date.now() > holdUntil) patch();
  return s;
}
function schedule(){ clearTimeout(timer); timer = setTimeout(async () => { if(!document.hidden) await refresh(); schedule(); }, open() ? 4000 : 30000); }

/* ---------- botão da barra ---------- */
const netLevel = () => { const n = st && st.network; if(!n) return null; if(n.ethernet) return "eth"; const w = n.wifi; if(!w || !w.present) return null; if(!w.enabled || !w.connected) return "off"; const s = w.connected.signal; return s == null ? 4 : s >= 75 ? 4 : s >= 50 ? 3 : s >= 25 ? 2 : 1; };
function netIcon(){ const l = netLevel(); return l === "eth" ? I.eth : l === "off" ? I.wifiOff : l == null ? "" : I.wifi(l); }
function paintBtn(){
  const b = $("#btn-sys"); if(!b || !st) return;
  const c = st.caps, a = st.audio, bat = st.battery;
  b.hidden = !c.any;
  const parts = [];
  if(c.network || c.wifi) parts.push(`<span class="sy-ic" data-b="ic-net">${netIcon()}</span>`);
  if(c.audio && a) parts.push(`<span class="sy-ic" data-b="ic-vol">${I.vol(a.volume, a.muted)}</span>`);
  if(c.battery && bat && bat.present) parts.push(`<span class="sy-ic" data-b="ic-bat">${I.bat(bat.percent, bat.charging)}</span><span class="sy-pct" data-b="pct">${bat.percent}%</span>`);
  const html = parts.join("");
  if(b._h !== html){ b.innerHTML = html; b._h = html; }
  b.setAttribute("aria-label", x("quick"));
}
function mountBtn(){
  if($("#btn-sys")) return;
  const wrap = document.querySelector(".top-acts"); if(!wrap) return;
  const b = document.createElement("button"); b.className = "tb sysbtn"; b.id = "btn-sys"; b.dataset.act = "sys-pop"; b.hidden = true; b.title = x("quick");
  wrap.insertBefore(b, wrap.firstChild);
  b.addEventListener("pointerdown", () => { openAtDown = !pop().hidden; }, true);
}

/* ---------- aviso de bateria fraca (uma vez por descarga) ---------- */
let lowShown = false;
function batteryWatch(){
  const b = st && st.battery; if(!b || !b.present || b.percent == null) return;
  if(b.charging || b.percent > 20){ lowShown = false; return; }
  if(b.percent <= 15 && !lowShown){ lowShown = true; try{ addNotice({key:"sys-lowbat", kind:"info", title:"🔋 " + x("lowT"), text:x("lowP", {n:b.percent})}); toast("🔋 " + x("lowT"), x("lowP", {n:b.percent}), "warn"); }catch(e){} }
}

/* ---------- peças de interface ---------- */
const sw = (key, on, label) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-sy="${key}"></button>`;
const range = (key, v, ico, label) => `<div class="sy-rng"><button class="sy-ib" ${key === "vol" ? 'data-sy="mute"' : 'tabindex="-1"'} aria-label="${esc(label)}" data-b="rng-ic-${key}">${ico}</button><input type="range" class="sy-range" min="${key === "br" ? 1 : 0}" max="100" step="1" value="${v}" data-sy-range="${key}" aria-label="${esc(label)}"><b class="sy-val" data-b="rng-v-${key}">${v}%</b></div>`;
const batText = b => !b || !b.present ? "" : (b.charging ? x("charging") : b.full ? x("full") : b.ac ? x("ac") : x("discharging")) + (b.minutes != null && !b.full ? " · " + fmtMin(b.minutes) + " " + (b.charging ? x("untilFull") : x("left")) : "");
const netText = () => { const n = st && st.network; if(!n) return ""; const parts = []; if(n.ethernet) parts.push(x("eth") + " · " + n.ethernet.name); if(n.wifi && n.wifi.present){ parts.push(!n.wifi.enabled ? x("wifiOff") : n.wifi.connected ? n.wifi.connected.ssid : x("offline")); } return parts.join(" · ") || x("offline"); };
const btText = () => { const b = st && st.bluetooth; if(!b) return ""; return !b.powered ? x("btOff") : b.connected.length ? (b.connected.length === 1 ? b.connected[0] : x("nConn", {n:b.connected.length})) : x("on"); };

/* ---- Central do sistema (popover) ---- */
function popHtml(){
  const c = caps, a = st.audio, br = st.brightness, bat = st.battery, n = st.network, bl = st.bluetooth;
  let h = `<h3><span>${esc(x("quick"))}</span><button data-sy="open-sheet" aria-label="${esc(x("settings"))}" title="${esc(x("settings"))}" class="sy-gear">${I.gear}</button></h3>`;
  if(c.audio && a) h += range("vol", Math.min(a.volume, 100), I.vol(a.volume, a.muted), a.muted ? x("unmute") : x("mute"));
  if(c.brightness && br) h += range("br", br.value, I.sun, x("bright"));
  const tiles = [];
  if(c.wifi) tiles.push(`<div class="sy-tile${n && n.wifi && n.wifi.enabled ? " on" : ""}"><button class="sy-tb" data-sy="wifi-toggle" aria-label="${esc(x("wifi"))}"><span class="sy-ic">${n && n.wifi && n.wifi.enabled ? netIcon() || I.wifi(4) : I.wifiOff}</span><span class="sy-tt"><b>${esc(x("wifi"))}</b><small data-b="net-text">${esc(netText())}</small></span></button><button class="sy-more" data-sy="open-sheet:net" aria-label="${esc(x("net"))}">›</button></div>`);
  else if(c.network) tiles.push(`<div class="sy-tile on"><button class="sy-tb" data-sy="open-sheet:net"><span class="sy-ic">${netIcon() || I.eth}</span><span class="sy-tt"><b>${esc(x("net"))}</b><small data-b="net-text">${esc(netText())}</small></span></button></div>`);
  if(c.bluetooth && bl) tiles.push(`<div class="sy-tile${bl.powered ? " on" : ""}"><button class="sy-tb" data-sy="bt-toggle" aria-label="${esc(x("bt"))}"><span class="sy-ic">${I.bt}</span><span class="sy-tt"><b>${esc(x("bt"))}</b><small data-b="bt-text">${esc(btText())}</small></span></button><button class="sy-more" data-sy="open-sheet:bt" aria-label="${esc(x("bt"))}">›</button></div>`);
  if(tiles.length) h += `<div class="sy-tiles">${tiles.join("")}</div>`;
  if(c.battery && bat && bat.present) h += `<div class="sy-bat"><span class="sy-ic" data-b="pop-bat-ic">${I.bat(bat.percent, bat.charging)}</span><div class="sy-tt"><b data-b="pop-bat-pct">${bat.percent}%</b><small data-b="pop-bat-text">${esc(batText(bat))}</small></div></div>`;
  h += `<div class="sy-pw">` + (ODLockOn() ? `<button class="sy-pb" data-act="lock" title="${esc(lockLabel())}">${I.lock}<span>${esc(lockLabel())}</span></button>` : "");
  if(c.power){ for(const [k, ic] of [["suspend", I.moon], ["reboot", I.restart], ["poweroff", I.power]]) h += `<button class="sy-pb" data-sy="pw:${k}" data-b="pw-${k}">${ic}<span>${esc(x(k))}</span></button>`; }
  h += `</div>`;
  return h;
}
const ODLockOn = () => !!(window.ODLock && ODLock.lock);
const lockLabel = () => ({"pt-BR":"Bloquear", en:"Lock", es:"Bloquear"})[prefs.lang] || "Bloquear";
function openPop(){
  if(!st){ refresh().then(openPop); return; }
  closePops(); const p = pop(), r = $("#btn-sys").getBoundingClientRect();
  p.style.right = Math.max(8, innerWidth - r.right) + "px"; p.style.left = "auto"; p.style.width = "340px";
  p.innerHTML = popHtml(); p.hidden = false; schedule(); refresh();
}

/* ---- tela Sistema ---- */
const TABS = [["vol", "vol", c => c.audio], ["scr", "scr", c => c.brightness], ["net", "net", c => c.network || c.wifi], ["bt", "bt", c => c.bluetooth], ["pwr", "pwr", c => c.battery || c.power || true], ["kb", "kb", c => c.keyboard], ["tm", "tm", c => c.timezone], ["about", "about", () => true]];
const tabsFor = () => TABS.filter(t => t[2](caps || {}));
function sheetHtml(){
  const tabs = tabsFor(); if(!tabs.some(t => t[0] === tab)) tab = tabs[0][0];
  return head(x("sys")) + `<div class="sh-body sy-sheet">
    <div class="sy-tabs" role="tablist">${tabs.map(t => `<button role="tab" class="${t[0] === tab ? "on" : ""}" data-sy="tab:${t[0]}">${esc(x(t[1]))}</button>`).join("")}</div>
    ${caps && caps.mock ? `<p class="note">🧪 ${esc(x("mockNote"))}</p>` : ""}
    <div id="sy-body">${bodyHtml()}</div></div>`;
}
function bodyHtml(){
  if(!st) return "";
  const a = st.audio, br = st.brightness, bat = st.battery, n = st.network, bl = st.bluetooth;
  switch(tab){
    case "vol": {
      let h = `<p class="lbl-h">${esc(x("volume"))}</p>` + (a ? range("vol", Math.min(a.volume, 100), I.vol(a.volume, a.muted), a.muted ? x("unmute") : x("mute")) : `<p class="note">${esc(x("none"))}</p>`);
      if(a && a.sinks && a.sinks.length > 1) h += `<p class="lbl-h">${esc(x("output"))}</p><div class="sy-list">${a.sinks.map(s => `<button class="sy-row${s.default ? " on" : ""}" data-sy="sink:${esc(s.id)}"><span class="sy-ic">${I.vol(60, false)}</span><span class="sy-tt"><b>${esc(s.name)}</b></span>${s.default ? `<em class="sy-badge">✓</em>` : ""}</button>`).join("")}</div>`;
      return h;
    }
    case "scr": return `<p class="lbl-h">${esc(x("bright"))}</p>` + (br ? range("br", br.value, I.sun, x("bright")) : `<p class="note">${esc(x("none"))}</p>`);
    case "net": return netHtml();
    case "bt": return btHtml();
    case "pwr": {
      let h = `<p class="lbl-h">${esc(x("bat"))}</p>`;
      if(bat && bat.present) h += `<div class="sy-batbig"><span class="sy-ic" data-b="pop-bat-ic">${I.bat(bat.percent, bat.charging)}</span><div><b data-b="pop-bat-pct">${bat.percent}%</b><small data-b="pop-bat-text">${esc(batText(bat))}</small></div></div><div class="sy-bar"><i style="width:${bat.percent}%" data-b="bat-bar"></i></div>`;
      else h += `<p class="note">${bat && bat.ac ? esc(x("ac")) : esc(x("none"))}</p>`;
      h += `<p class="lbl-h">${esc(x("pwr"))}</p>`;
      if(caps.power) h += `<div class="sy-pw big">${[["suspend", I.moon], ["reboot", I.restart], ["poweroff", I.power]].map(([k, ic]) => `<button class="sy-pb" data-sy="pw:${k}" data-b="pw-${k}">${ic}<span>${esc(x(k))}</span></button>`).join("")}</div><p class="note">${esc(x("pwrNote"))}</p>`;
      else h += `<p class="note">${esc(x("pwrOnlyOs"))}</p>`;
      return h;
    }
    case "kb": {
      if(!kbs.list) return `<p class="note">${esc(x("scanning"))}</p>`;
      return `<p class="note" style="margin-top:0">${esc(x("kbNote"))}</p><div class="sy-list">${kbs.list.map(l => `<button class="sy-row${kbs.cur === l.id ? " on" : ""}" data-sy="kb:${esc(l.id)}"><span class="sy-tt"><b>${esc(l.name)}</b><small>${esc(l.id)}</small></span>${kbs.cur === l.id ? `<em class="sy-badge">✓</em>` : ""}</button>`).join("")}</div>`;
    }
    case "tm": {
      if(!tzs.list) return `<p class="note">${esc(x("scanning"))}</p>`;
      return `<p class="lbl-h">${esc(x("tz"))}</p><select class="inp" data-sy-sel="tz" aria-label="${esc(x("tz"))}">${tzs.list.map(z => `<option value="${esc(z)}"${z === tzs.cur ? " selected" : ""}>${esc(z.replace(/_/g, " "))}</option>`).join("")}</select>
        <p class="note">${esc(x("tzNow"))}: <b id="sy-clock">${esc(new Date().toLocaleString(prefs.lang))}</b></p>`;
    }
    default: {
      const i = info.data; if(!i) return `<p class="note">${esc(x("scanning"))}</p>`;
      const rows = [[x("aSys"), (i.od ? i.od.name + " " + i.od.version + " · " : "") + (i.distro || "")], [x("aHost"), i.hostname], [x("aKernel"), i.kernel + " · " + i.arch], [x("aCpu"), (i.cpu || "?") + " · " + i.cores + " cores"],
        [x("aMem"), i.memTotal ? fmtB(i.memUsed) + " / " + fmtB(i.memTotal) : "?"], [x("aDisk"), i.disk ? fmtB(i.disk.total - i.disk.free) + " / " + fmtB(i.disk.total) : "?"], [x("aUp"), fmtUp(i.uptime)], ["OnlineDesktop", "v" + (typeof OD_VERSION !== "undefined" ? OD_VERSION : "")]];
      return `<table class="sy-about">${rows.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</table>`;
    }
  }
}
function netHtml(){
  const n = st.network || {}; let h = "";
  if(n.ethernet) h += `<p class="lbl-h">${esc(x("eth"))}</p><div class="sy-list"><div class="sy-row on"><span class="sy-ic">${I.eth}</span><span class="sy-tt"><b>${esc(n.ethernet.name)}</b><small>${esc(x("connected"))}</small></span></div></div>`;
  if(caps.wifi){
    h += `<p class="lbl-h">${esc(x("wifi"))}</p><div class="sy-head">${sw("wifi-toggle", n.wifi && n.wifi.enabled, x("wifi"))}<span class="sy-tt"><b>${esc(n.wifi && n.wifi.enabled ? x("on") : x("off"))}</b></span>${n.wifi && n.wifi.enabled ? `<button class="btn sm" data-sy="wifi-scan" ${wf.scanning ? "disabled" : ""}>${esc(wf.scanning ? x("scanning") : x("scan"))}</button>` : ""}</div>`;
    if(n.wifi && n.wifi.enabled){
      if(wf.list && !wf.list.length) h += `<p class="note">${esc(x("nonet"))}</p>`;
      if(wf.list) h += `<div class="sy-list" id="sy-wifi">${wf.list.map(netRow).join("")}</div>`;
      else h += `<p class="note">${esc(x("scanning"))}</p>`;
    }
  }
  if(!n.ethernet && !caps.wifi) h += `<p class="note">${esc(x("offline"))}</p>`;
  return h;
}
function netRow(w){
  const sel = wf.sel === w.ssid, busy = wf.busy === w.ssid, e = wf.err[w.ssid];
  const lvl = w.signal >= 75 ? 4 : w.signal >= 50 ? 3 : w.signal >= 25 ? 2 : 1;
  let act = "";
  if(busy) act = `<span class="sy-wait">${esc(x("connecting"))}</span>`;
  else if(w.inUse) act = `<button class="btn sm" data-sy="wifi-off">${esc(x("disconnect"))}</button>` + (w.known ? `<button class="btn sm ghost" data-sy="wifi-forget:${esc(w.ssid)}">${esc(x("forget"))}</button>` : "");
  else if(sel && w.secure && !w.known) act = `<form class="sy-pwf" data-sy-form="${esc(w.ssid)}"><input class="inp" type="password" autocomplete="off" placeholder="${esc(x("pass"))}" aria-label="${esc(x("pass"))}" maxlength="63" id="sy-pw"><button class="btn sm pri" type="submit">${esc(x("connect"))}</button></form>`;
  else if(sel) act = `<button class="btn sm pri" data-sy="wifi-go:${esc(w.ssid)}">${esc(x("connect"))}</button>` + (w.known ? `<button class="btn sm ghost" data-sy="wifi-forget:${esc(w.ssid)}">${esc(x("forget"))}</button>` : "");
  return `<div class="sy-row${w.inUse ? " on" : ""}${sel ? " picked" : ""}" data-sy="wifi-sel:${esc(w.ssid)}"><span class="sy-ic">${I.wifi(lvl)}</span><span class="sy-tt"><b>${esc(w.ssid)}</b><small>${w.inUse ? esc(x("connected")) + " · " : ""}${w.secure ? "🔒 " + esc(w.security || "") : esc(x("openNet"))}${w.known && !w.inUse ? " · " + esc(x("saved")) : ""}</small>${e ? `<small class="sy-err">${esc(e)}</small>` : ""}</span><span class="sy-acts">${act}</span></div>`;
}
function btHtml(){
  const b = st.bluetooth || {}; let h = `<div class="sy-head">${sw("bt-toggle", b.powered, x("bt"))}<span class="sy-tt"><b>${esc(b.powered ? x("on") : x("off"))}</b></span>${b.powered ? `<button class="btn sm" data-sy="bt-scan" ${bt.scanning ? "disabled" : ""}>${esc(bt.scanning ? x("scanning") : x("scan"))}</button>` : ""}</div>`;
  if(!b.powered) return h + `<p class="note">${esc(x("btOff"))}</p>`;
  if(!bt.list) return h + `<p class="note">${esc(x("scanning"))}</p>`;
  if(!bt.list.length) return h + `<p class="note">${esc(x("btNone"))}</p>`;
  const pr = bt.list.filter(d => d.paired), nr = bt.list.filter(d => !d.paired);
  const row = d => { const busy = bt.busy === d.mac, e = bt.err[d.mac];
    return `<div class="sy-row${d.connected ? " on" : ""}"><span class="sy-ic">${I.bt}</span><span class="sy-tt"><b>${esc(d.name)}</b><small>${d.connected ? esc(x("connected")) : d.paired ? esc(x("paired")) : esc(x("nearby"))}${d.battery != null ? " · 🔋 " + d.battery + "%" : ""}</small>${e ? `<small class="sy-err">${esc(e)}</small>` : ""}</span>
      <span class="sy-acts">${busy ? `<span class="sy-wait">${esc(x("connecting"))}</span>` : d.connected ? `<button class="btn sm" data-sy="bt-dis:${d.mac}">${esc(x("disconnect"))}</button>` : `<button class="btn sm pri" data-sy="bt-con:${d.mac}">${esc(x("connect"))}</button>`}${d.paired && !busy ? `<button class="btn sm ghost" data-sy="bt-rm:${d.mac}">${esc(x("forget"))}</button>` : ""}</span></div>`; };
  if(pr.length) h += `<p class="lbl-h">${esc(x("paired"))}</p><div class="sy-list">${pr.map(row).join("")}</div>`;
  if(nr.length) h += `<p class="lbl-h">${esc(x("nearby"))}</p><div class="sy-list">${nr.map(row).join("")}</div>`;
  return h;
}

/* ---------- atualização sem redesenhar (não atrapalha quem está arrastando ou digitando) ---------- */
function setTxt(k, v){ document.querySelectorAll('[data-b="' + k + '"]').forEach(e => { if(e.textContent !== v) e.textContent = v; }); }
function setHtml(k, v){ document.querySelectorAll('[data-b="' + k + '"]').forEach(e => { if(e._h !== v){ e.innerHTML = v; e._h = v; } }); }
function patch(){
  if(!st) return;
  const a = st.audio, br = st.brightness, bat = st.battery;
  if(a){ document.querySelectorAll('[data-sy-range="vol"]').forEach(r => { if(document.activeElement !== r) r.value = Math.min(a.volume, 100); }); setTxt("rng-v-vol", Math.min(a.volume, 100) + "%"); setHtml("rng-ic-vol", I.vol(a.volume, a.muted)); }
  if(br){ document.querySelectorAll('[data-sy-range="br"]').forEach(r => { if(document.activeElement !== r) r.value = br.value; }); setTxt("rng-v-br", br.value + "%"); }
  if(bat && bat.present){ setTxt("pop-bat-pct", bat.percent + "%"); setTxt("pop-bat-text", batText(bat)); setHtml("pop-bat-ic", I.bat(bat.percent, bat.charging)); const bar = document.querySelector('[data-b="bat-bar"]'); if(bar) bar.style.width = bat.percent + "%"; }
  setTxt("net-text", netText()); setTxt("bt-text", btText());
  document.querySelectorAll('[data-sy="wifi-toggle"]').forEach(e => { const on = !!(st.network && st.network.wifi && st.network.wifi.enabled); if(e.classList.contains("sw")) e.setAttribute("aria-checked", on); else e.closest(".sy-tile") && e.closest(".sy-tile").classList.toggle("on", on); });
  document.querySelectorAll('[data-sy="bt-toggle"]').forEach(e => { const on = !!(st.bluetooth && st.bluetooth.powered); if(e.classList.contains("sw")) e.setAttribute("aria-checked", on); else e.closest(".sy-tile") && e.closest(".sy-tile").classList.toggle("on", on); });
  const c = document.getElementById("sy-clock"); if(c) c.textContent = new Date().toLocaleString(prefs.lang);
}
function rebuildBody(){ const b = document.getElementById("sy-body"); if(b){ b.innerHTML = bodyHtml(); } const p = pop(); if(!p.hidden) { const y = p.scrollTop; p.innerHTML = popHtml(); p.scrollTop = y; } }

/* ---------- ações ---------- */
const rangeTimers = {};
function sendRange(k, v, final){
  holdUntil = Date.now() + 1600;
  clearTimeout(rangeTimers[k]);
  const go = () => call(k === "vol" ? "setVolume" : "setBrightness", v).then(() => { if(final) refresh(); });
  if(final) go(); else rangeTimers[k] = setTimeout(go, 90);
}
async function afterChange(){ await refresh(); rebuildBody(); }
async function scanWifi(){
  if(wf.scanning) return; wf.scanning = true; rebuildBody();
  const r = await call("wifiScan"); wf.scanning = false; wf.list = r.ok ? r.networks : (wf.list || []); rebuildBody();
}
async function scanBt(real){
  if(real){ if(bt.scanning) return; bt.scanning = true; rebuildBody(); }
  const r = await call(real ? "btScan" : "btDevices"); bt.scanning = false; bt.list = r.ok ? r.devices : (bt.list || []); rebuildBody();
}
async function loadTab(){
  if(tab === "net" && caps.wifi && st.network && st.network.wifi && st.network.wifi.enabled && !wf.list) scanWifi();
  if(tab === "bt" && st.bluetooth && st.bluetooth.powered && !bt.list) scanBt(false);
  if(tab === "kb" && !kbs.list){ const r = await call("kbList"); kbs.list = r.layouts || []; kbs.cur = r.current; rebuildBody(); }
  if(tab === "tm" && !tzs.list){ const [l, c] = await Promise.all([call("tzList"), call("tzGet")]); tzs.list = l.list || []; tzs.cur = c.tz; if(tzs.cur && !tzs.list.includes(tzs.cur)) tzs.list.unshift(tzs.cur); rebuildBody(); }
  if(tab === "about" && !info.data){ info.data = (await call("info")) || {}; rebuildBody(); }
}
function showSheet(t){
  if(t) tab = t; closePops();
  const go = () => { openSheet("system", sheetHtml(), ""); schedule(); loadTab(); };
  if(!st) refresh().then(go); else { go(); refresh(); }
}
async function powerAction(k, btn){
  if(btn.dataset.sure !== "1"){ btn.dataset.sure = "1"; const sp = btn.querySelector("span"); btn._t = sp.textContent; sp.textContent = x("sure"); btn.classList.add("sure"); setTimeout(() => { if(btn.dataset.sure === "1"){ btn.dataset.sure = ""; sp.textContent = btn._t; btn.classList.remove("sure"); } }, 4000); return; }
  btn.dataset.sure = ""; btn.disabled = true; btn.querySelector("span").textContent = x("saving");
  try{ if(window.ODLock && ODLock.save) await ODLock.save({manual:true}); }catch(e){}
  const r = await call("power", k); btn.disabled = false; btn.classList.remove("sure"); btn.querySelector("span").textContent = btn._t || x(k);
  if(!r.ok) toast(x("fail"), r.error || "", "warn");
  else if(r.mock) toast("🧪 " + x(k), x("mockNote"), "ok");
}

document.addEventListener("click", async e => {
  const el = e.target.closest("[data-sy]"); if(!el) return;
  if(el.closest("#pop-sys")) e.stopPropagation(); // o painel é redesenhado por dentro; sem isto o OD acharia que o clique foi "fora" e o fecharia
  const [k, v] = el.dataset.sy.split(/:(.+)/);
  switch(k){
    case "open-sheet": showSheet(v || "vol"); break;
    case "tab": tab = v; { const body = document.getElementById("sy-body"); document.querySelectorAll(".sy-tabs button").forEach(b => b.classList.toggle("on", b.dataset.sy === "tab:" + v)); if(body) body.innerHTML = bodyHtml(); loadTab(); } break;
    case "mute": if(st && st.audio){ const m = !st.audio.muted; st.audio.muted = m; patch(); holdUntil = Date.now() + 1200; await call("setMute", m); refresh(); } break;
    case "sink": await call("setSink", v); await afterChange(); break;
    case "wifi-toggle": { const on = !(st.network && st.network.wifi && st.network.wifi.enabled); if(st.network && st.network.wifi) st.network.wifi.enabled = on; wf.list = null; patch(); rebuildBody(); await call("wifiEnable", on); await afterChange(); if(on && tab === "net") loadTab(); break; }
    case "wifi-scan": scanWifi(); break;
    case "wifi-sel": if(!e.target.closest(".sy-acts")){ wf.sel = wf.sel === v ? "" : v; wf.pw = ""; rebuildBody(); const pw = document.getElementById("sy-pw"); if(pw) pw.focus(); } break;
    case "wifi-go": await wifiConnect(v, ""); break;
    case "wifi-off": await call("wifiDisconnect"); wf.sel = ""; await afterChange(); scanWifi(); break;
    case "wifi-forget": await call("wifiForget", v); wf.sel = ""; await afterChange(); scanWifi(); break;
    case "bt-toggle": { const on = !(st.bluetooth && st.bluetooth.powered); if(st.bluetooth) st.bluetooth.powered = on; bt.list = null; patch(); rebuildBody(); await call("btEnable", on); await afterChange(); if(on && tab === "bt") loadTab(); break; }
    case "bt-scan": scanBt(true); break;
    case "bt-con": btAct(v, "btConnect"); break;
    case "bt-dis": btAct(v, "btDisconnect"); break;
    case "bt-rm": btAct(v, "btForget"); break;
    case "kb": { const r = await call("kbSet", v); if(r.ok){ kbs.cur = v; rebuildBody(); } else toast(x("fail"), r.error || "", "warn"); break; }
    case "pw": powerAction(v, el); break;
  }
}, true);
async function wifiConnect(ssid, pass){
  wf.busy = ssid; delete wf.err[ssid]; rebuildBody();
  const r = await call("wifiConnect", ssid, pass); wf.busy = "";
  if(!r.ok) wf.err[ssid] = r.error === "badpassword" ? (pass && pass.length < 8 ? x("pwShort") : x("pwBad")) : r.error === "notfound" ? x("nf") : x("cf"); else { wf.sel = ""; wf.err = {}; }
  await refresh(); if(r.ok) await scanWifi(); else rebuildBody();
}
async function btAct(mac, m){
  bt.busy = mac; delete bt.err[mac]; rebuildBody();
  const r = await call(m, mac); bt.busy = "";
  if(!r.ok && m === "btConnect") bt.err[mac] = x("btFail");
  await refresh(); await scanBt(false);
}
document.addEventListener("submit", e => { const f = e.target.closest("[data-sy-form]"); if(!f) return; e.preventDefault(); const pw = f.querySelector("input").value; wifiConnect(f.dataset.syForm, pw); });
document.addEventListener("input", e => { const r = e.target.closest("[data-sy-range]"); if(!r) return; const k = r.dataset.syRange, v = +r.value; setTxt("rng-v-" + k, v + "%"); if(k === "vol" && st && st.audio){ st.audio.volume = v; if(v > 0) st.audio.muted = false; setHtml("rng-ic-vol", I.vol(v, false)); paintBtn(); } sendRange(k, v, false); });
document.addEventListener("change", async e => { const r = e.target.closest("[data-sy-range]"); if(r){ sendRange(r.dataset.syRange, +r.value, true); return; } const s = e.target.closest("[data-sy-sel]"); if(s && s.dataset.sySel === "tz"){ const res = await call("tzSet", s.value); if(res.ok) tzs.cur = s.value; else toast(x("fail"), res.error || "", "warn"); } });
document.addEventListener("pointerdown", e => { if(e.target.closest("[data-sy-range]")) dragging = true; }, true);
document.addEventListener("pointerup", () => { if(dragging){ dragging = false; holdUntil = Date.now() + 1200; } }, true);
document.addEventListener("keydown", e => { if(e.key === "Escape" && inited && !pop().hidden) pop().hidden = true; });

/* ---------- ligação com o resto do OD ---------- */
function settingsHtml(){
  if(!caps || !caps.any) return "";
  const bat = st && st.battery, a = st && st.audio;
  return `<p class="lbl-h">${esc(x("sys"))}</p><p class="note" style="margin-top:0">${esc(x("intro"))}${bat && bat.present ? " · 🔋 " + bat.percent + "%" : ""}${a ? " · 🔊 " + (a.muted ? "0" : Math.min(a.volume, 100)) + "%" : ""}</p><div class="row"><button class="btn" data-sy="open-sheet:vol">${esc(x("open"))}</button></div>`;
}
window.ODSystem = {
  available:true, settingsHtml, label:() => x("settings"),
  act(){ return caps && caps.any ? ["sys-open", x("settings"), I.gear] : null; },
  run(act){
    if(act === "sys-pop"){ if(openAtDown){ openAtDown = false; return true; } openPop(); return true; }
    if(act === "sys-open"){ showSheet("vol"); return true; }
    return false;
  },
  /* para os testes automáticos */
  /* energia pedida pelo menu Iniciar (a confirmação em dois toques é feita lá) */
  async power(k){ const r = await call("power", k); if(!r.ok) toast(x("fail"), r.error || "", "warn"); else if(r.mock) toast("🧪 " + x(k), x("mockNote"), "ok"); return r; },
  _state:() => ({caps, st, tab}), _refresh:refresh,
  /* chamado pelo boot() do od.js, quando $, closePops, openSheet… já existem (este arquivo carrega antes do od.js) */
  init(){
    if(inited) return; inited = true;
    if(!$("#pop-sys")){ const d = document.createElement("div"); d.id = "pop-sys"; d.className = "pop"; d.hidden = true; document.body.appendChild(d); }
    const orig = window.closePops; if(typeof orig === "function") window.closePops = function(){ const r = orig.apply(this, arguments); try{ pop().hidden = true; }catch(e){} return r; };
    mountBtn(); refresh().then(schedule);
  }
};
document.addEventListener("visibilitychange", () => { if(!document.hidden) refresh(); });
})();
