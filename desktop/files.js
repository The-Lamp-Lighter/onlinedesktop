/* OnlineDesktop — desktop/files.js
   Arquivos REAIS do computador (modo sistema): uma pasta "casa" (home) onde o OD lê e escreve.
   Regras de segurança (tudo é conferido aqui, no processo principal, nunca no navegador):
   - todo caminho é RELATIVO à casa; "..", ".", barra invertida, NUL e nomes longos são recusados;
   - antes de tocar em qualquer coisa, o caminho real (realpath) precisa continuar dentro da casa (links simbólicos para fora são recusados);
   - gravação atômica (arquivo temporário + rename); renomear/mover/copiar nunca sobrescrevem um arquivo existente;
   - "excluir" manda para a lixeira (.Trash/files + .Trash/info), que o usuário esvazia depois. */
"use strict";
const fs = require("fs"), fsp = fs.promises, path = require("path"), crypto = require("crypto");
const MAX_READ = 768 * 1024 * 1024, MAX_SCAN = 150000, TRASH = ".Trash";
const E = (code, msg) => Object.assign(new Error(msg || code), { code });
const rid = () => crypto.randomBytes(6).toString("hex");

function createFiles(opts) {
  const home = path.resolve(opts.home);
  fs.mkdirSync(home, { recursive: true });
  const root = fs.realpathSync(home);
  const inside = p => p === root || p.startsWith(root + path.sep);

  function segs(rel) {
    if (typeof rel !== "string" || rel.includes("\0") || rel.length > 4000) throw E("bad");
    const parts = rel.split("/").filter(s => s !== "");
    for (const s of parts) if (s === "." || s === ".." || s.length > 255 || s.includes("\\")) throw E("bad");
    return parts;
  }
  const abs = rel => path.join(root, ...segs(rel));
  /* garante que o caminho (mesmo que ainda não exista) fica dentro da casa depois de resolver os links */
  async function guard(rel) {
    const p = abs(rel); let cur = p; const tail = [];
    for (;;) {
      try { const real = await fsp.realpath(cur); if (!inside(real)) throw E("outside"); return p; }
      catch (e) {
        if (e.code === "ENOENT") { const up = path.dirname(cur); if (up === cur) throw E("outside"); tail.unshift(path.basename(cur)); cur = up; }
        else throw e;
      }
    }
  }
  const trashRoot = () => path.join(root, TRASH);
  const reserved = rel => { const s = segs(rel); return s[0] === TRASH; };
  const exists = async p => { try { await fsp.lstat(p); return true; } catch (e) { return false; } };

  async function scan() {
    const entries = []; let truncated = false; const q = [""];
    while (q.length) {
      const rel = q.shift(); let list;
      try { list = await fsp.readdir(rel ? abs(rel) : root, { withFileTypes: true }); } catch (e) { continue; }
      for (const d of list) {
        if (d.name.startsWith(".") || d.isSymbolicLink()) continue;
        if (!d.isDirectory() && !d.isFile()) continue;
        const p = rel ? rel + "/" + d.name : d.name;
        if (entries.length >= MAX_SCAN) { truncated = true; break; }
        let s; try { s = await fsp.stat(abs(p)); } catch (e) { continue; }
        entries.push({ p, d: d.isDirectory() ? 1 : 0, s: d.isDirectory() ? 0 : s.size, t: Math.round(s.mtimeMs), c: Math.round(s.birthtimeMs || s.ctimeMs) });
        if (d.isDirectory()) q.push(p);
      }
      if (truncated) break;
    }
    const trash = [];
    try {
      for (const f of await fsp.readdir(path.join(trashRoot(), "info"))) {
        if (!f.endsWith(".json")) continue;
        try {
          const i = JSON.parse(await fsp.readFile(path.join(trashRoot(), "info", f), "utf8"));
          if (!/^[a-f0-9]{12}$/.test(i.id)) continue;
          const fp = path.join(trashRoot(), "files", i.id); const s = await fsp.stat(fp).catch(() => null); if (!s) continue;
          trash.push({ id: i.id, n: String(i.name || ""), from: String(i.from || ""), t: +i.t || 0, d: s.isDirectory() ? 1 : 0, s: s.isDirectory() ? 0 : s.size });
        } catch (e) {}
      }
    } catch (e) {}
    return { entries, trash, truncated };
  }
  async function read(rel) {
    if (reserved(rel)) throw E("bad"); const p = await guard(rel); const s = await fsp.stat(p);
    if (s.isDirectory()) throw E("isdir"); if (s.size > MAX_READ) throw E("toobig");
    return fsp.readFile(p);
  }
  async function write(rel, data) {
    if (reserved(rel) || !segs(rel).length) throw E("bad"); const p = await guard(rel);
    let b; if (typeof data === "string") b = Buffer.from(data, "utf8"); else if (data && (data instanceof Uint8Array || ArrayBuffer.isView(data))) b = Buffer.from(data.buffer, data.byteOffset, data.byteLength); else if (data instanceof ArrayBuffer) b = Buffer.from(data); else throw E("bad");
    try { if ((await fsp.stat(p)).isDirectory()) throw E("isdir"); } catch (e) { if (e.code === "isdir") throw e; }
    await fsp.mkdir(path.dirname(p), { recursive: true });
    const tmp = p + ".odtmp-" + rid();
    try { await fsp.writeFile(tmp, b); await fsp.rename(tmp, p); } catch (e) { try { await fsp.rm(tmp, { force: true }); } catch (x) {} throw e; }
    return true;
  }
  async function mkdir(rel) { if (reserved(rel) || !segs(rel).length) throw E("bad"); await fsp.mkdir(await guard(rel), { recursive: true }); return true; }
  async function move(from, to) {
    if (reserved(from) || reserved(to) || !segs(from).length || !segs(to).length) throw E("bad");
    const a = await guard(from), b = await guard(to);
    if (b === a) return true; if (b.startsWith(a + path.sep)) throw E("into-self");
    if (await exists(b)) throw E("exists");
    await fsp.mkdir(path.dirname(b), { recursive: true });
    try { await fsp.rename(a, b); } catch (e) { if (e.code === "EXDEV") { await fsp.cp(a, b, { recursive: true, errorOnExist: true, force: false }); await fsp.rm(a, { recursive: true, force: true }); } else throw e; }
    return true;
  }
  async function copy(from, to) {
    if (reserved(from) || reserved(to) || !segs(from).length || !segs(to).length) throw E("bad");
    const a = await guard(from), b = await guard(to);
    if (b === a || b.startsWith(a + path.sep)) throw E("into-self"); if (await exists(b)) throw E("exists");
    await fsp.mkdir(path.dirname(b), { recursive: true });
    await fsp.cp(a, b, { recursive: true, errorOnExist: true, force: false, verbatimSymlinks: true });
    return true;
  }
  async function trash(rel, id) {
    if (!/^[a-f0-9]{12}$/.test(String(id)) || reserved(rel) || !segs(rel).length) throw E("bad");
    const a = await guard(rel); const s = await fsp.lstat(a);
    await fsp.mkdir(path.join(trashRoot(), "files"), { recursive: true }); await fsp.mkdir(path.join(trashRoot(), "info"), { recursive: true });
    const dest = path.join(trashRoot(), "files", id);
    await fsp.writeFile(path.join(trashRoot(), "info", id + ".json"), JSON.stringify({ id, name: path.basename(a), from: segs(rel).join("/"), t: Date.now(), d: s.isDirectory() ? 1 : 0 }));
    try { await fsp.rename(a, dest); } catch (e) { if (e.code === "EXDEV") { await fsp.cp(a, dest, { recursive: true }); await fsp.rm(a, { recursive: true, force: true }); } else { await fsp.rm(path.join(trashRoot(), "info", id + ".json"), { force: true }); throw e; } }
    return true;
  }
  async function restore(id, to) {
    if (!/^[a-f0-9]{12}$/.test(String(id)) || reserved(to) || !segs(to).length) throw E("bad");
    const src = path.join(trashRoot(), "files", id), b = await guard(to);
    if (!(await exists(src))) throw E("missing"); if (await exists(b)) throw E("exists");
    await fsp.mkdir(path.dirname(b), { recursive: true }); await fsp.rename(src, b); await fsp.rm(path.join(trashRoot(), "info", id + ".json"), { force: true }); return true;
  }
  async function purge(id) {
    if (!/^[a-f0-9]{12}$/.test(String(id))) throw E("bad");
    await fsp.rm(path.join(trashRoot(), "files", id), { recursive: true, force: true }); await fsp.rm(path.join(trashRoot(), "info", id + ".json"), { force: true }); return true;
  }
  async function open(rel) { if (reserved(rel)) throw E("bad"); const p = await guard(rel); if (!opts.openPath) throw E("unsupported"); const err = await opts.openPath(p); if (err) throw E("open", err); return true; }
  async function statfs() { try { const s = await fsp.statfs(root); return { total: s.blocks * s.bsize, free: s.bavail * s.bsize }; } catch (e) { return { total: 0, free: 0 }; } }
  let watcher = null, tm = 0;
  function watch(cb) {
    if (watcher) return true;
    try { watcher = fs.watch(root, { recursive: true }, (ev, name) => { if (name && String(name).split(/[\\/]/)[0] === TRASH) return; clearTimeout(tm); tm = setTimeout(cb, 450); }); watcher.on("error", () => { watcher = null; }); return true; }
    catch (e) { watcher = null; return false; }
  }
  function close() { try { if (watcher) watcher.close(); } catch (e) {} watcher = null; clearTimeout(tm); }
  const METHODS = { scan, read, write, mkdir, move, copy, trash, restore, purge, open, statfs };
  async function call(method, args) {
    if (!Object.prototype.hasOwnProperty.call(METHODS, method)) return { ok: false, error: "unknown" };
    try { return { ok: true, data: await METHODS[method](...(Array.isArray(args) ? args : [])) }; }
    catch (e) { return { ok: false, error: e && e.code && !/^E[A-Z]+$/.test(e.code) ? e.code : (e && e.code) || "fail", msg: String(e && e.message || e).slice(0, 200) }; }
  }
  return { home, root, call, watch, close, methods: Object.keys(METHODS) };
}
module.exports = { createFiles };
