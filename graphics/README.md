# Vooo in 3D

The 3D game: a title page, a little sea with every island on it, and six islands so far. All of it is grown in
code and painted with WebGPU, at most sixty pictures a second. [Play it](https://pnz1990.github.io/vooo-game/).

Use Node 24 in this folder.

```sh
npm ci
npm run game         # serves the sea and every island at http://127.0.0.1:5199/world/
npm run draft        # the workshop, to try out a piece of a level without an island
npm run dev          # the graphics lab
npm test             # the checks whose program has changed; test:all runs every one
npm run build        # types, the lab and the game
npm run play         # serves the built game
```

## What is where

| Folder | What it holds |
|---|---|
| `world/` | The title and the little sea |
| `berry/` `volcano/` `cherry/` `banana/` `grape/` `cotton/` | The islands. Each has its land, riddles, cast, light and journal, and may not import from another island |
| `shell/` | What surrounds every island: the wiring of a chapter, the way from page to page, controls, menus, map, melodica, settings |
| `src/` | What the islands share: rules of play, camera, cast, movement, plants and buildings, the painter in `src/gpu`, light and materials in `src/render` |
| `workshop/` | Drafts of levels, and the shelf that shows one of every shared thing |
| `checks/` | The checks. Some of them play a whole island by its rules |
| `tools/` | Playing, photographing, measuring and releasing |
| `door/` | The front page, and what makes the game work without a connection |
| `docs/` | See below |
| `evidence/` | Pictures and films that the docs refer to. Nothing in the game loads them |

Music and sounds come from the 2D game's `../src/audio`.

## Docs

The docs of the islands give their secrets away.

| | |
|---|---|
| [MAKING.md](docs/MAKING.md) | How a level is made, proven and released, and which tool answers which question |
| [SHARED_ISLANDS.md](docs/SHARED_ISLANDS.md) | Everything an island gets from the shared libraries, and how to wire a new one |
| [WEBGPU.md](docs/WEBGPU.md) | How the picture is made and what it may cost |
| [PERFORMANCE.md](docs/PERFORMANCE.md) | Which optimizations the game uses and how to speed it up while keeping the same picture |
| [ISLAND.md](docs/ISLAND.md) | Level 1, Berry Island |
| [VOLCANO.md](docs/VOLCANO.md), [STRAWBLAZE.md](docs/STRAWBLAZE.md) | Level 2, Strawblaze Volcano, and its rework |
| [CHERRY_SKY.md](docs/CHERRY_SKY.md) | Level 3, Cherry Sky |
| [BANANA_FACTORY.md](docs/BANANA_FACTORY.md) | Level 4, Banana Factory |
| [GRAPE_JUNGLE.md](docs/GRAPE_JUNGLE.md) | Level 5, Grape Jungle |
| [COTTON_CAVERNS.md](docs/COTTON_CAVERNS.md) | Level 6, Cotton Candy Caverns |
| [EXPERIMENTS.md](docs/EXPERIMENTS.md), [SOURCES.md](docs/SOURCES.md) | The first studies of the lake, and what they were based on |

## One game

- `shell/chapter.ts` plays any island. An island hands it a plan with its rules, its band and its guardian's story.
- `shell/voyage.ts` is the way from page to page, and `shell/voyage.html.ts` what one sees meanwhile. Building an
  island keeps the page busy for seconds, so everything there moves by `transform` and `opacity` alone.
- `shell/ledger.ts` reads every save and knows how far he has come. `shell/settings.ts` keeps sound and camera preferences
  for all pages. Every device renders the scene at 75% of the canvas width and height.
- `src/gameplay/journal.ts` keeps one page per island, plus a satchel with his hearts and what he bought.
- Every island has Moss with a counter (`src/gameplay/stall.ts`, `shell/ui/counter.ts`, `src/cast/moss.ts`, goods in
  `src/gameplay/wares.ts`), and Pip, who says how a riddle is done when somebody is stuck (`src/gameplay/nudge.ts`, with
  a table per island in its `game/tips.ts`). Keys in what he says are written `[shield]`, `[jump]`, `[shoot]` and filled
  in by `shell/ui/words.ts`.
- Tools travel. What comes out of a chest on one island goes with him to all others (`shell/bag.ts`,
  `src/gameplay/gifts.ts`, `src/gameplay/hands.ts`, drawn by `src/cast/tools.ts`).
- Three Star Seeds on an island make one Heart Container, and its guardian gives another.
- The little islands on the sea are sampled from the real ones. After changing a landscape run
  `RELIEF=write npx vitest run checks/relief.spec.ts`.
- The bounced light of an island is baked into its `light.bin`. After changing its land, things or colours run
  `tools/lattice.mjs`; [WEBGPU.md](docs/WEBGPU.md) says how.

## Tools of the first island and the lab

[MAKING.md](docs/MAKING.md) lists the tools for every island. These are older and know only Berry Island or the lab:

| Tool | What it does |
|---|---|
| `tools/traverse.mjs` | Plays Berry Island on keys and pad, section by section |
| `tools/touch.mjs` | Plays parts of it with two fingers |
| `tools/ear.mjs` | Plays its song into a test microphone |
| `tools/berry.mjs` | Puts the camera at a place of it |
| `tools/continuity.mjs` | Stresses the sound and checks the clock across a pause and a reload |
| `tools/hearts.mjs` | Checks hearts and saves across the first islands |
| `tools/live.mjs` | Opens the published lab and tries its controls |
| `npm run shots`, `npm run film` | Pictures and films of the lab, such as `npm run shots -- lake water` |
