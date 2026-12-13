/* Gera o update-manifest.json (lista de arquivos com SHA-256) que o site publica para a atualização segura do app.
   Uso:  node desktop/scripts/make-manifest.js [pastaDoSite] [--notes "texto"]
   O manifest fica na raiz do site (junto do index.html). Suba-o junto com os demais arquivos. */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const MIN_SHELL = "1.21.0";   // só suba este número quando o web passar a exigir uma função nova da casca (Electron)
const root = path.resolve(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : path.join(__dirname, "..", ".."));
const ni = process.argv.indexOf("--notes"), notes = ni > 0 ? String(process.argv[ni + 1] || "") : "";
const SKIP = new Set([".git", "desktop", "node_modules", "dist", "extension", ".github", "tests", "os"]);
const EXT = new Set("html js css json svg png jpg jpeg webp gif ico woff2 woff ttf mp3 ogg wav mp4 webm wasm txt glb md".split(" "));
const files = {};
(function walk(dir, rel, top) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (top && SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name), r = rel ? rel + "/" + e.name : e.name;
    if (e.isDirectory()) { walk(p, r, false); continue; }
    if (top && /\.(zip|md)$/i.test(e.name)) continue;
    if (e.name === "update-manifest.json" && top) continue;
    if (e.name.startsWith(".")) continue;
    const m = /\.([A-Za-z0-9]+)$/.exec(e.name); if (!m || !EXT.has(m[1].toLowerCase())) continue;
    if (!/^[A-Za-z0-9._\-\/ ]+$/.test(r)) { console.warn("ignorado (nome estranho):", r); continue; }
    const b = fs.readFileSync(p); files[r] = { sha256: crypto.createHash("sha256").update(b).digest("hex"), size: b.length };
  }
})(root, "", true);
const v = /OD_VERSION\s*=\s*"([^"]+)"/.exec(fs.readFileSync(path.join(root, "js", "od-data.js"), "utf8"))[1];
const out = { format: 1, version: v, minShell: MIN_SHELL, built: new Date().toISOString(), notes, files: Object.fromEntries(Object.keys(files).sort().map(k => [k, files[k]])) };
fs.writeFileSync(path.join(root, "update-manifest.json"), JSON.stringify(out, null, 1));
console.log("update-manifest.json:", v, "·", Object.keys(files).length, "arquivos ·", Object.values(files).reduce((a, f) => a + f.size, 0), "bytes");
