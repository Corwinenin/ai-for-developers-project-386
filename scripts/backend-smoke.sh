#!/bin/sh
set -eu

port="${SMOKE_PORT:-3917}"
cd "$(dirname "$0")/../backend/tsp-output/server"

PORT="$port" node dist/src/index.js &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT

for _ in $(seq 1 50); do
  if curl -fsS "http://localhost:$port/meeting-types" > /dev/null 2>&1; then
    echo "Backend responds on port $port"
    exit 0
  fi
  sleep 0.2
done

echo "Backend did not respond on port $port" >&2
exit 1
