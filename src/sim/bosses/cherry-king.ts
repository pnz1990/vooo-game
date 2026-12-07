// Cherry King Pitt: bounces around the arena in short and big hops, and once hurt lobs pairs of
// cherry bombs that land on either side of Vooo.
import { DT } from '../constants';
import { randRange } from '../rng';
import { approach } from '../player';
import type { BossBehavior } from './index';
import { rage } from './index';

export const cherryKing: BossBehavior = {
  w: 124,
  h: 112,
  gravity: 1900,
  heavyLanding: (fall) => fall > 700,
  brain(w, b) {
    const s = w.s;
    const p = s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.mode === 'walk') {
      if (b.grounded) {
        b.vx = approach(b.vx, 0, 900 * DT);
        b.actionTimer -= DT;
        if (b.actionTimer <= 0) {
          b.dir = toPlayer < 0 ? -1 : 1;
          const big = w.rand() < 0.3;
          b.vy = big ? 760 : 520;
          b.vx = b.dir * (big ? 210 : 160) * b.speedScale * r;
          b.mode = 'jump';
          b.grounded = false;
          b.actionTimer = randRange(s, 0.35, 0.8) / r;
          w.emit({ t: 'bossJump', id: b.id });
        }
      }
      if (b.bombs && b.hp <= Math.ceil(b.maxHp / 2) + 1) {
        b.attackTimer -= DT;
        if (b.attackTimer <= 0 && b.grounded) {
          b.mode = 'windup';
          b.timer = 0.55;
          b.vx = 0;
          w.emit({ t: 'bossAttack', id: b.id, kind: 'bombs' });
        }
      }
    } else if (b.mode === 'windup') {
      b.timer -= DT;
      if (b.timer <= 0) {
        const px = p.x + p.w / 2;
        const sx = b.x + b.w / 2;
        for (const off of [-80, 80]) {
          const tx = Math.max(b.minX + 40, Math.min(b.maxX - 40, px + off));
          const t = 1.0;
          w.spawnProjectile('bomb', sx - 15, b.y + b.h, 30, 30, (tx - sx) / t, 700, 6, tx);
        }
        b.attackTimer = randRange(s, 3.4, 4.4) / r;
        b.mode = 'walk';
        b.actionTimer = 0.6;
      }
    }
  },
};
