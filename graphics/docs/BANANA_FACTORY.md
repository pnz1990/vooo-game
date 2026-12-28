# Banana Factory, level 4 in 3D

One colossal hall on the harbour, seen again and again from another side: from its gallery, its floor, its cellar,
its towers and its roof. The page lives in `banana/`, shares the cast, the lens film, the controls, the satchel, Moss
and the melodica with the other islands, and borrows its order of events from the 2D level (`src/sim/levels/level4.ts`).

## The picture

The concept painting is the title. The camera stands on the gallery over his shoulder (`stage/title.ts`) and sees what
the painter saw: tall windows on the left with the morning in them, the lattice of the overhead crane, two brass wheels
and the great belt that goes down, along and up again, the lift on the right, black wheels in the well below.
Everything in the picture can be walked to.

Outside there is a harbour, twenty metres down, with a ship in it that has waited for a cargo for a very long time.
The two halves are never drawn together unless one looks through a door (`render/foundry.ts`).

## The road

| | Section | What it asks of Vooo | The lock | |
|---|---|---|---|---|
| 1 | The High Docks | Stack containers with a crane into a stair. Turn two belts round with one pebble. Dodge what the cooper lets roll. | The great belt, two switches | playable |
| 2 | The Great Hall | Give the machine its three wheels back: run with five stamps, make floors change places, share one boiler between two vents, roll a wheel along under the roof. Then hang them on the gear board. | The freight lift goes down | playable |
| 3 | The Underworks | The Thorn Sword, and all that hangs on a rope | The fourth wheel | playable |
| 4 | The Sorting Tower | Be a parcel: wear the right label, unpack presents to stand on, ride a ring, a street of stamps and an endless chain of trays | The freight lift goes up, three valves | playable |
| 5 | The Rooftops | Cut the big clock loose, and from then on have day and night in his hand: warm air and guards by day, baskets, moonflowers and snoring by night. | The whistle, and the Gearwork March | playable |
| 6 | The Shipping Hall | Bannamageddon, who does not accept that the shift is over. Then four last parcels, each to its own door | Five cables | playable |

`available` and `released` in `game/journal.ts` say how many lanterns can be lit. A save from a later version is cut
back to that, and `Run.limit` keeps everything behind it asleep.

### The Great Hall

Everything hangs together, and nothing has to be done in a fixed order once the great belt runs.

- **The stamping line** (`game/press.ts`) beats the Gearwork March: left, right, and on. The belt runs against him.
  Whoever stands below a stamp is flat for a moment, and loses one heart.
- **The moving floors** (`game/scales.ts`): two targets, each swaps two neighbours. From 0-2-1 to 1-0-2 takes three
  shots and a ride. The first Star Seed of the hall lies in a hole that only shows when the first floor is up.
- **The vents** (`game/steam.ts`) share one boiler. Alone, one of them carries him 14.6 m up, and both together half as
  far. The parasol catches the steam, and a pebble turns a valve from far away. That is the whole riddle of the roof.
- **The big wheel** (`game/hoop.ts`) is pushed along under the roof, past two crates that swing, and takes the gutter.
- **The gear board** (`stage/wheels.ts`, `game/board.ts`): teeth that meet turn each other. Pegs and wheels are laid out
  so that three wheels have one solution, and it turns the lift down. With the fourth wheel there is another one, with
  one wheel more in the chain, and so the lift goes up.

### The Underworks

A lake of banana syrup lies under the hall, and the roots of the jungle next door have grown into it.

- **The thorn** (`game/roots.ts`): three bulbs that glow only for a few breaths. All three at once, and the roots let go
  of a sword. It hangs on the same button as the slingshot: whatever is within reach is cut, everything else is shot at
  (`berry/game/blade.ts`, `berry/actors/blade.ts`). Any island may use it, `Trail.cuts()` names what can be cut there.
- **The lake** (`game/tide.ts`): a winch lifts the big gate, and the lake runs out. On its ground lie three rafts, tied
  down, and a chest that is under syrup otherwise. One stroke through the rope of the gate, and the lake comes back,
  with every raft that is loose on top. Who stands down there when it rises is carried back to the bank.
- **The basket** (`game/cradle.ts`) hangs on one rope with a heavy vat. Cut what holds it, and it shoots up.
- **The gantry** (`game/swings.ts`): vats that swing across the way, tins that only a thorn opens (`game/tin.ts`), and
  two plates that come down when their ropes are cut, and swing. Three thick roots end up here, three strokes each.
- **The knot** then opens into a flower and lets down the fourth wheel. A drawbridge on two ropes makes a way back.
- **How it looks**: `stage/cellar.ts` (vaults, ribs, pipes), `stage/vines.ts` (stems, thickets), `render/syrup.ts` (the
  lake), `render/deep.ts` (all that moves). The lake lights the vault from below, in the shader of every wall
  (`src/render/field.ts`, `lake`), and `render/foundry.ts` draws only what can be seen: hall, cellar or shaft.

### The Sorting Tower

A shaft 32 metres square and 54 high behind the hall. The freight lift now goes up to a door high in the south wall
(`game/freight.ts`), and a bridge leads over. Inside, Vooo is a parcel, and one rule holds everywhere: **the label says
where he may go**. A banana goes west, a star east, a leaf south.

- **Stamps** (`game/stamps.ts`) put a label on whoever stands below them (`game/sorting.ts`, `label`). It hangs on his
  back. Some wait for him, some fall on the beat of the march, and some have feet (`game/stamper.ts`): they are the only
  foes of the island that one wants to be caught by. Water washes the label off, and without one there is one more door.
- **Tubes** (`game/tubes.ts`) read the label and take him along in glass. The lens flies behind him, inside.
- **Presents** (`game/parcels.ts`) hang on ropes, shut. One stroke through the ribbon, and all four sides fold out into
  a floor. Some swing, one bobs, and in one of them somebody has been waiting.
- **The ring** turns with the clock. Behind it lie three cages, and each flap knows one label. Two stamps on the way
  put the wrong one on him.
- **The stamping street** runs against him, with three gates that want a banana, a star and a leaf. The last label is
  the one that counts, and so the riddle is which stamp to stand under and which to run past.
- **Three valves** let the air back in: the star stamp wakes, the tubes with the leaf breathe, and the trays run
  (`game/trays.ts`), an endless chain from the letters at the bottom right up to the crown.
- **Whoever falls** falls softly, on eighty years of letters, and a tube with an arrow brings him back up.
- **How it looks**: `stage/mailroom.ts` (plaster over brick, pigeonholes, herringbone lofts, stained glass, the clock
  from inside), `render/tower.ts` and `actors/stamper.ts` (all that moves), `stage/labels.ts` (the three signs, also as
  shapes, so that nobody has to tell colours apart), `ui/shaft.ts` (its map, cut open like a doll's house).

### The Rooftops

The clock of the tower stopped eighty years ago, in the middle of a shift, and so nobody has ever gone home. Vooo cuts
the ropes that somebody tied round its pendulum. From then on one rule holds up here: **one blow on a time clock, and
the next shift begins** (`game/shift.ts`). Nearly everything is only good for one of the two.

- **By day** warm air comes out of the flues and carries the parasol (`game/breath.ts`), and the Patrol is awake.
- **By night** the cable lines run (`game/cable.ts`), the moonflowers in the house of glass open, and the guards sleep
  sitting up, with nightcaps. The banana on its mast turns with the wind (`game/vane.ts`): along the roof by day, out
  over the harbour by night, and so its back is a bridge that somebody has to turn first.
- **Three ropes hold the banana.** They can be cut in any order: one on the zinc, one with the pigeons (only warm air
  gets there), one under the dome of the house of glass (only the flowers get there).
- **Two lines run against each other** over the sea. Signals hold their arms down. A stroke or a pebble on the disc
  lifts them. In the middle one leaps from one line to the other, and from there onto the water tank, whose wheel
  opens the big flues.
- **The whistle** on the chimney has five voices and wants the Gearwork March. It blows the end of the shift, the glass
  in the ridge opens, and Vooo glides down through the whole hall to the big gate (`stage/gate.ts`).
- **Off the road**: the Post Pigeon in the dovecote (she looks for a heart when one is missing), and in the wagon of
  the night watch, which is only open by night, the Alarm Clock (it rings after a knock, and nobody dares to come near for a while).
- **How it looks**: nothing up here was made by a machine. `stage/kit.ts` has one set of paints and the tools (planks,
  logs, turned shapes, leaves, ropes with posts), `stage/zinc.ts` the roof itself, `stage/aloft.ts` what stands on it,
  `render/roofs.ts` all that moves, `render/aloft.ts` the things one can use, `ui/roofs.ts` the map.
- **Shared from here on**: `src/art/cloth.ts` (awnings, washing, pennants), `src/art/flock.ts` (birds far away, and
  pigeons that fly up), and the open sea of `src/render/lake.ts` (`OPEN`), the same water as on Berry Island.

### The thorn on the other islands

Vooo has the Thorn Sword with him wherever he goes. On Berry Island (by the lake behind the inn), on the volcano (beside
the lava lake) and in the Cherry Sky (on the first isle) stands a chest behind briars, which nobody can open the first
time round. `berry/game/roses.ts` is the rule for all three: thorns that keep everybody out, one stroke, and a rose in
the chest. Each rose lets the thorn reach further. With all three, a stroke at full hearts sends out a wave of petals
(`Blade.waves`). `berry/render/swordplay.ts` draws the sword, the petals and the briars on every island.

### How it is built

- **The plan** (`stage/plan.ts`) is the level: boxes, sloping ways and posts. Feet, shoulders, pebbles and the lens ask
  only the plan (`game/floor.ts`), and what is drawn is drawn over it. A bot in a check walks on exactly what one sees.
  Vaults (`vaultAt`), the trunks of the ropeway (`trunks`) and the drawers of the office are drawn from the plan.
- **Machines are rules without pictures** (`game/crane.ts`, `belts.ts`, `barrels.ts`, `lines.ts`, `hoist.ts`,
  `patrol.ts`; for the second section `mill.ts` and what it owns), and `render/machines.ts` and `render/mill.ts` draw them.
- **A belt gives its speed to whoever stands on it**, and he keeps it when he leaps. Against him it runs faster than
  anybody can hop, with a parasol or without, and with him a leap goes further than any other.
- **Light in the hall** comes from a coarse volume (`render/ochre.ts`) that knows for every point how much of the windows
  it sees and what the lamps give. The sun itself still throws real shadows through the windows. The beams in the air
  are one sum per window and pixel, not a march. At night every lamp is lit, and by day those of a machine that runs.
- **Steam, embers and smoke** (`render/steam.ts`) never leave their places. The shader moves them.
- **The Foreman's Cap** is a gift for every island: `berry/game/gifts.ts` (`ward`), drawn by `berry/render/boons.ts`.
  So are the Briar Bloom (the second stroke goes all the way round) and the Rubber Duck (the first fall costs nothing).

### The Shipping Hall

A round house with a dome of glass, behind the biggest gate of all. In the middle stands somebody who has been packing
for eighty years, because nobody ever told him to stop. He is not wicked. He is on duty.

- **The fight** (`game/banno.ts`): five cables, five ways of getting at his back, and never the same act twice. He
  drives into the wall. He throws his fists, and a shield sends them home. The belt in the floor turns, and parcels fall
  from the hatch. Then the lights go out, he looks for Vooo with two headlights, and parcels are something to hide
  behind. At last he is pulled up under the dome, and three grates let out the warm air that leads up onto his back.
  A cable that has been cut stays cut, however often one has to come back.
- **Afterwards** (`game/depot.ts`): the flour comes down, the painted mask falls off, and there is a face behind it.
  Four parcels go round on the belt. The picture on each is the picture over its door: one knock at the right moment.
  Then all five doors open, and everybody goes home with bread under his arm.
- **The gallery** can only be reached with the warm air. The Address Label lies up there (`berry/game/sling.ts`):
  pebbles reach foes from 32 m instead of 20. Only foes: a target is as far away as it was meant to be.
- **The lens** (`actors/chase.ts`) keeps both of them in the picture, climbs when there is a wall behind it, looks up
  when he hangs, and stays on the side of the room along the round wall.
- **How it looks**: `stage/depot.ts` (the plan), `stage/roundhouse.ts` (walls, floor, dome, inside and out),
  `stage/crests.ts` (the five signs), `render/depot.ts` (all that moves), `src/cast/keepers/banno.ts` (him: a banana along a
  spine, five strips of peel, two tracks), `src/cast/limbs.ts` (tubes that bend: his arms, the cables, King Pitt's
  arms), `ui/round.ts` (its map). `render/ochre.ts` gives it a light volume of its own and the beam of his headlights.

## How the older rooms are dressed

The quay, the great hall and the cellar follow the round hall: glazed tiles below, plaster above that has come off, and
bricks under it. `render/plaster.ts` paints it, `environment/decks.ts` and `walls.ts` lay floors, copings, gates and
arches, `ivy.ts` and `stage/green.ts` let things grow, and `amber.ts` hangs dried syrup in the cellar. Every post,
pillar and gear is round or bevelled. The shapes that hold one's feet (`stage/plan.ts`) did not change, apart from a few
flower pots against the walls. Syrup and lava are one liquid (`src/render/melt.ts`).

Under the roof of the hall a chain of bananas goes round for ever (`banana/render/bunches.ts`).

The crane house at the end of the yard is the first thing one sees outside, so it has a gate, shutters and the sign of
the house (`banana/stage/cranehouse.ts`). Every rest lamp is part of the baked light (`restLamps` in `stage/roofLamps.ts`),
and `checks/banana-lamps.spec.ts` makes sure that nobody is hurt while he looks round beside one.

The islands on the horizon (`coast` in `banana/stage/harbour.ts`) have cliffs, hills and groves of their own. Their hills
are noise on the map, not round the circle, so that all spokes meet at one height on the summit.

The bed of the lake (`banana/stage/lakebed.ts`) is only seen while the gate is up: a road with kerbs, a garden of sugar,
and what fell off the gantries. All of it stays below `tide.high`, off the road and out of the way of the rafts. Walls
that stand in the lake take `soaked` from `src/render/factory.ts`: icing down from the line where the syrup stops, a crust at
the foot, pools on the flat.

What the house hides is not drawn (`banana/render/ridge.ts`): from one side of the roof nothing of the other. Openings in
`render/foundry.ts` know from which side one can look in. `checks/banana-ridge.spec.ts` proves that nothing in view is
left out.

In the tower the glass tubes make way for the lens. Every hoop and horn is one instance with a state of its own (`Brasses` in `banana/stage/mailroom.ts`): it goes as a whole and comes back as a whole, and during a ride all of them stay.

## Light in the halls

The sun comes in through the north windows, falls on floors, brass and painted machines, and what they throw back is
worked out beforehand (`banana/light.bin`, made by `node tools/lattice.mjs banana` with all rooms shown at once). Run it
again when shapes or colours in the halls change; it takes some minutes. Lamps, fires and the syrup are its second layer.

What the lattice does not know is how much of the windows one sees: that stays with `hallVolume` in
`banana/render/ochre.ts`. Where there is a lattice, the light of the rooms (`ambientSky`, behind `BRICK` in
`src/render/field.ts`) is cooler and lower, the dust thinner and the beams paler, so that warmth only comes from
things that are lit. Without it (`?unlit`) the rooms keep the even light they had.

Lamps light up the air as well (`src/render/beams.ts`). There are so many of them here that `render/foundry.ts` gives them a
third of the smoke of the other islands, or one orange veil hangs over the cellar.

## Checks

- `checks/banana-depot.spec.ts` plays the whole last fight and the deliveries (`checks/packer.ts`), and
  `banana-depot-gates.spec.ts` tries to get in too early, out too soon, and onto the dome.
- `checks/banana-docks.spec.ts`, `banana-hall.spec.ts` and `banana-deep.spec.ts`: a bot plays the sections with the
  orders of a player. In the Underworks the camera of the game looks on (`checks/film.ts`) and must not lose him.
- `checks/banana-gates.spec.ts` and `banana-underworks.spec.ts`: somebody very stubborn, with every tool, does not get past a machine that sleeps.
- `checks/banana-tower.spec.ts` plays the Sorting Tower, and `banana-tower-gates.spec.ts` looks for ways round its valves and labels.
- `checks/banana-roofs.spec.ts` plays the rooftops by day and by night, and `banana-roofs-gates.spec.ts` looks for ways round the ropes, the shifts and the whistle.
- `checks/banana-lens.spec.ts`: the lens keeps Vooo in sight on the whole road, the harbour gives him back, and a save
  remembers every switch.
- `checks/banana-walls.spec.ts`: the lens stays out of vaults and cupboards from many places and sides, the great gate
  stops him at its leaves, a trunk is walked round, and the landing below the clock is free.
- `checks/banana-solid.spec.ts`: every measured body is a real one, no gem is walled in, and one can stand before
  everything there is to use. `docs/SHARED_ISLANDS.md` says how the bodies in `stage/drawn.ts` are made.
- `checks/banana-whole.spec.ts` plays the factory from the first step to the last parcel in one run, with nothing handed
  to the player, and comes back from the save after every step. `LOG=1` prints the journey. The steps live in
  `foreman`, `miller`, `diver`, `sorter`, `roofer` and `packer`, and the checks of the sections use the same ones.
- `checks/banana-advice.spec.ts`: whoever wanders off hears from Pip how to get back.

## Changes since it was finished

- The Grip Soles lie where one has already slipped: oil is spilt on the way there (`stage/spills.ts`, rules in
  `src/gameplay/slick.ts`), so that one knows what they are good for.
- The chest in the briars has a cage all round and above. `checks/finds.spec.ts` tries every way in, on foot and in the air.
- Where a glass tube passes a loft of the mail room the loft has a hole with a brass edge (`openings` in
  `stage/mailroom.ts`, cut by `src/art/cutout.ts`).
