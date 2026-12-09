// The Abyssal Great White Shark: the terror of Challenger Deep. It circles the dark at a slow,
// patient cruise, then turns on Vooo: it pulls back with its eye glowing (the warning) and charges
// straight along the depth he was at. Swim up or down out of its lane. A charge that slams into
// the trench wall leaves it dazed, sinking toward the seabed: that is the moment to bop it on the
// back. From half health it charges twice before it tires.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { rage } from './index';

export const SHARK = { cruise: 90, cruiseY: 250, windup: 0.85, charge: 560, daze: 1.9, sink: 70, minY: 30, maxY: 460 } as const;

/** Phases kept in b.aux: 0 cruising, 1 dazed. b.timer runs the current phase. */
const CRUISE = 0;
const DAZED = 1;

export const abyssShark: BossBehavior = {
  w: 220,
  h: 88,
  gravity: 0,
  heavyLanding: () => false,
  brain(w, b) {
    const p = w.s.player;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    const half = b.hp <= Math.ceil(b.maxHp / 2);
    b.timer -= DT;
    if (b.mode === 'windup') {
      // the warning: it backs off a little, levels with Vooo and its eye burns
      b.vx = -b.dir * 40;
      const aim = Math.max(SHARK.minY, Math.min(SHARK.maxY, p.y + p.h / 2 - b.h / 2));
      b.vy = (aim - b.y) * 3;
      if (b.timer <= 0) {
        b.mode = 'jump';
        b.vy = 0;
        b.vx = b.dir * SHARK.charge * Math.min(r, 1.3);
        w.emit({ t: 'bossAttack', id: b.id, kind: b.kind });
      }
      return;
    }
    if (b.mode === 'jump') {
      // the charge: dead straight until the wall
      b.vy = 0;
      b.vx = b.dir * SHARK.charge * Math.min(r, 1.3);
      const hitWall = (b.dir > 0 && b.x + b.w >= b.maxX - 6) || (b.dir < 0 && b.x <= b.minX + 6);
      if (hitWall) {
        b.vx = 0;
        b.dir = (b.dir * -1) as 1 | -1;
        w.emit({ t: 'bossLand', id: b.id, x: b.dir > 0 ? b.minX : b.maxX, y: b.y + b.h / 2, heavy: true });
        // hurt badly enough it turns straight round for a second charge; otherwise it is dazed
        if (half && b.actionTimer > 0) {
          b.actionTimer = 0;
          b.mode = 'windup';
          b.timer = SHARK.windup * 0.8;
        } else {
          b.mode = 'walk';
          b.aux = DAZED;
          b.timer = SHARK.daze;
        }
      }
      return;
    }
    if (b.mode !== 'walk') return;
    if (b.aux === DAZED) {
      // dazed: it rolls a little and sinks toward the seabed, wide open from above
      b.vx = 0;
      b.vy = b.y > SHARK.minY + 4 ? -SHARK.sink : 0;
      if (b.timer <= 0) {
        b.aux = CRUISE;
        b.attackTimer = randRange(w.s, 1.6, 2.4) / r;
      }
      return;
    }
    // cruising: a slow lazy circuit of the arena, rising and dipping
    const centre = (b.minX + b.maxX) / 2;
    if (b.x + b.w / 2 > centre + 260) b.dir = -1;
    else if (b.x + b.w / 2 < centre - 260) b.dir = 1;
    b.vx = b.dir * SHARK.cruise * b.speedScale;
    const target = SHARK.cruiseY + Math.sin(w.s.time * 0.9) * 80;
    b.vy = (target - b.y) * 1.2;
    b.attackTimer -= DT;
    if (b.attackTimer <= 0) {
      b.dir = toPlayer < 0 ? -1 : 1;
      b.mode = 'windup';
      b.timer = SHARK.windup / Math.min(r, 1.25);
      b.actionTimer = half ? 1 : 0;
      w.emit({ t: 'bossJump', id: b.id });
    }
  },
};
