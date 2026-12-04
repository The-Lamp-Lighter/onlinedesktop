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

let main = null; const mounts = [];
function lang(){ return typeof prefs !== "undefined" ? prefs.lang : "pt-BR"; }
function init(){
  if(main) return main;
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
function unmount(v){ const i = mounts.indexOf(v); if(i >= 0) mounts.splice(i, 1); }
window.ODFS = {init, get main(){ return init(); }, mounts, mount, unmount, kindOf, mimeOf, extOf, NAMES};
})();
