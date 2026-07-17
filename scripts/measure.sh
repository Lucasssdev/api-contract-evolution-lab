#!/usr/bin/env bash
# =============================================================================
# Pipeline de medição do experimento (rodar no Git Bash, na raiz do tcc-api):
#   bash scripts/measure.sh <versao> <porta> [versao_anterior]
# Exemplo:
#   bash scripts/measure.sh v2 3002 v1
#
# Passos (idênticos para toda versão, garantindo comparabilidade):
#   1. build + geração do contrato OpenAPI    -> contracts/<versao>.json
#   2. oasdiff breaking + changelog           -> reports/oasdiff/<prev>-<versao>*.txt
#   3. API no ar (estado limpo) + cliente v1  -> client/logs/<versao>.json
#   4. API reiniciada (estado limpo) + Schemathesis -> reports/schemathesis/<versao>.txt
# =============================================================================
set -u

V_LABEL=${1:?uso: measure.sh <versao> <porta> [versao_anterior]}
PORT=${2:?informe a porta}
PREV=${3:-}

cd "$(dirname "$0")/.."
OASDIFF="../tools/oasdiff/oasdiff.exe"
SCHEMATHESIS="${SCHEMATHESIS_BIN:-$APPDATA/Python/Python312/Scripts/schemathesis.exe}"
BASE_URL="http://localhost:$PORT"

echo "=== [$V_LABEL] 1/4: build + contrato ==="
npm run build --silent || exit 1
npm run contract --silent || exit 1

if [ -n "$PREV" ]; then
  echo "=== [$V_LABEL] 2/4: oasdiff $PREV -> $V_LABEL ==="
  "$OASDIFF" breaking "contracts/$PREV.json" "contracts/$V_LABEL.json" \
    > "reports/oasdiff/$PREV-$V_LABEL.txt" 2>&1
  "$OASDIFF" changelog "contracts/$PREV.json" "contracts/$V_LABEL.json" \
    > "reports/oasdiff/$PREV-$V_LABEL-changelog.txt" 2>&1
  echo "breaking changes detectados: $(grep -c "error" "reports/oasdiff/$PREV-$V_LABEL.txt" || true)"
else
  echo "=== [$V_LABEL] 2/4: sem versão anterior, oasdiff pulado ==="
fi

start_api() {
  PORT=$PORT node dist/main.js >/dev/null 2>&1 &
  API_PID=$!
  for _ in $(seq 1 30); do
    if curl -s -o /dev/null "$BASE_URL/products"; then return 0; fi
    sleep 1
  done
  echo "ERRO: API não subiu na porta $PORT"; return 1
}

stop_api() {
  kill "$API_PID" 2>/dev/null
  wait "$API_PID" 2>/dev/null
}

echo "=== [$V_LABEL] 3/4: cliente experimental (payloads v1) ==="
start_api || exit 1
BASE_URL="$BASE_URL" V_LABEL="$V_LABEL" npx ts-node client/client.ts
stop_api

echo "=== [$V_LABEL] 4/4: Schemathesis ==="
start_api || exit 1
PYTHONUTF8=1 "$SCHEMATHESIS" run "contracts/$V_LABEL.json" \
  --url "$BASE_URL" --seed 42 --no-color \
  > "reports/schemathesis/$V_LABEL.txt" 2>&1
stop_api

echo "=== [$V_LABEL] concluído. Artefatos: ==="
ls -1 "contracts/$V_LABEL.json" "client/logs/$V_LABEL.json" "reports/schemathesis/$V_LABEL.txt"
[ -n "$PREV" ] && ls -1 "reports/oasdiff/$PREV-$V_LABEL.txt" "reports/oasdiff/$PREV-$V_LABEL-changelog.txt"
exit 0
