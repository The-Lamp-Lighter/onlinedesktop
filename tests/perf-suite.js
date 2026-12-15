/* desempenho: medidor de fps, registro da GPU e Modo leve automático quando o PC está lento */
const { _electron } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const BIN = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
const DD = path.join(ROOT, "desktop");
let fails = 0; const ck = (n, c, x) => { console.log((c ? "  ok  " : "  FALHA ") + n + (c ? "" : " -> " + JSON.stringify(x))); if (!c) fails++; };
async function boot(hog) {
  const base = "/tmp/perfT" + Date.now() + (hog ? "h" : "n"); fs.mkdirSync(base + "/home", { recursive: true });
  const env = { ...process.env, OD_TEST_NOFSA: "1", OD_SYS_MOCK: "1", OD_OS: "1", OD_STATE: base + "/state", OD_HOME: base + "/home", OD_TRACE: "1", OD_TRACE_FILE: base + "/od-app.log", OD_ATTEMPT: "1: --ozone-platform=wayland (teste)" };
  const app = await _electron.launch({ executablePath: BIN, args: [DD, "--no-sandbox", "--no-proxy-server", "--user-data-dir=" + base + "/ud"], env });
  const p = await app.firstWindow(); const errs = []; p.on("pageerror", e => errs.push(e.message)); await p.waitForLoadState("load"); await p.waitForTimeout(2500);
  await p.click("[data-lk=fb-next]"); await p.waitForTimeout(500); await p.fill("#lk-n", "Luna"); await p.click("dialog button[type=submit]");
  await p.waitForFunction(() => window.ODStart && ODFS.main.ready && window.ODPerf, null, { timeout: 40000 }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  if (hog) await p.evaluate(() => { setInterval(() => { const t = performance.now(); while (performance.now() - t < 90); }, 10); });   // PC "lento": trava o desenho
  return { app, p, errs, log: base + "/od-app.log" };
}
(async () => {
  // 1) PC rápido (no teste: sem travar): mede, registra e NÃO liga o Modo leve se o fps é bom
  let { app, p, errs, log } = await boot(false);
  const fast = await p.evaluate(() => ODPerf.measure(3000));
  ck("mede fps de verdade", typeof fast === "number" && fast > 1, fast);
  const g = await p.evaluate(() => ODPerf.info());
  ck("pergunta ao Electron o estado da GPU", g && typeof g.software === "boolean" && g.attempt.includes("ozone-platform=wayland") && g.status, g);
  await p.evaluate(() => ODPerf.toggle()); await p.waitForTimeout(1500);
  ck("Ctrl+Alt+F mostra o contador", await p.evaluate(() => !!document.getElementById("od-fps") && /fps/.test(document.getElementById("od-fps").textContent)));
  await p.keyboard.press("Control+Alt+F"); await p.waitForTimeout(400);
  ck("o atalho também liga e desliga", await p.evaluate(() => !document.getElementById("od-fps")));
  await p.evaluate(() => ODPerf.auto()); await p.waitForTimeout(500);
  const l1 = fs.readFileSync(log, "utf8");
  ck("registro tem a linha de render com GPU/SOFTWARE e a tentativa", /OD: render: (GPU|SOFTWARE) \|/.test(l1) && l1.includes("tentativa 1: --ozone-platform=wayland (teste)"), l1.slice(-500));
  ck("registro tem os fps medidos", /OD: fps: \d+ e \d+/.test(l1), l1.slice(-300));
  await p.evaluate(() => ODPerf.info()); await p.evaluate(() => window.odDesktop.perf("log", "linha1\nlinha2"));
  const l2 = fs.readFileSync(log, "utf8").split("\n");
  ck("quebra de linha no registro é neutralizada", l2.some(x => x.endsWith("OD: linha1 linha2")), l2.slice(-3));
  const rr = await p.evaluate(() => odDesktop.perf("rm"));
  ck("método desconhecido recusado", rr.ok === false);
  console.log("  (fps sem travar:", fast, ")");
  const liteBefore = await p.evaluate(() => !!prefs.lite);
  if (fast >= 24) ck("fps bom: Modo leve continua desligado", liteBefore === false, liteBefore);
  ck("sem erros JS", errs.length === 0, errs);
  app.process().kill("SIGKILL");

  // 2) PC lento: o OD liga o Modo leve sozinho, avisa e registra
  ({ app, p, errs, log } = await boot(true));
  await p.evaluate(() => { document.querySelectorAll(".toast").forEach(t => t.remove()); });
  const slow = await p.evaluate(() => ODPerf.measure(3000));
  ck("com o desenho travado o fps cai", slow < 24, slow);
  p.evaluate(() => ODPerf.auto());
  await p.waitForFunction(() => prefs.lite === true, null, { timeout: 40000 });
  ck("Modo leve ligou sozinho", await p.evaluate(() => prefs.lite === true && prefs.perfAuto === true && document.documentElement.classList.contains("lite")));
  ck("o usuário foi avisado (toast)", await p.evaluate(() => [...document.querySelectorAll(".toast")].some(t => /lite|leve|ligero/i.test(t.textContent))));
  const l3 = fs.readFileSync(log, "utf8");
  ck("registro diz que ligou o Modo leve automaticamente", l3.includes("Modo leve ligado automaticamente"), l3.slice(-300));
  // o usuário pode desligar e o OD não liga de novo sozinho
  await p.evaluate(() => ODLite.set(false)); await p.evaluate(() => ODPerf.auto()); await p.waitForTimeout(500);
  await p.waitForTimeout(12000);
  ck("depois que o usuário desliga, o OD não religa sozinho", await p.evaluate(() => prefs.lite === false));
  ck("sem erros JS", errs.length === 0, errs);
  app.process().kill("SIGKILL");
  console.log(fails ? "perf-suite: FALHAS " + fails : "perf-suite: TUDO OK"); process.exit(fails ? 1 : 0);
})();
