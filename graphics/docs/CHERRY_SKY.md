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
| C | The Hollow Trunk | Let fresh air in. Every opened window lifts the petals a storey, and two bells hang outside on the bark. | Crown Door, two bells |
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
- **Light that can be turned.** Dewdrops catch a ray and send it on. A bonk or a pebble turns them, and what the
  light touches wakes up: a fern unrolls into a bridge, a bud opens.
- **A root to surf on**, down the old water slide, with gems to lean for.
- **A glow-worm to ride.** Shoot down the fruit it is after, and it swims there with Vooo on its back.
- **A tree that breathes.** A column of petals stands in the trunk, and every window that is opened makes it higher.
- **Festival beetles** that take everything head on. Stand before the amber, and jump aside. One on its back is a drum.
- **A pair of scales** made of two leaves and a vine. Honey is heavy.
- **Brittle bark** that holds for as long as it takes to say so, inside the tree and out on it.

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
- [x] **2. The Root Hollows.** One great hall under the tree, with everything in it in sight from the balcony.
  Two buds feed the sleeping flower, and either can be the first. *Light:* over the ramp and the fungus shelves to
  a dewdrop, send its ray to the fern, cross before it rolls up again, turn the second dewdrop, surf back down.
  *Glow:* the worm, three pears, the ring road round the stump. When both are open the flower wakes, the light
  rolls out through the hall, blossoms open where it passes, the moths make peace, and a petal stream lifts Vooo
  once round the room. Off the road: a chest behind the fall, three shy mushrooms that rise when the light is on
  them, three rest lamps. The woken flower lifts Vooo up into the trunk.
- [x] **3. The Hollow Trunk.** A shaft of forty metres, from the flower to the crown. The tree holds its breath,
  because every way out is stopped with amber. A beetle breaks the root door, a pebble the round pane, and dripping
  honey tips the scales up to the west window. The first bell hangs outside, and the bark road runs round the back
  of the tree to the second: boards, brittle bark, a fungus, a nest, an old wisteria. The last beetle has to be led
  into the east window. When both bells have rung the Crown Door turns, and the wind carries Vooo out through the
  crown to the Dancers' Deck and the third lantern. Off the road: a chest in the niche and one in the honey loft,
  a note on a tiny door, two rest lamps. The boughs beyond the deck are still in bud.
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
- `stage/hollows.ts` is the atlas of the hall, in degrees and metres round the taproot. `cavern` builds the rock,
  the roots and the slide, `undergrowth` what grows on them, `awakening` the blossoms that open at the end, and
  `glows` lists what shines. `render/glow.ts` bakes those lights into two volumes, one asleep and one awake.
- `game/depths.ts` runs the hall: dew and light, the fern, the worm, the flower, the scenes and the hints.
  `render/marvels.ts` shows it, with `dew`, `lotus` and `pool`.
- `stage/bole.ts` is the outline of the great tree as one function, and `stage/heartwood.ts` the atlas of what is in
  it and on it, in degrees and metres from its axis. `nave` builds the inside, `porch` the balconies, the bark road
  and the small houses, `arbour` the deck in the crown, `timber` what a shoulder meets. `game/climb.ts` runs the
  breath, the amber, the scales, the bells and the hints, `game/beetles.ts` the beetles. `render/heartglow.ts` bakes
  the light: one volume for lanterns and honey, one that knows how much of each window can be seen from anywhere.
- Thin things never push the lens. Roofs, brackets and planks open up round the line of sight (`render/shy.ts`), and
  whatever is a step away from the lens dissolves.
- Big skins are drawn in pieces (`src/art/pieces.ts`), so that a lens, a keyhole or a shadow map leaves out what it
  cannot see. From afar the tree is woven twice as coarsely.
- A paint knows where it is used. What only stands in the open has no idea there is a hall (`PETAL`), what never
  leaves the hall skips sun and shadow (`HOLLOWS` with `INDOORS`), and what goes in and out, Vooo for one, is
  switched at the gate. `Realm.look` decides what is drawn at all: the hall, the sky, or both through the
  keyhole of the gate, and a painted card stands in for the world outside when it is far away.
- `game/trail.ts` runs the slingshot, the bells, the rides, the leaf and the gate. `game/winds.ts` has the
  curves both riders and petals follow, `game/bombs.ts` the Cherry Bombs.

## Checks

`npx vitest run checks/cherry.spec.ts checks/orchardGate.spec.ts checks/openSky.spec.ts checks/hollows.spec.ts
checks/heartwood.spec.ts checks/bark.spec.ts checks/crown.spec.ts checks/timber.spec.ts`

- A bot with the player's own orders walks the whole road, once alone, once with every enemy awake on three
  hearts, once by way of every secret.
- `checks/seek.ts` floods everything that can be reached in front of the closed gate, with walks, sprints
  and every kind of jump, until no new ground turns up. Nothing gets past the door. The first run of this
  search did: over the door frame and through hollow rock. The rock is solid now, and a rule in
  `Floor.shut` backs it up.
- Pushed into rock for ten seconds from 48 places, Vooo never hangs. From 64 falls he always comes back to
  firm ground for one heart. He wakes on both feet beside every lantern.
- The hollows are played through in both orders, alone and with every moth and bomb awake. From every lamp, with
  every save one can have there, half done or in the middle of the scene, the way goes on. Light only goes where a
  dewdrop points, the fern never rolls up under his feet, the worm never sails without him, every gem, heart and
  chest can be reached, no dry spot in the pool is a trap, and 42 random walks neither hang nor leave the hall.
- The lens is measured at 17 spots in eight directions each: rock never comes between it and Vooo.
- The trunk has floods of its own. While a window is shut nobody gets out of it, while the bells are silent nobody
  gets through the crown, and from one balcony to the other there is only the bark road. The first search found a
  short cut over the roof of the western balcony, so the roofs are steep now. Played with everybody awake, resumed
  from every lamp with every half done save, pushed about 54 times. On the whole way up the lens is hidden for less
  than 1.5 % of the time.

Cost of a moving frame, triangles and draws: lookout 1.72M / 261, meadow 1.40M / 258, gate 1.18M / 198, in the
hall 0.63 to 0.80M / 89 to 156, in the trunk 0.84 to 0.92M / 70 to 111, out on the bark 1.34 to 1.55M / 182 to 240, on
the deck 1.09 to 1.26M / 165 to 194. In software (SwiftShader, 640 × 360) a frame takes 607 to 658 ms in the open, 1 to
5 % more than before there was a trunk, and 285 to 615 ms everywhere in and on the tree. The page is ready to play one
second later than with two sections. The world is built once, so nothing that is asked for often may cost much:
`boleAt` skips the roots where there are none, and the baked light only measures walls near walls.
