/* ==========================================================================
   OnlineDesktop — shared/pet-art.js
   O DESENHO do bichinho (SVG). Usado pelo bichinho do canto da tela (js/od-pet.js) e pelo app Casinha.
   Corpo macio + rosto só de olhos. Cada disco gera um bichinho diferente (cor, orelhas, formato).
   API: PetArt.create(host, {seed, accs}) → {el, set(expr), look(dx,dy), blink(), pose({sx,sy,rot,dy}), accs([...]), prop(name|null)}
        PetArt.look(seed) → traços do bichinho;  PetArt.EXPRS;  PetArt.ACCS;  PetArt.hash(str)
   ========================================================================== */
(function(){
"use strict";
const INK = "#1f1c30", NS = "http://www.w3.org/2000/svg";
const hash = s => { let h = 2166136261; s = String(s); for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PAL = [["#fbf7f0","#f2a8b8","#8f7be0"], ["#efe6ff","#f4a6c8","#7d6bd6"], ["#e2f5ec","#f5b5a4","#4fae85"], ["#ffe7dc","#f59a9a","#e07a5f"], ["#e4effc","#f7b0c0","#5b8fd9"], ["#fff3c9","#f5a07a","#d9a31f"], ["#f8e2ef","#f08fb0","#c45a8a"]];
const EARS = ["none", "round", "cat", "bunny", "nub"];
const NAMES = ["Mochi", "Pip", "Nuvem", "Bolinho", "Tofu", "Fumaça", "Lúmen", "Pudim", "Neve", "Brotinho", "Pão", "Miolo"];

function look(seed){
  const R = mb(hash("pet" + seed)), pal = PAL[Math.floor(R() * PAL.length)];
  return {body:pal[0], cheek:pal[1], accent:pal[2], ears:EARS[Math.floor(R() * EARS.length)], ratio:1.06 + R() * .26, tall:.92 + R() * .18, cheeks:R() < .72, name:NAMES[Math.floor(R() * NAMES.length)], blink:2.6 + R() * 3, feet:R() < .85};
}

/* ---- olhos: cada função devolve o SVG de UM olho (s = -1 esquerdo, +1 direito), centrado em 0,0 ---- */
const st = (w, extra) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra || ""}`;
const fl = `fill="${INK}"`;
const E = {
  neutral: s => `<ellipse rx="5.2" ry="6.6" ${fl} transform="rotate(${s * 7})"/>`,
  dot:     s => `<circle r="4.2" ${fl}/>`,
  blank:   s => `<rect x="-5" y="-5.5" width="10" height="11" rx="3.4" ${fl}/>`,
  happy:   s => `<path d="M-8 3.5 Q0 -7.5 8 3.5" ${st(3.4)}/>`,
  content: s => `<path d="M-8 -2.5 Q0 7.5 8 -2.5" ${st(3)}/>`,
  closed:  s => `<path d="M-8 2 L8 2" ${st(3)}/>`,
  surprised: s => `<rect x="-2.2" y="-8" width="4.4" height="16" rx="2.2" ${fl}/><path d="M-6.5 -13 Q0 -17.5 6.5 -13" ${st(2)}/>`,
  grumpy:  s => { const m = -s; return `<rect x="-5" y="-2" width="10" height="8" rx="1.6" ${fl}/><path d="M${-10 * m} -8.5 L${9 * m} -3.5" ${st(3.2)}/>`; },
  focus:   s => `<path d="M-6.4 0 A6.4 7 0 0 0 6.4 0 Z" ${fl}/><path d="M-8 0 L8 0" ${st(2.6)}/>`,
  tickle:  s => s < 0 ? `<path d="M-7 -7 L5 0 L-7 7" ${st(3.4)}/>` : `<path d="M7 -7 L-5 0 L7 7" ${st(3.4)}/>`,
  dead:    s => `<path d="M-6 -6 L6 6 M6 -6 L-6 6" ${st(3.4)}/>`,
  love:    s => `<path d="M0 6.5 C-9 0 -7 -7 -3 -6 C-1.5 -5.6 0 -4 0 -3 C0 -4 1.5 -5.6 3 -6 C7 -7 9 0 0 6.5Z" fill="#e84b7a"/>`,
  sparkle: s => `<path d="M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8Z" ${fl}/><circle cx="5" cy="-6" r="1.6" ${fl}/>`,
  sad:     s => { const m = -s; return `<ellipse rx="4.6" ry="5.6" ${fl}/><path d="M${-9 * m} -3 L${8 * m} -9" ${st(2.6)}/>`; },
  worry:   s => { const m = -s; return `<ellipse rx="4.8" ry="6" ${fl}/><path d="M${-8 * m} -10.5 L${7 * m} -13.5" ${st(2.4)}/>`; },
  wink:    s => s < 0 ? E.neutral(s) : E.happy(s),
  line:    s => `<path d="M-6 0 L6 0" ${st(3)}/>`
};
/* expressão = {e: olho, m: boca opcional, cheek: bochechas mais fortes, open: pisca?} */
const EX = {
  neutral:{e:"neutral",open:1}, dot:{e:"dot",open:1}, blank:{e:"blank",open:1}, happy:{e:"happy",cheek:1}, content:{e:"content",cheek:1},
  sleep:{e:"closed"}, surprised:{e:"surprised",open:1}, grumpy:{e:"grumpy"}, focus:{e:"focus"}, tickle:{e:"tickle",cheek:1,m:"giggle"},
  dead:{e:"dead"}, love:{e:"love",cheek:1}, sparkle:{e:"sparkle"}, sad:{e:"sad",open:1}, worry:{e:"worry",open:1}, wink:{e:"wink",cheek:1},
  yawn:{e:"closed",m:"yawn"}, eat:{e:"happy",cheek:1,m:"eat"}, bored:{e:"line"}
};
const MOUTH = {
  yawn:`<ellipse cx="0" cy="15" rx="5.4" ry="6.6" fill="#7a3550"/><ellipse cx="0" cy="18" rx="3" ry="2.4" fill="#e87d9a"/>`,
  giggle:`<path d="M-5 11 Q0 20 5 11 Z" fill="#7a3550"/>`,
  eat:`<ellipse cx="0" cy="14" rx="3.4" ry="2.6" fill="#7a3550"/>`
};

/* ---- acessórios (desenhados na cabeça, em coordenadas do viewBox 120x110) ---- */
const ACC = {
  sprout:  g => `<path d="M60 ${g.top + 3} Q58 ${g.top - 8} 62 ${g.top - 13}" ${st(2.2, 'stroke="#4e9e66"')}/><path d="M62 ${g.top - 12} q9 -8 15 -1 q-7 7 -15 1Z" fill="#6fc487"/><path d="M61 ${g.top - 9} q-9 -8 -15 -1 q7 7 15 1Z" fill="#5fb878"/>`,
  scarf:   g => `<path d="M${g.l + 6} ${g.cy + g.h * .2} Q60 ${g.cy + g.h * .42} ${g.r - 6} ${g.cy + g.h * .2} L${g.r - 7} ${g.cy + g.h * .33} Q60 ${g.cy + g.h * .52} ${g.l + 7} ${g.cy + g.h * .33}Z" fill="${g.accent}"/><path d="M${g.r - 22} ${g.cy + g.h * .32} l7 18 l9 -4 l-4 -15Z" fill="${g.accent}" opacity=".88"/>`,
  bow:     g => `<g transform="translate(${g.r - 14} ${g.top + 8}) rotate(14)"><path d="M0 0 L-12 -7 L-12 7Z M0 0 L12 -7 L12 7Z" fill="${g.cheek}"/><circle r="3.2" fill="${g.accent}"/></g>`,
  glasses: g => `<g ${st(2.2, 'stroke="#3a3350"')}><circle cx="${60 - g.ex}" cy="${g.ey}" r="10.5"/><circle cx="${60 + g.ex}" cy="${g.ey}" r="10.5"/><path d="M${60 - g.ex + 10.5} ${g.ey} L${60 + g.ex - 10.5} ${g.ey}"/></g>`,
  hat:     g => `<path d="M${60 - 22} ${g.top + 10} Q${60 - 20} ${g.top - 16} 60 ${g.top - 17} Q${60 + 20} ${g.top - 16} ${60 + 22} ${g.top + 10} Q60 ${g.top + 4} ${60 - 22} ${g.top + 10}Z" fill="${g.accent}"/><rect x="${60 - 24}" y="${g.top + 6}" width="48" height="6" rx="3" fill="#fff" opacity=".85"/><circle cx="60" cy="${g.top - 19}" r="4.2" fill="#fff"/>`,
  crown:   g => `<path d="M${60 - 17} ${g.top + 6} L${60 - 19} ${g.top - 10} L${60 - 8} ${g.top - 2} L60 ${g.top - 14} L${60 + 8} ${g.top - 2} L${60 + 19} ${g.top - 10} L${60 + 17} ${g.top + 6}Z" fill="#f6c945" stroke="#d9a31f" stroke-width="1.4" stroke-linejoin="round"/><circle cx="60" cy="${g.top - 14}" r="2.2" fill="#e84b7a"/>`
};
const PROP = {
  phones: g => `<path d="M${g.l + 4} ${g.cy - 2} Q${g.l + 2} ${g.top - 14} 60 ${g.top - 13} Q${g.r - 2} ${g.top - 14} ${g.r - 4} ${g.cy - 2}" ${st(4, 'stroke="#3a3350"')}/><rect x="${g.l - 3}" y="${g.cy - 9}" width="11" height="19" rx="5" fill="${g.accent}"/><rect x="${g.r - 8}" y="${g.cy - 9}" width="11" height="19" rx="5" fill="${g.accent}"/>`,
  corn: g => `<g transform="translate(${60 + 6} ${g.cy + g.h * .2})"><circle cx="-5" cy="-5" r="5" fill="#fff6d8"/><circle cx="4" cy="-7" r="5.4" fill="#fff0b8"/><circle cx="10" cy="-3" r="4.6" fill="#fff6d8"/><circle cx="0" cy="-9" r="4.4" fill="#fffbe9"/><path d="M-11 -2 L11 -2 L8 18 L-8 18Z" fill="#e4524a"/><path d="M-5 -2 L-3 18 M1 -2 L1 18 M6 -2 L4 18" stroke="#fff" stroke-width="2" opacity=".85"/></g>`,
  flower: g => `<g transform="translate(${g.l - 2} ${g.cy + g.h * .28})"><path d="M0 0 L0 -17" ${st(2.2, 'stroke="#4e9e66"')}/><g transform="translate(0 -20)"><circle cx="0" cy="-5" r="4" fill="#ff9fc4"/><circle cx="5" cy="-1.5" r="4" fill="#ffb7d3"/><circle cx="3" cy="4" r="4" fill="#ff9fc4"/><circle cx="-3" cy="4" r="4" fill="#ffb7d3"/><circle cx="-5" cy="-1.5" r="4" fill="#ff9fc4"/><circle r="3" fill="#ffd966"/></g></g>`,
  specs: g => ACC.glasses(g)
};

function mk(tag, attrs, parent){ const e = document.createElementNS(NS, tag); for(const k in attrs || {}) e.setAttribute(k, attrs[k]); if(parent) parent.appendChild(e); return e; }
function squircle(cx, cy, a, b, p){ const pts = []; for(let i = 0; i < 64; i++){ const t = i / 64 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); pts.push([cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), cy + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)]); } return "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z"; }

function create(host, o){
  o = o || {}; const L = look(o.seed || "x");
  const svg = mk("svg", {viewBox:"0 0 120 112", width:"100%", height:"100%", role:"img", "aria-label":o.label || "Bichinho"});
  svg.style.overflow = "visible"; svg.style.display = "block";
  const cx = 60, cy = 64, a = 31 * L.ratio, b = 27 * L.tall, top = cy - b, g = {l:cx - a, r:cx + a, top, cy, h:b * 2, ex:Math.round(a * .36), ey:cy - 2, accent:L.accent, cheek:L.cheek};
  const feet = mk("g", {}, svg);
  if(L.feet){ mk("ellipse", {cx:cx - a * .45, cy:cy + b + 1, rx:8.5, ry:4.6, fill:L.body, stroke:"rgba(0,0,0,.12)", "stroke-width":1}, feet); mk("ellipse", {cx:cx + a * .45, cy:cy + b + 1, rx:8.5, ry:4.6, fill:L.body, stroke:"rgba(0,0,0,.12)", "stroke-width":1}, feet); }
  const body = mk("g", {}, svg); body.style.transformOrigin = "60px " + (cy + b) + "px";
  // orelhas (atrás do corpo)
  const ear = (x, rot, kind) => { const e = mk("g", {transform:`translate(${x} ${top + 6}) rotate(${rot})`}, body);
    if(kind === "round") mk("circle", {cx:0, cy:-3, r:9, fill:L.body, stroke:"rgba(0,0,0,.10)"}, e), mk("circle", {cx:0, cy:-3, r:4.6, fill:L.cheek, opacity:.55}, e);
    if(kind === "cat") mk("path", {d:"M-9 4 L-6 -15 L8 2Z", fill:L.body, stroke:"rgba(0,0,0,.10)", "stroke-linejoin":"round"}, e), mk("path", {d:"M-5 0 L-4 -9 L3 0Z", fill:L.cheek, opacity:.55}, e);
    if(kind === "bunny") mk("ellipse", {cx:0, cy:-14, rx:6, ry:17, fill:L.body, stroke:"rgba(0,0,0,.10)"}, e), mk("ellipse", {cx:0, cy:-13, rx:2.8, ry:11, fill:L.cheek, opacity:.5}, e);
    if(kind === "nub"){ mk("path", {d:"M0 2 L0 -10", stroke:"rgba(0,0,0,.25)", "stroke-width":2, "stroke-linecap":"round"}, e); mk("circle", {cx:0, cy:-13, r:4, fill:L.accent}, e); } };
  if(L.ears === "nub") ear(cx, 0, "nub"); else if(L.ears !== "none"){ ear(cx - a * .6, L.ears === "bunny" ? -10 : -14, L.ears); ear(cx + a * .6, L.ears === "bunny" ? 10 : 14, L.ears); }
  const defs = mk("defs", {}, svg), gid = "pg" + Math.floor(Math.random() * 1e6);
  const rg = mk("radialGradient", {id:gid, cx:".35", cy:".25", r:"1"}, defs); mk("stop", {offset:0, "stop-color":"#fff"}, rg); mk("stop", {offset:.45, "stop-color":L.body}, rg); mk("stop", {offset:1, "stop-color":L.body}, rg);
  mk("path", {d:squircle(cx, cy, a, b, 2.7), fill:L.body, stroke:"rgba(40,30,70,.14)", "stroke-width":1.4}, body);
  mk("path", {d:squircle(cx, cy, a, b, 2.7), fill:`url(#${gid})`, opacity:.8}, body);
  mk("ellipse", {cx:cx, cy:cy + b * .62, rx:a * .8, ry:b * .3, fill:"rgba(60,40,110,.07)"}, body);
  mk("ellipse", {cx:cx - a * .5, cy:cy - b * .5, rx:a * .22, ry:b * .12, fill:"#fff", opacity:.55, transform:`rotate(-18 ${cx - a * .5} ${cy - b * .5})`}, body);
  const face = mk("g", {transform:`translate(${cx} ${cy + 2})`}, body);
  const cheeks = mk("g", {}, face);
  if(L.cheeks){ mk("ellipse", {cx:-g.ex - 8, cy:9, rx:6.4, ry:4, fill:L.cheek}, cheeks); mk("ellipse", {cx:g.ex + 8, cy:9, rx:6.4, ry:4, fill:L.cheek}, cheeks); cheeks.setAttribute("opacity", ".34"); }
  const eyeL = mk("g", {transform:`translate(${-g.ex} 0)`}, face), eyeR = mk("g", {transform:`translate(${g.ex} 0)`}, face);
  const eL = mk("g", {}, eyeL), eR = mk("g", {}, eyeR), mouth = mk("g", {}, face);
  const accG = mk("g", {}, body), propG = mk("g", {}, body);
  host.appendChild(svg);

  const api = {el:svg, L, expr:"neutral", _look:[0, 0], _acc:[], _prop:null};
  function eyes(){
    const x = EX[api.expr] || EX.neutral;
    eL.innerHTML = E[x.e](-1); eR.innerHTML = E[x.e](1);
    mouth.innerHTML = x.m ? MOUTH[x.m] : "";
    cheeks.setAttribute("opacity", x.cheek ? ".75" : L.cheeks ? ".34" : "0");
    const k = x.open ? 1 : .35, ox = api._look[0] * k, oy = api._look[1] * k;
    eyeL.setAttribute("transform", `translate(${-g.ex + ox} ${oy})`); eyeR.setAttribute("transform", `translate(${g.ex + ox} ${oy})`);
  }
  api.set = name => { if(!EX[name]) name = "neutral"; if(api.expr === name) return; api.expr = name; eyes(); };
  api.look = (dx, dy) => { api._look = [dx, dy]; const x = EX[api.expr] || EX.neutral, k = x.open ? 1 : .35; eyeL.setAttribute("transform", `translate(${-g.ex + dx * k} ${dy * k})`); eyeR.setAttribute("transform", `translate(${g.ex + dx * k} ${dy * k})`); };
  api.blink = () => { const x = EX[api.expr]; if(!x || !x.open) return; [eL, eR].forEach(e => { e.style.transformBox = "fill-box"; e.style.transformOrigin = "center"; e.style.transition = "transform .06s"; e.style.transform = "scaleY(.1)"; setTimeout(() => { e.style.transform = "scaleY(1)"; }, 110); }); };
  api.pose = p => { body.style.transform = `translate(0px,${p.dy || 0}px) rotate(${p.rot || 0}deg) scale(${p.sx || 1},${p.sy || 1})`; const f = p.feet; if(f != null) feet.setAttribute("transform", `translate(0 ${-f})`); };
  api.feet = (l, r) => { const [a1, a2] = feet.children; if(a1){ a1.setAttribute("transform", `translate(0 ${-l})`); a2.setAttribute("transform", `translate(0 ${-r})`); } };
  api.accs = list => { api._acc = list || []; accG.innerHTML = api._acc.map(n => ACC[n] ? ACC[n](g) : "").join(""); };
  api.prop = n => { api._prop = n; propG.innerHTML = n && PROP[n] ? PROP[n](g) : ""; };
  api.accs(o.accs || []); eyes();
  return api;
}
window.PetArt = {create, look, hash, mb, EXPRS:Object.keys(EX), ACCS:Object.keys(ACC), NAMES, PAL};
})();
