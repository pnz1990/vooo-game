import { test, expect } from '@playwright/test';
import { boot, state, watchErrors, canvasStats, waitSteps } from './helpers';

test('boots to an animated title screen with no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await expect(page.locator('.logo canvas')).toHaveCount(4);
  await expect(page.locator('[data-screen=title] .btn.primary')).toHaveText('Play');
  // the attract demo is playing behind the menu
  await waitSteps(page, 21);
  expect((await state(page)).mode).toBe('attract');
  const px = await canvasStats(page);
  expect(px.std).toBeGreaterThan(15);
  expect(px.colors).toBeGreaterThan(80);
  expect(errors).toEqual([]);
});

test('keyboard controls drive the hero', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.keyboard.press('Enter'); // Play is focused
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  await expect(page.locator('.hud')).toBeVisible();
  const x0 = (await state(page)).player.x;
  await page.keyboard.down('ArrowRight');
  await waitSteps(page, 40);
  await page.keyboard.up('ArrowRight');
  const x1 = (await state(page)).player.x;
  expect(x1).toBeGreaterThan(x0 + 80);
  // jump: the hero leaves the ground
  await page.keyboard.down('Space');
  let maxY = 0;
  const f0 = (await state(page)).frame;
  while ((await state(page)).frame - f0 < 30) maxY = Math.max(maxY, (await state(page)).player.y);
  await page.keyboard.up('Space');
  expect(maxY).toBeGreaterThan(60);
  await waitSteps(page, 60);
  // walking left works too
  await page.keyboard.down('KeyA');
  await waitSteps(page, 30);
  await page.keyboard.up('KeyA');
  expect((await state(page)).player.x).toBeLessThan(x1);
  expect(errors).toEqual([]);
});

test('pause, resume and quit', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] .btn.primary').click();
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-screen=pause]')).toBeVisible();
  const f0 = (await state(page)).frame;
  await page.waitForTimeout(600);
  expect((await state(page)).frame).toBe(f0); // the sim is frozen while paused
  await page.locator('[data-screen=pause] .btn.primary').click();
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  await waitSteps(page, 3); // the sim runs again (step-based, robust on slow software rendering)
  expect((await state(page)).frame).toBeGreaterThan(f0);
  // the on-screen pause button works too
  await page.locator('.pause-btn').click();
  await expect(page.locator('[data-screen=pause]')).toBeVisible();
  await page.locator('[data-screen=pause] .btn.ghost').click();
  await expect(page.locator('[data-screen=title]')).toBeVisible();
  await expect.poll(async () => (await state(page)).mode).toBe('attract');
  expect(errors).toEqual([]);
});

test('losing every life shows game over and Try again restarts with full lives', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] .btn.primary').click();
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  for (let i = 0; i < 3; i++) {
    const killedAt = await page.evaluate(() => {
      window.__VOOO__!.game.world.killPlayer('test', true);
      return window.__VOOO__!.game.world.s.frame;
    });
    await expect.poll(async () => (await state(page)).deaths).toBe(i + 1);
    if (i < 2) {
      // budgets are generous because CI renders in software; the sim-time check below is the real claim
      await expect.poll(async () => (await state(page)).player.mode, { timeout: 30_000 }).toBe('play');
      expect((await state(page)).frame - killedAt, 'respawned before the death animation finished').toBeGreaterThanOrEqual(87);
    }
  }
  await expect(page.locator('[data-screen=gameover]')).toBeVisible({ timeout: 30_000 });
  expect((await state(page)).lives).toBe(0);
  await page.locator('[data-screen=gameover] .btn.primary').click();
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  const st = await state(page);
  expect(st.lives).toBe(3);
  expect(st.deaths).toBe(0);
  expect(st.level).toBe(1);
  expect(errors).toEqual([]);
});

test('typing 999 during play grants the cheat lives', async ({ page }) => {
  await boot(page);
  await page.locator('[data-screen=title] .btn.primary').click();
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  await page.keyboard.type('999');
  await expect.poll(async () => (await state(page)).lives).toBe(999);
  await expect(page.locator('.hud .pill .num').first()).toHaveText('∞');
});

test('level select starts locked except level 1, and settings persist across reloads', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] .btn', { hasText: 'Levels' }).click();
  const cards = page.locator('[data-screen=levels] .card');
  await expect(cards).toHaveCount(5);
  await expect(page.locator('[data-screen=levels] .card.locked')).toHaveCount(4);
  await page.locator('[data-screen=levels] .btn.ghost').click();
  await page.locator('[data-screen=title] .btn', { hasText: 'Settings' }).click();
  await page.locator('[data-set=muted]').check();
  await page.locator('[data-set=music]').fill('25');
  await page.reload();
  await page.waitForFunction(() => !!window.__VOOO__);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v2') ?? '{}'));
  expect(save.muted).toBe(true);
  expect(save.music).toBeCloseTo(0.25, 2);
  expect((await state(page)).audio.muted).toBe(true);
  // M toggles mute from anywhere
  await page.keyboard.press('KeyM');
  await expect.poll(async () => (await state(page)).audio.muted).toBe(false);
  expect(errors).toEqual([]);
});

test('a corrupted save never breaks the game', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => localStorage.setItem('vooo-save-v2', '{"levels":[{"done":"yes","best":-5}],"music":"loud"'));
  await page.goto('/');
  await page.waitForFunction(() => !!window.__VOOO__);
  await expect(page.locator('[data-screen=title]')).toBeVisible();
  expect(errors).toEqual([]);
});
