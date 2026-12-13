// King Neptune Sponge: a waterlogged sea-sponge monarch who rules the bay from the seabed. He
// drifts after Vooo in slow buoyant bounds, fires water jets from his trident in a fan that
// always leaves a gap to swim through, and puffs out slow homing bubbles that Vooo can bop.
// Soaked full of the sea, he is too spongy to hurt: bops just sink in. Turn one of the two drain
// valves at the arena's ends and the water is wrung out of him for a few seconds: then bop the
// crown. Every hit soaks him up again, and the valves need a moment to come round.
import { DT } from '../constants';
import { randRange } from '../rng';
import type { BossBehavior } from './index';
import { exposeBoss, rage } from './index';
import { overlaps } from '../collision';

export const SPONGE = { jetSpeed: 330, jetGap: 110, bubbles: 2, bubbleRise: 110, bubbleChase: 35, wrung: 5.5, valveCd: 2.5, valveIn: 90 } as const;

/** The two drain valves, at the arena's two ends on the seabed (centre x). */
export function spongeValves(b: { minX: number; maxX: number }): number[] {
  return [b.minX + SPONGE.valveIn, b.maxX - SPONGE.valveIn];
}

export const kingSponge: BossBehavior = {
  w: 150,
  h: 160,
  gravity: 700,
  heavyLanding: (fall) => fall > 400,
  guarded: (_w, b) => (b.exposed > 0 ? null : 'soaked'),
  // wrung out once, soaked again by the hit: the valves come round after a moment
  onHit(_w, b) {
    b.cd = SPONGE.valveCd;
  },
  brain(w, b) {
    const p = w.s.player;
    // the drain valves: touch one while he is soaked and it turns, wringing him out
    if (b.cd > 0) b.cd = Math.max(0, b.cd - DT);
    if (b.exposed <= 0 && b.cd <= 0) {
      const gy = w.arenaGroundY;
      spongeValves(b).forEach((vx, side) => {
        if (b.exposed > 0 || !overlaps(p, { x: vx - 40, y: gy, w: 80, h: 100 })) return;
        exposeBoss(w, b, SPONGE.wrung);
        b.cd = SPONGE.wrung + SPONGE.valveCd;
        w.emit({ t: 'valveTurn', x: vx, y: gy, side });
      });
    }
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);
    const r = rage(b);
    if (b.mode === 'windup') {
      b.vx = 0;
      b.timer -= DT;
      if (b.timer <= 0) {
        const dir = toPlayer < 0 ? -1 : 1;
        const cx = b.x + b.w / 2;
        // alternate: a fan of jets, then a puff of bubbles
        if (b.aux % 2 === 0) {
          // three jets at three heights; one of the four lanes (seabed, low, mid, high) is left open
          const lanes = [14, 14 + SPONGE.jetGap, 14 + SPONGE.jetGap * 2, 14 + SPONGE.jetGap * 3];
          const open = Math.floor(randRange(w.s, 0, 4)) % 4;
          lanes.forEach((y, i) => {
            if (i === open) return;
            w.spawnProjectile('jet', dir > 0 ? b.x + b.w - 10 : b.x - 50, b.y + y, 60, 26, dir * SPONGE.jetSpeed * r, 0, 4);
          });
        } else {
          const n = SPONGE.bubbles + (b.hp <= Math.ceil(b.maxHp / 2) ? 1 : 0);
          for (let i = 0; i < n; i++) {
            const pr = w.spawnProjectile('bubble', cx - 20 + (i - (n - 1) / 2) * 70, b.y + b.h - 20, 40, 40, (i - (n - 1) / 2) * 60, SPONGE.bubbleRise, 4.5);
            pr.targetX = i;
          }
        }
        b.aux++;
        w.emit({ t: 'bossAttack', id: b.id, kind: b.kind });
        b.mode = 'walk';
        b.attackTimer = randRange(w.s, 2.0, 2.9) / r;
      }
      return;
    }
    if (b.mode !== 'walk') return;
    b.dir = toPlayer < 0 ? -1 : 1;
    b.vx = b.grounded ? b.dir * 40 * b.speedScale : b.vx;
    b.attackTimer -= DT;
    b.actionTimer -= DT;
    if (b.grounded && b.attackTimer <= 0) {
      b.mode = 'windup';
      b.timer = 0.6;
      return;
    }
    if (b.grounded && b.actionTimer <= 0) {
      // a slow, buoyant bound toward Vooo
      b.mode = 'jump';
      b.vy = 520;
      const air = (2 * b.vy) / 700;
      b.vx = Math.max(-220, Math.min(220, toPlayer / air)) * b.speedScale;
      b.grounded = false;
      b.actionTimer = randRange(w.s, 1.4, 2.2) / r;
      w.emit({ t: 'bossJump', id: b.id });
    }
  },
};
