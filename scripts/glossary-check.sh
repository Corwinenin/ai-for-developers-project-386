#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

# Слова, которые GLOSSARY.md просит не использовать в текстах интерфейса:
# «Встреча» вместо «бронь/бронирование», «Пересечение» вместо «конфликт».
pattern='бронь|брониров|забронир|конфликт|коллизи'

if matches=$(grep -rniE "$pattern" frontend/src --include='*.ts' --include='*.tsx' --include='*.css' --include='*.html'); then
  echo "Тексты интерфейса используют слова, запрещённые GLOSSARY.md:" >&2
  echo "$matches" >&2
  echo "Используйте «Встреча» и «Пересечение»." >&2
  exit 1
fi

echo "Тексты интерфейса соответствуют GLOSSARY.md"
