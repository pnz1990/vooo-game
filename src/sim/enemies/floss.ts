// Cotton Candy Clouds: puffs of spun sugar that drift after Vooo. Close up they swell for a moment
// and burst. Bop one from above before it pops and it bursts harmlessly.
import { DT } from '../constants';
import type { EnemyBehavior } from './index';

export const FLOSS = { sight: 420, trigger: 90, fuse: 0.75, blast: 95, rise: 170, sink: 110 } as const;

export const flossCloud: EnemyBehavior = {
  w: 56,
  h: 44,
  speed: 0.75,
  floating: true,
  ignoresLedges: true,
  think(w, e, speed) {
    const p = w.s.player;
    const ex = e.x + e.w / 2;
    const ey = e.y + e.h / 2;
    const dx = p.x + p.w / 2 - ex;
    const dy = p.y + p.h / 2 - ey;
    e.aux += DT;
    if (e.mode === 'windup') {
      // still creeping closer while it swells: run, or bop it
      e.vx = Math.sign(dx) * speed * 0.45;
      e.vy = Math.max(-40, Math.min(40, (p.y + 6 - e.y) * 1.5));
      e.timer -= DT;
      if (e.timer <= 0) {
        e.alive = false;
        e.mode = 'popped';
        e.timer = 0;
        w.explode(ex, ey, FLOSS.blast, 'floss');
      }
      return;
    }
    const near = Math.hypot(dx, dy);
    if (near < FLOSS.trigger && p.mode === 'play') {
      e.mode = 'windup';
      e.timer = FLOSS.fuse;
      w.emit({ t: 'throw', id: e.id, x: ex, y: ey });
      return;
    }
    if (Math.abs(dx) < FLOSS.sight && p.mode === 'play') {
      e.dir = dx < 0 ? -1 : 1;
      e.vx = Math.sign(dx) * Math.min(Math.abs(dx), speed);
      // sink or rise to Vooo's level, but stay within its band of the cave
      const ty = Math.max(e.homeY - FLOSS.sink, Math.min(e.homeY + FLOSS.rise, p.y + 6));
      e.vy = Math.max(-60, Math.min(60, (ty - e.y) * 1.5));
    } else {
      e.vx = 0;
      e.vy = Math.sin(e.aux * 2) * 14 + (e.homeY - e.y) * 0.8;
    }
  },
};
