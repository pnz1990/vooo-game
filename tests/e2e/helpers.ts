import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Tape } from '../bot/tape';

export function loadTape(level: number): Tape {
  return JSON.parse(readFileSync(new URL(`../bot/tapes/level${level}.json`, import.meta.url), 'utf8')) as Tape;
}

/** Collects page errors and console errors so every test can assert a clean run. */
const stubbed = new WeakSet<Page>();
/**
 * The title's 3D overlook (graphics/) is a separate WebGL app built on its own: stand in for it with
 * a page that reports itself drawn, so software-rendered test browsers spend their time on the game
 * (and runs against a dist without graphics/ see no 404).
 */
export async function stubOverlook(page: Page): Promise<void> {
  if (stubbed.has(page)) return;
  stubbed.add(page);
  await page.context().route('**/graphics/**', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>overlook</title><script>parent.postMessage({ vooo: 'scene-ready' }, '*')</script>`,
    }),
  );
}

export function watchErrors(page: Page): string[] {
  void stubOverlook(page);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  return errors;
}

export async function boot(page: Page, opts: { clearSave?: boolean } = {}): Promise<void> {
  if (opts.clearSave !== false) {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        localStorage.clear();
        sessionStorage.setItem('__e2e_cleared', '1');
      }
    });
  }
  await stubOverlook(page);
  await page.goto('/');
  await page.waitForFunction(() => !!window.__VOOO__);
  await expect(page.locator('[data-screen=title]')).toBeVisible();
}

/** From the title: open the world map, then enter the world Vooo stands on. */
export async function playFromMap(page: Page, tap = false, opts: { story?: boolean } = {}): Promise<void> {
  const go = (sel: string) => (tap ? page.locator(sel).tap() : page.locator(sel).click());
  await go('[data-screen=title] [data-role=play]');
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  await expect.poll(async () => (await state(page)).mode).toBe('map');
  await go('[data-screen=map] [data-role=enter]');
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  // (the level's story scene opens as play begins; most tests skip straight past it)
  if (!opts.story) await skipStory(page, tap);
}

/** Skip the story scene if one is open. */
export async function skipStory(page: Page, tap = false): Promise<void> {
  const skip = page.locator('.dialogue:not(.hidden) .d-skip');
  if (await skip.count()) await (tap ? skip.tap() : skip.click());
  await expect.poll(async () => (await state(page)).talking).toBe(false);
}

export async function state(page: Page): Promise<Record<string, any>> {
  return page.evaluate(() => window.__VOOO__!.state() as Record<string, any>);
}

/** Pixel statistics of the WebGL canvas from a real screenshot (catches blank or black frames). */
export async function canvasStats(page: Page): Promise<{ mean: number; std: number; colors: number }> {
  const png = await page.locator('#gl').screenshot();
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 90;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, 160, 90);
    const d = ctx.getImageData(0, 0, 160, 90).data;
    let sum = 0;
    let sq = 0;
    const set = new Set<number>();
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3;
      sum += l;
      sq += l * l;
      set.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4));
    }
    const n = d.length / 4;
    const mean = sum / n;
    return { mean, std: Math.sqrt(sq / n - mean * mean), colors: set.size };
  }, png.toString('base64'));
}

/** Wait until the simulation has advanced n steps (robust on slow software-rendered CI machines). */
export async function waitSteps(page: Page, n: number): Promise<void> {
  const start = (await state(page)).frame as number;
  await expect.poll(async () => ((await state(page)).frame as number) - start, { timeout: 30_000, intervals: [30] }).toBeGreaterThanOrEqual(n);
}
