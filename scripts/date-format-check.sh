#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

# Форматирование дат и времени живёт в lib/date.ts. Страницы и компоненты
# используют готовые помощники, чтобы московское время и формат не расходились.
pattern='Intl\.DateTimeFormat|toLocaleDateString|toLocaleTimeString'

if matches=$(grep -rnE "$pattern" frontend/src/pages frontend/src/components --include='*.ts' --include='*.tsx' --exclude-dir=ui); then
  echo "Форматирование дат должно жить в frontend/src/lib/date.ts:" >&2
  echo "$matches" >&2
  echo "Используйте moscowHM, moscowDayLabel, slotRange и другие помощники." >&2
  exit 1
fi

echo "Форматирование дат централизовано в frontend/src/lib/date.ts"
