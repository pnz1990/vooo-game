import { describe, expect, it } from 'vitest';
import { toastHigh } from '../../src/game/toast-place';
import { getLevel } from '../../src/sim/levels';

describe('toast placement', () => {
  it('goes to the top in and just before every guardian arena', () => {
    for (let id = 1; id <= 10; id++) {
      const l = getLevel(id);
      if (!l.bosses.length) continue;
      expect(toastHigh(l, l.arena.x0 + 10)).toBe(true);
      expect(toastHigh(l, l.arena.respawnX)).toBe(true);
    }
  });

  it("stays low elsewhere, including the checkpoints on the way (Grapezilla's level)", () => {
    const l = getLevel(5);
    expect(toastHigh(l, 300)).toBe(false);
    expect(toastHigh(l, l.arena.x0 - 2000)).toBe(false);
    for (const c of l.checkpoints ?? []) {
      const x = (c as { x: number }).x;
      expect(toastHigh(l, x)).toBe(x > l.arena.x0 - 700 && x < l.arena.x1);
    }
  });
});
