import type { SfxEnv } from '../sfx/sfx';
import { Bank } from './bank';
import { Bus, type BusInit } from './bus';
import { rng } from './dsp';
import { makeWaves } from './voices';

function noiseBuffer(ctx: BaseAudioContext, seconds: number, pink: boolean, seed: number): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = new Float32Array(n);
  const r = rng(seed);
  // Paul Kellet's economy pink filter.
  let b0 = 0, b1 = 0, b2 = 0;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    if (pink) {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = b0 + b1 + b2 + w * 0.1848;
    } else d[i] = w;
    peak = Math.max(peak, Math.abs(d[i]));
  }
  for (let i = 0; i < n; i++) d[i] /= peak;
  buf.getChannelData(0).set(d);
  return buf;
}

/** Builds the full graph (bus, reverb, sample bank, waves, noise) on any BaseAudioContext. */
export function createEnv(ctx: BaseAudioContext, dest: AudioNode, init: BusInit = {}): SfxEnv {
  return {
    ctx,
    bus: new Bus(ctx, dest, init),
    bank: new Bank(ctx),
    noise: noiseBuffer(ctx, 2, false, 4242),
    pink: noiseBuffer(ctx, 2, true, 777),
    waves: makeWaves(ctx),
  };
}
