/* OnlineDesktop — desktop/updater.js
   Atualização SEGURA da parte web do OD (a casca Electron muda raramente e é baixada à parte).
   Como funciona:
   1. o site publica "update-manifest.json": versão + lista de arquivos com tamanho e SHA-256;
   2. o OD baixa só o que mudou para uma pasta temporária e confere o hash de CADA arquivo (nada de caminho com "..", nada fora da lista);
   3. só se tudo bateu, a pasta vira uma versão instalada (rename atômico) e o OD é reiniciado nela;
   4. a versão nova precisa "confirmar" que iniciou bem; se falhar 3 vezes seguidas, o OD volta sozinho para a anterior;
   5. a versão anterior fica guardada para "Voltar à versão anterior".
   Só endereços https (ou localhost, para testes) e nunca troca para uma versão mais antiga sem o usuário pedir. */
"use strict";
const fs = require("fs"), fsp = fs.promises, path = require("path"), crypto = require("crypto");
const MAX_FILE = 60 * 1048576, MAX_TOTAL = 500 * 1048576, MAX_FILES = 5000, MAX_MANIFEST = 4 * 1048576, TRIES = 3;
const EXT = new Set("html js css json svg png jpg jpeg webp gif ico woff2 woff ttf mp3 ogg wav mp4 webm wasm txt glb md".split(" "));
const E = (code, msg) => Object.assign(new Error(msg || code), { code });
const semver = v => /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(String(v)) ? String(v).split(".").map(Number) : null;
const cmp = (a, b) => { const x = semver(a), y = semver(b); if (!x || !y) return 0; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

function okUrl(u) {
  let x; try { x = new URL(u); } catch (e) { return null; }
  if (x.username || x.password) return null;
  if (x.protocol === "https:") return x;
  if (x.protocol === "http:" && /^(127\.0\.0\.1|localhost|\[::1\])$/.test(x.hostname)) return x;
  return null;
}
function safeRel(p) {
  if (typeof p !== "string" || !p || p.length > 200 || p.startsWith("/") || p.includes("\\") || p.includes("\0") || !/^[A-Za-z0-9._\-\/ ]+$/.test(p)) return false;
  const parts = p.split("/"); if (parts.some(s => s === "" || s === "." || s === ".." || s.startsWith(".") && s !== ".nojekyll")) return false;
  const m = /\.([A-Za-z0-9]+)$/.exec(p); if (p.endsWith(".nojekyll")) return true; return !!m && EXT.has(m[1].toLowerCase());
}
function validateManifest(m) {
  if (!m || typeof m !== "object" || m.format !== 1) throw E("manifest", "formato desconhecido");
  if (!semver(m.version)) throw E("manifest", "versão inválida");
  if (m.minShell !== undefined && !semver(m.minShell)) throw E("manifest", "minShell inválido");
  const files = m.files; if (!files || typeof files !== "object" || Array.isArray(files)) throw E("manifest", "sem arquivos");
  const keys = Object.keys(files); if (!keys.length || keys.length > MAX_FILES) throw E("manifest", "quantidade de arquivos");
  let total = 0;
  for (const k of keys) {
    const f = files[k];
    if (!safeRel(k)) throw E("manifest", "caminho recusado: " + k);
    if (!f || !/^[a-f0-9]{64}$/.test(f.sha256) || !Number.isInteger(f.size) || f.size < 0 || f.size > MAX_FILE) throw E("manifest", "entrada inválida: " + k);
    total += f.size;
  }
  if (total > MAX_TOTAL) throw E("manifest", "tamanho total");
  if (!files["index.html"]) throw E("manifest", "sem index.html");
  return { total, count: keys.length };
}

function createUpdater(o) {
  const root = path.join(o.userData, "updates"), stateFile = path.join(root, "state.json"), bundles = path.join(root, "v");
  const doFetch = o.fetch || globalThis.fetch, shell = o.shellVersion, appDir = o.appDir;
  const readState = () => { try { const s = JSON.parse(fs.readFileSync(stateFile, "utf8")); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } };
  const writeState = s => { fs.mkdirSync(root, { recursive: true }); const t = stateFile + ".tmp"; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, stateFile); };
  const builtIn = () => { try { const m = /OD_VERSION\s*=\s*"([^"]+)"/.exec(fs.readFileSync(path.join(appDir, "js", "od-data.js"), "utf8")); return m ? m[1] : ""; } catch (e) { return ""; } };
  const dirOk = d => { try { return !!d && fs.statSync(path.join(d, "index.html")).isFile(); } catch (e) { return false; } };
  let running = { version: builtIn(), dir: appDir, updated: false };

  /* chamado uma vez ao iniciar o app: decide de qual pasta o OD será servido */
  function boot() {
    const s = readState(); let rolled = null;
    if (s.current && (!dirOk(s.current.dir) || (!s.current.confirmed && (s.current.tries || 0) >= TRIES))) {
      rolled = { from: s.current.version, to: s.prev && dirOk(s.prev.dir) ? s.prev.version : builtIn(), reason: dirOk(s.current.dir) ? "failed" : "missing", at: Date.now() };
      s.current = s.prev && dirOk(s.prev.dir) ? s.prev : null; s.prev = null; s.rolled = rolled;
      if (s.current) { s.current.confirmed = true; s.current.tries = 0; }
    }
    if (s.current && dirOk(s.current.dir)) {
      if (!s.current.confirmed) s.current.tries = (s.current.tries || 0) + 1;
      writeState(s); running = { version: s.current.version, dir: s.current.dir, updated: true };
    } else { if (rolled) writeState(s); running = { version: builtIn(), dir: appDir, updated: false }; }
    return Object.assign({ rolledBack: rolled }, running);
  }
  function confirm() { const s = readState(); if (s.current && s.current.dir === running.dir && !s.current.confirmed) { s.current.confirmed = true; s.current.tries = 0; writeState(s); } return true; }
  function status() {
    const s = readState();
    return { running: running.version, builtIn: builtIn(), shell, updated: running.updated, confirmed: !s.current || !!s.current.confirmed, pending: s.pending ? { version: s.pending.version } : null,
      prev: s.prev && dirOk(s.prev.dir) ? s.prev.version : (s.current ? builtIn() : null), rolled: s.rolled || null, last: s.last || 0 };
  }
  function dismissRolled() { const s = readState(); delete s.rolled; writeState(s); return true; }

  async function get(u, base, max, timeout) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeout || 25000);
    try {
      const r = await doFetch(u, { signal: ac.signal, redirect: "follow", headers: { "Cache-Control": "no-cache" } });
      if (!r.ok) throw E("http", "HTTP " + r.status);
      if (r.url) { const f = okUrl(r.url); if (!f || f.origin !== base.origin) throw E("redirect", "redirecionamento recusado"); }
      const len = Number(r.headers.get("content-length") || 0); if (len > max) throw E("toobig");
      const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > max) throw E("toobig"); return buf;
    } catch (e) { if (e.name === "AbortError") throw E("timeout"); throw e; } finally { clearTimeout(t); }
  }
  const baseOf = url => { const x = okUrl(url); if (!x) throw E("url", "endereço inválido (use https://)"); const b = new URL(x.href); b.search = ""; b.hash = ""; if (!b.pathname.endsWith("/")) b.pathname += "/"; return b; };

  async function check(url) {
    const base = baseOf(url), buf = await get(new URL("update-manifest.json", base).href, base, MAX_MANIFEST, 20000);
    let m; try { m = JSON.parse(buf.toString("utf8")); } catch (e) { throw E("manifest", "manifest ilegível"); }
    const info = validateManifest(m); const s = readState(); s.last = Date.now(); writeState(s);
    const needShell = m.minShell && cmp(shell, m.minShell) < 0;
    return { version: m.version, current: running.version, available: cmp(m.version, running.version) > 0 && !needShell, newer: cmp(m.version, running.version) > 0, needShell: !!needShell, minShell: m.minShell || "", files: info.count, bytes: info.total, notes: typeof m.notes === "string" ? m.notes.slice(0, 600) : "" };
  }
  async function download(url, onProgress) {
    const base = baseOf(url), buf = await get(new URL("update-manifest.json", base).href, base, MAX_MANIFEST, 20000);
    let m; try { m = JSON.parse(buf.toString("utf8")); } catch (e) { throw E("manifest"); }
    validateManifest(m);
    if (cmp(m.version, running.version) <= 0) throw E("old", "essa versão não é mais nova que a atual");
    if (m.minShell && cmp(shell, m.minShell) < 0) throw E("shell", "precisa de um app mais novo");
    fs.mkdirSync(bundles, { recursive: true });
    const stage = path.join(root, "tmp-" + crypto.randomBytes(5).toString("hex")); await fsp.mkdir(stage, { recursive: true });
    const keys = Object.keys(m.files); let done = 0, fromNet = 0, reused = 0;
    try {
      for (const k of keys) {
        const f = m.files[k], dest = path.join(stage, ...k.split("/"));
        if (!dest.startsWith(stage + path.sep)) throw E("path", k);
        await fsp.mkdir(path.dirname(dest), { recursive: true });
        let data = null;
        try { const loc = path.join(running.dir, ...k.split("/")); const st = await fsp.stat(loc); if (st.isFile() && st.size === f.size) { const b = await fsp.readFile(loc); if (sha(b) === f.sha256) { data = b; reused++; } } } catch (e) {}
        if (!data) {
          data = await get(new URL(k.split("/").map(encodeURIComponent).join("/"), base).href, base, MAX_FILE, 60000);
          if (data.length !== f.size) throw E("size", "tamanho diferente: " + k);
          if (sha(data) !== f.sha256) throw E("hash", "conteúdo não confere: " + k);
          fromNet += data.length;
        }
        await fsp.writeFile(dest, data); done++; if (onProgress) onProgress({ done, total: keys.length, bytes: fromNet });
      }
      const fin = path.join(bundles, m.version); await fsp.rm(fin, { recursive: true, force: true }); await fsp.rename(stage, fin);
      const s = readState(); s.pending = { version: m.version, dir: fin, at: Date.now() }; writeState(s);
      return { version: m.version, files: keys.length, reused, bytes: fromNet };
    } catch (e) { await fsp.rm(stage, { recursive: true, force: true }).catch(() => {}); throw e; }
  }
  /* troca a versão ativa (vale no próximo início) */
  function apply() {
    const s = readState(); if (!s.pending || !dirOk(s.pending.dir)) throw E("nopending");
    s.prev = s.current && dirOk(s.current.dir) ? s.current : null; if (s.prev) s.prev.confirmed = true;
    s.current = { version: s.pending.version, dir: s.pending.dir, tries: 0, confirmed: false }; delete s.pending; delete s.rolled; writeState(s);
    return { version: s.current.version };
  }
  function rollback() {
    const s = readState(); if (!s.current) throw E("noprev");
    const back = s.prev && dirOk(s.prev.dir) ? s.prev : null; const from = s.current.version;
    s.current = back ? Object.assign({}, back, { confirmed: true, tries: 0 }) : null; s.prev = null; s.rolled = { from, to: back ? back.version : builtIn(), reason: "manual", at: Date.now() }; writeState(s);
    return { to: s.rolled.to };
  }
  function cleanup() {
    try { const s = readState(), keep = new Set([s.current && s.current.dir, s.prev && s.prev.dir, s.pending && s.pending.dir].filter(Boolean).map(d => path.resolve(d)));
      for (const d of fs.readdirSync(bundles)) { const p = path.resolve(bundles, d); if (!keep.has(p)) fs.rmSync(p, { recursive: true, force: true }); }
      for (const d of fs.readdirSync(root)) if (d.startsWith("tmp-")) fs.rmSync(path.join(root, d), { recursive: true, force: true }); } catch (e) {}
  }
  return { boot, confirm, status, check, download, apply, rollback, cleanup, dismissRolled, okUrl, validateManifest, cmp, root, get dir() { return running.dir; }, get version() { return running.version; } };
}
module.exports = { createUpdater, validateManifest, okUrl, safeRel, cmp };
