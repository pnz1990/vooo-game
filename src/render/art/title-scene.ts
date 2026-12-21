// The title and the epilogue as living paintings (playtest Dec 2026: "the ugliest part of the
// game"; the user's mockups are the target). Each scene is painted once into layers, every
// island, cloud bank and figure on its own canvas, and the stage (src/game/title-stage.ts)
// composites them every frame with depth, bobbing, drifting cloud, falling water, smoke, a cloak
// in the wind and drifting petals. This file paints; the stage moves.
import { mix, shade, type Ctx } from '../paint';
import { cel, type Tones } from './cel';
import { dabs, glow, grain, noiseTexture, waterfall, type Pal } from './painterly';
import {
  HAZE,
  TITLE_H,
  TITLE_W,
  dandelion,
  flower,
  fruitTree,
  gear,
  grapeVine,
  makeRng,
  pine,
  stone,
  volcano,
  type Rng,
} from './title';

export type SceneKind = 'title' | 'ending';

/** Something the stage draws live each frame, in design units, inside its layer's motion. */
export type Live = (ctx: Ctx, t: number, dt: number) => void;

export interface StageLayer {
  /** painted at `scale` device pixels per design unit; null for a purely live layer */
  canvas: HTMLCanvasElement | null;
  /** the canvas's rectangle in design units */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0 near (moves most with the camera) .. 1 far */
  depth: number;
  /** a slow float: amplitude (units), period (s), phase */
  bob?: [number, number, number];
  /** a steady horizontal drift (units/s, negative = with the wind, to the left), wrapping round */
  drift?: number;
  live?: Live;
  /** live drawing that goes on top of the canvas (the default is under nothing: drawn after) */
  name?: string;
}

export interface Scene {
  kind: SceneKind;
  layers: StageLayer[];
  sun: { x: number; y: number };
  /** sky colours for the stage's live sky effects */
  rays: string;
  /** what drifts in the air */
  petals: number;
  seeds: number;
  motes: number;
  /** the ending's slow nightfall */
  dusk: boolean;
}

// ------------------------------------------------------------------ layer helper

function layer(scale: number, x: number, y: number, w: number, h: number, depth: number, paint: (ctx: Ctx) => void, extra: Partial<StageLayer> = {}): StageLayer {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * scale));
  c.height = Math.max(1, Math.ceil(h * scale));
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
  paint(ctx);
  return { canvas: c, x, y, w, h, depth, ...extra };
}

// ------------------------------------------------------------------ clouds

/** Paint into a private canvas over a design-unit rectangle, then lay it down (so composite tricks stay local). */
function isolated(ctx: Ctx, x0: number, y0: number, w: number, h: number, draw: (c: Ctx) => void): void {
  const k = Math.hypot(ctx.getTransform().a, ctx.getTransform().b) || 1;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * k));
  c.height = Math.max(1, Math.ceil(h * k));
  const g = c.getContext('2d')!;
  g.scale(k, k);
  g.translate(-x0, -y0);
  draw(g);
  ctx.drawImage(c, x0, y0, w, h);
}

/**
 * A sunlit cumulus, painted like gouache: a lumpy silhouette of overlapping puffs in the shadow
 * tone, the lit body laid over it shifted toward the sun (leaving a crisp shadow crescent under
 * every lump), creamy highlights on the caps, a level shaded base and a golden rim on the sun side.
 */
function bigCloud(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng, depth: number, pal: CloudPal): void {
  const n = 6 + Math.floor(w / 60);
  const puffs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const hump = Math.sin(Math.PI * t) ** 0.8;
    const r = h * (0.26 + hump * 0.34) * (0.8 + rng() * 0.35);
    puffs.push([x - w / 2 + t * w + (rng() - 0.5) * w * 0.06, y - hump * h * 0.3 - r * 0.2, r]);
  }
  // the towering head: fewer, bigger lumps high in the middle
  for (let i = 0; i < Math.max(2, n / 3); i++) {
    const t = 0.25 + rng() * 0.5;
    const hump = Math.sin(Math.PI * t);
    const r = h * (0.24 + hump * 0.22) * (0.8 + rng() * 0.3);
    puffs.push([x - w / 2 + t * w, y - hump * h * 0.62 - r * 0.15, r]);
  }
  const d = (c: string) => mix(c, pal.haze, depth * 0.45);
  const toSun = (px: number) => Math.max(-1, Math.min(1, (pal.sunX - px) / 600));
  const pad = h * 0.9;
  isolated(ctx, x - w / 2 - pad, y - h * 1.4, w + pad * 2, h * 2.2, (g) => {
    const disc = (px: number, py: number, r: number, color: string, edge: number, a = 1) => {
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, shade(color, 0, a));
      gr.addColorStop(edge, shade(color, 0, a));
      gr.addColorStop(1, shade(color, 0, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(px, py, r, 0, Math.PI * 2);
      g.fill();
    };
    for (const [px, py, r] of puffs) disc(px, py, r, d(pal.shadow), 0.93);
    for (const [px, py, r] of puffs) disc(px + toSun(px) * r * 0.1, py - r * 0.16, r * 0.84, d(pal.body), 0.93);
    for (const [px, py, r] of puffs) disc(px + toSun(px) * r * 0.22, py - r * 0.36, r * 0.5, d(pal.lit), 0.55, 0.9);
    g.globalCompositeOperation = 'source-atop';
    // the level base in shade
    const base = g.createLinearGradient(0, y - h * 0.15, 0, y + h * 0.35);
    base.addColorStop(0, shade(d(pal.shadow), 0, 0));
    base.addColorStop(1, shade(d(pal.shadow), -0.05, 0.7));
    g.fillStyle = base;
    g.fillRect(x - w, y - h * 0.15, w * 2, h);
    // the sun shining through the edge facing it
    for (const [px, py, r] of puffs) {
      const ex = px + toSun(px) * r * 0.85;
      const gr = g.createRadialGradient(ex, py - r * 0.45, 0, ex, py - r * 0.45, r * 0.6);
      gr.addColorStop(0, shade(pal.rim, 0, 0.3));
      gr.addColorStop(1, shade(pal.rim, 0, 0));
      g.fillStyle = gr;
      g.fillRect(px - r * 2, py - r * 2, r * 4, r * 4);
    }
  });
}

interface CloudPal {
  haze: string;
  rim: string;
  shadow: string;
  body: string;
  lit: string;
  sunX: number;
}

/** A sea of cloud: rows of lumpy tops, small and hazy at the back, big in front, solid below. */
function cloudBank(ctx: Ctx, x0: number, x1: number, y: number, h: number, rng: Rng, depth: number, pal: CloudPal, step: number): void {
  const below = ctx.createLinearGradient(0, y + h * 0.2, 0, y + h * 2.6);
  below.addColorStop(0, mix(pal.body, pal.haze, depth * 0.5));
  below.addColorStop(1, mix(pal.shadow, pal.haze, depth * 0.3));
  ctx.fillStyle = below;
  ctx.fillRect(x0, y + h * 0.25, x1 - x0, h * 3);
  for (let row = 0; row < 3; row++) {
    const ry = y + row * h * 0.45;
    const sz = 0.6 + row * 0.3;
    for (let x = x0 + rng() * step * 0.5; x < x1; x += step * sz * (0.55 + rng() * 0.4))
      bigCloud(ctx, x, ry + (rng() - 0.5) * h * 0.2, step * sz * (1 + rng() * 0.6), h * sz * (0.8 + rng() * 0.5), rng, depth + (2 - row) * 0.08, pal);
  }
}

// ------------------------------------------------------------------ floating islands

interface Isle {
  x: number;
  top: number;
  w: number;
  depth: number;
  seed: number;
  ground?: 'grass' | 'snow' | 'blossom' | 'reef';
  root?: number;
  haze?: string;
}

/**
 * A floating island after the mockups: a grassy top seen a little from above, a thick turf lip
 * with moss dripping over it, and under it a deep mass of blocky sandstone columns, lit on the
 * left, cool in the shade on the right, banded with strata, stepping down to a ragged point, with
 * vines and roots hanging and a few stray rocks floating beneath.
 */
export function rockIsle(ctx: Ctx, o: Isle, tex: HTMLCanvasElement): { left: number; right: number; top: number; front: (x: number) => number } {
  const r = makeRng(o.seed);
  const { x, top, w } = o;
  const half = w / 2;
  const haze = o.haze ?? HAZE;
  const dz = (c: string, k = 0.75) => mix(c, haze, o.depth * k);
  const ry = Math.min(w * 0.07, 34);
  const lip = Math.max(6, w * 0.04);
  const rootH = w * (o.root ?? 0.6 + r() * 0.15);
  const front = (px: number) => {
    const u = Math.max(-1, Math.min(1, (px - x) / half));
    return top + ry * Math.sqrt(Math.max(0, 1 - u * u));
  };
  const snow = o.ground === 'snow';
  const rock = { light: dz('#f2d49a', 0.4), mid: dz('#c08e5e', 0.4), dark: dz('#7a5a5c', 0.4), line: dz('#4e3438', 0.4) };

  // ---- the rock mass: a cliff of layered sandstone under the turf, broken into a few broad
  // blocks that step down to a ragged point; lit warm on the left, shaded cool on the right
  const N = Math.max(5, Math.round(w / 52));
  const tipU = (r() - 0.5) * 0.4;
  const colsBottom: number[] = [];
  for (let i = 0; i < N; i++) {
    const u = -1 + (2 * (i + 0.5)) / N;
    const prof = Math.max(0, 1 - Math.abs(u - tipU) / (1 + Math.abs(tipU)));
    colsBottom.push(front(x + u * half) + lip + rootH * (0.16 + 0.84 * Math.pow(prof, 1.3)) * (0.85 + r() * 0.25));
  }
  const sil = new Path2D();
  sil.moveTo(x - half, front(x - half));
  for (let i = 0; i <= 24; i++) {
    const px = x - half + (i / 24) * w;
    sil.lineTo(px, front(px) + 1);
  }
  const edges: number[] = [];
  for (let i = 0; i <= N; i++) edges.push(x - half + (i / N) * w + (i > 0 && i < N ? (r() - 0.5) * (w / N) * 0.4 : 0));
  for (let i = N - 1; i >= 0; i--) {
    const cx0 = edges[i];
    const cx1 = edges[i + 1];
    const b = colsBottom[i];
    sil.lineTo(cx1, b - 6 - r() * 8);
    sil.lineTo(cx1 - (cx1 - cx0) * (0.3 + r() * 0.2), b + r() * 10);
    sil.lineTo(cx0 + (cx1 - cx0) * 0.12, b - r() * 6);
  }
  sil.closePath();
  ctx.save();
  ctx.clip(sil);
  const across = ctx.createLinearGradient(x - half, 0, x + half, 0);
  across.addColorStop(0, rock.light);
  across.addColorStop(0.35, mix(rock.light, rock.mid, 0.6));
  across.addColorStop(0.62, rock.mid);
  across.addColorStop(1, rock.dark);
  ctx.fillStyle = across;
  ctx.fillRect(x - half - 10, top - 10, w + 20, rootH * 2 + 40);
  // each block turns a little differently to the light
  for (let i = 0; i < N; i++) {
    const cx0 = edges[i];
    const cx1 = edges[i + 1];
    const cw = cx1 - cx0;
    ctx.fillStyle = r() < 0.5 ? shade(rock.light, 0.05, 0.22) : shade(rock.dark, 0, 0.16);
    ctx.fillRect(cx0, top, cw, rootH * 2);
    // a deep cleft between blocks, lit on the far lip
    ctx.fillStyle = shade(rock.line, 0, 0.55);
    ctx.fillRect(cx1 - 2.5, top, 3, rootH * 2);
    ctx.fillStyle = shade(rock.light, 0.15, 0.5);
    ctx.fillRect(cx1 + 0.5, top, 2, rootH * 2);
  }
  // strata: horizontal bands, each with a lit top edge and a shadowed underside
  let sy = front(x) + lip + 6;
  let band = 0;
  while (sy < top + rootH * 1.6) {
    const bh = rootH * (0.1 + r() * 0.09);
    ctx.fillStyle = band % 2 ? shade(rock.dark, 0, 0.16) : shade(rock.light, 0, 0.08);
    ctx.beginPath();
    ctx.moveTo(x - half - 10, sy);
    for (let px = x - half; px <= x + half + 10; px += 22) ctx.lineTo(px, sy + (r() - 0.5) * 3);
    ctx.lineTo(x + half + 10, sy + bh);
    for (let px = x + half; px >= x - half - 10; px -= 22) ctx.lineTo(px, sy + bh + (r() - 0.5) * 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shade(rock.line, 0, 0.4);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - half - 10, sy + bh);
    for (let px = x - half; px <= x + half + 10; px += 14) ctx.lineTo(px, sy + bh + (r() - 0.5) * 2.5);
    ctx.stroke();
    ctx.strokeStyle = shade(rock.light, 0.2, 0.35);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - half - 10, sy + bh + 2);
    for (let px = x - half; px <= x + half * 0.2; px += 14) ctx.lineTo(px, sy + bh + 2 + (r() - 0.5) * 2);
    ctx.stroke();
    sy += bh;
    band++;
  }
  // the underside turns away from the sky: cool shade downward, and reflected cloud light at the very bottom
  const under = ctx.createLinearGradient(0, top + rootH * 0.3, 0, top + rootH * 1.1);
  under.addColorStop(0, shade(rock.dark, 0, 0));
  under.addColorStop(0.8, shade(rock.dark, -0.1, 0.75));
  under.addColorStop(1, shade(mix(rock.dark, '#f0c8c0', 0.35), 0, 0.8));
  ctx.fillStyle = under;
  ctx.fillRect(x - half - 10, top, w + 20, rootH * 1.4);
  // the turf's cast shadow just under the lip
  const lipSh = ctx.createLinearGradient(0, front(x) + lip * 0.5, 0, front(x) + lip * 3);
  lipSh.addColorStop(0, 'rgba(50,30,40,0.4)');
  lipSh.addColorStop(1, 'rgba(50,30,40,0)');
  ctx.fillStyle = lipSh;
  ctx.fillRect(x - half - 10, top, w + 20, ry + lip * 4);
  grain(ctx, x - half - 10, top, w + 20, rootH * 1.3, tex, 0.35, 'overlay', 1);
  // vertical cracks down the faces
  ctx.strokeStyle = shade(rock.line, 0, 0.45);
  ctx.lineWidth = 1.3;
  for (let c = 0; c < N * 1.2; c++) {
    let cx = x - half + r() * w;
    let cy = front(cx) + lip + r() * rootH * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let k = 0; k < 3; k++) {
      cx += (r() - 0.5) * 7;
      cy += 8 + r() * 14;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = shade(rock.line, 0, 0.55);
  ctx.stroke(sil);
  ctx.restore();

  // stray rocks floating under the island
  for (let k = 0; k < 2 + Math.floor(r() * 2); k++) {
    const sx = x + (r() - 0.5) * w * 0.8;
    const sy = top + rootH * (0.9 + r() * 0.5);
    const sr = w * (0.018 + r() * 0.03);
    const p = new Path2D();
    p.moveTo(sx - sr, sy - sr * 0.4);
    p.lineTo(sx - sr * 0.3, sy - sr * 0.8);
    p.lineTo(sx + sr, sy - sr * 0.5);
    p.lineTo(sx + sr * 0.6, sy + sr * 0.3);
    p.lineTo(sx, sy + sr * 1.2);
    p.lineTo(sx - sr * 0.8, sy + sr * 0.4);
    p.closePath();
    cel(ctx, p, sx, sy, sr * 2, { light: rock.light, mid: rock.mid, dark: rock.dark, ink: 'transparent' }, { shadow: 0.4, light: 0, line: 0, texture: 0 });
  }

  // ---- roots and vines hanging from under the lip
  ctx.save();
  ctx.lineCap = 'round';
  const leafA = dz(snow ? '#9ab8a0' : '#78a646');
  const leafB = dz(snow ? '#c8dcd0' : '#a6d062');
  for (let i = 0; i < Math.round(w / 18); i++) {
    const vx = x - half * 0.94 + r() * w * 0.94;
    const vy = front(vx) + lip * 0.6;
    const len = rootH * (0.12 + r() * 0.6);
    const vine = r() < 0.7 && !snow;
    ctx.strokeStyle = vine ? dz('#4e7e34') : dz(snow ? '#7a7484' : '#6a4e38');
    ctx.lineWidth = vine ? 1.6 : 2.2;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.bezierCurveTo(vx + (r() - 0.5) * 16, vy + len * 0.4, vx + (r() - 0.5) * 22, vy + len * 0.7, vx + (r() - 0.5) * 12, vy + len);
    ctx.stroke();
    if (vine)
      for (let l = 0; l < len / 9; l++) {
        const ly = vy + l * 9 + 4;
        ctx.fillStyle = l % 2 ? leafA : leafB;
        ctx.beginPath();
        ctx.ellipse(vx + (l % 2 ? 3.5 : -3.5) + (r() - 0.5) * 3, ly, 4, 2, l % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  ctx.restore();

  // ---- the turf lip, with moss (or snow) dripping over the edge
  const capCol: Record<string, [string, string, string]> = {
    grass: ['#e2f29a', '#9ccc58', '#5a8e3c'],
    blossom: ['#eef6a8', '#a4d060', '#5e8e3c'],
    snow: ['#ffffff', '#eef3fb', '#b8c4dc'],
    reef: ['#bfe8d8', '#5ab8a8', '#2e7e86'],
  };
  const [cl, cm, cd] = capCol[o.ground ?? 'grass'];
  const lipPath = new Path2D();
  lipPath.moveTo(x - half - 2, front(x - half) - 2);
  for (let i = 0; i <= 30; i++) {
    const px = x - half + (i / 30) * w;
    lipPath.lineTo(px, front(px) - 1);
  }
  // the drips: irregular scallops hanging under the edge
  const drips = Math.round(w / 14);
  for (let i = drips; i >= 0; i--) {
    const px = x - half + (i / drips) * w;
    const sag = lip * (0.8 + r() * 0.9) + (r() < 0.25 ? lip * 1.2 : 0);
    lipPath.quadraticCurveTo(px + w / drips / 2, front(px) + sag + 4, px, front(px) + lip * 0.7);
  }
  lipPath.closePath();
  ctx.fillStyle = dz(cd);
  ctx.fill(lipPath);
  ctx.save();
  ctx.clip(lipPath);
  ctx.fillStyle = dz(mix(cm, cd, 0.4));
  for (let i = 0; i < w / 6; i++) {
    const px = x - half + r() * w;
    ctx.fillRect(px, front(px), 2, lip * 0.5 + r() * lip);
  }
  ctx.restore();

  // ---- the top: an ellipse of turf, lit toward the back, with brush texture and tufts
  const topP = new Path2D();
  topP.ellipse(x, top, half + 2, ry + 1, 0, 0, Math.PI * 2);
  const tg = ctx.createLinearGradient(0, top - ry, 0, top + ry);
  tg.addColorStop(0, dz(cl));
  tg.addColorStop(0.55, dz(cm));
  tg.addColorStop(1, dz(mix(cm, cd, 0.35)));
  ctx.fillStyle = tg;
  ctx.fill(topP);
  ctx.save();
  ctx.clip(topP);
  ctx.lineCap = 'round';
  for (let i = 0; i < w * 1.4; i++) {
    const gx = x - half + r() * w;
    const gy = top - ry + r() * ry * 2.2;
    const L = 3 + r() * 5;
    ctx.strokeStyle = r() < 0.5 ? dz(cl) : dz(mix(cm, cd, 0.3));
    ctx.globalAlpha = 0.25 + r() * 0.3;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + (r() - 0.5) * 3, gy - L);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (o.ground === 'blossom') dabs(ctx, r, Math.round(w * 0.12), { x: x - half * 0.6, y: top - ry * 0.2, w: w * 0.6, h: ry * 1.2 }, ['#ffd0e0', '#ffb8d0', '#ffe8f0'], [1.5, 3], 0, 3, 0.8);
  ctx.restore();
  // grass blades standing along the front edge and the far rim
  if (!snow) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < w / 3; i++) {
      const gx = x - half + r() * w;
      const back = r() < 0.4;
      const u = (gx - x) / half;
      const gy = back ? top - ry * Math.sqrt(Math.max(0, 1 - u * u)) + 2 : front(gx) + 1;
      ctx.strokeStyle = back ? dz(shade(cl, 0.12)) : dz(r() < 0.5 ? cm : cl);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (r() - 0.5) * 4, gy - 3 - r() * 6);
      ctx.stroke();
    }
    ctx.restore();
  }
  return { left: x - half, right: x + half, top, front };
}

// ------------------------------------------------------------------ props for the epilogue

const LEAVES: Pal = { lit: '#cfe678', base: '#6aa040', dark: '#346a30', rim: '#f4ffc0' };
const BLOSSOM: Pal = { lit: '#ffe4ee', base: '#f4a8c4', dark: '#c47098', rim: '#fff4f8' };

/** A red-capped mushroom with white spots. */
function mushroom(ctx: Ctx, x: number, ground: number, s: number, depth: number, haze: string): void {
  const d = (c: string) => mix(c, haze, depth * 0.6);
  const stem = new Path2D();
  stem.moveTo(x - 8 * s, ground);
  stem.quadraticCurveTo(x - 9 * s, ground - 14 * s, x - 6 * s, ground - 24 * s);
  stem.lineTo(x + 6 * s, ground - 24 * s);
  stem.quadraticCurveTo(x + 9 * s, ground - 14 * s, x + 8 * s, ground);
  stem.closePath();
  cel(ctx, stem, x, ground - 12 * s, 24 * s, { light: d('#fffaf0'), mid: d('#ece0cc'), dark: d('#b8a898'), ink: d('#8a7a6a') }, { shadow: 0.3, light: 0.1, line: 0.8 * s, texture: 0 });
  const cap = new Path2D();
  cap.moveTo(x - 24 * s, ground - 20 * s);
  cap.bezierCurveTo(x - 24 * s, ground - 46 * s, x + 24 * s, ground - 46 * s, x + 24 * s, ground - 20 * s);
  cap.quadraticCurveTo(x, ground - 16 * s, x - 24 * s, ground - 20 * s);
  cel(ctx, cap, x, ground - 30 * s, 48 * s, { light: d('#ff8a7a'), mid: d('#e0443a'), dark: d('#9a2a3a'), ink: d('#6a1a2a') }, { shadow: 0.25, light: 0.15, line: 0.9 * s, texture: 0.2 });
  ctx.fillStyle = d('#fff8f0');
  for (const [dx, dy, rr] of [[-12, -30, 4], [2, -38, 3.5], [12, -28, 4.5], [-2, -26, 2.5]] as const) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, ground + dy * s, rr * s, rr * 0.7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A stone factory in cel tones: a long shed with arched windows and three tall stacks. */
function factoryCel(ctx: Ctx, x: number, ground: number, s: number, depth: number, haze: string): { stacks: [number, number][] } {
  const d = (c: string) => mix(c, haze, depth * 0.6);
  const stone: Tones = { light: d('#e8dcc4'), mid: d('#b0a088'), dark: d('#7a6a70'), ink: d('#5a4a50') };
  const stacks: [number, number][] = [];
  for (const [dx, h, wd] of [[-40, 120, 14], [-16, 140, 16], [10, 108, 13]] as const) {
    const p = new Path2D();
    p.rect(x + (dx - wd / 2) * s, ground - h * s, wd * s, h * s);
    cel(ctx, p, x + dx * s, ground - h * s * 0.5, wd * s * 2, stone, { shadow: 0.2, light: 0.15, line: 0.9, texture: 0.2 });
    ctx.fillStyle = d('#6a5a5a');
    ctx.fillRect(x + (dx - wd / 2 - 2) * s, ground - h * s - 4 * s, (wd + 4) * s, 5 * s);
    stacks.push([x + dx * s, ground - h * s - 4 * s]);
  }
  const shed = new Path2D();
  shed.moveTo(x - 70 * s, ground);
  shed.lineTo(x - 70 * s, ground - 54 * s);
  shed.lineTo(x - 30 * s, ground - 72 * s);
  shed.lineTo(x + 10 * s, ground - 54 * s);
  shed.lineTo(x + 50 * s, ground - 72 * s);
  shed.lineTo(x + 76 * s, ground - 54 * s);
  shed.lineTo(x + 76 * s, ground);
  shed.closePath();
  cel(ctx, shed, x, ground - 36 * s, 150 * s, stone, { shadow: 0.12, light: 0.08, line: 1, texture: 0.4 });
  ctx.fillStyle = d('#5a4a52');
  for (let i = 0; i < 5; i++) {
    const wx = x + (-58 + i * 26) * s;
    ctx.beginPath();
    ctx.moveTo(wx, ground - 10 * s);
    ctx.lineTo(wx, ground - 32 * s);
    ctx.arc(wx + 7 * s, ground - 32 * s, 7 * s, Math.PI, 0);
    ctx.lineTo(wx + 14 * s, ground - 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d('#ffd890');
    ctx.fillRect(wx + 3 * s, ground - 22 * s, 8 * s, 8 * s);
    ctx.fillStyle = d('#5a4a52');
  }
  // a gear on the gable
  ctx.fillStyle = d('#8a7a60');
  ctx.beginPath();
  ctx.arc(x + 50 * s, ground - 40 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d('#5a4a52');
  ctx.beginPath();
  ctx.arc(x + 50 * s, ground - 40 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  return { stacks };
}

/** A snowy mountain with a cable car; returns the cable for the live cabins. */
function snowMountain(ctx: Ctx, x: number, ground: number, s: number, depth: number, haze: string): { a: [number, number]; c: [number, number]; b: [number, number] } {
  const d = (c: string) => mix(c, haze, depth * 0.5);
  const m = new Path2D();
  m.moveTo(x - 190 * s, ground);
  m.lineTo(x - 120 * s, ground - 70 * s);
  m.lineTo(x - 80 * s, ground - 84 * s);
  m.lineTo(x - 30 * s, ground - 140 * s);
  m.quadraticCurveTo(x, ground - 160 * s, x + 24 * s, ground - 142 * s);
  m.lineTo(x + 90 * s, ground - 80 * s);
  m.lineTo(x + 200 * s, ground);
  m.closePath();
  cel(ctx, m, x - 30 * s, ground - 80 * s, 180 * s, { light: d('#ffffff'), mid: d('#e2e8f6'), dark: d('#9ea8cc'), ink: d('#7a84aa') }, { shadow: 0.35, light: 0.08, line: 1, texture: 0.4 });
  // rock showing through the snow on the shaded face
  ctx.save();
  ctx.clip(m);
  ctx.fillStyle = d('#8a8aa6');
  for (const [dx, dy, rw] of [[40, -90, 22], [70, -50, 30], [-60, -40, 26]] as const) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, ground + dy * s, rw * s, 6 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 4; i++) pine(ctx, x - 140 * s + i * 24 * s, ground, 0.4 * s, depth, true);
  const pylon = (px: number, py: number, h: number) => {
    ctx.strokeStyle = d('#4a3a40');
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(px - 9 * s, py);
    ctx.lineTo(px - 2 * s, py - h);
    ctx.lineTo(px + 2 * s, py - h);
    ctx.lineTo(px + 9 * s, py);
    for (let k = 1; k < 5; k++) {
      const yy = py - (h * k) / 5;
      const ww = 9 * s - (7 * s * k) / 5;
      ctx.moveTo(px - ww, yy);
      ctx.lineTo(px + ww, yy - h / 5);
    }
    ctx.moveTo(px - 12 * s, py - h);
    ctx.lineTo(px + 12 * s, py - h);
    ctx.stroke();
  };
  const a: [number, number] = [x - 200 * s, ground - 78 * s];
  const b: [number, number] = [x + 10 * s, ground - 196 * s];
  pylon(a[0], ground, 78 * s);
  pylon(b[0], ground - 146 * s, 50 * s);
  const c: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26 * s];
  ctx.strokeStyle = d('#3a2e34');
  ctx.lineWidth = 1.3 * s;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  ctx.stroke();
  return { a, c, b };
}

/** A palm with a curving ringed trunk and a crown of drooping, cel-lit fronds. */
function palmCel(ctx: Ctx, x: number, ground: number, s: number, lean: number, depth: number, haze: string): void {
  const d = (c: string) => mix(c, haze, depth * 0.6);
  const tx = x + lean * 30 * s;
  const ty = ground - 96 * s;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const t0 = i / 12;
    const t1 = (i + 1) / 12;
    const px = (t: number) => x + (tx - x) * t + Math.sin(t * Math.PI) * lean * 10 * s;
    const py = (t: number) => ground + (ty - ground) * t;
    ctx.strokeStyle = d(i % 2 ? '#9a7a54' : '#7e5e3e');
    ctx.lineWidth = (7 - t0 * 2.5) * s;
    ctx.beginPath();
    ctx.moveTo(px(t0), py(t0));
    ctx.lineTo(px(t1), py(t1));
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.5;
    const len = (42 + (i % 2) * 8) * s;
    const ex = tx + Math.cos(a) * len;
    const ey = ty + Math.sin(a) * len * 0.45 + 16 * s;
    const f = new Path2D();
    f.moveTo(tx, ty);
    f.quadraticCurveTo((tx + ex) / 2, ty - 18 * s, ex, ey);
    f.quadraticCurveTo((tx + ex) / 2, ty - 6 * s, tx, ty + 3 * s);
    ctx.fillStyle = d(i < 3 ? '#8aba50' : i < 5 ? '#5e9a3e' : '#3e7434');
    ctx.fill(f);
  }
  ctx.fillStyle = d('#6a4a2e');
  ctx.beginPath();
  ctx.arc(tx, ty + 4 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
}

/** A cluster of tall glowing crystals, each faceted light/shade. */
function crystalCluster2(ctx: Ctx, x: number, ground: number, s: number, depth: number, haze: string): void {
  const d = (c: string) => mix(c, haze, depth * 0.4);
  glow(ctx, x, ground - 60 * s, 110 * s, '#f0d8ff', 0.45);
  for (const [dx, h, w, a, c1, c2, c3] of [
    [-30, 70, 18, -0.35, '#e8d8ff', '#b098e0', '#7a68b0'],
    [24, 64, 16, 0.35, '#d8f2ff', '#8cc0e8', '#5a88b8'],
    [-8, 124, 26, -0.05, '#ffe8f6', '#e0a8d8', '#a070b0'],
    [10, 92, 20, 0.12, '#f0e4ff', '#c0a8f0', '#8a70c0'],
    [-46, 40, 12, -0.6, '#d8f2ff', '#8cc0e8', '#5a88b8'],
  ] as const) {
    ctx.save();
    ctx.translate(x + dx * s, ground);
    ctx.rotate(a);
    const W = w * s;
    const H = h * s;
    const body = new Path2D();
    body.moveTo(-W / 2, 0);
    body.lineTo(-W / 2, -H * 0.78);
    body.lineTo(0, -H);
    body.lineTo(W / 2, -H * 0.78);
    body.lineTo(W / 2, 0);
    body.closePath();
    ctx.fillStyle = d(c2);
    ctx.fill(body);
    ctx.fillStyle = d(c1);
    ctx.beginPath();
    ctx.moveTo(-W / 2, 0);
    ctx.lineTo(-W / 2, -H * 0.78);
    ctx.lineTo(0, -H);
    ctx.lineTo(-W * 0.05, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d(c3);
    ctx.beginPath();
    ctx.moveTo(W * 0.22, 0);
    ctx.lineTo(W * 0.22, -H * 0.84);
    ctx.lineTo(W / 2, -H * 0.78);
    ctx.lineTo(W / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-W * 0.32, -H * 0.1);
    ctx.lineTo(-W * 0.32, -H * 0.72);
    ctx.stroke();
    ctx.restore();
  }
}

/** A reef garden: fan corals, tube sponges and round brain corals in warm sea colours. */
function reef(ctx: Ctx, x: number, ground: number, s: number, depth: number, haze: string, rng: Rng): void {
  const d = (c: string) => mix(c, haze, depth * 0.5);
  // tube sponges
  for (const [dx, h, wd, c] of [[60, 90, 16, '#e8904a'], [80, 120, 18, '#f0a050'], [100, 70, 14, '#d87a40'], [-70, 60, 12, '#c070b0']] as const) {
    const p = new Path2D();
    p.roundRect(x + (dx - wd / 2) * s, ground - h * s, wd * s, h * s, 6 * s);
    cel(ctx, p, x + dx * s, ground - h * s * 0.5, wd * 2 * s, { light: d(mix(c, '#fff0d0', 0.35)), mid: d(c), dark: d(shade(c, -0.3)), ink: d(shade(c, -0.5)) }, { shadow: 0.25, light: 0.2, line: 0.8, texture: 0 });
    ctx.fillStyle = d(shade(c, -0.45));
    ctx.beginPath();
    ctx.ellipse(x + dx * s, ground - h * s + 3 * s, wd * 0.38 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // branching corals
  const branch = (bx: number, by: number, a: number, len: number, dd: number, c: string, wdt: number): void => {
    const ex = bx + Math.sin(a) * len;
    const ey = by - Math.cos(a) * len;
    ctx.strokeStyle = c;
    ctx.lineCap = 'round';
    ctx.lineWidth = wdt * (1 + dd * 0.6);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + (rng() - 0.5) * len * 0.4, (by + ey) / 2, ex, ey);
    ctx.stroke();
    if (dd > 0) {
      branch(ex, ey, a - 0.45 - rng() * 0.2, len * 0.72, dd - 1, c, wdt);
      branch(ex, ey, a + 0.4 + rng() * 0.2, len * 0.72, dd - 1, c, wdt);
    }
  };
  for (const [dx, c, l] of [[-30, '#f07a8a', 30], [0, '#ff9a7a', 26], [-100, '#b088e0', 24], [130, '#f06a8a', 22]] as const) {
    branch(x + dx * s, ground, -0.1, l * s, 3, d(c), 2.2 * s);
    branch(x + dx * s - 1.5 * s, ground, -0.1, l * s, 3, d(mix(c, '#ffffff', 0.4)), 0.8 * s);
  }
  // brain corals
  for (const [dx, rr, c] of [[30, 16, '#e8b060'], [-50, 12, '#d88ab0'], [150, 14, '#a0d0a0']] as const) {
    const p = new Path2D();
    p.ellipse(x + dx * s, ground - rr * 0.6 * s, rr * s, rr * 0.7 * s, 0, Math.PI, 0);
    p.closePath();
    cel(ctx, p, x + dx * s, ground - rr * 0.5 * s, rr * 2 * s, { light: d(mix(c, '#fff4e0', 0.4)), mid: d(c), dark: d(shade(c, -0.3)), ink: d(shade(c, -0.5)) }, { shadow: 0.3, light: 0.15, line: 0.8, texture: 0.5 });
  }
}

// ------------------------------------------------------------------ the hill

function hillPaint(ctx: Ctx, rng: Rng, tex: HTMLCanvasElement, warm: string): void {
  const p = new Path2D();
  p.moveTo(-60, 640);
  p.bezierCurveTo(380, 580, 760, 610, 1000, 646);
  p.bezierCurveTo(1300, 690, 1650, 650, 2060, 610);
  p.lineTo(2060, TITLE_H + 40);
  p.lineTo(-60, TITLE_H + 40);
  p.closePath();
  ctx.save();
  ctx.clip(p);
  const g = ctx.createLinearGradient(0, 580, 0, TITLE_H);
  g.addColorStop(0, '#c4e276');
  g.addColorStop(0.22, '#94c656');
  g.addColorStop(0.65, '#5e9a3e');
  g.addColorStop(1, '#3a6e30');
  ctx.fillStyle = g;
  ctx.fillRect(-60, 560, TITLE_W + 120, TITLE_H);
  grain(ctx, -60, 560, TITLE_W + 120, TITLE_H - 520, tex, 0.2, 'overlay', 2);
  // the brow of the hill, catching the low sun
  const rim = ctx.createLinearGradient(0, 590, 0, 720);
  rim.addColorStop(0, shade(warm, 0, 0.6));
  rim.addColorStop(1, shade(warm, 0, 0));
  ctx.fillStyle = rim;
  ctx.fillRect(-60, 570, TITLE_W + 120, 160);
  // soft cloud shadows drifting over the grass
  ctx.fillStyle = 'rgba(40,80,40,0.12)';
  for (const [cx, cy, rx] of [[260, 820, 320], [1500, 860, 380], [880, 760, 200]] as const) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, rx * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 6400; i++) {
    const gx = -60 + rng() * (TITLE_W + 120);
    const gy = 610 + Math.pow(rng(), 0.8) * (TITLE_H - 590);
    const near = Math.max(0, (gy - 610) / (TITLE_H - 610));
    const len = 6 + near * 32 + rng() * 10;
    const lean = (rng() - 0.55) * len * 0.6;
    ctx.strokeStyle = rng() < 0.3 ? mix('#e0f49a', '#6aa040', near) : mix('#90c656', '#2c682a', near * 0.8 + rng() * 0.2);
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

function flowerDrifts(ctx: Ctx, rng: Rng, avoid: [number, number]): void {
  const kinds: [string, string][] = [
    ['#ffffff', '#ffcf3a'],
    ['#ffe04a', '#e0a020'],
    ['#ff9ac0', '#ffe080'],
    ['#ffb070', '#ffe080'],
    ['#c8b8ff', '#ffe080'],
  ];
  for (let d = 0; d < 34; d++) {
    const cx = rng() * TITLE_W;
    const cy = 690 + rng() * 210;
    if (Math.abs(cx - avoid[0]) < avoid[1] && cy > 760) continue;
    const [petal, centre] = kinds[d % kinds.length];
    for (let i = 0; i < 7; i++) {
      const fy = cy + (rng() - 0.5) * 40;
      flower(ctx, cx + (rng() - 0.5) * 100, fy, 3 + ((fy - 650) / 270) * 7, petal, centre, rng);
    }
  }
}

/** A gnarled old root running in from the corner, mossy on top (the epilogue's foreground). */
function oldRoot(ctx: Ctx): void {
  ctx.save();
  ctx.translate(230, -40);
  const p = new Path2D();
  p.moveTo(-60, 820);
  p.bezierCurveTo(60, 780, 160, 800, 240, 850);
  p.bezierCurveTo(300, 880, 380, 880, 440, 930);
  p.lineTo(300, 940);
  p.bezierCurveTo(240, 900, 160, 880, 80, 900);
  p.lineTo(-60, 940);
  p.closePath();
  cel(ctx, p, 150, 860, 260, { light: '#b08a64', mid: '#7a5638', dark: '#4e3628', ink: '#3a2618' }, { shadow: 0.12, light: 0.06, line: 1.6, texture: 0.6 });
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = 'rgba(120,180,70,0.9)';
  dabs(ctx, makeRng(7), 120, { x: -60, y: 770, w: 420, h: 60 }, ['#8aba4a', '#a8d060', '#6a9a3a'], [6, 14], 0.2, 0.8, 0.85);
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ Vooo from behind

const GREEN: Tones = { light: '#8cc65e', mid: '#4e8e3e', dark: '#2a5a34', ink: '#1c3e24' };

/**
 * Vooo's body from behind, without his cloak and his hood's point (they move in the wind, so the
 * stage draws them live): sturdy boots, dark breeches, a mustard tunic belted at the waist with a
 * pouch on the right hip, a linen undersleeve and a leather bracer on the free right arm.
 * Local units: feet at (0, 0), up is negative; about 430 tall.
 */
function heroBody(ctx: Ctx, rimCol: string): void {
  const form = (p: Path2D, t: Tones, size: number, cx: number, cy: number, line = 1.4) => cel(ctx, p, cx, cy, size, t, { shadow: 0.26, light: 0.12, line, texture: 0.5 });
  const boots: Tones = { light: '#b88452', mid: '#845434', dark: '#553524', ink: '#3a2218' };
  const breeches: Tones = { light: '#7a6656', mid: '#56463c', dark: '#352a2a', ink: '#241c1e' };
  const tunic: Tones = { light: '#f2c878', mid: '#cc9444', dark: '#8e5e2e', ink: '#5a3a1c' };
  const leather: Tones = { light: '#a8744a', mid: '#7a5034', dark: '#4e3224', ink: '#34201a' };
  const linen: Tones = { light: '#fffaf0', mid: '#ece2d0', dark: '#bcae98', ink: '#6a5a4a' };
  const P = (d: string) => new Path2D(d);
  const rim = (p: Path2D, a = 0.5, w = 3) => {
    ctx.save();
    ctx.clip(p);
    ctx.strokeStyle = shade(rimCol, 0, a);
    ctx.lineWidth = w * 2;
    ctx.translate(-w, w * 0.7);
    ctx.stroke(p);
    ctx.restore();
  };
  // the shadow on the grass, long toward us (the sun is ahead of him)
  const sh = ctx.createRadialGradient(0, 4, 4, 0, 4, 120);
  sh.addColorStop(0, 'rgba(24,54,30,0.5)');
  sh.addColorStop(1, 'rgba(24,54,30,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(-4, 8, 120, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // legs and boots, feet a little apart
  for (const side of [-1, 1]) {
    const lx = side * 21;
    form(P(`M${lx - 15} -188 L${lx + 15} -188 Q${lx + 17} -150 ${lx + 14} -112 L${lx - 14} -112 Q${lx - 17} -150 ${lx - 15} -188 Z`), breeches, 70, lx, -150);
    const toe = side * 6;
    const boot = P(`M${lx - 18} -122 L${lx + 18} -122 Q${lx + 21} -60 ${lx + 20} -24 Q${lx + 26 + toe} -10 ${lx + 24 + toe} 2 L${lx - 24 + toe} 2 Q${lx - 26 + toe} -10 ${lx - 20} -24 Q${lx - 21} -60 ${lx - 18} -122 Z`);
    form(boot, boots, 90, lx, -60, 1.6);
    rim(boot, 0.35);
    // the turned-down cuff, a strap, and the heel
    form(P(`M${lx - 21} -132 Q${lx} -138 ${lx + 21} -132 L${lx + 20} -110 Q${lx} -114 ${lx - 20} -110 Z`), boots, 24, lx, -122);
    ctx.fillStyle = '#3e2618';
    ctx.fillRect(lx - 24 + side * 6, -4, 48, 7);
    ctx.strokeStyle = 'rgba(52,32,24,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx - 18, -70);
    ctx.quadraticCurveTo(lx, -66, lx + 18, -70);
    ctx.stroke();
  }
  // the tunic's skirt, flaring a little, split at the back
  const skirt = P('M-52 -240 L52 -240 Q60 -200 64 -168 Q30 -160 4 -166 L0 -176 L-4 -166 Q-30 -160 -64 -168 Q-60 -200 -52 -240 Z');
  form(skirt, tunic, 90, 0, -205);
  rim(skirt, 0.35);
  // the back of the tunic
  const torso = P('M-58 -328 Q0 -342 58 -328 Q66 -286 54 -236 Q0 -228 -54 -236 Q-66 -286 -58 -328 Z');
  form(torso, tunic, 120, 0, -284);
  rim(torso, 0.4);
  // a crease or two in the cloth
  ctx.strokeStyle = 'rgba(110,70,30,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, -320);
  ctx.quadraticCurveTo(34, -290, 28, -250);
  ctx.moveTo(40, -236);
  ctx.quadraticCurveTo(46, -210, 50, -176);
  ctx.stroke();
  // belt and pouch
  form(P('M-56 -250 Q0 -242 56 -250 L57 -232 Q0 -224 -57 -232 Z'), leather, 30, 0, -240, 1.3);
  form(P('M30 -248 L64 -250 L66 -206 Q62 -198 54 -198 L36 -198 Q30 -200 30 -208 Z'), leather, 40, 48, -222, 1.4);
  form(P('M29 -250 L65 -252 L64 -230 Q48 -222 30 -230 Z'), { light: '#c08a58', mid: '#8a5c3a', dark: '#5a3a28', ink: '#34201a' }, 26, 46, -240, 1.2);
  ctx.fillStyle = '#e8b850';
  ctx.beginPath();
  ctx.arc(47, -232, 3, 0, Math.PI * 2);
  ctx.fill();
  // the free right arm: a short tunic sleeve, the linen undersleeve, a bracer and a glove
  form(P('M50 -330 L78 -318 Q82 -300 80 -282 L56 -278 Z'), tunic, 50, 66, -304);
  form(P('M60 -282 L80 -284 Q83 -262 81 -246 L62 -244 Q59 -262 60 -282 Z'), { ...linen, light: '#f4ead8', mid: '#d8ccb6' }, 30, 76, -258);
  form(P('M58 -250 L84 -252 Q86 -228 84 -210 L60 -208 Q57 -230 58 -250 Z'), leather, 40, 71, -230);
  const fist = new Path2D();
  fist.ellipse(72, -198, 13, 14, 0.1, 0, Math.PI * 2);
  form(fist, { light: '#c08a58', mid: '#8a5c3a', dark: '#5a3a28', ink: '#34201a' }, 26, 72, -198);
  rim(fist, 0.4, 2);
  // the left glove, just showing under the cloak
  const lfist = new Path2D();
  lfist.ellipse(-70, -200, 12, 13, -0.1, 0, Math.PI * 2);
  form(lfist, { light: '#c08a58', mid: '#8a5c3a', dark: '#5a3a28', ink: '#34201a' }, 24, -70, -200);
}

/** The hood seen from behind: a rounded cowl over the head, its collar spread over the shoulders. */
function heroHood(ctx: Ctx, rimCol: string): void {
  const collar = new Path2D('M-66 -318 Q-58 -344 -20 -350 Q20 -352 58 -342 Q74 -330 68 -312 Q34 -300 0 -304 Q-36 -300 -66 -318 Z');
  cel(ctx, collar, 0, -326, 120, { light: '#6aa24c', mid: '#468a3a', dark: '#2a5a34', ink: '#1c3e24' }, { shadow: 0.2, light: 0, line: 1.5, texture: 0.4 });
  const hood = new Path2D('M-50 -334 Q-66 -372 -48 -404 Q-30 -432 -4 -434 Q40 -432 54 -392 Q62 -356 48 -334 Q0 -322 -50 -334 Z');
  cel(ctx, hood, 0, -380, 120, GREEN, { shadow: 0.3, light: 0, line: 1.6, texture: 0.5 });
  ctx.save();
  ctx.clip(hood);
  // soft folds gathering toward the point, and the deep shade where the hood meets the collar
  ctx.strokeStyle = 'rgba(28,62,36,0.3)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(30, -350);
  ctx.quadraticCurveTo(10, -390, -30, -410);
  ctx.moveTo(40, -380);
  ctx.quadraticCurveTo(20, -410, -10, -424);
  ctx.stroke();
  ctx.fillStyle = 'rgba(22,52,32,0.3)';
  ctx.fillRect(-70, -346, 140, 16);
  // the sun's rim on the hood's far edge
  ctx.strokeStyle = shade(rimCol, 0, 0.55);
  ctx.lineWidth = 7;
  ctx.translate(-3, 2);
  ctx.stroke(hood);
  ctx.restore();
}

/** The live wind: a slow swell with quicker gusts on it (0.5 .. 1.3). */
export function wind(t: number): number {
  return 0.85 + 0.22 * Math.sin(t * 0.41) + 0.14 * Math.sin(t * 1.27 + 1) + 0.08 * Math.sin(t * 2.9);
}

/**
 * The cloak, drawn live: hung from both shoulders, it falls to his thighs on the right and is
 * lifted off to the left by the wind, its hem rippling. Light rim along the top, deep shade under
 * the billow, folds that follow the pull of the wind.
 */
function drawCloak(ctx: Ctx, t: number, rimCol: string): void {
  const W = wind(t);
  const wave = (i: number, amp: number, sp = 2.2) => Math.sin(t * sp - i * 0.9) * amp * W;
  const lift = (W - 0.85) * 36;
  // it hangs from both shoulders, falls off the right one (the tunic shows there) and streams
  // off to the left at the hips, its hem rippling from the body out to the tip
  const tip: [number, number] = [-236 - lift * 0.4 + wave(5, 6), -262 + wave(5, 16) - lift];
  const p = new Path2D();
  p.moveTo(-64, -332);
  p.quadraticCurveTo(-4, -350, 52, -334);
  // down the back, falling away from the right shoulder
  p.quadraticCurveTo(46, -300, 24, -272);
  p.quadraticCurveTo(6, -246, -2, -214 + wave(0, 2));
  // the hem, rippling outward
  p.quadraticCurveTo(-30, -196 + wave(1, 4), -66, -202 + wave(1.5, 5));
  p.quadraticCurveTo(-104, -186 + wave(2, 8), -142, -214 + wave(3, 10) - lift * 0.3);
  p.quadraticCurveTo(-180, -214 + wave(3.6, 13), -204, -240 + wave(4.2, 14) - lift * 0.6);
  p.quadraticCurveTo(-220, -246 + wave(4.6, 15), tip[0], tip[1]);
  // back along the top of the billow to the left shoulder
  p.quadraticCurveTo(-196, -282 + wave(4.4, 12) - lift * 0.6, -160, -290 + wave(3.6, 8) - lift * 0.3);
  p.quadraticCurveTo(-112, -300 + wave(2.6, 4), -78, -318);
  p.quadraticCurveTo(-70, -328, -64, -332);
  p.closePath();
  ctx.fillStyle = GREEN.mid;
  ctx.fill(p);
  ctx.save();
  ctx.clip(p);
  // the underside of the billow, turned toward us and in shade
  ctx.fillStyle = GREEN.dark;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(-60, -206 + wave(1.5, 5));
  ctx.quadraticCurveTo(-104, -190 + wave(2, 8), -142, -216 + wave(3, 10) - lift * 0.3);
  ctx.quadraticCurveTo(-190, -224 + wave(3.8, 13), tip[0], tip[1]);
  ctx.quadraticCurveTo(-180, -246 + wave(4, 10), -140, -240 + wave(3, 8));
  ctx.quadraticCurveTo(-100, -232 + wave(2, 6), -60, -224);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // the lit top of the cloak, across the shoulders and along the billow
  ctx.fillStyle = GREEN.light;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(-64, -336);
  ctx.quadraticCurveTo(-4, -354, 52, -338);
  ctx.quadraticCurveTo(30, -318, -10, -314);
  ctx.quadraticCurveTo(-80, -306, -150, -286 + wave(3.6, 8) - lift * 0.3);
  ctx.quadraticCurveTo(-196, -276 + wave(4.4, 12) - lift * 0.6, tip[0] + 6, tip[1] - 2);
  ctx.quadraticCurveTo(-196, -292 + wave(4.4, 12) - lift * 0.6, -160, -296 + wave(3.6, 8) - lift * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // a few long folds, pulled by the wind toward the tip
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const sx = 20 - i * 30;
    const ex = -70 - i * 52;
    const ey = -206 - i * 10 + wave(1.5 + i, 6 + i * 3);
    ctx.strokeStyle = 'rgba(24,58,32,0.38)';
    ctx.lineWidth = 6 - i;
    ctx.beginPath();
    ctx.moveTo(sx, -318);
    ctx.quadraticCurveTo((sx + ex) / 2 + 10, (ey - 318) / 2 + 30 + wave(i, 4), ex, ey);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(196,236,150,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 9, -318);
    ctx.quadraticCurveTo((sx + ex) / 2 + 19, (ey - 318) / 2 + 28 + wave(i, 4), ex + 10, ey - 6);
    ctx.stroke();
  }
  // the low sun along every edge facing it
  ctx.strokeStyle = shade(rimCol, 0, 0.55);
  ctx.lineWidth = 6;
  ctx.translate(-2, 3);
  ctx.stroke(p);
  ctx.restore();
  ctx.strokeStyle = GREEN.ink;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke(p);
}

/** The hood's long soft point, flopping back and to the left and lifting in the gusts. */
function drawHoodTip(ctx: Ctx, t: number, rimCol: string): void {
  const W = wind(t);
  const s1 = Math.sin(t * 2.7) * 4 * W;
  const s2 = Math.sin(t * 2.7 - 1.2) * 9 * W;
  const reach = 74 + W * 34;
  const tipX = -36 - reach;
  const tipY = -398 + s2 - (W - 0.85) * 26;
  const p = new Path2D();
  p.moveTo(-6, -432);
  p.quadraticCurveTo(-40, -436 + s1, tipX + 26, tipY - 6);
  p.quadraticCurveTo(tipX + 4, tipY - 2, tipX, tipY + 2);
  p.quadraticCurveTo(tipX + 26, tipY + 12 + s1 * 0.5, -40, -378 + s1 * 0.4);
  p.quadraticCurveTo(-50, -400, -6, -432);
  p.closePath();
  ctx.fillStyle = GREEN.mid;
  ctx.fill(p);
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = GREEN.dark;
  ctx.globalAlpha = 0.7;
  ctx.translate(3, 12);
  ctx.fill(p);
  ctx.restore();
  ctx.save();
  ctx.clip(p);
  ctx.strokeStyle = shade(rimCol, 0, 0.5);
  ctx.lineWidth = 5;
  ctx.translate(-1, 3);
  ctx.stroke(p);
  ctx.restore();
  ctx.strokeStyle = GREEN.ink;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.stroke(p);
}

// ------------------------------------------------------------------ live effects

const sprites = new Map<string, HTMLCanvasElement>();
/** A soft round sprite (cached): drawn scaled with drawImage, far cheaper per frame than a gradient. */
export function softSprite(inner: string, outer: string, offset = 0): HTMLCanvasElement {
  const key = inner + outer + offset;
  let c = sprites.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d')!;
    const o = offset * 48;
    const gr = g.createRadialGradient(48 - o * 0.3, 48 - o * 0.35, 4, 48, 48, 48);
    gr.addColorStop(0, shade(inner, 0, 1));
    gr.addColorStop(0.55, shade(outer === inner ? inner : mix(inner, outer, 0.5), 0, outer === inner ? 0.45 : 0.9));
    gr.addColorStop(1, shade(outer, 0, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    sprites.set(key, c);
  }
  return c;
}
function blit(ctx: Ctx, sp: HTMLCanvasElement, x: number, y: number, r: number, a: number): void {
  if (a <= 0.005) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(sp, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/** A waterfall's live water: bright streaks sliding down, and mist puffing at its foot. */
function liveFall(x: number, top: number, bottom: number, w: number, tint: string): Live {
  const r = makeRng(Math.round(x * 3 + top));
  const streaks = Array.from({ length: Math.round(w / 3) + 6 }, () => ({ u: r() - 0.5, off: r(), len: 0.08 + r() * 0.14, sp: 0.35 + r() * 0.3, wd: 0.8 + r() * 1.8 }));
  const mist = Array.from({ length: 7 }, () => ({ off: r(), dx: (r() - 0.5) * w * 1.6, sp: 0.18 + r() * 0.12, rr: w * (0.6 + r() * 0.6) }));
  const H = bottom - top;
  return (ctx, t) => {
    ctx.save();
    ctx.lineCap = 'round';
    for (const s of streaks) {
      const v = (s.off + t * s.sp) % 1;
      const y0 = top + v * H;
      const y1 = Math.min(bottom, y0 + s.len * H);
      const spread = 1 + (v * 0.24);
      const sx = x + s.u * w * spread;
      ctx.strokeStyle = shade(tint, 0.5, 0.55 * Math.sin(v * Math.PI));
      ctx.lineWidth = s.wd;
      ctx.beginPath();
      ctx.moveTo(sx, y0);
      ctx.lineTo(sx + s.u * w * 0.24 * s.len, y1);
      ctx.stroke();
    }
    for (const m of mist) {
      const v = (m.off + t * m.sp) % 1;
      const mx = x + m.dx * (0.6 + v * 0.6);
      const my = bottom - v * w * 1.2;
      blit(ctx, softSprite('#fffcf4', '#fffcf4'), mx, my, m.rr * (0.7 + v * 0.6), 0.6 * Math.sin(v * Math.PI));
    }
    ctx.restore();
  };
}

/** A billow of smoke (cached, two layouts): soft-edged lobes heaped into a cauliflower, lit on the
 *  upper left and sinking into the darker tone where they turn away below. */
function smokeSprite(light: string, dark: string, variant: number): HTMLCanvasElement {
  const key = `smoke${light}${dark}${variant}`;
  let c = sprites.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const lobes = variant
      ? [[64, 72, 34], [44, 60, 24], [84, 58, 26], [62, 42, 22], [96, 78, 18], [32, 80, 18]]
      : [[64, 70, 34], [42, 56, 22], [80, 50, 28], [54, 40, 18], [94, 72, 20], [36, 82, 20]];
    for (const [x, y, r] of lobes) {
      const gr = g.createRadialGradient(x, y, 0, x, y, r + 10);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.62, 'rgba(255,255,255,0.92)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r + 10, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-atop';
    const lg = g.createLinearGradient(30, 22, 92, 104);
    lg.addColorStop(0, light);
    lg.addColorStop(0.5, mix(light, dark, 0.45));
    lg.addColorStop(1, dark);
    g.fillStyle = lg;
    g.fillRect(0, 0, 128, 128);
    // the sunlit crowns of the upper lobes
    for (const [x, y, r] of lobes.slice(1, 4)) {
      const cr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x - r * 0.35, y - r * 0.4, r * 0.75);
      cr.addColorStop(0, shade(light, 0.25, 0.85));
      cr.addColorStop(1, shade(light, 0.25, 0));
      g.fillStyle = cr;
      g.fillRect(0, 0, 128, 128);
    }
    sprites.set(key, c);
  }
  return c;
}

/** Smoke rising from a vent: billows that grow, lean with the wind and fade. */
function liveSmoke(x: number, y: number, s: number, dark: string, light: string, rate = 3.2, life = 6): Live {
  const r = makeRng(Math.round(x + y * 7));
  const puffs = Array.from({ length: Math.round(rate * life) }, (_, i) => ({ born: -i / rate, j: r() }));
  const sps = [smokeSprite(light, dark, 0), smokeSprite(light, dark, 1)];
  return (ctx, t) => {
    const W = wind(t);
    ctx.save();
    for (const p of puffs) {
      let age = t - p.born;
      if (age > life) {
        p.born += life * Math.ceil(age / life);
        p.j = r();
        age = t - p.born;
      }
      if (age < 0) continue;
      const v = age / life;
      const px = x - v * 150 * s * W + Math.sin(age * 1.3 + p.j * 6) * 8 * s;
      const py = y - v * 210 * s + v * v * 40 * s;
      const pr = (10 + v * 40 + p.j * 6) * s;
      const a = Math.min(1, age * 2) * (1 - v) * 0.85;
      blit(ctx, sps[p.j < 0.5 ? 0 : 1], px, py, pr * 1.15, a);
    }
    ctx.restore();
  };
}

/** A soft pulsing glow (a volcano's crater, a crystal's heart). */
function livePulse(x: number, y: number, r: number, color: string, base: number, amp: number, sp: number): Live {
  const spr = softSprite(color, color);
  return (ctx, t) => blit(ctx, spr, x, y, r * (1 + Math.sin(t * sp) * 0.08), base + Math.sin(t * sp * 1.3) * amp);
}

/** A painted gear turning slowly on its axle. */
function liveGear(x: number, y: number, R: number, depth: number, scale: number): Live {
  const c = document.createElement('canvas');
  const sz = Math.ceil(R * 2.2 * scale);
  c.width = c.height = sz;
  const g = c.getContext('2d')!;
  g.scale(scale, scale);
  g.translate(R * 1.1, R * 1.1);
  gear(g, 0, 0, R, makeRng(21), depth);
  return (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.12);
    ctx.drawImage(c, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2);
    ctx.restore();
  };
}

/** Cable-car cabins gliding along a sagging cable, there and back. */
function liveCable(a: [number, number], c: [number, number], b: [number, number], s: number): Live {
  const at = (u: number): [number, number] => [
    (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
    (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1],
  ];
  return (ctx, t) => {
    for (const ph of [0, 0.5]) {
      const v = (t * 0.03 + ph) % 1;
      const u = v < 0.5 ? v * 2 : 2 - v * 2;
      const [cx, cy] = at(0.08 + u * 0.84);
      ctx.strokeStyle = '#3a2e34';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy + 7 * s);
      ctx.stroke();
      ctx.fillStyle = '#9a5a3a';
      ctx.beginPath();
      ctx.roundRect(cx - 8 * s, cy + 7 * s, 16 * s, 13 * s, 3 * s);
      ctx.fill();
      ctx.fillStyle = '#ffe2a8';
      ctx.fillRect(cx - 5.5 * s, cy + 9.5 * s, 11 * s, 4 * s);
      ctx.fillStyle = 'rgba(60,30,20,0.35)';
      ctx.fillRect(cx + 3 * s, cy + 7 * s, 5 * s, 13 * s);
    }
  };
}

// ------------------------------------------------------------------ the two scenes

/** Island layer: the island and what it carries painted together; returns the layer and its live bits. */
function isleLayer(
  scale: number,
  isle: Isle,
  above: number,
  tex: HTMLCanvasElement,
  carry: (top: number, left: number, front: (x: number) => number, ctx: Ctx) => Live[] | void,
  bob: [number, number, number],
): StageLayer {
  const pad = isle.w * 0.12;
  const x = isle.x - isle.w / 2 - pad;
  const y = isle.top - above;
  const h = above + isle.w * 1.1 + 40;
  let lives: Live[] = [];
  const L = layer(scale, x, y, isle.w + pad * 2, h, isle.depth, (ctx) => {
    const res = rockIsle(ctx, isle, tex);
    lives = carry(res.top, res.left, res.front, ctx) || [];
  });
  L.bob = bob;
  if (lives.length) L.live = (ctx, t, dt) => lives.forEach((f) => f(ctx, t, dt));
  return L;
}

function cloudLayer(scale: number, cx: number, cy: number, w: number, h: number, depth: number, seed: number, pal: CloudPal, drift: number): StageLayer {
  return layer(scale, cx - w * 0.75, cy - h * 1.5, w * 1.5, h * 2.3, depth, (ctx) => bigCloud(ctx, cx, cy, w, h, makeRng(seed), depth, pal), { drift, bob: [3, 17 + seed % 7, seed] });
}

function bankLayer(scale: number, y: number, h: number, depth: number, seed: number, pal: CloudPal, step: number, drift: number): StageLayer {
  // wider than the scene, so its slow back-and-forth drift never shows an end
  const x0 = -260;
  const x1 = TITLE_W + 260;
  return layer(scale, x0, y - h * 1.6, x1 - x0, h * 4.6, depth, (ctx) => cloudBank(ctx, x0, x1, y, h, makeRng(seed), depth, pal, step), { bob: [drift, 40 + seed % 11, seed], name: 'bank' });
}

export function buildScene(kind: SceneKind, scale: number): Scene {
  return kind === 'title' ? titleScene(scale) : endingScene(scale);
}

function skyLayer(scale: number, stops: [number, string][], sun: { x: number; y: number }, sunCol: [string, string, string]): StageLayer {
  return layer(scale, -300, -200, TITLE_W + 600, TITLE_H + 400, 1, (ctx) => {
    const g = ctx.createLinearGradient(0, -200, 0, TITLE_H);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.fillRect(-300, -200, TITLE_W + 600, TITLE_H + 400);
    glow(ctx, sun.x, sun.y, 760, sunCol[0], 0.75);
    glow(ctx, sun.x, sun.y, 280, sunCol[1], 0.95);
    glow(ctx, sun.x, sun.y, 95, sunCol[2], 1);
  });
}

function titleScene(k: number): Scene {
  const tex = noiseTexture(256, 6, 23, 4, 1.6);
  const sun = { x: 1060, y: 330 };
  const pal: CloudPal = { haze: HAZE, shadow: '#d8b4c4', body: '#fcecdc', lit: '#fffdf8', rim: '#ffe0a0', sunX: sun.x };
  const L: StageLayer[] = [];
  L.push(skyLayer(k, [[0, '#7ea4d2'], [0.2, '#a8c0dc'], [0.38, '#efdcc2'], [0.52, '#fde6c0'], [1, '#f6d4a4']], sun, ['#ffe7b0', '#fff6d8', '#ffffff']));
  // high cumulus drifting with the wind
  for (const [x, y, w, h, s, dr] of [
    [260, 250, 520, 200, 1, -5],
    [700, 150, 380, 140, 2, -7],
    [1500, 220, 560, 210, 3, -4],
    [1880, 330, 420, 170, 4, -6],
    [1180, 110, 300, 110, 5, -9],
  ] as const)
    L.push(cloudLayer(k, x, y, w, h, 0.35, s, pal, dr));
  L.push(bankLayer(k, 470, 110, 0.85, 11, pal, 220, 18));
  // the far islets
  L.push(
    isleLayer(k, { x: 1210, top: 300, w: 110, depth: 0.85, seed: 5 }, 70, tex, (top, left, _f, ctx) => {
      fruitTree(ctx, left + 55, top, 0.55, makeRng(1), 0.85, null, LEAVES);
    }, [5, 9, 1]),
  );
  L.push(isleLayer(k, { x: 1560, top: 250, w: 70, depth: 0.8, seed: 77 }, 10, tex, () => {}, [4, 7, 2]));
  // the waterfall island, high on the right
  L.push(
    isleLayer(k, { x: 1720, top: 140, w: 230, depth: 0.6, seed: 9 }, 120, tex, (top, left, _f, ctx) => {
      const r = makeRng(9);
      waterfall(ctx, left + 160, top + 14, top + 360, 24, r, '#fff4d8', 0.85);
      pine(ctx, left + 50, top + 4, 0.8, 0.6, false);
      pine(ctx, left + 82, top + 6, 0.6, 0.6, false);
      pine(ctx, left + 200, top + 2, 0.5, 0.6, false);
      return [liveFall(left + 160, top + 14, top + 360, 24, '#fff4d8')];
    }, [6, 11, 0.5]),
  );
  // the volcano island
  L.push(
    isleLayer(k, { x: 870, top: 290, w: 300, depth: 0.45, seed: 13 }, 170, tex, (top, left, _f, ctx) => {
      const r = makeRng(13);
      volcano(ctx, left + 160, top + 4, 1.05, r, 0.45, false);
      fruitTree(ctx, left + 56, top + 6, 0.7, r, 0.45, '#e8404a', LEAVES);
      fruitTree(ctx, left + 256, top + 8, 0.65, r, 0.45, '#e8404a', LEAVES);
      fruitTree(ctx, left + 104, top + 10, 0.5, r, 0.45, '#e8404a', LEAVES);
      return [livePulse(left + 162, top - 96, 32, '#ff9a40', 0.6, 0.2, 2.2), liveSmoke(left + 160, top - 104, 1, '#8a7a7e', '#e4d4cc')];
    }, [7, 13, 2]),
  );
  // the mill island with its great gear
  L.push(
    isleLayer(k, { x: 1390, top: 370, w: 350, depth: 0.35, seed: 21 }, 170, tex, (top, left, _f, ctx) => {
      const r = makeRng(21);
      fruitTree(ctx, left + 80, top + 6, 1.3, r, 0.35, null, LEAVES);
      stone(ctx, left + 300, top + 6, 26, 14, r);
      return [liveGear(left + 230, top - 66, 74, 0.35, k * 1.1)];
    }, [8, 15, 3.5]),
  );
  L.push(bankLayer(k, 700, 140, 0.45, 12, pal, 260, -24));
  // the blossom island, low on the left
  L.push(
    isleLayer(k, { x: 740, top: 545, w: 220, depth: 0.25, seed: 33, ground: 'blossom' }, 170, tex, (top, left, _f, ctx) => {
      fruitTree(ctx, left + 110, top + 6, 1.2, makeRng(33), 0.25, null, BLOSSOM);
    }, [9, 12, 4.4]),
  );
  // the grape and snow island, low on the right, its waterfall spilling into the clouds
  L.push(
    isleLayer(k, { x: 1690, top: 520, w: 400, depth: 0.15, seed: 41, root: 0.5 }, 200, tex, (top, left, _f, ctx) => {
      const r = makeRng(41);
      waterfall(ctx, left + 270, top + 26, top + 430, 44, r, '#fff8e8', 0.95);
      grapeVine(ctx, left + 110, top + 6, 1.35, r, 0.15);
      ctx.fillStyle = mix('#f6f9ff', HAZE, 0.1);
      ctx.beginPath();
      ctx.ellipse(left + 320, top + 4, 90, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      pine(ctx, left + 320, top + 6, 1.2, 0.15, true);
      return [liveFall(left + 270, top + 26, top + 430, 44, '#fff8e8')];
    }, [6, 14, 5.2]),
  );
  L.push(bankLayer(k, 770, 160, 0.2, 13, pal, 300, 30));
  // the hill, its stones and flowers
  L.push(
    layer(k, -80, 560, TITLE_W + 160, TITLE_H - 560 + 60, 0, (ctx) => {
      const r = makeRng(20261214);
      hillPaint(ctx, r, tex, '#fff0aa');
      stone(ctx, 560, 776, 70, 36, r);
      stone(ctx, 1240, 752, 64, 32, r);
      stone(ctx, 1660, 868, 120, 52, r);
      stone(ctx, 250, 900, 96, 40, r);
      flowerDrifts(ctx, r, [960, 120]);
      dandelion(ctx, 640, 866, 18);
      dandelion(ctx, 1470, 826, 14);
      dandelion(ctx, 1830, 760, 12);
    }),
  );
  L.push(heroLayer(k, 1000, 850, 0.9, '#ffe6a6'));
  return { kind: 'title', layers: L, sun, rays: 'rgba(255,240,200,', petals: 34, seeds: 10, motes: 26, dusk: false };
}

function heroLayer(k: number, x: number, feet: number, s: number, rimCol: string): StageLayer {
  // body (static), cloak (live), hood (static), hood point (live), in that order
  const hood = document.createElement('canvas');
  const box = { x0: -120, y0: -460, w: 240, h: 470 };
  const S = k * s;
  hood.width = Math.ceil(box.w * S);
  hood.height = Math.ceil(box.h * S);
  const hc = hood.getContext('2d')!;
  hc.scale(S, S);
  hc.translate(-box.x0, -box.y0);
  heroHood(hc, rimCol);
  const L = layer(k, x + box.x0 * s, feet + box.y0 * s, box.w * s, box.h * s, 0, (ctx) => {
    ctx.translate(x, feet);
    ctx.scale(s, s);
    heroBody(ctx, rimCol);
  });
  L.name = 'hero';
  L.live = (ctx, t) => {
    ctx.save();
    ctx.translate(x, feet);
    // breathing: the shoulders rise and fall a touch
    const breath = Math.sin(t * 1.6) * 1.2;
    ctx.scale(s, s);
    ctx.translate(0, breath * 0.5);
    drawCloak(ctx, t, rimCol);
    drawHoodTip(ctx, t, rimCol);
    ctx.drawImage(hood, box.x0, box.y0 + breath * 0.3, box.w, box.h);
    ctx.restore();
  };
  return L;
}

function endingScene(k: number): Scene {
  const tex = noiseTexture(256, 6, 29, 4, 1.6);
  const sun = { x: 1000, y: 430 };
  const haze = '#f6d0b0';
  const pal: CloudPal = { haze, shadow: '#e2aab4', body: '#fde2cc', lit: '#fff6e6', rim: '#ffd890', sunX: sun.x };
  const L: StageLayer[] = [];
  L.push(skyLayer(k, [[0, '#a8a0d0'], [0.2, '#dcb2c4'], [0.4, '#f6cca8'], [0.55, '#ffe2b0'], [1, '#f4c494']], sun, ['#ffd8a0', '#fff0c8', '#fffaf0']));
  for (const [x, y, w, h, s, dr] of [
    [300, 210, 600, 220, 21, -4],
    [900, 120, 440, 150, 22, -6],
    [1640, 200, 580, 230, 23, -3],
    [1960, 300, 440, 190, 24, -5],
    [140, 330, 420, 180, 25, -7],
  ] as const)
    L.push(cloudLayer(k, x, y, w, h, 0.3, s, pal, dr));
  L.push(bankLayer(k, 470, 110, 0.85, 31, pal, 220, 16));
  // left: the berry tree and its mushroom, the volcano, the blossom tree and the factory
  L.push(
    isleLayer(k, { x: 610, top: 350, w: 580, depth: 0.4, seed: 51, root: 0.36, haze }, 260, tex, (top, left, _f, ctx) => {
      const r = makeRng(51);
      volcano(ctx, left + 250, top + 4, 1.5, r, 0.35, false);
      fruitTree(ctx, left + 90, top + 8, 1.9, r, 0.35, '#e8404a', LEAVES);
      mushroom(ctx, left + 172, top + 12, 1.4, 0.35, haze);
      waterfall(ctx, left + 380, top + 24, top + 330, 30, r, '#fff0c8', 0.85);
      fruitTree(ctx, left + 372, top + 8, 1.35, r, 0.35, null, BLOSSOM);
      const f = factoryCel(ctx, left + 490, top + 8, 1.2, 0.35, haze);
      return [
        livePulse(left + 252, top - 142, 40, '#ff9a40', 0.6, 0.2, 2),
        liveSmoke(left + 250, top - 150, 1.2, '#8a7a82', '#e8d4cc'),
        liveFall(left + 380, top + 24, top + 330, 30, '#fff0c8'),
        ...f.stacks.map(([sx, sy], i) => liveSmoke(sx, sy, 0.55, '#9a8a90', '#efe0dc', 2.2 + i * 0.3, 5)),
      ];
    }, [6, 15, 1]),
  );
  // right: palms, the crystal cave, the snowy peak with its cable car
  L.push(
    isleLayer(k, { x: 1420, top: 340, w: 520, depth: 0.4, seed: 57, root: 0.36, ground: 'snow', haze }, 260, tex, (top, left, _f, ctx) => {
      const r = makeRng(57);
      // the west end is green: palms on a beach of grass
      ctx.fillStyle = mix('#a4d060', haze, 0.3);
      ctx.beginPath();
      ctx.ellipse(left + 110, top + 2, 120, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      palmCel(ctx, left + 46, top + 6, 1.15, 0.3, 0.35, haze);
      palmCel(ctx, left + 96, top + 8, 0.95, -0.4, 0.35, haze);
      palmCel(ctx, left + 140, top + 4, 0.8, 0.1, 0.35, haze);
      crystalCluster2(ctx, left + 214, top + 6, 1.3, 0.3, haze);
      waterfall(ctx, left + 190, top + 24, top + 320, 30, r, '#fff0c8', 0.85);
      const cab = snowMountain(ctx, left + 390, top + 6, 1.05, 0.3, haze);
      return [liveFall(left + 190, top + 24, top + 320, 30, '#fff0c8'), liveCable(cab.a, cab.c, cab.b, 1), livePulse(left + 214, top - 80, 110, '#f0d8ff', 0.35, 0.12, 1.4)];
    }, [6, 17, 2.4]),
  );
  // the reef, lower right
  L.push(
    isleLayer(k, { x: 1640, top: 480, w: 330, depth: 0.25, seed: 61, root: 0.45, ground: 'reef', haze }, 150, tex, (top, left, _f, ctx) => {
      reef(ctx, left + 140, top + 8, 1.15, 0.2, haze, makeRng(61));
    }, [8, 13, 3.3]),
  );
  // islets drifting in the gap: a seedling, a little coral
  L.push(
    isleLayer(k, { x: 1190, top: 520, w: 120, depth: 0.3, seed: 63, haze }, 90, tex, (top, left, _f, ctx) => {
      reef(ctx, left + 64, top + 6, 0.45, 0.3, haze, makeRng(63));
    }, [7, 10, 0.7]),
  );
  L.push(
    isleLayer(k, { x: 820, top: 560, w: 90, depth: 0.3, seed: 67, haze }, 60, tex, (top, left, _f, ctx) => {
      fruitTree(ctx, left + 50, top + 6, 0.35, makeRng(67), 0.3, null, LEAVES);
    }, [8, 9, 5.5]),
  );
  L.push(bankLayer(k, 650, 150, 0.3, 32, pal, 260, -22));
  L.push(
    layer(k, -80, 560, TITLE_W + 160, TITLE_H - 560 + 60, 0, (ctx) => {
      const r = makeRng(20261231);
      hillPaint(ctx, r, tex, '#ffd8a8');
      stone(ctx, 760, 700, 90, 40, r);
      stone(ctx, 1290, 716, 70, 32, r);
      stone(ctx, 1560, 870, 120, 50, r);
      flowerDrifts(ctx, r, [1000, 120]);
      oldRoot(ctx);
    }),
  );
  L.push(heroLayer(k, 1000, 800, 0.84, '#ffd0a0'));
  return { kind: 'ending', layers: L, sun, rays: 'rgba(255,220,180,', petals: 40, seeds: 6, motes: 40, dusk: true };
}

