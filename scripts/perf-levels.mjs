// node perfbase.mjs <out.json> [levels]
// Per level: load (paint) time, textures (count + MB incl. mips), draws, tris, CPU frame median/p95, full-frame time (swiftshader)
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const [out, lv = '1,2,3,4,5,6,7,8,9,10'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto(process.env.URL ?? 'http://127.0.0.1:5199/');
await page.waitForFunction(() => !!window.__VOOO__);
await page.waitForTimeout(1500);
const rows = {};
for (const l of lv.split(',')) {
  // warm once (module JIT), then measure the second load
  await page.evaluate((l) => window.__VOOO__.game.startLevel(Number(l), { instant: true }), l);
  await page.waitForTimeout(300);
  const r = await page.evaluate(async (l) => {
    const g = window.__VOOO__.game;
    const t0 = performance.now();
    g.startLevel(Number(l), { instant: true });
    const load = performance.now() - t0;
    const rd = g.renderer;
    const w = g.world;
    rd.render(w, 1 / 60, false);
    const st = rd.stats();
    // texture bytes
    let bytes = 0, n = 0;
    const seen = new Set();
    rd.scene.traverse((o) => {
      const m = o.material;
      if (!m) return;
      const add = (t) => { if (t && t.image && !seen.has(t)) { seen.add(t); n++; const im = t.image; bytes += (im.width || 0) * (im.height || 0) * 4 * (t.generateMipmaps ? 1.333 : 1); } };
      add(m.map);
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) add(v); }
    });
    const real = rd.composer.render;
    rd.composer.render = () => {};
    const times = [];
    for (let i = 0; i < 120; i++) {
      const t1 = performance.now();
      w.step({ left: false, right: i % 40 < 30, jump: i % 50 === 0, down: false, fire: false });
      g.handleEvents(w.events);
      rd.render(w, 1 / 60, false);
      times.push(performance.now() - t1);
    }
    rd.composer.render = real;
    times.sort((a, b) => a - b);
    // full GPU frames (software GL: proportional to fill cost)
    const glc = rd.gl.getContext();
    const px = new Uint8Array(4);
    const ft = [];
    for (let i = 0; i < 12; i++) {
      const t1 = performance.now();
      rd.render(w, 1 / 60, false);
      glc.readPixels(0, 0, 1, 1, glc.RGBA, glc.UNSIGNED_BYTE, px);
      ft.push(performance.now() - t1);
    }
    ft.sort((a, b) => a - b);
    return { load: Math.round(load), draws: st.draws, tris: st.tris, textures: st.textures, texMB: +(bytes / 1e6).toFixed(1), sceneTex: n, cpuMed: +times[60].toFixed(2), cpuP95: +times[114].toFixed(2), frameMed: +ft[6].toFixed(1) };
  }, l);
  rows['L' + l] = r;
  console.log('L' + l, JSON.stringify(r));
}
writeFileSync(out, JSON.stringify(rows, null, 1));
if (errors.length) console.log(errors.join('\n'));
await browser.close();
