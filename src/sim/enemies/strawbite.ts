// Strawbites: small angry strawberries that patrol back and forth. The first thing Vooo learns
// to bop.
import type { EnemyBehavior } from './index';

export const strawbite: EnemyBehavior = {
  w: 40,
  h: 42,
  speed: 1,
  think(_w, e, speed) {
    e.vx = e.dir * speed;
  },
};
