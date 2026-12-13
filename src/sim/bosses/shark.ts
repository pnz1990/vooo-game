// The Abyssal Great White Shark: the terror of Challenger Deep. It circles the dark at a slow,
// patient cruise, then turns on Vooo: it pulls back with its eye glowing (the warning) and charges
// straight along the depth he was at. Swim up or down out of its lane. A charge that slams into
// the trench wall leaves it dazed, sinking toward the seabed: that is the only moment to bop it
// on the back (its hide turns every other bop: lure it into the wall). From half health it
// winds up quicker and charges harder. (It never turns straight round for a second charge: that
// left it dazed at the far wall, further than Vooo can swim before it comes round.)
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { rage } from './index';

export const SHARK = { cruise: 90, cruiseY: 250, windup: 0.85, charge: 560, daze: 3.2, sink: 70, minY: 30, maxY: 460 } as const;

/** Phases kept in b.aux: 0 cruising, 1 dazed. b.timer runs the current phase. */
const CRUISE = 0;
const DAZED = 1;

export const abyssShark: BossBehavior = {
  w: 220,
  h: 88,
  gravity: 0,
  heavyLanding: () => false,
  // its hide turns bops, except while it reels from ramming the wall
  guarded: (_w, b) => (b.mode === 'walk' && b.aux === DAZED ? null : 'hide'),
  // a hit snaps it out of its daze: every bop needs a fresh lure
  onHit(w, b) {
    b.aux = CRUISE;
    b.attackTimer = randRange(w.s, 1.4, 2.0);
  },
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
        // (the charge's heading is kept apart from b.dir: the arena's edge flips b.dir the moment
        // the shark touches it, before it can tell it has hit the wall)
        b.toX = b.dir;
        b.vx = b.dir * SHARK.charge * Math.min(r, 1.3) * (half ? 1.15 : 1);
        w.emit({ t: 'bossAttack', id: b.id, kind: b.kind });
      }
      return;
    }
    if (b.mode === 'jump') {
      // the charge: dead straight until the wall
      const heading = b.toX < 0 ? -1 : 1;
      b.vy = 0;
      b.vx = heading * SHARK.charge * Math.min(r, 1.3) * (half ? 1.15 : 1);
      const hitWall = (heading > 0 && b.x + b.w >= b.maxX - 6) || (heading < 0 && b.x <= b.minX + 6);
      if (hitWall) {
        b.vx = 0;
        b.dir = (heading * -1) as 1 | -1;
        w.emit({ t: 'bossLand', id: b.id, x: b.dir > 0 ? b.minX : b.maxX, y: b.y + b.h / 2, heavy: true });
        b.mode = 'walk';
        b.aux = DAZED;
        b.timer = SHARK.daze;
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
      b.timer = (SHARK.windup * (half ? 0.75 : 1)) / Math.min(r, 1.25);
      w.emit({ t: 'bossJump', id: b.id });
    }
  },
};
