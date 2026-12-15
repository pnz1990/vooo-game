import type { LevelDef } from '../types';
import { level1 } from './level1';
import { level2 } from './level2';
import { level3 } from './level3';
import { level4 } from './level4';
import { level5 } from './level5';
import { level6 } from './level6';
import { level7 } from './level7';
import { level8 } from './level8';
import { level9 } from './level9';
import { level10 } from './level10';

const builders = [level1, level2, level3, level4, level5, level6, level7, level8, level9, level10];
const cache = new Map<number, LevelDef>();

export const LEVEL_COUNT = builders.length;

export function getLevel(id: number): LevelDef {
  if (id < 1 || id > LEVEL_COUNT) throw new Error(`No level ${id}`);
  let lvl = cache.get(id);
  if (!lvl) {
    lvl = builders[id - 1]();
    songFeatures(lvl);
    tallGates(lvl);
    cache.set(id, lvl);
  }
  return lvl;
}

/** Height of the ground's top at x: every land polyline and solid collider over x. */
function surfacesAt(lvl: LevelDef, x: number): number[] {
  const tops: number[] = [];
  for (const l of lvl.lands)
    for (let i = 0; i + 1 < l.pts.length; i++) {
      const [x0, y0] = l.pts[i];
      const [x1, y1] = l.pts[i + 1];
      if (x >= x0 && x <= x1 && x1 > x0) tops.push(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
    }
  for (const c of lvl.colliders) if (!c.oneway && x >= c.x && x <= c.x + c.w) tops.push(c.y + c.h);
  return tops;
}

/**
 * The melodica's places in a world: its song tablet, by the lantern nearest the middle of the
 * level (on the main path, where a rest is natural), and in a world with a guardian, a song gate
 * on the ground before the arena. Level 1 also hides the melodica itself, in a chest by the
 * lantern before the tablet.
 */
function songFeatures(lvl: LevelDef): void {
  const mid = lvl.length / 2;
  const cp = [...lvl.checkpoints].sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid))[0];
  if (cp) lvl.tablet = { x: cp.x + 170, y: cp.y };
  if (lvl.id === 1) {
    const before = lvl.checkpoints.filter((c) => c.x < (cp?.x ?? mid) - 1000).sort((a, b) => b.x - a.x)[0];
    if (before) lvl.chests.push({ id: lvl.chests.length, x: before.x + 200, y: before.y, item: 'melodica', coins: 0, heart: false });
  }
  if (!lvl.bosses.length || lvl.stoneGates.some((g) => g.song)) return;
  const gx = lvl.arena.x0 - 320;
  const floor = Math.min(...surfacesAt(lvl, lvl.arena.respawnX).filter((y) => y >= -60));
  const tops = surfacesAt(lvl, gx + 20);
  const y = tops.length ? tops.reduce((a, b) => (Math.abs(b - floor) < Math.abs(a - floor) ? b : a)) : floor;
  lvl.stoneGates.push({ id: lvl.stoneGates.length, x: gx, y, w: 40, h: GATE_CLEAR, song: true });
}

export function allLevels(): LevelDef[] {
  return builders.map((_, i) => getLevel(i + 1));
}

/** A closed gate must not be jumped: where open air stands over one, it is raised to stand well
 *  above any jump Vooo ever has (a triple jump rises 369, a mushroom bounce 392; out of the water a
 *  leap and a triple, 300 over the surface), and never into rock above it. */
export const GATE_CLEAR = 480;
function tallGates(lvl: LevelDef): void {
  for (const g of lvl.stoneGates) {
    if (g.w <= 0 || g.h <= 0) continue;
    const top = g.y + g.h;
    let gap = Infinity;
    for (const c of lvl.colliders)
      if (c.x < g.x + g.w && c.x + c.w > g.x && c.y >= top - 1) gap = Math.min(gap, c.y - top);
    if (gap < 120) continue; // rock close above: it cannot be gone over
    let want = Math.max(g.h, GATE_CLEAR);
    if (lvl.water !== null && top > lvl.water - 60) want = Math.max(want, lvl.water + 420 - g.y);
    g.h = Math.min(want, g.h + gap);
  }
}
