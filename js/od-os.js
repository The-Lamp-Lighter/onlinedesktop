/* ==========================================================================
   OnlineDesktop — js/od-os.js
   Modo sistema: exportar TUDO para um .odisk (dados do sistema + arquivos reais) e importar um .odisk
   (da versão web ou de outro computador) para os arquivos reais e para os dados do sistema.
   Só aparece quando o OD roda como sistema (ODLock.os()). Carrega antes do od.js: sem $ nem closePops no carregamento.
   ========================================================================== */
(function(){
"use strict";
const S = {
  title:["Levar seus dados","Move your data","Llevar tus datos"],
  help:["Exporte tudo (perfil, ajustes, apps e arquivos) para um único .odisk protegido por senha, ou importe um .odisk da versão web.","Export everything (profile, settings, apps and files) into one password-protected .odisk, or import a .odisk from the web version.","Exporta todo (perfil, ajustes, apps y archivos) a un único .odisk protegido con contraseña, o importa un .odisk de la versión web."],
  exp:["Exportar tudo (.odisk)","Export everything (.odisk)","Exportar todo (.odisk)"], imp:["Importar de um .odisk","Import from a .odisk","Importar de un .odisk"],
  expT:["Exportar para .odisk","Export to .odisk","Exportar a .odisk"], expP:["O arquivo é criptografado com a senha que você escolher aqui (pode ser a mesma do sistema). Ele será salvo na pasta “{0}” dos seus arquivos.","The file is encrypted with the password you choose here (it can be the same as the system's). It will be saved in the “{0}” folder of your files.","El archivo se cifra con la contraseña que elijas aquí (puede ser la misma del sistema). Se guardará en la carpeta “{0}” de tus archivos."],
  pw:["Senha do arquivo exportado","Password for the exported file","Contraseña del archivo exportado"], pw2:["Repita a senha","Repeat password","Repite la contraseña"],
  inc:["Incluir meus arquivos ({0})","Include my files ({0})","Incluir mis archivos ({0})"], tooBig:["Seus arquivos passam de {0}: só os dados do sistema serão exportados. Copie os arquivos por fora.","Your files exceed {0}: only system data will be exported. Copy the files separately.","Tus archivos superan {0}: solo se exportarán los datos del sistema. Copia los archivos aparte."],
  short:["Use pelo menos 4 caracteres.","Use at least 4 characters.","Usa al menos 4 caracteres."], diff:["As senhas não são iguais.","Passwords don't match.","Las contraseñas no coinciden."],
  go:["Exportar","Export","Exportar"], cancel:["Cancelar","Cancel","Cancelar"], working:["Preparando… {0}","Working… {0}","Preparando… {0}"], encrypting:["Criptografando e gravando…","Encrypting and writing…","Cifrando y guardando…"],
  done:["Exportado","Exported","Exportado"], doneT:["Salvo em {0}","Saved to {0}","Guardado en {0}"], fail:["Não foi possível","Couldn't do it","No fue posible"],
  impT:["Importar um .odisk","Import a .odisk","Importar un .odisk"], impPw:["Senha desse .odisk","That .odisk's password","Contraseña de ese .odisk"], open:["Abrir","Open","Abrir"],
  wrong:["Senha incorreta.","Wrong password.","Contraseña incorrecta."], bad:["Este arquivo não é um .odisk válido.","This isn't a valid .odisk file.","Este archivo no es un .odisk válido."],
  found:["Encontrado: perfil “{0}”, {1} arquivo(s), {2}.","Found: profile “{0}”, {1} file(s), {2}.","Encontrado: perfil “{0}”, {1} archivo(s), {2}."],
  optFiles:["Copiar os arquivos para a pasta “{0}”","Copy the files into the “{0}” folder","Copiar los archivos a la carpeta “{0}”"], optSys:["Importar perfil, ajustes e dados dos apps","Import profile, settings and app data","Importar perfil, ajustes y datos de las apps"],
  optSysN:["Isto substitui os seus dados atuais do mesmo tipo. Uma cópia do sistema de agora fica guardada em system.odisk.bak.","This replaces your current data of the same kind. A copy of the current system is kept in system.odisk.bak.","Esto reemplaza tus datos actuales del mismo tipo. Una copia del sistema actual queda guardada en system.odisk.bak."],
  doImp:["Importar","Import","Importar"], copying:["Copiando arquivos… {0}","Copying files… {1}","Copiando archivos… {0}"], imported:["Importado","Imported","Importado"], reloading:["O sistema vai recarregar para aplicar.","The system will reload to apply it.","El sistema se recargará para aplicarlo."],
  dirExp:["Exportados","Exported","Exportados"], dirImp:["Importados","Imported","Importados"], none:["nada","nothing","nada"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[(typeof prefs !== "undefined" && prefs.lang) || "pt-BR"] || 0);
const x = (k, ...a) => { let s = (S[k] || [k])[li()]; a.forEach((v, i) => { s = s.replace("{" + i + "}", v); }); return s; };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n => n > 1073741824 ? (n / 1073741824).toFixed(2) + " GB" : n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
const CAP = 1024 * 1048576;
const slug = n => (String(n || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "onlinedesktop");
const dis = () => !!(window.ODLock && ODLock.os && ODLock.os());
let busy = false;

function modal(html){
  return new Promise(res => {
    const d = document.createElement("dialog"); d.className = "dk-ask os-dlg"; d.innerHTML = `<div class="dk-box">${html}</div>`; document.body.appendChild(d);
    const done = v => { d.close(); d.remove(); res(v); };
    d.api = {done, el:d, set(sel, t){ const e = d.querySelector(sel); if(e) e.textContent = t; }};
    d.addEventListener("cancel", e => { e.preventDefault(); if(!d.dataset.lock) done(null); });
    d.showModal(); modal.last = d;
  });
}
function progress(title){
  const d = document.createElement("dialog"); d.className = "dk-ask os-dlg"; d.dataset.lock = "1"; d.innerHTML = `<div class="dk-box"><h3>${esc(title)}</h3><p id="os-pg" style="margin:0">…</p><div class="os-bar"><i id="os-bi"></i></div></div>`;
  d.addEventListener("cancel", e => e.preventDefault()); document.body.appendChild(d); d.showModal();
  return {set(t, f){ const p = d.querySelector("#os-pg"), b = d.querySelector("#os-bi"); if(p) p.textContent = t; if(b && f != null) b.style.width = Math.round(f * 100) + "%"; }, close(){ d.close(); d.remove(); }};
}
const dirName = k => S[k][li()];
function folder(name){ const f = ODFS.main; let d = f.children("root").find(n => n.d && n.n.toLowerCase() === name.toLowerCase()); if(!d) d = f.mkdir("root", name); return d; }

/* ---------- exportar ---------- */
async function exportAll(){
  if(busy) return; const vol = ODFS.main, U = vol.usage(), big = U.bytes > CAP, dirN = dirName("dirExp");
  const r = await modal(`<h3>${esc(x("expT"))}</h3><p>${esc(x("expP", dirN))}</p>
    <div class="dk-form"><input class="inp" id="os-p1" type="password" autocomplete="new-password" placeholder="${esc(x("pw"))}" maxlength="64"><input class="inp" id="os-p2" type="password" autocomplete="new-password" placeholder="${esc(x("pw2"))}" maxlength="64">
    <label class="lk-chk"><input type="checkbox" id="os-inc" ${big || !U.files ? "disabled" : "checked"}> ${esc(x("inc", fmt(U.bytes)))}</label>${big ? `<p class="dk-help">${esc(x("tooBig", fmt(CAP)))}</p>` : ""}<p class="dk-msg bad" id="os-msg"></p></div>
    <div class="dk-btns"><button class="btn ghost" data-o="no">${esc(x("cancel"))}</button><button class="btn pri" data-o="go">${esc(x("go"))}</button></div>`);
  // o diálogo acima só resolve quando fechado; a lógica do botão fica no clique global (abaixo)
  return r;
}
async function doExport(dlg){
  const p1 = dlg.querySelector("#os-p1").value, p2 = dlg.querySelector("#os-p2").value, inc = dlg.querySelector("#os-inc").checked, msg = dlg.querySelector("#os-msg");
  if(p1.length < 4){ msg.textContent = x("short"); return; } if(p1 !== p2){ msg.textContent = x("diff"); return; }
  dlg.api.done("go"); busy = true; const pg = progress(x("expT"));
  try{
    const dirN = dirName("dirExp"), vol = ODFS.main, sys = ODStore.snapshot(); delete sys["od:fs"]; const name = (st.profile && st.profile.name) || "OnlineDesktop";
    pg.set(x("working", "0%"), 0);
    const files = []; if(inc){ const walk = pid => vol.children(pid).forEach(n => { files.push(n); if(n.d) walk(n.id); }); walk("root"); }
    const tree = {v:1, nodes:{}}, nid = new Map(); let k = 0; files.forEach(n => { nid.set(n.id, "e" + (k++).toString(36)); });
    const disk = await ODDisk.Disk.create(p1, {name, avatar:st.profile && st.profile.avatar, created:Date.now()}, sys);
    let done = 0; const total = Math.max(1, files.filter(n => !n.d).length);
    for(const n of files){
      const id = nid.get(n.id), pid = n.p === "root" ? "root" : nid.get(n.p); if(!pid) continue;
      tree.nodes[id] = {id, p:pid, n:n.n, d:n.d ? 1 : 0, t:n.t, c:n.c || n.t};
      if(!n.d){ const b = await vol.read(n.id); disk.putFile(id, b, {nz:/\.(png|jpe?g|gif|webp|avif|mp3|m4a|aac|ogg|opus|flac|mp4|webm|mkv|mov|zip|rar|7z|gz|xz|pdf|docx|xlsx|pptx)$/i.test(n.n) || b.length > 64 * 1048576}); tree.nodes[id].s = b.length; tree.nodes[id].m = ODFS.mimeOf(n.n); done++; if(done % 4 === 0) { pg.set(x("working", Math.round(done / total * 100) + "%"), done / total * .8); await new Promise(r => setTimeout(r)); } }
    }
    sys["od:fs"] = JSON.stringify(tree); disk.setSys(sys);
    pg.set(x("encrypting"), .85);
    const {blob} = await disk.build();
    const dir = folder(dirN), fname = slug(name) + "-" + new Date().toISOString().slice(0, 10) + ".odisk";
    const n = await vol.write(dir.id, fname, blob);
    pg.close(); busy = false; toast(x("done"), x("doneT", dirN + "/" + n.n), "ok");
  }catch(e){ pg.close(); busy = false; console.warn(e); toast(x("fail"), String(e && e.message || e).slice(0, 140), "warn"); }
}

/* ---------- importar ---------- */
function pickFile(){
  return new Promise(res => { const i = document.createElement("input"); i.type = "file"; i.accept = ".odisk"; i.hidden = true; i.onchange = () => { const f = i.files[0]; i.remove(); res(f || null); }; document.body.appendChild(i); i.click(); });
}
async function importFlow(file){
  if(busy) return; file = file || await pickFile(); if(!file) return;
  let pk; try{ pk = await ODDisk.Disk.peek(file); }catch(e){ toast(x("fail"), x("bad"), "warn"); return; }
  const name = (pk.hint && pk.hint.name) || file.name;
  const dlg = modal(`<h3>${esc(x("impT"))}</h3><p>${esc(file.name)} · ${esc(fmt(file.size))}${name ? " · " + esc(name) : ""}</p>
    <div class="dk-form"><input class="inp" id="os-ip" type="password" autocomplete="off" placeholder="${esc(x("impPw"))}" maxlength="64"><p class="dk-msg bad" id="os-msg"></p></div>
    <div class="dk-btns"><button class="btn ghost" data-o="no">${esc(x("cancel"))}</button><button class="btn pri" data-o="open">${esc(x("open"))}</button></div>`);
  const d1 = modal.last; d1.file = file; d1.name = name; await dlg;
}
async function doOpen(d1){
  const pw = d1.querySelector("#os-ip").value, msg = d1.querySelector("#os-msg"); if(!pw) return;
  msg.textContent = "…";
  let disk; try{ disk = await ODDisk.Disk.open(d1.file, pw); }catch(e){ msg.textContent = x(e.code === "badpw" ? "wrong" : "bad"); return; }
  d1.api.done("ok");
  let T = null; try{ T = JSON.parse(disk.sys()["od:fs"] || "null"); }catch(e){}
  const nodes = T && T.nodes ? Object.values(T.nodes) : [], files = nodes.filter(n => !n.d), bytes = files.reduce((a, n) => a + (n.s || 0), 0), hint = disk.hint || {};
  const dirN = dirName("dirImp"), sub = (hint.name || slug(d1.file.name)).replace(/[\\/:*?"<>|]/g, "_");
  const dlg = modal(`<h3>${esc(x("impT"))}</h3><p>${esc(x("found", hint.name || "?", files.length, fmt(bytes)))}</p>
    <div class="dk-form"><label class="lk-chk"><input type="checkbox" id="os-f" ${files.length ? "checked" : "disabled"}> ${esc(x("optFiles", dirN + "/" + sub))}</label>
    <label class="lk-chk"><input type="checkbox" id="os-s" checked> ${esc(x("optSys"))}</label><p class="dk-help">${esc(x("optSysN"))}</p></div>
    <div class="dk-btns"><button class="btn ghost" data-o="no">${esc(x("cancel"))}</button><button class="btn pri" data-o="imp">${esc(x("doImp"))}</button></div>`);
  const d2 = modal.last; d2.disk = disk; d2.file = d1.file; d2.dirN = dirN; d2.sub = sub; await dlg;
}
async function doImport(d2){
  const wantF = d2.querySelector("#os-f").checked, wantS = d2.querySelector("#os-s").checked, disk = d2.disk, file = d2.file;
  d2.api.done("imp"); if(!wantF && !wantS) return; busy = true; const pg = progress(x("impT"));
  try{
    if(wantF){
      let T = {v:1, nodes:{}}; try{ T = JSON.parse(disk.sys()["od:fs"]) || T; }catch(e){}
      const src = ODFS.mountDisk ? ODFS.mountDisk(disk, file, T) : null; if(!src) throw new Error("mount");
      const base = ODFS.main.mkdir(folder(d2.dirN).id, d2.sub); const kids = src.children("root"); let i = 0;
      for(const c of kids){ pg.set(x("copying", Math.round(i / Math.max(1, kids.length) * 100) + "%"), i / Math.max(1, kids.length) * .9); await ODFS.main.copyFrom(src, c.id, base.id); i++; }
      ODFS.unmount(src);
    }
    if(wantS){
      pg.set(x("imported"), .95); const sys = disk.sys();
      for(const k of Object.keys(sys)){ if(k === "od:fs" || k === "od:fs-favs") continue; ODStore.setItem(k, sys[k]); }
    }
    pg.set(x("reloading"), 1);
    if(window.ODLock) await ODLock.save({manual:true});
    await new Promise(r => setTimeout(r, 700)); pg.close(); busy = false;
    if(wantS){ toast(x("imported"), x("reloading"), "ok"); setTimeout(() => ODLock.reload(true), 900); } else toast(x("imported"), d2.dirN + "/" + d2.sub, "ok");
  }catch(e){ pg.close(); busy = false; console.warn(e); toast(x("fail"), String(e && e.message || e).slice(0, 140), "warn"); }
}

document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-os]"); if(b){ e.stopPropagation(); if(b.dataset.os === "export") exportAll(); else if(b.dataset.os === "import") importFlow(); return; }
  const o = e.target.closest && e.target.closest(".os-dlg [data-o]"); if(!o) return; e.stopPropagation(); const d = o.closest(".os-dlg"), k = o.dataset.o;
  if(k === "no") d.api.done(null); else if(k === "go") doExport(d); else if(k === "open") doOpen(d); else if(k === "imp") doImport(d);
}, true);
document.addEventListener("keydown", e => { if(e.key === "Enter" && e.target && /^os-(p1|p2|ip)$/.test(e.target.id)){ e.preventDefault(); const d = e.target.closest(".os-dlg"), b = d && d.querySelector(".btn.pri"); if(b) b.click(); } });

window.ODOS = {
  panelHtml(){
    if(!dis()) return "";
    return `<p class="lbl-h" style="margin-top:14px">${esc(x("title"))}</p><p class="dk-help" style="margin-top:0">${esc(x("help"))}</p><div class="dk-acts"><button class="btn" data-os="export">${esc(x("exp"))}</button><button class="btn" data-os="import">${esc(x("imp"))}</button></div>`;
  },
  importFile: importFlow, exportAll, _doImportDisk: null
};
})();
