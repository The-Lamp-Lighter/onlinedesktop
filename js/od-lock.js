/* ==========================================================================
   OnlineDesktop — js/od-lock.js
   Porta de entrada do sistema + sessão do .odisk.
   - Antes de qualquer coisa: tela de entrada (abrir .odisk / criar / migrar dados antigos).
   - A senha desbloqueia o .odisk; o sistema então roda SÓ EM MEMÓRIA (ODStore) e o resto
     dos scripts (od.js e cia.) é carregado depois do desbloqueio.
   - Depois: salvar (manual, Ctrl+S, automático no Chromium), Sair com "Salvar alterações?",
     aviso ao recarregar (F5) com alterações, bloqueio de tela com a mesma senha.
   ========================================================================== */
(function(){
"use strict";
const S = {
  sub:["Seu sistema inteiro mora em um único arquivo .odisk, protegido por senha. O navegador não guarda nada.","Your whole system lives in a single .odisk file, protected by a password. The browser keeps nothing.","Todo tu sistema vive en un solo archivo .odisk, protegido con contraseña. El navegador no guarda nada."],
  open:["Abrir arquivo .odisk","Open .odisk file","Abrir archivo .odisk"], mk:["Criar um sistema novo","Create a new system","Crear un sistema nuevo"],
  cont:["Continuar com {0}","Continue as {0}","Continuar como {0}"], drop:["ou arraste o arquivo para cá","or drop the file here","o arrastra el archivo aquí"],
  legacy:["Encontramos dados antigos neste navegador.","We found older data in this browser.","Encontramos datos antiguos en este navegador."], mig:["Migrar para um .odisk","Move into a .odisk","Migrar a un .odisk"],
  legacyN:["Eles serão copiados para o seu primeiro .odisk e depois apagados daqui.","They will be copied into your first .odisk and then removed from here.","Se copiarán a tu primer .odisk y luego se borrarán de aquí."],
  fileProto:["Abra o OnlineDesktop por um endereço http(s) (ex.: GitHub Pages). Abrindo o arquivo direto, os apps não conseguem salvar.","Open OnlineDesktop through an http(s) address (e.g. GitHub Pages). Opened as a plain file, apps can't save.","Abre OnlineDesktop desde una dirección http(s) (p. ej. GitHub Pages). Abierto como archivo, las apps no pueden guardar."],
  noCrypto:["Este navegador não oferece criptografia nesta página (precisa de https ou localhost).","This browser offers no encryption on this page (needs https or localhost).","Este navegador no ofrece cifrado en esta página (necesita https o localhost)."],
  hello:["Olá, {0}","Hello, {0}","Hola, {0}"], pw:["Senha do .odisk","Password","Contraseña del .odisk"], enter:["Entrar","Sign in","Entrar"],
  wrong:["Senha incorreta. Tente de novo.","Wrong password. Try again.","Contraseña incorrecta. Inténtalo de nuevo."], hint:["Dica: a senha não pode ser recuperada. Se esqueceu, use “Esqueci a senha”.","Tip: the password can't be recovered. If you forgot it, use “Forgot password”.","Pista: la contraseña no se puede recuperar. Si la olvidaste, usa “Olvidé la contraseña”."],
  forgot:["Esqueci a senha","Forgot password","Olvidé la contraseña"], other:["Usar outro arquivo","Use another file","Usar otro archivo"], back:["Voltar","Back","Volver"],
  forgotT:["Sem a senha não dá para abrir","Without the password it can't be opened","Sin la contraseña no se puede abrir"],
  forgotP:["O .odisk é criptografado de verdade: ninguém, nem o OnlineDesktop, consegue recuperar a senha. Seus dados continuam dentro do arquivo, mas ficam trancados.","The .odisk is truly encrypted: nobody, not even OnlineDesktop, can recover the password. Your data is still in the file, but locked.","El .odisk está cifrado de verdad: nadie, ni OnlineDesktop, puede recuperar la contraseña. Tus datos siguen en el archivo, pero bloqueados."],
  fresh:["Criar um sistema novo (vazio)","Create a new empty system","Crear un sistema nuevo (vacío)"],
  badFile:["Este arquivo não parece um .odisk válido.","This doesn't look like a valid .odisk file.","Este archivo no parece un .odisk válido."], newer:["Este .odisk é de uma versão mais nova do OnlineDesktop.","This .odisk comes from a newer OnlineDesktop version.","Este .odisk es de una versión más nueva de OnlineDesktop."],
  opening:["Abrindo…","Opening…","Abriendo…"], creating:["Criando e criptografando…","Creating and encrypting…","Creando y cifrando…"], loading:["Carregando o sistema…","Loading the system…","Cargando el sistema…"],
  createT:["Crie seu sistema","Create your system","Crea tu sistema"], createP:["Escolha seu nome, um avatar e uma senha. A senha tranca o arquivo e não pode ser recuperada.","Pick your name, an avatar and a password. The password locks the file and can't be recovered.","Elige tu nombre, un avatar y una contraseña. La contraseña cierra el archivo y no se puede recuperar."],
  name:["Seu nome","Your name","Tu nombre"], newpw:["Senha","Password","Contraseña"], again:["Repita a senha","Repeat password","Repite la contraseña"], show:["Mostrar senha","Show password","Mostrar contraseña"],
  remember:["Lembrar este arquivo neste computador","Remember this file on this computer","Recordar este archivo en este equipo"], create:["Escolher onde salvar e criar","Choose where to save and create","Elegir dónde guardar y crear"],
  short:["Use pelo menos 4 caracteres.","Use at least 4 characters.","Usa al menos 4 caracteres."], diff:["As senhas não são iguais.","Passwords don't match.","Las contraseñas no coinciden."], cancelled:["Criação cancelada.","Creation cancelled.","Creación cancelada."],
  sysTitle:["Seu sistema (.odisk)","Your system (.odisk)","Tu sistema (.odisk)"], sysHero:["Tudo o que você faz fica neste único arquivo, comprimido e criptografado. O navegador não guarda nada.","Everything you do lives in this single compressed, encrypted file. The browser keeps nothing.","Todo lo que haces vive en este único archivo, comprimido y cifrado. El navegador no guarda nada."],
  file:["Arquivo","File","Archivo"], size:["Tamanho","Size","Tamaño"], state:["Estado","State","Estado"], saved:["Tudo salvo","All saved","Todo guardado"], unsaved:["Alterações não salvas","Unsaved changes","Cambios sin guardar"], never:["ainda não salvo","not saved yet","aún sin guardar"],
  lastAt:["Salvo às {0}","Saved at {0}","Guardado a las {0}"], autoOn:["Salvamento automático ligado","Autosave on","Autoguardado activado"], autoOff:["Sem salvamento automático: use Ctrl+S.","No autosave: use Ctrl+S.","Sin autoguardado: usa Ctrl+S."], autoPerm:["Salvamento automático pausado (precisa de permissão).","Autosave paused (needs permission).","Autoguardado en pausa (necesita permiso)."],
  saveNow:["Salvar agora","Save now","Guardar ahora"], copy:["Baixar uma cópia","Download a copy","Descargar una copia"], pwChange:["Alterar senha","Change password","Cambiar contraseña"], perm:["Reativar salvamento automático","Re-enable autosave","Reactivar autoguardado"],
  rem:["Lembrar neste computador","Remember on this computer","Recordar en este equipo"], remHelp:["Guarda só um atalho para o arquivo (não os dados). A senha continua sendo pedida.","Stores only a shortcut to the file (not the data). The password is still asked.","Guarda solo un atajo al archivo (no los datos). La contraseña se sigue pidiendo."],
  oldBk:["Importar backup antigo (.json)","Import old backup (.json)","Importar respaldo antiguo (.json)"], signout:["Sair","Sign out","Salir"],
  curpw:["Senha atual","Current password","Contraseña actual"], pwDone:["Senha alterada e arquivo salvo.","Password changed and file saved.","Contraseña cambiada y archivo guardado."], pwBad:["A senha atual não confere.","Current password is wrong.","La contraseña actual no coincide."],
  saveOk:["Sistema salvo","System saved","Sistema guardado"], saveFail:["Não foi possível salvar","Couldn't save","No se pudo guardar"], permLost:["Salvamento automático pausado","Autosave paused","Autoguardado en pausa"], permLostT:["O navegador pediu permissão de novo. Clique em Salvar para continuar.","The browser asked for permission again. Click Save to continue.","El navegador volvió a pedir permiso. Pulsa Guardar para continuar."],
  askT:["Salvar alterações?","Save changes?","¿Guardar cambios?"], askP:["Há mudanças que ainda não estão no seu .odisk.","There are changes that aren't in your .odisk yet.","Hay cambios que aún no están en tu .odisk."],
  saveExit:["Salvar e sair","Save and sign out","Guardar y salir"], noSaveExit:["Sair sem salvar","Sign out without saving","Salir sin guardar"], saveReload:["Salvar e recarregar","Save and reload","Guardar y recargar"], noSaveReload:["Recarregar sem salvar","Reload without saving","Recargar sin guardar"], cancel:["Cancelar","Cancel","Cancelar"],
  ffT:["Como salvar neste navegador","How saving works here","Cómo se guarda aquí"], ffP:["Este navegador não deixa o site gravar direto no arquivo. Use Ctrl+S (ou o botão de nuvem) para baixar o .odisk atualizado e substitua o antigo.","This browser doesn't let the site write straight into the file. Use Ctrl+S (or the cloud button) to download the updated .odisk and replace the old one.","Este navegador no deja que el sitio escriba directo en el archivo. Usa Ctrl+S (o el botón de nube) para descargar el .odisk actualizado y reemplazar el antiguo."],
  remindT:["Há mudanças sem salvar","Unsaved changes","Hay cambios sin guardar"], remindP:["Baixe o .odisk atualizado (Ctrl+S) para não perder o que mudou.","Download the updated .odisk (Ctrl+S) so you don't lose what changed.","Descarga el .odisk actualizado (Ctrl+S) para no perder lo que cambió."],
  safe:["Modo seguro contra falhas","Crash-safe mode","Modo seguro contra fallos"], safeHelp:["Guarda no navegador, cifrada com a sua senha, uma cópia temporária das mudanças ainda não salvas. Se a aba fechar sem querer, você pode recuperá-las ao entrar. Some quando você salva.","Keeps an encrypted temporary copy of unsaved changes in the browser. If the tab closes by accident you can recover them when you sign in. It disappears once you save.","Guarda en el navegador, cifrada con tu contraseña, una copia temporal de los cambios sin guardar. Si la pestaña se cierra sin querer, puedes recuperarlos al entrar. Desaparece al guardar."],
  recT:["Recuperar alterações?","Recover changes?","¿Recuperar cambios?"], recP:["Encontramos mudanças de {0} que não chegaram ao arquivo (a aba fechou antes de salvar).","We found changes from {0} that never reached the file (the tab closed before saving).","Encontramos cambios de {0} que no llegaron al archivo (la pestaña se cerró antes de guardar)."], recYes:["Recuperar","Recover","Recuperar"], recNo:["Descartar","Discard","Descartar"],
  fbT:["Bem-vindo ao OnlineDesktop","Welcome to OnlineDesktop","Bienvenido a OnlineDesktop"], fbP:["Vamos deixar tudo pronto: idioma, fuso horário e teclado. Dá para mudar depois na Central do sistema.","Let's get everything ready: language, time zone and keyboard. You can change them later in the System center.","Dejemos todo listo: idioma, zona horaria y teclado. Puedes cambiarlos después en el Centro del sistema."],
  tz:["Fuso horário","Time zone","Zona horaria"], kb:["Teclado","Keyboard","Teclado"], go:["Continuar","Continue","Continuar"],
  osSub:["Seu sistema, protegido por senha.","Your system, protected by a password.","Tu sistema, protegido con contraseña."], osCreateT:["Crie o seu usuário","Create your user","Crea tu usuario"], osCreateP:["Escolha seu nome, um avatar e uma senha. Ela destranca o sistema e não pode ser recuperada.","Pick your name, an avatar and a password. It unlocks the system and can't be recovered.","Elige tu nombre, un avatar y una contraseña. Desbloquea el sistema y no se puede recuperar."], osCreate:["Criar usuário e entrar","Create user and sign in","Crear usuario y entrar"],
  osForgotP:["A senha não pode ser recuperada. Você pode apagar só os dados do sistema do OD (perfil, ajustes e dados dos apps) e criar um usuário novo. Seus arquivos em disco (Documentos, Imagens…) NÃO são apagados, e uma cópia do sistema antigo fica guardada ao lado.","The password can't be recovered. You can erase only OD's system data (profile, settings and app data) and create a new user. Your files on disk (Documents, Images…) are NOT deleted, and a copy of the old system is kept next to it.","La contraseña no se puede recuperar. Puedes borrar solo los datos del sistema de OD (perfil, ajustes y datos de las apps) y crear un usuario nuevo. Tus archivos en disco (Documentos, Imágenes…) NO se borran, y se guarda una copia del sistema antiguo."],
  osReset:["Apagar dados do sistema e começar de novo","Erase system data and start over","Borrar datos del sistema y empezar de nuevo"], osResetQ:["Começar de novo?","Start over?","¿Empezar de nuevo?"], osResetP:["Os dados do sistema do OD serão separados e você criará um usuário novo. Seus arquivos em disco continuam onde estão.","OD's system data will be set aside and you'll create a new user. Your files on disk stay where they are.","Los datos del sistema de OD se apartarán y crearás un usuario nuevo. Tus archivos en disco siguen donde están."], osResetGo:["Sim, começar de novo","Yes, start over","Sí, empezar de nuevo"],
  osHero:["Seus dados do sistema (perfil, ajustes e apps) ficam neste arquivo, comprimido e criptografado com a sua senha. Seus arquivos são arquivos normais do disco.","Your system data (profile, settings and apps) lives in this file, compressed and encrypted with your password. Your files are normal files on disk.","Los datos de tu sistema (perfil, ajustes y apps) viven en este archivo, comprimido y cifrado con tu contraseña. Tus archivos son archivos normales del disco."],
  osWhere:["Salvo no disco do computador","Saved on this computer's disk","Guardado en el disco del equipo"], osAuto:["Salvamento automático ligado","Autosave on","Autoguardado activado"], osSaveFail:["Não foi possível gravar no disco","Couldn't write to the disk","No se pudo escribir en el disco"],
  stats:["Estatísticas de uso","Usage statistics","Estadísticas de uso"], lock:["Bloquear","Lock","Bloquear"], ver:["versão","version","versión"]
};
S.osCreateP2 = ["Escolha seu nome e um avatar. Seus dados do OD ficam salvos neste computador.","Choose your name and an avatar. Your OD data is saved on this computer.","Elige tu nombre y un avatar. Tus datos de OD se guardan en este equipo."];
S.osCreate2 = ["Começar","Start","Empezar"];
S.osLockNo = ["Bloqueio de tela","Screen lock","Bloqueo de pantalla"];
S.osLockNoP = ["A tela de bloqueio com a senha do sistema chega na etapa de Segurança.","The lock screen with the system password arrives in the Security stage.","El bloqueo con la contraseña del sistema llega en la etapa de Seguridad."];
const AV = ["🌙","⭐","🌸","🦊","🐱","🐰","🎧","🎮","👾","🍡","🍙","🪐","🔥","🌊","🍀","🦄"];
const FS_OPEN = typeof window.showOpenFilePicker === "function", FS_SAVE = typeof window.showSaveFilePicker === "function";
const TYPES = [{description:"OnlineDesktop disk", accept:{"application/octet-stream":[".odisk"]}}];
let OSI = null, booted = false, SES = null, dl, G = {screen:"start"}, open = false, clockT, fails = 0, lang = 0, inp, legacy = false, remembered = null, ac = null;
const gl = () => { try{ return localStorage.getItem("odgate.lang"); }catch(e){ return null; } };
{ const l = (gl() || navigator.language || "pt").toLowerCase(); lang = l.startsWith("en") ? 1 : l.startsWith("es") ? 2 : 0; }
const LI = () => booted ? (prefs.lang === "en" ? 1 : prefs.lang === "es" ? 2 : 0) : lang;
const x = (k, ...a) => { let s = (S[k] || [k])[LI()]; a.forEach((v, i) => { s = s.replace("{" + i + "}", v); }); return s; };
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slug = n => (String(n || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "onlinedesktop");
const delay = ms => new Promise(r => setTimeout(r, ms));
/* Modo sistema: nada de .odisk e nada de senha própria. Os dados do OD (perfil, ajustes, apps) ficam em um arquivo comum de texto (JSON) no disco do computador. */
class PlainState {
  constructor(sys){ this.sysData = sys || {}; this.hint = {}; this.salt = new Uint8Array(0); this.idx = {saved:0, files:{}}; this.size = 0; }
  sys(){ return this.sysData; }
  setSys(o){ this.sysData = o || {}; }
  usage(){ return {files:0, bytes:0, file:this.size}; }
  async build(){ const blob = new Blob([JSON.stringify({od:"state", v:1, saved:Date.now(), profile:this.hint, sys:this.sysData})]); this.size = blob.size; return {blob, idx:{saved:Date.now(), files:{}}}; }
  rebase(){}
  async checkPassword(){ return true; }
  async rekey(){}
  async sealObj(){ return new Uint8Array(0); }
  async unsealObj(){ return {}; }
}
const clock = () => new Date().toLocaleTimeString(LI() === 1 ? "en" : LI() === 2 ? "es" : "pt-BR", {hour:"2-digit", minute:"2-digit"});

/* atalho para o arquivo (só o "handle", nunca os dados) */
function idb(){ return new Promise((res, rej) => { const r = indexedDB.open("od-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("h"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k){ try{ const d = await idb(); return await new Promise(res => { const q = d.transaction("h").objectStore("h").get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); }catch(e){ return null; } }
async function idbSet(k, v){ try{ const d = await idb(); await new Promise(res => { const tx = d.transaction("h", "readwrite"); tx.objectStore("h").put(v, k); tx.oncomplete = res; tx.onerror = res; }); }catch(e){} }

const eye = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
const arrow = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const av = (e, big) => `<div class="gav${big ? " big" : ""}">${E(e || "🌙")}</div>`;
const pwField = (id, ph, ac2, eyeBtn) => `<div class="lk-field"><input id="${id}" type="password" autocomplete="${ac2}" placeholder="${E(ph)}" maxlength="64">${eyeBtn ? `<button type="button" class="lk-eye" data-lk="eye" aria-label="${E(x("show"))}">${eye}</button>` : ""}</div>`;

function ensure(){
  if(dl) return;
  dl = document.createElement("dialog"); dl.id = "lock"; dl.addEventListener("cancel", e => e.preventDefault());
  inp = document.createElement("input"); inp.type = "file"; inp.accept = ".odisk"; inp.hidden = true; dl.appendChild(inp);
  document.body.appendChild(dl);
  dl.addEventListener("dragover", e => e.preventDefault());
  dl.addEventListener("drop", e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if(f && !booted) toUnlock({file:f}); });
}
function wrap(inner){
  const foot = !booted ? `<div class="lk-langs">${["pt-BR","en","es"].map((c, i) => `<button class="${lang === i ? "on" : ""}" data-lk="lang" data-i="${i}">${["PT","EN","ES"][i]}</button>`).join("")}</div>` : "";
  const v = typeof OD_VERSION !== "undefined" ? OD_VERSION : "";
  dl.dataset.s = G.screen; const keep = inp; dl.innerHTML = `<div class="lk-orbs"><i></i><i></i><i></i></div><div class="lk-time"><b id="lk-t"></b><span id="lk-d"></span></div>${inner}<div class="lk-foot">OnlineDesktop · ${E(x("ver"))} ${E(v)}${foot}</div>`;
  dl.appendChild(keep); tick();
  if(window.ODLockBg){ try{ ODLockBg.mount(dl, G.hint && G.hint.lk); }catch(e){ console.warn("lockbg", e); } }
}
function tick(){
  const n = new Date(), tt = dl && dl.querySelector("#lk-t"), dd = dl && dl.querySelector("#lk-d"); if(!tt) return;
  const loc = LI() === 1 ? "en" : LI() === 2 ? "es" : "pt-BR";
  tt.textContent = n.toLocaleTimeString(loc, {hour:"2-digit", minute:"2-digit"});
  const d = n.toLocaleDateString(loc, {weekday:"long", day:"numeric", month:"long"}); dd.textContent = d.charAt(0).toUpperCase() + d.slice(1);
}
const msg = (t, bad) => { const m = dl && dl.querySelector("#lk-msg"); if(m){ m.textContent = t || ""; m.classList.toggle("bad", !!bad); } };
const shake = () => { const c = dl.querySelector(".lk-card"); if(c){ c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); } };
const busy = (on, text) => { if(!dl) return; const c = dl.querySelector(".lk-card"); if(c) c.classList.toggle("busy", !!on); dl.querySelectorAll("button,input").forEach(b => { if(b !== inp) b.disabled = !!on; }); if(text) msg(text); };

/* ---------- telas ---------- */
function screen(name, data){
  ensure(); G = Object.assign({screen:name}, data || {}); fails = 0;
  if(!booted && dl) document.documentElement.lang = ["pt-BR", "en", "es"][lang];
  let inner = "";
  if(name === "start"){
    const warn = location.protocol === "file:" ? x("fileProto") : (!ODDisk.supported ? x("noCrypto") : "");
    inner = `<div class="lk-card"><div class="lk-av">${`<div class="gav logo">${typeof ICONS !== "undefined" ? ICONS.logo : ""}</div>`}</div>
      <h2>OnlineDesktop</h2><p class="lk-sub">${E(x(OSI ? "osSub" : "sub"))}</p>
      ${remembered ? `<button class="lk-btn pri" data-lk="cont">${E(x("cont", remembered.name || "…"))}</button>` : ""}
      <button class="lk-btn ${remembered ? "" : "pri"}" data-lk="open">${E(x("open"))}</button>
      <button class="lk-btn" data-lk="new">${E(x("mk"))}</button>
      <button class="lk-btn tour" data-lk="tour">✨ ${E(window.ODTour.T.btn[LI()])}</button>
      ${legacy ? `<div class="lk-legacy"><b>${E(x("legacy"))}</b><span>${E(x("legacyN"))}</span><button class="lk-btn sm" data-lk="migrate">${E(x("mig"))}</button></div>` : ""}
      ${warn ? `<p class="lk-msg bad" id="lk-msg">${E(warn)}</p>` : `<p class="lk-msg" id="lk-msg"></p>`}
      <p class="lk-note">${E(x("drop"))}</p></div>`;
  }else if(name === "osload"){
    inner = `<div class="lk-card"><div class="lk-av"><div class="gav logo">${typeof ICONS !== "undefined" ? ICONS.logo : ""}</div></div><h2>OnlineDesktop</h2><p class="lk-msg" id="lk-msg" role="status"></p></div>`;
  }else if(name === "tour"){
    const T = ODTour.T, n = T.steps.length, i = Math.max(0, Math.min(n - 1, (data && data.i) || 0)), s = T.steps[i], last = i === n - 1, L = LI();
    inner = `<div class="lk-card wide tour-card"><button class="lk-link tour-skip" data-lk="again">${E(T.skip[L])}</button>
      <div class="tour-emo" key="${i}">${s.e}</div><h2>${E(s.t[L])}</h2><p class="tour-p">${s.p[L]}</p>
      <div class="tour-dots">${T.steps.map((_, j) => `<i class="${j === i ? "on" : j < i ? "done" : ""}"></i>`).join("")}</div>
      ${last ? `<button class="lk-btn pri" data-lk="new">${E(T.make[L])} ${arrow}</button><button class="lk-btn" data-lk="open">${E(T.have[L])}</button>`
        : `<button class="lk-btn pri" data-lk="tnext">${E(T.next[L])} ${arrow}</button>`}
      ${i > 0 ? `<div class="lk-links"><button type="button" class="lk-link" data-lk="tprev">${E(T.prev[L])}</button></div>` : ""}</div>`;
  }else if(name === "unlock" || name === "relock"){
    const nm = name === "relock" ? ((booted && st.profile && st.profile.name) || (SES && SES.disk.hint.name) || "") : (G.hint.name || "");
    const a = name === "relock" && typeof avatarHtml === "function" ? avatarHtml(128) : av(name === "relock" ? (SES && SES.disk.hint.avatar) : G.hint.avatar);
    inner = `<form class="lk-card" novalidate><div class="lk-av">${a}</div><h2>${E(nm ? x("hello", nm) : x("enter"))}</h2>
      <div class="lk-field"><input id="lk-p1" type="password" autocomplete="current-password" placeholder="${E(x("pw"))}" maxlength="64"><button type="button" class="lk-eye" data-lk="eye" aria-label="${E(x("show"))}">${eye}</button><button class="lk-go" type="submit" aria-label="${E(x("enter"))}">${arrow}</button></div>
      <p class="lk-msg" id="lk-msg" role="alert"></p>
      <div class="lk-links">${name === "relock" ? `<button type="button" class="lk-link" data-lk="signout">${E(x("signout"))}</button>` : `<button type="button" class="lk-link" data-lk="forgot">${E(x("forgot"))}</button>${OSI ? "" : `<button type="button" class="lk-link" data-lk="back">${E(x("other"))}</button>`}`}</div></form>`;
  }else if(name === "forgot"){
    inner = `<div class="lk-card"><div class="lk-av">${av("🔒")}</div><h2>${E(x("forgotT"))}</h2><p class="lk-sub">${E(x(OSI ? "osForgotP" : "forgotP"))}</p>
      ${OSI ? `<button class="lk-btn" data-lk="os-reset">${E(x("osReset"))}</button>` : `<button class="lk-btn pri" data-lk="open">${E(x("open"))}</button><button class="lk-btn" data-lk="new">${E(x("fresh"))}</button>`}
      <div class="lk-links"><button type="button" class="lk-link" data-lk="again">${E(x("back"))}</button></div></div>`;
  }else if(name === "firstboot"){
    const L = ["Português","English","Español"];
    inner = `<form class="lk-card wide fb-card" novalidate><div class="lk-av"><div class="gav logo">${typeof ICONS !== "undefined" ? ICONS.logo : ""}</div></div><h2>${E(x("fbT"))}</h2><p class="lk-sub">${E(x("fbP"))}</p>
      <div class="fb-langs">${L.map((n, i) => `<button type="button" class="${lang === i ? "on" : ""}" data-lk="lang" data-i="${i}">${n}</button>`).join("")}</div>
      <label class="fb-row" id="fb-tzr" hidden><span>${E(x("tz"))}</span><select id="fb-tz" class="inp"></select></label>
      <label class="fb-row" id="fb-kbr" hidden><span>${E(x("kb"))}</span><select id="fb-kb" class="inp"></select></label>
      <button class="lk-btn pri" type="submit" data-lk="fb-next">${E(x("go"))} ${arrow}</button><p class="lk-msg" id="lk-msg" role="alert"></p></form>`;
  }else if(name === "create"){
    const pre = G.pre || {};
    inner = `<form class="lk-card wide" novalidate><div class="lk-av">${av(G.avatar || pre.avatar || AV[0])}</div><h2>${E(x(OSI ? "osCreateT" : "createT"))}</h2><p class="lk-sub">${E(x(OSI ? "osCreateP2" : "createP"))}</p>
      <div class="lk-field"><input id="lk-n" type="text" autocomplete="nickname" maxlength="24" placeholder="${E(x("name"))}" value="${E(G.name || pre.name || "")}"></div>
      <div class="lk-emo">${AV.map(e => `<button type="button" class="${e === (G.avatar || pre.avatar || AV[0]) ? "on" : ""}" data-lk="emo" data-e="${e}">${e}</button>`).join("")}</div>
      ${OSI ? "" : pwField("lk-p1", x("newpw"), "new-password", true) + pwField("lk-p2", x("again"), "new-password", false)}
      ${FS_SAVE && !OSI ? `<label class="lk-chk"><input type="checkbox" id="lk-rem" checked> ${E(x("remember"))}</label>` : ""}
      <button class="lk-btn pri" type="submit">${E(x(OSI ? "osCreate2" : "create"))}</button><p class="lk-msg" id="lk-msg" role="alert"></p>
      ${OSI ? "" : `<div class="lk-links"><button type="button" class="lk-link" data-lk="again">${E(x("back"))}</button></div>`}</form>`;
  }
  wrap(inner);
  if(!open){ if(!dl.open) dl.showModal(); open = true; document.body.classList.add("locked"); }
  clearInterval(clockT); clockT = setInterval(tick, 5000);
  setTimeout(() => { const i = dl.querySelector("#lk-p1, #lk-n"); if(i && name !== "start") i.focus(); }, 120);
  if(name === "firstboot") fbFill(null);
}
const DD = () => window.odDesktop || null;
async function osStart(){
  const D = DD();
  if(OSI.hasState){
    let ok = null;
    try{
      const r = await D.os("stateRead");
      if(r && r.ok && r.data){ const o = JSON.parse(new TextDecoder().decode(r.data)); if(o && o.od === "state" && o.sys && typeof o.sys === "object"){ ok = new PlainState(o.sys); ok.hint = o.profile || {}; ok.size = r.data.length; } }
    }catch(e){ console.warn("os state", e); }
    if(ok){ screen("osload", {}); if(!dl.open) dl.showModal(); open = true; document.body.classList.add("locked"); return enter(ok, null, "od-state.json", {wipe:false}); }
    try{ await D.os("stateReset"); OSI.hasState = false; }catch(e){}     // arquivo de formato antigo ou ilegível: fica guardado de lado (.old) e começa limpo
  }
  screen("firstboot", {});
}
async function start(){
  const D0 = DD(); if(D0 && D0.os && !OSI){ try{ const r = await D0.os("info"); if(r && r.ok && r.data.osMode) OSI = r.data; }catch(e){} }
  if(OSI){ document.body.classList.add("osm"); return osStart(); }
  legacy = false; try{ legacy = ODStore.mode === "local" && !!ODStore.getItem("od:state"); }catch(e){}
  remembered = null;
  if(FS_OPEN){ try{ const h = await idbGet("disk"); if(h && h.getFile){ const f = await h.getFile(); const pk = await ODDisk.Disk.peek(f); remembered = {handle:h, file:f, name:pk.hint.name}; } }catch(e){ remembered = null; } }
  screen("start");
}
async function pickFile(){
  if(FS_OPEN){
    try{ const [h] = await showOpenFilePicker({types:TYPES}); try{ await h.requestPermission({mode:"readwrite"}); }catch(e){} return {handle:h, file:await h.getFile()}; }catch(e){ return null; }
  }
  return new Promise(res => { inp.onchange = () => { const f = inp.files[0]; inp.value = ""; res(f ? {file:f} : null); }; inp.click(); });
}
async function toUnlock(src){
  if(!src) return;
  try{ const pk = await ODDisk.Disk.peek(src.file); if(pk.version > 1) throw Object.assign(new Error(), {code:"newer"}); screen("unlock", {file:src.file, handle:src.handle || null, hint:pk.hint || {}}); }
  catch(e){ screen("start"); msg(x(e.code === "newer" ? "newer" : "badFile"), true); }
}
async function doUnlock(pw){
  busy(true, x("opening"));
  try{
    const disk = await ODDisk.Disk.open(G.file, pw);
    if(G.handle){ try{ await G.handle.requestPermission({mode:"readwrite"}); }catch(e){} }
    let recovered = false;
    try{
      const rec = await idbGet("crash");
      if(rec && rec.salt === hex(disk.salt) && rec.t > (disk.idx.saved || 0)){
        const obj = await disk.unsealObj(rec.blob);
        const when = new Date(rec.t).toLocaleString(LI() === 1 ? "en" : LI() === 2 ? "es" : "pt-BR", {day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"});
        const r = await ask(x("recT"), x("recP", when), [{v:"yes", label:x("recYes"), cls:"pri"}, {v:"no", label:x("recNo")}]);
        if(r === "yes"){ disk.setSys(obj); recovered = true; } else await clearStash();
      }
    }catch(e){ await clearStash(); }
    await enter(disk, G.handle, G.file.name, {wipe:localStorage.getItem("odgate.wipe") === "1", recovered});
  }catch(e){
    busy(false); fails++; shake();
    if(e.code === "badpw") msg(fails >= 3 ? x("hint") : x("wrong"), true); else if(e.code === "newer") msg(x("newer"), true); else if(e.code === "badfile") msg(x("badFile"), true); else { console.error("odisk open", e); msg("Erro ao abrir: " + String(e && e.message || e).slice(0, 160), true); }
    const i = dl.querySelector("#lk-p1"); if(i){ i.focus(); i.select(); }
  }
}
async function doCreate(){
  const name = (dl.querySelector("#lk-n").value || "").trim().slice(0, 24) || "Viajante", p1 = (dl.querySelector("#lk-p1") || {}).value || "", p2 = (dl.querySelector("#lk-p2") || {}).value || "";
  const rem = dl.querySelector("#lk-rem"), remember = !!(rem && rem.checked), avatar = G.avatar || (G.pre && G.pre.avatar) || AV[0];
  if(!OSI){
    if(p1.length < 4){ shake(); msg(x("short"), true); return; }
    if(p1 !== p2){ shake(); msg(x("diff"), true); return; }
  }
  let handle = null;
  if(FS_SAVE && !OSI){ try{ handle = await showSaveFilePicker({suggestedName:slug(name) + ".odisk", types:TYPES}); }catch(e){ msg(x("cancelled"), true); return; } }
  busy(true, x("creating"));
  try{
    let sys;
    if(G.migrate){
      sys = ODStore.snapshot(); let s = {}; try{ s = JSON.parse(sys["od:state"] || "{}") || {}; }catch(e){}
      s.profile = Object.assign({}, s.profile || {}, {name, avatar, since:(s.profile && s.profile.since) || Date.now()}); delete s.profile.pw; sys["od:state"] = JSON.stringify(s);
    }else sys = {"od:state":JSON.stringify({profile:{name, avatar, photo:"", since:Date.now()}}), "od:prefs":JSON.stringify({lang:["pt-BR", "en", "es"][lang]})};
    let disk;
    if(OSI){ disk = new PlainState(sys); disk.hint = {name, avatar, created:Date.now()}; }
    else disk = await ODDisk.Disk.create(p1, {name, avatar, created:Date.now()}, sys);
    SES = mk(disk, handle, OSI ? "system.odisk" : (handle ? handle.name : slug(name) + ".odisk"));
    SES.dirty = true; SES.perm = handle ? "granted" : "none"; if(OSI){ SES.os = true; SES.perm = "granted"; }
    const ok = await save({manual:true, first:true}); if(!ok && handle){ busy(false); msg(x("saveFail"), true); SES = null; return; }
    if(handle && remember) await idbSet("disk", handle); if(OSI){ OSI.hasState = true; }
    await enter(disk, handle, SES.fileName, {wipe:false, keep:SES, migrated:!!G.migrate});
  }catch(e){ busy(false); SES = null; msg(x("saveFail") + ": " + (e && e.message || e), true); }
}

/* ---------- primeiro boot (modo sistema): idioma, fuso horário e teclado ---------- */
let fbData = null;
const fbVals = () => { const a = dl.querySelector("#fb-tz"), b = dl.querySelector("#fb-kb"); return {tz:a && a.value, kb:b && b.value}; };
async function fbFill(keep){
  const D = DD(); if(!D || !D.sys) return;
  try{
    if(!fbData){
      const [tl, tg, kl] = await Promise.all([D.sys("tzList"), D.sys("tzGet"), D.sys("kbList")]);
      fbData = {tz:tl && tl.ok ? {list:tl.list, cur:tg && tg.ok ? tg.tz : ""} : null, kb:kl && kl.ok && kl.layouts ? {list:kl.layouts, cur:kl.current || ""} : null};
      const kc = await D.sys("caps"); if(!(kc && kc.ok !== false && (kc.keyboard || (kc.caps && kc.caps.keyboard)))) fbData.kb = null;
    }
  }catch(e){ fbData = fbData || {}; }
  if(!dl || G.screen !== "firstboot") return;
  const put = (rowId, selId, d, label) => { const r = dl.querySelector(rowId), s2 = dl.querySelector(selId); if(!r || !s2 || !d || !d.list || !d.list.length) return; s2.innerHTML = d.list.map(v => { const id = typeof v === "string" ? v : v.id, nm = typeof v === "string" ? v : v.name; return `<option value="${E(id)}">${E(nm)}</option>`; }).join(""); const want = (keep && keep[label]) || d.cur; if(want && [...s2.options].some(o => o.value === want)) s2.value = want; r.hidden = false; };
  put("#fb-tzr", "#fb-tz", fbData.tz, "tz"); put("#fb-kbr", "#fb-kb", fbData.kb, "kb");
}
async function fbNext(){
  const D = DD(), v = fbVals();
  try{
    if(D && D.sys){
      if(v.tz && fbData && fbData.tz && v.tz !== fbData.tz.cur) await D.sys("tzSet", v.tz);
      if(v.kb && fbData && fbData.kb && v.kb !== fbData.kb.cur) await D.sys("kbSet", v.kb);
    }
  }catch(e){}
  screen("create", {});
}
async function osReset(){
  const r = await ask(x("osResetQ"), x("osResetP"), [{v:"yes", label:x("osResetGo"), cls:"pri"}, {v:"no", label:x("cancel")}]);
  if(r !== "yes") return;
  try{ await DD().os("stateReset"); OSI.hasState = false; }catch(e){}
  screen("firstboot", {});
}

/* ---------- entrar: ligar a memória e carregar o resto do sistema ---------- */
const REST = ["js/od-fs.js","js/od-stats.js","js/od-wall.js","js/od-lite.js","js/od-art.js","js/od-intro.js","js/od-extras.js","js/od-sys.js","js/od-apps.js","js/od-manager.js","js/od-embedext.js","js/od-native.js", "js/od-tasks.js","js/od-system.js","js/od-perms.js","js/od-update.js", "js/od-native.js","js/od-start.js","js/od-programs.js","js/od-homebar.js","js/od-tabs.js","js/od-aqua.js","js/od-manual-apps.js","js/od-manual.js","js/od-term.js","js/od-radio.js","shared/pet-art.js","js/od-pet.js","js/od-perf.js","js/od.js"];
function loadRest(){ // baixa todos de uma vez, mas executa na ordem da lista (async=false); no sistema, os arquivos são locais e carregam rápido
  const v = "?v=" + (typeof OD_VERSION !== "undefined" ? OD_VERSION : "");
  const miss = [];
  return Promise.all(REST.map(src => new Promise(res => { const s = document.createElement("script"); s.async = false; s.src = src + v; s.onload = res; s.onerror = () => { miss.push(src); res(); }; document.body.appendChild(s); }))).then(() => { if(miss.length) throw new Error("arquivos não encontrados no site: " + miss.join(", ")); });
}
const mk = (disk, handle, fileName) => ({disk, handle, fileName, dirty:false, last:0, perm:"none", remember:false, q:Promise.resolve(), t:0, dur:0, leaving:false, remindAt:0});
async function enter(disk, handle, fileName, o){
  if(!o.keep){ SES = mk(disk, handle, fileName); if(OSI){ SES.os = true; SES.perm = "granted"; } }
  if(handle){ try{ SES.perm = await handle.queryPermission({mode:"readwrite"}); }catch(e){ SES.perm = "none"; } SES.remember = !!(await idbGet("disk")); }
  ODStore.enterMemory(disk.sys(), !!o.wipe);
  if(o.wipe){ try{ localStorage.removeItem("odgate.wipe"); }catch(e){} }
  if(o.migrated){ try{ localStorage.setItem("odgate.wipe", "1"); }catch(e){} }
  SES.dirty = !!o.recovered; ODStore.onChange(k => { if(!SES) return; if(k === "od:stats" || (k === "od:state" && Date.now() - SES.last < 2000)) return; SES.dirty = true; if(booted) updateBkDot(); schedule(); safeLater(); });
  msg(x("loading"));
  try{ await loadRest(); if(o.recovered) schedule(); }catch(e){ msg("Erro: " + e.message, true); busy(false); return; }
  dl.classList.add("leaving");
  setTimeout(() => { dl.close(); dl.classList.remove("leaving"); open = false; clearInterval(clockT); dl.innerHTML = ""; dl.appendChild(inp); document.body.classList.remove("locked"); document.body.classList.add("entering"); setTimeout(() => document.body.classList.remove("entering"), 1600); }, 620);
}

/* ---------- salvar ---------- */
function download(blob, name){
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
function save(o){ o = o || {}; if(!SES) return Promise.resolve(false); const run = () => doSave(o).catch(e => { console.warn("odisk save", e); return false; }); return SES.q = SES.q.then(run, run); }
async function doSave(o){
  if(booted && window.ODStats) ODStats.flush();
  const D = SES.disk, rev = ODStore.rev, t0 = performance.now();
  if(ODStore.mode === "memory") D.setSys(ODStore.snapshot());   // antes de entrar, vale o que o disco já tem
  if(booted && st.profile){ D.hint = Object.assign({}, D.hint, {name:st.profile.name, avatar:st.profile.avatar, lk:(typeof prefs !== "undefined" && prefs.lockStyle) || ""}); }
  const {blob, idx} = await D.build();
  let wrote = false;
  if(SES.os && !o.download){
    try{
      const bytes = new Uint8Array(await blob.arrayBuffer()), r = await DD().os("stateWrite", bytes);
      if(!r || !r.ok) throw new Error(r && r.error || "write");
      D.rebase(blob, idx); wrote = true; SES.perm = "granted";
      try{ if(booted) st.notices = st.notices.filter(n => n.key !== "dk-os"); }catch(e){}
    }catch(e){
      SES.perm = "prompt"; if(booted) updateBkDot();
      if(booted){ addNotice({key:"dk-os", kind:"backup", title:x("osSaveFail"), text:String(e && e.message || e), act:"save", actLabel:x("saveNow")}); if(o.manual) toast(x("osSaveFail"), "", "warn"); }
      return false;
    }
  }
  if(!wrote && SES.handle && !o.download){
    try{
      let p = await SES.handle.queryPermission({mode:"readwrite"});
      if(p !== "granted"){ if(!o.manual) throw new Error("perm"); p = await SES.handle.requestPermission({mode:"readwrite"}); if(p !== "granted") throw new Error("perm"); }
      const w = await SES.handle.createWritable(); await w.write(blob); await w.close();
      D.rebase(await SES.handle.getFile(), idx); wrote = true; SES.perm = "granted";
      try{ if(booted) st.notices = st.notices.filter(n => n.key !== "dk-perm"); }catch(e){}
    }catch(e){
      SES.perm = "prompt"; if(booted) updateBkDot();
      if(!o.manual){ if(booted) addNotice({key:"dk-perm", kind:"backup", title:x("permLost"), text:x("permLostT"), act:"save", actLabel:x("saveNow")}); return false; }
    }
  }
  if(!wrote){ if(!o.manual && !o.download) return false; download(blob, SES.fileName); D.rebase(blob, idx); }
  SES.dur = performance.now() - t0; SES.last = Date.now(); const changed = ODStore.rev !== rev;
  if(booted && typeof markSaved === "function") markSaved();    // isso mexe em st.backup.last: não conta como mudança do usuário
  SES.dirty = changed; if(!changed) clearStash();
  if(booted){ updateBkDot(); if(o.manual && !o.first) toast(x("saveOk"), x("lastAt", clock()), "ok"); refreshPanel(); }
  return true;
}
function schedule(){
  if(!SES || (!SES.handle && !SES.os) || SES.perm !== "granted") return;
  clearTimeout(SES.t); SES.t = setTimeout(() => { if(SES && SES.dirty) save({silent:true}); }, Math.max(4000, SES.dur * 25));
}
const safeOn = () => { try{ return localStorage.getItem("odgate.safe") === "1"; }catch(e){ return false; } };
const hex = a => Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
let safeT = 0;
function safeLater(){ if(!SES || !safeOn()) return; clearTimeout(safeT); safeT = setTimeout(stash, 15000); }
async function stash(){ if(!SES || !SES.dirty || !safeOn() || ODStore.mode !== "memory") return; try{ await idbSet("crash", {salt:hex(SES.disk.salt), t:Date.now(), blob:await SES.disk.sealObj(ODStore.snapshot())}); }catch(e){} }
const clearStash = () => idbSet("crash", null);
const dirty = () => !!(SES && SES.dirty);
const auto = () => !!(SES && (SES.handle || SES.os) && SES.perm === "granted");

/* ---------- diálogos de pergunta ---------- */
function ask(title, text, buttons){
  return new Promise(res => {
    const d = document.createElement("dialog"); d.className = "dk-ask";
    d.innerHTML = `<div class="dk-box"><h3>${E(title)}</h3><p>${E(text)}</p><div class="dk-btns">${buttons.map(b => `<button class="btn ${b.cls || ""}" data-v="${b.v}">${E(b.label)}</button>`).join("")}</div></div>`;
    document.body.appendChild(d);
    const done = v => { d.close(); d.remove(); res(v); };
    d.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if(b) done(b.dataset.v); else if(e.target === d) done("cancel"); });
    d.addEventListener("cancel", e => { e.preventDefault(); done("cancel"); });
    d.showModal(); const f = d.querySelector(".pri") || d.querySelector("button"); if(f) f.focus();
  });
}
async function leave(kind){      // kind: "exit" | "reload"
  if(!SES) return location.reload();
  if(SES.os){ if(SES.dirty){ try{ await save({silent:true}); }catch(e){} } SES.leaving = true; return location.reload(); }
  if(SES.dirty){
    const r = await ask(x("askT"), x("askP"), [{v:"save", label:x(kind === "exit" ? "saveExit" : "saveReload"), cls:"pri"}, {v:"no", label:x(kind === "exit" ? "noSaveExit" : "noSaveReload")}, {v:"cancel", label:x("cancel"), cls:"ghost"}]);
    if(r === "cancel") return;
    if(r === "no") await clearStash();
    if(r === "save"){ const ok = await save({manual:true}); if(!ok) return; if(!SES.handle && !SES.os) await delay(900); }
  }
  SES.leaving = true; location.reload();
}

/* ---------- painel do sistema ---------- */
const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
function fileLine(){ return !SES ? "" : `${SES.fileName} · ${SES.last ? x("lastAt", new Date(SES.last).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"})) : x("never")}`; }
function statusLine(){ return !SES ? "" : SES.dirty ? x("unsaved") : (auto() ? x("autoOn") : x("saved")); }
function panel(view){
  if(!SES || SES.os) return; closePops();
  const U = SES.disk.usage();
  if(view === "pw"){
    openSheet("backup", head(x("pwChange")) + `<div class="sh-body"><form id="dk-pwf" class="dk-form" novalidate>
      <input class="inp" id="dk-p0" type="password" placeholder="${E(x("curpw"))}" autocomplete="current-password" maxlength="64">
      <input class="inp" id="dk-p1" type="password" placeholder="${E(x("newpw"))}" autocomplete="new-password" maxlength="64">
      <input class="inp" id="dk-p2" type="password" placeholder="${E(x("again"))}" autocomplete="new-password" maxlength="64">
      <p class="dk-msg" id="dk-msg"></p></form></div><div class="sh-foot"><button class="btn ghost" data-dk="panel">${E(x("back"))}</button><button class="btn pri" data-dk="pw-go">${E(x("pwChange"))}</button></div>`, "narrow");
    setTimeout(() => { const i = $("#dk-p0"); if(i) i.focus(); }, 80); return;
  }
  const st1 = SES.dirty ? "warn" : "ok";
  openSheet("backup", head(x("sysTitle")) + `<div class="sh-body dk">
    <div class="bk-hero"><span class="big">${SVG.cloud}</span><div><p>${E(x(SES.os ? "osHero" : "sysHero"))}</p></div></div>
    <div class="dk-rows">
      <div><span>${E(x("file"))}</span><b>${E(SES.os && OSI && OSI.stateFile ? OSI.stateFile : SES.fileName)}</b></div>
      <div><span>${E(x("size"))}</span><b>${E(fmtSize(U.file || 0))}</b></div>
      <div><span>${E(x("state"))}</span><b class="dk-st ${st1}">${E(statusLine())}</b></div>
      <div><span></span><b class="dk-sub">${E(SES.last ? x("lastAt", new Date(SES.last).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"})) : x("never"))} · ${E(SES.os ? x("osAuto") : SES.handle ? (SES.perm === "granted" ? x("autoOn") : x("autoPerm")) : x("autoOff"))}</b></div>
    </div>
    ${SES.os ? "" : `<label class="lk-chk dk-rem"><input type="checkbox" data-dk="safe" ${safeOn() ? "checked" : ""}> ${E(x("safe"))}</label><p class="dk-help">${E(x("safeHelp"))}</p>`}
    ${SES.handle ? `<label class="lk-chk dk-rem"><input type="checkbox" data-dk="remember" ${SES.remember ? "checked" : ""}> ${E(x("rem"))}</label><p class="dk-help">${E(x("remHelp"))}</p>` : ""}
    <div class="dk-acts">
      ${(SES.handle || SES.os) && SES.perm !== "granted" ? `<button class="btn" data-dk="perm">${E(x("perm"))}</button>` : ""}
      <button class="btn" data-act="stats">${E(x("stats"))}</button><button class="btn" data-dk="copy">${E(x("copy"))}</button><button class="btn" data-dk="pw">${E(x("pwChange"))}</button>
      <button class="btn" data-act="bk-restore">${E(x("oldBk"))}</button></div>${window.ODOS ? ODOS.panelHtml() : ""}
  </div><div class="sh-foot"><button class="btn ghost" data-act="exit">${E(x("signout"))}</button><button class="btn pri" data-dk="save">${E(x("saveNow"))} · Ctrl+S</button></div>`, "narrow");
}
function refreshPanel(){ if(booted && dlg.open && sheet.dataset.view === "backup" && !$("#dk-pwf")) panel(); }
function dot(){ return !SES ? "off" : SES.dirty ? "warn" : "ok"; }

/* ---------- bloqueio de tela (mesma senha do .odisk) ---------- */
function lock(){ if(!SES || open) return; if(SES.os){ try{ toast(x("osLockNo"), x("osLockNoP"), "info"); }catch(e){} return; } if(booted && dlg.open) dlg.close(); screen("relock"); }
async function doRelock(pw){
  busy(true, x("opening"));
  if(await SES.disk.checkPassword(pw)){
    dl.querySelector(".lk-card").classList.add("ok"); dl.classList.add("leaving");
    setTimeout(() => { dl.close(); dl.classList.remove("leaving"); open = false; clearInterval(clockT); dl.innerHTML = ""; dl.appendChild(inp); document.body.classList.remove("locked"); document.body.classList.add("entering"); setTimeout(() => document.body.classList.remove("entering"), 1600); if(typeof activate === "function") activate(st.active || "home"); }, 560);
  }else{ busy(false); fails++; shake(); msg(fails >= 3 ? x("hint") : x("wrong"), true); const i = dl.querySelector("#lk-p1"); i.focus(); i.select(); }
}

/* ---------- eventos ---------- */
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-lk]");
  if(b && dl && dl.contains(b)){
    const k = b.dataset.lk;
    if(k === "eye"){ const f = dl.querySelectorAll("input[type=password],input[data-pw]"); f.forEach(i => { i.type = i.type === "password" ? "text" : "password"; i.dataset.pw = 1; }); }
    else if(k === "lang"){ lang = +b.dataset.i; try{ localStorage.setItem("odgate.lang", ["pt-BR", "en", "es"][lang]); }catch(e2){} const keep = G.screen === "firstboot" ? fbVals() : null; screen(G.screen, G); if(keep) fbFill(keep); }
    else if(k === "open") toUnlock(await pickFile());
    else if(k === "cont" && remembered){ try{ await remembered.handle.requestPermission({mode:"readwrite"}); const f = await remembered.handle.getFile(); toUnlock({file:f, handle:remembered.handle}); }catch(e2){ remembered = null; screen("start"); } }
    else if(k === "new") screen("create", {});
    else if(k === "tour") screen("tour", {i:0});
    else if(k === "tnext") screen("tour", {i:(G.i || 0) + 1});
    else if(k === "tprev") screen("tour", {i:Math.max(0, (G.i || 0) - 1)});
    else if(k === "migrate"){ let p = {}; try{ p = (JSON.parse(ODStore.getItem("od:state") || "{}") || {}).profile || {}; }catch(e2){} screen("create", {migrate:true, pre:{name:p.name, avatar:p.avatar}}); }
    else if(k === "forgot") screen("forgot");
    else if(k === "os-reset") osReset();
    else if(k === "back" || k === "again") start();
    else if(k === "signout") leave("exit");
    else if(k === "emo"){ const n = dl.querySelector("#lk-n").value; G.name = n; G.avatar = b.dataset.e; dl.querySelectorAll(".lk-emo button").forEach(x2 => x2.classList.toggle("on", x2 === b)); dl.querySelector(".lk-av .gav").textContent = b.dataset.e; }
    return;
  }
  const d = e.target.closest("[data-dk]"); if(!d || !SES) return; const k = d.dataset.dk;
  if(k === "save") save({manual:true});
  else if(k === "copy") save({manual:true, download:true});
  else if(k === "perm"){ if(await save({manual:true})) schedule(); }
  else if(k === "pw") panel("pw");
  else if(k === "panel") panel();
  else if(k === "pw-go"){
    const m = $("#dk-msg"), p0 = $("#dk-p0").value, p1 = $("#dk-p1").value, p2 = $("#dk-p2").value, bad = t2 => { m.textContent = t2; m.classList.add("bad"); };
    if(!(await SES.disk.checkPassword(p0))) return bad(x("pwBad"));
    if(p1.length < 4) return bad(x("short")); if(p1 !== p2) return bad(x("diff"));
    await SES.disk.rekey(p1); if(await save({manual:true, first:true})){ toast(x("pwDone"), "", "ok"); panel(); }
  }
});
document.addEventListener("change", async e => {
  const sf = e.target.closest && e.target.closest('[data-dk="safe"]');
  if(sf){ try{ localStorage.setItem("odgate.safe", sf.checked ? "1" : "0"); }catch(e2){} if(sf.checked){ if(SES && SES.dirty) stash(); }else clearStash(); return; }
  const d = e.target.closest && e.target.closest('[data-dk="remember"]'); if(!d || !SES || !SES.handle) return;
  SES.remember = d.checked; await idbSet("disk", d.checked ? SES.handle : null);
});
document.addEventListener("submit", e => {
  if(!dl || !dl.contains(e.target)) return; e.preventDefault();
  if(G.screen === "firstboot") fbNext();
  else if(G.screen === "create") doCreate();
  else if(G.screen === "unlock" || G.screen === "relock"){ const p = dl.querySelector("#lk-p1").value; if(!p) return; G.screen === "unlock" ? doUnlock(p) : doRelock(p); }
});
document.addEventListener("submit", e => { if(e.target.id === "dk-pwf"){ e.preventDefault(); const b = document.querySelector('[data-dk="pw-go"]'); if(b) b.click(); } }, true);
// F5 / Ctrl+R com alterações: pergunta antes. Sem alterações, deixa o navegador recarregar.
document.addEventListener("keydown", e => {
  if(!booted && dl && G.screen === "tour" && !e.ctrlKey && !e.altKey){
    if(e.key === "ArrowRight" || e.key === "Enter"){ const b = dl.querySelector('[data-lk=tnext]'); if(b){ e.preventDefault(); b.click(); } }
    else if(e.key === "ArrowLeft"){ const b = dl.querySelector('[data-lk=tprev]'); if(b) b.click(); }
    else if(e.key === "Escape"){ start(); }
  }
  if(!SES) return; const k = e.key.toLowerCase();
  if((e.ctrlKey || e.metaKey) && !e.altKey && k === "s"){ e.preventDefault(); save({manual:true}); }
  else if(k === "f5" || ((e.ctrlKey || e.metaKey) && !e.altKey && k === "r")){ if(SES.dirty){ e.preventDefault(); leave("reload"); } }
}, true);
addEventListener("beforeunload", e => { if(SES && SES.dirty && !SES.leaving){ e.preventDefault(); e.returnValue = ""; } });
addEventListener("pagehide", () => { stash(); if(SES && SES.dirty && (SES.handle || SES.os) && SES.perm === "granted" && !SES.leaving) save({silent:true}); });   // última tentativa
setInterval(() => {   // navegadores sem gravação direta: lembrete a cada 10 min
  if(!booted || !SES || SES.handle || SES.os || !SES.dirty || Date.now() - SES.remindAt < 10 * 60e3) return;
  SES.remindAt = Date.now(); try{ addNotice({key:"dk-remind", kind:"backup", title:x("remindT"), text:x("remindP"), act:"save", actLabel:x("saveNow")}); }catch(e){}
}, 60e3);

window.ODLock = {
  boot(){
    booted = true; updateBkDot(); if(window.ODStats) ODStats.init();
    if(!SES.handle && !SES.os && !SES.ffShown){ SES.ffShown = true; try{ addNotice({key:"dk-ff", kind:"info", title:x("ffT"), text:x("ffP")}); }catch(e){} }
  },
  lock, exit:() => leave("exit"), os:() => OSI, reload:force => force ? (SES && (SES.leaving = true), location.reload()) : leave("reload"),
  save, panel, dot, auto, dirty, fileLine, statusLine, t:x, stats:() => SES ? SES.disk.usage() : null, session:() => SES
};
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
