// Resume after a reload: at each checkpoint lantern the whole level state is written to storage,
// so if the phone browser drops the tab (or the player closes it) Vooo comes back at that
// lantern with everything as it was: gems, opened gates, chests, beaten enemies, hearts.
// A snapshot only fits the build that wrote it (level layouts change between versions), so it
// carries the build hash and the level's shape, and anything that does not match is thrown away.
import type { LevelDef, WorldState } from '../sim/types';

const KEY = 'vooo-resume-v1';

export interface ResumePoint {
  v: 1;
  build: string;
  level: number;
  /** Score banked before this level began (the run total). */
  startScore: number;
  state: WorldState;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function storage(): Store | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** The parts of the state whose length is fixed by the level layout. */
function shapeOf(level: LevelDef): number[] {
  return [level.coins.length, level.hearts.length, level.chests.length, level.switches.length];
}

function shapeOfState(s: WorldState): number[] {
  return [s.coinsTaken.length, s.heartsTaken.length, s.chests.length, s.switchesOn.length];
}

export function writeResume(r: Omit<ResumePoint, 'v'>, store: Store | null = storage()): void {
  try {
    store?.setItem(KEY, JSON.stringify({ v: 1, ...r }));
  } catch {
    // private mode or quota: the level just won't resume
  }
}

/** The saved point for this level, if there is one that fits this build and this level's layout. */
export function readResume(level: LevelDef, build: string, store: Store | null = storage()): ResumePoint | null {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as Partial<ResumePoint>;
    if (r.v !== 1 || r.build !== build || r.level !== level.id || !r.state || typeof r.startScore !== 'number') return null;
    const s = r.state;
    if (!s.player || !Array.isArray(s.coinsTaken) || !Array.isArray(s.enemies)) return null;
    if (shapeOfState(s).join() !== shapeOf(level).join()) return null;
    // only a living, playing Vooo is worth coming back to
    if (s.complete || s.knockedOut || s.player.mode !== 'play') return null;
    return r as ResumePoint;
  } catch {
    return null;
  }
}

export function clearResume(store: Store | null = storage()): void {
  try {
    store?.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
