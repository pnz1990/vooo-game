// reads: tests/bot/tapes
import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { PLAYER, SCORE } from '../../src/sim/constants';
import { flatLevel, input, run } from '../helpers/flat';
import { LevelBuilder } from '../../src/sim/levels/builder';
import { SLING } from '../../src/sim/items';
import { level3 } from '../../src/sim/levels/level3';
import type { SimEvent } from '../../src/sim/types';
import { getLevel } from '../../src/sim/levels';
import { tapeInputs } from '../bot/tape';
import { ANGLER, JELLY, SHRIMP } from '../../src/sim/enemies/deep';
import { ENEMIES } from '../../src/sim/enemies';
import { SHARK } from '../../src/sim/bosses/shark';
import { readFileSync } from 'node:fs';
import { surfaceBelow, topAt } from '../../src/sim/collision';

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
    expect(w.s.hearts).toBe(PLAYER.startHearts);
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

  test('running into an enemy costs one heart and knocks VOOO back', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 600)));
    let hurtAt = -1;
    let vxAfter = 0;
    for (let i = 0; i < 240 && hurtAt < 0; i++) {
      w.step(right);
      if (w.events.some((x) => x.t === 'hurt')) {
        hurtAt = i;
        vxAfter = w.s.player.vx;
      }
    }
    expect(hurtAt).toBeGreaterThan(0);
    expect(w.s.hearts).toBe(PLAYER.startHearts - 1);
    expect(w.s.player.mode).toBe('play');
    expect(vxAfter).toBeLessThan(0); // pushed away from the enemy
    expect(w.s.player.invuln).toBeGreaterThan(1);
    // still alive: the strawbite keeps patrolling
    expect(w.s.enemies[0].alive).toBe(true);
    // invulnerable for a while: walking through it again costs nothing
    run(w, 40, right);
    expect(w.s.hearts).toBe(PLAYER.startHearts - 1);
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

describe('hearts, falls, knockouts and checkpoints', () => {
  const gapLevel = (w0 = 600, x1 = 900) => {
    const lvl = flatLevel(undefined, 3000);
    lvl.colliders = lvl.colliders.filter((c) => c.kind !== 'ground');
    lvl.colliders.push({ id: 900, kind: 'ground', x: 0, y: -400, w: w0, h: 400, oneway: false, surfaceVx: 0 });
    if (x1 > 0) lvl.colliders.push({ id: 901, kind: 'ground', x: x1, y: -400, w: 600, h: 400, oneway: false, surfaceVx: 0 });
    return lvl;
  };

  test('VOOO starts with three full heart containers', () => {
    const w = new World(flatLevel());
    expect(w.s.hearts).toBe(3);
    expect(w.s.maxHearts).toBe(3);
  });

  test('saved heart containers carry into a level', () => {
    const w = new World(flatLevel(), { maxHearts: 6 });
    expect(w.s.maxHearts).toBe(6);
    expect(w.s.hearts).toBe(6);
  });

  test('falling into a pit costs one heart and puts VOOO back on safe ground', () => {
    const w = new World(gapLevel());
    const ev = rightUntil(w, 400, (e) => e.t === 'fall');
    expect(ev.some((x) => x.t === 'fall' && x.cause === 'pit')).toBe(true);
    expect(ev.some((x) => x.t === 'death')).toBe(false);
    expect(w.s.hearts).toBe(2);
    run(w, 80, idle);
    const p = w.s.player;
    expect(p.mode).toBe('play');
    expect(p.grounded).toBe(true);
    expect(p.y).toBe(0);
    expect(p.x + p.w + 26).toBeLessThanOrEqual(600);
  });

  test('coming back from a fall grants temporary invulnerability', () => {
    const w = new World(gapLevel(600, 0));
    let respawned = false;
    for (let i = 0; i < 600 && !respawned; i++) {
      w.step(w.s.player.mode === 'play' && w.s.hits === 0 ? right : idle);
      respawned = w.events.some((e) => e.t === 'respawn');
    }
    expect(respawned).toBe(true);
    expect(w.s.player.invuln).toBeCloseTo(PLAYER.respawnInvuln, 5);
  });

  test('lava costs a heart and the return point is never next to lava', () => {
    const w = new World(flatLevel((b) => {
      b.lava(800, 900);
    }));
    w.level.colliders.forEach((c) => {
      if (c.kind === 'ground') c.w = 800;
    });
    const ev = rightUntil(w, 400, (e) => e.t === 'fall');
    expect(ev.some((x) => x.t === 'fall' && x.cause === 'lava')).toBe(true);
    expect(w.s.hearts).toBe(2);
    run(w, 120, idle);
    const p = w.s.player;
    expect(p.x + p.w / 2).toBeLessThan(800 - 110);
  });

  test('invulnerability protects from enemies', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 300)));
    const p = w.s.player;
    p.invuln = 2;
    const e = w.s.enemies[0];
    e.awake = true;
    e.x = p.x + 10;
    run(w, 5, idle);
    expect(p.mode).toBe('play');
    expect(w.s.hearts).toBe(PLAYER.startHearts);
  });

  test('losing the last heart knocks VOOO out and the sim waits for Try again', () => {
    const w = new World(gapLevel(400, 0));
    const ev = collect(w, 2000, right);
    expect(ev.filter((x) => x.t === 'fall').length).toBe(2);
    expect(ev.filter((x) => x.t === 'death').length).toBe(1);
    expect(ev.some((x) => x.t === 'knockout')).toBe(true);
    expect(w.s.knockedOut).toBe(true);
    expect(w.s.hearts).toBe(0);
    const frame = w.s.frame;
    run(w, 30, right);
    expect(w.s.frame).toBe(frame); // frozen until the player chooses
  });

  test('Try again restarts from the last checkpoint with full hearts', () => {
    const lvl = gapLevel(1200, 0);
    lvl.checkpoints = [{ x: 500, y: 0 }];
    const w = new World(lvl);
    const ev = collect(w, 3000, right);
    expect(ev.some((x) => x.t === 'checkpoint' && x.index === 0)).toBe(true);
    expect(w.s.knockedOut).toBe(true);
    w.continueFromCheckpoint();
    expect(w.s.knockedOut).toBe(false);
    expect(w.s.hearts).toBe(w.s.maxHearts);
    // the respawn reaches whoever reads the next step's events: the renderer keeps VOOO hidden
    // after a death until it hears it
    w.step(idle);
    expect(w.events.some((e) => e.t === 'respawn')).toBe(true);
    run(w, 60, idle);
    const p = w.s.player;
    expect(p.mode).toBe('play');
    expect(p.grounded).toBe(true);
    expect(Math.abs(p.x + p.w / 2 - 500)).toBeLessThan(2);
  });

  test('the 999 cheat makes VOOO golden: hits never cost hearts', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 600)));
    w.activateCheat();
    expect(w.events.some((e) => e.t === 'cheat')).toBe(true);
    const ev = collect(w, 240, right);
    expect(ev.some((x) => x.t === 'hurt')).toBe(true);
    expect(w.s.hearts).toBe(PLAYER.startHearts);
  });
});

describe('Protection Bubble and Wind Boots', () => {
  test('the bubble absorbs one hit, then pops', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 600)), { abilities: { bubble: true } });
    expect(w.s.bubble).toBe(true);
    const ev = collect(w, 120, right);
    expect(ev.some((x) => x.t === 'bubblePop')).toBe(true);
    expect(ev.some((x) => x.t === 'hurt')).toBe(false);
    expect(w.s.bubble).toBe(false);
    expect(w.s.hearts).toBe(PLAYER.startHearts);
  });

  test('checkpoints refill the bubble', () => {
    const lvl = flatLevel((b) => b.enemy('strawberry', 400));
    lvl.checkpoints = [{ x: 900, y: 0 }];
    const w = new World(lvl, { abilities: { bubble: true } });
    const ev = collect(w, 400, right);
    expect(ev.some((x) => x.t === 'bubblePop')).toBe(true);
    expect(ev.some((x) => x.t === 'bubbleOn')).toBe(true);
    expect(w.s.bubble).toBe(true);
  });

  test('without Wind Boots VOOO jumps twice; with them, three times', () => {
    const jumps = (boots: boolean) => {
      const w = new World(flatLevel(), { abilities: { tripleJump: boots } });
      run(w, 5, idle);
      // four presses while airborne: only the allowed number of jumps happen
      const ev = collect(w, 46, (i) => input({ jump: i < 46 && i % 12 < 6 }));
      return ev.filter((e) => e.t === 'jump' || e.t === 'doubleJump' || e.t === 'tripleJump').length;
    };
    expect(jumps(false)).toBe(2);
    expect(jumps(true)).toBe(3);
  });

  test('the triple jump reaches higher than the double jump', () => {
    const apex = (boots: boolean) => {
      const w = new World(flatLevel(), { abilities: { tripleJump: boots } });
      run(w, 5, idle);
      let top = 0;
      for (let i = 0; i < 120; i++) {
        w.step(input({ jump: i % 14 < 10 }));
        top = Math.max(top, w.s.player.y);
      }
      return top;
    };
    expect(apex(true)).toBeGreaterThan(apex(false) + 80);
  });
});

describe('Heart Containers', () => {
  const bossLevel = () =>
    flatLevel((b) => {
      b.arena(400, 1400);
      b.boss({ kind: 'strawberry', x: 1000, hp: 1 });
      b.goal(1700);
    }, 2000);

  function defeatBoss(w: World) {
    let guard = 0;
    while (!w.s.arenaActive && guard++ < 600) w.step(right);
    run(w, 100, idle);
    const b = w.s.bosses[0];
    b.mode = 'walk';
    b.vx = 0;
    b.invuln = 0;
    dropOnto(w, b.x + b.w / 2, b.y + b.h + 60);
    w.s.player.invuln = 0;
    run(w, 30, idle);
    expect(['dying', 'dead']).toContain(w.s.bosses[0].mode);
    run(w, 200, idle);
  }

  test('a defeated boss leaves a Heart Container on the way to the flag', () => {
    const w = new World(bossLevel());
    defeatBoss(w);
    expect(w.s.arenaCleared).toBe(true);
    const c = w.s.container!;
    expect(c).toBeTruthy();
    expect(c.x).toBeGreaterThan(w.s.player.x);
    expect(c.x).toBeLessThan(w.level.goal.x);
    // walking to the flag picks it up: +1 max heart, fully healed, a short cutscene
    const ev = collect(w, 600, right);
    const got = ev.find((e) => e.t === 'heartContainer');
    expect(got && got.t === 'heartContainer' && got.maxHearts).toBe(4);
    expect(w.s.maxHearts).toBe(4);
    expect(w.s.hearts).toBe(4);
    expect(w.s.container!.taken).toBe(true);
    expect(w.s.complete).toBe(true);
  });

  test('no Heart Container when it was already collected', () => {
    const w = new World(bossLevel(), { containerAvailable: false });
    defeatBoss(w);
    expect(w.s.container).toBeNull();
    run(w, 600, right);
    expect(w.s.maxHearts).toBe(3);
    expect(w.s.complete).toBe(true);
  });

  test('levels without a boss never give a Heart Container', () => {
    const w = new World(flatLevel((b) => b.goal(800)));
    run(w, 400, right);
    expect(w.s.complete).toBe(true);
    expect(w.s.container).toBeNull();
    expect(w.s.maxHearts).toBe(3);
  });
});

describe('treasure chests and the slingshot', () => {
  const fire = input({ fire: true });
  /** A level with a gulf from 1000 to 1560 that only a bell's cloud bridge spans. */
  function gulf(withChest = true) {
    const b = new LevelBuilder({ id: 0, name: 'Test', subtitle: '', theme: 'grove', length: 3000, enemySpeed: 70, seed: 1 });
    b.terrain([[0, 1000], [1560, 3000]], 'lava');
    b.spawn(100);
    if (withChest) b.chest(400, 0, { item: 'slingshot' });
    b.bell(1280, 250, 1000, 1560, 0);
    return b.build();
  }

  test('walking into a royal chest opens it, plays the item cutscene and grants the slingshot', () => {
    const w = new World(gulf());
    expect(w.s.abilities.slingshot).toBe(false);
    const ev = rightUntil(w, 200, (e) => e.t === 'itemGet');
    const open = ev.find((e) => e.t === 'chestOpen');
    expect(open && open.t === 'chestOpen' && open.item).toBe('slingshot');
    expect(ev.some((e) => e.t === 'itemGet')).toBe(true);
    expect(w.s.abilities.slingshot).toBe(true);
    expect(w.s.itemsFound).toEqual(['slingshot']);
    expect(w.s.cutscene?.kind).toBe('item');
    // the world is frozen while Vooo holds it up: holding right does not move him
    const x = w.s.player.x;
    run(w, 60, right);
    expect(Math.abs(w.s.player.x - x)).toBeLessThan(2);
    run(w, Math.ceil(PLAYER.itemTime * 60), idle);
    expect(w.s.cutscene).toBeNull();
    run(w, 30, right);
    expect(w.s.player.x).toBeGreaterThan(x + 20);
  });

  test('a chest whose item Vooo already owns starts open; an ordinary chest pays coins', () => {
    const w = new World(gulf(), { abilities: { slingshot: true } });
    expect(w.s.chests[0].opened).toBe(true);
    const lvl = flatLevel((b) => b.chest(400, 0, { coins: 15, heart: true }));
    const w2 = new World(lvl, { hearts: 2, maxHearts: 3 });
    const ev = collect(w2, 150, right);
    expect(ev.some((e) => e.t === 'chestOpen')).toBe(true);
    expect(w2.s.coins).toBe(15);
    expect(w2.s.hearts).toBe(3);
    expect(w2.s.cutscene).toBeNull();
  });

  test('without the slingshot the Action button does nothing', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 500)));
    run(w, 5, idle);
    run(w, 3, fire);
    expect(w.s.pebbles.length).toBe(0);
  });

  test('a pebble auto-aims at the nearest enemy ahead and pops it, one shot per press', () => {
    const w = new World(flatLevel((b) => b.enemy('strawberry', 480).enemy('strawberry', 900)), { abilities: { slingshot: true } });
    run(w, 5, idle);
    const ev: SimEvent[] = [];
    // holding the button fires once, not continuously
    for (let i = 0; i < 40; i++) {
      w.step(fire);
      ev.push(...w.events);
    }
    expect(ev.filter((e) => e.t === 'fire').length).toBe(1);
    expect(ev.some((e) => e.t === 'pebbleHit' && e.what === 'enemy')).toBe(true);
    expect(w.s.enemies[0].alive).toBe(false);
    expect(w.s.enemies[1].alive).toBe(true);
    expect(w.s.hits).toBe(0);
  });

  test('pebbles bounce off bosses without hurting them', () => {
    const w = new World(flatLevel((b) => b.arena(300, 1500).boss({ kind: 'strawberry', x: 600, hp: 3 })), { abilities: { slingshot: true } });
    const boss = w.s.bosses[0];
    boss.mode = 'walk';
    const ev = collect(w, 30, (i) => (i === 0 ? fire : idle));
    expect(ev.some((e) => e.t === 'pebbleHit' && e.what === 'boss')).toBe(true);
    expect(boss.hp).toBe(3);
  });

  test('the gulf cannot be crossed by jumping; ringing the bell summons a bridge Vooo can walk over', () => {
    // best effort without the bridge: full run-up, jump at the very edge, double jump at the apex
    const w = new World(gulf(false));
    const p = w.s.player;
    p.x = 700;
    let ev: SimEvent[] = [];
    for (let i = 0; i < 200; i++) {
      const atEdge = p.x + p.w > 995;
      const jump = atEdge && i % 2 === 0 ? true : p.vy < 30 && !p.grounded && w.s.player.jumps < 2;
      w.step(input({ right: true, jump: atEdge ? jump : false }));
      ev.push(...w.events);
      if (ev.some((e) => e.t === 'fall' || e.t === 'hurt')) break;
    }
    expect(ev.some((e) => e.t === 'fall')).toBe(true);

    // with the slingshot: stop at the edge, fire at the bell, walk across
    const w2 = new World(gulf(false), { abilities: { slingshot: true } });
    const p2 = w2.s.player;
    p2.x = 900;
    run(w2, 5, idle);
    ev = collect(w2, 40, (i) => (i === 0 ? fire : idle));
    expect(ev.some((e) => e.t === 'bellRing')).toBe(true);
    expect(w2.s.bells[0].rung).toBe(true);
    ev = collect(w2, 240, right);
    expect(ev.some((e) => e.t === 'fall' || e.t === 'hurt')).toBe(false);
    expect(p2.x).toBeGreaterThan(1600);
    expect(p2.grounded).toBe(true);
  });

  test('Cherry Sky Showdown holds the slingshot before its bell gulf', () => {
    const l = level3();
    const chest = l.chests.find((c) => c.item === 'slingshot');
    expect(chest).toBeTruthy();
    expect(l.bells.length).toBeGreaterThan(0);
    expect(chest!.x).toBeLessThan(l.bells[0].bridge.x);
    expect(SLING.range).toBeGreaterThan(l.bells[0].x - l.bells[0].bridge.x);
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

  test('a small heart refills one missing heart', () => {
    const w = new World(flatLevel((b) => b.heart(300, 30)), { hearts: 1 });
    expect(w.s.hearts).toBe(1);
    run(w, 100, right);
    expect(w.s.hearts).toBe(2);
    expect(w.s.maxHearts).toBe(3);
  });

  test('a small heart never goes past the containers', () => {
    const w = new World(flatLevel((b) => b.heart(300, 30)));
    run(w, 100, right);
    expect(w.s.hearts).toBe(3);
    expect(w.s.heartsTaken[0]).toBe(true);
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
    const ev = collect(w, 2, idle);
    expect(ev.some((e) => e.t === 'hurt' && e.cause === 'saw')).toBe(true);
    expect(w.s.hearts).toBe(2);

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
    expect(ev.some((x) => x.t === 'hurt' && x.cause === 'barrel')).toBe(true);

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
  function arenaLevel(kind: 'strawberry' | 'cherry' | 'banana' | 'floof', extra: Record<string, unknown> = {}) {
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

  for (const kind of ['strawberry', 'cherry', 'banana', 'floof'] as const) {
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
        // (this is about counting hits: get past any guard first, and out of any fog)
        b.exposed = Math.max(b.exposed, 1);
        if (b.kind === 'floof') b.aux = 0;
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

  test('touching a boss from the side costs a heart; a knockout retries at the arena entrance', () => {
    const w = new World(arenaLevel('strawberry'));
    let hurt = false;
    for (let i = 0; i < 900 && !hurt; i++) {
      w.step(right);
      hurt = w.events.some((e) => e.t === 'hurt' && e.cause === 'boss');
    }
    expect(hurt).toBe(true);
    expect(w.s.hearts).toBe(2);
    run(w, 30, idle);
    expect(w.s.player.mode).toBe('play');
    expect(w.s.player.x).toBeGreaterThanOrEqual(1000);
    // run out of hearts in the arena, then Try again
    w.s.hearts = 1;
    w.s.player.invuln = 0;
    w.hurt('boss', w.s.player.x + 100);
    run(w, 200, idle);
    expect(w.s.knockedOut).toBe(true);
    const hp = w.s.bosses[0].hp;
    w.continueFromCheckpoint();
    run(w, 30, idle);
    expect(w.s.player.mode).toBe('play');
    expect(w.s.hearts).toBe(3);
    expect(w.s.player.x).toBeGreaterThanOrEqual(1000);
    expect(w.s.player.x).toBeLessThan(1200);
    expect(w.s.arenaActive).toBe(true);
    expect(w.s.bosses[0].hp).toBe(hp); // the fight resumes, progress against the boss is kept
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

describe('Wind Boots and the Grape Jungle walls', () => {
  /** Highest point of Vooo's feet when he jumps and taps jump again at every apex. */
  function apex(tripleJump: boolean): number {
    const w = new World(flatLevel(), { abilities: { tripleJump } });
    run(w, 10, idle);
    const ground = w.s.player.y;
    let top = ground;
    // hold jump while rising; at the top of each rise let go for a frame, then press again
    let held = true;
    for (let i = 0; i < 240; i++) {
      const p = w.s.player;
      if (held && i > 2 && p.vy <= 0) held = false;
      else if (!held) held = true;
      w.step(input({ jump: held }));
      top = Math.max(top, w.s.player.y);
    }
    return top - ground;
  }

  test('a double jump cannot clear a 300 high wall, a triple jump can', () => {
    const two = apex(false);
    const three = apex(true);
    expect(two).toBeLessThan(290);
    expect(three).toBeGreaterThan(320);
  });

  test('the Wind Boots wait in the Sunken Temple of Grape Jungle, and the tape triple-jumps with them', () => {
    const lvl = getLevel(5);
    const chest = lvl.chests.find((c) => c.item === 'windBoots');
    expect(chest).toBeDefined();
    const temple = lvl.regions!.find((r) => r.name === 'The Sunken Temple')!;
    const next = lvl.regions!.find((r) => r.x > temple.x)!;
    expect(chest!.x).toBeGreaterThan(temple.x);
    expect(chest!.x).toBeLessThan(next.x);

    const tape = JSON.parse(readFileSync(new URL('../bot/tapes/level5.json', import.meta.url), 'utf8'));
    const w = new World(lvl);
    let triples = 0;
    for (const f of tapeInputs(tape)) {
      w.step(f);
      triples += w.events.filter((e) => e.t === 'tripleJump').length;
    }
    expect(w.s.complete).toBe(true);
    expect(w.s.itemsFound).toEqual(['windBoots']);
    expect(triples).toBeGreaterThanOrEqual(3);
  });
});

describe('Cotton Candy Caverns', () => {
  test('a LolliHopper pogos toward Vooo in tall hops, never off a ledge, and can be bopped', () => {
    const w = new World(
      flatLevel((b) => {
        b.enemy('lolli', 700);
      }),
    );
    const e = w.s.enemies[0];
    const x0 = e.x;
    let top = 0;
    let hops = 0;
    for (let i = 0; i < 240; i++) {
      w.step(idle);
      top = Math.max(top, e.y);
      hops += w.events.filter((ev) => ev.t === 'enemyHop').length;
    }
    expect(hops).toBeGreaterThanOrEqual(3);
    expect(top).toBeGreaterThan(60);
    expect(e.x).toBeLessThan(x0 - 100); // toward Vooo on the left
    // on a narrow ledge it hops on the spot instead of jumping off
    const w2 = new World(
      flatLevel((b) => {
        b.block(1200, 120, 80);
        b.enemy('lolli', 1240, 80);
      }),
    );
    w2.s.player.x = 1900;
    const e2 = w2.s.enemies[0];
    for (let i = 0; i < 400; i++) w2.step(idle);
    expect(e2.alive).toBe(true);
    expect(e2.x).toBeGreaterThan(1150);
    expect(e2.x + e2.w).toBeLessThan(1370);
    // a bop from above squashes it
    w2.s.player.x = e2.x;
    for (let i = 0; i < 40 && !e2.grounded; i++) w2.step(idle);
    dropOnto(w2, e2.x + e2.w / 2, e2.y + e2.h + 4);
    const ev = collect(w2, 30, idle);
    expect(ev.some((x) => x.t === 'stomp' && x.kind === 'lolli')).toBe(true);
    expect(e2.alive).toBe(false);
  });

  test('a Cotton Candy Cloud drifts to Vooo, swells and bursts; bopped first, it pops harmlessly', () => {
    const w = new World(
      flatLevel((b) => {
        b.enemy('floss', 420, 110);
      }),
    );
    const e = w.s.enemies[0];
    const hearts = w.s.hearts;
    const ev = collect(w, 400, idle);
    expect(ev.some((x) => x.t === 'throw')).toBe(true); // the swell
    expect(ev.some((x) => x.t === 'explode' && x.kind === 'floss')).toBe(true);
    expect(e.alive).toBe(false);
    expect(w.s.hearts).toBe(hearts - 1);

    const w2 = new World(
      flatLevel((b) => {
        b.enemy('floss', 900, 110);
      }),
    );
    const e2 = w2.s.enemies[0];
    w2.s.player.x = 600; // close enough to wake it, not to trigger it
    w2.step(idle);
    dropOnto(w2, e2.x + e2.w / 2, e2.y + e2.h + 6);
    const ev2 = collect(w2, 20, idle);
    expect(ev2.some((x) => x.t === 'stomp' && x.kind === 'floss')).toBe(true);
    expect(ev2.some((x) => x.t === 'explode')).toBe(false);
    expect(w2.s.hearts).toBe(hearts);
  });

  test("Sir Floofalot's sugar orbs splat into sticky patches that slow Vooo like syrup", () => {
    const w = new World(flatLevel());
    run(w, 20, idle);
    const pr = w.spawnProjectile('sticky', 400, 200, 28, 28, 0, 0, 7);
    let n = 0;
    while (!pr.landed && n++ < 200) w.step(idle);
    expect(pr.landed).toBe(true);
    expect(pr.w).toBeGreaterThan(60);
    // run through the splat and compare top speed with clean ground
    const speedOver = (startX: number) => {
      const p = w.s.player;
      p.x = startX;
      p.vx = 0;
      let max = 0;
      for (let i = 0; i < 40; i++) {
        w.step(right);
        if (p.x > pr.x && p.x < pr.x + pr.w - p.w) max = Math.max(max, Math.abs(p.vx));
      }
      return { max, syrup: w.s.player.inSyrup };
    };
    const sticky = speedOver(pr.x - 4);
    expect(sticky.max).toBeGreaterThan(0);
    w.s.projectiles.length = 0;
    const p = w.s.player;
    p.x = 1500;
    p.vx = 0;
    run(w, 60, right);
    expect(sticky.max).toBeLessThan(Math.abs(p.vx) * 0.8);
    // and it dries up after a few seconds
    const pr2 = w.spawnProjectile('sticky', 2000, 200, 28, 28, 0, 0, 7);
    run(w, 60 * 7, idle);
    expect(pr2.dead).toBe(true);
  });

  test('level 6 has melting bridges, both new enemies and Sir Floofalot', () => {
    const lvl = getLevel(6);
    expect(lvl.theme).toBe('caverns');
    expect(lvl.crumbles.length).toBeGreaterThanOrEqual(6);
    expect(lvl.enemies.some((e) => e.kind === 'lolli')).toBe(true);
    expect(lvl.enemies.some((e) => e.kind === 'floss')).toBe(true);
    expect(lvl.bosses[0].kind).toBe('floof');
    expect(lvl.bosses[0].name).toBe('Sir Floofalot');
  });

  test('Sir Floofalot lobs sticky orbs during the fight', () => {
    const w = new World(
      flatLevel((b) => {
        b.arena(1000, 1900);
        b.boss({ kind: 'floof', x: 1600, hp: 6 });
        b.goal(2200);
      }, 2600),
    );
    run(w, 400, right);
    w.s.player.invuln = 99;
    let orbs = 0;
    for (let i = 0; i < 60 * 8; i++) {
      w.step(idle);
      orbs = Math.max(orbs, w.s.projectiles.filter((p) => p.kind === 'sticky').length);
    }
    expect(orbs).toBeGreaterThanOrEqual(2);
  });
});

describe('Marshmallow Mountains', () => {
  /** Drop Vooo onto x from above and record the highest point he reaches after the launch. */
  function launchApex(build: (b: LevelBuilder) => void, x: number, jump: boolean) {
    const w = new World(flatLevel(build));
    run(w, 20, idle);
    dropOnto(w, x, 300);
    let top = 0;
    let launched = false;
    const ev: SimEvent[] = [];
    for (let i = 0; i < 240; i++) {
      w.step(input({ jump }));
      ev.push(...w.events);
      if (w.events.some((e) => e.t === 'spring' || e.t === 'bounce')) launched = true;
      if (launched) top = Math.max(top, w.s.player.y);
    }
    return { top, ev };
  }

  test('a spring launches Vooo far higher than a double jump, whether or not jump is held', () => {
    const free = launchApex((b) => b.spring(1000), 1000, false);
    const held = launchApex((b) => b.spring(1000), 1000, true);
    expect(free.ev.some((e) => e.t === 'spring')).toBe(true);
    expect(free.top).toBeGreaterThan(330);
    expect(Math.abs(free.top - held.top)).toBeLessThan(40);
  });

  test('a marshmallow cushion bounces Vooo back up, much higher with jump held', () => {
    const soft = launchApex((b) => b.bouncy(950, 100, 120), 1010, false);
    const big = launchApex((b) => b.bouncy(950, 100, 120), 1010, true);
    expect(soft.ev.some((e) => e.t === 'bounce' && !e.big)).toBe(true);
    expect(big.ev.some((e) => e.t === 'bounce' && e.big)).toBe(true);
    // even a plain bounce (Jump never touched) goes higher than a jump from the ground (~140)
    expect(soft.top - 100).toBeGreaterThan(160);
    expect(big.top).toBeGreaterThan(soft.top + 40);
  });

  test('a Jump press just before or just after landing on a cushion still makes the big bounce', () => {
    for (const offset of [-4, 3]) {
      const w = new World(flatLevel((b) => b.bouncy(950, 100, 120)));
      run(w, 20, idle);
      dropOnto(w, 1010, 300);
      let landedAt = -1;
      let top = 0;
      let big = false;
      // find the landing frame first with a copy that never presses Jump
      const probe = new World(flatLevel((b) => b.bouncy(950, 100, 120)));
      run(probe, 20, idle);
      dropOnto(probe, 1010, 300);
      for (let i = 0; i < 240 && landedAt < 0; i++) {
        probe.step(idle);
        if (probe.events.some((e) => e.t === 'bounce')) landedAt = i;
      }
      for (let i = 0; i < 240; i++) {
        w.step(input({ jump: i === landedAt + offset }));
        if (w.events.some((e) => e.t === 'bounce' && e.big)) big = true;
        if (i >= landedAt) top = Math.max(top, w.s.player.y);
      }
      expect(big, `press at ${offset}`).toBe(true);
      expect(top - 100, `press at ${offset}`).toBeGreaterThan(200);
    }
  });

  test('Jumping Mallos hop in uneven heights, change direction, and make a high trampoline', () => {
    const w = new World(
      flatLevel((b) => {
        b.enemy('mallo', 900);
      }),
    );
    w.s.player.x = 600;
    const e = w.s.enemies[0];
    const peaks: number[] = [];
    const dirs = new Set<number>();
    let top = 0;
    for (let i = 0; i < 60 * 12; i++) {
      w.s.player.x = 600;
      w.s.player.invuln = 9;
      w.step(idle);
      if (e.grounded && top > 0) {
        peaks.push(top);
        top = 0;
      } else if (!e.grounded) top = Math.max(top, e.y);
      if (Math.abs(e.vx) > 1) dirs.add(Math.sign(e.vx));
    }
    expect(peaks.length).toBeGreaterThan(6);
    expect(Math.max(...peaks) - Math.min(...peaks)).toBeGreaterThan(60);
    expect(dirs.size).toBe(2);
    // stomped, it throws Vooo higher than a normal bop
    while (!e.grounded) w.step(idle);
    dropOnto(w, e.x + e.w / 2, e.y + e.h + 4);
    w.s.player.invuln = 0;
    const ev = collect(w, 3, idle);
    expect(ev.some((x) => x.t === 'stomp' && x.kind === 'mallo')).toBe(true);
    expect(w.s.player.vy).toBeGreaterThan(800);
  });

  test('level 7 is a bossless climb to a summit, with the Protection Bubble at its foot', () => {
    const lvl = getLevel(7);
    expect(lvl.theme).toBe('marshmallow');
    expect(lvl.bosses.length).toBe(0);
    expect(lvl.goal.y).toBeGreaterThanOrEqual(600);
    expect(lvl.springs.length).toBeGreaterThanOrEqual(3);
    expect(lvl.colliders.filter((c) => c.kind === 'bouncy').length).toBeGreaterThanOrEqual(3);
    const chest = lvl.chests.find((c) => c.item === 'bubble');
    expect(chest).toBeDefined();
    expect(chest!.x).toBeLessThan(lvl.springs[0].x);
    // a fresh world has no arena to clear: the flag is open from the start
    expect(new World(lvl).s.arenaCleared).toBe(true);
  });
});

describe('Bubble Bottom Bay', () => {
  const sea = (extra?: (b: LevelBuilder) => void) =>
    flatLevel((b) => {
      b.water(860);
      extra?.(b);
    });

  test('under water Vooo sinks slowly, strokes up on every press and can dive', () => {
    const w = new World(sea());
    const p = w.s.player;
    p.y = 600;
    p.vy = 0;
    p.grounded = false;
    run(w, 90, idle);
    expect(p.swimming).toBe(true);
    // sinking settles at the slow swim speed, nowhere near a free fall
    expect(p.vy).toBeCloseTo(-170, 0);
    // stroke after stroke keeps him rising: far more than two jumps' worth
    const y0 = p.y;
    let strokes = 0;
    for (let i = 0; i < 120; i++) {
      w.step(input({ jump: i % 12 < 2 }));
      strokes += w.events.filter((e) => e.t === 'swim').length;
    }
    expect(strokes).toBeGreaterThanOrEqual(8);
    expect(p.y).toBeGreaterThan(y0 + 150);
    // holding down dives faster than sinking
    run(w, 60, input({ down: true }));
    expect(p.vy).toBeLessThan(-300);
  });

  test('Vooo moves more slowly through water, and leaps out at the surface with a splash', () => {
    const dry = new World(flatLevel());
    run(dry, 60, right);
    const wet = new World(sea());
    run(wet, 60, right);
    expect(wet.s.player.vx).toBeLessThan(dry.s.player.vx * 0.8);
    const p = wet.s.player;
    p.y = 860 - p.h - 6;
    p.vy = 0;
    p.grounded = false;
    const ev: SimEvent[] = [];
    let top = 0;
    let surfaced = false;
    for (let i = 0; i < 40; i++) {
      wet.step(input({ jump: true }));
      ev.push(...wet.events);
      top = Math.max(top, p.y);
      if (!p.swimming) surfaced = true;
    }
    expect(ev.some((e) => e.t === 'splash' && !e.into)).toBe(true);
    // clear of the water by a good margin: feet well above the surface
    expect(top).toBeGreaterThan(860 + 60);
    expect(surfaced).toBe(true);
  });

  test('Gummy Crabs scuttle in bursts and can be bopped', () => {
    const w = new World(sea((b) => b.enemy('crab', 700)));
    w.s.player.x = 400;
    const e = w.s.enemies[0];
    const speeds: number[] = [];
    for (let i = 0; i < 200; i++) {
      w.s.player.invuln = 9;
      w.step(idle);
      speeds.push(Math.abs(e.vx));
    }
    expect(speeds.some((v) => v === 0)).toBe(true);
    expect(speeds.some((v) => v > 50)).toBe(true);
    dropOnto(w, e.x + e.w / 2, e.y + e.h + 4);
    w.s.player.invuln = 0;
    const ev = collect(w, 20, idle);
    expect(ev.some((x) => x.t === 'stomp' && x.kind === 'crab')).toBe(true);
  });

  test('a Puffer can be bopped while calm but its spikes hurt once it puffs up', () => {
    const calm = new World(sea((b) => b.enemy('puffer', 700, 200)));
    let e = calm.s.enemies[0];
    calm.s.player.x = 300;
    run(calm, 5, idle);
    expect(e.mode).not.toBe('windup');
    dropOnto(calm, e.x + e.w / 2, e.y + e.h + 4);
    let ev = collect(calm, 20, idle);
    expect(ev.some((x) => x.t === 'stomp' && x.kind === 'puffer')).toBe(true);

    const spiky = new World(sea((b) => b.enemy('puffer', 700, 200)));
    e = spiky.s.enemies[0];
    spiky.s.player.x = 300;
    // wait for it to puff up
    let guard = 0;
    while (e.mode !== 'windup' && guard++ < 400) {
      spiky.s.player.invuln = 9;
      spiky.step(idle);
    }
    expect(e.mode).toBe('windup');
    spiky.s.player.invuln = 0;
    dropOnto(spiky, e.x + e.w / 2, e.y + e.h + 4);
    ev = collect(spiky, 20, idle);
    expect(ev.some((x) => x.t === 'stomp')).toBe(false);
    expect(ev.some((x) => x.t === 'hurt')).toBe(true);
  });

  test('Sea Urchins never move and always hurt, even from above', () => {
    const w = new World(sea((b) => b.enemy('urchin', 700)));
    const e = w.s.enemies[0];
    const x0 = e.x;
    w.s.player.x = 300;
    run(w, 120, idle);
    expect(e.x).toBe(x0);
    dropOnto(w, e.x + e.w / 2, e.y + e.h + 4);
    const ev = collect(w, 30, idle);
    expect(ev.some((x) => x.t === 'hurt')).toBe(true);
    expect(e.alive).toBe(true);
  });

  test('King Neptune Sponge alternates jet fans (always leaving a lane open) and bubbles that can be bopped', () => {
    const w = new World(getLevel(8));
    w.s.player.x = 6300;
    enterArena(w);
    const lanes = new Set<number>();
    let fans = 0;
    let bubbles = 0;
    const b = w.s.bosses[0];
    const arena = w.level.arena;
    for (let i = 0; i < 60 * 30; i++) {
      w.s.player.invuln = 999;
      // keep Vooo in the arena, a little way off to one side of the king
      w.s.player.x = b.x - 300 > arena.x0 + 20 ? b.x - 300 : b.x + b.w + 260;
      w.step(idle);
      if (w.events.some((e) => e.t === 'bossAttack')) {
        const fresh = w.s.projectiles.filter((pr) => !pr.dead && pr.timer < 0.02);
        const jets = fresh.filter((pr) => pr.kind === 'jet');
        if (jets.length) {
          fans++;
          // three of the four lanes: one is always open
          expect(jets.length).toBe(3);
          for (const j of jets) lanes.add(Math.round(j.y - b.y));
        }
        if (fresh.some((pr) => pr.kind === 'bubble')) bubbles++;
      }
    }
    expect(fans).toBeGreaterThanOrEqual(2);
    expect(bubbles).toBeGreaterThanOrEqual(2);
    expect(lanes.size).toBeGreaterThanOrEqual(3);

    // a bubble bopped from above pops and bounces Vooo
    const bub = w.spawnProjectile('bubble', b.x - 400, 300, 40, 40, 0, 110, 4);
    w.s.player.invuln = 0;
    dropOnto(w, bub.x + bub.w / 2, bub.y + bub.h + 2);
    const ev = collect(w, 6, idle);
    expect(ev.some((e) => e.t === 'stomp' && e.kind === 'bubble')).toBe(true);
    expect(bub.dead).toBe(true);
  });

  test('level 8 is flooded, with gates reaching past the surface so the arena cannot be swum over', () => {
    const lvl = getLevel(8);
    expect(lvl.water).not.toBeNull();
    expect(lvl.bosses[0].kind).toBe('sponge');
    const w = new World(lvl);
    w.s.player.x = 6300;
    enterArena(w);
    const p = w.s.player;
    // swim hard toward the far gate, stroking all the way up
    for (let i = 0; i < 60 * 12; i++) {
      p.invuln = 999;
      w.step(input({ right: true, jump: i % 10 < 2 }));
    }
    expect(p.x + p.w).toBeLessThanOrEqual(lvl.arena.x1 + 0.001);
  });
});

describe('Star Seeds', () => {
  test('walking into a Star Seed collects it once, scores and reports the count', () => {
    const w = new World(flatLevel((b) => b.starSeed(300, 30).starSeed(900, 30)));
    const before = w.s.score;
    const ev = rightUntil(w, 600, (e) => e.t === 'starSeed');
    const got = ev.filter((e) => e.t === 'starSeed');
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ index: 0, found: 1, total: 2 });
    expect(w.s.starSeedsTaken).toEqual([true, false]);
    expect(w.s.score - before).toBeGreaterThanOrEqual(SCORE.starSeed);
    // walking back over the same spot gives nothing more
    const again = collect(w, 120, input({ left: true }));
    expect(again.some((e) => e.t === 'starSeed')).toBe(false);
  });

  test('a level holds at most three', () => {
    expect(() => flatLevel((b) => b.starSeed(1, 1).starSeed(2, 1).starSeed(3, 1).starSeed(4, 1))).toThrow();
  });

  test('every Star Seed in World 1 lies off the main walking line', () => {
    const l = getLevel(1);
    expect(l.starSeeds).toHaveLength(3);
    // a seed is a reward for exploring: each hangs high enough above whatever is below it that
    // walking past never touches it; it takes a deliberate jump, and most a climb off the path
    const w = new World(l);
    const p = w.s.player;
    for (const sd of l.starSeeds) {
      const floor = surfaceBelow(w, sd.x, sd.y, 2000);
      expect(floor, `seed at ${sd.x}`).not.toBeNull();
      // a seed resting on a high ledge is off the path by height alone
      if (sd.y < 400) expect(sd.y - 26 - (floor!.y + floor!.h), `seed at ${sd.x}`).toBeGreaterThan(p.h);
    }
    expect(l.starSeeds.filter((sd) => sd.y > 400).length).toBeGreaterThanOrEqual(2);
  });
});

describe('Challenger Deep', () => {
  const deep = (extra?: (b: LevelBuilder) => void) =>
    flatLevel((b) => {
      b.water(2000);
      extra?.(b);
    });

  test('an Anglerfish flares its lure before it lunges, cannot be bopped mid-lunge, and tires afterwards', () => {
    const w = new World(deep((b) => b.enemy('angler', 900, 300)));
    const e = w.s.enemies[0];
    const p = w.s.player;
    p.x = 400;
    run(w, 10, idle);
    expect(e.mode).toBe('walk');
    // swim into its sight: the warning comes first, and only then the lunge, straight at Vooo
    p.x = e.x - 200;
    p.y = e.y;
    p.invuln = 999;
    const ev = collect(w, 2, idle);
    expect(ev.some((x) => x.t === 'throw')).toBe(true);
    expect(e.mode).toBe('windup');
    run(w, Math.ceil(ANGLER.windup * 60) + 1, idle);
    expect(e.mode).toBe('roll');
    expect(e.vx).toBeLessThan(-ANGLER.lungeSpeed * 0.8);
    expect(ENEMIES.angler.stompable!(e)).toBe(false);
    // the lunge spends itself; tired, it hangs there and can be bopped
    run(w, Math.ceil(ANGLER.lunge * 60) + 2, idle);
    expect(e.mode).toBe('walk');
    expect(e.timer).toBeGreaterThan(0);
    expect(ENEMIES.angler.stompable!(e)).toBe(true);
    p.invuln = 0;
    dropOnto(w, e.x + e.w / 2, e.y + e.h + 4);
    const hit = collect(w, 8, idle);
    expect(hit.some((x) => x.t === 'stomp' && x.kind === 'angler')).toBe(true);
    expect(e.alive).toBe(false);
  });

  test('a Jellyfish pulses up and sinks back, and stings Vooo even from above', () => {
    const w = new World(deep((b) => b.enemy('jelly', 900, 400)));
    const e = w.s.enemies[0];
    w.s.player.x = 600;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < 60 * JELLY.period * 2; i++) {
      w.step(idle);
      lo = Math.min(lo, e.y);
      hi = Math.max(hi, e.y);
    }
    expect(hi - lo).toBeGreaterThan(JELLY.rise * 0.7);
    const hearts = w.s.hearts;
    dropOnto(w, e.x + e.w / 2, e.y + e.h + 4);
    run(w, 10, idle);
    expect(e.alive).toBe(true);
    expect(w.s.hearts).toBe(hearts - 1);
  });

  test('a Sniper Shrimp raises its claw, then snaps a shot straight at Vooo that hurts; it can be bopped', () => {
    const w = new World(deep((b) => b.enemy('shrimp', 900)));
    const e = w.s.enemies[0];
    const p = w.s.player;
    p.x = 600;
    p.y = 200;
    p.vy = 0;
    let windup = -1;
    let shot = -1;
    for (let i = 0; i < 60 * 4 && shot < 0; i++) {
      p.y = 200;
      p.vy = 0;
      w.step(idle);
      if (windup < 0 && e.mode === 'windup') windup = i;
      if (w.events.some((x) => x.t === 'snap')) shot = i;
    }
    expect(windup).toBeGreaterThanOrEqual(0);
    expect(shot - windup).toBeGreaterThanOrEqual(Math.floor(SHRIMP.windup * 60) - 1);
    const snap = w.s.projectiles.find((pr) => pr.kind === 'snap')!;
    // aimed at Vooo: left and upward
    expect(snap.vx).toBeLessThan(0);
    expect(snap.vy).toBeGreaterThan(0);
    const hearts = w.s.hearts;
    for (let i = 0; i < 90 && w.s.hearts === hearts; i++) {
      p.y = 200;
      w.step(idle);
    }
    expect(w.s.hearts).toBe(hearts - 1);
    // bop the shrimp
    w.s.player.invuln = 0;
    run(w, 120, idle);
    dropOnto(w, e.x + e.w / 2, e.y + e.h + 4);
    const ev = collect(w, 30, idle);
    expect(ev.some((x) => x.t === 'stomp' && x.kind === 'shrimp')).toBe(true);
  });

  test('the Abyssal Great White Shark warns, charges along a lane, and is dazed (and only then easy to bop) after hitting the wall', () => {
    const w = new World(getLevel(9));
    w.s.player.x = 37900;
    w.s.player.y = 0;
    enterArena(w);
    const b = w.s.bosses[0];
    expect(b.kind).toBe('shark');
    let warned = false;
    let charges = 0;
    let dazed = 0;
    for (let i = 0; i < 60 * 20; i++) {
      w.s.player.invuln = 999;
      w.s.player.x = (w.level.arena.x0 + w.level.arena.x1) / 2;
      w.s.player.y = 200;
      const before = b.mode;
      w.step(idle);
      if (b.mode === 'windup') warned = true;
      if (before !== 'jump' && b.mode === 'jump') {
        // every charge comes after a warning, and is dead level and fast
        expect(warned).toBe(true);
        warned = false;
        charges++;
      }
      if (b.mode === 'jump') {
        expect(b.vy).toBe(0);
        expect(Math.abs(b.vx)).toBeGreaterThan(SHARK.charge * 0.9);
      }
      if (b.mode === 'walk' && b.aux === 1) dazed++;
    }
    expect(charges).toBeGreaterThanOrEqual(2);
    expect(dazed).toBeGreaterThan(60);
    // dazed, it sinks: bop it on the back
    while (!(b.mode === 'walk' && b.aux === 1)) w.step(idle);
    run(w, 30, idle);
    const hp = b.hp;
    w.s.player.invuln = 0;
    dropOnto(w, b.x + b.w / 2, b.y + b.h + 4);
    run(w, 20, idle);
    expect(b.hp).toBe(hp - 1);
  });

  test('Challenger Deep is under water and dark, lit only by Vooo and its creatures', () => {
    const lvl = getLevel(9);
    expect(lvl.theme).toBe('deep');
    expect(lvl.water).not.toBeNull();
    for (const c of lvl.colliders) if (c.kind === 'ground' && !c.floating) expect(c.y + c.h).toBeLessThan(lvl.water!);
    const kinds = new Set(lvl.enemies.map((e) => e.kind));
    for (const k of ['angler', 'jelly', 'shrimp'] as const) expect(kinds.has(k)).toBe(true);
    // every gate's wall reaches out of the water, so none can be swum over
    for (const g of lvl.stoneGates.filter((g) => g.w > 0)) {
      // the wall may be one rock or several touching pieces, together spanning the gate
      const pieces = lvl.colliders.filter((c) => c.floating && c.x < g.x + g.w && c.x + c.w > g.x && c.y <= g.y + g.h + 1).sort((p, q) => p.x - q.x);
      let reach = g.x;
      for (const c of pieces) if (c.x <= reach + 1 && c.y + c.h > lvl.water! + 200) reach = Math.max(reach, c.x + c.w);
      expect(reach, `gate at ${g.x} has a wall over it`).toBeGreaterThanOrEqual(g.x + g.w);
    }
  });
});

describe('The Memory Rift', () => {
  test('there is no combat: every creature is a friend, no boss, no arena, and nothing in it can hurt Vooo', () => {
    const lvl = getLevel(10);
    expect(lvl.theme).toBe('rift');
    expect(lvl.bosses.length).toBe(0);
    expect(lvl.enemies.length).toBeGreaterThan(20);
    expect(lvl.enemies.every((e) => e.friendly)).toBe(true);
    expect(lvl.lava.length).toBe(0);
    expect(lvl.slicers.length).toBe(0);
    // every kind of old foe comes back
    const kinds = new Set(lvl.enemies.map((e) => e.kind));
    for (const k of Object.keys(ENEMIES)) expect(kinds.has(k as never), k).toBe(true);
    // and every old boss is there, at peace
    const cameos = new Set((lvl.cameos ?? []).map((c) => c.kind));
    for (const k of ['strawberry', 'cherry', 'banana', 'grape', 'floof', 'sponge', 'shark'] as const) expect(cameos.has(k), k).toBe(true);
  });

  test('friends wave and hop for joy, but neither hurt Vooo nor get bopped', () => {
    const w = new World(flatLevel((b) => b.friend('strawberry', 500).friend('urchin', 700).friend('jelly', 900, 200)));
    const p = w.s.player;
    p.x = 400;
    let hops = 0;
    for (let i = 0; i < 60 * 4; i++) {
      w.step(i % 40 < 20 ? right : idle);
      hops += w.events.filter((e) => e.t === 'enemyHop').length;
    }
    expect(hops).toBeGreaterThan(0);
    // stand inside each friend, then drop on each from above: no hurt, no bop
    for (const e of w.s.enemies) {
      p.x = e.x;
      p.y = e.y;
      run(w, 10, idle);
      dropOnto(w, e.x + e.w / 2, e.y + e.h + 4);
      const ev = collect(w, 20, idle);
      expect(ev.some((x) => x.t === 'hurt' || x.t === 'stomp'), e.kind).toBe(false);
      expect(e.alive).toBe(true);
    }
    expect(w.s.hearts).toBe(w.s.maxHearts);
    // a friend stays where it was put rather than patrolling off
    expect(Math.abs(w.s.enemies[0].x - 500)).toBeLessThan(40);
  });

  test('memories give no points, are each found once, and every one is within reach of the way', () => {
    const lvl = getLevel(10);
    const mems = lvl.memories!;
    expect(mems.length).toBeGreaterThanOrEqual(10);
    for (const m of mems) expect(m.text.length).toBeGreaterThan(20);
    const w = new World(lvl);
    const p = w.s.player;
    const score = w.s.score;
    const found: number[] = [];
    mems.forEach((m) => {
      p.x = m.x - p.w / 2;
      p.y = m.y - p.h / 2;
      p.vy = 0;
      w.step(idle);
      for (const e of w.events) if (e.t === 'memory') found.push(e.found);
    });
    expect(found).toEqual(mems.map((_, i) => i + 1));
    expect(w.s.score).toBe(score);
    // each floats over a surface Vooo can stand on, low enough to touch with a jump
    for (const m of mems) {
      const floor = surfaceBelow(w, m.x, m.y, 400);
      expect(floor, `memory at ${m.x}`).toBeTruthy();
      expect(m.y - topAt(floor!, m.x), `memory at ${m.x}`).toBeLessThan(140);
    }
  });

  test('the recorded run finds every memory and walks home', () => {
    const lvl = getLevel(10);
    const w = new World(lvl);
    let found = 0;
    for (const inp of tapeInputs(JSON.parse(readFileSync(new URL('../bot/tapes/level10.json', import.meta.url), 'utf8')))) {
      w.step(inp);
      for (const e of w.events) if (e.t === 'memory') found = e.found;
      if (w.s.complete) break;
    }
    expect(w.s.complete).toBe(true);
    expect(found).toBe(lvl.memories!.length);
    expect(w.s.hearts).toBe(w.s.maxHearts);
  });
});

describe('treasure chest prompt', () => {
  test('walking up to a chest shows its Open prompt, and Action there opens it without firing', async () => {
    const { getLevel } = await import('../../src/sim/levels');
    const { World } = await import('../../src/sim/world');
    const { CHEST } = await import('../../src/sim/items');
    const level = getLevel(1);
    const i = level.chests.findIndex((c) => !!c.item);
    const def = level.chests[i];
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    w.s.abilities.slingshot = true;
    // standing a little short of it, on its ground
    p.x = def.x - 80;
    p.y = def.y;
    p.vx = 0;
    const idle = { left: false, right: false, jump: false, down: false, fire: false };
    for (let f = 0; f < 10; f++) w.step(idle);
    expect(p.grounded).toBe(true);
    expect(w.s.chestNear).toBe(i);
    expect(w.s.chests[i].opened).toBe(false);
    // further off: no prompt
    const w2 = new World(level);
    w2.s.player.x = def.x - CHEST.reach - 120;
    w2.s.player.y = def.y;
    for (let f = 0; f < 10; f++) w2.step(idle);
    expect(w2.s.chestNear).toBe(-1);
    // Action at the prompt lifts the lid: the item, and no pebble
    w.step({ ...idle, fire: true });
    expect(w.s.chests[i].opened).toBe(true);
    expect(w.s.cutscene?.kind).toBe('item');
    expect(w.s.pebbles.length).toBe(0);
    expect(w.s.chestNear).toBe(-1);
  });
});
