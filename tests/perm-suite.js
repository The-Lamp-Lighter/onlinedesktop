/* permissões por app (Electron) */
const { _electron } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const BIN = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
const DD = path.join(ROOT, "desktop");
let fails = 0; const ck = (n, c, x) => { console.log((c ? "  ok  " : "  FALHA ") + n + (c ? "" : " -> " + JSON.stringify(x))); if (!c) fails++; };
async function permMain(){
const base='/tmp/pmT'+Date.now();fs.mkdirSync(base,{recursive:true});
const env={...process.env,OD_TEST_NOFSA:'1'};
 const app=await _electron.launch({executablePath:BIN,args:[DD,'--no-sandbox','--no-proxy-server','--user-data-dir='+base+'/ud'],env});
 const p=await app.firstWindow();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.waitForLoadState('load');await p.waitForTimeout(2000);
 await p.click('dialog [data-lk=new]');await p.fill('#lk-n','T');for (const q of ["#lk-p1", "#lk-p2"]) if (await p.$(q)) await p.fill(q, "senha1234");await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODPerms&&document.querySelector('#rail-apps .rail-btn'),null,{timeout:40000});await p.waitForTimeout(1500);
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 // abre app Foco e pede geolocalização dentro dele
 await p.evaluate(()=>openApp('foco'));await p.waitForTimeout(2500);
 const fr=()=>p.frames().find(f=>/apps\/foco/.test(f.url()));
 const q=()=>fr().evaluate(()=>navigator.permissions.query({name:'geolocation'}).then(r=>r.state));
 ck('sem resposta guardada o estado é negado até o pedido',await q()==='denied');
 fr().evaluate(()=>{navigator.geolocation.getCurrentPosition(()=>{},()=>{})}); // dispara o pedido
 await p.waitForSelector('.pm-dlg',{timeout:8000});
 ck('diálogo cita o app e o recurso',(await p.textContent('.pm-dlg')).includes('Foco')&&/location|localiza/i.test(await p.textContent('.pm-dlg')),await p.textContent('.pm-dlg'));
 await p.screenshot({path:'/tmp/perm-ask.png'});
 await p.click('.pm-dlg [data-pm="1"]');await p.waitForTimeout(800);
 ck('permitido e lembrado -> granted',await q()==='granted');
 const cfg=JSON.parse(fs.readFileSync(base+'/ud/od-desktop.json','utf8'));
 ck('guardado no arquivo de configuração',cfg.perms&&cfg.perms['app:foco']&&cfg.perms['app:foco'].geolocation==='allow',cfg.perms);
 // lista em Configurações + revogar
 await p.evaluate(()=>openAppearance());await p.waitForTimeout(600);
 ck('lista de permissões em Configurações',(await p.textContent('#sheet')).includes('Foco'));
 await p.screenshot({path:'/tmp/perm-list.png'});
 await p.click('[data-pmr="app:foco|geolocation"]');await p.waitForTimeout(800);
 ck('revogar remove a resposta guardada',!(JSON.parse(fs.readFileSync(base+'/ud/od-desktop.json','utf8')).perms||{})['app:foco']&&await q()==='denied');
 // negar
 fr().evaluate(()=>{navigator.geolocation.getCurrentPosition(()=>{},()=>{})});
 await p.waitForSelector('.pm-dlg');await p.click('.pm-dlg [data-pm="0"]');await p.waitForTimeout(800);
 ck('negado -> denied',await q()==='denied');
 // não lembrar
 await p.click('[data-pmr="*"]').catch(()=>{});await p.evaluate(()=>odDesktop.perms('reset'));await p.waitForTimeout(300);
 fr().evaluate(()=>{navigator.geolocation.getCurrentPosition(()=>{},()=>{})});
 await p.waitForSelector('.pm-dlg');await p.uncheck('#pm-rem');await p.click('.pm-dlg [data-pm="1"]');await p.waitForTimeout(800);
 ck('permitir sem lembrar não grava',!(JSON.parse(fs.readFileSync(base+'/ud/od-desktop.json','utf8')).perms||{})['app:foco']);
 // outro app é independente
 const other=await p.evaluate(async()=>{openApp('diario');await new Promise(r=>setTimeout(r,2500));return 1});
 const fd=p.frames().find(f=>/apps\/diario/.test(f.url()));
 fd.evaluate(()=>{navigator.geolocation.getCurrentPosition(()=>{},()=>{})});await p.waitForSelector('.pm-dlg',{timeout:8000});
 ck('outro app pergunta por conta própria (permissão é por app)',(await p.textContent('.pm-dlg')).includes('Diário')&&!(await p.textContent('.pm-dlg')).includes('Foco'),await p.textContent('.pm-dlg'));
 await p.click('.pm-dlg [data-pm="0"]');await p.waitForTimeout(500);
 ck('negar no Diário não afeta o Foco',(JSON.parse(fs.readFileSync(base+'/ud/od-desktop.json','utf8')).perms||{})['app:diario'].geolocation==='deny'&&!(JSON.parse(fs.readFileSync(base+'/ud/od-desktop.json','utf8')).perms||{})['app:foco']);
 // quadro principal e quadro principal nunca é perguntado: shell
 ck('o próprio OD (shell) já tem notificações liberadas',await p.evaluate(()=>navigator.permissions.query({name:'notifications'}).then(r=>r.state!=='denied')));
 console.log('erros JS:',errs);console.log(fails?'FALHAS: '+fails:'TUDO OK');app.process().kill('SIGKILL');

}
permMain().then(() => { console.log(fails ? "perm-suite: FALHAS " + fails : "perm-suite: TUDO OK"); process.exit(fails ? 1 : 0); });
