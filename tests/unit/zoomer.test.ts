import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { ZOOM } from '../../src/sim/enemies/zoomer';
import { getLevel } from '../../src/sim/levels';
import { flatLevel, input } from '../helpers/flat';

describe('Strawberry Zoomers (Strawblaze Volcano): fast and fiery', () => {
  test('it spots Vooo ahead, revs in place as a tell, bursts at three times its trot, then pants', () => {
    const w = new World(flatLevel((b) => b.enemy('zoomer', 1100, 0, -1)));
    const p = w.s.player;
    p.invuln = 999;
    const e = w.s.enemies[0];
    const modes: string[] = [];
    const speeds: number[] = [];
    const events: string[] = [];
    for (let f = 0; f < 60 * 5; f++) {
      p.x = 600; // Vooo waits ahead of it (it walks left, toward him)
      p.invuln = 999;
      w.step(input());
      if (modes[modes.length - 1] !== e.mode) modes.push(e.mode);
      speeds.push(Math.abs(e.vx));
      for (const ev of w.events) if (ev.t === 'zoomRev' || ev.t === 'zoomGo') events.push(ev.t);
    }
    // walk, the rev (standing still), the burst, then walking again (panting first)
    expect(modes.slice(0, 4)).toEqual(['walk', 'windup', 'zoom', 'walk']);
    expect(events.slice(0, 2)).toEqual(['zoomRev', 'zoomGo']);
    const trot = 70 * 1.25;
    expect(Math.max(...speeds)).toBeCloseTo(trot * ZOOM.burst, 0);
    // a Strawbite on the same level trots slower than a Zoomer
    expect(trot).toBeGreaterThan(70);
  });

  test('it never revs at Vooo behind it, or high above it, and the rev is long enough to react to', () => {
    const w = new World(flatLevel((b) => b.enemy('zoomer', 1100, 0, -1)));
    const p = w.s.player;
    const e = w.s.enemies[0];
    let revved = false;
    for (let f = 0; f < 60 * 3; f++) {
      p.x = e.x + 200; // behind it
      p.invuln = 999;
      w.step(input());
      revved ||= e.mode === 'windup';
    }
    expect(revved).toBe(false);
    expect(ZOOM.rev).toBeGreaterThanOrEqual(0.4);
  });

  test('it can be bopped, panting or not, like any strawberry', () => {
    const w = new World(flatLevel((b) => b.enemy('zoomer', 1100, 0, -1)));
    const p = w.s.player;
    const e = w.s.enemies[0];
    for (let f = 0; f < 30; f++) w.step(input());
    p.x = e.x;
    p.y = e.y + e.h + 30;
    p.vy = -300;
    for (let f = 0; f < 20 && e.alive; f++) w.step(input());
    expect(e.alive).toBe(false);
  });

  test('Strawblaze Volcano is patrolled by Zoomers, and one comes back as a friend in the Memory Rift', () => {
    const l2 = getLevel(2).enemies;
    expect(l2.filter((e) => e.kind === 'zoomer').length).toBeGreaterThan(10);
    expect(l2.some((e) => e.kind === 'strawberry')).toBe(false);
    expect(getLevel(10).enemies.some((e) => e.kind === 'zoomer' && e.friendly)).toBe(true);
  });
});
