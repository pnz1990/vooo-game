// Studio finish: one per-pixel pass laid over a painted sprite once its shapes are down. It does
// what a finishing artist does to a cut-out in the house style (painterly cel, light from the
// upper left):
// - ink: dark linework is recoloured into a deep tone of the colour it borders, so outlines read
//   as coloured ink, never black (the art bible's first rule);
// - rim: a crisp warm rim of light along the silhouette facing the light;
// - shade: a cool core shadow hugging the silhouette away from the light, which turns flat
//   shapes into forms;
// - bounce: a faint cool reflected light on the very edge of that shadow side;
// - grain: a gouache paper-and-brush texture, so flat fills are never vector-smooth;
// - ao: occlusion settling into the base of things that stand on the ground.
// All passes read the sprite's own alpha, so they follow any silhouette, and the whole finish is
// a single sweep over the pixels (a few ms for a large boss), done once at load.
import { hexToRgb, paintWorld, type Ctx } from '../paint';

export interface FinishOpts {
  /** texture pixels per world unit of the canvas; rimW, shadeW and grainScale are in world units */
  unit?: number;
  /** recolour dark linework toward the local colour (0 = keep, 1 = fully coloured ink) */
  ink?: number;
  /** luminance (0..1) under which a pixel counts as linework */
  inkDark?: number;
  /** rim light strength (0..1) */
  rim?: number;
  /** rim width (world units) */
  rimW?: number;
  rimColor?: string;
  /** the art runs on past the top of the canvas (hanging decor): no rim or shade along that cut edge */
  openTop?: boolean;
  /** cool core shadow strength (0..1) */
  shade?: number;
  /** core shadow width (world units) */
  shadeW?: number;
  shadeColor?: string;
  /** reflected light on the shadow-side edge (0..1) */
  bounce?: number;
  bounceColor?: string;
  /** gouache texture strength (0..1, ~0.06-0.14 reads as paint) */
  grain?: number;
  /** grain scale (world units: the brush size) */
  grainScale?: number;
  /** occlusion at the base (0..1) */
  ao?: number;
  /** where the occlusion starts, as a fraction of the height from the top */
  aoFrom?: number;
  /** light direction (unit vector pointing from the object toward the light, canvas space) */
  light?: [number, number];
  seed?: number;
}

const DEFAULTS: Required<Omit<FinishOpts, 'seed'>> = {
  unit: 4,
  openTop: false,
  ink: 0.85,
  inkDark: 0.2,
  rim: 0.45,
  rimW: 0.75,
  rimColor: '#fff1cf',
  shade: 0.3,
  shadeW: 2.5,
  shadeColor: '#3a3670',
  bounce: 0.18,
  bounceColor: '#9ec8ff',
  grain: 0.08,
  grainScale: 0.75,
  ao: 0,
  aoFrom: 0.6,
  light: [-0.6, -0.8],
};

// ---------------------------------------------------------------- a shared brush texture tile

const TILE = 256;
let grainTile: Float32Array | null = null;

function hash(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Periodic value noise on a TILE grid with cell size c. */
function vnoise(x: number, y: number, c: number, s: number): number {
  const n = TILE / c;
  const fx = x / c;
  const fy = y / c;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const ux = tx * tx * (3 - 2 * tx);
  const uy = ty * ty * (3 - 2 * ty);
  const x0 = ((ix % n) + n) % n;
  const y0 = ((iy % n) + n) % n;
  const x1 = (x0 + 1) % n;
  const y1 = (y0 + 1) % n;
  const a = hash(x0, y0, s);
  const b = hash(x1, y0, s);
  const c2 = hash(x0, y1, s);
  const d = hash(x1, y1, s);
  return a + (b - a) * ux + (c2 - a) * uy + (a - b - c2 + d) * ux * uy;
}

/**
 * Brush grain: short diagonal strokes (noise stretched along the brush direction) over a fine
 * paper tooth. Values centred on 0, roughly -1..1.
 */
function grainField(): Float32Array {
  if (grainTile) return grainTile;
  const g = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      // strokes run along a gentle diagonal: sample a coordinate frame squeezed across them
      const u = x * 0.8 + y * 0.6;
      const v = -x * 0.6 + y * 0.8;
      const su = ((u % TILE) + TILE) % TILE;
      const sv = ((v % TILE) + TILE) % TILE;
      const strokes = vnoise(su * 0.5, sv * 2, 8, 11) * 0.6 + vnoise(su * 0.5, sv * 2, 4, 12) * 0.4;
      const tooth = vnoise(x, y, 2, 13) * 0.5 + vnoise(x, y, 4, 14) * 0.5;
      const blot = vnoise(x, y, 32, 15);
      g[y * TILE + x] = (strokes - 0.5) * 1.3 + (tooth - 0.5) * 0.8 + (blot - 0.5) * 0.9;
    }
  }
  return (grainTile = g);
}

// ---------------------------------------------------------------- helpers

/** Separable box blur of a float field (in place), radius r, two passes ≈ a soft tent. */
function boxBlur(src: Float32Array, w: number, h: number, r: number, tmp: Float32Array): void {
  if (r < 1) return;
  const inv = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += src[row + Math.min(w - 1, Math.max(0, k))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc * inv;
        acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += tmp[Math.min(h - 1, Math.max(0, k)) * w + x];
      for (let y = 0; y < h; y++) {
        src[y * w + x] = acc * inv;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
  }
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Lay the studio finish over a painted canvas, in place. Returns the same canvas. */
export function finish(cv: HTMLCanvasElement, opts: FinishOpts = {}): HTMLCanvasElement {
  const o = { ...DEFAULTS, ...opts };
  const W = cv.width;
  const H = cv.height;
  if (W < 4 || H < 4) return cv;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const N = W * H;
  const A = new Float32Array(N);
  for (let i = 0; i < N; i++) A[i] = d[i * 4 + 3] / 255;

  // ---- local colour for the ink pass: a blur of every pixel that is not linework, computed on a
  // coarse grid (the ink only needs the colour of the neighbourhood, not its detail)
  const B = 3;
  const GW = Math.ceil(W / B);
  const GH = Math.ceil(H / B);
  let LR: Float32Array | null = null;
  let LG: Float32Array | null = null;
  let LB: Float32Array | null = null;
  let LW: Float32Array | null = null;
  if (o.ink > 0) {
    const M = GW * GH;
    LR = new Float32Array(M);
    LG = new Float32Array(M);
    LB = new Float32Array(M);
    LW = new Float32Array(M);
    let any = false;
    const lim = o.inkDark * 1.25 * 255;
    for (let y = 0; y < H; y++) {
      const gy = ((y / B) | 0) * GW;
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const a = A[i];
        if (a <= 0.02) continue;
        const p = i * 4;
        const L = 0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2];
        if (L < lim) {
          any = true;
          continue;
        }
        const j = gy + ((x / B) | 0);
        LR[j] += d[p] * a;
        LG[j] += d[p + 1] * a;
        LB[j] += d[p + 2] * a;
        LW[j] += a;
      }
    }
    if (any) {
      const tmp = new Float32Array(M);
      const r = Math.max(1, Math.round((Math.min(W, H) / 60 + 0.5 * o.unit) / B));
      boxBlur(LR, GW, GH, r, tmp);
      boxBlur(LG, GW, GH, r, tmp);
      boxBlur(LB, GW, GH, r, tmp);
      boxBlur(LW, GW, GH, r, tmp);
    } else LR = LG = LB = LW = null;
  }

  const [rr, rg, rb] = hexToRgb(o.rimColor);
  const [sr, sg, sb] = hexToRgb(o.shadeColor);
  const [br, bg, bb] = hexToRgb(o.bounceColor);
  const [lx, ly] = o.light;
  const g = o.grain > 0 ? grainField() : null;
  const gs = 1 / Math.max(0.5, (o.grainScale * o.unit) / 2);
  const seedX = ((o.seed ?? 0) * 37) % TILE;
  const aoTop = H * o.aoFrom;
  const rimW = Math.max(1, o.rimW * o.unit);
  const shW = Math.max(1, o.shadeW * o.unit);
  // integer sample offsets, resolved once
  const off = (k: number): [number, number] => [Math.round(lx * k), Math.round(ly * k)];
  const [rx1, ry1] = off(rimW * 0.5);
  const [rx2, ry2] = off(rimW);
  const [sx1, sy1] = off(-shW * 0.5);
  const [sx2, sy2] = off(-shW);
  const [bx1, by1] = off(-1.5);
  // alpha padded with a transparent border wide enough for every offset, so the neighbour lookups
  // below are plain array reads with precomputed index deltas (no bounds checks per pixel)
  const P = Math.max(Math.abs(rx2), Math.abs(ry2), Math.abs(sx2), Math.abs(sy2), Math.abs(bx1), Math.abs(by1), Math.abs(rx1), Math.abs(ry1), Math.abs(sx1), Math.abs(sy1)) + 1;
  const PW = W + 2 * P;
  const AP = new Float32Array(PW * (H + 2 * P));
  for (let y = 0; y < H; y++) AP.set(A.subarray(y * W, y * W + W), (y + P) * PW + P);
  if (o.openTop) for (let y = 0; y < P; y++) AP.set(A.subarray(0, W), y * PW + P);
  const dS1 = sy1 * PW + sx1;
  const dS2 = sy2 * PW + sx2;
  const dB1 = by1 * PW + bx1;
  const dR1 = ry1 * PW + rx1;
  const dR2 = ry2 * PW + rx2;
  const doShade = o.shade > 0;
  const doBounce = o.bounce > 0;
  const doRim = o.rim > 0;
  const inkDark = o.inkDark;
  const inkLo = inkDark * 0.45;
  // the ink weight curve per luminance, tabulated (256 steps)
  const inkCurve = new Float32Array(256);
  for (let k = 0; k < 256; k++) inkCurve[k] = o.ink * smooth(inkDark, inkLo, k / 255);
  const sR = sr / 255;
  const sG = sg / 255;
  const sB = sb / 255;

  for (let y = 0; y < H; y++) {
    const aoT = o.ao > 0 && y > aoTop ? o.ao * smooth(aoTop, H, y) : 0;
    const gy = g ? ((Math.floor(y * gs) % TILE) + TILE) % TILE : 0;
    const rowP = (y + P) * PW + P;
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const a = A[i];
      if (a <= 0.004) continue;
      const p = i * 4;
      const q = rowP + x;
      let r = d[p];
      let gg = d[p + 1];
      let b = d[p + 2];

      // ink: dark linework takes a deep tone of the colour around it
      if (LW) {
        const L = (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255;
        if (L < inkDark) {
          const j = ((y / B) | 0) * GW + ((x / B) | 0);
          const w = LW[j];
          if (w > 0.02) {
            const cr = LR![j] / w;
            const cg = LG![j] / w;
            const cb = LB![j] / w;
            const cl = (0.2126 * cr + 0.7152 * cg + 0.0722 * cb) / 255;
            // a deep, saturated version of the local colour, never lighter than the line allows
            const target = Math.min(cl * 0.4, Math.max(L * 1.5, 0.13));
            const k = cl > 0.01 ? target / cl : 0;
            // push the hue a little toward violet in shadow, as ink does in the house style
            const ir = cr * k * 0.92 + 10 * (1 - k);
            const ig = cg * k * 0.86 + 4 * (1 - k);
            const ib = cb * k * 0.92 + 22 * (1 - k);
            const t = inkCurve[(L * 255) | 0] * (w > 0.3 ? 1 : w / 0.3);
            r += (ir - r) * t;
            gg += (ig - gg) * t;
            b += (ib - b) * t;
          }
        }
      }

      // core shadow away from the light, and its reflected-light lip
      if (doShade) {
        const s = a * (1 - (AP[q + dS1] * 0.55 + AP[q + dS2] * 0.45));
        if (s > 0) {
          const t = s * o.shade;
          r *= 1 - t + t * sR;
          gg *= 1 - t + t * sG;
          b *= 1 - t + t * sB;
        }
      }
      if (doBounce) {
        const e = a * (1 - AP[q + dB1]);
        if (e > 0) {
          const t = e * o.bounce * 0.5;
          r += (br - r) * t;
          gg += (bg - gg) * t;
          b += (bb - b) * t;
        }
      }

      // rim light on the silhouette facing the light (screen blend)
      if (doRim) {
        const e = a * (1 - (AP[q + dR1] * 0.6 + AP[q + dR2] * 0.4));
        if (e > 0.01) {
          const t = Math.min(1, e * o.rim * 1.4);
          r = 255 - ((255 - r) * (255 - rr * t)) / 255;
          gg = 255 - ((255 - gg) * (255 - rg * t)) / 255;
          b = 255 - ((255 - b) * (255 - rb * t)) / 255;
        }
      }

      // occlusion settling into the base
      if (aoT > 0) {
        r *= 1 - aoT * 0.55;
        gg *= 1 - aoT * 0.6;
        b *= 1 - aoT * 0.45;
      }

      // gouache grain: shows most in the mid tones, least in highlights and deep ink
      if (g) {
        const gx = (((x * gs) | 0) + seedX) % TILE;
        const n = g[gy * TILE + gx] * o.grain;
        const L = (r + gg + b) / 765;
        const k = 1 + n * (0.35 + 2.4 * L * (1 - L));
        r *= k;
        gg *= k;
        b *= k;
      }

      d[p] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[p + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
      d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/** Texture pixels per world unit for sprites: above the densest screens (about 3.6 px per unit on a
 * retina laptop), so they stay crisp under linear filtering, squash and stretch. */
export const SPX = 6;

/** Texture pixels per world unit for bosses: they are drawn large, so the default density is plenty. */
export const BPX = 4;

/** Preset finishes per asset family (widths in world units), so families stay consistent. */
export const FINISH = {
  /** characters and creatures: coloured ink, rim, soft core shadow */
  creature: { ink: 0.85, rim: 0.5, rimW: 0.75, shade: 0.28, shadeW: 3, bounce: 0.16, grain: 0.07, grainScale: 0.6 } as FinishOpts,
  /** large bosses: wider bands to match their size */
  boss: { ink: 0.85, rim: 0.5, rimW: 1.2, shade: 0.3, shadeW: 6.5, bounce: 0.16, grain: 0.08, grainScale: 1 } as FinishOpts,
  /** small pickups and icons: crisp rim, little shadow */
  pickup: { ink: 0.8, rim: 0.55, rimW: 0.7, shade: 0.18, shadeW: 2, bounce: 0.12, grain: 0.04, grainScale: 0.5 } as FinishOpts,
  /** wood, stone and metal props standing in the world */
  prop: { ink: 0.85, rim: 0.42, rimW: 0.75, shade: 0.3, shadeW: 3.5, bounce: 0.12, grain: 0.1, grainScale: 0.75, ao: 0.28, aoFrom: 0.7 } as FinishOpts,
  /** plants and decor */
  decor: { ink: 0.9, rim: 0.4, rimW: 0.75, shade: 0.26, shadeW: 3.5, bounce: 0.1, grain: 0.09, grainScale: 0.75, ao: 0.22, aoFrom: 0.72 } as FinishOpts,
} as const;

/** Paint a sprite at `unit` px per world unit (SPX by default) and lay the family's finish over it. */
export function sprite(w: number, h: number, draw: (ctx: Ctx, w: number, h: number) => void, fin: FinishOpts, unit = SPX): HTMLCanvasElement {
  return finish(paintWorld(w, h, draw, unit), { ...fin, unit });
}


/**
 * The studio finish for a backdrop layer that tiles horizontally, baked once at load with canvas
 * compositing (no per-pixel script, and nothing added to the cost of a frame): a soft edge of light
 * along every silhouette's upper-left side, where it meets the sky, and a fine paper grain over the
 * paint. `ppu` is the layer's pixels per world unit. Everything wraps at the left and right edges.
 */
export function finishLayer(cv: HTMLCanvasElement, ppu: number, rimColor: string, rimAlpha: number, grainAmt = 0.06): HTMLCanvasElement {
  const W = cv.width;
  const H = cv.height;
  if (W < 16 || H < 16) return cv;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  if (rimAlpha > 0) {
    // (worked at half resolution: a quarter of the cost, and the edge comes out soft, as light does)
    const w = Math.ceil(W / 2);
    const h = Math.ceil(H / 2);
    const edge = document.createElement('canvas');
    edge.width = w;
    edge.height = h;
    const e = edge.getContext('2d', { willReadFrequently: true })!;
    e.drawImage(cv, 0, 0, w, h);
    e.globalCompositeOperation = 'source-in';
    e.fillStyle = rimColor;
    e.fillRect(0, 0, w, h);
    // the silhouette minus itself moved away from the light leaves a band on its lit side
    e.globalCompositeOperation = 'destination-out';
    const dx = Math.max(1, Math.round(ppu * 0.6));
    const dy = Math.max(1, Math.round(ppu * 0.8));
    e.drawImage(cv, dx, dy, w, h);
    e.drawImage(cv, dx - w, dy, w, h);
    ctx.save();
    ctx.globalAlpha = rimAlpha;
    ctx.globalCompositeOperation = 'source-atop';
    ctx.drawImage(edge, 0, 0, W, H);
    ctx.restore();
  }
  if (grainAmt > 0) {
    // light flecks in white and dark ones in deep violet, on a tile whose width divides the layer's
    // (so it repeats a whole number of times across it and the seam never shows), laid only over the
    // paint: the layer's alpha is untouched
    const GH = 96;
    let GW = W;
    for (let k = 2; W / k >= 160; k++) if (W % k === 0) GW = W / k;
    const g = document.createElement('canvas');
    g.width = GW;
    g.height = GH;
    const gc = g.getContext('2d', { willReadFrequently: true })!;
    const img = gc.createImageData(GW, GH);
    const d = img.data;
    const cell = Math.max(1, Math.round(ppu * 0.6));
    const cols = Math.ceil(GW / cell);
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        let hh = ((Math.floor(x / cell) % cols) * 374761393 + Math.floor(y / cell) * 668265263) | 0;
        hh = Math.imul(hh ^ (hh >>> 13), 1274126177);
        const v = ((hh ^ (hh >>> 16)) & 255) - 128;
        const p = (y * GW + x) * 4;
        d[p] = v > 0 ? 255 : 40;
        d[p + 1] = v > 0 ? 255 : 24;
        d[p + 2] = v > 0 ? 255 : 60;
        d[p + 3] = Math.abs(v) * 2;
      }
    }
    gc.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalAlpha = grainAmt;
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = ctx.createPattern(g, 'repeat')!;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  return cv;
}
