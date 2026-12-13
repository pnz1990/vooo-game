// Sir Floofalot: a knight of spun candy floss. He bounces around the arena in high, floaty leaps
// and lobs sticky sugar orbs that leave patches Vooo wades through slowly. His candy helmet turns
// every bop. But now and then he melts into the floss fog and is gone: sparkles gather on the
// ground where he means to come down (where Vooo stood). Step aside: he lands with a thump, dizzy
// with his visor up, and that is the moment to bop him.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { exposeBoss, rage } from './index';

export const FLOOF = { orbSpeed: 330, orbLift: 520, fog: 1.6, dizzy: 2.6, every: 5.0, dropFrom: 420 } as const;

/** Phases kept in b.aux: on his feet, gone into the fog, dropping back out of it. */
const ABOUT = 0;
const FOG = 1;
const DROP = 2;

export const floofalot: BossBehavior = {
  w: 140,
  h: 140,
  gravity: 1300,
  heavyLanding: (fall) => fall > 700,
  // (the first trip into the fog comes after a little sparring)
  startCd: 4,
  guarded: (_w, b) => (b.exposed > 0 ? null : 'helmet'),
  intangible: (b) => b.aux === FOG,
  onHit(w, b) {
    b.aux = ABOUT;
    b.cd = randRange(w.s, 2.5, 3.5);
  },
  onLand(w, b) {
    if (b.aux !== DROP) return;
    // out of the fog with a thump: dizzy, visor up
    b.aux = ABOUT;
    exposeBoss(w, b, FLOOF.dizzy);
    b.mode = 'stun';
    b.timer = FLOOF.dizzy;
    b.cd = FLOOF.every / rage(b);
    w.emit({ t: 'shockwave', x: b.x + b.w / 2, y: b.y });
  },
  brain(w, b) {
    const p = w.s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.aux === FOG) {
      // gone: hanging nowhere, until he drops onto the sparkles
      b.vx = 0;
      b.vy = floofalot.gravity * DT;
      b.cd -= DT;
      if (b.cd <= 0) {
        b.aux = DROP;
        b.x = b.toX - b.w / 2;
        b.y = w.arenaGroundY + FLOOF.dropFrom;
        b.vy = 0;
        b.mode = 'jump';
        b.grounded = false;
      }
      return;
    }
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
    if (b.cd > 0) b.cd -= DT;
    if (b.grounded && b.cd <= 0) {
      // into the fog: he will come down where Vooo stands now
      b.aux = FOG;
      b.cd = FLOOF.fog;
      b.toX = Math.max(b.minX + b.w / 2, Math.min(b.maxX - b.w / 2, p.x + p.w / 2));
      b.vx = 0;
      w.emit({ t: 'bossVanish', id: b.id, x: b.x + b.w / 2, y: b.y, toX: b.toX });
      return;
    }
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
