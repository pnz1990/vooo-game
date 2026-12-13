import { expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { flatLevel, input } from '../helpers/flat';

test('a lift rising under a ceiling does not carry Vooo up into the rock, nor throw him sideways', () => {
  const level = flatLevel((b) => {
    // a lift rising from the floor to 400, under a rock ceiling whose underside is at 300
    b.path(600, 20, 600, 400, 4, 0, 160, 'raft');
    b.rock(450, 300, 300, 300);
  }, 1400);
  const w = new World(level);
  const p = w.s.player;
  p.x = 590 - p.w / 2;
  p.y = 40;
  let maxJump = 0;
  for (let i = 0; i < 60 * 6; i++) {
    const [x, y] = [p.x, p.y];
    w.step(input());
    maxJump = Math.max(maxJump, Math.abs(p.x - x), Math.abs(p.y - y));
    expect(p.y + p.h).toBeLessThanOrEqual(300 + 1);
  }
  expect(maxJump).toBeLessThan(40);
});
