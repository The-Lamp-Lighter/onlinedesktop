/* OnlineDesktop — apps por link: cola um endereço, o app ganha o ícone do site e abre num quadro */
(function(){
const S = {
  add:["Adicionar app por link","Add app from link","Añadir app por enlace"], manage:["Gerenciar apps por link","Manage link apps","Gestionar apps por enlace"],
  sec:["Seus apps por link","Your link apps","Tus apps por enlace"], addBtn:["Adicionar","Add","Añadir"], manageBtn:["Gerenciar","Manage","Gestionar"],
  url:["Endereço do site","Website address","Dirección del sitio"], name:["Nome do app","App name","Nombre de la app"], color:["Cor","Color","Color"],
  mode:["Como abrir","How to open","Cómo abrir"], inFrame:["Dentro do OnlineDesktop","Inside OnlineDesktop","Dentro de OnlineDesktop"], inWin:["Em janela própria","In its own window","En ventana propia"],
  icon:["Ícone","Icon","Icono"], pick:["Escolher imagem","Choose image","Elegir imagen"], auto:["Usar o do site","Use the site's","Usar el del sitio"],
  cancel:["Cancelar","Cancel","Cancelar"], save:["Salvar","Save","Guardar"], remove:["Remover","Remove","Quitar"], edit:["Editar","Edit","Editar"],
  none:["Nenhum app por link ainda.","No link apps yet.","Aún no hay apps por enlace."], bad:["Digite um endereço válido (https://…)","Enter a valid address (https://…)","Escribe una dirección válida (https://…)"],
  warn:["Esse site costuma recusar abrir dentro de outro site. Sugestão: abrir em janela própria.","This site usually refuses to open inside another site. Suggestion: open in its own window.","Este sitio suele negarse a abrirse dentro de otro sitio. Sugerencia: abrir en ventana propia."],
  hideNow:["Não mostrar","Don't show","No mostrar"], hideNever:["Não mostrar nunca mais","Never show again","No mostrar nunca más"], close:["Fechar aviso","Close notice","Cerrar aviso"],
  hint:["Se a página ficar em branco, o site não permite abrir aqui.","If the page stays blank, the site does not allow opening here.","Si la página queda en blanco, el sitio no permite abrirse aquí."],
  reload:["Recarregar","Reload","Recargar"], out:["Abrir em janela própria","Open in own window","Abrir en ventana propia"], always:["Sempre abrir fora","Always open outside","Abrir siempre fuera"],
  desc:["Atalho para","Shortcut to","Acceso directo a"], noteSafe:["O site abre isolado: não consegue mexer nos seus dados do OnlineDesktop.","The site opens isolated: it cannot touch your OnlineDesktop data.","El sitio se abre aislado: no puede tocar tus datos de OnlineDesktop."]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0);
const x = k => S[k][li()];
const BLOCK = ["google.", "youtube.", "youtu.be", "github.com", "facebook.", "instagram.", "twitter.com", "x.com", "linkedin.", "discord.", "openai.", "chatgpt.", "netflix.", "amazon.", "spotify.", "reddit.", "twitch.", "tiktok.", "pinterest.", "whatsapp.", "notion.so", "microsoft.", "office.", "live.com", "apple.com", "paypal.", "gitlab.com", "figma.", "canva.", "claude.ai", "anthropic.", "bing.com", "yahoo.", "primevideo.", "disneyplus.", "hbomax.", "max.com", "crunchyroll.", "steampowered.", "epicgames.", "itch.io"];
const blocked = host => BLOCK.some(b => host.includes(b));

let draft = null;
function hostOf(u){ try{ return new URL(u).hostname.replace(/^www\./, ""); }catch(e){ return ""; } }
function normUrl(v){ v = String(v || "").trim(); if(!v) return ""; if(!/^https?:\/\//i.test(v)) v = "https://" + v; try{ const u = new URL(v); return /\./.test(u.hostname) || u.hostname === "localhost" ? u.href : ""; }catch(e){ return ""; } }
function niceName(host){ const p = host.split("."); let n = p.length > 2 && p[p.length - 2].length <= 3 ? p[p.length - 3] : p.length > 1 ? p[p.length - 2] : p[0]; n = n || host; return n.charAt(0).toUpperCase() + n.slice(1); }
function hashColor(host){ let h = 0; for(const c of host) h = (h * 31 + c.charCodeAt(0)) >>> 0; return hsl(h % 360, 62, 56); }
function hsl(h, s, l){ s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); const hx = v => Math.round(v * 255).toString(16).padStart(2, "0"); return "#" + hx(f(0)) + hx(f(8)) + hx(f(4)); }
const favUrl = host => "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(host) + "&sz=128";

function tile(ua){
  const c = ua.color || "#7C5CFF", src = ua.icon || (ua.iconOk ? ua.iconUrl : ""), letter = (ua.name || "?").trim().charAt(0).toUpperCase() || "?";
  return `<svg viewBox="0 0 64 64"><defs><linearGradient id="ug" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc(c)}"/><stop offset="1" stop-color="#1b1640"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="18" fill="url(#ug)"/>` +
    (src ? `<rect x="13" y="13" width="38" height="38" rx="11" fill="#fff" fill-opacity=".96"/><image href="${esc(src)}" x="17" y="17" width="30" height="30" preserveAspectRatio="xMidYMid meet"/>` :
      `<text x="32" y="43" text-anchor="middle" font-size="30" font-weight="800" fill="#fff" font-family="Outfit,system-ui,sans-serif">${esc(letter)}</text>`) +
    `<rect x="2.8" y="2.8" width="58.4" height="58.4" rx="17.2" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.4"/></svg>`;
}

/* ---------- registro no sistema ---------- */
function reg(ua){
  ICONS[ua.id] = tile(ua);
  const ap = APPS.find(a => a.id === ua.id), host = hostOf(ua.url);
  const o = {id:ua.id, name:ua.name, group:"tools", url:ua.url, color:ua.color || "#7C5CFF", custom:true, host,
    allow:"fullscreen; clipboard-write; autoplay; picture-in-picture; encrypted-media",
    desc:{"pt-BR":x("desc") + " " + host, en:S.desc[1] + " " + host, es:S.desc[2] + " " + host}};
  if(ua.mode === "window") o.external = ua.url;
  if(ap) Object.assign(ap, o, ua.mode === "window" ? {} : {external:undefined}); else APPS.push(o);
}
function load(){ for(let i = APPS.length - 1; i >= 0; i--) if(APPS[i].custom && !APPS[i].id) APPS.splice(i, 1); delete ICONS[""]; (st.userApps || []).forEach(ua => { reg(ua); if(!ua.icon && !ua.iconOk) probe(ua, true); }); }
function refreshUI(){ if(window.renderRail) renderRail(); if(window.renderTabs) renderTabs(); if(st.active === "home") renderHome(); if(dlg.open && sheet.dataset.view === "uapps") sheet.innerHTML = manageHtml(); }

/* descobre o ícone do site: carrega a imagem; se for o globinho padrão (16px) usa a letra */
function probe(ua, quiet){
  const host = hostOf(ua.url); if(!host) return Promise.resolve(false);
  ua.iconUrl = ua.iconUrl || favUrl(host);
  return new Promise(res => {
    const im = new Image();
    im.onload = async () => {
      if(im.naturalWidth <= 16){ res(false); return; }
      ua.iconOk = true;
      try{ const r = await fetch(ua.iconUrl, {mode:"cors"}); if(r.ok){ const b = await r.blob(); if(b.size < 120000){ const du = await new Promise(rs => { const fr = new FileReader(); fr.onload = () => rs(fr.result); fr.readAsDataURL(b); }); ua.icon = du; if(!ua.colorSet) ua.color = await dominant(du) || ua.color; } } }catch(e){}
      if(ua.id && (st.userApps || []).some(u => u.id === ua.id)){ reg(ua); saveState(); refreshUI(); } res(true);
    };
    im.onerror = () => res(false);
    im.referrerPolicy = "no-referrer"; im.src = ua.iconUrl;
  });
}
function dominant(du){
  return new Promise(res => { const im = new Image(); im.onload = () => { try{ const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d"); g.drawImage(im, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let best = null, bs = -1;
    for(let i = 0; i < d.length; i += 4){ const r = d[i], gg = d[i + 1], b = d[i + 2], a = d[i + 3]; if(a < 200) continue; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0, v = mx / 255, sc = sat * (v > .25 && v < .98 ? 1 : .2); if(sc > bs){ bs = sc; best = [r, gg, b]; } }
    if(!best || bs < .25) return res(null); res("#" + best.map(v => v.toString(16).padStart(2, "0")).join("")); }catch(e){ res(null); } }; im.onerror = () => res(null); im.src = du; });
}

/* ---------- janela do app (barra fina + quadro isolado) ---------- */
function decorate(el, ifr, a){
  ifr.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-presentation allow-pointer-lock");
  ifr.setAttribute("referrerpolicy", "no-referrer"); el.classList.add("u");
  const bar = document.createElement("div"); bar.className = "ub";
  const showH = !prefs.hideUbHint;
  bar.innerHTML = `<span class="ic">${icon(a.id)}</span><b>${esc(a.host || a.name)}</b><span class="ub-h"><i>${showH ? esc(x("hint")) : ""}</i><span class="ub-ch" hidden><button class="txt" data-ub="hnow">${esc(x("hideNow"))}</button><button class="txt" data-ub="hnever">${esc(x("hideNever"))}</button></span></span>
    <button data-ub="reload" title="${esc(x("reload"))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/></svg></button>
    <button data-ub="out" title="${esc(x("out"))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></button>
    <button data-ub="always" class="txt">${esc(x("always"))}</button>
    <button class="ub-x" data-ub="hx" title="${esc(x("close"))}" aria-label="${esc(x("close"))}">✕</button>`;
  if(prefs.hideUbHint) bar.hidden = true;
  el.insertBefore(bar, ifr);
  bar.addEventListener("click", e => {
    const b = e.target.closest("[data-ub]"); if(!b) return;
    const hb = bar.querySelector(".ub-h");
    if(b.dataset.ub === "hx"){ const ch = hb.querySelector(".ub-ch"); ch.hidden = !ch.hidden; hb.querySelector("i").hidden = !ch.hidden; return; }
    if(b.dataset.ub === "hnow"){ bar.hidden = true; return; }
    if(b.dataset.ub === "hnever"){ prefs.hideUbHint = true; savePrefs(); document.querySelectorAll(".ub").forEach(h => h.hidden = true); return; }
    if(b.dataset.ub === "reload"){ try{ ifr.src = a.url; }catch(_){} }
    else if(b.dataset.ub === "out"){ window.open(a.url, "_blank", "noopener"); }
    else if(b.dataset.ub === "always"){ const ua = (st.userApps || []).find(u => u.id === a.id); if(ua){ ua.mode = "window"; reg(ua); saveState(); } window.open(a.url, "_blank", "noopener"); closeTab(a.id); refreshUI(); toast(a.name, x("inWin"), "ok"); }
  });
}

/* ---------- diálogo de adicionar/editar ---------- */
function addHtml(){
  const d = draft, host = hostOf(d.url);
  return head(d.id ? x("edit") : x("add")) + `<div class="sh-body ua">
    <label class="lbl-h" for="ua-url">${esc(x("url"))}</label>
    <input id="ua-url" class="inp" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://exemplo.com" value="${esc(d.url)}">
    <div class="ua-prev"><span class="ic" id="ua-ic">${tile(d)}</span><div style="flex:1;min-width:0"><label class="lbl-h" for="ua-name" style="margin:0 0 4px">${esc(x("name"))}</label><input id="ua-name" class="inp" type="text" value="${esc(d.name)}" maxlength="40"></div></div>
    <div class="ua-row"><div><p class="lbl-h" style="margin:0 0 6px">${esc(x("color"))}</p><input id="ua-color" type="color" value="${esc(d.color)}"></div>
      <div style="flex:1"><p class="lbl-h" style="margin:0 0 6px">${esc(x("icon"))}</p><div class="row" style="gap:8px;flex-wrap:wrap"><label class="btn sm" style="cursor:pointer">${esc(x("pick"))}<input id="ua-file" type="file" accept="image/*" hidden></label><button class="btn sm" data-ua="autoicon">${esc(x("auto"))}</button></div></div></div>
    <p class="lbl-h" style="margin:14px 0 6px">${esc(x("mode"))}</p>
    <div class="seg"><button class="${d.mode !== "window" ? "on" : ""}" data-ua-mode="frame">${esc(x("inFrame"))}</button><button class="${d.mode === "window" ? "on" : ""}" data-ua-mode="window">${esc(x("inWin"))}</button></div>
    <p class="note" id="ua-warn" style="margin:10px 0 0" ${host && blocked(host) && d.mode !== "window" && !window.odDesktop ? "" : "hidden"}>⚠ ${esc(x("warn"))}</p>
    <p class="note" style="margin:6px 0 0">${esc(x("noteSafe"))}</p>
    <p class="note" id="ua-err" style="color:#ff8fa8;margin:6px 0 0" hidden>${esc(x("bad"))}</p>
    <div class="row" style="margin-top:16px;justify-content:flex-end;gap:8px"><button class="btn" data-ua="cancel">${esc(x("cancel"))}</button><button class="btn pri" data-ua="save">${esc(x("save"))}</button></div></div>`;
}
function openAdd(id){
  const ex = id && (st.userApps || []).find(u => u.id === id);
  draft = ex ? Object.assign({}, ex) : {id:"", name:"", url:"", color:"#7C5CFF", mode:"frame", colorSet:false, icon:"", iconUrl:"", iconOk:false};
  openSheet("uapps-add", addHtml(), "narrow");
  setTimeout(() => { const i = document.getElementById("ua-url"); if(i) i.focus(); }, 60);
}
let urlTimer = 0;
function onUrl(){
  const v = document.getElementById("ua-url").value, u = normUrl(v), host = hostOf(u);
  draft.url = v; document.getElementById("ua-err").hidden = true;
  if(!host){ return; }
  if(!draft.nameSet){ draft.name = niceName(host); document.getElementById("ua-name").value = draft.name; }
  if(!draft.colorSet){ draft.color = hashColor(host); document.getElementById("ua-color").value = draft.color; }
  if(!draft.mode || !draft.modeSet) draft.mode = blocked(host) && !window.odDesktop ? "window" : "frame"; /* no app de desktop tudo abre em quadro */
  syncMode(); draft.icon = ""; draft.iconOk = false; draft.iconUrl = favUrl(host); paintPrev();
  clearTimeout(urlTimer); urlTimer = setTimeout(async () => {
    const snap = draft.url; const ok = await probe(Object.assign(draft, {}), true);
    if(draft.url === snap){ paintPrev(); }
  }, 450);
}
function syncMode(){ sheet.querySelectorAll("[data-ua-mode]").forEach(b => b.classList.toggle("on", b.dataset.uaMode === draft.mode)); const w = document.getElementById("ua-warn"), host = hostOf(normUrl(draft.url)); w.hidden = !!window.odDesktop || !(host && blocked(host) && draft.mode !== "window"); }
function paintPrev(){ const e = document.getElementById("ua-ic"); if(e) e.innerHTML = tile(draft); }
function saveDraft(){
  const u = normUrl(draft.url); if(!u){ document.getElementById("ua-err").hidden = false; return; }
  const ua = {id:draft.id || "u-" + Math.random().toString(36).slice(2, 8), name:(document.getElementById("ua-name").value.trim() || niceName(hostOf(u))).slice(0, 40), url:u, color:draft.color, mode:draft.mode === "window" ? "window" : "frame", colorSet:draft.colorSet, icon:draft.icon || "", iconUrl:draft.iconUrl || favUrl(hostOf(u)), iconOk:!!draft.iconOk};
  st.userApps = st.userApps || []; const i = st.userApps.findIndex(v => v.id === ua.id);
  if(i >= 0){ const old = st.userApps[i]; if(old.url !== ua.url && frames[ua.id]) closeTab(ua.id); st.userApps[i] = ua; } else st.userApps.push(ua);
  reg(ua); saveState(); dlg.close(); refreshUI(); toast(ua.name, x("addBtn") + " ✓", "ok");
  if(!ua.icon && !ua.iconOk) probe(ua, true);
}
function manageHtml(){
  const L = st.userApps || [];
  return head(x("manage")) + `<div class="sh-body">${L.length ? `<div class="tm">${L.map(u => `<div class="tm-row"><span class="ic">${icon(u.id)}</span><div class="tm-n"><b>${esc(u.name)}</b><small>${esc(hostOf(u.url))} · ${esc(u.mode === "window" ? x("inWin") : x("inFrame"))}</small></div><button class="btn" data-ua-edit="${esc(u.id)}">${esc(x("edit"))}</button><button class="btn" data-ua-del="${esc(u.id)}">${esc(x("remove"))}</button></div>`).join("")}</div>` : `<p class="note">${esc(x("none"))}</p>`}
    <div class="row" style="margin-top:16px"><button class="btn pri" data-act="app-add">+ ${esc(x("addBtn"))}</button></div></div>`;
}

function favStar(id){ const on = typeof isFav === "function" && isFav(id), tt = esc(t(on ? "favDel" : "favAdd")); return `<span class="fav${on ? " on" : ""}" role="button" data-act="fav" data-app="${esc(id)}" aria-pressed="${on}" title="${tt}" aria-label="${tt}">${on ? "★" : "☆"}</span>`; }
function homeHtml(){
  const L = st.userApps || [];
  return `<section class="sec"><div class="sec-h"><h2>${esc(x("sec"))}</h2><span style="display:flex;gap:8px">${L.length ? `<button class="btn sm" data-act="app-manage">${esc(x("manageBtn"))}</button>` : ""}<button class="btn sm" data-act="app-add">+ ${esc(x("addBtn"))}</button></span></div>
    <div class="apps">${L.map(u => `<button class="app-card${frames[u.id] ? " is-open" : ""}" style="--c:${esc(u.color)}" data-act="open" data-app="${esc(u.id)}"><span class="ic">${icon(u.id)}</span><span class="t"><h3>${esc(u.name)}</h3><p>${esc(hostOf(u.url))}</p></span>${favStar(u.id)}</button>`).join("")}
      <button class="app-card add" data-act="app-add"><span class="ic"><svg viewBox="0 0 64 64"><rect x="3" y="3" width="58" height="58" rx="18" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 6" opacity=".5"/><path d="M32 20v24M20 32h24" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></span><span class="t"><h3>${esc(x("add"))}</h3><p>${esc(x("hint").split(".")[0] === x("hint") ? "" : "")}https://…</p></span></button></div></section>`;
}

/* eventos */
document.addEventListener("input", e => {
  if(e.target.id === "ua-url") onUrl();
  if(e.target.id === "ua-name"){ draft.name = e.target.value; draft.nameSet = true; paintPrev(); }
  if(e.target.id === "ua-color"){ draft.color = e.target.value; draft.colorSet = true; paintPrev(); }
});
document.addEventListener("change", async e => {
  if(e.target.id === "ua-file" && e.target.files[0]){
    const f = e.target.files[0]; const du = await new Promise(rs => { const fr = new FileReader(); fr.onload = () => rs(fr.result); fr.readAsDataURL(f); });
    const small = await new Promise(rs => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); const k = Math.min(128 / im.width, 128 / im.height); g.drawImage(im, (128 - im.width * k) / 2, (128 - im.height * k) / 2, im.width * k, im.height * k); rs(c.toDataURL("image/png")); }; im.onerror = () => rs(""); im.src = du; });
    if(small){ draft.icon = small; draft.iconOk = true; if(!draft.colorSet){ const dc = await dominant(small); if(dc){ draft.color = dc; document.getElementById("ua-color").value = dc; } } paintPrev(); }
  }
});
document.addEventListener("click", e => {
  const m = e.target.closest("[data-ua-mode]"); if(m){ draft.mode = m.dataset.uaMode; draft.modeSet = true; syncMode(); return; }
  const a = e.target.closest("[data-ua]"); if(a){
    if(a.dataset.ua === "cancel") dlg.close();
    else if(a.dataset.ua === "save") saveDraft();
    else if(a.dataset.ua === "autoicon"){ const host = hostOf(normUrl(draft.url)); if(!host) return; draft.icon = ""; draft.iconOk = false; draft.iconUrl = favUrl(host); probe(draft, true).then(() => paintPrev()); }
    return;
  }
  const ed = e.target.closest("[data-ua-edit]"); if(ed){ openAdd(ed.dataset.uaEdit); return; }
  const del = e.target.closest("[data-ua-del]"); if(del){ const id = del.dataset.uaDel; st.userApps = (st.userApps || []).filter(u => u.id !== id); const i = APPS.findIndex(a => a.id === id); if(i >= 0) APPS.splice(i, 1); delete ICONS[id]; if(frames[id]) closeTab(id); st.tabs = st.tabs.filter(v => v !== id); saveState(); refreshUI(); sheet.innerHTML = manageHtml(); }
});

window.ODApps = {
  load, decorate, homeHtml, label: x,
  act(){ return ["app-add", x("add"), `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`]; },
  run(act){ if(act === "app-add"){ openAdd(); return true; } if(act === "app-manage"){ openSheet("uapps", manageHtml(), "narrow"); return true; } return false; }
};
})();
