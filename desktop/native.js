/* OnlineDesktop — programas nativos dentro das abas (só no OnlineDesktop OS, com o compositor sway).
   Regras de ouro (pedidas pelo dono do projeto):
   - o programa SÓ abre em uma aba nova do OD;
   - ele fica preso ao retângulo da aba: não se move, não se solta, não minimiza; a única mudança de tamanho é a tela cheia do OD;
   - qualquer janela que apareça sem ter sido aberta pelo OD vira uma aba nova (nada fica solto na tela).
   Como: cada janela do programa é flutuante, sem borda, posicionada por IPC do sway no retângulo que o OD mede na aba.
   Aba inativa (ou OD mostrando menu/diálogo por cima) => as janelas vão para o espaço de trabalho escondido "od-hid". */
const fs = require("fs"), cp = require("child_process");
const swayipc = require("./swayipc");
const entries = require("./appentries");

const HID = "od-hid";
const TAB_RE = /^nat:(?:[A-Za-z0-9._+-]{1,170}|w\d{1,9})$/;
const KEYS = new Set(["meta", "fullscreen", "close", "next", "prev", "home", "tasks"]);
const num = (v, lo, hi) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null; };

function parentPid(pid) {
  try { const s = fs.readFileSync("/proc/" + pid + "/stat", "utf8"); const m = /\)\s+\S+\s+(\d+)/.exec(s); return m ? +m[1] : 0; } catch (e) { return 0; }
}
const defaultIsDesc = (pid, root) => { for (let i = 0, p = pid; p > 1 && i < 40; i++, p = parentPid(p)) if (p === root) return true; return false; };

function createNative(o) {
  const env = o.env || process.env, emit = o.emit || (() => {}), log = o.log || (() => {});
  const spawnFn = o.spawn || cp.spawn, isDesc = o.isDesc || defaultIsDesc, odPid = o.odPid || process.pid;
  const grace = o.grace || { noWin: 3000, launch: 20000, term: 4000, kill: 8000, tick: 400 };
  const sock = o.sock || env.SWAYSOCK || "";
  let ipc = null, up = false, od = null, active = null, seq = 0, ticker = null, closed = false;
  const tabs = new Map(), applied = new Map();     // aplicado: conId -> "ws|x,y,w,h"
  let catalog = null, catAt = 0, catLang = "";

  /* ---------- árvore do sway ---------- */
  function views(tree) {
    const out = [];
    (function walk(n, ws, outp) {
      if (!n || typeof n !== "object") return;
      if (n.type === "output") outp = n; if (n.type === "workspace") ws = n;
      const kids = (n.nodes || []).concat(n.floating_nodes || []);
      if (typeof n.pid === "number" && n.pid > 0 && !kids.length && (n.type === "con" || n.type === "floating_con")) out.push({ n, ws: ws && ws.name, out: outp && outp.name, outRect: outp && outp.rect });
      for (const k of kids) walk(k, ws, outp);
    })(tree, null, null);
    return out;
  }
  async function findOd() {
    const t = await ipc.tree(), v = views(t).find(x => x.n.pid === odPid);
    if (v) od = { id: v.n.id, ws: v.ws || "1", rect: v.n.rect, out: v.outRect }; return v;
  }
  const q = s => '"' + String(s).replace(/["\\]/g, "") + '"';
  const run = async cmd => { try { const r = await ipc.command(cmd); const bad = Array.isArray(r) && r.find(x => x && x.success === false); if (bad) log("cmd falhou", cmd, bad.error); return r; } catch (e) { log("cmd erro", cmd, e.message); return null; } };

  /* ---------- abas ---------- */
  const wantVisible = t => active === t.id && !!t.rect && t.state !== "ended";
  function tabOfWindow(c) {
    for (const t of tabs.values()) { if (t.wins.has(c.id)) return t; }
    for (const t of tabs.values()) { if (t.state === "ended") continue; if (t.rootPid && (c.pid === t.rootPid || isDesc(c.pid, t.rootPid))) return t; }
    const ids = [c.app_id, c.window_properties && c.window_properties.class, c.window_properties && c.window_properties.instance].filter(Boolean).map(s => String(s).toLowerCase());
    if (ids.length) for (const t of tabs.values()) { if (t.state === "ended") continue; if (t.match.some(m => ids.includes(m))) return t; }
    for (const t of tabs.values()) { if (t.state === "ended") continue; for (const w of t.wins.values()) if (w.pid === c.pid) return t; }
    return null;
  }
  function addWindow(t, c) {
    const first = !t.wins.size;
    t.wins.set(c.id, { id: c.id, pid: c.pid, appId: c.app_id || (c.window_properties && c.window_properties.class) || "", title: c.name || "", w: c.rect ? c.rect.width : 0, h: c.rect ? c.rect.height : 0 });
    if (first || !t.primary || !t.wins.has(t.primary)) t.primary = c.id;
    t.top = c.id; clearTimeout(t.noWinTimer); clearTimeout(t.launchTimer);
    if (t.state !== "running") { t.state = "running"; emit({ t: "state", tab: t.id, state: "running", title: c.name || "" }); }
    return first;
  }
  async function onNew(c) {
    if (!c) return;
    if (c.pid === odPid) {                                             // janelas do próprio OD: a primeira é a principal; as outras (avisos, seletor de arquivo) flutuam no centro
      if (!od) { od = { id: c.id, ws: "1", rect: c.rect, out: null }; try { await findOd(); } catch (e) {} return; }
      if (c.id !== od.id) await run(`[con_id=${c.id}] floating enable, move position center`);
      return;
    }
    if (od && c.id === od.id) return;
    let t = tabOfWindow(c);
    if (!t) {                                                          // janela que o OD não abriu: vira aba nova (nada fica solto)
      const id = "nat:w" + (++seq), nm = String(c.name || c.app_id || (c.window_properties && c.window_properties.class) || "Janela").slice(0, 80);
      t = newTab(id, { name: nm, match: [], rootPid: 0 }); t.orphan = true;
      emit({ t: "orphan", tab: id, name: nm, appId: String(c.app_id || "").slice(0, 80) });
    }
    addWindow(t, c);
    await hideOne(c.id);                                              // nasce escondida; apply() mostra no retângulo certo
    await apply();
  }
  function newTab(id, d) {
    const t = { id, name: d.name, entry: d.entry || null, rootPid: d.rootPid || 0, match: d.match || [], wins: new Map(), primary: 0, top: 0, rect: null, state: "launching", proc: null, closing: false, appFs: false, orphan: false };
    tabs.set(id, t); return t;
  }
  async function hideOne(id) { applied.set(id, HID); await run(`[con_id=${id}] floating enable, border none, move to workspace ${q(HID)}`); }
  async function apply() {
    if (!up || closed) return;
    if (!od) { try { await findOd(); } catch (e) {} }
    const ws = (od && od.ws) || "1";
    for (const t of tabs.values()) {
      for (const w of t.wins.values()) {
        if (t.appFs) { continue; }
        if (!wantVisible(t)) { if (applied.get(w.id) !== HID) await hideOne(w.id); continue; }
        const r = t.rect; let x = r.x, y = r.y, wd = r.w, ht = r.h;
        if (w.id !== t.primary) {                                      // diálogos do programa: mantêm o tamanho (cabendo na aba) e ficam centralizados nela
          wd = Math.min(w.w || r.w, r.w); ht = Math.min(w.h || r.h, r.h); x = r.x + Math.round((r.w - wd) / 2); y = r.y + Math.round((r.h - ht) / 2);
        }
        const key = ws + "|" + x + "," + y + "," + wd + "," + ht;
        if (applied.get(w.id) === key) continue;
        applied.set(w.id, key);
        await run(`[con_id=${w.id}] floating enable, border none, move to workspace ${q(ws)}, resize set width ${wd} px height ${ht} px, move absolute position ${x} px ${y} px`);
      }
    }
    await focusActive();
  }
  async function focusActive() {
    const t = active && tabs.get(active);
    if (t && wantVisible(t) && !t.appFs) { const f = t.wins.has(t.top) ? t.top : t.primary; if (f) await run(`[con_id=${f}] focus`); }
    else if (!t || !wantVisible(t)) { if (od) await run(`[con_id=${od.id}] focus`); }
  }
  /* o programa pode tentar se mexer sozinho (arrastar a barra do próprio programa, redimensionar): conferimos e devolvemos ao lugar */
  async function reconcile() {
    if (!up || closed) return;
    const t = active && tabs.get(active); if (!t || !wantVisible(t) || t.appFs) return;
    let tree; try { tree = await ipc.tree(); } catch (e) { return; }
    const vs = views(tree); let dirty = false;
    for (const w of t.wins.values()) {
      const v = vs.find(x => x.n.id === w.id); if (!v) continue;
      const r = v.n.rect, want = t.id === active && w.id === t.primary ? t.rect : null;
      w.w = r.width; w.h = r.height; w.title = v.n.name || w.title;
      if (want && (r.x !== want.x || r.y !== want.y || r.width !== want.w || r.height !== want.h || v.ws === HID || v.n.type !== "floating_con")) { applied.delete(w.id); dirty = true; }
      if (!want && w.id !== t.primary && v.ws === HID) { applied.delete(w.id); dirty = true; }
    }
    if (dirty) await apply();
  }

  /* ---------- eventos do sway ---------- */
  function onEvent(name, d) {
    if (closed) return;
    if (name === "window" && d && d.container) {
      const c = d.container;
      if (d.change === "new") { onNew(c).catch(() => {}); return; }
      if (d.change === "close") { onClose(c).catch(() => {}); return; }
      const t = [...tabs.values()].find(x => x.wins.has(c.id)); if (!t) return;
      if (d.change === "focus") { t.top = c.id; return; }
      if (d.change === "title") { const w = t.wins.get(c.id); if (w) { w.title = c.name || ""; if (c.id === t.primary) emit({ t: "title", tab: t.id, title: w.title }); } return; }
      if (d.change === "fullscreen_mode") {
        const on = (c.fullscreen_mode || 0) > 0;                       // o próprio programa pediu tela cheia (jogos, F11): respeitamos; quem sai dela é o programa ou o atalho do OD
        if (on !== t.appFs) { t.appFs = on; if (!on) { applied.delete(c.id); apply().catch(() => {}); } emit({ t: "appfs", tab: t.id, on }); }
        return;
      }
      if (d.change === "move" || d.change === "floating") { applied.delete(c.id); apply().catch(() => {}); }
      return;
    }
    if (name === "binding" && d && d.binding) {
      const m = /^nop od:([a-z]+)$/.exec(String(d.binding.command || "").trim());
      if (m && KEYS.has(m[1])) keyEvent(m[1]).catch(() => {});
    }
    if (name === "shutdown") { up = false; emit({ t: "lost" }); }
  }
  async function keyEvent(k) {
    const t = active && tabs.get(active);
    if (t && t.appFs && (k === "meta" || k === "home" || k === "fullscreen")) { for (const w of t.wins.values()) await run(`[con_id=${w.id}] fullscreen disable`); t.appFs = false; applied.clear(); }
    emit({ t: "key", k });
  }
  async function onClose(c) {
    applied.delete(c.id);
    for (const t of tabs.values()) if (t.wins.has(c.id)) {
      t.wins.delete(c.id);
      if (t.primary === c.id) { t.primary = t.wins.size ? [...t.wins.keys()][0] : 0; applied.clear(); }
      if (t.top === c.id) t.top = t.primary;
      if (!t.wins.size) endCheck(t);
      else apply().catch(() => {});
    }
  }
  function endCheck(t) {
    clearTimeout(t.noWinTimer);
    t.noWinTimer = setTimeout(() => {
      if (t.wins.size || t.state === "ended") return;
      const alive = t.proc && t.proc.exitCode === null && t.proc.signalCode === null && !t.exited;
      if (t.closing || !alive) return finish(t, t.closing ? "closed" : (t.crashed ? "crashed" : "closed"));
      t.state = "nowin"; emit({ t: "state", tab: t.id, state: "nowin" });
    }, grace.noWin);
  }
  function finish(t, reason) {
    if (t.state === "ended") return; t.state = "ended"; clearTimeout(t.noWinTimer); clearTimeout(t.launchTimer);
    if (active === t.id) active = null;
    if (!t.closing) emit({ t: "state", tab: t.id, state: "ended", reason });
    tabs.delete(t.id);
    apply().catch(() => {});
  }

  /* ---------- catálogo e abertura ---------- */
  function list(lang) {
    if (!catalog || catLang !== lang || Date.now() - catAt > 10000) { catalog = entries.scan({ env, lang, hideSystem: true }); catAt = Date.now(); catLang = lang; }
    return catalog;
  }
  function launch(entryId, lang) {
    if (!up) return { ok: false, error: "nosway" };
    const e = list(lang || catLang || "pt-BR").find(x => x.id === entryId); if (!e) return { ok: false, error: "unknown" };
    const id = "nat:" + e.id, cur = tabs.get(id);
    if (cur && cur.state !== "ended") return { ok: true, tab: id, already: true };
    const base = String(e.argv[0]).split("/").pop().toLowerCase();
    const t = newTab(id, { name: e.name, entry: e.id, match: [e.id.toLowerCase(), (e.wm || "").toLowerCase(), base].filter(Boolean) });
    const cenv = Object.assign({}, env);
    for (const k of Object.keys(cenv)) if (/^(ELECTRON_|CHROME_|NODE_OPTIONS$|OD_)/.test(k)) delete cenv[k];
    Object.assign(cenv, { XDG_SESSION_TYPE: "wayland", GDK_BACKEND: "wayland,x11", QT_QPA_PLATFORM: "wayland;xcb", MOZ_ENABLE_WAYLAND: "1", SDL_VIDEODRIVER: "wayland,x11" }, o.childEnv || {});
    let ch;
    try { ch = spawnFn(e.argv[0], e.argv.slice(1), { detached: true, stdio: "ignore", env: cenv, cwd: e.cwd && fs.existsSync(e.cwd) ? e.cwd : undefined }); }
    catch (err) { tabs.delete(id); return { ok: false, error: "spawn" }; }
    t.proc = ch; t.rootPid = ch.pid || 0;
    ch.on("error", () => { t.exited = true; t.crashed = true; if (!t.wins.size) finish(t, "failed"); });
    ch.on("exit", code => { t.exited = true; if (code && !t.wins.size) { t.crashed = true; finish(t, "crashed"); } else if (!t.wins.size && t.state === "launching") { /* lançador que se desdobra: esperamos a janela até o prazo */ } else if (!t.wins.size) endCheck(t); });
    ch.unref && ch.unref();
    t.launchTimer = setTimeout(() => { if (!t.wins.size && t.state === "launching") finish(t, "nowindow"); }, grace.launch);
    emit({ t: "state", tab: id, state: "launching" });
    return { ok: true, tab: id };
  }
  async function closeTab(id) {
    const t = tabs.get(id); if (!t) return true;
    t.closing = true;
    for (const w of t.wins.values()) await run(`[con_id=${w.id}] kill`);
    const pid = t.proc && t.proc.pid;
    const sig = s => { if (pid && t.proc && !t.exited) try { process.kill(-pid, s); } catch (e) { try { process.kill(pid, s); } catch (x) {} } };
    if (!t.wins.size) { sig("SIGTERM"); finish(t, "closed"); return true; }
    setTimeout(() => { if (tabs.get(id) === t) sig("SIGTERM"); }, grace.term);
    setTimeout(() => { if (tabs.get(id) === t) { sig("SIGKILL"); finish(t, "closed"); } }, grace.kill);
    endCheck(t);
    return true;
  }

  /* ---------- API usada pelo main.js ---------- */
  async function start() {
    if (!sock) return { ok: false, error: "nosock" };
    try {
      ipc = swayipc.create(sock, { timeout: o.timeout || 5000 });
      await ipc.open(); ipc.on(onEvent); ipc.onLost(() => { up = false; emit({ t: "lost" }); });
      await ipc.subscribe(["window", "binding", "shutdown"]);
      up = true;
      await findOd().catch(() => {});
      ticker = setInterval(() => { reconcile().catch(() => {}); }, grace.tick); ticker.unref && ticker.unref();
      return { ok: true };
    } catch (e) { up = false; return { ok: false, error: "connect", msg: String(e.message || e).slice(0, 120) }; }
  }
  const api = {
    start, list, launch, closeTab,
    icon: id => { const e = (catalog || []).find(x => x.id === id); return e ? entries.findIcon(e.icon, env) : null; },
    available: () => up,
    async show(id, rect) {
      if (!TAB_RE.test(String(id))) return false;
      const r = rect && { x: num(rect.x, -2000, 30000), y: num(rect.y, -2000, 30000), w: num(rect.w, 50, 30000), h: num(rect.h, 50, 30000) };
      if (!r || r.x === null || r.y === null || r.w === null || r.h === null) return false;
      const t = tabs.get(id); if (!t) return false;
      if (od === null) { try { await findOd(); } catch (e) {} }
      const base = od && od.rect ? od.rect : { x: 0, y: 0 };               // o OD manda o retângulo em pixels da página; somamos onde a janela do OD está
      const ab = { x: r.x + base.x, y: r.y + base.y, w: r.w, h: r.h };
      const ch = !t.rect || t.rect.x !== ab.x || t.rect.y !== ab.y || t.rect.w !== ab.w || t.rect.h !== ab.h || active !== id;
      active = id; t.rect = ab; if (ch) await apply(); return true;
    },
    async hide() { if (active === null) return true; active = null; await apply(); return true; },
    async setFullscreenOff(id) { const t = tabs.get(id); if (!t) return false; for (const w of t.wins.values()) await run(`[con_id=${w.id}] fullscreen disable`); t.appFs = false; applied.clear(); await apply(); return true; },
    roots: () => [...tabs.values()].filter(t => t.state !== "ended").map(t => ({ tab: t.id, name: t.name, pids: [...new Set([t.rootPid, ...[...t.wins.values()].map(w => w.pid)].filter(p => p > 1))] })),
    state: () => [...tabs.values()].map(t => ({ tab: t.id, name: t.name, state: t.state, wins: t.wins.size, appFs: t.appFs })),
    stop() { closed = true; clearInterval(ticker); for (const t of tabs.values()) { const pid = t.proc && t.proc.pid; if (pid && !t.exited) try { process.kill(-pid, "SIGTERM"); } catch (e) {} } for (const t of tabs.values()) { clearTimeout(t.noWinTimer); clearTimeout(t.launchTimer); } try { ipc && ipc.close(); } catch (e) {} }
  };
  return api;
}

module.exports = { createNative, TAB_RE, HID };
