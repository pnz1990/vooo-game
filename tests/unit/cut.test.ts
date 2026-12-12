import { describe, expect, test } from 'vitest';
import { LevelBuilder } from '../../src/sim/levels/builder';
import { World } from '../../src/sim/world';
import { topAt } from '../../src/sim/collision';

const meta = { id: 0, name: 'Cut', subtitle: '', theme: 'meadow' as const, length: 6000, enemySpeed: 70, seed: 1 };

describe('cutting an empty stretch out of a level', () => {
  test('everything beyond the span slides left; coins inside go with it; the ground stays whole', () => {
    const b = new LevelBuilder(meta);
    b.land([
      [0, 0],
      [2000, 40],
      [6000, 40],
    ]);
    b.spawn(1900);
    b.coin(2500, 100).coin(4200, 100);
    b.enemy('strawberry', 4500, 40);
    b.checkpoint(5000, 40);
    b.goal(5800, 40);
    b.cut(2200, 3800);
    const l = b.build();
    expect(l.length).toBe(4400);
    expect(l.coins.map((c) => c.x)).toEqual([2600]);
    expect(l.enemies[0].x).toBe(2900);
    expect(l.checkpoints[0].x).toBe(3400);
    expect(l.goal.x).toBe(4200);
    // the ground is continuous across the seam, at the same height
    const ground = l.colliders.filter((c) => c.land).sort((p, q) => p.x - q.x);
    for (let i = 1; i < ground.length; i++) expect(ground[i].x).toBeCloseTo(ground[i - 1].x + ground[i - 1].w, 3);
    const at = (x: number) => topAt(ground.find((c) => x >= c.x && x <= c.x + c.w)!, x);
    expect(at(2199)).toBeCloseTo(40, 3);
    expect(at(2201)).toBeCloseTo(40, 3);
    // and Vooo walks across it
    const w = new World(l);
    for (let i = 0; i < 120; i++) w.step({ left: false, right: true, jump: false, down: false });
    expect(w.s.player.x).toBeGreaterThan(2300);
    expect(w.s.player.grounded).toBe(true);
  });

  test('refuses to cut through anything but bare ground', () => {
    const mk = (extra: (b: LevelBuilder) => void) => {
      const b = new LevelBuilder(meta);
      b.land([
        [0, 0],
        [6000, 0],
      ]);
      b.spawn(100).goal(5800);
      extra(b);
      b.cut(2000, 3000);
      return () => b.build();
    };
    expect(mk((b) => b.enemy('strawberry', 2500))).toThrow(/inside the span/);
    expect(mk((b) => b.plat(2400, 150, 120))).toThrow(/inside the span/);
    expect(mk((b) => b.lava(1900, 2100))).toThrow(/inside the span/);
    expect(mk(() => {})).not.toThrow();
  });

  test('refuses a seam where the ground heights do not meet', () => {
    const b = new LevelBuilder(meta);
    b.land([
      [0, 0],
      [2000, 0],
      [3000, 200],
      [6000, 200],
    ]);
    b.spawn(100).goal(5800);
    b.cut(1500, 3500);
    expect(() => b.build()).toThrow(/does not meet/);
  });
});
