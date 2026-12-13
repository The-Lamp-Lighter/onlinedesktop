/* ==========================================================================
   OnlineDesktop — js/od-manual-apps.js : seções do manual, uma por app
   (pt-BR é o texto mestre; en e es são traduções fiéis, mesma ordem)
   ========================================================================== */
(function(){
const K = s => `<kbd>${s}</kbd>`;
window.ODManualApps = {
"pt-BR":[
["🎞️","Anime Atlas",`<p>Sua estante de animes: você registra o que viu, dá notas e o app transforma isso em pódio, tier list, números e retrospectivas. Para buscar títulos ele precisa de internet (usa o AniList).</p>
<h4>Adicionar</h4>
<ul><li><b>Adicionar anime:</b> digite o nome, o app busca no AniList e mostra o melhor resultado. Confirme em <b>Sim, adicionar</b> ou use <b>Não, ver outros</b>. Escolha o status e a nota.</li><li>No menu <b>⋯</b>: <b>Colar lista de animes</b> (um por linha; você confirma ou pula cada um) e <b>Adicionar manualmente</b>, para o que o AniList não tem.</li></ul>
<h4>A estante (aba Coleção)</h4>
<ul><li>No alto: animes vistos, episódios, tempo assistido, nota média e tamanho da fila.</li><li>Busque por título, gênero ou estúdio; filtre por status (Completo, Assistindo, Pausado, Abandonado, Quero ver) ou por coleção; ordene (recentes, maior nota, ordem do pódio, A–Z, mais novos) e alterne <b>Grade</b> e <b>Galeria</b>.</li><li>Clique num card para abrir os detalhes: status, episódios (− / +), nota de 1 a 10, favorito, datas de início e fim, anotações, sinopse, elenco, <b>coleções</b> (suas etiquetas) e as <b>temporadas, filmes e extras</b>, cada um com seu progresso. Há também <b>Atualizar do AniList</b>, <b>Compartilhar</b> (gera uma imagem), <b>Editar informações</b> e <b>Remover</b> (com confirmação).</li></ul>
<h4>Outras abas</h4>
<ul><li><b>Pódio:</b> seus animes em ordem; mova com as setas ou arrastando, ou use <b>Reordenar pela nota</b>. Dá para compartilhar.</li><li><b>Tier list:</b> arraste os animes vistos entre as faixas S, A, B, C e D; <b>Distribuir os que faltam pela nota</b> faz isso sozinho. <b>Baixar imagem</b> salva o resultado.</li><li><b>Números:</b> gêneros, estúdios, suas notas, anos de lançamento e onde você discorda da nota da internet.</li></ul>
<h4>Extras</h4>
<ul><li><b>Dado (O que eu vejo hoje?):</b> sorteia um título da sua fila “Quero ver” (opcionalmente também os pausados).</li><li><b>Sino:</b> confere uma vez por dia se saíram episódios, temporadas ou filmes dos seus animes; também dá para usar <b>Verificar novidades</b>.</li><li><b>Retrospectivas:</b> uma por mês (no dia 30 ou no último dia) e uma por ano (31 de dezembro), contando o que você marcou como Completo pela data “Terminei”. Passam como histórias com música: ${K("←")} ${K("→")} navegam, ${K("Espaço")} pausa, ${K("F")} tela cheia; dá para baixar a imagem.</li><li><b>Classes de espectador:</b> todo mês você desperta uma de 10 classes (Maratonista, Zen, Iyashikei, Crítico…), calculada pelo que terminou.</li><li>No menu ⋯: títulos em inglês/português, tema claro/escuro e <b>Exportar/Importar backup (.json)</b>.</li></ul>
<p><b>Onde fica:</b> tudo é salvo no seu .odisk. Faça backups de vez em quando pelo menu do app ou pelo sistema.</p>`],
["🎬","Cine Atlas",`<p>A estante de filmes e séries: o mesmo espírito do Anime Atlas, em versão mais simples. Funciona sem internet; só a busca nos bancos de dados precisa dela.</p>
<h4>Como usar</h4>
<ul><li><b>+ Adicionar:</b> preencha título, tipo (filme ou série), ano, status (<b>Quero ver</b>, <b>Vendo</b>, <b>Visto</b>), nota de 0 a 10 (aceita meio ponto), capa e anotações. A capa pode ser um link de imagem ou um arquivo seu. Sem capa, o app cria uma com cores e um ícone.</li><li><b>🔎 Buscar:</b> procura nos bancos de dados e preenche tudo para você. Sem chave usa TVmaze (séries) e IMDb (filmes e séries). Em <b>⚙ Fontes</b> você pode colar uma chave gratuita do <b>TMDB</b> (themoviedb.org → Configurações → API): aí vem em português, com sinopse, elenco e a lista “Em alta esta semana”. Escolha um resultado e confirme no formulário. Se o título já estiver na estante, o app abre o que existe.</li><li>Clique num pôster para editar ou excluir.</li></ul>
<h4>A estante</h4>
<ul><li>No alto: títulos, vistos, nota média e quantas notas 10 você deu.</li><li>Com pelo menos 3 títulos com nota aparece o <b>Seu pódio</b> (🥇🥈🥉).</li><li>Busque pelo título, filtre por tipo e status, e ordene por recentes, maior nota ou A–Z.</li></ul>
<p><b>Onde fica:</b> a estante e a chave do TMDB ficam salvas só no seu .odisk. A busca global do sistema (${K("Alt")}+${K("K")}) também encontra seus títulos.</p>`],
["🎯","Foco",`<p>Um pomodoro (blocos de foco com pausas curtas) com anel de tempo, sons de fundo e histórico.</p>
<ul><li><b>Foco / Pausa:</b> alterne pelos botões de cima. O anel mostra quanto falta, e o tempo também aparece no título da aba.</li><li><b>Combinações:</b> 25/5, 50/10 ou 15/3 (minutos de foco / de pausa). Trocar a combinação reinicia o relógio.</li><li><b>Começar, Pausar e Reiniciar:</b> o relógio conta pela hora real, então continua certo mesmo se você trocar de aba.</li><li><b>Som de fundo:</b> nenhum, chuva, ruído marrom ou ondas. Eles são gerados na hora, sem arquivos de áudio, e só tocam depois que você escolhe um.</li><li><b>Ao terminar:</b> toca um sininho e aparece um aviso. Ao fim de um foco, a sessão é registrada e a pausa começa; ao fim da pausa, volta o foco (você aperta Começar de novo).</li><li><b>Números:</b> minutos de hoje, total de sessões e as 6 últimas sessões (guarda até 300).</li></ul>
<p><b>Dica:</b> só sessões de foco concluídas contam; pausar no meio e reiniciar não registra nada. Os dados ficam no seu .odisk.</p>`],
["📔","Diário de Bordo",`<p>Um registro rápido do dia, uma página por data.</p>
<ul><li><b>Calendário:</b> mude de mês com ‹ e ›. Clique num dia para abrir a página dele. O dia de hoje fica destacado; dias com humor mostram o rosto, dias só com texto mostram um ponto. Dias futuros ainda não podem ser escritos.</li><li><b>Humor:</b> escolha um dos 5 rostos (de 😣 a 🤩). Clique de novo no mesmo para tirar.</li><li><b>Texto:</b> escreva à vontade; salva sozinho enquanto você digita (aparece “Salvo”).</li><li><b>Foto do dia:</b> 📷 anexa uma imagem, que o app reduz para economizar espaço.</li><li><b>Apagar o dia:</b> remove texto, humor e foto daquela data.</li></ul>
<h4>Números</h4>
<p>No alto ficam a <b>sequência de dias seguidos</b> (🔥; conta dias com texto ou humor e não zera se você ainda não escreveu hoje), os dias escritos e o total de palavras. Embaixo do calendário, um gráfico mostra quantas vezes cada humor apareceu.</p>
<p><b>Onde fica:</b> tudo no seu .odisk. O Diário entra na busca do sistema (${K("Alt")}+${K("K")}). Cuidado com fotos grandes demais: se acabar o espaço, o app avisa.</p>`],
["📌","Mural",`<p>Um quadro livre para soltar ideias, imagens e links e arrumar do seu jeito.</p>
<ul><li><b>+ Nota:</b> cria um post-it na cor escolhida (5 cores na barra de cima) e já abre para você escrever. Clique na nota para editar o texto.</li><li><b>+ Imagem:</b> escolha um ou vários arquivos. O app os reduz antes de guardar.</li><li><b>+ Link:</b> informe o endereço (o https:// é completado se faltar) e, se quiser, um título. O card abre o site em outra aba do navegador.</li><li><b>Mover:</b> arraste qualquer item pelo quadro; clique na nota para escrever. Cada item nasce com uma leve inclinação.</li><li><b>Apagar:</b> o × no canto do item.</li></ul>
<p>O quadro rola para os lados e para baixo, então cabe bastante coisa. Tudo é salvo sozinho no seu .odisk e o Mural também entra na busca do sistema (${K("Alt")}+${K("K")}). Imagens grandes pesam no espaço de armazenamento.</p>`],
["✅","Tá Feito",`<p>Uma agenda anti-caos: pendências por dia, alarmes, timer, listas e prancheta. O app também tem seu próprio manual: aperte ${K("F1")} ou o botão <b>?</b>.</p>
<ul><li class="warn"><b>Importante sobre alarmes:</b> no navegador (no OnlineDesktop), os alarmes só tocam com a aba do Tá Feito aberta (pode minimizar, mas ela precisa estar rodando) e com as notificações permitidas. Se o PC dormir ou o navegador fechar, nada toca. Para alarmes de verdade, use a versão de Windows do Tá Feito, que fica em segundo plano e abre com o Windows.</li></ul>
<h4>Abas</h4>
<ul><li><b>🗓️ Agenda:</b> clique num dia para ver e criar pendências (com cor, se quiser). Clique numa pendência para marcar como feita, editar, apagar ou abrir a prancheta dela.</li><li><b>⏳ Timer:</b> horas, minutos e segundos, atalhos (1, 5, 10, 25 🍅, 45 min e 1 h), nome e jeito de avisar; pausa, continua e zera.</li><li><b>🧰 Listas:</b> checklists e listas de compras (com quantidade), quantas quiser, mais notas rápidas. “Limpar marcados” tira o que já foi feito.</li></ul>
<h4>Alarmes (⏰ Novo alarme)</h4>
<ul><li>Mensagem, dia, hora e repetição: só uma vez, todo dia, dias úteis ou toda semana.</li><li><b>Modo:</b> <b>Discreto</b> (só uma notificação), <b>Normal</b> (pop-up no canto com som) ou <b>Intrusivo</b> (tela cheia; para dispensar, digite ACORDEI à mão, ou use a soneca de 5 minutos).</li><li>Som (bip, sininho, arcade ou sirene), papel de parede do alarme (incluindo um arquivo seu) e <b>Testar</b> antes de salvar.</li></ul>
<h4>Prancheta</h4>
<p>Cada pendência tem a sua: notas, post-its, checklists, títulos, contadores, gráficos, links e imagens. Arraste pelo cabeçalho, redimensione pelo canto, 🎨 troca a cor, ✕ fecha. Duplo clique no fundo cria um post-it.</p>
<h4>Visual e dados</h4>
<ul><li><b>🎨 Skins:</b> Sunset, Moonlight, Graphite, Elegant, Pixel, Cartoon e Deep Space, cada uma em versão clara e escura (☀️/🌙 no topo, ou Auto).</li><li><b>💾 Dados:</b> backup completo (.json) e restauração, além de exportar e importar agenda <b>.ics</b> (Google Agenda, Outlook, Apple). Dia inteiro vira pendência; evento com horário vira alarme; reimportar não duplica.</li><li>Clique no nome do app para renomeá-lo. ${K("Enter")} adiciona itens.</li></ul>
<p><b>Onde fica:</b> tudo no seu .odisk. A busca do sistema (${K("Alt")}+${K("K")}) acha suas pendências.</p>`],
["🏝️","Ilha de Repouso",`<p>Um passeio calmo em 3D com a Lyra por uma ilha e outras ilhas. Não há pontuação nem punição: é para andar, olhar, pescar, ouvir e colecionar. Usa o 3D do navegador (WebGL); se não abrir, ative a aceleração por hardware. Ao entrar, o canto da tela mostra uma dica dos controles.</p>
<h4>Controles</h4>
<ul><li>${K("W")}${K("A")}${K("S")}${K("D")} andam; arraste com o mouse para girar a câmera; roda do mouse dá zoom; ${K("Shift")} corre; ${K("Espaço")} pula (segure no ar para planar).</li><li>${K("E")} age no que estiver perto (a dica aparece na tela): sentar nos bancos, pescar, tocar pedras que cantam, observar criaturas, cuidar do jardim, subir ao farol ou pegar o barco na doca. ${K("Q")} acena e ${K("R")} gira.</li><li>${K("C")} guarda-roupa · ${K("T")} hora do dia · ${K("N")} acelera o tempo · ${K("B")} livro · ${K("M")} compositor · ${K("L")} soltar lanterna · ${K("K")} constelações · ${K("V")} construir. ${K("Esc")} fecha painéis e, sem painel aberto, volta à lista de jogos.</li><li>No celular: toque na metade esquerda para andar, arraste para girar a câmera e use os botões pular, gesto e sentar.</li></ul>
<h4>O que fazer</h4>
<ul><li><b>Presentes brilhantes:</b> 17 espalhados pelas ilhas (dois só aparecem à noite). Dão roupas e enfeites (cabeça, rosto, costas, pescoço, saia e decoração da ilha), que você veste no <b>Guarda-roupa</b>; cinco liberam <b>efeitos para o sistema inteiro</b>, que aparecem na Coleção.</li><li><b>Barco:</b> na doca, ${K("E")} abre a lista de destinos: ilhas das árvores, de neve, dunas, cristais, cachoeiras, farol, vila flutuante e uma gruta submarina.</li><li><b>Livro:</b> catálogo de peixes, flores, criaturas, constelações e sons que você descobre.</li><li><b>Compositor:</b> junte os sons descobertos numa melodia; caixas de música que você construir (${K("V")}) a tocam. <b>Lanternas</b> de música sobem pelo céu.</li><li><b>Hora do dia:</b> ciclo, dia, noite, sempre dia ou sempre noite. O botão <b>Qualidade</b> alterna automático e níveis fixos.</li></ul>
<p><b>Onde fica:</b> presentes, roupas, livro, melodia e construções ficam no seu .odisk.</p>`],
["🪐","Órbita",`<p>Um metroidvania (aventura de plataforma com salas conectadas) procedural: a estação Órbita é reorganizada a cada nova jogatina. Você explora setores, enfrenta inimigos e chefes e chega ao centro, seguindo a luz dourada. Jogo de teclado (ou clique/toque no menu).</p>
<h4>Controles</h4>
<ul><li>${K("←")} ${K("→")} ou ${K("A")} ${K("D")}: mover. ${K("Espaço")}, ${K("W")}, ${K("Z")} ou ${K("↑")}: pular (e pular na parede).</li><li>${K("Shift")} ou ${K("X")}: dash (impulso rápido; recarrega ao tocar o chão ou a parede).</li><li>${K("J")} ou clique: atacar (segure para repetir). ${K("E")}: interagir (baús, armas, pontos de reimpressão, portas, livro). ${K("Esc")}: pausa.</li></ul>
<h4>Menu e pausa</h4>
<ul><li><b>Jogar</b>, <b>Coleção</b> e <b>Configurações</b> (volume de efeitos e de música; dentro do OnlineDesktop a música começa desligada), mais <b>Voltar aos Jogos</b>.</li><li>Na pausa: voltar ao último checkpoint, voltar à sala inicial, <b>Recriar jogatina</b> (nova estação) ou voltar ao menu.</li></ul>
<h4>No jogo</h4>
<ul><li><b>Vida:</b> você começa com 5 e cada Coração de Órbita sobe o máximo, até 10 (isso é salvo). Ao cair você renasce no último ponto de reimpressão.</li><li><b>Armas:</b> corpo a corpo e à distância, achadas em baús e pedestais; ao pegar uma, você a equipa. Há armas raras, algumas com efeitos próprios.</li><li><b>Chefes:</b> Guardião Rubro, Olho da Órbita e Ceifador de Ecos.</li><li><b>Livro (na sala inicial):</b> controles, registro de bordo e a <b>semente</b>: 10 letras (o padrão dos blocos) e um número de 10 a 150 (quantos setores). A mesma semente gera a mesma estação. <b>Aplicar</b> ou <b>Sortear</b>.</li><li><b>Coleção:</b> skins do personagem, skins do mundo e armas secretas. O prêmio no fim da estação é um Coração de Órbita; com a vida já no máximo, vira um item novo da Coleção (as armas secretas depois passam a aparecer, raramente, entre as armas achadas). Selecione para equipar; itens ainda trancados aparecem como “???”.</li></ul>
<p><b>Onde fica:</b> vida máxima, desbloqueios, skin escolhida e volume ficam no seu .odisk.</p>`],
["🛡️","Neon Breach",`<p>Infiltração tática vista de cima, com clima cyberpunk: hackeie, desvie dos guardas e fuja sem disparar o alarme. São 17 missões em 6 níveis de dificuldade.</p>
<h4>Escolher a missão</h4>
<ul><li>As abas <b>Invasão</b> (hackear terminais e chegar à extração) e <b>Resgate</b> (achar a pessoa, abrir o caminho e escoltá-la até a saída).</li><li>A escada de níveis: Básico, Normal, Difícil, Hacker, God e 404. Mais difícil significa rastreamento mais rápido, guardas mais atentos e hacks mais longos e apertados. Cada cartão mostra terminais, portas, guardas, câmeras e seu melhor resultado.</li><li>Botões: <b>?</b> (como jogar), efeitos e trilha sonora liga/desliga, <b>← Jogos</b>.</li></ul>
<h4>Controles</h4>
<ul><li>${K("W")}${K("A")}${K("S")}${K("D")} ou setas: mover. ${K("Shift")}: andar agachado (o rastreamento sobe pela metade). ${K("E")}, ${K("Espaço")} ou ${K("Enter")}: hackear o terminal ou a porta mais próxima. ${K("Esc")} ou ${K("P")}: pausar. No celular há botões na tela.</li><li><b>O hack:</b> aperte as setas na ordem mostrada antes de o tempo acabar. Errou, recomeça (nos níveis altos também custa tempo). O mundo não para.</li></ul>
<h4>Regras</h4>
<ul><li>Os cones amarelos são a visão de guardas e câmeras. Ficar neles enche a barra de <b>Rastreamento</b>; cheia, dispara o alarme (ICE) e há um lockdown para você chegar à extração. Guarda que encosta em você captura.</li><li><b>Ranks:</b> S (Fantasma: sem alarme e quase sem rastreamento, sem hack errado), A (Sombra: sem alarme), B (Ruído: terminou com alarme) e F (Flatline: falhou). O melhor rank e tempo de cada missão ficam salvos no seu .odisk.</li><li><b>Recompensas:</b> terminar missões libera efeitos para a Coleção (confete, ondas ao toque, chuva neon, brilho pulsante para rank S).</li></ul>`],
["🕹️","Mini-jogos",`<p>Três partidas rápidas, cada uma com recorde próprio. No menu, clique no jogo e use <b>← Voltar</b> para sair dele.</p>
<ul><li><b>🃏 Memória:</b> 16 cartas, 8 pares. Vire duas por jogada e ache todos os pares com o mínimo de jogadas. O recorde é o menor número de jogadas.</li><li><b>⚡ Reflexo:</b> clique para começar, espere a tela ficar verde e clique o mais rápido possível. Clicar antes da hora zera a rodada. O recorde é o menor tempo em milissegundos.</li><li><b>🎵 Ritmo:</b> notas caem em 4 pistas; toque cada uma na linha com as teclas ${K("D")} ${K("F")} ${K("J")} ${K("K")} (ou clicando nos botões). A partida dura 45 segundos e acelera aos poucos. Acertos seguidos formam um <b>combo</b> que aumenta os pontos; errar ou deixar passar zera o combo. O recorde é a maior pontuação.</li></ul>
<p>No alto aparece quantas partidas você já completou. Os recordes ficam no seu .odisk.</p>`],
["💬","WhatsApp",`<p>O WhatsApp Web (o site oficial) aberto aqui dentro, numa aba do OnlineDesktop. Você conversa normalmente, sem sair do sistema. Como o WhatsApp proíbe que outros sites o abram dentro deles, é preciso instalar uma <b>extensão</b> no Chrome ou Edge. É um passo só, e ela é a única parte que depende do seu navegador. <i>No aplicativo de desktop (seção “Aplicativo de desktop”) nada disso é necessário.</i></p>
<h4>Instalar a extensão (uma vez só)</h4>
<ol><li>Clique em <b>Baixar a extensão</b> (abaixo, ou no cartão que aparece quando você abre o app sem ela) e <b>extraia</b> o .zip numa pasta que você não vá apagar.</li>
<li>No Chrome abra <code>chrome://extensions</code> (no Edge, <code>edge://extensions</code>) e ligue o <b>Modo do desenvolvedor</b>, no canto superior direito.</li>
<li>Clique em <b>Carregar sem compactação</b> e escolha a pasta extraída (a que tem o arquivo manifest.json).</li>
<li>Com a aba do OnlineDesktop aberta, clique no ícone da extensão (se não aparecer, clique no quebra-cabeça e fixe) e em <b>“Este site é o meu OnlineDesktop”</b>.</li>
<li>Recarregue o OnlineDesktop com ${K("Ctrl")}+${K("F5")}, abra o app <b>WhatsApp</b> e leia o QR code pelo celular (WhatsApp › Aparelhos conectados).</li></ol>
<p><a class="btn pri" href="extension/od-embed-extensao.zip" download="od-embed-extensao.zip">⬇ Baixar a extensão (.zip)</a></p>
<h4>Como funciona e é seguro?</h4>
<ul><li>A extensão faz uma coisa: quando <b>o seu OnlineDesktop</b> pede a página do WhatsApp dentro de um quadro, ela tira os avisos de “não me abra em quadro” e ajusta alguns cabeçalhos do pedido. Em qualquer outro site, ou numa aba normal do WhatsApp, ela não faz nada.</li>
<li>Ela <b>não lê</b> suas conversas, não guarda nada do WhatsApp e não acessa outros sites. O código é pequeno e está na pasta da extensão (bg.js), você pode ler.</li>
<li>O WhatsApp aberto aqui é o <b>site oficial</b>, sem automação. Suas mensagens passam direto entre você e o WhatsApp.</li></ul>
<h4>Dicas e problemas</h4>
<ul><li><b>Mostrou um cartão pedindo a extensão:</b> o OnlineDesktop não a encontrou. Instale, ou use “Já instalei, tentar de novo”. Se você sabe que ela está instalada, “Abrir assim mesmo”.</li>
<li><b>Página de erro do WhatsApp (“Sorry, something went wrong”):</b> a extensão está instalada mas ainda não foi liberada para este endereço. Repita o passo 4 com a aba do OnlineDesktop aberta e recarregue com ${K("Ctrl")}+${K("F5")}. Se atualizou a extensão, clique no botão de recarregar dela em chrome://extensions.</li>
<li><b>Pediu o QR code de novo:</b> o navegador guarda o login do WhatsApp separado para cada site. Se você limpar os dados do navegador, ou ele estiver bloqueando dados de terceiros, é preciso ler o QR de novo.</li>
<li><b>Notificações e chamadas:</b> o app permite microfone e câmera (o navegador pergunta). Notificações do WhatsApp só chegam enquanto a aba estiver aberta; o sino do OnlineDesktop não recebe as do WhatsApp.</li>
<li><b>Firefox e derivados:</b> ainda não há versão da extensão. Use Chrome ou Edge, ou abra o WhatsApp numa janela do navegador (botão no cartão).</li>
<li>Não quer o app? Desligue em <b>Gerenciar apps</b>.</li></ul>`],
["🧰","Gerenciar apps",`<p>Mostra todos os apps do sistema e os seus links, e deixa você escolher o que aparece. Fica em <b>Configurações › Gerenciar apps</b> (o botão <b>Configurações</b>, no topo), na busca (${K("Alt")}+${K("K")}, digite “gerenciar”) e no botão <b>Gerenciar</b> dos seus apps por link, no Início.</p>
<ul><li><b>Apps do sistema:</b> cada um tem um interruptor. <b>Desligado</b>, o app some por completo: sai da barra lateral, do Início, da busca e do terminal, a aba dele é fechada e ele para de mandar avisos. Os dados dele continuam guardados.</li>
<li><b>Ligar de novo:</b> basta ligar o interruptor no mesmo menu. Tudo volta como estava. Há também <b>Ligar todos</b>.</li>
<li><b>Seus links:</b> cada app que você criou por link tem <b>Editar</b> e <b>Remover</b>. Remover apaga o link (não há como desfazer; é só criar de novo) e o app some do sistema.</li>
<li><b>Adicionar link:</b> abre o mesmo formulário do Início para colocar um novo site como app.</li>
<li>A escolha é guardada no seu disco .odisk, então vale em qualquer computador onde você o abrir.</li>
<li>Apps desligados continuam no sistema; o que sai é só a presença deles. Ao desligar o Rádio, a música para.</li></ul>`],
["🎛️","Sistema: volume, rede e energia",`<p>No <b>aplicativo de desktop</b> e no <b>OnlineDesktop OS</b> aparece um botão novo na barra de cima, com os ícones de <b>rede</b>, <b>som</b> e <b>bateria</b>. Ele abre a <b>Central do sistema</b>.</p>
<h4>Central do sistema (clique rápido)</h4>
<ul><li><b>Volume</b> e <b>brilho</b> com barras; o alto-falante silencia.</li>
<li><b>Wi-Fi</b> e <b>Bluetooth</b>: toque no bloco para ligar ou desligar; a setinha <b>›</b> abre os detalhes.</li>
<li><b>Bateria</b> com a porcentagem e o tempo que falta, e os botões <b>Bloquear</b>, <b>Suspender</b>, <b>Reiniciar</b> e <b>Desligar</b>.</li></ul>
<h4>Ajustes do sistema (a engrenagem, ou Configurações › Sistema)</h4>
<ul><li><b>Som:</b> volume e saída de áudio (alto-falante, fone, HDMI).</li>
<li><b>Rede:</b> redes Wi-Fi por perto, conectar (pede a senha se for protegida), desconectar e esquecer. Rede por cabo aparece como conectada.</li>
<li><b>Bluetooth:</b> procurar aparelhos, parear, conectar e esquecer. Aparelhos que pedem um código de confirmação no pareamento ainda não são aceitos.</li>
<li><b>Energia:</b> bateria e os botões de energia. Desligar e reiniciar pedem <b>um segundo toque para confirmar</b> e o OD <b>salva o seu disco antes</b>.</li>
<li><b>Teclado</b> (layout), <b>Data e hora</b> (fuso horário) e <b>Sobre</b> (versão, memória, disco).</li></ul>
<p><b>Cuidados:</b> o que o computador não tem não aparece (um PC sem Wi-Fi não mostra Wi-Fi, uma máquina virtual não mostra brilho). Desligar, reiniciar e suspender só funcionam no <b>OnlineDesktop OS</b>: no app comum ficam desativados para não desligar o seu computador sem querer. No Windows, por enquanto, só a bateria aparece. No navegador comum nada disso existe.</p>`],
["🪟","Menu Iniciar (tecla Meta)",`<p>Toque na tecla <b>Meta</b> (a do logotipo do Windows, ou <b>Super</b> no Linux) para abrir o <b>menu Iniciar</b> do OnlineDesktop. Toque de novo, aperte <b>Esc</b> ou clique fora para fechar. Também abre com um clique no <b>logo</b> do OD (canto de cima da barra lateral) ou com <b>Alt + M</b>.</p>
<ul><li><b>Sua foto e nome</b> ficam no topo: clique neles para abrir a edição do <b>perfil</b> (foto, nome, moldura).</li>
<li>Ao lado, os botões <b>Configurações</b>, <b>Bloquear</b> e <b>Energia</b> (Bloquear, Sair e, no OnlineDesktop OS, Suspender, Reiniciar e Desligar, com segundo toque para confirmar).</li>
<li><b>Busca:</b> comece a digitar e o menu filtra apps e ações. As setas escolhem e o <b>Enter</b> abre.</li>
<li><b>Fixados</b> (as estrelas ★ dos apps), <b>Abertos agora</b> e <b>Todos os apps</b> por grupo. Passe o mouse num app para fixar ou desafixar.</li>
<li>Na lateral: atalhos para Início, Arquivos, Configurações, Central do sistema, seu disco, Coleção, Claro/escuro, Tela cheia e Manual, e o resumo de Wi-Fi, som e bateria.</li></ul>
<p><b>No Windows:</b> a tecla Meta também abre o menu Iniciar do próprio Windows, que fica por cima. Use o clique no logo ou <b>Alt + M</b>. No OnlineDesktop OS a tecla Meta abre só o menu do OD.</p>`],
["💻","Modo sistema: primeiro boot, arquivos e levar seus dados",`<p>No <b>OnlineDesktop OS</b> (a distro) o OD é o próprio sistema. Isto muda em três pontos:</p>
<h4>Primeiro boot e entrada</h4>
<ul><li>Na primeira vez aparece o <b>assistente</b>: idioma, fuso horário e teclado, e depois o seu <b>usuário</b> (nome, avatar e senha).</li>
<li>Nas próximas vezes a tela de entrada pede <b>só a senha</b>. A senha destranca o arquivo do sistema (perfil, ajustes e dados dos apps), criptografado de verdade.</li>
<li>O sistema <b>salva sozinho</b> no disco do computador. Esqueceu a senha? Ela não pode ser recuperada, mas “Esqueci a senha” deixa <b>apagar só os dados do sistema do OD</b> e criar um usuário novo: seus arquivos em disco <b>não são apagados</b> e uma cópia do sistema antigo fica guardada.</li></ul>
<h4>Arquivos reais</h4>
<ul><li>O app <b>Arquivos</b> mostra as pastas e arquivos <b>de verdade</b> do computador (Documentos, Imagens, Músicas…). O que você cria, renomeia ou move ali já é feito no disco, e o que mudar por fora aparece sozinho.</li>
<li><b>Excluir</b> manda para a <b>Lixeira</b> (dá para restaurar). Botão direito num arquivo: <b>Abrir com o sistema</b>. Arquivos que começam com ponto ficam escondidos e atalhos (links) para fora da sua pasta são ignorados, por segurança.</li></ul>
<h4>Levar seus dados</h4>
<ul><li><b>Seu disco › Exportar tudo (.odisk):</b> junta o sistema e seus arquivos (até 1 GB) em um único .odisk protegido por uma senha que você escolhe, salvo na pasta <b>Exportados</b>.</li>
<li><b>Seu disco › Importar de um .odisk:</b> traz um .odisk da versão web ou de outro computador. Você escolhe copiar os arquivos (para <b>Importados</b>) e/ou os dados do sistema (perfil, ajustes, apps), que substituem os atuais.</li></ul>`],
["🔐","Permissões dos apps",`<p>No <b>aplicativo de desktop</b> e no <b>OnlineDesktop OS</b>, quando um app ou site pede <b>câmera, microfone, localização, notificações, compartilhar a tela</b> e similares, o OD <b>pergunta com o nome do app</b>.</p>
<ul><li>Marque <b>Lembrar minha escolha</b> para não perguntar de novo.</li>
<li>Em <b>Configurações › Permissões dos apps</b> você vê tudo o que permitiu ou negou e pode <b>remover</b> qualquer resposta, ou esquecer todas.</li>
<li>Cada app tem as suas: permitir no Foco não permite no Diário.</li></ul>`],
["⬆️","Atualizações seguras",`<p>No <b>aplicativo de desktop</b> e no <b>OnlineDesktop OS</b>, <b>Configurações › Atualizações</b> atualiza o OD sem baixar o app inteiro de novo.</p>
<ul><li>Informe o <b>endereço do site</b> onde você publica o OD (ex.: seu GitHub Pages) e toque em <b>Procurar atualização</b>.</li>
<li>O OD baixa <b>só o que mudou</b> e <b>confere cada arquivo</b> contra uma lista (o arquivo <code>update-manifest.json</code>, que vai junto na atualização). Se algo não bater, <b>nada é instalado</b>.</li>
<li>Depois você toca em <b>Reiniciar e instalar</b>. A versão nova precisa iniciar sem erros; se não conseguir, o OD <b>volta sozinho para a anterior</b> e avisa. Também dá para <b>Voltar para a versão anterior</b> quando quiser.</li>
<li>Endereços só <b>https</b> (ou localhost). Atualizações mudam o OD em si; o programa do app (Electron) muda raramente e é baixado à parte.</li></ul>`],
["📊","Gerenciador de tarefas",`<p>No <b>OnlineDesktop OS</b>, abra com <b>Ctrl + Shift + Esc</b>, pelo menu Iniciar (busque "tarefas") ou pelo atalho <b>Ctrl + Shift + Esc</b> do sistema, mesmo com um programa na frente.</p>
<ul><li><b>Resumo no topo:</b> CPU, memória, troca (swap), carga e tempo ligado, atualizados a cada 1,5 s.</li>
<li><b>Aplicativos:</b> o próprio OD, os apps web abertos e cada programa nativo, com CPU, memória e threads somados. <b>Ir para</b> abre a aba dele.</li>
<li><b>Processos:</b> todos os processos reais (por padrão só os seus). Filtre por nome ou PID, clique no título da coluna para ordenar. <b>Pausar</b> congela o processo e <b>Continuar</b> solta.</li>
<li><b>Desempenho:</b> gráficos de CPU e memória do último 1 min e meio, e os 6 que mais consomem.</li></ul>
<h4>Encerrar e Forçar (como no Linux)</h4>
<ul><li><b>Encerrar</b> manda um pedido educado (SIGTERM) ao processo e a tudo que ele abriu. Programas saudáveis fecham sozinhos.</li>
<li><b>Forçar</b> (pede um segundo toque) <b>congela a árvore inteira</b> (SIGSTOP) e depois <b>mata todos de uma vez</b> (SIGKILL), que o programa não consegue ignorar. Como o pai é congelado antes, nada renasce. Não depende do programa responder.</li>
<li><b>Protegidos</b> (o OD recusa, com o motivo): o processo 1, threads do kernel, o próprio OD e quem o iniciou, e processos críticos do sistema (systemd, sway, NetworkManager…), porque derrubariam a sessão.</li>
<li><b>Zumbi:</b> já está morto e só falta o pai "recolher". Não adianta matar; encerre o pai (o OD diz qual é).</li>
<li><b>Estado "esperando disco" (D):</b> preso no kernel, geralmente disco ou rede travados. Nem o SIGKILL sai até o kernel liberar.</li></ul>
<p>Só funciona no OnlineDesktop OS. Quando você mata um programa nativo, a aba dele avisa que foi fechado e oferece "Abrir de novo".</p>`],
["🧩","Programas do sistema dentro das abas",`<p>No <b>OnlineDesktop OS</b>, os programas instalados no computador (Blender, navegador, jogos…) aparecem no <b>menu Iniciar</b> e na <b>Início</b>, na seção <b>Programas do sistema</b>. Clique para abrir.</p>
<ul><li>O programa abre <b>sempre em uma aba nova</b> do OD, ocupando exatamente a área da aba.</li>
<li>Ele <b>não sai da aba</b>: não dá para arrastar, soltar, minimizar nem redimensionar a janela dele. A única mudança de tamanho é a <b>tela cheia</b>: botão <b>Imersão</b> ou <b>Super + F</b> (o mesmo atalho sai da tela cheia).</li>
<li>Janelas extras do programa (avisos, escolher arquivo) aparecem <b>centralizadas dentro da mesma aba</b>.</li>
<li>Se o programa fechar ou travar, a aba avisa e oferece <b>Abrir de novo</b>. Fechar a aba encerra o programa.</li>
<li>Qualquer janela que apareça sem o OD ter aberto vira uma <b>aba nova</b> automaticamente: nada fica solto na tela.</li>
<li>Quando o OD mostra um menu ou uma janela por cima (menu Iniciar, Configurações), o programa some por um instante para o menu aparecer, e volta ao fechar.</li></ul>
<h4>Atalhos que funcionam com o programa na frente</h4>
<ul><li><b>Super + Espaço</b> ou <b>Alt + M</b>: menu Iniciar. <b>Super + H</b>: Início. <b>Super + Tab</b> (e Shift): próxima/anterior aba. <b>Super + Q</b>: fecha a aba. <b>Super + F</b>: tela cheia.</li></ul>
<p>Só funciona no OnlineDesktop OS. No app comum, os programas continuam abrindo na janela deles.</p>`],
["🎮","Programas do computador",`<p>No <b>aplicativo de desktop</b> você pode colocar <b>Blender, jogos ou qualquer programa</b> do computador como um app do OnlineDesktop.</p>
<ol><li>Abra <b>Configurações › Gerenciar apps</b> e, em <b>Programas do computador</b>, clique em <b>+ Adicionar programa</b>.</li>
<li>Escolha o arquivo (<code>blender.exe</code>, o <code>.exe</code> do jogo, um atalho…). O OnlineDesktop usa o <b>ícone real</b> do programa.</li>
<li>Pronto: ele aparece na barra lateral e na tela inicial. Um clique <b>abre o programa</b>.</li></ol>
<p><b>Como funciona de verdade:</b> o programa abre na <b>janela dele</b>, ao lado do OnlineDesktop (não dentro de uma aba). Isso é de propósito: programas pesados, como Blender e jogos 3D, usam a placa de vídeo direto, e encaixá-los à força dentro de outra janela os deixaria lentos ou quebrados. O OnlineDesktop mostra um <b>pontinho verde</b> enquanto o programa está aberto e deixa <b>fechar</b> em Tarefas.</p>
<p><b>Segurança:</b> só abrem os arquivos que <b>você escolheu</b> na janela de arquivos do sistema. Nenhuma página ou app consegue mandar abrir outro programa.</p>
<p>Jogos feitos para navegador (HTML5, WebGL, Godot web…) não precisam disso: adicione como <b>app por link</b> e eles abrem dentro de uma aba.</p>`],
["🖥️","Aplicativo de desktop",`<p>O OnlineDesktop também existe como <b>aplicativo</b> para Windows e Linux. Ele é o mesmo OnlineDesktop, mas dentro de uma janela própria, sem as travas do navegador.</p>
<h4>O que muda no aplicativo</h4>
<ul><li><b>Qualquer site abre dentro dos apps</b>, mesmo os que recusam (Google, YouTube, GitHub, redes sociais…). Os seus apps por link abrem sempre em quadro.</li>
<li><b>WhatsApp sem extensão:</b> o app cuida de tudo. O aviso da extensão nunca aparece.</li>
<li><b>Ressonância:</b> no Windows, a fonte “Tela/Aba” captura o <b>som do computador inteiro</b>, sem a barra “Compartilhando…”.</li>
<li><b>Tela cheia</b> com ${K("F11")}, <b>notificações do sistema</b> (os avisos do sino aparecem mesmo com o app em segundo plano) e <b>abrir junto com o computador</b>, em Configurações › Aplicativo de desktop.</li>
<li>O app guarda o tamanho e a posição da janela, e só abre uma cópia por vez.</li></ul>
<h4>Instalar</h4>
<ol><li>Baixe o pacote do seu sistema (<code>OnlineDesktop-win-x64.zip</code> para Windows, <code>OnlineDesktop-linux-x64.zip</code> para Linux) e extraia numa pasta.</li>
<li><b>Windows:</b> abra <code>OnlineDesktop.exe</code>. Se o Windows mostrar “O Windows protegeu o computador”, clique em <b>Mais informações › Executar assim mesmo</b> (o app ainda não tem assinatura digital paga). <b>Linux:</b> abra o arquivo <code>OnlineDesktop</code> da pasta.</li>
<li>Crie ou abra o seu disco .odisk como de costume.</li></ol>
<h4>Atualizar</h4>
<ul><li>O app traz uma <b>cópia do OnlineDesktop</b> e funciona sem internet. Para atualizar, baixe o pacote novo e substitua a pasta (o seu .odisk não é afetado).</li>
<li>Se preferir que ele se atualize sozinho, crie o arquivo <code>od-desktop.json</code> na pasta de dados do app com <code>{"url":"https://SEU-ENDERECO"}</code>: ele passa a abrir o seu OnlineDesktop publicado na internet.</li></ul>
<h4>Limites (sinceridade)</h4>
<ul><li><b>Serviços com proteção de cópia</b> (Netflix, Spotify Web, Disney+) podem não tocar: o app não inclui a tecnologia Widevine.</li>
<li><b>Login do Google</b> pode recusar navegadores embutidos. Se acontecer, use o botão de abrir no navegador.</li>
<li><b>Localização:</b> o app não tem o serviço de localização do Google; o Postais usa a aproximação pela internet ou a cidade que você escolher.</li>
<li><b>Só Windows e Linux</b> por enquanto. Cuidado com quais sites você abre: dentro do app eles têm menos barreiras que no navegador.</li></ul>`],
["🌌","Nebulosa Workspace",`<p>Programas gratuitos que funcionam no navegador, abertos aqui dentro: o site <b>nebulosaworkspace.com.br</b> abre na própria aba do OnlineDesktop, sem sair do sistema.</p>
<ul><li>É um site externo, então precisa de internet. O que ele guarda (e como) é decidido pelo próprio site.</li><li>O OnlineDesktop libera para ele tela cheia, áudio, área de transferência, microfone e câmera, para os programas que usam esses recursos (o navegador ainda pede sua permissão).</li><li>Se algo não carregar dentro da aba, tente recarregar a aba ou usar o botão de abrir em janela própria da barra da aba.</li></ul>`]
],
"en":[
["🎞️","Anime Atlas",`<p>Your anime shelf: you log what you've watched, give scores, and the app turns that into a podium, tier list, stats and recaps. It needs internet to look up titles (it uses AniList).</p>
<h4>Adding</h4>
<ul><li><b>Add anime:</b> type the name, the app searches AniList and shows the best match. Confirm with <b>Yes, add</b> or use <b>No, see others</b>. Pick the status and score.</li><li>In the <b>⋯</b> menu: <b>Paste anime list</b> (one per line; you confirm or skip each one) and <b>Add manually</b>, for anything AniList doesn't have.</li></ul>
<h4>The shelf (Collection tab)</h4>
<ul><li>On top: anime watched, episodes, time watched, average score and queue size.</li><li>Search by title, genre or studio; filter by status (Completed, Watching, Paused, Dropped, Want to watch) or by collection; sort (recent, top score, podium order, A–Z, newest) and switch between <b>Grid</b> and <b>Gallery</b>.</li><li>Click a card to open its details: status, episodes (− / +), score from 1 to 10, favorite, start and end dates, notes, synopsis, cast, <b>collections</b> (your own tags) and the <b>seasons, movies and extras</b>, each with its own progress. There are also <b>Update from AniList</b>, <b>Share</b> (makes an image), <b>Edit info</b> and <b>Remove</b> (with confirmation).</li></ul>
<h4>Other tabs</h4>
<ul><li><b>Podium:</b> your anime in order; move them with the arrows or by dragging, or use <b>Reorder by score</b>. You can share it.</li><li><b>Tier list:</b> drag watched anime between the S, A, B, C and D rows; <b>Distribute the rest by score</b> does it for you. <b>Download image</b> saves the result.</li><li><b>Numbers:</b> genres, studios, your scores, release years and where you disagree with the internet's score.</li></ul>
<h4>Extras</h4>
<ul><li><b>Dice (What do I watch today?):</b> picks a title from your “Want to watch” queue (optionally the paused ones too).</li><li><b>Bell:</b> once a day it checks whether new episodes, seasons or movies came out for your anime; you can also use <b>Check for news</b>.</li><li><b>Recaps:</b> one per month (on the 30th or the last day) and one per year (December 31), counting what you marked Completed by the “Finished” date. They play like stories with music: ${K("←")} ${K("→")} navigate, ${K("Space")} pauses, ${K("F")} goes full screen; you can download the image.</li><li><b>Viewer classes:</b> every month you awaken one of 10 classes (Marathoner, Zen, Iyashikei, Critic…), worked out from what you finished.</li><li>In the ⋯ menu: English/Portuguese titles, light/dark theme and <b>Export/Import backup (.json)</b>.</li></ul>
<p><b>Where it's saved:</b> everything goes into your .odisk. Make backups once in a while from the app menu or from the system.</p>`],
["🎬","Cine Atlas",`<p>The movie and series shelf: the same spirit as Anime Atlas, in a simpler version. It works offline; only searching the databases needs internet.</p>
<h4>How to use</h4>
<ul><li><b>+ Add:</b> fill in title, type (movie or series), year, status (<b>Watchlist</b>, <b>Watching</b>, <b>Watched</b>), score from 0 to 10 (half points allowed), cover and notes. The cover can be an image link or a file of yours. With no cover, the app makes one with colors and an icon.</li><li><b>🔎 Search:</b> looks in the databases and fills everything in for you. With no key it uses TVmaze (series) and IMDb (movies and series). In <b>⚙ Sources</b> you can paste a free <b>TMDB</b> key (themoviedb.org → Settings → API): results then come in your language, with synopsis, cast and a “Trending this week” list. Pick a result and confirm in the form. If the title is already on your shelf, the app opens the existing one.</li><li>Click a poster to edit or delete it.</li></ul>
<h4>The shelf</h4>
<ul><li>On top: titles, watched, average score and how many perfect 10s you gave.</li><li>With at least 3 scored titles, <b>Your podium</b> (🥇🥈🥉) appears.</li><li>Search by title, filter by type and status, and sort by recent, top score or A–Z.</li></ul>
<p><b>Where it's saved:</b> the shelf and the TMDB key are stored only in your .odisk. The system search (${K("Alt")}+${K("K")}) also finds your titles.</p>`],
["🎯","Focus",`<p>A pomodoro timer (focus blocks with short breaks) with a time ring, background sounds and history.</p>
<ul><li><b>Focus / Break:</b> switch with the buttons at the top. The ring shows how much is left, and the time also appears in the tab title.</li><li><b>Presets:</b> 25/5, 50/10 or 15/3 (minutes of focus / break). Changing the preset resets the clock.</li><li><b>Start, Pause and Reset:</b> the clock runs on real time, so it stays correct even if you switch tabs.</li><li><b>Background sound:</b> none, rain, brown noise or waves. They are generated on the spot, with no audio files, and only play once you choose one.</li><li><b>When it ends:</b> a little chime plays and a notice appears. When a focus block ends, the session is logged and the break starts; when the break ends, focus comes back (you press Start again).</li><li><b>Numbers:</b> minutes today, total sessions and the 6 latest sessions (it keeps up to 300).</li></ul>
<p><b>Tip:</b> only completed focus sessions count; pausing midway and resetting logs nothing. Data is saved in your .odisk.</p>`],
["📔","Captain's Log",`<p>A quick daily log, one page per date.</p>
<ul><li><b>Calendar:</b> change month with ‹ and ›. Click a day to open its page. Today is highlighted; days with a mood show the face, days with only text show a dot. Future days can't be written yet.</li><li><b>Mood:</b> pick one of 5 faces (from 😣 to 🤩). Click the same one again to clear it.</li><li><b>Text:</b> write freely; it saves by itself as you type (“Saved” appears).</li><li><b>Photo of the day:</b> 📷 attaches an image, which the app shrinks to save space.</li><li><b>Delete day:</b> removes the text, mood and photo for that date.</li></ul>
<h4>Numbers</h4>
<p>On top you'll find the <b>day streak</b> (🔥; it counts days with text or a mood and doesn't reset if you haven't written today yet), days written and total words. Below the calendar, a chart shows how often each mood appeared.</p>
<p><b>Where it's saved:</b> all in your .odisk. The Log shows up in system search (${K("Alt")}+${K("K")}). Be careful with very large photos: if storage runs out, the app warns you.</p>`],
["📌","Pinboard",`<p>A free-form board to drop ideas, images and links and arrange them your way.</p>
<ul><li><b>+ Note:</b> creates a sticky note in the chosen color (5 colors in the top bar) and opens it for writing. Click the note to edit its text.</li><li><b>+ Image:</b> pick one or several files. The app shrinks them before storing.</li><li><b>+ Link:</b> enter the address (https:// is added if missing) and, if you like, a title. The card opens the site in another browser tab.</li><li><b>Move:</b> drag any item around the board; click a note to write in it. Each item starts with a slight tilt.</li><li><b>Delete:</b> the × in the item's corner.</li></ul>
<p>The board scrolls sideways and down, so there is plenty of room. Everything saves by itself in your .odisk and the Pinboard also appears in system search (${K("Alt")}+${K("K")}). Large images take up storage space.</p>`],
["✅","Tá Feito",`<p>An anti-chaos planner: to-dos by day, alarms, timer, lists and a pinboard. The app has its own manual too: press ${K("F1")} or the <b>?</b> button.</p>
<ul><li class="warn"><b>Important about alarms:</b> in the browser (inside OnlineDesktop), alarms only ring while the Tá Feito tab is open (you can minimize it, but it has to be running) and with notifications allowed. If the PC sleeps or the browser closes, nothing rings. For real alarms, use the Windows version of Tá Feito, which stays in the background and starts with Windows.</li></ul>
<h4>Tabs</h4>
<ul><li><b>🗓️ Agenda:</b> click a day to see and create its to-dos (with a color, if you like). Click a to-do to mark it done, edit it, delete it or open its clipboard.</li><li><b>⏳ Timer:</b> hours, minutes and seconds, shortcuts (1, 5, 10, 25 🍅, 45 min and 1 h), a name and how to be notified; pause, resume and reset.</li><li><b>🧰 Lists:</b> checklists and shopping lists (with quantity), as many as you want, plus quick notes. “Clear checked” removes what's already done.</li></ul>
<h4>Alarms (⏰ New alarm)</h4>
<ul><li>Message, day, time and repeat: only once, every day, weekdays or every week.</li><li><b>Mode:</b> <b>Discreet</b> (just a notification), <b>Normal</b> (corner pop-up with sound) or <b>Intrusive</b> (full screen; to dismiss it, type ACORDEI by hand, or use the 5-minute snooze).</li><li>Sound (beep, little bell, arcade or siren), alarm wallpaper (including a file of yours) and <b>Test</b> before saving.</li></ul>
<h4>Clipboard</h4>
<p>Every to-do has its own: notes, sticky notes, checklists, titles, counters, charts, links and images. Drag by the header, resize from the corner, 🎨 changes the color, ✕ closes. Double-click the background to create a sticky note.</p>
<h4>Look and data</h4>
<ul><li><b>🎨 Skins:</b> Sunset, Moonlight, Graphite, Elegant, Pixel, Cartoon and Deep Space, each in light and dark versions (☀️/🌙 at the top, or Auto).</li><li><b>💾 Data:</b> full backup (.json) and restore, plus export and import of <b>.ics</b> calendars (Google Calendar, Outlook, Apple). All-day events become to-dos; timed events become alarms; re-importing doesn't duplicate.</li><li>Click the app name to rename it. ${K("Enter")} adds items.</li></ul>
<p><b>Where it's saved:</b> all in your .odisk. System search (${K("Alt")}+${K("K")}) finds your to-dos.</p>`],
["🏝️","Rest Island",`<p>A calm 3D stroll with Lyra across an island and other islands. There is no score and no punishment: it's for walking, looking around, fishing, listening and collecting. It uses the browser's 3D (WebGL); if it won't open, turn on hardware acceleration. When you enter, a hint with the controls shows in the corner.</p>
<h4>Controls</h4>
<ul><li>${K("W")}${K("A")}${K("S")}${K("D")} walk; drag with the mouse to turn the camera; mouse wheel zooms; ${K("Shift")} runs; ${K("Space")} jumps (hold in the air to glide).</li><li>${K("E")} acts on whatever is nearby (the hint shows on screen): sit on benches, fish, play singing stones, observe creatures, tend the garden, climb the lighthouse or take the boat at the dock. ${K("Q")} waves and ${K("R")} spins.</li><li>${K("C")} wardrobe · ${K("T")} time of day · ${K("N")} speed up time · ${K("B")} book · ${K("M")} composer · ${K("L")} release a lantern · ${K("K")} constellations · ${K("V")} build. ${K("Esc")} closes panels and, with none open, returns to the games list.</li><li>On a phone: touch the left half to walk, drag to turn the camera, and use the jump, gesture and sit buttons.</li></ul>
<h4>What to do</h4>
<ul><li><b>Shiny gifts:</b> 17 scattered across the islands (two only appear at night). They give clothes and decorations (head, face, back, neck, skirt and island decor), which you wear in the <b>Wardrobe</b>; five unlock <b>effects for the whole system</b>, which show up in the Collection.</li><li><b>Boat:</b> at the dock, ${K("E")} opens the destinations list: the islands of the ancient tree, snow, dunes, crystals, waterfalls, lighthouse, floating village and an underwater grotto.</li><li><b>Book:</b> a catalog of the fish, flowers, creatures, constellations and sounds you discover.</li><li><b>Composer:</b> arrange discovered sounds into a melody; music boxes you build (${K("V")}) play it. Music <b>lanterns</b> float up into the sky.</li><li><b>Time of day:</b> cycle, day, night, always day or always night. The <b>Quality</b> button switches between auto and fixed levels.</li></ul>
<p><b>Where it's saved:</b> gifts, clothes, book, melody and buildings are stored in your .odisk.</p>`],
["🪐","Órbita",`<p>A procedural metroidvania (a platform adventure with connected rooms): the Órbita station is rearranged on every new run. You explore sectors, fight enemies and bosses and reach the center, following the golden light. It's a keyboard game (or click/tap in the menu).</p>
<h4>Controls</h4>
<ul><li>${K("←")} ${K("→")} or ${K("A")} ${K("D")}: move. ${K("Space")}, ${K("W")}, ${K("Z")} or ${K("↑")}: jump (and wall jump).</li><li>${K("Shift")} or ${K("X")}: dash (a quick burst; it recharges when you touch the ground or a wall).</li><li>${K("J")} or click: attack (hold to repeat). ${K("E")}: interact (chests, weapons, reprint points, doors, the book). ${K("Esc")}: pause.</li></ul>
<h4>Menu and pause</h4>
<ul><li><b>Play</b>, <b>Collection</b> and <b>Settings</b> (effects and music volume; inside OnlineDesktop the music starts off), plus <b>Back to Games</b>.</li><li>On pause: return to the last checkpoint, return to the start room, <b>Recreate run</b> (a new station) or go back to the menu.</li></ul>
<h4>In the game</h4>
<ul><li><b>Health:</b> you start with 5 and each Órbita Heart raises the maximum, up to 10 (this is saved). When you fall you respawn at the last reprint point.</li><li><b>Weapons:</b> melee and ranged, found in chests and on pedestals; picking one up equips it. There are rare weapons, some with their own effects.</li><li><b>Bosses:</b> Guardião Rubro, Olho da Órbita and Ceifador de Ecos.</li><li><b>Book (in the start room):</b> controls, the ship's log and the <b>seed</b>: 10 letters (the block pattern) and a number from 10 to 150 (how many sectors). The same seed makes the same station. <b>Apply</b> or <b>Randomize</b>.</li><li><b>Collection:</b> character skins, world skins and secret weapons. The prize at the end of the station is an Órbita Heart; with health already at the maximum it becomes a new Collection item (secret weapons then start to show up, rarely, among the weapons you find). Select to equip; locked items show as “???”.</li></ul>
<p><b>Where it's saved:</b> max health, unlocks, chosen skin and volume are stored in your .odisk.</p>`],
["🛡️","Neon Breach",`<p>Top-down tactical infiltration with a cyberpunk mood: hack, dodge the guards and escape without tripping the alarm. There are 17 missions across 6 difficulty levels.</p>
<h4>Choosing a mission</h4>
<ul><li>The <b>Infiltration</b> tab (hack terminals and reach the extraction) and the <b>Rescue</b> tab (find the person, open the way and escort them to the exit).</li><li>The difficulty ladder: Basic, Normal, Hard, Hacker, God and 404. Harder means faster tracking, sharper guards and longer, tighter hacks. Each card shows terminals, doors, guards, cameras and your best result.</li><li>Buttons: <b>?</b> (how to play), effects and soundtrack on/off, <b>← Games</b>.</li></ul>
<h4>Controls</h4>
<ul><li>${K("W")}${K("A")}${K("S")}${K("D")} or arrows: move. ${K("Shift")}: sneak (tracking rises at half speed). ${K("E")}, ${K("Space")} or ${K("Enter")}: hack the nearest terminal or door. ${K("Esc")} or ${K("P")}: pause. On a phone there are on-screen buttons.</li><li><b>The hack:</b> press the arrows in the order shown before time runs out. A mistake restarts it (on high levels it also costs time). The world doesn't stop.</li></ul>
<h4>Rules</h4>
<ul><li>The yellow cones are what guards and cameras can see. Standing in them fills the <b>Tracking</b> bar; when full, the alarm (ICE) goes off and a lockdown timer starts for you to reach the extraction. A guard who touches you captures you.</li><li><b>Ranks:</b> S (Ghost: no alarm, barely any tracking, no failed hack), A (Shadow: no alarm), B (Noise: finished with the alarm on) and F (Flatline: failed). The best rank and time of each mission are saved in your .odisk.</li><li><b>Rewards:</b> finishing missions unlocks effects for the Collection (confetti, touch ripples, neon rain, and a pulsing glow for an S rank).</li></ul>`],
["🕹️","Mini-games",`<p>Three quick games, each with its own high score. On the menu, click a game and use <b>← Back</b> to leave it.</p>
<ul><li><b>🃏 Memory:</b> 16 cards, 8 pairs. Flip two per move and find all the pairs in as few moves as possible. The record is the lowest number of moves.</li><li><b>⚡ Reflex:</b> click to start, wait for the screen to turn green and click as fast as you can. Clicking too early cancels the round. The record is the lowest time in milliseconds.</li><li><b>🎵 Rhythm:</b> notes fall down 4 lanes; hit each one on the line with the ${K("D")} ${K("F")} ${K("J")} ${K("K")} keys (or by clicking the buttons). A round lasts 45 seconds and gradually speeds up. Consecutive hits build a <b>combo</b> that adds more points; a miss or a note that slips by resets the combo. The record is the highest score.</li></ul>
<p>The top shows how many rounds you've completed. Records are saved in your .odisk.</p>`],
["💬","WhatsApp",`<p>WhatsApp Web (the official site) opened right here, in an OnlineDesktop tab. You chat as usual without leaving the system. Because WhatsApp forbids other sites from opening it inside them, you need to install an <b>extension</b> in Chrome or Edge. It is a single step, and it is the only part that depends on your browser. <i>In the desktop app (next section) none of this is needed.</i></p>
<h4>Install the extension (once)</h4>
<ol><li>Click <b>Download the extension</b> (below, or on the card that appears when you open the app without it) and <b>unzip</b> the .zip into a folder you will keep.</li>
<li>In Chrome open <code>chrome://extensions</code> (in Edge, <code>edge://extensions</code>) and turn on <b>Developer mode</b> at the top right.</li>
<li>Click <b>Load unpacked</b> and choose the extracted folder (the one with manifest.json).</li>
<li>With the OnlineDesktop tab open, click the extension icon (if hidden, click the puzzle piece and pin it) and <b>“This site is my OnlineDesktop”</b>.</li>
<li>Reload OnlineDesktop with ${K("Ctrl")}+${K("F5")}, open the <b>WhatsApp</b> app and scan the QR code with your phone (WhatsApp › Linked devices).</li></ol>
<p><a class="btn pri" href="extension/od-embed-extensao.zip" download="od-embed-extensao.zip">⬇ Download the extension (.zip)</a></p>
<h4>How does it work, and is it safe?</h4>
<ul><li>The extension does one thing: when <b>your OnlineDesktop</b> asks for the WhatsApp page inside a frame, it removes the “do not open me in a frame” notices and adjusts a few request headers. On any other site, or in a normal WhatsApp tab, it does nothing.</li>
<li>It <b>does not read</b> your chats, stores nothing from WhatsApp and does not access other sites. The code is small and sits in the extension folder (bg.js); you can read it.</li>
<li>The WhatsApp opened here is the <b>official site</b>, with no automation. Your messages go straight between you and WhatsApp.</li></ul>
<h4>Tips and problems</h4>
<ul><li><b>A card asked for the extension:</b> OnlineDesktop could not find it. Install it, or use “I installed it, try again”. If you know it is installed, “Open anyway”.</li>
<li><b>WhatsApp error page (“Sorry, something went wrong”):</b> the extension is installed but not yet allowed for this address. Repeat step 4 with the OnlineDesktop tab open and reload with ${K("Ctrl")}+${K("F5")}. If you updated the extension, click its reload button in chrome://extensions.</li>
<li><b>Asked for the QR code again:</b> the browser keeps WhatsApp's login separate for each site. If you clear browser data, or it blocks third-party data, you must scan the QR again.</li>
<li><b>Notifications and calls:</b> the app allows microphone and camera (the browser asks). WhatsApp notifications only arrive while the tab is open; the OnlineDesktop bell does not receive WhatsApp's.</li>
<li><b>Firefox and derivatives:</b> there is no extension version yet. Use Chrome or Edge, or open WhatsApp in a browser window (button on the card).</li>
<li>Don't want the app? Turn it off in <b>Manage apps</b>.</li></ul>`],
["🧰","Manage apps",`<p>Shows every system app and your links, and lets you choose what appears. It lives in <b>Settings › Manage apps</b> (the <b>Settings</b> button, on top), in search (${K("Alt")}+${K("K")}, type “manage”) and in the <b>Manage</b> button of your link apps, on Home.</p>
<ul><li><b>System apps:</b> each has a switch. <b>Off</b>, the app vanishes completely: it leaves the side rail, Home, search and terminal, its tab is closed and it stops sending notices. Its data stays stored.</li>
<li><b>Turn it back on:</b> just flip the switch in the same menu. Everything returns as it was. There is also <b>Turn all on</b>.</li>
<li><b>Your links:</b> each app you made from a link has <b>Edit</b> and <b>Remove</b>. Remove deletes the link (no undo; just create it again) and the app leaves the system.</li>
<li><b>Add link:</b> opens the same form as Home to add a new site as an app.</li>
<li>Your choice is kept in your .odisk, so it applies on any computer where you open it.</li>
<li>Turned-off apps are still in the system; only their presence goes. Turning off Radio stops the music.</li></ul>`],
["🎛️","System: sound, network and power",`<p>In the <b>desktop app</b> and <b>OnlineDesktop OS</b> a new button shows up in the top bar with the <b>network</b>, <b>sound</b> and <b>battery</b> icons. It opens the <b>System center</b>.</p>
<h4>System center (quick click)</h4>
<ul><li><b>Volume</b> and <b>brightness</b> sliders; the speaker button mutes.</li>
<li><b>Wi-Fi</b> and <b>Bluetooth</b>: tap the tile to turn on or off; the <b>›</b> arrow opens the details.</li>
<li><b>Battery</b> with the percentage and the time left, plus <b>Lock</b>, <b>Sleep</b>, <b>Restart</b> and <b>Shut down</b>.</li></ul>
<h4>System settings (the gear, or Settings › System)</h4>
<ul><li><b>Sound:</b> volume and audio output (speakers, headphones, HDMI).</li>
<li><b>Network:</b> nearby Wi-Fi networks, connect (asks for the password if protected), disconnect and forget. A wired network shows as connected.</li>
<li><b>Bluetooth:</b> scan, pair, connect and forget devices. Devices that ask for a confirmation code while pairing are not supported yet.</li>
<li><b>Power:</b> battery and power buttons. Shut down and restart ask for <b>a second tap to confirm</b> and OD <b>saves your disk first</b>.</li>
<li><b>Keyboard</b> (layout), <b>Date &amp; time</b> (time zone) and <b>About</b> (version, memory, disk).</li></ul>
<p><b>Good to know:</b> whatever the computer doesn't have is hidden (a PC without Wi-Fi shows no Wi-Fi, a virtual machine shows no brightness). Shut down, restart and sleep only work in <b>OnlineDesktop OS</b>: in the regular app they stay off so your computer isn't switched off by accident. On Windows, for now, only the battery shows. None of this exists in a regular browser.</p>`],
["🪟","Start menu (Meta key)",`<p>Tap the <b>Meta</b> key (the Windows logo key, or <b>Super</b> on Linux) to open OnlineDesktop's <b>Start menu</b>. Tap again, press <b>Esc</b> or click outside to close it. It also opens by clicking the OD <b>logo</b> (top of the side bar) or with <b>Alt + M</b>.</p>
<ul><li><b>Your photo and name</b> are at the top: click them to edit your <b>profile</b> (photo, name, frame).</li>
<li>Next to them: <b>Settings</b>, <b>Lock</b> and <b>Power</b> (Lock, Sign out and, on OnlineDesktop OS, Sleep, Restart and Shut down, with a second tap to confirm).</li>
<li><b>Search:</b> start typing and the menu filters apps and actions. Arrows choose and <b>Enter</b> opens.</li>
<li><b>Pinned</b> (the ★ of apps), <b>Open now</b> and <b>All apps</b> by group. Hover an app to pin or unpin it.</li>
<li>On the side: shortcuts to Home, Files, Settings, System center, your disk, Collection, Light/dark, Full screen and Manual, plus a Wi-Fi, sound and battery summary.</li></ul>
<p><b>On Windows:</b> the Meta key also opens Windows' own Start menu, which sits on top. Use the logo click or <b>Alt + M</b>. On OnlineDesktop OS the Meta key opens only OD's menu.</p>`],
["💻","System mode: first boot, files and moving your data",`<p>On <b>OnlineDesktop OS</b> (the distro) OD is the system itself. Three things change:</p>
<h4>First boot and sign-in</h4>
<ul><li>The first time, the <b>setup</b> appears: language, time zone and keyboard, then your <b>user</b> (name, avatar and password).</li>
<li>Next times the sign-in screen asks <b>only for the password</b>. It unlocks the system file (profile, settings and app data), truly encrypted.</li>
<li>The system <b>saves by itself</b> to the computer's disk. Forgot the password? It can't be recovered, but “Forgot password” lets you <b>erase only OD's system data</b> and create a new user: your files on disk are <b>not deleted</b> and a copy of the old system is kept.</li></ul>
<h4>Real files</h4>
<ul><li>The <b>Files</b> app shows the computer's <b>real</b> folders and files (Documents, Images, Music…). What you create, rename or move there is done on disk, and changes made outside show up by themselves.</li>
<li><b>Delete</b> sends to the <b>Trash</b> (you can restore). Right-click a file: <b>Open with the system</b>. Files starting with a dot are hidden and shortcuts (links) leaving your folder are ignored, for safety.</li></ul>
<h4>Moving your data</h4>
<ul><li><b>Your disk › Export everything (.odisk):</b> bundles the system and your files (up to 1 GB) into one .odisk protected by a password you choose, saved in the <b>Exported</b> folder.</li>
<li><b>Your disk › Import from a .odisk:</b> brings in a .odisk from the web version or another computer. You choose to copy the files (into <b>Imported</b>) and/or the system data (profile, settings, apps), which replace the current ones.</li></ul>`],
["🔐","App permissions",`<p>In the <b>desktop app</b> and on <b>OnlineDesktop OS</b>, when an app or site asks for the <b>camera, microphone, location, notifications, screen sharing</b> and the like, OD <b>asks you with the app's name</b>.</p>
<ul><li>Tick <b>Remember my choice</b> so it doesn't ask again.</li>
<li>In <b>Settings › App permissions</b> you see everything you allowed or denied and can <b>remove</b> any answer, or forget them all.</li>
<li>Each app has its own: allowing in Focus doesn't allow in Journal.</li></ul>`],
["⬆️","Safe updates",`<p>In the <b>desktop app</b> and on <b>OnlineDesktop OS</b>, <b>Settings › Updates</b> updates OD without downloading the whole app again.</p>
<ul><li>Enter the <b>site address</b> where you publish OD (e.g. your GitHub Pages) and tap <b>Check for updates</b>.</li>
<li>OD downloads <b>only what changed</b> and <b>checks every file</b> against a list (the <code>update-manifest.json</code> file, which ships with the update). If anything doesn't match, <b>nothing is installed</b>.</li>
<li>Then you tap <b>Restart and install</b>. The new version must start without errors; if it can't, OD <b>goes back to the previous one by itself</b> and tells you. You can also <b>Go back to the previous version</b> any time.</li>
<li>Only <b>https</b> addresses (or localhost). Updates change OD itself; the app program (Electron) rarely changes and is downloaded separately.</li></ul>`],
["📊","Task manager",`<p>On <b>OnlineDesktop OS</b>, open it with <b>Ctrl + Shift + Esc</b>, from the Start menu (search "task"), or the system-wide <b>Ctrl + Shift + Esc</b> shortcut, even with a program in front.</p>
<ul><li><b>Summary on top:</b> CPU, memory, swap, load and uptime, refreshed every 1.5 s.</li>
<li><b>Apps:</b> OD itself, open web apps and each native program, with CPU, memory and threads summed up. <b>Go to</b> opens its tab.</li>
<li><b>Processes:</b> every real process (by default only yours). Filter by name or PID, click a column header to sort. <b>Pause</b> freezes a process and <b>Resume</b> releases it.</li>
<li><b>Performance:</b> CPU and memory charts for the last minute and a half, and the top 6 consumers.</li></ul>
<h4>End and Force (the Linux way)</h4>
<ul><li><b>End</b> sends a polite request (SIGTERM) to the process and everything it started. Healthy programs close by themselves.</li>
<li><b>Force</b> (asks for a second tap) <b>freezes the whole tree</b> (SIGSTOP) and then <b>kills everything at once</b> (SIGKILL), which a program can't ignore. Since the parent is frozen first, nothing respawns. It doesn't depend on the program answering.</li>
<li><b>Protected</b> (OD refuses, with the reason): process 1, kernel threads, OD itself and what started it, and critical system processes (systemd, sway, NetworkManager…), because they'd take the session down.</li>
<li><b>Zombie:</b> already dead, only waiting for its parent to "collect" it. Killing it does nothing; end the parent (OD tells you which).</li>
<li><b>"Waiting on disk" (D) state:</b> stuck in the kernel, usually a stuck disk or network. Even SIGKILL only works once the kernel lets go.</li></ul>
<p>Only on OnlineDesktop OS. When you kill a native program, its tab says it was closed and offers "Open again".</p>`],
["🧩","System programs inside tabs",`<p>On <b>OnlineDesktop OS</b>, the programs installed on the computer (Blender, a browser, games…) show up in the <b>Start menu</b> and on <b>Home</b>, in the <b>System programs</b> section. Click to open.</p>
<ul><li>The program <b>always opens in a new OD tab</b>, filling exactly the tab's area.</li>
<li>It <b>never leaves the tab</b>: you can't drag, detach, minimize or resize its window. The only size change is <b>full screen</b>: the <b>Immersion</b> button or <b>Super + F</b> (the same shortcut leaves full screen).</li>
<li>Extra program windows (alerts, file pickers) appear <b>centered inside the same tab</b>.</li>
<li>If the program closes or crashes, the tab tells you and offers <b>Open again</b>. Closing the tab ends the program.</li>
<li>Any window that shows up without OD opening it becomes a <b>new tab</b> automatically: nothing is left floating on the screen.</li>
<li>When OD shows a menu or window on top (Start menu, Settings), the program briefly steps aside so the menu shows, and comes back when it closes.</li></ul>
<h4>Shortcuts that work with a program in front</h4>
<ul><li><b>Super + Space</b> or <b>Alt + M</b>: Start menu. <b>Super + H</b>: Home. <b>Super + Tab</b> (and Shift): next/previous tab. <b>Super + Q</b>: close the tab. <b>Super + F</b>: full screen.</li></ul>
<p>Only on OnlineDesktop OS. In the regular app, programs keep opening in their own window.</p>`],
["🎮","Computer programs",`<p>In the <b>desktop app</b> you can add <b>Blender, games or any program</b> as an OnlineDesktop app.</p>
<ol><li>Open <b>Settings › Manage apps</b> and, under <b>Computer programs</b>, click <b>+ Add program</b>.</li>
<li>Pick the file (<code>blender.exe</code>, the game's <code>.exe</code>, a shortcut…). OnlineDesktop uses the program's <b>real icon</b>.</li>
<li>Done: it shows in the sidebar and on the home screen. One click <b>opens the program</b>.</li></ol>
<p><b>How it really works:</b> the program opens in <b>its own window</b>, next to OnlineDesktop (not inside a tab). That is on purpose: heavy programs like Blender and 3D games talk to the graphics card directly, and forcing them inside another window would make them slow or broken. OnlineDesktop shows a <b>green dot</b> while the program is open and lets you <b>close</b> it in Tasks.</p>
<p><b>Safety:</b> only files <b>you picked</b> in the system file dialog can open. No page or app can make it launch another program.</p>
<p>Browser games (HTML5, WebGL, Godot web…) don't need this: add them as a <b>link app</b> and they open inside a tab.</p>`],
["🖥️","Desktop app",`<p>OnlineDesktop also exists as an <b>app</b> for Windows and Linux. It is the same OnlineDesktop, in its own window, without the browser's limits.</p>
<h4>What changes in the app</h4>
<ul><li><b>Any site opens inside apps</b>, even those that refuse (Google, YouTube, GitHub, social networks…). Your link apps always open in a frame.</li>
<li><b>WhatsApp without an extension:</b> the app handles everything. The extension notice never appears.</li>
<li><b>Ressonância:</b> on Windows the “Screen/Tab” source captures <b>all the computer's sound</b>, without the “Sharing…” bar.</li>
<li><b>Full screen</b> with ${K("F11")}, <b>system notifications</b> (bell notices show up even with the app in the background) and <b>start with the computer</b>, in Settings › Desktop app.</li>
<li>The app remembers the window size and position, and opens only one copy at a time.</li></ul>
<h4>Install</h4>
<ol><li>Download the package for your system (<code>OnlineDesktop-win-x64.zip</code> for Windows, <code>OnlineDesktop-linux-x64.zip</code> for Linux) and unzip it into a folder.</li>
<li><b>Windows:</b> open <code>OnlineDesktop.exe</code>. If Windows shows “Windows protected your PC”, click <b>More info › Run anyway</b> (the app does not have a paid digital signature yet). <b>Linux:</b> open the <code>OnlineDesktop</code> file in the folder.</li>
<li>Create or open your .odisk as usual.</li></ol>
<h4>Updating</h4>
<ul><li>The app carries a <b>copy of OnlineDesktop</b> and works offline. To update, download the new package and replace the folder (your .odisk is not affected).</li>
<li>If you prefer it to update by itself, create the file <code>od-desktop.json</code> in the app's data folder with <code>{"url":"https://YOUR-ADDRESS"}</code>: it then opens your published OnlineDesktop.</li></ul>
<h4>Limits (honestly)</h4>
<ul><li><b>Copy-protected services</b> (Netflix, Spotify Web, Disney+) may not play: the app does not include Widevine.</li>
<li><b>Google sign-in</b> may refuse embedded browsers. If so, use the open-in-browser button.</li>
<li><b>Location:</b> the app has no Google location service; Postais uses the internet approximation or the city you choose.</li>
<li><b>Windows and Linux only</b> for now. Be careful which sites you open: inside the app they have fewer barriers than in the browser.</li></ul>`],
["🌌","Nebulosa Workspace",`<p>Free programs that run in the browser, opened right here: the <b>nebulosaworkspace.com.br</b> site opens inside the OnlineDesktop tab itself, without leaving the system.</p>
<ul><li>It is an external site, so it needs internet. What it stores (and how) is decided by the site itself.</li><li>OnlineDesktop allows it full screen, audio, clipboard, microphone and camera, for the programs that use them (the browser still asks for your permission).</li><li>If something doesn't load inside the tab, try reloading the tab or use the open-in-its-own-window button on the tab bar.</li></ul>`]
],
"es":[
["🎞️","Anime Atlas",`<p>Tu estante de animes: registras lo que viste, pones notas y la app lo convierte en podio, tier list, números y resúmenes. Necesita internet para buscar títulos (usa AniList).</p>
<h4>Añadir</h4>
<ul><li><b>Añadir anime:</b> escribe el nombre, la app busca en AniList y muestra el mejor resultado. Confirma con <b>Sí, añadir</b> o usa <b>No, ver otros</b>. Elige el estado y la nota.</li><li>En el menú <b>⋯</b>: <b>Pegar lista de animes</b> (uno por línea; confirmas u omites cada uno) y <b>Añadir manualmente</b>, para lo que AniList no tiene.</li></ul>
<h4>El estante (pestaña Colección)</h4>
<ul><li>Arriba: animes vistos, episodios, tiempo visto, nota media y tamaño de la cola.</li><li>Busca por título, género o estudio; filtra por estado (Completo, Viendo, Pausado, Abandonado, Quiero ver) o por colección; ordena (recientes, mayor nota, orden del podio, A–Z, más nuevos) y alterna <b>Cuadrícula</b> y <b>Galería</b>.</li><li>Haz clic en una tarjeta para abrir los detalles: estado, episodios (− / +), nota de 1 a 10, favorito, fechas de inicio y fin, notas, sinopsis, reparto, <b>colecciones</b> (tus etiquetas) y las <b>temporadas, películas y extras</b>, cada uno con su progreso. También hay <b>Actualizar desde AniList</b>, <b>Compartir</b> (genera una imagen), <b>Editar información</b> y <b>Quitar</b> (con confirmación).</li></ul>
<h4>Otras pestañas</h4>
<ul><li><b>Podio:</b> tus animes en orden; muévelos con las flechas o arrastrando, o usa <b>Reordenar por nota</b>. Se puede compartir.</li><li><b>Tier list:</b> arrastra los animes vistos entre las filas S, A, B, C y D; <b>Distribuir los que faltan por nota</b> lo hace solo. <b>Descargar imagen</b> guarda el resultado.</li><li><b>Números:</b> géneros, estudios, tus notas, años de estreno y dónde discrepas de la nota de internet.</li></ul>
<h4>Extras</h4>
<ul><li><b>Dado (¿Qué veo hoy?):</b> sortea un título de tu cola “Quiero ver” (opcionalmente también los pausados).</li><li><b>Campana:</b> una vez al día comprueba si salieron episodios, temporadas o películas de tus animes; también puedes usar <b>Buscar novedades</b>.</li><li><b>Resúmenes:</b> uno por mes (el día 30 o el último día) y uno por año (31 de diciembre), contando lo que marcaste como Completo según la fecha “Terminé”. Pasan como historias con música: ${K("←")} ${K("→")} navegan, ${K("Espacio")} pausa, ${K("F")} pantalla completa; puedes descargar la imagen.</li><li><b>Clases de espectador:</b> cada mes despiertas una de 10 clases (Maratonista, Zen, Iyashikei, Crítico…), calculada según lo que terminaste.</li><li>En el menú ⋯: títulos en inglés/portugués, tema claro/oscuro y <b>Exportar/Importar copia (.json)</b>.</li></ul>
<p><b>Dónde se guarda:</b> todo va a tu .odisk. Haz copias de seguridad de vez en cuando desde el menú de la app o desde el sistema.</p>`],
["🎬","Cine Atlas",`<p>El estante de películas y series: el mismo espíritu que Anime Atlas, en versión más simple. Funciona sin internet; solo la búsqueda en las bases de datos la necesita.</p>
<h4>Cómo usarlo</h4>
<ul><li><b>+ Añadir:</b> rellena título, tipo (película o serie), año, estado (<b>Quiero ver</b>, <b>Viendo</b>, <b>Visto</b>), nota de 0 a 10 (admite medio punto), portada y notas. La portada puede ser un enlace de imagen o un archivo tuyo. Sin portada, la app crea una con colores y un icono.</li><li><b>🔎 Buscar:</b> busca en las bases de datos y rellena todo por ti. Sin clave usa TVmaze (series) e IMDb (películas y series). En <b>⚙ Fuentes</b> puedes pegar una clave gratuita de <b>TMDB</b> (themoviedb.org → Configuración → API): así los resultados vienen en español, con sinopsis, reparto y la lista “Tendencias de la semana”. Elige un resultado y confirma en el formulario. Si el título ya está en tu estante, la app abre el existente.</li><li>Haz clic en un póster para editar o eliminar.</li></ul>
<h4>El estante</h4>
<ul><li>Arriba: títulos, vistos, nota media y cuántas notas 10 diste.</li><li>Con al menos 3 títulos con nota aparece <b>Tu podio</b> (🥇🥈🥉).</li><li>Busca por título, filtra por tipo y estado, y ordena por recientes, mayor nota o A–Z.</li></ul>
<p><b>Dónde se guarda:</b> el estante y la clave de TMDB se guardan solo en tu .odisk. La búsqueda global del sistema (${K("Alt")}+${K("K")}) también encuentra tus títulos.</p>`],
["🎯","Enfoque",`<p>Un pomodoro (bloques de enfoque con pausas cortas) con anillo de tiempo, sonidos de fondo e historial.</p>
<ul><li><b>Enfoque / Pausa:</b> alterna con los botones de arriba. El anillo muestra cuánto falta y el tiempo también aparece en el título de la pestaña.</li><li><b>Combinaciones:</b> 25/5, 50/10 o 15/3 (minutos de enfoque / de pausa). Cambiar la combinación reinicia el reloj.</li><li><b>Empezar, Pausar y Reiniciar:</b> el reloj cuenta con la hora real, así que sigue correcto aunque cambies de pestaña.</li><li><b>Sonido de fondo:</b> ninguno, lluvia, ruido marrón u olas. Se generan al instante, sin archivos de audio, y solo suenan cuando eliges uno.</li><li><b>Al terminar:</b> suena una campanita y aparece un aviso. Al acabar un enfoque, la sesión se registra y empieza la pausa; al acabar la pausa, vuelve el enfoque (pulsas Empezar otra vez).</li><li><b>Números:</b> minutos de hoy, total de sesiones y las 6 últimas sesiones (guarda hasta 300).</li></ul>
<p><b>Consejo:</b> solo cuentan las sesiones de enfoque completadas; pausar a la mitad y reiniciar no registra nada. Los datos se guardan en tu .odisk.</p>`],
["📔","Diario de Bordo",`<p>Un registro rápido del día, una página por fecha.</p>
<ul><li><b>Calendario:</b> cambia de mes con ‹ y ›. Haz clic en un día para abrir su página. Hoy aparece resaltado; los días con ánimo muestran la carita, los días solo con texto muestran un punto. Los días futuros aún no se pueden escribir.</li><li><b>Ánimo:</b> elige una de las 5 caritas (de 😣 a 🤩). Haz clic otra vez en la misma para quitarla.</li><li><b>Texto:</b> escribe con libertad; se guarda solo mientras escribes (aparece “Guardado”).</li><li><b>Foto del día:</b> 📷 adjunta una imagen, que la app reduce para ahorrar espacio.</li><li><b>Borrar el día:</b> elimina texto, ánimo y foto de esa fecha.</li></ul>
<h4>Números</h4>
<p>Arriba están la <b>racha de días seguidos</b> (🔥; cuenta días con texto o ánimo y no se reinicia si hoy aún no escribiste), los días escritos y el total de palabras. Debajo del calendario, un gráfico muestra cuántas veces apareció cada ánimo.</p>
<p><b>Dónde se guarda:</b> todo en tu .odisk. El Diario entra en la búsqueda del sistema (${K("Alt")}+${K("K")}). Cuidado con fotos demasiado grandes: si se acaba el espacio, la app avisa.</p>`],
["📌","Mural",`<p>Un tablero libre para soltar ideas, imágenes y enlaces y ordenarlos a tu manera.</p>
<ul><li><b>+ Nota:</b> crea un post-it del color elegido (5 colores en la barra superior) y lo abre para escribir. Haz clic en la nota para editar el texto.</li><li><b>+ Imagen:</b> elige uno o varios archivos. La app los reduce antes de guardarlos.</li><li><b>+ Enlace:</b> escribe la dirección (se añade https:// si falta) y, si quieres, un título. La tarjeta abre el sitio en otra pestaña del navegador.</li><li><b>Mover:</b> arrastra cualquier elemento por el tablero; haz clic en la nota para escribir. Cada elemento nace con una ligera inclinación.</li><li><b>Borrar:</b> la × en la esquina del elemento.</li></ul>
<p>El tablero se desplaza hacia los lados y hacia abajo, así que cabe mucho. Todo se guarda solo en tu .odisk y el Mural también entra en la búsqueda del sistema (${K("Alt")}+${K("K")}). Las imágenes grandes ocupan espacio de almacenamiento.</p>`],
["✅","Tá Feito",`<p>Una agenda anticaos: pendientes por día, alarmas, temporizador, listas y pizarra. La app también tiene su propio manual: pulsa ${K("F1")} o el botón <b>?</b>.</p>
<ul><li class="warn"><b>Importante sobre las alarmas:</b> en el navegador (dentro de OnlineDesktop), las alarmas solo suenan con la pestaña de Tá Feito abierta (puedes minimizarla, pero tiene que estar funcionando) y con las notificaciones permitidas. Si el PC se suspende o el navegador se cierra, no suena nada. Para alarmas de verdad, usa la versión de Windows de Tá Feito, que queda en segundo plano y se abre con Windows.</li></ul>
<h4>Pestañas</h4>
<ul><li><b>🗓️ Agenda:</b> haz clic en un día para ver y crear sus pendientes (con color, si quieres). Haz clic en un pendiente para marcarlo como hecho, editarlo, borrarlo o abrir su pizarra.</li><li><b>⏳ Temporizador:</b> horas, minutos y segundos, atajos (1, 5, 10, 25 🍅, 45 min y 1 h), nombre y forma de avisar; pausa, continúa y reinicia.</li><li><b>🧰 Listas:</b> checklists y listas de compras (con cantidad), las que quieras, más notas rápidas. “Limpiar marcados” quita lo que ya está hecho.</li></ul>
<h4>Alarmas (⏰ Nueva alarma)</h4>
<ul><li>Mensaje, día, hora y repetición: solo una vez, todos los días, días laborables o cada semana.</li><li><b>Modo:</b> <b>Discreto</b> (solo una notificación), <b>Normal</b> (ventana emergente en la esquina con sonido) o <b>Intrusivo</b> (pantalla completa; para descartarla, escribe ACORDEI a mano, o usa la pausa de 5 minutos).</li><li>Sonido (pitido, campanita, arcade o sirena), fondo de la alarma (incluido un archivo tuyo) y <b>Probar</b> antes de guardar.</li></ul>
<h4>Pizarra</h4>
<p>Cada pendiente tiene la suya: notas, post-its, checklists, títulos, contadores, gráficos, enlaces e imágenes. Arrastra por el encabezado, cambia el tamaño desde la esquina, 🎨 cambia el color, ✕ cierra. Doble clic en el fondo crea un post-it.</p>
<h4>Aspecto y datos</h4>
<ul><li><b>🎨 Skins:</b> Sunset, Moonlight, Graphite, Elegant, Pixel, Cartoon y Deep Space, cada una en versión clara y oscura (☀️/🌙 arriba, o Auto).</li><li><b>💾 Datos:</b> copia completa (.json) y restauración, además de exportar e importar agendas <b>.ics</b> (Google Calendar, Outlook, Apple). Los eventos de día completo se vuelven pendientes; los eventos con hora se vuelven alarmas; reimportar no duplica.</li><li>Haz clic en el nombre de la app para renombrarla. ${K("Enter")} añade elementos.</li></ul>
<p><b>Dónde se guarda:</b> todo en tu .odisk. La búsqueda del sistema (${K("Alt")}+${K("K")}) encuentra tus pendientes.</p>`],
["🏝️","Isla de Reposo",`<p>Un paseo tranquilo en 3D con Lyra por una isla y otras islas. No hay puntos ni castigos: es para caminar, mirar, pescar, escuchar y coleccionar. Usa el 3D del navegador (WebGL); si no abre, activa la aceleración por hardware. Al entrar, en la esquina aparece una pista con los controles.</p>
<h4>Controles</h4>
<ul><li>${K("W")}${K("A")}${K("S")}${K("D")} caminan; arrastra con el ratón para girar la cámara; la rueda del ratón hace zoom; ${K("Shift")} corre; ${K("Espacio")} salta (mantén en el aire para planear).</li><li>${K("E")} actúa sobre lo que tengas cerca (la pista aparece en pantalla): sentarte en bancos, pescar, tocar piedras que cantan, observar criaturas, cuidar el jardín, subir al faro o tomar el barco en el muelle. ${K("Q")} saluda y ${K("R")} gira.</li><li>${K("C")} armario · ${K("T")} hora del día · ${K("N")} acelera el tiempo · ${K("B")} libro · ${K("M")} compositor · ${K("L")} soltar linterna · ${K("K")} constelaciones · ${K("V")} construir. ${K("Esc")} cierra paneles y, sin ninguno abierto, vuelve a la lista de juegos.</li><li>En el móvil: toca la mitad izquierda para caminar, arrastra para girar la cámara y usa los botones saltar, gesto y sentar.</li></ul>
<h4>Qué hacer</h4>
<ul><li><b>Regalos brillantes:</b> 17 repartidos por las islas (dos solo aparecen de noche). Dan ropa y adornos (cabeza, rostro, espalda, cuello, falda y decoración de la isla), que te pones en el <b>Armario</b>; cinco liberan <b>efectos para todo el sistema</b>, que aparecen en la Colección.</li><li><b>Barco:</b> en el muelle, ${K("E")} abre la lista de destinos: las islas del árbol milenario, de nieve, dunas, cristales, cascadas, faro, aldea flotante y una gruta submarina.</li><li><b>Libro:</b> catálogo de peces, flores, criaturas, constelaciones y sonidos que descubres.</li><li><b>Compositor:</b> junta los sonidos descubiertos en una melodía; las cajas de música que construyas (${K("V")}) la tocan. Las <b>linternas</b> de música suben por el cielo.</li><li><b>Hora del día:</b> ciclo, día, noche, siempre día o siempre noche. El botón <b>Calidad</b> alterna entre automático y niveles fijos.</li></ul>
<p><b>Dónde se guarda:</b> regalos, ropa, libro, melodía y construcciones se guardan en tu .odisk.</p>`],
["🪐","Órbita",`<p>Un metroidvania (aventura de plataformas con salas conectadas) procedural: la estación Órbita se reorganiza en cada partida nueva. Exploras sectores, te enfrentas a enemigos y jefes y llegas al centro, siguiendo la luz dorada. Es un juego de teclado (o clic/toque en el menú).</p>
<h4>Controles</h4>
<ul><li>${K("←")} ${K("→")} o ${K("A")} ${K("D")}: mover. ${K("Espacio")}, ${K("W")}, ${K("Z")} o ${K("↑")}: saltar (y saltar en la pared).</li><li>${K("Shift")} o ${K("X")}: dash (impulso rápido; se recarga al tocar el suelo o la pared).</li><li>${K("J")} o clic: atacar (mantén para repetir). ${K("E")}: interactuar (cofres, armas, puntos de reimpresión, puertas, el libro). ${K("Esc")}: pausa.</li></ul>
<h4>Menú y pausa</h4>
<ul><li><b>Jugar</b>, <b>Colección</b> y <b>Configuración</b> (volumen de efectos y de música; dentro de OnlineDesktop la música empieza apagada), más <b>Volver a los Juegos</b>.</li><li>En la pausa: volver al último checkpoint, volver a la sala inicial, <b>Recrear partida</b> (una estación nueva) o volver al menú.</li></ul>
<h4>En el juego</h4>
<ul><li><b>Vida:</b> empiezas con 5 y cada Corazón de Órbita sube el máximo, hasta 10 (se guarda). Si caes, reapareces en el último punto de reimpresión.</li><li><b>Armas:</b> cuerpo a cuerpo y a distancia, halladas en cofres y pedestales; al recoger una, se equipa. Hay armas raras, algunas con efectos propios.</li><li><b>Jefes:</b> Guardião Rubro, Olho da Órbita y Ceifador de Ecos.</li><li><b>Libro (en la sala inicial):</b> controles, registro de a bordo y la <b>semilla</b>: 10 letras (el patrón de los bloques) y un número de 10 a 150 (cuántos sectores). La misma semilla genera la misma estación. <b>Aplicar</b> o <b>Sortear</b>.</li><li><b>Colección:</b> skins del personaje, skins del mundo y armas secretas. El premio al final de la estación es un Corazón de Órbita; con la vida ya al máximo, se vuelve un objeto nuevo de la Colección (las armas secretas pasan a aparecer, raramente, entre las armas que encuentras). Selecciona para equipar; los objetos aún bloqueados aparecen como “???”.</li></ul>
<p><b>Dónde se guarda:</b> la vida máxima, los desbloqueos, la skin elegida y el volumen se guardan en tu .odisk.</p>`],
["🛡️","Neon Breach",`<p>Infiltración táctica vista desde arriba, con ambiente ciberpunk: hackea, esquiva a los guardias y escapa sin activar la alarma. Son 17 misiones en 6 niveles de dificultad.</p>
<h4>Elegir la misión</h4>
<ul><li>La pestaña <b>Invasión</b> (hackear terminales y llegar a la extracción) y la pestaña <b>Rescate</b> (encontrar a la persona, abrir el camino y escoltarla hasta la salida).</li><li>La escalera de niveles: Básico, Normal, Difícil, Hacker, God y 404. Más difícil significa rastreo más rápido, guardias más atentos y hackeos más largos y ajustados. Cada tarjeta muestra terminales, puertas, guardias, cámaras y tu mejor resultado.</li><li>Botones: <b>?</b> (cómo jugar), efectos y banda sonora activar/desactivar, <b>← Juegos</b>.</li></ul>
<h4>Controles</h4>
<ul><li>${K("W")}${K("A")}${K("S")}${K("D")} o flechas: mover. ${K("Shift")}: ir agachado (el rastreo sube a la mitad). ${K("E")}, ${K("Espacio")} o ${K("Enter")}: hackear el terminal o la puerta más cercana. ${K("Esc")} o ${K("P")}: pausar. En el móvil hay botones en pantalla.</li><li><b>El hackeo:</b> pulsa las flechas en el orden mostrado antes de que se acabe el tiempo. Si fallas, se reinicia (en niveles altos también cuesta tiempo). El mundo no se detiene.</li></ul>
<h4>Reglas</h4>
<ul><li>Los conos amarillos son lo que ven guardias y cámaras. Estar en ellos llena la barra de <b>Rastreo</b>; al llenarse, salta la alarma (ICE) y empieza un lockdown para que llegues a la extracción. Un guardia que te toca te captura.</li><li><b>Rangos:</b> S (Fantasma: sin alarma, casi sin rastreo, sin hackeos fallidos), A (Sombra: sin alarma), B (Ruido: terminaste con la alarma activada) y F (Flatline: fallaste). El mejor rango y tiempo de cada misión se guardan en tu .odisk.</li><li><b>Recompensas:</b> terminar misiones libera efectos para la Colección (confeti, ondas al tocar, lluvia neón y brillo pulsante para el rango S).</li></ul>`],
["🕹️","Minijuegos",`<p>Tres partidas rápidas, cada una con su propio récord. En el menú, haz clic en el juego y usa <b>← Volver</b> para salir.</p>
<ul><li><b>🃏 Memoria:</b> 16 cartas, 8 pares. Voltea dos por jugada y encuentra todos los pares con las menos jugadas posibles. El récord es el menor número de jugadas.</li><li><b>⚡ Reflejo:</b> haz clic para empezar, espera a que la pantalla se ponga verde y haz clic lo más rápido que puedas. Si haces clic antes de tiempo, se anula la ronda. El récord es el menor tiempo en milisegundos.</li><li><b>🎵 Ritmo:</b> las notas caen por 4 carriles; toca cada una en la línea con las teclas ${K("D")} ${K("F")} ${K("J")} ${K("K")} (o haciendo clic en los botones). La partida dura 45 segundos y se acelera poco a poco. Los aciertos seguidos forman un <b>combo</b> que suma más puntos; fallar o dejar pasar una nota reinicia el combo. El récord es la mayor puntuación.</li></ul>
<p>Arriba aparece cuántas partidas has completado. Los récords se guardan en tu .odisk.</p>`],
["💬","WhatsApp",`<p>WhatsApp Web (el sitio oficial) abierto aquí dentro, en una pestaña de OnlineDesktop. Conversas como siempre sin salir del sistema. Como WhatsApp prohíbe que otros sitios lo abran dentro, hay que instalar una <b>extensión</b> en Chrome o Edge. Es un solo paso y es la única parte que depende de tu navegador. <i>En la aplicación de escritorio (sección siguiente) nada de esto es necesario.</i></p>
<h4>Instalar la extensión (una sola vez)</h4>
<ol><li>Pulsa <b>Descargar la extensión</b> (abajo, o en la tarjeta que aparece al abrir la app sin ella) y <b>descomprime</b> el .zip en una carpeta que conserves.</li>
<li>En Chrome abre <code>chrome://extensions</code> (en Edge, <code>edge://extensions</code>) y activa el <b>Modo desarrollador</b>, arriba a la derecha.</li>
<li>Pulsa <b>Cargar descomprimida</b> y elige la carpeta extraída (la que tiene manifest.json).</li>
<li>Con la pestaña de OnlineDesktop abierta, pulsa el icono de la extensión (si no aparece, pulsa el rompecabezas y fíjala) y <b>“Este sitio es mi OnlineDesktop”</b>.</li>
<li>Recarga OnlineDesktop con ${K("Ctrl")}+${K("F5")}, abre la app <b>WhatsApp</b> y escanea el código QR con el móvil (WhatsApp › Dispositivos vinculados).</li></ol>
<p><a class="btn pri" href="extension/od-embed-extensao.zip" download="od-embed-extensao.zip">⬇ Descargar la extensión (.zip)</a></p>
<h4>¿Cómo funciona y es segura?</h4>
<ul><li>La extensión hace una sola cosa: cuando <b>tu OnlineDesktop</b> pide la página de WhatsApp dentro de un marco, quita los avisos de “no me abras en un marco” y ajusta algunas cabeceras de la petición. En cualquier otro sitio, o en una pestaña normal de WhatsApp, no hace nada.</li>
<li><b>No lee</b> tus chats, no guarda nada de WhatsApp y no accede a otros sitios. El código es pequeño y está en la carpeta de la extensión (bg.js); puedes leerlo.</li>
<li>El WhatsApp abierto aquí es el <b>sitio oficial</b>, sin automatización. Tus mensajes van directo entre tú y WhatsApp.</li></ul>
<h4>Consejos y problemas</h4>
<ul><li><b>Apareció una tarjeta pidiendo la extensión:</b> OnlineDesktop no la encontró. Instálala, o usa “Ya la instalé, reintentar”. Si sabes que está instalada, “Abrir igualmente”.</li>
<li><b>Página de error de WhatsApp (“Sorry, something went wrong”):</b> la extensión está instalada pero aún no autorizada para esta dirección. Repite el paso 4 con la pestaña de OnlineDesktop abierta y recarga con ${K("Ctrl")}+${K("F5")}. Si actualizaste la extensión, pulsa su botón de recargar en chrome://extensions.</li>
<li><b>Pidió el QR otra vez:</b> el navegador guarda el inicio de sesión de WhatsApp separado para cada sitio. Si borras los datos del navegador, o bloquea datos de terceros, hay que escanear el QR de nuevo.</li>
<li><b>Notificaciones y llamadas:</b> la app permite micrófono y cámara (el navegador pregunta). Las notificaciones de WhatsApp solo llegan con la pestaña abierta; la campana de OnlineDesktop no recibe las de WhatsApp.</li>
<li><b>Firefox y derivados:</b> aún no hay versión de la extensión. Usa Chrome o Edge, o abre WhatsApp en una ventana del navegador (botón de la tarjeta).</li>
<li>¿No quieres la app? Apágala en <b>Gestionar apps</b>.</li></ul>`],
["🧰","Gestionar apps",`<p>Muestra todas las apps del sistema y tus enlaces, y te deja elegir qué aparece. Está en <b>Configuración › Gestionar apps</b> (el botón <b>Configuración</b>, arriba), en la búsqueda (${K("Alt")}+${K("K")}, escribe “gestionar”) y en el botón <b>Gestionar</b> de tus apps por enlace, en el Inicio.</p>
<ul><li><b>Apps del sistema:</b> cada una tiene un interruptor. <b>Apagada</b>, la app desaparece por completo: sale de la barra lateral, del Inicio, de la búsqueda y del terminal, se cierra su pestaña y deja de enviar avisos. Sus datos siguen guardados.</li>
<li><b>Volver a encenderla:</b> basta con activar el interruptor en el mismo menú. Todo vuelve como estaba. También hay <b>Encender todas</b>.</li>
<li><b>Tus enlaces:</b> cada app que creaste por enlace tiene <b>Editar</b> y <b>Quitar</b>. Quitar borra el enlace (no se puede deshacer; solo créalo de nuevo) y la app sale del sistema.</li>
<li><b>Añadir enlace:</b> abre el mismo formulario del Inicio para añadir un sitio nuevo como app.</li>
<li>Tu elección se guarda en tu .odisk, así que vale en cualquier ordenador donde lo abras.</li>
<li>Las apps apagadas siguen en el sistema; solo se va su presencia. Al apagar la Radio, la música se detiene.</li></ul>`],
["🎛️","Sistema: sonido, red y energía",`<p>En la <b>aplicación de escritorio</b> y en <b>OnlineDesktop OS</b> aparece un botón nuevo en la barra superior con los iconos de <b>red</b>, <b>sonido</b> y <b>batería</b>. Abre el <b>Centro del sistema</b>.</p>
<h4>Centro del sistema (clic rápido)</h4>
<ul><li>Barras de <b>volumen</b> y <b>brillo</b>; el botón del altavoz silencia.</li>
<li><b>Wi-Fi</b> y <b>Bluetooth</b>: toca el bloque para activar o desactivar; la flecha <b>›</b> abre los detalles.</li>
<li><b>Batería</b> con el porcentaje y el tiempo restante, y los botones <b>Bloquear</b>, <b>Suspender</b>, <b>Reiniciar</b> y <b>Apagar</b>.</li></ul>
<h4>Ajustes del sistema (el engranaje, o Ajustes › Sistema)</h4>
<ul><li><b>Sonido:</b> volumen y salida de audio (altavoces, auriculares, HDMI).</li>
<li><b>Red:</b> redes Wi-Fi cercanas, conectar (pide la contraseña si está protegida), desconectar y olvidar. La red por cable aparece como conectada.</li>
<li><b>Bluetooth:</b> buscar, emparejar, conectar y olvidar dispositivos. Los que piden un código de confirmación al emparejar aún no se admiten.</li>
<li><b>Energía:</b> batería y botones de energía. Apagar y reiniciar piden <b>un segundo toque para confirmar</b> y OD <b>guarda tu disco antes</b>.</li>
<li><b>Teclado</b> (distribución), <b>Fecha y hora</b> (zona horaria) y <b>Acerca de</b> (versión, memoria, disco).</li></ul>
<p><b>Ten en cuenta:</b> lo que el ordenador no tiene no aparece (un PC sin Wi-Fi no muestra Wi-Fi, una máquina virtual no muestra brillo). Apagar, reiniciar y suspender solo funcionan en <b>OnlineDesktop OS</b>: en la aplicación normal quedan desactivados para no apagar tu ordenador por error. En Windows, por ahora, solo aparece la batería. Nada de esto existe en un navegador normal.</p>`],
["🪟","Menú Inicio (tecla Meta)",`<p>Toca la tecla <b>Meta</b> (la del logo de Windows, o <b>Super</b> en Linux) para abrir el <b>menú Inicio</b> de OnlineDesktop. Toca de nuevo, pulsa <b>Esc</b> o haz clic fuera para cerrarlo. También se abre con un clic en el <b>logo</b> de OD (arriba de la barra lateral) o con <b>Alt + M</b>.</p>
<ul><li><b>Tu foto y nombre</b> están arriba: haz clic para editar tu <b>perfil</b> (foto, nombre, marco).</li>
<li>Al lado: <b>Configuración</b>, <b>Bloquear</b> y <b>Energía</b> (Bloquear, Salir y, en OnlineDesktop OS, Suspender, Reiniciar y Apagar, con un segundo toque para confirmar).</li>
<li><b>Búsqueda:</b> empieza a escribir y el menú filtra apps y acciones. Las flechas eligen y <b>Enter</b> abre.</li>
<li><b>Fijados</b> (las ★ de las apps), <b>Abiertos ahora</b> y <b>Todas las apps</b> por grupo. Pasa el ratón sobre una app para fijarla o quitarla.</li>
<li>En el lateral: atajos a Inicio, Archivos, Configuración, Centro del sistema, tu disco, Colección, Claro/oscuro, Pantalla completa y Manual, y el resumen de Wi-Fi, sonido y batería.</li></ul>
<p><b>En Windows:</b> la tecla Meta también abre el menú Inicio de Windows, que queda encima. Usa el clic en el logo o <b>Alt + M</b>. En OnlineDesktop OS la tecla Meta abre solo el menú de OD.</p>`],
["💻","Modo sistema: primer arranque, archivos y llevar tus datos",`<p>En <b>OnlineDesktop OS</b> (la distro) OD es el propio sistema. Cambian tres cosas:</p>
<h4>Primer arranque y entrada</h4>
<ul><li>La primera vez aparece el <b>asistente</b>: idioma, zona horaria y teclado, y luego tu <b>usuario</b> (nombre, avatar y contraseña).</li>
<li>Las siguientes veces la pantalla de entrada pide <b>solo la contraseña</b>. Ella desbloquea el archivo del sistema (perfil, ajustes y datos de las apps), cifrado de verdad.</li>
<li>El sistema <b>guarda solo</b> en el disco del equipo. ¿Olvidaste la contraseña? No se puede recuperar, pero “Olvidé la contraseña” permite <b>borrar solo los datos del sistema de OD</b> y crear un usuario nuevo: tus archivos en disco <b>no se borran</b> y se guarda una copia del sistema antiguo.</li></ul>
<h4>Archivos reales</h4>
<ul><li>La app <b>Archivos</b> muestra las carpetas y archivos <b>de verdad</b> del equipo (Documentos, Imágenes, Música…). Lo que creas, renombras o mueves allí se hace en el disco, y lo que cambie por fuera aparece solo.</li>
<li><b>Eliminar</b> manda a la <b>Papelera</b> (se puede restaurar). Clic derecho en un archivo: <b>Abrir con el sistema</b>. Los archivos que empiezan con punto quedan ocultos y los accesos directos (enlaces) fuera de tu carpeta se ignoran, por seguridad.</li></ul>
<h4>Llevar tus datos</h4>
<ul><li><b>Tu disco › Exportar todo (.odisk):</b> junta el sistema y tus archivos (hasta 1 GB) en un único .odisk protegido por una contraseña que eliges, guardado en la carpeta <b>Exportados</b>.</li>
<li><b>Tu disco › Importar de un .odisk:</b> trae un .odisk de la versión web o de otro equipo. Eliges copiar los archivos (a <b>Importados</b>) y/o los datos del sistema (perfil, ajustes, apps), que reemplazan los actuales.</li></ul>`],
["🔐","Permisos de las apps",`<p>En la <b>aplicación de escritorio</b> y en <b>OnlineDesktop OS</b>, cuando una app o sitio pide <b>cámara, micrófono, ubicación, notificaciones, compartir pantalla</b> y similares, OD <b>pregunta con el nombre de la app</b>.</p>
<ul><li>Marca <b>Recordar mi elección</b> para no volver a preguntar.</li>
<li>En <b>Configuración › Permisos de las apps</b> ves todo lo que permitiste o negaste y puedes <b>quitar</b> cualquier respuesta, u olvidarlas todas.</li>
<li>Cada app tiene los suyos: permitir en Foco no permite en el Diario.</li></ul>`],
["⬆️","Actualizaciones seguras",`<p>En la <b>aplicación de escritorio</b> y en <b>OnlineDesktop OS</b>, <b>Configuración › Actualizaciones</b> actualiza OD sin descargar toda la app otra vez.</p>
<ul><li>Indica la <b>dirección del sitio</b> donde publicas OD (p. ej. tu GitHub Pages) y toca <b>Buscar actualización</b>.</li>
<li>OD descarga <b>solo lo que cambió</b> y <b>comprueba cada archivo</b> contra una lista (el archivo <code>update-manifest.json</code>, que va con la actualización). Si algo no coincide, <b>no se instala nada</b>.</li>
<li>Luego tocas <b>Reiniciar e instalar</b>. La versión nueva debe iniciar sin errores; si no puede, OD <b>vuelve solo a la anterior</b> y te avisa. También puedes <b>Volver a la versión anterior</b> cuando quieras.</li>
<li>Solo direcciones <b>https</b> (o localhost). Las actualizaciones cambian OD en sí; el programa de la app (Electron) cambia poco y se descarga aparte.</li></ul>`],
["📊","Administrador de tareas",`<p>En <b>OnlineDesktop OS</b>, ábrelo con <b>Ctrl + Shift + Esc</b>, desde el menú Inicio (busca "tareas") o con el atajo <b>Ctrl + Shift + Esc</b> del sistema, incluso con un programa al frente.</p>
<ul><li><b>Resumen arriba:</b> CPU, memoria, intercambio (swap), carga y tiempo encendido, cada 1,5 s.</li>
<li><b>Aplicaciones:</b> el propio OD, las apps web abiertas y cada programa nativo, con CPU, memoria e hilos sumados. <b>Ir a</b> abre su pestaña.</li>
<li><b>Procesos:</b> todos los procesos reales (por defecto solo los tuyos). Filtra por nombre o PID, haz clic en el título de la columna para ordenar. <b>Pausar</b> congela el proceso y <b>Continuar</b> lo suelta.</li>
<li><b>Rendimiento:</b> gráficos de CPU y memoria del último minuto y medio, y los 6 que más consumen.</li></ul>
<h4>Terminar y Forzar (a la manera de Linux)</h4>
<ul><li><b>Terminar</b> envía una petición educada (SIGTERM) al proceso y a todo lo que abrió. Los programas sanos se cierran solos.</li>
<li><b>Forzar</b> (pide un segundo toque) <b>congela todo el árbol</b> (SIGSTOP) y luego <b>mata todo de una vez</b> (SIGKILL), que el programa no puede ignorar. Como el padre se congela primero, nada renace. No depende de que el programa responda.</li>
<li><b>Protegidos</b> (OD se niega y dice el motivo): el proceso 1, hilos del kernel, el propio OD y quien lo inició, y procesos críticos del sistema (systemd, sway, NetworkManager…), porque tumbarían la sesión.</li>
<li><b>Zombi:</b> ya murió y solo falta que el padre lo "recoja". Matarlo no sirve; termina al padre (OD te dice cuál).</li>
<li><b>Estado "esperando disco" (D):</b> atascado en el kernel, normalmente disco o red colgados. Ni SIGKILL sale hasta que el kernel lo suelte.</li></ul>
<p>Solo en OnlineDesktop OS. Al matar un programa nativo, su pestaña avisa que se cerró y ofrece "Abrir de nuevo".</p>`],
["🧩","Programas del sistema dentro de las pestañas",`<p>En <b>OnlineDesktop OS</b>, los programas instalados en el equipo (Blender, un navegador, juegos…) aparecen en el <b>menú Inicio</b> y en <b>Inicio</b>, en la sección <b>Programas del sistema</b>. Haz clic para abrir.</p>
<ul><li>El programa se abre <b>siempre en una pestaña nueva</b> de OD, ocupando exactamente el área de la pestaña.</li>
<li><b>No sale de la pestaña</b>: no se puede arrastrar, soltar, minimizar ni redimensionar su ventana. El único cambio de tamaño es la <b>pantalla completa</b>: botón <b>Inmersión</b> o <b>Super + F</b> (el mismo atajo sale de ella).</li>
<li>Las ventanas extra del programa (avisos, elegir archivo) aparecen <b>centradas dentro de la misma pestaña</b>.</li>
<li>Si el programa se cierra o se cuelga, la pestaña avisa y ofrece <b>Abrir de nuevo</b>. Cerrar la pestaña termina el programa.</li>
<li>Cualquier ventana que aparezca sin que OD la haya abierto se vuelve una <b>pestaña nueva</b> automáticamente: nada queda suelto en la pantalla.</li>
<li>Cuando OD muestra un menú o ventana encima (menú Inicio, Configuración), el programa se aparta un instante para que se vea el menú, y vuelve al cerrarlo.</li></ul>
<h4>Atajos que funcionan con un programa al frente</h4>
<ul><li><b>Super + Espacio</b> o <b>Alt + M</b>: menú Inicio. <b>Super + H</b>: Inicio. <b>Super + Tab</b> (y Shift): pestaña siguiente/anterior. <b>Super + Q</b>: cierra la pestaña. <b>Super + F</b>: pantalla completa.</li></ul>
<p>Solo en OnlineDesktop OS. En la aplicación normal, los programas siguen abriéndose en su propia ventana.</p>`],
["🎮","Programas del ordenador",`<p>En la <b>aplicación de escritorio</b> puedes añadir <b>Blender, juegos o cualquier programa</b> como una app de OnlineDesktop.</p>
<ol><li>Abre <b>Ajustes › Gestionar apps</b> y, en <b>Programas del ordenador</b>, pulsa <b>+ Añadir programa</b>.</li>
<li>Elige el archivo (<code>blender.exe</code>, el <code>.exe</code> del juego, un acceso directo…). OnlineDesktop usa el <b>icono real</b> del programa.</li>
<li>Listo: aparece en la barra lateral y en el inicio. Un clic <b>abre el programa</b>.</li></ol>
<p><b>Cómo funciona de verdad:</b> el programa se abre en <b>su propia ventana</b>, junto a OnlineDesktop (no dentro de una pestaña). Es a propósito: los programas pesados, como Blender y los juegos 3D, usan la tarjeta gráfica directamente, y encajarlos a la fuerza dentro de otra ventana los dejaría lentos o rotos. OnlineDesktop muestra un <b>punto verde</b> mientras el programa está abierto y permite <b>cerrarlo</b> en Tareas.</p>
<p><b>Seguridad:</b> solo se abren los archivos que <b>tú elegiste</b> en el diálogo de archivos del sistema. Ninguna página o app puede lanzar otro programa.</p>
<p>Los juegos de navegador (HTML5, WebGL, Godot web…) no lo necesitan: añádelos como <b>app por enlace</b> y se abren en una pestaña.</p>`],
["🖥️","Aplicación de escritorio",`<p>OnlineDesktop también existe como <b>aplicación</b> para Windows y Linux. Es el mismo OnlineDesktop, en su propia ventana, sin las limitaciones del navegador.</p>
<h4>Qué cambia en la aplicación</h4>
<ul><li><b>Cualquier sitio se abre dentro de las apps</b>, incluso los que se niegan (Google, YouTube, GitHub, redes sociales…). Tus apps por enlace siempre se abren en marco.</li>
<li><b>WhatsApp sin extensión:</b> la app se encarga de todo. El aviso de la extensión nunca aparece.</li>
<li><b>Ressonância:</b> en Windows la fuente “Pantalla/Pestaña” captura <b>todo el sonido del ordenador</b>, sin la barra “Compartiendo…”.</li>
<li><b>Pantalla completa</b> con ${K("F11")}, <b>notificaciones del sistema</b> (los avisos de la campana aparecen aunque la app esté en segundo plano) e <b>iniciar con el ordenador</b>, en Configuración › Aplicación de escritorio.</li>
<li>La app recuerda el tamaño y la posición de la ventana, y abre una sola copia a la vez.</li></ul>
<h4>Instalar</h4>
<ol><li>Descarga el paquete de tu sistema (<code>OnlineDesktop-win-x64.zip</code> para Windows, <code>OnlineDesktop-linux-x64.zip</code> para Linux) y descomprímelo en una carpeta.</li>
<li><b>Windows:</b> abre <code>OnlineDesktop.exe</code>. Si Windows muestra “Windows protegió su PC”, pulsa <b>Más información › Ejecutar de todas formas</b> (la app aún no tiene firma digital de pago). <b>Linux:</b> abre el archivo <code>OnlineDesktop</code> de la carpeta.</li>
<li>Crea o abre tu .odisk como siempre.</li></ol>
<h4>Actualizar</h4>
<ul><li>La app trae una <b>copia de OnlineDesktop</b> y funciona sin internet. Para actualizar, descarga el paquete nuevo y reemplaza la carpeta (tu .odisk no se ve afectado).</li>
<li>Si prefieres que se actualice sola, crea el archivo <code>od-desktop.json</code> en la carpeta de datos de la app con <code>{"url":"https://TU-DIRECCION"}</code>: pasa a abrir tu OnlineDesktop publicado.</li></ul>
<h4>Límites (con sinceridad)</h4>
<ul><li><b>Servicios con protección de copia</b> (Netflix, Spotify Web, Disney+) pueden no reproducirse: la app no incluye Widevine.</li>
<li><b>El inicio de sesión de Google</b> puede rechazar navegadores embebidos. Si ocurre, usa el botón de abrir en el navegador.</li>
<li><b>Ubicación:</b> la app no tiene el servicio de ubicación de Google; Postais usa la aproximación por internet o la ciudad que elijas.</li>
<li><b>Solo Windows y Linux</b> por ahora. Cuidado con los sitios que abres: dentro de la app tienen menos barreras que en el navegador.</li></ul>`],
["🌌","Nebulosa Workspace",`<p>Programas gratuitos que funcionan en el navegador, abiertos aquí dentro: el sitio <b>nebulosaworkspace.com.br</b> se abre en la propia pestaña de OnlineDesktop, sin salir del sistema.</p>
<ul><li>Es un sitio externo, así que necesita internet. Lo que guarda (y cómo) lo decide el propio sitio.</li><li>OnlineDesktop le permite pantalla completa, audio, portapapeles, micrófono y cámara, para los programas que los usan (el navegador igualmente pide tu permiso).</li><li>Si algo no carga dentro de la pestaña, prueba a recargarla o usa el botón de abrir en ventana propia de la barra de pestañas.</li></ul>`]
]
};
})();
