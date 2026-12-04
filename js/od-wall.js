/* ==========================================================================
   OnlineDesktop — js/od-wall.js
   Papel de parede com imagem (do disco .odisk ou do computador — a imagem do computador é
   copiada para dentro do .odisk) e vidro das janelas (transparência + desfoque).
   Preferências: prefs.wallFile (id do arquivo no disco), prefs.glassA (opacidade %, 30–100),
   prefs.glassB (desfoque em px, 0–40).
   ========================================================================== */
(function(){
"use strict";
const S = {
  wall:["Papel de parede com imagem","Image wallpaper","Fondo con imagen"], none:["Nenhuma imagem: usando o papel de parede animado da Coleção.","No image: using the animated wallpaper from the Collection.","Sin imagen: usando el fondo animado de la Colección."],
  fromDisk:["Do meu disco","From my disk","De mi disco"], fromPc:["Do computador","From computer","Del equipo"], clear:["Remover imagem","Remove image","Quitar imagen"],
  glass:["Vidro das janelas","Window glass","Cristal de las ventanas"], opacity:["Opacidade das janelas","Window opacity","Opacidad de las ventanas"], blur:["Desfoque do fundo","Background blur","Desenfoque del fondo"],
  glassNote:["Menos opacidade deixa o fundo aparecer atrás de painéis, menus e apps novos. Apps antigos mantêm o fundo sólido.","Lower opacity lets the background show through panels, menus and newer apps. Older apps keep a solid background.","Menos opacidad deja ver el fondo tras paneles, menús y apps nuevas. Las apps antiguas mantienen fondo sólido."],
  pickT:["Escolher imagem do disco","Choose an image from the disk","Elegir imagen del disco"], noImg:["Nenhuma imagem no disco ainda. Use “Do computador” ou envie imagens pelo app Arquivos.","No images on the disk yet. Use “From computer” or upload images in the Files app.","Aún no hay imágenes en el disco. Usa “Del equipo” o sube imágenes en la app Archivos."],
  saved:["Imagem copiada para o seu .odisk","Image copied into your .odisk","Imagen copiada a tu .odisk"], bad:["Escolha um arquivo de imagem.","Pick an image file.","Elige un archivo de imagen."], reset:["Restaurar","Reset","Restaurar"]
};
const x = k => S[k][prefs.lang === "en" ? 1 : prefs.lang === "es" ? 2 : 0];
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let url = "", cur = null, inp = null;
const A = () => Math.max(30, Math.min(100, +prefs.glassA || 100)), B = () => Math.max(0, Math.min(40, prefs.glassB == null ? 16 : +prefs.glassB));
const hasWall = () => !!url;
const active = () => hasWall() || A() < 100;

/* vidro: deixa --panel/--panel2 translúcidos e liga o desfoque */
function glass(){
  const r = document.documentElement, a = A();
  if(typeof PAL !== "undefined" && PAL && PAL.panel){
    r.style.setProperty("--panel", a < 100 ? `color-mix(in srgb, ${PAL.panel} ${a}%, transparent)` : PAL.panel);
    r.style.setProperty("--panel2", a < 100 ? `color-mix(in srgb, ${PAL.panel2} ${a}%, transparent)` : PAL.panel2);
  }
  r.style.setProperty("--win-a", a + "%"); r.style.setProperty("--win-blur", B() + "px");
  r.classList.toggle("glassy", a < 100); document.body.classList.toggle("glass", active());
  if(typeof wallVisible === "function") wallVisible();
}
/* imagem de fundo (lida de dentro do .odisk) */
async function apply(){
  const id = prefs.wallFile; let next = "";
  if(id && cur !== id){
    try{ const f = ODFS.main, n = f.node(id); if(n && !n.d){ const b = await f.blob(id); next = URL.createObjectURL(b); cur = id; } else { prefs.wallFile = null; savePrefs(); } }catch(e){ next = ""; }
    if(next){ if(url) URL.revokeObjectURL(url); url = next; }
  }else if(!id){ if(url) URL.revokeObjectURL(url); url = ""; cur = null; }
  const el = document.getElementById("wallimg");
  if(el) el.style.backgroundImage = url ? `url("${url}")` : "";
  document.documentElement.classList.toggle("has-wall", !!url); glass(); if(typeof sendPrefs === "function") sendPrefs(true);
}
function html(){
  const th = url ? `<div class="wl-prev" style="background-image:url('${url}')"></div>` : "";
  return `<p class="lbl-h">${E(x("wall"))}</p>
    <div class="wl-row">${th}<div class="wl-btns"><button class="btn sm" data-act="wall-disk">${E(x("fromDisk"))}</button><button class="btn sm" data-act="wall-pc">${E(x("fromPc"))}</button>${url ? `<button class="btn sm ghost" data-act="wall-clear">${E(x("clear"))}</button>` : ""}</div></div>
    ${url ? "" : `<p class="mut wl-note">${E(x("none"))}</p>`}
    <p class="lbl-h">${E(x("glass"))}</p>
    <label class="wl-sl"><span>${E(x("opacity"))} <b id="gl-av">${A()}%</b></span><input type="range" id="gl-a" min="30" max="100" step="1" value="${A()}"></label>
    <label class="wl-sl"><span>${E(x("blur"))} <b id="gl-bv">${B()} px</b></span><input type="range" id="gl-b" min="0" max="40" step="1" value="${B()}"></label>
    <p class="mut wl-note">${E(x("glassNote"))}</p>`;
}
function imgFolder(){
  const f = ODFS.main, names = Object.values(ODFS.NAMES).map(n => n.img.toLowerCase());
  const d = f.children("root").find(n => n.d && names.includes(n.n.toLowerCase())); return d ? d.id : "root";
}
async function setFile(id){ prefs.wallFile = id; savePrefs(); await apply(); if(typeof openAppearance === "function") openAppearance(); }
async function pickDisk(){
  const f = ODFS.main, imgs = Object.values(f.T.nodes).filter(n => !n.d && !n.x && !f.trashed(n.id) && f.kind(n) === "image").sort((a, b) => b.t - a.t);
  openSheet("wallpick", head(x("pickT")) + `<div class="sh-body">${imgs.length ? `<div class="wl-grid">${imgs.map(n => `<button class="wl-it" data-act="wall-set" data-id="${n.id}" title="${E(n.n)}"><i data-th="${n.id}"></i><span>${E(n.n)}</span></button>`).join("")}</div>` : `<p class="mut">${E(x("noImg"))}</p>`}</div><div class="sh-foot"><button class="btn" data-act="appearance">${E(typeof t === "function" ? t("appearance") : "←")}</button></div>`, "narrow");
  for(const n of imgs.slice(0, 40)){ try{ if((n.s || 0) > 12e6) continue; const u = URL.createObjectURL(await f.blob(n.id)), el = document.querySelector(`[data-th="${n.id}"]`); if(el) el.style.backgroundImage = `url("${u}")`; else URL.revokeObjectURL(u); }catch(e){} }
}
function pickPc(){
  if(!inp){ inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.hidden = true; document.body.appendChild(inp);
    inp.addEventListener("change", async () => { const file = inp.files[0]; inp.value = ""; if(!file) return;
      if(!/^image\//.test(file.type)){ toast(x("bad"), "", "warn"); return; }
      const n = await ODFS.main.write(imgFolder(), file.name, file, file.type); toast(x("saved"), n.n, "ok"); setFile(n.id); }); }
  inp.click();
}
function run(act, d){
  if(act === "wall-disk"){ pickDisk(); return true; }
  if(act === "wall-pc"){ pickPc(); return true; }
  if(act === "wall-clear"){ setFile(null); return true; }
  if(act === "wall-set"){ setFile(d.id); return true; }
  return false;
}
let sv = 0;
document.addEventListener("input", e => {
  const id = e.target.id; if(id !== "gl-a" && id !== "gl-b") return;
  if(id === "gl-a"){ prefs.glassA = +e.target.value; const v = document.getElementById("gl-av"); if(v) v.textContent = prefs.glassA + "%"; }
  else{ prefs.glassB = +e.target.value; const v = document.getElementById("gl-bv"); if(v) v.textContent = prefs.glassB + " px"; }
  glass(); clearTimeout(sv); sv = setTimeout(() => { savePrefs(); if(typeof sendPrefs === "function") sendPrefs(true); }, 300);
});
window.ODWall = {apply, glass, html, run, active, info:() => active() ? {a:A(), b:B()} : null};
})();
