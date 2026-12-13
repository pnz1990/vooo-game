// The VOOO logo, after the user's title mockup (art bible, 2026-12-13): an engraved gold serif
// with calligraphic thick and thin strokes, a bronze edge, a bevel catching light from the upper
// left, an engraved groove inset along every stroke, filigree curls in the heavy strokes, leafy
// vines sprouting from the V and the last O, and a little orange on the first O.
// The letters are drawn as paths, not set in a font, so the logo is identical on every device.
import type { Ctx } from '../paint';

/** Design space of the full logo. */
const LW = 1140;
const LH = 450;
const BASE = 330;
const CAP = 270;

function letterV(x: number): Path2D {
  const top = BASE - CAP;
  const p = new Path2D();
  // the heavy left arm and the hairline right arm meeting in a pointed apex
  p.moveTo(x + 22, top + 8);
  p.lineTo(x + 88, top + 8);
  p.lineTo(x + 136, BASE);
  p.lineTo(x + 104, BASE + 10);
  p.closePath();
  p.moveTo(x + 196, top + 8);
  p.lineTo(x + 220, top + 8);
  p.lineTo(x + 126, BASE + 4);
  p.lineTo(x + 112, BASE);
  p.closePath();
  // bracketed serifs on both arms
  p.moveTo(x - 4, top - 4);
  p.lineTo(x + 116, top - 4);
  p.lineTo(x + 116, top + 4);
  p.quadraticCurveTo(x + 92, top + 6, x + 86, top + 26);
  p.lineTo(x + 26, top + 26);
  p.quadraticCurveTo(x + 18, top + 6, x - 4, top + 4);
  p.closePath();
  p.moveTo(x + 172, top - 4);
  p.lineTo(x + 248, top - 4);
  p.lineTo(x + 248, top + 4);
  p.quadraticCurveTo(x + 228, top + 6, x + 220, top + 24);
  p.lineTo(x + 196, top + 24);
  p.quadraticCurveTo(x + 190, top + 6, x + 172, top + 4);
  p.closePath();
  return p;
}

/** An O with calligraphic stress: heavy at the sides, hairline at top and bottom, tilted a little. */
function letterO(cx: number): Path2D {
  const cy = BASE - CAP / 2;
  const p = new Path2D();
  p.ellipse(cx, cy, 116, CAP / 2 + 6, 0, 0, Math.PI * 2);
  p.ellipse(cx + 4, cy, 58, CAP / 2 - 18, -0.16, 0, Math.PI * 2, true);
  return p;
}

function leaf(ctx: Ctx, x: number, y: number, len: number, ang: number, lit = '#9ad05a', mid = '#5e9a38', dark = '#2e6428'): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const p = new Path2D();
  p.moveTo(0, 0);
  p.quadraticCurveTo(len * 0.45, -len * 0.36, len, 0);
  p.quadraticCurveTo(len * 0.45, len * 0.36, 0, 0);
  ctx.fillStyle = dark;
  ctx.fill(p);
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = mid;
  ctx.translate(-len * 0.04, -len * 0.08);
  ctx.fill(p);
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.ellipse(len * 0.42, -len * 0.14, len * 0.36, len * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // the vein
  ctx.strokeStyle = 'rgba(30,70,30,0.6)';
  ctx.lineWidth = len * 0.04;
  ctx.beginPath();
  ctx.moveTo(len * 0.05, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.04, len * 0.92, 0);
  ctx.stroke();
  ctx.restore();
}

function vine(ctx: Ctx, pts: [number, number][], width: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4a3a1c';
  ctx.lineWidth = width + 2;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i += 2) ctx.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  ctx.stroke();
  ctx.strokeStyle = '#6e8a32';
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function orange(ctx: Ctx, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffd27a');
  g.addColorStop(0.45, '#f59a2a');
  g.addColorStop(1, '#c0601a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a4012';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,250,230,0.85)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.38, y - r * 0.4, r * 0.24, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // dimpled peel
  ctx.fillStyle = 'rgba(150,70,10,0.25)';
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const d = r * (0.3 + ((i * 37) % 10) / 16);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Gold, engraved: drop shadow, bronze edge, gradient fill, bevel, inset groove. */
function engrave(ctx: Ctx, p: Path2D): void {
  ctx.save();
  ctx.shadowColor = 'rgba(40,20,5,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 5;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#5a3610';
  ctx.fill(p, 'evenodd');
  ctx.restore();
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#5a3610';
  ctx.lineWidth = 12;
  ctx.stroke(p);
  ctx.strokeStyle = '#c08a2a';
  ctx.lineWidth = 6;
  ctx.stroke(p);
  ctx.restore();
  const gold = ctx.createLinearGradient(0, BASE - CAP - 10, 0, BASE + 12);
  gold.addColorStop(0, '#fff6c4');
  gold.addColorStop(0.28, '#f9da70');
  gold.addColorStop(0.55, '#e8b23c');
  gold.addColorStop(0.8, '#c98424');
  gold.addColorStop(1, '#9a5c16');
  ctx.save();
  ctx.clip(p, 'evenodd');
  ctx.fillStyle = gold;
  ctx.fillRect(-40, -80, LW + 80, LH + 80);
  // the inset groove: a dark line a little inside every edge, then gold again outside it
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(120,70,12,0.75)';
  ctx.lineWidth = 26;
  ctx.stroke(p);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 21;
  ctx.stroke(p);
  ctx.strokeStyle = 'rgba(255,246,200,0.6)';
  ctx.lineWidth = 19;
  ctx.globalAlpha = 0.35;
  ctx.stroke(p);
  ctx.globalAlpha = 1;
  // bevel: light on the edges facing the upper left, shade on those facing the lower right
  ctx.save();
  ctx.translate(4, 5);
  ctx.strokeStyle = 'rgba(255,252,225,0.95)';
  ctx.lineWidth = 6;
  ctx.stroke(p);
  ctx.restore();
  ctx.save();
  ctx.translate(-4, -5);
  ctx.strokeStyle = 'rgba(110,60,10,0.7)';
  ctx.lineWidth = 7;
  ctx.stroke(p);
  ctx.restore();
  ctx.restore();
}

/** Filigree engraved into a heavy stroke: a small S-scroll. */
function filigree(ctx: Ctx, x: number, y: number, s: number, flip = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * s, s);
  ctx.strokeStyle = 'rgba(130,78,14,0.75)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.bezierCurveTo(16, -30, 16, -12, 2, -4);
  ctx.bezierCurveTo(-14, 4, -14, 22, 0, 34);
  ctx.moveTo(2, -4);
  ctx.bezierCurveTo(10, -8, 12, -18, 6, -20);
  ctx.bezierCurveTo(1, -21, 0, -15, 4, -13);
  ctx.moveTo(0, 34);
  ctx.bezierCurveTo(-8, 30, -9, 22, -4, 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,210,0.55)';
  ctx.lineWidth = 1.2;
  ctx.translate(1.5, 1.5);
  ctx.stroke();
  ctx.restore();
}

/** Paint the logo into a canvas `width` pixels wide (its height follows). */
export function paintLogo(width: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const k = width / LW;
  c.width = Math.round(width);
  c.height = Math.round(LH * k);
  const ctx = c.getContext('2d')!;
  ctx.scale(k, k);
  ctx.translate(30, 66);
  const xs = { v: 24, o1: 410, o2: 676, o3: 942 };
  // vines behind the letters
  vine(ctx, [[30, 60], [-10, 40], [10, 0], [40, -6], [60, 22]], 7);
  vine(ctx, [[1022, 120], [1062, 80], [1042, 40], [1012, 30], [1008, 60]], 7);
  const letters = [letterV(xs.v), letterO(xs.o1), letterO(xs.o2), letterO(xs.o3)];
  for (const p of letters) engrave(ctx, p);
  for (const cx of [xs.o1, xs.o2, xs.o3]) {
    filigree(ctx, cx - 86, BASE - CAP / 2, 0.9, 1);
    filigree(ctx, cx + 90, BASE - CAP / 2, 0.9, -1);
  }
  filigree(ctx, xs.v + 62, BASE - CAP * 0.58, 0.85, 1);
  // leaves on the vines and on the letters' shoulders
  leaf(ctx, 8, 14, 46, -2.4);
  leaf(ctx, 30, -2, 40, -1.2);
  leaf(ctx, 58, 26, 34, -0.3);
  leaf(ctx, 1046, 52, 44, -0.6);
  leaf(ctx, 1020, 34, 38, -2.0);
  leaf(ctx, 1052, 100, 36, 0.5);
  // the orange on top of the first O, with its two leaves
  orange(ctx, xs.o1 + 6, BASE - CAP - 30, 30);
  leaf(ctx, xs.o1 + 14, BASE - CAP - 58, 40, -0.5);
  leaf(ctx, xs.o1 + 6, BASE - CAP - 58, 34, -2.5);
  // glints on the gold
  ctx.fillStyle = '#ffffff';
  for (const [gx, gy, r] of [[xs.v + 40, BASE - CAP + 20, 9], [xs.o2 - 60, BASE - CAP + 40, 7], [xs.o3 + 70, BASE - CAP + 60, 6]] as const) {
    ctx.beginPath();
    ctx.moveTo(gx, gy - r * 2);
    ctx.quadraticCurveTo(gx, gy, gx + r * 2, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy + r * 2);
    ctx.quadraticCurveTo(gx, gy, gx - r * 2, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy - r * 2);
    ctx.fill();
  }
  return c;
}
