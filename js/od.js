/* ==========================================================================
   OnlineDesktop — js/od.js
   A casca: trilho de apps, abas, imersão, início, aparência, perfil,
   Coleção, backup, notificações, busca (Alt+K) e a conversa com os apps.

   Os apps moram em apps/<id>/ e abrem num <iframe>. A casca não mexe dentro
   deles: conversa por postMessage (ver shared/od-bridge.js). Como tudo está
   no mesmo site, a casca também lê o que os apps guardam no navegador para
   liberar itens da Coleção (ex.: efeitos ganhos nos jogos).
   ========================================================================== */
"use strict";
const $ = s => document.querySelector(s);
const OSM = () => !!(window.ODLock && ODLock.os && ODLock.os());   // modo sistema: sem .odisk, sem backup, sem senha própria
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SVG = {
  x:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4l-5.2 2.7 1-5.8L3.5 9.2l5.9-.9z"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 9.5"/><path d="M12 12v8M9 17l3 3 3-3"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5z"/></svg>',
  palette:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="8.5" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="7.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="10" r="1.3" fill="currentColor"/></svg>',
  user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="9" r="4"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>',
  globe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5s1.1-5.9 3.6-8.5z"/></svg>',
  warn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/></svg>'
};
/* ícones com gradiente: cada cópia ganha ids próprios (senão o gradiente some quando a primeira cópia está escondida) */
let icoN = 0;
function icon(id){
  const s = ICONS[id] || ICONS.soon, n = ++icoN;
  return s.replace(/id="([^"]+)"/g, `id="$1-${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${n})`);
}

/* ---------- estado ---------- */
const PKEY = "od:prefs", SKEY = "od:state";
const read = (k, d) => { try{ const v = JSON.parse(ODStore.getItem(k)); return v == null ? d : v; }catch(e){ return d; } };
const write = (k, v) => { try{ ODStore.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } };
const browserLang = () => { const l = (navigator.language || "pt-BR").toLowerCase(); return l.startsWith("pt") ? "pt-BR" : l.startsWith("es") ? "es" : l.startsWith("en") ? "en" : "pt-BR"; };
const prefs = Object.assign({lang:browserLang(), mode:"auto", skin:"aurora", applyApps:true, intros:true}, read(PKEY, {}));
const st = Object.assign({profile:null, owned:[], seenItems:[], equip:{wallpaper:"wp-nebula", frame:"fr-basic", effects:{}}, notices:[], backup:{last:0, fileName:"", auto:false, everSaved:false},
  tfNote:false, tabs:[], active:"home"}, read(SKEY, {}));
st.equip = Object.assign({wallpaper:"wp-nebula", frame:"fr-basic", effects:{}}, st.equip);
st.backup = Object.assign({last:0, fileName:"", auto:false, everSaved:false}, st.backup);
const savePrefs = () => write(PKEY, prefs);
const saveState = () => write(SKEY, st);

/* ---------- idioma ---------- */
function t(key, ...a){
  const d = I18N[prefs.lang] || I18N["pt-BR"];
  let s = d[key] ?? I18N["pt-BR"][key] ?? key;
  if(typeof s === "string") a.forEach((v, i) => { s = s.replace(`{${i}}`, v); });
  return s;
}
const L = obj => obj ? (obj[prefs.lang] || obj["pt-BR"]) : "";
function applyLang(){
  document.documentElement.lang = prefs.lang;
  $$("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  $("#lang-code").textContent = (LANGS.find(l => l[0] === prefs.lang) || LANGS[0])[1];
  $("#rail-home").setAttribute("aria-label", t("home")); $("#rail-coll").setAttribute("aria-label", t("collection"));
  $("#btn-bell").setAttribute("aria-label", t("notifications")); $("#btn-backup").setAttribute("aria-label", t("backup"));
  $("#pal-q").placeholder = t("s_ph");
}
function setLang(l){ prefs.lang = l; savePrefs(); applyLang(); renderAll(); sendPrefs(); }

/* ---------- skin ---------- */
const mq = matchMedia("(prefers-color-scheme: dark)");
const effMode = () => prefs.mode === "auto" ? (mq.matches ? "dark" : "light") : prefs.mode;
let PAL = {};
function applySkin(){
  const R0 = document.documentElement; R0.classList.add("skin-fade"); clearTimeout(applySkin.t); applySkin.t = setTimeout(() => R0.classList.remove("skin-fade"), 520);
  let sk = SKINS.find(s => s.id === prefs.skin) || SKINS[0];
  if(sk.lock && !owns(sk.lock)) sk = SKINS[0];
  const m = effMode(), p = sk[m === "dark" ? "d" : "l"], r = document.documentElement;
  r.dataset.skin = sk.id; r.dataset.mode = m;
  for(const [k, v] of Object.entries(p)) r.style.setProperty("--" + k, v);
  PAL = Object.assign({dark:m === "dark"}, p);
  const meta = $('meta[name="theme-color"]'); if(meta) meta.content = p.bg2;
  wallReset();
  if(window.ODWall) ODWall.glass();
}
mq.addEventListener("change", () => { if(prefs.mode === "auto"){ applySkin(); sendPrefs(true); } });

/* ---------- apps: trilho, abas e quadros ---------- */
const appById = id => APPS.find(a => a.id === id);
const frames = {}; // id -> {el, iframe, ready, immersed}
function renderRail(){
  let h = "", last = null;
  for(const g of GROUPS){
    const list = APPS.filter(a => a.group === g); if(!list.length) continue;
    if(last) h += `<span class="rail-sep"></span>`; last = g;
    h += list.map(a => `<button class="rail-btn${st.active === a.id ? " on" : ""}${frames[a.id] ? " open" : ""}" data-act="open" data-app="${a.id}" aria-label="${esc(a.name)}"><span class="ic">${icon(a.id)}</span><span class="tip">${esc(a.name)}</span></button>`).join("");
  }
  $("#rail-apps").innerHTML = h;
  $("#rail-home").classList.toggle("on", st.active === "home");
  $("#rail-me").innerHTML = avatarHtml(42);
}
/* dica flutuante dos ícones da barra lateral (fora do trilho, que tem rolagem e cortava o texto) */
(function(){
  const tip = document.createElement("div"); tip.id = "rail-tip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip);
  const off = () => tip.classList.remove("on");
  const show = b => { const tx = ((b.querySelector(".tip") || {}).textContent || b.getAttribute("aria-label") || "").trim(); if(!tx){ off(); return; } const r = b.getBoundingClientRect(); tip.textContent = tx; tip.style.top = (r.top + r.height / 2) + "px"; tip.style.left = (r.right + 10) + "px"; tip.classList.add("on"); };
  document.addEventListener("pointerover", e => { const b = e.target.closest && e.target.closest("#rail .rail-btn"); if(b && e.pointerType !== "touch") show(b); else off(); });
  document.addEventListener("focusin", e => { const b = e.target.closest && e.target.closest("#rail .rail-btn"); if(b) show(b); else off(); });
  document.addEventListener("pointerdown", off); document.addEventListener("focusout", off); addEventListener("blur", off); document.addEventListener("scroll", off, true);
})();
let prevTabs = null;
function renderTabs(){
  const tabs = window.ODTabs ? ODTabs.order(st.tabs.filter(appById)) : st.tabs.filter(appById);
  const isNew = id => prevTabs && !prevTabs.has(id);
  $("#tabs").innerHTML = `<button class="tab home${st.active === "home" ? " on" : ""}" data-act="home" role="tab" aria-selected="${st.active === "home"}">${SVG.home}<span class="nm">${t("home")}</span></button>` +
    tabs.map(id => { const a = appById(id), f = frames[id];
      return `<div class="tab${st.active === id ? " on" : ""}${isNew(id) ? " new" : ""}${window.ODTabs && ODTabs.isPin(id) ? " pin" : ""}" draggable="true" title="${esc(a.name)}" role="tab" aria-selected="${st.active === id}" data-act="tab" data-app="${id}"><span class="ic">${icon(id)}</span><span class="nm">${esc(a.name)}</span>${f && f.immersed ? `<i class="imm" title="${esc(t("immersion"))}"></i>` : ""}<button class="x" data-act="close-tab" data-app="${id}" aria-label="${esc(t("closeTab"))}">${SVG.x}</button></div>`; }).join("");
  $("#btn-imm").hidden = st.active === "home";
  prevTabs = new Set(tabs);
  if(window.ODTabs) ODTabs.after();
}
/* "*" faz a permissão valer também quando o sistema é aberto como arquivo (file://), onde a origem do quadro é opaca */
function wideAllow(str){ return str.split(";").map(x => x.trim()).filter(Boolean).map(x => x.includes(" ") ? x : x + " *").join("; "); }
function ensureFrame(id){
  if(frames[id]) return frames[id];
  const a = appById(id); if(!a) return null;
  if(a.native && window.ODNative) return ODNative.frame(id, a);   // programa nativo (OS): aba sem iframe, a janela do programa é presa ao retângulo dela
  const el = document.createElement("div"); el.className = "frame"; el.dataset.app = id;
  let note = "";
  if(a.notice === "tafeito" && !st.tfNote){
    const link = (window.TAFEITO_WINDOWS_URL || "");
    note = `<div class="app-note">${SVG.info}<p>${esc(t("tf_notice"))} ${esc(t("tf_download"))}</p>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">⬇ Windows</a>` : `<span class="soon-link">⬇ ${esc(t("tf_soon"))}</span>`}<button data-act="tf-ok">${esc(t("dismiss"))}</button></div>`;
  }
  el.innerHTML = `${note}<iframe title="${esc(a.name)}" allow="${esc(wideAllow(a.allow || "autoplay; fullscreen; clipboard-write; geolocation"))}"></iframe><div class="loading"><span class="spin">${icon(id)}</span></div>`;
  $("#frames").appendChild(el);
  const ifr = el.querySelector("iframe");
  if(a.custom && window.ODApps) ODApps.decorate(el, ifr, a);
  const f = frames[id] = {el, iframe:ifr, ready:false, immersed:false};
  let ov = null;
  if(prefs.intros !== false && window.ODIntro && ODIntro.has(id) && !matchMedia("(prefers-reduced-motion: reduce)").matches){
    ov = ODIntro.start(a, el, prefs.lang); if(ov) el.classList.add("has-intro");
  }
  ifr.addEventListener("load", () => { f.ready = true; el.classList.add("ready"); sendPrefs(false, id); if(ov) ov._finish(); });
  ifr.src = appUrl(a);
  return f;
}
function openApp(id){
  if(!appById(id)) return;
  const ap = appById(id);
  if(ap.native){ if(window.ODNative) ODNative.open(id); return; }
  if(!ap.external && !ap.search){ st.visited = st.visited || []; if(!st.visited.includes(id)){ st.visited.push(id); saveState(); if(window.ODX) ODX.check(); } }
  if(ap.program){ if(window.ODPrograms) ODPrograms.launch(id); return; } // programa do computador: abre na janela dele
  if(ap.needsExt && window.ODEmbedExt && !ODEmbedExt.ok){ ODEmbedExt.gate(id); return; } // precisa da extensão (WhatsApp)
  if(ap.external){ window.open(ap.external, "_blank", "noopener"); return; } // atalho: abre o site em outra janela
  if(!st.tabs.includes(id)) st.tabs.push(id);
  ensureFrame(id); activate(id);
}
function activate(id){
  if(window.ODStats && !(appById(id) || {}).search) ODStats.opened(id);
  if(id !== "home" && window.ODHomebar && ODHomebar.isClean()) ODHomebar.setClean(false);
  const wasImm = document.body.classList.contains("immersed");
  st.active = id; saveState();
  for(const [k, f] of Object.entries(frames)) f.el.classList.toggle("on", k === id);
  $("#home").hidden = id !== "home";
  if(id === "home"){ renderHome(); setImmersed(false, true); const h = $("#home"); h.classList.remove("enter"); void h.offsetWidth; h.classList.add("enter"); clearTimeout(h._en); h._en = setTimeout(() => h.classList.remove("enter"), 1600); }   // a animação só toca ao entrar; redesenhos (salvar, conquistas…) não repetem
  else { const f = frames[id]; if(f && f.immersed !== wasImm) setImmersed(f.immersed, true); if(f) setTimeout(() => { try{ f.iframe.contentWindow.focus(); }catch(e){} }, 60); }
  renderTabs(); renderRail(); wallVisible();
  if(window.ODNative) ODNative.sync();
}
function closeTab(id){
  const f = frames[id]; if(f){ if(f.native && window.ODNative) ODNative.closed(id); f.el.remove(); delete frames[id]; }
  const i = st.tabs.indexOf(id); st.tabs = st.tabs.filter(x => x !== id);
  if(st.active === id){ const next = st.tabs[Math.min(i, st.tabs.length - 1)]; activate(next || "home"); }
  else { renderTabs(); renderRail(); saveState(); }
}
function sendPrefs(force, onlyId){
  const p = {lang:prefs.lang, skin:prefs.skin, mode:prefs.applyApps ? effMode() : "auto", accent:PAL.acc, glass:window.ODWall ? ODWall.info() : null, lite:!!prefs.lite};
  for(const [id, f] of Object.entries(frames)){
    if(onlyId && id !== onlyId) continue;
    try{ f.iframe.contentWindow.postMessage({od:"prefs", prefs:p, force:!!force}, "*"); }catch(e){}
    if(GAME_IDS.includes(id)){ // os jogos pedem o tema no formato do Ressonância
      const dk = p.mode === "dark" || (p.mode === "auto" && effMode() === "dark");
      const vars = {"--bg":PAL.bg, "--fg":PAL.ink, "--mute":PAL.mut, "--line":PAL.line, "--panel":PAL.panel, "--chip":PAL.panel2, "--accent":PAL.acc};
      try{ f.iframe.contentWindow.postMessage({rz:"theme", vars, dark:dk}, "*"); }catch(e){}
    }
  }
}
const GAME_IDS = ["neon-breach", "orbita", "ilha"];

/* ---------- imersão ---------- */
function setImmersed(on, silent){
  const id = st.active, f = frames[id];
  if(id === "home") on = false;
  if(f) f.immersed = on;
  const was = document.body.classList.contains("immersed");
  document.body.classList.toggle("immersed", on);
  $("#imm-title").textContent = on && appById(id) ? appById(id).name : "";
  if(on && !was && !silent){
    const fl = document.createElement("div"); fl.className = "imm-flash"; document.body.appendChild(fl); setTimeout(() => fl.remove(), 800);
    try{ if(!(f && f.native) && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }catch(e){}
    showImmBar(2600);
  }
  if(!on && was && document.fullscreenElement && !silent){ try{ document.exitFullscreen(); }catch(e){} }
  if(!on) $("#imm-bar").classList.remove("show");
  renderTabs(); wallVisible();
  if(window.ODNative) ODNative.sync();
  if(f) setTimeout(() => { try{ f.iframe.contentWindow.focus(); }catch(e){} }, 80);
}
let immT;
function showImmBar(ms){ const b = $("#imm-bar"); b.classList.add("show"); clearTimeout(immT); immT = setTimeout(() => { if(!b.matches(":hover")) b.classList.remove("show"); }, ms || 2200); }
$("#imm-zone").addEventListener("mouseenter", () => showImmBar(2600));
$("#imm-bar").addEventListener("mouseleave", () => showImmBar(900));
document.addEventListener("fullscreenchange", () => {
  // sair da tela cheia (Esc do navegador) também sai da imersão
  if(!document.fullscreenElement && document.body.classList.contains("immersed")) setImmersed(false, true);
});

/* ---------- avatar ---------- */
function avatarHtml(size, opts){
  const p = st.profile || {}, fr = (opts && opts.frame) || st.equip.frame || "fr-basic";
  const inner = (opts && opts.emoji) ? `<span class="em">${opts.emoji}</span>` : p.photo ? `<img src="${esc(p.photo)}" alt="">` : `<span class="em">${esc(p.avatar || "🌙")}</span>`;
  return `<span class="av ${fr}" style="--s:${size}px">${inner}${FRAME_DECO[fr] || ""}</span>`;
}

/* o app enxerga o mesmo armazenamento do sistema? (teste de verdade: lê a mesma chave pelos dois lados) */
function shimOk(id, flag){
  try{ const w = frames[id].iframe.contentWindow; const a = w.localStorage.getItem("od:state"), b = ODStore.getItem("od:state"); if(b != null) return a === b; }catch(e){}
  return !!flag;
}

/* ---------- botão direito: o menu do navegador some e entra o do OnlineDesktop ---------- */
const CTXS = {home:["Início","Home","Inicio"], search:["Pesquisar","Search","Buscar"], look:["Configurações","Settings","Configuración"], save:["Salvar sistema","Save system","Guardar sistema"], lock:["Bloquear","Lock","Bloquear"], stats:["Estatísticas de uso","Usage statistics","Estadísticas de uso"], manual:["Manual","Manual","Manual"],
  reload:["Recarregar este app","Reload this app","Recargar esta app"], imm:["Modo imersão","Immersion mode","Modo inmersión"], pop:["Abrir em janela própria","Open in its own window","Abrir en ventana propia"], close:["Fechar esta aba","Close this tab","Cerrar esta pestaña"], sys:["Sistema","System","Sistema"]};
let sysMenu = null;
function hideSysMenu(){ if(sysMenu) sysMenu.hidden = true; }
function showSysMenu(x, y, appId){
  const c = k => CTXS[k][prefs.lang === "en" ? 1 : prefs.lang === "es" ? 2 : 0];
  const id = appId || (st.active !== "home" && frames[st.active] ? st.active : null), ap = id && appById(id);
  const rows = [];
  if(ap){ if(!ap.native) rows.push(["reload", c("reload")]); rows.push(["imm", c("imm")]); if(ap.url) rows.push(["pop", c("pop")]); rows.push(["close", c("close")], "-"); }
  rows.push(["home", c("home")], ["search", c("search") + "  Alt+K"], ["look", c("look")], "-", ...(OSM() ? [] : [["save", c("save") + "  Ctrl+S"]]), ["stats", c("stats")], ...(OSM() ? [] : [["lock", c("lock") + "  Alt+L"]]), ["manual", c("manual")]);
  if(!sysMenu){ sysMenu = document.createElement("div"); sysMenu.className = "ctx"; sysMenu.id = "sysctx"; document.body.appendChild(sysMenu);
    sysMenu.addEventListener("click", e => { const b = e.target.closest("[data-sc]"); if(!b) return; const k = b.dataset.sc, a = sysMenu.dataset.app; hideSysMenu();
      if(k === "reload"){ try{ frames[a].iframe.contentWindow.location.reload(); }catch(e2){} } else if(k === "imm") run("immersion"); else if(k === "pop"){ const p = appById(a); if(p && p.url) window.open(new URL(p.url, location.href).href, "_blank"); }
      else if(k === "close") closeTab(a); else if(k === "look") run("appearance"); else run(k); });
    document.addEventListener("click", e => { if(!e.target.closest("#sysctx")) hideSysMenu(); }, true);
    addEventListener("blur", hideSysMenu); addEventListener("resize", hideSysMenu); document.addEventListener("keydown", e => { if(e.key === "Escape") hideSysMenu(); }, true);
  }
  sysMenu.dataset.app = id || "";
  sysMenu.innerHTML = (ap ? `<div class="ctx-h"><span class="ic">${icon(id)}</span>${esc(ap.name)}</div>` : `<div class="ctx-h">OnlineDesktop</div>`) + rows.map(r => r === "-" ? "<hr>" : `<button data-sc="${r[0]}"><span>${esc(r[1])}</span></button>`).join("");
  sysMenu.hidden = false; const w = sysMenu.offsetWidth, h = sysMenu.offsetHeight;
  sysMenu.style.left = Math.max(6, Math.min(x, innerWidth - w - 8)) + "px"; sysMenu.style.top = Math.max(6, Math.min(y, innerHeight - h - 8)) + "px";
}
document.addEventListener("contextmenu", e => {
  if(e.defaultPrevented || e.shiftKey) return;     // Shift + botão direito ainda abre o menu do navegador
  if(e.target.closest && e.target.closest("input,textarea,select,[contenteditable=''],[contenteditable='true']")) return;
  e.preventDefault(); showSysMenu(e.clientX, e.clientY);
});

/* ---------- início ---------- */
let clockT;
const isFav = id => Array.isArray(prefs.favs) && prefs.favs.includes(id);
const appCard = window.appCard = a => `<button class="app-card${frames[a.id] ? " is-open" : ""}" style="--c:${a.color}" data-act="open" data-app="${a.id}"><span class="ic">${icon(a.id)}</span><span class="t"><h3>${esc(a.name)}</h3><p>${esc(a.desc ? L(a.desc) : (() => { try{ return new URL(a.url).hostname; }catch(e){ return ""; } })())}</p></span><span class="open">${frames[a.id] ? "●" : esc(t("open"))}</span><span class="fav${isFav(a.id) ? " on" : ""}" role="button" data-act="fav" data-app="${a.id}" aria-pressed="${isFav(a.id)}" title="${esc(t(isFav(a.id) ? "favDel" : "favAdd"))}" aria-label="${esc(t(isFav(a.id) ? "favDel" : "favAdd"))}">${isFav(a.id) ? "★" : "☆"}</span></button>`;
function favSection(){
  const list = (prefs.favs || []).map(appById).filter(Boolean);
  return `<section class="sec"><div class="sec-h"><h2>★ ${esc(t("g_fav"))}</h2></div>${list.length ? `<div class="apps">${list.map(appCard).join("")}</div>` : `<p class="fav-empty">${esc(t("favEmpty"))}</p>`}</section>`;
}
function renderHome(){
  const p = st.profile, name = p && p.name;
  const groups = GROUPS.map(g => {
    const apps = APPS.filter(a => a.group === g && !a.custom), soon = SOON.filter(s => s.group === g);
    if(!apps.length && !soon.length) return "";
    return `<section class="sec"><div class="sec-h"><h2>${esc(t("g_" + g))}</h2></div><div class="apps">
      ${apps.map(appCard).join("")}
      ${soon.map(s => `<div class="app-card soon"><span class="ic">${ICONS.soon}</span><span class="t"><h3>${esc(s.name)}</h3><p>${esc(t("soon"))}</p></span></div>`).join("")}
    </div>${g === "games" ? `<p class="note">${esc(t("soonNote"))}</p>` : ""}</section>`;
  }).join("");
  const own = ITEMS.filter(i => owns(i.id)).length;
  const preview = ITEMS.filter(i => i.kind === "wallpaper" || i.kind === "effect").slice(0, 10);
  const open = st.tabs.filter(appById);
  const bk = st.backup;
  const contHtml = window.ODSys ? ODSys.homeHtml() : "";
  $("#home").innerHTML = `
    <div class="hero">
      <span data-act="profile" title="${esc(t("profile"))}">${avatarHtml(84)}</span>
      <div class="hero-txt"><h1>${name ? t("hello", `<b>${esc(name)}</b>`) : esc(t("helloAnon"))}</h1><p>${esc(t("tagline"))}</p><p class="anyos">🌐 ${esc(t("anyOS"))}</p>
        ${open.length ? `<div class="chips">${open.map(id => `<button class="chip" data-act="tab" data-app="${id}"><span class="ic">${icon(id)}</span>${esc(appById(id).name)}</button>`).join("")}</div>` : ""}</div>
      <div class="clock"><b id="clock-t"></b><span id="clock-d"></span>${window.ODX ? ODX.homeExtras() : ""}${window.ODHomebar ? ODHomebar.cleanBtn() : ""}</div>
    </div>
    ${window.ODHomebar ? ODHomebar.html() : ""}
    ${window.ODX ? ODX.banner() : ""}
    ${contHtml}
    ${favSection()}${groups}${window.ODNative ? ODNative.homeHtml() : ""}
    ${window.ODApps ? ODApps.homeHtml() : ""}
    <section class="sec duo">
      <div class="card"><h3>${esc(t("collection"))}</h3><p>${esc(t("collectionSub"))}</p>
        <div class="bar"><i style="width:${(own / ITEMS.length * 100).toFixed(1)}%"></i></div><p><b>${esc(t("collected", own, ITEMS.length))}</b></p>
        <div class="mini-items">${preview.map(i => `<span class="${owns(i.id) ? "" : "lock"}" title="${esc(L(i.name))}${owns(i.id) ? "" : " — 🔒 " + esc(L(i.how))}">${thumbCanvas(i, 42)}</span>`).join("")}</div>
        <div class="row" style="margin-top:14px"><button class="btn sm" data-act="collection">${esc(t("a_collection"))}</button></div></div>
      ${OSM() ? "" : `<div class="card"><h3>${esc(t("backup"))}</h3><p id="bk-l1">${window.ODLock ? esc(ODLock.fileLine()) : ""}</p>
        <p id="bk-l2" style="margin-top:6px">${esc(window.ODLock ? ODLock.statusLine() : "")}</p>
        <div class="row" style="margin-top:14px"><button class="btn sm" data-act="backup">${esc(t("a_backup"))}</button></div></div>`}
    </section>
    <div class="foot"><span>${esc(t("footer"))}</span><span>OnlineDesktop · ${esc(t("version", OD_VERSION))}</span></div>`;
  paintThumbs($("#home"));
  if(window.ODX) ODX.homeReady();
  tickClock(); clearInterval(clockT); clockT = setInterval(tickClock, 1000);
}
function tickClock(){
  const a = $("#clock-t"), b = $("#clock-d"); if(!a) return;
  const d = new Date();
  a.textContent = d.toLocaleTimeString(prefs.lang, {hour:"2-digit", minute:"2-digit"});
  b.textContent = d.toLocaleDateString(prefs.lang, {weekday:"long", day:"numeric", month:"long"});
}
const fmtTime = ms => new Date(ms).toLocaleString(prefs.lang, {day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"});

/* miniaturas (papéis de parede e efeitos desenhados num canvas pequeno) */
function thumbCanvas(item, size, hgt){
  if(item.kind === "frame") return avatarHtml(Math.round(size * .62), {frame:item.id, emoji:(st.profile && st.profile.avatar) || "🌙"});
  if(item.kind === "skin" && item.season){ const sk = SKINS.find(s => s.lock === item.id), c = sk.d; return `<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="${c.bg}"/><circle cx="30" cy="10" r="12" fill="${c.wp1}" opacity=".8"/><circle cx="8" cy="34" r="14" fill="${c.wp2}" opacity=".7"/><rect x="9" y="15" width="22" height="10" rx="5" fill="${c.acc}"/><rect x="9" y="28" width="22" height="5" rx="2.5" fill="${c.panel2}"/></svg>`; }
  if(item.kind === "skin") return `<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="#07060D"/><path d="M0 28h40" stroke="#2EF2FF" stroke-width="2"/><path d="M0 34h40" stroke="#FF3FB4" stroke-width="2"/><circle cx="20" cy="16" r="8" fill="#FFE53F"/></svg>`;
  return `<canvas data-thumb="${item.id}" width="${size * 2}" height="${(hgt || size) * 2}"></canvas>`;
}
function paintThumbs(root){
  root.querySelectorAll("canvas[data-thumb]").forEach(c => {
    const it = ITEMS.find(i => i.id === c.dataset.thumb); if(!it) return;
    const g = c.getContext("2d"), w = c.width, h = c.height;
    if(it.kind === "wallpaper"){ const W = Object.create(WP[it.id]); W.init(w, h); for(let k = 0; k < 40; k++) W.draw(g, w, h, 3 + k * .05, PAL); }
    else { g.fillStyle = PAL.dark ? "#120e26" : "#2a2150"; g.fillRect(0, 0, w, h); const fx = FX[it.rz];
      if(fx && fx.draw) fx.draw(g, w, h * 3, 2);
      else if(fx){ const ps = Array.from({length:Math.max(6, Math.round(fx.n / 3))}, () => fx.make(w, h, true)); for(let k = 0; k < 3; k++) ps.forEach(p => fx.step(g, p, w, h, k)); }
      else if(it.rz === "trail" || it.rz === "confetti" || it.rz === "ripples" || it.rz === "glow"){ thumbSpecial(g, w, h, it.rz); }
    }
  });
}
function thumbSpecial(g, w, h, k){
  if(k === "trail"){ for(let i = 0; i < 18; i++){ g.fillStyle = `hsla(${280 + i * 6},100%,75%,${i / 18})`; g.beginPath(); g.arc(w * .15 + i * w * .04, h * .7 - Math.sin(i * .4) * h * .3, 1 + i * .18, 0, TAU); g.fill(); } }
  if(k === "confetti"){ for(let i = 0; i < 26; i++){ g.fillStyle = ["#FF5AA8","#5FE3FF","#FFD36B","#9B7BFF"][i % 4]; g.save(); g.translate(rnd(0, w), rnd(0, h)); g.rotate(rnd(0, TAU)); g.fillRect(-3, -1.5, 6, 3); g.restore(); } }
  if(k === "ripples"){ for(let i = 1; i < 4; i++){ g.strokeStyle = `rgba(95,227,255,${1 - i * .25})`; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h / 2, i * w * .12, 0, TAU); g.stroke(); } }
  if(k === "glow"){ g.strokeStyle = "rgba(255,111,177,.9)"; g.lineWidth = 5; g.shadowColor = "#FF6FB1"; g.shadowBlur = 14; g.strokeRect(6, 6, w - 12, h - 12); g.shadowBlur = 0; }
}

/* ---------- papel de parede animado ---------- */
const wc = $("#wallpaper"), wg = wc.getContext("2d");
let wallId = null, wallObj = null, wallOn = true, wallRaf = 0, wallT0 = performance.now(), wallLast = 0;
function wallReset(){ wallId = null; }
function wallVisible(){
  const wl = window.ODWall && ODWall.info(), custom = !!(window.ODWall && ODWall.has());
  const lite = !!(window.ODLite && ODLite.on());
  wc.style.display = custom || lite ? "none" : "";
  wallOn = !lite && !custom && !document.hidden && (st.active === "home" || !!wl);
  if(wallOn && !wallRaf) wallRaf = requestAnimationFrame(wallLoop);
}
/* qualidade adaptativa: mede quanto custa desenhar o papel de parede e, se o computador estiver sofrendo (sem placa de vídeo, máquina virtual…),
   diminui quadros por segundo e resolução sozinho. Numa máquina boa nada muda. */
let wallLevel = 0, wallFrames = 0, wallWin = 0; // wallLevel 0 = cheio; 1, 2, 3 = cada vez mais econômico
const WALL_FPS = [40, 30, 20, 12], WALL_DPR = [1.5, 1.25, 1, .75];
function softGpu(){ // sem placa de vídeo de verdade (máquina virtual, drivers genéricos)? então o desenho é feito pelo processador
  try{ const g = document.createElement("canvas").getContext("webgl"); if(!g) return true; const e = g.getExtension("WEBGL_debug_renderer_info"); return !!e && /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i.test(String(g.getParameter(e.UNMASKED_RENDERER_WEBGL))); }catch(e){ return false; }
}
wallLevel = softGpu() ? 2 : 0;
function wallLoop(now){
  wallRaf = 0; if(!wallOn) return;
  if(now - wallLast > 1000 / WALL_FPS[wallLevel]){
    wallLast = now; wallFrames++;
    const dpr = Math.min(devicePixelRatio || 1, WALL_DPR[wallLevel]), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    const id = owns(st.equip.wallpaper) && WP[st.equip.wallpaper] ? st.equip.wallpaper : "wp-nebula";
    if(wc.width !== w || wc.height !== h || id !== wallId){ wc.width = w; wc.height = h; wallId = id; wallObj = Object.create(WP[id]); wallObj.init(w, h); }
    wallObj.draw(wg, w, h, (now - wallT0) / 1000, PAL);
  }
  /* se o ritmo real ficou bem abaixo do alvo (computador sofrendo), desce um nível */
  if(!wallWin) wallWin = now;
  if(now - wallWin > 3000){ const fps = wallFrames / ((now - wallWin) / 1000); if(fps < WALL_FPS[wallLevel] * .7 && wallLevel < 3) wallLevel++; wallFrames = 0; wallWin = now; }
  wallRaf = requestAnimationFrame(wallLoop);
}
document.addEventListener("visibilitychange", () => { wallVisible(); fxVisible(); });

/* ---------- efeitos (camada por cima de tudo, sem pegar cliques) ---------- */
const fc = $("#fx"), fg = fc.getContext("2d");
let fxRaf = 0, fxParts = {}, fxT0 = performance.now(), fxBursts = [], fxTrail = [], fxRipples = [];
const fxActive = () => (window.ODLite && ODLite.on()) ? [] : ITEMS.filter(i => i.kind === "effect" && owns(i.id) && st.equip.effects[i.id]).map(i => i.rz);
function fxVisible(){
  const act = fxActive();
  document.body.classList.toggle("glow-on", act.includes("glow"));
  const need = act.some(k => k !== "glow") || fxBursts.length;
  if(need && !document.hidden && !fxRaf) fxRaf = requestAnimationFrame(fxLoop);
  if(!need){ fg.clearRect(0, 0, fc.width, fc.height); }
}
function fxLoop(now){
  fxRaf = 0;
  const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if(fc.width !== w || fc.height !== h){ fc.width = w; fc.height = h; fxParts = {}; }
  fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, w, h); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = w / dpr, H = h / dpr, tt = (now - fxT0) / 1000, act = fxActive();
  for(const k of act){
    const fx = FX[k]; if(!fx) continue;
    if(fx.draw){ fx.draw(fg, W, H, tt); continue; }
    let ps = fxParts[k]; if(!ps) ps = fxParts[k] = Array.from({length:fx.n}, () => fx.make(W, H, true));
    for(let i = 0; i < ps.length; i++) if(!fx.step(fg, ps[i], W, H, tt)) ps[i] = fx.make(W, H, false);
  }
  if(act.includes("trail")) fxTrail = fxTrail.filter(p => { p.l -= .03; p.y += .3; fg.fillStyle = `hsla(${p.h},100%,75%,${p.l})`; fg.beginPath(); fg.arc(p.x, p.y, 1 + p.l * 3, 0, TAU); fg.fill(); return p.l > 0; });
  fxRipples = fxRipples.filter(r => { r.r += 2.4; r.a -= .025; fg.strokeStyle = `rgba(95,227,255,${r.a})`; fg.lineWidth = 2; fg.beginPath(); fg.arc(r.x, r.y, r.r, 0, TAU); fg.stroke(); return r.a > 0; });
  fxBursts = fxBursts.filter(p => { p.vy += .18; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.l -= .008;
    fg.save(); fg.translate(p.x, p.y); fg.rotate(p.r); fg.globalAlpha = Math.max(0, p.l); fg.fillStyle = p.c; fg.fillRect(-4, -2, 8, 4); fg.restore(); return p.l > 0 && p.y < H + 20; });
  fg.globalAlpha = 1;
  if(act.some(k => k !== "glow") || fxBursts.length || fxRipples.length) fxRaf = requestAnimationFrame(fxLoop); else fg.clearRect(0, 0, W, H);
}
function confetti(x, y, n){
  const cols = [PAL.acc, PAL.acc2, PAL.acc3, "#FFD36B", "#ffffff"];
  for(let i = 0; i < (n || 90); i++){ const a = rnd(-Math.PI, 0), v = rnd(4, 11); fxBursts.push({x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, r:rnd(0, TAU), vr:rnd(-.2, .2), l:1, c:cols[i % cols.length]}); }
  if(!fxRaf) fxRaf = requestAnimationFrame(fxLoop);
}
addEventListener("pointermove", e => { if(fxActive().includes("trail")){ fxTrail.push({x:e.clientX, y:e.clientY, l:1, h:rnd(260, 340)}); if(fxTrail.length > 80) fxTrail.shift(); } });
addEventListener("pointerdown", e => { const a = fxActive(); if(a.includes("ripples")){ fxRipples.push({x:e.clientX, y:e.clientY, r:4, a:.9}); if(!fxRaf) fxRaf = requestAnimationFrame(fxLoop); } if(a.includes("confetti") && Math.random() < .35) confetti(e.clientX, e.clientY, 24); });

/* ---------- Coleção ---------- */
const owns = id => { const it = ITEMS.find(i => i.id === id); return !!(it && it.free) || st.owned.includes(id); };
function unlock(ids, opts){
  const got = [];
  for(const id of [].concat(ids)){ const it = ITEMS.find(i => i.id === id); if(!it || owns(id)) continue; st.owned.push(id); got.push(it); }
  if(!got.length) return;
  saveState();
  if(opts && opts.silent) { $("#coll-dot").hidden = false; return; }
  for(const it of got) addNotice({kind:"unlock", title:t("unlocked"), text:t("unlockedText", L(it.name)), act:"collection"});
  if(got.length <= 2) got.forEach(it => toastUnlock(it)); else toastUnlock(got[0], got.length);
  $("#coll-dot").hidden = false;
  confetti(innerWidth - 200, innerHeight - 60, 70);
  if(got.some(i => i.kind === "skin")) applySkin();
  if(st.active === "home") renderHome();
  if(dlg.open && $("#sheet").dataset.view === "collection") renderCollection();
}
/* conquistas lidas do que os apps guardam no navegador (mesmo site) */
function checkAchievements(silent){
  const ids = [];
  const aa = read("animeteca:v1", null);
  if(aa && Array.isArray(aa.animes)){
    const all = aa.animes, done = all.filter(a => a.my && a.my.status === "completo").length, tens = all.filter(a => a.my && a.my.score === 10).length;
    if(all.length >= 10) ids.push("wp-sakura");
    if(done >= 50) ids.push("wp-mochi");
    if(done >= 100) ids.push("fr-crown");
    if(tens >= 10) ids.push("fr-star");
    if(aa.retros && Object.values(aa.retros).some(r => r && r.seen)) ids.push("wp-grid");
  }
  const tf = read("desb", null);
  if(tf){
    if(Array.isArray(tf.items) && tf.items.filter(i => i.done).length >= 10) ids.push("wp-waves");
    if(Array.isArray(tf.alarms) && tf.alarms.filter(a => !a.tmp).length >= 3) ids.push("fr-sakura");
  }
  const rz = read("rz.fx.v1", null);
  if(rz && Array.isArray(rz.own)){
    for(const k of rz.own){ const it = ITEMS.find(i => i.rz === k); if(it) ids.push(it.id); }
    if(rz.own.length >= 3) ids.push("skin-arcade");
  }
  if(st.backup.everSaved) ids.push("fr-neon");
  if(window.ODX) ids.push(...ODX.seasonIds());
  unlock(ids, {silent});
  if(window.ODX) ODX.check(silent);
}
function toastUnlock(it, n){
  const el = document.createElement("div"); el.className = "toast unlock";
  el.innerHTML = `<span class="ic">${thumbCanvas(it, 48)}</span><span><b>${esc(t("unlocked"))}</b><p>${esc(n ? t("unlockedMany", n) : t("unlockedText", L(it.name)))}</p></span>`;
  $("#toasts").appendChild(el); paintThumbs(el);
  el.addEventListener("click", () => openCollection());
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 5200);
}

/* ---------- avisos rápidos e notificações ---------- */
function toast(title, text, kind, action){
  const el = document.createElement("div"); el.className = "toast " + (kind || "");
  el.innerHTML = `<span class="ic">${kind === "ok" ? SVG.check : kind === "warn" ? SVG.warn : SVG.info}</span><span><b>${esc(title)}</b>${text ? `<p>${esc(text)}</p>` : ""}</span>${action ? `<button data-act="${action.act}">${esc(action.label)}</button>` : ""}`;
  $("#toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 4200);
}
function addNotice(n){
  n = Object.assign({id:Math.random().toString(36).slice(2), at:Date.now()}, n);
  if(n.key) st.notices = st.notices.filter(x => x.key !== n.key);
  st.notices.unshift(n); st.notices = st.notices.slice(0, 100); saveState(); renderBell();
}
function renderBell(){
  const c = $("#bell-count"), n = st.notices.filter(x => !x.read).length;
  c.hidden = !n; c.textContent = n > 9 ? "9+" : n;
}
function openBell(){
  const p = $("#pop-bell");
  if(!p.hidden){ p.hidden = true; return; }
  closePops();
  const r = $("#btn-bell").getBoundingClientRect(); p.style.right = (innerWidth - r.right) + "px"; p.style.left = "auto";
  p.innerHTML = `<h3>${esc(t("notifications"))}${st.notices.length ? `<span style="display:flex;gap:6px"><button data-act="bell-read">${esc(window.ODSys ? ODSys.label("markRead") : "")}</button><button data-act="bell-clear">${esc(t("clearAll"))}</button></span>` : ""}</h3>` +
    (st.notices.length ? st.notices.map(n => {
      const app = n.app && appById(n.app);
      return `<div class="ntf"><span class="ic k-${esc(n.kind || "info")}">${app ? icon(app.id) : n.kind === "unlock" ? SVG.star : n.kind === "backup" ? SVG.cloud : SVG.info}</span><div><b>${esc(n.title)}</b>${n.text ? `<p>${esc(n.text)}</p>` : ""}<small>${esc(fmtTime(n.at))}</small>${n.act ? `<div class="act"><button class="btn sm" data-act="${esc(n.act)}">${esc(n.actLabel || t("open"))}</button></div>` : ""}</div></div>`;
    }).join("") : `<div class="empty">${esc(t("noNotif"))}</div>`);
  p.hidden = false;
  st.notices.forEach(n => n.read = true); saveState(); renderBell();
}
function openLang(){
  const p = $("#pop-lang");
  if(!p.hidden){ p.hidden = true; return; }
  closePops();
  const r = $("#btn-lang").getBoundingClientRect(); p.style.right = (innerWidth - r.right) + "px"; p.style.left = "auto"; p.style.width = "220px";
  p.innerHTML = `<h3>${esc(t("language"))}</h3>` + LANGS.map(([id]) => `<button class="lang-it${prefs.lang === id ? " on" : ""}" data-act="set-lang" data-lang="${id}">${esc(I18N[id].lang_name)}</button>`).join("");
  p.hidden = false;
}
function closePops(){ $("#pop-bell").hidden = true; $("#pop-lang").hidden = true; }

/* ---------- janelas ---------- */
const dlg = $("#dlg"), sheet = $("#sheet");
function openSheet(view, html, size){
  sheet.dataset.view = view; sheet.className = size || ""; sheet.innerHTML = html;
  if(!dlg.open) dlg.showModal();
  paintThumbs(sheet);
}
const head = title => `<div class="sh-head"><h2>${esc(title)}</h2><button class="x" data-act="dlg-close" aria-label="${esc(t("close"))}">${SVG.x}</button></div>`;
dlg.addEventListener("click", e => { if(e.target === dlg && sheet.dataset.view !== "welcome") dlg.close(); });
dlg.addEventListener("cancel", e => { if(sheet.dataset.view === "welcome") e.preventDefault(); });

function openAppearance(){
  const m = prefs.mode;
  openSheet("appearance", head(t("appearance")) + `<div class="sh-body">
    ${window.ODSys ? ODSys.settingsHtml() : ""}
    ${window.ODSystem ? ODSystem.settingsHtml() : ""}
    ${window.ODPerms ? ODPerms.settingsHtml() : ""}
    ${window.ODUpdate ? ODUpdate.settingsHtml() : ""}
    ${window.ODLite ? ODLite.html() : ""}
    <p class="lbl-h">${esc(t("mode"))}</p>
    <div class="seg">${["light", "dark", "auto"].map(k => `<button class="${m === k ? "on" : ""}" data-act="set-mode" data-mode="${k}">${esc(t(k))}</button>`).join("")}</div>
    <label class="check"><input type="checkbox" id="apply-apps" ${prefs.applyApps ? "checked" : ""}> ${esc(t("applyToApps"))}</label>
    <label class="check"><input type="checkbox" id="intros-opt" ${prefs.intros !== false ? "checked" : ""}> ${esc(t("intros"))}</label>
    ${window.ODX ? ODX.appearanceHtml() : ""}
    ${window.ODWall ? ODWall.html() : ""}
    ${window.ODLockBg ? ODLockBg.html() : ""}
    ${window.ODAqua ? ODAqua.settingsHtml() : ""}
    <p class="lbl-h">${esc(t("skins"))}</p>
    <div class="skin-grid">${SKINS.map(s => { const p = s[effMode() === "dark" ? "d" : "l"], lk = s.lock && !owns(s.lock);
      return `<button class="skin${prefs.skin === s.id ? " on" : ""}${lk ? " lock" : ""}" data-act="set-skin" data-skin="${s.id}" ${lk ? `title="${esc(L(ITEMS.find(i => i.id === s.lock).how))}"` : ""}>
        <span class="pv" style="background:${p.bg}"><i class="r" style="background:${p.bg2}"></i><span class="m"><b style="background:linear-gradient(90deg,${p.acc},${p.acc2})"></b><em style="background:${p.panel};border:1px solid ${p.line}"></em></span></span>
        ${lk ? `<span class="lk">🔒 ${esc(t("lockedSkin"))}</span>` : ""}<span class="nm"><span>${esc(s.name)}</span><span style="display:flex;gap:3px"><i style="width:10px;height:10px;border-radius:50%;background:${p.acc}"></i><i style="width:10px;height:10px;border-radius:50%;background:${p.acc2}"></i><i style="width:10px;height:10px;border-radius:50%;background:${p.acc3}"></i></span></span></button>`; }).join("")}</div>
    <p class="lbl-h">${esc(t("wallpaper"))} · ${esc(t("effects"))}</p>
    <div class="row"><button class="btn" data-act="collection">${esc(t("a_collection"))}</button></div>
    ${window.ODManager ? `<p class="lbl-h">${esc(ODManager.label())}</p><div class="row"><button class="btn" data-act="apps-manage">${esc(ODManager.label())}</button></div>` : ""}
  </div>`);
}

let collFilter = "wallpaper";
function openCollection(){ collFilter = collFilter || "wallpaper"; renderCollection(); $("#coll-dot").hidden = true; }
function renderCollection(){
  const own = ITEMS.filter(i => owns(i.id)).length, kinds = ["wallpaper", "effect", "frame", "skin"];
  const list = ITEMS.filter(i => i.kind === collFilter);
  const html = head(t("collection")) + `<div class="sh-body">
    <div class="coll-top"><b>${esc(t("collected", own, ITEMS.length))}</b><div class="bar"><i style="width:${(own / ITEMS.length * 100).toFixed(1)}%"></i></div></div>
    <p class="note" style="margin:0 0 14px">${esc(t("collectionSub"))}</p>
    <div class="seg" style="margin-bottom:14px;flex-wrap:wrap">${kinds.map(k => `<button class="${collFilter === k ? "on" : ""}" data-act="coll-filter" data-k="${k}">${esc(t("k_" + k))} <small style="opacity:.6">${ITEMS.filter(i => i.kind === k && owns(i.id)).length}/${ITEMS.filter(i => i.kind === k).length}</small></button>`).join("")}</div>
    ${collFilter === "effect" ? `<p class="note" style="margin:-4px 0 12px">${esc(t("effectsLimit"))}</p>` : ""}
    <div class="it-grid">${list.map(it => itemCard(it)).join("")}</div>
  </div>`;
  if(dlg.open && sheet.dataset.view === "collection"){ const sc = sheet.querySelector(".sh-body").scrollTop; sheet.innerHTML = html; paintThumbs(sheet); sheet.querySelector(".sh-body").scrollTop = sc; }
  else openSheet("collection", html, "wide");
  // marca como vistos
  const fresh = ITEMS.filter(i => owns(i.id) && !st.seenItems.includes(i.id) && !i.free);
  if(fresh.length){ setTimeout(() => { st.seenItems.push(...fresh.map(i => i.id)); saveState(); }, 400); }
}
function itemCard(it){
  const got = owns(it.id), isNew = got && !it.free && !st.seenItems.includes(it.id);
  let on = false, ctl = "";
  if(got){
    if(it.kind === "wallpaper"){ on = st.equip.wallpaper === it.id; ctl = `<button class="btn sm${on ? " pri" : ""}" data-act="equip" data-id="${it.id}" ${on ? "disabled" : ""}>${esc(on ? t("equipped") : t("equip"))}</button>`; }
    if(it.kind === "frame"){ on = st.equip.frame === it.id; ctl = `<button class="btn sm${on ? " pri" : ""}" data-act="equip" data-id="${it.id}" ${on ? "disabled" : ""}>${esc(on ? t("equipped") : t("equip"))}</button>`; }
    if(it.kind === "effect"){ on = !!st.equip.effects[it.id]; ctl = `<button class="sw" role="switch" aria-checked="${on}" aria-label="${esc(L(it.name))}" data-act="toggle-fx" data-id="${it.id}"></button>`; }
    if(it.kind === "skin"){ const sk = SKINS.find(s => s.lock === it.id); on = sk && prefs.skin === sk.id; ctl = `<button class="btn sm${on ? " pri" : ""}" data-act="set-skin" data-skin="${sk ? sk.id : ""}" ${on ? "disabled" : ""}>${esc(on ? t("equipped") : t("equip"))}</button>`; }
  }
  const srcName = it.src === "anime-atlas" ? "Anime Atlas" : it.src === "tafeito" ? "Tá Feito" : it.src === "ressonancia" ? "Ressonância" : it.src === "neon-breach" ? "Neon Breach" : it.src === "ilha" ? "Ilha de Repouso" : it.src === "orbita" ? "Órbita" : it.src === "od" ? "OnlineDesktop" : "";
  return `<div class="it${got ? "" : " lock"}${on ? " on" : ""}">${isNew ? `<span class="new">novo</span>` : ""}
    <div class="pv">${thumbCanvas(it, 176, 104)}${got ? "" : `<span class="lk-ic">${SVG.lock}</span>`}</div>
    <div class="tx"><b>${esc(L(it.name))}</b>${got ? `<small>${srcName ? esc(t("from", srcName)) : ""}</small>` : `<small class="how">🔒 <b>${esc(t("howTo"))}:</b> ${esc(L(it.how))}</small>`}${ctl}</div></div>`;
}
function equip(id){
  const it = ITEMS.find(i => i.id === id); if(!it || !owns(id)) return;
  if(it.kind === "wallpaper"){ st.equip.wallpaper = id; wallReset(); }
  if(it.kind === "frame"){ st.equip.frame = id; renderRail(); if(st.active === "home") renderHome(); }
  saveState(); renderCollection();
}

/* perfil */
let draftPhoto = undefined, draftAvatar = null;
function openProfile(){
  const p = st.profile || {name:"", avatar:"🌙"}; draftPhoto = p.photo || ""; draftAvatar = p.avatar || "🌙";
  const frames = ITEMS.filter(i => i.kind === "frame");
  openSheet("profile", head(t("p_title")) + `<div class="sh-body">
    <div class="prof"><span id="pf-av">${avatarHtml(96)}</span><div style="flex:1;min-width:220px">
      <p class="lbl-h">${esc(t("p_name"))}</p><input class="inp" id="pf-name" maxlength="24" value="${esc(p.name || "")}">
      ${p.since ? `<p class="note">${esc(t("p_since", new Date(p.since).toLocaleDateString(prefs.lang, {day:"numeric", month:"long", year:"numeric"})))}</p>` : ""}</div></div>
    <p class="lbl-h">${esc(t("p_avatar"))}</p>
    <div class="emo">${AVATARS.map(e => `<button class="${!draftPhoto && draftAvatar === e ? "on" : ""}" data-act="pf-emoji" data-e="${e}">${e}</button>`).join("")}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm" data-act="pf-photo">${esc(t("p_photo"))}</button>${draftPhoto ? `<button class="btn sm ghost" data-act="pf-nophoto">${esc(t("p_removePhoto"))}</button>` : ""}</div>
    <p class="lbl-h">${esc(t("k_frame"))}</p>
    <div class="fr-row">${frames.map(f => `<button class="${st.equip.frame === f.id ? "on" : ""}" data-act="equip-frame" data-id="${f.id}" ${owns(f.id) ? "" : `disabled title="${esc(L(f.how))}"`}>${avatarHtml(44, {frame:f.id})}${esc(L(f.name))}${owns(f.id) ? "" : " 🔒"}</button>`).join("")}</div>
  </div><div class="sh-foot"><span style="margin-right:auto;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="share-card">${window.ODX ? esc(ODX.strings("share")) : ""}</button>${window.ODLock && !OSM() ? `<button class="btn" data-act="pw-change">${esc(ODLock.t("change"))}</button>` : ""}</span><button class="btn ghost" data-act="dlg-close">${esc(t("cancel"))}</button><button class="btn pri" data-act="pf-save">${esc(t("save"))}</button></div>`, "narrow");
}
function refreshProfileAv(){
  const tmp = st.profile; st.profile = Object.assign({}, tmp || {}, {photo:draftPhoto, avatar:draftAvatar});
  $("#pf-av").innerHTML = avatarHtml(96); st.profile = tmp;
  $$("#sheet .emo button").forEach(b => b.classList.toggle("on", !draftPhoto && b.dataset.e === draftAvatar));
}
function resizePhoto(file, cb){
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const c = document.createElement("canvas"), s = 160; c.width = c.height = s; const g = c.getContext("2d"), m = Math.min(img.width, img.height);
    g.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s); URL.revokeObjectURL(url); cb(c.toDataURL("image/jpeg", .85)); };
  img.onerror = () => URL.revokeObjectURL(url); img.src = url;
}

/* boas-vindas (primeira vez) */
let wAvatar = "🌙";
function openWelcome(){
  openSheet("welcome", `<div class="welcome"><div class="logo">${icon("logo")}</div><h2>${esc(t("w_title"))}</h2><p>${esc(t("w_text"))}</p>
    <input class="inp" id="w-name" maxlength="24" placeholder="${esc(t("w_namePh"))}" autocomplete="nickname">
    <div class="emo">${AVATARS.map(e => `<button class="${e === wAvatar ? "on" : ""}" data-act="w-emoji" data-e="${e}">${e}</button>`).join("")}</div>
    <div class="row" style="justify-content:center"><div class="seg">${LANGS.map(([id, c]) => `<button class="${prefs.lang === id ? "on" : ""}" data-act="w-lang" data-lang="${id}">${c}</button>`).join("")}</div>
    <button class="btn pri" data-act="w-start" style="min-width:160px">${esc(t("w_start"))}</button></div></div>`, "narrow");
  setTimeout(() => { const i = $("#w-name"); if(i) i.focus(); }, 80);
}
function finishWelcome(){
  const name = ($("#w-name").value || "").trim().slice(0, 24) || "Viajante";
  st.profile = {name, avatar:wAvatar, photo:"", since:Date.now()}; saveState();
  renderAll();
}

/* ---------- sistema (.odisk): salvar/abrir ficam em js/od-lock.js ---------- */
function collect(){ return JSON.stringify({format:"onlinedesktop-backup", v:1, app:"OnlineDesktop", version:OD_VERSION, savedAt:new Date().toISOString(), profile:st.profile && st.profile.name, data:ODStore.snapshot()}, null, 1); }
function markSaved(){   // chamado pelo ODLock depois de cada gravação (não grava nada aqui, senão o sistema ficaria "sujo" de novo)
  st.backup.last = Date.now(); st.backup.everSaved = true; updateBkDot(); checkAchievements();
  syncBkCard();   // só troca os textos do cartão: redesenhar o Início tocaria a animação de entrada de novo
}
function syncBkCard(){ const a = $("#bk-l1"), b = $("#bk-l2"); if(a && window.ODLock) a.textContent = ODLock.fileLine(); if(b && window.ODLock) b.textContent = ODLock.statusLine(); }
function updateBkDot(){ const d = $("#bk-dot"); if(d) d.className = "bk-dot " + (window.ODLock ? ODLock.dot() : "off"); syncBkCard(); }
function openBackup(){ if(window.ODLock) ODLock.panel(); }
function restoreFrom(file){
  file.text().then(txt => {
    let j; try{ j = JSON.parse(txt); }catch(e){ j = null; }
    if(!j || j.format !== "onlinedesktop-backup" || !j.data){ toast(t("b_bad"), "", "warn"); return; }
    if(!confirm(t("b_restoreAsk"))) return;
    ODStore.clear();
    for(const [k, v] of Object.entries(j.data)) try{ ODStore.setItem(k, v); }catch(e){}
    toast(t("b_restored"), "", "ok"); setTimeout(() => { if(window.ODLock) ODLock.reload(true); else location.reload(); }, 900);
  });
}
// qualquer coisa salva por um app (mesmo site) chega aqui como evento "storage"
addEventListener("storage", e => {
  if(e.key === "od:state" || e.key === "od:prefs") return;
  clearTimeout(achT); achT = setTimeout(() => checkAchievements(), 700);
});
let achT;

/* ---------- busca (Alt+K) ---------- */
const pal = $("#palette"); let palSel = 0, palItems = [];
function openPalette(){ closePops(); $("#pal-q").value = ""; renderPalette(); pal.showModal(); setTimeout(() => $("#pal-q").focus(), 30); }
function renderPalette(){
  const q = $("#pal-q").value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const acts = [["home", t("a_home"), SVG.home], ["appearance", t("a_appearance"), SVG.palette], ["collection", t("a_collection"), SVG.star], ["backup", t("a_backup"), SVG.cloud], ["profile", t("a_profile"), SVG.user], ["lang", t("a_lang"), SVG.globe]].filter(a => !(OSM() && a[0] === "backup")).concat(window.ODStats ? [["stats", ODStats.label("title"), SVG.star]] : []);
  const apps = APPS.filter(a => !q || norm(a.name + " " + L(a.desc)).includes(q)).map(a => ({act:"open", app:a.id, label:a.name, ic:icon(a.id), sub:t("g_" + a.group)}));
  const ac = (window.ODApps ? acts.concat([ODApps.act()]) : acts).concat(window.ODManager ? [ODManager.act()] : []).concat(window.ODSystem && ODSystem.act() ? [ODSystem.act()] : []).concat(window.ODTerm ? [ODTerm.act()] : []).filter(a => !q || norm(a[1]).includes(q)).map(a => ({act:a[0], label:a[1], ic:a[2]}));
  const dat = window.ODSys ? ODSys.search(q) : [];
  palItems = [...apps, ...dat, ...ac]; palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
  let i = 0;
  $("#pal-list").innerHTML = !palItems.length ? `<div class="empty">${esc(t("s_none"))}</div>` :
    (apps.length ? `<div class="pal-h">${esc(t("s_apps"))}</div>` + apps.map(a => palRow(a, i++)).join("") : "") +
    (dat.length ? `<div class="pal-h">${esc(ODSys.label("sData"))}</div>` + dat.map(a => palRow(a, i++)).join("") : "") +
    (ac.length ? `<div class="pal-h">${esc(t("s_actions"))}</div>` + ac.map(a => palRow(a, i++)).join("") : "");
}
const palRow = (a, i) => `<button class="pal-it${i === palSel ? " sel" : ""}" data-pi="${i}" role="option"><span class="ic">${a.ic}</span>${esc(a.label)}${a.sub ? `<small>${esc(a.sub)}</small>` : ""}</button>`;
function palRun(i){ const a = palItems[i]; if(!a) return; pal.close(); run(a.act, {app:a.app}); }
$("#pal-q").addEventListener("input", () => { palSel = 0; renderPalette(); });
$("#pal-q").addEventListener("keydown", e => {
  if(e.key === "ArrowDown"){ e.preventDefault(); palSel = (palSel + 1) % Math.max(1, palItems.length); renderPalette(); }
  if(e.key === "ArrowUp"){ e.preventDefault(); palSel = (palSel - 1 + palItems.length) % Math.max(1, palItems.length); renderPalette(); }
  if(e.key === "Enter"){ e.preventDefault(); palRun(palSel); }
});
$("#pal-list").addEventListener("click", e => { const b = e.target.closest("[data-pi]"); if(b) palRun(+b.dataset.pi); });
pal.addEventListener("click", e => { if(e.target === pal) pal.close(); });

/* ---------- ações ---------- */
function run(act, d){
  d = d || {};
  switch(act){
    case "home": activate("home"); break;
    case "open": openApp(d.app); break;
    case "fav": { if(!appById(d.app)) break; const f = prefs.favs = (prefs.favs || []).filter(appById), i = f.indexOf(d.app); if(i >= 0) f.splice(i, 1); else f.push(d.app); savePrefs(); toast((i >= 0 ? "☆ " : "★ ") + appById(d.app).name, t(i >= 0 ? "favOff" : "favOn"), "ok"); if(st.active === "home") renderHome(); break; }
    case "tab": activate(d.app); break;
    case "close-tab": closeTab(d.app); break;
    case "immersion": setImmersed(!document.body.classList.contains("immersed")); break;
    case "immersion-exit": setImmersed(false); break;
    case "search": openPalette(); break;
    case "bell": openBell(); break;
    case "bell-clear": st.notices = []; saveState(); renderBell(); closePops(); break;
    case "lang": openLang(); break;
    case "set-lang": closePops(); setLang(d.lang); break;
    case "appearance": closePops(); openAppearance(); break;
    case "set-mode": prefs.mode = d.mode; savePrefs(); applySkin(); sendPrefs(true); openAppearance(); if(st.active === "home") renderHome(); break;
    case "set-skin": { const sk = SKINS.find(s => s.id === d.skin); if(!sk) break; if(sk.lock && !owns(sk.lock)){ toast(t("locked"), L(ITEMS.find(i => i.id === sk.lock).how), "warn"); break; }
      prefs.skin = d.skin; savePrefs(); applySkin(); sendPrefs(); if(sheet.dataset.view === "collection") renderCollection(); else openAppearance(); if(st.active === "home") renderHome(); break; }
    case "collection": closePops(); openCollection(); break;
    case "coll-filter": collFilter = d.k; renderCollection(); break;
    case "equip": equip(d.id); break;
    case "toggle-fx": st.equip.effects[d.id] = !st.equip.effects[d.id]; saveState(); fxVisible(); renderCollection(); break;
    case "profile": closePops(); openProfile(); break;
    case "pf-emoji": draftAvatar = d.e; draftPhoto = ""; refreshProfileAv(); break;
    case "pf-photo": $("#photo-file").click(); break;
    case "pf-nophoto": draftPhoto = ""; openProfileKeep(); break;
    case "equip-frame": if(owns(d.id)){ st.equip.frame = d.id; saveState(); renderRail(); refreshProfileAv(); $$("#sheet .fr-row button").forEach(b => b.classList.toggle("on", b.dataset.id === d.id)); } break;
    case "pf-save": { const n = ($("#pf-name").value || "").trim().slice(0, 24); st.profile = Object.assign({since:Date.now()}, st.profile || {}, {name:n || (st.profile && st.profile.name) || "Viajante", avatar:draftAvatar, photo:draftPhoto}); saveState(); dlg.close(); renderAll(); break; }
    case "w-emoji": wAvatar = d.e; $$("#sheet .emo button").forEach(b => b.classList.toggle("on", b.dataset.e === wAvatar)); break;
    case "w-lang": { const v = $("#w-name").value; setLang(d.lang); openWelcome(); $("#w-name").value = v; break; }
    case "w-start": finishWelcome(); break;
    case "backup": closePops(); openBackup(); break;
    case "exit": closePops(); if(window.ODLock) ODLock.exit(); break;
    case "save": if(window.ODLock) ODLock.save({manual:true}); break;
    case "bk-restore": $("#restore-file").click(); break;
    case "tf-ok": st.tfNote = true; saveState(); $$(".app-note").forEach(n => n.remove()); break;
    case "dlg-close": dlg.close(); break;
    case "manual": closePops(); ODManual.open(); break;
    case "fullscreen": if(window.odDesktop){ odDesktop.fullscreen(); break; } try{ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }catch(e){} break;
    case "aqua": if(window.ODAqua) setTimeout(() => ODAqua.start(), 150); break;
    case "wall-disk": case "wall-pc": case "wall-clear": case "wall-set": if(window.ODWall) ODWall.run(act, d); break;
    case "stats": closePops(); if(window.ODStats) ODStats.open(); break;
    case "stats-reset": if(window.ODStats) ODStats.reset(); break;
    case "man-go": ODManual.go(+d.i); break;
    case "lock": closePops(); if(window.ODLock) ODLock.lock(); break;
    case "tasks": closePops(); if(window.ODTasks && ODTasks.ok()) ODTasks.open(); else if(window.ODSys) ODSys.run("tasks"); break;
    case "pw-change": if(window.ODLock) ODLock.panel("pw"); break;
    default: if(window.ODLockBg && ODLockBg.run(act, d)) break; if(window.ODTerm && ODTerm.runAct(act)) break; if(window.ODManager && ODManager.run(act, d)) break; if(window.ODSystem && ODSystem.run(act, d)) break; if(window.ODApps && ODApps.run(act, d)) break; if(window.ODSys && ODSys.run(act, d)) break; if(window.ODX) ODX.run(act, d);
  }
}
function openProfileKeep(){ const ph = draftPhoto, av = draftAvatar, n = $("#pf-name").value; openProfile(); draftPhoto = ph; draftAvatar = av; $("#pf-name").value = n; refreshProfileAv(); }
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if(!el){ if(!e.target.closest(".pop")) closePops(); return; }
  if(el.closest(".pop") === null && !["bell", "lang"].includes(el.dataset.act)) closePops();
  e.stopPropagation();
  if(el.dataset.act === "tab" && e.target.closest(".x")) return;
  run(el.dataset.act, el.dataset);
});
$("#tabs").addEventListener("auxclick", e => { const tb = e.target.closest(".tab[data-app]"); if(e.button === 1 && tb) closeTab(tb.dataset.app); });
$("#photo-file").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if(f) resizePhoto(f, url => { draftPhoto = url; openProfileKeep(); }); });
$("#restore-file").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if(f) restoreFrom(f); });
document.addEventListener("change", e => { if(e.target.id === "intros-opt"){ prefs.intros = e.target.checked; savePrefs(); } if(e.target.id === "apply-apps"){ prefs.applyApps = e.target.checked; savePrefs(); sendPrefs(true); } });
document.addEventListener("keydown", e => {
  if(e.target.id === "w-name" && e.key === "Enter"){ e.preventDefault(); finishWelcome(); return; }
  if(e.ctrlKey && e.shiftKey && !e.altKey && e.key === "Escape" && window.ODTasks && ODTasks.ok()){ e.preventDefault(); ODTasks.open(); return; }
  if(e.altKey && !e.ctrlKey && !e.metaKey) shortcut(e.key.toLowerCase(), e);
  if(e.key === "Escape") closePops();
});
function shortcut(k, e){
  if(k === "k"){ e && e.preventDefault(); pal.open ? pal.close() : openPalette(); }
  else if(k === "i"){ e && e.preventDefault(); run("immersion"); }
  else if(k === "t"){ e && e.preventDefault(); if(window.ODTerm) ODTerm.toggle(); }
  else if(k === "h"){ e && e.preventDefault(); activate("home"); }
  else if(k === "d"){ e && e.preventDefault(); if(window.ODHomebar){ if(st.active !== "home") activate("home"); ODHomebar.toggle(); } }
  else if(k === "l"){ e && e.preventDefault(); run("lock"); }
  else if(k === "s"){ e && e.preventDefault(); run("aqua"); }
  else if(k === "save"){ if(window.ODLock) ODLock.save({manual:true}); }
  else if(k === "reload"){ if(window.ODLock) ODLock.reload(); else location.reload(); }
  else if(/^[1-9]$/.test(k)){ e && e.preventDefault(); const id = st.tabs[+k - 1]; if(id) activate(id); }
}

/* itens de efeito que os jogos liberam: guardados no mesmo lugar do Ressonância (rz.fx.v1) */
function rzUnlock(ids){
  const valid = ITEMS.filter(i => i.rz).map(i => i.rz), add = ids.filter(x => valid.includes(x));
  if(!add.length) return;
  const cur = read("rz.fx.v1", null) || {own:[], on:{}, seen:true};
  cur.own = Array.isArray(cur.own) ? cur.own : []; cur.on = cur.on || {};
  let ch = false;
  for(const x of add) if(!cur.own.includes(x)){ cur.own.push(x); cur.on[x] = true; ch = true; }
  if(ch){ cur.seen = false; write("rz.fx.v1", cur); }
  checkAchievements();
}
/* ---------- mensagens dos apps ---------- */
addEventListener("message", e => {
  const d = e.data; if(!d) return;
  const entry = Object.entries(frames).find(([, f]) => f.iframe.contentWindow === e.source); if(!entry) return;
  const id = entry[0];
  if(typeof d.nb === "string"){ // mensagens dos jogos (Neon Breach, Órbita, Ilha)
    if(d.nb === "ready") sendPrefs(true, id);
    if(d.nb === "unlock" && Array.isArray(d.ids)) rzUnlock(d.ids.slice(0, 20).filter(x => typeof x === "string"));
    if(d.nb === "exit") closeTab(id);
  }
  if(typeof d.od === "string"){
    if(d.od === "hello"){ sendPrefs(false, id); const ok = shimOk(id, d.shim); if(frames[id]) frames[id].shim = ok; if(ODStore.mode === "memory" && !ok && !appById(id).custom) toast(appById(id).name, location.protocol === "file:" ? "⚠ Você abriu o OnlineDesktop direto do arquivo (file://). O navegador isola os apps nesse modo. Abra por GitHub Pages ou por um servidor local (python3 -m http.server)." : "⚠ O navegador não deixou ligar este app ao armazenamento do sistema; o que ele salvar pode não ir para o seu .odisk.", "warn"); }
    if(d.od === "ctx" && frames[id]){ const r = frames[id].iframe.getBoundingClientRect(), z = r.width / (frames[id].iframe.offsetWidth || r.width) || 1; showSysMenu(r.left + (+d.x || 0) * z, r.top + (+d.y || 0) * z, id); }
    if(d.od === "key"){ if(String(d.key) === "meta" || String(d.key) === "m"){ if(window.ODStart) ODStart.toggle(); } else shortcut(String(d.key)); }
    if(d.od === "notify"){ addNotice({kind:d.kind || "info", app:id, title:String(d.title || appById(id).name).slice(0, 120), text:String(d.text || "").slice(0, 300)}); if(st.active !== id) toast(String(d.title || ""), String(d.text || "")); }
    if(d.od === "unlock") unlock((d.ids || []).filter(x => typeof x === "string"));
    if(d.od === "event") checkAchievements();
    if(d.od === "immersive" && st.active === id) setImmersed(!!d.on, true);
    if(d.od === "open" && appById(d.app)) openApp(d.app);
    if(d.od === "activity"){ if(window.ODAqua) ODAqua.poke(); if(window.ODStats) ODStats.act(); return; }
    if(d.od === "popout"){ const ap = appById(id); if(ap && ap.url) window.open(new URL(ap.url, location.href).href, "_blank"); }
  }
});

/* ---------- início ---------- */
function renderAll(){ applyLang(); renderRail(); renderTabs(); renderBell(); if(st.active === "home" || !frames[st.active]) renderHome(); }
function boot(){
  if(window.ODManager) ODManager.apply();
  if(window.ODApps) ODApps.load();
  if(window.ODPrograms) ODPrograms.load();
  if(window.ODSystem && ODSystem.init) ODSystem.init();
  if(window.ODStart && ODStart.init) ODStart.init();
  if(window.ODPerms && ODPerms.init) ODPerms.init();
  if(window.ODUpdate && ODUpdate.init) ODUpdate.init();
  if(window.ODNative && ODNative.init) ODNative.init();
  if(window.ODTasks && ODTasks.init) ODTasks.init();
  $("#rail-logo").innerHTML = icon("logo");
  applySkin(); applyLang();
  checkAchievements(true);
  st.tabs = st.tabs.filter(appById);
  const reopen = st.active;
  st.tabs.forEach(id => ensureFrame(id));
  activate(reopen && appById(reopen) ? reopen : "home");
  renderBell(); fxVisible(); updateBkDot();
  if(window.ODX) ODX.init();
  if(window.ODSys) ODSys.init();
  if(window.ODLite && ODLite.on()) ODLite.apply(); else if(window.ODWall) ODWall.apply();
  if(window.ODTabs) ODTabs.init(); renderTabs();
  if(window.ODLock) ODLock.boot(); if(!st.profile) openWelcome();
  addEventListener("resize", () => { wallReset(); });
}
boot();

/* ---------- vida: brilho que segue o mouse nos cartões e fundo com leve paralaxe ---------- */
(function(){
  let raf = 0, px = 0, py = 0;
  addEventListener("pointermove", e => {
    const c = e.target.closest && e.target.closest(".app-card:not(.soon)");
    if(c){ const r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); }
    px = (e.clientX / innerWidth - .5) * -14; py = (e.clientY / innerHeight - .5) * -10;
    if(!raf) raf = requestAnimationFrame(() => { raf = 0; document.documentElement.style.setProperty("--px", px.toFixed(1) + "px"); document.documentElement.style.setProperty("--py", py.toFixed(1) + "px"); });
  }, {passive:true});
})();
