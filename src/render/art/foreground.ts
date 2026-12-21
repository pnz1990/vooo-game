// Foreground silhouettes: dark, soft shapes that pass in front of the play field, closer to the
// camera than Vooo. They frame the shot, sell the depth and keep the eye on the bright middle.
// Painted at low resolution on purpose: upscaled, they look out of focus like a real lens.
// Everything is kept to the bottom band of the strip (at most ~120 units tall on screen), so the silhouettes never hide anything Vooo needs to see.
import type { ThemeId } from '../../sim/types';
import { makeRng } from '../../sim/rng';
import { ellipse, linear, paintWorld, type Ctx } from '../paint';

export const FG_W = 1800;
export const FG_H = 300;

function blade(ctx: Ctx, x: number, base: number, h: number, bend: number, w: number): void {
  ctx.beginPath();
  ctx.moveTo(x - w, base);
  ctx.quadraticCurveTo(x - w * 0.4 + bend * 0.5, base - h * 0.6, x + bend, base - h);
  ctx.quadraticCurveTo(x + w * 0.4 + bend * 0.5, base - h * 0.6, x + w, base);
  ctx.closePath();
  ctx.fill();
}

/** A broad leaf on a short stalk rising from below the frame. */
function leaf(ctx: Ctx, x: number, h: number, tilt: number, w: number): void {
  ctx.save();
  ctx.translate(x, FG_H + 6);
  ctx.rotate(tilt * 0.5);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(tilt * 20, -h * 0.4, tilt * 30, -h * 0.55);
  ctx.stroke();
  ctx.translate(tilt * 30, -h * 0.55);
  ctx.rotate(tilt * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-w, -h * 0.15, -w * 0.8, -h * 0.4, 0, -h * 0.5);
  ctx.bezierCurveTo(w * 0.8, -h * 0.4, w, -h * 0.15, 0, 0);
  ctx.fill();
  ctx.restore();
}

/** A fern frond: an arching rib with paired leaflets shrinking toward the tip. */
function frond(ctx: Ctx, x: number, len: number, tilt: number): void {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    pts.push([x + tilt * len * 0.7 * u + tilt * len * 0.25 * u * u, FG_H + 4 - len * u * (1 - 0.45 * u * Math.abs(tilt))]);
  }
  ctx.lineWidth = 4;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  for (let i = 2; i < pts.length; i++) {
    const [px, py] = pts[i];
    const r = 14 * (1 - i / pts.length) + 4;
    ellipse(ctx, px - r * 0.8, py - 2, r, r * 0.4, -0.5);
    ctx.fill();
    ellipse(ctx, px + r * 0.8, py - 2, r, r * 0.4, 0.5);
    ctx.fill();
  }
}

function wrapX(x: number, r: number, draw: (x: number) => void): void {
  draw(x);
  if (x - r < 0) draw(x + FG_W);
  if (x + r > FG_W) draw(x - FG_W);
}

function grassClumps(ctx: Ctx, rng: () => number, n: number, maxH: number): void {
  for (let i = 0; i < n; i++) {
    const cx = rng() * FG_W;
    const k = 0.5 + rng();
    const blades = 6 + Math.floor(rng() * 8);
    const seeds = Array.from({ length: blades }, () => [rng(), rng(), rng()]);
    wrapX(cx, 90, (x) => {
      for (const [a, b, c] of seeds) blade(ctx, x + (a - 0.5) * 90 * k, FG_H + 4, (0.3 + b * 0.7) * maxH * k, (c - 0.5) * 60 * k, 3 + b * 4);
    });
  }
}

function mounds(ctx: Ctx, rng: () => number, height: number): void {
  ctx.beginPath();
  ctx.moveTo(0, FG_H);
  const ph = rng() * 6;
  for (let x = 0; x <= FG_W; x += 10) {
    const u = (x / FG_W) * Math.PI * 2;
    const y = FG_H - height * (0.35 + 0.35 * Math.sin(u * 3 + ph) * Math.sin(u * 2) + 0.3 * Math.max(0, Math.sin(u * 5 + ph * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FG_W, FG_H);
  ctx.closePath();
  ctx.fill();
}

export function paintForeground(id: ThemeId, shadow: string): HTMLCanvasElement {
  return paintWorld(FG_W, FG_H, (ctx) => {
    const rng = makeRng(9000 + id.length * 31);
    ctx.fillStyle = shadow;
    ctx.strokeStyle = shadow;
    ctx.lineCap = 'round';
    switch (id) {
      case 'rift': {
        // the Memory Rift floats above the sky: close to the lens, banks of golden cloud, as in
        // the concept painting (shade in warm peach beneath, sunlit cream on top)
        for (const [n, hBase, shadeC, litC] of [
          [9, 60, '#e0b48c', '#f8dcb4'],
          [12, 34, '#f0caa0', '#fff2dc'],
        ] as const) {
          for (let i = 0; i < n; i++) {
            const x = rng() * FG_W;
            const r = hBase * (0.7 + rng() * 0.6);
            wrapX(x, r * 3, (xx) => {
              ctx.fillStyle = shadeC;
              for (const [dx, dy, k] of [[-1.3, 0.3, 0.8], [0, 0, 1], [1.2, 0.25, 0.85], [0.5, -0.45, 0.7]]) {
                ctx.beginPath();
                ctx.arc(xx + dx * r, FG_H - r * 0.45 + dy * r, r * k, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = litC;
              for (const [dx, dy, k] of [[-1.4, 0.15, 0.6], [-0.15, -0.15, 0.8], [0.35, -0.6, 0.5]]) {
                ctx.beginPath();
                ctx.arc(xx + dx * r, FG_H - r * 0.45 + dy * r, r * k, 0, Math.PI * 2);
                ctx.fill();
              }
            });
          }
        }
        break;
      }
      case 'meadow': {
        // not black shapes here but shaded greenery, as in the concept painting: ferns and broad
        // leaves in a deep green body, then their sunlit faces in a lighter green, offset toward
        // the light (upper right)
        const plants = (body: boolean) => {
          const r = makeRng(9101);
          if (body) mounds(ctx, r, 46);
          else mounds(ctx, r, 0);
          grassClumps(ctx, r, 14, 80);
          for (let i = 0; i < 4; i++) {
            const x = 120 + i * 450 + r() * 120;
            const n = 4 + Math.floor(r() * 3);
            for (let k = 0; k < n; k++) {
              const tilt = (k / (n - 1) - 0.5) * 1.8 + (r() - 0.5) * 0.25;
              const len = 110 + r() * 70;
              wrapX(x, 200, (xx) => frond(ctx, xx + (k - n / 2) * 8, len, tilt));
            }
          }
          for (let i = 0; i < 3; i++) {
            const x = 400 + i * 600 + r() * 140;
            const n = 3 + Math.floor(r() * 2);
            for (let k = 0; k < n; k++) {
              const tilt = (k / (n - 1) - 0.5) * 1.6 + (r() - 0.5) * 0.2;
              const hh = 120 + r() * 40;
              const ww = 30 + r() * 10;
              wrapX(x, 120, (xx) => leaf(ctx, xx + (k - n / 2) * 14, hh, tilt, ww));
            }
          }
        };
        const dream = false;
        ctx.fillStyle = ctx.strokeStyle = dream ? '#4a5a34' : '#1c3016';
        plants(true);
        ctx.save();
        ctx.translate(0, -4);
        ctx.globalAlpha = 0.85;
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = ctx.strokeStyle = dream ? '#7a9a4a' : '#3e6a2a';
        plants(false);
        ctx.restore();
        break;
      }
      case 'ridge': {
        // a low rim of cinders along the bottom edge and a few small crags: framing, not a wall
        mounds(ctx, rng, 26);
        for (let i = 0; i < 5; i++) {
          const x = rng() * FG_W;
          const w = 30 + rng() * 40;
          const h = 30 + rng() * 26;
          wrapX(x, w, (xx) => {
            ctx.beginPath();
            ctx.moveTo(xx - w, FG_H + 4);
            ctx.lineTo(xx - w * 0.4, FG_H - h * 0.7);
            ctx.lineTo(xx - w * 0.05, FG_H - h);
            ctx.lineTo(xx + w * 0.45, FG_H - h * 0.55);
            ctx.lineTo(xx + w, FG_H + 4);
            ctx.closePath();
            ctx.fill();
          });
        }
        break;
      }
      case 'marshmallow': {
        // soft snowdrifts close to the lens, pale and shaded blue beneath (never dark silhouettes)
        for (let i = 0; i < 11; i++) {
          const x = rng() * FG_W;
          const w = 90 + rng() * 140;
          const h = 26 + rng() * 34;
          wrapX(x, w, (xx) => {
            ctx.fillStyle = '#b4c0e0';
            ctx.beginPath();
            ctx.ellipse(xx, FG_H + 6, w, h + 6, 0, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#eef2fc';
            ctx.beginPath();
            ctx.ellipse(xx - w * 0.12, FG_H + 4, w * 0.9, h, 0, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(xx - w * 0.3, FG_H - h * 0.55, w * 0.4, h * 0.25, -0.05, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        // a few snow-laden young pines, cool blue-grey in the near shade
        for (let i = 0; i < 4; i++) {
          const x = 180 + i * 470 + rng() * 120;
          const th = 110 + rng() * 60;
          wrapX(x, 60, (xx) => {
            for (let k = 0; k < 4; k++) {
              const ty = FG_H - 20 - k * th * 0.22;
              const tw = 46 - k * 10;
              ctx.fillStyle = '#5a6c8e';
              ctx.beginPath();
              ctx.moveTo(xx - tw, ty);
              ctx.lineTo(xx, ty - th * 0.32);
              ctx.lineTo(xx + tw, ty);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#e8eefa';
              ctx.beginPath();
              ctx.moveTo(xx - tw * 0.8, ty - 3);
              ctx.quadraticCurveTo(xx - tw * 0.3, ty - th * 0.12, xx, ty - th * 0.3);
              ctx.quadraticCurveTo(xx + tw * 0.2, ty - th * 0.14, xx + tw * 0.5, ty - 6);
              ctx.quadraticCurveTo(xx, ty - 10, xx - tw * 0.8, ty - 3);
              ctx.fill();
            }
          });
        }
        break;
      }
      case 'peak': {
        mounds(ctx, rng, 70);
        // jagged rocks and dead branches
        for (let i = 0; i < 9; i++) {
          const x = rng() * FG_W;
          const w = 50 + rng() * 90;
          const h = 40 + rng() * 60;
          wrapX(x, w, (xx) => {
            ctx.beginPath();
            ctx.moveTo(xx - w, FG_H + 4);
            ctx.lineTo(xx - w * 0.5, FG_H - h * 0.7);
            ctx.lineTo(xx - w * 0.1, FG_H - h);
            ctx.lineTo(xx + w * 0.4, FG_H - h * 0.6);
            ctx.lineTo(xx + w, FG_H + 4);
            ctx.closePath();
            ctx.fill();
          });
        }
        for (let i = 0; i < 3; i++) {
          const x = 300 + i * 560 + rng() * 100;
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(x, FG_H);
          ctx.lineTo(x + 14, FG_H - 100);
          ctx.lineTo(x + 60, FG_H - 150);
          ctx.moveTo(x + 12, FG_H - 80);
          ctx.lineTo(x - 36, FG_H - 128);
          ctx.stroke();
        }
        break;
      }
      case 'grove': {
        // blossom shrubs and grass in colour, as in the concept painting's pink-framed foreground:
        // a rose body, then the sunlit blossom offset toward the light, then pale flowers on top
        const shrubs = (body: boolean, k: number) => {
          const r = makeRng(9202);
          mounds(ctx, r, body ? 40 : 0);
          grassClumps(ctx, r, 12, 80);
          for (let i = 0; i < 6; i++) {
            const x = r() * FG_W;
            const puffs = Array.from({ length: 7 }, () => [r(), r(), r()]);
            wrapX(x, 90, (xx) => {
              for (const [a2, b2, c2] of puffs) {
                ellipse(ctx, xx + (a2 - 0.5) * 150, FG_H - 30 - b2 * 60, (26 + c2 * 18) * k, (22 + c2 * 14) * k);
                ctx.fill();
              }
            });
          }
        };
        ctx.fillStyle = ctx.strokeStyle = '#7a3a5a';
        shrubs(true, 1);
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.translate(6, -6);
        ctx.fillStyle = ctx.strokeStyle = '#c86a96';
        shrubs(false, 0.85);
        ctx.translate(5, -5);
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = ctx.strokeStyle = '#f0a8c8';
        shrubs(false, 0.55);
        ctx.restore();
        break;
      }
      case 'jungle': {
        mounds(ctx, rng, 50);
        // fern fronds arching out of the undergrowth
        for (let i = 0; i < 6; i++) {
          const x = 120 + i * 300 + rng() * 100;
          const n = 4 + Math.floor(rng() * 3);
          for (let k = 0; k < n; k++) {
            const tilt = (k / (n - 1) - 0.5) * 2;
            frond(ctx, x, 90 + rng() * 50, tilt);
          }
        }
        break;
      }
      case 'factory': {
        mounds(ctx, rng, 26);
        // girders, pipes and crates
        for (let i = 0; i < 4; i++) {
          const x = 150 + i * 450 + rng() * 80;
          ctx.fillRect(x, FG_H - 150, 26, 154);
          ctx.lineWidth = 6;
          for (let y = FG_H - 140; y < FG_H; y += 46) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 26, y + 40);
            ctx.stroke();
          }
          ctx.fillRect(x + 80, FG_H - 70, 90, 74);
          ctx.fillRect(x + 100, FG_H - 120, 60, 52);
        }
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(0, FG_H - 40);
        ctx.lineTo(FG_W, FG_H - 40);
        ctx.stroke();
        break;
      }
      case 'deep': {
        // tube-worm gardens close to the lens: pale slate tubes in the murk, violet plumes,
        // and a cold glow at each tip, as in the concept painting
        ctx.fillStyle = '#081a22';
        mounds(ctx, rng, 40);
        for (let i = 0; i < 6; i++) {
          const x = 120 + i * 300 + rng() * 100;
          const n = 3 + Math.floor(rng() * 3);
          wrapX(x, 90, (xx) => {
            for (let k = 0; k < n; k++) {
              const bx = xx + (k - n / 2) * 14;
              const h = 70 + rng() * 80;
              const lean = (k - n / 2) * 0.12 + (rng() - 0.5) * 0.1;
              const tx = bx + Math.sin(lean) * h;
              const ty = FG_H - h;
              ctx.strokeStyle = '#2a4450';
              ctx.lineWidth = 9;
              ctx.beginPath();
              ctx.moveTo(bx, FG_H + 4);
              ctx.quadraticCurveTo(bx + (tx - bx) * 0.3, FG_H - h * 0.5, tx, ty);
              ctx.stroke();
              ctx.strokeStyle = '#4a6a76';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(bx - 2, FG_H + 4);
              ctx.quadraticCurveTo(bx - 2 + (tx - bx) * 0.3, FG_H - h * 0.5, tx - 2, ty);
              ctx.stroke();
              // the plume, and its glow
              const gl = ctx.createRadialGradient(tx, ty - 10, 0, tx, ty - 10, 26);
              gl.addColorStop(0, 'rgba(110,240,255,0.55)');
              gl.addColorStop(1, 'rgba(110,240,255,0)');
              ctx.fillStyle = gl;
              ctx.fillRect(tx - 26, ty - 36, 52, 52);
              ctx.fillStyle = '#7a4a9a';
              ctx.beginPath();
              ctx.ellipse(tx, ty - 10, 5, 13, lean, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#9af4ff';
              ctx.beginPath();
              ctx.ellipse(tx + Math.sin(lean) * 8, ty - 18, 2.5, 5, lean, 0, Math.PI * 2);
              ctx.fill();
            }
          });
        }
        break;
      }
      case 'bay': {
        // close to the lens, as in the concept painting: kelp in deep teal shade with lit blades,
        // and coral in colour (shaded by the water, never black)
        ctx.fillStyle = '#0e4a58';
        mounds(ctx, rng, 34);
        for (let i = 0; i < 6; i++) {
          const x = 80 + i * 310 + rng() * 90;
          const h = 130 + rng() * 70;
          wrapX(x, 40, (xx) => {
            ctx.strokeStyle = '#14504a';
            ctx.lineWidth = 9;
            ctx.beginPath();
            ctx.moveTo(xx, FG_H + 4);
            ctx.bezierCurveTo(xx + 24, FG_H - h * 0.35, xx - 24, FG_H - h * 0.7, xx + 8, FG_H - h);
            ctx.stroke();
            for (let k = 1; k < 6; k++) {
              const y = FG_H - (h * k) / 6;
              const side = k % 2 ? 1 : -1;
              ctx.fillStyle = '#1e6a50';
              ellipse(ctx, xx + side * 14, y, 17, 6);
              ctx.fill();
              ctx.fillStyle = '#4a9a5a';
              ellipse(ctx, xx + side * 12, y - 2, 10, 2.5);
              ctx.fill();
            }
          });
        }
        const corals = [
          ['#7a3a5a', '#c86a7a'],
          ['#8a4a2a', '#e0805a'],
          ['#4a3a7a', '#8a70c0'],
          ['#6a5a1a', '#d0b040'],
        ];
        for (let i = 0; i < 5; i++) {
          const x = 220 + i * 380 + rng() * 80;
          const [dark, lit] = corals[i % corals.length];
          const branch = (bx: number, by: number, a: number, len: number, d: number, c: string, wdt: number): void => {
            const ex = bx + Math.sin(a) * len;
            const ey = by - Math.cos(a) * len;
            ctx.strokeStyle = c;
            ctx.lineWidth = wdt * (1 + d * 0.8);
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            if (d > 0) {
              branch(ex, ey, a - 0.45, len * 0.72, d - 1, c, wdt);
              branch(ex, ey, a + 0.4, len * 0.72, d - 1, c, wdt);
            } else {
              ctx.fillStyle = c;
              ctx.beginPath();
              ctx.arc(ex, ey, wdt * 1.6, 0, Math.PI * 2);
              ctx.fill();
            }
          };
          const a0 = (rng() - 0.5) * 0.3;
          wrapX(x, 90, (xx) => {
            branch(xx, FG_H + 2, a0, 44, 3, dark, 2.6);
            // the lit side, from the upper left
            branch(xx - 2, FG_H + 2, a0, 43, 3, lit, 1.1);
          });
        }
        break;
      }
      default: {
        mounds(ctx, rng, 46);
        grassClumps(ctx, rng, 14, 110);
      }
    }
    // a touch of light from behind on the top edges keeps the shapes from going flat black
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = linear(ctx, 0, 0, 0, FG_H, [[0, 'rgba(255,255,255,0.10)'], [0.6, 'rgba(255,255,255,0.03)'], [1, 'rgba(0,0,0,0)']]);
    ctx.fillRect(0, 0, FG_W, FG_H);
    ctx.globalCompositeOperation = 'source-over';
  }, 0.33);
}

/** A long soft band of mist. Canvas 512 x 96, white; tinted when drawn. */
export function paintMist(): HTMLCanvasElement {
  // (a band of ground mist: soft pools along the middle, long thin streaks drawn out by the air, and
  // wisps curling off the top; every mark fades out well before the left and right edges)
  return paintWorld(512, 96, (ctx) => {
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const blob = (x: number, y: number, rx: number, ry: number, a: number) => {
      const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(255,255,255,${a * 0.45})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.translate(-x, -y);
      ctx.fillStyle = g;
      ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
      ctx.restore();
    };
    for (let i = 0; i < 7; i++) blob(60 + i * 66, 54, 70 + (i % 3) * 18, 27 + (i % 3) * 7, 0.5);
    // streaks drawn out along the band
    for (let i = 0; i < 9; i++) {
      // (each streak's full length kept inside the band, so it fades out before the edge)
      const rx = 60 + rnd() * 50;
      blob(rx + 12 + rnd() * (488 - 2 * rx), 40 + rnd() * 30, rx, 3 + rnd() * 3, 0.35 + rnd() * 0.2);
    }
    // wisps rising off the top, leaning with the drift
    for (let i = 0; i < 6; i++) {
      const x = 90 + rnd() * 330;
      for (let k = 0; k < 4; k++) blob(x + k * 7, 34 - k * 6, 16 - k * 2.5, 6 - k, 0.28 - k * 0.05);
    }
  }, 1);
}

