/* OnlineDesktop — extensão "liberar iframe" (Chrome/Edge): detecta se está instalada e, se não, explica e oferece o download.
   Usada por apps com needsExt (ex.: WhatsApp). A extensão tem ID fixo (campo "key" do manifest) e expõe /ok.json. */
(function(){
const EXT_ID = "akgipajbafampgnpdhjhegbmmnhobmob", ZIP = "extension/od-embed-extensao.zip";
const S = {
  t:["Para abrir o WhatsApp aqui dentro","To open WhatsApp in here","Para abrir WhatsApp aquí dentro"],
  why:["O WhatsApp não deixa outros sites abrirem a página dele dentro deles. Uma extensãozinha do navegador resolve isso, só para o OnlineDesktop e só para o WhatsApp. Ela não lê suas conversas nem acessa outros sites.","WhatsApp does not let other sites open its page inside them. A tiny browser extension solves that, only for OnlineDesktop and only for WhatsApp. It does not read your chats or touch other sites.","WhatsApp no deja que otros sitios abran su página dentro. Una pequeña extensión del navegador lo resuelve, solo para OnlineDesktop y solo para WhatsApp. No lee tus chats ni toca otros sitios."],
  s1:["Baixe a extensão e extraia o .zip numa pasta que você não vá apagar.","Download the extension and unzip it into a folder you will keep.","Descarga la extensión y descomprime el .zip en una carpeta que conserves."],
  s2:["No Chrome ou Edge, abra chrome://extensions (edge://extensions) e ligue o Modo do desenvolvedor.","In Chrome or Edge, open chrome://extensions (edge://extensions) and turn on Developer mode.","En Chrome o Edge, abre chrome://extensions (edge://extensions) y activa el Modo desarrollador."],
  s3:["Clique em “Carregar sem compactação” e escolha a pasta extraída.","Click “Load unpacked” and choose the extracted folder.","Pulsa “Cargar descomprimida” y elige la carpeta extraída."],
  s4:["Com esta aba do OnlineDesktop aberta, clique no ícone da extensão e em “Este site é o meu OnlineDesktop”.","With this OnlineDesktop tab open, click the extension icon and “This site is my OnlineDesktop”.","Con esta pestaña de OnlineDesktop abierta, pulsa el icono de la extensión y “Este sitio es mi OnlineDesktop”."],
  s5:["Volte aqui, recarregue (Ctrl+F5) e abra o WhatsApp de novo. Na primeira vez, leia o QR code com o celular.","Come back here, reload (Ctrl+F5) and open WhatsApp again. The first time, scan the QR code with your phone.","Vuelve aquí, recarga (Ctrl+F5) y abre WhatsApp otra vez. La primera vez, escanea el código QR con el móvil."],
  dl:["Baixar a extensão","Download the extension","Descargar la extensión"], again:["Já instalei, tentar de novo","I installed it, try again","Ya la instalé, reintentar"],
  anyway:["Abrir assim mesmo","Open anyway","Abrir igualmente"], win:["Abrir numa janela do navegador","Open in a browser window","Abrir en una ventana del navegador"],
  fx:["Firefox e derivados ainda não são suportados. Use Chrome ou Edge, ou abra numa janela do navegador.","Firefox and derivatives are not supported yet. Use Chrome or Edge, or open in a browser window.","Firefox y derivados aún no son compatibles. Usa Chrome o Edge, o abre en una ventana del navegador."],
  man:["Ver no manual","See in the manual","Ver en el manual"], found:["Extensão encontrada ✓","Extension found ✓","Extensión encontrada ✓"],
  still:["Ainda não encontrei a extensão. Confira os passos acima e tente de novo.","I still can't find the extension. Check the steps above and try again.","Aún no encuentro la extensión. Revisa los pasos y reintenta."],
  help:["O WhatsApp não carregou? Veja o manual (Seção WhatsApp).","WhatsApp not loading? See the manual (WhatsApp section).","¿WhatsApp no carga? Mira el manual (sección WhatsApp)."]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0), x = k => S[k][li()];
let ok = !!window.odDesktop; /* no app de desktop os quadros são liberados pelo próprio app: não precisa de extensão */
const isFx = () => /firefox/i.test(navigator.userAgent);
function detect(){
  if(ok || window.odDesktop) return Promise.resolve(true);
  if(typeof fetch !== "function" || isFx()) return Promise.resolve(false);
  return fetch("chrome-extension://" + EXT_ID + "/ok.json", {cache:"no-store"}).then(r => r.ok ? r.json() : null).then(j => { ok = !!(j && j.odEmbed); return ok; }).catch(() => false);
}
function card(id, msg){
  const steps = ["s1", "s2", "s3", "s4", "s5"].map(k => "<li>" + esc(x(k)) + "</li>").join("");
  openSheet("embedext", head(x("t")) + `<div class="sh-body">
    <p class="note" style="margin-top:0">${esc(x("why"))}</p>
    ${isFx() ? `<p class="note"><b>${esc(x("fx"))}</b></p>` : ""}
    <ol class="ee-steps">${steps}</ol>
    ${msg ? `<p class="note"><b>${esc(msg)}</b></p>` : ""}
    <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px">
      <a class="btn pri" href="${ZIP}" download="od-embed-extensao.zip">⬇ ${esc(x("dl"))}</a>
      <button class="btn" data-ee="again" data-app="${esc(id)}">${esc(x("again"))}</button>
      <button class="btn" data-ee="anyway" data-app="${esc(id)}">${esc(x("anyway"))}</button>
      <button class="btn" data-ee="win" data-app="${esc(id)}">${esc(x("win"))}</button>
      <button class="btn" data-ee="man">${esc(x("man"))}</button>
    </div></div>`, "narrow");
}
function gate(id){
  detect().then(found => {
    if(found){ if(dlg.open && sheet.dataset.view === "embedext") dlg.close(); openApp(id); }
    else card(id);
  });
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-ee]"); if(!b) return;
  const id = b.dataset.app, a = id && appById(id);
  if(b.dataset.ee === "again") detect().then(f => { if(f){ dlg.close(); openApp(id); } else card(id, x("still")); });
  else if(b.dataset.ee === "anyway"){ ok = true; dlg.close(); openApp(id); }
  else if(b.dataset.ee === "win"){ if(a) window.open(a.url, "_blank", "noopener"); dlg.close(); }
  else if(b.dataset.ee === "man"){ dlg.close(); if(window.ODManual) ODManual.open("whatsapp"); }
});
window.ODEmbedExt = {gate, detect, card, zip:ZIP, helpText:() => x("help"), get ok(){ return ok; }};
})();
