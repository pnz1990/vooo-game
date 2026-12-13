// Plants that notice Vooo: grass, flowers and bushes bend away as he walks through them and
// spring back with a little wobble once he has passed. Pure so it can be tested on its own.

/** How far (radians) a plant at its base point leans away from Vooo standing at (px, py). */
export function brushLean(px: number, py: number, x: number, baseY: number, w: number, h: number): number {
  const reach = w * 0.5 + 46;
  const dx = x - px;
  if (Math.abs(dx) >= reach) return 0;
  // only while he is among the stems, not flying high above them or standing far below
  if (py < baseY - 40 || py > baseY + h) return 0;
  const k = 1 - Math.abs(dx) / reach;
  // taller plants bend less (their tops are further from the push)
  const max = Math.min(0.32, 34 / Math.max(60, h));
  return Math.sign(dx || 1) * max * k * k * (3 - 2 * k) * 1.6;
}

/** One plant's springy lean: chases the push, overshoots a little, settles. */
export interface Brush {
  a: number;
  v: number;
}

export function stepBrush(b: Brush, target: number, dt: number): void {
  const step = Math.min(dt, 1 / 30);
  b.v += ((target - b.a) * 140 - b.v * 9) * step;
  b.a += b.v * step;
}
