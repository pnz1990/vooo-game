// Progress and settings persisted in localStorage. Everything is validated on load so a
// corrupted or old save can never break the game. Older saves are migrated.
import type { Abilities, ItemId } from '../sim/types';

export type { ItemId };

export interface LevelRecord {
  done: boolean;
  best: number;
  coins: number;
  time: number; // best seconds, 0 = none
  /** This level's boss Heart Container has been collected. */
  container: boolean;
  /** Star Seeds found (bit flags). */
  seeds: number;
}

export const ITEM_IDS: ItemId[] = ['shield', 'slingshot', 'sword', 'windBoots', 'bubble', 'melodica'];

export interface SaveData {
  v: 3;
  levels: LevelRecord[];
  items: Record<ItemId, boolean>;
  /** Level node Vooo stands on in the overworld (1-based). */
  mapNode: number;
  music: number;
  sfx: number;
  muted: boolean;
  /** Phone vibration and gamepad rumble. */
  haptics: boolean;
  quality: 'high' | 'low';
  highScore: number;
  /** story scenes already seen ("3:intro", "3:after"), so they play once per adventure */
  seen: string[];
  /** melodica songs learned (by level), with the learning modes finished for each (bit flags:
   *  1 listen, 2 step by step, 4 play along, 8 on my own, 16 played at its gate) */
  songs: Record<number, number>;
  /** the microphone's last calibration (room gate and instrument tuning), if any */
  mic: { gate: number; tuning: number } | null;
}

/** One record per world on the map, built or not, so progress survives new worlds being added. */
export const SAVE_SLOTS = 10;
const KEY = 'vooo-save-v3';
const OLD_KEY = 'vooo-save-v2';
export const START_HEARTS = 3;

const emptyLevel = (): LevelRecord => ({ done: false, best: 0, coins: 0, time: 0, container: false, seeds: 0 });

export function defaultSave(count: number): SaveData {
  return {
    v: 3,
    levels: Array.from({ length: count }, emptyLevel),
    items: { shield: false, slingshot: false, sword: false, windBoots: false, bubble: false, melodica: false },
    mapNode: 1,
    music: 0.7,
    sfx: 0.9,
    muted: false,
    haptics: true,
    quality: 'high',
    highScore: 0,
    seen: [],
    songs: {},
    mic: null,
  };
}

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function loadSave(count: number, storage: Pick<Storage, 'getItem'> | null = safeStorage()): SaveData {
  const d = defaultSave(count);
  try {
    const raw = storage?.getItem(KEY) ?? storage?.getItem(OLD_KEY);
    if (!raw) return d;
    const s = JSON.parse(raw) as Partial<SaveData> & { v?: number };
    let levels: unknown[] = Array.isArray(s.levels) ? s.levels : [];
    // v2 had five levels; its fourth (Volcano Peak) is gone and the factory moved from 5th to 4th
    if (s.v !== 3 && levels.length >= 5) levels = [levels[0], levels[1], levels[2], levels[4]];
    d.levels = d.levels.map((def, i) => {
      const l = levels[i] as Partial<LevelRecord> | undefined;
      if (!l || typeof l !== 'object') return def;
      return {
        done: l.done === true,
        best: num(l.best, 0, 1e9, 0),
        coins: num(l.coins, 0, 1e6, 0),
        time: num(l.time, 0, 1e6, 0),
        container: l.container === true,
        seeds: Math.floor(num(l.seeds, 0, 7, 0)),
      };
    });
    const items = (s.items && typeof s.items === 'object' ? s.items : {}) as Partial<Record<ItemId, unknown>>;
    for (const id of ITEM_IDS) d.items[id] = items[id] === true;
    d.mapNode = Math.round(num(s.mapNode, 1, count, 1));
    d.music = num(s.music, 0, 1, d.music);
    d.sfx = num(s.sfx, 0, 1, d.sfx);
    d.muted = s.muted === true;
    d.haptics = s.haptics !== false;
    d.quality = s.quality === 'low' ? 'low' : 'high';
    d.highScore = num(s.highScore, 0, 1e9, 0);
    if (s.songs && typeof s.songs === 'object')
      for (const [k, v] of Object.entries(s.songs)) {
        const lv = Number(k);
        if (Number.isInteger(lv) && lv >= 1 && lv <= count && typeof v === 'number') d.songs[lv] = Math.floor(num(v, 0, 31, 0));
      }
    if (s.mic && typeof s.mic === 'object') d.mic = { gate: num(s.mic.gate, 0.001, 0.2, 0.01), tuning: num(s.mic.tuning, -50, 50, 0) };
    d.seen = Array.isArray(s.seen) ? s.seen.filter((k: unknown): k is string => typeof k === 'string' && k.length < 24).slice(0, 200) : [];
  } catch {
    return d;
  }
  return d;
}

export function writeSave(s: SaveData, storage: Pick<Storage, 'setItem'> | null = safeStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(s));
  } catch {
    // private mode or quota: progress just isn't persisted
  }
}

/** Levels open to play: the first, plus one past every completed level. */
export function unlockedCount(s: SaveData): number {
  let n = 1;
  for (let i = 0; i < s.levels.length - 1; i++) if (s.levels[i].done) n = i + 2;
  return n;
}

/** The whole 2D adventure is finished once the last world (the Memory Rift) is: that unlocks the 3D version. */
export function gameComplete(s: SaveData): boolean {
  return s.levels[s.levels.length - 1]?.done === true;
}

/** The 3D version has been opened at least once (until then its title button wears a "New" badge). */
export const SEEN_3D = '3d';

/** Every level hides three Star Seeds; finding all of them grows a heart. */
export const ALL_SEEDS = 0b111;

/** Permanent health: 3 hearts, plus one per boss Heart Container and one per level whose three Star Seeds are all found. */
export function maxHearts(s: SaveData): number {
  return START_HEARTS + s.levels.filter((l) => l.container).length + s.levels.filter((l) => (l.seeds & ALL_SEEDS) === ALL_SEEDS).length;
}

export function abilities(s: SaveData): Abilities {
  return { slingshot: s.items.slingshot, tripleJump: s.items.windBoots, bubble: s.items.bubble, shield: s.items.shield, sword: s.items.sword, melodica: s.items.melodica };
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
