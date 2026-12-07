import type { Bank, SampleId } from './bank';
import { additive, mtof } from './dsp';

export type WaveName = OscillatorType | 'warmSaw' | 'softSquare' | 'hollow' | 'bassWave' | 'reed';

/** Everything a voice needs from the outside world. */
export interface Env {
  ctx: BaseAudioContext;
  bank: Bank;
  noise: AudioBuffer;
  waves: Map<string, PeriodicWave>;
}

interface OscDef { w: WaveName; det?: number; g?: number; oct?: number }

export interface SynthPreset {
  kind: 'synth';
  osc: OscDef[];
  flt?: { type?: BiquadFilterType; f: number; q?: number; env?: number; atk?: number; dec?: number; kt?: number };
  amp: { a: number; d: number; s: number; r: number };
  vib?: { rate: number; depth: number; delay: number };
  breath?: number;
  /** Pitch scoop into the note, in semitones. */
  scoop?: number;
  gain: number;
}

export interface FmPreset {
  kind: 'fm';
  ratio: number;
  index: number;
  /** Time constant of the modulation index decay. */
  idxDecay: number;
  idxFloor?: number;
  t60: number;
  keyDecay: number;
  attack: number;
  /** Damper: if set, notes are released after their duration. */
  release?: number;
  tine?: { ratio: number; gain: number; decay: number };
  gain: number;
}

export interface SamplePreset {
  kind: 'sample';
  id: SampleId;
  gain: number;
  /** Start this fraction sharp and settle onto pitch (koto-style twang). */
  bend?: number;
  /** Damp the note this many seconds after its duration ends. */
  release?: number;
}

export type Preset = SynthPreset | FmPreset | SamplePreset;

const s = (id: SampleId, gain: number, extra: Partial<SamplePreset> = {}): SamplePreset => ({ kind: 'sample', id, gain, ...extra });

export const PRESETS = {
  // ---- melodic synths ----
  lead: {
    kind: 'synth', gain: 0.2,
    osc: [{ w: 'softSquare' }, { w: 'triangle', g: 0.5, det: 5 }],
    flt: { f: 2400, q: 0.8, env: 1.5, dec: 0.25, kt: 0.5 },
    amp: { a: 0.008, d: 0.3, s: 0.7, r: 0.12 },
    vib: { rate: 5.6, depth: 12, delay: 0.22 },
  },
  flute: {
    kind: 'synth', gain: 0.26,
    osc: [{ w: 'sine' }, { w: 'triangle', g: 0.22, oct: 1 }],
    flt: { f: 3800, q: 0.5 },
    amp: { a: 0.045, d: 0.2, s: 0.85, r: 0.14 },
    vib: { rate: 5.1, depth: 14, delay: 0.18 },
    breath: 0.22,
  },
  horn: {
    kind: 'synth', gain: 0.17,
    osc: [{ w: 'warmSaw', det: -5 }, { w: 'warmSaw', det: 5 }],
    flt: { f: 750, q: 0.7, env: 2.4, atk: 0.07, dec: 0.45, kt: 0.6 },
    amp: { a: 0.045, d: 0.3, s: 0.82, r: 0.22 },
    vib: { rate: 5, depth: 8, delay: 0.35 },
    scoop: 0.6,
  },
  brass: {
    kind: 'synth', gain: 0.13,
    osc: [{ w: 'warmSaw', det: -9 }, { w: 'warmSaw' }, { w: 'warmSaw', det: 9 }],
    flt: { f: 900, q: 1, env: 3.2, atk: 0.035, dec: 0.25, kt: 0.5 },
    amp: { a: 0.018, d: 0.2, s: 0.7, r: 0.16 },
    scoop: 0.5,
  },
  pad: {
    kind: 'synth', gain: 0.055,
    osc: [{ w: 'warmSaw', det: -7 }, { w: 'warmSaw', det: 7 }],
    flt: { f: 1100, q: 0.4, kt: 0.3 },
    amp: { a: 0.6, d: 1.0, s: 0.9, r: 1.0 },
  },
  strings: {
    kind: 'synth', gain: 0.05,
    osc: [{ w: 'sawtooth', det: -9 }, { w: 'sawtooth', det: 8 }, { w: 'warmSaw', oct: -1, g: 0.4 }],
    flt: { f: 1500, q: 0.5, kt: 0.4 },
    amp: { a: 0.35, d: 0.8, s: 0.9, r: 0.7 },
    vib: { rate: 4.8, depth: 6, delay: 0.3 },
  },
  stacc: {
    kind: 'synth', gain: 0.14,
    osc: [{ w: 'sawtooth', det: -6 }, { w: 'sawtooth', det: 6 }],
    flt: { f: 900, q: 0.9, env: 2.2, dec: 0.1, kt: 0.5 },
    amp: { a: 0.004, d: 0.14, s: 0.25, r: 0.07 },
  },
  arp: {
    kind: 'synth', gain: 0.11,
    osc: [{ w: 'softSquare' }, { w: 'softSquare', det: 8, g: 0.6 }],
    flt: { f: 1400, q: 2, env: 3, dec: 0.08, kt: 0.6 },
    amp: { a: 0.002, d: 0.12, s: 0.15, r: 0.06 },
  },
  // ---- basses ----
  bass: {
    kind: 'synth', gain: 0.22,
    osc: [{ w: 'bassWave' }, { w: 'sine', g: 0.5 }],
    flt: { f: 620, q: 0.8, env: 1.8, dec: 0.16, kt: 0.3 },
    amp: { a: 0.005, d: 0.3, s: 0.75, r: 0.07 },
  },
  sub: {
    kind: 'synth', gain: 0.17,
    osc: [{ w: 'sine' }, { w: 'triangle', g: 0.25 }],
    amp: { a: 0.02, d: 0.4, s: 0.85, r: 0.2 },
  },
  funk: {
    kind: 'synth', gain: 0.24,
    osc: [{ w: 'sawtooth' }, { w: 'square', g: 0.5, oct: -1 }],
    flt: { f: 260, q: 6, env: 6, dec: 0.12, kt: 0.4 },
    amp: { a: 0.003, d: 0.2, s: 0.6, r: 0.05 },
  },
  pbass: {
    kind: 'synth', gain: 0.24,
    osc: [{ w: 'sawtooth' }, { w: 'sine', g: 0.8, oct: -1 }],
    flt: { f: 420, q: 1.8, env: 3.5, dec: 0.11, kt: 0.4 },
    amp: { a: 0.003, d: 0.18, s: 0.55, r: 0.05 },
  },
  // ---- FM ----
  bell: { kind: 'fm', ratio: 3.5, index: 2.2, idxDecay: 0.5, idxFloor: 0.08, t60: 2.4, keyDecay: 0.4, attack: 0.002, gain: 0.3 },
  epiano: {
    kind: 'fm', ratio: 1, index: 1.5, idxDecay: 0.35, idxFloor: 0.15, t60: 2.6, keyDecay: 0.6, attack: 0.003, release: 0.35, gain: 0.3,
    tine: { ratio: 14, gain: 0.12, decay: 0.03 },
  },
  celesta: { kind: 'fm', ratio: 4, index: 0.9, idxDecay: 0.18, idxFloor: 0.1, t60: 1.5, keyDecay: 0.4, attack: 0.002, gain: 0.32, tine: { ratio: 8, gain: 0.06, decay: 0.02 } },
  // ---- sampled (synthesized buffers) ----
  uke: s('uke', 0.55, { release: 0.08 }),
  koto: s('koto', 0.6, { bend: 0.007 }),
  harp: s('harp', 0.55),
  gtr: s('gtr', 0.5, { release: 0.1 }),
  clav: s('clav', 0.5, { release: 0.05 }),
  kbass: s('kbass', 0.65, { release: 0.06 }),
  marimba: s('marimba', 0.6),
  xylo: s('xylo', 0.55),
  glock: s('glock', 0.45),
  kalimba: s('kalimba', 0.55),
  kick: s('kick', 0.5),
  snare: s('snare', 0.6),
  clap: s('clap', 0.55),
  hat: s('hat', 0.35),
  ohat: s('ohat', 0.3),
  shaker: s('shaker', 0.35),
  tamb: s('tamb', 0.35),
  tom: s('tom', 0.7),
  taiko: s('taiko', 0.6),
  timp: s('timp', 0.5),
  wood: s('wood', 0.5),
  rim: s('rim', 0.45),
  clank: s('clank', 0.45),
  pipe: s('pipe', 0.45),
  crash: s('crash', 0.35),
  snap: s('snap', 0.5),
  steam: s('steam', 0.35),
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;

export interface Handle {
  /** Quickly fade the note out at `at`. */
  stop(at: number): void;
  /** Time at which the note is fully finished. */
  end: number;
}

/** Called with each scheduled source so owners can track completion. */
export type SourceHook = (src: AudioScheduledSourceNode) => void;

export function makeWaves(ctx: BaseAudioContext): Map<string, PeriodicWave> {
  const m = new Map<string, PeriodicWave>();
  const add = (name: string, amps: number[]) => {
    const { real, imag } = additive(amps);
    m.set(name, ctx.createPeriodicWave(real, imag));
  };
  const H = 40;
  add('warmSaw', Array.from({ length: H }, (_, i) => (1 / (i + 1)) * Math.exp(-i / 14)));
  add('softSquare', Array.from({ length: H }, (_, i) => ((i + 1) % 2 ? 1 / (i + 1) : 0) * Math.exp(-i / 10)));
  // 25% pulse, softened.
  add('hollow', Array.from({ length: H }, (_, i) => (Math.abs(Math.sin(((i + 1) * Math.PI) / 4)) / (i + 1)) * Math.exp(-i / 12)));
  add('bassWave', [1, 0.5, 0.3, 0.16, 0.08, 0.04, 0.02]);
  add('reed', Array.from({ length: 24 }, (_, i) => [1, 0.15, 0.6, 0.1, 0.35, 0.05, 0.2][i] ?? 0.1 / (i + 1)));
  return m;
}

function setWave(env: Env, o: OscillatorNode, w: WaveName): void {
  const pw = env.waves.get(w);
  if (pw) o.setPeriodicWave(pw);
  else o.type = w as OscillatorType;
}

function safeStop(src: AudioScheduledSourceNode, at: number): void {
  try {
    src.stop(at);
  } catch {
    /* already stopped */
  }
}

function holdAt(p: AudioParam, at: number): void {
  const anyP = p as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam };
  if (typeof anyP.cancelAndHoldAtTime === 'function') anyP.cancelAndHoldAtTime(at);
  else p.cancelScheduledValues(at);
}

const NYQ = (ctx: BaseAudioContext) => ctx.sampleRate * 0.45;

/** True if the preset plays a pre-rendered buffer (worth warming up ahead of time). */
export function isSampled(name: PresetName): boolean {
  return (PRESETS[name] as Preset).kind === 'sample';
}

/** Render (and cache) the buffer a note will need. No-op for oscillator presets. */
export function warm(env: Env, name: PresetName, midi: number): void {
  const p = PRESETS[name] as Preset;
  if (p.kind === 'sample' && !env.bank.has(p.id, midi)) env.bank.get(p.id, midi);
}

/**
 * Plays one note of a preset into `dest`. `rate` multiplies pitch (1 = as written).
 * Returns null if nothing could be played.
 */
export function playNote(
  env: Env, name: PresetName, midi: number, t: number, dur: number, vel: number, dest: AudioNode,
  rate = 1, hook?: SourceHook,
): Handle | null {
  const p = PRESETS[name] as Preset;
  if (p.kind === 'synth') return playSynth(env, p, midi, t, dur, vel, dest, rate, hook);
  if (p.kind === 'fm') return playFm(env, p, midi, t, dur, vel, dest, rate, hook);
  return playSample(env, p, midi, t, dur, vel, dest, rate, hook);
}

function playSynth(env: Env, p: SynthPreset, midi: number, t: number, dur: number, vel: number, dest: AudioNode, rate: number, hook?: SourceHook): Handle {
  const ctx = env.ctx;
  const f = mtof(midi) * rate;
  const nodes: AudioNode[] = [];
  const out = ctx.createGain();
  nodes.push(out);
  out.gain.value = 0;
  out.connect(dest);
  let head: AudioNode = out;
  if (p.flt) {
    const fl = ctx.createBiquadFilter();
    nodes.push(fl);
    fl.type = p.flt.type ?? 'lowpass';
    fl.Q.value = p.flt.q ?? 0.7;
    const base = Math.min(NYQ(ctx), p.flt.f * Math.pow(f / 261.6, p.flt.kt ?? 0));
    if (p.flt.env) {
      const peak = Math.min(NYQ(ctx), base * p.flt.env);
      const atk = p.flt.atk ?? 0;
      if (atk > 0) {
        fl.frequency.setValueAtTime(base, t);
        fl.frequency.exponentialRampToValueAtTime(peak, t + atk);
      } else fl.frequency.setValueAtTime(peak, t);
      fl.frequency.setTargetAtTime(base, t + atk, (p.flt.dec ?? 0.2) / 3);
    } else fl.frequency.value = base;
    fl.connect(out);
    head = fl;
  }
  const peak = p.gain * vel;
  const { a, d, s: sus, r } = p.amp;
  const tA = t + a;
  const tRel = t + Math.max(dur, a + 0.01);
  const end = tRel + r * 1.6 + 0.03;
  const g = out.gain;
  g.setValueAtTime(0, t);
  g.linearRampToValueAtTime(peak, tA);
  g.setTargetAtTime(peak * sus, tA, Math.max(0.005, d / 3));
  g.setTargetAtTime(0, tRel, Math.max(0.005, r / 5));

  const oscs: OscillatorNode[] = [];
  for (const o of p.osc) {
    const osc = ctx.createOscillator();
    setWave(env, osc, o.w);
    osc.frequency.value = f * Math.pow(2, o.oct ?? 0);
    const det = o.det ?? 0;
    if (p.scoop) {
      osc.detune.setValueAtTime(det - p.scoop * 100, t);
      osc.detune.linearRampToValueAtTime(det, t + 0.06);
    } else osc.detune.value = det;
    if (o.g !== undefined && o.g !== 1) {
      const og = ctx.createGain();
      og.gain.value = o.g;
      osc.connect(og).connect(head);
      nodes.push(og);
    } else osc.connect(head);
    oscs.push(osc);
  }
  const srcs: AudioScheduledSourceNode[] = [...oscs];
  if (p.vib) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = p.vib.rate * (0.95 + Math.random() * 0.1);
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.setValueAtTime(0, t + p.vib.delay);
    lg.gain.linearRampToValueAtTime(p.vib.depth, t + p.vib.delay + 0.3);
    lfo.connect(lg);
    for (const o of oscs) lg.connect(o.detune);
    nodes.push(lg);
    srcs.push(lfo);
  }
  if (p.breath) {
    const n = ctx.createBufferSource();
    n.buffer = env.noise;
    n.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(NYQ(ctx), f * 2);
    bp.Q.value = 1.2;
    const bg = ctx.createGain();
    bg.gain.value = p.breath;
    n.connect(bp).connect(bg).connect(out);
    nodes.push(bp, bg);
    n.start(t, Math.random() * Math.max(0, env.noise.duration - 0.5));
    hook?.(n);
    safeStop(n, end);
    for (const o of srcs) {
      o.start(t);
      safeStop(o, end);
      hook?.(o);
    }
    srcs.push(n);
  } else {
    for (const o of srcs) {
      o.start(t);
      safeStop(o, end);
      hook?.(o);
    }
  }
  srcs[0].addEventListener('ended', () => {
    for (const n of srcs) n.disconnect();
    for (const n of nodes) n.disconnect();
  });
  return {
    end,
    stop(at: number) {
      holdAt(g, at);
      g.setTargetAtTime(0, at, 0.015);
      for (const o of srcs) safeStop(o, Math.min(end, at + 0.1));
    },
  };
}

function playFm(env: Env, p: FmPreset, midi: number, t: number, dur: number, vel: number, dest: AudioNode, rate: number, hook?: SourceHook): Handle {
  const ctx = env.ctx;
  const f = mtof(midi) * rate;
  const t60 = Math.max(0.15, p.t60 * Math.pow(261.6 / f, p.keyDecay));
  let end = t + p.attack + t60;
  const car = ctx.createOscillator();
  car.frequency.value = f;
  const mod = ctx.createOscillator();
  const fm = f * p.ratio;
  mod.frequency.value = fm;
  const mg = ctx.createGain();
  const dev = p.index * fm;
  mg.gain.setValueAtTime(dev, t);
  mg.gain.setTargetAtTime(dev * (p.idxFloor ?? 0.1), t, p.idxDecay);
  mod.connect(mg).connect(car.frequency);
  const amp = ctx.createGain();
  const peak = p.gain * vel;
  const g = amp.gain;
  g.setValueAtTime(0, t);
  g.linearRampToValueAtTime(peak, t + p.attack);
  g.setTargetAtTime(0, t + p.attack, t60 / 6.9);
  if (p.release !== undefined && dur > 0 && t + dur < end) {
    const tr = Math.max(t + p.attack + 0.01, t + dur);
    g.setTargetAtTime(0, tr, p.release / 5);
    end = Math.min(end, tr + p.release * 1.6);
  }
  end += 0.03;
  car.connect(amp).connect(dest);
  const srcs: AudioScheduledSourceNode[] = [car, mod];
  const nodes: AudioNode[] = [mg, amp];
  if (p.tine && f * p.tine.ratio < NYQ(ctx)) {
    const to = ctx.createOscillator();
    to.frequency.value = f * p.tine.ratio;
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0, t);
    tg.gain.linearRampToValueAtTime(p.tine.gain * vel, t + 0.002);
    tg.gain.setTargetAtTime(0, t + 0.002, p.tine.decay);
    to.connect(tg).connect(dest);
    srcs.push(to);
    nodes.push(tg);
  }
  for (const o of srcs) {
    o.start(t);
    safeStop(o, end);
    hook?.(o);
  }
  car.addEventListener('ended', () => {
    for (const n of srcs) n.disconnect();
    for (const n of nodes) n.disconnect();
  });
  return {
    end,
    stop(at: number) {
      holdAt(g, at);
      g.setTargetAtTime(0, at, 0.015);
      for (const o of srcs) safeStop(o, Math.min(end, at + 0.1));
    },
  };
}

function playSample(env: Env, p: SamplePreset, midi: number, t: number, dur: number, vel: number, dest: AudioNode, rate: number, hook?: SourceHook): Handle | null {
  const hit = env.bank.get(p.id, midi);
  if (!hit) return null;
  const ctx = env.ctx;
  const src = ctx.createBufferSource();
  src.buffer = hit.buf;
  const r = hit.rate * rate;
  if (p.bend) {
    src.playbackRate.setValueAtTime(r * (1 + p.bend), t);
    src.playbackRate.exponentialRampToValueAtTime(r, t + 0.07);
  } else src.playbackRate.value = r;
  const amp = ctx.createGain();
  const level = p.gain * vel;
  amp.gain.value = level;
  src.connect(amp).connect(dest);
  let end = t + hit.buf.duration / r + 0.02;
  if (p.release !== undefined && dur > 0 && t + dur < end) {
    amp.gain.setValueAtTime(level, t + dur);
    amp.gain.setTargetAtTime(0, t + dur, p.release / 5);
    end = Math.min(end, t + dur + p.release * 1.6 + 0.02);
  }
  src.start(t);
  safeStop(src, end);
  hook?.(src);
  src.addEventListener('ended', () => {
    src.disconnect();
    amp.disconnect();
  });
  return {
    end,
    stop(at: number) {
      holdAt(amp.gain, at);
      amp.gain.setTargetAtTime(0, at, 0.015);
      safeStop(src, Math.min(end, at + 0.1));
    },
  };
}
