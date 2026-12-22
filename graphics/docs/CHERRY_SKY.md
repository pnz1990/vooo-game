# Cherry Sky, level 3 in 3D

One colossal cherry tree on an island above the clouds, climbed from its roots to its crown. The page lives
in `cherry/`, shares the cast, the lens film, the controls and the melodica with Berry Island, and borrows
its order of events from the 2D level (`src/sim/levels/level3.ts`).

## The picture

The concept painting is the map. Every isle was placed by sighting through the title camera, so the view the
game opens on is the painting's composition, and everything in it can be walked to:

- the great tree in the middle, its roots spilling over the rim, two pink falls and the timber deck below it;
- four low isles in front, joined by rope bridges, stone steps and floating stones, with the windmill at the right;
- two chains of high isles, left and right, and the loose rocks high up in the painted sky (`stage/aloft.ts` hangs
  them where the painting has them). The King's Terraces float just above the frame;
- a sea of clouds underneath, never a floor. There are no invisible walls. Step off and a cloud catches you.

Blue at the top left, cream round the morning sun at the top right, lavender and rose near the clouds.
Matte paint, two graphic shadow edges, no ink outlines.

## The road

| | Section | What it asks of Vooo | The lock |
|---|---|---|---|
| A | Blossom Isles | Find the slingshot, then aim. Silver bells answer a pebble. | Orchard Gate, two bells |
| B | The Root Hollows | Bring light into the dark. Two ways through one cavern. | The great flower, two seals |
| C | The Hollow Trunk | Let fresh air in. Every opened window lifts the petals a storey, and two bells hang outside on the bark. | Crown Door, two bells |
| D | The Canopy | Find the parasol, and the wind is a way. Four boughs with gulfs between them, and no fall is a mishap any more. | Watcher's Door, an eye that falls asleep |
| E | The King's Terraces | Step in time. Two eyes at once, round the whole island on the back of a crane, then three bells in the order of the waltz. | The grand stair, three bells |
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
- **A paper parasol.** Hold a jump in the air and it opens. It carries Vooo three and a half times as far as he
  sinks, faster and steeper on a sprint. From then on every isle can be flown to, except the King's Court, and a
  flower that breathes stands on each of them, so that one always gets back up.
- **Wind that has a shape.** Pillars that climb out of flowers, and one long road round the shoulder of the crown.
  He may lean about in them and step out wherever he likes.
- **Paper wheels** that a pebble sets spinning. Each sounds a note of the waltz, and all three together call the wind.
- **Bees one can hop on.** They come when the dinner bell rings, and do not mind at all.
- **A door that is only open while it is looked at.** The Watcher sleeps. A pebble wakes it for nine seconds.
- **Blossom that is soft.** One bounces on it, leans into it, and nobody gets through a whole bough of it.
- **Stones that waltz.** Off with the first beat, there with the second, still on the third. They carry whoever stands
  on them, and give a little under his feet.
- **A crane that sleeps with one eye at a time**, and flies once round everything Vooo has walked. He may lean on her
  back, and there are gems to lean for. The second time he may skip it.
- **Fan sparrows.** Round as dumplings, and nobody has shown them the steps. A gust from a fan hurts nobody, it only
  takes him along. The shield stands firm in it, and a well-timed push sends it back.
- **Bells that want a melody.** The wrong one only makes the stones shiver, and lets fall what had come together.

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
  a note on a tiny door, two rest lamps.
- [x] **4. The Canopy.** The great crown from within: rooms of blossom, and boughs as wide as roads. At the end of
  the southern one the dancers left a parasol. Up with the wind and over the gulf, past caterpillars on threads, to
  three paper wheels. When all of them spin the wind finds its road again, out of the window and round the crown to
  the eastern bough. The dinner bell brings three bees to hop across on. The Watcher's Door is shut as long as its
  eye sleeps, so up to the lookout, wake it with a pebble, and be inside before it nods off. Behind it the dancers'
  stair winds up under red gates to the cranes' nest on top of the world: the fourth lantern, and the first good
  look at the King's Court, too far to fly to. Off the road: a drum that counts to three and is answered down on the
  orchard floor, a chest at the end of the forgotten western bough and one on the highest western isle, two rest
  lamps, and every isle of the level from above.
- [x] **5. The King's Terraces.** Five isles, one above the other, higher than the tree, and all of it dances. A glide
  from the nest to the first one. Six stones turn in pairs to the waltz: on where they are low, off where they are high.
  On the roost lies a crane as big as a house. Cranes sleep with one eye at a time, so both have to be open at once: a
  pebble for one, round her beak, a pebble for the other. She gets up, spreads her wings, and takes Vooo on her back
  over the pink roof of the crown, down its edge, between the western isles, along the row of the first ones and up
  again past the windmill, with the others flying ahead of her. She lets him off in what is left of a bell house. Its
  chime plays three falling notes, high, middle, low, and three bells hang under stones of their own, the last of them
  behind the wall. Rung like that they call the grand stair together out of the sky, a third with every bell. Halfway up
  somebody practises with a fan. At the top a red gate, the fifth lantern, and over it a paper parasol with the shadow
  of a giant who dances all alone. Off the road: a chest behind the sleeper, another on a cradle of rock under the
  king's chair, two rest lamps, and a wind flower far below that now blows as high as the terraces hang.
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
- `stage/crown.ts` is the shape of the crown as one function: heaps of blossom, and the rooms the wind keeps open in
  them. Walls, physics, camera, chart and the flowers themselves ask the same `thicket`. `stage/canopy.ts` is the
  atlas of what is in it, `aerie` the carpentry, `knotwork` the knot with the eye, `bower` the walls in flower.
  `game/canopy.ts` runs the parasol, the wind, the wheels, the bees, the eye and the hints, `game/silks.ts` the
  caterpillars. `render/gales.ts` and `watcher.ts` show them, `ui/crownmap.ts` draws the crown on the chart.
- `stage/terraces.ts` is the atlas of everything above the crown, and its clock: one bar of the waltz moves the stones,
  the chime, the king's shadow and the petals. `ballroom` builds the bell house, the bed of the crane and the red gate.
  `game/terraces.ts` runs the dance, the eyes, the ride and the bells, `game/flurries.ts` the sparrows. `render/waltz.ts`
  shows them, with `grandstair` (one body of 36 slabs, each on its own way home) and `pavilion` (the king's parasol).
  `actors/crane.ts` is the bird, `roosting` what she does, `escort` the others. `ui/heights.ts` draws the terraces on
  the chart, from the side.
- Blossom has two paints. Sprays are cut out of cards; the mass they grow on never drops a pixel, so it hides what is
  behind it before anybody has painted that. Inside the crown the cards turn to the lens, their outlines are drawn
  first, and what grows on the far side of its heap is left out: a wall seen along its length used to be fifty
  flowers deep.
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
checks/heartwood.spec.ts checks/bark.spec.ts checks/crown.spec.ts checks/timber.spec.ts checks/canopy.spec.ts
checks/wind.spec.ts checks/walls.spec.ts checks/bees.spec.ts checks/doors.spec.ts checks/terraces.spec.ts
checks/heights.spec.ts checks/stair.spec.ts`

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
- Nobody can flood the open air, so the crown has an explorer (`checks/explorer.ts`). It keeps the best height it has
  ever had over every patch of the crown, starts over from there and tries something else, under the parasol, off the
  blossom and with the wind. Every gate is tried twice (`checks/burglar.ts`): closed, and open. Open, the way is found
  after 130,000 to 270,000 moves on average, so "nothing found" means something. Closed, eight searchers with
  1.6 million moves each found no way past the wheels, the bees or the sleeping eye. The first version of the search
  failed the open wheels, because it only ever went towards its goal.
- Under the parasol 90 flights in every direction neither hang nor end in a corner. Every flower that breathes can be
  walked into from nearly all sides, lifts to its full height, and from every isle the way home is one glide.
- Played with everybody awake on three hearts and resumed from every lamp with every half done save. On the whole
  way the lens loses him in single instants only.
- The terraces have three gates that hang in the open air: the sleeper, the bells and the red gate. Shut, three
  searchers with up to 1.6 million moves each found no way past any of them; open, the first two are found after 3,500
  to 63,000 moves. The searchers once found something else, and it had been there since the crown: an isle that is only
  scenery, just near enough to land on under a parasol, and too far out to leave again. A wind of its own keeps it now.
- The ride is measured along its whole length: wings and isles never touch, neither does the way home of the crane,
  and there is always an isle ahead of the lens. The bot's run through this part was looked at ten times a second, and
  he is never hidden.
- Every dancing stone carries him four times round without losing him, and no stone ever touches another. The bells are
  rung in five wrong orders before the right one, the fan is met bare, behind the shield and with a push. From every
  lamp and with eight half done saves the way goes on.

Cost of a moving frame, triangles and draws: lookout 1.72M / 268, meadow 1.44M / 268, gate 1.76M / 338, in the hall
0.63 to 0.80M / 89 to 156, in the trunk 0.84 to 0.92M / 70 to 111, out on the bark 1.34 to 1.55M / 182 to 240, on the
deck 1.48M / 258, up in the crown 0.70 to 1.97M / 133 to 314, on the terraces 0.63 to 1.52M / 140 to 270, on the back
of the crane up to 1.7M. In software (SwiftShader, 640 × 360) a frame takes 644 to 704 ms in the open, 2 to 4 % more
than before there was a canopy, 277 ms in the trunk and 274 to 977 ms in the crown. The exception is the lookout
below the nest with 1.2 s: the outer blossom behind the near one is painted twice there. On the terraces it is 276 to
841 ms, and everywhere else at most 3 % more than before, except where one now looks at them from the nest (9 %). The
page is ready to play 0.2 s later than with four sections and keeps 295 MB. The world is built once, so nothing that
is asked for often may cost much: `boleAt` skips the roots where there are none, and the baked light only measures
walls near walls.
