/* ==========================================================================
   OnlineDesktop — js/od-fs.js
   Sistema de arquivos virtual. A árvore (nomes, pastas, tamanhos) fica na chave "od:fs"
   do sistema; o conteúdo de cada arquivo é um bloco comprimido e criptografado dentro do .odisk
   (lido só quando você abre o arquivo). Nada vai para o armazenamento do navegador.
   Também monta outros .odisk em modo somente leitura ("Conectar armazenamento").
   Os apps (mesma origem) usam: parent.ODFS.main  /  parent.ODFS.mounts
   ========================================================================== */
(function(){
"use strict";
const KEY = "od:fs", enc = new TextEncoder(), dec = new TextDecoder();
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 9);
const EXT = {
  image:"png jpg jpeg gif webp svg avif bmp ico heic", audio:"mp3 wav ogg flac m4a aac opus oga", video:"mp4 webm mkv mov m4v ogv avi",
  text:"txt md json csv log js mjs css html htm xml yml yaml ini toml tsv srt py c cpp h java rs go sh bat", pdf:"pdf", archive:"zip rar 7z gz tar xz odisk",
  doc:"doc docx odt rtf ppt pptx odp xls xlsx ods"
};
const MIME = {png:"image/png", jpg:"image/jpeg", jpeg:"image/jpeg", gif:"image/gif", webp:"image/webp", svg:"image/svg+xml", avif:"image/avif", bmp:"image/bmp", mp3:"audio/mpeg", wav:"audio/wav", ogg:"audio/ogg", flac:"audio/flac", m4a:"audio/mp4", aac:"audio/aac", opus:"audio/ogg", mp4:"video/mp4", webm:"video/webm", mov:"video/quicktime", mkv:"video/x-matroska",
  txt:"text/plain", md:"text/markdown", json:"application/json", csv:"text/csv", html:"text/html", css:"text/css", js:"text/javascript", xml:"text/xml", pdf:"application/pdf", zip:"application/zip"};
const NZ = new Set("png jpg jpeg gif webp avif heic mp3 m4a aac ogg opus flac mp4 webm mkv mov m4v zip rar 7z gz xz pdf docx xlsx pptx odt odp ods".split(" "));   // já comprimidos: não gasta tempo tentando
const extOf = n => { const m = /\.([a-z0-9]+)$/i.exec(n || ""); return m ? m[1].toLowerCase() : ""; };
function kindOf(n){ if(n.d) return "dir"; const e = extOf(n.n); for(const k in EXT) if(EXT[k].split(" ").includes(e)) return k; return "file"; }
const mimeOf = (name, given) => given || MIME[extOf(name)] || "application/octet-stream";
const NAMES = {"pt-BR":{root:"Meu disco", docs:"Documentos", img:"Imagens", mus:"Músicas", vid:"Vídeos", dl:"Downloads"}, en:{root:"My disk", docs:"Documents", img:"Images", mus:"Music", vid:"Videos", dl:"Downloads"}, es:{root:"Mi disco", docs:"Documentos", img:"Imágenes", mus:"Música", vid:"Videos", dl:"Descargas"}};
const toBytes = async d => {   // aceita dados vindos de outra janela (iframe): nada de instanceof
  if(typeof d === "string") return enc.encode(d);
  if(d && typeof d.arrayBuffer === "function") return new Uint8Array(await d.arrayBuffer());
  if(ArrayBuffer.isView(d)) return new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
  return new Uint8Array(d);
};

class Vol{
  constructor(name, tree, disk, rw, persist){ this.name = name; this.T = tree; this.disk = disk; this.rw = rw; this._persist = persist; this.hold = 0; this.subs = new Set(); this.id = "v" + uid(); }
  on(f){ this.subs.add(f); return () => this.subs.delete(f); }
  changed(){ if(this.hold) { this.dirty = true; return; } this.dirty = false; if(this._persist) this._persist(this.T); this.subs.forEach(f => { try{ f(); }catch(e){} }); }
  batch(fn){ this.hold++; const done = () => { if(--this.hold === 0 && this.dirty) this.changed(); }; try{ const r = fn(); if(r && r.then) return r.then(v => { done(); return v; }, e => { done(); throw e; }); done(); return r; }catch(e){ done(); throw e; } }
  /* ---- leitura ---- */
  node(id){ return id === "root" ? {id:"root", n:this.name, d:1, p:null} : this.T.nodes[id] || null; }
  kind(n){ return kindOf(n); }
  trashed(id){ for(let n = this.T.nodes[id], g = 0; n && g < 99; n = this.T.nodes[n.p], g++) if(n.x) return true; return false; }
  children(pid){ return Object.values(this.T.nodes).filter(n => n.p === pid && !n.x); }
  trash(){ return Object.values(this.T.nodes).filter(n => n.x); }
  path(id){ const a = []; for(let n = this.node(id), g = 0; n && g < 99; n = n.p ? this.node(n.p) : null, g++) a.unshift(n); return a; }
  favs(){ return Object.values(this.T.nodes).filter(n => n.f && !this.trashed(n.id)); }
  recent(k){ return Object.values(this.T.nodes).filter(n => !n.d && !this.trashed(n.id)).sort((a, b) => b.t - a.t).slice(0, k || 40); }
  search(q){ q = String(q).toLowerCase().trim(); if(!q) return []; return Object.values(this.T.nodes).filter(n => !this.trashed(n.id) && n.n.toLowerCase().includes(q)).slice(0, 200); }
  size(id){ const n = this.node(id); if(!n) return 0; if(!n.d) return n.s || 0; return Object.values(this.T.nodes).filter(c => c.p === id).reduce((a, c) => a + this.size(c.id), 0); }
  count(id){ return Object.values(this.T.nodes).filter(c => c.p === id && !c.x).length; }
  usage(){ const by = {}, all = Object.values(this.T.nodes).filter(n => !n.d); let b = 0; all.forEach(n => { b += n.s || 0; const k = kindOf(n); by[k] = (by[k] || 0) + (n.s || 0); }); return {bytes:b, files:all.length, by, disk:this.disk ? this.disk.usage().file : 0}; }
  async read(id){ const n = this.T.nodes[id]; if(!n || n.d) return null; return (await this.disk.getFile(id)) || new Uint8Array(0); }
  async readText(id){ return dec.decode(await this.read(id)); }
  async blob(id){ const n = this.T.nodes[id]; return new Blob([await this.read(id)], {type:mimeOf(n.n, n.m)}); }
  /* ---- escrita (só no volume principal) ---- */
  need(){ if(!this.rw) throw new Error("ro"); }
  unique(pid, name, except){
    name = String(name || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim().slice(0, 120) || "Sem nome";
    const taken = new Set(Object.values(this.T.nodes).filter(n => n.p === pid && n.id !== except && !n.x).map(n => n.n.toLowerCase()));
    if(!taken.has(name.toLowerCase())) return name;
    const m = /^(.*?)(\.[^.]+)?$/.exec(name), base = m[1], ext = m[2] || ""; let i = 2; while(taken.has((base + " (" + i + ")" + ext).toLowerCase())) i++;
    return base + " (" + i + ")" + ext;
  }
  mkdir(pid, name){ this.need(); const n = {id:uid(), p:pid, n:this.unique(pid, name), d:1, t:Date.now(), c:Date.now()}; this.T.nodes[n.id] = n; this.changed(); return n; }
  async write(pid, name, data, mime){
    this.need(); const b = await toBytes(data), nm = this.unique(pid, name), id = uid();
    this.disk.putFile(id, b, {nz:NZ.has(extOf(nm)) || b.length > 64 * 1048576});
    const n = {id, p:pid, n:nm, m:mimeOf(nm, mime), s:b.length, t:Date.now(), c:Date.now()}; this.T.nodes[id] = n; this.changed(); return n;
  }
  async update(id, data){ this.need(); const n = this.T.nodes[id], b = await toBytes(data); this.disk.putFile(id, b, {nz:NZ.has(extOf(n.n)) || b.length > 64 * 1048576}); n.s = b.length; n.t = Date.now(); this.changed(); return n; }
  rename(id, name){ this.need(); const n = this.T.nodes[id]; if(!n) return null; n.n = this.unique(n.p, name, id); n.t = Date.now(); this.changed(); return n; }
  inside(id, anc){ for(let n = this.T.nodes[id], g = 0; n && g < 99; n = this.T.nodes[n.p], g++) if(n.id === anc) return true; return false; }
  move(ids, pid){ this.need(); ids.forEach(id => { const n = this.T.nodes[id]; if(!n || id === pid || (n.d && this.inside(pid, id))) return; n.p = pid; n.n = this.unique(pid, n.n, id); delete n.x; delete n.xp; }); this.changed(); }
  toTrash(ids){ this.need(); ids.forEach(id => { const n = this.T.nodes[id]; if(n){ n.x = Date.now(); n.xp = n.p; } }); this.changed(); }
  restore(ids){ this.need(); ids.forEach(id => { const n = this.T.nodes[id]; if(!n) return; delete n.x; if(!this.T.nodes[n.p] && n.p !== "root") n.p = "root"; n.n = this.unique(n.p, n.n, id); delete n.xp; }); this.changed(); }
  purge(ids){
    this.need(); const kill = id => { Object.values(this.T.nodes).filter(c => c.p === id).forEach(c => kill(c.id)); const n = this.T.nodes[id]; if(n && !n.d) this.disk.delFile(id); delete this.T.nodes[id]; };
    ids.forEach(kill); this.changed();
  }
  emptyTrash(){ this.purge(this.trash().map(n => n.id)); }
  fav(id, on){ this.need(); const n = this.T.nodes[id]; if(n){ if(on) n.f = 1; else delete n.f; this.changed(); } }
  /* copia (de qualquer volume) para uma pasta deste volume */
  async copyFrom(src, id, pid){
    this.need(); const n = src.node(id); if(!n) return null;
    if(!n.d) return this.write(pid, n.n, await src.read(id), n.m);
    const d = this.mkdir(pid, n.n); for(const c of src.children(id)) await this.copyFrom(src, c.id, d.id); return d;
  }
  /* pasta como .zip (sem comprimir de novo: o .odisk já comprime) */
  async zip(id){
    const files = {}, walk = async (nid, pre) => { for(const c of this.children(nid)){ if(c.d) await walk(c.id, pre + c.n + "/"); else files[pre + c.n] = [await this.read(c.id), {level:0, mtime:c.t}]; } };
    await walk(id, ""); return new Blob([fflate.zipSync(files)], {type:"application/zip"});
  }
}

/* ---------- volume REAL (modo sistema): arquivos de verdade no disco do computador ----------
   A árvore fica espelhada em memória (a interface do Arquivos continua síncrona); cada mudança é aplicada no espelho na hora
   e enviada, em fila e em ordem, ao processo principal (desktop/files.js), que confere tudo antes de tocar no disco.
   Os ids vêm do caminho (iguais em toda sessão), então papel de parede/fundo escolhidos continuam valendo. */
const PCN = {"pt-BR":"Este computador", en:"This computer", es:"Este equipo"};
const STUB = {usage:() => ({file:0}), getFile:async () => null, putFile(){}, delFile(){}};
const hid = rel => { let h1 = 0x811c9dc5, h2 = 0x1b873593; for(let i = 0; i < rel.length; i++){ const c = rel.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0; } return "p" + h1.toString(36) + h2.toString(36); };
const rid12 = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, "0")).join(""); };
class RealVol extends Vol{
  constructor(name){
    super(name, {v:1, nodes:{}}, STUB, true, null);
    this.real = true; this.q = Promise.resolve(); this.pending = 0; this.ready = false; this.scanning = null; this.err = ""; this.favs0 = new Set(); this.free = 0; this.total = 0;
    try{ this.favs0 = new Set(JSON.parse(ODStore.getItem("od:fs-favs") || "[]")); }catch(e){}
  }
  F(m, ...a){ return odDesktop.fs(m, ...a); }
  rel(id){ const n = this.T.nodes[id]; if(!n) return null; const a = []; for(let c = n, g = 0; c && g < 99; c = c.p && c.p !== "root" ? this.T.nodes[c.p] : null, g++) a.unshift(c.n); return a.join("/"); }
  unique(pid, name, except){ let r = super.unique(pid, name, except); if(r.startsWith(".")) r = "_" + r.replace(/^\.+/, ""); return r || "Sem nome"; }
  /* fila: as operações do disco rodam uma por vez, na ordem em que o usuário as fez */
  op(m, ...a){
    this.pending++;
    const p = this.q.then(() => this.F(m, ...a)).then(r => { if(!r || !r.ok) throw Object.assign(new Error((r && (r.msg || r.error)) || "fs"), {code:r && r.error}); return r.data; });
    this.q = p.catch(() => {});
    p.then(() => {}, e => { this.fail(e); }).then(() => { if(--this.pending <= 0){ this.pending = 0; clearTimeout(this.rt); this.rt = setTimeout(() => this.refresh(), 150); } });
    return p;
  }
  fail(e){ try{ if(window.toast) toast("⚠ " + (({exists:"Já existe um item com esse nome", outside:"Caminho fora da sua pasta", toobig:"Arquivo grande demais para abrir aqui"})[e.code] || "Não foi possível gravar no disco"), String(e.message || "").slice(0, 120), "warn"); }catch(x){} console.warn("fs", e); }
  async refresh(){
    if(this.scanning){ this.again = true; return this.scanning; }
    this.scanning = (async () => {
      do{ this.again = false; await this.q; const r = await this.F("scan"); if(!r || !r.ok){ this.err = (r && r.error) || "scan"; break; } this.err = ""; this.apply(r.data); }while(this.again);
      try{ const sf = await this.F("statfs"); if(sf && sf.ok){ this.free = sf.data.free; this.total = sf.data.total; } }catch(e){}
    })().finally(() => { this.scanning = null; this.ready = true; });
    return this.scanning;
  }
  apply(d){
    const nodes = {}, ids = new Map();
    for(const e of d.entries){
      const i = e.p.lastIndexOf("/"), nm = i < 0 ? e.p : e.p.slice(i + 1), pp = i < 0 ? "" : e.p.slice(0, i);
      let id = hid(e.p); while(nodes[id]) id += "x";
      const pid = pp ? ids.get(pp) : "root"; if(!pid) continue; ids.set(e.p, id);
      const n = {id, p:pid, n:nm, d:e.d ? 1 : 0, t:e.t, c:e.c}; if(!e.d){ n.s = e.s; n.m = mimeOf(nm); } if(this.favs0.has(e.p)) n.f = 1; nodes[id] = n;
    }
    for(const t of d.trash){
      const i = t.from.lastIndexOf("/"), pp = i < 0 ? "" : t.from.slice(0, i), pid = (pp ? ids.get(pp) : "root") || "root", id = "t" + t.id;
      nodes[id] = {id, p:pid, n:t.n, d:t.d, s:t.s, t:t.t, c:t.t, x:t.t, xp:pid, tid:t.id, m:t.d ? undefined : mimeOf(t.n)};
    }
    this.T.nodes = nodes; this.changed();
  }
  async start(){
    await this.refresh();
    if(!this.err && !Object.values(this.T.nodes).some(n => !n.x)){ const N = NAMES[lang()] || NAMES["pt-BR"]; await this.batch(() => ["docs", "img", "mus", "vid", "dl"].forEach(k => this.mkdir("root", N[k]))); }
    try{ await this.F("watch"); if(odDesktop.onFsChanged) odDesktop.onFsChanged(() => { if(!this.pending) this.refresh(); }); }catch(e){}
    addEventListener("focus", () => { if(!this.pending) this.refresh(); });
  }
  /* ---- leitura ---- */
  async read(id){ const n = this.T.nodes[id]; if(!n || n.d) return null; const rel = n.tid ? null : this.rel(id); if(rel == null) return new Uint8Array(0);
    const r = await this.F("read", rel); if(!r || !r.ok){ const e = new Error((r && r.error) || "read"); e.code = r && r.error; throw e; } return toBytes(r.data); }
  usage(){ const by = {}, all = Object.values(this.T.nodes).filter(n => !n.d && !n.x); let b = 0; all.forEach(n => { b += n.s || 0; const k = kindOf(n); by[k] = (by[k] || 0) + (n.s || 0); }); return {bytes:b, files:all.length, by, disk:0, free:this.free, total:this.total}; }
  async openNative(id){ const rel = this.rel(id); if(rel == null) return false; const r = await this.F("open", rel); return !!(r && r.ok); }
  /* ---- escrita ---- */
  childRel(pid, nm){ const pr = pid === "root" ? "" : this.rel(pid); return (pr ? pr + "/" : "") + nm; }
  mkdir(pid, name){ this.need(); const nm = this.unique(pid, name), rel = this.childRel(pid, nm), id = hid(rel), n = {id, p:pid, n:nm, d:1, t:Date.now(), c:Date.now()}; this.T.nodes[id] = n; this.changed(); this.op("mkdir", rel); return n; }
  async write(pid, name, data){
    this.need(); const b = await toBytes(data), nm = this.unique(pid, name), rel = this.childRel(pid, nm), id = hid(rel);
    const n = {id, p:pid, n:nm, m:mimeOf(nm), s:b.length, t:Date.now(), c:Date.now()}; this.T.nodes[id] = n; this.changed();
    try{ await this.op("write", rel, b); }catch(e){ delete this.T.nodes[id]; this.changed(); throw e; }
    return n;
  }
  async update(id, data){ this.need(); const n = this.T.nodes[id], b = await toBytes(data); await this.op("write", this.rel(id), b); n.s = b.length; n.t = Date.now(); this.changed(); return n; }
  rename(id, name){ this.need(); const old = this.rel(id), n = super.rename(id, name); if(n){ const nw = this.rel(id); if(nw !== old) this.op("move", old, nw); } return n; }
  move(ids, pid){ this.need(); const olds = ids.map(id => [id, this.rel(id)]); super.move(ids, pid); olds.forEach(([id, o]) => { const nw = this.rel(id); if(o && nw && nw !== o) this.op("move", o, nw); }); }
  toTrash(ids){
    this.need(); const jobs = []; ids.forEach(id => { const n = this.T.nodes[id]; if(n && !n.x){ n.tid = rid12(); jobs.push([this.rel(id), n.tid]); } });
    super.toTrash(ids); jobs.forEach(([r, tid]) => this.op("trash", r, tid));
  }
  restore(ids){
    this.need(); const jobs = []; ids.forEach(id => { const n = this.T.nodes[id]; if(n && n.tid) jobs.push([id, n.tid]); });
    super.restore(ids); jobs.forEach(([id, tid]) => { const r = this.rel(id); if(r) this.op("restore", tid, r); });
  }
  purge(ids){
    this.need(); ids.forEach(id => { const n = this.T.nodes[id]; if(n && n.tid) this.op("purge", n.tid); });
    super.purge(ids);
  }
  fav(id, on){ this.need(); const r = this.rel(id); if(r){ if(on) this.favs0.add(r); else this.favs0.delete(r); try{ ODStore.setItem("od:fs-favs", JSON.stringify([...this.favs0])); }catch(e){} } super.fav(id, on); }
  async copyFrom(src, id, pid){
    this.need(); const n = src.node(id); if(!n) return null;
    if(src !== this) return super.copyFrom(src, id, pid);
    const nm = this.unique(pid, n.n), from = this.rel(id), pr = pid === "root" ? "" : this.rel(pid), to = (pr ? pr + "/" : "") + nm;
    await this.op("copy", from, to); await this.refresh(); return this.T.nodes[hid(to)] || null;
  }
}

let main = null; const mounts = [];
function lang(){ return typeof prefs !== "undefined" ? prefs.lang : "pt-BR"; }
function init(){
  if(main) return main;
  const osI = window.ODLock && ODLock.os && ODLock.os();
  if(osI && window.odDesktop && odDesktop.fs){ main = new RealVol((PCN[lang()] || PCN["pt-BR"])); main.start(); return main; }
  let T = null; try{ T = JSON.parse(ODStore.getItem(KEY) || "null"); }catch(e){}
  const first = !T || !T.nodes; if(first) T = {v:1, nodes:{}};
  const disk = window.ODLock && ODLock.session() ? ODLock.session().disk : null;
  main = new Vol((NAMES[lang()] || NAMES["pt-BR"]).root, T, disk, !!disk, tree => ODStore.setItem(KEY, JSON.stringify(tree)));
  if(first && disk){ const N = NAMES[lang()] || NAMES["pt-BR"]; main.batch(() => { ["docs", "img", "mus", "vid", "dl"].forEach(k => main.mkdir("root", N[k])); }); }
  return main;
}
/* conecta outro .odisk (somente leitura) */
async function mount(file, pw){
  const d = await ODDisk.Disk.open(file, pw); let T = null; try{ T = JSON.parse(d.sys()[KEY] || "null"); }catch(e){}
  if(!T || !T.nodes) T = {v:1, nodes:{}};
  const hint = d.hint || {}, v = new Vol((hint.name ? hint.name + " · " : "") + file.name.replace(/\.odisk$/i, ""), T, d, false, null);
  mounts.push(v); return v;
}
/* monta um disco JÁ aberto (a chave está nele) como volume somente leitura — usado pela importação */
function mountDisk(d, file, T){ const hint = d.hint || {}; if(!T || !T.nodes) T = {v:1, nodes:{}}; const v = new Vol((hint.name ? hint.name + " · " : "") + (file && file.name || "").replace(/\.odisk$/i, ""), T, d, false, null); mounts.push(v); return v; }
function unmount(v){ const i = mounts.indexOf(v); if(i >= 0) mounts.splice(i, 1); }
window.ODFS = {RealVol, init, get main(){ return init(); }, mounts, mount, mountDisk, unmount, kindOf, mimeOf, extOf, NAMES};
})();
