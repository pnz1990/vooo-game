import { describe, expect, test } from 'vitest';
import { getLevel } from '../../src/sim/levels';
import { moverPosition } from '../../src/sim/hazards';

// Rafts and lifts in a row must keep time together: if their periods differ, their meeting drifts
// and for long stretches (a minute, at 3.4 s against 3.6 s) the hop between them is impossible,
// which a player can only read as "stuck". Whenever you arrive, the next hand-off is in one cycle.
describe('consecutive rafts hand off every cycle', () => {
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    test(`level ${id}`, () => {
      const level = getLevel(id);
      const rafts = level.movers.filter((m) => m.path && m.path.ay === m.path.by).sort((a, b) => a.path!.ax - b.path!.ax);
      for (let i = 0; i + 1 < rafts.length; i++) {
        const a = rafts[i];
        const b = rafts[i + 1];
        const pa = a.path!;
        const pb = b.path!;
        // a pair in a row: the second starts a short hop beyond where the first ends
        const gapAtBest = Math.min(pb.ax, pb.bx) - Math.max(pa.ax, pa.bx) - (a.w + b.w) / 2;
        if (gapAtBest > 300 || Math.min(pb.ax, pb.bx) < Math.max(pa.ax, pa.bx) || Math.abs(pa.ay - pb.ay) > 200) continue;
        const cycle = Math.max(pa.period, pb.period);
        for (let t0 = 0; t0 < 120; t0 += 0.5) {
          let best = Infinity;
          for (let t = t0; t < t0 + cycle + 0.1; t += 1 / 30) {
            const ra = moverPosition(a, t);
            const rb = moverPosition(b, t);
            best = Math.min(best, rb.x - (ra.x + a.w));
          }
          expect(best, `rafts at ${pa.ax} and ${pb.ax}, arriving at ${t0}s`).toBeLessThan(180);
        }
      }
    });
  }
});
