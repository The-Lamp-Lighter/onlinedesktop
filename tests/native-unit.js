/* programas nativos nas abas: leitor de .desktop + cliente IPC + gerenciador, contra um sway falso que fala o protocolo de verdade */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const { create: fakeSway } = require("./fakesway");
const entries = require("../desktop/appentries"), swayipc = require("../desktop/swayipc"), { createNative } = require("../desktop/native");
let fails = 0; const ck = (n, ok, x) => { console.log((ok ? "  ok  " : "  FALHA ") + n + (ok ? "" : " -> " + JSON.stringify(x))); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await f(); if (v) return v; } catch (e) {} await sleep(40); } return false; };

(async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "odnat-")), apps = path.join(base, "applications"), sub = path.join(apps, "sub");
  fs.mkdirSync(sub, { recursive: true });
  const FA = path.join(__dirname, "fakeapp.js"), NODE = process.execPath;
  const de = (name, o) => fs.writeFileSync(path.join(o.dir || apps, name + ".desktop"), "[Desktop Entry]\nType=Application\n" + Object.entries(o.kv).map(([k, v]) => k + "=" + v).join("\n") + "\n" + (o.extra || ""));
  de("alpha", { kv: { Name: "Alpha", "Name[pt_BR]": "Alfa", Exec: `${NODE} ${FA} --id alpha --title Alpha`, Icon: "alpha-ic", Categories: "Graphics;3DGraphics;" } });
  de("forky", { kv: { Name: "Forky", Exec: `${NODE} ${FA} --id forky --fork --title Forky` } });
  de("dlg", { kv: { Name: "Dlg", Exec: `${NODE} ${FA} --id dlg --dialog 400 --title Dlg` } });
  de("crashy", { kv: { Name: "Crashy", Exec: `${NODE} ${FA} --id crashy --crash` } });
  de("nowin", { kv: { Name: "Nowin", Exec: `${NODE} ${FA} --id nowin --nowin` } });
  de("stub", { kv: { Name: "Stub", Exec: `${NODE} ${FA} --id stub --stubborn --title Stub` } });
  de("splash", { kv: { Name: "Splash", Exec: `${NODE} ${FA} --id splash --splash --title Main` } });
  de("fsapp", { kv: { Name: "FsApp", Exec: `${NODE} ${FA} --id fsapp --fs 300 --title Fs` } });
  de("shell", { kv: { Name: "Shell", Exec: `${NODE} ${FA} --id shell --title "a;touch ${base}/pwned"` } });
  de("hidden", { kv: { Name: "Hidden", Exec: "x", NoDisplay: "true" } });
  de("term", { kv: { Name: "Term", Exec: "x", Terminal: "true" } });
  de("notry", { kv: { Name: "NoTry", Exec: "x", TryExec: "/nao/existe/xyz" } });
  de("alpha2", { dir: sub, kv: { Name: "Alpha dup", Exec: "x" } });
  de("deep", { dir: sub, kv: { Name: "Deep", Exec: "deepcmd %U" } });
  fs.writeFileSync(path.join(apps, "broken.desktop"), "isto nao e um desktop");
  fs.writeFileSync(path.join(apps, "big.desktop"), "[Desktop Entry]\nType=Application\nName=Big\nExec=x\n" + "#".repeat(70000));
  const icons = path.join(base, "icons", "hicolor", "scalable", "apps"); fs.mkdirSync(icons, { recursive: true }); fs.writeFileSync(path.join(icons, "alpha-ic.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8"/></svg>');
  const env = Object.assign({}, process.env, { OD_APPS_DIRS: apps, OD_ICON_DIRS: path.join(base, "icons") });

  /* ----- leitor de .desktop ----- */
  const L = entries.scan({ env, lang: "pt-BR" }), by = Object.fromEntries(L.map(e => [e.id, e]));
  ck("lista só aplicativos válidos e visíveis", ["alpha", "forky", "dlg", "crashy", "nowin", "stub", "splash", "shell", "sub-deep", "sub-alpha2"].every(i => by[i]) && !by.hidden && !by.term && !by.notry && !by.broken && !by.big, L.map(e => e.id));
  ck("nome traduzido (pt_BR)", by.alpha.name === "Alfa");
  ck("nome em inglês cai no padrão", entries.scan({ env, lang: "en" }).find(e => e.id === "alpha").name === "Alpha");
  de("termemu", { kv: { Name: "TermEmu", Exec: `${NODE} ${FA} --id termemu`, Categories: "System;TerminalEmulator;" } });
  de("filemgr", { kv: { Name: "FileMgr", Exec: `${NODE} ${FA} --id filemgr`, Categories: "System;FileManager;" } });
  de("cfgtool", { kv: { Name: "CfgTool", Exec: `${NODE} ${FA} --id cfgtool`, Categories: "Settings;HardwareSettings;" } });
  ck("sem hideSystem, tudo aparece (compatível com antes)", ["termemu", "filemgr", "cfgtool"].every(id => entries.scan({ env, lang: "pt-BR" }).some(e => e.id === id)));
  const H = entries.scan({ env, lang: "pt-BR", hideSystem: true });
  ck("hideSystem esconde terminal, gerenciador de arquivos e configurações, e mantém os outros", !H.some(e => ["termemu", "filemgr", "cfgtool"].includes(e.id)) && H.some(e => e.id === "alpha"), H.map(e => e.id));
  ck("Exec vira lista de argumentos sem shell", by.shell.argv[by.shell.argv.length - 1] === `a;touch ${base}/pwned` && by["sub-deep"].argv.join() === "deepcmd");
  ck("ícone encontrado vira data URL", /^data:image\/svg\+xml;base64,/.test(entries.findIcon("alpha-ic", env) || ""));
  ck("ícone com caminho estranho é recusado", entries.findIcon("../../etc/passwd", env) === null && entries.findIcon("/etc/passwd", env) === null);
  ck("Exec com aspas e códigos", JSON.stringify(entries.execArgv('"/opt/a b/run" --f=%f "x y" %%')) === JSON.stringify(["/opt/a b/run", "--f=", "x y", "%"]) && entries.execArgv('"aberta') === null && entries.execArgv("") === null);

  /* ----- sway falso + cliente IPC ----- */
  const sw = fakeSway(path.join(base, "sway.sock")); await sw.listen();
  const OD = 4242, odId = sw.addOd(OD);
  const ipc = swayipc.create(sw.sock); await ipc.open();
  ck("IPC: versão/saídas/árvore", (await ipc.version()).major === 1 && (await ipc.outputs())[0].name === "HEADLESS-1" && (await ipc.tree()).type === "root");
  const evs = []; ipc.on((n, d) => evs.push([n, d])); await ipc.subscribe(["window", "binding"]);
  sw.binding("nop od:meta"); ck("IPC: recebe eventos", await until(() => evs.some(e => e[0] === "binding")));
  ck("IPC: comando inválido volta success:false", (await ipc.command("[con_id=99999] kill"))[0].success === false);
  ipc.close();

  /* ----- gerenciador ----- */
  const ev = []; const G = { noWin: 500, launch: 1500, term: 400, kill: 900, tick: 150 };
  const N = createNative({ sock: sw.sock, env, odPid: OD, emit: e => ev.push(e), grace: G, isDesc: (p, r) => false, childEnv: { FAKE_SWAY_CLIENT: sw.csock } });
  ck("conecta no sway", (await N.start()).ok === true && N.available());
  const win = tab => { const t = N.state().find(x => x.tab === tab); return t; };
  const dumpOf = f => sw.dump().filter(w => w.pid !== OD && (!f || f(w)));
  ck("lista pelo gerenciador", N.list("pt-BR").some(e => e.id === "alpha"));
  ck("abrir id desconhecido é recusado", N.launch("nao-existe").ok === false && N.launch("../x").ok === false);

  /* Alpha: abre escondido, vai para o retângulo, esconde, volta */
  let r = N.launch("alpha"); ck("abre aba nativa", r.ok && r.tab === "nat:alpha", r);
  ck("janela aparece e nasce escondida", await until(() => dumpOf(w => w.app_id === "alpha").length === 1 && dumpOf()[0].ws === "od-hid" && dumpOf()[0].floating && dumpOf()[0].border === "none"), sw.dump());
  ck("estado vira running", await until(() => ev.some(e => e.t === "state" && e.tab === "nat:alpha" && e.state === "running")));
  ck("show com retângulo inválido/ id inválido recusado", (await N.show("nat:alpha", { x: 0, y: 0, w: NaN, h: 5 })) === false && (await N.show("x;y", { x: 0, y: 0, w: 100, h: 100 })) === false);
  await N.show("nat:alpha", { x: 72, y: 56, w: 900, h: 600 });
  let w = dumpOf()[0];
  ck("mostra no retângulo da aba (soma a posição do OD)", w.ws === "1" && w.rect.x === 72 && w.rect.y === 56 && w.rect.width === 900 && w.rect.height === 600, w);
  ck("janela recebe o foco", sw.tree().nodes[0].nodes.flatMap(x => x.floating_nodes).some(n => n.focused && n.pid === w.pid));
  await N.show("nat:alpha", { x: 0, y: 0, w: 1280, h: 800 }); w = dumpOf()[0];
  ck("tela cheia do OD = retângulo maior", w.rect.width === 1280 && w.rect.height === 800 && w.rect.x === 0, w);
  await N.hide(); w = dumpOf()[0];
  ck("hide manda para o espaço escondido e devolve o foco ao OD", w.ws === "od-hid" && sw.tree().nodes[0].nodes.flatMap(x => x.nodes).some(n => n.id === odId && n.focused), w);
  await N.show("nat:alpha", { x: 72, y: 56, w: 900, h: 600 });

  /* o programa tenta se arrastar/redimensionar sozinho: volta ao lugar */
  sw.drag(w.id, 50, 40); ck("deslocamento feito pelo próprio programa é desfeito", await until(() => { const q = dumpOf()[0]; return q.rect.x === 72 && q.rect.y === 56; }), dumpOf()[0]);
  const ws2 = [...sw.wins.values()].find(x => x.app_id === "alpha"); ws2.rect.width = 300; ck("redimensionamento do programa é desfeito", await until(() => dumpOf()[0].rect.width === 900));

  /* Forky: o lançador morre e o filho (outro pid) aparece: casa por app_id */
  r = N.launch("forky"); ck("lançador que se desdobra: janela casa pelo app_id", await until(() => dumpOf(x => x.app_id === "forky").length === 1 && N.state().find(t => t.tab === "nat:forky").state === "running"), N.state());

  /* Dialog: segunda janela do mesmo programa, centralizada e com o tamanho dela */
  N.launch("dlg"); await until(() => dumpOf(x => x.app_id === "dlg").length === 2); await N.show("nat:dlg", { x: 100, y: 100, w: 1000, h: 600 });
  const dd = dumpOf(x => x.app_id === "dlg"); const prim = dd.find(x => x.title === "Dlg"), dia = dd.find(x => x.title === "Diálogo");
  ck("diálogo vai para a mesma aba", N.state().find(t => t.tab === "nat:dlg").wins === 2, N.state());
  ck("janela principal preenche a aba", prim.rect.x === 100 && prim.rect.width === 1000 && prim.rect.height === 600 && prim.ws === "1", prim);
  ck("diálogo mantém tamanho e fica centralizado na aba", dia.rect.width === 400 && dia.rect.height === 250 && dia.rect.x === 400 && dia.rect.y === 275 && dia.ws === "1", dia);
  await N.hide();

  /* Splash fecha enquanto a janela principal já existe: aba segue viva */
  N.launch("splash"); await sleep(1500);
  ck("splash que fecha não encerra a aba", N.state().find(t => t.tab === "nat:splash") && N.state().find(t => t.tab === "nat:splash").state === "running" && N.state().find(t => t.tab === "nat:splash").wins === 1, N.state());

  /* Tela cheia pedida pelo próprio programa (jogo/F11): respeitada; o atalho do OD tira dela e devolve à aba */
  ev.length = 0; N.launch("fsapp"); await until(() => dumpOf(x => x.app_id === "fsapp").length === 1); await N.show("nat:fsapp", { x: 72, y: 56, w: 900, h: 600 });
  ck("programa pede tela cheia: aviso ao OD e janela cobre a tela", await until(() => ev.some(e => e.t === "appfs" && e.on) && dumpOf(x => x.app_id === "fsapp")[0].fs === 1 && dumpOf(x => x.app_id === "fsapp")[0].rect.width === 1280), ev);
  await sleep(500); ck("não é re-encaixada à força enquanto está em tela cheia", dumpOf(x => x.app_id === "fsapp")[0].rect.width === 1280);
  ev.length = 0; sw.binding("nop od:meta");
  ck("atalho do OD (Meta) tira o programa da tela cheia e avisa o menu", await until(() => ev.some(e => e.t === "key" && e.k === "meta") && dumpOf(x => x.app_id === "fsapp")[0].fs === 0), dumpOf());
  ck("e a janela volta ao retângulo da aba", await until(() => { const q = dumpOf(x => x.app_id === "fsapp")[0]; return q.rect.width === 900 && q.rect.x === 72; }), dumpOf(x => x.app_id === "fsapp"));
  await N.hide();

  /* Janela órfã: nada fica solto, vira aba nova */
  ev.length = 0; const oid = sw.addWin({ pid: 777001, app_id: "intruso", title: "Intruso", w: 640, h: 480 });
  ck("janela que o OD não abriu vira aba nova", await until(() => ev.some(e => e.t === "orphan" && e.name === "Intruso")), ev);
  ck("e já nasce escondida/presa (não fica solta na tela)", await until(() => { const q = sw.dump().find(x => x.id === oid); return q && q.ws === "od-hid" && q.floating; }), sw.dump());

  /* Janelas do próprio OD (aviso, seletor de arquivo): flutuam no centro, não viram aba nem ficam escondidas */
  ev.length = 0; const did = sw.addWin({ pid: OD, title: "Aviso", w: 400, h: 200 });
  ck("janela do próprio OD (aviso) flutua no centro e não vira aba", await until(() => { const q = sw.dump().find(x => x.id === did); return q && q.floating && q.rect.x === 440 && q.rect.y === 300 && q.ws === "1"; }) && !ev.some(e => e.t === "orphan"), sw.dump().find(x => x.id === did));
  sw.closeWin(did);

  /* Atalhos globais (nop od:*) chegam ao OD */
  ev.length = 0; sw.binding("nop od:fullscreen"); sw.binding("nop od:evil"); sw.binding("exec rm -rf /");
  await sleep(300); ck("atalhos conhecidos viram eventos; desconhecidos e comandos ignorados", ev.filter(e => e.t === "key").map(e => e.k).join() === "fullscreen", ev);

  /* Fechar a aba pelo OD: pede o fechamento e a janela some; sem aviso de erro */
  ev.length = 0; await N.closeTab("nat:alpha");
  ck("fechar aba: programa encerra e a aba some", await until(() => !N.state().find(t => t.tab === "nat:alpha") && !dumpOf(x => x.app_id === "alpha").length), N.state());
  ck("fechar pelo OD não gera aviso de queda", !ev.some(e => e.tab === "nat:alpha" && e.t === "state" && e.state === "ended"), ev);
  r = N.launch("stub"); await until(() => dumpOf(x => x.app_id === "stub").length === 1); const stubPid = dumpOf(x => x.app_id === "stub")[0].pid;
  await N.closeTab("nat:stub");
  ck("programa teimoso que ignora o pedido é encerrado à força", await until(() => { try { process.kill(stubPid, 0); return false; } catch (e) { return true; } }, 4000) && !N.state().find(t => t.tab === "nat:stub"));

  /* Quedas */
  ev.length = 0; N.launch("crashy");
  ck("programa que quebra ao abrir: aviso de queda", await until(() => ev.some(e => e.tab === "nat:crashy" && e.state === "ended" && e.reason === "crashed")), ev);
  ev.length = 0; N.launch("nowin");
  ck("programa que não abre janela no prazo: aviso", await until(() => ev.some(e => e.tab === "nat:nowin" && e.state === "ended" && e.reason === "nowindow"), 4000), ev);
  N.launch("alpha"); await until(() => dumpOf(x => x.app_id === "alpha").length === 1); ev.length = 0;
  process.kill(dumpOf(x => x.app_id === "alpha")[0].pid, "SIGKILL");
  ck("programa que morre sozinho: aba avisa", await until(() => ev.some(e => e.tab === "nat:alpha" && e.state === "ended"), 4000), ev);
  ck("e a aba pode abrir de novo", N.launch("alpha").ok === true);

  /* Segurança: o ';' do argumento não virou comando */
  N.launch("shell"); await sleep(600); ck("argumento com ; não executa nada (sem shell)", !fs.existsSync(path.join(base, "pwned")));

  /* sway cai */
  ev.length = 0; sw.shutdown(); ck("aviso quando o sway encerra", await until(() => ev.some(e => e.t === "lost")));

  N.stop(); sw.close();
  for (const w of sw.dump()) try { process.kill(w.pid, "SIGKILL"); } catch (e) {}
  try { cp.execSync("pkill -f \"node .*tests/fakeapp[.]js\"", { stdio: "ignore" }); } catch (e) {}
  console.log(fails ? "FALHAS: " + fails : "TUDO OK"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("QUEBROU", e); try { cp.execSync("pkill -f \"node .*tests/fakeapp[.]js\"", { stdio: "ignore" }); } catch (e) {} process.exit(2); });
