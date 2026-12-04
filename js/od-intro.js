/* ==========================================================================
   OnlineDesktop — js/od-intro.js
   Uma animação de abertura por app, tematizada com o que o app é.
   O Anime Atlas tem a sua própria, dentro do app (native:true).
   ODIntro.start(app, frameEl, lang) -> elemento; chame el._finish() quando o app carregar
   ========================================================================== */
(function(){
  "use strict";
  const NS = 'viewBox="0 0 400 260"';
  const rnd = (a, b) => a + Math.random() * (b - a);

  const SCENES = {
    ressonancia(){
      const bars = Array.from({length:23}, (_, i) => {
        const x = 70 + i * 11.5, h = (0.35 + 0.65 * Math.abs(Math.sin(i * 0.9 + 1))) * 6.2;
        return `<rect class="bar" style="--i:${i};--h:${h.toFixed(2)}" x="${x}" y="100" width="6" height="60" rx="3"/>`;
      }).join("");
      const rings = [0, 1, 2, 3, 4].map(i => `<circle class="ring" style="--i:${i}" cx="200" cy="130" r="40"/>`).join("");
      return `<svg ${NS}><defs><linearGradient id="iorz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3FD6FF"/><stop offset=".5" stop-color="#B26BFF"/><stop offset="1" stop-color="#FF5AA8"/></linearGradient></defs>${rings}${bars}</svg>`;
    },
    tafeito(){
      const dots = Array.from({length:14}, (_, i) => {
        const a = i / 14 * Math.PI * 2, d = rnd(80, 130);
        return `<circle class="dot" style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;fill:${["#ff9c54", "#c9bcff", "#7ce3a1", "#ff6fb1"][i % 4]}" cx="200" cy="130" r="5"/>`;
      }).join("");
      return `<svg ${NS}>${dots}
        <g class="face"><circle class="ear" cx="140" cy="62" r="24" fill="#ff9c54"/><circle class="ear" cx="260" cy="62" r="24" fill="#ff9c54"/><circle cx="200" cy="138" r="78" fill="#fff"/>
        <path class="tick" d="M164 140l26 26 48-56"/></g></svg>`;
    },
    dinossauro(){
      const dino = `<g class="dino" transform="translate(70 0)"><g fill="#fff"><rect x="30" y="86" width="14" height="10" rx="1.5"/><rect x="38" y="94" width="6" height="4"/><rect x="24" y="94" width="14" height="16"/><rect x="14" y="104" width="12" height="9"/><rect x="26" y="110" width="12" height="12"/>
        <rect class="step" x="26" y="122" width="5" height="10"/><rect class="step" x="34" y="122" width="5" height="4"/></g><rect x="38" y="89" width="3" height="3" fill="#0c0a16"/></g>`;
      const cactus = `<g class="cactus"><g fill="#7ce3a1"><rect x="60" y="96" width="10" height="36" rx="3"/><rect x="50" y="104" width="10" height="5" rx="2"/><rect x="50" y="98" width="5" height="11" rx="2"/><rect x="70" y="108" width="10" height="5" rx="2"/><rect x="76" y="100" width="5" height="13" rx="2"/></g></g>`;
      const beats = [0, 1, 2].map(i => `<circle class="beat" style="animation-delay:${i * .18}s" cx="${300 + i * 22}" cy="40" r="5"/>`).join("");
      return `<svg ${NS}><rect class="cloud" x="260" y="30" width="46" height="8" rx="4"/><rect class="cloud" style="animation-delay:-1.4s" x="320" y="62" width="34" height="7" rx="3.5"/>${beats}
        <line class="ground" x1="20" y1="136" x2="380" y2="136"/><line class="dash" x1="20" y1="148" x2="380" y2="148"/>${dino}${cactus}</svg>`;
    },
    "neon-breach"(){
      let g = ""; for(let i = 0; i <= 8; i++){ g += `<path class="grid" d="M${40 + i * 40} 10v240M20 ${20 + i * 28}h360"/>`; }
      return `<svg ${NS}><defs><linearGradient id="ionb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2ef2ff" stop-opacity="0"/><stop offset=".5" stop-color="#2ef2ff"/><stop offset="1" stop-color="#2ef2ff" stop-opacity="0"/></linearGradient></defs>
        ${g}<rect class="scan" x="20" y="0" width="360" height="12"/>
        <g class="glitch"><path class="shield" d="M200 40l62 24v46c0 40-26 66-62 84-36-18-62-44-62-84V64z"/>
        <g class="lock"><path d="M200 82v38" stroke="#ff3fb4" stroke-width="12" stroke-linecap="round"/><circle cx="200" cy="148" r="9" fill="#ff3fb4"/></g></g>
        <text class="acc" x="200" y="240" text-anchor="middle">ACCESS · GRANTED</text></svg>`;
    },
    orbita(){
      const stars = Array.from({length:26}, (_, i) => `<circle class="star" style="--i:${i}" cx="${rnd(8, 392).toFixed(0)}" cy="${rnd(8, 252).toFixed(0)}" r="${rnd(.8, 2).toFixed(1)}"/>`).join("");
      const sat = (rx, ry, rot, d, dl, c, r) => `<g transform="rotate(${rot} 200 130)"><ellipse class="orb" cx="200" cy="130" rx="${rx}" ry="${ry}"/>
        <g class="sat" style="--d:${d}s;--dl:${dl}s"><circle cx="${200 + rx}" cy="130" r="${r}" fill="${c}"/></g></g>`;
      return `<svg ${NS}>${stars}<circle class="glow" cx="200" cy="130" r="64"/>
        ${sat(130, 38, -24, 3.2, -.2, "#7fe7ff", 8)}${sat(100, 28, 18, 2.2, -1, "#ffe98a", 6)}${sat(165, 50, 62, 4.4, -2, "#b26bff", 7)}
        <circle class="planet" cx="200" cy="130" r="38" fill="#e0489b"/><circle class="planet" cx="190" cy="118" r="30" fill="#ffd6f0" opacity=".55"/></svg>`;
    },
    ilha(){
      const petals = Array.from({length:7}, (_, i) => `<ellipse class="petal" style="--i:${i}" cx="${rnd(240, 380).toFixed(0)}" cy="${rnd(10, 60).toFixed(0)}" rx="5" ry="3"/>`).join("");
      const waves = [0, 1, 2, 3].map(i => `<path class="wave" style="--i:${i}" d="M${30 - i * 6} ${170 + i * 20}q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0"/>`).join("");
      return `<svg ${NS}><circle class="sun" cx="200" cy="124" r="44"/><rect class="sea" x="-40" y="140" width="480" height="140"/>${waves}
        <g class="isle"><path d="M110 146q40-34 90-18t92 18z" fill="#2f8f6b"/><path d="M200 130V80" stroke="#6b3f2a" stroke-width="5" stroke-linecap="round"/>
        <g class="leaf" fill="none" stroke="#3fb87f" stroke-width="5" stroke-linecap="round"><path d="M200 80q-16-8-28 2M200 80q14-10 28 0M200 80q-8-16-24-16M200 80q8-16 24-14"/></g></g>${petals}</svg>`;
    }
  };

  SCENES["cine-atlas"] = () => {
    const holes = Array.from({length:9}, (_, i) => `<rect x="${24 + i * 40}" y="20" width="14" height="9" rx="2" fill="#0b0818"/><rect x="${24 + i * 40}" y="231" width="14" height="9" rx="2" fill="#0b0818"/>`).join("");
    return `<svg ${NS}><g class="strip"><rect x="-20" y="14" width="440" height="232" fill="#1a1230"/>${holes}</g><path class="beam" d="M200 10L90 250h220z" fill="url(#iocn)"/>
      <defs><linearGradient id="iocn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></linearGradient></defs>
      <g class="clap"><rect x="120" y="96" width="160" height="104" rx="8" fill="#f4efff"/><path d="M120 126h160" stroke="#1a1230" stroke-width="3"/><path class="pl" d="M186 142v44l38-22z" fill="#E0306A"/>
      <g class="top"><rect x="120" y="70" width="160" height="26" rx="6" fill="#1a1230"/><path d="M140 70l-14 26M170 70l-14 26M200 70l-14 26M230 70l-14 26M260 70l-14 26" stroke="#fff" stroke-width="9"/></g></g></svg>`;
  };
  SCENES.minijogos = () => {
    const px = Array.from({length:14}, (_, i) => `<rect class="px" style="--i:${i};--x:${(rnd(-170, 170)).toFixed(0)}px;fill:${["#FFC53D", "#2ef2ff", "#ff3fb4", "#7ce3a1"][i % 4]}" x="${rnd(40, 350).toFixed(0)}" y="${rnd(40, 200).toFixed(0)}" width="9" height="9"/>`).join("");
    return `<svg ${NS}>${px}<g class="pad"><rect x="90" y="86" width="220" height="104" rx="52" fill="#fff"/><path d="M135 112v52M109 138h52" stroke="#F2762E" stroke-width="12" stroke-linecap="round"/>
      <circle class="b b1" cx="246" cy="126" r="13" fill="#F2762E"/><circle class="b b2" cx="276" cy="152" r="13" fill="#E0306A"/><circle class="b b3" cx="216" cy="152" r="9" fill="#FFC53D"/></g></svg>`;
  };
  SCENES.diario = () => {
    const lines = [0, 1, 2, 3].map(i => `<path class="ln" style="--i:${i}" d="M${140} ${112 + i * 26}h${100 - (i % 2) * 28}"/><path class="ln" style="--i:${i + 4}" d="M${270} ${112 + i * 26}h${70 - (i % 3) * 14}" />`).join("");
    return `<svg ${NS}><g class="book"><rect x="100" y="70" width="200" height="140" rx="10" fill="#fff"/><path d="M200 70v140" stroke="#C9D8FF" stroke-width="3"/><rect x="100" y="70" width="6" height="140" rx="3" fill="#5B49FF"/>${lines}
      <path class="rib" d="M262 70v52l9-8 9 8V70z" fill="#E0306A"/></g><g class="pen"><path d="M0 0l22-44 12 6-22 44-16 4z" fill="#FFB020"/><path d="M0 0l-3 10 10-4z" fill="#333"/></g></svg>`;
  };
  SCENES.foco = () => {
    const c = 2 * Math.PI * 62;
    return `<svg ${NS}><circle cx="200" cy="130" r="62" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="10"/><circle class="arc" cx="200" cy="130" r="62" fill="none" stroke="#FF7A59" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" transform="rotate(-90 200 130)"/>
      <circle class="in1" cx="200" cy="130" r="36" fill="#FF7A59" opacity=".18"/><circle class="in2" cx="200" cy="130" r="9" fill="#fff"/>
      ${[0, 1, 2].map(i => `<circle class="ripl" style="--i:${i}" cx="200" cy="130" r="62" fill="none" stroke="#FF7A59" stroke-width="2"/>`).join("")}</svg>`;
  };
  SCENES.mural = () => {
    const n = (x, y, r, c, i) => `<g transform="translate(${x} ${y})"><g class="pn" style="--i:${i};--r:${r}deg"><rect width="92" height="92" rx="4" fill="${c}"/><path d="M14 30h54M14 44h38M14 58h46" stroke="#00000033" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="9" r="5" fill="#E0306A"/></g></g>`;
    return `<svg ${NS}>${n(84, 62, -7, "#FFE680", 0)}${n(216, 46, 6, "#FFB3C7", 1)}${n(150, 130, -2, "#B5F0C8", 2)}${n(262, 124, 8, "#B7D9FF", 3)}</svg>`;
  };

  const TAGS = {
    ressonancia:{"pt-BR":"Todo som vira arte.", en:"Every sound becomes art.", es:"Todo sonido se vuelve arte."},
    tafeito:{"pt-BR":"Hoje, sem caos.", en:"Today, without the chaos.", es:"Hoy, sin caos."},
    dinossauro:{"pt-BR":"No ritmo da batida.", en:"In the rhythm of the beat.", es:"Al ritmo del beat."},
    "neon-breach":{"pt-BR":"Infiltrando o sistema…", en:"Breaching the system…", es:"Infiltrando el sistema…"},
    orbita:{"pt-BR":"Gire, salte, orbite.", en:"Spin, leap, orbit.", es:"Gira, salta, orbita."},
    ilha:{"pt-BR":"Respire. Você chegou.", en:"Breathe. You've arrived.", es:"Respira. Has llegado."},
    "cine-atlas":{"pt-BR":"Luzes, câmera, estante.", en:"Lights, camera, shelf.", es:"Luces, cámara, estante."},
    minijogos:{"pt-BR":"Só mais uma partida.", en:"Just one more round.", es:"Solo una partida más."},
    diario:{"pt-BR":"Hoje também conta.", en:"Today counts too.", es:"Hoy también cuenta."},
    foco:{"pt-BR":"Respire e comece.", en:"Breathe and begin.", es:"Respira y comienza."},
    mural:{"pt-BR":"Solte suas ideias.", en:"Drop your ideas.", es:"Suelta tus ideas."}
  };
  const MIN = {ressonancia:2100, tafeito:2000, dinossauro:2200, "neon-breach":2200, orbita:2200, ilha:2400, "cine-atlas":2100, minijogos:2000, diario:2100, foco:2200, mural:2100};

  function play(app, frameEl, lang){
    const scene = SCENES[app.id];
    if(!scene) return null;
    const ov = document.createElement("div");
    ov.className = "intro-ov io-" + app.id; ov.setAttribute("aria-hidden", "true");
    const letters = [...app.name].map((c, i) => `<i style="--i:${i}">${c === " " ? "&nbsp;" : c.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</i>`).join("");
    const tag = (TAGS[app.id] || {})[lang] || (TAGS[app.id] || {})["pt-BR"] || "";
    ov.innerHTML = `<div class="sc">${scene()}</div><div class="ttl"><h2>${letters}</h2><p>${tag}</p></div>`;
    frameEl.appendChild(ov);
    const t0 = performance.now();
    let done = false;
    ov._finish = () => {
      if(done) return; done = true;
      const wait = Math.max(0, (MIN[app.id] || 2000) - (performance.now() - t0));
      setTimeout(() => { ov.classList.add("out"); setTimeout(() => ov.remove(), 600); }, wait);
    };
    setTimeout(() => ov._finish(), 9000); // se o app demorar demais, abre mesmo assim
    return ov;
  }
  window.ODIntro = {
    has: id => !!SCENES[id],
    /* devolve o elemento; chame el._finish() quando o app estiver pronto */
    start: (app, frameEl, lang) => play(app, frameEl, lang)
  };
})();
