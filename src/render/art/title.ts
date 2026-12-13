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
 * Vooo on the hill with his back to us, after the title mockup, in his own proportions: a big
 * rounded hood, broad shoulders under a hooded mantle, and a green cloak that hangs from both
 * shoulders to the backs of his knees and billows off to the left in the wind. A sword hilt rises
 * over his right shoulder; under the cloak's hem show the tan tunic skirt, dark trousers and
 * sturdy brown boots with turned cuffs. Gauntleted hands hang at his sides. The sun is ahead of
 * him, so every edge is rim-lit warm.
 */
function heroBack(ctx: Ctx, x: number, feet: number, s: number): void {
  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(s, s);
  const form = (p: Path2D, t: Tones, size: number, cx: number, cy: number, line = 1.5) => cel(ctx, p, cx, cy, size, t, { shadow: 0.28, light: 0.12, line, texture: 0.55 });
  const boots: Tones = { light: '#b07c4c', mid: '#7e5032', dark: '#523222', ink: '#3a2218' };
  const trousers: Tones = { light: '#6e6256', mid: '#4e443e', dark: '#30292c', ink: '#241c1e' };
  const tunic: Tones = { light: '#ecc070', mid: '#c88a40', dark: '#8a5a2c', ink: '#5a3a1c' };
  const green: Tones = { light: '#8cc65e', mid: '#4e8e3e', dark: '#2a5a34', ink: '#1c3e24' };
  const greenDeep: Tones = { light: '#6aa24c', mid: '#3c7434', dark: '#22482c', ink: '#163420' };
  const leather: Tones = { light: '#a8744a', mid: '#7a5034', dark: '#4e3224', ink: '#34201a' };
  const gold: Tones = { light: '#ffe8a0', mid: '#e0aa48', dark: '#9a6a28', ink: '#5a3a18' };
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
  const rim = (p: Path2D, a = 0.55, w = 3) => {
    // warm sunlight catching the far edge (the sun is ahead, slightly right)
    ctx.save();
    ctx.clip(p);
    ctx.strokeStyle = `rgba(255,226,160,${a})`;
    ctx.lineWidth = w * 2;
    ctx.translate(-w, w * 0.6);
    ctx.stroke(p);
    ctx.restore();
  };
  // the shadow on the grass
  ctx.fillStyle = 'rgba(30,60,30,0.42)';
  ctx.beginPath();
  ctx.ellipse(-6, 2, 86, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- legs and boots: short and sturdy, feet a little apart
  for (const side of [-1, 1]) {
    const lx = side * 22;
    const leg = path([[lx - 15, -150], [lx + 15, -150], [lx + 14, -78], [lx - 14, -78]]);
    form(leg, trousers, 70, lx, -114);
    const boot = path([[lx - 18, -84], [lx + 18, -84], [lx + 19, -12], [lx + 22, -4], [lx + 20, 2], [lx - 20, 2], [lx - 21, -6], [lx - 19, -14]]);
    form(boot, boots, 86, lx, -40, 1.7);
    rim(boot, 0.4);
    const cuff = path([[lx - 21, -92], [lx + 21, -92], [lx + 20, -76], [lx - 20, -76]]);
    form(cuff, boots, 18, lx, -84);
    // a heel and sole
    ctx.fillStyle = '#34221a';
    ctx.fillRect(lx - 19, -4, 39, 6);
  }

  // ---- tunic skirt showing under the cloak's hem
  const skirt = path([[-50, -196], [50, -196], [56, -136], [30, -128, 0, -134], [-30, -128, -56, -136]]);
  form(skirt, tunic, 80, 0, -165);

  // ---- the back of the tunic, from the shoulders to the belt (seen on the right, where the
  // cloak swings away from him, as in the title mockup)
  const torso = path([[-56, -300], [0, -312, 56, -300], [62, -250, 54, -196], [0, -190, -54, -196], [-62, -250, -56, -300]]);
  form(torso, tunic, 120, 0, -250);
  rim(torso, 0.4);
  // the scabbard slung across his back, its hilt over his right shoulder
  const scab = path([[52, -326], [62, -322], [36, -156], [26, -160]]);
  form(scab, leather, 60, 44, -240, 1.4);
  const grip = path([[54, -322], [62, -326], [86, -390], [78, -394]]);
  form(grip, leather, 70, 70, -358);
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = 'rgba(52,32,26,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(60 + k * 6, -334 - k * 14);
    ctx.lineTo(67 + k * 6, -337 - k * 14);
    ctx.stroke();
  }
  const guard = path([[36, -318], [44, -328], [84, -310], [78, -300]]);
  form(guard, gold, 40, 60, -314);
  const pommel = new Path2D();
  pommel.ellipse(84, -398, 8, 8, 0, 0, Math.PI * 2);
  form(pommel, gold, 16, 84, -398);
  // the belt, with a buckle at the back and a pouch on the right hip
  const belt = path([[-56, -208], [0, -200, 56, -208], [57, -192], [0, -184, -57, -192]]);
  form(belt, leather, 30, 0, -198, 1.4);
  const pouch = path([[30, -206], [60, -208], [62, -170], [56, -164], [34, -164], [30, -170]]);
  form(pouch, leather, 40, 46, -186, 1.5);
  const flap = path([[29, -208], [61, -210], [60, -190], [46, -184], [30, -190]]);
  form(flap, { light: '#c08a58', mid: '#8a5c3a', dark: '#5a3a28', ink: '#34201a' }, 26, 45, -198, 1.3);
  form(new Path2D('M43 -192 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0'), gold, 6, 46, -192, 1);
  // the left arm, mostly hidden by the cloak
  {
    const ax = -64;
    const sleeve = path([[ax + 16, -290], [ax - 14, -284], [ax - 18, -214], [ax + 12, -210]]);
    form(sleeve, tunic, 90, ax, -250);
  }

  // ---- the cloak: from both shoulders to the small of his back, its left side billowing wide in the wind
  const cloak = path([
    [-58, -302],
    [0, -318, 46, -302],
    [52, -280, 34, -240],
    [20, -212, 6, -190],
    [-20, -176, -50, -182],
    [-90, -172, -130, -178],
    [-170, -172, -210, -194],
    [-178, -208, -152, -230],
    [-120, -264, -88, -288],
  ]);
  form(cloak, green, 200, -50, -240, 1.8);
  ctx.save();
  ctx.clip(cloak);
  // (a few soft, uneven folds: the wind pulls them toward the billow, none of them parallel)
  for (const [x0, x1, y1, w] of [
    [10, 0, -188, 7],
    [-14, -50, -180, 9],
    [-40, -120, -178, 6],
    [-66, -190, -196, 4],
  ] as [number, number, number, number][]) {
    ctx.strokeStyle = 'rgba(28,62,36,0.3)';
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, -290);
    ctx.quadraticCurveTo((x0 + x1) / 2 - 6, (y1 - 290) / 2, x1, y1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(190,232,140,0.22)';
    ctx.lineWidth = Math.max(2, w * 0.4);
    ctx.beginPath();
    ctx.moveTo(x0 + w, -290);
    ctx.quadraticCurveTo((x0 + x1) / 2 + w * 0.4, (y1 - 290) / 2, x1 + w, y1);
    ctx.stroke();
  }
  // the underside of the billow, turned toward us in shade
  ctx.fillStyle = 'rgba(22,52,32,0.4)';
  ctx.beginPath();
  ctx.moveTo(-210, -194);
  ctx.quadraticCurveTo(-170, -172, -130, -178);
  ctx.quadraticCurveTo(-160, -196, -178, -208);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  rim(cloak, 0.5, 3.5);

  // ---- the right arm, free of the cloak: a short tunic sleeve, a linen forearm, a gauntlet and a fist
  {
    const ax = 66;
    const sleeve = path([[ax - 18, -296], [ax + 12, -290], [ax + 16, -252], [ax - 14, -248]]);
    form(sleeve, tunic, 60, ax, -272);
    const linen = path([[ax - 13, -252], [ax + 14, -254], [ax + 15, -214], [ax - 11, -212]]);
    form(linen, { light: '#fff8ec', mid: '#ece0cc', dark: '#bcae98', ink: '#6a5a4a' }, 46, ax, -234);
    const gaunt = path([[ax - 13, -220], [ax + 17, -222], [ax + 18, -182], [ax - 12, -180]]);
    form(gaunt, leather, 46, ax, -200);
    const fist = new Path2D();
    fist.ellipse(ax + 3, -170, 14, 15, 0, 0, Math.PI * 2);
    form(fist, leather, 30, ax, -170);
  }

  // ---- the mantle over his shoulders, then the hood: a big rounded hood, its short point drooping back
  const mantle = path([
    [-74, -282],
    [-60, -318, -10, -322],
    [40, -324, 70, -300],
    [80, -286, 74, -270],
    [40, -258, 0, -262],
    [-44, -256, -78, -268],
  ]);
  form(mantle, greenDeep, 90, 0, -290, 1.6);
  // a scalloped hem on the mantle
  ctx.fillStyle = '#2a5a34';
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.ellipse(k * 21, -264 + Math.abs(k) * 1.5, 10, 6, 0, 0, Math.PI);
    ctx.fill();
  }
  rim(mantle, 0.45);
  const hood = path([
    [-52, -300],
    [-66, -348, -46, -384],
    [-20, -414, 14, -410],
    [52, -404, 60, -360],
    [66, -322, 50, -300],
    [0, -290, -52, -300],
  ]);
  form(hood, green, 130, 0, -352, 1.8);
  // the hood's point flops back and to the left, caught by the wind
  const point = path([[-30, -402], [-62, -400, -92, -380], [-108, -372, -118, -376], [-96, -360, -62, -370], [-44, -378, -40, -384]]);
  form(point, green, 60, -70, -384, 1.6);
  // a seam down the back of the hood, and the shade where it meets the mantle
  ctx.save();
  ctx.clip(hood);
  ctx.strokeStyle = 'rgba(28,62,36,0.5)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(4, -410);
  ctx.quadraticCurveTo(10, -350, 2, -298);
  ctx.stroke();
  ctx.fillStyle = 'rgba(28,62,36,0.35)';
  ctx.fillRect(-70, -316, 140, 18);
  ctx.restore();
  rim(hood, 0.55, 3.5);
  rim(point, 0.5);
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


/**
 * The epilogue, after the concept painting: the same hill at sunset. Vooo stands with his back
 * to us, his cloak lifting in the wind, and looks out over a sea of rose-gold cloud at islands
 * carrying every world he crossed: the berry tree, the volcano, the blossom grove and the
 * factory to the left; palms, the crystal cave, the snowy peak with its cable car and the coral
 * reef to the right; the sun going down between them.
 */
export function paintEnding(cw: number, ch: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(cw));
  c.height = Math.max(1, Math.round(ch));
  const ctx = c.getContext('2d')!;
  const k = Math.max(cw / TITLE_W, ch / TITLE_H);
  ctx.translate((cw - TITLE_W * k) / 2, ch - TITLE_H * k);
  ctx.scale(k, k);
  const rng = makeRng(20261231);
  const tex = noiseTexture(256, 6, 29, 4, 1.6);
  const sun = { x: 1000, y: 420 };

  // a sunset sky: lavender high up, rose, then peach and gold at the horizon
  const g = ctx.createLinearGradient(0, 0, 0, TITLE_H);
  g.addColorStop(0, '#b8aed0');
  g.addColorStop(0.2, '#e4b8c0');
  g.addColorStop(0.4, '#f8d0a8');
  g.addColorStop(0.55, '#ffe4b0');
  g.addColorStop(1, '#f4c898');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TITLE_W, TITLE_H);
  glow(ctx, sun.x, sun.y, 640, '#ffd8a0', 0.7);
  glow(ctx, sun.x, sun.y, 200, '#fff0c8', 0.95);
  glow(ctx, sun.x, sun.y, 70, '#fffaf0', 1);
  for (const [x, y, w, h] of [
    [300, 90, 620, 130],
    [900, 40, 480, 90],
    [1560, 80, 600, 140],
    [1900, 260, 420, 120],
    [120, 300, 380, 110],
  ] as const)
    cumulus(ctx, x, y, w, h, rng, 0.7);
  cloudSea(ctx, 470, 120, rng, 0.85, 220);

  const leaves: Pal = { lit: '#c8e070', base: '#6aa040', dark: '#346a30', rim: '#f4ffc0' };
  // to the left: the berry tree, the volcano, the blossom grove and the factory on one long island
  const left = island(ctx, { x: 520, top: 430, w: 620, depth: 0.4, seed: 51, ground: 'grass', root: 0.5 }, tex);
  waterfall(ctx, left.left + 430, left.top + 24, left.top + 340, 30, rng, '#fff0c8', 0.85);
  volcano(ctx, left.left + 250, left.top + 2, 1.15, rng, 0.4);
  fruitTree(ctx, left.left + 90, left.top, 1.25, rng, 0.4, '#e8404a', leaves);
  fruitTree(ctx, left.left + 380, left.top, 0.95, rng, 0.4, null, { lit: '#ffe0ec', base: '#f4a8c4', dark: '#c47098', rim: '#fff4f8' });
  factory(ctx, left.left + 520, left.top, 0.9);
  // to the right: palms, crystals, the snowy peak with its cable car, and the reef
  const right = island(ctx, { x: 1520, top: 420, w: 560, depth: 0.4, seed: 57, ground: 'snow', root: 0.5 }, tex);
  waterfall(ctx, right.left + 170, right.top + 24, right.top + 330, 30, rng, '#fff0c8', 0.85);
  snowPeak(ctx, right.left + 380, right.top + 4, 1);
  palm(ctx, right.left + 40, right.top, 0.8);
  palm(ctx, right.left + 80, right.top, 0.65);
  crystals(ctx, right.left + 150, right.top, 1);
  const reef = island(ctx, { x: 1800, top: 560, w: 360, depth: 0.25, seed: 61, root: 0.6 }, tex);
  coral(ctx, reef.left + 80, reef.top, 1, '#f07a6a');
  coral(ctx, reef.left + 170, reef.top, 1.3, '#e8a050');
  coral(ctx, reef.left + 260, reef.top, 0.9, '#a87ad0');
  // two little islets drifting in the gap
  const islet = island(ctx, { x: 1240, top: 610, w: 120, depth: 0.3, seed: 63 }, tex);
  coral(ctx, islet.left + 60, islet.top, 0.6, '#a898d0');
  island(ctx, { x: 820, top: 660, w: 90, depth: 0.3, seed: 67 }, tex);
  cloudSea(ctx, 760, 140, rng, 0.35, 260);

  hill(ctx, rng, tex);
  stone(ctx, 700, 790, 110, 48, rng);
  stone(ctx, 1300, 800, 90, 40, rng);
  stone(ctx, 1720, 880, 140, 58, rng);
  const kinds: [string, string][] = [
    ['#ffffff', '#ffcf3a'],
    ['#ffe04a', '#e0a020'],
    ['#ff9ac0', '#ffe080'],
    ['#ffb070', '#ffe080'],
  ];
  for (let d = 0; d < 26; d++) {
    const cx = rng() * TITLE_W;
    const cy = 700 + rng() * 200;
    const [petal, centre] = kinds[d % kinds.length];
    for (let i = 0; i < 6; i++) {
      const fy = cy + (rng() - 0.5) * 40;
      flower(ctx, cx + (rng() - 0.5) * 90, fy, 3 + ((fy - 640) / 280) * 7, petal, centre, rng);
    }
  }
  heroBack(ctx, 1000, 895, 0.95);
  for (let i = 0; i < 36; i++) {
    const px = rng() * TITLE_W;
    const py = 80 + rng() * 700;
    ctx.fillStyle = i % 3 ? 'rgba(255,180,205,0.85)' : 'rgba(255,255,250,0.9)';
    ctx.beginPath();
    ctx.ellipse(px, py, 5, 2.4, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, sun.x, sun.y + 80, 900, '#ffd8b0', 0.16);
  return c;
}

/** A little stone factory: sheds with arched windows and three smoking stacks. */
function factory(ctx: Ctx, x: number, ground: number, s: number): void {
  const lit = '#d8ccb8';
  const mid = '#a8987e';
  const shade = '#7a6a60';
  for (const [dx, h] of [[-34, 92], [-14, 110], [8, 84]] as const) {
    ctx.fillStyle = mid;
    ctx.fillRect(x + dx * s, ground - h * s, 12 * s, h * s);
    ctx.fillStyle = lit;
    ctx.fillRect(x + dx * s, ground - h * s, 4 * s, h * s);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(150,140,150,${0.55 - i * 0.1})`;
      ctx.beginPath();
      ctx.arc(x + (dx + 6 + i * 7) * s, ground - (h + 12 + i * 18) * s, (7 + i * 4) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = mid;
  ctx.fillRect(x - 56 * s, ground - 50 * s, 112 * s, 50 * s);
  ctx.fillStyle = lit;
  ctx.fillRect(x - 56 * s, ground - 50 * s, 112 * s, 6 * s);
  ctx.fillStyle = shade;
  ctx.fillRect(x + 30 * s, ground - 50 * s, 26 * s, 50 * s);
  ctx.fillStyle = '#5a4a48';
  for (let i = 0; i < 4; i++) {
    const wx = x + (-46 + i * 22) * s;
    ctx.beginPath();
    ctx.moveTo(wx, ground - 12 * s);
    ctx.lineTo(wx, ground - 30 * s);
    ctx.arc(wx + 6 * s, ground - 30 * s, 6 * s, Math.PI, 0);
    ctx.lineTo(wx + 12 * s, ground - 12 * s);
    ctx.closePath();
    ctx.fill();
  }
}

/** A snowy peak with a cable car strung from a lattice pylon to the summit. */
function snowPeak(ctx: Ctx, x: number, ground: number, s: number): void {
  const p = new Path2D();
  p.moveTo(x - 150 * s, ground);
  p.lineTo(x - 30 * s, ground - 120 * s);
  p.quadraticCurveTo(x, ground - 140 * s, x + 30 * s, ground - 118 * s);
  p.lineTo(x + 160 * s, ground);
  p.closePath();
  ctx.fillStyle = '#e8eefa';
  ctx.fill(p);
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = '#b4bede';
  ctx.beginPath();
  ctx.moveTo(x + 4 * s, ground - 136 * s);
  ctx.lineTo(x + 200 * s, ground);
  ctx.lineTo(x + 20 * s, ground);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x - 40 * s, ground - 90 * s, 40 * s, 22 * s, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 3; i++) pine(ctx, x - 90 * s + i * 22 * s, ground, 0.35 * s, 0.4, true);
  // the pylons and the cable, with two cabins on it
  const pylon = (px: number, py: number, h: number) => {
    ctx.strokeStyle = '#5a4a44';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(px - 8 * s, py);
    ctx.lineTo(px - 2 * s, py - h);
    ctx.lineTo(px + 2 * s, py - h);
    ctx.lineTo(px + 8 * s, py);
    for (let k = 1; k < 4; k++) {
      ctx.moveTo(px - 8 * s + (6 * s * k) / 4, py - (h * k) / 4);
      ctx.lineTo(px + 8 * s - (6 * s * k) / 4, py - (h * k) / 4);
    }
    ctx.moveTo(px - 10 * s, py - h);
    ctx.lineTo(px + 10 * s, py - h);
    ctx.stroke();
  };
  pylon(x - 150 * s, ground, 64 * s);
  pylon(x + 40 * s, ground - 118 * s, 50 * s);
  ctx.strokeStyle = '#4a3a38';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 150 * s, ground - 64 * s);
  ctx.quadraticCurveTo(x - 60 * s, ground - 110 * s, x + 40 * s, ground - 168 * s);
  ctx.stroke();
  for (const t of [0.35, 0.7]) {
    const cx = x - 150 * s + 190 * s * t;
    const cy = ground - 64 * s - 104 * s * t + Math.sin(t * Math.PI) * 10 * s;
    ctx.fillStyle = '#8a5a3a';
    ctx.fillRect(cx - 6 * s, cy + 6 * s, 12 * s, 10 * s);
    ctx.fillStyle = '#ffe0a0';
    ctx.fillRect(cx - 4 * s, cy + 8 * s, 8 * s, 3 * s);
    ctx.strokeStyle = '#4a3a38';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy + 6 * s);
    ctx.stroke();
  }
}

/** A palm: a curving trunk and a crown of drooping fronds. */
function palm(ctx: Ctx, x: number, ground: number, s: number): void {
  ctx.strokeStyle = '#8a6a48';
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  const tx = x + 14 * s;
  const ty = ground - 80 * s;
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.quadraticCurveTo(x - 8 * s, ground - 40 * s, tx, ty);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    const ex = tx + Math.cos(a) * 40 * s;
    const ey = ty + Math.sin(a) * 18 * s + 14 * s;
    ctx.strokeStyle = i < 3 ? '#7aa848' : '#4a7a36';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo((tx + ex) / 2, ty - 14 * s, ex, ey);
    ctx.stroke();
  }
}

/** A cluster of tall crystals, pink, lilac and pale blue, lit on their left faces. */
function crystals(ctx: Ctx, x: number, ground: number, s: number): void {
  for (const [dx, h, w, a, c1, c2] of [
    [-16, 60, 14, -0.25, '#d8c0f0', '#9a80c8'],
    [8, 92, 18, 0.05, '#f4d0ec', '#c088b8'],
    [30, 54, 13, 0.3, '#c8e8f8', '#7aa8d0'],
  ] as const) {
    ctx.save();
    ctx.translate(x + dx * s, ground);
    ctx.rotate(a);
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(-w * s * 0.5, 0);
    ctx.lineTo(-w * s * 0.5, -h * s * 0.8);
    ctx.lineTo(0, -h * s);
    ctx.lineTo(w * s * 0.5, -h * s * 0.8);
    ctx.lineTo(w * s * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(-w * s * 0.5, 0);
    ctx.lineTo(-w * s * 0.5, -h * s * 0.8);
    ctx.lineTo(0, -h * s);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  glow(ctx, x + 8 * s, ground - 50 * s, 50 * s, '#f0d8ff', 0.4);
}

/** A branching sea coral on a reef island, lit on its left. */
function coral(ctx: Ctx, x: number, ground: number, s: number, color: string): void {
  const lit = mix(color, '#ffffff', 0.35);
  const branch = (bx: number, by: number, a: number, len: number, d: number, c: string, wdt: number): void => {
    const ex = bx + Math.sin(a) * len;
    const ey = by - Math.cos(a) * len;
    ctx.strokeStyle = c;
    ctx.lineCap = 'round';
    ctx.lineWidth = wdt * (1 + d * 0.7);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    if (d > 0) {
      branch(ex, ey, a - 0.5, len * 0.75, d - 1, c, wdt);
      branch(ex, ey, a + 0.45, len * 0.75, d - 1, c, wdt);
    }
  };
  branch(x, ground, 0, 22 * s, 3, color, 2.4 * s);
  branch(x - 1.5 * s, ground, 0, 21 * s, 3, lit, 1 * s);
}
