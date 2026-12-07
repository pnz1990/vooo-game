import type { SongDef } from '../song';
import { R16, ending, rep, seq } from './util';

/** "Hero's Welcome": F major, 100 BPM. Gentle horn theme over harp and strings. */

const MEL_A = `
  F4 - C5 - - - F5 - | E5 - D5 C5 D5 - - - | D5 - A4 - D5 - F5 - | D5 - C5 Bb4 C5 - - - |
  F4 - C5 - - - F5 G5 | A5 - G5 F5 G5 - E5 C5 | D5 - F5 - E5 - G5 - | F5 - - - - - . .`;
const MEL_B = `
  D5 - - C5 D5 - F5 - | E5 - - D5 E5 - G5 - | A5 - G5 - E5 - C5 - | F5 - E5 - D5 - - - |
  Bb4 - D5 - G5 - - F5 | E5 - G5 - C6 - - - | Bb5 - A5 - G5 - E5 - | G5 - - - - - C5 -`;
/** Answering line for the last A: sits a third/sixth under the melody. */
const COUNTER = `
  A4 - - - - - C5 - | C5 - - - G4 - - - | F4 - - - A4 - - - | F4 - - - D4 - - - |
  A4 - - - - - C5 - | C5 - - - C5 - - - | Bb4 - - - C5 - - - | A4 - - - - - . .`;

const CH_A = 'F | C | Dm | Bb | F | C | Bb C | F';
const CH_B = 'Bb | C | Am | Dm | Gm | C | Bb C | C';

const KICK = 'x . . . . . . . x . . . . . . .';
const SNARE = '. . . . . . . . o . . . . . . .';
const SHAKE = 'g . o . g . o . g . o . g . o .';
const ROLL = '. . . . . . . . g g g g o o x x';
const HIT = 'x . . . . . . . . . . . . . . .';

export const title: SongDef = {
  bpm: 100,
  gain: 0.84,
  echo: { beats: 0.75, fb: 0.3 },
  inst: {
    horn: { p: 'horn', lv: 0.9, rev: 0.35, hum: 6 },
    flute: { p: 'flute', lv: 0.85, pan: 0.1, rev: 0.4, echo: 0.18, hum: 6 },
    harp: { p: 'harp', lv: 0.7, pan: -0.3, rev: 0.4 },
    glock: { p: 'glock', lv: 0.28, pan: 0.35, rev: 0.45, echo: 0.2 },
    str: { p: 'strings', lv: 1.0, rev: 0.5 },
    cello: { p: 'horn', lv: 0.45, pan: -0.15, rev: 0.4, hum: 6 },
    bass: { p: 'bass', lv: 0.75 },
    kick: { p: 'kick', lv: 0.5 },
    snare: { p: 'snare', lv: 0.28, rev: 0.3 },
    shaker: { p: 'shaker', lv: 0.2, pan: 0.3 },
    timp: { p: 'timp', lv: 0.55, rev: 0.3 },
    crash: { p: 'crash', lv: 0.2, rev: 0.3 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'flute', n: MEL_A, v: 0.75 },
        { i: 'harp', pat: '1 5 8 9 0 9 8 5', lo: 48, v: 0.55 },
        { i: 'str', pad: 3, ctr: 60, v: 0.55 },
        { i: 'bass', pat: '1 - - - 5 - - -', lo: 36, v: 0.65 },
        { i: 'timp', hits: seq(HIT, R16, R16, R16, HIT, R16, R16, R16), m: 41, v: 0.6 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'horn', n: MEL_A },
        { i: 'harp', pat: '1 5 8 9 0 9 8 5', lo: 48, v: 0.6 },
        { i: 'str', pad: 3, ctr: 60, v: 0.65 },
        { i: 'bass', pat: '1 - - 1 5 - 1 -', lo: 36, v: 0.75 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: SNARE },
        { i: 'shaker', hits: SHAKE },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
        { i: 'timp', hits: ending(8, R16, ROLL), m: 41 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'horn', n: MEL_B },
        { i: 'flute', n: MEL_B, tr: -12, v: 0.45 },
        { i: 'harp', pat: '1 5 8 5 9 5 8 5', res: 16, lo: 48, v: 0.45 },
        { i: 'str', pad: 4, ctr: 62, v: 0.7 },
        { i: 'bass', pat: '1 - 1 - 5 - 8 -', lo: 34, v: 0.75 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: SNARE },
        { i: 'shaker', hits: 'g o o o g o o o g o o o g o o o', v: 0.7 },
        { i: 'timp', pat: '1 . . . . . . . . . . . . . . .', res: 16, lo: 34, v: 0.55 },
        { i: 'timp', hits: ending(8, R16, ROLL), m: 36, v: 0.7 },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'horn', n: MEL_A },
        { i: 'glock', n: MEL_A, tr: 12, v: 0.55 },
        { i: 'cello', n: COUNTER, tr: -12, v: 0.7 },
        { i: 'harp', pat: '1 5 8 9 0 9 8 5', lo: 48, v: 0.6 },
        { i: 'str', pad: 4, ctr: 62, v: 0.7 },
        { i: 'bass', pat: '1 - - 1 5 - 1 -', lo: 36, v: 0.8 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: ending(8, SNARE, '. . . . . . . . o . . . o g o o') },
        { i: 'shaker', hits: SHAKE },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
        { i: 'timp', pat: '1 . . . . . . . . . . . . . . .', res: 16, lo: 36, v: 0.5 },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
