import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { flatLevel, input, run } from '../helpers/flat';

/** One simulation step is 1/60 s: the game answers a press on the very step it is read. */
describe('responsiveness: no input lag in the simulation', () => {
  const settled = () => {
    const w = new World(flatLevel());
    run(w, 10, input());
    return w;
  };

  test('a jump press lifts Vooo on the same step', () => {
    const w = settled();
    w.step(input({ jump: true }));
    expect(w.s.player.vy).toBeGreaterThan(0);
    expect(w.s.player.grounded).toBe(false);
  });

  test('a run press moves Vooo on the same step, and reaches full speed within a fifth of a second', () => {
    const w = settled();
    const x0 = w.s.player.x;
    w.step(input({ right: true }));
    expect(w.s.player.x).toBeGreaterThan(x0);
    let steps = 1;
    let top = w.s.player.vx;
    for (; steps < 60; steps++) {
      w.step(input({ right: true }));
      if (w.s.player.vx <= top + 1e-6) break;
      top = w.s.player.vx;
    }
    expect(steps).toBeLessThanOrEqual(12);
  });

  test('turning around answers on the same step', () => {
    const w = settled();
    run(w, 30, input({ right: true }));
    const vx = w.s.player.vx;
    w.step(input({ left: true }));
    expect(w.s.player.vx).toBeLessThan(vx);
    expect(w.s.player.facing).toBe(-1);
  });

  test('letting go stops Vooo quickly: no ice-skating', () => {
    const w = settled();
    run(w, 30, input({ right: true }));
    const x0 = w.s.player.x;
    run(w, 30, input());
    expect(w.s.player.vx).toBe(0);
    expect(w.s.player.x - x0).toBeLessThan(60);
  });
});
