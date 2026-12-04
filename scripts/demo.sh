#!/bin/sh
# Сквозной сценарий записи для демонстрации сервиса.
# Запись: asciinema rec demo.cast -c 'sh scripts/demo.sh'
set -eux

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"

port="${DEMO_PORT:-3918}"
base="http://localhost:$port"

mise run backend:build > /dev/null

PORT="$port" node backend/tsp-output/server/dist/src/main.js &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT

ready=0
for _ in $(seq 1 50); do
  if curl -fsS "$base/meeting-types" > /dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 0.2
done
if [ "$ready" -ne 1 ]; then
  echo "Бекенд не ответил на $base" >&2
  exit 1
fi

echo 'Запись на звонок: сквозной сценарий'

echo '1. Владелец публикует тип встречи'
curl -s -o /tmp/type.json -w 'HTTP %{http_code}\n' -X POST "$base/meeting-types" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Звонок","description":"Разговор на 30 минут","durationMinutes":30}'
jq . /tmp/type.json
type_id=$(jq -r '.id' /tmp/type.json)

echo '2. Типы встреч'
curl -s "$base/meeting-types" | jq

echo '3. Статусы слотов на 14 дней'
curl -s "$base/meeting-types/$type_id/slots" | jq -r '.[] | "\(.startsAt) \(.status)"' | head -8

echo '4. Запись на свободный слот'
slot=$(curl -s "$base/meeting-types/$type_id/slots" | jq -r '[.[] | select(.status == "free")][0].startsAt')
curl -s -o /tmp/created.json -w 'HTTP %{http_code}\n' -X POST "$base/meetings" \
  -H 'Content-Type: application/json' \
  -d "{\"meetingTypeId\":\"$type_id\",\"startsAt\":\"$slot\",\"guestName\":\"Иван\"}"
jq . /tmp/created.json

echo '5. Предстоящие события'
curl -s "$base/meetings" | jq
