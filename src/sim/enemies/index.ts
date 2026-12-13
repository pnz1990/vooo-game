// Enemy registry. Each kind supplies its size, brain and how it reacts to Vooo; the shared code
// here handles waking up, being carried by conveyors and movers, gravity, walls, ledges, lava and
// pits, so every kind gets the same predictable physics.
import { DT, PHYS, WORLD } from '../constants';
import { STEP_UP, moveBody, overlaps, surfaceBelow } from '../collision';
import type { World } from '../world';
import type { EnemyKind, EnemySpawn, EnemyState } from '../types';
import { strawbite } from './strawbite';
import { zoomer } from './zoomer';
import { cherrybomb } from './cherrybomb';
import { bananaPatrol } from './banana';
import { grapeGrumbler } from './grape';
import { lolliHopper } from './lolli';
import { flossCloud } from './floss';
import { mallo } from './mallo';
import { gummyCrab, puffer, urchin } from './sea';
import { angler, jelly, shrimp } from './deep';
import { pod } from './pod';

export interface EnemyBehavior {
  w: number;
  h: number;
  /** Walking speed relative to the level's enemySpeed. */
  speed: number;
  /** Floats instead of walking: no gravity, no ledge checks. */
  floating?: boolean;
  /** Keeps walking off ledges instead of turning around. */
  ignoresLedges?: boolean;
  /** Called once per step while awake and alive; sets vx (and vy for hops). */
  think(w: World, e: EnemyState, speed: number): void;
  /** Can Vooo bop it by landing on top right now? (default: yes) */
  stompable?(e: EnemyState): boolean;
  /** Vooo touched it without stomping. Default: it hurts him. */
  onTouch?(w: World, e: EnemyState): void;
  /** Vooo bopped it. Default: squashed. */
  onStomp?(w: World, e: EnemyState): void;
}

export const ENEMIES: Record<EnemyKind, EnemyBehavior> = {
  pod,
  strawberry: strawbite,
  zoomer,
  cherry: cherrybomb,
  banana: bananaPatrol,
  grape: grapeGrumbler,
  lolli: lolliHopper,
  floss: flossCloud,
  mallo,
  crab: gummyCrab,
  puffer,
  urchin,
  angler,
  jelly,
  shrimp,
};

export function createEnemy(e: EnemySpawn, id: number): EnemyState {
  const b = ENEMIES[e.kind];
  return {
    id,
    kind: e.kind,
    x: e.x,
    y: e.y,
    w: b.w,
    h: b.h,
    vx: 0,
    vy: 0,
    grounded: false,
    ground: null,
    dir: e.dir,
    alive: true,
    awake: false,
    mode: 'walk',
    timer: 0,
    hopTimer: 1 + ((e.x * 7) % 100) / 100,
    throwTimer: 2.5 + ((e.x * 13) % 100) / 50,
    floating: !!b.floating,
    friendly: !!e.friendly,
    homeX: e.x,
    homeY: e.y,
    aux: 0,
  };
}

export function popEnemy(w: World, e: EnemyState): void {
  e.alive = false;
  e.mode = 'popped';
  e.timer = 0;
  w.emit({ t: 'enemyPop', id: e.id, x: e.x + e.w / 2, y: e.y + e.h / 2, kind: e.kind });
}

export function updateEnemies(w: World): void {
  const s = w.s;
  const p = s.player;
  const base = w.level.enemySpeed;
  for (const e of s.enemies) {
    if (!e.alive) {
      e.timer += DT;
      continue;
    }
    if (!e.awake) {
      if (Math.abs(e.x - p.x) < WORLD.activationRange) e.awake = true;
      else continue;
    }
    const kind = ENEMIES[e.kind];
    if (e.friendly) {
      // a friend now: it stays where it is, bobbing (floaters) or hopping for joy when Vooo comes by
      e.aux += DT;
      e.timer -= DT;
      e.vx = 0;
      e.dir = p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1;
      if (e.floating) {
        e.y += (Math.sin(e.aux * 1.6 + e.homeX) * 14 + (e.homeY - e.y) * 0.8) * DT;
        continue;
      }
      if (e.grounded && e.timer <= 0 && Math.abs(p.x - e.x) < 420) {
        e.vy = 330;
        e.grounded = false;
        e.timer = 1.6 + ((e.homeX * 7) % 100) / 100;
        w.emit({ t: 'enemyHop', id: e.id });
      }
    } else if (e.floating) {
      kind.think(w, e, base * kind.speed);
      e.x += e.vx * DT;
      e.y += e.vy * DT;
      continue;
    }

    // carried by conveyors / movers
    let carryX = 0;
    if (e.grounded && e.ground) {
      if (e.ground.kind === 'conveyor') {
        const c = w.colliderById(e.ground.id);
        if (c) carryX = c.surfaceVx * DT;
      } else if (e.ground.kind === 'mover') {
        const idx = w.moverIndex(e.ground.id);
        if (idx >= 0) {
          carryX = s.movers[idx].dx;
          e.y += s.movers[idx].dy;
        }
      }
    }

    if (!e.friendly) kind.think(w, e, base * kind.speed);

    // turn around at ledges
    if (e.grounded && !kind.ignoresLedges) {
      const front = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
      // (a downhill slope drops away ahead without being a ledge)
      if (!surfaceBelow(w, front, e.y + STEP_UP, 30 + STEP_UP)) {
        e.dir = (e.dir * -1) as 1 | -1;
        if (e.mode === 'walk') e.vx = e.dir * Math.abs(e.vx);
      }
    }

    e.vy = Math.max(e.vy - PHYS.gravityDown * DT, -PHYS.maxFall);
    const res = moveBody(w, e, e.vx * DT + carryX, e.vy * DT, { dropThrough: false, snapDown: e.grounded ? 4 + Math.abs(e.vx * DT) * 1.6 : 0 });
    if ((res.hitLeft && e.dir < 0) || (res.hitRight && e.dir > 0)) e.dir = (e.dir * -1) as 1 | -1;
    if (res.landed) {
      e.vy = 0;
      e.grounded = true;
      e.ground = res.ground;
    } else {
      e.grounded = false;
      e.ground = null;
    }
    if (res.hitCeiling) e.vy = Math.min(0, e.vy);

    if (e.y < WORLD.deathY) {
      e.alive = false;
      e.mode = 'fallen';
      continue;
    }
    for (const l of w.level.lava) {
      if (overlaps(e, { x: l.x, y: l.y, w: l.w, h: l.h - 6 })) {
        popEnemy(w, e);
        break;
      }
    }
  }
}
