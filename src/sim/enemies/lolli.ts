// LolliHoppers: lollipops on a springy stick that pogo toward Vooo in tall, uneven bounces. They
// only steer while on the ground, so a hop can be read and dodged; bop them on the candy head.
import { DT } from '../constants';
import { randRange } from '../rng';
import { surfaceBelow } from '../collision';
import type { EnemyBehavior } from './index';

export const LOLLI = { sight: 520, hopVy: [430, 620] as const, hopDist: 120 } as const;

export const lolliHopper: EnemyBehavior = {
  w: 40,
  h: 60,
  speed: 1.5,
  think(w, e, speed) {
    if (!e.grounded) return; // committed to the hop
    e.vx = 0;
    e.hopTimer -= DT;
    if (e.hopTimer > 0) return;
    const p = w.s.player;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2);
    if (Math.abs(dx) < LOLLI.sight) e.dir = dx < 0 ? -1 : 1;
    // never pogo off a ledge: hop on the spot if there is no ground where it would land
    const ahead = e.dir > 0 ? e.x + e.w + LOLLI.hopDist : e.x - LOLLI.hopDist;
    const safe = !!surfaceBelow(w, ahead, e.y, 10);
    e.vy = randRange(w.s, LOLLI.hopVy[0], LOLLI.hopVy[1]);
    e.vx = safe ? e.dir * speed : 0;
    e.grounded = false;
    e.hopTimer = randRange(w.s, 0.25, 0.7);
    w.emit({ t: 'enemyHop', id: e.id });
  },
};
