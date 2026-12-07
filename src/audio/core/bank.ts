import { DRUM_BASE, mtof, renderDrum, renderKS, renderModal, type DrumId, type KSOpts, type ModalOpts } from './dsp';

export type KsId = 'uke' | 'koto' | 'harp' | 'gtr' | 'clav' | 'kbass';
export type ModalId = 'marimba' | 'xylo' | 'glock' | 'kalimba';
export type SampleId = KsId | ModalId | DrumId;

/** Plucked strings (Karplus-Strong). */
const KS: Record<KsId, KSOpts> = {
  uke: { t60: 1.1, bright: 0.5, pick: 0.2, damp: 0.5, len: 1.3, body: [[280, 1.5, 4], [1200, 1.8, 3]], lp: 6500, hp: 120 },
  koto: { t60: 2.0, bright: 0.85, pick: 0.11, damp: 0.42, len: 1.9, body: [[620, 1.2, 3], [2300, 2, 2]], lp: 8000, hp: 150 },
  harp: { t60: 2.4, bright: 0.38, pick: 0.3, damp: 0.5, len: 2.0, body: [[220, 1, 3]], lp: 5200, hp: 80 },
  gtr: { t60: 1.3, bright: 0.7, pick: 0.15, damp: 0.47, len: 1.3, body: [[240, 1.2, 3], [2500, 1.5, 2]], lp: 7000, hp: 110 },
  clav: { t60: 0.42, bright: 0.95, pick: 0.07, damp: 0.4, len: 0.45, body: [[1500, 1.5, 4]], hp: 230, lp: 9000 },
  kbass: { t60: 1.3, bright: 0.28, pick: 0.25, damp: 0.5, len: 1.2, body: [[95, 1, 3]], lp: 1700, hp: 35 },
};

/** Struck bars (modal synthesis). */
const MODAL: Record<ModalId, ModalOpts> = {
  marimba: { partials: [[1, 1, 1], [3.99, 0.3, 0.22], [9.9, 0.08, 0.08]], t60: 1.3, keyDecay: 0.8, hard: 0.45, click: 0.1, len: 1.6 },
  xylo: { partials: [[1, 1, 1], [3.0, 0.35, 0.3], [6.1, 0.12, 0.15]], t60: 0.6, keyDecay: 0.6, hard: 0.75, click: 0.18, len: 0.8 },
  glock: { partials: [[1, 1, 1], [2.756, 0.35, 0.5], [5.404, 0.18, 0.3], [8.933, 0.08, 0.2]], t60: 2.0, keyDecay: 0.4, hard: 0.85, click: 0.06, len: 1.8 },
  kalimba: { partials: [[1, 1, 1], [5.95, 0.14, 0.2], [16.7, 0.05, 0.08]], t60: 1.3, keyDecay: 0.5, hard: 0.6, click: 0.12, len: 1.4 },
};

const own = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const isKs = (id: SampleId): id is KsId => own(KS, id);
const isModal = (id: SampleId): id is ModalId => own(MODAL, id);

export interface SampleHit {
  buf: AudioBuffer;
  /** Playback rate that lands the buffer on the requested pitch. */
  rate: number;
}

const MAX_SAMPLES = 7_000_000; // ~28 MB of float32 across all cached buffers.

/** Lazily renders and caches sample buffers for one AudioContext. */
export class Bank {
  private cache = new Map<string, SampleHit>();
  private total = 0;

  constructor(private readonly ctx: BaseAudioContext) {}

  has(id: SampleId, midi: number): boolean {
    return this.cache.has(this.key(id, midi));
  }

  private key(id: SampleId, midi: number): string {
    return isKs(id) || isModal(id) ? `${id}:${Math.round(midi)}` : id;
  }

  get(id: SampleId, midi: number): SampleHit | null {
    const k = this.key(id, midi);
    let hit = this.cache.get(k);
    if (hit) {
      // LRU touch.
      this.cache.delete(k);
      this.cache.set(k, hit);
    } else {
      hit = this.render(id, Math.round(midi)) ?? undefined;
      if (!hit) return null;
      this.cache.set(k, hit);
      this.total += hit.buf.length;
      while (this.total > MAX_SAMPLES && this.cache.size > 1) {
        const [oldK, old] = this.cache.entries().next().value as [string, SampleHit];
        this.cache.delete(oldK);
        this.total -= old.buf.length;
      }
    }
    const base = isKs(id) || isModal(id) ? undefined : DRUM_BASE[id];
    if (base !== undefined && midi > 0) return { buf: hit.buf, rate: hit.rate * Math.pow(2, (midi - base) / 12) };
    return hit;
  }

  private render(id: SampleId, midi: number): SampleHit | null {
    const sr = this.ctx.sampleRate;
    let data: Float32Array;
    let rate = 1;
    if (isKs(id)) {
      const r = renderKS(sr, mtof(midi), KS[id], midi * 131 + id.length);
      data = r.data;
      rate = r.rate;
    } else if (isModal(id)) {
      data = renderModal(sr, mtof(midi), MODAL[id], midi * 17 + 5);
    } else {
      data = renderDrum(id, sr);
    }
    const buf = this.ctx.createBuffer(1, data.length, sr);
    buf.getChannelData(0).set(data);
    return { buf, rate };
  }
}
