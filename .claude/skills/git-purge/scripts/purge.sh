#!/usr/bin/env bash
# Odstraní zadané cesty z celé historie od jejich prvního přidání a force-pushne main.
# Použití (z kořene repa): bash .claude/skills/git-purge/scripts/purge.sh "<cesta>" ["<cesta>" ...]
set -euo pipefail
[ $# -ge 1 ] || { echo "zadej cesty k odstranění"; exit 1; }
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "pracovní strom není čistý – nejdřív commit nebo git stash"; exit 1
fi
first=""
for p in "$@"; do
  c=$(git log --diff-filter=A --format=%H -- "$p" | tail -1)
  [ -z "$c" ] && continue
  if [ -z "$first" ] || git merge-base --is-ancestor "$c" "$first"; then first=$c; fi
done
[ -n "$first" ] || { echo "žádná z cest není v historii"; exit 0; }
quoted=$(printf "'%s' " "$@")
remote=$(git ls-remote origin refs/heads/main | cut -f1)
range="$first~1..main"
git rev-parse -q --verify "$first~1" >/dev/null || range="main"
FILTER_BRANCH_SQUELCH_WARNING=1 git filter-branch -f --index-filter "git rm -q --cached --ignore-unmatch $quoted" --prune-empty -- $range | tail -1
git update-ref -d refs/original/refs/heads/main 2>/dev/null || true
git push -q --force-with-lease=main:"$remote" origin main
echo "GitHub main: $(git ls-remote origin refs/heads/main | cut -f1)"
git reflog expire --expire=now --all && git gc -q --prune=now
left=0
for p in "$@"; do n=$(git rev-list --all --objects | grep -cF -- "$p" || true); left=$((left + n)); done
echo "zbývajících objektů: $left"; git log --oneline -3
