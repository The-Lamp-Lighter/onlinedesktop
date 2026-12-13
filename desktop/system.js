/* OnlineDesktop — ponte com o sistema (volume, brilho, rede, Bluetooth, bateria, energia, teclado, data e hora, informações).
   Roda no processo principal do app de desktop. O OD pede por nomes de comando de uma lista fechada (`call`); nada aqui executa texto livre:
   todos os programas são chamados com `execFile`/`spawn` e uma lista de argumentos (sem shell), as entradas são validadas, e senhas de Wi-Fi
   vão pela entrada padrão (stdin), nunca pela linha de comando.
   Três "motores":  linux (ferramentas do próprio sistema: wpctl/pactl, brightnessctl, nmcli, bluetoothctl, systemctl, timedatectl, sysfs),
                    windows (só bateria e informações, por enquanto) e mock (tudo simulado, para testar a interface sem hardware). */
"use strict";
const cp = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");

/* ======================== utilidades ======================== */
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const toInt = (v, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : d; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MAC_RE = /^[0-9A-Fa-f]{2}(:[0-9A-Fa-f]{2}){5}$/;
const fail = (error, detail) => ({ ok: false, error, detail: detail ? String(detail).slice(0, 300) : undefined });

/* executa um programa SEM shell. Devolve sempre um objeto (nunca lança). */
function run(cmd, args, o) {
  o = o || {};
  return new Promise(res => {
    let done = false; const fin = r => { if (!done) { done = true; res(r); } };
    let ch, out = "", err = "";
    try { ch = cp.spawn(cmd, args || [], { env: Object.assign({}, process.env, { LANG: "C", LC_ALL: "C", LANGUAGE: "C" }), stdio: ["pipe", "pipe", "pipe"], windowsHide: true }); }
    catch (e) { return fin({ ok: false, code: -1, stdout: "", stderr: String(e.message), missing: e.code === "ENOENT" }); }
    const to = setTimeout(() => { try { ch.kill("SIGKILL"); } catch (e) {} fin({ ok: false, code: -2, timeout: true, stdout: out, stderr: err }); }, o.timeout || 8000);
    ch.stdout.on("data", d => { out += d; if (out.length > 2e6) out = out.slice(-2e6); });
    ch.stderr.on("data", d => { err += d; if (err.length > 2e5) err = err.slice(-2e5); });
    ch.stdin.on("error", () => {});
    ch.on("error", e => { clearTimeout(to); fin({ ok: false, code: -1, stdout: out, stderr: String(e.message), missing: e.code === "ENOENT" }); });
    ch.on("close", code => { clearTimeout(to); fin({ ok: code === 0, code, stdout: out, stderr: err }); });
    try { if (o.input != null) ch.stdin.write(o.input); ch.stdin.end(); } catch (e) {}
  });
}

/* programa existe no PATH? (guardado em cache) */
const hasCache = new Map();
function has(cmd) {
  if (hasCache.has(cmd)) return hasCache.get(cmd);
  let ok = false;
  for (const d of String(process.env.PATH || "").split(path.delimiter)) { if (!d) continue; try { fs.accessSync(path.join(d, cmd), fs.constants.X_OK); ok = true; break; } catch (e) {} }
  hasCache.set(cmd, ok); return ok;
}

/* ======================== analisadores (separados para poderem ser testados) ======================== */
const P = {};

/* saída "terse" do nmcli: campos separados por ":" com "\:" e "\\" escapados */
P.terse = line => {
  const out = []; let cur = "";
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "\\" && i + 1 < line.length) { cur += line[++i]; continue; }
    if (c === ":") { out.push(cur); cur = ""; continue; }
    cur += c;
  }
  out.push(cur); return out;
};

P.wpctlVolume = s => { const m = /Volume:\s*([\d.]+)(\s*\[MUTED\])?/i.exec(s || ""); return m ? { volume: clamp(Math.round(parseFloat(m[1]) * 100), 0, 150), muted: !!m[2] } : null; };

P.wpctlSinks = s => {
  const out = []; let inSinks = false;
  for (const raw of String(s || "").split("\n")) {
    const line = raw.replace(/[│├└─┬┐┘┌┤┴┼]/g, " ");
    const t = line.trim();
    if (/^(Sinks|Sink endpoints|Sources|Source endpoints|Filters|Streams|Devices|Video|Settings|Clients|Default Configured Devices):?$/.test(t)) { inSinks = t === "Sinks:" || t === "Sinks"; continue; }
    if (!inSinks) continue;
    const m = /^(\*)?\s*(\d+)\.\s+(.+?)(?:\s+\[vol:\s*([\d.]+)(?:\s+MUTED)?\])?\s*$/.exec(t);
    if (m) out.push({ id: m[2], name: m[3].trim(), default: !!m[1] });
  }
  return out;
};

P.pactlVolume = s => { const m = /(\d+)%/.exec(s || ""); return m ? clamp(parseInt(m[1], 10), 0, 150) : null; };
P.pactlSinks = (short, def) => String(short || "").split("\n").map(l => l.split("\t")).filter(a => a.length >= 2 && /^\d+$/.test(a[0])).map(a => ({ id: a[1], name: a[1].replace(/^alsa_output\./, "").replace(/[._-]+/g, " ").trim(), default: a[1] === String(def || "").trim() }));

P.brightness = s => { // "intel_backlight,backlight,4500,50%,9000"
  const l = String(s || "").trim().split("\n")[0].split(","); if (l.length < 5) return null;
  const pct = parseInt(l[3], 10), max = parseInt(l[4], 10); return Number.isFinite(pct) ? { device: l[0], value: clamp(pct, 0, 100), max: Number.isFinite(max) ? max : 0 } : null;
};

P.wifiList = (text, known) => {
  const by = new Map(); const kn = known || new Set();
  for (const line of String(text || "").split("\n")) {
    if (!line.trim()) continue;
    const f = P.terse(line); if (f.length < 4) continue;
    const ssid = f[1]; if (!ssid) continue; // rede oculta
    const signal = clamp(toInt(f[2], 0), 0, 100), sec = (f[3] || "").trim(), inUse = f[0].trim() === "*";
    const o = { ssid, signal, secure: !!sec && sec !== "--", security: sec === "--" ? "" : sec, inUse, known: kn.has(ssid) };
    const p = by.get(ssid);
    if (!p || o.inUse || (!p.inUse && o.signal > p.signal)) by.set(ssid, p && p.inUse && !o.inUse ? p : o);
  }
  return [...by.values()].sort((a, b) => (b.inUse - a.inUse) || (b.signal - a.signal) || a.ssid.localeCompare(b.ssid));
};

P.nmDevices = text => String(text || "").split("\n").filter(Boolean).map(l => { const f = P.terse(l); return { device: f[0], type: f[1], state: f[2] || "", connection: f[3] || "" }; });

P.btShow = s => /No default controller/i.test(s || "") || !/Controller\s/i.test(s || "") ? null : { powered: /Powered:\s*yes/i.test(s) };
P.btDevices = s => String(s || "").split("\n").map(l => /^Device\s+([0-9A-F:]{17})\s+(.*)$/i.exec(l.trim())).filter(Boolean).map(m => ({ mac: m[1].toUpperCase(), name: m[2].trim() }));
P.btInfo = s => {
  const o = {}; for (const l of String(s || "").split("\n")) { const m = /^\s*([A-Za-z ]+):\s*(.*)$/.exec(l); if (m) o[m[1].trim()] = m[2].trim(); }
  const bat = /\((\d+)\)/.exec(o["Battery Percentage"] || "");
  return { paired: /yes/i.test(o.Paired || ""), connected: /yes/i.test(o.Connected || ""), trusted: /yes/i.test(o.Trusted || ""), icon: o.Icon || "", battery: bat ? parseInt(bat[1], 10) : null };
};

P.osRelease = s => { const o = {}; for (const l of String(s || "").split("\n")) { const m = /^([A-Z_]+)=(.*)$/.exec(l.trim()); if (m) o[m[1]] = m[2].replace(/^"|"$/g, ""); } return o; };

/* bateria pelo sysfs (/sys/class/power_supply). `root` pode ser trocado nos testes. */
P.battery = root => {
  let names = []; try { names = fs.readdirSync(root); } catch (e) { return null; }
  const rd = (d, f) => { try { return fs.readFileSync(path.join(root, d, f), "utf8").trim(); } catch (e) { return null; } };
  const bats = [], mains = [];
  for (const d of names) {
    const type = rd(d, "type");
    if (type === "Battery" && rd(d, "scope") !== "Device") bats.push(d);
    else if (type === "Mains" || type === "USB") mains.push(d);
  }
  if (!bats.length) return { present: false, ac: mains.some(d => rd(d, "online") === "1") };
  let capSum = 0, capN = 0, eNow = 0, eFull = 0, pNow = 0, statuses = [];
  for (const d of bats) {
    const cap = parseInt(rd(d, "capacity"), 10); if (Number.isFinite(cap)) { capSum += cap; capN++; }
    statuses.push((rd(d, "status") || "Unknown").toLowerCase());
    const en = parseFloat(rd(d, "energy_now") || rd(d, "charge_now")), ef = parseFloat(rd(d, "energy_full") || rd(d, "charge_full")), pw = parseFloat(rd(d, "power_now") || rd(d, "current_now"));
    if (Number.isFinite(en) && Number.isFinite(ef)) { eNow += en; eFull += ef; if (Number.isFinite(pw)) pNow += pw; }
  }
  const percent = capN ? Math.round(capSum / capN) : (eFull ? Math.round(eNow / eFull * 100) : null);
  const status = statuses.includes("charging") ? "charging" : statuses.includes("discharging") ? "discharging" : statuses.every(s => s === "full") ? "full" : "unknown";
  let minutes = null;
  if (pNow > 0 && eFull > 0) { if (status === "discharging") minutes = Math.round(eNow / pNow * 60); else if (status === "charging") minutes = Math.round((eFull - eNow) / pNow * 60); }
  if (minutes != null && (minutes < 0 || minutes > 60 * 48)) minutes = null;
  return { present: true, percent, status, charging: status === "charging", full: status === "full", minutes, ac: mains.some(d => rd(d, "online") === "1") || status === "charging" || status === "full" };
};

/* ======================== listas ======================== */
const LAYOUTS = [
  { id: "br", name: "Português (Brasil, ABNT2)" }, { id: "us", name: "English (US)" }, { id: "us(intl)", name: "English (US, internacional)" },
  { id: "pt", name: "Português (Portugal)" }, { id: "es", name: "Español" }, { id: "latam", name: "Español (Latinoamérica)" },
  { id: "gb", name: "English (UK)" }, { id: "fr", name: "Français" }, { id: "de", name: "Deutsch" }, { id: "it", name: "Italiano" }, { id: "jp", name: "日本語" }
];
const TZ_RE = /^[A-Za-z][A-Za-z0-9_+\-]*(\/[A-Za-z0-9_+\-]+){0,2}$/;

/* ======================== fábrica ======================== */
function createSystem(opts) {
  opts = opts || {};
  const env = opts.env || process.env;
  const mockOn = !!opts.mock || env.OD_SYS_MOCK === "1";
  const osMode = !!opts.osMode || env.OD_OS === "1" || (!mockOn && fs.existsSync("/etc/od-release"));
  const sysfs = env.OD_SYSFS || "/sys/class/power_supply";
  const plat = process.platform;
  const locks = {};
  const lock = (k, fn) => { const p = (locks[k] || Promise.resolve()).catch(() => {}).then(fn); locks[k] = p; return p; };

  /* -------- mock (simula um notebook com tudo) -------- */
  const M = {
    audio: { volume: 55, muted: false, sinks: [{ id: "47", name: "Alto-falantes internos", default: true }, { id: "52", name: "HDMI / DisplayPort", default: false }] },
    brightness: 70,
    battery: { present: true, percent: 62, status: "discharging", minutes: 205, ac: false },
    wifi: { present: true, enabled: true, current: "Casa-5G", nets: [
      { ssid: "Casa-5G", signal: 78, security: "WPA2", known: true }, { ssid: "Cafe Livre", signal: 55, security: "", known: false },
      { ssid: "VIVO-1A2B", signal: 41, security: "WPA2", known: false }, { ssid: "Vizinho_2G", signal: 23, security: "WPA1 WPA2", known: false }], pass: "12345678" },
    eth: null,
    bt: { present: true, powered: true, devs: [
      { mac: "AA:BB:CC:11:22:33", name: "Fone JBL Tune", paired: true, connected: true, icon: "audio-headset", battery: 80 },
      { mac: "AA:BB:CC:44:55:66", name: "Mouse MX Anywhere", paired: true, connected: false, icon: "input-mouse", battery: null }], nearby: [
      { mac: "DE:AD:BE:EF:00:01", name: "Teclado K380", paired: false, connected: false, icon: "input-keyboard", battery: null }] },
    kb: "br", tz: "America/Sao_Paulo", power: []
  };
  const MOCK_TZ = ["America/Sao_Paulo", "America/Manaus", "America/Recife", "America/New_York", "Europe/Lisbon", "Europe/Madrid", "Europe/London", "Asia/Tokyo", "UTC"];
  const lat = () => sleep(40 + Math.random() * 90);

  /* ================== LINUX ================== */
  const L = {};
  const audioBackend = () => has("wpctl") ? "wpctl" : has("pactl") ? "pactl" : null;
  L.audioGet = async () => {
    const be = audioBackend(); if (!be) return null;
    if (be === "wpctl") {
      const v = await run("wpctl", ["get-volume", "@DEFAULT_AUDIO_SINK@"]); const pv = v.ok ? P.wpctlVolume(v.stdout) : null; if (!pv) return null;
      const st = await run("wpctl", ["status"]); return Object.assign(pv, { sinks: st.ok ? P.wpctlSinks(st.stdout) : [] });
    }
    const v = await run("pactl", ["get-sink-volume", "@DEFAULT_SINK@"]); const vol = v.ok ? P.pactlVolume(v.stdout) : null; if (vol == null) return null;
    const m = await run("pactl", ["get-sink-mute", "@DEFAULT_SINK@"]), sk = await run("pactl", ["list", "short", "sinks"]), df = await run("pactl", ["get-default-sink"]);
    return { volume: vol, muted: m.ok && /yes/i.test(m.stdout), sinks: sk.ok ? P.pactlSinks(sk.stdout, df.stdout) : [] };
  };
  L.setVolume = async n => { const be = audioBackend(); if (!be) return fail("unavailable");
    const r = be === "wpctl" ? await run("wpctl", ["set-volume", "-l", "1.0", "@DEFAULT_AUDIO_SINK@", n + "%"]) : await run("pactl", ["set-sink-volume", "@DEFAULT_SINK@", n + "%"]); return r.ok ? { ok: true } : fail("failed", r.stderr); };
  L.setMute = async b => { const be = audioBackend(); if (!be) return fail("unavailable");
    const r = be === "wpctl" ? await run("wpctl", ["set-mute", "@DEFAULT_AUDIO_SINK@", b ? "1" : "0"]) : await run("pactl", ["set-sink-mute", "@DEFAULT_SINK@", b ? "1" : "0"]); return r.ok ? { ok: true } : fail("failed", r.stderr); };
  L.setSink = async id => { const be = audioBackend(); if (!be) return fail("unavailable");
    if (be === "wpctl") { if (!/^\d{1,6}$/.test(String(id))) return fail("invalid"); const r = await run("wpctl", ["set-default", String(id)]); return r.ok ? { ok: true } : fail("failed", r.stderr); }
    if (!/^[\w.\-:+]{1,200}$/.test(String(id))) return fail("invalid"); const r = await run("pactl", ["set-default-sink", String(id)]); return r.ok ? { ok: true } : fail("failed", r.stderr); };

  L.brightnessGet = async () => { if (!has("brightnessctl")) return null; const r = await run("brightnessctl", ["-m", "-c", "backlight"]); return r.ok ? P.brightness(r.stdout) : null; };
  L.setBrightness = async n => { if (!has("brightnessctl")) return fail("unavailable"); const r = await run("brightnessctl", ["-q", "-c", "backlight", "set", clamp(n, 1, 100) + "%"]); return r.ok ? { ok: true } : fail("failed", r.stderr); };

  L.battery = async () => P.battery(sysfs);

  L.nmDevices = async () => { if (!has("nmcli")) return null; const r = await run("nmcli", ["-t", "-f", "DEVICE,TYPE,STATE,CONNECTION", "dev"]); return r.ok ? P.nmDevices(r.stdout) : null; };
  L.knownWifi = async () => { const r = await run("nmcli", ["-t", "-f", "NAME,TYPE", "connection", "show"]); const s = new Set(); if (r.ok) for (const l of r.stdout.split("\n")) { const f = P.terse(l); if (f[1] === "802-11-wireless") s.add(f[0]); } return s; };
  L.network = async () => {
    const devs = await L.nmDevices(); if (!devs) return null;
    const wd = devs.find(d => d.type === "wifi"), ed = devs.find(d => d.type === "ethernet" && /^connected/.test(d.state));
    const o = { ethernet: ed ? { connected: true, name: ed.connection || ed.device } : null, wifi: { present: !!wd, enabled: false, connected: null }, online: !!ed };
    if (wd) {
      const rad = await run("nmcli", ["radio", "wifi"]); o.wifi.enabled = rad.ok && /enabled/i.test(rad.stdout);
      if (o.wifi.enabled && /^connected/.test(wd.state)) {
        const lst = await run("nmcli", ["-t", "-f", "IN-USE,SSID,SIGNAL,SECURITY", "dev", "wifi", "list", "--rescan", "no"]);
        const cur = lst.ok ? P.wifiList(lst.stdout).find(n => n.inUse) : null;
        o.wifi.connected = cur ? { ssid: cur.ssid, signal: cur.signal } : { ssid: wd.connection, signal: null };
        o.online = true;
      }
    }
    return o;
  };
  L.wifiScan = () => lock("wifi", async () => {
    const devs = await L.nmDevices(); if (!devs || !devs.some(d => d.type === "wifi")) return fail("unavailable");
    let r = await run("nmcli", ["-t", "-f", "IN-USE,SSID,SIGNAL,SECURITY", "dev", "wifi", "list", "--rescan", "yes"], { timeout: 15000 });
    if (!r.ok) r = await run("nmcli", ["-t", "-f", "IN-USE,SSID,SIGNAL,SECURITY", "dev", "wifi", "list", "--rescan", "auto"], { timeout: 15000 });
    if (!r.ok) return fail("failed", r.stderr);
    return { ok: true, networks: P.wifiList(r.stdout, await L.knownWifi()) };
  });
  L.wifiEnable = b => lock("wifi", async () => { const r = await run("nmcli", ["radio", "wifi", b ? "on" : "off"]); return r.ok ? { ok: true } : fail("failed", r.stderr); });
  L.wifiConnect = (ssid, pass) => lock("wifi", async () => {
    const known = await L.knownWifi(), wasKnown = known.has(ssid);
    let r;
    if (wasKnown && !pass) r = await run("nmcli", ["connection", "up", "id", ssid], { timeout: 45000 });
    else if (pass) r = await run("nmcli", ["--ask", "dev", "wifi", "connect", ssid], { input: pass + "\n", timeout: 45000 });
    else r = await run("nmcli", ["dev", "wifi", "connect", ssid], { timeout: 45000 });
    if (r.ok) return { ok: true };
    const t = (r.stderr + " " + r.stdout);
    if (!wasKnown) await run("nmcli", ["connection", "delete", "id", ssid]); // não deixa um perfil com senha errada guardado
    if (/Secrets were required|password|4-way|handshake|802-1X|auth/i.test(t)) return fail("badpassword", t);
    if (/No network with SSID|not found/i.test(t)) return fail("notfound", t);
    if (r.timeout) return fail("timeout");
    return fail("failed", t);
  });
  L.wifiDisconnect = () => lock("wifi", async () => { const devs = await L.nmDevices(); const w = devs && devs.find(d => d.type === "wifi"); if (!w) return fail("unavailable"); const r = await run("nmcli", ["dev", "disconnect", w.device]); return r.ok ? { ok: true } : fail("failed", r.stderr); });
  L.wifiForget = ssid => lock("wifi", async () => { const k = await L.knownWifi(); if (!k.has(ssid)) return fail("unknown"); const r = await run("nmcli", ["connection", "delete", "id", ssid]); return r.ok ? { ok: true } : fail("failed", r.stderr); });

  L.btState = async () => { if (!has("bluetoothctl")) return null; const r = await run("bluetoothctl", ["show"]); return r.ok ? P.btShow(r.stdout) : null; };
  L.btDevicesList = async () => {
    const d = await run("bluetoothctl", ["devices"]); if (!d.ok) return [];
    const list = P.btDevices(d.stdout).slice(0, 40);
    return Promise.all(list.map(async x => Object.assign(x, P.btInfo((await run("bluetoothctl", ["info", x.mac])).stdout))));
  };
  L.btEnable = b => lock("bt", async () => { const r = await run("bluetoothctl", ["power", b ? "on" : "off"]); return r.ok ? { ok: true } : fail("failed", r.stderr); });
  L.btScan = () => lock("bt", async () => { await run("bluetoothctl", ["--timeout", "6", "scan", "on"], { timeout: 15000 }); return { ok: true, devices: await L.btDevicesList() }; });
  L.btConnect = mac => lock("bt", async () => {
    const inf = P.btInfo((await run("bluetoothctl", ["info", mac])).stdout);
    if (!inf.paired) { const p = await run("bluetoothctl", ["pair", mac], { timeout: 30000 }); if (!p.ok && !/AlreadyExists|already/i.test(p.stdout + p.stderr)) return fail("pairfailed", p.stdout + p.stderr); }
    await run("bluetoothctl", ["trust", mac]);
    const c = await run("bluetoothctl", ["connect", mac], { timeout: 25000 });
    return c.ok && /successful/i.test(c.stdout) ? { ok: true } : fail("failed", c.stdout + c.stderr);
  });
  L.btDisconnect = mac => lock("bt", async () => { const r = await run("bluetoothctl", ["disconnect", mac], { timeout: 15000 }); return r.ok ? { ok: true } : fail("failed", r.stdout + r.stderr); });
  L.btForget = mac => lock("bt", async () => { const r = await run("bluetoothctl", ["remove", mac]); return r.ok ? { ok: true } : fail("failed", r.stdout + r.stderr); });

  L.power = async a => { const m = { poweroff: "poweroff", reboot: "reboot", suspend: "suspend" }[a]; if (!m) return fail("invalid"); const r = await run("systemctl", [m]); return r.ok ? { ok: true } : fail("failed", r.stderr); };

  const swayOn = () => has("swaymsg") && !!env.SWAYSOCK;
  L.kbSet = async id => {
    const l = LAYOUTS.find(x => x.id === id); if (!l) return fail("invalid"); if (!swayOn()) return fail("unavailable");
    const m = /^([a-z]+)(?:\(([a-z0-9_]+)\))?$/.exec(id);
    const r = await run("swaymsg", ["input", "type:keyboard", "xkb_layout", m[1]]); if (!r.ok) return fail("failed", r.stderr);
    await run("swaymsg", ["input", "type:keyboard", "xkb_variant", m[2] || '""']);
    return { ok: true };
  };
  L.tzGet = async () => { const r = await run("timedatectl", ["show", "-p", "Timezone", "--value"]); return r.ok ? r.stdout.trim() : null; };
  L.tzList = async () => { const r = await run("timedatectl", ["list-timezones"], { timeout: 10000 }); return r.ok ? r.stdout.split("\n").map(s => s.trim()).filter(s => TZ_RE.test(s)) : []; };
  L.tzSet = async z => { const list = await L.tzList(); if (!list.includes(z)) return fail("invalid"); const r = await run("timedatectl", ["set-timezone", z]); return r.ok ? { ok: true } : fail("failed", r.stderr); };

  /* ================== WINDOWS (mínimo, ainda sem teste real) ================== */
  const W = {}; let wbat = null, wbatAt = 0;
  W.battery = async () => {
    if (wbat && Date.now() - wbatAt < 20000) return wbat; // o PowerShell demora a abrir: guarda por 20 s
    wbat = await W.batteryNow(); wbatAt = Date.now(); return wbat;
  };
  W.batteryNow = async () => {
    const r = await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "Get-CimInstance Win32_Battery | Select-Object EstimatedChargeRemaining,BatteryStatus,EstimatedRunTime | ConvertTo-Json -Compress"], { timeout: 10000 });
    if (!r.ok || !r.stdout.trim()) return { present: false, ac: true };
    try { let j = JSON.parse(r.stdout); if (Array.isArray(j)) j = j[0]; const charging = [2, 6, 7, 8, 9].includes(j.BatteryStatus);
      const rt = j.EstimatedRunTime; return { present: true, percent: clamp(toInt(j.EstimatedChargeRemaining, 0), 0, 100), status: charging ? "charging" : (j.BatteryStatus === 3 ? "full" : "discharging"), charging, full: j.BatteryStatus === 3, minutes: (!charging && rt && rt < 71582788) ? rt : null, ac: charging || j.BatteryStatus === 3 }; } catch (e) { return null; }
  };

  /* ================== informações (todos os sistemas) ================== */
  async function info() {
    const o = { hostname: os.hostname(), platform: plat, arch: os.arch(), kernel: os.release(), cpu: (os.cpus()[0] || {}).model || "", cores: os.cpus().length, uptime: Math.round(os.uptime()), mock: mockOn, osMode };
    if (plat === "linux") {
      try { const r = P.osRelease(fs.readFileSync("/etc/os-release", "utf8")); o.distro = r.PRETTY_NAME || r.NAME || "Linux"; } catch (e) { o.distro = "Linux"; }
      try { const r = P.osRelease(fs.readFileSync("/etc/od-release", "utf8")); o.od = { name: r.NAME || "OnlineDesktop OS", version: r.VERSION || "", build: r.BUILD_ID || "" }; } catch (e) {}
      try { const mi = fs.readFileSync("/proc/meminfo", "utf8"); const g = k => { const m = new RegExp("^" + k + ":\\s+(\\d+)", "m").exec(mi); return m ? parseInt(m[1], 10) * 1024 : 0; }; o.memTotal = g("MemTotal"); o.memUsed = o.memTotal - (g("MemAvailable") || g("MemFree")); } catch (e) {}
    } else { o.distro = plat === "win32" ? "Windows " + os.release() : plat; o.memTotal = os.totalmem(); o.memUsed = os.totalmem() - os.freemem(); }
    try { const s = fs.statfsSync(plat === "win32" ? (process.env.SystemDrive || "C:") + "\\" : "/"); o.disk = { total: s.blocks * s.bsize, free: s.bavail * s.bsize }; } catch (e) {}
    return o;
  }

  /* ================== caps / status ================== */
  let capsCache = null, capsAt = 0;
  async function caps(force) {
    if (!force && capsCache && Date.now() - capsAt < 15000) return capsCache;
    let c;
    if (mockOn) c = { platform: plat, os: true, mock: true, audio: true, brightness: true, network: true, wifi: true, bluetooth: true, battery: true, power: true, keyboard: true, timezone: true, info: true };
    else if (plat === "linux") {
      const devs = await L.nmDevices(), bt = await L.btState(), bat = P.battery(sysfs), br = await L.brightnessGet();
      c = { platform: plat, os: osMode, mock: false, audio: !!audioBackend(), brightness: !!br, network: !!devs, wifi: !!(devs && devs.some(d => d.type === "wifi")), bluetooth: !!bt, battery: !!(bat && bat.present),
        power: osMode && has("systemctl"), keyboard: osMode && swayOn(), timezone: has("timedatectl"), info: true };
    } else if (plat === "win32") { const b = await W.battery(); c = { platform: plat, os: false, mock: false, audio: false, brightness: false, network: false, wifi: false, bluetooth: false, battery: !!(b && b.present), power: false, keyboard: false, timezone: false, info: true }; }
    else c = { platform: plat, os: false, mock: false, audio: false, brightness: false, network: false, wifi: false, bluetooth: false, battery: false, power: false, keyboard: false, timezone: false, info: true };
    c.any = ["audio", "brightness", "network", "wifi", "bluetooth", "battery", "power"].some(k => c[k]);
    capsCache = c; capsAt = Date.now(); return c;
  }

  let stCache = null, stAt = 0;
  async function status() {
    if (stCache && Date.now() - stAt < 1200) return stCache;
    const c = await caps(), s = { caps: c, at: Date.now() };
    if (mockOn) {
      await lat();
      s.audio = { volume: M.audio.volume, muted: M.audio.muted, sinks: M.audio.sinks.map(x => Object.assign({}, x)) };
      s.brightness = { value: M.brightness, max: 100 };
      s.battery = Object.assign({ charging: M.battery.status === "charging", full: M.battery.status === "full" }, M.battery);
      const cur = M.wifi.enabled && M.wifi.current ? M.wifi.nets.find(n => n.ssid === M.wifi.current) : null;
      s.network = { ethernet: M.eth, wifi: { present: true, enabled: M.wifi.enabled, connected: cur ? { ssid: cur.ssid, signal: cur.signal } : null }, online: !!M.eth || !!cur };
      s.bluetooth = { present: true, powered: M.bt.powered, connected: M.bt.devs.filter(d => d.connected).map(d => d.name) };
    } else if (plat === "linux") {
      const [a, b, bat, n, bt] = await Promise.all([c.audio ? L.audioGet() : null, c.brightness ? L.brightnessGet() : null, c.battery ? L.battery() : null, c.network ? L.network() : null, c.bluetooth ? L.btState() : null]);
      if (a) s.audio = a; if (b) s.brightness = { value: b.value, max: b.max }; if (bat) s.battery = bat; if (n) s.network = n;
      if (bt) { const devs = bt.powered ? await L.btDevicesList() : []; s.bluetooth = { present: true, powered: bt.powered, connected: devs.filter(d => d.connected).map(d => d.name) }; }
    } else if (plat === "win32" && c.battery) { s.battery = await W.battery(); }
    stCache = s; stAt = Date.now(); return s;
  }
  const bust = () => { stCache = null; };

  /* ================== comandos aceitos (lista fechada) ================== */
  const CMD = {};
  CMD.caps = a => caps(true);
  CMD.status = () => status();
  CMD.info = () => info();
  const need = async k => { const c = await caps(); return c[k] ? null : fail("unavailable"); };

  CMD.setVolume = async a => { const v = clamp(toInt(a[0], NaN), 0, 100); if (!Number.isFinite(v)) return fail("invalid"); const e = await need("audio"); if (e) return e; bust();
    if (mockOn) { await lat(); M.audio.volume = v; if (v > 0) M.audio.muted = false; return { ok: true, volume: v }; } if (plat !== "linux") return fail("unavailable"); const r = await L.setVolume(v); return r.ok ? { ok: true, volume: v } : r; };
  CMD.setMute = async a => { const e = await need("audio"); if (e) return e; bust(); const b = !!a[0];
    if (mockOn) { await lat(); M.audio.muted = b; return { ok: true }; } return L.setMute(b); };
  CMD.setSink = async a => { const e = await need("audio"); if (e) return e; bust(); const id = String(a[0] == null ? "" : a[0]);
    if (mockOn) { await lat(); if (!M.audio.sinks.some(s => s.id === id)) return fail("invalid"); M.audio.sinks.forEach(s => s.default = s.id === id); return { ok: true }; } return L.setSink(id); };
  CMD.setBrightness = async a => { const v = clamp(toInt(a[0], NaN), 1, 100); if (!Number.isFinite(v)) return fail("invalid"); const e = await need("brightness"); if (e) return e; bust();
    if (mockOn) { await lat(); M.brightness = v; return { ok: true, value: v }; } return L.setBrightness(v); };

  CMD.wifiScan = async () => { const e = await need("wifi"); if (e) return e;
    if (mockOn) { await sleep(700); return { ok: true, networks: M.wifi.enabled ? M.wifi.nets.map(n => ({ ssid: n.ssid, signal: n.signal, secure: !!n.security, security: n.security, inUse: n.ssid === M.wifi.current, known: !!n.known })).sort((a, b) => (b.inUse - a.inUse) || (b.signal - a.signal)) : [] }; }
    return L.wifiScan(); };
  CMD.wifiEnable = async a => { const e = await need("wifi"); if (e) return e; bust(); const b = !!a[0];
    if (mockOn) { await lat(); M.wifi.enabled = b; if (!b) M.wifi.current = null; return { ok: true }; } return L.wifiEnable(b); };
  const okSsid = s => typeof s === "string" && s.length > 0 && Buffer.byteLength(s) <= 32 && !s.includes("\0") && !s.includes("\n") && !s.startsWith("-");
  CMD.wifiConnect = async a => { const e = await need("wifi"); if (e) return e; bust(); const ssid = a[0], pass = a[1] == null || a[1] === "" ? "" : String(a[1]);
    if (!okSsid(ssid)) return fail("invalid"); if (pass && (pass.length < 8 || pass.length > 63 || /[\0\n\r]/.test(pass))) return fail("badpassword");
    if (mockOn) { await sleep(900); const n = M.wifi.nets.find(x => x.ssid === ssid); if (!n) return fail("notfound"); if (n.security && !n.known) { if (!pass) return fail("badpassword"); if (pass !== M.wifi.pass) return fail("badpassword"); n.known = true; } M.wifi.enabled = true; M.wifi.current = ssid; return { ok: true }; }
    return L.wifiConnect(ssid, pass); };
  CMD.wifiDisconnect = async () => { const e = await need("wifi"); if (e) return e; bust(); if (mockOn) { await lat(); M.wifi.current = null; return { ok: true }; } return L.wifiDisconnect(); };
  CMD.wifiForget = async a => { const e = await need("wifi"); if (e) return e; bust(); const ssid = a[0]; if (!okSsid(ssid)) return fail("invalid");
    if (mockOn) { await lat(); const n = M.wifi.nets.find(x => x.ssid === ssid); if (!n || !n.known) return fail("unknown"); n.known = false; if (M.wifi.current === ssid) M.wifi.current = null; return { ok: true }; } return L.wifiForget(ssid); };

  const okMac = m => typeof m === "string" && MAC_RE.test(m);
  CMD.btEnable = async a => { const e = await need("bluetooth"); if (e) return e; bust(); const b = !!a[0];
    if (mockOn) { await lat(); M.bt.powered = b; if (!b) M.bt.devs.forEach(d => d.connected = false); return { ok: true }; } return L.btEnable(b); };
  CMD.btDevices = async () => { const e = await need("bluetooth"); if (e) return e;
    if (mockOn) { await lat(); return { ok: true, devices: M.bt.powered ? M.bt.devs.map(d => Object.assign({}, d)) : [] }; }
    const st = await L.btState(); if (!st || !st.powered) return { ok: true, devices: [] }; return { ok: true, devices: await L.btDevicesList() }; };
  CMD.btScan = async () => { const e = await need("bluetooth"); if (e) return e;
    if (mockOn) { await sleep(1200); if (!M.bt.powered) return { ok: true, devices: [] }; return { ok: true, devices: M.bt.devs.concat(M.bt.nearby).map(d => Object.assign({}, d)) }; }
    return L.btScan(); };
  CMD.btConnect = async a => { const e = await need("bluetooth"); if (e) return e; bust(); const mac = a[0]; if (!okMac(mac)) return fail("invalid");
    if (mockOn) { await sleep(900); let d = M.bt.devs.find(x => x.mac === mac); if (!d) { const i = M.bt.nearby.findIndex(x => x.mac === mac); if (i < 0) return fail("failed"); d = M.bt.nearby.splice(i, 1)[0]; M.bt.devs.push(d); } d.paired = true; d.connected = true; return { ok: true }; }
    return L.btConnect(mac.toUpperCase()); };
  CMD.btDisconnect = async a => { const e = await need("bluetooth"); if (e) return e; bust(); const mac = a[0]; if (!okMac(mac)) return fail("invalid");
    if (mockOn) { await lat(); const d = M.bt.devs.find(x => x.mac === mac); if (d) d.connected = false; return { ok: true }; } return L.btDisconnect(mac.toUpperCase()); };
  CMD.btForget = async a => { const e = await need("bluetooth"); if (e) return e; bust(); const mac = a[0]; if (!okMac(mac)) return fail("invalid");
    if (mockOn) { await lat(); const i = M.bt.devs.findIndex(x => x.mac === mac); if (i >= 0) { const d = M.bt.devs.splice(i, 1)[0]; d.paired = false; d.connected = false; M.bt.nearby.push(d); } return { ok: true }; } return L.btForget(mac.toUpperCase()); };

  CMD.power = async a => { const act = String(a[0]); if (!["poweroff", "reboot", "suspend"].includes(act)) return fail("invalid"); const e = await need("power"); if (e) return e;
    if (mockOn) { await lat(); M.power.push(act); return { ok: true, mock: true }; } return L.power(act); };

  CMD.kbList = async () => ({ ok: true, layouts: LAYOUTS, current: mockOn ? M.kb : (opts.getCfg ? (opts.getCfg().kb || null) : null) });
  CMD.kbSet = async a => { const id = String(a[0]); const e = await need("keyboard"); if (e) return e; if (!LAYOUTS.some(l => l.id === id)) return fail("invalid");
    if (mockOn) { await lat(); M.kb = id; return { ok: true }; } const r = await L.kbSet(id); if (r.ok && opts.setCfg) opts.setCfg({ kb: id }); return r; };

  CMD.tzGet = async () => { const e = await need("timezone"); if (e) return e; if (mockOn) return { ok: true, tz: M.tz }; const z = await L.tzGet(); return z ? { ok: true, tz: z } : fail("failed"); };
  CMD.tzList = async () => { const e = await need("timezone"); if (e) return e; if (mockOn) return { ok: true, list: MOCK_TZ }; return { ok: true, list: await L.tzList() }; };
  CMD.tzSet = async a => { const z = String(a[0]); if (!TZ_RE.test(z)) return fail("invalid"); const e = await need("timezone"); if (e) return e;
    if (mockOn) { await lat(); if (!MOCK_TZ.includes(z)) return fail("invalid"); M.tz = z; return { ok: true }; } return L.tzSet(z); };

  /* só no modo de teste: mexer no estado falso (bateria, rede…) para a interface ser testada */
  if (mockOn) CMD.__mock = async a => { const p = a[0] || {}; if (p.battery) Object.assign(M.battery, p.battery); if (p.eth !== undefined) M.eth = p.eth; if (p.volume != null) M.audio.volume = p.volume; bust(); return { ok: true, power: M.power.slice(), state: { kb: M.kb, tz: M.tz, brightness: M.brightness, wifi: M.wifi.current } }; };

  async function call(method, args) {
    const fn = Object.prototype.hasOwnProperty.call(CMD, method) ? CMD[method] : null; if (!fn) return fail("unknown");
    try { return await fn(Array.isArray(args) ? args.slice(0, 4) : []); } catch (e) { return fail("exception", e && e.message); }
  }
  return { call, caps, status, info, mock: mockOn, osMode, methods: Object.keys(CMD) };
}

module.exports = { createSystem, parsers: P, run, LAYOUTS };
