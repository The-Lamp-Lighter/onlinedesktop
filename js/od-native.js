/* OnlineDesktop — programas nativos dentro das abas (só no OnlineDesktop OS, com o compositor sway).
   O programa abre SEMPRE em uma aba nova, presa ao retângulo da aba. Não dá para soltar, mover ou minimizar:
   a única mudança é a tela cheia (botão Imersão ou Super+F). Quem desenha e prende a janela é desktop/native.js;
   aqui ficam a lista, as abas, o retângulo medido e o que acontece quando o programa fecha. */
(function(){
const D = window.odDesktop || null;
const S = {
  title:["Programas do sistema","System programs","Programas del sistema"],
  search:["Buscar programa","Search program","Buscar programa"],
  opening:["Abrindo {a}…","Opening {a}…","Abriendo {a}…"],
  running:["{a} está aberto. Se esta tela aparecer, o OD está mostrando um menu por cima.","{a} is open. If you see this card, OD is showing a menu on top.","{a} está abierto. Si ves esta tarjeta, OD muestra un menú encima."],
  closed:["{a} foi fechado.","{a} was closed.","{a} se cerró."],
  crashed:["{a} fechou inesperadamente.","{a} closed unexpectedly.","{a} se cerró inesperadamente."],
  failed:["Não consegui abrir {a}.","Could not open {a}.","No pude abrir {a}."],
  nowindow:["{a} não abriu nenhuma janela.","{a} did not open any window.","{a} no abrió ninguna ventana."],
  nowin:["{a} está rodando, mas sem janela no momento.","{a} is running but has no window right now.","{a} está en ejecución, pero sin ventana ahora."],
  lost:["O compositor de janelas foi encerrado.","The window compositor was closed.","El compositor de ventanas se cerró."],
  reopen:["Abrir de novo","Open again","Abrir de nuevo"], closeTab:["Fechar aba","Close tab","Cerrar pestaña"],
  nosway:["Programas nativos precisam do OnlineDesktop OS com o compositor ligado.","Native programs need OnlineDesktop OS with the compositor running.","Los programas nativos necesitan OnlineDesktop OS con el compositor activo."],
  hint:["Tela cheia: botão Imersão ou Super+F. Sair: o mesmo.","Full screen: Immersion button or Super+F. Exit: the same.","Pantalla completa: botón Inmersión o Super+F. Salir: lo mismo."],
  none:["Nenhum programa instalado encontrado.","No installed programs found.","No se encontraron programas instalados."]
};
const lang = () => (typeof prefs !== "undefined" && prefs.lang) || "pt-BR";
const li = () => ({"pt-BR":0, en:1, es:2}[lang()] || 0), x = (k, a) => S[k][li()].replace("{a}", a || "");
const PFX = "nat:";
let avail = false, list = [], bound = false, last = "", poll = 0, raf = 0, iconsLoaded = false;
const nat = {};                                    // id da aba -> {state, reason}
const hue = s => { let h = 0; for(const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const isNat = id => typeof id === "string" && id.startsWith(PFX);

function tile(a, icon){
  const c = `hsl(${hue(a.name)} 70% 55%)`, l = (a.name || "?").trim().charAt(0).toUpperCase() || "?";
  return `<svg viewBox="0 0 64 64"><defs><linearGradient id="ng${hue(a.name)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#1b1640"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ng${hue(a.name)})"/>` +
    (icon ? `<rect x="11" y="11" width="42" height="42" rx="12" fill="#fff" fill-opacity=".94"/><image href="${esc(icon)}" x="15" y="15" width="34" height="34" preserveAspectRatio="xMidYMid meet"/>` : `<text x="32" y="43" text-anchor="middle" font-size="30" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${esc(l)}</text>`) + `</svg>`;
}
function reg(e, icon){
  const id = PFX + e.id, o = {id, name:e.name, group:"native", url:"", native:true, entry:e.id, color:`hsl(${hue(e.name)} 70% 55%)`, allow:"", desc:{"pt-BR":e.comment || "", en:e.comment || "", es:e.comment || ""}};
  ICONS[id] = tile(e, icon);
  const ap = APPS.find(a => a.id === id); if(ap) Object.assign(ap, o); else APPS.push(o);
}
function unregAll(){ for(let i = APPS.length - 1; i >= 0; i--) if(APPS[i].native){ delete ICONS[APPS[i].id]; APPS.splice(i, 1); } }

/* ---------- lista e ícones ---------- */
async function load(){
  if(!avail) return;
  const r = await D.native("list", lang()); if(!r || !r.ok) return;
  list = r.data; unregAll(); list.forEach(e => reg(e, null));
  refreshUi();
  if(iconsLoaded) return; iconsLoaded = true;
  for(let i = 0; i < list.length; i += 40){                       // ícones em lotes, sem travar a tela
    const ids = list.slice(i, i + 40).map(e => e.id), g = await D.native("icons", ids);
    if(g && g.ok) for(const e of list.slice(i, i + 40)) if(g.data[e.id]) reg(e, g.data[e.id]);
    refreshUi();
  }
}
function refreshUi(){
  try{ if(window.renderTabs) renderTabs(); if(st.active === "home" && window.renderHome) renderHome(); if(window.ODStart && ODStart.isOpen()) ODStart.refresh(); }catch(e){}
}

/* ---------- abas ---------- */
function frame(id, a){                                            // chamado por ensureFrame()
  const el = document.createElement("div"); el.className = "frame ready nat-frame"; el.dataset.app = id;
  el.innerHTML = `<div class="nat-area"><div class="nat-card"><span class="ic">${icon(id)}</span><h3>${esc(a.name)}</h3><p class="nat-msg"></p><div class="nat-act"></div><small>${esc(x("hint"))}</small></div></div>`;
  $("#frames").appendChild(el);
  const f = frames[id] = {el, iframe:document.createElement("iframe"), ready:true, immersed:false, native:true};
  paint(id); return f;
}
function paint(id){
  const f = frames[id], a = appById(id); if(!f || !a) return;
  const s = nat[id] || {state:"launching"}, msg = f.el.querySelector(".nat-msg"), act = f.el.querySelector(".nat-act");
  const m = s.state === "launching" ? "opening" : s.state === "running" ? "running" : s.state === "nowin" ? "nowin" : s.state === "lost" ? "lost" : (s.reason === "crashed" ? "crashed" : s.reason === "nowindow" ? "nowindow" : s.reason === "failed" ? "failed" : "closed");
  msg.textContent = x(m, a.name);
  const ended = s.state === "ended" || s.state === "lost";
  act.innerHTML = (ended && a.entry && s.state !== "lost" ? `<button data-nat="reopen">${esc(x("reopen"))}</button>` : "") + (ended || s.state === "nowin" ? `<button data-nat="close" class="ghost">${esc(x("closeTab"))}</button>` : "");
  f.el.classList.toggle("nat-ended", ended);
}
async function open(id){
  const a = appById(id); if(!a || !D) return;
  if(!avail){ toast(x("nosway")); return; }
  if(frames[id] && nat[id] && nat[id].state !== "ended"){ activate(id); return; }
  delete nat[id];                                                 // os eventos do compositor podem chegar antes da resposta: não sobrescrever
  const r = await D.native("launch", a.entry, lang());
  if(!r || !r.ok){ toast(r && r.error === "nosway" ? x("nosway") : x("failed", a.name)); return; }
  nat[id] = nat[id] || {state:"launching"};
  if(frames[id]){ paint(id); } else { if(!st.tabs.includes(id)) st.tabs.push(id); ensureFrame(id); }
  activate(id);
}
function closed(id){                                              // a aba foi fechada no OD: encerra o programa
  if(D && avail) D.native("close", id);
  delete nat[id];
  const i = APPS.findIndex(a => a.id === id && a.orphan); if(i >= 0){ APPS.splice(i, 1); delete ICONS[id]; }
  setTimeout(sync, 0);
}
function orphan(ev){
  const id = ev.tab; if(!isNat(id) || appById(id)) return;
  const o = {id, name:ev.name || "Janela", group:"native", url:"", native:true, orphan:true, color:`hsl(${hue(ev.name || id)} 70% 55%)`, allow:"", desc:{"pt-BR":"", en:"", es:""}};
  APPS.push(o); ICONS[id] = tile(o, null); nat[id] = {state:"running"};
  if(!st.tabs.includes(id)) st.tabs.push(id); ensureFrame(id); activate(id);
}

/* ---------- retângulo da aba ---------- */
const OVL = "dialog[open], [id^=\"pop-\"]:not([hidden]), #start:not([hidden]), #sysctx:not([hidden])";
const overlay = () => !!document.querySelector(OVL) || document.body.classList.contains("locked");
function doSync(){
  raf = 0; if(!avail || !D) return;
  const id = st.active, f = frames[id], s = nat[id];
  const want = f && f.native && s && s.state === "running" && !overlay() && !document.hidden;
  if(!want){ if(last !== "hide"){ last = "hide"; D.native("hide"); } return; }
  const el = f.el.querySelector(".nat-area"); if(!el) return;
  const r = el.getBoundingClientRect(); if(r.width < 40 || r.height < 40) return;
  const k = id + "|" + [r.left, r.top, r.width, r.height].map(Math.round).join(",");
  if(k !== last){ last = k; D.native("show", id, {x:Math.round(r.left), y:Math.round(r.top), w:Math.round(r.width), h:Math.round(r.height)}); }
}
function sync(){ if(!raf) raf = requestAnimationFrame(doSync); }

/* ---------- eventos do compositor ---------- */
function onEvent(ev){
  if(!ev) return;
  if(ev.t === "orphan"){ orphan(ev); return; }
  if(ev.t === "key"){ key(ev.k); return; }
  if(ev.t === "lost"){ avail = false; for(const id of Object.keys(nat)){ nat[id] = {state:"lost"}; paint(id); } last = ""; toast(x("lost")); return; }
  if(!isNat(ev.tab)) return;
  if(ev.t === "state"){
    if(ev.state === "ended" || ev.state === "nowin" || ev.state === "running" || ev.state === "launching"){ nat[ev.tab] = {state:ev.state, reason:ev.reason}; paint(ev.tab); last = ""; sync(); }
  }
}
function key(k){
  const id = st.active;
  if(k === "meta"){ if(window.ODStart) ODStart.toggle(); return; }
  if(k === "home"){ activate("home"); return; }
  if(k === "tasks"){ if(window.ODTasks && ODTasks.ok()) ODTasks.open(); return; }
  if(k === "fullscreen"){ if(id !== "home" && frames[id] && frames[id].native && nat[id] && nat[id].state === "running") run("immersion"); return; }
  if(k === "close"){ if(id !== "home" && frames[id] && frames[id].native) closeTab(id); return; }
  if(k === "next" || k === "prev"){
    const all = ["home"].concat(st.tabs.filter(appById)), i = all.indexOf(id), n = all.length;
    activate(all[(i + (k === "next" ? 1 : n - 1)) % n]);
  }
}

/* ---------- interface ---------- */
function rows(filter){
  const f = (filter || "").toLowerCase();
  return list.filter(e => !f || (e.name + " " + (e.comment || "")).toLowerCase().includes(f));
}
function startList(filter){                                         // linhas para o menu Iniciar
  const l = rows(filter); if(!l.length) return "";
  return `<div class="st-gh">${esc(x("title"))}</div><div class="st-list">${l.map(e => { const id = PFX + e.id; return `<div class="st-row${frames[id] ? " live" : ""}" data-st="app" data-app="${esc(id)}" role="button" tabindex="0"><span class="ic">${icon(id)}</span><span class="nm">${esc(e.name)}</span></div>`; }).join("")}</div>`;
}
function homeHtml(){
  if(!avail || !list.length) return "";
  return `<section class="sec nat-sec"><div class="sec-h"><h2>${esc(x("title"))}</h2><input class="nat-q" type="search" placeholder="${esc(x("search"))}" aria-label="${esc(x("search"))}"></div><div class="apps nat-grid">${list.map(e => { const a = appById(PFX + e.id); return a ? appCard(a) : ""; }).join("")}</div></section>`;
}
function bind(){
  if(bound) return; bound = true;
  document.addEventListener("input", e => {                           // filtro da seção na Início, sem redesenhar
    const q = e.target.closest && e.target.closest(".nat-q"); if(!q) return;
    const f = q.value.trim().toLowerCase();
    document.querySelectorAll(".nat-grid .app-card").forEach(c => { c.hidden = !!f && !c.textContent.toLowerCase().includes(f); });
  });
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-nat]"); if(!b) return;
    const el = b.closest(".frame"), id = el && el.dataset.app; if(!id) return;
    e.stopPropagation();
    if(b.dataset.nat === "close") closeTab(id);
    else if(b.dataset.nat === "reopen"){ const f = frames[id]; if(f){ nat[id] = {state:"ended"}; } openAgain(id); }
  }, true);
  new MutationObserver(sync).observe(document.body, {subtree:true, attributes:true, attributeFilter:["hidden", "open", "class"], childList:true});
  addEventListener("resize", sync); document.addEventListener("visibilitychange", sync);
  poll = setInterval(() => { if(st.active !== "home" && frames[st.active] && frames[st.active].native) sync(); }, 150);   // acompanha as animações do palco (imersão)
  if(D.onNative) D.onNative(onEvent);
}
async function openAgain(id){
  const a = appById(id); if(!a) return;
  delete nat[id];
  const r = await D.native("launch", a.entry, lang());
  if(!r || !r.ok){ nat[id] = {state:"ended", reason:"failed"}; paint(id); toast(x("failed", a.name)); return; }
  nat[id] = nat[id] || {state:"launching"}; paint(id); last = ""; sync();
}
async function init(){
  if(!D || !D.native) return;
  // saneamento: abas de programas nativos nunca voltam de uma sessão anterior
  st.tabs = (st.tabs || []).filter(id => !isNat(id)); if(isNat(st.active)) st.active = "home";
  let r; try{ r = await D.native("status"); }catch(e){ return; }
  if(!r || !r.ok || !r.data.available) return;
  avail = true; bind(); await load();
}
const why = () => { const q = document.querySelector(OVL); return {active:st.active, state:(nat[st.active]||{}).state, overlay: q ? (q.id || q.className || q.tagName) : null, locked:document.body.classList.contains("locked"), hiddenDoc:document.hidden, last}; };
window.ODNative = {why, init, load, frame, open, closed, sync, startList, homeHtml, isNat, _state:() => ({avail, list, nat}), _key:key};
})();
