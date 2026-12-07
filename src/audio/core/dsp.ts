/**
 * Offline DSP used to synthesize sample buffers in plain JS (no Web Audio needed).
 * Everything here is deterministic: same inputs, same samples.
 */

/** Mulberry32 PRNG. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

type BiquadKind = 'lowpass' | 'highpass' | 'bandpass' | 'peak';

/** RBJ cookbook biquad, transposed direct form II. */
export class Biquad {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private z1 = 0;
  private z2 = 0;

  constructor(kind: BiquadKind, sr: number, f: number, q = 0.707, gainDb = 0) {
    const w0 = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
    const cs = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * q);
    let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
    if (kind === 'lowpass') {
      b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0;
      a0 = 1 + alpha; a1 = -2 * cs; a2 = 1 - alpha;
    } else if (kind === 'highpass') {
      b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0;
      a0 = 1 + alpha; a1 = -2 * cs; a2 = 1 - alpha;
    } else if (kind === 'bandpass') {
      b0 = alpha; b1 = 0; b2 = -alpha;
      a0 = 1 + alpha; a1 = -2 * cs; a2 = 1 - alpha;
    } else {
      const A = Math.pow(10, gainDb / 40);
      b0 = 1 + alpha * A; b1 = -2 * cs; b2 = 1 - alpha * A;
      a0 = 1 + alpha / A; a1 = -2 * cs; a2 = 1 - alpha / A;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = a1 / a0; this.a2 = a2 / a0;
  }

  run(x: number): number {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }

  apply(d: Float32Array): Float32Array {
    for (let i = 0; i < d.length; i++) d[i] = this.run(d[i]);
    return d;
  }
}

export function normalize(d: Float32Array, peak = 0.9): Float32Array {
  let m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  if (m > 1e-9) {
    const k = peak / m;
    for (let i = 0; i < d.length; i++) d[i] *= k;
  }
  return d;
}

/** Short linear fades at both ends so buffers never click. */
export function edgeFade(d: Float32Array, sr: number, inMs = 0.6, outMs = 12): Float32Array {
  const fi = Math.min(d.length, Math.floor((sr * inMs) / 1000));
  for (let i = 0; i < fi; i++) d[i] *= i / fi;
  const fo = Math.min(d.length, Math.floor((sr * outMs) / 1000));
  for (let i = 0; i < fo; i++) d[d.length - 1 - i] *= i / fo;
  return d;
}

function dcBlock(d: Float32Array): void {
  let x1 = 0;
  let y1 = 0;
  for (let i = 0; i < d.length; i++) {
    const x = d[i];
    const y = x - x1 + 0.995 * y1;
    x1 = x;
    y1 = y;
    d[i] = y;
  }
}

// ---------------------------------------------------------------------------
// Karplus-Strong plucked strings
// ---------------------------------------------------------------------------

export interface KSOpts {
  /** Seconds to decay 60 dB at middle C; scales with pitch. */
  t60: number;
  /** Excitation brightness 0..1. */
  bright: number;
  /** Pick position 0..0.5 (comb notch, small = thin/twangy). */
  pick: number;
  /** Loop filter weight 0..0.5. 0.5 = classic KS, smaller = brighter sustain. */
  damp: number;
  /** Max buffer length in seconds. */
  len: number;
  /** Body resonances: [freq, q, gainDb]. */
  body?: [number, number, number][];
  lp?: number;
  hp?: number;
}

/**
 * Renders one plucked note. Returns the samples plus a playback-rate correction so the
 * integer delay line still lands exactly on pitch.
 */
export function renderKS(sr: number, freq: number, o: KSOpts, seed: number): { data: Float32Array; rate: number } {
  const S = Math.min(0.5, Math.max(0.05, o.damp));
  const period = sr / freq;
  const N = Math.max(2, Math.floor(period - S));
  const rate = freq / (sr / (N + S));
  const t60 = Math.max(0.2, o.t60 * Math.pow(261.6 / freq, 0.55));
  const seconds = Math.max(0.25, Math.min(o.len, t60 * 1.1));
  const len = Math.floor(sr * seconds);
  const out = new Float32Array(len);
  const r = rng(seed);

  // Excitation: filtered noise with a pick-position comb.
  const exc = new Float32Array(N);
  const c = 0.04 + 0.96 * o.bright * o.bright;
  let lp = 0;
  let mean = 0;
  for (let i = 0; i < N; i++) {
    lp += c * (r() * 2 - 1 - lp);
    exc[i] = lp;
    mean += lp;
  }
  mean /= N;
  const P = Math.max(1, Math.round(o.pick * N));
  const buf = new Float32Array(N);
  let em = 0;
  for (let i = 0; i < N; i++) {
    const v = exc[i] - mean - (i >= P ? exc[i - P] - mean : 0);
    buf[i] = v;
    em = Math.max(em, Math.abs(v));
  }
  if (em > 0) for (let i = 0; i < N; i++) buf[i] /= em;

  // Per-period loss so the fundamental decays 60 dB in t60.
  const g = Math.pow(10, -3 / (t60 * freq));
  let idx = 0;
  let prev = 0;
  for (let n = 0; n < len; n++) {
    const cur = buf[idx];
    const y = g * ((1 - S) * cur + S * prev);
    prev = cur;
    buf[idx] = y;
    out[n] = y;
    idx++;
    if (idx === N) idx = 0;
  }

  if (o.body) for (const [f, q, db] of o.body) new Biquad('peak', sr, f, q, db).apply(out);
  if (o.hp) new Biquad('highpass', sr, o.hp, 0.7).apply(out);
  if (o.lp) new Biquad('lowpass', sr, o.lp, 0.7).apply(out);
  dcBlock(out);
  // Gentle tail fade over the last 15% so long notes end smoothly.
  const tail = Math.floor(len * 0.15);
  for (let i = 0; i < tail; i++) out[len - 1 - i] *= i / tail;
  edgeFade(out, sr, 0.4, 5);
  return { data: normalize(out, 0.9), rate };
}

// ---------------------------------------------------------------------------
// Modal synthesis (struck bars: marimba, xylophone, glockenspiel, kalimba, metal)
// ---------------------------------------------------------------------------

export interface ModalOpts {
  /** [ratio, amplitude, t60 multiplier] */
  partials: [number, number, number][];
  t60: number;
  /** How fast t60 shrinks with pitch (exponent). */
  keyDecay: number;
  /** Mallet hardness 0..1 (softer = rounder attack, fewer highs). */
  hard: number;
  click: number;
  len: number;
}

export function renderModal(sr: number, freq: number, o: ModalOpts, seed: number): Float32Array {
  const t60 = o.t60 * Math.pow(261.6 / freq, o.keyDecay);
  let maxT = 0;
  for (const p of o.partials) maxT = Math.max(maxT, t60 * p[2]);
  const len = Math.floor(sr * Math.max(0.08, Math.min(o.len, maxT * 1.05)));
  const out = new Float32Array(len);
  o.partials.forEach(([ratio, amp0, mult], i) => {
    const fp = freq * ratio;
    if (fp > sr * 0.45) return;
    const amp = amp0 * Math.pow(0.35 + 0.65 * o.hard, i);
    const T = Math.max(0.01, t60 * mult);
    const d = Math.exp(-6.9078 / (T * sr));
    const w = (2 * Math.PI * fp) / sr;
    const c2 = 2 * d * Math.cos(w);
    const d2 = d * d;
    let s0 = 0;
    let s1 = amp * d * Math.sin(w);
    const n1 = Math.min(len, Math.floor(T * sr * 1.05));
    if (n1 > 1) out[1] += s1;
    for (let n = 2; n < n1; n++) {
      const s = c2 * s1 - d2 * s0;
      out[n] += s;
      s0 = s1;
      s1 = s;
    }
  });
  // Mallet contact: soft ramp in, plus a short filtered noise click.
  const ramp = Math.floor(sr * (0.0003 + (1 - o.hard) * 0.0025));
  for (let i = 0; i < ramp && i < len; i++) out[i] *= i / ramp;
  if (o.click > 0) {
    const r = rng(seed);
    const cl = Math.floor(sr * 0.004);
    const k = 0.15 + 0.7 * o.hard;
    let lp = 0;
    for (let i = 0; i < cl && i < len; i++) {
      lp += k * (r() * 2 - 1 - lp);
      out[i] += lp * o.click * (1 - i / cl);
    }
  }
  edgeFade(out, sr, 0.2, 8);
  return normalize(out, 0.9);
}

// ---------------------------------------------------------------------------
// Drums and percussion (rendered once per context)
// ---------------------------------------------------------------------------

export type DrumId =
  | 'kick' | 'snare' | 'clap' | 'hat' | 'ohat' | 'shaker' | 'tamb' | 'tom' | 'taiko' | 'timp'
  | 'wood' | 'rim' | 'clank' | 'pipe' | 'crash' | 'snap' | 'steam';

/** Base pitch (MIDI) of pitched percussion so callers can retune by note. */
export const DRUM_BASE: Partial<Record<DrumId, number>> = { tom: 45, taiko: 35, timp: 43, wood: 81, pipe: 72, clank: 67 };

function noiseArr(n: number, seed: number): Float32Array {
  const r = rng(seed);
  const d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  return d;
}

const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];

function metallic(sr: number, n: number, scale: number): Float32Array {
  const d = new Float32Array(n);
  const k = 1 / METAL.length;
  for (const f0 of METAL) {
    const inc = (f0 * scale) / sr;
    let ph = 0;
    for (let i = 0; i < n; i++) {
      d[i] += ph < 0.5 ? k : -k;
      ph += inc;
      if (ph >= 1) ph -= 1;
    }
  }
  return d;
}

/** Adds an exponentially decaying sine (recursive resonator, no Math.sin per sample). */
function addDecaySine(d: Float32Array, sr: number, f: number, amp: number, tau: number): void {
  if (f >= sr * 0.45) return;
  const r = Math.exp(-1 / (tau * sr));
  const w = (2 * Math.PI * f) / sr;
  const c2 = 2 * r * Math.cos(w);
  const r2 = r * r;
  let s0 = 0;
  let s1 = amp * r * Math.sin(w);
  const n = Math.min(d.length, Math.floor(tau * sr * 9));
  if (n > 1) d[1] += s1;
  for (let i = 2; i < n; i++) {
    const v = c2 * s1 - r2 * s0;
    d[i] += v;
    s0 = s1;
    s1 = v;
  }
}

/** Multiplies by exp(-t / tau) using a running product. */
function decay(d: Float32Array, sr: number, tau: number, from = 0): void {
  const k = Math.exp(-1 / (tau * sr));
  let e = 1;
  for (let i = from; i < d.length; i++) {
    d[i] *= e;
    e *= k;
  }
}

export function renderDrum(id: DrumId, sr: number): Float32Array {
  const T = (s: number) => Math.floor(sr * s);
  switch (id) {
    case 'kick': {
      const n = T(0.45);
      const d = new Float32Array(n);
      const nz = noiseArr(n, 11);
      let ph = 0;
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const f = 46 + 115 * Math.exp(-t / 0.03) + 60 * Math.exp(-t / 0.005);
        ph += (2 * Math.PI * f) / sr;
        const a = Math.exp(-t / 0.2) * Math.min(1, t / 0.0008 + 0.0001);
        lp += 0.25 * (nz[i] - lp);
        d[i] = Math.tanh(1.5 * Math.sin(ph) * a) + lp * 0.35 * Math.exp(-t / 0.003);
      }
      return normalize(edgeFade(d, sr, 0.3, 20), 0.95);
    }
    case 'snare': {
      const n = T(0.32);
      const nz = noiseArr(n, 12);
      new Biquad('highpass', sr, 1100, 0.7).apply(nz);
      new Biquad('lowpass', sr, 7500, 0.7).apply(nz);
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const tone = (Math.sin(2 * Math.PI * 185 * t) * 0.6 + Math.sin(2 * Math.PI * 320 * t) * 0.3) * Math.exp(-t / 0.055);
        d[i] = tone + nz[i] * 1.3 * Math.exp(-t / 0.1);
      }
      return normalize(edgeFade(d, sr, 0.3, 20), 0.9);
    }
    case 'clap': {
      const n = T(0.35);
      const nz = noiseArr(n, 13);
      new Biquad('bandpass', sr, 1150, 0.9).apply(nz);
      new Biquad('highpass', sr, 500, 0.7).apply(nz);
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        let e = 0;
        for (const o of [0, 0.011, 0.022]) if (t >= o) e = Math.max(e, Math.exp(-(t - o) / 0.0045));
        if (t >= 0.03) e = Math.max(e, 0.75 * Math.exp(-(t - 0.03) / 0.09));
        d[i] = nz[i] * e;
      }
      return normalize(edgeFade(d, sr, 0.2, 20), 0.9);
    }
    case 'hat':
    case 'ohat': {
      const n = T(id === 'hat' ? 0.09 : 0.5);
      const m = metallic(sr, n, 1.0);
      const nz = noiseArr(n, 14);
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) d[i] = m[i] * 0.6 + nz[i] * 0.5;
      new Biquad('highpass', sr, 7000, 0.8).apply(d);
      new Biquad('peak', sr, 10000, 1.2, 4).apply(d);
      new Biquad('lowpass', sr, 15000, 0.7).apply(d);
      decay(d, sr, id === 'hat' ? 0.02 : 0.13);
      return normalize(edgeFade(d, sr, 0.2, 10), 0.8);
    }
    case 'shaker':
    case 'tamb': {
      const n = T(id === 'shaker' ? 0.12 : 0.22);
      const nz = noiseArr(n, 15);
      new Biquad('bandpass', sr, 5800, 0.8).apply(nz);
      new Biquad('highpass', sr, 2800, 0.7).apply(nz);
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const e = t < 0.012 ? t / 0.012 : Math.exp(-(t - 0.012) / 0.035);
        d[i] = nz[i] * e;
        if (id === 'tamb') {
          let j = 0;
          for (const f of [5200, 6800, 8100, 9400]) j += Math.sin(2 * Math.PI * f * t);
          d[i] += j * 0.08 * Math.exp(-t / 0.07);
        }
      }
      return normalize(edgeFade(d, sr, 0.2, 10), 0.75);
    }
    case 'tom':
    case 'taiko': {
      const taiko = id === 'taiko';
      const n = T(taiko ? 1.0 : 0.6);
      const f0 = taiko ? 61.7 : 110;
      const nz = noiseArr(n, 16);
      new Biquad('lowpass', sr, taiko ? 900 : 1800, 0.7).apply(nz);
      const d = new Float32Array(n);
      let ph = 0;
      let ph2 = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const f = f0 * (1 + 0.55 * Math.exp(-t / 0.045));
        ph += (2 * Math.PI * f) / sr;
        ph2 += (2 * Math.PI * f * 1.6) / sr;
        const a = Math.exp(-t / (taiko ? 0.33 : 0.2));
        d[i] = Math.tanh(1.3 * (Math.sin(ph) * a + Math.sin(ph2) * 0.25 * Math.exp(-t / 0.06))) + nz[i] * 0.5 * Math.exp(-t / 0.012);
      }
      return normalize(edgeFade(d, sr, 0.3, 30), 0.92);
    }
    case 'timp': {
      const n = T(1.6);
      const d = new Float32Array(n);
      for (const [r, a, tau] of [[1, 1, 0.85], [1.5, 0.45, 0.6], [1.99, 0.3, 0.45], [2.44, 0.15, 0.3]]) addDecaySine(d, sr, 98 * r, a, tau);
      const hit = Math.floor(sr * 0.06);
      const nz = noiseArr(hit, 17);
      new Biquad('lowpass', sr, 1200, 0.7).apply(nz);
      decay(nz, sr, 0.015);
      for (let i = 0; i < hit; i++) d[i] += nz[i] * 0.3;
      return normalize(edgeFade(d, sr, 1.5, 40), 0.9);
    }
    case 'wood':
      return renderModal(sr, 880, { partials: [[1, 1, 1], [2.57, 0.4, 0.6], [4.4, 0.15, 0.4]], t60: 0.12, keyDecay: 0, hard: 0.9, click: 0.3, len: 0.15 }, 18);
    case 'rim': {
      const n = T(0.06);
      const nz = noiseArr(n, 19);
      new Biquad('highpass', sr, 2500, 0.7).apply(nz);
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        d[i] = (Math.sin(2 * Math.PI * 1700 * t) * 0.7 + Math.sin(2 * Math.PI * 520 * t) * 0.4) * Math.exp(-t / 0.01) + nz[i] * 0.6 * Math.exp(-t / 0.004);
      }
      return normalize(edgeFade(d, sr, 0.1, 5), 0.85);
    }
    case 'clank':
      return renderModal(sr, 392, {
        partials: [[1, 1, 1], [1.56, 0.7, 0.8], [2.27, 0.6, 0.65], [2.93, 0.45, 0.5], [3.71, 0.35, 0.4], [4.86, 0.25, 0.3], [6.1, 0.15, 0.25]],
        t60: 0.55, keyDecay: 0, hard: 0.95, click: 0.45, len: 0.7,
      }, 20);
    case 'pipe':
      return renderModal(sr, 523.25, { partials: [[1, 1, 1], [2.756, 0.5, 0.6], [5.404, 0.25, 0.4], [8.933, 0.1, 0.3]], t60: 1.1, keyDecay: 0, hard: 0.9, click: 0.2, len: 1.2 }, 21);
    case 'crash': {
      const n = T(1.8);
      const m = metallic(sr, n, 1.37);
      const nz = noiseArr(n, 22);
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) d[i] = m[i] * 0.4 + nz[i] * 0.7;
      new Biquad('highpass', sr, 3800, 0.7).apply(d);
      new Biquad('lowpass', sr, 11000, 0.7).apply(d);
      decay(d, sr, 0.5);
      return normalize(edgeFade(d, sr, 3, 60), 0.8);
    }
    case 'snap': {
      const n = T(0.07);
      const nz = noiseArr(n, 23);
      new Biquad('bandpass', sr, 2300, 1.3).apply(nz);
      const d = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        d[i] = nz[i] * Math.exp(-t / 0.009) + Math.sin(2 * Math.PI * 1250 * t) * 0.25 * Math.exp(-t / 0.006);
      }
      return normalize(edgeFade(d, sr, 0.1, 8), 0.85);
    }
    case 'steam': {
      const n = T(0.55);
      const nz = noiseArr(n, 24);
      new Biquad('bandpass', sr, 2600, 0.6).apply(nz);
      new Biquad('highpass', sr, 900, 0.7).apply(nz);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        nz[i] *= t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) / 0.16);
      }
      return normalize(edgeFade(nz, sr, 0.5, 30), 0.7);
    }
  }
}

// ---------------------------------------------------------------------------
// Reverb impulse response
// ---------------------------------------------------------------------------

/**
 * Stereo room/hall IR: pre-delay, a few early reflections, then a diffuse exponentially
 * decaying tail that darkens over time (air absorption).
 */
export function renderReverbIR(sr: number, seconds: number, decay: number): [Float32Array, Float32Array] {
  const n = Math.floor(sr * seconds);
  const chans: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  const pre = Math.floor(sr * 0.012);
  const early = [
    [0.013, 0.42], [0.019, -0.33], [0.027, 0.28], [0.035, -0.22], [0.046, 0.18], [0.058, -0.14],
  ];
  chans.forEach((d, ch) => {
    const r = rng(1000 + ch * 77);
    let lp = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr;
      const env = Math.exp((-6.9078 * t) / decay) * Math.min(1, t / 0.006);
      // Brightness falls from 0.75 to 0.12 across the tail.
      const k = 0.12 + 0.63 * Math.exp(-t / (decay * 0.35));
      lp += k * (r() * 2 - 1 - lp);
      d[i] = lp * env;
    }
    for (const [t, a] of early) {
      const i = Math.floor(sr * (t + ch * 0.0023));
      if (i < n) d[i] += a * (ch ? 0.9 : 1);
    }
    const fo = Math.floor(sr * 0.08);
    for (let i = 0; i < fo; i++) d[n - 1 - i] *= i / fo;
  });
  return chans;
}

/** One-cycle periodic wave Fourier coefficients from an additive spec. */
export function additive(amps: number[]): { real: Float32Array; imag: Float32Array } {
  const real = new Float32Array(amps.length + 1);
  const imag = new Float32Array(amps.length + 1);
  amps.forEach((a, i) => (imag[i + 1] = a));
  return { real, imag };
}
