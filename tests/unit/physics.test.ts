import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { PHYS, PLAYER } from '../../src/sim/constants';
import { flatLevel, input, run } from '../helpers/flat';

const idle = input();
const right = input({ right: true });

describe('grounded stability', () => {
  test('standing on flat ground never jitters', () => {
    const w = new World(flatLevel());
    run(w, 10, idle);
    const ys = new Set<number>();
    for (let i = 0; i < 1200; i++) {
      w.step(idle);
      ys.add(w.s.player.y);
      expect(w.s.player.grounded).toBe(true);
    }
    expect([...ys]).toEqual([0]);
  });

  test('standing on a one-way platform never jitters and never sinks', () => {
    const w = new World(flatLevel((b) => b.plat(60, 100, 200)));
    w.s.player.y = 140;
    run(w, 30, idle);
    expect(w.s.player.y).toBe(100);
    for (let i = 0; i < 1200; i++) {
      w.step(i % 30 < 15 ? input({ right: true }) : input({ left: true }));
      expect(w.s.player.x).toBeGreaterThan(60);
      expect(w.s.player.x + w.s.player.w).toBeLessThan(260);
      expect(w.s.player.y).toBe(100);
    }
  });

  test('running across many ground seams stays perfectly level', () => {
    const w = new World(
      flatLevel((b) => {
        for (let x = 300; x < 3000; x += 37) b.ground(x, x + 37);
      }),
    );
    run(w, 5, idle);
    for (let i = 0; i < 500; i++) {
      w.step(right);
      expect(w.s.player.y).toBe(0);
    }
  });
});

describe('jumping', () => {
  function jumpHeight(holdFrames: number): number {
    const w = new World(flatLevel());
    run(w, 5, idle);
    let maxY = 0;
    for (let f = 0; f < 120; f++) {
      w.step(input({ jump: f < holdFrames }));
      maxY = Math.max(maxY, w.s.player.y);
    }
    expect(w.s.player.y).toBe(0);
    expect(w.s.player.grounded).toBe(true);
    return maxY;
  }

  test('full jump reaches about 134 units and lands exactly on the ground', () => {
    const h = jumpHeight(60);
    expect(h).toBeGreaterThan(125);
    expect(h).toBeLessThan(145);
  });

  test('tapping jump gives a short hop (variable jump height)', () => {
    const tap = jumpHeight(2);
    expect(tap).toBeGreaterThan(55);
    expect(tap).toBeLessThan(95);
  });

  test('double jump adds height once; a third press does nothing', () => {
    const w = new World(flatLevel());
    run(w, 5, idle);
    let jumpEvents = 0;
    let doubleEvents = 0;
    let maxY = 0;
    for (let f = 0; f < 150; f++) {
      // press at 0, re-press at 20, re-press again at 40
      const held = (f >= 0 && f < 18) || (f >= 20 && f < 38) || (f >= 40 && f < 60);
      w.step(input({ jump: held }));
      for (const e of w.events) {
        if (e.t === 'jump') jumpEvents++;
        if (e.t === 'doubleJump') doubleEvents++;
      }
      maxY = Math.max(maxY, w.s.player.y);
    }
    expect(jumpEvents).toBe(1);
    expect(doubleEvents).toBe(1);
    expect(maxY).toBeGreaterThan(200);
  });

  test('holding jump does not auto-repeat', () => {
    const w = new World(flatLevel());
    run(w, 5, idle);
    let jumps = 0;
    for (let f = 0; f < 240; f++) {
      w.step(input({ jump: true }));
      jumps += w.events.filter((e) => e.t === 'jump' || e.t === 'doubleJump').length;
    }
    expect(jumps).toBe(1);
  });

  test('coyote time allows a jump just after walking off a ledge', () => {
    const w = new World(flatLevel((b) => b.ground(0, 400)));
    // replace ground: make a ledge at x=400 by building a custom level
    const lvl = flatLevel(undefined, 2000);
    lvl.colliders = lvl.colliders.filter((c) => c.kind !== 'ground');
    lvl.colliders.push({ id: 900, kind: 'ground', x: 0, y: -400, w: 400, h: 400, oneway: false, surfaceVx: 0 });
    const w2 = new World(lvl);
    run(w2, 5, idle);
    let offAt = -1;
    for (let f = 0; f < 200; f++) {
      w2.step(right);
      if (!w2.s.player.grounded) {
        offAt = f;
        break;
      }
    }
    expect(offAt).toBeGreaterThan(0);
    run(w2, 3, right); // 3 frames into the air, still inside coyote time
    w2.step(input({ right: true, jump: true }));
    expect(w2.events.some((e) => e.t === 'jump')).toBe(true);
    expect(w2.s.player.vy).toBeCloseTo(PHYS.jumpVel - PHYS.gravityUp / 60, 0);
    void w;
  });

  test('after coyote time expires only the air jump remains', () => {
    const lvl = flatLevel(undefined, 2000);
    lvl.colliders = lvl.colliders.filter((c) => c.kind !== 'ground');
    lvl.colliders.push({ id: 900, kind: 'ground', x: 0, y: -400, w: 400, h: 400, oneway: false, surfaceVx: 0 });
    const w = new World(lvl);
    run(w, 5, idle);
    while (w.s.player.grounded) w.step(right);
    run(w, 12, right);
    w.step(input({ right: true, jump: true }));
    expect(w.events.some((e) => e.t === 'doubleJump')).toBe(true);
    run(w, 3, right);
    w.step(input({ right: true, jump: true }));
    expect(w.events.some((e) => e.t === 'jump' || e.t === 'doubleJump')).toBe(false);
  });

  test('jump buffering: pressing just before landing still jumps', () => {
    const w = new World(flatLevel());
    run(w, 5, idle);
    // big jump, then release; press again a few frames before touching down
    let f = 0;
    w.step(input({ jump: true }));
    w.step(input({ jump: true }));
    w.step(input({ jump: true }));
    // perform the double jump now so the next press must be a buffered ground jump
    w.step(idle);
    w.step(input({ jump: true }));
    w.step(idle);
    let jumped = false;
    for (f = 0; f < 200; f++) {
      const p = w.s.player;
      const nearGround = p.vy < 0 && p.y < 18 && p.y > 0;
      w.step(input({ jump: nearGround || jumped }));
      if (w.events.some((e) => e.t === 'jump')) {
        jumped = true;
        break;
      }
    }
    expect(jumped).toBe(true);
  });
});

describe('collisions', () => {
  test('walls stop the player and he never passes through', () => {
    const w = new World(flatLevel((b) => b.block(600, 80, 300)));
    run(w, 5, idle);
    run(w, 300, right);
    expect(w.s.player.x + w.s.player.w).toBe(600);
    expect(w.s.player.vx).toBe(0);
  });

  test('a falling player never tunnels through a thin platform', () => {
    const w = new World(flatLevel((b) => b.plat(60, 200, 200)));
    w.s.player.y = 2000;
    w.s.player.vy = -PHYS.maxFall;
    run(w, 200, idle);
    expect(w.s.player.y).toBe(200);
  });

  test('head bump on a ceiling stops upward motion', () => {
    const w = new World(flatLevel((b) => b.block(60, 200, 40, 150)));
    run(w, 5, idle);
    let maxY = 0;
    for (let f = 0; f < 80; f++) {
      w.step(input({ jump: true }));
      maxY = Math.max(maxY, w.s.player.y);
    }
    // block bottom is at 150 - 40 = 110; the head (58 tall) stops the body at 52
    expect(maxY).toBeLessThanOrEqual(110 - PLAYER.h + 0.001);
    expect(maxY).toBeGreaterThan(50);
  });

  test('one-way platforms can be jumped through from below and stood on', () => {
    const w = new World(flatLevel((b) => b.plat(40, 100, 200)));
    run(w, 5, idle);
    run(w, 60, (f) => input({ jump: f < 40 }));
    run(w, 30, idle);
    expect(w.s.player.y).toBe(100);
    expect(w.s.player.grounded).toBe(true);
  });

  test('holding down drops through a one-way platform', () => {
    const w = new World(flatLevel((b) => b.plat(40, 100, 200)));
    w.s.player.y = 130;
    run(w, 20, idle);
    expect(w.s.player.y).toBe(100);
    run(w, 60, input({ down: true }));
    expect(w.s.player.y).toBe(0);
  });

  test('head-corner correction lets the player slip past a ledge corner', () => {
    // block whose left edge overlaps the player's right side by a few units
    const w = new World(flatLevel((b) => b.block(100 + PLAYER.w - 6, 200, 40, 150)));
    run(w, 5, idle);
    const x0 = w.s.player.x;
    let maxY = 0;
    run(w, 40, (f) => {
      maxY = Math.max(maxY, w.s.player.y);
      return input({ jump: f < 30 });
    });
    expect(maxY).toBeGreaterThan(70);
    expect(w.s.player.x).toBeLessThan(x0);
  });
});

describe('determinism', () => {
  test('same inputs produce identical worlds', () => {
    const mk = () => new World(flatLevel((b) => {
      b.enemy('cherry', 600);
      b.enemy('strawberry', 900);
      b.enemy('banana', 1300);
    }));
    const a = mk();
    const b = mk();
    for (let f = 0; f < 900; f++) {
      const inp = input({ right: f % 200 < 150, jump: f % 47 < 12, left: f % 200 >= 170 });
      a.step(inp);
      b.step(inp);
    }
    expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s));
  });

  test('clones are independent copies', () => {
    const a = new World(flatLevel((b) => b.enemy('strawberry', 600)));
    run(a, 30, right);
    const c = a.clone();
    run(c, 60, right);
    expect(c.s.player.x).not.toBe(a.s.player.x);
    run(a, 60, right);
    expect(JSON.stringify(c.s)).toBe(JSON.stringify(a.s));
  });
});
