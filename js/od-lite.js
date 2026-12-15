/* ==========================================================================
   OnlineDesktop — js/od-lite.js
   MODO LEVE (economia total): deixa o sistema o mais enxuto possível, sem apagar nada.
   Quando ligado (prefs.lite):
     • sem papel de parede (imagem/vídeo/animado), sem efeitos da Coleção, sem vidro/desfoque e sem animações;
     • apps abertos rodam a no máximo 30 quadros por segundo e sem animações (o od-bridge.js cuida disso);
     • apps em segundo plano são hibernados após alguns minutos (descarregados da memória) e voltam ao serem abertos;
       apps que precisam ficar ligados (alarmes, timer, música) não hibernam;
     • o Aquário não liga.
   Nada é apagado: arquivos, dados e preferências continuam no .odisk. Desligar devolve tudo.
   ========================================================================== */
(function(){
"use strict";
const S = {
  title:["Modo leve (economia total)","Lite mode (maximum saving)","Modo ligero (ahorro total)"],
  sub:["Deixa o sistema o mais enxuto possível para gastar o mínimo de memória e processador. Nada é apagado: seus arquivos, apps e configurações continuam intactos e tudo volta quando você desligar.","Makes the system as lean as possible to use the least memory and CPU. Nothing is deleted: your files, apps and settings stay intact and everything returns when you turn it off.","Deja el sistema lo más ligero posible para gastar la mínima memoria y procesador. No se borra nada: tus archivos, apps y ajustes siguen intactos y todo vuelve al desactivarlo."],
  on:["Ligado","On","Activado"], off:["Desligado","Off","Desactivado"], turnOn:["Ligar o modo leve","Turn on lite mode","Activar el modo ligero"], turnOff:["Desligar o modo leve","Turn off lite mode","Desactivar el modo ligero"],
  what:["O que muda enquanto estiver ligado","What changes while it's on","Qué cambia mientras esté activado"],
  l1:["Sem papel de parede (imagem, vídeo e animado), sem efeitos e sem Aquário.","No wallpaper (image, video or animated), no effects and no Aquarium.","Sin fondo (imagen, vídeo o animado), sin efectos y sin Acuario."],
  l2:["Sem vidro, desfoque, sombras pesadas e animações, no sistema e nos apps.","No glass, blur, heavy shadows or animations, in the system and the apps.","Sin cristal, desenfoque, sombras pesadas ni animaciones, en el sistema y en las apps."],
  l3:["Apps abertos rodam a no máximo 30 quadros por segundo.","Open apps run at 30 frames per second at most.","Las apps abiertas funcionan a 30 fotogramas por segundo como máximo."],
  l4:["Apps em segundo plano hibernam (saem da memória) e recarregam quando você volta a eles. Alarmes, timer e música não hibernam.","Background apps hibernate (leave memory) and reload when you come back. Alarms, timers and music don't hibernate.","Las apps en segundo plano hibernan (salen de la memoria) y se recargan al volver. Alarmas, temporizador y música no hibernan."],
  sleep:["Hibernar apps em segundo plano após","Hibernate background apps after","Hibernar apps en segundo plano tras"], min:["min","min","min"], never:["nunca","never","nunca"],
  mem:["Memória do sistema (aprox.)","System memory (approx.)","Memoria del sistema (aprox.)"], was:["antes","before","antes"], now:["agora","now","ahora"],
  tOn:["Modo leve ligado","Lite mode on","Modo ligero activado"], tOnS:["Efeitos desligados e apps em segundo plano vão hibernar.","Effects are off and background apps will hibernate.","Efectos desactivados y las apps en segundo plano hibernarán."], tOff:["Modo leve desligado","Lite mode off","Modo ligero desactivado"],
  quick:["Modo leve (economia total)","Lite mode (maximum saving)","Modo ligero (ahorro total)"]
};
const li = () => prefs.lang === "en" ? 1 : prefs.lang === "es" ? 2 : 0, x = k => S[k][li()];
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KEEP = new Set(["tafeito", "foco", "ressonancia"]);      // precisam continuar rodando em segundo plano
const on = () => !!(typeof prefs !== "undefined" && prefs.lite);
const sleepMin = () => prefs.liteSleep == null ? 2 : +prefs.liteSleep;
const heap = () => { try{ return performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null; }catch(e){ return null; } };
let timer = 0, seen = {}, mBefore = null, mAfter = null;

function sweep(){
  if(!on() || typeof frames === "undefined") return;
  const lim = sleepMin() * 60000, now = Date.now(); if(!lim) return;
  for(const id of Object.keys(frames)){
    const f = frames[id];
    if(st.active === id || f.susp || KEEP.has(id)){ seen[id] = now; continue; }
    if(!seen[id]) seen[id] = now;
    if(now - seen[id] >= lim && window.ODSys) ODSys.suspend(id);
  }
}
function apply(){
  document.documentElement.classList.toggle("lite", on());
  if(on()){ if(!timer) timer = setInterval(sweep, 10000); if(window.ODAqua) try{ ODAqua.stop(); }catch(e){} }
  else { clearInterval(timer); timer = 0; seen = {}; }
  if(window.ODWall){ ODWall.apply(); ODWall.glass(); }
  if(typeof fxVisible === "function") fxVisible();
  if(typeof wallVisible === "function") wallVisible();
  if(typeof sendPrefs === "function") sendPrefs(true);
}
function set(v){
  if(v){ mBefore = heap(); mAfter = null; }
  prefs.lite = !!v; savePrefs(); apply();
  if(v) setTimeout(() => { mAfter = heap(); const b = document.getElementById("lt-mem"); if(b) b.outerHTML = memHtml(); }, 4000);
  toast(x(v ? "tOn" : "tOff"), v ? x("tOnS") : "", "ok");
}
function memHtml(){
  const m = heap(); if(m == null) return `<p class="note" id="lt-mem" hidden></p>`;
  return `<p class="note" id="lt-mem">${E(x("mem"))}: ${mBefore != null && on() && mAfter != null ? `${E(x("was"))} <b>${mBefore} MB</b> → ${E(x("now"))} <b>${mAfter} MB</b>` : `<b>${m} MB</b>`}</p>`;
}
function html(){
  const o = on(), opts = [1, 2, 5, 10, 15, 0];
  return `<div class="lite-card${o ? " is-on" : ""}"><div class="lt-h"><span class="lt-ic" aria-hidden="true">🍃</span><div><b>${E(x("title"))}</b><small>${E(o ? x("on") : x("off"))}</small></div>
    <button class="btn lt-btn${o ? "" : " pri"}" data-lite="toggle">${E(x(o ? "turnOff" : "turnOn"))}</button></div>
    <p class="note">${E(x("sub"))}</p>
    <details class="lt-d"><summary>${E(x("what"))}</summary><ul><li>${E(x("l1"))}</li><li>${E(x("l2"))}</li><li>${E(x("l3"))}</li><li>${E(x("l4"))}</li></ul></details>
    <div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><span class="note" style="margin:0">${E(x("sleep"))}</span>
      <select id="lt-sleep" class="sel">${opts.map(v => `<option value="${v}" ${v === sleepMin() ? "selected" : ""}>${v ? v + " " + E(x("min")) : E(x("never"))}</option>`).join("")}</select></div>
    ${memHtml()}${window.ODPerf && ODPerf.line() ? `<p class="note" id="lt-perf">${E(ODPerf.line())} · Ctrl+Alt+F</p>` : ""}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-lite]"); if(!b) return;
  if(b.dataset.lite === "toggle"){ set(!on()); if(typeof openAppearance === "function" && typeof sheet !== "undefined" && sheet.dataset.view === "appearance") openAppearance(); }
});
document.addEventListener("change", e => { if(e.target && e.target.id === "lt-sleep"){ prefs.liteSleep = +e.target.value; savePrefs(); } });
window.ODLite = {on, apply, set, html, label:() => x("quick"), keep:KEEP};
})();
