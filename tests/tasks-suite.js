/* gerenciador de tarefas na interface: OD no Electron (modo sistema) + sway falso + programas falsos + /proc de verdade */
const { _electron } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const { create: fakeSway } = require("./fakesway");
const ROOT = path.resolve(__dirname, ".."), DD = path.join(ROOT, "desktop");
const BIN = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
let fails = 0; const ck = (n, c, x) => { console.log((c ? "  ok  " : "  FALHA ") + n + (c ? "" : " -> " + JSON.stringify(x))); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await f(); if (v) return v; } catch (e) {} await sleep(80); } return false; };
const alive = pid => { try { process.kill(pid, 0); return !/\)\s+[ZX]/.test(fs.readFileSync("/proc/" + pid + "/stat", "utf8")); } catch (e) { return false; } };

(async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "odtasks-")), apps = path.join(base, "applications"); fs.mkdirSync(apps); fs.mkdirSync(base + "/home");
  const FA = path.join(__dirname, "fakeapp.js"), NODE = process.execPath;
  const de = (n, name, args) => fs.writeFileSync(path.join(apps, n + ".desktop"), `[Desktop Entry]\nType=Application\nName=${name}\nExec=${NODE} ${FA} --id ${n} ${args || ""} --title ${name}\n`);
  de("busy", "Ocupado", "--busy --stubborn"); de("calm", "Calmo");
  const sw = fakeSway(path.join(base, "sway.sock")); await sw.listen();
  const env = { ...process.env, OD_TEST_NOFSA: "1", OD_SYS_MOCK: "1", OD_OS: "1", OD_STATE: base + "/state", OD_HOME: base + "/home", SWAYSOCK: sw.sock, FAKE_SWAY_CLIENT: sw.csock, OD_APPS_DIRS: apps };
  const app = await _electron.launch({ executablePath: BIN, args: [DD, "--no-sandbox", "--no-proxy-server", "--user-data-dir=" + base + "/ud"], env });
  const proc = app.process(); const p = await app.firstWindow(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  const pid = await app.evaluate(() => process.pid), cb = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getContentBounds());
  sw.addOd(pid, { x: cb.x, y: cb.y, width: cb.width, height: cb.height });
  const win = id => sw.dump().filter(w => w.app_id === id);
  try {
    await p.waitForLoadState("load"); await p.waitForTimeout(2500);
    await p.click("[data-lk=fb-next]"); await p.waitForTimeout(500);
    await p.fill("#lk-n", "Luna"); for (const q of ["#lk-p1", "#lk-p2"]) if (await p.$(q)) await p.fill(q, "senha1234"); await p.click("dialog button[type=submit]");
    await p.waitForFunction(() => window.ODNative && window.ODTasks && ODFS.main.ready, null, { timeout: 40000 }); await p.waitForTimeout(1200);
    await until(() => p.evaluate(() => ODNative._state().avail && ODNative._state().list.length >= 2));
    ck("gerenciador disponível no modo sistema", await p.evaluate(() => ODTasks.ok()));
    await p.evaluate(() => { openApp("nat:busy"); }); await until(() => win("busy").length === 1);
    await p.evaluate(() => { openApp("nat:calm"); }); await until(() => win("calm").length === 1);
    const busyPid = win("busy")[0].pid, calmPid = win("calm")[0].pid;

    /* atalho e abertura */
    await p.keyboard.press("Control+Shift+Escape");
    ck("Ctrl+Shift+Esc abre o gerenciador", await until(() => p.evaluate(() => sheet.dataset.view === "tasks" && dlg.open)));
    ck("resumo do sistema aparece (CPU, memória, carga…)", await until(() => p.evaluate(() => document.querySelectorAll("#tk-sum .tk-tile").length >= 4)));
    ck("aba Aplicativos: OD, programas nativos", await until(() => p.evaluate(() => !!document.querySelector('#tk-ab tr[data-k="od"]') && !!document.querySelector('#tk-ab tr[data-k="n:nat:busy"]') && !!document.querySelector('#tk-ab tr[data-k="n:nat:calm"]'))));
    ck("programa ocupado mostra CPU alta e memória", await until(async () => p.evaluate(() => { const r = document.querySelector('#tk-ab tr[data-k="n:nat:busy"]'); return r && parseFloat(r.querySelector(".cpu").textContent) > 20 && /MB|KB/.test(r.querySelector(".mem").textContent); }), 12000), await p.evaluate(() => document.querySelector("#tk-ab").innerText));
    ck("OD tem linha própria sem botões de encerrar", await p.evaluate(() => { const r = document.querySelector('#tk-ab tr[data-k="od"]'); return r && !r.querySelector("[data-tk=forcetab]") && !r.querySelector("[data-tk=endtab]"); }));

    /* a linha não é recriada entre atualizações (nada pisca debaixo do mouse) */
    await p.evaluate(() => { window.__row = document.querySelector('#tk-ab tr[data-k="n:nat:busy"]'); }); await sleep(3300);
    ck("linhas são reaproveitadas entre atualizações", await p.evaluate(() => window.__row === document.querySelector('#tk-ab tr[data-k="n:nat:busy"]')));

    /* aba Processos */
    await p.click('[data-tk=view][data-v=procs]');
    ck("aba Processos lista processos reais", await until(() => p.evaluate(() => document.querySelectorAll("#tk-pb tr").length > 3)));
    await p.fill("#tk-q", String(busyPid)); await p.waitForTimeout(400);
    ck("filtro por PID acha o programa", await p.evaluate((b) => { const rs = [...document.querySelectorAll("#tk-pb tr")]; return rs.length === 1 && rs[0].querySelector(".pid").textContent === String(b); }, busyPid));
    ck("processo ligado ao programa nativo é marcado", await p.evaluate(() => document.querySelector("#tk-pb tr").dataset.app === "nat:busy"));
    await p.fill("#tk-q", ""); await p.click('#tk-procs th[data-k=pid]'); await p.waitForTimeout(300);
    ck("ordenar por PID", await p.evaluate(() => { const v = [...document.querySelectorAll("#tk-pb .pid")].map(e => +e.textContent); return v.length > 3 && v.every((x, i) => i === 0 || v[i - 1] >= x) || v.every((x, i) => i === 0 || v[i - 1] <= x); }));

    /* pausar / continuar */
    await p.fill("#tk-q", String(calmPid)); await p.waitForTimeout(400);
    await p.click("#tk-pb [data-tk=pause]"); ck("pausar muda o estado", await until(() => p.evaluate(() => /paus/i.test(document.querySelector("#tk-pb .st").textContent))));
    await p.click("#tk-pb [data-tk=pause]"); ck("continuar volta", await until(() => p.evaluate(() => !/paus/i.test(document.querySelector("#tk-pb .st").textContent))));

    /* proteções pela interface: processo do próprio OD */
    await p.fill("#tk-q", String(pid)); await p.waitForTimeout(500);
    const prot = await p.evaluate(async (pd) => (await odDesktop.tasks("kill", pd, "kill")).data, pid);
    ck("não deixa matar o processo do próprio OD", prot && prot.error === "protected" && alive(pid), prot);
    const init = await p.evaluate(async () => (await odDesktop.tasks("kill", 1, "kill")).data);
    ck("não deixa matar o init", init && init.error === "init", init);

    /* Encerrar educado não derruba quem ignora; Forçar (dois toques) derruba */
    await p.click('[data-tk=view][data-v=apps]'); await p.waitForTimeout(400);
    await p.click('#tk-ab tr[data-k="n:nat:busy"] [data-tk=endtab]'); await sleep(1200);
    ck("Encerrar (SIGTERM) não derruba programa teimoso", alive(busyPid));
    const fb = '#tk-ab tr[data-k="n:nat:busy"] [data-tk=forcetab]';
    await p.click(fb); ck("Forçar pede confirmação (1º toque não mata)", await p.evaluate(s => document.querySelector(s).classList.contains("sure"), fb) && alive(busyPid));
    await p.click(fb);
    ck("Forçar (2º toque) mata o programa de uma vez", await until(() => !alive(busyPid)));
    ck("a aba do programa avisa que foi fechado", await until(() => p.evaluate(() => !!document.querySelector('.frame[data-app="nat:busy"].nat-ended')), 12000));
    ck("e some da lista de Aplicativos", await until(() => p.evaluate(() => !document.querySelector('#tk-ab tr[data-k="n:nat:busy"]'))));

    /* Ir para */
    await p.click('#tk-ab tr[data-k="n:nat:calm"] [data-tk=goto]');
    ck("Ir para fecha o gerenciador e abre a aba do programa", await until(() => p.evaluate(() => st.active === "nat:calm" && !dlg.open)));
    ck("a janela do programa volta a aparecer", await until(() => win("calm")[0] && win("calm")[0].ws === "1"));

    /* Desempenho */
    await p.evaluate(() => ODTasks.open()); await until(() => p.evaluate(() => dlg.open));
    await p.click('[data-tk=view][data-v=perf]'); await sleep(2200);
    ck("desempenho desenha os gráficos e os maiores consumidores", await p.evaluate(() => document.querySelector("#tk-gc path") && document.querySelector("#tk-gm path") && document.querySelectorAll("#tk-top .tk-top").length >= 1 && /%/.test(document.querySelector("#tk-cv").textContent)));
    await p.screenshot({ path: "/tmp/tasks-perf.png" });
    await p.click('[data-tk=view][data-v=apps]'); await p.waitForTimeout(300); await p.screenshot({ path: "/tmp/tasks-apps.png" });
    await p.evaluate(() => dlg.close()); await sleep(1500);
    ck("fechar o gerenciador para de consultar", await p.evaluate(() => { const a = ODTasks._state().hist.cpu.length; return new Promise(r => setTimeout(() => r(ODTasks._state().hist.cpu.length === a), 2200)); }));
    ck("sem erros de JavaScript", errs.length === 0, errs);
  } catch (e) { ck("suíte quebrou: " + String(e.message).slice(0, 200), false); try { await p.screenshot({ path: "/tmp/tasks-fail.png" }); } catch (x) {} }
  try { proc.kill("SIGKILL"); } catch (e) {}
  sw.close(); for (const w of sw.dump()) try { process.kill(w.pid, "SIGKILL"); } catch (e) {}
  try { cp.execSync('pkill -f "node .*tests/fakeapp[.]js"', { stdio: "ignore" }); } catch (e) {}
  console.log(fails ? "tasks-suite: FALHAS " + fails : "tasks-suite: TUDO OK"); process.exit(fails ? 1 : 0);
})();
