# Banana Factory, level 4 in 3D

One colossal hall on the harbour, seen again and again from another side: from its gallery, its floor, its cellar,
its towers and its roof. The page lives in `banana/`, shares the cast, the lens film, the controls, the satchel, Moss
and the melodica with the other islands, and borrows its order of events from the 2D level (`src/sim/levels/level4.ts`).

## The picture

The concept painting is the title. The camera stands a step behind the west wall (`stage/title.ts`) and sees what the
painter saw: tall windows on the left with the morning in them, the lattice of the overhead crane, two brass wheels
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
| 4 | The Sorting Tower | Be a parcel | The freight lift goes up | planned |
| 5 | The Rooftops | Chimneys, cables, and a clock that has stopped | The whistle | planned |
| 6 | The Shipping Hall | Bannamageddon | The Gearwork March | planned |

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

### The thorn on the other islands

Vooo has the Thorn Sword with him wherever he goes. On Berry Island (by the lake behind the inn), on the volcano (beside
the lava lake) and in the Cherry Sky (on the first isle) stands a chest behind briars, which nobody can open the first
time round. `berry/game/roses.ts` is the rule for all three: thorns that keep everybody out, one stroke, and a rose in
the chest. Each rose lets the thorn reach further. With all three, a stroke at full hearts sends out a wave of petals
(`Blade.waves`). `berry/render/swordplay.ts` draws the sword, the petals and the briars on every island.

### How it is built

- **The plan** (`stage/plan.ts`) is the level: boxes, sloping ways and posts. Feet, shoulders, pebbles and the lens ask
  only the plan (`game/floor.ts`), and what is drawn is drawn over it. A bot in a check walks on exactly what one sees.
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

## Checks

- `checks/banana-docks.spec.ts`, `banana-hall.spec.ts` and `banana-deep.spec.ts`: a bot plays the sections with the
  orders of a player. In the Underworks the camera of the game looks on (`checks/film.ts`) and must not lose him.
- `checks/banana-gates.spec.ts` and `banana-underworks.spec.ts`: somebody very stubborn, with every tool, does not get past a machine that sleeps.
- `checks/banana-lens.spec.ts`: the lens keeps Vooo in sight on the whole road, the harbour gives him back, and a save
  remembers every switch.
