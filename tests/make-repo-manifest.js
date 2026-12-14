/* Gera tests/repo-files.json: lista de TODOS os arquivos do projeto (caminho, tamanho, impressão digital).
   Rode a cada versão (faz parte da rotina de lançamento). O workflow da ISO usa essa lista para conferir que o repositório do GitHub está completo. */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..");
/* arquivos e pastas ocultos (começam com ponto) ficam de fora: o envio pelo site do GitHub não os sobe */
const SKIP_DIR = new Set([".git", "node_modules", "dist", "out"]);
const SKIP_PATH = [/(^|\/)\.[^/]+/, /^desktop\/app(\/|$)/, /^tests\/out(\/|$)/, /^tests\/repo-files\.json$/, /^\.github(\/|$)/, /^[^/]+\.zip$/];
const list = [];
(function walk(d, rel) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const r = rel ? rel + "/" + e.name : e.name;
    if (e.isDirectory()) { if (SKIP_DIR.has(e.name)) continue; walk(path.join(d, e.name), r); }
    else if (e.isFile() && !SKIP_PATH.some(rx => rx.test(r))) {
      const b = fs.readFileSync(path.join(d, e.name));
      list.push({ p: r, n: b.length, h: crypto.createHash("sha1").update(b).digest("hex").slice(0, 12) });
    }
  }
})(root, "");
list.sort((a, b) => a.p < b.p ? -1 : 1);
fs.writeFileSync(path.join(__dirname, "repo-files.json"), JSON.stringify({ files: list }, null, 0) + "\n");
console.log("tests/repo-files.json:", list.length, "arquivos");
