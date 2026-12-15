// The concert hall: where each section sits, and the room around them. Pure DSP, rendered in
// blocks so the music worker can stream it and the demo renderer can write it to a file.
//
// Each instrument has a seat: a pan across the stage and a depth (strings in front, winds behind
// them, brass and percussion at the back). Depth sets how much of the instrument arrives dry, how
// dull it is (air absorbs the top end), how late its first reflections come and how much of it
// reaches the reverb. Reflections are per section group (a few taps off the side walls, opposite
// side louder), and the hall itself is an 8-line feedback delay network with frequency-dependent
// decay, so low notes ring longer than high ones, like a real room.
import { renderNote, type InstName, type NoteSpec } from './instruments';

export interface Seat {
  /** -1 left .. 1 right */
  pan: number;
  /** 0 front .. 1 back of the stage */
  depth: number;
  group: number;
}

/** The seating plan (from the audience): violins left, violas centre-right, cellos right with
 *  basses behind them, winds centre, horns left behind the winds, brass right, percussion back. */
export const SEATS: Record<InstName, Seat> = {
  violins: { pan: -0.55, depth: 0.1, group: 0 },
  violas: { pan: 0.2, depth: 0.15, group: 0 },
  cellos: { pan: 0.5, depth: 0.15, group: 1 },
  basses: { pan: 0.7, depth: 0.35, group: 1 },
  harp: { pan: -0.75, depth: 0.3, group: 0 },
  pizz: { pan: -0.2, depth: 0.12, group: 0 },
  flute: { pan: -0.15, depth: 0.45, group: 2 },
  piccolo: { pan: -0.25, depth: 0.45, group: 2 },
  oboe: { pan: 0.1, depth: 0.45, group: 2 },
  clarinet: { pan: -0.1, depth: 0.55, group: 2 },
  bassoon: { pan: 0.15, depth: 0.55, group: 2 },
  horns: { pan: -0.45, depth: 0.65, group: 3 },
  trumpets: { pan: 0.25, depth: 0.75, group: 3 },
  trombones: { pan: 0.5, depth: 0.75, group: 3 },
  tuba: { pan: 0.65, depth: 0.75, group: 3 },
  timpani: { pan: -0.1, depth: 0.9, group: 4 },
  bassdrum: { pan: 0.3, depth: 0.9, group: 4 },
  snare: { pan: 0.35, depth: 0.9, group: 4 },
  cymbal: { pan: 0.4, depth: 0.9, group: 4 },
  tamtam: { pan: 0.45, depth: 0.95, group: 4 },
  triangle: { pan: 0.2, depth: 0.85, group: 4 },
  glock: { pan: 0.05, depth: 0.8, group: 4 },
  celesta: { pan: -0.6, depth: 0.4, group: 0 },
  chimes: { pan: 0.1, depth: 0.95, group: 4 },
  englishHorn: { pan: 0.05, depth: 0.45, group: 2 },
  bassClarinet: { pan: -0.05, depth: 0.55, group: 2 },
  contrabassoon: { pan: 0.25, depth: 0.6, group: 2 },
  // folk soloists stand at the front of the stage
  recorder: { pan: -0.2, depth: 0.05, group: 2 },
  ocarina: { pan: 0.15, depth: 0.05, group: 2 },
  panFlute: { pan: -0.1, depth: 0.08, group: 2 },
  whistle: { pan: 0.2, depth: 0.08, group: 2 },
  melodica: { pan: 0, depth: 0.05, group: 2 },
  accordion: { pan: -0.3, depth: 0.15, group: 2 },
  organ: { pan: 0, depth: 1, group: 5 },
  soloViolin: { pan: -0.25, depth: 0.02, group: 0 },
  soloCello: { pan: 0.25, depth: 0.05, group: 1 },
  guitar: { pan: -0.35, depth: 0.1, group: 0 },
  mandolin: { pan: 0.35, depth: 0.1, group: 0 },
  harpsichord: { pan: -0.05, depth: 0.2, group: 0 },
  zither: { pan: 0.4, depth: 0.15, group: 0 },
  piano: { pan: -0.15, depth: 0.15, group: 0 },
  marimba: { pan: 0.3, depth: 0.8, group: 4 },
  xylophone: { pan: 0.15, depth: 0.8, group: 4 },
  vibraphone: { pan: -0.3, depth: 0.75, group: 4 },
  musicBox: { pan: 0.45, depth: 0.3, group: 0 },
  kalimba: { pan: -0.4, depth: 0.2, group: 0 },
  steelpan: { pan: 0.35, depth: 0.5, group: 4 },
  crotales: { pan: -0.05, depth: 0.85, group: 4 },
  woodblock: { pan: 0.5, depth: 0.85, group: 4 },
  taiko: { pan: -0.2, depth: 0.85, group: 4 },
  frameDrum: { pan: -0.35, depth: 0.7, group: 4 },
  bongo: { pan: 0.4, depth: 0.7, group: 4 },
  tambourine: { pan: 0.55, depth: 0.75, group: 4 },
  shaker: { pan: -0.5, depth: 0.75, group: 4 },
  choir: { pan: 0, depth: 1, group: 5 },
  choirOo: { pan: 0, depth: 1, group: 5 },
};

const GROUPS = 6;

/** A note placed in time, as the composer hands it over. */
export interface Placed extends NoteSpec {
  /** seconds from the start of the piece */
  t: number;
  /** extra level for this part (0..1+) */
  lv?: number;
  /** a held accompaniment note: joins the same note right after it into one longer note */
  tie?: boolean;
}

class Delay {
  buf: Float32Array;
  w = 0;
  constructor(n: number) {
    this.buf = new Float32Array(n);
  }
  tap(d: number): number {
    let i = this.w - d;
    if (i < 0) i += this.buf.length;
    return this.buf[i];
  }
  push(x: number): void {
    this.buf[this.w] = x;
    this.w++;
    if (this.w === this.buf.length) this.w = 0;
  }
}

/** 8-line feedback delay network: Hadamard feedback, one-pole damping per line, stereo taps. */
class Fdn {
  lines: Delay[];
  lens: number[];
  g: number[];
  lp: number[];
  lpk: number;
  pre: Delay;
  preLen: number;
  constructor(sr: number, rt60: number, damp: number, predelay: number) {
    const ms = [37.1, 41.3, 46.7, 53.9, 59.3, 67.1, 73.7, 83.9];
    this.lens = ms.map((m) => Math.round((m / 1000) * sr));
    this.lines = this.lens.map((n) => new Delay(n + 1));
    this.g = this.lens.map((n) => Math.pow(10, (-3 * n) / (rt60 * sr)));
    this.lp = this.lens.map(() => 0);
    // the damping filter's corner: the higher `damp`, the faster the highs die
    this.lpk = Math.exp((-2 * Math.PI * (9000 - damp * 6500)) / sr);
    this.preLen = Math.max(1, Math.round(predelay * sr));
    this.pre = new Delay(this.preLen + 1);
  }
  run(inL: number, inR: number, out: [number, number]): void {
    this.pre.push((inL + inR) * 0.5);
    const x = this.pre.tap(this.preLen);
    const s = new Array<number>(8);
    for (let i = 0; i < 8; i++) s[i] = this.lines[i].tap(this.lens[i]);
    // fast Walsh-Hadamard (normalised)
    for (let h = 1; h < 8; h *= 2)
      for (let i = 0; i < 8; i += h * 2)
        for (let j = i; j < i + h; j++) {
          const a = s[j];
          const b = s[j + h];
          s[j] = a + b;
          s[j + h] = a - b;
        }
    const nrm = 1 / Math.sqrt(8);
    for (let i = 0; i < 8; i++) {
      let v = s[i] * nrm * this.g[i];
      // one-pole low-pass: the highs decay sooner
      this.lp[i] = v + (this.lp[i] - v) * this.lpk;
      v = this.lp[i];
      this.lines[i].push(v + x * (i % 2 ? 0.35 : -0.35));
    }
    let l = 0;
    let r = 0;
    for (let i = 0; i < 8; i++) {
      const v = this.lines[i].tap(1);
      if (i % 2) r += v;
      else l += v;
      if (i % 4 === 0) r += v * 0.3;
      else if (i % 4 === 1) l += v * 0.3;
    }
    out[0] = l * 0.5;
    out[1] = r * 0.5;
  }
}

/** Early reflections for one section group: a few taps, lowpassed, cross-panned. */
class Early {
  d: Delay;
  taps: [number, number, number][];
  lp = [0, 0];
  constructor(sr: number, depth: number, pan: number) {
    const base = 8 + depth * 14;
    const ms = [base, base * 1.35, base * 1.8, base * 2.3, base * 2.9];
    this.taps = ms.map((m, i) => [Math.round((m / 1000) * sr), i % 2 ? 1 : -1, 0.55 / (1 + i * 0.6)]);
    // the wall nearest the section answers first and loudest
    if (pan > 0) this.taps = this.taps.map(([d, s, g]) => [d, -s, g]);
    this.d = new Delay(Math.round((ms[4] / 1000) * sr) + 2);
  }
  run(x: number, out: [number, number]): void {
    this.d.push(x);
    let l = 0;
    let r = 0;
    for (const [n, side, g] of this.taps) {
      const v = this.d.tap(n) * g;
      if (side < 0) l += v;
      else r += v;
    }
    this.lp[0] += (l - this.lp[0]) * 0.45;
    this.lp[1] += (r - this.lp[1]) * 0.45;
    out[0] = this.lp[0];
    out[1] = this.lp[1];
  }
}

interface Voice {
  l: Float32Array;
  r: Float32Array;
  /** sample index into the piece where the note starts */
  at: number;
  gl: number;
  gr: number;
  group: number;
  depth: number;
  send: number;
}

/**
 * Renders a list of placed notes through the hall, block by block. `render(n)` returns the next n
 * frames of stereo audio; the reverb tail carries across blocks, so blocks join seamlessly.
 */
export class Hall {
  private notes: Placed[];
  private next = 0;
  private voices: Voice[] = [];
  private pos = 0;
  private fdn: Fdn;
  private early: Early[];
  private air: number[][] = [];
  private comp = 1;
  /** a cache of rendered notes: repeated notes (ostinati) are rendered once */
  private cache = new Map<string, { l: Float32Array; r: Float32Array }>();
  private cacheSize = 0;
  readonly length: number;

  constructor(
    notes: Placed[],
    readonly sr: number,
    opts: { rt60?: number; wet?: number } = {},
  ) {
    this.notes = [...notes].sort((a, b) => a.t - b.t);
    this.fdn = new Fdn(sr, opts.rt60 ?? 1.7, 0.6, 0.02);
    this.early = Array.from({ length: GROUPS }, (_, g) => {
      const s = Object.values(SEATS).find((x) => x.group === g)!;
      return new Early(sr, s.depth, s.pan);
    });
    this.wet = opts.wet ?? 0.16;
    const last = this.notes.reduce((m, n) => Math.max(m, n.t + n.dur), 0);
    this.length = Math.ceil((last + 4) * sr);
  }
  private wet: number;

  private start(n: Placed): void {
    const key = `${n.inst}|${n.midi}|${Math.round(n.vel * 20)}|${n.artic ?? ''}|${Math.round(n.dur * 20)}|${(n.seed ?? 0) % 4}`;
    // a legato phrase is one of a kind: render it directly
    let buf = n.legato?.length ? renderNote(n, this.sr) : this.cache.get(key);
    if (!buf) {
      buf = renderNote({ ...n, vel: Math.round(n.vel * 20) / 20, dur: Math.round(n.dur * 20) / 20, seed: (n.seed ?? 0) % 4 }, this.sr);
      this.cache.set(key, buf);
      this.cacheSize += buf.l.length;
      if (this.cacheSize > 12_000_000) {
        this.cache.clear();
        this.cacheSize = 0;
      }
    }
    const seat = SEATS[n.inst];
    const pan = seat.pan;
    const lv = n.lv ?? 1;
    // nearer instruments arrive drier; farther ones are quieter and send more to the room
    const dry = (1 - seat.depth * 0.3) * lv;
    this.voices.push({
      l: buf.l,
      r: buf.r,
      at: Math.round(n.t * this.sr),
      gl: Math.cos(((pan + 1) * Math.PI) / 4) * dry * Math.SQRT2,
      gr: Math.sin(((pan + 1) * Math.PI) / 4) * dry * Math.SQRT2,
      group: seat.group,
      depth: seat.depth,
      send: (0.22 + seat.depth * 0.3) * lv,
    });
  }

  get done(): boolean {
    return this.pos >= this.length;
  }

  /** The next `frames` of the piece, interleaved into two channels. */
  render(frames: number): [Float32Array, Float32Array] {
    const L = new Float32Array(frames);
    const R = new Float32Array(frames);
    const end = this.pos + frames;
    while (this.next < this.notes.length && this.notes[this.next].t * this.sr < end) this.start(this.notes[this.next++]);
    // dry mix per group (sections share their reflections and their air)
    const gL = Array.from({ length: GROUPS }, () => new Float32Array(frames));
    const gR = Array.from({ length: GROUPS }, () => new Float32Array(frames));
    const send = Array.from({ length: GROUPS }, () => new Float32Array(frames));
    const keep: Voice[] = [];
    for (const v of this.voices) {
      const from = Math.max(this.pos, v.at);
      const to = Math.min(end, v.at + v.l.length);
      const A = gL[v.group];
      const B = gR[v.group];
      const S = send[v.group];
      for (let i = from; i < to; i++) {
        const k = i - v.at;
        const o = i - this.pos;
        const a = v.l[k];
        const b = v.r[k];
        A[o] += a * v.gl;
        B[o] += b * v.gr;
        S[o] += (a + b) * 0.5 * v.send;
      }
      if (v.at + v.l.length > end) keep.push(v);
    }
    this.voices = keep;
    if (this.air.length === 0) this.air = Array.from({ length: GROUPS }, () => [0, 0]);
    const er: [number, number] = [0, 0];
    const rv: [number, number] = [0, 0];
    for (let o = 0; o < frames; o++) {
      let dl = 0;
      let dr = 0;
      let el = 0;
      let erR = 0;
      let rs = 0;
      for (let g = 0; g < GROUPS; g++) {
        // air absorption: the back of the stage is duller
        const depth = g === 0 || g === 1 ? 0.15 : g === 2 ? 0.5 : g === 3 ? 0.7 : 0.9;
        const k = 0.95 - depth * 0.55;
        const a = this.air[g];
        a[0] += (gL[g][o] - a[0]) * k;
        a[1] += (gR[g][o] - a[1]) * k;
        dl += a[0];
        dr += a[1];
        this.early[g].run(send[g][o], er);
        el += er[0];
        erR += er[1];
        rs += send[g][o];
      }
      this.fdn.run(rs + el * 0.5, rs + erR * 0.5, rv);
      let l = dl + el * 0.12 + rv[0] * this.wet;
      let r = dr + erR * 0.12 + rv[1] * this.wet;
      // a slow, gentle bus compressor, then a soft ceiling
      const lvl = Math.max(Math.abs(l), Math.abs(r));
      const want = lvl > 0.7 ? 0.7 / lvl : 1;
      this.comp += (want - this.comp) * (want < this.comp ? 0.01 : 0.00005);
      l *= this.comp;
      r *= this.comp;
      L[o] = Math.tanh(l * 1.1) / 1.1;
      R[o] = Math.tanh(r * 1.1) / 1.1;
    }
    this.pos = end;
    return [L, R];
  }
}

/** Render a whole piece at once (demos and tests). */
export function renderPiece(notes: Placed[], sr: number, opts?: { rt60?: number; wet?: number }): [Float32Array, Float32Array] {
  const h = new Hall(notes, sr, opts);
  const L = new Float32Array(h.length);
  const R = new Float32Array(h.length);
  const B = 4096;
  for (let p = 0; p < h.length; p += B) {
    const [l, r] = h.render(Math.min(B, h.length - p));
    L.set(l, p);
    R.set(r, p);
  }
  return [L, R];
}

/** 16-bit stereo WAV bytes. */
export function wav(L: Float32Array, R: Float32Array, sr: number): Uint8Array {
  const n = L.length;
  const buf = new ArrayBuffer(44 + n * 4);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + n * 4, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 2, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 4, true);
  v.setUint16(32, 4, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
    v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
  }
  return new Uint8Array(buf);
}
