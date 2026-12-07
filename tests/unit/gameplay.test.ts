import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { PLAYER, SCORE } from '../../src/sim/constants';
import { flatLevel, input, run } from '../helpers/flat';
import type { SimEvent } from '../../src/sim/types';

const idle = input();
const right = input({ right: true });

function collect(w: World, frames: number, inp: Parameters<typeof run>[2]): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < frames; i++) {
    w.step(typeof inp === 'function' ? inp(i) : inp);
    out.push(...w.events);
  }
  return out;
}

/** Drop the player from above onto whatever is below x. */
function dropOnto(w: World, x: number, y: number) {
  const p = w.s.player;
  p.x = x - p.w / 2;
  p.y = y;
  p.vy = -200;
  p.vx = 0;
  p.grounded = false;
  p.ground = null;
}

/** Hold right until something happens, then let go. */
function rightUntil(w: World, frames: number, stop: (e: SimEvent) => boolean): SimEvent[] {
  const out: SimEvent[] = [];
  let stopped = false;
  for (let i = 0; i < frames; i++) {
    w.step(stopped ? idle : right);
    out.push(...w.events);
    if (w.events.some(stop)) stopped = true;
  }
  return out;
}

/** Walk into the arena, then wait for the boss intro to finish. */
function enterArena(w: World) {
  let guard = 0;
  while (!w.s.arenaActive && guard++ < 1000) w.step(right);
  w.s.player.invuln = 999;
  run(w, 100, idle);
}

describe('enemies', () => {
  test('stomping a strawberry defeats it, bounces VOOO and scores 100', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 400)));
    run(w, 2, idle);
    const e = w.s.enemies[0];
    e.awake = true;
    dropOnto(w, e.x + e.w / 2, 120);
    const ev = collect(w, 30, idle);
    expect(e.alive).toBe(false);
    expect(e.mode).toBe('squashed');
    expect(ev.some((x) => x.t === 'stomp')).toBe(true);
    expect(w.s.score).toBe(SCORE.stomp);
    expect(w.s.player.mode).toBe('play');
    expect(w.s.lives).toBe(PLAYER.startLives);
  });

  test('chained stomps without touching the ground double the score', () => {
    const w = new World(flatLevel((b) => {
      b.enemy('strawberry', 400);
      b.enemy('strawberry', 400);
    }));
    run(w, 2, idle);
    const [a, b2] = w.s.enemies;
    a.awake = b2.awake = true;
    dropOnto(w, a.x + a.w / 2, 120);
    run(w, 20, idle);
    expect(a.alive).toBe(false);
    // second enemy: freeze it under the bouncing player
    b2.x = w.s.player.x;
    b2.vx = 0;
    run(w, 60, idle);
    expect(b2.alive).toBe(false);
    expect(w.s.score).toBe(SCORE.stomp + SCORE.stomp * 2);
  });

  test('running into an enemy costs a life and the enemy pops', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 600)));
    const ev = collect(w, 240, right);
    expect(ev.some((x) => x.t === 'death')).toBe(true);
    expect(w.s.lives).toBe(PLAYER.startLives - 1);
    expect(w.s.enemies[0].alive).toBe(false);
  });

  test('cherries explode when they hit VOOO', () => {
    const w = new World(flatLevel((b) => b.enemy('cherry', 600)));
    const ev = collect(w, 240, right);
    expect(ev.some((x) => x.t === 'explode' && x.kind === 'cherry')).toBe(true);
  });

  test('walkers turn around at ledges instead of falling', () => {
    const lvl = flatLevel(undefined, 3000);
    lvl.colliders = lvl.colliders.filter((c) => c.kind !== 'ground');
    lvl.colliders.push({ id: 900, kind: 'ground', x: 0, y: -400, w: 300, h: 400, oneway: false, surfaceVx: 0 });
    lvl.colliders.push({ id: 901, kind: 'ground', x: 500, y: -400, w: 300, h: 400, oneway: false, surfaceVx: 0 });
    lvl.enemies = [{ kind: 'strawberry', x: 600, y: 2, dir: 1 }];
    lvl.spawn = { x: 60, y: 40 };
    const w = new World(lvl);
    const e = w.s.enemies[0];
    e.awake = true;
    for (let i = 0; i < 1800; i++) {
      w.step(idle);
      expect(e.alive).toBe(true);
      expect(e.x).toBeGreaterThanOrEqual(500 - 3);
      expect(e.x + e.w).toBeLessThanOrEqual(800 + 3);
    }
  });

  test('platform enemies patrol their platform', () => {
    const w = new World(flatLevel((b) => {
      b.plat(400, 150, 160);
      b.enemy('strawberry', 450, 150);
    }));
    const e = w.s.enemies[0];
    e.awake = true;
    for (let i = 0; i < 1200; i++) {
      w.step(idle);
      expect(e.y).toBe(150);
    }
  });

  test('enemies stay asleep until VOOO approaches', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 3500), 4000));
    const x0 = w.s.enemies[0].x;
    run(w, 200, idle);
    expect(w.s.enemies[0].x).toBe(x0);
    expect(w.s.enemies[0].awake).toBe(false);
  });

  test('bananas throw peels that land and make the floor slippery', () => {
    const w = new World(flatLevel((b) => b.enemy('banana', 500)));
    const e = w.s.enemies[0];
    e.awake = true;
    e.throwTimer = 0.01;
    const ev = collect(w, 120, idle);
    expect(ev.some((x) => x.t === 'throw')).toBe(true);
    const peel = w.s.projectiles.find((p) => p.kind === 'peel');
    expect(peel).toBeTruthy();
    expect(peel!.landed).toBe(true);
    // walking onto the peel triggers a slip
    const ev2 = collect(w, 200, right);
    expect(ev2.some((x) => x.t === 'slip')).toBe(true);
  });
});

describe('lives, respawn and game over', () => {
  test('falling into a pit loses a life and respawns on safe ground', () => {
    const lvl = flatLevel(undefined, 3000);
    lvl.colliders = lvl.colliders.filter((c) => c.kind !== 'ground');
    lvl.colliders.push({ id: 900, kind: 'ground', x: 0, y: -400, w: 600, h: 400, oneway: false, surfaceVx: 0 });
    lvl.colliders.push({ id: 901, kind: 'ground', x: 900, y: -400, w: 600, h: 400, oneway: false, surfaceVx: 0 });
    const w = new World(lvl);
    const ev = rightUntil(w, 400, (e) => e.t === 'death');
    expect(ev.some((x) => x.t === 'death' && x.cause === 'pit')).toBe(true);
    expect(ev.some((x) => x.t === 'respawn')).toBe(true);
    expect(w.s.lives).toBe(2);
    run(w, 60, idle);
    const p = w.s.player;
    expect(p.mode).toBe('play');
    expect(p.grounded).toBe(true);
    expect(p.y).toBe(0);
    expect(p.x + p.w + 26).toBeLessThanOrEqual(600);
  });

  test('respawning grants temporary invulnerability', () => {
    const lvl = flatLevel(undefined, 3000);
    lvl.colliders = lvl.colliders.filter((c) => c.kind !== 'ground');
    lvl.colliders.push({ id: 900, kind: 'ground', x: 0, y: -400, w: 600, h: 400, oneway: false, surfaceVx: 0 });
    const w = new World(lvl);
    let respawned = false;
    for (let i = 0; i < 600 && !respawned; i++) {
      w.step(w.s.player.mode === 'play' && w.s.deaths === 0 ? right : idle);
      respawned = w.events.some((e) => e.t === 'respawn');
    }
    expect(respawned).toBe(true);
    expect(w.s.player.invuln).toBeCloseTo(PLAYER.respawnInvuln, 5);
  });

  test('lava kills and the respawn point is never next to lava', () => {
    const w = new World(flatLevel((b) => {
      b.lava(800, 900);
    }));
    // the lava rect overlaps the ground here; make it a real gap
    w.level.colliders.forEach((c) => {
      if (c.kind === 'ground') c.w = 800;
    });
    const ev = rightUntil(w, 400, (e) => e.t === 'death');
    expect(ev.some((x) => x.t === 'death' && x.cause === 'lava')).toBe(true);
    run(w, 120, idle);
    const p = w.s.player;
    expect(p.x + p.w / 2).toBeLessThan(800 - 110);
  });

  test('invulnerability after respawn protects from enemies', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 300)));
    const p = w.s.player;
    p.invuln = 2;
    const e = w.s.enemies[0];
    e.awake = true;
    e.x = p.x + 10;
    run(w, 5, idle);
    expect(p.mode).toBe('play');
    expect(w.s.lives).toBe(PLAYER.startLives);
  });

  test('three deaths end the game', () => {
    const lvl = flatLevel(undefined, 3000);
    lvl.colliders = lvl.colliders.filter((c) => c.kind !== 'ground');
    lvl.colliders.push({ id: 900, kind: 'ground', x: 0, y: -400, w: 400, h: 400, oneway: false, surfaceVx: 0 });
    const w = new World(lvl);
    const ev = collect(w, 2000, right);
    expect(ev.filter((x) => x.t === 'death').length).toBe(3);
    expect(ev.some((x) => x.t === 'gameOver')).toBe(true);
    expect(w.s.gameOver).toBe(true);
    expect(w.s.lives).toBe(0);
  });

  test('the 999 cheat gives 999 lives', () => {
    const w = new World(flatLevel());
    w.activateCheat();
    expect(w.s.lives).toBe(999);
    expect(w.events.some((e) => e.t === 'cheat')).toBe(true);
  });
});

describe('pickups', () => {
  test('coins are collected once and score 10 each', () => {
    const w = new World(flatLevel((b) => b.coinRow(300, 30, 5)));
    run(w, 200, right);
    expect(w.s.coins).toBe(5);
    expect(w.s.score).toBe(5 * SCORE.coin);
    run(w, 200, input({ left: true }));
    expect(w.s.coins).toBe(5);
  });

  test('every 100 coins grants an extra life', () => {
    const w = new World(flatLevel((b) => b.coinRow(300, 30, 100, 30), 6000));
    const ev = collect(w, 900, right);
    expect(w.s.coins).toBe(100);
    expect(ev.some((x) => x.t === 'oneUp')).toBe(true);
    expect(w.s.lives).toBe(PLAYER.startLives + 1);
  });

  test('hearts give an extra life', () => {
    const w = new World(flatLevel((b) => b.heart(300, 30)));
    run(w, 100, right);
    expect(w.s.lives).toBe(PLAYER.startLives + 1);
  });
});

describe('level 5 hazards', () => {
  test('conveyors carry VOOO', () => {
    const w = new World(flatLevel((b) => b.conveyor(0, 24, 1000, 90)));
    run(w, 20, idle);
    const x0 = w.s.player.x;
    run(w, 60, idle);
    expect(w.s.player.x - x0).toBeCloseTo(90, 0);
    expect(w.s.player.y).toBe(24);
  });

  test('syrup slows VOOO down', () => {
    const w = new World(flatLevel((b) => b.syrup(0, 2000)));
    run(w, 120, right);
    expect(Math.abs(w.s.player.vx)).toBeLessThan(275 * 0.5);
    expect(w.s.player.inSyrup).toBe(true);
  });

  test('swinging hooks carry the rider through a full swing', () => {
    const w = new World(flatLevel((b) => b.swing(400, 330, 280, 0.55, 1.55, 0, 100), 3000));
    // place the player on the hook
    run(w, 1, idle);
    const m = w.s.movers[0];
    const p = w.s.player;
    p.x = m.x + 30;
    p.y = m.y + 16 + 1;
    p.vy = 0;
    run(w, 3, idle);
    expect(p.ground?.kind).toBe('mover');
    for (let i = 0; i < 600; i++) {
      w.step(idle);
      const mm = w.s.movers[0];
      expect(p.ground?.kind).toBe('mover');
      expect(p.y).toBeCloseTo(mm.y + 16, 5);
    }
  });

  test('slicers hurt only while spinning', () => {
    const w = new World(flatLevel((b) => b.slicer(117, 30, 30, 1, 1, 0)));
    // phase 0 -> on at t=0
    run(w, 2, idle);
    expect(w.s.player.mode).toBe('dead');

    const w2 = new World(flatLevel((b) => b.slicer(117, 30, 30, 1, 1, 1.0)));
    // phase 1.0 -> off for the first second
    run(w2, 20, idle);
    expect(w2.s.player.mode).toBe('play');
  });

  test('crumbling crates drop after being stood on and come back', () => {
    const w = new World(flatLevel((b) => b.crumble(60, 120, 120)));
    const p = w.s.player;
    p.y = 150;
    run(w, 20, idle);
    expect(p.y).toBe(120);
    run(w, 60, idle);
    expect(w.s.crumbles[0].stage).toBe('fallen');
    expect(p.y).toBe(0);
    // step away so it can come back
    run(w, 60, right);
    run(w, 240, idle);
    expect(w.s.crumbles[0].stage).toBe('solid');
  });

  test('barrels can be stomped but hurt from the side', () => {
    const w = new World(flatLevel((b) => b.barrels(700, 0, -1, 100, 99.99)));
    const ev = collect(w, 400, idle);
    expect(ev.some((x) => x.t === 'barrelSpawn')).toBe(true);
    expect(ev.some((x) => x.t === 'death' && x.cause === 'barrel')).toBe(true);

    const w2 = new World(flatLevel((b) => b.barrels(700, 0, -1, 100, 99.99)));
    w2.step(idle);
    const barrel = w2.s.projectiles.find((p) => p.kind === 'barrel')!;
    dropOnto(w2, barrel.x + barrel.w / 2, 150);
    barrel.vx = 0;
    const ev2 = collect(w2, 40, idle);
    expect(ev2.some((x) => x.t === 'stomp' && x.kind === 'barrel')).toBe(true);
    expect(w2.s.player.mode).toBe('play');
  });
});

describe('boss fights', () => {
  function arenaLevel(kind: 'strawberry' | 'cherry' | 'banana', extra: Record<string, unknown> = {}) {
    return flatLevel((b) => {
      b.arena(1000, 1900);
      b.boss({ kind, x: 1600, hp: kind === 'banana' ? 10 : 5, ...extra });
      b.goal(2200);
    }, 2600);
  }

  test('entering the arena closes the gate and wakes the boss', () => {
    const w = new World(arenaLevel('strawberry'));
    const ev = collect(w, 300, right);
    expect(ev.some((e) => e.t === 'arenaEnter')).toBe(true);
    expect(ev.some((e) => e.t === 'bossWake')).toBe(true);
    expect(w.s.gateLeftClosed).toBe(true);
    // cannot walk back out
    run(w, 400, input({ left: true }));
    expect(w.s.player.x).toBeGreaterThanOrEqual(1000);
  });

  for (const kind of ['strawberry', 'cherry', 'banana'] as const) {
    test(`${kind} boss takes exactly one hit per stomp, then is defeated and the gate opens`, () => {
      const w = new World(arenaLevel(kind, { shockwaves: true, bombs: true, missiles: true }));
      enterArena(w);
      const b = w.s.bosses[0];
      let hits = 0;
      let rounds = 0;
      while (b.mode !== 'dying' && b.mode !== 'dead' && rounds++ < 40) {
        // wait until the boss can be hurt, then drop VOOO right on its head
        let wait = 0;
        while ((b.invuln > 0 || b.mode === 'intro' || b.mode === 'stun') && wait++ < 600) w.step(idle);
        w.s.player.invuln = 5; // keep the test about the boss, not dodging
        w.s.projectiles.length = 0;
        dropOnto(w, b.x + b.w / 2, b.y + b.h - 18);
        const before = b.hp;
        const ev = collect(w, 1, idle);
        if (ev.some((e) => e.t === 'bossHit' || e.t === 'bossDefeat')) {
          hits++;
          expect(b.hp).toBe(before - 1);
        }
        // landing on the boss again while invulnerable must not count
        if ((b.mode as string) === 'dying') break;
        expect(b.invuln).toBeGreaterThan(0);
        dropOnto(w, b.x + b.w / 2, b.y + b.h - 18);
        const ev2 = collect(w, 12, idle);
        expect(ev2.some((e) => e.t === 'bossHit')).toBe(false);
      }
      expect(hits).toBe(b.maxHp);
      expect(w.s.score).toBe(b.maxHp * SCORE.bossHit + SCORE.bossDefeat);
      run(w, 200, idle);
      expect(b.mode).toBe('dead');
      expect(w.s.arenaCleared).toBe(true);
      expect(w.s.gateRightClosed).toBe(false);
      // walk to the flag
      const ev = collect(w, 600, right);
      expect(ev.some((e) => e.t === 'levelComplete')).toBe(true);
      expect(w.s.complete).toBe(true);
    });
  }

  test('the goal is locked until the boss is defeated', () => {
    const w = new World(arenaLevel('strawberry'));
    w.s.player.invuln = 999;
    run(w, 1200, right);
    expect(w.s.complete).toBe(false);
    expect(w.s.player.x + w.s.player.w).toBeLessThanOrEqual(1900);
  });

  test('touching a boss from the side costs a life and respawns inside the arena', () => {
    const w = new World(arenaLevel('strawberry'));
    const ev = rightUntil(w, 900, (e) => e.t === 'death');
    expect(ev.some((e) => e.t === 'death' && e.cause === 'boss')).toBe(true);
    run(w, 120, idle);
    expect(w.s.player.mode).toBe('play');
    expect(w.s.player.x).toBeGreaterThanOrEqual(1000);
    expect(w.s.player.x).toBeLessThan(1200);
  });

  test('strawberry king shockwaves travel along the floor and hurt', () => {
    const w = new World(arenaLevel('strawberry', { shockwaves: true }));
    enterArena(w);
    const b = w.s.bosses[0];
    b.hp = 2;
    b.mode = 'jump';
    b.vy = 400;
    b.grounded = false;
    w.s.player.invuln = 0;
    const ev = collect(w, 60, idle);
    expect(ev.some((e) => e.t === 'shockwave')).toBe(true);
    expect(w.s.projectiles.filter((p) => p.kind === 'shockwave').length).toBeGreaterThan(0);
  });

  test('banana boss fires missiles that explode on the ground', () => {
    const w = new World(arenaLevel('banana', { missiles: true }));
    enterArena(w);
    const b = w.s.bosses[0];
    b.attackTimer = 0;
    w.s.player.invuln = 999;
    const ev = collect(w, 200, idle);
    expect(ev.some((e) => e.t === 'missile')).toBe(true);
    expect(ev.some((e) => e.t === 'explode' && e.kind === 'missile')).toBe(true);
  });

  test('cherry boss lobs bombs at low health', () => {
    const w = new World(arenaLevel('cherry', { bombs: true }));
    enterArena(w);
    const b = w.s.bosses[0];
    b.hp = 2;
    b.attackTimer = 0;
    w.s.player.invuln = 999;
    const ev = collect(w, 300, idle);
    expect(ev.some((e) => e.t === 'bossAttack')).toBe(true);
    expect(ev.some((e) => e.t === 'explode' && e.kind === 'bomb')).toBe(true);
  });
});

describe('input during hitstop', () => {
  test('a jump tapped during the stomp freeze is not lost', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 400)));
    run(w, 2, idle);
    const e = w.s.enemies[0];
    e.awake = true;
    dropOnto(w, e.x + e.w / 2, e.y + e.h - 10);
    w.step(idle); // stomp happens, hitstop starts
    expect(w.s.hitstop).toBeGreaterThan(0);
    w.step(input({ jump: true })); // press and release inside the freeze
    w.step(idle);
    let doubled = false;
    for (let i = 0; i < 10; i++) {
      w.step(idle);
      if (w.events.some((x) => x.t === 'doubleJump')) doubled = true;
    }
    expect(doubled).toBe(true);
  });
});
