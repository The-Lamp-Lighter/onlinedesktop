/* Ponte entre a extensão e a página do Ressonância. Só repassa o áudio depois que a página pede ("rzExt:hello"). */
(() => {
  let port = null, want = false;
  const open = () => {
    if(port) return;
    try{ port = chrome.runtime.connect({name:"rz"}); }catch(e){ port = null; return; }
    port.onMessage.addListener(m => { if(want) window.postMessage({rzExt:true, ...m}, "*"); });
    port.onDisconnect.addListener(() => { port = null; if(want) setTimeout(open, 400); });
  };
  window.addEventListener("message", e => {
    if(e.source !== window || !e.data || !e.data.rzExtReq) return;
    if(e.data.rzExtReq === "hello"){ want = true; open(); window.postMessage({rzExt:true, t:"ready"}, "*"); }
    else if(e.data.rzExtReq === "bye"){ want = false; }
  });
})();
