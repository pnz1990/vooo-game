import { test, expect } from '@playwright/test';
import { boot, loadTape, state, watchErrors, canvasStats } from './helpers';
import { World } from '../../src/sim/world';
import { getLevel } from '../../src/sim/levels';
import { tapeInputs } from '../bot/tape';

// The same solver tapes that prove each level is beatable in the unit-test sim are replayed inside the
// real browser build. The browser must reach the flag with zero deaths and produce exactly the same
// score as the Node simulation: proof that the shipped game runs the tested physics frame for frame.
for (const level of [1, 2, 3, 4, 5]) {
  test(`level ${level}: solver tape completes in the browser, identical to the sim`, async ({ page }) => {
    const errors = watchErrors(page);
    const tape = loadTape(level);

    const w = new World(getLevel(level));
    for (const f of tapeInputs(tape)) w.step(f);
    const expected = { complete: w.s.complete, deaths: w.s.deaths, score: w.s.score, coins: w.s.coins, lives: w.s.lives };
    expect(expected.complete).toBe(true);
    expect(expected.deaths).toBe(0);

    await boot(page);
    const result = await page.evaluate((t) => window.__VOOO__!.runTape(t, 30), tape);
    expect(result).toMatchObject({ level, frames: tape.frames, ...expected });

    // the level-complete screen follows, with the right numbers on it
    await expect(page.locator('[data-screen=complete]')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-screen=complete] .stat').first()).toContainText('Score');
    const st = await state(page);
    expect(st.screen).toBe('complete');
    const px = await canvasStats(page);
    expect(px.std).toBeGreaterThan(12);
    expect(px.colors).toBeGreaterThan(60);
    expect(errors).toEqual([]);
  });
}

test('completing a level unlocks the next one and Next level starts it', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.evaluate((t) => window.__VOOO__!.runTape(t, 30), loadTape(1));
  await expect(page.locator('[data-screen=complete]')).toBeVisible({ timeout: 20_000 });
  await page.locator('[data-screen=complete] .btn.primary').click();
  await expect.poll(async () => (await state(page)).level, { timeout: 10_000 }).toBe(2);
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  // lives and score carry over into the next level
  const st = await state(page);
  expect(st.score).toBeGreaterThan(0);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v2') ?? '{}'));
  expect(save.levels[0].done).toBe(true);
  expect(save.levels[0].best).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('beating level 5 shows the victory screen', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.evaluate((t) => window.__VOOO__!.runTape(t, 30), loadTape(5));
  await expect(page.locator('[data-screen=complete]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-screen=complete] .btn.primary')).toHaveText('Finish!');
  await page.locator('[data-screen=complete] .btn.primary').click();
  await expect(page.locator('[data-screen=victory]')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
