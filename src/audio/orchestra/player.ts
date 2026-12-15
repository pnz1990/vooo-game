// Plays the orchestral scores in the page: a worker renders each piece a block at a time, and the
// blocks are queued back to back on the audio clock. The main thread only schedules buffers.
import type { ScoreRef } from '../compose/scores';

const BLOCK = 1; // seconds per block
const AHEAD = 4; // seconds of music kept queued
const FIRST = 0.15; // the first block starts this soon after the request is answered

let worker: Worker | null = null;
let failed = false;
let nextId = 1;
const live = new Map<number, OrchestraTrack>();

/** Whether this page can run the orchestra (a module Worker); otherwise the game keeps its old tracks. */
export function orchestraAvailable(): boolean {
  return typeof Worker !== 'undefined' && !failed;
}

function getWorker(): Worker | null {
  if (worker || failed) return worker;
  try {
    worker = new Worker(new URL('./render-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ type: string; id: number; l?: Float32Array; r?: Float32Array }>) => {
      const t = live.get(e.data.id);
      if (!t) return;
      if (e.data.type === 'chunk' && e.data.l && e.data.r) t.receive(e.data.l, e.data.r);
      else if (e.data.type === 'end') t.ended();
    };
    worker.onerror = () => {
      failed = true;
    };
  } catch {
    failed = true;
    worker = null;
  }
  return worker;
}

export class OrchestraTrack {
  readonly id = nextId++;
  private out: GainNode;
  private nextT = 0;
  private pending = 0;
  private sources: AudioBufferSourceNode[] = [];
  private stopped = false;
  private finished = false;
  /** context time after which the track may be disposed */
  disposeAt = Infinity;

  constructor(
    private readonly ctx: BaseAudioContext,
    dest: AudioNode,
    ref: ScoreRef,
    private readonly level = 0.9,
  ) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(dest);
    live.set(this.id, this);
    const w = getWorker();
    w?.postMessage({ type: 'start', id: this.id, ref, sr: ctx.sampleRate });
  }

  start(t: number, fadeIn: number): void {
    const g = this.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(this.level, t + Math.max(0.02, fadeIn));
    this.request();
  }

  fadeOut(t: number, seconds: number): void {
    const g = this.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + Math.max(0.02, seconds));
    this.stopped = true;
    this.disposeAt = t + seconds + 0.1;
    worker?.postMessage({ type: 'stop', id: this.id });
  }

  /** keep the queue topped up (call often) */
  schedule(until: number): void {
    if (this.stopped || this.finished) return;
    if (this.nextT - until < AHEAD && this.pending < 2) this.request();
  }

  private request(): void {
    if (this.stopped || !worker) return;
    this.pending++;
    worker.postMessage({ type: 'more', id: this.id, frames: Math.round(this.ctx.sampleRate * BLOCK) });
  }

  receive(l: Float32Array, r: Float32Array): void {
    this.pending = Math.max(0, this.pending - 1);
    if (this.stopped) return;
    const ctx = this.ctx;
    const buf = ctx.createBuffer(2, l.length, ctx.sampleRate);
    buf.getChannelData(0).set(l);
    buf.getChannelData(1).set(r);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.out);
    // a late block (the worker fell behind) starts now rather than in the past
    const at = Math.max(this.nextT, ctx.currentTime + FIRST);
    src.start(at);
    this.nextT = at + buf.duration;
    this.sources.push(src);
    src.onended = () => {
      this.sources = this.sources.filter((s) => s !== src);
    };
    this.schedule(ctx.currentTime);
  }

  ended(): void {
    this.finished = true;
  }

  dispose(): void {
    this.stopped = true;
    live.delete(this.id);
    for (const s of this.sources)
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    this.sources = [];
    try {
      this.out.disconnect();
    } catch {
      /* ignore */
    }
  }
}
