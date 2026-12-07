// Jan the Giant Strawberry: stomps around and leaps at Vooo; later shakes the ground with
// shockwaves when the variant asks for them.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { rage } from './index';

export const jan: BossBehavior = {
  w: 112,
  h: 120,
  gravity: 2100,
  brain(w, b) {
    const p = w.s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.mode !== 'walk') return;
    b.vx = b.dir * 120 * b.speedScale * r;
    b.actionTimer -= DT;
    if (b.actionTimer <= 0 && b.grounded) {
      b.mode = 'jump';
      b.dir = toPlayer < 0 ? -1 : 1;
      b.vy = 700;
      b.vx = Math.max(-230, Math.min(230, toPlayer * 1.1));
      b.grounded = false;
      b.actionTimer = randRange(w.s, 1.5, 2.7) / r;
      w.emit({ t: 'bossJump', id: b.id });
    }
  },
  onLand(w, b) {
    if (b.shockwaves && b.hp <= Math.ceil(b.maxHp * 0.6)) {
      const gy = b.y;
      w.spawnProjectile('shockwave', b.x - 26, gy, 26, 30, -300, 0, 3.2);
      w.spawnProjectile('shockwave', b.x + b.w, gy, 26, 30, 300, 0, 3.2);
      w.emit({ t: 'shockwave', x: b.x + b.w / 2, y: gy });
    }
  },
};
