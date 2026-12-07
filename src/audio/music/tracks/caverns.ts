import type { SongDef } from '../song';
import { rep, seq, sparkle } from './util';

/** "Sugar Grotto": E lydian-tinged major, 92 BPM. Celesta and glock over a warm pad, harp ripples,
 *  a soft music-box bass and gentle claps that echo like drips in a cave. */

const MEL_A = `
  B5 - G#5 - E5 - F#5 G#5 | A#5 - - - G#5 - . . | F#5 - E5 - D#5 - E5 F#5 | G#5 - - - - - . . |
  B5 - G#5 - E5 - F#5 G#5 | A#5 - B5 - C#6 - B5 - | G#5 - F#5 - E5 - D#5 - | E5 - - - - - . .`;
const MEL_B = `
  C#6 - - - B5 - A#5 - | B5 - - - G#5 - - - | A5 - - - F#5 - G#5 A5 | B5 - - - - - - - |
  C#6 - - - E6 - D#6 C#6 | B5 - - - A#5 - G#5 - | F#5 - - - A#5 - - - | B5 - - - - - - -`;

const CH_A = 'Emaj7 | F#sus2 | C#m7 | Emaj7 | Emaj7 | F#sus2 | Amaj7 B | E';
const CH_B = 'Amaj7 | G#m7 | F#m7 | B | Amaj7 | G#m7 | F#7 | B';

const DROPS = ['E6', 'G#6', 'B6', 'D#7', 'F#6', 'C#7'];
const KICK = 'x . . . . . . . x . . . . . . .';
const CLAP = '. . . . x . . . . . . . x . . .';
const SHAKE = 'o . g . o . g . o . g . o . g g';

export const caverns: SongDef = {
  bpm: 92,
  swing: 0.06,
  gain: 1.25,
  echo: { beats: 0.75, fb: 0.42, lp: 3200 },
  inst: {
    celesta: { p: 'celesta', lv: 1.1, pan: -0.1, rev: 0.5, echo: 0.35 },
    glock: { p: 'glock', lv: 0.55, pan: 0.25, rev: 0.55, echo: 0.4 },
    harp: { p: 'harp', lv: 0.6, pan: -0.3, rev: 0.45, echo: 0.2 },
    flute: { p: 'flute', lv: 0.6, pan: 0.15, rev: 0.55, echo: 0.3, hum: 6 },
    pad: { p: 'pad', lv: 0.5, rev: 0.65 },
    bass: { p: 'bass', lv: 0.7 },
    kick: { p: 'kick', lv: 0.32 },
    clap: { p: 'clap', lv: 0.28, rev: 0.5 },
    shaker: { p: 'shaker', lv: 0.16, pan: 0.3 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'celesta', n: MEL_A },
        { i: 'pad', pad: 3, ctr: 62, v: 0.5 },
        { i: 'harp', pat: '1 5 8 5 1 5 8 5', lo: 52, v: 0.4 },
        { i: 'glock', n: sparkle(7, 8, DROPS, 1), res: 16, v: 0.45 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'celesta', n: MEL_A },
        { i: 'flute', n: MEL_A, tr: -12, v: 0.35 },
        { i: 'pad', pad: 4, ctr: 62, v: 0.5 },
        { i: 'harp', pat: '1 5 8 5 1 5 8 5', lo: 52, v: 0.45 },
        { i: 'bass', pat: '1 - - . 5 - . .', lo: 40, v: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'clap', hits: CLAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'glock', n: sparkle(19, 8, DROPS, 2), res: 16, v: 0.4 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'flute', n: MEL_B },
        { i: 'celesta', pat: '1 5 8 9 8 5 1 5', lo: 60, v: 0.4 },
        { i: 'pad', pad: 4, ctr: 64, v: 0.55 },
        { i: 'bass', pat: '1 - - . 5 - . .', lo: 40, v: 0.75 },
        { i: 'kick', hits: KICK },
        { i: 'clap', hits: CLAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'glock', n: sparkle(31, 8, DROPS, 2), res: 16, v: 0.4 },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'celesta', n: MEL_A },
        { i: 'flute', n: MEL_A, v: 0.45 },
        { i: 'pad', pad: 4, ctr: 62, v: 0.5 },
        { i: 'harp', pat: '1 5 8 5 1 5 8 5', lo: 52, v: 0.45 },
        { i: 'bass', pat: '1 - - . 5 - . .', lo: 40, v: 0.75 },
        { i: 'kick', hits: seq(rep(KICK, 7), 'x . . . x . . . x . x . x . x .') },
        { i: 'clap', hits: CLAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'glock', n: sparkle(43, 8, DROPS, 3), res: 16, v: 0.4 },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
