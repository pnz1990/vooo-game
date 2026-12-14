// Knolls (playtest Dec 2026: "long boring flat parts"): a low rise in a stretch of level ground,
// up a short slope, across a crown and down again, so a long run climbs and drops instead of
// running flat. Placed after the squeezes, at the level's final x. A knoll only goes on ground
// that is about level across its whole width (it follows a gentle roll), with no solid over it
// (a roof, a ledge, a block) and no hazard or puzzle piece on it. Things that only stand on the
// ground (coins, hearts, signs, chests) rise with it. Foes and lanterns are kept off it (one set on
// a slope starts beside the surface), and a stone's grooves stay level, with room to push.
import type { LevelDef } from '../types';
import { topAt } from '../collision';

/** half the knoll's width and the run of each slope */
export const KNOLL_HALF = 380;
const RAMP = 220;
const HEADROOM = 220;
/** lists in a level that are not things standing on the ground */
const NOT_THINGS = new Set(['lands', 'colliders', 'caves', 'route', 'regions', 'cameos']);
/** things that stand on the ground and rise with a knoll under them */
const LIFTED = ['coins', 'hearts', 'starSeeds', 'signs', 'chests', 'memories', 'hens'] as const;
/** how far the ground under a knoll may roll */
const ROLL = 40;

function landTop(pts: [number, number][], x: number): number | null {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1 && x1 - x0 > 0.5) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return null;
}

/** the land whose ground at x lies at height gy, spanning the knoll's width */
function groundAt(def: LevelDef, cx: number, gy: number) {
  return def.lands.find((l) => {
    if (l.pts[0][0] > cx - KNOLL_HALF - 40 || l.pts[l.pts.length - 1][0] < cx + KNOLL_HALF + 40) return false;
    const y = landTop(l.pts, cx);
    return y !== null && Math.abs(y - gy) < 12;
  });
}

/** the knoll's added height at x (0 outside it) */
function rise(cx: number, h: number, x: number): number {
  const d = Math.abs(x - cx);
  if (d >= KNOLL_HALF) return 0;
  if (d <= KNOLL_HALF - RAMP) return h;
  return (h * (KNOLL_HALF - d)) / RAMP;
}

/** Why a knoll of height h cannot stand at x (null: it can). */
export function knollBlocked(def: LevelDef, cx: number, gy: number, h: number): string | null {
  const a = cx - KNOLL_HALF;
  const b = cx + KNOLL_HALF;
  const land = groundAt(def, cx, gy);
  if (!land) return 'no land across it';
  const y0 = landTop(land.pts, cx)!;
  for (let x = a - 40; x <= b + 40; x += 20) {
    const y = landTop(land.pts, x);
    if (y === null || Math.abs(y - y0) > ROLL) return `ground not level at ${Math.round(x)}`;
  }
  for (let i = 1; i < land.pts.length; i++) if (land.pts[i][0] > a && land.pts[i][0] < b && land.pts[i][0] - land.pts[i - 1][0] < 0.5) return 'a cliff in it';
  const top = y0 + h + HEADROOM;
  for (const c of def.colliders) {
    if (c.land) continue;
    if (c.x < b + 40 && c.x + c.w > a - 40 && c.y < top && c.y + c.h > y0 + 2) return `${c.kind} at ${Math.round(c.x)},${Math.round(c.y + c.h)}`;
  }
  for (const c of def.colliders) {
    // another land (a floating deck, a ledge, a cliff) rising over the knoll's ground
    if (!c.land || c.x >= b + 40 || c.x + c.w <= a - 40) continue;
    const t = c.y + c.h;
    if (t > y0 + 3 && c.y < top) return `land overhead at ${Math.round(c.x)},${Math.round(t)}`;
  }
  return thingInWay(def, cx, a, b, y0, top);
}

/** A thing (not coins, hearts, signs or chests) standing in [a, b] between heights y0 and top. */
function thingInWay(def: LevelDef, cx: number, a: number, b: number, y0: number, top: number): string | null {
  for (const [key, list] of Object.entries(def)) {
    if (NOT_THINGS.has(key) || !Array.isArray(list)) continue;
    const lifted = (LIFTED as readonly string[]).includes(key);
    for (const t of list as { x?: unknown; y?: unknown; w?: unknown }[]) {
      if (!t || typeof t !== 'object' || typeof t.x !== 'number') continue;
      const r = t as { x0?: unknown; x1?: unknown };
      // a heavy stone: its whole groove, and a run-up to push it
      const [l0, l1] = key === 'stones' && typeof r.x0 === 'number' && typeof r.x1 === 'number' ? [Math.min(r.x0, t.x) - 400, Math.max(r.x1, t.x) + 400] : [t.x, t.x + (typeof t.w === 'number' ? t.w : 0)];
      if (l1 < a - 60 || l0 > b + 60) continue;
      if (typeof t.y === 'number' && (t.y < y0 - 60 || t.y > top)) continue;
      if (lifted) continue;
      return `${key} at ${Math.round(t.x)}`;
    }
  }
  for (const k of ['spawn', 'goal'] as const) if (Math.abs(def[k].x - cx) < (b - a) / 2 + 200) return k;
  if (def.arena.x1 > a - 200 && def.arena.x0 < b + 200) return 'arena';
  if (def.water !== undefined && def.water !== null && y0 < def.water) return 'under water';
  return null;
}

// Steps: where the floor is pieced from several lands (a knoll needs one), a low block of ground
// to hop up onto and down from, w wide and h high, standing on the floor at height y.
const STEP_SIDE = 60;

/** Why a step cannot stand at x on the floor at y (null: it can). */
export function stepBlocked(def: LevelDef, cx: number, y: number, w: number, h: number): string | null {
  const a = cx - w / 2;
  const b = cx + w / 2;
  for (let x = a - STEP_SIDE; x <= b + STEP_SIDE; x += 20) {
    const under = def.colliders.some((c) => (c.land || c.kind === 'ground' || c.kind === 'block') && x >= c.x && x <= c.x + c.w && Math.abs(topAt(c, x) - y) < 6);
    if (!under) return `no floor at ${Math.round(x)}`;
  }
  const top = y + h + HEADROOM;
  for (const c of def.colliders) {
    if (c.x >= b + STEP_SIDE || c.x + c.w <= a - STEP_SIDE) continue;
    const t = c.y + c.h;
    if (t > y + 6 && c.y < top) return `${c.kind} at ${Math.round(c.x)},${Math.round(t)}`;
  }
  return thingInWay(def, cx, a, b, y, top) ?? (def.water !== null && y < def.water ? 'under water' : null);
}

/** Add steps [x, floor y, w, h]; addBlock makes the block collider (Builder.block). */
export function addSteps(def: LevelDef, steps: [number, number, number, number][], addBlock: (x: number, w: number, h: number, base: number) => void): void {
  for (const [cx, y, w, h] of steps) {
    const why = stepBlocked(def, cx, y, w, h);
    if (why) throw new Error(`step at ${cx}: ${why}`);
    addBlock(cx - w / 2, w, h, y);
    for (const key of LIFTED) {
      for (const t of (def[key] ?? []) as { x: number; y: number }[]) if (t.x > cx - w / 2 - 10 && t.x < cx + w / 2 + 10 && t.y >= y - 20 && t.y < y + h + 60) t.y += h;
    }
  }
}

/** Raise knolls [x, ground y, h] in the built level; rebuildLand re-adds a land polyline's colliders. */
export function raiseKnolls(def: LevelDef, knolls: [number, number, number][], rebuildLand: (pts: [number, number][], bottom?: number) => void): void {
  for (const [cx, gy, h] of knolls) {
    const why = knollBlocked(def, cx, gy, h);
    if (why) throw new Error(`knoll at ${cx}: ${why}`);
    const a = cx - KNOLL_HALF;
    const b = cx + KNOLL_HALF;
    const land = groundAt(def, cx, gy)!;
    const y0 = landTop(land.pts, cx)!;
    const old = land.pts;
    const xs = [...new Set([a, a + RAMP, b - RAMP, b, ...old.map(([x]) => x).filter((x) => x > a && x < b)])].sort((p, q) => p - q);
    land.pts = [...old.filter(([x]) => x < a), ...xs.map((x) => [x, landTop(old, x)! + rise(cx, h, x)] as [number, number]), ...old.filter(([x]) => x > b)];
    for (const key of LIFTED) {
      for (const t of (def[key] ?? []) as { x: number; y: number }[]) if (t.x > a && t.x < b && t.y >= y0 - ROLL - 20 && t.y < y0 + 260) t.y += rise(cx, h, t.x);
    }
  }
  if (!knolls.length) return;
  const lands = def.lands;
  def.lands = [];
  def.colliders = def.colliders.filter((c) => !c.land);
  for (const l of lands) rebuildLand(l.pts, l.bottom);
}
