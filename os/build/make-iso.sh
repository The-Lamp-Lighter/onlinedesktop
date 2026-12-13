#!/bin/bash
# OnlineDesktop OS — monta a ISO. Roda DENTRO de um contêiner "archlinux" (ver .github/workflows/build-iso.yml).
# Receita: pega o perfil oficial "releng" do archiso, soma os nossos pacotes e arquivos, põe o OD em /opt e chama o mkarchiso.
set -euo pipefail
REPO="${REPO:-/work}"; OUT="${OUT:-/out}"; WORK="${WORK:-/tmp/archiso-work}"; PROFILE="${PROFILE:-/tmp/od-profile}"; RELENG="${RELENG:-/usr/share/archiso/configs/releng}"
VERSION="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$REPO/desktop/package.json" | head -1)"
[ -n "$VERSION" ] || { echo "não achei a versão em desktop/package.json" >&2; exit 1; }
OD_DIR="$REPO/os/build/out/onlinedesktop"
[ -x "$OD_DIR/OnlineDesktop" ] || { echo "falta o app empacotado em $OD_DIR (rode antes: cd desktop && npm install && npm run pack:linux)" >&2; exit 1; }

echo "==> instalando o archiso"
pacman -Syu --noconfirm --needed archiso

echo "==> perfil base (releng)"
rm -rf "$PROFILE"; cp -r "$RELENG" "$PROFILE"
AR="$PROFILE/airootfs"

echo "==> pacotes"
{ cat "$PROFILE/packages.x86_64"; grep -v '^[[:space:]]*#' "$REPO/os/profile/packages.od" | grep -v '^[[:space:]]*$'; } | awk '!seen[$0]++' > "$PROFILE/packages.new"
mv "$PROFILE/packages.new" "$PROFILE/packages.x86_64"

echo "==> arquivos do OnlineDesktop OS"
cp -a "$REPO/os/profile/airootfs/." "$AR/"
# arquivos que começam com ponto não sobem pelo upload do GitHub: no repositório ficam sem o ponto e ganham o ponto aqui
for f in bash_profile bashrc; do mv "$AR/usr/share/od/skel/$f" "$AR/usr/share/od/skel/.$f"; done
install -Dm644 "$REPO/desktop/os/sway-od.conf" "$AR/etc/sway/od.conf"
mkdir -p "$AR/opt"; rm -rf "$AR/opt/onlinedesktop"; cp -a "$OD_DIR" "$AR/opt/onlinedesktop"
printf 'NAME="OnlineDesktop OS"\nVERSION="%s"\n' "$VERSION" > "$AR/etc/od-release"

echo "==> tirando do releng o que não queremos (root autologin, ssh, networkd, mensagem de boas-vindas)"
rm -f "$AR/etc/motd" "$AR/root/.automated_script.sh" "$AR/etc/ssh/sshd_config.d/10-archiso.conf"
rm -f "$AR"/etc/systemd/system/multi-user.target.wants/{sshd,systemd-networkd,iwd}.service
rm -f "$AR"/etc/systemd/system/network-online.target.wants/systemd-networkd-wait-online.service
rm -f "$AR"/etc/systemd/system/sockets.target.wants/systemd-networkd.socket
rm -f "$AR"/etc/systemd/system/dbus-org.freedesktop.network1.service "$AR"/etc/systemd/system/dbus-org.freedesktop.resolve1.service 2>/dev/null || true
rm -rf "$AR/etc/systemd/network"

echo "==> serviços ligados no boot (NetworkManager e bluetooth)"
W="$AR/etc/systemd/system/multi-user.target.wants"; mkdir -p "$W"
for u in NetworkManager.service bluetooth.service; do ln -sf "/usr/lib/systemd/system/$u" "$W/$u"; done

echo "==> nome e permissões"
sed -i -e 's/^iso_name=.*/iso_name="onlinedesktop-os"/' -e 's/^iso_application=.*/iso_application="OnlineDesktop OS"/' -e 's/^iso_publisher=.*/iso_publisher="OnlineDesktop"/' "$PROFILE/profiledef.sh"
{
  echo; echo "# --- OnlineDesktop OS ---"; echo "file_permissions+=("
  while read -r p m _; do case "$p" in ''|\#*) continue;; esac; printf '  ["%s"]="%s"\n' "$p" "$m"; done < "$REPO/os/profile/file_permissions.txt"
  echo ")"
} >> "$PROFILE/profiledef.sh"
# nome no menu de boot (só o texto visível; os parâmetros do kernel não são tocados)
for f in "$PROFILE"/syslinux/*.cfg "$PROFILE"/efiboot/loader/entries/*.conf "$PROFILE"/grub/*.cfg; do [ -f "$f" ] && sed -i 's/Arch Linux install medium/OnlineDesktop OS/g; s/Arch Linux/OnlineDesktop OS/g' "$f"; done
# Entradas extras no menu de boot (a primeira, padrão, escolhe sozinha: x11 em máquina virtual, drm em máquina real). Cada uma só soma um parâmetro:
#   od.mode=x11 / od.mode=drm / od.mode=shell (ver /usr/local/bin/od-session); "vídeo seguro" = nomodeset + x11.
# Não mexemos na entrada padrão: ela continua exatamente como o archiso gerou (menos o nome).
EFI="$PROFILE/efiboot/loader/entries"
BASE_EFI="$(ls "$EFI"/01-*.conf 2>/dev/null | head -1)"
if [ -n "$BASE_EFI" ]; then
  n=20
  while IFS='|' read -r id titulo extra; do
    n=$((n+1)); dst="$EFI/${n}-od-${id}.conf"
    sed -e "s|^title .*|title   OnlineDesktop OS - ${titulo}|" -e "s|^sort-key .*|sort-key ${n}-od-${id}|" -e "/^options/ s|\$| ${extra}|" "$BASE_EFI" > "$dst"
    grep -q '^sort-key' "$dst" || echo "sort-key ${n}-od-${id}" >> "$dst"
  done <<'EOT'
x11|Modo compativel (X11)|od.mode=x11
drm|Modo direto (DRM)|od.mode=drm
safe|Video seguro (nomodeset + X11)|nomodeset od.mode=x11
shell|Somente terminal (sem interface)|od.mode=shell
diag|DIAGNOSTICO de video (sem digitar nada)|od.mode=diag
EOT
fi
SYS="$PROFILE/syslinux"
if [ -f "$SYS/archiso_sys-linux.cfg" ] && [ -f "$SYS/archiso_sys.cfg" ]; then
  sed -e 's/^LABEL arch64$/LABEL od-x11/' -e 's/^MENU LABEL .*/MENU LABEL OnlineDesktop OS - Modo compativel (X11)/' -e '/^APPEND/ s|$| od.mode=x11|' "$SYS/archiso_sys-linux.cfg" > "$SYS/archiso_sys-od.cfg"
  echo "INCLUDE archiso_sys-od.cfg" >> "$SYS/archiso_sys.cfg"
fi

echo "==> mkarchiso"
mkdir -p "$OUT"; rm -rf "$WORK"
mkarchiso -v -w "$WORK" -o "$OUT" "$PROFILE"
ls -lh "$OUT"
