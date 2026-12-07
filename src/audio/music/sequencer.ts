import type { Bus } from '../core/bus';
import { playNote, type Env, type Handle } from '../core/voices';
import { TPB, type Compiled, type Ev } from './song';

interface Strip {
  input: GainNode;
  nodes: AudioNode[];
  active: Handle[];
}

/**
 * One playing instance of a song. Owns its channel strips, echo and crossfade gains.
 * Call schedule(until) regularly (or once, for offline renders).
 */
export class Track {
  private readonly dry: GainNode;
  private readonly wet: GainNode;
  private readonly strips: Strip[];
  private readonly extra: AudioNode[] = [];
  private readonly tickDur: number;
  private tick = 0;
  private next = 0;
  private stopAt = Infinity;
  /** Context time after which the track can be disposed. */
  disposeAt = Infinity;
  private disposed = false;

  constructor(private readonly env: Env, bus: Bus, readonly song: Compiled) {
    const ctx = env.ctx;
    this.tickDur = 60 / song.bpm / (TPB / 4);
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.dry.gain.value = 0;
    this.wet.gain.value = 0;
    this.dry.connect(bus.musicDry);
    this.wet.connect(bus.musicWet);

    let echoIn: GainNode | null = null;
    if (song.echo) {
      echoIn = ctx.createGain();
      const dl = ctx.createDelay(2);
      dl.delayTime.value = Math.min(1.9, (60 / song.bpm) * song.echo.beats);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = song.echo.lp ?? 2600;
      const fb = ctx.createGain();
      fb.gain.value = song.echo.fb;
      const out = ctx.createGain();
      out.gain.value = 0.7;
      echoIn.connect(dl).connect(lp).connect(fb).connect(dl);
      lp.connect(out);
      out.connect(this.dry);
      const ow = ctx.createGain();
      ow.gain.value = 0.4;
      out.connect(ow).connect(this.wet);
      this.extra.push(echoIn, dl, lp, fb, out, ow);
    }

    const hasPan = typeof (ctx as BaseAudioContext & { createStereoPanner?: unknown }).createStereoPanner === 'function';
    this.strips = song.insts.map((d) => {
      const input = ctx.createGain();
      input.gain.value = d.lv * song.gain;
      const nodes: AudioNode[] = [input];
      let tail: AudioNode = input;
      if (d.pan && hasPan) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, d.pan));
        input.connect(p);
        nodes.push(p);
        tail = p;
      }
      tail.connect(this.dry);
      if (d.rev) {
        const r = ctx.createGain();
        r.gain.value = d.rev;
        tail.connect(r).connect(this.wet);
        nodes.push(r);
      }
      if (d.echo && echoIn) {
        const e = ctx.createGain();
        e.gain.value = d.echo;
        tail.connect(e).connect(echoIn);
        nodes.push(e);
      }
      return { input, nodes, active: [] };
    });
  }

  /** Loop length in seconds. */
  get loopSeconds(): number {
    return this.song.ticks * this.tickDur;
  }

  start(t: number, fadeIn: number): void {
    this.next = t;
    this.tick = 0;
    for (const g of [this.dry.gain, this.wet.gain]) {
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(1, t + Math.max(0.01, fadeIn));
    }
  }

  fadeOut(t: number, seconds: number): void {
    const s = Math.max(0.02, seconds);
    for (const g of [this.dry.gain, this.wet.gain]) {
      const anyG = g as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam };
      if (typeof anyG.cancelAndHoldAtTime === 'function') anyG.cancelAndHoldAtTime(t);
      else {
        g.cancelScheduledValues(t);
        g.setValueAtTime(g.value, t);
      }
      g.linearRampToValueAtTime(0, t + s);
    }
    this.stopAt = t + s;
    this.disposeAt = t + s + 3;
  }

  schedule(until: number): void {
    if (this.disposed) return;
    const now = this.env.ctx.currentTime;
    if (this.next < now - 0.05) {
      // The main thread stalled: skip the missed slots instead of firing them all at once.
      const behind = Math.ceil((now - this.next) / this.tickDur);
      this.tick = (this.tick + behind) % this.song.ticks;
      this.next += behind * this.tickDur;
    }
    const swing = this.song.swing * (TPB / 16) * this.tickDur;
    while (this.next < until && this.next < this.stopAt) {
      const evs = this.song.byTick[this.tick];
      if (evs) {
        const t = this.next + (this.tick % 6 === 3 ? swing : 0);
        for (const ev of evs) this.play(ev, t);
      }
      this.tick++;
      if (this.tick >= this.song.ticks) this.tick = 0;
      this.next += this.tickDur;
    }
  }

  private play(ev: Ev, t0: number): void {
    const inst = this.song.insts[ev.inst];
    const strip = this.strips[ev.inst];
    const hum = (inst.hum ?? 0) / 1000;
    const t = t0 + (hum ? Math.random() * hum : 0);
    if (inst.choke && strip.active.length) {
      for (const h of strip.active) h.stop(t);
      strip.active.length = 0;
    } else if (strip.active.length > 24) strip.active.splice(0, strip.active.length - 24);
    const dur = ev.dur * this.tickDur;
    const vel = ev.vel * (0.94 + Math.random() * 0.12);
    const n = ev.midis.length;
    if (n > 1 && inst.strum) {
      const down = ev.tick % 12 < 6;
      const order = down ? [...ev.midis].sort((a, b) => a - b) : [...ev.midis].sort((a, b) => b - a);
      const gap = down ? 0.012 : 0.008;
      order.forEach((m, k) => {
        const h = playNote(this.env, inst.p, m, t + k * gap, dur, vel * (down ? 1 : 0.78) * (1 - k * 0.04), strip.input);
        if (h && inst.choke) strip.active.push(h);
      });
      return;
    }
    const scale = n > 1 ? 1 / Math.sqrt(n) : 1;
    for (const m of ev.midis) {
      const h = playNote(this.env, inst.p, m, t, dur, vel * scale, strip.input);
      if (h && inst.choke) strip.active.push(h);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const s of this.strips) for (const n of s.nodes) n.disconnect();
    for (const n of this.extra) n.disconnect();
    this.dry.disconnect();
    this.wet.disconnect();
  }
}
