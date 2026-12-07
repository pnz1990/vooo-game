/** Mulberry32: tiny, fast, deterministic. State is a single uint32 stored in the world. */
export function nextRandom(state: { rng: number }): number {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(state: { rng: number }, a: number, b: number): number {
  return a + (b - a) * nextRandom(state);
}

/** Standalone seeded generator for render-side decoration. */
export function makeRng(seed: number): () => number {
  const s = { rng: seed >>> 0 };
  return () => nextRandom(s);
}
