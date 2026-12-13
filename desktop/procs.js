/* OnlineDesktop — gerenciador de tarefas (Linux: lê /proc; sem comandos externos, sem shell).
   - sample(): lista de processos com CPU %, memória, leitura/gravação de disco, estado; e números do sistema.
   - kill(pid, "term"|"kill"): "term" pede com educação (SIGTERM na árvore); "kill" é o encerramento forçado à moda Linux:
     congela a árvore inteira (SIGSTOP, repetido até não nascer mais ninguém) e depois mata TODOS de uma vez (SIGKILL, que o processo não
     consegue ignorar). Nada renasce, porque o pai é congelado antes de qualquer filho morrer.
   - proteções: init, threads do kernel, o próprio OD (e quem o iniciou), processos críticos do sistema. */
const fs = require("fs"), path = require("path"), cp = require("child_process");

const CRITICAL = new Set(["systemd", "init", "systemd-logind", "systemd-udevd", "udevd", "dbus-daemon", "dbus-broker", "dbus-broker-lau", "sway", "NetworkManager", "polkitd", "seatd", "login", "agetty"]);
const MAXP = 6000;

function sysconf(name, dflt) { try { const v = parseInt(cp.execFileSync("getconf", [name], { encoding: "utf8", timeout: 2000 }).trim(), 10); return v > 0 ? v : dflt; } catch (e) { return dflt; } }

function createProcs(o) {
  o = o || {};
  const R = o.root || "/proc", HZ = o.hz || sysconf("CLK_TCK", 100), PAGE = o.page || sysconf("PAGESIZE", 4096), now = o.now || (() => Date.now());
  const selfPid = o.selfPid || process.pid, extraProtect = o.protect || (() => []), sleep = ms => new Promise(r => setTimeout(r, ms));
  let prev = new Map(), prevCpu = null, prevAt = 0, cores = 0;
  const rd = f => { try { return fs.readFileSync(path.join(R, f), "utf8"); } catch (e) { return null; } };

  function readStat(pid) {
    const s = rd(pid + "/stat"); if (!s) return null;
    const a = s.indexOf("("), b = s.lastIndexOf(")"); if (a < 0 || b < a) return null;
    const f = s.slice(b + 2).split(" ");
    return { pid, name: s.slice(a + 1, b), state: f[0], ppid: +f[1], pgrp: +f[2], session: +f[3], ticks: (+f[11]) + (+f[12]), nice: +f[16], threads: +f[17], start: +f[19], rss: (+f[21]) * PAGE };
  }
  function readCmd(pid) { const c = rd(pid + "/cmdline"); return c ? c.split("\0").filter(Boolean).join(" ").slice(0, 300) : ""; }
  function readIo(pid) { const s = rd(pid + "/io"); if (!s) return null; const m = /read_bytes:\s*(\d+)[\s\S]*write_bytes:\s*(\d+)/.exec(s); return m ? { r: +m[1], w: +m[2] } : null; }
  function pids() { try { return fs.readdirSync(R).filter(n => /^[0-9]+$/.test(n)).map(Number); } catch (e) { return []; } }
  const uidOf = pid => { try { return fs.statSync(path.join(R, String(pid))).uid; } catch (e) { return -1; } };

  function system(dt) {
    const out = { cpu: 0, cores: 0, mem: { total: 0, used: 0, avail: 0, swapTotal: 0, swapUsed: 0 }, load: [0, 0, 0], uptime: 0 };
    const st = rd("stat"); if (st) {
      const l = st.split("\n")[0].trim().split(/\s+/).slice(1).map(Number), tot = l.reduce((a, b) => a + b, 0), idle = (l[3] || 0) + (l[4] || 0);
      if (prevCpu && tot > prevCpu.tot) out.cpu = Math.max(0, Math.min(100, (1 - (idle - prevCpu.idle) / (tot - prevCpu.tot)) * 100));
      prevCpu = { tot, idle }; cores = (st.match(/^cpu[0-9]+ /gm) || []).length || 1; out.cores = cores;
    }
    const mi = rd("meminfo"); if (mi) {
      const g = k => { const m = new RegExp("^" + k + ":\\s+(\\d+)", "m").exec(mi); return m ? +m[1] * 1024 : 0; };
      out.mem.total = g("MemTotal"); out.mem.avail = g("MemAvailable"); out.mem.used = Math.max(0, out.mem.total - out.mem.avail); out.mem.swapTotal = g("SwapTotal"); out.mem.swapUsed = Math.max(0, g("SwapTotal") - g("SwapFree"));
    }
    const la = rd("loadavg"); if (la) out.load = la.split(" ").slice(0, 3).map(Number);
    const up = rd("uptime"); if (up) out.uptime = Math.round(parseFloat(up));
    return out;
  }

  /* uma "foto" dos processos; a CPU é a variação desde a foto anterior (1ª foto = 0) */
  function sample() {
    const t = now(), dt = prevAt ? Math.max(0.05, (t - prevAt) / 1000) : 0, list = [], next = new Map();
    for (const pid of pids().slice(0, MAXP)) {
      const s = readStat(pid); if (!s) continue;
      const cmd = readCmd(pid), io = readIo(pid), old = prev.get(pid);
      const same = old && old.start === s.start;
      const cpu = same && dt ? Math.max(0, (s.ticks - old.ticks) / HZ / dt * 100) : 0;
      let ior = 0, iow = 0; if (same && dt && io && old.io) { ior = Math.max(0, (io.r - old.io.r) / dt); iow = Math.max(0, (io.w - old.io.w) / dt); }
      const kernel = !cmd && s.state !== "Z" && (s.ppid === 2 || pid === 2);
      next.set(pid, { ticks: s.ticks, start: s.start, io });
      list.push({ pid, ppid: s.ppid, name: s.name, cmd: cmd || ("[" + s.name + "]"), state: s.state, cpu: Math.round(cpu * 10) / 10, rss: s.rss, threads: s.threads, nice: s.nice, uid: uidOf(pid), ior, iow, kernel, zombie: s.state === "Z", pgrp: s.pgrp, session: s.session, start: s.start });
    }
    prev = next; prevAt = t;
    return { at: t, hz: HZ, sys: system(dt), list };
  }

  const index = list => { const m = new Map(list.map(p => [p.pid, p])), kids = new Map(); for (const p of list) { if (!kids.has(p.ppid)) kids.set(p.ppid, []); kids.get(p.ppid).push(p.pid); } return { m, kids }; };
  function descendants(pid, ix) { const out = [], st = [pid], seen = new Set([pid]); while (st.length) { const x = st.pop(); for (const k of ix.kids.get(x) || []) if (!seen.has(k)) { seen.add(k); out.push(k); st.push(k); } } return out; }
  function ancestors(pid, ix) { const out = new Set(); for (let p = ix.m.get(pid), i = 0; p && p.ppid > 0 && i < 64; i++) { out.add(p.ppid); p = ix.m.get(p.ppid); } return out; }
  const quick = () => { const l = []; for (const pid of pids().slice(0, MAXP)) { const s = readStat(pid); if (s) l.push({ pid, ppid: s.ppid, name: s.name, state: s.state, pgrp: s.pgrp, kernel: false }); } return l; };

  /* conjunto protegido: o próprio OD, quem o iniciou, os processos auxiliares dele (extraProtect) */
  function protectedSet(ix) { const s = new Set([1, 2, selfPid]); for (const a of ancestors(selfPid, ix)) s.add(a); for (const p of extraProtect() || []) s.add(+p); return s; }
  function why(pid, ix, prot) {
    if (!Number.isInteger(pid) || pid <= 1) return "init";
    const p = ix.m.get(pid); if (!p) return "gone";
    if (prot.has(pid)) return "protected";
    if (CRITICAL.has(p.name) && p.name !== "login" && p.name !== "agetty") return "critical";
    const cmd = readCmd(pid); if (!cmd && p.state !== "Z" && (p.ppid === 2 || pid === 2)) return "kernel";
    return null;
  }

  async function wait(pidsList, ms) {
    const t0 = now(); let left;
    do { left = []; for (const pid of pidsList) { const s = readStat(pid); if (s && s.state !== "Z" && s.state !== "X") left.push({ pid, state: s.state }); } if (!left.length) break; await sleep(40); } while (now() - t0 < ms);
    return left;
  }

  async function kill(pid, mode) {
    pid = Number(pid); mode = mode === "kill" ? "kill" : "term";
    let ix = index(quick()), prot = protectedSet(ix);
    const r = why(pid, ix, prot); if (r) return { ok: false, error: r };
    const root = ix.m.get(pid);
    if (root.state === "Z") return { ok: false, error: "zombie", parent: root.ppid };
    const tree = [pid, ...descendants(pid, ix)];
    if (tree.some(p => prot.has(p))) return { ok: false, error: "contains-protected" };
    let group = [];
    if (root.pgrp === pid) group = ix.m ? [...ix.m.values()].filter(p => p.pgrp === pid && p.pid !== pid && !tree.includes(p.pid)).map(p => p.pid) : [];
    if (group.some(p => prot.has(p))) group = [];
    const sig = (p, s) => { try { process.kill(p, s); return true; } catch (e) { return e.code === "ESRCH" ? true : e.code; } };
    const errs = new Set();
    if (mode === "term") {
      const all = [...new Set([...tree, ...group])].reverse();                       // filhos primeiro, o pai por último
      for (const p of all) { const x = sig(p, "SIGTERM"); if (x !== true) errs.add(x); }
      if (errs.has("EPERM")) return { ok: false, error: "perm", signaled: all };
      return { ok: true, signaled: all };
    }
    /* encerramento forçado: congela a árvore até estabilizar, depois SIGKILL em todos */
    const frozen = new Set();
    for (let pass = 0; pass < 8; pass++) {
      ix = index(quick());
      const now1 = new Set([pid, ...descendants(pid, ix)]);
      if (root.pgrp === pid) for (const p of ix.m.values()) if (p.pgrp === pid && !prot.has(p.pid)) now1.add(p.pid);
      for (const p of now1) if (prot.has(p)) now1.delete(p);
      const fresh = [...now1].filter(p => !frozen.has(p)); if (!fresh.length) break;
      for (const p of fresh) { const x = sig(p, "SIGSTOP"); if (x !== true) errs.add(x); frozen.add(p); }
    }
    const order = [pid, ...[...frozen].filter(p => p !== pid)];
    for (const p of order) { const x = sig(p, "SIGKILL"); if (x !== true) errs.add(x); }
    for (const p of order) sig(p, "SIGCONT");                                         // processo parado só morre de vez quando continua; SIGKILL já basta, isto é só garantia
    const left = await wait(order, 2500);
    const zombies = order.filter(p => { const s = readStat(p); return s && s.state === "Z"; });
    if (left.length) return { ok: false, error: errs.has("EPERM") ? "perm" : "stuck", killed: order.filter(p => !left.find(l => l.pid === p)), remaining: left, zombies };
    return { ok: true, killed: order, zombies };
  }

  /* pausar/continuar (SIGSTOP/SIGCONT) só no processo escolhido */
  function signal(pid, which) {
    pid = Number(pid); const ix = index(quick()), prot = protectedSet(ix), r = why(pid, ix, prot); if (r) return { ok: false, error: r };
    try { process.kill(pid, which === "resume" ? "SIGCONT" : "SIGSTOP"); return { ok: true }; } catch (e) { return { ok: false, error: e.code === "EPERM" ? "perm" : "gone" }; }
  }
  return { sample, kill, signal, descendants: (pid, list) => descendants(pid, index(list)), index, why: pid => { const ix = index(quick()); return why(Number(pid), ix, protectedSet(ix)); }, HZ };
}

module.exports = { createProcs, CRITICAL };
