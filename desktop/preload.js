/* Ponte segura: o OD (e só ele) enxerga window.odDesktop. Nenhum acesso a Node. */
const { contextBridge, ipcRenderer } = require("electron");
const inv = (c, ...a) => ipcRenderer.invoke(c, ...a);
const fsListeners = new Set(), pgListeners = new Set(), chgListeners = new Set(), askListeners = new Set(), upListeners = new Set();
ipcRenderer.on("od:update-progress", (e, o) => upListeners.forEach(f => { try { f(o); } catch (x) {} }));
ipcRenderer.on("od:perm-ask", (e, o) => askListeners.forEach(f => { try { f(o); } catch (x) {} }));
ipcRenderer.on("od:fs-changed", () => chgListeners.forEach(f => { try { f(); } catch (x) {} }));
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
  onPermAsk: f => { askListeners.add(f); return () => askListeners.delete(f); },
  permAnswer: (id, allow, remember) => inv("od:perm-answer", id, allow, remember),
  perms: (method, ...args) => inv("od:perms", method, args),
  update: (method, ...args) => inv("od:update", method, args),
  onUpdateProgress: f => { upListeners.add(f); return () => upListeners.delete(f); },
  os: (method, ...args) => inv("od:os", method, args),
  perf: (method, ...args) => inv("od:perf", method, args),
  term: (method, ...args) => inv("od:term", method, args),
  onTerm: cb => { const f = (e, o) => cb(o); ipcRenderer.on("od:term-event", f); return () => ipcRenderer.removeListener("od:term-event", f); },
  tasks: (method, ...args) => inv("od:tasks", method, args),
  native: (method, ...args) => inv("od:native", method, args),
  onNative: cb => { const f = (e, o) => cb(o); ipcRenderer.on("od:native-event", f); return () => ipcRenderer.removeListener("od:native-event", f); },
  fs: (method, ...args) => inv("od:fs", method, args),
  onFsChanged: f => { chgListeners.add(f); return () => chgListeners.delete(f); },
  onProgram: f => { pgListeners.add(f); return () => pgListeners.delete(f); }
});
