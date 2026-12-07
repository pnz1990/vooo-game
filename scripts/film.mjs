// Usage: node scripts/film.mjs <level> <fromFrame> <seconds> <out.png> [fps=10] [cols=5]
// Plays the solver tape in real time on the GPU, records video, and builds a contact sheet of frames.
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [level, from, secs, out, fps = '10', cols = '5'] = process.argv.slice(2);
const tape = JSON.parse(readFileSync(new URL(`../tests/bot/tapes/level${level}.json`, import.meta.url)));
const dir = '/tmp/vooo-film';
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, recordVideo: { dir, size: { width: 960, height: 540 } } });
const page = await ctx.newPage();
await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/');
await page.waitForFunction(() => !!window.__VOOO__);
await page.waitForTimeout(500);
const t0 = Date.now();
await page.evaluate(([t, f]) => { window.__VOOO__.runTape(t, 1, f); }, [tape, Number(from)]);
await page.waitForTimeout(Number(secs) * 1000);
const startOffset = (t0 - (await page.evaluate(() => performance.timeOrigin))) / 1000;
await ctx.close();
await browser.close();
const video = readdirSync(dir).find((f) => f.endsWith('.webm'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, startOffset + 0.3)), '-i', `${dir}/${video}`, '-t', secs, '-vf', `fps=${fps},scale=384:-1,tile=${cols}x${Math.ceil((Number(secs) * Number(fps)) / Number(cols))}`, '-frames:v', '1', out]);
console.log('wrote', out, 'video', `${dir}/${video}`);
