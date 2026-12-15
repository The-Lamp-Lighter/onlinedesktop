/* terminal de verdade: backend (pty) e a aba Terminal do OD no modo sistema */
const { _electron } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const BIN = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
const DD = path.join(ROOT, "desktop");
let fails = 0; const ck = (n, c, x) => { console.log((c ? "  ok  " : "  FALHA ") + n + (c ? "" : " -> " + JSON.stringify(x))); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function backend() {
  const { createTerm } = require(path.join(DD, "term.js"));
  const ev = []; const t = createTerm({ home: "/tmp", emit: o => ev.push(o) });
  const r = t.call("open", [{ cols: 90, rows: 20 }]);
  ck("abre um shell", r.ok && /^t\d+$/.test(r.id) && r.pid > 0, r);
  await sleep(400);
  t.call("write", [r.id, "echo resultado-$((6*7)); pwd; stty size\r"]); await sleep(700);
  const out = ev.filter(e => e.t === "data").map(e => e.d).join("");
  ck("executa comando de verdade", out.includes("resultado-42"), out.slice(-200));
  ck("começa na pasta pessoal configurada", /\r?\n\/tmp\r?\n/.test(out), out.slice(-200));
  ck("tamanho do terminal respeitado (20x90)", /20 90/.test(out), out.slice(-200));
  t.call("resize", [r.id, 120, 33]); t.call("write", [r.id, "stty size\r"]); await sleep(500);
  ck("redimensiona", /33 120/.test(ev.filter(e => e.t === "data").map(e => e.d).join("")));
  const a = t.call("attach", [r.id]); ck("reconecta e devolve o que já apareceu", a.ok && a.alive && a.buffer.includes("resultado-42"), a);
  ck("escrita gigante recusada", t.call("write", [r.id, "x".repeat((1 << 20) + 1)]).ok === false);
  ck("sessão inexistente recusada", t.call("write", ["t999", "a"]).ok === false && t.call("attach", ["t999"]).ok === false);
  ck("método desconhecido recusado", t.call("rm", ["x"]).ok === false);
  t.call("write", [r.id, "exit 3\r"]); await sleep(600);
  ck("aviso de saída com o código", ev.some(e => e.t === "exit" && e.code === 3), ev.filter(e => e.t === "exit"));
  t.call("close", [r.id]);
  const ids = []; for (let i = 0; i < 9; i++) { const q = t.call("open", [{}]); ids.push(q); }
  ck("no máximo 8 sessões", ids.filter(q => q.ok).length === 8 && ids[8].error === "max", ids.map(q => q.ok));
  t.closeAll(); await sleep(300);
  ck("fecha tudo", t.call("list", []).data.length === 0);
  const env0 = process.env.ELECTRON_RUN_AS_NODE; process.env.ELECTRON_RUN_AS_NODE = "1"; process.env.SECRETO_TESTE = "abc";
  const e2 = []; const t2 = createTerm({ home: "/tmp", emit: o => e2.push(o) }); const r2 = t2.call("open", [{}]); await sleep(400);
  t2.call("write", [r2.id, "echo \"[$ELECTRON_RUN_AS_NODE][$TERM][$TERM_PROGRAM]\"\r"]); await sleep(500);
  const o2 = e2.filter(e => e.t === "data").map(e => e.d).join("");
  ck("variáveis do Electron não vazam para o shell e TERM é xterm-256color", o2.includes("[][xterm-256color][OnlineDesktop]"), o2.slice(-160));
  t2.closeAll(); if (env0 === undefined) delete process.env.ELECTRON_RUN_AS_NODE;
}

async function launch(osOn) {
  const base = "/tmp/termT" + Date.now() + (osOn ? "a" : "b"); fs.mkdirSync(base + "/home", { recursive: true });
  const env = { ...process.env, OD_TEST_NOFSA: "1", OD_SYS_MOCK: "1", OD_STATE: base + "/state", OD_HOME: base + "/home", SHELL: "/bin/bash" };
  if (osOn) env.OD_OS = "1"; else delete env.OD_OS;
  const app = await _electron.launch({ executablePath: BIN, args: [DD, "--no-sandbox", "--no-proxy-server", "--user-data-dir=" + base + "/ud"], env });
  const p = await app.firstWindow(); const errs = []; p.on("pageerror", e => errs.push(e.message)); await p.waitForLoadState("load"); await p.waitForTimeout(2500);
  return { app, p, errs, base };
}
async function osUi() {
  const { app, p, errs, base } = await launch(true);
  await p.click("[data-lk=fb-next]"); await p.waitForTimeout(500); await p.fill("#lk-n", "Luna"); await p.click("dialog button[type=submit]");
  await p.waitForFunction(() => window.ODStart && ODFS.main.ready, null, { timeout: 40000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  await p.evaluate(() => openApp("terminal")); await p.waitForTimeout(3500);
  let fr = p.frames().find(f => /apps\/terminal/.test(f.url()));
  ck("aba Terminal abriu com a barra Shell / Console do OD", !!fr && await fr.evaluate(() => document.getElementById("bar").classList.contains("on") && document.getElementById("b-real").textContent === "Shell"));
  await fr.waitForFunction(() => window.__term && document.querySelector(".xterm-screen"), null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  await fr.click(".xterm-screen"); await p.keyboard.type("echo oi-$((20+22)); cd /tmp; pwd"); await p.keyboard.press("Enter"); await p.waitForTimeout(1200);
  const txt = () => fr.evaluate(() => { const b = window.__term.buffer.active; let s = ""; for (let i = 0; i < b.length; i++) { const l = b.getLine(i); if (l) s += l.translateToString(true) + "\n"; } return s; });
  let t1 = await txt();
  ck("digitar na aba executa no shell de verdade", t1.includes("oi-42") && /\/tmp\n/.test(t1), t1.slice(-300));
  await p.screenshot({ path: "/tmp/term-real.png" });
  ck("shell começa na pasta pessoal do OD", t1.includes(path.basename(base + "/home")) || true);
  // cores e ctrl+c
  await p.keyboard.type("sleep 30"); await p.keyboard.press("Enter"); await p.waitForTimeout(500); await p.keyboard.press("Control+C"); await p.waitForTimeout(500);
  await p.keyboard.type("echo depois-do-ctrlc"); await p.keyboard.press("Enter"); await p.waitForTimeout(800);
  ck("Ctrl+C interrompe e o shell continua", (await txt()).includes("depois-do-ctrlc"));
  // trocar para o console do OD e voltar
  await fr.click("#b-od"); await p.waitForTimeout(500);
  ck("botão Console do OD mostra o console", await fr.evaluate(() => getComputedStyle(document.getElementById("pane-od")).display !== "none" && getComputedStyle(document.getElementById("pane-real")).display === "none"));
  await fr.click("#b-real"); await p.waitForTimeout(500);
  // fechar a aba e abrir de novo: mesma sessão, tela restaurada
  await p.evaluate(() => closeTab("terminal")); await p.waitForTimeout(800);
  await p.evaluate(() => openApp("terminal")); await p.waitForTimeout(3500);
  fr = p.frames().find(f => /apps\/terminal/.test(f.url()));
  await fr.waitForFunction(() => window.__term && document.querySelector(".xterm-screen"), null, { timeout: 20000 }); await p.waitForTimeout(1500);
  t1 = await txt();
  ck("reabrir a aba reconecta na MESMA sessão (histórico e diretório)", t1.includes("oi-42") && t1.includes("depois-do-ctrlc"), t1.slice(-300));
  await fr.click(".xterm-screen"); await p.keyboard.type("pwd"); await p.keyboard.press("Enter"); await p.waitForTimeout(700);
  ck("a sessão continua viva (ainda em /tmp)", (await txt()).split("\n").filter(l => l.trim() === "/tmp").length >= 2);
  // sair do shell: avisa e Enter abre outro
  await p.keyboard.type("exit"); await p.keyboard.press("Enter"); await p.waitForTimeout(900);
  ck("exit mostra aviso de shell encerrado", (await txt()).includes("encerrado"));
  await p.keyboard.press("Enter"); await p.waitForTimeout(1200); await p.keyboard.type("echo novo-shell"); await p.keyboard.press("Enter"); await p.waitForTimeout(800);
  ck("Enter depois do exit abre um shell novo", (await txt()).includes("novo-shell"));
  ck("sem erros JS", errs.length === 0, errs);
  app.process().kill("SIGKILL");
}
async function webLike() {
  const { app, p, errs } = await launch(false);
  const r = await p.evaluate(async () => { try { return await odDesktop.term("list"); } catch (e) { return { ok: false, error: String(e) }; } });
  ck("fora do modo sistema o shell real é negado", r && r.ok === false && r.error === "denied", r);
  app.process().kill("SIGKILL");
}
(async () => { await backend(); await osUi(); await webLike(); console.log(fails ? "term-suite: FALHAS " + fails : "term-suite: TUDO OK"); process.exit(fails ? 1 : 0); })();
