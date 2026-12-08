import type { SongDef } from '../song';
import { rep, seq, sparkle } from './util';

/** "Coral Lullaby": D dorian, 92 BPM. Rippling marimba and harp arpeggios, a warm electric piano,
 *  a breathy flute melody and slow pads, with a lazy, swaying groove and plenty of echo, like
 *  light moving through water. */

const MEL_A = `
  A5 - - - C6 - D6 - | E6 - - - D6 - C6 - | A5 - - - G5 - - - | A5 - - - - - . . |
  A5 - - - C6 - D6 - | E6 - G6 - F6 - E6 - | D6 - - - C6 - A5 - | D6 - - - - - . .`;
const MEL_B = `
  F6 - - - E6 - D6 - | C6 - - - A5 - - - | B5 - - - G5 - A5 B5 | C6 - - - - - - - |
  D6 - - - E6 - F6 - | G6 - - - E6 - C6 - | D6 - - - - - E6 - | A5 - - - - - - -`;

const CH_A = 'Dm7 | Em7 | Fmaj7 | G | Dm7 | Em7 | Fmaj7 | Am7';
const CH_B = 'Bbmaj7 | Am7 | G | C | Bbmaj7 | C | Dm7 | A7sus4';

const DROPS = ['D7', 'A6', 'F6', 'E7', 'C7', 'G6'];
const KICK = 'x . . . . . x . x . . . . . . .';
const SNAP = '. . . . x . . . . . . . x . . .';
const SHAKE = '. g o g . g o g . g o g . g o g';

export const bay: SongDef = {
  bpm: 92,
  swing: 0.12,
  gain: 1.15,
  echo: { beats: 0.75, fb: 0.42, lp: 2800 },
  inst: {
    flute: { p: 'flute', lv: 0.85, pan: 0.1, rev: 0.55, echo: 0.35, hum: 4 },
    marimba: { p: 'marimba', lv: 0.55, pan: -0.3, rev: 0.4, echo: 0.3 },
    harp: { p: 'harp', lv: 0.45, pan: 0.35, rev: 0.5, echo: 0.3 },
    epiano: { p: 'epiano', lv: 0.45, pan: -0.1, rev: 0.4 },
    pad: { p: 'pad', lv: 0.5, rev: 0.6 },
    celesta: { p: 'celesta', lv: 0.35, pan: 0.3, rev: 0.6, echo: 0.45 },
    bass: { p: 'pbass', lv: 0.75 },
    kick: { p: 'kick', lv: 0.35 },
    snap: { p: 'snap', lv: 0.25, rev: 0.4 },
    shaker: { p: 'shaker', lv: 0.15, pan: 0.3 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'marimba', pat: '1 5 8 5 9 5 8 5', lo: 57, v: 0.45 },
        { i: 'pad', pad: 4, ctr: 60, v: 0.45 },
        { i: 'bass', pat: '1 . . . . . 5 .', lo: 38, v: 0.7 },
        { i: 'celesta', n: sparkle(5, 8, DROPS, 1), res: 16, v: 0.35 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'flute', n: MEL_A },
        { i: 'marimba', pat: '1 5 8 5 9 5 8 5', lo: 57, v: 0.45 },
        { i: 'epiano', pat: '. . c . . c . .', ctr: 62, vc: 4, v: 0.45 },
        { i: 'pad', pad: 4, ctr: 60, v: 0.4 },
        { i: 'bass', pat: '1 . . . . . 5 .', lo: 38, v: 0.75 },
        { i: 'kick', hits: KICK },
        { i: 'snap', hits: SNAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'celesta', n: sparkle(13, 8, DROPS, 1), res: 16, v: 0.35 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'flute', n: MEL_B },
        { i: 'harp', pat: '1 5 8 9 8 5 3 5', lo: 55, v: 0.45 },
        { i: 'epiano', pat: '. . c . . c . .', ctr: 62, vc: 4, v: 0.45 },
        { i: 'pad', pad: 4, ctr: 60, v: 0.45 },
        { i: 'bass', pat: '1 . . . . . 5 .', lo: 38, v: 0.75 },
        { i: 'kick', hits: KICK },
        { i: 'snap', hits: SNAP },
        { i: 'shaker', hits: SHAKE },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'flute', n: MEL_A },
        { i: 'celesta', n: MEL_A, tr: 12, v: 0.25 },
        { i: 'marimba', pat: '1 5 8 5 9 5 8 5', lo: 57, v: 0.45 },
        { i: 'harp', pat: '1 5 8 9 8 5 3 5', lo: 55, v: 0.35 },
        { i: 'pad', pad: 4, ctr: 60, v: 0.45 },
        { i: 'bass', pat: '1 . . . . . 5 .', lo: 38, v: 0.75 },
        { i: 'kick', hits: seq(rep(KICK, 7), 'x . . . . . x . x . x . x . . .') },
        { i: 'snap', hits: SNAP },
        { i: 'shaker', hits: SHAKE },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
