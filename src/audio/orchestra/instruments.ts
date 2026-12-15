// The orchestra's instruments, as pure DSP: every note is rendered into a Float32Array pair (no
// Web Audio nodes), so the same code runs in the music worker, in tests and in the demo renderer.
//
// One technique per family, chosen for the sound rather than the maths:
//  - sustained strings, winds, brass and choir: band-limited WAVETABLES built additively from a
//    spectral model of the instrument (a spectral tilt, odd/even balance, body or vocal-tract
//    formants evaluated at each partial's frequency, so formants stay put as the pitch moves). Two
//    tables per note (soft and loud tone colour) are morphed over the note: brass blooms brighter
//    as it speaks, a bow bites then settles, and a soft trumpet is darker, not just quieter. Each
//    section is several players, each slightly detuned and late, with their own vibrato.
//  - breath and bow: band-passed noise riding the same envelope, strongest in the attack.
//  - plucked strings (harp, pizzicato): Karplus-Strong waveguides.
//  - struck instruments (timpani, glockenspiel, celesta, chimes): modal resonator banks.
//  - drums and cymbals: noise excitation through filter and resonator banks.
import { Biquad, mtof, renderKS, rng, type KSOpts } from '../core/dsp';

export type Artic = 'sus' | 'stacc' | 'pizz' | 'trem' | 'roll' | 'swell';

export interface NoteSpec {
  inst: InstName;
  midi: number;
  /** seconds the note is held (before its release) */
  dur: number;
  /** 0..1: pianissimo .. fortissimo */
  vel: number;
  artic?: Artic;
  /** per-note variation */
  seed?: number;
  /** notes slurred after this one, on the same bow or breath (a legato phrase) */
  legato?: { midi: number; dur: number; vel: number }[];
}

export interface Rendered {
  l: Float32Array;
  r: Float32Array;
}

// ------------------------------------------------------------------ spectral models

interface Spectrum {
  /** spectral tilt in dB per octave of partial number, soft and loud */
  tilt: [number, number];
  /** even partials scaled by this (clarinet: weak evens) */
  even?: number;
  /** [centre Hz, bandwidth Hz, gain dB] */
  formants?: [number, number, number][];
  /** fixed per-partial roughness in dB (the instrument's fingerprint) */
  jitter?: number;
  /** the fundamental scaled by this */
  fund?: number;
}

interface Sustained {
  kind: 'sus';
  spec: Spectrum;
  /** players in the section */
  players: number;
  /** detune spread in cents and onset spread in ms */
  spread: number;
  onset: number;
  /** stereo width of the section (0..1) */
  width: number;
  /** attack (s) at soft and loud, release (s) */
  attack: [number, number];
  release: number;
  /** vibrato: rate Hz, depth cents, delay s */
  vib: [number, number, number];
  /** pitch scoop into the note, cents (brass and voices lip or slide up) */
  scoop?: number;
  /** brightness envelope: start offset (+ bite, - bloom) and its time constant */
  bright: [number, number];
  /** noise: level, centre Hz (0 = follows pitch, ratio of f0 if < 20), Q, attack boost */
  noise?: [number, number, number, number];
  gain: number;
  /** low and high playable notes */
  range: [number, number];
}

interface Plucked {
  kind: 'pluck';
  ks: KSOpts;
  gain: number;
  range: [number, number];
}

interface Struck {
  kind: 'modal';
  /** [ratio, gain, decay factor] */
  modes: [number, number, number][];
  t60: number;
  /** mallet hardness: noise burst brightness 0..1 */
  hard: number;
  /** pitch drop at the strike in cents (timpani) */
  glide?: number;
  /** amplitude tremolo [rate Hz, depth 0..1] (the vibraphone's motor) */
  trem?: [number, number];
  /** strings per note, detuned by this many cents (a piano's unison, a steel pan's shimmer) */
  unison?: number;
  /** how much softer playing darkens the upper modes (0 = not at all) */
  velBright?: number;
  gain: number;
  range: [number, number];
}

/** A tuned or untuned membrane: modes in Hz (fixed) or as ratios of the note (tuned). */
interface Membrane {
  kind: 'membrane';
  /** [Hz or ratio, gain, t60 s] */
  modes: [number, number, number][];
  tuned: boolean;
  /** pitch bend at the strike, in ratio (skin tension) and its time constant */
  bend: [number, number];
  /** slap: noise level and lowpass corner */
  slap: [number, number];
  gain: number;
  range: [number, number];
}

interface Drum {
  kind: 'drum';
  drum: 'bassdrum' | 'snare' | 'cymbal' | 'tamtam' | 'triangle' | 'tambourine' | 'shaker';
  gain: number;
  range: [number, number];
}

type Inst = Sustained | Plucked | Struck | Membrane | Drum;

/** Shared formant shapes. */
const VIOLIN_BODY: [number, number, number][] = [
  [280, 90, 6],
  [460, 160, 4],
  [1050, 400, -3],
  [2700, 900, 7],
  [4500, 1500, -6],
];
const VOWEL_AH: [number, number, number][] = [
  [750, 120, 10],
  [1180, 160, 7],
  [2550, 260, 2],
  [3400, 400, -6],
];
const VOWEL_OO: [number, number, number][] = [
  [380, 90, 10],
  [870, 140, 3],
  [2300, 300, -8],
];

export const INSTRUMENTS = {
  violins: {
    kind: 'sus',
    spec: { tilt: [-9, -5], formants: VIOLIN_BODY, jitter: 3 },
    players: 6,
    spread: 9,
    onset: 22,
    width: 0.5,
    attack: [0.16, 0.06],
    release: 0.32,
    vib: [5.6, 14, 0.18],
    bright: [0.25, 0.08],
    noise: [0.04, 3000, 0.7, 2.5],
    gain: 0.9,
    range: [55, 96],
  },
  violas: {
    kind: 'sus',
    spec: { tilt: [-10, -6], formants: [[220, 80, 5], [400, 150, 5], [1600, 500, -2], [2300, 800, 5]], jitter: 3 },
    players: 5,
    spread: 9,
    onset: 22,
    width: 0.4,
    attack: [0.17, 0.07],
    release: 0.32,
    vib: [5.3, 13, 0.2],
    bright: [0.22, 0.08],
    noise: [0.04, 2400, 0.7, 2.5],
    gain: 0.95,
    range: [48, 84],
  },
  cellos: {
    kind: 'sus',
    spec: { tilt: [-9, -5.5], formants: [[200, 70, 7], [320, 120, 4], [700, 300, -2], [1600, 600, 4]], jitter: 3 },
    players: 5,
    spread: 8,
    onset: 24,
    width: 0.35,
    attack: [0.18, 0.07],
    release: 0.36,
    vib: [5.0, 12, 0.22],
    bright: [0.2, 0.09],
    noise: [0.035, 1500, 0.7, 2.2],
    gain: 1.0,
    range: [36, 76],
  },
  basses: {
    kind: 'sus',
    spec: { tilt: [-10, -7], formants: [[100, 40, 6], [240, 100, 3], [900, 400, 2]], jitter: 2, fund: 0.8 },
    players: 4,
    spread: 7,
    onset: 26,
    width: 0.3,
    attack: [0.2, 0.08],
    release: 0.4,
    vib: [4.6, 9, 0.25],
    bright: [0.18, 0.1],
    noise: [0.03, 800, 0.7, 2],
    gain: 1.0,
    range: [28, 60],
  },
  flute: {
    kind: 'sus',
    spec: { tilt: [-16, -11], formants: [[800, 600, 2]], fund: 1.4 },
    players: 1,
    spread: 0,
    onset: 0,
    width: 0,
    attack: [0.09, 0.05],
    release: 0.14,
    vib: [5.2, 16, 0.14],
    bright: [0.15, 0.06],
    noise: [0.11, 1.0, 1.2, 3],
    gain: 0.75,
    range: [60, 96],
  },
  piccolo: {
    kind: 'sus',
    spec: { tilt: [-18, -13], fund: 1.5 },
    players: 1,
    spread: 0,
    onset: 0,
    width: 0,
    attack: [0.07, 0.04],
    release: 0.1,
    vib: [5.6, 14, 0.12],
    bright: [0.12, 0.05],
    noise: [0.08, 1.0, 1.5, 3],
    gain: 0.55,
    range: [74, 108],
  },
  oboe: {
    kind: 'sus',
    spec: { tilt: [-6, -3], formants: [[1150, 300, 10], [2900, 500, 6], [4200, 700, -4]], jitter: 2, fund: 0.5 },
    players: 1,
    spread: 0,
    onset: 0,
    width: 0,
    attack: [0.06, 0.035],
    release: 0.1,
    vib: [5.4, 12, 0.16],
    bright: [0.18, 0.04],
    noise: [0.025, 1500, 1, 2],
    gain: 0.55,
    range: [58, 91],
  },
  clarinet: {
    kind: 'sus',
    spec: { tilt: [-9, -5], even: 0.12, formants: [[1500, 700, 3], [3000, 900, -3]] },
    players: 1,
    spread: 0,
    onset: 0,
    width: 0,
    attack: [0.06, 0.04],
    release: 0.11,
    vib: [5, 4, 0.3],
    bright: [0.1, 0.05],
    noise: [0.02, 1.5, 1, 2],
    gain: 0.65,
    range: [50, 91],
  },
  bassoon: {
    kind: 'sus',
    spec: { tilt: [-7, -4], formants: [[440, 120, 10], [1150, 300, 5], [2500, 600, -2]], jitter: 2, fund: 0.6 },
    players: 1,
    spread: 0,
    onset: 0,
    width: 0,
    attack: [0.06, 0.04],
    release: 0.12,
    vib: [4.8, 8, 0.25],
    bright: [0.15, 0.05],
    noise: [0.02, 600, 1, 2],
    gain: 0.75,
    range: [34, 72],
  },
  horns: {
    kind: 'sus',
    spec: { tilt: [-14, -6], formants: [[400, 200, 4], [800, 300, 3], [2600, 900, -6]], jitter: 1.5 },
    players: 4,
    spread: 6,
    onset: 20,
    width: 0.35,
    attack: [0.12, 0.05],
    release: 0.22,
    vib: [4.8, 5, 0.4],
    scoop: -25,
    bright: [-0.35, 0.09],
    noise: [0.015, 600, 0.8, 2],
    gain: 0.85,
    range: [41, 77],
  },
  trumpets: {
    kind: 'sus',
    spec: { tilt: [-12, -3], formants: [[1200, 500, 4], [2500, 900, 5]], jitter: 1.5 },
    players: 2,
    spread: 5,
    onset: 12,
    width: 0.2,
    attack: [0.06, 0.025],
    release: 0.14,
    vib: [5.2, 6, 0.35],
    scoop: -30,
    bright: [-0.4, 0.06],
    noise: [0.012, 2000, 1, 2],
    gain: 0.6,
    range: [54, 84],
  },
  trombones: {
    kind: 'sus',
    spec: { tilt: [-13, -4], formants: [[550, 250, 4], [1300, 500, 4]], jitter: 1.5 },
    players: 3,
    spread: 5,
    onset: 18,
    width: 0.3,
    attack: [0.08, 0.035],
    release: 0.18,
    vib: [4.6, 4, 0.4],
    scoop: -35,
    bright: [-0.4, 0.08],
    noise: [0.012, 800, 1, 2],
    gain: 0.7,
    range: [36, 72],
  },
  tuba: {
    kind: 'sus',
    spec: { tilt: [-15, -8], formants: [[230, 100, 4], [600, 250, 2]], fund: 1.2 },
    players: 1,
    spread: 0,
    onset: 0,
    width: 0,
    attack: [0.09, 0.05],
    release: 0.2,
    vib: [4.2, 3, 0.5],
    scoop: -25,
    bright: [-0.3, 0.1],
    noise: [0.01, 300, 1, 2],
    gain: 0.9,
    range: [26, 58],
  },
  choir: {
    kind: 'sus',
    spec: { tilt: [-12, -8], formants: VOWEL_AH, jitter: 2 },
    players: 8,
    spread: 14,
    onset: 40,
    width: 0.7,
    attack: [0.35, 0.2],
    release: 0.6,
    vib: [5.0, 18, 0.3],
    bright: [0.05, 0.2],
    noise: [0.03, 2500, 0.8, 1.5],
    gain: 0.6,
    range: [48, 84],
  },
  choirOo: {
    kind: 'sus',
    spec: { tilt: [-16, -11], formants: VOWEL_OO, jitter: 2 },
    players: 8,
    spread: 14,
    onset: 40,
    width: 0.7,
    attack: [0.4, 0.25],
    release: 0.7,
    vib: [4.8, 16, 0.35],
    bright: [0, 0.2],
    noise: [0.02, 1800, 0.8, 1.5],
    gain: 0.7,
    range: [48, 84],
  },
  harp: {
    kind: 'pluck',
    ks: { t60: 2.6, bright: 0.42, pick: 0.28, damp: 0.5, len: 2.4, body: [[200, 1, 3], [900, 1.5, 2]], lp: 6000, hp: 60 },
    gain: 0.55,
    range: [24, 103],
  },
  pizz: {
    kind: 'pluck',
    ks: { t60: 0.5, bright: 0.35, pick: 0.2, damp: 0.5, len: 0.6, body: [[280, 1.2, 5], [460, 1.5, 3], [2700, 1.5, 4]], lp: 5000, hp: 60 },
    gain: 0.6,
    range: [28, 96],
  },
  timpani: {
    kind: 'modal',
    modes: [[1, 1, 1], [1.504, 0.5, 0.8], [1.742, 0.3, 0.7], [2.0, 0.25, 0.6], [2.245, 0.15, 0.5], [0.85, 0.2, 2.2]],
    t60: 2.8,
    hard: 0.35,
    glide: -18,
    gain: 0.9,
    range: [38, 57],
  },
  glock: {
    kind: 'modal',
    modes: [[1, 1, 1], [2.756, 0.3, 0.5], [5.404, 0.12, 0.3]],
    t60: 2.2,
    hard: 0.8,
    gain: 0.35,
    range: [72, 108],
  },
  celesta: {
    kind: 'modal',
    modes: [[1, 1, 1], [2.0, 0.18, 0.5], [3.0, 0.06, 0.3], [4.17, 0.05, 0.2]],
    t60: 1.6,
    hard: 0.5,
    gain: 0.45,
    range: [60, 108],
  },
  chimes: {
    kind: 'modal',
    // tubular bells: the struck pitch is heard from the upper modes
    modes: [[1, 0.6, 1], [2.76, 0.5, 0.8], [5.4, 1, 0.6], [8.93, 0.6, 0.45], [13.34, 0.3, 0.3]],
    t60: 4.5,
    hard: 0.7,
    gain: 0.25,
    range: [48, 77],
  },
  // ---- solo and colour winds
  englishHorn: {
    kind: 'sus',
    spec: { tilt: [-8, -4.5], formants: [[950, 250, 9], [2300, 500, 4], [3600, 700, -5]], jitter: 2, fund: 0.6 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.07, 0.04], release: 0.12, vib: [5.0, 11, 0.2],
    bright: [0.12, 0.05], noise: [0.02, 1200, 1, 1.5], gain: 0.6, range: [52, 81],
  },
  bassClarinet: {
    kind: 'sus',
    spec: { tilt: [-10, -6], even: 0.1, formants: [[600, 300, 4], [1500, 600, -2]] },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.07, 0.045], release: 0.14, vib: [4.8, 3, 0.35],
    bright: [0.08, 0.06], noise: [0.02, 1.5, 1, 1.5], gain: 0.75, range: [34, 72],
  },
  contrabassoon: {
    kind: 'sus',
    spec: { tilt: [-8, -5], formants: [[230, 80, 9], [600, 200, 4]], jitter: 2, fund: 0.7 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.08, 0.05], release: 0.15, vib: [4.4, 5, 0.3],
    bright: [0.12, 0.06], noise: [0.02, 300, 1, 1.5], gain: 0.85, range: [22, 53],
  },
  recorder: {
    kind: 'sus',
    spec: { tilt: [-20, -14], formants: [[1800, 900, 2]], fund: 1.3 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.05, 0.03], release: 0.07, vib: [5.5, 6, 0.3],
    bright: [0.1, 0.04], noise: [0.05, 1.0, 1.4, 2.5], gain: 0.6, range: [60, 91],
  },
  ocarina: {
    kind: 'sus',
    spec: { tilt: [-26, -20], fund: 1.5 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.06, 0.035], release: 0.08, vib: [5.0, 10, 0.25],
    bright: [0.08, 0.05], noise: [0.04, 1.0, 1.6, 2], gain: 0.65, range: [60, 89],
  },
  panFlute: {
    kind: 'sus',
    spec: { tilt: [-18, -13], formants: [[1200, 800, 2]], fund: 1.4 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.05, 0.03], release: 0.25, vib: [5.2, 9, 0.2],
    bright: [0.2, 0.06], noise: [0.09, 1.0, 1.1, 3.5], gain: 0.6, range: [62, 93],
  },
  whistle: {
    kind: 'sus',
    spec: { tilt: [-17, -12], fund: 1.4 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.03, 0.02], release: 0.06, vib: [6, 8, 0.25],
    bright: [0.1, 0.03], noise: [0.04, 1.0, 1.5, 2.5], gain: 0.5, range: [74, 98],
  },
  melodica: {
    kind: 'sus',
    // a free reed under a mouthpipe: bright, nasal, both odd and even partials, no vibrato
    spec: { tilt: [-7, -3.5], formants: [[1400, 500, 6], [3000, 900, 2]], jitter: 1.5, fund: 0.8 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.04, 0.02], release: 0.06, vib: [5, 1, 0.5],
    bright: [0.15, 0.04], noise: [0.02, 2000, 1, 2], gain: 0.5, range: [53, 84],
  },
  accordion: {
    kind: 'sus',
    // two reeds a few cents apart: the musette beating
    spec: { tilt: [-6, -3], formants: [[1100, 500, 5], [2600, 900, 2]], jitter: 1.5, fund: 0.7 },
    players: 2, spread: 9, onset: 2, width: 0.15,
    attack: [0.05, 0.03], release: 0.08, vib: [5, 0, 1],
    bright: [0.1, 0.05], noise: [0.012, 1500, 1, 1.5], gain: 0.45, range: [41, 89],
  },
  organ: {
    kind: 'sus',
    // a soft principal and flute stop: near-sine, a little fifth and octave
    spec: { tilt: [-12, -9], formants: [[600, 500, 3]], fund: 1.2 },
    players: 2, spread: 2, onset: 0, width: 0.3,
    attack: [0.06, 0.05], release: 0.18, vib: [5, 0, 1],
    bright: [0, 0.1], noise: [0.01, 1.0, 1, 3], gain: 0.5, range: [24, 96],
  },
  soloViolin: {
    kind: 'sus',
    spec: { tilt: [-8, -4.5], formants: VIOLIN_BODY, jitter: 3 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.12, 0.05], release: 0.25, vib: [5.8, 22, 0.15],
    bright: [0.2, 0.08], noise: [0.025, 3000, 0.7, 2], gain: 0.6, range: [55, 100],
  },
  soloCello: {
    kind: 'sus',
    spec: { tilt: [-8, -5], formants: [[200, 70, 7], [320, 120, 4], [700, 300, -2], [1600, 600, 4]], jitter: 3 },
    players: 1, spread: 0, onset: 0, width: 0,
    attack: [0.14, 0.06], release: 0.3, vib: [5.2, 18, 0.18],
    bright: [0.2, 0.09], noise: [0.025, 1500, 0.7, 2], gain: 0.7, range: [36, 81],
  },
  // ---- plucked
  guitar: {
    kind: 'pluck',
    ks: { t60: 3.2, bright: 0.45, pick: 0.17, damp: 0.5, len: 3, body: [[105, 1.2, 5], [210, 1.5, 3], [480, 1.8, 2], [2400, 1.5, -3]], lp: 5200, hp: 70 },
    gain: 0.55, range: [40, 84],
  },
  mandolin: {
    kind: 'pluck',
    ks: { t60: 1.3, bright: 0.75, pick: 0.1, damp: 0.42, len: 1.6, body: [[380, 1.4, 4], [1200, 1.5, 3], [3200, 1.5, 2]], lp: 8000, hp: 150 },
    gain: 0.45, range: [55, 91],
  },
  harpsichord: {
    kind: 'pluck',
    ks: { t60: 2.2, bright: 0.95, pick: 0.07, damp: 0.38, len: 2.5, body: [[300, 1, 2], [2200, 1.2, 3]], lp: 10000, hp: 80 },
    gain: 0.38, range: [29, 89],
  },
  zither: {
    kind: 'pluck',
    ks: { t60: 2.8, bright: 0.65, pick: 0.22, damp: 0.45, len: 3, body: [[250, 1.5, 3], [800, 2, 3]], lp: 7000, hp: 90 },
    gain: 0.45, range: [48, 91],
  },
  // ---- keyboards and mallets (modal)
  piano: {
    kind: 'modal',
    // stretched partials (string stiffness), two strings per note beating gently
    modes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k, i) => [k * Math.sqrt(1 + 0.0004 * k * k), 1 / Math.pow(k, 0.85), 1 / (1 + i * 0.35)] as [number, number, number]),
    t60: 4.5, hard: 0.35, unison: 0.9, velBright: 1.2, gain: 0.55, range: [21, 108],
  },
  marimba: {
    kind: 'modal',
    // tuned wooden bars: the overtone tuned two octaves up, a resonator under each bar
    modes: [[1, 1, 1], [3.98, 0.35, 0.35], [9.9, 0.08, 0.15]],
    t60: 1.1, hard: 0.25, velBright: 1, gain: 0.6, range: [45, 96],
  },
  xylophone: {
    kind: 'modal',
    modes: [[1, 1, 1], [3.0, 0.45, 0.5], [6.0, 0.15, 0.3]],
    t60: 0.55, hard: 0.85, gain: 0.45, range: [65, 108],
  },
  vibraphone: {
    kind: 'modal',
    modes: [[1, 1, 1], [3.98, 0.22, 0.4], [9.8, 0.05, 0.2]],
    t60: 4, hard: 0.35, trem: [5.2, 0.35], gain: 0.45, range: [53, 89],
  },
  musicBox: {
    kind: 'modal',
    // a steel comb's tines: inharmonic and glassy
    modes: [[1, 1, 1], [5.4, 0.2, 0.25], [11.2, 0.06, 0.12]],
    t60: 2.2, hard: 0.9, gain: 0.3, range: [60, 108],
  },
  kalimba: {
    kind: 'modal',
    modes: [[1, 1, 1], [5.9, 0.18, 0.2], [15.3, 0.05, 0.08]],
    t60: 1.6, hard: 0.55, gain: 0.45, range: [55, 96],
  },
  steelpan: {
    kind: 'modal',
    // each note area rings its fundamental, octave and twelfth, tuned and a touch out
    modes: [[1, 1, 1], [2.0, 0.55, 0.7], [3.0, 0.25, 0.45], [4.02, 0.1, 0.3]],
    t60: 1.8, hard: 0.4, unison: 4, gain: 0.45, range: [55, 91],
  },
  crotales: {
    kind: 'modal',
    modes: [[1, 1, 1], [2.32, 0.4, 0.7], [4.25, 0.25, 0.5], [6.63, 0.1, 0.35]],
    t60: 5, hard: 0.7, gain: 0.22, range: [72, 108],
  },
  woodblock: {
    kind: 'modal',
    modes: [[1, 1, 1], [2.43, 0.4, 0.6]],
    t60: 0.12, hard: 0.9, gain: 0.45, range: [70, 90],
  },
  // ---- hand percussion and drums
  taiko: {
    kind: 'membrane',
    modes: [[58, 1, 1.5], [93, 0.55, 0.9], [131, 0.3, 0.6], [170, 0.15, 0.4]],
    tuned: false, bend: [0.18, 0.04], slap: [0.5, 900], gain: 1, range: [0, 127],
  },
  frameDrum: {
    kind: 'membrane',
    modes: [[82, 1, 0.6], [140, 0.5, 0.4], [210, 0.3, 0.3]],
    tuned: false, bend: [0.08, 0.03], slap: [0.6, 2500], gain: 0.7, range: [0, 127],
  },
  bongo: {
    kind: 'membrane',
    // tuned to the note: high and low drum played as a pitch
    modes: [[1, 1, 0.35], [1.59, 0.45, 0.25], [2.14, 0.2, 0.18]],
    tuned: true, bend: [0.06, 0.02], slap: [0.5, 4000], gain: 0.6, range: [48, 84],
  },
  tambourine: { kind: 'drum', drum: 'tambourine', gain: 0.25, range: [0, 127] },
  shaker: { kind: 'drum', drum: 'shaker', gain: 0.18, range: [0, 127] },
  bassdrum: { kind: 'drum', drum: 'bassdrum', gain: 1, range: [0, 127] },
  snare: { kind: 'drum', drum: 'snare', gain: 0.55, range: [0, 127] },
  cymbal: { kind: 'drum', drum: 'cymbal', gain: 0.45, range: [0, 127] },
  tamtam: { kind: 'drum', drum: 'tamtam', gain: 0.5, range: [0, 127] },
  triangle: { kind: 'drum', drum: 'triangle', gain: 0.2, range: [0, 127] },
} satisfies Record<string, Inst>;

export type InstName = keyof typeof INSTRUMENTS;

export function range(inst: InstName): [number, number] {
  return INSTRUMENTS[inst].range;
}

// ------------------------------------------------------------------ helpers

const TABLE = 2048;

/** A band-limited single-cycle table for one note, from the spectral model at loudness `loud`. */
function wavetable(spec: Spectrum, f0: number, sr: number, loud: number, seed: number): Float32Array {
  const t = new Float32Array(TABLE);
  const maxK = Math.max(1, Math.min(80, Math.floor((sr * 0.45) / f0)));
  const tilt = spec.tilt[0] + (spec.tilt[1] - spec.tilt[0]) * loud;
  const r = rng(seed);
  const amps: number[] = [];
  for (let k = 1; k <= maxK; k++) {
    const f = k * f0;
    let db = tilt * Math.log2(k);
    // gentle roll-off of the very top so tables never sound buzzy
    if (f > 7000) db -= ((f - 7000) / 1000) * 3;
    db += (r() - 0.5) * 2 * (spec.jitter ?? 0);
    let a = Math.pow(10, db / 20);
    if (k % 2 === 0) a *= spec.even ?? 1;
    if (k === 1) a *= spec.fund ?? 1;
    amps.push(a);
  }
  // random partial phases keep the crest factor down; sum with a fast recursive oscillator
  let peak = 0;
  for (let k = 1; k <= amps.length; k++) {
    const a = amps[k - 1];
    if (a < 1e-4) continue;
    const ph = r() * Math.PI * 2;
    const w = (2 * Math.PI * k) / TABLE;
    for (let i = 0; i < TABLE; i++) t[i] += a * Math.sin(w * i + ph);
  }
  for (let i = 0; i < TABLE; i++) peak = Math.max(peak, Math.abs(t[i]));
  if (peak > 0) for (let i = 0; i < TABLE; i++) t[i] /= peak;
  return t;
}

const tables = new Map<string, Float32Array>();
/** The soft (0) or loud (1) table of one instrument at one pitch, built once. */
function table(inst: string, spec: Spectrum, midi: number, sr: number, loud: 0 | 1): Float32Array {
  const key = `${inst}|${midi}|${loud}|${sr}`;
  let t = tables.get(key);
  if (!t) {
    t = wavetable(spec, mtof(midi), sr, loud ? 1 : 0.05, midi * 977 + inst.length * 31);
    tables.set(key, t);
  }
  return t;
}

/** Loudness in dB across the dynamic range (pp .. ff spans about 26 dB). */
const ampOf = (vel: number) => Math.pow(10, (-26 + 26 * Math.max(0, Math.min(1, vel))) / 20);

/** How long a slur takes to move between two notes, by instrument (seconds). */
const SLUR: Partial<Record<string, number>> = {
  violins: 0.075,
  violas: 0.075,
  cellos: 0.085,
  basses: 0.09,
  soloViolin: 0.065,
  soloCello: 0.075,
  choir: 0.1,
  choirOo: 0.1,
  horns: 0.05,
  trombones: 0.07,
  trumpets: 0.04,
  tuba: 0.06,
};

/**
 * A sustained instrument, played like a person plays it. The source (a band-limited table: bowed,
 * reed, flute, brass, voice) is shaped by the instrument's body resonances AFTER the pitch is
 * set, so vibrato sweeps the harmonics through the resonances and the tone colour breathes, as
 * it does on a real violin or oboe. A legato phrase is one continuous bow or breath: the pitch
 * glides between notes, repeated notes re-articulate, long notes swell and ease, and the level,
 * pitch and vibrato all wander slightly, never mechanically.
 */
function renderSustained(d: Sustained, n: NoteSpec, sr: number): Rendered {
  const artic = n.artic ?? 'sus';
  const stacc = artic === 'stacc';
  const segs = [{ midi: n.midi, dur: stacc ? Math.min(n.dur, 0.16) : n.dur, vel: Math.max(0, Math.min(1, n.vel)) }, ...(stacc ? [] : (n.legato ?? []).map((x) => ({ ...x, vel: Math.max(0, Math.min(1, x.vel)) })))];
  const starts: number[] = [];
  let acc = 0;
  for (const sg of segs) {
    starts.push(acc);
    acc += sg.dur;
  }
  const held = acc;
  const vel0 = segs[0].vel;
  const seed = (n.seed ?? 1) * 7919 + n.midi * 131;
  const r = rng(seed);
  const release = stacc ? Math.min(d.release, 0.1) : d.release;
  const attack = (stacc ? 0.45 : 1) * (d.attack[0] + (d.attack[1] - d.attack[0]) * vel0);
  const len = Math.ceil((held + release + d.onset / 1000 + 0.03) * sr);
  const l = new Float32Array(len);
  const rr = new Float32Array(len);
  const bow = new Float32Array(len);
  const tabs = new Map<number, [Float32Array, Float32Array]>();
  for (const sg of segs) if (!tabs.has(sg.midi)) tabs.set(sg.midi, [table(n.inst, d.spec, sg.midi, sr, 0), table(n.inst, d.spec, sg.midi, sr, 1)]);
  const slur = SLUR[n.inst] ?? 0.035;
  // each long note gets its own small swell (messa di voce), some more than others
  const swell = segs.map((sg) => (sg.dur > 0.45 && !stacc ? 0.06 + r() * 0.12 : 0));
  const P = d.players;
  const norm = 1 / Math.sqrt(P);
  const smooth = 1 - Math.exp(-1 / (0.05 * sr));
  for (let p = 0; p < P; p++) {
    const det = P > 1 ? (r() - 0.5) * 2 * d.spread : (r() - 0.5) * 3;
    const late = P > 1 ? Math.floor(r() * d.onset * 0.001 * sr) : 0;
    let vibRate = d.vib[0] * (0.9 + r() * 0.2);
    const vibDepth = d.vib[1] * (0.75 + r() * 0.5) * (stacc ? 0.25 : 1);
    let vibPh = r() * Math.PI * 2;
    const pan = P > 1 ? ((p / (P - 1)) * 2 - 1) * d.width : 0;
    const gl = Math.cos(((pan + 1) * Math.PI) / 4) * norm;
    const gr = Math.sin(((pan + 1) * Math.PI) / 4) * norm;
    const pg = 0.85 + r() * 0.3;
    let ph = r() * TABLE;
    let drift = 0;
    let driftV = 0;
    let wob = 0;
    let wobV = 0;
    let lvl = vel0;
    let ampNow = ampOf(lvl);
    let si = 0;
    const end = Math.min(len, late + Math.ceil((held + release) * sr));
    for (let i = late; i < end; i++) {
      const t = (i - late) / sr;
      while (si < segs.length - 1 && t >= starts[si + 1]) si++;
      const sg = segs[si];
      const ts = t - starts[si];
      // pitch: a slur glides (eased) from the last note
      let m = sg.midi;
      let gliding = false;
      if (si > 0 && ts < slur && segs[si - 1].midi !== sg.midi) {
        const k = 0.5 - 0.5 * Math.cos((Math.PI * ts) / slur);
        m = segs[si - 1].midi + (sg.midi - segs[si - 1].midi) * k;
        gliding = true;
      }
      // the level follows each note's dynamic smoothly
      lvl += (sg.vel - lvl) * smooth;
      if ((i & 63) === 0) {
        driftV += (r() - 0.5) * 0.025;
        driftV *= 0.94;
        drift = Math.max(-5, Math.min(5, drift + driftV));
        wobV += (r() - 0.5) * 0.006;
        wobV *= 0.93;
        wob = Math.max(-0.09, Math.min(0.09, wob + wobV));
        vibRate = Math.max(d.vib[0] * 0.85, Math.min(d.vib[0] * 1.15, vibRate + (r() - 0.5) * 0.08));
        ampNow = ampOf(lvl) * d.gain;
      }
      // envelope over the whole phrase: attack, hold, release
      let env: number;
      if (t < attack) env = Math.sin(((t / attack) * Math.PI) / 2);
      else if (t < held) env = 1;
      else env = Math.exp(-((t - held) / release) * 4.6);
      // a repeated note re-articulates: the bow changes, the tongue touches the reed
      if (si > 0 && segs[si - 1].midi === sg.midi && ts < 0.07) env *= 0.35 + 0.65 * (ts / 0.07);
      // the long note's swell
      if (swell[si]) env *= 1 - swell[si] * 0.5 + swell[si] * Math.sin(Math.PI * Math.min(1, ts / sg.dur));
      if (artic === 'trem') env *= 0.72 + 0.28 * Math.sin(t * 2 * Math.PI * 12.5 + p * 1.7);
      if (artic === 'swell') env *= Math.min(1, 0.25 + t / Math.max(0.2, held));
      // vibrato: only on held notes, delayed, settling in after each change of pitch
      const since = si === 0 ? t - d.vib[2] : ts - d.vib[2] * 0.6;
      const vk = gliding ? 0 : Math.max(0, Math.min(1, since / 0.3)) * (sg.dur > 0.3 ? 1 : 0.25);
      vibPh += (2 * Math.PI * vibRate) / sr;
      const scoop = d.scoop && (si === 0 || segs[si - 1].midi === sg.midi) ? d.scoop * (1 - sg.vel * 0.5) * Math.exp(-ts / 0.05) : 0;
      const cents = det + drift + scoop + vk * vibDepth * Math.sin(vibPh);
      const f = mtof(m) * Math.pow(2, cents / 1200);
      ph += (f * TABLE) / sr;
      if (ph >= TABLE) ph -= TABLE;
      const [soft, loud] = tabs.get(gliding && ts < slur / 2 ? segs[si - 1].midi : sg.midi)!;
      const i0 = ph | 0;
      const fr = ph - i0;
      const i1 = (i0 + 1) & (TABLE - 1);
      const s0 = soft[i0] + (soft[i1] - soft[i0]) * fr;
      const s1 = loud[i0] + (loud[i1] - loud[i0]) * fr;
      // brightness follows how hard it is played, moment to moment, plus the attack's bite
      const bite = d.bright[0] * Math.exp(-ts / d.bright[1]) * (si === 0 || !gliding ? 1 : 0.3);
      const b = Math.max(0, Math.min(1, (0.1 + 0.85 * lvl + (stacc ? 0.1 : 0) + bite) * (0.55 + 0.45 * env)));
      const v = (s0 + (s1 - s0) * b) * env * ampNow * pg * (1 + wob);
      l[i] += v * gl;
      rr[i] += v * gr;
      if (p === 0) bow[i] = env * ampNow;
    }
  }
  // breath or bow noise rides the same phrase envelope, strongest at the attack
  if (d.noise) {
    const [lv, fc, q, boost] = d.noise;
    const centre = fc < 20 ? mtof(n.midi) * fc * 2 : fc;
    const bp = new Biquad('bandpass', sr, Math.min(centre, sr * 0.4), q);
    const nr = rng(seed + 5);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const v = bp.run(nr() * 2 - 1) * bow[i] * lv * (1 + boost * Math.exp(-t / 0.06)) * 0.9;
      l[i] += v;
      rr[i] += v;
    }
  }
  // the body: resonances applied after the pitch, so vibrato moves the colour
  for (const ch of [l, rr]) {
    for (const [fc, bw, g] of d.spec.formants ?? []) {
      if (fc > sr * 0.45) continue;
      const f = new Biquad('peak', sr, fc, Math.max(0.4, fc / bw), g * 0.8);
      for (let i = 0; i < len; i++) ch[i] = f.run(ch[i]);
    }
  }
  return { l, r: rr };
}

function renderPluck(d: Plucked, n: NoteSpec, sr: number): Rendered {
  const f0 = mtof(n.midi);
  const { data, rate } = renderKS(sr, f0, { ...d.ks, bright: Math.min(1, d.ks.bright * (0.6 + 0.8 * n.vel)) }, (n.seed ?? 1) * 31 + n.midi);
  // renderKS tunes by playback rate: resample here so the buffer is at pitch
  const len = Math.floor(data.length / rate);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const x = i * rate;
    const i0 = x | 0;
    const fr = x - i0;
    out[i] = (data[i0] ?? 0) + ((data[i0 + 1] ?? 0) - (data[i0] ?? 0)) * fr;
  }
  const g = ampOf(n.vel) * d.gain;
  for (let i = 0; i < len; i++) out[i] *= g;
  return { l: out, r: out.slice() };
}

function renderModal(d: Struck, n: NoteSpec, sr: number): Rendered {
  const f0 = mtof(n.midi);
  const roll = n.artic === 'roll';
  const vel = Math.max(0, Math.min(1, n.vel));
  const len = Math.ceil((roll ? n.dur + d.t60 * 0.8 : Math.min(d.t60 * 1.1, Math.max(0.15, n.dur + d.t60 * 0.6))) * sr);
  const l = new Float32Array(len);
  const rr = new Float32Array(len);
  const r = rng((n.seed ?? 1) * 17 + n.midi);
  const strikes: [number, number][] = [];
  if (roll) for (let t = 0; t < n.dur; t += 1 / (16 + r() * 4)) strikes.push([t, 0.55 + r() * 0.3 + (t / n.dur) * 0.2]);
  else strikes.push([0, 1]);
  const uni = d.unison ? [-d.unison, d.unison] : [0];
  for (const [ts, sv] of strikes) {
    const i0 = Math.floor(ts * sr);
    d.modes.forEach(([ratio, g0, dec], mi) => {
      const g = g0 * (d.velBright ? Math.pow(0.25 + 0.75 * vel, mi * d.velBright) : 1);
      for (const [ui, cents] of uni.entries()) {
        const f = f0 * ratio * Math.pow(2, cents / 1200);
        if (f > sr * 0.45) continue;
        const t60 = (d.t60 * dec) / Math.pow(f / 400, 0.25);
        const k = Math.log(1000) / (t60 * sr);
        const ph = r() * Math.PI * 2;
        const gu = g / uni.length;
        // the two strings of a unison sit slightly apart in the stereo field
        const gl = uni.length > 1 ? (ui ? 0.8 : 1.2) : 1;
        const gr = uni.length > 1 ? 2 - gl : 1;
        if (d.glide) {
          for (let i = i0; i < len; i++) {
            const t = (i - i0) / sr;
            const glide = Math.pow(2, (d.glide * Math.exp(-t / 0.12)) / 1200);
            const v = gu * sv * Math.exp(-k * (i - i0)) * Math.sin(2 * Math.PI * f * glide * t + ph);
            l[i] += v * gl;
            rr[i] += v * gr;
          }
          continue;
        }
        // a decaying sinusoid as a two-pole recursion: y[n+1] = c y[n] - q y[n-1]
        const w = (2 * Math.PI * f) / sr;
        const dr = Math.exp(-k);
        const c = 2 * dr * Math.cos(w);
        const q = dr * dr;
        let y1 = Math.sin(ph) * gu * sv;
        let y0 = dr * Math.sin(ph - w) * gu * sv;
        const end = Math.min(len, i0 + Math.ceil(t60 * 1.05 * sr));
        for (let i = i0; i < end; i++) {
          l[i] += y1 * gl;
          rr[i] += y1 * gr;
          const y2 = c * y1 - q * y0;
          y0 = y1;
          y1 = y2;
        }
      }
    });
    // the mallet's (or hammer's) contact: a short filtered noise click
    const lp = new Biquad('lowpass', sr, 800 + d.hard * (3000 + 4000 * vel), 0.7);
    for (let i = 0; i < Math.floor(0.012 * sr) && i0 + i < len; i++) {
      const v = lp.run(r() * 2 - 1) * (1 - i / (0.012 * sr)) * 0.3 * d.hard * sv;
      l[i0 + i] += v;
      rr[i0 + i] += v;
    }
  }
  if (d.trem) {
    const [rate, depth] = d.trem;
    for (let i = 0; i < len; i++) {
      const m = 1 - depth * (0.5 + 0.5 * Math.sin((2 * Math.PI * rate * i) / sr));
      l[i] *= m;
      rr[i] *= m;
    }
  }
  // a damped note (shorter than the bar's ring) is let go with a quick fade
  if (!roll && n.dur + d.t60 * 0.6 < d.t60 * 1.1) {
    const fade = Math.floor(0.08 * sr);
    for (let i = 0; i < fade; i++) {
      const j = len - fade + i;
      if (j < 0) continue;
      const m = 1 - i / fade;
      l[j] *= m;
      rr[j] *= m;
    }
  }
  const g = ampOf(vel) * d.gain;
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(rr[i]));
  const sc = peak > 0 ? g / peak : 0;
  for (let i = 0; i < len; i++) {
    l[i] *= sc;
    rr[i] *= sc;
  }
  return { l, r: rr };
}

function renderMembrane(d: Membrane, n: NoteSpec, sr: number): Rendered {
  const vel = Math.max(0, Math.min(1, n.vel));
  const roll = n.artic === 'roll';
  const r = rng((n.seed ?? 1) * 23 + n.midi);
  const base = d.tuned ? mtof(n.midi) : 1;
  const longest = Math.max(...d.modes.map((m) => m[2]));
  const len = Math.ceil(((roll ? n.dur : 0) + longest * 1.1) * sr);
  const out = new Float32Array(len);
  const hits: [number, number][] = [];
  if (roll) for (let t = 0; t < n.dur; t += 1 / 14) hits.push([t, 0.5 + r() * 0.2 + (t / n.dur) * 0.4]);
  else hits.push([0, 1]);
  for (const [ts, hv] of hits) {
    const i0 = Math.floor(ts * sr);
    for (const [fm, g, t60] of d.modes) {
      const f = fm * base;
      const k = Math.log(1000) / (t60 * sr);
      let ph = 0;
      for (let i = i0; i < len; i++) {
        const t = (i - i0) / sr;
        // a struck skin is tighter (higher) for an instant
        ph += (2 * Math.PI * f * (1 + d.bend[0] * vel * Math.exp(-t / d.bend[1]))) / sr;
        out[i] += g * hv * Math.exp(-k * (i - i0)) * Math.sin(ph);
      }
    }
    const lp = new Biquad('lowpass', sr, d.slap[1] * (0.5 + vel), 0.7);
    const sl = Math.floor(0.03 * sr);
    for (let i = 0; i < sl && i0 + i < len; i++) out[i0 + i] += lp.run(r() * 2 - 1) * Math.exp(-i / (0.006 * sr)) * d.slap[0] * hv * (0.5 + vel);
  }
  const g = ampOf(vel) * d.gain;
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]));
  const sc = peak > 0 ? g / peak : 0;
  for (let i = 0; i < len; i++) out[i] *= sc;
  return { l: out, r: out.slice() };
}

function renderDrum(d: Drum, n: NoteSpec, sr: number): Rendered {
  const r = rng((n.seed ?? 1) * 13);
  const artic = n.artic ?? 'sus';
  const dur = artic === 'roll' || artic === 'swell' ? n.dur : 0;
  const tail = { bassdrum: 1.6, snare: 0.45, cymbal: 3.5, tamtam: 6, triangle: 3, tambourine: 0.5, shaker: 0.2 }[d.drum];
  const len = Math.ceil((dur + tail) * sr);
  const l = new Float32Array(len);
  const rr = new Float32Array(len);
  if (d.drum === 'bassdrum') {
    // a big low membrane: two modes with a thud of noise
    for (const [f, g, t60] of [[48, 1, 1.4], [76, 0.5, 0.8], [118, 0.25, 0.5]] as const) {
      const k = Math.log(1000) / (t60 * sr);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const v = g * Math.exp(-k * i) * Math.sin(2 * Math.PI * f * (1 + 0.15 * Math.exp(-t / 0.03)) * t);
        l[i] += v;
        rr[i] += v;
      }
    }
    const lp = new Biquad('lowpass', sr, 400, 0.7);
    for (let i = 0; i < 0.05 * sr; i++) {
      const v = lp.run(r() * 2 - 1) * (1 - i / (0.05 * sr)) * 0.6;
      l[i] += v;
      rr[i] += v;
    }
  } else {
    const hits: [number, number][] = [];
    if (artic === 'roll') for (let t = 0; t < dur; t += 1 / 22) hits.push([t, 0.5 + (t / Math.max(0.1, dur)) * 0.5]);
    else hits.push([0, 1]);
    const bank: Biquad[][] = [[], []];
    const fs = { snare: [190, 330, 3000, 5200], cymbal: [3200, 5100, 7300, 9600, 12000], tamtam: [180, 420, 900, 1700, 3100], triangle: [4200, 6900, 9800], tambourine: [6200, 8100, 10400, 12500], shaker: [5500, 9000] }[d.drum];
    for (const ch of [0, 1]) for (const f of fs) bank[ch].push(new Biquad('bandpass', sr, f * (1 + (r() - 0.5) * 0.04), d.drum === 'triangle' ? 40 : d.drum === 'tambourine' ? 14 : d.drum === 'tamtam' ? 6 : d.drum === 'shaker' ? 1.2 : 1.4));
    const decay = { snare: 0.16, cymbal: 1.8, tamtam: 3.5, triangle: 2.2, tambourine: 0.12, shaker: 0.035 }[d.drum];
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let e = 0;
      if (artic === 'swell') e = Math.pow(Math.min(1, t / Math.max(0.1, dur)), 2) * (t < dur ? 1 : Math.exp(-(t - dur) / decay));
      else if (d.drum === 'shaker') e = Math.sin(Math.min(1, t / 0.03) * Math.PI * 0.5) * Math.exp(-Math.max(0, t - 0.03) / decay);
      else for (const [ts, v] of hits) if (t >= ts) e = Math.max(e, v * Math.exp(-(t - ts) / decay));
      const ex = (r() * 2 - 1) * e;
      for (const ch of [0, 1]) {
        let s = 0;
        for (const b of bank[ch]) s += b.run(ex);
        (ch ? rr : l)[i] += s * (d.drum === 'triangle' ? 3 : 1);
      }
    }
    if (d.drum === 'snare') {
      // the drum head under the wires
      for (const [ts, v] of hits) {
        const i0 = Math.floor(ts * sr);
        for (let i = i0; i < Math.min(len, i0 + 0.15 * sr); i++) {
          const t = (i - i0) / sr;
          const s = v * 0.8 * Math.exp(-t / 0.05) * Math.sin(2 * Math.PI * 185 * t);
          l[i] += s;
          rr[i] += s;
        }
      }
    }
  }
  const g = ampOf(n.vel) * d.gain;
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(rr[i]));
  const s = peak > 0 ? g / peak : 0;
  for (let i = 0; i < len; i++) {
    l[i] *= s;
    rr[i] *= s;
  }
  return { l, r: rr };
}

/** Render one note of one instrument. */
export function renderNote(n: NoteSpec, sr: number): Rendered {
  const d = INSTRUMENTS[n.inst] as Inst;
  if (d.kind === 'sus') {
    if (n.artic === 'pizz') return renderPluck(INSTRUMENTS.pizz as Plucked, n, sr);
    return renderSustained(d, n, sr);
  }
  if (d.kind === 'pluck') return renderPluck(d, n, sr);
  if (d.kind === 'modal') return renderModal(d, n, sr);
  if (d.kind === 'membrane') return renderMembrane(d, n, sr);
  return renderDrum(d, n, sr);
}
