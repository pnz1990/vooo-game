import type { SongDef } from '../song';
import { rep, seq, sparkle } from './util';

/** "Summit Air": G major, 118 BPM. A bright flute and ukulele over strings and harp, with a
 *  bouncing bass and light percussion for the climb. */

const MEL_A = `
  D5 - G5 - B5 - A5 G5 | A5 - - - E5 - - - | C6 - B5 A5 G5 - E5 - | D5 - - - - - . . |
  D5 - G5 - B5 - D6 - | E6 - D6 C6 B5 - - - | A5 - B5 - G5 - E5 F#5 | G5 - - - - - . .`;
const MEL_B = `
  E6 - - - D6 - B5 - | C6 - - - A5 - - - | B5 - - - G5 - A5 B5 | A5 - - - - - - - |
  E6 - - - G6 - F#6 E6 | D6 - - - B5 - A5 - | C6 - - - A5 - F#5 - | G5 - - - - - - -`;

const CH_A = 'G | Em | C | D | G | Em | Am7 D | G';
const CH_B = 'C | Am7 | Em | D | C | Bm7 | Am7 | D';

const DROPS = ['G6', 'B6', 'D7', 'A6', 'E6', 'F#6'];
const KICK = 'x . . . x . . . x . . . x . . .';
const SNARE = '. . . . x . . . . . . . x . . .';
const SHAKE = 'o g o g o g o g o g o g o g o g';

export const marshmallow: SongDef = {
  bpm: 118,
  swing: 0.04,
  gain: 1.15,
  echo: { beats: 0.5, fb: 0.3, lp: 3600 },
  inst: {
    flute: { p: 'flute', lv: 0.95, pan: 0.1, rev: 0.4, echo: 0.2, hum: 5 },
    uke: { p: 'uke', lv: 0.6, pan: -0.25, rev: 0.25 },
    strings: { p: 'strings', lv: 0.45, rev: 0.5 },
    harp: { p: 'harp', lv: 0.5, pan: 0.35, rev: 0.45, echo: 0.2 },
    glock: { p: 'glock', lv: 0.4, pan: 0.3, rev: 0.5, echo: 0.35 },
    bass: { p: 'pbass', lv: 0.8 },
    kick: { p: 'kick', lv: 0.4 },
    snare: { p: 'snare', lv: 0.3, rev: 0.25 },
    shaker: { p: 'shaker', lv: 0.18, pan: 0.3 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'flute', n: MEL_A },
        { i: 'uke', pat: '. c . c . c c .', ctr: 64, vc: 3, v: 0.5 },
        { i: 'strings', pad: 3, ctr: 62, v: 0.45 },
        { i: 'bass', pat: '1 . 5 . 1 . 5 .', lo: 40, v: 0.75 },
        { i: 'shaker', hits: SHAKE },
        { i: 'glock', n: sparkle(3, 8, DROPS, 1), res: 16, v: 0.4 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'flute', n: MEL_A },
        { i: 'harp', pat: '1 5 8 5 1 5 8 5', lo: 55, v: 0.4 },
        { i: 'uke', pat: '. c . c . c c .', ctr: 64, vc: 3, v: 0.5 },
        { i: 'strings', pad: 4, ctr: 62, v: 0.5 },
        { i: 'bass', pat: '1 . 5 . 1 . 5 .', lo: 40, v: 0.8 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: SNARE },
        { i: 'shaker', hits: SHAKE },
        { i: 'glock', n: sparkle(17, 8, DROPS, 2), res: 16, v: 0.4 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'flute', n: MEL_B },
        { i: 'strings', n: MEL_B, tr: -12, v: 0.3 },
        { i: 'harp', pat: '1 5 8 9 8 5 1 5', lo: 55, v: 0.45 },
        { i: 'uke', pat: '. c . c . c c .', ctr: 64, vc: 3, v: 0.5 },
        { i: 'bass', pat: '1 . 5 . 1 . 5 .', lo: 40, v: 0.8 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: SNARE },
        { i: 'shaker', hits: SHAKE },
        { i: 'glock', n: sparkle(29, 8, DROPS, 2), res: 16, v: 0.4 },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'flute', n: MEL_A },
        { i: 'glock', n: MEL_A, tr: 12, v: 0.3 },
        { i: 'harp', pat: '1 5 8 5 1 5 8 5', lo: 55, v: 0.45 },
        { i: 'uke', pat: '. c . c . c c .', ctr: 64, vc: 3, v: 0.5 },
        { i: 'strings', pad: 4, ctr: 62, v: 0.5 },
        { i: 'bass', pat: '1 . 5 . 1 . 5 .', lo: 40, v: 0.8 },
        { i: 'kick', hits: seq(rep(KICK, 7), 'x . . . x . x . x . x . x x x x') },
        { i: 'snare', hits: SNARE },
        { i: 'shaker', hits: SHAKE },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
