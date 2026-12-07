import { rng } from '../../core/dsp';

/** An empty bar at 16th resolution. */
export const R16 = '. . . . . . . . . . . . . . . .';
/** An empty bar at 8th resolution. */
export const R8 = '. . . . . . . .';

/** Join bars. */
export const seq = (...bars: string[]): string => bars.join(' | ');

/** Repeat one bar n times. */
export const rep = (bar: string, n: number): string => seq(...Array.from({ length: n }, () => bar));

/** n bars of `bar`, with the last one replaced by `last`. */
export const ending = (n: number, bar: string, last: string): string => seq(...Array.from({ length: n - 1 }, () => bar), last);

/** Repeat a multi-bar phrase so it fills `n` bars. */
export const loop = (phrase: string, phraseBars: number, n: number): string =>
  seq(...Array.from({ length: n / phraseBars }, () => phrase));

/**
 * Deterministic sparse "sparkle" notes (fireflies, glints): `perBar` notes per bar
 * on random 16th slots, chosen from `pool`.
 */
export function sparkle(seed: number, bars: number, pool: string[], perBar: number): string {
  const r = rng(seed);
  const out: string[] = [];
  for (let b = 0; b < bars; b++) {
    const bar = Array.from({ length: 16 }, () => '.');
    for (let k = 0; k < perBar; k++) {
      const slot = Math.floor(r() * 8) * 2 + (r() < 0.3 ? 1 : 0);
      bar[slot] = pool[Math.floor(r() * pool.length)];
    }
    out.push(bar.join(' '));
  }
  return seq(...out);
}
