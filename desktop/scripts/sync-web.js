/* Copia o OnlineDesktop (a pasta de cima) para desktop/app, que é o que o aplicativo carrega.
   Assim o app funciona sem internet e o site continua sendo a fonte única. */
const fs = require("fs"), path = require("path");
const SRC = path.resolve(__dirname, "..", "..");
const DST = path.resolve(__dirname, "..", "app");
const SKIP = new Set([".git", "desktop", "node_modules", "dist", "extension", ".github", "tests", "os"]);
fs.rmSync(DST, { recursive: true, force: true });
function copy(from, to, top) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (top && SKIP.has(e.name)) continue;
    if (/\.(zip|md)$/i.test(e.name) && top) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copy(a, b, false); else fs.copyFileSync(a, b);
  }
}
copy(SRC, DST, true);
// a extensão do navegador é distribuída à parte e não faz sentido dentro do app
console.log("OnlineDesktop copiado para", DST);
