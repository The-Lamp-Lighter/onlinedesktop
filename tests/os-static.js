/* imagem do sistema: verificações estáticas e funcionais da receita (a ISO em si só se monta no GitHub Actions) */
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const ROOT = path.resolve(__dirname, ".."), P = path.join(ROOT, "os/profile"), AR = path.join(P, "airootfs");
let fails = 0; const ck = (n, ok, x) => { console.log((ok ? "  ok  " : "  FALHA ") + n + (ok ? "" : " -> " + JSON.stringify(x))); if (!ok) fails++; };
const rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const lines = f => rd(f).split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("#"));

/* ----- pacotes ----- */
const pk = lines("os/profile/packages.od");
ck("pacotes: nomes válidos e sem repetição", pk.every(p => /^[a-z0-9@._+-]+$/.test(p)) && new Set(pk).size === pk.length, pk.filter((p, i) => pk.indexOf(p) !== i));
const need = ["sway", "xorg-xwayland", "mesa", "pipewire", "pipewire-pulse", "wireplumber", "networkmanager", "bluez", "bluez-utils", "brightnessctl", "polkit", "sudo", "gtk3", "nss", "alsa-lib", "noto-fonts", "noto-fonts-emoji", "foot"];
ck("pacotes: tem tudo que o OD e a ponte do sistema usam", need.every(n => pk.includes(n)), need.filter(n => !pk.includes(n)));

/* ----- permissões ----- */
const perms = lines("os/profile/file_permissions.txt").map(l => l.split(/\s+/));
ck("permissões: formato dono:grupo:modo", perms.every(([p, m]) => p.startsWith("/") && /^\d+:\d+:[0-7]{3,4}$/.test(m)), perms);
const gen = new Set(["/opt/onlinedesktop/OnlineDesktop", "/opt/onlinedesktop/chrome-sandbox"]);
ck("permissões: cada caminho existe na imagem (ou é do app empacotado)", perms.every(([p]) => gen.has(p) || fs.existsSync(path.join(AR, p))), perms.filter(([p]) => !gen.has(p) && !fs.existsSync(path.join(AR, p))));
const must = ["/usr/local/bin/od-watch", "/usr/local/bin/od-boot-diag", "/usr/local/bin/od-session", "/usr/local/bin/od-x11", "/usr/local/bin/od-diag", "/usr/local/bin/onlinedesktop", "/etc/sudoers.d/10-od", "/opt/onlinedesktop/chrome-sandbox"];
ck("permissões: scripts executáveis, sudoers 0440, sandbox do Electron SUID", must.every(m => perms.find(x => x[0] === m)) && perms.find(x => x[0] === "/etc/sudoers.d/10-od")[1] === "0:0:440" && perms.find(x => x[0] === "/opt/onlinedesktop/chrome-sandbox")[1] === "0:0:4755");
ck("scripts do airootfs existem (o bit de execução vem do file_permissions.txt, pois o upload pela web o perde)", ["usr/local/bin/od-session", "usr/local/bin/onlinedesktop"].every(f => fs.existsSync(path.join(AR, f))));

/* ----- sintaxe de scripts ----- */
for (const f of ["os/build/make-iso.sh", "os/profile/airootfs/usr/local/bin/od-diag", "os/profile/airootfs/usr/local/bin/od-session", "os/profile/airootfs/usr/local/bin/od-x11", "os/profile/airootfs/usr/local/bin/od-watch", "os/profile/airootfs/usr/local/bin/od-boot-diag", "os/profile/airootfs/usr/local/bin/onlinedesktop", "os/profile/airootfs/usr/share/od/skel/bash_profile", "os/profile/airootfs/usr/share/od/skel/bashrc"]) {
  let ok = true, err = ""; try { cp.execFileSync("bash", ["-n", path.join(ROOT, f)], { stdio: "pipe" }); } catch (e) { ok = false; err = String(e.stderr); }
  ck("sintaxe bash: " + f, ok, err);
}
const polk = rd("os/profile/airootfs/etc/polkit-1/rules.d/50-od.rules");
let pOk = true; try { new Function("polkit", polk); } catch (e) { pOk = false; }
ck("regra do polkit: JavaScript válido e só para o grupo wheel", pOk && /isInGroup\("wheel"\)/.test(polk) && /login1/.test(polk) && /NetworkManager/.test(polk));
const polkRes = []; new Function("polkit", polk)({ addRule: f => polkRes.push(f), Result: { YES: "yes" } });
const decide = (id, grp) => polkRes[0]({ id }, { isInGroup: g => g === grp });
ck("regra do polkit: libera desligar/Wi-Fi para wheel e nada além disso", decide("org.freedesktop.login1.power-off", "wheel") === "yes" && decide("org.freedesktop.NetworkManager.settings.modify.system", "wheel") === "yes" && decide("org.freedesktop.login1.power-off", "users") === undefined && decide("org.freedesktop.packagekit.system-update", "wheel") === undefined);

/* ----- unidades e usuários do sistema ----- */
const ag = rd("os/profile/airootfs/etc/systemd/system/getty@tty1.service.d/autologin.conf");
ck("autologin: zera o ExecStart e entra como od", /^ExecStart=$/m.test(ag) && /--autologin od /.test(ag) && ag.indexOf("ExecStart=\n") < ag.indexOf("ExecStart=-"));
const su = lines("os/profile/airootfs/etc/sysusers.d/od.conf");
ck("sysusers: usuário od uid 1000 nos grupos certos", su.some(l => /^u od 1000 /.test(l)) && ["wheel", "audio", "video", "input", "render"].every(g => su.includes("m od " + g)) && ["wheel", "audio", "video", "input", "render"].every(g => su.includes("g " + g + " -")), su);
ck("tmpfiles: home do od copiado do molde", lines("os/profile/airootfs/etc/tmpfiles.d/od.conf").some(l => /^C \/home\/od 0750 od od - \/usr\/share\/od\/skel$/.test(l)));
ck("molde da home inicia a sessão só no terminal 1", /tty1/.test(rd("os/profile/airootfs/usr/share/od/skel/bash_profile")) && /od-session/.test(rd("os/profile/airootfs/usr/share/od/skel/bash_profile")));
ck("sudoers de teste está marcado como só da imagem de teste", /IMAGEM DE TESTE/.test(rd("os/profile/airootfs/etc/sudoers.d/10-od")));

/* ----- sway: atalhos conhecidos pelo OD, sem mover janelas ----- */
const sway = rd("desktop/os/sway-od.conf"), keys = (rd("desktop/native.js").match(/const KEYS = new Set\(\[([^\]]*)\]\)/) || [])[1].match(/"[a-z]+"/g).map(s => s.slice(1, -1));
const bound = [...sway.matchAll(/^bindsym\s+.*nop od:([a-z]+)\s*$/gm)].map(m => m[1]);
ck("sway: todos os atalhos nop od:* são conhecidos pelo OD", bound.length >= 7 && bound.every(b => keys.includes(b)), { bound, keys });
ck("sway: cada ação do OD (meta, fullscreen, close, next, prev, home, tasks) tem atalho", ["meta", "fullscreen", "close", "next", "prev", "home", "tasks"].every(k => bound.includes(k)));
ck("sway: sem atalho para mover/redimensionar janela (regra de ouro)", !/floating_modifier\s+\S/.test(sway.replace(/^\s*#.*$/gm, "")) && !/^\s*(mode|bindsym[^\n]*(resize|move |floating))/m.test(sway.replace(/^\s*#.*$/gm, "").replace(/nop od:[a-z]+/g, "")));
ck("sway: só nop od:* e nada de exec/comando de sistema em atalho", [...sway.matchAll(/^bindsym\s.*$/gm)].every(m => /nop od:[a-z]+\s*$/.test(m[0])));
ck("sway: abre o OD pelo script e sem barra/título/borda", /^exec \/usr\/local\/bin\/onlinedesktop$/m.test(sway) && /default_border none/.test(sway) && /titlebar_border_thickness 0/.test(sway));

/* ----- receita da ISO ----- */
const mk = rd("os/build/make-iso.sh");
ck("make-iso: parte do perfil releng oficial e usa mkarchiso", /configs\/releng/.test(mk) && /mkarchiso -v/.test(mk));
ck("make-iso: tira ssh/networkd e liga NetworkManager+bluetooth", /sshd/.test(mk) && /systemd-networkd/.test(mk) && /NetworkManager\.service bluetooth\.service/.test(mk));
ck("make-iso: instala o sway-od.conf em /etc/sway/od.conf e o OD em /opt/onlinedesktop", /sway-od\.conf" "\$AR\/etc\/sway\/od\.conf"/.test(mk) && /\$AR\/opt\/onlinedesktop/.test(mk));
ck("make-iso: troca o texto do menu, NÃO força nomodeset na entrada padrão e cria entradas extras (x11, drm, vídeo seguro, terminal)", /s\/Arch Linux install medium\/OnlineDesktop OS\/g/.test(mk) && !/s\/archisobasedir=%INSTALL_DIR%\/nomodeset/.test(mk) && /od\.mode=x11/.test(mk) && /od\.mode=drm/.test(mk) && /od\.mode=shell/.test(mk) && /nomodeset od\.mode=x11/.test(mk) && !/archisolabel/.test(mk));
const profileOd = "/etc/sway/od.conf"; ck("od-session usa o mesmo caminho do sway conf", rd("os/profile/airootfs/usr/local/bin/od-session").includes(profileOd));

/* ----- workflow ----- */
const wf = rd(".github/workflows/build-iso.yml"); let y = null; try { y = JSON.parse(cp.execFileSync("python3", ["-c", "import sys,yaml,json;print(json.dumps(yaml.safe_load(open(sys.argv[1]))))", path.join(ROOT, ".github/workflows/build-iso.yml")]).toString()); } catch (e) {}
ck("workflow: YAML válido, disparo manual, job com os passos certos", y && y.jobs && y.jobs.iso && (y.on || y[true]).workflow_dispatch !== undefined && y.jobs.iso.steps.length >= 6, y && Object.keys(y));
ck("workflow: roda os testes estáticos, empacota o Electron, monta no archlinux e sobe a ISO", /node tests\/os-static\.js/.test(wf) && /npm run pack:linux/.test(wf) && /archlinux:latest/.test(wf) && /--privileged/.test(wf) && /upload-artifact@v4/.test(wf) && /\*\.iso/.test(wf));
ck("workflow: permissões mínimas (só leitura)", /contents: read/.test(wf));
ck("workflow: a pasta de saída do pack:linux é a que o make-iso espera", /OnlineDesktop-linux-x64/.test(wf) && /os\/build\/out\/onlinedesktop/.test(wf) && /os\/build\/out\/onlinedesktop/.test(mk));
ck("a pasta os/ não entra no app nem no manifesto de atualização", /"os"/.test(rd("desktop/scripts/sync-web.js")) && /"os"/.test(rd("desktop/scripts/make-manifest.js")));

/* ----- scripts rodados de verdade, com sway/OD falsos ----- */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "odsess-")), bin = path.join(tmp, "bin"); fs.mkdirSync(bin);
const run = (script, env, args) => cp.spawnSync("bash", [path.join(AR, "usr/local/bin", script), ...(args || [])], { env: Object.assign({ PATH: bin + ":" + process.env.PATH, HOME: tmp }, env), encoding: "utf8", timeout: 20000 });
/* o programa empacotado precisa de TODOS os arquivos que o main.js pede (faltar um, como o files.js, deixa o OD sem janela) */
{
  const dd = path.join(ROOT, "desktop"); const miss = [];
  for (const f of fs.readdirSync(dd).filter(x => /\.js$/.test(x))) for (const m of fs.readFileSync(path.join(dd, f), "utf8").matchAll(/require\("\.\/([\w.-]+)"\)/g)) if (!fs.existsSync(path.join(dd, m[1].endsWith(".js") ? m[1] : m[1] + ".js"))) miss.push(f + " -> " + m[1]);
  ck("desktop: todo require(\"./x\") do Electron tem o arquivo correspondente", miss.length === 0, miss);
  const wf = fs.readFileSync(path.join(ROOT, ".github/workflows/build-iso.yml"), "utf8");
  ck("workflow: confere que o repositório está completo ANTES de tudo (tests/repo-complete.js)", /repo-complete\.js/.test(wf) && wf.indexOf("repo-complete.js") < wf.indexOf("os-static.js"), wf.slice(0, 200));
  ck("repo-complete.js existe e a lista tests/repo-files.json inclui o desktop/files.js", fs.existsSync(path.join(ROOT, "tests/repo-complete.js")) && /"desktop\/files\.js"/.test(fs.readFileSync(path.join(ROOT, "tests/repo-files.json"), "utf8")));
  const mj = fs.readFileSync(path.join(dd, "main.js"), "utf8");
  ck("main.js: erro antes de ficar pronto não deixa caixa de erro parada (sai com erro e grava no od-app.log)", /od_booted/.test(mj) && /app\.exit\(1\)/.test(mj) && mj.indexOf("od_booted = false") < mj.indexOf('require("./files")'));
}
/* onlinedesktop: confere que a janela apareceu; sem janela/queda -> próxima tentativa (wayland+GPU, wayland sem GPU, x11 sem GPU); tudo falhou -> terminal com relatório */
const fakeApp = path.join(tmp, "app.sh"), cnt = path.join(tmp, "n"), flagsLog = path.join(tmp, "flags"), msgLog = path.join(tmp, "msg"), winF = path.join(tmp, "win");
fs.writeFileSync(path.join(tmp, "swaymsg"), `#!/bin/bash\nif [ "$1" = -t ]; then [ -f "${winF}" ] && echo '"app_id": "OnlineDesktop"'; exit 0; fi\necho "$@" >> "${msgLog}"\n`, { mode: 0o755 });
fs.writeFileSync(path.join(bin, "systemd-detect-virt"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
/* comportamentos por tentativa: ok = abre janela e sai 0 | win = abre janela e fica 1s e sai com o código | crash = sai 1 na hora | nowin = nunca abre janela (fica pendurado) */
const mkApp = beh => fs.writeFileSync(fakeApp, `#!/bin/bash\nn=$(cat "${cnt}" 2>/dev/null || echo 0); n=$((n+1)); echo $n > "${cnt}"; echo "$@" >> "${flagsLog}"\nb=(${beh}); case "\${b[$((n-1))]}" in\n ok) touch "${winF}"; sleep 0.3; exit 0;;\n crash) exit 1;;\n nowin) sleep 30; exit 0;;\n wincrash) touch "${winF}"; sleep 0.3; exit 1;;\nesac\n`, { mode: 0o755 });
const reset = () => { for (const f of [cnt, flagsLog, msgLog, winF]) try { fs.unlinkSync(f); } catch (e) {} };
const E = (x) => Object.assign({ OD_APP: fakeApp, OD_SWAYMSG: path.join(tmp, "swaymsg"), OD_WIN_TIMEOUT: "2", OD_DIAG: "/bin/true", OD_HOLD: "0" }, x || {});
const fls = () => fs.existsSync(flagsLog) ? fs.readFileSync(flagsLog, "utf8").trim().split("\n") : [], msgs = () => fs.existsSync(msgLog) ? fs.readFileSync(msgLog, "utf8") : "";
reset(); mkApp("ok"); let r = run("onlinedesktop", E());
ck("onlinedesktop: janela aparece e sai normal -> abre uma vez só (Wayland com GPU) e pede ao sway para encerrar a sessão", r.status === 0 && fls().length === 1 && fls()[0].startsWith("--ozone-platform=wayland ") && !fls()[0].includes("--disable-gpu") && msgs().trim() === "exit", [r.stdout, r.stderr, fls(), msgs()]);
reset(); mkApp("nowin ok"); r = run("onlinedesktop", E());
ck("onlinedesktop: janela NÃO aparece (tela roxa) -> mata e reabre sem GPU, que funciona", fls().length === 2 && !fls()[0].includes("--disable-gpu") && fls()[1].startsWith("--ozone-platform=wayland --disable-gpu") && /não apareceu/.test(r.stdout) && msgs().trim() === "exit", [r.stdout, fls()]);
reset(); mkApp("nowin nowin ok"); r = run("onlinedesktop", E());
ck("onlinedesktop: sem janela duas vezes -> 3ª tentativa sem GPU e sem sandbox; na 4ª, X11 (Xwayland)", fls().length === 3 && fls()[2].startsWith("--ozone-platform=wayland --disable-gpu --no-sandbox") && msgs().trim() === "exit", fls());
reset(); mkApp("nowin nowin nowin ok"); r = run("onlinedesktop", E());
ck("onlinedesktop: a 4ª tentativa usa X11 sem GPU e sem sandbox, e pede ao Chromium para gravar o relatório em arquivo", fls().length === 4 && fls()[3].startsWith("--ozone-platform=x11 --disable-gpu --no-sandbox") && /--enable-logging=file --log-file=\S*od-chromium\.log/.test(fls()[3]), fls());
reset(); mkApp("crash ok"); r = run("onlinedesktop", E());
ck("onlinedesktop: queda imediata também passa para a tentativa sem GPU", fls().length === 2 && fls()[1].includes("--disable-gpu"), fls());
reset(); mkApp("wincrash ok"); r = run("onlinedesktop", E());
ck("onlinedesktop: cai depois de abrir a janela -> reabre (mudando de modo)", fls().length === 2, fls());
reset(); mkApp("nowin nowin nowin nowin"); r = run("onlinedesktop", E());
ck("onlinedesktop: as 4 tentativas falham -> NÃO encerra a sessão: abre terminal (foot) com os relatórios", fls().length === 4 && /exec foot/.test(msgs()) && /less ~\/od-diag\.txt/.test(msgs()) && !/^exit$/m.test(msgs()), [fls(), msgs()]);
reset(); mkApp("ok"); r = run("onlinedesktop", E({ OD_SWAYMSG: "/bin/false" }));
ck("onlinedesktop: se o sway não responde a consultas, não julga pela janela (só pelo código de saída) e não trava", r.status === 0 && fls().length === 1, [r.stdout, r.stderr]);
/* onlinedesktop em máquina virtual: já abre sem GPU */
fs.writeFileSync(path.join(bin, "systemd-detect-virt"), "#!/bin/sh\n[ \"$1\" = \"-q\" ] && exit 0\necho oracle\n", { mode: 0o755 });
reset(); mkApp("ok"); run("onlinedesktop", E());
ck("onlinedesktop: em VM abre direto com --disable-gpu", fls()[0].startsWith("--ozone-platform=wayland --disable-gpu"), fls());
reset(); mkApp("nowin ok"); run("onlinedesktop", E());
ck("onlinedesktop: em VM, sem janela a 2ª tentativa também é sem GPU", fls().length === 2 && fls()[1].startsWith("--ozone-platform=wayland --disable-gpu"), fls());
fs.writeFileSync(path.join(bin, "systemd-detect-virt"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
/* od-session: modos x11/drm/shell, queda -> tenta o outro, log e código de saída */
const fsway = path.join(tmp, "sway"); fs.writeFileSync(fsway, `#!/bin/bash\necho "SWAY ARGS=$@ TYPE=$XDG_SESSION_TYPE DESK=$XDG_CURRENT_DESKTOP WLR=$WLR_NO_HARDWARE_CURSORS SOFT=$WLR_RENDERER_ALLOW_SOFTWARE RENDERER=$WLR_RENDERER BACKENDS=$WLR_BACKENDS RUNDIR=$XDG_RUNTIME_DIR"\nexit \${SWAY_RC:-3}\n`, { mode: 0o755 });
const fxinit = path.join(tmp, "xinit"); fs.writeFileSync(fxinit, `#!/bin/bash\necho "XINIT ARGS=$@"\nexit \${XINIT_RC:-4}\n`, { mode: 0o755 });
const setVirt = v => fs.writeFileSync(path.join(bin, "systemd-detect-virt"), v ? "#!/bin/sh\n[ \"$1\" = \"-q\" ] && exit 0\necho " + v + "\n" : "#!/bin/sh\nexit 1\n", { mode: 0o755 });
const sess = (env) => { const lgp = path.join(tmp, "session.log"); try { fs.unlinkSync(lgp); } catch (e) {} const rr = run("od-session", Object.assign({ OD_SWAY: fsway, OD_XINIT: fxinit, OD_SESSION_LOG: lgp, OD_CMDLINE: path.join(tmp, "cmdline"), OD_DIAG: "/bin/true", OD_WATCH: "/bin/true", OD_SHELL: "true", OD_FAIL_PAUSE: "0", OD_MIN_UP: "0" }, env)); return { r: rr, lg: fs.existsSync(lgp) ? fs.readFileSync(lgp, "utf8") : "" }; };
fs.writeFileSync(path.join(tmp, "cmdline"), "BOOT_IMAGE=/arch/boot/x86_64/vmlinuz-linux archisobasedir=arch quiet\n");
setVirt("oracle"); let q = sess({});
ck("od-session: em máquina virtual o padrão é o modo X11 (Xorg), via xinit com o od-x11", /modo: x11/.test(q.lg) && /XINIT ARGS=\/usr\/local\/bin\/od-x11 -- \/usr\/bin\/Xorg :0 vt1 -keeptty -nolisten tcp -noreset/.test(q.lg), q.lg);
q = sess({ XINIT_RC: "0", OD_MIN_UP: "0" }); ck("od-session: X11 que termina bem (usuário saiu) devolve 0 e não tenta o outro modo", q.r.status === 0 && !/SWAY ARGS/.test(q.lg), q.lg);
q = sess({ XINIT_RC: "1" }); ck("od-session: X11 que falha cai sozinho para o modo DRM (sway direto) com cursor/renderização por software", /\[x11\] terminou com código 1/.test(q.lg) && /SWAY ARGS=--config \/etc\/sway\/od\.conf TYPE=wayland DESK=sway WLR=1 SOFT=1 RENDERER=pixman/.test(q.lg), q.lg);
q = sess({ XINIT_RC: "1", SWAY_RC: "1" }); ck("od-session: se os dois modos falham, avisa no log e devolve erro (sem laço eterno)", q.r.status === 1 && /Nenhum modo gráfico funcionou/.test(q.lg), q.lg);
q = sess({ XINIT_RC: "0", OD_MIN_UP: "9999" }); ck("od-session: modo que cai em segundos (mesmo com código 0) também tenta o outro", /tentando o modo drm/.test(q.lg), q.lg);
fs.writeFileSync(path.join(tmp, "cmdline"), "archisobasedir=arch od.mode=drm quiet\n"); q = sess({ SWAY_RC: "0", XINIT_RC: "9" });
ck("od-session: od.mode=drm no boot força o sway direto (mesmo em VM) e não usa o xinit", /modo: drm/.test(q.lg) && /SWAY ARGS/.test(q.lg) && !/XINIT ARGS/.test(q.lg) && q.r.status === 0, q.lg);
fs.writeFileSync(path.join(tmp, "cmdline"), "archisobasedir=arch nomodeset od.mode=x11\n"); q = sess({ XINIT_RC: "0" }); ck("od-session: od.mode=x11 (entrada 'vídeo seguro' junto com nomodeset) usa o Xorg", /modo: x11/.test(q.lg) && /XINIT ARGS/.test(q.lg), q.lg);
fs.writeFileSync(path.join(tmp, "cmdline"), "archisobasedir=arch od.mode=shell\n"); q = sess({}); ck("od-session: od.mode=shell não abre interface nenhuma (fica no terminal)", q.r.status === 0 && !/XINIT ARGS|SWAY ARGS/.test(q.lg) && /Modo terminal/.test(q.lg), q.lg);
fs.writeFileSync(path.join(tmp, "cmdline"), "archisobasedir=arch od.mode=bobagem\n"); q = sess({ SWAY_RC: "0" }); ck("od-session: modo desconhecido vira drm (não trava)", /usando drm/.test(q.lg), q.lg);
fs.writeFileSync(path.join(tmp, "cmdline"), "archisobasedir=arch quiet\n"); setVirt(null); q = sess({ SWAY_RC: "0" });
ck("od-session: em máquina real o padrão é DRM direto e NÃO liga o modo de software", /modo: drm/.test(q.lg) && /SWAY ARGS=--config \/etc\/sway\/od\.conf TYPE=wayland DESK=sway WLR= SOFT= RENDERER=/.test(q.lg) && !/XINIT ARGS/.test(q.lg), q.lg);
q = sess({ OD_MODE: "x11", XINIT_RC: "0" }); ck("od-session: OD_MODE no ambiente sobrepõe a detecção", /modo: x11/.test(q.lg));
setVirt("oracle");
fs.writeFileSync(path.join(tmp, "cmdline"), "archisobasedir=arch od.mode=diag\n");
const fbd = path.join(tmp, "bootdiag"); fs.writeFileSync(fbd, "#!/bin/sh\necho DIAG-RODOU\n", { mode: 0o755 });
q = sess({ OD_BOOT_DIAG: fbd }); ck("od-session: od.mode=diag roda o diagnóstico guiado, não abre OD e termina num terminal (não reinicia o login em laço)", q.r.status === 0 && !/XINIT ARGS|SWAY ARGS/.test(q.lg) && /modo: diag/.test(q.lg), q.lg);
fs.writeFileSync(path.join(tmp, "cmdline"), "archisobasedir=arch quiet\n");
/* od-x11: ajusta a saída do sway ao tamanho da tela do Xorg e repassa o código do sway */
{
  const xb = path.join(tmp, "xbin"); fs.mkdirSync(xb); const ml = path.join(tmp, "x11.msgs"), xl = path.join(tmp, "x11.sway");
  fs.writeFileSync(path.join(xb, "xdpyinfo"), "#!/bin/sh\necho '  dimensions:    1366x768 pixels (361x203 millimeters)'\n", { mode: 0o755 });
  fs.writeFileSync(path.join(xb, "xsetroot"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  const rt = path.join(tmp, "xrun"); fs.mkdirSync(rt, { recursive: true });
  fs.writeFileSync(path.join(xb, "sway"), `#!/bin/bash\necho "BACKENDS=$WLR_BACKENDS OUTS=$WLR_X11_OUTPUTS RENDERER=$WLR_RENDERER ARGS=$@" > "${xl}"\npython3 -c "import socket,os,sys;p=sys.argv[1];s=socket.socket(socket.AF_UNIX);s.bind(p);import time;time.sleep(1.2)" "${rt}/sway-ipc.$(id -u).$$.sock" &\nsleep 1.5\nexit 5\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(xb, "swaymsg"), `#!/bin/sh\necho "$@" >> "${ml}"\nexit 0\n`, { mode: 0o755 });
  const rx = cp.spawnSync("bash", [path.join(AR, "usr/local/bin/od-x11")], { env: Object.assign({}, process.env, { PATH: xb + ":" + process.env.PATH, XDG_RUNTIME_DIR: rt, OD_SWAY: path.join(xb, "sway"), OD_SWAYMSG: path.join(xb, "swaymsg") }), encoding: "utf8", timeout: 20000 });
  ck("od-x11: abre o sway com backend X11, uma saída e renderização por software", fs.existsSync(xl) && /BACKENDS=x11 OUTS=1 RENDERER=pixman ARGS=--config \/etc\/sway\/od\.conf/.test(fs.readFileSync(xl, "utf8")), [rx.stdout, rx.stderr]);
  ck("od-x11: ajusta a saída do sway ao tamanho da tela do Xorg (1366x768) e devolve o código do sway", fs.existsSync(ml) && /-s .*sway-ipc\.\d+\.\d+\.sock output \* resolution 1366x768/.test(fs.readFileSync(ml, "utf8")) && rx.status === 5, [rx.status, fs.existsSync(ml) && fs.readFileSync(ml, "utf8")]);
}
/* od-boot-diag: roda os 4 passos com Xorg/sway falsos, sem pausas, e junta o relatório */
{
  const db = path.join(tmp, "dbin"); fs.mkdirSync(db); const o = path.join(tmp, "bd.txt");
  fs.writeFileSync(path.join(db, "xinit"), "#!/bin/bash\nwhile [ $# -gt 0 ]; do [ \"$1\" = -logfile ] && { shift; echo '(EE) Failed to load module \"vboxvideo\"' > \"$1\"; echo '(II) modeset(0): Using default' >> \"$1\"; }; shift; done\nexit 0\n", { mode: 0o755 });
  fs.writeFileSync(path.join(db, "sway"), "#!/bin/bash\necho '[ERROR] [wlr] [backend/drm/atomic.c:81] connector Virtual-1: Atomic commit failed: Device or resource busy' >&2\nsleep 0.1\n", { mode: 0o755 });
  const rr = cp.spawnSync("bash", [path.join(AR, "usr/local/bin/od-boot-diag")], { env: Object.assign({}, process.env, { PATH: db + ":" + bin + ":" + process.env.PATH, HOME: tmp, OD_BD_OUT: o, OD_BD_PAUSE: "0", OD_BD_SECS: "1", XDG_RUNTIME_DIR: tmp }), encoding: "utf8", timeout: 30000 });
  const tx = fs.existsSync(o) ? fs.readFileSync(o, "utf8") : "";
  ck("od-boot-diag: faz os 4 passos e relata erro do Xorg e do sway no relatório", rr.status === 0 && /DIAGNOSTICO 1\/4/.test(tx) && /DIAGNOSTICO 2\/4/.test(tx) && /resultado do Xorg \(codigo 0\)/.test(tx) && /Failed to load module "vboxvideo"/.test(tx) && /Atomic commit failed/.test(tx) && /CINZA/.test(tx) && /ROXA/.test(tx), [rr.status, rr.stderr, tx.slice(0, 600)]);
}
/* od-watch: imagem preta/sem janela -> reinicia o OD; se continuar ruim -> abre terminal com relatórios */
{
  const wb = path.join(tmp, "wbin"); fs.mkdirSync(wb); const wl = path.join(tmp, "watch.log"), ml = path.join(tmp, "watch.msgs"), st = path.join(tmp, "watch.state");
  fs.writeFileSync(path.join(wb, "grim"), `#!/bin/bash\nm=$(cat "${st}.mode" 2>/dev/null || echo ok)\nprintf 'P6\\n40 40\\n255\\n'\nif [ "$m" = ok ]; then head -c 4800 /dev/zero | tr '\\0' '\\100'; else head -c 4800 /dev/zero; fi\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(wb, "swaymsg"), `#!/bin/bash\necho "$@" >> "${ml}"\nif [ "$1" = -t ]; then [ -f "${st}.win" ] && echo '"app_id": "OnlineDesktop"'; fi\nexit 0\n`, { mode: 0o755 });
  const runW = (mode, win) => { for (const f of [wl, ml, st + ".mode", st + ".win"]) try { fs.unlinkSync(f); } catch (e) {} fs.writeFileSync(st + ".mode", mode); if (win) fs.writeFileSync(st + ".win", "1");
    const rw = cp.spawnSync("bash", [path.join(AR, "usr/local/bin/od-watch")], { env: Object.assign({}, process.env, { PATH: wb + ":" + process.env.PATH, OD_WATCH_LOG: wl, OD_WATCH_DELAY: "0", OD_WATCH_WAIT: "0", OD_GRIM: path.join(wb, "grim"), OD_SWAYMSG: path.join(wb, "swaymsg"), OD_DIAG: "/bin/true", OD_APP_PATTERN: "nada-aqui-xyz", XDG_RUNTIME_DIR: tmp, HOME: tmp }), encoding: "utf8", timeout: 20000 });
    return { rw, lg: fs.existsSync(wl) ? fs.readFileSync(wl, "utf8") : "", ms: fs.existsSync(ml) ? fs.readFileSync(ml, "utf8") : "" }; };
  let w = runW("ok", true); ck("od-watch: imagem com brilho e janela do OD -> não mexe em nada", /tudo certo/.test(w.lg) && !/foot/.test(w.ms), w.lg);
  w = runW("preto", true); ck("od-watch: imagem toda preta -> reinicia o OD e, se continuar preta, abre o terminal com relatórios (foot)", /reiniciando o OD/.test(w.lg) && /continua ruim/.test(w.lg) && /exec foot/.test(w.ms), [w.lg, w.ms]);
  w = runW("ok", false); ck("od-watch: imagem ok mas sem janela do OD -> também age", /janela_OD=nao/.test(w.lg) && /reiniciando o OD/.test(w.lg), w.lg);
}
/* de ponta a ponta com programas REAIS (só se existirem na máquina de teste): xinit + Xvfb + sway no backend x11 */
/* ----- montagem simulada: roda o make-iso.sh de verdade contra um "releng" de mentira, com pacman/mkarchiso falsos ----- */
{
  const sim = fs.mkdtempSync(path.join(os.tmpdir(), "odiso-")), rel = path.join(sim, "releng"), fb = path.join(sim, "bin"), repo = path.join(sim, "repo"), out = path.join(sim, "out");
  fs.mkdirSync(fb); fs.mkdirSync(path.join(rel, "airootfs/etc/systemd/system/multi-user.target.wants"), { recursive: true }); fs.mkdirSync(path.join(rel, "airootfs/etc/systemd/network"), { recursive: true }); fs.mkdirSync(path.join(rel, "airootfs/etc/ssh/sshd_config.d"), { recursive: true });
  fs.mkdirSync(path.join(rel, "airootfs/etc/systemd/system/network-online.target.wants"), { recursive: true }); fs.mkdirSync(path.join(rel, "airootfs/etc/systemd/system/sockets.target.wants"), { recursive: true }); fs.mkdirSync(path.join(rel, "airootfs/root"), { recursive: true });
  fs.mkdirSync(path.join(rel, "syslinux")); fs.mkdirSync(path.join(rel, "efiboot/loader/entries"), { recursive: true });
  for (const u of ["sshd", "systemd-networkd", "iwd", "vboxservice"]) fs.symlinkSync("/usr/lib/systemd/system/" + u + ".service", path.join(rel, "airootfs/etc/systemd/system/multi-user.target.wants", u + ".service"));
  fs.writeFileSync(path.join(rel, "airootfs/etc/motd"), "bem-vindo ao arch"); fs.writeFileSync(path.join(rel, "airootfs/etc/ssh/sshd_config.d/10-archiso.conf"), "PermitRootLogin yes"); fs.writeFileSync(path.join(rel, "airootfs/root/.automated_script.sh"), "x"); fs.writeFileSync(path.join(rel, "airootfs/etc/systemd/network/20.network"), "x");
  fs.writeFileSync(path.join(rel, "packages.x86_64"), "base\nlinux\nsway\nsudo\n");
  fs.writeFileSync(path.join(rel, "profiledef.sh"), '#!/usr/bin/env bash\niso_name="archlinux"\niso_label="ARCH_$(date +%Y%m)"\niso_publisher="Arch Linux <https://archlinux.org>"\niso_application="Arch Linux Live/Rescue DVD"\niso_version="1"\ninstall_dir="arch"\nfile_permissions=(\n  ["/etc/shadow"]="0:0:400"\n)\n');
  fs.writeFileSync(path.join(rel, "syslinux/archiso_sys.cfg"), "INCLUDE archiso_sys-linux.cfg\n"); fs.writeFileSync(path.join(rel, "syslinux/archiso_sys-linux.cfg"), "LABEL arch64\nMENU LABEL Arch Linux install medium (x86_64, BIOS)\nAPPEND archisobasedir=%INSTALL_DIR% archisosearchuuid=%ARCHISO_UUID%\n");
  fs.writeFileSync(path.join(rel, "efiboot/loader/entries/01-archiso-linux.conf"), "title    Arch Linux install medium (x86_64, UEFI)\noptions  archisobasedir=%INSTALL_DIR%\n");
  // "repositório" mínimo: só o que o script lê
  fs.mkdirSync(path.join(repo, "desktop/os"), { recursive: true }); fs.mkdirSync(path.join(repo, "os/build/out/onlinedesktop"), { recursive: true });
  fs.cpSync(path.join(ROOT, "os/profile"), path.join(repo, "os/profile"), { recursive: true }); fs.copyFileSync(path.join(ROOT, "desktop/os/sway-od.conf"), path.join(repo, "desktop/os/sway-od.conf")); fs.copyFileSync(path.join(ROOT, "desktop/package.json"), path.join(repo, "desktop/package.json"));
  fs.writeFileSync(path.join(repo, "os/build/out/onlinedesktop/OnlineDesktop"), "#!/bin/sh\n", { mode: 0o755 }); fs.writeFileSync(path.join(repo, "os/build/out/onlinedesktop/chrome-sandbox"), "x");
  fs.writeFileSync(path.join(fb, "pacman"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  fs.writeFileSync(path.join(fb, "mkarchiso"), `#!/bin/bash\necho "$@" > "${sim}/mk.args"\ndeclare -A file_permissions=()\nsource "${sim}/prof/profiledef.sh" 2>"${sim}/src.err" || exit 7\nprintf '%s\\n' "$iso_name|$iso_application|$iso_publisher" > "${sim}/vars"\nfor k in "\${!file_permissions[@]}"; do echo "$k=\${file_permissions[$k]}"; done > "${sim}/perms"\n`, { mode: 0o755 });
  // o mkarchiso falso lê o perfil montado: apontamos PROFILE para uma pasta fixa
  const r = cp.spawnSync("bash", [path.join(ROOT, "os/build/make-iso.sh")], { env: Object.assign({}, process.env, { PATH: fb + ":" + process.env.PATH, REPO: repo, OUT: out, WORK: path.join(sim, "work"), PROFILE: path.join(sim, "prof"), RELENG: rel }), encoding: "utf8", timeout: 30000 });
  const A = path.join(sim, "prof/airootfs"), ex = f => fs.existsSync(path.join(A, f)) || (() => { try { fs.lstatSync(path.join(A, f)); return true; } catch (e) { return false; } })();
  ck("montagem simulada: o script termina sem erro e chama o mkarchiso", r.status === 0 && fs.existsSync(path.join(sim, "mk.args")), [r.status, String(r.stderr).slice(-300)]);
  const pkgs = fs.readFileSync(path.join(sim, "prof/packages.x86_64"), "utf8").split("\n").filter(Boolean);
  ck("montagem simulada: pacotes somados sem repetir (sway e sudo só uma vez)", pkgs.includes("firefox") && pkgs.includes("networkmanager") && pkgs.filter(x => x === "sway").length === 1 && pkgs.filter(x => x === "sudo").length === 1 && pkgs.includes("base"), pkgs);
  ck("montagem simulada: nossos arquivos chegam à imagem (OD em /opt, sway conf, scripts, release com a versão)", ex("opt/onlinedesktop/OnlineDesktop") && ex("etc/sway/od.conf") && ex("usr/local/bin/od-session") && ex("usr/share/od/skel/.bash_profile") && ex("usr/share/od/skel/.bashrc") && !ex("usr/share/od/skel/bashrc") && ex("etc/sudoers.d/10-od") && new RegExp('VERSION="' + JSON.parse(rd("desktop/package.json")).version.replace(/\./g, "\\.") + '"').test(fs.readFileSync(path.join(A, "etc/od-release"), "utf8")));
  ck("montagem simulada: sshd, networkd, iwd, motd e o script automático do releng foram removidos", !ex("etc/systemd/system/multi-user.target.wants/sshd.service") && !ex("etc/systemd/system/multi-user.target.wants/systemd-networkd.service") && !ex("etc/systemd/system/multi-user.target.wants/iwd.service") && !ex("etc/motd") && !ex("root/.automated_script.sh") && !ex("etc/ssh/sshd_config.d/10-archiso.conf") && !ex("etc/systemd/network"));
  ck("montagem simulada: o que não é nosso continua (vboxservice)", ex("etc/systemd/system/multi-user.target.wants/vboxservice.service"));
  ck("montagem simulada: NetworkManager e bluetooth ligados no boot", ["NetworkManager", "bluetooth"].every(u => fs.readlinkSync(path.join(A, "etc/systemd/system/multi-user.target.wants", u + ".service")) === "/usr/lib/systemd/system/" + u + ".service"));
  const vars = fs.existsSync(path.join(sim, "vars")) ? fs.readFileSync(path.join(sim, "vars"), "utf8").trim() : "", perm = fs.existsSync(path.join(sim, "perms")) ? fs.readFileSync(path.join(sim, "perms"), "utf8") : "";
  ck("montagem simulada: profiledef.sh continua válido e com nome/aplicação trocados", vars === "onlinedesktop-os|OnlineDesktop OS|OnlineDesktop", [vars, fs.existsSync(path.join(sim, "src.err")) && fs.readFileSync(path.join(sim, "src.err"), "utf8")]);
  ck("montagem simulada: permissões do releng preservadas e as nossas somadas (sandbox SUID, sudoers 440)", /\/etc\/shadow=0:0:400/.test(perm) && /\/opt\/onlinedesktop\/chrome-sandbox=0:0:4755/.test(perm) && /\/etc\/sudoers\.d\/10-od=0:0:440/.test(perm) && /\/usr\/local\/bin\/od-session=0:0:755/.test(perm), perm);
  const sl = fs.readFileSync(path.join(sim, "prof/syslinux/archiso_sys-linux.cfg"), "utf8"), ef = fs.readFileSync(path.join(sim, "prof/efiboot/loader/entries/01-archiso-linux.conf"), "utf8");
  const ed = path.join(sim, "prof/efiboot/loader/entries"), efs = fs.readdirSync(ed).sort(), rdE = f => fs.readFileSync(path.join(ed, f), "utf8");
  ck("montagem simulada: entrada padrão só muda de nome (sem nomodeset nem od.mode) e parâmetros do archiso intactos", !/nomodeset|od\.mode/.test(sl) && !/nomodeset|od\.mode/.test(ef) && /OnlineDesktop OS \(x86_64, BIOS\)/.test(sl) && /OnlineDesktop OS \(x86_64, UEFI\)/.test(ef) && /archisobasedir=%INSTALL_DIR% archisosearchuuid=%ARCHISO_UUID%/.test(sl) && /archisobasedir=%INSTALL_DIR%/.test(ef), [sl, ef]);
  const ex1 = efs.filter(f => /-od-/.test(f));
  ck("montagem simulada: 5 entradas extras no menu UEFI (x11, drm, vídeo seguro, terminal, diagnóstico), cada uma com seu parâmetro e título", ex1.length === 5 && /od\.mode=diag/.test(rdE(ex1.find(f => /-diag/.test(f)))) && /od\.mode=x11/.test(rdE(ex1.find(f => /-x11/.test(f)))) && /od\.mode=drm/.test(rdE(ex1.find(f => /-drm/.test(f)))) && /nomodeset od\.mode=x11/.test(rdE(ex1.find(f => /-safe/.test(f)))) && /od\.mode=shell/.test(rdE(ex1.find(f => /-shell/.test(f)))) && ex1.every(f => /^title   OnlineDesktop OS - /m.test(rdE(f)) && /archisobasedir=%INSTALL_DIR%/.test(rdE(f)) && (rdE(f).match(/^sort-key/gm) || []).length === 1), efs);
  ck("montagem simulada: menu BIOS ganha a entrada do modo compatível", /od\.mode=x11/.test(fs.readFileSync(path.join(sim, "prof/syslinux/archiso_sys-od.cfg"), "utf8")) && !/nomodeset/.test(fs.readFileSync(path.join(sim, "prof/syslinux/archiso_sys-od.cfg"), "utf8")));
  const noApp = cp.spawnSync("bash", [path.join(ROOT, "os/build/make-iso.sh")], { env: Object.assign({}, process.env, { PATH: fb + ":" + process.env.PATH, REPO: (fs.mkdirSync(path.join(sim, "vazio/desktop"), { recursive: true }), fs.copyFileSync(path.join(ROOT, "desktop/package.json"), path.join(sim, "vazio/desktop/package.json")), path.join(sim, "vazio")), OUT: out, RELENG: rel }), encoding: "utf8" });
  ck("montagem simulada: sem o app empacotado o script para com mensagem clara", noApp.status !== 0 && /falta o app empacotado|versão/.test(noApp.stderr), noApp.stderr);
}
{
  const o = path.join(tmp, "diag.txt"), rr = run("od-diag", { OD_DIAG_OUT: o });
  const t = fs.existsSync(o) ? fs.readFileSync(o, "utf8") : "";
  ck("od-diag: grava o relatório mesmo sem sway/dmesg", rr.status === 0 && /=== RESUMO/.test(t) && /--- o que o OD registrou/.test(t) && /--- tentativas do wrapper/.test(t) && /--- \/dev\/dri/.test(t) && /--- saidas do sway/.test(t) && /--- processos/.test(t) && /--- grupos e dispositivos/.test(t), t.slice(0, 200));
}

/* etapa 2: desempenho, faxina e terminal real */
{
  const pk = rd("os/profile/packages.od").split("\n").map(l => l.trim()).filter(l => l && l[0] !== "#");
  ck("pacotes: drivers de vídeo de verdade (vulkan-radeon, vulkan-intel, xf86-video-amdgpu, libva-utils, mesa-utils)", ["vulkan-radeon", "vulkan-intel", "vulkan-icd-loader", "xf86-video-amdgpu", "libva-utils", "mesa-utils", "mesa"].every(x => pk.includes(x)), pk);
  ck("pacotes: sem apps duplicados do OD (mousepad, htop) e sem pacote repetido", !pk.includes("mousepad") && !pk.includes("htop") && new Set(pk).size === pk.length, pk.filter((x, i) => pk.indexOf(x) !== i));
  const w = rd("os/profile/airootfs/usr/local/bin/onlinedesktop");
  ck("wrapper: a 1ª tentativa (com GPU) usa as flags de GPU e espera mais (150 s) sem OD_WIN_TIMEOUT", /0\) flags=\(--ozone-platform=wayland\);.*--ignore-gpu-blocklist --enable-gpu-rasterization --enable-zero-copy/.test(w) && /FIRST=150/.test(w) && !/2\) .*ignore-gpu-blocklist/.test(w));
  ck("wrapper: avisa ao OD qual tentativa abriu (OD_ATTEMPT)", /OD_ATTEMPT="\$\(\(n\+1\)\): \$\{flags\[\*\]\}"/.test(w));
  const lk = rd("js/od-lock.js");
  ck("od-os.js (importar/exportar .odisk) não é mais carregado pelo modo sistema (o arquivo velho, se sobrar no repositório, é inofensivo)", !/od-os\.js/.test(lk) && !/od-os\.js/.test(rd("index.html")) && /js\/od-perf\.js/.test(lk));
  ck("modo sistema: estado em od-state.json (sem system.odisk) e sem senha", /od-state\.json/.test(rd("desktop/main.js")) && !/system\.odisk/.test(rd("desktop/main.js")) && /class PlainState/.test(lk));
  const pj = JSON.parse(rd("desktop/package.json"));
  ck("terminal real: node-pty entra no pacote e o app Terminal tem o xterm", !!(pj.dependencies && pj.dependencies["@lydell/node-pty"]) && ["xterm.js", "xterm.css", "addon-fit.js", "xterm.LICENSE"].every(f => fs.existsSync(path.join(ROOT, "apps/terminal/vendor", f))) && fs.existsSync(path.join(ROOT, "desktop/term.js")));
  const ae = require(path.join(ROOT, "desktop/appentries"));
  ck("lista de programas do OS esconde terminal, gerenciador de arquivos e configurações (o OD já tem)", ae.isSystem("foot", ["System", "TerminalEmulator"]) && ae.isSystem("org.x.Files", ["System", "FileManager"]) && ae.isSystem("whatever", ["Settings", "HardwareSettings"]) && !ae.isSystem("firefox", ["Network", "WebBrowser"]) && !ae.isSystem("mpv", ["AudioVideo", "Player"]));
}
console.log(fails ? "FALHAS: " + fails : "TUDO OK"); process.exit(fails ? 1 : 0);
