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
    tallGates(lvl);
    cache.set(id, lvl);
  }
  return lvl;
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
