/* Confere que o repositório está COMPLETO e atualizado, comparando com tests/repo-files.json.
   Motivo: o envio pelo site do GitHub às vezes deixa arquivos de fora (limite de 100 por vez); o resultado é um programa que não abre
   e erros difíceis de entender. Aqui o erro é claro: diz exatamente quais arquivos faltam ou estão desatualizados. */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..");
const mf = path.join(__dirname, "repo-files.json");
if (!fs.existsSync(mf)) { console.error("FALTA o arquivo tests/repo-files.json no repositório. Envie a pasta tests/ completa."); process.exit(1); }
const list = JSON.parse(fs.readFileSync(mf, "utf8")).files;
const missing = [], stale = [], softMissing = [];
const soft = p => /\.(md|txt)$/i.test(p);
for (const f of list) {
  const fp = path.join(root, f.p);
  if (!fs.existsSync(fp)) { (soft(f.p) ? softMissing : missing).push(f.p); continue; }
  const b = fs.readFileSync(fp);
  if (b.length !== f.n || crypto.createHash("sha1").update(b).digest("hex").slice(0, 12) !== f.h) stale.push(f.p);
}
const hardStale = stale.filter(p => !soft(p)), softStale = stale.filter(soft);
if (softMissing.length) console.log("aviso: textos que não vieram (não impede a ISO):", softMissing.join(", "));
if (softStale.length) console.log("aviso: textos diferentes da versão (não impede):", softStale.join(", "));
if (missing.length || hardStale.length) {
  console.error("\nO REPOSITÓRIO ESTÁ INCOMPLETO OU DESATUALIZADO (" + list.length + " arquivos esperados).");
  if (missing.length) console.error("\nFALTAM " + missing.length + " arquivo(s):\n  " + missing.join("\n  "));
  if (hardStale.length) console.error("\nDESATUALIZADOS " + hardStale.length + " arquivo(s) (existem, mas com conteúdo diferente do da versão):\n  " + hardStale.join("\n  "));
  console.error("\nO que fazer: envie de novo esses arquivos (mantendo as pastas) do zip da versão e rode o workflow outra vez.");
  process.exit(1);
}
console.log("repositório completo: " + list.length + " arquivos conferidos");
