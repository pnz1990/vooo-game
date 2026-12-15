// Pitch detection for a real melodica played into the microphone. Pure functions and small state
// machines, so the same code runs inside the AudioWorklet (off the main thread) and in tests.
//
//  - yin(): the YIN estimator (de Cheveigné and Kawahara): the cumulative mean normalised
//    difference function, an absolute threshold, then parabolic interpolation for sub-sample
//    accuracy. A free reed is rich in harmonics, which is exactly where autocorrelation picks the
//    wrong octave and YIN does not.
//  - NoteTracker: turns a stream of pitch frames into note-on and note-off events: a note must
//    hold steady (within the tolerance, for a few frames) before it counts, a silence or a change
//    ends it, and a repeated note is told apart by the dip in loudness between the two breaths.
//  - Calibration: the room's noise floor (listened to in silence) and the instrument's tuning
//    (a reference note), so a quiet room, a noisy room and a slightly flat melodica all work.
// Nothing here keeps audio: every frame is analysed and dropped.

export interface PitchFrame {
  /** fundamental in Hz, or 0 when nothing pitched is heard */
  f0: number;
  /** 0..1, how clearly periodic the frame is (1 - the YIN dip) */
  clarity: number;
  /** loudness (RMS) of the frame */
  rms: number;
}

export function rms(buf: Float32Array): number {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / Math.max(1, buf.length));
}

/**
 * YIN on one frame. `lo` and `hi` bound the search (Hz). The frame must be at least twice the
 * longest period searched.
 */
export function yin(buf: Float32Array, sr: number, lo = 140, hi = 1400, threshold = 0.15): PitchFrame {
  const level = rms(buf);
  const maxTau = Math.min(Math.floor(sr / lo), Math.floor(buf.length / 2));
  const minTau = Math.max(2, Math.floor(sr / hi));
  const W = buf.length - maxTau;
  if (W < 16 || maxTau <= minTau) return { f0: 0, clarity: 0, rms: level };
  const d = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const x = buf[i] - buf[i + tau];
      s += x * x;
    }
    d[tau] = s;
  }
  // cumulative mean normalised difference
  const c = new Float32Array(maxTau + 1);
  c[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    run += d[tau];
    c[tau] = run > 0 ? (d[tau] * tau) / run : 1;
  }
  // the first dip under the threshold (then down to its bottom); else the global minimum
  let best = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (c[tau] < threshold) {
      while (tau + 1 <= maxTau && c[tau + 1] < c[tau]) tau++;
      best = tau;
      break;
    }
  }
  if (best < 0) {
    let m = Infinity;
    for (let tau = minTau; tau <= maxTau; tau++)
      if (c[tau] < m) {
        m = c[tau];
        best = tau;
      }
    if (m > 0.35) return { f0: 0, clarity: Math.max(0, 1 - m), rms: level };
  }
  // parabolic interpolation around the dip
  let t = best;
  if (best > 1 && best < maxTau) {
    const a = c[best - 1];
    const b = c[best];
    const e = c[best + 1];
    const den = a + e - 2 * b;
    if (den !== 0) t = best + (0.5 * (a - e)) / den;
  }
  return { f0: sr / t, clarity: Math.max(0, Math.min(1, 1 - c[best])), rms: level };
}

export const hzToMidi = (f: number) => 69 + 12 * Math.log2(f / 440);

export interface TrackerOptions {
  /** how far off a note may be and still count, in cents */
  tolerance: number;
  /** how long a note must hold steady before it counts (seconds) */
  stable: number;
  /** loudness below which the frame is silence */
  gate: number;
  /** the instrument's tuning, in cents (a flat melodica is negative) */
  tuning: number;
  /** lowest and highest notes accepted (MIDI) */
  lo: number;
  hi: number;
  /** clarity a frame needs to count as pitched */
  clarity: number;
}

export const DEFAULT_TRACKER: TrackerOptions = { tolerance: 45, stable: 0.07, gate: 0.01, tuning: 0, lo: 53, hi: 84, clarity: 0.7 };

export type NoteEvent = { t: 'on'; midi: number; cents: number; at: number } | { t: 'off'; midi: number; at: number };

/** Pitch frames in, note-on and note-off events out. */
export class NoteTracker {
  opts: TrackerOptions;
  /** the note sounding now (as reported), or -1 */
  active = -1;
  private cand = -1;
  private candSince = 0;
  private quietSince = -1;
  private peak = 0;
  private dip = Infinity;
  /** the most recent pitched reading, for a tuner display */
  lastMidi = -1;
  lastCents = 0;

  constructor(opts: Partial<TrackerOptions> = {}) {
    this.opts = { ...DEFAULT_TRACKER, ...opts };
  }

  /** Feed one frame taken at time `at` (seconds); returns the events it causes. */
  feed(fr: PitchFrame, at: number): NoteEvent[] {
    const o = this.opts;
    const out: NoteEvent[] = [];
    const loud = fr.rms >= o.gate;
    const pitched = loud && fr.f0 > 0 && fr.clarity >= o.clarity;
    let midi = -1;
    let cents = 0;
    if (pitched) {
      const m = hzToMidi(fr.f0) - o.tuning / 100;
      const r = Math.round(m);
      cents = (m - r) * 100;
      if (Math.abs(cents) <= o.tolerance && r >= o.lo && r <= o.hi) midi = r;
      this.lastMidi = r;
      this.lastCents = cents;
    } else this.lastMidi = -1;
    // silence (or noise) ends the note after a short grace
    if (midi < 0) {
      if (this.quietSince < 0) this.quietSince = at;
      this.cand = -1;
      if (this.active >= 0 && at - this.quietSince >= 0.06) {
        out.push({ t: 'off', midi: this.active, at });
        this.active = -1;
      }
      if (loud) this.dip = Math.min(this.dip, fr.rms);
      else this.dip = 0;
      return out;
    }
    this.quietSince = -1;
    // a repeated note: the breath dipped well below the last peak and came back
    if (midi === this.active) {
      if (fr.rms < this.peak * 0.45) this.dip = Math.min(this.dip, fr.rms);
      if (this.dip < this.peak * 0.45 && fr.rms > this.dip * 2.2 && fr.rms > o.gate * 2) {
        out.push({ t: 'off', midi, at }, { t: 'on', midi, cents, at });
        this.peak = fr.rms;
        this.dip = Infinity;
        return out;
      }
      this.peak = Math.max(this.peak * 0.995, fr.rms);
      return out;
    }
    // a new pitch must hold steady before it counts
    if (midi !== this.cand) {
      this.cand = midi;
      this.candSince = at;
    }
    if (at - this.candSince >= o.stable - 1e-9) {
      if (this.active >= 0) out.push({ t: 'off', midi: this.active, at });
      this.active = midi;
      this.peak = fr.rms;
      this.dip = Infinity;
      out.push({ t: 'on', midi, cents, at });
    }
    return out;
  }
}

/** Listens to the room, then to one reference note, and sets the tracker up for both. */
export class Calibration {
  private quiet: number[] = [];
  private tune: number[] = [];

  addSilence(fr: PitchFrame): void {
    this.quiet.push(fr.rms);
  }

  /** a frame of the player holding any note on their melodica */
  addReference(fr: PitchFrame): void {
    if (fr.f0 <= 0 || fr.clarity < 0.8) return;
    const m = hzToMidi(fr.f0);
    this.tune.push((m - Math.round(m)) * 100);
  }

  get heardReference(): boolean {
    return this.tune.length >= 8;
  }

  /** the gate (just above the room's noise) and the tuning offset */
  result(): { gate: number; tuning: number } {
    const q = [...this.quiet].sort((a, b) => a - b);
    const floor = q.length ? q[Math.floor(q.length * 0.9)] : 0.003;
    const t = [...this.tune].sort((a, b) => a - b);
    const tuning = t.length ? t[Math.floor(t.length / 2)] : 0;
    return { gate: Math.max(0.006, floor * 2.5), tuning: Math.max(-40, Math.min(40, tuning)) };
  }
}
