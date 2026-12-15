// The melodica's ear, running on the audio thread: the microphone signal is low-passed and
// decimated to about 24 kHz, kept in a short ring (a twentieth of a second), and every 256
// samples YIN reads its pitch. Only the reading leaves this thread; the sound itself is dropped.
import { yin } from './pitch';

declare const sampleRate: number;
declare function registerProcessor(name: string, ctor: unknown): void;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}

const FRAME = 1024;
const HOP = 256;

class MelodicaEar extends AudioWorkletProcessor {
  private k = Math.max(1, Math.round(sampleRate / 24000));
  private sr = sampleRate / Math.max(1, Math.round(sampleRate / 24000));
  private ring = new Float32Array(FRAME);
  private w = 0;
  private sinceHop = 0;
  private acc = 0;
  private n = 0;
  private lp = 0;
  private frame = new Float32Array(FRAME);
  private on = true;

  constructor() {
    super();
    this.port.onmessage = (e: MessageEvent<{ on: boolean }>) => {
      this.on = !!e.data.on;
    };
  }

  process(inputs: Float32Array[][]): boolean {
    const ch = inputs[0]?.[0];
    if (!ch || !this.on) return true;
    for (let i = 0; i < ch.length; i++) {
      // a gentle low-pass, then keep every k-th sample (averaged)
      this.lp += (ch[i] - this.lp) * 0.6;
      this.acc += this.lp;
      if (++this.n < this.k) continue;
      const x = this.acc / this.n;
      this.acc = 0;
      this.n = 0;
      this.ring[this.w] = x;
      this.w = (this.w + 1) % FRAME;
      if (++this.sinceHop >= HOP) {
        this.sinceHop = 0;
        for (let j = 0; j < FRAME; j++) this.frame[j] = this.ring[(this.w + j) % FRAME];
        const fr = yin(this.frame, this.sr);
        this.port.postMessage(fr);
      }
    }
    return true;
  }
}

registerProcessor('melodica-ear', MelodicaEar);
