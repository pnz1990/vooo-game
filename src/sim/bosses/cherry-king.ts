// Cherry King Pitt: bounces around the arena in short and big hops, and once hurt lobs pairs of
// cherry bombs that land on either side of Vooo. His crown guards him: a stomp just glances off it.
// Knock it off with a slingshot pebble and for a few seconds he is only a cherry (he scrambles,
// and does not throw); every hit puts the crown back on.
import { DT } from '../constants';
import { randRange } from '../rng';
import { approach } from '../player';
import type { BossBehavior } from './index';
import { exposeBoss, rage } from './index';

export const CHERRY = { exposed: 5.5 } as const;

export const cherryKing: BossBehavior = {
  w: 124,
  h: 112,
  gravity: 1900,
  heavyLanding: (fall) => fall > 700,
  // (without the slingshot there is no way to take the crown, so it does not guard him)
  guarded: (w, b) => (w.s.abilities.slingshot && b.exposed <= 0 ? 'crown' : null),
  struck(w, b, by) {
    if (by !== 'pebble' || b.exposed > 0 || b.mode === 'intro') return;
    exposeBoss(w, b, CHERRY.exposed);
    b.mode = 'stun';
    b.timer = 0.6;
  },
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
          const big = b.exposed <= 0 && w.rand() < 0.3;
          b.vy = big ? 760 : 520;
          b.vx = b.dir * (big ? 210 : 160) * b.speedScale * r;
          b.mode = 'jump';
          b.grounded = false;
          // (crownless he scrambles in small hops and catches his breath between them)
          b.actionTimer = (b.exposed > 0 ? randRange(s, 0.9, 1.3) : randRange(s, 0.35, 0.8)) / r;
          w.emit({ t: 'bossJump', id: b.id });
        }
      }
      if (b.bombs && b.exposed <= 0 && b.hp <= Math.ceil(b.maxHp / 2) + 1) {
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
