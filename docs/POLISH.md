# Phase 10 polish: checklist and evidence

goal.txt Phase 10 lists eleven areas. Each one below says what is in the game and how it is proven.
"e2e" means a Playwright test in `tests/e2e` (real Chromium, production build); "unit" means Vitest in
`tests/unit`. The full suite runs before every push.

## Animation
- Vooo: a rigged, painted body with run and walk cycles, squash and stretch on jumps and landings,
  blinking, breathing, a lean into speed, a breaststroke and flutter kick when swimming, a knockback
  pose, a simulated cloth cape, and a hop with both arms up at the goal.
- Enemies and bosses: painted after the user's enemy and boss sheets, each with idle, attack, hurt and
  defeated faces and poses.
- Proof: e2e "Vooo is animated and the world answers with effects" drives the real animation code
  at 60 Hz and measures it: the torso breathes at rest, legs and arms swing through a stride while
  running, the body stretches in the air and squashes on landing. The solver tapes play every
  level in the browser (e2e `tapes.spec.ts`).

## Audio
- A composed theme for each of the ten worlds plus title, boss and victory music (`src/audio/music`),
  and synthesized sound effects for every game event, panned to where they happen.
- Proof: e2e "music and sound effects really play" reads a real signal on the final mix and checks
  the track changes per screen; unit `audio.test.ts` plays a full loop of every song and fires every
  sound effect.

## Visual effects
- Particle dust, stars, juice splashes, rings, flashes, fireballs and glows for every event
  (`src/render/fx.ts`); per-world atmosphere: light rays, caustics, mist, bokeh, embers.
- Proof: the same e2e test measures dust particles while running, and a stomp's particle burst,
  score and combo popups and camera shake; other e2e tests check frames are not blank.

## Gameplay feedback
- Hit-stop, screen shake and a camera punch on big hits; combo popups; a red flash when hurt.
- Phone vibration and gamepad rumble for hits, stomps, heavy landings and boss moments, with a
  Vibration switch in Settings.
- Proof: unit `haptics.test.ts`; e2e "getting hit buzzes the phone, and the Vibration setting turns it off".

## Camera
- Smooth follow with lookahead in the running direction; arenas frame the whole boss fight. Vooo sits
  a little below the middle on any route, high or low, and the view leans down ahead of a fall.
- Proof: e2e "the camera frames Vooo the same way on a high route as on the ground".

## Performance
- Measured on the production build, per level: load 320-860 ms, 55-72 draw calls, 0.6-2.2 ms of
  JavaScript per frame. Textures and shaders are uploaded while the level fades in, so nothing
  hitches mid-level.
- The game is fill-bound: in software rendering (this machine has no GPU), halving the pixel ratio
  made a frame 3.7x cheaper, while bloom cost ~15% and the backdrop ~20%. So the render
  resolution is dynamic: it steps down when frames miss ~45 fps and climbs back with headroom,
  never returning to a step that failed on that level, so it cannot oscillate.
- Not measured: frame rate on a real phone GPU. The software renderer is a worst case (a few fps at
  full resolution); the dynamic resolution is what protects real devices.
- goal.txt asks for smooth play in a modern desktop browser. The GPU-independent half of that is
  proven per level by the e2e "performance budget on every level" (production build): CPU frame
  cost (simulation, events, animation, effects, scene updates) 0.1-0.4 ms median and at most
  3.2 ms at the 95th percentile, 55-74 draw calls, 2k-97k triangles, and fewer than 300 live
  textures (a shared art cache: reloading a level does not grow it). Budgets that fail the
  test: 6 ms median, 12 ms p95, 150 draws, 400k triangles, 400 textures. The GPU side is a
  handful of full-screen passes (render, bloom, grade) over this geometry.
- To measure a real device: open https://pnz1990.github.io/vooo-game/?fps and play. A readout at
  the bottom shows frames drawn per second, the worst frame in that second, the resolution scale
  and buffer size, and the GPU the browser reports. Target: 55+ fps with res at 100%.
- Proof: unit `resolution.test.ts` (steps down, floors, climbs back, no oscillation, ignores
  hitches); e2e "dynamic resolution" sees the buffer shrink in the slow test browser and reset
  for a new level.
- GPU memory leaks fixed: the backdrop layers and the hero's cape were left behind on every level load.
- Proof: e2e "replaying levels does not leak GPU memory" (fails without the fix: 172 -> 188 textures).

## UI
- Title, world map, pause, settings, how-to-play, results, knocked-out and victory screens, all with
  keyboard, gamepad and touch.
- Every panel fits a landscape phone without scrolling. On touch screens, How to play explains the
  on-screen buttons. Portrait phones are asked to turn sideways.
- Proof: e2e mobile tests check that the Settings and How to play controls and the Continue button
  are inside the viewport.

## Progression
- Worlds open one by one on the overworld map; Heart Containers from bosses; the Slingshot, Wind
  Boots and Protection Bubble from chests open new routes; Star Seeds and memories to collect.
- Proof: e2e "completing a level opens the next world on the map"; e2e map tests for locked
  worlds; unit gameplay tests for items and containers; e2e "the Memory Rift ends the journey".

## Save/load reliability
- Progress and settings are validated field by field on load; a corrupted save falls back safely.
  Writes are guarded against private mode and full storage.
- Resume after a reload: each checkpoint lantern snapshots the level, so a dropped tab comes back at
  the lantern with all progress. Snapshots only apply to the build and level layout that wrote them.
- Proof: e2e "a corrupted save never breaks the game"; unit `save.test.ts`; unit `resume.test.ts`
  (a resumed solver run ends byte-identical to an uninterrupted one in levels 1, 6 and 9); e2e
  "a reload mid-level brings Vooo back at the last lantern".

## Level transitions
- Fades between title, map and levels; textures are pre-uploaded during the fade; Vooo walks the map
  path to the next world; region banners name each area as you enter it.
- Proof: e2e "Vooo walks the map path to an opened world"; e2e flow tests.

## Overall consistency
- One art direction across all ten worlds, matched to the user's concept paintings (one per level,
  plus the overworld key art) and to the enemy, boss, prop and hero sheets. The hero's name is
  spelled Vooo everywhere, and the design doc describes the hero as the sheet draws him.
- Levels 6-10 and the title were matched to their concept paintings with the same loop as levels
  1-5 (screenshot, list discrepancies, fix, repeat):
  - 6 Cotton Candy Caverns: one warm-rose cavern in depth (chambers, columns, big pink, cyan,
    lilac and amber crystals, pink floss falls misting), warm mauve-brown rock, no slab wall.
  - 7 Marshmallow Mountains: brown cliffs under thick snow, rounded snow-capped peaks, the cable
    car (lattice towers, cables, gondola), falling snow, rocky foreground, less glare.
  - 8 Bubble Bottom Bay: the sunken ship and the shell palace in the kelp, sandy cliffs, saturated
    coral.
  - 9 Challenger Deep: slate teal-grey instead of royal blue, smoking vents, tube-worm gardens
    visible above the ground line, darkness kept but legible.
  - 10 The Memory Rift: memories in true colours, grey stone under moss, roots under the islands,
    golden waterfalls, green ferns.
  - Title: the overworld key art painted in code (Vooo from behind on a hill, floating world
    islands over a golden cloud sea).
- Proof: before/after screenshots at each level's checkpoints in the session log; e2e "every
  backdrop layer tiles seamlessly" (it caught a cave-ceiling seam introduced here, fixed); e2e
  "the title shows the painted vista".
