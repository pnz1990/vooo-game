# Building an island

Berry, Volcano, Cherry and Banana share the same renderer foundation and fixed movement loop.
Keep their light sources, silhouettes, weather and special traversal local. A change to Vooo’s
walk or to all cast shadows belongs in one shared file.

| Change | Shared implementation | Local contribution |
| --- | --- | --- |
| Exposure, grade, wind, glow and quality defaults | `src/render/style.ts` | Hour, local illumination, indoor adaptation |
| Renderer, camera projection, scene, scene textures, depth buffer and resize | `src/render/stage.ts` | Extra passes, sky and scene construction |
| Cel shading, shadows and final image | `src/cast/paint.ts`, `src/render/shadow.ts`, `src/render/film.ts` | Local light uniforms |
| Pigment, bristles, grain and surface response | `src/art/gouache.ts`, `src/render/field.ts`, `src/render/surface.ts` | Vertex colours, wear, masks |
| Woodwork and building finishes | `src/art/joinery.ts`, `src/render/buildings.ts` | Shapes, weathering, custom emissive surfaces |
| Physics and animation | `berry/game/player.ts`, `berry/actors/gait.ts`, `arms.ts`, `echo.ts` | Floor queries and special poses |
| Input consumption, simulation timing, Pip and camera recovery | `shell/motion.ts` | Camera routes and ride policy |

## Wiring a new chapter

1. Extend `Stage`, call `super(canvas,test)`, then build scenery with `this.u`.
   Call `g.useIslandLook()` after selecting a lab view and before applying player quality settings.
   Implement `resizePasses(w,h)` for additional targets only. Finish the local passes with
   `this.film.draw(renderer,camera,colourTexture,this.raw.depthTexture!)`.
2. Reuse `material(u,body)` for world surfaces and `celPaint` for characters. For architecture,
   call `buildingPaints(u)` once per scene and reuse its brick, slab, iron and board materials.
   Supply ambient occlusion in mask.x. Board faces use centred patchUV in metres and half extents
   in mask.yz. Keep shader patches local to the owning scene. See `banana/render/paints.ts`.
3. Construct the existing Player, Gait and Echo. Use the shared tick for Run.step.
   Keep one Motion per chapter and call `motion.reset()` when aligning a new spawn.
   In move, handle paused prize reveals first, call `motion.advance(this,orders,elapsed,hourAt)`,
   then draw once. Implement pose(dt) with the common gait followed by any pose overlay.
   For a scripted ride with its own camera use `new Motion({guideOnRides:false})`.
4. Keep the island’s actual terrain collisions, landmarks, puzzles and encounters in its own
   directory. Add the entry to vite.game.ts and to the island parity tool.

## Compare a change

Run from graphics with Playwright Chromium installed, once before editing and once after.
Use the same browser, GPU and resolution for both runs.

```sh
W=576 OUT=test-results/before node tools/island-parity.mjs
W=576 BASE=test-results/before OUT=test-results/after node tools/island-parity.mjs
```

Set ROOT to a local build server URL without a trailing slash for production builds.
LEVELS accepts a comma-separated subset. Each test runs one second of movement and a jump.
It checks position, velocity, camera position, clock and visual settings exactly, then compares
the rendered frames. Only Berry allows a small pixel tolerance because its lake varies on
repeat runs. Compare visually and exercise special camera routes separately.
