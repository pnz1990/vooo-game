import { describe, expect, test } from 'vitest';
import { RES_STEPS, ResolutionGovernor } from '../../src/render/resolution';

/** Feed `seconds` of frames at a steady frame time; returns how many times the scale changed. */
function feed(g: ResolutionGovernor, ms: number, seconds: number): number {
  let changes = 0;
  for (let t = 0; t < seconds * 1000; t += ms) if (g.sample(ms)) changes++;
  return changes;
}

describe('dynamic resolution', () => {
  test('a device holding 60 fps keeps full resolution', () => {
    const g = new ResolutionGovernor();
    expect(feed(g, 16.7, 30)).toBe(0);
    expect(g.scale).toBe(1);
  });

  test('a slow device steps down until it is smooth, and stays there', () => {
    const g = new ResolutionGovernor();
    // 30 fps: one step per second
    feed(g, 33, 1.05);
    expect(g.scale).toBe(RES_STEPS[1]);
    // far too slow (8 fps): two steps at once, then down to the floor, never below it
    feed(g, 120, 10);
    expect(g.scale).toBe(RES_STEPS[RES_STEPS.length - 1]);
  });

  test('with headroom it climbs back, but never to a step that failed: no oscillation', () => {
    const g = new ResolutionGovernor();
    feed(g, 30, 1.05); // step 0 fails -> step 1
    feed(g, 30, 1.05); // step 1 fails -> step 2
    expect(g.scale).toBe(RES_STEPS[2]);
    feed(g, 16.7, 10); // smooth again: may return to step 2's best allowed = step 2 (step 1 failed)
    expect(g.scale).toBe(RES_STEPS[2]);
    // a hitch (tab switch, level load) is ignored
    expect(g.sample(900)).toBe(false);
  });

  test('a short heavy moment costs one step, which comes back once it passes... unless it failed there', () => {
    const g = new ResolutionGovernor();
    feed(g, 40, 1.05);
    expect(g.scale).toBe(RES_STEPS[1]);
    feed(g, 16.7, 20);
    // step 0 failed, so step 1 is the best for this level
    expect(g.scale).toBe(RES_STEPS[1]);
    g.reset();
    expect(g.scale).toBe(1);
  });

  test('after dropping two steps for a very slow patch, it climbs back one step to the best untried', () => {
    const g = new ResolutionGovernor();
    feed(g, 80, 1.05); // step 0 failed badly -> step 2
    expect(g.scale).toBe(RES_STEPS[2]);
    feed(g, 16.7, 5); // headroom: step 1 was never tried, so it climbs there
    expect(g.scale).toBe(RES_STEPS[1]);
    feed(g, 16.7, 20);
    expect(g.scale).toBe(RES_STEPS[1]);
  });
});
