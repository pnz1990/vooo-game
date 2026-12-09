import type { SongDef } from '../song';
import { rep, seq, sparkle } from './util';

/** "Lanterns in the Deep": C# minor, 68 BPM. A sub drone, cold strings and slow harp ripples, a
 *  lonely celesta melody, glockenspiel glints like living lights and a soft timpani heartbeat:
 *  hushed, wide and a little frightening, the darkest water in the world. */

const MEL_A = `
  G#5 - - - - - E5 - | F#5 - - - - - - - | C#5 - - - E5 - G#5 - | F#5 - - - - - . . |
  G#5 - - - - - B5 - | A5 - - - G#5 - E5 - | F#5 - - - - - D#5 - | C#5 - - - - - . .`;
const MEL_B = `
  E5 - - - - - F#5 - | G#5 - - - B5 - - - | A5 - - - G#5 - F#5 - | E5 - - - - - - - |
  C#6 - - - B5 - A5 - | G#5 - - - - - E5 - | F#5 - - - D#5 - - - | G#5 - - - - - - -`;

const CH_A = 'C#m | Amaj7 | C#m | G#m | C#m | Amaj7 | F#m | G#7sus4';
const CH_B = 'Amaj7 | E | F#m | C#m | Amaj7 | E | F#m7 | G#7sus4';

const GLINTS = ['G#6', 'C#7', 'E7', 'B6', 'D#7'];
const BEAT = 'x . . . . . . . o . . . . . . .';

export const deep: SongDef = {
  bpm: 68,
  gain: 1.2,
  echo: { beats: 1.5, fb: 0.5, lp: 2000 },
  inst: {
    celesta: { p: 'celesta', lv: 0.6, pan: 0.15, rev: 0.75, echo: 0.5, hum: 6 },
    harp: { p: 'harp', lv: 0.42, pan: -0.3, rev: 0.7, echo: 0.35 },
    strings: { p: 'strings', lv: 0.42, rev: 0.75 },
    pad: { p: 'pad', lv: 0.5, rev: 0.8 },
    glock: { p: 'glock', lv: 0.22, pan: 0.4, rev: 0.8, echo: 0.55 },
    sub: { p: 'sub', lv: 0.7 },
    timp: { p: 'timp', lv: 0.35, rev: 0.5 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'pad', pad: 4, ctr: 56, v: 0.5 },
        { i: 'sub', pat: '1 . . . . . . .', lo: 25, v: 0.75 },
        { i: 'harp', pat: '1 5 8 . . . . .', lo: 49, v: 0.35 },
        { i: 'glock', n: sparkle(31, 8, GLINTS, 1), res: 16, v: 0.3 },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'celesta', n: MEL_A },
        { i: 'pad', pad: 4, ctr: 56, v: 0.45 },
        { i: 'strings', pad: 3, ctr: 52, v: 0.35 },
        { i: 'sub', pat: '1 . . . . . . .', lo: 25, v: 0.75 },
        { i: 'harp', pat: '1 5 8 . 9 . 8 .', lo: 49, v: 0.35 },
        { i: 'timp', hits: BEAT, m: 37 },
        { i: 'glock', n: sparkle(37, 8, GLINTS, 1), res: 16, v: 0.25 },
      ],
    },
    B: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'celesta', n: MEL_B },
        { i: 'strings', pad: 4, ctr: 55, v: 0.45 },
        { i: 'sub', pat: '1 . . . 5 . . .', lo: 25, v: 0.75 },
        { i: 'harp', pat: '1 5 8 9 8 5 . .', lo: 49, v: 0.35 },
        { i: 'timp', hits: seq(rep(BEAT, 7), 'x . . . o . . . o . . . o . o .'), m: 37 },
        { i: 'glock', n: sparkle(41, 8, GLINTS, 2), res: 16, v: 0.22 },
      ],
    },
    A3: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'celesta', n: MEL_A },
        { i: 'glock', n: MEL_A, tr: 12, v: 0.15 },
        { i: 'pad', pad: 4, ctr: 56, v: 0.45 },
        { i: 'strings', pad: 3, ctr: 52, v: 0.4 },
        { i: 'sub', pat: '1 . . . . . . .', lo: 25, v: 0.75 },
        { i: 'harp', pat: '1 5 8 . 9 . 8 .', lo: 49, v: 0.35 },
        { i: 'timp', hits: BEAT, m: 37 },
      ],
    },
  },
  order: ['A1', 'A2', 'B', 'A3'],
};
