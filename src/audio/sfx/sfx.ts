import type { Bus } from '../core/bus';
import { playNote, type Env, type PresetName, type WaveName } from '../core/voices';

export type Sfx =
  | 'jump' | 'doubleJump' | 'land' | 'step' | 'stomp' | 'combo' | 'coin' | 'oneUp' | 'heart'
  | 'death' | 'respawn' | 'bossWake' | 'bossHit' | 'bossDefeat' | 'bossLand' | 'bossAttack'
  | 'shockwave' | 'explode' | 'missile' | 'throw' | 'gate' | 'slip' | 'crumble' | 'barrelSpawn'
  | 'levelComplete' | 'gameOver' | 'cheat' | 'uiMove' | 'uiSelect' | 'uiBack' | 'pause' | 'saw'
  | 'hurt' | 'fall' | 'checkpoint' | 'heartContainer' | 'bubbleOn' | 'bubblePop' | 'tripleJump' | 'chestOpen'
  | 'itemGet' | 'sling' | 'pebbleHit' | 'pebbleTink' | 'bellRing' | 'boing' | 'spring' | 'splash' | 'swim'
  | 'spit' | 'block' | 'guard' | 'swing' | 'slash' | 'briar' | 'cluck'
  | 'ignite' | 'fizzle' | 'webBurn' | 'grind' | 'thud' | 'eyeOpen' | 'eyeShut' | 'tick' | 'silverNote'
  | 'zoomRev' | 'zoomGo' | 'heartbeat' | 'roar'
  | 'dive' | 'stroke' | 'breathLow' | 'echo' | 'answer' | 'gleam' | 'lensOn' | 'lensOff' | 'lamp' | 'sled' | 'hammer'
  | 'calm' | 'tide' | 'rail';

export interface PlayOpts {
  pan?: number;
  volume?: number;
  pitch?: number;
  combo?: number;
}

export interface SfxEnv extends Env {
  bus: Bus;
  pink: AudioBuffer;
}

/** One SFX instance: owns its nodes and disconnects them when its last source ends. */
export class SfxVoice {
  readonly out: GainNode;
  private readonly nodes: AudioNode[] = [];
  private pending = 0;
  private finished = false;

  constructor(readonly env: SfxEnv, readonly t: number, gain: number, pan: number, rev: number, private readonly onDone?: () => void) {
    const ctx = env.ctx;
    this.out = ctx.createGain();
    this.out.gain.value = gain;
    let tail: AudioNode = this.out;
    if (pan && typeof (ctx as BaseAudioContext & { createStereoPanner?: unknown }).createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      this.out.connect(p);
      this.nodes.push(p);
      tail = p;
    }
    tail.connect(env.bus.sfxDry);
    if (rev > 0) {
      const s = ctx.createGain();
      s.gain.value = rev;
      tail.connect(s).connect(env.bus.sfxWet);
      this.nodes.push(s);
    }
  }

  readonly hook = (src: AudioScheduledSourceNode): void => {
    this.pending++;
    src.addEventListener('ended', () => {
      this.pending--;
      if (this.pending <= 0) this.finish();
    });
  };

  node<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }

  /** Call after the recipe ran; cleans up immediately if nothing was scheduled. */
  seal(): void {
    if (this.pending === 0) this.finish();
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    for (const n of this.nodes) n.disconnect();
    this.out.disconnect();
    this.onDone?.();
  }
}

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

interface ToneOpts {
  /** Offset from voice start, seconds. */
  at?: number;
  dur: number;
  f: number;
  /** End frequency (exponential sweep over `sweep` fraction of dur). */
  f1?: number;
  sweep?: number;
  /** Frequency multiplier curve over x in [0,1]. Overrides f1. */
  fc?: (x: number) => number;
  type?: WaveName;
  gain: number;
  a?: number;
  /** Fraction of dur held at full level before the decay. */
  hold?: number;
  lp?: number;
  /** Lowpass multiplier curve over x in [0,1]. */
  lpc?: (x: number) => number;
  q?: number;
  vib?: [number, number];
}

function curveOf(fn: (x: number) => number, scale: number, n = 64): Float32Array<ArrayBuffer> {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = Math.max(1, fn(i / (n - 1)) * scale);
  return c;
}

function envelope(p: AudioParam, t: number, dur: number, gain: number, a: number, hold: number): void {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(gain, t + a);
  const th = t + a + Math.max(0, dur - a) * hold;
  if (hold > 0) p.setValueAtTime(gain, th);
  p.exponentialRampToValueAtTime(0.0006, t + Math.max(dur, a + 0.005));
}

function tone(v: SfxVoice, o: ToneOpts): void {
  const ctx = v.env.ctx;
  const t = v.t + (o.at ?? 0);
  const osc = ctx.createOscillator();
  const pw = v.env.waves.get(o.type ?? 'sine');
  if (pw) osc.setPeriodicWave(pw);
  else osc.type = (o.type ?? 'sine') as OscillatorType;
  if (o.fc) osc.frequency.setValueCurveAtTime(curveOf(o.fc, o.f), t, o.dur);
  else {
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + o.dur * (o.sweep ?? 1));
  }
  const g = v.node(ctx.createGain());
  envelope(g.gain, t, o.dur, o.gain, o.a ?? 0.004, o.hold ?? 0);
  let head: AudioNode = g;
  if (o.lp || o.lpc) {
    const f = v.node(ctx.createBiquadFilter());
    f.type = 'lowpass';
    f.Q.value = o.q ?? 0.7;
    const base = Math.min(ctx.sampleRate * 0.45, o.lp ?? 2000);
    if (o.lpc) f.frequency.setValueCurveAtTime(curveOf(o.lpc, base), t, o.dur);
    else f.frequency.value = base;
    f.connect(g);
    head = f;
  }
  osc.connect(head);
  g.connect(v.out);
  if (o.vib) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = o.vib[0];
    const lg = v.node(ctx.createGain());
    lg.gain.value = o.vib[1];
    lfo.connect(lg).connect(osc.detune);
    lfo.start(t);
    lfo.stop(t + o.dur + 0.02);
    v.hook(lfo);
    v.node(lfo);
  }
  osc.start(t);
  osc.stop(t + o.dur + 0.02);
  v.hook(osc);
  v.node(osc);
}

interface NoiseOpts {
  at?: number;
  dur: number;
  gain: number;
  type?: BiquadFilterType;
  f: number;
  f1?: number;
  q?: number;
  a?: number;
  hold?: number;
  pink?: boolean;
}

function noise(v: SfxVoice, o: NoiseOpts): void {
  const ctx = v.env.ctx;
  const t = v.t + (o.at ?? 0);
  const src = ctx.createBufferSource();
  const buf = o.pink ? v.env.pink : v.env.noise;
  src.buffer = buf;
  src.loop = true;
  const f = v.node(ctx.createBiquadFilter());
  f.type = o.type ?? 'bandpass';
  f.Q.value = o.q ?? 1;
  const nyq = ctx.sampleRate * 0.45;
  f.frequency.setValueAtTime(Math.min(nyq, o.f), t);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.min(nyq, o.f1), t + o.dur);
  const g = v.node(ctx.createGain());
  envelope(g.gain, t, o.dur, o.gain, o.a ?? 0.003, o.hold ?? 0);
  src.connect(f).connect(g).connect(v.out);
  src.start(t, Math.random() * Math.max(0, buf.duration - o.dur - 0.1));
  src.stop(t + o.dur + 0.02);
  v.hook(src);
  v.node(src);
}

function note(v: SfxVoice, p: PresetName, midi: number, at: number, dur: number, vel: number, rate = 1): void {
  playNote(v.env, p, midi, v.t + at, dur, vel, v.out, rate, v.hook);
}

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const comboStep = (c: number | undefined): number => PENTA[Math.max(0, Math.min(PENTA.length - 1, Math.round((c ?? 1) - 1)))];
const semis = (n: number): number => Math.pow(2, n / 12);
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

// ---------------------------------------------------------------------------
// Recipes. `p` is the pitch multiplier (opts.pitch times any jitter).
// ---------------------------------------------------------------------------

export interface Recipe {
  play: (v: SfxVoice, p: number, o: PlayOpts) => void;
  /** Base level. */
  gain: number;
  /** Reverb send. */
  rev?: number;
  /** Random pitch spread (fraction). */
  jitter?: number;
  /** Min seconds between triggers. */
  gap?: number;
  /** Music dip [level, hold seconds]. */
  duck?: [number, number];
  /** Survives voice-limit culling. */
  vip?: boolean;
}

export const RECIPES: Record<Sfx, Recipe> = {
  jump: {
    gain: 1.02, jitter: 0.03, gap: 0.04,
    play(v, p) {
      tone(v, {
        dur: 0.2, f: 220 * p, type: 'softSquare', gain: 0.2, lp: 2600,
        fc: (x) => Math.pow(2.8, Math.pow(x, 0.6)) * (1 + 0.045 * Math.sin(x * Math.PI * 10) * (1 - x)),
      });
      tone(v, { dur: 0.15, f: 440 * p, type: 'sine', gain: 0.1, fc: (x) => Math.pow(2.6, Math.pow(x, 0.6)) });
    },
  },
  doubleJump: {
    gain: 1.57, jitter: 0.03, gap: 0.04, rev: 0.2,
    play(v, p) {
      noise(v, { dur: 0.24, gain: 0.16, f: 700 * p, f1: 3800 * p, q: 1.2, a: 0.03 });
      tone(v, { dur: 0.17, f: 520 * p, type: 'sine', gain: 0.15, fc: (x) => Math.pow(2.5, Math.pow(x, 0.7)) });
      [88, 92, 95].forEach((m, i) => note(v, 'glock', m, 0.03 + i * 0.035, 0.2, 0.3 - i * 0.05, p));
    },
  },
  land: {
    gain: 0.57, jitter: 0.06, gap: 0.08,
    play(v, p) {
      tone(v, { dur: 0.09, f: 140 * p, f1: 55 * p, type: 'sine', gain: 0.32, a: 0.002 });
      noise(v, { dur: 0.07, gain: 0.12, type: 'lowpass', f: 1000 * p, f1: 300, q: 0.7 });
    },
  },
  step: {
    gain: 0.69, jitter: 0.12, gap: 0.07,
    play(v, p) {
      noise(v, { dur: 0.024, gain: 0.06 * rnd(0.7, 1), f: 2600 * p * rnd(0.8, 1.25), q: 1.5, a: 0.001 });
      tone(v, { dur: 0.03, f: 170 * p, f1: 110 * p, type: 'sine', gain: 0.05 * rnd(0.7, 1), a: 0.001 });
    },
  },
  stomp: {
    gain: 0.98, jitter: 0.02, gap: 0.03,
    play(v, p, o) {
      const k = comboStep(o.combo);
      const q = p * semis(k);
      noise(v, { dur: 0.09, gain: 0.22, f: 1900 * q, f1: 350 * q, q: 2.5, a: 0.002 });
      tone(v, { dur: 0.12, f: 560 * q, f1: 170 * q, sweep: 0.6, type: 'sine', gain: 0.4, a: 0.002 });
      tone(v, { at: 0.03, dur: 0.1, f: 320 * q, f1: 720 * q, type: 'triangle', gain: 0.12 });
      if ((o.combo ?? 1) >= 2) note(v, 'glock', 84 + k, 0.03, 0.3, 0.35, p);
    },
  },
  combo: {
    gain: 1.26, gap: 0.05, rev: 0.25,
    play(v, p, o) {
      const base = 79 + comboStep(o.combo);
      [0, 4, 7, 12].forEach((s, i) => note(v, 'glock', base + s, i * 0.045, 0.3, 0.42 - i * 0.04, p));
      tone(v, { dur: 0.25, f: 1200 * p * semis(comboStep(o.combo)), f1: 2400 * p, type: 'sine', gain: 0.05, a: 0.02 });
    },
  },
  coin: {
    gain: 1.3, jitter: 0.008, gap: 0.04, rev: 0.35,
    play(v, p) {
      // a gem: a glassy two-note chime with a shimmer of high partials, no square-wave "ding"
      note(v, 'glock', 88, 0, 0.5, 0.32, p);
      note(v, 'harp', 95, 0.06, 0.6, 0.26, p);
      tone(v, { dur: 0.5, f: 2637 * p, type: 'sine', gain: 0.045, a: 0.004 });
      tone(v, { at: 0.06, dur: 0.6, f: 3951 * p, type: 'sine', gain: 0.03, a: 0.004 });
      noise(v, { dur: 0.25, gain: 0.02, type: 'highpass', f: 8000, a: 0.01 });
    },
  },
  oneUp: {
    gain: 0.81, rev: 0.25, vip: true, duck: [0.6, 0.7],
    play(v, p) {
      const seq = [72, 76, 79, 84, 88, 91];
      seq.forEach((m, i) => {
        const last = i === seq.length - 1;
        note(v, 'marimba', m, i * 0.065, 0.3, 0.6, p);
        tone(v, { at: i * 0.065, dur: last ? 0.45 : 0.1, f: 440 * Math.pow(2, (m - 69) / 12) * p, type: 'softSquare', gain: 0.08, lp: 4000, hold: last ? 0.3 : 0.5 });
      });
      note(v, 'glock', 96, 0.39, 0.5, 0.3, p);
    },
  },
  heart: {
    gain: 0.7, rev: 0.3, vip: true, gap: 0.1,
    play(v, p) {
      [65, 69, 72, 77].forEach((m, i) => note(v, 'epiano', m, i * 0.08, 0.5, 0.7, p));
      [84, 89].forEach((m, i) => note(v, 'glock', m, 0.24 + i * 0.08, 0.4, 0.3, p));
      noise(v, { at: 0.1, dur: 0.5, gain: 0.025, type: 'highpass', f: 6000, a: 0.15 });
    },
  },
  death: {
    gain: 2.14, rev: 0.25, vip: true, duck: [0.45, 1.3],
    play(v, p) {
      const notes: [number, number, number][] = [[392, 0, 0.17], [370, 0.19, 0.17], [349, 0.38, 0.17], [330, 0.57, 0.7]];
      notes.forEach(([f, at, dur], i) => {
        const last = i === notes.length - 1;
        tone(v, {
          at, dur, f: f * p, type: 'sawtooth', gain: 0.13, a: 0.015, hold: 0.5, lp: 1300, q: 2,
          lpc: (x) => 0.35 + 0.9 * Math.sin(Math.min(1, x * (last ? 1.6 : 1.1)) * Math.PI) * (last ? 1 - x * 0.5 : 1),
          fc: last ? (x) => 1 - 0.07 * Math.max(0, x - 0.5) * 2 : undefined,
          vib: last ? [6, 18] : undefined,
        });
      });
      tone(v, { dur: 0.12, f: 700 * p, f1: 300 * p, type: 'triangle', gain: 0.08 });
    },
  },
  respawn: {
    gain: 0.9, rev: 0.35, vip: true,
    play(v, p) {
      [84, 86, 88, 91, 93, 96].forEach((m, i) => note(v, 'glock', m, i * 0.045, 0.3, 0.32 + i * 0.03, p));
      tone(v, { dur: 0.42, f: 300 * p, f1: 1200 * p, type: 'sine', gain: 0.08, a: 0.05, hold: 0.4 });
      noise(v, { dur: 0.45, gain: 0.06, f: 1200, f1: 6000, q: 1.5, a: 0.2 });
    },
  },
  bossWake: {
    gain: 0.83, rev: 0.3, vip: true, duck: [0.5, 1.2],
    play(v, p) {
      noise(v, { dur: 1.1, gain: 0.25, type: 'lowpass', f: 120, f1: 320, q: 0.8, a: 0.35, pink: true });
      tone(v, { dur: 0.9, f: 52 * p, f1: 70 * p, type: 'sine', gain: 0.3, a: 0.3 });
      [43, 50, 55].forEach((m) => note(v, 'brass', m, 0.38, 0.14, 0.75, p));
      note(v, 'taiko', 0, 0.38, 0.3, 0.7, p);
      [48, 55, 60, 64].forEach((m) => note(v, 'brass', m, 0.62, 0.5, 0.85, p));
      note(v, 'taiko', 0, 0.62, 0.3, 0.9, p * 1.12);
      note(v, 'crash', 0, 0.62, 1, 0.4);
    },
  },
  bossHit: {
    gain: 0.77, jitter: 0.03, gap: 0.08, duck: [0.7, 0.25],
    play(v, p) {
      note(v, 'kick', 0, 0, 0.3, 1, 0.85 * p);
      noise(v, { dur: 0.15, gain: 0.28, f: 1500 * p, f1: 250 * p, q: 3, a: 0.002 });
      tone(v, { dur: 0.16, f: 320 * p, f1: 120 * p, type: 'triangle', gain: 0.28, a: 0.002 });
      noise(v, { dur: 0.08, gain: 0.16, type: 'lowpass', f: 3200, f1: 500, q: 0.7, a: 0.001 });
      tone(v, { at: 0.06, dur: 0.14, f: 240 * p, f1: 520 * p, type: 'sine', gain: 0.08 });
    },
  },
  bossDefeat: {
    gain: 0.92, rev: 0.35, vip: true, duck: [0.35, 2.2],
    play(v, p) {
      noise(v, { dur: 1.0, gain: 0.32, type: 'lowpass', f: 1800, f1: 150, q: 0.7, a: 0.004, pink: true });
      tone(v, { dur: 0.7, f: 95 * p, f1: 32 * p, type: 'sine', gain: 0.4, a: 0.003 });
      note(v, 'kick', 0, 0, 0.3, 1);
      [60, 64, 67].forEach((m, i) => note(v, 'brass', m, 0.25 + i * 0.08, 0.08, 0.7, p));
      [60, 64, 67, 72].forEach((m) => note(v, 'brass', m, 0.5, 1.2, 0.8, p));
      note(v, 'bass', 36, 0.5, 1.2, 0.8, p);
      note(v, 'timp', 48, 0.5, 1, 0.8, p);
      note(v, 'crash', 0, 0.5, 1.5, 0.5);
      [84, 88, 91, 96, 100, 103, 108].forEach((m, i) => note(v, 'glock', m, 0.55 + i * 0.07, 0.4, 0.4, p));
    },
  },
  bossLand: {
    gain: 0.76, jitter: 0.04, gap: 0.1, duck: [0.7, 0.3],
    play(v, p) {
      note(v, 'taiko', 0, 0, 0.6, 1, 0.8 * p);
      tone(v, { dur: 0.5, f: 90 * p, f1: 30 * p, type: 'sine', gain: 0.4, a: 0.002 });
      noise(v, { dur: 0.45, gain: 0.22, type: 'lowpass', f: 600, f1: 100, q: 0.7, pink: true });
      for (let i = 0; i < 4; i++) noise(v, { at: rnd(0.05, 0.3), dur: rnd(0.02, 0.05), gain: rnd(0.03, 0.06), f: rnd(1800, 3500), q: 2 });
    },
  },
  bossAttack: {
    gain: 1.78, jitter: 0.04, gap: 0.1,
    play(v, p) {
      noise(v, { dur: 0.34, gain: 0.18, f: 400 * p, f1: 2600 * p, q: 2, a: 0.22 });
      tone(v, { dur: 0.3, f: 180 * p, f1: 540 * p, type: 'softSquare', gain: 0.11, a: 0.2, lp: 2200 });
    },
  },
  shockwave: {
    gain: 0.83, jitter: 0.04, gap: 0.1, rev: 0.2, duck: [0.75, 0.4],
    play(v, p) {
      tone(v, { dur: 0.7, f: 190 * p, f1: 38 * p, type: 'sine', gain: 0.42, a: 0.004 });
      tone(v, { dur: 0.5, f: 95 * p, f1: 45 * p, type: 'triangle', gain: 0.15 });
      noise(v, { dur: 0.6, gain: 0.22, f: 900 * p, f1: 120, q: 1, pink: true });
    },
  },
  explode: {
    gain: 0.91, jitter: 0.05, gap: 0.06, rev: 0.2, duck: [0.7, 0.4],
    play(v, p) {
      noise(v, { dur: 0.8, gain: 0.42, type: 'lowpass', f: 2200 * p, f1: 140, q: 0.9, pink: true, a: 0.004 });
      tone(v, { dur: 0.5, f: 110 * p, f1: 38 * p, type: 'sine', gain: 0.42, a: 0.003 });
      for (let i = 0; i < 3; i++) noise(v, { at: rnd(0.02, 0.2), dur: 0.04, gain: 0.04, f: rnd(1200, 2400), q: 2 });
    },
  },
  missile: {
    gain: 1.17, jitter: 0.05, gap: 0.08,
    play(v, p) {
      noise(v, { dur: 0.45, gain: 0.2, f: 600 * p, f1: 2800 * p, q: 1.5, a: 0.05 });
      tone(v, { dur: 0.4, f: 700 * p, f1: 1400 * p, type: 'sine', gain: 0.06, a: 0.08 });
      tone(v, { dur: 0.08, f: 160 * p, f1: 60 * p, type: 'sine', gain: 0.22, a: 0.002 });
    },
  },
  zoomRev: {
    // a Zoomer winding up: heels spinning on the rock, a rising buzzy rev and scattering grit
    gain: 1.6, jitter: 0.05, gap: 0.2,
    play(v, p) {
      tone(v, { dur: 0.48, f: 90 * p, f1: 260 * p, type: 'sawtooth', gain: 0.07, a: 0.04, vib: [26, 30] });
      noise(v, { dur: 0.45, gain: 0.12, f: 1800 * p, f1: 3400 * p, q: 2, a: 0.05 });
    },
  },
  zoomGo: {
    // ...and off it goes: a fiery whoosh with a crackle
    gain: 1.9, jitter: 0.05, gap: 0.15,
    play(v, p) {
      noise(v, { dur: 0.38, gain: 0.26, f: 3200 * p, f1: 500 * p, q: 0.9, a: 0.01 });
      noise(v, { dur: 0.3, gain: 0.1, type: 'lowpass', f: 900, q: 0.7, a: 0.01, pink: true });
      tone(v, { dur: 0.22, f: 320 * p, f1: 120 * p, type: 'triangle', gain: 0.08 });
    },
  },
  throw: {
    gain: 2.45, jitter: 0.06, gap: 0.06,
    play(v, p) {
      noise(v, { dur: 0.15, gain: 0.2, f: 600 * p, f1: 2300 * p, q: 1.2, a: 0.04 });
      tone(v, { dur: 0.09, f: 400 * p, f1: 650 * p, type: 'triangle', gain: 0.08 });
    },
  },
  gate: {
    gain: 0.65, rev: 0.3, gap: 0.2,
    play(v, p) {
      note(v, 'clank', 0, 0, 0.4, 0.5, 0.7 * p);
      tone(v, { dur: 0.12, f: 120 * p, f1: 60 * p, type: 'sine', gain: 0.28 });
      noise(v, { dur: 0.5, gain: 0.12, type: 'lowpass', f: 420, q: 0.8, a: 0.1, pink: true });
      [79, 84, 88].forEach((m, i) => note(v, 'glock', m, 0.25 + i * 0.06, 0.4, 0.3, p));
    },
  },
  slip: {
    gain: 1.43, jitter: 0.04, gap: 0.2,
    play(v, p) {
      tone(v, {
        dur: 0.42, f: 500 * p, type: 'sine', gain: 0.17, a: 0.01, hold: 0.6,
        fc: (x) => (x < 0.4 ? 1 + 1.6 * Math.sin((x / 0.4) * Math.PI * 0.5) : 2.6 - 1.5 * ((x - 0.4) / 0.6)),
        vib: [9, 25],
      });
      noise(v, { dur: 0.12, gain: 0.08, f: 3000 * p, q: 3 });
    },
  },
  crumble: {
    gain: 2.92, jitter: 0.05, gap: 0.1,
    play(v, p) {
      noise(v, { dur: 0.38, gain: 0.12, type: 'lowpass', f: 320 * p, q: 0.8, a: 0.02, pink: true });
      for (let i = 0; i < 6; i++) noise(v, { at: rnd(0, 0.32), dur: rnd(0.03, 0.06), gain: rnd(0.07, 0.13), f: rnd(700, 2400) * p, q: 2 });
    },
  },
  barrelSpawn: {
    gain: 0.52, jitter: 0.05, gap: 0.12,
    play(v, p) {
      note(v, 'wood', 0, 0, 0.2, 0.7, 0.5 * p);
      note(v, 'tom', 41, 0, 0.3, 0.5, p);
      noise(v, { at: 0.03, dur: 0.25, gain: 0.1, type: 'lowpass', f: 260, q: 0.8, a: 0.05, pink: true });
    },
  },
  levelComplete: {
    gain: 0.93, rev: 0.3, vip: true, duck: [0.3, 2.6],
    play(v, p) {
      const mel: [number, number, number][] = [[67, 0, 0.1], [72, 0.1, 0.1], [76, 0.2, 0.1], [75, 0.3, 0.27], [77, 0.6, 0.27], [79, 0.9, 0.14], [84, 1.05, 1.0]];
      for (const [m, at, d] of mel) {
        note(v, 'brass', m, at, d, 0.85, p);
        note(v, 'glock', m + 12, at, d, 0.3, p);
      }
      const chords: [number[], number, number][] = [[[56, 60, 63], 0.3, 0.26], [[58, 62, 65], 0.6, 0.26], [[60, 64, 67], 0.9, 1.15]];
      for (const [ms, at, d] of chords) {
        for (const m of ms) note(v, 'brass', m, at, d, 0.5, p);
        note(v, 'bass', ms[0] - 12, at, d, 0.8, p);
        note(v, 'timp', ms[0] - 12, at, 0.5, 0.7, p);
      }
      for (let i = 0; i < 6; i++) note(v, 'snare', 0, i * 0.05, 0.05, 0.12 + i * 0.05);
      note(v, 'crash', 0, 0.9, 1.5, 0.45);
      [88, 91, 96, 100].forEach((m, i) => note(v, 'glock', m, 1.15 + i * 0.07, 0.5, 0.32, p));
    },
  },
  gameOver: {
    gain: 0.89, rev: 0.4, vip: true, duck: [0.3, 2.8],
    play(v, p) {
      [76, 74, 72, 71].forEach((m, i) => note(v, 'celesta', m, i * 0.3, 0.3, 0.7, p));
      note(v, 'celesta', 69, 1.2, 1.2, 0.75, p);
      const chords: [number[], number, number, number][] = [[[53, 57, 62], 38, 0, 0.6], [[52, 56, 59], 40, 0.6, 0.6], [[57, 60, 64], 33, 1.2, 1.3]];
      for (const [ms, b, at, d] of chords) {
        for (const m of ms) note(v, 'epiano', m, at, d, 0.45, p);
        note(v, 'sub', b, at, d, 0.7, p);
      }
      tone(v, { at: 2.05, dur: 0.28, f: 880 * p, f1: 440 * p, type: 'sine', gain: 0.1, a: 0.01 });
    },
  },
  hurt: {
    gain: 1.2, gap: 0.15, vip: true, duck: [0.55, 0.5],
    play(v, p) {
      // a soft thump, a falling yelp and a glassy crack as the heart breaks
      note(v, 'kick', 0, 0, 0.25, 0.9, 1.1 * p);
      tone(v, { dur: 0.22, f: 880 * p, f1: 330 * p, sweep: 0.8, type: 'softSquare', gain: 0.16, lp: 3200, a: 0.003 });
      tone(v, { at: 0.02, dur: 0.2, f: 660 * p, f1: 250 * p, type: 'triangle', gain: 0.12, a: 0.003 });
      noise(v, { dur: 0.12, gain: 0.14, type: 'highpass', f: 4200, a: 0.001 });
      note(v, 'glock', 81, 0.04, 0.2, 0.2, p * 0.94);
    },
  },
  fall: {
    gain: 1.1, vip: true, duck: [0.5, 0.8],
    play(v, p) {
      tone(v, { dur: 0.6, f: 900 * p, f1: 180 * p, type: 'softSquare', gain: 0.12, lp: 2600, a: 0.01, hold: 0.2, vib: [7, 12] });
      noise(v, { at: 0.35, dur: 0.35, gain: 0.12, type: 'lowpass', f: 900, f1: 200, a: 0.01, pink: true });
    },
  },
  checkpoint: {
    gain: 0.8, rev: 0.45, vip: true,
    play(v, p) {
      // a lantern catching flame: a whoosh, then a bright bell arpeggio
      noise(v, { dur: 0.45, gain: 0.07, f: 600, f1: 4200, q: 1.2, a: 0.12 });
      [76, 81, 84, 88].forEach((m, i) => note(v, 'bell', m, 0.12 + i * 0.07, 0.8, 0.42, p));
      note(v, 'harp', 64, 0.12, 0.8, 0.5, p);
    },
  },
  heartContainer: {
    gain: 0.9, rev: 0.5, vip: true, duck: [0.15, 2.6],
    play(v, p) {
      // a rising harp sweep, then a warm major fanfare that resolves with a held chord
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => note(v, 'harp', m, i * 0.05, 0.8, 0.55, p));
      const mel: [number, number, number][] = [[72, 0.45, 0.22], [76, 0.68, 0.22], [79, 0.91, 0.22], [84, 1.14, 1.3]];
      for (const [m, at, d] of mel) {
        note(v, 'flute', m, at, d, 0.75, p);
        note(v, 'bell', m + 12, at, d + 0.3, 0.25, p);
      }
      for (const m of [60, 64, 67, 72]) note(v, 'pad', m, 1.14, 1.4, 0.45, p);
      note(v, 'bass', 36, 1.14, 1.4, 0.7, p);
      noise(v, { at: 1.1, dur: 1.4, gain: 0.03, type: 'highpass', f: 7000, a: 0.3 });
    },
  },
  bubbleOn: {
    gain: 0.85, rev: 0.4,
    play(v, p) {
      tone(v, { dur: 0.35, f: 300 * p, f1: 1300 * p, type: 'sine', gain: 0.12, a: 0.03 });
      [84, 88, 91].forEach((m, i) => note(v, 'celesta', m, 0.08 + i * 0.06, 0.5, 0.35, p));
    },
  },
  bubblePop: {
    gain: 1.1, vip: true, duck: [0.6, 0.4],
    play(v, p) {
      tone(v, { dur: 0.06, f: 1600 * p, f1: 500 * p, type: 'sine', gain: 0.3, a: 0.001 });
      noise(v, { dur: 0.1, gain: 0.2, type: 'highpass', f: 2500, a: 0.001 });
      [91, 86, 79].forEach((m, i) => note(v, 'celesta', m, 0.05 + i * 0.05, 0.3, 0.25, p));
    },
  },
  spit: {
    gain: 0.8, jitter: 0.06, gap: 0.05,
    play(v, p) {
      // a pea pod's pop: a hollow cork pop and a little puff
      tone(v, { dur: 0.05, f: 900 * p, f1: 300 * p, type: 'sine', gain: 0.3, a: 0.001 });
      noise(v, { dur: 0.07, gain: 0.12, type: 'bandpass', f: 1800, a: 0.001 });
    },
  },
  block: {
    gain: 1.1, vip: true, jitter: 0.03, gap: 0.04, rev: 0.25,
    play(v, p) {
      // the Acorn Shield takes a hit: a hard wooden knock with a bright ring
      tone(v, { dur: 0.05, f: 520 * p, f1: 260 * p, type: 'triangle', gain: 0.35, a: 0.001 });
      noise(v, { dur: 0.05, gain: 0.25, type: 'bandpass', f: 1400, a: 0.001 });
      [88, 95].forEach((m, i) => note(v, 'celesta', m, 0.02 + i * 0.04, 0.25, 0.22, p));
    },
  },
  cluck: {
    gain: 0.9, jitter: 0.08, gap: 0.15,
    play(v, p) {
      // the round hen: two short, unbothered clucks
      [0, 0.13].forEach((t, i) => {
        tone(v, { dur: 0.07, f: (i ? 620 : 560) * p, f1: (i ? 480 : 430) * p, type: 'square', gain: 0.07, a: 0.004, at: t });
        noise(v, { dur: 0.05, gain: 0.08, type: 'bandpass', f: 1300, a: 0.003, at: t });
      });
    },
  },
  swing: {
    gain: 0.8, jitter: 0.05, gap: 0.08,
    play(v, p) {
      // the blade through the air: a quick rising whoosh
      noise(v, { dur: 0.16, gain: 0.22, type: 'bandpass', f: 900, f1: 2600, a: 0.02 });
      tone(v, { dur: 0.1, f: 420 * p, f1: 760 * p, type: 'sine', gain: 0.06, a: 0.01 });
    },
  },
  slash: {
    gain: 1, vip: true, jitter: 0.04, gap: 0.04, rev: 0.2,
    play(v, p) {
      // a clean cut: a crisp snick and a bright chime
      noise(v, { dur: 0.05, gain: 0.3, type: 'highpass', f: 3000, a: 0.001 });
      tone(v, { dur: 0.08, f: 1400 * p, f1: 700 * p, type: 'triangle', gain: 0.2, a: 0.001 });
      note(v, 'celesta', 93, 0.03, 0.2, 0.2, p);
    },
  },
  ignite: {
    gain: 0.9, gap: 0.3,
    play(v, p) {
      // catching a flame: a soft whoomp and a crackle
      noise(v, { dur: 0.35, gain: 0.3, type: 'lowpass', f: 900, f1: 2400, a: 0.03 });
      tone(v, { dur: 0.25, f: 110 * p, f1: 220 * p, type: 'sine', gain: 0.16, a: 0.02 });
      [0.08, 0.15, 0.24].forEach((t) => noise(v, { dur: 0.02, gain: 0.18, type: 'highpass', f: 3000, a: 0.001, at: t }));
    },
  },
  eyeOpen: {
    gain: 0.85, gap: 0.2,
    play(v, p) {
      // an eye wakes: a bright rising shimmer over a soft stone knock
      noise(v, { dur: 0.12, gain: 0.25, type: 'lowpass', f: 500, a: 0.002 });
      [0, 0.06, 0.12].forEach((t, i) => tone(v, { dur: 0.4, f: 660 * p * (1 + i * 0.25), type: 'sine', gain: 0.12, a: 0.01, at: t }));
    },
  },
  eyeShut: {
    gain: 0.8, gap: 0.2,
    play(v, p) {
      // it falls asleep: a falling sigh
      tone(v, { dur: 0.45, f: 520 * p, f1: 200 * p, type: 'triangle', gain: 0.14, a: 0.02 });
    },
  },
  silverNote: {
    gain: 0.9, gap: 0.05,
    play(v, p) {
      // a silver note: a glassy bell, its pitch the note's place in the song
      tone(v, { dur: 0.9, f: 784 * p, type: 'sine', gain: 0.16, a: 0.004 });
      tone(v, { dur: 0.5, f: 784 * 2.01 * p, type: 'sine', gain: 0.06, a: 0.004 });
      tone(v, { dur: 0.25, f: 784 * 3.02 * p, type: 'triangle', gain: 0.03, a: 0.002 });
    },
  },
  tick: {
    gain: 0.6, gap: 0.1,
    play(v, p) {
      // a wooden tock, the eye's countdown
      tone(v, { dur: 0.07, f: 1200 * p, f1: 900 * p, type: 'square', gain: 0.06, a: 0.001 });
      noise(v, { dur: 0.04, gain: 0.12, type: 'bandpass', f: 2400 * p, a: 0.001 });
    },
  },
  fizzle: {
    gain: 0.8, gap: 0.3,
    play(v) {
      // an ember going out: a hiss that dies away
      noise(v, { dur: 0.5, gain: 0.22, type: 'highpass', f: 2600, f1: 5200, a: 0.01 });
    },
  },
  webBurn: {
    gain: 1, vip: true, rev: 0.25,
    play(v, p) {
      // the web goes up: a rushing flare, crackles, and a little chime (the way is open)
      noise(v, { dur: 0.7, gain: 0.34, type: 'bandpass', f: 900, f1: 2600, a: 0.02 });
      [0, 0.07, 0.13, 0.22, 0.3, 0.41].forEach((t) => noise(v, { dur: 0.025, gain: 0.22, type: 'highpass', f: 3200, a: 0.001, at: t }));
      [79, 84, 88].forEach((m, i) => note(v, 'celesta', m, 0.25 + i * 0.07, 0.3, 0.2, p));
    },
  },
  grind: {
    gain: 0.7, gap: 0.2, jitter: 0.06,
    play(v, p) {
      // a heavy stone scraping over stone
      noise(v, { dur: 0.32, gain: 0.3, type: 'bandpass', f: 320 * p, f1: 260 * p, a: 0.04 });
      tone(v, { dur: 0.3, f: 55 * p, f1: 50 * p, type: 'sawtooth', gain: 0.05, a: 0.04 });
    },
  },
  thud: {
    gain: 1, gap: 0.15,
    play(v, p) {
      // a heavy stone landing: a deep, dull thump
      tone(v, { dur: 0.3, f: 90 * p, f1: 40 * p, type: 'sine', gain: 0.45, a: 0.002 });
      noise(v, { dur: 0.18, gain: 0.3, type: 'lowpass', f: 500, a: 0.002 });
    },
  },
  heartbeat: {
    gain: 1, gap: 0.6, vip: true, duck: [0.55, 0.9],
    play(v, p) {
      // something very big, a long way down: boom... ba-boom, felt more than heard
      for (const [at, g] of [[0, 1], [0.62, 0.62], [0.9, 0.9]] as const) {
        tone(v, { at, dur: 0.55, f: 62 * p, f1: 34 * p, type: 'sine', gain: 0.48 * g, a: 0.012 });
        note(v, 'taiko', 0, at, 0.5, 0.34 * g, 0.62 * p);
        noise(v, { at, dur: 0.3, gain: 0.12 * g, type: 'lowpass', f: 210, f1: 70, q: 0.7, a: 0.01, pink: true });
        // the skin of the drum above it, so that small speakers have something to play as well
        tone(v, { at, dur: 0.24, f: 255 * p, f1: 160 * p, type: 'triangle', gain: 0.42 * g, a: 0.004 });
        noise(v, { at, dur: 0.09, gain: 0.3 * g, type: 'bandpass', f: 560, f1: 340, q: 1.3, a: 0.003 });
      }
    },
  },
  roar: {
    gain: 1, gap: 0.8, vip: true, duck: [0.6, 1.1], rev: 0.5,
    play(v, p) {
      // somebody small shouts into a hollow log, and a cave makes it enormous: "Rrr-OAA-orr". The voice
      // rises and falls, its throat opens and closes (a resonant filter), and it rattles underneath
      const song = (x: number) => 0.74 + 0.46 * Math.sin(Math.PI * Math.pow(x, 0.62));
      const mouth = (x: number) => 0.55 + 0.75 * Math.sin(Math.PI * Math.pow(x, 0.7));
      const wide = Math.sqrt(p);
      tone(v, { dur: 1.7, f: 124 * p, fc: song, type: 'sawtooth', gain: 0.35, a: 0.07, hold: 0.46, lp: 640 * wide, lpc: mouth, q: 7, vib: [29, 85] });
      tone(v, { at: 0.02, dur: 1.6, f: 126.5 * p, fc: song, type: 'sawtooth', gain: 0.15, a: 0.1, hold: 0.42, lp: 1250 * wide, lpc: mouth, q: 6, vib: [23, 70] });
      tone(v, { dur: 1.7, f: 62 * p, fc: song, type: 'sawtooth', gain: 0.2, a: 0.05, hold: 0.4, lp: 420 * wide, q: 1.5, vib: [17, 120] });
      tone(v, { dur: 1.5, f: 66 * p, f1: 40 * p, type: 'triangle', gain: 0.17, a: 0.08, hold: 0.3 });
      noise(v, { dur: 1.6, gain: 0.30, type: 'bandpass', f: 820 * wide, f1: 460 * wide, q: 1.1, a: 0.09, hold: 0.4, pink: true });
      noise(v, { at: 0.08, dur: 1.2, gain: 0.05, type: 'bandpass', f: 2300, f1: 1500, q: 1.2, a: 0.14, hold: 0.3 });
      // and right at the end it cracks a little
      tone(v, { at: 1.42, dur: 0.16, f: 380 * p, f1: 520 * p, type: 'triangle', gain: 0.07, a: 0.02 });
    },
  },
  briar: {
    gain: 1, vip: true, rev: 0.3,
    play(v, p) {
      // a thorn tangle torn apart: a rustling rip, twigs snapping and a little fanfare of relief
      noise(v, { dur: 0.35, gain: 0.3, type: 'bandpass', f: 1600, a: 0.005 });
      [0, 0.05, 0.11, 0.16].forEach((t) => noise(v, { dur: 0.03, gain: 0.25, type: 'highpass', f: 2400, a: 0.001, at: t }));
      [84, 88, 91].forEach((m, i) => note(v, 'celesta', m, 0.12 + i * 0.06, 0.3, 0.22, p));
    },
  },
  guard: {
    gain: 0.6, gap: 0.12,
    play(v, p) {
      // raising the shield: a soft wooden shuffle
      noise(v, { dur: 0.08, gain: 0.1, type: 'bandpass', f: 700, a: 0.005 });
      tone(v, { dur: 0.06, f: 300 * p, f1: 360 * p, type: 'triangle', gain: 0.12, a: 0.005 });
    },
  },
  boing: {
    gain: 0.9, jitter: 0.04, gap: 0.06, rev: 0.2,
    play(v, p) {
      // a soft marshmallow cushion: a squishy thump and a wobbling rise
      tone(v, { dur: 0.08, f: 110 * p, f1: 70 * p, type: 'sine', gain: 0.25, a: 0.002 });
      tone(v, { dur: 0.34, f: 220 * p, f1: 520 * p, fc: (x) => 1 + 0.06 * Math.sin(x * 70) * (1 - x), type: 'triangle', gain: 0.14, a: 0.01 });
    },
  },
  spring: {
    gain: 1.0, jitter: 0.03, gap: 0.06, rev: 0.25,
    play(v, p) {
      // a coiled spring: a metal twang sweeping up, and a whoosh
      tone(v, { dur: 0.42, f: 180 * p, f1: 900 * p, fc: (x) => 1 + 0.12 * Math.sin(x * 120) * (1 - x), type: 'sawtooth', gain: 0.07, lp: 2400, q: 3, a: 0.002 });
      tone(v, { dur: 0.3, f: 360 * p, f1: 1400 * p, type: 'sine', gain: 0.12, a: 0.004 });
      noise(v, { dur: 0.3, gain: 0.12, f: 900, f1: 4200, q: 1.2, a: 0.02, pink: true });
    },
  },
  splash: {
    gain: 0.9, jitter: 0.05, gap: 0.1, rev: 0.3,
    play(v, p) {
      // breaking the surface: a wash of noise falling in pitch and a few bubbly plinks
      noise(v, { dur: 0.45, gain: 0.22, f: 3200 * p, f1: 500, q: 0.8, a: 0.005, pink: true });
      tone(v, { dur: 0.12, f: 260 * p, f1: 90 * p, type: 'sine', gain: 0.18, a: 0.002 });
      [0.06, 0.13, 0.2].forEach((t, i) => tone(v, { dur: 0.06, f: (700 + i * 260) * p, f1: (1400 + i * 300) * p, type: 'sine', gain: 0.06, a: 0.002, at: t }));
    },
  },
  swim: {
    gain: 0.55, jitter: 0.08, gap: 0.12, rev: 0.3,
    play(v, p) {
      // a soft underwater stroke: a muffled whoosh and a bubble blip
      noise(v, { dur: 0.22, gain: 0.12, type: 'lowpass', f: 700 * p, f1: 260, q: 0.8, a: 0.04, pink: true });
      tone(v, { dur: 0.08, f: 500 * p, f1: 1100 * p, type: 'sine', gain: 0.07, a: 0.003, at: 0.05 });
    },
  },
  tripleJump: {
    gain: 1.05, gap: 0.05, rev: 0.25,
    play(v, p) {
      // the Wind Boots: a gust plus a bright upward chime
      noise(v, { dur: 0.32, gain: 0.2, f: 700, f1: 3800, q: 1.4, a: 0.02, pink: true });
      tone(v, { dur: 0.22, f: 520 * p, f1: 1560 * p, type: 'triangle', gain: 0.12, a: 0.004 });
      [79, 86, 91].forEach((m, i) => note(v, 'glock', m, 0.03 + i * 0.04, 0.25, 0.3, p));
    },
  },
  chestOpen: {
    gain: 0.9, rev: 0.4, vip: true, duck: [0.3, 1.0],
    play(v, p) {
      // creaking lid, a latch, then shimmering light
      tone(v, { dur: 0.5, f: 140 * p, fc: (x) => 1 + 0.35 * Math.sin(x * 23) * (1 - x), type: 'sawtooth', gain: 0.05, lp: 900, q: 4, a: 0.05 });
      note(v, 'wood', 0, 0.48, 0.1, 0.7, p);
      noise(v, { at: 0.5, dur: 1.0, gain: 0.05, type: 'highpass', f: 5000, a: 0.3 });
      [72, 76, 79, 83, 86].forEach((m, i) => note(v, 'celesta', m, 0.55 + i * 0.06, 0.7, 0.3, p));
    },
  },
  itemGet: {
    gain: 0.95, rev: 0.5, vip: true, duck: [0.1, 3.4],
    play(v, p) {
      // VOOO's treasure motif: a held suspension that climbs and blooms into a bright major chord
      const mel: [number, number, number][] = [[67, 0, 0.18], [72, 0.2, 0.18], [74, 0.4, 0.18], [79, 0.6, 0.5], [77, 1.15, 0.16], [79, 1.33, 0.16], [84, 1.52, 1.5]];
      for (const [m, at, d] of mel) {
        note(v, 'flute', m, at, d, 0.8, p);
        note(v, 'glock', m + 12, at, d + 0.25, 0.22, p);
      }
      for (const m of [55, 62, 67]) note(v, 'pad', m, 0, 1.1, 0.35, p);
      for (const m of [60, 64, 67, 72, 76]) note(v, 'pad', m, 1.52, 1.7, 0.42, p);
      [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => note(v, 'harp', m, 1.5 + i * 0.045, 0.9, 0.42, p));
      note(v, 'bass', 43, 0, 1.1, 0.55, p);
      note(v, 'bass', 36, 1.52, 1.7, 0.75, p);
      noise(v, { at: 1.45, dur: 1.6, gain: 0.035, type: 'highpass', f: 7000, a: 0.25 });
    },
  },
  sling: {
    gain: 0.9, jitter: 0.05, gap: 0.04,
    play(v, p) {
      // a rubber band twang and the whoosh of the pebble
      tone(v, { dur: 0.16, f: 190 * p, f1: 95 * p, type: 'triangle', gain: 0.22, a: 0.002, vib: [38, 60] });
      noise(v, { dur: 0.14, gain: 0.12, f: 1800, f1: 5200, q: 1.6, a: 0.01 });
    },
  },
  pebbleHit: {
    gain: 1, jitter: 0.06, gap: 0.03,
    play(v, p) {
      note(v, 'wood', 0, 0, 0.08, 0.8, 1.3 * p);
      tone(v, { dur: 0.07, f: 1300 * p, f1: 500 * p, type: 'sine', gain: 0.14, a: 0.001 });
    },
  },
  pebbleTink: {
    gain: 0.8, jitter: 0.08, gap: 0.05,
    play(v, p) {
      tone(v, { dur: 0.12, f: 2400 * p, f1: 2200 * p, type: 'sine', gain: 0.1, a: 0.001 });
      note(v, 'glock', 96, 0, 0.12, 0.2, p);
    },
  },
  bellRing: {
    gain: 0.95, rev: 0.55, vip: true,
    play(v, p) {
      // a big clear bell, then the cloud bridge puffing into place
      note(v, 'bell', 76, 0, 1.6, 0.8, p);
      note(v, 'bell', 83, 0.01, 1.3, 0.4, p);
      note(v, 'bell', 88, 0.02, 1.0, 0.25, p);
      noise(v, { at: 0.25, dur: 0.7, gain: 0.08, type: 'lowpass', f: 600, f1: 2400, a: 0.2, pink: true });
      [79, 84, 88, 91].forEach((m, i) => note(v, 'celesta', m, 0.35 + i * 0.08, 0.5, 0.25, p));
    },
  },
  cheat: {
    gain: 0.79, rev: 0.35, vip: true,
    play(v, p) {
      const run = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
      run.forEach((m, i) => note(v, 'glock', m, i * 0.03, 0.25, 0.25 + i * 0.015, p));
      [84, 88, 91, 96].forEach((m) => note(v, 'celesta', m, 0.36, 0.6, 0.35, p));
      tone(v, { dur: 0.5, f: 600 * p, f1: 2400 * p, type: 'sine', gain: 0.05, a: 0.1, hold: 0.3 });
    },
  },
  uiMove: {
    gain: 0.66, jitter: 0.015, gap: 0.035,
    play(v, p) {
      tone(v, { dur: 0.05, f: 880 * p, type: 'sine', gain: 0.1, a: 0.002 });
      noise(v, { dur: 0.008, gain: 0.03, type: 'highpass', f: 3000, a: 0.0005 });
    },
  },
  uiSelect: {
    gain: 0.81, jitter: 0.01, gap: 0.05, rev: 0.1,
    play(v, p) {
      tone(v, { dur: 0.06, f: 660 * p, type: 'softSquare', gain: 0.1, lp: 3000, hold: 0.4 });
      tone(v, { at: 0.055, dur: 0.12, f: 990 * p, type: 'softSquare', gain: 0.1, lp: 3000, hold: 0.3 });
      note(v, 'glock', 96, 0.055, 0.2, 0.15, p);
    },
  },
  uiBack: {
    gain: 1.32, jitter: 0.01, gap: 0.05,
    play(v, p) {
      tone(v, { dur: 0.06, f: 700 * p, type: 'sine', gain: 0.11, hold: 0.4 });
      tone(v, { at: 0.055, dur: 0.1, f: 470 * p, type: 'sine', gain: 0.11, hold: 0.3 });
    },
  },
  pause: {
    gain: 0.46, gap: 0.1, rev: 0.15,
    play(v, p) {
      note(v, 'marimba', 79, 0, 0.2, 0.45, p);
      note(v, 'marimba', 72, 0.08, 0.3, 0.45, p);
      noise(v, { dur: 0.15, gain: 0.03, type: 'lowpass', f: 1500, a: 0.04 });
    },
  },
  // ---- what he learns on the last four islands
  dive: {
    gain: 1, jitter: 0.05, gap: 0.2, rev: 0.3,
    play(v, p) {
      noise(v, { dur: 0.32, gain: 0.26, type: 'bandpass', f: 1500, f1: 320, a: 0.004 });
      tone(v, { dur: 0.3, f: 340 * p, f1: 110 * p, type: 'sine', gain: 0.18, a: 0.004 });
      for (let i = 0; i < 4; i++) tone(v, { at: 0.16 + i * 0.07, dur: 0.06, f: (420 + i * 130) * p, f1: (720 + i * 150) * p, type: 'sine', gain: 0.05, a: 0.005 });
    },
  },
  stroke: {
    gain: 0.5, jitter: 0.12, gap: 0.16,
    play(v, p) {
      noise(v, { dur: 0.3, gain: 0.1, type: 'bandpass', f: 380 * p, f1: 820 * p, a: 0.09 });
      tone(v, { at: 0.05, dur: 0.07, f: 360 * p, f1: 610 * p, type: 'sine', gain: 0.035, a: 0.01 });
    },
  },
  breathLow: {
    gain: 0.95, vip: true, gap: 0.3,
    play(v, p) {
      [0, 0.17].forEach((at, i) => tone(v, { at, dur: 0.13, f: (i ? 250 : 300) * p, f1: (i ? 420 : 520) * p, type: 'sine', gain: 0.16, a: 0.01 }));
      note(v, 'marimba', 67, 0, 0.2, 0.4, p);
      note(v, 'marimba', 63, 0.17, 0.25, 0.4, p);
    },
  },
  echo: {
    gain: 1, vip: true, rev: 0.7,
    play(v, p) {
      [0, 0.34, 0.68].forEach((at, i) => [67, 72, 76].forEach((m, k) => note(v, 'flute', m + 12, at + k * 0.055, 0.32, 0.5 * 0.52 ** i, p)));
    },
  },
  answer: {
    gain: 0.8, jitter: 0.01, gap: 0.05, rev: 0.6,
    play(v, p) {
      note(v, 'bell', 88, 0, 0.7, 0.3, p);
      note(v, 'celesta', 91, 0.07, 0.6, 0.34, p);
    },
  },
  gleam: {
    gain: 1.05, vip: true, duck: [0.7, 0.5], rev: 0.5,
    play(v, p) {
      noise(v, { dur: 0.5, gain: 0.07, type: 'highpass', f: 5200, a: 0.02 });
      [72, 79, 84, 88, 91, 96].forEach((m, i) => note(v, 'harp', m, i * 0.028, 0.6, 0.46, p));
      note(v, 'bell', 96, 0.17, 1.1, 0.26, p);
    },
  },
  lensOn: {
    gain: 0.8, gap: 0.1, rev: 0.25,
    play(v, p) {
      noise(v, { dur: 0.03, gain: 0.16, type: 'bandpass', f: 2100, a: 0.001 });
      [74, 80, 86].forEach((m, i) => note(v, 'celesta', m, 0.03 + i * 0.05, 0.5, 0.32, p));
    },
  },
  lensOff: {
    gain: 0.7, gap: 0.1, rev: 0.2,
    play(v, p) {
      noise(v, { dur: 0.03, gain: 0.14, type: 'bandpass', f: 1500, a: 0.001 });
      [80, 74].forEach((m, i) => note(v, 'celesta', m, 0.03 + i * 0.05, 0.35, 0.26, p));
    },
  },
  lamp: {
    gain: 0.8, gap: 0.3, rev: 0.2,
    play(v, p) {
      noise(v, { dur: 0.05, gain: 0.16, type: 'highpass', f: 2600, a: 0.001 });
      noise(v, { at: 0.05, dur: 0.35, gain: 0.06, type: 'lowpass', f: 900, a: 0.08 });
      note(v, 'marimba', 76, 0.05, 0.4, 0.3, p);
    },
  },
  sled: {
    gain: 0.9, jitter: 0.04, gap: 0.3,
    play(v, p) {
      tone(v, { dur: 0.07, f: 380 * p, f1: 210 * p, type: 'triangle', gain: 0.2, a: 0.002 });
      noise(v, { dur: 0.7, gain: 0.12, type: 'bandpass', f: 1200, f1: 3000, a: 0.12 });
    },
  },
  hammer: {
    gain: 1.15, vip: true, jitter: 0.04, gap: 0.08, rev: 0.3,
    play(v, p) {
      tone(v, { dur: 0.22, f: 150 * p, f1: 52 * p, type: 'sine', gain: 0.42, a: 0.002 });
      noise(v, { dur: 0.09, gain: 0.26, type: 'lowpass', f: 1300, a: 0.001 });
      note(v, 'bell', 58, 0.01, 0.6, 0.24, p);
    },
  },
  calm: {
    gain: 0.9, vip: true, rev: 0.6,
    play(v, p) {
      noise(v, { dur: 1.5, gain: 0.1, type: 'bandpass', f: 1500, f1: 260, a: 0.1 });
      [84, 79, 76, 72].forEach((m, i) => note(v, 'harp', m, 0.1 + i * 0.12, 0.8, 0.4, p));
    },
  },
  tide: {
    gain: 1, vip: true, rev: 0.5,
    play(v, p) {
      noise(v, { dur: 2.2, gain: 0.14, type: 'lowpass', f: 380, f1: 1250, a: 0.7 });
      [57, 64, 69, 72].forEach((m, i) => note(v, 'harp', m, 0.12 + i * 0.13, 1, 0.42, p));
    },
  },
  rail: {
    gain: 0.6, jitter: 0.08, gap: 0.06,
    play(v, p) {
      tone(v, { dur: 0.045, f: 760 * p, f1: 540 * p, type: 'triangle', gain: 0.14, a: 0.001 });
      noise(v, { dur: 0.05, gain: 0.1, type: 'bandpass', f: 2300, a: 0.001 });
    },
  },
  saw: {
    gain: 1.32, jitter: 0.05, gap: 0.15,
    play(v, p) {
      const ctx = v.env.ctx;
      const t = v.t;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 210 * p;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 35;
      const lg = v.node(ctx.createGain());
      lg.gain.value = 22 * p;
      lfo.connect(lg).connect(osc.frequency);
      const bp = v.node(ctx.createBiquadFilter());
      bp.type = 'bandpass';
      bp.frequency.value = 1500;
      bp.Q.value = 1.4;
      const g = v.node(ctx.createGain());
      envelope(g.gain, t, 0.28, 0.13, 0.02, 0.5);
      osc.connect(bp).connect(g).connect(v.out);
      for (const s of [osc, lfo]) {
        s.start(t);
        s.stop(t + 0.3);
        v.hook(s);
        v.node(s);
      }
      noise(v, { dur: 0.26, gain: 0.04, type: 'highpass', f: 3200, a: 0.02, hold: 0.5 });
    },
  },
};

export const SFX_NAMES = Object.keys(RECIPES) as Sfx[];

/** Start a sound now-ish. Returns the voice (or null if Web Audio refused). */
export function playSfx(env: SfxEnv, name: Sfx, o: PlayOpts, t: number, extraPitch = 1, onDone?: () => void): SfxVoice | null {
  const r = RECIPES[name];
  if (!r) return null;
  const jitter = r.jitter ? 1 + (Math.random() * 2 - 1) * r.jitter : 1;
  const pitch = (o.pitch && Number.isFinite(o.pitch) && o.pitch > 0 ? o.pitch : 1) * jitter * extraPitch;
  const vol = o.volume === undefined || !Number.isFinite(o.volume) ? 1 : Math.max(0, Math.min(1, o.volume));
  const pan = o.pan && Number.isFinite(o.pan) ? o.pan : 0;
  const v = new SfxVoice(env, t, r.gain * vol, pan, r.rev ?? 0, onDone);
  r.play(v, pitch, o);
  v.seal();
  return v;
}
