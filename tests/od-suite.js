/* OnlineDesktop — suíte de testes automática.
   Uso:  NODE_PATH=$(npm root -g) xvfb-run -a node tests/od-suite.js chrome|electron [--offline] [--quick]
   - chrome:   Chrome real (headless) contra um servidor local da pasta do projeto
   - electron: o app de desktop (desktop/app é gerado por `node desktop/scripts/sync-web.js`)
   Relatório: tests/out/report-<modo>[-offline].json  +  capturas em tests/out/shots-<modo>/
   Sai com código 1 se algum teste obrigatório falhar. */
const { chromium, _electron } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");

const MODE = process.argv[2] === "electron" ? "electron" : "chrome";
const OFFLINE = process.argv.includes("--offline"), QUICK = process.argv.includes("--quick"), SYS_ONLY = process.argv.includes("--sys-only");
const SYS = (process.argv.find(a => a.startsWith("--sys=")) || "--sys=none").slice(6); // none | mock | fake  (ponte do sistema, só no Electron)
const ROOT = path.resolve(__dirname, ".."), OUT = path.join(__dirname, "out");
const SHOTS = path.join(OUT, "shots-" + MODE + (OFFLINE ? "-offline" : "") + (MODE === "electron" && SYS !== "none" ? "-sys-" + SYS : ""));
fs.mkdirSync(SHOTS, { recursive: true });

const R = { mode: MODE, offline: OFFLINE, start: new Date().toISOString(), checks: [], apps: {}, jsErrors: [], consoleErrors: [], localFailures: [], externalRequests: {}, timing: {} };
let cur = "boot";
const ck = (name, ok, info) => { R.checks.push({ name, ok: !!ok, info: info === undefined ? "" : String(info) }); console.log((ok ? "  ✓ " : "  ✗ ") + name + (info && !ok ? "  → " + info : "")); return !!ok; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve(port) {
  const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".zip": "application/zip", ".txt": "text/plain" };
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
      const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("404"); return; }
      r.writeHead(200, { "content-type": mime[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
    }).listen(port, "127.0.0.1", () => res(s));
  });
}

(async () => {
  let server = null, browser = null, app = null, page, base, FAKE_DIR = "";
  const t0 = Date.now();
  if (MODE === "chrome") {
    server = await serve(8841);
    browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--no-proxy-server", "--autoplay-policy=no-user-gesture-required"] });
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, serviceWorkers: "block" });
    await ctx.addInitScript(() => { try { delete window.showSaveFilePicker; delete window.showOpenFilePicker; delete window.showDirectoryPicker; } catch (e) {} });
    if (OFFLINE) await ctx.route(u => !/^(http:\/\/127\.0\.0\.1:8841|data:|blob:|about:)/.test(u.toString()), r => r.abort());
    page = await ctx.newPage(); base = "http://127.0.0.1:8841/index.html";
  } else {
    const dd = path.join(ROOT, "desktop");
    if (!fs.existsSync(path.join(dd, "app", "index.html"))) { console.error("Rode antes: node desktop/scripts/sync-web.js"); process.exit(2); }
    const electronBin = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
    const env = { ...process.env, OD_TEST_NOFSA: "1" };
    if (SYS === "mock") env.OD_SYS_MOCK = "1";
    if (SYS === "fake") { // ferramentas falsas (tests/fakebin) no lugar de nmcli, wpctl…: testa o motor Linux de verdade, sem hardware
      const sd = fs.mkdtempSync(path.join(require("os").tmpdir(), "odfake-ui-")); FAKE_DIR = sd;
      const bat = path.join(sd, "ps", "BAT0"); fs.mkdirSync(bat, { recursive: true }); fs.mkdirSync(path.join(sd, "ps", "AC"), { recursive: true });
      for (const [f, v] of Object.entries({ type: "Battery", capacity: "62", status: "Discharging", energy_now: "30000000", energy_full: "48000000", power_now: "9000000" })) fs.writeFileSync(path.join(bat, f), v + "\n");
      fs.writeFileSync(path.join(sd, "ps", "AC", "type"), "Mains\n"); fs.writeFileSync(path.join(sd, "ps", "AC", "online"), "0\n");
      Object.assign(env, { PATH: path.join(__dirname, "fakebin") + path.delimiter + process.env.PATH, FAKE_STATE: sd, OD_OS: "1", OD_SYSFS: path.join(sd, "ps"), SWAYSOCK: "/tmp/fake-sway" });
    }
    app = await _electron.launch({ executablePath: electronBin, args: [dd, "--no-sandbox", "--no-proxy-server", "--user-data-dir=/tmp/odsuite" + Date.now()], env });
    page = await app.firstWindow();
    if (OFFLINE) await page.context().route(u => !/^(od:\/\/|data:|blob:|about:|devtools:)/.test(u.toString()), r => r.abort());
    base = null;
  }

  /* ---- coleta de erros ---- */
  const isNet = m => /net::ERR|Failed to load resource|ERR_|NetworkError|Failed to fetch|Load failed/i.test(m);
  const localUrl = u => /^(http:\/\/127\.0\.0\.1:8841|od:\/\/|data:|blob:|about:|devtools:|chrome-extension:)/.test(u);
  page.on("pageerror", e => R.jsErrors.push({ at: cur, msg: String(e.message || e).slice(0, 300) }));
  page.on("console", m => { if (m.type() !== "error") return; const tx = m.text(); if (isNet(tx)) return; R.consoleErrors.push({ at: cur, msg: tx.slice(0, 300) }); });
  page.on("requestfailed", q => { const u = q.url(); if (localUrl(u)) { if (!/favicon/.test(u) && (q.failure() || {}).errorText !== "net::ERR_ABORTED") R.localFailures.push({ at: cur, url: u.slice(0, 200), why: (q.failure() || {}).errorText }); } });
  page.on("request", q => { const u = q.url(); if (!localUrl(u)) { let h = ""; try { h = new URL(u).host; } catch (e) {} (R.externalRequests[h] = R.externalRequests[h] || new Set()).add(cur); } });
  page.on("response", r => { const u = r.url(); if (localUrl(u) && r.status() >= 400 && !/favicon/.test(u)) R.localFailures.push({ at: cur, url: u.slice(0, 200), why: "HTTP " + r.status() }); });

  const eva = (fn, a) => page.evaluate(fn, a);
  const shot = async n => { try { await page.screenshot({ path: path.join(SHOTS, n + ".png") }); } catch (e) {} };

  /* ---- ponte do sistema: volume, rede, bluetooth, bateria, energia… ---- */
  const sysSection = async () => {
    console.log("\n[7b] Ponte do sistema (" + (MODE === "electron" ? SYS : "navegador") + ")");
    cur = "system";
    const closeAll = () => eva(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const p = document.getElementById("pop-sys"); if (p) p.hidden = true; });
    if (MODE !== "electron" || SYS === "none") {
      const info = await eva(() => ({ avail: !!(window.ODSystem && ODSystem.available), btn: !!document.getElementById("btn-sys") && !document.getElementById("btn-sys").hidden, has: !!(window.odDesktop && odDesktop.sys) }));
      if (MODE !== "electron") ck("navegador comum: nenhum botão de sistema aparece", !info.avail && !info.btn && !info.has, JSON.stringify(info));
      else ck("sem ferramentas do sistema: botão fica escondido e nada quebra", !info.btn, JSON.stringify(info));
      return;
    }
    await page.waitForFunction(() => window.ODSystem && ODSystem.available && ODSystem._state().caps, null, { timeout: 15000 }).catch(() => {});
    await sleep(600);
    const sy = (m, ...a) => page.evaluate(([m, a]) => odDesktop.sys(m, ...a), [m, a]);
    ck("botão do sistema aparece na barra", await eva(() => { const b = document.getElementById("btn-sys"); return !!b && !b.hidden && b.querySelector("svg") !== null; }));
    const caps = await sy("caps");
    ck("ponte reconhece tudo (rede, bluetooth, bateria, energia…)", ["audio", "brightness", "wifi", "bluetooth", "battery", "power", "timezone"].every(k => caps[k]), JSON.stringify(caps));
    // Central do sistema
    await page.click("#btn-sys"); await sleep(700);
    ck("Central do sistema abre", await eva(() => !document.getElementById("pop-sys").hidden && document.querySelectorAll("#pop-sys [data-sy-range]").length >= 1));
    await shot("sys-central");
    await eva(() => { const r = document.querySelector("#pop-sys [data-sy-range=vol]"); r.value = 33; r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(900);
    ck("slider de volume chega ao sistema", (await sy("status")).audio.volume === 33);
    await page.click("#pop-sys [data-sy=mute]"); await sleep(900);
    ck("silenciar funciona e o painel continua aberto", (await sy("status")).audio.muted === true && await eva(() => !document.getElementById("pop-sys").hidden));
    await page.click("#pop-sys [data-sy=mute]"); await sleep(700);
    // bateria baixa → aviso (só no mock, onde dá para simular)
    if (SYS === "mock") {
      await sy("__mock", { battery: { percent: 11, status: "discharging", minutes: 20 } }); await eva(() => ODSystem._refresh()); await sleep(700);
      ck("bateria fraca gera aviso no sino", await eva(() => st.notices.some(n => n.key === "sys-lowbat")));
      await sy("__mock", { battery: { percent: 62, status: "discharging", minutes: 205 } }); await eva(() => ODSystem._refresh());
    }
    // tela do Sistema
    await page.click("#pop-sys [data-sy=open-sheet]"); await sleep(700);
    ck("tela Sistema abre pela engrenagem", await eva(() => sheet.dataset.view === "system"));
    const tabs = await eva(() => [...document.querySelectorAll(".sy-tabs button")].map(b => b.dataset.sy.slice(4)));
    const sysBefore = R.jsErrors.length;
    for (const tb of tabs) { await page.click('.sy-tabs [data-sy="tab:' + tb + '"]'); await sleep(tb === "net" || tb === "bt" ? 1800 : 600); const tx = await eva(() => document.getElementById("sy-body").innerText); ck("aba " + tb + " mostra conteúdo", tx.trim().length > 10 && !/undefined|\[object|NaN/.test(tx), tx.slice(0, 60)); await shot("sys-aba-" + tb); }
    ck("nenhum erro de JavaScript percorrendo as abas", R.jsErrors.length === sysBefore);
    // Wi-Fi: senha errada, depois certa
    await page.click('.sy-tabs [data-sy="tab:net"]'); await sleep(1800);
    await page.click('[data-sy="wifi-sel:VIVO-1A2B"], [data-sy="wifi-sel:VIVO:1A2B"]'); await sleep(300);
    await page.fill("#sy-pw", "senhaerrada"); await page.press("#sy-pw", "Enter"); await sleep(2200);
    ck("Wi-Fi: senha errada mostra erro (e não conecta)", await eva(() => !!document.querySelector(".sy-err")) && (await sy("status")).network.wifi.connected.ssid !== undefined && !/VIVO/.test(String((await sy("status")).network.wifi.connected && (await sy("status")).network.wifi.connected.ssid)));
    await shot("sys-wifi-erro");
    await page.fill("#sy-pw", "12345678"); await page.press("#sy-pw", "Enter"); await sleep(2800);
    ck("Wi-Fi: senha certa conecta", /VIVO/.test(String(((await sy("status")).network.wifi.connected || {}).ssid)));
    // Bluetooth
    await page.click('.sy-tabs [data-sy="tab:bt"]'); await sleep(1200); await page.click('[data-sy="bt-scan"]'); await sleep(2400);
    await page.click('[data-sy="bt-con:DE:AD:BE:EF:00:01"]'); await sleep(2200);
    ck("Bluetooth: varrer, parear e conectar um dispositivo novo", (await sy("status")).bluetooth.connected.some(n => /K380/.test(n)));
    // Energia com confirmação
    await page.click('.sy-tabs [data-sy="tab:pwr"]'); await sleep(500);
    await page.click('[data-sy="pw:poweroff"]'); await sleep(300);
    const powers = async () => SYS === "mock" ? (await sy("__mock", {})).power : (fs.existsSync(path.join(FAKE_DIR, "power.log")) ? fs.readFileSync(path.join(FAKE_DIR, "power.log"), "utf8").split("\n").filter(Boolean) : []);
    ck("desligar pede confirmação e ainda NÃO desliga", await eva(() => document.querySelector('[data-sy="pw:poweroff"]').classList.contains("sure")) && (await powers()).length === 0);
    await page.click('[data-sy="pw:poweroff"]'); await sleep(2500);
    ck("segundo toque desliga (depois de salvar o disco)", (await powers()).join(",") === "poweroff", JSON.stringify(await powers()));
    // fuso horário e teclado
    await page.click('.sy-tabs [data-sy="tab:tm"]'); await sleep(900); await page.selectOption("[data-sy-sel=tz]", "Europe/Lisbon"); await sleep(800);
    ck("fuso horário muda", (await sy("tzGet")).tz === "Europe/Lisbon");
    await page.click('.sy-tabs [data-sy="tab:kb"]'); await sleep(800); await page.click('[data-sy="kb:us"]'); await sleep(700);
    ck("layout de teclado muda", await eva(() => document.querySelector('[data-sy="kb:us"]').classList.contains("on")));
    await closeAll();
    // integração: Configurações e paleta
    await eva(() => run("appearance")); await sleep(500);
    ck("Configurações tem o bloco Sistema", await eva(() => !!document.querySelector('#sheet [data-sy="open-sheet:vol"]')));
    await closeAll();
    ck("ação 'Ajustes do sistema' existe na busca", await eva(() => !!(ODSystem.act() && ODSystem.act()[0] === "sys-open")));
  };


  /* ---- 1. boot + criar disco ---- */
  console.log("\n[1] Boot e disco");
  const tb = Date.now();
  if (base) await page.goto(base, { waitUntil: "load" }); else await page.waitForLoadState("load");
  await page.waitForSelector("dialog [data-lk=new], [data-lk=fb-next]", { timeout: 20000 }).catch(() => {});
  if (await eva(() => !!document.querySelector("[data-lk=fb-next]"))) { await page.click("[data-lk=fb-next]"); await sleep(500); } // modo sistema: assistente de primeiro boot
  await page.waitForSelector("dialog [data-lk=new], #lk-n", { timeout: 20000 }).catch(() => {});
  ck("tela de bloqueio aparece", await eva(() => !!document.querySelector("dialog [data-lk=new], #lk-n")));
  R.timing.lockScreenMs = Date.now() - tb;
  if (await eva(() => !!document.querySelector("dialog [data-lk=new]"))) await page.click("dialog [data-lk=new]"); await page.fill("#lk-n", "Teste"); await page.fill("#lk-p1", "senha-de-teste-1"); await page.fill("#lk-p2", "senha-de-teste-1");
  const tc = Date.now(); await page.click("dialog button[type=submit]");
  await page.waitForFunction(() => typeof APPS !== "undefined" && document.querySelector("#home") && typeof ODPrograms !== "undefined" && !document.querySelector("dialog[open] [data-lk=new]"), null, { timeout: 40000 }).catch(() => {});
  await sleep(1500);
  R.timing.unlockToReadyMs = Date.now() - tc;
  ck("sistema carregou depois de criar o disco", await eva(() => typeof APPS !== "undefined" && typeof ODPrograms !== "undefined" && typeof ODManual !== "undefined"));
  // fecha boas-vindas/tour se houver
  for (let i = 0; i < 4; i++) { await eva(() => { try { const d = document.querySelector("dialog[open]"); if (d) { const b = d.querySelector("[data-act=w-start],[data-act=dlg-close],.tour-skip,[data-tour=skip]"); if (b) b.click(); else d.close(); } } catch (e) {} }); await sleep(250); }
  await shot("01-home");
  ck("versão exibida no sistema", await eva(() => typeof OD_VERSION === "string" && /^\d+\.\d+\.\d+$/.test(OD_VERSION)), await eva(() => OD_VERSION));
  ck("fontes locais carregadas (Outfit)", await eva(async () => { try { await document.fonts.load("600 16px Outfit"); return document.fonts.check("600 16px Outfit") && [...document.fonts].some(f => f.family.replace(/"/g, "") === "Outfit" && f.status === "loaded"); } catch (e) { return false; } }));

  if (!SYS_ONLY) {
  /* ---- 2. lista de apps ---- */
  const apps = await eva(() => APPS.map(a => ({ id: a.id, name: a.name, external: !!a.external, search: !!a.search, program: !!a.program, needsExt: !!a.needsExt, custom: !!a.custom, url: a.url })));
  console.log("\n[2] Apps (" + apps.length + ")");
  ck("catálogo de apps não está vazio", apps.length > 10, apps.length);
  ck("ids de apps são únicos", new Set(apps.map(a => a.id)).size === apps.length);
  ck("todo app tem ícone", await eva(() => APPS.every(a => !!ICONS[a.id] || a.external || a.search)), await eva(() => APPS.filter(a => !ICONS[a.id] && !a.external && !a.search).map(a => a.id).join(",")));

  const testable = apps.filter(a => !a.external && !a.search && !a.program && !(a.needsExt && MODE !== "electron"));
  for (const a of testable) {
    cur = "app:" + a.id; const info = { ok: true, problems: [] }; R.apps[a.id] = info;
    const t1 = Date.now();
    await eva(id => openApp(id), a.id);
    const ready = await page.waitForFunction(id => frames[id] && frames[id].ready, a.id, { timeout: 12000 }).then(() => true).catch(() => false);
    info.loadMs = Date.now() - t1;
    if (!ready) { info.ok = false; info.problems.push("iframe não terminou de carregar em 12s"); }
    await sleep(QUICK ? 600 : 1500);
    const body = await eva(id => { try { const d = frames[id].iframe.contentDocument; return d ? { len: (d.body ? d.body.innerText.trim().length : 0), kids: d.body ? d.body.children.length : 0, title: d.title } : null; } catch (e) { return { cross: true }; } }, a.id);
    info.body = body;
    if (body && !body.cross && body.kids === 0) { info.ok = false; info.problems.push("página do app está vazia"); }
    const myJs = R.jsErrors.filter(e => e.at === cur); if (myJs.length) { info.ok = false; info.problems.push(...myJs.map(e => "erro JS: " + e.msg)); }
    const myLocal = R.localFailures.filter(e => e.at === cur); if (myLocal.length) { info.ok = false; info.problems.push(...myLocal.map(e => "arquivo local falhou: " + e.url + " " + e.why)); }
    const myCons = R.consoleErrors.filter(e => e.at === cur); if (myCons.length) info.problems.push(...myCons.map(e => "console: " + e.msg));
    await shot("app-" + a.id);
    ck("app " + a.id + " abre", info.ok, info.problems.join(" | "));
    await eva(id => closeTab(id), a.id);
    await sleep(150);
  }
  cur = "shell";

  /* ---- 3. telas do sistema ---- */
  console.log("\n[3] Telas do sistema");
  const sheetTest = async (name, fn, expect) => {
    cur = "shell:" + name; const before = R.jsErrors.length;
    try { await eva(fn); await sleep(500); } catch (e) { ck(name, false, e.message); return; }
    const txt = await eva(() => { const d = document.querySelector("dialog[open]"); return d ? d.innerText : ""; });
    const okTxt = expect ? expect.test(txt) : txt.length > 20;
    const noErr = R.jsErrors.length === before;
    ck(name, okTxt && noErr, !okTxt ? "conteúdo inesperado: " + txt.slice(0, 80).replace(/\n/g, " ") : (!noErr ? R.jsErrors.slice(before).map(e => e.msg).join(" | ") : ""));
    await shot("tela-" + name.replace(/\W+/g, "-"));
    await eva(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
  };
  await sheetTest("Configurações", () => run("appearance"), /./);
  await sheetTest("Gerenciar apps", () => run("apps-manage"), /./);
  await sheetTest("Tarefas", () => run("tasks"), /./);
  await sheetTest("Manual", () => run("manual"), /./);
  await sheetTest("Perfil", () => run("profile"), /./);
  await sheetTest("Estatísticas", () => run("stats"), /./);
  await sheetTest("Backup", () => run("backup"), /./);
  await sheetTest("Coleção", () => run("collection"), /./);
  await sheetTest("Busca (paleta)", () => run("search"), null);
  await eva(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); });

  console.log("\n[4] Manual (todas as seções, 3 idiomas)");
  for (const lang of ["pt-BR", "en", "es"]) {
    cur = "manual:" + lang;
    await eva(l => setLang(l), lang); await sleep(300);
    const n = await eva(() => { ODManual.open(0); return (document.querySelectorAll("#sheet [data-act=man-go]").length) || 0; });
    let bad = [];
    const total = await eva(() => { ODManual.open(0); const m = document.querySelectorAll("#sheet [data-act='man-go']"); return m.length; });
    for (let i = 0; i < Math.max(total, 1); i++) {
      const r = await eva(i => { try { ODManual.go(i); const tx = document.querySelector("#sheet").innerText; return { len: tx.length, bad: /undefined|\[object|NaN/.test(tx) }; } catch (e) { return { err: String(e) }; } }, i);
      if (r.err || r.bad || r.len < 40) bad.push(i + ":" + (r.err || (r.bad ? "texto quebrado" : "vazio")));
    }
    ck("manual " + lang + " — " + total + " seções sem erro", bad.length === 0 && total > 5, bad.join(", "));
    await eva(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
  }
  await eva(() => setLang("pt-BR"));

  console.log("\n[5] Idiomas e aparência");
  for (const lang of ["pt-BR", "en", "es"]) {
    cur = "lang:" + lang; const before = R.jsErrors.length;
    await eva(l => setLang(l), lang); await sleep(250);
    const txt = await eva(() => document.body.innerText);
    ck("idioma " + lang + " sem textos quebrados", !/undefined|\[object Object\]|\bNaN\b/.test(txt) && R.jsErrors.length === before, (txt.match(/.{0,20}(undefined|\[object Object\]|\bNaN\b).{0,20}/) || [""])[0]);
  }
  await eva(() => setLang("pt-BR"));
  const skins = await eva(() => (typeof SKINS !== "undefined" ? SKINS.map(s => s.id) : []));
  let skinBad = [];
  for (const s of skins.slice(0, QUICK ? 3 : 20)) { cur = "skin:" + s; const before = R.jsErrors.length; await eva(id => { try { run("set-skin", { skin: id }); } catch (e) {} }, s); await sleep(120); if (R.jsErrors.length !== before) skinBad.push(s); }
  ck("temas (" + skins.length + ") trocam sem erro", skinBad.length === 0, skinBad.join(","));
  for (const m of ["dark", "light", "auto"]) { cur = "mode:" + m; const before = R.jsErrors.length; await eva(m => run("set-mode", { mode: m }), m); await sleep(150); ck("modo " + m, R.jsErrors.length === before); }
  await eva(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));

  console.log("\n[6] Gerenciador, programas, abas");
  cur = "manager";
  const mg = await eva(() => {
    const out = {}; const all = APPS.filter(a => !a.custom && !a.program).map(a => a.id);
    ODManager.setOff && ODManager.setOff(all[0], true); ODManager.apply();
    out.hidden = !APPS.find(a => a.id === all[0]);
    ODManager.setOff(all[0], false); ODManager.apply();
    out.back = !!APPS.find(a => a.id === all[0]); return out;
  });
  ck("desligar e religar um app", mg.hidden && mg.back, JSON.stringify(mg));
  const tabs = await eva(() => { const ids = APPS.filter(a => !a.external && !a.search && !a.program && !a.needsExt).slice(0, 4).map(a => a.id); ids.forEach(openApp); const n = st.tabs.length; ids.forEach(closeTab); return { opened: n, left: st.tabs.length, active: st.active }; });
  ck("abrir 4 abas e fechar todas volta pra home", tabs.opened >= 4 && tabs.left === 0 && tabs.active === "home", JSON.stringify(tabs));
  ck("anti-duplicidade: abrir o mesmo app 2x mantém 1 aba", await eva(() => { const id = APPS.find(a => !a.external && !a.search && !a.program && !a.needsExt).id; openApp(id); openApp(id); const c = st.tabs.filter(x => x === id).length; closeTab(id); return c === 1; }));

  /* ---- 7. persistência (salvar e destravar de novo) ---- */
  console.log("\n[7] Persistência");
  cur = "persist";
  const saved = await eva(async () => { st.__suite = "ok-" + 42; try { await ODLock.save({ manual: true }); } catch (e) { return String(e); } return "ok"; });
  ck("salvar o disco", saved === "ok", saved);

  } // fim das seções 2..7 (puladas com --sys-only)

  /* ---- 7b. ponte do sistema ---- */
  await sysSection();

  /* ---- 8. memória / desempenho ---- */
  const perf = await eva(() => ({ mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, nodes: document.getElementsByTagName("*").length, scripts: document.scripts.length }));
  R.timing.heapMB = perf.mem; R.timing.domNodes = perf.nodes;
  ck("memória JS razoável (< 150 MB)", perf.mem === null || perf.mem < 150, perf.mem + " MB");

  /* privacidade: ao abrir, nenhum app deve falar com a internet por conta própria (só os que SÃO sites) */
  const SITE_APPS = { nebulosa: 1, whatsapp: 1 };
  const chatty = []; for (const [h, ats] of Object.entries(R.externalRequests)) for (const at of ats) { const m = /^app:(.+)$/.exec(at); if (m && !SITE_APPS[m[1]]) chatty.push(m[1] + "→" + h); }
  ck("nenhum app conecta à internet sozinho ao abrir (privacidade/offline)", chatty.length === 0, chatty.join(", "));

  /* ---- 9. relatório ---- */
  R.timing.totalSec = Math.round((Date.now() - t0) / 1000);
  R.externalHosts = Object.fromEntries(Object.entries(R.externalRequests).map(([h, s]) => [h, [...s].slice(0, 6)])); delete R.externalRequests;
  R.summary = { checks: R.checks.length, failed: R.checks.filter(c => !c.ok).length, jsErrors: R.jsErrors.length, localFailures: R.localFailures.length, consoleErrors: R.consoleErrors.length };
  const fn = path.join(OUT, "report-" + MODE + (OFFLINE ? "-offline" : "") + ".json"); fs.writeFileSync(fn, JSON.stringify(R, null, 1));
  console.log("\n===== RESUMO (" + MODE + (OFFLINE ? ", offline" : "") + ") =====");
  console.log(JSON.stringify(R.summary), "| tempo", R.timing.totalSec + "s | desbloqueio→pronto", R.timing.unlockToReadyMs + "ms | heap", R.timing.heapMB + "MB");
  const slow = Object.entries(R.apps).filter(([, v]) => v.loadMs > 3000).map(([k, v]) => k + " " + v.loadMs + "ms"); if (slow.length) console.log("apps lentos (>3s):", slow.join(", "));
  if (R.jsErrors.length) console.log("ERROS JS:", R.jsErrors.slice(0, 15));
  if (R.localFailures.length) console.log("ARQUIVOS LOCAIS FALHANDO:", R.localFailures.slice(0, 15));
  if (R.consoleErrors.length) console.log("console.error (aviso):", R.consoleErrors.slice(0, 10));
  console.log("hosts externos tocados:", Object.keys(R.externalHosts).join(", ") || "(nenhum)");
  console.log("relatório:", fn);
  try { if (app) app.process().kill("SIGKILL"); if (browser) await browser.close(); if (server) server.close(); } catch (e) {}
  process.exit(R.summary.failed || R.summary.jsErrors || R.summary.localFailures ? 1 : 0);
})().catch(e => { console.error("SUÍTE QUEBROU:", e); process.exit(3); });
