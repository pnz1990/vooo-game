# Strawblaze Volcano

The second 3D chapter, in `volcano/`. It is a sibling of `berry/`: same hero, faery, controls,
painted light, page and audio, with its own mountain, puzzles and guardian. Everything is code.

## Release by lantern

`released` in `volcano/game/journal.ts` is the last lantern a player can reach. All five are open.
To work on a section without letting players in, lower the number: the road above that lantern is
roped off (`ropes` in `game/run.ts`) and nothing beyond it speaks up.

| | Section | Lantern | What it asks |
|-|-|-|-|
| 1 | Cinder Slopes | `light1` | Jump two lava runs. Push the stone onto its plate and climb the cliff columns. Two seals raise the Smelter Gate. |
| 2 | The Magma Halls | `light2` | Three storeys round a molten pool: a crumbling slab, a hanging stone, a valve, two vents, the bellows, the flue. |
| 3 | The Steam Shoulder | `light3` | Drifting rafts over the lava lake. A geyser to the Crown. |
| 4 | The Obsidian Mine | `light4` | Three tunnels off one chamber, three seals for the Crucible Gate. |
| 5 | The Crater | `light5` | The Ember Call, the gully, the rim, then the Strawberry Triplets. |

## How it is put together

- `stage/mountain.ts` is the only description of the terrain. `skin(x,n)` is the mountain before it
  is hollowed out, `hollows` are the rooms inside it, `relief` is the floor you walk on, `lava(x,n)`
  is the level of the fire and `beyond` is the edge of play. Drawing, physics, the camera, the map
  and the heat plan all read these functions.
- `stage/vaults.ts` closes the hollows with a roof cut from `skin` and `ceiling`.
- `render/ash.ts` bakes where the lava is, how high it stands and which ground is covered into one
  small texture. `kindle()` sets the `ASH` define on every painted material, which adds firelight,
  cave light and the smoky horizon in `src/render/field.ts` and `sky.ts`. Berry never sets it.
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

## Gates and which way things face

Every prop is modelled looking towards +z, which is south. `put()` takes `faces`, the point its visitor
comes from, and works out the angle. Don't write an angle by hand.

A running double jump covers about 7 m and rises 2.49 m, so a gate only counts if there is rock on both
sides and over it. `checks/gates.spec.ts` charges every closed gate, and the burning moat, from every spot
in front of it. It also checks that each chest, sign and gate shows its front to whoever comes up the road.
