#!/usr/bin/env bash
# bash tools/gate.sh <folder> : what a commit has to pass before it goes online. A minute or two, and as much longer as
# the checks take whose program has changed (tools/checks.mjs): ten minutes at the very most.
# Checks HEAD, or SHA=<commit>, in a work tree of its own (<folder>/suite), so one can go on working here meanwhile.
# Side by side: types and builds, the checks of the 3D game, those of the 2D game it takes its sounds from, and the same
# moments of every island in the new build (<folder>/b-new) and in the one that is online (<folder>/b-live, left there by
# golive.sh). Where these differ, both pictures lie in <folder>/pics, `a` before and `b` after: a person looks at them.
# Safari and every iPhone get their orders from script (`byHand` in src/gpu/device.ts): the same moments that way, which
# have to look the same, or the gate stays shut. What a phone's card has to hold is counted too (tools/phone.mjs),
# and every shader goes through Safari's own compiler (tools/apple.mjs).
# And the title page and every island are opened as a player finds them, in windows of three sizes (tools/windows.mjs).
# Ends with `gate open` or `gate shut`. Then: git push origin <commit>:main, and tools/golive.sh <folder>.
# All of it stands in one function, so nobody can change it under its feet while it runs.
main(){
set -u
here=$(cd "$(dirname "$0")/../.." && pwd) || exit 1
[ $# = 1 ] && mkdir -p "$1" && F=$(cd "$1" && pwd) && [ -n "$F" ] || { echo "which folder?"; exit 1; }
SHA=$(git -C "$here" rev-parse "${SHA:-HEAD}") || exit 1
if [ ! -d "$F/suite" ]; then
   git -C "$here" worktree add -q --detach "$F/suite" "$SHA" || exit 1
   ln -s "$here/node_modules" "$F/suite/node_modules"; ln -s "$here/graphics/node_modules" "$F/suite/graphics/node_modules"
fi
git -C "$F/suite" checkout -q --detach "$SHA" || exit 1
rm -rf "$F/passed-sha.txt" "$F/pics" "$F/pics-safari"; mkdir -p "$F/pics" "$F/pics-safari"; t0=$SECONDS; git -C "$F/suite" log --oneline -1
cd "$F/suite/graphics" || exit 1
npx vite build > "$F/build.log" 2>&1 && npx vite build --config vite.game.ts >> "$F/build.log" 2>&1 || { tail -20 "$F/build.log"; echo "gate shut: no build"; exit 1; }
rm -rf "$F/b-new"; cp -r dist/game "$F/b-new"
part(){ local name=$1; shift; ( "$@" > "$F/$name.log" 2>&1; echo $? > "$F/$name.exit"; echo "$name: exit $(cat "$F/$name.exit") after $((SECONDS-t0)) s" ) & }
# The first part that fails shuts the gate there and then: every one of them is in a group of its own, and the others are
# sent home. (`timeout` would start a group of its own, and whoever is in that never hears of it: hence --foreground. One that
# stayed behind took the card's memory from the next gate.) What it had to say comes last. (Pictures may differ, that is for a person to judge.)
set -m; rm -f "$F"/*.exit
rest(){
   while [ -n "$(jobs -rp)" ]; do
      for l in types old checks windows phone apple; do
         [ -s "$F/$l.exit" ] && [ "$(cat "$F/$l.exit")" != 0 ] || continue
         for g in $(jobs -rp); do kill -- "-$g" 2>/dev/null; done
         sed 's/\x1b\[[0-9;]*m//g' "$F/$l.log" | grep -E "FAIL|Error|error|WRONG|refused|complaint" | sort -u | head -12 | cut -c1-240 | sed "s/^ */$l: /"
         echo "gate shut: $l after $((SECONDS-t0)) s"; exit 1
      done
      sleep 1
   done
}
part types npx tsc --noEmit --incremental --tsBuildInfoFile "$F/types.json"
part old bash -c "node tools/checks.mjs --old && cd .. && npx tsc --noEmit --incremental --tsBuildInfoFile '$F/old.json'"
part checks env BAIL=1 node tools/checks.mjs
part windows timeout --foreground 400 node tools/windows.mjs "$F/b-new"
rest
# One after the other: with more than six browsers at once this card runs out of memory, and every picture is black.
[ -d "$F/b-live" ] && part pictures env SCRATCH="$F/pics" timeout --foreground 600 node tools/two-builds.mjs "$F/b-live" "$F/b-new"
rest
[ ! -d "$F/b-live" ] || tail -1 "$F/pictures.log" | grep -qE "^([0-9]+ differ|no difference)$" || { tail -3 "$F/pictures.log" | cut -c1-240; echo "gate shut: pictures prove nothing"; exit 1; }
part safari env HAND=1 SCRATCH="$F/pics-safari" timeout --foreground 600 node tools/two-builds.mjs "$F/b-new" "$F/b-new"
part phone timeout --foreground 400 node tools/phone.mjs "$F/b-new"
rest
part apple timeout --foreground 400 node tools/apple.mjs "$F/b-new"
rest
for l in old checks; do sed 's/\x1b\[[0-9;]*m//g' "$F/$l.log" | grep -E "looked through|^ *(Test Files|Tests) |FAIL|Error:" | sort -u | tail -9 | cut -c1-240 | sed "s/^ */$l: /"; done
[ "$(cat "$F/types.exit")" = 0 ] || head -20 "$F/types.log"
[ -d "$F/b-live" ] && grep -E "errors|differ|difference|STATE|the same files" "$F/pictures.log" | cut -c1-200
grep -E "errors [1-9]|differ|no difference|STATE" "$F/safari.log" | cut -c1-200 | sed 's/^ */safari: /'
grep -E "complaints|went wrong|all well" "$F/windows.log" | cut -c1-200
grep -E "things|WRONG|all well|went wrong" "$F/phone.log" | cut -c1-200 | sed 's/^/phone: /'
sed 's/^/apple: /' "$F/apple.log" | cut -c1-260 | head -12
echo "$((SECONDS-t0)) s"
[ "$(tail -1 "$F/safari.log")" = "no difference" ] || echo 1 > "$F/safari.exit"
for l in types old checks windows safari phone apple; do [ "$(cat "$F/$l.exit")" = 0 ] || { echo "gate shut: $l"; exit 1; }; done
echo "$SHA" > "$F/passed-sha.txt"; echo "gate open for $SHA"
}
main "$@"; exit $?
