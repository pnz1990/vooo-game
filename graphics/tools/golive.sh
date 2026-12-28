#!/usr/bin/env bash
# bash tools/golive.sh <folder> : is what was pushed really online, and does it start?
# Waits for the deploy of the commit that passed tools/gate.sh in that folder, compares every file at the public address
# with the build that was tested, and then goes the way a player goes (tools/rehearse.mjs). If all is well, that build
# becomes <folder>/b-live, the one the next gate compares with. No new gate in that folder before this is through.
# Env SITE, REPO, ALONE: what to put before a command that needs the whole card. Waiting for the deploy needs none of it.
# All of it stands in one function, so nobody can change it under its feet while it runs.
main(){
set -u
here=$(cd "$(dirname "$0")/.." && pwd) || exit 1
[ $# = 1 ] && F=$(cd "$1" && pwd) && [ -n "$F" ] && SHA=$(cat "$F/passed-sha.txt") || { echo "no commit has passed the gate in that folder"; exit 1; }
SITE=${SITE:-https://pnz1990.github.io/vooo-game}; REPO=${REPO:-pnz1990/vooo-game}; ID=
for i in $(seq 20); do ID=$(gh run list -R "$REPO" --commit "$SHA" --json databaseId -q '.[0].databaseId'); [ -n "$ID" ] && break; sleep 5; done
[ -n "$ID" ] || { echo "no deploy for $SHA"; exit 1; }
gh run watch "$ID" -R "$REPO" --exit-status --interval 8 > "$F/deploy.log" 2>&1 || { tail -5 "$F/deploy.log"; echo "the deploy failed"; exit 1; }
cd "$F/b-new" || exit 1; n=0; bad=0
# Right after a deploy a single download may still fail or be the old file, so each gets three tries.
same(){ for t in 1 2 3; do curl -sf "$SITE/$1?x=$RANDOM" | cmp -s - "$1" && return 0; sleep 10; done; return 1; }
while read -r f; do n=$((n+1)); same "$f" || { bad=$((bad+1)); echo "differs: $f"; }; done < <(find . -type f | sed 's|^\./||')
echo "$n files online, $bad differ"; [ $bad = 0 ] && [ $n -gt 9 ] || exit 1
${ALONE:-} node "$here/tools/rehearse.mjs" "$SITE" || exit 1
rm -rf "$F/b-live"; mv "$F/b-new" "$F/b-live"; echo "$SHA" > "$F/live-sha.txt"; echo "live: $SHA"
}
main "$@"; exit $?
