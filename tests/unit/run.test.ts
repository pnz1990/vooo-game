// Double tap a direction to run: the detector, and the faster top speed in the simulation.
import { expect, test } from 'vitest';
import { RunDetector } from '../../src/game/input';
import { World } from '../../src/sim/world';
import { PHYS } from '../../src/sim/constants';
import { flatLevel } from '../helpers/flat';

/** feed a timeline of [ms, dir] steps, sampled at 60 Hz, and return whether it ends running */
function play(steps: [number, number][]): boolean {
  const r = new RunDetector();
  let t = 0;
  let out = false;
  for (const [ms, dir] of steps) for (const end = t + ms; t < end; t += 1000 / 60) out = r.update(dir, t);
  return out;
}

test('a single press walks', () => {
  expect(play([[500, 1]])).toBe(false);
});
test('tap, release, press again quickly: runs while held', () => {
  expect(play([[100, 1], [120, 0], [400, 1]])).toBe(true);
  expect(play([[100, -1], [120, 0], [400, -1]])).toBe(true);
});
test('too slow a second press walks', () => {
  expect(play([[100, 1], [450, 0], [400, 1]])).toBe(false);
});
test('the other direction second does not run; releasing stops the run', () => {
  expect(play([[100, 1], [100, 0], [300, -1]])).toBe(false);
  expect(play([[100, 1], [100, 0], [300, 1], [500, 0]])).toBe(false);
});
test('turning straight round (no release) does not run', () => {
  expect(play([[100, 1], [300, -1]])).toBe(false);
});

test('running is faster than walking, and only while the run flag is held', () => {
  const top = (run: boolean) => {
    const w = new World(flatLevel());
    for (let f = 0; f < 120; f++) w.step({ left: false, right: true, jump: false, down: false, ...(run ? { run: true } : {}) });
    return w.s.player.vx;
  };
  expect(top(false)).toBeCloseTo(PHYS.runMax, 0);
  expect(top(true)).toBeCloseTo(PHYS.runMax * PHYS.sprintScale, 0);
});
