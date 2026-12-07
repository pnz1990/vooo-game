import type { SongDef } from '../song';
import { R16, ending, loop, rep, seq, sparkle } from './util';

/** "Sunny Meadow": G major, 126 BPM, light swing. Marimba hook, ukulele strums, upright-ish bass. */

const MEL_A = `
  D5 . B4 . D5 E5 D5 B4 | E5 . D5 . B4 . G4 . | C5 . E5 . G5 . E5 . | D5 - - . F#5 . A5 . |
  G5 . F#5 . G5 A5 G5 D5 | E5 . D5 . B4 . D5 . | C5 . E5 . D5 . F#5 . | G5 - - - . . . .`;
const MEL_B = `
  E5 - - - G5 - E5 - | F#5 - - - A5 - F#5 - | D5 - F#5 - B5 - A5 - | G5 - - - - - . . |
  A5 - G5 - E5 - C5 - | D5 - F#5 - A5 - C6 - | B5 - A5 - G5 - E5 - | E5 - G5 - F#5 - A5 -`;
/** Harmony a third-ish under MEL_B for the second pass. */
const HARM_B = `
  C5 - - - E5 - C5 - | D5 - - - F#5 - D5 - | B4 - D5 - F#5 - F#5 - | E5 - - - - - . . |
  E5 - E5 - C5 - A4 - | A4 - D5 - F#5 - A5 - | G5 - F#5 - E5 - B4 - | C5 - E5 - D5 - F#5 -`;

const CH_A = 'G | Em | C | D | G | Em | C D | G';
const CH_B = 'C | D | Bm | Em | Am | D | G Em | C D';

const KICK = 'x . . . . . . x x . . . . . . .';
const CLAP = '. . . . x . . . . . . . x . . .';
const SHAKE = 'o g o g o g o g o g o g o g o g';
const WOOD2 = seq('. . . . . . . . . . x . . . . x', '. . x . . . . . . . . . . . . .');
const FILL = '. . . . x . . . x . x . x x x x';

export const meadow: SongDef = {
  bpm: 126,
  swing: 0.14,
  gain: 1.0,
  echo: { beats: 0.75, fb: 0.28 },
  inst: {
    mar: { p: 'marimba', lv: 1.0, pan: -0.1, rev: 0.22, hum: 4 },
    uke: { p: 'uke', lv: 0.65, pan: 0.28, rev: 0.18, strum: true, choke: true },
    whistle: { p: 'flute', lv: 0.7, pan: 0.08, rev: 0.32, echo: 0.2, hum: 5 },
    whistle2: { p: 'flute', lv: 0.4, pan: -0.25, rev: 0.32, hum: 5 },
    glock: { p: 'glock', lv: 0.3, pan: -0.35, rev: 0.4, echo: 0.3 },
    pad: { p: 'pad', lv: 0.4, rev: 0.4 },
    bass: { p: 'kbass', lv: 0.8 },
    kick: { p: 'kick', lv: 0.5 },
    clap: { p: 'clap', lv: 0.28, rev: 0.2 },
    shaker: { p: 'shaker', lv: 0.2, pan: 0.35 },
    wood: { p: 'wood', lv: 0.28, pan: -0.4, rev: 0.15 },
    tamb: { p: 'tamb', lv: 0.18, pan: 0.4 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'mar', n: MEL_A },
        { i: 'uke', pat: 'c . c c . c c c', ctr: 64, vc: 4, v: 0.6 },
        { i: 'bass', pat: '1 . 5 . 8 . 5 .', lo: 40, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'shaker', hits: SHAKE },
        { i: 'clap', hits: ending(8, CLAP, FILL) },
      ],
    },
    B1: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'whistle', n: MEL_B },
        { i: 'mar', pat: '1 5 8 5 3 5 8 5', lo: 55, v: 0.45 },
        { i: 'uke', pat: 'c . . c . . c .', ctr: 64, vc: 4, v: 0.55 },
        { i: 'pad', pad: 3, ctr: 62, v: 0.6 },
        { i: 'bass', pat: '1 . . 1 5 . 3 .', lo: 40, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'clap', hits: CLAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'wood', hits: loop(WOOD2, 2, 8) },
        { i: 'glock', n: sparkle(7, 8, ['B5', 'D6', 'G6', 'E6', 'A6'], 1), res: 16, v: 0.5 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'mar', n: MEL_A },
        { i: 'glock', n: MEL_A, tr: 12, v: 0.35 },
        { i: 'uke', pat: 'c . c c . c c c', ctr: 64, vc: 4, v: 0.65 },
        { i: 'bass', pat: '1 . 5 . 8 . 5 .', lo: 40, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'clap', hits: CLAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'tamb', hits: '. . . . o . . . . . . . o . . .' },
        { i: 'wood', hits: ending(8, R16, FILL) },
      ],
    },
    B2: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'whistle', n: MEL_B },
        { i: 'whistle2', n: HARM_B, v: 0.7 },
        { i: 'mar', pat: '1 5 8 5 3 5 8 5', lo: 55, v: 0.5 },
        { i: 'uke', pat: 'c . c c . c c c', ctr: 64, vc: 4, v: 0.6 },
        { i: 'pad', pad: 3, ctr: 62, v: 0.6 },
        { i: 'bass', pat: '1 . . 1 5 . 3 .', lo: 40, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'clap', hits: ending(8, CLAP, FILL) },
        { i: 'shaker', hits: SHAKE },
        { i: 'tamb', hits: rep('. . . . o . . . . . . . o . . .', 8) },
        { i: 'glock', n: sparkle(19, 8, ['B5', 'D6', 'G6', 'E6', 'A6'], 2), res: 16, v: 0.5 },
      ],
    },
  },
  order: ['A1', 'B1', 'A2', 'B2'],
};
