// Usage: node scripts/shot.mjs <url> <out.png> [width] [height] [waitMs] [js-to-eval-after-load] [waitAfterEvalMs]
import { chromium } from '@playwright/test';
const [url, out, w = '1280', h = '800', wait = '600', js = '', wait2 = '800'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push('console.' + m.type() + ': ' + m.text()); });
await page.goto(url);
await page.waitForTimeout(Number(wait));
if (js) {
  const r = await page.evaluate(js);
  if (r !== undefined) console.log('eval:', typeof r === 'string' ? r : JSON.stringify(r));
  await page.waitForTimeout(Number(wait2));
}
await page.screenshot({ path: out });
if (errors.length) console.log(errors.join('\n'));
await browser.close();
