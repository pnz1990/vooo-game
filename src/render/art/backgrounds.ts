// Parallax background layers, all painted procedurally. Every layer tiles horizontally.
import type { Theme } from '../themes';
import { makeRng } from '../../sim/rng';
import {
  OUTLINE,
  ellipse,
  fbm1,
  fillOutline,
  linear,
  mix,
  paintWorld,
  radial,
  roundRect,
  shade,
  type Ctx,
} from '../paint';

export interface LayerArt {
  canvas: HTMLCanvasElement;
  w: number; // tile width in world units
  h: number; // height in world units
  baseY: number; // world y of the bottom edge when the camera is at rest
  parallax: number; // 0 = fixed to camera, 1 = moves with the world
  z: number;
}

/** Horizontally tileable silhouette from fractal noise. */
function ridgeLine(w: number, base: number, amp: number, freq: number, seed: number, sharp = 0, octaves = 5): (x: number) => number {
  return (x: number) => {
    const u = (x / w) * freq;
    // make it tile: blend the noise at u and u - freq
    const t = x / w;
    const a = fbm1(u, seed, octaves);
    const b = fbm1(u - freq, seed, octaves);
    let v = a * (1 - t) + b * t;
    if (sharp > 0) v = Math.pow(1 - Math.abs(v * 2 - 1), 1 + sharp) * 0.8 + v * 0.2;
    return base - v * amp;
  };
}

function fillSilhouette(ctx: Ctx, w: number, h: number, f: (x: number) => number, fill: string | CanvasGradient, step = 4): void {
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += step) ctx.lineTo(x, f(x));
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function wrapDraw(w: number, x: number, r: number, draw: (x: number) => void): void {
  draw(x);
  if (x - r < 0) draw(x + w);
  if (x + r > w) draw(x - w);
}

export function roundTree(ctx: Ctx, x: number, ground: number, s: number, c0: string, c1: string, trunk: string): void {
  roundRect(ctx, x - 2.5 * s, ground - 18 * s, 5 * s, 18 * s, 2 * s);
  ctx.fillStyle = trunk;
  ctx.fill();
  for (const [dx, dy, r] of [[0, -30, 14], [-10, -22, 10], [10, -22, 10], [0, -40, 9]] as const) {
    ellipse(ctx, x + dx * s, ground + dy * s, r * s, r * s * 0.92);
    ctx.fillStyle = radial(ctx, x + dx * s - r * s * 0.3, ground + dy * s - r * s * 0.4, 1, r * s * 1.2, [[0, c0], [1, c1]]);
    ctx.fill();
  }
}

export function cloudCanvas(seed: number, tint = '#ffffff', shadow = '#cfe4ff'): HTMLCanvasElement {
  return paintWorld(220, 90, (ctx) => {
    const rng = makeRng(seed);
    const puffs: [number, number, number][] = [];
    const n = 6 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      puffs.push([30 + u * 160, 58 - Math.sin(u * Math.PI) * (16 + rng() * 14), 16 + Math.sin(u * Math.PI) * 18 + rng() * 6]);
    }
    for (const [x, y, r] of puffs) {
      ellipse(ctx, x, y + 6, r, r * 0.9);
      ctx.fillStyle = shadow;
      ctx.fill();
    }
    for (const [x, y, r] of puffs) {
      ellipse(ctx, x, y, r, r * 0.9);
      ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.5, 1, r * 1.3, [[0, '#ffffff'], [1, tint]]);
      ctx.fill();
    }
    ctx.fillStyle = shadow;
    roundRect(ctx, 22, 62, 176, 14, 7);
    ctx.fill();
  }, 1.5);
}


interface Peak {
  x: number;
  top: number;
  half: number;
}

/** Cartoon mountain range: two-tone faceted peaks with zigzag snow caps. Tiles horizontally. */
function mountainRange(
  ctx: Ctx,
  w: number,
  h: number,
  peaks: Peak[],
  c: {
    body: [string, string];
    lit: string;
    snow?: string;
    snowShade?: string;
    glow?: string;
    /** which flank catches the light: 1 = right (sun), -1 = left */
    side?: 1 | -1;
    /** extra painting clipped to each peak (lava cracks and so on) */
    detail?: (x: number, p: Peak) => void;
  },
  rng: () => number,
): void {
  const side = c.side ?? 1;
  const sorted = [...peaks].sort((a, b) => a.top - b.top); // tallest first, smaller ones in front
  for (const p of sorted) {
    const cap = (h - p.top) * (0.22 + rng() * 0.1);
    const jag = Array.from({ length: 7 }, () => rng());
    for (const ox of [-w, 0, w]) {
      const x = p.x + ox;
      if (x + p.half < 0 || x - p.half > w) continue;
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(x - p.half, h);
        ctx.quadraticCurveTo(x - p.half * 0.42, p.top + (h - p.top) * 0.3, x - 6, p.top + 4);
        ctx.quadraticCurveTo(x, p.top - 2, x + 6, p.top + 4);
        ctx.quadraticCurveTo(x + p.half * 0.42, p.top + (h - p.top) * 0.3, x + p.half, h);
        ctx.closePath();
      };
      path();
      ctx.fillStyle = linear(ctx, 0, p.top, 0, h, [[0, c.body[0]], [1, c.body[1]]]);
      ctx.fill();
      ctx.save();
      path();
      ctx.clip();
      // lit face on the sun side
      ctx.beginPath();
      ctx.moveTo(x, p.top - 4);
      ctx.lineTo(x + side * (p.half + 4), h);
      ctx.lineTo(x + side * p.half * 0.08, h);
      ctx.quadraticCurveTo(x + side * p.half * 0.2, p.top + (h - p.top) * 0.5, x, p.top - 4);
      ctx.closePath();
      ctx.fillStyle = c.lit;
      ctx.fill();
      if (c.snow) {
        // snow cap with a zigzag lower edge
        const y0 = p.top + cap;
        const spread = p.half * (cap / (h - p.top)) * 1.25 + 8;
        ctx.beginPath();
        ctx.moveTo(x - spread - 10, p.top - 10);
        ctx.lineTo(x + spread + 10, p.top - 10);
        ctx.lineTo(x + spread + 10, y0);
        for (let i = 0; i < jag.length; i++) {
          const u = 1 - (i + 0.5) / jag.length;
          const yy = y0 + (i % 2 ? -1 : 1) * (6 + jag[i] * 10);
          ctx.lineTo(x - spread + u * spread * 2, yy);
        }
        ctx.lineTo(x - spread - 10, y0);
        ctx.closePath();
        const dark = c.snowShade ?? c.snow;
        const stops: [number, string][] =
          side > 0 ? [[0, dark], [0.5, dark], [0.52, c.snow], [1, c.snow]] : [[0, c.snow], [0.48, c.snow], [0.5, dark], [1, dark]];
        ctx.fillStyle = linear(ctx, x - spread, 0, x + spread, 0, stops);
        ctx.fill();
      }
      c.detail?.(x, p);
      if (c.glow) {
        ctx.fillStyle = linear(ctx, 0, h * 0.55, 0, h, [[0, 'rgba(0,0,0,0)'], [1, c.glow]]);
        ctx.fillRect(x - p.half, 0, p.half * 2, h);
      }
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------------ meadow

function meadowLayers(t: Theme): LayerArt[] {
  const far = paintWorld(1600, 320, (ctx, w, h) => {
    const rng = makeRng(11);
    const peaks: Peak[] = [];
    let x = 40;
    while (x < w) {
      const tall = rng() < 0.45;
      peaks.push({ x, top: tall ? 40 + rng() * 50 : 120 + rng() * 60, half: tall ? 170 + rng() * 80 : 120 + rng() * 70 });
      x += 150 + rng() * 140;
    }
    mountainRange(ctx, w, h, peaks, { body: ['#8aa2da', '#b7cdf0'], lit: 'rgba(255,255,255,0.22)', snow: '#ffffff', snowShade: '#dce8fb' }, rng);
    const f2 = ridgeLine(w, 300, 70, 6, 12, 0, 3);
    fillSilhouette(ctx, w, h, f2, linear(ctx, 0, 220, 0, h, [[0, '#a8c6ee'], [1, '#d4e8fa']]), 2);
  }, 1);
  const mid = paintWorld(1400, 300, (ctx, w, h) => {
    const rng = makeRng(21);
    const f = ridgeLine(w, 220, 110, 4, 21);
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 100, 0, h, [[0, '#8fdc6a'], [1, '#5bb84a']]));
    for (let i = 0; i < 22; i++) {
      const x = rng() * w;
      const sc = 0.9 + rng() * 0.6;
      wrapDraw(w, x, 40 * sc, (xx) => roundTree(ctx, xx, f(xx) + 6, sc, '#6fcf5a', '#3f9a3a', '#7a5a3a'));
    }
    const f2 = ridgeLine(w, 270, 60, 6, 22);
    fillSilhouette(ctx, w, h, f2, linear(ctx, 0, 180, 0, h, [[0, '#6cc94e'], [1, '#48a83c']]));
  }, 1.5);
  const near = paintWorld(1100, 220, (ctx, w, h) => {
    const rng = makeRng(31);
    const f = ridgeLine(w, 150, 50, 6, 31);
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 90, 0, h, [[0, '#4fae3e'], [1, '#2f7a2e']]));
    for (let i = 0; i < 16; i++) {
      const x = rng() * w;
      const sc = 1.4 + rng() * 0.8;
      wrapDraw(w, x, 40 * sc, (xx) => roundTree(ctx, xx, f(xx) + 10, sc, '#58b84a', '#2a7a30', '#5a3a22'));
    }
    // flower dots
    for (let i = 0; i < 160; i++) {
      const x = rng() * w;
      const y = f(x) + 8 + rng() * 60;
      ellipse(ctx, x, y, 1.6, 1.6);
      ctx.fillStyle = ['#ffffff', '#ffe066', '#ff9ac0'][i % 3];
      ctx.fill();
    }
  }, 1.5);
  void t;
  return [
    { canvas: far, w: 1600, h: 320, baseY: 40, parallax: 0.08, z: -90 },
    { canvas: mid, w: 1400, h: 300, baseY: 0, parallax: 0.25, z: -80 },
    { canvas: near, w: 1100, h: 220, baseY: -10, parallax: 0.5, z: -70 },
  ];
}

// ------------------------------------------------------------------ lava ridge

function ridgeLayers(): LayerArt[] {
  const far = paintWorld(2000, 420, (ctx, w, h) => {
    const f = ridgeLine(w, 360, 120, 5, 41, 0.4);
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 220, 0, h, [[0, '#b0507a'], [1, '#e07a7a']]));
    // the volcano, placed where the slow parallax actually brings it into view
    const vx = 560;
    ctx.beginPath();
    ctx.moveTo(vx - 420, h);
    ctx.quadraticCurveTo(vx - 160, 210, vx - 60, 110);
    ctx.lineTo(vx + 60, 110);
    ctx.quadraticCurveTo(vx + 160, 210, vx + 420, h);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 110, 0, h, [[0, '#7a3058'], [1, '#c0607a']]);
    ctx.fill();
    // smoke plume
    const rng = makeRng(43);
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      const px = vx + Math.sin(u * 3) * 40 + u * 120 + (rng() - 0.5) * 20;
      const py = 100 - u * 110;
      const r = 26 + u * 40;
      ctx.fillStyle = radial(ctx, px, py, 0, r, [[0, `rgba(110,60,90,${0.42 - u * 0.28})`], [0.6, `rgba(110,60,90,${0.26 - u * 0.17})`], [1, 'rgba(110,60,90,0)']]);
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
      const wr = r * 0.75;
      ctx.fillStyle = radial(ctx, px, py + r * 0.3, 0, wr, [[0, `rgba(255,140,90,${0.35 * (1 - u) ** 1.5})`], [1, 'rgba(255,130,80,0)']]);
      ctx.fillRect(px - wr, py + r * 0.3 - wr, wr * 2, wr * 2);
    }
    // crater glow + lava rivulets
    ctx.fillStyle = radial(ctx, vx, 112, 4, 120, [[0, 'rgba(255,220,120,0.95)'], [0.3, 'rgba(255,120,40,0.6)'], [1, 'rgba(255,80,40,0)']]);
    ctx.fillRect(vx - 140, 0, 280, 240);
    const lava = makeRng(44);
    for (const [dx, len, dir] of [[-30, 170, -0.8], [0, 140, -0.2], [20, 210, 0.5], [45, 130, 0.9]]) lavaCrack(ctx, vx + dx * 0.6, 114, len, dir, lava, 0.85, true, 0.7);
    // warm haze at the horizon
    ctx.fillStyle = linear(ctx, 0, h * 0.6, 0, h, [[0, 'rgba(255,140,110,0)'], [1, 'rgba(255,150,110,0.45)']]);
    ctx.fillRect(0, 0, w, h);
  }, 1);
  const mid = paintWorld(1500, 300, (ctx, w, h) => {
    // sunlit crags: the low sun sits on the left, so the left flanks glow
    const rng = makeRng(51);
    const peaks: Peak[] = [];
    for (let x = 30; x < w; x += 100 + rng() * 120) peaks.push({ x, top: 40 + rng() * 140, half: 90 + rng() * 80 });
    mountainRange(
      ctx,
      w,
      h,
      peaks,
      {
        body: ['#94466a', '#5e2a46'],
        lit: 'rgba(255,190,140,0.2)',
        glow: 'rgba(255,110,60,0.4)',
        side: -1,
        detail: (x, p) => {
          const r = makeRng(Math.floor(p.x * 7919) + 52); // per peak, so wrapped copies match
          if (r() < 0.35) lavaCrack(ctx, x + (r() - 0.5) * p.half * 0.5, p.top + (h - p.top) * (0.35 + r() * 0.2), (h - p.top) * 0.7, r() < 0.5 ? -0.5 : 0.5, r, 0.75, true, 0.75);
        },
      },
      rng,
    );
    ctx.fillStyle = linear(ctx, 0, h * 0.5, 0, h, [[0, 'rgba(255,90,50,0)'], [1, 'rgba(255,100,60,0.3)']]);
    ctx.fillRect(0, 0, w, h);
  }, 1.5);
  const near = paintWorld(1200, 260, (ctx, w, h) => {
    const rng = makeRng(61);
    const f = ridgeLine(w, 200, 60, 5, 61);
    const fill = linear(ctx, 0, 80, 0, h, [[0, '#4a2034'], [1, '#2a1220']]);
    fillSilhouette(ctx, w, h, f, fill);
    for (let i = 0; i < 9; i++) {
      const x = rng() * w;
      const sh = 60 + rng() * 120;
      wrapDraw(w, x, 30, (xx) => {
        ctx.beginPath();
        ctx.moveTo(xx - 18, f(xx) + 8);
        ctx.lineTo(xx - 4, f(xx) - sh);
        ctx.lineTo(xx + 6, f(xx) - sh * 0.7);
        ctx.lineTo(xx + 18, f(xx) + 8);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        // sunset rim on the lit edge
        ctx.beginPath();
        ctx.moveTo(xx - 4, f(xx) - sh);
        ctx.lineTo(xx - 18, f(xx) + 8);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255,150,100,0.45)';
        ctx.stroke();
      });
    }
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) ctx.lineTo(x, f(x) + 1);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,140,90,0.22)';
    ctx.stroke();
    // dead trees
    ctx.strokeStyle = '#2a1220';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = rng() * w;
      const y = f(x) + 4;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 4, y - 70);
      ctx.moveTo(x + 2, y - 40);
      ctx.lineTo(x - 18, y - 62);
      ctx.moveTo(x + 3, y - 55);
      ctx.lineTo(x + 22, y - 76);
      ctx.stroke();
    }
    // lava light rising from below
    ctx.fillStyle = linear(ctx, 0, h * 0.55, 0, h, [[0, 'rgba(255,90,40,0)'], [1, 'rgba(255,100,40,0.35)']]);
    ctx.fillRect(0, 0, w, h);
  }, 1.5);
  return [
    { canvas: far, w: 2000, h: 420, baseY: 20, parallax: 0.06, z: -90 },
    { canvas: mid, w: 1500, h: 300, baseY: -10, parallax: 0.22, z: -80 },
    { canvas: near, w: 1200, h: 260, baseY: -30, parallax: 0.45, z: -70 },
  ];
}

// ------------------------------------------------------------------ cherry grove

export function blossomTree(ctx: Ctx, x: number, ground: number, s: number, rng: () => number, dark: boolean): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = dark ? '#2a1a2e' : '#4a2a3a';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.quadraticCurveTo(x - 6 * s, ground - 40 * s, x + 4 * s, ground - 70 * s);
  ctx.stroke();
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(x + 2 * s, ground - 50 * s);
  ctx.quadraticCurveTo(x - 20 * s, ground - 60 * s, x - 34 * s, ground - 72 * s);
  ctx.moveTo(x + 3 * s, ground - 60 * s);
  ctx.quadraticCurveTo(x + 24 * s, ground - 66 * s, x + 36 * s, ground - 80 * s);
  ctx.stroke();
  const blooms: [number, number, number][] = [[0, -82, 26], [-30, -76, 20], [32, -84, 20], [-12, -98, 18], [16, -100, 17], [-42, -66, 12], [44, -70, 12]];
  for (const [dx, dy, r] of blooms) {
    const cx = x + dx * s;
    const cy = ground + dy * s;
    ellipse(ctx, cx, cy, r * s, r * s * 0.85);
    ctx.fillStyle = dark
      ? radial(ctx, cx - r * s * 0.3, cy - r * s * 0.4, 1, r * s * 1.2, [[0, '#c06a9a'], [1, '#7a3a6a']])
      : radial(ctx, cx - r * s * 0.3, cy - r * s * 0.4, 1, r * s * 1.2, [[0, '#ffd6e8'], [0.6, '#ff9ac4'], [1, '#e0609a']]);
    ctx.fill();
  }
  if (!dark) {
    for (let i = 0; i < 26; i++) {
      ellipse(ctx, x + (rng() - 0.5) * 90 * s, ground - (60 + rng() * 50) * s, 1.8 * s, 1.8 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill();
    }
  }
}

function groveLayers(): LayerArt[] {
  const far = paintWorld(1600, 320, (ctx, w, h) => {
    const f = ridgeLine(w, 250, 120, 4, 71);
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 120, 0, h, [[0, '#6a4a9a'], [1, '#b07ab8']]));
    const f2 = ridgeLine(w, 290, 70, 6, 72);
    fillSilhouette(ctx, w, h, f2, linear(ctx, 0, 200, 0, h, [[0, '#7a5aa8'], [1, '#c48ac0']]));
    // a little pagoda on a hill
    const px = w * 0.3;
    const py = f2(px);
    ctx.fillStyle = '#5a3a7a';
    for (let i = 0; i < 3; i++) {
      const ww = 46 - i * 12;
      const yy = py - 14 - i * 18;
      ctx.beginPath();
      ctx.moveTo(px - ww, yy);
      ctx.quadraticCurveTo(px, yy - 10, px + ww, yy);
      ctx.lineTo(px + ww * 0.6, yy + 4);
      ctx.lineTo(px - ww * 0.6, yy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(px - ww * 0.4, yy + 2, ww * 0.8, 14);
    }
  }, 1);
  const mid = paintWorld(1400, 300, (ctx, w, h) => {
    const rng = makeRng(81);
    const f = ridgeLine(w, 250, 50, 4, 81);
    for (let i = 0; i < 10; i++) {
      // every wrapped copy must be identical, so each tree gets its own seed and scale up front
      const x = (i / 10) * w + rng() * 60;
      const sc = 0.9 + rng() * 0.4;
      const seed = Math.floor(rng() * 1e9);
      wrapDraw(w, x, 60 * sc, (xx) => blossomTree(ctx, xx, f(xx) + 12, sc, makeRng(seed), true));
    }
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 200, 0, h, [[0, '#4a3a6a'], [1, '#2a2048']]));
  }, 1.5);
  const near = paintWorld(1200, 340, (ctx, w, h) => {
    const rng = makeRng(91);
    const f = ridgeLine(w, 290, 30, 5, 91);
    for (let i = 0; i < 6; i++) {
      const x = (i / 6) * w + rng() * 80;
      const sc = 1.5 + rng() * 0.5;
      const seed = Math.floor(rng() * 1e9);
      wrapDraw(w, x, 60 * sc, (xx) => blossomTree(ctx, xx, f(xx) + 10, sc, makeRng(seed), false));
    }
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 220, 0, h, [[0, '#3a5a4a'], [1, '#1f3a30']]));
    // stone lanterns with warm light
    for (let i = 0; i < 5; i++) {
      const x = (i / 5) * w + 100 + rng() * 60;
      const y = f(x) + 6;
      ctx.fillStyle = '#5a5068';
      roundRect(ctx, x - 4, y - 38, 8, 38, 2);
      ctx.fill();
      roundRect(ctx, x - 12, y - 52, 24, 16, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 52);
      ctx.lineTo(x, y - 64);
      ctx.lineTo(x + 16, y - 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = radial(ctx, x, y - 44, 1, 30, [[0, 'rgba(255,230,150,1)'], [0.25, 'rgba(255,190,90,0.8)'], [1, 'rgba(255,160,80,0)']]);
      ctx.fillRect(x - 30, y - 74, 60, 60);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x - 6, y - 49, 12, 9);
    }
  }, 1.5);
  return [
    { canvas: far, w: 1600, h: 320, baseY: 40, parallax: 0.07, z: -90 },
    { canvas: mid, w: 1400, h: 300, baseY: 0, parallax: 0.24, z: -80 },
    { canvas: near, w: 1200, h: 340, baseY: -20, parallax: 0.48, z: -70 },
  ];
}

// ------------------------------------------------------------------ volcano peak

/** A glowing lava fissure running downhill: soft halo, hot body, white-gold core, one side branch. */
function lavaCrack(ctx: Ctx, x0: number, y0: number, len: number, dir: number, rng: () => number, scale = 1, branch = true, alpha = 1): void {
  const pts: [number, number][] = [[x0, y0]];
  let x = x0;
  let y = y0;
  const n = 7;
  for (let i = 0; i < n; i++) {
    x += dir * (len / n) * (0.25 + rng() * 0.55);
    y += (len / n) * (0.7 + rng() * 0.5);
    pts.push([x + (rng() - 0.5) * 7 * scale, y]);
  }
  const line = (from: number, lw: number, style: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[from][0], pts[from][1]);
    for (let i = from + 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineWidth = lw;
    ctx.strokeStyle = style;
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  line(0, 12 * scale, `rgba(255,70,20,${0.16 * alpha})`);
  line(0, 5.5 * scale, `rgba(255,100,30,${0.6 * alpha})`);
  line(0, 2.2 * scale, `rgba(255,226,150,${0.95 * alpha})`);
  if (branch) {
    const k = 2 + Math.floor(rng() * 3);
    lavaCrack(ctx, pts[k][0], pts[k][1], len * 0.45, -dir * 0.6, rng, scale * 0.7, false, alpha);
  }
}

function peakLayers(): LayerArt[] {
  // Night on a smoking volcano. The moon hangs top left, so every lit flank faces left;
  // lava light rises from below and tints the undersides warm.
  const far = paintWorld(2200, 440, (ctx, w, h) => {
    const rng = makeRng(101);
    const peaks: Peak[] = [];
    for (let x = 40; x < w; x += 130 + rng() * 120) peaks.push({ x, top: 140 + rng() * 130, half: 130 + rng() * 90 });
    mountainRange(
      ctx,
      w,
      h,
      peaks,
      { body: ['#3b3a78', '#2a2656'], lit: 'rgba(185,205,255,0.16)', snow: '#dfe6ff', snowShade: '#9ea8dc', glow: 'rgba(255,110,60,0.22)', side: -1 },
      rng,
    );
    // the volcano: centred where the slow parallax keeps it in view for the whole level
    const vx = 300;
    const top = 118;
    const cone = (x: number) => {
      ctx.beginPath();
      ctx.moveTo(x - 390, h);
      ctx.quadraticCurveTo(x - 160, 230, x - 74, top + 6);
      ctx.lineTo(x - 52, top);
      ctx.lineTo(x - 30, top + 10);
      ctx.lineTo(x - 8, top + 4);
      ctx.lineTo(x + 18, top + 12);
      ctx.lineTo(x + 44, top + 2);
      ctx.lineTo(x + 74, top + 8);
      ctx.quadraticCurveTo(x + 160, 230, x + 390, h);
      ctx.closePath();
    };
    wrapDraw(w, vx, 400, (x) => {
      const crack = makeRng(103);
      // smoke plume behind the rim, lit orange from the crater and blue-grey by the moon
      for (let i = 0; i < 22; i++) {
        const u = i / 21;
        const px = x + Math.sin(u * 3.2) * 34 + u * 170 + (crack() - 0.5) * 28;
        const py = top - 4 - u * 125 + (crack() - 0.5) * 10;
        const r = 22 + u * 48;
        // soft moonlit body, then the crater's warm light on its underside
        ctx.fillStyle = radial(ctx, px, py, 0, r, [[0, `rgba(118,116,168,${0.36 - u * 0.2})`], [0.6, `rgba(110,108,160,${0.24 - u * 0.14})`], [1, 'rgba(100,100,150,0)']]);
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
        const wr = r * 0.8;
        ctx.fillStyle = radial(ctx, px, py + r * 0.3, 0, wr, [[0, `rgba(230,110,70,${0.42 * (1 - u) ** 1.5})`], [1, 'rgba(230,100,60,0)']]);
        ctx.fillRect(px - wr, py + r * 0.3 - wr, wr * 2, wr * 2);
      }
      cone(x);
      ctx.fillStyle = linear(ctx, 0, top, 0, h, [[0, '#1d1838'], [0.6, '#2a2148'], [1, '#3a2850']]);
      ctx.fill();
      ctx.save();
      cone(x);
      ctx.clip();
      // moonlit left flank
      ctx.beginPath();
      ctx.moveTo(x - 60, top);
      ctx.lineTo(x - 400, h);
      ctx.lineTo(x - 60, h);
      ctx.quadraticCurveTo(x - 90, 250, x - 40, top);
      ctx.closePath();
      ctx.fillStyle = 'rgba(170,190,255,0.1)';
      ctx.fill();
      // lava rivers spilling from the crater
      for (const [dx, len, dir] of [[-40, 200, -1], [-12, 150, -0.4], [22, 240, 0.6], [50, 170, 1]]) {
        lavaCrack(ctx, x + dx, top + 8, len, dir * 0.9, crack, 0.9, true, 0.6);
      }
      ctx.fillStyle = linear(ctx, 0, h * 0.5, 0, h, [[0, 'rgba(255,90,40,0)'], [1, 'rgba(255,100,50,0.28)']]);
      ctx.fillRect(x - 400, 0, 800, h);
      ctx.restore();
      // crater glow
      ctx.fillStyle = radial(ctx, x, top + 8, 4, 120, [[0, 'rgba(255,240,180,0.9)'], [0.18, 'rgba(255,140,50,0.6)'], [0.5, 'rgba(255,80,30,0.18)'], [1, 'rgba(255,60,20,0)']]);
      ctx.fillRect(x - 130, top - 120, 260, 240);
    });
    // violet haze where the range meets the valley
    ctx.fillStyle = linear(ctx, 0, h * 0.62, 0, h, [[0, 'rgba(90,50,110,0)'], [1, 'rgba(110,60,120,0.5)']]);
    ctx.fillRect(0, 0, w, h);
  }, 1);

  const mid = paintWorld(1500, 320, (ctx, w, h) => {
    const rng = makeRng(111);
    const peaks: Peak[] = [];
    for (let x = 30; x < w; x += 95 + rng() * 120) peaks.push({ x, top: 50 + rng() * 150, half: 85 + rng() * 75 });
    mountainRange(
      ctx,
      w,
      h,
      peaks,
      {
        body: ['#2c2556', '#191433'],
        lit: 'rgba(150,170,255,0.14)',
        glow: 'rgba(255,90,30,0.42)',
        side: -1,
        detail: (x, p) => {
          const r = makeRng(Math.floor(p.x * 7919) + 112); // per peak, so wrapped copies match
          if (r() < 0.4) lavaCrack(ctx, x + (r() - 0.5) * p.half * 0.5, p.top + (h - p.top) * (0.3 + r() * 0.2), (h - p.top) * 0.75, r() < 0.5 ? -0.5 : 0.5, r, 0.75, true, 0.8);
        },
      },
      rng,
    );
    ctx.fillStyle = linear(ctx, 0, h * 0.55, 0, h, [[0, 'rgba(255,90,40,0)'], [1, 'rgba(255,110,50,0.3)']]);
    ctx.fillRect(0, 0, w, h);
  }, 1.5);

  const near = paintWorld(1200, 260, (ctx, w, h) => {
    const rng = makeRng(121);
    const f = ridgeLine(w, 222, 26, 6, 121);
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 150, 0, h, [[0, '#17122c'], [1, '#0b0916']]));
    // basalt column clusters: hexagonal prisms with moonlit left facets and glowing seams at the base
    const clusters = 5;
    for (let c = 0; c < clusters; c++) {
      const cx = (c + 0.2 + rng() * 0.6) * (w / clusters);
      const n = 4 + Math.floor(rng() * 4);
      const cw = 12 + rng() * 6;
      const peakH = 36 + rng() * 64;
      const lean = (rng() - 0.5) * 1.2; // clusters slope like a broken causeway
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const t = Math.max(0, 1 - Math.abs(u - 0.5 - lean * 0.3) * 1.8);
        const xx0 = cx + (i - n / 2) * cw;
        const colH = 12 + t * peakH * (0.55 + rng() * 0.6) + rng() * 10;
        const tilt = (rng() - 0.5) * 6;
        wrapDraw(w, xx0 + cw / 2, cw, (xs) => {
          const x0 = xs - cw / 2;
          const base = f(xs) + 10;
          const y0 = base - colH;
          // body: lit left facet, dark right facet
          ctx.beginPath();
          ctx.moveTo(x0, base);
          ctx.lineTo(x0, y0 + tilt);
          ctx.lineTo(x0 + cw, y0 - tilt);
          ctx.lineTo(x0 + cw, base);
          ctx.closePath();
          ctx.fillStyle = linear(ctx, 0, y0, 0, base, [[0, '#1d1838'], [1, '#100c20']]);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(x0, base);
          ctx.lineTo(x0, y0 + tilt);
          ctx.lineTo(x0 + cw * 0.36, y0 + tilt * 0.3);
          ctx.lineTo(x0 + cw * 0.36, base);
          ctx.closePath();
          ctx.fillStyle = 'rgba(150,165,240,0.13)';
          ctx.fill();
          // top cap
          ctx.beginPath();
          ctx.moveTo(x0, y0 + tilt);
          ctx.lineTo(x0 + cw * 0.36, y0 + tilt * 0.3 - 3);
          ctx.lineTo(x0 + cw, y0 - tilt);
          ctx.lineTo(x0 + cw * 0.64, y0 - tilt * 0.3 + 3);
          ctx.closePath();
          ctx.fillStyle = '#3a3670';
          ctx.fill();
          // seam and moon rim
          ctx.fillStyle = 'rgba(5,4,12,0.8)';
          ctx.fillRect(x0 + cw - 1, y0 - tilt, 1.2, base - y0 + tilt);
          ctx.fillStyle = 'rgba(180,195,255,0.38)';
          ctx.fillRect(x0, y0 + tilt, 1.4, Math.min(40, colH * 0.5));
        });
      }
      // a lava seam glowing between the columns' feet
      const gx = cx - cw * 0.5;
      wrapDraw(w, gx, 90, (xx) => {
        ctx.fillStyle = radial(ctx, xx, f(xx) + 14, 2, 80, [[0, 'rgba(255,200,110,0.75)'], [0.3, 'rgba(255,110,40,0.35)'], [1, 'rgba(255,80,30,0)']]);
        ctx.fillRect(xx - 90, f(xx) - 70, 180, 120);
      });
    }
    // embers of light rising from the lava below
    ctx.fillStyle = linear(ctx, 0, h * 0.5, 0, h, [[0, 'rgba(255,90,40,0)'], [1, 'rgba(255,100,45,0.32)']]);
    ctx.fillRect(0, 0, w, h);
  }, 1.5);
  return [
    { canvas: far, w: 2200, h: 440, baseY: 10, parallax: 0.05, z: -90 },
    { canvas: mid, w: 1500, h: 320, baseY: -20, parallax: 0.2, z: -80 },
    { canvas: near, w: 1200, h: 260, baseY: -40, parallax: 0.45, z: -70 },
  ];
}

// ------------------------------------------------------------------ banana factory

function factoryLayers(): LayerArt[] {
  const wall = paintWorld(1056, 640, (ctx, w, h) => {
    const rng = makeRng(131);
    ctx.fillStyle = linear(ctx, 0, 0, 0, h, [[0, '#2a1a14'], [0.5, '#4a2e1e'], [1, '#2e1c12']]);
    ctx.fillRect(0, 0, w, h);
    // bricks: exactly 22 per row so the wall tiles, each brick painted once and wrapped
    for (let y = 0; y < h; y += 22) {
      const off = (y / 22) % 2 ? 24 : 0;
      for (let i = 0; i < w / 48; i++) {
        const c = mix('#6a3a26', '#8a4e30', rng());
        const fill = shade(c.startsWith('rgb') ? '#7a4428' : c, (rng() - 0.5) * 0.2);
        wrapDraw(w, i * 48 + off + 24, 26, (xc) => {
          roundRect(ctx, xc - 24 + 1.5, y + 1.5, 45, 19, 3);
          ctx.fillStyle = fill;
          ctx.fill();
        });
      }
    }
    ctx.fillStyle = 'rgba(20,10,6,0.35)';
    ctx.fillRect(0, 0, w, h);
    // tall arched windows with warm light
    for (const wx of [180, 690]) {
      const ww = 170;
      const wy = 120;
      const wh = 300;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh);
      ctx.lineTo(wx, wy + ww / 2);
      ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0);
      ctx.lineTo(wx + ww, wy + wh);
      ctx.closePath();
      ctx.fillStyle = linear(ctx, 0, wy, 0, wy + wh, [[0, '#ffe3a0'], [0.6, '#ffb35a'], [1, '#e07a3a']]);
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#2a1a14';
      ctx.stroke();
      ctx.clip();
      ctx.lineWidth = 6;
      for (let x = wx + ww / 3; x < wx + ww; x += ww / 3) {
        ctx.beginPath();
        ctx.moveTo(x, wy);
        ctx.lineTo(x, wy + wh);
        ctx.stroke();
      }
      for (let y = wy + 90; y < wy + wh; y += 70) {
        ctx.beginPath();
        ctx.moveTo(wx, y);
        ctx.lineTo(wx + ww, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    // light beams
    for (const wx of [180, 690]) {
      ctx.beginPath();
      ctx.moveTo(wx + 10, 180);
      ctx.lineTo(wx + 160, 180);
      ctx.lineTo(wx + 330, h);
      ctx.lineTo(wx + 60, h);
      ctx.closePath();
      ctx.fillStyle = linear(ctx, 0, 180, 0, h, [[0, 'rgba(255,210,130,0.22)'], [1, 'rgba(255,190,110,0)']]);
      ctx.fill();
    }
  }, 1);
  const mid = paintWorld(1300, 420, (ctx, w, h) => {
    const rng = makeRng(141);
    // tanks and pipes silhouettes
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 250 + rng() * 30;
      const tw = 120 + rng() * 40;
      const th = 180 + rng() * 120;
      roundRect(ctx, x, h - th, tw, th, [40, 40, 6, 6]);
      ctx.fillStyle = linear(ctx, x, 0, x + tw, 0, [[0, '#3a2a22'], [0.5, '#5a4232'], [1, '#2a1c16']]);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1a100c';
      ctx.stroke();
      for (let y = h - th + 40; y < h; y += 46) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x, y, tw, 5);
      }
      // banana logo
      ellipse(ctx, x + tw / 2, h - th + 70, 26, 26);
      ctx.fillStyle = '#e0a10b';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + tw / 2 - 12, h - th + 58);
      ctx.quadraticCurveTo(x + tw / 2 + 18, h - th + 60, x + tw / 2 + 10, h - th + 86);
      ctx.quadraticCurveTo(x + tw / 2 + 4, h - th + 68, x + tw / 2 - 12, h - th + 58);
      ctx.fillStyle = '#fff1a0';
      ctx.fill();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      // each pipe dips and comes back up, so it leaves the tile at the height it entered
      const y = 70 + i * 70;
      const a = w * (0.1 + rng() * 0.25);
      const b = a + 60 + w * (0.15 + rng() * 0.3);
      const pts: [number, number][] = [[-20, y], [a, y], [a + 60, y + 60], [b, y + 60], [b + 60, y], [w + 20, y]];
      ctx.beginPath();
      pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.lineJoin = 'round';
      ctx.lineWidth = 16;
      ctx.strokeStyle = '#2a1c16';
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(255,200,120,0.15)';
      ctx.stroke();
      // flanges where the straight runs meet the bends
      for (const [fx, fy] of [[a - 8, y], [a + 68, y + 60], [b - 8, y + 60], [b + 68, y]] as const) {
        roundRect(ctx, fx - 4, fy - 12, 8, 24, 2);
        ctx.fillStyle = '#3a2a20';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,200,120,0.25)';
        ctx.fillRect(fx - 4, fy - 12, 2, 24);
      }
    }
  }, 1.2);
  const near = paintWorld(1100, 220, (ctx, w, h) => {
    const rng = makeRng(151);
    for (let i = 0; i < 9; i++) {
      const x = rng() * w;
      const stack = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < stack; k++) {
        const cw = 60;
        const y = h - (k + 1) * 44;
        wrapDraw(w, x, 48, (xx) => {
          roundRect(ctx, xx - cw / 2 + k * 6, y, cw, 42, 3);
          ctx.fillStyle = shade('#5a3a22', -0.1 * k);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#2a1a10';
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,210,60,0.45)';
          ctx.fillRect(xx - 12 + k * 6, y + 14, 24, 12);
        });
      }
    }
  }, 1.5);
  return [
    { canvas: wall, w: 1056, h: 640, baseY: -60, parallax: 0.1, z: -90 },
    { canvas: mid, w: 1300, h: 420, baseY: -30, parallax: 0.3, z: -80 },
    { canvas: near, w: 1100, h: 220, baseY: -30, parallax: 0.55, z: -70 },
  ];
}

// ------------------------------------------------------------------ grape jungle

/** A tall jungle tree: a leaning trunk, hanging vines and a broad two-tone canopy with grape bunches. */
export function jungleTree(ctx: Ctx, x: number, ground: number, s: number, rng: () => number, dark: boolean): void {
  const lean = (rng() - 0.5) * 30 * s;
  const top = ground - 150 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.bezierCurveTo(x + lean * 0.2, ground - 60 * s, x + lean, top + 50 * s, x + lean, top);
  ctx.lineWidth = 14 * s;
  ctx.strokeStyle = dark ? '#1a2238' : '#4a3048';
  ctx.stroke();
  if (!dark) {
    ctx.lineWidth = 8 * s;
    ctx.strokeStyle = '#6a4a62';
    ctx.stroke();
  }
  // vines hanging from the canopy
  for (let i = 0; i < 4; i++) {
    const vx = x + lean + (rng() - 0.5) * 120 * s;
    const len = (40 + rng() * 70) * s;
    ctx.beginPath();
    ctx.moveTo(vx, top + 6 * s);
    ctx.quadraticCurveTo(vx + 8 * s, top + len * 0.6, vx - 2 * s, top + len);
    ctx.lineWidth = 2.4 * s;
    ctx.strokeStyle = dark ? '#1e3a3a' : '#2f8a5a';
    ctx.stroke();
  }
  const blobs: [number, number, number][] = [[-50, 6, 38], [-18, -16, 46], [26, -10, 44], [56, 8, 34], [0, 16, 40]];
  for (const [bx, by, r] of blobs) {
    const cx = x + lean + bx * s;
    const cy = top + by * s;
    ellipse(ctx, cx, cy, r * s, r * 0.72 * s);
    if (dark) {
      ctx.fillStyle = '#22304a';
      ctx.fill();
    } else {
      ctx.fillStyle = radial(ctx, cx - r * 0.3 * s, cy - r * 0.4 * s, 1, r * 1.3 * s, [[0, '#7ae0a0'], [0.5, '#2f9a6a'], [1, '#1a5a4a']]);
      ctx.fill();
    }
  }
  if (!dark) {
    // a few violet grape bunches peeking out
    for (let i = 0; i < 3; i++) {
      const gx = x + lean + (rng() - 0.5) * 100 * s;
      const gy = top + (12 + rng() * 20) * s;
      for (const [ox, oy] of [[0, 0], [-4, -6], [4, -6], [0, -11], [-7, 1], [7, 1]] as [number, number][]) {
        ellipse(ctx, gx + ox * s, gy - oy * s, 4.2 * s, 4.2 * s);
        ctx.fillStyle = radial(ctx, gx + ox * s - 1.5 * s, gy - oy * s - 1.5 * s, 0.5, 5 * s, [[0, '#e0c0ff'], [0.5, '#9a5ae0'], [1, '#4a1a7a']]);
        ctx.fill();
      }
    }
  }
}

function jungleLayers(): LayerArt[] {
  const far = paintWorld(1800, 360, (ctx, w, h) => {
    const f = ridgeLine(w, 260, 140, 4, 501);
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 100, 0, h, [[0, '#3a7a8a'], [1, '#8ac0a8']]));
    // a waterfall far away
    const wx = w * 0.62;
    const wy = f(wx);
    ctx.fillStyle = linear(ctx, 0, wy - 120, 0, h, [[0, 'rgba(230,250,255,0.85)'], [1, 'rgba(200,240,255,0.2)']]);
    ctx.fillRect(wx - 9, wy - 110, 18, h - wy + 110);
    const f2 = ridgeLine(w, 300, 80, 7, 502);
    fillSilhouette(ctx, w, h, f2, linear(ctx, 0, 220, 0, h, [[0, '#2f6a6a'], [1, '#6aa890']]));
    // morning mist
    ctx.fillStyle = linear(ctx, 0, 230, 0, h, [[0, 'rgba(220,240,230,0)'], [1, 'rgba(220,240,230,0.55)']]);
    ctx.fillRect(0, 0, w, h);
  }, 1);
  const mid = paintWorld(1500, 360, (ctx, w, h) => {
    const rng = makeRng(511);
    const f = ridgeLine(w, 320, 30, 5, 511);
    for (let i = 0; i < 9; i++) {
      const x = (i / 9) * w + rng() * 70;
      const sc = 0.95 + rng() * 0.4;
      const seed = Math.floor(rng() * 1e9);
      wrapDraw(w, x, 110 * sc, (xx) => jungleTree(ctx, xx, f(xx) + 10, sc, makeRng(seed), true));
    }
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 280, 0, h, [[0, '#1e3a48'], [1, '#14283a']]));
  }, 1.5);
  const near = paintWorld(1300, 380, (ctx, w, h) => {
    const rng = makeRng(521);
    const f = ridgeLine(w, 340, 26, 5, 521);
    for (let i = 0; i < 5; i++) {
      const x = (i / 5) * w + rng() * 90;
      const sc = 1.45 + rng() * 0.4;
      const seed = Math.floor(rng() * 1e9);
      wrapDraw(w, x, 110 * sc, (xx) => jungleTree(ctx, xx, f(xx) + 8, sc, makeRng(seed), false));
    }
    fillSilhouette(ctx, w, h, f, linear(ctx, 0, 300, 0, h, [[0, '#2a6a4a'], [1, '#16402e']]));
    // glowing jungle flowers on the ridge
    for (let i = 0; i < 14; i++) {
      const x = rng() * w;
      const y = f(x) + 4;
      const c = rng() < 0.5 ? '255,140,220' : '140,240,255';
      wrapDraw(w, x, 16, (xx) => {
        ctx.fillStyle = radial(ctx, xx, y, 0.5, 16, [[0, `rgba(${c},0.95)`], [0.3, `rgba(${c},0.45)`], [1, `rgba(${c},0)`]]);
        ctx.fillRect(xx - 16, y - 16, 32, 32);
      });
    }
  }, 1.5);
  return [
    { canvas: far, w: 1800, h: 360, baseY: 30, parallax: 0.07, z: -90 },
    { canvas: mid, w: 1500, h: 360, baseY: -10, parallax: 0.24, z: -80 },
    { canvas: near, w: 1300, h: 380, baseY: -30, parallax: 0.48, z: -70 },
  ];
}

export function buildLayers(t: Theme): LayerArt[] {
  switch (t.id) {
    case 'meadow':
      return meadowLayers(t);
    case 'ridge':
      return ridgeLayers();
    case 'grove':
      return groveLayers();
    case 'peak':
      return peakLayers();
    case 'factory':
      return factoryLayers();
    case 'jungle':
      return jungleLayers();
  }
}

/** Big rotating gear for the factory background. */
export function paintGear(r: number, teeth: number, color: string): HTMLCanvasElement {
  return paintWorld(r * 2 + 8, r * 2 + 8, (ctx) => {
    const c = r + 4;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = (i / (teeth * 2)) * Math.PI * 2;
      const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
      const rr = i % 2 ? r : r * 0.84;
      ctx.lineTo(c + Math.cos(a0) * rr, c + Math.sin(a0) * rr);
      ctx.lineTo(c + Math.cos(a1) * rr, c + Math.sin(a1) * rr);
    }
    ctx.closePath();
    fillOutline(ctx, radial(ctx, c - r * 0.3, c - r * 0.3, 1, r * 1.3, [[0, shade(color, 0.25)], [1, shade(color, -0.35)]]), OUTLINE, 2);
    ellipse(ctx, c, c, r * 0.6, r * 0.6);
    ctx.lineWidth = r * 0.06;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, c + Math.cos(a) * r * 0.38, c + Math.sin(a) * r * 0.38, r * 0.11, r * 0.11);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();
    }
    ellipse(ctx, c, c, r * 0.16, r * 0.16);
    fillOutline(ctx, shade(color, 0.3), OUTLINE, 1.6);
  }, 1.5);
}
