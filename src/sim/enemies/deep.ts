// The creatures of Challenger Deep, where the only light is the light they make.
//  - Anglerfish lurk in the dark with a lure glowing over their heads. Come too close and the lure
//    flares (a warning), then they lunge. Bop them while they lurk or tire after a lunge, never mid-lunge.
//  - Jellyfish pulse slowly up and drift down again, lighting the water around them. They sting
//    on any touch: swim around them.
//  - Sniper Shrimp sit on ledges and snap a fast bubble shot at Vooo when he is in range, after
//    raising their claw (a warning). Bop them.
import { DT } from '../constants';
import type { EnemyBehavior } from './index';

export const ANGLER = { sight: 280, sightY: 170, drift: 110, windup: 0.6, lunge: 0.65, lungeSpeed: 360, tired: 1.4 } as const;
export const JELLY = { period: 3.6, rise: 95 } as const;
export const SHRIMP = { range: 560, every: 2.6, windup: 0.55, shot: 300 } as const;

export const angler: EnemyBehavior = {
  w: 60,
  h: 46,
  speed: 0.5,
  floating: true,
  ignoresLedges: true,
  think(w, e, speed) {
    const p = w.s.player;
    e.aux += DT;
    e.timer -= DT;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2);
    const dy = p.y + p.h / 2 - (e.y + e.h / 2);
    if (e.mode === 'windup') {
      // the lure flares and the jaws gape: a moment to get out of the way
      e.vx *= 0.85;
      e.vy *= 0.85;
      if (e.timer <= 0) {
        e.mode = 'roll';
        e.timer = ANGLER.lunge;
        const d = Math.hypot(dx, dy) || 1;
        e.vx = (dx / d) * ANGLER.lungeSpeed;
        e.vy = (dy / d) * ANGLER.lungeSpeed * 0.6;
        e.dir = dx < 0 ? -1 : 1;
        w.emit({ t: 'enemyHop', id: e.id });
      }
      return;
    }
    if (e.mode === 'roll') {
      if (e.timer <= 0) {
        // tired out: it hangs in the water for a while, an easy bop
        e.mode = 'walk';
        e.timer = ANGLER.tired;
      }
      return;
    }
    // lurking: a slow drift around its home, the lure swaying
    if (e.x > e.homeX + ANGLER.drift) e.dir = -1;
    else if (e.x < e.homeX - ANGLER.drift) e.dir = 1;
    const tired = e.timer > 0;
    e.vx = e.dir * speed * (tired ? 0.3 : 1);
    e.vy = Math.sin(e.aux * 1.3) * 14 + (e.homeY - e.y) * 0.8;
    if (!tired && p.mode === 'play' && Math.abs(dx) < ANGLER.sight && Math.abs(dy) < ANGLER.sightY) {
      e.dir = dx < 0 ? -1 : 1;
      e.mode = 'windup';
      e.timer = ANGLER.windup;
      w.emit({ t: 'throw', id: e.id, x: e.x + e.w / 2, y: e.y + e.h });
    }
  },
  stompable: (e) => e.mode === 'walk',
};

/** How far through its pulse a jellyfish is (0..1): it rises in the first third, then sinks. */
export function jellyPulse(e: { aux: number; homeX: number }): number {
  return ((e.aux + e.homeX * 0.0007) % JELLY.period) / JELLY.period;
}

export const jelly: EnemyBehavior = {
  w: 42,
  h: 50,
  speed: 0.15,
  floating: true,
  ignoresLedges: true,
  think(_w, e, speed) {
    e.aux += DT;
    const u = jellyPulse(e);
    // a quick push up, then a slow drift down to where it started
    const target = e.homeY + (u < 0.3 ? (u / 0.3) * JELLY.rise : (1 - (u - 0.3) / 0.7) * JELLY.rise);
    e.vy = (target - e.y) * 3;
    if (e.x > e.homeX + 40) e.dir = -1;
    else if (e.x < e.homeX - 40) e.dir = 1;
    e.vx = e.dir * speed;
  },
  stompable: () => false,
};

export const shrimp: EnemyBehavior = {
  w: 46,
  h: 34,
  speed: 0,
  think(w, e) {
    const p = w.s.player;
    e.vx = 0;
    e.aux += DT;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2);
    const dy = p.y + p.h / 2 - (e.y + e.h * 0.6);
    if (Math.abs(dx) > 8) e.dir = dx < 0 ? -1 : 1;
    if (e.mode === 'windup') {
      e.timer -= DT;
      if (e.timer <= 0) {
        // the claw snaps: a fast bubble straight at where Vooo is now
        const d = Math.hypot(dx, dy) || 1;
        const cx = e.x + e.w / 2 + e.dir * 22;
        const cy = e.y + e.h * 0.6;
        w.spawnProjectile('snap', cx - 9, cy - 9, 18, 18, (dx / d) * SHRIMP.shot, (dy / d) * SHRIMP.shot, 3);
        w.emit({ t: 'snap', x: cx, y: cy });
        e.mode = 'walk';
        e.throwTimer = SHRIMP.every;
      }
      return;
    }
    e.throwTimer -= DT;
    if (e.throwTimer <= 0 && p.mode === 'play' && Math.abs(dx) < SHRIMP.range && Math.abs(dy) < SHRIMP.range * 0.6) {
      e.mode = 'windup';
      e.timer = SHRIMP.windup;
      w.emit({ t: 'throw', id: e.id, x: e.x + e.w / 2, y: e.y + e.h });
    }
  },
};
