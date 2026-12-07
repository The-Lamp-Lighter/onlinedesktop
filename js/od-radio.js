/* ==========================================================================
   OnlineDesktop — js/od-radio.js
   RÁDIO DE BOLSO. O som é gerado na hora pelo navegador (Web Audio): não existe nenhum arquivo
   de áudio. Cada estação é uma "banda" que toca para sempre, sem repetir.
   O motor mora aqui (no sistema), então a música continua ao trocar de app ou de aba.
   O app "Rádio" (apps/radio) é só a interface; o "mini rádio" é o aparelhinho flutuante na tela.
   API: window.ODRadio = {STATIONS, state, play, pause, toggle, tune, next, prev, setVol, setAuto,
        setMini, sleep, levels, on, init}
   ========================================================================== */
(function(){
"use strict";
const STATIONS = [
  {id:"lofi",    emoji:"☕", mhz:"88.5",  c:["#ffb7c8","#c9a7ff"], n:{"pt-BR":"Madrugada Lo-fi","en":"Late Night Lo-fi","es":"Madrugada Lo-fi"},
    d:{"pt-BR":"Batida suave, piano elétrico e chiado de vinil.","en":"Soft beats, electric piano and vinyl crackle.","es":"Ritmo suave, piano eléctrico y ruido de vinilo."}},
  {id:"jazz",    emoji:"🎷", mhz:"94.3",  c:["#ffd27a","#ff8f6b"], n:{"pt-BR":"Jazz da Meia-noite","en":"Midnight Jazz","es":"Jazz de Medianoche"},
    d:{"pt-BR":"Contrabaixo caminhando, vassourinha e piano improvisando.","en":"Walking bass, brushes and an improvising piano.","es":"Contrabajo caminando, escobillas y piano improvisando."}},
  {id:"ambient", emoji:"🌫️", mhz:"98.7",  c:["#a8d8ff","#b6a6ff"], n:{"pt-BR":"Névoa Ambiente","en":"Misty Ambient","es":"Niebla Ambiente"},
    d:{"pt-BR":"Acordes longos que respiram, vento e sinos distantes.","en":"Long breathing chords, wind and distant bells.","es":"Acordes largos que respiran, viento y campanas lejanas."}},
  {id:"rain",    emoji:"🌧️", mhz:"101.9", c:["#9fc4e8","#7f9fd6"], n:{"pt-BR":"Chuva na Janela","en":"Rain on the Window","es":"Lluvia en la Ventana"},
    d:{"pt-BR":"Chuva de verdade, trovão longe e um piano tímido.","en":"Steady rain, far thunder and a shy piano.","es":"Lluvia constante, trueno lejano y un piano tímido."}},
  {id:"box",     emoji:"🎠", mhz:"106.1", c:["#ffd1ec","#ffe9a8"], n:{"pt-BR":"Caixinha de Música","en":"Music Box","es":"Caja de Música"},
    d:{"pt-BR":"Melodias de ninar que nunca se repetem.","en":"Lullabies that never repeat.","es":"Nanas que nunca se repiten."}}
];
/* Estações de verdade (stream pela internet). O endereço do stream é editável pelo usuário: as das rádios EBC
   ficam sem endereço até serem coladas (a página delas só carrega o stream por script). */
const REAL = [
  {id:"nacional", real:true, emoji:"📡", mhz:"EBC", c:["#9ee6b8","#5fb7e8"], page:"https://radionacional.ebc.com.br/", url:"https://aovivo.ebc.com.br/embed-audio.html?emissora=radio-nacional-do-rio-de-janeiro",
    n:{"pt-BR":"Rádio Nacional","en":"Rádio Nacional","es":"Rádio Nacional"}, d:{"pt-BR":"Rádio pública (EBC). Ao vivo, de verdade.","en":"Public radio (EBC). Live, for real.","es":"Radio pública (EBC). En vivo, de verdad."}},
  {id:"nacionalsp", real:true, emoji:"🌆", mhz:"EBC SP", c:["#b8e6ff","#c9a7ff"], page:"https://radionacional.ebc.com.br/", url:"https://aovivo.ebc.com.br/embed-audio.html?emissora=radio-nacional-sao-paulo",
    n:{"pt-BR":"Rádio Nacional SP","en":"Rádio Nacional SP","es":"Rádio Nacional SP"}, d:{"pt-BR":"Rádio pública (EBC), de São Paulo. Ao vivo.","en":"Public radio (EBC), São Paulo. Live.","es":"Radio pública (EBC), São Paulo. En vivo."}},
  {id:"mecam", real:true, emoji:"🎻", mhz:"AM 800", c:["#ffd9a0","#e89bb0"], page:"https://radiomec.ebc.com.br/", url:"https://aovivo.ebc.com.br/embed-audio.html?emissora=radio-mec-am",
    n:{"pt-BR":"Rádio MEC AM","en":"Rádio MEC AM","es":"Rádio MEC AM"}, d:{"pt-BR":"Rádio pública (EBC): música e cultura. Ao vivo.","en":"Public radio (EBC): music and culture. Live.","es":"Radio pública (EBC): música y cultura. En vivo."}}
];
STATIONS.push(...REAL);
let custom = []; // [{id,name,url}] criadas pelo usuário
const customToSt = c => ({id:c.id, real:true, custom:true, emoji:"📻", mhz:"WEB", c:["#c9d3ff","#a7e0d0"], url:c.url, n:{"pt-BR":c.name,"en":c.name,"es":c.name}, d:{"pt-BR":c.url,"en":c.url,"es":c.url}});
const byId = id => STATIONS.find(s => s.id === id) || STATIONS[0];
const LANG = () => (typeof prefs !== "undefined" && prefs.lang) || "pt-BR";
const nameOf = s => s.n[LANG()] || s.n["pt-BR"];

/* ---------- estado ---------- */
let S = {st:"lofi", vol:.7, auto:false, mini:false, x:null, y:null, urls:{}, custom:[]};
let au = null, auErr = ""; // <audio> das estações reais
let ctx = null, master = null, wet = null, an = null, comp = null, noiseBuf = null;
let inst = null, timer = 0, nextT = 0, stepN = 0, playing = false, sleepT = 0, sleepAt = 0, autoT = 0;
const subs = new Set();
const emit = () => subs.forEach(f => { try{ f(state()); }catch(e){} });
const isEmbed = u => /^https?:\/\/[^?#]*(embed|\.html?)([?#].*)?$/i.test(u || "") || /aovivo\.ebc\.com\.br/i.test(u || "");
const state = () => ({playing, err:auErr, embed:(()=>{const c = byId(S.st); return c.real && isEmbed(c.url) ? c.url : ""})(), st:S.st, vol:S.vol, auto:S.auto, mini:S.mini, sleepAt, name:nameOf(byId(S.st)), station:byId(S.st)});
function loadPrefs(){
  try{ if(typeof prefs !== "undefined" && prefs.radio) S = Object.assign(S, prefs.radio); }catch(e){}
  S.urls = S.urls || {}; S.custom = Array.isArray(S.custom) ? S.custom : [];
  REAL.forEach(r => { if(S.urls[r.id]) r.url = S.urls[r.id]; });
  S.custom.forEach(c => { if(!STATIONS.some(x => x.id === c.id)) STATIONS.push(customToSt(c)); });
  if(!STATIONS.some(x => x.id === S.st)) S.st = "lofi";
}
function savePrefsNow(){ try{ if(typeof prefs !== "undefined"){ prefs.radio = {st:S.st, vol:S.vol, auto:S.auto, mini:S.mini, x:S.x, y:S.y, urls:S.urls, custom:S.custom}; if(typeof savePrefs === "function") savePrefs(); } }catch(e){} }

/* ---------- áudio: base ---------- */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function rng(seed){ let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function impulse(sec, decay){
  const n = ctx.sampleRate * sec | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for(let c = 0; c < 2; c++){ const d = b.getChannelData(c); for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
function boot(){
  if(ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = S.vol * S.vol;
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3.5; comp.attack.value = .01; comp.release.value = .3;
  an = ctx.createAnalyser(); an.fftSize = 128; an.smoothingTimeConstant = .78;
  master.connect(comp); comp.connect(an); an.connect(ctx.destination);
  const cv = ctx.createConvolver(); cv.buffer = impulse(2.8, 2.6);
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4200;
  wet = ctx.createGain(); wet.gain.value = 1; wet.connect(cv); cv.connect(lp); lp.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}

/* ---------- "kit" de instrumentos de uma estação ---------- */
function kit(out, snd, R){
  const nodes = [];
  const K = {nodes, R};
  K.voice = (type, f, t, dur, g, o) => {
    o = o || {};
    const a = o.a != null ? o.a : .01, os = ctx.createOscillator(), ga = ctx.createGain();
    os.type = type; os.frequency.value = f; if(o.det) os.detune.value = o.det;
    ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(g, t + a);
    if(o.sus){ ga.gain.setValueAtTime(g, t + Math.max(a, dur - (o.r || .3))); ga.gain.setTargetAtTime(0, t + dur - (o.r || .3), (o.r || .3) / 3); }
    else ga.gain.setTargetAtTime(0, t + a, o.tc || dur / 3);
    os.connect(ga); let n = ga;
    if(o.lp){ const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = o.lp; ga.connect(fl); n = fl; }
    if(o.pan && ctx.createStereoPanner){ const p = ctx.createStereoPanner(); p.pan.value = o.pan; n.connect(p); n = p; }
    n.connect(out);
    if(o.send){ const s = ctx.createGain(); s.gain.value = o.send; n.connect(s); s.connect(snd); }
    os.start(t); os.stop(t + dur + (o.r || .3) + .2);
  };
  K.noise = (t, dur, g, o) => {
    o = o || {};
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || "bandpass"; f.frequency.value = o.f || 2000; f.Q.value = o.q || .7;
    if(o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const ga = ctx.createGain(), a = o.a || .002;
    ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(g, t + a); ga.gain.setTargetAtTime(0, t + a, (o.tc || dur / 3));
    src.connect(f); f.connect(ga); let n = ga;
    if(o.pan && ctx.createStereoPanner){ const p = ctx.createStereoPanner(); p.pan.value = o.pan; n.connect(p); n = p; }
    n.connect(out);
    if(o.send){ const s = ctx.createGain(); s.gain.value = o.send; n.connect(s); s.connect(snd); }
    src.start(t, Math.random() * 1.5); src.stop(t + dur + .3);
  };
  K.loop = (type, f, q, g) => {   // ruído contínuo (chiado, chuva, vento); devolve o gain para automatizar
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const ga = ctx.createGain(); ga.gain.value = g;
    src.connect(fl); fl.connect(ga); ga.connect(out); src.start(0, Math.random() * 1.5); nodes.push(src);
    return ga;
  };
  K.lfo = (param, rate, depth) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth;
    o.connect(g); g.connect(param); o.start(); nodes.push(o);
  };
  K.rhodes = (f, t, dur, g) => {
    K.voice("sine", f, t, dur, g, {a:.012, tc:dur / 3.2, send:.35, det:(R() - .5) * 10});
    K.voice("sine", f * 2, t, dur * .5, g * .22, {a:.006, tc:dur / 8, send:.3});
    K.voice("triangle", f * 4, t, .25, g * .08, {a:.003, tc:.06});
  };
  K.piano = (f, t, dur, g, send) => {
    K.voice("triangle", f, t, dur, g, {a:.006, tc:dur / 3.5, lp:2600, send:send != null ? send : .35, det:(R() - .5) * 8});
    K.voice("sine", f * 2, t, dur * .6, g * .35, {a:.004, tc:dur / 7, send:.3});
    K.noise(t, .05, g * .12, {type:"bandpass", f:Math.min(f * 3, 4000), q:1.2});
  };
  K.bell = (f, t, g, send) => {
    K.voice("sine", f, t, 2.2, g, {a:.003, tc:.55, send:send != null ? send : .5});
    K.voice("sine", f * 2.0, t, 1.2, g * .3, {a:.002, tc:.22, send:.4});
    K.voice("sine", f * 3.01, t, .6, g * .12, {a:.002, tc:.1, send:.3});
  };
  K.pad = (f, t, dur, g) => {
    K.voice("sawtooth", f, t, dur, g, {a:dur * .35, sus:true, r:dur * .4, lp:760, det:-7, send:.6});
    K.voice("sawtooth", f, t, dur, g, {a:dur * .35, sus:true, r:dur * .4, lp:760, det:7, send:.6});
    K.voice("sine", f / 2, t, dur, g * 1.1, {a:dur * .3, sus:true, r:dur * .4, send:.4});
  };
  K.bass = (f, t, dur, g) => {
    K.voice("sine", f, t, dur, g, {a:.012, tc:dur / 2.4});
    K.voice("triangle", f * 2, t, dur * .5, g * .25, {a:.01, tc:dur / 6, lp:900});
  };
  K.kick = (t, g) => {
    const o = ctx.createOscillator(), ga = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .14);
    ga.gain.setValueAtTime(g, t); ga.gain.exponentialRampToValueAtTime(.001, t + .38);
    o.connect(ga); ga.connect(out); o.start(t); o.stop(t + .4);
  };
  K.snare = (t, g) => { K.noise(t, .16, g, {type:"bandpass", f:1900, q:.6, tc:.05}); K.voice("triangle", 190, t, .1, g * .5, {a:.002, tc:.03}); };
  K.hat = (t, g, open) => K.noise(t, open ? .22 : .05, g, {type:"highpass", f:7200, q:.4, tc:open ? .07 : .015});
  K.stop = () => { nodes.forEach(n => { try{ n.stop(); }catch(e){} }); };
  return K;
}

/* ---------- teoria mínima ---------- */
const Q = {maj7:[0,4,7,11], min7:[0,3,7,10], dom7:[0,4,7,10], min9:[0,3,7,10,14], maj9:[0,4,7,11,14], m6:[0,3,7,9]};
const pick = (R, a) => a[Math.floor(R() * a.length)];
const fold = (m, lo, hi) => { while(m > hi) m -= 12; while(m < lo) m += 12; return m; };
const PENT = [0, 2, 4, 7, 9], BLUES = [0, 3, 5, 6, 7, 10];

/* ---------- as estações ---------- */
const MAKERS = {
  lofi(out, snd, R){
    const K = kit(out, snd, R), bpm = 72 + Math.floor(R() * 12), sd = 60 / bpm / 4, root = 48 + pick(R, [0, 2, 3, 5, 7, 8, 10]);
    const PR = [[[2,"min9"],[7,"dom7"],[0,"maj9"],[9,"min7"]], [[0,"maj9"],[4,"min7"],[9,"min9"],[2,"min7"]], [[5,"maj7"],[4,"min7"],[2,"min9"],[0,"maj7"]], [[9,"min9"],[5,"maj7"],[0,"maj7"],[7,"dom7"]]];
    let prog = pick(R, PR), mel = 4;
    K.loop("highpass", 1400, .5, .010);              // chiado de vinil
    return {K, sd, tick(t, s){
      const bar = Math.floor(s / 16), p = s % 16, ch = prog[bar % 4], rm = root + ch[0];
      if(p === 0 && bar % 4 === 0 && bar) prog = pick(R, PR);
      const sw = p % 2 ? sd * .3 : 0, tt = t + sw;
      if(p === 0 || p === 10 || (p === 7 && R() < .3)) K.kick(t, p === 0 ? .5 : .38);
      if(p === 4 || p === 12) K.snare(t, .17);
      if(p % 2 === 0) K.hat(tt, .05 + R() * .025, false); else if(R() < .3) K.hat(tt, .028, false);
      if(p === 14 && R() < .25) K.hat(t, .035, true);
      if(R() < .035) K.noise(t, .004, .05 + R() * .05, {type:"highpass", f:2500});     // estalinho de vinil
      const notes = Q[ch[1]].slice(1).map(i => fold(rm + 12 + i, 55, 76));
      if(p === 0) notes.forEach((m, i) => K.rhodes(mtof(m), t + i * .012, sd * 7.5, .075));
      else if((p === 6 && R() < .35) || (p === 10 && R() < .4)) notes.slice(0, 3).forEach(m => K.rhodes(mtof(m), tt, sd * 2.5, .05));
      if(p === 0) K.bass(mtof(fold(rm - 12, 33, 45)), t, sd * 6, .42);
      else if(p === 10 && R() < .6) K.bass(mtof(fold(rm - 12 + (R() < .5 ? 7 : 0), 33, 47)), tt, sd * 3, .34);
      if(p % 2 === 0 && R() < .2){ mel = Math.max(0, Math.min(PENT.length * 2 - 1, mel + pick(R, [-2, -1, 1, 2]))); const m = 72 + PENT[mel % 5] + 12 * Math.floor(mel / 5) - 12; K.rhodes(mtof(root + 12 + m - 60 + 12), tt, sd * 3, .05); }
    }};
  },
  jazz(out, snd, R){
    const K = kit(out, snd, R), bpm = 104 + Math.floor(R() * 16), sd = 60 / bpm / 3, root = 48 + pick(R, [0, 2, 3, 5, 7, 10]);
    const PR = [[[2,"min7"],[7,"dom7"],[0,"maj7"],[9,"dom7"]], [[0,"maj7"],[9,"min7"],[2,"min7"],[7,"dom7"]], [[4,"min7"],[9,"dom7"],[2,"min7"],[7,"dom7"]], [[2,"min7"],[7,"dom7"],[0,"maj7"],[5,"min7"]]];
    let prog = pick(R, PR), mel = 6, lastB = 40;
    return {K, sd, tick(t, s){
      const bar = Math.floor(s / 12), p = s % 12, ch = prog[bar % 4], nx = prog[(bar + 1) % 4], rm = root + ch[0];
      if(p === 0 && bar % 4 === 0 && bar) prog = pick(R, PR);
      if([0, 3, 5, 6, 9, 11].includes(p)) K.noise(t, .14, p === 5 || p === 11 ? .022 : .034, {type:"bandpass", f:6500, q:.8, tc:.05});
      if(p === 3 || p === 9) K.hat(t, .04, false);
      if(p === 0 && R() < .35) K.kick(t, .13);
      if(p % 3 === 0){
        const q = p / 3, iv = Q[ch[1]];
        let m = q === 0 ? rm : q === 1 ? rm + iv[R() < .5 ? 1 : 2] : q === 2 ? rm + iv[2 + (R() < .3 ? 1 : 0)] : root + nx[0] + pick(R, [-1, 1]);
        m = fold(m - 12, 31, 48); lastB = m;
        K.bass(mtof(m), t, sd * 2.7, .5);
      }
      const iv = Q[ch[1]];
      if((p === 5 && R() < .55) || (p === 8 && R() < .3) || (p === 2 && R() < .2)){
        [iv[1], iv[3], iv[2] + (R() < .5 ? 0 : 7)].forEach((x, i) => K.piano(mtof(fold(rm + 12 + x, 55, 72)), t + i * .01, sd * 3, .075, .4));
      }
      if(p % 3 === 0 && R() < .26){
        mel = Math.max(0, Math.min(BLUES.length * 2 - 1, mel + pick(R, [-2, -1, -1, 1, 1, 2])));
        const m = root + 24 + BLUES[mel % 6] + 12 * Math.floor(mel / 6);
        K.piano(mtof(fold(m, 66, 88)), t + (R() < .4 ? sd * .5 : 0), sd * 2.6, .09, .5);
      }
    }};
  },
  ambient(out, snd, R){
    const K = kit(out, snd, R), root = 45 + pick(R, [0, 2, 3, 5, 7]);
    const g = K.loop("bandpass", 520, .5, .03); K.lfo(g.gain, .045, .025);
    let deg = 0;
    return {K, sd:1, tick(t, s){
      if(s % 10 === 0){
        deg = pick(R, [0, 5, 7, 2, 9, 0, 4]);
        [0, 7, 12, pick(R, [14, 16, 19])].forEach((x, i) => K.pad(mtof(root + deg + x), t + i * .6, 13, .03));
      }
      if(R() < .3) K.bell(mtof(root + 36 + pick(R, PENT) + 12 * Math.floor(R() * 2)), t + R() * .9, .05 + R() * .03, .85);
    }};
  },
  rain(out, snd, R){
    const K = kit(out, snd, R), root = 52 + pick(R, [0, 2, 3, 5, 7]);
    K.loop("highpass", 1300, .4, .075);
    const lo = K.loop("lowpass", 700, .5, .05); K.lfo(lo.gain, .09, .02);
    let thunder = 80 + Math.floor(R() * 120);
    return {K, sd:.25, tick(t, s){
      if(R() < .55) K.noise(t + R() * .25, .025, .02 + R() * .035, {type:"bandpass", f:3000 + R() * 4500, q:1.4, pan:R() * 1.6 - .8});
      if(s >= thunder){ thunder = s + 140 + Math.floor(R() * 220); K.noise(t, 6, .22, {type:"lowpass", f:420, f2:70, q:.4, a:.5, tc:1.8, send:.5}); }
      if(R() < .028) K.piano(mtof(root + 12 + pick(R, [0, 3, 5, 7, 10, 12, 15])), t, 3.2, .085, .75);
    }};
  },
  box(out, snd, R){
    const K = kit(out, snd, R), bpm = 78 + Math.floor(R() * 14), sd = 60 / bpm / 2, root = 60 + pick(R, [0, 2, 4, 5, 7]);
    const mk = () => Array.from({length:8}, () => R() < .22 ? -1 : Math.floor(R() * 8));
    let phrase = mk(), rep = 0;
    return {K, sd, tick(t, s){
      const p = s % 8, bar = Math.floor(s / 8);
      if(p === 0 && bar){ rep++; if(rep % 2 === 0) phrase = mk(); else phrase[Math.floor(R() * 8)] = Math.floor(R() * 8); }
      const d = phrase[p];
      if(d >= 0){ const m = root + PENT[d % 5] + 12 * Math.floor(d / 5); K.bell(mtof(m + 12), t, .12, .55); }
      if(p === 0){ const bm = root - 12 + pick(R, [0, 0, 5, 7]); K.voice("sine", mtof(bm), t, sd * 6, .06, {a:.05, tc:sd * 2.5, send:.3}); }
      if(p === 4 && R() < .5) K.bell(mtof(root + 12 + PENT[Math.floor(R() * 5)]), t, .05, .7);
    }};
  }
};

/* ---------- motor ---------- */
function startInst(id){
  stopInst(true);
  const out = ctx.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(1, ctx.currentTime, .6);
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = id === "lofi" ? 3300 : 12000;
  const snd = ctx.createGain(); snd.gain.value = id === "rain" || id === "ambient" ? 1 : .8;
  out.connect(lp); lp.connect(master); snd.connect(wet);
  const R = rng(Date.now() ^ (Math.random() * 1e9));
  const m = MAKERS[id](out, snd, R); m.out = out; m.snd = snd; m.lp = lp; m.id = id;
  inst = m; nextT = ctx.currentTime + .08; stepN = 0;
}
function stopInst(fast){
  if(!inst) return; const m = inst; inst = null;
  const t = ctx.currentTime; m.out.gain.cancelScheduledValues(t); m.out.gain.setValueAtTime(m.out.gain.value, t); m.out.gain.setTargetAtTime(0, t, fast ? .25 : .5);
  setTimeout(() => { try{ m.K.stop(); m.out.disconnect(); m.lp.disconnect(); m.snd.disconnect(); }catch(e){} }, fast ? 2200 : 3500);
}
function loop(){
  if(!inst || !ctx) return;
  const lim = ctx.currentTime + 1.2;
  if(nextT < ctx.currentTime - .3) nextT = ctx.currentTime + .05;
  while(nextT < lim){ inst.tick(nextT, stepN++); nextT += inst.sd; }
}
function autoPick(){
  const h = new Date().getHours();
  return h >= 23 || h < 5 ? "ambient" : h < 9 ? "box" : h < 17 ? "lofi" : h < 22 ? "jazz" : "rain";
}
function resolve(){ return S.auto ? autoPick() : S.st; }

function play(id){
  if(id && !S.auto) S.st = id; else if(id && S.auto){ S.auto = false; S.st = id; }
  const cur = byId(S.st);
  if(cur.real && !S.auto) return playReal(cur);
  stopReal();
  if(!boot()) return false;
  if(ctx.state === "suspended") ctx.resume();
  const real = resolve(); if(S.auto) S.st = real;
  startInst(real); playing = true;
  clearInterval(timer); timer = setInterval(loop, 180); loop();
  clearInterval(autoT); autoT = setInterval(() => { if(playing && S.auto){ const r = autoPick(); if(r !== inst.id){ S.st = r; startInst(r); emit(); renderMini(); } } }, 60000);
  savePrefsNow(); emit(); renderMini(); startViz(); return true;
}
function stopReal(){ if(au){ try{ au.pause(); au.removeAttribute("src"); au.load(); }catch(e){} au = null; } auErr = ""; }
function playReal(st){
  stopInst(true); clearInterval(timer); clearInterval(autoT); stopReal();
  if(!st.url){ playing = false; auErr = "nourl"; savePrefsNow(); emit(); renderMini(); return false; }
  if(isEmbed(st.url)){ playing = false; auErr = ""; savePrefsNow(); emit(); renderMini(); return true; } /* player embutido da própria rádio: ele mesmo toca (app Rádio aberto) */
  au = new Audio(); au.preload = "none"; au.volume = S.vol * S.vol; au.src = st.url;
  const mine = au; playing = true; auErr = "load";
  au.addEventListener("playing", () => { if(au === mine){ auErr = ""; emit(); renderMini(); } });
  au.addEventListener("error", () => { if(au === mine){ playing = false; auErr = "fail"; emit(); renderMini(); } });
  au.addEventListener("stalled", () => { if(au === mine && playing){ auErr = "load"; emit(); } });
  au.play().catch(() => { if(au === mine && auErr === "load"){ /* espera o evento error */ } });
  savePrefsNow(); startViz(); emit(); renderMini(); return true;
}
function pause(){
  if(au){ playing = false; stopReal(); clearTimeout(sleepT); sleepT = 0; sleepAt = 0; emit(); renderMini(); return; }
  if(!playing) return; playing = false; clearInterval(timer); clearInterval(autoT); stopInst(false);
  clearTimeout(sleepT); sleepT = 0; sleepAt = 0;
  emit(); renderMini();
}
function toggle(){ playing ? pause() : play(); }
function tune(id){ if(playing) play(id); else { S.auto = false; S.st = id; savePrefsNow(); emit(); renderMini(); } }
function step(d){ const i = STATIONS.findIndex(s => s.id === S.st); const n = STATIONS[(i + d + STATIONS.length) % STATIONS.length].id; S.auto = false; tune(n); }
function setVol(v){ S.vol = Math.max(0, Math.min(1, v)); if(au) au.volume = S.vol * S.vol; if(master) master.gain.setTargetAtTime(S.vol * S.vol, ctx.currentTime, .05); savePrefsNow(); emit(); }
function setAuto(b){ S.auto = !!b; if(playing) play(); else { if(S.auto) S.st = autoPick(); savePrefsNow(); emit(); renderMini(); } }
function setMini(b){ S.mini = !!b; savePrefsNow(); emit(); renderMini(); }
function sleep(min){
  clearTimeout(sleepT); sleepT = 0; sleepAt = 0;
  if(min > 0){ sleepAt = Date.now() + min * 60000; sleepT = setTimeout(() => { if(master && !au){ master.gain.setTargetAtTime(0, ctx.currentTime, 4); } setTimeout(() => { pause(); if(master) master.gain.value = S.vol * S.vol; }, 9000); }, min * 60000 - 9000 > 0 ? min * 60000 - 9000 : 0); }
  emit();
}
function levels(n){
  const out = new Array(n).fill(0);
  if(au){ if(!playing || auErr) return out; const t = Date.now() / 1000; for(let i = 0; i < n; i++) out[i] = .28 + .22 * Math.sin(t * (2.1 + i * .37) + i) + .12 * Math.sin(t * 5.3 + i * 2); return out; }
  if(!an || !playing) return out;
  const d = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(d);
  const per = Math.max(1, Math.floor(d.length * .7 / n));
  for(let i = 0; i < n; i++){ let s = 0; for(let j = 0; j < per; j++) s += d[Math.min(d.length - 1, 1 + i * per + j)]; out[i] = s / per / 255; }
  return out;
}

/* ---------- mini rádio na tela ---------- */
let mini = null, viz = 0, vizCv = null;
const CSS = `
#radio-mini{position:fixed;z-index:70;width:196px;user-select:none;-webkit-user-select:none;touch-action:none;filter:drop-shadow(0 14px 22px rgba(25,12,60,.38));transition:opacity .25s,transform .25s}
body.locked #radio-mini,body.immersed #radio-mini{display:none}
#radio-mini .rm-ant{position:absolute;top:-34px;right:38px;width:3px;height:40px;border-radius:3px;background:linear-gradient(#e9e3ff,#b8aee0);transform-origin:50% 100%;transform:rotate(16deg);transition:transform .6s}
#radio-mini .rm-ant::after{content:"";position:absolute;top:-4px;left:-3px;width:9px;height:9px;border-radius:50%;background:var(--rm2);box-shadow:0 0 0 2px rgba(255,255,255,.7)}
#radio-mini.on .rm-ant{animation:rmAnt 2.8s ease-in-out infinite}
@keyframes rmAnt{0%,100%{transform:rotate(12deg)}50%{transform:rotate(22deg)}}
#radio-mini .rm-body{position:relative;border-radius:24px 24px 18px 18px;padding:10px;background:linear-gradient(155deg,var(--rm1),var(--rm2));border:2px solid rgba(255,255,255,.6);box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -6px 14px rgba(40,20,90,.18);cursor:grab;display:grid;grid-template-columns:60px 1fr;gap:10px}
#radio-mini .rm-body:active{cursor:grabbing}
#radio-mini .rm-spk{height:76px;border-radius:14px;background:#2a2447;box-shadow:inset 0 3px 8px rgba(0,0,0,.5);overflow:hidden;position:relative}
#radio-mini canvas{display:block;width:100%;height:100%}
#radio-mini .rm-main{display:flex;flex-direction:column;gap:6px;min-width:0}
#radio-mini .rm-scr{height:34px;border-radius:10px;background:rgba(255,255,255,.78);padding:3px 7px;display:flex;flex-direction:column;justify-content:center;overflow:hidden;color:#2a2447;cursor:pointer}
#radio-mini .rm-scr b{font-size:11px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#radio-mini .rm-scr small{font-size:9.5px;opacity:.7;letter-spacing:.06em}
#radio-mini .rm-btns{display:flex;gap:5px;align-items:center}
#radio-mini .rm-btns button{flex:1;height:26px;border-radius:9px;border:0;background:rgba(255,255,255,.62);color:#2a2447;font-size:12px;cursor:pointer;transition:.15s;padding:0}
#radio-mini .rm-btns button:hover{background:#fff;transform:translateY(-1px)}
#radio-mini .rm-btns .rm-pp{flex:1.5;background:#2a2447;color:#fff}
#radio-mini .rm-x{position:absolute;top:-9px;left:-9px;width:22px;height:22px;border-radius:50%;border:2px solid #fff;background:#fff;color:#2a2447;font-size:11px;line-height:1;cursor:pointer;opacity:0;transition:.2s;padding:0}
#radio-mini:hover .rm-x{opacity:1}
#radio-mini .rm-note{position:absolute;bottom:100%;font-size:15px;opacity:0;pointer-events:none;color:var(--rm2)}
#radio-mini.on .rm-note{animation:rmFloat 3.6s ease-in infinite}
#radio-mini .rm-note:nth-of-type(2){left:34px;animation-delay:1.2s!important}#radio-mini .rm-note:nth-of-type(3){left:96px;animation-delay:2.3s!important}#radio-mini .rm-note:nth-of-type(4){left:150px;animation-delay:.6s!important}
@keyframes rmFloat{0%{opacity:0;transform:translateY(8px) rotate(-8deg)}15%{opacity:.95}100%{opacity:0;transform:translateY(-52px) rotate(14deg)}}
body.lite #radio-mini .rm-note,body.lite #radio-mini .rm-ant{animation:none!important}`;
function renderMini(){
  if(!S.mini){ if(mini){ mini.remove(); mini = null; vizCv = null; } return; }
  const s = byId(S.st);
  if(!mini){
    if(!document.getElementById("radio-css")){ const st = document.createElement("style"); st.id = "radio-css"; st.textContent = CSS; document.head.appendChild(st); }
    mini = document.createElement("div"); mini.id = "radio-mini"; mini.setAttribute("role", "region"); mini.setAttribute("aria-label", "Mini rádio");
    mini.innerHTML = `<span class="rm-note">♪</span><span class="rm-note">♫</span><span class="rm-note">♪</span><span class="rm-note">♬</span><i class="rm-ant"></i>
      <div class="rm-body"><button class="rm-x" data-r="x" title="✕" aria-label="Desligar e fechar">✕</button>
        <div class="rm-spk"><canvas width="120" height="152"></canvas></div>
        <div class="rm-main"><div class="rm-scr" data-r="open" title="Abrir o Rádio"><b></b><small></small></div>
        <div class="rm-btns"><button data-r="prev" aria-label="Anterior">⏮</button><button class="rm-pp" data-r="pp" aria-label="Tocar ou pausar">▶</button><button data-r="next" aria-label="Próxima">⏭</button></div></div></div>`;
    document.body.appendChild(mini); vizCv = mini.querySelector("canvas");
    const W = innerWidth, H = innerHeight;
    const x = S.x != null ? S.x : W - 196 - 22, y = S.y != null ? S.y : H - 150 - 64; place(x, y);
    mini.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if(!b) return; const a = b.dataset.r;
      if(a === "pp") toggle(); else if(a === "next") step(1); else if(a === "prev") step(-1);
      else if(a === "x"){ pause(); setMini(false); } else if(a === "open"){ try{ openApp("radio"); }catch(_){} } });
    let drag = null;
    mini.querySelector(".rm-body").addEventListener("pointerdown", e => { if(e.target.closest("button,.rm-scr")) return; const r = mini.getBoundingClientRect(); drag = {dx:e.clientX - r.left, dy:e.clientY - r.top}; e.currentTarget.setPointerCapture(e.pointerId); });
    mini.querySelector(".rm-body").addEventListener("pointermove", e => { if(drag) place(e.clientX - drag.dx, e.clientY - drag.dy); });
    mini.querySelector(".rm-body").addEventListener("pointerup", () => { if(drag){ drag = null; const r = mini.getBoundingClientRect(); S.x = Math.round(r.left); S.y = Math.round(r.top); savePrefsNow(); } });
    addEventListener("resize", () => { if(mini){ const r = mini.getBoundingClientRect(); place(r.left, r.top); } });
  }
  mini.style.setProperty("--rm1", s.c[0]); mini.style.setProperty("--rm2", s.c[1]);
  mini.classList.toggle("on", playing);
  mini.querySelector(".rm-scr b").textContent = s.emoji + " " + nameOf(s) + (S.auto ? " ·auto" : "");
  mini.querySelector(".rm-scr small").textContent = s.real ? (auErr === "nourl" ? "sem endereço" : auErr === "fail" ? "não tocou" : auErr === "load" ? "conectando…" : s.mhz) : s.mhz + " MHz";
  mini.querySelector(".rm-pp").textContent = playing ? "⏸" : "▶";
  startViz();
}
function place(x, y){ if(!mini) return; const w = 196, h = 150; x = Math.max(6, Math.min(innerWidth - w - 6, x)); y = Math.max(40, Math.min(innerHeight - h - 6, y)); mini.style.left = x + "px"; mini.style.top = y + "px"; }
function drawViz(){
  viz = 0; if(!vizCv || !mini) return;
  const g = vizCv.getContext("2d"), W = vizCv.width, H = vizCv.height, n = 5, lv = levels(n), s = byId(S.st);
  g.clearRect(0, 0, W, H);
  const bw = W / n * .66, gap = W / n, lite = typeof ODLite !== "undefined" && ODLite.on && ODLite.on();
  for(let i = 0; i < n; i++){
    const v = playing ? Math.max(.06, lv[i]) : .05, h = Math.round(v * (H - 16) / 8) * 8, x = i * gap + (gap - bw) / 2;
    for(let y = H - 8, k = 0; k < h / 8 + 1 && y > 4; k++, y -= 12){
      const hot = y < H * .3; g.fillStyle = hot ? "#fff" : s.c[0]; g.globalAlpha = playing ? .95 - k * .02 : .35;
      g.beginPath(); g.roundRect ? g.roundRect(x, y - 8, bw, 8, 3) : g.rect(x, y - 8, bw, 8); g.fill();
    }
  }
  g.globalAlpha = 1;
  if(playing && !document.hidden) viz = setTimeout(() => { viz = requestAnimationFrame(drawViz); }, lite ? 200 : 40);
}
function startViz(){ if(viz || !vizCv) return; viz = requestAnimationFrame(drawViz); }
document.addEventListener("visibilitychange", () => { if(!document.hidden && playing) startViz(); });

function init(){ loadPrefs(); if(S.auto) S.st = autoPick(); renderMini(); }
function setUrl(id, url){
  url = (url || "").trim(); if(url && !/^https?:\/\//i.test(url)) return false;
  const r = STATIONS.find(x => x.id === id && x.real); if(!r) return false;
  r.url = url; if(r.custom){ const c = S.custom.find(x => x.id === id); if(c){ c.url = url; r.d = {"pt-BR":url, en:url, es:url}; } } else S.urls[id] = url;
  savePrefsNow(); if(S.st === id && (playing || auErr)) { if(url) playReal(r); else { stopReal(); playing = false; auErr = "nourl"; } }
  emit(); renderMini(); return true;
}
function addCustom(name, url){
  name = (name || "").trim().slice(0, 40); url = (url || "").trim();
  if(!name || !/^https?:\/\//i.test(url)) return null;
  const c = {id:"c" + Date.now().toString(36), name, url}; S.custom.push(c); const st = customToSt(c); STATIONS.push(st);
  savePrefsNow(); emit(); return st.id;
}
function removeCustom(id){
  const i = S.custom.findIndex(x => x.id === id); if(i < 0) return;
  if(S.st === id){ if(playing) pause(); S.st = "lofi"; }
  S.custom.splice(i, 1); const j = STATIONS.findIndex(x => x.id === id); if(j >= 0) STATIONS.splice(j, 1);
  savePrefsNow(); emit(); renderMini();
}
const api = {STATIONS, setUrl, addCustom, removeCustom, state, play, pause, toggle, tune, next:() => step(1), prev:() => step(-1), setVol, setAuto, setMini, sleep, levels, nameOf,
  on(f){ subs.add(f); return () => subs.delete(f); }, init};
window.ODRadio = api;
setTimeout(init, 900);
})();
