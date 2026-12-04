/* ==========================================================================
   OnlineDesktop — js/od-disk.js
   Formato .odisk: um único arquivo com o sistema inteiro (dados do sistema,
   backups dos apps e, depois, os arquivos), comprimido (deflate nível 9) e
   criptografado (AES-256-GCM, chave derivada da senha com PBKDF2-SHA256).
   O sistema lê o arquivo "em memória": nada é gravado no navegador.

   Layout do arquivo
     "ODSK" | ver u8 | flags u8 | 0 u16 | iterações u32 | salt 16 | dicaLen u16 | dica (JSON, texto aberto: nome/avatar)
     blocos…  cada um: [tamanho u32][iv 12][texto cifrado]   (conteúdo = flag u8 (0 cru, 1 deflate) + dados)
     bloco de índice (mesmo formato)
     rodapé: [offset do índice u32]["ODSE"]
   Senha errada = falha de autenticação do GCM ao ler o índice.
   ========================================================================== */
(function(){
"use strict";
const MAGIC = [0x4f, 0x44, 0x53, 0x4b], END = [0x4f, 0x44, 0x53, 0x45], VER = 1, ITER = 400000;
const enc = new TextEncoder(), dec = new TextDecoder();
const subtle = window.crypto && crypto.subtle;
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const u32 = n => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; };
const rd32 = (a, o) => new DataView(a.buffer, a.byteOffset + o, 4).getUint32(0);
const cat = arr => { let n = 0; arr.forEach(a => n += a.length); const o = new Uint8Array(n); let p = 0; arr.forEach(a => { o.set(a, p); p += a.length; }); return o; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const err = c => { const e = new Error(c); e.code = c; return e; };

async function derive(pw, salt, iter){
  const km = await subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey({name:"PBKDF2", salt, iterations:iter, hash:"SHA-256"}, km, {name:"AES-GCM", length:256}, true, ["encrypt", "decrypt"]);
}
function pack(data, raw){                  // deflate se compensar (raw = já comprimido: só guarda)
  if(raw) return cat([Uint8Array.of(0), data]);
  let z = null; try{ z = fflate.deflateSync(data, {level:9, mem:12}); }catch(e){}
  return z && z.length < data.length ? cat([Uint8Array.of(1), z]) : cat([Uint8Array.of(0), data]);
}
function unpack(b){ return b[0] === 1 ? fflate.inflateSync(b.subarray(1)) : b.subarray(1); }

class Disk{
  constructor(){
    this.salt = null; this.iter = ITER; this.key = null; this.hint = {};
    this.src = null; this.idx = {sys:null, files:{}};   // files: id -> {off,len,size,meta}; off relativo ao arquivo-fonte
    this.pend = new Map();                              // blocos novos/alterados: id -> Uint8Array (conteúdo)
    this.sysData = null; this.sysDirty = false; this.full = false; this.created = Date.now();
  }
  /* ---------- abrir ---------- */
  static async peek(file){
    const h = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    if(!same(h.subarray(0, 4), MAGIC)) throw err("badfile");
    const hl = new DataView(h.buffer).getUint16(28), hint = new Uint8Array(await file.slice(30, 30 + hl).arrayBuffer());
    let o = {}; try{ o = JSON.parse(dec.decode(hint)); }catch(e){}
    return {version:h[4], hint:o, size:file.size};
  }
  static async open(file, pw){
    if(!subtle) throw err("nocrypto");
    const d = new Disk(), h = new Uint8Array(await file.slice(0, 64 * 1024).arrayBuffer());
    if(h.length < 40 || !same(h.subarray(0, 4), MAGIC)) throw err("badfile");
    if(h[4] > VER) throw err("newer");
    const dv = new DataView(h.buffer);
    d.iter = dv.getUint32(8); d.salt = h.slice(12, 28); const hl = dv.getUint16(28);
    try{ d.hint = JSON.parse(dec.decode(h.subarray(30, 30 + hl))); }catch(e){ d.hint = {}; }
    d.hdrLen = 30 + hl; d.src = file;
    const tail = new Uint8Array(await file.slice(file.size - 8).arrayBuffer());
    if(!same(tail.subarray(4), END)) throw err("badfile");
    d.key = await derive(pw, d.salt, d.iter);
    const io = rd32(tail, 0);
    let idx; try{ idx = JSON.parse(dec.decode(await d.readBlock(io, file.size - 8 - io))); }catch(e){ throw err("badpw"); }
    d.idx = idx; d.created = idx.created || Date.now();
    d.sysData = JSON.parse(dec.decode(await d.readBlock(idx.sys.off, idx.sys.len)));
    return d;
  }
  async readBlock(off, len){
    const b = new Uint8Array(await this.src.slice(off, off + len).arrayBuffer());
    const n = rd32(b, 0), iv = b.subarray(4, 16), ct = b.subarray(16, 4 + n);
    const pt = new Uint8Array(await subtle.decrypt({name:"AES-GCM", iv}, this.key, ct));
    return unpack(pt);
  }
  /* cópia de segurança temporária (modo seguro contra falhas): só o JSON do sistema, cifrado com a mesma chave */
  async sealObj(o){ return this.seal(enc.encode(JSON.stringify(o))); }
  async unsealObj(b){ const n = rd32(b, 0), pt = new Uint8Array(await subtle.decrypt({name:"AES-GCM", iv:b.subarray(4, 16)}, this.key, b.subarray(16, 4 + n))); return JSON.parse(dec.decode(unpack(pt))); }
  async rawBlock(off, len){ return new Uint8Array(await this.src.slice(off, off + len).arrayBuffer()); }
  async seal(data, raw){
    const iv = rnd(12), ct = new Uint8Array(await subtle.encrypt({name:"AES-GCM", iv}, this.key, pack(data, raw)));
    return cat([u32(12 + ct.length), iv, ct]);
  }
  /* ---------- criar ---------- */
  static async create(pw, hint, sys){
    if(!subtle) throw err("nocrypto");
    const d = new Disk(); d.salt = rnd(16); d.key = await derive(pw, d.salt, d.iter);
    d.hint = Object.assign({}, hint); d.sysData = sys || {}; d.sysDirty = true; return d;
  }
  /* ---------- dados do sistema ---------- */
  sys(){ return this.sysData; }
  setSys(o){ this.sysData = o; this.sysDirty = true; }
  async checkPassword(pw){ try{ const k = await derive(pw, this.salt, this.iter); const a = new Uint8Array(await subtle.exportKey("raw", k)), b = new Uint8Array(await subtle.exportKey("raw", this.key)); return same(a, b); }catch(e){ return false; } }
  async rekey(pw){ this.salt = rnd(16); this.key = await derive(pw, this.salt, this.iter); this.full = true; this.sysDirty = true; }
  /* ---------- arquivos (usados pelo app Arquivos) ---------- */
  list(){ return Object.assign({}, this.idx.files); }
  async getFile(id){
    if(this.pend.has(id)) return this.pend.get(id);
    const f = this.idx.files[id]; if(!f) return null; return this.readBlock(f.off, f.len);
  }
  putFile(id, bytes, meta){ this.pend.set(id, bytes); this.idx.files[id] = Object.assign({}, this.idx.files[id] || {}, {size:bytes.length, meta:meta || (this.idx.files[id] || {}).meta, off:-1, len:0}); }
  setMeta(id, meta){ if(this.idx.files[id]) this.idx.files[id].meta = meta; this.metaDirty = true; }
  delFile(id){ this.pend.delete(id); delete this.idx.files[id]; this.metaDirty = true; }
  get dirtyData(){ return this.sysDirty || this.pend.size > 0 || this.full || this.metaDirty; }
  usage(){ let n = 0; Object.values(this.idx.files).forEach(f => n += f.size || 0); return {files:Object.keys(this.idx.files).length, bytes:n, file:this.src ? this.src.size : 0}; }
  /* ---------- gravar ---------- */
  async build(){
    const hint = enc.encode(JSON.stringify(this.hint)), head = cat([Uint8Array.from(MAGIC), Uint8Array.of(VER, 1, 0, 0), u32(this.iter), this.salt, Uint8Array.of(hint.length >> 8, hint.length & 255), hint]);
    const parts = [head]; let pos = head.length; const idx = {v:VER, created:this.created, saved:Date.now(), sys:null, files:{}};
    const add = blob => { const o = pos; parts.push(blob); pos += blob.length !== undefined ? blob.length : blob.size; return o; };
    const sysB = await this.seal(enc.encode(JSON.stringify(this.sysData))); idx.sys = {off:add(sysB), len:sysB.length};
    for(const [id, f] of Object.entries(this.idx.files)){
      let blk;
      const nz = !!(f.meta && f.meta.nz);
      if(this.pend.has(id)) blk = await this.seal(this.pend.get(id), nz);
      else if(this.full) blk = await this.seal(await this.readBlock(f.off, f.len), nz);
      else blk = this.src.slice(f.off, f.off + f.len);                  // cópia sem ler na memória
      const len = blk.length !== undefined ? blk.length : blk.size;
      idx.files[id] = {off:add(blk), len, size:f.size, meta:f.meta};
    }
    const iB = await this.seal(enc.encode(JSON.stringify(idx))), io = add(iB);
    parts.push(u32(io), Uint8Array.from(END));
    return {blob:new Blob(parts, {type:"application/octet-stream"}), idx};
  }
  /* depois de gravar: passa a ler do arquivo novo */
  rebase(file, idx){ this.src = file; this.idx = idx; this.pend.clear(); this.sysDirty = false; this.full = false; this.metaDirty = false; }
}
window.ODDisk = {Disk, ITER, supported:!!subtle};
})();
