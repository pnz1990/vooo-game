import { test, expect } from '@playwright/test';
import { LEVEL_COUNT } from '../../src/sim/levels';
import { WORLDS } from '../../src/overworld/layout';
import { boot, state, watchErrors, canvasStats, waitSteps, playFromMap, skipStory, stubOverlook } from './helpers';

test('boots to the title over the living world map, with no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  // the engraved gold logo is one painting, and it really is painted: mostly gold where opaque
  await expect(page.locator('.logo canvas.logo-art')).toHaveCount(1);
  const gold = await page.locator('.logo canvas.logo-art').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    let warm = 0;
    for (let i = 0; i < d.length; i += 16) {
      if (d[i + 3] < 200) continue;
      ink++;
      if (d[i] > d[i + 2] + 40) warm++;
    }
    return { ink, warm };
  });
  expect(gold.ink).toBeGreaterThan(2000);
  expect(gold.warm / gold.ink).toBeGreaterThan(0.6);
  await expect(page.locator('[data-screen=title] [data-role=play]')).toHaveText('Start adventure');
  expect((await state(page)).mode).toBe('title');
  // the overworld is drawn behind the menu: a rich, non-blank picture
  await page.waitForTimeout(1500);
  const px = await canvasStats(page);
  expect(px.std).toBeGreaterThan(15);
  expect(px.colors).toBeGreaterThan(80);
  expect(errors).toEqual([]);
});

test('keyboard controls drive the hero', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.keyboard.press('Enter'); // Start adventure is focused
  await expect.poll(async () => (await state(page)).mode).toBe('map');
  await expect(page.locator('[data-screen=map] .mc-name')).toHaveText('Berry Island');
  await page.keyboard.press('Enter'); // enter the world Vooo stands on
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  await skipStory(page); // Grandmother Bramble's opening words (their own test covers them)
  await expect(page.locator('.hud')).toBeVisible();
  const x0 = (await state(page)).player.x;
  await page.keyboard.down('ArrowRight');
  await waitSteps(page, 40);
  await page.keyboard.up('ArrowRight');
  const x1 = (await state(page)).player.x;
  expect(x1).toBeGreaterThan(x0 + 80);
  // jump: the hero leaves the ground
  await page.keyboard.down('Space');
  let maxY = 0;
  const f0 = (await state(page)).frame;
  while ((await state(page)).frame - f0 < 30) maxY = Math.max(maxY, (await state(page)).player.y);
  await page.keyboard.up('Space');
  expect(maxY).toBeGreaterThan(60);
  await waitSteps(page, 60);
  // walking left works too
  await page.keyboard.down('KeyA');
  await waitSteps(page, 30);
  await page.keyboard.up('KeyA');
  expect((await state(page)).player.x).toBeLessThan(x1);
  expect(errors).toEqual([]);
});

test('pause, resume and quit', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page);
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-screen=pause]')).toBeVisible();
  const f0 = (await state(page)).frame;
  await page.waitForTimeout(600);
  expect((await state(page)).frame).toBe(f0); // the sim is frozen while paused
  await page.locator('[data-screen=pause] .btn.primary').click();
  await expect.poll(async () => (await state(page)).mode).toBe('playing');
  await waitSteps(page, 3); // the sim runs again (step-based, robust on slow software rendering)
  expect((await state(page)).frame).toBeGreaterThan(f0);
  // the on-screen pause button works too
  await page.locator('.pause-btn').click();
  await expect(page.locator('[data-screen=pause]')).toBeVisible();
  await page.locator('[data-screen=pause] .btn.ghost').click();
  // leaving a level returns to the world map, standing on that world
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  await expect.poll(async () => (await state(page)).mode).toBe('map');
  expect((await state(page)).map.node).toBe(1);
  // Escape on the map goes back to the title
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-screen=title]')).toBeVisible();
  expect((await state(page)).mode).toBe('title');
  expect(errors).toEqual([]);
});

test('the HUD shows real hearts; running out knocks Vooo out and Try again resumes at the checkpoint', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page);
  // three heart containers, all full
  await expect(page.locator('.hearts .heart')).toHaveCount(3);
  await expect(page.locator('.hearts')).toHaveAttribute('data-hearts', '3');
  // walk Vooo past the first checkpoint lantern
  const cp = await page.evaluate(() => {
    const w = window.__VOOO__!.game.world;
    const c = w.level.checkpoints[0];
    w.s.player.x = c.x + 20;
    w.s.player.y = c.y + 40;
    return c;
  });
  await expect.poll(async () => (await state(page)).checkpoint, { timeout: 30_000 }).toBe(0);
  for (let i = 0; i < 3; i++) {
    const hitAt = await page.evaluate(() => {
      const w = window.__VOOO__!.game.world;
      w.hurt('test', w.s.player.x + 200, { ignoreInvuln: true });
      return w.s.frame;
    });
    await expect.poll(async () => (await state(page)).hearts).toBe(2 - i);
    await expect(page.locator('.hearts')).toHaveAttribute('data-hearts', String(2 - i));
    if (i < 2) {
      await waitSteps(page, 5);
      const st = await state(page);
      expect(st.player.mode).toBe('play');
      expect(st.frame).toBeGreaterThan(hitAt);
    }
  }
  // the knocked-out screen comes after the fall animation (sim time, not wall time)
  await expect(page.locator('[data-screen=gameover]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-screen=gameover] h2')).toHaveText('Knocked out!');
  expect((await state(page)).knockedOut).toBe(true);
  await page.locator('[data-screen=gameover] .btn.primary').click();
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  const st = await state(page);
  expect(st.hearts).toBe(3);
  expect(st.knockedOut).toBe(false);
  expect(st.level).toBe(1);
  expect(Math.abs(st.player.x + 17 - cp.x)).toBeLessThan(3); // back at the lantern, not the level start
  await expect(page.locator('.hearts')).toHaveAttribute('data-hearts', '3');
  expect(errors).toEqual([]);
});

test('typing 999 during play turns Vooo golden: hits cost no hearts', async ({ page }) => {
  await boot(page);
  await playFromMap(page);
  await page.keyboard.type('999');
  await expect(page.locator('.hearts.gold')).toBeVisible();
  await page.evaluate(() => {
    const w = window.__VOOO__!.game.world;
    w.hurt('test', w.s.player.x + 200, { ignoreInvuln: true });
  });
  await waitSteps(page, 3);
  expect((await state(page)).hearts).toBe(3);
});

test('the world map: only Berry Island is open at first, locked worlds refuse, settings persist', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.locator('[data-screen=title] [data-role=play]').click();
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  const st = await state(page);
  expect(st.map.states).toEqual(WORLDS.map((_, i) => (i === 0 ? 'open' : i < LEVEL_COUNT ? 'locked' : 'soon')));
  await expect(page.locator('[data-screen=map] .map-hearts canvas')).toHaveCount(3);
  await expect(page.locator('[data-screen=map] .mc-chips')).toContainText('Heart Container');
  // world 2 is locked: Vooo stays put and says why
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.toast')).toContainText('Clear the worlds before it');
  await page.waitForTimeout(400);
  expect((await state(page)).map.node).toBe(1);
  expect((await state(page)).map.walking).toBe(false);
  // settings from the map toolbar persist across a reload
  await page.locator('[data-screen=map] .btn.tool[aria-label=Settings]').click();
  await page.locator('[data-set=muted]').check();
  await page.locator('[data-set=music]').fill('25');
  await page.locator('[data-screen=settings] .btn.ghost', { hasText: 'Back' }).click();
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => !!window.__VOOO__);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3') ?? '{}'));
  expect(save.muted).toBe(true);
  expect(save.music).toBeCloseTo(0.25, 2);
  expect((await state(page)).audio.muted).toBe(true);
  // M toggles mute from anywhere
  await page.keyboard.press('KeyM');
  await expect.poll(async () => (await state(page)).audio.muted).toBe(false);
  expect(errors).toEqual([]);
});

test('Vooo walks the map path to an opened world, and the map remembers where he stands', async ({ page }) => {
  const errors = watchErrors(page);
  // a save where Berry Island has been cleared
  await page.addInitScript(() => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    const lv = (done: boolean) => ({ done, best: done ? 1234 : 0, coins: 0, time: 0, container: done, seeds: 0 });
    localStorage.setItem('vooo-save-v3', JSON.stringify({ v: 3, levels: [lv(true), ...Array.from({ length: 9 }, () => lv(false))], mapNode: 1 }));
  });
  await page.goto('/');
  await page.waitForFunction(() => !!window.__VOOO__);
  await expect(page.locator('[data-screen=title] [data-role=play]')).toHaveText('Continue');
  await page.locator('[data-screen=title] [data-role=play]').click();
  await expect(page.locator('[data-screen=map]')).toBeVisible();
  await expect(page.locator('[data-screen=map] .mc-chips')).toContainText('Cleared');
  await expect(page.locator('[data-screen=map] .map-hearts canvas')).toHaveCount(4);
  await expect(page.locator('[data-screen=map] [data-role=enter]')).toHaveText('Play again');
  expect((await state(page)).map.states.slice(0, 3)).toEqual(['done', 'open', 'locked']);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await state(page)).map.walking).toBe(true);
  await expect.poll(async () => (await state(page)).map.node, { timeout: 30_000 }).toBe(2);
  await expect.poll(async () => (await state(page)).map.walking, { timeout: 30_000 }).toBe(false);
  await expect(page.locator('[data-screen=map] .mc-name')).toHaveText('Strawblaze Volcano');
  await expect(page.locator('[data-screen=map] [data-role=enter]')).toHaveText('Play');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3')!).mapNode)).toBe(2);
  // after a reload the map opens with Vooo still on the volcano
  await page.reload();
  await page.waitForFunction(() => !!window.__VOOO__);
  await page.locator('[data-screen=title] [data-role=play]').click();
  await expect(page.locator('[data-screen=map] .mc-name')).toHaveText('Strawblaze Volcano');
  // and Play enters world 2 with the Heart Container from Jan: 4 hearts
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  const st = await state(page);
  expect(st.level).toBe(2);
  expect(st.maxHearts).toBe(4);
  expect(errors).toEqual([]);
});

test('the 3D version: padlocked on the title until the adventure is finished, then it opens Berry Island in 3D', async ({ page }) => {
  const errors = watchErrors(page);
  // stand in for the separately built 3D chapter
  await page.context().route('**/berry/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Berry Island 3D</title>' }));
  await boot(page);
  const b3 = page.locator('[data-screen=title] [data-role=play3d]');
  await expect(b3).toBeVisible();
  await expect(b3).toHaveClass(/locked/);
  await expect(b3).toHaveAttribute('aria-disabled', 'true');
  await expect(b3.locator('.u3-lock')).toHaveCount(1);
  // locked, it explains itself and stays put (aria-disabled for screen readers, yet still answers a click)
  await b3.click({ force: true });
  await expect(page.locator('.toast')).toHaveText('Finish all ten worlds to unlock the 3D version!');
  await page.waitForTimeout(600);
  expect((await state(page)).mode).toBe('title');
  expect(page.url()).not.toContain('berry');

  // a save that has finished all ten worlds
  await page.evaluate(() => {
    const lv = () => ({ done: true, best: 1000, coins: 0, time: 0, container: true, seeds: 0 });
    localStorage.setItem('vooo-save-v3', JSON.stringify({ v: 3, levels: Array.from({ length: 10 }, lv), mapNode: 10 }));
  });
  await page.reload();
  await page.waitForFunction(() => !!window.__VOOO__);
  await expect(b3).not.toHaveClass(/locked/);
  await expect(b3).toHaveAttribute('aria-disabled', 'false');
  await expect(b3).toContainText('Play in 3D');
  await expect(b3.locator('.new')).toHaveText('New!');
  // it goes straight to Berry Island, and the visit is remembered
  await b3.click();
  await page.waitForURL(/\/berry\/$/);
  await expect(page).toHaveTitle('Berry Island 3D');
  await page.goto('/');
  await page.waitForFunction(() => !!window.__VOOO__);
  await expect(b3).not.toHaveClass(/locked/);
  await expect(b3.locator('.new')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3')!).seen)).toContain('3d');
  expect(errors).toEqual([]);
});

test('a corrupted save never breaks the game', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => localStorage.setItem('vooo-save-v3', '{"levels":[{"done":"yes","best":-5}],"music":"loud"'));
  await page.goto('/');
  await page.waitForFunction(() => !!window.__VOOO__);
  await expect(page.locator('[data-screen=title]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the camera frames Vooo the same way on a high route as on the ground: never pinned to the top', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  // the Cotton Candy Caverns are played a long way up (y ~ 1600-2600)
  await page.evaluate(() => (window.__VOOO__!.game as any).startLevel(6, { instant: true }));
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  const where = () =>
    page.evaluate(() => {
      const g = window.__VOOO__!.game as any;
      const p = g.world.s.player;
      const r = g.renderer;
      // Vooo's feet, as a fraction of the screen from the top
      return (r.cam.y + r.viewH / 2 - p.y) / r.viewH;
    });
  for (const i of [0, 1, 2]) {
    await page.evaluate((i) => {
      const g = window.__VOOO__!.game as any;
      const c = g.world.level.checkpoints[i];
      const p = g.world.s.player;
      p.x = c.x;
      p.y = c.y + 4;
      p.vx = p.vy = 0;
      g.renderer.snapCamera();
    }, i);
    await page.waitForTimeout(300);
    const f = await where();
    expect(f, `checkpoint ${i}: feet at ${f.toFixed(2)} of the screen`).toBeGreaterThan(0.5);
    expect(f).toBeLessThan(0.85);
  }
  expect(errors).toEqual([]);
});

test('replaying levels does not leak GPU memory: textures and geometries stay level', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const load = (l: number) =>
    page.evaluate(async (l) => {
      const g = window.__VOOO__!.game as any;
      g.startLevel(l, { instant: true });
      await new Promise((r) => setTimeout(r, 1200));
      const m = g.renderer.gl.info.memory;
      return [m.textures, m.geometries] as [number, number];
    }, l);
  // warm up both levels once (the shared sprite cache fills on first sight), then go back and forth
  await load(1);
  await load(2);
  const base = await load(1);
  for (let i = 0; i < 3; i++) await load(2);
  const after = await load(1);
  expect(after[0], 'textures after three more level loads').toBeLessThanOrEqual(base[0]);
  expect(after[1], 'geometries after three more level loads').toBeLessThanOrEqual(base[1]);
  expect(errors).toEqual([]);
});

test('a reload mid-level brings Vooo back at the last lantern with his progress; Restart level starts over', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page);
  // pick up the first gem by hand, then walk into the first lantern
  const lantern = await page.evaluate(() => {
    const w = window.__VOOO__!.game.world;
    w.s.coinsTaken[0] = true;
    const c = w.level.checkpoints[0];
    const p = w.s.player;
    p.x = c.x - 120;
    p.y = c.y + 4;
    p.vx = p.vy = 0;
    return c.x;
  });
  await page.keyboard.down('ArrowRight');
  await expect.poll(() => page.evaluate(() => window.__VOOO__!.game.world.s.checkpoint.index), { timeout: 10_000 }).toBe(0);
  await page.keyboard.up('ArrowRight');
  await expect.poll(() => page.evaluate(() => !!localStorage.getItem('vooo-resume-v1'))).toBe(true);

  await page.reload();
  await page.waitForFunction(() => !!window.__VOOO__);
  await playFromMap(page);
  await expect(page.locator('.toast')).toContainText('Back at your last lantern');
  const back = await page.evaluate(() => {
    const s = window.__VOOO__!.game.world.s;
    return { x: s.player.x, gem: s.coinsTaken[0], cp: s.checkpoint.index };
  });
  expect(Math.abs(back.x - lantern)).toBeLessThan(80);
  expect(back.gem).toBe(true);
  expect(back.cp).toBe(0);

  // Restart level means a clean start, and the resume point is gone
  await page.keyboard.press('Escape');
  await page.locator('[data-screen=pause] .btn', { hasText: 'Restart level' }).click();
  // (a restart rebuilds the whole level: under a loaded software renderer that takes as long as
  // entering from the map, so it gets the same 30 s budget)
  await expect.poll(() => page.evaluate(() => window.__VOOO__!.game.world.s.coinsTaken[0]), { timeout: 30_000 }).toBe(false);
  const fresh = await page.evaluate(() => window.__VOOO__!.game.world.s.player.x);
  expect(fresh).toBeLessThan(lantern - 200);
  expect(await page.evaluate(() => localStorage.getItem('vooo-resume-v1'))).toBeNull();
  expect(errors).toEqual([]);
});

test('dynamic resolution: on a device that cannot keep up, the render buffer shrinks until it can', async ({ page }) => {
  // the test browser draws in software (SwiftShader), far slower than any phone GPU: a slow device
  const errors = watchErrors(page);
  await boot(page);
  await page.evaluate(() => (window.__VOOO__!.game as any).startLevel(6, { instant: true }));
  const buf = () => page.evaluate(() => (window.__VOOO__!.game as any).renderer.gl.domElement.width as number);
  const full = await buf();
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).renderer.resScale), { timeout: 30_000 }).toBeLessThan(1);
  expect(await buf()).toBeLessThan(full);
  // a new level starts sharp again
  await page.evaluate(() => (window.__VOOO__!.game as any).startLevel(1, { instant: true }));
  expect(await page.evaluate(() => (window.__VOOO__!.game as any).renderer.resScale)).toBe(1);
  expect(errors).toEqual([]);
});

test('Vooo is animated and the world answers with effects: breathing, run cycle, squash and stretch, dust, stomp burst', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page);
  await page.waitForTimeout(1000);
  // Drive the sim and the real animation and effects code at a fixed 60 Hz, sampling every step.
  // (The test browser draws in software at a few frames a second, too sparse to sample the rig.)
  type Inp = { right?: boolean; jump?: boolean };
  const drive = (plan: [number, Inp][]) =>
    page.evaluate((plan) => {
      const g = window.__VOOO__!.game as any;
      const r = g.renderer;
      const w = g.world;
      const hero = r.actors.hero;
      const out: Record<string, number[]> = { torso: [], legF: [], armF: [], sy: [], x: [], parts: [] };
      let t = r.time;
      for (const [frames, inp] of plan)
        for (let i = 0; i < frames; i++) {
          w.step({ left: false, right: !!inp.right, jump: !!inp.jump, down: false, fire: false });
          g.handleEvents(w.events);
          t += 1 / 60;
          r.actors.update(w, r.interp, 1 / 60, t, r.fx);
          r.fx.update(1 / 60);
          out.torso.push(hero.torso.scale.y);
          out.legF.push(hero.ang.legF);
          out.armF.push(hero.ang.armF);
          out.sy.push(Math.abs(hero.root.scale.y / hero.root.scale.x));
          out.x.push(w.s.player.x);
          out.parts.push(r.fx.soft.mesh.geometry.instanceCount + r.fx.glow.mesh.geometry.instanceCount);
        }
      return out;
    }, plan);
  const range = (a: number[]) => Math.max(...a) - Math.min(...a);

  // standing still, Vooo breathes
  const idle = await drive([[180, {}]]);
  expect(range(idle.torso), 'breathing').toBeGreaterThan(0.03);
  expect(range(idle.x), 'standing still').toBeLessThan(2);

  // running: the legs and arms swing through a real stride, Vooo moves, dust is kicked up
  const run = await drive([[150, { right: true }]]);
  expect(range(run.legF), 'run cycle stride (radians)').toBeGreaterThan(0.8);
  expect(range(run.armF), 'arm swing').toBeGreaterThan(0.6);
  expect(run.x[run.x.length - 1] - run.x[0]).toBeGreaterThan(200);
  expect(Math.max(...run.parts), 'dust while running').toBeGreaterThan(0);

  // a jump: stretched on the way up, squashed on landing
  const settle = await drive([[60, {}]]);
  const rest = settle.sy[settle.sy.length - 1];
  const jump = await drive([[14, { jump: true }], [120, {}]]);
  expect(Math.max(...jump.sy) / rest, 'stretch in the air').toBeGreaterThan(1.03);
  expect(Math.min(...jump.sy) / rest, 'squash on landing').toBeLessThan(0.97);

  // a stomp: a burst of particles, score and combo popups, and a camera shake
  const burst = await page.evaluate(() => {
    const g = window.__VOOO__!.game as any;
    const w = g.world;
    const fx = g.renderer.fx;
    const count = () => fx.soft.mesh.geometry.instanceCount + fx.glow.mesh.geometry.instanceCount;
    fx.update(1 / 60);
    const before = count();
    w.emit({ t: 'stomp', x: w.s.player.x + 40, y: w.s.player.y + 20, kind: 'strawberry', combo: 2, score: 200 });
    g.handleEvents(w.events);
    w.events.length = 0;
    fx.update(1 / 60);
    return { before, after: count(), popups: fx.popups.length, shake: fx.shake };
  });
  expect(burst.after, 'stomp particles').toBeGreaterThan(burst.before + 10);
  expect(burst.popups, 'score and combo popups').toBeGreaterThanOrEqual(2);
  expect(burst.shake, 'camera shake').toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('?fps shows a live frame-rate readout for checking real devices; without it, nothing is shown', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await expect(page.locator('.fps-meter')).toHaveCount(0);
  await page.goto('/?fps');
  await page.waitForFunction(() => !!window.__VOOO__);
  await page.evaluate(() => (window.__VOOO__!.game as any).startLevel(1, { instant: true }));
  const meter = page.locator('.fps-meter');
  await expect(meter).toHaveText(/^\d+ fps · worst \d+ ms · res \d+% \(\d+x\d+\) · .+/, { timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('the loader is the melodica filling with colour, key by key, until the title is ready', async ({ page }) => {
  const errors = watchErrors(page);
  await stubOverlook(page);
  // a 3D scene that takes a few seconds to draw (this route, registered last, answers first)
  await page.context().route('**/graphics/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: `<!doctype html><script>setTimeout(() => parent.postMessage({ vooo: 'scene-ready' }, '*'), 4000)</script>` }),
  );
  await page.goto('/', { waitUntil: 'commit' });
  const boot = page.locator('#boot');
  await expect(boot).toHaveAttribute('role', 'progressbar');
  await expect(boot.locator('svg')).toHaveCount(1);
  // how far the colour reaches across the instrument, and how many keys it has lit
  const reach = () => page.locator('#boot-reach').evaluate((r) => Number(r.getAttribute('width')));
  await page.waitForFunction(() => !!window.__VOOO__);
  const r1 = await reach();
  await page.waitForTimeout(1200);
  const r2 = await reach();
  expect(r2, 'the colour keeps filling while the scene loads').toBeGreaterThan(r1);
  expect(await boot.locator('.k.on').count(), 'keys light as the colour passes').toBeGreaterThan(3);
  expect(Number(await boot.getAttribute('aria-valuenow'))).toBeGreaterThan(30);
  // the title's logo and menu wait underneath
  await expect(page.locator('[data-screen=title] [data-role=play]')).toBeHidden();
  // the scene is ready: the melodica fills to the last key and the loader gives way to the title
  await expect(boot).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('[data-screen=title] [data-role=play]')).toBeVisible();
  await page.locator('[data-screen=title] [data-role=play]').click();
  await expect.poll(async () => (await state(page)).mode).toBe('map');
  expect(errors).toEqual([]);
});

test('the title shows the 3D overlook from Berry Island, full screen, behind the menu', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const f = await page.evaluate(() => {
    const el = document.querySelector<HTMLIFrameElement>('.title .scene')!;
    const r = el.getBoundingClientRect();
    return { src: el.getAttribute('src') ?? el.src, w: r.width, h: r.height, cssW: innerWidth, cssH: innerHeight, clicks: getComputedStyle(el).pointerEvents };
  });
  expect(f.src).toContain('graphics/?view=lake&embed');
  expect(f.w).toBe(f.cssW);
  expect(f.h).toBe(f.cssH);
  expect(f.clicks, 'the menu stays clickable').toBe('none');
  // the 2D painting waits as the fallback for browsers without WebGL 2
  expect(await page.locator('.title .vista').isHidden()).toBe(true);
  expect(errors).toEqual([]);
});

test('the epilogue is a living painting: it moves while shown and stops when left', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const sample = (sel: string) =>
    page.evaluate((sel) => {
      const c = document.querySelector<HTMLCanvasElement>(sel)!;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let h = 0;
      for (let i = 0; i < d.length; i += 4 * 211) h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) >>> 0;
      return h;
    }, sel);
  // the epilogue paints and moves too
  await page.evaluate(() => (window.__VOOO__!.game as any).ui.showEnding(['The rift is closed.'], 'Thank you for playing'));
  // the epilogue announces the 3D version, unlocked by finishing the adventure
  await expect(page.locator('[data-screen=ending] .unlock3d')).toContainText('You finished the 2D adventure!');
  await expect(page.locator('[data-screen=ending] .unlock3d [data-role=play3d]')).toHaveText('Play in 3D');
  await page.waitForTimeout(400);
  const e1 = await sample('.ending-canvas');
  await page.waitForTimeout(700);
  const e2 = await sample('.ending-canvas');
  expect(e1, 'the epilogue moves').not.toBe(e2);
  expect(errors).toEqual([]);
});

test('performance budget on every level: CPU frame cost, draw calls, triangles and textures leave a desktop GPU ample headroom for 60 fps @timing', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page);
  await boot(page);
  const rows: string[] = [];
  for (let level = 1; level <= 10; level++) {
    await page.evaluate((l) => (window.__VOOO__!.game as any).startLevel(l, { instant: true }), level);
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => {
      const g = window.__VOOO__!.game as any;
      const rd = g.renderer;
      const w = g.world;
      // one real frame for the GPU-side counts
      rd.render(w, 1 / 60, false);
      const st = rd.stats();
      // then the CPU side of a frame: simulation, events, animation, effects, scene updates; only
      // the GPU submission itself is stubbed (it is what the dynamic resolution scales)
      const real = rd.composer.render;
      rd.composer.render = () => {};
      const times: number[] = [];
      for (let i = 0; i < 120; i++) {
        const t0 = performance.now();
        w.step({ left: false, right: i % 40 < 30, jump: i % 50 === 0, down: false, fire: false });
        g.handleEvents(w.events);
        rd.render(w, 1 / 60, false);
        times.push(performance.now() - t0);
      }
      rd.composer.render = real;
      times.sort((a, b) => a - b);
      return { ...st, median: times[60], p95: times[114] };
    });
    rows.push(`L${level}: cpu median ${r.median.toFixed(2)} ms, p95 ${r.p95.toFixed(2)} ms, ${r.draws} draws, ${r.tris} tris, ${r.textures} textures`);
    expect(r.median, `level ${level} CPU frame (ms)`).toBeLessThan(6);
    expect(r.p95, `level ${level} CPU frame p95 (ms)`).toBeLessThan(12);
    expect(r.draws, `level ${level} draw calls`).toBeLessThan(150);
    expect(r.tris, `level ${level} triangles`).toBeLessThan(400_000);
    expect(r.textures, `level ${level} textures`).toBeLessThan(400);
  }
  console.log(rows.join('\n'));
  expect(errors).toEqual([]);
});

test('the story: Grandmother Bramble and Pip open the adventure; the world holds still while they speak; the scene plays once', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page, false, { story: true });
  const panel = page.locator('.dialogue');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.d-name')).toHaveText('Grandmother Bramble');
  // the line types out; the world does not move while she speaks
  const f0 = (await state(page)).frame;
  await page.waitForTimeout(600);
  expect((await state(page)).frame).toBe(f0);
  await expect(panel.locator('.d-text')).toContainText('Wake up');
  // the portrait is painted, not blank
  const ink = await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('.d-portrait')!;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++;
    return n / (d.length / 4);
  });
  expect(ink).toBeGreaterThan(0.6);
  // Enter finishes the line, then moves on, through to Pip
  const names: string[] = [];
  for (let i = 0; i < 30 && (await state(page)).talking; i++) {
    names.push((await panel.locator('.d-name').textContent()) ?? '');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
  }
  expect(names).toContain('Pip');
  expect((await state(page)).talking).toBe(false);
  // play resumes
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await state(page)).frame).toBeGreaterThan(f0 + 30);
  await page.keyboard.up('ArrowRight');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vooo-save-v3')!).seen)).toContain('1:intro');
  // a second visit goes straight into play
  await page.evaluate(() => {
    localStorage.removeItem('vooo-resume-v1');
    (window.__VOOO__!.game as any).toTitle();
  });
  await page.locator('[data-screen=title] [data-role=play]').click();
  await page.locator('[data-screen=map] [data-role=enter]').click();
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  await page.waitForTimeout(300);
  expect((await state(page)).talking).toBe(false);
  expect(errors).toEqual([]);
});

test('a guardian speaks before the fight and remembers after it', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const lines = await page.evaluate(async () => {
    const g = window.__VOOO__!.game as any;
    g.startLevel(1, { instant: true });
    g.storyOn = true; // as in real play
    const out: string[] = [];
    g.handleEvents([{ t: 'bossWake' }]);
    out.push(document.querySelector('.dialogue .d-name')!.textContent!);
    g.dialogue.skip();
    g.handleEvents([{ t: 'bossDefeat', x: 0, y: 0 }]);
    out.push(document.querySelector('.dialogue .d-name')!.textContent!, String(g.talking));
    g.dialogue.skip();
    return out;
  });
  expect(lines).toEqual(['Jan', 'Jan', 'true']);
  expect(errors).toEqual([]);
});

test('Pip flies with Vooo, and glows brighter and leans toward a Star Seed that is near', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const r = await page.evaluate(() => {
    const g = window.__VOOO__!.game as any;
    g.startLevel(1, { instant: true });
    const w = g.world;
    const step = (n: number) => {
      for (let i = 0; i < n; i++) {
        w.step({ left: false, right: false, jump: false, down: false });
        g.renderer.actors.update(w, g.renderer.interp, 1 / 60, i / 60, g.renderer.fx);
      }
    };
    step(120);
    const p = w.s.player;
    const home = { ...g.renderer.actors.pip.state, px: p.x };
    // stand near the first Star Seed
    const sd = w.level.starSeeds[0];
    p.x = sd.x - 380;
    p.y = Math.max(...w.level.colliders.filter((c: any) => p.x >= c.x && p.x <= c.x + c.w && c.y + c.h <= sd.y).map((c: any) => c.y + c.h));
    step(180);
    const called = g.renderer.actors.pip.state;
    return { home, called, seedX: sd.x, playerX: p.x };
  });
  // at home Pip stays by Vooo's shoulder, calm
  expect(Math.abs(r.home.x - r.home.px)).toBeLessThan(120);
  expect(r.home.call).toBeLessThan(0.05);
  // near a secret he lights up and drifts toward it
  expect(r.called.call).toBeGreaterThan(0.3);
  expect(r.called.x).toBeGreaterThan(r.playerX + 40);
  expect(errors).toEqual([]);
});

test('the third Star Seed of a level grows an extra heart, kept for the next level', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const r = await page.evaluate(() => {
    const g = window.__VOOO__!.game as any;
    // two found on an earlier run
    g.save.levels[0].seeds = 0b011;
    g.startLevel(1, { instant: true });
    const w = g.world;
    const before = w.s.maxHearts;
    const sd = w.level.starSeeds[2];
    const p = w.s.player;
    p.x = sd.x - p.w / 2;
    p.y = sd.y - p.h / 2;
    p.vx = p.vy = 0;
    w.step({ left: false, right: false, jump: false, down: false });
    g.handleEvents(w.events);
    return { before, after: w.s.maxHearts, hearts: w.s.hearts, seeds: g.save.levels[0].seeds };
  });
  expect(r.seeds).toBe(0b111);
  expect(r.after).toBe(r.before + 1);
  expect(r.hearts).toBe(r.after);
  await expect(page.locator('.hearts .heart')).toHaveCount(r.after);
  expect(errors).toEqual([]);
});

test('the Acorn Shield: found in Berry Island, held up with Down a pea bounces off it and pops the pod', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  const r = await page.evaluate(() => {
    const g = window.__VOOO__!.game as any;
    g.startLevel(1, { instant: true });
    const w = g.world;
    const chest = w.level.chests.find((c: { item: string | null }) => c.item === 'shield');
    w.s.abilities.shield = true;
    const pod = w.s.enemies.filter((e: any) => e.kind === 'pod').sort((a: any, b: any) => a.y - b.y)[0];
    const p = w.s.player;
    p.x = pod.x - 260;
    p.y = pod.y + 2;
    p.facing = 1;
    let blocked = 0;
    const h0 = w.s.hearts;
    for (let i = 0; i < 60 * 8 && pod.alive; i++) {
      w.step({ left: false, right: false, jump: false, down: true });
      g.handleEvents(w.events);
      blocked += w.events.filter((e: any) => e.t === 'block').length;
    }
    return { chest: !!chest, blocked, popped: !pod.alive, lost: h0 - w.s.hearts };
  });
  expect(r.chest).toBe(true);
  expect(r.blocked).toBeGreaterThan(0);
  expect(r.popped).toBe(true);
  expect(r.lost).toBe(0);
  // holding the real Down key raises it
  await page.keyboard.down('ArrowDown');
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).world.s.player.guard)).toBe(true);
  await page.keyboard.up('ArrowDown');
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).world.s.player.guard)).toBe(false);
  expect(errors).toEqual([]);
});

test('the Thorn Sword: Action swings it at a briar cage, the tangle is cut, and Pip speaks once the item is found', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page);
  // find the sword: the royal chest at the start of level 4 (story on, so Pip's line plays)
  await page.evaluate(() => {
    const g = window.__VOOO__!.game as any;
    g.storyOn = true;
    g.save.seen = g.save.seen.filter((k: string) => !k.startsWith('item:'));
    g.startLevel(4, { instant: true });
    g.storyOn = true;
    const w = g.world;
    const c = w.level.chests.find((c: any) => c.item === 'sword');
    const p = w.s.player;
    p.x = c.x + 10;
    p.y = c.y + 2;
  });
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).world.s.abilities.sword), { timeout: 15000 }).toBe(true);
  // (the item fanfare is 3.6 s of game time; cut it short on this slow software renderer)
  await page.evaluate(() => {
    const w = (window.__VOOO__!.game as any).world;
    if (w.s.cutscene) w.s.cutscene.timer = 0.05;
  });
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).talking), { timeout: 15000 }).toBe(true);
  await expect(page.locator('.dialogue')).toContainText('Thorn Sword');
  await page.locator('.dialogue .d-skip').click();
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).talking)).toBe(false);
  // stand beside the first briar cage and press the real Action key
  await page.evaluate(() => {
    const g = window.__VOOO__!.game as any;
    const w = g.world;
    const t = w.level.tangles[0];
    const p = w.s.player;
    p.x = t.x - 70;
    p.y = t.y + 4;
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
  });
  await page.waitForTimeout(300);
  await page.keyboard.press('x');
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).world.s.tanglesCut[0]), { timeout: 5000 }).toBe(true);
  expect(errors).toEqual([]);
});

test('temple puzzles with the real keys: an ember burns the cave webs, the stone is pushed onto its plate, and the round hen is grabbed', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await playFromMap(page);
  const place = (id: number, where: string) =>
    page.evaluate(
      ([id, where]) => {
        const g = window.__VOOO__!.game as any;
        g.storyOn = false;
        g.startLevel(id, { instant: true });
        const w = g.world;
        w.s.enemies.length = 0;
        const L = w.level;
        const p = w.s.player;
        const spot = where === 'brazier' ? L.braziers[0] : where === 'stone' ? { x: L.stones[0].x - 40, y: L.stones[0].y } : L.hens[0];
        p.x = spot.x - p.w / 2;
        p.y = spot.y + 2;
        p.vx = 0;
        p.vy = 0;
      },
      [id, where] as const,
    );
  const sim = (f: string) => page.evaluate((f) => new Function('w', `return ${f}`)((window.__VOOO__!.game as any).world), f);

  // Berry Island: light the ember at the brazier and walk into the cave mouth
  await place(1, 'brazier');
  await expect.poll(() => sim('w.s.ember > 0'), { timeout: 5000 }).toBe(true);
  await page.keyboard.down('ArrowRight');
  await expect.poll(() => sim('w.s.websBurnt[0] >= 0'), { timeout: 10000 }).toBe(true);
  await page.keyboard.up('ArrowRight');

  // Strawblaze Volcano: push the stone along its groove onto the heavy plate
  await place(2, 'stone');
  await page.waitForTimeout(300);
  await page.keyboard.down('ArrowRight');
  // (real keys in real time: a busy machine draws few frames, so allow for a slow sim)
  await expect.poll(() => sim('w.s.switchesOn[w.level.switches.findIndex((s) => s.heavy)]'), { timeout: 90_000 }).toBe(true);
  await page.keyboard.up('ArrowRight');

  // Marshmallow Mountains: walk into the round hen and she is held up over Vooo's head
  await place(7, 'hen');
  await expect.poll(() => sim('w.s.hens[0].held'), { timeout: 5000 }).toBe(true);
  expect(errors).toEqual([]);
});

test('once opened, the game reloads and plays with no network at all', async ({ page, context }) => {
  const errors = watchErrors(page);
  await boot(page);
  // the service worker has kept every file
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active, null, { timeout: 30_000 });
  await page.reload();
  await expect.poll(async () => (await page.evaluate(() => caches.keys())).length, { timeout: 30_000 }).toBeGreaterThan(0);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('[data-screen=title]')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => (window.__VOOO__!.game as any).startLevel(1, { instant: true }));
  await expect.poll(async () => (await state(page)).mode, { timeout: 30_000 }).toBe('playing');
  await waitSteps(page, 30);
  await context.setOffline(false);
  expect(errors).toEqual([]);
});

test('a treasure chest: walking up to it pops up an Open prompt, and Action (X) opens it', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page);
  await page.evaluate(() => {
    const g = window.__VOOO__!.game as any;
    g.startLevel(1, { instant: true });
    const w = g.world;
    w.s.enemies.length = 0;
    const i = w.level.chests.findIndex((c: any) => !!c.item);
    const def = w.level.chests[i];
    w.s.player.x = def.x - 80;
    w.s.player.y = def.y;
    (window as any).__chest = i;
  });
  await skipStory(page);
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).renderer.level.chestPrompts()[(window as any).__chest]), { timeout: 15_000 }).toBe(1);
  await waitSteps(page, 120); // (the camera catches up with the moved Vooo)
  await page.screenshot({ path: 'test-results/chest-prompt.png' });
  await page.keyboard.down('KeyX');
  await waitSteps(page, 3);
  await page.keyboard.up('KeyX');
  await expect.poll(() => page.evaluate(() => (window.__VOOO__!.game as any).world.s.chests[(window as any).__chest].opened)).toBe(true);
  expect(errors).toEqual([]);
});
