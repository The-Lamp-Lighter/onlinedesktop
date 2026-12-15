/* OnlineDesktop — terminal do sistema: app "Terminal" (Alt+T ou Ctrl+`)
   Tudo que dá para fazer com o mouse dá para fazer aqui. Todo erro, aviso e evento do sistema cai no registro (log),
   mesmo com o terminal fechado. Nada é gravado no navegador: o histórico vive só na memória (scripts: arquivos .sh no disco). */
(function(){
const L3 = (a, b, c) => [a, b, c][({"pt-BR":0, en:1, es:2}[typeof prefs !== "undefined" ? prefs.lang : "pt-BR"] || 0)];
const OSMODE = !!(window.ODLock && ODLock.os && ODLock.os());   // modo sistema: sem .odisk, sem bloqueio por senha própria
const LOG = [], HIST = [], ALIAS = {}; let UN = 0, view = null, outEl = null, inEl = null, psEl = null, chip = null, hi = 0, cwd = "root", busy = false, inTerm = false;
const pad = (n, w) => String(n).padStart(w || 2, "0");
const hms = d => pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
const E = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const fmt = v => { try{ return v instanceof Error ? (v.message || String(v)) : typeof v === "string" ? v : JSON.stringify(v, null, 1); }catch(e){ return String(v); } };
const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : n > 1024 ? (n / 1024).toFixed(1) + " KB" : n + " B";

/* ---------- registro (log) ---------- */
function paintLine(r){
  if(!outEl || !outEl.isConnected) return;
  const d = outEl.ownerDocument.createElement("div"); d.className = "tm-l " + r.lvl;
  d.innerHTML = r.src ? `<i>${hms(r.t)}</i> <b>${E(r.src)}</b> ${E(r.msg)}` : E(r.msg);
  if(r.html) d.innerHTML = r.html;
  const stick = outEl.scrollTop + outEl.clientHeight >= outEl.scrollHeight - 30;
  outEl.appendChild(d); while(outEl.childElementCount > 1500) outEl.firstChild.remove();
  if(stick || r.src === "$") outEl.scrollTop = outEl.scrollHeight;
}
const seen = () => !!(outEl && outEl.isConnected && typeof st !== "undefined" && st.active === "terminal");
function emit(lvl, src, msg){
  const r = {t:new Date(), lvl, src, msg:String(msg).slice(0, 2000)}; LOG.push(r); if(LOG.length > 1000) LOG.shift();
  if(seen()) paintLine(r); else if(lvl === "err" || lvl === "warn"){ UN++; chipPaint(); }
}
const say = (msg, lvl) => paintLine({t:new Date(), lvl:lvl || "", src:"", msg:String(msg)});
function chipPaint(){ if(!chip) return; chip.hidden = !UN; chip.querySelector("span").textContent = UN > 99 ? "99+" : UN; }

function hook(){
  addEventListener("error", e => emit("err", "js", (e.message || "error") + (e.filename ? "  (" + String(e.filename).split("/").pop() + ":" + e.lineno + ")" : "")));
  addEventListener("unhandledrejection", e => emit("err", "promise", fmt(e.reason)));
  addEventListener("offline", () => emit("warn", "net", L3("sem internet", "offline", "sin conexión")));
  addEventListener("online", () => emit("info", "net", L3("internet de volta", "back online", "conexión restablecida")));
  ["error", "warn"].forEach(k => { const o = console[k]; console[k] = function(){ if(!inTerm) emit(k === "error" ? "err" : "warn", "console", [].map.call(arguments, fmt).join(" ")); return o.apply(this, arguments); }; });
  const wrap = (name, fn) => { const o = window[name]; if(typeof o === "function") window[name] = function(){ try{ fn.apply(null, arguments); }catch(e){} return o.apply(this, arguments); }; };
  wrap("toast", (t, x, k) => emit(k === "warn" ? "warn" : k === "ok" ? "ok" : "info", "aviso", t + (x ? " — " + x : "")));
  wrap("addNotice", n => emit(n && n.kind === "warn" ? "warn" : "info", "notificação", ((n && n.title) || "") + (n && n.text ? " — " + n.text : "")));
  wrap("openApp", id => emit("info", "app", "open " + id));
  wrap("closeTab", id => emit("info", "app", "close " + id));
  wrap("setLang", l => emit("info", "sys", "lang " + l));
  let last = 0; if(!OSMODE) setInterval(() => { try{ const s = ODLock.session(); if(s && s.last && s.last !== last){ if(last) emit("ok", "disco", L3("salvo ", "saved ", "guardado ") + s.fileName + " (" + (s.dur | 0) + " ms)"); last = s.last; } }catch(e){} }, 1500);
  addEventListener("message", e => {
    const d = e.data; if(!d || d.od !== "log" || typeof d.msg !== "string") return;
    emit(d.level === "error" ? "err" : "warn", "app:" + (d.app || "?"), d.msg);
  });
  emit("info", "sys", "OnlineDesktop " + ((typeof OD_VERSION !== "undefined" ? OD_VERSION : "")) + " · " + L3("terminal ativo (Alt+T)", "terminal ready (Alt+T)", "terminal listo (Alt+T)"));
}

/* ---------- utilidades de sistema ---------- */
const vol = () => ODFS.main;
const lc = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function appFind(q){
  q = lc(q); if(!q) return null;
  let a = APPS.find(a => lc(a.id) === q || lc(a.name) === q); if(a) return a;
  const m = APPS.filter(a => lc(a.id).startsWith(q) || lc(a.name).startsWith(q) || lc(a.name).includes(q));
  if(m.length === 1) return m[0]; if(m.length > 1) throw new Error(L3("ambíguo: ", "ambiguous: ", "ambiguo: ") + m.map(a => a.id).join(", ")); return null;
}
const needApp = q => { const a = appFind(q); if(!a) throw new Error(L3("app não encontrado: ", "app not found: ", "app no encontrada: ") + q); return a; };
const state = id => { const f = frames[id]; return !f ? "closed" : f.susp ? "susp" : st.active === id ? "active" : "bg"; };
const bool = v => /^(1|on|true|sim|yes|si|s|y)$/i.test(String(v));
function resolve(path, from){
  let id = from || cwd; const parts = String(path || "").split("/");
  if(path && path[0] === "/") id = "root";
  for(const p of parts){
    if(!p || p === ".") continue; if(p === "~"){ id = "root"; continue; }
    if(p === ".."){ const n = vol().node(id); id = n && n.p ? n.p : "root"; continue; }
    const kids = vol().children(id), q = lc(p), n = kids.find(k => lc(k.n) === q) || (kids.filter(k => lc(k.n).startsWith(q)).length === 1 ? kids.filter(k => lc(k.n).startsWith(q))[0] : null);
    if(!n) throw new Error(L3("não existe: ", "no such file: ", "no existe: ") + path); id = n.id;
  }
  return vol().node(id);
}
const pwd = id => vol().path(id || cwd).map(n => n.id === "root" ? "" : n.n).join("/") || "/";
function download(blob, name){ const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
const fileArg = (args, i) => { if(!args[i]) throw new Error(L3("faltou o nome", "missing name", "falta el nombre")); return resolve(args[i]); };
function setPref(k, v){ prefs[k] = v; savePrefs(); }
function jsonVal(s){ try{ return JSON.parse(s); }catch(e){ return /^(on|true)$/i.test(s) ? true : /^(off|false)$/i.test(s) ? false : s; } }
function table(rows){ const w = []; rows.forEach(r => r.forEach((c, i) => w[i] = Math.max(w[i] || 0, String(c).length))); return rows.map(r => r.map((c, i) => i === r.length - 1 ? c : String(c).padEnd(w[i] + 2)).join("")).join("\n"); }

const unq = t => { t = String(t || "").trim(); return /^(".*"|\'.*\')$/s.test(t) ? t.slice(1, -1) : t; };
function nameText(raw){ raw = String(raw || "").trim(); const m = /^(?:"([^"]*)"|'([^']*)'|(\S+))\s*([\s\S]*)$/.exec(raw); return m ? [m[1] ?? m[2] ?? m[3], m[4]] : ["", ""]; }
/* ---------- comandos ---------- */
const C = {}; const cat = {};
const RAW = new Set(["js", "echo", "app-eval", "send", "write", "append"]);
function def(name, group, help, fn, alias){ C[name] = {g:group, h:help, f:fn, raw:RAW.has(name)}; (alias || []).forEach(a => C[a] = C[name]); (cat[group] = cat[group] || []).push(name); }
const GROUPS = {sys:["Sistema", "System", "Sistema"], app:["Apps e abas", "Apps and tabs", "Apps y pestañas"], look:["Aparência", "Look", "Apariencia"], fs:["Arquivos", "Files", "Archivos"], dev:["Registro e avançado", "Log and advanced", "Registro y avanzado"], term:["Terminal", "Terminal", "Terminal"]};

/* terminal */
def("help", "term", ["help [comando] — lista os comandos", "help [command] — list commands", "help [comando] — lista los comandos"], a => {
  if(a[0]){ const c = C[a[0]]; if(!c) throw new Error("?" + a[0]); return L3(c.h[0], c.h[1], c.h[2]); }
  const ln = []; for(const g in GROUPS){ ln.push("\n" + GROUPS[g][L3(0, 1, 2)].toUpperCase()); (cat[g] || []).forEach(n => ln.push("  " + L3(C[n].h[0], C[n].h[1], C[n].h[2]))); }
  return ln.join("\n").trim() + "\n\n" + L3("Dicas: Tab completa · ↑↓ histórico · a; b encadeia · aspas para espaços · alias x=\"comando\" · Esc fecha.", "Tips: Tab completes · ↑↓ history · a; b chains · quotes for spaces · alias x=\"command\" · Esc closes.", "Consejos: Tab completa · ↑↓ historial · a; b encadena · comillas para espacios · alias x=\"comando\" · Esc cierra.");
}, ["?", "man"]);
def("clear", "term", ["clear — limpa a tela", "clear — clear the screen", "clear — limpia la pantalla"], () => { outEl.innerHTML = ""; }, ["cls"]);
def("history", "term", ["history — comandos usados", "history — used commands", "history — comandos usados"], () => HIST.map((h, i) => (i + 1) + "  " + h).join("\n"));
def("alias", "term", ["alias nome=\"comandos\" — cria atalho (só nesta sessão; use um .sh para guardar)", "alias name=\"commands\" — shortcut (this session only; use a .sh file to keep)", "alias nombre=\"comandos\" — atajo (solo esta sesión; usa un .sh para guardar)"], a => {
  if(!a.length) return Object.entries(ALIAS).map(([k, v]) => k + "=\"" + v + "\"").join("\n") || "—";
  const j = a.join(" "), m = /^([^=\s]+)=(.*)$/.exec(j); if(!m) throw new Error("alias nome=\"comando\""); ALIAS[m[1]] = m[2].replace(/^["']|["']$/g, ""); return "ok";
});
def("unalias", "term", ["unalias nome — remove atalho", "unalias name — remove shortcut", "unalias nombre — quita atajo"], a => { delete ALIAS[a[0]]; return "ok"; });
def("echo", "term", ["echo texto", "echo text", "echo texto"], a => a.join(" "));
def("source", "term", ["source arquivo.sh — roda os comandos de um arquivo do disco (um por linha, # comenta)", "source file.sh — run the commands in a disk file (one per line, # comments)", "source archivo.sh — ejecuta los comandos de un archivo del disco (uno por línea, # comenta)"], async a => {
  const n = fileArg(a, 0); const txt = await vol().readText(n.id); for(const ln of txt.split(/\r?\n/)){ const s = ln.trim(); if(s && s[0] !== "#") await run(s, true); } return "";
}, ["sh"]);
def("sleep", "term", ["sleep segundos", "sleep seconds", "sleep segundos"], a => new Promise(r => setTimeout(r, Math.min(60, +a[0] || 1) * 1000)));

/* sistema */
def("version", "sys", ["version — versão do OnlineDesktop", "version — OnlineDesktop version", "version — versión de OnlineDesktop"], () => "OnlineDesktop " + (typeof OD_VERSION !== "undefined" ? OD_VERSION : "?") + "  ·  " + L3("armazenamento", "storage", "almacenamiento") + ": " + ODStore.mode, ["ver", "about"]);
def("date", "sys", ["date — data e hora", "date — date and time", "date — fecha y hora"], () => new Date().toLocaleString(prefs.lang));
if(!OSMODE) def("save", "sys", ["save — salva o .odisk agora", "save — save the .odisk now", "save — guarda el .odisk ahora"], async () => { const ok = await ODLock.save({manual:true}); return ok === false ? Promise.reject(new Error(L3("não salvou", "not saved", "no se guardó"))) : L3("salvo", "saved", "guardado"); });
if(!OSMODE) def("lock", "sys", ["lock — bloqueia (pede a senha)", "lock — lock (asks the password)", "lock — bloquea (pide la contraseña)"], () => { ODLock.lock(); return ""; });
def("exit", "sys", ["exit — salva (se preciso) e sai", "exit — save (if needed) and leave", "exit — guarda (si hace falta) y sale"], () => { ODLock.exit(); return ""; }, ["quit", "logout"]);
def("reload", "sys", ["reload — recarrega o sistema", "reload — reload the system", "reload — recarga el sistema"], () => { ODLock.reload(); return ""; });
if(!OSMODE) def("disk", "sys", ["disk — estado do .odisk (arquivo, tamanho, salvamento)", "disk — .odisk status (file, size, saving)", "disk — estado del .odisk (archivo, tamaño, guardado)"], () => {
  const s = ODLock.session(), u = ODLock.stats(); if(!s) return L3("sem disco aberto", "no disk open", "sin disco abierto");
  return table([["file", s.fileName || "—"], ["status", ODLock.statusLine()], ["last save", s.last ? new Date(s.last).toLocaleTimeString() : "—"], ["files", u ? u.files : "?"], ["size", u ? fmtSize(u.bytes) : "?"], ["storage", ODStore.mode], ["dirty", ODLock.dirty ? ODLock.dirty() : "?"]]);
}, ["status"]);
def("stats", "sys", ["stats [reset] — tempo de uso", "stats [reset] — usage time", "stats [reset] — tiempo de uso"], a => { if(a[0] === "reset"){ ODStats.reset(); return "ok"; } ODStats.open(); return ""; });
def("manual", "sys", ["manual — abre o manual", "manual — open the manual", "manual — abre el manual"], () => { ODManual.open(0); return ""; });
def("tour", "sys", ["tour — mostra o passeio de boas-vindas", "tour — show the welcome tour", "tour — muestra el paseo de bienvenida"], () => { emit("info", "sys", "tour"); return L3("o passeio aparece na tela de entrada (Primeira vez?)", "the tour is on the entry screen (First time?)", "el paseo está en la pantalla de entrada (¿Primera vez?)"); });
def("profile", "sys", ["profile — abre o perfil", "profile — open the profile", "profile — abre el perfil"], () => { run_act("profile"); return ""; });
if(!OSMODE) def("backup", "sys", ["backup — painel do disco/backup", "backup — disk/backup panel", "backup — panel del disco/backup"], () => { ODLock.panel(); return ""; });
def("notices", "sys", ["notices [clear|read] — notificações do sino", "notices [clear|read] — bell notifications", "notices [clear|read] — notificaciones de la campana"], a => {
  if(a[0] === "clear"){ st.notices = []; saveState(); renderBell(); return "ok"; } if(a[0] === "read"){ st.notices.forEach(n => n.read = true); saveState(); renderBell(); return "ok"; }
  return st.notices.map(n => (n.read ? " " : "•") + " " + new Date(n.at).toLocaleString(prefs.lang) + "  " + n.title + (n.text ? " — " + n.text : "")).join("\n") || "—";
}, ["bell"]);
def("toast", "sys", ["toast texto — mostra um aviso na tela", "toast text — show an on-screen notice", "toast texto — muestra un aviso en pantalla"], a => { toast(a.join(" ") || "ok", "", "ok"); return ""; });
def("notify", "sys", ["notify título [texto] — manda para o sino", "notify title [text] — send to the bell", "notify título [texto] — envía a la campana"], a => { addNotice({kind:"info", title:a[0] || "—", text:a.slice(1).join(" ")}); return "ok"; });
def("dnd", "sys", ["dnd on|off — não perturbe", "dnd on|off — do not disturb", "dnd on|off — no molestar"], a => { if(a[0]) setPref("dnd", bool(a[0])); return "dnd: " + (prefs.dnd ? "on" : "off"); });
def("sound", "sys", ["sound on|off — sons do sistema", "sound on|off — system sounds", "sound on|off — sonidos del sistema"], a => { if(a[0]) setPref("sound", bool(a[0])); return "sound: " + (prefs.sound === false ? "off" : "on"); });
def("net", "sys", ["net — está online?", "net — online?", "net — ¿en línea?"], () => navigator.onLine ? "online" : "offline");
def("mem", "sys", ["mem — memória usada pelo navegador (Chromium)", "mem — browser memory used (Chromium)", "mem — memoria usada por el navegador (Chromium)"], () => { const m = performance.memory; return m ? fmtSize(m.usedJSHeapSize) + " / " + fmtSize(m.jsHeapSizeLimit) : L3("o navegador não informa", "the browser doesn't report it", "el navegador no lo informa"); });

/* apps e abas */
def("apps", "app", ["apps — lista os apps e o estado de cada um", "apps — list apps and their state", "apps — lista las apps y su estado"], () => table(APPS.map(a => [a.id, a.name, a.external ? "link" : state(a.id), a.custom ? "custom" : a.group])), ["ls-apps"]);
def("open", "app", ["open <app> — abre/ativa um app", "open <app> — open/activate an app", "open <app> — abre/activa una app"], a => { const p = needApp(a.join(" ")); openApp(p.id); return p.name; }, ["start"]);
def("go", "app", ["go <app|home> — vai para uma aba", "go <app|home> — switch to a tab", "go <app|home> — va a una pestaña"], a => { if(!a[0] || a[0] === "home"){ activate("home"); return ""; } const p = needApp(a[0]); if(!frames[p.id]) openApp(p.id); else activate(p.id); return p.name; });
def("home", "app", ["home — vai para o Início", "home — go Home", "home — ir al Inicio"], () => { activate("home"); return ""; });
def("close", "app", ["close <app|all> — fecha uma aba (ou todas)", "close <app|all> — close a tab (or all)", "close <app|all> — cierra una pestaña (o todas)"], a => {
  if(a[0] === "all"){ const n = st.tabs.slice(); n.forEach(closeTab); return n.length + " ✓"; }
  const p = needApp(a[0]); if(!frames[p.id]) throw new Error(L3("não está aberto", "not open", "no está abierta")); closeTab(p.id); return p.name;
}, ["kill"]);
def("tabs", "app", ["tabs — abas abertas, na ordem", "tabs — open tabs, in order", "tabs — pestañas abiertas, en orden"], () => st.tabs.map((id, i) => (i + 1) + (st.active === id ? "*" : " ") + " " + id + "  " + state(id)).join("\n") || "—");
def("ps", "app", ["ps — processos (apps abertos), estado e há quanto tempo", "ps — processes (open apps), state and age", "ps — procesos (apps abiertas), estado y tiempo"], () => {
  const rows = st.tabs.map(id => [id, state(id), frames[id] && frames[id].t0 ? Math.round((Date.now() - frames[id].t0) / 1000) + "s" : "", appById(id) ? appById(id).name : ""]); return rows.length ? table([["ID", "STATE", "AGE", "NAME"]].concat(rows)) : "—";
}, ["top", "tasks"]);
def("suspend", "app", ["suspend <app> — hiberna o app (libera memória)", "suspend <app> — hibernate the app (frees memory)", "suspend <app> — hiberna la app (libera memoria)"], a => { const p = needApp(a[0]); if(!frames[p.id]) throw new Error(L3("não está aberto", "not open", "no está abierta")); if(st.active === p.id) throw new Error(L3("é a aba ativa", "it's the active tab", "es la pestaña activa")); ODSys.suspend(p.id); return p.id + " zzz"; });
def("wake", "app", ["wake <app> — acorda um app hibernado", "wake <app> — wake a hibernated app", "wake <app> — despierta una app hibernada"], a => { const p = needApp(a[0]); ODSys.wake(p.id); return p.id + " ✓"; });
def("refresh", "app", ["refresh <app> — recarrega o app", "refresh <app> — reload the app", "refresh <app> — recarga la app"], a => { const p = needApp(a[0] || st.active); const f = frames[p.id]; if(!f) throw new Error(L3("não está aberto", "not open", "no está abierta")); f.iframe.src = p.url; return p.id + " ↻"; });
def("tasks", "app", ["tasks — abre o gerenciador de tarefas", "tasks — open the task manager", "tasks — abre el administrador de tareas"], () => { ODSys.run("tasks"); return ""; }, ["taskmgr"]);
def("immerse", "app", ["immerse — alterna a imersão do app ativo", "immerse — toggle immersion of the active app", "immerse — alterna la inmersión de la app activa"], () => { run_act("immersion"); return ""; });
def("app", "app", ["app add <nome> <url> [window] | app rm <id> — apps próprios", "app add <name> <url> [window] | app rm <id> — your own apps", "app add <nombre> <url> [window] | app rm <id> — apps propias"], a => {
  if(a[0] === "add"){ let url = a[2] || ""; if(!url) throw new Error("app add <nome> <url>"); if(!/^https?:\/\//i.test(url)) url = "https://" + url;
    const ua = {id:"u-" + Math.random().toString(36).slice(2, 8), name:(a[1] || "App").slice(0, 40), url, color:"#7C5CFF", mode:a[3] === "window" ? "window" : "frame", icon:"", iconUrl:"", iconOk:false};
    st.userApps = st.userApps || []; st.userApps.push(ua); ODApps.load(); saveState(); renderAll(); return ua.id; }
  if(a[0] === "rm"){ const p = needApp(a[1]); if(!p.custom) throw new Error(L3("só apps próprios", "custom apps only", "solo apps propias")); if(frames[p.id]) closeTab(p.id); st.userApps = (st.userApps || []).filter(u => u.id !== p.id); const i = APPS.findIndex(x => x.id === p.id); if(i >= 0) APPS.splice(i, 1); saveState(); renderAll(); return "ok"; }
  return "app add <nome> <url> [window] | app rm <id>";
});

/* aparência */
def("theme", "look", ["theme [id] — troca o tema (sem id: lista)", "theme [id] — change the theme (no id: list)", "theme [id] — cambia el tema (sin id: lista)"], a => {
  if(!a[0]) return SKINS.map(s => (prefs.skin === s.id ? "* " : "  ") + s.id + (s.lock && !owns(s.lock) ? "  (🔒)" : "")).join("\n");
  const s = SKINS.find(k => lc(k.id) === lc(a[0]) || lc(k.name) === lc(a[0])); if(!s) throw new Error("?" + a[0]); if(s.lock && !owns(s.lock)) throw new Error(L3("tema bloqueado", "theme locked", "tema bloqueado"));
  prefs.skin = s.id; savePrefs(); applySkin(); sendPrefs(); if(st.active === "home") renderHome(); return s.id; }, ["skin"]);
def("mode", "look", ["mode light|dark|auto — claro/escuro", "mode light|dark|auto — light/dark", "mode light|dark|auto — claro/oscuro"], a => { if(a[0]){ const m = ({claro:"light", escuro:"dark", oscuro:"dark", automatico:"auto"})[lc(a[0])] || a[0]; if(!["light", "dark", "auto"].includes(m)) throw new Error("light|dark|auto"); prefs.mode = m; savePrefs(); applySkin(); sendPrefs(true); } return "mode: " + prefs.mode; });
def("lang", "look", ["lang pt-BR|en|es — idioma", "lang pt-BR|en|es — language", "lang pt-BR|en|es — idioma"], a => { if(a[0]){ const l = ({pt:"pt-BR", "pt-br":"pt-BR", en:"en", es:"es"})[lc(a[0])]; if(!l) throw new Error("pt-BR|en|es"); setLang(l); } return "lang: " + prefs.lang; });
def("radio", "app", ["radio [play|pause|next|prev|<estação>|vol N|mini on|off|status] — Rádio de bolso", "radio [play|pause|next|prev|<station>|vol N|mini on|off|status] — pocket Radio", "radio [play|pause|next|prev|<emisora>|vol N|mini on|off|status] — Radio de bolsillo"], a => {
  const R = window.ODRadio; if(!R) throw new Error("radio?"); const c = lc(a[0] || "status");
  if(c === "play" || c === "on"){ R.play(); } else if(c === "pause" || c === "off" || c === "stop"){ R.pause(); } else if(c === "next"){ R.next(); } else if(c === "prev"){ R.prev(); }
  else if(c === "vol"){ R.setVol(Math.max(0, Math.min(100, +a[1] || 0)) / 100); }
  else if(c === "mini"){ R.setMini(a[1] ? bool(a[1]) : !R.state().mini); }
  else if(c !== "status"){ const s = R.STATIONS.find(x => lc(x.id) === c || lc(R.nameOf(x)).includes(c)); if(!s) throw new Error("?" + a[0] + " (" + R.STATIONS.map(x => x.id).join(", ") + ")"); R.tune(s.id); if(!R.state().playing) R.play(); }
  const s = R.state(); return (s.playing ? "▶ " : "⏸ ") + s.station.mhz + " MHz — " + s.name + " · vol " + Math.round(s.vol * 100) + (s.mini ? " · mini" : ""); });
def("pet", "app", ["pet [on|off|oi|dormir|acordar|nome X|status] — seu bichinho", "pet [on|off|hi|nap|wake|name X|status] — your little creature", "pet [on|off|hi|nap|wake|name X|status] — tu bichito"], a => {
  const P = window.ODPet; if(!P || !P.data()) throw new Error("pet?"); const c = lc(a[0] || "status");
  if(c === "on") P.show(); else if(c === "off") P.hide(); else if(["hi", "oi", "hola"].includes(c)) P.say("happy", "✨"); else if(["nap", "dormir", "sleep"].includes(c)) P.nap(); else if(["wake", "acordar"].includes(c)) P.wake();
  else if(c === "name" || c === "nome" || c === "nombre"){ P.rename(a.slice(1).join(" ")); }
  const d = P.data(); return d.name + " · " + L3("dias juntos", "days together", "días juntos") + ": " + P.bondDays() + " · " + L3("presentes", "gifts", "regalos") + ": " + d.gifts.length + "/" + P.items.length + (d.on ? "" : " (off)"); });
def("lite", "look", ["lite on|off — Modo leve (economiza memória)", "lite on|off — Light mode (saves memory)", "lite on|off — Modo ligero (ahorra memoria)"], a => { if(a[0]) ODLite.set(bool(a[0])); return "lite: " + (ODLite.on() ? "on" : "off"); });
def("zoom", "look", ["zoom 80..140 — tamanho da interface (%)", "zoom 80..140 — interface size (%)", "zoom 80..140 — tamaño de la interfaz (%)"], a => { if(a[0]){ setPref("zoom", Math.max(70, Math.min(150, +a[0] || 100))); if(window.ODSys) ODSys.applyA11y(); } return "zoom: " + (prefs.zoom || 100); });
def("a11y", "look", ["a11y rm|hc on|off — menos movimento / alto contraste", "a11y rm|hc on|off — reduced motion / high contrast", "a11y rm|hc on|off — menos movimiento / alto contraste"], a => { if(a[0] && a[1]){ if(!["rm", "hc"].includes(a[0])) throw new Error("rm|hc"); setPref(a[0], bool(a[1])); ODSys.applyA11y(); } return "rm: " + !!prefs.rm + "  hc: " + !!prefs.hc; });
def("glass", "look", ["glass A B — vidro sobre o papel de parede (30–100 / 0–100)", "glass A B — glass over the wallpaper (30–100 / 0–100)", "glass A B — cristal sobre el fondo (30–100 / 0–100)"], a => { if(a[0] !== undefined){ setPref("glassA", Math.max(30, Math.min(100, +a[0]))); if(a[1] !== undefined) setPref("glassB", Math.max(0, Math.min(100, +a[1]))); ODWall.glass(); } return "glass: " + (prefs.glassA ?? "—") + " / " + (prefs.glassB ?? "—"); });
def("wall", "look", ["wall set <arquivo> | wall clear — papel de parede (imagem/vídeo do disco)", "wall set <file> | wall clear — wallpaper (image/video from the disk)", "wall set <archivo> | wall clear — fondo (imagen/vídeo del disco)"], a => {
  if(a[0] === "clear"){ ODWall.run("wall-clear", {}); return "ok"; }
  if(a[0] === "set"){ const n = resolve(a[1]); if(n.d) throw new Error("?"); ODWall.run("wall-set", {id:n.id}); return n.n; }
  return prefs.wallFile && vol().node(prefs.wallFile) ? vol().node(prefs.wallFile).n : L3("nenhum (usando o do tema)", "none (using the theme's)", "ninguno (usando el del tema)"); }, ["wallpaper"]);
def("fx", "look", ["fx [id on|off] — efeitos de tela", "fx [id on|off] — screen effects", "fx [id on|off] — efectos de pantalla"], a => {
  const fxs = ITEMS.filter(i => i.kind === "effect"); if(!a[0]) return fxs.map(i => (st.equip.effects[i.id] ? "* " : "  ") + i.id + (owns(i.id) ? "" : "  (🔒)")).join("\n");
  const it = fxs.find(i => i.id === a[0] || i.id === "fx-" + a[0]); if(!it) throw new Error("?" + a[0]); if(!owns(it.id)) throw new Error(L3("bloqueado", "locked", "bloqueado"));
  st.equip.effects[it.id] = a[1] === undefined ? !st.equip.effects[it.id] : bool(a[1]); saveState(); fxVisible(); return it.id + ": " + !!st.equip.effects[it.id]; });
def("idle", "look", ["idle <min|0> — tempo para a tela de descanso (0 desliga)", "idle <min|0> — time before the screensaver (0 = off)", "idle <min|0> — tiempo para el salvapantallas (0 = off)"], a => { if(a[0] !== undefined) setPref("idleMin", Math.max(0, +a[0] || 0)); return "idle: " + (prefs.idleMin === undefined ? 5 : prefs.idleMin) + " min"; });
def("screensaver", "look", ["screensaver — liga a tela de descanso agora", "screensaver — start the screensaver now", "screensaver — inicia el salvapantallas ahora"], () => { setTimeout(() => ODAqua.start(), 250); return ""; }, ["aquarium", "descanso"]);
def("appearance", "look", ["appearance — abre os ajustes de aparência", "appearance — open appearance settings", "appearance — abre los ajustes de apariencia"], () => { openAppearance(); return ""; });
def("palette", "look", ["palette — abre a busca (Alt+K)", "palette — open search (Alt+K)", "palette — abre la búsqueda (Alt+K)"], () => { openPalette(); return ""; }, ["search"]);

/* configurações genéricas */
def("get", "sys", ["get [chave] — lê preferências (sem chave: todas)", "get [key] — read preferences (no key: all)", "get [clave] — lee preferencias (sin clave: todas)"], a => a[0] ? fmt(prefs[a[0]]) : Object.entries(prefs).map(([k, v]) => k + " = " + fmt(v)).join("\n"), ["prefs"]);
def("set", "sys", ["set <chave> <valor> — muda qualquer preferência (valor em JSON, on/off)", "set <key> <value> — change any preference (JSON value, on/off)", "set <clave> <valor> — cambia cualquier preferencia (valor JSON, on/off)"], a => {
  if(!a[0] || a[1] === undefined) throw new Error("set <chave> <valor>"); const v = jsonVal(a.slice(1).join(" ")); setPref(a[0], v);
  applySkin(); sendPrefs(true); try{ ODSys.applyA11y(); }catch(e){} if(window.ODLite) (prefs.lite ? ODLite.apply() : 0); return a[0] + " = " + fmt(v); });
def("unset", "sys", ["unset <chave> — apaga uma preferência (volta ao padrão)", "unset <key> — delete a preference (back to default)", "unset <clave> — borra una preferencia (vuelve al valor por defecto)"], a => { delete prefs[a[0]]; savePrefs(); applySkin(); sendPrefs(true); return "ok"; });
def("state", "dev", ["state [chave] — estado do sistema (perfil, abas, itens…)", "state [key] — system state (profile, tabs, items…)", "state [clave] — estado del sistema (perfil, pestañas, ítems…)"], a => a[0] ? fmt(st[a[0]]) : Object.keys(st).join(", "));

/* arquivos */
const need = () => { if(!ODFS.main) throw new Error("sem disco / no disk"); return vol(); };
def("pwd", "fs", ["pwd — pasta atual", "pwd — current folder", "pwd — carpeta actual"], () => pwd());
def("cd", "fs", ["cd <pasta> — entra numa pasta (.. sobe, / raiz)", "cd <folder> — enter a folder (.. up, / root)", "cd <carpeta> — entra en una carpeta (.. sube, / raíz)"], a => { const n = resolve(a[0] || "/"); if(!n.d) throw new Error(L3("não é pasta", "not a folder", "no es carpeta")); cwd = n.id; ps(); return ""; });
def("ls", "fs", ["ls [pasta] — lista (-l detalhes)", "ls [folder] — list (-l details)", "ls [carpeta] — lista (-l detalles)"], a => {
  const long = a.includes("-l"), p = a.filter(x => x[0] !== "-")[0], n = p ? resolve(p) : vol().node(cwd); if(!n.d) return n.n;
  const k = vol().children(n.id).sort((x, y) => (y.d ? 1 : 0) - (x.d ? 1 : 0) || x.n.localeCompare(y.n));
  if(!k.length) return L3("(vazia)", "(empty)", "(vacía)"); return long ? table(k.map(c => [c.d ? "d" : "-", c.d ? vol().count(c.id) + " it" : fmtSize(c.s || 0), new Date(c.t).toLocaleDateString(prefs.lang), c.n + (c.d ? "/" : "")])) : k.map(c => c.n + (c.d ? "/" : "")).join("\n"); }, ["dir", "ll"]);
def("tree", "fs", ["tree [pasta] — árvore", "tree [folder] — tree", "tree [carpeta] — árbol"], a => { const out = [], walk = (id, pre, d) => { if(d > 6) return; const k = vol().children(id).sort((x, y) => (y.d ? 1 : 0) - (x.d ? 1 : 0) || x.n.localeCompare(y.n)); k.forEach((c, i) => { out.push(pre + (i === k.length - 1 ? "└ " : "├ ") + c.n + (c.d ? "/" : "")); if(c.d) walk(c.id, pre + (i === k.length - 1 ? "  " : "│ "), d + 1); }); }; const n = a[0] ? resolve(a[0]) : vol().node(cwd); out.push(n.id === "root" ? "/" : n.n); walk(n.id, "", 0); return out.join("\n"); });
def("cat", "fs", ["cat <arquivo> — mostra um arquivo de texto", "cat <file> — show a text file", "cat <archivo> — muestra un archivo de texto"], async a => { const n = fileArg(a, 0); if(n.d) throw new Error(L3("é pasta", "is a folder", "es carpeta")); if((n.s || 0) > 400000) throw new Error(L3("grande demais para o terminal (use download)", "too big for the terminal (use download)", "demasiado grande para el terminal (usa download)")); return await vol().readText(n.id); }, ["type"]);
def("mkdir", "fs", ["mkdir <nome> — cria pasta", "mkdir <name> — create folder", "mkdir <nombre> — crea carpeta"], a => { need(); if(!a[0]) throw new Error("mkdir <nome>"); return vol().mkdir(cwd, a.join(" ")).n + "/"; });
def("write", "fs", ["write <arquivo> <texto> — cria/substitui um arquivo (>> acrescenta: append)", "write <file> <text> — create/replace a file (append for adding)", "write <archivo> <texto> — crea/reemplaza un archivo (append para añadir)"], async a => {
  need(); const [nm, rest] = nameText(a[0]); if(!nm) throw new Error("write <arquivo> <texto>"); const txt = unq(rest).replace(/\\n/g, "\n"); let ex = null; try{ ex = resolve(nm); }catch(e){}
  if(ex && !ex.d){ await vol().update(ex.id, txt); return ex.n + " ✓"; } return (await vol().write(cwd, nm, txt)).n + " ✓"; }, ["touch"]);
def("append", "fs", ["append <arquivo> <texto> — acrescenta uma linha", "append <file> <text> — append a line", "append <archivo> <texto> — añade una línea"], async a => {
  need(); const [nm, rest] = nameText(a[0]); if(!nm) throw new Error("append <arquivo> <texto>"); const txt = unq(rest).replace(/\\n/g, "\n"); let ex = null; try{ ex = resolve(nm); }catch(e){}
  if(ex && !ex.d){ const old = await vol().readText(ex.id); await vol().update(ex.id, old + (old && !old.endsWith("\n") ? "\n" : "") + txt + "\n"); return ex.n + " ✓"; } return (await vol().write(cwd, nm, txt + "\n")).n + " ✓"; });
def("mv", "fs", ["mv <origem> <destino|novo nome> — move ou renomeia", "mv <src> <dest|new name> — move or rename", "mv <origen> <destino|nuevo nombre> — mueve o renombra"], a => {
  need(); const n = fileArg(a, 0); if(!a[1]) throw new Error("mv <origem> <destino>"); let d = null; try{ d = resolve(a[1]); }catch(e){}
  if(d && d.d && d.id !== n.id){ vol().move([n.id], d.id); return n.n + " → " + pwd(d.id); } vol().rename(n.id, a[1]); return "→ " + a[1]; }, ["rename"]);
def("cp", "fs", ["cp <origem> <pasta> — copia", "cp <src> <folder> — copy", "cp <origen> <carpeta> — copia"], async a => { need(); const n = fileArg(a, 0), d = a[1] ? resolve(a[1]) : vol().node(cwd); if(!d.d) throw new Error(L3("destino precisa ser pasta", "destination must be a folder", "el destino debe ser carpeta")); await vol().copyFrom(vol(), n.id, d.id); return "ok"; });
def("rm", "fs", ["rm <item> — manda para a lixeira (rm -f apaga de vez)", "rm <item> — move to trash (rm -f deletes for good)", "rm <ítem> — manda a la papelera (rm -f borra para siempre)"], a => { need(); const f = a.includes("-f"), n = fileArg(a.filter(x => x !== "-f"), 0); if(f) vol().purge([n.id]); else vol().toTrash([n.id]); return n.n + (f ? " ✗" : " → " + L3("lixeira", "trash", "papelera")); }, ["del"]);
def("trash", "fs", ["trash [restore <nome>|empty] — lixeira", "trash [restore <name>|empty] — trash", "trash [restore <nombre>|empty] — papelera"], a => {
  need(); if(a[0] === "empty"){ const n = vol().trash().length; vol().emptyTrash(); return n + " ✗"; }
  if(a[0] === "restore"){ const q = lc(a.slice(1).join(" ")), m = vol().trash().filter(n => lc(n.n) === q || a[1] === "all"); if(!m.length) throw new Error("?"); vol().restore(m.map(n => n.id)); return m.length + " ✓"; }
  return vol().trash().map(n => n.n + (n.d ? "/" : "") + "  " + fmtSize(vol().size(n.id))).join("\n") || L3("(vazia)", "(empty)", "(vacía)"); });
def("find", "fs", ["find <texto> — procura arquivos pelo nome", "find <text> — search files by name", "find <texto> — busca archivos por nombre"], a => vol().search(a.join(" ")).map(n => pwd(n.id) + (n.d ? "/" : "")).join("\n") || "—", ["search-files"]);
def("du", "fs", ["du [item] — tamanho", "du [item] — size", "du [ítem] — tamaño"], a => { const n = a[0] ? resolve(a[0]) : vol().node(cwd); return fmtSize(vol().size(n.id)) + "  " + pwd(n.id); });
def("df", "fs", ["df — uso do disco por tipo", "df — disk usage by type", "df — uso del disco por tipo"], () => { const u = vol().usage(); return table([["total", fmtSize(u.bytes), u.files + " files"]].concat(Object.entries(u.by || {}).map(([k, v]) => [k, fmtSize(v), ""]))); });
def("fav", "fs", ["fav <item> [off] — favorita", "fav <item> [off] — favorite", "fav <ítem> [off] — favorita"], a => { need(); const n = fileArg(a, 0); vol().fav(n.id, a[1] !== "off"); return "ok"; });
def("download", "fs", ["download <item> — baixa para o seu computador (pasta vira .zip)", "download <item> — save to your computer (folder becomes .zip)", "download <ítem> — baja a tu computador (la carpeta se vuelve .zip)"], async a => { const n = fileArg(a, 0); if(n.d) download(await vol().zip(n.id), n.n + ".zip"); else download(await vol().blob(n.id), n.n); return n.n + " ⬇"; }, ["dl"]);
def("mounts", "fs", ["mounts — discos montados (.odisk de leitura)", "mounts — mounted disks (read-only .odisk)", "mounts — discos montados (.odisk de lectura)"], () => ODFS.mounts.map(v => v.name).join("\n") || "—");

/* avançado */
def("log", "dev", ["log [n|clear|err] — registro de eventos e erros", "log [n|clear|err] — event and error log", "log [n|clear|err] — registro de eventos y errores"], a => {
  if(a[0] === "clear"){ LOG.length = 0; outEl.innerHTML = ""; UN = 0; chipPaint(); return ""; }
  const src = a[0] === "err" ? LOG.filter(r => r.lvl === "err" || r.lvl === "warn") : LOG, n = +a[0] > 0 ? +a[0] : 40;
  src.slice(-n).forEach(paintLine); return ""; }, ["dmesg"]);
def("errors", "dev", ["errors — só erros e avisos", "errors — only errors and warnings", "errors — solo errores y avisos"], () => { const e = LOG.filter(r => r.lvl === "err" || r.lvl === "warn"); if(!e.length) return L3("nenhum erro 🎉", "no errors 🎉", "ningún error 🎉"); e.slice(-40).forEach(paintLine); return ""; }, ["err"]);
def("js", "dev", ["js <código> — roda JavaScript no sistema (acesso total: st, prefs, ODFS, APPS, frames…)", "js <code> — run JavaScript in the system (full access: st, prefs, ODFS, APPS, frames…)", "js <código> — ejecuta JavaScript en el sistema (acceso total: st, prefs, ODFS, APPS, frames…)"], async a => {
  const code = a[0] || ""; let v; try{ v = await (0, eval)("(async()=>(" + code + "))()"); }catch(e){ if(!(e instanceof SyntaxError)) throw e; v = await (0, eval)("(async()=>{" + code + "})()"); } return v === undefined ? "undefined" : fmt(v); }, ["eval"]);
def("app-eval", "dev", ["app-eval <app> <código> — roda JavaScript dentro de um app (do sistema)", "app-eval <app> <code> — run JavaScript inside an app (own apps)", "app-eval <app> <código> — ejecuta JavaScript dentro de una app (propias)"], async a => {
  const sp = (a[0] || "").match(/^(\S+)\s+([\s\S]*)$/) || []; a = [sp[1], sp[2]]; const p = needApp(a[0]), f = frames[p.id]; if(!f) throw new Error(L3("não está aberto", "not open", "no está abierta")); if(p.custom) throw new Error(L3("apps externos são isolados pelo navegador", "external apps are isolated by the browser", "las apps externas están aisladas por el navegador"));
  const v = await f.iframe.contentWindow.eval("(async()=>(" + a[1] + "))()"); return v === undefined ? "undefined" : fmt(v); });
def("send", "dev", ["send <app> <json> — manda uma mensagem (postMessage) para um app", "send <app> <json> — post a message to an app", "send <app> <json> — envía un mensaje (postMessage) a una app"], a => { const sp = (a[0] || "").match(/^(\S+)\s+([\s\S]*)$/) || []; const p = needApp(sp[1]), f = frames[p.id]; if(!f) throw new Error(L3("não está aberto", "not open", "no está abierta")); f.iframe.contentWindow.postMessage(JSON.parse(sp[2]), "*"); return "ok"; });
def("crash", "dev", ["crash — gera um erro de teste para ver no registro", "crash — raise a test error to see it in the log", "crash — genera un error de prueba para ver en el registro"], () => { setTimeout(() => { throw new Error("teste / test"); }, 0); return L3("erro de teste agendado", "test error queued", "error de prueba programado"); });

/* ---------- execução ---------- */
function split(line){
  const out = []; let cur = "", q = null, has = false;
  for(let i = 0; i < line.length; i++){ const c = line[i];
    if(q){ if(c === q) q = null; else if(c === "\\" && q === '"' && line[i + 1] === '"'){ cur += '"'; i++; } else cur += c; }
    else if(c === '"' || c === "'"){ q = c; has = true; }
    else if(/\s/.test(c)){ if(cur || has){ out.push(cur); cur = ""; has = false; } }
    else cur += c; }
  if(cur || has) out.push(cur); return out;
}
function chain(line){ const parts = []; let cur = "", q = null; for(const c of line){ if(q){ cur += c; if(c === q) q = null; } else if(c === '"' || c === "'"){ q = c; cur += c; } else if(c === ";"){ parts.push(cur); cur = ""; } else cur += c; } parts.push(cur); return parts.map(s => s.trim()).filter(Boolean); }
function run_act(act){ if(typeof window.run === "function") window.run(act); }
let depth = 0;
async function exec(one){
  let a = split(one); if(!a.length) return;
  if(ALIAS[a[0]] && (depth = (exec.d || 0) + 1) < 6){ exec.d = depth; try{ for(const p of chain(ALIAS[a[0]] + " " + one.trim().slice(a[0].length))) await exec(p); } finally{ exec.d = depth - 1; } return; }
  const c = C[a[0]]; if(!c) throw new Error(L3("comando desconhecido: ", "unknown command: ", "comando desconocido: ") + a[0] + "  — help");
  const raw = one.trim().replace(/^\S+\s*/, ""), r = await c.f(c.raw ? (raw ? [raw] : []) : a.slice(1)); if(r !== undefined && r !== "") say(r);
}
async function run(line, quiet){
  if(line === "!!") line = HIST[HIST.length - 1] || "";
  for(const one of chain(line)){
    inTerm = true;
    try{ await exec(one); }catch(e){ emit("err", "term", (one.split(" ")[0]) + ": " + (e && e.message || e)); }
    finally{ inTerm = false; }
  }
}

/* ---------- interface (roda dentro do app "Terminal") ---------- */
function ps(){ if(psEl) psEl.textContent = (st.profile && st.profile.name ? st.profile.name.toLowerCase().replace(/\s+/g, "") : "od") + "@od:" + pwd() + "$"; }
function mount(root){
  const doc = root.ownerDocument; view = root; root.innerHTML = `<div class="tm-out" role="log" aria-live="polite"></div><form class="tm-in"><span class="tm-ps"></span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="terminal"></form>`;
  outEl = root.querySelector(".tm-out"); inEl = root.querySelector("input"); psEl = root.querySelector(".tm-ps"); UN = 0; chipPaint(); hi = HIST.length;
  root.addEventListener("click", () => { if(!doc.getSelection().toString()) inEl.focus(); });
  root.querySelector("form").addEventListener("submit", async e => {
    e.preventDefault(); const v = inEl.value; inEl.value = ""; if(!v.trim()) return;
    if(HIST[HIST.length - 1] !== v) HIST.push(v); hi = HIST.length; say(psEl.textContent + " " + v, "cmd"); busy = true; await run(v); busy = false; ps(); outEl.scrollTop = outEl.scrollHeight; });
  inEl.addEventListener("keydown", e => {
    if(e.key === "ArrowUp"){ e.preventDefault(); if(hi > 0) inEl.value = HIST[--hi] || ""; }
    else if(e.key === "ArrowDown"){ e.preventDefault(); hi = Math.min(HIST.length, hi + 1); inEl.value = HIST[hi] || ""; }
    else if(e.key === "l" && e.ctrlKey){ e.preventDefault(); outEl.innerHTML = ""; }
    else if(e.key === "Tab"){ e.preventDefault(); complete(); }
    if(!e.altKey) e.stopPropagation(); });
  LOG.slice(-80).forEach(paintLine); say(L3("Digite help para ver os comandos. Tab completa, ↑↓ repetem.", "Type help to see the commands. Tab completes, ↑↓ repeat.", "Escribe help para ver los comandos. Tab completa, ↑↓ repiten."), "dim");
  ps(); setTimeout(() => inEl.focus(), 30);
}
function complete(){
  const v = inEl.value, parts = v.split(/\s+/), last = parts[parts.length - 1], first = parts.length === 1; let pool = [];
  try{
    if(first) pool = Object.keys(C).concat(Object.keys(ALIAS));
    else if(["open", "go", "close", "kill", "suspend", "wake", "refresh", "app-eval", "send"].includes(parts[0])) pool = APPS.map(a => a.id).concat(["home", "all"]);
    else if(["theme", "skin"].includes(parts[0])) pool = SKINS.map(s => s.id);
    else if(["lang"].includes(parts[0])) pool = ["pt-BR", "en", "es"];
    else if(["mode"].includes(parts[0])) pool = ["light", "dark", "auto"];
    else if(["lite", "dnd", "sound"].includes(parts[0])) pool = ["on", "off"];
    else if(["set", "get", "unset"].includes(parts[0])) pool = Object.keys(prefs);
    else if(["help", "man"].includes(parts[0])) pool = Object.keys(C);
    else { const i = last.lastIndexOf("/"), dirp = i >= 0 ? last.slice(0, i + 1) : "", dir = dirp ? resolve(dirp) : vol().node(cwd); pool = vol().children(dir.id).map(n => dirp + n.n + (n.d ? "/" : "")); }
  }catch(e){}
  const m = pool.filter(p => lc(p).startsWith(lc(last))); if(!m.length) return;
  if(m.length === 1){ parts[parts.length - 1] = /\s/.test(m[0]) ? '"' + m[0] + '"' : m[0]; inEl.value = parts.join(" ") + (m[0].endsWith("/") ? "" : " "); return; }
  let pre = m[0]; for(const s of m) while(!lc(s).startsWith(lc(pre))) pre = pre.slice(0, -1); if(pre.length > last.length){ parts[parts.length - 1] = pre; inEl.value = parts.join(" "); }
  say(m.slice(0, 60).join("   "), "dim");
}
let prevTab = "home";
function toggle(on){
  const here = st.active === "terminal"; on = on === undefined ? !here : on;
  if(on && !here){ prevTab = st.active || "home"; openApp("terminal"); }
  else if(!on && here){ activate(st.tabs.includes(prevTab) && prevTab !== "terminal" ? prevTab : "home"); }
}
function init(){
  if(chip) return; hook();
  chip = document.createElement("button"); chip.id = "term-chip"; chip.type = "button"; chip.hidden = true; chip.innerHTML = `⌨ <span>0</span>`; chip.title = L3("Há erros/avisos no terminal", "Errors/warnings in the terminal", "Hay errores/avisos en el terminal");
  chip.onclick = () => { toggle(true); };
  document.body.appendChild(chip);
  document.addEventListener("keydown", e => { if((e.ctrlKey && !e.altKey && !e.metaKey && (e.key === "`" || e.code === "Backquote")) ){ e.preventDefault(); toggle(); } }, true);
}
setTimeout(init, 900);
/* aviso diário: "chegou o cartão-postal de hoje" (desligue com: set postalNote off) */
setTimeout(() => { try{
  if(prefs.postalNote === false || !window.addNotice) return;
  const d = new Date(), k = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), j = JSON.parse(ODStore.getItem("postais:v1") || "null");
  if(j && j.cards && j.cards[k]) return;
  addNotice({key:"postal-" + k, kind:"info", app:"postais", title:L3("📮 Chegou o cartão-postal de hoje", "📮 Today's postcard has arrived", "📮 Llegó la postal de hoy"), text:L3("Veja como o dia ficou em aquarela.", "See how the day looks in watercolor.", "Mira cómo quedó el día en acuarela."), act:"postal-open", actLabel:L3("Abrir", "Open", "Abrir")});
}catch(e){} }, 5000);

window.ODTerm = {
  toggle, mount, open:() => toggle(true), run:l => run(l), log:LOG, emit,
  act(){ return ["terminal", L3("Terminal", "Terminal", "Terminal"), `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9l3 3-3 3M13 15h4"/></svg>`]; },
  runAct(act){ if(act === "terminal"){ toggle(true); return true; } if(act === "postal-open"){ openApp("postais"); return true; } return false; }
};
})();
