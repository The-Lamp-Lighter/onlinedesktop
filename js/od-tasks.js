/* OnlineDesktop — gerenciador de tarefas (só no OnlineDesktop OS).
   Mostra o que está rodando (apps, programas nativos, processos), quanto consomem e deixa encerrar:
   "Encerrar" pede com educação (SIGTERM na árvore); "Forçar" congela a árvore e mata tudo de uma vez (SIGKILL), como no Linux.
   O desenho é incremental: as linhas são reaproveitadas (nada pisca nem some debaixo do mouse). */
(function(){
const D = window.odDesktop || null;
const S = {
  title:["Gerenciador de tarefas","Task manager","Administrador de tareas"],
  apps:["Aplicativos","Apps","Aplicaciones"], procs:["Processos","Processes","Procesos"], perf:["Desempenho","Performance","Rendimiento"],
  cpu:["CPU","CPU","CPU"], mem:["Memória","Memory","Memoria"], swap:["Troca (swap)","Swap","Intercambio (swap)"], load:["Carga","Load","Carga"], up:["Ligado há","Uptime","Encendido hace"], np:["processos","processes","procesos"],
  name:["Nome","Name","Nombre"], disk:["Disco","Disk","Disco"], state:["Estado","State","Estado"], thr:["Threads","Threads","Hilos"], user:["Usuário","User","Usuario"],
  goto:["Ir para","Go to","Ir a"], end:["Encerrar","End","Terminar"], force:["Forçar","Force","Forzar"], sure:["Confirmar?","Confirm?","¿Confirmar?"], pause:["Pausar","Pause","Pausar"], resume:["Continuar","Resume","Continuar"], closeTab:["Fechar aba","Close tab","Cerrar pestaña"],
  filter:["Filtrar por nome ou PID","Filter by name or PID","Filtrar por nombre o PID"], mine:["Só os meus","Only mine","Solo los míos"],
  odRow:["Interface do OD e apps web (um processo só)","OD interface and web apps (one process)","Interfaz de OD y apps web (un solo proceso)"],
  webApps:["Apps web abertos","Open web apps","Apps web abiertas"], nativeApps:["Programas nativos","Native programs","Programas nativos"], none:["Nenhum programa nativo aberto.","No native programs open.","Ningún programa nativo abierto."],
  hint:["Encerrar pede para fechar. Forçar congela a árvore inteira e mata tudo de uma vez: use quando o programa travou.","End asks it to close. Force freezes the whole tree and kills everything at once: use it when a program is stuck.","Terminar pide cerrar. Forzar congela todo el árbol y mata todo de una vez: úsalo cuando el programa está colgado."],
  okEnd:["Pedido de encerramento enviado.","Close request sent.","Solicitud de cierre enviada."], okForce:["Encerrado à força ({n} processos).","Force-ended ({n} processes).","Terminado a la fuerza ({n} procesos)."],
  paused:["Processo pausado.","Process paused.","Proceso en pausa."], resumed:["Processo continuando.","Process resumed.","Proceso reanudado."],
  e_init:["O processo 1 não pode ser encerrado.","Process 1 can't be ended.","El proceso 1 no se puede terminar."],
  e_protected:["Este processo é do próprio OD (ou de quem o iniciou) e está protegido.","This process belongs to OD itself (or what started it) and is protected.","Este proceso es del propio OD (o de quien lo inició) y está protegido."],
  e_critical:["Processo crítico do sistema: encerrar derrubaria a sessão.","Critical system process: ending it would bring the session down.","Proceso crítico del sistema: terminarlo tumbaría la sesión."],
  e_kernel:["Isto é uma thread do kernel; não é um programa.","This is a kernel thread, not a program.","Es un hilo del kernel, no un programa."],
  e_gone:["O processo já tinha terminado.","The process had already ended.","El proceso ya había terminado."],
  e_zombie:["Zumbi: já morreu, só falta o pai recolher (PID {p}). Encerre o pai.","Zombie: already dead, its parent (PID {p}) has yet to collect it. End the parent.","Zombi: ya murió, falta que el padre (PID {p}) lo recoja. Termina al padre."],
  e_cp:["Dentro dele há um processo protegido do sistema.","It contains a protected system process.","Contiene un proceso protegido del sistema."],
  e_perm:["Sem permissão (processo de outro usuário).","No permission (another user's process).","Sin permiso (proceso de otro usuario)."],
  e_stuck:["Não saiu: está preso no kernel (estado D). Costuma ser disco ou rede travados.","It didn't go: stuck in the kernel (state D). Usually a stuck disk or network.","No salió: atascado en el kernel (estado D). Suele ser disco o red colgados."],
  e_notos:["O gerenciador de tarefas só existe no OnlineDesktop OS.","The task manager only exists on OnlineDesktop OS.","El administrador de tareas solo existe en OnlineDesktop OS."],
  e_fail:["Não consegui.","Couldn't do it.","No pude."],
  states:{R:["rodando","running","ejecutando"],S:["dormindo","sleeping","durmiendo"],D:["esperando disco","waiting on disk","esperando disco"],T:["pausado","paused","en pausa"],t:["pausado","paused","en pausa"],Z:["zumbi","zombie","zombi"],I:["ocioso","idle","inactivo"],X:["morto","dead","muerto"]}
};
const lg = () => (typeof prefs !== "undefined" && prefs.lang) || "pt-BR", li = () => ({"pt-BR":0, en:1, es:2}[lg()] || 0);
const x = (k, r) => { let s = S[k][li()]; if(r) for(const q in r) s = s.replace("{" + q + "}", r[q]); return s; };
const stateName = s => ((S.states[s] || S.states.S)[li()]);
const fmtB = n => n >= 1073741824 ? (n / 1073741824).toFixed(2) + " GB" : n >= 1048576 ? (n / 1048576).toFixed(n >= 1.048576e8 ? 0 : 1) + " MB" : n >= 1024 ? Math.round(n / 1024) + " KB" : Math.round(n) + " B";
const fmtUp = s => { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return (d ? d + "d " : "") + (h || d ? h + "h " : "") + m + "min"; };
const pct = n => (Math.round(n * 10) / 10).toFixed(1) + "%";

let avail = false, timer = 0, view = "apps", sortK = "cpu", sortD = -1, q = "", onlyMine = true, last = null, busy = false, armed = null;
const hist = {cpu:[], mem:[]};
const HN = 90;

async function init(){ if(D && D.tasks && window.ODLock && ODLock.os && ODLock.os()) avail = true; }
const ok = () => avail;
const label = () => x("title");

/* ---------- estrutura fixa (as linhas dentro dela são reaproveitadas) ---------- */
function shell(){
  return head(x("title")) + `<div class="sh-body tk">
    <div class="tk-sum" id="tk-sum"></div>
    <div class="tk-tabs" role="tablist">${["apps", "procs", "perf"].map(v => `<button role="tab" data-tk="view" data-v="${v}" class="${v === view ? "on" : ""}">${esc(x(v))}</button>`).join("")}</div>
    <div class="tk-view" id="tk-apps" ${view === "apps" ? "" : "hidden"}>
      <table class="tk-t"><thead><tr><th>${esc(x("name"))}</th><th class="n">${esc(x("cpu"))}</th><th class="n">${esc(x("mem"))}</th><th class="n">${esc(x("thr"))}</th><th></th></tr></thead><tbody id="tk-ab"></tbody></table>
      <p class="tk-h">${esc(x("hint"))}</p>
    </div>
    <div class="tk-view" id="tk-procs" ${view === "procs" ? "" : "hidden"}>
      <div class="tk-bar"><input id="tk-q" type="search" placeholder="${esc(x("filter"))}" value="${esc(q)}" autocomplete="off"><label><input id="tk-mine" type="checkbox" ${onlyMine ? "checked" : ""}> ${esc(x("mine"))}</label></div>
      <div class="tk-scroll"><table class="tk-t"><thead><tr>${[["name", "name"], ["pid", "PID"], ["cpu", "cpu"], ["rss", "mem"], ["io", "disk"], ["state", "state"]].map(c => `<th class="${c[0] === "name" || c[0] === "state" ? "" : "n"}" data-tk="sort" data-k="${c[0]}">${esc(S[c[1]] ? x(c[1]) : c[1])}<i></i></th>`).join("")}<th></th></tr></thead><tbody id="tk-pb"></tbody></table></div>
    </div>
    <div class="tk-view" id="tk-perf" ${view === "perf" ? "" : "hidden"}>
      <div class="tk-chart"><h4>${esc(x("cpu"))} <b id="tk-cv"></b></h4><svg id="tk-gc" viewBox="0 0 300 80" preserveAspectRatio="none"></svg></div>
      <div class="tk-chart"><h4>${esc(x("mem"))} <b id="tk-mv"></b></h4><svg id="tk-gm" viewBox="0 0 300 80" preserveAspectRatio="none"></svg></div>
      <h4 class="tk-top-h">${esc(x("procs"))} · ${esc(x("cpu"))}</h4><div id="tk-top"></div>
    </div>
  </div>`;
}
function open(){
  if(!avail) return;
  sheetOpenFlag = true; openSheet("tasks", shell(), "wide");
  bind(); poll(true); clearInterval(timer); timer = setInterval(() => poll(false), 1500);
}
let sheetOpenFlag = false;
const live = () => sheet.dataset.view === "tasks" && dlg.open;

/* ---------- dados ---------- */
async function poll(first){
  if(!live()){ clearInterval(timer); timer = 0; return; }
  if(busy) return; busy = true;
  let r; try{ r = await D.tasks("sample"); }catch(e){ r = null; }
  busy = false; if(!live()) return;
  if(!r || !r.ok){ $("#tk-sum").textContent = x(r && r.error === "notos" ? "e_notos" : "e_fail"); return; }
  last = r.data; hist.cpu.push(last.sys.cpu); hist.mem.push(last.sys.mem.total ? last.sys.mem.used / last.sys.mem.total * 100 : 0);
  if(hist.cpu.length > HN){ hist.cpu.shift(); hist.mem.shift(); }
  paintSum(); if(view === "apps") paintApps(); else if(view === "procs") paintProcs(); else paintPerf();
}
function paintSum(){
  const s = last.sys, m = s.mem, mp = m.total ? m.used / m.total * 100 : 0, sp = m.swapTotal ? m.swapUsed / m.swapTotal * 100 : 0;
  const tile = (k, v, p, sub) => `<div class="tk-tile"><span>${esc(x(k))}</span><b>${esc(v)}</b>${p != null ? `<i style="--p:${Math.min(100, p)}%"></i>` : ""}<small>${esc(sub || "")}</small></div>`;
  $("#tk-sum").innerHTML = tile("cpu", pct(s.cpu), s.cpu, s.cores + " cores") + tile("mem", fmtB(m.used), mp, "/ " + fmtB(m.total)) + (m.swapTotal ? tile("swap", fmtB(m.swapUsed), sp, "/ " + fmtB(m.swapTotal)) : "") +
    tile("load", s.load[0].toFixed(2), null, s.load[1].toFixed(2) + " · " + s.load[2].toFixed(2)) + tile("up", fmtUp(s.uptime), null, last.list.length + " " + x("np"));
}

/* ---------- tabela incremental ---------- */
function paintRows(tbody, items, mk, upd){
  const have = new Map([...tbody.children].map(r => [r.dataset.k, r])), frozen = tbody.matches(":hover");
  const seen = new Set(); let i = 0;
  for(const it of items){
    seen.add(it.k); let el = have.get(it.k);
    if(!el){ el = document.createElement("tr"); el.dataset.k = it.k; el.innerHTML = mk(it); }
    upd(el, it);
    if(!frozen){ if(tbody.children[i] !== el) tbody.insertBefore(el, tbody.children[i] || null); }
    else if(!el.parentNode) tbody.appendChild(el);
    i++;
  }
  for(const [k, el] of have) if(!seen.has(k)) el.remove();
}
const setT = (el, sel, v) => { const c = el.querySelector(sel); if(c && c.textContent !== v) c.textContent = v; };

function paintApps(){
  const rows = [], od = last.apps.find(a => a.od);
  if(od) rows.push({k:"od", id:"od", name:"OnlineDesktop", sub:x("odRow"), cpu:od.cpu, rss:od.rss, thr:od.threads, od:true});
  const webs = st.tabs.filter(id => appById(id) && !appById(id).native);
  for(const id of webs) rows.push({k:"w:" + id, id, name:appById(id).name, sub:x("webApps"), web:true});
  for(const a of last.apps.filter(a => a.tab)) rows.push({k:"n:" + a.tab, id:a.tab, name:a.name, sub:x("nativeApps"), cpu:a.cpu, rss:a.rss, thr:a.threads, tab:a.tab, root:a.root});
  if(!rows.some(r => r.tab)) rows.push({k:"none", none:true});
  paintRows($("#tk-ab"), rows, r => r.none ? `<td colspan="5" class="tk-none">${esc(x("none"))}</td>` :
    `<td><span class="tk-ic">${r.od ? icon("logo") : appById(r.id) ? icon(r.id) : ""}</span><span class="tk-nm"><b class="nm"></b><small class="sub"></small></span></td><td class="n cpu"></td><td class="n mem"></td><td class="n thr"></td><td class="tk-act">${
      r.od ? `<button data-tk="home" class="ghost">${esc(x("goto"))}</button>` :
      r.web ? `<button data-tk="goto" data-id="${esc(r.id)}" class="ghost">${esc(x("goto"))}</button><button data-tk="closetab" data-id="${esc(r.id)}" class="ghost">${esc(x("closeTab"))}</button>` :
      `<button data-tk="goto" data-id="${esc(r.id)}" class="ghost">${esc(x("goto"))}</button><button data-tk="endtab" data-id="${esc(r.id)}" class="ghost">${esc(x("end"))}</button><button data-tk="forcetab" data-id="${esc(r.id)}" class="danger">${esc(x("force"))}</button>`}</td>`,
    (el, r) => { if(r.none) return; setT(el, ".nm", r.name); setT(el, ".sub", r.sub); setT(el, ".cpu", r.cpu == null ? "—" : pct(r.cpu)); setT(el, ".mem", r.rss == null ? "—" : fmtB(r.rss)); setT(el, ".thr", r.thr == null ? "—" : String(r.thr)); });
}

function visibleProcs(){
  const f = q.trim().toLowerCase(); let l = last.list.filter(p => !p.kernel);
  if(onlyMine) l = l.filter(p => p.uid === last.me);
  if(f) l = l.filter(p => String(p.pid) === f || p.name.toLowerCase().includes(f) || p.cmd.toLowerCase().includes(f));
  const key = {name:p => p.name.toLowerCase(), pid:p => p.pid, cpu:p => p.cpu, rss:p => p.rss, io:p => p.ior + p.iow, state:p => p.state}[sortK] || (p => p.cpu);
  l.sort((a, b) => { const A = key(a), B = key(b); return (A < B ? -1 : A > B ? 1 : 0) * sortD || a.pid - b.pid; });
  return l.slice(0, 300);
}
function paintProcs(){
  const rows = visibleProcs().map(p => Object.assign({k:String(p.pid)}, p));
  document.querySelectorAll("#tk-procs th[data-k]").forEach(th => { const on = th.dataset.k === sortK; th.classList.toggle("on", on); th.querySelector("i").textContent = on ? (sortD < 0 ? " ▼" : " ▲") : ""; });
  paintRows($("#tk-pb"), rows, p => `<td><b class="nm"></b><small class="cmd"></small></td><td class="n pid"></td><td class="n cpu"></td><td class="n mem"></td><td class="n io"></td><td class="st"></td><td class="tk-act"><button data-tk="end" data-pid="${p.pid}" class="ghost">${esc(x("end"))}</button><button data-tk="force" data-pid="${p.pid}" class="danger">${esc(x("force"))}</button><button data-tk="pause" data-pid="${p.pid}" class="ghost sm"></button></td>`,
    (el, p) => {
      setT(el, ".nm", p.name); setT(el, ".cmd", p.cmd); setT(el, ".pid", String(p.pid)); setT(el, ".cpu", pct(p.cpu)); setT(el, ".mem", fmtB(p.rss));
      setT(el, ".io", p.ior + p.iow > 0 ? fmtB(p.ior) + " ↓ " + fmtB(p.iow) + " ↑" : "—"); setT(el, ".st", stateName(p.state));
      el.classList.toggle("paused", p.state === "T" || p.state === "t"); el.classList.toggle("zomb", !!p.zombie); el.dataset.app = p.app || "";
      const pb = el.querySelector("[data-tk=pause]"); const t = x(p.state === "T" || p.state === "t" ? "resume" : "pause"); if(pb.textContent !== t) pb.textContent = t;
      el.querySelector(".nm").title = p.cmd;
    });
}

/* ---------- desempenho ---------- */
function spark(svg, arr, color){
  const n = arr.length, pts = arr.map((v, i) => [(i / Math.max(1, HN - 1)) * 300, 78 - Math.min(100, v) * .76]), d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  svg.innerHTML = `<path d="${d} L ${n ? pts[n - 1][0].toFixed(1) : 0} 80 L ${pts[0] ? pts[0][0].toFixed(1) : 0} 80 Z" fill="${color}" opacity=".16"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
}
function paintPerf(){
  spark($("#tk-gc"), hist.cpu, "var(--accent,#7C5CFF)"); spark($("#tk-gm"), hist.mem, "#2DD4BF");
  $("#tk-cv").textContent = pct(hist.cpu[hist.cpu.length - 1] || 0); $("#tk-mv").textContent = pct(hist.mem[hist.mem.length - 1] || 0);
  const top = last.list.filter(p => !p.kernel).sort((a, b) => b.cpu - a.cpu).slice(0, 6);
  $("#tk-top").innerHTML = top.map(p => `<div class="tk-top"><span>${esc(p.name)}</span><i style="--p:${Math.min(100, p.cpu)}%"></i><b>${pct(p.cpu)}</b><small>${fmtB(p.rss)}</small></div>`).join("");
}

/* ---------- ações ---------- */
function errMsg(r){
  const e = r && r.error; if(!e) return x("e_fail");
  const m = {"init":"e_init", protected:"e_protected", critical:"e_critical", kernel:"e_kernel", gone:"e_gone", "contains-protected":"e_cp", perm:"e_perm", stuck:"e_stuck", notos:"e_notos"}[e];
  return e === "zombie" ? x("e_zombie", {p:r.parent}) : x(m || "e_fail");
}
async function doKill(btn, kind, arg){
  const force = kind === "force" || kind === "forcetab", key = kind + ":" + arg;
  if(force){                                                       // Forçar pede um segundo toque (3 s)
    if(!armed || armed.key !== key || Date.now() > armed.until){
      if(armed && armed.btn && armed.btn.isConnected){ armed.btn.textContent = armed.txt; armed.btn.classList.remove("sure"); }
      armed = {key, until:Date.now() + 3000, btn, txt:btn.textContent}; btn.textContent = x("sure"); btn.classList.add("sure");
      setTimeout(() => { if(armed && armed.key === key && btn.isConnected){ btn.textContent = armed.txt; btn.classList.remove("sure"); armed = null; } }, 3100); return;
    }
    btn.textContent = armed.txt; btn.classList.remove("sure"); armed = null;
  }
  btn.disabled = true;
  const tab = kind === "endtab" || kind === "forcetab";
  const r = await (tab ? D.tasks("killTab", arg, force ? "kill" : "term") : D.tasks("kill", +arg, force ? "kill" : "term"));
  btn.disabled = false;
  const d = r && r.ok ? r.data : r;
  if(d && d.ok){ toast(force ? x("okForce", {n:(d.killed || []).length}) : x("okEnd")); poll(false); }
  else toast(errMsg(d));
}
let bound = false;
function bind(){
  if(bound) return; bound = true;
  sheet.addEventListener("click", e => {
    if(sheet.dataset.view !== "tasks") return;
    const b = e.target.closest("[data-tk]"); if(!b) return;
    e.stopPropagation(); const k = b.dataset.tk;
    if(k === "view"){ view = b.dataset.v; sheet.querySelectorAll(".tk-tabs button").forEach(t => t.classList.toggle("on", t === b)); ["apps", "procs", "perf"].forEach(v => { $("#tk-" + v).hidden = v !== view; }); if(last){ if(view === "apps") paintApps(); else if(view === "procs") paintProcs(); else paintPerf(); } }
    else if(k === "sort"){ const kk = b.dataset.k; if(sortK === kk) sortD = -sortD; else { sortK = kk; sortD = kk === "name" || kk === "state" ? 1 : -1; } paintProcs(); }
    else if(k === "goto"){ dlg.close(); activate(b.dataset.id); }
    else if(k === "home"){ dlg.close(); activate("home"); }
    else if(k === "closetab"){ closeTab(b.dataset.id); poll(false); }
    else if(k === "end" || k === "force") doKill(b, k, b.dataset.pid);
    else if(k === "endtab" || k === "forcetab") doKill(b, k, b.dataset.id);
    else if(k === "pause"){ const pid = +b.dataset.pid, paused = b.closest("tr").classList.contains("paused"); D.tasks(paused ? "resume" : "pause", pid).then(r => { const d = r && r.ok ? r.data : r; if(d && d.ok){ toast(x(paused ? "resumed" : "paused")); poll(false); } else toast(errMsg(d)); }); }
  }, true);
  sheet.addEventListener("input", e => {
    if(sheet.dataset.view !== "tasks") return;
    if(e.target.id === "tk-q"){ q = e.target.value; if(last) paintProcs(); }
    if(e.target.id === "tk-mine"){ onlyMine = e.target.checked; if(last) paintProcs(); }
  });
}

window.ODTasks = {init, ok, label, open, _state:() => ({avail, last, hist, view})};
})();
