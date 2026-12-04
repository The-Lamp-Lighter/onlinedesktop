/* ==========================================================================
   OnlineDesktop — shared/od-bridge.js  (ponte dos apps)
   --------------------------------------------------------------------------
   Liga um app ao OnlineDesktop. É o mesmo arquivo para todos os apps.
   O app continua funcionando sozinho (aberto direto) e também sem este arquivo.

   COMO USAR — no <head> do app, antes de tudo:
     <script src="../../shared/od-bridge.js" data-app="anime-atlas"></script>

   Mensagens (todas com a chave "od"):
     OnlineDesktop → app
       prefs     { lang, mode, skin, accent }   idioma, claro/escuro, skin e cor de destaque
       ping      pede um "hello"
     app → OnlineDesktop
       hello     { app }
       key       { key, alt, shift }           atalhos repassados (Alt+K, Alt+I, Alt+1…9, Alt+H)
       notify    { title, text, kind }          aviso no sino do OnlineDesktop
       unlock    { ids:[…] }                    pede para liberar itens da Coleção
       event     { name, data }                 algo aconteceu no app (conquistas)
       immersive { on }                         pede (ou sai da) imersão
       open      { app }                        abrir outro app

   API para o app (window.OD):
     inOD                 true quando está dentro do OnlineDesktop
     lang()               'pt-BR' | 'en' | 'es'
     mode()               'light' | 'dark' | 'auto'
     on(nome, fn)         'prefs' | 'lang' | 'mode'
     notify(title, text, kind)
     unlock(ids) / event(name, data) / immersive(on) / open(app)
   ========================================================================== */
/* armazenamento: dentro do OnlineDesktop (ou numa janela aberta por ele) o localStorage deste app passa a ser o ODStore do sistema */
(function(){
  try{
    const host = (window.parent && window.parent !== window) ? window.parent : window.opener;
    if(!host || !host.ODStore) return; const S = host.ODStore; void S.mode;
    const proxy = new Proxy({}, {
      get(_, p){
        if(p === "getItem") return k => S.getItem(k);
        if(p === "setItem") return (k, v) => S.setItem(k, v);
        if(p === "removeItem") return k => S.removeItem(k);
        if(p === "clear") return () => S.clear();
        if(p === "key") return i => S.key(i);
        if(p === "length") return S.length;
        if(typeof p === "symbol") return undefined;
        const v = S.getItem(p); return v === null ? undefined : v;
      },
      set(_, p, v){ S.setItem(p, v); return true; },
      deleteProperty(_, p){ S.removeItem(p); return true; },
      has(_, p){ return S.getItem(p) !== null; },
      ownKeys(){ return S.keys(); },
      getOwnPropertyDescriptor(_, p){ const v = S.getItem(p); return v === null ? undefined : {value:v, enumerable:true, configurable:true, writable:true}; }
    });
    try{ Object.defineProperty(window, "localStorage", {configurable:true, get(){ return proxy; }}); }catch(e){}
    window.__odShim = (window.localStorage === proxy);
    if(!window.__odShim){   // alguns navegadores (Firefox) não deixam trocar window.localStorage: desvia os métodos do Storage
      try{
        const real = window.localStorage, P = Storage.prototype, o = {g:P.getItem, s:P.setItem, r:P.removeItem, c:P.clear, k:P.key};
        const own = t => t === real;
        P.getItem = function(k){ return own(this) ? S.getItem(k) : o.g.call(this, k); };
        P.setItem = function(k, v){ return own(this) ? S.setItem(k, v) : o.s.call(this, k, v); };
        P.removeItem = function(k){ return own(this) ? S.removeItem(k) : o.r.call(this, k); };
        P.clear = function(){ return own(this) ? S.clear() : o.c.call(this); };
        P.key = function(i){ return own(this) ? S.key(i) : o.k.call(this, i); };
        window.__odShim = true;
      }catch(e){}
    }
  }catch(e){}
})();
(function(){
  "use strict";
  const me = document.currentScript;
  const APP = (me && me.dataset.app) || "app";
  let inOD = false;
  try{ inOD = window.parent !== window && !!window.parent; }catch(e){ inOD = true; }
  let prefs = {lang:"pt-BR", mode:"auto", skin:"aurora"};
  try{ Object.assign(prefs, JSON.parse(localStorage.getItem("od:prefs") || "{}")); }catch(e){}
  const subs = {};
  const emit = (n, v) => (subs[n] || []).forEach(f => { try{ f(v); }catch(e){ console.error(e); } });
  const send = (type, data) => { if(inOD) try{ window.parent.postMessage(Object.assign({od:type, app:APP}, data || {}), "*"); }catch(e){} };
  document.documentElement.lang = prefs.lang || "pt-BR";
  if(inOD) document.documentElement.classList.add("in-od");

  window.addEventListener("message", e => {
    const d = e.data; if(!d || typeof d.od !== "string" || e.source !== window.parent) return;
    if(d.od === "prefs"){
      const old = prefs; prefs = Object.assign({}, prefs, d.prefs || {});
      document.documentElement.lang = prefs.lang;
      emit("prefs", prefs);
      if(old.lang !== prefs.lang) emit("lang", prefs.lang);
      if(old.mode !== prefs.mode || d.force) emit("mode", prefs.mode);
    }
    if(d.od === "ping") send("hello", {shim:!!window.__odShim});
  });
  // atalhos do OnlineDesktop funcionam mesmo com o foco dentro do app
  window.addEventListener("keydown", e => {
    if(!inOD) return;
    const k = e.key.toLowerCase();
    // Ctrl+S salva o sistema; F5 / Ctrl+R passam pelo aviso de "salvar antes de recarregar"
    if((e.ctrlKey || e.metaKey) && !e.altKey && k === "s"){ e.preventDefault(); send("key", {key:"save"}); return; }
    if(k === "f5" || ((e.ctrlKey || e.metaKey) && !e.altKey && k === "r")){ e.preventDefault(); send("key", {key:"reload"}); return; }
    if(!e.altKey || e.ctrlKey || e.metaKey) return;
    if(k === "k" || k === "i" || k === "h" || k === "l" || /^[1-9]$/.test(k)){ e.preventDefault(); send("key", {key:k}); }
  }, true);

  // botão direito: dentro do OnlineDesktop o menu é o do sistema (Shift + botão direito abre o do navegador)
  window.addEventListener("contextmenu", e => {
    if(!inOD || e.defaultPrevented || e.shiftKey) return;
    if(e.target.closest && e.target.closest("input,textarea,select,[contenteditable=''],[contenteditable='true']")) return;
    e.preventDefault(); send("ctx", {x:e.clientX, y:e.clientY});
  });

  /* avisa o sistema que há atividade aqui dentro (para a tela de descanso não ligar com você usando um app) */
  if(inOD){ let lastAct = 0; const act = () => { const n = Date.now(); if(n - lastAct > 2000){ lastAct = n; send("activity"); } };
    ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(n => window.addEventListener(n, act, {passive:true, capture:true})); }

  const hostWin = () => { try{ return (window.parent && window.parent !== window) ? window.parent : window.opener; }catch(e){ return null; } };
  window.OD = {
    inOD, app:APP,
    /* disco do sistema (app Arquivos): OD.fs() devolve o volume principal; OD.saveFile(nome, dados, mime) grava em Downloads */
    fs(){ const h = hostWin(); return h && h.ODFS ? h.ODFS.main : null; },
    async saveFile(name, data, mime){
      const f = this.fs(); if(!f || !f.rw) return null;
      const dl = f.children("root").find(n => n.d && /^(downloads|descargas)$/i.test(n.n));
      const n = await f.write(dl ? dl.id : "root", name, data, mime); this.notify(name, "→ Arquivos", "info"); return n;
    },
    lang: () => prefs.lang || "pt-BR",
    mode: () => prefs.mode || "auto",
    prefs: () => Object.assign({}, prefs),
    on(n, f){ (subs[n] = subs[n] || []).push(f); return this; },
    notify(title, text, kind){ send("notify", {title, text, kind:kind || "info"}); return inOD; },
    unlock(ids){ send("unlock", {ids:[].concat(ids)}); },
    event(name, data){ send("event", {name, data}); },
    immersive(on){ send("immersive", {on:!!on}); },
    open(app){ send("open", {app}); },
    popout(){ send("popout"); }
  };
  send("hello", {shim:!!window.__odShim});
})();
