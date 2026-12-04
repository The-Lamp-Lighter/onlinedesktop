/* OnlineDesktop — tela de descanso: aquário desenhado em canvas */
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
  R.top = 58 * u; R.bot = 40 * u; R.side = Math.max(14, 22 * u);
  R.x0 = R.side; R.x1 = W - R.side; R.y0 = R.top; R.y1 = H - R.bot; R.w = R.x1 - R.x0; R.h = R.y1 - R.y0; R.sub = 64 * u;
}
function resize(){
  dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); layout();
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

/* ---------- desenho ---------- */
function leaf(len, wid, col, rot){
  cx.save(); cx.rotate(rot); cx.fillStyle = col; cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(len * .5, -wid, len, 0); cx.quadraticCurveTo(len * .5, wid, 0, 0); cx.fill(); cx.restore();
}
function tall(fx, hf, col, lcol, ph, alpha){
  const bx = R.x0 + R.w * fx, by = R.y1 - R.sub * .4, n = 11, step = R.h * hf / n;
  cx.save(); cx.globalAlpha = alpha; cx.lineCap = "round";
  let px = bx, py = by; const pts = [];
  for(let i = 0; i <= n; i++){ const k = i / n; px = bx + Math.sin(T * .9 + ph + i * .42) * 14 * u * k * k; py = by - i * step; pts.push([px, py]); }
  cx.strokeStyle = col; cx.lineWidth = 4 * u; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke();
  for(let i = 1; i <= n; i++){ const p = pts[i], k = 1 - i / (n + 2), L = (46 * k + 12) * u, Wd = 9 * u * k + 2;
    cx.save(); cx.translate(p[0], p[1]); leaf(L, Wd, lcol, -.7 + Math.sin(T + ph + i) * .06); leaf(L, Wd, lcol, Math.PI + .7 - Math.sin(T + ph + i) * .06); cx.restore(); }
  cx.restore();
}
function broad(fx, hf, ph, big){
  const bx = R.x0 + R.w * fx, by = R.y1 - R.sub * .3, h = R.h * hf, sw = Math.sin(T * .8 + ph) * 8 * u;
  cx.save(); cx.lineCap = "round"; cx.strokeStyle = "#2f8f3a"; cx.lineWidth = 5 * u; cx.beginPath(); cx.moveTo(bx, by); cx.quadraticCurveTo(bx + sw * .4, by - h * .5, bx + sw, by - h); cx.stroke();
  const leaves = big ? 6 : 4;
  for(let i = 0; i < leaves; i++){
    const k = i / (leaves - 1), py = by - h * (.18 + k * .8), px = bx + sw * k * k, side = i % 2 ? 1 : -1, L = (96 - k * 40) * u * (big ? 1.15 : .9), Wd = 26 * u * (1 - k * .35);
    cx.save(); cx.translate(px, py); cx.scale(side, 1); leaf(L, Wd, i % 3 === 0 ? "#6be04f" : "#4fc745", -.55 - k * .25 + Math.sin(T * .9 + ph + i) * .05); cx.restore();
  }
  cx.save(); cx.translate(bx + sw, by - h); leaf(64 * u, 17 * u, "#7cf05f", -Math.PI / 2 + .25 + Math.sin(T + ph) * .05); leaf(54 * u, 15 * u, "#5ad84a", -Math.PI / 2 - .35); cx.restore();
  cx.restore();
}
function tuft(fx, ph, col){
  const bx = R.x0 + R.w * fx, by = R.y1 - R.sub * .15; cx.save(); cx.strokeStyle = col; cx.lineWidth = 3.2 * u; cx.lineCap = "round"; cx.lineJoin = "round";
  for(let i = 0; i < 4; i++){ const y = by - i * 9 * u, w = (22 - i * 3.5) * u, sw = Math.sin(T * 1.2 + ph + i) * 2 * u; cx.beginPath(); cx.moveTo(bx - w + sw, y - 7 * u); cx.lineTo(bx + sw, y); cx.lineTo(bx + w + sw, y - 7 * u); cx.stroke(); }
  cx.restore();
}
function poly(pts, col, hi){
  cx.save(); cx.fillStyle = col; cx.strokeStyle = col; cx.lineJoin = "round"; cx.lineWidth = 16 * u;
  cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0] * u, p[1] * u) : cx.moveTo(p[0] * u, p[1] * u)); cx.closePath(); cx.fill(); cx.stroke();
  if(hi){ cx.strokeStyle = hi; cx.lineWidth = 5 * u; cx.beginPath(); cx.moveTo(pts[0][0] * u + 4, pts[0][1] * u + 6); for(let i = 1; i < 3; i++) cx.lineTo(pts[i][0] * u, pts[i][1] * u + 6); cx.stroke(); }
  cx.restore();
}
function rocks(){
  const bx = R.x0 + R.w * .42, by = R.y1 - R.sub * .55; cx.save(); cx.translate(bx, by);
  poly([[-170,-150],[-40,-185],[60,-175],[150,-120],[170,-60],[-150,-70]], "#6c3434", "#8c4a49");
  poly([[0,-120],[170,-110],[330,-45],[345,0],[170,10],[-30,-40]], "#8a4443", "#a65a56");
  poly([[-250,-30],[-120,-95],[20,-80],[60,-20],[40,20],[-230,20]], "#9a5149", "#b96a60");
  /* sombra no pé da rocha */
  cx.fillStyle = "rgba(10,8,30,.28)"; cx.beginPath(); cx.ellipse(40 * u, 22 * u, 300 * u, 14 * u, 0, 0, 7); cx.fill();
  /* caracol */
  const sx = snail.x * u, sy = snail.y * u; cx.save(); cx.translate(sx, sy); cx.scale(snail.dir, 1);
  cx.fillStyle = "#3b2a1e"; cx.beginPath(); cx.ellipse(0, 0, 22 * u, 9 * u, 0, 0, 7); cx.fill();
  cx.fillStyle = "#c79a45"; cx.beginPath(); cx.ellipse(-3 * u, -9 * u, 17 * u, 15 * u, 0, 0, 7); cx.fill();
  cx.strokeStyle = "#241a12"; cx.lineWidth = 3 * u; for(let i = -1; i <= 1; i++){ cx.beginPath(); cx.ellipse(-3 * u + i * 5 * u, -9 * u, 4 * u, 14 * u, 0, 0, 7); cx.stroke(); }
  cx.strokeStyle = "#3b2a1e"; cx.lineWidth = 2 * u; cx.beginPath(); cx.moveTo(18 * u, -3 * u); cx.lineTo(24 * u, -14 * u); cx.moveTo(14 * u, -4 * u); cx.lineTo(16 * u, -15 * u); cx.stroke();
  cx.restore();
  /* camarão na pedra */
  const sr = shrimp.find(s => s.rock); if(sr) drawShrimp(sr.x * u, sr.y * u + Math.sin(T * 2) * 1.5, sr.dir, 0.95 * u, T);
  cx.restore();
}
function drawShrimp(px, py, dir, k, ph){
  cx.save(); cx.translate(px, py); cx.scale(dir * k, k); cx.lineCap = "round"; cx.lineJoin = "round";
  cx.strokeStyle = "#f0a173"; cx.fillStyle = "#e07a4c"; cx.lineWidth = 2;
  for(let i = 0; i < 4; i++){ const a = Math.sin(ph * 6 + i) * 3; cx.beginPath(); cx.moveTo(-6 + i * 5, 4); cx.lineTo(-8 + i * 5, 11 + a); cx.stroke(); }
  cx.beginPath(); cx.moveTo(-26, 2); cx.quadraticCurveTo(-14, -14, 6, -8); cx.quadraticCurveTo(22, -4, 24, 8); cx.quadraticCurveTo(10, 0, -4, 3); cx.quadraticCurveTo(-18, 8, -26, 2); cx.fill();
  cx.fillStyle = "#ffd2b0"; cx.beginPath(); cx.arc(22, 2, 3, 0, 7); cx.fill();
  cx.strokeStyle = "#f4b48e"; cx.lineWidth = 1.3; cx.beginPath(); cx.moveTo(24, 1); cx.quadraticCurveTo(38, -8, 52, -2 + Math.sin(ph * 3) * 2); cx.moveTo(24, 3); cx.quadraticCurveTo(36, 4, 46, 10); cx.stroke();
  cx.fillStyle = "#e07a4c"; cx.beginPath(); cx.moveTo(-26, 2); cx.lineTo(-36, -6); cx.lineTo(-34, 6); cx.fill();
  cx.restore();
}
function drawFish(f){
  cx.save(); cx.translate(f.x, f.y); const tilt = Math.max(-.4, Math.min(.4, f.vy / (120 * u + 1))); cx.rotate(tilt * f.dir); cx.scale(f.dir * f.sz, f.sz);
  const wag = Math.sin(T * (f.k === "betta" ? 4 : 9) + f.ph);
  if(f.k === "betta"){
    /* cauda em leque */
    cx.fillStyle = "rgba(150,226,246,.82)"; cx.beginPath(); cx.moveTo(-34, 0);
    cx.bezierCurveTo(-60, -22 + wag * 8, -96, -42 + wag * 14, -112, -6 + wag * 18); cx.bezierCurveTo(-120, 18 + wag * 14, -90, 40 + wag * 8, -60, 26); cx.bezierCurveTo(-48, 18, -40, 8, -34, 0); cx.fill();
    cx.strokeStyle = "rgba(255,255,255,.45)"; cx.lineWidth = 1.2; for(let i = 0; i < 4; i++){ cx.beginPath(); cx.moveTo(-36, 0); cx.quadraticCurveTo(-70, -16 + i * 12 + wag * 6, -104 + i * 4, -18 + i * 15 + wag * 12); cx.stroke(); }
    /* nadadeira de cima */
    cx.fillStyle = "rgba(110,200,235,.9)"; cx.beginPath(); cx.moveTo(-6, -16); cx.quadraticCurveTo(-18, -38 + wag * 3, -38, -22); cx.quadraticCurveTo(-24, -18, -20, -10); cx.fill();
    /* corpo */
    const g = cx.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, "#7fe0f5"); g.addColorStop(1, "#3fa9d6");
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(-2, 0, 44, 20, 0, 0, 7); cx.fill();
    cx.fillStyle = "#f4a9b8"; cx.beginPath(); cx.moveTo(28, -17); cx.quadraticCurveTo(52, -10, 46, 6); cx.quadraticCurveTo(40, 16, 24, 17); cx.quadraticCurveTo(34, 0, 28, -17); cx.fill();
    cx.fillStyle = "rgba(255,255,255,.35)"; cx.beginPath(); cx.ellipse(-4, -9, 24, 5, -.05, 0, 7); cx.fill();
    cx.fillStyle = "rgba(120,200,235,.9)"; cx.beginPath(); cx.moveTo(-2, 10); cx.quadraticCurveTo(-10, 34 + wag * 4, -24, 30); cx.quadraticCurveTo(-14, 18, -12, 12); cx.fill();
    cx.fillStyle = "#1b1530"; cx.beginPath(); cx.arc(34, -3, 4.2, 0, 7); cx.fill(); cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(35.4, -4.4, 1.4, 0, 7); cx.fill();
  } else {
    const c1 = f.c ? "#5fb4ff" : "#ff7f5a", c2 = f.c ? "#b9e3ff" : "#ffc2a3";
    cx.fillStyle = f.c ? "#7fc8ff" : "#ff9b78"; cx.beginPath(); cx.moveTo(-12, 0); cx.lineTo(-27, -9 + wag * 4); cx.lineTo(-27, 9 + wag * 4); cx.closePath(); cx.fill();
    const g = cx.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, c2); g.addColorStop(1, c1); cx.fillStyle = g; cx.beginPath(); cx.ellipse(0, 0, 17, 8, 0, 0, 7); cx.fill();
    cx.strokeStyle = f.c ? "#2f6fe0" : "#7a3cff"; cx.lineWidth = 2.4; cx.beginPath(); cx.moveTo(-9, 1); cx.quadraticCurveTo(2, -2, 13, 1); cx.stroke();
    cx.fillStyle = "#1b1530"; cx.beginPath(); cx.arc(10, -2, 1.9, 0, 7); cx.fill();
  }
  cx.restore();
}
function nightAmt(){ const d = new Date(), h = d.getHours() + d.getMinutes() / 60; if(h >= 21 || h < 5) return .42; if(h >= 19) return (h - 19) / 2 * .42; if(h < 7) return (7 - h) / 2 * .42; return 0; }

function draw(){
  const night = nightAmt();
  cx.clearRect(0, 0, W, H);
  /* água */
  const g = cx.createLinearGradient(0, R.y0, 0, R.y1); g.addColorStop(0, "#7077b4"); g.addColorStop(.55, "#565b98"); g.addColorStop(1, "#3d3f78");
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  /* raios de luz */
  if(night < .45){ cx.save(); cx.globalAlpha = .08 * (1 - night * 1.6); cx.fillStyle = "#fff";
    for(let i = 0; i < 4; i++){ const x0 = R.x0 + R.w * (.15 + i * .24) + Math.sin(T * .25 + i) * 30 * u; cx.beginPath(); cx.moveTo(x0, R.y0); cx.lineTo(x0 + 70 * u, R.y0); cx.lineTo(x0 + 190 * u + Math.sin(T * .3 + i) * 30 * u, R.y1); cx.lineTo(x0 + 70 * u, R.y1); cx.closePath(); cx.fill(); } cx.restore(); }
  /* fundo: plantas altas */
  [[.08,.62,0],[.16,.52,1.7],[.27,.66,.8],[.38,.5,2.4],[.5,.68,3.1],[.6,.54,.4],[.7,.64,1.2],[.8,.5,2.9],[.9,.6,.2]].forEach(a => tall(a[0], a[1], "#3f7f93", "#4d93a5", a[2], .55));
  /* filtro */
  const fx = R.x0 + R.w * .84; cx.fillStyle = "#13112b"; cx.beginPath(); cx.roundRect(fx - 24 * u, R.y0 - 2, 48 * u, 150 * u, 8 * u); cx.fill();
  cx.fillStyle = "#2a2750"; for(let i = 0; i < 6; i++) cx.fillRect(fx - 16 * u, R.y0 + 30 * u + i * 16 * u, 32 * u, 3 * u);
  /* substrato */
  cx.fillStyle = "#1d1a30"; cx.fillRect(R.x0, R.y1 - R.sub, R.w, R.sub);
  cx.fillStyle = "#292542"; const sq = 24 * u, rr = mul(7); for(let y = R.y1 - R.sub + 6 * u, r = 0; y < R.y1; y += sq, r++) for(let xx = R.x0 + (r % 2) * sq; xx < R.x1; xx += sq * 2) if(rr() > .25) cx.fillRect(xx, y, sq, sq);
  rocks();
  /* cardume e peixes do fundo */
  fish.filter(f => f.k === "tetra").forEach(drawFish);
  /* plantas da frente */
  tuft(.05, 0, "#7ae85a"); tuft(.58, 1, "#68d94d"); tuft(.9, 2, "#7ae85a"); tuft(.12, 3, "#4fbf45");
  broad(.13, .5, 0, true); broad(.34, .36, 1.4, false); broad(.5, .46, 2.2, true); broad(.78, .5, .7, true); broad(.66, .3, 3.3, false);
  /* bola de musgo */
  cx.fillStyle = "#3f8f35"; const mr = mul(3), mx = R.x0 + R.w * .14, my = R.y1 - R.sub * .45; for(let i = 0; i < 40; i++){ cx.beginPath(); cx.arc(mx + (mr() - .5) * 70 * u, my + (mr() - .5) * 46 * u, (6 + mr() * 8) * u, 0, 7); cx.fill(); }
  cx.fillStyle = "#58b948"; for(let i = 0; i < 18; i++){ cx.beginPath(); cx.arc(mx + (mr() - .5) * 56 * u, my - 8 * u + (mr() - .5) * 30 * u, (4 + mr() * 5) * u, 0, 7); cx.fill(); }
  shrimp.filter(s => !s.rock).forEach(s => drawShrimp(s.x, R.y1 - R.sub * .62, s.dir, 1 * u, s.ph + T * .4));
  fish.filter(f => f.k === "betta").forEach(drawFish);
  /* ração */
  food.forEach(p => { cx.fillStyle = "rgba(240,205,130," + Math.min(1, p.life) + ")"; cx.beginPath(); cx.ellipse(p.x, p.y, 3.4 * u, 2.2 * u, p.r, 0, 7); cx.fill(); });
  /* bolhas */
  cx.lineWidth = 1.6; bubbles.forEach(b => { cx.strokeStyle = "rgba(220,235,255," + (.55 * b.a) + ")"; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 7); cx.stroke(); cx.fillStyle = "rgba(255,255,255," + (.08 * b.a) + ")"; cx.fill(); });
  /* noite */
  if(night > 0){ cx.fillStyle = "rgba(10,12,48," + night + ")"; cx.fillRect(R.x0, R.y0, R.w, R.h);
    const ml = cx.createRadialGradient(R.x0 + R.w * .78, R.y0, 0, R.x0 + R.w * .78, R.y0, R.h * .9); ml.addColorStop(0, "rgba(150,190,255," + (.22 * night / .42) + ")"); ml.addColorStop(1, "rgba(150,190,255,0)"); cx.fillStyle = ml; cx.fillRect(R.x0, R.y0, R.w, R.h); }
  /* superfície */
  cx.fillStyle = "rgba(255,255,255,.1)"; cx.fillRect(R.x0, R.y0, R.w, 3 * u);
  /* moldura */
  cx.fillStyle = "#15132f"; cx.beginPath(); cx.roundRect(0, 0, W, R.top, [0, 0, 6, 6]); cx.fill();
  cx.beginPath(); cx.roundRect(0, R.y1, W, R.bot, [6, 6, 0, 0]); cx.fill();
  cx.fillStyle = "rgba(190,205,240,.85)"; cx.fillRect(0, R.top, R.side, R.h); cx.fillRect(W - R.side, R.top, R.side, R.h);
  cx.fillStyle = "rgba(10,12,48," + night * .6 + ")"; cx.fillRect(0, R.top, R.side, R.h); cx.fillRect(W - R.side, R.top, R.side, R.h);
  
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
  step(dt); draw(); tickClock();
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
function start(){
  if(on) return; if(!el) build();
  el.querySelector(".aq-hint").textContent = x("hint"); el.querySelector(".aq-back").textContent = x("back");
  el.hidden = false; resize(); populate(); on = true; T = 0; clockMin = -1; moved = 0; lastP = null; mouse.in = false; shownAt = performance.now(); last = performance.now();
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
