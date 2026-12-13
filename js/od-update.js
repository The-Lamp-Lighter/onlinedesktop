/* ==========================================================================
   OnlineDesktop — js/od-update.js
   Atualização segura da parte web (aplicativo de desktop / modo sistema). Veja desktop/updater.js.
   Configurações → Atualizações: endereço do site, procurar, baixar, reiniciar, voltar à versão anterior.
   Carrega antes do od.js: o início é feito em init().
   ========================================================================== */
(function(){
"use strict";
const D = window.odDesktop || null;
const S = {
  title:["Atualizações","Updates","Actualizaciones"],
  intro:["O OD baixa só o que mudou, confere cada arquivo e guarda a versão anterior: se a nova não iniciar, ele volta sozinho.","OD downloads only what changed, checks every file and keeps the previous version: if the new one doesn't start, it goes back by itself.","OD descarga solo lo que cambió, comprueba cada archivo y guarda la versión anterior: si la nueva no inicia, vuelve sola."],
  ver:["Versão do OD","OD version","Versión de OD"], builtin:["embutida","built in","incluida"], upd:["atualizada","updated","actualizada"], shell:["app","app","app"],
  url:["Endereço do site (onde o OD é publicado)","Site address (where OD is published)","Dirección del sitio (donde se publica OD)"], save:["Salvar","Save","Guardar"], saved:["Endereço salvo.","Address saved.","Dirección guardada."],
  badUrl:["Endereço inválido. Use https://…","Invalid address. Use https://…","Dirección inválida. Usa https://…"], noUrl:["Informe o endereço do site para procurar atualizações.","Enter the site address to look for updates.","Indica la dirección del sitio para buscar actualizaciones."],
  look:["Procurar atualização","Check for updates","Buscar actualización"], looking:["Procurando…","Checking…","Buscando…"], uptodate:["Você já está na versão mais nova ({0}).","You're on the newest version ({0}).","Ya tienes la versión más nueva ({0})."],
  avail:["Versão {0} disponível ({1} arquivos, {2}).","Version {0} available ({1} files, {2}).","Versión {0} disponible ({1} archivos, {2})."], dl:["Baixar e preparar {0}","Download and prepare {0}","Descargar y preparar {0}"], dling:["Baixando… {0}/{1}","Downloading… {0}/{1}","Descargando… {0}/{1}"],
  ready:["{0} baixada e conferida. Reinicie para usar.","{0} downloaded and verified. Restart to use it.","{0} descargada y verificada. Reinicia para usarla."], restart:["Reiniciar e instalar","Restart and install","Reiniciar e instalar"],
  back:["Voltar para a versão {0}","Go back to version {0}","Volver a la versión {0}"], backQ:["Voltar para a versão anterior? O OD reinicia.","Go back to the previous version? OD restarts.","¿Volver a la versión anterior? OD se reinicia."],
  needShell:["A versão {0} precisa de um app mais novo (baixe o app de novo).","Version {0} needs a newer app (download the app again).","La versión {0} necesita una app más nueva (descarga la app de nuevo)."],
  auto:["Procurar atualizações sozinho (1 vez por dia)","Check for updates automatically (once a day)","Buscar actualizaciones solo (una vez al día)"],
  err:["Não deu certo","Didn't work","No funcionó"], hash:["Um arquivo não confere com a lista — nada foi instalado.","A file doesn't match the list — nothing was installed.","Un archivo no coincide con la lista: no se instaló nada."],
  net:["Sem conexão com o site.","Can't reach the site.","Sin conexión con el sitio."], manifest:["O site não publicou update-manifest.json válido.","The site has no valid update-manifest.json.","El sitio no publicó un update-manifest.json válido."],
  rolled:["A versão {0} não iniciou e o OD voltou para a {1}.","Version {0} failed to start and OD went back to {1}.","La versión {0} no inició y OD volvió a la {1}."], newT:["Atualização disponível","Update available","Actualización disponible"], newP:["OnlineDesktop {0} está pronto para baixar.","OnlineDesktop {0} is ready to download.","OnlineDesktop {0} está listo para descargar."],
  saveFirst:["Salve (Ctrl+S) antes de reiniciar.","Save (Ctrl+S) before restarting.","Guarda (Ctrl+S) antes de reiniciar."], open:["Abrir Configurações","Open Settings","Abrir Configuración"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[(typeof prefs !== "undefined" && prefs.lang) || "pt-BR"] || 0);
const x = (k, ...a) => { let s = (S[k] || [k])[li()]; a.forEach((v, i) => { s = s.split("{" + i + "}").join(v); }); return s; };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
let U = null, chk = null, busy = "", prog = null, msg = "", bad = false, inited = false, errs = 0;
const ERR = c => ({hash:"hash", size:"hash", manifest:"manifest", http:"manifest", url:"badUrl", redirect:"manifest", timeout:"net"})[c] || null;
const call = (m, ...a) => D.update(m, ...a).catch(() => ({ok:false, error:"ipc"}));
async function load(){ const r = await call("status"); if(r && r.ok) U = r.data; return U; }
function rerender(){ try{ if(typeof sheet !== "undefined" && dlg.open && sheet.dataset.view === "appearance" && typeof openAppearance === "function"){ const sc = document.querySelector("#sheet .sh-body"), top = sc ? sc.scrollTop : 0, f = document.activeElement, keep = f && f.id === "up-url" ? f.value : null; openAppearance(); const s2 = document.querySelector("#sheet .sh-body"); if(s2) s2.scrollTop = top; const u = document.getElementById("up-url"); if(u && keep != null) u.value = keep; } }catch(e){} }
function setMsg(t, b){ msg = t || ""; bad = !!b; rerender(); }
function settingsHtml(){
  if(!D || !D.update) return "";
  const u = U || {}, canBack = u.prev && u.updated;
  let act = "";
  if(busy === "check") act = `<button class="btn sm" disabled>${esc(x("looking"))}</button>`;
  else if(busy === "dl") act = `<button class="btn sm" disabled>${esc(x("dling", prog ? prog.done : 0, prog ? prog.total : "…"))}</button>`;
  else if(u.pending) act = `<p class="note" style="margin:0 0 6px">${esc(x("ready", u.pending.version))}</p><button class="btn pri sm" data-up="restart">${esc(x("restart"))}</button>`;
  else act = `<button class="btn sm" data-up="check">${esc(x("look"))}</button>` + (chk && chk.available ? ` <button class="btn pri sm" data-up="dl">${esc(x("dl", chk.version))}</button>` : "");
  const info = chk ? (chk.needShell ? x("needShell", chk.version) : chk.available ? x("avail", chk.version, chk.files, fmt(chk.bytes)) : x("uptodate", chk.current)) : "";
  return `<p class="lbl-h">${esc(x("title"))}</p><div class="qs-box"><p class="note" style="margin:0 0 8px">${esc(x("intro"))}</p>
    <p class="note" style="margin:0 0 8px">${esc(x("ver"))}: <b>${esc(u.running || "")}</b> (${esc(x(u.updated ? "upd" : "builtin"))}) · ${esc(x("shell"))} ${esc(u.shell || "")}</p>
    <div class="up-url"><input class="inp" id="up-url" type="url" placeholder="https://usuario.github.io/repositorio/" value="${esc(u.url || "")}" ${u.envUrl ? "disabled" : ""} autocomplete="off" spellcheck="false"><button class="btn sm" data-up="seturl" ${u.envUrl ? "disabled" : ""}>${esc(x("save"))}</button></div>
    <div class="up-act">${act}${canBack && !u.pending ? ` <button class="btn ghost sm" data-up="back">${esc(x("back", u.prev))}</button>` : ""}</div>
    ${info ? `<p class="note" style="margin:8px 0 0">${esc(info)}</p>` : ""}${msg ? `<p class="note up-msg${bad ? " bad" : ""}" style="margin:8px 0 0">${esc(msg)}</p>` : ""}
    <label class="qs-sw" style="margin-top:8px"><span>${esc(x("auto"))}</span><input type="checkbox" id="up-auto" ${prefs.updAuto !== false ? "checked" : ""}><i></i></label></div>`;
}
async function doCheck(silent){
  if(!U || !U.url){ if(!silent) setMsg(x("noUrl"), true); return null; }
  busy = "check"; msg = ""; if(!silent) rerender();
  const r = await call("check"); busy = "";
  if(!r.ok){ if(!silent) setMsg(x(ERR(r.error) || "net") + (r.msg ? " (" + r.msg + ")" : ""), true); return null; }
  chk = r.data; await load(); if(!silent) rerender(); return chk;
}
async function doDownload(){
  busy = "dl"; prog = null; msg = ""; rerender();
  const r = await call("download"); busy = ""; prog = null;
  if(!r.ok){ setMsg(x(ERR(r.error) || "err") + (r.msg ? " (" + r.msg + ")" : ""), true); return; }
  await load(); chk = null; rerender();
}
async function doRestart(){
  if(window.ODLock && ODLock.dirty && ODLock.dirty()){ if(ODLock.auto && ODLock.auto()) await ODLock.save({manual:true}); else { setMsg(x("saveFirst"), true); return; } }
  const a = await call("apply"); if(!a.ok){ setMsg(x("err"), true); return; }
  await call("restart");
}
document.addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest("[data-up]"); if(!b || !D || !D.update) return; e.stopPropagation(); const k = b.dataset.up;
  if(k === "check") doCheck(false);
  else if(k === "dl") doDownload();
  else if(k === "restart") doRestart();
  else if(k === "seturl"){ const v = (document.getElementById("up-url") || {}).value || ""; const r = await call("setUrl", v); if(!r.ok) setMsg(x("badUrl"), true); else { await load(); chk = null; setMsg(x("saved"), false); } }
  else if(k === "back"){ if(!confirm(x("backQ"))) return; const r = await call("rollback"); if(r.ok) await call("restart"); else setMsg(x("err"), true); }
}, true);
document.addEventListener("change", e => { if(e.target && e.target.id === "up-auto"){ prefs.updAuto = e.target.checked; savePrefs(); } });
window.addEventListener("error", () => { errs++; });
window.ODUpdate = {
  settingsHtml, check:doCheck, _state:() => ({U, chk}),
  async init(){
    if(inited || !D || !D.update) return; inited = true;
    if(D.onUpdateProgress) D.onUpdateProgress(p => { prog = p; if(busy === "dl") rerender(); });
    await load(); if(!U) return;
    /* a versão só é "confirmada" depois de alguns segundos sem erros de JavaScript: se quebrar, o próximo início volta para a anterior */
    setTimeout(() => { if(errs === 0) call("confirm"); }, 8000);
    const r = U.bootRolled || U.rolled;
    if(r && r.at && Date.now() - r.at < 7 * 864e5 && r.reason !== "manual"){ try{ addNotice({key:"od-rolled", kind:"info", title:x("err"), text:x("rolled", r.from, r.to)}); toast(x("err"), x("rolled", r.from, r.to), "warn"); }catch(e){} await call("dismiss"); }
    if(U.url && prefs.updAuto !== false && Date.now() - (U.last || 0) > 20 * 36e5){
      const c = await doCheck(true);
      if(c && c.available){ try{ addNotice({key:"od-upd", kind:"info", title:x("newT"), text:x("newP", c.version), act:"appearance", actLabel:x("open")}); }catch(e){} }
    }
  }
};
})();
