# OnlineDesktop — v1.27.0

**1.27.0** — Etapa 2 do OS (desempenho e faxina): o OD mede os próprios quadros por segundo (Ctrl+Alt+F mostra o contador) e, se o PC estiver lento (menos de 24 fps), **liga o Modo leve sozinho** e avisa; o estado da placa de vídeo e a tentativa de abertura vão para `~/od-app.log`. A ISO ganhou os drivers Vulkan da AMD e da Intel e o script de abertura espera até 150 s pela primeira tentativa (com placa de vídeo), em vez de cair cedo demais na renderização por software. No **modo OS** acabou o `.odisk`: sem senha própria, sem painel de Backup, sem exportar/importar, sem tela de bloqueio (a senha do sistema chega na etapa de Segurança); o OD entra direto e guarda perfil, ajustes e dados dos apps em um arquivo comum (`od-state.json`). A lista de programas do OS esconde terminal, gerenciador de arquivos e configurações do sistema (o OD já tem os seus; saem `mousepad` e `htop` da ISO). O **Terminal virou um shell de verdade** (bash em um pseudo-terminal, com xterm.js), com botão para voltar ao console de comandos do OD; fechar e reabrir a aba reconecta na mesma sessão. A versão web não muda.

**1.26.3** — Sistema (ISO): achada a causa da tela roxa — o repositório do GitHub estava **sem um arquivo do programa de desktop (`desktop/files.js`)**, então o OD nem abria. Agora o workflow confere, antes de tudo, que o repositório está completo (`tests/repo-complete.js` + lista `tests/repo-files.json`) e diz quais arquivos faltam; o programa também não fica mais parado numa caixa de erro invisível se faltar algo.

**1.26.2** — Sistema (ISO): o OD grava as etapas da abertura em `~/od-app.log` (e o Chromium em `~/od-chromium.log`); o relatório (`od-diag.txt`) começa por um RESUMO curto; quatro tentativas de abertura (a 3ª e a 4ª sem sandbox); só um terminal de relatório (o vigia não abre outro).

**1.26.1** — Sistema (ISO): o OD agora confere se a janela **apareceu** (antes ficava só o fundo roxo do sway) e, se não aparecer em 45 s ou cair, tenta Wayland sem GPU e depois X11 (Xwayland) sem GPU; se tudo falhar, abre um terminal na tela com os relatórios em vez de encerrar a sessão.

**1.26.0** — Sistema (ISO): em máquina virtual a sessão abre pelo Xorg com o sway dentro (padrão), com queda automática para o modo direto; menu de boot com opções (modo compatível X11, direto DRM, vídeo seguro, somente terminal) e um **diagnóstico de vídeo guiado, sem digitar**; vigia que reinicia o OD sem GPU se a imagem ficar preta e abre um terminal com os relatórios.

**1.23.1** — Ao abrir um `.odisk`, qualquer erro que não fosse senha errada aparecia como "arquivo inválido"; agora mostra o erro real ("Erro ao abrir: …") e registra no console.

**1.23.0** — Etapa 5 do OS: **gerenciador de tarefas** e **receita da imagem do sistema (ISO)**. Gerenciador (Ctrl+Shift+Esc, menu Iniciar; na versão web continua o gerenciador simples de apps abertos): abas Aplicativos / Processos / Desempenho, CPU, memória, threads, Pausar/Continuar, Ir para, Fechar aba; **Encerrar** (SIGTERM na árvore) e **Forçar** (congela a árvore inteira com SIGSTOP e mata tudo de uma vez com SIGKILL, como no Linux; nada renasce); protege processo 1, kernel, o próprio OD, systemd/sway/NetworkManager…; zumbi e estado D explicados. Novos: `desktop/procs.js`, `js/od-tasks.js`. Imagem: `os/` (perfil archiso sobre o `releng` oficial, sway + OD no boot, usuário `od` com login automático, NetworkManager, áudio, Firefox, etc.), `os/build/make-iso.sh`, `.github/workflows/build-iso.yml` (gera a ISO no GitHub Actions) e `os/GUIA-VM.md` (passo a passo do VirtualBox). Testes: `tests/procs-unit.js`, `tests/tasks-suite.js`, `tests/os-static.js` (inclui montagem simulada e os scripts `od-session`/`onlinedesktop` rodando de verdade). **A ISO ainda não foi gerada nem iniciada: isso só acontece no GitHub Actions e na VM.** Imagem de teste: sudo sem senha para o usuário `od`, e o sistema ao vivo não guarda dados.

**1.22.0** — Etapa 4 do OS: **programas nativos dentro das abas** (só no OnlineDesktop OS, com o compositor sway). Os programas instalados (arquivos `.desktop`) aparecem no menu Iniciar e na Início, abrem sempre em aba nova e ficam presos ao retângulo da aba: não dá para soltar, mover, minimizar nem redimensionar; só tela cheia (Imersão ou Super+F). Diálogos do programa ficam centralizados na mesma aba; janela que o OD não abriu vira aba nova; queda do programa avisa e oferece reabrir; menus do OD por cima escondem o programa por um instante. Novos: `desktop/swayipc.js` (cliente do IPC do sway), `desktop/appentries.js` (leitor de .desktop, sem shell), `desktop/native.js` (gerenciador), `desktop/os/sway-od.conf` (atalhos globais `nop od:*`, sem atalho de mover janela), `js/od-native.js`. Testes: `tests/native-unit.js` (contra um sway falso que fala o protocolo de verdade: `tests/fakesway.js`, `tests/fakeapp.js`) e `tests/native-suite.js` (OD no Electron + sway falso). **Não testado com sway real nem com programas reais (só na VM).**

**1.21.0** — Etapa 3 do OS: **menu Iniciar/Meta** (tecla Meta, clique no logo ou Alt+M: foto de perfil que abre o perfil, Configurações/Bloquear/Energia, busca, Fixados, Abertos agora, todos os apps, atalhos e resumo de Wi-Fi/som/bateria); **modo sistema** (`OD_OS=1` ou `/etc/od-release`): primeiro boot (idioma, fuso, teclado, criação do usuário), login com senha que destrava o `system.odisk`, **Arquivos reais** no disco (`desktop/files.js`: lixeira, observação de mudanças, caminhos validados, sem seguir links para fora), redefinir senha sem apagar arquivos, **importar/exportar `.odisk`**; **permissões por app** (câmera, microfone, localização etc. com 'lembrar' e revogação em Configurações); **atualização segura** (`desktop/updater.js`, `update-manifest.json` com SHA-256, diferencial, instalação atômica, volta sozinho após 3 inícios sem confirmar, botão 'Voltar para a versão anterior'; gere o manifesto com `node desktop/scripts/make-manifest.js`). Testes novos: `files-unit`, `update-unit`, `start-suite`, `os-suite`, `perm-suite`, `update-suite`.

**1.20.0** — Etapa 2 do OS (ponte com o sistema, só no app de desktop/OS): botão de status na barra (rede, som, bateria) e **Central do sistema** (volume, brilho, Wi-Fi, Bluetooth, bateria, bloquear/suspender/reiniciar/desligar); tela **Sistema** com Som, Tela, Rede (Wi-Fi com senha, esquecer), Bluetooth (parear/conectar), Energia, Teclado, Data e hora e Sobre; aviso de bateria fraca; desligar/reiniciar pedem confirmação e salvam o disco antes (e só funcionam no OS, nunca no app comum). Backend novo `desktop/system.js` (lista fechada de comandos, sem shell, senha de Wi-Fi por stdin, entradas validadas; motores linux/windows(bateria)/mock). Testes: `tests/sys-unit.js` (analisadores + ferramentas falsas `tests/fakebin`), suíte com `--sys=mock|fake`.

**1.19.0** — Etapa 1 do OS (base e otimização): fontes embutidas (Outfit, Unbounded, M PLUS Rounded, Mochiy, Caveat; nada mais vem do Google, funciona 100% offline); papel de parede Nebulosa ~16x mais leve e qualidade adaptativa (detecta máquina sem placa de vídeo e reduz quadros/resolução sozinho; CPU parada ~41% → ~16% em teste); Ressonância só conecta ao servidor de salas ao abrir "Salas" (antes conectava ao abrir o app); correção do caminho dos fontes da Ilha de Repouso (`neonbreach` → `neon-breach`); carregamento dos scripts em paralelo (executam na ordem). Nova suíte de testes em `tests/` (`od-suite.js`: abre todos os apps, telas, manual nos 3 idiomas, temas, modo offline, privacidade; `static-check.py`: arquivos quebrados, versões, sintaxe, dependências de internet; `run-all.sh`).

**1.18.0** — Programas do computador (só no app de desktop): adicione Blender, jogos ou qualquer programa como app; abre na janela dele, ícone real, ponto verde enquanto aberto, fechar em Tarefas, só arquivos escolhidos por você (lista de permissão). Novo `js/od-programs.js`.

**1.17.0** — Aplicativo de desktop (pasta `desktop/`, Electron): abre qualquer site em quadro, WhatsApp sem extensão, som do sistema no Windows, tela cheia/F11, notificações e iniciar com o computador (Configurações › Aplicativo de desktop); ponte `js/od-native.js`; manual com a seção “Aplicativo de desktop”. Veja `desktop/LEIA-ME.txt`.

**1.16.1** — “Aparência” virou **Configurações** e absorveu os Ajustes rápidos (sons, não perturbe, menos movimento, alto contraste, tamanho do texto e ações: bloquear, aquário, tarefas, salvar, sair); o botão de ajustes rápidos foi removido; manual atualizado.

**1.16.0** — WhatsApp como app (WhatsApp Web em aba, via extensão `extension/od-embed` para Chrome/Edge: cartão de ajuda + download se ela não estiver instalada); Gerenciar apps (Aparência › Gerenciar apps: desliga apps do sistema e remove links); manual com seções WhatsApp e Gerenciar apps. Extensão 0.4.0 (ícone, botão “Este site é o meu OnlineDesktop”, ID fixo). Gere o zip da extensão com `python3 extension/build-embed-zip.py`.

**1.14.1** — App Nebulosa Workspace com o ícone oficial (hexágonos).

**1.14.0** — Nebulosa Workspace virou app fixo (abre dentro do OD, abaixo do Rádio); Rádio Nacional/MEC com o player oficial da EBC embutido (+ Nacional SP); Postais com plano B de localização (internet e busca por cidade); botão F11 no topo e botão/atalho Alt+S da tela de descanso; manual com busca e seções de todos os apps (Foco, Anime Atlas, Cine Atlas, Diário, Mural, Tá Feito, Ilha, Órbita, Neon Breach, Mini-jogos, Nebulosa).

**1.13.2** — Ressonância: corrigido o estouro de pilha (“Maximum call stack size exceeded”) quando a música demo termina e a próxima começa.

**1.13.1** — Ressonância: ícone da extensão, botões ? em cada fonte (abrem o manual no trecho certo), download da extensão (.zip) pelo manual, manual reescrito; Manual do OD ganhou seções de busca/limpar a home, Ressonância e rádio real.

**1.13.0** — Ressonância: nova fonte "Extensão" + extensão de Chrome/Edge (pasta `extension/ressonancia-audio`) que envia o som de uma guia (ex.: Spotify) sem a faixa de compartilhamento do navegador.

**1.12.2** — Ressonância: o aviso sobre a faixa de compartilhamento agora é honesto (é do navegador, não dá para esconder) e indica alternativas por sistema (Windows/Linux).

**1.12.1** — Ressonância: "modo reator" (botão ◎ ou tecla Z) esconde toda a interface e ativa a imersão do OnlineDesktop; sai com Z, Esc ou duplo clique.

**1.12.0** — Rádio: estações reais (Rádio Nacional e MEC AM, com endereço do stream editável) e adicionar a sua; Home: barra de busca com troca de buscador que abre a pesquisa numa aba (ícone do buscador + termo como título); "Limpar a home" (Alt+D) deixa só o papel de parede, relógio e mini rádio.

**1.11.1** — apps adicionados por link também podem ser favoritados (☆).

**1.11.0** — Favoritos na tela inicial (☆ em cada app), dicas flutuantes na barra lateral, "como desbloquear" nas coleções, texto de boas-vindas e aviso de multiplataforma; bichinho: balões novos, cócegas nunca ficam presas, seleção de objetos empilhados na decoração (lista + Alt+clique), casa maior com painel ao lado, diário com resumo; limpeza de código morto.

**1.10.0** — Casinha: tamanho do bichinho no canto da tela (60–200%), editor livre de decoração (38 objetos SVG com cor, tamanho, giro, espelho e camada; parede, piso, hora do dia, 5 modelos prontos, desfazer) e interface renovada (`apps/pet/room.js`).

Desktop de entretenimento no navegador: Anime Atlas, Cine Atlas, Ressonância (com o dinossauro), Mini-jogos, Diário de Bordo, Foco, Mural, Neon Breach, Órbita, Ilha de Repouso e Tá Feito e Arquivos em abas, com sistema inteiro em um arquivo .odisk criptografado (senha de verdade), manual de uso, skins, modo claro/escuro, coleção de itens, imersão por aba e salvamento automático no arquivo. Interface em português, inglês e espanhol.

## Como rodar no computador
Os apps abrem em iframes e conversam com o sistema, então **não funciona abrindo o index.html direto (file://)**. Use um servidor local:

```
cd onlinedesktop
python3 -m http.server 8080
```
Depois abra http://localhost:8080

## Publicar no GitHub Pages
Envie o conteúdo desta pasta para um repositório, em Settings → Pages escolha a branch `main` e a pasta `/ (root)`.

## Atalhos
- Alt+K: busca
- Alt+I: imersão da aba atual (Esc também sai)
- Alt+H: início
- Alt+1…9: troca de aba
- Alt+L: bloqueia a tela

## Link do Tá Feito para Windows
Quando tiver o link, adicione antes de `js/od.js` no `index.html`:
```html
<script>window.TAFEITO_WINDOWS_URL = "https://...";</script>
```

## Estrutura
- `index.html`, `css/od.css`, `js/` — o sistema (shell)
- `shared/od-bridge.js` — ponte entre o sistema e os apps
- `apps/anime-atlas`, `apps/tafeito` — apps de uso
- `apps/ressonancia` — visualizador de áudio com o jogo do dinossauro
- `apps/cine-atlas`, `apps/diario`, `apps/foco`, `apps/minijogos`, `apps/mural` — apps novos (usam `shared/od-app.css` e `shared/od-app.js`)
- `js/od-extras.js` — Conquistas (selos), cartão de perfil, eventos sazonais e clima
- `apps/neon-breach`, `apps/orbita`, `apps/ilha` — jogos independentes
- `js/od-store.js` — armazenamento do sistema (ODStore): navegador ou só memória (para o .odisk)
- `js/od-apps.js` — apps por link (ícone do site, quadro isolado, gerenciar)
- `js/od-sys.js` — busca global, continuar, ajustes rápidos, tarefas, sons e acessibilidade
- `js/od-tabs.js` — abas do topo (encolher, rolar, todas as abas, fixar, arrastar, clique direito)
- `js/od-disk.js` — formato `.odisk` (deflate nível 9 + AES-256-GCM, chave PBKDF2-SHA256 400 mil iterações), leitura por blocos
- `js/od-lock.js` — porta de entrada: abrir/criar/migrar `.odisk`, senha, sessão em memória, salvar (Ctrl+S, automático no Chromium), Sair, aviso de F5, bloqueio de tela
- `js/od-fs.js` — sistema de arquivos virtual (árvore em `od:fs`, conteúdo em blocos do .odisk, discos conectados somente leitura)
- `apps/arquivos/` — app Arquivos (pastas, prévias, lixeira, favoritos, arrastar e soltar, conectar .odisk)
- `js/od-stats.js` — estatísticas de uso (tempo por app e por dia), guardadas dentro do .odisk
- `js/od-wall.js` — papel de parede (imagem ou vídeo em loop, do .odisk ou do PC) e vidro das janelas (transparência + desfoque)
- `apps/postais/` — cartão-postal diário em aquarela (paint.js pinta tudo de uma semente + poucos textos/números; salvo só como texto no .odisk)
- `shared/pet-art.js` — desenho SVG do bichinho (olhos, corpo, acessórios) · `js/od-pet.js` — o bichinho do canto da tela (comportamento, sons, ligações com o sistema, dados em "pet:v1") · `apps/pet` — a Casinha (diário, sonhos em aquarela, coleção, closet)
- `js/od-radio.js` — motor de áudio gerativo do Rádio (Web Audio, sem arquivos) + mini rádio flutuante; interface em apps/radio
- `apps/jardim` — plantas em aquarela (paint.js) que crescem com o uso
- `apps/cine-atlas/db.js` — busca de filmes e séries (TVmaze, IMDb, TMDB opcional)
- `js/od-lockbg.js` — fundos da tela de bloqueio (Orbes, Aurora, Céu estrelado, Aquarela, Chuva) + arquivo próprio (imagem/vídeo do .odisk); o estilo do sistema também vai no cabeçalho do .odisk
- `js/od-term.js` — lógica do app Terminal (Alt+T / Ctrl+`): comandos para apps, aparência, arquivos, disco e preferências; registro de todo erro/evento (janela, apps, toasts, avisos), só em memória
- `js/od-aqua.js` — tela de descanso em aquarela recortada (stop motion a ~10 fps sobre fundo waldorf)
- `js/od-lite.js` — Modo leve (economia total): desliga papel de parede/efeitos/vidro/animações, limita apps a 30 fps e hiberna apps em segundo plano
- `shared/od-i18n.js` — tradutor em tempo real (en/es) para apps feitos só em português; cada app traz um `i18n.js` com o dicionário (Anime Atlas, Tá Feito, Ressonância)
- `js/od-tour.js` — textos da visita guiada "Primeira vez?" da tela de entrada
- `js/vendor/fflate.js` — compressão (MIT)
- `js/od-manual.js` — manual do usuário (botão Manual na barra superior)
- `js/od-intro.js` + `css/od-intro.css` — animações de entrada (uma por app; a do Anime Atlas fica dentro do próprio app)

## Itens dos jogos
Os jogos avisam o sistema com `parent.postMessage({nb:'unlock', ids:[...]})`. O sistema grava em `rz.fx.v1` e libera o item na Coleção.

## Captura de áudio no Ressonância
Dentro do OnlineDesktop o Ressonância roda num quadro (iframe). Se o navegador bloquear a captura do áudio do computador, use o botão "Abrir em janela própria" dentro do app. Firefox/FireDragon não captam o som do sistema: use "Entrada de áudio" com o dispositivo "Monitor of …".


## Sistema em um arquivo (.odisk)

O OnlineDesktop não guarda nada no navegador: ao abrir, você escolhe o `.odisk` e digita a senha; tudo roda em memória. No Chrome/Edge/Brave o arquivo é atualizado sozinho; no Firefox use Ctrl+S (baixa o arquivo novo). **Não existe recuperação de senha.** Precisa de http(s) (GitHub Pages ou `python3 -m http.server`), não funciona via `file://`.

**Modo seguro contra falhas** (opcional, no painel da nuvem): guarda no navegador uma cópia temporária *cifrada com a sua senha* das mudanças ainda não salvas; ao abrir o mesmo .odisk depois de um fechamento acidental o sistema oferece recuperá-las. Cobre os dados do sistema e dos apps, não arquivos novos enviados ao app Arquivos.


## Cache (importante no GitHub Pages)
Todos os scripts, estilos e apps são carregados com `?v=<versão>`. Ao publicar uma versão nova, troque `OD_VERSION` em `js/od-data.js` **e** o `?v=` em `index.html` e nos `apps/*/index.html` (um replace de texto resolve), senão o navegador pode mostrar arquivos antigos.
