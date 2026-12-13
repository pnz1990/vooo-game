// Grapezilla: a towering grape bunch. It lumbers toward Vooo and leaps; every landing shakes loose
// grapes that bounce and roll across the arena (more of them as it gets angrier). Bop it on the
// head. Every hit splits off a pair of small bunches, and sends it up the temple wall, where it
// clings out of reach of any double jump and spits grapes down: a triple jump (the Wind Boots)
// gets onto its head up there. Left alone, it lets go after a while and lands, dizzy.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { rage } from './index';

export const GRAPE = { clingAt: 150, cling: 5, spitEvery: 1.2, climb: 280, dizzy: 1.8 } as const;

/** Phases kept in b.aux: on the ground, climbing the wall, clinging to it, letting go. */
const GROUND = 0;
const CLIMB = 1;
const CLING = 2;
const FALL = 3;

/** Grapes shaken or split off it, bouncing away both ways. */
function grapes(w: Parameters<BossBehavior['brain']>[0], b: Parameters<BossBehavior['brain']>[1], n: number): void {
  for (let i = 0; i < n; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const sp = 150 + randRange(w.s, 0, 150) + Math.floor(i / 2) * 90;
    const x = b.x + b.w / 2 + side * 40 - 14;
    w.spawnProjectile('grapeshot', x, b.y + b.h * 0.7, 28, 28, side * sp, 420 + randRange(w.s, 0, 160), 4.5);
  }
}

export const grapezilla: BossBehavior = {
  w: 150,
  h: 150,
  gravity: 2000,
  heavyLanding: (fall) => fall > 500,
  onHit(w, b) {
    // it splits a little, and next it makes for the wall
    grapes(w, b, 2);
    b.aux = GROUND;
    b.cd = 1;
  },
  brain(w, b) {
    const p = w.s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    const gy = w.arenaGroundY;
    if (b.aux === CLIMB) {
      // across to the nearer wall, then straight up it
      const left = b.x + b.w / 2 < (b.minX + b.maxX) / 2;
      const atWall = left ? b.x <= b.minX + 2 : b.x + b.w >= b.maxX - 2;
      b.dir = left ? 1 : -1;
      if (!atWall) {
        b.vx = (left ? -1 : 1) * 260;
        return;
      }
      b.vx = 0;
      b.vy = GRAPE.climb + grapezilla.gravity * DT;
      if (b.y >= gy + GRAPE.clingAt) {
        b.y = gy + GRAPE.clingAt;
        b.aux = CLING;
        b.timer = GRAPE.cling;
        b.attackTimer = 0.6;
      }
      return;
    }
    if (b.aux === CLING) {
      // hanging on the wall: spitting grapes down at Vooo
      b.vx = 0;
      b.vy = grapezilla.gravity * DT;
      b.y = gy + GRAPE.clingAt;
      b.timer -= DT;
      b.attackTimer -= DT;
      if (b.attackTimer <= 0) {
        const sx = b.x + b.w / 2 - 14;
        w.spawnProjectile('grapeshot', sx, b.y + 20, 28, 28, Math.max(-320, Math.min(320, toPlayer * 0.9)), 150, 4.5);
        w.emit({ t: 'bossAttack', id: b.id, kind: b.kind });
        b.attackTimer = GRAPE.spitEvery / r;
      }
      if (b.timer <= 0) {
        // it lets go
        b.aux = FALL;
        b.mode = 'jump';
        b.vy = 0;
        b.vx = b.dir * 120;
      }
      return;
    }
    if (b.mode !== 'walk') return;
    if (b.cd > 0 && b.grounded) {
      b.cd = 0;
      b.aux = CLIMB;
      w.emit({ t: 'bossJump', id: b.id });
      return;
    }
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
    if (b.aux === FALL) {
      // down off the wall with a crash: dizzy for a moment
      b.aux = GROUND;
      b.mode = 'stun';
      b.timer = GRAPE.dizzy;
      grapes(w, b, 2);
      w.emit({ t: 'shockwave', x: b.x + b.w / 2, y: b.y });
      return;
    }
    if (fall < 400) return;
    // shake loose 2 to 4 grapes that bounce away in both directions
    grapes(w, b, b.hp <= Math.ceil(b.maxHp / 2) ? 4 : 2);
    w.emit({ t: 'shockwave', x: b.x + b.w / 2, y: b.y });
  },
};
