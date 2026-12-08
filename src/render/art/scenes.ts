// Painterly scenes: the deep, layered, light-filled backdrops. Each world is a stack of 5-6 layers
// from the far glow to the undergrowth right behind the play field. Every layer is painted already
// sunk into the air at its depth (aerial perspective), lit from above, textured, and without outlines.
// Layer widths are multiples of 256 so the tileable textures repeat cleanly across the wrap.
import { makeRng } from '../../sim/rng';
import { fbm1, mix, paintWorld, shade, type Ctx } from '../paint';
import type { LayerArt } from './backgrounds';
import {
  archPath,
  blobPath,
  crystalCluster,
  deadTree,
  emberPlant,
  glowCrack,
  spirePath,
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
    // periodic everywhere: wrapped copies of a feature drawn past either edge sit on the same ground
    const t = (((x / w) % 1) + 1) % 1;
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
  /** what hangs from the canopies: moss by default, wisteria in the blossom forest */
  strand?: Pal;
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
            hangingStrands(ctx, tx - 90, tx + 90, 30 + r() * 60, r, pal(FOREST.strand ?? FOREST.moss).base, 10, [60, 160]);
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
            hangingStrands(ctx, tx - 100, tx + 100, ty + 40, r, pal(FOREST.strand ?? FOREST.moss).dark, 8, [40, 120]);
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
            hangingStrands(ctx, tx - 140, tx + 140, ty + 50, r, pal(FOREST.strand ?? FOREST.moss).base, 12, [50, 150]);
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

// ------------------------------------------------------------------ Strawblaze Volcano: a burning caldera

const VOLCANO = {
  haze: '#e8865a',
  rock: { lit: '#b06a4a', base: '#4a2228', dark: '#12060e', rim: '#ffc888' } as Pal,
  ash: { lit: '#e0a868', base: '#7a4a30', dark: '#241012', rim: '#ffe0a0' } as Pal,
  lava: '#ff8a2a',
  ember: '#ffb040',
};

export function volcanoLayers(): LayerArt[] {
  const rockTex = noiseTexture(256, 6, 81, 5, 2.5);
  const L: SceneLayer[] = [
    // 0: the volcano itself, far away in the heat haze, lava running down its flanks
    {
      w: 2048,
      h: 620,
      baseY: -60,
      parallax: 0.03,
      haze: 0.72,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const rng = makeRng(801);
        const cone = (x: number) => {
          const c = w * 0.55;
          const d = Math.abs(((((x - c) % w) + w * 1.5) % w) - w / 2);
          const ridge = skyline(w, 0, 40, 6, 802)(x);
          return Math.min(h - 120 + ridge, 150 + Math.max(0, d - 70) * 0.62 + ridge * 0.5);
        };
        paintShape(ctx, skylinePath(cone, 0, w, h), { top: pal(VOLCANO.rock).base, bottom: pal(VOLCANO.rock).dark, y0: 140, y1: h, tex: rockTex, texAlpha: 0.35 });
        for (let i = 0; i < 6; i++) glowCrack(ctx, w * 0.55 + (rng() - 0.5) * 80, 160, 200 + rng() * 200, Math.PI / 2 + (rng() - 0.5) * 1.2, makeRng(810 + i), VOLCANO.lava, 2.5);
        glow(ctx, w * 0.55, 150, 140, VOLCANO.lava, 0.5);
        // a smoke plume
        for (let i = 0; i < 14; i++) {
          const py = 140 - i * 12;
          const px = w * 0.55 + i * i * 1.6;
          glow(ctx, px, py, 40 + i * 6, mix('#5a3a40', VOLCANO.haze, 0.5), 0.35);
        }
      },
    },
    // 1: a far wall of jagged spires with glowing seams
    {
      w: 2048,
      h: 560,
      baseY: -40,
      parallax: 0.08,
      haze: 0.55,
      scale: 0.6,
      paint(ctx, w, h, pal) {
        const rng = makeRng(821);
        const f = skyline(w, h - 100, 70, 5, 822);
        const rock = pal(VOLCANO.rock);
        for (let i = 0; i < 12; i++) {
          const x = (i / 12) * w + rng() * 80;
          const sh = 180 + rng() * 240;
          const sw = 40 + rng() * 50;
          const seed = 830 + i;
          wrap(w, x, sw * 2, (xx) => {
            const r = makeRng(seed);
            const p = spirePath(xx, f(xx) + 30, sh, sw, r);
            paintShape(ctx, p, { top: rock.base, bottom: rock.dark, y0: f(xx) - sh, y1: f(xx) + 30, tex: rockTex, texAlpha: 0.4, rim: rock.rim, rimWidth: 3, rimAlpha: 0.5 });
            glowCrack(ctx, xx + (r() - 0.5) * sw * 0.5, f(xx) - sh * 0.4, sh * 0.5, Math.PI / 2, r, VOLCANO.lava, 1.4);
          });
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.base, bottom: rock.dark, y0: h - 170, y1: h, tex: rockTex, texAlpha: 0.4 });
      },
    },
    // 2: stone arches, dead trees and a lava river glowing in the hollows
    {
      w: 1792,
      h: 600,
      baseY: -40,
      parallax: 0.16,
      haze: 0.36,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(841);
        const f = skyline(w, h - 80, 50, 4, 842);
        const rock = pal(VOLCANO.rock);
        for (let i = 0; i < 3; i++) {
          const x = ((i + 0.5) / 3) * w + (rng() - 0.5) * 160;
          const span = 160 + rng() * 120;
          const ah = 170 + rng() * 120;
          const seed = 850 + i;
          wrap(w, x, span * 1.3, (xx) => {
            const r = makeRng(seed);
            glow(ctx, xx, f(xx) - 10, span * 0.8, VOLCANO.lava, 0.45);
            const p = archPath(xx, f(xx) + 20, span, ah, 40 + r() * 20, r);
            paintShape(ctx, p, { top: rock.lit, bottom: rock.dark, y0: f(xx) - ah - 60, y1: f(xx) + 20, tex: rockTex, texAlpha: 0.45, rim: rock.rim, rimWidth: 5, rimAlpha: 0.55 });
          });
        }
        for (let i = 0; i < 7; i++) {
          const x = rng() * w;
          const th = 90 + rng() * 80;
          const seed = 860 + i;
          wrap(w, x, th * 1.6, (xx) => deadTree(ctx, xx, f(xx) + 6, th, makeRng(seed), rock.dark));
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: pal(VOLCANO.ash).base, bottom: rock.dark, y0: h - 130, y1: h, tex: rockTex, texAlpha: 0.45, rim: rock.rim, rimWidth: 4, rimAlpha: 0.6 });
      },
    },
    // 3: near basalt pillars, dark, lit hot from below
    {
      w: 1536,
      h: 640,
      baseY: -30,
      parallax: 0.27,
      haze: 0.18,
      scale: 0.9,
      paint(ctx, w, h, pal) {
        const rng = makeRng(871);
        const f = skyline(w, h - 60, 40, 4, 872);
        const rock = pal(VOLCANO.rock);
        for (let i = 0; i < 6; i++) {
          const x = (i / 6) * w + rng() * 100;
          const sh = 240 + rng() * 260;
          const sw = 50 + rng() * 40;
          const seed = 880 + i;
          wrap(w, x, sw * 2, (xx) => {
            const r = makeRng(seed);
            const p = spirePath(xx, f(xx) + 20, sh, sw, r);
            paintShape(ctx, p, { top: rock.base, bottom: rock.dark, y0: f(xx) - sh, y1: f(xx) + 20, tex: rockTex, texAlpha: 0.5, rim: rock.rim, rimWidth: 4, rimAlpha: 0.45 });
            // heat from the ground lights the base
            ctx.save();
            ctx.clip(p);
            const g = ctx.createLinearGradient(0, f(xx) - 120, 0, f(xx) + 20);
            g.addColorStop(0, 'rgba(255,120,40,0)');
            g.addColorStop(1, 'rgba(255,120,40,0.45)');
            ctx.fillStyle = g;
            ctx.fillRect(xx - sw * 2, f(xx) - 120, sw * 4, 140);
            ctx.restore();
          });
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: pal(VOLCANO.ash).base, bottom: rock.dark, y0: h - 110, y1: h, tex: rockTex, texAlpha: 0.5, rim: VOLCANO.ember, rimWidth: 3, rimAlpha: 0.6 });
      },
    },
    // 4: scorched undergrowth with ember plants
    {
      w: 1280,
      h: 300,
      baseY: -40,
      parallax: 0.42,
      haze: 0.06,
      scale: 1,
      paint(ctx, w, h, pal) {
        const rng = makeRng(891);
        const f = skyline(w, h - 90, 50, 5, 892);
        const rock = pal(VOLCANO.rock);
        for (let i = 0; i < 10; i++) {
          const x = rng() * w;
          const sw = 30 + rng() * 40;
          const sh = 40 + rng() * 60;
          const seed = 895 + i;
          wrap(w, x, sw * 2, (xx) => {
            const p = spirePath(xx, f(xx) + 10, sh, sw, makeRng(seed));
            paintShape(ctx, p, { top: rock.base, bottom: rock.dark, y0: f(xx) - sh, y1: f(xx) + 10, tex: rockTex, texAlpha: 0.5, rim: rock.rim, rimWidth: 3, rimAlpha: 0.5 });
          });
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.base, bottom: rock.dark, y0: h - 120, y1: h, tex: rockTex, texAlpha: 0.5, rim: VOLCANO.ember, rimWidth: 3, rimAlpha: 0.6 });
        for (let i = 0; i < 16; i++) {
          const x = rng() * w;
          const ph = 20 + rng() * 26;
          const seed = 900 + i;
          wrap(w, x, 30, (xx) => emberPlant(ctx, xx, f(xx) + 8, ph, makeRng(seed), rock.dark, VOLCANO.ember));
        }
        for (let i = 0; i < 6; i++) {
          const x = rng() * w;
          const seed = 920 + i;
          wrap(w, x, 140, (xx) => deadTree(ctx, xx, f(xx) + 6, 50 + makeRng(seed)() * 30, makeRng(seed), rock.dark));
        }
      },
    },
  ];
  return build(L, VOLCANO.haze);
}

// ------------------------------------------------------------------ Banana Factory: a sunlit brass works

const WORKS = {
  haze: '#c8945a',
  metal: { lit: '#d8a868', base: '#5a3c26', dark: '#140a06', rim: '#fff0c0' } as Pal,
  brick: { lit: '#a87048', base: '#4a2c1c', dark: '#160c08', rim: '#ffe0a8' } as Pal,
  glass: '#fff0c8',
  steam: '#fff4e0',
};

/** A toothed gear with spokes, painted as a lit metal shape. */
function gearShape(ctx: Ctx, cx: number, cy: number, r: number, teeth: number, rot: number, P: Pal, tex: HTMLCanvasElement): void {
  const p = new Path2D();
  const n = teeth * 2;
  for (let i = 0; i <= n * 4; i++) {
    const a = rot + (i / (n * 4)) * Math.PI * 2;
    const tooth = Math.floor((i / 4) % 2) === 0 ? r : r * 0.86;
    i ? p.lineTo(cx + Math.cos(a) * tooth, cy + Math.sin(a) * tooth) : p.moveTo(cx + Math.cos(a) * tooth, cy + Math.sin(a) * tooth);
  }
  p.closePath();
  // hollow between rim and hub, crossed by spokes
  p.moveTo(cx + r * 0.66, cy);
  p.arc(cx, cy, r * 0.66, 0, Math.PI * 2, true);
  const spokes = new Path2D();
  spokes.arc(cx, cy, r * 0.2, 0, Math.PI * 2);
  for (let k = 0; k < 5; k++) {
    const a = rot + (k / 5) * Math.PI * 2;
    const ox = Math.cos(a + Math.PI / 2) * r * 0.07;
    const oy = Math.sin(a + Math.PI / 2) * r * 0.07;
    spokes.moveTo(cx + ox, cy + oy);
    spokes.lineTo(cx + Math.cos(a) * r * 0.7 + ox, cy + Math.sin(a) * r * 0.7 + oy);
    spokes.lineTo(cx + Math.cos(a) * r * 0.7 - ox, cy + Math.sin(a) * r * 0.7 - oy);
    spokes.lineTo(cx - ox, cy - oy);
    spokes.closePath();
  }
  const opts = { top: P.base, bottom: P.dark, y0: cy - r, y1: cy + r, x0: cx - r, x1: cx + r, tex, texAlpha: 0.35, rim: P.rim, rimWidth: Math.max(2, r * 0.06), rimAlpha: 0.75 };
  paintShape(ctx, p, opts);
  paintShape(ctx, spokes, opts);
}

/** A tall arched window: glowing panes behind dark mullions. */
function archWindow(ctx: Ctx, x: number, y: number, w: number, h: number, frame: string, glass: string): void {
  const p = new Path2D();
  p.moveTo(x, y + h);
  p.lineTo(x, y + w / 2);
  p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  p.lineTo(x + w, y + h);
  p.closePath();
  ctx.save();
  ctx.clip(p);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, glass);
  g.addColorStop(1, mix(glass, frame, 0.35));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = frame;
  ctx.lineWidth = Math.max(2, w * 0.04);
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w * i) / 4, y);
    ctx.lineTo(x + (w * i) / 4, y + h);
    ctx.stroke();
  }
  for (let yy = y + w * 0.5; yy < y + h; yy += w * 0.45) {
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x + w, yy);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = frame;
  ctx.lineWidth = Math.max(3, w * 0.07);
  ctx.stroke(p);
  glow(ctx, x + w / 2, y + h * 0.45, w * 1.1, glass, 0.35);
}

function pipeRun(ctx: Ctx, x0: number, x1: number, y: number, r: number, P: Pal, tex: HTMLCanvasElement): void {
  const p = new Path2D();
  p.rect(x0, y - r, x1 - x0, r * 2);
  paintShape(ctx, p, { top: P.lit, bottom: P.dark, y0: y - r, y1: y + r, tex, texAlpha: 0.25, rim: P.rim, rimWidth: Math.max(1.5, r * 0.3), rimAlpha: 0.55 });
  for (let x = x0 + 40; x < x1; x += 110) {
    const f = new Path2D();
    f.rect(x, y - r * 1.25, r * 0.6, r * 2.5);
    paintShape(ctx, f, { top: P.lit, bottom: P.dark, y0: y - r * 1.25, y1: y + r * 1.25 });
  }
}

function chain(ctx: Ctx, x: number, y0: number, y1: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  for (let y = y0; y < y1; y += 9) {
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 2.6, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function worksLayers(): LayerArt[] {
  const tex = noiseTexture(256, 8, 61, 4, 1.2);
  const L: SceneLayer[] = [
    // 0: the far hall: a brick wall pierced by tall arched windows full of sunlight
    {
      w: 2048,
      h: 640,
      baseY: -40,
      parallax: 0.04,
      haze: 0.45,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const brick = pal(WORKS.brick);
        const wall = new Path2D();
        wall.rect(0, 60, w, h - 60);
        paintShape(ctx, wall, { top: brick.base, bottom: brick.dark, y0: 60, y1: h, tex, texAlpha: 0.3 });
        for (let i = 0; i < 8; i++) archWindow(ctx, (i / 8) * w + 60, 110, 130, 360, mix(brick.dark, brick.base, 0.3), WORKS.glass);
      },
    },
    // 1: giant slow gears and a gantry crossing the hall
    {
      w: 2048,
      h: 620,
      baseY: -30,
      parallax: 0.1,
      haze: 0.32,
      scale: 0.6,
      paint(ctx, w, _h, pal) {
        const rng = makeRng(611);
        const metal = pal(WORKS.metal);
        for (let i = 0; i < 5; i++) {
          const x = ((i + 0.5) / 5) * w + (rng() - 0.5) * 120;
          const r = 90 + rng() * 90;
          const y = 200 + rng() * 260;
          const teeth = 12 + Math.floor(rng() * 6);
          const rot = rng();
          wrap(w, x, r + 10, (xx) => gearShape(ctx, xx, y, r, teeth, rot, metal, tex));
        }
        const gantry = new Path2D();
        gantry.rect(0, 120, w, 26);
        paintShape(ctx, gantry, { top: metal.base, bottom: metal.dark, y0: 120, y1: 146, tex, texAlpha: 0.3, rim: metal.rim, rimWidth: 3, rimAlpha: 0.5 });
        for (let x = 0; x < w; x += 128) {
          ctx.strokeStyle = metal.dark;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x, 146);
          ctx.lineTo(x + 64, 120);
          ctx.lineTo(x + 128, 146);
          ctx.stroke();
        }
      },
    },
    // 2: boilers, pipes and smokestacks with steam
    {
      w: 1792,
      h: 640,
      baseY: -30,
      parallax: 0.18,
      haze: 0.18,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(621);
        const metal = pal(WORKS.metal);
        const ground = h - 70;
        for (let i = 0; i < 4; i++) {
          const x = ((i + 0.5) / 4) * w + (rng() - 0.5) * 100;
          const bw = 140 + rng() * 60;
          const bh = 200 + rng() * 120;
          const stackH = 160 + rng() * 120;
          wrap(w, x, bw, (xx) => {
            // boiler: a rounded tank with a dome and a stack
            const b = new Path2D();
            b.moveTo(xx - bw / 2, ground);
            b.lineTo(xx - bw / 2, ground - bh + bw / 2);
            b.arc(xx, ground - bh + bw / 2, bw / 2, Math.PI, 0);
            b.lineTo(xx + bw / 2, ground);
            b.closePath();
            b.rect(xx + bw * 0.12, ground - bh - stackH, bw * 0.16, stackH + 20);
            paintShape(ctx, b, { top: metal.base, bottom: metal.dark, y0: ground - bh - stackH, y1: ground, x0: xx - bw / 2, x1: xx + bw / 2, tex, texAlpha: 0.35, rim: metal.rim, rimWidth: 4, rimAlpha: 0.55 });
            // rivet bands and a glowing furnace door
            ctx.fillStyle = metal.dark;
            for (let k = 1; k < 4; k++) ctx.fillRect(xx - bw / 2, ground - (bh * k) / 4, bw, 3);
            glow(ctx, xx, ground - 40, 60, '#ffb040', 0.55);
            ctx.fillStyle = '#ffcf70';
            ctx.beginPath();
            ctx.arc(xx, ground - 40, 16, Math.PI, 0);
            ctx.lineTo(xx + 16, ground - 20);
            ctx.lineTo(xx - 16, ground - 20);
            ctx.fill();
            // steam drifting from the stack
            for (let k = 0; k < 8; k++) glow(ctx, xx + bw * 0.2 + k * k * 1.4, ground - bh - stackH - 10 - k * 16, 18 + k * 7, WORKS.steam, 0.32 - k * 0.03);
          });
        }
        pipeRun(ctx, 0, w, 170, 12, metal, tex);
        pipeRun(ctx, 0, w, 220, 8, metal, tex);
        const floor = new Path2D();
        floor.rect(0, ground, w, h - ground);
        paintShape(ctx, floor, { top: metal.base, bottom: metal.dark, y0: ground, y1: h, tex, texAlpha: 0.4 });
      },
    },
    // 3: near machinery in shadow, chains hanging from above
    {
      w: 1536,
      h: 660,
      baseY: -30,
      parallax: 0.28,
      haze: 0.05,
      scale: 0.9,
      paint(ctx, w, h, pal) {
        const rng = makeRng(631);
        const metal = pal({ ...WORKS.metal, lit: mix(WORKS.metal.lit, WORKS.metal.base, 0.4) });
        for (let i = 0; i < 3; i++) {
          const x = ((i + 0.5) / 3) * w + (rng() - 0.5) * 140;
          const r = 60 + rng() * 50;
          const y = h - 80 - r * 0.4;
          const rot = rng();
          wrap(w, x, r + 10, (xx) => gearShape(ctx, xx, y, r, 10, rot, metal, tex));
        }
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          const y1 = 80 + rng() * 260;
          wrap(w, x, 6, (xx) => chain(ctx, xx, 0, y1, metal.dark));
        }
        const f = skyline(w, h - 50, 20, 3, 632);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: metal.base, bottom: metal.dark, y0: h - 70, y1: h, tex, texAlpha: 0.4, rim: metal.rim, rimWidth: 3, rimAlpha: 0.5 });
      },
    },
  ];
  return build(L, WORKS.haze);
}

// ------------------------------------------------------------------ Cotton Candy Caverns

const CAVE = {
  haze: '#b89ae0',
  rock: { lit: '#c8a8e8', base: '#6a4a90', dark: '#1e1236', rim: '#ffe0f8' } as Pal,
  floss: { lit: '#fff0fa', base: '#f4a8d8', dark: '#9a5aa8', rim: '#ffffff' } as Pal,
  crystals: ['#ff9ad8', '#a8e8ff', '#d0a8ff'],
};

/** A cave band: a ceiling hanging from the top and a floor rising from the bottom. */
function caveBand(ctx: Ctx, w: number, h: number, ceil: (x: number) => number, floor: (x: number) => number, P: Pal, tex: HTMLCanvasElement, rimAlpha: number): void {
  const top = new Path2D();
  top.moveTo(0, -2);
  for (let x = 0; x <= w; x += 6) top.lineTo(x, ceil(x));
  top.lineTo(w, -2);
  top.closePath();
  paintShape(ctx, top, { top: P.dark, bottom: P.base, y0: 0, y1: 200, tex, texAlpha: 0.35, rim: P.rim, rimWidth: 3, rimAlpha: rimAlpha * 0.6 });
  paintShape(ctx, skylinePath(floor, 0, w, h), { top: P.base, bottom: P.dark, y0: h - 200, y1: h, tex, texAlpha: 0.35, rim: P.rim, rimWidth: 4, rimAlpha });
}

/** A hanging spike (stalactite) or rising one (stalagmite) drawn as a lit spire. */
function cavespike(ctx: Ctx, x: number, base: number, len: number, wid: number, down: boolean, rng: () => number, P: Pal, tex: HTMLCanvasElement): void {
  ctx.save();
  ctx.translate(x, base);
  if (down) ctx.scale(1, -1);
  const p = spirePath(0, 0, len, wid, rng);
  paintShape(ctx, p, { top: down ? P.dark : P.lit, bottom: down ? P.base : P.dark, y0: -len, y1: 0, x0: -wid * 2, x1: wid * 2, tex, texAlpha: 0.3, rim: P.rim, rimWidth: 2.5, rimAlpha: 0.5 });
  ctx.restore();
}

export function cavernLayers(): LayerArt[] {
  const tex = noiseTexture(256, 6, 71, 5, 1.4);
  const L: SceneLayer[] = [
    // 0: the deep cavern: distant chambers glowing with crystal light
    {
      w: 2048,
      h: 680,
      baseY: -40,
      parallax: 0.04,
      haze: 0.62,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const rng = makeRng(701);
        const rock = pal(CAVE.rock);
        for (let i = 0; i < 7; i++) {
          const x = ((i + 0.5) / 7) * w;
          glow(ctx, x, h * 0.55, 180, CAVE.crystals[i % 3], 0.4);
        }
        caveBand(ctx, w, h, skyline(w, 90, 60, 5, 702), skyline(w, h - 130, 70, 5, 703), rock, tex, 0.4);
        for (let i = 0; i < 16; i++) {
          const x = rng() * w;
          const len = 60 + rng() * 140;
          const wd = 14 + rng() * 22;
          const seed = 710 + i;
          wrap(w, x, wd * 2, (xx) => cavespike(ctx, xx, 70, len, wd, true, makeRng(seed), rock, tex));
        }
      },
    },
    // 1: crystal-studded columns and cotton candy puffs
    {
      w: 2048,
      h: 660,
      baseY: -30,
      parallax: 0.1,
      haze: 0.45,
      scale: 0.6,
      paint(ctx, w, h, pal) {
        const rng = makeRng(721);
        const rock = pal(CAVE.rock);
        const floss = pal(CAVE.floss);
        const fl = skyline(w, h - 110, 60, 4, 722);
        const ce = skyline(w, 60, 50, 4, 723);
        // columns joining ceiling and floor
        for (let i = 0; i < 5; i++) {
          const x = ((i + 0.5) / 5) * w + (rng() - 0.5) * 140;
          const cw = 50 + rng() * 40;
          wrap(w, x, cw * 1.6, (xx) => {
            const p = new Path2D();
            p.moveTo(xx - cw * 1.5, ce(xx) - 10);
            p.bezierCurveTo(xx - cw * 0.5, ce(xx) + 80, xx - cw * 0.6, fl(xx) - 120, xx - cw * 1.6, fl(xx) + 20);
            p.lineTo(xx + cw * 1.6, fl(xx) + 20);
            p.bezierCurveTo(xx + cw * 0.6, fl(xx) - 120, xx + cw * 0.5, ce(xx) + 80, xx + cw * 1.5, ce(xx) - 10);
            p.closePath();
            paintShape(ctx, p, { top: rock.base, bottom: rock.dark, y0: 0, y1: h, x0: xx - cw * 1.6, x1: xx + cw * 1.6, tex, texAlpha: 0.35, rim: rock.rim, rimWidth: 4, rimAlpha: 0.45 });
          });
        }
        caveBand(ctx, w, h, ce, fl, rock, tex, 0.5);
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          const seed = 730 + i;
          wrap(w, x, 200, (xx) => canopy(ctx, xx, fl(xx) - 30, 120, 60, makeRng(seed), floss, 0.9));
        }
        for (let i = 0; i < 12; i++) {
          const x = rng() * w;
          const seed = 750 + i;
          const col = CAVE.crystals[i % 3];
          const sz = 40 + rng() * 40;
          wrap(w, x, sz * 1.5, (xx) => crystalCluster(ctx, xx, fl(xx) + 6, sz, makeRng(seed), col));
        }
      },
    },
    // 2: candy stalactites and stalagmites, crystals glowing on the ceiling
    {
      w: 1792,
      h: 680,
      baseY: -30,
      parallax: 0.18,
      haze: 0.26,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(771);
        const rock = pal(CAVE.rock);
        const floss = pal(CAVE.floss);
        const ce = skyline(w, 40, 40, 5, 772);
        const fl = skyline(w, h - 80, 50, 5, 773);
        for (let i = 0; i < 14; i++) {
          const x = rng() * w;
          const len = 80 + rng() * 170;
          const wd = 16 + rng() * 26;
          const seed = 780 + i;
          wrap(w, x, wd * 2, (xx) => cavespike(ctx, xx, ce(xx) - 6, len, wd, true, makeRng(seed), rock, tex));
        }
        for (let i = 0; i < 8; i++) {
          const x = rng() * w;
          const len = 60 + rng() * 120;
          const wd = 20 + rng() * 26;
          const seed = 800 + i;
          wrap(w, x, wd * 2, (xx) => cavespike(ctx, xx, fl(xx) + 10, len, wd, false, makeRng(seed), rock, tex));
        }
        caveBand(ctx, w, h, ce, fl, rock, tex, 0.6);
        for (let i = 0; i < 8; i++) {
          const x = rng() * w;
          const seed = 820 + i;
          wrap(w, x, 160, (xx) => canopy(ctx, xx, fl(xx) - 20, 90, 46, makeRng(seed), floss, 0.8));
        }
        for (let i = 0; i < 10; i++) {
          const x = rng() * w;
          const seed = 840 + i;
          const col = CAVE.crystals[(i + 1) % 3];
          const sz = 30 + rng() * 30;
          wrap(w, x, sz * 1.5, (xx) => crystalCluster(ctx, xx, ce(xx) - 4, sz, makeRng(seed), col, false));
        }
      },
    },
    // 3: near rounded sugar mounds, big glowing crystals
    {
      w: 1536,
      h: 320,
      baseY: -40,
      parallax: 0.42,
      haze: 0.06,
      scale: 1,
      paint(ctx, w, h, pal) {
        const rng = makeRng(861);
        const rock = pal(CAVE.rock);
        const f = skyline(w, h - 90, 50, 4, 862);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.base, bottom: rock.dark, y0: h - 140, y1: h, tex, texAlpha: 0.4, rim: rock.rim, rimWidth: 4, rimAlpha: 0.6 });
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          const seed = 870 + i;
          const col = CAVE.crystals[i % 3];
          const sz = 34 + rng() * 40;
          wrap(w, x, sz * 1.5, (xx) => crystalCluster(ctx, xx, f(xx) + 8, sz, makeRng(seed), col));
        }
      },
    },
  ];
  return build(L, CAVE.haze);
}

// ------------------------------------------------------------------ Marshmallow Mountains

const MALLOW = {
  haze: '#c8dcf4',
  snow: { lit: '#ffffff', base: '#f4dcec', dark: '#9aa8d8', rim: '#ffffff' } as Pal,
  rock: { lit: '#e8d0e8', base: '#a890c0', dark: '#4a4a7a', rim: '#fff4fc' } as Pal,
  cloud: { lit: '#ffffff', base: '#f4f0fa', dark: '#c0c8ec', rim: '#ffffff' } as Pal,
  pine: { lit: '#b8e0d0', base: '#5a9a98', dark: '#1e4a5a', rim: '#f0fff8' } as Pal,
};

/** A snowy mountain range: peaks with a lit flank and a shaded flank and snowfields. */
function range(ctx: Ctx, w: number, h: number, base: number, peaks: number, height: number, seed: number, P: Pal, tex: HTMLCanvasElement): void {
  const rng = makeRng(seed);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= peaks; i++) {
    const x = (i / peaks) * w;
    pts.push({ x, y: base - height * (0.55 + rng() * 0.45) });
    if (i < peaks) pts.push({ x: x + (w / peaks) * (0.4 + rng() * 0.2), y: base - height * (0.05 + rng() * 0.25) });
  }
  pts[pts.length - 1].y = pts[0].y; // wraps
  const p = new Path2D();
  p.moveTo(0, h + 2);
  for (const q of pts) p.lineTo(q.x, q.y);
  p.lineTo(w, h + 2);
  p.closePath();
  paintShape(ctx, p, { top: P.lit, bottom: P.dark, y0: base - height, y1: h, tex, texAlpha: 0.3, rim: P.rim, rimWidth: 4, rimAlpha: 0.6 });
  // shaded east flanks: each peak's right side falls into soft blue shadow
  ctx.save();
  ctx.clip(p);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (b.y <= a.y) continue;
    const sh = new Path2D();
    sh.moveTo(a.x, a.y);
    sh.lineTo(b.x, b.y);
    sh.lineTo(b.x, h);
    sh.lineTo(a.x + (b.x - a.x) * 0.2, h);
    sh.closePath();
    ctx.fillStyle = mix(P.dark, P.base, 0.4);
    ctx.globalAlpha = 0.45;
    ctx.fill(sh);
  }
  ctx.restore();
}

function pine(ctx: Ctx, x: number, ground: number, h: number, P: Pal): void {
  // a painted conifer: tiers of drooping, needled boughs, lit from the left, with snow resting on
  // each bough and blue shade beneath it
  const rng = makeRng(Math.round(x * 13 + h * 7));
  const tiers = 5 + Math.floor(rng() * 3);
  ctx.strokeStyle = mix(P.dark, '#000000', 0.3);
  ctx.lineWidth = Math.max(1.5, h * 0.03);
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.lineTo(x, ground - h * 0.95);
  ctx.stroke();
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers;
    const y0 = ground - h * (0.12 + u * 0.8);
    const half = h * 0.34 * (1 - u * 0.82) * (0.85 + rng() * 0.3);
    const droop = half * (0.35 + rng() * 0.15);
    for (const side of [-1, 1]) {
      const b = new Path2D();
      b.moveTo(x, y0 - h * 0.09);
      b.quadraticCurveTo(x + side * half * 0.6, y0 - h * 0.05, x + side * half, y0 + droop * 0.4);
      // needled underside: a run of small teeth back to the trunk
      const n = Math.max(4, Math.round(half / 5));
      for (let k = n; k >= 0; k--) {
        const f = k / n;
        const tx = x + side * half * f;
        const ty = y0 + droop * 0.4 * f * f + (k % 2 ? 3 + rng() * 4 : 0);
        b.lineTo(tx, ty);
      }
      b.closePath();
      const lit = side < 0 ? P.lit : mix(P.base, P.dark, 0.25);
      paintShape(ctx, b, { top: lit, bottom: P.dark, y0: y0 - h * 0.1, y1: y0 + droop, x0: x - half, x1: x + half });
      // snow along the top of the bough, thicker toward the trunk
      ctx.save();
      ctx.clip(b);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(x, y0 - h * 0.1);
      ctx.quadraticCurveTo(x + side * half * 0.6, y0 - h * 0.06, x + side * half * 1.02, y0 + droop * 0.4);
      ctx.quadraticCurveTo(x + side * half * 0.55, y0 - h * 0.02 + rng() * 3, x, y0 - h * 0.05);
      ctx.fill();
      ctx.restore();
    }
  }
  // a snow cap at the crown
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, ground - h * 0.94, h * 0.04, h * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function mallowLayers(): LayerArt[] {
  const tex = noiseTexture(256, 6, 91, 4, 1.3);
  const L: SceneLayer[] = [
    // 0: the great range, far off and pale
    {
      w: 2048,
      h: 640,
      baseY: -40,
      parallax: 0.03,
      haze: 0.6,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        range(ctx, w, h, h - 60, 5, 470, 901, pal(MALLOW.snow), tex);
      },
    },
    // 1: a cloud sea between the ranges
    {
      w: 2048,
      h: 520,
      baseY: -60,
      parallax: 0.07,
      haze: 0.4,
      scale: 0.55,
      paint(ctx, w, h, pal) {
        const rng = makeRng(911);
        range(ctx, w, h, h - 40, 7, 300, 912, pal(MALLOW.rock), tex);
        const cl = pal(MALLOW.cloud);
        for (let i = 0; i < 16; i++) {
          const x = (i / 16) * w + rng() * 60;
          const seed = 920 + i;
          wrap(w, x, 200, (xx) => canopy(ctx, xx, h - 70 + makeRng(seed)() * 30, 170, 50, makeRng(seed), cl, 0.8));
        }
      },
    },
    // 2: nearer slopes with snowy pines
    {
      w: 1792,
      h: 600,
      baseY: -40,
      parallax: 0.15,
      haze: 0.22,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(931);
        const f = skyline(w, h - 140, 90, 3, 932);
        const snow = pal(MALLOW.snow);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: snow.lit, bottom: snow.dark, y0: h - 240, y1: h, tex, texAlpha: 0.25, rim: snow.rim, rimWidth: 4, rimAlpha: 0.6 });
        const pn = pal(MALLOW.pine);
        for (let i = 0; i < 26; i++) {
          const x = rng() * w;
          const ph = 60 + rng() * 70;
          wrap(w, x, ph * 0.4, (xx) => pine(ctx, xx, f(xx) + 14, ph, pn));
        }
      },
    },
    // 3: marshmallow boulders and soft drifts close to the path
    {
      w: 1536,
      h: 320,
      baseY: -40,
      parallax: 0.4,
      haze: 0.05,
      scale: 1,
      paint(ctx, w, h, pal) {
        const rng = makeRng(941);
        const f = skyline(w, h - 80, 40, 4, 942);
        const snow = pal(MALLOW.snow);
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          const seed = 950 + i;
          const r = 40 + rng() * 40;
          wrap(w, x, r * 1.3, (xx) => {
            const p = blobPath(xx, f(xx) - r * 0.4, r * 1.1, r * 0.8, makeRng(seed), 0.08, 14);
            paintShape(ctx, p, { top: '#ffffff', bottom: mix(snow.base, snow.dark, 0.4), y0: f(xx) - r * 1.2, y1: f(xx) + r * 0.3, x0: xx - r, x1: xx + r, rim: '#ffffff', rimWidth: 3, rimAlpha: 0.8 });
          });
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: snow.lit, bottom: snow.dark, y0: h - 120, y1: h, tex, texAlpha: 0.25, rim: snow.rim, rimWidth: 3, rimAlpha: 0.7 });
        const pn = pal(MALLOW.pine);
        for (let i = 0; i < 6; i++) {
          const x = rng() * w;
          const ph = 80 + rng() * 60;
          wrap(w, x, ph * 0.4, (xx) => pine(ctx, xx, f(xx) + 10, ph, pn));
        }
      },
    },
  ];
  return build(L, MALLOW.haze);
}

// ------------------------------------------------------------------ Bubble Bottom Bay

const BAY = {
  haze: '#1a8ab0',
  rock: { lit: '#7ad8d8', base: '#2a7a98', dark: '#08304e', rim: '#c8fff4' } as Pal,
  sand: { lit: '#ffe8c0', base: '#c8a878', dark: '#4a5a6a', rim: '#fff8e0' } as Pal,
  kelp: { lit: '#a8e870', base: '#3a9a5a', dark: '#0e4a3a', rim: '#e8ffc0' } as Pal,
  corals: ['#ff7a9a', '#ffa060', '#c87af0', '#ff5a7a', '#ffd070'],
  glow: ['#7af8ff', '#ff9ae8', '#c8ff8a'],
};

/** A kelp ribbon swaying up from the seabed, with leaf blades along it. */
export function kelp(ctx: Ctx, x: number, ground: number, h: number, rng: () => number, P: Pal): void {
  const sway = (rng() - 0.5) * h * 0.3;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    pts.push([x + Math.sin(t * 3.2 + rng() * 0.3) * h * 0.06 + sway * t * t, ground - h * t]);
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = P.dark;
  ctx.lineWidth = Math.max(3, h * 0.03);
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i];
    const side = i % 2 ? 1 : -1;
    const len = h * (0.1 + rng() * 0.06) * (1 - i / 14);
    const leaf = new Path2D();
    leaf.moveTo(px, py);
    leaf.quadraticCurveTo(px + side * len * 0.6, py - len * 0.5, px + side * len, py - len * 0.15);
    leaf.quadraticCurveTo(px + side * len * 0.5, py + len * 0.15, px, py);
    paintShape(ctx, leaf, { top: P.lit, bottom: P.base, y0: py - len, y1: py + len * 0.2, x0: px - len, x1: px + len, rim: P.rim, rimWidth: 1.5, rimAlpha: 0.5 });
  }
}

/** Branching coral: a few forking limbs with soft rounded tips. */
export function branchCoral(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, color: string, lit: string): void {
  ctx.lineCap = 'round';
  const limb = (bx: number, by: number, a: number, len: number, d: number): void => {
    const ex = bx + Math.sin(a) * len;
    const ey = by - Math.cos(a) * len;
    ctx.strokeStyle = color;
    ctx.lineWidth = size * (0.05 + d * 0.035);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + Math.sin(a + 0.3) * len * 0.5, by - Math.cos(a + 0.3) * len * 0.5, ex, ey);
    ctx.stroke();
    if (d > 0) {
      limb(ex, ey, a - 0.35 - rng() * 0.3, len * 0.75, d - 1);
      limb(ex, ey, a + 0.35 + rng() * 0.3, len * 0.75, d - 1);
    } else {
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.arc(ex, ey, size * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  for (let k = 0; k < 3; k++) limb(x + (k - 1) * size * 0.12, ground, (k - 1) * 0.5, size * 0.32, 2);
}

/** A sea fan: a flat lacy fan of fine lines on a short stalk. */
function seaFan(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const a = -1.1 + (i / 15) * 2.2;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.quadraticCurveTo(x + Math.sin(a) * size * 0.4, ground - size * 0.5, x + Math.sin(a) * size * 0.75, ground - Math.cos(a) * size * (0.85 + rng() * 0.15));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, ground - size * 0.05, size * 0.8, -Math.PI * 0.86, -Math.PI * 0.14);
  ctx.globalAlpha = 0.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A round brain coral with a lit top and grooved surface. */
export function brainCoral(ctx: Ctx, x: number, ground: number, r: number, rng: () => number, color: string, tex: HTMLCanvasElement): void {
  const p = blobPath(x, ground - r * 0.6, r, r * 0.7, rng, 0.06, 14);
  paintShape(ctx, p, { top: mix(color, '#ffffff', 0.35), bottom: mix(color, '#0a2a48', 0.55), y0: ground - r * 1.3, y1: ground, x0: x - r, x1: x + r, tex, texAlpha: 0.5, rim: '#ffffff', rimWidth: 3, rimAlpha: 0.4 });
  ctx.save();
  ctx.clip(p);
  ctx.strokeStyle = mix(color, '#0a2a48', 0.4);
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    const y = ground - r * 1.2 + i * r * 0.2;
    ctx.moveTo(x - r, y);
    for (let k = 0; k <= 8; k++) ctx.lineTo(x - r + (k / 8) * r * 2, y + Math.sin(k * 1.7 + i) * r * 0.06);
    ctx.stroke();
  }
  ctx.restore();
}

/** A glowing anemone: a tuft of soft luminous tentacles. */
export function anemone(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, color: string): void {
  glow(ctx, x, ground - size * 0.4, size * 1.6, color, 0.45);
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const a = -1 + (i / 10) * 2 + (rng() - 0.5) * 0.2;
    ctx.strokeStyle = mix(color, '#ffffff', 0.3 + rng() * 0.3);
    ctx.lineWidth = size * 0.1;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.quadraticCurveTo(x + Math.sin(a) * size * 0.3, ground - size * 0.6, x + Math.sin(a) * size * 0.8, ground - Math.cos(a) * size);
    ctx.stroke();
  }
}

export function bayLayers(): LayerArt[] {
  const tex = noiseTexture(256, 6, 81, 5, 1.2);
  const L: SceneLayer[] = [
    // 0: the deep: tall rock spires and arches fading into blue
    {
      w: 2048,
      h: 700,
      baseY: -60,
      parallax: 0.04,
      haze: 0.66,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const rng = makeRng(801);
        const rock = pal(BAY.rock);
        for (let i = 0; i < 6; i++) {
          const x = ((i + 0.5) / 6) * w + (rng() - 0.5) * 120;
          const sh = 260 + rng() * 300;
          const sw = 60 + rng() * 60;
          const seed = 810 + i;
          wrap(w, x, sw * 1.5, (xx) => paintShape(ctx, spirePath(xx, h + 10, sh, sw, makeRng(seed)), { top: rock.base, bottom: rock.dark, y0: h - sh, y1: h, x0: xx - sw * 1.5, x1: xx + sw * 1.5, tex, texAlpha: 0.3, rim: rock.rim, rimWidth: 4, rimAlpha: 0.35 }));
        }
        const arch = archPath(w * 0.5 + 170, h + 10, 360, 300, 60, makeRng(820));
        paintShape(ctx, arch, { top: rock.base, bottom: rock.dark, y0: h - 300, y1: h, tex, texAlpha: 0.3, rim: rock.rim, rimWidth: 4, rimAlpha: 0.35 });
        const f = skyline(w, h - 70, 50, 4, 821);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.base, bottom: rock.dark, y0: h - 130, y1: h, tex, texAlpha: 0.3, rim: rock.rim, rimWidth: 3, rimAlpha: 0.3 });
      },
    },
    // 1: a kelp forest rising in shafts of light
    {
      w: 2048,
      h: 640,
      baseY: -50,
      parallax: 0.1,
      haze: 0.45,
      scale: 0.6,
      paint(ctx, w, h, pal) {
        const rng = makeRng(831);
        const k = pal(BAY.kelp);
        const rock = pal(BAY.rock);
        for (let i = 0; i < 34; i++) {
          const x = rng() * w;
          const kh = 300 + rng() * 300;
          const seed = 840 + i;
          wrap(w, x, kh * 0.3, (xx) => kelp(ctx, xx, h - 50, kh, makeRng(seed), k));
        }
        const f = skyline(w, h - 80, 60, 5, 832);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.lit, bottom: rock.dark, y0: h - 150, y1: h, tex, texAlpha: 0.35, rim: rock.rim, rimWidth: 4, rimAlpha: 0.45 });
      },
    },
    // 2: the reef: coral heads, fans and glowing anemones on rocky shelves
    {
      w: 1792,
      h: 560,
      baseY: -40,
      parallax: 0.2,
      haze: 0.22,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(861);
        const rock = pal(BAY.rock);
        const f = skyline(w, h - 130, 90, 4, 862);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.lit, bottom: rock.dark, y0: h - 240, y1: h, tex, texAlpha: 0.4, rim: rock.rim, rimWidth: 5, rimAlpha: 0.55 });
        const hz = (c: string) => mix(c, BAY.haze, 0.25);
        for (let i = 0; i < 26; i++) {
          const x = rng() * w;
          const kind = rng();
          const c = BAY.corals[Math.floor(rng() * BAY.corals.length)];
          const size = 50 + rng() * 60;
          const seed = 870 + i;
          wrap(w, x, size, (xx) => {
            const r2 = makeRng(seed);
            const g = f(xx) + 8;
            if (kind < 0.3) branchCoral(ctx, xx, g, size * 1.3, r2, hz(c), mix(c, '#ffffff', 0.5));
            else if (kind < 0.55) seaFan(ctx, xx, g, size, r2, hz(c));
            else if (kind < 0.8) brainCoral(ctx, xx, g, size * 0.45, r2, hz(c), tex);
            else anemone(ctx, xx, g, size * 0.5, r2, BAY.glow[seed % 3]);
          });
        }
      },
    },
    // 3: the sandy seabed close to the path, with rocks, kelp and anemones
    {
      w: 1536,
      h: 300,
      baseY: -40,
      parallax: 0.42,
      haze: 0.05,
      scale: 1,
      paint(ctx, w, h, pal) {
        const rng = makeRng(891);
        const f = skyline(w, h - 70, 36, 4, 892);
        const k = pal(BAY.kelp);
        for (let i = 0; i < 7; i++) {
          const x = rng() * w;
          const kh = 180 + rng() * 80;
          const seed = 900 + i;
          wrap(w, x, kh * 0.3, (xx) => kelp(ctx, xx, f(xx) + 10, kh, makeRng(seed), k));
        }
        const sand = pal(BAY.sand);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: sand.lit, bottom: sand.dark, y0: h - 110, y1: h, tex, texAlpha: 0.35, rim: sand.rim, rimWidth: 3, rimAlpha: 0.6 });
        for (let i = 0; i < 8; i++) {
          const x = rng() * w;
          const seed = 920 + i;
          const c = BAY.corals[i % BAY.corals.length];
          wrap(w, x, 70, (xx) => {
            const r2 = makeRng(seed);
            if (i % 2) anemone(ctx, xx, f(xx) + 6, 30 + r2() * 14, r2, BAY.glow[i % 3]);
            else brainCoral(ctx, xx, f(xx) + 8, 26 + r2() * 14, r2, c, tex);
          });
        }
      },
    },
  ];
  return build(L, BAY.haze);
}

/** A rock ceiling framing the top of the screen: stalactites and hanging roots, nearly black. */
export function paintRockFrame(shadow: string, lit: string): HTMLCanvasElement {
  const W = 1792;
  const H = 260;
  return paintWorld(W, H, (ctx) => {
    const rng = makeRng(5505);
    const f = skyline(W, 40, 40, 7, 5506);
    const p = new Path2D();
    p.moveTo(0, 0);
    for (let x = 0; x <= W; x += 6) p.lineTo(x, f(x));
    p.lineTo(W, 0);
    p.closePath();
    paintShape(ctx, p, { top: shadow, bottom: mix(shadow, lit, 0.25), y0: 0, y1: 80, x0: 0, x1: W });
    for (let i = 0; i < 22; i++) {
      const x = rng() * W;
      const sh = 40 + rng() * 120;
      const sw = 10 + rng() * 22;
      const seed = 5510 + i;
      wrap(W, x, sw * 2, (xx) => {
        // stalactite: a spire flipped to hang from the ceiling
        ctx.save();
        ctx.translate(xx, f(xx) - 4);
        ctx.scale(1, -1);
        const q = spirePath(0, 0, sh, sw, makeRng(seed));
        paintShape(ctx, q, { top: mix(shadow, lit, 0.3), bottom: shadow, y0: -sh, y1: 0, x0: -sw * 2, x1: sw * 2 });
        ctx.restore();
      });
    }
    hangingStrands(ctx, 0, W, 30, rng, shadow, 30, [30, 110], false);
  }, 0.35);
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

/** Cherry Sky: a moonlit blossom forest, pink canopies drifting in violet mist. */
export const BLOSSOM: WoodsPalette = {
  haze: '#b89ad8',
  leaf: { lit: '#ffe6f4', base: '#f49ccc', dark: '#a04888', rim: '#fff8fc' },
  bark: { lit: '#9a8aa8', base: '#4a3a5a', dark: '#140e24', rim: '#f4e4ff' },
  moss: { lit: '#d0f0a0', base: '#5a9a6a', dark: '#1a3434', rim: '#f4ffe0' },
  strand: { lit: '#ffe0f4', base: '#e8a0d8', dark: '#8a5aa8', rim: '#ffffff' },
  water: '#f0e8ff',
  glowCap: '#ffd0f0',
  berry: '#ff9ad0',
  falls: true,
};

export const forestLayers = (): LayerArt[] => woodsLayers(FOREST);
export const blossomLayers = (): LayerArt[] => woodsLayers(BLOSSOM);
export const jungleWoodsLayers = (): LayerArt[] => woodsLayers(JUNGLE);
