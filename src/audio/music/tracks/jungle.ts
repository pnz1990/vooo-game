import type { SongDef } from '../song';
import { rep, seq, sparkle } from './util';

/** "Violet Canopy": D dorian, 104 BPM. Marimba hook, kalimba drops, a breathy flute and hand drums. */

const MEL_A = `
  D5 - F5 G5 A5 - G5 F5 | E5 - D5 - C5 - D5 - | F5 - E5 D5 C5 - A4 - | D5 - - - - - . . |
  D5 - F5 G5 A5 - C6 - | B5 - A5 G5 A5 - - - | G5 - F5 E5 F5 - G5 - | D5 - - - - - . .`;
const MEL_B = `
  A5 - - - C6 - B5 A5 | G5 - - - E5 - - - | F5 - G5 - A5 - C6 - | D6 - - - - - - - |
  C6 - - - A5 - G5 - | F5 - - - G5 - A5 - | E5 - - - C5 - E5 - | D5 - - - - - - -`;

const CH_A = 'Dm7 | C | Bbmaj7 | Dm7 | Dm7 | G | Bbmaj7 C | Dm7';
const CH_B = 'Fmaj7 | C | Bbmaj7 | Dm7 | Fmaj7 | G | A7sus4 | Dm7';

const DROPS = ['D6', 'F6', 'A6', 'C7', 'E6', 'G6'];
const KICK = 'x . . . . . x . . . x . . . . .';
const TOM = '. . . . o . . g . . . . o . g g';
const SHAKE = 'o g g o g g o g o g g o g g o g';
const WOOD = '. . x . . . . . . . x . . x . .';

export const jungle: SongDef = {
  bpm: 104,
  swing: 0.08,
  gain: 1.2,
  echo: { beats: 0.75, fb: 0.32, lp: 2600 },
  inst: {
    marimba: { p: 'marimba', lv: 1.2, pan: -0.15, rev: 0.28, echo: 0.18, hum: 5 },
    flute: { p: 'flute', lv: 0.75, pan: 0.15, rev: 0.45, echo: 0.25, hum: 6 },
    kalimba: { p: 'kalimba', lv: 0.5, pan: 0.4, rev: 0.5, echo: 0.4 },
    pad: { p: 'pad', lv: 0.4, rev: 0.55 },
    gtr: { p: 'gtr', lv: 0.45, pan: -0.3, rev: 0.25, hum: 8 },
    bass: { p: 'kbass', lv: 0.85 },
    kick: { p: 'kick', lv: 0.4 },
    tom: { p: 'tom', lv: 0.4, pan: -0.2, rev: 0.2 },
    shaker: { p: 'shaker', lv: 0.2, pan: 0.3 },
    wood: { p: 'wood', lv: 0.3, pan: 0.25, rev: 0.25 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'marimba', n: MEL_A },
        { i: 'gtr', pat: '. c . c . c . c', ctr: 60, vc: 3, v: 0.45 },
        { i: 'bass', pat: '1 - . 1 5 - 1 .', lo: 38, v: 0.75 },
        { i: 'shaker', hits: SHAKE },
        { i: 'kalimba', n: sparkle(5, 8, DROPS, 1), res: 16, v: 0.5 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'marimba', n: MEL_A },
        { i: 'flute', n: MEL_A, tr: 12, v: 0.35 },
        { i: 'gtr', pat: '. c . c . c . c', ctr: 60, vc: 3, v: 0.45 },
        { i: 'pad', pad: 3, ctr: 62, v: 0.45 },
        { i: 'bass', pat: '1 - . 1 5 - 1 .', lo: 38, v: 0.8 },
        { i: 'kick', hits: KICK },
        { i: 'tom', hits: TOM, m: 50 },
        { i: 'shaker', hits: SHAKE },
        { i: 'wood', hits: WOOD },
        { i: 'kalimba', n: sparkle(13, 8, DROPS, 2), res: 16, v: 0.45 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'flute', n: MEL_B },
        { i: 'marimba', pat: '1 5 8 5 1 5 8 9', lo: 50, v: 0.5 },
        { i: 'pad', pad: 4, ctr: 64, v: 0.5 },
        { i: 'bass', pat: '1 - - 1 5 - - .', lo: 38, v: 0.8 },
        { i: 'kick', hits: KICK },
        { i: 'tom', hits: TOM, m: 47 },
        { i: 'shaker', hits: SHAKE },
        { i: 'kalimba', n: sparkle(29, 8, DROPS, 2), res: 16, v: 0.4 },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'marimba', n: MEL_A },
        { i: 'flute', n: MEL_A, v: 0.5 },
        { i: 'gtr', pat: '. c . c . c . c', ctr: 60, vc: 3, v: 0.45 },
        { i: 'pad', pad: 4, ctr: 62, v: 0.45 },
        { i: 'bass', pat: '1 - . 1 5 - 1 .', lo: 38, v: 0.8 },
        { i: 'kick', hits: seq(rep(KICK, 7), 'x . . . x . . . x . x . x x x x') },
        { i: 'tom', hits: TOM, m: 50 },
        { i: 'shaker', hits: SHAKE },
        { i: 'wood', hits: WOOD },
        { i: 'kalimba', n: sparkle(41, 8, DROPS, 3), res: 16, v: 0.4 },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
