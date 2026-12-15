/* OnlineDesktop — aplicativo de desktop (Electron).
   Objetivo: abrir QUALQUER app e QUALQUER site dentro do OD, sem as travas do navegador:
   - libera sites que proíbem ser colocados em quadro (X-Frame-Options / CSP frame-ancestors);
   - mantém cookies funcionando dentro dos quadros (SameSite=None; Secure);
   - apresenta-se como Chrome (sem a palavra "Electron");
   - captura o som do sistema (Windows) sem a barra de compartilhamento;
   - expõe uma ponte pequena e segura (window.odDesktop) para o OD. */
const { app, BrowserWindow, session, shell, protocol, net, ipcMain, Notification, Menu, dialog } = require("electron");
const path = require("path"), fs = require("fs"), { pathToFileURL } = require("url"), cp = require("child_process");
/* se o programa não conseguir nem carregar (arquivo faltando, por exemplo), o Electron abriria uma caixa de erro e ficaria parado sem janela nenhuma.
   Antes de ficar pronto, qualquer erro grave é gravado em ~/od-app.log (no OS) e o programa sai com erro, para quem o abriu poder tentar de novo ou avisar. */
let od_booted = false;
process.on("uncaughtException", e => {
  try { if (fs.existsSync("/etc/od-release") || process.env.OD_TRACE) fs.appendFileSync(path.join(require("os").homedir(), "od-app.log"), new Date().toISOString().slice(11, 23) + " ERRO ao iniciar: " + (e && e.message || e) + "\n"); } catch (x) {}
  if (!od_booted) { console.error("OnlineDesktop: erro ao iniciar:", e && e.message || e); app.exit(1); }
});
const { createSystem } = require("./system");
const { createFiles } = require("./files");
const { createUpdater } = require("./updater");
const { createNative } = require("./native");
const { createTerm } = require("./term");
const { createProcs } = require("./procs");
const osmod = require("os");

/* diagnóstico: no OnlineDesktop OS (ou com OD_TRACE=1) cada etapa da abertura vai para ~/od-app.log; ajuda a achar por que uma janela não aparece */
const TRACE_FILE = (process.env.OD_TRACE === "0") ? null : (process.env.OD_TRACE || fs.existsSync("/etc/od-release")) ? path.join(process.env.OD_TRACE_FILE || path.join(osmod.homedir(), "od-app.log")) : null;
function trace(m) { if (!TRACE_FILE) return; try { fs.appendFileSync(TRACE_FILE, new Date().toISOString().slice(11, 23) + " " + m + "\n"); } catch (e) {} }
trace("main.js carregado (electron " + process.versions.electron + ", chrome " + process.versions.chrome + ", pid " + process.pid + ", args: " + process.argv.slice(1).join(" ") + ")");
process.on("uncaughtException", e => { trace("ERRO não tratado: " + (e && e.stack || e)); });
process.on("unhandledRejection", e => { trace("promessa rejeitada: " + (e && e.stack || e)); });

const APP_DIR = path.join(__dirname, "app");
const SCHEME = "od";


protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, bypassCSP: false } }]);

const CHROME_VERSION = process.versions.chrome;
const UA = (process.platform === "win32" ? "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" : process.platform === "darwin" ? "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" : "Mozilla/5.0 (X11; Linux x86_64)")
  + ` AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_VERSION} Safari/537.36`;

let win = null, win_f11_guard = () => false;
const cfgFile = () => path.join(app.getPath("userData"), "od-desktop.json");
const DEV_URL = (process.env.OD_URL || (function () { try { return JSON.parse(fs.readFileSync(path.join(app.getPath("userData"), "od-desktop.json"), "utf8")).url || ""; } catch (e) { return ""; } })() || "").replace(/\/+$/, ""); /* opcional: carregar o OD de um endereço (ex.: seu GitHub Pages) para atualizar sozinho */
function readCfg() { try { return JSON.parse(fs.readFileSync(cfgFile(), "utf8")); } catch (e) { return {}; } }
function writeCfg(c) { try { fs.writeFileSync(cfgFile(), JSON.stringify(c)); } catch (e) {} }

function mime(f) {
  return ({ ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".mp4": "video/mp4", ".webm": "video/webm", ".wasm": "application/wasm", ".txt": "text/plain" })[path.extname(f).toLowerCase()] || "application/octet-stream";
}


/* ---------- permissões por app / site ---------- */
const PERM_SAFE = new Set(["fullscreen", "pointerLock", "clipboard-sanitized-write", "mediaKeySystem", "speaker-selection", "fileSystem", "file-system"]);
const PERM_ASK = new Set(["media", "geolocation", "notifications", "clipboard-read", "display-capture", "midi", "window-management", "idle-detection"]);
const permPending = new Map(); let permSeq = 0;
/* quem está pedindo: "shell" (o próprio OD), "app:<id>" (app embutido) ou "site:<host>" (site aberto dentro do OD) */
function permKey(u) {
  try {
    const x = new URL(String(u || ""));
    if (x.protocol === SCHEME + ":") { const m = /^\/apps\/([a-z0-9_-]+)\//i.exec(x.pathname); return m ? "app:" + m[1].toLowerCase() : "shell"; }
    if (x.protocol === "https:" || x.protocol === "http:") return DEV_URL && String(u).startsWith(DEV_URL) && !/^\/apps\//.test(x.pathname) ? "shell" : "site:" + x.hostname.toLowerCase();
  } catch (e) {}
  return "none";
}
const permStored = (k, perm) => { if (PERM_SAFE.has(perm) || k === "shell") return "allow"; if (k === "none") return "deny"; const p = (readCfg().perms || {})[k]; return p && Object.prototype.hasOwnProperty.call(p, perm) ? p[perm] : ""; };
function permSet(k, perm, v) { const c = readCfg(); c.perms = c.perms || {}; if (v) { c.perms[k] = Object.assign(c.perms[k] || {}, { [perm]: v }); } else if (c.perms[k]) { delete c.perms[k][perm]; if (!Object.keys(c.perms[k]).length) delete c.perms[k]; } writeCfg(c); }
async function decidePerm(k, perm, details) {
  const st = permStored(k, perm); if (st) return st === "allow";
  if (!PERM_ASK.has(perm)) return false;
  if (!win || win.isDestroyed()) return false;
  const pk = k + "|" + perm; if (permPending.has(pk)) return permPending.get(pk).promise;
  const id = ++permSeq; let done; const promise = new Promise(r => { done = r; });
  const to = setTimeout(() => { permPending.delete(pk); done(false); }, 60000);
  permPending.set(pk, { promise, id, finish: (allow, remember) => { clearTimeout(to); permPending.delete(pk); if (remember) permSet(k, perm, allow ? "allow" : "deny"); done(allow); } });
  try { win.webContents.send("od:perm-ask", { id, key: k, perm, media: (details && details.mediaTypes) || [] }); } catch (e) { clearTimeout(to); permPending.delete(pk); done(false); }
  return promise;
}

function setupSession(ses) {
  ses.setUserAgent(UA);
  /* 1) cabeçalhos de resposta: tirar as travas de "não me abra em quadro" e consertar cookies de terceiros */
  ses.webRequest.onHeadersReceived((d, cb) => {
    const h = d.responseHeaders || {};
    if (d.resourceType === "subFrame") {
      for (const k of Object.keys(h)) {
        const l = k.toLowerCase();
        if (l === "x-frame-options" || l === "content-security-policy" || l === "content-security-policy-report-only" || l === "cross-origin-opener-policy" || l === "cross-origin-embedder-policy" || l === "cross-origin-resource-policy") delete h[k];
      }
    }
    for (const k of Object.keys(h)) {
      if (k.toLowerCase() === "set-cookie") {
        h[k] = h[k].map(c => {
          let v = c.replace(/;\s*samesite=[^;]*/ig, "");
          if (!/;\s*secure/i.test(v)) v += "; Secure";
          return v + "; SameSite=None";
        });
      }
    }
    cb({ responseHeaders: h });
  });
  /* 2) cabeçalhos de pedido: um quadro pede a página como se fosse uma navegação normal (o WhatsApp recusa o contrário) */
  ses.webRequest.onBeforeSendHeaders((d, cb) => {
    const h = d.requestHeaders;
    if (d.resourceType === "subFrame") {
      let host = ""; try { host = new URL(d.url).hostname; } catch (e) {}
      if (/(^|\.)whatsapp\.com$/i.test(host)) {
        h["Sec-Fetch-Dest"] = "document"; h["Sec-Fetch-Site"] = "none"; h["Sec-Fetch-Mode"] = "navigate"; h["Sec-Fetch-User"] = "?1";
        delete h["Referer"];
      }
    }
    cb({ requestHeaders: h });
  });
  /* 3) permissões por app/site: recursos sensíveis (câmera, microfone, localização, tela…) são PERGUNTADOS na primeira vez
        (o OD mostra o pedido com o nome do app) e a resposta fica guardada, podendo ser revogada em Configurações */
  ses.setPermissionRequestHandler((wc, perm, cb, details) => { decidePerm(permKey(details && details.requestingUrl || wc.getURL()), perm, details).then(cb, () => cb(false)); });
  ses.setPermissionCheckHandler((wc, perm, origin, details) => { const k = permKey((details && details.requestingUrl) || origin || wc.getURL()); return permStored(k, perm) === "allow"; });
  /* 4) compartilhar tela/áudio: sem janela de escolha. No Windows captura o som do sistema (loopback) */
  ses.setDisplayMediaRequestHandler(async (req, cb) => {
    try {
      const { desktopCapturer } = require("electron");
      const k = permKey((req.frame && req.frame.url) || ""); if (!(await decidePerm(k, "display-capture", {}))) return cb({});
      const srcs = await desktopCapturer.getSources({ types: ["screen"] });
      const ok = { video: srcs[0] };
      if (process.platform === "win32") ok.audio = "loopback";
      cb(ok);
    } catch (e) { cb({}); }
  }, { useSystemPicker: false });
}

function createWindow() {
  trace("createWindow()");
  const cfg = readCfg();
  win = new BrowserWindow({
    width: cfg.w || 1366, height: cfg.h || 820, minWidth: 900, minHeight: 600,
    backgroundColor: "#14102a", title: "OnlineDesktop", autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false, backgroundThrottling: false, autoplayPolicy: "no-user-gesture-required" }
  });
  win.on("show", () => trace("janela: show")); win.on("ready-to-show", () => trace("janela: ready-to-show (primeiro quadro pronto)"));
  win.webContents.on("did-start-loading", () => trace("página: começou a carregar"));
  win.webContents.on("did-finish-load", () => trace("página: terminou de carregar"));
  win.webContents.on("did-fail-load", (e, code, desc, url) => trace("página: FALHOU code=" + code + " " + desc + " " + url));
  win.webContents.on("render-process-gone", (e, d) => trace("renderizador morreu: " + JSON.stringify(d)));
  win.webContents.on("unresponsive", () => trace("página não responde")); win.webContents.on("responsive", () => trace("página voltou a responder"));
  win.webContents.on("console-message", (e, level, msg, line, src) => { if (level >= 2) trace("console " + (level === 3 ? "ERRO" : "aviso") + ": " + String(msg).slice(0, 200) + " (" + String(src).slice(-60) + ":" + line + ")"); });
  if (cfg.max) win.maximize();
  if (cfg.fs && !process.env.SWAYSOCK) win.setFullScreen(true);       // no OS a janela do OD nunca fica em tela cheia (o sway esconderia os programas)
  Menu.setApplicationMenu(null);
  win.loadURL(DEV_URL ? DEV_URL + "/index.html" : `${SCHEME}://app/index.html`);
  win.on("close", () => { const b = win.getNormalBounds(); writeCfg(Object.assign(readCfg(), { w: b.width, h: b.height, max: win.isMaximized(), fs: win.isFullScreen() })); });
  /* links que pedem uma janela nova (target=_blank, window.open): abrem no navegador do sistema, só http(s) */
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: "deny" }; });
  /* a janela principal nunca navega para fora do OD */
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith(`${SCHEME}://`) && (!DEV_URL || !url.startsWith(DEV_URL))) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  /* downloads: o Electron já mostra "Salvar como" */
  win.webContents.session.on("will-download", () => {});
  win.webContents.on("before-input-event", (e, i) => { if (i.type === "keyDown" && i.key === "F11") { e.preventDefault(); if (!win_f11_guard()) win.setFullScreen(!win.isFullScreen()); } });
  /* o OD avisa antes de fechar com alterações não salvas (beforeunload). No Electron isso travaria o fechamento em silêncio: perguntamos nós */
  win.webContents.on("will-prevent-unload", e => {
    const l = (app.getLocale() || "pt").slice(0, 2);
    const T = l === "es" ? ["Hay cambios sin guardar en OnlineDesktop.", "Salir igualmente", "Volver"] : l === "en" ? ["There are unsaved changes in OnlineDesktop.", "Quit anyway", "Go back"] : ["Há alterações não salvas no OnlineDesktop.", "Sair mesmo assim", "Voltar"];
    const r = dialog.showMessageBoxSync(win, { type: "warning", message: T[0], buttons: [T[1], T[2]], defaultId: 1, cancelId: 1, noLink: true });
    if (r === 0) e.preventDefault();
  });
  win.on("enter-full-screen", () => win.webContents.send("od:fullscreen", true));
  win.on("leave-full-screen", () => win.webContents.send("od:fullscreen", false));
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) { trace("OUTRA instância já está rodando (bloqueio ocupado): saindo"); app.quit(); }
else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
  app.on("child-process-gone", (e, d) => trace("processo filho morreu: " + JSON.stringify(d)));
  app.on("quit", (e, code) => trace("saindo (código " + code + ")"));
  trace("tem o bloqueio de instância única; aguardando o Electron ficar pronto");
  app.whenReady().then(() => {
    od_booted = true;
    trace("Electron pronto");
    trace("tentativa de abertura do script: " + (process.env.OD_ATTEMPT || "(não informada)"));
    try { trace("GPU: " + JSON.stringify(app.getGPUFeatureStatus())); } catch (e) {}
    app.getGPUInfo("basic").then(i => trace("GPU info: " + JSON.stringify((i.gpuDevice || []).map(d => ({ v: d.vendorId, d: d.deviceId, active: d.active, driver: d.driverVendor }))) + " renderer: " + (i.auxAttributes && i.auxAttributes.glRenderer || "?"))).catch(() => {});
    /* atualização segura: se há uma versão nova instalada (e confirmada ou em teste), o OD é servido dela; senão, da embutida */
    const upd = createUpdater({ userData: app.getPath("userData"), appDir: APP_DIR, shellVersion: app.getVersion() });
    const bootInfo = upd.boot(); upd.cleanup();
    protocol.handle(SCHEME, req => {
      const u = new URL(req.url);
      let p = decodeURIComponent(u.pathname); if (p === "/" || p === "") p = "/index.html";
      let root = upd.dir, f = path.normalize(path.join(root, p));
      if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { root = APP_DIR; f = path.normalize(path.join(root, p)); }
      if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("Not found", { status: 404 });
      if (process.env.OD_TEST_NOFSA && /od-lock\.js$/.test(f)) { /* só para testes automáticos: sem o seletor de arquivos nativo */
        return new Response(fs.readFileSync(f, "utf8").replace('typeof window.showOpenFilePicker === "function"', "false").replace('typeof window.showSaveFilePicker === "function"', "false"), { headers: { "Content-Type": "text/javascript" } });
      }
      return net.fetch(pathToFileURL(f).toString()).then(r => new Response(r.body, { status: 200, headers: { "Content-Type": mime(f), "Cache-Control": "no-cache" } }));
    });
    setupSession(session.defaultSession);
    /* ponte: só responde ao OD */
    const own = e => { const u = e.senderFrame && e.senderFrame.url || ""; return u.startsWith(`${SCHEME}://app/`) || (DEV_URL && u.startsWith(DEV_URL)); };
    ipcMain.handle("od:info", e => own(e) ? { app: "OnlineDesktop", version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform, arch: process.arch, fullscreen: !!(win && win.isFullScreen()), autostart: app.getLoginItemSettings().openAtLogin, loopback: process.platform === "win32" } : null);
    ipcMain.handle("od:fullscreen", (e, v) => { if (!own(e) || !win || win_f11_guard()) return false; win.setFullScreen(v === undefined ? !win.isFullScreen() : !!v); return win.isFullScreen(); });
    ipcMain.handle("od:quit", e => { if (own(e)) app.quit(); });
    ipcMain.handle("od:minimize", e => { if (own(e) && win) win.minimize(); });
    ipcMain.handle("od:open-external", (e, url) => { if (own(e) && /^https?:\/\//i.test(String(url))) { shell.openExternal(String(url)); return true; } return false; });
    ipcMain.handle("od:notify", (e, o) => { if (!own(e) || !Notification.isSupported()) return false; const n = new Notification({ title: String(o && o.title || "OnlineDesktop").slice(0, 120), body: String(o && o.body || "").slice(0, 400), silent: !!(o && o.silent) }); n.on("click", () => { if (win) { win.show(); win.focus(); } }); n.show(); return true; });
    ipcMain.handle("od:autostart", (e, on) => { if (!own(e)) return false; app.setLoginItemSettings({ openAtLogin: !!on }); return app.getLoginItemSettings().openAtLogin; });
    ipcMain.handle("od:clear-cache", async e => { if (!own(e)) return false; await session.defaultSession.clearCache(); return true; });

    /* ---- programas do computador (Blender, jogos…): o OD só abre o que você escolheu na janela nativa de arquivos ---- */
    const running = {};
    const allowed = () => (readCfg().programs || []);
    const allow = p => { const c = readCfg(); c.programs = Array.from(new Set((c.programs || []).concat([p]))); writeCfg(c); };
    const main = e => !!(win && e.senderFrame === win.webContents.mainFrame) && own(e);
    const emit = o => { try { if (win) win.webContents.send("od:program-state", o); } catch (x) {} };
    function splitArgs(s) { const out = []; String(s || "").replace(/"([^"]*)"|'([^']*)'|(\S+)/g, (m, a, b, c) => { out.push(a !== undefined ? a : b !== undefined ? b : c); return m; }); return out; }
    ipcMain.handle("od:program-pick", async e => {
      if (!main(e)) return null;
      let p = process.env.OD_TEST_PICK || "";
      if (!p) { const r = await dialog.showOpenDialog(win, { title: "OnlineDesktop", properties: ["openFile"] }); if (r.canceled || !r.filePaths[0]) return null; p = r.filePaths[0]; }
      allow(p);
      let icon = ""; try { const im = await app.getFileIcon(p, { size: "large" }); if (!im.isEmpty()) icon = im.toDataURL(); } catch (x) {}
      return { path: p, name: path.basename(p).replace(/\.[^.]+$/, ""), icon };
    });
    ipcMain.handle("od:program-launch", async (e, o) => {
      if (!main(e) || !o || typeof o.path !== "string") return { ok: false, error: "denied" };
      if (!allowed().includes(o.path)) return { ok: false, error: "notallowed" };
      if (!fs.existsSync(o.path)) return { ok: false, error: "missing" };
      const id = String(o.id || o.path);
      if (running[id] && running[id].exitCode === null && !running[id].killed) return { ok: true, already: true, pid: running[id].pid };
      try {
        if (/\.(lnk|url|desktop|html?|pdf|txt)$/i.test(o.path)) { const err = await shell.openPath(o.path); return err ? { ok: false, error: err } : { ok: true, untracked: true }; }
        const ch = cp.spawn(o.path, splitArgs(o.args), { cwd: path.dirname(o.path), detached: true, stdio: "ignore", windowsHide: false });
        running[id] = ch;
        ch.on("error", err => { delete running[id]; emit({ id, running: false, error: String(err.message || err) }); });
        ch.on("exit", code => { delete running[id]; emit({ id, running: false, code }); });
        ch.unref();
        await new Promise(r => setTimeout(r, 250));
        if (!running[id]) return { ok: false, error: "exited" };
        emit({ id, running: true, pid: ch.pid });
        return { ok: true, pid: ch.pid };
      } catch (err) { return { ok: false, error: String(err.message || err) }; }
    });
    ipcMain.handle("od:program-stop", (e, id) => {
      if (!main(e)) return false; const ch = running[String(id)]; if (!ch) return false;
      try {
        if (process.platform === "win32") cp.spawn("taskkill", ["/PID", String(ch.pid), "/T"], { stdio: "ignore" });
        else process.kill(-ch.pid, "SIGTERM");
      } catch (x) { try { ch.kill(); } catch (y) {} }
      return true;
    });

    /* ---- ponte com o sistema: volume, brilho, rede, Bluetooth, bateria, energia… (lista fechada de comandos, só o quadro principal do OD) ---- */
    const sys = createSystem({ getCfg: readCfg, setCfg: o => writeCfg(Object.assign(readCfg(), o)) });
    ipcMain.handle("od:sys", async (e, method, args) => (!main(e) || typeof method !== "string") ? { ok: false, error: "denied" } : sys.call(method, args));
    if (sys.osMode && !sys.mock && readCfg().kb) setTimeout(() => sys.call("kbSet", [readCfg().kb]), 3000);
    /* ---- modo sistema: o estado do OD mora em um arquivo comum (JSON) do disco e os arquivos do usuário são REAIS ---- */
    const STATE_DIR = process.env.OD_STATE || app.getPath("userData");
    const STATE_FILE = path.join(STATE_DIR, "od-state.json");
    let files = null;
    const getFiles = () => files || (files = createFiles({ home: process.env.OD_HOME || osmod.homedir(), openPath: p => shell.openPath(p) }));
    const osOnly = e => main(e) && sys.osMode;
    const atomicWrite = (file, bytes) => { const tmp = file + ".tmp-" + process.pid; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(tmp, bytes); try { if (fs.existsSync(file)) fs.copyFileSync(file, file + ".bak"); } catch (x) {} fs.renameSync(tmp, file); };
    /* desempenho: o OD (só o quadro principal) pergunta se a placa de vídeo está ligada e deixa suas medidas no registro */
    ipcMain.handle("od:perf", async (e, method, args) => {
      if (!main(e) || typeof method !== "string") return { ok: false, error: "denied" };
      args = Array.isArray(args) ? args : [];
      if (method === "gpu") {
        let st = {}; try { st = app.getGPUFeatureStatus(); } catch (x) {}
        let info = {}; try { info = await app.getGPUInfo("basic"); } catch (x) {}
        const sw = String(st.gpu_compositing || "").includes("software") || String(st.gpu_compositing || "").startsWith("disabled");
        return { ok: true, data: { status: st, software: sw, renderer: (info.auxAttributes && info.auxAttributes.glRenderer) || "", attempt: process.env.OD_ATTEMPT || "", args: process.argv.slice(1).filter(a => a.startsWith("--")).join(" ") } };
      }
      if (method === "log") { trace("OD: " + String(args[0] == null ? "" : args[0]).replace(/[\r\n]+/g, " ").slice(0, 300)); return { ok: true }; }
      return { ok: false, error: "unknown" };
    });
    ipcMain.handle("od:os", (e, method, args) => {
      if (!main(e) || typeof method !== "string") return { ok: false, error: "denied" };
      args = Array.isArray(args) ? args : [];
      if (method === "info") return { ok: true, data: { osMode: !!sys.osMode, hasState: fs.existsSync(STATE_FILE), user: (() => { try { return osmod.userInfo().username; } catch (x) { return ""; } })(), mock: !!sys.mock, home: sys.osMode ? getFiles().root : "", stateFile: sys.osMode ? STATE_FILE : "" } };
      if (!sys.osMode) return { ok: false, error: "notos" };
      try {
        if (method === "stateRead") { if (!fs.existsSync(STATE_FILE)) return { ok: true, data: null }; return { ok: true, data: new Uint8Array(fs.readFileSync(STATE_FILE)) }; }
        if (method === "stateWrite") { const b = args[0]; if (!(b instanceof Uint8Array) || b.length < 40 || b.length > 3 * 1024 ** 3) return { ok: false, error: "bad" }; atomicWrite(STATE_FILE, Buffer.from(b.buffer, b.byteOffset, b.byteLength)); return { ok: true, data: b.length }; }
        if (method === "stateReset") { if (fs.existsSync(STATE_FILE)) fs.renameSync(STATE_FILE, STATE_FILE + ".old-" + Date.now()); return { ok: true, data: true }; }
        if (method === "stateRestoreBak") { if (!fs.existsSync(STATE_FILE + ".bak")) return { ok: false, error: "nobak" }; fs.copyFileSync(STATE_FILE + ".bak", STATE_FILE); return { ok: true, data: true }; }
      } catch (err) { return { ok: false, error: "fail", msg: String(err.message || err).slice(0, 200) }; }
      return { ok: false, error: "unknown" };
    });
    /* terminal de verdade (shell em um pty): só o quadro principal do OD, só no modo sistema e só no Linux */
    let term = null;
    ipcMain.handle("od:term", (e, method, args) => {
      if (!osOnly(e) || process.platform !== "linux" || typeof method !== "string") return { ok: false, error: "denied" };
      if (!term) term = createTerm({ home: process.env.OD_HOME || osmod.homedir(), emit: o => { try { if (win && !win.isDestroyed()) win.webContents.send("od:term-event", o); } catch (x) {} } });
      return term.call(method, args);
    });
    app.on("before-quit", () => { try { if (term) term.closeAll(); } catch (x) {} });
    ipcMain.handle("od:fs", async (e, method, args) => {
      if (!osOnly(e) || typeof method !== "string") return { ok: false, error: "denied" };
      const F = getFiles();
      if (method === "watch") { return { ok: true, data: F.watch(() => { try { if (win) win.webContents.send("od:fs-changed"); } catch (x) {} }) }; }
      if (method === "home") return { ok: true, data: F.root };
      return F.call(method, args);
    });
    /* ---- permissões: a resposta do pedido, a lista e a revogação (só o quadro principal do OD) ---- */
    ipcMain.handle("od:perm-answer", (e, id, allow, remember) => { if (!main(e)) return false; for (const v of permPending.values()) if (v.id === id) { v.finish(!!allow, !!remember); return true; } return false; });
    ipcMain.handle("od:perms", (e, method, args) => {
      if (!main(e)) return { ok: false, error: "denied" }; args = Array.isArray(args) ? args : [];
      if (method === "list") return { ok: true, data: readCfg().perms || {} };
      if (method === "revoke") { const [k, perm] = args.map(String); if (!/^(app|site):[a-z0-9_.-]+$/i.test(k) || !(PERM_ASK.has(perm))) return { ok: false, error: "bad" }; permSet(k, perm, ""); return { ok: true, data: readCfg().perms || {} }; }
      if (method === "reset") { const c = readCfg(); delete c.perms; writeCfg(c); return { ok: true, data: {} }; }
      return { ok: false, error: "unknown" };
    });
    /* ---- atualização segura da parte web (ver desktop/updater.js) ---- */
    const updUrl = () => process.env.OD_UPDATE_URL || readCfg().updateUrl || "";
    ipcMain.handle("od:update", async (e, method, args) => {
      if (!main(e) || typeof method !== "string") return { ok: false, error: "denied" }; args = Array.isArray(args) ? args : [];
      try {
        switch (method) {
          case "status": return { ok: true, data: Object.assign(upd.status(), { url: updUrl(), envUrl: !!process.env.OD_UPDATE_URL, bootRolled: bootInfo.rolledBack || null }) };
          case "setUrl": { const v = String(args[0] || "").trim(); if (v && !upd.okUrl(v)) return { ok: false, error: "url" }; const c = readCfg(); if (v) c.updateUrl = v; else delete c.updateUrl; writeCfg(c); return { ok: true, data: v }; }
          case "check": return { ok: true, data: await upd.check(updUrl()) };
          case "download": return { ok: true, data: await upd.download(updUrl(), p => { try { win && win.webContents.send("od:update-progress", p); } catch (x) {} }) };
          case "apply": return { ok: true, data: upd.apply() };
          case "rollback": return { ok: true, data: upd.rollback() };
          case "confirm": return { ok: true, data: upd.confirm() };
          case "dismiss": return { ok: true, data: upd.dismissRolled() };
          case "restart": setTimeout(() => { if (!process.env.OD_TEST_NORELAUNCH) app.relaunch(); app.exit(0); }, 150); return { ok: true, data: true };
        }
      } catch (err) { return { ok: false, error: err && err.code || "fail", msg: String(err && err.message || err).slice(0, 200) }; }
      return { ok: false, error: "unknown" };
    });
    /* ---- programas nativos dentro das abas (só no OnlineDesktop OS com sway; ver desktop/native.js) ---- */
    let nat = null, natActive = false;
    if (sys.osMode && process.env.SWAYSOCK) {
      nat = createNative({ sock: process.env.SWAYSOCK, odPid: process.pid, emit: o => { try { if (win && !win.isDestroyed()) win.webContents.send("od:native-event", o); } catch (x) {} } });
      nat.start().then(r => { if (!r.ok) console.warn("sway indisponível:", r.error, r.msg || ""); }).catch(() => {});
    }
    ipcMain.handle("od:native", async (e, method, args) => {
      if (!main(e) || typeof method !== "string") return { ok: false, error: "denied" };
      if (!sys.osMode) return { ok: false, error: "notos" };
      args = Array.isArray(args) ? args : [];
      if (method === "status") return { ok: true, data: { available: !!(nat && nat.available()) } };
      if (!nat || !nat.available()) return { ok: false, error: "nosway" };
      try {
        if (method === "list") { const lang = ["pt-BR", "en", "es"].includes(args[0]) ? args[0] : "pt-BR"; return { ok: true, data: nat.list(lang).map(x => ({ id: x.id, name: x.name, comment: x.comment, cats: x.cats })) }; }
        if (method === "icons") { const out = {}; for (const id of (Array.isArray(args[0]) ? args[0] : []).slice(0, 40)) { const i = nat.icon(String(id)); if (i) out[id] = i; } return { ok: true, data: out }; }
        if (method === "launch") return nat.launch(String(args[0] || ""), ["pt-BR", "en", "es"].includes(args[1]) ? args[1] : undefined);
        if (method === "show") { const ok = await nat.show(String(args[0] || ""), args[1]); natActive = !!ok; return { ok: !!ok, data: !!ok }; }
        if (method === "hide") { natActive = false; await nat.hide(); return { ok: true, data: true }; }
        if (method === "close") return { ok: true, data: await nat.closeTab(String(args[0] || "")) };
        if (method === "fsoff") return { ok: true, data: await nat.setFullscreenOff(String(args[0] || "")) };
        if (method === "state") return { ok: true, data: nat.state() };
      } catch (err) { return { ok: false, error: "fail", msg: String(err && err.message || err).slice(0, 160) }; }
      return { ok: false, error: "unknown" };
    });
    /* ---- gerenciador de tarefas (só no OnlineDesktop OS; lê /proc) ---- */
    let procs = null;
    const odPids = () => { try { return app.getAppMetrics().map(m => m.pid).concat([process.pid]); } catch (x) { return [process.pid]; } };
    ipcMain.handle("od:tasks", async (e, method, args) => {
      if (!main(e) || typeof method !== "string") return { ok: false, error: "denied" };
      if (!sys.osMode || process.platform !== "linux") return { ok: false, error: "notos" };
      args = Array.isArray(args) ? args : [];
      procs = procs || createProcs({ protect: odPids });
      try {
        if (method === "sample") {
          const s = procs.sample(), own = new Set(odPids()), roots = nat ? nat.roots() : [], ix = procs.index(s.list);
          const tabOf = new Map(); for (const r of roots) for (const p of r.pids) { tabOf.set(p, r); for (const d of procs.descendants(p, s.list)) if (!tabOf.has(d)) tabOf.set(d, r); }
          const apps = [{ id: "od", name: "OnlineDesktop", od: true, pids: [...own], cpu: 0, rss: 0, threads: 0 }].concat(roots.map(r => ({ id: r.tab, name: r.name, tab: r.tab, pids: [], cpu: 0, rss: 0, threads: 0, root: r.pids[0] })));
          const byId = new Map(apps.map(a => [a.id, a]));
          const list = s.list.map(p => {
            const r = tabOf.get(p.pid), a = own.has(p.pid) ? byId.get("od") : r ? byId.get(r.tab) : null;
            if (a) { a.cpu += p.cpu; a.rss += p.rss; a.threads += p.threads; if (!a.pids.includes(p.pid)) a.pids.push(p.pid); }
            return { pid: p.pid, ppid: p.ppid, name: p.name, cmd: p.cmd.slice(0, 200), state: p.state, cpu: p.cpu, rss: p.rss, threads: p.threads, nice: p.nice, uid: p.uid, ior: Math.round(p.ior), iow: Math.round(p.iow), kernel: p.kernel, zombie: p.zombie, app: a ? a.id : "" };
          });
          for (const a of apps) a.cpu = Math.round(a.cpu * 10) / 10;
          return { ok: true, data: { at: s.at, sys: s.sys, list, apps, me: process.getuid ? process.getuid() : -1 } };
        }
        if (method === "kill") { const pid = Number(args[0]); if (!Number.isInteger(pid)) return { ok: false, error: "bad" }; return { ok: true, data: await procs.kill(pid, args[1] === "kill" ? "kill" : "term") }; }
        if (method === "pause" || method === "resume") { const pid = Number(args[0]); if (!Number.isInteger(pid)) return { ok: false, error: "bad" }; return { ok: true, data: procs.signal(pid, method) }; }
        if (method === "killTab") {
          const id = String(args[0] || ""), force = args[1] === "kill", r = nat && nat.roots().find(x => x.tab === id); if (!r) return { ok: false, error: "gone" };
          const res = []; for (const p of r.pids) res.push(await procs.kill(p, force ? "kill" : "term"));    // a aba do OD mostra "foi fechado" quando as janelas somem const bad = res.find(x => !x.ok && x.error !== "gone");
          return { ok: true, data: bad || { ok: true, killed: res.flatMap(x => x.killed || []) } };
        }
      } catch (err) { return { ok: false, error: "fail", msg: String(err && err.message || err).slice(0, 160) }; }
      return { ok: false, error: "unknown" };
    });
    app.on("before-quit", () => { try { nat && nat.stop(); } catch (x) {} });
    /* no OS, com programa nativo na frente, F11 do OD não pode pôr a janela do OD em tela cheia (o sway esconderia as janelas flutuantes dos programas) */
    if (sys.osMode) win_f11_guard = () => natActive;
    ipcMain.handle("od:program-running", e => main(e) ? Object.keys(running).filter(k => running[k].exitCode === null) : []);
    createWindow();
    app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
