/* ==========================================================================
   OnlineDesktop — shared/od-i18n.js
   Tradutor em tempo real para apps que nasceram só em português.
   O app continua com os textos originais (pt-BR); este arquivo troca, na tela, os textos
   que estiverem no dicionário quando o idioma do sistema é en ou es, e desfaz ao voltar para pt-BR.

   Uso (no app, depois do od-bridge.js):
     <script src="../../shared/od-i18n.js"></script>
     <script src="i18n.js"></script>        →  ODi18n.add({ "Texto em português": ["English", "Español"], "{0} itens": ["{0} items", "{0} elementos"] })
   {0}, {1}… no texto captura trechos variáveis (números, nomes).
   ODi18n.t("texto") traduz uma frase solta (alert/confirm/notificações).
   Em desenvolvimento: ODi18n.missing lista o que apareceu na tela sem tradução.
   ========================================================================== */
(function(){
"use strict";
const exact = new Map(), pats = [], ATTRS = ["title", "placeholder", "aria-label", "alt", "data-tip"];
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT", "SVG", "CANVAS"]);
const missing = new Set();
let cur = 0, busy = false, queued = false;
const norm = s => s.replace(/\s+/g, " ").trim();
const li = () => { let l = "pt-BR"; try{ l = window.__odlang || (window.OD && OD.lang && OD.lang()) || document.documentElement.lang || "pt-BR"; }catch(e){} l = String(l).toLowerCase(); return l.startsWith("en") ? 1 : l.startsWith("es") ? 2 : 0; };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function add(obj){
  for(const k in obj){
    const v = obj[k], key = norm(k);
    if(/\{\d+#?\}/.test(key)){
      const names = []; const src = key.split(/(\{\d+#?\})/).map(p => { const m = /^\{(\d+)(#?)\}$/.exec(p); if(m){ names.push(+m[1]); return m[2] ? "(\\d+)" : "(.+?)"; } return esc(p); }).join("");
      pats.push({re:new RegExp("^" + src + "$"), names, v});
    }else exact.set(key, v);
  }
  pats.sort((a, b) => b.re.source.length - a.re.source.length);
  schedule();
}
function tr(s, L){
  const n = norm(s); if(!n || L === 0) return null;
  const e = exact.get(n); if(e) return e[L - 1] || null;
  for(const p of pats){ const m = p.re.exec(n); if(m){ let o = p.v[L - 1]; if(!o) return null; p.names.forEach((nm, i) => { o = o.split("{" + nm + "}").join(trInner(m[i + 1], L)); }); return o; } }
  return null;
}
const trInner = (s, L) => tr(s, L) || s;
function t(s){ const L = li(), r = tr(String(s), L); return r == null ? s : r; }
/* ---------- aplicação no DOM ---------- */
const TX = new WeakMap(), AT = new WeakMap();   // nó -> {pt, out}
function doText(n, L){
  let rec = TX.get(n); const val = n.nodeValue;
  if(rec && val === rec.out){ if(L === 0){ n.nodeValue = rec.pt; TX.delete(n); return; } if(rec.L === L) return; }
  else rec = null;
  const pt = rec ? rec.pt : val; if(L === 0 || !/\S/.test(pt)) return;
  const r = tr(pt, L);
  if(r == null){ if(/[A-Za-zÀ-ÿ]{2,}/.test(pt)) missing.add(norm(pt)); return; }
  const out = /^\s*/.exec(pt)[0] + r + /\s*$/.exec(pt)[0];
  TX.set(n, {pt, out, L}); if(n.nodeValue !== out) n.nodeValue = out;
}
function doAttr(el, L){
  for(const a of ATTRS){
    if(!el.hasAttribute(a)) continue; const val = el.getAttribute(a); let m = AT.get(el); if(!m){ m = {}; AT.set(el, m); }
    let rec = m[a]; if(rec && val === rec.out){ if(L === 0){ el.setAttribute(a, rec.pt); delete m[a]; continue; } if(rec.L === L) continue; }
    else rec = null;
    const pt = rec ? rec.pt : val; if(L === 0) continue;
    const r = tr(pt, L); if(r == null){ if(/[A-Za-zÀ-ÿ]{2,}/.test(pt)) missing.add(norm(pt)); continue; }
    m[a] = {pt, out:r, L}; el.setAttribute(a, r);
  }
  if(el.tagName === "INPUT" && /^(button|submit|reset)$/.test(el.type) && el.value){ /* botões <input> */
    let m = AT.get(el) || {}; AT.set(el, m); let rec = m.value; const val = el.value;
    if(rec && val === rec.out){ if(L === 0){ el.value = rec.pt; delete m.value; } }
    else if(L){ const r = tr(val, L); if(r != null){ m.value = {pt:val, out:r, L}; el.value = r; } }
  }
}
function walk(root, L){
  if(!root) return;
  if(root.nodeType === 3){ if(!root.parentNode || !SKIP.has(root.parentNode.nodeName.toUpperCase())) doText(root, L); return; }
  if(root.nodeType !== 1 || SKIP.has(root.nodeName.toUpperCase()) || root.getAttribute("translate") === "no") return;
  doAttr(root, L);
  for(let c = root.firstChild; c; c = c.nextSibling) walk(c, L);
}
function run(full){
  if(busy) return; busy = true; const L = li();
  try{
    if(L !== cur){ cur = L; full = true; }
    if(full) walk(document.documentElement, L);
    else { const q = pend; pend = new Set(); q.forEach(n => { if(n.isConnected !== false) walk(n, L); }); }
    if(L === 0 || document.title){ const T = document.title, rec = TX.get(document); if(L === 0 && rec){ document.title = rec.pt; TX.delete(document); } else if(L && (!rec || T !== rec.out)){ const r = tr(T, L); if(r){ TX.set(document, {pt:T, out:r, L}); document.title = r; } } }
  }finally{ busy = false; queued = false; }
}
let pend = new Set(), full = true;
function schedule(f){ if(f) full = true; if(queued) return; queued = true; requestAnimationFrame(() => { const ff = full; full = false; queued = false; run(ff); }); }
const mo = new MutationObserver(ms => {
  if(busy) return;
  for(const m of ms){
    if(m.type === "characterData") pend.add(m.target);
    else if(m.type === "childList") m.addedNodes.forEach(n => pend.add(n));
    else if(m.type === "attributes") pend.add(m.target);
  }
  schedule();
});
function start(){
  mo.observe(document.documentElement, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:ATTRS.concat(["value"])});
  schedule(true);
  if(window.OD && OD.on){ OD.on("lang", () => schedule(true)); OD.on("prefs", () => { if(li() !== cur) schedule(true); }); }
  setInterval(() => { if(li() !== cur) schedule(true); }, 1500);   // rede de segurança
}
/* alert / confirm / prompt também */
["alert", "confirm", "prompt"].forEach(k => { const o = window[k]; if(typeof o === "function") window[k] = function(m, ...r){ return o.call(this, m == null ? m : t(String(m)), ...r); }; });
["fillText", "strokeText"].forEach(k => { try{ const P = CanvasRenderingContext2D.prototype, o = P[k]; P[k] = function(tx, ...r){ return o.call(this, typeof tx === "string" ? t(tx) : tx, ...r); }; }catch(e){} });
window.ODi18n = {add, t, locale:() => ["pt-BR", "en-US", "es-ES"][li()], missing, refresh:() => schedule(true), get lang(){ return li(); }};
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
