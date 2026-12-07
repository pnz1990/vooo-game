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
        if (sx > 0) {
          body.x = c.x - body.w;
          res.hitRight = true;
        } else {
          body.x = c.x + c.w;
          res.hitLeft = true;
        }
      }
    }
    // ---- Y axis
    if (sy !== 0) {
      const prevBottom = body.y;
      body.y += sy;
      for (const c of near) {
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
  return res;
}

function blocked(near: Collider[], body: Rect, shift: number): boolean {
  const probe = { x: body.x + shift, y: body.y, w: body.w, h: body.h };
  for (const c of near) {
    if (c.oneway) continue;
    if (overlaps(probe, c)) return true;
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
    const top = c.y + c.h;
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
    if (!c.oneway && overlaps(r, c)) return true;
  }
  return false;
}
