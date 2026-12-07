// Banana Patrol: slow walkers that stop, wind up and lob slippery peels at Vooo.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { World } from '../world';
import type { EnemyState } from '../types';
import type { EnemyBehavior } from './index';

function throwPeel(w: World, e: EnemyState): void {
  const p = w.s.player;
  const sx = e.x + e.w / 2;
  const sy = e.y + e.h + 6;
  const dx = p.x + p.w / 2 - sx;
  const vx = Math.max(-340, Math.min(340, dx / 0.8));
  w.spawnProjectile('peel', sx - 14, sy, 28, 12, vx, 420, 8);
}

export const bananaPatrol: EnemyBehavior = {
  w: 34,
  h: 50,
  speed: 0.78,
  think(w, e, speed) {
    const p = w.s.player;
    if (e.mode === 'windup') {
      e.vx = 0;
      e.timer -= DT;
      if (e.timer <= 0) {
        throwPeel(w, e);
        e.mode = 'walk';
      }
    } else {
      e.vx = e.dir * speed;
    }
    if (e.mode !== 'walk') return;
    e.throwTimer -= DT;
    const dx = p.x - e.x;
    if (e.throwTimer <= 0) {
      if (p.mode === 'play' && Math.abs(dx) < 520 && Math.abs(dx) > 70 && Math.abs(p.y - e.y) < 260) {
        e.mode = 'windup';
        e.timer = 0.42;
        e.dir = dx > 0 ? 1 : -1;
        w.emit({ t: 'throw', id: e.id, x: e.x + e.w / 2, y: e.y + e.h });
      }
      e.throwTimer = randRange(w.s, 3, 5);
    }
  },
};
