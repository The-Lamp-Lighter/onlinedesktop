/* OnlineDesktop — armazenamento do sistema (ODStore)
   Todo dado do sistema e dos apps passa por aqui. Dois modos:
   - "local":  grava no localStorage do navegador (comportamento padrão);
   - "memory": grava só na memória desta aba (nada fica no navegador) — usado com o .odisk. */
(function(){
  let real = null; try{ real = window.localStorage; real.length; }catch(e){ real = null; }
  const fallback = new Map();          // se o navegador bloquear o localStorage
  let mem = new Map(), mode = "local", rev = 0;
  const subs = new Set();
  const hid = k => k.indexOf("odgate.") === 0;   // chaves da tela de entrada (idioma, avisos) ficam fora do sistema
  const rKeys = () => { const a = []; if(real) for(let i = 0; i < real.length; i++){ const k = real.key(i); if(!hid(k)) a.push(k); } else fallback.forEach((v, k) => { if(!hid(k)) a.push(k); }); return a; };
  const rGet = k => real ? real.getItem(k) : (fallback.has(k) ? fallback.get(k) : null);
  const rSet = (k, v) => { if(real) real.setItem(k, v); else fallback.set(k, v); };
  const rDel = k => { if(real) real.removeItem(k); else fallback.delete(k); };
  function changed(k){
    rev++; subs.forEach(f => { try{ f(k, mode); }catch(e){} });
    if(mode === "memory"){ try{ window.dispatchEvent(new StorageEvent("storage", {key:k})); }catch(e){} }  // o sistema escuta "storage" para saber que algo mudou
  }
  const S = {
    get mode(){ return mode; },
    get rev(){ return rev; },
    get length(){ return mode === "memory" ? mem.size : rKeys().length; },
    key(i){ const k = this.keys(); return i >= 0 && i < k.length ? k[i] : null; },
    keys(){ return mode === "memory" ? Array.from(mem.keys()) : rKeys(); },
    getItem(k){ k = String(k); if(mode === "memory") return mem.has(k) ? mem.get(k) : null; return rGet(k); },
    setItem(k, v){ k = String(k); v = String(v); if(mode === "memory"){ if(mem.get(k) === v) return; mem.set(k, v); } else rSet(k, v); changed(k); },
    removeItem(k){ k = String(k); if(mode === "memory") mem.delete(k); else rDel(k); changed(k); },
    clear(){ if(mode === "memory") mem.clear(); else rKeys().forEach(rDel); changed(null); },
    snapshot(){ const o = {}; this.keys().forEach(k => { o[k] = this.getItem(k); }); return o; },
    /* entra no modo memória com estes dados (e, se pedido, apaga as cópias do navegador) */
    enterMemory(data, wipeLocal){
      mem = new Map(Object.entries(data || {}).map(([k, v]) => [k, String(v)])); mode = "memory";
      if(wipeLocal) rKeys().forEach(rDel);
      changed(null);
    },
    /* volta ao modo normal; se pedido, grava o que está na memória no navegador */
    leaveMemory(toLocal){
      if(mode !== "memory") return; const snap = this.snapshot(); mode = "local"; mem = new Map();
      if(toLocal) Object.entries(snap).forEach(([k, v]) => { try{ rSet(k, v); }catch(e){} });
      changed(null);
    },
    wipeLocal(){ rKeys().forEach(rDel); },
    onChange(f){ subs.add(f); return () => subs.delete(f); }
  };
  window.ODStore = S;
})();
