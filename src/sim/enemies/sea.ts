// Bubble Bottom Bay's confused sea folk.
//  - Gummy Crabs scuttle sideways in quick bursts with little pauses. Bop them.
//  - Puffers swim a beat back and forth and every few seconds blow up into a spiky ball: bop
//    them only while they are deflated.
//  - Sea Urchins sit on the seabed and never move. Never land on one.
import { DT } from '../constants';
import type { EnemyBehavior } from './index';

export const PUFFER = { range: 150, period: 3.2, puffTime: 1.3, warn: 0.35 } as const;

export const gummyCrab: EnemyBehavior = {
  w: 52,
  h: 32,
  speed: 1.2,
  think(_w, e, speed) {
    // a burst of scuttling, then a short pause, again and again
    e.aux += DT;
    const phase = e.aux % 1.6;
    e.vx = phase < 1.15 ? e.dir * speed : 0;
  },
};

/** Puffed (spiky) at time t into its cycle, after a short warning swell. */
export function pufferPuffed(e: { aux: number }): boolean {
  const t = e.aux % PUFFER.period;
  return t > PUFFER.period - PUFFER.puffTime;
}

export const puffer: EnemyBehavior = {
  w: 48,
  h: 44,
  speed: 0.6,
  floating: true,
  ignoresLedges: true,
  think(_w, e, speed) {
    e.aux += DT;
    const puffed = pufferPuffed(e);
    e.mode = puffed ? 'windup' : 'walk';
    // swim to the ends of its beat and back; puffed up it only drifts
    if (e.x > e.homeX + PUFFER.range) e.dir = -1;
    else if (e.x < e.homeX - PUFFER.range) e.dir = 1;
    e.vx = puffed ? e.dir * speed * 0.15 : e.dir * speed;
    e.vy = Math.sin(e.aux * 2.1) * 22 + (e.homeY - e.y) * 0.9;
  },
  stompable: (e) => !pufferPuffed(e),
};

export const urchin: EnemyBehavior = {
  w: 44,
  h: 36,
  speed: 0,
  think(_w, e) {
    e.vx = 0;
    e.aux += DT;
  },
  stompable: () => false,
};
