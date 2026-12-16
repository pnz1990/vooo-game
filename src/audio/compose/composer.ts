// The composer: turns a level's melodica song into a complete orchestral piece.
//
// Nothing here is random noodling. The song is the seed of everything:
//  1. THEMES. The song (the motif) is developed into an 8-phrase-bar main theme with classical
//     moves: statement, sequence (the motif moved up a step, its ending bent toward the dominant),
//     fragmentation (its head repeated, rising), and a cadence (a stepwise descent home). A
//     contrasting theme turns the motif upside down (inversion), slows it (augmentation) and
//     ends on the dominant, so the return of the main theme feels like coming home.
//  2. HARMONY. Every bar is harmonised by a Viterbi search over the mode's chords: chord tones
//     under the strong beats score, functional progressions (IV to V, V to I, vi to ii...) score,
//     and the phrase ends are cadences (a half cadence midway, V to I at the close).
//  3. VOICES. Inner voices are voice-led (each chord voiced to move as little as possible from
//     the last); the bass walks between roots; a counter-melody is chosen note by note for
//     consonance with the melody (thirds and sixths), contrary motion, no parallel fifths or
//     octaves, and a rhythm that moves when the melody rests.
//  4. ORCHESTRATION. A form of sections (intro, theme, answer, development, climax, coda) passes
//     the theme between families: a woodwind states it, the strings answer, the brass crown it
//     at the climax, and accompaniment textures (pads, harp arpeggios, pizzicato, ostinati,
//     waltz, march, chorale, shimmer) are layered with dynamics that breathe with the phrases.
// Seeds make every piece repeatable; the few weighted choices are always between musically
// valid options.
import type { Artic, InstName } from '../orchestra/instruments';
import { range as instRange } from '../orchestra/instruments';
import type { Placed } from '../orchestra/hall';
import { HUSH_DEGREES, type ModeName, type SongNote } from './songs';

// ------------------------------------------------------------------ scales and degrees

const MODES: Record<ModeName, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

export class Key {
  constructor(
    /** MIDI of the tonic in octave 4 (60..71) */
    readonly tonic: number,
    readonly mode: ModeName,
  ) {}
  get steps(): number[] {
    return MODES[this.mode];
  }
  /** a diatonic degree (0 = tonic, 7 = tonic an octave up, -1 = leading tone below) as MIDI */
  midi(d: number): number {
    const o = Math.floor(d / 7);
    const i = ((d % 7) + 7) % 7;
    return this.tonic + o * 12 + this.steps[i];
  }
  /** the degree of a MIDI note (nearest diatonic note at or below) */
  degree(m: number): number {
    const rel = m - this.tonic;
    const o = Math.floor(rel / 12);
    const pc = ((rel % 12) + 12) % 12;
    let i = 0;
    for (let k = 0; k < 7; k++) if (this.steps[k] <= pc) i = k;
    return o * 7 + i;
  }
  get minorish(): boolean {
    return this.steps[2] === 3;
  }
}

/** A melodic note in the theme: degree, onset and length in beats. */
export interface MNote {
  d: number;
  t: number;
  b: number;
}

/** How strong a beat position is within a bar: the downbeat, the bar's middle accent (beat 3 of
 *  4/4, the second dotted beat of 6/8, the "2" of 3+2 in 5/4), other beats, off-beats. */
export function strongAt(on: number, meter: number): number {
  if (on === 0) return 3;
  const mid = meter === 4 ? 2 : meter === 6 ? 3 : meter === 5 ? 3 : -1;
  if (on === mid) return 1.8;
  if (meter === 6) return Number.isInteger(on) ? 0.6 : 0.3;
  return Number.isInteger(on) ? 1 : 0.4;
}

// ------------------------------------------------------------------ randomness

export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ themes from the motif

function motifOf(song: SongNote[], key: Key): MNote[] {
  let t = 0;
  return song.map((n) => {
    const x = { d: key.degree(n.m), t, b: n.b };
    t += n.b;
    return x;
  });
}

const span = (m: MNote[]) => m.reduce((s, n) => Math.max(s, n.t + n.b), 0);
const shift = (m: MNote[], dd: number, dt = 0): MNote[] => m.map((n) => ({ d: n.d + dd, t: n.t + dt, b: n.b }));

/** Fit a phrase into exactly `beats`: the last note grows or the phrase is cut. */
function fit(m: MNote[], beats: number): MNote[] {
  const out = m.filter((n) => n.t < beats).map((n) => ({ ...n }));
  const last = out[out.length - 1];
  last.b = beats - last.t;
  return out;
}

/** Move the phrase's last note to the nearest degree whose pitch class is in `targets`. */
function endOn(m: MNote[], targets: number[]): MNote[] {
  const out = m.map((n) => ({ ...n }));
  const last = out[out.length - 1];
  let best = last.d;
  let bd = 99;
  for (let d = last.d - 3; d <= last.d + 3; d++)
    if (targets.includes(((d % 7) + 7) % 7) && Math.abs(d - last.d) < bd) {
      bd = Math.abs(d - last.d);
      best = d;
    }
  last.d = best;
  return out;
}

export interface Themes {
  /** beats per phrase unit (the motif's length, rounded up to whole bars) */
  unit: number;
  a: MNote[];
  b: MNote[];
  /** the motif as written */
  motif: MNote[];
}

export function buildThemes(song: SongNote[], key: Key, meter: number, seed: number): Themes {
  const r = rng(seed);
  const motif = motifOf(song, key);
  const unit = Math.ceil(span(motif) / meter) * meter;
  const M = fit(motif, unit);
  const top = Math.max(...M.map((n) => n.d));
  // ---- A: statement, sequence, fragmentation, cadence
  const seqStep = r() < 0.6 ? 1 : 2;
  const a2 = endOn(shift(M, seqStep), [4, 1]);
  const half = Math.max(1, M.findIndex((n) => n.t >= unit / 2));
  const head = M.slice(0, half);
  const headLen = span(head);
  // the head twice, rising a step; the second statement holds its last note
  let a3: MNote[] = [...shift(head, 0), ...shift(head, 1, headLen)];
  a3 = fit(a3.length ? a3 : M, unit);
  if (span(a3) < unit) a3[a3.length - 1].b = unit - a3[a3.length - 1].t;
  // the cadence: the motif's head lifted a third, then a stepwise descent home in the motif's
  // own rhythm ("... 3 2 1"), the last note held
  const lifted = shift(head, 2);
  const tail = M.filter((n) => n.t >= headLen);
  const homeD = top >= 5 ? 7 : 0;
  const a4: MNote[] = [...lifted.map((n) => ({ ...n }))];
  tail.forEach((n, i) => a4.push({ d: homeD + (tail.length - 1 - i), t: n.t, b: n.b }));
  if (tail.length === 0) a4.push({ d: homeD, t: headLen, b: unit - headLen });
  a4[a4.length - 1].b = unit - a4[a4.length - 1].t;
  const a = [...M, ...shift(a2, 0, unit), ...shift(a3, 0, unit * 2), ...shift(a4, 0, unit * 3)];
  // ---- B: the motif inverted around the mediant, augmented, ending on the dominant
  const pivot = M[0].d;
  const inv = M.map((n) => ({ d: pivot + 2 - (n.d - pivot), t: n.t, b: n.b }));
  const b1 = endOn(inv, [2, 4]);
  const b2 = endOn(shift(inv, -1), [0, 5]);
  // augmentation: the head at half speed
  const aug = fit(
    head.map((n) => ({ d: n.d + 3, t: n.t * 2, b: n.b * 2 })),
    unit,
  );
  const b4 = endOn(fit(shift(M, 2).map((n, i) => ({ ...n, d: i === 0 ? n.d : n.d })), unit), [4]);
  b4[b4.length - 1].b = unit - b4[b4.length - 1].t;
  let b = [...b1, ...shift(b2, 0, unit), ...shift(aug, 0, unit * 2), ...shift(b4, 0, unit * 3)];
  // the answer sings a little above the main theme, never sinking below it
  const mean = (x: MNote[]) => x.reduce((s2, n) => s2 + n.d * n.b, 0) / x.reduce((s2, n) => s2 + n.b, 0);
  const lift = Math.round((mean(a) + 2 - mean(b)) / 7) * 7;
  b = shift(b, lift);
  return { unit, a, b, motif: M };
}

// ------------------------------------------------------------------ harmony

export interface Chord {
  /** degree of the root (0..6) */
  root: number;
  /** MIDI pitch classes in the chord (root first) */
  pcs: number[];
  /** a major V borrowed in minor keys, a seventh added, etc. */
  tag?: string;
}

function triad(key: Key, root: number, opts: { seventh?: boolean; majorV?: boolean } = {}): Chord {
  const pcs = [0, 2, 4, ...(opts.seventh ? [6] : [])].map((i) => key.midi(root + i) % 12);
  // the harmonic minor's major dominant: raise the chord's third
  if (opts.majorV) pcs[1] = (pcs[1] + 1) % 12;
  return { root, pcs, tag: opts.majorV ? 'V' : undefined };
}

/** How good it is to move from chord root a to b (functional harmony, adapted per mode). */
function moveScore(a: number, b: number, key: Key): number {
  const T: Record<number, Record<number, number>> = {
    0: { 0: -0.6, 1: 0.6, 2: 0.2, 3: 1.2, 4: 1.2, 5: 1, 6: 0.1 },
    1: { 0: 0, 1: -0.6, 2: 0, 3: 0.2, 4: 1.6, 5: 0.2, 6: 0.6 },
    2: { 0: 0.2, 1: 0.2, 2: -0.6, 3: 0.9, 4: 0.3, 5: 1.2, 6: 0 },
    3: { 0: 1, 1: 0.9, 2: 0.1, 3: -0.6, 4: 1.4, 5: 0.3, 6: 0.3 },
    4: { 0: 1.6, 1: 0, 2: 0.1, 3: 0.4, 4: -0.6, 5: 1, 6: 0 },
    5: { 0: 0.3, 1: 1.1, 2: 0.3, 3: 1.2, 4: 0.8, 5: -0.6, 6: 0 },
    6: { 0: 1, 1: 0, 2: 0.6, 3: 0, 4: 0.4, 5: 0.3, 6: -0.6 },
  };
  let s = T[a][b];
  // modal colour: Mixolydian loves bVII-I, Dorian IV (major), Lydian II (major), Phrygian bII-i
  if (key.mode === 'mixolydian' && a === 6 && b === 0) s += 1;
  if (key.mode === 'dorian' && b === 3) s += 0.4;
  if (key.mode === 'lydian' && b === 1) s += 0.5;
  if (key.mode === 'phrygian' && a === 1 && b === 0) s += 1.2;
  return s;
}

/** The diminished triad in major (vii) and the ii in minor are used sparingly. */
function chordPenalty(root: number, key: Key): number {
  const pcs = [0, 2, 4].map((i) => key.midi(root + i) - key.midi(root));
  const dim = pcs[2] === 6;
  return dim ? -3.5 : 0;
}

/**
 * Harmonise a melody bar by bar (two chords per bar where `split` is set): a Viterbi search for
 * the best chord sequence. `cadences` maps bar index to the wanted chord root (4 = V, 0 = I).
 */
export function harmonise(mel: MNote[], key: Key, meter: number, bars: number, cadences: Record<number, number>, seed: number): Chord[] {
  const r = rng(seed);
  const roots = [0, 1, 2, 3, 4, 5, 6];
  const fitScore = (bar: number, root: number): number => {
    const ch = triad(key, root);
    let s = chordPenalty(root, key);
    for (const n of mel) {
      if (n.t + n.b <= bar * meter || n.t >= (bar + 1) * meter) continue;
      const on = n.t - bar * meter;
      const strong = strongAt(on, meter);
      const len = Math.min(n.b, 2);
      const pc = key.midi(n.d) % 12;
      // a note that began in an earlier bar and is still sounding at the downbeat counts too
      const w = on < 0 ? 2 : strong * (0.6 + len * 0.4);
      s += ch.pcs.includes(pc) ? w : -w * 1.1;
    }
    return s;
  };
  // dp[bar][root] = best score, back[bar][root] = previous root
  const dp: number[][] = [];
  const back: number[][] = [];
  for (let bar = 0; bar < bars; bar++) {
    dp.push([]);
    back.push([]);
    for (const c of roots) {
      let f = fitScore(bar, c) + (r() - 0.5) * 0.3;
      if (cadences[bar] !== undefined) f += cadences[bar] === c ? 6 : -4;
      if (bar === 0) {
        dp[bar][c] = f + (c === 0 ? 2 : 0);
        back[bar][c] = -1;
        continue;
      }
      let best = -Infinity;
      let arg = 0;
      for (const p of roots) {
        const v = dp[bar - 1][p] + moveScore(p, c, key) * 1.2;
        if (v > best) {
          best = v;
          arg = p;
        }
      }
      dp[bar][c] = best + f;
      back[bar][c] = arg;
    }
  }
  let c = 0;
  let best = -Infinity;
  for (const x of roots)
    if (dp[bars - 1][x] > best) {
      best = dp[bars - 1][x];
      c = x;
    }
  const seq: number[] = new Array(bars);
  for (let bar = bars - 1; bar >= 0; bar--) {
    seq[bar] = c;
    c = back[bar][c];
  }
  return seq.map((root, i) => {
    // the dominant before a tonic cadence is major (and a seventh) in minor keys
    const toTonic = seq[i + 1] === 0 || i === bars - 1;
    const majorV = root === 4 && key.minorish && toTonic && key.mode !== 'phrygian';
    return triad(key, root, { majorV, seventh: root === 4 && toTonic });
  });
}

// ------------------------------------------------------------------ voices

/** Close voicing of the chord near `centre`, moving as little as possible from `prev`. */
export function voiceLead(ch: Chord, n: number, centre: number, prev: number[] | null): number[] {
  let best: number[] = [];
  let bs = Infinity;
  const pcs = ch.pcs;
  for (let inv = 0; inv < pcs.length; inv++) {
    for (let base = centre - 9; base <= centre + 3; base++) {
      if (((base % 12) + 12) % 12 !== pcs[inv]) continue;
      const v = [base];
      for (let k = 1; k < n; k++) {
        const pc = pcs[(inv + k) % pcs.length];
        let x = v[k - 1] + 1;
        while (((x % 12) + 12) % 12 !== pc) x++;
        v.push(x);
      }
      const mid = (v[0] + v[v.length - 1]) / 2;
      let s = Math.abs(mid - centre) * 0.5;
      if (prev && prev.length === n) for (let k = 0; k < n; k++) s += Math.abs(v[k] - prev[k]);
      if (s < bs) {
        bs = s;
        best = v;
      }
    }
  }
  return best;
}

/** Sounding melody pitch at beat time t (or null in a rest). */
function soundingAt(mel: { m: number; t: number; b: number }[], t: number): number | null {
  for (const n of mel) if (t >= n.t && t < n.t + n.b) return n.m;
  return null;
}

/**
 * A counter-melody below the theme: one note per beat where the melody holds, one per bar where
 * it moves, each a chord tone consonant with the melody (3rds, 6ths), smooth, in contrary motion
 * where it can, never in parallel fifths or octaves.
 */
export function counterLine(mel: { m: number; t: number; b: number }[], chords: Chord[], meter: number, lo: number, hi: number, seed: number): { m: number; t: number; b: number }[] {
  const r = rng(seed);
  const out: { m: number; t: number; b: number }[] = [];
  let prev = Math.round((lo + hi) / 2);
  let prevMel: number | null = null;
  let prevIv = -1;
  const bars = chords.length;
  for (let bar = 0; bar < bars; bar++) {
    const ch = chords[bar];
    // where the melody is busy, the counter-line holds; where it holds, the counter-line moves
    const onsets = mel.filter((n) => n.t >= bar * meter && n.t < (bar + 1) * meter).length;
    const step = onsets >= meter ? meter : onsets >= meter / 2 ? meter / (meter === 3 ? 3 : 2) : 1;
    for (let t = bar * meter; t < (bar + 1) * meter; t += step) {
      const m = soundingAt(mel, t);
      let best = prev;
      let bs = -Infinity;
      for (let c = lo; c <= hi; c++) {
        const strong = t === bar * meter;
        const isCt = ch.pcs.includes(((c % 12) + 12) % 12);
        if (!isCt && strong) continue;
        let s = -Math.abs(c - prev) * 0.45 + (isCt ? 0 : -1.5);
        if (m !== null) {
          if (c >= m) continue;
          const iv = (m - c) % 12;
          if (iv === 3 || iv === 4 || iv === 8 || iv === 9) s += 2.2;
          else if (iv === 0 || iv === 7) s += prevIv === iv ? -4 : 0.3;
          else if (iv === 5) s -= 0.6;
          else s -= 4;
          if (prevMel !== null) {
            const dm = Math.sign(m - prevMel);
            const dc = Math.sign(c - prev);
            if (dm !== 0 && dc === -dm) s += 1;
            if (dm !== 0 && dc === dm && (iv === 0 || iv === 7)) s -= 3;
          }
          if (m - c > 16) s -= 2;
        }
        s += (r() - 0.5) * 0.4;
        if (s > bs) {
          bs = s;
          best = c;
        }
      }
      out.push({ m: best, t, b: step });
      if (m !== null) prevIv = (m - best) % 12;
      prev = best;
      prevMel = m;
    }
  }
  // tie repeated notes into longer ones
  const tied: typeof out = [];
  for (const n of out) {
    const p = tied[tied.length - 1];
    if (p && p.m === n.m && p.t + p.b === n.t) p.b += n.b;
    else tied.push({ ...n });
  }
  return tied;
}

// ------------------------------------------------------------------ orchestration

/** Held accompaniment notes that continue the same pitch are joined (no re-strike every bar). */
function mergeTies(notes: Placed[]): Placed[] {
  const out: Placed[] = [];
  const open = new Map<string, Placed>();
  for (const n of [...notes].sort((a, b) => a.t - b.t)) {
    if (!n.tie) {
      out.push(n);
      continue;
    }
    const k = `${n.inst}|${n.midi}`;
    const p = open.get(k);
    if (p && n.t - (p.t + p.dur) < 0.04 && p.dur < 12) {
      p.dur = n.t + n.dur - p.t;
      p.vel = Math.max(p.vel, n.vel);
      continue;
    }
    const c = { ...n };
    open.set(k, c);
    out.push(c);
  }
  return out;
}

export type Texture =
  | 'pad' // sustained strings
  | 'padLow' // cellos and basses only
  | 'arp' // harp arpeggios
  | 'pizz' // pizzicato bass and off-beat chords
  | 'waltz' // bass on 1, chords on 2 and 3
  | 'ostinato' // repeated staccato eighths in the violas
  | 'march' // snare, bass drum and low brass on the beats
  | 'chorale' // horns and trombones holding the chords
  | 'shimmer' // violins tremolo high, celesta sparkle
  | 'timp' // timpani on the strong beats, rolls into climaxes
  | 'pulse' // basses and timpani pulsing eighths (bosses)
  | 'drone' // a tonic pedal in the basses and a soft choir
  | 'choir' // the choir holding the chords
  | 'groove' // the level's own percussion (see Palette.perc)
  | 'jig' // 6/8 folk: bass on the dotted beats, guitar strums between
  | 'fire' // 3+3+2 driving bass, low brass stabs
  | 'viennese' // waltz with the second beat a touch early, harp rolls
  | 'scherzo' // 2/4 oom-pah in pizzicato and staccato bassoon
  | 'gallop' // strings galloping (eighth, two sixteenths), horns holding
  | 'bossa' // syncopated guitar comping with sevenths, a walking bass
  | 'lullaby' // rolled harp chords, the cellos rocking softly
  | 'deep5' // 5/4 in 3+2: a slow ostinato in the lowest instruments

/** The world's percussion: folk (shaker, tambourine, frame drum), taiko (big drums), jungle
 *  (bongos and frame drum, syncopated), clock (woodblock tick-tock), sea (shaker swells and
 *  triangle), deep (slow taiko heartbeat), battle (taiko and snare). */
export type Groove = 'folk' | 'taiko' | 'jungle' | 'clock' | 'sea' | 'deep' | 'battle' | 'brush' | 'gallop';

/** The instruments that give a world its colour, standing in for the orchestral defaults. */
export interface Palette {
  /** plays the 'arp' texture (default harp) */
  arp?: InstName;
  /** plays the off-beat chords of 'pizz' (default pizzicato violins) */
  chords?: InstName;
  /** plays the sparkle answers of 'shimmer' (default celesta) */
  sparkle?: InstName;
  /** holds the upper voices of 'pad' (default violas and violins) */
  pad?: InstName;
  perc?: Groove;
}

export interface SectionPlan {
  /** which melody: the main theme, the answer, the bare motif, a development, or none */
  theme: 'a' | 'b' | 'motif' | 'dev' | 'none';
  /** instruments that carry the melody (doubled at their own octaves) */
  lead: InstName[];
  /** instruments on the counter-melody */
  counter?: InstName[];
  textures: Texture[];
  /** dynamic at the start and end of the section (0..1) */
  dyn: [number, number];
  /** for 'none' and 'dev' sections: length in phrase units */
  units?: number;
  /** slow down into the last bar (the final cadence) */
  rit?: boolean;
  /** cymbal crash at the start */
  crash?: boolean;
  /** how the melody is played: slurred phrases (default), every note separate, or slurred in pairs */
  artic?: 'legato' | 'detached' | 'pairs';
  /**
   * for 'dev' sections: instead of developing the theme, the Hush's five falling notes, in the
   * piece's own key, left hanging (or, 'resolved', reaching home at last: the finale)
   */
  hush?: true | 'resolved';
}

export interface ScorePlan {
  id: string;
  key: Key;
  /** beats per bar; 6 is 6/8 counted in eighths (bpm is then eighths per minute) */
  meter: number;
  bpm: number;
  song: SongNote[];
  form: SectionPlan[];
  /** sections the loop returns to after the last (the intro plays once) */
  loopFrom: number;
  seed: number;
  /** concert hall reverb time */
  rt60?: number;
  /** foreign motifs quoted in development sections (the finale's memories) */
  quotes?: SongNote[][];
  palette?: Palette;
}

/** Octave placement of a melody for an instrument: as close to its sweet spot as fits. */
function octaveFor(inst: InstName, mel: { m: number }[]): number {
  const [lo, hi] = instRange(inst);
  const sweet: Partial<Record<InstName, number>> = {
    flute: 79,
    piccolo: 91,
    oboe: 74,
    clarinet: 67,
    bassoon: 53,
    horns: 62,
    trumpets: 70,
    trombones: 55,
    tuba: 43,
    violins: 76,
    violas: 64,
    cellos: 57,
    basses: 43,
    choir: 67,
    choirOo: 67,
    celesta: 84,
    glock: 88,
    harp: 72,
    chimes: 65,
  };
  const target = sweet[inst] ?? (lo + hi) / 2;
  const mins = Math.min(...mel.map((n) => n.m));
  const maxs = Math.max(...mel.map((n) => n.m));
  const mid = (mins + maxs) / 2;
  let best = 0;
  let bs = Infinity;
  for (let o = -36; o <= 36; o += 12) {
    if (mins + o < lo || maxs + o > hi) continue;
    const s = Math.abs(mid + o - target);
    if (s < bs) {
      bs = s;
      best = o;
    }
  }
  return best;
}

interface Ctx {
  plan: ScorePlan;
  out: Placed[];
  /** seconds per beat (may change with ritardando) */
  spb: number;
  r: () => number;
  voicing: number[] | null;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** A phrase-shaped dynamic: rises to the phrase's three-quarter point, eases off at its end. */
function dynAt(sec: SectionPlan, u: number, phraseU: number): number {
  const base = sec.dyn[0] + (sec.dyn[1] - sec.dyn[0]) * u;
  const arch = Math.sin(Math.PI * Math.min(1, phraseU * 1.15)) * 0.1;
  return clamp01(base + arch);
}

/** Compose the whole piece into placed notes, with `loops` passes of the looping part. */
export function compose(plan: ScorePlan, loops = 1): { notes: Placed[]; loopStart: number; length: number } {
  const key = plan.key;
  const themes = buildThemes(plan.song, key, plan.meter, plan.seed);
  const unitBars = themes.unit / plan.meter;
  const ctx: Ctx = { plan, out: [], spb: 60 / plan.bpm, r: rng(plan.seed * 7 + 3), voicing: null };
  let beat = 0;
  let time = 0;
  let loopStart = 0;
  const order: number[] = [];
  for (let i = 0; i < plan.form.length; i++) order.push(i);
  for (let l = 1; l < loops; l++) for (let i = plan.loopFrom; i < plan.form.length; i++) order.push(i);
  let first = true;
  for (const si of order) {
    if (si === plan.loopFrom && first) {
      loopStart = time;
      first = false;
    }
    const sec = plan.form[si];
    const res = renderSection(ctx, sec, themes, unitBars, time, si);
    time += res.seconds;
    beat += res.beats;
  }
  void beat;
  ctx.out = mergeTies(ctx.out);
  ctx.out.sort((a, b) => a.t - b.t);
  return { notes: ctx.out, loopStart, length: time };
}

/** The melody line of a section, in beats from the section start, as MIDI. */
function sectionMelody(sec: SectionPlan, th: Themes, key: Key, units: number, quotes: SongNote[][] | undefined, r: () => number, meter = 4): { m: number; t: number; b: number }[] {
  const toM = (ns: MNote[]) => ns.map((n) => ({ m: key.midi(n.d), t: n.t, b: n.b }));
  if (sec.theme === 'a') return toM(th.a);
  if (sec.theme === 'b') return toM(th.b);
  if (sec.theme === 'motif') {
    const out: { m: number; t: number; b: number }[] = [];
    for (let u = 0; u < units; u++) for (const n of toM(th.motif)) out.push({ ...n, t: n.t + u * th.unit });
    return out;
  }
  if (sec.theme === 'dev') {
    // development: the motif's head handed around and climbing by sequence, or, in the finale,
    // the songs of every world remembered one after another
    const out: { m: number; t: number; b: number }[] = [];
    const half = th.motif.filter((n) => n.t < th.unit / 2);
    if (sec.hush) {
      // once, across the whole section (in 6/8 a beat is an eighth: it keeps its quarter-note pace)
      const k = meter === 6 ? 2 : 1;
      const notes = [...HUSH_DEGREES, ...(sec.hush === 'resolved' ? [{ d: 1, b: 4 }] : [])];
      const end = units * th.unit;
      let t = 0;
      for (const n of notes) {
        if (t >= end) break;
        out.push({ m: key.midi(n.d - 1), t, b: Math.min(n.b * k, end - t) });
        t += n.b * k;
      }
      return out;
    }
    for (let u = 0; u < units; u++) {
      if (quotes && quotes.length) {
        const q = quotes[u % quotes.length];
        let t = 0;
        for (const n of q) {
          if (t >= th.unit) break;
          out.push({ m: n.m, t: u * th.unit + t, b: Math.min(n.b, th.unit - t) });
          t += n.b;
        }
        continue;
      }
      const step = [0, 2, -1, 3, 1, 4][u % 6] + (r() < 0.2 ? 1 : 0);
      for (const n of half) out.push({ m: key.midi(n.d + step), t: u * th.unit + n.t, b: n.b });
      for (const n of half) out.push({ m: key.midi(n.d + step + 2), t: u * th.unit + th.unit / 2 + n.t, b: n.b });
    }
    return out;
  }
  return [];
}

function renderSection(ctx: Ctx, sec: SectionPlan, th: Themes, unitBars: number, t0: number, si: number): { seconds: number; beats: number } {
  const { plan } = ctx;
  const key = plan.key;
  const meter = plan.meter;
  const units = sec.theme === 'a' || sec.theme === 'b' ? 4 : sec.units ?? 2;
  const bars = units * unitBars;
  const beats = bars * meter;
  const mel = sectionMelody(sec, th, key, units, plan.quotes, ctx.r, meter);
  // harmony: cadences at the end of every second phrase unit (half cadence) and the last bar
  const cad: Record<number, number> = {};
  if (sec.theme === 'a' || sec.theme === 'b' || sec.theme === 'motif') {
    cad[unitBars * 2 - 1] = 4;
    cad[bars - 1] = sec.theme === 'b' ? 4 : 0;
  }
  if (sec.theme === 'none') {
    // an intro or a bridge: tonic, subdominant, dominant colours
    for (let b = 0; b < bars; b++) cad[b] = [0, 3, 5, 4][b % 4];
    cad[bars - 1] = 4;
  }
  const melDeg: MNote[] = mel.map((n) => ({ d: key.degree(n.m), t: n.t, b: n.b }));
  const chords = harmonise(melDeg, key, meter, bars, cad, plan.seed * 31 + si * 7);
  // time: one second-per-beat, with a ritardando into the last bar if asked
  const beatTime: number[] = [];
  let acc = t0;
  for (let b = 0; b <= beats; b++) {
    beatTime.push(acc);
    const slow = sec.rit && b >= beats - meter * 1.5 ? 1 + ((b - (beats - meter * 1.5)) / (meter * 1.5)) * 0.5 : 1;
    acc += ctx.spb * slow;
  }
  const T = (beat: number) => {
    const i = Math.max(0, Math.min(beats - 1, Math.floor(beat)));
    return beatTime[i] + (beatTime[i + 1] - beatTime[i]) * (beat - i);
  };
  const D = (beat: number, len: number) => T(beat + len) - T(beat);
  const dyn = (beat: number) => dynAt(sec, beat / beats, (beat % (unitBars * meter * 2)) / (unitBars * meter * 2));
  const hum = () => (ctx.r() - 0.5) * 0.016;
  const add = (inst: InstName, m: number, beat: number, len: number, vel: number, artic?: Artic, lv = 1, tie = false) => {
    const [lo, hi] = instRange(inst);
    while (m < lo) m += 12;
    while (m > hi) m -= 12;
    ctx.out.push({ inst, midi: m, t: Math.max(0, T(beat) + (tie || inst === 'timpani' || inst === 'bassdrum' || inst === 'snare' || inst === 'cymbal' ? 0 : hum())), dur: Math.max(0.06, D(beat, len)), vel: clamp01(vel), artic, lv, seed: Math.floor(ctx.r() * 4), tie });
  };
  /** a held accompaniment note: the same note continuing into the next bar is not re-struck */
  const hold = (inst: InstName, m: number, beat: number, len: number, vel: number, lv = 1) => add(inst, m, beat, len, vel, 'sus', lv, true);
  const sub = meter === 6 ? 1 : 0.5;
  const strongAcc = (beat: number) => (beat % meter === 0 ? 0.06 : strongAt(beat % meter, meter) > 1 ? 0.03 : 0);

  // ---- melody, doubled by every lead at its own octave, played in slurred phrases
  const phrase = (line: { m: number; t: number; b: number }[], inst: InstName, o: number, base: (t: number) => number, artic: SectionPlan['artic']) => {
    const groups: { m: number; t: number; b: number }[][] = [];
    for (const n of line) {
      const g = groups[groups.length - 1];
      const prev = g?.[g.length - 1];
      const brk =
        !prev ||
        artic === 'detached' ||
        (artic === 'pairs' && g.length >= 2) ||
        prev.t + prev.b < n.t - 1e-6 ||
        Math.floor((n.t + 1e-6) / th.unit) !== Math.floor((prev.t + 1e-6) / th.unit);
      if (brk) groups.push([n]);
      else g.push(n);
    }
    const mean = line.reduce((a, n) => a + n.m, 0) / Math.max(1, line.length);
    for (const g of groups) {
      // dynamics follow the line: higher notes a little louder, the phrase's end eases off
      const vel = (n: { m: number; t: number }, k: number) => base(n.t) + strongAcc(n.t) + ((n.m - mean) / 12) * 0.08 - (k === g.length - 1 && g.length > 1 ? 0.05 : 0);
      const detached = artic === 'detached';
      const first = g[0];
      const lastK = g.length - 1;
      const len = (n: { b: number }, k: number) => n.b * (k === lastK ? (detached ? 0.6 : 0.94) : 1);
      const [lo, hi] = instRange(inst);
      const fitM = (m: number) => {
        while (m < lo) m += 12;
        while (m > hi) m -= 12;
        return m;
      };
      ctx.out.push({
        inst,
        midi: fitM(first.m + o),
        t: Math.max(0, T(first.t) + hum()),
        dur: Math.max(0.06, D(first.t, len(first, 0))),
        vel: clamp01(vel(first, 0)),
        artic: detached && first.b <= 0.5 ? 'stacc' : 'sus',
        lv: 1,
        seed: Math.floor(ctx.r() * 4),
        legato: g.slice(1).map((n, k) => ({ midi: fitM(n.m + o), dur: Math.max(0.06, D(n.t, len(n, k + 1))), vel: clamp01(vel(n, k + 1)) })),
      });
    }
  };
  sec.lead.forEach((inst, li) => phrase(mel, inst, octaveFor(inst, mel), (t) => dyn(t) - li * 0.05, sec.artic));
  // ---- counter-melody
  if (sec.counter?.length && mel.length) {
    const lo = Math.min(...mel.map((n) => n.m)) - 14;
    const hi = Math.max(...mel.map((n) => n.m)) - 3;
    const cl = counterLine(mel, chords, meter, lo, hi, plan.seed * 13 + si);
    for (const inst of sec.counter) phrase(cl, inst, octaveFor(inst, cl), (t) => dyn(t) - 0.1, sec.artic === 'detached' ? 'pairs' : 'legato');
  }
  // ---- accompaniment, bar by bar
  for (let bar = 0; bar < bars; bar++) {
    const ch = chords[bar];
    const b0 = bar * meter;
    const v = dyn(b0);
    const voicing = voiceLead(ch, 4, 60, ctx.voicing);
    ctx.voicing = voicing;
    const rootLow = (() => {
      let x = 36 + ((ch.pcs[0] - 36) % 12 + 12) % 12;
      if (x > 45) x -= 12;
      return x;
    })();
    const lastBar = bar === bars - 1;
    for (const tx of sec.textures) {
      switch (tx) {
        case 'pad': {
          const padI = plan.palette?.pad;
          for (const [i, m] of voicing.entries()) hold(padI ?? (i < 2 ? 'violas' : 'violins'), m, b0, meter, v - 0.2, padI ? 0.5 : 0.6);
          hold('cellos', rootLow + 12, b0, meter, v - 0.14, 0.75);
          hold('basses', rootLow, b0, meter, v - 0.16, 0.75);
          break;
        }
        case 'padLow': {
          hold('cellos', rootLow + 12, b0, meter, v - 0.12, 0.75);
          hold('cellos', voicing[1], b0, meter, v - 0.22, 0.55);
          hold('basses', rootLow, b0, meter, v - 0.14, 0.75);
          break;
        }
        case 'arp': {
          // up through the chord across two octaves, then back
          const tones = [voicing[0] - 12, voicing[1] - 12, voicing[2] - 12, voicing[0], voicing[1], voicing[2], voicing[3] ?? voicing[0] + 12];
          const pat = meter === 3 || meter === 6 ? [0, 1, 2, 3, 4, 5] : meter === 2 ? [0, 1, 2, 4] : meter === 5 ? [0, 1, 2, 3, 4, 5, 6, 5, 4, 2] : [0, 1, 2, 3, 4, 5, 6, 5];
          const step = meter / pat.length;
          const arpI = plan.palette?.arp ?? 'harp';
          pat.forEach((k, i) => add(arpI, tones[k], b0 + i * step, step * 2.5, v - 0.12 + (i === 0 ? 0.08 : 0)));
          break;
        }
        case 'pizz': {
          const beatsP = meter % 2 ? [0] : [0, meter / 2];
          for (const bt of beatsP) add('basses', bt > 0 ? rootLow + 7 : rootLow, b0 + bt, 0.5, v - 0.05, 'pizz');
          const chI = plan.palette?.chords;
          for (let bt = meter === 6 ? 2 : 0.5; bt < meter; bt += meter === 6 ? 3 : 1) for (const m of voicing.slice(0, 3)) add(chI ?? 'violins', m, b0 + bt, 0.3, v - 0.25, chI ? 'stacc' : 'pizz', chI ? 0.4 : 0.5);
          break;
        }
        case 'waltz': {
          add('basses', rootLow, b0, 0.8, v - 0.05, 'pizz');
          add('cellos', rootLow + 12, b0, 0.8, v - 0.1, 'pizz', 0.7);
          for (const bt of [1, 2]) for (const m of voicing.slice(0, 3)) add(bt === 1 ? 'violas' : 'violins', m, b0 + bt, 0.45, v - 0.22, 'stacc', 0.55);
          break;
        }
        case 'ostinato': {
          const tones = [voicing[0], voicing[2], voicing[1], voicing[2]];
          const n = Math.round(meter / sub);
          for (let i = 0; i < n; i++) add('violas', tones[i % 4], b0 + i * sub, sub * 0.8, v - 0.18 + (i % 2 ? 0 : 0.05), 'stacc', 0.6);
          break;
        }
        case 'march': {
          add('basses', rootLow, b0, 0.5, v, 'stacc');
          add('tuba', rootLow + 12 > 50 ? rootLow : rootLow + 12, b0, 0.5, v - 0.1, 'stacc', 0.8);
          if (meter === 4) {
            add('basses', rootLow + 7, b0 + 2, 0.5, v - 0.05, 'stacc');
            add('tuba', rootLow + 7, b0 + 2, 0.5, v - 0.15, 'stacc', 0.8);
          }
          const sn = meter === 4 ? [1, 3, 3.5] : [1, 2];
          for (const bt of sn) add('snare', 60, b0 + bt, 0.1, v - 0.25 + (bt % 1 ? -0.1 : 0));
          if (bar % 2 === 0) add('bassdrum', 36, b0, 0.5, v - 0.15);
          break;
        }
        case 'chorale': {
          const hv = voiceLead(ch, 3, 55, null);
          hv.forEach((m) => hold('horns', m, b0, meter, v - 0.15, 0.7));
          hold('trombones', rootLow + 12, b0, meter, v - 0.2, 0.65);
          break;
        }
        case 'shimmer': {
          for (const m of voicing.slice(1, 4)) add('violins', m + 12, b0, meter, v - 0.28, 'trem', 0.45);
          // a celesta answering the motif's head, every other bar
          if (bar % 2 === 1) {
            const hd = th.motif.filter((n) => n.t < meter);
            for (const n of hd) add(plan.palette?.sparkle ?? 'celesta', key.midi(n.d) + 12, b0 + n.t, n.b, v - 0.15);
          }
          break;
        }
        case 'timp': {
          const tonicish = ch.root === 0 || ch.root === 4;
          if (tonicish) add('timpani', rootLow + 12 > 57 ? rootLow : rootLow + 12, b0, 0.5, v - 0.08);
          if (meter === 4 && bar % 2 === 1) add('timpani', rootLow + 12 > 57 ? rootLow : rootLow + 12, b0 + 3.5, 0.5, v - 0.2);
          if (lastBar) add('timpani', rootLow + 12 > 57 ? rootLow : rootLow + 12, b0, meter, v - 0.1, 'roll');
          break;
        }
        case 'pulse': {
          for (let i = 0; i < meter / sub; i++) add('basses', rootLow, b0 + i * sub, sub * 0.7, v - 0.05 + (i % 2 ? -0.1 : 0.05), 'stacc');
          for (let i = 0; i < meter / sub; i++) add('cellos', rootLow + 12, b0 + i * sub, sub * 0.7, v - 0.12, 'stacc', 0.7);
          if (bar % 2 === 0) add('timpani', rootLow + 12 > 57 ? rootLow : rootLow + 12, b0, 0.4, v);
          break;
        }
        case 'drone': {
          if (bar % 2 === 0) {
            hold('basses', 36 + ((key.tonic - 36) % 12 + 12) % 12, b0, meter * 2, v - 0.18, 0.8);
            hold('choirOo', key.tonic, b0, meter * 2, v - 0.3, 0.6);
          }
          break;
        }
        case 'jig': {
          // 6/8: low string on each dotted beat, the guitar strums between (a strum is a fast spread)
          add('guitar', rootLow + 12, b0, 1.5, v - 0.05);
          add('guitar', rootLow + 19, b0 + 3, 1.5, v - 0.1);
          for (const bt of [1, 2, 4, 5]) voicing.slice(0, 3).forEach((m, k) => add('guitar', m, b0 + bt + k * 0.04, 0.9, v - 0.2 - (bt % 3 === 1 ? 0.05 : 0)));
          add('cellos', rootLow + 12, b0, 1, v - 0.2, 'pizz', 0.6);
          break;
        }
        case 'fire': {
          // 3+3+2: the bass drives the bar, the low brass bark on the off-beat
          for (const [bt, iv] of [[0, 0], [1.5, 0], [3, 7]] as const) {
            add('basses', rootLow + iv, b0 + bt, 0.6, v, 'stacc');
            add('cellos', rootLow + 12 + iv, b0 + bt, 0.6, v - 0.06, 'stacc', 0.8);
            add('bassoon', rootLow + 12 + iv, b0 + bt, 0.6, v - 0.12, 'stacc', 0.7);
          }
          if (bar % 2 === 1) for (const m of voicing.slice(0, 3)) add('trombones', m - 12, b0 + 1.5, 0.5, v - 0.08, 'stacc', 0.7);
          break;
        }
        case 'viennese': {
          add('basses', rootLow, b0, 0.9, v - 0.05, 'pizz');
          add('cellos', rootLow + 12, b0, 0.8, v - 0.1, 'stacc', 0.7);
          // the second beat comes a little early, the third a little late: the Viennese lilt
          for (const [bt, inst] of [[0.9, 'violas'], [2.05, 'violins']] as const) for (const m of voicing.slice(0, 3)) add(inst, m, b0 + bt, 0.5, v - 0.22, 'stacc', 0.5);
          if (bar % 4 === 0) voicing.forEach((m, k) => add('harp', m - 12 + (k > 2 ? 12 : 0), b0 + k * 0.08, 2, v - 0.1));
          break;
        }
        case 'scherzo': {
          // oom-pah: bass on the beats, chords on the off-beats, all light and short
          for (let bt = 0; bt < meter; bt++) {
            add('basses', bt % 2 ? rootLow + 7 : rootLow, b0 + bt, 0.35, v - 0.05, 'pizz');
            add('bassoon', (bt % 2 ? rootLow + 7 : rootLow) + 12, b0 + bt, 0.3, v - 0.15, 'stacc', 0.7);
            for (const m of voicing.slice(0, 3)) add('violins', m, b0 + bt + 0.5, 0.3, v - 0.24, 'pizz', 0.5);
          }
          break;
        }
        case 'gallop': {
          for (let bt = 0; bt < meter; bt++)
            for (const [o, ln] of [[0, 0.45], [0.5, 0.22], [0.75, 0.22]] as const) {
              add('violas', voicing[1], b0 + bt + o, ln, v - 0.15 + (o === 0 ? 0.05 : 0), 'stacc', 0.6);
              add('cellos', rootLow + 12, b0 + bt + o, ln, v - 0.12 + (o === 0 ? 0.05 : 0), 'stacc', 0.65);
            }
          add('basses', rootLow, b0, 0.5, v, 'stacc');
          add('basses', rootLow + 7, b0 + 2, 0.5, v - 0.05, 'stacc');
          voiceLead(ch, 3, 57, null).forEach((m) => hold('horns', m, b0, meter, v - 0.18, 0.6));
          break;
        }
        case 'bossa': {
          // the guitar comps with sevenths on the syncopations; a soft bass walks root and fifth
          const sev = key.midi(ch.root + 6) % 12;
          const top = voicing[2];
          let s7 = top;
          while (((s7 % 12) + 12) % 12 !== sev) s7--;
          const comp = [voicing[0], voicing[1], s7 + (s7 < voicing[1] ? 12 : 0), voicing[2]];
          for (const bt of [0, 1.5, 2.5, 3.5]) comp.forEach((m, k) => add('guitar', m, b0 + bt + k * 0.015, 0.8, v - 0.2));
          for (const [bt, iv, ln] of [[0, 0, 1.4], [1.5, 7, 0.5], [2, 7, 1.4], [3.5, 0, 0.5]] as const) add('basses', rootLow + iv, b0 + bt, ln, v - 0.1, 'pizz');
          break;
        }
        case 'lullaby': {
          // a slow rolled chord, the cellos rocking on root and fifth
          voicing.forEach((m, k) => add('harp', m - 12 + (k >= 3 ? 12 : 0), b0 + k * 0.12, meter, v - 0.12));
          hold('cellos', rootLow + 12, b0, meter, v - 0.22, 0.6);
          break;
        }
        case 'deep5': {
          // 5/4 as 3 + 2: the bass holds, the contrabassoon and timpani mark the two halves
          hold('basses', rootLow, b0, meter, v - 0.12, 0.8);
          add('contrabassoon', rootLow, b0, 2.5, v - 0.1, 'sus', 0.7);
          add('contrabassoon', rootLow + 7, b0 + 3, 1.6, v - 0.16, 'sus', 0.6);
          add('timpani', rootLow + 12 > 57 ? rootLow : rootLow + 12, b0, 0.5, v - 0.12);
          add('timpani', rootLow + 12 > 57 ? rootLow : rootLow + 12, b0 + 3, 0.5, v - 0.22);
          break;
        }
        case 'groove': {
          groove(plan.palette?.perc, bar, b0, meter, v, lastBar, add);
          break;
        }
        case 'choir': {
          for (const m of voicing.slice(0, 3)) hold('choir', m, b0, meter, v - 0.25, 0.55);
          break;
        }
      }
    }
  }
  if (sec.crash) add('cymbal', 60, 0, 1, dyn(0) + 0.05);
  // a soft cymbal swell into the next section when this one ends loud
  if (sec.dyn[1] > 0.8) add('cymbal', 60, beats - meter, meter, sec.dyn[1] - 0.4, 'swell');
  return { seconds: beatTime[beats] - t0, beats };
}

type Add = (inst: InstName, m: number, beat: number, len: number, vel: number, artic?: Artic, lv?: number) => void;

/** One bar of a world's percussion. */
function groove(g: Groove | undefined, bar: number, b0: number, meter: number, v: number, last: boolean, add: Add): void {
  if (!g) return;
  const sub = meter === 6 ? 1 : 0.5;
  const steps = Math.round(meter / sub);
  switch (g) {
    case 'folk':
      for (let i = 0; i < steps; i++) add('shaker', 60, b0 + i * sub, 0.2, v - 0.32 + (i % (meter === 6 ? 3 : 2) ? -0.08 : 0));
      add('frameDrum', 60, b0, 0.5, v - 0.15);
      if (meter === 6) add('frameDrum', 60, b0 + 3, 0.5, v - 0.22);
      else if (meter === 4) add('frameDrum', 60, b0 + 2.5, 0.5, v - 0.3);
      for (const bt of meter === 6 ? [3] : meter === 3 ? [1, 2] : [1, 3]) add('tambourine', 60, b0 + bt, 0.2, v - 0.3);
      break;
    case 'taiko':
      add('taiko', 60, b0, 1, v);
      if (meter === 4) {
        add('taiko', 60, b0 + 1.5, 1, v - 0.2);
        add('taiko', 60, b0 + 3, 1, v - 0.12);
      } else add('taiko', 60, b0 + Math.floor(meter / 2), 1, v - 0.15);
      if (bar % 2 === 1) for (const bt of [meter - 0.5, meter - 0.25]) add('taiko', 60, b0 + bt, 0.5, v - 0.22);
      break;
    case 'jungle': {
      // three against four: the high bongo in threes over a four-beat frame drum
      for (let k = 0; k * (meter / 3) < meter - 1e-6; k++) add('bongo', 72, b0 + k * (meter / 3), 0.3, v - 0.2);
      for (const [bt, m] of [[0, 65], [1.75, 65], [2.5, 67]] as const) if (bt < meter) add('bongo', m, b0 + bt, 0.3, v - 0.14);
      add('frameDrum', 60, b0, 0.5, v - 0.12);
      for (let i = 0; i < steps; i++) add('shaker', 60, b0 + i * sub, 0.2, v - 0.36);
      break;
    }
    case 'clock':
      for (let i = 0; i < steps; i++) add('woodblock', i % 2 ? 77 : 82, b0 + i * sub, 0.15, v - 0.24 + (i % 2 ? -0.06 : 0));
      if (bar % 4 === 3) add('triangle', 60, b0 + meter - 1, 0.5, v - 0.32);
      break;
    case 'sea':
      add('shaker', 60, b0, 0.2, v - 0.3);
      if (bar % 2 === 0) add('triangle', 60, b0, 1, v - 0.4);
      if (bar % 4 === 3) add('cymbal', 60, b0, meter, v - 0.5, 'swell');
      break;
    case 'brush':
      // brushes: a soft swish on every eighth, the rim clicking the 3+3+2
      for (let i = 0; i < steps; i++) add('shaker', 60, b0 + i * sub, 0.2, v - 0.36 + (i % 2 ? -0.05 : 0.02));
      for (const bt of [0, 1.5, 3]) if (bt < meter) add('woodblock', 74, b0 + bt, 0.1, v - 0.34);
      break;
    case 'gallop':
      add('timpani', 45, b0, 0.4, v - 0.12);
      if (bar % 2 === 1) add('snare', 60, b0 + meter - 1, 1, v - 0.3, 'roll');
      break;
    case 'deep':
      add('taiko', 60, b0, 1, v - 0.15);
      add('taiko', 60, b0 + 0.75, 1, v - 0.3);
      if (meter === 5) add('frameDrum', 60, b0 + 3, 0.5, v - 0.28);
      if (last) add('tamtam', 60, b0, meter, v - 0.25);
      break;
    case 'battle':
      add('taiko', 60, b0, 1, v);
      add('taiko', 60, b0 + (meter === 4 ? 2.5 : Math.floor(meter / 2)), 1, v - 0.12);
      for (const bt of meter === 4 ? [1, 3, 3.5] : meter === 3 ? [1, 2] : [meter / 2]) add('snare', 60, b0 + bt, 0.1, v - 0.22);
      break;
  }
}
