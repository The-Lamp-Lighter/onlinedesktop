/* programas nativos nas abas, de ponta a ponta: OD no Electron (modo sistema) + sway falso + programas falsos */
const { _electron } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const { create: fakeSway } = require("./fakesway");
const ROOT = path.resolve(__dirname, ".."), DD = path.join(ROOT, "desktop");
const BIN = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
let fails = 0, SWREF = null, PREF = null; const ck = (n, c, x) => { console.log((c ? "  ok  " : "  FALHA ") + n + (c ? "" : " -> " + JSON.stringify(x))); if (!c) { fails++; if (process.env.DBG && SWREF) { console.log("   cmds:", JSON.stringify(SWREF.cmdLog.slice(-14))); } } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await f(); if (v) return v; } catch (e) {} await sleep(60); } return false; };

(async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "odnatui-")), apps = path.join(base, "applications"); fs.mkdirSync(apps); fs.mkdirSync(base + "/home");
  const FA = path.join(__dirname, "fakeapp.js"), NODE = process.execPath;
  const de = (n, name, args) => fs.writeFileSync(path.join(apps, n + ".desktop"), `[Desktop Entry]\nType=Application\nName=${name}\nExec=${NODE} ${FA} --id ${n} ${args || ""} --title ${name}\n`);
  de("alpha", "Alpha"); de("beta", "Beta"); de("dlg", "Dialogo", "--dialog 600");
  const sw = fakeSway(path.join(base, "sway.sock")); await sw.listen(); SWREF = sw;
  const env = { ...process.env, OD_TEST_NOFSA: "1", OD_SYS_MOCK: "1", OD_OS: "1", OD_STATE: base + "/state", OD_HOME: base + "/home", SWAYSOCK: sw.sock, FAKE_SWAY_CLIENT: sw.csock, OD_APPS_DIRS: apps };
  const app = await _electron.launch({ executablePath: BIN, args: [DD, "--no-sandbox", "--no-proxy-server", "--user-data-dir=" + base + "/ud"], env });
  const proc = app.process(); const p = await app.firstWindow(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  const pid = await app.evaluate(() => process.pid);
  const cb = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getContentBounds());
  sw.addOd(pid, { x: cb.x, y: cb.y, width: cb.width, height: cb.height });
  const win = id => sw.dump().filter(w => w.app_id === id);
  const stageRect = () => p.evaluate(() => { const r = document.querySelector(".frame.on .nat-area").getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
  const near = (a, b, t = 2) => Math.abs(a - b) <= t;
  try {
    await p.waitForLoadState("load"); await p.waitForTimeout(2500);
    await p.click("[data-lk=fb-next]"); await p.waitForTimeout(500);
    await p.fill("#lk-n", "Luna"); for (const q of ["#lk-p1", "#lk-p2"]) if (await p.$(q)) await p.fill(q, "senha1234"); await p.click("dialog button[type=submit]");
    await p.waitForFunction(() => window.ODNative && ODFS.main.ready, null, { timeout: 40000 }); await p.waitForTimeout(1200);
    ck("OD enxerga o compositor e lista os programas", await until(() => p.evaluate(() => ODNative._state().avail && ODNative._state().list.length >= 3)));
    ck("programas entram em APPS (fora do trilho)", await p.evaluate(() => !!appById("nat:alpha") && !document.querySelector('#rail-apps [data-app="nat:alpha"]')));
    await p.evaluate(() => ODStart.open()); await p.waitForTimeout(300);
    ck("menu Iniciar lista os programas do sistema", await p.evaluate(() => !!document.querySelector('#start [data-app="nat:alpha"]')));
    await p.fill("#st-q", "alph"); await p.waitForTimeout(250);
    ck("busca do menu acha o programa", await p.evaluate(() => !!document.querySelector('#start .st-hit[data-app="nat:alpha"]')));
    await p.evaluate(() => ODStart.close()); await p.waitForTimeout(300);
    await p.evaluate(() => activate("home")); await p.waitForTimeout(300);
    ck("Início mostra a seção de programas do sistema", await p.evaluate(() => !!document.querySelector('.nat-sec .app-card[data-app="nat:beta"]')));
    await p.fill(".nat-q", "bet"); await p.waitForTimeout(200);
    ck("filtro da Início esconde os outros", await p.evaluate(() => [...document.querySelectorAll(".nat-grid .app-card")].filter(c => !c.hidden).length === 1));
    await p.fill(".nat-q", "");

    /* abrir: aba nova + janela presa ao retângulo */
    await p.click('.nat-sec .app-card[data-app="nat:alpha"]');
    ck("abre em aba nova", await until(() => p.evaluate(() => !!document.querySelector('#tabs .tab[data-app="nat:alpha"].on'))));
    ck("janela do programa aparece e é mostrada", await until(() => win("alpha").length === 1 && win("alpha")[0].ws === "1"), sw.dump());
    await p.waitForTimeout(500);
    let sr = await stageRect(), w = win("alpha")[0];
    ck("janela ocupa exatamente a área da aba", near(w.rect.x, cb.x + sr.x) && near(w.rect.y, cb.y + sr.y) && near(w.rect.width, sr.w) && near(w.rect.height, sr.h), { w: w.rect, sr, cb });
    ck("flutuante e sem borda (presa)", w.floating === true && w.border === "none");
    ck("sem opção de soltar a janela do OD", await p.evaluate(() => { showSysMenu(300, 300, "nat:alpha"); const t = document.querySelector("#sysctx").textContent; return !/pop|janela|window|ventana/i.test(t.replace(/Fechar|Close|Cerrar|Imers/gi, "")) ; }));
    await p.evaluate(() => hideSysMenu());

    /* menus do OD por cima: a janela sai da frente */
    await p.evaluate(() => ODStart.open());
    ck("menu Iniciar aberto: janela é escondida", await until(() => win("alpha")[0].ws === "od-hid"), win("alpha"));
    await p.evaluate(() => ODStart.close());
    ck("menu fechado: janela volta", await until(() => win("alpha")[0].ws === "1"), win("alpha"));
    await p.evaluate(() => openAppearance()); await p.waitForTimeout(300);
    ck("diálogo/Configurações aberto: janela é escondida", await until(() => win("alpha")[0].ws === "od-hid"));
    await p.evaluate(() => { try { dlg.close(); } catch (e) {} try { sheet.close && sheet.close(); } catch (e) {} document.querySelectorAll("dialog[open]").forEach(d => d.close()); });
    ck("diálogo fechado: janela volta", await until(() => win("alpha")[0].ws === "1"));

    /* trocar de aba */
    await p.evaluate(() => activate("home"));
    ck("ir para Início esconde o programa", await until(() => win("alpha")[0].ws === "od-hid"));
    await p.evaluate(() => activate("nat:alpha"));
    ck("voltar à aba mostra de novo", await until(() => win("alpha")[0].ws === "1"), await p.evaluate(() => ODNative.why()));

    /* tela cheia = imersão do OD (sem tela cheia do sway nem da janela do OD) */
    await p.evaluate(() => run("immersion"));
    ck("tela cheia: janela do programa cobre toda a área do OD", await until(() => { const q = win("alpha")[0]; return q.rect.width >= cb.width - 2 && q.rect.height >= cb.height - 2 && q.rect.x <= cb.x + 2 && q.rect.y <= cb.y + 2; }), { w: win("alpha")[0].rect, cb, st: await stageRect(), why: await p.evaluate(() => ODNative.why()) });
    ck("a janela do OD NÃO entra em tela cheia (senão o sway esconderia o programa)", await app.evaluate(({ BrowserWindow }) => !BrowserWindow.getAllWindows()[0].isFullScreen()));
    await p.evaluate(() => run("immersion"));
    ck("sair da tela cheia: volta ao retângulo da aba", await until(async () => { const q = win("alpha")[0], r = await stageRect(); return near(q.rect.width, r.w) && near(q.rect.x, cb.x + r.x); }));

    /* atalhos globais vindos do sway */
    sw.binding("nop od:meta"); ck("Meta+Espaço (sway) abre o menu do OD", await until(() => p.evaluate(() => ODStart.isOpen())));
    sw.binding("nop od:meta"); await until(() => p.evaluate(() => !ODStart.isOpen()));
    sw.binding("nop od:fullscreen"); ck("Super+F alterna a tela cheia", await until(() => p.evaluate(() => document.body.classList.contains("immersed"))));
    sw.binding("nop od:fullscreen"); await until(() => p.evaluate(() => !document.body.classList.contains("immersed")));
    sw.binding("nop od:home"); ck("Super+H vai para o Início", await until(() => p.evaluate(() => st.active === "home")));
    sw.binding("nop od:next"); ck("Super+Tab troca de aba", await until(() => p.evaluate(() => st.active === "nat:alpha")));

    /* segundo programa e diálogo */
    await p.evaluate(() => openApp("nat:dlg"));
    ck("diálogo do programa fica centralizado na aba, sem sair dela", await until(() => { const d = win("dlg"); if (d.length !== 2) return false; const dia = d.find(x => x.title === "Diálogo"), pr = d.find(x => x.title === "Dialogo"); return dia && pr && dia.ws === "1" && dia.rect.x >= pr.rect.x && dia.rect.x + dia.rect.width <= pr.rect.x + pr.rect.width; }), [win("dlg"), await p.evaluate(() => ODNative.why())]);
    ck("só o programa da aba ativa fica visível", win("alpha")[0].ws === "od-hid");

    /* janela que ninguém do OD abriu vira aba nova */
    sw.addWin({ pid: 888111, app_id: "intruso", title: "Intruso", w: 500, h: 400 });
    ck("janela estranha vira aba nova (não fica solta)", await until(() => p.evaluate(() => !!document.querySelector('#tabs .tab[data-app^="nat:w"]'))));
    await p.evaluate(() => closeTab([...document.querySelectorAll('#tabs .tab[data-app^="nat:w"]')][0].dataset.app));

    /* fechar a aba encerra o programa */
    await p.evaluate(() => activate("nat:alpha")); const alphaPid = win("alpha")[0].pid;
    sw.binding("nop od:close");
    ck("Super+Q fecha a aba e o programa", await until(() => p.evaluate(() => !document.querySelector('#tabs .tab[data-app="nat:alpha"]')) && win("alpha").length === 0));
    ck("o processo terminou", await until(() => { try { process.kill(alphaPid, 0); return false; } catch (e) { return true; } }));

    /* queda do programa: a aba avisa e oferece reabrir */
    await p.evaluate(() => openApp("nat:beta")); await until(() => win("beta").length === 1 && win("beta")[0].ws === "1");
    process.kill(win("beta")[0].pid, "SIGKILL");
    ck("programa que cai: a aba avisa", await until(() => p.evaluate(() => !!document.querySelector('.frame[data-app="nat:beta"].nat-ended')), 10000));
    ck("e a janela solta some", win("beta").length === 0);
    await p.evaluate(() => document.querySelector('.frame[data-app="nat:beta"] [data-nat=reopen]').click());
    ck("Abrir de novo reabre na mesma aba", await until(() => win("beta").length === 1 && win("beta")[0].ws === "1"), [win("beta"), await p.evaluate(() => ODNative.why())]);
    await p.evaluate(() => closeTab("nat:beta"));
    ck("fechar aba que já tinha reaberto também encerra", await until(() => win("beta").length === 0));

    /* sanidade: abas nativas nunca voltam de uma sessão anterior */
    ck("abas nativas não são guardadas entre sessões", await p.evaluate(() => { st.tabs.push("nat:fantasma"); ODNative.init(); return !st.tabs.includes("nat:fantasma"); }));
    ck("sem erros de JavaScript", errs.length === 0, errs);
  } catch (e) { ck("suíte quebrou: " + String(e.message).slice(0, 200), false); try { await p.screenshot({ path: "/tmp/native-fail.png" }); } catch (x) {} }
  try { proc.kill("SIGKILL"); } catch (e) {}
  sw.close(); for (const w of sw.dump()) try { process.kill(w.pid, "SIGKILL"); } catch (e) {}
  try { cp.execSync('pkill -f "node .*tests/fakeapp[.]js"', { stdio: "ignore" }); } catch (e) {}
  console.log(fails ? "native-suite: FALHAS " + fails : "native-suite: TUDO OK"); process.exit(fails ? 1 : 0);
})();
