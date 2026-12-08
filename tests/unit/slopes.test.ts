import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { LevelBuilder } from '../../src/sim/levels/builder';
import { input, run } from '../helpers/flat';
import { topAt } from '../../src/sim/collision';

function hillLevel(pts: [number, number][], extra?: (b: LevelBuilder) => void) {
  const b = new LevelBuilder({ id: 0, name: 'Hills', subtitle: '', theme: 'meadow', length: 4000, enemySpeed: 70, seed: 1 });
  b.land(pts);
  b.spawn(100);
  extra?.(b);
  return b.build();
}

/** Height of the ground under x in a level built from one polyline. */
function surface(w: World, x: number): number {
  return Math.max(...w.level.colliders.filter((c) => c.kind === 'ground' && x >= c.x && x <= c.x + c.w).map((c) => topAt(c, x)));
}

describe('sloped ground', () => {
  test('land() makes one sloped collider per stretch, and the surface follows the line', () => {
    const l = hillLevel([[0, 0], [400, 0], [800, 200], [1200, 200], [1600, 40], [4000, 40]]);
    const slopes = l.colliders.filter((c) => c.slope && c.slope[0] !== c.slope[1]);
    expect(slopes).toHaveLength(2);
    const w = new World(l);
    expect(surface(w, 600)).toBeCloseTo(100);
    expect(surface(w, 1400)).toBeCloseTo(120);
  });

  test('Vooo runs up a hill and down the far side without ever leaving the ground', () => {
    const w = new World(hillLevel([[0, 0], [400, 0], [800, 200], [1200, 200], [1600, 40], [4000, 40]]));
    const p = w.s.player;
    run(w, 30, input());
    let airborne = 0;
    let maxGap = 0;
    for (let i = 0; i < 60 * 8 && p.x < 1900; i++) {
      w.step(input({ right: true }));
      if (!p.grounded) airborne++;
      maxGap = Math.max(maxGap, Math.abs(p.y - surface(w, p.x + p.w / 2)));
    }
    expect(p.x).toBeGreaterThan(1700);
    expect(airborne).toBeLessThan(3);
    // (at a bend the body rests on the higher stretch's edge, a few units above its middle)
    expect(maxGap).toBeLessThan(10);
  });

  test('a steep face is a wall: it must be jumped, not walked', () => {
    const w = new World(hillLevel([[0, 0], [500, 0], [530, 110], [900, 110], [4000, 110]]));
    const p = w.s.player;
    run(w, 60 * 3, input({ right: true }));
    expect(p.x + p.w).toBeLessThan(520);
    expect(p.y).toBeLessThan(20);
    // a jump clears it
    run(w, 40, (f) => input({ right: true, jump: f < 30 }));
    run(w, 60, input({ right: true }));
    expect(p.y).toBeCloseTo(110, 0);
  });

  test('a vertical step in the line is a cliff wall', () => {
    const w = new World(hillLevel([[0, 0], [500, 0], [500, 120], [4000, 120]]));
    const p = w.s.player;
    run(w, 60 * 2, input({ right: true }));
    expect(p.x + p.w).toBeLessThanOrEqual(500.01);
  });

  test('walking strawberries patrol over a hill instead of turning at the slope', () => {
    const w = new World(hillLevel([[0, 0], [1000, 0], [1300, 120], [1500, 120], [1800, 0], [4000, 0]], (b) => b.enemy('strawberry', 1900, 0, -1)));
    const e = w.s.enemies[0];
    e.awake = true;
    let minX = e.x;
    for (let i = 0; i < 60 * 14; i++) {
      w.step(input());
      minX = Math.min(minX, e.x);
    }
    expect(e.alive).toBe(true);
    expect(minX).toBeLessThan(1200);
  });

  test('a floating land is a cave roof from below and walkable ground on top', () => {
    const w = new World(hillLevel([[0, 0], [4000, 0]], (b) => b.land([[400, 220], [700, 300], [1000, 220]], 150)));
    const p = w.s.player;
    run(w, 20, input());
    // walk under it and jump: the head stops at the underside
    let maxTop = 0;
    for (let i = 0; i < 90; i++) {
      w.step(input({ right: p.x < 650, jump: p.x > 500 && i < 80 }));
      maxTop = Math.max(maxTop, p.y + p.h);
    }
    expect(maxTop).toBeLessThanOrEqual(150.01);
    // it is still solid ground on top
    p.x = 700 - p.w / 2;
    p.y = 400;
    p.vy = 0;
    p.vx = 0;
    run(w, 60, input());
    expect(p.grounded).toBe(true);
    expect(p.y).toBeGreaterThan(285);
  });
});
