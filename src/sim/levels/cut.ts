// Tightening the pace of a finished level. squeezeSpan maps the stretch [a, b] onto [a, a + len]
// (everything beyond slides left by b - a - len): a long gentle climb becomes a shorter, steeper
// one with the same rise, and whatever stands in the stretch keeps its place along it. With len 0
// it is a cut: only bare ground may lie inside (its coins go with it), anything else is an error,
// and the ground must meet at about the same height on both sides so the seam is invisible.
import type { Collider, LevelDef } from '../types';

const SEAM = 14;

/** Height of the ground's top at x along a land polyline (null outside it). */
function landY(pts: [number, number][], x: number): number | null {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) return x1 - x0 < 0.5 ? Math.max(y0, y1) : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return null;
}

export function squeezeSpan(def: LevelDef, a: number, b: number, len: number, rebuildLand: (pts: [number, number][], bottom?: number) => void): void {
  const d = b - a - len;
  if (!(b > a) || len < 0 || d <= 0) throw new Error(`squeeze ${a}-${b} to ${len}: nothing to remove`);
  const cut = len === 0;
  const k = len / (b - a);
  const inside = (x: number) => x > a && x < b;
  const f = (x: number) => (x >= b ? x - d : x > a ? a + (x - a) * k : x);
  const fail = (what: string, x: number) => {
    throw new Error(`cut ${a}-${b}: ${what} at ${Math.round(x)} is inside the span`);
  };
  /** a thing with a width: in a squeeze it keeps its width (a platform does not shrink) */
  const rect = <T extends { x: number; w: number }>(r: T, what: string): T => {
    if (cut && r.x < b && r.x + r.w > a) fail(what, r.x);
    if (r.x >= b || r.x + r.w <= a) r.x = f(r.x);
    else if (r.x >= a && r.x + r.w <= b) r.x = f(r.x + r.w / 2) - r.w / 2;
    else {
      // straddling an end of the stretch: both edges map (it shortens with the ground)
      const x1 = f(r.x + r.w);
      r.x = f(r.x);
      r.w = x1 - r.x;
    }
    return r;
  };
  const point = <T extends { x: number }>(p: T, what: string): T => {
    if (cut && inside(p.x)) fail(what, p.x);
    p.x = f(p.x);
    return p;
  };

  // the ground: land polylines are remapped and their colliders rebuilt
  const lands = def.lands;
  def.lands = [];
  def.colliders = def.colliders.filter((c) => !c.land);
  for (const land of lands) {
    const pts = land.pts;
    const x0 = pts[0][0];
    const x1 = pts[pts.length - 1][0];
    let out: [number, number][];
    if (x1 <= a || x0 >= b || !cut) out = pts.map(([x, y]) => [f(x), y]);
    else {
      const ya = landY(pts, a);
      const yb = landY(pts, b);
      if (ya === null || yb === null) throw new Error(`cut ${a}-${b}: a land ends inside the span (${x0}-${x1})`);
      if (land.bottom === undefined && Math.abs(ya - yb) > SEAM) throw new Error(`cut ${a}-${b}: the ground does not meet (${Math.round(ya)} vs ${Math.round(yb)})`);
      out = [...pts.filter(([x]) => x < a), [a, ya], ...pts.filter(([x]) => x > b).map(([x, y]): [number, number] => [x - d, y])];
    }
    // (points squeezed onto the same x would make a zero-width piece: drop the repeats)
    out = out.filter((p, i) => i === 0 || p[0] - out[i - 1][0] > 0.01 || p[1] !== out[i - 1][1]);
    rebuildLand(out, land.bottom);
  }
  const keep: Collider[] = [];
  for (const c of def.colliders) {
    if (c.land) keep.push(c);
    else if (cut && c.kind === 'ground' && c.x >= a && c.x + c.w <= b) continue;
    else if (cut && c.x <= a && c.x + c.w >= b && (c.kind === 'ground' || c.kind === 'wall') && !c.oneway) {
      c.w -= d;
      keep.push(c);
    } else keep.push(rect(c, `a ${c.kind}`));
  }
  def.colliders = keep;

  def.caves = def.caves.map((c) => {
    if (cut && ((c.x0 > a && c.x0 < b) || (c.x1 > a && c.x1 < b))) fail('a cave edge', c.x0);
    return { ...c, x0: f(c.x0), x1: f(c.x1) };
  });
  for (const [list, what] of [
    [def.lava, 'lava'],
    [def.syrup, 'syrup'],
    [def.peels, 'a peel'],
    [def.crumbles, 'a crumble'],
    [def.springs, 'a spring'],
    [def.updrafts, 'an updraft'],
    [def.stoneGates, 'a stone gate'],
    [def.tangles ?? [], 'a thorn tangle'],
    [def.webs ?? [], 'a web'],
    [def.pits, 'a pit'],
  ] as [{ x: number; w: number }[], string][]) {
    list.forEach((r) => rect(r, what));
  }
  for (const m of def.movers) {
    if (m.path) {
      if (cut && (inside(m.path.ax) || inside(m.path.bx))) fail('a mover', m.path.ax);
      m.path.ax = f(m.path.ax);
      m.path.bx = f(m.path.bx);
    }
    if (m.swing) m.swing.px = point({ x: m.swing.px }, 'a swing').x;
  }
  for (const list of [def.slicers, def.barrelSpawners, def.enemies, def.hearts, def.starSeeds, def.checkpoints, def.chests, def.burrows, def.switches, def.signs, def.bosses, def.hens ?? [], def.braziers ?? [], def.eyes ?? [], def.torches ?? [], def.notes ?? [], def.anchors ?? [], def.pearls ?? []] as { x: number }[][]) {
    list.forEach((p) => point(p, 'something'));
  }
  for (const list of [def.memories ?? [], def.cameos ?? [], def.waterfalls ?? [], def.falseWalls ?? []] as { x: number }[][]) list.forEach((p) => point(p, 'scenery'));
  for (const st of def.stones ?? []) {
    // a stone and its groove move together
    const dx = f(st.x0) - st.x0;
    if (cut && (inside(st.x0) || inside(st.x1 + 76))) fail('a stone groove', st.x0);
    st.x += dx;
    st.x0 += dx;
    st.x1 += dx;
  }
  def.coins = def.coins.filter((c) => !(cut && inside(c.x))).map((c) => ({ ...c, x: f(c.x) }));
  for (const bl of def.bells) {
    point(bl, 'a bell');
    if (bl.bridge.w) rect(bl.bridge, 'a bell bridge');
  }
  def.regions?.forEach((r) => (r.x = cut && inside(r.x) ? a : f(r.x)));
  if (def.route) {
    const route = def.route.filter((p) => !(cut && inside(p[0])));
    def.route = route.map((p) => [f(p[0]), ...p.slice(1)] as typeof p);
  }
  point(def.spawn, 'the spawn point');
  point(def.goal, 'the goal');
  if (cut && (inside(def.arena.x0) || inside(def.arena.x1))) fail('the arena', def.arena.x0);
  def.arena = { x0: f(def.arena.x0), x1: f(def.arena.x1), respawnX: f(def.arena.respawnX) };
  def.length -= d;
}
