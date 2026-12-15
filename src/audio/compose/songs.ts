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
    purpose: 'Wakes the sleeping roots that bar the way to the guardian.',
    verse: 'Three steps up to greet the sun, then turn for home.',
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
    purpose: 'Rouses the old fire runes on the guardian’s door.',
    verse: 'Knock twice on the mountain, climb, and fall back to the coals.',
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
    purpose: 'Opens the petals of the great cherry gate.',
    verse: 'Up through the branches, dance down the bough, rest in the roots.',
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
    purpose: 'Sets the boiler gears turning that lift the foreman’s door.',
    verse: 'Tick, tick, turn the wheel; wind it up and let it go.',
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
    purpose: 'Calls the vines to draw back from the grape throne.',
    verse: 'Beat on the hollow log, and the jungle answers low.',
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
    purpose: 'Lights the sleeping lanterns that guard the caverns’ heart.',
    verse: 'Climb the stair of light, float a while, and come softly down.',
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
    purpose: 'Sung on the mountaintop, it lifts every heart that hears it.',
    verse: 'Call to the peaks, and the echo calls you higher.',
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
    purpose: 'Parts the coral curtain before the sea king’s hall.',
    verse: 'The wave comes in, the wave goes out, the shell sings in between.',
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
    purpose: 'Wakes the ancient light that opens the abyssal door.',
    verse: 'Low and slow, as deep as the sea is old.',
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
    purpose: 'Every song you learned, remembered in one.',
    verse: 'From the first seed to the last star: the way home.',
    tonic: 0,
    mode: 'major',
    meter: 4,
    bpm: 88,
    notes: [
      { m: G4, b: 1 },
      { m: E4, b: 1 },
      { m: C5, b: 2 },
      { m: B4, b: 1 },
      { m: A4, b: 1 },
      { m: G4, b: 2 },
      { m: F4, b: 1 },
      { m: E4, b: 1 },
      { m: D4, b: 1 },
      { m: C4, b: 5 },
    ],
    gate: false,
  },
];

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
