import { describe, expect, test } from 'vitest';
import { getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { HEN } from '../../src/sim/hen';
import { input } from '../helpers/flat';

/** From the hen's perch on Marshmallow Mountains: run west off it, jumping, with or without her. */
function leapWest(withHen: boolean) {
  const level = getLevel(7);
  const w = new World(level);
  const home = level.hens![0];
  const p = w.s.player;
  // stand on the perch just east of the hen (or, without her, where she would be)
  if (!withHen) w.s.hens[0].away = 999;
  p.x = home.x + 30;
  p.y = home.y + 2;
  p.facing = -1;
  let held = false;
  let landedY = -Infinity;
  let chest = false;
  // the isle: the chest stands on it; steer for its middle, as a player would
  const isle = level.chests.find((c) => c.heart && Math.abs(c.y - 2420) < 30)!;
  const target = isle.x + 30;
  for (let i = 0; i < 60 * 8; i++) {
    const t = i;
    w.step(input({ left: p.x + p.w / 2 > target + 10, right: p.x + p.w / 2 < target - 60 && held, jump: t > 4 && t < 22 }));
    if (w.s.hens[0].held) held = true;
    if (w.events.some((e) => e.t === 'chestOpen')) chest = true;
    if (p.grounded && t > 30) {
      landedY = p.y;
      break;
    }
    if (p.mode !== 'play') break;
  }
  return { held, landedY, chest, alive: p.mode === 'play' };
}

describe('the round hen (an easter egg on Marshmallow Mountains)', () => {
  test('holding her, Vooo floats down slowly and glides out to the isle over the gulf', () => {
    const r = leapWest(true);
    expect(r.held).toBe(true);
    expect(r.alive).toBe(true);
    expect(r.landedY).toBeGreaterThan(2400);
    expect(r.chest).toBe(true);
  });

  test('the same leap without her falls short, into the gulf', () => {
    const r = leapWest(false);
    expect(r.held).toBe(false);
    expect(r.chest).toBe(false);
    expect(r.landedY).toBeLessThan(2400);
  });

  test('she caps the fall speed while held, hops off on landing and goes back to her perch', () => {
    const level = getLevel(7);
    const w = new World(level);
    const home = level.hens![0];
    const p = w.s.player;
    p.x = home.x - p.w / 2;
    p.y = home.y + 2;
    w.step(input());
    expect(w.s.hens[0].held).toBe(true);
    p.y += 600;
    p.vy = 0;
    p.grounded = false;
    let minVy = 0;
    for (let i = 0; i < 60 && !p.grounded; i++) {
      w.step(input());
      minVy = Math.min(minVy, p.vy);
    }
    expect(minVy).toBeGreaterThanOrEqual(-HEN.fall - 1);
    for (let i = 0; i < 60 * 6 && !p.grounded; i++) w.step(input());
    w.step(input());
    expect(w.s.hens[0].held).toBe(false);
    // step off her perch, so she has somewhere to land
    p.x += 120;
    for (let i = 0; i < 60 * 3; i++) w.step(input());
    expect(w.s.hens[0].x + HEN.w / 2).toBeCloseTo(home.x, 0);
    expect(w.s.hens[0].y).toBe(home.y);
  });
});
