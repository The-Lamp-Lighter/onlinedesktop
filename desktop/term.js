/* OnlineDesktop — shell de verdade para o Terminal do OD (modo sistema, Linux).
   Cada sessão é um pseudo-terminal (pty) com o bash do usuário, dentro da pasta pessoal.
   O que o programa escreve volta ao OD em pedaços (a cada ~8 ms) e as últimas linhas ficam guardadas: se a aba do Terminal
   for descarregada (Modo leve) ou recarregada, o OD reconecta na mesma sessão e mostra o que já tinha na tela. */
const path = require("path"), osmod = require("os"), fs = require("fs");

const MAX_SESSIONS = 8, MAX_WRITE = 1 << 20, KEEP = 262144;
const clampN = (v, a, b, d) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };

function createTerm(o) {
  o = o || {};
  const emit = o.emit || (() => {}), sessions = new Map(); let n = 0, mod = o.pty || null;
  const load = () => { if (mod) return mod; mod = require("@lydell/node-pty"); return mod; };
  const cleanEnv = () => {
    const e = {}; for (const k of Object.keys(process.env)) { if (/^(ELECTRON_|NODE_OPTIONS$|NODE_PATH$|CHROME_|GOOGLE_API_KEY$|GOOGLE_DEFAULT_)/.test(k)) continue; if (typeof process.env[k] === "string") e[k] = process.env[k]; }
    e.TERM = "xterm-256color"; e.COLORTERM = "truecolor"; e.TERM_PROGRAM = "OnlineDesktop";
    if (!e.LANG) e.LANG = "C.UTF-8";
    return e;
  };
  function shellPath() {
    for (const c of [o.shell, process.env.SHELL, "/bin/bash", "/bin/sh"]) { if (c && path.isAbsolute(c)) { try { fs.accessSync(c, fs.constants.X_OK); return c; } catch (x) {} } }
    return null;
  }
  function open(a) {
    a = a || {};
    if (sessions.size >= MAX_SESSIONS) return { ok: false, error: "max" };
    let pty; try { pty = load(); } catch (e) { return { ok: false, error: "nopty", msg: String(e && e.message || e).slice(0, 200) }; }
    const sh = shellPath(); if (!sh) return { ok: false, error: "noshell" };
    const cols = clampN(a.cols, 10, 500, 80), rows = clampN(a.rows, 2, 300, 24), cwd = (() => { const h = o.home || osmod.homedir(); try { return fs.statSync(h).isDirectory() ? h : "/"; } catch (x) { return "/"; } })();
    const base = path.basename(sh), args = /^(bash|zsh|fish|sh|dash)$/.test(base) ? (base === "bash" ? ["--noprofile", "-i"] : ["-i"]) : [];
    let p; try { p = pty.spawn(sh, args, { name: "xterm-256color", cols, rows, cwd, env: cleanEnv() }); } catch (e) { return { ok: false, error: "spawn", msg: String(e && e.message || e).slice(0, 200) }; }
    const id = "t" + (++n), s = { id, p, buf: "", pend: "", timer: null, alive: true, code: null };
    sessions.set(id, s);
    const flush = () => { s.timer = null; if (!s.pend) return; const d = s.pend; s.pend = ""; emit({ id, t: "data", d }); };
    p.onData(d => {
      s.buf += d; if (s.buf.length > KEEP) s.buf = s.buf.slice(s.buf.length - KEEP);
      s.pend += d; if (s.pend.length > 65536) { clearTimeout(s.timer); flush(); } else if (!s.timer) s.timer = setTimeout(flush, 8);
    });
    p.onExit(e => { clearTimeout(s.timer); flush(); s.alive = false; s.code = e && e.exitCode != null ? e.exitCode : 0; emit({ id, t: "exit", code: s.code }); });
    return { ok: true, id, shell: sh, pid: p.pid };
  }
  const get = id => (typeof id === "string" && sessions.get(id)) || null;
  function attach(id) { const s = get(id); if (!s) return { ok: false, error: "gone" }; return { ok: true, alive: s.alive, code: s.code, buffer: s.buf }; }
  function write(id, data) { const s = get(id); if (!s || !s.alive) return { ok: false, error: "gone" }; if (typeof data !== "string" || data.length > MAX_WRITE) return { ok: false, error: "bad" }; try { s.p.write(data); } catch (e) { return { ok: false, error: "write" }; } return { ok: true }; }
  function resize(id, cols, rows) { const s = get(id); if (!s || !s.alive) return { ok: false, error: "gone" }; try { s.p.resize(clampN(cols, 10, 500, 80), clampN(rows, 2, 300, 24)); } catch (e) { return { ok: false, error: "resize" }; } return { ok: true }; }
  function close(id) { const s = get(id); if (!s) return { ok: true }; if (s.alive) { try { s.p.kill(); } catch (e) {} } clearTimeout(s.timer); sessions.delete(id); return { ok: true }; }
  const list = () => [...sessions.values()].map(s => ({ id: s.id, alive: s.alive }));
  function closeAll() { for (const id of [...sessions.keys()]) close(id); }
  function call(method, args) {
    args = Array.isArray(args) ? args : [];
    switch (method) {
      case "open": return open(args[0]);
      case "attach": return attach(args[0]);
      case "write": return write(args[0], args[1]);
      case "resize": return resize(args[0], args[1], args[2]);
      case "close": return close(args[0]);
      case "list": return { ok: true, data: list() };
      default: return { ok: false, error: "unknown" };
    }
  }
  return { call, open, attach, write, resize, close, list, closeAll };
}
module.exports = { createTerm };
