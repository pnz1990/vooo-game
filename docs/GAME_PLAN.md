# VOOO: the game plan

The plan the whole game is built to, written after the December 2026 playtest. `goal.txt` is the
brief, `docs/DESIGN.md` the systems reference, `docs/POLISH.md` the evidence checklist. This file
decides *what the player experiences, in what order, and why*: story, items, puzzles, difficulty.

Inspiration: the dungeons and temples of Ocarina of Time, for the *kinds* of puzzle and the
feeling of a temple that slowly opens up. Only mechanics and ideas are borrowed: every name,
character, place, picture and tune in Vooo is our own.

## Pillars

1. **Every level is a place with a purpose.** You go there for a reason the story gives you, the
   level has one big idea (its puzzle theme), and it ends with a guardian who is a character.
2. **Teach, test, twist.** Each mechanic is shown safely, then asked for, then combined.
3. **Kind but not easy.** An 8-year-old can finish it: generous checkpoints, hearts that grow,
   signs and a companion who hints. Later levels ask for more: tighter timing, more enemies,
   bosses that read the player.
4. **Never boring, never unfair.** No long empty corridors; no pixel-perfect jumps; anything that
   needs a later item says so (a sign and a hint).

## The story

*The World That Forgot Its Song.* The full narrative bible is **docs/STORY.md**; in short:

**The world.** The islands are held together by the **First Song**, the sound of the world
beginning. Every island grew its own melody from it, and each guardian was its **Keeper**.

**What goes wrong.** Everything the world forgot (sad things, lonely things, mistakes, promises
nobody kept) sank into the Memory Rift and became the **Hush**. It is not evil: it is a song
nobody finished listening to. One night it rose; wherever it passed, the islands forgot their
songs and the Keepers forgot themselves, and became frightened.

**Vooo** carries Grandmother Bramble's **blue 32-key melodica** (she was a Listener, and stopped
playing long ago), which remembers songs even when the world forgets them. **Pip** is an Echo,
born from the First Song's first notes, who hears memories and finds its voice as Vooo learns.

**The quest.** On each island an **Echo Tablet** shows how the island once looked and teaches its
song; a **memory seal** before the guardian opens only to that song. Each guardian fight is
unchanged; when it ends the Keeper remembers, and their song returns whole. The Hush's five falling
notes follow the journey, never finished, until on the Shore of Light Vooo plays them, and the
note they never reached. Home on Berry Island, Bramble plays again.

**How the story is told.** Short lines, never walls of text, always skippable: the speech panel,
Echo Tablet visions, the Musical Journal, Pip's voice, and the music itself.

## Vooo's equipment, in the order he finds it

| # | Found | Item | What it does (it must matter) |
|---|---|---|---|
| 1 | L1, from Bramble at the start | **Pip** (companion) | glows near secrets, hints at puzzles |
| 2 | L1, in the Great Tree | **Acorn Shield** | held in front while walking or standing: blocks shots, sparks and falling embers; some boss attacks are only survivable behind it |
| 3 | L3, mid level | **Slingshot** | hits switches, bells and eyes at range (auto-aim) |
| 4 | L4, before the boss | **Thorn Sword** | Action next to something: a swing that cuts webs, ropes, vines and thornbrush, breaks crates and hits enemies; the Action button swings when something is close and fires the slingshot when it is far |
| 5 | L5, before the boss | **Wind Boots** | triple jump |
| 6 | L7, at the summit | **Protection Bubble** | absorbs one hit |

Older levels hide spots for later items (marked by a sign), so revisits pay off.

## Each level: its place in the story, its temple idea, its guardian

Temple ideas are listed with the kind of Ocarina of Time puzzle they borrow from.

| # | World | Story beat | Temple idea (inspired by) | Guardian and how the fight is different |
|---|---|---|---|---|
| 1 | Berry Island | Bramble wakes Vooo; the Hush is in her roots | **Burn the webs** (the great tree's dungeon): carry a lit ember from a brazier to burn the webs that block the way into the Great Tree; a web floor to drop through. The shield inside. | **Jan**: charges and slams. Teaches: dodge, then bop. 3 hits |
| 2 | Strawblaze Volcano | the volcano's fire has gone wild | **Bomb flowers and blocks** (the cavern of fire): heavy stones pushed onto switches that stay pressed; cracked walls broken by rolling boulders | **The Triplets**: three runners in a formation that changes; the shield blocks their spat seeds; hit the one that glows |
| 3 | Cherry Sky | the king lost his crown and his nerve | **Eye switches** (the great tree's climb): the slingshot hits eye targets that open doors and lower ladders, against a timer | **Cherry King Pitt**: flies out of reach; shoot his crown with the slingshot to drop him, then bop |
| 4 | Banana Factory | the factory runs with no one at the wheel | **Levels and weights** (the water temple's levels): levers that raise and lower the freight floors; crates pushed onto plates | **Bannamageddon**: a shield up front; the sword cuts its fuel cables while it charges past |
| 5 | Grape Jungle | the temple has sealed itself | **Four flames** (the forest temple): light four braziers across the temple to open the guardian's door; twisting rooms; vine ropes cut with the sword | **Grapezilla**: climbs the temple walls; triple jump to its head; it splits into smaller bunches when hit |
| 6 | Cotton Candy Caverns | the crystals have stopped singing | **Silver notes and sliding blocks** (the ice cavern): collect the scattered notes to open a door; push sugar blocks that slide until they hit something | **Sir Floofalot**: vanishes into floss fog; Pip glows where he will appear; his sticky orbs can be cut |
| 7 | Marshmallow Mountains | no guardian: a lone climb | **The trail** (the fire mountain's trail): rolling boulders down switchbacks; the cable car; **the hen**: an easter egg, a round hen you carry and glide with | **Summit trial**: an avalanche chase, then the Bubble |
| 8 | Bubble Bottom Bay | the sea king floods his own palace | **Carry the weight** (the fish's belly, the water temple): carry a heavy shell or crab onto a switch; change the water level with valves | **King Neptune Sponge**: soaks up the water and grows; drain the arena with valves, then bop the crown |
| 9 | Challenger Deep | the Hush is down here | **True sight** (the shadow temple): a lantern bloom that reveals hidden walkways and false walls for a few seconds; Pip lights the way | **The Shark**: hunts by light; lure it into the vents with a lantern bloom |
| 10 | The Memory Rift | the Hush, remembered | **Memories** (the temple of time): walk through scenes of every world; the guardians appear as friends | no fight: the ending |

## Difficulty curve

Measured, so it can be tested, not just felt. Per level:

| | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Enemy speed (x level 1) | 1.0 | 1.1 | 1.15 | 1.2 | 1.3 | 1.35 | 1.4 | 1.4 | 1.5 |
| Boss hits to win | 3 | 4 | 4 | 5 | 5 | 6 | - | 6 | 7 |
| Boss attacks at once (max) | 1 | 2 | 2 | 2 | 3 | 3 | - | 3 | 3 |
| Longest stretch between checkpoints (screens) | 4 | 5 | 5 | 6 | 6 | 7 | 7 | 7 | 8 |

Still fair for an 8-year-old: hearts grow with every guardian (3 to 11), checkpoints refill them,
a lost life costs only one heart and the last safe ground, and every boss telegraphs its attacks.

## Pace

- No straight, featureless run longer than about two screens (2000 units): something to jump,
  collect, avoid or look at at least every screen. A test measures it.
- Rhythm per region: a short breather, a challenge, a reward, a checkpoint.

## Order of work

Each step is built, tested (unit, tapes, e2e), pushed and live before the next.

1. Fix what feels broken: unreachable platforms (done: tests/unit/reach.test.ts checks every
   prize), long empty corridors (done: squeezed with b.squeeze, tests/unit/pace.test.ts), cavern
   frame rate (done: the rock shader only works out what can show at each depth, about 40%
   faster cave frames, pixel-identical).
2. Story and dialogue system (done): speech panel with portraits (src/game/dialogue.ts), the
   script (src/game/story.ts), Pip flying with Vooo and leaning toward secrets, guardian lines
   before and after each fight, intro and outro beats for every level, each scene once per save.
3. Acorn Shield (done: level 1, with the Pea Pods it answers) and Thorn Sword (done: level 4,
   Action swings when something is close and fires the slingshot when it is far; it pops any
   enemy, knocks shots out of the air and cuts thorn tangles. A briar cage, a heart chest walled
   in by tangles under a stone lid, waits beside the path in every level from 4 on).
   Note: tapes are recorded from a fresh adventure with no items, so a level's main path may
   only need an item found earlier *in that same level*; later uses go on optional paths.
4. Temple puzzles, level by level: carried embers and webs (1, done: a brazier at the foot of
   the Hollow Hill, webs across its cave and the passage inside; src/sim/temple.ts), pushed stones
   on switches (2, done: the cinder cellar's seal is a heavy plate only the stone in its groove
   presses), eye switches (3, done: stone eyes woken by a pebble hold a door open for a few
   seconds, with a ticking countdown; the Watcher's Door has one eye, the Twin Eyes door two that
   must both be awake at once), levers and plates (4, done: the basement's third fuse is a heavy
   socket only the freight crate pushed along its rails presses), cold torches (5, done: three
   torches in the Sunken Temple seal the Sanctum and are lit by carrying an ember from a brazier),
   a sliding block and silver notes (6, done: on the Glass Floor a crystal block glides on from
   one shove until stopped; Vooo must get past it and send it back onto a stiff plate behind
   him. In the Hall of Echoes five silver notes are one song; once the first
   rings, each next one must follow within 8 seconds or the song fades and all come back, and the
   fifth, with the block's plate, opens the Throne Door), the trail and the hen (7, the hen done: a round hen on a crag by
   the cable car glides Vooo out to a heart chest no jump reaches; src/sim/hen.ts), carried weights
   and valves (8, done: the Deep Seal, a plate up on the lighthouse rock too stiff for Vooo
   alone, holds the Sunken Gate shut; the iron anchor that presses it waits on the seabed below,
   and with it in his arms no stroke or leap lifts him. Only the vent beside the rock carries him
   back up, once its valve is turned), true sight (9, done: the Lightless Maze in the Midnight
   Caves, rocks no eye can see standing from the floor and hanging from the roof by turns, and a
   wall that is not there at all; the Truth Pearl in its clam at the cave door lends sight for 16
   seconds, ticking at the end). Tests: tests/unit/temple.test.ts, tests/unit/hen.test.ts.
5. Distinct guardians and the difficulty curve (done for the first four, tests/unit/guardians.test.ts):
   hits climb 3, 4, 4, 5, 6, 6, 6, 7 through the adventure; the Triplets spit seed volleys the
   Acorn Shield turns back into them; the Cherry King's crown turns bops until a pebble knocks it
   off; Bannamageddon's peel turns bops until the Thorn Sword splits it. Pip says how before each
   fight, and a hint shows the first time a bop glances off.
   Done for the last four as well: Grapezilla climbs the temple wall when hit and spits grapes
   from it until he tires and falls, dizzy; Sir Floofalot's helmet turns bops, but he vanishes into
   the floss fog and drops where Vooo stood (his shadow gathers there first), landing dizzy with his
   visor up; King Neptune Sponge is soaked through and bops sink in until Vooo turns one of the two
   drain valves on the seabed and wrings him thin; the Abyssal Shark's hide turns bops unless it
   has rammed the trench wall and is reeling.
6. A full play-through of all ten levels by the bot, then the polish pass on everything new.
