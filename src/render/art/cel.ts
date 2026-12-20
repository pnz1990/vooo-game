// Cel-shaded painting: the house style for characters, creatures and props. Shapes are flat
// colour in two or three tone bands with a crisp terminator between light and shadow (never an
// airbrushed gradient), a coloured ink line darker than the shape (never black), and a light
// painterly texture of small brush marks inside the forms. Light comes from the upper left.
import { mix, shade, type Ctx } from '../paint';

export interface Tones {
  /** lit face */
  light: string;
  /** body colour */
  mid: string;
  /** shadow side */
  dark: string;
  /** ink line */
  ink: string;
}

/** Three tones from one base colour: a warm light and a cool, slightly hue-shifted shadow. */
export function tones(base: string, opts: { warm?: string; cool?: string; ink?: string } = {}): Tones {
  return {
    light: mix(shade(base, 0.24), opts.warm ?? '#fff2cc', 0.2),
    mid: base,
    dark: mix(shade(base, -0.28), opts.cool ?? '#40387a', 0.26),
    ink: opts.ink ?? mix(shade(base, -0.6), '#22183a', 0.4),
  };
}

export interface CelOpts {
  /** depth of the shadow band, as a fraction of `size` */
  shadow?: number;
  /** depth of the lit band (0 for none) */
  light?: number;
  /** ink line width; 0 for none */
  line?: number;
  /** brush texture strength (0..1) */
  texture?: number;
  seed?: number;
}

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Fill a path cel-shaded around the centre (x, y) of a form about `size` across.
 * Shadow band: the shape minus a copy shifted toward the light. Lit band: the shape minus a copy
 * shifted away from it. Both terminators therefore follow the silhouette, like a toon shader.
 */
export function cel(ctx: Ctx, path: Path2D, x: number, y: number, size: number, t: Tones, o: CelOpts = {}): void {
  const sh = (o.shadow ?? 0.2) * size;
  const li = (o.light ?? 0.12) * size;
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = t.dark;
  ctx.fill(path);
  ctx.save();
  ctx.translate(-sh * 0.6, -sh * 0.8);
  ctx.fillStyle = t.mid;
  ctx.fill(path);
  ctx.restore();
  if (li > 0) {
    // the lit crescent is drawn on a layer, then laid inside the shape
    const c = document.createElement('canvas');
    c.width = ctx.canvas.width;
    c.height = ctx.canvas.height;
    const l = c.getContext('2d', { willReadFrequently: true })!;
    l.setTransform(ctx.getTransform());
    l.fillStyle = t.light;
    l.fill(path);
    l.globalCompositeOperation = 'destination-out';
    l.translate(li * 0.6, li * 0.8);
    l.fill(path);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(c, 0, 0);
    ctx.restore();
  }
  // brush texture: short strokes in the neighbouring tones
  const tex = o.texture ?? 0.5;
  if (tex > 0) {
    const r = rng(o.seed ?? Math.round(x * 13 + y * 7));
    const n = Math.round(14 + size * 0.9 * tex);
    for (let i = 0; i < n; i++) {
      const px = x + (r() - 0.5) * size * 1.3;
      const py = y + (r() - 0.5) * size * 1.3;
      const L = size * (0.035 + r() * 0.05);
      ctx.globalAlpha = (0.1 + r() * 0.12) * tex * 1.6;
      ctx.fillStyle = r() < 0.5 ? t.light : t.dark;
      ctx.beginPath();
      ctx.ellipse(px, py, L, L * 0.32, -0.7 + r() * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  const line = o.line ?? Math.max(0.8, size * 0.04);
  if (line > 0) {
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = line;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(path);
  }
}

/** A crisp specular highlight: a small flat shape, not a glow. */
export function glint(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = -0.6, color = 'rgba(255,255,255,0.92)'): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** An ink stroke along a path (for creases, veins, stitching). */
export function inkLine(ctx: Ctx, pts: [number, number][], color: string, width: number): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

export function ellipsePath(x: number, y: number, rx: number, ry: number, rot = 0): Path2D {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  return p;
}

/** A smooth closed blob through the points. */
export function blob(pts: [number, number][]): Path2D {
  const p = new Path2D();
  const n = pts.length;
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  p.closePath();
  return p;
}
