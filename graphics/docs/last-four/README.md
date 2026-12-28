# Levels 7 to 10: what holds for all of them

Four islands, built side by side: `mallow/` (Marshmallow Mountains), `bay/` (Bubble Bottom Bay), `deep/` (Challenger Deep),
`castle/` (Blackberry Castle). Each has a page here. What must stay a surprise stands in `SPOILERS.md`: never in a commit
title, a report or a chat.

## The story behind them

The Blackberry King made the guardians forget. He lives in the castle where nobody goes any more, and the Hush, the grey wind
with its five falling notes, is what he let out of his windows. On the first six islands somebody mentions now and then that
the wind smelt of brambles, or that a thorn was stuck in a door. In the mountains one sees the castle from the summit for the
first time, far off, with one light in it. In the bay his letters wash ashore. In the deep lies what he threw away. By the
fourth island he knows that Vooo is coming.

He is grim and a little frightening: tall, thorny, dark violet, slow and polite, and very offended. Never gore, never a
sudden shock, nothing that a child of six cannot play before going to bed.

## What goes from island to island

| Gift | From | Needed later |
| --- | --- | --- |
| Rain Song, boomerang, Bubble Spell, sword, boots, parasol | islands 1 to 6 | 7: rain freezes into steps of ice, the boomerang throws switches. 8: the bubble is his first breath |
| `lamp` Miner's Lamp | 7, early, in the mine | 8 the wreck, 9 everywhere, 10 the cellars |
| `sled` the shield as a sled | 7, main road | 7 the long run, 10 the coal chute |
| `summit` Summit Song: the storm lies down | 7, main road | 8 calms the open sea, 9 a current, 10 the wind on the roofs |
| `echo` Echo Song: what is hidden answers | 7, a side quest | 8, 9 and 10 for hidden things. Never needed on a main road by whoever has not got it: there, somebody teaches it again |
| `tide` Tide Song: high and low water | 8, main road | 9 the lock on the way down, 10 the moat |
| `anchor` Anchor Hammer | 8, main road | 9 walks against currents, 10 cracked walls and chains |
| `gills` Sea Pearl: breath | 8, main road, half-way | 9, 10 the moat and the sewer |
| `gleam` Light Spell: shadows go | 9, main road | 10 the shades of the castle |
| `truth` Truth Pearl | 9, from the guardian | 10 the missing glass of the goggles |
| `deep` Hymn of the Deep: old doors know it | 9, main road | 10 one old door |
| `goggles` Walnut Goggles | 10, early | 10 false walls, false floors, false traps, and steps nobody sees |

Whoever opens an island by its address gets what the main roads before it give (`game/journal.ts`).

## What every one of them has

Look at the caverns (`cotton/`) and the jungle (`grape/`) for how each of these is done, and at `docs/SHARED_ISLANDS.md`.

1. An open world: places in any order, seen from afar, more than one way to most of them. Wide, but with something to find
   every twenty metres. No long empty corridors, few level stretches, no way round everything over the top.
2. A main road of three things that can be done in any order, then a song at a tablet, a gate that opens to that song, a guardian.
3. At least four side quests with people in them. Three of those give the Star Seeds `star1` to `star3`; all three together are a heart.
4. Puzzles as in Ocarina or Breath of the Wild: seen, understood, solved, with something to play with in the world and not
   with a panel. Each of the island's own abilities in at least three different puzzles. No puzzle of an older island again.
5. Enemies of its own, two or three kinds, each beaten in its own way.
6. Moss with his stall, lanterns, chests with prizes worth having, signs with dry humour, hints when one is stuck (`tips.ts`),
   the page of errands, the map, an ending by the guardian's side. The same words and buttons as everywhere.
7. One thing nobody expects (`SPOILERS.md`).
8. Room for a six-year-old: nothing needs more than two goes; a fall costs a heart and ten seconds.

## Pictures

The bar is Breath of the Wild and the user's own paintings (each page names them; look at them before you start and again
beside your own pictures before every release). Matte, never glossy. Clean cel shading without ink outlines, painterly
gouache in the ground and the rock. Nothing square, no sheet of one repeated pattern, no straight edges on natural things.
Everything drawn in code. Shadows smooth. Nothing fades near the camera; the camera stays clear instead. What is pushed looks pushed.
From the first section on: light that comes round the corner (`tools/lattice.mjs`), real rock (`crag`, `closeup`), sward and
leaves with depth, beams, contact shadows, shared water. No second pass later.

## What it may cost

On this card, at the usual window: 3.1 ms at its heaviest place, better 2.8. At most about 4,500 buffers and what
`tools/phone.mjs` allows of memory. No pause longer than 8 ms while playing: make everything before the page opens or while
nothing moves. Script under 2 ms a step. Measure with `tools/bench.mjs` before you say that a section is done.

## How it is proven

- `checks/<isle>-play.ts`: plays the whole main road and every side quest without a picture, on foot, with the buttons a
  player has (`checks/bot.ts`), in more than one order, and once more from a save made at every lantern.
- `checks/<isle>.spec.ts`: every gate is shut to whoever tries it early (jumping, gliding, swimming, the boat, the sled), every
  place can be reached and left again, nobody gets stuck between two things, nobody gets out of the world.
- `tools/play.mjs <isle>`: the same play in the real page without an error, and `tools/film.mjs` or `tools/try.mjs` for
  pictures of every section. Look at them. Then `tools/shelf.mjs`: every object from near.
- `node tools/checks.mjs`, `npx tsc --noEmit -p .`

## Working side by side

- Each agent has a work tree and a branch of its own (`isle/<name>`) and changes only its folder, its checks
  (`checks/<isle>*`) and its page here. An island never imports from another one.
- Something shared that is missing or wrong: a small commit of its own titled `Shared: …`, that leaves the other islands as
  they are (a new option, off by default). Say so in your report. Something large: ask the coordinator first.
- The coordinator alone merges, registers the island on the map, compares pictures between islands, and pushes.
- Everything that opens a browser goes through the queue: `card.sh <command>`. Never more than one at a time per agent.
  Checks without pictures: `WORKERS=2`.
- Commit at least once an hour, in plain English, about what one can now do in the game, without spoiling anything.
- In code and comments: the voice that is already there. Short names, dense lines, remarks only where something is not evident.
