/* ==========================================================================
   OnlineDesktop — js/od-perf.js
   Desempenho no modo sistema: mede os quadros por segundo (fps) do próprio OD, grava no registro (~/od-app.log),
   mostra um contador com Ctrl+Alt+F e, se o PC estiver muito lento, liga o Modo leve sozinho (e avisa).
   Só mede dentro do aplicativo (Electron). Na versão web não faz nada.
   ========================================================================== */
(function(){
"use strict";
const D = window.odDesktop;
if(!D || !D.perf) return;
const LOW = 24;                       // abaixo disto (fps) o OD considera o PC lento
const S = {
  tAuto:["Ativei o Modo leve","I turned on Lite mode","Activé el Modo ligero"],
  tAutoP:["O PC estava lento (cerca de {0} quadros por segundo). Você pode desligar em Configurações.","The PC was slow (about {0} frames per second). You can turn it off in Settings.","El PC iba lento (unos {0} fotogramas por segundo). Puedes desactivarlo en Ajustes."],
  gpuOn:["Placa de vídeo: ligada","Graphics card: on","Tarjeta gráfica: activada"], gpuOff:["Placa de vídeo: desligada (renderização por software)","Graphics card: off (software rendering)","Tarjeta gráfica: desactivada (renderizado por software)"],
  fps:["Quadros por segundo","Frames per second","Fotogramas por segundo"], meas:["medindo…","measuring…","midiendo…"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[(typeof prefs !== "undefined" && prefs.lang) || "pt-BR"] || 0);
const x = (k, ...a) => { let s = (S[k] || [k])[li()]; a.forEach((v, i) => { s = s.replace("{" + i + "}", v); }); return s; };
let last = null, gpu = null, box = null, live = false, osMode = false;

const log = m => { try{ D.perf("log", m); }catch(e){} };
function sample(ms){        // conta quadros durante ms milissegundos e devolve o fps médio
  return new Promise(res => {
    let n = 0, t0 = 0;
    const tick = t => { if(!t0) t0 = t; n++; if(t - t0 >= ms) res(Math.round(n * 1000 / (t - t0))); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}
async function measure(ms){
  if(document.hidden) return null;
  const f = await sample(ms || 4000); last = f; if(box) paint(); return f;
}
async function info(){
  if(gpu) return gpu;
  try{ const r = await D.perf("gpu"); if(r && r.ok) gpu = r.data; }catch(e){}
  return gpu;
}
const line = () => (gpu ? (gpu.software ? x("gpuOff") : x("gpuOn")) : "") + (last != null ? " · " + last + " fps" : "");
function paint(){ if(box) box.textContent = (gpu ? (gpu.software ? "SW" : "GPU") + " · " : "") + (last == null ? x("meas") : last + " fps"); }
function toggle(){
  if(box){ box.remove(); box = null; live = false; return; }
  box = document.createElement("div"); box.id = "od-fps"; box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:2147483000;padding:4px 10px;border-radius:10px;background:#000c;color:#9ff0b8;font:600 13px ui-monospace,monospace;pointer-events:none";
  document.body.appendChild(box); live = true; paint();
  (async function loop(){ while(live){ await measure(1000); } })();
}
async function auto(){
  await info();
  if(gpu) log("render: " + (gpu.software ? "SOFTWARE" : "GPU") + " | " + (gpu.renderer || "?") + " | tentativa " + (gpu.attempt || "?") + " | args " + (gpu.args || ""));
  const a = await measure(5000); if(a == null) return;
  const b = await measure(5000); const f = b == null ? a : Math.min(a, b);
  log("fps: " + a + " e " + b + (typeof prefs !== "undefined" && prefs.lite ? " (modo leve ligado)" : ""));
  if(osMode && f < LOW && typeof prefs !== "undefined" && !prefs.lite && !prefs.perfAuto && window.ODLite){
    prefs.perfAuto = true; ODLite.set(true);
    try{ toast(x("tAuto"), x("tAutoP", f), "ok"); }catch(e){}
    log("Modo leve ligado automaticamente (fps " + f + ")");
    setTimeout(async () => { const c = await measure(5000); log("fps depois do Modo leve: " + c); }, 6000);
  }
}
document.addEventListener("keydown", e => { if(e.ctrlKey && e.altKey && !e.shiftKey && e.key.toLowerCase() === "f"){ e.preventDefault(); toggle(); } }, true);
window.ODPerf = {measure, info, line, toggle, fps:() => last, auto};
(async function(){
  try{ const r = await D.os("info"); osMode = !!(r && r.ok && r.data.osMode); }catch(e){}
  setTimeout(auto, +(window.OD_PERF_DELAY || 14000));
})();
})();
