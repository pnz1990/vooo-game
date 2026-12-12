import { describe, expect, test } from 'vitest';
import { allLevels } from '../../src/sim/levels';
import { ITEM_STORY, NAMES, STORY } from '../../src/game/story';
import { ITEM_IDS, loadSave } from '../../src/game/save';

describe('the story', () => {
  for (const level of allLevels()) {
    test(`level ${level.id} (${level.name}) has its scenes`, () => {
      const st = STORY[level.id];
      expect(st, 'a story entry').toBeTruthy();
      expect(st.intro.length).toBeGreaterThan(0);
      if (level.bosses.length) {
        // the guardian speaks before the fight (afraid) and after it (remembering)
        expect(st.before?.length).toBeGreaterThan(0);
        expect(st.after?.length).toBeGreaterThan(0);
        const kind = level.bosses[0].kind;
        expect(st.before!.some((l) => l.who === kind), 'the guardian itself speaks before').toBe(true);
        expect(st.after!.some((l) => l.who === kind), 'and after').toBe(true);
        expect(st.after!.some((l) => l.mood === 'happy' || l.mood === 'sad'), 'remembering is felt').toBe(true);
      } else {
        expect(st.outro?.length, 'a level without a guardian ends with a scene').toBeGreaterThan(0);
      }
    });
  }

  test('every line is short enough for a young reader, and every speaker has a name', () => {
    for (const st of Object.values(STORY)) {
      for (const l of [...st.intro, ...(st.before ?? []), ...(st.after ?? []), ...(st.outro ?? [])]) {
        expect(l.text.length, l.text).toBeLessThanOrEqual(110);
        expect(NAMES[l.who]).toBeTruthy();
      }
    }
  });

  test('the save remembers which scenes were seen, and ignores junk', () => {
    const store = new Map<string, string>();
    store.set('vooo-save-v3', JSON.stringify({ v: 3, seen: ['1:intro', 5, '2:after', 'x'.repeat(40)] }));
    const s = loadSave(10, { getItem: (k: string) => store.get(k) ?? null } as Storage);
    expect(s.seen).toEqual(['1:intro', '2:after']);
  });

  test('every piece of equipment has a few words when it is found, short enough for the panel', () => {
    for (const id of ITEM_IDS) {
      expect(ITEM_STORY[id]?.length, id).toBeGreaterThan(0);
      for (const l of ITEM_STORY[id]) expect(l.text.length, l.text).toBeLessThanOrEqual(110);
    }
  });
});
