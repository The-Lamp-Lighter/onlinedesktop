/* Capta o áudio da guia, devolve ao alto-falante (a captura muta a guia) e manda amostras (mono, Int16 em base64) ao Ressonância. */
let ac = null, st = null, node = null, src = null;
const b64 = u8 => { let s = ""; for(let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
async function start(id){
  stop();
  st = await navigator.mediaDevices.getUserMedia({audio:{mandatory:{chromeMediaSource:"tab", chromeMediaSourceId:id}}, video:false});
  ac = new AudioContext(); src = ac.createMediaStreamSource(st);
  src.connect(ac.destination);                                   // você continua ouvindo
  node = ac.createScriptProcessor(2048, 2, 1);
  node.onaudioprocess = e => {
    const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.numberOfChannels > 1 ? e.inputBuffer.getChannelData(1) : a, n = a.length, o = new Int16Array(n);
    for(let i = 0; i < n; i++){ const v = Math.max(-1, Math.min(1, (a[i] + b[i]) * .5)); o[i] = v * 32767; }
    chrome.runtime.sendMessage({to:"page", msg:{t:"pcm", sr:ac.sampleRate, d:b64(new Uint8Array(o.buffer))}});
  };
  src.connect(node); node.connect(ac.destination);               // (saída do node é silêncio)
  st.getAudioTracks()[0].onended = () => chrome.runtime.sendMessage({to:"bg", cmd:"ended"});
}
function stop(){ try{ if(st) st.getTracks().forEach(t => t.stop()); if(node) node.disconnect(); if(src) src.disconnect(); if(ac) ac.close(); }catch(e){} st = node = src = ac = null; }
chrome.runtime.onMessage.addListener(m => { if(!m || m.to !== "off") return; if(m.cmd === "start") start(m.id).catch(e => chrome.runtime.sendMessage({to:"bg", cmd:"ended"})); else if(m.cmd === "stop") stop(); });
