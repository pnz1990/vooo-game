// Grape Grumblers: grumpy grape bunches that plod along, then curl up and roll at Vooo when he is
// in sight on the same level. A rolling grape cannot be bopped from the side, but from above it can.
import { DT } from '../constants';
import type { EnemyBehavior } from './index';

export const GRAPE = { sight: 300, rollSpeed: 2.9, rollTime: 1.1, windup: 0.4, rest: 1.3 } as const;

export const grapeGrumbler: EnemyBehavior = {
  w: 48,
  h: 50,
  speed: 0.8,
  think(w, e, speed) {
    const p = w.s.player;
    e.timer -= DT;
    if (e.mode === 'windup') {
      e.vx = 0;
      if (e.timer <= 0) {
        e.mode = 'roll';
        e.timer = GRAPE.rollTime;
        w.emit({ t: 'enemyHop', id: e.id });
      }
      return;
    }
    if (e.mode === 'roll') {
      e.vx = e.dir * speed * GRAPE.rollSpeed;
      if (e.timer <= 0) {
        e.mode = 'walk';
        e.timer = GRAPE.rest;
      }
      return;
    }
    e.vx = e.dir * speed;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2);
    const sameLevel = Math.abs(p.y - e.y) < 60;
    if (e.timer <= 0 && e.grounded && sameLevel && Math.abs(dx) < GRAPE.sight && p.mode === 'play') {
      e.dir = dx < 0 ? -1 : 1;
      e.mode = 'windup';
      e.timer = GRAPE.windup;
      w.emit({ t: 'throw', id: e.id, x: e.x + e.w / 2, y: e.y + e.h });
    }
  },
};
