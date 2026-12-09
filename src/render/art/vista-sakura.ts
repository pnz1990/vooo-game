// Cherry Sky decor after the level 3 concept painting: sakura trees with gnarled brown trunks and
// crowns built from many small blossom clusters (deep pink in the shade, pale pink and white where
// the sun catches them), with hanging strands of blossom and a few petals in the air.
import { makeRng } from '../../sim/rng';
import { paintWorld, type Ctx } from '../paint';
import type { DecorArt } from './decor';

const BARK = { lit: '#a07a58', base: '#6e4e38', dark: '#3e2a20', line: 'rgba(40,24,16,0.85)' };
const PINK = { deep: '#dc84aa', base: '#f2a6c4', lit: '#fbc4d8', hi: '#fff0f4' };

/** A tapering limb from (x0,y0) to (x1,y1), bending through a control point. */
function limb(ctx: Ctx, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w0: number, w1: number): void {
  const a0 = Math.atan2(cy - y0, cx - x0);
  const a1 = Math.atan2(y1 - cy, x1 - cx);
  const n0x = -Math.sin(a0) * w0;
  const n0y = Math.cos(a0) * w0;
  const n1x = -Math.sin(a1) * w1;
  const n1y = Math.cos(a1) * w1;
  const p = new Path2D();
  p.moveTo(x0 + n0x, y0 + n0y);
  p.quadraticCurveTo(cx + (n0x + n1x) / 2, cy + (n0y + n1y) / 2, x1 + n1x, y1 + n1y);
  p.lineTo(x1 - n1x, y1 - n1y);
  p.quadraticCurveTo(cx - (n0x + n1x) / 2, cy - (n0y + n1y) / 2, x0 - n0x, y0 - n0y);
  p.closePath();
  const g = ctx.createLinearGradient(x0 - w0, 0, x0 + w0, 0);
  g.addColorStop(0, BARK.lit);
  g.addColorStop(0.45, BARK.base);
  g.addColorStop(1, BARK.dark);
  ctx.fillStyle = g;
  ctx.fill(p);
  ctx.strokeStyle = BARK.line;
  ctx.lineWidth = 1.2;
  ctx.stroke(p);
}

/** One blossom cluster: a soft puff made of small round flowers, lit from the upper right. */
function cluster(ctx: Ctx, x: number, y: number, s: number, r: () => number, shade: number): void {
  const base = shade > 0.62 ? PINK.deep : shade > 0.3 ? PINK.base : PINK.lit;
  ctx.fillStyle = base;
  ctx.beginPath();
  for (let k = 0; k < 9; k++) {
    const a = r() * Math.PI * 2;
    const d = r() * s * 0.55;
    const rr = s * (0.32 + r() * 0.2);
    ctx.moveTo(x + Math.cos(a) * d + rr, y + Math.sin(a) * d * 0.8);
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, rr, 0, Math.PI * 2);
  }
  ctx.fill();
  // the lit side: lighter flowers up and to the right
  if (shade < 0.75) {
    ctx.fillStyle = shade < 0.3 ? PINK.hi : shade < 0.62 ? PINK.lit : PINK.base;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const fx = x + s * 0.15 + (r() - 0.3) * s * 0.7;
      const fy = y - s * 0.2 + (r() - 0.6) * s * 0.5;
      const rr = s * (0.16 + r() * 0.12);
      ctx.moveTo(fx + rr, fy);
      ctx.arc(fx, fy, rr, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  // tiny five-petal flowers and white sparkles on the sunny clusters
  if (shade < 0.4) {
    ctx.fillStyle = PINK.hi;
    for (let k = 0; k < 4; k++) {
      const fx = x + (r() - 0.2) * s * 0.8;
      const fy = y - s * 0.25 + (r() - 0.5) * s * 0.5;
      const pr = s * 0.07;
      ctx.beginPath();
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * Math.PI * 2;
        ctx.moveTo(fx + Math.cos(a) * pr * 1.6 + pr, fy + Math.sin(a) * pr * 1.6);
        ctx.arc(fx + Math.cos(a) * pr * 1.6, fy + Math.sin(a) * pr * 1.6, pr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }
}

function sakura(seed: number): DecorArt {
  const r0 = makeRng(seed);
  const w = 240 + r0() * 60;
  const h = 270 + r0() * 50;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const r = makeRng(seed + 1);
      const cx = w / 2 + (r() - 0.5) * 8;
      const foot = h - 3;
      // (clusters reach ~40 past their centres: keep the crown that far inside the canvas)
      const crownRx = w / 2 - 54;
      const crownRy = h * 0.17;
      const crownY = crownRy + 56;
      // roots flaring over the turf, then the trunk and three limbs into the crown
      for (const s of [-1, 1]) limb(ctx, cx, foot - 14, cx + s * 14, foot - 4, cx + s * 30, foot, 6, 2);
      const lean = (r() - 0.5) * 20;
      limb(ctx, cx, foot, cx - 10, (foot + crownY) / 2 + 20, cx + lean * 0.4, crownY + 40, 18, 11);
      const forks: [number, number][] = [];
      for (let k = 0; k < 4; k++) {
        const tx = cx + lean * 0.4 + (k / 3 - 0.5) * crownRx * 1.4;
        const ty = crownY + (r() - 0.5) * 20 - (k === 1 || k === 2 ? 22 : 0);
        limb(ctx, cx + lean * 0.4, crownY + 44, (cx + lean * 0.4 + tx) / 2, crownY + 30, tx, ty, 7, 2.5);
        forks.push([tx, ty]);
      }
      // the crown: clusters back to front, shaded by height and side (sun up and to the right)
      const items: [number, number, number, number][] = [];
      for (let k = 0; k < 46; k++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r());
        const x = cx + lean * 0.4 + Math.cos(a) * crownRx * d;
        const y = crownY + Math.sin(a) * crownRy * d - (1 - d) * 10;
        const shade = Math.min(1, Math.max(0, 0.5 + (y - crownY) / crownRy * 0.45 - (x - cx) / crownRx * 0.25 + (r() - 0.5) * 0.2));
        items.push([x, y, 22 + r() * 14, shade]);
      }
      items.sort((a, b) => b[3] - a[3]);
      // an ink outline round the whole crown first: the clusters drawn a little larger in a deep rose
      {
        const rr = makeRng(seed + 9);
        ctx.fillStyle = '#b8648c';
        ctx.beginPath();
        for (const [x, y, s2] of items) {
          ctx.moveTo(x + s2 * 0.78, y);
          ctx.arc(x, y, s2 * 0.78 + rr() * 2, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      for (const [x, y, s, shade] of items) cluster(ctx, x, y, s, r, shade);
      // hanging strands of blossom below the crown
      for (let k = 0; k < 5; k++) {
        const x = cx + lean * 0.4 + (r() - 0.5) * crownRx * 1.4;
        const y0 = crownY + crownRy * 0.5;
        const len = 20 + r() * 40;
        for (let y = y0; y < y0 + len; y += 6) {
          ctx.fillStyle = y > y0 + len * 0.6 ? PINK.lit : PINK.base;
          ctx.beginPath();
          ctx.arc(x + Math.sin(y * 0.2) * 1.5, y, 2.6 - ((y - y0) / len) * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // a few loose petals drifting near the tree
      for (let k = 0; k < 6; k++) {
        const x = 10 + r() * (w - 20);
        const y = crownY + crownRy + r() * (foot - crownY - crownRy - 10);
        ctx.fillStyle = PINK.lit;
        ctx.beginPath();
        ctx.ellipse(x, y, 3.2, 1.8, r() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      // grass at the foot
      for (let k = 0; k < 10; k++) {
        const x = cx + (r() - 0.5) * 90;
        const bh = 8 + r() * 10;
        ctx.strokeStyle = k % 2 ? '#86b04e' : '#c4e07a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x, foot + 2);
        ctx.quadraticCurveTo(x + 2, foot - bh * 0.6, x + (r() - 0.5) * 8, foot - bh);
        ctx.stroke();
      }
    },
    2,
  );
  return { w, h, canvas, sway: true };
}

export function sakuraDecor(kind: string, seed: number): DecorArt | null {
  return kind === 'youngtree' ? sakura(seed) : null;
}
