/**
 * VOOO's Adventure audio engine. Every sound and note is synthesized at runtime with the
 * Web Audio API: no audio files, no libraries.
 *
 * Safe everywhere: nothing touches `window` or `AudioContext` at import time, and every
 * public method is a silent no-op when Web Audio is missing or refuses to start.
 */
import { DEFAULT_MUSIC_VOLUME, DEFAULT_SFX_VOLUME } from './core/bus';
import { createEnv } from './core/env';
import { isSampled, warm, type PresetName } from './core/voices';
import { Track } from './music/sequencer';
import { OrchestraTrack, orchestraAvailable } from './orchestra/player';
import type { ScoreRef } from './compose/scores';
import { getSong, type MusicId } from './music/tracks';
import { RECIPES, playSfx, type PlayOpts, type Sfx, type SfxEnv } from './sfx/sfx';

export type { MusicId } from './music/tracks';
export type { PlayOpts, Sfx } from './sfx/sfx';

type Ctor = new (opts?: AudioContextOptions) => AudioContext;

/** What a music track has to do, whichever engine plays it. */
interface Playing {
  start(t: number, fadeIn: number): void;
  fadeOut(t: number, seconds: number): void;
  schedule(until: number): void;
  dispose(): void;
  disposeAt: number;
}

/** The world each old track name belongs to (the orchestral score of that level plays). */
const WORLD_OF: Partial<Record<MusicId, number>> = { meadow: 1, ridge: 2, peak: 2, grove: 3, factory: 4, jungle: 5, caverns: 6, marshmallow: 7, bay: 8, deep: 9, rift: 10 };

function audioContextCtor(): Ctor | null {
  if (typeof globalThis === 'undefined') return null;
  const g = globalThis as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return g.AudioContext ?? g.webkitAudioContext ?? null;
}

function isHidden(): boolean {
  const d = (globalThis as { document?: { visibilityState?: string } }).document;
  return d?.visibilityState === 'hidden';
}

const LOOKAHEAD = 0.12;
const HIDDEN_LOOKAHEAD = 1.2;
const TICK_MS = 25;
const MAX_VOICES = 40;
const DEFAULT_FADE = 0.8;
/** Samples the SFX use, rendered ahead of time so the first coin does not hitch. */
const SFX_WARM: [PresetName, number][] = [
  ['glock', 79], ['glock', 84], ['glock', 86], ['glock', 88], ['glock', 91], ['glock', 92], ['glock', 93], ['glock', 95], ['glock', 96],
  ['marimba', 72], ['marimba', 76], ['marimba', 79], ['marimba', 84], ['marimba', 88], ['marimba', 91],
  ['kick', 0], ['taiko', 0], ['crash', 0], ['snare', 0], ['timp', 48], ['tom', 41], ['wood', 0], ['clank', 0],
];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private env: SfxEnv | null = null;
  private failed = false;
  private musicVol = DEFAULT_MUSIC_VOLUME;
  private sfxVol = DEFAULT_SFX_VOLUME;
  private isMuted = false;
  private duckLevel = 1;
  private appSuspended = false;
  /** performance-clock ms of the last resume request, for a short grace window. */
  private resumeAt = -Infinity;
  private timer: ReturnType<typeof setInterval> | null = null;
  private wanted: MusicId | null = null;
  private current: Playing | null = null;
  private fading: Playing[] = [];
  /** the level being played (for its guardian's battle and its victory fanfare) */
  private musicLevel = 1;
  private lastPlayed = new Map<Sfx, number>();
  private coinChain = 0;
  private voices = 0;
  private warmQueue: [PresetName, number][] = [];
  private meter: AnalyserNode | null = null;
  private meterBuf: Float32Array<ArrayBuffer> | null = null;
  /** number of sound effects actually started (diagnostics) */
  played = 0;

  constructor() {
    // Intentionally empty: the AudioContext is created lazily in unlock().
  }

  /** RMS level of the final mix right now (0 when silent or not started). */
  outputLevel(): number {
    try {
      const m = this.meter;
      if (!m) return 0;
      if (!this.meterBuf || this.meterBuf.length !== m.fftSize) this.meterBuf = new Float32Array(m.fftSize);
      m.getFloatTimeDomainData(this.meterBuf);
      let sum = 0;
      for (let i = 0; i < this.meterBuf.length; i++) sum += this.meterBuf[i] * this.meterBuf[i];
      return Math.sqrt(sum / this.meterBuf.length);
    } catch {
      return 0;
    }
  }

  debugInfo(): { state: string; music: MusicId | null; played: number; voices: number; orchestra: boolean } {
    return { state: this.ctx?.state ?? 'none', music: this.wanted, played: this.played, voices: this.voices, orchestra: this.current instanceof OrchestraTrack };
  }

  /**
   * At boot, before any gesture: make the AudioContext now. Where the browser allows autoplay the
   * title music simply starts; elsewhere the context waits suspended, but the orchestra is already
   * composing and rendering the title in its worker, so the first click sounds at once instead of
   * seconds later.
   */
  prime(): void {
    try {
      if (!this.ctx && !this.failed) this.init();
      if (this.ctx && !this.appSuspended && this.ctx.state !== 'running') this.resumeCtx();
    } catch {
      /* never throw */
    }
  }

  /** Call from the first user gesture (click/key/touch). Creates/resumes the AudioContext. Safe to call repeatedly. */
  unlock(): void {
    try {
      if (!this.ctx && !this.failed) this.init();
      const ctx = this.ctx;
      if (!ctx || this.appSuspended) return;
      if (ctx.state !== 'running') this.resumeCtx();
    } catch {
      /* never throw */
    }
  }

  play(s: Sfx, opts?: PlayOpts): void {
    try {
      const ctx = this.ctx;
      const env = this.env;
      if (!ctx || !env || this.isMuted || this.appSuspended) return;
      // While a resume is pending, allow a short grace window (the click that unlocked audio
      // should still beep), but never queue up sounds against a frozen clock.
      if (ctx.state !== 'running' && nowMs() - this.resumeAt > 300) return;
      const r = RECIPES[s];
      if (!r) return;
      const now = ctx.currentTime;
      const last = this.lastPlayed.get(s) ?? -1;
      if (r.gap && now - last < r.gap) return;
      if (this.voices >= MAX_VOICES && !r.vip) return;
      let extra = 1;
      const o: PlayOpts = { ...(opts ?? {}) };
      if (s === 'coin') {
        // Quick coin trails climb a pentatonic scale instead of stacking the same note.
        this.coinChain = now - last < 0.35 ? Math.min(this.coinChain + 1, 5) : 0;
        extra = Math.pow(2, [0, 2, 4, 7, 9, 12][this.coinChain] / 12);
        if (this.coinChain > 0) o.volume = (o.volume ?? 1) * 0.85;
      }
      this.lastPlayed.set(s, now);
      this.voices++;
      this.played++;
      const v = playSfx(env, s, o, now + 0.005, extra, () => {
        this.voices = Math.max(0, this.voices - 1);
      });
      if (!v) this.voices = Math.max(0, this.voices - 1);
      if (r.duck) env.bus.autoDuck(r.duck[0], r.duck[1]);
    } catch {
      /* never throw */
    }
  }

  /** Crossfade to a music track (null = stop). Same id again = no-op. */
  music(id: MusicId | null, fadeSeconds?: number): void {
    try {
      if (id === this.wanted) return;
      this.wanted = id;
      if (this.env) this.switchTo(id, fadeSeconds);
    } catch {
      /* never throw */
    }
  }

  // ------------------------------------------------------------------ the melodica

  private reedWave: PeriodicWave | null = null;
  private reeds = new Map<number, { osc: OscillatorNode[]; g: GainNode; out: AudioNode[] }>();
  private reedId = 0;

  /** The melodica's free-reed tone: strong odd and even partials, a nasal bump near 1.4 kHz. */
  private reed(): PeriodicWave | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (!this.reedWave) {
      const n = 40;
      const re = new Float32Array(n);
      const im = new Float32Array(n);
      for (let k = 1; k < n; k++) im[k] = Math.pow(10, (-6 * Math.log2(k)) / 20) * (k === 1 ? 0.8 : 1);
      this.reedWave = ctx.createPeriodicWave(re, im);
    }
    return this.reedWave;
  }

  /** Start a melodica note now (returns a handle for melodicaOff), or schedule one at `at` for `dur`. */
  /**
   * Pip's voice: a tiny Echo of the First Song. A soft whistle (a sine with a breath of its octave)
   * with a quick vibrato, high and quiet, so it sits above the melodica without covering it.
   */
  pip(midi: number, dur = 0.25, at?: number, vel = 0.6): void {
    this.voiceNote(midi, dur, at, vel, 'pip');
  }

  /** The Hush's voice: hollow and far away (two soft sines an octave apart, slow to swell, mostly reverb). */
  hush(midi: number, dur = 0.6, at?: number, vel = 0.6): void {
    this.voiceNote(midi, dur, at, vel, 'hush');
  }

  private voiceNote(midi: number, dur: number, at: number | undefined, vel: number, kind: 'pip' | 'hush'): void {
    try {
      const ctx = this.ctx;
      const env = this.env;
      if (!ctx || !env || this.isMuted) return;
      const t = Math.max(ctx.currentTime, at ?? ctx.currentTime);
      const f = 440 * Math.pow(2, (midi - 69) / 12);
      const g = ctx.createGain();
      const pip = kind === 'pip';
      const peak = (pip ? 0.055 : 0.07) * (0.4 + vel * 0.6);
      const att = pip ? 0.02 : 0.28;
      const rel = pip ? 0.12 : 0.9;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + att);
      g.gain.setValueAtTime(peak, t + Math.max(att, dur));
      g.gain.linearRampToValueAtTime(0, t + Math.max(att, dur) + rel);
      const end = t + Math.max(att, dur) + rel + 0.05;
      const parts: [number, number][] = pip ? [[1, 1], [2, 0.18]] : [[1, 1], [0.5, 0.7]];
      const vib = ctx.createOscillator();
      vib.frequency.value = pip ? 6.5 : 0.7;
      const vibG = ctx.createGain();
      vibG.gain.value = pip ? 14 : 9;
      vib.connect(vibG);
      vib.start(t);
      vib.stop(end);
      for (const [mul, lv] of parts) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f * mul;
        vibG.connect(o.detune);
        const og = ctx.createGain();
        og.gain.value = lv;
        o.connect(og).connect(g);
        o.start(t);
        o.stop(end);
      }
      const dry = ctx.createGain();
      dry.gain.value = pip ? 0.8 : 0.25;
      const wet = ctx.createGain();
      wet.gain.value = pip ? 0.35 : 1;
      g.connect(dry).connect(env.bus.sfxDry);
      g.connect(wet).connect(env.bus.sfxWet);
    } catch {
      /* never throw */
    }
  }

  melodicaOn(midi: number, vel = 0.8, at?: number, dur?: number): number {
    try {
      const ctx = this.ctx;
      const env = this.env;
      const wave = this.reed();
      if (!ctx || !env || !wave || this.isMuted) return -1;
      const t = Math.max(ctx.currentTime, at ?? ctx.currentTime);
      const f = 440 * Math.pow(2, (midi - 69) / 12);
      const g = ctx.createGain();
      g.gain.value = 0;
      const peak = 0.16 * (0.5 + vel * 0.5);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak * 1.15, t + 0.025);
      g.gain.linearRampToValueAtTime(peak, t + 0.09);
      const body = ctx.createBiquadFilter();
      body.type = 'peaking';
      body.frequency.value = 1400;
      body.Q.value = 1.6;
      body.gain.value = 6;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 5200;
      // two reeds a hair apart: the slight beating a real reed plate has
      const osc = [0, 3].map((cents) => {
        const o = ctx.createOscillator();
        o.setPeriodicWave(wave);
        o.frequency.value = f;
        o.detune.value = cents;
        o.connect(g);
        o.start(t);
        return o;
      });
      g.connect(body).connect(lp);
      lp.connect(env.bus.sfxDry);
      const wet = ctx.createGain();
      wet.gain.value = 0.25;
      lp.connect(wet).connect(env.bus.sfxWet);
      const id = ++this.reedId;
      this.reeds.set(id, { osc, g, out: [body, lp, wet] });
      if (dur !== undefined) this.melodicaOff(id, t + dur);
      return id;
    } catch {
      return -1;
    }
  }

  /** Release a melodica note (now, or at a context time). */
  melodicaOff(id: number, at?: number): void {
    try {
      const v = this.reeds.get(id);
      const ctx = this.ctx;
      if (!v || !ctx) return;
      this.reeds.delete(id);
      const t = Math.max(ctx.currentTime, at ?? ctx.currentTime);
      v.g.gain.cancelScheduledValues(t);
      v.g.gain.setValueAtTime(v.g.gain.value, t);
      v.g.gain.setTargetAtTime(0, t, 0.025);
      for (const o of v.osc) o.stop(t + 0.2);
      v.osc[0].onended = () => {
        for (const n of [v.g, ...v.out])
          try {
            n.disconnect();
          } catch {
            /* ignore */
          }
      };
    } catch {
      /* never throw */
    }
  }

  /** The audio clock (for scheduling demonstrations), or 0 before audio starts. */
  get now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** The AudioContext, for the microphone (null before the first gesture). */
  get context(): AudioContext | null {
    return this.ctx;
  }

  /** Which level is being played: the boss and victory music are that world's own. */
  setMusicLevel(level: number): void {
    if (Number.isFinite(level) && level >= 1) this.musicLevel = Math.floor(level);
  }

  setMusicVolume(v: number): void {
    try {
      this.musicVol = clamp01(v, DEFAULT_MUSIC_VOLUME);
      this.env?.bus.setMusicVolume(this.musicVol);
    } catch {
      /* never throw */
    }
  }

  setSfxVolume(v: number): void {
    try {
      this.sfxVol = clamp01(v, DEFAULT_SFX_VOLUME);
      this.env?.bus.setSfxVolume(this.sfxVol);
    } catch {
      /* never throw */
    }
  }

  setMuted(m: boolean): void {
    try {
      this.isMuted = !!m;
      this.env?.bus.setMuted(this.isMuted);
    } catch {
      /* never throw */
    }
  }

  get muted(): boolean {
    return this.isMuted;
  }

  /** Temporarily lower music (pause menu, level complete). amount 0..1, 0 = silent, 1 = full. */
  duckMusic(amount: number, seconds = 0.25): void {
    try {
      this.duckLevel = clamp01(amount, 1);
      this.env?.bus.duck(this.duckLevel, Number.isFinite(seconds) ? Math.max(0, seconds) : 0.25);
    } catch {
      /* never throw */
    }
  }

  /** Pause all audio (tab hidden). */
  suspend(): void {
    try {
      this.appSuspended = true;
      this.stopTimer();
      const ctx = this.ctx;
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => undefined);
    } catch {
      /* never throw */
    }
  }

  /** Resume after suspend(). */
  resume(): void {
    try {
      this.appSuspended = false;
      if (!this.ctx) return;
      this.resumeCtx();
      this.startTimer();
    } catch {
      /* never throw */
    }
  }

  // -------------------------------------------------------------------------

  private init(): void {
    const C = audioContextCtor();
    if (!C) {
      this.failed = true;
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = new C({ latencyHint: 'interactive' });
    } catch {
      try {
        ctx = new C();
      } catch {
        this.failed = true;
        return;
      }
    }
    try {
      // everything goes through one output node so a meter can watch the real signal
      // (the meter is optional: if a context cannot make an analyser, audio still plays)
      let dest: AudioNode = ctx.destination;
      try {
        const out = ctx.createGain();
        const meter = ctx.createAnalyser();
        meter.fftSize = 2048;
        out.connect(ctx.destination);
        out.connect(meter);
        this.meter = meter;
        dest = out;
      } catch {
        this.meter = null;
      }
      this.env = createEnv(ctx, dest, { music: this.musicVol, sfx: this.sfxVol, muted: this.isMuted });
    } catch {
      this.failed = true;
      try {
        void ctx.close();
      } catch {
        /* ignore */
      }
      return;
    }
    this.ctx = ctx;
    if (this.duckLevel !== 1) this.env.bus.duck(this.duckLevel, 0);
    // iOS: a silent buffer started inside the gesture fully unlocks output.
    try {
      const b = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      /* ignore */
    }
    this.queueWarm(SFX_WARM);
    if (this.wanted) this.switchTo(this.wanted, 0.05);
    if (this.appSuspended) ctx.suspend().catch(() => undefined);
    else this.startTimer();
  }

  private resumeCtx(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
    this.resumeAt = nowMs();
    ctx.resume().catch(() => undefined);
  }

  private switchTo(id: MusicId | null, fadeSeconds?: number): void {
    const env = this.env;
    const ctx = this.ctx ?? env?.ctx;
    if (!env || !ctx) return;
    const now = ctx.currentTime;
    const fade = fadeSeconds !== undefined && Number.isFinite(fadeSeconds) ? Math.max(0, fadeSeconds) : DEFAULT_FADE;
    const hadTrack = !!this.current;
    if (this.current) {
      this.current.fadeOut(now, fade);
      this.fading.push(this.current);
      this.current = null;
    }
    if (!id) return;
    // Crossfade when replacing a track; from silence, come in quickly unless asked otherwise.
    const fadeIn = hadTrack || fadeSeconds !== undefined ? fade : 0.05;
    let track: Playing;
    if (orchestraAvailable()) {
      track = new OrchestraTrack(ctx, env.bus.musicDry, this.scoreRef(id));
    } else {
      const song = getSong(id);
      const queue: [PresetName, number][] = [];
      for (const [p, set] of song.notes) for (const m of set) queue.push([p, m]);
      this.queueWarm(queue);
      track = new Track(env, env.bus, song);
    }
    track.start(now + 0.06, fadeIn);
    this.current = track;
    track.schedule(now + LOOKAHEAD);
  }

  private scoreRef(id: MusicId): ScoreRef {
    if (id === 'title') return { kind: 'title' };
    if (id === 'boss' || id === 'bossPinch') return { kind: 'boss', level: this.musicLevel, pinch: id === 'bossPinch' };
    if (id === 'victory') return { kind: 'victory', level: this.musicLevel };
    if (id === 'restored') return { kind: 'restored', level: this.musicLevel };
    if (id === 'finale') return { kind: 'finale' };
    return { kind: 'level', level: WORLD_OF[id] ?? this.musicLevel };
  }

  private queueWarm(list: [PresetName, number][]): void {
    for (const item of list) if (isSampled(item[0])) this.warmQueue.push(item);
  }

  /** Render a few sample buffers per tick so warming never causes a long frame. */
  private warmSome(): void {
    const env = this.env;
    if (!env || !this.warmQueue.length) return;
    const t0 = nowMs();
    while (this.warmQueue.length) {
      const [p, m] = this.warmQueue.shift()!;
      warm(env, p, m);
      if (nowMs() - t0 > 4) break;
    }
  }

  private startTimer(): void {
    if (this.timer !== null || !this.ctx) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  private stopTimer(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    try {
      const ctx = this.ctx;
      if (!ctx) return;
      const until = ctx.currentTime + (isHidden() ? HIDDEN_LOOKAHEAD : LOOKAHEAD);
      this.current?.schedule(until);
      for (const t of this.fading) t.schedule(until);
      if (this.fading.length) {
        const now = ctx.currentTime;
        this.fading = this.fading.filter((t) => {
          if (now < t.disposeAt) return true;
          t.dispose();
          return false;
        });
      }
      this.warmSome();
    } catch {
      /* never throw from the timer */
    }
  }
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function clamp01(v: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(1, Math.max(0, v));
}
