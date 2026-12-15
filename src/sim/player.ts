// Vooo's platforming controller: acceleration, momentum, variable jump height, coyote time,
// jump buffering, double jump (triple with the Wind Boots), drop-through, special surfaces and
// knockback. Explicit boxes only; no mesh collision.
import { DT, PHYS, WORLD } from './constants';
import { ANCHOR, carryingAnchor } from './temple';
import { moveBody, overlaps, solidOverlap, surfaceBelow } from './collision';

const carryScratch: import('./types').Collider[] = [];
import { applyUpdraft } from './features';
import { HEN, holdingHen } from './hen';
import type { World } from './world';
import type { Collider, InputFrame, PlayerState, Rect } from './types';

export function approach(v: number, target: number, delta: number): number {
  if (v < target) return Math.min(v + delta, target);
  if (v > target) return Math.max(v - delta, target);
  return v;
}

const cushionScratch: Collider[] = [];
/** Falling onto a marshmallow cushion within the jump-buffer time: a Jump press now is saved for it. */
function cushionBelow(w: World, p: PlayerState): boolean {
  if (p.vy >= 0) return false;
  const reach = Math.max(12, -p.vy * PHYS.jumpBuffer);
  for (const c of w.collidersNear(p.x, p.x + p.w, cushionScratch)) {
    if (c.kind !== 'bouncy' || p.x + p.w <= c.x || p.x >= c.x + c.w) continue;
    const top = c.y + c.h;
    if (p.y >= top - 2 && p.y - top <= reach) return true;
  }
  return false;
}

/** Number of jumps available before landing again. */
export function maxJumps(w: World): number {
  return w.s.abilities.tripleJump ? 3 : 2;
}

export function updatePlayer(w: World, input: InputFrame): void {
  const s = w.s;
  const p = s.player;
  w.playerPrevY = p.y;

  if (p.mode === 'dead') {
    p.deadTimer -= DT;
    if (p.deadTimer <= 0 && !s.knockedOut) {
      s.knockedOut = true;
      w.emit({ t: 'knockout' });
    }
    return;
  }
  if (p.mode === 'fall') {
    p.deadTimer -= DT;
    if (p.deadTimer <= 0) w.respawnSafe();
    return;
  }

  p.invuln = Math.max(0, p.invuln - DT);
  p.stun = Math.max(0, p.stun - DT);

  if (p.mode === 'won') {
    // Celebration: walk to the flag and stop.
    const target = w.level.goal.x + 40;
    const dir = p.x + p.w / 2 < target ? 1 : 0;
    p.vx = approach(p.vx, dir * 150, PHYS.groundAccel * DT);
    p.vy = Math.max(p.vy - PHYS.gravityDown * DT, -PHYS.maxFall);
    const r = moveBody(w, p, p.vx * DT, p.vy * DT, { dropThrough: false });
    if (r.landed) {
      p.vy = 0;
      p.grounded = true;
    }
    if (dir) p.facing = 1;
    return;
  }

  // knockback: no control for a moment, the hit carries Vooo
  const ctl = p.stun > 0 ? { left: false, right: false, jump: false, down: false } : input;

  // ---- carried by the ground we stood on last frame
  let carryX = 0;
  if (p.grounded && p.ground) {
    if (p.ground.kind === 'mover') {
      const idx = w.moverIndex(p.ground.id);
      if (idx >= 0) {
        carryX += s.movers[idx].dx;
        p.y += s.movers[idx].dy;
        // a lift rising under a ceiling: Vooo is not carried up into the rock (it slides on up
        // through his feet, and he drops off it)
        if (s.movers[idx].dy > 0) {
          for (const c of w.collidersNear(p.x, p.x + p.w, carryScratch)) {
            if (c.oneway || (c.slope && !c.floating) || !solidOverlap(p, c) || c.y < p.y + p.h - s.movers[idx].dy - 0.5) continue;
            p.y = c.y - p.h;
            p.grounded = false;
            p.ground = null;
          }
          carryScratch.length = 0;
        }
      }
    } else if (p.ground.kind === 'conveyor') {
      const c = w.colliderById(p.ground.id);
      if (c) carryX += c.surfaceVx * DT;
    }
  }

  // ---- surfaces
  const wasOnPeel = p.onPeel;
  p.inSyrup =
    p.grounded &&
    (w.level.syrup.some((r) => overlaps(p, { x: r.x, y: r.y, w: r.w, h: r.h + 4 })) ||
      // Sir Floofalot's sugar splats are syrup too while they last
      w.s.projectiles.some((pr) => pr.kind === 'sticky' && pr.landed && !pr.dead && overlaps(p, { x: pr.x, y: pr.y - 4, w: pr.w, h: pr.h + 8 })));
  p.onPeel = p.grounded && touchingPeel(w, p);

  // ---- water
  const water = w.level.water;
  const wasSwimming = p.swimming;
  p.swimming = water !== null && p.y + p.h * 0.55 < water;
  if (p.swimming !== wasSwimming) w.emit({ t: 'splash', x: p.x + p.w / 2, y: water ?? p.y, into: p.swimming });
  p.strokeCd = Math.max(0, p.strokeCd - DT);
  p.bounceGrace = Math.max(0, p.bounceGrace - DT);

  // ---- the Acorn Shield held up: Down on solid ground (on a thin platform Down still drops through)
  const solidUnder = p.grounded && !(p.ground && ['platform', 'mover', 'conveyor', 'crumble'].includes(p.ground.kind));
  const guard = s.abilities.shield && !!ctl.down && solidUnder && !p.swimming && p.stun <= 0 && p.mode === 'play';
  if (guard && !p.guard) w.emit({ t: 'guard', x: p.x + p.w / 2, y: p.y });
  p.guard = guard;

  // ---- horizontal control
  const dir = (ctl.right ? 1 : 0) - (ctl.left ? 1 : 0);
  const gliding = holdingHen(w) && !p.grounded;
  const sprint = input.run && !gliding && !p.swimming && !p.guard ? PHYS.sprintScale : 1;
  const maxSpeed = (gliding ? HEN.glideSpeed : PHYS.runMax * sprint) * (p.inSyrup ? PHYS.syrupSpeedScale : 1) * (p.swimming ? PHYS.swimSpeedScale : 1) * (p.guard ? PHYS.guardSpeedScale : 1);
  let accel: number;
  if (p.stun > 0) accel = 120;
  else if (p.swimming && !p.grounded) accel = dir !== 0 ? PHYS.swimAccel : PHYS.swimDecel;
  else if (p.grounded) {
    if (p.onPeel) accel = dir !== 0 ? PHYS.slipperyAccel : PHYS.slipperyDecel;
    else if (dir !== 0) accel = p.vx !== 0 && Math.sign(p.vx) !== dir ? PHYS.turnAccel : PHYS.groundAccel;
    else accel = PHYS.groundDecel;
  } else {
    accel = dir !== 0 ? PHYS.airAccel : PHYS.airDecel;
  }
  if (p.onPeel && !wasOnPeel && Math.abs(p.vx) > 40) {
    p.vx = Math.sign(p.vx) * 360;
    w.emit({ t: 'slip', x: p.x + p.w / 2, y: p.y });
  }
  if (Math.abs(p.vx) > maxSpeed && p.grounded && !p.onPeel && Math.sign(p.vx) === dir) {
    p.vx = approach(p.vx, dir * maxSpeed, PHYS.groundDecel * DT);
  } else {
    p.vx = approach(p.vx, dir * maxSpeed, accel * DT);
  }
  if (dir !== 0) p.facing = dir as 1 | -1;

  // ---- jumping
  const jumpPressed = ((input.jump && !s.prevJump) || p.queuedPress) && p.stun <= 0;
  p.queuedPress = false;
  if (jumpPressed) p.buffer = PHYS.jumpBuffer;
  else p.buffer = Math.max(0, p.buffer - DT);

  if (p.grounded) {
    p.coyote = PHYS.coyoteTime;
    p.jumps = 0;
  } else {
    p.coyote = Math.max(0, p.coyote - DT);
    if (p.coyote <= 0 && p.jumps === 0) p.jumps = 1; // walked off a ledge: only the air jumps remain
  }

  // drop through one-way platforms by holding down
  const onOneway = p.grounded && p.ground && ['platform', 'mover', 'conveyor', 'crumble'].includes(p.ground.kind);
  if (ctl.down && onOneway) {
    p.downHeld += DT;
    if (p.downHeld >= PHYS.dropThroughHold) {
      p.dropTimer = 0.22;
      p.downHeld = 0;
      p.grounded = false;
      p.ground = null;
      p.coyote = 0;
      p.jumps = 1;
    }
  } else {
    p.downHeld = 0;
  }
  p.dropTimer = Math.max(0, p.dropTimer - DT);

  const heavy = w.s.anchors.length > 0 && carryingAnchor(w.s);
  if (p.swimming) {
    // every press is a stroke; near the surface it becomes a leap out of the water
    if (p.buffer > 0 && p.strokeCd <= 0) {
      const head = p.y + p.h;
      // (no leaping out of the sea with an iron anchor in his arms)
      const leap = water !== null && head > water - 14 && !p.grounded && !heavy;
      if (leap) p.vy = PHYS.swimLeap;
      else if (p.grounded) p.vy = PHYS.swimKick * (heavy ? 0.6 : 1);
      else if (heavy) p.vy = Math.min(ANCHOR.maxRise, Math.max(p.vy * 0.35, 0) + PHYS.swimStroke * ANCHOR.stroke);
      else p.vy = Math.min(PHYS.swimMaxRise, Math.max(p.vy * 0.35, 0) + PHYS.swimStroke);
      p.buffer = 0;
      p.strokeCd = PHYS.swimStrokeCd;
      p.grounded = false;
      p.ground = null;
      p.coyote = 0;
      p.launched = leap; // a leap out of the water is not held back by drag
      w.emit({ t: 'swim', x: p.x + p.w / 2, y: p.y });
    }
    // surfacing leaves Vooo his air jump
    if (!p.grounded) p.jumps = 1;
  } else if (p.bounceGrace > 0 && jumpPressed && !p.grounded && p.vy > 0) {
    // Jump pressed just after a cushion bounce: still the big bounce (the air jump is kept)
    p.vy = Math.max(p.vy, PHYS.bouncyHigh);
    p.bounceGrace = 0;
    p.buffer = 0;
    p.launched = true;
    w.emit({ t: 'bounce', id: p.bounceId, x: p.x + p.w / 2, y: p.y, big: true });
  } else if (p.buffer > 0) {
    if (p.jumps === 0 && (p.grounded || p.coyote > 0)) {
      p.vy = PHYS.jumpVel * (p.inSyrup ? PHYS.syrupJumpScale : 1);
      p.jumps = 1;
      p.buffer = 0;
      p.coyote = 0;
      p.grounded = false;
      p.ground = null;
      w.emit({ t: 'jump', x: p.x + p.w / 2, y: p.y });
    } else if (p.jumps >= 1 && p.jumps < maxJumps(w) && jumpPressed && !p.grounded && !cushionBelow(w, p)) {
      const third = p.jumps === 2;
      p.vy = third ? PHYS.tripleJumpVel : PHYS.doubleJumpVel;
      p.jumps++;
      p.launched = false;
      p.buffer = 0;
      w.emit({ t: third ? 'tripleJump' : 'doubleJump', x: p.x + p.w / 2, y: p.y });
    }
  }

  // ---- gravity
  if (p.launched && (p.vy <= 0 || p.grounded)) p.launched = false;
  if (p.swimming) {
    // buoyant: a slow sink, faster diving with down held, and water drag on a fast rise
    const dive = ctl.down;
    let g = dive ? PHYS.swimDiveGravity : PHYS.swimGravity;
    if (ctl.jump && p.vy < 0 && !heavy) g *= 0.6;
    // an anchor in his arms: down he goes
    if (heavy) g *= ANCHOR.sink;
    p.vy -= g * DT;
    const rise = heavy ? ANCHOR.maxRise : PHYS.swimMaxRise;
    if (p.vy > rise && p.stun <= 0 && !p.launched) p.vy = approach(p.vy, rise, 2400 * DT);
    p.vy = Math.max(p.vy, dive ? -PHYS.swimMaxDive : heavy ? -ANCHOR.maxSink : -PHYS.swimMaxSink);
  } else {
    let g: number;
    if (p.vy > 0) g = ctl.jump || p.stun > 0 || p.launched ? PHYS.gravityUp : PHYS.gravityUpCut;
    else g = PHYS.gravityDown;
    if (ctl.jump && Math.abs(p.vy) < PHYS.apexHangSpeed && !p.grounded) g *= PHYS.apexHangGravityScale;
    p.vy = Math.max(p.vy - g * DT, -PHYS.maxFall);
    // holding the round hen: she flaps, and Vooo floats down
    if (holdingHen(w) && p.vy < -HEN.fall) p.vy = approach(p.vy, -HEN.fall, 2600 * DT);
  }
  applyUpdraft(w, p);

  // ---- move
  const wasGrounded = p.grounded;
  const fallSpeed = -p.vy;
  // walking downhill: stay on the ground rather than skipping off it
  const snapDown = wasGrounded && p.vy <= 0 && !p.swimming ? 4 + Math.abs(p.vx * DT + carryX) * 1.6 : 0;
  const res = moveBody(w, p, p.vx * DT + carryX, p.vy * DT, { dropThrough: p.dropTimer > 0, snapDown }, p.vy > 0 ? PHYS.cornerCorrection : 0);
  if ((res.hitLeft && p.vx < 0) || (res.hitRight && p.vx > 0)) p.vx = 0;
  if (res.hitCeiling && p.vy > 0) p.vy = 0;
  if (res.landed && res.ground?.kind === 'bouncy' && !wasGrounded) {
    // a marshmallow cushion throws Vooo back up, higher than a jump; Jump held, or pressed just
    // before or just after landing, turns it into a big bounce. The rise is never cut short.
    const big = ctl.jump || p.buffer > 0;
    p.vy = big ? PHYS.bouncyHigh : PHYS.bouncyLow;
    p.launched = true;
    p.bounceGrace = big ? 0 : PHYS.bounceGrace;
    p.bounceId = res.ground.id;
    if (big) p.buffer = 0;
    p.grounded = false;
    p.ground = null;
    p.jumps = 1;
    p.coyote = 0;
    p.airTime = 0;
    w.emit({ t: 'bounce', id: res.ground.id, x: p.x + p.w / 2, y: p.y, big });
  } else if (res.landed) {
    if (!wasGrounded) w.emit({ t: 'land', x: p.x + p.w / 2, y: p.y, impact: fallSpeed });
    p.vy = 0;
    p.grounded = true;
    p.ground = res.ground;
    p.combo = 0;
    p.airTime = 0;
  } else {
    p.grounded = false;
    p.ground = null;
    p.airTime += DT;
  }

  // footsteps
  if (p.grounded && Math.abs(p.vx) > 60) {
    p.runDist += Math.abs(p.vx) * DT;
    if (p.runDist - p.lastStepDist > 48) {
      p.lastStepDist = p.runDist;
      w.emit({ t: 'step', x: p.x + p.w / 2, y: p.y });
    }
  }

  if (p.y < WORLD.deathY) {
    w.fall('pit');
    return;
  }

  // remember a safe spot to come back to after a fall
  if (s.frame % 4 === 0) trackSafeSpot(w);
}

/** During a cutscene Vooo has no control but still drops to the ground and stops. */
export function settlePlayer(w: World): void {
  const p = w.s.player;
  p.vx = approach(p.vx, 0, PHYS.groundDecel * DT);
  p.vy = Math.max(p.vy - PHYS.gravityDown * DT, -PHYS.maxFall);
  const res = moveBody(w, p, p.vx * DT, p.vy * DT, { dropThrough: false });
  if (res.landed) {
    p.vy = 0;
    p.grounded = true;
    p.ground = res.ground;
  } else {
    p.grounded = false;
    p.ground = null;
  }
}

export function touchingPeel(w: World, p: Rect): boolean {
  const feet = { x: p.x + 4, y: p.y - 2, w: p.w - 8, h: 14 };
  for (const r of w.level.peels) if (overlaps(feet, r)) return true;
  for (const pr of w.s.projectiles) {
    if (pr.kind === 'peel' && pr.landed && !pr.dead && overlaps(feet, pr)) return true;
  }
  return false;
}

function trackSafeSpot(w: World): void {
  const s = w.s;
  const p: PlayerState = s.player;
  if (!p.grounded || !p.ground || s.arenaActive || p.invuln > 0) return;
  if (!['ground', 'rock', 'block', 'platform'].includes(p.ground.kind)) return;
  if (p.inSyrup || p.onPeel) return;
  const cx = p.x + p.w / 2;
  // solid footing well past both edges of the body
  if (!surfaceBelow(w, p.x - 26, p.y, 2) || !surfaceBelow(w, p.x + p.w + 26, p.y, 2)) return;
  for (const l of w.level.lava) if (l.x < cx + 110 && l.x + l.w > cx - 110) return;
  for (const sl of w.level.slicers) if (Math.abs(sl.x - cx) < 180) return;
  for (const e of s.enemies) if (e.alive && Math.abs(e.x + e.w / 2 - cx) < 150 && Math.abs(e.y - p.y) < 160) return;
  for (const pr of s.projectiles) if (!pr.dead && Math.abs(pr.x - cx) < 160) return;
  p.safeX = p.x;
  p.safeY = p.y;
}
