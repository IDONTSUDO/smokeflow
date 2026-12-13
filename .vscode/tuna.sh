#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$PATH:/opt/homebrew/bin"
command -v tuna >/dev/null || { echo "Не найден CLI Tuna."; exit 1; }

backend=""
preview=""
tunnel=""
stop_services() {
  for pid in "$tunnel" "$preview" "$backend"; do
    if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi
  done
}
trap stop_services EXIT
trap 'exit 130' INT TERM HUP

api_status() {
  curl -s --max-time 2 -o /dev/null -w '%{http_code}' "$1/waiter-shift" || true
}

case "$(api_status http://127.0.0.1:4001)" in
  401) echo "Использую работающий сервер SmokeFlow." ;;
  000)
    (cd server && exec node -r tsx/cjs src/main.ts) &
    backend=$!
    for attempt in {1..60}; do
      if [[ "$(api_status http://127.0.0.1:4001)" == 401 ]]; then break; fi
      kill -0 "$backend" 2>/dev/null || { echo "Сервер не запустился."; exit 1; }
      sleep 0.5
    done
    [[ "$(api_status http://127.0.0.1:4001)" == 401 ]] || { echo "Сервер не отвечает."; exit 1; }
    ;;
  *) echo "Порт 4001 занят другим приложением."; exit 1 ;;
esac

cd ui
export VITE_TUNA=1
out=node_modules/.cache/smokeflow-tuna
node_modules/.bin/vite build --outDir "$out"
node_modules/.bin/vite preview --outDir "$out" &
preview=$!
for attempt in {1..40}; do
  kill -0 "$preview" 2>/dev/null || { echo "Не удалось запустить сайт на порту 4173."; exit 1; }
  if [[ "$(api_status http://127.0.0.1:4173/api)" == 401 ]]; then break; fi
  sleep 0.25
done
[[ "$(api_status http://127.0.0.1:4173/api)" == 401 ]] && kill -0 "$preview" || exit 1

echo "Для остановки туннеля нажмите Ctrl+C."
tuna http 127.0.0.1:4173 --log=stdout --https-redirect --request-header="Host:localhost" &
tunnel=$!
wait "$tunnel"
