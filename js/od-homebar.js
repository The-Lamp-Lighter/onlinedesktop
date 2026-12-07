/* OnlineDesktop — barra de busca da Home (abre a pesquisa numa aba) e modo "limpar a home" (só o papel de parede e o que você escolher) */
(function(){
"use strict";
const S = {
  ph:["Pesquisar na web…","Search the web…","Buscar en la web…"], engine:["Trocar de buscador","Change search engine","Cambiar de buscador"], go:["Pesquisar","Search","Buscar"],
  warn:["Alguns buscadores recusam abrir dentro de outro site. Se a aba ficar em branco, use o botão ↗ da aba para abrir em janela própria.","Some engines refuse to open inside another site. If the tab stays blank, use the tab's ↗ button to open it in its own window.","Algunos buscadores se niegan a abrirse dentro de otro sitio. Si la pestaña queda en blanco, usa el botón ↗ de la pestaña."],
  clean:["Limpar a home","Clear the home","Limpiar el inicio"], back:["Voltar","Back","Volver"], opts:["O que mostrar","What to show","Qué mostrar"],
  saver:["Tela de descanso","Screensaver","Salvapantallas"],
  clock:["Relógio","Clock","Reloj"], radio:["Mini rádio","Mini radio","Mini radio"], hint:["Esc ou Alt+D para voltar","Esc or Alt+D to go back","Esc o Alt+D para volver"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0), x = k => S[k][li()];
const W = () => ({"pt-BR":"pt", en:"en", es:"es"}[prefs.lang] || "pt");
const ENG = [
  {id:"google", n:"Google", g:"G", c:"#4285F4", u:"https://www.google.com/search?q=%s&igu=1"},
  {id:"ddg", n:"DuckDuckGo", g:"D", c:"#DE5833", u:"https://duckduckgo.com/?q=%s"},
  {id:"bing", n:"Bing", g:"b", c:"#00809D", u:"https://www.bing.com/search?q=%s"},
  {id:"brave", n:"Brave", g:"B", c:"#FB542B", u:"https://search.brave.com/search?q=%s"},
  {id:"ecosia", n:"Ecosia", g:"E", c:"#2E9E4F", u:"https://www.ecosia.org/search?q=%s"},
  {id:"startpage", n:"Startpage", g:"S", c:"#5B5FE0", u:"https://www.startpage.com/do/search?q=%s"},
  {id:"wiki", n:"Wikipédia", g:"W", c:"#636466", u:() => "https://" + W() + ".wikipedia.org/w/index.php?search=%s"}
];
const eng = id => ENG.find(e => e.id === id) || ENG[0];
const cur = () => eng(prefs.searchEngine);
const tile = e => `<svg viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="18" fill="${e.c}"/><text x="32" y="44" text-anchor="middle" font-size="34" font-weight="800" fill="#fff" font-family="Outfit,system-ui,sans-serif">${e.g}</text></svg>`;
let n = 0;

/* ---------- busca ---------- */
function html(){
  const e = cur();
  return `<form class="sbar" data-sform role="search"><button type="button" class="se" data-se="menu" aria-haspopup="true" aria-label="${esc(x("engine"))}" title="${esc(x("engine"))}"><span class="ic">${tile(e)}</span><i>▾</i></button>
    <input type="search" name="q" autocomplete="off" spellcheck="false" placeholder="${esc(x("ph"))}" aria-label="${esc(x("ph"))}">
    <button type="submit" class="go" aria-label="${esc(x("go"))}" title="${esc(x("go"))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    <div class="se-menu" hidden role="menu">${ENG.map(g => `<button type="button" role="menuitemradio" aria-checked="${g.id === e.id}" data-se-pick="${g.id}"><span class="ic">${tile(g)}</span>${esc(g.n)}${g.id === e.id ? "<b>✓</b>" : ""}</button>`).join("")}<p>${esc(x("warn"))}</p></div></form>`;
}
function purge(){ for(let i = APPS.length - 1; i >= 0; i--){ const a = APPS[i]; if(a.search && !st.tabs.includes(a.id) && !frames[a.id]){ delete ICONS[a.id]; APPS.splice(i, 1); } } }
function urlFor(q){ const e = cur(), u = typeof e.u === "function" ? e.u() : e.u; return u.replace("%s", encodeURIComponent(q)); }
function search(q){
  q = (q || "").trim(); if(!q) return;
  purge();
  const e = cur(), id = "q" + Date.now().toString(36) + (n++);
  ICONS[id] = tile(e);
  APPS.push({id, name:q.length > 38 ? q.slice(0, 37) + "…" : q, group:"search", search:true, custom:true, url:urlFor(q), host:e.n + " · " + q, color:e.c, allow:"fullscreen; clipboard-write"});
  openApp(id);
}
document.addEventListener("submit", ev => { const f = ev.target.closest && ev.target.closest("[data-sform]"); if(!f) return; ev.preventDefault(); const v = f.q.value; if(v.trim()){ search(v); f.q.value = ""; } });
document.addEventListener("click", ev => {
  const m = document.querySelector(".se-menu");
  const b = ev.target.closest && ev.target.closest("[data-se]");
  if(b){ if(m) m.hidden = !m.hidden; return; }
  const p = ev.target.closest && ev.target.closest("[data-se-pick]");
  if(p){ prefs.searchEngine = p.dataset.sePick; savePrefs(); const f = p.closest("[data-sform]"), q = f.q.value, nf = document.createElement("div"); nf.innerHTML = html(); f.replaceWith(nf.firstElementChild); const i = document.querySelector("[data-sform] input"); if(i){ i.value = q; i.focus(); } return; }
  if(m && !ev.target.closest(".se-menu")) m.hidden = true;
});

/* ---------- limpar a home ---------- */
const opt = () => Object.assign({clock:true, radio:false}, prefs.clean || {});
let cw = null, cx = null;
function isClean(){ return document.body.classList.contains("clean"); }
function tick(){ const t = document.getElementById("cw-t"); if(!t) return; const d = new Date(); t.textContent = d.toLocaleTimeString(prefs.lang, {hour:"2-digit", minute:"2-digit"}); document.getElementById("cw-d").textContent = d.toLocaleDateString(prefs.lang, {weekday:"long", day:"numeric", month:"long"}); }
function paint(){
  const o = opt();
  if(cw){ cw.hidden = !o.clock; }
  if(cx){ const m = cx.querySelector(".cx-m"); m.innerHTML = `<b>${esc(x("opts"))}</b><label><input type="checkbox" data-cl="clock"${o.clock ? " checked" : ""}> ${esc(x("clock"))}</label><label><input type="checkbox" data-cl="radio"${window.ODRadio && ODRadio.state().mini ? " checked" : ""}${window.ODRadio ? "" : " disabled"}> ${esc(x("radio"))}</label>`; }
}
function setClean(on){
  on = !!on && st.active === "home";
  document.body.classList.toggle("clean", on);
  if(on){
    if(!cw){ cw = document.createElement("div"); cw.id = "clean-w"; cw.innerHTML = `<b id="cw-t"></b><span id="cw-d"></span>`; document.body.appendChild(cw); }
    if(!cx){ cx = document.createElement("div"); cx.id = "clean-x"; cx.innerHTML = `<div class="cx-m" hidden></div><button data-cl="cfg" aria-label="${esc(x("opts"))}" title="${esc(x("opts"))}">⚙</button><button data-cl="off" aria-label="${esc(x("back"))}" title="${esc(x("back"))}">✕ <span>${esc(x("hint"))}</span></button>`; document.body.appendChild(cx); }
    paint(); tick(); clearInterval(tick.t); tick.t = setInterval(tick, 1000);
    if(window.wallVisible) wallVisible();
  } else { clearInterval(tick.t); if(cx){ const m = cx.querySelector(".cx-m"); m.hidden = true; } }
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-cl]"); if(!b) return;
  const k = b.dataset.cl;
  if(k === "on") setClean(true); else if(k === "off") setClean(false);
  else if(k === "cfg"){ const m = cx.querySelector(".cx-m"); paint(); m.hidden = !m.hidden; }
});
document.addEventListener("change", ev => {
  const b = ev.target.closest && ev.target.closest("input[data-cl]"); if(!b) return;
  if(b.dataset.cl === "clock"){ prefs.clean = Object.assign(opt(), {clock:b.checked}); savePrefs(); paint(); }
  else if(b.dataset.cl === "radio" && window.ODRadio){ ODRadio.setMini(b.checked); }
});
document.addEventListener("keydown", ev => { if(ev.key === "Escape" && isClean() && !ev.defaultPrevented) setClean(false); });
function cleanBtn(){ return `<div class="clean-row"><button class="btn sm clean-go" data-cl="on" title="${esc(x("clean"))} (Alt+D)">🧘 ${esc(x("clean"))}</button><button class="btn sm clean-go" data-act="aqua" title="${esc(x("saver"))} (Alt+S)">🐠 ${esc(x("saver"))}</button></div>`; }
window.ODHomebar = {html, cleanBtn, search, setClean, toggle(){ if(isClean()) setClean(false); else setClean(true); }, isClean, engines:ENG};
})();
