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
    cache.set(id, lvl);
  }
  return lvl;
}

export function allLevels(): LevelDef[] {
  return builders.map((_, i) => getLevel(i + 1));
}
