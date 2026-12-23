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
| 2 | The Great Hall | Give the machine its wheels back | The freight lift goes down | next |
| 3 | The Underworks | The Thorn Sword, and all that hangs on a rope | The fourth wheel | planned |
| 4 | The Sorting Tower | Be a parcel | The freight lift goes up | planned |
| 5 | The Rooftops | Chimneys, cables, and a clock that has stopped | The whistle | planned |
| 6 | The Shipping Hall | Bannamageddon | The Gearwork March | planned |

`available` and `released` in `game/journal.ts` say how many lanterns can be lit. A save from a later version is cut
back to that, and `Run.limit` keeps everything behind it asleep.

## How it is made

- **The plan** (`stage/plan.ts`) is the level: boxes, sloping ways and posts. Feet, shoulders, pebbles and the lens ask
  only the plan (`game/floor.ts`), and what is drawn is drawn over it. A bot in a check walks on exactly what one sees.
- **Machines are rules without pictures** (`game/crane.ts`, `belts.ts`, `barrels.ts`, `lines.ts`, `hoist.ts`,
  `patrol.ts`), and `render/machines.ts` draws them.
- **A belt gives its speed to whoever stands on it**, and he keeps it when he leaps. Against him it runs faster than
  anybody can hop, with a parasol or without, and with him a leap goes further than any other.
- **Light in the hall** comes from a coarse volume (`render/ochre.ts`) that knows for every point how much of the windows
  it sees and what the lamps give. The sun itself still throws real shadows through the windows. The beams in the air
  are one sum per window and pixel, not a march. At night every lamp is lit, and by day those of a machine that runs.
- **Steam, embers and smoke** (`render/steam.ts`) never leave their places. The shader moves them.

## Checks

- `checks/banana-docks.spec.ts`: a bot plays the section with the orders of a player, both ways round.
- `checks/banana-gates.spec.ts`: somebody very stubborn, with every tool, does not get past a machine that sleeps.
- `checks/banana-lens.spec.ts`: the lens keeps Vooo in sight on the whole road, the harbour gives him back, and a save
  remembers every switch.
