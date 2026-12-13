import { test, expect } from '@playwright/test';
import { boot, state, watchErrors, waitSteps, playFromMap, skipStory } from './helpers';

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
  await playFromMap(page, true);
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

test('the world map fits a landscape phone and works by touch', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] [data-role=play]').tap();
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  const vp = page.viewportSize()!;
  // measure the settled layout, not the card mid slide-in
  await page.waitForFunction(() => document.querySelector('[data-screen=map] .map-card')!.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
  for (const sel of ['.map-card', '[data-role=enter]', '.map-tools', '.map-hearts']) {
    const b = (await page.locator(`[data-screen=map] ${sel}`).boundingBox())!;
    expect(b.y + b.height, `${sel} is below the fold`).toBeLessThanOrEqual(vp.height);
    expect(b.x + b.width, `${sel} is off the right edge`).toBeLessThanOrEqual(vp.width);
    expect(b.x).toBeGreaterThanOrEqual(0);
  }
  // the card must leave Vooo visible: it covers less than half the screen
  const card = (await page.locator('[data-screen=map] .map-card').boundingBox())!;
  expect(card.height).toBeLessThan(vp.height * 0.5);
  // Settings fits a landscape phone too: every switch and the Back button are on screen
  await page.locator('[data-screen=map] .btn.tool[aria-label=Settings]').tap();
  await expect(page.locator('[data-screen=settings]')).toBeVisible();
  await page.waitForTimeout(500);
  for (const sel of ['[data-set=muted]', '[data-set=haptics]', '[data-set=quality]', '.btn.ghost']) {
    const b = (await page.locator(`[data-screen=settings] ${sel}`).first().boundingBox())!;
    expect(b.y + b.height, `${sel} is below the fold`).toBeLessThanOrEqual(vp.height);
  }
  await page.locator('[data-screen=settings] .btn.ghost', { hasText: 'Back' }).tap();
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  // How to play fits too, and explains the on-screen buttons rather than the keyboard
  await page.locator('[data-screen=map] .btn.tool[aria-label="How to play"]').tap();
  await expect(page.locator('[data-screen=help]')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator('[data-screen=help] .help .t').first()).toBeVisible();
  await expect(page.locator('[data-screen=help] .help .k').first()).toBeHidden();
  const gotIt = (await page.locator('[data-screen=help] .btn', { hasText: 'Got it' }).boundingBox())!;
  expect(gotIt.y + gotIt.height, 'Got it is below the fold').toBeLessThanOrEqual(vp.height);
  await page.locator('[data-screen=help] .btn', { hasText: 'Got it' }).tap();
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  // the next-world arrow on a locked world explains, and Play enters Berry Island
  // (the toast's words, not its 1.8 s on screen, which a loaded test machine can blink past)
  await page.locator('[data-screen=map] .btn.nav[aria-label="Next world"]').tap();
  await expect(page.locator('.toast')).toHaveText('Clear the worlds before it to open this one');
  await page.locator('[data-screen=map] [data-role=enter]').tap();
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  expect((await state(page)).level).toBe(1);
  expect(errors).toEqual([]);
});

test('the Slingshot button appears on phones once it is found, and fires', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page, true);
  // not found yet: no button
  await expect(page.locator('.touch [data-key=fire]')).toBeHidden();
  // hand Vooo the slingshot as the chest would, and the button appears at once
  await page.evaluate(() => {
    const w = window.__VOOO__!.game.world;
    w.s.abilities.slingshot = true;
    w.emit({ t: 'itemGet', x: w.s.player.x, y: 0, item: 'slingshot' });
    (window.__VOOO__!.game as any).handleEvents(w.events);
  });
  // Pip has a word about it first (the touch controls step aside while he talks)
  await expect.poll(async () => (await state(page)).talking).toBe(true);
  await skipStory(page, true);
  await expect(page.locator('.touch [data-key=fire]')).toBeVisible();
  // a pebble is in flight right after the tap (it lives for 0.75 s of sim time)
  await hold(page, 'fire', 3);
  await expect.poll(async () => (await state(page)).pebbles, { timeout: 10_000 }).toBeGreaterThan(0);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3') ?? '{}'));
  expect(save.items.slingshot).toBe(true);
  expect(errors).toEqual([]);
});

test('two fingers on the controls (walk + jump) and quick double taps cannot zoom the page', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page, true);
  await expect(page.locator('.touch')).toBeVisible();
  const r = await page.evaluate(() => {
    const right = document.querySelector('.touch [data-key=right]')!;
    const jump = document.querySelector('.touch [data-key=jump]')!;
    const touch = (el: Element, id: number) => new Touch({ identifier: id, target: el, clientX: 10, clientY: 10 });
    const t1 = touch(right, 1);
    const t2 = touch(jump, 2);
    const fire = (type: string, el: Element, touches: Touch[], changed: Touch[]) =>
      el.dispatchEvent(new TouchEvent(type, { touches, targetTouches: touches, changedTouches: changed, bubbles: true, cancelable: true }));
    // dispatchEvent returns false when the default (the zoom) was prevented
    return {
      oneFingerAllowed: fire('touchstart', right, [t1], [t1]),
      secondFingerBlocked: !fire('touchstart', jump, [t1, t2], [t2]),
      pinchMoveBlocked: !fire('touchmove', jump, [t1, t2], [t2]),
      tapEndOnControlsBlocked: !fire('touchend', jump, [t1], [t2]),
      gestureBlocked: !document.dispatchEvent(new Event('gesturestart', { cancelable: true })),
      scale: window.visualViewport?.scale ?? 1,
    };
  });
  expect(r).toEqual({ oneFingerAllowed: true, secondFingerBlocked: true, pinchMoveBlocked: true, tapEndOnControlsBlocked: true, gestureBlocked: true, scale: 1 });
  expect(errors).toEqual([]);
});

test('getting hit buzzes the phone, and the Vibration setting turns it off', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    const calls: number[] = [];
    (window as unknown as { __buzz: number[] }).__buzz = calls;
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (ms: number) => (calls.push(ms), true) });
  });
  await boot(page);
  await playFromMap(page, true);
  await hold(page, 'right', 3);
  const hit = () =>
    page.evaluate(() => {
      const w = window.__VOOO__!.game.world;
      w.emit({ t: 'hurt', x: w.s.player.x, y: w.s.player.y, cause: 'enemy' } as never);
      (window.__VOOO__!.game as any).handleEvents(w.events);
      w.events.length = 0;
      return (window as unknown as { __buzz: number[] }).__buzz.length;
    });
  expect(await hit()).toBe(1);
  // untick Vibration in Settings and the next hit is silent
  await page.evaluate(() => {
    const cb = document.querySelector<HTMLInputElement>('[data-set=haptics]')!;
    cb.checked = false;
    cb.dispatchEvent(new Event('change'));
  });
  await page.waitForTimeout(100);
  expect(await hit()).toBe(1);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3') ?? '{}'));
  expect(save.haptics).toBe(false);
  // the results screen fits a landscape phone with Continue in view
  await page.evaluate(() => (window.__VOOO__!.game as any).finishLevel());
  const cont = page.locator('[data-screen=complete] .btn.primary');
  await expect(cont).toBeVisible();
  await page.waitForTimeout(800);
  const cb = (await cont.boundingBox())!;
  expect(cb.y + cb.height, 'Continue is below the fold').toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(errors).toEqual([]);
});
