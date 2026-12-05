/* OnlineDesktop — fundos da tela de bloqueio
   • estilos do sistema: Orbes (original), Aurora, Céu estrelado, Aquarela, Chuva na janela
   • arquivo próprio (imagem ou vídeo) vindo de dentro do .odisk — só vale com o disco aberto, ou seja, no bloqueio depois que você já entrou
   • a escolha do ESTILO do sistema também vai no cabeçalho do .odisk (hint.lk), então a tela de entrada já nasce com ele
   Carregado antes da tela de entrada (index.html); a parte de ajustes só usa o sistema depois de aberto. */
(function(){
const S = {
  title:["Tela de bloqueio", "Lock screen", "Pantalla de bloqueo"],
  orbs:["Orbes", "Orbs", "Orbes"], aurora:["Aurora", "Aurora", "Aurora"], stars:["Céu estrelado", "Starry sky", "Cielo estrellado"], water:["Aquarela", "Watercolor", "Acuarela"], rain:["Chuva na janela", "Rain on glass", "Lluvia en el cristal"],
  mine:["Meu arquivo", "My file", "Mi archivo"], fromDisk:["Do disco", "From the disk", "Del disco"], fromPc:["Do computador", "From this computer", "Del computador"], remove:["Remover arquivo", "Remove file", "Quitar archivo"], now:["Bloquear para ver", "Lock to preview", "Bloquear para ver"],
  note:["Seu arquivo (imagem ou vídeo, até 250 MB) fica guardado no .odisk e aparece quando você bloqueia a tela. A tela de entrada abre antes do disco, então ali vale o estilo do sistema escolhido acima.", "Your file (image or video, up to 250 MB) is kept in the .odisk and shows when you lock the screen. The entry screen opens before the disk does, so it uses the system style chosen above.", "Tu archivo (imagen o vídeo, hasta 250 MB) se guarda en el .odisk y aparece al bloquear la pantalla. La pantalla de entrada se abre antes que el disco, así que ahí vale el estilo del sistema elegido arriba."],
  pickT:["Escolher imagem ou vídeo", "Choose image or video", "Elegir imagen o vídeo"], none:["Nenhuma imagem ou vídeo no disco ainda. Use “Do computador”.", "No images or videos on the disk yet. Use “From this computer”.", "Aún no hay imágenes ni vídeos en el disco. Usa “Del computador”."],
  saved:["Salvo no disco", "Saved to the disk", "Guardado en el disco"], big:["Arquivo grande demais (máx. 250 MB)", "File too big (max 250 MB)", "Archivo demasiado grande (máx. 250 MB)"], bad:["Escolha uma imagem ou um vídeo", "Pick an image or a video", "Elige una imagen o un vídeo"]
};
const IDS = ["orbs", "aurora", "stars", "water", "rain"];
const lg = () => { try{ return ({"pt-BR":0, en:1, es:2})[prefs.lang] || 0; }catch(e){ return 0; } };
const x = k => S[k][lg()];
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const haveP = () => typeof prefs !== "undefined";
const lite = () => !!(window.ODLite && ODLite.on());
const still = () => lite() || (matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || (haveP() && prefs.rm);
const mb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let st = null, mediaUrl = "", mediaId = null, mediaVid = false, inp = null;

/* ---------- peças animadas ---------- */
function mkCanvas(host){
  const cv = document.createElement("canvas"); cv.className = "lkb-cv"; host.appendChild(cv); return cv;
}
function fit(cv){ const d = Math.min(devicePixelRatio || 1, 1.25), w = innerWidth, h = innerHeight; cv.width = Math.round(w * d); cv.height = Math.round(h * d); const g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return {g, w, h}; }

function stars(host){
  const cv = mkCanvas(host); let g, w, h, bg, S2 = [], shoot = null, next = 3;
  const build = () => {
    ({g, w, h} = fit(cv)); bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext("2d"); b.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
    const gr = b.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#060818"); gr.addColorStop(.6, "#1c1a4e"); gr.addColorStop(1, "#4a2f78"); b.fillStyle = gr; b.fillRect(0, 0, w, h);
    const mx = w * .78, my = h * .2, rg = b.createRadialGradient(mx, my, 0, mx, my, h * .45); rg.addColorStop(0, "rgba(255,244,215,.5)"); rg.addColorStop(.3, "rgba(190,200,255,.14)"); rg.addColorStop(1, "rgba(190,200,255,0)"); b.fillStyle = rg; b.fillRect(0, 0, w, h);
    b.fillStyle = "#fff6dc"; b.beginPath(); b.arc(mx, my, Math.min(w, h) * .035, 0, 7); b.fill();
    [["#14123a", .8, 70, 2.2], ["#0b0a26", .88, 50, 3.4]].forEach(([c, base, amp, f], i) => { b.fillStyle = c; b.beginPath(); b.moveTo(0, h); for(let xx = 0; xx <= w; xx += 12) b.lineTo(xx, h * base + Math.sin(xx / w * f * 3 + i * 2) * amp * .5 + Math.sin(xx / w * f * 7 + i) * amp * .18); b.lineTo(w, h); b.closePath(); b.fill(); });
    const r = mb(9); S2 = []; const n = Math.round(w * h / 7000); for(let i = 0; i < n; i++) S2.push({x:r() * w, y:r() * h * .78, r:.4 + r() * r() * 1.8, p:r() * 6.28, s:.6 + r() * 1.8, w:r() < .15});
    draw(0);
  };
  const draw = t => {
    g.drawImage(bg, 0, 0, w, h);
    for(const s of S2){ const a = still() ? .75 : .45 + .55 * Math.sin(t * s.s + s.p) * Math.sin(t * s.s * .7 + s.p * 2); g.fillStyle = s.w ? "rgba(255,236,190," + Math.max(.1, a) + ")" : "rgba(255,255,255," + Math.max(.1, a) + ")"; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); }
    if(!still()){ next -= .042; if(!shoot && next <= 0){ shoot = {x:Math.random() * w * .8 + w * .1, y:Math.random() * h * .3, l:0}; next = 5 + Math.random() * 8; }
      if(shoot){ shoot.l += 14; const x0 = shoot.x + shoot.l * .8, y0 = shoot.y + shoot.l * .45, gr = g.createLinearGradient(x0, y0, x0 - 110, y0 - 62); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 - 110, y0 - 62); g.stroke(); if(shoot.l > 360) shoot = null; } }
  };
  build(); return {frame:draw, resize:build};
}
function rain(host){
  const cv = mkCanvas(host); let g, w, h, bg, drops = [], beads = [];
  const build = () => {
    ({g, w, h} = fit(cv)); bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext("2d"); b.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
    const gr = b.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0a1022"); gr.addColorStop(1, "#1d2c4a"); b.fillStyle = gr; b.fillRect(0, 0, w, h);
    const r = mb(21), cols = [[255, 196, 110], [255, 120, 160], [120, 200, 255], [255, 236, 170], [170, 140, 255]];
    for(let i = 0; i < 34; i++){ const c = cols[i % 5], x0 = r() * w, y0 = h * (.25 + r() * .7), rad = 18 + r() * 70, rg = b.createRadialGradient(x0, y0, 0, x0, y0, rad); rg.addColorStop(0, "rgba(" + c + "," + (.18 + r() * .18) + ")"); rg.addColorStop(.7, "rgba(" + c + ",.08)"); rg.addColorStop(1, "rgba(" + c + ",0)"); b.fillStyle = rg; b.fillRect(x0 - rad, y0 - rad, rad * 2, rad * 2); }
    drops = []; for(let i = 0; i < 90; i++) drops.push({x:r() * w, y:r() * h, v:420 + r() * 520, l:20 + r() * 40, a:.08 + r() * .2});
    beads = []; for(let i = 0; i < 46; i++) beads.push({x:r() * w, y:r() * h, r:2 + r() * 6, v:r() < .25 ? 6 + r() * 20 : 0});
    draw(0);
  };
  const draw = () => {
    g.drawImage(bg, 0, 0, w, h);
    g.lineCap = "round"; for(const d of drops){ if(!still()){ d.y += d.v * .04; d.x -= d.v * .006; if(d.y > h + 50){ d.y = -d.l; d.x = Math.random() * w; } } g.strokeStyle = "rgba(200,220,255," + d.a + ")"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + d.l * .12, d.y - d.l); g.stroke(); }
    for(const p of beads){ if(!still() && p.v){ p.y += p.v * .04; if(p.y > h + 10){ p.y = -10; p.x = Math.random() * w; } else { g.strokeStyle = "rgba(210,225,255,.07)"; g.lineWidth = p.r * .5; g.beginPath(); g.moveTo(p.x, p.y - 30); g.lineTo(p.x, p.y); g.stroke(); } }
      const rg = g.createRadialGradient(p.x - p.r * .3, p.y - p.r * .3, 0, p.x, p.y, p.r); rg.addColorStop(0, "rgba(255,255,255,.55)"); rg.addColorStop(.5, "rgba(190,210,255,.12)"); rg.addColorStop(1, "rgba(190,210,255,.2)"); g.fillStyle = rg; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
  };
  build(); return {frame:draw, resize:build};
}
function water(host){
  const cv = mkCanvas(host); cv.classList.add("lkb-ken");
  const build = () => {
    const {g, w, h} = fit(cv), r = mb(Math.floor(new Date().getHours() / 3) * 101 + 7), hr = new Date().getHours();
    const pal = hr >= 5 && hr < 10 ? [[232, 170, 130], [232, 206, 120], [120, 170, 214], [210, 150, 170]] : hr >= 10 && hr < 17 ? [[84, 150, 214], [120, 190, 170], [150, 150, 214], [220, 190, 120]] : hr >= 17 && hr < 20 ? [[214, 112, 130], [132, 108, 188], [232, 160, 96], [96, 120, 190]] : [[44, 56, 130], [100, 78, 164], [48, 112, 150], [130, 80, 150]];
    g.fillStyle = hr >= 20 || hr < 5 ? "#161a3e" : "#2b2f5e"; g.fillRect(0, 0, w, h);
    for(let i = 0; i < 26; i++){ const c = pal[i % 4], x0 = r() * w, y0 = r() * h, rad = (.18 + r() * .32) * Math.max(w, h), rg = g.createRadialGradient(x0, y0, 0, x0, y0, rad); rg.addColorStop(0, "rgba(" + c + "," + (.28 + r() * .22) + ")"); rg.addColorStop(.6, "rgba(" + c + ",.12)"); rg.addColorStop(1, "rgba(" + c + ",0)"); g.fillStyle = rg; g.fillRect(x0 - rad, y0 - rad, rad * 2, rad * 2); }
    g.lineWidth = 1.5; for(let i = 0; i < 9; i++){ g.strokeStyle = "rgba(255,255,255,.05)"; g.beginPath(); g.ellipse(r() * w, r() * h, (.06 + r() * .12) * w, (.04 + r() * .1) * w, r() * 3, 0, 7); g.stroke(); }
    const gr = mb(3); for(let i = 0; i < Math.round(w * h / 90); i++){ g.fillStyle = gr() < .5 ? "rgba(255,250,240,.06)" : "rgba(30,20,60,.06)"; g.fillRect(gr() * w, gr() * h, 1.4, 1.4); }
    g.fillStyle = "rgba(8,6,28,.34)"; g.fillRect(0, 0, w, h);
  };
  build(); return {frame:null, resize:build};
}
function aurora(host){
  host.insertAdjacentHTML("beforeend", `<div class="lkb-aur"><i></i><i></i><i></i></div>`); return {frame:null, resize:null};
}

/* ---------- montagem ---------- */
function stop(){ if(!st) return; cancelAnimationFrame(st.raf); clearInterval(st.chk); removeEventListener("resize", st.rs); if(st.vid){ try{ st.vid.pause(); st.vid.removeAttribute("src"); st.vid.load(); }catch(e){} } st = null; }
async function mediaFor(id){
  if(!id) return null;
  if(mediaId === id && mediaUrl) return {url:mediaUrl, vid:mediaVid};
  try{ const f = ODFS.main, n = f && f.node(id); if(!n || n.d){ return null; } const b = await f.blob(id); if(mediaUrl) URL.revokeObjectURL(mediaUrl); mediaUrl = URL.createObjectURL(b); mediaId = id; mediaVid = f.kind(n) === "video"; return {url:mediaUrl, vid:mediaVid}; }catch(e){ return null; }
}
function mount(dl, hintStyle){
  stop(); if(!dl) return;
  const old = dl.querySelector(".lkb"); if(old) old.remove();
  const style = IDS.includes(haveP() ? prefs.lockStyle : hintStyle) ? (haveP() ? prefs.lockStyle : hintStyle) : "orbs";
  const wantMedia = haveP() && prefs.lockMedia ? prefs.lockMedia : null;
  const host = document.createElement("div"); host.className = "lkb"; dl.prepend(host); dl.dataset.bg = style;
  const run = (fx) => {
    if(!fx) return; const s = st = {raf:0, fx, vid:null};
    if(fx.frame && !still()){ const t0 = performance.now(), loop = now => { if(st !== s) return; if(dl.open && !document.hidden) fx.frame((now - t0) / 1000); s.raf = requestAnimationFrame(loop); }; s.raf = requestAnimationFrame(loop); }
    s.rs = () => { if(fx.resize) fx.resize(); }; addEventListener("resize", s.rs);
    s.chk = setInterval(() => { if(!dl.open) stop(); }, 1500);
  };
  const useStyle = () => { if(style === "stars") run(stars(host)); else if(style === "rain") run(rain(host)); else if(style === "water") run(water(host)); else if(style === "aurora") run(aurora(host)); };
  if(wantMedia && !(lite())){
    dl.dataset.bg = "media";
    mediaFor(wantMedia).then(m => {
      if(!m || !host.isConnected){ if(host.isConnected){ dl.dataset.bg = style; useStyle(); } return; }
      if(m.vid){ if(still()){ dl.dataset.bg = style; useStyle(); return; } const v = document.createElement("video"); v.className = "lkb-media"; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.src = m.url; host.appendChild(v); v.play().catch(() => {}); stop(); st = {raf:0, vid:v, chk:setInterval(() => { if(!dl.open) stop(); }, 1500), rs:() => {}}; }
      else { const d = document.createElement("div"); d.className = "lkb-media"; d.style.backgroundImage = `url("${m.url}")`; host.appendChild(d); }
      host.insertAdjacentHTML("beforeend", `<div class="lkb-shade"></div>`);
    });
  } else useStyle();
}

/* ---------- ajustes (Aparência) ---------- */
const TH = {orbs:"radial-gradient(circle at 25% 25%,#7b4dff,transparent 55%),radial-gradient(circle at 80% 85%,#e04e9c,transparent 55%),#0e0b1f", aurora:"linear-gradient(160deg,#050a1e,#0b3a3a 55%,#3b1f66)", stars:"radial-gradient(circle at 78% 22%,#fff6dc 0 5%,transparent 6%),radial-gradient(1.5px 1.5px at 30% 40%,#fff,transparent),radial-gradient(1.5px 1.5px at 55% 25%,#fff,transparent),radial-gradient(1.5px 1.5px at 15% 20%,#fff,transparent),linear-gradient(#060818,#4a2f78)", water:"radial-gradient(circle at 20% 30%,#d4708299,transparent 55%),radial-gradient(circle at 80% 70%,#6c9ae0aa,transparent 55%),#2b2f5e", rain:"radial-gradient(circle at 30% 60%,#ffc46e66,transparent 30%),radial-gradient(circle at 70% 40%,#78c8ff66,transparent 30%),linear-gradient(#0a1022,#1d2c4a)"};
function html(){
  const cur = prefs.lockStyle || "orbs", med = prefs.lockMedia && ODFS.main.node(prefs.lockMedia), has = !!(med && !med.d);
  return `<p class="lbl-h">${E(x("title"))}</p>
    <div class="lkb-grid">${IDS.map(id => `<button class="lkb-t${!has && cur === id ? " on" : ""}" data-act="lock-style" data-id="${id}" style="background:${TH[id]}"><span>${E(x(id))}</span></button>`).join("")}<button class="lkb-t${has ? " on" : ""} mine" data-act="lock-disk" ${has ? `style="background:#1c1640"` : ""}><span>${E(x("mine"))}${has ? ": " + E(med.n) : " +"}</span></button></div>
    <div class="wl-btns"><button class="btn sm" data-act="lock-disk">${E(x("fromDisk"))}</button><button class="btn sm" data-act="lock-pc">${E(x("fromPc"))}</button>${has ? `<button class="btn sm ghost" data-act="lock-clear">${E(x("remove"))}</button>` : ""}<button class="btn sm ghost" data-act="lock-now">${E(x("now"))}</button></div>
    <p class="mut wl-note">${E(x("note"))}</p>`;
}
function folder(video){ const f = ODFS.main, names = Object.values(ODFS.NAMES).map(n => (video ? n.vid : n.img).toLowerCase()); const d = f.children("root").find(n => n.d && names.includes(n.n.toLowerCase())); return d ? d.id : "root"; }
function refresh(){ if(typeof openAppearance === "function") openAppearance(); }
function setMedia(id){ prefs.lockMedia = id || null; if(id === null){ mediaId = null; } savePrefs(); refresh(); }
function pickDisk(){
  const f = ODFS.main, imgs = Object.values(f.T.nodes).filter(n => !n.d && !n.x && !f.trashed(n.id) && ["image", "video"].includes(f.kind(n))).sort((a, b) => b.t - a.t);
  openSheet("lockpick", head(x("pickT")) + `<div class="sh-body">${imgs.length ? `<div class="wl-grid">${imgs.map(n => `<button class="wl-it" data-act="lock-set" data-id="${n.id}" title="${E(n.n)}"><i data-th="${n.id}">${f.kind(n) === "video" ? `<b class="vi">🎬</b>` : ""}</i><span>${E(n.n)}</span></button>`).join("")}</div>` : `<p class="mut">${E(x("none"))}</p>`}</div>`);
  (async () => { for(const n of imgs.filter(n => f.kind(n) === "image").slice(0, 40)){ try{ if((n.s || 0) > 12e6) continue; const u = URL.createObjectURL(await f.blob(n.id)), el = document.querySelector(`[data-th="${n.id}"]`); if(el) el.style.backgroundImage = `url("${u}")`; else URL.revokeObjectURL(u); }catch(e){} } })();
}
function pickPc(){
  if(!inp){ inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*,video/*"; inp.hidden = true; document.body.appendChild(inp);
    inp.addEventListener("change", async () => { const file = inp.files[0]; inp.value = ""; if(!file) return;
      if(!/^(image|video)\//.test(file.type)){ toast(x("bad"), "", "warn"); return; }
      if(file.size > 250e6){ toast(x("big"), file.name, "warn"); return; }
      const n = await ODFS.main.write(folder(/^video\//.test(file.type)), file.name, file, file.type); toast(x("saved"), n.n, "ok"); setMedia(n.id); }); }
  inp.click();
}
function run(act, d){
  if(act === "lock-style"){ prefs.lockStyle = d.id; prefs.lockMedia = null; savePrefs(); refresh(); if(window.ODLock) ODLock.save({}); return true; }
  if(act === "lock-disk"){ pickDisk(); return true; }
  if(act === "lock-pc"){ pickPc(); return true; }
  if(act === "lock-set"){ setMedia(d.id); return true; }
  if(act === "lock-clear"){ setMedia(null); return true; }
  if(act === "lock-now"){ const dl = document.getElementById("dlg"); if(dl && dl.open) dl.close(); setTimeout(() => window.ODLock && ODLock.lock(), 250); return true; }
  return false;
}
window.ODLockBg = {mount, stop, html, run, IDS};
})();
