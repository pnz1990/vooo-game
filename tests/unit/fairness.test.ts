import { describe, expect, test } from 'vitest';
import { getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';

// Is every guardian fair to a person at the controls? Not a matter of taste: each way a guardian
// can hurt Vooo must be readable in time to react (human reaction is about a quarter second, and a
// dodge takes a little more). Vooo stands still at spots across each arena for 40 seconds, so every
// attack eventually reaches him; for each hit we measure the warning he had:
//  - a thrown or spat thing: from the tell before it left (a windup, a jump, an attack cry), or from
//    its launch if there was none, to the hit;
//  - a shockwave: from the guardian's visible jump to the wave reaching him;
//  - a blast: from the tell before the bomb or missile that made it;
//  - a fast body blow (a charge, a dash, a leap onto him): from the tell before it.
// A guardian simply walking into a Vooo who stands still is always in plain sight and is not counted.
const MIN = { thrown: 0.45, wave: 0.35, charge: 0.4 };

function warnings(id: number) {
  const level = getLevel(id);
  const a = level.arena;
  const out: { kind: string; warn: number; at: number }[] = [];
  for (const fx of [0.15, 0.35, 0.5, 0.65, 0.85]) {
    const w = new World(level, { cheat: false, score: 0, containerAvailable: true });
    const p = w.s.player;
    p.x = a.x0 + (a.x1 - a.x0) * fx;
    p.y = 2000;
    const idle = { left: false, right: false, jump: false, down: false };
    for (let i = 0; i < 5; i++) w.step(idle);
    let tell = -99;
    const lastMode = new Map<number, string>();
    const born = new Map<number, { t: number; tell: number }>();
    // per guardian: when its current leap or charge began, and whether Vooo was clear of it then
    const move = new Map<number, { t: number; clear: boolean }>();
    let gone: { x: number; t: number; tell: number }[] = [];
    let prevProj = new Map<number, { x: number }>();
    for (let f = 0; f < 60 * 40; f++) {
      w.s.hearts = w.s.maxHearts;
      w.s.knockedOut = false;
      w.step(idle);
      const t = f / 60;
      for (const b of w.s.bosses) {
        if (b.mode === 'windup' && lastMode.get(b.id) !== 'windup') tell = t;
        const fast = Math.abs(b.vx) > 380 || b.mode === 'jump';
        const was = move.get(b.id);
        if (fast && !was) {
          const gap = Math.max(b.x - (p.x + p.w), p.x - (b.x + b.w));
          move.set(b.id, { t: Math.min(t, tell + 1.5 > t ? tell : t), clear: gap > 30 });
        } else if (!fast) move.delete(b.id);
        lastMode.set(b.id, b.mode);
      }
      // projectiles that are gone this frame (burst into a blast, perhaps): remember where and when told
      gone = [];
      for (const [pid, q] of prevProj) if (!w.s.projectiles.some((x) => x.id === pid)) gone.push({ x: q.x, ...born.get(pid)! });
      prevProj = new Map(w.s.projectiles.map((q) => [q.id, { x: q.x + q.w / 2 }]));
      // (an attack that follows its own windup is told by the windup's start, not by the attack itself)
      for (const e of w.events) if (e.t === 'bossJump' || (e.t === 'bossAttack' && t - tell > 1.5)) tell = t;
      for (const pr of w.s.projectiles) if (!born.has(pr.id)) born.set(pr.id, { t, tell });
      for (const e of w.events) {
        if (e.t !== 'hurt') continue;
        if (e.cause === 'boss') {
          const b = w.s.bosses.reduce((m, x) => (Math.abs(x.x + x.w / 2 - e.x) < Math.abs(m.x + m.w / 2 - e.x) ? x : m));
          // a charge or dash, or a leap that comes down on him
          const m = move.get(b.id);
          if (m?.clear) out.push({ kind: 'charge', warn: t - m.t, at: fx });
        } else if (e.cause === 'shockwave') out.push({ kind: 'wave', warn: t - tell, at: fx });
        else if (e.cause === 'explosion') {
          // the bomb or missile that burst: told before it left (or its launch)
          const src = gone.sort((u, v) => Math.abs(u.x - e.x) - Math.abs(v.x - e.x))[0];
          if (src) out.push({ kind: 'thrown', warn: t - (src.t - src.tell < 1.5 ? src.tell : src.t), at: fx });
        }
        else {
          let best = Infinity;
          let from = t;
          for (const pr of w.s.projectiles) {
            const d = Math.abs(pr.x + pr.w / 2 - e.x);
            const bo = born.get(pr.id);
            if (d < best && bo) {
              best = d;
              from = bo.t - bo.tell < 1.5 ? bo.tell : bo.t;
            }
          }
          out.push({ kind: 'thrown', warn: t - from, at: fx });
        }
      }
    }
  }
  return out;
}

describe('every guardian is fair: each attack is readable in time to react', () => {
  for (const id of [1, 2, 3, 4, 5, 6, 8, 9]) {
    test(`${getLevel(id).bosses.map((b) => b.name).join(', ')} (level ${id})`, () => {
      const ws = warnings(id);
      // (every guardian really does reach a Vooo who stands still, so this is no empty pass)
      expect(ws.length).toBeGreaterThan(0);
      for (const x of ws) expect(x.warn, `${x.kind} hit Vooo standing at ${x.at} of the arena with only ${x.warn.toFixed(2)} s of warning`).toBeGreaterThanOrEqual(MIN[x.kind as keyof typeof MIN]);
    });
  }
});
