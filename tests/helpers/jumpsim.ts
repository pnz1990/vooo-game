// A human-style jump between two surfaces, tried in the real simulation: Vooo takes off running
// from surface a, jumps, double jumps (triple with the Wind Boots) with ordinary timing, and steers
// onto surface b. Used by the reach audit: a ledge counts as reachable only if Vooo actually lands
// on it, so thick undersides, low roofs and lips the height formula can't see are caught.
import { topAt } from '../../src/sim/collision';
import { PHYS } from '../../src/sim/constants';
import type { World } from '../../src/sim/world';
import type { Collider } from '../../src/sim/types';

const TIMINGS = [12, 16, 20];
/** off a cushion the rise is longer: the air jump comes later */
const CUSHION_TIMINGS = [16, 22, 28];

function attempt(base: World, a: Collider, b: Collider, x: number, dir: 1 | -1, delay: number, wait: boolean, jumps: number): boolean {
  const w = base.clone();
  const s = w.s;
  for (const e of s.enemies) e.alive = false;
  s.projectiles.length = 0;
  const p = s.player;
  const cushion = a.kind === 'bouncy';
  p.x = x - p.w / 2;
  p.y = topAt(a, Math.max(a.x, Math.min(a.x + a.w, x)));
  p.vx = dir * PHYS.runMax;
  p.vy = 0;
  p.grounded = true;
  p.ground = { kind: a.kind, id: a.id };
  p.jumps = 0;
  if (cushion) {
    // dropping onto a marshmallow cushion from a little hop, Jump held for the big bounce
    p.y += 70;
    p.vx = 0;
    p.vy = -300;
    p.grounded = false;
    p.ground = null;
    p.jumps = 1;
    // (Jump already held: not a fresh press)
    s.prevJump = true;
    let bounced = false;
    for (let f = 0; f < 40 && !bounced; f++) {
      w.step({ left: false, right: false, jump: true, down: false });
      bounced = w.events.some((e) => e.t === 'bounce');
    }
    if (!bounced) return false;
  }
  p.stun = 0;
  p.invuln = 0;
  const hearts = s.hearts;
  const bTop = (xx: number) => topAt(b, Math.max(b.x, Math.min(b.x + b.w, xx)));
  // aim for a spot well inside b, near the side Vooo comes from
  const near = dir > 0 ? b.x : b.x + b.w;
  const tx = Math.max(b.x + Math.min(30, b.w / 2), Math.min(b.x + b.w - Math.min(30, b.w / 2), near + dir * 60));
  let pressed = 0;
  for (let f = 0; f < 170; f++) {
    // jump now, then each further jump `delay` frames after the last (a one-frame release before it)
    let jump = true;
    // (off a cushion the bounce is the first jump: the air jumps follow it)
    for (let k = 1; k < jumps; k++) if (f === delay * k - 1) jump = false;
    const cx = p.x + p.w / 2;
    const above = p.y > bTop(cx) + 4;
    let steer = 0;
    if (wait && !above && p.vy > 0) steer = 0;
    else steer = Math.abs(tx - cx) < 6 ? 0 : tx > cx ? 1 : -1;
    // before steering in, keep the run going
    if (!wait && f < 4 && !cushion) steer = dir;
    w.step({ left: steer < 0, right: steer > 0, jump, down: false });
    pressed++;
    if (s.hearts < hearts || p.mode !== 'play') return false;
    // a cushion is never stood on: landing on it is a bounce
    if (b.kind === 'bouncy' && w.events.some((e) => e.t === 'bounce' && e.id === b.id)) return true;
    if (f > 3 && p.grounded) {
      if (!p.ground) return false;
      if (p.ground.id === b.id) return true;
      const id = p.ground.id;
      const g = w.level.colliders.find((c) => c.id === id);
      if (!g) return false;
      // the next piece of the same land, at the same height
      const gx = p.x + p.w / 2;
      return Math.abs(topAt(g, gx) - bTop(gx)) < 10 && gx >= b.x - 120 && gx <= b.x + b.w + 120 && topAt(g, gx) > topAt(a, Math.max(a.x, Math.min(a.x + a.w, gx))) + 20;
    }
  }
  return false;
}

/** Takeoff spots on a toward b: from a's edge facing b, or from outside b's span if b is overhead. */
function takeoffs(a: Collider, b: Collider): { x: number; dir: 1 | -1 }[] {
  const out: { x: number; dir: 1 | -1 }[] = [];
  if (a.kind === 'bouncy') {
    const dir = b.x + b.w / 2 > a.x + a.w / 2 ? 1 : -1;
    return [{ x: a.x + a.w / 2, dir }, { x: a.x + a.w / 2 + dir * Math.min(30, a.w / 3), dir }];
  }
  const ax0 = a.x + 18;
  const ax1 = a.x + a.w - 18;
  if (ax1 < ax0) return [{ x: a.x + a.w / 2, dir: b.x + b.w / 2 > a.x + a.w / 2 ? 1 : -1 }];
  const add = (x: number, dir: 1 | -1) => {
    if (x >= ax0 && x <= ax1) out.push({ x, dir });
  };
  for (const off of [0, 40, 100, 170]) {
    // b to the right: take off near a's right end (or short of b's left edge, if a runs under b)
    const rx = Math.min(ax1, b.x - 10) - off;
    add(rx, 1);
    const lx = Math.max(ax0, b.x + b.w + 10) + off;
    add(lx, -1);
  }
  return out;
}

/**
 * Can Vooo get from a onto b, comfortably: some takeoff where at least two of three ordinary
 * double-jump timings land him on b.
 */
export function canJump(base: World, a: Collider, b: Collider, jumps: number): boolean {
  for (const t of takeoffs(a, b))
    for (const wait of [false, true]) {
      let ok = 0;
      const tm = a.kind === 'bouncy' ? CUSHION_TIMINGS : TIMINGS;
      for (const d of tm) if (attempt(base, a, b, t.x, t.dir, d, wait, jumps)) ok++;
      if (ok === tm.length) return true;
    }
  return false;
}
