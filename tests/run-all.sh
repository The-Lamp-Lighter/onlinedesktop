#!/usr/bin/env bash
# Roda tudo: verificação estática + suíte no Chrome (online e offline) + suíte no app de desktop (Electron).
# Uso: NODE_PATH=$(npm root -g) bash tests/run-all.sh [--quick]
set -u; cd "$(dirname "$0")/.."; Q="${1:-}"; FAIL=0
python3 tests/static-check.py || FAIL=1
echo; echo "=== ponte do sistema (unitários + ferramentas falsas) ==="; node tests/sys-unit.js || FAIL=1
echo; echo "=== arquivos reais + atualização segura (unitários) ==="; node tests/files-unit.js || FAIL=1; node tests/update-unit.js || FAIL=1; echo; echo "=== programas nativos nas abas (unitário, sway falso) ==="; node tests/native-unit.js || FAIL=1; echo; echo "=== gerenciador de tarefas (motor, /proc real) ==="; node tests/procs-unit.js || FAIL=1; echo; echo "=== imagem do sistema (receita, scripts, workflow) ==="; node tests/os-static.js || FAIL=1
node desktop/scripts/sync-web.js >/dev/null
for m in "chrome" "chrome --offline" "electron" "electron --sys=mock --sys-only" "electron --sys=fake --sys-only"; do
  echo; echo "=== suíte: $m ==="; xvfb-run -a node tests/od-suite.js $m $Q || FAIL=1
done
echo; echo "=== menu Iniciar (Chrome) ==="; node tests/start-suite.js || FAIL=1
for t in os-suite term-suite perf-suite perm-suite update-suite native-suite tasks-suite; do echo; echo "=== $t (Electron) ==="; xvfb-run -a node tests/$t.js || FAIL=1; done
echo; [ $FAIL = 0 ] && echo "TUDO OK" || echo "HÁ FALHAS (veja acima)"; exit $FAIL
