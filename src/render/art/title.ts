// Painters shared by the title and the epilogue (title-scene.ts lays them out as living layers):
// the trees, volcano, gear, pines, vines, stones and flowers of the title mockup (art bible,
// 2026-12-13), in the house style: cel tone steps, warm rim light, coloured haze, no black outlines.
import { mix, shade, type Ctx } from '../paint';
import { cel, type Tones } from './cel';
import { dabs, glow, blobPath, type Pal, canopy } from './painterly';

/** Design space; the painting covers the canvas, cropping sky (never Vooo) on odd aspect ratios. */
export const TITLE_W = 2000;
export const TITLE_H = 920;

export type Rng = () => number;

export function makeRng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The sun, low behind the clouds a little right of centre. */
export const SUN = { x: 1010, y: 300 };
/** Haze colour: warm gold-cream, the colour of the air at this hour. */
export const HAZE = '#f6dcb4';

// ------------------------------------------------------------------ what each island carries

export function fruitTree(ctx: Ctx, x: number, ground: number, s: number, rng: Rng, depth: number, fruit: string | null, leaves: Pal): void {
  const d = (c: string) => mix(c, HAZE, depth * 0.7);
  const bark: Tones = { light: d('#a8805a'), mid: d('#7a5638'), dark: d('#4e3628'), ink: 'transparent' };
  const t = new Path2D();
  t.moveTo(x - 7 * s, ground);
  t.quadraticCurveTo(x - 3 * s, ground - 30 * s, x - 2 * s, ground - 52 * s);
  t.lineTo(x + 3 * s, ground - 52 * s);
  t.quadraticCurveTo(x + 4 * s, ground - 30 * s, x + 8 * s, ground);
  t.closePath();
  cel(ctx, t, x, ground - 26 * s, 20 * s, bark, { shadow: 0.35, light: 0.15, line: 0, texture: 0.3 });
  const pal = { lit: d(leaves.lit), base: d(leaves.base), dark: d(leaves.dark), rim: d(leaves.rim) };
  canopy(ctx, x, ground - 68 * s, 40 * s, 32 * s, rng, pal, 1.2);
  if (fruit)
    for (let i = 0; i < 9; i++) {
      const fx = x + (rng() - 0.5) * 60 * s;
      const fy = ground - 68 * s + (rng() - 0.3) * 40 * s;
      ctx.fillStyle = d(fruit);
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(fx - 1 * s, fy - 1.2 * s, 1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
}

export function volcano(ctx: Ctx, x: number, ground: number, s: number, rng: Rng, depth: number, smoke = true): void {
  const d = (c: string) => mix(c, HAZE, depth * 0.6);
  const cone = new Path2D();
  cone.moveTo(x - 80 * s, ground);
  cone.quadraticCurveTo(x - 30 * s, ground - 60 * s, x - 14 * s, ground - 96 * s);
  cone.lineTo(x + 12 * s, ground - 98 * s);
  cone.quadraticCurveTo(x + 34 * s, ground - 56 * s, x + 84 * s, ground);
  cone.closePath();
  cel(ctx, cone, x, ground - 50 * s, 120 * s, { light: d('#c0a088'), mid: d('#8a6a5a'), dark: d('#56424a'), ink: 'transparent' }, { shadow: 0.25, light: 0.1, line: 0, texture: 0.5 });
  // lava down the flanks, glowing
  ctx.save();
  ctx.lineCap = 'round';
  for (const [dx, len] of [[-6, 70], [6, 56], [-2, 40]] as const) {
    ctx.strokeStyle = d('#ff8a2a');
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(x + dx * s, ground - 94 * s);
    ctx.quadraticCurveTo(x + dx * 2 * s + (rng() - 0.5) * 10, ground - 60 * s, x + dx * 4 * s, ground - (94 - len) * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,140,0.8)';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
  }
  ctx.restore();
  glow(ctx, x, ground - 96 * s, 30 * s, '#ff9a40', 0.8);
  // the smoke plume, leaning with the wind (on the live title it rises as particles instead)
  for (let i = 0; i < (smoke ? 9 : 0); i++) {
    const t = i / 8;
    const px = x - t * 70 * s + Math.sin(t * 5) * 8 * s;
    const py = ground - 104 * s - t * 150 * s;
    const pr = (12 + t * 30) * s;
    ctx.fillStyle = mix(d('#8a7a7e'), '#d8c8c0', t);
    ctx.globalAlpha = 0.85 - t * 0.4;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,230,200,0.35)';
    ctx.beginPath();
    ctx.arc(px - pr * 0.3, py - pr * 0.3, pr * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function gear(ctx: Ctx, x: number, y: number, R: number, rng: Rng, depth: number): void {
  const d = (c: string) => mix(c, HAZE, depth * 0.6);
  const teeth = 12;
  const p = new Path2D();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? R : R * 0.84;
    const a0 = a - Math.PI / (teeth * 2) * 0.7;
    const a1 = a + Math.PI / (teeth * 2) * 0.7;
    if (i === 0) p.moveTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr);
    else p.lineTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr);
    p.lineTo(x + Math.cos(a1) * rr, y + Math.sin(a1) * rr);
  }
  p.closePath();
  p.moveTo(x + R * 0.6, y);
  p.ellipse(x, y, R * 0.6, R * 0.6, 0, 0, Math.PI * 2, true);
  // spokes
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new Path2D();
    sp.moveTo(x + Math.cos(a - 0.12) * R * 0.15, y + Math.sin(a - 0.12) * R * 0.15);
    sp.lineTo(x + Math.cos(a - 0.08) * R * 0.62, y + Math.sin(a - 0.08) * R * 0.62);
    sp.lineTo(x + Math.cos(a + 0.08) * R * 0.62, y + Math.sin(a + 0.08) * R * 0.62);
    sp.lineTo(x + Math.cos(a + 0.12) * R * 0.15, y + Math.sin(a + 0.12) * R * 0.15);
    p.addPath(sp);
  }
  p.ellipse(x, y, R * 0.18, R * 0.18, 0, 0, Math.PI * 2);
  const bronze: Tones = { light: d('#c8c08a'), mid: d('#8a8a5a'), dark: d('#4e5a3e'), ink: 'transparent' };
  ctx.save();
  ctx.fillStyle = bronze.dark;
  ctx.fill(p, 'evenodd');
  ctx.clip(p, 'evenodd');
  ctx.fillStyle = bronze.mid;
  ctx.translate(-R * 0.05, -R * 0.06);
  ctx.fill(p, 'evenodd');
  ctx.restore();
  // moss on the upper teeth
  ctx.save();
  ctx.clip(p, 'evenodd');
  dabs(ctx, rng, 60, { x: x - R, y: y - R, w: R * 2, h: R }, [d('#8aba4a'), d('#6a9a3a'), d('#b0d468')], [R * 0.04, R * 0.1], 0, 1.4, 0.7);
  ctx.restore();
}

export function pine(ctx: Ctx, x: number, ground: number, s: number, depth: number, snowy: boolean): void {
  const d = (c: string) => mix(c, HAZE, depth * 0.6);
  ctx.fillStyle = d('#5a4030');
  ctx.fillRect(x - 3 * s, ground - 14 * s, 6 * s, 14 * s);
  for (let i = 0; i < 4; i++) {
    const w = (34 - i * 7) * s;
    const yb = ground - 10 * s - i * 18 * s;
    const tier = new Path2D();
    tier.moveTo(x - w, yb);
    tier.quadraticCurveTo(x - w * 0.3, yb - 6 * s, x, yb - 30 * s);
    tier.quadraticCurveTo(x + w * 0.3, yb - 6 * s, x + w, yb);
    tier.quadraticCurveTo(x, yb + 5 * s, x - w, yb);
    cel(ctx, tier, x, yb - 12 * s, w * 1.4, { light: d('#4a8a5a'), mid: d('#2e6a48'), dark: d('#1e4a40'), ink: 'transparent' }, { shadow: 0.3, light: 0.12, line: 0, texture: 0.3 });
    if (snowy) {
      const snow = new Path2D();
      snow.moveTo(x - w * 0.9, yb - 2 * s);
      snow.quadraticCurveTo(x - w * 0.3, yb - 10 * s, x, yb - 28 * s);
      snow.quadraticCurveTo(x + w * 0.2, yb - 14 * s, x + w * 0.5, yb - 6 * s);
      snow.quadraticCurveTo(x, yb - 8 * s, x - w * 0.9, yb - 2 * s);
      ctx.fillStyle = d('#fbfdff');
      ctx.fill(snow);
    }
  }
}

export function grapeVine(ctx: Ctx, x: number, ground: number, s: number, rng: Rng, depth: number): void {
  fruitTree(ctx, x, ground, s, rng, depth, null, { lit: '#c8e070', base: '#7aa848', dark: '#3e6a30', rim: '#f4ffc0' });
  const d = (c: string) => mix(c, HAZE, depth * 0.6);
  for (const [dx, dy] of [[-28, -50], [18, -46], [-4, -40], [34, -62]] as const) {
    for (let r = 0; r < 5; r++)
      for (let c = 0; c <= 4 - r; c++) {
        const gx = x + (dx + (c - (4 - r) / 2) * 5) * s;
        const gy = ground + (dy + r * 4.5) * s;
        ctx.fillStyle = d(r > 2 ? '#5a2a8a' : '#7a3aaa');
        ctx.beginPath();
        ctx.arc(gx, gy, 2.8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(230,200,255,0.6)';
        ctx.beginPath();
        ctx.arc(gx - 0.8 * s, gy - 0.9 * s, 0.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
  }
}

// ------------------------------------------------------------------ the hill and its flowers

export function stone(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng): void {
  const p = blobPath(x, y, w, h, rng, 0.14, 12);
  cel(ctx, p, x, y, w, { light: '#e4e2d8', mid: '#a8a69c', dark: '#6a6e78', ink: 'transparent' }, { shadow: 0.28, light: 0.16, line: 0, texture: 0.6 });
  ctx.save();
  ctx.clip(p);
  dabs(ctx, rng, 30, { x: x - w, y: y - h, w: w * 2, h: h * 0.8 }, ['#8aba4a', '#a8d060', '#6a9a3a'], [w * 0.04, w * 0.1], 0, 1.4, 0.55);
  ctx.restore();
  // contact shadow in the grass
  ctx.fillStyle = 'rgba(30,60,30,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.15, y + h * 0.85, w * 1.05, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function flower(ctx: Ctx, x: number, y: number, r: number, petal: string, centre: string, rng: Rng): void {
  ctx.strokeStyle = '#4e8a34';
  ctx.lineWidth = Math.max(1, r * 0.25);
  ctx.beginPath();
  ctx.moveTo(x, y + r * 4);
  ctx.quadraticCurveTo(x + (rng() - 0.5) * r * 2, y + r * 2, x, y);
  ctx.stroke();
  const n = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.3;
    ctx.fillStyle = i % 2 ? petal : shade(petal, -0.06);
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.55, r * 0.75, r * 0.38, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centre;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

export function dandelion(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.strokeStyle = '#6a9a44';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 3.5);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,250,0.85)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
  glow(ctx, x, y, r * 1.2, '#ffffff', 0.5);
  ctx.restore();
}

// ------------------------------------------------------------------ Vooo, from behind

// ------------------------------------------------------------------ the whole painting

