// Dynamic resolution: the render resolution follows what the device can actually draw. The game
// is fill-bound (measured: halving the pixel ratio makes a frame ~3.7x cheaper), so when frames
// run long the internal resolution steps down until the game is smooth again, and climbs back when
// there is room. A strong phone keeps full sharpness; a weak one stays playable.

/** Multipliers on the screen's pixel ratio, best first. */
export const RES_STEPS = [1, 0.85, 0.7, 0.6, 0.5] as const;

export class ResolutionGovernor {
  private step = 0;
  /** Best step allowed: a step that could not hold the frame rate is not tried again this level. */
  private ceiling = 0;
  private sum = 0;
  private n = 0;
  private elapsed = 0;
  private goodSeconds = 0;

  get scale(): number {
    return RES_STEPS[this.step];
  }

  /** A new level: start sharp again, and forget what failed before. */
  reset(): void {
    this.step = this.ceiling = 0;
    this.sum = this.n = this.elapsed = this.goodSeconds = 0;
  }

  /** Feed one frame's duration (ms). Returns true when the scale changed. Decides once a second. */
  sample(ms: number): boolean {
    // a hitch from a tab switch or a level load says nothing about steady drawing cost
    if (!(ms > 0) || ms > 250) return false;
    this.sum += ms;
    this.n++;
    this.elapsed += ms;
    if (this.elapsed < 1000) return false;
    const avg = this.sum / this.n;
    this.sum = this.n = this.elapsed = 0;
    const last = RES_STEPS.length - 1;
    if (avg > 22 && this.step < last) {
      // below ~45 fps: step down (two steps when it is far too slow)
      const failed = this.step;
      this.step = Math.min(last, this.step + (avg > 50 ? 2 : 1));
      // the step that failed is off limits; the one just below it may be tried again later
      this.ceiling = Math.max(this.ceiling, failed + 1);
      this.goodSeconds = 0;
      return true;
    }
    if (avg < 17.5) {
      // holding 60 fps: after four steady seconds, try one step sharper (never above the ceiling)
      if (++this.goodSeconds >= 4 && this.step > this.ceiling) {
        this.step--;
        this.goodSeconds = 0;
        return true;
      }
    } else this.goodSeconds = 0;
    return false;
  }
}
