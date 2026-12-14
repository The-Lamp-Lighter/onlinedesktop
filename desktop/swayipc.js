/* OnlineDesktop — cliente do IPC do sway/i3 (protocolo binário sobre socket Unix).
   Quadro: "i3-ipc" + tamanho (u32, ordem nativa) + tipo (u32) + carga JSON.
   Uma conexão para comandos/consultas (uma por vez, em fila) e outra só para eventos (subscribe). Sem shell, sem swaymsg. */
const net = require("net");
const MAGIC = Buffer.from("i3-ipc");
const T = { COMMAND: 0, WORKSPACES: 1, SUBSCRIBE: 2, OUTPUTS: 3, TREE: 4, VERSION: 7 };
const EV = { 0: "workspace", 1: "output", 2: "mode", 3: "window", 4: "barconfig_update", 5: "binding", 6: "shutdown", 7: "tick", 21: "input" };
const LE = (() => { const b = Buffer.alloc(2); b.writeUInt16LE(1); return b.readUInt16LE() === 1; })();
const w32 = (b, v, o) => LE ? b.writeUInt32LE(v, o) : b.writeUInt32BE(v, o);
const r32 = (b, o) => LE ? b.readUInt32LE(o) : b.readUInt32BE(o);
const MAX = 32 * 1024 * 1024;

function frame(type, payload) {
  const body = Buffer.from(payload || "", "utf8"); const out = Buffer.alloc(14 + body.length);
  MAGIC.copy(out, 0); w32(out, body.length, 6); w32(out, type, 10); body.copy(out, 14); return out;
}
/* separa quadros de um fluxo de bytes */
function parser(onFrame, onBad) {
  let buf = Buffer.alloc(0);
  return chunk => {
    buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
    while (buf.length >= 14) {
      if (buf.compare(MAGIC, 0, 6, 0, 6) !== 0) { buf = Buffer.alloc(0); return onBad && onBad("magic"); }
      const len = r32(buf, 6), type = r32(buf, 10);
      if (len > MAX) { buf = Buffer.alloc(0); return onBad && onBad("size"); }
      if (buf.length < 14 + len) break;
      const body = buf.subarray(14, 14 + len).toString("utf8"); buf = buf.subarray(14 + len);
      onFrame(type, body);
    }
  };
}

function connect(sock) { return new Promise((res, rej) => { const s = net.createConnection(sock); s.once("connect", () => { s.removeListener("error", rej); res(s); }); s.once("error", rej); }); }

function create(sockPath, opt) {
  opt = opt || {};
  const timeout = opt.timeout || 5000;
  let cmdSock = null, evSock = null, closed = false;
  const queue = []; let busy = null;
  const handlers = [];
  const listeners = new Set();
  const emitErr = e => { for (const f of listeners) try { f(e); } catch (x) {} };

  function pump() {
    if (busy || !queue.length || !cmdSock) return;
    busy = queue.shift();
    busy.timer = setTimeout(() => { const b = busy; busy = null; b.rej(new Error("timeout")); try { cmdSock.destroy(); } catch (x) {} }, timeout);
    cmdSock.write(frame(busy.type, busy.payload));
  }
  function request(type, payload) {
    return new Promise((res, rej) => { if (closed) return rej(new Error("closed")); queue.push({ type, payload, res, rej }); pump(); });
  }
  async function open() {
    cmdSock = await connect(sockPath);
    cmdSock.on("data", parser((type, body) => {
      const b = busy; if (!b) return; busy = null; clearTimeout(b.timer);
      try { b.res(JSON.parse(body)); } catch (e) { b.rej(new Error("badjson")); }
      pump();
    }, why => { const b = busy; busy = null; if (b) { clearTimeout(b.timer); b.rej(new Error(why)); } }));
    cmdSock.on("close", () => { const b = busy; busy = null; if (b) { clearTimeout(b.timer); b.rej(new Error("closed")); } while (queue.length) queue.shift().rej(new Error("closed")); if (!closed) emitErr("lost"); });
    cmdSock.on("error", () => {});
    return api;
  }
  async function subscribe(events) {
    evSock = await connect(sockPath);
    await new Promise((res, rej) => {
      let acked = false;
      evSock.on("data", parser((type, body) => {
        if (!acked) { acked = true; try { return JSON.parse(body).success ? res() : rej(new Error("subscribe")); } catch (e) { return rej(e); } }
        if (type & 0x80000000) { let d; try { d = JSON.parse(body); } catch (e) { return; } const name = EV[type & 0x7fffffff] || "other"; for (const h of handlers) try { h(name, d); } catch (x) {} }
      }, () => {}));
      evSock.on("close", () => { if (!acked) rej(new Error("closed")); else if (!closed) emitErr("lost"); });
      evSock.on("error", e => { if (!acked) rej(e); });
      evSock.write(frame(T.SUBSCRIBE, JSON.stringify(events)));
    });
  }
  const api = {
    open, subscribe,
    on: h => { handlers.push(h); },
    onLost: f => { listeners.add(f); },
    command: s => request(T.COMMAND, String(s)),
    tree: () => request(T.TREE), outputs: () => request(T.OUTPUTS), workspaces: () => request(T.WORKSPACES), version: () => request(T.VERSION),
    close() { closed = true; try { cmdSock && cmdSock.destroy(); } catch (x) {} try { evSock && evSock.destroy(); } catch (x) {} while (queue.length) queue.shift().rej(new Error("closed")); }
  };
  return api;
}

module.exports = { create, frame, parser, T, EV };
