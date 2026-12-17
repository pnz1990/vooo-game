# Vooo’s Adventure · The World That Forgot Its Song

A separate third-person adventure in the same repository. All meshes, animation, UI ornament, textures, lighting, sound and music are produced in code. No art downloads. The browser build runs independently, including its two audio workers.

## Run

Use Node 24. Run `npm ci` at the repository root once for the pinned shared toolchain. Then from the root

```sh
npm --prefix adventure run dev
npm --prefix adventure test
npm --prefix adventure run build
npm --prefix adventure run preview
```

Open http://127.0.0.1:5183/ in a WebGL2 browser for development. Static hosting needs only adventure/dist/. Use HTTPS or localhost for optional microphone input. On Pages the workflow adds this build to /vooo-game/3d/ and leaves the original entry at /vooo-game/. The 3D save is local to the browser under vooo.archipelago.v1. Open the pause menu to save. Finds, songs, lanterns and major progress also save automatically. Returning places Vooo at the last checkpoint.

## First steps

Go to Bramble, the tree with the gold pin. Press E to talk. Take her melodica from the chest beside the lantern. The diamond points toward your next objective. Press G to face it. Ring the echoes in Pip’s order, play at the seal, then help the Keeper remember. Pick up the heart and walk through the golden songwind ring. You can also swim between islands and use the map to return. Take five gems and a new Star Seed to a wishing spring for an extra heart.

| Action | Keyboard and mouse | Gamepad |
| --- | --- | --- |
| Move, sprint, walk | WASD, Shift, Alt | left stick, LT, tilt lightly |
| Look, zoom, face objective | drag or arrows, wheel, G | right stick, R3 to face |
| Jump again in air, hold to glide, climb or surface | Space | A |
| Dive | C | B |
| Bop or swing, shoot, guard | X, F, hold Q | X, RT, hold LB |
| Talk, inspect, advance | E, Enter | RB or A in dialogue |
| Map, journal, free play | M, J, R | View, D-pad up, Y |
| Pause, back, skip speech | Esc | Start or B in menus |
| Select in menus | arrows and Enter or click | D-pad and A |

The blue keyboard runs F3–C6. Click any key, use A S D F G H J K L ; for C4–E5, or use the arrows / D-pad and Enter / A. Space or A plays the highlighted key in guided mode. P or gamepad X demonstrates the tune. Play at your own pace or try the timed and memory modes. Choose Use microphone to play a real instrument. Stay quiet briefly and then hold one reference note. Use headphones. Pitch analysis runs locally and the track stops when you close the lesson. You can finish without it.

## Engineering

- land, grove, architecture, forms and props generate deterministic geometry. Both collision and the renderer use the heightfield triangle diagonal. Space indexes vertical blockers, Walker updates at 60 Hz, Follow probes from the subject to the lens.
- light and water own GPU effects. The performance preset lowers resolution and drops shadow maps. Balanced adjusts resolution. High adds a mirrored render. See [research](docs/REFERENCES.md).
- game, places and battle own quests, combat, triggers and saves. actors, cast and vooo turn that state into articulated characters and effects. interface, music and input handle controls and overlays. Shared source imports point at the original story, composition, lesson, synthesis and pitch modules.
- Run `npm --prefix adventure run qa` with Playwright Chromium installed to capture a visual gallery under adventure/test-results/gallery. Append `-- play` for a browser journey or `-- production` after building for a packaged smoke run. For a named set, append e.g. `-- title berry water dive hero melodica night sunset island4 boss8`. Indices are zero based. Set WIDTH, OUT and VIDEO=1 to vary capture. The ?qa interface is development only.

## Milestone notes

First playable version. Some islands still use a common three-echo quest pattern. The automated story test moves between objectives directly and plays the battles with simulated input. Browser testing covers the opening route. Desktop GPU, physical controller and live instrument behaviour still need hardware validation. See [roadmap](docs/ROADMAP.md).
