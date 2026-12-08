// Property tests: drive every level with thousands of frames of random (but plausible) input and
// check invariants on every single frame. Catches tunnelling, NaNs, runaway entity counts,
// stuck states and scoring bugs that hand-written scenarios can miss.
import { describe, expect, test } from 'vitest';
import { allLevels } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { makeRng } from '../../src/sim/rng';
import { overlaps, solidOverlap } from '../../src/sim/collision';
import type { InputFrame, Rect } from '../../src/sim/types';

function randomPlayer(seed: number): (frame: number) => InputFrame {
  const rng = makeRng(seed);
  let hold: InputFrame = { left: false, right: true, jump: false, down: false };
  let left = 0;
  return () => {
    if (left-- <= 0) {
      const r = rng();
      hold = {
        right: r < 0.72,
        left: r >= 0.72 && r < 0.86,
        jump: rng() < 0.45,
        down: rng() < 0.06,
      };
      left = 4 + Math.floor(rng() * 30);
    }
    return hold;
  };
}

const finite = (...v: number[]) => v.every((n) => Number.isFinite(n));
const shrink = (r: Rect, k: number): Rect => ({ x: r.x + k, y: r.y + k, w: r.w - 2 * k, h: r.h - 2 * k });

for (const level of allLevels()) {
  describe(`fuzz level ${level.id}`, () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      test(`seed ${seed}: invariants hold for 7200 random frames`, () => {
        const w = new World(level, { cheat: seed % 2 === 0, maxHearts: 3 + (seed % 3), abilities: { tripleJump: seed % 3 === 0, bubble: seed === 5 } });
        const inp = randomPlayer(seed * 7919 + level.id);
        const solids = level.colliders.filter((c) => !c.oneway);
        let score = w.s.score;
        let coins = w.s.coinsTotal;
        let maxX = w.s.player.x;
        for (let f = 0; f < 7200; f++) {
          w.step(inp(f));
          const s = w.s;
          const p = s.player;
          // numbers stay sane
          expect(finite(p.x, p.y, p.vx, p.vy), `player NaN at frame ${f}`).toBe(true);
          for (const e of s.enemies) expect(finite(e.x, e.y, e.vx, e.vy), `enemy ${e.id} NaN`).toBe(true);
          for (const b of s.bosses) expect(finite(b.x, b.y, b.vx, b.vy, b.hp), `boss ${b.id} NaN`).toBe(true);
          for (const r of s.projectiles) expect(finite(r.x, r.y, r.vx, r.vy), `projectile NaN`).toBe(true);
          // the player never ends a frame inside solid level geometry
          if (p.mode === 'play') {
            const body = shrink(p, 0.75);
            // (on a slope Vooo stands where his middle meets it, so only his middle is checked there)
            const mid = { x: p.x + p.w * 0.45, y: p.y + 1, w: p.w * 0.1, h: p.h * 0.7 };
            const hit = solids.find((c) => (c.slope ? solidOverlap(mid, c) : overlaps(body, c)));
            expect(hit, `frame ${f}: player inside ${hit?.kind} at ${hit?.x},${hit?.y}`).toBeUndefined();
            expect(p.x).toBeGreaterThanOrEqual(-60);
            expect(p.x + p.w).toBeLessThanOrEqual(level.length + 0.001);
            if (s.gateLeftClosed) expect(p.x).toBeGreaterThanOrEqual(level.arena.x0 - 0.001);
            if (s.gateRightClosed && s.arenaActive) expect(p.x + p.w).toBeLessThanOrEqual(level.arena.x1 + 0.001);
          }
          // bookkeeping
          expect(s.score, `score went down at frame ${f}`).toBeGreaterThanOrEqual(score);
          expect(s.coinsTotal).toBeGreaterThanOrEqual(coins);
          // (chests add gems to the total without a gem pickup)
          expect(s.coinsTaken.filter(Boolean).length).toBeLessThanOrEqual(s.coinsTotal);
          expect(s.hearts).toBeGreaterThanOrEqual(0);
          expect(s.hearts).toBeLessThanOrEqual(s.maxHearts);
          expect(s.projectiles.length).toBeLessThan(80);
          expect(s.explosions.length).toBeLessThan(20);
          for (const b of s.bosses) expect(b.hp).toBeGreaterThanOrEqual(0);
          if (s.knockedOut) expect(s.hearts).toBe(0);
          if (s.cheat) expect(s.hearts).toBe(s.maxHearts);
          score = s.score;
          coins = s.coinsTotal;
          maxX = Math.max(maxX, p.x);
          if (s.knockedOut) w.continueFromCheckpoint();
          if (s.complete && s.completeTimer > 1) break;
        }
        // the random player always makes some progress (nothing traps the hero at the start)
        expect(maxX).toBeGreaterThan(level.spawn.x + 600);
      });
    }

    test('random runs are deterministic: same seed, same outcome', () => {
      const a = new World(level);
      const b = new World(level);
      const ia = randomPlayer(42);
      const ib = randomPlayer(42);
      for (let f = 0; f < 3000; f++) {
        a.step(ia(f));
        b.step(ib(f));
      }
      expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s));
    });
  });
}
