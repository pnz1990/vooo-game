// Cherry Sky's backdrop in the cel-shaded storybook style: the blue hour over a sea of clouds.
// Far islands drift in the lilac haze with threads of waterfall spilling off them; nearer islands
// carry blossom trees and a lantern spire with warm windows; banks of cloud roll below. Every form
// is flat tone bands split by a crisp terminator, and each layer further back sinks into the haze.
import { makeRng } from '../../sim/rng';
import { hexToRgb, linear, mix, paintWorld, radial, rgb, type Ctx } from '../paint';
import type { LayerArt } from './backgrounds';
import { wrap, type Pal } from './painterly';
import { haze, type VistaLayer } from './vista';

const HAZE = '#f0d6e0';
const CLOUD: Pal = { lit: '#fffaf6', base: '#f4e2e8', dark: '#d4bccc', rim: '#ffffff' };
const ISLE: Pal = { lit: '#c4bab4', base: '#948a86', dark: '#5e5654', rim: '#fff4e8' };
const TURF: Pal = { lit: '#d4ec8a', base: '#8ab84e', dark: '#4a7a3a', rim: '#fff8d8' };
const BLOSSOM: Pal = { lit: '#ffe6f2', base: '#f6a2c8', dark: '#b25e9c', rim: '#ffffff' };
const WATER = '#cfeeff';

/** A bank of cloud: a row of round billows with a lit crown, a shadowed belly and a crisp terminator. */
function cloudBank(ctx: Ctx, w: number, h: number, base: number, amp: number, seed: number, pal: Pal): void {
  const r = makeRng(seed);
  const puffs: [number, number, number][] = [];
  // big slow domes in a back row, smaller billows crowding in front of them
  for (let x = 0; x < w; x += 120 + r() * 140) puffs.push([x, h - base - amp * (0.5 + r() * 0.5), 60 + r() * 60]);
  for (let x = 0; x < w; x += 40 + r() * 70) puffs.push([x, h - base + 10 - r() * amp * 0.4, 22 + r() * 30]);
  // every billow is a cauliflower, not a dome: a body with a crown of smaller lobes heaped round its
  // upper rim, each lobe lit and shaded on its own, so the bank's edge is scalloped like cumulus
  const lobes: [number, number, number][] = [];
  for (const [x, y, rad] of puffs) {
    const cy = y + rad * 0.12;
    lobes.push([x, cy, rad * 0.8]);
    const n = 4 + Math.floor(rad / 18);
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (1.06 + (0.88 * (k + 0.5)) / n) + (r() - 0.5) * 0.3;
      const lr = rad * (0.28 + r() * 0.18);
      const d = rad * 0.8 - lr * 0.5;
      lobes.push([x + Math.cos(a) * d, cy + Math.sin(a) * d, lr]);
    }
  }
  // the billows wrap: repeat the first few past the right edge
  const all = [
    ...lobes,
    ...lobes.filter((p) => p[0] - p[2] < 0).map((p) => [p[0] + w, p[1], p[2]] as [number, number, number]),
    ...lobes.filter((p) => p[0] + p[2] > w).map((p) => [p[0] - w, p[1], p[2]] as [number, number, number]),
  ];
  const body = new Path2D();
  body.rect(-60, h - base + 10, w + 120, base);
  for (const [x, y, rad] of all) {
    body.moveTo(x + rad, y);
    body.arc(x, y, rad, 0, Math.PI * 2);
  }
  ctx.fillStyle = pal.dark;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = pal.base;
  for (const [x, y, rad] of all) {
    ctx.beginPath();
    ctx.arc(x - rad * 0.15, y - rad * 0.18, rad * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  // the sunlit crown of each billow: the billow itself shifted up-left, clipped to the bank
  ctx.fillStyle = pal.lit;
  for (const [x, y, rad] of all) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(x - rad * 0.12, y - rad * 0.12, rad * 0.86, Math.PI * 1.05, Math.PI * 1.75);
    ctx.arc(x + rad * 0.1, y + rad * 0.2, rad * 0.9, Math.PI * 1.7, Math.PI * 1.1, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Round blossom crowns on short dark trunks: lobed pink silhouettes, flat lit cap over a flat shadow. */
function blossoms(ctx: Ctx, x: number, ground: number, size: number, n: number, r: () => number, pal: Pal, bark: string): void {
  for (let i = 0; i < n; i++) {
    const tx = x + (i - (n - 1) / 2) * size * 1.2 + (r() - 0.5) * size * 0.4;
    const rad = size * (0.7 + r() * 0.4);
    const cy = ground - size * 0.9 - rad * 0.5;
    ctx.fillStyle = bark;
    ctx.fillRect(tx - rad * 0.07, cy, rad * 0.14, ground - cy);
    const crown = new Path2D();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + r() * 0.4;
      const lx = tx + Math.cos(a) * rad * 0.45;
      const ly = cy + Math.sin(a) * rad * 0.32;
      crown.moveTo(lx + rad * 0.5, ly);
      crown.arc(lx, ly, rad * 0.5, 0, Math.PI * 2);
    }
    ctx.fillStyle = pal.dark;
    ctx.fill(crown);
    ctx.save();
    ctx.clip(crown);
    ctx.translate(-rad * 0.2, -rad * 0.22);
    ctx.fillStyle = pal.base;
    ctx.fill(crown);
    ctx.restore();
    ctx.save();
    ctx.clip(crown);
    ctx.fillStyle = pal.lit;
    ctx.beginPath();
    ctx.ellipse(tx - rad * 0.3, cy - rad * 0.42, rad * 0.42, rad * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** A floating island: a turf cap over a tapering, craggy root of rock, with threads of waterfall. */
function island(ctx: Ctx, x: number, top: number, w: number, depth: number, seed: number, rock: Pal, turf: Pal, falls: number, water: string): void {
  const r = makeRng(seed);
  const L = x - w / 2;
  const R = x + w / 2;
  // the underside: a lumpy root of rock, bulging out and in as it tapers to a crooked tip
  const p = new Path2D();
  p.moveTo(L - 4, top + 4);
  for (let xx = L; xx <= R; xx += w / 8) p.lineTo(xx, top - r() * 4);
  p.lineTo(R + 4, top + 4);
  const tipX = x + (r() - 0.5) * w * 0.25;
  const n = 7;
  const side = (k: number, dir: 1 | -1) => {
    const u = k / n;
    const half = (w / 2) * Math.pow(1 - u, 0.8) * (0.85 + 0.3 * r());
    return [x + (tipX - x) * u + dir * half, top + depth * u + (r() - 0.5) * 8] as [number, number];
  };
  let prev: [number, number] = [R + 4, top + 4];
  for (let k = 1; k <= n; k++) {
    const q = k === n ? ([tipX, top + depth] as [number, number]) : side(k, 1);
    p.quadraticCurveTo((prev[0] + q[0]) / 2 + 10, (prev[1] + q[1]) / 2, q[0], q[1]);
    prev = q;
  }
  for (let k = n - 1; k >= 0; k--) {
    const q = k === 0 ? ([L - 4, top + 4] as [number, number]) : side(k, -1);
    p.quadraticCurveTo((prev[0] + q[0]) / 2 - 10, (prev[1] + q[1]) / 2, q[0], q[1]);
    prev = q;
  }
  p.closePath();
  ctx.fillStyle = rock.base;
  ctx.fill(p);
  ctx.save();
  ctx.clip(p);
  // the right side in shadow, split by a jagged terminator falling from the top
  const sh = new Path2D();
  sh.moveTo(x + w * 0.1, top);
  let yy = top;
  let xx = x + w * 0.1;
  while (yy < top + depth) {
    yy += 8 + r() * 10;
    xx += (r() - 0.6) * 10;
    sh.lineTo(xx, yy);
  }
  sh.lineTo(R + 20, top + depth);
  sh.lineTo(R + 20, top);
  sh.closePath();
  ctx.fillStyle = rock.dark;
  ctx.fill(sh);
  // lit ledges on the left
  ctx.fillStyle = rock.lit;
  for (let k = 0; k < 3; k++) {
    const ly = top + 12 + k * depth * 0.18 + r() * 4;
    ctx.fillRect(L + 6 + k * w * 0.08, ly, w * (0.22 - k * 0.04), 3);
  }
  ctx.restore();
  // the turf cap: a rounded, lumpy hill of grass with a lit crown and a shadowed right flank
  const hump = w * (0.1 + r() * 0.06);
  const cap = new Path2D();
  cap.moveTo(L - 8, top + 6);
  cap.bezierCurveTo(L + w * 0.1, top - hump * 0.9, x - w * 0.2, top - hump * 1.25, x + (r() - 0.5) * w * 0.1, top - hump);
  cap.bezierCurveTo(x + w * 0.22, top - hump * 1.1, R - w * 0.08, top - hump * 0.6, R + 8, top + 6);
  cap.quadraticCurveTo(x, top + 14, L - 8, top + 6);
  cap.closePath();
  ctx.fillStyle = turf.dark;
  ctx.fill(cap);
  ctx.save();
  ctx.clip(cap);
  ctx.fillStyle = turf.base;
  ctx.translate(-w * 0.08, -hump * 0.25);
  ctx.fill(cap);
  ctx.fillStyle = turf.lit;
  ctx.translate(-w * 0.07, -hump * 0.35);
  ctx.fill(cap);
  ctx.restore();
  // roots hanging out of the underside, as in the concept painting: tapering, wandering strands
  ctx.strokeStyle = mix(rock.dark, '#5a3a2a', 0.5);
  ctx.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    const u = 0.15 + r() * 0.7;
    let rx = L + w * u;
    let ry = top + depth * (0.25 + (1 - Math.abs(u - 0.5) * 2) * 0.45);
    const len = depth * (0.35 + r() * 0.5);
    let wd = 3 + r() * 2;
    for (let t = 0; t < len; t += 6) {
      const nx = rx + (r() - 0.5) * 6;
      const ny = ry + 6;
      ctx.lineWidth = wd;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      rx = nx;
      ry = ny;
      wd = Math.max(0.8, wd * 0.94);
    }
  }
  // waterfalls spilling off the rim: a translucent sheet that bows out as it leaves the lip and
  // widens as it falls, streaked with falling water, lit on its left and cool on its right, its foot
  // breaking up into spray and thinning to nothing in the air
  const [wr, wg, wb] = hexToRgb(water);
  for (let k = 0; k < falls; k++) {
    const fx = L + w * (0.2 + 0.6 * r());
    const fw = 7 + r() * 6;
    const len = depth * (1.7 + r() * 0.7);
    const y0 = top + 1;
    const sheet = new Path2D();
    sheet.moveTo(fx - fw / 2, y0);
    sheet.bezierCurveTo(fx - fw / 2 - 2, y0 + len * 0.25, fx - fw * 0.72, y0 + len * 0.7, fx - fw * 0.85, y0 + len);
    sheet.lineTo(fx + fw * 0.85, y0 + len);
    sheet.bezierCurveTo(fx + fw * 0.72, y0 + len * 0.7, fx + fw / 2 + 2, y0 + len * 0.25, fx + fw / 2, y0);
    sheet.closePath();
    ctx.save();
    ctx.clip(sheet);
    ctx.fillStyle = linear(ctx, 0, y0, 0, y0 + len, [
      [0, rgb(Math.min(255, wr + 30), Math.min(255, wg + 20), Math.min(255, wb + 10), 0.95)],
      [0.45, rgb(wr, wg, wb, 0.8)],
      [0.8, rgb(255, 255, 255, 0.35)],
      [1, rgb(255, 255, 255, 0)],
    ]);
    ctx.fillRect(fx - fw, y0, fw * 2, len);
    // (the shaded right of the sheet, cooler and deeper)
    ctx.fillStyle = linear(ctx, 0, y0, 0, y0 + len, [
      [0, rgb(wr * 0.6, wg * 0.75, wb * 0.95, 0.4)],
      [0.7, rgb(wr * 0.6, wg * 0.75, wb * 0.95, 0.15)],
      [1, rgb(wr * 0.6, wg * 0.75, wb * 0.95, 0)],
    ]);
    ctx.fillRect(fx + fw * 0.12, y0, fw, len);
    // falling streaks: broken threads of white, brightest on the lit side
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const sx = fx - fw * 0.45 + ((i + 0.3 + r() * 0.4) / 6) * fw * 0.9;
      ctx.strokeStyle = rgb(255, 255, 255, (i < 3 ? 0.75 : 0.4) * (0.6 + r() * 0.4));
      ctx.lineWidth = 0.7 + r() * 0.9;
      ctx.setLineDash([6 + r() * 16, 2 + r() * 5]);
      ctx.lineDashOffset = r() * 20;
      ctx.beginPath();
      ctx.moveTo(sx, y0 + 2);
      ctx.lineTo(sx + (sx - fx) * 0.35, y0 + len * (0.7 + r() * 0.25));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    // the white lip where the water rolls over the edge
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.ellipse(fx, y0 + 2, fw * 0.62, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // spray billowing round the foot of the fall
    for (let i = 0; i < 5; i++) {
      const sx = fx + (r() - 0.5) * fw * 1.6;
      const sy = y0 + len * (0.62 + r() * 0.22);
      const sr = fw * (0.55 + r() * 0.5);
      ctx.fillStyle = radial(ctx, sx, sy, 0, sr, [
        [0, 'rgba(255,255,255,0.45)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
      ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }
  }
}

/** The great sakura of the concept painting: a broad gnarled trunk with flaring roots under a vast
 *  crown of blossom puffs, deep pink underneath and pale where the sun catches the top. */
function greatSakura(ctx: Ctx, x: number, ground: number, s: number, pal: Pal, bark: Pal, r: () => number): void {
  const tw = 22 * s;
  const crownY = ground - 150 * s;
  const t = new Path2D();
  t.moveTo(x - tw * 2.4, ground + 4);
  t.quadraticCurveTo(x - tw * 0.9, ground - 20 * s, x - tw * 0.7, ground - 80 * s);
  t.quadraticCurveTo(x - tw * 0.9, crownY + 40 * s, x - tw * 3, crownY + 10 * s);
  t.lineTo(x - tw * 1.8, crownY + 4 * s);
  t.quadraticCurveTo(x, crownY + 40 * s, x + tw * 1.6, crownY);
  t.lineTo(x + tw * 3, crownY + 12 * s);
  t.quadraticCurveTo(x + tw * 0.9, crownY + 40 * s, x + tw * 0.7, ground - 80 * s);
  t.quadraticCurveTo(x + tw * 0.9, ground - 20 * s, x + tw * 2.6, ground + 4);
  t.closePath();
  ctx.fillStyle = bark.base;
  ctx.fill(t);
  ctx.save();
  ctx.clip(t);
  ctx.fillStyle = bark.dark;
  ctx.fillRect(x + tw * 0.15, crownY - 10, tw * 4, ground - crownY + 20);
  ctx.fillStyle = bark.lit;
  ctx.fillRect(x - tw * 0.75, crownY + 40 * s, tw * 0.35, ground - crownY);
  ctx.restore();
  const puffs: [number, number, number, number][] = [];
  const RX = 190 * s;
  const RY = 95 * s;
  for (let k = 0; k < 70; k++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const px = x + Math.cos(a) * RX * d;
    const py = crownY - 10 * s + Math.sin(a) * RY * d;
    puffs.push([px, py, (22 + r() * 20) * s, (py - (crownY - 10 * s)) / RY - (px - x) / RX * 0.3 + (r() - 0.5) * 0.5]);
  }
  puffs.sort((a, b) => b[3] - a[3]);
  for (const [px, py, pr, sh] of puffs) {
    ctx.fillStyle = sh > 0.35 ? pal.dark : sh > -0.45 ? pal.base : pal.lit;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  // strands of blossom hanging from the crown
  ctx.fillStyle = pal.base;
  for (let k = 0; k < 9; k++) {
    const hx = x + (r() - 0.5) * RX * 1.6;
    const y0 = crownY + RY * 0.3;
    const len = (30 + r() * 50) * s;
    for (let y = y0; y < y0 + len; y += 5 * s) {
      ctx.beginPath();
      ctx.arc(hx, y, 2.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A lantern spire: tiers of sweeping roofs stacked on a slim body, every window lit warm. */
function lanternSpire(ctx: Ctx, x: number, ground: number, s: number, wall: Pal, roof: Pal, glow: string): void {
  const tiers = 4;
  let y = ground;
  for (let k = 0; k < tiers; k++) {
    const bw = (30 - k * 5) * s;
    const bh = (34 - k * 4) * s;
    ctx.fillStyle = wall.base;
    ctx.fillRect(x - bw / 2, y - bh, bw, bh);
    ctx.fillStyle = wall.dark;
    ctx.fillRect(x + bw * 0.1, y - bh, bw * 0.4, bh);
    // a lit window
    ctx.fillStyle = glow;
    ctx.fillRect(x - bw * 0.22, y - bh * 0.72, bw * 0.24, bh * 0.36);
    y -= bh;
    // the roof: a sweeping curve with upturned eaves
    const rw = bw * 1.9;
    const rh = 12 * s;
    const p = new Path2D();
    p.moveTo(x - rw / 2 - 4 * s, y - 4 * s);
    p.quadraticCurveTo(x - rw / 4, y + 2 * s, x, y - rh);
    p.quadraticCurveTo(x + rw / 4, y + 2 * s, x + rw / 2 + 4 * s, y - 4 * s);
    p.lineTo(x + rw / 2, y + 2 * s);
    p.lineTo(x - rw / 2, y + 2 * s);
    p.closePath();
    ctx.fillStyle = roof.base;
    ctx.fill(p);
    ctx.save();
    ctx.clip(p);
    ctx.fillStyle = roof.dark;
    ctx.fillRect(x, y - rh - 2, rw, rh + 6);
    ctx.restore();
    y -= rh * 0.6;
  }
  // the finial
  ctx.fillStyle = roof.dark;
  ctx.fillRect(x - 1.2 * s, y - 14 * s, 2.4 * s, 14 * s);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 15 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.fill();
}

export function blossomSkyLayers(): LayerArt[] {
  const L: VistaLayer[] = [
    // 0: a far sea of cloud and far islands deep in the haze
    {
      w: 3200,
      h: 620,
      baseY: -40,
      parallax: 0.012,
      scale: 0.55,
      paint(ctx, w, h) {
        const far = haze(ISLE, 0.38, HAZE);
        const farTurf = haze(TURF, 0.38, HAZE);
        for (const [x, top, iw, d, seed] of [
          [260, 200, 200, 150, 1],
          [900, 120, 300, 220, 2],
          [1500, 250, 150, 110, 3],
          [2100, 160, 240, 180, 4],
          [2800, 230, 180, 130, 5],
        ] as [number, number, number, number, number][]) {
          wrap(w, x, iw, (xx) => island(ctx, xx, top, iw, d, seed, far, farTurf, 2, mix(WATER, HAZE, 0.4)));
        }
        cloudBank(ctx, w, h, 90, 40, 11, haze(CLOUD, 0.35, HAZE));
      },
    },
    // 1: nearer islands with blossom trees, and a lantern spire on the largest
    {
      w: 2800,
      h: 520,
      baseY: -20,
      parallax: 0.04,
      scale: 0.7,
      paint(ctx, w, h) {
        const rock = haze(ISLE, 0.14, HAZE);
        const turf = haze(TURF, 0.14, HAZE);
        const pink = haze(BLOSSOM, 0.12, HAZE);
        for (const [x, top, iw, d, seed, spire] of [
          [420, 220, 260, 190, 21, 0],
          [1380, 262, 360, 230, 22, 1],
          [2300, 250, 220, 160, 23, 0],
        ] as [number, number, number, number, number, number][]) {
          wrap(w, x, iw / 2 + 60, (xx) => {
            island(ctx, xx, top, iw, d, seed, rock, turf, 1, mix(WATER, HAZE, 0.25));
            const r = makeRng(seed + 50);
            blossoms(ctx, xx - iw * 0.22, top - iw * 0.08, 20, 2, r, pink, rock.dark);
            if (spire) greatSakura(ctx, xx - iw * 0.05, top - iw * 0.08, 0.62, pink, haze({ lit: '#a07a58', base: '#6e4e38', dark: '#3e2a20', rim: '#fff' }, 0.12, HAZE), r);
            else if (spire < 0) lanternSpire(ctx, xx + iw * 0.12, top - iw * 0.09, 1.2, haze({ lit: '#f4e0d0', base: '#d8b8b0', dark: '#8a6a80', rim: '#fff' }, 0.25, HAZE), haze({ lit: '#e87a8a', base: '#b8486a', dark: '#6a2a52', rim: '#fff' }, 0.25, HAZE), '#ffd890');
            else blossoms(ctx, xx + iw * 0.2, top - iw * 0.05, 18, 1, r, pink, rock.dark);
          });
        }
        cloudBank(ctx, w, h, 60, 30, 31, haze(CLOUD, 0.18, HAZE));
      },
    },
    // 2: a rolling bank of cloud in full colour
    {
      w: 3000,
      h: 300,
      baseY: -80,
      parallax: 0.1,
      scale: 0.75,
      paint(ctx, w, h) {
        cloudBank(ctx, w, h, 70, 60, 41, haze(CLOUD, 0.05, HAZE));
      },
    },
    // 3: the near edge of the orchard: small islands with blossom trees drifting past
    {
      w: 3400,
      h: 340,
      baseY: -40,
      parallax: 0.22,
      scale: 0.8,
      paint(ctx, w, h) {
        for (const [x, top, iw, d, seed] of [
          [500, 200, 200, 120, 61],
          [1700, 160, 260, 150, 62],
          [2800, 220, 180, 110, 63],
        ] as [number, number, number, number, number][]) {
          wrap(w, x, iw / 2 + 50, (xx) => {
            island(ctx, xx, top, iw, d, seed, ISLE, TURF, 1, WATER);
            blossoms(ctx, xx, top - iw * 0.09, 26, 2, makeRng(seed + 7), BLOSSOM, ISLE.dark);
          });
        }
        void h;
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
