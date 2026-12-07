import type { MoverDef, SlicerDef } from './types';

/** Position (left, bottom) of a moving platform at time t. Pure function of time, so it is deterministic. */
export function moverPosition(def: MoverDef, t: number): { x: number; y: number } {
  if (def.swing) {
    const s = def.swing;
    const angle = s.range * Math.sin(s.speed * t + s.phase);
    const cx = s.px + Math.sin(angle) * s.length;
    const top = s.py - Math.cos(angle) * s.length;
    return { x: cx - def.w / 2, y: top - def.h };
  }
  if (def.path) {
    const p = def.path;
    let u = (t / p.period + p.phase) % 1;
    if (u < 0) u += 1;
    const k = u < 0.5 ? u * 2 : 2 - u * 2;
    const e = (1 - Math.cos(Math.PI * k)) / 2;
    return { x: p.ax + (p.bx - p.ax) * e - def.w / 2, y: p.ay + (p.by - p.ay) * e - def.h };
  }
  return { x: 0, y: 0 };
}

/** Swing angle, used by the renderer to draw the chain. */
export function moverAngle(def: MoverDef, t: number): number {
  if (!def.swing) return 0;
  return def.swing.range * Math.sin(def.swing.speed * t + def.swing.phase);
}

export type SlicerPhase = 'off' | 'warn' | 'on';

export const SLICER_WARN = 0.6;

export function slicerPhase(def: SlicerDef, t: number): { phase: SlicerPhase; u: number } {
  const cycle = def.onTime + def.offTime;
  let c = (t + def.phase) % cycle;
  if (c < 0) c += cycle;
  if (c < def.onTime) return { phase: 'on', u: c / def.onTime };
  const off = c - def.onTime;
  if (off > def.offTime - SLICER_WARN) return { phase: 'warn', u: (off - (def.offTime - SLICER_WARN)) / SLICER_WARN };
  return { phase: 'off', u: off / def.offTime };
}
