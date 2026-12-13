/* Programa falso: abre "janelas" no sway falso como um app Wayland faria.
   uso: node fakeapp.js [--id nome] [--title T] [--w N --h N] [--fork] [--crash] [--dialog ms] [--stubborn] [--nowin] [--late ms] [--splash] */
const net = require("net"), cp = require("child_process");
const a = process.argv.slice(2), has = k => a.includes("--" + k), val = (k, d) => { const i = a.indexOf("--" + k); return i >= 0 ? a[i + 1] : d; };
const SOCK = process.env.FAKE_SWAY_CLIENT;
if (has("crash")) { setTimeout(() => process.exit(3), 200); return; }
if (has("fork") && !process.env.FAKE_CHILD) { const ch = cp.spawn(process.execPath, [__filename, ...a], { env: Object.assign({}, process.env, { FAKE_CHILD: "1" }), detached: false, stdio: "ignore" }); ch.unref(); setTimeout(() => process.exit(0), 150); return; }
if (has("busy")) setTimeout(function spin() { const t = Date.now(); while (Date.now() - t < 80) {} setTimeout(spin, 5); }, 400);
if (has("nowin")) { setInterval(() => {}, 1000); return; }
const connect = (title, w, h) => { const s = net.createConnection(SOCK); s.on("error", () => {}); s.on("connect", () => s.write(JSON.stringify({ op: "window", pid: process.pid, app_id: val("id", "fakeapp"), title, w, h }) + "\n")); s.on("data", d => { if (String(d).includes('"close"') && !has("stubborn")) process.exit(0); }); return s; };
const start = () => {
  let main;
  if (has("splash")) { const sp = connect("splash", 300, 200); setTimeout(() => { main = connect(val("title", "Fake"), +val("w", 1000), +val("h", 700)); setTimeout(() => sp.write(JSON.stringify({ op: "closewin" }) + "\n"), 100); }, 400); }
  else main = connect(val("title", "Fake"), +val("w", 1000), +val("h", 700));
  if (has("fs")) setTimeout(() => main.write(JSON.stringify({ op: "fullscreen", on: true }) + "\n"), +val("fs", 500));
  if (has("dialog")) setTimeout(() => connect("Diálogo", 400, 250), +val("dialog", 500));
  process.on("SIGTERM", () => { if (!has("stubborn")) process.exit(0); });
};
setTimeout(start, +val("late", 0));
setInterval(() => {}, 1000);
