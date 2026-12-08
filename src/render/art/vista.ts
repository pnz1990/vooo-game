// Berry Island's backdrop: a wide open vista in the cel-shaded storybook style. A distant range
// of snow-capped mountains, far mesas with an ancient tree and a ruined watchtower on the
// horizon, rolling hills with copses of round trees, and nearer hills in full colour. Every form
// is flat tone bands (a lit face and a shadow face split by a clean terminator), and each layer
// further back sinks into the blue haze of distance.
import { makeRng } from '../../sim/rng';
import { fbm1, mix, paintWorld, shade, type Ctx } from '../paint';
import type { LayerArt } from './backgrounds';
import { wrap, type Pal } from './painterly';

const HAZE = '#c4dcf0';

/** Tileable ridge: height above the bottom at x. */
export function ridge(w: number, base: number, amp: number, freq: number, seed: number, sharp = 0): (x: number) => number {
  return (x: number) => {
    const t = (((x / w) % 1) + 1) % 1;
    const u = t * freq;
    let v = fbm1(u, seed, 4) * (1 - t) + fbm1(u - freq, seed, 4) * t;
    if (sharp) v = Math.pow(v, 1 + sharp);
    return base + v * amp;
  };
}

export function haze(p: Pal, k: number, color = HAZE): Pal {
  return { lit: mix(p.lit, color, k), base: mix(p.base, color, k), dark: mix(p.dark, color, k * 0.92), rim: mix(p.rim, color, k * 0.5) };
}

/** Fill the area under a ridge line (canvas y grows down: the ridge is at h - f(x)). */
export function under(_ctx: Ctx, w: number, h: number, f: (x: number) => number, step = 4): Path2D {
  const p = new Path2D();
  p.moveTo(0, h);
  for (let x = 0; x <= w; x += step) p.lineTo(x, h - f(x));
  p.lineTo(w, h);
  p.closePath();
  return p;
}

/** Local peaks of a ridge line: x positions where it is highest within a window. */
export function peaks(w: number, f: (x: number) => number, win: number): number[] {
  const out: number[] = [];
  for (let x = 0; x < w; x += 8) {
    let top = true;
    for (let d = -win; d <= win; d += 8) if (d !== 0 && f(x + d) > f(x)) top = false;
    if (top) out.push(x);
  }
  return out;
}

/**
 * A mountain range, cel-shaded: the lit (left) faces in one tone, the shadow faces in another,
 * split from every peak by a jagged terminator running down to the right; snow on the heights.
 */
function mountains(ctx: Ctx, w: number, h: number, f: (x: number) => number, pal: Pal, snowLine: number): void {
  const body = under(ctx, w, h, f);
  ctx.fillStyle = pal.base;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  // shadow faces: from each peak a ragged line falls away to the lower right
  for (const px of peaks(w, f, 90)) {
    const seed = Math.round(px);
    wrap(w, px, 700, (x) => {
      const rng = makeRng(seed);
      const top = h - f(px);
      const s = new Path2D();
      s.moveTo(x, top);
      let cx = x;
      let cy = top;
      while (cy < h) {
        cx += 6 + rng() * 14;
        cy += 10 + rng() * 16;
        s.lineTo(cx + (rng() - 0.5) * 6, cy);
      }
      s.lineTo(x + 600, h);
      s.lineTo(x + 600, top - 40);
      s.closePath();
      ctx.fillStyle = pal.dark;
      ctx.fill(s);
    });
  }
  // snow: everything above the snow line, broken into tongues running down the gullies
  const snow = new Path2D();
  snow.moveTo(0, 0);
  for (let x = 0; x <= w; x += 6) snow.lineTo(x, h - snowLine - 18 * Math.sin(x * 0.045) - 14 * fbm1(x * 0.02, 7, 3));
  snow.lineTo(w, 0);
  snow.closePath();
  ctx.save();
  ctx.clip(snow);
  ctx.fillStyle = mix('#ffffff', pal.lit, 0.25);
  ctx.fill(body);
  // the snow in shadow is blue
  for (const px of peaks(w, f, 90)) {
    wrap(w, px, 700, (x) => {
      const top = h - f(px);
      ctx.fillStyle = mix('#a8c0e8', pal.dark, 0.35);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + 260, h);
      ctx.lineTo(x + 600, h);
      ctx.lineTo(x + 600, top - 40);
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.restore();
  ctx.restore();
}

/** A copse of round trees: overlapping cel-shaded crowns on short trunks. */
function copse(ctx: Ctx, x: number, ground: number, size: number, n: number, rng: () => number, leaf: Pal, bark: string, ink: string | null): void {
  const trees: { x: number; r: number; h: number }[] = [];
  for (let i = 0; i < n; i++) trees.push({ x: x + (rng() - 0.5) * size * n * 0.9, r: size * (0.6 + rng() * 0.5), h: size * (0.5 + rng() * 0.5) });
  trees.sort((a, b) => b.r - a.r);
  for (const t of trees) {
    ctx.fillStyle = bark;
    ctx.fillRect(t.x - t.r * 0.08, ground - t.h - t.r * 0.2, t.r * 0.16, t.h + t.r * 0.25);
    // the crown: a cluster of lobes, flat lit tone over a flat shadow tone
    const cy = ground - t.h - t.r * 0.6;
    const crown = new Path2D();
    const lobes = 5 + Math.floor(rng() * 3);
    for (let k = 0; k < lobes; k++) {
      const a = (k / lobes) * Math.PI * 2;
      crown.moveTo(t.x + Math.cos(a) * t.r * 0.45 + t.r * 0.55, cy + Math.sin(a) * t.r * 0.4);
      crown.arc(t.x + Math.cos(a) * t.r * 0.45, cy + Math.sin(a) * t.r * 0.4, t.r * 0.55, 0, Math.PI * 2);
    }
    if (ink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.6, t.r * 0.1);
      ctx.stroke(crown);
    }
    ctx.fillStyle = leaf.dark;
    ctx.fill(crown);
    ctx.save();
    ctx.clip(crown);
    ctx.translate(-t.r * 0.22, -t.r * 0.3);
    ctx.fillStyle = leaf.base;
    ctx.fill(crown);
    ctx.translate(-t.r * 0.12, -t.r * 0.16);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.restore();
    // the lit cap: a smaller lobe cluster high on the left
    ctx.save();
    ctx.clip(crown);
    ctx.fillStyle = leaf.lit;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(t.x - t.r * (0.35 - k * 0.2), cy - t.r * (0.55 - k * 0.08), t.r * 0.32, t.r * 0.22, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** A colossal old tree on the far horizon: the island's landmark, seen from everywhere. */
function ancientTree(ctx: Ctx, x: number, ground: number, s: number, leaf: Pal, bark: Pal): void {
  // trunk: a broad flared column splitting into great limbs
  const t = new Path2D();
  t.moveTo(x - 60 * s, ground);
  t.bezierCurveTo(x - 30 * s, ground - 40 * s, x - 24 * s, ground - 140 * s, x - 40 * s, ground - 220 * s);
  t.lineTo(x - 10 * s, ground - 200 * s);
  t.lineTo(x + 6 * s, ground - 240 * s);
  t.lineTo(x + 30 * s, ground - 210 * s);
  t.bezierCurveTo(x + 22 * s, ground - 140 * s, x + 28 * s, ground - 40 * s, x + 64 * s, ground);
  t.closePath();
  ctx.fillStyle = bark.dark;
  ctx.fill(t);
  ctx.save();
  ctx.clip(t);
  ctx.fillStyle = bark.base;
  ctx.fillRect(x - 80 * s, ground - 260 * s, 80 * s, 260 * s);
  ctx.restore();
  // the canopy: a vast layered dome of lobes
  const rng = makeRng(808);
  const crown = new Path2D();
  for (let k = 0; k < 16; k++) {
    const a = Math.PI + (k / 15) * Math.PI;
    const r = (110 + rng() * 40) * s;
    const cx = x + Math.cos(a) * 150 * s;
    const cy = ground - 250 * s + Math.sin(a) * 90 * s;
    crown.moveTo(cx + r * 0.5, cy);
    crown.ellipse(cx, cy, r * 0.5, r * 0.36, 0, 0, Math.PI * 2);
  }
  crown.moveTo(x + 190 * s, ground - 240 * s);
  crown.ellipse(x, ground - 245 * s, 190 * s, 60 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = leaf.dark;
  ctx.fill(crown);
  ctx.save();
  ctx.clip(crown);
  ctx.translate(-30 * s, -34 * s);
  ctx.fillStyle = leaf.base;
  ctx.fill(crown);
  ctx.translate(-26 * s, -30 * s);
  ctx.fillStyle = leaf.lit;
  ctx.globalAlpha = 0.9;
  ctx.fill(crown);
  ctx.restore();
}

/** A ruined watchtower: a tapering stone tower with a broken top and one lit window. */
function ruinTower(ctx: Ctx, x: number, ground: number, s: number, stone: Pal): void {
  const t = new Path2D();
  t.moveTo(x - 16 * s, ground);
  t.lineTo(x - 12 * s, ground - 110 * s);
  t.lineTo(x - 6 * s, ground - 118 * s);
  t.lineTo(x - 1 * s, ground - 108 * s);
  t.lineTo(x + 4 * s, ground - 124 * s);
  t.lineTo(x + 12 * s, ground - 112 * s);
  t.lineTo(x + 16 * s, ground);
  t.closePath();
  ctx.fillStyle = stone.base;
  ctx.fill(t);
  ctx.save();
  ctx.clip(t);
  ctx.fillStyle = stone.dark;
  ctx.fillRect(x + 3 * s, ground - 130 * s, 20 * s, 130 * s);
  ctx.fillStyle = stone.lit;
  ctx.fillRect(x - 16 * s, ground - 130 * s, 5 * s, 130 * s);
  ctx.restore();
  ctx.fillStyle = mix('#ffe8a0', stone.base, 0.3);
  ctx.fillRect(x - 3 * s, ground - 82 * s, 4 * s, 7 * s);
}

export interface VistaLayer {
  w: number;
  h: number;
  baseY: number;
  parallax: number;
  scale: number;
  paint: (ctx: Ctx, w: number, h: number) => void;
}

const GRASS: Pal = { lit: '#c8e878', base: '#78b850', dark: '#3a7a52', rim: '#fff8c8' };
const LEAF: Pal = { lit: '#b8e070', base: '#5aa048', dark: '#2a6450', rim: '#fff4b8' };
const ROCK: Pal = { lit: '#e8d8b8', base: '#b49a80', dark: '#6a5a78', rim: '#fff4dc' };
const MOUNT: Pal = { lit: '#e8eef8', base: '#9ab0d0', dark: '#6478a8', rim: '#ffffff' };

export function islandLayers(): LayerArt[] {
  const L: VistaLayer[] = [
    // 0: the far range, almost lost in the blue
    {
      w: 2400,
      h: 560,
      baseY: 40,
      parallax: 0.015,
      scale: 0.6,
      paint(ctx, w, h) {
        const back = ridge(w, 240, 260, 5, 11, 0.6);
        mountains(ctx, w, h, back, haze(MOUNT, 0.55), 380);
        const front = ridge(w, 150, 230, 4, 19, 0.8);
        mountains(ctx, w, h, front, haze(MOUNT, 0.3), 330);
      },
    },
    // 1: far mesas, the ancient tree and the ruined tower on the horizon
    {
      w: 2600,
      h: 460,
      baseY: 0,
      parallax: 0.04,
      scale: 0.7,
      paint(ctx, w, h) {
        const rng = makeRng(31);
        const pal = haze(ROCK, 0.5);
        const grass = haze(GRASS, 0.5);
        const f = ridge(w, 110, 80, 3, 33);
        // mesas: flat-topped, with craggy stepped flanks, a shadowed face and broken strata
        for (const [mx, mw, mh, seed] of [
          [300, 360, 150, 1],
          [1300, 260, 120, 2],
          [2050, 420, 170, 3],
        ] as [number, number, number, number][]) {
          wrap(w, mx, mw, (x) => {
            const r = makeRng(900 + seed);
            const top = h - f(x) - mh;
            const p = new Path2D();
            const L = x - mw / 2;
            const R = x + mw / 2;
            p.moveTo(L - 50, h);
            // left flank: ledges stepping up
            for (let k = 0; k < 4; k++) {
              const yy = h - ((k + 1) / 4) * (h - top);
              p.lineTo(L - 40 + k * 10 + r() * 8, yy + 8);
              p.lineTo(L - 30 + k * 10 + r() * 8, yy);
            }
            // a ragged rim
            for (let xx = L + 10; xx < R - 10; xx += 24) p.lineTo(xx, top + (r() < 0.3 ? 4 + r() * 6 : r() * 2));
            for (let k = 3; k >= 0; k--) {
              const yy = h - ((k + 1) / 4) * (h - top);
              p.lineTo(R + 30 - k * 10 + r() * 8, yy);
              p.lineTo(R + 40 - k * 10 + r() * 8, yy + 10);
            }
            p.lineTo(R + 60, h);
            p.closePath();
            ctx.fillStyle = pal.base;
            ctx.fill(p);
            ctx.save();
            ctx.clip(p);
            // the shadowed face: a jagged terminator down the right third
            const sh = new Path2D();
            sh.moveTo(x + mw * 0.12, top - 4);
            let yy = top;
            let xx = x + mw * 0.12;
            while (yy < h) {
              yy += 14 + r() * 14;
              xx += (r() - 0.35) * 22;
              sh.lineTo(xx, yy);
            }
            sh.lineTo(R + 100, h);
            sh.lineTo(R + 100, top - 4);
            sh.closePath();
            ctx.fillStyle = pal.dark;
            ctx.fill(sh);
            // broken strata: short dashes, not ruled lines
            ctx.fillStyle = shade(pal.dark, -0.05, 0.3);
            for (let k = 0; k < 3; k++) {
              const sy = top + 34 + k * 38 + r() * 8;
              for (let sx = L - 30; sx < R + 40; sx += 90 + r() * 90) ctx.fillRect(sx, sy + r() * 4, 50 + r() * 70, 2);
            }
            // grass cap with a few tufts spilling over
            ctx.fillStyle = grass.base;
            ctx.fillRect(L - 40, top - 6, mw + 90, 9);
            for (let k = 0; k < 6; k++) {
              ctx.beginPath();
              ctx.ellipse(L + r() * mw, top + 4, 8 + r() * 10, 4 + r() * 6, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          });
        }
        ancientTree(ctx, 1300, h - f(1300) - 120, 0.62, haze(LEAF, 0.45), haze({ lit: '#c8a890', base: '#8a6a68', dark: '#5a4a68', rim: '#fff' }, 0.45));
        ruinTower(ctx, 2140, h - f(2140) - 170, 0.9, haze(ROCK, 0.45));
        // the rolling land in front of them
        const land = under(ctx, w, h, f);
        ctx.fillStyle = grass.base;
        ctx.fill(land);
        ctx.save();
        ctx.clip(land);
        ctx.fillStyle = grass.dark;
        for (const px of peaks(w, f, 120))
          wrap(w, px, 420, (x) => {
            ctx.beginPath();
            ctx.ellipse(x + 160, h, 200, f(px) * 0.9, 0, 0, Math.PI * 2);
            ctx.fill();
          });
        ctx.restore();
        for (let i = 0; i < 18; i++) {
          const x = rng() * w;
          wrap(w, x, 80, (xx) => {
            const r = makeRng(300 + i);
            copse(ctx, xx, h - f(xx) + 4, 12 + r() * 6, 2 + Math.floor(r() * 3), r, haze(LEAF, 0.42), haze(GRASS, 0.5).dark, null);
          });
        }
      },
    },
    // 2: rolling hills with copses and the odd lone tree
    {
      w: 2800,
      h: 380,
      baseY: -20,
      parallax: 0.1,
      scale: 0.75,
      paint(ctx, w, h) {
        const rng = makeRng(41);
        const grass = haze(GRASS, 0.25);
        const f = ridge(w, 120, 150, 4, 43);
        const land = under(ctx, w, h, f);
        ctx.fillStyle = grass.base;
        ctx.fill(land);
        ctx.save();
        ctx.clip(land);
        // lit crests and shaded hollows, as flat bands
        for (const px of peaks(w, f, 140))
          wrap(w, px, 520, (x) => {
            ctx.fillStyle = grass.lit;
            ctx.beginPath();
            ctx.ellipse(x - 60, h - f(px) + 40, 220, 60, -0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = grass.dark;
            ctx.beginPath();
            ctx.ellipse(x + 240, h, 220, f(px) * 0.75, 0, 0, Math.PI * 2);
            ctx.fill();
          });
        // wind streaks in the grass
        ctx.strokeStyle = shade(grass.lit, 0.1, 0.5);
        ctx.lineWidth = 2;
        for (let i = 0; i < 60; i++) {
          const x = rng() * w;
          const y = h - f(x) + 20 + rng() * 80;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + 20, y - 4, x + 50, y - 2);
          ctx.stroke();
        }
        ctx.restore();
        for (let i = 0; i < 14; i++) {
          const x = rng() * w;
          wrap(w, x, 140, (xx) => {
            const r = makeRng(400 + i);
            copse(
              ctx,
              xx,
              h - f(xx) + 6,
              20 + r() * 10,
              1 + Math.floor(r() * 4),
              r,
              haze(LEAF, 0.22),
              shade(haze(GRASS, 0.3).dark, -0.2),
              shade(haze(LEAF, 0.2).dark, -0.3, 0.6),
            );
          });
        }
      },
    },
    // 3: near hills in full colour, with big trees
    {
      w: 3000,
      h: 300,
      baseY: -60,
      parallax: 0.22,
      scale: 0.8,
      paint(ctx, w, h) {
        const rng = makeRng(51);
        const f = ridge(w, 70, 140, 3, 53);
        const land = under(ctx, w, h, f);
        ctx.fillStyle = GRASS.base;
        ctx.fill(land);
        ctx.save();
        ctx.clip(land);
        for (const px of peaks(w, f, 160))
          wrap(w, px, 600, (x) => {
            ctx.fillStyle = GRASS.lit;
            ctx.beginPath();
            ctx.ellipse(x - 80, h - f(px) + 30, 260, 50, -0.06, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = GRASS.dark;
            ctx.beginPath();
            ctx.ellipse(x + 280, h, 260, f(px) * 0.8, 0, 0, Math.PI * 2);
            ctx.fill();
          });
        // flower patches
        for (let i = 0; i < 40; i++) {
          const x = rng() * w;
          const y = h - f(x) + 18 + rng() * 60;
          ctx.fillStyle = ['#fff4f0', '#ffd860', '#ff9ac0'][i % 3];
          for (let k = 0; k < 8; k++) ctx.fillRect(x + (rng() - 0.5) * 40, y + (rng() - 0.5) * 10, 2.5, 2.5);
        }
        ctx.restore();
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          wrap(w, x, 200, (xx) => {
            const r = makeRng(500 + i);
            copse(ctx, xx, h - f(xx) + 8, 34 + r() * 12, 1 + Math.floor(r() * 3), r, LEAF, '#5a4a40', '#24402e');
          });
        }
      },
    },
  ];
  return L.map((l, i) => ({
    canvas: paintWorld(l.w, l.h, (ctx, w, h) => l.paint(ctx, w, h), l.scale),
    w: l.w,
    h: l.h,
    baseY: l.baseY,
    parallax: l.parallax,
    z: -92 + i * 4,
  }));
}
