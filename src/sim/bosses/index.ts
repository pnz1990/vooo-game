// Boss registry and the shared boss loop: sleeping until the arena gate closes, the intro pose,
// stun and dying states, arena bounds and landing. Each boss supplies its own brain.
import { DT, PHYS, SCORE } from '../constants';
import { moveBody } from '../collision';
import { approach } from '../player';
import type { World } from '../world';
import type { BossGuard, BossKind, BossSpawn, BossState, LevelDef } from '../types';
import { jan } from './jan';
import { cherryKing } from './cherry-king';
import { bannamageddon } from './bannamageddon';
import { grapezilla } from './grapezilla';
import { floofalot } from './floofalot';
import { kingSponge } from './sponge';
import { abyssShark } from './shark';

export interface BossBehavior {
  w: number;
  h: number;
  gravity: number;
  /** Fight logic while awake (walk, jump, windup and boss-specific modes). */
  brain(w: World, b: BossState): void;
  /** Landed after a fall of `fall` units/s. */
  onLand?(w: World, b: BossState, fall: number): void;
  /** A landing this hard shakes the screen. */
  heavyLanding?(fall: number): boolean;
  /** While this names a guard, stomps glance off: each guardian has its own way to be beaten. */
  guarded?(w: World, b: BossState): BossGuard | null;
  /** Neither hurts nor can be hurt (vanished into fog, say). */
  intangible?(b: BossState): boolean;
  /** What `cd` starts at (seconds). */
  startCd?: number;
  /** Took a hit (and lives on). */
  onHit?(w: World, b: BossState): void;
  /** Hit by a slingshot pebble, the Thorn Sword, or a shot the Acorn Shield turned back. */
  struck?(w: World, b: BossState, by: 'pebble' | 'sword' | 'shot'): void;
}

/** One hit off a guardian: stunned and knocked away, or beaten at the last. */
export function damageBoss(w: World, b: BossState, fromX: number): void {
  const s = w.s;
  if (b.invuln > 0 || b.mode === 'intro' || b.mode === 'dying' || b.mode === 'dead') return;
  b.hp--;
  b.invuln = 0.9;
  b.hitFlash = 0.35;
  // (the guard goes straight back on: every hit has to be earned again)
  if (b.exposed > 0) {
    b.exposed = 0;
    w.emit({ t: 'bossExposed', id: b.id, x: b.x + b.w / 2, y: b.y + b.h, on: false });
  }
  s.score += SCORE.bossHit;
  s.hitstop = 6;
  const away = fromX < b.x + b.w / 2 ? 1 : -1;
  b.vx = away * 200;
  if (b.hp <= 0) {
    b.mode = 'dying';
    b.timer = 1.9;
    s.score += SCORE.bossDefeat;
    for (const pr of s.projectiles) if (pr.kind !== 'peel') pr.dead = true;
    w.emit({ t: 'bossDefeat', id: b.id, x: b.x + b.w / 2, y: b.y + b.h / 2, kind: b.kind });
  } else {
    b.mode = 'stun';
    b.timer = 0.65;
    w.emit({ t: 'bossHit', id: b.id, hp: b.hp, x: b.x + b.w / 2, y: b.y + b.h });
    BOSSES[b.kind].onHit?.(w, b);
  }
}

/** Knock a guardian's guard away for a while. */
export function exposeBoss(w: World, b: BossState, time: number): void {
  if (b.exposed <= 0) w.emit({ t: 'bossExposed', id: b.id, x: b.x + b.w / 2, y: b.y + b.h, on: true });
  b.exposed = time;
}

export const BOSSES: Record<BossKind, BossBehavior> = {
  strawberry: jan,
  cherry: cherryKing,
  banana: bannamageddon,
  grape: grapezilla,
  floof: floofalot,
  sponge: kingSponge,
  shark: abyssShark,
};

export function createBoss(b: BossSpawn, id: number, level: LevelDef): BossState {
  const k = BOSSES[b.kind];
  return {
    id,
    kind: b.kind,
    x: b.x,
    y: 0,
    w: k.w,
    h: k.h,
    vx: 0,
    vy: 0,
    grounded: false,
    ground: null,
    hp: b.hp,
    maxHp: b.hp,
    dir: -1,
    mode: 'sleep',
    timer: 0,
    invuln: 0,
    actionTimer: 1.2,
    attackTimer: 2.2,
    hitFlash: 0,
    speedScale: b.speedScale ?? 1,
    shockwaves: !!b.shockwaves,
    look: b.look,
    bombs: !!b.bombs,
    missiles: !!b.missiles,
    minX: level.arena.x0 + 10,
    maxX: level.arena.x1 - 10,
    homeX: b.x,
    aux: 0,
    exposed: 0,
    cd: k.startCd ?? 0,
    toX: b.x,
  };
}

/** 1 at full health, rising toward 1.55 as the boss gets hurt. */
export function rage(b: BossState): number {
  return 1 + (1 - b.hp / b.maxHp) * 0.55;
}

export function updateBosses(w: World): void {
  const s = w.s;
  const p = s.player;
  for (const b of s.bosses) {
    if (b.mode === 'dead') continue;
    const kind = BOSSES[b.kind];
    b.invuln = Math.max(0, b.invuln - DT);
    b.hitFlash = Math.max(0, b.hitFlash - DT);
    if (b.exposed > 0 && b.mode !== 'dying') {
      b.exposed = Math.max(0, b.exposed - DT);
      if (b.exposed === 0) w.emit({ t: 'bossExposed', id: b.id, x: b.x + b.w / 2, y: b.y + b.h, on: false });
    }

    if (b.mode === 'sleep') {
      if (s.arenaActive) {
        b.mode = 'intro';
        b.timer = 1.4;
        w.emit({ t: 'bossWake', id: b.id, kind: b.kind });
      }
    } else if (b.mode === 'intro') {
      b.timer -= DT;
      b.dir = p.x < b.x ? -1 : 1;
      if (b.timer <= 0) {
        b.mode = 'walk';
        b.actionTimer = 0.8;
      }
    } else if (b.mode === 'dying') {
      b.timer -= DT;
      b.vx = approach(b.vx, 0, 600 * DT);
      if (b.timer <= 0) b.mode = 'dead';
    } else if (b.mode === 'stun') {
      b.timer -= DT;
      b.vx = approach(b.vx, 0, 700 * DT);
      if (b.timer <= 0) {
        b.mode = 'walk';
        b.actionTimer = Math.min(b.actionTimer, 0.7);
      }
    } else {
      kind.brain(w, b);
    }

    b.vy = Math.max(b.vy - kind.gravity * DT, -PHYS.maxFall);
    const wasGrounded = b.grounded;
    const fall = -b.vy;
    const res = moveBody(w, b, b.vx * DT, b.vy * DT, { dropThrough: true });
    // keep inside the arena
    if (b.x < b.minX) {
      b.x = b.minX;
      if (b.vx < 0) b.vx = b.mode === 'walk' || b.mode === 'jump' ? -b.vx : 0;
      b.dir = 1;
    } else if (b.x + b.w > b.maxX) {
      b.x = b.maxX - b.w;
      if (b.vx > 0) b.vx = b.mode === 'walk' || b.mode === 'jump' ? -b.vx : 0;
      b.dir = -1;
    }
    if (res.hitLeft || res.hitRight) b.dir = (b.dir * -1) as 1 | -1;
    if (res.landed) {
      b.vy = 0;
      b.grounded = true;
      b.ground = res.ground;
      if (!wasGrounded && fall > 300 && b.mode !== 'sleep') {
        const heavy = kind.heavyLanding ? kind.heavyLanding(fall) : true;
        w.emit({ t: 'bossLand', id: b.id, x: b.x + b.w / 2, y: b.y, heavy });
        if (b.mode === 'jump') {
          b.mode = 'walk';
          kind.onLand?.(w, b, fall);
        }
      }
    } else {
      b.grounded = false;
      b.ground = null;
    }
  }
}
