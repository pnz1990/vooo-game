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
  light touches wakes up: a fern unrolls into a bridge, a bud opens. A trail of dots shows where the next knock
  will send it, before anybody knocks.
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
  He may lean about in them and step out wherever he likes. He never hangs still in them: he is pushed over, swings
  back, treads air and rows with his arms (`actors/balance.ts`).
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

All six sections are open. While the level was being built they opened one at a time (`released` in
`cherry/game/journal.ts`), and a curtain of roots and light closed the road past the last one.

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
  because every way out is stopped with amber. Four knocks with pebbles or the shield break the old, brittle amber of the root door, a pebble the round pane, and dripping
  honey tips the scales up to the west window. The first bell hangs outside, and the bark road runs round the back
  of the tree to the second: boards, brittle bark, a fungus, a nest, an old wisteria. A beetle has to be led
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
- [x] **6. The King's Court.** Behind the red gate somebody dances alone. An Echo Tablet has the whole Blossom Waltz
  carved on it, ten notes, and the gate has ten buds that open one by one while it is played. A red carpet rolls out
  up to the king's isle, and on the paper of his parasol stands the shadow of a giant with two heads. The paper folds
  up: two cherries on one stem, and only one of them has the crown. He fights the way he dances, a figure to a bar,
  and whatever hits the ground hits it on ONE. He whirls across the floor, throws three cherry bombs with gaps to
  stand in, and leaps: the circle on the floor says where he will land, and the ring that runs out from there wants
  to be jumped or taken on the shield. As long as he wears the crown one only bounces off. A pebble knocks it down
  when he stands still, or a bomb bonked back at him, and for the last two phrases he holds on to it with both hands
  until a leap or a push on the beat has made him dizzy. Then they run after it, the wind plays with it for a while,
  and whoever jumps on them brings back a phrase of the song. Four phrases, and he knows how it goes. The crown stays
  on the throne, the wind brings a heart, and the last dance goes over ten blossoms, one to a note, while the sky
  turns to evening. At the end the lens goes back until the whole tree is in it, with the cranes in a wedge before
  the sun. Off the road: a last star on the roof of the parasol, for whoever finds the wind beside the floor.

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
- `light.bin` is what the walls and the ground of the hall throw back of all that glows there (`src/render/lattice.ts`).
  Only the hall has one: everything under the open sky and in the trunk keeps its own light. It is worked out while the
  flower sleeps, and `HOLLOWS` in `field.ts` makes it stronger and warmer where the hall has woken. After changing the
  shapes, colours or lamps of the hall run `node tools/lattice.mjs cherry`.
- Rock is `cliff` in `src/render/soils.ts`: the shared crag outside, the shared flowstone in the hall (`cave`), and with
  `cracked` turned down the stone that somebody has dressed. Blossom further off than a few strides is painted in strokes
  and lumps of light and shade, not flower by flower (`dabbed` in `src/render/blossom.ts`).
- `game/depths.ts` runs the hall: dew and light, the fern, the worm, the flower, the scenes and the hints.
  `render/marvels.ts` shows it, with `dew`, `lotus` and `pool`.
- `render/mere.ts` is all water that lies still or runs over the ground: the pond, the brooks and the pool of the
  hollows. It is painted after everything else and looks into the finished picture (`behind`, copied only while water
  is in view): down to the pebbles, bent by the ripples, and up to the trees, the lanterns and Vooo, who are mirrored
  in it. What the picture does not hold comes from the sky, or from the lights of the hall. `stage/falls.ts` takes
  over at the brink and turns the water pink on its way down. `src/render/soils.ts` lays the pebbles wherever `caps`
  says that the ground is under water.
- `game/tips.ts` is Pip's patience. Whoever has been at the same riddle for half a minute without getting any
  further is told how it is done, not only what to do, and again a minute later. Each riddle has its own sentence.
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
- `stage/court.ts` is the atlas of the king's isle: floor, ring, carpet, pole and roof, in degrees round the pole.
  `courtyard` builds what stands on it. `game/court.ts` runs the gate, the carpet, the scenes and the last dance, and
  `game/pitt.ts` the duel. Its clock is the band: every figure, step and blow is a place in the bar, and the page
  hands it the time of the music itself, so he stays on the beat when a frame is late. `src/cast/keepers/pitt.ts` is the king,
  `render/ballfloor` the floor that shows where he will land, `welcome` the gate and the carpet, `revels` the rest.
- Three trees stand round the floor, and the lens goes through where their crowns are. A crown that comes between the
  lens and the dancers is brushed out, card by card (`GHOST` in `src/render/blossom.ts`).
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
- The ground one stands on hides most of the world below it. `render/ledge.ts` finds the largest lid that lies wholly
  inside the turf of an isle, and whatever can only be seen through that is not drawn. What sprawls, the crown and the
  roots, is drawn cell by cell (`src/render/facets.ts`), because the box round a dome is mostly air. Shadow maps still
  get everything.
- `game/trail.ts` runs the slingshot, the bells, the rides, the leaf and the gate. `game/winds.ts` has the
  curves both riders and petals follow, `game/bombs.ts` the Cherry Bombs.

## Speed

Open the page with `?speed` and it says how fast it runs on that machine: pictures per second, the slowest one of
the last second, the time the script took, and what the graphics card spent on shadows, landscape and film. A flower
is shaped petal by petal in the script, so only one is bent open in each picture, and what merely breathes is scaled.

## Checks

`npx vitest run checks/cherry.spec.ts checks/orchardGate.spec.ts checks/openSky.spec.ts checks/hollows.spec.ts
checks/heartwood.spec.ts checks/bark.spec.ts checks/crown.spec.ts checks/timber.spec.ts checks/canopy.spec.ts
checks/wind.spec.ts checks/walls.spec.ts checks/bees.spec.ts checks/doors.spec.ts checks/terraces.spec.ts
checks/heights.spec.ts checks/stair.spec.ts checks/court.spec.ts checks/balance.spec.ts checks/tips.spec.ts
checks/mere.spec.ts`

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
- The court has a bot of its own (`checks/dancer.ts`). It plays from the last lantern to the end of the level, wins
  on three hearts with pebbles or with the shield, and goes on from every half-done save. Whoever just stands there
  loses exactly three hearts and wakes at the lantern. The gate opens for the whole waltz and for nothing else, a
  fall does not cost a phrase, and three searchers with 600,000 moves each found no way past the shut gate. Open, the
  same searchers find the carpet after 61,000 to 173,000 moves.
- On the page itself, played in real time, the king lands within 7 ms of the downbeat one hears, and still does when
  the band plays the last phrase faster.
- What the ground hides was left out and put back in 260 random views all over the level, inside the hall, the trunk
  and the crown as well, and the pictures compared. Four of them differ, by at most four pixels.
  `checks/ledge.spec.ts` traces the lines of sight.
- Every paint is compiled on the plain page before a release. A name that two shaders share only fails there: the
  Echo Tablet once came without its enamel.

Cost of a moving frame, triangles and draws: lookout 1.53M / 270, meadow 1.16M / 272, gate 1.53M / 350, in the hall
0.63 to 0.80M / 89 to 156, in the trunk 0.84 to 0.92M / 70 to 111, on the deck 0.98M / 273, up in the crown 0.65 to
1.52M / 153 to 335, on the terraces 0.59 to 0.93M / 142 to 238, on the king's court 0.75 to 1.40M / 211 to 344, in
the duel 0.87M / 265. Since the ground hides what is under it, that is 5 to 49 % fewer triangles than before wherever
one can see the sky. In software (SwiftShader, 640 × 360) a frame takes 606 to 632 ms on the first terrace instead of
678 to 818, 535 ms in the duel, 1.0 to 1.5 s where the blossom of the crown fills the picture, and nowhere noticeably
more than before. The page is ready to play 0.2 s later than with five sections and keeps 308 MB, 11 MB more. The
world is built once, so nothing that is asked for often may cost much: `boleAt` skips the roots where there are none,
and the baked light only measures walls near walls.

## What the chests hold

Every chest in the sky holds something that is good for something from then on (`cherry/game/gifts.ts`, models in
`cherry/render/gifts.ts`). None of it lets Vooo reach further than before, so no gate depends on it. The prize goes by
the flag of the chest itself: a save that opened one long ago has it too, and is told so once.

| Chest | Prize | What it does |
|---|---|---|
| The nook by the lamp isle | Treasure Bell | Rings near chests nobody has opened; Pip shows the way |
| Behind the petal fall | Magnet Blossom | Gems and hearts within 4.6 m come flying, never through a wall |
| The den of the glow-worm | Dew Flask | Catches him once when the last heart goes; any lit lantern refills it |
| The honey loft | Cherry Twins | A second pebble for the next best foe or bell, never for a dewdrop |
| The barrow | Storm Buckler | A bonk tosses every foe within 3.7 m |
| The cradle under the king's chair | Comet Scarf | A golden scarf that draws a tail of stars |
| Niche, western bough, highest isle, roost | Heart Petals | Four of them are a Heart Container, on every island |

Pip smells a Star Seed within 14.5 m without any of this. `checks/gifts.spec.ts` tries each prize, and
`checks/reveal.spec.ts` looks at every chest from all sides: the lens that shows the prize must stand in the open.

## What gems are for

Moss is a snail with a shop for a shell (`berry/game/stall.ts`, `berry/render/moss.ts`, page in `berry/ui/counter.ts`).
Since December 23 the same snail stands on every island and brings something new to each: pie, chart and the fern scarf
from Berry Island on, the leaf whistle and the ember scarf from the volcano on, and here the second sip, the rose and
the plum scarf. Up here it is met in five places, one in every part of the sky up to the bell house. A pie fills every heart (12),
the treasure chart writes closed chests and Star Seeds on the map (50), the leaf whistle flies from the map to any lit
lantern (80), a second sip lets the Dew Flask catch him twice (90), and four dyes change the scarf (25 each). All of it
together costs less than the 374 gems that lie about. What was bought is a flag in the journal; the purse is the gems
found minus the price of the flags, so nothing can be lost or spent twice. The last page still counts the gems found.

### Pitt’s petal rides

After the last dance, stand on solid ground and open the island map (M).
The three rides revisit the pond, eastern bough and court. A filled star means
the seed on that route has already been collected. Each ride changes the saved
lantern without refilling hearts. It requires neither a chart nor a whistle.
The whistle still serves the full network of lanterns during the story.

At the pond, follow the gold petals out to the bend of the cloud bridge.
On the eastern bough, beat the drum and glide around the bee ladder to the
orchard floor. At court, use the wind to reach the top of Pitt’s parasol.
All three seeds together add one permanent heart, independent of the king’s
heart and the four Heart Petals.

The Watcher and crane timers follow the simulation ticks. The bell caption
names the pitch playing now and shows how many bells have answered correctly.
For route checks run `npx vitest run checks/encore.spec.ts` from graphics.
For desktop and phone map captures and all three arrival angles run
`W=900 OUT=test-results/cherry node tools/cherry-review.mjs` with Playwright Chromium.
