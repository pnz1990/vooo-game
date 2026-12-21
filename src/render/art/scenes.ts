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
  /** see LayerArt.cover */
  cover?: boolean;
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
    cover: l.cover,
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
  /** undergrowth and ferns, where they differ from the canopy (green under the Grape Jungle's purple) */
  under?: Pal;
  /** mossy stone temple ruins among the far trees (Grape Jungle) */
  ruins?: Pal;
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
  // purple canopies on warm brown trunks, as in the concept painting
  leaf: { lit: '#d8a8f0', base: '#8a4aa8', dark: '#3a1a52', rim: '#ffd8f0' },
  bark: { lit: '#a07a5a', base: '#5e4232', dark: '#2a1a16', rim: '#ffd0a8' },
  moss: { lit: '#b8ff90', base: '#3a9a5a', dark: '#0e3430', rim: '#e8ffd0' },
  water: '#d8f0ff',
  glowCap: '#ff9ae8',
  berry: '#b45aff',
  falls: false,
  grapes: '#b066ff',
  under: { lit: '#a8e078', base: '#3e8a4a', dark: '#16362a', rim: '#e8ffd0' },
  ruins: { lit: '#c8c0b0', base: '#8a8478', dark: '#4a4642', rim: '#ffe8c8' },
};

/** A ruined jungle shrine: a stepped stone plinth, a block with an arched doorway and a broken
 *  cornice, two lit lanterns by the door, moss on the ledges and vines down the walls. */
function templeRuin(ctx: Ctx, x: number, ground: number, s: number, stone: Pal, moss: string, r: () => number): void {
  const block = (cx: number, by: number, bw: number, bh: number) => {
    ctx.fillStyle = stone.base;
    ctx.fillRect(cx - bw / 2, by - bh, bw, bh);
    ctx.fillStyle = stone.dark;
    ctx.fillRect(cx + bw * 0.18, by - bh, bw * 0.32, bh);
    ctx.fillStyle = stone.lit;
    ctx.fillRect(cx - bw / 2, by - bh, bw, 3 * s);
    // block courses
    ctx.strokeStyle = stone.dark;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2 * s;
    for (let y = by - bh + 12 * s; y < by; y += 12 * s) {
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2, y);
      ctx.lineTo(cx + bw / 2, y);
      ctx.stroke();
      for (let xx = cx - bw / 2 + ((y / (12 * s)) % 2) * 9 * s; xx < cx + bw / 2; xx += 18 * s) {
        ctx.beginPath();
        ctx.moveTo(xx, y - 12 * s);
        ctx.lineTo(xx, y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = moss;
    ctx.fillRect(cx - bw / 2 - 2, by - bh - 2 * s, bw * (0.5 + r() * 0.5), 4 * s);
  };
  block(x, ground, 220 * s, 24 * s);
  block(x, ground - 24 * s, 180 * s, 22 * s);
  block(x, ground - 46 * s, 130 * s, 90 * s);
  // the broken cornice: a few stones left on top
  for (let k = 0; k < 4; k++) {
    if (r() < 0.3) continue;
    block(x - 50 * s + k * 33 * s, ground - 136 * s, 26 * s, (10 + r() * 14) * s);
  }
  // the dark doorway, arched
  const dw = 34 * s;
  const dh = 56 * s;
  const dy = ground - 46 * s;
  ctx.fillStyle = '#1a1420';
  ctx.beginPath();
  ctx.moveTo(x - dw / 2, dy);
  ctx.lineTo(x - dw / 2, dy - dh + dw / 2);
  ctx.arc(x, dy - dh + dw / 2, dw / 2, Math.PI, 0);
  ctx.lineTo(x + dw / 2, dy);
  ctx.closePath();
  ctx.fill();
  // steps up the front
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k % 2 ? stone.base : stone.lit;
    ctx.fillRect(x - (30 - k * 3) * s, ground - (k + 1) * 11 * s, (60 - k * 6) * s, 11 * s);
  }
  // lanterns either side of the door
  for (const side of [-1, 1]) {
    const lx = x + side * 34 * s;
    const ly = dy - 16 * s;
    glow(ctx, lx, ly, 22 * s, '#ffc870', 0.6);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(lx - 5 * s, ly - 8 * s, 10 * s, 14 * s);
    ctx.fillStyle = '#ffd890';
    ctx.fillRect(lx - 3 * s, ly - 6 * s, 6 * s, 10 * s);
  }
  // vines draped down the walls
  ctx.strokeStyle = moss;
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    let vx = x + (r() - 0.5) * 120 * s;
    let vy = ground - 136 * s;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    const len = (40 + r() * 70) * s;
    for (let t = 0; t < len; t += 8 * s) {
      vx += (r() - 0.5) * 8 * s;
      vy += 8 * s;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }
}

/** Two vine-wrapped stone columns under a fallen lintel. */
function ruinColumns(ctx: Ctx, x: number, ground: number, s: number, stone: Pal, moss: string): void {
  for (const side of [-1, 1]) {
    const cx = x + side * 36 * s;
    ctx.fillStyle = stone.base;
    ctx.fillRect(cx - 9 * s, ground - 110 * s, 18 * s, 110 * s);
    ctx.fillStyle = stone.dark;
    ctx.fillRect(cx + 2 * s, ground - 110 * s, 7 * s, 110 * s);
    ctx.fillStyle = stone.lit;
    ctx.fillRect(cx - 13 * s, ground - 116 * s, 26 * s, 6 * s);
    ctx.fillRect(cx - 13 * s, ground - 6 * s, 26 * s, 6 * s);
    ctx.strokeStyle = moss;
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    for (let y = ground - 104 * s; y < ground - 8 * s; y += 4 * s) ctx.lineTo(cx + Math.sin(y / (9 * s)) * 9 * s, y);
    ctx.stroke();
  }
  ctx.fillStyle = stone.base;
  ctx.fillRect(x - 56 * s, ground - 128 * s, 112 * s, 13 * s);
  ctx.fillStyle = stone.lit;
  ctx.fillRect(x - 56 * s, ground - 128 * s, 112 * s, 3 * s);
  ctx.fillStyle = moss;
  ctx.fillRect(x - 40 * s, ground - 130 * s, 60 * s, 4 * s);
}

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
          wrap(w, x, 40, (xx) => fern(ctx, xx, f(xx) + 6, sz, makeRng(i + 900), pal(FOREST.under ?? FOREST.leaf).base, pal(FOREST.under ?? FOREST.leaf).lit));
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
        // mossy temple ruins standing among the trunks
        if (FOREST.ruins) {
          const stone = pal(FOREST.ruins);
          const moss = pal(FOREST.under ?? FOREST.moss).base;
          wrap(w, w * 0.2, 200, (xx) => templeRuin(ctx, xx, f(xx) + 22, 1.3, stone, moss, makeRng(211)));
          wrap(w, w * 0.52, 100, (xx) => ruinColumns(ctx, xx, f(xx) + 20, 1.3, stone, moss));
          wrap(w, w * 0.8, 200, (xx) => templeRuin(ctx, xx, f(xx) + 22, 1.0, stone, moss, makeRng(212)));
        }
        paintShape(ctx, skylinePath(f, 0, w, h), { top: pal(FOREST.moss).base, bottom: pal(FOREST.leaf).dark, y0: h - 110, y1: h, tex: leafTex, texAlpha: 0.45, rim: pal(FOREST.moss).rim, rimWidth: 4 });
        for (let i = 0; i < 26; i++) {
          const x = rng() * w;
          const sz = 18 + rng() * 14;
          wrap(w, x, 40, (xx) => grassTuft(ctx, xx, f(xx) + 8, sz, makeRng(i + 500), pal(FOREST.under ?? FOREST.leaf).base, pal(FOREST.moss).lit));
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
        const leaf = pal(FOREST.under ?? FOREST.leaf);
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

// ------------------------------------------------------------------ Banana Factory: a sunlit brass works

const WORKS = {
  haze: '#b49a7a',
  metal: { lit: '#d8a868', base: '#5a3c26', dark: '#140a06', rim: '#fff0c0' } as Pal,
  brick: { lit: '#a87048', base: '#4a2c1c', dark: '#160c08', rim: '#ffe0a8' } as Pal,
  glass: '#fff0c8',
  steam: '#fff4e0',
};

/** A wooden crate: planks, a dark frame and an X brace. */
function crate(ctx: Ctx, x: number, y: number, sz: number, a: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = '#b08a52';
  ctx.fillRect(-sz / 2, -sz, sz, sz);
  ctx.fillStyle = '#7a5a32';
  ctx.fillRect(sz * 0.1, -sz, sz * 0.4, sz);
  ctx.strokeStyle = '#3a2814';
  ctx.lineWidth = Math.max(1.2, sz * 0.08);
  ctx.strokeRect(-sz / 2, -sz, sz, sz);
  ctx.beginPath();
  ctx.moveTo(-sz / 2, -sz);
  ctx.lineTo(sz / 2, 0);
  ctx.moveTo(sz / 2, -sz);
  ctx.lineTo(-sz / 2, 0);
  ctx.stroke();
  ctx.restore();
}

/** A conveyor belt on trestle legs from (x0,y0) to (x1,y1), carrying crates. */
function conveyor(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, ground: number, P: Pal, rng: () => number): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  // legs down to the floor
  ctx.strokeStyle = P.dark;
  ctx.lineWidth = 5;
  for (let t = 0.1; t < 1; t += 0.28) {
    const lx = x0 + (x1 - x0) * t;
    const ly = y0 + (y1 - y0) * t;
    ctx.beginPath();
    ctx.moveTo(lx - 10, ground);
    ctx.lineTo(lx, ly + 8);
    ctx.lineTo(lx + 10, ground);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(a);
  ctx.fillStyle = '#2a2420';
  ctx.beginPath();
  ctx.roundRect(-8, -4, len + 16, 16, 8);
  ctx.fill();
  ctx.fillStyle = P.base;
  ctx.fillRect(0, 10, len, 5);
  ctx.fillStyle = P.lit;
  for (let x = 6; x < len; x += 16) {
    ctx.beginPath();
    ctx.arc(x, 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let x = 30 + rng() * 30; x < len - 20; x += 70 + rng() * 60) crate(ctx, x, -4, 22 + rng() * 6, 0);
  ctx.restore();
}

/** A catwalk deck with a copper railing. */
function catwalk(ctx: Ctx, x0: number, x1: number, y: number, P: Pal): void {
  ctx.fillStyle = P.dark;
  ctx.fillRect(x0, y, x1 - x0, 8);
  ctx.fillStyle = P.base;
  ctx.fillRect(x0, y, x1 - x0, 3);
  // brackets under the deck
  ctx.strokeStyle = P.dark;
  ctx.lineWidth = 3;
  for (let x = x0 + 20; x < x1; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x + 26, y + 34);
    ctx.stroke();
  }
  ctx.strokeStyle = '#b8743e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x0, y - 26);
  ctx.lineTo(x1, y - 26);
  ctx.moveTo(x0, y - 13);
  ctx.lineTo(x1, y - 13);
  for (let x = x0; x <= x1; x += 30) {
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 26);
  }
  ctx.stroke();
}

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
        // catwalks between the boilers and conveyors carrying crates, as in the concept painting
        catwalk(ctx, w * 0.05, w * 0.3, ground - 250, metal);
        catwalk(ctx, w * 0.58, w * 0.85, ground - 300, metal);
        conveyor(ctx, w * 0.12, ground - 70, w * 0.32, ground - 150, ground, metal, makeRng(641));
        conveyor(ctx, w * 0.32, ground - 150, w * 0.5, ground - 150, ground, metal, makeRng(642));
        conveyor(ctx, w * 0.66, ground - 110, w * 0.95, ground - 60, ground, metal, makeRng(643));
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
  // (a warm rose haze, as in the concept painting's sunlit cavern; deep enough that distance
  // reads as colour, not as a pale fog washing the chambers out)
  haze: '#c098ac',
  // warm mauve-brown rock, as in the concept painting (not violet): the crystals carry the colour
  rock: { lit: '#d8b0b8', base: '#8a6070', dark: '#2e1a26', rim: '#ffe4ec' } as Pal,
  floss: { lit: '#fff0fa', base: '#f4a8d8', dark: '#9a5aa8', rim: '#ffffff' } as Pal,
  crystals: ['#ff9ad8', '#a8e8ff', '#d0a8ff', '#ffc870'],
};

/** A pink waterfall of floss syrup: streaked, bright at the lip, foaming into mist below. */
function flossFall(ctx: Ctx, x: number, top: number, bottom: number, wd: number, rng: () => number): void {
  ctx.save();
  // light spilling from the opening above
  const halo = ctx.createRadialGradient(x, top, 0, x, top, wd * 3);
  halo.addColorStop(0, 'rgba(255,236,244,0.55)');
  halo.addColorStop(1, 'rgba(255,236,244,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - wd * 3, top - wd * 3, wd * 6, wd * 6);
  const body = ctx.createLinearGradient(0, top, 0, bottom);
  body.addColorStop(0, 'rgba(255,240,248,0.95)');
  body.addColorStop(0.35, 'rgba(250,180,214,0.85)');
  body.addColorStop(1, 'rgba(240,150,200,0.7)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - wd * 0.5, top);
  ctx.lineTo(x + wd * 0.5, top);
  ctx.quadraticCurveTo(x + wd * 0.56, (top + bottom) / 2, x + wd * 0.62, bottom);
  ctx.lineTo(x - wd * 0.62, bottom);
  ctx.quadraticCurveTo(x - wd * 0.56, (top + bottom) / 2, x - wd * 0.5, top);
  ctx.fill();
  // falling streaks
  ctx.strokeStyle = 'rgba(255,250,252,0.6)';
  ctx.lineCap = 'round';
  for (let i = 0; i < Math.round(wd / 5); i++) {
    const sx = x + (rng() - 0.5) * wd * 0.95;
    const y0 = top + rng() * (bottom - top) * 0.5;
    ctx.lineWidth = 1 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, y0);
    ctx.lineTo(sx + (sx - x) * 0.08, y0 + 60 + rng() * (bottom - y0) * 0.6);
    ctx.stroke();
  }
  // mist billowing where it lands
  for (let i = 0; i < 9; i++) {
    const r = wd * (0.5 + rng() * 0.7);
    const mx = x + (rng() - 0.5) * wd * 2.4;
    const my = bottom - r * 0.3 - rng() * 20;
    const m = ctx.createRadialGradient(mx, my, 0, mx, my, r);
    m.addColorStop(0, 'rgba(255,240,248,0.7)');
    m.addColorStop(1, 'rgba(255,240,248,0)');
    ctx.fillStyle = m;
    ctx.fillRect(mx - r, my - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** A cave band: a ceiling hanging from the top and a floor rising from the bottom. */
function caveBand(ctx: Ctx, w: number, h: number, ceil: (x: number) => number, floor: (x: number) => number, P: Pal, tex: HTMLCanvasElement, rimAlpha: number): void {
  const top = new Path2D();
  top.moveTo(0, -2);
  for (let x = 0; x <= w; x += 6) top.lineTo(x, ceil(x));
  // (end on the ceiling at the very edge, so it meets the left edge when the layer wraps)
  top.lineTo(w, ceil(w));
  top.lineTo(w, -2);
  top.closePath();
  paintShape(ctx, top, { top: P.dark, bottom: P.base, y0: 0, y1: 200, tex, texAlpha: 0.35, rim: P.rim, rimWidth: 3, rimAlpha: rimAlpha * 0.6 });
  // (the far floor sinks into shade from its lit lip down: a flat mid tone across every layer's
  // floor stacked into one pale plane behind the play)
  paintShape(ctx, skylinePath(floor, 0, w, h), { top: mix(P.base, P.dark, 0.35), bottom: P.dark, y0: h - 340, y1: h - 120, tex, texAlpha: 0.35, rim: P.rim, rimWidth: 4, rimAlpha });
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
      cover: true,
      haze: 0.44,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const rng = makeRng(701);
        const rock = pal(CAVE.rock);
        for (let i = 0; i < 7; i++) {
          const x = ((i + 0.5) / 7) * w;
          glow(ctx, x, 280, 180, CAVE.crystals[i % 3], 0.4);
        }
        caveBand(ctx, w, h, skyline(w, 90, 60, 5, 702), skyline(w, 330, 50, 5, 703), rock, tex, 0.4);
        // the floss falls: pink cascades pouring from openings in the roof, misting where they land
        for (const [fx, fw] of [[0.16, 46], [0.47, 70], [0.81, 38]] as const) {
          wrap(w, fx * w, fw * 2, (xx) => flossFall(ctx, xx, 70, 330, fw, makeRng(Math.round(fx * 1000))));
        }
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
      cover: true,
      haze: 0.3,
      scale: 0.6,
      paint(ctx, w, h, pal) {
        const rng = makeRng(721);
        const rock = pal(CAVE.rock);
        const floss = pal(CAVE.floss);
        const fl = skyline(w, 350, 40, 4, 722);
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
        for (let i = 0; i < 4; i++) {
          const x = rng() * w;
          const seed = 730 + i;
          wrap(w, x, 200, (xx) => canopy(ctx, xx, fl(xx) - 20, 90, 40, makeRng(seed), floss, 0.9));
        }
        for (let i = 0; i < 18; i++) {
          const x = rng() * w;
          const seed = 750 + i;
          const col = CAVE.crystals[i % 4];
          const sz = 50 + rng() * 60;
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
      cover: true,
      haze: 0.16,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(771);
        const rock = pal(CAVE.rock);
        const floss = pal(CAVE.floss);
        const ce = skyline(w, 40, 40, 5, 772);
        const fl = skyline(w, 372, 30, 5, 773);
        for (let i = 0; i < 14; i++) {
          const x = rng() * w;
          const len = 80 + rng() * 170;
          const wd = 16 + rng() * 26;
          const seed = 780 + i;
          wrap(w, x, w, (xx) => cavespike(ctx, xx, ce(xx) - 6, len, wd, true, makeRng(seed), rock, tex));
        }
        for (let i = 0; i < 8; i++) {
          const x = rng() * w;
          const len = 60 + rng() * 120;
          const wd = 20 + rng() * 26;
          const seed = 800 + i;
          wrap(w, x, w, (xx) => cavespike(ctx, xx, fl(xx) + 10, len, wd, false, makeRng(seed), rock, tex));
        }
        caveBand(ctx, w, h, ce, fl, rock, tex, 0.6);
        for (let i = 0; i < 3; i++) {
          const x = rng() * w;
          const seed = 820 + i;
          wrap(w, x, w, (xx) => canopy(ctx, xx, fl(xx) - 14, 70, 34, makeRng(seed), floss, 0.8));
        }
        for (let i = 0; i < 10; i++) {
          const x = rng() * w;
          const seed = 840 + i;
          const col = CAVE.crystals[(i + 1) % 4];
          const sz = 30 + rng() * 30;
          wrap(w, x, w, (xx) => crystalCluster(ctx, xx, ce(xx) - 4, sz, makeRng(seed), col, false));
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
          const col = CAVE.crystals[i % 4];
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
  // warm brown rock, as in the concept painting
  rock: { lit: '#e8a878', base: '#a8643c', dark: '#52301c', rim: '#fff0e4' } as Pal,
  cloud: { lit: '#ffffff', base: '#f4f0fa', dark: '#c0c8ec', rim: '#ffffff' } as Pal,
  pine: { lit: '#b8e0d0', base: '#5a9a98', dark: '#1e4a5a', rim: '#f0fff8' } as Pal,
};

/** A snowy mountain range: peaks with a lit flank and a shaded flank and snowfields. */
/**
 * A snowy range after the Marshmallow Mountains painting: a craggy ridge of faceted brown rock,
 * west faces lit and east faces in cool shadow, cracked, with snow lodged on its ledges, and on
 * every summit a heavy pillowed cap of snow, lit on the left, blue in shade on the right, with a
 * scalloped edge where it drips over the rock.
 */
function craggySnowRange(ctx: Ctx, w: number, h: number, pts: { x: number; y: number }[], height: number, P: Pal, snow: Pal, tex: HTMLCanvasElement, rng: () => number): void {
  // the ridge: between each summit and valley, a few broken steps
  const ridge: { x: number; y: number }[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const q = pts[i];
    // (broken steps: a shoulder, a notch, a jutting crag, never a straight tent-side)
    const steps = 6;
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const jut = k % 2 ? -1 : 1;
      ridge.push({ x: a.x + (q.x - a.x) * (t + (rng() - 0.5) * 0.06), y: a.y + (q.y - a.y) * t + jut * (0.02 + rng() * 0.05) * height });
    }
    ridge.push(q);
  }
  const body = new Path2D();
  body.moveTo(0, h + 2);
  for (const q of ridge) body.lineTo(q.x, q.y);
  body.lineTo(w, h + 2);
  body.closePath();
  paintShape(ctx, body, { top: P.base, bottom: P.dark, y0: Math.min(...pts.map((q) => q.y)), y1: h, tex, texAlpha: 0.35 });
  ctx.save();
  ctx.clip(body);
  // facets: from each ridge point a face falls to the foot; west faces catch the light, east fall into shade
  for (let i = 0; i < ridge.length - 1; i++) {
    const a = ridge[i];
    const b = ridge[i + 1];
    const f = new Path2D();
    f.moveTo(a.x, a.y);
    f.lineTo(b.x, b.y);
    f.lineTo(b.x + (b.x - a.x) * 0.2, h + 2);
    f.lineTo(a.x + (b.x - a.x) * 0.1, h + 2);
    f.closePath();
    const up = b.y < a.y;
    ctx.globalAlpha = up ? 0.5 : 0.55;
    ctx.fillStyle = up ? P.lit : mix(P.dark, '#5a6a9a', 0.35);
    ctx.fill(f);
  }
  ctx.globalAlpha = 1;
  // cracks down the faces
  ctx.lineCap = 'round';
  for (let i = 0; i < ridge.length; i += 1) {
    if (rng() < 0.4) continue;
    const q = ridge[i];
    let x = q.x + (rng() - 0.5) * 20;
    let y = q.y + 20 + rng() * 30;
    ctx.strokeStyle = mix(P.dark, '#000000', 0.2);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rng() - 0.5) * 18;
      y += 20 + rng() * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // snow lodged on ledges down the faces
  for (let i = 0; i < 18; i++) {
    const q = ridge[Math.floor(rng() * ridge.length)];
    const x = q.x + (rng() - 0.5) * 80;
    const y = q.y + height * (0.3 + rng() * 0.5);
    const lw = 14 + rng() * 30;
    ctx.fillStyle = snow.base;
    ctx.beginPath();
    ctx.ellipse(x, y, lw, 4 + rng() * 3, (rng() - 0.5) * 0.3, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = snow.lit;
    ctx.beginPath();
    ctx.ellipse(x - lw * 0.2, y - 1, lw * 0.6, 2.5, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();
  // the snow: draped over each summit down to a scalloped drip line, and heaped in a thick
  // rounded pillow along the ridge itself
  const capDepth = (x: number) => {
    let best = Infinity;
    for (let i = 0; i < pts.length; i += 2) {
      const q = pts[i];
      for (const ox of [0, w, -w]) best = Math.min(best, q.y + Math.abs(q.x + ox - x) * 0.6);
    }
    return best + height * 0.22 + Math.sin(x * 0.09) * 7 + Math.abs(Math.sin(x * 0.045)) * 12;
  };
  const cap = new Path2D();
  cap.moveTo(0, -2);
  for (let x = 0; x <= w; x += 6) cap.lineTo(x, capDepth(x));
  cap.lineTo(w, -2);
  cap.closePath();
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = snow.base;
  ctx.fill(cap);
  ctx.clip(cap);
  // lit west slopes of the snow, blue shade on the east
  for (let i = 0; i < ridge.length - 1; i++) {
    const a = ridge[i];
    const b = ridge[i + 1];
    const f = new Path2D();
    f.moveTo(a.x, a.y - 4);
    f.lineTo(b.x, b.y - 4);
    f.lineTo(b.x + (b.x - a.x) * 0.2, h);
    f.lineTo(a.x + (b.x - a.x) * 0.1, h);
    f.closePath();
    ctx.fillStyle = b.y < a.y ? snow.lit : mix(snow.dark, snow.base, 0.4);
    ctx.globalAlpha = b.y < a.y ? 0.9 : 0.75;
    ctx.fill(f);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // the soft shadow under the drip line, on the rock
  ctx.save();
  ctx.clip(body);
  ctx.strokeStyle = mix(P.dark, '#3a3a6a', 0.3);
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 6) (x === 0 ? ctx.moveTo(x, capDepth(x) + 3) : ctx.lineTo(x, capDepth(x) + 3));
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
  // the pillow along the ridge: thick, rounded, lit on top
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = snow.base;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ridge.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y + 2) : ctx.moveTo(q.x, q.y + 2)));
  ctx.stroke();
  ctx.strokeStyle = snow.lit;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ridge.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y - 1) : ctx.moveTo(q.x, q.y - 1)));
  ctx.stroke();
}

function range(ctx: Ctx, w: number, h: number, base: number, peaks: number, height: number, seed: number, P: Pal, tex: HTMLCanvasElement, snowCap?: Pal): void {
  const rng = makeRng(seed);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= peaks; i++) {
    const x = (i / peaks) * w;
    pts.push({ x, y: base - height * (0.55 + rng() * 0.45) });
    if (i < peaks) pts.push({ x: x + (w / peaks) * (0.4 + rng() * 0.2), y: base - height * (0.05 + rng() * 0.25) });
  }
  pts[pts.length - 1].y = pts[0].y; // wraps
  // (rounded summits, softened by snow, as in the concept painting; not sharp triangles)
  const p = new Path2D();
  p.moveTo(0, h + 2);
  p.lineTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const q = pts[i];
    p.quadraticCurveTo(a.x + (q.x - a.x) * 0.25, a.y, (a.x + q.x) / 2, (a.y + q.y) / 2);
    p.quadraticCurveTo(q.x - (q.x - a.x) * 0.25, q.y, q.x, q.y);
  }
  p.lineTo(w, h + 2);
  p.closePath();
  paintShape(ctx, p, { top: P.lit, bottom: P.dark, y0: base - height, y1: h, tex, texAlpha: 0.3, rim: P.rim, rimWidth: 4, rimAlpha: 0.6 });
  if (snowCap) {
    craggySnowRange(ctx, w, h, pts, height, P, snowCap, tex, rng);
    return;
  }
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

/** A timber lattice tower for the cable car, with a crossbar carrying the cables. */
function cableTower(ctx: Ctx, x: number, ground: number, h: number, P: Pal): void {
  ctx.save();
  ctx.strokeStyle = P.dark;
  ctx.lineCap = 'round';
  const bw = h * 0.16;
  const tw = h * 0.05;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - bw, ground);
  ctx.lineTo(x - tw, ground - h);
  ctx.moveTo(x + bw, ground);
  ctx.lineTo(x + tw, ground - h);
  ctx.stroke();
  ctx.lineWidth = 2;
  const n = 6;
  for (let i = 0; i < n; i++) {
    const y0 = ground - (h * i) / n;
    const y1 = ground - (h * (i + 1)) / n;
    const w0 = bw + (tw - bw) * (i / n);
    const w1 = bw + (tw - bw) * ((i + 1) / n);
    ctx.beginPath();
    ctx.moveTo(x - w0, y0);
    ctx.lineTo(x + w1, y1);
    ctx.moveTo(x + w0, y0);
    ctx.lineTo(x - w1, y1);
    ctx.moveTo(x - w1, y1);
    ctx.lineTo(x + w1, y1);
    ctx.stroke();
  }
  // crossbar and a cap of snow
  ctx.fillStyle = P.base;
  ctx.fillRect(x - h * 0.13, ground - h - 6, h * 0.26, 8);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, ground - h - 7, h * 0.14, 4, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

/** A cable-car gondola: a rounded cabin with windows, hanging from its arm. */
function gondola(ctx: Ctx, x: number, y: number, P: Pal): void {
  ctx.save();
  ctx.strokeStyle = P.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 22);
  ctx.stroke();
  const cw = 46;
  const ch = 34;
  const top = y + 22;
  const body = new Path2D();
  body.roundRect(x - cw / 2, top, cw, ch, 10);
  const g = ctx.createLinearGradient(0, top, 0, top + ch);
  g.addColorStop(0, P.lit);
  g.addColorStop(1, P.dark);
  ctx.fillStyle = g;
  ctx.fill(body);
  ctx.lineWidth = 2;
  ctx.stroke(body);
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  for (let i = 0; i < 3; i++) ctx.fillRect(x - cw / 2 + 6 + i * 12.5, top + 7, 9, 11);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, top + 1, cw * 0.45, 4, 0, Math.PI, 0);
  ctx.fill();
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
      haze: 0.28,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        range(ctx, w, h, h - 60, 5, 470, 901, pal(MALLOW.rock), tex, pal(MALLOW.snow));
      },
    },
    // 1: a cloud sea between the ranges
    {
      w: 2048,
      h: 520,
      baseY: -60,
      parallax: 0.07,
      haze: 0.16,
      scale: 0.55,
      paint(ctx, w, h, pal) {
        const rng = makeRng(911);
        range(ctx, w, h, h - 40, 7, 300, 912, pal(MALLOW.rock), tex, pal(MALLOW.snow));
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
          wrap(w, x, ph * 0.7, (xx) => pine(ctx, xx, f(xx) + 14, ph, pn));
        }
        // the old mine, as in the concept painting: rock outcrops with timbered tunnel mouths,
        // plank scaffolds on braced legs and ladders, rope fences along the snow
        const woodM = pal({ lit: '#d8a878', base: '#9a6440', dark: '#5a3620', rim: '#ffe8c8' });
        const rockM = pal(MALLOW.rock);
        for (const u of [0.22, 0.52, 0.78]) {
          const x = u * w;
          wrap(w, x, 160, (xx) => mineOutcrop(ctx, xx, f(xx) + 16, woodM, rockM, snow, makeRng(Math.round(u * 1000) + 7)));
        }
        // the cable car: lattice towers on the slopes, cables sagging between, a gondola on its way
        const towers = [0.08, 0.36, 0.64, 0.9].map((u) => ({ x: u * w, y: f(u * w) - 105 }));
        const wood = pal({ lit: '#d8a878', base: '#9a6440', dark: '#5a3620', rim: '#ffe8c8' });
        ctx.strokeStyle = mix(wood.dark, '#000000', 0.2);
        ctx.lineWidth = 2;
        for (let i = 0; i < towers.length; i++) {
          const a = towers[i];
          const b = towers[(i + 1) % towers.length];
          const bx = i === towers.length - 1 ? b.x + w : b.x;
          for (const off of [0, 9]) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y + off);
            ctx.quadraticCurveTo((a.x + bx) / 2, (a.y + b.y) / 2 + off + 40, bx, b.y + off);
            ctx.stroke();
            if (bx > w) {
              ctx.beginPath();
              ctx.moveTo(a.x - w, a.y + off);
              ctx.quadraticCurveTo((a.x - w + b.x) / 2, (a.y + b.y) / 2 + off + 40, b.x, b.y + off);
              ctx.stroke();
            }
          }
        }
        for (const t of towers) cableTower(ctx, t.x, f(t.x) + 10, f(t.x) + 10 - t.y, wood);
        // a gondola hanging from the cable between the second and third towers
        {
          const a = towers[1];
          const b = towers[2];
          const u = 0.4;
          const gx = a.x + (b.x - a.x) * u;
          const gy = a.y + (b.y - a.y) * u + 40 * 4 * u * (1 - u);
          gondola(ctx, gx, gy, wood);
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
          wrap(w, x, ph * 0.7, (xx) => pine(ctx, xx, f(xx) + 10, ph, pn));
        }
      },
    },
  ];
  return build(L, MALLOW.haze);
}

/**
 * An old mine working on the snowy slopes, after the Marshmallow Mountains painting: a brown
 * rock outcrop under a pillow of snow, a tunnel mouth framed in timber, a plank scaffold on
 * cross-braced legs with a ladder up to it, and a rope fence on posts along the snow.
 */
function mineOutcrop(ctx: Ctx, x: number, ground: number, wood: Pal, rock: Pal, snow: Pal, rng: () => number): void {
  const rw = 110 + rng() * 30;
  const rh = 120 + rng() * 30;
  // the outcrop
  const o = new Path2D();
  o.moveTo(x - rw, ground);
  o.lineTo(x - rw * 0.9, ground - rh * 0.55);
  o.lineTo(x - rw * 0.55, ground - rh * 0.9);
  o.lineTo(x - rw * 0.1, ground - rh);
  o.lineTo(x + rw * 0.4, ground - rh * 0.85);
  o.lineTo(x + rw * 0.8, ground - rh * 0.5);
  o.lineTo(x + rw, ground);
  o.closePath();
  paintShape(ctx, o, { top: rock.lit, bottom: rock.dark, y0: ground - rh, y1: ground, x0: x - rw, x1: x + rw, rim: rock.rim, rimWidth: 2, rimAlpha: 0.4 });
  ctx.save();
  ctx.clip(o);
  ctx.fillStyle = mix(rock.dark, '#4a5a8a', 0.3);
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(x - rw * 0.1, ground - rh);
  ctx.lineTo(x + rw * 1.2, ground - rh * 0.6);
  ctx.lineTo(x + rw * 1.2, ground);
  ctx.lineTo(x + rw * 0.1, ground);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = rock.dark;
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 4; k++) {
    const cx = x - rw * 0.7 + rng() * rw * 1.4;
    let cy = ground - rh * (0.4 + rng() * 0.4);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let j = 0; j < 3; j++) ctx.lineTo(cx + (rng() - 0.5) * 16, (cy += 14));
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // a pillow of snow on top, with icicles under its lip
  const cap = new Path2D();
  cap.moveTo(x - rw * 0.95, ground - rh * 0.5);
  cap.quadraticCurveTo(x - rw * 0.7, ground - rh * 1.02, x - rw * 0.1, ground - rh * 1.08);
  cap.quadraticCurveTo(x + rw * 0.5, ground - rh * 1.0, x + rw * 0.85, ground - rh * 0.48);
  cap.quadraticCurveTo(x + rw * 0.4, ground - rh * 0.72, x - rw * 0.1, ground - rh * 0.8);
  cap.quadraticCurveTo(x - rw * 0.6, ground - rh * 0.75, x - rw * 0.95, ground - rh * 0.5);
  cap.closePath();
  paintShape(ctx, cap, { top: '#ffffff', bottom: snow.base, y0: ground - rh * 1.08, y1: ground - rh * 0.5, x0: x - rw, x1: x + rw, rim: snow.dark, rimWidth: 2, rimAlpha: 0.35 });
  ctx.fillStyle = '#dce6fa';
  for (let k = 0; k < 7; k++) {
    const ix = x - rw * 0.6 + k * rw * 0.2;
    const iy = ground - rh * 0.78 + Math.abs(k - 3) * rh * 0.04;
    ctx.beginPath();
    ctx.moveTo(ix - 3, iy);
    ctx.lineTo(ix + 3, iy);
    ctx.lineTo(ix, iy + 8 + rng() * 10);
    ctx.closePath();
    ctx.fill();
  }
  // the tunnel mouth, framed in timber
  const tx = x - rw * 0.25;
  const th = 54;
  const tw = 40;
  ctx.fillStyle = '#1e1418';
  ctx.beginPath();
  ctx.moveTo(tx - tw / 2, ground);
  ctx.lineTo(tx - tw / 2, ground - th + 14);
  ctx.quadraticCurveTo(tx, ground - th - 6, tx + tw / 2, ground - th + 14);
  ctx.lineTo(tx + tw / 2, ground);
  ctx.closePath();
  ctx.fill();
  const beam = (x0: number, y0: number, x1: number, y1: number, wd: number) => {
    ctx.strokeStyle = wood.dark;
    ctx.lineWidth = wd + 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = wood.base;
    ctx.lineWidth = wd;
    ctx.stroke();
    ctx.strokeStyle = wood.lit;
    ctx.lineWidth = wd * 0.35;
    ctx.beginPath();
    ctx.moveTo(x0 - wd * 0.25, y0);
    ctx.lineTo(x1 - wd * 0.25, y1);
    ctx.stroke();
  };
  ctx.lineCap = 'butt';
  beam(tx - tw / 2 - 2, ground, tx - tw / 2 - 2, ground - th + 4, 6);
  beam(tx + tw / 2 + 2, ground, tx + tw / 2 + 2, ground - th + 4, 6);
  beam(tx - tw / 2 - 8, ground - th + 4, tx + tw / 2 + 8, ground - th + 4, 7);
  // the scaffold to the right: a plank deck on braced legs, a ladder up
  const sx = x + rw * 0.45;
  const sy = ground - 58;
  const sw = 66;
  beam(sx, ground, sx, sy, 5);
  beam(sx + sw, ground, sx + sw, sy, 5);
  beam(sx + 2, ground - 6, sx + sw - 2, sy + 6, 3);
  beam(sx + sw - 2, ground - 6, sx + 2, sy + 6, 3);
  beam(sx - 6, sy, sx + sw + 6, sy, 6);
  ctx.strokeStyle = mix(wood.dark, '#000000', 0.2);
  ctx.lineWidth = 1;
  for (let k = 1; k < 7; k++) {
    ctx.beginPath();
    ctx.moveTo(sx - 6 + k * 11, sy - 3);
    ctx.lineTo(sx - 6 + k * 11, sy + 3);
    ctx.stroke();
  }
  // snow on the deck
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath();
  ctx.ellipse(sx + sw * 0.45, sy - 3, sw * 0.5, 3.5, 0, Math.PI, 0);
  ctx.fill();
  // the ladder
  const lx = sx + sw + 10;
  beam(lx, ground, lx - 6, sy, 2.5);
  beam(lx + 12, ground, lx + 6, sy, 2.5);
  for (let k = 1; k < 6; k++) {
    const t = k / 6;
    beam(lx - 6 * t, ground - (ground - sy) * t, lx + 12 - 6 * t, ground - (ground - sy) * t, 2);
  }
  // a rope fence on posts along the snow, to the left
  const posts = [x - rw - 70, x - rw - 35, x - rw];
  ctx.strokeStyle = '#a88a5a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let k = 0; k < posts.length - 1; k++) {
    ctx.moveTo(posts[k], ground - 18);
    ctx.quadraticCurveTo((posts[k] + posts[k + 1]) / 2, ground - 10, posts[k + 1], ground - 18);
  }
  ctx.stroke();
  for (const px of posts) {
    beam(px, ground + 2, px, ground - 22, 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(px, ground - 23, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'round';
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

/** A sunken ship: a listing hull with planks and a gun port, two broken masts with torn sails. */
function shipwreck(ctx: Ctx, x: number, ground: number, P: Pal): void {
  ctx.save();
  ctx.translate(x, ground);
  ctx.rotate(-0.08);
  const hull = new Path2D();
  hull.moveTo(-230, -120);
  hull.lineTo(170, -110);
  hull.quadraticCurveTo(250, -140, 260, -170);
  hull.lineTo(230, -60);
  hull.quadraticCurveTo(120, 20, -150, 10);
  hull.quadraticCurveTo(-220, -20, -230, -120);
  hull.closePath();
  const g = ctx.createLinearGradient(0, -170, 0, 20);
  g.addColorStop(0, P.lit);
  g.addColorStop(1, P.dark);
  ctx.fillStyle = g;
  ctx.fill(hull);
  ctx.save();
  ctx.clip(hull);
  ctx.strokeStyle = P.dark;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  for (let y = -100; y < 20; y += 16) {
    ctx.beginPath();
    ctx.moveTo(-240, y);
    ctx.quadraticCurveTo(0, y + 14, 260, y - 30);
    ctx.stroke();
  }
  // a hole stove in the side
  ctx.globalAlpha = 1;
  ctx.fillStyle = P.dark;
  ctx.beginPath();
  ctx.moveTo(-40, -70);
  ctx.lineTo(10, -82);
  ctx.lineTo(30, -40);
  ctx.lineTo(0, -20);
  ctx.lineTo(-50, -30);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // masts, yards and torn sails
  ctx.strokeStyle = P.base;
  ctx.lineCap = 'round';
  for (const [mx, mh, lean] of [[-80, 300, -0.05], [90, 230, 0.12]] as const) {
    ctx.save();
    ctx.translate(mx, -115);
    ctx.rotate(lean);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -mh);
    ctx.stroke();
    ctx.lineWidth = 6;
    for (const yy of [-mh * 0.55, -mh * 0.85]) {
      ctx.beginPath();
      ctx.moveTo(-60, yy);
      ctx.lineTo(60, yy + 6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(230,220,190,0.45)';
      ctx.beginPath();
      ctx.moveTo(-55, yy + 4);
      ctx.lineTo(50, yy + 10);
      ctx.lineTo(38, yy + 60);
      ctx.lineTo(10, yy + 40);
      ctx.lineTo(-20, yy + 70);
      ctx.lineTo(-50, yy + 44);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** The shell palace: spiral shell towers on a coral terrace, windows glowing. */
function shellPalace(ctx: Ctx, x: number, ground: number, P: Pal, glowCol: string): void {
  ctx.save();
  const spire = (cx: number, base: number, hh: number, ww: number) => {
    const p = new Path2D();
    p.moveTo(cx - ww / 2, base);
    p.quadraticCurveTo(cx - ww * 0.42, base - hh * 0.5, cx, base - hh);
    p.quadraticCurveTo(cx + ww * 0.42, base - hh * 0.5, cx + ww / 2, base);
    p.closePath();
    paintShape(ctx, p, { top: P.lit, bottom: P.dark, y0: base - hh, y1: base, x0: cx - ww / 2, x1: cx + ww / 2, rim: P.rim, rimWidth: 3, rimAlpha: 0.6 });
    // the spiral whorls
    ctx.save();
    ctx.clip(p);
    ctx.strokeStyle = P.dark;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 3;
    for (let k = 1; k < 7; k++) {
      const y = base - hh * (k / 7);
      ctx.beginPath();
      ctx.moveTo(cx - ww, y + ww * 0.15);
      ctx.lineTo(cx + ww, y - ww * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  };
  // terrace
  const ter = new Path2D();
  ter.roundRect(x - 150, ground - 90, 300, 100, 30);
  paintShape(ctx, ter, { top: P.base, bottom: P.dark, y0: ground - 90, y1: ground + 10, rim: P.rim, rimWidth: 3, rimAlpha: 0.4 });
  spire(x - 85, ground - 80, 200, 80);
  spire(x + 70, ground - 80, 150, 64);
  spire(x - 5, ground - 80, 300, 110);
  // arched doorway and glowing windows
  ctx.fillStyle = P.dark;
  ctx.beginPath();
  ctx.moveTo(x - 26, ground - 2);
  ctx.lineTo(x - 26, ground - 50);
  ctx.arc(x, ground - 50, 26, Math.PI, 0);
  ctx.lineTo(x + 26, ground - 2);
  ctx.closePath();
  ctx.fill();
  for (const [wx, wy] of [[-85, -160], [-5, -200], [-5, -280], [70, -150], [-110, -60], [100, -55]] as const) {
    glow(ctx, x + wx, ground + wy, 22, glowCol, 0.55);
    ctx.fillStyle = glowCol;
    ctx.beginPath();
    ctx.ellipse(x + wx, ground + wy, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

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
        // the bay's landmarks, as in the concept painting: a sunken ship and the shell palace
        const wood = pal({ lit: '#b08a60', base: '#6a4a30', dark: '#2a1c14', rim: '#e8d0a0' });
        const shell = pal({ lit: '#fff0e0', base: '#d8b8b0', dark: '#6a6a88', rim: '#ffffff' });
        wrap(w, w * 0.3, 320, (xx) => shipwreck(ctx, xx, h - 175, wood));
        wrap(w, w * 0.76, 220, (xx) => shellPalace(ctx, xx, h - 165, shell, '#7af8ff'));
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
        const hz = (c: string) => mix(c, BAY.haze, 0.08);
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

// ============================================================================ Challenger Deep
const DEEP = {
  // dark slate, teal-grey rather than royal blue, as in the concept painting: the glow is the colour
  // (a deep teal murk, never black: shapes in the distance fade toward it)
  haze: '#16323e',
  rock: { lit: '#587680', base: '#28404a', dark: '#0e1e26', rim: '#5ae8ff' } as Pal,
  silt: { lit: '#4a626a', base: '#24363e', dark: '#0c1a20', rim: '#6af0ff' } as Pal,
  glow: ['#5af8ff', '#8ab0ff', '#c88aff'],
};

/** A hydrothermal vent: a knobbly chimney of dark rock breathing a plume of grey smoke. */
function vent(ctx: Ctx, x: number, ground: number, h: number, rng: () => number, P: Pal): void {
  const w0 = h * 0.28;
  const w1 = h * 0.1;
  const p = new Path2D();
  p.moveTo(x - w0, ground);
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    p.lineTo(x - (w0 + (w1 - w0) * t) - rng() * 6, ground - h * t);
  }
  p.lineTo(x + w1, ground - h);
  for (let i = 5; i >= 0; i--) {
    const t = i / 6;
    p.lineTo(x + (w0 + (w1 - w0) * t) + rng() * 6, ground - h * t);
  }
  p.closePath();
  // (knobbly slate lit on its upper-left flank, not a black cutout)
  paintShape(ctx, p, { top: mix(P.base, P.lit, 0.4), bottom: P.base, y0: ground - h, y1: ground, x0: x - w0, x1: x + w0, rim: P.rim, rimWidth: 2, rimAlpha: 0.35 });
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = P.lit;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(x - w0 - 8, ground - h, w0 * 0.7, h);
  ctx.fillStyle = P.dark;
  ctx.globalAlpha = 0.3;
  ctx.fillRect(x + w1 * 0.4, ground - h, w0, h);
  ctx.restore();
  ctx.globalAlpha = 1;
  // the plume: grey puffs widening as they rise, a faint warm glow at the mouth
  glow(ctx, x, ground - h, w1 * 2.5, '#ff8a5a', 0.25);
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    const r = w1 * (1 + t * 3.5);
    const px = x + Math.sin(t * 4 + rng()) * w1 * t * 2;
    const py = ground - h - t * h * 1.4;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(120,140,150,${0.35 * (1 - t)})`);
    g.addColorStop(1, 'rgba(120,140,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
}

/** Bioluminescent specks scattered over a region: tiny cyan lights with soft halos. */
function specks(ctx: Ctx, w: number, y0: number, y1: number, n: number, rng: () => number, size = 1.6): void {
  for (let i = 0; i < n; i++) {
    const x = rng() * w;
    const y = y0 + rng() * (y1 - y0);
    const c = DEEP.glow[Math.floor(rng() * DEEP.glow.length)];
    const gr = size * (5 + rng() * 6);
    const ga = 0.25 + rng() * 0.25;
    const dr = size * (0.6 + rng() * 0.6);
    wrap(w, x, gr, (xx) => {
      glow(ctx, xx, y, gr, c, ga);
      ctx.fillStyle = mix(c, '#ffffff', 0.5);
      ctx.beginPath();
      ctx.arc(xx, y, dr, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

/** A great shadow swimming through the dark far away: a whale-like body and a slow tail. */
function leviathan(ctx: Ctx, x: number, y: number, len: number, color: string): void {
  const h = len * 0.22;
  const p = new Path2D();
  p.moveTo(x - len * 0.5, y);
  p.bezierCurveTo(x - len * 0.45, y - h, x + len * 0.15, y - h * 1.1, x + len * 0.42, y - h * 0.2);
  p.lineTo(x + len * 0.62, y - h * 0.55);
  p.lineTo(x + len * 0.56, y);
  p.lineTo(x + len * 0.62, y + h * 0.5);
  p.lineTo(x + len * 0.42, y + h * 0.15);
  p.bezierCurveTo(x + len * 0.1, y + h * 0.75, x - len * 0.4, y + h * 0.7, x - len * 0.5, y);
  p.closePath();
  ctx.fillStyle = color;
  ctx.fill(p);
  // a pectoral fin and a faint eye light
  ctx.beginPath();
  ctx.moveTo(x - len * 0.18, y + h * 0.35);
  ctx.quadraticCurveTo(x - len * 0.05, y + h * 1.1, x + len * 0.02, y + h * 0.4);
  ctx.fill();
  glow(ctx, x - len * 0.38, y - h * 0.1, len * 0.03, '#5af8ff', 0.5);
}

/** A tube worm colony: ringed chalky tubes, lit down their left side, each crowned with a dark collar
 *  and a feathery plume that glows. */
function tubeWorms(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, color: string): void {
  const n = 4 + Math.floor(rng() * 4);
  const worms = [];
  for (let i = 0; i < n; i++) worms.push({ tx: x + (rng() - 0.5) * size, th: size * (0.6 + rng() * 0.9), lean: (rng() - 0.5) * size * 0.3, ph: rng() });
  // (the tallest stand at the back)
  worms.sort((a, b) => b.th - a.th);
  for (const { tx, th, lean, ph } of worms) {
    const at = (t: number) => {
      // the quadratic curve from the root to the mouth, and its unit normal
      const mx = tx + lean * 0.3;
      const my = ground - th * 0.6;
      const ex = tx + lean;
      const ey = ground - th;
      const px = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * mx + t * t * ex;
      const py = (1 - t) * (1 - t) * ground + 2 * (1 - t) * t * my + t * t * ey;
      const dx = 2 * (1 - t) * (mx - tx) + 2 * t * (ex - mx);
      const dy = 2 * (1 - t) * (my - ground) + 2 * t * (ey - my);
      const l = Math.hypot(dx, dy) || 1;
      return { px, py, nx: -dy / l, ny: dx / l };
    };
    const r0 = Math.max(1.4, size * 0.042);
    const width = (t: number) => r0 * (1.15 - 0.3 * t);
    const tube = new Path2D();
    const N = 14;
    for (let k = 0; k <= N; k++) {
      const { px, py, nx, ny } = at(k / N);
      const r = width(k / N);
      if (k === 0) tube.moveTo(px + nx * r, py + ny * r);
      else tube.lineTo(px + nx * r, py + ny * r);
    }
    for (let k = N; k >= 0; k--) {
      const { px, py, nx, ny } = at(k / N);
      const r = width(k / N);
      tube.lineTo(px - nx * r, py - ny * r);
    }
    tube.closePath();
    ctx.fillStyle = '#4a5078';
    ctx.fill(tube);
    ctx.save();
    ctx.clip(tube);
    // the lit flank (the normal points right of the upward tangent, so the lit side is -n)
    ctx.strokeStyle = '#9aa4cc';
    ctx.lineWidth = r0 * 0.9;
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const { px, py, nx, ny } = at(k / N);
      const r = width(k / N) * 0.55;
      if (k === 0) ctx.moveTo(px - nx * r, py - ny * r);
      else ctx.lineTo(px - nx * r, py - ny * r);
    }
    ctx.stroke();
    // growth rings across the tube
    ctx.strokeStyle = 'rgba(30,30,60,0.45)';
    ctx.lineWidth = Math.max(0.6, r0 * 0.25);
    const rings = Math.max(3, Math.round(th / (r0 * 2.6)));
    for (let k = 1; k < rings; k++) {
      const { px, py, nx, ny } = at((k + ph * 0.5) / rings);
      ctx.beginPath();
      ctx.moveTo(px - nx * r0 * 1.3, py - ny * r0 * 1.3);
      ctx.lineTo(px + nx * r0 * 1.3, py + ny * r0 * 1.3);
      ctx.stroke();
    }
    ctx.restore();
    const top = at(1);
    glow(ctx, top.px, top.py - size * 0.05, size * 0.24, color, 0.5);
    // the plume: a fan of feathery filaments opening from the mouth, pale at their tips
    const fl = size * (0.12 + ph * 0.06);
    ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + ((k - 3) / 3) * 0.95 + (ph - 0.5) * 0.3;
      const ex = top.px + Math.cos(a) * fl;
      const ey = top.py + Math.sin(a) * fl;
      ctx.strokeStyle = mix(color, '#1a2040', 0.25);
      ctx.lineWidth = Math.max(1, r0 * 0.75);
      ctx.beginPath();
      ctx.moveTo(top.px, top.py);
      ctx.quadraticCurveTo(top.px + Math.cos(a) * fl * 0.5 - Math.sin(a) * fl * 0.15, top.py + Math.sin(a) * fl * 0.5, ex, ey);
      ctx.stroke();
      ctx.fillStyle = mix(color, '#ffffff', 0.45);
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(0.8, r0 * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    // the dark collar the plume springs from
    ctx.fillStyle = '#262a48';
    ctx.beginPath();
    ctx.ellipse(top.px, top.py, r0 * 1.05, r0 * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A drifting jellyfish silhouette: a glowing bell and trailing threads. */
function jelly(ctx: Ctx, x: number, y: number, r: number, color: string, rng: () => number): void {
  glow(ctx, x, y, r * 2.4, color, 0.3);
  ctx.strokeStyle = mix(color, '#000000', 0.3);
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = Math.max(1, r * 0.06);
  for (let i = 0; i < 6; i++) {
    const tx = x + (i / 5 - 0.5) * r * 1.4;
    ctx.beginPath();
    ctx.moveTo(tx, y + r * 0.2);
    ctx.bezierCurveTo(tx + (rng() - 0.5) * r, y + r * 1.2, tx + (rng() - 0.5) * r, y + r * 2, tx + (rng() - 0.5) * r * 0.6, y + r * (2.4 + rng()));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.75, 0, Math.PI, 0);
  ctx.quadraticCurveTo(x, y + r * 0.35, x - r, y);
  ctx.fillStyle = mix(color, '#0a1a3a', 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.25, y - r * 0.4, r * 0.35, r * 0.15, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
}

export function deepLayers(): LayerArt[] {
  const tex = noiseTexture(256, 6, 91, 5, 1.2);
  const L: SceneLayer[] = [
    // 0: the abyss itself: black water, a leviathan passing far off, dim spires below
    {
      w: 2048,
      h: 760,
      baseY: -80,
      parallax: 0.03,
      haze: 0.7,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const rng = makeRng(901);
        const rock = pal(DEEP.rock);
        leviathan(ctx, w * 0.3, h * 0.38, 900, mix(DEEP.haze, '#000000', 0.45));
        leviathan(ctx, w * 0.82, h * 0.2, 420, mix(DEEP.haze, '#000000', 0.3));
        specks(ctx, w, h * 0.05, h * 0.7, 60, rng, 1.2);
        for (let i = 0; i < 5; i++) {
          const x = ((i + 0.5) / 5) * w + (rng() - 0.5) * 140;
          const sh = 220 + rng() * 260;
          const sw = 50 + rng() * 60;
          const seed = 910 + i;
          wrap(w, x, sw * 1.5, (xx) => paintShape(ctx, spirePath(xx, h + 10, sh, sw, makeRng(seed)), { top: rock.base, bottom: rock.dark, y0: h - sh, y1: h, x0: xx - sw * 1.5, x1: xx + sw * 1.5, tex, texAlpha: 0.25, rim: rock.rim, rimWidth: 3, rimAlpha: 0.2 }));
        }
      },
    },
    // 1: the trench walls: towering dark cliffs freckled with living light
    {
      w: 2048,
      h: 700,
      baseY: -60,
      parallax: 0.09,
      cover: true,
      haze: 0.45,
      scale: 0.6,
      paint(ctx, w, h, pal) {
        const rng = makeRng(931);
        const rock = pal(DEEP.rock);
        const arch = archPath(w * 0.62, 360, 520, 300, 80, makeRng(932));
        paintShape(ctx, arch, { top: rock.base, bottom: rock.dark, y0: 60, y1: 360, tex, texAlpha: 0.3, rim: rock.rim, rimWidth: 4, rimAlpha: 0.3 });
        const f = skyline(w, 340, 80, 4, 933);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.base, bottom: rock.dark, y0: h - 240, y1: h, tex, texAlpha: 0.3, rim: rock.rim, rimWidth: 4, rimAlpha: 0.35 });
        specks(ctx, w, h * 0.5, h, 90, rng, 1.4);
        for (let i = 0; i < 5; i++) {
          const x = rng() * w;
          const y = h * (0.15 + rng() * 0.35);
          const r = 16 + rng() * 14;
          const seed = 940 + i;
          wrap(w, x, r * 3, (xx) => jelly(ctx, xx, y, r, DEEP.glow[i % 3], makeRng(seed)));
        }
      },
    },
    // 2: vents and tube-worm gardens on dark shelves
    {
      w: 1792,
      h: 560,
      baseY: -40,
      parallax: 0.2,
      cover: true,
      haze: 0.2,
      scale: 0.75,
      paint(ctx, w, h, pal) {
        const rng = makeRng(951);
        const rock = pal(DEEP.rock);
        // (hung from the top of the view: the shelf sits just above the level's own ground)
        const f = skyline(w, 330, 50, 4, 952);
        // (slate in the teal murk, never a black band: it darkens only a little toward its foot)
        paintShape(ctx, skylinePath(f, 0, w, h), { top: rock.lit, bottom: mix(rock.base, rock.dark, 0.35), y0: h - 240, y1: h, tex, texAlpha: 0.4, rim: rock.rim, rimWidth: 4, rimAlpha: 0.5 });
        // smoking vent chimneys, as in the concept painting
        for (const [u, vh] of [[0.12, 150], [0.47, 200], [0.8, 120]] as const) {
          wrap(w, u * w, 200, (xx) => vent(ctx, xx, f(xx) + 10, vh, makeRng(Math.round(u * 977)), rock));
        }
        for (let i = 0; i < 12; i++) {
          // (each colony's tubes are kept clear of the wrap column, only their soft glow crosses it:
          // a near-vertical tube edge on the seam reads as a cut however exactly the copies line up)
          const u = rng();
          const seed = 960 + i;
          const size = 70 + rng() * 60;
          const x = size * 0.8 + u * (w - size * 1.6);
          wrap(w, x, size * 1.5, (xx) => tubeWorms(ctx, xx, f(xx) + 8, size, makeRng(seed), DEEP.glow[seed % 3]));
        }
        // (wrapped like everything else: a jelly's glow near an edge would otherwise be cut at the seam)
        for (let i = 0; i < 4; i++) {
          const jx = rng() * w;
          const jy = h * (0.1 + rng() * 0.3);
          const jr = 22 + rng() * 12;
          wrap(w, jx, jr * 3, (xx) => jelly(ctx, xx, jy, jr, DEEP.glow[(i + 1) % 3], makeRng(975 + i)));
        }
      },
    },
    // 3: the silt close to the path, with glowing anemones
    {
      w: 1536,
      h: 300,
      baseY: -40,
      parallax: 0.42,
      haze: 0.05,
      scale: 1,
      paint(ctx, w, h, pal) {
        const rng = makeRng(981);
        const f = skyline(w, h - 70, 36, 4, 982);
        const silt = pal(DEEP.silt);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: silt.lit, bottom: silt.dark, y0: h - 110, y1: h, tex, texAlpha: 0.35, rim: silt.rim, rimWidth: 3, rimAlpha: 0.5 });
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          const seed = 990 + i;
          wrap(w, x, 70, (xx) => {
            const r2 = makeRng(seed);
            if (i % 3) anemone(ctx, xx, f(xx) + 6, 26 + r2() * 14, r2, DEEP.glow[i % 3]);
            else tubeWorms(ctx, xx, f(xx) + 6, 34 + r2() * 14, r2, DEEP.glow[(i + 1) % 3]);
          });
        }
      },
    },
  ];
  return build(L, DEEP.haze);
}

// ------------------------------------------------------------------ The Memory Rift: islands of remembered worlds

const RIFT = {
  haze: '#ffe8cc',
  // (as in the concept painting: sunlit grey-tan stone under green moss, and every memory in
  // its own true colours, not faded pastel)
  isle: { lit: '#ead6b4', base: '#b49a7c', dark: '#5e4a44', rim: '#fff4dc' } as Pal,
  grass: { lit: '#e4f4a8', base: '#94bc62', dark: '#4a6a3a', rim: '#fffce0' } as Pal,
  leaf: { lit: '#c8f080', base: '#5aa048', dark: '#24502c', rim: '#f4ffd0' } as Pal,
  bark: { lit: '#c8a080', base: '#7a5a40', dark: '#3a281e', rim: '#fff0dc' } as Pal,
  cloud: { lit: '#ffffff', base: '#fff4e8', dark: '#f0d4c8', rim: '#ffffff' } as Pal,
  // a soft pastel for each world it remembers
  tints: ['#e8404a', '#f06a2a', '#ff8ac0', '#8ac0f8', '#8aa84a', '#9a5ad8', '#f08ad8', '#ffffff', '#f07a8a', '#5a8ae8'],
};

/** A floating island: a flat grassy top over a rocky underside that tapers to a point. */
function isle(ctx: Ctx, x: number, top: number, w: number, rng: () => number, P: Pal, G: Pal, tex: HTMLCanvasElement): void {
  // a chunk of cracked stone, as in the concept painting: stepped, faceted flanks narrowing to a
  // broken point, lit on the left and in cool shade on the right
  const depth = w * (0.55 + rng() * 0.25);
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  const steps = 5;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const half = (w / 2) * (1 - t * 0.85) * (i % 2 ? 0.92 : 1);
    left.push({ x: x - half - (rng() - 0.5) * w * 0.04, y: top + depth * t });
    right.push({ x: x + half + (rng() - 0.5) * w * 0.04, y: top + depth * t + (rng() - 0.5) * 6 });
  }
  const tip = { x: x + (rng() - 0.5) * w * 0.1, y: top + depth * 1.08 };
  const p = new Path2D();
  p.moveTo(x - w / 2, top);
  for (let i = 1; i <= 10; i++) p.lineTo(x - w / 2 + (i / 10) * w, top - Math.sin((i / 10) * Math.PI) * w * 0.04 - rng() * 4);
  for (const q of right) p.lineTo(q.x, q.y);
  p.lineTo(tip.x, tip.y);
  for (let i = left.length - 1; i >= 0; i--) p.lineTo(left[i].x, left[i].y);
  p.closePath();
  paintShape(ctx, p, { top: P.lit, bottom: P.base, y0: top, y1: top + depth, x0: x - w, x1: x + w, tex, texAlpha: 0.3, rim: P.rim, rimWidth: 3, rimAlpha: 0.6 });
  // faceted flanks: the chunk is broken into planes fanning down to its tip, each toned by the way
  // it faces (lit on the left, in cool shade on the right, darker still on the underside planes)
  ctx.save();
  ctx.clip(p);
  const shadeCol = mix(P.dark, '#6a5a8a', 0.25);
  const n = 5;
  const topPts: { x: number; y: number }[] = [];
  const midPts: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const tx = x - w / 2 - 6 + (i / n) * (w + 12);
    topPts.push({ x: tx, y: top - 10 });
    midPts.push({ x: tx + (tip.x - tx) * 0.42 + (rng() - 0.5) * w * 0.06, y: top + depth * (0.48 + (rng() - 0.5) * 0.14) });
  }
  const facet = (pts: { x: number; y: number }[], col: string, alpha: number) => {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const q of pts.slice(1)) ctx.lineTo(q.x, q.y);
    ctx.closePath();
    ctx.fill();
  };
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const upper = [topPts[i], topPts[i + 1], midPts[i + 1], midPts[i]];
    if (u < 0.45) facet(upper, P.lit, (0.45 - u) * 1.1);
    else facet(upper, shadeCol, (u - 0.45) * 1.05);
    facet([midPts[i], midPts[i + 1], { x: tip.x, y: tip.y + 4 }], shadeCol, 0.28 + 0.45 * u);
  }
  // the edges between planes: lit where a plane turns toward the light, dark where it turns away
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, w * 0.007);
  for (let i = 1; i < n; i++) {
    const lit = i / n < 0.5;
    ctx.globalAlpha = lit ? 0.4 : 0.3;
    ctx.strokeStyle = lit ? P.rim : P.dark;
    ctx.beginPath();
    ctx.moveTo(topPts[i].x, top + 4);
    ctx.lineTo(midPts[i].x, midPts[i].y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = P.dark;
  ctx.beginPath();
  ctx.moveTo(midPts[0].x, midPts[0].y);
  for (const q of midPts.slice(1)) ctx.lineTo(q.x, q.y);
  ctx.stroke();
  // strata: short broken bands of bedding across the upper planes, each with a lit lip beneath
  for (let i = 1; i < 4; i++) {
    const y = top + depth * (i / 8) + (rng() - 0.5) * 4;
    for (let k = 0; k < 3; k++) {
      const x0 = x - w * 0.48 + rng() * w * 0.6;
      const x1 = x0 + w * (0.12 + rng() * 0.2);
      const dy = (rng() - 0.5) * 4;
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = P.dark;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo((x0 + x1) / 2, y + dy + 1.5, x1, y + dy);
      ctx.stroke();
      if (x0 < x) {
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = P.rim;
        ctx.beginPath();
        ctx.moveTo(x0 + 2, y + 2);
        ctx.quadraticCurveTo((x0 + x1) / 2, y + dy + 3.5, Math.min(x1, x) - 2, y + dy + 2);
        ctx.stroke();
      }
    }
  }
  // a few cracks running down from the rim
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = P.dark;
  for (let i = 0; i < 4; i++) {
    const cx = x + (rng() - 0.5) * w * 0.7;
    let cy = top + 8 + rng() * depth * 0.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let k = 0; k < 3; k++) {
      cy += depth * 0.1;
      ctx.lineTo(cx + (rng() - 0.5) * w * 0.06, cy);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // roots and vines dangling from the underside, as in the concept painting
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const u = (i + 0.5) / 5 - 0.5;
    const rx = x + u * w * 0.7;
    const ry = top + depth * (0.3 + (0.5 - Math.abs(u)) * 0.9);
    const len = depth * (0.25 + rng() * 0.35);
    ctx.strokeStyle = i % 2 ? '#6a8a3a' : '#5a3e2a';
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(1.5, w * 0.012);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.bezierCurveTo(rx + w * 0.04, ry + len * 0.35, rx - w * 0.04, ry + len * 0.7, rx + (rng() - 0.5) * w * 0.05, ry + len);
    ctx.stroke();
  }
  ctx.restore();
  // a cap of turf with light catching it
  const g = new Path2D();
  g.moveTo(x - w / 2 - 4, top + 2);
  for (let i = 0; i <= 12; i++) g.lineTo(x - w / 2 + (i / 12) * w, top - Math.sin((i / 12) * Math.PI) * w * 0.04 - 3 + (i % 2) * 2);
  g.lineTo(x + w / 2 + 4, top + 2);
  g.lineTo(x + w / 2 - 6, top + 12);
  g.lineTo(x - w / 2 + 6, top + 12);
  g.closePath();
  paintShape(ctx, g, { top: G.lit, bottom: G.base, y0: top - w * 0.05, y1: top + 12, x0: x - w, x1: x + w, rim: G.rim, rimWidth: 2, rimAlpha: 0.8 });
  // the turf rolls over the rim in a fringe of rounded tongues, darker where they curl under
  const tongues = Math.round(w / 14);
  for (let i = 0; i < tongues; i++) {
    const tx = x - w / 2 + 8 + ((i + 0.2 + rng() * 0.6) / tongues) * (w - 16);
    const tw = 3 + rng() * 3;
    const tl = 4 + rng() * 7;
    ctx.fillStyle = G.dark;
    ctx.beginPath();
    ctx.moveTo(tx - tw, top + 9);
    ctx.quadraticCurveTo(tx - tw, top + 10 + tl, tx, top + 10 + tl);
    ctx.quadraticCurveTo(tx + tw, top + 10 + tl, tx + tw, top + 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = G.base;
    ctx.beginPath();
    ctx.moveTo(tx - tw, top + 8);
    ctx.quadraticCurveTo(tx - tw, top + 8 + tl * 0.8, tx - tw * 0.2, top + 8 + tl * 0.8);
    ctx.quadraticCurveTo(tx + tw * 0.4, top + 8 + tl * 0.6, tx + tw * 0.5, top + 8);
    ctx.closePath();
    ctx.fill();
  }
}

/** A small, soft landmark from one of the worlds Vooo crossed, standing on an island top. */
function memento(ctx: Ctx, kind: number, x: number, ground: number, s: number, rng: () => number, tint: string, tex: HTMLCanvasElement): void {
  const T: Pal = { lit: mix(tint, '#ffffff', 0.3), base: tint, dark: mix(tint, '#3a2830', 0.45), rim: '#ffffff' };
  switch (kind % 10) {
    case 0: {
      // Berry Island: a round tree heavy with berries
      trunk(ctx, x, ground, 60 * s, 10 * s, rng, RIFT.bark, tex);
      canopy(ctx, x, ground - 70 * s, 48 * s, 36 * s, rng, RIFT.leaf, 0.9);
      for (let i = 0; i < 6; i++) glow(ctx, x + (rng() - 0.5) * 70 * s, ground - (60 + rng() * 40) * s, 6 * s, tint, 0.9);
      break;
    }
    case 1: {
      // the volcano, as in the concept painting: a brown rock cone lit on its left flank, a
      // glowing crater and a lava rill down its side, breathing grey smoke
      const peak = ground - 84 * s;
      const p = new Path2D();
      p.moveTo(x - 72 * s, ground);
      p.lineTo(x - 40 * s, ground - 40 * s);
      p.lineTo(x - 18 * s, peak);
      p.lineTo(x + 16 * s, peak + 2 * s);
      p.lineTo(x + 44 * s, ground - 36 * s);
      p.lineTo(x + 72 * s, ground);
      p.closePath();
      paintShape(ctx, p, { top: '#a8806a', bottom: '#5a3e34', y0: peak, y1: ground, tex, texAlpha: 0.3, rim: '#fff0dc', rimWidth: 2, rimAlpha: 0.5 });
      ctx.save();
      ctx.clip(p);
      ctx.fillStyle = '#3a2630';
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(x, peak);
      ctx.lineTo(x + 80 * s, peak);
      ctx.lineTo(x + 80 * s, ground);
      ctx.lineTo(x + 14 * s, ground);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
      // the crater and a rill of lava
      glow(ctx, x - 1 * s, peak + 2 * s, 22 * s, '#ff8a3a', 0.7);
      ctx.strokeStyle = '#ff9a40';
      ctx.lineCap = 'round';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(x - 2 * s, peak + 2 * s);
      ctx.quadraticCurveTo(x - 14 * s, ground - 50 * s, x - 6 * s, ground - 30 * s);
      ctx.quadraticCurveTo(x + 2 * s, ground - 14 * s, x - 10 * s, ground - 2 * s);
      ctx.stroke();
      ctx.strokeStyle = '#ffe08a';
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();
      ctx.fillStyle = '#ffd070';
      ctx.beginPath();
      ctx.ellipse(x - 1 * s, peak + 2 * s, 14 * s, 3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // grey smoke billowing up and leaning away on the wind: overlapping lobes, each a shadowed
      // body with a lit crown on its upper left, thinning as it climbs
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const r = (8 + u * 22) * s;
        const px = x + (u * u * 46 - 4 + Math.sin(i * 1.7) * 4) * s;
        const py = peak - (8 + u * 92) * s;
        ctx.globalAlpha = 0.85 - u * 0.55;
        ctx.fillStyle = '#857a86';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#b8aeb6';
        ctx.beginPath();
        ctx.arc(px - r * 0.18, py - r * 0.2, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e4dade';
        ctx.beginPath();
        ctx.arc(px - r * 0.34, py - r * 0.36, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 2: {
      // the blossom grove: a tree in full flower
      trunk(ctx, x, ground, 50 * s, 8 * s, rng, RIFT.bark, tex);
      canopy(ctx, x, ground - 60 * s, 44 * s, 30 * s, rng, T, 1);
      break;
    }
    case 3: {
      // the frozen peak: a crystal spire
      crystalCluster(ctx, x, ground, 34 * s, rng, tint);
      break;
    }
    case 4: {
      // the factory: a resting gear, half sunk in the turf
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 80 * s, ground - 120 * s, 160 * s, 120 * s);
      ctx.clip();
      gearShape(ctx, x, ground - 10 * s, 46 * s, 10, rng() * 3, T, tex);
      ctx.restore();
      break;
    }
    case 5: {
      // the jungle: a tall palm with grapes hanging under its crown
      trunk(ctx, x, ground, 90 * s, 7 * s, rng, RIFT.bark, tex);
      canopy(ctx, x, ground - 96 * s, 46 * s, 20 * s, rng, RIFT.grass, 0.8);
      grapeBunches(ctx, x, ground - 84 * s, 26 * s, rng, tint);
      break;
    }
    case 6: {
      // the candy caverns: a cluster of glowing caps
      glowCaps(ctx, x, ground, 1.6 * s, rng, '#fff4f0', tint, tint);
      break;
    }
    case 7: {
      // the marshmallow mountains: a snowy pine
      pine(ctx, x, ground, 110 * s, RIFT.cloud);
      break;
    }
    case 8: {
      // the bay: a sea fan grown up into the air
      seaFan(ctx, x, ground, 50 * s, rng, mix(tint, '#ffffff', 0.2));
      break;
    }
    default: {
      // the deep: a jellyfish lantern drifting over the island
      jelly(ctx, x, ground - 70 * s, 20 * s, tint, rng);
    }
  }
}

export function riftLayers(): LayerArt[] {
  const tex = noiseTexture(256, 6, 91, 4, 1.2);
  const L: SceneLayer[] = [
    // 0: the far light: great soft banks of golden cloud
    {
      w: 2048,
      h: 640,
      baseY: -40,
      parallax: 0.03,
      haze: 0.55,
      scale: 0.5,
      paint(ctx, w, h, pal) {
        const rng = makeRng(1001);
        const cl = pal(RIFT.cloud);
        for (let i = 0; i < 18; i++) {
          const x = (i / 18) * w + rng() * 60;
          const seed = 1010 + i;
          wrap(w, x, 240, (xx) => canopy(ctx, xx, h - 80 + makeRng(seed)() * 60, 220, 70, makeRng(seed), cl, 0.8));
        }
        for (let i = 0; i < 14; i++) {
          const x = rng() * w;
          const y = h * (0.1 + rng() * 0.5);
          const r = 30 + rng() * 40;
          wrap(w, x, r, (xx) => glow(ctx, xx, y, r, '#fff4d0', 0.35));
        }
      },
    },
    // 1: far islands, each carrying something remembered
    {
      w: 2048,
      h: 620,
      baseY: 40,
      parallax: 0.07,
      haze: 0.24,
      scale: 0.55,
      paint(ctx, w, h, pal) {
        const rng = makeRng(1031);
        const P = pal(RIFT.isle);
        const G = pal(RIFT.grass);
        for (let i = 0; i < 10; i++) {
          const x = ((i + 0.5) / 10) * w + (rng() - 0.5) * 60;
          const top = h * (0.25 + rng() * 0.35);
          const iw = 110 + rng() * 60;
          const seed = 1040 + i;
          wrap(w, x, iw, (xx) => {
            const r = makeRng(seed);
            isle(ctx, xx, top, iw, r, P, G, tex);
            memento(ctx, i * 3, xx, top - 2, 0.6, r, mix(RIFT.tints[(i * 3) % 10], RIFT.haze, 0.15), tex);
          });
        }
      },
    },
    // 2: nearer islands with waterfalls of light pouring off them
    {
      w: 1792,
      h: 640,
      baseY: 60,
      parallax: 0.16,
      haze: 0.1,
      scale: 0.7,
      paint(ctx, w, h, pal) {
        const rng = makeRng(1061);
        const P = pal(RIFT.isle);
        const G = pal(RIFT.grass);
        for (let i = 0; i < 7; i++) {
          const x = ((i + 0.5) / 7) * w + (rng() - 0.5) * 80;
          const top = h * (0.3 + rng() * 0.3);
          const iw = 170 + rng() * 80;
          const seed = 1070 + i;
          wrap(w, x, iw, (xx) => {
            const r = makeRng(seed);
            if (i % 3 !== 1) waterfall(ctx, xx + iw * 0.3, top + 6, h, 16, r, '#ffe49a', 0.75);
            isle(ctx, xx, top, iw, r, P, G, tex);
            memento(ctx, i * 3 + 1, xx - iw * 0.15, top - 2, 0.85, r, RIFT.tints[(i * 3 + 1) % 10], tex);
            memento(ctx, i * 3 + 2, xx + iw * 0.2, top - 2, 0.7, r, RIFT.tints[(i * 3 + 2) % 10], tex);
          });
        }
      },
    },
    // 3: the near meadow of the rift: ivory hills, flowering trees and floating motes
    {
      w: 1792,
      h: 420,
      baseY: -20,
      parallax: 0.3,
      haze: 0.08,
      scale: 0.8,
      paint(ctx, w, h, pal) {
        const rng = makeRng(1091);
        const P = pal(RIFT.isle);
        const G = pal(RIFT.grass);
        const f = skyline(w, h - 110, 80, 4, 1092);
        paintShape(ctx, skylinePath(f, 0, w, h), { top: G.lit, bottom: P.base, y0: h - 200, y1: h, tex, texAlpha: 0.3, rim: '#ffffff', rimWidth: 4, rimAlpha: 0.7 });
        for (let i = 0; i < 9; i++) {
          const x = ((i + 0.5) / 9) * w + (rng() - 0.5) * 80;
          const seed = 1100 + i;
          wrap(w, x, 90, (xx) => {
            const r = makeRng(seed);
            if (i % 3 === 1) memento(ctx, 2, xx, f(xx) + 6, 1.1, r, RIFT.tints[(i * 7) % 10], tex);
            else for (let k = 0; k < 4; k++) grassTuft(ctx, xx + (r() - 0.5) * 80, f(xx) + 8, 16 + r() * 10, r, G.base, G.lit);
          });
        }
        for (let i = 0; i < 30; i++) {
          const x = rng() * w;
          const y = rng() * h * 0.7;
          const r = 4 + rng() * 5;
          wrap(w, x, r, (xx) => glow(ctx, xx, y, r, '#fff4c8', 0.8));
        }
      },
    },
  ];
  return build(L, RIFT.haze);
}
