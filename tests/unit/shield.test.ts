import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { flatLevel, input, run } from '../helpers/flat';
import { PHYS } from '../../src/sim/constants';

const podLevel = () => flatLevel((b) => b.enemy('pod', 700, 0, -1));

function stand(shield: boolean, facing: 1 | -1) {
  const w = new World(podLevel(), { abilities: { shield } });
  w.s.player.x = 350;
  w.s.player.facing = facing;
  return w;
}

describe('the Pea Pod and the Acorn Shield', () => {
  test('a pea pod spits a pea along the ground at Vooo, and it hurts without the shield', () => {
    const w = stand(false, 1);
    const h0 = w.s.hearts;
    let spat = false;
    for (let i = 0; i < 60 * 6 && w.s.hearts === h0; i++) {
      w.step(input());
      if (w.s.projectiles.some((p) => p.kind === 'seed')) spat = true;
    }
    expect(spat).toBe(true);
    expect(w.s.hearts).toBe(h0 - 1);
  });

  test('facing the pod with the shield held up (Down), the pea bounces back and pops the pod; no heart is lost', () => {
    const w = stand(true, 1);
    const h0 = w.s.hearts;
    const pod = w.s.enemies[0];
    let blocked = false;
    for (let i = 0; i < 60 * 8 && pod.alive; i++) {
      w.step(input({ down: true }));
      if (w.events.some((e) => e.t === 'block')) blocked = true;
    }
    expect(blocked).toBe(true);
    expect(pod.alive).toBe(false);
    expect(w.s.hearts).toBe(h0);
  });

  test('the shield does nothing on its own: facing the pod without holding Down, the pea hurts', () => {
    const w = stand(true, 1);
    const h0 = w.s.hearts;
    for (let i = 0; i < 60 * 6 && w.s.hearts === h0; i++) w.step(input());
    expect(w.s.hearts).toBe(h0 - 1);
    expect(w.s.enemies[0].alive).toBe(true);
  });

  test('the shield only covers the front: a pea from behind still hurts', () => {
    const w = stand(true, -1);
    // (holding it up but facing away: Vooo never turns, the pea comes from behind)
    const h0 = w.s.hearts;
    for (let i = 0; i < 60 * 6 && w.s.hearts === h0; i++) w.step(input({ down: true }));
    expect(w.s.hearts).toBe(h0 - 1);
  });

  test('holding Down raises the shield: a slow walk, and a blast from above does no harm', () => {
    const w = new World(flatLevel(), { abilities: { shield: true } });
    run(w, 10, input());
    run(w, 60, input({ right: true, down: true }));
    expect(w.s.player.guard).toBe(true);
    expect(w.s.player.vx).toBeLessThanOrEqual(PHYS.runMax * PHYS.guardSpeedScale + 1);
    const h0 = w.s.hearts;
    const p = w.s.player;
    w.explode(p.x + p.w / 2, p.y + p.h + 20, 60, 'bomb');
    run(w, 2, input({ down: true }));
    expect(w.s.hearts).toBe(h0);
    // the same blast without holding it up hurts
    const w2 = new World(flatLevel(), { abilities: { shield: true } });
    run(w2, 10, input());
    const p2 = w2.s.player;
    w2.explode(p2.x + p2.w / 2, p2.y + p2.h + 20, 60, 'bomb');
    run(w2, 2, input());
    expect(w2.s.hearts).toBe(h0 - 1);
  });

  test('without the shield Down does nothing on solid ground (no guard, full speed)', () => {
    const w = new World(flatLevel());
    run(w, 10, input());
    run(w, 60, input({ right: true, down: true }));
    expect(w.s.player.guard).toBe(false);
    expect(w.s.player.vx).toBeGreaterThan(PHYS.runMax * 0.9);
  });

  test('a pea pod can be bopped', () => {
    const w = new World(podLevel());
    const pod = w.s.enemies[0];
    const p = w.s.player;
    p.x = pod.x + 6;
    p.y = pod.y + pod.h + 40;
    p.vy = -200;
    run(w, 30, input());
    expect(pod.alive).toBe(false);
  });
});
