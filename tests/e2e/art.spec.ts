import { test, expect } from '@playwright/test';
import { boot, watchErrors } from './helpers';
import { THEMES } from '../../src/render/themes';

// Every parallax layer repeats horizontally. A shape drawn on one side of the wrap but not the
// other shows up in game as a hard vertical cut through trees, bricks or pipes.
test('every backdrop layer tiles seamlessly', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const seams = await page.evaluate(() => window.__VOOO__!.art.layerSeams());
  // every theme has at least three tiling parallax layers
  const perTheme = new Map<string, number>();
  for (const r of seams) perTheme.set(r.theme, (perTheme.get(r.theme) ?? 0) + 1);
  expect(perTheme.size).toBe(Object.keys(THEMES).length);
  for (const [theme, n] of perTheme) expect(n, `${theme} layers`).toBeGreaterThanOrEqual(3);
  for (const r of seams) expect(r.badRows, `${r.theme} layer ${r.layer} has a visible wrap seam`).toBeLessThan(0.02);
  expect(errors).toEqual([]);
});

// Decor stands on the ground, so only its bottom edge may touch the canvas border. Anything else
// means a tree crown, fence post or rock tip is cut off with a hard straight edge in game.
test('no decor sprite is clipped by its canvas', async ({ page }) => {
  await boot(page);
  const clips = await page.evaluate(() => window.__VOOO__!.art.decorClipping());
  expect(clips.length).toBeGreaterThan(80);
  for (const c of clips) expect(c.edge, `${c.theme} ${c.kind} (seed ${c.seed}) is clipped`).toBeLessThan(0.05);
});
