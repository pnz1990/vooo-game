// Strawblaze Volcano decor after the level 2 concept painting: a dark basalt mine. Clusters of black
// obsidian crystals catching the lava light, timber mine headframes with a pulley, rope and bucket,
// and dry thorn shrubs with glowing ember tips. Lit from the lava below and a smoky sky above.
// Canvases keep a margin on every side but the bottom, so nothing is clipped.
import { makeRng } from '../../sim/rng';
import { paintWorld, type Ctx } from '../paint';
import type { DecorArt } from './decor';

const TIMBER = { lit: '#9a7a52', base: '#6a5034', dark: '#3a2a1c', line: 'rgba(24,14,8,0.9)' };

function grad(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

/** One obsidian prism: a long hexagonal crystal with a pointed tip, standing at (x, y) leaning by a. */
function prism(ctx: Ctx, x: number, y: number, len: number, wid: number, a: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const tip = -len;
  const shoulder = -len + wid * 1.1;
  const body = new Path2D();
  body.moveTo(-wid, 0);
  body.lineTo(-wid, shoulder);
  body.lineTo(0, tip);
  body.lineTo(wid, shoulder);
  body.lineTo(wid, 0);
  body.closePath();
  // three faces: a lit left face, a dark middle, an ember-lit right edge from the lava below
  ctx.fillStyle = '#1a1620';
  ctx.fill(body);
  const left = new Path2D();
  left.moveTo(-wid, 0);
  left.lineTo(-wid, shoulder);
  left.lineTo(0, tip);
  left.lineTo(-wid * 0.25, shoulder + 2);
  left.lineTo(-wid * 0.25, 0);
  left.closePath();
  ctx.fillStyle = grad(ctx, 0, tip, 0, 0, [
    [0, '#8a7aa0'],
    [0.5, '#4a4058'],
    [1, '#2a2432'],
  ]);
  ctx.fill(left);
  const right = new Path2D();
  right.moveTo(wid, 0);
  right.lineTo(wid, shoulder);
  right.lineTo(0, tip);
  right.lineTo(wid * 0.45, shoulder + 2);
  right.lineTo(wid * 0.45, 0);
  right.closePath();
  ctx.fillStyle = grad(ctx, 0, tip, 0, 0, [
    [0, '#2a2030'],
    [0.7, '#3a2226'],
    [1, '#8a3a1c'],
  ]);
  ctx.fill(right);
  // a bright glint along the lit edge and the ridge
  ctx.strokeStyle = 'rgba(220,210,255,0.75)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-wid * 0.25, -len * 0.15);
  ctx.lineTo(-wid * 0.25, shoulder + 2);
  ctx.lineTo(0, tip + 1);
  ctx.stroke();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = 'rgba(10,8,12,0.95)';
  ctx.stroke(body);
  ctx.restore();
}

function obsidian(seed: number): DecorArt {
  const r = makeRng(seed);
  const w = 120 + r() * 50;
  const h = 120 + r() * 40;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 3);
      const cx = w / 2;
      // rubble at the foot
      ctx.fillStyle = '#2a2224';
      ctx.beginPath();
      ctx.ellipse(cx, h - 2, w * 0.36, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const n = 5 + Math.floor(rr() * 3);
      const items: [number, number, number, number][] = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5;
        const len = (h - 14) * (1 - Math.abs(u) * 1.1) * (0.75 + rr() * 0.25);
        items.push([cx + u * w * 0.45, len, 5 + rr() * 5 + (1 - Math.abs(u)) * 4, u * 1.1 + (rr() - 0.5) * 0.2]);
      }
      // the tallest in the middle drawn last
      items.sort((a, b) => a[1] - b[1]);
      for (const [x, len, wid, a] of items) prism(ctx, x, h - 4, Math.max(20, len), wid, a);
      // ember light pooling at the base
      const g = ctx.createRadialGradient(cx, h - 2, 1, cx, h - 2, w * 0.4);
      g.addColorStop(0, 'rgba(255,140,60,0.45)');
      g.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.4, w, h * 0.6);
      ctx.globalCompositeOperation = 'source-over';
    },
    1.5,
  );
  return { w, h, canvas, glows: [{ x: 0, y: 6, r: 70, color: '#ff8a3a', intensity: 0.35 }] };
}

function beam(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, t: number): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const nx = -Math.sin(a) * t;
  const ny = Math.cos(a) * t;
  const p = new Path2D();
  p.moveTo(x0 + nx, y0 + ny);
  p.lineTo(x1 + nx, y1 + ny);
  p.lineTo(x1 - nx, y1 - ny);
  p.lineTo(x0 - nx, y0 - ny);
  p.closePath();
  ctx.fillStyle = grad(ctx, x0 - t, 0, x0 + t, 0, [
    [0, TIMBER.lit],
    [0.5, TIMBER.base],
    [1, TIMBER.dark],
  ]);
  ctx.fill(p);
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = TIMBER.line;
  ctx.stroke(p);
}

/** A mine headframe: a timber tower with X bracing, a deck, a pulley wheel, a rope and a bucket. */
function headframe(seed: number): DecorArt {
  const r = makeRng(seed);
  const w = 170;
  const h = 250 + r() * 40;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const L = 34;
      const R = w - 34;
      const top = 46;
      // legs
      beam(ctx, L, h - 2, L + 8, top, 4);
      beam(ctx, R, h - 2, R - 8, top, 4);
      // storeys with X bracing
      const levels = 3;
      for (let i = 0; i <= levels; i++) {
        const y = top + ((h - 2 - top) * i) / levels;
        const inset = 8 * (1 - i / levels);
        beam(ctx, L + inset - 2, y, R - inset + 2, y, 3);
        if (i < levels) {
          const y2 = top + ((h - 2 - top) * (i + 1)) / levels;
          const inset2 = 8 * (1 - (i + 1) / levels);
          beam(ctx, L + inset, y + 3, R - inset2, y2 - 3, 2);
          beam(ctx, R - inset, y + 3, L + inset2, y2 - 3, 2);
        }
      }
      // the deck on top with a little rail
      beam(ctx, L - 10, top, R + 10, top, 4);
      for (const x of [L - 6, (L + R) / 2, R + 6]) beam(ctx, x, top, x, top - 20, 2);
      beam(ctx, L - 8, top - 20, R + 8, top - 20, 1.8);
      // the pulley wheel on a short A-frame
      const px = w / 2;
      const py = top - 30;
      beam(ctx, px - 18, top, px, py, 2.4);
      beam(ctx, px + 18, top, px, py, 2.4);
      ctx.strokeStyle = '#2a2420';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        ctx.moveTo(px + Math.cos(a) * 10, py + Math.sin(a) * 10);
        ctx.lineTo(px - Math.cos(a) * 10, py - Math.sin(a) * 10);
      }
      ctx.stroke();
      // rope down to a bucket hanging in the middle storey
      const by = top + (h - top) * (0.45 + r() * 0.2);
      ctx.strokeStyle = '#c8a870';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + 10, py);
      ctx.lineTo(px + 10, by);
      ctx.stroke();
      const bucket = new Path2D();
      bucket.moveTo(px + 2, by + 2);
      bucket.lineTo(px + 18, by + 2);
      bucket.lineTo(px + 16, by + 16);
      bucket.lineTo(px + 4, by + 16);
      bucket.closePath();
      ctx.fillStyle = grad(ctx, px + 2, 0, px + 18, 0, [
        [0, TIMBER.lit],
        [1, TIMBER.dark],
      ]);
      ctx.fill(bucket);
      ctx.strokeStyle = TIMBER.line;
      ctx.lineWidth = 1;
      ctx.stroke(bucket);
      ctx.fillStyle = '#3a3434';
      ctx.fillRect(px + 2.5, by + 6, 15, 2);
      // warm light from below on the timbers
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = grad(ctx, 0, h * 0.5, 0, h, [
        [0, 'rgba(255,130,50,0)'],
        [1, 'rgba(255,130,50,0.3)'],
      ]);
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.globalCompositeOperation = 'source-over';
    },
    1.5,
  );
  return { w, h, canvas };
}

/** A dry thorn shrub: crooked dark twigs tipped with glowing embers. */
function thornShrub(seed: number): DecorArt {
  const w = 190;
  const h = 120;
  const tips: [number, number][] = [];
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const r = makeRng(seed);
      const twig = (x: number, y: number, a: number, len: number, wd: number, depth: number) => {
        const x1 = x + Math.sin(a) * len;
        const y1 = y - Math.cos(a) * len;
        ctx.strokeStyle = '#2a1a14';
        ctx.lineWidth = wd;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo((x + x1) / 2 + (r() - 0.5) * 8, (y + y1) / 2, x1, y1);
        ctx.stroke();
        if (depth <= 0 || len < 8) {
          tips.push([x1, y1]);
          return;
        }
        for (let k = 0; k < 2; k++) twig(x1, y1, a + (k ? 1 : -1) * (0.35 + r() * 0.4), len * (0.6 + r() * 0.2), wd * 0.65, depth - 1);
      };
      for (let i = 0; i < 4; i++) twig(w / 2 + (r() - 0.5) * 20, h - 2, (i / 3 - 0.5) * 1.1, 22 + r() * 6, 3.4, 3);
      for (const [x, y] of tips) {
        if (r() < 0.55) continue;
        const g = ctx.createRadialGradient(x, y, 0.2, x, y, 4);
        g.addColorStop(0, '#fff0a0');
        g.addColorStop(0.4, '#ff8a2a');
        g.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1.5,
  );
  return { w, h, canvas, glows: [{ x: 0, y: h * 0.6, r: 60, color: '#ff7a2a', intensity: 0.25 }] };
}

export const MINE_DECOR = ['obsidian', 'deadtree', 'headframe', 'vent', 'obsidian', 'thornshrub', 'mossstones', 'embers', 'obsidian', 'thornshrub'];

export function mineDecor(kind: string, seed: number): DecorArt | null {
  switch (kind) {
    case 'obsidian':
      return obsidian(seed);
    case 'headframe':
      return headframe(seed);
    case 'thornshrub':
      return thornShrub(seed);
  }
  return null;
}
