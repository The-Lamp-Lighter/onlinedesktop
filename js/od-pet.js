/* ==========================================================================
   OnlineDesktop — js/od-pet.js
   O BICHINHO. Um companheiro de olhos expressivos que vive no canto da tela, reage ao que você faz no
   sistema e tem uma casinha (apps/pet). Não tem barras para encher nem punição: se você some, ele cochila.
   Tudo fica no .odisk (chave "pet:v1"). O desenho vem de shared/pet-art.js.
   API: window.ODPet = {data, save, open, show, hide, setHome, say, react, items, name, hello, ...}
   ========================================================================== */
(function(){
"use strict";
const KEY = "pet:v1";
const LANG = () => (typeof prefs !== "undefined" && prefs.lang) || "pt-BR";
const L3 = (a, b, c) => [a, b, c][({"pt-BR":0, en:1, es:2}[LANG()] || 0)];
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], cl = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- presentinhos que ele acha ---------- */
const ITEMS = [
  ["🍃", "Folha dourada", "Golden leaf", "Hoja dorada"], ["🌸", "Pétala rosa", "Pink petal", "Pétalo rosa"], ["🐚", "Concha", "Seashell", "Concha"], ["⭐", "Estrelinha", "Little star", "Estrellita"],
  ["🍄", "Cogumelo", "Mushroom", "Hongo"], ["🔔", "Sininho", "Tiny bell", "Campanita"], ["🧩", "Peça perdida", "Lost puzzle piece", "Pieza perdida"], ["🪙", "Moeda velha", "Old coin", "Moneda vieja"],
  ["🌰", "Castanha", "Chestnut", "Castaña"], ["🪶", "Pena", "Feather", "Pluma"], ["🧶", "Novelo", "Yarn ball", "Ovillo"], ["🎈", "Balão", "Balloon", "Globo"],
  ["💎", "Cristal", "Crystal", "Cristal"], ["🍀", "Trevo", "Clover", "Trébol"], ["🌙", "Lasca de lua", "Moon chip", "Trozo de luna"], ["🪁", "Pipa", "Kite", "Cometa"],
  ["🍓", "Morango", "Strawberry", "Fresa"], ["🎐", "Sino de vento", "Wind chime", "Campana de viento"], ["📻", "Rádio de brinquedo", "Toy radio", "Radio de juguete"], ["🕯️", "Vela", "Candle", "Vela"],
  ["🪸", "Coral", "Coral", "Coral"], ["🦋", "Borboleta", "Butterfly", "Mariposa"], ["🎞️", "Fita de filme", "Film strip", "Cinta de película"], ["🧸", "Ursinho", "Teddy", "Osito"]
];
const ACC_UNLOCK = {sprout:0, scarf:3, bow:7, glasses:14, hat:21, crown:40};   // dias juntos

/* ---------- dados ---------- */
const DEF = () => ({v:1, name:"", seed:Math.random().toString(36).slice(2, 10), born:"", on:true, sound:true, act:1, size:1, room:null, x:null, days:{}, dreams:{}, gifts:[], acc:{worn:["sprout"]}, mood:{e:.75, a:.4, c:.5}, firsts:{}, last:""});
let D = null, dirty = 0, saveT = 0;
function load(){ try{ const j = ODStore.getItem(KEY); D = j ? Object.assign(DEF(), JSON.parse(j)) : DEF(); }catch(e){ D = DEF(); } if(!D.name) D.name = PetArt.look(D.seed).name; }
function save(now){ dirty = 1; if(now){ flush(); return; } clearTimeout(saveT); saveT = setTimeout(flush, 1800); }
function flush(){ if(!dirty || !D) return; dirty = 0; try{ ODStore.setItem(KEY, JSON.stringify(D)); }catch(e){} }
const day = (d) => { d = d || today(); return D.days[d] || (D.days[d] = {mins:0, pet:0, naps:0, radio:{}, apps:{}, gifts:0}); };
const bondDays = () => Math.max(1, Object.keys(D.days).length);   // dias em que você abriu o sistema com ele
const unlocked = () => Object.keys(ACC_UNLOCK).filter(a => bondDays() >= ACC_UNLOCK[a]);

/* ---------- estado do bichinho na tela ---------- */
let art = null, root = null, bub = null, bubT = 0, ready = false, W = 96, H = 90;
const P = {x:0, y:0, vx:0, vy:0, mode:"idle", t:0, dir:1, face:"neutral", faceT:0, base:"neutral", tx:0, home:false, drag:null, ground:true, reason:"", hold:0, clicks:[], gift:null, prop:null, propT:0, hidden:false, lookX:0, lookY:0, wakeT:0};
const SP = {sx:{v:1, vel:0, tg:1}, sy:{v:1, vel:0, tg:1}, rot:{v:0, vel:0, tg:0}};
let mx = innerWidth / 2, my = innerHeight / 2, lastIn = Date.now(), lastT = 0, raf = 0, blinkT = 0, nextBlink = 3, walkPh = 0, danceLv = 0, scale = 1, radioOn = false, immersed = false, locked = false;
const lite = () => (typeof ODLite !== "undefined" && ODLite.on && ODLite.on()) || (typeof prefs !== "undefined" && prefs.rm) || matchMedia("(prefers-reduced-motion: reduce)").matches;
const quiet = () => (typeof prefs !== "undefined" && prefs.dnd);

/* ---------- sons (sintetizados, baixinhos) ---------- */
let ac = null;
function snd(kind){
  if(!D || !D.sound || quiet() || (typeof prefs !== "undefined" && prefs.sound === false)) return;
  try{
    if(!ac){ const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return; ac = new AC(); }
    if(ac.state === "suspended") ac.resume();
    const t0 = ac.currentTime + .01, out = ac.createGain(); out.gain.value = .07; out.connect(ac.destination);
    const tone = (type, f1, f2, t, d, g) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t0 + t); o.frequency.exponentialRampToValueAtTime(f2, t0 + t + d); e.gain.setValueAtTime(0, t0 + t); e.gain.linearRampToValueAtTime(g, t0 + t + .012); e.gain.exponentialRampToValueAtTime(.001, t0 + t + d); o.connect(e); e.connect(out); o.start(t0 + t); o.stop(t0 + t + d + .05); };
    const S = {
      happy:() => { tone("sine", 620, 900, 0, .11, 1); tone("sine", 800, 1100, .1, .13, .9); },
      poke:() => tone("triangle", 900, 1400, 0, .06, .8),
      hm:() => tone("sine", 240, 200, 0, .16, .9),
      giggle:() => { for(let i = 0; i < 5; i++) tone("sine", 700 + (i % 2) * 220, 760 + (i % 2) * 240, i * .07, .05, .7); },
      grumpy:() => { tone("sawtooth", 260, 150, 0, .22, .35); },
      yawn:() => { tone("sine", 480, 190, 0, .7, .6); },
      wake:() => { tone("sine", 330, 520, 0, .14, .9); },
      sad:() => tone("sine", 520, 300, 0, .32, .8),
      hello:() => { tone("sine", 520, 540, 0, .1, .9); tone("sine", 660, 680, .11, .1, .9); tone("sine", 780, 800, .22, .18, .9); },
      oh:() => tone("sine", 500, 760, 0, .12, .8),
      gift:() => { tone("triangle", 880, 900, 0, .08, .8); tone("triangle", 1180, 1200, .08, .14, .8); },
      hum:() => { tone("sine", 392, 392, 0, .18, .6); tone("sine", 440, 440, .2, .18, .6); tone("sine", 523, 523, .4, .26, .6); }
    };
    (S[kind] || S.hm)();
  }catch(e){}
}

/* ---------- balãozinho de ícone ---------- */
function bubble(ic, ms, keep){
  if(!bub) return; bub.textContent = ic; bub.classList.add("on"); bub.classList.remove("pop"); void bub.offsetWidth; bub.classList.add("pop");
  clearTimeout(bubT); if(!keep) bubT = setTimeout(() => bub.classList.remove("on"), ms || 1500);
}

/* ---------- rosto ---------- */
function face(name, ms){ P.face = name; P.faceT = ms ? performance.now() + ms : 0; art.set(name); }
function baseFace(){ return P.mode === "sleep" ? "sleep" : P.mode === "dance" ? "content" : P.mode === "sit" ? "content" : "neutral"; }
function react(name, ms, icon, sound){ if(!ready || P.mode === "sleep") return; face(name, ms || 1800); if(icon) bubble(icon, ms || 1800); if(sound) snd(sound); }

/* ---------- modos ---------- */
function setMode(m, o){ o = o || {}; P.mode = m; P.t = performance.now() + (o.dur || 0); P.reason = o.reason || ""; if(!P.faceT || performance.now() > P.faceT) face(baseFace()); if(m === "sleep") bubble("💤", 0, true); else if(bub && bub.textContent === "💤") bub.classList.remove("on"); }
const exW = () => W * (scale - 1) / 2;   // sobra visual de cada lado quando ele está maior/menor
const gscale = () => (1 + Math.min(.15, bondDays() * .0025)) * cl(+(D && D.size) || 1, .6, 2);
const homeX = () => innerWidth - W - exW() - 110;   // longe do atalho do Terminal (canto direito)
const floorY = x => { // altura do chão (topo do bichinho) — chão da tela ou cima do mini rádio
  let g = innerHeight - H - 6; const m = document.getElementById("radio-mini");
  if(m){ const r = m.getBoundingClientRect(), cx = x + W / 2; if(cx > r.left + 12 && cx < r.right - 12 && P.y + H <= r.top + 20) g = Math.min(g, r.top - H + 14); }
  return g;
};
function pickNext(){
  if(P.home || locked || immersed) return;
  const act = D.act, e = D.mood.e, hr = new Date().getHours();
  if(act === 0 && Math.random() < .6){ setMode("sit", {dur:rnd(5000, 9000)}); return; }
  const opts = [["wander", act === 0 ? .1 : .34], ["sit", .2], ["look", .18], ["yawn", e < .55 ? .16 : .03], ["peek", act ? .06 : 0], ["hop", act === 2 ? .12 : .03], ["hum", .05], ["nap", e < .3 ? .6 : (hr >= 23 || hr < 5 ? .12 : .01)]];
  let r = Math.random() * opts.reduce((a, o) => a + o[1], 0), k = "sit"; for(const o of opts){ if((r -= o[1]) <= 0){ k = o[0]; break; } }
  if(k === "wander"){ P.tx = cl(rnd(100, innerWidth - W - 90), 90 + exW(), Math.max(100, innerWidth - W - exW() - 80)); P.dir = P.tx > P.x ? 1 : -1; setMode("walk"); }
  else if(k === "sit") setMode("sit", {dur:rnd(5000, 11000)});
  else if(k === "look"){ setMode("idle", {dur:rnd(3500, 6500)}); P.lookAround = performance.now() + 3200; if(Math.random() < .4) bubble("❓", 1200); }
  else if(k === "yawn"){ setMode("idle", {dur:2400}); face("yawn", 2300); snd("yawn"); D.mood.e = cl(D.mood.e - .02, 0, 1); }
  else if(k === "peek") peek();
  else if(k === "hop"){ hop(); setMode("idle", {dur:3000}); }
  else if(k === "hum"){ setMode("sit", {dur:3200}); bubble("♪", 2600); snd("hum"); face("content", 2800); }
  else if(k === "nap"){ nap("energy"); }
  else setMode("idle", {dur:rnd(3000, 6000)});
}
function hop(h){ if(!P.ground) return; P.vy = -(h || 360); P.ground = false; P.hopUntil = performance.now() + 200; SP.sy.tg = 1.14; SP.sx.tg = .9; }
function peek(){ const left = Math.random() < .5; P.peek = {left, phase:0, t0:performance.now()}; P.dir = left ? 1 : -1; setMode("peek", {dur:6500}); face("dot", 6000); }
function nap(reason){ day().naps++; setMode("sleep", {dur:rnd(22000, 40000), reason:""}); P.napReason = reason; save(); }
function wake(){
  if(P.mode !== "sleep") return; setMode("idle", {dur:rnd(2000, 4000)}); face("yawn", 1100); snd("wake"); D.mood.e = cl(D.mood.e + .25, 0, 1);
}

/* ---------- física e loop ---------- */
function springs(dt){ for(const k in SP){ const s = SP[k]; s.vel += (s.tg - s.v) * 120 * dt; s.vel *= Math.exp(-9 * dt); s.v += s.vel * dt; } }
function frame(ts){
  raf = 0; if(!ready || !root) return;
  const dt = Math.min(.06, (ts - lastT) / 1000 || .016); lastT = ts;
  const now = performance.now(), L = lite();
  if(P.hidden || document.hidden){ schedule(); return; }
  springs(dt);
  // cara temporária expira
  if(P.faceT && now > P.faceT){ P.faceT = 0; face(baseFace()); }
  // piscar
  blinkT += dt; if(blinkT > nextBlink && P.mode !== "sleep"){ blinkT = 0; nextBlink = art.L.blink * rnd(.7, 1.4); art.blink(); }
  // olhar o cursor
  let lx = 0, ly = 0;
  if(P.mode !== "sleep"){ const cx = P.x + W / 2, cy = P.y + H / 2, dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1, k = cl(d / 220, 0, 1); lx = dx / d * 3.6 * k; ly = dy / d * 3 * k;
    if(P.lookAround && now < P.lookAround){ lx = Math.sin(now / 700) * 3.4; ly = Math.cos(now / 900) * 1; } }
  P.lookX += (lx - P.lookX) * Math.min(1, dt * 8); P.lookY += (ly - P.lookY) * Math.min(1, dt * 8); art.look(P.lookX, P.lookY);
  // respirar
  const br = Math.sin(now / (P.mode === "sleep" ? 1100 : 760)) * (P.mode === "sleep" ? .018 : .012);
  let sxT = 1, syT = 1, rotT = 0, dyp = 0, fl = 0, fr = 0;
  if(P.mode === "sit" || P.mode === "sleep") syT = P.mode === "sleep" ? .9 : .95;
  if(now > (P.hopUntil || 0) && !P.drag && P.ground && P.mode !== "dance"){ SP.sy.tg = syT; SP.sx.tg = sxT; }

  // por modo
  if(P.drag){ const tx = mx - P.drag.dx, ty = my - P.drag.dy; P.vx = (tx - P.x) / Math.max(dt, .008); P.vy = (ty - P.y) / Math.max(dt, .008); P.x = tx; P.y = ty; SP.rot.tg = cl(P.vx / 60, -22, 22); SP.sy.tg = 1.08; SP.sx.tg = .94; if(P.face !== "surprised" && !P.faceT) face("surprised"); fl = 4; fr = 5; }
  else if(!P.ground){ P.vy += 1500 * dt; P.y += P.vy * dt; P.x += P.vx * dt * .5; P.vx *= .98; const g = floorY(P.x); SP.rot.tg = cl(P.vx / 90, -14, 14);
    if(P.y >= g && P.vy > 0){ const hit = P.vy; P.y = g; P.vy = 0; P.vx = 0; P.ground = true; SP.sy.v = cl(1 - hit / 1800, .62, .95); SP.sx.v = cl(1 + hit / 1500, 1.05, 1.32); SP.rot.tg = 0;
      if(hit > 900){ face("dead", 900); snd("poke"); setTimeout(() => { react("sparkle", 900, "✨"); }, 950); } else if(hit > 250) face("worry", 700); setMode("idle", {dur:2500}); } }
  else {
    { const g0 = floorY(P.x); if(g0 > P.y + 3 && P.mode !== "peek"){ P.ground = false; P.vy = 0; } else P.y = g0; }   // rente ao chão/plataforma; se o chão sumiu, cai
    if(P.mode === "walk"){ const sp = (D.act === 2 ? 70 : 42) * (P.hurry ? 1.6 : 1), d = P.tx - P.x; if(Math.abs(d) < 3 || L){ setMode("idle", {dur:rnd(2500, 6000)}); } else { P.x += Math.sign(d) * sp * dt; P.dir = Math.sign(d); walkPh += dt * sp * .22; fl = Math.max(0, Math.sin(walkPh)) * 5; fr = Math.max(0, -Math.sin(walkPh)) * 5; rotT = Math.sin(walkPh) * 4 * P.dir; dyp = -Math.abs(Math.sin(walkPh)) * 2; if(P.x > floorEdgeCheck()){} } }
    else if(P.mode === "peek" && P.peek){ const pk = P.peek, e = (now - pk.t0) / 1000, vis = e < .9 ? e / .9 : e < 4.6 ? 1 : cl(1 - (e - 4.6) / .9, 0, 1), hidden = W * .62, side = pk.left ? -1 : 1;
      P.x = pk.left ? -hidden + hidden * vis * .95 : innerWidth - W + hidden - hidden * vis * .95; rotT = side * (-14) * (1 - vis * .4); if(e > 5.6){ P.peek = null; if(P.x < 0) P.x = 4; setMode("idle", {dur:1500}); } else if(e > 1.4 && e < 4) P.lookAround = now + 500; }
    else if(P.mode === "dance"){ const lv = (window.ODRadio && ODRadio.levels) ? ODRadio.levels(4) : [0, 0, 0, 0]; danceLv += (lv[0] * .6 + lv[1] * .4 - danceLv) * Math.min(1, dt * 12);
      syT = 1 - danceLv * .14; sxT = 1 + danceLv * .07; rotT = Math.sin(now / 420) * (3 + danceLv * 9); dyp = -danceLv * 5; SP.sy.tg = syT; SP.sx.tg = sxT; fl = Math.max(0, Math.sin(now / 210)) * 3; fr = Math.max(0, -Math.sin(now / 210)) * 3; }
    else if(P.mode === "tickle"){ rotT = Math.sin(now / 55) * 9; dyp = -Math.abs(Math.sin(now / 80)) * 3; }
    else if(P.mode === "away"){ rotT = 0; }
    if(P.mode === "idle" || P.mode === "sit" || P.mode === "sleep" || P.mode === "dance") SP.rot.tg = rotT; else SP.rot.tg = rotT;
    if(P.mode === "sleep") rotT = Math.sin(now / 1400) * 1.5, SP.rot.tg = rotT;
    // fim do tempo de cada modo
    if(P.t && now > P.t && (P.mode === "idle" || P.mode === "sit")) pickNext();
    if(P.mode === "sleep" && P.t && now > P.t && !P.reason) wake();
  }
  // cócegas nunca ficam presas (ponteiro perdido, troca de tela…)
  if(P.mode === "tickle" && (!P.down || now - (P.tickleAt || 0) > 6000)){ P.tickling = false; P.down = null; setMode("idle", {dur:2000}); face("content", 900); bubble("", 1); }
  // soneca por ociosidade
  if(P.mode !== "sleep" && !P.drag && !P.home && !locked && now - lastIn > 120000 && !radioOn){ nap("idle"); }
  // prender dentro da tela
  if(P.mode !== "peek" && !P.drag) P.x = cl(P.x, -4 + exW(), innerWidth - W - exW() + 4);
  // aplicar
  const scx = SP.sx.v * (1 + br * .5), scy = SP.sy.v * (1 - br);
  art.pose({sx:scx * (P.dir < 0 ? 1 : 1), sy:scy, rot:SP.rot.v, dy:dyp});
  art.feet(fl, fr);
  root.style.transform = `translate3d(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px,0) scale(${scale})`;
  if(P.prop && P.propT && now > P.propT){ P.prop = null; P.propT = 0; art.prop(radioOn && P.mode === "dance" ? "phones" : null); }
  schedule();
}
function floorEdgeCheck(){ return innerWidth; }
function schedule(){ if(raf || !ready) return; if(lite() || document.hidden){ raf = setTimeout(() => { raf = 0; frame(performance.now()); }, document.hidden ? 1000 : 120); } else raf = requestAnimationFrame(frame); }

/* ---------- interação ---------- */
function onDown(e){
  if(e.button > 0) return; e.preventDefault(); lastIn = Date.now();
  const r = root.getBoundingClientRect(); P.down = {x:e.clientX, y:e.clientY, t:performance.now(), moved:false, dx:e.clientX - P.x, dy:e.clientY - P.y};
  try{ art.el.setPointerCapture(e.pointerId); }catch(_){}
  clearTimeout(P.holdT); P.holdT = setTimeout(() => { if(P.down && !P.down.moved && !P.drag){ P.tickling = true; P.tickleAt = performance.now(); setMode("tickle"); face("tickle", 0); snd("giggle"); bubble("😆", 0, true); D.mood.a = cl(D.mood.a + .05, 0, 1); } }, 650);
}
function onMove(e){
  mx = e.clientX; my = e.clientY; lastIn = Date.now();
  if(!P.down) return;
  if(!P.drag && Math.hypot(e.clientX - P.down.x, e.clientY - P.down.y) > 6){ P.down.moved = true; clearTimeout(P.holdT); if(P.tickling){ P.tickling = false; } if(P.mode === "sleep") wake(); P.drag = {dx:P.down.dx, dy:P.down.dy}; P.ground = false; setMode("idle"); bubble("", 1); P.peek = null; }
}
function onUp(e){
  clearTimeout(P.holdT); const d = P.down; P.down = null; if(!d) return;
  try{ art.el.releasePointerCapture(e.pointerId); }catch(_){}
  if(P.drag){ P.drag = null; P.ground = false; P.vx = cl(P.vx * .25, -500, 500); P.vy = cl(P.vy * .25, -600, 400); face("surprised", 700); return; }
  if(P.tickling){ P.tickling = false; setMode("idle", {dur:2500}); face("content", 1200); bubble("", 1); return; }
  if(performance.now() - d.t > 600) return;
  pet();
}
function pet(){
  if(P.mode === "sleep"){ if(P.reason) return; wake(); return; }
  const now = Date.now(); P.clicks = P.clicks.filter(t => now - t < 2600); P.clicks.push(now); day().pet++; save();
  if(P.gift){ collect(); return; }
  if(P.pendingDream){ P.pendingDream = false; open(); return; }
  if(P.clicks.length >= 5){ face("grumpy", 2400); bubble("💢", 2000); snd("grumpy"); P.dir = -P.dir; D.mood.a = cl(D.mood.a - .02, 0, 1); P.clicks = []; return; }
  face(Math.random() < .25 ? "love" : "happy", 1500); bubble(pick(["❤", "✨", "♪", "💕"]), 1400); snd(Math.random() < .5 ? "happy" : "poke"); hop(190); D.mood.a = cl(D.mood.a + .03, 0, 1);
  if(P.mode !== "dance") setMode("idle", {dur:3500});
}

/* ---------- presentinhos ---------- */
function maybeGift(){
  if(P.gift || !D.on || P.home || locked) return; const d = day();
  if(d.gifts >= 2 || P.mode === "sleep" || Math.random() > .12) return;
  const have = new Set(D.gifts.map(g => g.i)), pool = ITEMS.map((_, i) => i).filter(i => !have.has(i)), i = pick(pool.length ? pool : ITEMS.map((_, i) => i));
  P.gift = {i, at:Date.now()}; d.gifts++; face("sparkle", 2500); bubble(ITEMS[i][0], 0, true); snd("gift"); hop(200); save();
  setTimeout(() => { if(P.gift && P.gift.i === i) collect(true); }, 150000);
}
function collect(auto){
  if(!P.gift) return; const g = P.gift; P.gift = null; D.gifts.push({i:g.i, d:today()}); save();
  if(!auto){ face("love", 1600); snd("happy"); bubble("🎁", 1500); hop(230); } else bubble("", 1);
  try{ if(typeof addNotice === "function" && !quiet()){ P.ownNotice = true; addNotice({title:"🎁 " + D.name, text:L3("Achou: ", "Found: ", "Encontró: ") + ITEMS[g.i][0] + " " + ITEMS[g.i][1 + ({"pt-BR":0, en:1, es:2}[LANG()] || 0)], kind:"info", app:"pet"}); P.ownNotice = false; } }catch(e){ P.ownNotice = false; }
}

/* ---------- sonhos (só os dados; a Casinha pinta) ---------- */
function dreamOfYesterday(){
  const ds = Object.keys(D.days).sort(), prev = ds.filter(k => k < today()).pop(), y = prev ? D.days[prev] : null;
  const top = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]);
  const R = PetArt.mb(PetArt.hash(D.seed + today()));
  return {d:today(), s:Math.floor(R() * 1e9), a:Math.floor(R() * 8), b:Math.floor(R() * 8), c:Math.floor(R() * 8), r:y ? top(y.radio) : [], p:y ? Math.min(6, Math.floor(y.pet / 3)) : 0, n:y ? Math.min(3, y.naps) : 0, ap:y ? top(y.apps) : [], g:y ? y.gifts : 0};
}
function morning(){
  const t = today(); if(D.last === t) return; const first = !D.born;
  D.last = t; day();
  if(!first){ D.dreams[t] = dreamOfYesterday(); P.pendingDream = true; setTimeout(() => { if(!locked) { bubble("💭", 7000); face("content", 3000); snd("hm"); } }, 4000); }
  // poda: guarda os últimos 150 dias
  const ds = Object.keys(D.days).sort(); while(ds.length > 150) delete D.days[ds.shift()];
  const dk = Object.keys(D.dreams).sort(); while(dk.length > 90) delete D.dreams[dk.shift()];
  save();
}

/* ---------- ligações com o sistema ---------- */
function wrap(n, fn){ const o = window[n]; if(typeof o !== "function") return; window[n] = function(){ const r = o.apply(this, arguments); try{ fn.apply(null, arguments); }catch(e){} return r; }; }
const APP_REACT = {
  terminal:["specs", "focus", "⌨️"], "cine-atlas":["corn", "happy", "🍿"], jardim:["flower", "content", "🌱"], postais:[null, "sparkle", "💌"],
  "anime-atlas":[null, "sparkle", "⭐"], tafeito:[null, "focus", "📝"], ressonancia:[null, "content", "🎧"], radio:[null, "content", "♪"]
};
function onActivate(id){
  if(!ready) return;
  if(id === "pet"){ setHome(true); return; } else if(P.home) setHome(false);
  if(id === "home") return;
  const dd = day(); dd.apps[id] = (dd.apps[id] || 0) + 1; save();
  if(quiet() || P.mode === "sleep" || locked || Math.random() > .55) return;
  const r = APP_REACT[id]; if(r){ if(r[0]){ P.prop = r[0]; P.propT = performance.now() + 25000; art.prop(r[0]); } react(r[1], 2200, r[2]); }
  else if(Math.random() < .5){ P.lookAround = performance.now() + 2500; bubble("❓", 1500); }
}
function setHome(b){
  if(!ready) return; P.home = !!b;
  if(b){ P.hidden = true; root.style.opacity = "0"; root.style.pointerEvents = "none"; setTimeout(() => { if(P.home) root.style.display = "none"; }, 350); bubble("", 1); }
  else { P.hidden = false; root.style.display = ""; P.x = cl(P.x, 10 + exW(), innerWidth - W - exW() - 10); void root.offsetWidth; root.style.opacity = "1"; root.style.pointerEvents = ""; P.ground = true; setMode("idle", {dur:1800}); face("happy", 1600); bubble("✨", 1400); snd("happy"); schedule(); }
}
function onRadio(s){
  const on = !!(s && s.playing);
  if(on === radioOn) return; radioOn = on;
  if(!ready || P.home) return;
  if(on){ if(P.mode !== "sleep" || !P.reason){ if(P.mode === "sleep") wake(); setMode("dance"); art.prop("phones"); face("content"); bubble("♪", 2000); } }
  else { art.prop(null); if(P.mode === "dance") setMode("idle", {dur:2500}); }
}
function watchBody(){
  const b = document.body;
  new MutationObserver(() => {
    const lk = b.classList.contains("locked"), im = b.classList.contains("immersed");
    if(lk !== locked){ locked = lk; if(!ready) return;
      if(lk){ setMode("sleep", {reason:"lock"}); }
      else { lastIn = Date.now(); morning(); if(P.mode === "sleep"){ setMode("idle", {dur:2500}); face("yawn", 1400); snd("wake"); setTimeout(() => react("happy", 1600, "✨"), 1500); } } }
    if(im !== immersed){ immersed = im; if(ready && !P.home && root){ root.style.opacity = im ? "0" : "1"; root.style.pointerEvents = im ? "none" : ""; } }
  }).observe(b, {attributes:true, attributeFilter:["class"]});
}

/* ---------- montagem ---------- */
const CSS = `
#od-pet{position:fixed;left:0;top:0;width:96px;height:90px;z-index:66;transform-origin:50% 100%;transition:opacity .35s;will-change:transform;touch-action:none;pointer-events:none}
#od-pet svg{pointer-events:auto;cursor:grab;filter:drop-shadow(0 6px 8px rgba(30,20,70,.22))}
#od-pet svg:active{cursor:grabbing}
#od-pet:focus-visible{outline:2px solid var(--acc,#8f7be0);outline-offset:4px;border-radius:14px}
#od-pet .pbub{position:absolute;left:50%;top:-40px;width:max-content;min-width:44px;height:44px;box-sizing:border-box;padding:0 12px;display:flex;align-items:center;justify-content:center;font:26px/1 "Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif;border-radius:22px;background:#fff;color:#2a2140;box-shadow:0 8px 20px -6px rgba(30,20,70,.45),0 0 0 1px rgba(30,20,70,.06);opacity:0;pointer-events:none;white-space:nowrap;transform-origin:50% 100%;transform:translateX(-50%) scale(var(--ibs,1))}
#od-pet .pbub:after{content:"";position:absolute;left:50%;bottom:-6px;width:12px;height:12px;background:#fff;transform:translateX(-50%) rotate(45deg);border-radius:0 0 4px 0;box-shadow:3px 3px 5px -3px rgba(30,20,70,.3)}
#od-pet .pbub.on{opacity:1}
#od-pet .pbub.pop{animation:petPop .35s cubic-bezier(.3,1.6,.5,1)}
@keyframes petPop{0%{transform:translateX(-50%) scale(calc(var(--ibs,1)*.3))}100%{transform:translateX(-50%) scale(var(--ibs,1))}}
body.locked #od-pet{display:none}`;
function mount(){
  if(root) return; load(); const first = !D.born;
  if(!document.getElementById("pet-css")){ const s = document.createElement("style"); s.id = "pet-css"; s.textContent = CSS; document.head.appendChild(s); }
  root = document.createElement("div"); root.id = "od-pet"; root.tabIndex = 0; root.setAttribute("role", "button"); root.setAttribute("aria-label", D.name);
  bub = document.createElement("div"); bub.className = "pbub"; root.appendChild(bub);
  const host = document.createElement("div"); host.style.cssText = "width:100%;height:100%"; root.insertBefore(host, bub);
  art = PetArt.create(host, {seed:D.seed, accs:unlocked().filter(a => D.acc.worn.includes(a)), label:D.name});
  scale = gscale(); fixBub();
  document.body.appendChild(root);
  const svg = art.el; svg.addEventListener("pointerdown", onDown); svg.addEventListener("pointermove", onMove); svg.addEventListener("pointerup", onUp); svg.addEventListener("pointercancel", onUp); svg.addEventListener("lostpointercapture", e => { if(P.down) onUp(e); });
  svg.addEventListener("dblclick", e => { e.preventDefault(); open(); });
  root.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); pet(); } });
  addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; lastIn = Date.now(); if(P.mode === "sleep" && !P.reason && Math.hypot(mx - P.x - W / 2, my - P.y - H / 2) < 90 && P.napReason === "idle") wake(); }, {passive:true});
  addEventListener("keydown", () => { lastIn = Date.now(); if(P.mode === "sleep" && !P.reason && P.napReason === "idle") wake(); }, {passive:true});
  addEventListener("resize", () => { P.x = cl(P.x, exW(), innerWidth - W - exW()); });
  addEventListener("error", () => { if(ready && !quiet() && P.mode !== "sleep" && !P.home) react("worry", 2600, "💧", "sad"); });
  addEventListener("beforeunload", flush); document.addEventListener("visibilitychange", () => { if(document.hidden) flush(); else schedule(); });
  ready = true; locked = document.body.classList.contains("locked"); watchBody();
  P.x = homeX(); P.y = innerHeight + 40; P.ground = false; P.vy = 0;
  root.style.opacity = "0"; if(!D.on){ P.hidden = true; root.style.display = "none"; }
  wrap("activate", onActivate); wrap("openApp", () => {});
  wrap("addNotice", n => { if(!ready || P.ownNotice || quiet() || P.mode === "sleep" || P.home || locked) return; const warn = n && (n.kind === "warn"); react(warn ? "worry" : "surprised", 1600, warn ? "💧" : "❗", warn ? "sad" : "oh"); setTimeout(() => react(warn ? "worry" : "happy", 1400), 1650); });
  const tw = window.toast; if(typeof tw === "function") window.toast = function(t, x, kind){ try{ if(ready && kind === "warn" && !quiet() && !P.home && P.mode !== "sleep") react("worry", 2200, "💧", "sad"); }catch(e){} return tw.apply(this, arguments); };
  if(window.ODRadio){ ODRadio.on(onRadio); onRadio(ODRadio.state()); }
  setInterval(() => { if(!document.hidden && !locked && !P.home && Date.now() - lastIn < 120000){ day().mins += .5; D.mood.e = cl(D.mood.e - .006, 0, 1); if(radioOn){ const r = ODRadio.state().st, dd = day(); dd.radio[r] = (dd.radio[r] || 0) + .5; } } if(P.mode === "sleep") D.mood.e = cl(D.mood.e + .02, 0, 1); save(); maybeGift(); }, 30000);
  morning(); lastT = performance.now(); schedule();
  if(first) setTimeout(hello, 1500); else setTimeout(() => { if(D.on && !locked) enter(); }, 900);
}
function enter(){ root.style.opacity = "1"; P.ground = false; P.x = homeX(); P.y = innerHeight + 20; P.vy = -800; setMode("idle", {dur:2500}); face("happy", 1500); if(!quiet()) snd("hello"); }
function hello(){
  D.born = today(); day(); save(true); root.style.opacity = "1";
  P.x = innerWidth + 10; P.ground = true; P.y = floorY(P.x); peek(); P.peek.left = false;
  setTimeout(() => { P.peek = null; P.x = homeX(); P.ground = true; setMode("idle", {dur:2500}); react("sparkle", 2500, "✨", "hello"); try{ toast("🐣 " + L3("Um bichinho apareceu!", "A little creature showed up!", "¡Apareció un bichito!"), L3("Dê um nome a ele na Casinha. Clique para fazer carinho.", "Give it a name in the Casinha. Click to pet it.", "Ponle nombre en la Casinha. Haz clic para acariciarlo."), "ok"); }catch(e){} }, 6200);
}
function show(){ D.on = true; save(); if(root){ P.hidden = false; P.home = false; root.style.display = ""; enter(); } else mount(); }
function hide(){ D.on = false; save(); if(root){ P.hidden = true; root.style.display = "none"; } }
function open(){ try{ openApp("pet"); }catch(e){} }
function fixBub(){ if(root) root.style.setProperty("--ibs", (1 / Math.max(.6, scale)).toFixed(3)); }
function refresh(){ if(!art) return; art.accs(unlocked().filter(a => D.acc.worn.includes(a))); scale = gscale(); fixBub(); }
function setSize(v){ D.size = cl(Math.round((+v || 1) * 20) / 20, .6, 2); scale = gscale(); fixBub(); if(root){ P.x = cl(P.x, exW(), innerWidth - W - exW()); } save(); }
function rename(n){ D.name = String(n || "").trim().slice(0, 18) || PetArt.look(D.seed).name; if(root) root.setAttribute("aria-label", D.name); save(); }

window.ODPet = {
  data:() => D, save, items:ITEMS, unlock:ACC_UNLOCK, unlocked, bondDays, refresh, rename, setSize, size:() => D ? cl(+D.size || 1, .6, 2) : 1, show, hide, open, setHome, collect, day,
  say:(face_, icon) => react(face_ || "happy", 1800, icon), nap:() => nap("cmd"), wake, pet, snd,
  on:() => !!(D && D.on), mood:() => D && D.mood, name:() => D && D.name, mounted:() => !!root
};
const boot = () => { if(typeof prefs === "undefined" || typeof ODStore === "undefined" || !window.PetArt) { setTimeout(boot, 400); return; } mount(); };
setTimeout(boot, 1300);
})();
