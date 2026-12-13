// Pace (playtest: "walking long straight lines is not fun"): along every level, before the boss
// arena, something happens at least every 1600 units (about 1.7 screens): an enemy, a gap, a hazard,
// a platform, a mover, a puzzle piece, a sign, a chest, or a real change in the ground's height.
// Coins alone do not count. Long empty stretches are squeezed in the level files (b.squeeze).
import { describe, expect, test } from 'vitest';
import { allLevels } from '../../src/sim/levels';
import { topAt } from '../../src/sim/collision';
import type { LevelDef } from '../../src/sim/types';

const MAX_EMPTY = 1600;

export function interestPoints(l: LevelDef): number[] {
  const pts: number[] = [];
  for (const e of l.enemies) pts.push(e.x);
  for (const p of l.pits) pts.push(p.x, p.x + p.w);
  for (const r of [...l.lava, ...l.syrup, ...l.peels, ...l.crumbles, ...l.springs, ...l.updrafts, ...l.stoneGates]) pts.push(r.x);
  for (const s of [...l.slicers, ...l.barrelSpawners, ...l.chests, ...l.switches, ...l.bells, ...l.burrows, ...l.signs, ...(l.memories ?? [])]) pts.push(s.x);
  // temple puzzle pieces
  for (const s of [...(l.braziers ?? []), ...(l.webs ?? []), ...(l.stones ?? []), ...(l.eyes ?? []), ...(l.torches ?? []), ...(l.notes ?? []), ...(l.anchors ?? []), ...(l.pearls ?? []), ...(l.falseWalls ?? [])]) pts.push(s.x);
  for (const m of l.movers) pts.push(m.path ? m.path.ax : m.swing!.px);
  for (const c of l.colliders) if (c.oneway || c.kind === 'bouncy' || c.kind === 'conveyor' || c.ghost) pts.push(c.x);
  pts.push(l.spawn.x, l.arena.x0, l.goal.x);
  const ground = l.colliders.filter((c) => c.kind === 'ground').sort((a, b) => a.x - b.x);
  for (let i = 1; i < ground.length; i++) if (Math.abs(topAt(ground[i], ground[i].x) - topAt(ground[i - 1], ground[i].x - 1)) > 90) pts.push(ground[i].x);
  return pts.sort((a, b) => a - b);
}

for (const level of allLevels()) {
  describe(`level ${level.id}: ${level.name}`, () => {
    test(`no empty stretch longer than ${MAX_EMPTY} units before the arena`, () => {
      const pts = interestPoints(level);
      const long: string[] = [];
      for (let i = 1; i < pts.length; i++) {
        if (pts[i] - pts[i - 1] > MAX_EMPTY && pts[i] <= level.arena.x0) long.push(`${Math.round(pts[i - 1])}-${Math.round(pts[i])}`);
      }
      expect(long).toEqual([]);
    });
  });
}
