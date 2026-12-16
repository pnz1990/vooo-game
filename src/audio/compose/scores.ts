// Every level's score: its song (from songs.ts) developed by the composer. Like the places of
// the great adventure games, each world is its own GENRE, not the same piece in a new costume:
// its own metre, tempo, groove, accompaniment, form and solo voices. Real orchestral and folk
// instruments carry the tunes (flute, fiddle, oboe, clarinet, cello, horn, guitar, harp).
//
//  1 Berry Island       6/8 jig, C major, quick: flute and fiddle over strummed guitar,
//                       frame drum and tambourine.
//  2 Strawblaze Volcano 4/4 fire dance, A minor, fast: a 3+3+2 bass, barking trombones, taiko;
//                       the English horn, then trumpets.
//  3 Cherry Sky         3/4 Viennese waltz, G Mixolydian: sweeping violins, flute, harp.
//  4 Banana Factory     2/4 comic scherzo, D Dorian: staccato bassoon and clarinet, pizzicato
//                       oom-pah, woodblock clockwork.
//  5 Grape Jungle       4/4, E Phrygian: hand drums three against four, marimba, pan flute,
//                       solo cello, horns in the canopy.
//  6 Cotton Candy Cav.  3/4 lullaby, F Lydian, slow: rolled harp, solo violin, choir "oo".
//  7 Marshmallow Mtns   4/4 heroic gallop, C major: galloping strings, horn calls, trumpets.
//  8 Bubble Bottom Bay  4/4 bossa, A minor: nylon guitar with sevenths, brushes, flute and
//                       clarinet, a solo cello.
//  9 Challenger Deep    5/4 hymn, D Dorian, slow: contrabassoon and basses in 3+2, bass
//                       clarinet, choir, deep drums.
// 10 Memory Rift        4/4, C major: piano and strings; the melodica remembers every
//                       world's song in turn, then the Homecoming theme in full.
// The title has its own theme, heard nowhere else: a broad hero's call in E-flat major.
//
// The Hush has a motif too: five falling notes that never reach home (songs.ts, HUSH). It drifts
// through the title, the deep worlds and every guardian's battle, always unfinished; only the
// finale lets it land on its tonic. When a guardian remembers, their song comes back whole: the
// 'restored' piece, tender and complete.
import type { InstName } from '../orchestra/instruments';
import { Key, type Palette, type ScorePlan, type SectionPlan } from './composer';
import { SONGS, songFor, type SongNote } from './songs';

const K = (level: number): Key => {
  const s = songFor(level)!;
  return new Key(60 + s.tonic, s.mode);
};
const S = (level: number) => songFor(level)!;

function plan(level: number, bpm: number, palette: Palette, form: SectionPlan[], loopFrom = 1, extra: Partial<ScorePlan> = {}): ScorePlan {
  const s = S(level);
  return { id: `level${level}`, key: K(level), meter: s.meter, bpm, song: s.notes, form, loopFrom, seed: 1000 + level * 37, palette, ...extra };
}

const sec = (theme: SectionPlan['theme'], lead: InstName[], textures: SectionPlan['textures'], dyn: [number, number], more: Partial<SectionPlan> = {}): SectionPlan => ({ theme, lead, textures, dyn, ...more });

export const SCORES: Record<string, ScorePlan> = {
  level1: plan(1, 264, { perc: 'folk' }, [
    sec('none', [], ['jig'], [0.35, 0.45], { units: 1 }),
    sec('a', ['flute'], ['jig', 'groove'], [0.45, 0.55], { counter: ['clarinet'] }),
    sec('a', ['soloViolin'], ['jig', 'groove', 'padLow'], [0.5, 0.6], { counter: ['flute'] }),
    sec('b', ['oboe'], ['jig', 'pad'], [0.45, 0.55], { counter: ['cellos'] }),
    sec('a', ['violins', 'flute'], ['jig', 'groove', 'pad', 'chorale'], [0.62, 0.72], { counter: ['horns'] }),
    sec('motif', ['flute'], ['jig'], [0.45, 0.35], { units: 1, rit: true }),
  ]),
  level2: plan(2, 148, { perc: 'taiko' }, [
    sec('none', [], ['fire', 'groove'], [0.45, 0.6], { units: 1 }),
    sec('a', ['englishHorn'], ['fire', 'groove'], [0.55, 0.62], { counter: ['bassoon'] }),
    sec('a', ['violins', 'oboe'], ['fire', 'groove', 'padLow'], [0.6, 0.68], { counter: ['horns'] }),
    sec('b', ['horns'], ['pulse', 'groove'], [0.6, 0.7], { counter: ['cellos'] }),
    sec('dev', ['trumpets', 'violins'], ['fire', 'groove', 'ostinato'], [0.62, 0.78], { units: 4, artic: 'pairs' }),
    sec('a', ['trumpets', 'violins'], ['fire', 'groove', 'chorale'], [0.78, 0.86], { counter: ['trombones'], crash: true }),
    sec('none', [], ['fire'], [0.55, 0.4], { units: 1 }),
  ]),
  level3: plan(3, 152, {}, [
    sec('motif', ['flute'], ['viennese'], [0.35, 0.45], { units: 1 }),
    sec('a', ['violins'], ['viennese'], [0.45, 0.55], { counter: ['cellos'] }),
    sec('b', ['flute', 'oboe'], ['viennese'], [0.45, 0.55], { counter: ['clarinet'] }),
    sec('a', ['soloViolin'], ['viennese', 'padLow'], [0.45, 0.55], { counter: ['flute'] }),
    sec('dev', ['clarinet', 'violins'], ['viennese', 'arp'], [0.5, 0.65], { units: 4 }),
    sec('a', ['violins', 'flute', 'horns'], ['viennese', 'pad'], [0.65, 0.76], { counter: ['cellos'], crash: true }),
    sec('motif', ['flute'], ['lullaby'], [0.4, 0.3], { units: 1, rit: true }),
  ]),
  level4: plan(4, 126, { perc: 'clock' }, [
    sec('none', [], ['scherzo', 'groove'], [0.4, 0.5], { units: 1 }),
    sec('a', ['bassoon'], ['scherzo', 'groove'], [0.5, 0.58], { counter: ['clarinet'], artic: 'detached' }),
    sec('a', ['clarinet', 'oboe'], ['scherzo', 'groove'], [0.52, 0.6], { counter: ['bassoon'], artic: 'detached' }),
    sec('b', ['violins'], ['pizz', 'groove'], [0.5, 0.58], { counter: ['bassClarinet'] }),
    sec('dev', ['trumpets', 'clarinet'], ['scherzo', 'groove', 'ostinato'], [0.55, 0.7], { units: 4, artic: 'detached' }),
    sec('a', ['piccolo', 'violins', 'trumpets'], ['scherzo', 'groove', 'chorale'], [0.7, 0.8], { counter: ['trombones'], artic: 'detached', crash: true }),
    sec('none', [], ['scherzo'], [0.5, 0.35], { units: 1 }),
  ]),
  level5: plan(5, 112, { arp: 'marimba', perc: 'jungle' }, [
    sec('none', [], ['groove', 'arp'], [0.4, 0.5], { units: 1 }),
    sec('a', ['panFlute'], ['groove', 'arp', 'padLow'], [0.48, 0.56], { counter: ['soloCello'] }),
    sec('b', ['horns'], ['groove', 'padLow'], [0.52, 0.6], { counter: ['bassClarinet'] }),
    sec('a', ['soloCello'], ['groove', 'arp'], [0.5, 0.6], { counter: ['flute'] }),
    sec('dev', ['horns', 'flute'], ['groove', 'ostinato'], [0.55, 0.7], { units: 4 }),
    sec('a', ['violins', 'horns', 'panFlute'], ['groove', 'pad', 'arp'], [0.68, 0.8], { counter: ['cellos'] }),
    sec('motif', ['panFlute'], ['drone', 'groove'], [0.45, 0.3], { units: 1, rit: true }),
  ]),
  level6: plan(6, 76, {}, [
    sec('motif', ['celesta'], ['lullaby'], [0.25, 0.35], { units: 1 }),
    sec('a', ['soloViolin'], ['lullaby'], [0.35, 0.45], { counter: ['clarinet'] }),
    sec('b', ['flute'], ['lullaby', 'pad'], [0.38, 0.48], { counter: ['soloCello'] }),
    sec('a', ['choirOo', 'soloViolin'], ['lullaby', 'shimmer'], [0.42, 0.52], { counter: ['horns'] }),
    sec('motif', ['flute'], ['lullaby'], [0.35, 0.2], { units: 1, rit: true }),
  ]),
  level7: plan(7, 132, { perc: 'gallop', sparkle: 'glock' }, [
    sec('motif', ['horns'], ['gallop', 'groove'], [0.5, 0.6], { units: 1 }),
    sec('a', ['violins'], ['gallop', 'groove'], [0.58, 0.66], { counter: ['horns'] }),
    sec('b', ['flute', 'oboe'], ['pizz', 'padLow'], [0.5, 0.58], { counter: ['cellos'] }),
    sec('a', ['horns'], ['gallop', 'groove'], [0.62, 0.7], { counter: ['violas'] }),
    sec('dev', ['trumpets', 'violins'], ['gallop', 'groove', 'timp'], [0.62, 0.78], { units: 4 }),
    sec('a', ['trumpets', 'violins', 'horns'], ['gallop', 'groove', 'chorale', 'shimmer'], [0.78, 0.88], { counter: ['cellos'], crash: true }),
    sec('motif', ['horns'], ['pad', 'timp'], [0.55, 0.4], { units: 1, rit: true }),
  ]),
  level8: plan(8, 104, { perc: 'brush' }, [
    sec('none', [], ['bossa', 'groove'], [0.35, 0.42], { units: 1 }),
    sec('a', ['flute'], ['bossa', 'groove'], [0.42, 0.5], { counter: ['clarinet'] }),
    sec('b', ['soloCello'], ['bossa', 'groove', 'padLow'], [0.45, 0.52], { counter: ['flute'] }),
    sec('a', ['clarinet', 'violins'], ['bossa', 'groove', 'pad'], [0.48, 0.56], { counter: ['soloCello'] }),
    sec('dev', ['flute', 'oboe'], ['bossa', 'groove'], [0.45, 0.58], { units: 4 }),
    sec('a', ['violins', 'flute'], ['bossa', 'groove', 'pad'], [0.55, 0.64], { counter: ['horns'] }),
    sec('motif', ['flute'], ['bossa'], [0.4, 0.28], { units: 1, rit: true }),
  ]),
  level9: plan(9, 84, { perc: 'deep', sparkle: 'crotales' }, [
    sec('none', [], ['deep5', 'groove'], [0.3, 0.42], { units: 1 }),
    sec('a', ['bassClarinet'], ['deep5', 'groove'], [0.38, 0.46], { counter: ['soloCello'] }),
    sec('b', ['choirOo'], ['deep5', 'padLow'], [0.42, 0.5], { counter: ['horns'] }),
    sec('a', ['soloCello', 'horns'], ['deep5', 'groove', 'shimmer'], [0.46, 0.56], { counter: ['bassClarinet'] }),
    sec('dev', ['horns', 'clarinet'], ['deep5', 'groove'], [0.48, 0.64], { units: 4 }),
    sec('a', ['violins', 'choir', 'trombones'], ['deep5', 'pad', 'groove'], [0.62, 0.74], { counter: ['cellos'], crash: true }),
    sec('motif', ['choirOo'], ['deep5'], [0.38, 0.22], { units: 1, rit: true }),
  ]),
  level10: plan(
    10,
    100,
    { arp: 'piano' },
    [
      sec('motif', ['piano'], ['padLow'], [0.3, 0.42], { units: 1 }),
      sec('a', ['melodica'], ['arp', 'padLow'], [0.42, 0.52], { counter: ['soloCello'] }),
      // the memories: every world's song, one after another, on the melodica the player carried
      sec('dev', ['melodica', 'flute'], ['pad', 'arp'], [0.45, 0.6], { units: 9 }),
      sec('b', ['soloViolin'], ['arp', 'pad'], [0.52, 0.62], { counter: ['horns'] }),
      sec('a', ['violins', 'horns', 'choir'], ['pad', 'arp', 'chorale', 'timp'], [0.7, 0.84], { counter: ['cellos'], crash: true }),
      sec('motif', ['melodica'], ['arp'], [0.42, 0.28], { units: 1, rit: true }),
    ],
    1,
    { quotes: SONGS.filter((s) => s.level < 10).map((s) => s.notes) },
  ),
};

/** The title's own theme, heard nowhere else in the game: a broad call that rises a fourth and a
 *  fifth, in E-flat major (a key none of the worlds use), at a slow, open tempo. */
const TITLE_THEME: SongNote[] = [
  { m: 58, b: 1 }, // Bb3
  { m: 63, b: 1 }, // Eb4
  { m: 70, b: 3 }, // Bb4
  { m: 68, b: 0.5 }, // Ab4
  { m: 67, b: 0.5 }, // G4
  { m: 68, b: 1 }, // Ab4
  { m: 72, b: 1 }, // C5
  { m: 70, b: 4 }, // Bb4
];

SCORES.title = {
  id: 'title',
  key: new Key(63, 'major'),
  meter: 4,
  bpm: 84,
  song: TITLE_THEME,
  loopFrom: 1,
  seed: 4242,
  rt60: 2,
  palette: { arp: 'harp', sparkle: 'celesta' },
  form: [
    // dawn: an organ and choir drone, the horns call the theme alone
    sec('motif', ['horns'], ['drone', 'padLow'], [0.3, 0.5], { units: 1 }),
    // the piano wakes, a solo cello sings the theme
    sec('a', ['soloCello'], ['arp', 'padLow'], [0.4, 0.5], { counter: ['englishHorn'] }),
    // the answer in the choir and strings
    sec('b', ['choir', 'violins'], ['arp', 'pad'], [0.5, 0.6], { counter: ['horns'] }),
    // full orchestra: trumpets and violins, timpani, organ
    sec('a', ['violins', 'trumpets', 'horns'], ['pad', 'chorale', 'timp', 'arp', 'shimmer'], [0.7, 0.82], { counter: ['cellos'], crash: true }),
    // a grey wind passes: the Hush's five notes, far off, unfinished
    sec('dev', ['englishHorn'], ['drone'], [0.28, 0.22], { units: 2, hush: true }),
    sec('motif', ['soloViolin'], ['arp', 'drone'], [0.4, 0.25], { units: 1, rit: true }),
  ],
};

// the deep worlds hear the Hush most: its motif, alone, before each one's last phrase
for (const [lv, lead] of [
  [5, 'soloCello'],
  [6, 'clarinet'],
  [9, 'englishHorn'],
] as const) {
  const f = SCORES[`level${lv}`].form;
  f.splice(f.length - 1, 0, sec('dev', [lead], [f[f.length - 1].textures[0]], [0.3, 0.24], { units: 2, hush: true }));
}

/**
 * The finale on Berry Island: the title's theme, every island's song remembered in turn, and the
 * Hush's motif finally reaching home, then the whole orchestra together: the Song of Homecoming.
 */
SCORES.finale = {
  ...SCORES.title,
  id: 'finale',
  bpm: 80,
  seed: 4343,
  loopFrom: 1,
  // each world's song, moved so its home note is the finale's (E-flat)
  quotes: SONGS.filter((s) => s.level < 10).map((s) => s.notes.map((n) => ({ ...n, m: n.m + ((3 - s.tonic + 12) % 12) - (((3 - s.tonic + 12) % 12) > 6 ? 12 : 0) }))),
  form: [
    sec('motif', ['melodica'], ['padLow'], [0.3, 0.4], { units: 1 }),
    sec('a', ['melodica', 'flute'], ['arp', 'padLow'], [0.4, 0.5], { counter: ['soloCello'] }),
    sec('dev', ['melodica', 'soloViolin'], ['pad', 'arp'], [0.45, 0.58], { units: 9 }),
    sec('dev', ['englishHorn', 'melodica'], ['pad'], [0.42, 0.5], { units: 3, hush: 'resolved' }),
    sec('a', ['violins', 'horns', 'choir', 'melodica'], ['pad', 'chorale', 'timp', 'arp', 'shimmer'], [0.7, 0.84], { counter: ['cellos'], crash: true }),
    sec('motif', ['melodica', 'soloViolin'], ['arp', 'drone'], [0.4, 0.25], { units: 1, rit: true }),
  ],
};

/** A guardian's battle: the level's own song, turned minor, driven by taiko and brass. */
export function bossScore(level: number, pinch = false): ScorePlan {
  const s = S(level);
  const minorOf: Record<string, Key['mode']> = { major: 'minor', mixolydian: 'dorian', lydian: 'minor', minor: 'phrygian', dorian: 'minor', phrygian: 'phrygian' };
  const key = new Key(60 + s.tonic, minorOf[s.mode]);
  const bpm = Math.round(SCORES[`level${level}`].bpm * (pinch ? 1.25 : 1.12));
  return {
    id: `boss${level}${pinch ? 'p' : ''}`,
    key,
    meter: s.meter,
    bpm,
    song: s.notes,
    loopFrom: 0,
    seed: 7000 + level * 13 + (pinch ? 1 : 0),
    palette: { perc: 'battle' },
    form: [
      sec('a', ['trombones', 'horns'], ['pulse', 'ostinato', 'groove'], [0.7, 0.78], { counter: ['cellos'], crash: true }),
      sec('dev', ['trumpets', 'violins'], ['pulse', 'groove'], [0.72, 0.82], { units: 4, artic: 'pairs' }),
      sec('b', ['violins', 'horns'], ['pulse', 'ostinato', 'timp'], [0.75, 0.82], { counter: ['trombones'] }),
      sec('a', ['trumpets', 'violins', 'horns'], ['pulse', 'groove', 'chorale', 'timp'], [0.8, 0.88], { counter: ['cellos'], crash: true }),
      // the fear underneath: the Hush's five notes, low and unfinished, under the drums
      sec('dev', ['bassoon', 'cellos'], ['pulse'], [0.6, 0.66], { units: 2, hush: true }),
    ],
  };
}

/** A guardian remembers: their island's song, whole again, slow and tender, then the full strings. */
export function restoredScore(level: number): ScorePlan {
  const s = S(level);
  return {
    id: `restored${level}`,
    key: K(level),
    meter: s.meter,
    bpm: Math.round(SCORES[`level${level}`].bpm * 0.8),
    song: s.notes,
    loopFrom: 1,
    seed: 9500 + level,
    rt60: 2.2,
    palette: { arp: 'harp', sparkle: 'celesta' },
    form: [
      sec('motif', ['soloViolin'], ['arp'], [0.3, 0.4], { units: 1 }),
      sec('a', ['flute', 'soloViolin'], ['arp', 'pad'], [0.42, 0.54], { counter: ['soloCello'] }),
      sec('a', ['violins', 'horns'], ['arp', 'pad', 'chorale', 'shimmer'], [0.55, 0.66], { counter: ['cellos'] }),
      sec('b', ['oboe'], ['arp', 'padLow'], [0.4, 0.48], { counter: ['clarinet'] }),
    ],
  };
}

/** Victory: a short fanfare of the level's song in its major form, ending on a held chord. */
export function victoryScore(level: number): ScorePlan {
  const s = S(level);
  return {
    id: `victory${level}`,
    key: new Key(60 + s.tonic, s.mode === 'major' || s.mode === 'lydian' || s.mode === 'mixolydian' ? s.mode : 'major'),
    meter: s.meter,
    bpm: s.bpm + 12,
    song: s.notes,
    loopFrom: 0,
    seed: 9000 + level,
    form: [sec('motif', ['trumpets', 'violins', 'horns'], ['pad', 'chorale', 'timp', 'arp'], [0.75, 0.85], { units: 2, crash: true, rit: true })],
  };
}

/** Which piece to play, as the game asks for it. */
export type ScoreRef =
  | { kind: 'title' }
  | { kind: 'level'; level: number }
  | { kind: 'boss'; level: number; pinch: boolean }
  | { kind: 'victory'; level: number }
  | { kind: 'restored'; level: number }
  | { kind: 'finale' };

export function scoreFor(ref: ScoreRef): ScorePlan {
  const lv = 'level' in ref ? Math.max(1, Math.min(10, ref.level)) : 1;
  switch (ref.kind) {
    case 'title':
      return SCORES.title;
    case 'level':
      return SCORES[`level${lv}`];
    case 'boss':
      // the two worlds without a guardian borrow the nearest one's battle (never heard in play)
      return bossScore(lv === 7 ? 6 : lv === 10 ? 9 : lv, ref.pinch);
    case 'victory':
      return victoryScore(lv);
    case 'restored':
      return restoredScore(lv === 7 ? 6 : lv === 10 ? 9 : lv);
    case 'finale':
      return SCORES.finale;
  }
}
