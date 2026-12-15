/* atualização segura de ponta a ponta no Electron: servidor local com uma "versão 1.99.0" fabricada a partir do app atual */
const { _electron } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const BIN = process.env.ELECTRON_BIN || "/home/claude/odbuild/node_modules/electron/dist/electron";
const DD = path.join(ROOT, "desktop");
let fails = 0; const ck = (n, c, x) => { console.log((c ? "  ok  " : "  FALHA ") + n + (c ? "" : " -> " + JSON.stringify(x))); if (!c) fails++; };
let URL = "";
async function updMain(){
  const rel = "/tmp/od-rel-" + Date.now(); fs.cpSync(path.join(DD, "app"), rel, { recursive: true });
  const dj = path.join(rel, "js/od-data.js"); fs.writeFileSync(dj, fs.readFileSync(dj, "utf8").replace(/const OD_VERSION = "[^"]+";/, 'const OD_VERSION = "1.99.0"; window.__REL_MARK = "v199";'));
  cp.execFileSync("node", [path.join(DD, "scripts/make-manifest.js"), rel, "--notes", "teste"]);
  const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
  const srv = http.createServer((q, r) => { const f = path.join(rel, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(rel) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": mime[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0, "127.0.0.1");
  await new Promise(r => setTimeout(r, 200)); URL = "http://127.0.0.1:" + srv.address().port + "/";
const base='/tmp/upE'+Date.now();fs.mkdirSync(base,{recursive:true});
const env={...process.env,OD_TEST_NOFSA:'1',OD_UPDATE_URL:URL,OD_TEST_NORELAUNCH:'1'};
const launch=e2=>_electron.launch({executablePath:BIN,args:[DD,'--no-sandbox','--no-proxy-server','--user-data-dir='+base+'/ud'],env:Object.assign({},env,e2||{})});
const ver=async p=>{await p.waitForLoadState('load');await p.waitForTimeout(1800);return p.evaluate(()=>[OD_VERSION,window.__REL_MARK||null])};
 let app=await launch();let p=await app.firstWindow();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
 const CUR=/OD_VERSION = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT,'js/od-data.js'),'utf8'))[1];
 ck('1º início: versão embutida',(await ver(p))[0]===CUR);
 await p.click('dialog [data-lk=new]');await p.fill('#lk-n','T');for (const q of ["#lk-p1", "#lk-p2"]) if (await p.$(q)) await p.fill(q, "senha1234");await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODUpdate&&document.querySelector('#rail-apps .rail-btn'),null,{timeout:90000});await p.waitForTimeout(2500);
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 await p.evaluate(()=>openAppearance());await p.waitForTimeout(700);
 ck('bloco Atualizações aparece, URL vem do ambiente',await p.evaluate(([c,u])=>document.querySelector('#sheet').textContent.includes(c)&&document.getElementById('up-url').value===u,[CUR,URL]));
 await p.click('[data-up=check]');await p.waitForSelector('[data-up=dl]',{timeout:15000});
 ck('procurar acha 1.99.0',(await p.textContent('#sheet')).includes('1.99.0'));
 await p.screenshot({path:'/tmp/upd-a.png'});
 await p.click('[data-up=dl]');await p.waitForSelector('[data-up=restart]',{timeout:30000});
 ck('baixou, conferiu e preparou',(await p.textContent('#sheet')).includes('1.99.0'));
 await p.screenshot({path:'/tmp/upd-b.png'});
 ck('nada ativado ainda (versão rodando continua 1.20.0)',await p.evaluate(()=>OD_VERSION)===CUR);
 await p.evaluate(()=>{ODLock.session().dirty=false});
 const proc=app.process();const ex=new Promise(r=>proc.once('exit',r));await p.click('[data-up=restart]').catch(()=>{});await Promise.race([ex,new Promise(r=>setTimeout(r,8000))]);
 ck('app encerrou para reiniciar',proc.exitCode!==null);
 app=await launch();p=await app.firstWindow();p.on('pageerror',e=>errs.push(e.message));
 let v=await ver(p);ck('2º início usa a versão NOVA (1.99.0, marcador v199)',v[0]==='1.99.0'&&v[1]==='v199',v);
 const st1=JSON.parse(fs.readFileSync(base+'/ud/updates/state.json'));ck('estado: atual=1.99.0, ainda não confirmada, tentativas=1',st1.current.version==='1.99.0'&&!st1.current.confirmed&&st1.current.tries===1,st1);
 app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,700));
 // mais dois inícios sem confirmar
 for(const n of [2,3]){app=await launch();p=await app.firstWindow();v=await ver(p);ck('início '+(n+1)+' ainda na 1.99.0',v[0]==='1.99.0',v);app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,700));}
 app=await launch();p=await app.firstWindow();v=await ver(p);
 ck('após 3 inícios sem confirmar: VOLTA sozinho para a embutida 1.20.0',v[0]===CUR&&v[1]===null,v);
 const st2=JSON.parse(fs.readFileSync(base+'/ud/updates/state.json'));ck('estado registra a reversão',st2.rolled&&st2.rolled.from==='1.99.0'&&st2.rolled.reason==='failed'&&!st2.current,st2);
 // login: avisa a reversão
 await p.click('dialog [data-lk=new]');await p.fill('#lk-n','T');for (const q of ["#lk-p1", "#lk-p2"]) if (await p.$(q)) await p.fill(q, "senha1234");await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODUpdate&&document.querySelector('#rail-apps .rail-btn'),null,{timeout:90000});await p.waitForTimeout(3000);
 ck('aviso de reversão nas notificações',await p.evaluate(()=>st.notices.some(n=>n.key==='od-rolled')));
 app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,700));
 // reinstala e confirma
 app=await launch();p=await app.firstWindow();p.on('dialog',d=>d.accept());await p.waitForLoadState('load');await p.waitForTimeout(1500);
 await p.click('dialog [data-lk=new]');await p.fill('#lk-n','T');for (const q of ["#lk-p1", "#lk-p2"]) if (await p.$(q)) await p.fill(q, "senha1234");await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODUpdate&&document.querySelector('#rail-apps .rail-btn'),null,{timeout:90000});await p.waitForTimeout(2000);
 const r=await p.evaluate(async()=>{await odDesktop.update('download');await odDesktop.update('apply');return (await odDesktop.update('status')).data});
 ck('reinstalação manual: apply deixa a nova para o próximo início',r.running===CUR&&r.pending===null,r);
 app.process().kill('SIGKILL');await new Promise(r=>setTimeout(r,700));
 app=await launch();p=await app.firstWindow();p.on('pageerror',e=>errs.push(e.message));
 await p.waitForLoadState('load');await p.waitForTimeout(1500);
 await p.click('dialog [data-lk=new]');await p.fill('#lk-n','T');for (const q of ["#lk-p1", "#lk-p2"]) if (await p.$(q)) await p.fill(q, "senha1234");await p.click('dialog button[type=submit]');
 await p.waitForFunction(()=>window.ODUpdate&&document.querySelector('#rail-apps .rail-btn'),null,{timeout:90000});
 ck('boa versão nova: roda 1.99.0',await p.evaluate(()=>OD_VERSION)==='1.99.0');
 await p.waitForTimeout(10500);
 const st3=JSON.parse(fs.readFileSync(base+'/ud/updates/state.json'));ck('sem erros por 8 s => confirmada automaticamente',st3.current.confirmed&&st3.current.tries===0,st3.current);
 await p.evaluate(()=>openAppearance());await p.waitForTimeout(600);
 ck('botão Voltar para 1.20.0 aparece',(await p.textContent('#sheet')).includes(CUR)&&await p.evaluate(()=>!!document.querySelector('[data-up=back]')));
 console.log('erros JS:',errs.filter(e=>!/Download|ERR_ABORTED/.test(e)));console.log(fails?'FALHAS: '+fails:'TUDO OK');app.process().kill('SIGKILL');

  srv.close(); fs.rmSync(rel, { recursive: true, force: true });
}
updMain().then(() => { console.log(fails ? "update-suite: FALHAS " + fails : "update-suite: TUDO OK"); process.exit(fails ? 1 : 0); });
