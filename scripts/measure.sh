#!/usr/bin/env bash
# Pipeline reproduzível de medição do experimento.
# Uso: bash scripts/measure.sh <versao> <porta> [versao_anterior]
# Exemplo: bash scripts/measure.sh v2 3002 v1
# Saída padrão: .local-results/ (não altera os resultados oficiais).

set -u
set -o pipefail

V_LABEL=${1:?uso: measure.sh <versao> <porta> [versao_anterior]}
PORT=${2:?informe a porta}
PREV=${3:-}

cd "$(dirname "$0")/.." || exit 1
BASE_URL="http://localhost:$PORT"
API_PID=""
OUTPUT_ROOT=${EXPERIMENT_OUTPUT_DIR:-.local-results}
CONTRACTS_DIR="$OUTPUT_ROOT/contracts"
OASDIFF_REPORTS_DIR="$OUTPUT_ROOT/reports/oasdiff"
SCHEMATHESIS_REPORTS_DIR="$OUTPUT_ROOT/reports/schemathesis"
CLIENT_LOGS_DIR="$OUTPUT_ROOT/client/logs"

resolve_command() {
  local env_value=$1
  local command_name=$2
  local fallback=${3:-}

  if [ -n "$env_value" ]; then
    printf '%s' "$env_value"
  elif command -v "$command_name" >/dev/null 2>&1; then
    command -v "$command_name"
  elif [ -n "$fallback" ] && [ -x "$fallback" ]; then
    printf '%s' "$fallback"
  else
    return 1
  fi
}

OASDIFF=$(resolve_command "${OASDIFF_BIN:-}" oasdiff "../tools/oasdiff/oasdiff.exe") || {
  echo "ERRO: oasdiff não encontrado. Adicione-o ao PATH ou defina OASDIFF_BIN."
  exit 1
}

SCHEMATHESIS=$(resolve_command "${SCHEMATHESIS_BIN:-}" schemathesis) || {
  echo "ERRO: Schemathesis não encontrado. Adicione-o ao PATH ou defina SCHEMATHESIS_BIN."
  exit 1
}

for required in npm node npx curl; do
  if ! command -v "$required" >/dev/null 2>&1; then
    echo "ERRO: comando obrigatório não encontrado: $required"
    exit 1
  fi
done

mkdir -p "$CONTRACTS_DIR" "$OASDIFF_REPORTS_DIR" \
  "$SCHEMATHESIS_REPORTS_DIR" "$CLIENT_LOGS_DIR"

stop_api() {
  if [ -n "$API_PID" ]; then
    kill "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
    API_PID=""
  fi
}

trap stop_api EXIT INT TERM

start_api() {
  stop_api
  PORT=$PORT node dist/main.js >/dev/null 2>&1 &
  API_PID=$!

  for _ in $(seq 1 30); do
    if curl -fsS -o /dev/null "$BASE_URL/products"; then
      return 0
    fi
    sleep 1
  done

  echo "ERRO: API não subiu na porta $PORT"
  return 1
}

echo "=== [$V_LABEL] 1/4: build + contrato ==="
npm run build --silent || exit 1
EXPERIMENT_OUTPUT_DIR="$OUTPUT_ROOT" npm run contract --silent || exit 1

if [ -n "$PREV" ]; then
  if [ ! -f "$CONTRACTS_DIR/$PREV.json" ]; then
    echo "ERRO: contrato anterior $CONTRACTS_DIR/$PREV.json não encontrado. Meça $PREV primeiro."
    exit 1
  fi

  echo "=== [$V_LABEL] 2/4: oasdiff $PREV -> $V_LABEL ==="
  "$OASDIFF" breaking "$CONTRACTS_DIR/$PREV.json" "$CONTRACTS_DIR/$V_LABEL.json" \
    >"$OASDIFF_REPORTS_DIR/$PREV-$V_LABEL.txt" 2>&1 || true
  "$OASDIFF" changelog "$CONTRACTS_DIR/$PREV.json" "$CONTRACTS_DIR/$V_LABEL.json" \
    >"$OASDIFF_REPORTS_DIR/$PREV-$V_LABEL-changelog.txt" 2>&1 || true
  echo "breaking changes detectados: $(grep -c '^error' "$OASDIFF_REPORTS_DIR/$PREV-$V_LABEL.txt" || true)"
else
  echo "=== [$V_LABEL] 2/4: sem versão anterior, oasdiff pulado ==="
fi

echo "=== [$V_LABEL] 3/4: cliente experimental (payloads v1) ==="
start_api || exit 1
BASE_URL="$BASE_URL" V_LABEL="$V_LABEL" EXPERIMENT_OUTPUT_DIR="$OUTPUT_ROOT" \
  npx ts-node client/client.ts
CLIENT_EXIT=$?
stop_api

echo "=== [$V_LABEL] 4/4: Schemathesis ==="
start_api || exit 1
PYTHONUTF8=1 "$SCHEMATHESIS" run "$CONTRACTS_DIR/$V_LABEL.json" \
  --url "$BASE_URL" --seed 42 --no-color \
  >"$SCHEMATHESIS_REPORTS_DIR/$V_LABEL.txt" 2>&1
SCHEMATHESIS_EXIT=$?
stop_api

echo "=== [$V_LABEL] concluído. Artefatos: ==="
ls -1 "$CONTRACTS_DIR/$V_LABEL.json" \
  "$CLIENT_LOGS_DIR/$V_LABEL.json" \
  "$SCHEMATHESIS_REPORTS_DIR/$V_LABEL.txt"

if [ -n "$PREV" ]; then
  ls -1 "$OASDIFF_REPORTS_DIR/$PREV-$V_LABEL.txt" \
    "$OASDIFF_REPORTS_DIR/$PREV-$V_LABEL-changelog.txt"
fi

if [ "$CLIENT_EXIT" -ne 0 ]; then
  echo "AVISO: cliente experimental encerrou com código $CLIENT_EXIT."
fi
if [ "$SCHEMATHESIS_EXIT" -ne 0 ]; then
  echo "AVISO: Schemathesis encontrou falhas (código $SCHEMATHESIS_EXIT); consulte o relatório."
fi

exit 0
