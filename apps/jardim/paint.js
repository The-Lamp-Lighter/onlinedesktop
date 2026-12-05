/* Jardim — pintor de aquarela das plantas. Recebe só números (espécie, semente, pontos de cuidado, sede) e pinta de novo, sempre igual. */
(function(){
const TAU = Math.PI * 2, W = 800, H = 1000;
let g, R;
const mb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgba = (c, a) => "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + Math.max(0, Math.min(1, a)) + ")";
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const rr = (a, b) => a + R() * (b - a);
const ease = t => t * t * (3 - 2 * t);
const dark = (c, k) => [c[0] * k, c[1] * k * .98, c[2] * k * 1.03];

const SP = {
  girassol: {n:["Girassol","Sunflower","Girasol"], leaf:"heart", lc:[84,146,72], pc:[[244,186,36],[252,216,88]], cc:[92,56,30], H:560, nl:8, pot:[205,124,88], fl:"sun"},
  margarida:{n:["Margarida","Daisy","Margarita"], leaf:"lance", lc:[92,156,92], pc:[[250,250,246],[238,242,250]], cc:[244,198,58], H:470, nl:6, pot:[238,224,198], fl:"daisy"},
  tulipa:   {n:["Tulipa","Tulip","Tulipán"], leaf:"basal", lc:[96,160,112], pc:[[226,76,108],[246,142,156]], cc:[60,40,50], H:480, nl:3, pot:[150,178,152], fl:"tulip"},
  papoula:  {n:["Papoula","Poppy","Amapola"], leaf:"lance", lc:[110,160,96], pc:[[222,56,44],[240,112,72]], cc:[40,30,36], H:520, nl:6, pot:[122,152,198], fl:"poppy"},
  lavanda:  {n:["Lavanda","Lavender","Lavanda"], leaf:"thin", lc:[128,158,126], pc:[[142,112,196],[182,150,228]], cc:[0,0,0], H:520, nl:9, pot:[205,124,88], fl:"lav"},
  hortensia:{n:["Hortênsia","Hydrangea","Hortensia"], leaf:"heart", lc:[76,138,92], pc:[[112,146,226],[172,140,222],[232,150,192]], cc:[0,0,0], H:440, nl:6, pot:[238,224,198], fl:"hyd"}
};

function deform(pts, depth, amt){
  let p = pts;
  for(let d = 0; d < depth; d++){ const q = []; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; q.push(a); const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; const o = (R() - .5) * amt * L * .5; q.push([(a[0] + b[0]) / 2 - dy / L * o, (a[1] + b[1]) / 2 + dx / L * o]); } p = q; amt *= .6; }
  return p;
}
function path(p){ g.beginPath(); const n = p.length; g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2); for(let i = 0; i < n; i++){ const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); }
function wash(pts, col, a, o){
  o = o || {}; const L = o.layers || 4, jit = o.jit != null ? o.jit : .35;
  for(let l = 0; l < L; l++){ const p = deform(pts, 2, jit); path(p); g.fillStyle = rgba(mix(col, o.col2 || col, l / L), a * (.55 + R() * .7)); g.fill(); }
  if(o.edge !== 0){ const p = deform(pts, 2, jit * .5); path(p); g.strokeStyle = rgba(dark(col, .72), a * 1.5); g.lineWidth = o.ew || 1.4; g.stroke(); }
}
function xf(pts, x, y, ang, sx, sy){ const c = Math.cos(ang), s = Math.sin(ang); return pts.map(p => [x + (p[0] * sx) * c - (p[1] * sy) * s, y + (p[0] * sx) * s + (p[1] * sy) * c]); }
function leafShape(len, wid, type){
  const up = [], dn = [], N = 8, ex = type === "heart" ? .62 : type === "thin" ? 1.5 : type === "lance" ? 1.2 : .85;
  for(let i = 0; i <= N; i++){ const t = i / N, y = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, type === "heart" ? .75 : 1)), ex) * (1 - (type === "heart" ? .1 : .3) * t); up.push([len * t, -y]); dn.unshift([len * t, y]); }
  return up.concat(dn.slice(1, -1));
}
function petalShape(len, wid, round){
  const up = [], dn = [], N = 8;
  for(let i = 0; i <= N; i++){ const t = i / N, y = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, .8)), round ? .55 : .8) * (.45 + .55 * t); up.push([len * t, -y]); dn.unshift([len * t, y]); }
  return up.concat(dn.slice(1, -1));
}
function bez(a, b, c, d, t){ const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; }
function stroke(pts, col, w, a){
  for(let k = 0; k < 3; k++){ g.beginPath(); pts.forEach((p, i) => { const jx = (R() - .5) * 1.6, jy = (R() - .5) * 1.6; i ? g.lineTo(p[0] + jx, p[1] + jy) : g.moveTo(p[0] + jx, p[1] + jy); }); g.strokeStyle = rgba(mix(col, dark(col, .7), k / 3), a); g.lineWidth = w * (1 - k * .22); g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); }
}

function background(night, seasonTint){
  g.fillStyle = "#f6f0e2"; g.fillRect(0, 0, W, H);
  const top = night ? [58, 62, 112] : [252, 238, 218], bot = night ? [118, 104, 156] : [214, 232, 222];
  const m = 34, x0 = m, x1 = W - m, y0 = m, y1 = H - m;
  for(let l = 0; l < 6; l++){
    const edge = deform([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 3, .05);
    path(edge); const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgba(top, .2)); gr.addColorStop(1, rgba(bot, .2)); g.fillStyle = gr; g.fill();
  }
  // manchas de cor soltas
  for(let i = 0; i < 9; i++){ const c = mix(top, bot, R()), x = rr(80, W - 80), y = rr(80, H - 260), r = rr(90, 230); wash(Array.from({length:10}, (_, k) => [x + Math.cos(k / 10 * TAU) * r * rr(.7, 1.2), y + Math.sin(k / 10 * TAU) * r * rr(.7, 1.1)]), c, night ? .08 : .15, {layers:3, edge:0, jit:.5}); }
  // sol ou lua
  const sc = night ? [240, 236, 214] : [255, 214, 140], sx = rr(150, 250), sy = rr(130, 190);
  for(let k = 0; k < 4; k++) wash(Array.from({length:12}, (_, i) => [sx + Math.cos(i / 12 * TAU) * (90 - k * 18), sy + Math.sin(i / 12 * TAU) * (90 - k * 18)]), sc, .1 + k * .03, {layers:2, edge:0, jit:.3});
  if(night) for(let i = 0; i < 40; i++){ g.fillStyle = rgba([255, 250, 225], rr(.25, .7)); g.beginPath(); g.arc(rr(60, W - 60), rr(60, 560), rr(.8, 2), 0, TAU); g.fill(); }
  if(seasonTint){ wash([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], seasonTint, .05, {layers:2, edge:0, jit:.05}); }
  // moldura: borda do papel
  g.save(); g.globalCompositeOperation = "destination-over"; g.restore();
}
function shelf(night){
  const c = night ? [92, 70, 80] : [176, 134, 100];
  wash([[120, 928], [690, 924], [696, 960], [116, 964]], c, .22, {layers:5, jit:.15});
  for(let i = 0; i < 18; i++){ const y = rr(932, 960); g.beginPath(); g.moveTo(rr(130, 300), y); g.lineTo(rr(400, 680), y + rr(-2, 2)); g.strokeStyle = rgba(dark(c, .7), .08); g.lineWidth = rr(.6, 1.4); g.stroke(); }
}
function pot(col, night){
  const cx = 400, top = 810, bot = 930;
  const body = [[cx - 118, top], [cx + 118, top], [cx + 92, bot], [cx - 92, bot]];
  wash(body, col, .26, {layers:5, jit:.12});
  wash([[cx - 118, top], [cx - 70, top], [cx - 58, bot], [cx - 92, bot]], dark(col, .8), .12, {layers:2, edge:0, jit:.1});
  wash([[cx + 40, top + 8], [cx + 80, top + 8], [cx + 66, bot - 8], [cx + 34, bot - 8]], mix(col, [255, 245, 230], .55), .16, {layers:2, edge:0, jit:.1});
  wash([[cx - 130, top - 26], [cx + 130, top - 26], [cx + 124, top + 12], [cx - 124, top + 12]], dark(col, .94), .28, {layers:4, jit:.12});
  wash([[cx - 112, top - 26], [cx + 112, top - 26], [cx + 100, top - 8], [cx - 100, top - 8]], night ? [40, 28, 28] : [86, 58, 40], .32, {layers:3, edge:0, jit:.15});
}
function leaf(x, y, len, wid, ang, col, type, wilt, dew, rec){
  ang += wilt * (Math.cos(ang) >= 0 ? 1 : -1) * .9;
  const sh = leafShape(len, wid, type), c = mix(col, [176, 150, 70], wilt * .55);
  wash(xf(sh, x, y, ang, 1, 1), c, .17, {layers:4, col2:mix(c, [60, 120, 70], .35), jit:.3});
  const tipx = x + Math.cos(ang) * len * .96, tipy = y + Math.sin(ang) * len * .96;
  g.beginPath(); g.moveTo(x, y); g.lineTo(tipx, tipy); g.strokeStyle = rgba(mix(c, [235, 245, 210], .55), .35); g.lineWidth = 1.4; g.stroke();
  if(rec) rec.push([x + Math.cos(ang) * len * .55, y + Math.sin(ang) * len * .55 - wid * .2]);
}
function petalRing(x, y, n, len, wid, c1, c2, rot, round, a, spread){
  for(let i = 0; i < n; i++){ const an = rot + i / n * TAU + (R() - .5) * .12, l = len * rr(.9, 1.08), sh = petalShape(l, wid, round);
    const c = mix(c1, c2, R()); wash(xf(sh, x + Math.cos(an) * (spread || 0), y + Math.sin(an) * (spread || 0), an, 1, 1), c, a, {layers:3, col2:c2, jit:.3}); }
}
function dots(x, y, r, n, col, a, rad){ for(let i = 0; i < n; i++){ const t = i * 2.39996, d = Math.sqrt((i + .5) / n) * r; g.fillStyle = rgba(mix(col, [255, 236, 190], R() * .4), a); g.beginPath(); g.arc(x + Math.cos(t) * d, y + Math.sin(t) * d, rad || 2.2, 0, TAU); g.fill(); } }

function flower(sp, d, x, y, o, tilt, wilt){
  const open = o, S = SP[sp];
  g.save(); g.translate(x, y); g.rotate(tilt); const FS = d.fl === 'tulip' ? 2 : d.fl === 'hyd' ? 1.5 : d.fl === 'daisy' ? 1.9 : 1.65; g.scale(FS, FS); x = 0; y = 0;
  const sepal = [86, 142, 84];
  if(d.fl === "sun"){
    if(open < .3){ wash(Array.from({length:12}, (_, i) => [Math.cos(i / 12 * TAU) * 30, Math.sin(i / 12 * TAU) * 32 - 4]), sepal, .2, {layers:4}); petalRing(0, -8, 8, 14, 7, d.pc[0], d.pc[1], -Math.PI / 2, false, .15, 22); }
    else { petalRing(0, 0, 21, 56 + 40 * open, 15, d.pc[0], d.pc[1], R() * 6, false, .16, 22); petalRing(0, 0, 17, 46 + 30 * open, 13, d.pc[1], d.pc[0], R() * 6, false, .13, 20);
      const r = 20 + 22 * open; wash(Array.from({length:14}, (_, i) => [Math.cos(i / 14 * TAU) * r, Math.sin(i / 14 * TAU) * r]), d.cc, .3, {layers:5, col2:[140, 90, 40]}); dots(0, 0, r * .9, 60, [210, 160, 70], .5, 2); }
  } else if(d.fl === "daisy"){
    if(open < .3){ wash(Array.from({length:10}, (_, i) => [Math.cos(i / 10 * TAU) * 15, Math.sin(i / 10 * TAU) * 17]), sepal, .22, {layers:3}); petalRing(0, -5, 6, 10, 5, d.pc[0], d.pc[1], -Math.PI / 2, false, .12, 12); }
    else { petalRing(0, 0, 15, 30 + 34 * open, 8, d.pc[0], d.pc[1], R() * 6, false, .2, 10); wash(Array.from({length:10}, (_, i) => [Math.cos(i / 10 * TAU) * (11 + 8 * open), Math.sin(i / 10 * TAU) * (11 + 8 * open)]), d.cc, .4, {layers:4}); }
  } else if(d.fl === "tulip"){
    const w = 22 + 16 * open, h = 52 + 14 * open, c1 = d.pc[0], c2 = d.pc[1];
    const back = Array.from({length:12}, (_, i) => { const t = i / 11; return [-w * Math.sin(Math.PI * t) * (1 - t * .1) * .9 - t * 0, -h * t * .96 + h * .1]; });
    const cup = (dx, sx, col, a) => { const pts = [[dx - w * sx, 0], [dx - w * sx * 1.05, -h * .45], [dx - w * sx * .55 - open * 8, -h], [dx, -h * 1.06 - open * 6], [dx + w * sx * .55 + open * 8, -h], [dx + w * sx * 1.05, -h * .45], [dx + w * sx, 0], [dx, 8]]; wash(pts, col, a, {layers:4, col2:c2, jit:.18}); };
    cup(-open * 9, .8, c1, .17); cup(open * 9, .8, c1, .17); cup(0, .78, mix(c1, c2, .4), .2);
    wash([[0, -h * 1.06], [-w * .35, -h * .35], [0, 0], [w * .35, -h * .35]], c2, .08, {layers:2, edge:0});
  } else if(d.fl === "poppy"){
    if(open < .3){ wash(Array.from({length:10}, (_, i) => [Math.cos(i / 10 * TAU) * 16, Math.sin(i / 10 * TAU) * 22 - 6]), [118, 132, 80], .22, {layers:3}); wash([[-8, -14], [0, -34], [8, -14]], d.pc[0], .18, {layers:2}); }
    else { for(let i = 0; i < 4; i++){ const an = i / 4 * TAU + .4; const sh = petalShape(60 + 30 * open, 54, true); wash(xf(sh, 0, 0, an, 1, 1), mix(d.pc[0], d.pc[1], i % 2 * .5), .2, {layers:4, col2:d.pc[1], jit:.4}); }
      wash(Array.from({length:9}, (_, i) => [Math.cos(i / 9 * TAU) * 13, Math.sin(i / 9 * TAU) * 13]), d.cc, .5, {layers:3}); for(let i = 0; i < 16; i++){ const a = R() * TAU, r = rr(14, 24); g.strokeStyle = rgba(d.cc, .5); g.lineWidth = 1; g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); } }
  } else if(d.fl === "hyd"){
    const r = 28 + 62 * open, n = 14 + Math.floor(open * 40);
    if(open < .3) wash(Array.from({length:12}, (_, i) => [Math.cos(i / 12 * TAU) * r * 1.1, Math.sin(i / 12 * TAU) * r]), sepal, .22, {layers:4});
    for(let i = 0; i < n; i++){ const a = R() * TAU, dd = Math.sqrt(R()) * r, px = Math.cos(a) * dd, py = Math.sin(a) * dd * .9, cc = d.pc[Math.floor(R() * d.pc.length)], k = 9 + R() * 8;
      if(open < .3) continue; petalRing(px, py, 4, k, k * .6, cc, mix(cc, [255, 255, 255], .35), R() * 3, true, .15, 1); g.fillStyle = rgba([255, 245, 200], .6); g.beginPath(); g.arc(px, py, 1.6, 0, TAU); g.fill(); }
  }
  g.restore();
}
function lavSpike(x0, y0, x1, y1, open, d, droop){
  const n = 5 + Math.floor(open * 15);
  for(let i = 0; i < n; i++){ const t = i / 18, px = x1 + (x0 - x1) * t * .35 + (R() - .5) * 2, py = y1 + (y0 - y1) * t * .26 * 1.1 + i * 3; const sz = (11 - t * 3) * 1.9;
    for(const sd of [-1, 1]){ const c = mix(d.pc[0], d.pc[1], R()); wash(xf(petalShape(sz * 1.4, sz * .62, true), px, py, -Math.PI / 2 + sd * .8 + droop * .3, 1, 1), c, .22, {layers:2, jit:.2}); } }
  const c = mix(d.pc[0], d.pc[1], .5); wash(xf(petalShape(14, 7, true), x1, y1 - 2, -Math.PI / 2, 1, 1), c, .25, {layers:2});
}

function render(canvas, plant, opt){
  opt = opt || {}; const sc = opt.scale || 1; canvas.width = W * sc; canvas.height = H * sc + (opt.caption ? 70 * sc : 0);
  g = canvas.getContext("2d"); g.setTransform(sc, 0, 0, sc, 0, 0);
  const d = SP[plant.sp] || SP.girassol, seed = hash(plant.sp + (plant.seed || "x")); R = mb(seed);
  const pts = Math.max(0, plant.pts || 0), wilt = cl(opt.wilt || 0, 0, 1), night = !!opt.night;
  background(night, opt.tint || null); shelf(night);
  const g0 = cl(pts / 14, 0, 1), open = cl((pts - 12) / 8, 0, 1), bx = 400, by = 812;
  const dew = [];
  // vaso atrás da planta? o vaso fica na frente do caule, então desenhamos a planta primeiro e o vaso depois
  const sway = (R() - .5) * 60, lean = wilt * 90 * (R() < .5 ? -1 : 1);
  const hgt = pts < 1 ? 0 : 36 + (d.H - 36) * ease(g0);
  const top = [bx + sway + lean, by - hgt], mid1 = [bx + sway * .2, by - hgt * .35], mid2 = [bx + sway * 1.3 + lean * .4, by - hgt * .72];
  const stemPts = []; for(let i = 0; i <= 26; i++) stemPts.push(bez([bx, by + 6], mid1, mid2, top, i / 26));
  const leafCol = d.lc;
  if(pts < 1){
    // semente enterrada: um montinho
    wash([[bx - 52, by + 8], [bx - 26, by - 18], [bx + 20, by - 20], [bx + 54, by + 8]], [96, 66, 46], .3, {layers:5, jit:.2});
    wash(Array.from({length:8}, (_, i) => [bx + 2 + Math.cos(i / 8 * TAU) * 9, by - 4 + Math.sin(i / 8 * TAU) * 6]), [160, 120, 70], .45, {layers:3});
  } else {
    const sw = 7 + 8 * g0;
    if(d.fl === "lav"){
      const tops = [[top, 0], [[bx - 70 - wilt * 40, by - hgt * .78], -1], [[bx + 74 + lean * .5, by - hgt * .82], 1]];
      tops.forEach(([tp, k], i) => { const sp2 = []; for(let j = 0; j <= 20; j++) sp2.push(bez([bx + k * 8, by + 6], [bx + k * 20, by - hgt * .3], [tp[0] - k * 10, by - hgt * .6], tp, j / 20)); stroke(sp2, [120, 150, 110], 4.5, .55); if(open > 0 || pts > 8) lavSpike(tp[0], tp[1] + 120, tp[0], tp[1], open, d, wilt); });
      const nl = Math.floor(d.nl * cl(pts / 7, .2, 1));
      for(let i = 0; i < nl; i++){ const an = -Math.PI / 2 + (i / Math.max(1, nl - 1) - .5) * 2.4; leaf(bx + (R() - .5) * 20, by, 110 + 110 * g0 + R() * 30, 7, an, leafCol, "thin", wilt, false, dew); }
    } else {
      stroke(stemPts, mix([88, 146, 84], [150, 140, 70], wilt * .5), sw, .55);
      const nl = d.leaf === "basal" ? 3 : Math.floor(d.nl * cl((pts - .5) / 9, 0, 1)) + (pts >= 1 ? 2 : 0);
      for(let i = 0; i < nl; i++){
        if(d.leaf === "basal"){ const an = -Math.PI / 2 + (i - 1) * .75 + (R() - .5) * .2; leaf(bx, by + 2, (70 + 150 * g0) * (i === 1 ? 1.1 : 1), 22, an, leafCol, "lance", wilt, false, dew); continue; }
        const u = (i + 1) / (nl + 1) * .8 + .08, p = stemPts[Math.round(u * 26)], side = i % 2 ? 1 : -1, ln = (40 + 100 * g0) * (1 - u * .45) * (d.leaf === "heart" ? 1.2 : 1), an = (side > 0 ? -.5 : Math.PI + .5) + (side > 0 ? -1 : 1) * (R() * .35);
        leaf(p[0], p[1], ln, ln * (d.leaf === "heart" ? .5 : .28), an, leafCol, d.leaf, wilt, false, dew);
      }
      if(pts >= 1 && pts < 3) { leaf(bx - 2, by - 8, 36, 12, Math.PI + .3, leafCol, "ell", wilt, false, dew); leaf(bx + 2, by - 8, 36, 12, -.3, leafCol, "ell", wilt, false, dew); }
      if(pts >= 8) flower(plant.sp, d, top[0], top[1], open, wilt * (lean < 0 ? -1 : 1) * 1.1 + (R() - .5) * .2, wilt);
    }
  }
  pot(d.pot, night);
  // folhas na frente da borda do vaso para lavanda/tulipa já feitas; orvalho
  if(opt.dew) dew.forEach(p => { if(R() < .7){ g.fillStyle = "rgba(190,225,255,.5)"; g.beginPath(); g.ellipse(p[0], p[1], 4.5, 6, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(p[0] - 1.5, p[1] - 2, 1.5, 0, TAU); g.fill(); } });
  // respingos
  for(let i = 0; i < 16; i++){ const c = mix(d.pc[0], d.lc, R()); g.fillStyle = rgba(c, rr(.12, .3)); g.beginPath(); g.arc(rr(60, W - 60), rr(100, 900), rr(1, 3.4), 0, TAU); g.fill(); }
  // grão do papel
  for(let i = 0; i < 9000; i++){ g.fillStyle = R() < .5 ? "rgba(120,100,70,.035)" : "rgba(255,255,255,.07)"; g.fillRect(R() * W, R() * H, 1.4, 1.4); }
  // borda branca do papel
  g.save(); g.fillStyle = "#f7f2e6"; const m = 34; g.fillRect(0, 0, W, m * .5); g.fillRect(0, H - m * .5, W, m * .5); g.fillRect(0, 0, m * .5, H); g.fillRect(W - m * .5, 0, m * .5, H); g.restore();
  if(opt.caption){ g.setTransform(sc, 0, 0, sc, 0, 0); g.fillStyle = "#f7f2e6"; g.fillRect(0, H, W, 70); g.fillStyle = "#5a4a3c"; g.font = "italic 24px Georgia, serif"; g.textAlign = "center"; g.fillText(opt.caption, W / 2, H + 42); }
}
function stage(pts){ return pts < 1 ? 0 : pts < 3 ? 1 : pts < 6 ? 2 : pts < 10 ? 3 : pts < 14 ? 4 : pts < 20 ? 5 : 6; }
window.JardimPaint = {render, SP, W, H, stage, hash};
})();
