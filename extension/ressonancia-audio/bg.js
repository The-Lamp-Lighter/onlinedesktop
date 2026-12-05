/* Clique no ícone = começa (ou para) de enviar o som DA GUIA ATUAL ao Ressonância. O clique é o que o Chrome exige para liberar a captura. */
let capTab = null; const ports = new Set();
const badge = (t, c) => { chrome.action.setBadgeText({text: t}); if (c) chrome.action.setBadgeBackgroundColor({color: c}); };
async function hasOff(){ return (await chrome.runtime.getContexts({contextTypes:["OFFSCREEN_DOCUMENT"]})).length > 0; }
async function start(tab){
  const id = await chrome.tabCapture.getMediaStreamId({targetTabId: tab.id});
  if(!(await hasOff())) await chrome.offscreen.createDocument({url:"offscreen.html", reasons:["USER_MEDIA"], justification:"Captar o áudio da guia para o visualizador"});
  chrome.runtime.sendMessage({to:"off", cmd:"start", id});
  capTab = tab.id; badge("ON", "#2ea043"); broadcast({t:"state", on:true, title: tab.title || ""});
}
async function stop(){
  try{ chrome.runtime.sendMessage({to:"off", cmd:"stop"}); }catch(e){}
  setTimeout(async () => { if(await hasOff()) chrome.offscreen.closeDocument().catch(() => {}); }, 300);
  capTab = null; badge(""); broadcast({t:"state", on:false});
}
chrome.action.onClicked.addListener(async tab => { try{ capTab ? await stop() : await start(tab); }catch(e){ badge("!", "#d73a49"); capTab = null; console.warn(e); } });
chrome.tabs.onRemoved.addListener(id => { if(id === capTab) stop(); });
const broadcast = m => ports.forEach(p => { try{ p.postMessage(m); }catch(e){ ports.delete(p); } });
chrome.runtime.onConnect.addListener(p => { ports.add(p); p.onDisconnect.addListener(() => ports.delete(p)); p.postMessage({t:"state", on: capTab != null}); });
chrome.runtime.onMessage.addListener(m => { if(m && m.to === "page") broadcast(m.msg); if(m && m.to === "bg" && m.cmd === "ended") stop(); });
