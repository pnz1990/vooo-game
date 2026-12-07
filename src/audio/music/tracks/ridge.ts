import type { SongDef } from '../song';
import { R16, ending, rep, seq } from './util';

/** "Ember Ridge": E minor, 140 BPM. Driving bass, guitar ostinato, heroic square lead. */

const MEL_A = `
  E5 - - B4 E5 F#5 G5 - | E5 - - - . . G5 A5 | B5 - A5 G5 D5 - G5 - | F#5 - - - - - E5 F#5 |
  G5 - - E5 B4 - E5 F#5 | G5 - A5 - B5 - C6 - | C6 - B5 A5 E5 - A5 - | B5 - - - D#5 - F#5 -`;
const MEL_B = `
  G5 - E5 - G5 - C6 - | A5 - F#5 - A5 - D6 - | B5 - - - A5 - - - | G5 - - - E5 - - - |
  E5 - G5 - C6 - B5 - | A5 - F#5 - D5 - F#5 - | G5 - B5 - C6 - E6 - | F#5 - E5 - D#5 - B4 -`;

const CH_A = 'Em | C | G | D | Em | C | Am | B';
const CH_B = 'C | D | G D | Em | C | D | Em C | B';

const KICK_A = 'x . . . . . . x x . x . . . . .';
const KICK_B = 'x . . . x . . . x . . . x . . x';
const SNARE = '. . . . x . . . . . . . x . . .';
const HAT8 = 'o . g . o . g . o . g . o . g .';
const HAT16 = 'o g g g o g g g o g g g o g g g';
const HIT = 'x . . . . . . . . . . . . . . .';
const TOMS_HI = '. . . . . . . . x . x . . . . .';
const TOMS_LO = '. . . . . . . . . . . . x x x x';

export const ridge: SongDef = {
  bpm: 140,
  gain: 0.78,
  echo: { beats: 0.75, fb: 0.25 },
  inst: {
    lead: { p: 'lead', lv: 0.8, rev: 0.28, echo: 0.15, hum: 4 },
    gtr: { p: 'gtr', lv: 0.45, pan: -0.32, rev: 0.22 },
    brass: { p: 'brass', lv: 0.4, pan: 0.18, rev: 0.3 },
    pad: { p: 'pad', lv: 0.45, rev: 0.45 },
    bass: { p: 'pbass', lv: 0.8 },
    kick: { p: 'kick', lv: 0.6 },
    snare: { p: 'snare', lv: 0.42, rev: 0.15 },
    hat: { p: 'hat', lv: 0.28, pan: 0.3 },
    tomH: { p: 'tom', lv: 0.45, pan: 0.25, rev: 0.2 },
    tomL: { p: 'tom', lv: 0.5, pan: -0.25, rev: 0.2 },
    crash: { p: 'crash', lv: 0.22, rev: 0.2 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'lead', n: MEL_A, v: 0.75 },
        { i: 'pad', pad: 3, ctr: 60, v: 0.6 },
        { i: 'bass', pat: '1 . 1 1 8 . 1 5', lo: 40, gate: 0.85 },
        { i: 'kick', hits: KICK_A },
        { i: 'hat', hits: HAT8 },
        { i: 'snare', hits: seq(rep(R16, 4), rep(SNARE, 4)) },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'lead', n: MEL_A },
        { i: 'gtr', pat: '1 5 8 5 9 5 8 5', res: 16, lo: 52, v: 0.65 },
        { i: 'pad', pad: 3, ctr: 60, v: 0.55 },
        { i: 'bass', pat: '1 . 1 1 8 . 1 5', lo: 40, gate: 0.85 },
        { i: 'kick', hits: KICK_A },
        { i: 'snare', hits: SNARE },
        { i: 'hat', hits: HAT8 },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
        { i: 'tomH', hits: ending(8, R16, TOMS_HI), m: 52 },
        { i: 'tomL', hits: ending(8, R16, TOMS_LO), m: 45 },
      ],
    },
    B1: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'lead', n: MEL_B },
        { i: 'brass', pat: 'c . . c . . c .', ctr: 62, vc: 3, v: 0.55 },
        { i: 'gtr', pat: '1 5 8 5 9 5 8 5', res: 16, lo: 52, v: 0.6 },
        { i: 'pad', pad: 4, ctr: 62, v: 0.55 },
        { i: 'bass', pat: '1 1 1 1 1 1 8 5', lo: 40, gate: 0.8 },
        { i: 'kick', hits: KICK_B },
        { i: 'snare', hits: SNARE },
        { i: 'hat', hits: HAT16, v: 0.7 },
      ],
    },
    B2: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'lead', n: MEL_B },
        { i: 'lead', n: MEL_B, tr: -12, v: 0.4 },
        { i: 'brass', pat: 'c . . c . . c .', ctr: 62, vc: 3, v: 0.6 },
        { i: 'gtr', pat: '1 5 8 5 9 5 8 5', res: 16, lo: 52, v: 0.65 },
        { i: 'pad', pad: 4, ctr: 62, v: 0.55 },
        { i: 'bass', pat: '1 1 1 1 1 1 8 5', lo: 40, gate: 0.8 },
        { i: 'kick', hits: KICK_B },
        { i: 'snare', hits: ending(8, SNARE, '. . . . x . . . x . x . x x x x') },
        { i: 'hat', hits: HAT16, v: 0.75 },
        { i: 'crash', hits: seq(HIT, rep(R16, 3), HIT, rep(R16, 3)) },
      ],
    },
  },
  order: ['A1', 'A2', 'B1', 'B2'],
};
