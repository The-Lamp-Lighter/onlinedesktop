/* Postais — pintor de aquarela. Recebe só um punhado de textos/números (o "cartão") e pinta tudo de novo, sempre igual.
   Nada aqui usa Math.random nem a hora atual: só o gerador com semente (mulberry32) e os dados do cartão. */
(function(){
const TAU = Math.PI * 2, W = 1200, H = 800;
let ctx, R;
const mb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgba = (c, a) => "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")";
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[(R() * a.length) | 0];
const rr = (a, b) => a + R() * (b - a);

/* ---------- dados do dia (puros: dependem só do cartão) ---------- */
function moonPhase(d){ const t = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), 12) / 864e5 + 2440587.5; let p = ((t - 2451550.1) / 29.530588853) % 1; return p < 0 ? p + 1 : p; }
const PH = [["Lua nova", "New moon", "Luna nueva"], ["Lua crescente", "Waxing crescent", "Luna creciente"], ["Quarto crescente", "First quarter", "Cuarto creciente"], ["Crescente gibosa", "Waxing gibbous", "Gibosa creciente"], ["Lua cheia", "Full moon", "Luna llena"], ["Minguante gibosa", "Waning gibbous", "Gibosa menguante"], ["Quarto minguante", "Last quarter", "Cuarto menguante"], ["Lua minguante", "Waning crescent", "Luna menguante"]];
const phaseIdx = p => Math.floor(p * 8 + .5) % 8;
function season(d, h){ let m = +d.slice(5, 7); if(h < 0) m = (m + 5) % 12 + 1; return m === 12 || m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "autumn"; } // h<0 = hemisfério sul
const SEAS = {winter:["inverno", "winter", "invierno"], spring:["primavera", "spring", "primavera"], summer:["verão", "summer", "verano"], autumn:["outono", "autumn", "otoño"]};
function wxOf(w, r){
  const o = {cloud:.12, rain:0, snow:0, storm:0, fog:0, k:"clear"};
  if(w === -1){ o.cloud = .08 + r() * .3; return o; }
  if(w === 0){ o.cloud = .04; } else if(w === 1){ o.cloud = .16; } else if(w === 2){ o.cloud = .5; o.k = "part"; } else if(w === 3){ o.cloud = .92; o.k = "cloud"; }
  else if(w === 45 || w === 48){ o.cloud = .7; o.fog = .85; o.k = "fog"; }
  else if(w >= 51 && w <= 57){ o.cloud = .85; o.rain = .3; o.k = "rain"; }
  else if(w >= 61 && w <= 67){ o.cloud = .92; o.rain = w >= 65 ? 1 : w === 63 ? .72 : .5; o.k = "rain"; }
  else if(w >= 71 && w <= 77 || w === 85 || w === 86){ o.cloud = .85; o.snow = w === 75 || w === 86 ? 1 : .6; o.k = "snow"; }
  else if(w >= 80 && w <= 82){ o.cloud = .8; o.rain = w === 82 ? .95 : w === 81 ? .7 : .45; o.k = "rain"; }
  else if(w >= 95){ o.cloud = .96; o.rain = .85; o.storm = 1; o.k = "storm"; }
  return o;
}
const WL = {clear:["céu limpo", "clear sky", "cielo despejado"], part:["parcialmente nublado", "partly cloudy", "parcialmente nublado"], cloud:["nublado", "overcast", "nublado"], fog:["neblina", "fog", "niebla"], rain:["chuva", "rain", "lluvia"], snow:["neve", "snow", "nieve"], storm:["tempestade", "storm", "tormenta"], unk:["clima não informado", "weather not set", "clima sin informar"]};
const LI = l => ({"pt-BR":0, en:1, es:2}[l] || 0);

/* ---------- aquarela: polígonos que tremem, camadas de tinta, borda que acumula pigmento ---------- */
function deform(pts, depth, amt){
  let p = pts;
  for(let d = 0; d < depth; d++){ const q = []; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; q.push(a); const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, o = (R() - .5) * amt * L; q.push([(a[0] + b[0]) / 2 - dy / L * o, (a[1] + b[1]) / 2 + dx / L * o]); } p = q; }
  return p;
}
function path(p, sm){
  ctx.beginPath();
  if(sm){ const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s0 = m(p[n - 1], p[0]); ctx.moveTo(s0[0], s0[1]); for(let i = 0; i < n; i++){ const e = m(p[i], p[(i + 1) % n]); ctx.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1]); } }
  else for(let i = 0; i < p.length; i++) i ? ctx.lineTo(p[i][0], p[i][1]) : ctx.moveTo(p[i][0], p[i][1]);
  ctx.closePath();
}
function wash(pts, col, a, layers, amt, edge, sm){
  layers = layers || 6; amt = amt === undefined ? .25 : amt;
  for(let i = 0; i < layers; i++){ const p = deform(pts, 3, amt * (.6 + R() * .8)); ctx.fillStyle = rgba(col, a); path(p, sm); ctx.fill();
    if(edge !== false && i === layers - 1){ ctx.strokeStyle = rgba(mix(col, [50, 40, 90], .4), Math.min(.5, a * 1.5)); ctx.lineWidth = 1.2; ctx.stroke(); } }
}
function blobPts(x, y, rx, ry, n, jag){ const p = []; for(let i = 0; i < n; i++){ const a = i / n * TAU, k = 1 + (R() - .5) * jag; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return p; }
const blob = (x, y, rx, ry, col, a, layers, jag) => wash(blobPts(x, y, rx, ry, 10, jag === undefined ? .2 : jag), col, a, layers || 5, .16, true, true);
function glow(x, y, r, col, a){ const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.5, rgba(col, a * .4)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

/* ---------- peças ---------- */
function ridge(x0, x1, base, amp, f){ const ph = [R() * TAU, R() * TAU, R() * TAU], pts = []; for(let x = x0 - 24; x <= x1 + 24; x += 16){ const t = x / W; pts.push([x, base + amp * (Math.sin(t * f + ph[0]) * .55 + Math.sin(t * f * 2.3 + ph[1]) * .28 + Math.sin(t * f * 5 + ph[2]) * .12)]); } return pts; }
const ridgeY = (r, x) => { let best = r[0]; for(const p of r) if(Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p; return best[1]; };
function pine(x, y, h, col, snow){
  const w = h * .42; ctx.strokeStyle = rgba(mix(col, [60, 40, 30], .5), .6); ctx.lineWidth = Math.max(1.5, h * .05); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * .25); ctx.stroke();
  for(let i = 0; i < 4; i++){ const t = i / 4, yy = y - h * (.15 + t * .75), ww = w * (1 - t * .75), hh = h * .34; wash([[x - ww, yy], [x + ww, yy], [x, yy - hh]], mix(col, [20, 60, 40], t * .1), .5, 3, .28, false); if(snow) wash([[x - ww * .5, yy - hh * .45], [x + ww * .5, yy - hh * .45], [x, yy - hh]], [250, 252, 255], .5, 2, .2, false); }
}
function broad(x, y, h, col, col2){
  ctx.strokeStyle = rgba([90, 64, 50], .65); ctx.lineWidth = Math.max(2, h * .07); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * .04, y - h * .3, x, y - h * .5); ctx.stroke();
  const n = 5; for(let i = 0; i < n; i++){ const a = i / n * TAU + R(); blob(x + Math.cos(a) * h * .22, y - h * .72 + Math.sin(a) * h * .16, h * .28, h * .22, i % 2 ? col : col2, .38, 3); }
  blob(x, y - h * .7, h * .3, h * .26, col, .35, 3);
}
function stars(c, night){
  if(!night) return; const n = Math.round(150 * (1 - c.cloud * .85));
  for(let i = 0; i < n; i++){ const x = 60 + R() * (W - 120), y = 60 + R() * 380 * (.6 + R() * .4), r = .6 + R() * 1.7; ctx.fillStyle = rgba(R() < .2 ? [255, 236, 190] : [255, 252, 245], .45 + R() * .5); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  if(c.cloud < .6) for(let i = 0; i < 6; i++){ const x = 80 + R() * (W - 160), y = 70 + R() * 230, s = 5 + R() * 6; ctx.strokeStyle = rgba([255, 250, 235], .8); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke(); }
}
function moonDisc(x, y, r, p, col){   // p: 0..1 (fração do ciclo)
  glow(x, y, r * 5, [200, 215, 255], .4); glow(x, y, r * 2.4, [255, 244, 215], .5);
  const k = Math.cos(p * TAU);   // 1 nova ... -1 cheia
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.fillStyle = rgba([54, 62, 120], .85); ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = rgba([255, 246, 222], .95); ctx.beginPath(); const waxing = p < .5;
  ctx.moveTo(x, y - r); ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !waxing);
  ctx.ellipse(x, y, Math.abs(r * k), r, 0, Math.PI / 2, -Math.PI / 2, waxing ? k > 0 : k < 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = rgba([255, 240, 200], .5); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
}
function cloud(x, y, w, h, night, dark){
  const lite = night ? [150, 158, 204] : [255, 255, 255], sh = night ? [70, 76, 122] : mix([150, 165, 192], [96, 108, 130], dark), n = 6 + ((R() * 3) | 0);
  for(let i = 0; i < n; i++){ const t = i / (n - 1), cx_ = x + (t - .5) * w, cy_ = y - Math.sin(t * Math.PI) * h * .5 + (R() - .5) * h * .2, rx = w * (.14 + R() * .1), ry = h * (.34 + R() * .16);
    blob(cx_, cy_ + ry * .3, rx, ry, sh, .1 + dark * .08, 3, .3); }
  for(let i = 0; i < n; i++){ const t = i / (n - 1), cx_ = x + (t - .5) * w, cy_ = y - Math.sin(t * Math.PI) * h * .55 + (R() - .5) * h * .2, rx = w * (.13 + R() * .1), ry = h * (.3 + R() * .14);
    blob(cx_, cy_, rx, ry, mix(lite, sh, dark * .55), night ? .3 : .55, 3, .3); }
}
function cabin(x, y, night, s, rain){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  wash([[-34, 0], [34, 0], [34, -42], [-34, -42]], night ? [74, 56, 80] : [190, 128, 92], .6, 4, .12);
  wash([[-42, -40], [0, -72], [42, -40]], night ? [60, 42, 70] : [150, 74, 70], .65, 4, .12);
  wash([[14, -62], [24, -62], [24, -46], [14, -50]], night ? [60, 42, 70] : [130, 70, 66], .6, 2, .1, false);
  const wc = night ? [255, 206, 100] : [255, 238, 170];
  if(night){ glow(-8, -22, 60, [255, 190, 90], .5); glow(-8, -22, 26, [255, 220, 130], .6); }
  wash([[-20, -32], [-4, -32], [-4, -14], [-20, -14]], wc, night ? .9 : .6, 3, .08, false);
  ctx.strokeStyle = rgba([80, 50, 50], .5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-12, -32); ctx.lineTo(-12, -14); ctx.moveTo(-20, -23); ctx.lineTo(-4, -23); ctx.stroke();
  wash([[12, 0], [24, 0], [24, -24], [12, -24]], night ? [50, 36, 60] : [120, 72, 60], .55, 3, .08, false);
  if(!rain) for(let i = 0; i < 4; i++) blob(19 + i * 6 + (R() - .5) * 4, -76 - i * 15, 6 + i * 3, 5 + i * 2, night ? [150, 156, 200] : [225, 225, 230], .22, 2, .3);
  ctx.restore();
}
function lighthouse(x, y, night, s){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  wash([[-22, 8], [22, 8], [12, -120], [-12, -120]], [246, 240, 232], .75, 4, .08);
  for(let i = 0; i < 3; i++){ const t0 = i * 36 + 4, t1 = t0 + 18, w0 = 20 - t0 * .075, w1 = 20 - t1 * .075; wash([[-w0, -t0], [w0, -t0], [w1, -t1], [-w1, -t1]], night ? [150, 70, 80] : [204, 74, 70], .6, 3, .06, false); }
  wash([[-16, -120], [16, -120], [16, -132], [-16, -132]], [70, 64, 90], .7, 3, .06, false);
  wash([[-12, -132], [12, -132], [12, -150], [-12, -150]], night ? [255, 232, 150] : [250, 240, 190], night ? .95 : .55, 3, .06, false);
  wash([[-16, -150], [0, -168], [16, -150]], [170, 70, 70], .7, 3, .08);
  if(night){ glow(0, -141, 70, [255, 230, 140], .7);
    const g = ctx.createLinearGradient(0, 0, 420, 0); g.addColorStop(0, rgba([255, 240, 170], .5)); g.addColorStop(1, rgba([255, 240, 170], 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -141); ctx.lineTo(430, -190); ctx.lineTo(430, -90); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function boat(x, y, night){
  ctx.save(); ctx.translate(x, y);
  wash([[-46, 0], [46, 0], [34, 14], [-34, 14]], night ? [70, 56, 96] : [150, 90, 70], .7, 4, .1);
  wash([[0, -6], [0, -92], [36, -10]], night ? [210, 205, 235] : [255, 252, 245], .8, 4, .1);
  wash([[-4, -6], [-4, -74], [-34, -10]], night ? [180, 176, 220] : [240, 220, 200], .75, 4, .1);
  ctx.strokeStyle = rgba([90, 70, 70], .6); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -96); ctx.stroke();
  ctx.restore();
}

/* ---------- o quadro ---------- */
function paintScene(c, o){
  const night = o.night, wx = c.wx, S = c.season, seed = c.s;
  const X0 = 46, Y0 = 46, X1 = W - 46, Y1 = H - 46;
  const frame = deform([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]], 4, .012);
  ctx.save(); path(frame); ctx.clip();
  const cl_ = wx.cloud, dark = cl_ * .5 + wx.rain * .5 + wx.storm * .4;
  /* céu */
  let top, mid, hor;
  if(!night){ top = [96, 160, 222]; mid = [172, 210, 238]; hor = [252, 228, 188]; if(c.t >= 30){ hor = [255, 212, 150]; mid = [190, 214, 232]; } else if(c.t <= 10 && c.t > -99){ hor = [228, 216, 242]; top = [110, 160, 214]; } }
  else { top = [26, 36, 88]; mid = [58, 64, 132]; hor = [152, 112, 178]; }
  const gc = night ? [72, 78, 110] : [140, 156, 178], gm = night ? [96, 100, 134] : [196, 204, 216], gh = night ? [120, 118, 150] : [224, 224, 228];
  const k = Math.min(1, cl_ * .9 + wx.rain * .2);
  top = mix(top, gc, k); mid = mix(mid, gm, k); hor = mix(hor, gh, k * .9);
  if(wx.storm){ top = mix(top, night ? [30, 28, 60] : [70, 72, 108], .6); mid = mix(mid, night ? [50, 46, 80] : [110, 112, 140], .5); }
  if(wx.snow){ top = mix(top, night ? [90, 100, 150] : [190, 202, 224], .5); hor = mix(hor, night ? [150, 150, 190] : [246, 240, 236], .6); }
  if(wx.fog){ top = mix(top, night ? [100, 106, 140] : [226, 226, 224], wx.fog * .7); mid = mix(mid, night ? [110, 114, 146] : [230, 230, 228], wx.fog * .8); hor = mix(hor, night ? [120, 124, 150] : [238, 236, 230], wx.fog * .8); }
  const horizonY = 500;
  const sg = ctx.createLinearGradient(0, Y0, 0, horizonY + 40); sg.addColorStop(0, rgba(top, .62)); sg.addColorStop(.55, rgba(mid, .62)); sg.addColorStop(1, rgba(hor, .7)); ctx.fillStyle = sg; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  const bands = 9; for(let i = 0; i < bands; i++){ const t = i / (bands - 1), col = t < .55 ? mix(top, mid, t / .55) : mix(mid, hor, (t - .55) / .45), y0 = Y0 + (horizonY + 60 - Y0) * (i / bands) - 40, y1 = Y0 + (horizonY + 60 - Y0) * ((i + 1) / bands) + 40;
    for(let j = 0; j < 2; j++) wash([[X0 - 30, y0], [X1 + 30, y0], [X1 + 30, y1], [X0 - 30, y1]], col, .3, 1, .06, false); }
  /* flores de água (backruns) */
  for(let i = 0; i < 7; i++){ const x = X0 + R() * (X1 - X0), y = Y0 + R() * 320, rx = 40 + R() * 120; blob(x, y, rx, rx * .55, mix(pick([top, mid, hor]), night ? [200, 190, 240] : [255, 255, 255], .45), .1, 3, .5); ctx.strokeStyle = rgba(mix(mid, [60, 50, 110], .3), .06); ctx.lineWidth = 1.4; path(deform(blobPts(x, y, rx, rx * .55, 8, .4), 3, .2)); ctx.stroke(); }
  /* sol / lua */
  const sx = 200 + (seed % 800), sy = 130 + ((seed >> 5) % 130);
  if(night){ stars(wx, true); if(wx.cloud < .88) moonDisc(sx, sy, 52 - wx.cloud * 14, c.moon); else glow(sx, sy, 160, [190, 200, 255], .25); }
  else if(!wx.rain && !wx.snow && !wx.storm){ const sr = 58 - cl_ * 16; glow(sx, sy, sr * 5, [255, 240, 190], .5 - cl_ * .3); if(cl_ < .9){ blob(sx, sy, sr, sr, [252, 226, 130], .3, 5, .08); blob(sx, sy, sr * .72, sr * .72, [255, 242, 175], .5, 4, .06); } }
  /* nuvens */
  const nc = Math.round(cl_ * 8 + (cl_ > .02 ? 1 : 0));
  for(let i = 0; i < nc; i++){ const x = X0 + 60 + R() * (X1 - X0 - 120), y = Y0 + 70 + R() * 300, w = 180 + R() * 280 + cl_ * 160, h = 50 + R() * 50 + cl_ * 36; cloud(x, y, w, h, night, dark); }
  if(cl_ > .8) for(let i = 0; i < 3; i++) wash([[X0 - 20, Y0 + 40 + i * 100], [X1 + 20, Y0 + 20 + i * 100], [X1 + 20, Y0 + 90 + i * 100], [X0 - 20, Y0 + 100 + i * 100]], night ? [80, 86, 126] : [128, 142, 162], .1, 3, .08, false);
  /* terra */
  const ground = {winter:[[222, 230, 242], [188, 202, 222], [146, 164, 194]], spring:[[166, 208, 130], [120, 178, 106], [84, 146, 92]], summer:[[152, 198, 92], [104, 164, 76], [66, 128, 66]], autumn:[[226, 176, 88], [196, 128, 68], [150, 86, 60]]}[S].map(v => v.slice());
  const gS = wx.snow ? .85 : 0;
  const land = (col, far) => { let q = col; if(gS) q = mix(q, [236, 242, 250], gS); if(wx.rain || wx.storm) q = mix(q, [96, 112, 128], .22); if(night) q = mix(q, [26, 32, 84], .62); q = mix(q, hor, far); return q; };
  const lake = ((seed >> 3) & 1) === 1 && !wx.snow, focal = (seed >> 6) & 3;
  const rF = ridge(X0, X1, 450, 54, 3.4), rM = ridge(X0, X1, 530, 62, 4.2), rN = ridge(X0, X1, lake ? 690 : 625, 46, 3.1);
  const poly = r => r.concat([[X1 + 24, Y1 + 30], [X0 - 24, Y1 + 30]]);
  const hill = (r, col, a, far) => { const q = land(col, far); wash(poly(r), q, a, 6, .012); ctx.save(); path(poly(r)); ctx.clip(); const y0 = Math.min(...r.map(p => p[1])), g = ctx.createLinearGradient(0, y0, 0, y0 + 190); g.addColorStop(0, rgba(mix(q, [255, 255, 255], .25), .2)); g.addColorStop(1, rgba(mix(q, [30, 40, 80], .4), .25)); ctx.fillStyle = g; ctx.fillRect(X0, y0, X1 - X0, 260); ctx.restore(); };
  hill(rF, ground[2], .3, .42);
  const trees = (r, n, h0, col, far) => { for(let i = 0; i < n; i++){ const x = X0 + 20 + R() * (X1 - X0 - 40), y = ridgeY(r, x) + 6 + R() * 12, h = h0 * (.6 + R() * .7), cc = land(mix(col, [40, 90, 60], R() * .5), far); if(S === "winter" || wx.snow || R() < .55) pine(x, y, h, cc, S === "winter" || wx.snow); else broad(x, y, h, land(S === "autumn" ? pick([[214, 110, 50], [230, 160, 60], [180, 70, 50]]) : S === "spring" ? pick([[240, 170, 190], [150, 200, 110]]) : [96, 160, 78], far), cc); } };
  trees(rF, 40, 40, [70, 120, 96], .42);
  if(wx.fog) for(let i = 0; i < 2; i++) wash([[X0 - 20, 470 + i * 40], [X1 + 20, 450 + i * 40], [X1 + 20, 560 + i * 40], [X0 - 20, 580 + i * 40]], night ? [120, 126, 160] : [240, 240, 238], .22 * wx.fog, 4, .06, false);
  hill(rM, ground[1], .38, .18);
  const fx = (seed & 1) ? 260 + (seed >> 9) % 140 : 780 + (seed >> 9) % 160;
  if(focal === 1){ const y = ridgeY(rM, fx); lighthouse(fx, y + 6, night, .95); }
  else if(focal === 0){ cabin(fx, ridgeY(rM, fx) + 8, night, 1.15, wx.rain); }
  trees(rM, 26, 64, [60, 110, 88], .18);
  /* água ou colina da frente */
  if(lake){
    const wy = 610, wc = mix(hor, night ? [40, 60, 130] : [60, 120, 180], .55);
    const gl = ctx.createLinearGradient(0, wy, 0, Y1); gl.addColorStop(0, rgba(wc, .75)); gl.addColorStop(1, rgba(mix(wc, night ? [20, 28, 70] : [40, 84, 140], .6), .85)); ctx.fillStyle = gl; ctx.fillRect(X0, wy, X1 - X0, Y1 - wy);
    for(let i = 0; i < 3; i++) wash([[X0 - 20, wy], [X1 + 20, wy + 6], [X1 + 20, Y1 + 20], [X0 - 20, Y1 + 20]], wc, .1, 1, .01, false);
    if(night && wx.cloud < .88) { ctx.save(); ctx.globalAlpha = .6; blob(sx, wy + 60, 12, 60, [255, 240, 200], .14, 4, .1); ctx.restore(); }
    else if(!night && !wx.rain) blob(sx, wy + 50, 14, 50, [255, 236, 170], .12, 4, .1);
    for(let i = 0; i < 70; i++){ const x = X0 + R() * (X1 - X0), y = wy + 8 + R() * (Y1 - wy - 14), l = 20 + R() * 90; ctx.strokeStyle = rgba(night ? [190, 200, 255] : [255, 255, 255], .12 + R() * .2); ctx.lineWidth = .8 + R() * 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y + (R() - .5) * 4, x + l, y); ctx.stroke(); }
    if(focal === 2 || focal === 3) boat(X0 + 520 + (seed >> 11) % 200, wy + 40, night);
    wash([[X0 - 20, 690], [X0 + 200, 640], [X0 + 360, Y1 + 20], [X0 - 20, Y1 + 20]], land(ground[2], 0), .45, 5, .05);
    wash([[X1 + 20, 680], [X1 - 200, 650], [X1 - 340, Y1 + 20], [X1 + 20, Y1 + 20]], land(ground[2], 0), .45, 5, .05);
  } else {
    hill(rN, ground[0], .5, 0);
    trees(rN, 12, 104, [50, 100, 80], 0);
    if(focal === 2){ const x = 880, y = ridgeY(rN, x) + 12; if(S === "winter" || wx.snow) pine(x, y, 190, land([60, 110, 90], 0), true); else broad(x, y, 210, land(S === "autumn" ? [214, 110, 50] : S === "spring" ? [240, 170, 190] : [90, 158, 76], 0), land([60, 110, 80], 0)); }
    if(focal === 3){ cabin(300, ridgeY(rN, 300) + 10, night, 1.4, wx.rain); }
  }
  /* primeiro plano */
  const gcols = [land(ground[1], 0), land(ground[2], 0), land(mix(ground[0], [60, 100, 60], .3), 0)];
  for(let i = 0; i < 430; i++){ const x = X0 + R() * (X1 - X0), y = Y1 - R() * 150 * R(), h = 14 + R() * 40, lean = (R() - .5) * 18 + c.wd * .25; ctx.strokeStyle = rgba(pick(gcols), .5 + R() * .3); ctx.lineWidth = 1.2 + R() * 2.2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * .3, y - h * .6, x + lean, y - h * 1.5); ctx.stroke(); }
  if((S === "spring" || S === "summer") && !wx.snow) for(let i = 0; i < 34; i++){ const x = X0 + 20 + R() * (X1 - X0 - 40), y = Y1 - 14 - R() * 110, col = land(S === "spring" ? pick([[250, 190, 205], [255, 255, 240], [250, 220, 120]]) : pick([[240, 90, 70], [255, 220, 90], [250, 245, 235]]), 0), r = 4 + R() * 5; blob(x, y, r, r, col, .5, 3, .3); ctx.fillStyle = rgba(land([200, 130, 60], 0), .6); ctx.beginPath(); ctx.arc(x, y, r * .3, 0, TAU); ctx.fill(); }
  if(S === "autumn") for(let i = 0; i < 40; i++){ const x = X0 + R() * (X1 - X0), y = Y0 + 200 + R() * 560; ctx.save(); ctx.translate(x, y); ctx.rotate(R() * TAU); blob(0, 0, 7, 3.2, land(pick([[214, 110, 50], [230, 160, 60], [190, 70, 50]]), 0), .6, 3, .2); ctx.restore(); }
  if(wx.snow || S === "winter") for(let i = 0; i < 16; i++) blob(X0 + R() * (X1 - X0), Y1 - 10 - R() * 70, 30 + R() * 70, 8 + R() * 14, [250, 252, 255], .35, 4, .25);
  /* chuva, neve, relâmpago */
  if(wx.rain){ const n = Math.round(300 * wx.rain), ang = .2 + c.wd * .006; for(let i = 0; i < n; i++){ const x = X0 + R() * (X1 - X0 + 200) - 100, y = Y0 + R() * (Y1 - Y0), l = 40 + R() * 60; ctx.strokeStyle = rgba(night ? [196, 206, 250] : (R() < .5 ? [255, 255, 255] : [96, 112, 140]), (night ? .22 : .2) * (.5 + wx.rain * .5)); ctx.lineWidth = .8 + R() * 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * ang, y + l); ctx.stroke(); } wash([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]], night ? [90, 96, 140] : [150, 164, 184], .1 * wx.rain, 2, .03, false); }
  if(wx.snow){ const n = Math.round(240 * wx.snow); for(let i = 0; i < n; i++){ const x = X0 + R() * (X1 - X0), y = Y0 + R() * (Y1 - Y0), r = 1.4 + R() * R() * 4.6; ctx.fillStyle = rgba([255, 255, 255], .5 + R() * .45); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); if(r > 3.4){ ctx.strokeStyle = rgba([150, 170, 210], .25); ctx.lineWidth = .8; ctx.stroke(); } } }
  if(wx.storm){ let x = 300 + (seed % 600), y = Y0 + 60; const pts = [[x, y]]; while(y < 560){ x += (R() - .5) * 90; y += 40 + R() * 40; pts.push([x, y]); }
    ctx.lineJoin = "round"; for(const [w, a, col] of [[18, .1, [255, 240, 190]], [8, .25, [255, 245, 210]], [3, .95, [255, 255, 245]]]){ ctx.strokeStyle = rgba(col, a); ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); } glow(pts[1][0], pts[1][1], 240, [255, 245, 210], .2); }
  /* textura da aquarela: granulação, respingos, grafite */
  for(let i = 0; i < 9000; i++){ const x = X0 + R() * (X1 - X0), y = Y0 + R() * (Y1 - Y0); ctx.fillStyle = R() < .5 ? "rgba(70,50,90,.05)" : "rgba(255,255,255,.12)"; ctx.fillRect(x, y, 1 + R() * 1.6, 1 + R() * 1.6); }
  ctx.restore();
  const sp = [top, mid, hor, ground[1]];
  for(let i = 0; i < 36; i++){ const a = R() * TAU, d = R(), x = W / 2 + Math.cos(a) * (560 + d * 40), y = H / 2 + Math.sin(a) * (360 + d * 36), r = .8 + R() * R() * 5; if(x < 12 || x > W - 12 || y < 12 || y > H - 12) continue; ctx.fillStyle = rgba(night ? mix(pick(sp), [40, 40, 100], .2) : pick(sp), .35 + R() * .3); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = rgba(mix(mid, [60, 50, 110], .35), .22); ctx.lineWidth = 1.3; path(frame); ctx.stroke();
  /* grafite do desenho por baixo */
  ctx.save(); path(frame); ctx.clip(); ctx.strokeStyle = "rgba(70,62,84,.18)"; ctx.lineWidth = .8; for(const r of [rF, rM, rN]){ ctx.beginPath(); r.forEach((p, i) => i ? ctx.lineTo(p[0] + (R() - .5) * 1.6, p[1] + (R() - .5) * 1.6) : ctx.moveTo(p[0], p[1])); ctx.stroke(); } ctx.restore();
  return {top, mid, hor, ground, sx, sy};
}

/* ---------- papel ---------- */
let grainTile = null;
function grain(){
  if(grainTile) return grainTile; const t = document.createElement("canvas"); t.width = t.height = 256; const g = t.getContext("2d"), im = g.createImageData(256, 256), r = mb(77);
  for(let i = 0; i < im.data.length; i += 4){ const v = r(); if(v > .6){ im.data[i] = 110; im.data[i + 1] = 88; im.data[i + 2] = 70; im.data[i + 3] = (v - .6) * 70; } else if(v < .1){ im.data[i] = 255; im.data[i + 1] = 253; im.data[i + 2] = 245; im.data[i + 3] = 60; } }
  g.putImageData(im, 0, 0); return grainTile = t;
}

/* ---------- selo, carimbo, lacre, bilhete ---------- */
function wrap(text, maxW){ const words = String(text).split(/\s+/), out = []; let cur = ""; for(const w of words){ const t = cur ? cur + " " + w : w; if(ctx.measureText(t).width > maxW && cur){ out.push(cur); cur = w; } else cur = t; } if(cur) out.push(cur); return out; }
function symbol(k, night, x, y, s){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if(k === "clear" && night) moonDisc(0, 0, 26, .2, 0);
  else if(k === "clear" || k === "part"){ glow(0, 0, 70, [255, 235, 160], .5); blob(0, 0, 24, 24, [250, 200, 80], .35, 5, .1); blob(0, 0, 17, 17, [255, 236, 150], .5, 3, .08); if(k === "part") blob(14, 12, 28, 16, [255, 255, 255], .7, 4, .2); }
  else if(k === "rain"){ blob(0, -10, 28, 15, [150, 164, 190], .5, 4, .2); for(let i = -2; i <= 2; i++){ ctx.strokeStyle = rgba([90, 130, 200], .8); ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(i * 11, 8); ctx.lineTo(i * 11 - 5, 24); ctx.stroke(); } }
  else if(k === "snow"){ ctx.strokeStyle = rgba([110, 150, 210], .9); ctx.lineWidth = 3; ctx.lineCap = "round"; for(let i = 0; i < 3; i++){ ctx.beginPath(); ctx.moveTo(-26 * Math.cos(i * 1.047), -26 * Math.sin(i * 1.047)); ctx.lineTo(26 * Math.cos(i * 1.047), 26 * Math.sin(i * 1.047)); ctx.stroke(); } }
  else if(k === "storm"){ blob(0, -12, 28, 15, [96, 102, 140], .55, 4, .2); ctx.fillStyle = rgba([255, 214, 70], .95); ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(-10, 16); ctx.lineTo(0, 16); ctx.lineTo(-6, 32); ctx.lineTo(12, 10); ctx.lineTo(2, 10); ctx.closePath(); ctx.fill(); }
  else { for(let i = -1; i <= 1; i++){ ctx.strokeStyle = rgba([130, 140, 170], .8); ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-26, i * 13); ctx.bezierCurveTo(-10, i * 13 - 8, 10, i * 13 + 8, 26, i * 13); ctx.stroke(); } }
  ctx.restore();
}
function stampArt(c, o, pal){
  const sw = 168, sh = 204, S = 2, cv = document.createElement("canvas"); cv.width = sw * S; cv.height = sh * S; const g = cv.getContext("2d"), keep = ctx; ctx = g; g.scale(S, S);
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, sw, sh);
  const gr = g.createLinearGradient(0, 14, 0, sh - 14); gr.addColorStop(0, rgba(pal.top, .9)); gr.addColorStop(1, rgba(pal.hor, .9)); g.fillStyle = gr; g.fillRect(14, 14, sw - 28, sh - 28);
  const rs = R; R = mb(c.s ^ 0x51); symbol(c.wx.k, o.night, sw / 2, 78, 1.35);
  g.fillStyle = rgba(o.night ? [255, 248, 230] : [60, 50, 90], .9); g.font = "700 40px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.fillText(Number.isFinite(c.t) && c.t > -99 ? Math.round(c.t) + "°" : "OD", sw / 2, sh - 44);
  g.font = "600 11px Outfit, system-ui, sans-serif"; g.fillText(["BRASIL · OD", "ONLINE · OD", "ONLINE · OD"][0], sw / 2, sh - 24);
  g.strokeStyle = rgba(o.night ? [255, 248, 230] : [60, 50, 90], .55); g.lineWidth = 1.2; g.strokeRect(14, 14, sw - 28, sh - 28);
  R = rs; ctx = keep;
  /* serrilha */
  g.globalCompositeOperation = "destination-out"; const n = 11, m = 8;
  for(let i = 0; i <= n; i++){ const x = i * sw / n; g.beginPath(); g.arc(x, 0, 5.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x, sh, 5.5, 0, TAU); g.fill(); }
  for(let i = 0; i <= m; i++){ const y = i * sh / m; g.beginPath(); g.arc(0, y, 5.5, 0, TAU); g.fill(); g.beginPath(); g.arc(sw, y, 5.5, 0, TAU); g.fill(); }
  return cv;
}
function postmark(c, o, x, y, r, L){
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.18); ctx.globalCompositeOperation = "multiply";
  const ink = o.night ? [214, 226, 255] : [176, 60, 56]; if(o.night) ctx.globalCompositeOperation = "source-over"; ctx.strokeStyle = rgba(ink, .62); ctx.fillStyle = rgba(ink, .72); ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, r - 11, 0, TAU); ctx.stroke();
  const mo = L.months[+c.d.slice(5, 7) - 1].slice(0, 3).toUpperCase(), top = "ONLINE DESKTOP", bot = L.stamp;
  ctx.font = "700 17px Outfit, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const step = .15, arc = (t, rad, bottom) => { for(let i = 0; i < t.length; i++){ const th = (i - (t.length - 1) / 2) * step; ctx.save(); if(bottom){ ctx.rotate(-th); ctx.translate(0, rad + 6); } else { ctx.rotate(th); ctx.translate(0, -rad); } ctx.fillText(t[i], 0, 0); ctx.restore(); } };
  arc(top, r - 22, false); arc(bot, r - 22, true);
  ctx.font = "800 28px Outfit, system-ui, sans-serif"; ctx.fillText(c.d.slice(8, 10) + " " + mo, 0, -6); ctx.font = "700 20px Outfit, system-ui, sans-serif"; ctx.fillText(c.d.slice(0, 4), 0, 22);
  ctx.lineWidth = 3; ctx.lineCap = "round"; for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.moveTo(-r - 20, -24 + i * 16); const s = -r - 20; for(let j = 1; j <= 5; j++) ctx.lineTo(s - j * 26, -24 + i * 16 + (j % 2 ? -4 : 4)); ctx.stroke(); }
  ctx.restore();
}
function seal(c, o, x, y, r, L){
  ctx.save(); ctx.translate(x, y);
  const base = o.night ? [48, 52, 120] : [168, 54, 62];
  ctx.fillStyle = "rgba(40,20,40,.3)"; path(blobPts(5, 8, r, r, 24, .08)); ctx.fill();
  ctx.fillStyle = rgba(base, 1); path(blobPts(0, 0, r, r, 26, .1)); ctx.fill();
  const gl = ctx.createRadialGradient(-r * .35, -r * .4, 2, 0, 0, r * 1.1); gl.addColorStop(0, "rgba(255,255,255,.35)"); gl.addColorStop(.5, "rgba(255,255,255,0)"); gl.addColorStop(1, "rgba(0,0,0,.25)"); ctx.fillStyle = gl; ctx.fill();
  ctx.strokeStyle = rgba(mix(base, [0, 0, 0], .3), .8); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * .8, 0, TAU); ctx.stroke();
  const rs = R; R = mb(1); ctx.save(); ctx.translate(0, -4); ctx.beginPath(); ctx.arc(0, 0, r * .42, 0, TAU); ctx.clip();
  const p = c.moon, k = Math.cos(p * TAU), waxing = p < .5, rad = r * .42;
  ctx.fillStyle = rgba(mix(base, [0, 0, 0], .35), 1); ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
  ctx.fillStyle = rgba(mix(base, [255, 235, 210], .8), 1); ctx.beginPath(); ctx.moveTo(0, -rad); ctx.arc(0, 0, rad, -Math.PI / 2, Math.PI / 2, !waxing); ctx.ellipse(0, 0, Math.abs(rad * k), rad, 0, Math.PI / 2, -Math.PI / 2, waxing ? k > 0 : k < 0); ctx.closePath(); ctx.fill();
  ctx.restore(); R = rs;
  ctx.fillStyle = rgba(mix(base, [255, 235, 210], .8), .95); ctx.font = "700 " + (L.phase.length > 9 ? 10 : 12) + "px Outfit, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText(L.phase.toUpperCase(), 0, r * .68, r * 1.5);
  ctx.restore();
}
function fit(t, wt, sz, maxW, x, y){ let z = sz; do{ ctx.font = wt + " " + z + "px Caveat, 'Segoe Script', cursive"; z -= 1; }while(ctx.measureText(t).width > maxW && z > 14); ctx.fillText(t, x, y); }
function note(c, o, L, x, y){
  const w = 380, h = 170; ctx.save(); ctx.translate(x, y); ctx.rotate(-.035);
  ctx.fillStyle = "rgba(40,30,70,.28)"; ctx.fillRect(7, 11, w, h);
  ctx.fillStyle = "#fffaee"; ctx.fillRect(0, 0, w, h);
  const gp = ctx.createPattern(grain(), "repeat"); ctx.globalAlpha = .5; ctx.fillStyle = gp; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(120,140,190,.28)"; ctx.lineWidth = 1; for(let i = 0; i < 5; i++){ ctx.beginPath(); ctx.moveTo(18, 78 + i * 28); ctx.lineTo(w - 18, 78 + i * 28); ctx.stroke(); }
  const ink = o.night ? "#2c2f6a" : "#3b3350";
  ctx.fillStyle = ink; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  fit(L.date, 700, 34, w - 44, 22, 44);
  ctx.fillStyle = o.night ? "#4a4f90" : "#6a5f86"; fit(L.line, 500, 24, w - 44, 22, 66); ctx.fillStyle = ink;
  ctx.fillStyle = ink; ctx.font = "500 27px Caveat, 'Segoe Script', cursive"; const ls = wrap(c.m || "", w - 44).slice(0, 2); ls.forEach((t, i) => ctx.fillText(t, 22, 102 + i * 28));
  const tape = (tx, ty, rot) => { ctx.save(); ctx.translate(tx, ty); ctx.rotate(rot); ctx.fillStyle = o.night ? "rgba(150,170,255,.55)" : "rgba(250,205,120,.7)"; ctx.beginPath(); ctx.moveTo(-36, -13); for(let i = 0; i < 6; i++) ctx.lineTo(-36 + (i % 2 ? 2 : -1), -13 + i * 5.2); ctx.lineTo(-36, 13); ctx.lineTo(36, 13); for(let i = 5; i >= 0; i--) ctx.lineTo(36 + (i % 2 ? -2 : 1), -13 + i * 5.2); ctx.lineTo(36, -13); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); };
  tape(40, 2, -.5); tape(w - 40, 2, .5);
  ctx.restore();
}

/* ---------- API ---------- */
async function fonts(){ try{ if(document.fonts && document.fonts.load){ await Promise.race([Promise.all([document.fonts.load("700 30px Caveat"), document.fonts.load("500 24px Caveat"), document.fonts.load("700 20px Outfit")]), new Promise(r => setTimeout(r, 2500))]); } }catch(e){} }
function texts(c){
  const li = LI(c.l), dt = new Date(+c.d.slice(0, 4), +c.d.slice(5, 7) - 1, +c.d.slice(8, 10));
  const months = []; for(let m = 0; m < 12; m++) months.push(new Date(2024, m, 1).toLocaleDateString(c.l, {month:"long"}));
  const date = dt.toLocaleDateString(c.l, {weekday:"long", day:"numeric", month:"long"});
  const wk = WL[c.wx.k === "clear" && c.w === -1 ? "unk" : c.wx.k][li], tmp = Number.isFinite(c.t) && c.t > -99 ? " · " + Math.round(c.t) + "°" + (Number.isFinite(c.lo) && c.lo > -99 ? " (" + Math.round(c.lo) + "°–" + Math.round(c.hi) + "°)" : "") : "";
  return {months, date:date.charAt(0).toUpperCase() + date.slice(1), line:wk + tmp, phase:PH[phaseIdx(c.moon)][li].replace(/^Lua |^Luna |^Moon /, ""), stamp:["CARTÃO-POSTAL", "POSTCARD", "TARJETA POSTAL"][li], season:SEAS[c.season][li], foot:SEAS[c.season][li] + (c.u > 0 ? " · " + (c.u >= 60 ? Math.floor(c.u / 60) + "h" + String(c.u % 60).padStart(2, "0") : c.u + " min") + " " + ["no OD", "in OD", "en OD"][li] : "") + " · OnlineDesktop"};
}
function prepare(card){
  const c = Object.assign({}, card); c.s = c.s >>> 0 || hash(c.d); c.l = c.l || "pt-BR"; c.h = c.h || -1; c.w = c.w === undefined ? -1 : c.w; c.t = c.t === undefined ? -999 : c.t; c.wd = c.wd || 0; c.moon = moonPhase(c.d); c.season = season(c.d, c.h);
  c.wx = wxOf(c.w, mb(c.s ^ 0x77)); return c;
}
/* pinta o cartão no canvas (1200×800 lógicos; "scale" só reduz). Retorna uma promessa. */
async function render(canvas, card, opt){
  opt = opt || {}; const c = prepare(card), night = opt.night === undefined ? !!c.n : !!opt.night, sc = opt.scale || 1;
  await fonts();
  canvas.width = Math.round(W * sc); canvas.height = Math.round(H * sc); ctx = canvas.getContext("2d"); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  R = mb(c.s + (night ? 7919 : 0));
  const L = texts(c), o = {night};
  ctx.fillStyle = night ? "#f1ecdf" : "#fbf8ef"; ctx.fillRect(0, 0, W, H);
  const pal = paintScene(c, o);
  /* papel por cima: grão e fibras */
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = .55; ctx.fillStyle = ctx.createPattern(grain(), "repeat"); ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); const rf = mb(5); ctx.strokeStyle = "rgba(120,100,80,.05)"; ctx.lineWidth = 1; for(let i = 0; i < 300; i++){ const x = rf() * W, y = rf() * H, a = rf() * 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + .6) * 18, y + Math.sin(a + .6) * 18); ctx.stroke(); } ctx.restore();
  /* peças do cartão */
  const st = stampArt(c, o, pal); ctx.save(); ctx.translate(W - 262, 40); ctx.rotate(.05); ctx.shadowColor = "rgba(30,20,60,.35)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; ctx.drawImage(st, 0, 0, 168, 204); ctx.restore();
  postmark(c, o, W - 306, 168, 78, L);
  note(c, o, L, 64, H - 226);
  seal(c, o, W - 150, H - 110, 62, L);
  ctx.save(); ctx.font = "600 15px Outfit, system-ui, sans-serif"; ctx.fillStyle = "rgba(70,60,90,.55)"; ctx.textAlign = "right"; ctx.fillText(L.foot, W - 24, H - 18); ctx.restore();
  return {night, L};
}
window.PostaisPaint = {render, prepare, texts, moonPhase, season, wxOf, W, H, hash};
})();
