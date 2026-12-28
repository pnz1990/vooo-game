// Smoke test against the deployed 2D game: node scripts/live-check.mjs [url]
// Boots the real page, checks the build hash, plays every solver tape at high speed and
// reports whether each level completes without taking a hit.
import { chromium } from '@playwright/test';
import { GL_ARGS } from './gl.mjs';
import { readFileSync, readdirSync } from 'node:fs';
const url = process.argv[2] ?? 'https://pnz1990.github.io/vooo-game/2d/';
const browser = await chromium.launch({ args: [...GL_ARGS, '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && errors.push('console.error: ' + m.text()));
await page.goto(url + '?nocache=' + Date.now());
await page.waitForFunction(() => !!window.__VOOO__, null, { timeout: 30000 });
const hash = await page.evaluate(() => document.querySelector('.version')?.textContent ?? '(no build tag)');
console.log('build:', hash.trim());
let ok = true;
const levels = readdirSync(new URL('../tests/bot/tapes/', import.meta.url)).map((f) => /^level(\d+)\.json$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
for (const level of levels) {
  const tape = JSON.parse(readFileSync(new URL(`../tests/bot/tapes/level${level}.json`, import.meta.url)));
  const r = await page.evaluate((t) => window.__VOOO__.runTape(t, 30), tape);
  const pass = r.complete && r.hits === 0;
  ok &&= pass;
  console.log(`level ${level}: complete=${r.complete} hits=${r.hits} hearts=${r.hearts}/${r.maxHearts} score=${r.score}`);
}
console.log(errors.length ? errors.join('\n') : 'no page errors');
await browser.close();
process.exit(ok && !errors.length ? 0 : 1);
