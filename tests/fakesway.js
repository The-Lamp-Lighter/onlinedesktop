/* Sway FALSO que fala o protocolo IPC de verdade (quadros "i3-ipc", get_tree, run_command, subscribe, eventos).
   Serve para testar o gerenciador de janelas sem compositor: janelas são criadas por programas falsos (tests/fakeapp.js)
   que se conectam ao socket de "clientes", como um app Wayland se conectaria ao compositor. */
const net = require("net"), fs = require("fs");
const { frame, parser } = require("../desktop/swayipc");

function create(sockPath, opt) {
  opt = opt || {};
  const out = { name: "HEADLESS-1", rect: { x: 0, y: 0, width: opt.w || 1280, height: opt.h || 800 } };
  const wins = new Map(); let nid = 100, focusedId = 0, curWs = "1";
  const subs = new Set(), clients = new Map(); const cmdLog = [];
  const ev = (name, payload) => { const t = { workspace: 0, output: 1, window: 3, binding: 5, shutdown: 6 }[name]; const f = frame((0x80000000 | t) >>> 0, JSON.stringify(payload)); for (const s of subs) try { s.write(f); } catch (e) {} };
  const node = w => ({ id: w.id, type: w.floating ? "floating_con" : "con", pid: w.pid, app_id: w.app_id, name: w.name, rect: { x: w.rect.x, y: w.rect.y, width: w.rect.width, height: w.rect.height }, focused: w.id === focusedId, fullscreen_mode: w.fs || 0, nodes: [], floating_nodes: [], shell: "xdg_shell", window_properties: undefined });
  function tree() {
    const names = new Set([curWs, "od-hid"]); for (const w of wins.values()) names.add(w.ws);
    const wsNodes = [...names].map(n => ({ id: 10 + n.length, type: "workspace", name: n, rect: out.rect, nodes: [...wins.values()].filter(w => w.ws === n && !w.floating).map(node), floating_nodes: [...wins.values()].filter(w => w.ws === n && w.floating).map(node) }));
    return { id: 1, type: "root", name: "root", nodes: [{ id: 2, type: "output", name: out.name, rect: out.rect, nodes: wsNodes, floating_nodes: [] }], floating_nodes: [] };
  }
  function crit(s) { const m = /^\[([^\]]*)\]\s*(.*)$/.exec(s); if (!m) return [null, s]; const c = {}; for (const kv of m[1].split(/\s+/)) { const [k, v] = kv.split("="); c[k] = v; } return [c, m[2]]; }
  const match = (c, w) => !c || ((c.con_id === undefined || +c.con_id === w.id) && (c.pid === undefined || +c.pid === w.pid));
  function cmd1(w, c) {
    c = c.trim(); let m;
    if (c === "floating enable") { w.floating = true; return true; }
    if (c === "floating disable") { w.floating = false; return true; }
    if (c === "border none") { w.border = "none"; return true; }
    if ((m = /^move to workspace "?([^"]+)"?$/.exec(c))) { w.ws = m[1]; if (m[1] === "od-hid") w.rect = Object.assign({}, w.rect); return true; }
    if ((m = /^resize set width (\d+) px height (\d+) px$/.exec(c))) { w.rect.width = +m[1]; w.rect.height = +m[2]; return true; }
    if ((m = /^move absolute position (-?\d+) px (-?\d+) px$/.exec(c))) { w.rect.x = +m[1]; w.rect.y = +m[2]; return true; }
    if (c === "move position center") { w.rect.x = Math.round((out.rect.width - w.rect.width) / 2); w.rect.y = Math.round((out.rect.height - w.rect.height) / 2); return true; }
    if (c === "focus") { focusedId = w.id; ev("window", { change: "focus", container: node(w) }); return true; }
    if (c === "kill") { const cl = clients.get(w.id); if (cl) cl.write(JSON.stringify({ op: "close" }) + "\n"); else closeWin(w.id); return true; }
    if (c === "fullscreen disable") { if (w.fs) { w.fs = 0; ev("window", { change: "fullscreen_mode", container: node(w) }); } return true; }
    if (c === "fullscreen enable") { w.fs = 1; w.rect = Object.assign({}, out.rect, { width: out.rect.width, height: out.rect.height }); ev("window", { change: "fullscreen_mode", container: node(w) }); return true; }
    return false;
  }
  function runCmd(str) {
    cmdLog.push(str); const [c, rest] = crit(str.trim()); const targets = [...wins.values()].filter(w => match(c, w));
    const parts = rest.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/); const res = [];
    for (const p of parts) { let ok = true; if (c && !targets.length) ok = false; else for (const w of targets) if (!cmd1(w, p)) ok = false; res.push(ok ? { success: true } : { success: false, error: "Unknown/invalid command" }); }
    return res;
  }
  function addWin(o) {
    const id = ++nid, w = { id, pid: o.pid, app_id: o.app_id || "", name: o.title || "", ws: o.ws || curWs, floating: !!o.floating, rect: o.rect || { x: 0, y: 0, width: o.w || out.rect.width, height: o.h || out.rect.height }, fs: 0 };
    wins.set(id, w); focusedId = id; ev("window", { change: "new", container: node(w) }); return id;
  }
  function closeWin(id) { const w = wins.get(id); if (!w) return; wins.delete(id); const cl = clients.get(id); clients.delete(id); if (cl) try { cl.end(); } catch (e) {} ev("window", { change: "close", container: node(w) }); }
  const srv = net.createServer(s => {
    s.on("error", () => {});
    s.on("data", parser((type, body) => {
      if (type === 0) return s.write(frame(0, JSON.stringify(runCmd(body))));
      if (type === 2) { subs.add(s); s.on("close", () => subs.delete(s)); return s.write(frame(2, JSON.stringify({ success: true }))); }
      if (type === 4) return s.write(frame(4, JSON.stringify(tree())));
      if (type === 3) return s.write(frame(3, JSON.stringify([{ name: out.name, rect: out.rect, active: true, current_workspace: curWs }])));
      if (type === 1) return s.write(frame(1, JSON.stringify([{ name: curWs, focused: true, visible: true, output: out.name }])));
      if (type === 7) return s.write(frame(7, JSON.stringify({ human_readable: "fake-sway 1.9", major: 1, minor: 9 })));
      s.write(frame(type, "{}"));
    }));
  });
  /* "clientes Wayland": programas falsos mandam uma linha JSON por conexão */
  const csock = sockPath + ".clients";
  const cs = net.createServer(s => {
    s.on("error", () => {}); let buf = "", mine = [];
    s.on("data", d => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { const m = JSON.parse(l); if (m.op === "window") { const id = addWin({ pid: m.pid, app_id: m.app_id, title: m.title, w: m.w, h: m.h }); clients.set(id, s); mine.push(id); s.write(JSON.stringify({ op: "id", id }) + "\n"); } else if (m.op === "closewin") closeWin(mine[m.i || 0]); else if (m.op === "title") { const w = wins.get(mine[0]); if (w) { w.name = m.title; ev("window", { change: "title", container: node(w) }); } } else if (m.op === "fullscreen") { const w = wins.get(mine[0]); if (w) { w.fs = m.on ? 1 : 0; if (m.on) w.rect = Object.assign({}, out.rect); ev("window", { change: "fullscreen_mode", container: node(w) }); } } else if (m.op === "dragself") { const w = wins.get(mine[0]); if (w) { w.rect.x += m.dx || 0; w.rect.y += m.dy || 0; } } else if (m.op === "resizeself") { const w = wins.get(mine[0]); if (w) { w.rect.width = m.w; w.rect.height = m.h; } } } catch (e) {} } });
    s.on("close", () => { for (const id of mine) if (wins.has(id)) closeWin(id); });
  });
  return {
    sock: sockPath, csock, wins, cmdLog, out,
    listen: () => new Promise(res => { try { fs.unlinkSync(sockPath); } catch (e) {} try { fs.unlinkSync(csock); } catch (e) {} srv.listen(sockPath, () => cs.listen(csock, res)); }),
    close: () => { for (const s of subs) try { s.destroy(); } catch (e) {} srv.close(); cs.close(); },
    addOd: (pid, rect) => { const id = ++nid; wins.set(id, { id, pid, app_id: "onlinedesktop", name: "OnlineDesktop", ws: curWs, floating: false, rect: rect || Object.assign({}, out.rect), fs: 0 }); return id; },
    addWin, closeWin, binding: command => ev("window" && "binding", { change: "run", binding: { command, event_state_mask: [], input_type: "keyboard" } }),
    drag: (id, dx, dy) => { const w = wins.get(id); if (w) { w.rect.x += dx; w.rect.y += dy; } },
    tree, dump: () => [...wins.values()].map(w => ({ id: w.id, pid: w.pid, app_id: w.app_id, title: w.name, ws: w.ws, floating: w.floating, border: w.border, fs: w.fs, rect: Object.assign({}, w.rect) })),
    shutdown: () => ev("shutdown", { change: "exit" })
  };
}
module.exports = { create };
