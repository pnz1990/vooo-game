import { test, expect } from '@playwright/test';
import { boot, loadTape, state, watchErrors, canvasStats } from './helpers';
import { World } from '../../src/sim/world';
import { getLevel, LEVEL_COUNT } from '../../src/sim/levels';
import { WORLDS } from '../../src/overworld/layout';
import { tapeInputs } from '../bot/tape';

/**
 * Sim steps per rendered frame: rendering is the slow part under the software GPU (most of the
 * suite's time went on it). Every step still runs in the browser, with every event handled; a
 * frame is drawn every 5-10 seconds of play, some 25-40 across a level, which still renders each
 * stretch of it.
 */
const tapeSpeed = (t: { frames: number }) => (t.frames > 10_000 ? 600 : 300);

// The same solver tapes that prove each level is beatable in the unit-test sim are replayed inside the
// real browser build. The browser must reach the flag without taking a hit and produce exactly the same
// score as the Node simulation: proof that the shipped game runs the tested physics frame for frame.
for (let level = 1; level <= LEVEL_COUNT; level++) {
  test(`level ${level}: solver tape completes in the browser, identical to the sim`, async ({ page }) => {
    const errors = watchErrors(page);
    const tape = loadTape(level);
    // long levels (Berry Island is ~90k units) run more sim steps per rendered frame, and get longer
    test.setTimeout(tape.frames > 10_000 ? 420_000 : 180_000);

    const w = new World(getLevel(level));
    for (const f of tapeInputs(tape)) w.step(f);
    const expected = { complete: w.s.complete, hits: w.s.hits, score: w.s.score, coins: w.s.coins, hearts: w.s.hearts, maxHearts: w.s.maxHearts };
    expect(expected.complete).toBe(true);
    expect(expected.hits).toBe(0);
    // every boss leaves a Heart Container and the tape collects it on the way to the flag
    expect(expected.maxHearts).toBe(getLevel(level).bosses.length ? 4 : 3);

    await boot(page);
    const result = await page.evaluate(([t, sp]) => window.__VOOO__!.runTape(t, sp), [tape, tapeSpeed(tape)] as const);
    expect(result).toMatchObject({ level, frames: tape.frames, ...expected });

    if (getLevel(level).memories?.length) {
      // the Memory Rift ends with the epilogue, never a score card
      await expect(page.locator('[data-screen=ending]')).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('[data-screen=ending] .ending-lines p.last')).toHaveText('Thank you for playing.');
      // the epilogue plays the title's theme
      expect(await page.evaluate(() => (window.__VOOO__!.state() as { audio: { music: string } }).audio.music)).toBe('finale');
      expect(errors).toEqual([]);
      return;
    }
    // the level-complete screen follows, with the right numbers on it
    await expect(page.locator('[data-screen=complete]')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-screen=complete] .stat').first()).toContainText('Score');
    const st = await state(page);
    expect(st.screen).toBe('complete');
    // equipment found on the way is the player's for good, and the bells it rang stay rung
    const found = w.s.itemsFound;
    expect(Object.entries(st.items).filter(([, v]) => v).map(([k]) => k)).toEqual(found);
    expect(st.bells).toEqual(w.s.bells.map((b) => b.rung));
    if (level === 7) expect(found).toEqual(['bubble']);
    if (level === 3) {
      expect(found).toEqual(['slingshot']);
      expect(st.bells.every(Boolean)).toBe(true);
      const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3') ?? '{}'));
      expect(save.items.slingshot).toBe(true);
    }
    if (level === 5) {
      expect(found).toEqual(['windBoots']);
      const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3') ?? '{}'));
      expect(save.items.windBoots).toBe(true);
    }
    const px = await canvasStats(page);
    expect(px.std).toBeGreaterThan(12);
    expect(px.colors).toBeGreaterThan(60);
    expect(errors).toEqual([]);
  });
}

test('completing a level opens the next world on the map, and Vooo walks there to play it', async ({ page }) => {
  const errors = watchErrors(page);
  const tape = loadTape(1);
  test.setTimeout(tape.frames > 10_000 ? 420_000 : 180_000);
  await boot(page);
  await page.evaluate(([t, sp]) => window.__VOOO__!.runTape(t, sp), [tape, tapeSpeed(tape)] as const);
  await expect(page.locator('[data-screen=complete]')).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-screen=complete] .btn.primary').click();
  // back on the map: Berry Island is cleared and the volcano has just opened
  await expect(page.locator('[data-screen=map]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.toast')).toContainText('New world open: Strawblaze Volcano');
  expect((await state(page)).map.states.slice(0, 3)).toEqual(['done', 'open', 'locked']);
  // walk there and play: Jan's Heart Container is Vooo's for good, so level 2 starts with 4 hearts
  await expect.poll(async () => (await state(page)).map.walking, { timeout: 30_000 }).toBe(false);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await state(page)).map.node, { timeout: 30_000 }).toBe(2);
  await expect.poll(async () => (await state(page)).map.walking, { timeout: 30_000 }).toBe(false);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  const st = await state(page);
  expect(st.level).toBe(2);
  expect(st.maxHearts).toBe(4);
  expect(st.hearts).toBe(4);
  await expect(page.locator('.hearts .heart')).toHaveCount(4);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3') ?? '{}'));
  expect(save.levels[0].done).toBe(true);
  expect(save.levels[0].container).toBe(true);
  expect(save.levels[0].best).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('the Memory Rift ends the journey with its closing lines, then the map shows every world', async ({ page }) => {
  const errors = watchErrors(page);
  expect(LEVEL_COUNT).toBe(WORLDS.length);
  const tape = loadTape(LEVEL_COUNT);
  test.setTimeout(tape.frames > 10_000 ? 420_000 : 180_000);
  await boot(page);
  // the memories found on the way are counted in the epilogue
  await page.evaluate(([t, sp]) => window.__VOOO__!.runTape(t, sp), [tape, tapeSpeed(tape)] as const);
  await expect(page.locator('[data-screen=ending]')).toBeVisible({ timeout: 30_000 });
  const total = getLevel(LEVEL_COUNT).memories!.length;
  await expect(page.locator('.ending-note')).toHaveText(`${total} of ${total} memories found`);
  await expect(page.locator('.hud')).toBeHidden();
  await expect(page.locator('[data-screen=ending] .ending-lines p')).toHaveCount(6);
  // finishing the 2D adventure unlocks the 3D version, and the epilogue says so
  await expect(page.locator('[data-screen=ending] .unlock3d')).toContainText('VOOO in 3D');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3')!).levels[9].done)).toBe(true);
  // the lines arrive one by one: the last is still hidden at first, and fully shown later
  const opacity = () => page.locator('[data-screen=ending] .ending-lines p.last').evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(await opacity()).toBeLessThan(0.5);
  await expect.poll(opacity, { timeout: 40_000 }).toBeGreaterThan(0.95);
  await page.locator('[data-screen=ending] .btn.primary').click();
  await expect(page.locator('[data-screen=map]')).toBeVisible({ timeout: 30_000 });
  const st = await state(page);
  expect(st.map.node).toBe(LEVEL_COUNT);
  expect(st.map.states[LEVEL_COUNT - 1]).toBe('done');
  expect(errors).toEqual([]);
});
