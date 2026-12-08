// Jumping Mallos: springy marshmallows that bound along in hops of every size and sometimes turn
// around mid-patrol for no reason at all. Bop them on the top (they make a very good trampoline).
import { DT } from '../constants';
import { randRange } from '../rng';
import { surfaceBelow } from '../collision';
import type { EnemyBehavior } from './index';

export const mallo: EnemyBehavior = {
  w: 46,
  h: 46,
  speed: 1.25,
  think(w, e, speed) {
    if (!e.grounded) return;
    e.vx = 0;
    e.hopTimer -= DT;
    if (e.hopTimer > 0) return;
    // unpredictable: a third of the time it turns around before hopping
    if (randRange(w.s, 0, 1) < 0.33) e.dir = (e.dir * -1) as 1 | -1;
    const tall = randRange(w.s, 0, 1) < 0.4;
    const ahead = e.dir > 0 ? e.x + e.w + 70 : e.x - 70;
    const safe = !!surfaceBelow(w, ahead, e.y, 10);
    e.vy = tall ? randRange(w.s, 600, 760) : randRange(w.s, 260, 380);
    e.vx = safe ? e.dir * speed * (tall ? 0.8 : 1.2) : 0;
    e.grounded = false;
    e.hopTimer = randRange(w.s, 0.15, 0.8);
    w.emit({ t: 'enemyHop', id: e.id });
  },
  onStomp(w, e) {
    e.alive = false;
    e.mode = 'squashed';
    e.timer = 0;
    // a marshmallow is a trampoline: Vooo gets an extra-high bounce off it
    w.s.player.vy = 900;
  },
};
