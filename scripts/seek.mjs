// Usage: node scripts/seek.mjs <level> <frame[,frame...]> <outPrefix> [width] [height] [extraJs]
// Loads the dev server, jumps the level's solver tape to each frame and screenshots it.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [level, frames, prefix, w = '1280', h = '720', extra = ''] = process.argv.slice(2);
const tape = JSON.parse(readFileSync(new URL(`../tests/bot/tapes/level${level}.json`, import.meta.url)));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/');
await page.waitForFunction(() => !!window.__VOOO__);
for (const f of frames.split(',').map(Number)) {
  await page.evaluate(([t, f]) => window.__VOOO__.seek(t, f), [tape, f]);
  if (extra) await page.evaluate(extra);
  await page.waitForTimeout(900);
  const st = await page.evaluate(() => window.__VOOO__.state());
  console.log(`frame ${f}:`, JSON.stringify({ p: st.player, hearts: st.hearts, score: st.score, fps: st.fps }));
  await page.screenshot({ path: `${prefix}-${f}.png` });
}
if (errors.length) console.log(errors.join('\n'));
await browser.close();
