// Cherry Bombs: bouncy cherries that hop toward the edge they face. Bop them from above; bump into
// them and they burst.
import { DT } from '../constants';
import { randRange } from '../rng';
import { surfaceBelow } from '../collision';
import type { EnemyBehavior } from './index';

export const cherrybomb: EnemyBehavior = {
  w: 44,
  h: 40,
  speed: 1.12,
  think(w, e, speed) {
    e.vx = e.dir * speed;
    if (!e.grounded) return;
    e.hopTimer -= DT;
    if (e.hopTimer <= 0) {
      const ahead = e.dir > 0 ? e.x + e.w + 34 : e.x - 34;
      if (surfaceBelow(w, ahead, e.y, 6)) {
        e.vy = 340;
        e.grounded = false;
        w.emit({ t: 'enemyHop', id: e.id });
      }
      e.hopTimer = randRange(w.s, 1.3, 2.5);
    }
  },
  onTouch(w, e) {
    e.alive = false;
    e.mode = 'popped';
    e.timer = 0;
    w.emit({ t: 'explode', x: e.x + e.w / 2, y: e.y + e.h / 2, r: 50, kind: 'cherry' });
    w.hurt('cherry', e.x + e.w / 2);
  },
};
