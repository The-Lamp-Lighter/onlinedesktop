/* modo sistema: primeiro boot (sem senha e sem .odisk), arquivos reais, estado em arquivo comum, energia */
const { _electron } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const BIN = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
const DD = path.join(ROOT, "desktop");
let fails = 0; const ck = (n, c, x) => { console.log((c ? "  ok  " : "  FALHA ") + n + (c ? "" : " -> " + JSON.stringify(x))); if (!c) fails++; };
async function osBasic(){
const base='/tmp/osT'+Date.now();fs.mkdirSync(base+'/home',{recursive:true});
const env={...process.env,OD_TEST_NOFSA:'1',OD_SYS_MOCK:'1',OD_OS:'1',OD_STATE:base+'/state',OD_HOME:base+'/home'};
const launch=()=>_electron.launch({executablePath:BIN,args:[DD,'--no-sandbox','--no-proxy-server','--user-data-dir='+base+'/ud'],env});
 let app=await launch();let p=await app.firstWindow();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.waitForLoadState('load');await p.waitForTimeout(2500);
 ck('primeiro boot mostra assistente',await p.evaluate(()=>document.querySelector('#lock').dataset.s)==='firstboot');
 await p.screenshot({path:'/tmp/os-fb.png'});
 ck('fuso e teclado aparecem (mock)',await p.evaluate(()=>!document.querySelector('#fb-tzr').hidden&&!document.querySelector('#fb-kbr').hidden));
 await p.selectOption('#fb-tz','Europe/Lisbon');await p.click('[data-lk=fb-next]');await p.waitForTimeout(600);
 ck('vai para criar usuário',await p.evaluate(()=>document.querySelector('#lock').dataset.s)==='create');
 ck('sem opção de escolher arquivo',await p.evaluate(()=>!document.querySelector('#lk-rem')&&!document.querySelector('[data-lk=again]')));
 ck('criar usuário NÃO pede senha',await p.evaluate(()=>!document.querySelector('#lk-p1')&&!document.querySelector('#lk-p2')));
 await p.fill('#lk-n','Luna');await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODStart&&ODFS.main.ready,null,{timeout:40000});await p.waitForTimeout(1500);
 ck('estado gravado no disco como arquivo comum (JSON)',(()=>{try{const j=JSON.parse(fs.readFileSync(base+'/state/od-state.json','utf8'));return j.od==='state'&&j.profile&&j.profile.name==='Luna'&&!!j.sys}catch(e){return false}})());
 ck('modo sistema: sem .odisk na interface',await p.evaluate(()=>document.body.classList.contains('osm')&&getComputedStyle(document.querySelector('#btn-backup')).display==='none'&&!window.ODOS));
 ck('mock: fuso gravado',await p.evaluate(async()=>(await odDesktop.sys('tzGet')).tz)==='Europe/Lisbon');
 ck('pastas reais criadas',fs.existsSync(base+'/home/Documents')&&fs.existsSync(base+'/home/Images'),fs.readdirSync(base+'/home'));
 ck('ODFS.main é real',await p.evaluate(()=>ODFS.main.real===true));
 // criar pasta e arquivo pelo volume
 const r=await p.evaluate(async()=>{const v=ODFS.main;const d=v.mkdir('root','Projetos');const f=await v.write(d.id,'nota.txt','olá mundo');await new Promise(r=>setTimeout(r,600));return {d:d.id,f:f.id,exists:!!v.node(f.id),name:v.node(f.id)&&v.node(f.id).n}});
 ck('mkdir+write refletem no disco',fs.existsSync(base+'/home/Projetos/nota.txt')&&fs.readFileSync(base+'/home/Projetos/nota.txt','utf8')==='olá mundo',r);
 ck('id estável após refresh',r.exists,r);
 // lê de volta, edita, renomeia, move, lixeira
 const r2=await p.evaluate(async()=>{const v=ODFS.main;const f=v.children('root').find(n=>n.n==='Projetos');const a=v.children(f.id).find(n=>n.n==='nota.txt');const t1=await v.readText(a.id);await v.update(a.id,'novo texto');v.rename(a.id,'renomeada.txt');await new Promise(r=>setTimeout(r,700));const b=v.children(f.id).find(n=>n.n==='renomeada.txt');return {t1,b:!!b,bid:b&&b.id}});
 ck('lê e atualiza e renomeia',r2.t1==='olá mundo'&&fs.existsSync(base+'/home/Projetos/renomeada.txt')&&fs.readFileSync(base+'/home/Projetos/renomeada.txt','utf8')==='novo texto'&&!fs.existsSync(base+'/home/Projetos/nota.txt'),r2);
 const r3=await p.evaluate(async()=>{const v=ODFS.main;const docs=v.children('root').find(n=>n.n==='Documents');const f=v.children('root').find(n=>n.n==='Projetos');const a=v.children(f.id).find(n=>n.n==='renomeada.txt');v.move([a.id],docs.id);await new Promise(r=>setTimeout(r,700));const a2=v.children(docs.id).find(n=>n.n==='renomeada.txt');v.toTrash([a2.id]);await new Promise(r=>setTimeout(r,800));return {trash:v.trash().map(n=>n.n)}});
 ck('mover e lixeira',fs.existsSync(base+'/home/.Trash/files')&&fs.readdirSync(base+'/home/.Trash/files').length===1&&!fs.existsSync(base+'/home/Documents/renomeada.txt')&&r3.trash.includes('renomeada.txt'),r3);
 const r4=await p.evaluate(async()=>{const v=ODFS.main;const t=v.trash()[0];v.restore([t.id]);await new Promise(r=>setTimeout(r,800));return v.children(v.children('root').find(n=>n.n==='Documents').id).map(n=>n.n)});
 ck('restaurar da lixeira',fs.existsSync(base+'/home/Documents/renomeada.txt')&&r4.includes('renomeada.txt'),r4);
 // mudança externa
 fs.writeFileSync(base+'/home/externo.txt','de fora');await p.waitForTimeout(1800);
 ck('arquivo criado fora aparece sozinho (watch)',await p.evaluate(()=>!!ODFS.main.children('root').find(n=>n.n==='externo.txt')));
 // arquivo com nome perigoso via volume
 const r5=await p.evaluate(async()=>{const v=ODFS.main;try{const n=await v.write('root','../../fora.txt','x');await new Promise(r=>setTimeout(r,500));return n.n}catch(e){return 'erro '+e.message}});
 ck('nome com ../ é neutralizado',!fs.existsSync(base+'/fora.txt')&&!fs.existsSync('/tmp/fora.txt'),r5);
 // Arquivos app abre
 await p.evaluate(()=>openApp('arquivos'));await p.waitForTimeout(2500);
 const fr=p.frames().find(f=>/arquivos/.test(f.url()));
 ck('app Arquivos mostra pastas reais',fr&&(await fr.evaluate(()=>document.body.innerText)).includes('Projetos'),fr&&(await fr.evaluate(()=>document.body.innerText)).slice(0,200));
 await p.screenshot({path:'/tmp/os-files.png'});
 // menu Iniciar no modo sistema (energia simulada)
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 await p.keyboard.down('Meta');await p.keyboard.up('Meta');await p.waitForTimeout(500);
 ck('Meta abre o menu Iniciar no Electron',await p.evaluate(()=>ODStart.isOpen()));
 await p.click('.st-hb [data-st=power]');await p.waitForTimeout(300);
 ck('modo sistema: menu de energia tem Suspender, Reiniciar e Desligar',await p.evaluate(()=>{const k=[...document.querySelectorAll('#st-power [data-k]')].map(b=>b.dataset.k);return ['signout','suspend','reboot','poweroff'].every(x=>k.includes(x))&&!k.includes('lock')}));
 ck('modo sistema: menu Iniciar sem bloquear/backup e a barra sem cadeado',await p.evaluate(()=>!document.querySelector('.st-hb [data-a=lock]')&&getComputedStyle(document.querySelector('#btn-lock')).display==='none'));
 await p.click('#st-power [data-k=poweroff]');await p.waitForTimeout(300);
 ck('Desligar pede segundo toque',await p.evaluate(()=>document.querySelector('#st-power [data-k=poweroff]').classList.contains('sure')&&ODStart.isOpen()));
 await p.screenshot({path:'/tmp/os-start-power.png'});
 await p.click('#st-power [data-k=poweroff]');await p.waitForTimeout(1500);
 ck('segundo toque executa (simulado) e fecha o menu',!(await p.evaluate(()=>ODStart.isOpen())));
 await p.evaluate(()=>{document.querySelectorAll('.toast').forEach(t=>t.remove())});
 await p.evaluate(()=>ODLock.save({manual:true}));await p.waitForTimeout(500);
 app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,800));
 // segundo boot: entra direto (sem senha, sem tela de login)
 app=await launch();p=await app.firstWindow();p.on('pageerror',e=>errs.push(e.message));await p.waitForLoadState('load');
 await p.waitForFunction(()=>window.ODStart&&ODFS.main.ready,null,{timeout:40000});await p.waitForTimeout(1500);
 ck('segundo boot entra direto, sem pedir senha',await p.evaluate(()=>!document.querySelector('#lock').open&&st.profile.name==='Luna'));
 ck('arquivos reais continuam',await p.evaluate(()=>!!ODFS.main.children('root').find(n=>n.n==='Projetos')));
 await p.screenshot({path:'/tmp/os-login.png'});
 // bloquear tela: no modo sistema avisa que chega na etapa de Segurança
 await p.evaluate(()=>{document.querySelectorAll('.toast').forEach(t=>t.remove());ODLock.lock()});await p.waitForTimeout(500);
 ck('bloqueio não abre tela com senha; avisa',await p.evaluate(()=>!document.querySelector('#lock').open&&[...document.querySelectorAll('.toast')].length>0));
 // painel de backup/senha não existe mais
 await p.evaluate(()=>{ODLock.panel();ODLock.panel('pw')});await p.waitForTimeout(400);
 ck('painel de backup e troca de senha não abrem',await p.evaluate(()=>!document.querySelector('#dk-pwf')&&!document.querySelector('[data-dk=save]')));
 // arquivo ilegível ou de formato antigo: guarda de lado e começa limpo, sem apagar os arquivos do usuário
 app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,800));
 fs.writeFileSync(base+'/state/od-state.json','isto nao e json');
 app=await launch();p=await app.firstWindow();p.on('pageerror',e=>errs.push(e.message));await p.waitForLoadState('load');await p.waitForTimeout(3000);
 ck('estado ilegível volta ao primeiro boot',await p.evaluate(()=>document.querySelector('#lock').dataset.s)==='firstboot');
 ck('estado ilegível fica guardado de lado e NÃO apaga arquivos',fs.readdirSync(base+'/state').some(n=>n.startsWith('od-state.json.old-'))&&fs.existsSync(base+'/home/Projetos'),fs.readdirSync(base+'/state'));
 console.log('erros JS:',errs);console.log(fails?'FALHAS: '+fails:'TUDO OK');app.process().kill('SIGKILL');

}
(async () => { await osBasic(); console.log(fails ? "os-suite: FALHAS " + fails : "os-suite: TUDO OK"); process.exit(fails ? 1 : 0); })();
