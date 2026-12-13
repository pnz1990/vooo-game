// Strawberry Zoomers: fast and fiery. A Zoomer trots about until it spots Vooo ahead on its own
// level, then revs in place (heels spinning, sparks flying: the tell), and bursts off at three
// times its speed in a streak of fire until it meets a wall or a ledge, or runs out of puff. Then
// it stands panting for a moment, which is the moment to bop it.
import { DT } from '../constants';
import type { EnemyBehavior } from './index';

export const ZOOM = {
  /** how far ahead (and how high) it notices Vooo */
  sight: 440,
  rise: 90,
  /** the tell: revving in place */
  rev: 0.5,
  /** the burst, as a multiple of its trot, and for how long at most */
  burst: 3.1,
  dash: 1.1,
  /** panting after a burst, and the wait before the next one */
  pant: 0.8,
  rest: 1.6,
} as const;

export const zoomer: EnemyBehavior = {
  w: 40,
  h: 42,
  speed: 1.25,
  think(w, e, speed) {
    const p = w.s.player;
    // e.aux: time until it may rev again; e.timer: time left in the current mode
    if (e.aux > 0) e.aux -= DT;
    if (e.mode === 'windup') {
      e.vx = 0;
      e.timer -= DT;
      if (e.timer <= 0) {
        e.mode = 'zoom';
        e.timer = ZOOM.dash;
        w.emit({ t: 'zoomGo', id: e.id, x: e.x + e.w / 2, y: e.y, dir: e.dir });
      }
      return;
    }
    if (e.mode === 'zoom') {
      e.timer -= DT;
      // (the shared code turns it round at a wall or a ledge: that ends the burst)
      if (e.timer <= 0 || Math.sign(e.vx) === -e.dir) {
        e.mode = 'walk';
        e.timer = ZOOM.pant;
        e.aux = ZOOM.pant + ZOOM.rest;
        e.vx = 0;
        return;
      }
      e.vx = e.dir * speed * ZOOM.burst;
      return;
    }
    // walking (panting first, after a burst)
    if (e.timer > 0) {
      e.timer -= DT;
      e.vx = 0;
      return;
    }
    e.vx = e.dir * speed;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2);
    if (e.aux <= 0 && e.grounded && p.mode === 'play' && Math.abs(dx) < ZOOM.sight && Math.abs(p.y - e.y) < ZOOM.rise && Math.sign(dx) === e.dir) {
      e.mode = 'windup';
      e.timer = ZOOM.rev;
      e.vx = 0;
      w.emit({ t: 'zoomRev', id: e.id, x: e.x + e.w / 2, y: e.y });
    }
  },
};
