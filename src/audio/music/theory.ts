const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE_RE = /^([A-G])([#b]?)(-?\d)$/;

export function isNote(tok: string): boolean {
  return NOTE_RE.test(tok);
}

/** 'A4' -> 69, 'C#5' -> 73, 'Bb3' -> 58 */
export function noteToMidi(tok: string): number {
  const m = NOTE_RE.exec(tok);
  if (!m) throw new Error(`bad note "${tok}"`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + PC[m[1]] + acc;
}

const QUALITY: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  add9: [0, 4, 7, 14],
  madd9: [0, 3, 7, 14],
  dim: [0, 3, 6],
  '9': [0, 4, 7, 10, 14],
  m9: [0, 3, 7, 10, 14],
  maj9: [0, 4, 7, 11, 14],
};

export interface Chord {
  name: string;
  /** Pitch class of the root 0..11. */
  root: number;
  /** Intervals above the root. */
  iv: number[];
}

export function parseChord(name: string): Chord {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  if (!m) throw new Error(`bad chord "${name}"`);
  const iv = QUALITY[m[3]];
  if (!iv) throw new Error(`unknown chord quality "${m[3]}" in "${name}"`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return { name, root: (PC[m[1]] + acc + 12) % 12, iv };
}

/** Root MIDI note placed in [lo, lo + 12). */
export function rootIn(c: Chord, lo: number): number {
  return lo + ((c.root - lo) % 12 + 12) % 12;
}

/**
 * Chord-relative degree tokens:
 * 1 root, 3 third, 5 fifth, 7 seventh (octave if none), 8 octave, 9 ninth, 0 tenth,
 * 6 sixth, 4 fourth, 2 second, x fifth below.
 */
export function degree(c: Chord, tok: string, lo: number): number | null {
  const r = rootIn(c, lo);
  const third = c.iv[1];
  const fifth = c.iv[2] ?? 7;
  const sev = c.iv.find((v) => v === 10 || v === 11);
  switch (tok) {
    case '1': return r;
    case '2': return r + 2;
    case '3': return r + third;
    case '4': return r + 5;
    case '5': return r + fifth;
    case '6': return r + 9;
    case '7': return r + (sev ?? 12);
    case '8': return r + 12;
    case '9': return r + 14;
    case '0': return r + 12 + third;
    case 'x': return r + fifth - 12;
    default: return null;
  }
}

/**
 * Close voicing of `n` notes around `center`, chosen to move as little as possible from `prev`.
 */
export function voice(c: Chord, n: number, center: number, prev?: number[]): number[] {
  const uniq = [...new Set(c.iv.map((v) => (c.root + v) % 12))];
  const tones = uniq.slice(0, Math.max(1, Math.min(n, uniq.length)));
  let best: number[] = [];
  let bestScore = Infinity;
  for (let inv = 0; inv < tones.length; inv++) {
    const order = [...tones.slice(inv), ...tones.slice(0, inv)];
    for (let base = center - 12; base <= center + 6; base++) {
      if (((base % 12) + 12) % 12 !== order[0]) continue;
      const v: number[] = [base];
      for (let i = 1; i < order.length; i++) {
        let x = v[i - 1] + 1;
        while (((x % 12) + 12) % 12 !== order[i]) x++;
        v.push(x);
      }
      // Extra voices double the lowest notes an octave up.
      while (v.length < n) v.push(v[v.length - tones.length] + 12);
      const mid = (v[0] + v[v.length - 1]) / 2;
      let score = Math.abs(mid - center) * 0.6;
      if (prev && prev.length === v.length) for (let i = 0; i < v.length; i++) score += Math.abs(v[i] - prev[i]);
      if (score < bestScore) {
        bestScore = score;
        best = v;
      }
    }
  }
  return best;
}
