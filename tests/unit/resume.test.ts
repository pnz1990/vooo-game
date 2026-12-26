// reads: tests/bot/tapes
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { clearResume, readResume, writeResume } from '../../src/game/resume';
import { getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import type { InputFrame, WorldState } from '../../src/sim/types';
import { tapeInputs } from '../bot/tape';

function memStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe('resume at a checkpoint after a reload', () => {
  // a meadow level, a long cave level and the deep: real tapes, real checkpoints
  for (const id of [1, 6, 9]) {
    test(`level ${id}: a snapshot written at a lantern, read back through storage, plays on exactly as if never interrupted`, () => {
      const level = getLevel(id);
      const inputs: InputFrame[] = [...tapeInputs(JSON.parse(readFileSync(new URL(`../bot/tapes/level${id}.json`, import.meta.url), 'utf8')))];
      const w = new World(level);
      const store = memStore();
      let snapAt = -1;
      let lanterns = 0;
      inputs.forEach((f, i) => {
        w.step(f);
        // the game writes on the second lantern reached, mid-level
        if (w.events.some((e) => e.t === 'checkpoint' && e.index >= 0) && ++lanterns === 2) {
          writeResume({ build: 'b1', level: id, startScore: 123, state: w.s }, store);
          snapAt = i;
        }
      });
      expect(w.s.complete).toBe(true);
      expect(snapAt).toBeGreaterThan(0);

      const r = readResume(level, 'b1', store)!;
      expect(r).not.toBeNull();
      expect(r.startScore).toBe(123);
      const resumed = new World(level);
      resumed.s = r.state;
      for (let i = snapAt + 1; i < inputs.length; i++) resumed.step(inputs[i]);
      const clean = (s: WorldState) => JSON.stringify(s);
      expect(clean(resumed.s)).toBe(clean(w.s));
    });
  }

  test('a snapshot from another build, another level, or a finished run is ignored; clear removes it', () => {
    const level = getLevel(1);
    const store = memStore();
    const w = new World(level);
    writeResume({ build: 'old', level: 1, startScore: 0, state: w.s }, store);
    expect(readResume(level, 'new', store)).toBeNull();
    expect(readResume(getLevel(2), 'old', store)).toBeNull();
    expect(readResume(level, 'old', store)).not.toBeNull();
    // a level whose layout changed (different gem count) does not take the old state
    writeResume({ build: 'b', level: 1, startScore: 0, state: { ...w.s, coinsTaken: [true] } }, store);
    expect(readResume(level, 'b', store)).toBeNull();
    writeResume({ build: 'b', level: 1, startScore: 0, state: { ...w.s, complete: true } }, store);
    expect(readResume(level, 'b', store)).toBeNull();
    store.setItem('vooo-resume-v1', '{not json');
    expect(readResume(level, 'b', store)).toBeNull();
    writeResume({ build: 'b', level: 1, startScore: 0, state: w.s }, store);
    clearResume(store);
    expect(readResume(level, 'b', store)).toBeNull();
  });
});
