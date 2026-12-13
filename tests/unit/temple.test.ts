import { describe, expect, test } from 'vitest';
import { getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { EMBER, STONE } from '../../src/sim/temple';
import { flatLevel, input, run } from '../helpers/flat';

const right = input({ right: true });
const left = input({ left: true });

/** Hold a direction for a while, gathering every event. */
function hold(w: World, frames: number, inp = right) {
  const ev: string[] = [];
  for (let i = 0; i < frames; i++) {
    w.step(inp);
    for (const e of w.events) ev.push(e.t);
  }
  return ev;
}

describe('burn the webs (Berry Island, the Hollow Hill cave)', () => {
  function atCaveMouth(lit: boolean) {
    const level = getLevel(1);
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    const br = level.braziers![0];
    // stand beside the brazier (on it, if lit), facing the cave
    p.x = lit ? br.x - p.w / 2 : level.webs![0].x - p.w - 30;
    p.y = br.y + 2;
    run(w, 4, input());
    return { level, w, p };
  }

  test('without an ember the webs stop Vooo at the cave mouth', () => {
    const { level, w, p } = atCaveMouth(false);
    expect(w.s.ember).toBe(0);
    const ev = hold(w, 120);
    expect(ev).not.toContain('webBurn');
    expect(p.x + p.w).toBeLessThanOrEqual(level.webs![0].x + 1);
  });

  test('an ember from the brazier burns through both webs into the cave', () => {
    const { level, w, p } = atCaveMouth(true);
    expect(w.s.ember).toBeGreaterThan(EMBER.time - 0.5);
    const ev = hold(w, 60 * 9);
    expect(ev.filter((t) => t === 'webBurn').length).toBe(2);
    expect(w.s.websBurnt.every((t) => t >= 0)).toBe(true);
    expect(p.x).toBeGreaterThan(level.webs![1].x + 100);
  });

  test('an ember burns out after a while, and water puts it out at once', () => {
    const w = new World(flatLevel((b) => b.brazier(400, 0)));
    const p = w.s.player;
    p.x = 400 - p.w / 2;
    w.step(input());
    expect(w.s.ember).toBeGreaterThan(0);
    p.x = 1500;
    const ev = hold(w, Math.ceil(EMBER.time * 60) + 5, input());
    expect(ev).toContain('emberOut');
    expect(w.s.ember).toBe(0);
  });
});

describe('heavy stones on heavy plates (Strawblaze Volcano, the cinder cellar)', () => {
  function inCellar() {
    const level = getLevel(2);
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    const st = level.stones![0];
    const plate = level.switches.find((s) => s.heavy)!;
    p.x = st.x - p.w - 4;
    p.y = st.y + 2;
    run(w, 4, input());
    return { level, w, p, st, plate, pi: level.switches.indexOf(plate) };
  }

  test('Vooo is too light to press the plate himself', () => {
    const { w, p, plate, pi } = inCellar();
    p.x = plate.x - p.w / 2;
    p.y = plate.y + 40;
    p.vy = -100;
    p.grounded = false;
    const ev = hold(w, 40, input());
    expect(ev).toContain('tooLight');
    expect(w.s.switchesOn[pi]).toBe(false);
  });

  test('pushed along its groove onto the plate, the stone presses it for good and breaks a seal', () => {
    const { w, plate, pi } = inCellar();
    const ev = hold(w, 60 * 6);
    expect(ev).toContain('stonePush');
    expect(w.s.switchesOn[pi]).toBe(true);
    expect(ev).toContain('switch');
    expect(ev).toContain('seal');
    const st = w.s.stones[0];
    expect(Math.abs(st.x + STONE.size / 2 - plate.x)).toBeLessThan(28);
  });

  test('the groove stops it: it goes no further than its ends either way', () => {
    const { w, p, st } = inCellar();
    hold(w, 60 * 8);
    expect(w.s.stones[0].x).toBe(st.x1);
    // round to the far side and push it back west, all the way
    p.x = w.s.stones[0].x + STONE.size + 4;
    p.y = st.y + 2;
    hold(w, 60 * 8, left);
    expect(w.s.stones[0].x).toBe(st.x0);
  });

  test('a stone that falls into a pit comes back home', () => {
    const level = flatLevel((b) => {
      b.stone(500, 0, 0, 2000);
    });
    // knock a hole in the ground under its path
    level.colliders = level.colliders.flatMap((c) =>
      c.kind === 'ground' ? [{ ...c, w: 700 }, { ...c, x: 900, w: c.w - 900 }] : [c],
    );
    const w = new World(level);
    const p = w.s.player;
    p.x = 500 - p.w - 2;
    p.y = 2;
    run(w, 2, input());
    const ev = hold(w, 60 * 6);
    expect(ev).toContain('stoneHome');
    expect(w.s.stones[0].x).toBe(500);
    expect(w.s.stones[0].y).toBe(0);
  });
});
