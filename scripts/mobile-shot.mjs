// Phone-sized screenshots (title and gameplay with touch controls): node scripts/mobile-shot.mjs [w] [h]
import { chromium } from '@playwright/test';
import { GL_ARGS } from './gl.mjs';
import { readFileSync } from 'node:fs';
const [w = '844', h = '390'] = process.argv.slice(2);
const tape = JSON.parse(readFileSync(new URL('../tests/bot/tapes/level3.json', import.meta.url)));
const browser = await chromium.launch({ args: [...GL_ARGS] });
const ctx = await browser.newContext({ viewport: { width: Number(w), height: Number(h) }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/');
await page.waitForFunction(() => !!window.__VOOO__);
await page.waitForTimeout(1500);
await page.screenshot({ path: `/tmp/m-title-${w}x${h}.png` });
if (await page.locator('.rotate').isVisible()) {
  console.log('portrait: rotate card shown');
  await browser.close();
  process.exit(0);
}
await page.locator('[data-screen=title] .btn.primary').tap();
await page.waitForTimeout(800);
await page.evaluate((t) => window.__VOOO__.seek(t, 700), tape);
await page.evaluate(() => window.__VOOO__.game.ui.setTouchVisible(true));
await page.waitForTimeout(800);
await page.screenshot({ path: `/tmp/m-play-${w}x${h}.png` });
console.log(errors.join('\n') || 'no errors');
await browser.close();
