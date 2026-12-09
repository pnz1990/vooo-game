import type { SongDef } from '../song';
import { sparkle } from './util';

/** "Remembrance": G major, 72 BPM. The Memory Rift's lullaby. The meadow's first tune comes back
 *  slowed and hushed on a music box, then the deep's lonely melody returns in a major key on flute
 *  over warm strings and harp: everything Vooo went through, remembered kindly. */

// the meadow's hook, slowed into a lullaby
const MEL_A = `
  D5 - B4 - D5 E5 D5 B4 | E5 - D5 - B4 - G4 - | C5 - E5 - G5 - E5 - | D5 - - - - - - - |
  G5 - F#5 - G5 A5 G5 D5 | E5 - D5 - B4 - D5 - | C5 - E5 - D5 - F#5 - | G5 - - - - - . . `;
// the deep's lantern melody, now in a major key
const MEL_B = `
  B5 - - - - - G5 - | A5 - - - - - - - | E5 - - - G5 - B5 - | A5 - - - - - . . |
  B5 - - - - - D6 - | C6 - - - B5 - G5 - | A5 - - - - - F#5 - | G5 - - - - - - - `;

const CH_A = 'G | Em | C | D | G | Em | C D | G';
const CH_B = 'Em | C | G | D | Em | C | Am7 D | G';

const GLINTS = ['D6', 'G6', 'B6', 'A6', 'E6'];

export const rift: SongDef = {
  bpm: 72,
  gain: 1.1,
  echo: { beats: 1.5, fb: 0.4, lp: 3000 },
  inst: {
    box: { p: 'celesta', lv: 0.6, pan: 0.1, rev: 0.7, echo: 0.4, hum: 4 },
    flute: { p: 'flute', lv: 0.55, pan: -0.1, rev: 0.6, echo: 0.3, hum: 5 },
    harp: { p: 'harp', lv: 0.4, pan: -0.3, rev: 0.6, echo: 0.3 },
    strings: { p: 'strings', lv: 0.42, rev: 0.7 },
    pad: { p: 'pad', lv: 0.45, rev: 0.8 },
    glock: { p: 'glock', lv: 0.2, pan: 0.4, rev: 0.8, echo: 0.5 },
    bass: { p: 'sub', lv: 0.5 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'box', n: MEL_A },
        { i: 'pad', pad: 4, ctr: 60, v: 0.45 },
        { i: 'harp', pat: '1 5 8 5 9 5 8 5', lo: 55, v: 0.3 },
        { i: 'bass', pat: '1 . . . . . . .', lo: 31, v: 0.6 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'flute', n: MEL_B },
        { i: 'strings', pad: 4, ctr: 57, v: 0.42 },
        { i: 'harp', pat: '1 5 8 . 9 . 8 .', lo: 52, v: 0.32 },
        { i: 'bass', pat: '1 . . . 5 . . .', lo: 31, v: 0.6 },
        { i: 'glock', n: sparkle(71, 8, GLINTS, 1), res: 16, v: 0.25 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'flute', n: MEL_A },
        { i: 'box', n: MEL_A, tr: 12, v: 0.35 },
        { i: 'strings', pad: 3, ctr: 60, v: 0.4 },
        { i: 'pad', pad: 4, ctr: 60, v: 0.35 },
        { i: 'harp', pat: '1 5 8 5 9 5 8 5', lo: 55, v: 0.3 },
        { i: 'bass', pat: '1 . . . . . . .', lo: 31, v: 0.6 },
        { i: 'glock', n: sparkle(77, 8, GLINTS, 1), res: 16, v: 0.2 },
      ],
    },
  },
  order: ['A1', 'B', 'A2'],
};
