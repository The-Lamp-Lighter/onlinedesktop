/* Cine Atlas — bancos de dados de filmes e séries.
   Sem chave: TVmaze (séries) + IMDb (sugestões, filmes e séries).
   Com chave gratuita do TMDB (opcional): TMDB, em português, com sinopse, elenco e "em alta". */
(function(){
const L={
 title:["Buscar nos bancos de dados","Search the databases","Buscar en las bases de datos"],
 ph:["Nome do filme ou série…","Movie or series name…","Nombre de la película o serie…"],
 go:["Buscar","Search","Buscar"], none:["Nada encontrado.","Nothing found.","Nada encontrado."],
 err:["Não consegui falar com o banco de dados. Confira a internet e tente de novo.","Couldn't reach the database. Check your connection and try again.","No pude conectar con la base de datos. Revisa tu conexión."],
 load:["Buscando…","Searching…","Buscando…"], trend:["Em alta esta semana","Trending this week","Tendencias de la semana"],
 srcs:["Fontes","Sources","Fuentes"], key:["Chave do TMDB (opcional)","TMDB key (optional)","Clave de TMDB (opcional)"],
 keyHelp:["Sem chave, uso TVmaze (séries) e IMDb (filmes e séries). Com uma chave gratuita do TMDB (themoviedb.org → Configurações → API) vem em português, com elenco e sugestões. A chave fica só dentro do seu .odisk.","Without a key I use TVmaze (series) and IMDb (movies and series). A free TMDB key (themoviedb.org → Settings → API) adds your language, cast and suggestions. The key stays inside your .odisk.","Sin clave uso TVmaze (series) e IMDb (películas y series). Con una clave gratuita de TMDB (themoviedb.org → Ajustes → API) vienen en tu idioma, con reparto y sugerencias. La clave queda solo dentro de tu .odisk."],
 saveKey:["Salvar chave","Save key","Guardar clave"], saved:["Fonte atualizada","Source updated","Fuente actualizada"],
 close:["Fechar","Close","Cerrar"], already:["Já está na sua estante","Already on your shelf","Ya está en tu estante"],
 syn:["Sinopse","Synopsis","Sinopsis"], gen:["Gêneros","Genres","Géneros"], cast:["Elenco","Cast","Reparto"], rate:["Nota do público","Audience score","Nota del público"],
 seas:["temporadas","seasons","temporadas"], min:["min","min","min"], on:["Fonte","Source","Fuente"], open:["Abrir página","Open page","Abrir página"],
 f_all:["Tudo","All","Todo"], f_film:["Filmes","Movies","Películas"], f_serie:["Séries","Series","Series"], by:["via","via","vía"]
};
const t=k=>A.t({"pt-BR":L[k][0],en:L[k][1],es:L[k][2]});
const cfg=()=>(S.data.cfg=S.data.cfg||{});
const strip=s=>String(s||"").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/\s+/g," ").trim();
const https=u=>u?String(u).replace(/^http:/,"https:"):"";
const lang=()=>({"pt-BR":"pt-BR",en:"en-US",es:"es-ES"}[A.lang()]||"pt-BR");
async function jget(url,headers){const r=await fetch(url,{headers});if(!r.ok)throw new Error("http "+r.status);return r.json()}

/* ---- TVmaze (séries, sem chave) ---- */
async function tvmaze(q){
  const j=await jget("https://api.tvmaze.com/search/shows?q="+encodeURIComponent(q));
  return j.slice(0,12).map(({show:s})=>({src:"tvmaze",sid:String(s.id),title:s.name,kind:"serie",year:(s.premiered||"").slice(0,4),
    cover:https(s.image&&(s.image.medium||s.image.original)),syn:strip(s.summary),genres:s.genres||[],rate:s.rating&&s.rating.average||"",
    runtime:s.averageRuntime||s.runtime||"",net:(s.network||s.webChannel||{}).name||"",link:s.officialSite||s.url||"",state:s.status||""}));
}
/* ---- IMDb (sugestões, sem chave) ---- */
async function imdb(q){
  const c=(q.trim()[0]||"a").toLowerCase().replace(/[^a-z0-9]/,"a");
  const key=q.trim().toLowerCase().replace(/[^a-z0-9 ]+/g,"").replace(/ +/g,"_");
  if(!key)return [];
  const j=await jget(`https://v2.sg.media-imdb.com/suggestion/${c}/${encodeURIComponent(key)}.json`);
  const ok={movie:"filme",tvMovie:"filme",video:"filme",tvSeries:"serie",tvMiniSeries:"serie",tvSpecial:"filme"};
  return (j.d||[]).filter(x=>ok[x.qid]&&x.l).slice(0,12).map(x=>({src:"imdb",sid:x.id,title:x.l,kind:ok[x.qid],year:x.y||"",
    cover:x.i&&x.i.imageUrl?https(x.i.imageUrl).replace(/\._V1_.*\.(jpg|png)$/i,"._V1_UX400.$1"):"",syn:"",genres:[],rate:"",runtime:"",net:"",cast:x.s||"",
    link:"https://www.imdb.com/title/"+x.id+"/"}));
}
/* ---- TMDB (chave opcional) ---- */
const TG={28:"Ação",12:"Aventura",16:"Animação",35:"Comédia",80:"Crime",99:"Documentário",18:"Drama",10751:"Família",14:"Fantasia",36:"História",27:"Terror",10402:"Música",9648:"Mistério",10749:"Romance",878:"Ficção científica",10770:"Cinema TV",53:"Thriller",10752:"Guerra",37:"Faroeste",10759:"Ação e aventura",10762:"Infantil",10763:"Notícias",10764:"Reality",10765:"Ficção e fantasia",10766:"Novela",10767:"Talk show",10768:"Guerra e política"};
function tmdbCall(path,params){
  const k=(cfg().tmdb||"").trim(),u=new URL("https://api.themoviedb.org/3"+path),h={};
  u.searchParams.set("language",lang());for(const p in params||{})u.searchParams.set(p,params[p]);
  if(k.startsWith("eyJ"))h.Authorization="Bearer "+k;else u.searchParams.set("api_key",k);
  return jget(u.toString(),h);
}
const tmItem=x=>{const mt=x.media_type||(x.first_air_date!==undefined?"tv":"movie");if(mt!=="movie"&&mt!=="tv")return null;
  return {src:"tmdb",sid:mt+"/"+x.id,title:x.title||x.name,kind:mt==="tv"?"serie":"filme",year:String(x.release_date||x.first_air_date||"").slice(0,4),
  cover:x.poster_path?"https://image.tmdb.org/t/p/w342"+x.poster_path:"",syn:x.overview||"",genres:(x.genre_ids||[]).map(i=>TG[i]).filter(Boolean),
  rate:x.vote_average?Math.round(x.vote_average*10)/10:"",runtime:"",net:"",link:"https://www.themoviedb.org/"+mt+"/"+x.id}};
async function tmdb(q){const j=await tmdbCall("/search/multi",{query:q,include_adult:"false"});return (j.results||[]).map(tmItem).filter(Boolean).slice(0,14)}
async function tmdbTrend(){const j=await tmdbCall("/trending/all/week");return (j.results||[]).map(tmItem).filter(Boolean).slice(0,12)}
async function tmdbFull(r){
  const j=await tmdbCall("/"+r.sid,{append_to_response:"credits"});
  r.genres=(j.genres||[]).map(g=>g.name);r.syn=j.overview||r.syn;r.runtime=j.runtime||(j.episode_run_time&&j.episode_run_time[0])||"";
  r.seasons=j.number_of_seasons||"";r.net=(j.networks&&j.networks[0]&&j.networks[0].name)||"";
  r.cast=((j.credits&&j.credits.cast)||[]).slice(0,6).map(c=>c.name).join(", ");return r;
}
const dedupe=list=>{const seen=new Set(),out=[];for(const r of list){const k=r.kind+"|"+r.title.toLowerCase()+"|"+r.year;if(seen.has(k))continue;seen.add(k);out.push(r)}return out};
async function search(q){
  if((cfg().tmdb||"").trim())return tmdb(q);
  const [a,b]=await Promise.allSettled([tvmaze(q),imdb(q)]);
  if(a.status==="rejected"&&b.status==="rejected")throw a.reason;
  const tv=a.value||[],im=b.value||[];
  // séries: preferir TVmaze (tem sinopse); filmes: IMDb
  const tvKeys=new Set(tv.map(r=>r.title.toLowerCase()));
  return dedupe([...tv,...im.filter(r=>!(r.kind==="serie"&&tvKeys.has(r.title.toLowerCase())))]);
}

/* ---- interface ---- */
let results=[],kindF="all",busy=false,msg="",dlg=null,lastQ="";
function card(r,i){
  const bg=r.cover?`background-image:url("${A.esc(r.cover)}")`:"background:linear-gradient(155deg,#6D4BFF,#C84BA8)";
  return `<button class="dbr" data-i="${i}"><span class="dbp" style="${bg}">${r.cover?"":(r.kind==="serie"?"📺":"🎬")}</span>
  <span class="dbt"><b>${A.esc(r.title)}</b><small>${r.year||"—"} · ${r.kind==="serie"?t("f_serie"):t("f_film")}${r.rate?" · ★ "+r.rate:""}</small>
  <small class="dbs">${A.esc((r.syn||r.cast||(r.genres||[]).join(", ")||"").slice(0,120))}</small></span></button>`;
}
function paint(){
  if(!dlg||!dlg.open)return;
  const list=results.filter(r=>kindF==="all"||r.kind===kindF);
  A.$("#db-list").innerHTML=busy?`<p class="dbm">${t("load")}</p>`:msg?`<p class="dbm">${A.esc(msg)}</p>`:
    list.length?list.map((r)=>card(r,results.indexOf(r))).join(""):(lastQ?`<p class="dbm">${t("none")}</p>`:"");
  dlg.querySelectorAll("[data-kf]").forEach(b=>b.classList.toggle("on",b.dataset.kf===kindF));
}
async function run(q,trend){
  q=(q||"").trim();if(!q&&!trend)return;lastQ=q;busy=true;msg="";results=[];paint();
  try{results=trend?await tmdbTrend():await search(q)}catch(e){msg=t("err")}
  busy=false;paint();
}
function open(){
  const hasKey=!!(cfg().tmdb||"").trim();
  dlg=A.dialog(`<h2>🔎 ${t("title")}</h2>
   <div style="display:flex;gap:8px"><input type="search" id="db-q" placeholder="${t("ph")}" style="flex:1"><button class="btn pri" id="db-go">${t("go")}</button></div>
   <div class="chips" style="margin:10px 0">${["all","film","serie"].map(k=>`<button class="chip" data-kf="${k==="film"?"filme":k}">${t("f_"+k)}</button>`).join("")}<span style="flex:1"></span><button class="chip" id="db-cfg">⚙ ${t("srcs")}</button></div>
   <div id="db-cfgbox" hidden style="margin-bottom:10px;padding:10px;border:1px solid var(--line);border-radius:12px"><label>${t("key")}</label><div style="display:flex;gap:8px"><input type="password" id="db-key" value="${A.esc(cfg().tmdb||"")}" autocomplete="off" style="flex:1"><button class="btn sm" id="db-ks">${t("saveKey")}</button></div><p style="font-size:12px;opacity:.75;margin:8px 0 0">${t("keyHelp")}</p></div>
   <div id="db-list" class="dbl"></div>
   <div class="row" style="margin-top:12px"><span></span><button class="btn fit" id="db-x">${t("close")}</button></div>`);
  dlg.style.width="min(640px,94vw)";
  paint();
  A.$("#db-q").focus();
  A.$("#db-x").onclick=()=>dlg.close();
  A.$("#db-go").onclick=()=>run(A.$("#db-q").value);
  A.$("#db-q").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();run(e.target.value)}};
  A.$("#db-cfg").onclick=()=>{const b=A.$("#db-cfgbox");b.hidden=!b.hidden};
  A.$("#db-ks").onclick=()=>{cfg().tmdb=A.$("#db-key").value.trim();S.save();A.toast(t("saved"));if(cfg().tmdb)run("",true)};
  dlg.querySelectorAll("[data-kf]").forEach(b=>b.onclick=()=>{kindF=b.dataset.kf;paint()});
  A.$("#db-list").onclick=async e=>{const b=e.target.closest(".dbr");if(!b)return;
    let r=Object.assign({},results[+b.dataset.i]);
    const dup=S.data.items.find(x=>x.ext&&x.ext.src===r.src&&x.ext.sid===r.sid);
    if(dup){A.toast(t("already"));dlg.close();window.form(dup);return}
    if(r.src==="tmdb"){try{r=await tmdbFull(r)}catch(_){}}
    dlg.close();
    window.form(null,{title:r.title,kind:r.kind,year:r.year,status:"quero",score:"",cover:r.cover||"",note:"",
      ext:{src:r.src,sid:r.sid,syn:r.syn,genres:r.genres,rate:r.rate,runtime:r.runtime,seasons:r.seasons,net:r.net,cast:r.cast,link:r.link}});
  };
  if(hasKey&&!results.length)run("",true);
}
window.CineDB={open,search,info(it){
  const e=it&&it.ext;if(!e)return "";
  const bits=[(e.genres||[]).join(", "),e.runtime?e.runtime+" "+t("min"):"",e.seasons?e.seasons+" "+t("seas"):"",e.net,e.rate?"★ "+e.rate:""].filter(Boolean).join(" · ");
  return `<div class="dbi">${bits?`<div class="dbb">${A.esc(bits)}</div>`:""}${e.syn?`<p>${A.esc(e.syn)}</p>`:""}${e.cast?`<p class="dbc"><b>${t("cast")}:</b> ${A.esc(e.cast)}</p>`:""}
  <div class="dbf">${t("on")}: ${e.src==="tmdb"?"TMDB":e.src==="tvmaze"?"TVmaze":"IMDb"}${/^https:/.test(e.link||"")?` · <a href="${A.esc(e.link)}" target="_blank" rel="noopener">${t("open")}</a>`:""}</div></div>`;
}};
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#dbq"))open()});
const st=document.createElement("style");st.textContent=`
.dbl{max-height:52vh;overflow:auto;display:grid;gap:8px}.dbm{opacity:.7;padding:18px 4px;text-align:center}
.dbr{display:flex;gap:12px;text-align:left;border:1px solid var(--line);background:var(--panel);border-radius:14px;padding:8px;cursor:pointer;color:inherit;transition:.15s}
.dbr:hover{border-color:var(--acc);transform:translateY(-1px)}
.dbp{flex:none;width:54px;aspect-ratio:2/3;border-radius:8px;background-size:cover;background-position:center;display:grid;place-items:center;font-size:22px}
.dbt{display:flex;flex-direction:column;gap:3px;min-width:0}.dbt small{opacity:.75}.dbs{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dbi{margin:12px 0;padding:12px;border:1px solid var(--line);border-radius:12px;font-size:13.5px;line-height:1.45}.dbi p{margin:6px 0}.dbb{font-weight:700}.dbf{font-size:12px;opacity:.7}
.dbi a{color:var(--acc)}`;
document.head.appendChild(st);
})();
