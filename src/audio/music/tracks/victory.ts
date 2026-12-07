import type { SongDef } from '../song';
import { R16, ending, rep, seq } from './util';

/** "Victory!": C major, 120 BPM. Brass fanfare, then a gentle flute reprise that loops back. */

const MEL_A = `
  C5 . C5 C5 G5 - - - | E5 - G5 - C6 - - - | A5 - - - C6 - A5 - | G5 - - - F5 - D5 - |
  E5 . E5 E5 G5 - - - | A5 - G5 - E5 - C5 - | F5 - A5 - G5 - B5 - | C6 - - - - - . .`;
const MEL_B = `
  A5 - - - G5 - F5 - | D5 - - - G5 - - - | G5 - - - E5 - B4 - | C5 - - - E5 - A5 - |
  A5 - - - C6 - A5 - | G5 - - - D5 - B4 - | C5 - E5 - G5 - E5 - | D5 - - - G4 - - -`;

const CH_A = 'C | C | F | G | C | Am | F G | C';
const CH_B = 'F | G | Em | Am | F | G | C | G';

const HIT = 'x . . . . . . . . . . . . . . .';
const ROLL = '. . . . . . . . g g o o o x x x';

export const victory: SongDef = {
  bpm: 120,
  gain: 0.91,
  echo: { beats: 0.75, fb: 0.25 },
  inst: {
    brass: { p: 'brass', lv: 0.8, rev: 0.35, hum: 3 },
    horn: { p: 'horn', lv: 0.5, pan: -0.2, rev: 0.35 },
    glock: { p: 'glock', lv: 0.32, pan: 0.35, rev: 0.45, echo: 0.2 },
    flute: { p: 'flute', lv: 0.75, pan: 0.1, rev: 0.4, echo: 0.2, hum: 5 },
    harp: { p: 'harp', lv: 0.5, pan: -0.3, rev: 0.4 },
    str: { p: 'strings', lv: 0.6, rev: 0.5 },
    bass: { p: 'bass', lv: 0.75 },
    kick: { p: 'kick', lv: 0.5 },
    snare: { p: 'snare', lv: 0.32, rev: 0.25 },
    shaker: { p: 'shaker', lv: 0.18, pan: 0.3 },
    timp: { p: 'timp', lv: 0.6, rev: 0.3 },
    crash: { p: 'crash', lv: 0.24, rev: 0.3 },
  },
  sec: {
    A: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'brass', n: MEL_A },
        { i: 'glock', n: MEL_A, tr: 12, v: 0.5 },
        { i: 'horn', pat: 'c - - - c - - -', ctr: 60, vc: 3, v: 0.55 },
        { i: 'str', pad: 3, ctr: 64, v: 0.5 },
        { i: 'bass', pat: '1 - - 5 1 - 5 -', lo: 36, v: 0.75 },
        { i: 'kick', hits: 'x . . . . . . . x . . . . . . .' },
        { i: 'snare', hits: ending(8, '. . . . x . . . . . . . x . g g', ROLL) },
        { i: 'timp', pat: '1 . . . . . . . 5 . . . . . . .', res: 16, lo: 36, v: 0.6 },
        { i: 'crash', hits: seq(HIT, rep(R16, 3), HIT, rep(R16, 3)) },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'flute', n: MEL_B },
        { i: 'harp', pat: '1 5 8 9 0 9 8 5', lo: 48, v: 0.55 },
        { i: 'str', pad: 4, ctr: 64, v: 0.55 },
        { i: 'glock', n: seq(rep('. . . . . . . . . . . . . . . .', 3), 'E6 . . . . . . . G6 . . . . . . .', rep(R16, 3), 'D6 . . . G6 . . . B6 . . . D7 . . .'), res: 16, v: 0.5 },
        { i: 'bass', pat: '1 - - - 5 - - -', lo: 36, v: 0.7 },
        { i: 'kick', hits: 'x . . . . . . . x . . . . . . .', v: 0.7 },
        { i: 'shaker', hits: 'g . o . g . o . g . o . g . o .' },
        { i: 'snare', hits: ending(8, R16, ROLL) },
      ],
    },
  },
  order: ['A', 'B'],
};
