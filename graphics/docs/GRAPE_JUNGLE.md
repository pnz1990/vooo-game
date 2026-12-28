# Grape Jungle, level 5 in 3D

The first island without a road. One lake, one hill in the middle of it with a temple on top, and a jungle all round that
can be walked in any direction. The page lives in `grape/`. It is complete, and
the world map lands there once the Banana Factory has its song back.

## The secret

**The hill is Grapezilla.** She lies in the lake, asleep, with her head on the north bank and her tail in the
south-west, and a thousand years ago somebody built a temple on her back. Nobody is told. But everybody can find out:

- The chart shows her outline: a body, a neck, a head, a tail. It is only never called that.
- The two caves in the Nodding Rock breathe, in and out. The wind is warm, and smells of grapes.
- The Stone Serpent, the row of plates across the lake, is a tail.
- The floor of the temple is warm, and there is a slow beat in it.
- Three murals show it, one after the other, to whoever burns the vines off them.
- The three raisins who know everything tell it wrong.

What everybody is afraid of is a shadow with teeth that roars in the temple. It is thrown by somebody no higher than
Vooo's knee: **Zilly**, her child, who has made himself big so that nobody would step on his mother.
"Where is your mother?" "You are standing on her."

The Vine Drum was her heartbeat, and the Hush has made her forget it. When Vooo plays it, the hill gets up. She walks,
still dreaming, with the temple and with Vooo on her back, high over the crowns of the jungle, straight towards the
village. The guardian is not fought. She is climbed, and woken.

## What there is to do

The main errand is written first in the book, everything else in any order.

| | Errand | Where | What it asks |
|---|---|---|---|
| Main | **Four flames for the temple gate** | all round the lake | in any order |
| | The Flame of Water | west, Lantern Falls | Carry an ember up beside a waterfall. Water puts it out: leaves, spray and stepping stones have a beat. |
| | The Flame of Breath | north, the Nodding Rock | A wind that comes and goes. It carries him under the parasol, and blows out what he carries, unless a stone stands in between. |
| | The Flame of Stone | east, the Turning Court | Three stone rings with a groove in them. Two rings turn at a time. When the groove runs through, the fire finds its own way. |
| | The Flame of Leaves | north-east, the Treetops | Rope bridges, hollow logs and swinging vines, twenty metres up. A pebble that is shot through a fire burns. |
| | After two of them: **the Wind Boots** | the little shrine by the gate | A third jump. Everything high up on the island is in reach from then on. |
| | The temple, and who lives in it | on the hill | Flowers that only open in the dark: he stands before the fire, and his shadow wakes them. A stair down, and a shadow that roars. |
| | The Vine Drum | under the temple | Its song is on the Echo Tablet in the village. |
| | **She walks** | on her back, over the crowns | Five knots in her dream. Take the loose end and walk away with it, round what it is wound round, while she sways. |
| Side | The little bunch | the village | Mama Muscat has lost five children. They play hide-and-seek, and follow whoever finds them. |
| Side | What the walls say | three ruins | Three murals under dry vines. Old Sultana wants to know what is on them. A Star Seed. |
| Side | The press | the Grape Terraces | Corky needs feet. Land in time with the old drum, twelve times. A scarf nobody can buy. |
| Side | The bat's round | the Treetops | Zip flies ahead, once round the temple, through twelve rings under the parasol. A Star Seed. |
| | Three Star Seeds, chests, Moss, an Echo Tablet | | |

## Its light and its rock

`grape/light.bin` holds what the island throws back of the sun, and of whatever burns (`src/render/lattice.ts`). After
changing the lie of the land, what stands on it or its colours: `node tools/lattice.mjs grape`. How much of it counts is
said in `corners()` in `grape/render/jungle.ts`: less inside the hill, or the fire would fill up the great shadow on the
wall, and none while she walks, for it was worked out from how everything lies there at the beginning.

The walls of the valley, the hill as long as it sleeps and the cave in it are all the same rock: the great planes of
`src/render/flowstone.ts`, split once more from near (`split` in `grape/render/paints.ts`). It is slate in the shade and
warm in the sun, never violet: the crowns and the air are, and everything ran together when the rock was too.

## Described once

Everything that stands in the jungle is a *part* (`src/gameplay/parts.ts`): one object that knows its picture, its body,
what it does under his feet and in his hands, and what it looks like while it does it. The picture **is** the body:
`Matter` (`src/gameplay/matter.ts`) takes the drawn mesh, moving or not, and asks it for floor, walls and a clear line
for the lens. There is no second plan that could disagree with the picture.

The whole island is just under 4000 lines, a quarter of what the Banana Factory needed. What came out of it for all the next
ones is listed in `SHARED_ISLANDS.md`, under "The cheapest way to a new island".
