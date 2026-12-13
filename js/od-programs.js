/* OnlineDesktop — programas do computador (só no aplicativo de desktop).
   Registra programas (Blender, jogos, qualquer executável) como apps do OD. O programa abre na janela dele;
   o OD mostra se está aberto, deixa fechar e lembra de tudo no seu .odisk.
   O app de desktop só abre arquivos que você escolheu na janela nativa de arquivos (lista de permissão). */
(function(){
const D = window.odDesktop || null;
const S = {
  title:["Programas do computador","Computer programs","Programas del ordenador"],
  intro:["Adicione Blender, jogos ou qualquer programa. Ele abre na janela dele e aparece aqui como um app.","Add Blender, games or any program. It opens in its own window and shows up here as an app.","Añade Blender, juegos o cualquier programa. Se abre en su ventana y aparece aquí como una app."],
  add:["Adicionar programa","Add program","Añadir programa"], edit:["Editar","Edit","Editar"], del:["Remover","Remove","Quitar"], stop:["Fechar","Close","Cerrar"],
  name:["Nome","Name","Nombre"], args:["Argumentos (opcional)","Arguments (optional)","Argumentos (opcional)"], path:["Arquivo","File","Archivo"],
  save:["Salvar","Save","Guardar"], none:["Nenhum programa ainda.","No programs yet.","Aún no hay programas."], run:["aberto","running","abierto"],
  opening:["Abrindo {a}…","Opening {a}…","Abriendo {a}…"], already:["{a} já está aberto.","{a} is already open.","{a} ya está abierto."],
  closed:["{a} foi fechado.","{a} was closed.","{a} se cerró."], fail:["Não consegui abrir {a}: {e}","Could not open {a}: {e}","No pude abrir {a}: {e}"],
  notallowed:["Este computador ainda não autorizou {a}. Escolha o arquivo de novo.","This computer has not authorized {a} yet. Pick the file again.","Este ordenador aún no autorizó {a}. Elige el archivo de nuevo."],
  missing:["O arquivo não existe mais neste computador.","The file no longer exists on this computer.","El archivo ya no existe en este ordenador."],
  exited:["fechou logo ao abrir","closed right after opening","se cerró al abrir"], repick:["Escolher de novo","Pick again","Elegir de nuevo"],
  open:["Programas abertos","Open programs","Programas abiertos"], note:["Para trocar o programa de lugar ou de computador, escolha o arquivo de novo.","To move the program or change computer, pick the file again.","Para mover el programa o cambiar de ordenador, elige el archivo de nuevo."],
  webOnly:["Programas só funcionam no aplicativo de desktop.","Programs only work in the desktop app.","Los programas solo funcionan en la aplicación de escritorio."]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0), x = k => S[k][li()];
const list = () => (st.programs = st.programs || []);
const running = new Set();
const COLORS = ["#7C5CFF", "#FF7A59", "#2DD4BF", "#F43F5E", "#F59E0B", "#38BDF8"];
function tile(p){
  const c = p.color || "#7C5CFF", letter = (p.name || "?").trim().charAt(0).toUpperCase() || "?";
  return `<svg viewBox="0 0 64 64"><defs><linearGradient id="pgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc(c)}"/><stop offset="1" stop-color="#1b1640"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="18" fill="url(#pgg)"/>` +
    (p.icon ? `<rect x="11" y="11" width="42" height="42" rx="12" fill="#fff" fill-opacity=".94"/><image href="${esc(p.icon)}" x="15" y="15" width="34" height="34" preserveAspectRatio="xMidYMid meet"/>` : `<text x="32" y="43" text-anchor="middle" font-size="30" font-weight="800" fill="#fff" font-family="Outfit,system-ui,sans-serif">${esc(letter)}</text>`) + `</svg>`;
}
function reg(p){
  ICONS[p.id] = tile(p);
  const o = {id:p.id, name:p.name, group:"tools", url:"", program:true, custom:true, color:p.color || "#7C5CFF", allow:"",
    desc:{"pt-BR":"Programa do computador: " + p.path, en:"Computer program: " + p.path, es:"Programa del ordenador: " + p.path}};
  const ap = APPS.find(a => a.id === p.id); if(ap) Object.assign(ap, o); else APPS.push(o);
}
function unreg(id){ const i = APPS.findIndex(a => a.id === id); if(i >= 0) APPS.splice(i, 1); delete ICONS[id]; }
function load(){
  for(let i = APPS.length - 1; i >= 0; i--) if(APPS[i].program) APPS.splice(i, 1);
  if(D) list().forEach(reg);
}
function mark(){ document.querySelectorAll("#rail-apps [data-app]").forEach(b => b.classList.toggle("pg-run", running.has(b.dataset.app))); }
function refresh(){ if(window.renderRail){ renderRail(); } mark(); if(window.renderTabs) renderTabs(); if(st.active === "home") renderHome(); }
const byId = id => list().find(p => p.id === id);
function say(k, p, e){ if(window.toast) toast(x(k).replace("{a}", p ? p.name : "").replace("{e}", e || "")); }
function launch(id){
  const p = byId(id); if(!p || !D) return;
  D.programLaunch({id, path:p.path, args:p.args || ""}).then(r => {
    if(r && r.ok){ if(r.already) say("already", p); else { if(!r.untracked){ running.add(id); mark(); } say("opening", p); } }
    else if(r && r.error === "notallowed") repick(p);
    else if(r && r.error === "missing") say("fail", p, x("missing"));
    else say("fail", p, r && r.error === "exited" ? x("exited") : (r && r.error) || "?");
  });
}
function stop(id){ const p = byId(id); if(D) D.programStop(id).then(ok => { if(ok && p) say("closed", p); }); }
function repick(p){
  D.programPick().then(r => { if(!r) return; p.path = r.path; if(r.icon) p.icon = r.icon; reg(p); saveState(); refresh(); launch(p.id); });
}
/* formulário de adicionar/editar */
let draft = null;
function form(){
  const d = draft;
  return head(x("title")) + `<div class="sh-body">
    <div class="row" style="align-items:center;gap:12px"><span class="ic" style="width:56px;height:56px;flex:none">${tile(d)}</span><div style="min-width:0"><b>${esc(d.name || "")}</b><div class="note" style="margin:0;overflow:hidden;text-overflow:ellipsis">${esc(d.path)}</div></div></div>
    <label class="lbl-h">${esc(x("name"))}</label><input class="inp" id="pg-name" value="${esc(d.name || "")}" maxlength="40">
    <label class="lbl-h">${esc(x("args"))}</label><input class="inp" id="pg-args" value="${esc(d.args || "")}" placeholder="--fullscreen">
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn pri" data-pg="save">${esc(x("save"))}</button><button class="btn" data-pg="repick">${esc(x("repick"))}</button></div></div>`;
}
function add(){
  if(!D){ if(window.toast) toast(x("webOnly")); return; }
  D.programPick().then(r => { if(!r) return; draft = {id:"pg" + Date.now().toString(36), name:r.name, path:r.path, icon:r.icon, args:"", color:COLORS[list().length % COLORS.length], isNew:true}; openSheet("progform", form(), "narrow"); });
}
function edit(id){ const p = byId(id); if(!p) return; draft = Object.assign({}, p); openSheet("progform", form(), "narrow"); }
function saveDraft(){
  const n = document.getElementById("pg-name"), a = document.getElementById("pg-args");
  draft.name = ((n && n.value) || draft.name || "Programa").trim().slice(0, 40); draft.args = (a && a.value || "").trim();
  const l = list(), i = l.findIndex(p => p.id === draft.id); const o = Object.assign({}, draft); delete o.isNew;
  if(i >= 0) l[i] = o; else l.push(o);
  reg(o); saveState(); refresh(); if(dlg.open) dlg.close(); if(window.ODManager && window.run) setTimeout(() => ODManager.open(), 50);
}
/* pedaços de tela usados pelo Gerenciar apps e pelo gerenciador de tarefas */
function manageHtml(){
  if(!D) return "";
  const rows = list().map(p => `<div class="mg-row"><span class="ic">${tile(p)}</span><span class="mg-n"><b>${esc(p.name)}</b><small>${esc(p.path)}</small></span>
    <span style="display:flex;gap:6px">${running.has(p.id) ? `<button class="btn sm" data-pg-stop="${esc(p.id)}">${esc(x("stop"))}</button>` : ""}<button class="btn sm" data-pg-edit="${esc(p.id)}">${esc(x("edit"))}</button><button class="btn sm" data-pg-del="${esc(p.id)}">${esc(x("del"))}</button></span></div>`).join("");
  return `<p class="lbl-h">${esc(x("title"))}</p><p class="note" style="margin-top:0">${esc(x("intro"))}</p>` + (rows ? `<div class="mg-list">${rows}</div>` : `<p class="note">${esc(x("none"))}</p>`) +
    `<div class="row" style="margin-top:10px"><button class="btn pri" data-pg="add">+ ${esc(x("add"))}</button></div>`;
}
function tasksHtml(){
  if(!D || !running.size) return "";
  return `<p class="lbl-h" style="margin-top:14px">${esc(x("open"))}</p><div class="tm">` + list().filter(p => running.has(p.id)).map(p => `<div class="tm-row active"><span class="ic">${tile(p)}</span><div class="tm-n"><b>${esc(p.name)}</b><small>${esc(x("run"))}</small></div><button class="btn" data-pg-stop="${esc(p.id)}">${esc(x("stop"))}</button></div>`).join("") + `</div>`;
}
function repaint(){ if(dlg.open && sheet.dataset.view === "manager" && window.ODManager){ const y = sheet.querySelector(".sh-body"), t = y ? y.scrollTop : 0; sheet.innerHTML = ODManager.html(); const z = sheet.querySelector(".sh-body"); if(z) z.scrollTop = t; } }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-pg],[data-pg-stop],[data-pg-edit],[data-pg-del]"); if(!b) return;
  if(b.dataset.pg === "add") add();
  else if(b.dataset.pg === "save") saveDraft();
  else if(b.dataset.pg === "repick") D.programPick().then(r => { if(r){ draft.path = r.path; if(r.icon) draft.icon = r.icon; const n = document.getElementById("pg-name"), a = document.getElementById("pg-args"); if(n) draft.name = n.value; if(a) draft.args = a.value; sheet.innerHTML = form(); } });
  else if(b.dataset.pgStop) { stop(b.dataset.pgStop); }
  else if(b.dataset.pgEdit) edit(b.dataset.pgEdit);
  else if(b.dataset.pgDel){ const id = b.dataset.pgDel; if(running.has(id)) stop(id); st.programs = list().filter(p => p.id !== id); unreg(id); if(st.tabs) st.tabs = st.tabs.filter(v => v !== id); saveState(); refresh(); repaint(); }
});
if(D) D.onProgram(o => { if(o.running) running.add(o.id); else { running.delete(o.id); if(o.error){ const p = byId(o.id); say("fail", p, o.error); } } mark(); repaint(); });
if(D) setTimeout(() => D.programRunning().then(l => { (l || []).forEach(i => running.add(i)); mark(); }), 600);
{ const r0 = window.renderRail; if(typeof r0 === "function") window.renderRail = function(){ const r = r0.apply(this, arguments); try{ mark(); }catch(e){} return r; }; }
window.ODPrograms = {load, launch, stop, add, manageHtml, tasksHtml, mark, isRunning: id => running.has(id), count: () => list().length};
})();
