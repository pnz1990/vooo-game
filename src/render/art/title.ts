// The title screen painting, after the user's mockup (art bible, 2026-12-13): Vooo seen from
// behind on a flowering hill, looking out over floating islands that each carry a world, in a
// sea of golden cloud with the sun low behind it. Painted in the house style: cel tone steps that
// follow each silhouette, warm rim light, cool tinted shadows, gouache brush marks, coloured haze.
// No black outlines. Painted once per screen size into a canvas.
import { mix, shade, type Ctx } from '../paint';
import { cel, type Tones } from './cel';
import { dabs, glow, grain, noiseTexture, waterfall, blobPath, type Pal, canopy } from './painterly';

/** Design space; the painting covers the canvas, cropping sky (never Vooo) on odd aspect ratios. */
export const TITLE_W = 2000;
export const TITLE_H = 920;

type Rng = () => number;

function makeRng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The sun, low behind the clouds a little right of centre. */
const SUN = { x: 1010, y: 300 };
/** Haze colour: warm gold-cream, the colour of the air at this hour. */
const HAZE = '#f6dcb4';

// ------------------------------------------------------------------ sky and cloud

function sky(ctx: Ctx): void {
  const g = ctx.createLinearGradient(0, 0, 0, TITLE_H);
  g.addColorStop(0, '#b9c6d8');
  g.addColorStop(0.18, '#d9d2cc');
  g.addColorStop(0.36, '#f4dcb8');
  g.addColorStop(0.52, '#fbe6c0');
  g.addColorStop(1, '#f2cfa0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TITLE_W, TITLE_H);
  glow(ctx, SUN.x, SUN.y, 700, '#ffe7b0', 0.75);
  glow(ctx, SUN.x, SUN.y, 260, '#fff6d8', 0.95);
  glow(ctx, SUN.x, SUN.y, 90, '#ffffff', 1);
}

/** Soft god rays fanning from the sun. */
function rays(ctx: Ctx, rng: Rng): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.08 + (i / 15) * Math.PI * 1.16 + (rng() - 0.5) * 0.06;
    const w = 0.02 + rng() * 0.05;
    const len = 900 + rng() * 500;
    const g = ctx.createRadialGradient(SUN.x, SUN.y, 40, SUN.x, SUN.y, len);
    g.addColorStop(0, `rgba(255,240,200,${0.1 + rng() * 0.08})`);
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(SUN.x, SUN.y);
    ctx.arc(SUN.x, SUN.y, len, a - w, a + w);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A soft round puff: a radial wash, opaque in the middle and feathered at the edge. */
function puff(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number, edge = 0.55): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, shade(color, 0, alpha));
  g.addColorStop(edge, shade(color, 0, alpha * 0.92));
  g.addColorStop(1, shade(color, 0, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A cumulus built up like gouache: a shaded body of soft overlapping puffs, then the lit caps laid
 * over the top of each puff toward the sun, then a few crisp light strokes. The sun is low and
 * ahead, so the edges facing it glow and the bellies sink into a lilac-rose shade.
 */
function cumulus(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng, depth: number): void {
  const n = 5 + Math.floor(w / 60);
  const puffs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const hump = Math.sin(Math.PI * t) ** 0.8;
    const r = h * (0.3 + hump * 0.45) * (0.75 + rng() * 0.5);
    puffs.push([x - w / 2 + t * w + (rng() - 0.5) * w * 0.1, y - r * 0.45 - hump * h * 0.3, r]);
  }
  const shadow = mix('#cfa9b4', HAZE, depth * 0.55);
  const body = mix('#f6dccc', HAZE, depth * 0.45);
  const lit = mix('#fffaf0', HAZE, depth * 0.2);
  for (const [px, py, r] of puffs) puff(ctx, px, py + r * 0.1, r * 1.08, shadow, 0.95, 0.6);
  for (const [px, py, r] of puffs) {
    const dx = Math.sign(SUN.x - px) * r * 0.08;
    puff(ctx, px + dx, py - r * 0.18, r * 0.86, body, 0.95, 0.55);
  }
  for (const [px, py, r] of puffs) {
    const dx = Math.sign(SUN.x - px) * r * 0.16;
    puff(ctx, px + dx, py - r * 0.36, r * 0.55, lit, 0.9, 0.45);
  }
  // crisp gouache strokes on the lit caps, and the sun's rim on the side facing it
  ctx.save();
  ctx.lineCap = 'round';
  for (const [px, py, r] of puffs) {
    ctx.fillStyle = shade(lit, 0, 0.5);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(px + (rng() - 0.5) * r * 0.6, py - r * (0.3 + rng() * 0.3), r * 0.16, r * 0.06, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A band of low cloud: the sea the islands float in, thinning into mist at its top. */
function cloudSea(ctx: Ctx, y: number, h: number, rng: Rng, depth: number, step: number): void {
  // a mist bed first, so the gaps between banks are never bare
  const g = ctx.createLinearGradient(0, y - h * 0.6, 0, y + h * 0.6);
  g.addColorStop(0, shade(mix('#fbe6cc', HAZE, depth * 0.4), 0, 0));
  g.addColorStop(0.5, shade(mix('#f6dccc', HAZE, depth * 0.4), 0, 0.75));
  g.addColorStop(1, shade(mix('#ecc8bc', HAZE, depth * 0.4), 0, 0.95));
  ctx.fillStyle = g;
  ctx.fillRect(0, y - h * 0.6, TITLE_W, TITLE_H);
  for (let x = -60; x < TITLE_W + 160; x += step * (0.8 + rng() * 0.6)) cumulus(ctx, x, y + (rng() - 0.5) * h * 0.5, step * (1.1 + rng() * 0.6), h * (0.7 + rng() * 0.5), rng, depth);
}

// ------------------------------------------------------------------ islands

interface Isle {
  x: number;
  top: number;
  w: number;
  /** depth 0 near .. 1 far */
  depth: number;
  seed: number;
  ground?: 'grass' | 'snow' | 'blossom';
  /** depth of the rock root as a fraction of the width */
  root?: number;
}

/**
 * A floating island: a thick, rounded turf cap with grass spilling over its lip, on a deep rock
 * root broken into facets like a split boulder. Each facet takes one flat tone from its angle to
 * the light (upper left): left faces lit, fronts mid, right faces in a cool shade. Strata lines,
 * cracks, moss and hanging roots on top of that.
 */
function island(ctx: Ctx, o: Isle, tex: HTMLCanvasElement): { left: number; right: number; top: number } {
  const r = makeRng(o.seed);
  const { x, top, w } = o;
  const dz = (h: string, k = 0.75) => mix(h, HAZE, o.depth * k);
  const half = w / 2;
  const capH = w * 0.11;
  const rootH = w * (o.root ?? 0.75 + r() * 0.2);
  const shelf = top + capH * 0.7;
  // the outline of the root: a ragged shelf edge, then down the sides to a blunt point
  const tipX = x - w * 0.06 + (r() - 0.5) * w * 0.1;
  const tipY = shelf + rootH;
  const n = 7;
  const edge: [number, number][] = [];
  for (let i = 0; i <= n; i++) edge.push([x - half * 0.98 + (i / n) * w * 0.98, shelf + (r() - 0.5) * 6]);
  // facets fanning from the shelf down to the tip, each split line kinked so no edge is straight
  const facets: { p: Path2D; t: number }[] = [];
  const rockT = { light: dz('#e9d6b2'), mid: dz('#b4977a'), dark: dz(mix('#6e5c66', '#4a5674', 0.35)) };
  const kink: [number, number][] = edge.map(([ex, ey], i) => {
    const t = 0.45 + r() * 0.2;
    const side = (i / n - 0.5) * w * 0.12;
    return [ex + (tipX - ex) * t + side, ey + (tipY - ey) * t * (0.75 + r() * 0.2)];
  });
  for (let i = 0; i < n; i++) {
    const p = new Path2D();
    p.moveTo(edge[i][0], edge[i][1]);
    p.lineTo(edge[i + 1][0], edge[i + 1][1]);
    p.lineTo(kink[i + 1][0], kink[i + 1][1]);
    p.lineTo(tipX + (r() - 0.5) * 8, tipY - r() * rootH * 0.1);
    p.lineTo(kink[i][0], kink[i][1]);
    p.closePath();
    facets.push({ p, t: ((edge[i][0] + edge[i + 1][0]) / 2 - tipX) / half });
  }
  for (const f of facets) {
    const tone = f.t < -0.3 ? rockT.light : f.t < 0.3 ? rockT.mid : rockT.dark;
    ctx.fillStyle = tone;
    ctx.fill(f.p);
    ctx.save();
    ctx.clip(f.p);
    // the lower half of each facet turns away from the light
    ctx.fillStyle = shade(tone, -0.12, 0.5);
    ctx.fillRect(x - half - 20, shelf + rootH * (0.42 + r() * 0.2), w + 40, rootH);
    grain(ctx, x - half - 20, shelf, w + 40, rootH + 20, tex, 0.28, 'overlay', 1);
    // one or two natural cracks, not ruled lines
    ctx.strokeStyle = shade(rockT.dark, -0.2, 0.45);
    ctx.lineWidth = 1.3;
    for (let c = 0; c < 2; c++) {
      let cx = x - half + r() * w;
      let cy = shelf + rootH * (0.1 + r() * 0.4);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) {
        cx += (r() - 0.5) * 18;
        cy += 8 + r() * 14;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = f.t < -0.3 ? shade(rockT.light, 0.12, 0.6) : shade(rockT.dark, -0.15, 0.4);
    ctx.lineWidth = 1;
    ctx.stroke(f.p);
  }
  // roots and vines hanging from under the lip
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < Math.round(w / 22); i++) {
    const vx = x - half * 0.92 + r() * w * 0.9;
    const len = rootH * (0.12 + r() * 0.55);
    const vine = r() < 0.65;
    ctx.strokeStyle = vine ? dz('#5a8a3a') : dz('#6a4e38');
    ctx.lineWidth = vine ? 1.8 : 2.6;
    ctx.beginPath();
    ctx.moveTo(vx, shelf);
    ctx.bezierCurveTo(vx + (r() - 0.5) * 18, shelf + len * 0.4, vx + (r() - 0.5) * 26, shelf + len * 0.7, vx + (r() - 0.5) * 14, shelf + len);
    ctx.stroke();
    if (vine)
      for (let l = 0; l < 5; l++) {
        const ly = shelf + len * (0.15 + l * 0.18);
        ctx.fillStyle = dz(l % 2 ? '#78a646' : '#a6d062');
        ctx.beginPath();
        ctx.ellipse(vx + (l % 2 ? 4 : -4), ly, 4.5, 2.2, l % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  ctx.restore();
  // the cap: a thick rounded turf with soft tufts spilling over the edge
  const ground = o.ground ?? 'grass';
  const capCol: Record<string, [string, string, string]> = {
    grass: ['#dcef90', '#94c254', '#56883a'],
    snow: ['#ffffff', '#eaf0f8', '#b0bed6'],
    blossom: ['#eef4a0', '#a0ca5c', '#5e8e3c'],
  };
  const [cl, cm, cd] = capCol[ground];
  const cap = new Path2D();
  cap.moveTo(x - half - 8, shelf + 2);
  cap.bezierCurveTo(x - half - 14, top + capH * 0.1, x - half * 0.7, top - capH * 0.35, x, top - capH * 0.4);
  cap.bezierCurveTo(x + half * 0.7, top - capH * 0.35, x + half + 14, top + capH * 0.1, x + half + 8, shelf + 2);
  // the lip: soft scallops of turf, irregular
  const lips = Math.round(w / 26);
  for (let i = 0; i < lips; i++) {
    const t0 = 1 - i / lips;
    const t1 = 1 - (i + 1) / lips;
    const x0 = x - half - 8 + t0 * (w + 16);
    const x1 = x - half - 8 + t1 * (w + 16);
    const sag = capH * (0.35 + r() * 0.55);
    cap.quadraticCurveTo((x0 + x1) / 2, shelf + sag, x1, shelf + 2);
  }
  cap.closePath();
  cel(ctx, cap, x, top, w * 0.3, { light: dz(cl), mid: dz(cm), dark: dz(cd), ink: 'transparent' }, { shadow: 0.22, light: 0.22, line: 0, texture: 0.7, seed: o.seed + 3 });
  // grass blades along the top edge, catching the sun
  ctx.save();
  ctx.strokeStyle = dz(shade(cl, 0.1));
  ctx.lineWidth = 1.3;
  for (let i = 0; i < w / 4; i++) {
    const gx = x - half + r() * w;
    const t = (gx - x) / half;
    const gy = top - capH * 0.4 * (1 - t * t) + 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 3);
    ctx.lineTo(gx + (r() - 0.5) * 4, gy - 3 - r() * 5);
    ctx.stroke();
  }
  ctx.restore();
  return { left: x - half, right: x + half, top: top - capH * 0.3 };
}

// ------------------------------------------------------------------ what each island carries

function fruitTree(ctx: Ctx, x: number, ground: number, s: number, rng: Rng, depth: number, fruit: string | null, leaves: Pal): void {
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

function volcano(ctx: Ctx, x: number, ground: number, s: number, rng: Rng, depth: number): void {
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
  // the smoke plume, leaning with the wind
  for (let i = 0; i < 9; i++) {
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

function gear(ctx: Ctx, x: number, y: number, R: number, rng: Rng, depth: number): void {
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

function pine(ctx: Ctx, x: number, ground: number, s: number, depth: number, snowy: boolean): void {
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

function grapeVine(ctx: Ctx, x: number, ground: number, s: number, rng: Rng, depth: number): void {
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

function hill(ctx: Ctx, rng: Rng, tex: HTMLCanvasElement): void {
  const p = new Path2D();
  p.moveTo(-10, 610);
  p.bezierCurveTo(400, 560, 760, 600, 1000, 640);
  p.bezierCurveTo(1300, 690, 1650, 640, 2010, 600);
  p.lineTo(2010, TITLE_H + 10);
  p.lineTo(-10, TITLE_H + 10);
  p.closePath();
  ctx.save();
  ctx.clip(p);
  const g = ctx.createLinearGradient(0, 560, 0, TITLE_H);
  g.addColorStop(0, '#b8dc70');
  g.addColorStop(0.25, '#8cc054');
  g.addColorStop(0.7, '#5e9a3e');
  g.addColorStop(1, '#3e7432');
  ctx.fillStyle = g;
  ctx.fillRect(0, 540, TITLE_W, TITLE_H);
  grain(ctx, 0, 540, TITLE_W, TITLE_H - 540, tex, 0.2, 'overlay', 2);
  // the sun skimming the brow of the hill
  const rim = ctx.createLinearGradient(0, 560, 0, 700);
  rim.addColorStop(0, 'rgba(255,240,170,0.65)');
  rim.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 540, TITLE_W, 160);
  // grass: thousands of short strokes, lighter toward the brow, darker and longer in front
  ctx.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const gx = rng() * TITLE_W;
    const gy = 590 + Math.pow(rng(), 0.8) * (TITLE_H - 580);
    const near = (gy - 590) / (TITLE_H - 590);
    const len = 6 + near * 30 + rng() * 10;
    const lean = (rng() - 0.4) * len * 0.6;
    ctx.strokeStyle = rng() < 0.3 ? mix('#d8f090', '#6aa040', near) : mix('#8ec456', '#2e6a2c', near * 0.8 + rng() * 0.2);
    ctx.globalAlpha = 0.55 + rng() * 0.45;
    ctx.lineWidth = 1 + near * 2.4;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + lean * 0.3, gy - len * 0.6, gx + lean, gy - len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function stone(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng): void {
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

function flower(ctx: Ctx, x: number, y: number, r: number, petal: string, centre: string, rng: Rng): void {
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

function dandelion(ctx: Ctx, x: number, y: number, r: number): void {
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

/**
 * Vooo on the hill with his back to us, after the title mockup: the wind takes his cape off to
 * the left, so the back of his tan tunic shows, belted, with a pouch on the right hip; both arms
 * hang at his sides, pale undersleeves and brown gauntlets; dark trousers, tall brown boots with
 * turned cuffs; the hood's long point streams left. The sun is ahead, so the edges are rim-lit.
 */
function heroBack(ctx: Ctx, x: number, feet: number, s: number): void {
  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(s, s);
  const form = (p: Path2D, t: Tones, size: number, cx: number, cy: number, line = 1.4) => cel(ctx, p, cx, cy, size, t, { shadow: 0.26, light: 0.1, line, texture: 0.55 });
  const boots: Tones = { light: '#a87448', mid: '#7a4e30', dark: '#4e3022', ink: '#3a2218' };
  const trousers: Tones = { light: '#6e6256', mid: '#4e443e', dark: '#30292c', ink: '#241c1e' };
  const tunic: Tones = { light: '#e8b866', mid: '#c88a40', dark: '#8a5a2c', ink: '#5a3a1c' };
  const green: Tones = { light: '#82bc58', mid: '#4c8a3c', dark: '#2a5a34', ink: '#1c3e24' };
  const linen: Tones = { light: '#fbf4e6', mid: '#e4d6c0', dark: '#b4a48c', ink: '#86765e' };
  const path = (pts: number[][]) => {
    const p = new Path2D();
    p.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) {
      if (q.length === 4) p.quadraticCurveTo(q[0], q[1], q[2], q[3]);
      else p.lineTo(q[0], q[1]);
    }
    p.closePath();
    return p;
  };
  ctx.fillStyle = 'rgba(30,60,30,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 74, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // legs, then boots with cuffs; the left foot a half step back
  for (const side of [-1, 1]) {
    const lx = side * 22;
    form(path([[lx - 15, -196], [lx + 15, -196], [lx + 13, -100], [lx - 12, -100]]), trousers, 44, lx, -150);
    form(path([[lx - 15, -110], [lx - 16, -60, lx - 15, -8], [lx - 16, 3, lx, 3], [lx + 20, 3, lx + 18, -8], [lx + 16, -60, lx + 15, -110]]), boots, 50, lx, -56);
    form(path([[lx - 18, -118], [lx, -126, lx + 18, -118], [lx + 17, -100], [lx, -106, lx - 17, -100]]), { ...boots, light: '#b88a5e', mid: '#8c5c3c' }, 36, lx, -110);
  }
  // the tunic: broad back, flaring into a skirt split at the hem
  const torso = path([[-48, -336], [0, -350, 48, -336], [56, -300, 54, -250], [62, -210, 66, -176], [30, -168], [0, -182], [-30, -168], [-66, -176], [-62, -210, -54, -250], [-56, -300, -48, -336]]);
  form(torso, tunic, 130, 0, -260);
  // shading seam down the spine and the shoulder blades
  ctx.save();
  ctx.clip(torso);
  ctx.strokeStyle = 'rgba(90,50,20,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -340);
  ctx.quadraticCurveTo(6, -280, 0, -182);
  ctx.moveTo(-36, -300);
  ctx.quadraticCurveTo(-18, -280, -6, -290);
  ctx.moveTo(38, -300);
  ctx.quadraticCurveTo(22, -280, 10, -290);
  ctx.stroke();
  ctx.restore();
  form(path([[-58, -232], [0, -222, 58, -232], [58, -214], [0, -204, -58, -214]]), boots, 110, 0, -222, 1.1);
  form(path([[-8, -234], [8, -234], [8, -212], [-8, -212]]), { light: '#f6d27a', mid: '#c8963c', dark: '#7a5418', ink: '#4a3010' }, 16, 0, -223, 1);
  form(path([[30, -226], [58, -228], [62, -200, 48, -192], [32, -196, 30, -226]]), boots, 30, 46, -210, 1.1);
  // both arms at his sides: tunic sleeve, linen undersleeve, gauntlet, fist
  for (const side of [-1, 1]) {
    const ax = side * 60;
    form(path([[ax - side * 14, -332], [ax + side * 18, -318, ax + side * 20, -280], [ax + side * 14, -268], [ax - side * 8, -276, ax - side * 14, -310]]), tunic, 40, ax + side * 4, -300);
    form(path([[ax - 11, -276], [ax + 11, -276], [ax + side * 3 + 10, -236], [ax + side * 3 - 10, -236]]), linen, 30, ax, -256);
    form(path([[ax + side * 3 - 12, -240], [ax + side * 3 + 12, -240], [ax + side * 4 + 13, -206], [ax + side * 4 - 13, -206]]), boots, 30, ax + side * 3, -222);
    const fist = new Path2D();
    fist.ellipse(ax + side * 4, -196, 13, 14, 0, 0, Math.PI * 2);
    form(fist, boots, 26, ax + side * 4, -196);
  }
  // the cape: fastened at both shoulders, the wind lifting it off to the left in a long wave
  const cape = path([[-46, -342], [-8, -352, 32, -342], [14, -300, -10, -250], [-50, -210, -110, -196], [-150, -176, -196, -186], [-176, -170, -156, -162], [-196, -150, -236, -170], [-200, -236, -150, -280], [-100, -330, -46, -342]]);
  form(cape, green, 220, -100, -250);
  ctx.save();
  ctx.clip(cape);
  ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1, lit] of [[-30, -340, -170, -190, false], [-10, -342, -120, -210, true], [-50, -336, -220, -176, true], [0, -340, -60, -220, false]] as const) {
    ctx.strokeStyle = lit ? 'rgba(190,240,140,0.4)' : 'rgba(18,46,28,0.4)';
    ctx.lineWidth = lit ? 4 : 7;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 16, x1, y1);
    ctx.stroke();
  }
  ctx.restore();
  // the hood over the head, its long point streaming back and left
  const hood = path([[-44, -336], [-58, -362, -50, -396], [-62, -404, -84, -404], [-112, -402, -132, -384], [-110, -410, -74, -420], [-50, -446, -6, -448], [42, -446, 54, -404], [58, -360, 44, -336], [0, -324, -44, -336]]);
  form(hood, green, 110, -4, -392);
  ctx.strokeStyle = 'rgba(18,46,28,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, -452);
  ctx.quadraticCurveTo(10, -400, 2, -340);
  ctx.stroke();
  // warm rim where the sun ahead catches every silhouette edge
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255,214,140,0.55)';
  ctx.lineWidth = 3.5;
  for (const p of [hood, cape, torso]) {
    ctx.save();
    ctx.clip(p);
    ctx.translate(-2.5, 3);
    ctx.stroke(p);
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ the whole painting

export function paintTitle(cw: number, ch: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(cw));
  c.height = Math.max(1, Math.round(ch));
  const ctx = c.getContext('2d')!;
  const k = Math.max(cw / TITLE_W, ch / TITLE_H);
  ctx.translate((cw - TITLE_W * k) / 2, ch - TITLE_H * k);
  ctx.scale(k, k);
  const rng = makeRng(20261213);
  const tex = noiseTexture(256, 6, 23, 4, 1.6);

  sky(ctx);
  // high cumulus and the far bank on the horizon
  for (const [x, y, w, h] of [
    [260, 130, 520, 120],
    [760, 70, 420, 90],
    [1500, 110, 560, 130],
    [1880, 220, 420, 110],
  ] as const)
    cumulus(ctx, x, y, w, h, rng, 0.75);
  rays(ctx, rng);
  cloudSea(ctx, 470, 120, rng, 0.85, 220);

  // the islands, far to near; each carries a world
  const far = island(ctx, { x: 1180, top: 300, w: 110, depth: 0.85, seed: 5 }, tex);
  fruitTree(ctx, far.left + 55, far.top, 0.55, rng, 0.85, null, { lit: '#c8e070', base: '#7aa848', dark: '#3e6a30', rim: '#f4ffc0' });
  const fall = island(ctx, { x: 1690, top: 130, w: 220, depth: 0.6, seed: 9 }, tex);
  waterfall(ctx, fall.left + 150, fall.top + 18, fall.top + 330, 22, rng, '#fff4d8', 0.85);
  pine(ctx, fall.left + 50, fall.top, 0.8, 0.6, false);
  pine(ctx, fall.left + 80, fall.top, 0.6, 0.6, false);
  const vol = island(ctx, { x: 790, top: 290, w: 330, depth: 0.45, seed: 13, ground: 'grass' }, tex);
  volcano(ctx, vol.left + 175, vol.top + 2, 1.1, rng, 0.45);
  fruitTree(ctx, vol.left + 60, vol.top, 0.75, rng, 0.45, '#e8404a', { lit: '#c8e070', base: '#6aa040', dark: '#346a30', rim: '#f4ffc0' });
  fruitTree(ctx, vol.left + 280, vol.top, 0.7, rng, 0.45, '#e8404a', { lit: '#c8e070', base: '#6aa040', dark: '#346a30', rim: '#f4ffc0' });
  const mill = island(ctx, { x: 1380, top: 360, w: 340, depth: 0.35, seed: 21 }, tex);
  gear(ctx, mill.left + 230, mill.top - 70, 74, rng, 0.35);
  fruitTree(ctx, mill.left + 90, mill.top, 1, rng, 0.35, null, { lit: '#d0e880', base: '#7aae48', dark: '#3e6e30', rim: '#f8ffd0' });
  cloudSea(ctx, 700, 150, rng, 0.45, 260);
  const sakura = island(ctx, { x: 640, top: 520, w: 240, depth: 0.25, seed: 33, ground: 'blossom' }, tex);
  fruitTree(ctx, sakura.left + 120, sakura.top, 1.2, rng, 0.25, null, { lit: '#ffe0ec', base: '#f4a8c4', dark: '#c47098', rim: '#fff4f8' });
  const grape = island(ctx, { x: 1760, top: 520, w: 420, depth: 0.15, seed: 41 }, tex);
  waterfall(ctx, grape.left + 300, grape.top + 30, grape.top + 420, 46, rng, '#fff8e8', 0.95);
  grapeVine(ctx, grape.left + 130, grape.top, 1.4, rng, 0.15);
  pine(ctx, grape.left + 330, grape.top, 1.2, 0.15, true);
  // the snow field around the pine
  ctx.fillStyle = mix('#f4f8ff', HAZE, 0.1);
  ctx.beginPath();
  ctx.ellipse(grape.left + 330, grape.top + 4, 90, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  cloudSea(ctx, 760, 170, rng, 0.2, 300);

  hill(ctx, rng, tex);
  stone(ctx, 560, 770, 70, 36, rng);
  stone(ctx, 1240, 745, 64, 32, rng);
  stone(ctx, 1640, 860, 110, 50, rng);
  stone(ctx, 260, 900, 90, 40, rng);
  // flowers in drifts: daisies, buttercups and pink campion
  const kinds: [string, string][] = [
    ['#ffffff', '#ffcf3a'],
    ['#ffe04a', '#e0a020'],
    ['#ff9ac0', '#ffe080'],
    ['#ffb070', '#ffe080'],
  ];
  for (let d = 0; d < 26; d++) {
    const cx = rng() * TITLE_W;
    const cy = 680 + rng() * 220;
    const [petal, centre] = kinds[d % kinds.length];
    for (let i = 0; i < 6; i++) {
      const fy = cy + (rng() - 0.5) * 40;
      flower(ctx, cx + (rng() - 0.5) * 90, fy, 3 + ((fy - 640) / 280) * 7, petal, centre, rng);
    }
  }
  dandelion(ctx, 640, 860, 18);
  dandelion(ctx, 1460, 820, 14);
  heroBack(ctx, 940, 905, 1.0);
  // drifting petals and dandelion seeds on the wind
  for (let i = 0; i < 30; i++) {
    const px = rng() * TITLE_W;
    const py = 100 + rng() * 650;
    ctx.fillStyle = i % 3 ? 'rgba(255,190,210,0.85)' : 'rgba(255,255,250,0.9)';
    ctx.beginPath();
    ctx.ellipse(px, py, 5, 2.4, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // a final warm veil: the sun's glow over everything
  glow(ctx, SUN.x, SUN.y + 60, 900, '#ffe8b8', 0.18);
  return c;
}

