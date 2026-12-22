# Cherry Sky, level 3 in 3D

One colossal cherry tree on an island above the clouds, climbed from its roots to its crown. The page lives
in `cherry/`, shares the cast, the lens film, the controls and the melodica with Berry Island, and borrows
its order of events from the 2D level (`src/sim/levels/level3.ts`).

## The picture

The concept painting is the map. Every isle was placed by sighting through the title camera, so the view the
game opens on is the painting's composition, and everything in it can be walked to:

- the great tree in the middle, its roots spilling over the rim, two pink falls and the timber deck below it;
- four low isles in front, joined by rope bridges, stone steps and floating stones, with the windmill at the right;
- two chains of high isles, left and right, and the King's Court as a small bright shape at the top right;
- a sea of clouds underneath, never a floor. There are no invisible walls. Step off and a cloud catches you.

Blue at the top left, cream round the morning sun at the top right, lavender and rose near the clouds.
Matte paint, two graphic shadow edges, no ink outlines.

## The road

| | Section | What it asks of Vooo | The lock |
|---|---|---|---|
| A | Blossom Isles | Find the slingshot, then aim. Silver bells answer a pebble. | Orchard Gate, two bells |
| B | The Root Hollows | Bring light into the dark. Two ways through one cavern. | The great flower, two seals |
| C | The Hollow Trunk | Climb inside, and step out of the bark to ring what hangs outside. | Crown Door, two bells |
| D | The Canopy | Cross four boughs on the wind. The orchard floor is a low road back up. | Watcher's Door, an eye that falls asleep |
| E | The King's Terraces | Two eyes at once, then three bells in the order of the waltz. | Court Gate, three bells |
| F | The Court | Dance with Cherry King Pitt. A pebble for the crown, a bop for the king. | The Blossom Waltz |

The orchard floor round the trunk is the hub. You see it first from below, pass under it, climb through it,
look down on it from the boughs and leave it by the high isles.

## New to the 3D chapters

- **Slingshot.** It aims by itself at whatever can be hit in front of Vooo and shows the mark before the shot.
- **Petal streams.** Rides on the wind through the open sky, steered from side to side.
- **Updrafts** that keep the controls in the player's hands: rise as high as you like, step out where you like.
- **Cloud bridges** that a bell calls up, puff by puff.
- **Cherry bombs.** They hop, and burst when touched. Bop them, bonk them, or shoot them from afar.

## Rules this chapter keeps

- A gate stands in a mouth of solid rock or bark, closed on both sides and above. Double jumps cover seven
  metres, so a gate in the open air is no gate. Every one is proved sealed by an exhaustive search.
- A rest lamp in every long section, a way back from every branch, a hidden chest and a star seed off the path.
- The island clock moves one hour every thirty seconds. The day starts at nine in the morning, and a first
  visit usually reaches the boughs at sunset and the court by lantern light.
- Berry Island and Strawblaze keep their own paint. Anything only this chapter needs sits behind `PETAL`
  in the shared shaders.

## Progress

Sections open one at a time (`released` in `cherry/game/journal.ts`). The road past the last one is closed
by a curtain of roots and light.

- [x] **1. The Blossom Isles.** Lookout, petal stream, seven isles, slingshot, cloud bridge, two gate bells,
  mushroom, leaf ferry, Orchard Gate, first lantern. The orchard floor can be explored by the cliff stairs.
  Off the road: the western stone, the cloud ledge with the first Star Seed, the stone behind the pink fall.
- [ ] 2. The Root Hollows
- [ ] 3. The Hollow Trunk
- [ ] 4. The Canopy
- [ ] 5. The King's Terraces
- [ ] 6. The Court

## How it is put together

- `stage/isles.ts` is the atlas: every isle, path, bridge, stream and the passage behind the gate. Drawing,
  physics, camera, chart and enemies read the same functions. `cap` is an isle's turf, `tread` whatever a
  foot can stand on, `lay` adds a floor of its own.
- `stage/` builds what stands still: `crag` the cliffs and roots, `caps` and `turf` the ground, `elder` the
  great tree, `sakura` the small ones, `ways` the bridges, `crafts` lanterns, halls and the windmill, `hollow`
  the gate and its passage, `verge` everything that hangs over a rim. `firm.ts` lists what is solid.
- `render/` paints it: `petal` holds the chapter's shader settings, `drift` the petal streams, `clouds` the
  called clouds, `boughs` the branch that frames the title, `works` everything that moves.
- `game/trail.ts` runs the slingshot, the bells, the rides, the leaf and the gate. `game/winds.ts` has the
  curves both riders and petals follow, `game/bombs.ts` the Cherry Bombs.

## Checks

`npx vitest run checks/cherry.spec.ts checks/orchardGate.spec.ts checks/openSky.spec.ts`

- A bot with the player's own orders walks the whole road, once alone, once with every enemy awake on three
  hearts, once by way of every secret.
- `checks/seek.ts` floods everything that can be reached in front of the closed gate, with walks, sprints
  and every kind of jump, until no new ground turns up. Nothing gets past the door. The first run of this
  search did: over the door frame and through hollow rock. The rock is solid now, and a rule in
  `Floor.shut` backs it up.
- Pushed into rock for ten seconds from 48 places, Vooo never hangs. From 64 falls he always comes back to
  firm ground for one heart. He wakes on both feet beside every lantern.

Cost of a moving frame at 480 × 270, triangles and draws: lookout 1.67M / 243, meadow 1.45M / 276, mill
1.58M / 310, gate 1.20M / 185. Completed frames took 384 to 606 ms at 640 × 360 on llvmpipe, where Berry
Island takes 378 to 1469 ms and the volcano 430 to 995 ms.
