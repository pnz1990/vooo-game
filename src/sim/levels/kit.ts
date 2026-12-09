import type { EnemyKind } from '../types';
import type { LevelBuilder } from './builder';

export type P = [number, number];

/**
 * The terrain toolkit the long levels are written with: the main ground is drawn left to right as
 * rolling hills, flats and craggy cliffs, broken by pits (or lava); floating lands are added on the
 * side. Helpers then place enemies and gems relative to whatever surface is there, and `finish`
 * hands the solver its route and builds all the land.
 */
export function terrainKit(b: LevelBuilder, defaultFoe: EnemyKind = 'strawberry') {
  const pieces: P[][] = [];
  let cur: P[] = [[0, 0]];
  const floats: { pts: P[]; bottom: number }[] = [];
  const last = () => cur[cur.length - 1];
  const r1 = (v: number) => Math.round(v * 10) / 10;

  /** Rolling ground to (x1, y1): an eased rise or fall with gentle swells on the way. */
  const roll = (x1: number, y1: number, amp = 0, waves = 1, step = 140) => {
    const [x0, y0] = last();
    const n = Math.max(1, Math.ceil((x1 - x0) / step));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const ease = u * u * (3 - 2 * u);
      const swell = amp * Math.sin(Math.PI * u) * Math.sin(Math.PI * u * waves * 2 + x0 * 0.001);
      cur.push([r1(x0 + (x1 - x0) * u), k === n ? y1 : r1(y0 + (y1 - y0) * ease + swell)]);
    }
  };
  const flat = (x1: number) => cur.push([x1, last()[1]]);
  /** A vertical step up or down where the ground is now. */
  const cliff = (y: number, sheer = false) => {
    // a craggy step rather than a ruled wall: a steep, broken face (still far too steep to walk up);
    // `sheer` makes it a straight wall (a built one, in a factory)
    const [x, y0] = last();
    const dy = y - y0;
    if (sheer || Math.abs(dy) < 40) return void cur.push([x, y]);
    const j = (k: number) => ((Math.round(x) * 7 + k * 13) % 5) - 2;
    if (dy > 0) cur.push([x + 3, r1(y0 + dy * 0.38 + j(1))], [x + 6, r1(y0 + dy * 0.74 + j(2))], [x + 9, r1(y - 7)], [x + 24, y]);
    else cur.push([x + 13, r1(y0 - 7)], [x + 16, r1(y0 + dy * 0.36 + j(3))], [x + 19, r1(y0 + dy * 0.72 + j(4))], [x + 22, y]);
  };
  /** A pit from here to x1, where the ground resumes at height y. */
  const pit = (x1: number, y = last()[1]) => {
    b.pit(last()[0], x1);
    pieces.push(cur);
    cur = [[x1, y]];
  };
  /** A lava pool from here to x1 (its surface `depth` below the lower rim); the ground resumes at y. */
  const lavaPit = (x1: number, y = last()[1], depth = 26) => {
    // the ground dips into a basin under the pool, so lava high on a mountain sits in rock rather
    // than hanging over thin air
    const [x0, y0] = last();
    const surface = Math.min(y0, y) - depth;
    b.lava(x0, x1, surface);
    cur.push([x0 + 4, surface - 70], [x1 - 4, surface - 70], [x1, y]);
  };
  /** A floating land with its underside at `bottom` (a cave roof, a ridge, a branch). */
  const float = (pts: P[], bottom: number) => {
    floats.push({ pts, bottom });
    return floats.length - 1;
  };
  /** A floating land with a rolling top from x0 to x1. */
  const floatRoll = (x0: number, x1: number, y0: number, y1: number, bottom: number, amp = 12, step = 120): number => {
    const pts: P[] = [[x0, y0]];
    const n = Math.max(1, Math.ceil((x1 - x0) / step));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      pts.push([r1(x0 + (x1 - x0) * u), k === n ? y1 : r1(y0 + (y1 - y0) * u + amp * Math.sin(Math.PI * u * 3 + x0))]);
    }
    return float(pts, bottom);
  };
  const interp = (pts: P[], x: number): number | null => {
    let best: number | null = null;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x < x0 || x > x1 || x1 - x0 < 0.5) continue;
      const y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      if (best === null || y > best) best = y;
    }
    return best;
  };
  /** Height of the main ground at x. */
  const gy = (x: number): number => {
    for (const p of [...pieces, cur]) {
      const y = interp(p, x);
      if (y !== null) return y;
    }
    throw new Error(`no ground at ${x}`);
  };
  /** Height of floating land i at x. */
  const fy = (i: number, x: number): number => {
    const y = interp(floats[i].pts, x);
    if (y === null) throw new Error(`floating land ${i} does not reach ${x}`);
    return y;
  };
  /** Height of the nearest ground (or floating land i) to x, looking out to either side over a gap. */
  const near = (x: number, f?: number): number => {
    const look = (xx: number) => {
      try {
        return f === undefined ? gy(xx) : fy(f, xx);
      } catch {
        return null;
      }
    };
    for (let d = 0; d < 800; d += 10) {
      const y = look(x - d) ?? look(x + d);
      if (y !== null) return y;
    }
    throw new Error(`nothing near ${x}`);
  };

  // ------------------------------------------------------------------ placing things
  /** An enemy walking on the ground (or on floating land f). */
  const foe = (x: number, f?: number, dir: 1 | -1 = -1, kind: EnemyKind = defaultFoe) =>
    b.enemy(kind, x, r1(f === undefined ? gy(x + 20) : fy(f, x + 20)), dir);
  /** Gems following the surface, `lift` above it. */
  const trail = (x0: number, x1: number, n: number, lift = 40, f?: number) => {
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? x0 : x0 + ((x1 - x0) * k) / (n - 1);
      b.coin(Math.round(x), Math.round((f === undefined ? gy(x) : fy(f, x)) + lift));
    }
  };
  /** Gems along a jump arc, starting from the higher of the two ends. */
  const arc = (x0: number, x1: number, n: number, height = 90, lift = 40, f?: number) => {
    const base = Math.max(near(x0, f), near(x1, f));
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0.5 : k / (n - 1);
      const x = x0 + (x1 - x0) * u;
      b.coin(Math.round(x), Math.round(base + lift + Math.sin(Math.PI * u) * height));
    }
  };
  /** A chest standing level on gently sloping ground. */
  const chestAt = (x: number, contents: Parameters<typeof b.chest>[2]) => b.chest(x, Math.ceil(Math.max(gy(x), gy(x + 30), gy(x + 60))), contents);

  /**
   * Close the ground, give the solver its main way (`way(x)` is the height to follow at x, or null
   * to skip; `extra(x)` may add points after x), and build every land.
   */
  const finish = (length: number, way: (x: number) => number | null = (x) => near(x), extra?: (x: number) => P[] | undefined) => {
    pieces.push(cur);
    const path: P[] = [];
    for (let x = 0; x <= length; x += 100) {
      const y = way(x);
      if (y !== null) path.push([x, Math.round(y)]);
      const more = extra?.(x);
      if (more) path.push(...more);
    }
    b.route(path);
    for (const p of pieces) b.land(p);
    for (const f of floats) b.land(f.pts, f.bottom);
  };

  // ------------------------------------------------------------------ the solver's guide route, by hand
  // For dungeons that double back: walk a stretch of ground (or of floating land f), or step to a
  // point; `seals` is how many seals must be broken before that stretch counts.
  const guide: ([number, number] | [number, number, number])[] = [];
  const to = (x: number, y: number, seals = 0) => guide.push(seals ? [Math.round(x), Math.round(y), seals] : [Math.round(x), Math.round(y)]);
  const walk = (x0: number, x1: number, f?: number, seals = 0, step = 100) => {
    const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / step));
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n;
      to(x, f === undefined ? near(x) : fy(f, x), seals);
    }
  };
  /** Close the level as `finish` does, but with the hand-made guide route. */
  const finishGuided = (length: number) => {
    finish(length, () => null);
    b.route(guide);
  };

  return { roll, flat, cliff, pit, lavaPit, float, floatRoll, gy, fy, near, foe, trail, arc, chestAt, finish, last, r1, to, walk, finishGuided };
}
