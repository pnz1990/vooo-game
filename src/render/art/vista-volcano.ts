// Strawblaze Volcano's backdrop in the cel-shaded storybook style. The great cone fills the far
// distance, its plume of smoke lit from below by the crater; a lilac haze of ash and distance
// lies over far basalt mesas with a lava fall spilling off one; ash hills with burnt trees and
// glowing fissures; and nearer dark ridges. Every form is flat tone bands split by a crisp
// terminator, and each layer further back sinks into the haze.
import { makeRng } from '../../sim/rng';
import { fbm1, mix, paintWorld, type Ctx } from '../paint';
import type { LayerArt } from './backgrounds';
import { wrap, type Pal } from './painterly';
import { haze, peaks, ridge, under, type VistaLayer } from './vista';

const HAZE = '#b48aa8';
const CONE: Pal = { lit: '#a8707a', base: '#6a4664', dark: '#3e2a52', rim: '#ffc890' };
const SMOKE: Pal = { lit: '#f6d2b4', base: '#b08ea0', dark: '#6e5a80', rim: '#fff0dc' };
const BASALT: Pal = { lit: '#c08a74', base: '#74485a', dark: '#3c2444', rim: '#ffb878' };
const ASH: Pal = { lit: '#b48c86', base: '#74566a', dark: '#46324e', rim: '#ffe0c8' };
const LAVA = '#ff8a2e';
const LAVA_HOT = '#ffd884';

/** A lit face and a shadow face for any silhouette: the shadow is everything right of a jagged line falling from each peak. */
function terminators(ctx: Ctx, w: number, h: number, f: (x: number) => number, body: Path2D, dark: string, win: number, seed: number): void {
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = dark;
  for (const px of peaks(w, f, win)) {
    wrap(w, px, 900, (x) => {
      const r = makeRng(seed + Math.round(px));
      const top = h - f(px);
      const s = new Path2D();
      s.moveTo(x, top - 2);
      let cx = x;
      let cy = top;
      while (cy < h) {
        cx += 4 + r() * 16;
        cy += 10 + r() * 18;
        s.lineTo(cx + (r() - 0.5) * 8, cy);
      }
      s.lineTo(x + 800, h);
      s.lineTo(x + 800, top - 60);
      s.closePath();
      ctx.fill(s);
    });
  }
  ctx.restore();
}

/** A billow of smoke: overlapping round puffs in a flat shadow tone, a lit tone up and to the left, and a warm underglow. */
function plume(ctx: Ctx, x: number, y: number, s: number, seed: number, pal: Pal, glowCol: string): void {
  const r = makeRng(seed);
  const puffs: [number, number, number][] = [];
  // the column rises and leans right, widening as it goes
  for (let k = 0; k < 22; k++) {
    const u = k / 21;
    puffs.push([x + u * u * 420 * s + (r() - 0.5) * 30 * s, y + 30 * s - u * 540 * s + (r() - 0.5) * 20 * s, (30 + u * 40 + r() * 12) * s]);
  }
  const body = new Path2D();
  for (const [px, py, pr] of puffs) {
    body.moveTo(px + pr, py);
    body.arc(px, py, pr, 0, Math.PI * 2);
  }
  ctx.fillStyle = pal.dark;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = pal.base;
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px - pr * 0.22, py - pr * 0.24, pr * 0.84, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = pal.lit;
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.ellipse(px - pr * 0.42, py - pr * 0.46, pr * 0.48, pr * 0.36, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // the crater's fire lights the underside of the lowest billows
  ctx.fillStyle = glowCol;
  for (const [px, py, pr] of puffs.slice(0, 6)) {
    ctx.beginPath();
    ctx.ellipse(px + pr * 0.1, py + pr * 0.62, pr * 0.8, pr * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A runnel of lava down a flank: a hot core in a darker orange, wandering downhill. */
function runnel(ctx: Ctx, x: number, y: number, len: number, seed: number, width: number, alpha = 1): void {
  const r = makeRng(seed);
  const pts: [number, number][] = [[x, y]];
  let cx = x;
  let cy = y;
  while (cy < y + len) {
    cy += 16 + r() * 12;
    cx += (r() - 0.5) * 7;
    pts.push([cx, cy]);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [col, wd] of [
    [LAVA, width],
    [LAVA_HOT, width * 0.4],
  ] as [string, number][]) {
    // a tapering stream: short segments, each a little narrower, drawn as one smooth curve
    ctx.strokeStyle = col;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      ctx.lineWidth = wd * (1 - (i / pts.length) * 0.7);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2 + (i % 2 ? 2 : -2), (ay + by) / 2, bx, by);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A burnt tree: a dark forked silhouette with a warm rim on its lit side. */
function burntTree(ctx: Ctx, x: number, ground: number, s: number, r: () => number, col: string, rim: string): void {
  const limb = (x0: number, y0: number, a: number, len: number, wd: number, depth: number) => {
    const x1 = x0 + Math.cos(a) * len;
    const y1 = y0 + Math.sin(a) * len;
    ctx.strokeStyle = col;
    ctx.lineWidth = wd;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * len * 0.3, (y0 + y1) / 2, x1, y1);
    ctx.stroke();
    if (depth > 0) {
      const n = 2;
      for (let k = 0; k < n; k++) limb(x1, y1, a + (k === 0 ? -1 : 1) * (0.35 + r() * 0.45), len * (0.55 + r() * 0.2), wd * 0.62, depth - 1);
    }
  };
  limb(x, ground + 2, -Math.PI / 2 + (r() - 0.5) * 0.2, 46 * s, 7 * s, 3);
  void rim;
}

export function volcanoLayers(): LayerArt[] {
  const L: VistaLayer[] = [
    // 0: the great cone with its plume, and a far range behind, deep in the lilac haze
    {
      w: 3600,
      h: 700,
      baseY: 20,
      parallax: 0.012,
      scale: 0.55,
      paint(ctx, w, h) {
        const range = ridge(w, 160, 200, 6, 71, 0.5);
        const rb = under(ctx, w, h, range);
        const rp = haze(CONE, 0.45, HAZE);
        ctx.fillStyle = rp.base;
        ctx.fill(rb);
        terminators(ctx, w, h, range, rb, rp.dark, 120, 300);
        // the cone: concave flanks rising to a broken crater rim
        const cx = 700;
        const half = 760;
        const H = 470;
        const cone = (x: number) => {
          let d = Math.abs(x - cx);
          if (d > w / 2) d = w - d;
          const u = Math.min(1, d / half);
          const crater = d < 90 ? 26 * (1 - Math.pow(d / 90, 2)) : 0;
          return Math.max(0, H * Math.pow(1 - u, 1.55) - crater + 14 * fbm1(x * 0.012, 5, 3) * (1 - u));
        };
        const cb = under(ctx, w, h, cone, 3);
        const cp = haze(CONE, 0.12, HAZE);
        ctx.fillStyle = cp.base;
        ctx.fill(cb);
        // the shadow flank and gullies: wedges falling to the right of the summit
        ctx.save();
        ctx.clip(cb);
        ctx.fillStyle = cp.dark;
        const r = makeRng(77);
        const sh = new Path2D();
        sh.moveTo(cx + 40, h - cone(cx + 40));
        let gx = cx + 40;
        let gy = h - cone(cx + 40);
        while (gy < h) {
          gx += 10 + r() * 26;
          gy += 14 + r() * 22;
          sh.lineTo(gx, gy);
        }
        sh.lineTo(cx + half + 200, h);
        sh.lineTo(cx + half + 200, 0);
        sh.closePath();
        ctx.fill(sh);
        // gullies on the lit flank: thin shadow wedges
        for (let k = 0; k < 5; k++) {
          const x0 = cx - 60 - k * 120 - r() * 50;
          const y0 = h - cone(x0) + 6;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 - 30 - r() * 40, h);
          ctx.lineTo(x0 + 10 + r() * 30, h);
          ctx.closePath();
          ctx.fillStyle = mix(cp.dark, cp.base, 0.45);
          ctx.fill();
        }
        // the lit lip of each ridge on the sunny side
        ctx.fillStyle = cp.lit;
        for (let k = 0; k < 4; k++) {
          const x0 = cx - 120 - k * 140 - r() * 40;
          const y0 = h - cone(x0);
          ctx.beginPath();
          ctx.moveTo(x0, y0 + 2);
          ctx.lineTo(x0 - 50 - r() * 30, y0 + 60 + r() * 60);
          ctx.lineTo(x0 - 20, y0 + 40);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        // lava running from the crater down the flanks, fading into the haze
        for (let k = 0; k < 3; k++) runnel(ctx, cx - 60 + k * 58, h - cone(cx - 60 + k * 58) + 4, 110 + k * 60, 600 + k, 11, 0.8);
        // the crater's glow, then the plume
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, h - H + 30, 4, cx, h - H + 30, 180);
        g.addColorStop(0, 'rgba(255,170,80,0.55)');
        g.addColorStop(1, 'rgba(255,120,60,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - 200, h - H - 160, 400, 360);
        ctx.restore();
        plume(ctx, cx, h - H - 10, 1.1, 91, haze(SMOKE, 0.15, HAZE), 'rgba(255,150,90,0.55)');
      },
    },
    // 1: far basalt mesas and spires, with a lava fall spilling off one
    {
      w: 2800,
      h: 480,
      baseY: 0,
      parallax: 0.04,
      scale: 0.7,
      paint(ctx, w, h) {
        const pal = haze(BASALT, 0.25, HAZE);
        const f = ridge(w, 60, 70, 5, 131);
        const base = under(ctx, w, h, f);
        ctx.fillStyle = pal.base;
        ctx.fill(base);
        terminators(ctx, w, h, f, base, pal.dark, 120, 140);
        for (const [mx, mw, mh, seed, fall] of [
          [380, 300, 190, 1, 0],
          [1150, 460, 250, 2, 1],
          [1900, 220, 150, 3, 0],
          [2450, 340, 210, 4, 0],
        ] as [number, number, number, number, number][]) {
          wrap(w, mx, mw, (x) => {
            const r = makeRng(1200 + seed);
            const top = h - f(x) - mh;
            const L = x - mw / 2;
            const R = x + mw / 2;
            // columnar basalt: a craggy block whose flanks step in jagged columns
            const p = new Path2D();
            p.moveTo(L - 40, h);
            for (let k = 0; k < 5; k++) {
              const yy = h - ((k + 1) / 5) * (h - top);
              p.lineTo(L - 34 + k * 7 + r() * 8, yy + 10);
              p.lineTo(L - 28 + k * 7 + r() * 8, yy);
            }
            for (let xx = L; xx < R; xx += 18 + r() * 16) p.lineTo(xx, top + (r() < 0.35 ? 5 + r() * 10 : r() * 3));
            for (let k = 4; k >= 0; k--) {
              const yy = h - ((k + 1) / 5) * (h - top);
              p.lineTo(R + 28 - k * 7 + r() * 8, yy);
              p.lineTo(R + 34 - k * 7 + r() * 8, yy + 12);
            }
            p.lineTo(R + 50, h);
            p.closePath();
            ctx.fillStyle = pal.base;
            ctx.fill(p);
            ctx.save();
            ctx.clip(p);
            // the right third falls into shadow behind a jagged terminator
            const sh = new Path2D();
            sh.moveTo(x + mw * 0.18, top - 4);
            let yy = top;
            let xx = x + mw * 0.18;
            while (yy < h) {
              yy += 14 + r() * 16;
              xx += (r() - 0.35) * 20;
              sh.lineTo(xx, yy);
            }
            sh.lineTo(R + 100, h);
            sh.lineTo(R + 100, top - 4);
            sh.closePath();
            ctx.fillStyle = pal.dark;
            ctx.fill(sh);
            // broken ledges: lit tops catching the sun on the left, each with a shadowed lip below
            for (let k = 0; k < 4; k++) {
              const ly = top + 4 + k * ((h - top) / 4.4) + r() * 8;
              const lx0 = L - 40 + r() * mw * 0.2;
              const lx1 = x + mw * (0.05 + r() * 0.25);
              ctx.fillStyle = pal.lit;
              ctx.beginPath();
              ctx.moveTo(lx0, ly);
              for (let xx = lx0; xx <= lx1; xx += 26) ctx.lineTo(xx, ly - r() * 3);
              ctx.lineTo(lx1, ly + 5);
              for (let xx = lx1; xx >= lx0; xx -= 30) ctx.lineTo(xx, ly + 6 + r() * 5);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = mix(pal.dark, pal.base, 0.3);
              ctx.fillRect(lx0 + 10, ly + 9 + r() * 3, (lx1 - lx0) * (0.4 + r() * 0.4), 3);
            }
            ctx.restore();
            if (fall) {
              // a lava fall pouring off the rim into a glowing pool
              const fx = x + mw * 0.08;
              ctx.fillStyle = mix(LAVA, HAZE, 0.25);
              ctx.beginPath();
              ctx.moveTo(fx - 12, top + 2);
              ctx.bezierCurveTo(fx - 18, top + 60, fx - 10, h - 80, fx - 26, h);
              ctx.lineTo(fx + 26, h);
              ctx.bezierCurveTo(fx + 12, h - 80, fx + 16, top + 60, fx + 12, top + 2);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = mix(LAVA_HOT, HAZE, 0.15);
              ctx.fillRect(fx - 3, top + 4, 5, h - top);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const g = ctx.createRadialGradient(fx, h - 10, 4, fx, h - 10, 120);
              g.addColorStop(0, 'rgba(255,140,60,0.5)');
              g.addColorStop(1, 'rgba(255,100,40,0)');
              ctx.fillStyle = g;
              ctx.fillRect(fx - 130, h - 130, 260, 130);
              ctx.restore();
            }
          });
        }
        // thin spires between the mesas
        const r = makeRng(7);
        for (let i = 0; i < 9; i++) {
          const x = r() * w;
          const sh = 70 + r() * 110;
          const sw = 14 + r() * 14;
          wrap(w, x, 40, (xx) => {
            const b = h - f(xx) + 4;
            const p = new Path2D();
            p.moveTo(xx - sw, b);
            p.lineTo(xx - sw * 0.4, b - sh * 0.7);
            p.lineTo(xx - 2, b - sh);
            p.lineTo(xx + sw * 0.3, b - sh * 0.85);
            p.lineTo(xx + sw, b);
            p.closePath();
            ctx.fillStyle = pal.base;
            ctx.fill(p);
            ctx.fillStyle = pal.dark;
            ctx.beginPath();
            ctx.moveTo(xx - 2, b - sh);
            ctx.lineTo(xx + sw * 0.3, b - sh * 0.85);
            ctx.lineTo(xx + sw, b);
            ctx.lineTo(xx + 1, b);
            ctx.closePath();
            ctx.fill();
          });
        }
      },
    },
    // 2: ash hills with burnt trees and glowing fissures
    {
      w: 3000,
      h: 360,
      baseY: -30,
      parallax: 0.1,
      scale: 0.75,
      paint(ctx, w, h) {
        const rng = makeRng(41);
        const pal = haze(ASH, 0.1, HAZE);
        const f = ridge(w, 90, 120, 4, 43);
        const land = under(ctx, w, h, f);
        ctx.fillStyle = pal.base;
        ctx.fill(land);
        ctx.save();
        ctx.clip(land);
        for (const px of peaks(w, f, 140))
          wrap(w, px, 600, (x) => {
            ctx.fillStyle = pal.lit;
            ctx.beginPath();
            ctx.ellipse(x - 90, h - f(px) + 26, 230, 40, -0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = pal.dark;
            ctx.beginPath();
            ctx.ellipse(x + 260, h, 240, f(px) * 0.82, 0, 0, Math.PI * 2);
            ctx.fill();
          });
        // fissures: thin glowing zigzags in the ash
        for (let i = 0; i < 9; i++) {
          const x = rng() * w;
          const y = h - f(x) + 30 + rng() * 70;
          wrap(w, x, 80, (xx) => {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createRadialGradient(xx + 30, y, 2, xx + 30, y, 60);
            g.addColorStop(0, 'rgba(255,120,50,0.35)');
            g.addColorStop(1, 'rgba(255,90,40,0)');
            ctx.fillStyle = g;
            ctx.fillRect(xx - 40, y - 60, 140, 120);
            ctx.restore();
            ctx.strokeStyle = mix(LAVA, HAZE, 0.2);
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(xx, y);
            for (let k = 1; k <= 5; k++) ctx.lineTo(xx + k * 12, y + (k % 2 ? -3 : 3));
            ctx.stroke();
          });
        }
        ctx.restore();
        for (let i = 0; i < 16; i++) {
          const x = rng() * w;
          wrap(w, x, 80, (xx) => burntTree(ctx, xx, h - f(xx) + 6, 0.8 + rng() * 0.5, makeRng(70 + i), mix(pal.dark, '#1a0e1a', 0.4), mix(pal.rim, LAVA, 0.4)));
        }
      },
    },
    // 3: near basalt ridges, darker, with a crisp warm ink on the crests
    {
      w: 3200,
      h: 320,
      baseY: -70,
      parallax: 0.22,
      scale: 0.8,
      paint(ctx, w, h) {
        const pal = BASALT;
        const f = ridge(w, 70, 150, 3, 59, 0.4);
        const land = under(ctx, w, h, f);
        ctx.strokeStyle = '#2a1424';
        ctx.lineWidth = 5;
        ctx.stroke(land);
        ctx.fillStyle = pal.base;
        ctx.fill(land);
        terminators(ctx, w, h, f, land, pal.dark, 160, 520);
        ctx.save();
        ctx.clip(land);
        // lit ledges on the sunny faces
        const r = makeRng(5);
        for (const px of peaks(w, f, 160))
          wrap(w, px, 500, (x) => {
            for (let k = 0; k < 3; k++) {
              const lx = x - 40 - k * 70 - r() * 30;
              const ly = h - f(lx) + 4;
              ctx.fillStyle = pal.lit;
              ctx.beginPath();
              ctx.moveTo(lx - 30, ly + 4);
              ctx.lineTo(lx + 20, ly);
              ctx.lineTo(lx + 10, ly + 10);
              ctx.lineTo(lx - 34, ly + 14);
              ctx.closePath();
              ctx.fill();
            }
          });
        ctx.restore();
        const rng = makeRng(61);
        for (let i = 0; i < 8; i++) {
          const x = rng() * w;
          wrap(w, x, 80, (xx) => burntTree(ctx, xx, h - f(xx) + 8, 1.2 + rng() * 0.4, makeRng(170 + i), '#24121e', '#ff9a50'));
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
