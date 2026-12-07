// Progress and settings persisted in localStorage. Everything is validated on load so a
// corrupted or old save can never break the game.

export interface LevelRecord {
  done: boolean;
  best: number;
  coins: number;
  time: number; // best seconds, 0 = none
}

export interface SaveData {
  v: 2;
  levels: LevelRecord[];
  music: number;
  sfx: number;
  muted: boolean;
  quality: 'high' | 'low';
  highScore: number;
}

const KEY = 'vooo-save-v2';

export function defaultSave(count: number): SaveData {
  return {
    v: 2,
    levels: Array.from({ length: count }, () => ({ done: false, best: 0, coins: 0, time: 0 })),
    music: 0.7,
    sfx: 0.9,
    muted: false,
    quality: 'high',
    highScore: 0,
  };
}

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function loadSave(count: number, storage: Pick<Storage, 'getItem'> | null = safeStorage()): SaveData {
  const d = defaultSave(count);
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw) as Partial<SaveData>;
    const levels = Array.isArray(s.levels) ? s.levels : [];
    d.levels = d.levels.map((def, i) => {
      const l = levels[i] as Partial<LevelRecord> | undefined;
      if (!l || typeof l !== 'object') return def;
      return { done: l.done === true, best: num(l.best, 0, 1e9, 0), coins: num(l.coins, 0, 1e6, 0), time: num(l.time, 0, 1e6, 0) };
    });
    d.music = num(s.music, 0, 1, d.music);
    d.sfx = num(s.sfx, 0, 1, d.sfx);
    d.muted = s.muted === true;
    d.quality = s.quality === 'low' ? 'low' : 'high';
    d.highScore = num(s.highScore, 0, 1e9, 0);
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

export function unlockedCount(s: SaveData): number {
  let n = 1;
  for (let i = 0; i < s.levels.length - 1; i++) if (s.levels[i].done) n = i + 2;
  return n;
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
