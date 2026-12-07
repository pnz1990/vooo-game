// Painterly scenes: the deep, layered, light-filled backdrops. Each world is a stack of 5-6 layers
// from the far glow to the undergrowth right behind the play field. Every layer is painted already
// sunk into the air at its depth (aerial perspective), lit from above, textured, and without outlines.
// Layer widths are multiples of 256 so the tileable textures repeat cleanly across the wrap.
import { makeRng } from '../../sim/rng';
import { fbm1, mix, paintWorld, shade, type Ctx } from '../paint';
import type { LayerArt } from './backgrounds';
import {
  canopy,
  fern,
  glow,
  glowCaps,
  grassTuft,
  hangingStrands,
  hazed,
  noiseTexture,
  paintShape,
  skylinePath,
  trunk,
  waterfall,
  wrap,
  type Pal,
} from './painterly';

/** Horizontally tileable noise skyline. */
export function skyline(w: number, base: number, amp: number, freq: number, seed: number, octaves = 4): (x: number) => number {
  return (x: number) => {
    const t = x / w;
    const u = t * freq;
    const v = fbm1(u, seed, octaves) * (1 - t) + fbm1(u - freq, seed, octaves) * t;
    return base - v * amp;
  };
}

interface SceneLayer {
  w: number;
  h: number;
  baseY: number;
  parallax: number;
  /** 1 = farthest; how far into the haze the layer sits */
  haze: number;
  /** texture resolution; low for far layers (they are soft anyway) */
  scale: number;
  paint: (ctx: Ctx, w: number, h: number, pal: (p: Pal) => Pal, hazeColor: string) => void;
}

function build(layers: SceneLayer[], hazeColor: string): LayerArt[] {
  return layers.map((l, i) => ({
    canvas: paintWorld(l.w, l.h, (ctx, w, h) => l.paint(ctx, w, h, (p) => hazed(p, hazeColor, l.haze), hazeColor), l.scale),
    w: l.w,
    h: l.h,
    baseY: l.baseY,
    parallax: l.parallax,
    z: -92 + i * 4,
  }));
}

// ------------------------------------------------------------------ Berry Island: a sunlit ancient forest

export interface WoodsPalette {
  haze: string;
  leaf: Pal;
  bark: Pal;
  moss: Pal;
  water: string;
  glowCap: string;
  berry: string;
  /** distant waterfalls (Berry Island) */
  falls: boolean;
  /** extra grape bunches hanging in the canopies (Grape Jungle) */
  grapes?: string;
}

export const FOREST: WoodsPalette = {
  haze: '#d8ecc8',
  leaf: { lit: '#d8f478', base: '#4a9a4a', dark: '#16462e', rim: '#fff4b8' },
  bark: { lit: '#9a9a68', base: '#46584a', dark: '#12242a', rim: '#f4f0c0' },
  moss: { lit: '#e2f88a', base: '#6aa84a', dark: '#1a4034', rim: '#fffad0' },
  water: '#e8fbff',
  glowCap: '#a8f4ff',
  berry: '#ff5a7a',
  falls: true,
};

/** Grape Jungle: a violet rainforest at dusk, lit by glowing flowers, with grapes in the canopy. */
export const JUNGLE: WoodsPalette = {
  haze: '#8a7ab8',
  leaf: { lit: '#9cf0a0', base: '#2a8a6a', dark: '#0c2a36', rim: '#d8ffc0' },
  bark: { lit: '#8a7a9a', base: '#3e3450', dark: '#120c22', rim: '#e0d0ff' },
  moss: { lit: '#b8ff90', base: '#3a9a5a', dark: '#0e3430', rim: '#e8ffd0' },
  water: '#d8f0ff',
  glowCap: '#ff9ae8',
  berry: '#b45aff',
  falls: false,
  grapes: '#b066ff',
};

export function woodsLayers(FOREST: WoodsPalette): LayerArt[] {
  const bark = noiseTexture(256, 4, 71, 5, 6);
  const leafTex = noiseTexture(256, 10, 73, 4);
  const L: SceneLayer[] = [
    // 0: giant trunks lost in the glow
    {
      w: 2048,
      h: 620,
      baseY: -60,
      parallax: 0.03,
      haze: 0.78,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const rng = makeRng(101);
        for (let i = 0; i < 7; i++) {
          const x = (i / 7) * w + rng() * 120;
          const tw = 60 + rng() * 70;
          wrap(w, x, tw * 2, (xx) => trunk(ctx, xx, h, h + 40, tw, makeRng(i * 7 + 1), pal(FOREST.bark)));
        }
        // a high distant waterfall in the haze
        if (FOREST.falls) waterfall(ctx, w * 0.3, 40, h - 60, 40, makeRng(105), FOREST.water, 0.5);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, shade(FOREST.haze, 0, 0.0));
        g.addColorStop(1, shade(FOREST.haze, 0, 0.55));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      },
    },
    // 1: far forest wall with hanging moss and a waterfall
    {
      w: 2048,
      h: 560,
      baseY: -40,
      parallax: 0.08,
      haze: 0.6,
      scale: 0.6,
      paint(ctx, w, h, pal) {
        const rng = makeRng(201);
        const f = skyline(w, h - 90, 60, 5, 202);
        for (let i = 0; i < 10; i++) {
          const x = (i / 10) * w + rng() * 80;
          const tw = 26 + rng() * 30;
          const seed = i * 13 + 3;
          wrap(w, x, 200, (xx) => {
            const r = makeRng(seed);
            const [tx, ty] = trunk(ctx, xx, f(xx) + 30, h, tw, r, pal(FOREST.bark), bark);
            hangingStrands(ctx, tx - 90, tx + 90, 30 + r() * 60, r, pal(FOREST.moss).base, 10, [60, 160]);
            void ty;
          });
        }
        if (FOREST.falls) waterfall(ctx, w * 0.72, 120, h - 70, 70, makeRng(205), mix(FOREST.water, FOREST.haze, 0.3), 0.85);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: pal(FOREST.moss).base, bottom: pal(FOREST.leaf).dark, y0: h - 160, y1: h, tex: leafTex, texAlpha: 0.35 });
      },
    },
    // 2: tall trees with full canopies
    {
      w: 1792,
      h: 640,
      baseY: -40,
      parallax: 0.16,
      haze: 0.42,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(301);
        const f = skyline(w, h - 70, 50, 4, 302);
        for (let i = 0; i < 8; i++) {
          const x = (i / 8) * w + rng() * 90;
          const seed = i * 17 + 5;
          const th = 300 + rng() * 160;
          wrap(w, x, 220, (xx) => {
            const r = makeRng(seed);
            const [tx, ty] = trunk(ctx, xx, f(xx) + 20, th, 22 + r() * 12, r, pal(FOREST.bark), bark);
            canopy(ctx, tx, Math.max(ty, 120), 130 + r() * 50, 80 + r() * 30, r, pal(FOREST.leaf), 1.1);
            if (FOREST.grapes) grapeBunches(ctx, tx, Math.max(ty, 120) + 50, 120, r, mix(FOREST.grapes, FOREST.haze, 0.42));
            hangingStrands(ctx, tx - 100, tx + 100, ty + 40, r, pal(FOREST.moss).dark, 8, [40, 120]);
          });
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: pal(FOREST.moss).lit, bottom: pal(FOREST.leaf).dark, y0: h - 130, y1: h, tex: leafTex, texAlpha: 0.4, rim: pal(FOREST.moss).rim, rimWidth: 5 });
        for (let i = 0; i < 20; i++) {
          const x = rng() * w;
          const sz = 30 + rng() * 20;
          wrap(w, x, 40, (xx) => fern(ctx, xx, f(xx) + 6, sz, makeRng(i + 900), pal(FOREST.leaf).base, pal(FOREST.leaf).lit));
        }
      },
    },
    // 3: nearer trunks, darker, with light catching their edges
    {
      w: 1536,
      h: 680,
      baseY: -30,
      parallax: 0.27,
      haze: 0.24,
      scale: 0.9,
      paint(ctx, w, h, pal) {
        const rng = makeRng(401);
        const f = skyline(w, h - 60, 40, 4, 402);
        for (let i = 0; i < 5; i++) {
          const x = (i / 5) * w + rng() * 120;
          const seed = i * 19 + 7;
          const th = 380 + rng() * 140;
          wrap(w, x, 260, (xx) => {
            const r = makeRng(seed);
            const [tx, ty] = trunk(ctx, xx, f(xx) + 20, th, 34 + r() * 14, r, pal(FOREST.bark), bark);
            canopy(ctx, tx, Math.max(ty, 150), 170 + r() * 50, 100 + r() * 30, r, pal(FOREST.leaf), 1.2);
            if (FOREST.grapes) grapeBunches(ctx, tx, Math.max(ty, 150) + 60, 150, r, mix(FOREST.grapes, FOREST.haze, 0.24));
            hangingStrands(ctx, tx - 140, tx + 140, ty + 50, r, pal(FOREST.moss).base, 12, [50, 150]);
          });
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: pal(FOREST.moss).base, bottom: pal(FOREST.leaf).dark, y0: h - 110, y1: h, tex: leafTex, texAlpha: 0.45, rim: pal(FOREST.moss).rim, rimWidth: 4 });
        for (let i = 0; i < 26; i++) {
          const x = rng() * w;
          const sz = 18 + rng() * 14;
          wrap(w, x, 40, (xx) => grassTuft(ctx, xx, f(xx) + 8, sz, makeRng(i + 500), pal(FOREST.leaf).base, pal(FOREST.moss).lit));
        }
      },
    },
    // 4: undergrowth band: ferns, berry bushes and glowing caps
    {
      w: 1280,
      h: 300,
      baseY: -40,
      parallax: 0.42,
      haze: 0.08,
      scale: 1,
      paint(ctx, w, h, pal) {
        const rng = makeRng(501);
        const f = skyline(w, h - 90, 50, 5, 502);
        const leaf = pal(FOREST.leaf);
        // bushes
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          const seed = i * 23 + 11;
          wrap(w, x, 120, (xx) => {
            const r = makeRng(seed);
            canopy(ctx, xx, f(xx) - 10, 70 + r() * 40, 40 + r() * 20, r, leaf, 0.8);
            // berries
            for (let k = 0; k < 6; k++) {
              const bx = xx + (r() - 0.5) * 80;
              const by = f(xx) - 10 + (r() - 0.3) * 40;
              glow(ctx, bx, by, 9, FOREST.berry, 0.35);
              ctx.fillStyle = mix(FOREST.berry, leaf.dark, 0.2);
              ctx.beginPath();
              ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          });
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: shade(leaf.base, -0.1), bottom: leaf.dark, y0: h - 120, y1: h, tex: leafTex, texAlpha: 0.5, rim: pal(FOREST.moss).rim, rimWidth: 3, rimAlpha: 0.6 });
        for (let i = 0; i < 14; i++) {
          const x = rng() * w;
          const sz = 40 + rng() * 25;
          wrap(w, x, 50, (xx) => fern(ctx, xx, f(xx) + 10, sz, makeRng(i + 700), leaf.base, leaf.lit));
        }
        for (let i = 0; i < 7; i++) {
          const x = rng() * w;
          const sz = 9 + rng() * 5;
          wrap(w, x, 40, (xx) => glowCaps(ctx, xx, f(xx) + 12, sz, makeRng(i + 300), '#d8e8d0', FOREST.glowCap, FOREST.glowCap));
        }
      },
    },
  ];
  return build(L, FOREST.haze);
}

/** A few glowing grape bunches hanging under a canopy. */
function grapeBunches(ctx: Ctx, cx: number, y: number, spread: number, r: () => number, color: string): void {
  for (let b = 0; b < 3; b++) {
    const bx = cx + (r() - 0.5) * spread;
    const by = y + r() * 20;
    glow(ctx, bx, by + 14, 40, mix(color, '#ffffff', 0.3), 0.45);
    ctx.strokeStyle = mix(color, '#203020', 0.5);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx, by - 14);
    ctx.lineTo(bx, by - 3);
    ctx.stroke();
    // rows of round grapes narrowing to a point, each shaded with a bright catch-light
    const rows = [4, 4, 3, 2, 1];
    rows.forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        const gx = bx + (i - (n - 1) / 2) * 8.4 + (row % 2) * 0.8;
        const gy = by + row * 7.2;
        const g = ctx.createRadialGradient(gx - 1.5, gy - 1.5, 0.5, gx, gy, 5);
        g.addColorStop(0, mix(color, '#ffffff', 0.55));
        g.addColorStop(0.6, color);
        g.addColorStop(1, mix(color, '#100820', 0.45));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
}

/** Canopy framing the top of the screen: dark leaf masses and hanging moss, out of focus. */
export function paintCanopyFrame(shadow: string, lit: string): HTMLCanvasElement {
  const W = 1792;
  const H = 260;
  return paintWorld(W, H, (ctx) => {
    const rng = makeRng(4404);
    const pal: Pal = { lit: mix(shadow, lit, 0.22), base: shadow, dark: shade(shadow, -0.4), rim: mix(shadow, lit, 0.6) };
    // a ragged band of foliage along the very top
    for (let i = 0; i < 16; i++) {
      const x = (i / 16) * W + rng() * 60;
      const big = rng() < 0.35;
      const seed = i * 29 + 1;
      wrap(W, x, 200, (xx) => {
        const r = makeRng(seed);
        canopy(ctx, xx, big ? 30 : 0, big ? 150 : 90, big ? 80 : 45, r, pal, 0.9);
        hangingStrands(ctx, xx - 80, xx + 80, big ? 70 : 30, r, pal.base, big ? 9 : 5, big ? [60, 170] : [30, 90]);
      });
    }
  }, 0.35);
}

export const forestLayers = (): LayerArt[] => woodsLayers(FOREST);
export const jungleWoodsLayers = (): LayerArt[] => woodsLayers(JUNGLE);
