// The World That Forgot Its Song: the story's data holds together.
import { describe, expect, test } from 'vitest';
import { compose } from '../../src/audio/compose/composer';
import { scoreFor, SCORES } from '../../src/audio/compose/scores';
import { HUSH, HUSH_HOME, SONGS } from '../../src/audio/compose/songs';
import { AFTER_FINALE, CLOSING, ENDING, ITEM_STORY, STORY, VISION_PIP } from '../../src/game/story';

describe('the story rework', () => {
  test('every island song has a memory, and Homecoming ends on the Hush resolved', () => {
    for (const s of SONGS) expect(s.memory.length, s.name).toBeGreaterThan(20);
    const home = SONGS.find((s) => s.level === 10)!;
    const tail = home.notes.slice(-6).map((n) => n.m);
    expect(tail.slice(0, 5).map((m) => m % 12)).toEqual(HUSH.map((n) => n.m % 12));
    expect(tail[5] % 12).toBe(HUSH_HOME % 12);
  });

  test('the Hush motif falls five steps and never lands on its home note', () => {
    expect(HUSH).toHaveLength(5);
    for (let i = 1; i < HUSH.length; i++) expect(HUSH[i].m).toBeLessThan(HUSH[i - 1].m);
    expect(HUSH[4].m % 12).not.toBe(HUSH_HOME % 12);
  });

  test('every world has a vision line for Pip, and every guardian remembers', () => {
    for (let l = 1; l <= 10; l++) expect(VISION_PIP[l], `world ${l}`).toBeTruthy();
    for (const l of [1, 2, 3, 4, 5, 6, 8, 9]) expect(STORY[l].after?.length, `world ${l}`).toBeGreaterThan(0);
    expect(STORY[7].outro?.some((x) => /sea/.test(x.text))).toBe(true);
  });

  test('the melodica is Bramble’s blue 32-key instrument', () => {
    const text = ITEM_STORY.melodica.map((l) => l.text).join(' ');
    expect(text).toMatch(/blue/i);
    expect(text).toMatch(/thirty-two keys/);
  });

  test('the ending has the closing conversation, its cues and the closing lines', () => {
    expect(ENDING.some((l) => l.cue === 'brambleplays')).toBe(true);
    expect(ENDING.some((l) => l.cue === 'together')).toBe(true);
    expect(ENDING.at(-1)!.text).toBe('Then we have a lot of music ahead of us.');
    expect(CLOSING).toHaveLength(6);
    expect(CLOSING).toContain("You don't have to play perfectly. You just have to listen.");
    expect(CLOSING.at(-1)).toBe('Thank you for playing.');
    expect(AFTER_FINALE.length).toBeGreaterThan(0);
  });

  test('the restored songs and the finale compose', () => {
    for (let l = 1; l <= 10; l++) expect(compose(scoreFor({ kind: 'restored', level: l })).notes.length).toBeGreaterThan(50);
    const fin = compose(scoreFor({ kind: 'finale' }));
    expect(fin.notes.length).toBeGreaterThan(200);
    expect(SCORES.finale.form.some((s) => s.hush === 'resolved')).toBe(true);
    // the Hush drifts through the title, the deep worlds and every guardian's battle
    for (const id of ['title', 'level5', 'level6', 'level9']) expect(SCORES[id].form.some((s) => s.hush === true), id).toBe(true);
    expect(scoreFor({ kind: 'boss', level: 3, pinch: false }).form.some((s) => s.hush)).toBe(true);
  });
});
