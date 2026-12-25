# Grape Jungle, level 5 in 3D

The first island without a road. One lake, one hill in the middle of it with a temple on top, and a jungle all round that
can be walked in any direction. The page lives in `grape/`. While it is being built the world map says so, and whoever
knows the address (`grape/`) can already walk about in it.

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
| | The temple, and who lives in it | on the hill | |
| | The Vine Drum | | |
| Side | The little bunch | the village | Mama Muscat has lost five children. They play hide-and-seek, and follow whoever finds them. |
| Side | What the walls say | three ruins | Three murals under dry vines. Old Sultana wants to know what is on them. |
| Side | The press | the Grape Terraces | Corky needs feet. Stomp in time with the drum. |
| Side | The bat's round | the Treetops | Zip flies ahead, through rings, down to the lake. |
| | Three Star Seeds, chests, Moss, an Echo Tablet | | |

## Described once

Everything that stands in the jungle is a *part* (`src/gameplay/parts.ts`): one object that knows its picture, its body,
what it does under his feet and in his hands, and what it looks like while it does it. The picture **is** the body:
`Matter` (`src/gameplay/matter.ts`) takes the drawn mesh, moving or not, and asks it for floor, walls and a clear line
for the lens. There is no second plan that could disagree with the picture.

What came out of this island for all the next ones is listed in `SHARED_ISLANDS.md`.
