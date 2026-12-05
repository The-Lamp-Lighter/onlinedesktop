/* OnlineDesktop — funções do sistema: busca global, continuar, ajustes rápidos, tarefas, sons, acessibilidade */
(function(){
const S = {
  quick:["Ajustes rápidos","Quick settings","Ajustes rápidos"],
  sound:["Sons do sistema","System sounds","Sonidos del sistema"], dnd:["Não perturbe","Do not disturb","No molestar"],
  rm:["Menos movimento","Reduce motion","Menos movimiento"], hc:["Alto contraste","High contrast","Alto contraste"],
  dark:["Modo escuro","Dark mode","Modo oscuro"], size:["Tamanho do texto (Início e janelas)","Text size (Home and dialogs)","Tamaño del texto (Inicio y ventanas)"],
  lock:["Bloquear","Lock","Bloquear"], exit:["Sair","Sign out","Salir"], save:["Salvar sistema","Save system","Guardar sistema"], aqua:["Aquário","Aquarium","Acuario"], tasks:["Tarefas","Tasks","Tareas"], look:["Aparência","Appearance","Apariencia"],
  taskTitle:["Gerenciador de tarefas","Task manager","Administrador de tareas"], noApps:["Nenhum app aberto.","No apps open.","Ninguna app abierta."],
  active:["Em uso","In use","En uso"], bg:["Em segundo plano","Background","En segundo plano"], susp:["Suspenso","Suspended","Suspendido"],
  suspend:["Suspender","Suspend","Suspender"], wake:["Abrir","Open","Abrir"], close:["Fechar","Close","Cerrar"], since:["aberto há","open for","abierto hace"],
  mem:["Memória do navegador (aprox.)","Browser memory (approx.)","Memoria del navegador (aprox.)"], taskNote:["Suspender descarrega o app para poupar memória; ele recarrega ao voltar (o que não foi salvo no app pode se perder).","Suspending unloads the app to save memory; it reloads when you return (unsaved things inside may be lost).","Suspender descarga la app para ahorrar memoria; se recarga al volver (lo no guardado puede perderse)."],
  cont:["Continuar de onde parei","Pick up where you left off","Continuar donde lo dejaste"], lastUsed:["Usado por último","Last used","Usado por última vez"],
  diaryToday:["Diário de hoje","Today's diary","Diario de hoy"], diaryNo:["ainda em branco","still blank","aún en blanco"], diaryYes:["escrito","written","escrito"],
  tfToday:["Tá Feito hoje","Tá Feito today","Tá Feito hoy"], tfNone:["nada pendente","nothing pending","nada pendiente"], pending:["pendente(s)","pending","pendiente(s)"],
  focusToday:["Foco hoje","Focus today","Foco hoy"], min:["min","min","min"],
  sData:["Seus dados","Your data","Tus datos"], markRead:["Marcar como lidas","Mark all read","Marcar como leídas"],
  diary:["Diário","Diary","Diario"], mural:["Mural","Board","Mural"], cine:["Cine Atlas","Cine Atlas","Cine Atlas"], anime:["Animeteca","Animeteca","Animeteca"], tf:["Tá Feito","Tá Feito","Tá Feito"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0);
const x = k => S[k][li()];

/* ---------- leitura de dados dos apps (passa por aqui para a etapa do armazenamento em memória) ---------- */
function rd(key){ try{ return JSON.parse((window.ODStore ? ODStore.getItem(key) : localStorage.getItem(key)) || "null"); }catch(e){ return null; } }

/* ---------- sons ---------- */
let ac = null, lastClick = 0;
function tone(f, dur, type, vol, when, slide){
  if(!prefs.sound) return;
  try{
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if(ac.state === "suspended") ac.resume();
    const t0 = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain(), v = (prefs.vol === undefined ? .5 : prefs.vol);
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t0); if(slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol * v), t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + .03);
  }catch(e){}
}
const SND = {
  click(){ tone(700, .05, "sine", .07, 0, 520); },
  open(){ tone(520, .12, "sine", .1); tone(780, .18, "sine", .09, .08); },
  close(){ tone(640, .12, "sine", .09, 0, 420); },
  notify(){ tone(880, .2, "triangle", .09); tone(1175, .3, "triangle", .08, .13); },
  unlock(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, "triangle", .08, i * .09)); },
  lock(){ tone(520, .18, "sine", .09, 0, 330); }
};

/* ---------- acessibilidade ---------- */
function applyA11y(){
  const R = document.documentElement;
  R.classList.toggle("rm", !!prefs.rm); R.classList.toggle("hc", !!prefs.hc);
  R.style.setProperty("--ui-zoom", String(prefs.zoom || 1));
}

/* ---------- ajustes rápidos ---------- */
const sw = (id, on, label) => `<label class="qs-sw"><span>${esc(label)}</span><input type="checkbox" id="${id}" ${on ? "checked" : ""}><i></i></label>`;
function quickHtml(){
  const dark = effMode() === "dark";
  return `<h3>${esc(x("quick"))}</h3>
    ${sw("qs-sound", prefs.sound, x("sound"))}
    ${sw("qs-dnd", prefs.dnd, x("dnd"))}
    ${sw("qs-dark", dark, x("dark"))}
    ${window.ODLite ? sw("qs-lite", prefs.lite, ODLite.label()) : ""}
    ${sw("qs-rm", prefs.rm, x("rm"))}
    ${sw("qs-hc", prefs.hc, x("hc"))}
    <p class="lbl-h" style="margin:12px 0 6px">${esc(x("size"))}</p>
    <div class="seg qs-zoom">${[.9, 1, 1.15, 1.3].map(z => `<button class="${(prefs.zoom || 1) === z ? "on" : ""}" data-qz="${z}">${Math.round(z * 100)}%</button>`).join("")}</div>
    <div class="qs-grid">
      <button data-qa="lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>${esc(x("lock"))}</button>
      <button data-qa="aqua"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c3-5 8-6 12-3l6-3-2 6 2 6-6-3c-4 3-9 2-12-3z"/><circle cx="8.5" cy="11" r=".8"/></svg>${esc(x("aqua"))}</button>
      <button data-qa="tasks"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></svg>${esc(x("tasks"))}</button>
      <button data-qa="look"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.5-2-.6-1.2 0-2.5 1.5-2.5H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>${esc(x("look"))}</button>
      <button data-qa="save"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>${esc(x("save"))}</button>
      <button data-qa="exit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/></svg>${esc(x("exit"))}</button>
    </div>`;
}
let qpop, qbtn;
function toggleQuick(){
  if(!qpop.hidden){ qpop.hidden = true; return; }
  closePops(); qpop.innerHTML = quickHtml();
  const r = qbtn.getBoundingClientRect(); qpop.style.right = Math.max(8, innerWidth - r.right) + "px"; qpop.style.left = "auto"; qpop.hidden = false;
}

/* ---------- gerenciador de tarefas ---------- */
const born = {};
let tmTimer = 0;
function ago(ms){ const s = Math.max(0, Math.round(ms / 1000)); if(s < 60) return s + "s"; const m = Math.floor(s / 60); return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + (m % 60) + "min"; }
function tasksHtml(){
  const ids = Object.keys(frames);
  const mem = performance && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + " MB" : "";
  return head(x("taskTitle")) + `<div class="sh-body">` +
    (ids.length ? `<div class="tm">${ids.map(id => { const a = appById(id), f = frames[id], state = f.susp ? "susp" : st.active === id ? "active" : "bg";
      return `<div class="tm-row ${state}"><span class="ic">${icon(id)}</span><div class="tm-n"><b>${esc(a.name)}</b><small>${esc(x(state))} · ${esc(x("since"))} ${esc(ago(Date.now() - (born[id] || Date.now())))}</small></div>
        ${f.susp ? `<button class="btn" data-tm="wake" data-id="${id}">${esc(x("wake"))}</button>` : st.active !== id ? `<button class="btn" data-tm="susp" data-id="${id}">${esc(x("suspend"))}</button>` : ""}
        <button class="btn" data-tm="close" data-id="${id}">${esc(x("close"))}</button></div>`; }).join("")}</div>` : `<p class="note">${esc(x("noApps"))}</p>`) +
    (mem ? `<p class="note" style="margin-top:14px">${esc(x("mem"))}: <b>${mem}</b></p>` : "") + `<p class="note">${esc(x("taskNote"))}</p></div>`;
}
function openTasks(){
  openSheet("tasks", tasksHtml(), "narrow");
  clearInterval(tmTimer); tmTimer = setInterval(() => { if(!dlg.open || sheet.dataset.view !== "tasks"){ clearInterval(tmTimer); return; } const sc = sheet.querySelector(".sh-body"); const y = sc ? sc.scrollTop : 0; sheet.innerHTML = tasksHtml(); const nb = sheet.querySelector(".sh-body"); if(nb) nb.scrollTop = y; }, 2500);
}
function suspend(id){ const f = frames[id]; if(!f || f.susp || st.active === id) return; f.susp = true; try{ f.iframe.src = "about:blank"; }catch(e){} }
function wake(id){ const f = frames[id]; if(!f || !f.susp) return; f.susp = false; try{ f.iframe.src = appUrl(appById(id)); }catch(e){} }

/* ---------- busca global ---------- */
const plain = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function search(q){
  if(q.length < 2) return [];
  const out = [], push = (app, label, sub, src) => { if(out.length < 30) out.push({act:"open", app, label:String(label).slice(0, 80), sub, ic:icon(app), src}); };
  let n = 0;
  const dia = rd("diario:v1"); if(dia && dia.entries){ n = 0; for(const [k, e] of Object.entries(dia.entries).sort().reverse()){ if(n >= 5) break; if(e && e.text && plain(e.text).includes(q)){ n++; const i = plain(e.text).indexOf(q); push("diario", "…" + e.text.slice(Math.max(0, i - 12), i + 52).replace(/\s+/g, " "), x("diary") + " · " + k, "diary"); } } }
  const cine = rd("cine:v1"); if(cine && cine.items){ n = 0; for(const it of cine.items){ if(n >= 5) break; if(plain(it.title).includes(q)){ n++; push("cine-atlas", it.title, x("cine") + (it.year ? " · " + it.year : ""), "cine"); } } }
  const mu = rd("mural:v1"); if(mu && mu.items){ n = 0; for(const it of mu.items){ if(n >= 4) break; const s = it.text || it.title || it.url || ""; if(s && plain(s).includes(q)){ n++; push("mural", s, x("mural"), "mural"); } } }
  const tf = rd("desb"); if(tf && tf.items){ n = 0; for(const it of tf.items){ if(n >= 5) break; if(plain(it.text).includes(q)){ n++; push("tafeito", it.text, x("tf") + (it.date ? " · " + it.date : "") + (it.done ? " ✓" : ""), "tf"); } } }
  const an = rd("animeteca:v1"); if(an && an.animes){ n = 0; for(const a of an.animes){ if(n >= 6) break; if(plain(a.title + " " + (a.titleEn || "") + " " + (a.titleNative || "")).includes(q)){ n++; push("anime-atlas", a.title, x("anime"), "anime"); } } }
  return out;
}

/* ---------- continuar de onde parei ---------- */
function todayKey(){ const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function homeHtml(){
  const rec = (st.recent || []).filter(appById).slice(0, 4); const k = todayKey();
  const dia = rd("diario:v1"), e = dia && dia.entries && dia.entries[k], wrote = !!(e && (e.text || e.mood));
  const tf = rd("desb"), pend = tf && tf.items ? tf.items.filter(i => i.date === k && !i.done).length : 0;
  const fo = rd("foco:v1"), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const fm = fo && fo.sessions ? fo.sessions.filter(s => s.ts >= t0.getTime()).reduce((a, s) => a + (s.min || 0), 0) : 0;
  if(!rec.length && !dia && !tf && !fo) return "";
  const chip = (act, app, ic, title, sub) => `<button class="cont-card" data-act="${act}" data-app="${app}"><span class="ic">${ic}</span><span class="t"><b>${esc(title)}</b><small>${esc(sub)}</small></span></button>`;
  return `<section class="sec cont"><div class="sec-h"><h2>${esc(x("cont"))}</h2></div><div class="cont-row">
    ${rec.map((id, i) => chip("open", id, icon(id), appById(id).name, i === 0 ? x("lastUsed") : "")).join("")}
    ${dia !== null ? chip("open", "diario", icon("diario"), x("diaryToday"), wrote ? x("diaryYes") : x("diaryNo")) : ""}
    ${tf !== null ? chip("open", "tafeito", icon("tafeito"), x("tfToday"), pend ? pend + " " + x("pending") : x("tfNone")) : ""}
    ${fo !== null ? chip("open", "foco", icon("foco"), x("focusToday"), fm + " " + x("min")) : ""}
  </div></section>`;
}

/* ---------- ligações com o sistema ---------- */
function wrap(name, fn){ const orig = window[name]; if(typeof orig !== "function") return; window[name] = function(){ const r = orig.apply(this, arguments); try{ fn.apply(this, arguments); }catch(e){} return r; }; }
function init(){
  applyA11y();
  /* botão de ajustes rápidos */
  const acts = document.querySelector(".top-acts"), lockBtn = document.getElementById("btn-lock");
  qbtn = document.createElement("button"); qbtn.className = "tb ic"; qbtn.id = "btn-quick"; qbtn.title = x("quick"); qbtn.setAttribute("aria-label", x("quick"));
  qbtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>`;
  acts.insertBefore(qbtn, lockBtn);
  qpop = document.createElement("div"); qpop.id = "pop-quick"; qpop.className = "pop"; qpop.hidden = true; document.body.appendChild(qpop);
  qbtn.addEventListener("click", e => { e.stopPropagation(); toggleQuick(); });
  document.addEventListener("click", e => { if(!qpop.hidden && !e.target.closest("#pop-quick") && !e.target.closest("#btn-quick")) qpop.hidden = true; }, true);
  document.addEventListener("keydown", e => { if(e.key === "Escape") qpop.hidden = true; });
  qpop.addEventListener("change", e => {
    const id = e.target.id, on = e.target.checked;
    if(id === "qs-sound"){ prefs.sound = on; savePrefs(); if(on) SND.unlock(); }
    if(id === "qs-dnd"){ prefs.dnd = on; savePrefs(); }
    if(id === "qs-lite" && window.ODLite){ ODLite.set(on); }
    if(id === "qs-rm"){ prefs.rm = on; savePrefs(); applyA11y(); }
    if(id === "qs-hc"){ prefs.hc = on; savePrefs(); applyA11y(); }
    if(id === "qs-dark"){ prefs.mode = on ? "dark" : "light"; savePrefs(); applySkin(); sendPrefs(true); if(st.active === "home") renderHome(); }
  });
  qpop.addEventListener("click", e => {
    const z = e.target.closest("[data-qz]"); if(z){ prefs.zoom = +z.dataset.qz; savePrefs(); applyA11y(); qpop.innerHTML = quickHtml(); return; }
    const a = e.target.closest("[data-qa]"); if(!a) return; qpop.hidden = true;
    const k = a.dataset.qa;
    if(k === "lock") run("lock"); else if(k === "aqua") setTimeout(() => window.ODAqua && ODAqua.start(), 250); else if(k === "tasks") openTasks(); else if(k === "look") openAppearance(); else if(k === "save") run("save"); else if(k === "exit") run("exit");
  });
  /* tarefas: botões */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-tm]"); if(!b) return; const id = b.dataset.id;
    if(b.dataset.tm === "susp") suspend(id); else if(b.dataset.tm === "wake") wake(id); else if(b.dataset.tm === "close") closeTab(id);
    sheet.innerHTML = tasksHtml();
  });
  /* contagem de vida dos apps, recentes, acordar app suspenso */
  wrap("openApp", id => { if(frames[id] && !born[id]) born[id] = Date.now(); SND.open(); });
  wrap("closeTab", id => { delete born[id]; SND.close(); });
  wrap("activate", id => {
    if(id && id !== "home" && appById(id)){ st.recent = [id].concat((st.recent || []).filter(v => v !== id)).slice(0, 6); saveState(); wake(id); }
  });
  wrap("addNotice", () => { if(prefs.dnd && st.notices[0]){ st.notices[0].read = true; saveState(); renderBell(); } else SND.notify(); });
  const toast0 = window.toast; window.toast = function(){ if(prefs.dnd) return; return toast0.apply(this, arguments); };
  /* som de clique */
  document.addEventListener("click", e => { if(!prefs.sound) return; const n = performance.now(); if(n - lastClick < 70) return; if(e.target.closest("button,.app-card,.tab,.rail-btn,.tl,.pal-it")){ lastClick = n; SND.click(); } }, true);
  /* ver o preferido Esc: fecha tudo */
}

window.ODSys = {
  init, search, homeHtml, applyA11y, sound:SND, suspend, wake,
  run(act){ if(act === "tasks"){ openTasks(); return true; } if(act === "bell-read"){ st.notices.forEach(n => n.read = true); saveState(); renderBell(); closePops(); return true; } return false; },
  label: x
};
})();
