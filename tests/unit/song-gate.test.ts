// Every guardian's world has a song gate on the path before the arena: it stands on the ground,
// it blocks the way, it opens to its song played right before it (and only there), and the song
// tablet stands on solid ground on the main path.
import { expect, test } from 'vitest';
import { allLevels } from '../../src/sim/levels';
import { songGateNear } from '../../src/sim/features';
import { World } from '../../src/sim/world';

const idle = { left: false, right: false, jump: false, down: false };

for (const l of allLevels()) {
  const gi = l.stoneGates.findIndex((g) => g.song);
  if (gi < 0) continue;
  test(`${l.name}: the song gate blocks the way and opens to its song`, () => {
    const g = l.stoneGates[gi];
    const w = new World(l, {});
    w.s.stoneGatesT = w.s.stoneGatesT.map((_t, i) => (l.stoneGates[i].song ? -1 : 0));
    for (const e of w.s.enemies) e.alive = false;
    const p = w.s.player;
    p.x = g.x - 260;
    p.y = g.y + 40;
    for (let f = 0; f < 60; f++) w.step(idle);
    expect(p.grounded).toBe(true);
    expect(Math.abs(p.y - g.y)).toBeLessThan(8);
    // walking into it: stopped
    for (let f = 0; f < 120; f++) w.step({ ...idle, right: true });
    expect(p.x + p.w).toBeLessThanOrEqual(g.x + 1);
    expect(songGateNear(w)).toBe(gi);
    // the song, played there, opens it
    w.step({ ...idle, song: true });
    expect(w.s.stoneGatesT[gi]).toBeGreaterThanOrEqual(0);
    for (let f = 0; f < 200; f++) w.step({ ...idle, right: true });
    expect(p.x).toBeGreaterThan(g.x + g.w);
  });

  test(`${l.name}: a song played far from the gate does nothing`, () => {
    const g = l.stoneGates[gi];
    const w = new World(l, {});
    const p = w.s.player;
    p.x = g.x - 2000;
    w.step({ ...idle, song: true });
    expect(w.s.stoneGatesT[gi]).toBe(-1);
  });
}

for (const l of allLevels())
  test(`${l.name}: the song tablet stands on the ground`, () => {
    const t = l.tablet!;
    const w = new World(l, {});
    const p = w.s.player;
    p.x = t.x - p.w / 2;
    p.y = t.y + 30;
    for (const e of w.s.enemies) e.alive = false;
    for (let f = 0; f < 60; f++) w.step(idle);
    expect(p.grounded).toBe(true);
    expect(Math.abs(p.y - t.y)).toBeLessThan(40);
  });
