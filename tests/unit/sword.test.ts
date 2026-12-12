import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { flatLevel, input, run } from '../helpers/flat';
import { SWORD } from '../../src/sim/items';

const press = (w: World) => {
  w.step(input({ fire: true }));
  w.step(input());
};

describe('the Thorn Sword', () => {
  test('a swing pops an enemy right in front of Vooo, but not one behind him', () => {
    const lvl = flatLevel((b) => {
      b.enemy('strawberry', 460, 0, -1);
      b.enemy('strawberry', 260, 0, 1);
    });
    const w = new World(lvl, { abilities: { sword: true } });
    run(w, 5, input());
    const p = w.s.player;
    const [front, back] = w.s.enemies;
    p.x = front.x - p.w - 30;
    back.x = p.x - back.w - 40;
    p.facing = 1;
    press(w);
    let slashed = false;
    for (let i = 0; i < 20; i++) {
      w.step(input());
      if (w.events.some((e) => e.t === 'slash')) slashed = true;
    }
    expect(front.alive).toBe(false);
    expect(back.alive).toBe(true);
    expect(w.s.score).toBeGreaterThan(0);
    void slashed;
  });

  test('a thorn tangle walls Vooo off until the sword cuts it', () => {
    const lvl = flatLevel((b) => b.tangle(700, 0));
    const w = new World(lvl, { abilities: { sword: true } });
    run(w, 240, input({ right: true }));
    const p = w.s.player;
    const t = lvl.tangles![0];
    expect(p.x + p.w).toBeLessThanOrEqual(t.x + 1);
    // without the sword, Action does nothing to it
    const w0 = new World(lvl);
    run(w0, 240, input({ right: true }));
    run(w0, 30, (f) => input({ right: true, fire: f % 10 === 0 }));
    expect(w0.s.tanglesCut[0]).toBe(false);
    // it is too tall to jump over
    run(w0, 120, (f) => input({ right: true, jump: f % 24 < 12 }));
    expect(w0.s.player.x).toBeLessThan(t.x);
    // with it, one swing and the way is open
    press(w);
    run(w, 10, input());
    expect(w.s.tanglesCut[0]).toBe(true);
    run(w, 120, input({ right: true }));
    expect(w.s.player.x).toBeGreaterThan(t.x + t.w + 50);
  });

  test('a swing knocks a pea out of the air', () => {
    const lvl = flatLevel((b) => b.enemy('pod', 900, 0, -1));
    const w = new World(lvl, { abilities: { sword: true } });
    const p = w.s.player;
    p.x = 500;
    p.facing = 1;
    const h0 = w.s.hearts;
    let swung = false;
    for (let i = 0; i < 60 * 6; i++) {
      const pea = w.s.projectiles.find((pr) => pr.kind === 'seed' && !pr.dead);
      const fire = !!pea && !swung && pea.x - (p.x + p.w) < 90;
      if (fire) swung = true;
      w.step(input({ fire }));
      if (swung && w.events.some((e) => e.t === 'slash' && e.what === 'shot')) break;
    }
    expect(swung).toBe(true);
    expect(w.s.hearts).toBe(h0);
  });

  test('with the slingshot too, Action shoots at things far away and swings at things up close', () => {
    const lvl = flatLevel((b) => b.enemy('strawberry', 1000, 0, -1));
    const w = new World(lvl, { abilities: { sword: true, slingshot: true } });
    run(w, 5, input());
    const p = w.s.player;
    const e = w.s.enemies[0];
    p.x = e.x - 420;
    p.facing = 1;
    press(w);
    expect(w.s.pebbles.length).toBe(1);
    expect(w.s.swingT).toBe(0);
    run(w, 60, input());
    const w2 = new World(lvl, { abilities: { sword: true, slingshot: true } });
    run(w2, 5, input());
    const e2 = w2.s.enemies[0];
    w2.s.player.x = e2.x - w2.s.player.w - 40;
    w2.s.player.facing = 1;
    press(w2);
    expect(w2.s.pebbles.length).toBe(0);
    expect(w2.s.swingT).toBeGreaterThan(SWORD.time - 0.05);
  });

  test('friends are never hit: no swing and no pebble pops them, and the slingshot does not aim at them', () => {
    const lvl = flatLevel((b) => b.friend('strawberry', 700, 0, -1));
    const w = new World(lvl, { abilities: { sword: true, slingshot: true } });
    run(w, 5, input());
    const f = w.s.enemies[0];
    const p = w.s.player;
    p.x = f.x - p.w - 30;
    p.facing = 1;
    press(w);
    run(w, 20, input());
    expect(f.alive).toBe(true);
    p.x = f.x - 400;
    press(w);
    run(w, 60, input());
    expect(f.alive).toBe(true);
  });
});

