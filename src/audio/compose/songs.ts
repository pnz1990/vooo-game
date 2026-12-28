// The ten melodica songs: one canonical definition each. The same note list drives the song
// tablet, the demonstration, every learning mode, button play, microphone validation, the song
// gate, and the orchestral score of its level (each level's themes are developed from its song).
//
// Written for a child on a standard 32-key melodica (F3 .. C6):
//  - white keys only, so no sharps or flats to find;
//  - 6 to 9 notes, mostly steps and small leaps (nothing wider than a sixth);
//  - kept between C4 and E5, the middle of the keyboard, where the right hand rests;
//  - simple rhythms (quarters, halves, a few eighths), at a calm tempo.
// And, like the best game songs, each one is a short cell with a strong rhythm of its own,
// usually stated twice and then answered, so it sticks after one hearing: a jig, a fire dance,
// a waltz, a clockwork scale, a drum call, a lullaby, a hero's call, a wave, a hymn in five.
// The white-key rule also gives each level its mode: a song that centres on D with no sharps
// is Dorian, one on E is Phrygian-flavoured minor, one on F with a B natural is Lydian.

export type ModeName = 'major' | 'minor' | 'dorian' | 'mixolydian' | 'lydian' | 'phrygian';

export interface SongNote {
  /** MIDI note number (60 = middle C, C4) */
  m: number;
  /** length in beats */
  b: number;
}

export interface MelodicaSong {
  id: string;
  /** the level this song belongs to (1..10) */
  level: number;
  name: string;
  /** what the song does, as the tablet tells it */
  purpose: string;
  /** the tablet's line of verse */
  verse: string;
  /** what the melody remembers: its island's story, as the Musical Journal tells it */
  memory: string;
  /** tonic pitch class (0 = C) and mode: the key of the level's score */
  tonic: number;
  mode: ModeName;
  /** beats per bar (6 = 6/8, counted in eighths) */
  meter: number;
  /** a comfortable tempo for learning, beats per minute */
  bpm: number;
  notes: SongNote[];
  /** opens a song gate before the guardian (levels with a boss) */
  gate: boolean;
}

const C4 = 60;
const D4 = 62;
const E4 = 64;
const F4 = 65;
const G4 = 67;
const A4 = 69;
const B4 = 71;
const C5 = 72;
const D5 = 74;
const E5 = 76;

export const SONGS: MelodicaSong[] = [
  {
    id: 'sprout',
    level: 1,
    name: 'Song of Sprouting',
    purpose: 'It wakes what Berry Island has forgotten. The seal before the guardian still listens for it.',
    verse: 'Three steps up to greet the sun, then turn for home.',
    memory: 'Every spring, Berry Island sang its seeds awake with this song. Jan, its Keeper, sang loudest of all, so even the smallest sprouts could hear.',
    tonic: 0,
    mode: 'major',
    meter: 6,
    bpm: 180,
    notes: [
      { m: E4, b: 2 },
      { m: G4, b: 1 },
      { m: C5, b: 3 },
      { m: E4, b: 2 },
      { m: G4, b: 1 },
      { m: C5, b: 3 },
      { m: D5, b: 3 },
      { m: B4, b: 3 },
      { m: C5, b: 6 },
    ],
    gate: true,
  },
  {
    id: 'ember',
    level: 2,
    name: 'Ember Call',
    purpose: "The volcano's own heartbeat. The fire runes on the guardian's door still keep its time.",
    verse: 'Knock twice on the mountain, climb, and fall back to the coals.',
    memory: 'The volcano used to breathe in time with this call: knock, knock, rumble. The Triplets ran its beat around the crater, so the fire never lost its rhythm.',
    tonic: 9,
    mode: 'minor',
    meter: 4,
    bpm: 120,
    notes: [
      { m: A4, b: 0.5 },
      { m: A4, b: 0.5 },
      { m: A4, b: 1 },
      { m: C5, b: 1 },
      { m: B4, b: 1 },
      { m: A4, b: 0.5 },
      { m: A4, b: 0.5 },
      { m: A4, b: 1 },
      { m: E5, b: 2 },
    ],
    gate: true,
  },
  {
    id: 'blossom',
    level: 3,
    name: 'Blossom Waltz',
    purpose: 'The dance of the cherry sky. The petals of the great gate open only for its steps.',
    verse: 'Up through the branches, dance down the bough, rest in the roots.',
    memory: 'Once a year, the whole sky danced this waltz beneath the blossoms, and King Pitt led the first dance, crown and all.',
    tonic: 7,
    mode: 'mixolydian',
    meter: 3,
    bpm: 132,
    notes: [
      { m: D5, b: 2 },
      { m: B4, b: 1 },
      { m: G4, b: 3 },
      { m: D5, b: 2 },
      { m: B4, b: 1 },
      { m: A4, b: 3 },
      { m: C5, b: 2 },
      { m: A4, b: 1 },
      { m: F4, b: 3 },
      { m: G4, b: 6 },
    ],
    gate: true,
  },
  {
    id: 'gears',
    level: 4,
    name: 'Gearwork March',
    purpose: "The factory's own march. The boiler gears before the foreman's door still turn to it.",
    verse: 'Tick, tick, turn the wheel; wind it up and let it go.',
    memory: 'Whistled at the start of every shift, so nobody forgot why the factory was built: to make good things for people. Bannamageddon kept time with his ladle.',
    tonic: 2,
    mode: 'dorian',
    meter: 2,
    bpm: 112,
    notes: [
      { m: D4, b: 0.5 },
      { m: E4, b: 0.5 },
      { m: F4, b: 0.5 },
      { m: G4, b: 0.5 },
      { m: A4, b: 1 },
      { m: F4, b: 1 },
      { m: A4, b: 0.5 },
      { m: G4, b: 0.5 },
      { m: F4, b: 0.5 },
      { m: E4, b: 0.5 },
      { m: D4, b: 2 },
    ],
    gate: true,
  },
  {
    id: 'vines',
    level: 5,
    name: 'Vine Drum',
    purpose: 'A drumbeat older than the temple. The vines draw back when they hear it.',
    verse: 'Beat on the hollow log, and the jungle answers low.',
    memory: "The jungle's oldest rhythm, felt more than heard. Grapezilla used to sleep to it, deep under the vines, while the whole jungle sang along.",
    tonic: 4,
    mode: 'phrygian',
    meter: 4,
    bpm: 100,
    notes: [
      { m: E4, b: 1.5 },
      { m: E4, b: 0.5 },
      { m: F4, b: 1 },
      { m: E4, b: 1 },
      { m: G4, b: 1.5 },
      { m: F4, b: 0.5 },
      { m: E4, b: 2 },
    ],
    gate: true,
  },
  {
    id: 'lantern',
    level: 6,
    name: 'Lantern Lullaby',
    purpose: "The crystals' lullaby. The sleeping lanterns before the throne still know it.",
    verse: 'Climb the stair of light, float a while, and come softly down.',
    memory: 'The crystals sang this lullaby in harmony, each one a different voice. Sir Floofalot kept the lanterns that kept their song alight.',
    tonic: 5,
    mode: 'lydian',
    meter: 3,
    bpm: 72,
    notes: [
      { m: F4, b: 1 },
      { m: C5, b: 2 },
      { m: B4, b: 1 },
      { m: A4, b: 2 },
      { m: G4, b: 1 },
      { m: A4, b: 2 },
      { m: F4, b: 3 },
    ],
    gate: true,
  },
  {
    id: 'summit',
    level: 7,
    name: 'Summit Song',
    purpose: 'Nothing to open: it is sung from the top, to every island at once.',
    verse: 'Call to the peaks, and the echo calls you higher.',
    memory: 'No one keeps the Summit Song. Travellers sing it from the top of the world to every island at once, so no one up there is ever truly alone.',
    tonic: 0,
    mode: 'major',
    meter: 4,
    bpm: 116,
    notes: [
      { m: G4, b: 1 },
      { m: C5, b: 1 },
      { m: D5, b: 1 },
      { m: E5, b: 3 },
      { m: D5, b: 1 },
      { m: C5, b: 1 },
      { m: D5, b: 4 },
    ],
    gate: false,
  },
  {
    id: 'tide',
    level: 8,
    name: 'Tide Song',
    purpose: "The song of the tides. The coral curtain before the sea king's hall still sways to it.",
    verse: 'The wave comes in, the wave goes out, the shell sings in between.',
    memory: 'King Neptune hummed this to the sea, and the tide came in and went out like breathing.',
    tonic: 9,
    mode: 'minor',
    meter: 4,
    bpm: 100,
    notes: [
      { m: E4, b: 1.5 },
      { m: A4, b: 1.5 },
      { m: C5, b: 1 },
      { m: B4, b: 1.5 },
      { m: A4, b: 1.5 },
      { m: E4, b: 1 },
      { m: G4, b: 2 },
      { m: A4, b: 2 },
    ],
    gate: true,
  },
  {
    id: 'deep',
    level: 9,
    name: 'Hymn of the Deep',
    purpose: 'The oldest song in the sea. The abyssal door wakes to it.',
    verse: 'Low and slow, as deep as the sea is old.',
    memory: 'Sung so far down that only the Great White remembers its shape. It was a promise: to guard the way to where all memories rest.',
    tonic: 2,
    mode: 'dorian',
    meter: 5,
    bpm: 80,
    notes: [
      { m: D4, b: 2 },
      { m: A4, b: 3 },
      { m: G4, b: 2 },
      { m: F4, b: 1 },
      { m: E4, b: 2 },
      { m: D4, b: 5 },
    ],
    gate: true,
  },
  {
    id: 'home',
    level: 10,
    name: 'Song of Homecoming',
    purpose: 'Every song you learned, remembered as one.',
    verse: 'From the first seed to the last star: the way home.',
    memory: 'Not written on any one island. It is made of all the others, and of one part nobody ever finished listening to.',
    tonic: 0,
    mode: 'major',
    meter: 4,
    bpm: 88,
    notes: [
      { m: G4, b: 1 },
      { m: E4, b: 1 },
      { m: C5, b: 2 },
      { m: B4, b: 1 },
      // the Hush's own song, falling and unfinished all game long, given its last note at last
      { m: A4, b: 1.5 },
      { m: G4, b: 0.5 },
      { m: F4, b: 1 },
      { m: E4, b: 1 },
      { m: D4, b: 2 },
      { m: C4, b: 4 },
    ],
    gate: false,
  },
];

/**
 * The Hush's song: five falling notes that stop one step short of home. Heard unfinished all
 * through the game (the title, every frightened guardian, the deep places, the tablets' visions);
 * in the Memory Rift it turns out to be the last phrase of the Song of Homecoming, and Vooo gives
 * it its final note.
 */
export const HUSH: SongNote[] = [
  { m: A4, b: 1.5 },
  { m: G4, b: 0.5 },
  { m: F4, b: 1 },
  { m: E4, b: 1 },
  { m: D4, b: 3 },
];
/** the same, as scale degrees above the tonic (0 = tonic), so any score can quote it in its own key */
export const HUSH_DEGREES: { d: number; b: number }[] = [
  { d: 5, b: 1.5 },
  { d: 4, b: 0.5 },
  { d: 3, b: 1 },
  { d: 2, b: 1 },
  { d: 1, b: 3 },
];
/** the note it was always missing */
export const HUSH_HOME = C4;

/** The Rain Song. Somebody in the caverns teaches it who has cried it many times. No tablet has it, and no level belongs to it. */
export const RAIN: MelodicaSong = {
  id: 'rain',
  level: 0,
  name: 'Rain Song',
  purpose: 'Wherever it is played, a cloud comes, and it rains.',
  verse: 'Drop by drop by drop it falls, and at the end there is a puddle.',
  memory: 'A small cloud sang it to itself, because nobody wanted to be rained on.',
  tonic: 0,
  mode: 'major',
  meter: 4,
  bpm: 104,
  notes: [
    { m: C5, b: 1 },
    { m: A4, b: 1 },
    { m: G4, b: 2 },
    { m: C5, b: 1 },
    { m: A4, b: 1 },
    { m: G4, b: 2 },
    { m: E4, b: 2 },
    { m: C4, b: 2 },
  ],
  gate: false,
};

/** The Echo Song. A yodeller in the Marshmallow Mountains teaches it. Whatever is hidden answers. */
export const ECHO: MelodicaSong = {
  id: 'echo',
  level: 0,
  name: 'Echo Song',
  purpose: 'Whoever is hidden cannot help but answer.',
  verse: 'I call to you, you call to me, and now I know where you must be.',
  memory: 'Somebody sang it to a mountain every morning, until the mountain sang first.',
  tonic: 0,
  mode: 'major',
  meter: 3,
  bpm: 132,
  notes: [
    { m: G4, b: 1 },
    { m: C5, b: 1 },
    { m: E5, b: 1 },
    { m: C5, b: 3 },
    { m: G4, b: 1 },
    { m: C5, b: 1 },
    { m: E5, b: 1 },
    { m: 79, b: 3 },
  ],
  gate: false,
};

/** By its name, wherever it is played. */
export function songOf(id: string): MelodicaSong | undefined {
  return id === 'rain' ? RAIN : id === 'echo' ? ECHO : SONGS.find((s) => s.id === id);
}

export function songFor(level: number): MelodicaSong | null {
  return SONGS.find((s) => s.level === level) ?? null;
}

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
/** 'C4', 'A♯3' */
export function noteName(m: number): string {
  return `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}
/** solfège-free, child-friendly letter only: 'C', 'A' */
export function letter(m: number): string {
  return NAMES[((m % 12) + 12) % 12];
}

/** The 32-key melodica: F3 (53) to C6 (84). */
export const MELODICA_LO = 53;
export const MELODICA_HI = 84;
