/* ==========================================================================
   OnlineDesktop — js/od-stats.js
   Estatísticas de uso (tempo por app, por dia, aberturas). Os números ficam no próprio
   sistema (chave "od:stats", dentro do .odisk). Contam só com a aba visível e atividade
   recente; são gravados junto com o próximo salvamento e nunca contam como "alteração".
   ========================================================================== */
(function(){
"use strict";
const KEY = "od:stats", S = {
  title:["Estatísticas de uso","Usage statistics","Estadísticas de uso"], today:["Hoje","Today","Hoy"], week:["Últimos 7 dias","Last 7 days","Últimos 7 días"], all:["Total","All time","Total"],
  byApp:["Tempo por app","Time per app","Tiempo por app"], days:["Últimos 14 dias","Last 14 days","Últimos 14 días"], opens:["aberturas","opens","aperturas"], none:["Ainda sem dados. Use o sistema um pouco e volte aqui.","No data yet. Use the system for a while and come back.","Aún sin datos. Usa el sistema un rato y vuelve."],
  sys:["Seu sistema","Your system","Tu sistema"], age:["Criado há {0} dias","Created {0} days ago","Creado hace {0} días"], files:["{0} arquivos no disco","{0} files on disk","{0} archivos en el disco"], disk:[".odisk: {0}",".odisk: {0}",".odisk: {0}"],
  apps:["{0} apps abertos hoje","{0} apps opened today","{0} apps abiertas hoy"], reset:["Zerar estatísticas","Reset statistics","Reiniciar estadísticas"], close:["Fechar","Close","Cerrar"], home:["Início","Home","Inicio"],
  note:["Só conta com a aba visível. Fica salvo dentro do seu .odisk.","Only counts while the tab is visible. Stored inside your .odisk.","Solo cuenta con la pestaña visible. Se guarda dentro de tu .odisk."]
};
const LI = () => prefs.lang === "en" ? 1 : prefs.lang === "es" ? 2 : 0, x = (k, ...a) => { let s = S[k][LI()]; a.forEach((v, i) => { s = s.replace("{" + i + "}", v); }); return s; };
const day = d => { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
let D = {apps:{}, days:{}, since:Date.now()}, pend = 0, lastAct = Date.now(), timer = 0, lastActive = null;
const fmt = s => s >= 3600 ? Math.floor(s / 3600) + "h " + String(Math.floor(s % 3600 / 60)).padStart(2, "0") + "m" : s >= 60 ? Math.floor(s / 60) + " min" : s + " s";
function load(){ try{ const j = JSON.parse(ODStore.getItem(KEY) || "null"); if(j && j.apps) D = j; }catch(e){} if(!D.since) D.since = Date.now(); }
function tick(){
  const now = Date.now(), act = document.visibilityState === "visible" && now - lastAct < 120e3 && !document.body.classList.contains("locked");
  if(act){ const id = st.active || "home", a = D.apps[id] = D.apps[id] || {s:0, o:0}; a.s += 5; const k = day(); D.days[k] = (D.days[k] || 0) + 5; pend += 5; }
}
function opened(id){ if(id === "home" || id === lastActive) { lastActive = id; return; } lastActive = id; const a = D.apps[id] = D.apps[id] || {s:0, o:0}; a.o++; pend += 1; }
function flush(){   // chamado pelo ODLock antes de salvar
  if(!pend) return; pend = 0;
  const keys = Object.keys(D.days).sort(); while(keys.length > 400) delete D.days[keys.shift()];
  try{ ODStore.setItem(KEY, JSON.stringify(D)); }catch(e){}
}
function sum(from){ let s = 0; for(let i = 0; i < from; i++){ const d = new Date(Date.now() - i * 864e5); s += D.days[day(d)] || 0; } return s; }
function open(){
  const apps = Object.entries(D.apps).filter(([id]) => appById(id)).sort((a, b) => b[1].s - a[1].s), max = Math.max(1, ...apps.map(a => a[1].s));
  const dd = Array.from({length:14}, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); return {d, s:D.days[day(d)] || 0}; }), dm = Math.max(60, ...dd.map(v => v.s));
  const total = Object.values(D.apps).reduce((a, b) => a + b.s, 0), U = ODFS.main.usage(), opened = apps.filter(([id, a]) => a.o).length;
  const stat = (v, l) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
  openSheet("stats", head(x("title")) + `<div class="sh-body">
    <div class="st-grid">${stat(fmt(sum(1) + 0), x("today"))}${stat(fmt(sum(7)), x("week"))}${stat(fmt(total), x("all"))}</div>
    ${total ? `<p class="lbl-h">${esc(x("byApp"))}</p><div class="st-apps">${apps.filter(a => a[1].s).slice(0, 10).map(([id, a]) => `<div class="st-row"><span class="ic">${icon(id)}</span><b>${esc(appById(id).name)}</b><i style="--w:${(a.s / max * 100).toFixed(1)}%;--c:${appById(id).color || "var(--acc)"}"></i><span class="mut">${esc(fmt(a.s))}${a.o ? " · " + a.o + "×" : ""}</span></div>`).join("")}</div>
    <p class="lbl-h">${esc(x("days"))}</p><div class="st-days">${dd.map(v => `<div title="${esc(v.d.toLocaleDateString(prefs.lang) + " · " + fmt(v.s))}"><i style="height:${Math.max(3, v.s / dm * 100)}%"></i><small>${v.d.getDate()}</small></div>`).join("")}</div>` : `<p class="mut" style="margin:18px 0">${esc(x("none"))}</p>`}
    <p class="lbl-h">${esc(x("sys"))}</p>
    <div class="st-sys"><span>${esc(x("age", Math.max(0, Math.floor((Date.now() - (D.since || Date.now())) / 864e5))))}</span><span>${esc(x("files", U.files))}</span><span>${esc(x("disk", U.disk ? (U.disk > 1048576 ? (U.disk / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(U.disk / 1024)) + " KB") : "—"))}</span></div>
    <p class="mut" style="font-size:12px;margin-top:12px">${esc(x("note"))}</p>
  </div><div class="sh-foot"><button class="btn ghost" data-act="stats-reset">${esc(x("reset"))}</button><button class="btn pri" data-act="dlg-close">${esc(x("close"))}</button></div>`, "narrow");
}
function reset(){ D = {apps:{}, days:{}, since:Date.now()}; pend = 1; flush(); open(); }
function init(){
  load(); lastAct = Date.now();
  ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(n => addEventListener(n, () => { lastAct = Date.now(); }, {passive:true, capture:true}));
  timer = setInterval(tick, 5000);
}
window.ODStats = {init, flush, opened, open, reset, act(){ lastAct = Date.now(); }, label:k => x(k)};
})();
