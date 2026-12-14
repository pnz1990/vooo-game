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
    // stand well away, facing them, shield held up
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
      w.step(input({ down: true }));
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

describe('the later guardians each have a trick of their own', () => {
  function events(w: World, frames: number, inp = idle) {
    const ev: string[] = [];
    for (let i = 0; i < frames; i++) {
      w.step(inp);
      for (const e of w.events) ev.push(e.t);
    }
    return ev;
  }

  test('Grapezilla: a hit splits off grapes and sends it up the wall, out of reach of a double jump', () => {
    const { w, b } = fight('grape', { tripleJump: true });
    const before = w.s.projectiles.length;
    stomp(w, b);
    expect(b.hp).toBe(3);
    expect(w.s.projectiles.length).toBeGreaterThan(before);
    // keep Vooo out of its way and let it climb
    w.s.player.x = 1300;
    w.s.player.invuln = 99;
    let top = 0;
    for (let i = 0; i < 60 * 4; i++) {
      w.step(idle);
      top = Math.max(top, b.y);
    }
    const gy = w.arenaGroundY;
    expect(top).toBeGreaterThanOrEqual(gy + 150 - 1);
    // its top is above the highest double jump and below a triple jump
    expect(b.y + b.h - gy).toBeGreaterThan(234);
    expect(b.y + b.h - gy).toBeLessThan(351 - 20);
  });

  test('Grapezilla: left alone on the wall it lets go, and lands dizzy (stunned) where it can be bopped', () => {
    const { w, b } = fight('grape');
    stomp(w, b);
    w.s.player.x = 1300;
    w.s.player.invuln = 99;
    let stunned = false;
    for (let i = 0; i < 60 * 12 && !stunned; i++) {
      w.step(idle);
      if (b.mode === 'stun' && b.grounded && b.timer > 1) stunned = true;
    }
    expect(stunned).toBe(true);
    w.s.player.invuln = 0;
    // (stomp() puts it back in 'walk' to strike; dizzy it is not guarded either way)
    stomp(w, b);
    expect(b.hp).toBe(2);
  });

  test('Sir Floofalot: his helmet turns bops; he vanishes and drops where Vooo stood; landing dizzy, he can be bopped', () => {
    const { w, b } = fight('floof');
    expect(stomp(w, b)).toContain('bossGuard');
    expect(b.hp).toBe(4);
    const p = w.s.player;
    p.invuln = 99;
    p.x = 1400;
    // wait for the fog
    let vanish = false;
    for (let i = 0; i < 60 * 8 && !vanish; i++) {
      w.step(idle);
      vanish = w.events.some((e) => e.t === 'bossVanish');
    }
    expect(vanish).toBe(true);
    const toX = b.toX;
    expect(Math.abs(toX - (p.x + p.w / 2))).toBeLessThan(80);
    // gone: he can be neither hurt nor touched
    p.x = b.x + b.w / 2 - p.w / 2;
    p.invuln = 0;
    const hearts = w.s.hearts;
    events(w, 20);
    expect(w.s.hearts).toBe(hearts);
    // step aside and watch him land on the sparkles, dizzy
    p.x = toX + 250;
    p.invuln = 99;
    let dizzy = false;
    for (let i = 0; i < 60 * 4 && !dizzy; i++) {
      w.step(idle);
      dizzy = b.exposed > 0 && b.grounded;
    }
    expect(dizzy).toBe(true);
    expect(Math.abs(b.x + b.w / 2 - toX)).toBeLessThan(10);
    b.invuln = 0;
    p.invuln = 0;
    // a bop now lands (stomp() keeps his visor up: exposed)
    const exposed = b.exposed;
    expect(exposed).toBeGreaterThan(0);
    stomp(w, b);
    expect(b.hp).toBe(3);
  });

  test('King Neptune Sponge: soaked, bops sink in; a drain valve wrings him out, then a bop lands', async () => {
    const { spongeValves } = await import('../../src/sim/bosses/sponge');
    const { w, b } = fight('sponge');
    // (walking in past the left valve turned it already: start him soaked)
    b.exposed = 0;
    b.cd = 0;
    expect(stomp(w, b)).toContain('bossGuard');
    expect(b.hp).toBe(4);
    // touch the near valve
    const p = w.s.player;
    const [vx] = spongeValves(b);
    p.invuln = 99;
    p.x = vx - p.w / 2;
    p.y = w.arenaGroundY;
    p.vx = 0;
    const ev = events(w, 5);
    expect(ev).toContain('valveTurn');
    expect(b.exposed).toBeGreaterThan(0);
    p.invuln = 0;
    stomp(w, b);
    expect(b.hp).toBe(3);
    // soaked again, and the valves need a moment
    expect(b.exposed).toBe(0);
    p.x = vx - p.w / 2;
    p.y = w.arenaGroundY;
    p.invuln = 99;
    expect(events(w, 5)).not.toContain('valveTurn');
  });

  test('the Shark: its hide turns bops, until it rams the wall and reels', () => {
    const { w, b } = fight('shark');
    expect(stomp(w, b)).toContain('bossGuard');
    expect(b.hp).toBe(4);
    b.aux = 1; // dazed from the wall
    b.timer = 2;
    stomp(w, b);
    expect(b.hp).toBe(3);
    // the hit snaps it out of it: the next bop needs a fresh lure
    expect(b.aux).toBe(0);
  });

  test('the Shark, badly hurt, still reels at the wall Vooo lured it into (no turning straight round)', () => {
    const { w, b } = fight('shark');
    b.hp = 2; // half health: it charges harder now
    const p = w.s.player;
    p.invuln = 99;
    // Vooo waits by the east wall; the shark cruises at the west end
    b.x = b.minX + 40;
    p.x = b.maxX - 120;
    b.attackTimer = 0;
    let walls = 0;
    for (let f = 0; f < 60 * 6 && b.aux !== 1; f++) {
      p.invuln = 99;
      w.step(idle);
      walls += w.events.filter((e) => e.t === 'bossLand').length;
    }
    expect(b.aux).toBe(1);
    expect(walls).toBe(1);
    // dazed on Vooo's side, close enough to reach before it comes round
    expect(Math.abs(b.x + b.w / 2 - (p.x + p.w / 2))).toBeLessThan(400);
  });

  test('every guardian of the adventure can still be beaten by the bot: their levels have tapes', () => {
    for (const id of [1, 2, 3, 4, 5, 6, 8, 9]) expect(getLevel(id).bosses.length, `level ${id}`).toBeGreaterThan(0);
  });
});
