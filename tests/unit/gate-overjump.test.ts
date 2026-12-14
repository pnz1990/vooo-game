// A sealed stone gate must not be jumped (playtest Dec 2026: "I was able to jump over a wall that
// was protected by seals"). Every gate is shut alone in the real simulation, and Vooo runs at it
// from both sides and from several distances, jumping with every ordinary timing he has (a
// triple jump where the Wind Boots are owned by then). He must never come down on the far side.
import { expect, test } from 'vitest';
import { allLevels } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { owned } from '../helpers/reach';
test('no sealed gate can be jumped', () => {
  const over: string[] = [];
  for (const l of allLevels()) {
    l.stoneGates.forEach((g, gi) => {
      if (g.w <= 0 || g.h <= 0) return;
      const have = owned(l, g.x);
      const base = new World(l, { abilities: { tripleJump: have.triple, slingshot: have.sling, shield: true, sword: true, bubble: false } });
      base.s.stoneGatesT.fill(0);
      base.s.stoneGatesT[gi] = -1;
      for (const e of base.s.enemies) e.alive = false;
      const hits: string[] = [];
      for (const dir of [1, -1] as const) {
        for (const d of [30, 80, 150, 240, 360]) {
          const sx = dir > 0 ? g.x - d : g.x + g.w + d;
          // settle on whatever floor is there
          const w0 = base.clone();
          const p0 = w0.s.player;
          p0.x = sx - p0.w / 2;
          p0.y = g.y + 4;
          p0.vx = 0; p0.vy = 0;
          for (let f = 0; f < 40; f++) {
            w0.s.stoneGatesT[gi] = -1;
            w0.step({ left: false, right: false, jump: false, down: false });
          }
          if (!p0.grounded || Math.abs(p0.y - g.y) > 120) continue;
          for (const f0 of [0, 4, 8, 12, 16, 22, 30])
            for (const delay of [10, 14, 18, 24]) {
              const w = w0.clone();
              const p = w.s.player;
              const n = have.triple ? 3 : 2;
              const hearts = w.s.hearts;
              let ok = false;
              for (let f = 0; f < 200; f++) {
                let jump = f >= f0;
                for (let k = 1; k < n; k++) if (f === f0 + delay * k - 1) jump = false;
                // (held shut: a floor switch by the door must not open it for him)
                w.s.stoneGatesT[gi] = -1;
                w.step({ left: dir < 0, right: dir > 0, jump, down: false });
                if (w.s.hearts < hearts || p.mode !== 'play') break;
                const cx = p.x + p.w / 2;
                if (dir > 0 ? cx > g.x + g.w + p.w : cx < g.x - p.w) { ok = true; break; }
              }
              if (ok) { hits.push(`dir ${dir} d ${d} f0 ${f0} delay ${delay} y ${Math.round(p.y)}`); break; }
            }
        }
      }
      if (hits.length) over.push(`level ${l.id} gate ${gi} at x ${Math.round(g.x)}: ${hits[0]}`);
    });
  }
  expect(over).toEqual([]);
}, 120_000);
