// A sealed stone gate must not be jumped (playtest Dec 2026: "I was able to jump over a wall that
// was protected by seals"). Every gate is shut alone in the real simulation, and Vooo runs at it
// from both sides and from several distances, jumping with every ordinary timing he has (a
// triple jump where the Wind Boots are owned by then); where the gate stands in the sea he also
// swims up to the surface at several rhythms and leaps out with timed air jumps. He must never
// reach the far side at the gate's own level or above (a lower floor passing under it, like the
// factory basement, is a separate route).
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
        for (const d of [30, 80, 150, 240, 360, 550, 800, 1100]) {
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
                if ((dir > 0 ? cx > g.x + g.w + p.w : cx < g.x - p.w) && p.y >= g.y - 40) { ok = true; break; }
              }
              if (ok) { hits.push(`dir ${dir} d ${d} f0 ${f0} delay ${delay} y ${Math.round(p.y)}`); break; }
            }
          // under water: swim up stroke after stroke (at several rhythms) toward the gate, out
          // through the surface with a leap, and on over whatever stands above it
          if (l.water !== null && w0.s.player.y < l.water)
            for (const beat of [10, 20])
              for (const air of [10, 16, 22, 30])
              for (const lead of [0, 40, 90]) {
                const w = w0.clone();
                const p = w.s.player;
                const hearts = w.s.hearts;
                let ok = false;
                let out = -1;
                for (let f = 0; f < 600; f++) {
                  // a stroke every `beat` frames in the water; once he leaps clear, Jump held and
                  // pressed afresh every `air` frames for each air jump
                  if (!p.swimming && out < 0) out = f;
                  if (p.swimming) out = -1;
                  const jump = out < 0 ? f % beat < 3 : (f - out) % air < air - 2;
                  // swim straight up first for `lead` frames, then on toward and past the gate
                  const go = f >= lead;
                  w.s.stoneGatesT[gi] = -1;
                  w.step({ left: go && dir < 0, right: go && dir > 0, jump, down: false });
                  if (w.s.hearts < hearts || p.mode !== 'play') break;
                  const cx = p.x + p.w / 2;
                  if ((dir > 0 ? cx > g.x + g.w + p.w : cx < g.x - p.w) && p.y >= g.y - 40) { ok = true; break; }
                }
                if (ok) { hits.push(`swim dir ${dir} d ${d} beat ${beat} air ${air} lead ${lead}`); break; }
              }
        }
      }
      if (hits.length) over.push(`level ${l.id} gate ${gi} at x ${Math.round(g.x)}: ${hits[0]}`);
    });
  }
  expect(over).toEqual([]);
}, 300_000);
