/* ==========================================================================
   OnlineDesktop — js/od-start.js
   Menu Iniciar: abre com a tecla Meta (Windows/Super), com o logo do trilho ou com Alt+M.
   Perfil (clique abre o perfil), busca, fixados, todos os apps, atalhos do sistema e energia.
   Este arquivo carrega ANTES do od.js: nada de $, closePops… no carregamento; tudo começa em init().
   ========================================================================== */
(function(){
"use strict";
const S = {
  profile:["Ver meu perfil","View my profile","Ver mi perfil"], search:["Buscar apps, ações…","Search apps, actions…","Buscar apps, acciones…"],
  pinned:["Fixados","Pinned","Fijados"], open:["Abertos agora","Open now","Abiertos ahora"], all:["Todos os apps","All apps","Todas las apps"],
  nores:["Nada encontrado.","Nothing found.","No se encontró nada."], full:["Busca completa","Full search","Búsqueda completa"],
  settings:["Configurações","Settings","Configuración"], lock:["Bloquear","Lock","Bloquear"], power:["Energia","Power","Energía"],
  signout:["Sair","Sign out","Salir"], suspend:["Suspender","Sleep","Suspender"], reboot:["Reiniciar","Restart","Reiniciar"], poweroff:["Desligar","Shut down","Apagar"],
  sure:["Toque de novo para confirmar","Tap again to confirm","Toca de nuevo para confirmar"], saving:["Salvando…","Saving…","Guardando…"],
  shortcuts:["Atalhos","Shortcuts","Atajos"], sysc:["Central do sistema","System center","Centro del sistema"], disk:["Seu sistema (.odisk)","Your system (.odisk)","Tu sistema (.odisk)"],
  manual:["Manual","Manual","Manual"], coll:["Coleção","Collection","Colección"], fs:["Tela cheia","Full screen","Pantalla completa"], theme:["Claro / escuro","Light / dark","Claro / oscuro"],
  imm:["Imersão","Immersion","Inmersión"], home:["Início","Home","Inicio"], files:["Arquivos","Files","Archivos"], term:["Terminal","Terminal","Terminal"],
  apps:["Gerenciar apps","Manage apps","Gestionar apps"], hint:["Dica: toque na tecla Meta (Windows) para abrir e fechar este menu.","Tip: tap the Meta (Windows) key to open and close this menu.","Pista: toca la tecla Meta (Windows) para abrir y cerrar este menú."],
  pin:["Fixar","Pin","Fijar"], unpin:["Desafixar","Unpin","Desfijar"], noPins:["Toque na ☆ de qualquer app para fixá-lo aqui.","Tap ☆ on any app to pin it here.","Toca ☆ en cualquier app para fijarla aquí."],
  batt:["Bateria","Battery","Batería"], vol:["Volume","Volume","Volumen"], net:["Rede","Network","Red"], none:["—","—","—"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[(typeof prefs !== "undefined" && prefs.lang) || "pt-BR"] || 0), x = k => (S[k] || [k])[li()];
const I = (p, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  gear:I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  lock:I('<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  power:I('<path d="M12 3v8"/><path d="M6.3 6.6a8 8 0 1 0 11.4 0"/>'),
  moon:I('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>'), restart:I('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  out:I('<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="M16 8l4 4-4 4M20 12H9"/>'),
  search:I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', 2.2), star:I('<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4l-5.2 2.7 1-5.8L3.5 9.2l5.9-.9z"/>'),
  home:I('<path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5z"/>'), sliders:I('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  cloud:I('<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 9.5z"/>'), book:I('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>'),
  full:I('<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>'), sun:I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>'),
  folder:I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'), term:I('<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M7 10l3 2.5L7 15M12.5 15H17"/>'),
  grid:I('<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>'),
  wifi:I('<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.2" r=".9" fill="currentColor"/>'),
  vol:I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'), bat:I('<rect x="3" y="8" width="16" height="9" rx="2.4"/><path d="M21.5 11v3"/>'),
  dots:I('<circle cx="12" cy="5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/>')
};
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
let root = null, isOpen = false, q = "", sel = 0, powerOpen = false, inited = false, metaDown = false, metaOther = false, metaT = 0, clockT = 0, results = [];

const GRP = {pt:{}, en:{}, es:{}};
function pinned(){
  let l = (prefs.favs || []).map(appById).filter(Boolean);
  return l;
}
const sysSt = () => { try{ return window.ODSystem && ODSystem._state ? ODSystem._state() : null; }catch(e){ return null; } };
const osm = () => !!(window.ODLock && ODLock.os && ODLock.os());   // modo sistema: sem .odisk e sem bloqueio por senha própria (chega na etapa de Segurança)
function actions(){
  const A = [
    ["appearance", x("settings"), IC.gear], ["profile", x("profile"), IC.sliders], ...(osm() ? [] : [["lock", x("lock"), IC.lock], ["backup", x("disk"), IC.cloud]]),
    ["collection", x("coll"), IC.star], ["manual", x("manual"), IC.book], ["fullscreen", x("fs"), IC.full], ["theme", x("theme"), IC.sun], ["home", x("home"), IC.home]
  ];
  const s = sysSt(); if(s && s.caps && s.caps.any) A.push(["sys-open", x("sysc"), IC.vol]);
  if(window.ODTerm) A.push(["terminal", x("term"), IC.term]);
  if(window.ODTasks && ODTasks.ok()) A.push(["tasks", ODTasks.label(), IC.grid]);
  if(window.ODManager) A.push(["apps-manage", x("apps"), IC.grid]);
  return A;
}
function canPower(){ const s = sysSt(); return !!(s && s.caps && s.caps.power); }

/* ---------- desenho ---------- */
const appBtn = (a, big) => `<button class="st-app${big ? " big" : ""}" data-st="app" data-app="${a.id}" title="${esc(a.name)}"><span class="ic">${icon(a.id)}</span><span class="nm">${esc(a.name)}</span></button>`;
function allList(filter){
  let h = "";
  for(const g of GROUPS){
    const list = APPS.filter(a => a.group === g && (!filter || norm(a.name + " " + (a.desc ? L(a.desc) : "")).includes(filter)));
    if(!list.length) continue;
    h += `<div class="st-gh">${esc(t("g_" + g))}</div><div class="st-list">${list.map(a => {
      const f = isFav(a.id);
      return `<div class="st-row${frames[a.id] ? " live" : ""}" data-st="app" data-app="${a.id}" role="button" tabindex="0"><span class="ic">${icon(a.id)}</span><span class="nm">${esc(a.name)}</span><button class="pin${f ? " on" : ""}" data-st="pin" data-app="${a.id}" aria-label="${esc(x(f ? "unpin" : "pin"))}" title="${esc(x(f ? "unpin" : "pin"))}">${f ? "★" : "☆"}</button></div>`;
    }).join("")}</div>`;
  }
  if(window.ODNative) h += ODNative.startList(filter);
  return h;
}
function statusTiles(){
  const s = sysSt(), st2 = s && s.st; if(!st2) return "";
  const out = [], n = st2.network, a = st2.audio, b = st2.battery;
  if(n) out.push(`<button class="st-tile" data-st="act" data-a="sys-open" title="${esc(x("net"))}">${IC.wifi}<span>${esc(n.wifi && n.wifi.ssid ? n.wifi.ssid : (n.ethernet ? "Ethernet" : x("none")))}</span></button>`);
  if(a) out.push(`<button class="st-tile" data-st="act" data-a="sys-open" title="${esc(x("vol"))}">${IC.vol}<span>${a.muted ? "0" : Math.min(a.volume, 100)}%</span></button>`);
  if(b && b.present) out.push(`<button class="st-tile" data-st="act" data-a="sys-open" title="${esc(x("batt"))}">${IC.bat}<span>${b.percent}%</span></button>`);
  return out.length ? `<div class="st-tiles">${out.join("")}</div>` : "";
}
function powerHtml(){
  const rows = [...(osm() ? [] : [["lock", IC.lock, x("lock")]]), ["signout", IC.out, x("signout")]];
  if(canPower()) rows.push(["suspend", IC.moon, x("suspend")], ["reboot", IC.restart, x("reboot")], ["poweroff", IC.power, x("poweroff")]);
  return `<div class="st-power" id="st-power">${rows.map(r => `<button data-st="pw" data-k="${r[0]}" data-l="${esc(r[2])}">${r[1]}<span>${esc(r[2])}</span></button>`).join("")}</div>`;
}
function build(){
  const p = st.profile || {}, name = p.name || "";
  const filt = norm(q.trim());
  let body = "";
  if(filt){
    const apps = APPS.filter(a => norm(a.name + " " + (a.desc ? L(a.desc) : "")).includes(filt));
    const acts = actions().filter(a => norm(a[1]).includes(filt));
    results = [...apps.map(a => ({k:"app", app:a.id})), ...acts.map(a => ({k:"act", a:a[0]}))];
    sel = Math.min(sel, Math.max(0, results.length - 1)); let i = 0;
    body = results.length ? (apps.length ? `<div class="st-gh">${esc(t("s_apps"))}</div>` + apps.map(a => `<button class="st-hit${i++ === sel ? " sel" : ""}" data-st="app" data-app="${a.id}"><span class="ic">${icon(a.id)}</span><span class="nm">${esc(a.name)}</span><small>${esc(t("g_" + a.group))}</small></button>`).join("") : "") +
      (acts.length ? `<div class="st-gh">${esc(t("s_actions"))}</div>` + acts.map(a => `<button class="st-hit${i++ === sel ? " sel" : ""}" data-st="act" data-a="${a[0]}"><span class="ic gl">${a[2]}</span><span class="nm">${esc(a[1])}</span></button>`).join("") : "")
      : `<p class="st-none">${esc(x("nores"))}</p>`;
    body += `<button class="st-full" data-st="act" data-a="search">${IC.search}<span>${esc(x("full"))}</span><kbd>Alt K</kbd></button>`;
  }else{
    results = [];
    const pins = pinned(), open = st.tabs.filter(appById);
    body = `<div class="st-gh">★ ${esc(x("pinned"))}</div>` + (pins.length ? `<div class="st-pins">${pins.map(a => appBtn(a, true)).join("")}</div>` : `<p class="st-empty">${esc(x("noPins"))}</p>`) +
      (open.length ? `<div class="st-gh">● ${esc(x("open"))}</div><div class="st-chips">${open.map(id => `<button class="st-chip${st.active === id ? " on" : ""}" data-st="app" data-app="${id}"><span class="ic">${icon(id)}</span>${esc(appById(id).name)}</button>`).join("")}</div>` : "") +
      `<div class="st-gh all">${esc(x("all"))}</div>` + allList("");
  }
  const side = [
    ["home", IC.home, x("home")], ["files", IC.folder, x("files"), !appById("arquivos")], ["appearance", IC.gear, x("settings")], ["sys-open", IC.vol, x("sysc"), !(sysSt() && sysSt().caps && sysSt().caps.any)],
    ["backup", IC.cloud, x("disk")], ["collection", IC.star, x("coll")], ["theme", IC.sun, x("theme")], ["fullscreen", IC.full, x("fs")], ["manual", IC.book, x("manual")]
  ].filter(r => !r[3]);
  const d = new Date(), loc = ({0:"pt-BR", 1:"en", 2:"es"})[li()];
  root.innerHTML = `
    <div class="st-head">
      <button class="st-me" data-st="act" data-a="profile" aria-label="${esc(x("profile"))}" title="${esc(x("profile"))}">${avatarHtml(56)}<i class="st-edit">${IC.sliders}</i></button>
      <div class="st-who"><b>${esc(name || "OnlineDesktop")}</b><button data-st="act" data-a="profile">${esc(x("profile"))} ›</button></div>
      <div class="st-hb"><button data-st="act" data-a="appearance" aria-label="${esc(x("settings"))}" title="${esc(x("settings"))}">${IC.gear}</button>${osm() ? "" : `<button data-st="act" data-a="lock" aria-label="${esc(x("lock"))}" title="${esc(x("lock"))}">${IC.lock}</button>`}<button class="${powerOpen ? "on" : ""}" data-st="power" aria-label="${esc(x("power"))}" title="${esc(x("power"))}" aria-expanded="${powerOpen}">${IC.power}</button></div>
    </div>
    ${powerOpen ? powerHtml() : ""}
    <label class="st-search">${IC.search}<input id="st-q" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(x("search"))}" value="${esc(q)}" aria-label="${esc(x("search"))}"></label>
    <div class="st-main">
      <div class="st-col" id="st-col">${body}</div>
      <aside class="st-side"><div class="st-gh">${esc(x("shortcuts"))}</div>${side.map(r => `<button class="st-sl" data-st="act" data-a="${r[0]}">${r[1]}<span>${esc(r[2])}</span></button>`).join("")}${statusTiles()}</aside>
    </div>
    <div class="st-foot"><b id="st-clock">${esc(d.toLocaleTimeString(loc, {hour:"2-digit", minute:"2-digit"}))}</b><span>${esc(d.toLocaleDateString(loc, {weekday:"long", day:"numeric", month:"long"}))}</span><em>${esc(x("hint"))}</em></div>`;
}
function rerender(keepFocus){
  if(!isOpen) return; const f = document.activeElement, wasQ = f && f.id === "st-q", pos = wasQ ? f.selectionStart : 0, col = root.querySelector("#st-col"), top = col ? col.scrollTop : 0;
  build(); const nq = root.querySelector("#st-q"); if(wasQ || keepFocus){ nq.focus(); try{ nq.setSelectionRange(pos, pos); }catch(e){} } const c2 = root.querySelector("#st-col"); if(c2) c2.scrollTop = top;
  if(window.paintThumbs) try{ paintThumbs(root); }catch(e){}
}

/* ---------- abrir / fechar ---------- */
function open(){
  if(isOpen) return; if(document.body.classList.contains("locked")) return;
  closePops(); isOpen = true; q = ""; sel = 0; powerOpen = false; build(); root.hidden = false; root.classList.remove("out"); void root.offsetWidth; root.classList.add("in");
  document.body.classList.add("start-open"); const b = document.querySelector(".rail-logo"); if(b) b.classList.add("on");
  setTimeout(() => { const i = root.querySelector("#st-q"); if(i) i.focus(); }, 40);
  clearInterval(clockT); clockT = setInterval(() => { const c = root.querySelector("#st-clock"); if(c) c.textContent = new Date().toLocaleTimeString(({0:"pt-BR", 1:"en", 2:"es"})[li()], {hour:"2-digit", minute:"2-digit"}); }, 15000);
  const s = window.ODSystem; if(s && s._refresh) s._refresh().then(() => { if(isOpen && !q) rerender(); });
}
function close(){
  if(!isOpen) return; isOpen = false; clearInterval(clockT); root.classList.remove("in"); root.classList.add("out");
  document.body.classList.remove("start-open"); const b = document.querySelector(".rail-logo"); if(b) b.classList.remove("on");
  setTimeout(() => { if(!isOpen) root.hidden = true; }, 160);
}
const toggle = () => isOpen ? close() : open();

/* ---------- ações ---------- */
async function doPower(k, btn){
  if(k === "lock"){ close(); run("lock"); return; }
  if(k === "signout"){ close(); if(window.ODLock) ODLock.exit(); return; }
  if(btn.dataset.sure !== "1"){ btn.dataset.sure = "1"; btn.classList.add("sure"); btn.querySelector("span").textContent = x("sure"); setTimeout(() => { if(btn.isConnected && btn.dataset.sure === "1"){ btn.dataset.sure = ""; btn.classList.remove("sure"); btn.querySelector("span").textContent = btn.dataset.l; } }, 4000); return; }
  btn.dataset.sure = ""; btn.disabled = true; btn.querySelector("span").textContent = x("saving");
  try{ if(window.ODLock && ODLock.save) await ODLock.save({manual:true}); }catch(e){}
  const r = (window.ODSystem && ODSystem.power) ? await ODSystem.power(k) : {ok:false};
  if(btn.isConnected){ btn.disabled = false; btn.classList.remove("sure"); btn.querySelector("span").textContent = btn.dataset.l; }
  if(r && r.ok) close();
}
function act(a){
  close();
  switch(a){
    case "theme": prefs.mode = effMode() === "dark" ? "light" : "dark"; savePrefs(); applySkin(); sendPrefs(true); if(st.active === "home") renderHome(); break;
    case "files": openApp("arquivos"); break;
    default: run(a);
  }
}
function runResult(i){ const r = results[i]; if(!r) return; if(r.k === "app"){ close(); openApp(r.app); } else act(r.a); }

document.addEventListener("click", e => {
  if(!isOpen) return; const inside = e.target.closest && e.target.closest("#start");
  if(!inside){ if(!(e.target.closest && e.target.closest(".rail-logo"))) close(); return; }
  e.stopPropagation();
  const b = e.target.closest("[data-st]"); if(!b) return; const k = b.dataset.st;
  if(k === "app"){ if(e.target.closest("[data-st=pin]")) return; close(); openApp(b.dataset.app); }
  else if(k === "pin"){ e.stopPropagation(); run("fav", {app:b.dataset.app}); rerender(); }
  else if(k === "act") act(b.dataset.a);
  else if(k === "power"){ powerOpen = !powerOpen; rerender(); }
  else if(k === "pw") doPower(b.dataset.k, b);
}, true);
document.addEventListener("keydown", e => {
  if(e.key === "Meta" || e.key === "OS"){ if(!e.repeat){ metaDown = true; metaOther = false; metaT = Date.now(); } return; }
  if(metaDown) metaOther = true;
  if(e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "m"){ e.preventDefault(); toggle(); return; }
  if(!isOpen) return;
  if(e.key === "Escape"){ e.preventDefault(); if(powerOpen){ powerOpen = false; rerender(true); } else close(); return; }
  if(e.target && e.target.id === "st-q" && q.trim()){
    if(e.key === "ArrowDown"){ e.preventDefault(); sel = (sel + 1) % Math.max(1, results.length); rerender(true); }
    else if(e.key === "ArrowUp"){ e.preventDefault(); sel = (sel - 1 + results.length) % Math.max(1, results.length); rerender(true); }
    else if(e.key === "Enter"){ e.preventDefault(); runResult(sel); }
  }
}, true);
document.addEventListener("keyup", e => {
  if((e.key === "Meta" || e.key === "OS") && metaDown){ const ok = !metaOther && Date.now() - metaT < 1500; metaDown = false; if(ok) toggle(); }
}, true);
addEventListener("blur", () => { metaDown = false; });
document.addEventListener("input", e => { if(e.target && e.target.id === "st-q"){ q = e.target.value; sel = 0; rerender(true); } });

window.ODStart = {
  open, close, toggle, isOpen:() => isOpen, refresh:() => rerender(),
  key(k){ if(k === "meta" || k === "m") toggle(); },
  init(){
    if(inited) return; inited = true;
    root = document.createElement("div"); root.id = "start"; root.className = "pop start"; root.hidden = true; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Menu");
    document.body.appendChild(root);
    const orig = window.closePops; if(typeof orig === "function") window.closePops = function(){ const r = orig.apply(this, arguments); try{ close(); }catch(e){} return r; };
    document.addEventListener("click", e => { const l = e.target.closest && e.target.closest(".rail-logo"); if(l){ e.stopPropagation(); e.preventDefault(); toggle(); } }, true);
    window.addEventListener("od-lang", () => rerender());
  }
};
})();
