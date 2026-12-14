// The reach model shared by the reach tests: which surfaces Vooo can get to from the start with
// the abilities he has, by jumps, lifts (mushrooms, springs, updrafts, lifts), swims and burrows.
import { allLevels } from "../../src/sim/levels";
import { topAt } from "../../src/sim/collision";
import type { LevelDef } from "../../src/sim/types";

export const REACH = {
  double: 195,
  bounce: 350,
  triple: 330,
  spring: 500,
  leap: 185,
  leapTriple: 300,
};
export const BODY = 58;

export type Node = {
  x0: number;
  x1: number;
  top: (x: number) => number;
  lift?: number;
};

/** Where each item's chest is: items are found once and kept for the rest of the game. */
const chestOf = (item: string) => {
  for (const l of allLevels())
    for (const c of l.chests)
      if (c.item === item) return { level: l.id, x: c.x };
  throw new Error(`no chest holds ${item}`);
};
const BOOTS = chestOf("windBoots");
const SLING = chestOf("slingshot");

export function owned(
  level: LevelDef,
  x: number,
): { triple: boolean; sling: boolean } {
  const found = (c: { level: number; x: number }) =>
    level.id > c.level || (level.id === c.level && x >= c.x);
  return { triple: found(BOOTS), sling: found(SLING) };
}

export function reachable(
  level: LevelDef,
  triple: boolean,
  sling: boolean,
  /** optional check of a hard jump from collider a to collider b in the real simulation */
  verify?: (a: number, b: number) => boolean,
): { nodes: Node[]; seen: Set<number> } {
  const H = triple ? REACH.triple : REACH.double;
  const nodes: Node[] = [];
  for (const c of level.colliders) {
    nodes.push({
      x0: c.x,
      x1: c.x + c.w,
      top: (x) => topAt(c, Math.max(c.x, Math.min(c.x + c.w, x))),
      lift: c.kind === "bouncy" ? REACH.bounce : undefined,
    });
  }
  for (const k of level.crumbles)
    nodes.push({ x0: k.x, x1: k.x + k.w, top: () => k.y + k.h });
  for (const m of level.movers) {
    if (m.path) {
      const lo = Math.min(m.path.ay, m.path.by) + m.h;
      const hi = Math.max(m.path.ay, m.path.by) + m.h;
      nodes.push({
        x0: Math.min(m.path.ax, m.path.bx),
        x1: Math.max(m.path.ax, m.path.bx) + m.w,
        top: () => lo,
        lift: hi - lo + H,
      });
    }
    if (m.swing)
      nodes.push({
        x0: m.swing.px - m.swing.length,
        x1: m.swing.px + m.swing.length,
        top: () => m.swing!.py - m.swing!.length * 0.8,
      });
  }
  if (sling)
    for (const b of level.bells)
      if (b.bridge.w)
        nodes.push({
          x0: b.bridge.x,
          x1: b.bridge.x + b.bridge.w,
          top: () => b.bridge.y + b.bridge.h,
        });
  for (const s of level.springs)
    nodes.push({ x0: s.x, x1: s.x + s.w, top: () => s.y, lift: REACH.spring });
  for (const u of level.updrafts)
    nodes.push({ x0: u.x, x1: u.x + u.w, top: () => u.y, lift: u.h + H });
  const water = level.water;
  if (water !== null)
    nodes.push({
      x0: -1e6,
      x1: 1e6,
      top: () => water,
      lift: triple ? REACH.leapTriple : REACH.leap,
    });
  const burrow = level.burrows.map(
    (bw) => nodes.push({ x0: bw.x - 30, x1: bw.x + 30, top: () => bw.y }) - 1,
  );

  const climb = (a: Node, b: Node) => {
    let dy = Infinity;
    for (const x of [
      Math.max(a.x0, b.x0),
      Math.min(a.x1, b.x1),
      a.x0,
      a.x1,
      b.x0,
      b.x1,
    ])
      dy = Math.min(dy, b.top(x) - a.top(x));
    return dy;
  };
  const gap = (a: Node, b: Node) =>
    Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1));
  const seen = new Set<number>();
  const q: number[] = [];
  nodes.forEach((n, i) => {
    const sx = level.spawn.x;
    if (
      (n.x0 <= sx && n.x1 >= sx && Math.abs(n.top(sx) - level.spawn.y) < 80) ||
      (water !== null && n.x0 === -1e6)
    )
      (seen.add(i), q.push(i));
  });
  while (q.length) {
    const ai = q.pop()!;
    const a = nodes[ai];
    const bi = burrow.indexOf(ai);
    if (bi >= 0) {
      const j = burrow[level.burrows[bi].to];
      if (!seen.has(j)) (seen.add(j), q.push(j));
    }
    nodes.forEach((b, j) => {
      if (seen.has(j)) return;
      const dy = climb(a, b);
      const g = gap(a, b);
      const nc = level.colliders.length;
      // a hard plain jump between two surfaces: it must also work in the simulation
      const cushion = ai < nc && level.colliders[ai].kind === "bouncy";
      const hard = verify && ai < nc && j < nc && (a.lift === undefined || cushion) && dy > -40 && (dy > 110 || g > 170);
      if (hard && dy <= (a.lift ?? H) && g <= 300) {
        if (verify(ai, j)) (seen.add(j), q.push(j));
        return;
      }
      if (
        (dy <= (a.lift ?? H) && g <= 300) ||
        (dy < 0 && g <= 420) ||
        (water !== null && b.top(b.x0) < water && a.x0 === -1e6)
      )
        (seen.add(j), q.push(j));
    });
  }
  return { nodes, seen };
}

