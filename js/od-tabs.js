/* OnlineDesktop — abas do topo: encolher, rolar, lista de todas, fixar, arrastar, clique direito */
(function(){
const S = {
  all:["Todas as abas","All tabs","Todas las pestañas"],
  pin:["Fixar aba","Pin tab","Fijar pestaña"], unpin:["Desafixar aba","Unpin tab","Desfijar pestaña"],
  close:["Fechar","Close","Cerrar"], others:["Fechar as outras","Close others","Cerrar las demás"], right:["Fechar à direita","Close to the right","Cerrar a la derecha"],
  imm:["Imersão","Immersion","Inmersión"], pop:["Abrir em janela própria","Open in own window","Abrir en ventana propia"],
  left:["Rolar para a esquerda","Scroll left","Desplazar a la izquierda"], rgt:["Rolar para a direita","Scroll right","Desplazar a la derecha"],
  none:["Nenhuma aba aberta","No tabs open","Ninguna pestaña abierta"], open:["abertas","open","abiertas"]
};
const li = () => ({"pt-BR":0, en:1, es:2}[prefs.lang] || 0);
const x = k => S[k][li()];
const ico = {
  pin:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M9 3h6l-1 6 3 3H7l3-3z"/></svg>`,
  chev:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`,
  l:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>`,
  r:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>`
};
let wrap, scroller, bl, br, allBtn, menu, listPop, dragId = null;

function pins(){ st.pins = (st.pins || []).filter(id => st.tabs.includes(id)); return st.pins; }
function order(list){ const p = pins(); return list.filter(i => p.includes(i)).concat(list.filter(i => !p.includes(i))); }
function isPin(id){ return pins().includes(id); }

function build(){
  scroller = document.getElementById("tabs");
  wrap = document.createElement("div"); wrap.id = "tabs-wrap";
  scroller.parentNode.insertBefore(wrap, scroller);
  bl = document.createElement("button"); bl.className = "tabs-arrow l"; bl.innerHTML = ico.l; bl.setAttribute("aria-label", x("left"));
  br = document.createElement("button"); br.className = "tabs-arrow r"; br.innerHTML = ico.r; br.setAttribute("aria-label", x("rgt"));
  wrap.append(bl, scroller, br);
  allBtn = document.createElement("button"); allBtn.id = "tabs-all"; allBtn.className = "tb ic"; allBtn.innerHTML = ico.chev; allBtn.setAttribute("aria-label", x("all")); allBtn.title = x("all");
  wrap.after(allBtn);
  menu = document.createElement("div"); menu.id = "ctx"; menu.className = "ctx"; menu.hidden = true; document.body.appendChild(menu);
  listPop = document.createElement("div"); listPop.id = "pop-tabs"; listPop.className = "pop"; listPop.hidden = true; document.body.appendChild(listPop);

  bl.onclick = () => scroller.scrollBy({left:-240, behavior:"smooth"});
  br.onclick = () => scroller.scrollBy({left:240, behavior:"smooth"});
  scroller.addEventListener("scroll", arrows, {passive:true});
  scroller.addEventListener("wheel", e => { if(scroller.scrollWidth > scroller.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)){ e.preventDefault(); scroller.scrollBy({left:e.deltaY * 1.2}); } }, {passive:false});
  allBtn.onclick = e => { e.stopPropagation(); toggleList(); };
  new ResizeObserver(() => { fit(); arrows(); }).observe(wrap);

  /* clique direito */
  scroller.addEventListener("contextmenu", e => { const tb = e.target.closest(".tab[data-app]"); if(!tb) return; e.preventDefault(); showMenu(tb.dataset.app, e.clientX, e.clientY); });
  document.addEventListener("click", e => { if(!e.target.closest("#ctx")) menu.hidden = true; if(!e.target.closest("#pop-tabs") && !e.target.closest("#tabs-all")) listPop.hidden = true; }, true);
  addEventListener("blur", () => { menu.hidden = true; });
  document.addEventListener("keydown", e => { if(e.key === "Escape"){ menu.hidden = true; listPop.hidden = true; } });

  /* arrastar para reordenar */
  scroller.addEventListener("dragstart", e => { const tb = e.target.closest(".tab[data-app]"); if(!tb) return; dragId = tb.dataset.app; tb.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; try{ e.dataTransfer.setData("text/plain", dragId); }catch(_){} });
  scroller.addEventListener("dragend", () => { dragId = null; scroller.querySelectorAll(".drag,.over-l,.over-r").forEach(n => n.classList.remove("drag", "over-l", "over-r")); });
  scroller.addEventListener("dragover", e => {
    if(!dragId) return; const tb = e.target.closest(".tab[data-app]"); if(!tb || tb.dataset.app === dragId) return; e.preventDefault();
    const r = tb.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2;
    scroller.querySelectorAll(".over-l,.over-r").forEach(n => n.classList.remove("over-l", "over-r")); tb.classList.add(left ? "over-l" : "over-r");
  });
  scroller.addEventListener("drop", e => {
    if(!dragId) return; const tb = e.target.closest(".tab[data-app]"); if(!tb) return; e.preventDefault();
    const target = tb.dataset.app, r = tb.getBoundingClientRect(), before = e.clientX < r.left + r.width / 2;
    if(target === dragId) return;
    let list = st.tabs.filter(i => i !== dragId); let ti = list.indexOf(target); if(!before) ti++;
    list.splice(ti, 0, dragId); st.tabs = list;
    /* soltar num grupo muda o fixo: soltou entre fixas -> fixa, entre soltas -> desafixa */
    const tp = isPin(target); st.pins = (st.pins || []).filter(i => i !== dragId); if(tp) st.pins.push(dragId);
    saveState(); renderTabs();
  });
}

function fit(){
  if(!scroller) return;
  const n = scroller.querySelectorAll(".tab[data-app]").length; if(!n){ scroller.classList.remove("compact", "tiny"); return; }
  const avail = wrap.clientWidth - 90; const per = avail / n;
  scroller.classList.toggle("compact", per < 150);
  scroller.classList.toggle("tiny", per < 78);
}
function arrows(){
  if(!scroller) return;
  const over = scroller.scrollWidth - scroller.clientWidth > 4;
  bl.hidden = !over || scroller.scrollLeft < 4;
  br.hidden = !over || scroller.scrollLeft > scroller.scrollWidth - scroller.clientWidth - 4;
}
function reveal(){
  const on = scroller && scroller.querySelector(".tab.on"); if(!on) return;
  const l = on.offsetLeft - scroller.offsetLeft, r = l + on.offsetWidth;
  if(l < scroller.scrollLeft + 6) scroller.scrollTo({left:l - 12, behavior:"smooth"});
  else if(r > scroller.scrollLeft + scroller.clientWidth - 6) scroller.scrollTo({left:r - scroller.clientWidth + 12, behavior:"smooth"});
}

function showMenu(id, px, py){
  const a = appById(id); const idx = st.tabs.indexOf(id);
  const items = [
    [isPin(id) ? "unpin" : "pin", isPin(id) ? x("unpin") : x("pin"), ico.pin],
    ["imm", x("imm")],
    a && a.url && !a.external ? ["pop", x("pop")] : null,
    "-",
    ["close", x("close")],
    st.tabs.length > 1 ? ["others", x("others")] : null,
    idx < st.tabs.length - 1 ? ["right", x("right")] : null
  ].filter(Boolean);
  menu.innerHTML = `<div class="ctx-h"><span class="ic">${icon(id)}</span>${esc(a.name)}</div>` + items.map(i => i === "-" ? `<hr>` : `<button data-c="${i[0]}">${i[2] || ""}<span>${esc(i[1])}</span></button>`).join("");
  menu.hidden = false;
  const w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = Math.min(px, innerWidth - w - 8) + "px"; menu.style.top = Math.min(py, innerHeight - h - 8) + "px";
  menu.onclick = e => {
    const b = e.target.closest("[data-c]"); if(!b) return; const c = b.dataset.c; menu.hidden = true;
    if(c === "pin" || c === "unpin"){ st.pins = (st.pins || []).filter(i => i !== id); if(c === "pin") st.pins.push(id); saveState(); renderTabs(); }
    else if(c === "imm"){ activate(id); setTimeout(() => setImmersed(true), 80); }
    else if(c === "pop"){ window.open(new URL(a.url, location.href).href, "_blank"); }
    else if(c === "close") closeTab(id);
    else if(c === "others"){ st.tabs.filter(i => i !== id && !isPin(i)).forEach(closeTab); activate(id); }
    else if(c === "right"){ st.tabs.slice(st.tabs.indexOf(id) + 1).filter(i => !isPin(i)).forEach(closeTab); }
  };
}

function toggleList(){
  if(!listPop.hidden){ listPop.hidden = true; return; }
  closePops();
  const tabs = order(st.tabs.filter(appById));
  listPop.innerHTML = `<h3>${esc(x("all"))} <span style="color:var(--mut);font-weight:600;font-size:12px">${tabs.length} ${esc(x("open"))}</span></h3>` +
    (tabs.length ? tabs.map(id => { const a = appById(id); return `<div class="tl${st.active === id ? " on" : ""}" data-id="${id}"><span class="ic">${icon(id)}</span><b>${esc(a.name)}</b>${isPin(id) ? `<i class="pin-i">${ico.pin}</i>` : ""}<button class="tl-x" data-x="${id}" aria-label="${esc(x("close"))}">${SVG.x}</button></div>`; }).join("") : `<p style="color:var(--mut);padding:8px 10px">${esc(x("none"))}</p>`);
  const r = allBtn.getBoundingClientRect(); listPop.style.left = Math.max(8, Math.min(r.right - 320, innerWidth - 336)) + "px"; listPop.style.right = "auto"; listPop.style.width = "320px";
  listPop.hidden = false;
  listPop.onclick = e => {
    const xb = e.target.closest("[data-x]"); if(xb){ closeTab(xb.dataset.x); toggleListRefresh(); return; }
    const row = e.target.closest("[data-id]"); if(row){ listPop.hidden = true; activate(row.dataset.id); }
  };
}
function toggleListRefresh(){ listPop.hidden = true; if(st.tabs.length) toggleList(); }

window.ODTabs = {
  init: build,
  order, isPin,
  after(){ if(!listPop) return; fit(); arrows(); requestAnimationFrame(reveal); if(!listPop.hidden) { listPop.hidden = true; } },
  label: x
};
})();
