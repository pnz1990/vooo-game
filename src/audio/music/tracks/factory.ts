import type { SongDef } from '../song';
import { R16, ending, loop, rep, seq } from './util';

/** "Banana Factory": C mixolydian funk, 108 BPM, swung 16ths. Xylophone, clav, squelchy bass, clanks. */

const MEL_A = `
  C5 . E5 G5 A5 . G5 . | A5 . G5 . F5 . Eb5 . | C5 . E5 G5 A5 . G5 . | C6 . A5 . F5 . . . |
  E5 . G5 . A5 . C6 . | F#5 . A5 . C6 . A5 . | A5 . F5 . Eb5 . C5 . | D5 . F5 . G5 . B4 .`;
const MEL_B = `
  F5 - - . A5 . C6 . | Eb6 - C6 . A5 . F5 . | E5 - - . G5 . Bb5 . | C6 - Bb5 . G5 . E5 . |
  F#5 - - . A5 . C6 . | B5 - - . D6 . F6 . | E6 . C6 . G5 . E5 . | G5 . F5 . D5 . B4 .`;

const CH_A = 'C7 | F7 | C7 | F7 | Am7 | D7 | F7 | G7';
const CH_B = 'F7 | F7 | C7 | C7 | D7 | G7 | C7 | G7';

const BASS = '1 . . 1 . . 8 . 1 . . 7 . 5 . 8';
const CLAV = '. . c . . c . . . . c . . c . c';
const KICK = 'x . . . . . . x . . x . . . . .';
const SNARE = '. . . . x . . . . . . . x . . g';
const HAT = 'o g o g o g o g o g o g o g o g';
const CLANK2 = seq('. . . . . . x . . . . . . . . .', '. . . . . . . . . . x . . . x .');
const PIPE2 = seq(R16, '. . . . . . . . . . . . . x . .');
const STAB = seq('. . . . . . . . . . . . . . c .', R16);
const FILL = '. . . . x . . . x . x x . x x x';
const HIT = 'x . . . . . . . . . . . . . . .';

export const factory: SongDef = {
  bpm: 108,
  swing: 0.16,
  gain: 1.17,
  echo: { beats: 0.5, fb: 0.22, lp: 3000 },
  inst: {
    xylo: { p: 'xylo', lv: 1.15, pan: -0.08, rev: 0.18, echo: 0.12, hum: 3 },
    clav: { p: 'clav', lv: 0.4, pan: 0.3, rev: 0.08, choke: true },
    brass: { p: 'brass', lv: 0.45, rev: 0.25 },
    bass: { p: 'funk', lv: 0.85 },
    kick: { p: 'kick', lv: 0.65 },
    snare: { p: 'snare', lv: 0.42, rev: 0.12 },
    hat: { p: 'hat', lv: 0.24, pan: 0.25 },
    clank: { p: 'clank', lv: 0.32, pan: -0.38, rev: 0.25 },
    pipe: { p: 'pipe', lv: 0.28, pan: 0.42, rev: 0.3, echo: 0.3 },
    wood: { p: 'wood', lv: 0.26, pan: -0.2 },
    steam: { p: 'steam', lv: 0.18, pan: 0.45, rev: 0.2 },
    crash: { p: 'crash', lv: 0.2, rev: 0.2 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'xylo', n: MEL_A },
        { i: 'bass', pat: BASS, res: 16, lo: 36, gate: 0.6 },
        { i: 'clav', pat: CLAV, res: 16, ctr: 62, vc: 3, gate: 0.6, v: 0.65 },
        { i: 'kick', hits: KICK },
        { i: 'hat', hits: HAT },
        { i: 'wood', hits: 'x . . . x . . . x . . . x . . .', v: 0.5 },
        { i: 'steam', hits: ending(8, R16, '. . . . . . . . x . . . . . . .') },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'xylo', n: MEL_A },
        { i: 'brass', pat: STAB, res: 16, ctr: 64, vc: 3, v: 0.6 },
        { i: 'bass', pat: BASS, res: 16, lo: 36, gate: 0.6 },
        { i: 'clav', pat: CLAV, res: 16, ctr: 62, vc: 3, gate: 0.6, v: 0.65 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: ending(8, SNARE, FILL) },
        { i: 'hat', hits: HAT },
        { i: 'clank', hits: loop(CLANK2, 2, 8) },
        { i: 'pipe', hits: loop(PIPE2, 2, 8), m: 79 },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'xylo', n: MEL_B },
        { i: 'brass', n: MEL_B, tr: -12, v: 0.45 },
        { i: 'bass', pat: BASS, res: 16, lo: 36, gate: 0.6 },
        { i: 'clav', pat: CLAV, res: 16, ctr: 62, vc: 3, gate: 0.6, v: 0.6 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: SNARE },
        { i: 'hat', hits: HAT },
        { i: 'clank', hits: loop(CLANK2, 2, 8) },
        { i: 'pipe', hits: loop(seq('. . . . . . . . . . x . . . . .', '. . x . . . . . . . . . . . x .'), 2, 8), m: 84 },
        { i: 'steam', hits: ending(8, R16, '. . . . . . . . x . . . . . . .') },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'xylo', n: MEL_A },
        { i: 'xylo', n: MEL_A, tr: 12, v: 0.35 },
        { i: 'brass', pat: STAB, res: 16, ctr: 64, vc: 3, v: 0.65 },
        { i: 'bass', pat: BASS, res: 16, lo: 36, gate: 0.6 },
        { i: 'clav', pat: CLAV, res: 16, ctr: 62, vc: 3, gate: 0.6, v: 0.65 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: ending(8, SNARE, FILL) },
        { i: 'hat', hits: HAT },
        { i: 'clank', hits: loop(CLANK2, 2, 8) },
        { i: 'pipe', hits: loop(PIPE2, 2, 8), m: 79 },
        { i: 'wood', hits: 'x . . . x . . . x . . . x . . .', v: 0.4 },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
