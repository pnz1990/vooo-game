# Strawblaze Volcano

The second 3D chapter, in `volcano/`. It is a sibling of `berry/`: same hero, faery, controls,
painted light, page and audio, with its own mountain, puzzles and guardian. Everything is code.

## Release by lantern

`released` in `volcano/game/journal.ts` is the last lantern a player can reach. All five are open.
To work on a section without letting players in, lower the number: the road above that lantern is
roped off (`ropes` in `game/run.ts`) and nothing beyond it speaks up.

| | Section | Lantern | What it asks |
|-|-|-|-|
| | The Hanging Gardens | rest lamps `isletLight`, `footLight` | Cross the high bridge, ring the Sun Bell and the Bell of Dusk with the shield, beat the drum to call the sky ferry. A chest hides above the second bell. |
| 1 | Cinder Slopes | `light1` | Jump two lava runs. Push the stone onto its plate and climb the cliff columns. Two seals raise the Smelter Gate. |
| 2 | The Magma Halls | `light2` | Swing around the furnace. Turn the valve and play the three rising keys in the side room. Jump across to the bellows and ride the flue. |
| 3 | The Steam Shoulder | `light3` | Drifting rafts over the lava lake. A geyser to the Crown. |
| 4 | The Obsidian Mine | `light4` | Three tunnels off one chamber, three seals for the Crucible Gate. |
| 5 | The Crater | `light5` | The Ember Call, the gully, the rim, then the Strawberry Triplets. |

## How it is put together

- `stage/mountain.ts` is the only description of the terrain. `skin(x,n)` is the mountain before it
  is hollowed out, `hollows` are the rooms inside it, `relief` is the floor you walk on, `lava(x,n)`
  is the level of the fire and `beyond` is the edge of play. Drawing, physics, the camera, the map
  and the heat plan all read these functions.
- `stage/gardens.ts` surveys the islands south of the old road: the paths, the two bridges, the bluffs and
  the raised lava pool. A bridge deck is walkable (`walkable`) but never part of the rock. `stage/aerie.ts`
  dresses the bluffs and hangs the floating orchards, which are placed by sighting over the title view.
  `stage/trestles.ts` builds the bridges, `render/ferry.ts` the bells, the piers and the winged skiff,
  `stage/vapour.ts` where the vapour lies (`src/render/fumaroles.ts` paints it). A lamp with `stop` saves a return spot without opening the next section.
- `?replay` plays from the start in a save of its own (`replayKey`), so an old climb is never overwritten.
- `stage/vaults.ts` closes the hollows with a roof cut from `skin` and `ceiling`.
- `render/ash.ts` bakes the light into four small plans of the mountain: the heat and level of the
  nearest fire and which ground is under a vault (`lavaMap`), the direction to the fire and to the lamps
  (`aimMap`), the colour and height of every lamp and crystal (`glowMap`), and how enclosed the ground is
  (`nookMap`). `kindle()` sets the `ASH` define on every painted material, which adds firelight, lamp
  light, cave light and the smoky horizon in `src/render/field.ts` and `sky.ts`. Berry never sets it.
  A lamp costs nothing per frame, so add as many as a place needs.
- `light.bin` holds the light that comes round the corner: what sky, sun, lava and lamps throw back from wall to wall
  (`src/render/lattice.ts`). Run `node tools/lattice.mjs volcano` after changing shapes, colours or lamps, about
  three minutes. The plans above still give the direct light of a fire. The violet fill of a vault is lower where
  the lattice knows better, and under the open sky of the day the fire counts for less (`embers` in `field.ts`).
- The wayside lamp nearest to Vooo lights the ground as far as it has been lit (`camp`, set in `render/works.ts`).
- `stage/lamps.ts` lists everything that shines: crystal clusters, pit props with a lantern, fire
  baskets. The plans and whatever builds the thing read the same lists.
- `stage/basalt.ts` (shaft and paint in `src/render/basalt.ts`) stands columns on every steep face, inside and out. They follow the wall Vooo bumps
  into and have no colliders, so none may look like a step: beside level ground they lie flush with it.
- `stage/workings.ts` is what people built (frames, rails, the arch, baskets, chains, banners),
  `stage/flora.ts` the planting, `stage/scrub.ts` loose rock and crystals, `stage/vista.ts` the three folded chains beyond the island.
- `stage/spillways.ts` grows the branching lava beds into the skin, with a second projection
  for near-vertical cliffs. `src/render/plume.ts` shades the rising smoke lobes and throws cinders.
  The mountain and Berry Island share the 30-second hour, 0.2 wind, 1.0 glow and adaptive scale.
- `stage/orchard.ts` plants the sheltered ground with the flowering varieties from Berry Island.
  `src/art/strawberry.ts` grows the giant strawberries, with a recessed cup for each seed.
- `game/` holds the run. `places.ts` is the directory, `trail.ts` the plates, stone, vents and moving
  slabs, `runner.ts` the Strawblazes and `trio.ts` the Triplets.
- `berry/game/company.ts` is the narrow interface through which Berry's cast, camera helpers and page
  see either chapter. `Edition` in `berry/ui/screen.ts` holds a chapter's words and chart.

## Checks

```
npx vitest run checks/volcano.spec.ts      # every section on foot, against the real rock
SECTION=slopes OUT=/tmp/shots node tools/ascent.mjs     # one section in the page, enemies and camera on
SECTION=finale OUT=/tmp/shots node tools/ascent.mjs     # the Triplets, the heart and the drum
OUT=/tmp/shots node tools/volcano-song.mjs              # learn the Ember Call, open the gate, see the ending
OUT=/tmp/shots node tools/volcano-page.mjs              # title, talk, play, map, pause, melodica
OUT=/tmp/shots node tools/volcano.mjs 'run1@{"pos":[3.4,12.6]}'
npx vite --config vite.volcano.ts                       # play it on http://127.0.0.1:5196
```

## What a frame costs

- Columns are one-sided, sorted front row first, merged in 13 m districts and swapped for coarse
  stand-ins beyond 58 m (`viewFrom` in `src/render/visibility.ts`). Before that they were 40% of a frame.
- No paint here may `discard` unless it must: it stops the depth test from saving the pixels behind.
  Columns thin out near the lens with a second paint that only the district around the lens uses.
- `Forge.warm()` builds every program and uploads every mesh while the title is up. A material that is
  swapped in later has to be listed in `userData.paints`, or its first use will hold the picture.
- The camera reads the rock from `Soundings` in `game/floor.ts`, a lattice that fills in as it is used.

## Gates and which way things face

Every prop is modelled looking towards +z, which is south. `put()` takes `faces`, the point its visitor
comes from, and works out the angle. Don't write an angle by hand.

A running double jump covers about 7 m and rises 2.49 m, so a gate only counts if there is rock on both
sides and over it. `checks/gates.spec.ts` charges every closed gate, and the burning moat, from every spot
in front of it. It also checks that each chest, sign and gate shows its front to whoever comes up the road.
