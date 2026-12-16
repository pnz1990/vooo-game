# Vooo's Adventure: The World That Forgot Its Song

> Music is memory. Every world has a song. Every song holds a story.
> "You don't have to play perfectly. You just have to listen."

This is the narrative layer of the game. Gameplay, levels, enemies, bosses, items, puzzles and
controls are untouched by it: the story is told through dialogue, music, the melodica panel and
a few purely visual or audio reactions.

## The myth

- **The First Song.** The sound of the world beginning. It connects the islands; each island grew
  its own melody from it.
- **The Keepers.** Each guardian was the Keeper of their island's song.
- **The Hush.** Everything the world forgot (sad things, lonely things, mistakes, promises nobody
  kept) sank into the Memory Rift. It became the Hush. When it rose, the islands forgot their songs
  and the Keepers forgot themselves. The Hush is **not evil**: it is a song nobody finished
  listening to. It has a voice: five falling notes (A G F E D) that never reach home (C).
- **The Listeners.** Those who keep songs alive by listening. Grandmother Bramble was one.

## Characters

| Who | What they are | Arc |
|---|---|---|
| **Vooo** | A small adventurer from Berry Island | Learns the melodica island by island; ends by composing ("there are still more to make") |
| **Grandmother Bramble** | The old tree of Berry Island, a Listener | Stopped playing when the songs began to hurt. In the ending she plays again |
| **Pip** | An Echo, born from the First Song's first notes; hears memories | Tiny random chirps at first, then hums learned songs, then harmonises with Vooo |
| **The Keepers** | The guardians | Frightened, not wicked. Each fight is unchanged; afterwards they remember and their song returns whole |

## The melodica

Grandmother Bramble's **blue 32-key melodica** (F3 to C6: 19 white keys, 13 black), matching Theo's
real instrument. It is the same everywhere: the chest item, the inventory slot on the map, the HUD
button, the panel header, and in Vooo's hands while he plays. It remembers songs even when the
world forgets them. A real melodica through the microphone is always optional.

## The ten worlds

| # | World | Song | Story beat |
|---|---|---|---|
| 1 | Berry Island | Song of Sprouting | Jan forgot that his strength was meant to protect smaller things |
| 2 | Strawblaze Volcano | Ember Call | The Triplets fear that if they slow down they will disappear |
| 3 | Cherry Sky | Blossom Waltz | King Pitt lost his crown, and thought his name went with it; the celebrations are forgotten |
| 4 | Banana Factory | Gearwork March | The factory forgot it makes things *for people* |
| 5 | Grape Jungle | Vine Drum | Grapezilla remembers a distant rhythm: the temple's heartbeat |
| 6 | Cotton Candy Caverns | Lantern Lullaby | The crystals' harmonies broke; Sir Floofalot guards a place he no longer remembers |
| 7 | Marshmallow Mountains | Summit Song | No Keeper. From the summit Pip hears the Hush flowing down into the sea |
| 8 | Bubble Bottom Bay | Tide Song | King Neptune forgot how to call the tide, and is ashamed of the flood |
| 9 | Challenger Deep | Hymn of the Deep | The Hush is strongest. The Great White guards without knowing why |
| 10 | Memory Rift | Song of Homecoming | The truth: every song, and the one nobody finished |

## How it is told

- **Echo Tablets** (once per island, the first time): the island goes quiet; a vision of the
  island as it was (its landscape, warm and bright) with the song's memory; the Hush's five notes,
  and the picture greys; Pip's line about the tune; then the tablet plays its song and the four
  learning modes follow. Any key or tap skips. The song goes into the Musical Journal.
- **Memory seals** (the song gates): one light per note climbs the stone as it is played, in the
  colour of its key; the last note opens it. Never during a boss fight.
- **The Musical Journal** (pause menu, or the melodica's button): each song's world, name, notes,
  memory and progress stars.
- **Restored themes:** when a guardian is defeated, their island's song plays whole, tender and
  complete (a new 'restored' score per world), instead of the battle music.
- **The Hush motif** drifts through the title theme, the guardian battles, the Grape Jungle,
  the Caverns and Challenger Deep, always unfinished; the visions end on it; Pip comments on it.
- **Environmental reactions:** playing a learned song (or finishing a lesson) sends notes and
  sparkles up in the island's colour, and the Echo Tablet flares. Visual and audio only.
- **Pip's voice:** a soft whistle. At checkpoints, chirps before Vooo knows any song, then the
  opening of a learned one. In lessons Pip sings along an octave up after two songs, in harmony
  after five.

## The finale and the ending

1. The Memory Rift keeps its walk through the journey's memories (First Meadow, Quiet Factory,
   Shore of Light). No boss.
2. At its end, the Hush hums its five falling notes. The player plays them back on the melodica,
   then the note they never reached (C), guided step by step; **Just listen** or Esc plays it for
   you.
3. The Song of Homecoming: the head of every island's song in turn, Pip harmonising, then the
   Homecoming melody, whose last phrase is the Hush's motif, resolved.
4. Home on Berry Island (the closing painting): Bramble tells why she stopped playing, plays,
   Vooo joins, and the orchestra plays the finale: the title theme, every island's song and the
   Hush resolved. The closing conversation is the one from the brief; the closing lines end on
   "You don't have to play perfectly. You just have to listen." and "Thank you for playing."

Every scene is short and skippable; replays and tape runs go straight to the closing lines.

## Where it lives

- `src/game/story.ts`: all dialogue, Pip's vision lines, the finale and ending scenes, the
  closing lines.
- `src/audio/compose/songs.ts`: the ten songs with their purpose and memory; the Hush motif.
- `src/audio/compose/scores.ts`: the Hush in the scores, `restoredScore`, the finale.
- `src/music/melodica/panel.ts`: the tablet vision, gate progress, the journal, free-play
  recognition, Pip's echo, the Shore of Light and Homecoming.
- `src/render/art/music-art.ts`: the blue 32-key melodica (item and held).
