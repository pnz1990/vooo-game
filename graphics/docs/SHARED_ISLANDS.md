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

## Camera direction

`src/camera/follow.ts` works directly with a PerspectiveCamera, a hero, enemies, elapsed
simulation time and a floor. Call reset() once the scene is ready. Before reading the
stick, steer(dt, forward, side) and read frame. After simulation, render(dt) updates the
actual view. angle is the view heading. frame can differ during a deliberate turn. Manual
mode retains orbit and zoom. recover() follows a respawn without sweeping across the map.

Use CameraRoutes from `src/camera/routes.ts` with one or more Course objects. The open
callback can hide locked paths. The routes use east, north and height. A world vector
uses east, height and negative north. The default controller handles stick turns, focus,
slope and landing anticipation, close foes, portrait screens, obstruction and recovery.
For local events override compose() and return the desired field of view. The place()
helper handles the shoulder pivot, low ceilings, lateral searches and collision. Cherry
uses different probe angles in the hollows, on the stair and while gliding. Volcano uses
trail steering for the narrow climb. Banana can lock the view to the gear board and
Berry directs the camera through the waterfall. Authored keyframes use cutaway();
a scene with `cut` jumps back to Vooo at its end, for when a wall is in between.

Replay the same turns, jumps, zoom, manual orbit and recovery at fourteen checkpoints
before and after editing using `W=640 OUT=test-results/reference node tools/chapter-trace.mjs`
and `W=640 BASE=test-results/reference OUT=test-results/candidate node tools/chapter-trace.mjs`.
For a quick camera-only comparison set TRACE_ONLY=1. Each frame checks position, rotation,
field of view, direction of travel and time. PNGs are for visual review.

## Time and light

The shared clock in `src/day.ts` uses active play seconds, with 30 seconds per hour.
Use `clockFrom(skyArc.hour)` for a custom opening time. A SolarArc specifies the initial
azimuth, direction of travel, height, twilight, gold light, night exposure and key.
Use the coastal rim light by default. The tree canopy uses a side light and the factory
keeps its key at the windows. See the small profiles in `cherry/game/sky.ts` and
`banana/game/sky.ts`.

Pass a LightingProfile as the fourth Stage constructor argument. Call beginFrame(t)
once before directing the camera. This resets the frame counters and sets all outdoor
lighting uniforms. After camera placement call lighting.layer(zone, amount) once per
active zone, before shadows or reflection. The amount is a blend from 0 to 1. For
an adapting zone keep passing zero when outside to ease out. A cut at the same or
earlier time settles immediately. Only override the fields you need.

| Zone | Default | Example |
| --- | --- | --- |
| indoor | Adapt to a slightly higher exposure | The factory doors in Foundry |
| underground | Reduce the night lift for an already lit space | The awakened tree in Heaven |
| underwater | Lift indirect light, soften shadows and reduce air haze | Gallery’s dive view |

Reuse bakeLamps in `src/render/lamps.ts` for static local lighting. Give it grid cell
counts, spacing in metres and the same lamp list used to place the geometry. Set
inside to prevent light passing through walls. Optionally supply windows and an
occupancy test for blocked skylight. Decode RGB squared times range, with sky visibility
in alpha. Cherry and Banana use that same bake at different scales. Stage.resolveFrame
performs depth reconstruction setup, the chapter’s atmospheric pass, Pip and the film.

Run `npx vitest run checks/lighting.spec.ts` to exercise the full day, zones and
occlusion. Use `node tools/photos.mjs dive water lake melodica` to test starting
without actor shadows and switching between lab and world lighting.

## Seaside scenes

Use WaterStage from `src/render/waterStage.ts` for the world map, a shoreline or an
island surrounded by water. It owns the spectral water bands, reflection and sizing.
Call beginFrame(t), set the camera and actors, then drawWater(focus,visibility). Pass a
LakeSight to the last argument when reflections can be occluded by the shore. Start
lake.bands.start() in interactive play. Keep it synchronous for reproducible captures.
Use Lake directly for more elaborate pipelines like the factory, where the harbour
sits outside an indoor volume and needs to be resolved before window shafts.

Set openSea for a distant horizon. Absorption and scatter take triples in RGB order.
A body of water has no outlet foam until you give it a Runout. For a waterfall,
place the sill in world coordinates and give the width, launch velocity across and
out of the cliff, and optional yaw in radians. The sheet, airborne droplets and lake
foam follow the same trajectory. The sea plane is at y = 0. Use point(across,seconds)
to build the riverbed. Across runs from -1 to 1 and negative time goes upstream.
Berry keeps a small adjustment for the sloping shelf in `src/world/falls.ts`.

```ts
const cataract = new Waterfall({sill: [12, 18, -64], width: 6, launch: [-1, 3]})
// In a WaterStage subclass
super(canvas, test, 49, {runout: cataract.runout})
this.scene.add(cataract.build(this.u))
```

## Environment library

Author the arrangement in the chapter. The modules in `src/environment/` know
nothing about its save, terrain or landmarks. Share generators and paints within
each scene. Pass a seeded rng for variation and use `at(east,north,height)` from
`src/math.ts` to convert map positions to Three vectors.

| Module | Use |
| --- | --- |
| trees | Grove.plant takes world x,y,z and returns a trunk obstruction. draw batches each species and pairs its leaf shadows to the trunk. Use plantStand for a custom orchard layout. |
| instances | stand batches repeated objects with optional tints and distance culling. Register the containing group with Visibility before the first frame. |
| verge | Use one Verge per palette. drift places grass and clusters of flowers on a slope, with an optional density function to keep paths clear. patch gives exact control. Both take a height function in east and north. |
| rocks | Add seeded rock lofts to GardenRock.rock. Use spill and verge for ivy, grasses and flowers. draw keeps the rock separate from the fading fine detail. |
| berries | bush, strawberryFruit and cropPaint are shared by the rows in Berry and the volcanic orchards. |
| arches | archRing and archFill draw a recessed surround or an arched face into an existing Draft. Width is the inner half span. |
| smith | Smith draws bevelled masonry, riveted metalwork, boards, pipes and wheels into a mesh per finish. Pair it with buildingPaints from src/render. Banana also re-exports these for existing plans. |
| span and trestles | bridge returns a course with deck width and bounds. Pass the same spans to trestles for the model and bridgeHeight for the floor. A missing surface returns negative infinity. The optional trestles include braces and footings. |

Use `npx vitest run checks/environment.spec.ts checks/water.spec.ts` for the
generator contracts. Verify the full scene with the checkpoint and lab captures.
