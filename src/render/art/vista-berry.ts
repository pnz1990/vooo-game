// Berry Island's backdrop, painted after the level's concept art: a warm morning with the sun low
// on the right, an old forest of gnarled mossy oaks on the near side, a meadow of rolling hills,
// tall cliffs with white waterfalls, and soft mountains sinking into a golden haze. Every form is
// built from a few flat tones (shadow, body, lit side, rim) with brushed texture on top, never a
// smooth gradient, and each layer further back sinks a little more into the haze.
import { makeRng } from '../../sim/rng';
import { mix, shade, type Ctx } from '../paint';
import type { LayerArt } from './backgrounds';
import { wrap, type Pal } from './painterly';
import { haze, ridge, under } from './vista';
import { paintWorld } from '../paint';
import type { DecorArt } from './decor';

/** The colour of the air: a warm, golden morning haze. */
export const BERRY_HAZE = '#f0dcbc';

const MOUNT: Pal = { lit: '#f0d2bc', base: '#c8a4a0', dark: '#9c8094', rim: '#fff2de' };
const HILL: Pal = { lit: '#e2e08c', base: '#a9bc62', dark: '#6c8a4a', rim: '#fff8c4' };
const LEAF: Pal = { lit: '#c4d468', base: '#6a923a', dark: '#2e4c26', rim: '#f4f0a8' };
const BARK: Pal = { lit: '#c09a6c', base: '#7c5c40', dark: '#3e2c24', rim: '#ffe2ac' };
const ROCK: Pal = { lit: '#e8d4b0', base: '#b4a084', dark: '#726258', rim: '#fff4d6' };
const MOSS = '#98ae40';
const BERRY = '#b02a4a';
const FLOWERS = ['#ffffff', '#ffd6e2', '#ffe890', '#f6a8b8', '#fff4f0'];

const hz = (p: Pal, k: number) => haze(p, k, BERRY_HAZE);
const hzc = (c: string, k: number) => mix(c, BERRY_HAZE, k);

/** A single small leaf: an almond pointing along angle a. */
function leaf(ctx: Ctx, x: number, y: number, len: number, a: number): void {
  const dx = Math.cos(a) * len;
  const dy = Math.sin(a) * len;
  const nx = -dy * 0.32;
  const ny = dx * 0.32;
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dx * 0.5 + nx, y + dy * 0.5 + ny, x + dx, y + dy);
  ctx.quadraticCurveTo(x + dx * 0.5 - nx, y + dy * 0.5 - ny, x, y);
}

/**
 * A clump of foliage, lit from the upper right: a flattened mass of overlapping leafy lobes with a
 * dark underside, a body tone pulled toward the light and a lit cap, leaves breaking every edge,
 * and leaf texture painted through it (dark leaves in the shade, bright ones in the sun).
 */
export function foliage(ctx: Ctx, cx: number, cy: number, r: number, rng: () => number, P: Pal, detail = 1): void {
  const blobs: [number, number, number][] = [];
  const n = 7 + Math.floor(rng() * 5);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    blobs.push([cx + Math.cos(a) * d * r * 0.85, cy + Math.sin(a) * d * r * 0.45, r * (0.3 + rng() * 0.22)]);
  }
  const fill = (color: string, dx: number, dy: number, k: number, only?: (b: [number, number, number]) => boolean) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const bl of blobs) {
      if (only && !only(bl)) continue;
      const [x, y, br] = bl;
      ctx.moveTo(x + dx + br * k, y + dy);
      ctx.ellipse(x + dx, y + dy, br * k, br * k * 0.78, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  };
  const leafLen = Math.max(2.5, r * 0.13);
  const edge = (color: string, from: number, to: number, count: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const a = from + rng() * (to - from);
      const [bx, by, br] = blobs[Math.floor(rng() * blobs.length)];
      leaf(ctx, bx + Math.cos(a) * br * 0.9, by + Math.sin(a) * br * 0.7, leafLen * (0.7 + rng() * 0.6), a + (rng() - 0.5) * 1.2);
    }
    ctx.fill();
  };
  const count = Math.round((12 + r * 1.1) * detail);
  fill(P.dark, 0, 0, 1);
  edge(P.dark, 0, Math.PI * 2, count);
  fill(P.base, r * 0.06, -r * 0.08, 0.9);
  edge(P.base, -Math.PI, Math.PI * 0.1, Math.round(count * 0.5));
  // (the sun catches only the upper-right rims of the lobes facing it)
  fill(P.lit, r * 0.2, -r * 0.22, 0.5, ([x, y]) => y < cy - r * 0.12 && x > cx - r * 0.3);
  edge(P.lit, -Math.PI * 0.6, Math.PI * 0.05, Math.round(count * 0.35));
  if (detail < 0.5) return;
  // leaf texture through the mass
  const tex = Math.round(r * r * 0.08 * detail);
  const lx = 0.7;
  const ly = -0.7;
  for (const pass of [0, 1, 2]) {
    ctx.fillStyle = pass === 0 ? shade(P.dark, -0.1, 0.6) : pass === 1 ? shade(P.lit, 0, 0.6) : P.rim;
    ctx.beginPath();
    for (let i = 0; i < tex; i++) {
      const [bx, by, br] = blobs[Math.floor(rng() * blobs.length)];
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * br * 0.8;
      const x = bx + Math.cos(a) * d;
      const y = by + Math.sin(a) * d * 0.75;
      const toward = ((x - cx) * lx + (y - cy) * ly) / r;
      if (pass === 0 ? toward > 0.05 : pass === 1 ? toward < 0.15 : toward < 0.45 || rng() < 0.6) continue;
      leaf(ctx, x, y, leafLen * (0.6 + rng() * 0.5), rng() * Math.PI * 2);
    }
    ctx.fill();
  }
}

/** A tapering limb from (x0, y0) to (x1, y1) with a bend, as a filled shape. */
function limb(_ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, bend: number): Path2D {
  const mx = (x0 + x1) / 2 + bend;
  const my = (y0 + y1) / 2;
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  const p = new Path2D();
  p.moveTo(x0 + nx * w0, y0 + ny * w0);
  p.quadraticCurveTo(mx + nx * (w0 + w1) * 0.5, my + ny * (w0 + w1) * 0.5, x1 + nx * w1, y1 + ny * w1);
  p.lineTo(x1 - nx * w1, y1 - ny * w1);
  p.quadraticCurveTo(mx - nx * (w0 + w1) * 0.5, my - ny * (w0 + w1) * 0.5, x0 - nx * w0, y0 - ny * w0);
  p.closePath();
  return p;
}

/**
 * An old oak: a thick trunk flaring into roots that grip the ground, two or three crooked limbs,
 * moss on the shaded side, and a crown of foliage clumps. Lit from the right. Returns the crown
 * clump centres (for hanging berries or vines).
 */
export function oak(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, o: { leaf: Pal; bark: Pal; moss: string; detail?: number; berries?: boolean; lean?: number }): void {
  const B = o.bark;
  const H = 300 * size;
  const w = 26 * size;
  const lean = (o.lean ?? (rng() - 0.5) * 0.3) * H;
  const top = ground - H * 0.62;
  const tx = x + lean * 0.5;
  const shapes: Path2D[] = [];
  // the trunk: wide at the foot, sinuous, narrowing toward the fork
  const trunk = new Path2D();
  const steps = 8;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = ground - u * (ground - top);
    const cx = x + (tx - x) * u + Math.sin(u * 5 + size) * w * 0.15;
    const half = w * (1 - u * 0.4) + w * 1.3 * Math.pow(1 - u, 4);
    left.push([cx - half, y]);
    right.push([cx + half, y]);
  }
  trunk.moveTo(left[0][0], ground + 4);
  for (const [px, py] of left) trunk.lineTo(px, py);
  for (let i = right.length - 1; i >= 0; i--) trunk.lineTo(right[i][0], right[i][1]);
  trunk.lineTo(right[0][0], ground + 4);
  trunk.closePath();
  shapes.push(trunk);
  // roots spreading over the ground
  const roots = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < roots; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const reach = w * (1.4 + rng() * 2.4);
    const h0 = w * (1.2 + rng() * 1.4);
    const ex = x + side * (w * 0.9 + reach);
    const rp = new Path2D();
    rp.moveTo(x + side * w * 0.2, ground - h0);
    rp.quadraticCurveTo(x + side * (w + reach * 0.25), ground - h0 * 0.15, ex, ground + 2 - rng() * 3);
    rp.quadraticCurveTo(x + side * (w + reach * 0.4), ground + 6, x + side * w * 0.2, ground + 6);
    rp.closePath();
    shapes.push(rp);
  }
  // limbs reaching up and out into the crown
  const crown: [number, number, number][] = [];
  const limbs = 3 + Math.floor(rng() * 2);
  const cy = top - H * 0.34;
  const rx = H * (0.55 + rng() * 0.15);
  const ry = H * 0.4;
  for (let i = 0; i < limbs; i++) {
    const u = limbs === 1 ? 0 : i / (limbs - 1) - 0.5;
    const ex = tx + u * rx * 1.3 + (rng() - 0.5) * w;
    const ey = cy + ry * (0.15 + Math.abs(u) * 0.5) - rng() * ry * 0.4;
    shapes.push(limb(ctx, tx + u * w * 0.6, top + w * 0.8, ex, ey, w * 0.5, w * 0.14, (rng() - 0.5) * w * 2.5));
  }
  // the crown: one broad mass made of many overlapping clumps, denser in the middle
  const clumps = 18 + Math.floor(rng() * 6);
  for (let i = 0; i < clumps; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 0.82;
    const px = tx + Math.cos(a) * d * rx;
    // (the sides droop: clumps far out hang lower)
    const py = cy + Math.sin(a) * d * ry + Math.abs(Math.cos(a)) * d * ry * 0.35 - (1 - d) * ry * 0.15;
    crown.push([px, py, H * (0.12 + rng() * 0.09) * (1.15 - d * 0.3)]);
  }

  // the wood: a shadowed left side, the body, a lit strip down the sunny right edge
  const all = new Path2D();
  for (const sh of shapes) all.addPath(sh);
  ctx.save();
  ctx.clip(all);
  ctx.fillStyle = B.dark;
  ctx.fillRect(x - H * 2, ground - H * 1.5, H * 4, H * 1.6);
  // (inside the wood shifted right: everything but a shadowed strip down the left)
  ctx.save();
  ctx.translate(w * 0.4, 0);
  ctx.clip(all);
  ctx.translate(-w * 0.4, 0);
  ctx.fillStyle = B.lit;
  ctx.fillRect(x - H * 2, ground - H * 1.5, H * 4, H * 1.6);
  // (and the body everywhere but a lit strip down the right)
  ctx.translate(-w * 0.34, 0);
  ctx.fillStyle = B.base;
  ctx.fill(all);
  ctx.restore();
  // bark furrows: long wavy strokes up the trunk
  ctx.strokeStyle = shade(B.dark, -0.1, 0.55);
  ctx.lineWidth = Math.max(1, w * 0.07);
  for (let i = 0; i < 7; i++) {
    const u0 = rng();
    ctx.beginPath();
    const off = (rng() - 0.5) * w * 1.4;
    for (let k = 0; k <= 6; k++) {
      const u = (k / 6) * (0.4 + u0 * 0.5);
      const y = ground - u * (ground - top);
      const cx = x + (tx - x) * u + off * (1 - u * 0.4) + Math.sin(k * 1.3 + i) * w * 0.06;
      if (k === 0) ctx.moveTo(cx, y);
      else ctx.lineTo(cx, y);
    }
    ctx.stroke();
  }
  // moss on the shaded side and the tops of the roots
  ctx.fillStyle = o.moss;
  ctx.beginPath();
  for (let i = 0; i < 40; i++) {
    const u = Math.pow(rng(), 1.4) * 0.85;
    const y = ground - u * (ground - top);
    const cx = x + (tx - x) * u + (rng() - 0.65) * w * 1.6 * (1 - u * 0.4);
    const r = w * (0.06 + rng() * 0.12);
    ctx.moveTo(cx + r, y);
    ctx.ellipse(cx, y, r * 1.4, r, rng(), 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = shade(o.moss, 0.25);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const u = Math.pow(rng(), 1.6) * 0.6;
    const y = ground - u * (ground - top);
    const cx = x + (tx - x) * u - w * (0.3 + rng() * 0.4);
    const r = w * (0.08 + rng() * 0.12);
    ctx.moveTo(cx + r, y);
    ctx.ellipse(cx, y, r, r * 1.3, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
  // the crown: clumps in back-to-front order (lower ones behind)
  crown.sort((a, b) => a[1] - b[1]);
  const deep: Pal = { ...o.leaf, base: shade(o.leaf.base, -0.15), lit: shade(o.leaf.lit, -0.12) };
  // a deep shadow mass behind the clumps so the crown reads as one body, then the clumps:
  // the low and left ones (away from the sun) in deeper tones
  ctx.fillStyle = shade(o.leaf.dark, -0.12);
  ctx.beginPath();
  for (const [px, py, r] of crown) {
    ctx.moveTo(px + r * 0.9, py + r * 0.15);
    ctx.ellipse(px, py + r * 0.15, r * 0.9, r * 0.8, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  crown.sort((a, b) => b[1] - a[1] + (a[0] - b[0]) * 0.3);
  crown.forEach(([px, py, r]) => foliage(ctx, px, py, r, rng, py > cy + ry * 0.2 || px < tx - rx * 0.4 ? deep : o.leaf, o.detail ?? 1));
  // hanging vines from the crown
  ctx.strokeStyle = shade(o.leaf.dark, 0.05);
  ctx.lineWidth = Math.max(1, size * 2);
  for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) {
    const [vcx, vcy, r] = crown[Math.floor(rng() * Math.min(5, crown.length))];
    const vx = vcx + (rng() - 0.5) * r;
    const vy = vcy + r * 0.6;
    const len = r * (0.8 + rng() * 1.4);
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.bezierCurveTo(vx + r * 0.2, vy + len * 0.4, vx - r * 0.2, vy + len * 0.7, vx + r * 0.1, vy + len);
    ctx.stroke();
    ctx.fillStyle = o.leaf.base;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) leaf(ctx, vx + (rng() - 0.5) * 6 * size, vy + len * (k / 5), 6 * size, Math.PI / 2 + (rng() - 0.5) * 2);
    ctx.fill();
  }
  // berries in clusters under the lower clumps
  if (o.berries) {
    for (let i = 0; i < 4; i++) {
      const [bcx, bcy, r] = crown[Math.floor(rng() * Math.min(crown.length, 5))];
      const bx = bcx + (rng() - 0.5) * r * 1.2;
      const by = bcy + r * (0.5 + rng() * 0.3);
      for (let k = 0; k < 3; k++) {
        const br = Math.max(2, 7 * size);
        const ox = (k - 1) * br * 1.6;
        const oy = (k % 2) * br * 1.2;
        ctx.fillStyle = shade(BERRY, -0.25);
        ctx.beginPath();
        ctx.arc(bx + ox, by + oy, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = BERRY;
        ctx.beginPath();
        ctx.arc(bx + ox + br * 0.2, by + oy - br * 0.2, br * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,240,240,0.8)';
        ctx.beginPath();
        ctx.arc(bx + ox + br * 0.4, by + oy - br * 0.45, br * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** A windswept tree on an exposed rise: a slim bent trunk and a crown blown to one side. */
function windTree(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, leafP: Pal, bark: Pal): void {
  const H = 150 * size;
  const tx = x + H * 0.35;
  const ty = ground - H;
  ctx.fillStyle = bark.base;
  ctx.fill(limb(ctx, x, ground + 2, tx, ty + H * 0.15, 6 * size, 2.4 * size, -H * 0.15));
  ctx.fillStyle = bark.lit;
  ctx.fill(limb(ctx, x + 2 * size, ground, tx + 1.5 * size, ty + H * 0.15, 2.4 * size, 1 * size, -H * 0.15));
  foliage(ctx, tx + H * 0.15, ty, H * 0.26, rng, leafP, 0.8);
  foliage(ctx, tx - H * 0.12, ty + H * 0.1, H * 0.18, rng, leafP, 0.8);
  // a few leaves torn off by the wind
  ctx.fillStyle = leafP.base;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) leaf(ctx, tx + H * (0.4 + rng() * 0.6), ty + (rng() - 0.6) * H * 0.4, 4 * size, rng() * 6);
  ctx.fill();
}

/** Rolling ground under a ridge line: body, lit crests toward the sun, and grass strokes. */
function hills(ctx: Ctx, w: number, h: number, f: (x: number) => number, P: Pal, rng: () => number, strokes = 80): void {
  const land = under(ctx, w, h, f);
  ctx.save();
  ctx.clip(land);
  faces(ctx, w, h, f, { ...P, dark: mix(P.base, P.dark, 0.6) }, 60);
  // a darker band low down where the land folds away
  ctx.fillStyle = P.dark;
  ctx.globalAlpha = 0.3;
  ctx.fill(under(ctx, w, h, (x) => f(x) * 0.4));
  ctx.globalAlpha = 1;
  // grass strokes
  ctx.strokeStyle = shade(P.lit, 0.05, 0.6);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < strokes; i++) {
    const x = rng() * w;
    const y = h - f(x) + 8 + rng() * 70;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y - 6, x + 4, y - 10);
    ctx.stroke();
  }
  ctx.restore();
}

/** Meadow flowers scattered along a ridge line. */
function flowers(ctx: Ctx, w: number, h: number, f: (x: number) => number, rng: () => number, n: number, k: number, size = 2): void {
  for (let i = 0; i < n; i++) {
    const x = rng() * w;
    const y = h - f(x) + 6 + rng() * 40;
    ctx.fillStyle = hzc(FLOWERS[Math.floor(rng() * FLOWERS.length)], k);
    ctx.beginPath();
    ctx.arc(x, y, size * (0.6 + rng() * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * A tall cliff of warm stone: blocky columns with lit right faces and shaded left faces, cracks,
 * a grassy cap with a tree or two, and a white waterfall pouring down a cleft into mist.
 */
/** A rope bridge slung between two points: posts at each end, planks hanging in a sag, two rope rails with hangers. */
function ropeBridge(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, k: number): void {
  const B = hz(BARK, k);
  const rope = shade('#d8c08a', 0, 1);
  const sag = (x1 - x0) * 0.12;
  const at = (u: number) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(Math.PI * u) * sag] as const;
  // posts
  for (const [px, py] of [[x0, y0], [x1, y1]] as const) {
    ctx.fillStyle = B.dark;
    ctx.fillRect(px - 3, py - 22, 6, 30);
    ctx.fillStyle = B.lit;
    ctx.fillRect(px, py - 22, 2, 30);
  }
  // the rope rails
  const rail = (lift: number) => {
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const [x, y] = at(i / 20);
      const yy = y - lift + Math.sin((Math.PI * i) / 20) * -sag * 0.35;
      if (i === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  };
  ctx.strokeStyle = rope;
  ctx.lineWidth = 1.4;
  rail(20);
  // hangers from the rail to the deck
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 10; i++) {
    const u = i / 10;
    const [x, y] = at(u);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 20 + Math.sin(Math.PI * u) * sag * 0.35);
    ctx.stroke();
  }
  // planks
  const n = Math.round((x1 - x0) / 7);
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n);
    ctx.fillStyle = i % 3 === 0 ? B.base : i % 3 === 1 ? B.lit : shade(B.base, 0.05, 1);
    ctx.fillRect(x - 2.8, y - 2, 5.6, 4);
    ctx.fillStyle = B.dark;
    ctx.fillRect(x - 2.8, y + 2, 5.6, 1.2);
  }
  ctx.strokeStyle = rope;
  ctx.lineWidth = 1.2;
  rail(0);
}

function waterfallCliff(ctx: Ctx, x: number, ground: number, cw: number, ch: number, rng: () => number, k: number, fall = true): void {
  const R = hz(ROCK, k);
  const G = hz(HILL, k);
  const top = ground - ch;
  // the cliff body: a ragged massif of stepped columns
  const cols = 4 + Math.floor(rng() * 3);
  const colW = cw / cols;
  const tops: number[] = [];
  for (let i = 0; i < cols; i++) tops.push(top + (rng() - 0.3) * ch * 0.16 + (i === 0 || i === cols - 1 ? ch * 0.08 : 0));
  const body = new Path2D();
  const L0 = x - cw / 2;
  body.moveTo(L0 - colW * 0.3, ground + 2);
  for (let y = ground; y > tops[0]; y -= 24) body.lineTo(L0 + (rng() - 0.5) * colW * 0.25 - (ground - y) * -0.02, y);
  for (let i = 0; i < cols; i++) {
    const cx = L0 + i * colW;
    body.lineTo(cx + rng() * 4, tops[i] + rng() * 4);
    for (let k = 1; k < 4; k++) body.lineTo(cx + (k / 4) * colW, tops[i] + (rng() - 0.5) * 8);
    body.lineTo(cx + colW, tops[i] + rng() * 6);
  }
  for (let y = tops[cols - 1]; y < ground; y += 24) body.lineTo(L0 + cw + (rng() - 0.5) * colW * 0.25 + (y - tops[cols - 1]) * 0.03, y);
  body.lineTo(L0 + cw + colW * 0.3, ground + 2);
  body.closePath();
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = R.dark;
  ctx.fillRect(L0 - cw, top - ch, cw * 3, ch * 3);
  ctx.save();
  ctx.translate(colW * 0.22, 0);
  ctx.clip(body);
  ctx.translate(-colW * 0.22, 0);
  ctx.fillStyle = R.lit;
  ctx.fillRect(L0 - cw, top - ch, cw * 3, ch * 3);
  ctx.translate(-colW * 0.35, 0);
  ctx.fillStyle = R.base;
  ctx.fill(body);
  ctx.restore();
  // each column: a lit right face with a shaded crack between it and its neighbour
  for (let i = 0; i < cols; i++) {
    const cx = L0 + i * colW;
    ctx.fillStyle = R.lit;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(cx + colW * 0.62, tops[i], colW * 0.3, ground - tops[i]);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = R.dark;
    ctx.lineWidth = Math.max(1.5, colW * 0.05);
    ctx.beginPath();
    let px = cx + colW * 0.96;
    ctx.moveTo(px, tops[i] + 6);
    for (let y = tops[i] + 6; y < ground; y += 18) {
      px += (rng() - 0.5) * 5;
      ctx.lineTo(px, y);
    }
    ctx.stroke();
    // ledges: a dark underside with a lit lip
    for (let y = tops[i] + 30 + rng() * 40; y < ground - 12; y += 60 + rng() * 90) {
      // a broken, slanting ledge rather than a straight rung
      const lx = cx + rng() * colW * 0.5;
      const lw = colW * (0.18 + rng() * 0.3);
      const tilt = (rng() - 0.5) * 6;
      ctx.fillStyle = shade(R.dark, -0.05, 0.6);
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx + lw, y + tilt);
      ctx.lineTo(lx + lw * 0.8, y + tilt + 4 + rng() * 3);
      ctx.lineTo(lx + lw * 0.15, y + 3 + rng() * 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = R.rim;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(lx + lw * 0.25, y - 1.5 + tilt * 0.25);
      ctx.lineTo(lx + lw * 0.9, y - 1.5 + tilt * 0.9);
      ctx.lineTo(lx + lw * 0.9, y + tilt * 0.9);
      ctx.lineTo(lx + lw * 0.25, y + tilt * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // fractures running across the column face
    ctx.strokeStyle = shade(R.dark, 0, 0.5);
    ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      let fx = cx + rng() * colW * 0.6;
      let fy = tops[i] + rng() * (ground - tops[i]);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      for (let j = 0; j < 4; j++) {
        fx += 4 + rng() * 8;
        fy += (rng() - 0.3) * 12;
        ctx.lineTo(fx, fy);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
  // grass caps with tufts hanging over the edges
  for (let i = 0; i < cols; i++) {
    const cx = L0 + i * colW;
    ctx.fillStyle = G.dark;
    ctx.beginPath();
    for (let t = 0; t < 5; t++) ctx.ellipse(cx + rng() * colW, tops[i] + 5 + rng() * 8, 4 + rng() * 7, 4 + rng() * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = G.base;
    ctx.fillRect(cx - 2, tops[i] - 6, colW + 4, 9);
    ctx.fillStyle = G.lit;
    ctx.fillRect(cx + colW * 0.35, tops[i] - 7, colW * 0.6, 4);
  }
  // a tree or two on top
  const L = hz(LEAF, k);
  const Bk = hz(BARK, k);
  for (let t = 0; t < 2; t++) {
    const i = Math.floor(rng() * cols);
    const tx = x - cw / 2 + (i + 0.5) * colW;
    if (rng() < 0.5) windTree(ctx, tx, tops[i], ch / 420, rng, L, Bk);
    else oak(ctx, tx, tops[i], ch / 900, rng, { leaf: L, bark: Bk, moss: hzc(MOSS, k), detail: 0.6 });
  }
  if (!fall) return;
  // the waterfall down a cleft: white water with long streaks, then mist where it lands
  const fx = x - cw * 0.12 + rng() * cw * 0.2;
  const fw = Math.max(10, cw * 0.11);
  const ft = Math.min(...tops) + 6;
  ctx.fillStyle = hzc('#8a9ea4', k);
  ctx.fillRect(fx - fw * 0.65, ft, fw * 1.3, ground - ft);
  ctx.fillStyle = hzc('#eef6f6', k * 0.6);
  ctx.fillRect(fx - fw / 2, ft, fw, ground - ft);
  ctx.strokeStyle = hzc('#ffffff', k * 0.4);
  ctx.lineWidth = Math.max(1, fw * 0.08);
  for (let i = 0; i < 9; i++) {
    const sx = fx - fw / 2 + rng() * fw;
    ctx.beginPath();
    ctx.moveTo(sx, ft + rng() * 30);
    ctx.lineTo(sx + (rng() - 0.5) * 2, ground - rng() * 40);
    ctx.stroke();
  }
  ctx.strokeStyle = hzc('#a8bcc0', k);
  for (let i = 0; i < 4; i++) {
    const sx = fx - fw / 2 + rng() * fw;
    ctx.beginPath();
    ctx.moveTo(sx, ft + 20 + rng() * 60);
    ctx.lineTo(sx, ft + 80 + rng() * (ground - ft - 100));
    ctx.stroke();
  }
  // the lip it pours over
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(fx, ft + 2, fw * 0.6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // mist at the foot
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.18 + rng() * 0.2})`;
    ctx.beginPath();
    ctx.ellipse(fx + (rng() - 0.5) * fw * 3, ground - rng() * 30, fw * (0.6 + rng() * 0.9), 10 + rng() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Soft mountains, lit from the right: a body tone with shaded left flanks and pale lit right flanks. */
function range(ctx: Ctx, w: number, h: number, f: (x: number) => number, P: Pal, rng: () => number, d = 26): void {
  const body = under(ctx, w, h, f);
  ctx.save();
  ctx.clip(body);
  faces(ctx, w, h, f, P, d);
  // brushed texture in the body
  ctx.fillStyle = shade(P.dark, 0, 0.18);
  for (let i = 0; i < 160; i++) {
    const x = rng() * w;
    const y = h - f(x) + 10 + rng() * f(x);
    ctx.fillRect(x, y, 14 + rng() * 40, 2);
  }
  ctx.restore();
}

/**
 * Cel faces under a ridge line, lit from the right: slopes facing the sun get the lit tone, slopes
 * facing away the shadow tone, a band d wide (the deeper the steeper). Call inside a clip.
 */
function faces(ctx: Ctx, w: number, h: number, f: (x: number) => number, P: Pal, d: number): void {
  ctx.fillStyle = P.dark;
  ctx.fillRect(-10, 0, w + 20, h);
  ctx.save();
  ctx.clip(under(ctx, w, h, (x) => f(x - d)));
  ctx.fillStyle = P.lit;
  ctx.fillRect(-10, 0, w + 20, h);
  ctx.fillStyle = P.base;
  ctx.fill(under(ctx, w, h, (x) => f(x + d * 0.8)));
  ctx.restore();
}

interface Layer {
  w: number;
  h: number;
  baseY: number;
  parallax: number;
  scale: number;
  paint: (ctx: Ctx, w: number, h: number) => void;
}

export function berryLayers(): LayerArt[] {
  const L: Layer[] = [
    // 0: soft mountains far off in the golden haze
    {
      w: 2400,
      h: 600,
      baseY: 60,
      parallax: 0.015,
      scale: 0.6,
      paint(ctx, w, h) {
        const rng = makeRng(101);
        range(ctx, w, h, ridge(w, 260, 300, 4, 103, 0.7), hz(MOUNT, 0.5), rng);
        range(ctx, w, h, ridge(w, 150, 230, 5, 107, 0.9), hz(MOUNT, 0.32), rng);
      },
    },
    // 1: distant hills with tree lines and a far waterfall cliff
    {
      w: 2600,
      h: 480,
      baseY: 20,
      parallax: 0.045,
      scale: 0.65,
      paint(ctx, w, h) {
        const rng = makeRng(201);
        const f = ridge(w, 120, 110, 4, 203);
        for (const [cx, cw, ch, seed] of [
          [520, 260, 300, 1],
          [1750, 200, 230, 2],
        ] as [number, number, number, number][])
          wrap(w, cx, cw, (xx) => waterfallCliff(ctx, xx, h - f(xx) + 30, cw, ch, makeRng(210 + seed), 0.45));
        hills(ctx, w, h, f, hz(HILL, 0.45), rng, 40);
        // tree lines along the crests
        for (let i = 0; i < 60; i++) {
          const x = rng() * w;
          const seed = 230 + i;
          wrap(w, x, 30, (xx) => foliage(ctx, xx, h - f(xx) + 2, 10 + makeRng(seed)() * 9, makeRng(seed), hz(LEAF, 0.45), 0.5));
        }
        flowers(ctx, w, h, f, rng, 60, 0.45, 1.4);
      },
    },
    // 2: the meadow: rolling hills, lone oaks, windswept trees and a tall waterfall cliff
    {
      w: 2800,
      h: 560,
      baseY: -10,
      parallax: 0.11,
      scale: 0.75,
      paint(ctx, w, h) {
        const rng = makeRng(301);
        const f = ridge(w, 110, 120, 3, 303);
        wrap(w, 1900, 220, (xx) => waterfallCliff(ctx, xx, h - f(xx) + 30, 420, 440, makeRng(311), 0.18));
        // across the chasm from it a lower crag, and a rope bridge slung between the two
        wrap(w, 2330, 160, (xx) => waterfallCliff(ctx, xx, h - f(xx) + 30, 250, 380, makeRng(317), 0.18, false));
        const by0 = h - f(2100) + 30 - 400;
        const by1 = h - f(2220) + 30 - 350;
        wrap(w, 2160, 120, (xx) => ropeBridge(ctx, xx - 72, by0, xx + 72, by1, 0.18));
        hills(ctx, w, h, f, hz(HILL, 0.3), rng, 90);
        for (const [x, s, seed] of [
          [300, 0.55, 1],
          [420, 0.4, 2],
          [1000, 0.6, 3],
          [1320, 0.45, 4],
          [2650, 0.5, 5],
        ] as [number, number, number][])
          wrap(w, x, 200, (xx) => oak(ctx, xx, h - f(xx) + 8, s, makeRng(320 + seed), { leaf: hz(LEAF, 0.32), bark: hz(BARK, 0.32), moss: hzc(MOSS, 0.32), detail: 0.7 }));
        for (const x of [700, 1580])
          wrap(w, x, 120, (xx) => windTree(ctx, xx, h - f(xx) + 6, 0.8, makeRng(340 + x), hz(LEAF, 0.3), hz(BARK, 0.3)));
        flowers(ctx, w, h, f, rng, 140, 0.2, 2);
      },
    },
    // 3: the forest edge: big old oaks with berries and vines, and open glades between them
    {
      w: 3000,
      h: 760,
      baseY: -40,
      parallax: 0.22,
      scale: 0.8,
      paint(ctx, w, h) {
        const rng = makeRng(401);
        const f = ridge(w, 70, 50, 3, 403);
        hills(ctx, w, h, f, hz(HILL, 0.08), rng, 120);
        for (const [x, s, seed] of [
          [180, 1.25, 1],
          [520, 0.95, 2],
          [760, 1.4, 3],
          [1700, 1.1, 4],
          [2050, 1.35, 5],
          [2700, 0.9, 6],
        ] as [number, number, number][])
          wrap(w, x, 380 * s, (xx) => oak(ctx, xx, h - f(xx) + 10, s, makeRng(420 + seed), { leaf: hz(LEAF, 0.08), bark: hz(BARK, 0.08), moss: hzc(MOSS, 0.08), berries: seed % 2 === 1 }));
        flowers(ctx, w, h, f, rng, 120, 0.05, 2.6);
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

// ------------------------------------------------------------------ decor: the things that stand on the ground


/** A fern: arching fronds with leaflets, lit on top. */
function fern(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, P: Pal): void {
  const fronds = 6 + Math.floor(rng() * 4);
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI / 2 + (i / (fronds - 1) - 0.5) * 2.4 + (rng() - 0.5) * 0.2;
    const len = size * (0.7 + rng() * 0.4);
    const tipX = x + Math.cos(a) * len;
    const tipY = ground + Math.sin(a) * len * 0.8 + len * 0.25 * Math.abs(Math.cos(a));
    const mx = x + Math.cos(a) * len * 0.5;
    const my = ground + Math.sin(a) * len * 0.75;
    const lit = Math.cos(a) > -0.2;
    ctx.strokeStyle = P.dark;
    ctx.lineWidth = Math.max(1, size * 0.025);
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.quadraticCurveTo(mx, my, tipX, tipY);
    ctx.stroke();
    // leaflets along the frond, shrinking toward the tip
    for (let k = 1; k < 12; k++) {
      const u = k / 12;
      const px = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * mx + u * u * tipX;
      const py = (1 - u) * (1 - u) * ground + 2 * (1 - u) * u * my + u * u * tipY;
      const tx = 2 * (1 - u) * (mx - x) + 2 * u * (tipX - mx);
      const ty = 2 * (1 - u) * (my - ground) + 2 * u * (tipY - my);
      const ang = Math.atan2(ty, tx);
      const l = size * 0.16 * (1 - u * 0.75);
      for (const side of [-1, 1]) {
        ctx.fillStyle = side < 0 ? (lit ? P.lit : P.base) : P.base;
        ctx.beginPath();
        leaf(ctx, px, py, l, ang + side * 1.1);
        ctx.fill();
      }
    }
  }
}

/** A boulder of warm stone with a lit right face, cracks and a cap of moss. */
function boulder(ctx: Ctx, x: number, ground: number, bw: number, bh: number, rng: () => number): void {
  const p = new Path2D();
  const n = 9;
  p.moveTo(x - bw / 2, ground + 2);
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    const r = 0.85 + rng() * 0.2;
    p.lineTo(x + Math.cos(a) * bw * 0.5 * r, ground - Math.max(0, -Math.sin(a)) * bh * r);
  }
  p.lineTo(x + bw / 2, ground + 2);
  p.closePath();
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = ROCK.dark;
  ctx.fillRect(x - bw, ground - bh * 2, bw * 2, bh * 3);
  ctx.save();
  ctx.translate(bw * 0.12, 0);
  ctx.clip(p);
  ctx.translate(-bw * 0.12, 0);
  ctx.fillStyle = ROCK.lit;
  ctx.fillRect(x - bw, ground - bh * 2, bw * 2, bh * 3);
  ctx.translate(-bw * 0.2, bh * 0.05);
  ctx.fillStyle = ROCK.base;
  ctx.fill(p);
  ctx.restore();
  // cracks
  ctx.strokeStyle = shade(ROCK.dark, -0.1, 0.7);
  ctx.lineWidth = Math.max(1, bw * 0.015);
  for (let i = 0; i < 3; i++) {
    let cx = x + (rng() - 0.5) * bw * 0.6;
    let cy = ground - bh * (0.4 + rng() * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let k = 0; k < 4; k++) {
      cx += (rng() - 0.5) * bw * 0.12;
      cy += bh * 0.12;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  // moss over the top
  ctx.fillStyle = MOSS;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const mx = x + (rng() - 0.5) * bw * 0.8;
    const my = ground - bh * (0.85 + rng() * 0.2);
    ctx.moveTo(mx, my);
    ctx.ellipse(mx, my, bw * (0.05 + rng() * 0.08), bh * (0.06 + rng() * 0.08), 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = shade(MOSS, 0.3);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const mx = x + rng() * bw * 0.35;
    const my = ground - bh * (0.9 + rng() * 0.1);
    ctx.moveTo(mx, my);
    ctx.ellipse(mx, my, bw * 0.04, bh * 0.04, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

/** Meadow flowers: dandelion clocks, white daisies and pink blooms in tall grass. */
function meadowPatch(ctx: Ctx, x: number, ground: number, pw: number, rng: () => number): void {
  // tall grass
  for (let i = 0; i < 26; i++) {
    const gx = x + (rng() - 0.5) * pw;
    const gh = 14 + rng() * 22;
    ctx.strokeStyle = rng() < 0.5 ? LEAF.base : LEAF.lit;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx, ground);
    ctx.quadraticCurveTo(gx + 2, ground - gh * 0.6, gx + (rng() - 0.3) * 8, ground - gh);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const fx = x + (rng() - 0.5) * pw;
    const fh = 18 + rng() * 26;
    ctx.strokeStyle = LEAF.dark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx, ground);
    ctx.quadraticCurveTo(fx - 3, ground - fh * 0.5, fx, ground - fh);
    ctx.stroke();
    const kind = rng();
    if (kind < 0.3) {
      // a dandelion clock
      ctx.fillStyle = 'rgba(255,255,250,0.9)';
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        ctx.fillRect(fx + Math.cos(a) * 6, ground - fh + Math.sin(a) * 6, 1.6, 1.6);
      }
      ctx.beginPath();
      ctx.arc(fx, ground - fh, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const c = kind < 0.7 ? '#ffffff' : '#f8b4c4';
      ctx.fillStyle = c;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * 3.2, ground - fh + Math.sin(a) * 3.2, 2.6, 1.6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd040';
      ctx.beginPath();
      ctx.arc(fx, ground - fh, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A bush heavy with strawberries and blackberries. */
function berryBush(ctx: Ctx, x: number, ground: number, size: number, rng: () => number): void {
  foliage(ctx, x - size * 0.3, ground - size * 0.38, size * 0.45, rng, { ...LEAF, base: shade(LEAF.base, -0.1) }, 1);
  foliage(ctx, x + size * 0.25, ground - size * 0.32, size * 0.4, rng, LEAF, 1);
  foliage(ctx, x, ground - size * 0.55, size * 0.4, rng, LEAF, 1);
  for (let i = 0; i < 9; i++) {
    const bx = x + (rng() - 0.5) * size * 1.2;
    const by = ground - size * (0.2 + rng() * 0.55);
    const red = rng() < 0.6;
    const r = size * 0.045;
    ctx.fillStyle = red ? '#9a1a22' : '#3a1438';
    ctx.beginPath();
    ctx.ellipse(bx, by, r, r * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = red ? '#e83a3a' : '#7a3a7a';
    ctx.beginPath();
    ctx.ellipse(bx + r * 0.2, by - r * 0.2, r * 0.75, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,230,0.85)';
    ctx.fillRect(bx + r * 0.3, by - r * 0.5, r * 0.3, r * 0.3);
  }
}

export const BERRY_DECOR = ['oak', 'fern', 'berrybush', 'flowers', 'oak', 'boulder', 'fern', 'flowers'];

export function berryDecor(kind: string, seed: number): DecorArt | null {
  const rng = makeRng(seed);
  switch (kind) {
    case 'oak': {
      const s = 1.3 + rng() * 0.5;
      const w = 300 * s * 1.8;
      const h = 300 * s * 1.65;
      return { w, h, sway: true, canvas: paintWorld(w, h, (ctx) => oak(ctx, w / 2, h - 6, s, makeRng(seed + 1), { leaf: LEAF, bark: BARK, moss: MOSS, berries: rng() < 0.5, lean: (rng() - 0.5) * 0.2 }), 0.9) };
    }
    case 'fern': {
      const w = 220;
      const h = 130;
      return { w, h, sway: true, canvas: paintWorld(w, h, (ctx) => fern(ctx, w / 2, h - 2, 80 + rng() * 20, makeRng(seed + 2), LEAF)) };
    }
    case 'berrybush': {
      const w = 340;
      const h = 210;
      return { w, h, sway: true, canvas: paintWorld(w, h, (ctx) => berryBush(ctx, w / 2, h - 2, 140, makeRng(seed + 3))) };
    }
    case 'boulder': {
      const w = 200;
      const h = 120;
      return { w, h, canvas: paintWorld(w, h, (ctx) => boulder(ctx, w / 2, h - 2, 130 + rng() * 40, 70 + rng() * 30, makeRng(seed + 4))) };
    }
    case 'flowers': {
      const w = 200;
      const h = 70;
      return { w, h, sway: true, canvas: paintWorld(w, h, (ctx) => meadowPatch(ctx, w / 2, h - 2, 160, makeRng(seed + 5))) };
    }
  }
  return null;
}
