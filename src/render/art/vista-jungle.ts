// Grape Jungle decor after the level 5 concept painting: lotus-like flowers glowing cyan, violet and
// gold on dark green leaves, and mossy fallen logs with a hollow end. Canvases keep a margin on
// every side but the bottom so nothing is clipped.
import { makeRng } from '../../sim/rng';
import { paintWorld, type Ctx } from '../paint';
import type { DecorArt } from './decor';

const PETALS: [string, string, string][] = [
  ['#9af4ff', '#3ec0e0', '#1a5a8a'],
  ['#e8b0ff', '#a45ae0', '#4a1a7a'],
  ['#fff0a0', '#f0b830', '#8a5a10'],
];

function bloom(ctx: Ctx, x: number, y: number, s: number, [hi, base, dark]: [string, string, string]): void {
  // back petals, then front petals, each a pointed almond lit along its middle
  const petal = (a: number, len: number, wid: number, col: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-wid, -len * 0.5, 0, -len);
    ctx.quadraticCurveTo(wid, -len * 0.5, 0, 0);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  };
  for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) petal(a, 16 * s, 6 * s, base);
  for (const a of [-0.8, -0.25, 0.3, 0.85]) petal(a, 12 * s, 4.5 * s, hi);
  ctx.fillStyle = '#fffbe0';
  ctx.beginPath();
  ctx.arc(x, y - 3 * s, 2.4 * s, 0, Math.PI * 2);
  ctx.fill();
}

function glowFlowers(seed: number): DecorArt {
  const r = makeRng(seed);
  const w = 120;
  const h = 96;
  const col = PETALS[Math.floor(r() * PETALS.length)];
  const glows: DecorArt['glows'] = [];
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 1);
      // broad dark leaves at the foot
      for (let k = 0; k < 5; k++) {
        const lx = w / 2 + (k - 2) * 16;
        ctx.save();
        ctx.translate(lx, h - 2);
        ctx.rotate((k - 2) * 0.45);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-12, -16, 0, -34);
        ctx.quadraticCurveTo(12, -16, 0, 0);
        ctx.fillStyle = k % 2 ? '#2e6a3a' : '#3e8a4a';
        ctx.fill();
        ctx.strokeStyle = '#16301e';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      // two or three blooms on stems
      const n = 2 + Math.floor(rr() * 2);
      for (let k = 0; k < n; k++) {
        const fx = w / 2 + (k - (n - 1) / 2) * 30 + (rr() - 0.5) * 8;
        const fy = h - 40 - rr() * 24;
        ctx.strokeStyle = '#2e5a2a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, h - 4);
        ctx.quadraticCurveTo(fx + 4, (fy + h) / 2, fx, fy);
        ctx.stroke();
        const glow = ctx.createRadialGradient(fx, fy - 6, 1, fx, fy - 6, 22);
        glow.addColorStop(0, col[0] + 'aa');
        glow.addColorStop(1, col[0] + '00');
        ctx.fillStyle = glow;
        ctx.fillRect(fx - 24, fy - 30, 48, 48);
        bloom(ctx, fx, fy, 1 + rr() * 0.2, col);
        glows!.push({ x: fx - w / 2, y: h - fy + 6, r: 46, color: col[1], intensity: 0.5 });
      }
    },
    2,
  );
  return { w, h, canvas, glows };
}

/** A mossy fallen log with a hollow end, roots trailing from the far end. */
function mossLog(seed: number): DecorArt {
  const r = makeRng(seed);
  const w = 220;
  const h = 70;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const L = 16;
      const R = w - 30;
      const top = 22 + r() * 6;
      const bot = h - 4;
      const mid = (top + bot) / 2;
      const ry = (bot - top) / 2;
      // the trunk
      const body = new Path2D();
      body.moveTo(L, top);
      body.lineTo(R, top + 2);
      body.ellipse(R, mid + 1, ry * 0.45, ry - 1, 0, -Math.PI / 2, Math.PI / 2);
      body.lineTo(L, bot);
      body.closePath();
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, '#9a7452');
      g.addColorStop(0.5, '#6a4a32');
      g.addColorStop(1, '#2e1e16');
      ctx.fillStyle = g;
      ctx.fill(body);
      ctx.strokeStyle = '#1e140e';
      ctx.lineWidth = 2;
      ctx.stroke(body);
      // bark grain
      ctx.strokeStyle = 'rgba(30,20,14,0.6)';
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        const y = top + 6 + k * (bot - top - 8) / 4;
        ctx.beginPath();
        ctx.moveTo(L + 10 + r() * 20, y);
        ctx.bezierCurveTo(L + 60, y + 2, R - 60, y - 2, R - 10 - r() * 20, y + 1);
        ctx.stroke();
      }
      // the hollow end: a ring of light wood around a dark hole
      ctx.fillStyle = '#c8a070';
      ctx.beginPath();
      ctx.ellipse(L, mid, ry * 0.5, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1a120e';
      ctx.beginPath();
      ctx.ellipse(L, mid, ry * 0.32, ry * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      // moss along the top, in clumps
      for (let x = L + 8; x < R; x += 10 + r() * 10) {
        ctx.fillStyle = r() < 0.5 ? '#6aa84a' : '#8ac860';
        ctx.beginPath();
        ctx.ellipse(x, top + 1, 7 + r() * 6, 4 + r() * 2, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      // a couple of roots trailing to the ground from the far end
      ctx.strokeStyle = '#4a3222';
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        ctx.lineWidth = 3 - k * 0.6;
        ctx.beginPath();
        ctx.moveTo(R + 4, mid + (k - 1) * 6);
        ctx.quadraticCurveTo(R + 16 + k * 3, mid + 8, R + 12 + k * 5, bot);
        ctx.stroke();
      }
    },
    2,
  );
  return { w, h, canvas };
}

export const JUNGLE_DECOR = ['youngtree', 'glowflowers', 'fernclump', 'mosslog', 'glowcaps', 'youngtree', 'glowflowers', 'berrybush', 'mossstones'];

export function jungleDecor(kind: string, seed: number): DecorArt | null {
  switch (kind) {
    case 'glowflowers':
      return glowFlowers(seed);
    case 'mosslog':
      return mossLog(seed);
  }
  return null;
}
