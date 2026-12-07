import { renderReverbIR } from './dsp';

export const DEFAULT_MUSIC_VOLUME = 0.8;
export const DEFAULT_SFX_VOLUME = 0.9;

/** Internal trims so that at default slider positions SFX sit clearly above the music. */
const MUSIC_TRIM = 0.5;
const SFX_TRIM = 0.95;
const REVERB_RETURN = 0.5;

/** Perceptual slider curve. */
const curve = (v: number): number => {
  const c = Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
  return c * c;
};

export interface BusInit {
  music?: number;
  sfx?: number;
  muted?: boolean;
}

/**
 * Master bus:
 *   music dry -> vol -> duck -> autoDuck --\
 *   music wet -> vol -> duck ----------\    \
 *   sfx wet   -> vol ------------> reverb -> pre -> glue comp -> limiter -> soft clip -> mute -> out
 *   sfx dry   -> vol -------------------------/
 */
export class Bus {
  readonly musicDry: GainNode;
  readonly musicWet: GainNode;
  readonly sfxDry: GainNode;
  readonly sfxWet: GainNode;
  private readonly mVol: GainNode[];
  private readonly mDuck: GainNode[];
  private readonly mAuto: GainNode;
  private readonly sVol: GainNode[];
  private readonly master: GainNode;

  constructor(readonly ctx: BaseAudioContext, dest: AudioNode, init: BusInit = {}) {
    const g = (v = 1): GainNode => {
      const n = ctx.createGain();
      n.gain.value = v;
      return n;
    };
    this.musicDry = g();
    this.musicWet = g();
    this.sfxDry = g();
    this.sfxWet = g();
    this.mVol = [g(), g()];
    this.mDuck = [g(), g()];
    this.mAuto = g();
    this.sVol = [g(), g()];
    const pre = g(0.9);

    // Reverb (generated IR, shared by music and SFX sends).
    const verb = ctx.createConvolver();
    const [l, r] = renderReverbIR(ctx.sampleRate, 2.6, 2.3);
    const ir = ctx.createBuffer(2, l.length, ctx.sampleRate);
    ir.getChannelData(0).set(l);
    ir.getChannelData(1).set(r);
    verb.buffer = ir;
    const verbIn = g();
    const verbOut = g(REVERB_RETURN);
    // Keep low mud out of the reverb.
    const verbHp = ctx.createBiquadFilter();
    verbHp.type = 'highpass';
    verbHp.frequency.value = 220;
    verbIn.connect(verbHp).connect(verb).connect(verbOut).connect(pre);

    this.musicDry.connect(this.mVol[0]).connect(this.mDuck[0]).connect(this.mAuto).connect(pre);
    this.musicWet.connect(this.mVol[1]).connect(this.mDuck[1]).connect(verbIn);
    this.sfxDry.connect(this.sVol[0]).connect(pre);
    this.sfxWet.connect(this.sVol[1]).connect(verbIn);

    // Gentle glue compression.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 10;
    comp.ratio.value = 2.5;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;
    // Brick-ish limiter.
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -4;
    lim.knee.value = 2;
    lim.ratio.value = 20;
    lim.attack.value = 0.002;
    lim.release.value = 0.12;
    // Soft clipper as the final safety net: transparent below ~-4.4 dBFS, never exceeds 0.93.
    const clipIn = g(0.5);
    const shaper = ctx.createWaveShaper();
    shaper.curve = softClipCurve(0.6, 0.93, 2);
    shaper.oversample = '2x';
    this.master = g(1);
    pre.connect(comp).connect(lim).connect(clipIn).connect(shaper).connect(this.master).connect(dest);

    // Initial levels are set directly so nothing ramps in from unity gain.
    for (const n of this.mVol) n.gain.value = curve(init.music ?? DEFAULT_MUSIC_VOLUME) * MUSIC_TRIM;
    for (const n of this.sVol) n.gain.value = curve(init.sfx ?? DEFAULT_SFX_VOLUME) * SFX_TRIM;
    this.master.gain.value = init.muted ? 0 : 1;
  }

  private set(nodes: GainNode[], v: number, tc = 0.03): void {
    const t = this.ctx.currentTime;
    for (const n of nodes) {
      n.gain.cancelScheduledValues(t);
      n.gain.setTargetAtTime(v, t, tc);
    }
  }

  setMusicVolume(v: number): void {
    this.set(this.mVol, curve(v) * MUSIC_TRIM);
  }

  setSfxVolume(v: number): void {
    this.set(this.sVol, curve(v) * SFX_TRIM);
  }

  setMuted(m: boolean): void {
    this.set([this.master], m ? 0 : 1, 0.02);
  }

  /** User-facing duck (pause menu etc.). */
  duck(amount: number, seconds: number): void {
    const a = Math.min(1, Math.max(0, Number.isFinite(amount) ? amount : 1));
    this.set(this.mDuck, a, Math.max(0.005, seconds / 3));
  }

  /** Short automatic dip under big SFX so they read clearly. */
  autoDuck(level: number, hold: number, at?: number): void {
    const t = Math.max(this.ctx.currentTime, at ?? 0);
    const p = this.mAuto.gain;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(level, t, 0.025);
    p.setTargetAtTime(1, t + hold, 0.3);
  }
}

/** y = x below `knee`, then a tanh shoulder up to `ceil`. Domain spans +/-`range` (input pre-scaled by 1/range). */
function softClipCurve(knee: number, ceil: number, range: number): Float32Array<ArrayBuffer> {
  const n = 4097;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = ((i / (n - 1)) * 2 - 1) * range;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + (ceil - knee) * Math.tanh((a - knee) / (ceil - knee));
    c[i] = Math.sign(x) * y;
  }
  return c;
}
