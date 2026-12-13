/* Ponte segura: o OD (e só ele) enxerga window.odDesktop. Nenhum acesso a Node. */
const { contextBridge, ipcRenderer } = require("electron");
const inv = (c, ...a) => ipcRenderer.invoke(c, ...a);
const fsListeners = new Set(), pgListeners = new Set();
ipcRenderer.on("od:program-state", (e, o) => pgListeners.forEach(f => { try { f(o); } catch (x) {} }));
ipcRenderer.on("od:fullscreen", (e, v) => fsListeners.forEach(f => { try { f(v); } catch (x) {} }));
contextBridge.exposeInMainWorld("odDesktop", {
  isDesktop: true,
  info: () => inv("od:info"),
  fullscreen: v => inv("od:fullscreen", v),
  onFullscreen: f => { fsListeners.add(f); return () => fsListeners.delete(f); },
  quit: () => inv("od:quit"),
  minimize: () => inv("od:minimize"),
  openExternal: u => inv("od:open-external", u),
  notify: (title, body, silent) => inv("od:notify", { title, body, silent }),
  autostart: on => inv("od:autostart", on),
  clearCache: () => inv("od:clear-cache"),
  programPick: () => inv("od:program-pick"),
  programLaunch: o => inv("od:program-launch", o),
  programStop: id => inv("od:program-stop", id),
  programRunning: () => inv("od:program-running"),
  sys: (method, ...args) => inv("od:sys", method, args),
  onProgram: f => { pgListeners.add(f); return () => pgListeners.delete(f); }
});
