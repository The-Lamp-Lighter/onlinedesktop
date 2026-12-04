/* OnlineDesktop — js/od-tour.js
   Visita guiada para quem entra pela primeira vez (aparece na tela de entrada, antes de qualquer senha).
   Só dados: o desenho da tela fica em od-lock.js (screen "tour"). */
(function(){
"use strict";
const T = {
  btn:["Primeira vez aqui? Conheça em 1 minuto","First time here? Take a 1-minute tour","¿Primera vez? Conócelo en 1 minuto"],
  next:["Próximo","Next","Siguiente"], prev:["Voltar","Back","Atrás"], skip:["Pular","Skip","Saltar"],
  make:["Criar o meu sistema","Create my system","Crear mi sistema"], have:["Já tenho um arquivo .odisk","I already have a .odisk file","Ya tengo un archivo .odisk"],
  of:["{0} de {1}","{0} of {1}","{0} de {1}"],
  steps:[
    {e:"👋", t:["Oi! Bem-vindo(a) 🎉","Hi! Welcome 🎉","¡Hola! Bienvenido/a 🎉"],
     p:["O OnlineDesktop é como um <b>computador dentro do navegador</b>: tem apps, jogos, música, anotações e até papel de parede animado, tudo num lugar só.","OnlineDesktop is like a <b>computer inside your browser</b>: apps, games, music, notes and even animated wallpapers, all in one place.","OnlineDesktop es como un <b>ordenador dentro del navegador</b>: apps, juegos, música, notas e incluso fondos animados, todo en un solo lugar."]},
    {e:"💾", t:["Tudo mora num arquivo seu","Everything lives in a file of yours","Todo vive en un archivo tuyo"],
     p:["Seu sistema inteiro fica guardado num único arquivo chamado <b>.odisk</b>. Pense nele como um <b>pendrive</b> ou um caderninho só seu. O site não guarda nada de você no navegador.","Your whole system is stored in a single file called <b>.odisk</b>. Think of it as your own <b>USB stick</b> or notebook. The site keeps nothing about you in the browser.","Todo tu sistema se guarda en un único archivo llamado <b>.odisk</b>. Piensa en él como tu <b>memoria USB</b> o tu cuaderno. El sitio no guarda nada tuyo en el navegador."]},
    {e:"🔑", t:["Uma senha, só sua","One password, only yours","Una contraseña, solo tuya"],
     p:["O arquivo é trancado com a senha que você escolher, então ninguém consegue abrir sem ela. Ela <b>não pode ser recuperada</b> (nem por nós), então escolha uma que você lembre e anote num lugar seguro.","The file is locked with the password you choose, so nobody can open it without it. It <b>can't be recovered</b> (not even by us), so pick one you'll remember and write it somewhere safe.","El archivo se bloquea con la contraseña que elijas, así nadie puede abrirlo sin ella. <b>No se puede recuperar</b> (ni nosotros), así que elige una que recuerdes y anótala en un lugar seguro."]},
    {e:"📥", t:["Por que pedimos para salvar um arquivo?","Why do we ask you to save a file?","¿Por qué te pedimos guardar un archivo?"],
     p:["É o “salvar do jogo”. Na primeira vez você escolhe uma pasta do computador (ex.: Documentos). No Chrome e no Edge ele salva sozinho depois; no Firefox, aperte <b>Ctrl+S</b> de vez em quando para baixar a versão nova.","It's the game's “save file”. The first time you pick a folder on your computer (e.g. Documents). In Chrome and Edge it then saves by itself; in Firefox, press <b>Ctrl+S</b> now and then to download the new version.","Es la “partida guardada”. La primera vez eliges una carpeta de tu equipo (p. ej. Documentos). En Chrome y Edge luego se guarda solo; en Firefox, pulsa <b>Ctrl+S</b> de vez en cuando para descargar la versión nueva."]},
    {e:"🚪", t:["Voltando depois","Coming back later","Volviendo más tarde"],
     p:["Quando voltar, abra o site, clique em <b>Abrir arquivo .odisk</b> (ou em “Continuar”), digite a senha e pronto: tudo do jeitinho que você deixou. Dá até para levar o arquivo num pendrive e abrir em outro computador!","When you return, open the site, click <b>Open .odisk file</b> (or “Continue”), type your password and that's it: everything just as you left it. You can even carry the file on a USB stick and open it on another computer!","Cuando vuelvas, abre el sitio, pulsa <b>Abrir archivo .odisk</b> (o “Continuar”), escribe tu contraseña y listo: todo como lo dejaste. ¡Incluso puedes llevar el archivo en una memoria USB y abrirlo en otro ordenador!"]},
    {e:"🧭", t:["Por dentro é fácil","It's easy inside","Por dentro es fácil"],
     p:["Os apps ficam na <b>barra lateral</b>, o que você abre vira uma <b>aba</b> no topo, e <b>Alt+K</b> abre a busca. Tem um botão <b>Manual</b> sempre à mão, e em <b>Aparência</b> você troca cores e põe um papel de parede de imagem ou vídeo.","Apps live in the <b>left bar</b>, whatever you open becomes a <b>tab</b> at the top, and <b>Alt+K</b> opens search. There's always a <b>Manual</b> button, and in <b>Appearance</b> you change colors and set an image or video wallpaper.","Las apps están en la <b>barra lateral</b>, lo que abras se convierte en una <b>pestaña</b> arriba, y <b>Alt+K</b> abre la búsqueda. Siempre tienes un botón <b>Manual</b>, y en <b>Apariencia</b> cambias colores y pones un fondo de imagen o vídeo."]},
    {e:"🎉", t:["Pronto! Vamos criar o seu?","Ready! Shall we create yours?","¡Listo! ¿Creamos el tuyo?"],
     p:["São só 3 passos: um nome, um avatar e uma senha. Leva menos de um minuto.","Just 3 things: a name, an avatar and a password. It takes under a minute.","Solo 3 cosas: un nombre, un avatar y una contraseña. Menos de un minuto."]}
  ]
};
window.ODTour = {T};
})();
