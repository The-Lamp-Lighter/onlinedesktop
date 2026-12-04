/* ==========================================================================
   OnlineDesktop — js/od-extras.js
   Conquistas (selos), cartão de perfil para compartilhar,
   eventos sazonais e widgets (clima). Carregado antes de od.js; usa as
   funções do sistema (st, t, openSheet…) só depois que ele inicia.
   ========================================================================== */
(function(){
"use strict";
const RAR = {c:{c:"#8E8BA8", n:["Comum","Common","Común"]}, r:{c:"#3FA7FF", n:["Raro","Rare","Raro"]}, e:{c:"#B26BFF", n:["Épico","Epic","Épico"]}, l:{c:"#FFB020", n:["Lendário","Legendary","Legendario"]}};
const LI = () => prefs.lang === "en" ? 1 : prefs.lang === "es" ? 2 : 0;
const X = {
  badges:["Conquistas","Achievements","Logros"], badgesSub:["Selos que você ganha usando o OnlineDesktop.","Badges you earn by using OnlineDesktop.","Sellos que ganas usando OnlineDesktop."],
  got:["Conquista!","Achievement!","¡Logro!"], of:["de","of","de"], share:["Compartilhar cartão","Share card","Compartir tarjeta"],
  card:["Seu cartão de perfil","Your profile card","Tu tarjeta de perfil"], saveImg:["Baixar imagem","Download image","Descargar imagen"], shareBtn:["Compartilhar","Share","Compartir"],
weather:["Clima agora","Weather now","Clima ahora"], wAsk:["Mostrar o clima aqui","Show the weather here","Mostrar el clima aquí"],
  wOff:["Ocultar","Hide","Ocultar"], wErr:["Não consegui o clima.","Couldn't get the weather.","No pude obtener el clima."], wLoad:["Buscando…","Loading…","Buscando…"],
  items:["Itens","Items","Ítems"], days:["dias","days","días"], event:["Evento","Event","Evento"], until:["até","until","hasta"],
  wx:{0:"☀️",1:"🌤️",2:"⛅",3:"☁️",45:"🌫️",48:"🌫️",51:"🌦️",53:"🌦️",55:"🌧️",61:"🌧️",63:"🌧️",65:"🌧️",71:"🌨️",73:"🌨️",75:"❄️",80:"🌦️",81:"🌧️",82:"⛈️",95:"⛈️",96:"⛈️",99:"⛈️"}
};
const x = k => X[k][LI()];

/* ---------- selos ---------- */
// [id, emoji, raridade, métrica, meta, [nomes], [descrições]]
const B = (id, e, r, m, v, n, d) => ({id, e, r, m, v, n, d});
const BADGES = [
  B("first", "👋", "c", "visited", 1, ["Primeiros passos","First steps","Primeros pasos"], ["Abra um app.","Open an app.","Abre una app."]),
  B("explorer", "🧭", "r", "visited", 6, ["Explorador","Explorer","Explorador"], ["Abra 6 apps diferentes.","Open 6 different apps.","Abre 6 apps distintas."]),
  B("safe", "💾", "c", "backup", 1, ["Prevenido","Prepared","Precavido"], ["Faça seu primeiro backup.","Make your first backup.","Haz tu primer respaldo."]),
  B("collector", "🎁", "r", "owned", 8, ["Colecionador","Collector","Coleccionista"], ["Tenha 8 itens na Coleção.","Own 8 items in the Collection.","Ten 8 ítems en la Colección."]),
  B("hoarder", "👑", "l", "owned", 20, ["Dragão do tesouro","Treasure dragon","Dragón del tesoro"], ["Tenha 20 itens na Coleção.","Own 20 items in the Collection.","Ten 20 ítems en la Colección."]),
  B("aa10", "🌸", "c", "aaAll", 10, ["Estante crescendo","Growing shelf","Estante creciendo"], ["10 animes no Anime Atlas.","10 anime in Anime Atlas.","10 animes en Anime Atlas."]),
  B("aa50", "📚", "r", "aaDone", 50, ["Maratonista","Marathoner","Maratonista"], ["Complete 50 animes.","Complete 50 anime.","Completa 50 animes."]),
  B("aa100", "🏆", "l", "aaDone", 100, ["Lenda otaku","Otaku legend","Leyenda otaku"], ["Complete 100 animes.","Complete 100 anime.","Completa 100 animes."]),
  B("aa10s", "⭐", "e", "aaTens", 10, ["Coração fácil","Easy heart","Corazón fácil"], ["Dê dez notas 10.","Give ten 10s.","Da diez notas 10."]),
  B("cine1", "🍿", "c", "cineAll", 1, ["Sessão da tarde","Matinee","Sesión de tarde"], ["Registre um filme ou série.","Log a movie or series.","Registra una película o serie."]),
  B("cine25", "🎞️", "r", "cineSeen", 25, ["Cinéfilo","Cinephile","Cinéfilo"], ["Veja 25 títulos.","Watch 25 titles.","Mira 25 títulos."]),
  B("diary1", "📔", "c", "diaryDays", 1, ["Querido diário","Dear diary","Querido diario"], ["Escreva seu primeiro dia.","Write your first day.","Escribe tu primer día."]),
  B("diary7", "🔥", "r", "diaryStreak", 7, ["Semana inteira","Full week","Semana completa"], ["7 dias seguidos no Diário.","7 days in a row in the Diary.","7 días seguidos en el Diario."]),
  B("diary30", "🌙", "e", "diaryStreak", 30, ["Hábito de ferro","Iron habit","Hábito de hierro"], ["30 dias seguidos no Diário.","30 days in a row in the Diary.","30 días seguidos en el Diario."]),
  B("focus1", "🎯", "c", "focoN", 1, ["Primeiro foco","First focus","Primer enfoque"], ["Conclua uma sessão de foco.","Finish a focus session.","Completa una sesión de enfoque."]),
  B("focus10", "🧘", "r", "focoN", 10, ["Mente tranquila","Calm mind","Mente tranquila"], ["Conclua 10 sessões de foco.","Finish 10 focus sessions.","Completa 10 sesiones de enfoque."]),
  B("focus600", "⏳", "e", "focoMin", 600, ["10 horas de foco","10 focused hours","10 horas de enfoque"], ["Some 10 horas de foco.","Reach 10 hours of focus.","Suma 10 horas de enfoque."]),
  B("mini10", "🕹️", "c", "miniPlays", 10, ["Viciadinho","Hooked","Viciadito"], ["Jogue 10 partidas nos Mini-jogos.","Play 10 Mini-game rounds.","Juega 10 partidas en los Minijuegos."]),
  B("reflex", "⚡", "e", "reflex", 1, ["Reflexo de gato","Cat reflexes","Reflejos de gato"], ["Reaja em menos de 220 ms.","React in under 220 ms.","Reacciona en menos de 220 ms."]),
  B("memory", "🧠", "r", "memory", 1, ["Memória afiada","Sharp memory","Memoria afilada"], ["Termine a Memória em 12 jogadas ou menos.","Clear Memory in 12 moves or fewer.","Termina Memoria en 12 jugadas o menos."]),
  B("rhythm", "🎵", "e", "rh", 600, ["No ritmo","In the groove","En el ritmo"], ["Faça 600 pontos no Ritmo.","Score 600 in Rhythm.","Haz 600 puntos en Ritmo."]),
  B("mural10", "📌", "r", "muralN", 10, ["Parede cheia","Full wall","Pared llena"], ["Fixe 10 itens no Mural.","Pin 10 items to the Pinboard.","Fija 10 ítems en el Mural."]),
  B("tf10", "✅", "r", "tfDone", 10, ["Dia produtivo","Productive day","Día productivo"], ["Conclua 10 tarefas no Tá Feito.","Finish 10 tasks in Tá Feito.","Completa 10 tareas en Tá Feito."]),
  B("dino", "🦖", "r", "dino", 500, ["Corredor do ritmo","Beat runner","Corredor del ritmo"], ["Faça 500 pontos no Dinossauro.","Score 500 in Dinosaur.","Haz 500 puntos en Dinosaurio."]),
  B("veteran", "🌱", "e", "age", 30, ["Morador","Resident","Residente"], ["Use o OnlineDesktop por 30 dias.","Use OnlineDesktop for 30 days.","Usa OnlineDesktop por 30 días."])
];
function M(){
  const m = {};
  m.visited = (st.visited || []).length; m.backup = st.backup && st.backup.everSaved ? 1 : 0; m.owned = st.owned.length;
  const aa = read("animeteca:v1", null);
  if(aa && Array.isArray(aa.animes)){ m.aaAll = aa.animes.length; m.aaDone = aa.animes.filter(a => a.my && a.my.status === "completo").length; m.aaTens = aa.animes.filter(a => a.my && a.my.score === 10).length; }
  const cn = read("cine:v1", null);
  if(cn && Array.isArray(cn.items)){ m.cineAll = cn.items.length; m.cineSeen = cn.items.filter(i => i.status === "visto").length; }
  const dr = read("diario:v1", null);
  if(dr && dr.entries){
    const days = Object.keys(dr.entries).filter(k => dr.entries[k].text || dr.entries[k].mood).sort(); m.diaryDays = days.length;
    let best = 0, run = 0, prev = null;
    for(const k of days){ const d = new Date(k + "T12:00").getTime(); run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1; prev = d; best = Math.max(best, run); }
    m.diaryStreak = best;
  }
  const fo = read("foco:v1", null);
  if(fo && Array.isArray(fo.sessions)){ m.focoN = fo.sessions.length; m.focoMin = fo.sessions.reduce((a, b) => a + (b.min || 0), 0); }
  const mi = read("mini:v1", null);
  if(mi){ m.miniPlays = mi.plays || 0; m.reflex = mi.rx && mi.rx < 220 ? 1 : 0; m.memory = mi.mem && mi.mem <= 12 ? 1 : 0; m.rh = mi.rh || 0; }
  const mu = read("mural:v1", null); if(mu && Array.isArray(mu.items)) m.muralN = mu.items.length;
  const tf = read("desb", null); if(tf && Array.isArray(tf.items)) m.tfDone = tf.items.filter(i => i.done).length;
  const rz = read("rz.fx.v1", null); m.dino = rz && Array.isArray(rz.own) && rz.own.includes("snow") ? 500 : 0;
  m.age = st.profile && st.profile.since ? Math.floor((Date.now() - st.profile.since) / 864e5) : 0;
  return m;
}
function checkBadges(silent){
  st.badges = st.badges || {};
  const m = M(), got = [];
  for(const b of BADGES) if(!st.badges[b.id] && (m[b.m] || 0) >= b.v){ st.badges[b.id] = Date.now(); got.push(b); }
  if(!got.length) return;
  saveState();
  if(silent){ return; }
  got.slice(0, 3).forEach((b, i) => setTimeout(() => {
    toast(b.e + " " + x("got"), b.n[LI()], "ok");
    addNotice({kind:"unlock", title:x("got"), text:b.n[LI()], act:"badges"});
  }, i * 700));
  confetti(innerWidth / 2, 120, 60);
  if(dlg.open && sheet.dataset.view === "badges") renderBadges();
}
function openBadges(){ renderBadges(); }
function renderBadges(){
  const m = M(), have = Object.keys(st.badges || {}).length;
  openSheet("badges", head(x("badges")) + `<div class="sh-body"><p class="note" style="margin:0 0 12px">${esc(x("badgesSub"))} <b>${have} ${esc(x("of"))} ${BADGES.length}</b></p>
    <div class="badge-grid">${BADGES.map(b => { const ok = st.badges && st.badges[b.id], cur = Math.min(b.v, m[b.m] || 0), R = RAR[b.r];
      return `<div class="badge${ok ? " on" : ""}" style="--rc:${R.c}"><span class="be">${b.e}</span><b>${esc(b.n[LI()])}</b><small style="color:${R.c}">${esc(R.n[LI()])}</small><p>${esc(b.d[LI()])}</p>
      ${ok ? "" : `<div class="bar"><i style="width:${(cur / b.v * 100).toFixed(0)}%"></i></div>`}</div>`; }).join("")}</div></div>`);
}

/* ---------- cartão de perfil ---------- */
async function shareCard(){
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const P = PAL, name = (st.profile && st.profile.name) || "Viajante";
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, P.bg); bg.addColorStop(1, P.bg2); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for(const [cx, cy, r, col] of [[W * .85, 140, 420, P.wp1], [120, H * .78, 460, P.wp2], [W * .6, H * .98, 360, P.wp3]]){ const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, hexA(col, .55)); rg.addColorStop(1, hexA(col, 0)); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
  g.textAlign = "center"; g.fillStyle = P.ink;
  // avatar
  const ar = 150, ax = W / 2, ay = 330;
  const ring = g.createLinearGradient(ax - ar, ay - ar, ax + ar, ay + ar); ring.addColorStop(0, P.acc); ring.addColorStop(1, P.acc2);
  g.beginPath(); g.arc(ax, ay, ar + 14, 0, 7); g.fillStyle = ring; g.fill();
  g.beginPath(); g.arc(ax, ay, ar, 0, 7); g.fillStyle = P.panel; g.fill();
  const ph = st.profile && st.profile.photo;
  if(ph){ await new Promise(res => { const im = new Image(); im.onload = () => { g.save(); g.beginPath(); g.arc(ax, ay, ar, 0, 7); g.clip(); const k = Math.max(2 * ar / im.width, 2 * ar / im.height); g.drawImage(im, ax - im.width * k / 2, ay - im.height * k / 2, im.width * k, im.height * k); g.restore(); res(); }; im.onerror = res; im.src = ph; }); }
  else { g.font = "170px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; g.textBaseline = "middle"; g.fillStyle = P.ink; g.fillText((st.profile && st.profile.avatar) || "🌙", ax, ay + 10); g.textBaseline = "alphabetic"; }
  g.fillStyle = P.ink; g.font = "800 84px Outfit,Segoe UI,sans-serif"; g.fillText(name, W / 2, 600);
  g.fillStyle = P.mut; g.font = "500 34px Outfit,Segoe UI,sans-serif";
  const days = st.profile && st.profile.since ? Math.max(1, Math.floor((Date.now() - st.profile.since) / 864e5) + 1) : 1;
  g.fillText("OnlineDesktop · " + days + " " + x("days"), W / 2, 654);
  // números
  const nums = [[st.owned.length, x("items")], [Object.keys(st.badges || {}).length, x("badges")], [days, x("days")]];
  nums.forEach((n, i) => { const cx = 180 + i * 360, cy = 790; g.fillStyle = hexA(P.panel, .85); rr(g, cx - 150, cy - 90, 300, 180, 32); g.fill(); g.strokeStyle = P.line; g.lineWidth = 2; g.stroke();
    g.fillStyle = P.acc; g.font = "800 76px Unbounded,Outfit,sans-serif"; g.fillText(String(n[0]), cx, cy + 14); g.fillStyle = P.mut; g.font = "600 30px Outfit,sans-serif"; g.fillText(n[1], cx, cy + 62); });
  // selos
  const mine = BADGES.filter(b => st.badges && st.badges[b.id]).sort((a, b) => "clreh".indexOf(b.r) - "clreh".indexOf(a.r)).slice(-8).reverse();
  g.font = "88px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; g.textBaseline = "middle";
  mine.forEach((b, i) => { const col = i % 4, row = Math.floor(i / 4), cx = 190 + col * 233, cy = 1010 + row * 130; g.fillStyle = hexA(RAR[b.r].c, .22); g.beginPath(); g.arc(cx, cy, 56, 0, 7); g.fill(); g.strokeStyle = RAR[b.r].c; g.lineWidth = 4; g.stroke(); g.fillStyle = P.ink; g.fillText(b.e, cx, cy + 6); });
  g.textBaseline = "alphabetic"; g.fillStyle = P.mut; g.font = "600 30px Outfit,sans-serif"; g.fillText("onlinedesktop", W / 2, H - 52);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  const url = URL.createObjectURL(blob);
  openSheet("card", head(x("card")) + `<div class="sh-body" style="text-align:center"><img src="${url}" style="max-width:100%;max-height:56vh;border-radius:18px;box-shadow:0 18px 50px -18px rgba(0,0,0,.6)">
    <div class="row" style="justify-content:center;margin-top:16px"><a class="btn pri" download="onlinedesktop-${esc(name)}.png" href="${url}">${esc(x("saveImg"))}</a>${navigator.canShare ? `<button class="btn" data-act="card-share">${esc(x("shareBtn"))}</button>` : ""}</div></div>`, "narrow");
  shareCard.blob = blob;
}
function rr(g, x0, y0, w, h, r){ g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r); g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath(); }
const hexA = (h, a) => { h = h.replace("#", ""); if(h.length === 3) h = h.split("").map(c => c + c).join(""); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; };

/* ---------- eventos sazonais ---------- */
const SEASONS = {natal:[[12, 1], [1, 6], "🎄", ["Natal","Christmas","Navidad"]], halloween:[[10, 15], [11, 2], "🎃", ["Halloween","Halloween","Halloween"]], anonovo:[[12, 26], [1, 10], "🎆", ["Ano Novo","New Year","Año Nuevo"]]};
function inSeason(k, d){ d = d || new Date(); const s = SEASONS[k], v = (d.getMonth() + 1) * 100 + d.getDate(), a = s[0][0] * 100 + s[0][1], b = s[1][0] * 100 + s[1][1]; return a <= b ? v >= a && v <= b : v >= a || v <= b; }
const activeSeasons = () => Object.keys(SEASONS).filter(k => inSeason(k));

/* ---------- clima ---------- */
async function loadWeather(){
  const box = $("#wx-box"); if(!box) return;
  const ask = () => new Promise((res, rej) => navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, {timeout:9000, maximumAge:36e5}));
  try{
    box.textContent = x("wLoad");
    let loc = read("od:wx:loc", null);
    if(!loc){ const c = await ask(); loc = {lat:+c.latitude.toFixed(2), lon:+c.longitude.toFixed(2)}; write("od:wx:loc", loc); }
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto`);
    const j = await r.json(), cur = j.current;
    box.innerHTML = `<div class="wx"><span class="wx-i">${X.wx[cur.weather_code] || "🌡️"}</span><div><b>${Math.round(cur.temperature_2m)}°</b><small>↓${Math.round(j.daily.temperature_2m_min[0])}° ↑${Math.round(j.daily.temperature_2m_max[0])}° · ${Math.round(cur.wind_speed_10m)} km/h</small></div></div>`;
  }catch(e){ box.innerHTML = `<span class="mut">${esc(x("wErr"))}</span>`; }
}

window.ODX = {
  BADGES,
  init(){ checkBadges(true); },
  check(silent){ checkBadges(silent); },
  seasonIds(){ return activeSeasons().map(k => "skin-" + k); },
  banner(){
    const a = activeSeasons(); if(!a.length) return "";
    const k = a[0], s = SEASONS[k], it = ITEMS.find(i => i.id === "skin-" + k);
    return `<div class="season"><span class="se">${s[2]}</span><div><b>${esc(x("event"))}: ${esc(s[3][LI()])}</b><p>${esc(it ? L(it.how) : "")}</p></div></div>`;
  },
  homeExtras(){
    const wx = prefs.weather ? `<div id="wx-box" class="wx-wrap"></div>` : "";
    return wx;
  },
  homeReady(){ if(prefs.weather) loadWeather(); },
  run(act, d){
    switch(act){
      case "badges": closePops(); openBadges(); return true;
      case "share-card": shareCard(); return true;
      case "card-share": if(shareCard.blob) navigator.share({files:[new File([shareCard.blob], "onlinedesktop.png", {type:"image/png"})]}).catch(() => {}); return true;
      case "toggle-weather": prefs.weather = !prefs.weather; savePrefs(); renderHome(); return true;
    }
    return false;
  },
  appearanceHtml(){
    return `<label class="check"><input type="checkbox" data-act="toggle-weather" ${prefs.weather ? "checked" : ""}> ${esc(x("weather"))}</label>`;
  },
  strings: x
};
})();
