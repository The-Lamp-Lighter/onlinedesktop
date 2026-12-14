/* testes da atualização segura (desktop/updater.js) com um servidor local — sem Electron */
const fs = require("fs"), os = require("os"), path = require("path"), http = require("http"), crypto = require("crypto"), assert = require("assert"), cp = require("child_process");
const { createUpdater, validateManifest, okUrl, safeRel } = require("../desktop/updater");
let ok = 0, bad = 0;
const T = async (n, f) => { try { await f(); ok++; console.log("  ok  " + n); } catch (e) { bad++; console.log("  FALHA " + n + " -> " + (e && (e.code || "") + " " + (e && e.message))); } };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "odup-"));
function mkSite(dir, ver, extra) {   // cria um "site" com index.html, js/od-data.js e arquivos; devolve manifest
  const files = Object.assign({ "index.html": "<html>v" + ver + "</html>", "js/od-data.js": 'const OD_VERSION = "' + ver + '";', "css/a.css": "body{}", "apps/x/index.html": "x" + ver }, extra || {});
  for (const [k, v] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, k)), { recursive: true }); fs.writeFileSync(path.join(dir, k), v); }
  const man = { format: 1, version: ver, minShell: "1.20.0", files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, { sha256: sha(Buffer.from(v)), size: Buffer.byteLength(v) }])) };
  fs.writeFileSync(path.join(dir, "update-manifest.json"), JSON.stringify(man)); return man;
}
(async () => {
  const base = tmp(), site = path.join(base, "site"), other = path.join(base, "other"); fs.mkdirSync(site); fs.mkdirSync(other);
  let hits = [], tamper = null;
  const srv = http.createServer((req, res) => {
    hits.push(req.url); const u = decodeURIComponent(req.url.split("?")[0]);
    if (u === "/redir/update-manifest.json") { res.writeHead(302, { Location: "http://127.0.0.1:" + srv2.address().port + "/update-manifest.json" }); return res.end(); }
    const f = path.join(site, u); if (!f.startsWith(site) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    let b = fs.readFileSync(f); if (tamper && u === "/" + tamper.path) b = Buffer.from(tamper.data); res.writeHead(200); res.end(b);
  }).listen(0);
  const srv2 = http.createServer((req, res) => { res.writeHead(200); res.end(fs.readFileSync(path.join(site, "update-manifest.json"))); }).listen(0);
  await new Promise(r => setTimeout(r, 150)); const url = "http://127.0.0.1:" + srv.address().port + "/";
  const builtin = path.join(base, "builtin"); mkSite(builtin, "1.0.0"); fs.rmSync(path.join(builtin, "update-manifest.json"));
  const ud = path.join(base, "ud"); fs.mkdirSync(ud);
  const mk = () => createUpdater({ userData: ud, appDir: builtin, shellVersion: "1.20.0" });
  let U = mk(); U.boot();
  await T("sem atualização instalada roda a versão embutida", async () => { assert.strictEqual(U.version, "1.0.0"); assert.strictEqual(U.dir, builtin); });
  await T("validação de URL", async () => { assert(okUrl("https://a.github.io/x/")); assert(okUrl("http://127.0.0.1:8/")); assert(okUrl("http://localhost/")); for (const u of ["http://example.com/", "file:///etc", "ftp://x", "javascript:1", "https://user:pw@x.com/", "nada"]) assert(!okUrl(u), u); });
  await T("caminhos do manifest: seguros e perigosos", async () => { for (const p of ["index.html", "js/a.js", "apps/x y/z.png", "assets/fonts/a.woff2", ".nojekyll"]) assert(safeRel(p), p); for (const p of ["../x.js", "/etc/p.js", "a/../b.js", "a\\b.js", "a/.git/x.js", "run.exe", "x.sh", "noext", "a//b.js", "x\0.js", ".env", "a/b.js/", ""]) assert(!safeRel(p), p); });
  await T("manifest inválido é recusado", async () => { const g = JSON.parse(fs.readFileSync(path.join(builtin, "index.html")) ? "{}" : "{}"); for (const m of [null, {}, { format: 2 }, { format: 1, version: "x", files: {} }, { format: 1, version: "1.0.0", files: {} }, { format: 1, version: "1.0.0", files: { "a.js": { sha256: "zz", size: 1 } } }, { format: 1, version: "1.0.0", files: { "../a.js": { sha256: "a".repeat(64), size: 1 }, "index.html": { sha256: "a".repeat(64), size: 1 } } }, { format: 1, version: "1.0.0", files: { "a.js": { sha256: "a".repeat(64), size: 1 } } }, { format: 1, version: "1.0.0", files: { "index.html": { sha256: "a".repeat(64), size: 1e9 } } }]) assert.throws(() => validateManifest(m)); });
  await T("sem atualização nova: check diz que não há", async () => { mkSite(site, "1.0.0"); const r = await U.check(url); assert(!r.available && r.version === "1.0.0"); });
  mkSite(site, "1.1.0", { "js/novo.js": "novo();" });
  await T("check encontra a versão nova", async () => { const r = await U.check(url); assert(r.available && r.version === "1.1.0" && r.files === 5, JSON.stringify(r)); });
  await T("download reaproveita o que não mudou (só baixa o diferente)", async () => { hits = []; const r = await U.download(url); assert.strictEqual(r.version, "1.1.0"); assert(r.reused >= 1 && r.reused < r.files, JSON.stringify(r)); const asked = hits.filter(h => !h.includes("manifest")); assert(asked.length === r.files - r.reused, asked.join()); assert(fs.readFileSync(path.join(U.root, "v/1.1.0/js/novo.js"), "utf8") === "novo();"); });
  await T("download não ativa nada sozinho", async () => { assert.strictEqual(U.version, "1.0.0"); assert(U.status().pending.version === "1.1.0"); });
  await T("apply + novo início usa a versão nova (e conta tentativa)", async () => { U.apply(); U = mk(); const b = U.boot(); assert.strictEqual(b.version, "1.1.0"); assert(b.dir.includes("1.1.0")); assert(!U.status().confirmed); });
  await T("confirmar zera as tentativas", async () => { U.confirm(); assert(U.status().confirmed); U = mk(); U.boot(); assert(U.status().confirmed && U.version === "1.1.0"); });
  await T("não instala versão igual/mais velha", async () => { await assert.rejects(U.download(url), e => e.code === "old"); });
  await T("hash adulterado é recusado e não sobra nada", async () => { mkSite(site, "1.2.0"); tamper = { path: "apps/x/index.html", data: "evil-content" }; await assert.rejects(U.download(url), e => e.code === "size" || e.code === "hash"); tamper = null; assert(!U.status().pending || U.status().pending.version !== "1.2.0"); assert(!fs.readdirSync(U.root).some(n => n.startsWith("tmp-")), "sobrou tmp"); assert(!fs.existsSync(path.join(U.root, "v/1.2.0"))); });
  await T("mesmo tamanho, conteúdo trocado: recusado pelo hash", async () => { tamper = { path: "apps/x/index.html", data: "x1.2.1" }; await assert.rejects(U.download(url), e => e.code === "hash"); tamper = null; });
  await T("arquivo sumido (404) falha sem instalar", async () => { fs.rmSync(path.join(site, "apps/x/index.html")); await assert.rejects(U.download(url), e => e.code === "http"); fs.writeFileSync(path.join(site, "apps/x/index.html"), "x1.2.0"); assert(!fs.existsSync(path.join(U.root, "v/1.2.0"))); });
  await T("redirecionamento para outra origem é recusado", async () => { await assert.rejects(U.check(url + "redir/"), e => e.code === "redirect" || e.code === "manifest"); });
  await T("exige casca mais nova quando o manifest pede", async () => { const m = JSON.parse(fs.readFileSync(path.join(site, "update-manifest.json"))); m.minShell = "9.0.0"; fs.writeFileSync(path.join(site, "update-manifest.json"), JSON.stringify(m)); const r = await U.check(url); assert(r.needShell && !r.available); await assert.rejects(U.download(url), e => e.code === "shell"); mkSite(site, "1.2.0"); });
  await T("segunda atualização guarda a anterior; voltar funciona", async () => { await U.download(url); U.apply(); U = mk(); U.boot(); U.confirm(); assert.strictEqual(U.version, "1.2.0"); assert.strictEqual(U.status().prev, "1.1.0"); const r = U.rollback(); assert.strictEqual(r.to, "1.1.0"); U = mk(); U.boot(); assert.strictEqual(U.version, "1.1.0"); assert(U.status().rolled.reason === "manual"); });
  await T("versão que nunca confirma volta sozinha após 3 inícios", async () => { mkSite(site, "1.3.0"); await U.download(url); U.apply(); let b; for (let i = 0; i < 3; i++) { U = mk(); b = U.boot(); assert.strictEqual(b.version, "1.3.0", "início " + i); } U = mk(); b = U.boot(); assert.strictEqual(b.version, "1.1.0", "deveria ter voltado"); assert(b.rolledBack && b.rolledBack.from === "1.3.0" && b.rolledBack.reason === "failed"); assert(U.status().rolled); });
  await T("pasta da versão ativa apagada: volta para a embutida", async () => { mkSite(site, "1.4.0"); await U.download(url); U.apply(); U = mk(); U.boot(); U.confirm(); fs.rmSync(path.join(U.root, "v/1.4.0"), { recursive: true }); U = mk(); const b = U.boot(); assert(b.version === "1.1.0" || b.version === "1.0.0", b.version); assert(b.rolledBack && b.rolledBack.reason === "missing"); });
  await T("voltar quando só há a embutida", async () => { const u2 = createUpdater({ userData: path.join(base, "ud2"), appDir: builtin, shellVersion: "1.20.0" }); u2.boot(); assert.throws(() => u2.rollback(), e => e.code === "noprev"); });
  await T("limpeza apaga versões sem uso", async () => { U.cleanup(); const left = fs.readdirSync(path.join(U.root, "v")); const s = JSON.parse(fs.readFileSync(path.join(U.root, "state.json"))); assert(left.length <= 2, left.join()); });
  await T("manifest do make-manifest.js bate com os arquivos", async () => { const d = path.join(base, "gen"); fs.mkdirSync(d); mkSite(d, "2.0.0"); fs.writeFileSync(path.join(d, "LICENSE"), "x"); fs.writeFileSync(path.join(d, "run.sh"), "x"); fs.mkdirSync(path.join(d, "desktop")); fs.writeFileSync(path.join(d, "desktop/x.js"), "x"); cp.execFileSync("node", [path.join(__dirname, "../desktop/scripts/make-manifest.js"), d]); const m = JSON.parse(fs.readFileSync(path.join(d, "update-manifest.json"))); validateManifest(m); assert(m.version === "2.0.0" && m.files["index.html"] && !m.files["LICENSE"] && !m.files["run.sh"] && !m.files["desktop/x.js"] && !m.files["update-manifest.json"], Object.keys(m.files).join()); for (const [k, f] of Object.entries(m.files)) assert(sha(fs.readFileSync(path.join(d, k))) === f.sha256, k); });
  srv.close(); srv2.close(); fs.rmSync(base, { recursive: true, force: true });
  console.log(`\nupdate-unit: ${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
})();
