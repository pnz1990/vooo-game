/**
 * Offline render helpers for verification (tests / tooling only).
 * Nothing in the game imports this file, so it never ships in the production bundle.
 * Requires OfflineAudioContext (a browser).
 */
import { createEnv } from './core/env';
import { Track } from './music/sequencer';
import type { Compiled } from './music/song';
import { getSong, MUSIC_IDS, type MusicId } from './music/tracks';
import { playSfx, RECIPES, SFX_NAMES, type PlayOpts, type Sfx } from './sfx/sfx';

export { MUSIC_IDS, SFX_NAMES };

export interface RenderStats {
  name: string;
  seconds: number;
  /** Max absolute sample, linear. */
  peak: number;
  peakDb: number;
  /** RMS over the whole render. */
  rmsDb: number;
  /** RMS over the audible span (first to last sample above -50 dBFS). */
  activeRmsDb: number;
  /** Audible span in seconds. */
  activeSeconds: number;
  /** Samples at or above 0.999. */
  clipped: number;
  nonFinite: number;
  renderMs: number;
}

const db = (x: number): number => (x > 0 ? 20 * Math.log10(x) : -Infinity);

function stats(name: string, buf: AudioBuffer, renderMs: number): RenderStats {
  let peak = 0;
  let sum = 0;
  let clipped = 0;
  let nonFinite = 0;
  const n = buf.length;
  const thr = Math.pow(10, -50 / 20);
  let first = n;
  let last = -1;
  const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  for (const d of chans) {
    for (let i = 0; i < n; i++) {
      const x = d[i];
      if (!Number.isFinite(x)) {
        nonFinite++;
        continue;
      }
      const a = Math.abs(x);
      if (a > peak) peak = a;
      if (a >= 0.999) clipped++;
      if (a > thr) {
        if (i < first) first = i;
        if (i > last) last = i;
      }
      sum += x * x;
    }
  }
  const total = n * chans.length;
  let activeSum = 0;
  let activeN = 0;
  if (last >= first) {
    for (const d of chans) for (let i = first; i <= last; i++) {
      const x = d[i];
      if (Number.isFinite(x)) activeSum += x * x;
      activeN++;
    }
  }
  return {
    name,
    seconds: n / buf.sampleRate,
    peak,
    peakDb: db(peak),
    rmsDb: db(Math.sqrt(sum / Math.max(1, total))),
    activeRmsDb: db(Math.sqrt(activeSum / Math.max(1, activeN))),
    activeSeconds: last >= first ? (last - first) / buf.sampleRate : 0,
    clipped,
    nonFinite,
    renderMs,
  };
}

function offline(seconds: number, sr: number): OfflineAudioContext {
  return new OfflineAudioContext(2, Math.ceil(seconds * sr), sr);
}

async function finish(name: string, ctx: OfflineAudioContext): Promise<RenderStats> {
  const t0 = performance.now();
  const buf = await ctx.startRendering();
  return stats(name, buf, performance.now() - t0);
}

/**
 * Chromium's DynamicsCompressor starts in a ducked state and settles after ~0.5 s, so renders
 * start after this pre-roll to measure what the game actually hears.
 */
const PREROLL = 0.6;

/** Render one SFX through the full master chain at default volumes. */
export async function renderSfx(name: Sfx, opts: PlayOpts = {}, seconds = 3.5, sr = 48000): Promise<RenderStats> {
  const ctx = offline(seconds + PREROLL, sr);
  const env = createEnv(ctx, ctx.destination);
  playSfx(env, name, opts, PREROLL);
  return finish(name + (opts.combo ? `#${opts.combo}` : ''), ctx);
}

function soloed(c: Compiled, solo?: string[]): Compiled {
  if (!solo) return c;
  const keep = new Set(solo.map((s) => c.instNames.indexOf(s)));
  return { ...c, byTick: c.byTick.map((evs) => evs?.filter((e) => keep.has(e.inst))) };
}

/** Render `seconds` of a track (default: one full loop plus two seconds to hear the wrap). */
export async function renderMusic(id: MusicId, seconds?: number, sr = 48000, solo?: string[]): Promise<RenderStats & { loopSeconds: number; bars: number }> {
  const song = soloed(getSong(id), solo);
  const loopSeconds = (song.ticks / (48 / 4)) * (60 / song.bpm);
  const len = seconds ?? loopSeconds + 2;
  const ctx = offline(len, sr);
  const env = createEnv(ctx, ctx.destination);
  const tr = new Track(env, env.bus, song);
  tr.start(0.02, 0.01);
  tr.schedule(len);
  const s = await finish(id + (solo ? `[${solo.join(',')}]` : ''), ctx);
  return { ...s, loopSeconds, bars: song.bars };
}

/** Per-instrument RMS for mix balancing. */
export async function renderStems(id: MusicId, seconds = 20, sr = 24000): Promise<RenderStats[]> {
  const out: RenderStats[] = [];
  for (const name of getSong(id).instNames) out.push(await renderMusic(id, seconds, sr, [name]));
  return out;
}

/** Music plus a burst of SFX on top, to check headroom and that SFX read over the music. */
export async function renderMix(id: MusicId, hits: [Sfx, number, PlayOpts?][], seconds = 6, sr = 48000): Promise<RenderStats> {
  const ctx = offline(seconds + PREROLL, sr);
  const env = createEnv(ctx, ctx.destination);
  const tr = new Track(env, env.bus, getSong(id));
  tr.start(0.02, 0.01);
  tr.schedule(seconds + PREROLL);
  for (const [s, t, o] of hits) {
    playSfx(env, s, o ?? {}, t + PREROLL);
    const d = RECIPES[s].duck;
    if (d) env.bus.autoDuck(d[0], d[1], t + PREROLL);
  }
  return finish(`${id}+sfx`, ctx);
}
