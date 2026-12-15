import { test, expect } from '@playwright/test';
import { boot, state, watchErrors, waitSteps, skipStory } from './helpers';

// The audio is synthesized at runtime, so prove it really plays: the AudioContext runs after the first
// gesture, the right music track is selected per screen, effects start on game events, and the meter on
// the final mix reads a real signal (not silence).
test('music and sound effects really play', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] .btn', { hasText: 'How to play' }).click(); // first gesture unlocks audio
  await expect.poll(async () => (await state(page)).audio.state, { timeout: 10_000 }).toBe('running');
  expect((await state(page)).audio.music).toBe('title');
  // the orchestra (rendered in a worker) is what plays, not the old fallback tracks
  expect((await state(page)).audio.orchestra).toBe(true);
  await expect.poll(async () => (await state(page)).audio.level, { timeout: 10_000 }).toBeGreaterThan(0.002);

  await page.locator('[data-screen=help] .btn.primary').click();
  await page.locator('[data-screen=title] [data-role=play]').click();
  await expect.poll(async () => (await state(page)).mode).toBe('map');
  expect((await state(page)).audio.music).toBe('title');
  await page.locator('[data-screen=map] [data-role=enter]').click();
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  await skipStory(page);
  await expect.poll(async () => (await state(page)).audio.music).toBe('meadow');
  const before = (await state(page)).audio.played;
  await page.keyboard.down('Space');
  await waitSteps(page, 10);
  await page.keyboard.up('Space');
  await expect.poll(async () => (await state(page)).audio.played).toBeGreaterThan(before);

  // the guardian's fight: the boss theme, then its faster second wind once it is down to half
  type G = { handleEvents: (e: unknown[]) => void; world: { s: { bosses: { id: number; hp: number; maxHp: number }[] } } };
  await page.evaluate(() => (window as unknown as { __VOOO__: { game: G } }).__VOOO__.game.handleEvents([{ t: 'arenaEnter' }]));
  await expect.poll(async () => (await state(page)).audio.music).toBe('boss');
  await page.evaluate(() => {
    const g = (window as unknown as { __VOOO__: { game: G } }).__VOOO__.game;
    const b = g.world.s.bosses[0];
    b.hp = Math.ceil(b.maxHp / 2);
    g.handleEvents([{ t: 'bossHit', id: b.id, x: 0, y: 0 }]);
  });
  await expect.poll(async () => (await state(page)).audio.music).toBe('bossPinch');

  // muting silences the mix
  await page.keyboard.press('KeyM');
  await expect.poll(async () => (await state(page)).audio.level, { timeout: 10_000 }).toBeLessThan(0.0005);
  expect(errors).toEqual([]);
});
