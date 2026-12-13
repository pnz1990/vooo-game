// Jan the Giant Strawberry: stomps around and leaps at Vooo; later shakes the ground with
// shockwaves when the variant asks for them. The Speedy Triplets (the same body, three of them in a
// row) also spit volleys of seeds along the ground: jump them, or hold up the Acorn Shield and the
// seeds fly back at them (a seed turned back is a hit).
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { damageBoss, rage } from './index';

export const TRIPLETS = { every: 3.4, windup: 0.5, seeds: 3, gap: 0.32, speed: 300, size: 16 } as const;

export const jan: BossBehavior = {
  w: 112,
  h: 120,
  gravity: 2100,
  struck(w, b, by) {
    if (by === 'shot') damageBoss(w, b, b.x + b.w / 2 + (w.s.player.x < b.x ? -1 : 1));
  },
  brain(w, b) {
    const p = w.s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.look === 'triplets') {
      if (b.mode === 'windup') {
        // a volley: the three spit one after another, low along the ground
        b.vx = 0;
        b.timer -= DT;
        const k = Math.floor(b.aux);
        if (k < TRIPLETS.seeds && b.timer <= -k * TRIPLETS.gap) {
          const mx = b.dir > 0 ? b.x + b.w : b.x - TRIPLETS.size;
          const pr = w.spawnProjectile('seed', mx, b.y + 10, TRIPLETS.size, TRIPLETS.size, b.dir * TRIPLETS.speed, 0, 3.2);
          pr.targetX = -1;
          w.emit({ t: 'spit', x: mx, y: b.y + 18, dir: b.dir });
          b.aux = k + 1;
        }
        if (b.aux >= TRIPLETS.seeds) {
          b.mode = 'walk';
          b.attackTimer = TRIPLETS.every / r;
        }
        return;
      }
      if (b.mode === 'walk' && b.grounded) {
        b.attackTimer -= DT;
        if (b.attackTimer <= 0 && Math.abs(toPlayer) > 180) {
          b.mode = 'windup';
          b.dir = toPlayer < 0 ? -1 : 1;
          b.timer = TRIPLETS.windup;
          b.aux = 0;
          w.emit({ t: 'bossAttack', id: b.id, kind: b.kind });
          return;
        }
      }
    }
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
