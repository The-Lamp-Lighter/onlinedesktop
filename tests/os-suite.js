/* modo sistema: primeiro boot, login, arquivos reais, importar/exportar .odisk */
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
 await p.fill('#lk-n','Luna');await p.fill('#lk-p1','senha1234');await p.fill('#lk-p2','senha1234');await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODStart&&ODFS.main.ready,null,{timeout:40000});await p.waitForTimeout(1500);
 ck('state gravado no disco',fs.existsSync(base+'/state/system.odisk')&&fs.statSync(base+'/state/system.odisk').size>100);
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
 ck('modo sistema: menu de energia tem Suspender, Reiniciar e Desligar',await p.evaluate(()=>{const k=[...document.querySelectorAll('#st-power [data-k]')].map(b=>b.dataset.k);return ['lock','signout','suspend','reboot','poweroff'].every(x=>k.includes(x))}));
 await p.click('#st-power [data-k=poweroff]');await p.waitForTimeout(300);
 ck('Desligar pede segundo toque',await p.evaluate(()=>document.querySelector('#st-power [data-k=poweroff]').classList.contains('sure')&&ODStart.isOpen()));
 await p.screenshot({path:'/tmp/os-start-power.png'});
 await p.click('#st-power [data-k=poweroff]');await p.waitForTimeout(1500);
 ck('segundo toque executa (simulado) e fecha o menu',!(await p.evaluate(()=>ODStart.isOpen())));
 await p.evaluate(()=>{document.querySelectorAll('.toast').forEach(t=>t.remove())});
 await p.evaluate(()=>ODLock.save({manual:true}));await p.waitForTimeout(500);
 app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,800));
 // segundo boot: login
 app=await launch();p=await app.firstWindow();p.on('pageerror',e=>errs.push(e.message));await p.waitForLoadState('load');await p.waitForTimeout(2500);
 ck('segundo boot cai direto no login',await p.evaluate(()=>document.querySelector('#lock').dataset.s)==='unlock'&&(await p.evaluate(()=>document.querySelector('#lock h2').textContent)).includes('Luna'));
 await p.screenshot({path:'/tmp/os-login.png'});
 await p.fill('#lk-p1','errada');await p.press('#lk-p1','Enter');await p.waitForTimeout(1500);
 ck('senha errada recusada',await p.evaluate(()=>document.querySelector('#lk-msg').classList.contains('bad')));
 await p.fill('#lk-p1','senha1234');await p.press('#lk-p1','Enter');
 await p.waitForFunction(()=>window.ODStart&&ODFS.main.ready,null,{timeout:40000});await p.waitForTimeout(1200);
 ck('entra e perfil preservado',await p.evaluate(()=>st.profile.name)==='Luna');
 ck('arquivos reais continuam',await p.evaluate(()=>!!ODFS.main.children('root').find(n=>n.n==='Projetos')));
 // esqueci a senha → reset
 await p.evaluate(()=>ODLock.reload(true));await p.waitForTimeout(3000);
 await p.click('[data-lk=forgot]');await p.waitForTimeout(400);await p.click('[data-lk=os-reset]');await p.waitForTimeout(400);await p.click('.dk-ask [data-v=yes]');await p.waitForTimeout(800);
 ck('reset volta ao primeiro boot',await p.evaluate(()=>document.querySelector('#lock').dataset.s)==='firstboot');
 ck('reset guarda cópia e NÃO apaga arquivos',fs.readdirSync(base+'/state').some(n=>n.startsWith('system.odisk.old-'))&&fs.existsSync(base+'/home/Projetos'),fs.readdirSync(base+'/state'));
 console.log('erros JS:',errs);console.log(fails?'FALHAS: '+fails:'TUDO OK');app.process().kill('SIGKILL');

}
async function osMove(){
const base='/tmp/osU'+Date.now();fs.mkdirSync(base+'/home',{recursive:true});
const env={...process.env,OD_TEST_NOFSA:'1',OD_SYS_MOCK:'1',OD_OS:'1',OD_STATE:base+'/state',OD_HOME:base+'/home'};
const launch=()=>_electron.launch({executablePath:BIN,args:[DD,'--no-sandbox','--no-proxy-server','--user-data-dir='+base+'/ud'],env});
 let app=await launch();let p=await app.firstWindow();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/warn|error/.test(m.type()))console.log('CONSOLE',m.text().slice(0,300))});await p.waitForLoadState('load');await p.waitForTimeout(2500);
 await p.click('[data-lk=fb-next]');await p.waitForTimeout(500);await p.fill('#lk-n','Luna');await p.fill('#lk-p1','senha1234');await p.fill('#lk-p2','senha1234');await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODOS&&ODFS.main.ready,null,{timeout:40000});await p.waitForTimeout(1500);
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 // dados para exportar
 await p.evaluate(async()=>{const v=ODFS.main;const d=v.children('root').find(n=>n.n==='Documents');await v.write(d.id,'poema.txt','rosas são vermelhas');const sub=v.mkdir(d.id,'Sub');await v.write(sub.id,'bin.dat',new Uint8Array([1,2,3,4,5]));ODStore.setItem('od:teste-chave','valor-exportado');await new Promise(r=>setTimeout(r,700));});
 await p.evaluate(()=>ODLock.panel());await p.waitForTimeout(500);
 ck('painel mostra exportar/importar no modo sistema',await p.evaluate(()=>!!document.querySelector('[data-os=export]')&&!!document.querySelector('[data-os=import]')));
 await p.screenshot({path:'/tmp/os-panel.png'});
 await p.click('[data-os=export]');await p.waitForTimeout(400);
 await p.fill('#os-p1','abc');await p.fill('#os-p2','abc');await p.click('.os-dlg [data-o=go]');await p.waitForTimeout(300);
 ck('senha curta recusada',(await p.textContent('#os-msg')).length>3);
 await p.fill('#os-p1','export1234');await p.fill('#os-p2','outra');await p.click('.os-dlg [data-o=go]');await p.waitForTimeout(300);
 ck('senhas diferentes recusadas',(await p.textContent('#os-msg')).length>3);
 await p.screenshot({path:'/tmp/os-export.png'});
 await p.fill('#os-p2','export1234');await p.click('.os-dlg [data-o=go]');
 await p.waitForFunction(()=>!document.querySelector('.os-dlg'),null,{timeout:60000});await p.waitForTimeout(1500);
 console.log('home:',fs.readdirSync(base+'/home'),await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent)));const exp=fs.existsSync(base+'/home/Exported')?fs.readdirSync(base+'/home/Exported'):[];
 ck('arquivo .odisk exportado em Exported',exp.length===1&&exp[0].endsWith('.odisk'),exp);
 const ef=base+'/home/Exported/'+exp[0];
 ck('conteúdo exportado é criptografado (sem texto claro)',!fs.readFileSync(ef).includes('rosas são vermelhas')&&!fs.readFileSync(ef).includes('valor-exportado'));
 // novo sistema (outra pessoa/computador) importa
 app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,800));
 const base2='/tmp/osV'+Date.now();fs.mkdirSync(base2+'/home',{recursive:true});env.OD_STATE=base2+'/state';env.OD_HOME=base2+'/home';
 app=await launch();p=await app.firstWindow();p.on('pageerror',e=>errs.push(e.message));await p.waitForLoadState('load');await p.waitForTimeout(2500);
 await p.click('[data-lk=fb-next]');await p.waitForTimeout(500);await p.fill('#lk-n','Outro');await p.fill('#lk-p1','novasenha');await p.fill('#lk-p2','novasenha');await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODOS&&ODFS.main.ready,null,{timeout:40000});await p.waitForTimeout(1200);
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 fs.copyFileSync(ef,base2+'/ex.odisk');
 // importar usando input de arquivo
 await p.evaluate(()=>ODLock.panel());await p.waitForTimeout(400);
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-os=import]')]);await fc.setFiles(base2+'/ex.odisk');await p.waitForTimeout(600);
 await p.fill('#os-ip','errada');await p.click('.os-dlg [data-o=open]');await p.waitForTimeout(2500);
 ck('senha errada do .odisk recusada',(await p.textContent('#os-msg')).length>3&&await p.evaluate(()=>!!document.querySelector('#os-ip')));
 await p.fill('#os-ip','export1234');await p.click('.os-dlg [data-o=open]');await p.waitForSelector('#os-f',{timeout:20000});
 await p.screenshot({path:'/tmp/os-import.png'});
 ck('mostra o que foi encontrado',(await p.textContent('.os-dlg .dk-box p')).includes('Luna'),await p.textContent('.os-dlg .dk-box p'));
 await p.click('.os-dlg [data-o=imp]');
 await p.waitForTimeout(9000);
 const imp=fs.existsSync(base2+'/home/Imported')?fs.readdirSync(base2+'/home/Imported'):[];
 ck('arquivos importados para Imported/<nome>',imp.includes('Luna')&&fs.existsSync(base2+'/home/Imported/Luna/Documents/poema.txt')&&fs.readFileSync(base2+'/home/Imported/Luna/Documents/poema.txt','utf8')==='rosas são vermelhas'&&[...fs.readFileSync(base2+'/home/Imported/Luna/Documents/Sub/bin.dat')].join()==='1,2,3,4,5',[imp,fs.existsSync(base2+'/home/Imported/Luna')&&fs.readdirSync(base2+'/home/Imported/Luna')]);
 await p.waitForSelector('#lk-p1',{timeout:30000});await p.waitForTimeout(800);await p.fill('#lk-p1','novasenha');await p.press('#lk-p1','Enter');
 await p.waitForFunction(()=>window.ODOS&&ODFS.main.ready,null,{timeout:40000});await p.waitForTimeout(1200);
 const pf=await p.evaluate(()=>[st.profile.name,ODStore.getItem('od:teste-chave')]);
 ck('após recarregar: dados do sistema importados (perfil + chave)',pf[0]==='Luna'&&pf[1]==='valor-exportado',pf);
 console.log('erros JS:',errs);console.log(fails?'FALHAS: '+fails:'TUDO OK');app.process().kill('SIGKILL');

}
(async () => { await osBasic(); await osMove(); console.log(fails ? "os-suite: FALHAS " + fails : "os-suite: TUDO OK"); process.exit(fails ? 1 : 0); })();
