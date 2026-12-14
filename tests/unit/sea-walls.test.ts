// Playtest Dec 2026 ("some parts you can just go over on the highest level, e.g. on the Challenger
// Deep"): in Challenger Deep the reef wall and the roof of the Midnight Caves rise out of the sea.
// A swimmer at the surface with every power, jumping all the way, cannot get over them: the only
// way on is down through the Lantern Gate tunnel.
import { expect, test } from 'vitest';
import { getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';

test('Challenger Deep: no swimming or leaping over the reef wall and the cave roof', () => {
  const level = getLevel(9);
  const wall = level.colliders.filter((c) => c.land && c.y + c.h > level.water! + 200).sort((a, b) => a.x - b.x)[0];
  expect(wall, 'rock rising out of the sea').toBeTruthy();
  // the rock runs on, above the surface, all the way past the caves
  const roofEnd = Math.max(...level.colliders.filter((c) => c.land && c.y + c.h > level.water! + 200).map((c) => c.x + c.w));
  expect(roofEnd - wall.x).toBeGreaterThan(9000);
  const w = new World(level);
  for (const k of Object.keys(w.s.abilities) as (keyof typeof w.s.abilities)[]) w.s.abilities[k] = true;
  w.s.enemies.length = 0;
  const p = w.s.player;
  p.x = wall.x - 250;
  p.y = level.water! - 40;
  p.vx = p.vy = 0;
  let maxX = 0;
  // ten seconds of right, jumping as often as it lets go and presses again
  for (let f = 0; f < 600; f++) {
    w.step({ left: false, right: true, jump: f % 16 < 8, down: false });
    maxX = Math.max(maxX, p.x + p.w);
  }
  expect(maxX, 'never past the wall face').toBeLessThanOrEqual(wall.x + 2);
});
