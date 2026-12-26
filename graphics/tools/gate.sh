#!/usr/bin/env bash
# bash tools/gate.sh <folder> : what a commit has to pass before it goes online. A quarter of an hour.
# Checks HEAD, or SHA=<commit>, in a work tree of its own (<folder>/suite), so one can go on working here meanwhile.
# Builds the game into <folder>/b-new, runs both test suites in full, and plays the same moments of every island in that
# build and in the one that is online (<folder>/b-live, left there by golive.sh). Where they differ, both pictures lie in
# the folder that tools/two-builds.mjs names, `a` before and `b` after: a person looks at them.
# Ends with `gate open` or `gate shut`. Then: git push origin <commit>:main, and tools/golive.sh <folder>.
set -u
here=$(cd "$(dirname "$0")/../.." && pwd) || exit 1
[ $# = 1 ] && mkdir -p "$1" && F=$(cd "$1" && pwd) && [ -n "$F" ] || { echo "which folder?"; exit 1; }
SHA=$(git -C "$here" rev-parse "${SHA:-HEAD}") || exit 1
if [ ! -d "$F/suite" ]; then
   git -C "$here" worktree add -q --detach "$F/suite" "$SHA" || exit 1
   ln -s "$here/node_modules" "$F/suite/node_modules"; ln -s "$here/graphics/node_modules" "$F/suite/graphics/node_modules"
fi
git -C "$F/suite" checkout -q --detach "$SHA" || exit 1
rm -f "$F/passed-sha.txt"; date; git -C "$F/suite" log --oneline -1
cd "$F/suite/graphics" || exit 1
npm run build > "$F/build.log" 2>&1 || { tail -20 "$F/build.log"; echo "gate shut: no build"; exit 1; }
rm -rf "$F/b-new"; cp -r dist/game "$F/b-new"
(cd .. && npx tsc --noEmit && npx vitest run --exclude 'tests/bot/**' --maxWorkers=4) > "$F/root.log" 2>&1; A=$?
npx vitest run --maxWorkers=6 > "$F/suite.log" 2>&1; B=$?
for l in root suite; do grep -E "^ *(Test Files|Tests) |FAIL|Error:" "$F/$l.log" | sort -u | tail -8 | cut -c1-200 | sed "s/^/$l /"; done
if [ -d "$F/b-live" ]; then for l in berry,volcano cherry,banana grape; do LEVELS=$l timeout 280 node tools/two-builds.mjs "$F/b-live" "$F/b-new" 2>&1 | grep -E "error|differ|DIFF" | cut -c1-200; done; fi
date; [ $A = 0 ] && [ $B = 0 ] || { echo "gate shut: root $A, graphics $B"; exit 1; }
echo "$SHA" > "$F/passed-sha.txt"; echo "gate open for $SHA"
