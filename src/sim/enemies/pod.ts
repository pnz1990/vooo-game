// Pea Pods sit in the grass of Berry Island. When Vooo is in sight along the ground the pod turns
// to him, its shell parts (the warning) and it spits a pea straight ahead. A pea that hits the
// Acorn Shield (held up with Down) flies back and pops the pod that spat it. Without it: jump the peas and bop
// the pod. They never walk.
import { DT } from '../constants';
import type { EnemyBehavior } from './index';

export const POD = { range: 640, rangeY: 120, every: 2.4, windup: 0.55, shot: 290, size: 16 } as const;

export const pod: EnemyBehavior = {
  w: 52,
  h: 36,
  speed: 0,
  think(w, e) {
    const p = w.s.player;
    e.vx = 0;
    e.aux += DT;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2);
    const dy = p.y - e.y;
    if (e.mode === 'windup') {
      e.timer -= DT;
      if (e.timer <= 0) {
        const mx = e.x + e.w / 2 + e.dir * (e.w / 2 + 4);
        const my = e.y + 14;
        const pr = w.spawnProjectile('seed', mx - POD.size / 2, my, POD.size, POD.size, e.dir * POD.shot, 0, 3.2);
        pr.targetX = e.id;
        w.emit({ t: 'spit', x: mx, y: my + POD.size / 2, dir: e.dir });
        e.mode = 'walk';
        e.throwTimer = POD.every;
      }
      return;
    }
    // turns to face Vooo between shots
    if (Math.abs(dx) > 8) e.dir = dx < 0 ? -1 : 1;
    e.throwTimer -= DT;
    if (e.throwTimer <= 0 && p.mode === 'play' && Math.abs(dx) < POD.range && Math.abs(dx) > 60 && Math.abs(dy) < POD.rangeY) {
      e.mode = 'windup';
      e.timer = POD.windup;
      w.emit({ t: 'throw', id: e.id, x: e.x + e.w / 2, y: e.y + e.h });
    }
  },
};
