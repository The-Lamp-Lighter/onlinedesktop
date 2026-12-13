/* OnlineDesktop — Gerenciar apps: liga/desliga os apps do sistema e remove os links do usuário.
   App desligado "some da existência": sai da barra, da tela inicial, da busca e do terminal, fecha a aba e para de notificar.
   Ligar de novo traz tudo de volta (os dados do app ficam guardados). */
(function(){
const S = {
  title:["Gerenciar apps","Manage apps","Gestionar apps"],
  intro:["Desligue o que você não usa: o app some da barra, do início e da busca, e para de mandar avisos. Ligue de novo quando quiser; seus dados ficam guardados.","Turn off what you don't use: the app disappears from the rail, Home and search, and stops sending notices. Turn it on again any time; your data is kept.","Apaga lo que no uses: la app desaparece de la barra, del inicio y de la búsqueda, y deja de enviar avisos. Vuelve a encenderla cuando quieras; tus datos se conservan."],
  sys:["Apps do sistema","System apps","Apps del sistema"], mine:["Seus links","Your links","Tus enlaces"],
  on:["ligado","on","activada"], off:["desligado","off","apagada"], allOn:["Ligar todos","Turn all on","Encender todas"],
  none:["Nenhum link ainda.","No links yet.","Aún no hay enlaces."], add:["Adicionar link","Add link","Añadir enlace"],
  edit:["Editar","Edit","Editar"], del:["Remover","Remove","Quitar"], count:["{n} desligado(s)","{n} off","{n} apagada(s)"],
  offTip:["Desligado: não aparece em lugar nenhum","Off: hidden everywhere","Apagada: oculta en todas partes"],
  toastOff:["{a} desligado","{a} turned off","{a} apagada"], toastOn:["{a} ligado","{a} turned on","{a} encendida"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0), x = k => S[k][li()];
const DEF = [];
const off = () => (st.disabledApps = st.disabledApps || []);
function snap(){ if(DEF.length) return; APPS.forEach(a => { if(!a.custom && !a.search) DEF.push(a); }); }
function apply(){
  snap(); const o = new Set(off());
  const rest = APPS.filter(a => a.custom || a.search);
  APPS.length = 0; DEF.filter(a => !o.has(a.id)).forEach(a => APPS.push(a)); rest.forEach(a => APPS.push(a));
}
function refresh(){
  apply();
  st.tabs = st.tabs.filter(appById); if(st.active !== "home" && !appById(st.active) && !frames[st.active]) st.active = "home";
  if(window.renderRail) renderRail(); if(window.renderTabs) renderTabs(); if(window.renderPalette && document.querySelector("#pal-q")) try{ renderPalette(); }catch(e){}
  if(st.active === "home") renderHome();
}
function setOff(id, v){
  snap(); const l = off(), has = l.includes(id);
  if(v && !has){
    l.push(id);
    if(id === "radio" && window.ODRadio){ try{ ODRadio.pause(); }catch(e){} }
    if(frames[id]) closeTab(id);
  } else if(!v && has){ st.disabledApps = l.filter(k => k !== id); }
  apply(); saveState(); refresh(); paint();
  const a = DEF.find(d => d.id === id); if(a && window.toast) toast(x(v ? "toastOff" : "toastOn").replace("{a}", a.name));
}
function html(){
  snap(); const o = new Set(off()), n = DEF.filter(a => o.has(a.id)).length;
  const row = a => { const on = !o.has(a.id);
    return `<label class="mg-row${on ? "" : " off"}"><span class="ic">${icon(a.id)}</span><span class="mg-n"><b>${esc(a.name)}</b><small>${esc(L(a.desc) || "")}</small></span>
      <span class="mg-sw"><input type="checkbox" data-mg="${esc(a.id)}" ${on ? "checked" : ""} aria-label="${esc(a.name)}"><i></i></span></label>`; };
  const groups = GROUPS.map(g => { const l = DEF.filter(a => a.group === g); return l.length ? `<p class="lbl-h">${esc(t("g_" + g))}</p><div class="mg-list">${l.map(row).join("")}</div>` : ""; }).join("");
  const U = st.userApps || [];
  const mine = U.length ? `<div class="mg-list">${U.map(u => `<div class="mg-row"><span class="ic">${icon(u.id)}</span><span class="mg-n"><b>${esc(u.name)}</b><small>${esc(u.url)}</small></span>
      <span style="display:flex;gap:6px"><button class="btn sm" data-ua-edit="${esc(u.id)}">${esc(x("edit"))}</button><button class="btn sm" data-mg-del="${esc(u.id)}">${esc(x("del"))}</button></span></div>`).join("")}</div>` : `<p class="note">${esc(x("none"))}</p>`;
  return head(x("title")) + `<div class="sh-body"><p class="note" style="margin-top:0">${esc(x("intro"))}</p>
    <div class="row" style="justify-content:space-between;align-items:center"><span class="note" style="margin:0">${n ? esc(x("count").replace("{n}", n)) : ""}</span>${n ? `<button class="btn sm" data-mg-all>${esc(x("allOn"))}</button>` : ""}</div>
    <p class="lbl-h">${esc(x("sys"))}</p>${groups}
    <p class="lbl-h">${esc(x("mine"))}</p>${mine}
    <div class="row" style="margin-top:14px"><button class="btn pri" data-act="app-add">+ ${esc(x("add"))}</button></div>${window.ODPrograms ? ODPrograms.manageHtml() : ""}</div>`;
}
function paint(){ if(dlg.open && sheet.dataset.view === "manager"){ const y = sheet.querySelector(".sh-body"); const top = y ? y.scrollTop : 0; sheet.innerHTML = html(); const z = sheet.querySelector(".sh-body"); if(z) z.scrollTop = top; } }
function open(){ openSheet("manager", html(), "wide"); }
document.addEventListener("change", e => { const c = e.target.closest && e.target.closest("[data-mg]"); if(c) setOff(c.dataset.mg, !c.checked); });
document.addEventListener("click", e => {
  const d = e.target.closest("[data-mg-del]");
  if(d){ const id = d.dataset.mgDel; st.userApps = (st.userApps || []).filter(u => u.id !== id); const i = APPS.findIndex(a => a.id === id); if(i >= 0) APPS.splice(i, 1); delete ICONS[id];
    if(frames[id]) closeTab(id); st.tabs = st.tabs.filter(v => v !== id); saveState(); refresh(); paint(); return; }
  if(e.target.closest("[data-mg-all]")){ st.disabledApps = []; apply(); saveState(); refresh(); paint(); }
});
window.ODManager = {
  apply, open, html, isOff: id => off().includes(id), setOff,
  act(){ return ["apps-manage", x("title"), `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 17.500h7M17.500 14v7"/></svg>`]; },
  label: () => x("title"),
  run(act){ if(act === "apps-manage" || act === "app-manage"){ open(); return true; } return false; }
};
})();
