import { describe, expect, test } from 'vitest';
import { allLevels } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { solidOverlap, surfaceBelow, topAt } from '../../src/sim/collision';
import type { Collider, LevelDef } from '../../src/sim/types';
import { input, run } from '../helpers/flat';

const MAX_DOUBLE_GAP = 270;

function groundSegments(l: LevelDef): Collider[] {
  return l.colliders.filter((c) => c.kind === 'ground' && !c.floating).sort((a, b) => a.x - b.x);
}

for (const level of allLevels()) {
  describe(`level ${level.id}: ${level.name}`, () => {
    const world = new World(level);
    const solids = level.colliders.filter((c) => !c.oneway);

    test('player spawns standing on solid ground', () => {
      expect(world.s.player.grounded).toBe(true);
      // (on the ground under the spawn point: most levels start at the bottom, a descent at the top)
      expect(world.s.player.y).toBeLessThanOrEqual(level.spawn.y);
      expect(world.s.player.y).toBeGreaterThan(level.spawn.y - 60);
    });

    test('every enemy starts on a surface, not inside walls, lava or the arena', () => {
      world.s.enemies.forEach((e, i) => {
        const spawn = level.enemies[i];
        expect(solids.some((c) => solidOverlap({ x: spawn.x + e.w * 0.3, y: spawn.y + 4, w: e.w * 0.4, h: e.h - 4 }, c)), `enemy ${i} at ${spawn.x} inside a solid`).toBe(false);
        if (e.floating && level.water !== null) {
          // under the sea fish may swim anywhere below the surface, even over a trench
          expect(e.y + e.h, `fish ${i} at ${spawn.x} above the water`).toBeLessThan(level.water - 20);
        } else if (e.floating) {
          // clouds hover: clear of the ground, but low enough for a jump to reach them
          const below = surfaceBelow(world, e.x + e.w / 2, e.y, 400);
          expect(below, `floating enemy ${i} at ${spawn.x} over a pit`).toBeTruthy();
          expect(e.y - topAt(below!, e.x + e.w / 2), `floating enemy ${i} at ${spawn.x} height`).toBeGreaterThan(40);
          expect(e.y - topAt(below!, e.x + e.w / 2), `floating enemy ${i} at ${spawn.x} height`).toBeLessThan(220);
        } else {
          expect(e.grounded, `enemy ${i} at ${spawn.x} not grounded`).toBe(true);
          // (on uneven ground it settles onto the highest point under its feet)
          expect(Math.abs(e.y - (spawn.y - 2)), `enemy ${i} at ${spawn.x} fell from ${spawn.y} to ${e.y}`).toBeLessThan(6);
        }
        expect(level.lava.some((l) => e.x + e.w > l.x && e.x < l.x + l.w && e.y <= 0)).toBe(false);
        if (level.bosses.length) expect(e.x + e.w < level.arena.x0 - 200 || e.x > level.arena.x1, `enemy ${i} at ${spawn.x} too close to arena`).toBe(true);
      });
    });

    test('checkpoint lanterns stand on solid ground, clear of hazards, before the boss', () => {
      expect(level.checkpoints.length).toBeGreaterThanOrEqual(2);
      for (const cp of level.checkpoints) {
        // a full body width of footing on both sides, exactly at the lantern's height
        for (const dx of [-30, 0, 30]) {
          const c = surfaceBelow(world, cp.x + dx, cp.y + 1, 2);
          expect(c, `checkpoint ${cp.x}: no ground at ${cp.x + dx}`).toBeTruthy();
          expect(topAt(c!, cp.x + dx)).toBe(cp.y);
        }
        const body = { x: cp.x - 17, y: cp.y, w: 34, h: 58 };
        expect(solids.some((c) => solidOverlap(body, c)), `checkpoint ${cp.x} buried in a solid`).toBe(false);
        expect(level.lava.some((l) => l.x < cp.x + 150 && l.x + l.w > cp.x - 150), `checkpoint ${cp.x} next to lava`).toBe(false);
        expect(level.slicers.some((sl) => Math.abs(sl.x - cp.x) < 200), `checkpoint ${cp.x} next to a saw`).toBe(false);
        if (level.bosses.length) expect(cp.x).toBeLessThan(level.arena.x0 - 200);
      }
    });

    test('enemies have room to patrol (at least one body width)', () => {
      world.s.enemies.forEach((e, i) => {
        if (e.floating) return;
        // (on a slope the ground beside an enemy is a little higher or lower)
        const left = surfaceBelow(world, e.x - e.w, e.y + 20, 40);
        const right = surfaceBelow(world, e.x + e.w * 2, e.y + 20, 40);
        expect(!!left || !!right, `enemy ${i} at ${e.x} is stuck`).toBe(true);
      });
    });

    test('coins and hearts are not buried in solids and are within reach of a surface', () => {
      for (const c of [...level.coins, ...level.hearts, ...level.starSeeds]) {
        const box = { x: c.x - 14, y: c.y - 14, w: 28, h: 28 };
        expect(solids.some((s) => solidOverlap(box, s)), `coin at ${c.x},${c.y} buried`).toBe(false);
        // some surface below within double jump + body height
        const below = surfaceBelow(world, c.x, c.y, 2000);
        const surfaces = level.colliders.concat(
          level.movers.map((m, i) => ({ ...world.s.movers[i], w: m.w, h: m.h, id: m.id, kind: 'mover' as const, oneway: true, surfaceVx: 0 })),
          level.crumbles.map((k) => ({ ...k, kind: 'crumble' as const, oneway: true, surfaceVx: 0 })),
          level.bells.map((b) => ({ ...b.bridge, id: b.id, kind: 'platform' as const, oneway: true, surfaceVx: 0 })),
        );
        const reachable = surfaces.some(
          (s) => c.x > s.x - 260 && c.x < s.x + s.w + 260 && c.y - topAt(s, c.x) < 243 + 58 && c.y > topAt(s, c.x) - 40,
        );
        // under water everything below the surface is in reach: Vooo can swim up to it
        const swimmable = level.water !== null && c.y < level.water - 20;
        expect(reachable || !!below || swimmable, `coin at ${c.x},${c.y} unreachable`).toBe(true);
      }
    });

    test('ground gaps are jumpable or bridged', () => {
      const segs = groundSegments(level);
      for (let i = 0; i < segs.length - 1; i++) {
        const gap = segs[i + 1].x - (segs[i].x + segs[i].w);
        if (gap <= 0) continue;
        if (gap <= MAX_DOUBLE_GAP) continue;
        // a trench under the sea is crossed by swimming; it only needs to be no wider than a swim
        if (level.water !== null && gap <= 700) continue;
        const x0 = segs[i].x + segs[i].w;
        const x1 = segs[i + 1].x;
        const helpers =
          level.colliders.filter((c) => c.oneway && c.x < x1 && c.x + c.w > x0).length +
          level.movers.filter((m) => {
            const p = m.path ? Math.min(m.path.ax, m.path.bx) : m.swing ? m.swing.px : 0;
            return p > x0 - 100 && p < x1 + 100;
          }).length +
          level.crumbles.filter((c) => c.x < x1 && c.x + c.w > x0).length +
          // a flower's rising air in the gap carries Vooo over
          level.updrafts.filter((u) => u.x > x0 - 20 && u.x + u.w < x1 + 20 && u.needs === undefined).length +
          // a bell's cloud bridge, as long as the slingshot is found earlier in the same level
          level.bells.filter((b) => b.bridge.x <= x0 + 10 && b.bridge.x + b.bridge.w >= x1 - 10 && level.chests.some((c) => c.item === 'slingshot' && c.x < x0)).length;
        expect(helpers, `gap ${x0}-${x1} (${gap}) has no stepping stones`).toBeGreaterThan(0);
      }
    });

    test('lava pools are jumpable or bridged', () => {
      for (const l of level.lava) {
        if (l.w <= MAX_DOUBLE_GAP) continue;
        const [x0, x1] = [l.x, l.x + l.w];
        const helpers =
          level.colliders.filter((c) => c.oneway && c.x < x1 && c.x + c.w > x0).length +
          level.movers.filter((m) => {
            const p = m.path ? Math.min(m.path.ax, m.path.bx) : m.swing ? m.swing.px : 0;
            return p > x0 - 100 && p < x1 + 100;
          }).length +
          level.crumbles.filter((c) => c.x < x1 && c.x + c.w > x0).length;
        expect(helpers, `lava ${x0}-${x1} (${l.w}) has no stepping stones`).toBeGreaterThan(0);
      }
    });

    test('chests stand on solid ground and bells hang where the slingshot can reach them', () => {
      for (const c of level.chests) {
        expect(surfaceBelow(world, c.x + 30, c.y + 2, 6), `chest at ${c.x} floats`).toBeTruthy();
        expect(solids.some((s) => solidOverlap({ x: c.x, y: c.y + 2, w: 60, h: 40 }, s)), `chest at ${c.x} is buried`).toBe(false);
      }
      for (const b of level.bells) {
        // a seal bell (it opens a gate, with no bridge) may wait for a slingshot found in a later world
        if (b.bridge.w === 0) {
          expect(b.gates?.length, `seal bell at ${b.x} opens nothing`).toBeGreaterThan(0);
          continue;
        }
        const owner = level.chests.find((c) => c.item === 'slingshot' && c.x < b.x);
        expect(owner, `bell at ${b.x} comes before any slingshot`).toBeTruthy();
        // the bell is within auto-aim range of the edge Vooo shoots from
        const edge = b.bridge.x;
        expect(b.x - edge).toBeLessThan(560);
        expect(b.y).toBeLessThan(b.bridge.y + 360);
      }
    });

    test('the arena floor is continuous and safe', () => {
      if (!level.bosses.length) return; // the mountain climb has no boss and so no arena
      const { x0, x1 } = level.arena;
      for (let x = x0; x <= x1; x += 10) {
        const s = surfaceBelow(world, x, 1, 4);
        expect(s, `no floor at ${x}`).toBeTruthy();
      }
      expect(level.lava.some((l) => l.x < x1 && l.x + l.w > x0)).toBe(false);
      expect(level.slicers.some((s) => s.x > x0 && s.x < x1)).toBe(false);
      expect(level.bosses.every((b) => b.x > x0 + 200 && b.x < x1 - 100)).toBe(true);
    });

    test('the goal stands on ground past the arena', () => {
      // a level without a boss (the mountain climb) has no arena to be past
      if (level.bosses.length) expect(level.goal.x).toBeGreaterThan(level.arena.x1 + 40);
      expect(level.goal.x).toBeLessThan(level.length - 60);
      const under = surfaceBelow(world, level.goal.x, level.goal.y + 1, 4);
      expect(under).toBeTruthy();
      expect(topAt(under!, level.goal.x)).toBe(level.goal.y);
    });

    test('one-way platforms never overlap solid blocks', () => {
      for (const p of level.colliders.filter((c) => c.oneway)) {
        for (const s of solids) {
          if (s.kind === 'wall') continue;
          expect(solidOverlap(p, s), `platform at ${p.x},${p.y} overlaps ${s.kind} at ${s.x}`).toBe(false);
        }
      }
    });

    test('standing still at the start for 8 seconds is safe', () => {
      const w = new World(level);
      run(w, 480, input());
      expect(w.s.hits).toBe(0);
    });
  });
}
