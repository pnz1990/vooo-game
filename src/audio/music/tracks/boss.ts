import type { SongDef } from '../song';
import { R16, ending, rep, seq } from './util';

/** "Boss Bounce": A minor, 160 BPM. Four-on-the-floor, octave bass, synth arps, brass stabs. Urgent but fun. */

const MEL_A = `
  E5 - E5 . A5 - G5 - | F5 - E5 - C5 - - - | E5 - E5 . G5 - E5 - | D5 - - - B4 - - - |
  E5 - E5 . A5 - B5 - | C6 - B5 - A5 - F5 - | G5 - - - D5 - G5 - | G#5 - - - E5 - B4 -`;
const MEL_B = `
  A5 . A5 . C6 - A5 - | B5 . B5 . D6 - B5 - | C6 - G5 - E5 - G5 - | A5 - - - E5 - - - |
  F5 . F5 . A5 - D6 - | D6 - C6 - B5 - G5 - | G#5 - - - B5 - - - | E6 - D6 - B5 - G#5 -`;

const CH_A = 'Am | F | C | G | Am | F | G | E';
const CH_B = 'F | G | C | Am | Dm | G | E | E';

const KICK = 'x . . . x . . . x . . . x . . .';
const SNARE = '. . . . x . . . . . . . x . . .';
const HAT = '. . o . . . o . . . o . . . o .';
const HAT16 = 'g g o g g g o g g g o g g g o g';
const FILL_S = '. . . . x . . . x . x . x x x x';
const FILL_T = '. . . . . . . . . . . . x x x x';
const HIT = 'x . . . . . . . . . . . . . . .';

export const boss: SongDef = {
  bpm: 160,
  gain: 0.78,
  echo: { beats: 0.75, fb: 0.2 },
  inst: {
    lead: { p: 'lead', lv: 0.75, rev: 0.22, echo: 0.12, hum: 3 },
    arp: { p: 'arp', lv: 0.55, pan: 0.3, rev: 0.18, echo: 0.15 },
    brass: { p: 'brass', lv: 0.42, pan: -0.12, rev: 0.25 },
    str: { p: 'strings', lv: 0.45, rev: 0.4 },
    bass: { p: 'pbass', lv: 0.8 },
    kick: { p: 'kick', lv: 0.7 },
    snare: { p: 'snare', lv: 0.45, rev: 0.12 },
    clap: { p: 'clap', lv: 0.25, rev: 0.15 },
    hat: { p: 'hat', lv: 0.28, pan: -0.25 },
    tom: { p: 'tom', lv: 0.5, rev: 0.2 },
    crash: { p: 'crash', lv: 0.24, rev: 0.2 },
  },
  sec: {
    A1: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'lead', n: MEL_A, v: 0.8 },
        { i: 'arp', pat: '1 5 8 0', res: 16, lo: 57, v: 0.65 },
        { i: 'bass', pat: '1 8 1 8 1 8 1 8', lo: 33, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'hat', hits: HAT },
        { i: 'snare', hits: ending(8, R16, FILL_S) },
      ],
    },
    A2: {
      bars: 8,
      chords: CH_A,
      parts: [
        { i: 'lead', n: MEL_A },
        { i: 'arp', pat: '1 5 8 0', res: 16, lo: 57, v: 0.65 },
        { i: 'brass', pat: 'c . . c . . c .', ctr: 64, vc: 3, v: 0.5 },
        { i: 'str', pad: 3, ctr: 62, v: 0.5 },
        { i: 'bass', pat: '1 8 1 8 1 8 1 8', lo: 33, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: ending(8, SNARE, FILL_S) },
        { i: 'hat', hits: HAT },
        { i: 'crash', hits: seq(HIT, rep(R16, 7)) },
        { i: 'tom', hits: ending(8, R16, FILL_T), m: 45 },
      ],
    },
    B1: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'lead', n: MEL_B },
        { i: 'arp', pat: '1 5 8 5 0 5 8 5', res: 16, lo: 57, v: 0.6 },
        { i: 'brass', pat: 'c . c . . c . .', ctr: 64, vc: 3, v: 0.55 },
        { i: 'str', pad: 4, ctr: 62, v: 0.5 },
        { i: 'bass', pat: '1 8 1 8 1 8 5 8', lo: 33, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: SNARE },
        { i: 'clap', hits: SNARE },
        { i: 'hat', hits: HAT16, v: 0.7 },
      ],
    },
    B2: {
      bars: 8,
      chords: CH_B,
      parts: [
        { i: 'lead', n: MEL_B },
        { i: 'lead', n: MEL_B, tr: -12, v: 0.4 },
        { i: 'arp', pat: '1 5 8 5 0 5 8 5', res: 16, lo: 57, v: 0.6 },
        { i: 'brass', pat: 'c . c . . c . .', ctr: 64, vc: 3, v: 0.6 },
        { i: 'str', pad: 4, ctr: 62, v: 0.5 },
        { i: 'bass', pat: '1 8 1 8 1 8 5 8', lo: 33, gate: 0.7 },
        { i: 'kick', hits: KICK },
        { i: 'snare', hits: ending(8, SNARE, FILL_S) },
        { i: 'clap', hits: SNARE },
        { i: 'hat', hits: HAT16, v: 0.75 },
        { i: 'crash', hits: seq(HIT, rep(R16, 3), HIT, rep(R16, 3)) },
        { i: 'tom', hits: ending(8, R16, FILL_T), m: 40 },
      ],
    },
  },
  order: ['A1', 'A2', 'B1', 'B2'],
};

/**
 * "Boss Bounce, second wind": the same theme once a guardian is down to half its health. Faster,
 * straight into the full band (no thin opening), the strings and brass all the way through.
 */
export const bossPinch: SongDef = {
  ...boss,
  bpm: 176,
  gain: 0.82,
  order: ['A2', 'B1', 'B2', 'A2'],
};
