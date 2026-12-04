#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

git remote prune origin || echo "Не удалось обновить remote-tracking refs" >&2

current=$(git symbolic-ref --short -q HEAD || true)

git branch --merged main --format='%(refname:short)' | while IFS= read -r branch; do
  [ "$branch" = "main" ] && continue
  [ "$branch" = "$current" ] && continue

  if git branch -d "$branch"; then
    :
  else
    echo "Не удалось удалить локальную ветку $branch" >&2
  fi
done

if [ "${1:-}" = "--remote" ]; then
  git branch -r --merged main --format='%(refname:short)' | while IFS= read -r ref; do
    case "$ref" in
      origin/main|origin/HEAD) continue ;;
      origin/*) branch=${ref#origin/} ;;
      *) continue ;;
    esac

    if git push origin --delete "$branch"; then
      :
    else
      echo "Не удалось удалить remote-ветку $branch" >&2
    fi
  done
fi
