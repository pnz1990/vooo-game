# How a level is made and proven

What held the work up, what was done about it, and which tool to take for what. What an island gets from the shared
libraries is in [SHARED_ISLANDS.md](SHARED_ISLANDS.md); how the picture is made, and what it may cost, in [WEBGPU.md](WEBGPU.md).

## From an idea to the public address

1. **Draft** in the workshop: `npm run draft`, no island needed (`workshop/level.ts`).
2. **Look** at any place of an island without playing there: `tools/eye.mjs` from wherever the lens likes,
   `tools/standing.mjs` with Vooo in the picture as a player has it, `tools/shelf.mjs` for one of everything from near.
3. **Check** what the change touches and nothing else: `npm test`.
4. **Play** the island from start to finish in the page: `tools/play.mjs`. Before a level is shown to anybody: `tools/round.mjs`.
5. **Release**: `tools/gate.sh`, push, `tools/golive.sh`. The first says no before anything is public, the second proves that
   what is public is what was tested.

## What held it up

| What it was | What was done | Before → now |
| --- | --- | --- |
| Every check ran after every change | `tools/program.mjs` knows which files a check depends on; whatever has passed with the very same files is not run again, in any work tree | all of 93 files → a remark or a shader: none; one island: its own |
| The release was a dozen steps by hand, and one was forgotten now and then | `gate.sh`, `golive.sh`, `round.mjs` | a page of notes → three commands |
| Long searches held up everything else | They run beside the others, collision trees are sorted by other cores, `Line.find` and `Contact` leave out what cannot matter | `crown` alone 125 → 90 s |
| The gate said after 13 minutes what it had known after seven seconds | Its first part that fails shuts it at once and sends the others home | 13 minutes → one |
| A long search was called broken because the machine was busy | A limit of 15 minutes; a search that is slow is reported as slow | the last gate it shut: six searches, none of them wrong |
| "It should still play the same" was a feeling | `tools/steps.mjs` compares every step he takes, to the last bit, with another work tree | 1.8 million steps in five islands |
| "It should still look the same" was a feeling | `tools/two-builds.mjs`: fourteen moments of every island, dot by dot | three minutes |
| An island took long to open, dozens of times a day | Maps are baked and trees sorted by other cores, shapes written once | script of Cherry 7.1 → 5.0 s, Volcano 5.4 → 4.2 s |
| Black pictures on iPhones that nobody here could see | `tools/phone.mjs` counts what a phone's card has to hold; `tools/apple.mjs` sends every shader through Safari's own compiler; `HAND=1 two-builds` compares the phone's way with the usual one; `poor.mjs` and `refused.mjs` try a weaker card and a stubborn one | found by the player → found by the gate |
| Every machine measured something else | `tools/rhythm.mjs` takes the pauses of the shared card out; `tools/bench.mjs --floor` holds the result against the game before WebGPU | a wrong "2.9 times faster" → the true 1.4 |
| Each island had its own copy of the same thing | The shared libraries, see SHARED_ISLANDS.md; an island may not import from another one | 103 kinds of things listed there |

## Which tool for what

| Question | Tool |
| --- | --- |
| What does a picture cost, and may it? | `tools/bench.mjs <build> out.json`, then `tools/bench.mjs --floor out.json`. `AT=grass`, `HIDE=Sward`, `DEAR=8` to find out about one thing |
| Does a shared part work away from the island it came from? | `DRAFT=workshop/shelf npm run shots:draft -- <folder>` |
| What is painted at this dot of the picture? | `tools/whatis.mjs` |
| The lie of the land has changed. What has to follow? | The little island on the world map: `RELIEF=write npx vitest run checks/relief.spec.ts`. To move ground without moving a single plant, use `relief.amend` (the bays in `grape/stage/land.ts`) |
| What does an island spend its loading on? | `tools/hot.mjs` |
| What jumps into the picture? What moves in steps? | `tools/pops.mjs`, `tools/jerks.mjs` |
| Is anything drawn that lets him through, or the other way round? | `tools/solid-audit.mjs` |
| Can he get out where he should not? | the `*-gates` checks, `tools/flood.ts` |
| Is something drawn one by one that the card could choose for itself? | `tools/outsiders.mjs` |
| Is anything missing that was thought to be hidden? | `tools/veil.mjs` |
| Did only the speed change? | `tools/steps.mjs`, `tools/two-builds.mjs` |
| Will it run on an iPhone? | `tools/phone.mjs`, `tools/apple.mjs`, `tools/poor.mjs`. A real phone is still the only proof |

Two rules that cost the most time when they were broken: **nothing else runs on this machine while the gate or a measurement
does**, and **a picture is looked at from where the player stands**, not only from where it looks best.
