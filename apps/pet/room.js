/* PetRoom — catálogo e renderizador da decoração da Casinha.
   Tudo é SVG desenhado aqui, com 1 ou 2 cores editáveis por objeto.
   Coordenadas do quarto: x/y em % (x = centro, y = base do objeto), tamanho em "cqw" (1% da largura do quarto).
   API: PetRoom.CAT, PetRoom.def(k), PetRoom.make(k, x, y), PetRoom.render(host, room, ctx), PetRoom.itemEl(it, ctx),
        PetRoom.place(el, it), PetRoom.glows(room, ctx), PetRoom.defaultRoom(), PetRoom.presets, PetRoom.time(room), PetRoom.tick(host, room, ctx) */
(function(){
"use strict";
const hx = c => { c = String(c || "#888888").replace("#", ""); if(c.length === 3) c = c.replace(/./g, m => m + m); const n = parseInt(c, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const toHex = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (c, t, a) => { const x = hx(c), y = hx(t); return toHex(x.map((v, i) => v + (y[i] - v) * a)); };
const lt = (c, a) => mix(c, "#ffffff", a), dk = (c, a) => mix(c, "#1a1030", a);
const INK = "#2a2140";
const P_ = (d, f, e) => `<path d="${d}" fill="${f}" ${e || ""}/>`;
const R_ = (x, y, w, h, f, r, e) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 0}" fill="${f}" ${e || ""}/>`;
const C_ = (x, y, r, f, e) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e || ""}/>`;
const E_ = (x, y, rx, ry, f, e) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${e || ""}/>`;
const S_ = (d, c, w, e) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e || ""}/>`;
const T_ = (x, y, s, ch, e) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" ${e || ""}>${ch}</text>`;
const flower = (x, y, r, c) => { let s = ""; for(let i = 0; i < 6; i++){ const a = i * Math.PI / 3; s += C_(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .72, c); } return s + C_(x, y, r * .62, "#ffd45e"); };
const BK = ["#e46f6f", "#6fa8e4", "#f2c55c", "#7bc89a", "#b08be0", "#f09a6a"];
const books = (x0, y1, n, seedc, h0) => { let s = "", x = x0; for(let i = 0; i < n; i++){ const w = 6 + (i * 5 % 4), h = h0 - (i * 7 % 11), c = i % 3 === 0 ? seedc : BK[(i + 2) % BK.length]; s += R_(x, y1 - h, w, h, c, 1) + R_(x + 1.5, y1 - h + 4, w - 3, 1.4, "#fff", 0, 'opacity=".5"'); x += w + 1; } return s; };
const bez = (t, p) => { const u = 1 - t; return [u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7]]; };

/* k: id · cat · n: [pt,en,es] · w: largura padrão (cqw) · vh: altura do viewBox (largura = 100) · c: cores padrão · g: brilho [x,y,raio] · wall: pendurado */
const CAT = [
 {k:"plant", cat:"plants", n:["Vasinho","Potted plant","Maceta"], w:9, vh:130, c:["#6fbf8e", "#d98b6a"], svg:(a, b) =>
   P_("M50 86C28 78 20 46 32 22C46 36 54 60 50 86Z", a) + P_("M50 86C72 78 80 46 68 22C54 36 46 60 50 86Z", dk(a, .14)) + P_("M50 88C38 62 40 30 50 6C60 30 62 62 50 88Z", lt(a, .16)) + S_("M50 86V16", dk(a, .3), 1.4, 'opacity=".5"') +
   P_("M28 90h44l-6 36H34z", b) + R_(24, 84, 52, 10, dk(b, .14), 3)},
 {k:"bigplant", cat:"plants", n:["Planta grande","Big plant","Planta grande"], w:12, vh:170, c:["#4fa879", "#c9a27a"], svg:(a, b) => {
   const L = (ang, h, col) => `<g transform="rotate(${ang} 50 140)">${E_(50, 140 - h / 2, 15, h / 2, col)}${S_(`M50 140V${140 - h}`, dk(col, .25), 1.5, 'opacity=".45"')}</g>`;
   return L(-58, 80, dk(a, .1)) + L(58, 80, dk(a, .1)) + L(-32, 112, a) + L(32, 112, a) + L(0, 128, lt(a, .14)) + P_("M30 142h40l-5 26H35z", b) + R_(26, 136, 48, 9, dk(b, .14), 3)}},
 {k:"cactus", cat:"plants", n:["Cacto","Cactus","Cactus"], w:7, vh:130, c:["#78b86a", "#e0866f"], svg:(a, b) =>
   R_(12, 54, 14, 34, a, 7) + R_(12, 78, 30, 11, a, 5.5) + R_(74, 36, 14, 34, a, 7) + R_(58, 60, 30, 11, a, 5.5) + R_(34, 14, 32, 100, a, 16) + R_(46, 14, 8, 100, lt(a, .2), 4, 'opacity=".55"') +
   [[40, 40], [58, 52], [42, 72], [57, 88]].map(p => S_(`M${p[0]} ${p[1]}l3 -3M${p[0]} ${p[1]}l3 3`, dk(a, .4), 1.3)).join("") + flower(50, 14, 5, "#ff7aa8") + P_("M28 110h44l-4 18H32z", b) + R_(24, 104, 52, 9, dk(b, .14), 3)},
 {k:"flowers", cat:"plants", n:["Vaso de flores","Flower vase","Florero"], w:7, vh:130, c:["#ff8fb0", "#7fb4e8"], svg:(a, b) =>
   S_("M50 100C48 70 44 52 36 36M50 100C50 70 52 50 54 26M50 100C54 76 62 60 70 44", "#5aa070", 3) + flower(36, 34, 8, a) + flower(54, 24, 9, lt(a, .25)) + flower(70, 42, 8, dk(a, .1)) +
   P_("M36 126h28l5-40H31z", b) + E_(50, 87, 19, 4.5, dk(b, .2))},
 {k:"garden", cat:"plants", n:["Pezinho do Jardim","Garden plant","Plantita del Jardín"], w:9, vh:120, c:["#8a6a4e", "#d98b6a"], special:"garden", svg:(a, b, x) =>
   P_("M24 74h52l-7 42H31z", b) + R_(20, 68, 60, 11, dk(b, .14), 3) + E_(50, 69, 28, 4, a) + T_(50, 58, 54, x.jardim || "🌱", 'style="font-family:system-ui,sans-serif"')},
 {k:"mushroom", cat:"plants", n:["Cogumelo","Mushroom","Seta"], w:11, vh:90, c:["#ef6a78", "#ffffff"], svg:(a, b) =>
   P_("M36 88C34 66 38 54 40 50H60C62 54 66 66 64 88Z", "#fff3e0") + P_("M6 54C6 22 28 6 50 6S94 22 94 54Z", a) + C_(30, 28, 7, b) + C_(58, 20, 6, b) + C_(76, 38, 7, b) + C_(46, 40, 4.5, b) + E_(50, 54, 44, 4, dk(a, .2))},
 {k:"lamp", cat:"light", n:["Abajur de chão","Floor lamp","Lámpara de pie"], w:7, vh:170, c:["#ffd98a", "#8a6a4e"], g:[50, 36, 62], svg:(a, b) =>
   E_(50, 164, 20, 5, b) + R_(47.5, 60, 5, 104, b, 2.5) + P_("M28 62L38 12H62L72 62Z", a) + E_(50, 12, 12, 3, lt(a, .5)) + P_("M38 12H62L66 36H34Z", lt(a, .35), 'opacity=".5"')},
 {k:"hanglamp", cat:"light", n:["Luminária pendente","Pendant light","Lámpara colgante"], w:9, vh:120, c:["#8ec5ff", "#4a4060"], g:[50, 92, 55], svg:(a, b) =>
   R_(49, 0, 2, 48, b) + P_("M22 90C22 62 36 48 50 48C64 48 78 62 78 90Z", a) + P_("M22 90C22 62 36 48 50 48C40 56 36 72 36 90Z", lt(a, .35), 'opacity=".6"') + E_(50, 91, 28, 3.5, dk(a, .22)) + C_(50, 94, 7, "#fff6c0")},
 {k:"lantern", cat:"light", n:["Lanterna de papel","Paper lantern","Farolillo"], w:8, vh:120, c:["#ff8a6a", "#d9b350"], g:[50, 66, 46], svg:(a, b) =>
   R_(49, 0, 2, 26, "#6a5a70") + R_(36, 24, 28, 7, b, 3) + E_(50, 68, 31, 38, a) + [-18, -8, 8, 18].map(o => S_(`M${50 + o * .5} 32C${50 + o * 2} 52 ${50 + o * 2} 84 ${50 + o * .5} 104`, dk(a, .22), 1.4, 'opacity=".5"')).join("") + R_(36, 104, 28, 7, b, 3) + S_("M50 111V120", b, 2) + E_(40, 56, 7, 12, lt(a, .5), 'opacity=".5"')},
 {k:"stringlights", cat:"light", n:["Pisca-pisca","String lights","Luces"], w:36, vh:44, c:["#ffd45e", "#ff8fb0"], g:[50, 34, 80], wall:1, svg:(a, b) => {
   const p = [2, 6, 30, 44, 70, 44, 98, 6]; let s = S_(`M${p[0]} ${p[1]}C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}`, "#5d5470", 1.1);
   for(let i = 1; i <= 7; i++){ const q = bez(i / 8, p), col = [a, b, lt(a, .3), lt(b, .25)][i % 4]; s += S_(`M${q[0]} ${q[1]}v3`, "#5d5470", 1) + E_(q[0], q[1] + 6, 2.8, 3.6, col) + C_(q[0], q[1] + 6, 6, col, 'opacity=".22"'); }
   return s}},
 {k:"star", cat:"light", n:["Estrela","Star","Estrella"], w:6, vh:100, c:["#ffd45e", "#ffffff"], g:[50, 50, 38], wall:1, svg:(a) =>
   P_("M50 4L61 36L96 38L68 59L78 92L50 73L22 92L32 59L4 38L39 36Z", a) + P_("M50 4L61 36L50 50L39 36Z", lt(a, .5), 'opacity=".6"')},
 {k:"moon", cat:"light", n:["Lua","Moon","Luna"], w:7, vh:100, c:["#fff1b8", "#ffffff"], g:[46, 50, 44], wall:1, svg:(a) =>
   P_("M62 6A44 44 0 1 0 94 70A36 36 0 1 1 62 6Z", a) + C_(34, 48, 5, dk(a, .1), 'opacity=".5"') + C_(44, 72, 3.5, dk(a, .1), 'opacity=".5"')},
 {k:"bookshelf", cat:"furn", n:["Estante","Bookshelf","Estantería"], w:14, vh:140, c:["#c9955f", "#e46f6f"], svg:(a, b) =>
   R_(6, 2, 88, 136, a, 3) + R_(12, 8, 76, 124, dk(a, .32), 2) + [48, 88].map(y => R_(12, y, 76, 5, lt(a, .1))).join("") + books(15, 48, 7, b, 34) + books(16, 88, 6, b, 32) + books(15, 132, 7, b, 34) + R_(0, 134, 100, 6, dk(a, .1), 2)},
 {k:"books", cat:"cozy", n:["Pilha de livros","Book stack","Pila de libros"], w:8, vh:60, c:["#7b9be0", "#f2c55c"], svg:(a, b) =>
   R_(8, 42, 84, 14, a, 2) + R_(14, 44, 72, 3, "#fff", 0, 'opacity=".5"') + R_(14, 28, 74, 14, b, 2) + R_(20, 30, 62, 3, "#fff", 0, 'opacity=".5"') + R_(18, 14, 66, 14, dk(a, .12), 2) + R_(24, 16, 54, 3, "#fff", 0, 'opacity=".5"')},
 {k:"sofa", cat:"furn", n:["Sofá","Sofa","Sofá"], w:30, vh:62, c:["#b6a1f0", "#ffd0a0"], svg:(a, b) =>
   R_(10, 4, 80, 34, a, 12) + R_(4, 28, 92, 26, lt(a, .1), 9) + R_(0, 20, 16, 36, dk(a, .1), 8) + R_(84, 20, 16, 36, dk(a, .1), 8) + R_(22, 14, 22, 22, b, 7) + R_(50, 20, 24, 16, dk(b, .1), 6, 'opacity=".0"') + R_(12, 54, 6, 7, dk(a, .45), 2) + R_(82, 54, 6, 7, dk(a, .45), 2) + S_("M50 30V52", dk(a, .2), 1.4, 'opacity=".4"')},
 {k:"beanbag", cat:"furn", n:["Pufe","Bean bag","Puf"], w:14, vh:70, c:["#ff9db8", "#ffffff"], svg:(a) =>
   P_("M8 66C0 38 20 10 50 8C80 10 100 38 92 66C72 72 28 72 8 66Z", a) + P_("M22 34C28 20 40 14 52 14", "none", 'stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"') + E_(50, 66, 40, 4, dk(a, .2), 'opacity=".5"')},
 {k:"bed", cat:"furn", n:["Caminha","Bed","Camita"], w:32, vh:72, c:["#8fc8ff", "#c79468"], svg:(a, b) =>
   R_(0, 6, 9, 60, dk(b, .12), 4) + R_(0, 38, 100, 22, b, 5) + R_(4, 24, 92, 22, "#fffaf2", 8) + R_(32, 24, 64, 24, a, 8) + R_(32, 24, 64, 7, lt(a, .35), 4) + E_(20, 28, 15, 8, "#fffdf8") + R_(4, 58, 7, 12, dk(b, .2), 2) + R_(89, 58, 7, 12, dk(b, .2), 2)},
 {k:"table", cat:"furn", n:["Mesinha","Table","Mesita"], w:20, vh:72, c:["#d9a873", "#a8794a"], svg:(a, b) =>
   R_(10, 18, 8, 52, b, 2) + R_(82, 18, 8, 52, b, 2) + R_(14, 52, 72, 4, dk(b, .1), 1) + R_(2, 6, 96, 14, a, 5) + R_(2, 15, 96, 5, dk(a, .14), 3)},
 {k:"tent", cat:"furn", n:["Cabana","Tent","Cabaña"], w:20, vh:96, c:["#ffb48a", "#fff1d6"], svg:(a, b) =>
   R_(49, 0, 2, 16, "#7a6a60") + P_("M51 1L66 5L51 9Z", b) + P_("M50 12L96 90H4Z", a) + P_("M50 12L96 90H80Z", dk(a, .12), 'opacity=".6"') + P_("M50 40L72 90H28Z", dk(a, .35)) + P_("M50 40L50 90L28 90Z", dk(a, .5), 'opacity=".55"') + P_("M16 78L50 18L58 18L22 86Z", b, 'opacity=".5"') + R_(0, 88, 100, 5, dk(a, .25), 2)},
 {k:"cloudpillow", cat:"cozy", n:["Almofada nuvem","Cloud pillow","Cojín nube"], w:11, vh:60, c:["#cfe6ff", "#ffffff"], svg:(a) =>
   C_(28, 38, 20, a) + C_(52, 30, 25, a) + C_(76, 38, 20, a) + R_(10, 38, 80, 22, a, 11) + C_(40, 42, 2.8, INK) + C_(60, 42, 2.8, INK) + P_("M45 47Q50 51 55 47", "none", `stroke="${INK}" stroke-width="2" stroke-linecap="round"`) + E_(34, 47, 4, 2.4, "#ffb0c0", 'opacity=".7"') + E_(66, 47, 4, 2.4, "#ffb0c0", 'opacity=".7"')},
 {k:"cushion", cat:"cozy", n:["Almofada","Cushion","Cojín"], w:7, vh:100, c:["#ff9d8a", "#ffe9c8"], svg:(a, b) =>
   R_(6, 8, 88, 86, a, 22) + R_(14, 16, 72, 70, "none", 16, `stroke="${b}" stroke-width="2.4" stroke-dasharray="5 5" opacity=".8"`) + C_(50, 51, 5, b) + C_(50, 51, 1.8, dk(a, .3))},
 {k:"mug", cat:"cozy", n:["Caneca","Mug","Taza"], w:4.5, vh:72, c:["#ff8fb0", "#fff3e0"], svg:(a, b) =>
   S_("M64 40C80 38 80 60 64 58", a, 7) + R_(16, 30, 50, 38, a, 11) + R_(16, 30, 50, 9, lt(a, .35), 6, 'opacity=".7"') + E_(40, 31, 24, 4, "#6a4a3a") + S_("M30 22C24 14 36 10 30 2M46 22C40 14 52 10 46 2", "#c9bfd8", 2.6, 'opacity=".8"')},
 {k:"fishbowl", cat:"cozy", n:["Aquário","Fish bowl","Pecera"], w:7, vh:92, c:["#9fdcff", "#ff9a5e"], svg:(a, b) =>
   R_(26, 84, 48, 7, "#a08a7a", 3) + C_(50, 48, 38, "#ffffff", 'fill-opacity=".35" stroke="#b6c8dc" stroke-width="2.4"') + P_("M14 46A38 38 0 0 0 86 46Z", a, 'opacity=".6"') + E_(46, 58, 10, 6, b) + P_("M56 58L68 50V66Z", b) + C_(40, 56, 1.6, INK) + C_(36, 72, 2.4, "#fff", 'opacity=".7"') + C_(63, 70, 1.8, "#fff", 'opacity=".7"') + P_("M26 36C30 26 38 20 46 18", "none", 'stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"')},
 {k:"toyblocks", cat:"toys", n:["Blocos","Toy blocks","Bloques"], w:8, vh:72, c:["#ff8a8a", "#6fb6ff"], svg:(a, b) =>
   R_(4, 42, 30, 30, a, 4) + R_(36, 42, 30, 30, b, 4) + R_(20, 12, 30, 30, "#ffd45e", 4) + T_(19, 65, 20, "A", 'fill="#fff" font-weight="800" font-family="system-ui"') + T_(51, 65, 20, "B", 'fill="#fff" font-weight="800" font-family="system-ui"') + T_(35, 35, 20, "C", 'fill="#fff" font-weight="800" font-family="system-ui"') + R_(70, 52, 26, 20, "none", 3, `stroke="${a}" stroke-width="0"`)},
 {k:"ball", cat:"toys", n:["Bola","Ball","Pelota"], w:5, vh:100, c:["#ff8a6a", "#ffe08a"], svg:(a, b) =>
   C_(50, 50, 44, a) + P_("M8 40Q50 62 92 40L94 54Q50 78 6 54Z", b) + P_("M24 20C32 12 42 8 52 8", "none", 'stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"')},
 {k:"balloon", cat:"toys", n:["Balão","Balloon","Globo"], w:6, vh:150, c:["#ff7aa8", "#b6a1f0"], svg:(a, b) =>
   S_("M50 80C44 100 56 112 48 148", "#9a90b0", 1.8) + E_(50, 40, 32, 38, a) + P_("M44 79L50 72L56 79Z", dk(a, .2)) + E_(38, 26, 7, 12, "#fff", 'opacity=".4" transform="rotate(20 38 26)"') + R_(30, 140, 0, 0, b)},
 {k:"radio", cat:"cozy", n:["Radinho","Boombox","Radiecito"], w:12, vh:72, c:["#ff9fb8", "#6a5a90"], special:"radio", svg:(a, b, x) =>
   S_("M22 20L14 2", b, 2.4) + S_("M30 18C30 6 70 6 70 18", b, 3.2) + R_(4, 18, 92, 48, a, 11) + R_(4, 18, 92, 12, lt(a, .3), 8, 'opacity=".6"') +
   [26, 74].map(cx => `<g class="${x.radio ? "pls" : ""}" style="transform-origin:${cx}px 46px">` + C_(cx, 46, 14, dk(a, .5)) + C_(cx, 46, 9, dk(a, .65)) + C_(cx, 46, 3.5, lt(a, .2)) + `</g>`).join("") + R_(39, 33, 22, 11, "#fffaf2", 3) + R_(42, 37, x.radio ? 14 : 8, 3, a, 1.5) + C_(46, 54, 2.6, lt(b, .3)) + C_(54, 54, 2.6, lt(b, .3)) +
   (x.radio ? `<g class="nt">${T_(78, 12, 16, "♪", 'fill="' + a + '" font-weight="700"')}${T_(90, 24, 12, "♫", 'fill="' + b + '"')}</g>` : "")},
 {k:"musicbox", cat:"cozy", n:["Caixa de música","Music box","Caja de música"], w:8, vh:72, c:["#e8b6ff", "#ffe08a"], svg:(a, b) =>
   R_(8, 34, 84, 34, a, 6) + P_("M8 34L20 10H80L92 34Z", b) + P_("M20 10H80L84 18H16Z", lt(b, .4), 'opacity=".6"') + C_(50, 50, 6, b) + C_(50, 50, 2.4, dk(b, .3)) + T_(50, 28, 15, "♪", `fill="${dk(b, .3)}" font-weight="700"`) + R_(14, 66, 10, 5, dk(a, .35), 2) + R_(76, 66, 10, 5, dk(a, .35), 2)},
 {k:"giftshelf", cat:"wall", n:["Prateleira de presentes","Gift shelf","Estante de regalos"], w:22, vh:56, c:["#b98d64", "#8a6a4e"], special:"gifts", wall:1, svg:(a, b, x) => {
   const g = (x.gifts || []).slice(-6); let s = ""; if(g.length){ const st = 100 / (g.length + 1); g.forEach((e, i) => s += T_(st * (i + 1), 38, 24, e, 'style="font-family:system-ui,sans-serif"')); } else s += T_(50, 38, 15, "· · ·", `fill="${dk(a, .3)}"`);
   return s + R_(0, 42, 100, 7, a, 3) + R_(0, 47, 100, 3, dk(a, .2), 1.5) + P_("M12 49V56M88 49V56", "none", `stroke="${b}" stroke-width="3" stroke-linecap="round"`)}},
 {k:"frame", cat:"wall", n:["Quadrinho","Picture frame","Cuadro"], w:8, vh:90, c:["#bfe3ff", "#c79468"], wall:1, svg:(a, b) =>
   R_(4, 4, 92, 82, b, 5) + R_(12, 12, 76, 66, a, 2) + P_("M12 78V56Q30 40 46 54T88 50V78Z", "#7fc08e") + P_("M12 78V64Q36 56 56 66T88 62V78Z", "#5fa874") + C_(68, 30, 8, "#ffe27a") + R_(12, 12, 76, 66, "none", 2, `stroke="${dk(b, .3)}" stroke-width="1.4"`)},
 {k:"clock", cat:"wall", n:["Relógio","Clock","Reloj"], w:7, vh:100, c:["#8a6ad8", "#fffaf2"], special:"clock", wall:1, svg:(a, b, x) => {
   const d = x.now || new Date(), h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes(), p = (deg, l) => { const r = (deg - 90) * Math.PI / 180; return [50 + Math.cos(r) * l, 50 + Math.sin(r) * l]; };
   const hh = p(h * 30, 20), mm = p(m * 6, 29); let ticks = ""; for(let i = 0; i < 12; i++){ const q = p(i * 30, 35), w = p(i * 30, 40); ticks += S_(`M${q[0]} ${q[1]}L${w[0]} ${w[1]}`, a, i % 3 ? 1.6 : 3); }
   return C_(50, 50, 46, a) + C_(50, 50, 40, b) + ticks + S_(`M50 50L${hh[0]} ${hh[1]}`, INK, 4.2) + S_(`M50 50L${mm[0]} ${mm[1]}`, INK, 2.8) + C_(50, 50, 3.4, a)}},
 {k:"poster", cat:"wall", n:["Pôster","Poster","Póster"], w:8, vh:130, c:["#ffc8d8", "#6a5090"], wall:1, svg:(a, b) =>
   R_(8, 4, 84, 122, a, 3) + R_(14, 10, 72, 110, "none", 2, `stroke="${b}" stroke-width="1.6" opacity=".6"`) + C_(50, 50, 24, b) + C_(50, 50, 15, a) + P_("M50 34L54 46L66 47L57 55L60 67L50 61L40 67L43 55L34 47L46 46Z", b) + R_(26, 92, 48, 5, b, 2.5) + R_(34, 102, 32, 4, b, 2, 'opacity=".6"')},
 {k:"window", cat:"wall", n:["Janela","Window","Ventana"], w:17, vh:120, c:["#fff9f0", "#ff9fb8"], special:"window", wall:1, svg:(a, b, x) => {
   const T = x.time || "day", sky = {day:["#8fd0ff", "#e4f5ff"], dusk:["#ff9f7a", "#ffe0a8"], night:["#161b4a", "#3a3f86"]}[T], id = "sk" + (x.id || "x");
   let o = T === "night" ? C_(66, 36, 9, "#f6f1d0") + C_(70, 33, 8, sky[0]) : C_(66, 34, 10, T === "dusk" ? "#ffd27a" : "#ffe48a");
   let s = ""; if(T === "night") [[24, 22, 1.6], [40, 46, 1.2], [78, 66, 1.6], [26, 74, 1.2], [56, 20, 1.2]].forEach(q => s += C_(q[0], q[1], q[2], "#fff")); else s += E_(32, 62, 17, 6, "#fff", 'opacity=".85"') + E_(42, 58, 12, 7, "#fff", 'opacity=".85"') + E_(70, 82, 14, 5, "#fff", 'opacity=".7"');
   return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>` + R_(2, 2, 96, 108, a, 9) + R_(10, 10, 80, 92, `url(#${id})`, 3) + o + s + P_("M10 102V86Q30 74 50 84T90 80V102Z", T === "night" ? "#232a5c" : "#8fcf9a") + R_(48.5, 10, 3, 92, a) + R_(10, 54, 80, 3, a) + R_(0, 108, 100, 10, dk(a, .1), 4) + R_(0, 108, 100, 4, lt(b, .0), 2, 'opacity="0"')}},
 {k:"curtains", cat:"wall", n:["Cortinas","Curtains","Cortinas"], w:20, vh:140, c:["#ffb6c8", "#b98d64"], wall:1, svg:(a, b) =>
   R_(0, 3, 100, 5, b, 2.5) + [4, 22, 40, 60, 78, 94].map(x => C_(x, 6, 2.6, dk(b, .2))).join("") + P_("M4 8H44C44 52 40 98 46 134H4Z", a) + P_("M96 8H56C56 52 60 98 54 134H96Z", a) + S_("M16 8C14 50 16 100 14 134M28 8C30 50 28 100 30 134M84 8C86 50 84 100 86 134M72 8C70 50 72 100 70 134", dk(a, .16), 1.6, 'opacity=".55"') + S_("M44 70Q50 66 56 70", b, 3) + P_("M4 8H18C16 50 18 98 16 134H4Z", lt(a, .2), 'opacity=".25"')},
 {k:"pennants", cat:"wall", n:["Bandeirinhas","Pennants","Banderines"], w:28, vh:36, c:["#ff8fb0", "#6fb6ff"], wall:1, svg:(a, b) => {
   const p = [0, 4, 30, 24, 70, 24, 100, 4]; let s = S_(`M${p[0]} ${p[1]}C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}`, "#6a5a70", 1.2);
   for(let i = 0; i < 8; i++){ const q = bez((i + .6) / 8.2, p), q2 = bez((i + 1.4) / 8.2, p), col = [a, b, "#ffd45e", lt(a, .35)][i % 4]; s += P_(`M${q[0]} ${q[1]}L${q2[0]} ${q2[1]}L${(q[0] + q2[0]) / 2} ${(q[1] + q2[1]) / 2 + 11}Z`, col); } return s}},
 {k:"ruground", cat:"rugs", n:["Tapete redondo","Round rug","Alfombra redonda"], w:36, vh:50, c:["#b6a6ff", "#ffe4ee"], flat:1, svg:(a, b) =>
   E_(50, 26, 49, 23, a) + E_(50, 26, 40, 17.5, "none", `stroke="${b}" stroke-width="2.6" opacity=".85"`) + E_(50, 26, 28, 12, "none", `stroke="${b}" stroke-width="2.6" stroke-dasharray="4 4" opacity=".75"`) + E_(50, 26, 14, 6, lt(a, .25), 'opacity=".7"')},
 {k:"rugsq", cat:"rugs", n:["Tapete listrado","Striped rug","Alfombra rayada"], w:36, vh:50, c:["#f2a8b8", "#fff1d6"], flat:1, svg:(a, b) =>
   P_("M14 6H86L98 44H2Z", a) + [0, 1, 2, 3].map(i => P_(`M${17 + i * 1}  ${14 + i * 8}H${83 - i * 1}L${86 - i * 1.5} ${18 + i * 8}H${14 + i * 1.5}Z`, i % 2 ? lt(a, .2) : b, 'opacity=".9"')).join("") + [8, 24, 40, 60, 76, 92].map(x => S_(`M${x} 44v4`, a, 2.4)).join("")},
 {k:"rugheart", cat:"rugs", n:["Tapete coração","Heart rug","Alfombra corazón"], w:24, vh:46, c:["#ff8fb0", "#ffd0dd"], flat:1, svg:(a, b) =>
   P_("M50 44C8 28 0 10 20 4C34 1 46 10 50 18C54 10 66 1 80 4C100 10 92 28 50 44Z", a) + P_("M50 36C22 24 16 14 28 10C38 8 46 14 50 20C54 14 62 8 72 10C84 14 78 24 50 36Z", b, 'opacity=".6"')}
];
const BYK = {}; CAT.forEach(d => BYK[d.k] = d);
const CATS = [["plants", "🪴", ["Plantas", "Plants", "Plantas"]], ["light", "💡", ["Luz", "Lights", "Luz"]], ["furn", "🛋️", ["Móveis", "Furniture", "Muebles"]], ["cozy", "🧸", ["Aconchego", "Cozy", "Acogedor"]], ["wall", "🖼️", ["Parede", "Wall", "Pared"]], ["toys", "🎈", ["Brinquedos", "Toys", "Juguetes"]], ["rugs", "🟣", ["Tapetes", "Rugs", "Alfombras"]]];
const SW = ["#ff8a8a", "#ffb48a", "#ffd45e", "#9fe0a8", "#6fbf8e", "#8fd0ff", "#6fa8e4", "#b6a1f0", "#ff9fb8", "#ffffff", "#c9a27a", "#4a4060"];

let UID = 0; const uid = () => "i" + Date.now().toString(36) + (UID++).toString(36);
const def = k => BYK[k];
function make(k, x, y, o){ const d = BYK[k]; return Object.assign({id:uid(), k, x:x == null ? 50 : x, y:y == null ? 86 : y, s:1, c:d.c[0], c2:d.c[1], r:0, f:0, z:0}, o || {}); }
const I = (k, x, y, s, c, c2, r, f, z) => { const it = make(k, x, y); if(s) it.s = s; if(c) it.c = c; if(c2) it.c2 = c2; if(r) it.r = r; if(f) it.f = 1; if(z) it.z = z; return it; };

function timeOf(room){ const t = room && room.time || "auto"; if(t !== "auto") return t; const h = new Date().getHours(); return h >= 19 || h < 6 ? "night" : (h >= 17 || h < 8) ? "dusk" : "day"; }
const TINT = {day:["transparent", "normal"], dusk:["linear-gradient(rgba(255,140,90,.22),rgba(255,110,150,.16))", "normal"], night:["rgba(30,30,96,.4)", "multiply"]};

function zOf(it, d){ const z = (it.z || 0) * 100; if(d.flat) return Math.round(-1200 + it.y + z); if(d.wall && !(it.z > 0)) return Math.round(-600 + it.y * 4 + z); return Math.round(it.y * 10 + z); }
function place(el, it){
  const d = BYK[it.k]; if(!d) return;
  el.style.cssText = `left:${it.x}%;top:${it.y}%;width:${(d.w * it.s).toFixed(2)}cqw;aspect-ratio:100/${d.vh};z-index:${zOf(it, d)};transform:translate(-50%,-100%) rotate(${it.r || 0}deg)`;
  const fx = el.firstChild; if(fx) fx.style.transform = it.f ? "scaleX(-1)" : "";
}
function svgOf(it, ctx){ const d = BYK[it.k]; return `<svg viewBox="0 0 100 ${d.vh}" width="100%" height="100%" style="overflow:visible;display:block" aria-hidden="true">${d.svg(it.c, it.c2, Object.assign({}, ctx, {id:it.id}))}</svg>`; }
function itemEl(it, ctx){
  const d = BYK[it.k]; if(!d) return null;
  const el = document.createElement("div"); el.className = "ri"; el.dataset.id = it.id; el.dataset.k = it.k;
  const fx = document.createElement("div"); fx.className = "fx"; fx.innerHTML = svgOf(it, ctx); el.appendChild(fx);
  place(el, it); return el;
}
function glows(room, ctx){
  const T = timeOf(room), k = T === "night" ? 1 : T === "dusk" ? .55 : .16; let h = "";
  (room.items || []).forEach(it => { const d = BYK[it.k]; if(!d || !d.g) return; const w = d.w * it.s, hh = w * d.vh / 100 / 56.25 * 100;
    const gx = it.x + (d.g[0] - 50) / 100 * w / 1, gy = it.y - hh * (1 - d.g[1] / d.vh), rad = d.g[2] / 100 * w * 2.2, col = mix(it.c, "#ffd990", .55);
    h += `<i data-g="${it.id}" style="left:${gx}%;top:${gy}%;width:${rad}cqw;height:${rad}cqw;opacity:${k};background:radial-gradient(circle,${col}cc 0%,${col}55 38%,${col}00 70%)"></i>`; });
  return h;
}
const WALLP = {
  none:"", stripes:"repeating-linear-gradient(90deg,rgba(255,255,255,.3) 0 3cqw,transparent 3cqw 6cqw)", hstripes:"repeating-linear-gradient(0deg,rgba(255,255,255,.28) 0 2.6cqw,transparent 2.6cqw 5.2cqw)",
  dots:"radial-gradient(circle,rgba(255,255,255,.5) 0 .6cqw,transparent .75cqw) 0 0/4.4cqw 4.4cqw", checks:"conic-gradient(rgba(255,255,255,.26) 25%,transparent 0 50%,rgba(255,255,255,.26) 0 75%,transparent 0) 0 0/6cqw 6cqw",
  diamonds:"linear-gradient(45deg,rgba(255,255,255,.22) 25%,transparent 0 75%,rgba(255,255,255,.22) 0) 0 0/6cqw 6cqw,linear-gradient(45deg,rgba(255,255,255,.22) 25%,transparent 0 75%,rgba(255,255,255,.22) 0) 3cqw 3cqw/6cqw 6cqw"
};
const FLOORP = {
  planks:c => `repeating-linear-gradient(90deg,rgba(0,0,0,.07) 0 .25cqw,transparent .25cqw 8cqw),linear-gradient(rgba(0,0,0,.14),rgba(255,255,255,.05) 40%),${c}`,
  tiles:c => `repeating-linear-gradient(90deg,rgba(0,0,0,.08) 0 .25cqw,transparent .25cqw 7cqw),repeating-linear-gradient(0deg,rgba(0,0,0,.08) 0 .25cqw,transparent .25cqw 5cqw),linear-gradient(rgba(0,0,0,.1),transparent),${c}`,
  carpet:c => `radial-gradient(rgba(255,255,255,.18) 1px,transparent 1.4px) 0 0/6px 6px,linear-gradient(rgba(0,0,0,.12),transparent 50%),${c}`,
  checker:c => `conic-gradient(rgba(0,0,0,.09) 25%,transparent 0 50%,rgba(0,0,0,.09) 0 75%,transparent 0) 0 0/8cqw 8cqw,linear-gradient(rgba(0,0,0,.1),transparent),${c}`
};
function paint(host, room){
  const w = room.wall || {}, f = room.floor || {};
  host.style.background = [WALLP[w.pat || "none"], `linear-gradient(${w.c1 || "#fdeff0"},${w.c2 || "#fff8ee"})`].filter(Boolean).join(",");
  const fl = host.querySelector(".rm-floor"), bs = host.querySelector(".rm-base"), tn = host.querySelector(".rm-tint"), T = timeOf(room);
  if(fl) fl.style.background = (FLOORP[f.type] || FLOORP.planks)(f.c || "#e8c9a6");
  if(bs) bs.style.background = lt(w.c2 || "#fff8ee", .15), bs.style.boxShadow = `0 2px 0 ${dk(w.c2 || "#fff8ee", .18)}`;
  if(tn){ const t = TINT[T]; tn.style.background = t[0]; tn.style.mixBlendMode = t[1]; }
  host.dataset.time = T;
}
function render(host, room, ctx){
  host.classList.add("rm"); host.innerHTML = `<div class="rm-floor"></div><div class="rm-base"></div><div class="rm-items"></div><div class="rm-tint"></div><div class="rm-glows"></div><div class="rm-vig"></div>`;
  const box = host.querySelector(".rm-items"); ctx = Object.assign({}, ctx, {time:timeOf(room), now:new Date()});
  (room.items || []).forEach(it => { const el = itemEl(it, ctx); if(el) box.appendChild(el); });
  paint(host, room); host.querySelector(".rm-glows").innerHTML = glows(room, ctx); return box;
}
function refreshItem(host, it, ctx, room){
  const el = host.querySelector(`.ri[data-id="${it.id}"]`); if(!el) return; el.firstChild.innerHTML = svgOf(it, Object.assign({}, ctx, {time:timeOf(room), now:new Date()})); place(el, it);
}
function tick(host, room, ctx){ (room.items || []).forEach(it => { if(it.k === "clock" || it.k === "window") refreshItem(host, it, ctx, room); }); }

/* ---- quarto padrão e presets ---- */
function defaultRoom(){ return {v:1, wall:{c1:"#fdeff0", c2:"#fff8ee", pat:"none"}, floor:{c:"#e8c9a6", type:"planks"}, time:"auto", pet:{x:50, y:90, s:1, z:0},
  items:[I("window", 17, 54), I("giftshelf", 79, 36), I("ruground", 50, 96), I("garden", 9, 92), I("radio", 90, 92), I("plant", 29, 88, .85)]}; }
const PRE = {
  cozy:{n:["Aconchego","Cozy","Acogedor"], e:"🛋️", mk:() => ({wall:{c1:"#ffe3d2", c2:"#fff0e0", pat:"stripes"}, floor:{c:"#d9a873", type:"planks"}, time:"auto", pet:{x:56, y:92, s:1, z:0}, items:[
    I("window", 20, 52, 1, "#fff3e4"), I("curtains", 20, 28, 1.2), I("sofa", 76, 90, 1, "#f2a091", "#ffe0b0"), I("lamp", 94, 86), I("rugsq", 50, 98, 1.05, "#f6b8a0", "#fff1d6"), I("frame", 60, 38, 1.1), I("frame", 70, 34, .8, "#ffd9b0"), I("table", 33, 90, .8), I("mug", 33, 74), I("cushion", 68, 82, .9, "#8f7be0", "#ffe9c8", 0, 0, 1), I("plant", 6, 88, .9), I("stringlights", 56, 20, 1.2)]})},
  night:{n:["Noite estrelada","Starry night","Noche estrellada"], e:"🌙", mk:() => ({wall:{c1:"#3c3a78", c2:"#564b8c", pat:"dots"}, floor:{c:"#5b4a70", type:"carpet"}, time:"night", pet:{x:50, y:92, s:1, z:0}, items:[
    I("window", 18, 54, 1, "#c8c0ff"), I("moon", 76, 30, 1.3), I("star", 62, 22, .7), I("star", 88, 44, .5), I("star", 70, 52, .45), I("bed", 76, 92, 1.1, "#9d8cf0", "#8a6a9a"), I("lantern", 40, 34, 1.1, "#ff9d80"), I("stringlights", 52, 18, 1.4), I("rugheart", 36, 96, 1.2, "#c58ae0", "#f5c8ff"), I("cloudpillow", 24, 92, 1, "#cfe6ff"), I("mushroom", 10, 90, .9, "#c58ae0")]})},
  green:{n:["Cantinho verde","Green nook","Rincón verde"], e:"🌿", mk:() => ({wall:{c1:"#dff3e2", c2:"#f4fbe9", pat:"hstripes"}, floor:{c:"#cfa878", type:"planks"}, time:"auto", pet:{x:52, y:92, s:1, z:0}, items:[
    I("window", 50, 50, 1.1, "#fffdf6"), I("bigplant", 14, 92, 1.1), I("bigplant", 88, 92, 1, "#5fb585"), I("cactus", 28, 90, .8), I("flowers", 70, 90, .9, "#ffa8c0"), I("table", 76, 94, .9), I("plant", 8, 56, .8, "#78c79a"), I("garden", 36, 92), I("rugsq", 52, 99, 1.1, "#8fcf9f", "#f3fbe8"), I("mushroom", 92, 66, .5, "#ef8a6a")]})},
  library:{n:["Biblioteca","Library","Biblioteca"], e:"📚", mk:() => ({wall:{c1:"#cbd6ef", c2:"#e6ecfa", pat:"checks"}, floor:{c:"#a8794a", type:"planks"}, time:"auto", pet:{x:54, y:92, s:1, z:0}, items:[
    I("bookshelf", 14, 82, 1.2), I("bookshelf", 30, 82, 1.2, "#b08060", "#6fa8e4"), I("clock", 52, 34, 1, "#7b6ad8"), I("poster", 70, 40, 1.1, "#ffd9a8", "#7b6ad8"), I("beanbag", 82, 94, 1, "#8fb4f0"), I("lamp", 94, 86, 1, "#ffe0a0"), I("rugsq", 52, 99, 1.1, "#8aa6e0", "#fff4dc"), I("books", 66, 90, 1.1), I("frame", 86, 40, .9)]})},
  toys:{n:["Brinquedos","Playroom","Cuarto de juegos"], e:"🎈", mk:() => ({wall:{c1:"#fff1b8", c2:"#ffe0ec", pat:"dots"}, floor:{c:"#b6d9f2", type:"checker"}, time:"day", pet:{x:50, y:92, s:1, z:0}, items:[
    I("pennants", 50, 14, 1.5), I("tent", 82, 92, 1.1), I("window", 22, 52), I("ruground", 46, 98, 1.1, "#ffb6c8", "#fff"), I("toyblocks", 22, 92), I("ball", 70, 98), I("balloon", 10, 80, 1, "#ff7aa8"), I("balloon", 92, 50, .9, "#6fb6ff"), I("cloudpillow", 34, 94, .9, "#ffffff")]})}
};
const presets = Object.keys(PRE).map(k => ({k, n:PRE[k].n, e:PRE[k].e}));
const preset = k => PRE[k] ? PRE[k].mk() : defaultRoom();

window.PetRoom = {CAT, CATS, SW, def, make, render, itemEl, place, svgOf, glows, paint, refreshItem, tick, defaultRoom, presets, preset, time:timeOf, zOf, lt, dk, mix};
})();
