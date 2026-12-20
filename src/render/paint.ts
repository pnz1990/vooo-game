// Canvas 2D painting toolkit used to generate every texture in the game at load time.
// Textures are painted at a multiple of world units (PX) so they stay crisp on HiDPI screens.

export const PX = 4; // texture pixels per world unit for characters and props

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  // Generated art is painted once and uploaded as a texture. A CPU-backed canvas rasterises the
  // thousands of small paths right away instead of deferring them to the GPU at upload time,
  // which stalled the first frame of a level for seconds on slow or software GPUs.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { canvas, ctx };
}

/** Paint into a canvas sized in world units; the context is pre-scaled so you draw in world units. */
export function paintWorld(
  wUnits: number,
  hUnits: number,
  draw: (ctx: Ctx, w: number, h: number) => void,
  scale = PX,
): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(wUnits * scale, hUnits * scale);
  ctx.scale(scale, scale);
  draw(ctx, wUnits, hUnits);
  // remember the density, so a sprite made from this canvas without an explicit size keeps its world size
  (canvas as HTMLCanvasElement & { ppu?: number }).ppu = scale;
  return canvas;
}

export const OUTLINE = '#2a1a2e';

/** Parses '#rgb', '#rrggbb' and 'rgb()/rgba()' (what mix() and shade() return, so they compose). */
export function hexToRgb(hex: string): [number, number, number] {
  if (hex.startsWith('rgb')) {
    const v = hex.slice(hex.indexOf('(') + 1).split(',').map((x) => parseFloat(x));
    return [v[0], v[1], v[2]];
  }
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgb(r: number, g: number, b: number, a = 1): string {
  return a >= 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

/** Lighten (amt > 0) or darken (amt < 0) a hex color. */
export function shade(hex: string, amt: number, alpha = 1): string {
  const [r, g, b] = hexToRgb(hex);
  if (amt >= 0) return rgb(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt, alpha);
  const k = 1 + amt;
  return rgb(r * k, g * k, b * k, alpha);
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgb(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function linear(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

export function radial(
  ctx: Ctx,
  x: number,
  y: number,
  r0: number,
  r1: number,
  stops: [number, string][],
  fx = x,
  fy = y,
): CanvasGradient {
  const g = ctx.createRadialGradient(fx, fy, r0, x, y, r1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

/** Fill + outline the current path with a soft shadow ring for that polished cartoon look. */
/**
 * The default ink is drawn as a thin translucent warm line rather than a heavy black border:
 * shapes stay readable against the painted worlds without looking like a cartoon sticker.
 */
const SOFT_INK = 'rgba(52,30,34,0.5)';
const soft = (outline: string, width: number): [string, number] => (outline === OUTLINE ? [SOFT_INK, width * 0.7] : [outline, width]);

export function fillOutline(ctx: Ctx, fill: string | CanvasGradient, outline = OUTLINE, width = 1.6): void {
  ctx.save();
  [outline, width] = soft(outline, width);
  ctx.lineWidth = width;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeOutline(ctx: Ctx, outline = OUTLINE, width = 1.6): void {
  [outline, width] = soft(outline, width);
  ctx.lineWidth = width;
  ctx.strokeStyle = outline;
  ctx.stroke();
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r as number);
}

export function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
}

/** Smooth closed blob through points using quadratic midpoints. */
export function smoothPath(ctx: Ctx, pts: [number, number][], closed = true): void {
  ctx.beginPath();
  const n = pts.length;
  if (n < 3) return;
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) {
    const m0 = mid(pts[n - 1], pts[0]);
    ctx.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const m = mid(p, pts[(i + 1) % n]);
      ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const m = mid(pts[i], pts[i + 1]);
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}

/** Glossy highlight streak used on fruit and metal. */
export function gloss(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot: number, alpha = 0.55): void {
  ctx.save();
  ellipse(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = radial(ctx, x, y, 0, Math.max(rx, ry), [
    [0, `rgba(255,255,255,${alpha})`],
    [1, 'rgba(255,255,255,0)'],
  ]);
  ctx.fill();
  ctx.restore();
}

/** Clip to the current path and run `draw` (for inner shading). */
export function clipped(ctx: Ctx, path: () => void, draw: () => void): void {
  ctx.save();
  path();
  ctx.clip();
  draw();
  ctx.restore();
}

// ------------------------------------------------------------------ value noise

export function hash2(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise1(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash2(i, 0, seed) * (1 - u) + hash2(i + 1, 0, seed) * u;
}

export function fbm1(x: number, seed: number, octaves = 4): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let o = 0; o < octaves; o++) {
    v += amp * noise1(x * freq, seed + o * 17);
    amp *= 0.5;
    freq *= 2;
  }
  return v / (1 - 0.5 ** octaves);
}

export function noise2(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** Tileable-ish speckle noise overlay for organic surfaces. */
export function speckle(ctx: Ctx, w: number, h: number, count: number, rng: () => number, colors: string[], rMin: number, rMax: number): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    const r = rMin + (rMax - rMin) * rng();
    ellipse(ctx, rng() * w, rng() * h, r, r * (0.6 + rng() * 0.4), rng() * Math.PI);
    ctx.fill();
  }
}

/** Five pointed star path. */
export function starPath(ctx: Ctx, x: number, y: number, r: number, inner = 0.45, points = 5, rot = -Math.PI / 2): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = rot + (i * Math.PI) / points;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function heartPath(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.05, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x - s * 0.1, y + s * 0.75, x, y + s * 0.95);
  ctx.bezierCurveTo(x + s * 0.1, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 0.05, x, y, x, y + s * 0.35);
  ctx.closePath();
}
