import { describe, expect, test } from 'vitest';
import { SAVE_SLOTS, SEEN_3D, abilities, defaultSave, gameComplete, loadSave, maxHearts, unlockedCount, writeSave } from '../../src/game/save';

function memStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    raw: m,
  };
}

describe('save data', () => {
  test('the 3D version unlocks only when the last world, the Memory Rift, is finished, and stays unlocked', () => {
    const st = memStore();
    const s = defaultSave(SAVE_SLOTS);
    expect(gameComplete(s)).toBe(false);
    // every world but the last is not enough
    for (let i = 0; i < SAVE_SLOTS - 1; i++) s.levels[i].done = true;
    expect(gameComplete(s)).toBe(false);
    s.levels[SAVE_SLOTS - 1].done = true;
    expect(gameComplete(s)).toBe(true);
    // the first visit is remembered, so the title's "New!" badge goes
    s.seen.push(SEEN_3D);
    writeSave(s, st);
    const back = loadSave(SAVE_SLOTS, st);
    expect(gameComplete(back)).toBe(true);
    expect(back.seen).toContain(SEEN_3D);
  });

  test('a new adventure: 3 hearts, no items, only world 1 open, Vooo on world 1', () => {
    const s = loadSave(SAVE_SLOTS, memStore());
    expect(s.levels).toHaveLength(10);
    expect(maxHearts(s)).toBe(3);
    expect(abilities(s)).toEqual({ slingshot: false, tripleJump: false, bubble: false, shield: false, sword: false, melodica: false });
    expect(unlockedCount(s)).toBe(1);
    expect(s.mapNode).toBe(1);
  });

  test('progress round-trips: containers raise max hearts, items become abilities', () => {
    const st = memStore();
    const s = defaultSave(SAVE_SLOTS);
    s.levels[0].done = true;
    s.levels[0].container = true;
    s.levels[1].done = true;
    s.levels[1].container = true;
    s.items.windBoots = true;
    s.mapNode = 3;
    writeSave(s, st);
    const back = loadSave(SAVE_SLOTS, st);
    expect(maxHearts(back)).toBe(5);
    expect(abilities(back).tripleJump).toBe(true);
    expect(abilities(back).slingshot).toBe(false);
    expect(unlockedCount(back)).toBe(3);
    expect(back.mapNode).toBe(3);
  });

  test('all three Star Seeds of a level grow a heart for good; two do not', () => {
    const s = defaultSave(SAVE_SLOTS);
    s.levels[0].seeds = 0b011;
    expect(maxHearts(s)).toBe(3);
    s.levels[0].seeds = 0b111;
    s.levels[0].container = true;
    expect(maxHearts(s)).toBe(5);
  });

  test('corrupted values are repaired, never trusted', () => {
    const st = memStore({ 'vooo-save-v3': JSON.stringify({ v: 3, levels: [{ done: 'yes', best: -5, container: 1 }], items: { slingshot: 'true' }, mapNode: 99, music: 'loud' }) });
    const s = loadSave(SAVE_SLOTS, st);
    expect(s.levels[0].done).toBe(false);
    expect(s.levels[0].best).toBe(0);
    expect(s.levels[0].container).toBe(false);
    expect(s.items.slingshot).toBe(false);
    expect(s.mapNode).toBe(10);
    expect(s.music).toBe(0.7);
    expect(loadSave(SAVE_SLOTS, memStore({ 'vooo-save-v3': '{not json' })).levels[0].done).toBe(false);
  });

  test('an old five-level save keeps its progress in the new world order', () => {
    const lv = (done: boolean, best: number) => ({ done, best, coins: 0, time: 0 });
    const st = memStore({
      'vooo-save-v2': JSON.stringify({ v: 2, levels: [lv(true, 10), lv(true, 20), lv(true, 30), lv(true, 40), lv(false, 50)], music: 0.3, muted: true }),
    });
    const s = loadSave(SAVE_SLOTS, st);
    expect(s.levels.slice(0, 4).map((l) => l.best)).toEqual([10, 20, 30, 50]);
    expect(s.levels[3].done).toBe(false); // the factory was not beaten in the old save
    expect(s.music).toBe(0.3);
    expect(s.muted).toBe(true);
    expect(maxHearts(s)).toBe(3); // old saves never collected Heart Containers
  });
});
