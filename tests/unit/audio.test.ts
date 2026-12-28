import { afterEach, describe, expect, test, vi } from 'vitest';
import { AudioEngine, type MusicId, type Sfx } from '../../src/audio/audio';
import { createEnv } from '../../src/audio/core/env';
import { mtof, renderDrum, renderKS, renderModal, renderReverbIR, type DrumId } from '../../src/audio/core/dsp';
import { Track } from '../../src/audio/music/sequencer';
import { TPB } from '../../src/audio/music/song';
import { noteToMidi, parseChord, voice } from '../../src/audio/music/theory';
import { getSong, MUSIC_IDS } from '../../src/audio/music/tracks';
import { playSfx, SFX_NAMES } from '../../src/audio/sfx/sfx';

const ALL_SFX: Sfx[] = [
  'jump', 'doubleJump', 'land', 'step', 'stomp', 'combo', 'coin', 'oneUp', 'heart',
  'death', 'respawn', 'bossWake', 'bossHit', 'bossDefeat', 'bossLand', 'bossAttack',
  'shockwave', 'explode', 'missile', 'throw', 'gate', 'slip', 'crumble', 'barrelSpawn',
  'levelComplete', 'gameOver', 'cheat', 'uiMove', 'uiSelect', 'uiBack', 'pause', 'saw',
  'hurt', 'fall', 'checkpoint', 'heartContainer', 'bubbleOn', 'bubblePop', 'tripleJump', 'chestOpen', 'itemGet', 'sling', 'pebbleHit', 'pebbleTink', 'bellRing', 'boing', 'spring', 'splash', 'swim',
  'spit', 'block', 'guard', 'swing', 'slash', 'briar', 'cluck',
  'ignite', 'fizzle', 'webBurn', 'grind', 'thud', 'eyeOpen', 'eyeShut', 'tick', 'silverNote',
  'zoomRev', 'zoomGo', 'heartbeat', 'roar',
  'dive', 'stroke', 'breathLow', 'echo', 'answer', 'gleam', 'lensOn', 'lensOff', 'lamp', 'sled', 'hammer', 'calm', 'tide', 'rail',
];
const ALL_MUSIC: MusicId[] = ['title', 'meadow', 'ridge', 'grove', 'peak', 'factory', 'jungle', 'caverns', 'marshmallow', 'bay', 'deep', 'rift', 'boss', 'bossPinch', 'victory', 'restored', 'finale'];

function exerciseEverything(a: AudioEngine): void {
  a.unlock();
  a.unlock();
  for (const s of ALL_SFX) {
    a.play(s);
    a.play(s, { pan: -1, volume: 0.5, pitch: 1.2, combo: 3 });
    a.play(s, { pan: NaN, volume: Infinity, pitch: -1, combo: 99 });
  }
  for (const m of ALL_MUSIC) {
    a.music(m);
    a.music(m, 2);
  }
  a.music(null);
  a.music(null, 0);
  a.setMusicVolume(0.5);
  a.setMusicVolume(NaN);
  a.setSfxVolume(-3);
  a.setSfxVolume(7);
  a.setMuted(true);
  a.setMuted(false);
  a.duckMusic(0.3, 0.5);
  a.duckMusic(-1);
  a.duckMusic(1, NaN);
  a.suspend();
  a.resume();
  a.suspend();
  a.unlock();
  a.resume();
}

describe('AudioEngine without Web Audio (Node)', () => {
  test('importing does not touch window or AudioContext', () => {
    expect(typeof (globalThis as { window?: unknown }).window).toBe('undefined');
    expect(typeof (globalThis as { AudioContext?: unknown }).AudioContext).toBe('undefined');
  });

  test('every method is a safe no-op', () => {
    const a = new AudioEngine();
    expect(() => exerciseEverything(a)).not.toThrow();
    expect(a.muted).toBe(false);
    a.setMuted(true);
    expect(a.muted).toBe(true);
  });

  test('a throwing AudioContext constructor is swallowed', () => {
    const g = globalThis as { AudioContext?: unknown };
    g.AudioContext = class {
      constructor() {
        throw new Error('nope');
      }
    };
    try {
      const a = new AudioEngine();
      expect(() => exerciseEverything(a)).not.toThrow();
    } finally {
      delete g.AudioContext;
    }
  });

  test('an AudioContext whose factories throw is swallowed', () => {
    const g = globalThis as { AudioContext?: unknown };
    g.AudioContext = class {
      state = 'running';
      currentTime = 0;
      sampleRate = 48000;
      createGain(): never {
        throw new Error('broken');
      }
      resume() {
        return Promise.resolve();
      }
      close() {
        return Promise.resolve();
      }
    };
    try {
      const a = new AudioEngine();
      expect(() => exerciseEverything(a)).not.toThrow();
    } finally {
      delete g.AudioContext;
    }
  });
});

// ---------------------------------------------------------------------------
// A strict fake Web Audio implementation: validates arguments like browsers do and
// fires `ended`, so scheduling and cleanup logic run for real in Node.
// ---------------------------------------------------------------------------

const finite = (...xs: number[]) => {
  for (const x of xs) if (typeof x !== 'number' || !Number.isFinite(x)) throw new TypeError(`non-finite ${x}`);
};

class FParam {
  events = 0;
  constructor(public value = 0) {}
  setValueAtTime(v: number, t: number) { finite(v, t); if (t < 0) throw new RangeError('t<0'); this.events++; return this; }
  linearRampToValueAtTime(v: number, t: number) { finite(v, t); if (t < 0) throw new RangeError('t<0'); this.events++; return this; }
  exponentialRampToValueAtTime(v: number, t: number) {
    finite(v, t);
    if (v === 0) throw new RangeError('exp ramp to 0');
    if (t < 0) throw new RangeError('t<0');
    this.events++;
    return this;
  }
  setTargetAtTime(v: number, t: number, tc: number) { finite(v, t, tc); if (t < 0 || tc < 0) throw new RangeError('bad target'); this.events++; return this; }
  setValueCurveAtTime(c: Float32Array, t: number, d: number) {
    finite(t, d);
    if (c.length < 2 || d <= 0 || t < 0) throw new RangeError('bad curve');
    for (const x of c) finite(x);
    this.events++;
    return this;
  }
  cancelScheduledValues(t: number) { finite(t); return this; }
  cancelAndHoldAtTime(t: number) { finite(t); return this; }
}

class FNode {
  outs = new Set<unknown>();
  constructor(readonly ctx: FakeCtx) { ctx.nodes++; }
  connect<T>(n: T): T {
    if (!n) throw new TypeError('connect to nothing');
    this.outs.add(n);
    return n;
  }
  disconnect() { this.outs.clear(); }
}

class FSource extends FNode {
  started = -1;
  stopped = Infinity;
  ended = false;
  private listeners: (() => void)[] = [];
  onended: (() => void) | null = null;
  constructor(ctx: FakeCtx) { super(ctx); ctx.sources.push(this); ctx.track(this); }
  start(t = 0) {
    finite(t);
    if (t < 0) throw new RangeError('start<0');
    if (this.started >= 0) throw new Error('InvalidStateError: started twice');
    this.started = t;
    this.ctx.starts.push(t);
  }
  stop(t = 0) {
    finite(t);
    if (t < 0) throw new RangeError('stop<0');
    if (this.started < 0) throw new Error('InvalidStateError: stop before start');
    this.stopped = t;
  }
  addEventListener(type: string, fn: () => void) { if (type === 'ended') this.listeners.push(fn); }
  fire() {
    if (this.ended) return;
    this.ended = true;
    for (const l of this.listeners) l();
    this.onended?.();
  }
}

class FOsc extends FSource {
  type = 'sine';
  frequency = new FParam(440);
  detune = new FParam(0);
  setPeriodicWave(_w: unknown) {}
}

class FBufSrc extends FSource {
  buffer: FBuffer | null = null;
  loop = false;
  playbackRate = new FParam(1);
  override start(t = 0, offset = 0) {
    finite(offset);
    super.start(t);
  }
}

class FBuffer {
  private data: Float32Array[];
  constructor(public numberOfChannels: number, public length: number, public sampleRate: number) {
    if (length <= 0) throw new RangeError('empty buffer');
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  get duration() { return this.length / this.sampleRate; }
  getChannelData(c: number) { return this.data[c]; }
}

class FakeCtx {
  currentTime = 0;
  sampleRate = 48000;
  state: 'running' | 'suspended' | 'closed' = 'running';
  nodes = 0;
  sources: FSource[] = [];
  starts: number[] = [];
  destination = new FNode(this);
  createGain() { return Object.assign(new FNode(this), { gain: new FParam(1) }); }
  createAnalyser() {
    return Object.assign(new FNode(this), { fftSize: 2048, getFloatTimeDomainData: (b: Float32Array) => b.fill(0.1) });
  }
  createBiquadFilter() { return Object.assign(new FNode(this), { type: 'lowpass', frequency: new FParam(350), Q: new FParam(1), gain: new FParam(0) }); }
  createStereoPanner() { return Object.assign(new FNode(this), { pan: new FParam(0) }); }
  createDelay() { return Object.assign(new FNode(this), { delayTime: new FParam(0) }); }
  createConvolver() { return Object.assign(new FNode(this), { buffer: null as FBuffer | null, normalize: true }); }
  createWaveShaper() { return Object.assign(new FNode(this), { curve: null as Float32Array | null, oversample: 'none' }); }
  createDynamicsCompressor() {
    return Object.assign(new FNode(this), { threshold: new FParam(), knee: new FParam(), ratio: new FParam(), attack: new FParam(), release: new FParam() });
  }
  createOscillator() { return new FOsc(this); }
  createBufferSource() { return new FBufSrc(this); }
  createBuffer(ch: number, len: number, sr: number) { return new FBuffer(ch, len, sr); }
  createPeriodicWave(real: Float32Array, imag: Float32Array) {
    if (real.length !== imag.length || real.length < 2) throw new Error('bad wave');
    return {};
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
  /** Advance time and fire `ended` on finished sources. */
  advance(dt: number) {
    this.currentTime += dt;
    for (const s of this.sources) {
      if (s.started < 0) continue;
      let end = s.stopped;
      if (s instanceof FBufSrc && s.buffer && !s.loop) end = Math.min(end, s.started + s.buffer.duration / Math.max(1e-3, s.playbackRate.value));
      if (end <= this.currentTime) s.fire();
    }
    this.sources = this.sources.filter((s) => !s.ended);
  }
  live() { return this.sources.filter((s) => s.started >= 0 && !s.ended).length; }
  private all: FSource[] = [];
  track(s: FSource) { this.all.push(s); }
  /** Start times of every buffer source that played `buf`. */
  kicks(buf: unknown) { return this.all.filter((s) => s instanceof FBufSrc && s.buffer === buf).map((s) => s.started); }
}

const asCtx = (c: FakeCtx) => c as unknown as BaseAudioContext;

describe('audio graph against a strict fake context', () => {
  afterEach(() => {
    vi.useRealTimers();
    delete (globalThis as { AudioContext?: unknown }).AudioContext;
  });

  test('every SFX schedules valid automation and cleans itself up', () => {
    const ctx = new FakeCtx();
    const env = createEnv(asCtx(ctx), ctx.destination as unknown as AudioNode);
    for (const s of ALL_SFX) {
      for (const combo of [1, 4]) {
        let done = false;
        const before = ctx.starts.length;
        const v = playSfx(env, s, { combo, pan: 0.4 }, ctx.currentTime + 0.01, 1, () => (done = true));
        expect(v, s).not.toBeNull();
        expect(ctx.starts.length, `${s} started sources`).toBeGreaterThan(before);
        ctx.advance(5);
        expect(done, `${s} finished`).toBe(true);
      }
    }
    expect(ctx.live()).toBe(0);
  });

  test('every song plays a full loop with grid-locked timing and no stuck voices', () => {
    for (const id of MUSIC_IDS) {
      const ctx = new FakeCtx();
      const env = createEnv(asCtx(ctx), ctx.destination as unknown as AudioNode);
      const song = getSong(id);
      const tr = new Track(env, env.bus, song);
      const t0 = 0.1;
      tr.start(t0, 0.05);
      const loop = tr.loopSeconds;
      const firstStart = ctx.starts.length;
      // Drive it like the realtime scheduler: 25 ms ticks, 120 ms lookahead, through 1.25 loops.
      while (ctx.currentTime < loop * 1.25) {
        tr.schedule(ctx.currentTime + 0.12);
        ctx.advance(0.025);
      }
      const starts = ctx.starts.slice(firstStart);
      expect(starts.length, id).toBeGreaterThan(200);
      for (const t of starts) expect(t).toBeGreaterThanOrEqual(t0 - 1e-9);
      // Drum hits are not humanized: every kick lands on the 16th grid (offbeats shifted only by swing).
      const kick = env.bank.get('kick', 0)?.buf;
      const kicks = ctx.kicks(kick);
      if (song.instNames.includes('kick')) {
        expect(kicks.length, `${id} kicks`).toBeGreaterThan(8);
        const six = 60 / song.bpm / 4;
        const swing = song.swing * six;
        for (const t of kicks) {
          const pos = (t - t0) / six;
          const err = Math.min(Math.abs(pos - Math.round(pos)), Math.abs((t - t0 - swing) / six - Math.round((t - t0 - swing) / six)));
          expect(err, `${id} kick at ${t}`).toBeLessThan(1e-6);
        }
      }
      tr.fadeOut(ctx.currentTime, 0.5);
      tr.schedule(ctx.currentTime + 10);
      ctx.advance(8);
      tr.dispose();
      expect(ctx.live(), `${id} live sources after stop`).toBe(0);
    }
  });

  test('no SFX pile-up while a resume is pending (unlock outside a gesture)', () => {
    vi.useFakeTimers();
    let ctx!: FakeCtx;
    (globalThis as { AudioContext?: unknown }).AudioContext = class extends FakeCtx {
      constructor() {
        super();
        this.state = 'suspended';
        ctx = this;
      }
      override resume() {
        return new Promise<void>(() => undefined); // never resolves, like Chrome without a gesture
      }
    };
    let now = 1000;
    const spy = vi.spyOn(performance, 'now').mockImplementation(() => now);
    try {
      const a = new AudioEngine();
      a.unlock();
      const s0 = ctx.starts.length;
      a.play('uiSelect'); // inside the grace window: allowed
      const s1 = ctx.starts.length;
      expect(s1).toBeGreaterThan(s0);
      now += 1000;
      for (let i = 0; i < 10; i++) a.play('explode');
      expect(ctx.starts.length).toBe(s1);
    } finally {
      spy.mockRestore();
    }
  });

  test('AudioEngine end-to-end: unlock, crossfade, rate limits, suspend', async () => {
    vi.useFakeTimers();
    let ctx!: FakeCtx;
    (globalThis as { AudioContext?: unknown }).AudioContext = class extends FakeCtx {
      constructor() {
        super();
        ctx = this;
      }
    };
    const a = new AudioEngine();
    a.music('title'); // before unlock: remembered
    a.unlock();
    expect(ctx).toBeDefined();
    const tick = (ms: number) => {
      for (let i = 0; i < ms / 25; i++) {
        ctx.advance(0.025);
        vi.advanceTimersByTime(25);
      }
    };
    tick(1000);
    const afterTitle = ctx.starts.length;
    expect(afterTitle).toBeGreaterThan(5);

    // Rate limit: 20 steps in the same instant produce one.
    const s0 = ctx.starts.length;
    for (let i = 0; i < 20; i++) a.play('step');
    const stepSources = ctx.starts.length - s0;
    expect(stepSources).toBeGreaterThan(0);
    expect(stepSources).toBeLessThanOrEqual(2);

    a.music('boss', 1);
    a.music('boss', 1); // no-op
    tick(3000);
    a.play('coin');
    tick(100);
    a.play('coin');
    a.setMuted(true);
    const m0 = ctx.starts.length;
    a.play('explode');
    expect(ctx.starts.length).toBe(m0);
    a.setMuted(false);

    a.suspend();
    expect(ctx.state).toBe('suspended');
    const sus = ctx.starts.length;
    a.play('jump');
    vi.advanceTimersByTime(500);
    expect(ctx.starts.length).toBe(sus);
    a.resume();
    await Promise.resolve();
    expect(ctx.state).toBe('running');
    // the output meter is wired and reports RMS of the analysed signal
    expect(a.outputLevel()).toBeCloseTo(0.1, 5);
    expect(a.debugInfo().played).toBeGreaterThan(0);
    a.music(null, 0.3);
    tick(5000);
    expect(ctx.live()).toBe(0);
  });
});

describe('song data', () => {
  test('every track exists and compile', () => {
    expect([...MUSIC_IDS].sort()).toEqual([...ALL_MUSIC].sort());
  });

  test.each(ALL_MUSIC)('%s is 16-32 bars, loops on a bar line, sane notes', (id) => {
    const s = getSong(id);
    expect(s.bars).toBeGreaterThanOrEqual(16);
    expect(s.bars).toBeLessThanOrEqual(32);
    expect(s.ticks).toBe(s.bars * TPB);
    expect(s.byTick.length).toBeLessThanOrEqual(s.ticks);
    let n = 0;
    const used = new Set<number>();
    for (const evs of s.byTick) {
      for (const e of evs ?? []) {
        n++;
        used.add(e.inst);
        expect(e.dur).toBeGreaterThan(0);
        expect(e.vel).toBeGreaterThan(0);
        expect(e.vel).toBeLessThanOrEqual(1.2);
        for (const m of e.midis) {
          expect(Number.isInteger(m)).toBe(true);
          if (m !== 0) {
            expect(m).toBeGreaterThanOrEqual(24);
            expect(m).toBeLessThanOrEqual(108);
          }
        }
      }
    }
    expect(n).toBeGreaterThan(100);
    // Every declared instrument is used somewhere.
    expect(used.size).toBe(s.insts.length);
  });
});

describe('sfx table', () => {
  test('every Sfx name has a recipe', () => {
    expect([...SFX_NAMES].sort()).toEqual([...ALL_SFX].sort());
  });
});

describe('theory', () => {
  test('notes and chords', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#5')).toBe(78);
    expect(noteToMidi('Bb3')).toBe(58);
    expect(parseChord('Fmaj7')).toMatchObject({ root: 5, iv: [0, 4, 7, 11] });
    expect(parseChord('C#m')).toMatchObject({ root: 1, iv: [0, 3, 7] });
    expect(() => parseChord('Hx')).toThrow();
  });

  test('voicings are close and move smoothly', () => {
    const c = voice(parseChord('C'), 3, 60);
    expect(c.map((m) => m % 12).sort()).toEqual([0, 4, 7]);
    const f = voice(parseChord('F'), 3, 60, c);
    const moved = f.reduce((acc, m, i) => acc + Math.abs(m - c[i]), 0);
    expect(moved).toBeLessThanOrEqual(4);
  });
});

describe('dsp', () => {
  const sr = 48000;

  function pitchOf(d: Float32Array, rate: number): number {
    // Autocorrelation peak over the steady part.
    const start = Math.floor(sr * 0.05);
    const len = Math.floor(sr * 0.2);
    let best = 0;
    let bestLag = 0;
    for (let lag = 40; lag < 1000; lag++) {
      let s = 0;
      for (let i = start; i < start + len; i++) s += d[i] * d[i + lag];
      if (s > best) {
        best = s;
        bestLag = lag;
      }
    }
    // Parabolic refinement.
    const ac = (lag: number) => {
      let s = 0;
      for (let i = start; i < start + len; i++) s += d[i] * d[i + lag];
      return s;
    };
    const y0 = ac(bestLag - 1), y1 = ac(bestLag), y2 = ac(bestLag + 1);
    const lag = bestLag + (0.5 * (y0 - y2)) / (y0 - 2 * y1 + y2);
    return (sr / lag) * rate;
  }

  test('Karplus-Strong plucks are finite, bounded and in tune', () => {
    for (const midi of [45, 57, 69, 76]) {
      const { data, rate } = renderKS(sr, mtof(midi), { t60: 1.2, bright: 0.5, pick: 0.2, damp: 0.5, len: 1 }, 1);
      let peak = 0;
      for (const x of data) {
        expect(Number.isFinite(x)).toBe(true);
        peak = Math.max(peak, Math.abs(x));
      }
      expect(peak).toBeGreaterThan(0.5);
      expect(peak).toBeLessThanOrEqual(0.9001);
      const f = pitchOf(data, rate);
      const cents = 1200 * Math.log2(f / mtof(midi));
      expect(Math.abs(cents), `midi ${midi}: ${f.toFixed(2)} Hz`).toBeLessThan(8);
    }
  });

  test('modal, drum and reverb renders are finite and not silent', () => {
    const check = (d: Float32Array) => {
      let peak = 0;
      for (const x of d) {
        expect(Number.isFinite(x)).toBe(true);
        peak = Math.max(peak, Math.abs(x));
      }
      expect(peak).toBeGreaterThan(0.1);
      expect(peak).toBeLessThanOrEqual(1);
    };
    check(renderModal(sr, 440, { partials: [[1, 1, 1], [4, 0.3, 0.3]], t60: 1, keyDecay: 0.5, hard: 0.5, click: 0.1, len: 1 }, 3));
    const drums: DrumId[] = ['kick', 'snare', 'clap', 'hat', 'ohat', 'shaker', 'tamb', 'tom', 'taiko', 'timp', 'wood', 'rim', 'clank', 'pipe', 'crash', 'snap', 'steam'];
    for (const d of drums) check(renderDrum(d, sr));
    const [l, r] = renderReverbIR(sr, 1, 0.8);
    check(l);
    check(r);
  });
});

describe('boss music phases', () => {
  test('past half health the guardian fight crossfades to a faster, fuller arrangement of the boss theme', async () => {
    const { SONGS } = await import('../../src/audio/music/tracks');
    expect(SONGS.bossPinch.bpm).toBeGreaterThan(SONGS.boss.bpm);
    // the full band from the first bar: no thin opening section
    expect(SONGS.bossPinch.order[0]).not.toBe(SONGS.boss.order[0]);
    expect(SONGS.bossPinch.order.every((s) => s in SONGS.boss.sec)).toBe(true);
  });
});
