/* OnlineDesktop — tela de descanso: aquário em aquarela recortada (stop motion), desenhado em canvas */
(function(){
const S = {
  title:["Tela de descanso","Screensaver","Salvapantallas"], after:["Ligar depois de","Start after","Iniciar tras"],
  off:["Desligada","Off","Desactivado"], min:["min","min","min"], lock:["Pedir a senha ao voltar","Ask for the password when back","Pedir la contraseña al volver"],
  now:["Ver agora","Preview now","Ver ahora"], hint:["Mexa o mouse ou aperte uma tecla para voltar · clique para dar ração","Move the mouse or press a key to return · click to feed","Mueve el ratón o pulsa una tecla para volver · haz clic para dar comida"],
  back:["Voltar","Return","Volver"], note:["Não liga com um app em imersão.","Won't start while an app is immersed.","No se inicia con una app en inmersión."]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0);
const x = k => S[k][li()];
const mins = () => prefs.idleMin === undefined ? 5 : +prefs.idleMin;
let el, cv, cx, raf = 0, on = false, W = 0, H = 0, dpr = 1, u = 1, last = 0, T = 0;
let lastAct = Date.now(), moved = 0, lastP = null, shownAt = 0, mouse = {x:-999, y:-999, in:false}, hintT = 0;
let fish = [], shrimp = [], bubbles = [], food = [], school = null, snail = null;
const rnd = (a, b) => a + Math.random() * (b - a);
function mul(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- geometria ---------- */
let R = {};
function layout(){
  u = Math.min(W / 1280, H / 760);
  R.top = 30 * u; R.bot = 44 * u; R.side = Math.max(10, 14 * u);
  R.x0 = R.side; R.x1 = W - R.side; R.y0 = R.top; R.y1 = H - R.bot; R.w = R.x1 - R.x0; R.h = R.y1 - R.y0; R.sub = 64 * u;
}
function resize(){
  dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); layout(); if(!grain) makeGrain(); makeBg();
}

/* ---------- habitantes ---------- */
function populate(){
  layout();
  fish = []; shrimp = []; bubbles = []; food = [];
  school = {x:R.x0 + R.w * .3, y:R.y0 + R.h * .4, tx:0, ty:0, t:0};
  fish.push({k:"betta", x:R.x0 + R.w * .6, y:R.y0 + R.h * .35, vx:30 * u, vy:0, dir:1, ph:rnd(0, 6), tx:0, ty:0, t:0, sz:1.25 * u});
  for(let i = 0; i < 7; i++) fish.push({k:"tetra", c:0, x:school.x + rnd(-60, 60) * u, y:school.y + rnd(-40, 40) * u, vx:rnd(-20, 20), vy:0, dir:Math.random() < .5 ? 1 : -1, ph:rnd(0, 6), ox:rnd(-170, 170), oy:rnd(-85, 85), sz:rnd(.8, 1.05) * u});
  for(let i = 0; i < 4; i++) fish.push({k:"tetra", c:1, x:school.x + rnd(-60, 60) * u, y:school.y + rnd(-40, 40) * u, vx:rnd(-20, 20), vy:0, dir:1, ph:rnd(0, 6), ox:rnd(-190, 190), oy:rnd(-95, 95), sz:rnd(.65, .85) * u});
  shrimp.push({x:R.x0 + R.w * .72, dir:-1, ph:0, g:1, sp:9}, {x:R.x0 + R.w * .2, dir:1, ph:2, g:1, sp:7}, {rock:1, x:-110, y:-168, dir:-1, ph:1});
  snail = {x:-70, y:-88, dir:1};
}

/* ---------- desenho: aquarela recortada + stop motion ---------- */
let bgc = null, grain = null, fr = 0, pf = 0, accT = 1;
const TAIL = [-1, 0, 1, 0];
function makeGrain(){
  const c = document.createElement("canvas"); c.width = c.height = 220; const g = c.getContext("2d"), im = g.createImageData(220, 220), r = mul(11);
  for(let i = 0; i < im.data.length; i += 4){ const v = r(); if(v > .55){ im.data[i] = 120; im.data[i + 1] = 90; im.data[i + 2] = 70; im.data[i + 3] = (v - .55) * 38; } else if(v < .12){ im.data[i] = 255; im.data[i + 1] = 252; im.data[i + 2] = 240; im.data[i + 3] = 40; } }
  g.putImageData(im, 0, 0); grain = c;
}
function blob(g, x, y, r, col, a){
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col + a + ")"); q.addColorStop(.55, col + (a * .65) + ")"); q.addColorStop(1, col + "0)");
  g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function makeBg(){
  const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const g = c.getContext("2d"); g.scale(dpr, dpr);
  const r = mul(42), w = W, h = H;
  g.fillStyle = "#f6edd9"; g.fillRect(0, 0, w, h);
  /* campos de cor molhado-no-molhado */
  blob(g, w * .5, -h * .1, w * .85, "rgba(250,222,120,", .6);
  blob(g, w * .12, h * .28, w * .55, "rgba(243,160,160,", .5);
  blob(g, w * .82, h * .42, w * .62, "rgba(120,196,226,", .6);
  blob(g, w * .22, h * .82, w * .6, "rgba(150,138,214,", .55);
  blob(g, w * .72, h * 1.02, w * .7, "rgba(110,196,168,", .55);
  const pig = ["rgba(240,170,120,", "rgba(130,190,230,", "rgba(170,150,220,", "rgba(250,210,110,", "rgba(150,210,180,", "rgba(236,150,170,"];
  for(let i = 0; i < 22; i++) blob(g, r() * w, r() * h, (.12 + r() * .25) * w, pig[i % 6], .12 + r() * .16);
  /* bordas de retorno (backrun) */
  g.lineWidth = 1.6; for(let i = 0; i < 9; i++){ const x = r() * w, y = r() * h, rad = (.08 + r() * .14) * w; g.strokeStyle = "rgba(90,80,140,.07)"; g.beginPath(); g.ellipse(x, y, rad, rad * (.6 + r() * .5), r() * 3, 0, 7); g.stroke(); }
  /* fibras e grão do papel */
  g.strokeStyle = "rgba(120,100,80,.05)"; g.lineWidth = 1; for(let i = 0; i < 380; i++){ const x = r() * w, y = r() * h, a = r() * 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8, x + Math.cos(a + .6) * 16, y + Math.sin(a + .6) * 16); g.stroke(); }
  g.globalAlpha = .7; g.fillStyle = g.createPattern(grain, "repeat"); g.fillRect(0, 0, w, h); g.globalAlpha = 1;
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .75); v.addColorStop(0, "rgba(120,80,60,0)"); v.addColorStop(1, "rgba(120,80,60,.16)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
  bgc = c;
}

/* recorte: sombra de papel + borda branca cortada + pigmento acumulado nas bordas */
function cut(path, col, o){
  o = o || {};
  cx.save(); cx.lineJoin = "round";
  cx.translate(2, 3); cx.fillStyle = "rgba(80,60,100,.24)"; cx.beginPath(); path(); cx.fill(); cx.translate(-2, -3);
  cx.strokeStyle = "#fcf7ea"; cx.lineWidth = o.edge || 2.4; cx.beginPath(); path(); cx.stroke();
  cx.fillStyle = col; cx.beginPath(); path(); cx.fill();
  cx.save(); cx.beginPath(); path(); cx.clip();
  cx.strokeStyle = o.dark || "rgba(60,40,110,.26)"; cx.lineWidth = o.pool || 6; cx.beginPath(); path(); cx.stroke();
  cx.restore(); cx.restore();
}
function leafCut(len, wid, col, rot, o){
  cx.save(); cx.rotate(rot); cut(() => { cx.moveTo(0, 0); cx.quadraticCurveTo(len * .5, -wid, len, 0); cx.quadraticCurveTo(len * .5, wid, 0, 0); }, col, o); cx.restore();
}
const sw = (ph, i) => Math.sin(pf * .95 + ph + (i || 0) * .55);
const GREENS = ["#7fbf7a", "#9ccf86", "#68ad78", "#b3d68a"];
function tall(fx, hf, ph, alpha){
  const bx = R.x0 + R.w * fx, by = R.y1 - R.sub * .4, n = 9, step = R.h * hf / n / u;
  cx.save(); cx.translate(bx, by); cx.scale(u, u); cx.globalAlpha = alpha;
  const pts = []; for(let i = 0; i <= n; i++){ const k = i / n; pts.push([sw(ph, i * .3) * 12 * k * k, -i * step]); }
  cx.strokeStyle = "#78a98e"; cx.lineWidth = 3.4; cx.lineCap = "round"; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke();
  for(let i = 1; i <= n; i++){ const p = pts[i], k = 1 - i / (n + 2), L = 44 * k + 14, Wd = 9 * k + 3, col = GREENS[(i + (ph * 3 | 0)) % 4];
    cx.save(); cx.translate(p[0], p[1]); leafCut(L, Wd, col, -.7 + sw(ph, i) * .1); leafCut(L, Wd, col, Math.PI + .7 - sw(ph, i) * .1); cx.restore(); }
  cx.restore();
}
function broad(fx, hf, ph, big){
  const bx = R.x0 + R.w * fx, by = R.y1 - R.sub * .3, h = R.h * hf / u, s = sw(ph) * 8;
  cx.save(); cx.translate(bx, by); cx.scale(u, u); cx.lineCap = "round"; cx.strokeStyle = "#4f9a5e"; cx.lineWidth = 4.6; cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(s * .4, -h * .5, s, -h); cx.stroke();
  const leaves = big ? 6 : 4;
  for(let i = 0; i < leaves; i++){
    const k = i / (leaves - 1), py = -h * (.18 + k * .8), px = s * k * k, side = i % 2 ? 1 : -1, L = (92 - k * 38) * (big ? 1.1 : .85), Wd = 25 * (1 - k * .35);
    cx.save(); cx.translate(px, py); cx.scale(side, 1); leafCut(L, Wd, i % 2 ? "#6fb87c" : "#8ccb7c", -.55 - k * .25 + sw(ph, i) * .06, {pool:8}); cx.restore();
  }
  cx.save(); cx.translate(s, -h); leafCut(60, 16, "#a6d885", -Math.PI / 2 + .25 + sw(ph) * .06); leafCut(50, 14, "#7fc27e", -Math.PI / 2 - .35); cx.restore();
  cx.restore();
}
function tuft(fx, ph, col){
  const bx = R.x0 + R.w * fx, by = R.y1 - R.sub * .12; cx.save(); cx.translate(bx, by); cx.scale(u, u);
  for(let i = -3; i <= 3; i++) leafCut(34 + (3 - Math.abs(i)) * 7, 5.5, col, -Math.PI / 2 + i * .17 + sw(ph, i) * .07, {edge:2, pool:4});
  cx.restore();
}
function smooth(pts){
  const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(pts[n - 1], pts[0]);
  cx.moveTo(s[0], s[1]); for(let i = 0; i < n; i++){ const c = pts[i], e = m(pts[i], pts[(i + 1) % n]); cx.quadraticCurveTo(c[0], c[1], e[0], e[1]); }
}
function rocks(){
  const bx = R.x0 + R.w * .42, by = R.y1 - R.sub * .55; cx.save(); cx.translate(bx, by); cx.scale(u, u);
  cut(() => smooth([[-170,-150],[-40,-185],[60,-175],[150,-120],[170,-60],[-150,-70]]), "#a79bb8", {pool:12});
  cut(() => smooth([[0,-120],[170,-110],[330,-45],[345,0],[170,10],[-30,-40]]), "#c99a86", {pool:12});
  cut(() => smooth([[-250,-30],[-120,-95],[20,-80],[60,-20],[40,20],[-230,20]]), "#b9a58a", {pool:12});
  /* manchas de pigmento na pedra */
  cx.fillStyle = "rgba(255,255,255,.18)"; cx.beginPath(); cx.ellipse(-60, -130, 60, 14, -.1, 0, 7); cx.fill(); cx.beginPath(); cx.ellipse(190, -70, 60, 12, .3, 0, 7); cx.fill();
  /* caracol */
  cx.save(); cx.translate(snail.x, snail.y); cx.scale(snail.dir, 1);
  cut(() => cx.ellipse(0, 0, 22, 8, 0, 0, 7), "#d9b48a", {edge:1.8, pool:4});
  cx.strokeStyle = "#a07c58"; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(18, -3); cx.lineTo(24, -13); cx.moveTo(14, -4); cx.lineTo(16, -14); cx.stroke();
  cut(() => cx.arc(-3, -11, 15, 0, 7), "#e6a85c", {edge:1.8, pool:5});
  cx.strokeStyle = "rgba(120,60,40,.55)"; cx.lineWidth = 1.8; cx.beginPath(); for(let a = 0; a < 11; a += .3){ const rr = 1.2 + a * 1.15; cx.lineTo(-3 + Math.cos(a) * rr, -11 + Math.sin(a) * rr); } cx.stroke();
  cx.restore();
  const sr = shrimp.find(s => s.rock); if(sr) drawShrimp(sr.x, sr.y, sr.dir, .95, pf * .5, 1);
  cx.restore();
}
function drawShrimp(px, py, dir, k, ph, local){
  cx.save(); cx.translate(px, py); cx.scale(dir * k, k); cx.lineCap = "round"; cx.lineJoin = "round";
  cx.strokeStyle = "#d98a74"; cx.lineWidth = 1.8; const j = Math.floor(ph * 2) % 2;
  for(let i = 0; i < 4; i++){ cx.beginPath(); cx.moveTo(-6 + i * 5, 4); cx.lineTo(-8 + i * 5, 11 + ((i + j) % 2) * 2.5); cx.stroke(); }
  cut(() => { cx.moveTo(-26, 2); cx.quadraticCurveTo(-14, -14, 6, -8); cx.quadraticCurveTo(22, -4, 24, 8); cx.quadraticCurveTo(10, 0, -4, 3); cx.quadraticCurveTo(-18, 8, -26, 2); }, "#ee9d84", {edge:1.8, pool:3.5});
  cut(() => { cx.moveTo(-26, 2); cx.lineTo(-37, -6); cx.lineTo(-35, 7); cx.closePath(); }, "#e58b72", {edge:1.6, pool:3});
  cx.strokeStyle = "#e9b09a"; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(24, 1); cx.quadraticCurveTo(38, -8, 52, -2 + j * 3); cx.moveTo(24, 3); cx.quadraticCurveTo(36, 4, 46, 10 - j * 2); cx.stroke();
  cx.fillStyle = "#3d2b45"; cx.beginPath(); cx.arc(20, -2, 1.7, 0, 7); cx.fill();
  cx.restore();
}
function drawFish(f, id){
  const rj = mul(fr * 7919 + id * 131), jx = (rj() - .5) * 3, jy = (rj() - .5) * 3, jr = (rj() - .5) * .07;
  cx.save(); cx.translate(f.x + jx, f.y + jy); const tilt = Math.max(-.4, Math.min(.4, f.vy / (120 * u + 1))); cx.rotate(tilt * f.dir + jr); cx.scale(f.dir * f.sz, f.sz);
  const wag = TAIL[(fr + (f.ph | 0)) % 4];
  if(f.k === "betta"){
    cut(() => { cx.moveTo(-34, 0); cx.bezierCurveTo(-60, -22 + wag * 8, -96, -42 + wag * 14, -112, -6 + wag * 18); cx.bezierCurveTo(-120, 18 + wag * 14, -90, 40 + wag * 8, -60, 26); cx.bezierCurveTo(-48, 18, -40, 8, -34, 0); }, "#e9889f", {pool:9});
    cx.strokeStyle = "rgba(255,240,240,.55)"; cx.lineWidth = 1.2; for(let i = 0; i < 4; i++){ cx.beginPath(); cx.moveTo(-36, 0); cx.quadraticCurveTo(-70, -16 + i * 12 + wag * 6, -104 + i * 4, -18 + i * 15 + wag * 12); cx.stroke(); }
    cut(() => { cx.moveTo(-6, -16); cx.quadraticCurveTo(-18, -38 + wag * 3, -38, -22); cx.quadraticCurveTo(-24, -18, -20, -10); }, "#f2a9b9");
    cut(() => { cx.moveTo(-2, 10); cx.quadraticCurveTo(-10, 34 + wag * 4, -24, 30); cx.quadraticCurveTo(-14, 18, -12, 12); }, "#f2a9b9");
    cut(() => cx.ellipse(-2, 0, 44, 20, 0, 0, 7), "#58b4c6", {pool:9});
    cut(() => { cx.moveTo(28, -17); cx.quadraticCurveTo(52, -10, 46, 6); cx.quadraticCurveTo(40, 16, 24, 17); cx.quadraticCurveTo(34, 0, 28, -17); }, "#f4c78a", {edge:1.6, pool:4});
    cx.fillStyle = "rgba(255,255,255,.3)"; cx.beginPath(); cx.ellipse(-4, -9, 24, 5, -.05, 0, 7); cx.fill();
    cx.fillStyle = "#3d2b45"; cx.beginPath(); cx.arc(34, -3, 4, 0, 7); cx.fill(); cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(35.3, -4.3, 1.3, 0, 7); cx.fill();
  } else {
    const c1 = f.c ? "#7ea6de" : "#f2a45e", c2 = f.c ? "#a9c6ec" : "#f7c58f";
    cut(() => { cx.moveTo(-12, 0); cx.lineTo(-27, -9 + wag * 4); cx.lineTo(-27, 9 + wag * 4); cx.closePath(); }, c2, {edge:1.8, pool:3.5});
    cut(() => cx.ellipse(0, 0, 17, 8, 0, 0, 7), c1, {edge:1.8, pool:4.5});
    cx.strokeStyle = f.c ? "#5c86cf" : "#9a63d6"; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(-9, 1); cx.quadraticCurveTo(2, -2, 13, 1); cx.stroke();
    cx.fillStyle = "#3d2b45"; cx.beginPath(); cx.arc(10, -2, 1.8, 0, 7); cx.fill();
  }
  cx.restore();
}
function nightAmt(){ const d = new Date(), h = d.getHours() + d.getMinutes() / 60; if(h >= 21 || h < 5) return .42; if(h >= 19) return (h - 19) / 2 * .42; if(h < 7) return (7 - h) / 2 * .42; return 0; }

function sand(){
  const y = R.y1 - R.sub, r = mul(7);
  cx.save(); cx.translate(0, y); cx.scale(u, u);
  const ww = W / u, hh = (H - y) / u;
  cut(() => { cx.moveTo(-20, 16); for(let x = -20; x <= ww + 20; x += 40) cx.quadraticCurveTo(x + 10, 2 + Math.sin(x * .02) * 5, x + 40, 14 + Math.cos(x * .03) * 5); cx.lineTo(ww + 20, hh + 20); cx.lineTo(-20, hh + 20); cx.closePath(); }, "#e8c78f", {pool:14, edge:3});
  cut(() => { cx.moveTo(-20, 44); for(let x = -20; x <= ww + 20; x += 50) cx.quadraticCurveTo(x + 15, 30 + Math.sin(x * .03) * 6, x + 50, 42 + Math.cos(x * .02) * 6); cx.lineTo(ww + 20, hh + 20); cx.lineTo(-20, hh + 20); cx.closePath(); }, "#d9a97a", {pool:10, edge:2.4});
  const pc = ["#c7a0b8", "#a9b9cf", "#d6b27c", "#9fc0a8", "#e0a79a"];
  for(let i = 0; i < 38; i++){ const x = r() * ww, yy = 16 + r() * (hh - 24), rr = 3 + r() * 5.5, col = pc[i % 5]; cut(() => cx.ellipse(x, yy, rr * 1.25, rr, r() * 3, 0, 7), col, {edge:1.4, pool:3}); }
  cx.restore();
}

function draw(){
  const night = window.__aqnight !== undefined ? window.__aqnight : nightAmt();
  cx.clearRect(0, 0, W, H);
  cx.drawImage(bgc, 0, 0, W, H);
  /* sol de papel */
  cx.save(); cx.translate(R.x0 + R.w * .8, R.y0 + 66 * u); cx.scale(u, u); cx.globalAlpha = .85 - night; cut(() => cx.arc(0, 0, 44, 0, 7), "#fbe28e", {pool:10}); cx.restore();
  /* plantas altas ao fundo */
  [[.08,.62,0],[.16,.52,1.7],[.27,.66,.8],[.38,.5,2.4],[.5,.68,3.1],[.6,.54,.4],[.7,.64,1.2],[.8,.5,2.9],[.9,.6,.2]].forEach(a => tall(a[0], a[1], a[2], .7));
  /* filtro de papel */
  const fx = R.x0 + R.w * .84; cx.save(); cx.translate(fx, R.y0 - 4); cx.scale(u, u);
  cut(() => cx.roundRect(-22, 0, 44, 140, 8), "#c5bddb", {pool:7}); cx.fillStyle = "rgba(90,70,140,.35)"; for(let i = 0; i < 6; i++) cx.fillRect(-14, 28 + i * 16, 28, 3); cx.restore();
  sand(); rocks();
  fish.forEach((f, i) => { if(f.k === "tetra") drawFish(f, i); });
  tuft(.05, 0, "#8dc97c"); tuft(.58, 1, "#7fc27e"); tuft(.9, 2, "#8dc97c"); tuft(.12, 3, "#69b378");
  broad(.13, .5, 0, true); broad(.34, .36, 1.4, false); broad(.5, .46, 2.2, true); broad(.78, .5, .7, true); broad(.66, .3, 3.3, false);
  /* bola de musgo */
  const mr = mul(3), mx = R.x0 + R.w * .14, my = R.y1 - R.sub * .5; cx.save(); cx.translate(mx, my); cx.scale(u, u);
  for(let i = 0; i < 14; i++){ const bx = (mr() - .5) * 64, by = (mr() - .5) * 38, rr = 9 + mr() * 9; cut(() => cx.arc(bx, by, rr, 0, 7), i % 3 ? "#6fae6c" : "#8fc77d", {edge:1.6, pool:5}); }
  cx.restore();
  shrimp.forEach((s, i) => { if(!s.rock) drawShrimp(s.x, R.y1 - R.sub * .6, s.dir, u, s.ph + pf * .5); });
  fish.forEach((f, i) => { if(f.k === "betta") drawFish(f, i); });
  /* ração */
  food.forEach(p => { cx.fillStyle = "rgba(190,130,60," + Math.min(1, p.life) + ")"; cx.strokeStyle = "rgba(255,250,235," + Math.min(1, p.life) + ")"; cx.lineWidth = 1.4; cx.beginPath(); cx.ellipse(p.x, p.y, 3.6 * u, 2.4 * u, p.r, 0, 7); cx.stroke(); cx.fill(); });
  /* bolhas de papel */
  bubbles.forEach(b => { cx.fillStyle = "rgba(255,255,255," + (.32 * b.a) + ")"; cx.strokeStyle = "rgba(255,255,255," + (.9 * b.a) + ")"; cx.lineWidth = 1.8; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 7); cx.fill(); cx.stroke(); });
  /* noite */
  if(night > 0){ cx.save(); cx.globalCompositeOperation = "multiply"; cx.fillStyle = "rgba(120,130,205," + (night * 1.3) + ")"; cx.fillRect(0, 0, W, H); cx.restore(); }
  /* grão do papel por cima de tudo */
  cx.save(); cx.globalAlpha = .3; cx.fillStyle = cx.createPattern(grain, "repeat"); cx.fillRect(0, 0, W, H); cx.restore();
}

/* ---------- simulação ---------- */
function step(dt){
  T += dt;
  moved *= Math.pow(.2, dt);
  /* cardume */
  school.t -= dt; if(school.t <= 0){ school.t = rnd(3, 6); school.tx = rnd(R.x0 + R.w * .12, R.x1 - R.w * .12); school.ty = rnd(R.y0 + R.h * .15, R.y1 - R.sub - R.h * .1); }
  school.x += (school.tx - school.x) * dt * .5; school.y += (school.ty - school.y) * dt * .5;
  for(const f of fish){
    let tx, ty, sp = f.k === "betta" ? 60 * u : 95 * u;
    if(f.k === "betta"){ f.t -= dt; if(f.t <= 0){ f.t = rnd(3, 7); f.tx = rnd(R.x0 + 90 * u, R.x1 - 90 * u); f.ty = rnd(R.y0 + R.h * .12, R.y1 - R.sub - R.h * .15); } tx = f.tx; ty = f.ty; }
    else { tx = school.x + f.ox * u; ty = school.y + f.oy * u; }
    /* ração */
    let best = null, bd = 1e9; for(const p of food){ const d = Math.hypot(p.x - f.x, p.y - f.y); if(d < bd){ bd = d; best = p; } }
    if(best && bd < 420 * u){ tx = best.x; ty = best.y; sp *= 1.6; if(bd < 16 * u * f.sz / u + 10){ best.life = 0; } }
    let ax = (tx - f.x) * 1.4, ay = (ty - f.y) * 1.4;
    for(const o of fish){ if(o === f) continue; const ddx = f.x - o.x, ddy = f.y - o.y, dd = Math.hypot(ddx, ddy); if(dd < 46 * u && dd > .1){ ax += ddx / dd * 420 * u; ay += ddy / dd * 420 * u; } }
    const mdx = f.x - mouse.x, mdy = f.y - mouse.y, md = Math.hypot(mdx, mdy);
    if(mouse.in && md < 170 * u){ ax += mdx / (md + 1) * 900 * u; ay += mdy / (md + 1) * 900 * u; sp *= 1.7; }
    f.vx += ax * dt; f.vy += ay * dt;
    const v = Math.hypot(f.vx, f.vy); if(v > sp){ f.vx *= sp / v; f.vy *= sp / v; }
    f.vx *= Math.pow(.6, dt); f.vy *= Math.pow(.6, dt);
    f.x += f.vx * dt; f.y += f.vy * dt;
    f.x = Math.max(R.x0 + 30 * u, Math.min(R.x1 - 30 * u, f.x)); f.y = Math.max(R.y0 + 20 * u, Math.min(R.y1 - R.sub - 10 * u, f.y));
    if(Math.abs(f.vx) > 8) f.dir += ((f.vx > 0 ? 1 : -1) - f.dir) * Math.min(1, dt * 7);
  }
  for(const s of shrimp){
    if(s.rock){ s.x += s.dir * 4 * dt; if(s.x < -140 || s.x > -60) s.dir *= -1; continue; }
    s.x += s.dir * s.sp * u * dt; if(s.x < R.x0 + 60 * u){ s.x = R.x0 + 60 * u; s.dir = 1; } if(s.x > R.x1 - 60 * u){ s.x = R.x1 - 60 * u; s.dir = -1; }
    if(Math.random() < dt * .08) s.dir *= -1;
  }
  snail.x += snail.dir * 1.6 * dt; if(snail.x > -30 || snail.x < -100) snail.dir *= -1;
  /* bolhas do filtro */
  if(Math.random() < dt * 3) bubbles.push({x:R.x0 + R.w * .84 + rnd(-6, 6) * u, y:R.y0 + 154 * u, r:rnd(2.5, 7) * u, v:rnd(40, 80) * u, ph:rnd(0, 6), a:1});
  for(const b of bubbles){ b.y -= b.v * dt; b.x += Math.sin(T * 3 + b.ph) * 10 * dt; if(b.y < R.y0 + 6) b.a -= dt * 4; }
  bubbles = bubbles.filter(b => b.a > 0);
  for(const p of food){
    if(p.y < R.y1 - R.sub * .7){ p.y += 26 * u * dt; p.x += Math.sin(T * 2 + p.ph) * 8 * dt; p.r += dt; } else p.life -= dt * .25;
    if(p.life < 1 && p.y < R.y1 - R.sub * .7) p.life = 1;
  }
  food = food.filter(p => p.life > 0);
}
function loop(now){
  if(!on) return;
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  step(dt); accT += dt; if(accT >= .1){ accT = 0; fr++; pf = Math.floor(T * 3.2); draw(); } tickClock();
  raf = requestAnimationFrame(loop);
}
let clockMin = -1;
function tickClock(){
  const d = new Date(); if(d.getMinutes() === clockMin) return; clockMin = d.getMinutes();
  const tt = el.querySelector(".aq-t"), dd = el.querySelector(".aq-d");
  tt.textContent = d.toLocaleTimeString(prefs.lang, {hour:"2-digit", minute:"2-digit"});
  const s = d.toLocaleDateString(prefs.lang, {weekday:"long", day:"numeric", month:"long"}); dd.textContent = s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------- ligar / desligar ---------- */
function build(){
  el = document.createElement("div"); el.id = "aqua"; el.hidden = true;
  el.innerHTML = `<canvas></canvas><div class="aq-clock"><b class="aq-t"></b><span class="aq-d"></span></div><p class="aq-hint"></p><button class="aq-back" type="button"></button>`;
  document.body.appendChild(el); cv = el.querySelector("canvas"); cx = cv.getContext("2d");
  el.querySelector(".aq-back").onclick = e => { e.stopPropagation(); stop(); };
  cv.addEventListener("pointerdown", e => { if(!on) return; mouse = {x:e.clientX, y:e.clientY, in:true};
    if(e.clientY > R.y0 && e.clientY < R.y1) for(let i = 0; i < 7; i++) food.push({x:e.clientX + rnd(-34, 34) * u, y:Math.max(R.y0 + 8, e.clientY - 10 + rnd(-10, 10)), r:rnd(0, 6), ph:rnd(0, 6), life:1}); });
  addEventListener("resize", () => { if(on) resize(); });
}
function start(){ if(window.ODLite && ODLite.on()) return;
  if(on) return; if(!el) build();
  el.querySelector(".aq-hint").textContent = x("hint"); el.querySelector(".aq-back").textContent = x("back");
  el.hidden = false; resize(); populate(); on = true; T = 0; accT = 1; fr = 0; clockMin = -1; moved = 0; lastP = null; mouse.in = false; shownAt = performance.now(); last = performance.now();
  el.classList.remove("out"); void el.offsetWidth; el.classList.add("in");
  clearTimeout(hintT); el.querySelector(".aq-hint").classList.remove("gone"); hintT = setTimeout(() => el.querySelector(".aq-hint").classList.add("gone"), 9000);
  raf = requestAnimationFrame(loop);
  try{ document.activeElement && document.activeElement.blur(); }catch(e){}
}
function stop(){
  if(!on) return; on = false; cancelAnimationFrame(raf); lastAct = Date.now();
  el.classList.remove("in"); el.classList.add("out");
  const needLock = prefs.idleLock !== false && window.ODLock;
  if(needLock) ODLock.lock();
  setTimeout(() => { if(!on){ el.hidden = true; el.classList.remove("out"); } }, 520);
}
function activity(e){
  if(on){
    if(performance.now() - shownAt < 900) return;
    if(e.type === "keydown"){ stop(); return; }
    if(e.type === "pointermove"){ mouse = {x:e.clientX, y:e.clientY, in:true}; if(lastP) moved += Math.hypot(e.clientX - lastP.x, e.clientY - lastP.y); lastP = {x:e.clientX, y:e.clientY}; if(moved > 220) stop(); }
    return;
  }
  lastAct = Date.now();
}
["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(n => document.addEventListener(n, activity, {passive:true, capture:true}));
setInterval(() => {
  const m = mins(); if(!m || on) return;
  if(Date.now() - lastAct < m * 60000) return;
  if(document.body.classList.contains("immersed")) return;
  const lk = document.getElementById("lock"); if(lk && lk.open) return;
  const d = document.getElementById("dlg"); if(d && d.open) return;
  if(window.st && !st.profile) return;
  start();
}, 4000);

/* ---------- ajustes ---------- */
document.addEventListener("change", e => {
  if(e.target.id === "aq-min"){ prefs.idleMin = +e.target.value; savePrefs(); }
  if(e.target.id === "aq-lock"){ prefs.idleLock = e.target.checked; savePrefs(); }
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-aq=now]"); if(!b) return;
  const d = document.getElementById("dlg"); if(d && d.open) d.close(); setTimeout(start, 350);
});

window.ODAqua = {
  start, stop, poke(){ lastAct = Date.now(); },
  settingsHtml(){
    const cur = mins(), opts = [0, 1, 2, 5, 10, 15, 30];
    return `<p class="lbl-h">${esc(x("title"))}</p>
      <div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><span class="note" style="margin:0">${esc(x("after"))}</span>
        <select id="aq-min" class="sel">${opts.map(o => `<option value="${o}" ${o === cur ? "selected" : ""}>${o ? o + " " + esc(x("min")) : esc(x("off"))}</option>`).join("")}</select>
        <button class="btn" data-aq="now">${esc(x("now"))}</button></div>
      <label class="check"><input type="checkbox" id="aq-lock" ${prefs.idleLock !== false ? "checked" : ""}> ${esc(x("lock"))}</label>
      <p class="note" style="margin:2px 0 8px">${esc(x("note"))}</p>`;
  }
};
})();
