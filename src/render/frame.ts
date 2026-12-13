/** Vertical framing for a guardian fight: keep the guardian in shot as well as Vooo. */

export interface Span {
  y: number;
  h: number;
}

/** Share of the view kept clear at the top (hearts, score) and the bottom (the guardian's name and health bar). */
export const FRAME_TOP = 0.15;
export const FRAME_BOTTOM = 0.16;

/**
 * Move a camera centre `y` (world units, y up) the least distance that brings both Vooo and the
 * guardian inside a view `viewH` tall, clear of the HUD. When both cannot fit, the camera sits
 * between them as far as it can while Vooo stays in shot, so the guardian is as close to the
 * edge of the screen as it can be.
 */
export function frameBoth(y: number, viewH: number, player: Span, boss: Span | null): number {
  if (!boss) return y;
  const hh = viewH / 2;
  const top = FRAME_TOP * viewH;
  const bottom = FRAME_BOTTOM * viewH;
  const lo = Math.min(player.y, boss.y);
  const hi = Math.max(player.y + player.h, boss.y + boss.h);
  if (hi - lo <= viewH - top - bottom) return Math.min(lo + hh - bottom, Math.max(hi - hh + top, y));
  // too far apart: lean toward the guardian, Vooo held inside the view
  const pMin = player.y + player.h - hh + top;
  const pMax = player.y + hh - bottom;
  return Math.min(pMax, Math.max(pMin, (lo + hi) / 2));
}
