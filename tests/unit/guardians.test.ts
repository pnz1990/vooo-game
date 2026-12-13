import { describe, expect, test } from 'vitest';
import { World } from '../../src/sim/world';
import { flatLevel, input, run } from '../helpers/flat';
import { getLevel } from '../../src/sim/levels';
import type { Abilities, BossKind, BossState } from '../../src/sim/types';

const idle = input();

function fight(kind: BossKind, abilities: Partial<Abilities> = {}, extra: Record<string, unknown> = {}) {
  const w = new World(
    flatLevel((b) => {
      b.arena(1000, 1900);
      b.boss({ kind, x: 1600, hp: 4, ...extra });
      b.goal(2200);
    }, 2600),
    { abilities },
  );
  let guard = 0;
  while (!w.s.arenaActive && guard++ < 600) w.step(input({ right: true }));
  run(w, 100, idle);
  const b = w.s.bosses[0];
  b.mode = 'walk';
  b.vx = 0;
  b.invuln = 0;
  return { w, b };
}

function stomp(w: World, b: BossState) {
  const p = w.s.player;
  b.mode = 'walk';
  b.vx = 0;
  b.invuln = 0;
  p.invuln = 0;
  p.x = b.x + b.w / 2 - p.w / 2;
  p.y = b.y + b.h + 60;
  p.vy = -200;
  p.vx = 0;
  p.grounded = false;
  p.ground = null;
  const ev: string[] = [];
  for (let i = 0; i < 30; i++) {
    w.step(idle);
    for (const e of w.events) ev.push(e.t);
  }
  return ev;
}

describe('every guardian has its own way to be beaten', () => {
  test('Cherry King: his crown turns a stomp; a pebble knocks it off, then a stomp hurts; the crown goes back on', () => {
    const { w, b } = fight('cherry', { slingshot: true });
    const ev = stomp(w, b);
    expect(ev).toContain('bossGuard');
    expect(b.hp).toBe(4);
    // a pebble at the crown
    w.s.pebbles.push({ id: 999, x: b.x + b.w / 2, y: b.y + b.h / 2, vx: 0, vy: 0, life: 0.5 });
    w.step(idle);
    expect(b.exposed).toBeGreaterThan(0);
    stomp(w, b);
    expect(b.hp).toBe(3);
    expect(b.exposed).toBe(0);
    // crowned again: the next stomp glances off
    stomp(w, b);
    expect(b.hp).toBe(3);
  });

  test('Cherry King without the slingshot: no crown guard, so the fight can always be won', () => {
    const { w, b } = fight('cherry');
    stomp(w, b);
    expect(b.hp).toBe(3);
  });

  test('Bannamageddon: his peel turns a stomp; the Thorn Sword splits it, then a stomp hurts', () => {
    const { w, b } = fight('banana', { sword: true });
    expect(stomp(w, b)).toContain('bossGuard');
    expect(b.hp).toBe(4);
    // swing at him from close by
    const p = w.s.player;
    run(w, 60, idle);
    b.mode = 'walk';
    b.vx = 0;
    p.x = b.x - p.w - 20;
    p.y = b.y;
    p.facing = 1;
    p.vx = 0;
    w.step(input({ fire: true }));
    run(w, 10, idle);
    expect(b.exposed).toBeGreaterThan(0);
    stomp(w, b);
    expect(b.hp).toBe(3);
  });

  test('the Speedy Triplets spit volleys of seeds, and a seed turned back by the Acorn Shield is a hit', () => {
    const { w, b } = fight('strawberry', { shield: true }, { look: 'triplets' });
    const p = w.s.player;
    // stand well away, facing them, shield ready
    p.x = b.x - 420;
    p.y = b.y;
    p.facing = 1;
    b.attackTimer = 0.1;
    let spat = 0;
    let blocked = 0;
    const hp0 = b.hp;
    for (let i = 0; i < 60 * 4 && b.hp === hp0; i++) {
      // keep them in place so the seeds come straight at Vooo
      if (b.mode === 'jump') { b.mode = 'walk'; b.vy = 0; }
      b.actionTimer = 5;
      p.facing = 1;
      w.step(idle);
      spat += w.events.filter((e) => e.t === 'spit').length;
      blocked += w.events.filter((e) => e.t === 'block').length;
    }
    expect(spat).toBeGreaterThanOrEqual(1);
    expect(blocked).toBeGreaterThanOrEqual(1);
    expect(b.hp).toBe(hp0 - 1);
  });

  test('the guardians get tougher through the adventure (more hits), the first one gentle', () => {
    const hits = [1, 2, 3, 4, 5, 6, 8, 9].map((id) => getLevel(id).bosses.reduce((n, b) => n + b.hp, 0));
    expect(hits[0]).toBeLessThanOrEqual(3);
    for (let i = 1; i < hits.length; i++) expect(hits[i], `level order ${i}`).toBeGreaterThanOrEqual(hits[i - 1]);
    expect(hits[hits.length - 1]).toBeGreaterThanOrEqual(7);
  });
});
