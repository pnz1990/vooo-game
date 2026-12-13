import { describe, expect, test } from 'vitest';
import { brushLean, stepBrush } from '../../src/render/brush';

describe('plants that notice Vooo', () => {
  test('a plant leans away from Vooo while he is among its stems, and not at all from afar', () => {
    // Vooo just left of a 120 px tall flower: it leans right (away), and the other way round
    expect(brushLean(980, 300, 1000, 300, 80, 120)).toBeGreaterThan(0.1);
    expect(brushLean(1020, 300, 1000, 300, 80, 120)).toBeLessThan(-0.1);
    // far away, high above or deep below: untouched
    expect(brushLean(1300, 300, 1000, 300, 80, 120)).toBe(0);
    expect(brushLean(1000, 600, 1000, 300, 80, 120)).toBe(0);
    expect(brushLean(1000, 100, 1000, 300, 80, 120)).toBe(0);
    // closer pushes harder; a tall bush bends less than a short tuft
    expect(Math.abs(brushLean(990, 300, 1000, 300, 80, 120))).toBeGreaterThan(Math.abs(brushLean(1040, 300, 1000, 300, 80, 120)));
    expect(Math.abs(brushLean(980, 300, 1000, 300, 80, 400))).toBeLessThan(Math.abs(brushLean(980, 300, 1000, 300, 80, 90)));
  });

  test('once he has passed it springs back, overshooting a little, and settles upright', () => {
    const b = { a: 0, v: 0 };
    for (let i = 0; i < 30; i++) stepBrush(b, 0.3, 1 / 60);
    expect(b.a).toBeGreaterThan(0.2);
    let min = Infinity;
    for (let i = 0; i < 240; i++) {
      stepBrush(b, 0, 1 / 60);
      min = Math.min(min, b.a);
    }
    expect(min).toBeLessThan(0); // the wobble past upright
    expect(Math.abs(b.a)).toBeLessThan(0.002);
  });
});
