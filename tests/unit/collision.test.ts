import { describe, expect, test } from 'vitest';
import { moveBody, type CollisionWorld } from '../../src/sim/collision';
import type { BodyState, Collider } from '../../src/sim/types';

const world = (cs: Collider[]): CollisionWorld => ({
  collidersNear: (x0, x1, out) => {
    for (const c of cs) if (c.x <= x1 && c.x + c.w >= x0) out.push(c);
    return out;
  },
});
const body = (x: number, y: number): BodyState => ({ x, y, w: 34, h: 58, vx: 0, vy: 0, grounded: false, ground: null });
const ground = (id: number, x: number, y: number, w: number, h: number, slope?: [number, number], floating = false): Collider =>
  ({ id, kind: 'ground', x, y, w, h, oneway: false, surfaceVx: 0, slope, floating }) as Collider;

// The Magma Halls glitch: rising beside the steep lip of the next floor, under a low roof. The lip
// step lifted Vooo's head into the roof, and from inside it every sideways move threw him to the
// far end of a roof piece, through the rock.
describe('stepping up a lip', () => {
  const lip = ground(1, 106, -420, 3, 1253, [621, 833]);
  const roof = ground(2, 14.7, 720, 115.3, 130, [850, 840], true);

  test('under a low roof, the lip is a wall: no lifting the head into the ceiling', () => {
    const b = body(72.24, 650.1);
    moveBody(world([lip, roof]), b, 0.47, 8.75, { dropThrough: false }, 6);
    expect(b.y + b.h).toBeLessThanOrEqual(720 + 1e-6);
    // and the next sideways step does not throw him anywhere
    const x = b.x;
    moveBody(world([lip, roof]), b, 1, 7, { dropThrough: false }, 6);
    expect(Math.abs(b.x - x)).toBeLessThan(3);
  });

  test('with room overhead, the lip is still stepped up onto as before', () => {
    const b = body(72.24, 650.1);
    moveBody(world([lip]), b, 0.47, 8.75, { dropThrough: false }, 6);
    expect(b.y).toBeGreaterThan(660);
  });

  test('walking up a hill of floating pieces, the next piece is stepped onto, not mistaken for a ceiling', () => {
    // two pieces of the Hollow Hill (a floating land, rising to the right, a cave under it): Vooo at
    // the seam, his middle just past the first piece, half a pixel below its top
    const a = ground(3, 8800, 170, 400, 210, [290, 380], true);
    const b2 = ground(4, 9200, 170, 400, 290, [380, 460], true);
    const b = body(9183, 379.5);
    moveBody(world([a, b2]), b, 2, 0, { dropThrough: false });
    expect(b.x).toBeCloseTo(9185, 3);
  });

  test('standing on a steep slope and stepping uphill never throws Vooo to the far end of the piece', () => {
    // Banana Factory, the Shipping Hall: a slope falling 174 in 120
    const steep = ground(5, 30520, -420, 120, 1047.2, [627.2, 453.6]);
    for (const [x, y, dx, dy] of [
      [30541.96, 573.03, -1.08, -9.03],
      [30542.0, 573.0, -0.5, -9],
      [30542.6, 581.4, -0.6, -8.3],
      [30545, 560, -2, -9],
    ]) {
      const b = body(x, y);
      moveBody(world([steep]), b, dx, dy, { dropThrough: false });
      expect(Math.abs(b.x - x), `from ${x}, ${y}`).toBeLessThan(10);
    }
  });
});

