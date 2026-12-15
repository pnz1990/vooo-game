// The melodica's ear: YIN finds the pitch of every key of a 32-key melodica (rendered by the
// game's own free-reed model, with room noise), and the note tracker turns a played song into
// the right note-on events, including a repeated note, and ignores noise and stray squeaks.
import { describe, expect, test } from 'vitest';
import { renderNote } from '../../src/audio/orchestra/instruments';
import { Calibration, NoteTracker, hzToMidi, yin, type PitchFrame } from '../../src/music/melodica/pitch';

const SR = 24000;
const FRAME = 1024;
const HOP = 256;

function noise(n: number, amp: number, seed = 1): Float32Array {
  let s = seed;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    out[i] = ((s / 0x7fffffff) * 2 - 1) * amp;
  }
  return out;
}

/** a melodica phrase: notes with breaths between, as one signal */
function phrase(notes: { midi: number; dur: number; gap?: number }[], detune = 0, noiseAmp = 0.004): Float32Array {
  const parts: Float32Array[] = [];
  for (const n of notes) {
    const r = renderNote({ inst: 'melodica', midi: n.midi, dur: n.dur, vel: 0.7 }, SR);
    let x = r.l;
    if (detune) {
      // play it back slightly off pitch (a flat or sharp instrument)
      const k = Math.pow(2, detune / 1200);
      const y = new Float32Array(Math.floor(x.length / k));
      for (let i = 0; i < y.length; i++) y[i] = x[Math.floor(i * k)];
      x = y;
    }
    parts.push(x, new Float32Array(Math.floor((n.gap ?? 0.12) * SR)));
  }
  const len = parts.reduce((a, p) => a + p.length, 0);
  const out = new Float32Array(len);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  const nz = noise(len, noiseAmp);
  for (let i = 0; i < len; i++) out[i] += nz[i];
  return out;
}

function frames(sig: Float32Array): { fr: PitchFrame; at: number }[] {
  const out: { fr: PitchFrame; at: number }[] = [];
  for (let i = 0; i + FRAME <= sig.length; i += HOP) out.push({ fr: yin(sig.subarray(i, i + FRAME), SR), at: (i + FRAME) / SR });
  return out;
}

describe('YIN', () => {
  test('finds every key of a 32-key melodica (F3..C6) within 10 cents', () => {
    for (let m = 53; m <= 84; m++) {
      const r = renderNote({ inst: 'melodica', midi: m, dur: 0.4, vel: 0.7 }, SR).l;
      const fr = yin(r.subarray(Math.floor(0.15 * SR), Math.floor(0.15 * SR) + FRAME), SR);
      expect(fr.f0, `midi ${m}`).toBeGreaterThan(0);
      expect(Math.abs(hzToMidi(fr.f0) - m) * 100, `midi ${m}`).toBeLessThan(10);
    }
  });

  test('hears silence and noise as no pitch', () => {
    expect(yin(new Float32Array(FRAME), SR).f0).toBe(0);
    const n = yin(noise(FRAME, 0.2), SR);
    expect(n.f0 === 0 || n.clarity < 0.7).toBe(true);
  });
});

describe('note tracker', () => {
  const play = (sig: Float32Array, t = new NoteTracker()) => {
    const ons: number[] = [];
    for (const { fr, at } of frames(sig)) for (const e of t.feed(fr, at)) if (e.t === 'on') ons.push(e.midi);
    return ons;
  };

  test('a song played note by note comes out as its notes, in order', () => {
    const song = [60, 64, 67, 69, 67, 64];
    expect(play(phrase(song.map((midi) => ({ midi, dur: 0.35 }))))).toEqual(song);
  });

  test('a repeated note is heard twice (the breath between them)', () => {
    const song = [69, 69, 69, 72, 71];
    expect(play(phrase(song.map((midi) => ({ midi, dur: 0.3, gap: 0.08 }))))).toEqual(song);
  });

  test('a slightly flat melodica still plays the right notes; calibration finds the offset', () => {
    const song = [62, 65, 69, 67];
    const sig = phrase(song.map((midi) => ({ midi, dur: 0.35 })), -30);
    expect(play(sig)).toEqual(song);
    const cal = new Calibration();
    for (const { fr } of frames(noise(SR, 0.004))) cal.addSilence(fr);
    for (const { fr } of frames(phrase([{ midi: 60, dur: 0.8 }], -30, 0))) cal.addReference(fr);
    expect(cal.heardReference).toBe(true);
    const r = cal.result();
    expect(r.tuning).toBeLessThan(-20);
    expect(r.tuning).toBeGreaterThan(-40);
    expect(r.gate).toBeGreaterThan(0.004);
  });

  test('room noise and a too-short squeak make no notes', () => {
    expect(play(noise(SR, 0.01))).toEqual([]);
    const squeak = renderNote({ inst: 'melodica', midi: 70, dur: 0.03, vel: 0.5 }, SR).l;
    const sig = new Float32Array(SR);
    sig.set(squeak.subarray(0, Math.min(squeak.length, Math.floor(0.04 * SR))), 2000);
    expect(play(sig)).toEqual([]);
  });

  test('notes outside the tolerance are not accepted', () => {
    const sig = phrase([{ midi: 64, dur: 0.4 }], 50);
    expect(play(sig, new NoteTracker({ tolerance: 30 }))).toEqual([]);
  });
});
