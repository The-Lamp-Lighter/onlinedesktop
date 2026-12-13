/* gerenciador de tarefas: motor (desktop/procs.js) contra o /proc de verdade + um /proc falso para casos de proteção */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const { createProcs } = require("../desktop/procs");
let fails = 0; const ck = (n, ok, x) => { console.log((ok ? "  ok  " : "  FALHA ") + n + (ok ? "" : " -> " + JSON.stringify(x))); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const alive = pid => { try { process.kill(pid, 0); const s = fs.readFileSync("/proc/" + pid + "/stat", "utf8"); return !/\)\s+[ZX]/.test(s); } catch (e) { return false; } };
const until = async (f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(40); } return false; };
const kids = []; const sp = (args, o) => { const c = cp.spawn(process.execPath, args, Object.assign({ stdio: "ignore", detached: true }, o)); kids.push(c); return c; };
const MARK = "odmark" + process.pid;

(async () => {
  const P = createProcs();
  const s0 = P.sample(), me = s0.list.find(p => p.pid === process.pid);
  ck("lista contém este processo, com nome e memória", me && /node/.test(me.name) && me.rss > 5e6 && me.threads >= 1, me);
  ck("números do sistema", s0.sys.mem.total > 1e8 && s0.sys.mem.avail > 0 && s0.sys.cores >= 1 && s0.sys.uptime > 0 && s0.sys.load.length === 3, s0.sys);
  ck("não lista nada estranho (todos com pid, ppid, estado)", s0.list.every(p => Number.isInteger(p.pid) && Number.isInteger(p.ppid) && typeof p.state === "string") && s0.list.length > 3);

  /* CPU, memória */
  const busy = sp(["-e", "while(1){} // " + MARK]), mem = sp(["-e", "const b=Buffer.alloc(90*1024*1024,1);setInterval(()=>{b[0]++},500) // " + MARK]);
  await sleep(500); P.sample(); await sleep(900); const s1 = P.sample();
  const pb = s1.list.find(p => p.pid === busy.pid), pm = s1.list.find(p => p.pid === mem.pid);
  ck("CPU % de quem está em laço infinito é alta", pb && pb.cpu > 50, pb && pb.cpu);
  ck("CPU % de quem está parado é baixa", pm && pm.cpu < 20, pm && pm.cpu);
  ck("memória do processo reflete o que ele reservou (>= 80 MB)", pm && pm.rss >= 80e6, pm && pm.rss);
  ck("uso de CPU do sistema > 0 com um laço rodando", s1.sys.cpu > 0, s1.sys.cpu);

  /* /proc falso: nomes com espaço/parênteses, proteções */
  const fp = fs.mkdtempSync(path.join(os.tmpdir(), "odproc-")); const put = (pid, name, state, ppid, cmd, pgrp) => { const d = path.join(fp, String(pid)); fs.mkdirSync(d); fs.writeFileSync(path.join(d, "stat"), `${pid} (${name}) ${state} ${ppid} ${pgrp || pid} ${pid} 0 -1 0 0 0 0 0 5 7 0 0 20 0 3 0 100 1000000 50 0 0 0\n`); fs.writeFileSync(path.join(d, "cmdline"), cmd); };
  put(1, "systemd", "S", 0, "/sbin/init\0"); put(2, "kthreadd", "S", 0, ""); put(3, "kworker/0:1", "I", 2, ""); put(50, "sway", "S", 1, "sway\0"); put(60, "a b (c) d", "S", 1, "/usr/bin/x\0--y\0"); put(70, "zzz", "Z", 1, ""); put(80, "foot", "S", 50, "foot\0");
  fs.writeFileSync(path.join(fp, "stat"), "cpu  100 0 100 800 0 0 0 0 0 0\ncpu0 100 0 100 800 0 0 0 0 0 0\n"); fs.writeFileSync(path.join(fp, "meminfo"), "MemTotal: 1000 kB\nMemAvailable: 400 kB\nSwapTotal: 0 kB\nSwapFree: 0 kB\n"); fs.writeFileSync(path.join(fp, "loadavg"), "0.5 0.4 0.3 1/100 99\n"); fs.writeFileSync(path.join(fp, "uptime"), "1234.5 100\n");
  const F = createProcs({ root: fp, hz: 100, page: 4096, selfPid: 999999 }), fs0 = F.sample();
  const fp60 = fs0.list.find(p => p.pid === 60);
  ck("nome com espaços e parênteses é lido inteiro", fp60 && fp60.name === "a b (c) d" && fp60.ppid === 1 && fp60.cmd === "/usr/bin/x --y" && fp60.rss === 50 * 4096 && fp60.threads === 3, fp60);
  ck("thread do kernel e zumbi são marcados", fs0.list.find(p => p.pid === 3).kernel === true && fs0.list.find(p => p.pid === 70).zombie === true);
  ck("memória e uptime do sistema falsos", fs0.sys.mem.total === 1024000 && fs0.sys.mem.used === 614400 && fs0.sys.uptime === 1235);
  ck("proteções: init, kernel, crítico", F.why(1) === "init" && F.why(0) === "init" && F.why(3) === "kernel" && F.why(50) === "critical" && F.why(60) === null && F.why(123456) === "gone", [F.why(1), F.why(3), F.why(50), F.why(60)]);
  ck("recusa encerrar init/kernel/crítico sem enviar sinal", (await F.kill(1, "kill")).error === "init" && (await F.kill(3, "kill")).error === "kernel" && (await F.kill(50, "term")).error === "critical");

  /* proteção do próprio processo e de quem o iniciou */
  ck("recusa matar o próprio processo", (await P.kill(process.pid, "kill")).error === "protected");
  ck("recusa matar o pai (quem iniciou o OD)", (await P.kill(process.ppid, "kill")).error === "protected" || process.ppid <= 1);
  const ext = createProcs({ protect: () => [busy.pid] });
  ck("processos auxiliares informados pelo OD são protegidos", (await ext.kill(busy.pid, "kill")).error === "protected" && alive(busy.pid));

  /* encerrar com educação: SIGTERM */
  const calm = sp(["-e", "setInterval(()=>{},1000) // " + MARK]); await sleep(300);
  ck("Encerrar (SIGTERM) funciona num processo comum", (await P.kill(calm.pid, "term")).ok && await until(() => !alive(calm.pid)));
  const stubborn = sp(["-e", "process.on('SIGTERM',()=>{});setInterval(()=>{},1000) // " + MARK]); await sleep(400);
  const rt = await P.kill(stubborn.pid, "term"); await sleep(600);
  ck("processo que ignora SIGTERM continua vivo (por isso existe o Forçar)", rt.ok && alive(stubborn.pid));
  const rk = await P.kill(stubborn.pid, "kill");
  ck("Forçar (SIGKILL) mata o que ignora SIGTERM", rk.ok && !alive(stubborn.pid), rk);

  /* árvore que se recria: supervisor + filho + neto, todos ignorando SIGTERM; o supervisor ressuscita quem morre */
  const sup = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "odsup-")), "sup.js");
  fs.writeFileSync(sup, `const cp=require("child_process");process.on("SIGTERM",()=>{});
if(process.argv[2]==="leaf"){process.on("SIGTERM",()=>{});setInterval(()=>{},1000);}
else if(process.argv[2]==="mid"){process.on("SIGTERM",()=>{});cp.spawn(process.execPath,[__filename,"leaf","${MARK}"],{stdio:"ignore"});cp.spawn(process.execPath,[__filename,"leaf","${MARK}"],{stdio:"ignore"});setInterval(()=>{},1000);}
else{const go=()=>{const c=cp.spawn(process.execPath,[__filename,"mid","${MARK}"],{stdio:"ignore"});c.on("exit",()=>setTimeout(go,50))};go();setInterval(()=>{},1000);}`);
  const tree = cp.spawn(process.execPath, [sup, "root", MARK], { stdio: "ignore", detached: true }); kids.push(tree);
  const mine = () => P.sample().list.filter(p => p.cmd.includes(MARK) && p.cmd.includes("sup.js"));
  await until(() => mine().length >= 4, 5000);
  ck("árvore de teste montada (supervisor, filho e 2 netos)", mine().length >= 4, mine().map(p => p.cmd));
  const midPid = mine().find(p => p.cmd.includes(" mid ")).pid;
  await P.kill(midPid, "kill"); await sleep(600);
  ck("matar só o filho NÃO resolve: o supervisor recria (é o problema que o Forçar da raiz resolve)", mine().filter(p => p.cmd.includes(" mid ")).length >= 1);
  const rr = await P.kill(tree.pid, "kill");
  ck("Forçar na raiz mata a árvore inteira", rr.ok && rr.killed.length >= 4, rr);
  await sleep(1500);
  ck("e nada renasce depois (1,5 s)", mine().length === 0, mine().map(p => p.cmd));

  /* zumbi: não dá para matar; avisa quem é o pai */
  const zp = cp.spawn("python3", ["-c", "import os,time\npid=os.fork()\nif pid==0:\n    os._exit(0)\ntime.sleep(30)\n#" + MARK], { stdio: "ignore", detached: true }); kids.push(zp);
  let z; await until(() => { z = P.sample().list.find(p => p.zombie && p.ppid === zp.pid); return !!z; }, 3000);
  const rz = z ? await P.kill(z.pid, "kill") : null;
  ck("zumbi: recusa e indica o pai", z && rz.error === "zombie" && rz.parent === zp.pid, rz);

  /* pausar e continuar */
  const pz = sp(["-e", "setInterval(()=>{},1000) // " + MARK]); await sleep(300);
  ck("pausar muda o estado para T", P.signal(pz.pid, "pause").ok && await until(() => (P.sample().list.find(p => p.pid === pz.pid) || {}).state === "T"));
  ck("continuar volta a rodar", P.signal(pz.pid, "resume").ok && await until(() => (P.sample().list.find(p => p.pid === pz.pid) || {}).state !== "T"));

  for (const k of kids) try { process.kill(-k.pid, "SIGKILL"); } catch (e) { try { process.kill(k.pid, "SIGKILL"); } catch (x) {} }
  console.log(fails ? "FALHAS: " + fails : "TUDO OK"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("QUEBROU", e); for (const k of kids) try { process.kill(k.pid, "SIGKILL"); } catch (x) {} process.exit(2); });
