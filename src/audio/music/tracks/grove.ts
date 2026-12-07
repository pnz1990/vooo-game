import type { SongDef } from '../song';
import { R16, rep, seq, sparkle } from './util';

/** "Lantern Grove": C major pentatonic, 84 BPM, lazy swing. Koto, e-piano, firefly bells, soft pads. */

const MEL_A = `
  E5 - - G5 A5 - G5 E5 | D5 - - - E5 - - - | C5 - D5 - A4 - - G4 | A4 - - - - - . . |
  E5 - - G5 A5 - C6 - | D6 - - C6 A5 - G5 - | A5 - G5 E5 D5 - E5 - | D5 - - - - - . .`;
const MEL_B = `
  A5 - - - G5 - - - | E5 - - - D5 - E5 G5 | A5 - - - C6 - - - | D6 - - - - - - - |
  E6 - - D6 C6 - A5 - | G5 - - - E5 - D5 - | C5 - D5 - E5 - G5 - | A5 - - - G5 - - -`;

const CH_A = 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | Gsus4';
const CH_B = 'Dm7 | Em7 | Fmaj7 | G | Am7 | Em7 | Fmaj7 | Gsus4 G';

const FIREFLIES = ['C6', 'D6', 'E6', 'G6', 'A6', 'C7'];
const KICK = 'x . . . . . . . . . x . . . . .';
const SNAP = '. . . . x . . . . . . . x . . .';
const SHAKE = 'g . o . g . o . g . o . g . o .';

export const grove: SongDef = {
  bpm: 84,
  swing: 0.12,
  gain: 1.27,
  echo: { beats: 0.75, fb: 0.38, lp: 2200 },
  inst: {
    koto: { p: 'koto', lv: 1.4, pan: -0.12, rev: 0.4, echo: 0.3, hum: 6 },
    flute: { p: 'flute', lv: 0.7, pan: 0.12, rev: 0.45, echo: 0.25, hum: 6 },
    bell: { p: 'bell', lv: 0.32, pan: 0.4, rev: 0.6, echo: 0.4 },
    ep: { p: 'epiano', lv: 0.55, pan: 0.1, rev: 0.3, hum: 8 },
    pad: { p: 'pad', lv: 0.45, rev: 0.55 },
    harp: { p: 'harp', lv: 0.45, pan: -0.35, rev: 0.45, echo: 0.15 },
    bass: { p: 'sub', lv: 0.75 },
    kick: { p: 'kick', lv: 0.35 },
    snap: { p: 'snap', lv: 0.28, pan: 0.15, rev: 0.35 },
    shaker: { p: 'shaker', lv: 0.16, pan: 0.3 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'koto', n: MEL_A },
        { i: 'ep', pat: 'c - - - - c - -', ctr: 62, vc: 4, v: 0.55 },
        { i: 'bass', pat: '1 - - - - - 5 -', lo: 36, v: 0.7 },
        { i: 'bell', n: sparkle(3, 8, FIREFLIES, 1), res: 16, v: 0.45 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'koto', n: MEL_A },
        { i: 'ep', pat: 'c - - - - c - -', ctr: 62, vc: 4, v: 0.55 },
        { i: 'pad', pad: 3, ctr: 64, v: 0.5 },
        { i: 'bass', pat: '1 - - - - - 5 -', lo: 36, v: 0.75 },
        { i: 'kick', hits: KICK },
        { i: 'snap', hits: SNAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'bell', n: sparkle(11, 8, FIREFLIES, 2), res: 16, v: 0.45 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'flute', n: MEL_B },
        { i: 'harp', pat: '1 5 8 9 0 9 8 5', lo: 48, v: 0.55 },
        { i: 'ep', pat: 'c - - - . . c -', ctr: 62, vc: 4, v: 0.5 },
        { i: 'pad', pad: 4, ctr: 64, v: 0.55 },
        { i: 'bass', pat: '1 - - - 5 - - -', lo: 36, v: 0.75 },
        { i: 'kick', hits: KICK },
        { i: 'snap', hits: SNAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'bell', n: sparkle(23, 8, FIREFLIES, 2), res: 16, v: 0.4 },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'koto', n: MEL_A },
        { i: 'flute', n: MEL_A, tr: -12, v: 0.45 },
        { i: 'harp', pat: '1 5 8 5 9 5 8 5', res: 16, lo: 48, v: 0.35 },
        { i: 'ep', pat: 'c - - - - c - -', ctr: 62, vc: 4, v: 0.5 },
        { i: 'pad', pad: 4, ctr: 64, v: 0.5 },
        { i: 'bass', pat: '1 - - - - - 5 -', lo: 36, v: 0.75 },
        { i: 'kick', hits: seq(rep(KICK, 7), R16) },
        { i: 'snap', hits: SNAP },
        { i: 'shaker', hits: SHAKE },
        { i: 'bell', n: sparkle(31, 8, FIREFLIES, 3), res: 16, v: 0.4 },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
