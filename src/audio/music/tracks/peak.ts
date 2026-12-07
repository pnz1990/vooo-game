import type { SongDef } from '../song';
import { R16, ending, rep, seq } from './util';

/** "Volcano Peak": D minor, 120 BPM. Galloping strings, taiko and toms, horn theme, celesta glints. */

const MEL_A = `
  D5 - - - A4 - D5 E5 | F5 - - - - - E5 D5 | E5 - - - G5 - - - | D5 - - - - - . . |
  D5 - - - A4 - D5 E5 | F5 - - - G5 - A5 - | Bb5 - - - A5 - G5 - | A5 - - - C#5 - E5 -`;
const MEL_B = `
  G5 - - - D5 - G5 A5 | Bb5 - - - F5 - - - | A5 - - - C6 - A5 - | G5 - - - - - E5 - |
  D5 - G5 - Bb5 - D6 - | D6 - C6 - Bb5 - F5 - | G5 - - - Bb5 - - - | A5 - - - - - E5 -`;

const CH_A = 'Dm | Bb | C | Dm | Dm | Bb | Gm | A';
const CH_B = 'Gm | Bb | F | C | Gm | Bb | Eb | A';

const GALLOP = '1 . 1 1 5 . 1 1 8 . 1 1 5 . 1 1';
const TAIKO = 'x . . . . . . . x . . x . . . .';
const TOM_L = '. . . . . . o . . . . . . . o .';
const TOM_H = '. . . o . . . . . . . . . o . .';
const FILL_H = '. . . . . . . . x . x . x . x .';
const FILL_L = '. . . . . . . . . x . x . x . x';
const SNARE = '. . . . x . . . . . . . x . . .';
const HIT = 'x . . . . . . . . . . . . . . .';

export const peak: SongDef = {
  bpm: 120,
  gain: 0.67,
  inst: {
    horn: { p: 'horn', lv: 0.95, rev: 0.4, hum: 5 },
    stac: { p: 'stacc', lv: 0.7, pan: -0.2, rev: 0.22 },
    str: { p: 'strings', lv: 0.65, rev: 0.5 },
    cel: { p: 'celesta', lv: 0.35, pan: 0.35, rev: 0.5 },
    brass: { p: 'brass', lv: 0.4, pan: 0.15, rev: 0.35 },
    bass: { p: 'bass', lv: 0.8 },
    taiko: { p: 'taiko', lv: 0.75, rev: 0.25 },
    tomL: { p: 'tom', lv: 0.5, pan: -0.25, rev: 0.2 },
    tomH: { p: 'tom', lv: 0.45, pan: 0.25, rev: 0.2 },
    snare: { p: 'snare', lv: 0.3, rev: 0.25 },
    shaker: { p: 'shaker', lv: 0.18, pan: 0.3 },
    crash: { p: 'crash', lv: 0.22, rev: 0.3 },
    timp: { p: 'timp', lv: 0.5, rev: 0.3 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'horn', n: MEL_A, v: 0.75 },
        { i: 'stac', pat: GALLOP, res: 16, lo: 50, v: 0.6 },
        { i: 'str', pad: 3, ctr: 57, v: 0.55 },
        { i: 'bass', pat: '1 - - 1 - - 1 -', lo: 38, v: 0.75 },
        { i: 'taiko', hits: TAIKO },
        { i: 'timp', hits: seq(HIT, rep(R16, 3), HIT, rep(R16, 3)), m: 38 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'horn', n: MEL_A },
        { i: 'cel', pat: '8 5 3 5', res: 4, lo: 62, v: 0.6 },
        { i: 'stac', pat: GALLOP, res: 16, lo: 50, v: 0.65 },
        { i: 'str', pad: 3, ctr: 57, v: 0.55 },
        { i: 'bass', pat: '1 - - 1 - - 1 -', lo: 38, v: 0.8 },
        { i: 'taiko', hits: TAIKO },
        { i: 'tomL', hits: ending(8, TOM_L, FILL_L), m: 41 },
        { i: 'tomH', hits: ending(8, TOM_H, FILL_H), m: 48 },
        { i: 'snare', hits: SNARE },
        { i: 'shaker', hits: 'o g g g o g g g o g g g o g g g' },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'horn', n: MEL_B },
        { i: 'brass', pat: 'c . . . . . c .', ctr: 60, vc: 3, v: 0.55 },
        { i: 'stac', pat: GALLOP, res: 16, lo: 50, v: 0.6 },
        { i: 'str', pad: 4, ctr: 60, v: 0.6 },
        { i: 'bass', pat: '1 - - 1 - - 1 -', lo: 38, v: 0.8 },
        { i: 'taiko', hits: TAIKO },
        { i: 'tomL', hits: ending(8, TOM_L, FILL_L), m: 41 },
        { i: 'tomH', hits: ending(8, TOM_H, FILL_H), m: 48 },
        { i: 'snare', hits: SNARE },
        { i: 'shaker', hits: 'o g g g o g g g o g g g o g g g' },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'horn', n: MEL_A },
        { i: 'cel', n: MEL_A, tr: 12, v: 0.4 },
        { i: 'brass', pat: 'c . . . . . c .', ctr: 60, vc: 3, v: 0.5 },
        { i: 'stac', pat: GALLOP, res: 16, lo: 50, v: 0.65 },
        { i: 'str', pad: 4, ctr: 60, v: 0.6 },
        { i: 'bass', pat: '1 - - 1 - - 1 -', lo: 38, v: 0.8 },
        { i: 'taiko', hits: TAIKO },
        { i: 'tomL', hits: ending(8, TOM_L, FILL_L), m: 41 },
        { i: 'tomH', hits: ending(8, TOM_H, FILL_H), m: 48 },
        { i: 'snare', hits: ending(8, SNARE, '. . . . x . . . x g x g x x x x') },
        { i: 'shaker', hits: 'o g g g o g g g o g g g o g g g' },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
        { i: 'timp', pat: '1 . . . . . . . . . . . . . . .', res: 16, lo: 36, v: 0.6 },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
