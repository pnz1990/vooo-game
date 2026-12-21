# Berry Island • Graphics laboratory

[Play Berry Island](https://pnz1990.github.io/vooo-game/berry/) · [Graphics lab](https://pnz1990.github.io/vooo-game/graphics/) · [Overlook](https://pnz1990.github.io/vooo-game/graphics/?view=lake) · [Below water](https://pnz1990.github.io/vooo-game/graphics/?view=dive) · [First water film](evidence/water/first.mp4)

The lab lives in graphics/ and can be built alone. The [2D game](https://pnz1990.github.io/vooo-game/) and [3D baseline](https://pnz1990.github.io/vooo-game/3d/) are separate projects. The [first island](docs/ISLAND.md) is being developed in berry/ with a separate game entry and the same renderer. The [motion studio](https://pnz1990.github.io/vooo-game/graphics/?view=stride) exercises its player controller and leg solver.

Use Node 24 in this directory.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

### Playing the island

Run `npm run island` here for the game or `npm run play` after building. The site publishes the chapter at its own [live address](https://pnz1990.github.io/vooo-game/berry/). View the [island plan and release notes](docs/ISLAND.md).

| Action | Keyboard and mouse | Standard gamepad |
|---|---|---|
| Move relative to the camera | WASD or arrows | Left stick |
| Turn and tilt | Drag, or I J K L | Right stick |
| Sprint | Hold Shift | Hold right bumper |
| Jump, jump again in the air | Space | A |
| Read, open a chest, ride a flower again or ride back on a leaf circle | E | X |
| Face a pea pod and raise the Acorn Shield | Hold Q | Hold left bumper |
| Ask Pip for directions | C, or click the goal | Click left stick |
| Play the melodica after opening its chest | F or the notes icon | Y |
| Play notes | A S D F G H J K L and semicolon, W E T Y U O P for sharps | D-pad left and right for white keys, up and down for semitones, A to play |
| Echo Tablet lesson | Select Listen, Show me or By heart | X, left bumper or right bumper |
| Put the melodica away | Escape | B |
| Map | M | View |
| Pause, sound, quality, return to lantern | Esc or P | Menu |
| Move through dialogue | Enter, Space, E or click | A |
| Skip dialogue | Esc | B |

On touch screens, drag the left side to run and the right side to look around. Tap the rising arrows to jump. The sparkle interacts with nearby objects. Use the notes icon to play the blue melodica. Touch the keys to play, or select Use microphone to play your own instrument. Pitch detection runs locally on HTTPS or localhost. Putting the instrument away stops the microphone. Turn your device sideways for a wider view. A lantern refills hearts and records where to resume in this browser, under the separate key `vooo.berry.journal.v1`. Use the pause menu to start again.

`node tools/traverse.mjs` plays through Sunrise Meadow on the keyboard and continues through Hollow Hill, Strawberry Fields, The Old Canopy, The Waterfall Cliff, The Windy Highlands and The Royal Garden with simulated standard gamepad inputs. It checks the vault, the map and pause, then reloads at each lantern to verify the save. Use `NO_VAULT=1` to bypass the vault, `RIDGE=1` to test the pickers’ ridge, `FLOOR=1` for the forest floor, `MOON=1` to visit the lower seal first and `THROUGH=2` to stop at the listening house. `node tools/ear.mjs` plays the Song of Sprouting through a test microphone stream and checks permission handling. `TAKE=hill CUTS=flower,lift,shelf,step,cloud,burn,under,seed,reach,wish node tools/traverse.mjs` encodes selected portions of the run with ffmpeg. Set `SHOTS=1` to keep images or `PROD=1` to exercise a build. `node tools/berry.mjs 'lookout@{"pos":[18.4,31.3],"yaw":0.55,"pitch":0.36}'` places the camera at a particular location for inspection. Use `SITE` with a trailing slash to target a deployed game.

Use `KEYS=1 node tools/traverse.mjs` to play the waterfall, windmill and garden approaches with the keyboard. Use `W=844 H=390 node tools/touch.mjs` for a two-finger run in Chromium from a fourth-lantern save. Add `LAMP=5` to use the two wind lifts and open the Garden Gate on touch, or `LAMP=6` to descend to the last lantern. To measure the follow camera, use `W=1920 H=1080 node tools/island-meter.mjs light4 120`. The JSON output includes draw calls, geometry counts, simulation cost, pixel readback and per-pass timings. GPU queries depend on browser support. The meter uses a fixed simulation clock, a warm-up and real frame timings.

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
