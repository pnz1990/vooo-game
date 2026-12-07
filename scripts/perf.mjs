// Usage: node scripts/perf.mjs <level> [gl=metal|swiftshader] [seconds]
// Replays the level's tape in real time and samples fps, draw calls and memory.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [level = '1', gl = process.platform === 'darwin' ? 'metal' : 'swiftshader', secs = '12'] = process.argv.slice(2);
const tape = JSON.parse(readFileSync(new URL(`../tests/bot/tapes/level${level}.json`, import.meta.url)));
const args = gl === 'metal' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch({ args });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/');
await page.waitForFunction(() => !!window.__VOOO__);
const renderer = await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
});
console.log('GPU:', renderer);
await page.evaluate((t) => { window.__perfDone = false; window.__VOOO__.runTape(t, 1).then((r) => { window.__perfResult = r; window.__perfDone = true; }); }, tape);
for (let i = 0; i < Number(secs) / 2; i++) {
  await page.waitForTimeout(2000);
  const st = await page.evaluate(() => {
    const s = window.__VOOO__.state();
    const g = window.__VOOO__.game;
    const fx = g.renderer.fx;
    return { fps: s.fps, frame: s.frame, render: s.render, soft: fx.soft.count, glow: fx.glow.count, amb: fx.ambient.count, children: g.renderer.scene.children.length, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : -1 };
  });
  console.log(JSON.stringify(st));
}
if (errors.length) console.log(errors.join('\n'));
await browser.close();
