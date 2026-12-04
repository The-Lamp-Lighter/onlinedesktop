/* OnlineDesktop — ajudantes para os apps novos (tema, idioma, dados, toast) */
(function(){
  const root=document.documentElement;
  const A=window.A={};
  A.$=(s,r=document)=>r.querySelector(s); A.$$=(s,r=document)=>[...r.querySelectorAll(s)];
  A.esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  A.uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
  A.lang=()=>{try{return (window.OD&&OD.lang())||document.documentElement.lang||"pt-BR"}catch(e){return "pt-BR"}};
  A.t=d=>typeof d==="string"?d:(d[A.lang()]||d["pt-BR"]||"");
  A.today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  A.store=(key,def)=>{
    let v;try{v=JSON.parse(localStorage.getItem(key))}catch(e){}
    if(!v||typeof v!=="object")v=JSON.parse(JSON.stringify(def));
    return {data:v,save(){try{localStorage.setItem(key,JSON.stringify(v));if(window.OD)OD.event("save",{key})}catch(e){A.toast("⚠ "+A.t({"pt-BR":"Sem espaço para salvar","en":"Out of storage space","es":"Sin espacio para guardar"}))}}};
  };
  let tt;A.toast=m=>{let e=A.$(".toast");if(!e){e=document.createElement("div");e.className="toast";document.body.appendChild(e)}e.textContent=m;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),2300)};
  A.resize=(file,max=640,q=.82)=>new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const i=new Image();i.onerror=rej;i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext("2d").drawImage(i,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",q))};i.src=r.result};r.readAsDataURL(file)});
  /* tema */
  function theme(p){
    const m=(p&&p.mode)||(window.OD?OD.mode():"auto");
    const dark=m==="dark"||(m==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme=dark?"dark":"light";
    if(p&&p.accent)root.style.setProperty("--acc",p.accent);
    if(p&&"glass" in p){const g=p.glass;root.classList.toggle("glass",!!g);root.style.setProperty("--win-a",(g?g.a:100)+"%")}
  }
  theme();
  if(window.OD){OD.on("prefs",p=>{theme(p);if(A.onPrefs)A.onPrefs(p)});}
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>theme());
  /* dialogo simples */
  A.dialog=(html)=>{let d=A.$("#dlg");if(!d){d=document.createElement("dialog");d.id="dlg";document.body.appendChild(d)}
    d.innerHTML='<div class="in">'+html+'</div>';d.addEventListener("click",e=>{if(e.target===d)d.close()},{once:true});d.showModal();return d};
})();
