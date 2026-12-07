// Sir Floofalot: a knight of spun candy floss. It bounces around the arena in high, floaty leaps
// and lobs sticky sugar orbs that leave patches Vooo wades through slowly. Bop it on the helmet.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { rage } from './index';

export const FLOOF = { orbSpeed: 330, orbLift: 520 } as const;

export const floofalot: BossBehavior = {
  w: 140,
  h: 140,
  gravity: 1300,
  heavyLanding: (fall) => fall > 700,
  brain(w, b) {
    const p = w.s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.mode === 'windup') {
      b.vx = 0;
      b.timer -= DT;
      if (b.timer <= 0) {
        // lob one to three orbs in a fan toward Vooo
        const n = b.hp <= Math.ceil(b.maxHp / 2) ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const spread = (i - (n - 1) / 2) * 90;
          const dist = Math.max(-560, Math.min(560, toPlayer + spread));
          const vy = FLOOF.orbLift;
          const t = (2 * vy) / 1100;
          w.spawnProjectile('sticky', b.x + b.w / 2 - 14, b.y + b.h * 0.75, 28, 28, dist / t, vy, 7);
        }
        w.emit({ t: 'bossAttack', id: b.id, kind: b.kind });
        b.mode = 'walk';
        b.attackTimer = randRange(w.s, 2.2, 3.2) / r;
      }
      return;
    }
    if (b.mode !== 'walk') return;
    b.dir = toPlayer < 0 ? -1 : 1;
    b.vx = b.grounded ? 0 : b.vx;
    b.attackTimer -= DT;
    b.actionTimer -= DT;
    if (b.grounded && b.attackTimer <= 0) {
      b.mode = 'windup';
      b.timer = 0.55;
      return;
    }
    if (b.grounded && b.actionTimer <= 0) {
      // a big floaty bound, landing near where Vooo is now
      b.mode = 'jump';
      b.vy = 820;
      const air = (2 * b.vy) / 1300;
      b.vx = Math.max(-340, Math.min(340, toPlayer / air)) * b.speedScale;
      b.grounded = false;
      b.actionTimer = randRange(w.s, 0.9, 1.6) / r;
      w.emit({ t: 'bossJump', id: b.id });
    }
  },
};
