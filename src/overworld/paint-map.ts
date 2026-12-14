// Paints the overworld once at load: coastlines, beaches and cliffs, biome regions, a painterly
// texture of brush dabs, landmarks in a 3/4 view, and the trails between worlds. Animated parts
// (water, smoke, clouds, the rift, node markers, Vooo) are separate layers in overworld.ts.
import { fbm1, hash2, linear, makeCanvas, noise2, radial, smoothPath, starPath, ellipse, type Ctx } from '../render/paint';
import { makeRng } from '../sim/rng';
import { MAP_H, MAP_W, PATHS, WORLDS, pathPoint, type Biome } from './layout';

type Pt = [number, number];

/** Hand-placed coastlines (canvas coords), roughened with noise when painted. */
export const LANDS: { name: string; pts: Pt[]; seed: number }[] = [
  {
    name: 'berry',
    seed: 11,
    pts: [[330, 1330], [470, 1250], [640, 1270], [790, 1370], [820, 1520], [740, 1650], [560, 1700], [400, 1650], [300, 1520]],
  },
  {
    name: 'volcano',
    seed: 23,
    pts: [[230, 820], [290, 640], [440, 560], [620, 600], [700, 760], [680, 960], [560, 1080], [380, 1090], [250, 980]],
  },
  {
    // the great crescent: factory coast, jungle, candy cliffs, marshmallow peaks and the lagoon arm
    name: 'crescent',
    seed: 37,
    pts: [
      [1400, 470], [1560, 380], [1800, 330], [2050, 260], [2330, 220], [2620, 250], [2820, 380], [2890, 620], [2880, 900],
      [2870, 1180], [2800, 1450], [2650, 1640], [2420, 1760], [2160, 1800], [1900, 1790], [1660, 1760], [1560, 1680],
      [1640, 1560], [1860, 1500], [2080, 1460], [2240, 1340], [2330, 1160], [2330, 940], [2240, 760], [2060, 660],
      [1860, 680], [1660, 700], [1480, 640],
    ],
  },
  {
    name: 'rift',
    seed: 51,
    pts: [[1380, 990], [1480, 940], [1600, 970], [1650, 1060], [1600, 1150], [1490, 1180], [1390, 1140], [1350, 1060]],
  },
];

const REGIONS: { biome: Biome; x: number; y: number; r: number; colors: [string, string] }[] = [
  { biome: 'berry', x: 560, y: 1470, r: 330, colors: ['#94cc58', '#4e8a34'] },
  { biome: 'volcano', x: 470, y: 820, r: 330, colors: ['#8a5a4a', '#5a3434'] },
  { biome: 'factory', x: 1700, y: 520, r: 380, colors: ['#e3c766', '#a98a3a'] },
  { biome: 'jungle', x: 2450, y: 440, r: 420, colors: ['#8f62c9', '#4b2f86'] },
  { biome: 'candy', x: 2640, y: 1000, r: 380, colors: ['#ffb6e1', '#b98ff0'] },
  { biome: 'marshmallow', x: 2420, y: 1500, r: 360, colors: ['#f4f2ff', '#c8c6e8'] },
  { biome: 'bay', x: 1800, y: 1680, r: 280, colors: ['#f6e3a6', '#d9b868'] },
  { biome: 'rift', x: 1500, y: 1060, r: 190, colors: ['#ffe7a0', '#e2a84a'] },
];

/** Coastline polygon with an organic, noisy edge. */
export function coast(land: { pts: Pt[]; seed: number }, amp = 26): Pt[] {
  const out: Pt[] = [];
  const n = land.pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = land.pts[(i - 1 + n) % n];
    const p1 = land.pts[i];
    const p2 = land.pts[(i + 1) % n];
    const p3 = land.pts[(i + 2) % n];
    for (let k = 0; k < 10; k++) {
      const t = k / 10;
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      const x = cr(p0[0], p1[0], p2[0], p3[0]);
      const y = cr(p0[1], p1[1], p2[1], p3[1]);
      // push the point along the outward normal by a noise amount
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      const l = Math.hypot(dx, dy) || 1;
      const u = (i + t) * 0.9;
      const off = (fbm1(u, land.seed, 4) - 0.5) * 2 * amp;
      out.push([x + (dy / l) * off, y - (dx / l) * off]);
    }
  }
  return out;
}

function landPath(ctx: Ctx, pts: Pt[], dx = 0, dy = 0): void {
  smoothPath(
    ctx,
    pts.map(([x, y]) => [x + dx, y + dy] as Pt),
  );
}

/** Soft blobs of water depth for the ocean shader: white over land and shallows, black far out. */
export function paintShallows(scale = 0.25): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(MAP_W * scale, MAP_H * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  const outlines = LANDS.map((l) => coast(l));
  // wide soft halo, then a tighter one: two stacked falloffs read as shelf + reef
  for (const [w, a] of [[220, 0.08], [150, 0.1], [90, 0.16], [50, 0.24], [20, 0.4]] as [number, number][]) {
    ctx.strokeStyle = `rgba(255,255,255,${a})`;
    ctx.lineWidth = w;
    ctx.lineJoin = 'round';
    for (const o of outlines) {
      landPath(ctx, o);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#fff';
  for (const o of outlines) {
    landPath(ctx, o);
    ctx.fill();
  }
  // the lagoon atoll's shallow ring and the reef out to the deep
  for (const [x, y, r, a] of [[1760, 1640, 220, 0.35], [1420, 1720, 150, 0.22]] as [number, number, number, number][]) {
    ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Challenger Deep: punch a dark hole in the ocean
  ctx.fillStyle = radial(ctx, 1080, 1700, 0, 230, [[0, 'rgba(0,0,0,1)'], [0.6, 'rgba(0,0,0,0.85)'], [1, 'rgba(0,0,0,0)']]);
  ctx.fillRect(850, 1470, 460, 460);
  return canvas;
}

/** The land layer, transparent over water. `scale` texels per map unit. */
export function paintLand(scale = 0.75): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(MAP_W * scale, MAP_H * scale);
  ctx.scale(scale, scale);
  const rng = makeRng(1234);
  const outlines = LANDS.map((l) => coast(l));

  // ---- cliffs: the land seen at a 3/4 angle stands on a deep wall of earth and rock that
  // narrows as it falls away, like the roots of a floating island (the map mockup). Strata step
  // from warm sandstone under the turf down to cool violet stone at the foot; light comes from
  // the upper left, so the western faces are lit and the eastern ones in cool shadow.
  const STRATA = ['#3a3448', '#4a3e4c', '#5e4a48', '#76584a', '#8e6c50', '#a8845a', '#c09c68'];
  for (const o of outlines) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of o) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    // (a big island stands on a tall wall; a little sky islet on a short one)
    const depth = Math.max(46, Math.min(130, Math.min(maxX - minX, maxY - minY) * 0.3));
    const band = (f: number): Pt[] => {
      // f: 0 at the turf, 1 at the foot; lower bands pull in toward the middle and sink
      // (only a small island tapers to a root; a big or crescent-shaped one just falls straight away)
      const small = maxX - minX < 700;
      const sx = small ? 1 - 0.22 * f * f : 1 - 0.04 * f;
      // (and lean a little left as they sink: seen from the upper right, as in the map mockup, the
      // wall shows along the western shore as well as the southern one)
      return o.map(([x, y]) => [cx + (x - cx) * sx - depth * 0.4 * f, y + depth * f] as Pt);
    };
    const N = STRATA.length;
    for (let k = 0; k < N; k++) {
      const f = 1 - k / (N - 1);
      smoothPath(ctx, band(f));
      ctx.fillStyle = STRATA[k];
      ctx.fill();
      // light from the upper left: the western half of each stratum catches it, the eastern sinks
      ctx.save();
      ctx.clip();
      ctx.fillStyle = linear(ctx, minX, 0, maxX, 0, [[0, 'rgba(255,236,190,0.22)'], [0.45, 'rgba(255,236,190,0)'], [0.6, 'rgba(40,30,70,0)'], [1, 'rgba(40,30,70,0.3)']]);
      ctx.fillRect(minX - 40, minY - 40, maxX - minX + 80, maxY - minY + depth * 2);
      ctx.restore();
    }
    // facets: near-vertical cracks down the wall, a lit edge beside each dark seam
    const foot = band(1);
    ctx.lineCap = 'round';
    for (let i = 0; i < o.length; i += 3) {
      const [x, y] = o[i];
      if (y < cy) continue; // the wall only shows under the southern shore
      const [bx, by] = foot[i];
      const t0 = 0.12 + rng() * 0.2;
      const t1 = 0.55 + rng() * 0.4;
      const ax = x + (bx - x) * t0, ay = y + (by - y) * t0;
      const ex = x + (bx - x) * t1 + (rng() - 0.5) * 10, ey = y + (by - y) * t1;
      ctx.strokeStyle = 'rgba(40,28,44,0.45)';
      ctx.lineWidth = 1.6 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo((ax + ex) / 2 + (rng() - 0.5) * 8, (ay + ey) / 2);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = x < cx ? 'rgba(255,230,180,0.3)' : 'rgba(255,230,180,0.12)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ax - 2.5, ay + 2);
      ctx.lineTo(ex - 2.5, ey);
      ctx.stroke();
    }
    // a band of shade just under the turf, where the overhanging grass hides the light
    landPath(ctx, o, 0, 10);
    ctx.strokeStyle = 'rgba(50,34,40,0.35)';
    ctx.lineWidth = 10;
    ctx.stroke();
    // hanging roots from the foot of the wall
    for (let i = 0; i < o.length; i += 6) {
      const [, y] = o[i];
      if (y < cy + (maxY - cy) * 0.2) continue;
      const [x0, y0] = foot[i];
      const len = 18 + rng() * depth * 0.4;
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(92,66,48,0.85)' : 'rgba(70,90,50,0.7)';
      ctx.lineWidth = 1.6 + rng() * 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0 - 6);
      ctx.quadraticCurveTo(x0 + (rng() - 0.5) * 16, y0 + len * 0.5, x0 + (rng() - 0.5) * 14, y0 + len);
      ctx.stroke();
    }
  }
  // ---- beach ring
  for (const o of outlines) {
    landPath(ctx, o);
    ctx.lineWidth = 30;
    ctx.strokeStyle = '#f2dc9a';
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#fff1c4';
    ctx.stroke();
  }
  // ---- land base and biome regions, clipped to the coast
  ctx.save();
  ctx.beginPath();
  for (const o of outlines) {
    const p = new Path2D();
    const pts = o;
    const n = pts.length;
    const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(pts[n - 1], pts[0]);
    p.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const m = mid(pts[i], pts[(i + 1) % n]);
      p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    p.closePath();
    ctx.save();
    ctx.clip(p);
    ctx.fillStyle = linear(ctx, 0, 0, 0, MAP_H, [[0, '#8ec85a'], [1, '#5e9e44']]);
    ctx.fillRect(0, 0, MAP_W, MAP_H);
    for (const r of REGIONS) {
      ctx.fillStyle = radial(ctx, r.x, r.y, r.r * 0.1, r.r, [[0, r.colors[0]], [0.55, r.colors[0]], [1, hexA(r.colors[0], 0)]]);
      ctx.fillRect(r.x - r.r, r.y - r.r, r.r * 2, r.r * 2);
    }
    // painterly dabs: thousands of short soft strokes in nearby hues
    dabs(ctx, rng, 9000);
    // inner shading toward the coast (lighter in the middle of the land)
    ctx.lineWidth = 60;
    ctx.strokeStyle = 'rgba(20,40,60,0.16)';
    ctx.stroke(p);
    ctx.lineWidth = 26;
    ctx.strokeStyle = 'rgba(255,250,220,0.2)';
    ctx.stroke(p);
    ctx.restore();
  }
  ctx.restore();

  // ---- trails between worlds (under the landmarks)
  paintTrails(ctx);

  // ---- landmarks and scatter, painted back to front (by y) so they overlap correctly
  const items: { y: number; draw: () => void }[] = [];
  const add = (y: number, draw: () => void) => items.push({ y, draw });
  scatter(ctx, rng, add);
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  return canvas;
}

function hexA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function dabs(ctx: Ctx, rng: () => number, n: number): void {
  // broad patches first: sunlit meadow and cooler hollows, so the ground is never one flat green
  for (let i = 0; i < n / 12; i++) {
    const x = rng() * MAP_W;
    const y = rng() * MAP_H;
    const v = noise2(x / 260, y / 260, 3);
    ctx.fillStyle = v > 0.55 ? `rgba(230,240,150,${0.07 + rng() * 0.08})` : v < 0.4 ? `rgba(30,80,50,${0.06 + rng() * 0.07})` : `rgba(160,200,90,${0.05 + rng() * 0.05})`;
    ellipse(ctx, x, y, 30 + rng() * 60, 18 + rng() * 30, rng() * 3);
    ctx.fill();
  }
  // grass strokes: short upright ticks in light and dark greens
  ctx.lineCap = 'round';
  for (let i = 0; i < n * 0.8; i++) {
    const x = rng() * MAP_W;
    const y = rng() * MAP_H;
    ctx.strokeStyle = rng() < 0.5 ? `rgba(220,240,150,${0.18 + rng() * 0.2})` : `rgba(40,90,50,${0.16 + rng() * 0.18})`;
    ctx.lineWidth = 1.2 + rng();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 3, y - 4 - rng() * 4);
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) {
    const x = rng() * MAP_W;
    const y = rng() * MAP_H;
    const v = noise2(x / 140, y / 140, 7);
    const light = v > 0.5;
    ctx.fillStyle = light ? `rgba(255,255,230,${0.04 + rng() * 0.07})` : `rgba(10,40,50,${0.04 + rng() * 0.06})`;
    ellipse(ctx, x, y, 6 + rng() * 16, 2 + rng() * 4, -0.4 + rng() * 0.3);
    ctx.fill();
  }
}

// ------------------------------------------------------------------ trails

function paintTrails(ctx: Ctx): void {
  PATHS.forEach((pts, i) => {
    const over = i === 0 || i === 1 || i === 2 || i === 7 || i === 8; // stretches that cross water or sky
    const steps = 90;
    for (let k = 0; k <= steps; k++) {
      const [x, y] = pathPoint(pts, k / steps);
      if (i === 1 || i === 2) continue; // the sky route is drawn as floating cloud steps (overworld.ts)
      if (over && isWater(x, y)) {
        if (i === 0) plank(ctx, pts, k / steps, x, y);
        else if (k % 3 === 0) stone(ctx, x, y, i === 8);
        continue;
      }
      if (k % 2 === 0) {
        ellipse(ctx, x, y + 2, 7, 4.5);
        ctx.fillStyle = 'rgba(60,40,30,0.35)';
        ctx.fill();
        ellipse(ctx, x, y, 6.5, 4);
        ctx.fillStyle = '#f4e2b0';
        ctx.fill();
      }
    }
  });
}

/** Land mask at 1/4 scale, read once; answers "is this point over open water". */
let waterMask: { data: Uint8ClampedArray; w: number; h: number } | null = null;

export function isWater(x: number, y: number): boolean {
  if (!waterMask) {
    const m = makeCanvas(MAP_W / 4, MAP_H / 4);
    m.ctx.scale(0.25, 0.25);
    m.ctx.fillStyle = '#fff';
    for (const l of LANDS) {
      landPath(m.ctx, coast(l));
      m.ctx.fill();
    }
    waterMask = { data: m.ctx.getImageData(0, 0, m.canvas.width, m.canvas.height).data, w: m.canvas.width, h: m.canvas.height };
  }
  const ix = Math.floor(x / 4);
  const iy = Math.floor(y / 4);
  if (ix < 0 || iy < 0 || ix >= waterMask.w || iy >= waterMask.h) return true;
  return waterMask.data[(iy * waterMask.w + ix) * 4] < 128;
}

function plank(ctx: Ctx, pts: Pt[], u: number, x: number, y: number): void {
  const [x2, y2] = pathPoint(pts, Math.min(1, u + 0.01));
  const a = Math.atan2(y2 - y, x2 - x);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a + Math.PI / 2);
  ctx.fillStyle = 'rgba(20,30,50,0.35)';
  ctx.fillRect(-15, 4, 30, 6);
  ctx.fillStyle = '#b57c46';
  ctx.fillRect(-15, -3, 30, 6);
  ctx.fillStyle = '#d9a066';
  ctx.fillRect(-15, -3, 30, 2);
  // rope rails
  ctx.fillStyle = '#e8d6a8';
  ctx.fillRect(-17, -4, 3, 8);
  ctx.fillRect(14, -4, 3, 8);
  ctx.restore();
}

function stone(ctx: Ctx, x: number, y: number, glow: boolean): void {
  ellipse(ctx, x, y + 4, 12, 6);
  ctx.fillStyle = 'rgba(10,20,40,0.4)';
  ctx.fill();
  ellipse(ctx, x, y, 11, 7);
  ctx.fillStyle = glow ? radial(ctx, x - 3, y - 2, 1, 12, [[0, '#fff7d0'], [1, '#e0a84a']]) : radial(ctx, x - 3, y - 2, 1, 12, [[0, '#d8dce8'], [1, '#7c8098']]);
  ctx.fill();
}

// ------------------------------------------------------------------ landmarks and scatter

type Add = (y: number, draw: () => void) => void;

function near(x: number, y: number, b: Biome, r: number): boolean {
  const reg = REGIONS.find((q) => q.biome === b)!;
  return Math.hypot(x - reg.x, y - reg.y) < r;
}

function onTrail(x: number, y: number, pad = 34): boolean {
  for (const pts of PATHS) {
    for (let k = 0; k <= 40; k++) {
      const [px, py] = pathPoint(pts, k / 40);
      if (Math.abs(px - x) < pad && Math.abs(py - y) < pad) return true;
    }
  }
  for (const w of WORLDS) if (Math.hypot(w.x - x, w.y - y) < 70) return true;
  return false;
}

function scatter(ctx: Ctx, rng: () => number, add: Add): void {
  // land scatter by biome: sample candidate spots on land and decorate them
  for (let i = 0; i < 2600; i++) {
    const x = 120 + rng() * (MAP_W - 240);
    const y = 120 + rng() * (MAP_H - 240);
    if (isWater(x, y) || isWater(x, y + 30) || onTrail(x, y)) continue;
    const s = 0.75 + rng() * 0.5;
    const r = rng();
    if (near(x, y, 'berry', 300)) add(y, () => (r < 0.18 ? giantFlower(ctx, x, y, s, rng()) : r < 0.75 ? roundTree(ctx, x, y, s, '#8ed058', '#2e6e36', r < 0.45) : bush(ctx, x, y, s)));
    else if (near(x, y, 'volcano', 330)) add(y, () => (r < 0.45 ? crystal(ctx, x, y, s * 0.9, '#ff7a3a', '#c2264a') : r < 0.8 ? rock(ctx, x, y, s) : deadTree(ctx, x, y, s)));
    else if (near(x, y, 'factory', 360)) add(y, () => (r < 0.5 ? building(ctx, x, y, s, rng) : r < 0.75 ? roundTree(ctx, x, y, s * 0.8, '#b9d65a', '#6f9a2e', false) : crate(ctx, x, y, s)));
    else if (near(x, y, 'jungle', 420)) add(y, () => (r < 0.82 ? jungleTree(ctx, x, y, s, rng) : grapeBunch(ctx, x, y, s)));
    else if (near(x, y, 'candy', 380)) add(y, () => (r < 0.45 ? crystal(ctx, x, y, s, '#ffd1f0', '#a77ae8') : r < 0.8 ? candyTree(ctx, x, y, s) : lolli(ctx, x, y, s)));
    else if (near(x, y, 'marshmallow', 360)) add(y, () => (r < 0.6 ? peak(ctx, x, y, s * (0.8 + rng() * 0.8)) : puffTree(ctx, x, y, s)));
    else if (near(x, y, 'bay', 300)) add(y, () => (r < 0.55 ? palm(ctx, x, y, s, rng()) : shell(ctx, x, y, s)));
    else if (near(x, y, 'rift', 190)) add(y, () => (r < 0.5 ? goldGrass(ctx, x, y, s) : null));
    else if (r < 0.5) add(y, () => roundTree(ctx, x, y, s * 0.85, '#94d05a', '#336e38', false));
  }
  // signature landmarks (bigger, drawn at fixed spots)
  add(800, () => volcanoCone(ctx, 450, 800));
  add(1380, () => waterfallCliff(ctx, 690, 1395));
  add(500, () => factoryBlock(ctx, 1700, 500));
  add(1520, () => bigMarshmallowPeaks(ctx, 2380, 1520));
  add(1020, () => caveMouth(ctx, 2640, 1020));
  add(1090, () => riftRing(ctx, 1500, 1090));
}

// -- painters (3/4 view: base at (x, y), height grows up the screen)

function shadowAt(ctx: Ctx, x: number, y: number, rx: number): void {
  ellipse(ctx, x, y, rx, rx * 0.38);
  ctx.fillStyle = 'rgba(10,30,40,0.28)';
  ctx.fill();
}

/**
 * A ball of foliage in flat cel tone steps, as in the art bible: the whole ball in its shade tone,
 * the body tone shifted toward the light (upper left), a lit cap, then a scallop of leaf clumps
 * along the lit edge and a warm rim. No gradients.
 */
function celBall(ctx: Ctx, x: number, y: number, r: number, [lit, mid, dark]: [string, string, string], leafy = true): void {
  ellipse(ctx, x, y, r, r * 0.95);
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.save();
  ellipse(ctx, x, y, r, r * 0.95);
  ctx.clip();
  ellipse(ctx, x - r * 0.16, y - r * 0.18, r * 0.9, r * 0.82);
  ctx.fillStyle = mid;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.5, r * 0.4, -0.4);
  ctx.fillStyle = lit;
  ctx.fill();
  ctx.restore();
  if (leafy) {
    // leaf clumps breaking the silhouette on the lit side
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (1.05 + k * 0.16);
      ellipse(ctx, x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.82, r * 0.24, r * 0.2);
      ctx.fillStyle = k % 2 ? mid : lit;
      ctx.fill();
    }
    // a few darker clumps in the shade
    for (let k = 0; k < 3; k++) {
      const a = Math.PI * (0.15 + k * 0.25);
      ellipse(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.6, r * 0.2, r * 0.16);
      ctx.fillStyle = mid;
      ctx.fill();
    }
  }
}

function roundTree(ctx: Ctx, x: number, y: number, s: number, light: string, dark: string, berries: boolean): void {
  shadowAt(ctx, x + 5 * s, y, 17 * s);
  // trunk: lit left half, shaded right
  ctx.fillStyle = '#5a3a24';
  ctx.fillRect(x - 3 * s, y - 17 * s, 6 * s, 17 * s);
  ctx.fillStyle = '#8a5e3a';
  ctx.fillRect(x - 3 * s, y - 17 * s, 3 * s, 17 * s);
  const mid = mixHex(light, dark, 0.45);
  const lit = mixHex(light, '#f4ffb0', 0.35);
  for (const [dx, dy, r] of [[-8, -22, 10.5], [8, -23, 11], [0, -33, 13]] as Pt3[]) celBall(ctx, x + dx * s, y + dy * s, r * s, [lit, mid, dark]);
  if (berries) {
    for (const [dx, dy] of [[-7, -26], [5, -31], [9, -20], [-2, -38], [-10, -18]] as Pt[]) {
      ellipse(ctx, x + dx * s, y + dy * s, 2.3 * s, 2.3 * s);
      ctx.fillStyle = '#e8283e';
      ctx.fill();
      ellipse(ctx, x + (dx - 0.7) * s, y + (dy - 0.8) * s, 0.8 * s, 0.8 * s);
      ctx.fillStyle = '#ffd0d0';
      ctx.fill();
    }
  }
}
type Pt3 = [number, number, number];

function bush(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x, y, 12 * s);
  for (const [dx, dy, r] of [[-6, -6, 7], [6, -6, 7], [0, -10, 8]] as Pt3[]) celBall(ctx, x + dx * s, y + dy * s, r * s, ['#b8e070', '#6eaa48', '#3a7a3a'], false);
}

function giantFlower(ctx: Ctx, x: number, y: number, s: number, hue: number): void {
  const petal = hue < 0.33 ? ['#ff9ad0', '#e04a90'] : hue < 0.66 ? ['#ffd860', '#e8901e'] : ['#bca8ff', '#7656d6'];
  shadowAt(ctx, x + 3, y, 12 * s);
  ctx.strokeStyle = '#3e8a3a';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 6 * s, y - 16 * s, x, y - 30 * s);
  ctx.stroke();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    // petals facing the light take the light tone, the rest the shade tone
    ellipse(ctx, x + Math.cos(a) * 8 * s, y - 32 * s + Math.sin(a) * 5 * s, 7 * s, 4.5 * s, a);
    ctx.fillStyle = Math.cos(a - Math.PI * 1.25) > 0 ? petal[0] : petal[1];
    ctx.fill();
  }
  ellipse(ctx, x, y - 32 * s, 4 * s, 3.2 * s);
  ctx.fillStyle = '#ffe37a';
  ctx.fill();
}

function mixHex(a: string, b: string, t: number): string {
  const p = (h: string) => parseInt(h.slice(1), 16);
  const A = p(a);
  const B = p(b);
  const c = (sh: number) => Math.round(((A >> sh) & 255) * (1 - t) + ((B >> sh) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function crystal(ctx: Ctx, x: number, y: number, s: number, light: string, dark: string): void {
  shadowAt(ctx, x, y, 11 * s);
  for (const [dx, h, w, lean] of [[-6, 22, 6, -0.25], [4, 30, 7, 0.1], [10, 16, 5, 0.35]] as [number, number, number, number][]) {
    ctx.save();
    ctx.translate(x + dx * s, y);
    ctx.rotate(lean);
    ctx.beginPath();
    ctx.moveTo(-w * s, 0);
    ctx.lineTo(-w * s, -h * s * 0.7);
    ctx.lineTo(0, -h * s);
    ctx.lineTo(w * s, -h * s * 0.7);
    ctx.lineTo(w * s, 0);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, -w * s, 0, w * s, 0, [[0, light], [0.5, light], [0.51, dark], [1, dark]]);
    ctx.fill();
    ctx.restore();
  }
}

function rock(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x, y, 12 * s);
  celBall(ctx, x, y - 6 * s, 11 * s, ['#d8ccb8', '#9a8a80', '#5e5262'], false);
}

function deadTree(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x, y, 8 * s);
  ctx.strokeStyle = '#3a2430';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 24 * s);
  ctx.moveTo(x, y - 14 * s);
  ctx.lineTo(x - 8 * s, y - 22 * s);
  ctx.moveTo(x, y - 18 * s);
  ctx.lineTo(x + 7 * s, y - 27 * s);
  ctx.stroke();
}

/** Brick, plank or stone texture inside the current clip: short irregular strokes in nearby tones. */
function masonry(ctx: Ctx, x0: number, y0: number, w: number, h: number, rng: () => number, light: string, dark: string, course = 5): void {
  for (let y = y0; y < y0 + h; y += course) {
    const off = rng() * course * 2;
    for (let x = x0 - off; x < x0 + w; x += course * (1.6 + rng())) {
      ctx.fillStyle = rng() < 0.5 ? hexA(light, 0.18 + rng() * 0.2) : hexA(dark, 0.15 + rng() * 0.2);
      ctx.fillRect(x, y + 0.6, course * (1.3 + rng() * 0.8), course - 1.2);
    }
  }
}

/** A brass-works cottage in 3/4 view: lit and shaded walls with brickwork, a tiled roof with a ridge, a glowing window and a chimney. */
function building(ctx: Ctx, x: number, y: number, s: number, rng: () => number): void {
  const w = (16 + rng() * 10) * s;
  const d = w * 0.45; // depth of the shaded side wall
  const h = (14 + rng() * 14) * s;
  shadowAt(ctx, x + d * 0.6, y + 2, w * 0.9);
  const fx = x - w / 2;
  // shaded side wall (receding up and right)
  ctx.beginPath();
  ctx.moveTo(fx + w, y);
  ctx.lineTo(fx + w + d, y - d * 0.5);
  ctx.lineTo(fx + w + d, y - h - d * 0.5);
  ctx.lineTo(fx + w, y - h);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, y - h, 0, y, [[0, '#8e6a3e'], [1, '#5a3e28']]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  masonry(ctx, fx + w, y - h - d, d + 2, h + d, rng, '#a8865a', '#3a2818', 3.2 * s);
  ctx.restore();
  // lit front wall
  ctx.fillStyle = linear(ctx, fx, 0, fx + w, 0, [[0, '#f0d49a'], [1, '#c9a064']]);
  ctx.fillRect(fx, y - h, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, y - h, w, h);
  ctx.clip();
  masonry(ctx, fx, y - h, w, h, rng, '#fff0c8', '#8a6238', 3.2 * s);
  // grime gathering at the foot of the wall
  ctx.fillStyle = linear(ctx, 0, y - h * 0.4, 0, y, [[0, 'rgba(70,50,30,0)'], [1, 'rgba(70,50,30,0.35)']]);
  ctx.fillRect(fx, y - h, w, h);
  ctx.restore();
  // door and a warm window
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(x - 2.5 * s, y - 7 * s, 5 * s, 7 * s);
  const wx = fx + w * 0.18;
  ctx.fillStyle = radial(ctx, wx + 2.5 * s, y - h * 0.62, 0, 6 * s, [[0, '#fff6c0'], [0.5, '#ffc84a'], [1, 'rgba(255,170,60,0)']]);
  ctx.fillRect(wx - 4 * s, y - h * 0.62 - 6 * s, 13 * s, 12 * s);
  ctx.fillStyle = '#ffe9a0';
  ctx.fillRect(wx, y - h * 0.62 - 2.5 * s, 4.5 * s, 4.5 * s);
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 0.8 * s;
  ctx.strokeRect(wx, y - h * 0.62 - 2.5 * s, 4.5 * s, 4.5 * s);
  // roof: a gable over the front, sloping back over the side
  const ry = y - h;
  const rh = 9 * s;
  ctx.beginPath();
  ctx.moveTo(fx - 2 * s, ry + 1);
  ctx.lineTo(x, ry - rh);
  ctx.lineTo(x + d, ry - rh - d * 0.5);
  ctx.lineTo(fx + w + d + 2 * s, ry - d * 0.5 + 1);
  ctx.lineTo(fx + w + 2 * s, ry + 1);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, ry - rh - d * 0.5, 0, ry, [[0, '#d86a4a'], [1, '#8a2e26']]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  // rows of tiles
  for (let k = 0; k < 6; k++) {
    ctx.strokeStyle = 'rgba(60,20,16,0.35)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(fx - 4, ry - k * 2 * s);
    ctx.lineTo(fx + w + d + 4, ry - d * 0.5 - k * 2 * s);
    ctx.stroke();
  }
  ctx.restore();
  // the lit front gable face
  ctx.beginPath();
  ctx.moveTo(fx - 2 * s, ry + 1);
  ctx.lineTo(x, ry - rh);
  ctx.lineTo(fx + w + 2 * s, ry + 1);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, fx, 0, fx + w, 0, [[0, '#ffb07a'], [1, '#d0603e']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,200,0.6)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x, ry - rh);
  ctx.lineTo(x + d, ry - rh - d * 0.5);
  ctx.stroke();
  // chimney
  if (rng() < 0.6) {
    const cx = x + d * 0.6;
    const cy = ry - rh - d * 0.2;
    ctx.fillStyle = linear(ctx, cx - 2 * s, 0, cx + 3 * s, 0, [[0, '#a07858'], [1, '#5a3e30']]);
    ctx.fillRect(cx - 2 * s, cy - 7 * s, 5 * s, 8 * s);
    ctx.fillStyle = '#3a2a22';
    ctx.fillRect(cx - 2.4 * s, cy - 7.8 * s, 5.8 * s, 1.6 * s);
  }
}

function crate(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x, y, 9 * s);
  ctx.fillStyle = '#b5824a';
  ctx.fillRect(x - 7 * s, y - 13 * s, 14 * s, 13 * s);
  ctx.strokeStyle = '#6a4424';
  ctx.lineWidth = 1.5 * s;
  ctx.strokeRect(x - 7 * s, y - 13 * s, 14 * s, 13 * s);
}

function jungleTree(ctx: Ctx, x: number, y: number, s: number, rng: () => number): void {
  shadowAt(ctx, x + 4, y, 18 * s);
  ctx.strokeStyle = '#4a2a5a';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 6 * s, y - 20 * s, x - 2 * s, y - 36 * s);
  ctx.stroke();
  const c: [string, string, string] = rng() < 0.5 ? ['#d0b0ff', '#9068d8', '#523088'] : ['#a8e8b0', '#5aae84', '#2a6a5e'];
  for (const [dx, dy, r] of [[-12, -34, 11], [10, -36, 12], [-2, -46, 13], [0, -30, 10]] as Pt3[]) celBall(ctx, x + dx * s, y + dy * s, r * s, c);
  // hanging vine
  ctx.strokeStyle = 'rgba(70,150,90,0.8)';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(x + 8 * s, y - 30 * s);
  ctx.quadraticCurveTo(x + 11 * s, y - 20 * s, x + 9 * s, y - 12 * s);
  ctx.stroke();
}

function grapeBunch(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x, y, 9 * s);
  for (const [dx, dy] of [[-4, -8], [4, -8], [0, -14], [-6, -14], [6, -14], [0, -20], [-3, -3], [3, -3]] as Pt[]) {
    celBall(ctx, x + dx * s, y + dy * s, 3.6 * s, ['#d8b8ff', '#9258d8', '#5a2a98'], false);
  }
}

function candyTree(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x + 3, y, 14 * s);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 2 * s, y - 18 * s, 4 * s, 18 * s);
  ctx.fillStyle = '#ff7ab8';
  for (let k = 0; k < 4; k++) ctx.fillRect(x - 2 * s, y - 16 * s + k * 4.5 * s, 4 * s, 2 * s);
  for (const [dx, dy, r] of [[-7, -24, 9], [7, -25, 9], [0, -31, 10]] as Pt3[]) celBall(ctx, x + dx * s, y + dy * s, r * s, ['#fff0f8', '#f8b8dc', '#d080b8']);
}

function lolli(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x, y, 7 * s);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 1.2 * s, y - 18 * s, 2.4 * s, 18 * s);
  celBall(ctx, x, y - 22 * s, 8 * s, ['#e0faff', '#8ce0ff', '#4a90d8'], false);
}

function peak(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x + 6, y, 26 * s);
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y);
  ctx.quadraticCurveTo(x - 10 * s, y - 34 * s, x, y - 44 * s);
  ctx.quadraticCurveTo(x + 12 * s, y - 32 * s, x + 26 * s, y);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x - 26 * s, 0, x + 26 * s, 0, [[0, '#ffffff'], [0.5, '#f2f0ff'], [0.52, '#cfcbee'], [1, '#aaa4d8']]);
  ctx.fill();
}

function puffTree(ctx: Ctx, x: number, y: number, s: number): void {
  shadowAt(ctx, x, y, 10 * s);
  for (const [dx, dy, r] of [[0, -8, 8], [0, -18, 7], [0, -26, 5.5]] as Pt3[]) {
    celBall(ctx, x + dx * s, y + dy * s, r * s, ['#ffffff', '#eeecfa', '#c4c0e4'], false);
  }
}

function palm(ctx: Ctx, x: number, y: number, s: number, lean: number): void {
  shadowAt(ctx, x + 8, y, 14 * s);
  const tx = x + (lean - 0.5) * 16 * s;
  ctx.strokeStyle = '#9a6a3a';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x, y - 18 * s, tx, y - 32 * s);
  ctx.stroke();
  ctx.fillStyle = '#3cbf6a';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ellipse(ctx, tx + Math.cos(a) * 9 * s, y - 32 * s + Math.sin(a) * 4 * s, 10 * s, 2.6 * s, a);
    ctx.fill();
  }
}

function shell(ctx: Ctx, x: number, y: number, s: number): void {
  ellipse(ctx, x, y, 4 * s, 3 * s);
  ctx.fillStyle = '#ffc6b0';
  ctx.fill();
}

function goldGrass(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.strokeStyle = '#f7d26a';
  ctx.lineWidth = 1.4 * s;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * 2 * s, y);
    ctx.quadraticCurveTo(x + k * 3 * s, y - 6 * s, x + k * 4 * s, y - 10 * s);
    ctx.stroke();
  }
}

function volcanoCone(ctx: Ctx, x: number, y: number): void {
  shadowAt(ctx, x + 30, y + 10, 190);
  ctx.beginPath();
  ctx.moveTo(x - 190, y + 10);
  ctx.bezierCurveTo(x - 120, y - 40, x - 70, y - 190, x - 40, y - 230);
  ctx.lineTo(x + 40, y - 230);
  ctx.bezierCurveTo(x + 70, y - 190, x + 120, y - 40, x + 190, y + 10);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x - 190, 0, x + 190, 0, [[0, '#a8706a'], [0.45, '#7a4a4a'], [0.55, '#5a3036'], [1, '#3a2030']]);
  ctx.fill();
  // lava rivers
  ctx.strokeStyle = '#ff7a2a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 225);
  ctx.bezierCurveTo(x - 30, y - 150, x + 10, y - 90, x - 20, y - 10);
  ctx.stroke();
  ctx.strokeStyle = '#ffd04a';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // crater rim
  ellipse(ctx, x, y - 230, 42, 12);
  ctx.fillStyle = '#ff9a3a';
  ctx.fill();
  ellipse(ctx, x, y - 232, 32, 7);
  ctx.fillStyle = '#ffe07a';
  ctx.fill();
}

function waterfallCliff(ctx: Ctx, x: number, y: number): void {
  // a mossy rock outcrop on Berry Island's east side, the falling water animated in overworld.ts:
  // three flat rock tones (lit west face, front, shaded east face), a turf cap that spills over
  // the edge, and the plunge pool at its foot
  ellipse(ctx, x + 6, y + 26, 70, 20);
  ctx.fillStyle = 'rgba(20,50,40,0.3)';
  ctx.fill();
  ellipse(ctx, x, y + 22, 44, 14);
  ctx.fillStyle = '#4ab8c0';
  ctx.fill();
  ellipse(ctx, x - 6, y + 19, 30, 8);
  ctx.fillStyle = '#9ae8e0';
  ctx.fill();
  const face = (pts: Pt[], col: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  face([[x - 58, y + 16], [x - 54, y - 64], [x - 26, y - 76], [x - 22, y + 10]], '#c8ae88');
  face([[x - 24, y + 12], [x - 26, y - 76], [x + 28, y - 78], [x + 26, y + 14]], '#9a8068');
  face([[x + 24, y + 14], [x + 28, y - 78], [x + 54, y - 66], [x + 60, y + 18]], '#6a5a62');
  // strata on the faces
  ctx.strokeStyle = 'rgba(70,50,50,0.35)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    const yy = y - 56 + k * 15;
    ctx.beginPath();
    ctx.moveTo(x - 56, yy + 3);
    ctx.lineTo(x - 24, yy - 1);
    ctx.lineTo(x + 26, yy + 2);
    ctx.lineTo(x + 56, yy + 6);
    ctx.stroke();
  }
  // turf cap, three greens, with moss drips over the lip
  ellipse(ctx, x, y - 76, 60, 18);
  ctx.fillStyle = '#4e8a3a';
  ctx.fill();
  ellipse(ctx, x - 4, y - 80, 54, 14);
  ctx.fillStyle = '#86c056';
  ctx.fill();
  ellipse(ctx, x - 16, y - 84, 30, 7);
  ctx.fillStyle = '#c4e47a';
  ctx.fill();
  ctx.fillStyle = '#5e9a40';
  for (const dx of [-48, -36, -14, 34, 46]) {
    ellipse(ctx, x + dx, y - 62, 4, 10);
    ctx.fill();
  }
}

function factoryBlock(ctx: Ctx, x: number, y: number): void {
  // the Banana Works in 3/4 view: a long brick hall with a saw-tooth glass roof, a brass dome, two
  // tall stacks (smoke is animated) and light glowing in rows of arched windows
  const rng = makeRng(77);
  const w = 210;
  const h = 64;
  const d = 70;
  const fx = x - w / 2;
  shadowAt(ctx, x + 40, y + 6, 150);
  // side wall receding
  ctx.beginPath();
  ctx.moveTo(fx + w, y);
  ctx.lineTo(fx + w + d, y - d * 0.5);
  ctx.lineTo(fx + w + d, y - h - d * 0.5);
  ctx.lineTo(fx + w, y - h);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, y - h - d, 0, y, [[0, '#8a5a3a'], [1, '#4a2e22']]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  masonry(ctx, fx + w, y - h - d, d + 2, h + d, rng, '#b07a50', '#2a1a12', 5);
  ctx.restore();
  // front wall of warm brick
  ctx.fillStyle = linear(ctx, fx, 0, fx + w, 0, [[0, '#e0a070'], [0.6, '#c27a4e'], [1, '#9a5a3a']]);
  ctx.fillRect(fx, y - h, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, y - h, w, h);
  ctx.clip();
  masonry(ctx, fx, y - h, w, h, rng, '#ffd0a0', '#6a3a24', 5);
  // stone string course and plinth
  ctx.fillStyle = '#e8d6b0';
  ctx.fillRect(fx, y - h + 6, w, 4);
  ctx.fillStyle = '#7a6250';
  ctx.fillRect(fx, y - 7, w, 7);
  // arched windows, lit from inside
  for (let k = 0; k < 7; k++) {
    const wx = fx + 14 + k * 28;
    const wy = y - h + 18;
    ctx.fillStyle = radial(ctx, wx + 6, wy + 10, 0, 22, [[0, 'rgba(255,220,120,0.5)'], [1, 'rgba(255,200,90,0)']]);
    ctx.fillRect(wx - 14, wy - 10, 34, 40);
    ctx.beginPath();
    ctx.moveTo(wx, wy + 24);
    ctx.lineTo(wx, wy + 6);
    ctx.arc(wx + 6, wy + 6, 6, Math.PI, 0);
    ctx.lineTo(wx + 12, wy + 24);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, wy, 0, wy + 24, [[0, '#fff4c0'], [1, '#ffb43a']]);
    ctx.fill();
    ctx.strokeStyle = '#4a2a1a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + 6, wy);
    ctx.lineTo(wx + 6, wy + 24);
    ctx.moveTo(wx, wy + 13);
    ctx.lineTo(wx + 12, wy + 13);
    ctx.stroke();
  }
  ctx.fillStyle = linear(ctx, 0, y - h * 0.4, 0, y, [[0, 'rgba(60,30,20,0)'], [1, 'rgba(60,30,20,0.3)']]);
  ctx.fillRect(fx, y - h, w, h);
  ctx.restore();
  // saw-tooth roof of glass panes and slate, receding
  for (let k = 0; k < 6; k++) {
    const x0 = fx + k * (w / 6);
    const x1 = x0 + w / 6;
    const ry = y - h;
    // slate slope (faces up-left, lit)
    ctx.beginPath();
    ctx.moveTo(x0, ry);
    ctx.lineTo(x1, ry - 22);
    ctx.lineTo(x1 + d, ry - 22 - d * 0.5);
    ctx.lineTo(x0 + d, ry - d * 0.5);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, x0, 0, x1, 0, [[0, '#8a96a8'], [1, '#5a6478']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,30,50,0.4)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // glazing (faces right, catching the sky)
    ctx.beginPath();
    ctx.moveTo(x1, ry - 22);
    ctx.lineTo(x1, ry);
    ctx.lineTo(x1 + d, ry - d * 0.5);
    ctx.lineTo(x1 + d, ry - 22 - d * 0.5);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, ry - 22 - d * 0.5, 0, ry, [[0, '#d8f4ff'], [1, '#6aa8c8']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,60,80,0.5)';
    ctx.stroke();
  }
  // the brass dome
  const dx = x - 40;
  const dy = y - h - 40;
  ctx.beginPath();
  ctx.arc(dx, dy, 24, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = radial(ctx, dx - 9, dy - 12, 1, 30, [[0, '#fff2b0'], [0.4, '#e8b84a'], [1, '#8a5a1a']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,50,10,0.5)';
  ctx.lineWidth = 1;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, Math.abs(k) * 6 + 0.1, 24, 0, Math.PI, 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffe9a0';
  ctx.fillRect(dx - 1.5, dy - 34, 3, 10);
  // chimneys of sooty brick with banded tops (smoke is animated)
  for (const cx of [-70, 40]) {
    const top = y - 150;
    const bx = x + cx;
    ctx.fillStyle = linear(ctx, bx, 0, bx + 22, 0, [[0, '#9a6a4a'], [0.4, '#7a4a34'], [1, '#3a241c']]);
    ctx.fillRect(bx, top, 22, y - h - top + 8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, top, 22, y - h - top);
    ctx.clip();
    masonry(ctx, bx, top, 22, y - h - top, rng, '#c08a60', '#2a1810', 4);
    ctx.fillStyle = linear(ctx, 0, top, 0, top + 30, [[0, 'rgba(20,15,15,0.6)'], [1, 'rgba(20,15,15,0)']]);
    ctx.fillRect(bx, top, 22, 30);
    ctx.restore();
    ctx.fillStyle = '#e8c44a';
    ctx.fillRect(bx - 2, top + 16, 26, 5);
    ctx.fillStyle = '#2a1c18';
    ctx.fillRect(bx - 3, top - 4, 28, 6);
  }
  // the banana sign over the door
  ctx.save();
  ctx.translate(x + 30, y - 22);
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.quadraticCurveTo(0, 14, 22, -6);
  ctx.quadraticCurveTo(0, 4, -22, -4);
  ctx.fillStyle = linear(ctx, 0, -6, 0, 10, [[0, '#fff2a0'], [1, '#e8b420']]);
  ctx.fill();
  ctx.strokeStyle = '#6a4a10';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function bigMarshmallowPeaks(ctx: Ctx, x: number, y: number): void {
  for (const [dx, dy, s] of [[-90, -10, 2.2], [60, 0, 2.6], [-10, -40, 3.2]] as Pt3[]) peak(ctx, x + dx, y + dy, s);
}

function caveMouth(ctx: Ctx, x: number, y: number): void {
  ctx.beginPath();
  ctx.moveTo(x - 80, y + 10);
  ctx.quadraticCurveTo(x - 70, y - 90, x, y - 100);
  ctx.quadraticCurveTo(x + 70, y - 90, x + 80, y + 10);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x - 80, 0, x + 80, 0, [[0, '#ffc8ec'], [1, '#b08ae8']]);
  ctx.fill();
  ellipse(ctx, x, y - 10, 36, 40);
  ctx.fillStyle = radial(ctx, x, y - 10, 2, 40, [[0, '#3a1a5a'], [1, '#6a3a9a']]);
  ctx.fill();
}

function riftRing(ctx: Ctx, x: number, y: number): void {
  // standing stones around the rift (the glow and swirl are animated)
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    const sx = x + Math.cos(a) * 92;
    const sy = y + Math.sin(a) * 40;
    shadowAt(ctx, sx + 3, sy, 8);
    ctx.fillStyle = linear(ctx, sx - 6, 0, sx + 6, 0, [[0, '#e8e2ff'], [1, '#8a84b8']]);
    ctx.fillRect(sx - 6, sy - 26, 12, 26);
    starPath(ctx, sx, sy - 18, 3, 0.4, 4, 0);
    ctx.fillStyle = '#ffe08a';
    ctx.fill();
  }
  void hash2;
}
