# Berry Island • Graphics laboratory

[Shared rendering, materials and movement for new levels](docs/SHARED_ISLANDS.md)

[How a level is made and proven, and which tool to take for what](docs/MAKING.md)

[Play the 3D game](https://pnz1990.github.io/vooo-game/) · [Berry Island](https://pnz1990.github.io/vooo-game/berry/) · [Strawblaze Volcano](https://pnz1990.github.io/vooo-game/volcano/) · [Cherry Sky](https://pnz1990.github.io/vooo-game/cherry/) · [Graphics lab](https://pnz1990.github.io/vooo-game/graphics/) · [Overlook](https://pnz1990.github.io/vooo-game/graphics/?view=lake) · [Below water](https://pnz1990.github.io/vooo-game/graphics/?view=dive) · [First water film](evidence/water/first.mp4)

The lab lives in graphics/ and can be built alone. The [2D game](https://pnz1990.github.io/vooo-game/2d/) and [3D baseline](https://pnz1990.github.io/vooo-game/2d/3d/) are separate projects. The [first island](docs/ISLAND.md) runs from the opening bluff through Jan’s garden in berry/ with a separate entry point and the same renderer. The [motion studio](https://pnz1990.github.io/vooo-game/graphics/?view=stride) exercises its player controller and leg solver.

Use Node 24 in this directory.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

### One game

`npm run game` serves all of it: the little sea in world/ and the islands in berry/, volcano/, cherry/ and banana/. `npm run build` builds the five pages together, and what they share is loaded once.

- `shell/chapter.ts` plays any island. An island hands it a plan with its rules, its band and its guardian’s story.
- `shell/voyage.ts` is the way from page to page, and `shell/voyage.html.ts` what one sees meanwhile: Bramble’s melodica, filling with colour from left to right as in the first game. Building an island keeps the page busy for seconds, so everything on it moves by `transform` and `opacity` alone, which go on without the page. It is paced by how long this island took the last time. Where the browser can, the island he is likely to visit next is grown ahead of time.
- `shell/ledger.ts` reads every save and knows how far he has come. `shell/settings.ts` keeps sound, camera and quality for all pages.
- `berry/game/journal.ts` keeps one page per island, plus a satchel with his hearts and what he bought.
- **What every island has**, so that none of them has rules of its own: Moss with a counter at four or five places (`berry/game/stall.ts`, `berry/ui/counter.ts`, `berry/render/moss.ts`; the goods and the island they turn up on are in `berry/game/wares.ts`), and Pip, who after half a minute at the same riddle says how it is done (`berry/game/nudge.ts`, with a table per island in its `game/tips.ts`). Names of keys in what he says are written `[shield]`, `[jump]`, `[shoot]` and filled in by `berry/ui/words.ts`.
- **Tools travel.** The slingshot and the parasol come out of chests in the Cherry Sky and go with him from then on (`giftOf` in `berry/game/journal.ts`, `berry/game/sling.ts`, `berry/game/glide.ts`, drawn by `berry/render/tools.ts`). A pebble hits what is alive; a bell of the volcano answers only from right in front of it. The parasol opens once the island has its song back, so nobody floats past a riddle, and far from every road the wind takes him home.
- The little islands on the sea are sampled from the real ones. After changing a landscape run `RELIEF=write npx vitest run checks/relief.spec.ts`.

### Playing the island

Run `npm run island` here for the game or `npm run play` after building. The site publishes the chapter at its own [live address](https://pnz1990.github.io/vooo-game/berry/). View the [island plan and release notes](docs/ISLAND.md). The second chapter, [Strawblaze Volcano](docs/VOLCANO.md), lives in volcano/ and runs with `npm run volcano`. The third, [Cherry Sky](docs/CHERRY_SKY.md), lives in cherry/ and runs with `npm run cherry`.

| Action | Keyboard and mouse | Standard gamepad |
|---|---|---|
| Move relative to the camera | WASD or arrows | Left stick |
| Turn and tilt | Drag, or I J K L | Right stick |
| Sprint | Hold Shift | Hold right bumper |
| Jump, jump again in the air | Space | A |
| Read, open a chest, ride a flower again or ride back on a leaf circle | E | X |
| Finish the treasure shot early | E, Enter or Space | X or A |
| Bonk a nearby Strawbite or pod in front of Vooo | Tap Q | Tap left bumper |
| Guard, reflect peas and block Jan’s leap | Hold Q | Hold left bumper |
| Ask Pip for directions | C, or click the goal | Click left stick |
| Play the melodica after opening its chest | F or the notes icon | Y |
| Play notes | A S D F G H J K L and semicolon, W E T Y U O P for sharps | D-pad left and right for white keys, up and down for semitones, A to play |
| Echo Tablet lesson | Select Listen, Show me or By heart | X, left bumper or right bumper |
| Put the melodica away | Escape | B |
| Map | M | View |
| Pause, camera, sound, quality, return to lantern | Esc or P | Menu |
| Move through dialogue | Enter, Space, E or click | A |
| Skip dialogue | Esc | B |

On touch screens, drag the left side to run and the right side to look around. Tap the rising arrows to jump. Tap the Acorn Shield to bonk and hold it up to guard. The sparkle interacts with nearby objects. Tap the name below a treasure to return to the trail early. Use the notes icon to play the blue melodica. Touch the keys to play, or select Use microphone to play your own instrument. Pitch detection runs locally on HTTPS or localhost. Putting the instrument away stops the microphone. Turn your device sideways for a wider view. Each lantern refills your hearts and records where to resume in this browser under `vooo.berry.journal.v1`. Use the pause menu to start again.

**Camera**

Open Pause and select **Camera · Auto** or **Camera · Manual**. Auto comes round behind Vooo wherever he turns: push the stick to the side or back and he keeps to that direction while the view swings round, push it half way over and he runs a curve. It looks into bends, estimates the landing beyond drops, follows a lift and widens for Jan’s leap. Dragging or moving the right stick takes priority. Manual remembers the angle you set through bends, fights and lifts. Both modes avoid walls and support a deliberate recenter with C. The setting stays on this device when you close the game.

**Sun, wind and resolution**

Each 3D island has three Star Seeds. Find all three, in any order and across any number of visits, for one Heart Container and a full refill. The guardian gives a separate container. Hearts travel in both directions, so all three chapters together can bring Vooo from three hearts to nine. Older saves get credit when opened. Progress, collectibles and the clock stay local to each chapter. Starting an island over also removes the hearts earned on it.

In the Cherry Sky every chest holds something to use: four Heart Petals for one more container, a flask that catches Vooo once, a magnet for gems, a second pebble, a storm in the shield, a bell that finds chests and a scarf made of stars. The pause page lists them.

Choose **Replay · separate save** on the title screen to keep a second journey. Chapter links keep you in that journey. Main and replay hearts never mix. The games share storage when played on the same origin in the same browser profile, as on the live site. Separate development ports have separate storage. After building, run `node tools/hearts.mjs` for a same-origin Chromium test of all three chapters, migration, HUD, fanfare and replay isolation.

Thirty seconds of play advances the sky by an hour. The clock pauses with the game, appears in the pause menu and carries across saves. Wind is 0.2 and highlight glow is 1.0. Auto starts at 1.6× the viewport dimensions and can reduce them when the frame budget is tight. Select High in Pause for a fixed 1.6×, Balanced for 1× or Light for 0.75×. Light uses the sky for reflections. The graphics lab retains its independent controls.

**Finishing Berry Island**

Walk down the four flights beyond the two seals. Pass lantern seven and play the Song of Sprouting at the musical door. The keyboard sequence is **D G K · D G K · L J K**. Put the melodica away and meet Jan. Dodge the gold circle or hold your shield. When his leaves light up, jump onto them. After three bounces, collect the fourth heart and go to the little sprouts under the strawberry arch. Continue returns you to their planter with Jan awake. You can explore back across the island.

`node tools/traverse.mjs` plays through Sunrise Meadow on the keyboard and continues through Hollow Hill, Strawberry Fields, The Old Canopy, The Waterfall Cliff, The Windy Highlands and The Royal Garden with simulated standard gamepad inputs. It checks the vault, the map, pause, both song gates and Jan’s three phrases. It reloads at each lantern and at the little sprouts to verify the save. Use `NO_VAULT=1` to bypass the vault, `RIDGE=1` to test the pickers’ ridge, `FLOOR=1` for the forest floor, `MOON=1` to visit the lower seal first and `THROUGH=2` to stop at the listening house. `node tools/ear.mjs` plays the Song of Sprouting through a test microphone stream and checks permission handling. `TAKE=hill CUTS=flower,lift,shelf,step,cloud,burn,under,seed,reach,wish node tools/traverse.mjs` encodes selected portions of the run with ffmpeg. Set `SHOTS=1` to keep images or `PROD=1` to exercise a build. `node tools/berry.mjs 'lookout@{"pos":[18.4,31.3],"yaw":0.55,"pitch":0.36}'` places the camera at a particular location for inspection. Use `SITE` with a trailing slash to target a deployed game.

Use `KEYS=1 node tools/traverse.mjs` to play the waterfall, windmill and garden approaches with the keyboard. Use `W=844 H=390 node tools/touch.mjs` for a two-finger run in Chromium from a fourth-lantern save. Add `LAMP=5` to use the two wind lifts and open the Garden Gate on touch, `LAMP=6` to descend to the last lantern, or `LAMP=7` to play the song, face Jan and reach the sprouts. To measure the follow camera, use `W=1920 H=1080 node tools/island-meter.mjs light4 120`. The JSON output includes draw calls, geometry counts, simulation cost, pixel readback and per-pass timings. GPU queries depend on browser support. Tools use one rendered pixel per viewport pixel for repeatable comparisons. Add `DISPLAY_SCALE=1` to measure the game's full setting. `PROD=1 DISPLAY_SCALE=1 node tools/continuity.mjs` stresses the audio queue and checks the clock across pause and reload. The meter uses a fixed simulation clock, a warm-up and real frame timings.

### Graphics laboratory camera and controls

Open the scene picker at top left. Drag or use arrow keys to look. Fly with WASD and Q/E or use the two controller sticks. Shift speeds up. Scroll to dolly. Touch the lake to send a ripple, right drag or Shift-drag for a wake. On a touchscreen, use the stick and height buttons.

**R** resets the current composition. **G** opens the studio. **P** pauses motion. **F** toggles full screen. **H** hides controls and Escape restores them. The frame meter displays recent wall-clock intervals and pass times. GPU values arrive several frames late on browsers with timer queries. A dash means no measurement.

**Compare** pins the rendered frame to the left. Adjust the hour or the optics, change cameras, or fly to a new view and drag the divider. Close the studio and press Escape to clear the pin. **Save PNG** captures a clean frame. **Copy link** shares the current camera, scene, optical settings and clock, excluding transient ripple history. Add `&pause&clean` for a still.

### Reproducing the inspections

Install Playwright's Chromium with `npx playwright install chromium`. Film recording also needs ffmpeg with libx264. Use a WebGL 2 desktop browser with float colour buffers for interactive viewing. All art, including textures, is synthesized at runtime. Films and photographs in evidence/ are output only.

```sh
npm run shots -- lake water lilies dive river falls pool light terrain grove stone sky flight
W=1672 H=941 TIME=2.1 npm run shots -- 'lake@{"label":"noon","settings":{"hour":12}}'
OUT=test-results/benchmark W=1920 H=1080 npm run measure -- flight 60
OUT=test-results/film W=1120 H=630 TAKE=water KEEP=1 npm run film -- lilies:3.5 dive:2.5 falls:2.5 flight:3:7
node tools/live.mjs
```

Film segments use view, duration in seconds and an optional start time, separated by colons. FPS defaults to 24. Fixed-time recordings reproduce movement independently of render throughput. Set PROD=1 to exercise the production bundle, SITE to target a served laboratory directory with a trailing slash, MESA=1 for a windowed native GL inspection, ASYNC=1 to omit the synchronizing pixel read from a benchmark. The default Playwright path uses software WebGL in headless mode.

[Failure audit](docs/AUDIT.md) · [Research and licensing](docs/SOURCES.md) · [Experiments and decisions](docs/EXPERIMENTS.md)
