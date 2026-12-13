// Bannamageddon: stalks Vooo, hops, and lobs banana missiles whose landing spots are marked on the
// ground. Below half health it fires them in pairs. His thick peel is armour: stomps glance off.
// The Thorn Sword splits it, and for a few seconds he can be bopped; every hit zips it back up.
import { DT } from '../constants';
import { randRange } from '../rng';
import { approach } from '../player';
import type { BossBehavior } from './index';
import { exposeBoss, rage } from './index';

export const BANANA = { exposed: 5 } as const;

export const bannamageddon: BossBehavior = {
  w: 104,
  h: 150,
  gravity: 2100,
  // (without the sword the peel cannot be split, so it does not guard him)
  guarded: (w, b) => (w.s.abilities.sword && b.exposed <= 0 ? 'peel' : null),
  struck(w, b, by) {
    if (by !== 'sword' || b.exposed > 0 || b.mode === 'intro') return;
    exposeBoss(w, b, BANANA.exposed);
    b.mode = 'stun';
    b.timer = 0.8;
  },
  brain(w, b) {
    const s = w.s;
    const p = s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.mode === 'walk') {
      const want = Math.abs(toPlayer) > 60 ? Math.sign(toPlayer) : 0;
      if (want !== 0) b.dir = want as 1 | -1;
      b.vx = approach(b.vx, want * 105 * b.speedScale * r, 900 * DT);
      b.actionTimer -= DT;
      if (b.actionTimer <= 0 && b.grounded) {
        b.mode = 'jump';
        b.vy = 640;
        b.vx = Math.max(-200, Math.min(200, toPlayer));
        b.grounded = false;
        b.actionTimer = randRange(s, 2.2, 3.4) / r;
        w.emit({ t: 'bossJump', id: b.id });
      }
      b.attackTimer -= DT;
      if (b.missiles && b.attackTimer <= 0 && b.grounded) {
        b.mode = 'windup';
        b.timer = 0.6;
        b.vx = 0;
        w.emit({ t: 'bossAttack', id: b.id, kind: 'missiles' });
      }
    } else if (b.mode === 'windup') {
      b.timer -= DT;
      if (b.timer <= 0) {
        const px = p.x + p.w / 2;
        const sx = b.x + b.w / 2;
        const sy = b.y + b.h - 10;
        const gy = w.arenaGroundY;
        const targets = b.hp <= b.maxHp / 2 ? [px - 110, px + 110] : [px];
        for (const tx0 of targets) {
          const tx = Math.max(b.minX + 30, Math.min(b.maxX - 30, tx0));
          const t = 1.15;
          const g = 900;
          const vy = (gy - sy + 0.5 * g * t * t) / t;
          w.spawnProjectile('missile', sx - 14, sy, 28, 28, (tx - sx) / t, vy, 5, tx);
        }
        w.emit({ t: 'missile', x: sx, y: sy });
        b.attackTimer = (b.hp <= b.maxHp / 2 ? randRange(s, 1.9, 2.5) : randRange(s, 2.4, 3.0)) / Math.sqrt(r);
        b.mode = 'walk';
      }
    }
  },
};
