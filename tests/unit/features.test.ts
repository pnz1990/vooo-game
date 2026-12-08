import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { flatLevel, input, run } from '../helpers/flat';
import type { SimEvent } from '../../src/sim/types';

function events(w: World, frames: number, inp: (f: number) => ReturnType<typeof input>): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < frames; i++) {
    w.step(inp(i));
    out.push(...w.events);
  }
  return out;
}

describe('burrows', () => {
  test('pressing down at a hollow log brings Vooo out of the linked one, and back', () => {
    const w = new World(flatLevel((b) => b.block(2000, 300, 200).burrows(140, 0, 2100, 200)));
    const p = w.s.player;
    run(w, 20, input());
    const ev = events(w, 10, (f) => input({ down: f >= 2 }));
    const warp = ev.find((e) => e.t === 'warp');
    expect(warp).toMatchObject({ x: 2100, y: 200 });
    expect(p.x + p.w / 2).toBeCloseTo(2100);
    // holding down does not bounce straight back; a fresh press after the cooldown does
    run(w, 60, input({ down: true }));
    expect(p.grounded).toBe(true);
    expect(p.y).toBeCloseTo(200);
    expect(p.x + p.w / 2).toBeCloseTo(2100);
    run(w, 2, input());
    run(w, 2, input({ down: true }));
    expect(p.x + p.w / 2).toBeCloseTo(140);
  });

  test('down away from a burrow does nothing', () => {
    const w = new World(flatLevel((b) => b.burrows(600, 0, 2100, 0)));
    run(w, 20, input());
    const ev = events(w, 10, () => input({ down: true }));
    expect(ev.some((e) => e.t === 'warp')).toBe(false);
  });
});

describe('updrafts', () => {
  test('a column of rising air lifts Vooo far above any jump', () => {
    const w = new World(flatLevel((b) => b.updraft(400, 0, 700)));
    const p = w.s.player;
    let top = 0;
    for (let i = 0; i < 60 * 4; i++) {
      w.step(input({ right: p.x + p.w / 2 < 400 }));
      top = Math.max(top, p.y);
    }
    expect(top).toBeGreaterThan(600);
  });
});

describe('seed switches', () => {
  test('a stone gate blocks the way until its switch is pressed, then sinks for good', () => {
    const w = new World(flatLevel((b) => b.switchGate(300, 0, 900, 0, 40, 400)));
    const p = w.s.player;
    run(w, 60 * 4, input({ right: true }));
    // stepped on the switch on the way and the gate sank
    expect(w.s.switchesOn[0]).toBe(true);
    expect(p.x).toBeGreaterThan(1000);
  });

  test('without the switch the gate holds', () => {
    const w = new World(flatLevel((b) => b.switchGate(3000, 0, 900, 0, 40, 400)));
    const p = w.s.player;
    run(w, 60 * 4, input({ right: true }));
    expect(p.x + p.w).toBeLessThanOrEqual(900.01);
  });
});
