/* ==========================================================================
   OnlineDesktop — js/od-art.js
   Papéis de parede animados (canvas), efeitos que cobrem o desktop
   e as decorações das molduras do avatar. Tudo desenhado em código.
   ========================================================================== */
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const hexA = (hex, a) => { const h = hex.replace("#", ""); const n = parseInt(h.length === 3 ? h.replace(/./g, c => c + c) : h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
function mix(a, b, t){ const p = s => parseInt(s.slice(1), 16), x = p(a), y = p(b); const c = s => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t); return `rgb(${c(16)},${c(8)},${c(0)})`; }

/* ---------- papéis de parede ---------- */
const WP = {
  "wp-nebula":{
    init(w, h){ this.blobs = Array.from({length:5}, (_, i) => ({x:rnd(0,1), y:rnd(0,1), r:rnd(.35,.6), k:i % 3, sp:rnd(.02,.05), ph:rnd(0,TAU)}));
      this.stars = Array.from({length:Math.round(w * h / 9000)}, () => ({x:rnd(0,w), y:rnd(0,h), r:rnd(.3,1.4), ph:rnd(0,TAU)})); },
    draw(g, w, h, t, P){
      /* as manchas são degradês suaves: desenhadas num quadro pequeno (1/4) e esticadas, ficam iguais e custam ~16x menos */
      const bw = Math.max(64, w >> 2), bh = Math.max(64, h >> 2);
      if(!this.buf || this.buf.width !== bw || this.buf.height !== bh){ this.buf = document.createElement("canvas"); this.buf.width = bw; this.buf.height = bh; this.bg = this.buf.getContext("2d"); }
      const b2 = this.bg; b2.globalCompositeOperation = "source-over"; b2.fillStyle = P.bg; b2.fillRect(0, 0, bw, bh);
      b2.globalCompositeOperation = P.dark ? "lighter" : "source-over";
      for(const b of this.blobs){
        const x = (b.x + Math.sin(t * b.sp + b.ph) * .12) * bw, y = (b.y + Math.cos(t * b.sp * .8 + b.ph) * .1) * bh, r = b.r * Math.max(bw, bh);
        const c = [P.wp1, P.wp2, P.wp3][b.k], gr = b2.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, hexA(c, P.dark ? .34 : .55)); gr.addColorStop(1, hexA(c, 0));
        b2.fillStyle = gr; b2.fillRect(0, 0, bw, bh);
      }
      b2.globalCompositeOperation = "source-over";
      g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true; g.drawImage(this.buf, 0, 0, w, h);
      for(const s of this.stars){ g.globalAlpha = (P.dark ? .55 : .35) + Math.sin(t * 1.6 + s.ph) * .3; g.fillStyle = P.dark ? "#fff" : P.wp1; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }},
  "wp-stars":{
    init(w, h){ this.s = Array.from({length:Math.round(w * h / 2600)}, () => ({x:rnd(0,w), y:rnd(0,h), z:rnd(.2,1), ph:rnd(0,TAU)})); this.shoot = null; },
    draw(g, w, h, t, P){
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, P.dark ? mix(P.bg, "#000000", .35) : mix(P.wp1, "#ffffff", .5)); gr.addColorStop(1, P.dark ? mix(P.bg, P.wp1, .35) : mix(P.wp3, "#ffffff", .3));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for(const s of this.s){ s.x -= s.z * .08; if(s.x < 0) s.x = w;
        g.globalAlpha = (.35 + .65 * s.z) * (.6 + Math.sin(t * 2 * s.z + s.ph) * .4); g.fillStyle = P.dark ? "#fff" : "#3b2f7a";
        g.fillRect(s.x, s.y, s.z * 1.8, s.z * 1.8); }
      g.globalAlpha = 1;
      if(!this.shoot && Math.random() < .004) this.shoot = {x:rnd(w * .3, w), y:rnd(0, h * .4), l:0};
      if(this.shoot){ const s = this.shoot; s.l += 14; const x = s.x - s.l, y = s.y + s.l * .45;
        const sg = g.createLinearGradient(x, y, x + 120, y - 54); sg.addColorStop(0, hexA(P.acc3, .9)); sg.addColorStop(1, hexA(P.acc3, 0));
        g.strokeStyle = sg; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120, y - 54); g.stroke(); if(s.l > w) this.shoot = null; }
    }},
  "wp-sakura":{
    init(w, h){ this.p = Array.from({length:Math.round(w * h / 22000) + 12}, () => this.np(w, h, true)); },
    np(w, h, any){ return {x:rnd(-50, w), y:any ? rnd(-h, h) : rnd(-80, -10), s:rnd(6, 13), vy:rnd(.35, .9), vx:rnd(.2, .7), r:rnd(0, TAU), vr:rnd(-.02, .02), sw:rnd(0, TAU)}; },
    draw(g, w, h, t, P){
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, P.dark ? "#2a1430" : "#ffe3ee"); gr.addColorStop(.6, P.dark ? "#3b1a3e" : "#ffd0e2"); gr.addColorStop(1, P.dark ? "#14102a" : "#e9dcff");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const m = g.createRadialGradient(w * .78, h * .25, 0, w * .78, h * .25, h * .35); m.addColorStop(0, P.dark ? "rgba(255,220,235,.55)" : "rgba(255,255,255,.9)"); m.addColorStop(1, "rgba(255,220,235,0)");
      g.fillStyle = m; g.fillRect(0, 0, w, h);
      for(const p of this.p){
        p.y += p.vy; p.x += p.vx + Math.sin(t + p.sw) * .4; p.r += p.vr;
        if(p.y > h + 20 || p.x > w + 40) Object.assign(p, this.np(w, h));
        petal(g, p.x, p.y, p.s, p.r, P.dark ? "rgba(255,160,200,.85)" : "rgba(255,120,170,.75)");
      }
    }},
  "wp-grid":{
    init(){},
    draw(g, w, h, t, P){
      const hz = h * .56;
      const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, P.dark ? "#0a0618" : "#2a1258"); sky.addColorStop(1, P.dark ? "#3a0e4f" : "#b33b8a");
      g.fillStyle = sky; g.fillRect(0, 0, w, hz);
      const cx = w / 2, sr = Math.min(w, h) * .2, sun = g.createLinearGradient(0, hz - sr * 2, 0, hz);
      sun.addColorStop(0, "#FFE46B"); sun.addColorStop(1, "#FF3FB4");
      g.save(); g.beginPath(); g.arc(cx, hz, sr, Math.PI, 0); g.clip(); g.fillStyle = sun; g.fillRect(cx - sr, hz - sr, sr * 2, sr);
      g.fillStyle = P.dark ? "#3a0e4f" : "#b33b8a"; for(let i = 0; i < 6; i++){ const y = hz - sr * .12 - i * sr * .14; g.fillRect(cx - sr, y, sr * 2, 2 + i * .9); }
      g.restore();
      g.fillStyle = P.dark ? "#07030f" : "#1d0a3b"; g.fillRect(0, hz, w, h - hz);
      g.strokeStyle = "rgba(46,242,255,.55)"; g.lineWidth = 1.4;
      for(let i = -24; i <= 24; i++){ g.beginPath(); g.moveTo(cx + i * 18, hz); g.lineTo(cx + i * w * .16, h); g.stroke(); }
      const off = (t * .35) % 1;
      for(let i = 0; i < 18; i++){ const f = Math.pow((i + off) / 18, 2.2), y = hz + f * (h - hz); g.globalAlpha = .25 + f * .75; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.globalAlpha = 1;
      const glow = g.createLinearGradient(0, hz - 30, 0, hz + 30); glow.addColorStop(0, "rgba(255,63,180,0)"); glow.addColorStop(.5, "rgba(255,63,180,.5)"); glow.addColorStop(1, "rgba(255,63,180,0)");
      g.fillStyle = glow; g.fillRect(0, hz - 30, w, 60);
    }},
  "wp-mochi":{
    init(w, h){ this.m = Array.from({length:Math.round(w * h / 32000) + 8}, () => ({x:rnd(0, w), y:rnd(0, h), s:rnd(22, 46), v:rnd(.15, .45), ph:rnd(0, TAU), c:Math.floor(rnd(0, 4))})); },
    draw(g, w, h, t, P){
      g.fillStyle = P.dark ? mix(P.bg, P.wp2, .18) : mix("#ffffff", P.wp2, .25); g.fillRect(0, 0, w, h);
      g.fillStyle = hexA(P.dark ? "#ffffff" : P.wp1, .05);
      for(let y = 0; y < h; y += 34) for(let x = (y / 34 % 2) * 17; x < w; x += 34){ g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
      const cols = ["#FFF6EE", "#FFD6E4", "#D9F5E5", "#E6DDFF"];
      for(const m of this.m){
        m.y -= m.v; if(m.y < -60){ m.y = h + 60; m.x = rnd(0, w); }
        const x = m.x + Math.sin(t * .6 + m.ph) * 10, y = m.y, s = m.s, sq = 1 + Math.sin(t * 2 + m.ph) * .04;
        g.save(); g.translate(x, y); g.scale(1 / sq, sq);
        g.fillStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.ellipse(0, s * .55, s * .8, s * .14, 0, 0, TAU); g.fill();
        g.fillStyle = cols[m.c]; g.strokeStyle = "#2b1d55"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(-s * .9, s * .3); g.bezierCurveTo(-s * .9, -s * .65, s * .9, -s * .65, s * .9, s * .3); g.bezierCurveTo(s * .9, s * .55, -s * .9, s * .55, -s * .9, s * .3); g.fill(); g.stroke();
        g.fillStyle = "#2b1d55"; g.beginPath(); g.arc(-s * .28, 0, s * .07, 0, TAU); g.arc(s * .28, 0, s * .07, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,120,160,.55)"; g.beginPath(); g.ellipse(-s * .5, s * .14, s * .12, s * .07, 0, 0, TAU); g.ellipse(s * .5, s * .14, s * .12, s * .07, 0, 0, TAU); g.fill();
        g.restore();
      }
    }},
  "wp-waves":{
    init(){},
    draw(g, w, h, t, P){
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, P.dark ? "#1c1440" : "#ffd9b8"); sky.addColorStop(.55, P.dark ? "#6b2f7a" : "#ff9c7a"); sky.addColorStop(1, P.dark ? "#ff8a4c" : "#ffcf6b");
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      const sun = g.createRadialGradient(w * .5, h * .58, 0, w * .5, h * .58, h * .3); sun.addColorStop(0, "rgba(255,240,200,.95)"); sun.addColorStop(.25, "rgba(255,200,120,.6)"); sun.addColorStop(1, "rgba(255,150,90,0)");
      g.fillStyle = sun; g.fillRect(0, 0, w, h);
      const layers = P.dark ? ["#4b2a8f", "#3a2075", "#2a1658", "#1b0f3d"] : ["#b48cff", "#8f6ae8", "#7353cf", "#5b3fb5"];
      layers.forEach((c, i) => {
        const base = h * (.6 + i * .1), amp = 14 + i * 6, k = .006 - i * .0008, sp = .5 + i * .25;
        g.fillStyle = c; g.beginPath(); g.moveTo(0, h);
        for(let x = 0; x <= w; x += 12) g.lineTo(x, base + Math.sin(x * k + t * sp + i) * amp + Math.sin(x * k * 2.3 - t * sp * .7) * amp * .4);
        g.lineTo(w, h); g.closePath(); g.fill();
      });
    }}
};
function petal(g, x, y, s, r, c){ g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = c; g.beginPath(); g.moveTo(0, -s * .5); g.bezierCurveTo(s * .6, -s * .4, s * .5, s * .45, 0, s * .5); g.bezierCurveTo(-s * .5, s * .45, -s * .6, -s * .4, 0, -s * .5); g.fill(); g.restore(); }

/* ---------- efeitos sobre o desktop ---------- */
const FX = {
  petals:{ n:22, make(w, h, any){ return {x:rnd(0, w), y:any ? rnd(0, h) : -20, s:rnd(6, 11), vy:rnd(.4, 1), vx:rnd(-.3, .5), r:rnd(0, TAU), vr:rnd(-.03, .03)}; },
    step(g, p, w, h, t){ p.y += p.vy; p.x += p.vx + Math.sin(t + p.r) * .3; p.r += p.vr; petal(g, p.x, p.y, p.s, p.r, "rgba(255,150,195,.8)"); return p.y < h + 20; } },
  flies:{ n:18, make(w, h){ return {x:rnd(0, w), y:rnd(h * .3, h), a:rnd(0, TAU), ph:rnd(0, TAU)}; },
    step(g, p, w, h, t){ p.a += rnd(-.1, .1); p.x += Math.cos(p.a) * .45; p.y += Math.sin(p.a) * .35; if(p.x < 0 || p.x > w || p.y < 0 || p.y > h) p.a += Math.PI;
      const k = .4 + .6 * Math.max(0, Math.sin(t * 1.8 + p.ph)), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12);
      gr.addColorStop(0, `rgba(230,255,140,${.9 * k})`); gr.addColorStop(1, "rgba(230,255,140,0)"); g.fillStyle = gr; g.fillRect(p.x - 12, p.y - 12, 24, 24); return true; } },
  butterflies:{ n:6, make(w, h){ return {x:rnd(0, w), y:rnd(0, h), a:rnd(0, TAU), ph:rnd(0, TAU), c:["#FF8DB4","#8FD3FF","#FFD36B","#B99BFF"][Math.floor(rnd(0, 4))]}; },
    step(g, p, w, h, t){ p.a += rnd(-.06, .06); p.x += Math.cos(p.a) * .9; p.y += Math.sin(p.a) * .6 + Math.sin(t * 3 + p.ph) * .4;
      if(p.x < -30) p.x = w + 30; if(p.x > w + 30) p.x = -30; if(p.y < -30) p.y = h + 30; if(p.y > h + 30) p.y = -30;
      const f = Math.abs(Math.sin(t * 9 + p.ph)); g.save(); g.translate(p.x, p.y); g.rotate(p.a + Math.PI / 2); g.fillStyle = p.c; g.globalAlpha = .85;
      g.beginPath(); g.ellipse(-5 * f, -2, 6 * f, 8, -.4, 0, TAU); g.ellipse(5 * f, -2, 6 * f, 8, .4, 0, TAU); g.fill(); g.globalAlpha = 1; g.restore(); return true; } },
  stars:{ n:40, make(w, h){ return {x:rnd(0, w), y:rnd(0, h), r:rnd(.6, 1.8), ph:rnd(0, TAU)}; },
    step(g, p, w, h, t){ const a = Math.max(0, Math.sin(t * 1.4 + p.ph)); g.fillStyle = `rgba(255,255,255,${a * .8})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      if(a > .96){ g.strokeStyle = `rgba(255,255,255,${(a - .96) * 15})`; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x - 6, p.y); g.lineTo(p.x + 6, p.y); g.moveTo(p.x, p.y - 6); g.lineTo(p.x, p.y + 6); g.stroke(); } return true; } },
  snow:{ n:60, make(w, h, any){ return {x:rnd(0, w), y:any ? rnd(0, h) : -10, r:rnd(1, 3.2), vy:rnd(.4, 1.2), ph:rnd(0, TAU)}; },
    step(g, p, w, h, t){ p.y += p.vy; p.x += Math.sin(t + p.ph) * .4; g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); return p.y < h + 10; } },
  bubbles:{ n:18, make(w, h, any){ return {x:rnd(0, w), y:any ? rnd(0, h) : h + 20, r:rnd(5, 16), vy:rnd(.3, .8), ph:rnd(0, TAU)}; },
    step(g, p, w, h, t){ p.y -= p.vy; p.x += Math.sin(t * .8 + p.ph) * .5; g.strokeStyle = "rgba(160,220,255,.55)"; g.lineWidth = 1.4; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.stroke();
      g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .2, 0, TAU); g.fill(); return p.y > -20; } },
  rain:{ n:70, make(w, h, any){ return {x:rnd(-h * .3, w), y:any ? rnd(0, h) : -20, l:rnd(10, 24), v:rnd(7, 12), c:Math.random() < .5 ? "46,242,255" : "255,63,180"}; },
    step(g, p, w, h){ p.y += p.v; p.x += p.v * .35; g.strokeStyle = `rgba(${p.c},.45)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * .35, p.y - p.l); g.stroke(); return p.y < h + 20; } },
  aurora:{ n:0, draw(g, w, h, t){
    for(let k = 0; k < 3; k++){ g.beginPath(); for(let x = 0; x <= w; x += 16){ const y = h * (.12 + k * .05) + Math.sin(x * .004 + t * (.3 + k * .1) + k) * 26 + Math.sin(x * .011 - t * .2) * 10; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = ["rgba(90,255,190,.18)","rgba(120,180,255,.16)","rgba(220,120,255,.14)"][k]; g.lineWidth = 34 - k * 8; g.stroke(); } } }
};

/* ---------- molduras do avatar ---------- */
const FRAME_DECO = {
  "fr-star":`<span class="deco" style="inset:-14%"><svg viewBox="0 0 100 100"><g fill="#FFC93F" stroke="#7a5200" stroke-width="1.2" stroke-linejoin="round">${[[50,4],[85,22],[15,22]].map(([x,y],i)=>`<path transform="translate(${x} ${y}) scale(${i ? .75 : 1})" d="M0-8l2.4 5 5.4.6-4 3.7 1.1 5.4L0 4l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>`).join("")}</g></svg></span>`,
  "fr-sakura":`<span class="deco" style="inset:-16%"><svg viewBox="0 0 100 100"><path d="M8 78C20 70 30 74 40 90" stroke="#8a5a44" stroke-width="3" fill="none" stroke-linecap="round"/>${[[14,72],[26,80],[36,86]].map(([x,y])=>`<g transform="translate(${x} ${y})">${[0,72,144,216,288].map(a=>`<ellipse rx="3.4" ry="5.6" cy="-5" fill="#FFB3CE" stroke="#E2588C" stroke-width=".8" transform="rotate(${a})"/>`).join("")}<circle r="1.8" fill="#FFD36B"/></g>`).join("")}</svg></span>`,
  "fr-crown":`<span class="deco" style="left:18%;right:18%;top:-30%;height:40%"><svg viewBox="0 0 60 30"><path d="M4 26L8 6l12 10L30 2l10 14L52 6l4 20z" fill="#FFC93F" stroke="#7a5200" stroke-width="2" stroke-linejoin="round"/><circle cx="30" cy="17" r="3" fill="#E2468F"/><circle cx="16" cy="20" r="2.2" fill="#5FE3FF"/><circle cx="44" cy="20" r="2.2" fill="#5FE3FF"/></svg></span>`
};
