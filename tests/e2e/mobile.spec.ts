import { test, expect } from '@playwright/test';
import { boot, state, watchErrors, waitSteps } from './helpers';

async function hold(page: import('@playwright/test').Page, key: string, steps: number) {
  const box = (await page.locator(`.touch [data-key=${key}]`).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y)!;
    el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
  }, [x, y]);
  await waitSteps(page, steps);
  await page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y)!;
    el.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
  }, [x, y]);
}

test('touch controls appear on phones and move the hero', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] .btn.primary').tap();
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  await expect(page.locator('.touch')).toBeVisible();
  const x0 = (await state(page)).player.x;
  await hold(page, 'right', 40);
  const x1 = (await state(page)).player.x;
  expect(x1).toBeGreaterThan(x0 + 80);
  // jump: press and sample the height while the button is held
  const box = (await page.locator('.touch [data-key=jump]').boundingBox())!;
  const jx = box.x + box.width / 2;
  const jy = box.y + box.height / 2;
  await page.evaluate(([x, y]) => document.elementFromPoint(x, y)!.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 8, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })), [jx, jy]);
  let maxY = 0;
  const f0 = (await state(page)).frame;
  while ((await state(page)).frame - f0 < 30) maxY = Math.max(maxY, (await state(page)).player.y);
  await page.evaluate(([x, y]) => document.elementFromPoint(x, y)!.dispatchEvent(new PointerEvent('pointerup', { pointerId: 8, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })), [jx, jy]);
  expect(maxY).toBeGreaterThan(60);
  // HUD fits on a small landscape screen
  const hud = await page.locator('.hud').boundingBox();
  expect(hud!.width).toBeLessThanOrEqual(915);
  expect(errors).toEqual([]);
});

test('level select fits a landscape phone without scrolling', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] .btn', { hasText: 'Levels' }).tap();
  const cards = page.locator('[data-screen=levels] .card');
  await expect(cards).toHaveCount(5);
  const vh = page.viewportSize()!.height;
  for (let i = 0; i < 5; i++) {
    const b = (await cards.nth(i).boundingBox())!;
    expect(b.y + b.height, `card ${i + 1} is below the fold`).toBeLessThanOrEqual(vh);
  }
  const back = (await page.locator('[data-screen=levels] .btn.ghost').boundingBox())!;
  expect(back.y + back.height).toBeLessThanOrEqual(vh);
  await page.locator('[data-screen=levels] .btn.ghost').tap();
  await expect(page.locator('[data-screen=title]')).toBeVisible();
  expect(errors).toEqual([]);
});
