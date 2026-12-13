import { describe, expect, it } from 'vitest';
import { FRAME_BOTTOM, FRAME_TOP, frameBoth } from '../../src/render/frame';

// the play view is 540 world units tall at 1280x720
const VIEW = 540;
const inView = (y: number, s: { y: number; h: number }) =>
  s.y >= y - VIEW / 2 + FRAME_BOTTOM * VIEW - 1e-6 && s.y + s.h <= y + VIEW / 2 - FRAME_TOP * VIEW + 1e-6;

describe('guardian fight framing', () => {
  it('brings a guardian below a swimming Vooo into shot, with Vooo still in it', () => {
    const vooo = { y: 420, h: 60 };
    const shark = { y: 191, h: 88 };
    // followed the usual way (95 above his feet), the shark is off the bottom of the screen
    expect(inView(vooo.y + 95, shark)).toBe(false);
    const y = frameBoth(vooo.y + 95, VIEW, vooo, shark);
    expect(inView(y, shark)).toBe(true);
    expect(inView(y, vooo)).toBe(true);
  });

  it('does not move a camera that already shows both', () => {
    expect(frameBoth(300, VIEW, { y: 200, h: 60 }, { y: 150, h: 100 })).toBe(300);
  });

  it('leans toward a guardian too far away to share the screen, never losing Vooo', () => {
    const vooo = { y: 900, h: 60 };
    const far = { y: 100, h: 100 };
    const y = frameBoth(995, VIEW, vooo, far);
    expect(y).toBeLessThan(995);
    expect(inView(y, vooo)).toBe(true);
  });

  it('leaves the camera alone with no guardian awake', () => {
    expect(frameBoth(500, VIEW, { y: 0, h: 60 }, null)).toBe(500);
  });
});
