# OnlineDesktop OS — como gerar a ISO e testar no VirtualBox

Este guia é para **testar o sistema numa máquina virtual** (um "computador de mentira" dentro do seu Windows). Nada aqui mexe no seu computador de verdade.

## 1. Gerar a ISO (o "CD de instalação" do sistema) no GitHub

Uma **ISO** é um arquivo que funciona como um CD/pendrive do sistema. Quem monta ela é o próprio GitHub, de graça:

1. Suba os arquivos do projeto no GitHub (incluindo a pasta **`.github`**, a pasta **`os`** e a pasta **`desktop`**).
   - Se o envio pela página do GitHub não aceitar a pasta `.github` (ela começa com ponto), crie o arquivo na mão: **Add file → Create new file**, digite o nome `.github/workflows/build-iso.yml` (as barras criam as pastas) e cole o conteúdo do arquivo que mandei.
2. No repositório, abra a aba **Actions**. Se pedir, clique em "I understand my workflows, go ahead and enable them".
3. À esquerda, clique em **Gerar ISO do OnlineDesktop OS**. À direita, **Run workflow → Run workflow**.
4. Espere (uns **20 a 40 minutos**). Bolinha amarela = trabalhando, verde = pronto, vermelha = deu erro (me mande uma foto da tela do erro ou o texto).
5. Clique na execução que ficou verde. No fim da página, em **Artifacts**, baixe **onlinedesktop-os-iso** (é um .zip). Extraia e você terá o arquivo **`onlinedesktop-os-….iso`** (uns 2 GB).

## 2. Criar a máquina virtual no VirtualBox

1. Instale o **VirtualBox** (virtualbox.org), se ainda não tiver.
2. **Nova** (New):
   - Nome: `OnlineDesktop OS`
   - Imagem ISO: escolha o arquivo `.iso`
   - Tipo: **Linux** · Versão: **Arch Linux (64-bit)**
   - Marque **"Pular instalação desacompanhada"** (Skip Unattended Installation), se aparecer.
3. Memória: **4096 MB** (mínimo 2048). Processadores: **2** ou mais.
4. Disco: pode criar **20 GB** (o sistema de teste roda "ao vivo" e nem usa).
5. Antes de ligar, em **Configurações**:
   - **Sistema → Placa-mãe**: marque **Habilitar EFI**.
   - **Tela**: Memória de vídeo **128 MB**, Controladora gráfica **VBoxSVGA** e **desmarque** "Habilitar aceleração 3D". (Em máquina virtual a imagem abre o OD pelo **Xorg**, o servidor de vídeo clássico, que funciona em qualquer VM. O caminho "direto" do sway dava tela preta no VirtualBox.)
   - **Rede**: NAT (padrão). O Wi-Fi do seu PC aparece na VM como "cabo", então a internet funciona sozinha.
6. Ligue. No menu, deixe o primeiro item (**OnlineDesktop OS**) e espere. Se a tela ficar preta por mais de 40 segundos, reinicie a VM e escolha no menu (setas + Enter) uma das opções de baixo:
   - **Modo compativel (X11)**: força o Xorg (é o que o primeiro item já faz em VM);
   - **Modo direto (DRM)**: o sway direto no vídeo (o que se usa em PC de verdade);
   - **Video seguro (nomodeset + X11)**: Xorg com o vídeo mais básico possível;
   - **DIAGNOSTICO de video (sem digitar nada)**: testa o Xorg (tela cinza) e o sway (tela roxa) um de cada vez e mostra na tela o que cada um achou; tire foto de cada tela;
   - **Somente terminal**: não abre interface; serve para ler os relatórios (`cat /home/od/od-session.log`).
   Se o primeiro modo falhar sozinho, o sistema tenta o outro automaticamente.

## 3. O que você deve ver

1. Textos do Linux rolando por alguns segundos (normal).
2. Uma tela roxa escura e logo o **OnlineDesktop** abre sozinho.
3. Na primeira vez aparece o **assistente de primeiro boot**: idioma, fuso, teclado, e depois o seu usuário e senha do OD.
4. Depois, é o OD normal: Início, Meta (Super+Espaço ou Alt+M) abre o menu, e no menu Iniciar aparece **Programas do sistema** (Firefox, Foot, Mousepad, mpv…). Cada um abre numa aba.

**Atalhos** (a tecla Super é a do logotipo do Windows; no VirtualBox, a tecla "Host" é a Ctrl direita para soltar o mouse):
- Super+Espaço ou Alt+M: menu Iniciar · Ctrl+Shift+Esc: Gerenciador de tarefas
- Super+F: tela cheia do programa · Super+H: Início · Super+Tab: trocar aba · Super+Q: fechar aba

> **Importante:** esta é uma imagem de **teste "ao vivo"**. Tudo que você fizer (usuário, arquivos) **some ao desligar a VM**. Guardar de verdade e instalar no disco é a Etapa 7.
> O usuário da sessão tem **sudo sem senha** só para você poder depurar na VM. A versão instalada não terá isso.

## 4. Se algo der errado

- **Relatório automático:** 25 segundos depois que a sessão abre, o sistema grava `/home/od/od-diag.txt` (placa de vídeo, saídas do sway, processos). Se algo falhar, o `cat` desse arquivo e do `od-session.log` dizem o que houve.
- **Tela preta ou volta para um texto de login:** espere 20 segundos. Se persistir, aperte **Ctrl+Alt+F2** (no VirtualBox: *Entrada → Teclado → Inserir Ctrl+Alt+F2*), entre como **root** (sem senha) e rode:
  `cat /home/od/od-session.log`
  Tire uma foto/captura dessa tela e me mande.
- **Tela muito pequena ou cortada:** *Tela → Escala* ou, na VM, ajuste em *Exibir → Modo de tela virtual*.
- **Lento:** dê mais CPUs e 4 GB+ de memória; confirme VBoxSVGA e 3D desligado; sem aceleração de vídeo, o OD roda por software (mais lento que num PC real).
- **O OD reabre sozinho em modo "sem GPU":** é de propósito quando a primeira tentativa cai. Fica mais lento, mas funciona.
- Para voltar ao terminal 1 (a sessão): **Ctrl+Alt+F1**.

## 5. O que ainda não existe (vem nas próximas etapas)
- Instalar no disco e guardar seus dados entre reinicializações (Etapa 7).
- Teste de programas pesados com GPU de verdade.
