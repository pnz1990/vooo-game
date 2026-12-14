import { afterEach, describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { INPUTS, makeSearch, solveLevel } from '../bot/solver';
import { getLevel } from '../../src/sim/levels';
import { computeMarks, goodPrefix } from '../bot/marks';
import { flatLevel } from '../helpers/flat';

const realStep = World.prototype.step;
afterEach(() => {
  World.prototype.step = realStep;
});

describe('solver tooling', () => {
  test('a body thrown further in one frame than anything moves is reported as a physics glitch and never used', async () => {
    // a broken sim: crossing x 600 on the ground throws Vooo 600 to the right
    World.prototype.step = function (this: World, input) {
      realStep.call(this, input);
      const p = this.s.player;
      if (p.x > 600 && p.x < 700 && p.grounded) p.x += 600;
    };
    const res = await solveLevel(flatLevel((b) => b.goal(1800), 2000), { timeLimitMs: 30_000, maxFrames: 60 * 20 });
    expect(res.glitches.length).toBeGreaterThan(0);
    expect(res.glitches[0]).toMatch(/in one frame/);
  });

  test('a resumed solve keeps the given prefix at the head of its tape', async () => {
    const level = flatLevel((b) => b.goal(1500), 1700);
    const prefix = Array(90).fill(2); // hold right for 1.5 s
    const res = await solveLevel(level, { prefix, timeLimitMs: 30_000 });
    expect(res.solved).toBe(true);
    expect(res.masks.slice(0, 90)).toEqual(prefix);
  });

  test('marks find how much of an old tape still plays the same after a level edit further on', () => {
    const before = flatLevel((b) => b.goal(5500), 5800);
    const masks = Array(60 * 30).fill(2);
    const marks = computeMarks(before, masks);
    // the same level, with a wall added late: the start of the tape is still good, the rest not
    const after = flatLevel((b) => {
      b.goal(5500);
      b.rock(4200, 60, 400);
    }, 5800);
    const good = goodPrefix(after, masks, marks);
    expect(good).toBeGreaterThan(0);
    expect(good).toBeLessThan(masks.length);
    // and an untouched level keeps all of it
    expect(goodPrefix(before, masks, marks)).toBe(marks[marks.length - 1][0]);
  });

  test('fail fast: a beam that dies at the same frame again and again stops early instead of retrying for an hour', async () => {
    // a floor that vanishes under everyone at frame 200
    World.prototype.step = function (this: World, input) {
      realStep.call(this, input);
      if (this.s.frame === 200) this.s.player.mode = 'dead';
    };
    const t0 = Date.now();
    const res = await solveLevel(flatLevel((b) => b.goal(3800), 4000), { timeLimitMs: 120_000 });
    expect(res.solved).toBe(false);
    expect(res.failure).toMatch(/died out 3 times/);
    expect(Date.now() - t0).toBeLessThan(60_000);
  });
});

describe('world cloning', () => {
  test('the state stays plain data, and a fast copy equals a structured clone and is independent of it', async () => {
    const { getLevel } = await import('../../src/sim/levels');
    const { copyState } = await import('../../src/sim/world');
    const { input } = await import('../helpers/flat');
    for (const id of [1, 2, 4, 6, 8, 10]) {
      const w = new World(getLevel(id));
      for (let i = 0; i < 400; i++) w.step(input({ right: true, jump: i % 50 < 10 }));
      const plain = (v: unknown): boolean =>
        v === null || typeof v !== 'object' || ((Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype) && Object.values(v as object).every(plain));
      expect(plain(w.s), `level ${id} state holds a class instance, Map or Set: copyState would lose it`).toBe(true);
      const c = copyState(w.s);
      expect(c).toEqual(structuredClone(w.s));
      // stepping the clone leaves the original alone
      const w2 = w.clone();
      const x = w.s.player.x;
      for (let i = 0; i < 30; i++) w2.step(input({ right: true }));
      expect(w.s.player.x).toBe(x);
    }
  });
});

describe('solving on several threads', () => {
  test('a solve on 3 worker threads finds exactly the tape one thread finds', async () => {
    const { getLevel } = await import('../../src/sim/levels');
    const level = getLevel(9);
    const opts = { stopAtX: 1800, timeLimitMs: 240_000 };
    const one = await solveLevel(level, opts);
    const three = await solveLevel(level, { ...opts, workers: 3 });
    expect(one.solved).toBe(true);
    expect(three.solved).toBe(true);
    expect(three.masks).toEqual(one.masks);
    // (the threads finish their share of the winning layer; one thread stops at the first winner)
    expect(Math.abs(three.expansions - one.expansions)).toBeLessThan(2000);
    console.log(`1 thread ${one.ms} ms, 3 threads ${three.ms} ms, ${one.expansions} moves`);
  }, 600_000);
});

describe('route scoring', () => {
  test('under the land the route runs over is a dead end: it scores far below being up on it', async () => {
    const { makeSearch } = await import('../bot/solver');
    // a block of rock from 300 to 360 high, 600-1400 along; the route runs over its top
    const level = flatLevel((b) => {
      b.rock(600, 800, 60, 300);
      b.route([
        [100, 0],
        [600, 360],
        [1400, 360],
        [1600, 0],
      ]);
    }, 2000);
    const search = makeSearch(level);
    const at = (x: number, y: number) => {
      const w = new World(level);
      w.s.player.x = x;
      w.s.player.y = y;
      return search.score(w, -1);
    };
    const top = at(1000, 360);
    const under = at(1000, 150);
    const before = at(500, 100);
    expect(top - under).toBeGreaterThan(2000);
    // and short of the land, in the open, nothing is cut off: the way up is still the way on
    expect(under).toBeLessThan(before);
  });

  test('walking a cave floor toward a burrow, with the route doubling back over the roof above, is not cut off', async () => {
    const { makeSearch } = await import('../bot/solver');
    // a cave roof 220-280 high over 400-1600; the route runs along the floor to a burrow at 500,
    // pops up through it to the roof's top and doubles back along it to the right
    const level = flatLevel((b) => {
      b.rock(400, 1200, 60, 220);
      b.burrows(500, 280, 520, 0);
      b.route([
        [1500, 0],
        [520, 0],
        [500, 280],
        [1500, 280],
      ]);
    }, 2000);
    const search = makeSearch(level);
    const at = (x: number) => {
      const w = new World(level);
      w.s.player.x = x - w.s.player.w / 2;
      w.s.player.y = 0;
      return search.score(w, 0);
    };
    // every step left along the floor, toward the burrow, is progress
    let prev = at(1400);
    for (const x of [1200, 1000, 900, 800, 700, 600]) {
      const v = at(x);
      expect(v, `at ${x}`).toBeGreaterThan(prev);
      prev = v;
    }
  });

  test('a route drawn as a short cut down past a cliff corner does not count the drop beside it as cut off', async () => {
    const { makeSearch } = await import('../bot/solver');
    // a cliff top 400 high until x 1000; the route slants from its edge straight down to the floor
    const level = flatLevel((b) => {
      b.rock(0, 1000, 400);
      b.route([
        [100, 400],
        [950, 400],
        [1150, 0],
        [1800, 0],
      ]);
    }, 2000);
    const search = makeSearch(level);
    const at = (x: number, y: number) => {
      const w = new World(level);
      w.s.player.x = x;
      w.s.player.y = y;
      return search.score(w, -1);
    };
    // off the edge, beside the cliff face (the nearest bit of route is inside the rock corner): that
    // is further on than standing back on the top, not a dead end behind rock
    expect(at(1040, 400)).toBeGreaterThan(at(920, 400));
    expect(at(1010, 250)).toBeGreaterThan(at(920, 400));
  });

  test('pushing a heavy stone along is not being cut off from the route by it', () => {
    // the crate in Banana Factory's basement: pushing it scores above jumping it and leaving it
    const level = getLevel(4);
    const S = makeSearch(level);
    const at = (inp: (typeof INPUTS)[number], frames: number) => {
      const w = new World(level);
      w.s.enemies.length = 0;
      // (the three fuses and the lever before it pressed: the crate's stretch of the route is open)
      w.s.switchesOn = w.s.switchesOn.map((_, i) => i < 4);
      w.s.player.x = level.stones![0].x - 400;
      w.s.player.y = 0;
      for (let f = 0; f < frames; f++) w.step(inp);
      return w;
    };
    const right = INPUTS.find((i) => i.right && !i.left && !i.jump && !i.down && !i.fire)!;
    const pushed = at(right, 150);
    expect(pushed.s.stones[0].x).toBeGreaterThan(level.stones![0].x + 100);
    const hopped = new World(level);
    hopped.s.enemies.length = 0;
    hopped.s.switchesOn = [...pushed.s.switchesOn];
    hopped.s.player.x = pushed.s.player.x + 60;
    hopped.s.player.y = 0;
    expect(S.score(pushed)).toBeGreaterThan(S.score(hopped));
  });
});

