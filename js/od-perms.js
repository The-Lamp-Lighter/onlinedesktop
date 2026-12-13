/* ==========================================================================
   OnlineDesktop — js/od-perms.js
   Permissões por app/site (aplicativo de desktop / modo sistema): o pedido de câmera, microfone, localização, tela…
   chega do processo principal com o nome do app; você permite ou nega, e a resposta fica guardada.
   Em Configurações dá para ver e revogar cada uma. Carrega antes do od.js: o início é feito em init().
   ========================================================================== */
(function(){
"use strict";
const D = window.odDesktop || null;
const S = {
  title:["Permissões dos apps","App permissions","Permisos de las apps"], intro:["Apps e sites precisam da sua licença para usar câmera, microfone, localização e outros recursos. O que você permitiu ou negou aparece aqui.","Apps and sites need your permission to use the camera, microphone, location and other features. What you allowed or denied shows up here.","Las apps y los sitios necesitan tu permiso para usar cámara, micrófono, ubicación y otros recursos. Lo que permitiste o negaste aparece aquí."],
  none:["Nenhuma resposta guardada ainda.","No saved answers yet.","Aún no hay respuestas guardadas."], reset:["Esquecer todas","Forget all","Olvidar todas"], revoke:["Remover","Remove","Quitar"],
  allow:["Permitido","Allowed","Permitido"], deny:["Negado","Denied","Denegado"], ask:["quer usar","wants to use","quiere usar"], allowB:["Permitir","Allow","Permitir"], denyB:["Negar","Deny","Denegar"], remember:["Lembrar minha escolha","Remember my choice","Recordar mi elección"],
  mic:["o microfone","the microphone","el micrófono"], cam:["a câmera","the camera","la cámara"], micCam:["a câmera e o microfone","the camera and microphone","la cámara y el micrófono"], media:["câmera/microfone","camera/microphone","cámara/micrófono"],
  geolocation:["a sua localização","your location","tu ubicación"], notifications:["enviar notificações","send notifications","enviar notificaciones"], "clipboard-read":["ler a área de transferência","read the clipboard","leer el portapapeles"],
  "display-capture":["compartilhar a tela e o som do computador","share the screen and the computer's sound","compartir la pantalla y el sonido del equipo"], midi:["dispositivos MIDI","MIDI devices","dispositivos MIDI"], "window-management":["gerenciar janelas","manage windows","gestionar ventanas"], "idle-detection":["saber quando você está ausente","know when you are away","saber cuándo estás ausente"],
  site:["Site","Site","Sitio"], app:["App","App","App"], later:["Você pode mudar isso depois em Configurações.","You can change this later in Settings.","Puedes cambiarlo después en Configuración."]
};
const li = () => ({"pt-BR":0, en:1, es:2}[(typeof prefs !== "undefined" && prefs.lang) || "pt-BR"] || 0), x = k => (S[k] || [k])[li()];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let cache = {}, inited = false;
function who(k){ const [t, v] = String(k).split(/:(.+)/); if(t === "app"){ const a = typeof appById === "function" ? appById(v) : null; return {name:a ? a.name : v, ic:a && typeof icon === "function" ? icon(a.id) : "", kind:x("app")}; } return {name:v || k, ic:"🌐", kind:x("site")}; }
function what(perm, media){
  if(perm === "media"){ const a = (media || []).includes("audio"), v = (media || []).includes("video"); return x(a && v ? "micCam" : v ? "cam" : a ? "mic" : "media"); }
  return x(perm);
}
function ask(o){
  const w = who(o.key), d = document.createElement("dialog"); d.className = "dk-ask pm-dlg";
  d.innerHTML = `<div class="dk-box"><div class="pm-who"><span class="pm-ic">${w.ic}</span><div><b>${esc(w.name)}</b><small>${esc(w.kind)}</small></div></div>
    <h3>${esc(x("ask"))} ${esc(what(o.perm, o.media))}</h3><p>${esc(x("later"))}</p>
    <label class="lk-chk"><input type="checkbox" id="pm-rem" checked> ${esc(x("remember"))}</label>
    <div class="dk-btns" style="margin-top:14px"><button class="btn ghost" data-pm="0">${esc(x("denyB"))}</button><button class="btn pri" data-pm="1">${esc(x("allowB"))}</button></div></div>`;
  document.body.appendChild(d);
  let answered = false;
  const fin = allow => { if(answered) return; answered = true; const rem = d.querySelector("#pm-rem").checked; d.close(); d.remove(); try{ D.permAnswer(o.id, allow, rem).then(() => refresh()); }catch(e){} };
  d.addEventListener("click", e => { const b = e.target.closest("[data-pm]"); if(b) fin(b.dataset.pm === "1"); });
  d.addEventListener("cancel", e => { e.preventDefault(); fin(false); });
  d.showModal(); const f = d.querySelector(".pri"); if(f) f.focus();
}
async function refresh(){ if(!D || !D.perms) return; try{ const r = await D.perms("list"); if(r && r.ok){ cache = r.data || {}; if(typeof sheet !== "undefined" && sheet.dataset.view === "appearance" && dlg.open && typeof openAppearance === "function"){ const sc = document.querySelector("#sheet .sh-body"), top = sc ? sc.scrollTop : 0; openAppearance(); const s2 = document.querySelector("#sheet .sh-body"); if(s2) s2.scrollTop = top; } } }catch(e){} }
function settingsHtml(){
  if(!D || !D.perms) return "";
  const rows = [];
  for(const k of Object.keys(cache)) for(const p of Object.keys(cache[k])){ const w = who(k); rows.push(`<div class="pm-row"><span class="pm-ic">${w.ic}</span><span class="pm-t"><b>${esc(w.name)}</b><small>${esc(what(p, ["audio", "video"].filter(() => p === "media")))}</small></span><i class="pm-st ${cache[k][p]}">${esc(x(cache[k][p]))}</i><button class="btn sm" data-pmr="${esc(k)}|${esc(p)}">${esc(x("revoke"))}</button></div>`); }
  return `<p class="lbl-h">${esc(x("title"))}</p><div class="qs-box"><p class="note" style="margin:0 0 8px">${esc(x("intro"))}</p>${rows.length ? `<div class="pm-list">${rows.join("")}</div><div class="row" style="margin-top:8px"><button class="btn sm" data-pmr="*">${esc(x("reset"))}</button></div>` : `<p class="note" style="margin:0">${esc(x("none"))}</p>`}</div>`;
}
document.addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest("[data-pmr]"); if(!b || !D || !D.perms) return; e.stopPropagation();
  if(b.dataset.pmr === "*") await D.perms("reset"); else { const [k, p] = b.dataset.pmr.split("|"); await D.perms("revoke", k, p); }
  refresh();
}, true);
window.ODPerms = {
  settingsHtml, refresh, _ask:ask,
  init(){ if(inited || !D || !D.onPermAsk) return; inited = true; D.onPermAsk(ask); refresh(); }
};
})();
