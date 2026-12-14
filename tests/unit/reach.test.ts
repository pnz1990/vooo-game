// Every prize and every seal must be comfortably reachable with the abilities Vooo has at that
// point in the game: no pixel-perfect jumps, and nothing that waits for an ability found later
// (no "come back with the Wind Boots" spots: a first-time player can get everything). Heights are measured in the simulation (tests/unit/physics) and taken
// at about 90% here: double jump 216 -> 195, mushroom bounce + double 392 -> 350, triple 369 -> 330,
// spring 560 -> 500, leap out of the water + double 208 -> 185.
// On top of the formula, every hard jump between two surfaces (and every bounce off a mushroom)
// is played out in the simulation like a player would (tests/helpers/jumpsim.ts): it counts only
// if Vooo lands with all three of an early, a middling and a late double-jump timing.
import { describe, expect, test } from "vitest";
import { allLevels } from "../../src/sim/levels";
import { BODY, REACH, owned, reachable } from "../helpers/reach";
import { canJump } from "../helpers/jumpsim";
import { World } from "../../src/sim/world";

for (const level of allLevels()) {
  describe(`level ${level.id}: ${level.name}`, () => {
    test('every prize and seal is comfortably reachable with the abilities Vooo has there', { timeout: 300_000 }, () => {
      const cases = [
        [false, false],
        [false, true],
        [true, true],
      ].map(([t, s]) => {
        // every hard jump the reach model counts on is also tried in the simulation, the way a
        // player would do it (playtest: ledges that looked in reach but weren't)
        const base = new World(level, { abilities: { tripleJump: t, slingshot: s, shield: true, sword: true, bubble: false } });
        const memo = new Map<number, boolean>();
        const verify = (a: number, b: number) => {
          const k = a * 100000 + b;
          if (!memo.has(k)) memo.set(k, canJump(base, level.colliders[a], level.colliders[b], t ? 3 : 2));
          return memo.get(k)!;
        };
        return reachable(level, t, s, verify);
      });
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
