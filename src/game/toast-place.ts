import type { LevelDef } from '../sim/types';

/** Distance before a guardian's arena at which its fight is already framed on screen. */
const ARENA_LEAD = 700;

/**
 * Where a toast goes. It normally sits low on the screen; near a guardian's arena that is
 * where the guardian stands, so there it goes to the top, clear of the fight.
 */
export function toastHigh(level: Pick<LevelDef, 'bosses' | 'arena'>, x: number): boolean {
  return level.bosses.length > 0 && x > level.arena.x0 - ARENA_LEAD && x < level.arena.x1;
}
