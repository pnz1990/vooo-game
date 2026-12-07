// Grapezilla: a towering grape bunch. It lumbers toward Vooo and leaps; every landing shakes loose
// grapes that bounce and roll across the arena (more of them as it gets angrier). Bop it on the head.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { rage } from './index';

export const grapezilla: BossBehavior = {
  w: 150,
  h: 150,
  gravity: 2000,
  heavyLanding: (fall) => fall > 500,
  brain(w, b) {
    const p = w.s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.mode !== 'walk') return;
    b.dir = toPlayer < 0 ? -1 : 1;
    b.vx = b.dir * 95 * b.speedScale * r;
    b.actionTimer -= DT;
    if (b.actionTimer <= 0 && b.grounded) {
      b.mode = 'jump';
      b.vy = 760;
      b.vx = Math.max(-260, Math.min(260, toPlayer * 1.0));
      b.grounded = false;
      b.actionTimer = randRange(w.s, 1.7, 2.6) / r;
      w.emit({ t: 'bossJump', id: b.id });
    }
  },
  onLand(w, b, fall) {
    if (fall < 400) return;
    // shake loose 2 to 4 grapes that bounce away in both directions
    const n = b.hp <= Math.ceil(b.maxHp / 2) ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sp = 150 + randRange(w.s, 0, 150) + Math.floor(i / 2) * 90;
      const x = b.x + b.w / 2 + side * 40 - 14;
      w.spawnProjectile('grapeshot', x, b.y + b.h * 0.7, 28, 28, side * sp, 420 + randRange(w.s, 0, 160), 4.5);
    }
    w.emit({ t: 'shockwave', x: b.x + b.w / 2, y: b.y });
  },
};
