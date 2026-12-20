// Procedural terrain textures per theme: tileable ground bodies, grass/top strips, cliff edges,
// boulders, floating platforms, conveyor belts, crumbling blocks, rafts and hooks.
import { blob, cel, ellipsePath, glint, inkLine, type Tones } from './cel';
import { FINISH, sprite } from './finish';
import type { Theme } from '../themes';
import {
  OUTLINE,
  clipped,
  ellipse,
  fillOutline,
  gloss,
  hash2,
  hexToRgb,
  linear,
  makeCanvas,
  mix,
  noise2,
  paintWorld,
  radial,
  roundRect,
  shade,
  smoothPath,
  type Ctx,
} from '../paint';
import { makeRng } from '../../sim/rng';

export const TILE_W = 128;
export const BODY_H = 256;
export const TOP_H = 40; // strip from y = +10 (above) to -30 (overhang)

/** Draw something wrapped horizontally so the texture tiles seamlessly. */
function wrap(w: number, x: number, r: number, draw: (x: number) => void): void {
  draw(x);
  if (x - r < 0) draw(x + w);
  if (x + r > w) draw(x - w);
}

export function paintGroundBody(t: Theme, seed: number): HTMLCanvasElement {
  return paintWorld(TILE_W, BODY_H, (ctx, w, h) => {
    const rng = makeRng(seed);
    const [d0, d1, d2] = t.dirt;
    ctx.fillStyle = linear(ctx, 0, 0, 0, h, [[0, d0], [0.35, d1], [1, d2]]);
    ctx.fillRect(0, 0, w, h);
    // strata bands
    for (let i = 0; i < 6; i++) {
      const y0 = 30 + i * 38 + rng() * 10;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 0; x <= w; x += 8) {
        const yy = y0 + Math.sin((x / w) * Math.PI * 2 * (1 + (i % 2)) + i) * 4;
        ctx.lineTo(x, yy);
      }
      ctx.lineTo(w, y0 + 16);
      ctx.lineTo(0, y0 + 16);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.04)';
      ctx.fill();
    }
    // speckles
    for (let i = 0; i < 260; i++) {
      const x = rng() * w;
      const y = rng() * h;
      ctx.fillStyle = rng() < 0.5 ? shade(d0, 0.15, 0.5) : shade(d2, -0.2, 0.5);
      ellipse(ctx, x, y, 0.6 + rng() * 1.2, 0.5 + rng() * 0.9);
      ctx.fill();
    }
    // stones
    const stones = t.id === 'factory' ? 0 : 14;
    for (let i = 0; i < stones; i++) {
      const x = rng() * w;
      const y = 26 + rng() * (h - 40);
      const rx = 4 + rng() * 8;
      const ry = rx * (0.55 + rng() * 0.3);
      const rot = rng() * Math.PI;
      wrap(w, x, rx + 2, (xx) => {
        ellipse(ctx, xx, y, rx, ry, rot);
        fillOutline(ctx, radial(ctx, xx - rx * 0.3, y - ry * 0.3, 0.5, rx * 1.3, [[0, t.stone[0]], [0.6, t.stone[1]], [1, t.stone[2]]]), shade(d2, -0.35), 0.9);
      });
    }
    if (t.id === 'meadow' || t.id === 'grove') {
      // roots
      ctx.strokeStyle = shade(d2, -0.1, 0.7);
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        let x = rng() * w;
        let y = 8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 6; k++) {
          x += (rng() - 0.5) * 10;
          y += 5 + rng() * 5;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    if (t.id === 'ridge' || t.id === 'peak') {
      // glowing magma veins
      for (let i = 0; i < 4; i++) {
        let x = rng() * w;
        let y = 60 + rng() * 140;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 7; k++) {
          x += 4 + rng() * 8;
          y += (rng() - 0.5) * 12;
          ctx.lineTo(x % w, y);
        }
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,120,30,0.25)';
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255,200,80,0.6)';
        ctx.stroke();
      }
    }
    if (t.id === 'factory') {
      // steel wall panels with rivets
      for (let px = 0; px < w; px += 64) {
        for (let py = 14; py < h; py += 56) {
          roundRect(ctx, px + 2, py, 60, 52, 3);
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.stroke();
          for (const [rx, ry] of [[6, 5], [56, 5], [6, 47], [56, 47]]) {
            ellipse(ctx, px + rx, py + ry, 1.6, 1.6);
            ctx.fillStyle = '#8a96a8';
            ctx.fill();
          }
        }
      }
    }
    // darken toward the bottom so the deep ground feels solid
    ctx.fillStyle = linear(ctx, 0, h * 0.4, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]);
    ctx.fillRect(0, 0, w, h);
  }, 2);
}

/** Top strip: grass, dry grass, ash crust or a steel floor plate depending on theme. */
export function paintGroundTop(t: Theme, seed: number): HTMLCanvasElement {
  return paintWorld(TILE_W, TOP_H, (ctx, w) => {
    const rng = makeRng(seed);
    const [g0, g1, g2] = t.grass;
    const surface = 10; // y of the walkable line inside this canvas (canvas y grows down)
    if (t.id === 'factory') {
      // steel plate
      ctx.fillStyle = linear(ctx, 0, surface - 2, 0, surface + 16, [[0, '#c4ccd8'], [0.25, '#8a96a8'], [1, '#4a5466']]);
      ctx.fillRect(0, surface - 2, w, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(0, surface - 2, w, 1.4);
      // tread pattern
      for (let x = 4; x < w; x += 12) {
        for (let y = surface + 2; y < surface + 12; y += 6) {
          ctx.save();
          ctx.translate(x + ((y / 6) % 2) * 6, y);
          ctx.rotate(0.6);
          roundRect(ctx, -3, -0.8, 6, 1.6, 0.8);
          ctx.fillStyle = 'rgba(30,34,44,0.45)';
          ctx.fill();
          ctx.restore();
        }
      }
      // hazard stripe lip
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, surface + 16, w, 5);
      ctx.clip();
      for (let x = -10; x < w + 10; x += 10) {
        ctx.fillStyle = (x / 10) % 2 === 0 ? '#ffcf1f' : '#1d1a24';
        ctx.beginPath();
        ctx.moveTo(x, surface + 21);
        ctx.lineTo(x + 5, surface + 16);
        ctx.lineTo(x + 10, surface + 16);
        ctx.lineTo(x + 5, surface + 21);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, surface + 21, w, 1.5);
      return;
    }
    // turf body that overhangs the dirt with a scalloped lower edge
    ctx.beginPath();
    ctx.moveTo(0, surface - 1);
    ctx.lineTo(w, surface - 1);
    const scallop = t.id === 'peak' ? 10 : 8;
    const n = Math.round(w / scallop);
    for (let i = n; i >= 0; i--) {
      const x = (i / n) * w;
      const depth = surface + 9 + (hash2(i % n, 3, seed) * 7 + ((i % n) % 2) * 3);
      ctx.lineTo(x, depth);
    }
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, surface, 0, surface + 18, [[0, g1], [1, g2]]);
    ctx.fill();
    // outline only the scalloped lower edge (stroking the closed path would draw seams at the tile ends)
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * w;
      const depth = surface + 9 + (hash2(i % n, 3, seed) * 7 + ((i % n) % 2) * 3);
      if (i === 0) ctx.moveTo(x - 0.5, depth);
      else ctx.lineTo(x, depth);
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = shade(g2, -0.4);
    ctx.stroke();
    // top highlight band
    ctx.fillStyle = linear(ctx, 0, surface - 1, 0, surface + 4, [[0, g0], [1, g1]]);
    ctx.fillRect(0, surface - 1, w, 4);
    // blades sticking up above the surface
    const blades = t.id === 'peak' ? 18 : t.id === 'ridge' ? 30 : 60;
    for (let i = 0; i < blades; i++) {
      const x = rng() * w;
      const hgt = 3 + rng() * (t.id === 'ridge' ? 7 : 6);
      const lean = (rng() - 0.5) * 4;
      wrap(w, x, 4, (xx) => {
        ctx.beginPath();
        ctx.moveTo(xx - 1.4, surface + 1);
        ctx.quadraticCurveTo(xx + lean * 0.5, surface - hgt * 0.5, xx + lean, surface - hgt);
        ctx.quadraticCurveTo(xx + lean * 0.3, surface - hgt * 0.4, xx + 1.4, surface + 1);
        ctx.closePath();
        ctx.fillStyle = rng() < 0.5 ? g0 : mix(g0, g1, 0.5);
        ctx.fill();
      });
    }
    // flowers and details
    if (t.id === 'meadow') {
      const colors = ['#ffffff', '#ffd23f', '#ff7aa8', '#9ad0ff'];
      for (let i = 0; i < 7; i++) {
        const x = rng() * w;
        const c = colors[Math.floor(rng() * colors.length)];
        wrap(w, x, 4, (xx) => {
          ctx.beginPath();
          ctx.moveTo(xx, surface + 1);
          ctx.lineTo(xx, surface - 5);
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = g2;
          ctx.stroke();
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            ellipse(ctx, xx + Math.cos(a) * 1.5, surface - 6 + Math.sin(a) * 1.5, 1.2, 1.2);
            ctx.fillStyle = c;
            ctx.fill();
          }
          ellipse(ctx, xx, surface - 6, 0.9, 0.9);
          ctx.fillStyle = '#ffb02e';
          ctx.fill();
        });
      }
    } else if (t.id === 'grove') {
      for (let i = 0; i < 12; i++) {
        const x = rng() * w;
        const y = surface + rng() * 8;
        wrap(w, x, 3, (xx) => {
          ellipse(ctx, xx, y, 1.8, 1.1, rng() * 3);
          ctx.fillStyle = rng() < 0.5 ? '#ffc2d8' : '#ff8fb8';
          ctx.fill();
        });
      }
    } else if (t.id === 'peak' || t.id === 'ridge') {
      for (let i = 0; i < 8; i++) {
        const x = rng() * w;
        wrap(w, x, 4, (xx) => {
          ellipse(ctx, xx, surface + 2 + rng() * 4, 2 + rng() * 2.5, 1.4 + rng() * 1.2);
          ctx.fillStyle = shade(t.stone[1], rng() * 0.2);
          ctx.fill();
        });
      }
    }
  }, 3);
}

/** Cliff edge overlay for the open ends of ground segments. Side = -1 (left end) or 1 (right end). */
export function paintEdge(t: Theme, side: -1 | 1): HTMLCanvasElement {
  return paintWorld(30, BODY_H + 12, (ctx, w, h) => {
    const top = 12;
    ctx.save();
    if (side === 1) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    // darker rim that suggests the cliff curving away
    ctx.fillStyle = linear(ctx, 0, 0, 22, 0, [[0, shade(t.dirt[2], -0.35, 0.95)], [0.5, shade(t.dirt[2], -0.1, 0.5)], [1, 'rgba(0,0,0,0)']]);
    ctx.fillRect(0, top + 4, 22, h);
    // outline along the cliff
    ctx.beginPath();
    ctx.moveTo(1, top);
    for (let y = top; y <= h; y += 12) ctx.lineTo(1 + Math.sin(y * 0.15) * 1.2, y);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    if (t.id !== 'factory') {
      // rounded turf corner
      ctx.beginPath();
      ctx.moveTo(14, top - 2);
      ctx.quadraticCurveTo(-1, top - 3, -1, top + 10);
      ctx.quadraticCurveTo(3, top + 20, 7, top + 15);
      ctx.quadraticCurveTo(10, top + 22, 14, top + 18);
      ctx.closePath();
      fillOutline(ctx, linear(ctx, 0, top - 3, 0, top + 20, [[0, t.grass[0]], [0.4, t.grass[1]], [1, t.grass[2]]]), shade(t.grass[2], -0.4), 1.2);
    } else {
      ctx.fillStyle = '#ffcf1f';
      ctx.fillRect(0, top - 2, 4, 30);
    }
    ctx.restore();
  }, 3);
}

/** A boulder (or a crate in the factory) painted to the given size. */
export function paintRock(t: Theme, w: number, h: number, seed: number): HTMLCanvasElement {
  const pad = 6;
  return paintWorld(w + pad * 2, h + pad * 2, (ctx) => {
    const rng = makeRng(seed);
    if (t.id === 'factory') {
      roundRect(ctx, pad, pad, w, h, 4);
      fillOutline(ctx, linear(ctx, 0, pad, 0, pad + h, [[0, '#e0a060'], [1, '#8a4f1e']]), OUTLINE, 2);
      ctx.strokeStyle = 'rgba(70,30,10,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad + 4, pad + 4);
      ctx.lineTo(pad + w - 4, pad + h - 4);
      ctx.moveTo(pad + w - 4, pad + 4);
      ctx.lineTo(pad + 4, pad + h - 4);
      ctx.stroke();
      roundRect(ctx, pad + 2, pad + 2, w - 4, h - 4, 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad + w / 2 - 8, pad + h / 2 - 6);
      ctx.quadraticCurveTo(pad + w / 2 + 10, pad + h / 2 - 4, pad + w / 2 + 6, pad + h / 2 + 8);
      ctx.quadraticCurveTo(pad + w / 2 + 2, pad + h / 2, pad + w / 2 - 8, pad + h / 2 - 6);
      fillOutline(ctx, '#ffd21f', OUTLINE, 1.2);
      return;
    }
    const pts: [number, number][] = [];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1)) * Math.PI; // top half arc from left to right
      const rx = w / 2;
      const ry = h;
      const jitter = 0.86 + rng() * 0.18;
      pts.push([pad + w / 2 + Math.cos(a) * rx * jitter, pad + h + Math.sin(a) * ry * jitter]);
    }
    pts.push([pad + w + 1, pad + h + 4]);
    pts.push([pad - 1, pad + h + 4]);
    const path = () => smoothPath(ctx, pts);
    path();
    fillOutline(ctx, radial(ctx, pad + w * 0.35, pad + h * 0.3, 1, Math.max(w, h), [[0, t.stone[0]], [0.55, t.stone[1]], [1, t.stone[2]]]), OUTLINE, 2);
    clipped(ctx, path, () => {
      // facets and cracks
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const x = pad + w * (0.2 + rng() * 0.6);
        ctx.moveTo(x, pad + h * (0.2 + rng() * 0.2));
        ctx.lineTo(x + (rng() - 0.5) * 12, pad + h * (0.5 + rng() * 0.3));
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.stroke();
      }
      for (let i = 0; i < 18; i++) {
        ellipse(ctx, pad + rng() * w, pad + rng() * h, 0.8 + rng(), 0.6 + rng() * 0.8);
        ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)';
        ctx.fill();
      }
      if (t.id === 'meadow' || t.id === 'grove') {
        // moss cap
        ctx.beginPath();
        ctx.moveTo(pad, pad + h * 0.35);
        for (let x = 0; x <= w; x += 4) ctx.lineTo(pad + x, pad + h * (0.18 + 0.12 * noise2(x * 0.15, 1, seed)) + 2);
        ctx.lineTo(pad + w, pad - 4);
        ctx.lineTo(pad, pad - 4);
        ctx.closePath();
        ctx.fillStyle = linear(ctx, 0, pad, 0, pad + h * 0.4, [[0, t.grass[0]], [1, t.grass[1]]]);
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (t.id === 'ridge' || t.id === 'peak') {
        ctx.fillStyle = linear(ctx, 0, pad + h * 0.6, 0, pad + h, [[0, 'rgba(255,90,20,0)'], [1, 'rgba(255,110,30,0.35)']]);
        ctx.fillRect(0, 0, w + pad * 2, h + pad * 2);
      }
    });
    gloss(ctx, pad + w * 0.3, pad + h * 0.28, w * 0.16, h * 0.08, -0.4, 0.35);
  }, 3);
}

/** Floating one-way platform, painted to width. Canvas w x 44; walkable top line at y = 8. */
export function paintPlatform(t: Theme, w: number, seed: number): HTMLCanvasElement {
  const pad = 6;
  const W = w + pad * 2;
  return paintWorld(W, 48, (ctx) => {
    const rng = makeRng(seed);
    const top = 8;
    const x0 = pad;
    switch (t.platform) {
      case 'wood':
      case 'blossom': {
        // floating turf island with a rooty dirt underside
        ctx.beginPath();
        ctx.moveTo(x0 - 2, top + 4);
        ctx.quadraticCurveTo(x0 + w * 0.2, top + 30, x0 + w * 0.5, top + 34);
        ctx.quadraticCurveTo(x0 + w * 0.8, top + 30, x0 + w + 2, top + 4);
        ctx.closePath();
        fillOutline(ctx, linear(ctx, 0, top, 0, top + 34, [[0, t.dirt[0]], [1, t.dirt[2]]]), OUTLINE, 1.8);
        for (let i = 0; i < w / 14; i++) {
          ellipse(ctx, x0 + 6 + rng() * (w - 12), top + 8 + rng() * 12, 2 + rng() * 2.5, 1.4 + rng() * 1.5);
          ctx.fillStyle = shade(t.stone[1], rng() * 0.2, 0.9);
          ctx.fill();
        }
        // hanging roots
        ctx.strokeStyle = shade(t.dirt[2], -0.2);
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 4; i++) {
          const x = x0 + w * (0.25 + rng() * 0.5);
          ctx.beginPath();
          ctx.moveTo(x, top + 22);
          ctx.quadraticCurveTo(x + (rng() - 0.5) * 8, top + 30, x + (rng() - 0.5) * 6, top + 38);
          ctx.stroke();
        }
        // turf
        roundRect(ctx, x0 - 3, top - 2, w + 6, 10, 5);
        fillOutline(ctx, linear(ctx, 0, top - 2, 0, top + 8, [[0, t.grass[0]], [1, t.grass[1]]]), shade(t.grass[2], -0.4), 1.4);
        for (let i = 0; i < w / 4; i++) {
          const x = x0 + rng() * w;
          ctx.beginPath();
          ctx.moveTo(x - 1, top);
          ctx.lineTo(x + (rng() - 0.5) * 2, top - 3 - rng() * 3);
          ctx.lineTo(x + 1, top);
          ctx.fillStyle = t.grass[0];
          ctx.fill();
        }
        if (t.platform === 'blossom') {
          for (let i = 0; i < w / 10; i++) {
            const x = x0 + rng() * w;
            ellipse(ctx, x, top + rng() * 4, 1.8, 1.2, rng() * 3);
            ctx.fillStyle = rng() < 0.5 ? '#ffd0e0' : '#ff8fb8';
            ctx.fill();
          }
        } else {
          for (let i = 0; i < w / 40; i++) {
            const x = x0 + 8 + rng() * (w - 16);
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2;
              ellipse(ctx, x + Math.cos(a) * 1.5, top - 4 + Math.sin(a) * 1.5, 1.2, 1.2);
              ctx.fillStyle = rng() < 0.5 ? '#ffffff' : '#ffd23f';
              ctx.fill();
            }
          }
        }
        break;
      }
      case 'stone':
      case 'basalt': {
        const c = t.stone;
        ctx.beginPath();
        ctx.moveTo(x0, top);
        ctx.lineTo(x0 + w, top);
        ctx.lineTo(x0 + w - 4, top + 14);
        for (let x = w - 8; x > 8; x -= 10) ctx.lineTo(x0 + x, top + 16 + rng() * 10);
        ctx.lineTo(x0 + 4, top + 14);
        ctx.closePath();
        fillOutline(ctx, linear(ctx, 0, top, 0, top + 26, [[0, c[0]], [0.5, c[1]], [1, c[2]]]), OUTLINE, 1.8);
        ctx.fillStyle = shade(c[0], 0.25);
        ctx.fillRect(x0 + 1, top, w - 2, 2.4);
        for (let x = 20; x < w; x += 22 + rng() * 14) {
          ctx.beginPath();
          ctx.moveTo(x0 + x, top + 2);
          ctx.lineTo(x0 + x + (rng() - 0.5) * 6, top + 13);
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.stroke();
        }
        if (t.platform === 'basalt') {
          ctx.beginPath();
          ctx.moveTo(x0 + 6, top + 12);
          ctx.lineTo(x0 + w - 6, top + 12);
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = 'rgba(255,110,30,0.55)';
          ctx.stroke();
        }
        break;
      }
      case 'steel': {
        roundRect(ctx, x0, top, w, 14, 2);
        fillOutline(ctx, linear(ctx, 0, top, 0, top + 14, [[0, '#d0d8e4'], [0.3, '#8a96a8'], [1, '#4a5466']]), OUTLINE, 1.8);
        // grate holes
        ctx.save();
        roundRect(ctx, x0 + 3, top + 4, w - 6, 7, 1);
        ctx.clip();
        ctx.fillStyle = 'rgba(20,24,32,0.75)';
        for (let x = 0; x < w; x += 7) ctx.fillRect(x0 + 4 + x, top + 4.5, 4, 6);
        ctx.restore();
        // support truss
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        for (let x = 10; x < w - 6; x += 26) {
          ctx.beginPath();
          ctx.moveTo(x0 + x, top + 14);
          ctx.lineTo(x0 + x + 10, top + 24);
          ctx.lineTo(x0 + x + 20, top + 14);
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#ffcf1f';
        ctx.beginPath();
        ctx.moveTo(x0 + 2, top + 1.2);
        ctx.lineTo(x0 + w - 2, top + 1.2);
        ctx.stroke();
        break;
      }
    }
  }, 3);
}

/** Conveyor belt tile (scrolls). 64 x 22 units. */
export function paintBelt(): HTMLCanvasElement {
  // (tiles horizontally every 64 units: every mark repeats on a 16-unit pitch)
  return paintWorld(64, 22, (ctx, w, h) => {
    // the rubber belt: dark, with a lit top lip and cleats
    ctx.fillStyle = linear(ctx, 0, 0, 0, 7, [[0, '#4a4e5c'], [1, '#262830']]);
    ctx.fillRect(0, 0, w, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 0, w, 0.8);
    for (let x = 0; x < w; x += 16) {
      // a raised cleat: lit face, shaded back, and a yellow paint mark worn at the edges
      ctx.fillStyle = '#5a5e6c';
      ctx.beginPath();
      ctx.moveTo(x + 1, 0.6);
      ctx.lineTo(x + 7, 0.6);
      ctx.lineTo(x + 5.5, 5);
      ctx.lineTo(x + 2.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 1.5, 0.8, 5, 0.8);
      ctx.fillStyle = '#f0b828';
      ctx.fillRect(x + 2.5, 1.6, 3, 1.5);
      ctx.fillStyle = 'rgba(255,240,160,0.7)';
      ctx.fillRect(x + 2.5, 1.6, 3, 0.5);
    }
    ctx.fillStyle = '#18161e';
    ctx.fillRect(0, 6.2, w, 1.8);
    // the frame behind the rollers
    ctx.fillStyle = linear(ctx, 0, 8, 0, h, [[0, '#2e303a'], [1, '#18161e']]);
    ctx.fillRect(0, 8, w, h - 8);
    // rollers: brushed steel cylinders end-on, lit upper left, with a hub and a spoke
    for (let x = 8; x < w; x += 16) {
      ctx.fillStyle = '#18161e';
      ctx.beginPath();
      ctx.arc(x, 14, 6.3, 0, Math.PI * 2);
      ctx.fill();
      cel(ctx, ellipsePath(x, 14, 5.4, 5.4), x, 14, 5.4, { light: '#e0e6f0', mid: '#8a94a8', dark: '#4a5266', ink: '#22202e' }, { shadow: 0.4, light: 0.3, line: 0 });
      ctx.strokeStyle = 'rgba(34,32,46,0.5)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(x, 14, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#2e303a';
      ctx.beginPath();
      ctx.arc(x, 14, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c8ccd8';
      ctx.fillRect(x - 0.3, 10.6, 0.6, 2.2);
      glint(ctx, x - 2, 11.8, 1.2, 0.8, -0.6);
    }
  }, 4);
}

export function paintCrumble(t: Theme, w: number, seed: number, cracked: boolean): HTMLCanvasElement {
  return paintWorld(w + 8, 30, (ctx) => {
    const rng = makeRng(seed);
    const x0 = 4;
    if (t.id === 'factory') {
      roundRect(ctx, x0, 2, w, 20, 2);
      fillOutline(ctx, linear(ctx, 0, 2, 0, 22, [[0, '#e0a060'], [1, '#8a4f1e']]), OUTLINE, 1.8);
      for (let x = 12; x < w; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x0 + x, 3);
        ctx.lineTo(x0 + x, 21);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(70,30,10,0.5)';
        ctx.stroke();
      }
    } else {
      roundRect(ctx, x0, 2, w, 20, 4);
      fillOutline(ctx, linear(ctx, 0, 2, 0, 22, [[0, shade(t.stone[0], 0.05)], [1, t.stone[2]]]), OUTLINE, 1.8);
      ctx.fillStyle = shade(t.stone[0], 0.3);
      ctx.fillRect(x0 + 2, 2.5, w - 4, 2);
    }
    if (cracked) {
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = OUTLINE;
      for (let i = 0; i < 3; i++) {
        let x = x0 + w * (0.2 + i * 0.3) + rng() * 6;
        let y = 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        while (y < 20) {
          x += (rng() - 0.5) * 8;
          y += 4;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }, 3);
}

/** Moving platform visuals: leaf raft, stone raft or crane hook platform. */
export function paintMoverBody(t: Theme, style: string, w: number): HTMLCanvasElement {
  return sprite(w + 12, 34, (ctx) => {
    const x0 = 6;
    const top = 8;
    if (t.id === 'ridge' && style !== 'leaf') {
        // a slab of basalt: an ash-crusted top, cel-shaded flanks, magma glowing in the cracks below
        const slab = blob([
          [x0 - 2, top + 3],
          [x0 + w * 0.3, top - 1],
          [x0 + w * 0.7, top],
          [x0 + w + 2, top + 3],
          [x0 + w - 4, top + 14],
          [x0 + w * 0.62, top + 22],
          [x0 + w * 0.3, top + 21],
          [x0 + 4, top + 14],
        ]);
        cel(
          ctx,
          slab,
          x0 + w / 2,
          top + 10,
          24,
          { light: '#a08680', mid: '#76605e', dark: '#40302e', ink: '#1e1016' },
          { shadow: 0.35, light: 0, line: 1.6, texture: 0.3 },
        );
        ctx.save();
        ctx.clip(slab);
        ctx.fillStyle = '#c8b2a6';
        ctx.fillRect(x0 - 4, top - 4, w + 10, 6.5);
        ctx.fillStyle = '#857070';
        ctx.fillRect(x0 - 4, top + 2.5, w + 10, 1.6);
        ctx.restore();
        ctx.strokeStyle = '#ff8a2e';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        for (const k of [0.3, 0.62]) {
          ctx.beginPath();
          ctx.moveTo(x0 + w * k, top + 9);
          ctx.lineTo(x0 + w * k + 4, top + 14);
          ctx.lineTo(x0 + w * k + 1, top + 19);
          ctx.stroke();
        }
        return;
      }
    if (style === 'leaf') {
      // a broad leaf, cupped: lit along its upper face, a shaded underside, a midrib and veins, a
      // curled tip, and a blossom resting on it
      const LEAF: Tones = { light: '#b4ec8a', mid: '#5ab85a', dark: '#2a7a44', ink: '#123a24' };
      const leaf = new Path2D();
      leaf.moveTo(x0 - 4, top + 4);
      leaf.bezierCurveTo(x0 + w * 0.2, top - 5, x0 + w * 0.75, top - 6, x0 + w + 6, top + 1);
      leaf.quadraticCurveTo(x0 + w + 3, top + 4, x0 + w, top + 5);
      leaf.bezierCurveTo(x0 + w * 0.7, top + 19, x0 + w * 0.25, top + 18, x0 - 4, top + 4);
      leaf.closePath();
      cel(ctx, leaf, x0 + w / 2, top + 4, w * 0.5, LEAF, { shadow: 0.35, light: 0.22, line: 1.6, texture: 0.25, seed: w });
      ctx.save();
      ctx.clip(leaf);
      // the cupped underside in shade
      ctx.fillStyle = 'rgba(18,58,36,0.35)';
      ctx.beginPath();
      ctx.moveTo(x0 - 4, top + 5);
      ctx.quadraticCurveTo(x0 + w * 0.5, top + 6, x0 + w + 4, top + 3);
      ctx.lineTo(x0 + w + 4, top + 22);
      ctx.lineTo(x0 - 4, top + 22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      inkLine(ctx, [[x0 - 2, top + 4.2], [x0 + w * 0.5, top + 2.4], [x0 + w + 3, top + 2.2]], 'rgba(230,255,200,0.7)', 1.1);
      for (let i = 1; i < 7; i++) {
        const x = x0 + (w * i) / 7;
        const y = top + 3.2 - Math.sin((i / 7) * Math.PI) * 1.4;
        inkLine(ctx, [[x, y], [x + 3, y - 2.2], [x + 6.5, y - 3]], 'rgba(210,250,170,0.45)', 0.7);
        inkLine(ctx, [[x, y + 0.6], [x + 3, y + 3.6], [x + 6, y + 6]], 'rgba(18,58,36,0.4)', 0.7);
      }
      // the blossom
      const bx = x0 + w * 0.8;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const petal = ellipsePath(bx + Math.cos(a) * 2.4, top - 0.5 + Math.sin(a) * 1.6, 2.2, 1.5);
        cel(ctx, petal, bx, top - 1, 3, { light: '#fff0f6', mid: '#ffc2d8', dark: '#e07aa4', ink: '#7a2a4a' }, { shadow: 0.3, light: 0.3, line: 0.8 });
      }
      glint(ctx, bx, top - 0.5, 1.1, 1, 0, '#ffe890');
    } else if (style === 'cloud') {
      // a small cloud to ride: puffs lit on their crowns, cool beneath
      const CLOUD: Tones =
        t.id === 'caverns'
          ? { light: '#fff4fb', mid: '#f8c8e4', dark: '#c88ab8', ink: '#7a3a6a' }
          : { light: '#ffffff', mid: '#e8eef8', dark: '#a8b8dc', ink: '#4a5a8a' };
      const n = Math.max(3, Math.round(w / 16));
      const puffs: [number, number, number][] = [];
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        puffs.push([x0 + u * w, top + 7 - Math.sin(u * Math.PI) * 3, 6 + Math.sin(u * Math.PI) * 3]);
      }
      const cloud = new Path2D();
      for (const [cx, cy, r] of puffs) {
        cloud.moveTo(cx + r, cy);
        cloud.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2);
      }
      cloud.roundRect(x0 - 2, top + 5, w + 4, 9, 4.5);
      // (the ink goes down first and the fill over it, so only the outer silhouette stays inked)
      ctx.strokeStyle = CLOUD.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke(cloud);
      cel(ctx, cloud, x0 + w / 2, top + 6, w * 0.45, CLOUD, { shadow: 0.35, light: 0.3, line: 0 });
      for (const [cx, cy, r] of puffs) glint(ctx, cx - r * 0.35, cy - r * 0.45, r * 0.35, r * 0.18, -0.3, 'rgba(255,255,255,0.8)');
    } else if (style === 'raft') {
      // a riveted iron pallet riding on a glowing thruster strip
      const IRON: Tones = { light: '#b8bcc8', mid: '#7a7e8e', dark: '#4a4c5a', ink: '#22202e' };
      const deck = new Path2D();
      deck.roundRect(x0, top, w, 11, 3);
      cel(ctx, deck, x0 + w / 2, top + 5, w * 0.4, IRON, { shadow: 0.35, light: 0.25, line: 1.6, texture: 0.4, seed: w });
      ctx.fillStyle = 'rgba(34,32,46,0.6)';
      ctx.fillRect(x0 + 2, top + 4.5, w - 4, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x0 + 2, top + 5.5, w - 4, 0.6);
      for (let x = x0 + 5; x < x0 + w - 3; x += 10) {
        glint(ctx, x, top + 2.5, 0.9, 0.9, 0, '#e8ecf4');
        glint(ctx, x, top + 8, 0.9, 0.9, 0, '#c8ccd8');
      }
      const jet = ctx.createLinearGradient(0, top + 11, 0, top + 20);
      jet.addColorStop(0, 'rgba(255,200,90,0.95)');
      jet.addColorStop(0.4, 'rgba(255,120,30,0.55)');
      jet.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = jet;
      ctx.beginPath();
      ctx.moveTo(x0 + 6, top + 11);
      ctx.lineTo(x0 + w - 6, top + 11);
      ctx.lineTo(x0 + w - 10, top + 20);
      ctx.lineTo(x0 + 10, top + 20);
      ctx.closePath();
      ctx.fill();
      const nozzle = new Path2D();
      nozzle.roundRect(x0 + 5, top + 10, w - 10, 2.6, 1.2);
      cel(ctx, nozzle, x0 + w / 2, top + 11, 6, { light: '#fff0b0', mid: '#ffb040', dark: '#c05a18', ink: '#5a2008' }, { shadow: 0.2, light: 0.4, line: 0.8 });
    } else {
      // a lift deck in hazard yellow steel: a lit top lip, rivets, a striped kick plate
      const STEEL: Tones = { light: '#fff0a0', mid: '#f0b828', dark: '#a86a10', ink: '#3a2208' };
      const deck = new Path2D();
      deck.roundRect(x0, top, w, 14, 2.5);
      cel(ctx, deck, x0 + w / 2, top + 6, w * 0.4, STEEL, { shadow: 0.3, light: 0.25, line: 1.6, texture: 0.3, seed: w });
      ctx.save();
      const plate = new Path2D();
      plate.roundRect(x0 + 2, top + 8, w - 4, 4, 1);
      ctx.clip(plate);
      ctx.fillStyle = '#2a2430';
      ctx.fillRect(x0, top + 8, w, 4);
      for (let x = -10; x < w + 10; x += 8) {
        ctx.fillStyle = '#ffcf1f';
        ctx.beginPath();
        ctx.moveTo(x0 + x, top + 12);
        ctx.lineTo(x0 + x + 4, top + 8);
        ctx.lineTo(x0 + x + 8, top + 8);
        ctx.lineTo(x0 + x + 4, top + 12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x0, top + 8, w, 1);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x0 + 3, top + 1.2, w - 6, 0.9);
      for (let x = x0 + 5; x < x0 + w - 3; x += 12) glint(ctx, x, top + 4.5, 0.9, 0.9, 0, '#fff8d0');
    }
  }, FINISH.prop, 4);
}


export function paintChainLink(): HTMLCanvasElement {
  return sprite(8, 12, (ctx) => {
    // a forged oval link: dark ink, steel body, a lit arc on the upper left, a shadowed inner edge
    ctx.lineCap = 'round';
    roundRect(ctx, 1.5, 0.8, 5, 10.4, 2.5);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#2a2440';
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#7a8296';
    ctx.stroke();
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = '#c8d2e4';
    ctx.beginPath();
    ctx.moveTo(1.9, 8);
    ctx.lineTo(1.9, 3.2);
    ctx.quadraticCurveTo(2, 1.3, 4, 1.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42,36,64,0.6)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(6.2, 3);
    ctx.lineTo(6.2, 9);
    ctx.stroke();
  }, FINISH.pickup);
}

export function paintHook(): HTMLCanvasElement {
  return sprite(28, 30, (ctx) => {
    const STEEL: Tones = { light: '#d8e0ee', mid: '#8a94a8', dark: '#4a5266', ink: '#2a2440' };
    ctx.lineCap = 'round';
    // the hook: a forged bar curling round, ink under steel, with a lit spine and a shadowed belly
    const hook = (w: number, c: string) => {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(14, 4);
      ctx.lineTo(14, 12);
      ctx.quadraticCurveTo(14, 24, 6, 22);
      ctx.stroke();
    };
    hook(5.4, STEEL.ink);
    hook(3.6, STEEL.mid);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = STEEL.dark;
    ctx.beginPath();
    ctx.moveTo(15.2, 6);
    ctx.lineTo(15.2, 12.5);
    ctx.quadraticCurveTo(15, 23.5, 7, 23);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = STEEL.light;
    ctx.beginPath();
    ctx.moveTo(13, 5);
    ctx.lineTo(13, 12);
    ctx.quadraticCurveTo(13, 20, 8.5, 21);
    ctx.stroke();
    // the barb's point
    ctx.fillStyle = STEEL.light;
    ctx.beginPath();
    ctx.arc(6.2, 21.8, 1.1, 0, Math.PI * 2);
    ctx.fill();
    // the swivel block, with two rivets
    const block = new Path2D();
    block.roundRect(8, 0.5, 12, 6, 2);
    cel(ctx, block, 14, 3.5, 8, { light: '#8a94a8', mid: '#5a6478', dark: '#3a4256', ink: '#2a2440' }, { shadow: 0.35, light: 0.25, line: 1.2 });
    for (const x of [10.5, 17.5]) glint(ctx, x, 3.2, 0.9, 0.9, 0, '#e8eef8');
  }, FINISH.pickup);
}

export function paintSyrup(w: number): HTMLCanvasElement {
  return sprite(w + 10, 16, (ctx) => {
    // a sticky pool of syrup: amber, deeper at its heart, with a wet lit lip, bubbles and gloss
    const SYRUP: Tones = { light: '#ffc04a', mid: '#e08a0b', dark: '#8a4806', ink: '#4a2004' };
    const pool = new Path2D();
    // (a lumpy surface of humps 10 wide, ending inside the canvas with rounded lips)
    const n = Math.max(1, Math.round(w / 10));
    const step = w / n;
    pool.moveTo(3, 10.5);
    pool.quadraticCurveTo(3.5, 7.2, 5.5, 7);
    for (let i = 0; i < n; i++) pool.quadraticCurveTo(5.5 + step * (i + 0.5), 4 + (i % 2 ? 1 : -1), 5.5 + step * (i + 1), 7);
    pool.quadraticCurveTo(w + 7.5, 7.2, w + 7, 10.5);
    pool.quadraticCurveTo(w / 2 + 5, 16, 3, 10.5);
    pool.closePath();
    cel(ctx, pool, w / 2 + 5, 9, Math.max(8, w * 0.3), SYRUP, { shadow: 0.4, light: 0.15, line: 1.3 });
    ctx.save();
    ctx.clip(pool);
    ctx.fillStyle = 'rgba(120,50,4,0.35)';
    ctx.beginPath();
    ctx.ellipse(w / 2 + 5, 12, w * 0.4, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const rng = makeRng(w);
    for (let i = 0; i < Math.max(2, w / 18); i++) {
      const bx = 8 + rng() * (w - 6);
      const by = 8.5 + rng() * 3;
      const r = 0.7 + rng() * 1;
      ctx.strokeStyle = 'rgba(255,230,160,0.8)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.stroke();
      glint(ctx, bx - r * 0.35, by - r * 0.35, r * 0.3, r * 0.25, 0, '#fff8e0');
    }
    glint(ctx, w * 0.3, 7.2, w * 0.13, 1.1, 0, 'rgba(255,255,240,0.85)');
    glint(ctx, w * 0.75, 7.6, w * 0.07, 0.9, 0, 'rgba(255,255,240,0.75)');
  }, FINISH.pickup, 4);
}

/** Dark machinery pit for the factory gaps. */
/**
 * A bottomless gap. The factory shows its machinery far below; elsewhere it is a dark chasm in the
 * world's shadow colour with a faint glow (crystals, embers, moss light) deep down.
 */
export function paintPit(w: number, shadow?: string, glowColor?: string): HTMLCanvasElement {
  if (shadow && glowColor) {
    return paintWorld(w, 200, (ctx) => {
      ctx.fillStyle = linear(ctx, 0, 0, 0, 200, [[0, shade(shadow, 0.12)], [0.45, shadow], [1, shade(shadow, -0.6)]]);
      ctx.fillRect(0, 0, w, 200);
      const [r, g, b] = hexToRgb(glowColor);
      ctx.fillStyle = radial(ctx, w / 2, 200, 4, w * 0.7, [[0, `rgba(${r},${g},${b},0.35)`], [1, `rgba(${r},${g},${b},0)`]]);
      ctx.fillRect(0, 0, w, 200);
    }, 1);
  }
  return paintWorld(w, 200, (ctx) => {
    ctx.fillStyle = linear(ctx, 0, 0, 0, 200, [[0, '#2a1a10'], [0.4, '#120a06'], [1, '#050302']]);
    ctx.fillRect(0, 0, w, 200);
    // distant glow from the machines below
    ctx.fillStyle = radial(ctx, w / 2, 190, 4, w * 0.8, [[0, 'rgba(255,170,40,0.55)'], [1, 'rgba(255,120,20,0)']]);
    ctx.fillRect(0, 0, w, 200);
    // gear silhouettes
    const gear = (x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const rr = i % 2 ? r : r * 0.82;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(10,6,4,0.95)';
      ctx.fill();
    };
    gear(w * 0.3, 120, 34);
    gear(w * 0.72, 140, 26);
  }, 1);
}

/** Simple deterministic helper for the renderer. */
export function rngFor(seed: number): () => number {
  return makeRng(seed);
}

export function solidTexCanvas(color: string): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(4, 4);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 4, 4);
  return canvas;
}

export type { Ctx };

/** A twisted green vine segment (jungle swings use these instead of chain links). */
export function paintVineLink(): HTMLCanvasElement {
  return sprite(10, 12, (ctx) => {
    // two strands twisted round each other: each in ink, then its green, then a lit edge
    ctx.lineCap = 'round';
    const strand = (x0: number, xm: number, w: number, mid: string, lit: string) => {
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.quadraticCurveTo(xm, 6, x0, 12);
      };
      path();
      ctx.lineWidth = w + 1.4;
      ctx.strokeStyle = '#1e3a24';
      ctx.stroke();
      path();
      ctx.lineWidth = w;
      ctx.strokeStyle = mid;
      ctx.stroke();
      ctx.save();
      ctx.translate(-w * 0.22, 0);
      path();
      ctx.lineWidth = w * 0.35;
      ctx.strokeStyle = lit;
      ctx.stroke();
      ctx.restore();
    };
    strand(3, 8, 2.6, '#3e8a3a', '#8ad06a');
    strand(7, 2, 2.1, '#5aa846', '#b0e480');
  }, FINISH.pickup);
}

/** A knot of vine with two leaves, where Vooo's raft hangs. */
export function paintVineKnot(): HTMLCanvasElement {
  return sprite(28, 30, (ctx) => {
    const VINE: Tones = { light: '#8ad06a', mid: '#4a9a3a', dark: '#2a6a2c', ink: '#1e3a24' };
    const LEAF: Tones = { light: '#c4ec8a', mid: '#7ad05a', dark: '#3e8a3a', ink: '#1e3a24' };
    // two leaves splaying out under the knot, each with a midrib
    for (const [cx, rot] of [[7, 0.8], [21, -0.8]] as const) {
      const leaf = new Path2D();
      leaf.ellipse(cx, 16, 8, 4, rot, 0, Math.PI * 2);
      cel(ctx, leaf, cx, 16, 8, LEAF, { shadow: 0.35, light: 0.25, line: 1.3 });
      ctx.strokeStyle = 'rgba(30,58,36,0.55)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(rot) * 6.5, 16 - Math.sin(rot) * 6.5);
      ctx.lineTo(cx + Math.cos(rot) * 6.5, 16 + Math.sin(rot) * 6.5);
      ctx.stroke();
    }
    // the knot itself, wrapped twice
    cel(ctx, ellipsePath(14, 8, 6, 6), 14, 8, 6, VINE, { shadow: 0.4, light: 0.25, line: 1.5, texture: 0.3, seed: 3 });
    ctx.strokeStyle = VINE.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(9.5, 6);
    ctx.quadraticCurveTo(14, 9.5, 18.5, 6);
    ctx.moveTo(9, 10);
    ctx.quadraticCurveTo(14, 13, 19, 10);
    ctx.stroke();
  }, FINISH.pickup);
}

/** A tuft of canopy leaves that hides where a vine is tied to a branch above. */
export function paintCanopyTuft(): HTMLCanvasElement {
  return sprite(180, 80, (ctx) => {
    const rng = makeRng(77);
    const LEAVES: Tones[] = [
      { light: '#5aa04a', mid: '#2f7a3a', dark: '#1c5030', ink: '#102a1c' },
      { light: '#7ac25a', mid: '#3f9a46', dark: '#24683a', ink: '#102a1c' },
      { light: '#a0dc70', mid: '#56b45a', dark: '#2e7a40', ink: '#102a1c' },
    ];
    // leaf clumps from the back (darkest) to the front (lit), each a pointed leaf with a midrib
    for (let i = 0; i < 16; i++) {
      const x = 20 + rng() * 140;
      const y = 22 + rng() * 34;
      const rx = 22 + rng() * 10;
      const ry = 11 + rng() * 5;
      const rot = (rng() - 0.5) * 1.5;
      const tone = LEAVES[Math.min(2, Math.floor((i / 16) * 3))];
      const leaf = new Path2D();
      leaf.moveTo(x - rx * Math.cos(rot), y - rx * Math.sin(rot));
      leaf.quadraticCurveTo(x - ry * Math.sin(rot) * 1.6, y + ry * Math.cos(rot) * -1.6, x + rx * Math.cos(rot), y + rx * Math.sin(rot));
      leaf.quadraticCurveTo(x + ry * Math.sin(rot) * 1.6, y + ry * Math.cos(rot) * 1.6, x - rx * Math.cos(rot), y - rx * Math.sin(rot));
      cel(ctx, leaf, x, y, rx, tone, { shadow: 0.35, light: 0.2, line: 1.4, texture: 0.4, seed: i + 5 });
      ctx.strokeStyle = 'rgba(16,42,28,0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - rx * 0.8 * Math.cos(rot), y - rx * 0.8 * Math.sin(rot));
      ctx.lineTo(x + rx * 0.8 * Math.cos(rot), y + rx * 0.8 * Math.sin(rot));
      ctx.stroke();
    }
    // grape bunches hanging under the leaves
    const GRAPE: Tones = { light: '#c49aec', mid: '#8a4ac8', dark: '#5a2a8a', ink: '#2a1040' };
    for (let i = 0; i < 3; i++) {
      const x = 50 + i * 40 + rng() * 10;
      for (let k = 0; k < 5; k++) {
        const gx = x + (k % 2) * 7;
        const gy = 52 + Math.floor(k / 2) * 7;
        cel(ctx, ellipsePath(gx, gy, 4.5, 4.5), gx, gy, 4.5, GRAPE, { shadow: 0.4, light: 0.3, line: 1 });
        glint(ctx, gx - 1.4, gy - 1.6, 1, 0.8);
      }
    }
  }, FINISH.decor, 4);
}
