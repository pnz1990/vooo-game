// Painterly toolkit: the building blocks for the hand-painted look. No black outlines anywhere.
// Shapes are filled with lit gradients, broken up with tileable noise and brush dabs, lit from above
// with a soft rim of light, and sink into shadow toward their base. Everything here is deterministic
// (seeded) and everything that repeats horizontally wraps cleanly.
import { hash2, mix, shade, type Ctx } from '../paint';

// ------------------------------------------------------------------ tileable noise

const noiseCache = new Map<string, HTMLCanvasElement>();

function periodicNoise(x: number, y: number, period: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const m = (v: number) => ((v % period) + period) % period;
  const a = hash2(m(ix), m(iy), seed);
  const b = hash2(m(ix + 1), m(iy), seed);
  const c = hash2(m(ix), m(iy + 1), seed);
  const d = hash2(m(ix + 1), m(iy + 1), seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * A grayscale fractal-noise texture that tiles in both directions. `stretch` > 1 elongates the
 * grain horizontally (strata, bark, brush strokes).
 */
export function noiseTexture(size: number, cells: number, seed: number, octaves = 4, stretch = 1): HTMLCanvasElement {
  const key = `${size}:${cells}:${seed}:${octaves}:${stretch}`;
  const hit = noiseCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      let amp = 0.5;
      let total = 0;
      for (let o = 0; o < octaves; o++) {
        const f = cells * 2 ** o;
        const fy = Math.max(1, Math.round(f / stretch));
        v += amp * periodicNoise((x / size) * f, (y / size) * fy, fy === f ? f : f, seed + o * 31);
        total += amp;
        amp *= 0.5;
      }
      v /= total;
      const i = (y * size + x) * 4;
      const g = Math.max(0, Math.min(255, Math.round((v - 0.5) * 2.2 * 127 + 128)));
      img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  noiseCache.set(key, c);
  return c;
}

/**
 * Lay a noise texture over whatever is already painted inside the current clip.
 * `mode` 'overlay' keeps colours rich; 'multiply' only darkens; 'soft-light' is the gentlest.
 */
export function grain(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  tex: HTMLCanvasElement,
  alpha: number,
  mode: GlobalCompositeOperation = 'overlay',
  scale = 1,
): void {
  const pat = ctx.createPattern(tex, 'repeat');
  if (!pat) return;
  if (scale !== 1) pat.setTransform(new DOMMatrix().scale(scale, scale));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// ------------------------------------------------------------------ shapes

/** An organic closed blob: an ellipse whose radius wanders with noise. */
export function blobPath(cx: number, cy: number, rx: number, ry: number, rng: () => number, wobble = 0.18, n = 14): Path2D {
  const pts: [number, number][] = [];
  const ph = rng() * 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (rng() - 0.5) * 2 * wobble + Math.sin(a * 3 + ph) * wobble * 0.4;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smoothClosed(pts);
}

/** A smooth closed path through points (quadratic curves between midpoints). */
export function smoothClosed(pts: [number, number][]): Path2D {
  const p = new Path2D();
  const n = pts.length;
  const mid = (i: number): [number, number] => {
    const a = pts[i % n];
    const b = pts[(i + 1) % n];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const m0 = mid(n - 1);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(i);
    p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  p.closePath();
  return p;
}

/** A region under a skyline function, from x0 to x1, down to `bottom`. */
export function skylinePath(f: (x: number) => number, x0: number, x1: number, bottom: number, step = 4): Path2D {
  const p = new Path2D();
  p.moveTo(x0, bottom);
  for (let x = x0; x <= x1; x += step) p.lineTo(x, f(x));
  p.lineTo(x1, f(x1));
  p.lineTo(x1, bottom);
  p.closePath();
  return p;
}

// ------------------------------------------------------------------ light and shade

export interface PaintOpts {
  /** gradient top to bottom across the shape's bounds */
  top: string;
  bottom: string;
  /** bounds used for gradients and texture */
  y0: number;
  y1: number;
  x0?: number;
  x1?: number;
  tex?: HTMLCanvasElement;
  texAlpha?: number;
  texMode?: GlobalCompositeOperation;
  texScale?: number;
  /** soft light along the upper edges */
  rim?: string;
  rimWidth?: number;
  rimAlpha?: number;
}

/** Fill a shape with a lit, textured gradient, then catch light on its upper edges. */
export function paintShape(ctx: Ctx, path: Path2D, o: PaintOpts): void {
  const x0 = o.x0 ?? -4000;
  const x1 = o.x1 ?? 8000;
  const g = ctx.createLinearGradient(0, o.y0, 0, o.y1);
  g.addColorStop(0, o.top);
  g.addColorStop(1, o.bottom);
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = g;
  ctx.fillRect(x0, o.y0 - 2, x1 - x0, o.y1 - o.y0 + 4);
  if (o.tex) grain(ctx, x0, o.y0 - 2, x1 - x0, o.y1 - o.y0 + 4, o.tex, o.texAlpha ?? 0.4, o.texMode ?? 'overlay', o.texScale ?? 1);
  ctx.restore();
  if (o.rim) rimLight(ctx, path, o.rim, o.rimWidth ?? 4, o.rimAlpha ?? 0.7, x0, x1, o.y0, o.y1);
}

/**
 * Light catching the upper edges of a shape: the part of the shape that is not covered by the same
 * shape shifted down. Painted in a few passes of growing width so it fades softly inward.
 */
export function rimLight(ctx: Ctx, path: Path2D, color: string, width: number, alpha: number, x0 = -4000, x1 = 8000, y0 = -4000, y1 = 8000): void {
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = color;
  const passes = 4;
  for (let i = 1; i <= passes; i++) {
    const d = (width * i) / passes;
    const p = new Path2D();
    p.rect(x0, y0 - width * 2, x1 - x0, y1 - y0 + width * 4);
    p.addPath(path, new DOMMatrix().translate(0, d));
    ctx.globalAlpha = alpha / passes;
    ctx.fill(p, 'evenodd');
  }
  ctx.restore();
}

/** Darken a shape toward its base (ambient occlusion where it meets the ground). */
export function occlude(ctx: Ctx, path: Path2D, y0: number, y1: number, color: string, alpha: number): void {
  ctx.save();
  ctx.clip(path);
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, shade(color, 0, 0));
  g.addColorStop(1, shade(color, 0, alpha));
  ctx.fillStyle = g;
  ctx.fillRect(-4000, y0, 12000, y1 - y0);
  ctx.restore();
}

/** Soft elongated brush dabs inside the current clip: the painterly grain of leaves, moss and rock. */
export function dabs(
  ctx: Ctx,
  rng: () => number,
  n: number,
  area: { x: number; y: number; w: number; h: number },
  colors: string[],
  size: [number, number],
  angle = 0,
  spread = 0.6,
  alpha = 0.5,
): void {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = area.x + rng() * area.w;
    const y = area.y + rng() * area.h;
    const r = size[0] + rng() * (size[1] - size[0]);
    ctx.globalAlpha = alpha * (0.4 + rng() * 0.6);
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.38, angle + (rng() - 0.5) * spread, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A soft radial glow (additive feel without needing additive blending). */
export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, shade(color, 0, alpha));
  g.addColorStop(0.35, shade(color, 0, alpha * 0.45));
  g.addColorStop(1, shade(color, 0, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ------------------------------------------------------------------ vegetation and rock

export interface Pal {
  /** lit side, base, shadow */
  lit: string;
  base: string;
  dark: string;
  /** rim light colour */
  rim: string;
}

/** Mix every colour of a palette toward a haze colour: aerial perspective. */
export function hazed(p: Pal, haze: string, k: number): Pal {
  return { lit: mix(p.lit, haze, k), base: mix(p.base, haze, k), dark: mix(p.dark, haze, k), rim: mix(p.rim, haze, k * 0.6) };
}

/** A tree trunk with a root flare, a gentle bend and bark texture; returns the top point. */
export function trunk(
  ctx: Ctx,
  x: number,
  ground: number,
  height: number,
  width: number,
  rng: () => number,
  pal: Pal,
  tex?: HTMLCanvasElement,
): [number, number] {
  const lean = (rng() - 0.5) * width * 1.6;
  const topW = width * (0.45 + rng() * 0.2);
  const flare = width * (1.5 + rng() * 0.6);
  const p = new Path2D();
  const top = ground - height;
  p.moveTo(x - flare, ground + 4);
  p.bezierCurveTo(x - width * 0.6, ground - height * 0.05, x - width * 0.5, ground - height * 0.25, x - width / 2 + lean * 0.4, ground - height * 0.5);
  p.bezierCurveTo(x - topW / 2 + lean * 0.8, ground - height * 0.75, x - topW / 2 + lean, top + height * 0.1, x - topW / 2 + lean, top);
  p.lineTo(x + topW / 2 + lean, top);
  p.bezierCurveTo(x + topW / 2 + lean, top + height * 0.1, x + topW / 2 + lean * 0.8, ground - height * 0.75, x + width / 2 + lean * 0.4, ground - height * 0.5);
  p.bezierCurveTo(x + width * 0.5, ground - height * 0.25, x + width * 0.6, ground - height * 0.05, x + flare, ground + 4);
  p.closePath();
  // bark lit from the left and above, shadowed right
  ctx.save();
  ctx.clip(p);
  const g = ctx.createLinearGradient(x - flare, 0, x + flare, 0);
  g.addColorStop(0, pal.lit);
  g.addColorStop(0.45, pal.base);
  g.addColorStop(1, pal.dark);
  ctx.fillStyle = g;
  ctx.fillRect(x - flare - 4, top - 4, flare * 2 + Math.abs(lean) * 2 + 8, height + 12);
  if (tex) grain(ctx, x - flare - 4, top - 4, flare * 2 + Math.abs(lean) * 2 + 8, height + 12, tex, 0.45, 'overlay');
  // vertical bark furrows
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = pal.dark;
  for (let i = 0; i < 5; i++) {
    const fx = x + (rng() - 0.5) * width * 0.8;
    ctx.lineWidth = 0.8 + rng() * 1.6;
    ctx.beginPath();
    ctx.moveTo(fx, ground);
    ctx.bezierCurveTo(fx + lean * 0.3, ground - height * 0.4, fx + lean * 0.6, ground - height * 0.7, fx + lean, top);
    ctx.stroke();
  }
  ctx.restore();
  occlude(ctx, p, ground - height * 0.25, ground + 4, pal.dark, 0.6);
  return [x + lean, top];
}

/** A canopy: a cluster of leafy masses, each lit on top, darker underneath, with leaf-dab texture. */
export function canopy(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, rng: () => number, pal: Pal, density = 1): void {
  const n = Math.round((5 + rng() * 4) * density);
  const masses: { x: number; y: number; rx: number; ry: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    masses.push({ x: cx + Math.cos(a) * rx * 0.65 * d, y: cy + Math.sin(a) * ry * 0.55 * d, rx: rx * (0.35 + rng() * 0.25), ry: ry * (0.35 + rng() * 0.25) });
  }
  // back to front: lower masses are darker (shadowed by those above)
  masses.sort((a, b) => a.y - b.y).reverse();
  for (const m of masses) {
    const p = blobPath(m.x, m.y, m.rx, m.ry, rng, 0.22, 16);
    const shadowK = Math.max(0, Math.min(1, (m.y - (cy - ry * 0.5)) / ry));
    paintShape(ctx, p, {
      top: mix(pal.lit, pal.base, shadowK * 0.6),
      bottom: mix(pal.base, pal.dark, 0.4 + shadowK * 0.6),
      y0: m.y - m.ry,
      y1: m.y + m.ry,
      x0: m.x - m.rx - 4,
      x1: m.x + m.rx + 4,
      rim: pal.rim,
      rimWidth: Math.max(2, m.ry * 0.25),
      rimAlpha: 0.55 * (1 - shadowK * 0.7),
    });
    // a fringe of individual leaves breaking the silhouette, lit on the upper side
    const leaves = Math.round(m.rx * 0.5) + 8;
    for (let k = 0; k < leaves; k++) {
      const a = Math.PI + rng() * Math.PI + (rng() < 0.25 ? rng() * Math.PI : 0);
      const lx = m.x + Math.cos(a) * m.rx * (0.92 + rng() * 0.12);
      const ly = m.y + Math.sin(a) * m.ry * (0.92 + rng() * 0.12);
      const lr = Math.max(2, m.rx * (0.06 + rng() * 0.05));
      const up = Math.sin(a) < 0;
      ctx.fillStyle = up ? mix(pal.lit, pal.rim, rng() * 0.4) : mix(pal.base, pal.dark, 0.5);
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.45, a + Math.PI / 2 + (rng() - 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.clip(p);
    dabs(ctx, rng, Math.round(m.rx * m.ry * 0.03) + 6, { x: m.x - m.rx, y: m.y - m.ry, w: m.rx * 2, h: m.ry * 2 }, [pal.lit, pal.base, mix(pal.lit, pal.rim, 0.5)], [m.rx * 0.08, m.rx * 0.18], -0.4, 1.2, 0.3);
    ctx.restore();
  }
}

/** Hanging moss or vines: thin tapering strands with small leaves, swaying out of a line. */
export function hangingStrands(ctx: Ctx, x0: number, x1: number, y: number, rng: () => number, color: string, n: number, len: [number, number], leafy = true): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = x0 + rng() * (x1 - x0);
    const l = len[0] + rng() * (len[1] - len[0]);
    const sway = (rng() - 0.5) * l * 0.25;
    const segs = 8;
    let px = x;
    let py = y;
    for (let k = 1; k <= segs; k++) {
      const u = k / segs;
      const nx = x + Math.sin(u * 2.2 + i) * sway * u;
      const ny = y + l * u;
      ctx.globalAlpha = 0.9 - u * 0.35;
      ctx.lineWidth = Math.max(0.6, 2.4 * (1 - u) + 0.5);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      if (leafy && rng() < 0.7) {
        const side = rng() < 0.5 ? -1 : 1;
        ctx.beginPath();
        ctx.ellipse(nx + side * 2.5, ny, 3 * (1 - u * 0.5), 1.3, side * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      px = nx;
      py = ny;
    }
  }
  ctx.restore();
}

/** A fern: arching fronds with paired leaflets. */
export function fern(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, color: string, lit?: string): void {
  const n = 5 + Math.floor(rng() * 3);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    const len = size * (0.75 + rng() * 0.35) * (1 - Math.abs(t) * 0.35);
    const ang = -Math.PI / 2 + t * 2.2;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      const a = ang + t * u * 1.4;
      pts.push([x + Math.cos(a) * len * u, ground + Math.sin(a) * len * u + u * u * len * 0.35]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.8, size * 0.025);
    ctx.beginPath();
    pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
    for (let k = 2; k < pts.length; k++) {
      const [px, py] = pts[k];
      const r = size * 0.11 * (1 - k / pts.length) + size * 0.03;
      ctx.fillStyle = lit && k < 6 ? mix(color, lit, 0.5) : color;
      ctx.beginPath();
      ctx.ellipse(px - r * 0.7, py - r * 0.2, r, r * 0.32, -0.6, 0, Math.PI * 2);
      ctx.ellipse(px + r * 0.7, py - r * 0.2, r, r * 0.32, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A tuft of grass blades. */
export function grassTuft(ctx: Ctx, x: number, ground: number, h: number, rng: () => number, color: string, lit?: string): void {
  const n = 5 + Math.floor(rng() * 6);
  const fold = shade(color, -0.32);
  for (let i = 0; i < n; i++) {
    const bx = x + (rng() - 0.5) * h * 0.6;
    const bh = h * (0.5 + rng() * 0.6);
    const bend = (rng() - 0.5) * h * 0.6;
    const w = 0.8 + rng() * 1.4;
    const isLit = !!lit && rng() < 0.4;
    ctx.fillStyle = isLit ? lit! : color;
    ctx.beginPath();
    ctx.moveTo(bx - w, ground);
    ctx.quadraticCurveTo(bx + bend * 0.3, ground - bh * 0.6, bx + bend, ground - bh);
    ctx.quadraticCurveTo(bx + bend * 0.3 + w * 0.5, ground - bh * 0.6, bx + w, ground);
    ctx.closePath();
    ctx.fill();
    // the blade is folded along its midrib: the half turned from the light falls into shade
    ctx.globalAlpha = isLit ? 0.35 : 0.55;
    ctx.fillStyle = fold;
    ctx.beginPath();
    ctx.moveTo(bx + w * 0.1, ground);
    ctx.quadraticCurveTo(bx + bend * 0.3 + w * 0.3, ground - bh * 0.6, bx + bend, ground - bh);
    ctx.quadraticCurveTo(bx + bend * 0.3 + w * 0.5, ground - bh * 0.6, bx + w, ground);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** A cluster of small glowing mushrooms or bulbs. */
export function glowCaps(ctx: Ctx, x: number, ground: number, s: number, rng: () => number, stem: string, cap: string, glowColor: string): void {
  const n = 2 + Math.floor(rng() * 3);
  glow(ctx, x, ground - s * 0.6, s * 2.2, glowColor, 0.35);
  const caps: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) caps.push([x + (rng() - 0.5) * s * 1.6, s * (0.5 + rng() * 0.7), s * (0.25 + rng() * 0.2), (rng() - 0.5) * 0.5]);
  // the tallest at the back
  caps.sort((a, b) => b[1] - a[1]);
  for (const [mx, mh, mr, lean] of caps) {
    const tx = mx + lean * mr;
    const ty = ground - mh;
    // the stem: tapering from a swollen foot to the cap, lit on its left, shaded on its right
    const sw = mr * 0.22;
    const stalk = new Path2D();
    stalk.moveTo(mx - sw * 1.5, ground);
    stalk.quadraticCurveTo(mx - sw * 0.8, ground - mh * 0.5, tx - sw * 0.7, ty);
    stalk.lineTo(tx + sw * 0.7, ty);
    stalk.quadraticCurveTo(mx + sw * 0.8, ground - mh * 0.5, mx + sw * 1.5, ground);
    stalk.closePath();
    ctx.fillStyle = stem;
    ctx.fill(stalk);
    ctx.save();
    ctx.clip(stalk);
    ctx.fillStyle = shade(stem, -0.35, 0.8);
    ctx.fillRect(mx + sw * 0.1, ty, sw * 3, mh);
    ctx.restore();
    // the gills under the cap, glowing faintly
    ctx.fillStyle = shade(cap, -0.3);
    ctx.beginPath();
    ctx.ellipse(tx, ty, mr, mr * 0.22, lean * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(cap, 0.35, 0.7);
    ctx.lineWidth = Math.max(0.3, mr * 0.04);
    for (let g = -3; g <= 3; g++) {
      ctx.beginPath();
      ctx.moveTo(tx + g * mr * 0.12, ty + mr * 0.05);
      ctx.lineTo(tx + g * mr * 0.28, ty + mr * 0.17);
      ctx.stroke();
    }
    // the cap: a dome, darker on its right, lit across its crown, with pale spots
    const dome = new Path2D();
    dome.ellipse(tx, ty, mr, mr * 0.62, lean * 0.3, Math.PI, 0);
    dome.closePath();
    ctx.fillStyle = cap;
    ctx.fill(dome);
    ctx.save();
    ctx.clip(dome);
    ctx.fillStyle = shade(cap, -0.3, 0.7);
    ctx.beginPath();
    ctx.ellipse(tx + mr * 0.55, ty, mr * 0.7, mr * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(cap, 0.5, 0.85);
    ctx.beginPath();
    ctx.ellipse(tx - mr * 0.3, ty - mr * 0.42, mr * 0.45, mr * 0.16, -0.25, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.ellipse(tx + (k - 1) * mr * 0.45 + (rng() - 0.5) * mr * 0.2, ty - mr * (0.25 + rng() * 0.2), mr * 0.09, mr * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}


/** A distant waterfall: falling streaks with a soft mist plume at its base. */
export function waterfall(ctx: Ctx, x: number, top: number, bottom: number, w: number, rng: () => number, color: string, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, shade(color, 0, 0.35));
  g.addColorStop(0.2, shade(color, 0, 0.75));
  g.addColorStop(1, shade(color, 0, 0.9));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, top);
  ctx.lineTo(x + w / 2, top);
  ctx.lineTo(x + w * 0.62, bottom);
  ctx.lineTo(x - w * 0.62, bottom);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(color, 0.6, 0.5);
  for (let i = 0; i < Math.max(4, w / 3); i++) {
    const sx = x + (rng() - 0.5) * w;
    ctx.lineWidth = 0.6 + rng() * 1.6;
    ctx.globalAlpha = alpha * (0.2 + rng() * 0.5);
    ctx.beginPath();
    ctx.moveTo(sx, top + rng() * (bottom - top) * 0.3);
    ctx.lineTo(sx + (sx - x) * 0.25, bottom);
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  glow(ctx, x, bottom, w * 2.2, shade(color, 0.6), 0.7);
  ctx.restore();
}

/** Wrap a draw call so anything near the edges also appears on the far side (seamless tiling). */
export function wrap(w: number, x: number, r: number, draw: (x: number) => void): void {
  draw(x);
  if (x - r < 0) draw(x + w);
  if (x + r > w) draw(x - w);
}

// ------------------------------------------------------------------ rock forms

/** A jagged rock spire: an irregular polygon narrowing to a broken tip. */
export function spirePath(x: number, ground: number, h: number, w: number, rng: () => number): Path2D {
  const p = new Path2D();
  const lean = (rng() - 0.5) * w * 0.8;
  const steps = 6;
  p.moveTo(x - w, ground + 4);
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const half = w * (1 - u) * (0.75 + rng() * 0.5);
    p.lineTo(x - half + lean * u + (rng() - 0.5) * w * 0.15, ground - h * u);
  }
  for (let i = steps; i >= 1; i--) {
    const u = i / steps;
    const half = w * (1 - u) * (0.75 + rng() * 0.5);
    p.lineTo(x + half + lean * u + (rng() - 0.5) * w * 0.15, ground - h * u + (i === steps ? h * 0.06 : 0));
  }
  p.lineTo(x + w, ground + 4);
  p.closePath();
  return p;
}

/** A natural stone arch between two pillars. */
export function archPath(x: number, ground: number, span: number, h: number, thick: number, rng: () => number): Path2D {
  const p = new Path2D();
  const l = x - span / 2;
  const r = x + span / 2;
  const leg = thick * (0.9 + rng() * 0.4);
  p.moveTo(l - leg, ground + 4);
  p.bezierCurveTo(l - leg * 1.1, ground - h * 0.6, l - leg * 0.4, ground - h - thick, x, ground - h - thick * (0.9 + rng() * 0.3));
  p.bezierCurveTo(r + leg * 0.4, ground - h - thick, r + leg * 1.1, ground - h * 0.6, r + leg, ground + 4);
  p.lineTo(r, ground + 4);
  p.bezierCurveTo(r, ground - h * 0.5, r - span * 0.15, ground - h, x, ground - h);
  p.bezierCurveTo(l + span * 0.15, ground - h, l, ground - h * 0.5, l, ground + 4);
  p.closePath();
  return p;
}

/** A bare, twisted dead tree: branching strokes that taper. */
export function deadTree(ctx: Ctx, x: number, ground: number, h: number, rng: () => number, color: string): void {
  const branch = (bx: number, by: number, ang: number, len: number, w: number, depth: number) => {
    const ex = bx + Math.cos(ang) * len;
    const ey = by + Math.sin(ang) * len;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo((bx + ex) / 2 + (rng() - 0.5) * len * 0.3, (by + ey) / 2, ex, ey);
    ctx.stroke();
    if (depth <= 0 || w < 0.8) return;
    const n = 2 + (rng() < 0.3 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(ex, ey, ang + (rng() - 0.5) * 1.3, len * (0.55 + rng() * 0.2), w * 0.62, depth - 1);
  };
  branch(x, ground + 2, -Math.PI / 2 + (rng() - 0.5) * 0.3, h * 0.45, Math.max(2, h * 0.06), 4);
}

/** A glowing ember plant: thin dark stems ending in small burning buds. */
export function emberPlant(ctx: Ctx, x: number, ground: number, h: number, rng: () => number, stem: string, bud: string): void {
  const n = 3 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const sx = x + (rng() - 0.5) * h * 0.5;
    const sh = h * (0.5 + rng() * 0.5);
    const lean = (rng() - 0.5) * h * 0.5;
    ctx.strokeStyle = stem;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, ground);
    ctx.quadraticCurveTo(sx + lean * 0.3, ground - sh * 0.6, sx + lean, ground - sh);
    ctx.stroke();
    glow(ctx, sx + lean, ground - sh, 7, bud, 0.6);
    ctx.fillStyle = mix(bud, '#ffffff', 0.4);
    ctx.beginPath();
    ctx.arc(sx + lean, ground - sh, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Glowing cracks: a branching line of light (lava veins, magic seams). */
export function glowCrack(ctx: Ctx, x: number, y: number, len: number, ang: number, rng: () => number, color: string, width = 2): void {
  ctx.save();
  ctx.lineCap = 'round';
  let px = x;
  let py = y;
  const pts: [number, number][] = [[px, py]];
  for (let i = 0; i < 8; i++) {
    ang += (rng() - 0.5) * 0.9;
    px += Math.cos(ang) * (len / 8);
    py += Math.sin(ang) * (len / 8);
    pts.push([px, py]);
  }
  for (const [lw, a, c] of [[width * 5, 0.18, color], [width * 2.2, 0.45, color], [width * 0.8, 0.95, mix(color, '#ffffff', 0.6)]] as [number, number, string][]) {
    ctx.globalAlpha = a;
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    pts.forEach(([qx, qy], i) => (i ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy)));
    ctx.stroke();
  }
  ctx.restore();
}

/** A cluster of glowing crystal prisms growing from a point, each with a lit and a shaded facet. */
export function crystalCluster(ctx: Ctx, x: number, ground: number, size: number, rng: () => number, color: string, up = true): void {
  const n = 3 + Math.floor(rng() * 4);
  const dirY = up ? -1 : 1;
  glow(ctx, x, ground + dirY * size * 0.4, size * 1.3, color, 0.4);
  const prisms: { ang: number; len: number; w: number; ox: number }[] = [];
  for (let i = 0; i < n; i++) prisms.push({ ang: (rng() - 0.5) * 1.1, len: size * (0.45 + rng() * 0.6), w: size * (0.1 + rng() * 0.08), ox: (rng() - 0.5) * size * 0.3 });
  prisms.sort((a, b) => a.len - b.len);
  for (const pr of prisms) {
    const bx = x + pr.ox;
    const dx = Math.sin(pr.ang);
    const dy = Math.cos(pr.ang) * dirY;
    const nx = -dy;
    const ny = dx;
    const tipX = bx + dx * pr.len;
    const tipY = ground + dy * pr.len;
    const shX = bx + dx * pr.len * 0.78;
    const shY = ground + dy * pr.len * 0.78;
    // two facets split down the middle: the left one catches the light
    const lit = new Path2D();
    lit.moveTo(bx - nx * pr.w, ground - ny * pr.w);
    lit.lineTo(shX - nx * pr.w, shY - ny * pr.w);
    lit.lineTo(tipX, tipY);
    lit.lineTo(bx, ground);
    lit.closePath();
    const dark = new Path2D();
    dark.moveTo(bx + nx * pr.w, ground + ny * pr.w);
    dark.lineTo(shX + nx * pr.w, shY + ny * pr.w);
    dark.lineTo(tipX, tipY);
    dark.lineTo(bx, ground);
    dark.closePath();
    const g = ctx.createLinearGradient(bx, ground, tipX, tipY);
    g.addColorStop(0, mix(color, '#2a1a3a', 0.35));
    g.addColorStop(1, mix(color, '#ffffff', 0.55));
    ctx.fillStyle = g;
    ctx.fill(lit);
    ctx.fillStyle = mix(color, '#1a1030', 0.35);
    ctx.globalAlpha = 0.9;
    ctx.fill(dark);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = mix(color, '#ffffff', 0.75);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, ground);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }
}
