/* OnlineDesktop — aplicativo de desktop (Electron).
   Objetivo: abrir QUALQUER app e QUALQUER site dentro do OD, sem as travas do navegador:
   - libera sites que proíbem ser colocados em quadro (X-Frame-Options / CSP frame-ancestors);
   - mantém cookies funcionando dentro dos quadros (SameSite=None; Secure);
   - apresenta-se como Chrome (sem a palavra "Electron");
   - captura o som do sistema (Windows) sem a barra de compartilhamento;
   - expõe uma ponte pequena e segura (window.odDesktop) para o OD. */
const { app, BrowserWindow, session, shell, protocol, net, ipcMain, Notification, Menu, dialog } = require("electron");
const path = require("path"), fs = require("fs"), { pathToFileURL } = require("url"), cp = require("child_process");
const { createSystem } = require("./system");

const APP_DIR = path.join(__dirname, "app");
const SCHEME = "od";


protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, bypassCSP: false } }]);

const CHROME_VERSION = process.versions.chrome;
const UA = (process.platform === "win32" ? "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" : process.platform === "darwin" ? "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" : "Mozilla/5.0 (X11; Linux x86_64)")
  + ` AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_VERSION} Safari/537.36`;

let win = null;
const cfgFile = () => path.join(app.getPath("userData"), "od-desktop.json");
const DEV_URL = (process.env.OD_URL || (function () { try { return JSON.parse(fs.readFileSync(path.join(app.getPath("userData"), "od-desktop.json"), "utf8")).url || ""; } catch (e) { return ""; } })() || "").replace(/\/+$/, ""); /* opcional: carregar o OD de um endereço (ex.: seu GitHub Pages) para atualizar sozinho */
function readCfg() { try { return JSON.parse(fs.readFileSync(cfgFile(), "utf8")); } catch (e) { return {}; } }
function writeCfg(c) { try { fs.writeFileSync(cfgFile(), JSON.stringify(c)); } catch (e) {} }

function mime(f) {
  return ({ ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".mp4": "video/mp4", ".webm": "video/webm", ".wasm": "application/wasm", ".txt": "text/plain" })[path.extname(f).toLowerCase()] || "application/octet-stream";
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
  /* 3) permissões: o OD é seu; os sites dentro dele podem pedir câmera, microfone etc. */
  const OK = new Set(["media", "mediaKeySystem", "clipboard-read", "clipboard-sanitized-write", "fullscreen", "notifications", "pointerLock", "window-management", "display-capture", "midi", "geolocation", "idle-detection", "speaker-selection", "fileSystem", "file-system"]);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(OK.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => OK.has(perm));
  /* 4) compartilhar tela/áudio: sem janela de escolha. No Windows captura o som do sistema (loopback) */
  ses.setDisplayMediaRequestHandler(async (req, cb) => {
    try {
      const { desktopCapturer } = require("electron");
      const srcs = await desktopCapturer.getSources({ types: ["screen"] });
      const ok = { video: srcs[0] };
      if (process.platform === "win32") ok.audio = "loopback";
      cb(ok);
    } catch (e) { cb({}); }
  }, { useSystemPicker: false });
}

function createWindow() {
  const cfg = readCfg();
  win = new BrowserWindow({
    width: cfg.w || 1366, height: cfg.h || 820, minWidth: 900, minHeight: 600,
    backgroundColor: "#14102a", title: "OnlineDesktop", autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false, backgroundThrottling: false, autoplayPolicy: "no-user-gesture-required" }
  });
  if (cfg.max) win.maximize();
  if (cfg.fs) win.setFullScreen(true);
  Menu.setApplicationMenu(null);
  win.loadURL(DEV_URL ? DEV_URL + "/index.html" : `${SCHEME}://app/index.html`);
  win.on("close", () => { const b = win.getNormalBounds(); writeCfg(Object.assign(readCfg(), { w: b.width, h: b.height, max: win.isMaximized(), fs: win.isFullScreen() })); });
  /* links que pedem uma janela nova (target=_blank, window.open): abrem no navegador do sistema, só http(s) */
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: "deny" }; });
  /* a janela principal nunca navega para fora do OD */
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith(`${SCHEME}://`) && (!DEV_URL || !url.startsWith(DEV_URL))) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  /* downloads: o Electron já mostra "Salvar como" */
  win.webContents.session.on("will-download", () => {});
  win.webContents.on("before-input-event", (e, i) => { if (i.type === "keyDown" && i.key === "F11") { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } });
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
if (!gotLock) app.quit();
else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
  app.whenReady().then(() => {
    protocol.handle(SCHEME, req => {
      const u = new URL(req.url);
      let p = decodeURIComponent(u.pathname); if (p === "/" || p === "") p = "/index.html";
      const f = path.normalize(path.join(APP_DIR, p));
      if (!f.startsWith(APP_DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("Not found", { status: 404 });
      if (process.env.OD_TEST_NOFSA && /od-lock\.js$/.test(f)) { /* só para testes automáticos: sem o seletor de arquivos nativo */
        return new Response(fs.readFileSync(f, "utf8").replace('typeof window.showOpenFilePicker === "function"', "false").replace('typeof window.showSaveFilePicker === "function"', "false"), { headers: { "Content-Type": "text/javascript" } });
      }
      return net.fetch(pathToFileURL(f).toString()).then(r => new Response(r.body, { status: 200, headers: { "Content-Type": mime(f), "Cache-Control": "no-cache" } }));
    });
    setupSession(session.defaultSession);
    /* ponte: só responde ao OD */
    const own = e => { const u = e.senderFrame && e.senderFrame.url || ""; return u.startsWith(`${SCHEME}://app/`) || (DEV_URL && u.startsWith(DEV_URL)); };
    ipcMain.handle("od:info", e => own(e) ? { app: "OnlineDesktop", version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform, arch: process.arch, fullscreen: !!(win && win.isFullScreen()), autostart: app.getLoginItemSettings().openAtLogin, loopback: process.platform === "win32" } : null);
    ipcMain.handle("od:fullscreen", (e, v) => { if (!own(e) || !win) return false; win.setFullScreen(v === undefined ? !win.isFullScreen() : !!v); return win.isFullScreen(); });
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
    ipcMain.handle("od:program-running", e => main(e) ? Object.keys(running).filter(k => running[k].exitCode === null) : []);
    createWindow();
    app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
