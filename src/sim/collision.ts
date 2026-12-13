import type { BodyState, Collider, GroundRef, Rect } from './types';
import { PHYS } from './constants';

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function overlapsShrunk(a: Rect, b: Rect, shrinkA: number, shrinkB = 0): boolean {
  return (
    a.x + shrinkA < b.x + b.w - shrinkB &&
    a.x + a.w - shrinkA > b.x + shrinkB &&
    a.y + shrinkA < b.y + b.h - shrinkB &&
    a.y + a.h - shrinkA > b.y + shrinkB
  );
}

export function circleRect(cx: number, cy: number, r: number, b: Rect): boolean {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

/** Uniform bucket grid over x for static colliders. Levels are long and flat so 1D buckets are ideal. */
export class StaticGrid {
  private buckets: number[][] = [];
  private stamp: Uint32Array;
  private stampValue = 1;
  private readonly size = 128;

  constructor(public readonly colliders: Collider[]) {
    this.stamp = new Uint32Array(colliders.length);
    colliders.forEach((c, i) => {
      const b0 = Math.max(0, Math.floor(c.x / this.size));
      const b1 = Math.max(0, Math.floor((c.x + c.w) / this.size));
      for (let b = b0; b <= b1; b++) {
        (this.buckets[b] ??= []).push(i);
      }
    });
  }

  query(x0: number, x1: number, out: Collider[]): Collider[] {
    out.length = 0;
    this.stampValue++;
    if (this.stampValue >= 0xffffffff) {
      this.stamp.fill(0);
      this.stampValue = 1;
    }
    const b0 = Math.max(0, Math.floor(x0 / this.size));
    const b1 = Math.max(0, Math.floor(x1 / this.size));
    for (let b = b0; b <= b1; b++) {
      const list = this.buckets[b];
      if (!list) continue;
      for (const i of list) {
        if (this.stamp[i] === this.stampValue) continue;
        this.stamp[i] = this.stampValue;
        out.push(this.colliders[i]);
      }
    }
    return out;
  }
}

export interface MoveOptions {
  /** Ignore one-way platforms (dropping through). */
  dropThrough: boolean;
  /** Stay on the ground when it falls away by up to this much (walking down slopes). */
  snapDown?: number;
}

/** The highest a body can step up a slope in one go; anything steeper is a wall. */
export const STEP_UP = 22;

/** The height of a collider's walkable top at x. */
export function topAt(c: Collider, x: number): number {
  if (!c.slope) return c.y + c.h;
  const u = Math.min(1, Math.max(0, (x - c.x) / c.w));
  return c.slope[0] + (c.slope[1] - c.slope[0]) * u;
}

export interface MoveResult {
  hitLeft: boolean;
  hitRight: boolean;
  hitCeiling: boolean;
  landed: boolean;
  ground: GroundRef | null;
  groundSurfaceVx: number;
}

export interface CollisionWorld {
  /** Fill `out` with every collider that might touch the x range. */
  collidersNear(x0: number, x1: number, out: Collider[]): Collider[];
}

const scratch: Collider[] = [];

/**
 * Kinematic move-and-slide for an axis aligned body.
 * X is resolved first, then Y, in small substeps so nothing tunnels through thin platforms.
 * Positions are snapped exactly to surfaces, so standing bodies never jitter.
 */
export function moveBody(
  world: CollisionWorld,
  body: BodyState,
  dx: number,
  dy: number,
  opts: MoveOptions,
  cornerCorrection = 0,
): MoveResult {
  const res: MoveResult = {
    hitLeft: false,
    hitRight: false,
    hitCeiling: false,
    landed: false,
    ground: null,
    groundSurfaceVx: 0,
  };
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / PHYS.maxSubstepMove));
  const sx = dx / steps;
  const sy = dy / steps;
  const near = world.collidersNear(
    Math.min(body.x, body.x + dx) - 8,
    Math.max(body.x + body.w, body.x + body.w + dx) + 8,
    scratch,
  );

  for (let i = 0; i < steps; i++) {
    // ---- X axis
    if (sx !== 0) {
      body.x += sx;
      for (const c of near) {
        if (c.oneway) continue;
        if (!overlaps(body, c)) continue;
        if (c.slope) {
          // a slope is climbed, unless the ground ahead rises too sharply: then it is a wall
          const front = sx > 0 ? body.x + body.w : body.x;
          const rise = topAt(c, front) - body.y;
          if (rise <= STEP_UP + Math.abs(sx)) {
            // stepping onto a lip the body's middle has not reached yet: up onto it now
            // (unless that would push the head into a ceiling: then the lip is a wall)
            const mid = body.x + body.w / 2;
            if (rise > 0 && (mid < c.x || mid > c.x + c.w)) {
              if (headroom(near, c, body, rise)) {
                body.y += rise;
                continue;
              }
            } else continue;
          }
        }
        // (a slope's box is not solid all through: never throw the body to its far end, just stop it)
        const snap = sx > 0 ? c.x - body.w : c.x + c.w;
        body.x = c.slope && Math.abs(snap - (body.x - sx)) > Math.abs(sx) + 1 ? body.x - sx : snap;
        if (sx > 0) res.hitRight = true;
        else res.hitLeft = true;
      }
    }
    // ---- Y axis
    if (sy !== 0) {
      const prevBottom = body.y;
      body.y += sy;
      for (const c of near) {
        if (c.slope) {
          // stand on the slope where the body's middle is; hanging over its end, on its edge
          if (body.x + body.w <= c.x || body.x >= c.x + c.w) continue;
          const mid = Math.min(c.x + c.w, Math.max(c.x, body.x + body.w / 2));
          const t = topAt(c, mid);
          if (sy < 0 && body.y < t && body.y > t - STEP_UP - Math.abs(sy) - Math.abs(sx) * 2) {
            body.y = t;
            res.landed = true;
            res.ground = { kind: c.kind, id: c.id };
            res.groundSurfaceVx = 0;
          } else if (sy >= 0 && body.y < t && body.y > t - STEP_UP - Math.abs(sx) * 2) {
            // rising past the lip of a step: lifted onto it rather than left inside it
            body.y = t;
          } else if (sy > 0 && c.floating && body.y + body.h > c.y && body.y + body.h - sy <= c.y + 0.001) {
            // the flat underside of a floating land is a ceiling
            body.y = c.y - body.h;
            res.hitCeiling = true;
          }
          continue;
        }
        const top = c.y + c.h;
        if (c.oneway) {
          if (opts.dropThrough || sy > 0) continue;
          if (prevBottom >= top - 0.001 && body.y < top && body.x < c.x + c.w && body.x + body.w > c.x) {
            body.y = top;
            res.landed = true;
            res.ground = { kind: c.kind, id: c.id };
            res.groundSurfaceVx = c.surfaceVx;
          }
          continue;
        }
        if (!overlaps(body, c)) continue;
        if (sy < 0) {
          body.y = top;
          res.landed = true;
          res.ground = { kind: c.kind, id: c.id };
          res.groundSurfaceVx = c.surfaceVx;
        } else {
          // Corner correction: if only the very edge of the head clips a block, slide around it.
          if (cornerCorrection > 0) {
            const overlapLeft = body.x + body.w - c.x;
            const overlapRight = c.x + c.w - body.x;
            if (overlapLeft <= cornerCorrection && !blocked(near, body, -overlapLeft)) {
              body.x -= overlapLeft;
              continue;
            }
            if (overlapRight <= cornerCorrection && !blocked(near, body, overlapRight)) {
              body.x += overlapRight;
              continue;
            }
          }
          body.y = c.y - body.h;
          res.hitCeiling = true;
        }
      }
    }
  }
  // keep walking bodies on the ground as it falls away beneath them
  if (!res.landed && opts.snapDown && dy <= 0) {
    const mid = body.x + body.w / 2;
    let best = -Infinity;
    let hit: Collider | null = null;
    for (const c of near) {
      if (opts.dropThrough && c.oneway) continue;
      const t = c.slope ? (mid >= c.x && mid <= c.x + c.w ? topAt(c, mid) : -Infinity) : body.x < c.x + c.w && body.x + body.w > c.x ? c.y + c.h : -Infinity;
      if (t <= body.y + 0.001 && t >= body.y - opts.snapDown && t > best) {
        best = t;
        hit = c;
      }
    }
    if (hit) {
      body.y = best;
      res.landed = true;
      res.ground = { kind: hit.kind, id: hit.id };
      res.groundSurfaceVx = hit.surfaceVx;
    }
  }
  return res;
}

/** True when the rect is inside the solid part of the collider (below a slope's line). */
export function solidOverlap(r: Rect, c: Collider): boolean {
  if (!overlaps(r, c)) return false;
  if (!c.slope) return true;
  return r.y < Math.max(topAt(c, r.x), topAt(c, r.x + r.w)) - 0.5;
}

/** Is there room over the body's head to rise by `rise` (nothing solid there but `except`)? */
function headroom(near: Collider[], except: Collider, body: Rect, rise: number): boolean {
  const strip = { x: body.x, y: body.y + body.h, w: body.w, h: rise };
  for (const c of near) {
    if (c === except || c.oneway) continue;
    // a ceiling: a solid block, or the underside of a floating land (its solid part only: the air
    // over a neighbouring slope's surface is not a ceiling)
    if ((!c.slope || c.floating) && solidOverlap(strip, c)) return false;
  }
  return true;
}

function blocked(near: Collider[], body: Rect, shift: number): boolean {
  const probe = { x: body.x + shift, y: body.y, w: body.w, h: body.h };
  for (const c of near) {
    if (c.oneway) continue;
    if (solidOverlap(probe, c)) return true;
  }
  return false;
}

/**
 * Find a supporting surface directly under the point (x, y) within `tolerance` units.
 * Returns the collider or null.
 */
export function surfaceBelow(world: CollisionWorld, x: number, y: number, tolerance: number): Collider | null {
  const near = world.collidersNear(x - 1, x + 1, scratch);
  let best: Collider | null = null;
  let bestTop = -Infinity;
  for (const c of near) {
    if (x < c.x || x > c.x + c.w) continue;
    const top = topAt(c, x);
    if (top <= y + 0.001 && top >= y - tolerance && top > bestTop) {
      best = c;
      bestTop = top;
    }
  }
  return best;
}

/** True when a solid (non one-way) collider occupies the rect. */
export function solidAt(world: CollisionWorld, r: Rect): boolean {
  const near = world.collidersNear(r.x, r.x + r.w, scratch);
  for (const c of near) {
    if (!c.oneway && solidOverlap(r, c)) return true;
  }
  return false;
}
