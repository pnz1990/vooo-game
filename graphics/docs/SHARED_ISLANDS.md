# Building an island

Berry, Volcano, Cherry, Banana and Grape share the same renderer foundation and fixed movement loop.
Keep their light sources, silhouettes, weather and special traversal local. A change to Vooo’s
walk or to all cast shadows belongs in one shared file.

| Change | Shared implementation | Local contribution |
| --- | --- | --- |
| Exposure, grade, wind, glow and quality defaults | `src/render/style.ts` | Hour, local illumination, indoor adaptation |
| Renderer, camera projection, scene, scene textures, depth buffer and resize | `src/render/stage.ts` | Extra passes, sky and scene construction |
| Cel shading, shadows and final image | `src/cast/paint.ts`, `src/render/shadow.ts`, `src/render/film.ts` | Local light uniforms |
| Corners that get dark, light thrown back by neighbours, small shadows of contact | `src/render/aura.ts`; `nearby()` in `src/render/field.ts` | Nothing. A paint with a light of its own calls `nearby()` and uses `skyLeft`, `sunLeft`, `neighbourGlow` |
| Beams of sun in mist and dust, wherever something lets them through, and air that glows round lamps and fires | `src/render/beams.ts`: `stage.beams.dust`, `stage.beams.smoke`, `beams.dress` | Nothing, or how much dust there is. An island whose paints have words of their own (`ASH`, `MOOD`) hands them to `beams.dress` |
| Which still things and plants are in the picture | `src/gpu/world.ts`, marks in `src/render/visibility.ts` | Nothing. `userData.viewDistance` and `userData.levels` if wanted |
| Where everything stands | `settled()` in `src/render/stage.ts`, once in a picture, after `direct()` | Call it before the shadows. What is moved later in the same picture is seen in the next |
| What one hears of a place: wind, water, fire, insects, drops, birds | `src/gameplay/ambience.ts`: `Ambience.breathe`, `tone`, `drip` | Three voices, how loud each is where he stands, now and then a `tone` |
| Posts, trunks and stones he slides along, and what hides him from the lens | `src/gameplay/posts.ts`: `Posts.add`, `loose`, `aside`, `unwedged`, `skirt`, `screened` | Extend it (or `Terrain`, which does) and give `add` every round thing |
| What fills the picture when the lens comes too near to it | `src/camera/near.ts`: `Near`, set up by `shell/adventure.ts`; `cells.ts` reads the shapes, on a thread of its own (`reader.ts`) | Nothing. It finds everything that is drawn by itself, three to five seconds after the island stands |
| A camera for a duel in the open: both in the picture, room for the leap, narrow screens | `src/camera/duel.ts`: `DuelCamera` | Extend it and answer `rise`, `vaulted`, `stoop`, `over`, `shut`, `depth`, `arrive`; without such a duel `FollowCamera` is enough (Grape: 41 lines) |
| Waves | `src/render/waves.ts`, through `src/render/lake.ts` | The water profile |
| Pigment, bristles, grain and surface response | `src/art/gouache.ts`, `src/render/field.ts`, `src/render/surface.ts` | Vertex colours, wear, masks |
| The ground of a green island: grass, trodden earth, sand at the water, cracked rock where it is steep | `src/render/soil.ts` (`soilOf`) | Colours, how far the path is, how lush |
| Rock that stands up out of the ground: blocks, gaps, hair cracks, layers | `src/render/crag.ts` (`cragOf`) | Two colours of its own |
| Crumbs of any ground, seen from near | `src/render/closeup.ts` (`closeup`) | How much of it: 1 for earth and stone, about .6 for grass |
| Slabs with a depth: gaps one looks into | `src/render/slabs.ts` (`slabsOf`) | Where in the picture of plates, how many to a metre, how deep |
| A closed cover of grass on any ground | `src/art/sward.ts` (`sward`) | Its ground meshes, the bodies that may lie on them, and `growth`: the lines of its ground paint that say what colour a root has and whether anything grows there |
| Pores, grains and fibres from a stride away | `src/render/grit.ts` (`grit`) | The paint's own metres; known to every paint made by `material`. Ground takes `closeup` instead |
| Relief of anything painted | `src/render/emboss.ts` (`emboss`, `near`) | A height in metres; known to every paint made by `material` |
| Maps that follow from numbers alone (light volumes, clouds, patterns) | `src/render/bakery.ts` (`bake`), `oven.ts` | An `oven.ts` of its own with its recipes, and a line in `main.ts` that says where it is. Other cores work them out while the island is built |
| Where on a path, a bough or a ramp somebody is nearest | `src/world/line.ts` (`Line`); `Course` has one inside | Its points |
| Solid things sorted for feet and lens | `src/gameplay/solids.ts`, `bodytree.ts` | Nothing: other cores sort them, whoever asks sooner still gets his answer |
| Woodwork and building finishes | `src/art/joinery.ts`, `src/render/buildings.ts` | Shapes, weathering, custom emissive surfaces |
| Physics and animation | `src/gameplay/player.ts`, `src/motion/gait.ts`, `arms.ts`, `echo.ts` | Floor queries and special poses |
| Input consumption, simulation timing, Pip and camera recovery | `shell/controller.ts`, `shell/motion.ts` | Camera routes and ride policy |

## Wiring a new chapter

1. Extend `Stage`, call `super(canvas,test)`, then build scenery with `this.u`.
   Call `g.useIslandLook()` after selecting a lab view and before applying player quality settings.
   Implement `resizePasses(w,h)` for additional targets only. Finish the local passes with
   `this.film.draw(renderer,camera,colourTexture,this.raw.depthTexture!)`.
2. Reuse `material(u,body)` for world surfaces and `celPaint` for characters. For architecture,
   call `buildingPaints(u)` once per scene and reuse its brick, slab, iron and board materials.
   Supply ambient occlusion in mask.x. Board faces use centred patchUV in metres and half extents
   in mask.yz. Keep shader patches local to the owning scene. See `src/render/factory.ts`.
3. Extend `Quest` (`src/gameplay/quest.ts`) for the rules. It knows what a knock and a fall cost, what a
   lamp remembers, what he picks up, whom he talks to and in which order all that happens. An island
   says where he wakes up (`spawns`, `dawn`), what its gems play (`tune`), what is dangerous (`perils`),
   where a fall ends (`landing`), what goes back to how it was (`settle`) and where to go next
   (`objective`). Call `resume()` at the end of the constructor. `banana/game/run.ts` is the shortest one.
   Extend `Adventure` (`shell/adventure.ts`) for the game around it: title, setting out, treasures,
   whoever talks, the farewell. Say where the two stand (`overture`, `farewell`), what time it is
   (`hour`), and which prizes move (`lively`).
4. Keep the island’s actual terrain collisions, landmarks, puzzles and encounters in its own
   directory. Add the entry to vite.game.ts and to the island parity tool.

## Try a place out before building it

`workshop/` is a small level to draft in: Bellflower Cove, with a plate, a bridge, three bells, a lift and a guardian.
`workshop/level.ts` is the whole place in 35 lines: the way, its banks, bridges, trees, rocks, a waterfall, the sea and the
colours of the flowers. `src/level/` makes land, plants, water, light, camera and controls from it.

- `npm run draft` opens it, and it follows every change of the plan.
- `npm run shots:draft -- <folder>` takes a picture at every bend of the way, in about 15 s and without a build.
- For another draft copy the folder, give the plan its own `id` and name it: `DRAFT=<folder> npm run shots:draft`.
- `trial.ts` holds the rules of the example and `checks/workshop.spec.ts` walks through it from beginning to end.

It is not in `vite.game.ts`, so it is never shipped, and each draft has a save of its own, so it cannot touch the player's.
Use it to find out whether a way, a view or a puzzle is any good. An island that stays is built as below, on `Quest`: the
draft has no chests, people, errands or lanterns, and is not meant to grow them.

## The cheapest way to a new island

Start from `grape/`. It is the newest one and the first that describes each thing once: a contraption is one *part*
that builds its picture, is as solid as that picture, and knows what happens when he steps on it, uses it, shoots at
it or carries fire to it. Adding one is one file and one line, and no other file has to know.

| Order | What | File on the island | From the library |
| --- | --- | --- | --- |
| 1 | The land: a height for every point, and the ways through it | `stage/land.ts` | `src/world/relief.ts`, `src/environment/lanes.ts` |
| 2 | Who and what stands where | `game/places.ts` | `src/gameplay/directory.ts` |
| 3 | The stage: rocks, plants, houses, put on it with `site.set` (solid) and `site.show` (only seen) | `stage/island.ts` | `src/gameplay/site.ts`, `matter.ts`, `src/environment/*` |
| 4 | The rules: `Quest` with a `Handiwork` and its parts | `game/run.ts`, `parts/*.ts` | `src/gameplay/parts.ts` and the table below |
| 5 | People, errands, tips | `game/people.ts`, `errands.ts`, `tips.ts` | `folk.ts`, `errands.ts`, `nudge.ts` |
| 6 | Light, as three pages of a paint box | `render/light.ts` | `src/render/mood.ts` |
| 7 | The picture: a `Stage` with `Fittings` for all that every island has | `render/jungle.ts`, `works.ts` | `src/render/stage.ts`, `fittings.ts` |
| 8 | Camera stands and routes, the chart, the words | `actors/chase.ts`, `ui/*` | `src/camera/follow.ts`, `shell/ui/cartography.ts` |

Write the checks in the first hour. The island needs no screen, so `maroon(flags,checkpoint)` in `checks/castaway.ts`
builds the very same one. `onFoot(run,starts)` in `checks/reach.ts` finds everywhere one can walk and leap to, and `Bot`
in `checks/bot.ts` goes there, rides, shoots, talks and remembers what was said. `checks/grape-whole.spec.ts` then
proves that there is a way to everything, that nothing hangs in the air, and that nobody gets out by accident.

### Parts that are ready

Each takes the run, the site and a few lines that say where, how big and since when. Look at the file named under
"in play" for a call to copy.

| Part (`src/gameplay/`) | What it is | In play |
| --- | --- | --- |
| `fire` Fires | Bowls, a flame he carries (`trail.ember`), what puts it out, and pebbles that catch fire on their way | everywhere in the jungle |
| `dryvines` DryVines | A way shut by vines that burn like straw | `parts/leaves.ts` |
| `paintedwall` PaintedWalls | A picture under such vines, a look at it, and "Look" for ever after | `parts/walls.ts` |
| `tipping`, `gutter`, `pans` | A leaf that fills and tips over, a log that opens a curtain of water, two leaves on one vine | `parts/falls.ts`, `parts/nose.ts` |
| `gale` Gale | A wind that comes and goes, pushes, blows out flames and lifts the parasol | `parts/nose.ts` |
| `dials` Dials | Rings in the floor with a groove for the fire, turned by capstans | `parts/court.ts` |
| `caps`, `vine`, `unroll` | Mushrooms to bounce on, vines to swing on, a bridge that rolls across | `parts/leaves.ts` |
| `slider` Slider | Any door, slab or bridge that goes from one place to another once a thing is true | `parts/gate.ts`, `parts/boots.ts` |
| `nightbells` NightBells | Flowers that open in his shadow | `parts/hollow.ts` |
| `rockfall` Rockfall | Loose stones, with a warning | `parts/hollow.ts` |
| `yarn` Yarn | Knots whose loose end he pulls, round posts if there are any | `parts/colossus.ts` |
| `ringflight` RingFlight | A flight through rings in somebody's slipstream, and back up if it fails | `parts/zip.ts` |
| `treading` Treading | A vat, and landing in time | `parts/press.ts` |
| `brood` Brood | Little ones that hide, follow whoever finds them, and run home | `game/people.ts` |

People of any fruit are one line each with `Fruitling` (`src/cast/fruitling.ts`): colour, beard, glasses, wrinkles and a
hat (`top`: straw, beret or scarf; `second` colours the ribbon or the dots). Whoever is `seated` bends the knees over the edge of
the bench, `stick` says how far below that the ground lies, and `yarn` gives somebody something to knit. `Bat`, `Eye` (`gaze.ts`; `lids` say how far they open and shut, `roll` lowers the outer
corners, which looks kind, where a lid that hangs towards the nose looks angry) and `limb`
(necks and tails, `src/art/limb.ts`) are for whoever is not a fruit. `Person.shot` gives somebody a camera of their own.
Shoes for anybody at all: `shoe` (`src/cast/shoes.ts`), with a round toe, a sole one can see and a cuff.

Stone, wood and water for ruins and trees: `masonry` (Mason; `flight` lays winding stairs along any `Course`, with a smooth slope for the feet), `ringstones`, `sigils`, `plate`, `cavern`, `logs`,
`spout`, `treehouse`, `toadstool`, `cookpot` (three poles, a chain, a fire and a soup that simmers), `jungle` (giants, drapes, trellis), `lightstring`, `shafts`, `breeze`, and `drift`
for a wood without an end that passes below. For light: `flames`, `torch`, `steam`, `glow` (`halo` for something that
has to be found from far away), `drawn` (a line of light round something), `pulse` (one heartbeat for everything) and
`shadowplay` (a fire, somebody before it, and a real shadow on the wall).

Began on one island, ready for any (seen side by side on **the shelf**, `DRAFT=workshop/shelf npm run shots:draft -- <folder>`, 20 s):

| What | File | How |
| --- | --- | --- |
| Ground with fallen petals, dark moss, cliffs, granite, bark | `src/render/soils.ts` | `turf(u)`, `humus(u)`, `cliff(u)`, `granite(u)`, `bark(u)`; `lawnGrowth` and `humusGrowth` for `sward` |
| Wood of an old forest: bark of giants, fronds, grapes, mossy ruins, bronze, boards | `src/render/wildwood.ts` | `giantBarkOf(u)`, `frondOf(u)`, `ruinOf(u,worn)`…; `sway(m,much)` lets anything thin give way to the wind |
| The inside of a tree, amber, honey | `src/render/heartwood.ts` | `grainwood(u)`, `honey(u)`; `hearth` and `wakeful` light up below the height `breath.x` |
| Columns of basalt and the honeycomb they broke off from | `src/render/basalt.ts` | `shaft(b,at,r,foot,dice,tint)`, `basalt(u)`, `soffit(u)` |
| Panes, conveyor belts, bulbs, embers, sugar crust, thin films | `src/render/factory.ts` | `paints(u)`, `beltPaintOf(u,run,way)`, `filmOf(u,paint)` |
| Trees in blossom, of any colour | `src/environment/blossomtree.ts`, `src/render/blossom.ts` | `blossomTree(seed)` with `blossoms(u,1,{inks})`; `laurel` is one set of inks |
| A flower as big as a table that opens and shuts | `src/environment/lotus.ts` | `lotus(u,great)`, then `userData.set(open)` |
| Giant strawberries | `src/art/strawberry.ts` | `fieldBerry(b,p,axis,seed)` |
| Petals in the wind, streams one rides, cranes in the sky | `src/render/currents.ts` | `drift(u,currents)`, `cranes(u,flocks)` |
| Smoke of a volcano, vapour, sparks round the lens | `src/render/plume.ts`, `fumaroles.ts`, `embers.ts` | `plume(u,foot,size)`, `fumaroles(u,()=>banks)`, `drifting(u)` |
| A sky over a sea of clouds | `src/render/firmament.ts` | `firmament(u)` |
| Whoever sleeps says so | `src/cast/snores.ts` | `new Snores(u,sleepers)` |
| Turntables, domes, beams that swing: solid and round | `src/gameplay/round.ts` | `Turntable`, `Shell`, `Beam`, `Round` |
| What looks solid is solid, taken from the picture itself | `src/gameplay/stout.ts` | `skins(mesh,name)`, `itself`, `sturdy` |
| From the title view to the lens of play | `src/camera/opening.ts` | `opening(lens,aim,arm,a,from,to)` |

A new part goes into `src/` from its first day, takes its places as arguments, and gets a stand on the shelf
(`workshop/shelf/main.ts`). What is black or missing there still leans on the island it came from: words of an island
(`forge`, `lamped`, `breath`) stand between `#ifdef ASH`, `BRICK` or `HEART`.

Things that took a while to find out:

- Whatever moves its own instances sets `userData.loose=true` and `frustumCulled=false`.
- What can only be seen from close by gets a `userData.viewDistance`, and what is hidden by a hill a `viewBox` as well. The
  distance is read anew for every picture, so a room may be drawn from far away only while its door stands open.
- Everything round gets its corners from one rule (`src/art/round.ts`). Do not count sides: say with `from` how near one
  ever gets to a thing, if that is never less than three metres. What `Smith` turns goes by the same rule, from nearer:
  knobs and bells curve between their rings (`curved`), a bolt with six sides and a tower with eight keep them. Seen from
  the front the outline of an `oval` is made of its `steps`, so eyes need those and not the segments.
- A pattern on something that is pushed, carried or turned comes from `patchUV` (`cobblePaint`, `Carpenter`) and not from
  the place in the world, or it runs over the thing like water while it moves.
- Whatever is see-through is drawn after the water. Give small waters `renderOrder` 24 and mist 26, or a lake behind them
  will be painted over them.
- Hide a thing with `layers.mask=0`, not with `visible`, which belongs to `Visibility`. When whole scenery comes or
  goes, call `shades.regroup()`, or its shadows stay behind.
- A room under the land needs a gap in the relief, and `mood.den` with `mood.within` for its light.
- A pattern on something that turns, as a cliff or the wall of a cave does, is laid with `src/render/faces.ts`
  (`facesOf`, `lay`). Whoever picks one of three directions for every dot gets torn edges where the direction changes.
- `Rocks.add` is for stones on the ground. What somebody stands beside is a `Rocks.boulder`: split along planes, worn at
  the edges, tapered below. One can become the other without a change to any other stone.
- `Rocks.rest` lays a boulder on the ground: give the ground, how wide it is and how high it stands out; the rest of it is
  below. A pile is one big one and a few half as large, turned every way. Cracks in stone, clay, lava or dry bark come from
  the texture `plates` (`fracture`): `.r` is how far the next crack is, `.b` one shade per plate. Level lines of a noise look
  like the coasts on a map. Stretch the plates along the wood where there is a grain.
- What is put round something in a ring, or along a rim, asks the ground at each place, and is left out where there is none.
  `Draft` refuses a point that is nowhere, while developing and in the tests; in the finished game such a shape would be gone.
- `Relief` cuts its land along the slopes, so neither a shore nor a ridge nor the foot of a cliff has teeth. `amend` gives it
  new heights once the whole land is known: where the border of an island runs over a slope, put a low shoulder of rock
  there, or he stops at something that cannot be seen (`checks/grape-whole.spec.ts` finds every such place). Dice that
  ask for the height go on asking with the third argument of `at`, or all that is sown after that moves.
- A hole in something round, such as a cave or a nostril, gets a rim of its own made of circles, with a gap in the net round it. Pushed into the net it has teeth. How deep it is goes into `A.y`, and the paint makes it dark there: a shade given to the corners shows every square.
- `trail.show` with `glide:false` cuts to a view and back. `shake` rattles it, and `says` is what Pip says while one
  looks. After any view he is safe for a second. With `glide` the lens flies over only if nothing stands in between.
  The last argument of `key` says where to stand and to look on an upright screen, if what counts is off to one side:
  film the island once with `W=420 H=860`.
- Ask `hero.stood` how high he is when you say what is next, not `hero.p.y`: a hint must not change with every jump.
- A prize that somebody hands over is an `item(…,when)`. Before its flag is there nobody sees it, smells it or finds it
  on the chart.
- A capsule does not walk up a sharp step of more than ten centimetres. Stairs get a ramp of a few centimetres each.
- A stand of plants with nothing in view costs nothing, so many small patches are cheaper than a few big ones.
- Tall ferns and broad leaves beside a way get `bow` (`src/render/shy.ts`): they lean aside before the lens and stay
  whole.
- Crowns, bushes and blossoms do it by themselves (`sprays` in the same file): every spray of leaves draws together
  towards its middle as far as it takes. Anything on flat cards can ask `spared` how much of it may stay. Never cut
  leaves dot by dot along the line of sight: that leaves a round window with a rim.
- A card of leaves that turns its edge to the lens smears its picture into a streak. `spared` lets it go before that, so
  plants on flat cards need no rule of their own for it.
- A worn stone (`Mason.block`) is not where its measurements say: up to six centimetres further out or in. Whatever is
  carved into it or lies on it is brought to its real face with `onto` (`src/environment/sigils.ts`). Such stones do not
  touch each other either: `Mason.wall` puts dark mortar deep in the joints, whoever piles up blocks by hand looks through.
- Grass stands on narrow roots (`blade` with a negative taper), and `Verge` sets a tuft deeper where the ground slopes:
  a cut edge of a wide blade above the ground is the first thing one sees on a steep hill.
- A piece of the land can get up with everything that grows and stands on it: `Heave` (`src/render/heave.ts`) lifts it
  in the last line of every vertex shader. Tell `visibility.raised` as well, and flag with `userData.unmoved` what goes
  up by itself. `skirt` and `surge` (`spout.ts`) are the water that runs off it and the waves it makes.
- What an event shows in a scene has to be there as well when he skips that scene, and after a reload. Give such a
  scene one function that puts everything in its final state, call it from all three, and test it at several moments.

Last comes the journey: `checks/grape-journey.spec.ts` plays the island in one go from the first step to the last word,
with nothing handed to it, and comes back from the save after every errand. The moves live in one file (`checks/jungle.ts`).
It found stairs nobody could climb without jumping and a drum nobody could reach, after every single check was green.
Hang `watchScenes(run)` from `checks/scenes.ts` on it: that goes through every scene the run shows and names those with
something before the lens, or with a wall in the way of it. Add the island to `checks/foes.spec.ts`, which looks for
foes that move in steps. And let the journey print all that is said and hinted at, in the order of play, and read it
like a script: lines that come twice, too late, or that send him the wrong way stand out at once.

And look at it as big as it will be played. `FULL=1 W=1920 H=1080 EVERY=8 node tools/play.mjs grape <folder>` plays the
whole island with its scenes and takes a picture every eight seconds: look at each of them at full size. Take portraits of
everybody from three sides as well. Hats that skin shows through, eyes that never close and a cane that goes through the
bench were on nobody's list, because in a film one runs past them.

### The chart

All five are drawn with `shell/ui/cartography.ts`:

| Call | What it does |
| --- | --- |
| `begin` | An empty sheet of the usual size, and the pen for it |
| `survey` | Asks the land for its colour, point by point, so the chart can never disagree with the island |
| `raster` | The same for a window of any size, such as a cut through a tower. The fourth number says how solid a point is |
| `road`, `box`, `dot`, `patch` | Ways (`soft` rounds their corners), rooms and decks, round things |
| `mark`, `name`, `lettering` | A badge with a sign, the name of a place, and letters with a halo in the island's own dyes |
| `compass`, `frame` | Pale hands for dark ground; hand it the island's `lettering` for one on light paper |

An island writes only what is its own: where a place lies on the paper (`mapX`, `mapY`), the colour of its land, and its
little drawings. Grape Jungle is the shortest to copy. Banana Factory has plans of rooms, and Cherry Sky windows within
the chart. Dyes that several drawings share go into `<island>/ui/ink.ts`.

## Where things live

What more than one island uses is in `src/` (rules, cast, tools, treasures, scenery, picture) or in
`shell/` (pages, controls, sound, saves). An island never imports from another island. The words they
share, such as `Item`, `Stop`, `Road` and `Section`, are in `src/gameplay/atlas.ts`.

Where the picture is going, what is measured and what was left out stands in [WEBGPU.md](WEBGPU.md).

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

After moving code about, `node tools/two-builds.mjs <old dist/game> dist/game` plays the same moments of two
finished builds on every island, wide and tall, and says whether one sees or measures any difference.

## The round before a release

An island is finished when all of these come back clean, in the state it is
released in:

```sh
node tools/round.mjs <island> <new folder>
```

runs those that measure something (`play` three times, `first`, `around`, `lens`, `jerks`, `see-touch`, `pops`),
three at a time, in about ten minutes. It ends with a line for each: `ok`, or `look` and what is over its limit.
Both films lie on sheets in the folder, and the views from every lantern in `around/`. Only a person can judge those, and what `shelf`, `stroll` and `eye`
photograph from near. A new island adds its rooms and its finale to `stages` in that file.

Each tool can be run alone as well, when something is to be found or mended. It takes about a minute.
Give every one its own `PORT`.

* `node tools/play.mjs <island> <folder>` plays the whole island in the page,
  before the real camera, with the walk from `checks/<island>-play.ts` (all five
  islands have one). It keeps a picture every five seconds. Lay them out in sheets and look at every one.
  It also notes each cut of the camera, before and after, each time he was
  too close or out of sight for longer than a moment, and `covered`: something
  stood right before the lens, scenes included. `W=420 H=860` is a phone.
  At the end stands when which scene begins.
  `EVERY=.1 FROM=618 TO=622` keeps pictures of those seconds only. Look at the
  sheets large: small ones hide a bee before a painting.
  Then once more with `FULL=1 W=1920 H=1080 EVERY=8`, one picture at a time.
  And with `LATER=360` as well: the same walk half a day later. What was composed
  for the evening burns out in the noon sun.
  Whatever is flat, square, stretched or repeated only shows in full size: stone
  in rows, cracks that run to one point, leaves with six corners.
* `node tools/eye.mjs <island> <folder> '[["name",[x,y,n],[x,y,n],fov],…]'` puts
  the lens wherever one likes, or before one of many plants. With `LIVE=<address>`
  the released game stands beside it: the quickest way to judge a change of paint
  or shape. `AGE=1500` lets the island run for that many seconds first: a pattern
  that is pushed along for ever is torn to threads by then. `HOUR=23` makes it
  night, `TORCH=x,y,n` puts Vooo there with a burning torch, and a sixth number in
  a view waits so many seconds first, for whatever moves. `DO=<javascript>` is done
  before every picture, with `run`, `island` and `g` in hand.
* `node tools/around.mjs <island> <folder>` lets him turn round at the start and at every lantern: north, east,
  south and west, four to a row. A film looks the way one goes. Someone who has just come back to a lantern
  looks about first, and behind the start of level 1 there was a cliff drawn with a ruler, a bare lawn and a
  wall nobody could see. Close the edge of an island with things (`berry/stage/threshold.ts`: a fallen tree,
  boulders, a coast that has coves), and put them where he is stopped.
* `node tools/stroll.mjs <island> <folder>` photographs him in random places of the
  whole island, at random hours, looking anywhere. The film shows the way one knows;
  nobody has composed these. `ALL=1` starts from every place there is, `SEED=2` takes
  others, `MANY=48` more of them.
* `node tools/moment.mjs <island> <second,second,…> <folder>` plays along like the film
  and stops at those seconds: a full picture, and a list of what lies before the lens
  there. `PICK=x,y` names whatever is under one dot of the picture, front to back.
  For the thing one saw on the film for an instant and cannot find again.
* `node tools/shelf.mjs <island> <folder>` photographs one of everything that has a
  name, from near, with a free line of sight and the sun behind the lens, on a few
  sheets with the names below. No film goes so near, and nobody walks round every
  pedestal: this is how the feet like ovals, the pupils with twelve corners and a sign
  half sunk into its stone were found, and two signal lamps behind a window sill.
  `ALL=1` with every errand done, `MATCH=<regex>` for some names, `COPIES=8` for more
  than one of each, `HOUR=14`. It waits until the opening is over: until then the
  factory draws its first hall only.
* `node tools/corners.mjs <island>` measures how far every outline lies beside the
  curve it stands for, in millimetres, worst first. `PICS=<folder>` photographs
  the worst spot of each kind from two sides, `ONLY=<regex>` looks at some of them.
  Rocks, blocks and leaves are meant to have corners; a branch, a rope or a stem
  on that list is not.
* `COST=1 node tools/play.mjs <island> <folder>`, with nothing else running,
  times a picture once a second along the same walk: what the card, the script
  and the rules need, and where it is dearest. `costs.json` holds them all.
* `node tools/first.mjs <island>` plays it through and names whatever is painted for
  the first time only then: a new program holds the picture up, on Windows for a
  long moment. `PROGRAM` must not turn up at all. What he can find on an island is
  made with it (`journal.expects`), and a way of drawing that is only needed in
  one room is gone through once in `warm`.
* `node tools/night.mjs` measures how bright every island is at six hours of the day.
  By eye a night looks right by itself; next to the others it may be one in which
  nobody finds the way. The middle stays above 60 at 23 h. Where nearly everything
  lies in the shade of trees, it is the sky that has to be lighter, not the moon.
* `EYES=1 node tools/play.mjs <island> <folder>` asks the finished picture
  whether he can be seen in it (`tools/sight.ts`). Rays do not know of leaves,
  this does: `leafy` is him behind plants, `veiled` him behind anything, and
  each such moment names what it was (`tools/blame.ts`). Where an island keeps a
  floor plan of its own for the lens, as the factory does, this is the only way to
  see what is drawn but missing in the plan: a vault, the roof of a lift, a dome and
  a stone knob had hidden him forty times in twenty minutes, once for six seconds.
* `node tools/lens.mjs <island>` walks from gem to gem and counts cuts, sudden
  turns, steps past something and seconds without sight of him. With `OLD=<file>` it uses
  another `follow.ts`: compare all islands before the shared camera changes.
* `node tools/see-touch.mjs <island>` compares what one sees with what stops him.
  `FLAGS` and `DO` start it later in the story: go into every room, and to the
  finale as well.
* `node tools/jerks.mjs <island>` and `node tools/pops.mjs <island>` look for
  what leaps, and for what appears or vanishes.
* `WALK=1 BLOCKS=1 LIMIT=220 node tools/pops.mjs <island>` goes from gem to gem over the whole
  island with the game's own camera, and names whatever is less than a metre before the lens
  and fills the picture. The way through the story never goes there: the films were clean when
  this found beams, bells, flags and cogs. `unknown` means that nothing told the lens about it.
* `ISLE=<island> SEED=1 npx vitest run checks/monkey.spec.ts` looks for traps.

`tsconfig.json` lists the folders to check: a new island belongs in there.

## From a commit to the public address

```sh
bash tools/gate.sh <folder>        # a quarter of an hour; ends with `gate open` or `gate shut`
git push origin <commit>:main
bash tools/golive.sh <folder>      # waits for the deploy, then ten minutes at most
```

`<folder>` lies outside of the repository and is kept from one release to the next: a second work tree, the
build that is online and the new one. The gate builds the commit, runs both test suites in full and plays the
same moments of every island in both builds. Where they differ, both pictures are kept: only what was meant
to change may be among them. `golive.sh` compares every public file with the build that was tested, and goes the
way of a player: world map, "Set foot ashore", Begin, on every island (`tools/rehearse.mjs`). CI only runs the
quick tests, so nothing goes to `main` that has not been through the gate.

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
A `Stand` is a place that has its own view: how much it counts at a point, and there a pitch, a width
or a heading. With `round` he goes round something and the lens stays outside of it, while a push
forward still leads along his way.
For local events override compose() and return the desired field of view. The place()
helper handles the shoulder pivot, low ceilings, lateral searches and collision. Cherry
uses different probe angles in the hollows, on the stair and while gliding. Volcano uses
trail steering for the narrow climb. Banana can lock the view to the gear board and
Berry directs the camera through the waterfall. Authored keyframes use cutaway();
a scene with `cut` jumps back to Vooo at its end, for when a wall is in between.

What the floor of an island tells the lens is what stops the boom: walls, hills, trunks. Everything else
that is drawn, `src/camera/near.ts` finds out by itself. It reads the shapes of the scene, a little with
every picture while the title is up, and knows from then on how much of the picture would be taken up by
something less than a metre before the lens. Where that is more than half of it, `FollowCamera` steps to
the other side of the thing instead of going through it. Nothing has to be registered for this, and
nothing should be left to it that is a wall: that belongs into the floor. Leaves, grass and veils that
give way to the lens by themselves (`src/render/shy.ts`) are left out, and so is whatever is transparent.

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

`makeSky(u)` is the evening that was composed for the valley of level 1. An island with a wide view over the sea takes
`makeSky(u,{fair:true})`: great cumulus towers with small company, white on top and blue below, and far ones that drown
in the haze over the water. The choice is made once, when the sky is built, and costs the other islands nothing.

The clouds themselves are one piece, `cloudDeck` with `cloudBank`, and hang over every island. An island with a sky of
its own puts them in front of it: define `CLOUD_INK(light,near)` for its colours, include `cloudDeck`, and call
`clouds(d,under)`. Cherry Sky does so in `src/render/firmament.ts`. Take `azimuth(d)` for anything that is painted
round the horizon, and blend both ends with `seam(a)`; without them a line runs down the sky due south. Ask `fwidth`
before the condition that uses it: inside one, the neighbour has not been asked and the answer is chance.

What stands on the horizon comes from `ranges(u,{...})` in `src/world/ranges.ts`, painted with `src/render/mountains.ts`.
That is the paint of the mountains of level 1: rock with ribs and gullies, snow or green on what is flat, and air that
thickens with the distance. World map, volcano and factory use it. Do not draw flat silhouettes for a new island.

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

Whatever is painted with surface or with celPaint takes the light of baked lamps and of the four nearest flames by
itself. Leaves do so through `lampsNear` (`src/render/field.ts`): use it in any shader that lights itself, or it stays
black beside a torch.

Run `npx vitest run checks/lighting.spec.ts` to exercise the full day, zones and
occlusion. Use `node tools/photos.mjs dive water lake melodica` to test starting
without actor shadows and switching between lab and world lighting.

## Small rooms

What stands between the lens and Vooo makes way through `sheer` (`src/render/shy.ts`). The gap is a cone: as wide as he is
where he stands, and narrow at the lens, so that a post beside the line of sight stays whole. Whatever the lens is
allowed to pass through (`thin` or a mover) has to wear such a paint, or it hides him: `buildingPaints(u)` has `crate`
and `post` for loose crates and slim posts. Walls and floors keep the plain ones, which are faster. `barkOf` and `leafOf`
(`src/art/vines.ts`) take such a paint as their last argument, for roots that hang over the way, and ivy always makes way.

The other half of it: what is drawn solid has to be solid in the plan as well, or the lens climbs into it and the whole
picture is brown. A vault needs its shoulders there and not only its crown (`vaulted` in `banana/stage/plan.ts`), and a
cupboard needs a body. The lens only climbs when a wall has stood behind it for a moment, so a check has to wait about
a second before it looks (`checks/banana-walls.spec.ts`).

A room hardly bigger than the lens is far from Vooo opens like a stage: `stageLow` and `stageHigh` (uniforms of every
material, `src/render/field.ts`) are two corners of a box in world space, and `stageLow.w` says how far whatever is in
it has made way. Set them each frame while Vooo is inside and the lens is not; every material with `aside` or `sheer`
from `src/render/shy.ts` follows. The watchman's wagon on the roof of the Banana Factory does it in `banana/game/chapter.ts`.

Birds that sit about (`Perched` in `src/art/flock.ts`) fly away from whoever comes close. Give a perch `under` when it is
indoors, and they circle below the roof instead of flying through the wall.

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

Every small water is made of the same strokes as the great fall (`fallInk` and `fallLight` in
`src/environment/waterfall.ts`), so that a stream from a leaf, a gutter or a wall never looks like another liquid.
`src/environment/spout.ts` has them ready: `pour` is a jet that leaves a brim with some speed and falls in a curve,
`veil` a curtain with a frayed edge, `crown` the splash, `drips` what falls after it. `spray` is the mist where any
of them lands; tell it with `foot` how high the ground is, or the mist is cut off there in a straight line.

Water comes first among all that one can see through. `Lake.draw` and `Mere.draw` paint what is solid, then the water
over it, and then mist, spray, sparks, light shafts and wings, in the usual order. Nothing has to be done for that,
but whoever writes another water must not paint it over the finished scene: that washes away everything see-through
that hangs before it.

Rocks that stand in the sea need a shelf: two rows of points in front of the foot, from the deep up to just below the
surface (`shelf` in `banana/stage/harbour.ts`). The lake turns green over it and breaks there. A wall that drops
straight into deep water has no surf. With `openSea` the surf is wider the further away it is, so that it can be seen.

Paint steep ground from the side and not from above, or its strokes run down it like rain (`daub` in
`volcano/render/ash.ts`).

## Environment library

Author the arrangement in the chapter. The modules in `src/environment/` know
nothing about its save, terrain or landmarks. Share generators and paints within
each scene. Pass a seeded rng for variation and use `at(east,north,height)` from
`src/math.ts` to convert map positions to Three vectors.

| Module | Use |
| --- | --- |
| trees | Grove.plant takes world x,y,z and returns a trunk obstruction. draw batches each species and pairs its leaf shadows to the trunk. Use plantStand for a custom orchard layout. specimen returns the wood twice, for near and `far`. |
| art/mesh | `Draft.drape` instead of `join` for land seen from above: every square is cut along its more level diagonal, or a path that runs across the net gets a toothed edge |
| art/mesh | `Draft.piece = 1` on a draft of brickwork: whatever is swept, lofted or turned into it counts as one carved stone, and `brickPaint` lays no courses across it |
| art/round | Nobody has to count corners: sweep, loft and oval take as many as they need for an outline that is right to a few millimetres from three metres away. `from` says how near one really gets to it: `from: 40` for a wood on the horizon, `from: .33` for a tree that is built one metre tall and planted ten times as big. Fewer than six sides are taken as meant. Whoever works on the points of a sweep afterwards has to use the `base`, `sides` and `divisions` it returns. |
| art/sweep | `timber` is the bark and wood under every bark paint. Within a few metres it shows fibres of a finger's width, however thick the trunk is. For furrows give a noise a floor and two sides (`smoothstep` over a wide range); the line where a noise passes one value looks like spilt oil from near |
| instances | stand batches repeated objects with optional tints and distance culling. Register the containing group with Visibility before the first frame. Visibility packs what is seen to the front of the matrices, so a mesh that writes its own matrices or has attributes for every instance needs `userData.loose=true`. `userData.distant` is the plain shape from further away (`relativeRadius` says from where on), and with `userData.plainShade=true` it is also what casts the shadow: finer shapes cost most in the shadow passes. |
| verge | Use one Verge per palette. drift places grass and clusters of flowers on a slope, with an optional density function to keep paths clear. patch gives exact control. Both take a height function in east and north. |
| rocks | Add seeded rock lofts to GardenRock.rock. Use spill and verge for ivy, grasses and flowers. draw keeps the rock separate from the fading fine detail. |
| berries | bush, strawberryFruit and cropPaint are shared by the rows in Berry and the volcanic orchards. |
| art/cobble | One loose stone, broken into a few broad faces with worn, pale edges, for whatever falls, rolls or is carried: the pattern stays on it. Pair it with cobblePaint. |
| shrubs | brambles are the low bushes of every island, seated says where one stands. Draw them with stand and leaves(u). |
| arches | archRing and archFill draw a recessed surround or an arched face into an existing Draft. Width is the inner half span. |
| smith | Smith draws bevelled masonry, riveted metalwork, boards, pipes and wheels into a mesh per finish, and finds the number of sides itself. Pair it with buildingPaints from src/render. Banana also re-exports these for existing plans. |
| span and trestles | bridge returns a course with deck width and bounds. Pass the same spans to trestles for the model and bridgeHeight for the floor. A missing surface returns negative infinity. The optional trestles include braces and footings. |
| decks | boards lays a floor plank by plank, coping puts dressed stones along an edge, band paints an iron edge with a brass bead, and rim runs either round the four sides of a floor. quoins holds a corner of masonry. railing takes a line of points at foot height and draws turned posts, brass balls and hoops. |
| walls | halfColumn turns any profile of radius and height against a wall, plain or in brick courses. jamb stacks the stones of a gate, voussoirs the wedges of an arch with its keystone. All three draw into a Smith. |
| ivy | Patch says where a wall is, where the ivy is rooted and how far it may get. A reach below the root makes it hang. ivy draws one instanced mesh per patch with simple leaves far away, so register the containing group with Visibility. |
| amber | crystal, cluster and drips grow dried syrup on walls and ceilings. Pair the Smith they draw into with amberOf. |
| render/plaster | plaster(u, coat) is one wall paint over brickPaint: glazed tiles, up to four tones of plaster, a stencilled frieze, a sign for every bay, and the wear that lets the bricks look out. Heights are in metres of the world. |
| masonry and render/stonework | Mason lays walls, flights, columns of drums and paving. `chip`, `skew` and `tip` in a BlockStyle knock off the edges, pull the corners out of square and tilt a slab. stonework(u, { worn, moss }) is the paint for whatever a Mason has laid: moss that grows out of the joints, a bare middle where people walk, a soft carved band. |
| render/pebbles | GLSL for a path. `trodden` turns the bare earth of any floor paint into one that is walked on: wheel ruts, and stones of three sizes with a side in the light. Give it the distance from the edge of the path and the darkest and lightest stone. Islands 1, 2 and 5 use it. `pebbles` is one layer of stones by itself. `lying(n, lean)` keeps the stones round on a slope: hand it the lean of the chart the pattern is laid on. |
| render/hole | A shaft in the ground without digging one: a flat disc shows what the eye would meet inside of it, down to a glow at the bottom. `celPaint(u, hole(radius), {heart, on})`; let the disc follow the slope. |
| art/petals | blade is one bent blade. leaf takes an outline (`outlines`: vine, ivy, heart, oval) and costs no more; `sway` moves it along with the stem it hangs on. No diamonds of four points for leaves, seeds or petals. `fern` in environment/jungle gives a near one and a plain one for from 13 metres on; hand both to the stand (`userData.distant`). `stalk` lets a big leaf begin as a stem. `shed` is a single petal that has come off, for whatever lies on a path or turns in the wind; `fine` rounds its outline when it is as long as an arm. |
| logs | halfLog is a split trunk to sit on or to cross by, logPaint its rings and bark. |
| drift | A wood without an end below somebody who is carried over it: trees with all their leaves close by, plainer ones, and the plainest (`Kind.last`) as far as the mountains. `ground` may rise towards them, `bare` keeps clearings free. It is painted after all that is solid, the nearest trees and their outer leaves first (`outsideFirst`): what is covered costs the card nothing. The ground under a thick wood comes last. |
| render/torch and render/steam | ember is a flame and embers its sparks, for a torch and for a bowl alike (gameplay/fire lights them). Clouds are puffs that go up once: dust, flour, a dream that leaves. steam rises for ever. |
| render/scales | hide is the skin of something big. With `solid` its pattern lies in space, for heads and paws: a pattern that is wrapped round them is drawn together at the tip of the nose. horn is for claws, teeth and plates. |
| render/emboss | `emboss` turns a painted height into relief, `along` turns any value into metres along the surface, so that seams stay equally wide on every slope, and `near` says how close the lens is, for detail that only shows from near. All three let go where the surface turns away from the lens |
| breeze | Wind one can see: brushed ribbons along any path, with leaves in them. Set `power` from the same rhythm as the push. |
| render/melt | One liquid for lava and syrup. Give it a palette, a pace and a depth, then add local froth or plates on top. |

Use `npx vitest run checks/environment.spec.ts checks/water.spec.ts` for the
generator contracts. Verify the full scene with the checkpoint and lab captures.

## What is drawn is solid

Nobody may walk into a wall, a box or a machine. There are three ways to make a thing solid, and one tool that finds
what was forgotten.

- Berry, Volcano and Cherry collide with their meshes. `solids.add(mesh)` for rock and masonry. `solids.dress(group,
  /names/, keep?)` for what the lens should look past: stalactites, props, combs. `solids.posts` takes round bodies.
- An island with a plan (Banana) has authored boxes in `stage/plan.ts` and measured ones in `stage/drawn.ts`.
  `OUT=<part.json> node tools/solid-bake.mjs banana <x0 x1 n0 n1>` measures the meshes named in `tools/solid-names.mjs`, and
  `node tools/solid-join.mjs banana <parts...>` writes the file. Bake again after moving furniture.
  A big closed block is better off as one box in the plan than as a measured shell.
- The sizes of signs, lanterns and stalls are in `wayside` in `src/gameplay/contact.ts`, the same on every island.

`node tools/solid-audit.mjs <island> [x0 x1 n0 n1]` walks and leaps everywhere one can get to and lists each mesh that
his chest went through, with places. Env `GRID`, `RADIUS`, `SECONDS` and `SPOTS` keep it short. What is only a few
centimetres of plaster, a leaf, a chain or a thing that moves may stay on the list.

Nobody may get stuck between two of them. `Wedge` in `src/gameplay/wedge.ts` watches whoever pushes for a second and
cannot move at all, and puts him back on the last ground he walked over; every island with meshes steps it once a tick.
The floor of the factory lets him squeeze out by himself (`release` in `banana/game/floor.ts`). To look for traps, let
somebody without a plan loose: `ISLE=<island> SEED=3 SECONDS=120 npx vitest run checks/monkey.spec.ts`. Its rougher
sister `checks/mash.spec.ts` presses every button at random with the enemies awake, from every stage
of the island, and looks for crashes, impossible numbers and scenes that never end.

Every island is also played whole, from the first step to the last word, once in one go and once with a stop and a
return from the save at every lantern: `checks/{berry,volcano,cherry,banana,grape}-whole.spec.ts`. Run all of them after
moving anything solid.

A new solid thing can also be a new step. Run the gate checks of the island afterwards: columns and braces have
opened short cuts past gates before. Give those a body for the shoulders only.

## Gameplay components

Import the simulation from `src/gameplay/` and let each chapter supply its own small
set of rules. These components run in Vitest without a canvas or an island save.

| Component | How to use it | Examples in play |
| --- | --- | --- |
| Player, Support | Call set at the spawn. Implement surface with world x,z and an upper height limit, plus move for horizontal displacement. Optional ceiling and resolve handle tunnels and full capsule contact. | All four islands, including the factory's catwalks |
| Solids, Contact | Add rigid meshes once. Query support, hit, arm and visit on the BVH. Contact.solve resolves the upright capsule. Give instanced plants separate trunk obstructions. | Berry’s high ledges, Cherry's stepped tree |
| Wedge | Step it after the hero with his orders, and say when something else carries him. Give it the depth he is in and what to play when he is put back. | Berry, Volcano and Cherry |
| Patrol, meetRoller | Patrol between two points, optionally on a particular shelf. Meet once per tick. A shield needs line of sight. A hit uses the actual wall clearance for the tumble. | Berry's Strawbites |
| Charger | A foe that strolls, sees him, digs its heels in, comes rolling, and is dizzy if it hits a wall. `Temper` holds the numbers. It looks for a way past stones and waits where there is none. | `volcano/game/runner.ts`, `grape/game/grumbler.ts` |
| tread | How high a foe stands that walks over uneven ground, so that it does not hop up every stone. | Patrol and Charger |
| Foe, meetFoe | Implement the special reaction, optional lift and peaceful state. Pick a ContactShape for shield arc, stomp height, body contact and defeat counting. | Cherry's fliers and Banana’s guards |
| Switchboard | trigger opens a gate once when needs are met. toggle reverses a switch. restore marks an existing save as already open. Keep animation start times local. | Docks, shutters, day and night, tolls and gates |
| Sequence, KeyOrder | play reports ignored, advance, wrong or solved. Sequence can restart or keep the cursor on a miss. KeyOrder reads saved ids so a partly completed route needs only missing keys. | Cherry bells and Volcano brass keys |
| Lift, carry | Register the deck on the floor with y1 as its surface, and step it before the rider. Stops ascend in metres. Supply next for a junction. Horizontal platforms use carry so walls still block a push. | Banana basket and freight lift, Cherry ships and Volcano slabs |
| Guardian, finishAt | Subclass for local attacks and opportunities. face opens dialogue, proceed goes through the same path on skip. regain counts a legal stomp, collect handles the pickup after the memory, finishAt closes the chapter. | Jan’s leap, the Triplets’ relay and Pitt’s dance |

Render a Patrol with `Bites` from `src/cast/fruit.ts`. Chests, the shield, sun plate,
portcullis, web and brazier are in `src/environment/keepsakes.ts`. Attach the shield
with wearShield from `src/motion/arms.ts`. The old Berry entry points re-export the
same objects for existing tools. They contain no second implementation.

Controller in `shell/controller.ts` reads keyboard, pointer, touch and gamepad for
the current camera. It expects a canvas with id game, a joystick with id stick, and
optional buttons with data-touch actions. Call poll, read, Motion.advance and finish
in that order. A key edge remains pending if less than a tick elapsed. Pass a perch
to Echo only for a companion with a fixed starting place.

`shell/pad.ts` turns any pad into places under the thumbs (`south`, `east`, ...). It knows the pads made for the
Switch by PowerA, PDP and Hori, on a cable (`cable`) and over Bluetooth (`air`), reads a D-pad that comes as one
axis, and follows the pad on which something moves. Chrome on Windows never delivers the left stick of a licensed
Bluetooth pad: its generic reader takes the first four axes for the maker's own reports. `shell/ears.ts` therefore
listens to such a pad directly (WebHID), once it was allowed with one click on the controller page; `pad.deaf` says
that this is needed. An unknown pad goes through a short lesson on the same page (`world/bench.ts`). To test with a
pad that is not there, make one with `/dev/uhid` and the report descriptor of a Pro Controller.

`npm test` runs every check and belongs before each push. `npm run test:quick` leaves out the long searches that prove
every gate shut; that is what runs on the way to the public address.

Run `npx vitest run checks/gameplay.spec.ts` for component contracts. Keep the
longer route and guardian tests too. They check the order of operations between
parts, including retries, cutscenes, inventory and the final reward.

## Shared objects

Give each chapter a single `Wayside` from `src/environment/wayside.ts`.
Pass the chapter's own lighting uniforms, song number and the player's shop
reach. Call `make(kind, mark)` after handling local props. It returns undefined
for anything it does not own. Attach the returned group to the local scene
and keep its placement, collision and visibility rules in the chapter.
Call `showProp` on each visible group with the elapsed time, camera and local
story state. This handles the lid, light, gaze, spring and camera clearance.
The chapter still decides when a chest is available and which song was learnt.

Repeated chests, lamps, stalls, mushrooms and identical signs reuse geometry.
Each placement gets its own hinges, shader controls and animation state. A
second chapter gets its own uniforms. Collectibles use a separate `Treasure`
with a moving instance batch per kind. Keep pickup detection in the simulation.
Moss's inventory, pricing and save keys live in `src/gameplay/wares.ts`.

Use `jewel(fields, kind)` for a pickup shown outside the batch. For example
Discovery, Cherry’s Magnet Blossom and the guards’ heart drops use the same
buffers and paint as the loose pickups. The four guardian scenes call
`container(fields, run, scale)` and pass time and camera to its `change`
function. The guardian owns collection and health. Set scale to match the
original pickup height in the arena.

* `npm run shots:objects` checks every authored placement and collectible
  against the objects the chapter constructed. It aims the game camera at one
  representative of each kind, verifies a real colour draw, and writes close-ups
  and unique buffer sizes. A second render without that object checks
  that its pixels actually reached the middle of the frame. The two tests
  distinguish an absent mesh from, for example, a seed behind a mast.
  The audit includes both chest states, active lamps, signs seen from
  either side, each lesson tablet and all four guardian rewards.
  Set `LEVELS=berry,cherry` or `KINDS=sign,lantern` for a shorter review.
* `W=1920 H=1080 npm run measure:routes` profiles follow-camera walks at ten
  locations. This records CPU submission, retired frame time, optional GPU
  timers, draw calls and triangles. One pixel is read back to fence each frame.
  The retired time includes that cost. It does not measure presentation FPS.
* Use separate `OUT` directories. Set `ROOT` to the parent URL of production
  builds, without a trailing slash. For old builds only, `STRICT=0` allows
  screenshots before the shared tags were introduced. `VULKAN=1` requests
  hardware ANGLE on Linux. Check the reported adapter before comparing runs.

## Since the caverns (level 6)

Every island has these without wiring anything, because they hang on `Quest`, `Sling`, `Room` and `Adventure`:

| What | Rules | Picture |
|---|---|---|
| What he holds: one for far, one for near | `src/gameplay/hands.ts` (`choices, held, hold, swap`; flags `hand:<id>` travel in the satchel) | the row "Far, Near, Always" on the satchel's page |
| Moon Boomerang | `src/gameplay/boomerang.ts`, inside `Sling` (`sling.moon`, `sling.disc`) | `src/cast/moonrang.ts` |
| Bubble Spell: 60 s, then 45 s of rest, bursts beside a guardian | `src/gameplay/bubble.ts` (`run.bubble`), asked by `Quest.hurt` | `src/cast/bubble.ts` |
| Rain Song | `src/gameplay/weather.ts` (`run.weather`), `Quest.sing()`, `rained()` for what an island makes of it | `src/render/rain.ts` |

`src/cast/charms.ts` draws the last three for whoever is in the `Room`. A thing that is no chest is held up with
`trail.receive(place)`. A mark that hangs higher than the boomerang flies gets `thrown`, in metres. Rain is heard through
`Shower` (`src/gameplay/ambience.ts`), which the page itself keeps going.

Pieces to build with, from the same time:

| What | File | How |
|---|---|---|
| Floss: trees, clouds, bales, sheep, garlands, sticks of barley sugar | `src/environment/floss.ts` | `heap(draft,balls,flavours.rose,{seed})` with `flossOf(u)`; `stick` with `barleyOf(u,twist)`; `flossTree`, `cushion`, `garland` |
| Crystals that glow when somebody comes near, or when a note is played | `src/environment/crystals.ts` | `prism` and `bunch` into a `Draft`, `crystalOf(u,answer())` |
| The rock of caves | `src/render/flowstone.ts` | GLSL: `flowOf(P,way,x,y,warp,grain)` in a floor's paint |
| Light that comes round the corner, on any island | `src/render/lattice.ts`, `tools/lattice.mjs` | A plan in the tool (the box people walk in), `node tools/lattice.mjs <isle>` writes `<isle>/light.bin`, and `main.ts` hands `new URL('./light.bin',import.meta.url)` to `play`. Every shared paint reads it. Run the tool again after changing the land, what stands on it, or its colours |
| Light that bounces, worked out once from the land itself | `src/render/bounce.ts`, `src/render/roof.ts` | `underRoof(roof,plan)` gives the uniforms; `mood.words={LID:1}` switches them on; `lidGap.w` opens the roof |
| Holes in floors, round and without teeth | `src/art/cutout.ts` | `cutout(floor,holes)` |
| Places where feet find no hold | `src/gameplay/slick.ts` | a list of `Slick`; the Grip Soles hold everywhere |

A thing that carries him while it changes its shape does that in `before()` and not in `draw()`, or he stands on what is
no longer there. Sheep, clouds and whatever else moves as an `InstancedMesh` set `userData.loose`.

## For the last four islands (levels 7 to 10)

`mallow/`, `bay/`, `deep/` and `castle/` begin as the same small strand: a road, a slope, deep water and a dark hollow. It
runs, saves and has a map, a lantern and Moss. Replace what is in it, piece by piece, and keep the way it is put together:
`stage/land.ts` → `game/places.ts` → `stage/island.ts` → `game/run.ts` with `parts/*.ts` → `render/scene.ts` and
`render/works.ts`. The caverns (`cotton/`) are the example for everything that is not there yet.

What he can do there is shared, and checked in `checks/abilities.spec.ts` on a strand of its own (`checks/strand.ts`):

| What | Where | What the island says |
| --- | --- | --- |
| Swimming, diving, currents | `src/gameplay/water.ts`, `src/motion/swim.ts` | `run.hero.sea={level(x,z),flow?(p,out)}`. No `level` there: no water |
| Breath, 16 s; none needed in the bubble or with `gills` | `src/gameplay/breath.ts` | Nothing. `perils()` must leave `h.safe` on dry land |
| A sea that rises and falls | `u.tide` | Set `g.u.tide.value` each picture; lake, mirror, shores and clipping follow |
| The shield as a sled | `src/gameplay/sled.ts` | `floor.glide=(x,z)=>0…1`: ice .98, snow .9, grass .45 |
| The lamp | `src/gameplay/sight.ts`, `src/cast/kit.ts` | `gloom()` in the run; `LANTERN:1` in `mood.words`; copy `room.charms.kit.light` into `mood.lamp` each picture |
| The Walnut Goggles | same | Ask `run.sight.truth`, 0 to 1. What is solid never changes |
| The Echo Song | `src/gameplay/echo.ts` | `run.echo.since(p)`, `run.echo.shows(p)` |
| The Light Spell | `src/gameplay/gleam.ts` | `run.gleam.lights(p,more)` |
| The Anchor Hammer | `src/gameplay/blade.ts` | A part gives `cracks()`; under water `hero.heavy` holds him on the ground |
| Songs that can be played anywhere: rain, summit, echo, tide, deep | `shell/ui/song.ts`, `src/audio/compose/songs.ts` | `heard(tune)` in the run; `Quest.lesson` opens one to be learnt |

He shows only what he has chosen on the pause page: one thing for far away, one for near, one for his back or none, and the
shield. Parasol, lamp and goggles come out when they are used, whatever is on his back (`src/gameplay/hands.ts`).

An island on its way stands in `coming` (`shell/ledger.ts`): it can be opened by its address, and nobody sees it on the map.
Once it can be played it moves up into `chapters`, and gets its place and its little model in `world/stage/`.

`node tools/try.mjs <isle> <folder> <moves.mjs>` does what it is told in the real page and takes pictures of it: how to look
at one thing that he does, from beside him or through the lens of play.

### The guardians, wherever they are needed

Their figures live in `src/cast/keepers/`: `jan`, `triplets`, `pitt`, `banno`, `zilly`, `floofalot`, and the new ones as they are
built. Each draws what an object with rules tells it (`JanSeen`, `TrioSeen`, `PittSeen`, `BannoSeen`, `FloofSeen`): where he
is, which phase, how far along. The island has its own rules; the castle writes shorter ones and answers the same questions.
A figure costs nothing until it is made: make one when its room comes near, and take it out of the scene afterwards.
