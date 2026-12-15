// The ten melodica songs are playable by a child on a real 32-key melodica, and the learning
// rules are kind and correct in every mode.
import { describe, expect, test } from 'vitest';
import { MELODICA_HI, MELODICA_LO, SONGS } from '../../src/audio/compose/songs';
import { Lesson } from '../../src/music/melodica/lesson';
import { getLevel } from '../../src/sim/levels';

const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);

describe('the songs', () => {
  test('one per world, each a short white-key tune in the middle of a 32-key melodica', () => {
    expect(SONGS.map((s) => s.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const s of SONGS) {
      expect(s.notes.length, s.name).toBeGreaterThanOrEqual(6);
      expect(s.notes.length, s.name).toBeLessThanOrEqual(11);
      for (const n of s.notes) {
        expect(WHITE.has(n.m % 12), `${s.name} ${n.m}`).toBe(true);
        expect(n.m).toBeGreaterThanOrEqual(Math.max(MELODICA_LO, 60));
        expect(n.m).toBeLessThanOrEqual(Math.min(MELODICA_HI, 76));
        expect(n.b).toBeGreaterThan(0);
      }
      // nothing wider than a sixth between neighbours
      for (let i = 1; i < s.notes.length; i++) expect(Math.abs(s.notes[i].m - s.notes[i - 1].m), s.name).toBeLessThanOrEqual(9);
    }
  });

  test('every song is different (no two share their opening four notes)', () => {
    const heads = SONGS.map((s) => s.notes.slice(0, 4).map((n) => n.m).join(','));
    expect(new Set(heads).size).toBe(SONGS.length);
  });

  test('song gates stand only in worlds with a guardian, and every world has a tablet', () => {
    for (const s of SONGS) {
      const l = getLevel(s.level);
      expect(s.gate, s.name).toBe(l.bosses.length > 0);
      expect(l.tablet, `tablet in ${l.name}`).toBeTruthy();
      expect(l.stoneGates.some((g) => g.song), `song gate in ${l.name}`).toBe(s.gate);
    }
  });
});

describe('lessons', () => {
  const song = SONGS[0];
  const notes = song.notes.map((n) => n.m);

  test('step by step waits for the right key and never goes back', () => {
    const l = new Lesson(song, 'guided');
    expect(l.play(notes[0])).toBe('right');
    expect(l.play(notes[0] + 1)).toBe('wrong');
    expect(l.pos).toBe(1);
    for (const m of notes.slice(1, -1)) expect(l.play(m)).toBe('right');
    expect(l.play(notes[notes.length - 1])).toBe('done');
    expect(l.passed).toBe(true);
  });

  test('from memory, a slip starts again; any octave counts', () => {
    const l = new Lesson(song, 'solo');
    l.play(notes[0]);
    l.play(notes[1]);
    expect(l.play(notes[1] + 2)).toBe('restart');
    expect(l.pos).toBe(0);
    expect(l.slips).toBe(1);
    for (const m of notes) l.play(m + 12);
    expect(l.done).toBe(true);
  });

  test('play-along judges timing kindly and passes at 70%', () => {
    const l = new Lesson(song, 'follow');
    for (const n of l.timeline.slice(0, -2)) expect(['perfect', 'good']).toContain(l.playAt(n.m, n.at + 0.05));
    l.tick(l.followLength + 0.1);
    expect(l.done).toBe(true);
    expect(l.score).toBeGreaterThanOrEqual(0.7);
    expect(l.passed).toBe(true);
    const lazy = new Lesson(song, 'follow');
    lazy.tick(lazy.followLength + 0.1);
    expect(lazy.passed).toBe(false);
  });
});
