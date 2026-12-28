# Cotton Candy Caverns, level 6 in 3D

A cave a hundred and sixty metres long and a hundred wide, that can be walked in any direction. The page lives in
`cotton/`. Nobody in it has slept for a very long time.

## The secret

**The cave is a music box.** Somebody very large built it, for somebody who could not sleep. Floss and crystals have
grown over everything since. Nobody in there knows, and nobody is told, but the names have kept it:

- It has four corners. No other cave has. The chart shows a box, with a hinge along the north.
- One comes in through **the Keyhole**.
- **The Rolling Hill** in the west is the cylinder. The rows of stumps on it are its pins.
- **The Singing Steps** in the east are the comb.
- **The Coil** in the north-west is the mainspring, and what stands on it is the key.
- The sky in there is painted, and the crescent moon has fallen out of it: that is where the light comes in.
- The round thing at the bottom of the lake is the stage, and **Sir Floofalot** is not guarding anything. He is the dancer.

When all three play again and Vooo plays the Lantern Lullaby, the lid opens.

## What there is to do

| | Errand | Where | What it asks |
|---|---|---|---|
| Main | **Three things that have stopped** | in any order | A great crystal stands by each, and lights up. |
| | The Rolling Hill | west | Three candy canes are wedged under it. Bonk them out, and the hill rolls. Run along the top of it to the other end. |
| | The Singing Steps | east | A keyboard to jump on. The steps show a tune, two notes, four, seven, and he jumps it after them. It is the lullaby. |
| | The Coil | north-west | Up on the frogs’ bubbles, through a gallery where sugar needles never stop falling, **with a bubble of his own**, and round and round with the key. Down by the slide. |
| | The Lantern Lullaby | the village of Nod | Echo Tablet |
| | Sir Floofalot | on the lake | Six hits, on the helmet or with any weapon, but only while his lance is stuck. He turns on his toes (jump), runs (step aside), hides in one of four heaps of floss fog (go to the one that yawns). `game/knight.ts`, `src/cast/keepers/floofalot.ts`, `parts/stage.ts` with the ending. |
| Side | **The cloud that cries** | behind the hill | Drizzle melts floss, so everybody sends him away. Who sits still long enough, he comes to. He teaches the **Rain Song**. |
| | **The moon** | in the east | A bale of floss that nothing cuts. Rain melts it. In it lies what has fallen out of the sky: the **boomerang**. |
| | Counting sheep | the meadow | Seven sheep of floss, a gate, and somebody who falls asleep counting. Six walk away from him, the black one follows, and in the rain they all follow. A Star Seed. `parts/flock.ts` |
| | Seven stars on threads | over the lake | They answer only to the moon and shine for 26 seconds. All seven at once: a Star Seed. `parts/mobile.ts` |
| | Up the clouds | over the lake | Ten clouds of floss that sink under him. Not in the rain. A Star Seed. `parts/climb.ts` |

**Nod** (`stage/village.ts`, `actors/people.ts`, `parts/nod.ts`): five houses in nightcaps, a bed that throws one up to three
gems, and people who say where everything is. Their windows go dark at the end.

`checks/cotton-journey.spec.ts` plays all of it in one go, with the foes; its walkers live in `checks/cavern.ts`.

## New for every island

- **Two hands**: one tool for far (slingshot or moon boomerang), one for near (sword), and the shield. What is in them is
  chosen on the satchel's page, or with a button.
- **The bubble**: one minute in which nothing hurts. Then it has to rest. It bursts at the feet of a guardian.
- **The Rain Song** can be played anywhere.

## The land

x is east, n is north, the middle of the lake is (2, 0), water lies at 0. The walls stand at x = ±80, n = ±50.

| Place | x, n | y |
|---|---|---|
| The Keyhole | 0, -45 | 13 |
| The landing, Moss | 0, -25 | 1.6 |
| The lake, the stage | 2, 0 | 0 |
| The Rolling Hill | -54, -22 to 18 | top 6.5 |
| Behind the hill: Drizzle | -72, -10 | 1.5 |
| The Coil | -62, 34 | 13 |
| The gallery | -46 to 28, 44 | 12 |
| The frogs' pond | 36, 37 | 1.5 |
| The great fall | 4, 47 | 22 |
| The meadow, Nod | 60, 28 and 60, 6 | 2 |
| The Singing Steps | 40 to 60, -30 | 2.2 |
| The bale | 71, -12 | 2 |

## The picture, right from the start

The user on 2026-12-27: new levels get every improvement of the picture from their first section on, so that nobody has to
go over them again. What `docs/WEBGPU.md` still calls "coming" is therefore built here, as shared pieces that the older
islands can take over later:

| What | Where | For what in here |
|---|---|---|
| Light that bounces, also from what is not in the picture | `src/render/bounce.ts`, `src/render/roof.ts` | crystals, windows and the light under the hole colour the rock and the floss round them |
| Clouds with a body | `src/environment/floss.ts` | the clouds one can climb, the cloud that cries, trees, sheep: meshes with a pile that light goes into. The knight's fog is `Clouds` in `src/render/steam.ts` |
| Particles on the card | `src/render/rain.ts` | rain and where it strikes, heard through `Shower` in `src/gameplay/ambience.ts`; dust and spray come from `beams` and `waterfall` |
| A closed cover of grass, rock with a height, contact shadows, reflections in the picture | already shared | everywhere |

The floor for speed stays: `node tools/bench.mjs --floor`.
