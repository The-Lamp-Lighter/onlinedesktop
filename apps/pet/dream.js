/* Casinha — pintor dos sonhos. Recebe só um punhado de números (o "sonho") e pinta de novo, sempre igual. */
(function(){
const TAU = Math.PI * 2, W = 1200, H = 800;
let g, R;
const mb = PetArt.mb, hash = PetArt.hash;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgba = (c, a) => "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + Math.max(0, Math.min(1, a)) + ")";
const rr = (a, b) => a + R() * (b - a);
const dark = (c, k) => [c[0] * k, c[1] * k, c[2] * k * 1.02];
const PAL = [[[60, 58, 122], [244, 170, 190]], [[34, 70, 112], [150, 210, 214]], [[84, 52, 120], [250, 196, 150]], [[40, 60, 96], [190, 170, 235]], [[54, 88, 110], [246, 214, 160]], [[70, 48, 96], [150, 190, 245]], [[30, 74, 90], [250, 188, 205]], [[92, 60, 100], [255, 220, 170]]];
const WORDS = {
 a:[["Uma baleia de algodão","Um trem de nuvens","Uma lua de pão","Chuva de botões","Um jardim de relógios","Uma escada de estrelas","Um barco de papel","Um farol de geleia"],
    ["A cotton whale","A train of clouds","A bread moon","A rain of buttons","A garden of clocks","A staircase of stars","A paper boat","A jam lighthouse"],
    ["Una ballena de algodón","Un tren de nubes","Una luna de pan","Lluvia de botones","Un jardín de relojes","Una escalera de estrellas","Un barco de papel","Un faro de mermelada"]],
 b:[["navegava","dormia","dançava","cantava baixinho","brincava","flutuava","contava histórias","piscava"],
    ["sailed","slept","danced","hummed softly","played","floated","told stories","blinked"],
    ["navegaba","dormía","bailaba","cantaba bajito","jugaba","flotaba","contaba historias","parpadeaba"]],
 c:[["num mar de leite","no telhado do céu","entre vaga-lumes","sobre um tapete de neblina","dentro de uma concha","no fim do arco-íris","atrás da lua","num campo de lavanda"],
    ["in a sea of milk","on the roof of the sky","among fireflies","over a rug of fog","inside a seashell","at the end of the rainbow","behind the moon","in a lavender field"],
    ["en un mar de leche","en el tejado del cielo","entre luciérnagas","sobre una alfombra de niebla","dentro de una concha","al final del arcoíris","detrás de la luna","en un campo de lavanda"]]
};
const LI = l => ({"pt-BR":0, en:1, es:2}[l] || 0);
const title = (d, l) => { const i = LI(l); return WORDS.a[i][d.a % 8] + " " + WORDS.b[i][d.b % 8] + " " + WORDS.c[i][d.c % 8]; };

function deform(pts, depth, amt){ let p = pts; for(let k = 0; k < depth; k++){ const q = []; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; q.push(a); const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, o = (R() - .5) * amt * L * .5; q.push([(a[0] + b[0]) / 2 - dy / L * o, (a[1] + b[1]) / 2 + dx / L * o]); } p = q; amt *= .6; } return p; }
function path(p){ g.beginPath(); const n = p.length; g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2); for(let i = 0; i < n; i++){ const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); }
function wash(pts, col, a, o){ o = o || {}; for(let l = 0; l < (o.layers || 4); l++){ path(deform(pts, 2, o.jit != null ? o.jit : .35)); g.fillStyle = rgba(col, a * (.55 + R() * .7)); g.fill(); } if(o.edge !== 0){ path(deform(pts, 2, .2)); g.strokeStyle = rgba(dark(col, .75), a * 1.3); g.lineWidth = 1.4; g.stroke(); } }
const circ = (x, y, r, n) => Array.from({length:n || 12}, (_, i) => [x + Math.cos(i / (n || 12) * TAU) * r * (.92 + R() * .16), y + Math.sin(i / (n || 12) * TAU) * r * (.92 + R() * .16)]);
const cloud = (x, y, s, col, a) => { for(let i = 0; i < 5; i++) wash(circ(x + (i - 2) * s * .55, y + (i % 2 ? -s * .22 : 0), s * (.5 + R() * .25), 9), col, a, {layers:3, edge:0}); wash([[x - s * 1.5, y + s * .3], [x + s * 1.5, y + s * .3], [x + s * 1.4, y - s * .1], [x - s * 1.4, y - s * .1]], col, a, {layers:3, edge:0}); };
function note(x, y, s, col){ g.fillStyle = rgba(col, .75); g.strokeStyle = rgba(col, .75); g.lineWidth = 2.4 * s; g.beginPath(); g.ellipse(x, y, 7 * s, 5 * s, -.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 6 * s, y - 2 * s); g.lineTo(x + 6 * s, y - 26 * s); g.quadraticCurveTo(x + 14 * s, y - 22 * s, x + 12 * s, y - 14 * s); g.stroke(); }
function heart(x, y, s, col){ g.fillStyle = rgba(col, .7); g.beginPath(); g.moveTo(x, y + 8 * s); g.bezierCurveTo(x - 14 * s, y - 2 * s, x - 8 * s, y - 14 * s, x, y - 6 * s); g.bezierCurveTo(x + 8 * s, y - 14 * s, x + 14 * s, y - 2 * s, x, y + 8 * s); g.fill(); }
function star(x, y, s, col){ g.fillStyle = rgba(col, .85); g.beginPath(); for(let i = 0; i < 8; i++){ const r = i % 2 ? s * .35 : s, a = i / 8 * TAU - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
function lantern(x, y, s, col){ wash([[x - s, y], [x - s * .6, y - s * 1.2], [x + s * .6, y - s * 1.2], [x + s, y], [x + s * .5, y + s * 1.1], [x - s * .5, y + s * 1.1]], col, .28, {layers:4}); g.strokeStyle = rgba(dark(col, .7), .5); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y + s * 1.1); g.lineTo(x + rr(-6, 6), y + s * 3); g.stroke(); }
function sleeper(x, y, s, look){
  const b = look.body, c = b.match(/\w\w/g).map(h => parseInt(h, 16)), a = 31 * look.ratio * s, hh = 27 * look.tall * s;
  const pts = []; for(let i = 0; i < 40; i++){ const t = i / 40 * TAU, co = Math.cos(t), si = Math.sin(t); pts.push([x + a * Math.sign(co) * Math.pow(Math.abs(co), .74), y + hh * Math.sign(si) * Math.pow(Math.abs(si), .74)]); }
  g.save(); g.translate(x, y); g.rotate(-.12); g.translate(-x, -y);
  path(pts); g.fillStyle = "rgba(255,255,255,.92)"; g.fill(); path(pts); g.fillStyle = rgba(c, .6); g.fill(); g.strokeStyle = "rgba(60,50,110,.35)"; g.lineWidth = 2; g.stroke();
  g.strokeStyle = "#1f1c30"; g.lineWidth = 3.2 * s; g.lineCap = "round"; for(const sx of [-1, 1]){ g.beginPath(); g.moveTo(x + sx * a * .4 - 8 * s, y - 2 * s); g.quadraticCurveTo(x + sx * a * .4, y + 8 * s, x + sx * a * .4 + 8 * s, y - 2 * s); g.stroke(); }
  g.fillStyle = "rgba(240,140,170,.45)"; for(const sx of [-1, 1]){ g.beginPath(); g.ellipse(x + sx * a * .68, y + 8 * s, 7 * s, 4.4 * s, 0, 0, TAU); g.fill(); }
  g.restore(); g.fillStyle = "rgba(255,255,255,.85)"; g.font = "italic " + Math.round(26 * s) + "px Georgia,serif"; g.fillText("z", x + a * .9, y - hh * 1.1); g.font = "italic " + Math.round(18 * s) + "px Georgia,serif"; g.fillText("z", x + a * 1.1, y - hh * 1.5);
}
function render(canvas, dream, o){
  o = o || {}; const sc = o.scale || 1; canvas.width = W * sc; canvas.height = H * sc + (o.caption ? 60 * sc : 0);
  g = canvas.getContext("2d"); g.setTransform(sc, 0, 0, sc, 0, 0); R = mb(dream.s);
  const pal = PAL[dream.a % 8], top = pal[0], bot = pal[1];
  g.fillStyle = "#f6f0e2"; g.fillRect(0, 0, W, H);
  for(let l = 0; l < 6; l++){ path(deform([[30, 30], [W - 30, 30], [W - 30, H - 30], [30, H - 30]], 3, .05)); const gr = g.createLinearGradient(0, 30, 0, H - 30); gr.addColorStop(0, rgba(top, .28)); gr.addColorStop(1, rgba(bot, .26)); g.fillStyle = gr; g.fill(); }
  for(let i = 0; i < 10; i++) wash(circ(rr(80, W - 80), rr(60, H - 80), rr(90, 240), 10), mix(top, bot, R()), .1, {layers:3, edge:0, jit:.5});
  for(let i = 0; i < 70; i++){ g.fillStyle = rgba([255, 250, 225], rr(.2, .8)); g.beginPath(); g.arc(rr(50, W - 50), rr(50, H * .6), rr(.8, 2.4), 0, TAU); g.fill(); }
  // lua grande
  const mx = rr(180, W - 260), my = rr(120, 230); for(let k = 0; k < 4; k++) wash(circ(mx, my, 100 - k * 16, 14), [255, 244, 212], .16 + k * .05, {layers:2, edge:0, jit:.2});
  // nuvens
  for(let i = 0; i < 3 + dream.n; i++) cloud(rr(160, W - 160), rr(300, 560), rr(46, 80), [255, 246, 240], .13);
  // rádios
  (dream.r || []).forEach((r, i) => {
    const bx = 160 + i * 540 + rr(0, 80);
    if(r === "rain") for(let k = 0; k < 26; k++){ const x = bx + rr(0, 420), y = rr(260, 520); g.strokeStyle = "rgba(190,220,255,.55)"; g.lineWidth = rr(1.4, 2.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + rr(26, 46)); g.stroke(); }
    else if(r === "ambient") for(let k = 0; k < 6; k++) lantern(bx + k * 70 + rr(-20, 20), rr(180, 420), rr(14, 24), mix([255, 200, 140], [190, 170, 240], R()));
    else if(r === "box") for(let k = 0; k < 9; k++) star(bx + rr(0, 420), rr(150, 460), rr(10, 22), [255, 232, 160]);
    else for(let k = 0; k < 8; k++) note(bx + rr(0, 420), rr(200, 480), rr(.8, 1.5), mix([255, 220, 240], [190, 220, 255], R()));
  });
  (dream.ap || []).forEach((id, i) => { const col = (o.colors && o.colors[id]) || [250, 190, 160]; for(let k = 0; k < 3; k++) lantern(rr(120, W - 120), rr(120, 420), rr(16, 28), col); });
  for(let i = 0; i < dream.p; i++) heart(rr(120, W - 120), rr(140, 470), rr(.9, 1.7), [255, 150, 185]);
  if(dream.g) for(let i = 0; i < Math.min(3, dream.g); i++) star(rr(200, W - 200), rr(120, 400), rr(14, 22), [255, 214, 120]);
  // chão de nuvem com o bichinho dormindo
  cloud(W / 2, 640, 120, [255, 248, 244], .2); cloud(W / 2 - 200, 690, 90, [255, 240, 244], .17); cloud(W / 2 + 210, 700, 80, [240, 240, 255], .16);
  sleeper(W / 2, 590, 1.7, PetArt.look(o.seed || "x"));
  for(let i = 0; i < 8000; i++){ g.fillStyle = R() < .5 ? "rgba(120,100,80,.035)" : "rgba(255,255,255,.06)"; g.fillRect(R() * W, R() * H, 1.4, 1.4); }
  g.fillStyle = "#f7f2e6"; g.fillRect(0, 0, W, 14); g.fillRect(0, H - 14, W, 14); g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H);
  if(o.caption){ g.fillStyle = "#f7f2e6"; g.fillRect(0, H, W, 60); g.fillStyle = "#5a4a3c"; g.font = "italic 24px Georgia,serif"; g.textAlign = "center"; g.fillText(o.caption, W / 2, H + 38); }
}
window.PetDream = {render, title};
})();
