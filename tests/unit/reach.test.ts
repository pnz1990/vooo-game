// Every prize and every seal must be comfortably reachable with the abilities Vooo has at that
// point in the game: no pixel-perfect jumps, and nothing that waits for an ability found later
// (no "come back with the Wind Boots" spots: a first-time player can get everything). Heights are measured in the simulation (tests/unit/physics) and taken
// at about 90% here: double jump 216 -> 195, mushroom bounce + double 392 -> 350, triple 369 -> 330,
// spring 560 -> 500, leap out of the water + double 208 -> 185.
import { describe, expect, test } from "vitest";
import { allLevels } from "../../src/sim/levels";
import { topAt } from "../../src/sim/collision";
import type { LevelDef } from "../../src/sim/types";

const REACH = {
  double: 195,
  bounce: 350,
  triple: 330,
  spring: 500,
  leap: 185,
  leapTriple: 300,
};
const BODY = 58;

type Node = {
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

function owned(
  level: LevelDef,
  x: number,
): { triple: boolean; sling: boolean } {
  const found = (c: { level: number; x: number }) =>
    level.id > c.level || (level.id === c.level && x >= c.x);
  return { triple: found(BOOTS), sling: found(SLING) };
}

function reachable(
  level: LevelDef,
  triple: boolean,
  sling: boolean,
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

for (const level of allLevels()) {
  describe(`level ${level.id}: ${level.name}`, () => {
    test('every prize and seal is comfortably reachable with the abilities Vooo has there', () => {
      const cases = [
        [false, false],
        [false, true],
        [true, true],
      ].map(([t, s]) => reachable(level, t, s));
      const pick = (o: { triple: boolean; sling: boolean }) =>
        cases[o.triple ? 2 : o.sling ? 1 : 0];
      const things: { x: number; y: number; what: string; stand: boolean }[] = [
        ...level.coins.map((c) => ({ ...c, what: "coin", stand: false })),
        ...level.hearts.map((c) => ({ ...c, what: "heart", stand: false })),
        ...level.starSeeds.map((c) => ({
          ...c,
          what: "star seed",
          stand: false,
        })),
        ...(level.notes ?? []).map((c) => ({
          ...c,
          what: "silver note",
          stand: false,
        })),
        ...(level.memories ?? []).map((c) => ({
          ...c,
          what: "memory",
          stand: false,
        })),
        ...level.switches.map((c) => ({
          x: c.x,
          y: c.y,
          what: "seal",
          stand: true,
        })),
        ...level.chests.map((c) => ({
          x: c.x,
          y: c.y,
          what: "chest",
          stand: true,
        })),
      ];
      const bad: string[] = [];
      for (const t of things) {
        const ok = (r: ReturnType<typeof reachable>, H: number) =>
          r.nodes.some((n, i) => {
            if (!r.seen.has(i)) return false;
            const x = Math.max(n.x0, Math.min(n.x1, t.x));
            const dx = Math.abs(x - t.x);
            const dy = t.y - n.top(x);
            // to stand on it: a surface right under it; to grab it: within a jump (plus body) of one
            return t.stand
              ? dx < 40 && dy > -6 && dy < 8
              : dx < 260 && dy > -60 && dy < (n.lift ?? H) + BODY;
          });
        // under water everything below the surface is in reach: Vooo swims up to it
        if (level.water !== null && t.y < level.water - 20) continue;
        const have = owned(level, t.x);
        if (ok(pick(have), have.triple ? REACH.triple : REACH.double)) continue;
        // (no "come back later": nothing may need an ability Vooo has not found yet)
        // how far out of reach: the smallest excess over comfortable reach from a reached surface
        const r = pick(have);
        let over = Infinity;
        r.nodes.forEach((n, i) => {
          if (!r.seen.has(i)) return;
          const x = Math.max(n.x0, Math.min(n.x1, t.x));
          if (Math.abs(x - t.x) > 260) return;
          over = Math.min(
            over,
            t.y -
              n.top(x) -
              (t.stand ? 0 : BODY) -
              (n.lift ?? (have.triple ? REACH.triple : REACH.double)),
          );
        });
        bad.push(
          `${t.what} at ${Math.round(t.x)},${Math.round(t.y)}: ${Math.round(over)} too high`,
        );
      }
      expect(bad, "out of comfortable reach").toEqual([]);
    });
  });
}

// (playtest Dec 2026: no "come back later" spots) the Wind Boots wait in Grape Jungle (level 5):
// no level before it points at a triple jump
test("no triple-jump sign before the Wind Boots", () => {
  for (const level of allLevels().filter((l) => l.id < 5)) expect(level.signs.filter((s) => s.icon === "triple").map((s) => `${level.id}@${s.x}`)).toEqual([]);
});
