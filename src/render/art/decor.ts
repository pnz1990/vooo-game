// World-space decorations that stand behind the play field (trees, fences, lanterns, crystals, pipes...).
import type { Theme } from '../themes';
import { MINE_DECOR } from './vista-mine';
import { JUNGLE_DECOR } from './vista-jungle';
import { makeRng } from '../../sim/rng';
import { blossomTree, jungleTree, roundTree } from './backgrounds';
import { PAINTED_DECOR, paintedDecor } from './decor-painted';
import { OUTLINE, ellipse, fillOutline, linear, paintWorld, radial, roundRect, shade } from '../paint';
import { FINISH, finish } from './finish';

/**
 * Lay the studio finish over a piece of painted decor, at whatever density it was painted: a rim of
 * light on the upper left, core shadow, gouache grain and (for things that stand on the ground) a
 * contact shadow at the foot. Decor that hangs from a ceiling has no foot to shade.
 */
function finishDecor(art: DecorArt): DecorArt {
  const unit = art.canvas.width / art.w;
  finish(art.canvas, { ...FINISH.decor, ink: 0.55, unit, ...(art.ceiling ? { ao: 0, openTop: true } : {}) });
  return art;
}

export interface DecorArt {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  /** extra glow sprites relative to the decor's bottom-center */
  glows?: { x: number; y: number; r: number; color: string; intensity: number }[];
  /** hangs from above, so it is meant to run off the top of its canvas */
  ceiling?: boolean;
}

export function decorKinds(t: Theme): string[] {
  switch (t.id) {
    case 'meadow':
      return PAINTED_DECOR;
    case 'ridge':
      return MINE_DECOR;
    case 'grove':
      return ['youngtree', 'berrybush', 'lantern', 'youngtree', 'mossstones', 'berrybush'];
    case 'peak':
      return ['crystal', 'crystal', 'spire', 'torch', 'spire'];
    case 'factory':
      return ['drums', 'bananacrates', 'gears', 'gaugestand', 'drums', 'bananacrates'];
    case 'marshmallow':
      return ['youngtree', 'mossstones', 'bellflowers', 'mossstones', 'fernclump', 'youngtree'];
    case 'bay':
      return ['kelpclump', 'coral', 'anemones', 'mossstones', 'coral', 'kelpclump'];
    case 'deep':
      return ['anemones', 'mossstones', 'glowcaps', 'anemones', 'kelpclump', 'glowcaps'];
    case 'rift':
      return ['youngtree', 'bellflowers', 'glowcaps', 'berrybush', 'mossstones', 'fernclump', 'youngtree', 'bellflowers'];
    case 'caverns':
      return ['glowcaps', 'mossstones', 'bellflowers', 'glowcaps', 'fernclump', 'mossstones'];
    case 'jungle':
      return JUNGLE_DECOR;
  }
}

export function paintDecor(t: Theme, kind: string, seed: number): DecorArt {
  const painted = paintedDecor(t.id, kind, seed);
  if (painted) return finishDecor(painted);
  const rng = makeRng(seed);
  switch (kind) {
    case 'tree': {
      const s = 1.4 + rng() * 0.6;
      const w = 90 * s;
      const h = 120 * s;
      return { w, h, canvas: paintWorld(w, h, (ctx) => roundTree(ctx, w / 2, h - 2, s * 1.9, '#7bdc66', '#2f8a34', '#6b4a2e'), 2) };
    }
    case 'bush': {
      const w = 70 + rng() * 40;
      const h = 44;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            for (let i = 0; i < 5; i++) {
              const x = 22 + (i / 4) * (w - 44);
              const r = 14 + rng() * 6;
              ellipse(ctx, x, h - r * 0.8, r, r * 0.85);
              fillOutline(
                ctx,
                radial(ctx, x - r * 0.3, h - r * 1.2, 1, r * 1.3, [
                  [0, t.grass[0]],
                  [1, t.grass[2]],
                ]),
                shade(t.grass[2], -0.45),
                1.6,
              );
            }
            if (t.id === 'meadow') {
              for (let i = 0; i < 4; i++) {
                ellipse(ctx, 14 + rng() * (w - 28), 12 + rng() * 16, 2.6, 2.6);
                fillOutline(ctx, '#ff4f6a', OUTLINE, 0.8);
              }
            }
          },
          2.5,
        ),
      };
    }
    case 'fence': {
      const w = 120;
      const h = 44;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            for (const y of [14, 26]) {
              roundRect(ctx, 2, y, w - 4, 6, 2);
              fillOutline(ctx, '#d9a066', OUTLINE, 1.4);
            }
            for (let k = 0; k < 4; k++) {
              const x = 6 + (k * (w - 22)) / 3; // four evenly spaced posts, all inside the canvas
              ctx.beginPath();
              ctx.moveTo(x, h);
              ctx.lineTo(x, 8);
              ctx.lineTo(x + 5, 3);
              ctx.lineTo(x + 10, 8);
              ctx.lineTo(x + 10, h);
              ctx.closePath();
              fillOutline(
                ctx,
                linear(ctx, x, 0, x + 10, 0, [
                  [0, '#f0c088'],
                  [1, '#b8783e'],
                ]),
                OUTLINE,
                1.4,
              );
            }
          },
          2.5,
        ),
      };
    }
    case 'flowers': {
      const w = 60;
      const h = 30;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const cols = ['#ffffff', '#ffd23f', '#ff7aa8', '#b28dff'];
            for (let i = 0; i < 7; i++) {
              const x = 6 + rng() * (w - 12);
              const top = 6 + rng() * 12;
              ctx.beginPath();
              ctx.moveTo(x, h);
              ctx.lineTo(x + (rng() - 0.5) * 4, top);
              ctx.lineWidth = 1.4;
              ctx.strokeStyle = '#2f8a2a';
              ctx.stroke();
              const c = cols[Math.floor(rng() * cols.length)];
              for (let k = 0; k < 5; k++) {
                const a = (k / 5) * Math.PI * 2;
                ellipse(ctx, x + Math.cos(a) * 2.6, top + Math.sin(a) * 2.6, 2.2, 2.2);
                ctx.fillStyle = c;
                ctx.fill();
              }
              ellipse(ctx, x, top, 1.6, 1.6);
              ctx.fillStyle = '#ffb02e';
              ctx.fill();
            }
          },
          3,
        ),
      };
    }
    case 'mushroom': {
      const w = 34;
      const h = 30;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            roundRect(ctx, 13, 14, 8, 16, 3);
            fillOutline(ctx, '#fff4e0', OUTLINE, 1.4);
            ctx.beginPath();
            ctx.moveTo(2, 17);
            ctx.quadraticCurveTo(17, -6, 32, 17);
            ctx.closePath();
            fillOutline(
              ctx,
              radial(ctx, 12, 6, 1, 18, [
                [0, '#ff7a6a'],
                [1, '#c0202a'],
              ]),
              OUTLINE,
              1.6,
            );
            for (const [x, y] of [
              [10, 10],
              [20, 7],
              [25, 13],
            ]) {
              ellipse(ctx, x, y, 2.2, 1.8);
              ctx.fillStyle = '#ffffff';
              ctx.fill();
            }
          },
          3,
        ),
      };
    }
    case 'spire': {
      const w = 50 + rng() * 30;
      const h = 90 + rng() * 80;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            ctx.beginPath();
            ctx.moveTo(2, h);
            ctx.lineTo(w * 0.3, h * 0.35);
            ctx.lineTo(w * 0.5, 3);
            ctx.lineTo(w * 0.68, h * 0.4);
            ctx.lineTo(w - 2, h);
            ctx.closePath();
            fillOutline(
              ctx,
              linear(ctx, 0, 0, w, 0, [
                [0, shade(t.stone[1], 0.1)],
                [0.5, t.stone[1]],
                [1, t.stone[2]],
              ]),
              OUTLINE,
              1.8,
            );
            ctx.beginPath();
            ctx.moveTo(w * 0.5, 4);
            ctx.lineTo(w * 0.42, h);
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = 'rgba(0,0,0,0.25)';
            ctx.stroke();
            if (t.id === 'peak' || t.id === 'ridge') {
              // lava light on the rock only (source-atop keeps it off the transparent surroundings)
              ctx.globalCompositeOperation = 'source-atop';
              ctx.fillStyle = linear(ctx, 0, h * 0.6, 0, h, [
                [0, 'rgba(255,100,30,0)'],
                [1, 'rgba(255,110,30,0.4)'],
              ]);
              ctx.fillRect(0, 0, w, h);
              ctx.globalCompositeOperation = 'source-over';
            }
          },
          2,
        ),
      };
    }
    case 'deadbush': {
      const w = 60;
      const h = 50;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            ctx.strokeStyle = '#4a2a22';
            ctx.lineCap = 'round';
            const branch = (x: number, y: number, a: number, len: number, d: number) => {
              const x2 = x + Math.cos(a) * len;
              const y2 = y + Math.sin(a) * len;
              ctx.lineWidth = Math.max(1, d * 1.2);
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x2, y2);
              ctx.stroke();
              if (d > 0) {
                branch(x2, y2, a - 0.5, len * 0.7, d - 1);
                branch(x2, y2, a + 0.45, len * 0.65, d - 1);
              }
            };
            branch(w / 2, h, -Math.PI / 2, 16, 3);
          },
          2.5,
        ),
      };
    }
    case 'vent': {
      const w = 40;
      const h = 24;
      return {
        w,
        h,
        glows: [{ x: 0, y: 14, r: 40, color: '#ff7a2a', intensity: 1.4 }],
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            ctx.beginPath();
            ctx.moveTo(2, h);
            ctx.lineTo(10, 6);
            ctx.lineTo(30, 6);
            ctx.lineTo(38, h);
            ctx.closePath();
            fillOutline(
              ctx,
              linear(ctx, 0, 6, 0, h, [
                [0, t.stone[1]],
                [1, t.stone[2]],
              ]),
              OUTLINE,
              1.6,
            );
            ellipse(ctx, 20, 7, 9, 3);
            fillOutline(
              ctx,
              radial(ctx, 20, 7, 0.5, 9, [
                [0, '#fff3a0'],
                [1, '#ff5a1a'],
              ]),
              OUTLINE,
              1.2,
            );
          },
          3,
        ),
      };
    }
    case 'bones': {
      const w = 40;
      const h = 16;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            for (let i = 0; i < 3; i++) {
              ellipse(ctx, 8 + i * 12, h - 5, 6, 4);
              fillOutline(ctx, shade(t.stone[0], 0.1), OUTLINE, 1.2);
            }
          },
          3,
        ),
      };
    }
    case 'blossom': {
      const s = 1.2 + rng() * 0.5;
      const w = 130 * s;
      const h = 136 * s; // crown plus drifting petals reach about 129 * s above the root
      return { w, h, canvas: paintWorld(w, h, (ctx) => blossomTree(ctx, w / 2, h - 2, s * 1.1, rng, false), 2) };
    }
    case 'lantern': {
      const w = 34;
      const h = 74;
      return {
        w,
        h,
        glows: [{ x: 0, y: 50, r: 70, color: '#ffb35a', intensity: 1.8 }],
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            roundRect(ctx, 13, 30, 8, 44, 2);
            fillOutline(ctx, '#6a5a78', OUTLINE, 1.4);
            roundRect(ctx, 5, 16, 24, 18, 3);
            fillOutline(ctx, '#7a6a88', OUTLINE, 1.4);
            roundRect(ctx, 9, 19, 16, 12, 2);
            ctx.fillStyle = '#ffe9a8';
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(1, 17);
            ctx.lineTo(17, 3);
            ctx.lineTo(33, 17);
            ctx.closePath();
            fillOutline(ctx, '#5a4a68', OUTLINE, 1.4);
            roundRect(ctx, 7, 68, 20, 6, 2);
            fillOutline(ctx, '#5a4a68', OUTLINE, 1.2);
          },
          3,
        ),
      };
    }
    case 'stringlights': {
      const w = 220;
      const h = 150;
      const glows: DecorArt['glows'] = [];
      for (let i = 1; i < 8; i++) {
        const u = i / 8;
        glows.push({
          x: -w / 2 + u * w,
          y: h - 20 - (110 - 60 * Math.sin(u * Math.PI)) + 4,
          r: 22,
          color: ['#ffd36a', '#ff8fb8', '#9ad0ff'][i % 3],
          intensity: 1.6,
        });
      }
      return {
        w,
        h,
        glows,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            for (const x of [8, w - 8]) {
              roundRect(ctx, x - 4, 20, 8, h - 20, 2);
              fillOutline(ctx, '#5a3a2a', OUTLINE, 1.4);
            }
            ctx.beginPath();
            ctx.moveTo(8, 24);
            ctx.quadraticCurveTo(w / 2, 24 + 120, w - 8, 24);
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = '#2a1a2e';
            ctx.stroke();
            for (let i = 1; i < 8; i++) {
              const u = i / 8;
              const x = 8 + u * (w - 16);
              const y = 24 + 120 * 2 * u * (1 - u) * 1 - 2;
              ellipse(ctx, x, y + 4, 4, 5);
              ctx.fillStyle = ['#ffd36a', '#ff8fb8', '#9ad0ff'][i % 3];
              ctx.fill();
            }
          },
          2,
        ),
      };
    }
    case 'crystal': {
      const w = 50;
      const h = 70;
      const color = rng() < 0.5 ? '#9a7aff' : '#5ad0ff';
      return {
        w,
        h,
        glows: [{ x: 0, y: 30, r: 50, color, intensity: 1.2 }],
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const shard = (x: number, ww: number, hh: number, lean: number) => {
              ctx.beginPath();
              ctx.moveTo(x - ww / 2, h);
              ctx.lineTo(x - ww / 2 + lean, h - hh * 0.8);
              ctx.lineTo(x + lean, h - hh);
              ctx.lineTo(x + ww / 2 + lean, h - hh * 0.8);
              ctx.lineTo(x + ww / 2, h);
              ctx.closePath();
              fillOutline(
                ctx,
                linear(ctx, x - ww / 2, 0, x + ww / 2, 0, [
                  [0, shade(color, 0.5)],
                  [0.5, color],
                  [1, shade(color, -0.4)],
                ]),
                OUTLINE,
                1.6,
              );
            };
            shard(16, 14, 40, -4);
            shard(34, 14, 46, 5);
            shard(25, 18, 66, 0);
          },
          3,
        ),
      };
    }
    case 'torch': {
      const w = 30;
      const h = 70;
      return {
        w,
        h,
        glows: [{ x: 0, y: 60, r: 60, color: '#ff8a3a', intensity: 1.8 }],
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            roundRect(ctx, 12, 20, 6, 50, 2);
            fillOutline(ctx, '#4a3a5a', OUTLINE, 1.4);
            roundRect(ctx, 7, 14, 16, 8, 2);
            fillOutline(ctx, '#5a4a6a', OUTLINE, 1.4);
            ctx.beginPath();
            ctx.moveTo(8, 15);
            ctx.quadraticCurveTo(15, -6, 22, 15);
            ctx.closePath();
            ctx.fillStyle = radial(ctx, 15, 11, 0.5, 10, [
              [0, '#ffffff'],
              [0.4, '#ffd36a'],
              [1, '#ff5a1a'],
            ]);
            ctx.fill();
          },
          3,
        ),
      };
    }
    case 'pipe': {
      const w = 60;
      const h = 140 + rng() * 80;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            roundRect(ctx, 18, 8, 22, h - 8, 4);
            fillOutline(
              ctx,
              linear(ctx, 18, 0, 40, 0, [
                [0, '#c4ccd8'],
                [0.5, '#7a8698'],
                [1, '#3a4252'],
              ]),
              OUTLINE,
              1.8,
            );
            // valve cap
            roundRect(ctx, 13, 4, 32, 9, 3);
            fillOutline(
              ctx,
              linear(ctx, 13, 0, 45, 0, [
                [0, '#d4dbe6'],
                [1, '#4a5466'],
              ]),
              OUTLINE,
              1.4,
            );
            for (let y = 20; y < h; y += 50) {
              roundRect(ctx, 14, y, 30, 8, 2);
              fillOutline(ctx, '#5a6478', OUTLINE, 1.4);
            }
            roundRect(ctx, 4, h - 30, 50, 30, 4);
            fillOutline(
              ctx,
              linear(ctx, 0, h - 30, 0, h, [
                [0, '#8a96a8'],
                [1, '#3a4252'],
              ]),
              OUTLINE,
              1.8,
            );
            ellipse(ctx, 29, h - 15, 8, 8);
            fillOutline(ctx, '#ffcf1f', OUTLINE, 1.2);
          },
          2.5,
        ),
      };
    }
    case 'lamp': {
      const w = 60;
      const h = 560; // the cord climbs past the top of the view so it never ends in mid-air
      return {
        w,
        h,
        ceiling: true,
        glows: [{ x: 0, y: 70, r: 110, color: '#ffc46a', intensity: 1.3 }],
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            // hanging from the ceiling: cord at top, lamp shade near bottom third
            ctx.beginPath();
            ctx.moveTo(30, 0);
            ctx.lineTo(30, h - 80);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#1a1210';
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(14, h - 60);
            ctx.lineTo(22, h - 82);
            ctx.lineTo(38, h - 82);
            ctx.lineTo(46, h - 60);
            ctx.closePath();
            fillOutline(
              ctx,
              linear(ctx, 0, h - 82, 0, h - 60, [
                [0, '#5a6a5a'],
                [1, '#2a3a2a'],
              ]),
              OUTLINE,
              1.6,
            );
            ellipse(ctx, 30, h - 59, 10, 4);
            ctx.fillStyle = '#fff2c0';
            ctx.fill();
            // light cone
            ctx.beginPath();
            ctx.moveTo(18, h - 58);
            ctx.lineTo(42, h - 58);
            ctx.lineTo(60, h);
            ctx.lineTo(0, h);
            ctx.closePath();
            ctx.fillStyle = linear(ctx, 0, h - 58, 0, h, [
              [0, 'rgba(255,220,150,0.35)'],
              [1, 'rgba(255,220,150,0)'],
            ]);
            ctx.fill();
          },
          2.5,
        ),
      };
    }
    case 'crates': {
      const w = 90;
      const h = 80;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const crate = (x: number, y: number, s: number) => {
              roundRect(ctx, x, y, s, s, 3);
              fillOutline(
                ctx,
                linear(ctx, 0, y, 0, y + s, [
                  [0, '#d9a066'],
                  [1, '#8a5a2e'],
                ]),
                OUTLINE,
                1.6,
              );
              ctx.lineWidth = 1.4;
              ctx.strokeStyle = 'rgba(70,30,10,0.55)';
              ctx.beginPath();
              ctx.moveTo(x + 3, y + 3);
              ctx.lineTo(x + s - 3, y + s - 3);
              ctx.stroke();
              ellipse(ctx, x + s / 2, y + s / 2, s * 0.16, s * 0.16);
              ctx.fillStyle = '#ffd21f';
              ctx.fill();
            };
            crate(4, 40, 40);
            crate(46, 40, 40);
            crate(24, 2, 38);
          },
          2.5,
        ),
      };
    }
    case 'gauge': {
      const w = 40;
      const h = 90;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            roundRect(ctx, 17, 30, 6, 60, 2);
            fillOutline(ctx, '#5a6478', OUTLINE, 1.4);
            ellipse(ctx, 20, 22, 16, 16);
            fillOutline(ctx, '#c4ccd8', OUTLINE, 1.8);
            ellipse(ctx, 20, 22, 12, 12);
            ctx.fillStyle = '#fff8ec';
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(20, 22);
            ctx.lineTo(27, 15);
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#d0162a';
            ctx.stroke();
          },
          3,
        ),
      };
    }
    case 'jtree': {
      const s = 0.95 + rng() * 0.35;
      const w = 240 * s;
      const h = 225 * s;
      return { w, h, canvas: paintWorld(w, h, (ctx) => jungleTree(ctx, w / 2, h - 2, s, rng, false), 2) };
    }
    case 'fern': {
      const w = 150;
      const h = 88;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            // fronds fanning out from the base, each a curved row of leaflets
            for (let i = 0; i < 7; i++) {
              const a = -Math.PI / 2 + (i - 3) * 0.36 + (rng() - 0.5) * 0.1;
              const len = 44 + rng() * 14 - Math.abs(i - 3) * 3;
              const bend = (i - 3) * 0.05;
              const pts: [number, number][] = [];
              for (let k = 0; k <= 10; k++) {
                const u = k / 10;
                const ang = a + bend * u * 6;
                pts.push([w / 2 + Math.cos(ang) * len * u + (i - 3) * u * u * 8, h - 2 + Math.sin(ang) * len * u + u * u * 10]);
              }
              ctx.beginPath();
              pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
              ctx.lineWidth = 2.6;
              ctx.strokeStyle = OUTLINE;
              ctx.stroke();
              ctx.lineWidth = 1.4;
              ctx.strokeStyle = '#1f7a4a';
              ctx.stroke();
              for (let k = 2; k < 10; k++) {
                const [x, y] = pts[k];
                const r = 6.5 * (1 - k / 12);
                for (const side of [-1, 1]) {
                  ellipse(ctx, x + side * r * 0.6, y - r * 0.2, r, r * 0.42);
                  fillOutline(ctx, side < 0 ? '#4ad27a' : '#2fa860', OUTLINE, 0.9);
                }
              }
            }
          },
          2,
        ),
      };
    }
    case 'glowflower': {
      const w = 60;
      const h = 76;
      const hue = rng() < 0.5 ? ['#ff8ad8', '#c02a9a'] : ['#8af0ff', '#1a8ab0'];
      return {
        w,
        h,
        glows: [{ x: 0, y: 58, r: 46, color: hue[0], intensity: 0.7 }],
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            ctx.beginPath();
            ctx.moveTo(30, h);
            ctx.quadraticCurveTo(24, 40, 30, 20);
            ctx.lineWidth = 4;
            ctx.strokeStyle = OUTLINE;
            ctx.stroke();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = '#2f8a5a';
            ctx.stroke();
            ellipse(ctx, 22, 52, 10, 4);
            fillOutline(ctx, '#3fb86a', OUTLINE, 1.2);
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              ellipse(ctx, 30 + Math.cos(a) * 9, 18 + Math.sin(a) * 9, 8, 8);
              fillOutline(
                ctx,
                radial(ctx, 30, 18, 1, 18, [
                  [0, '#ffffff'],
                  [0.4, hue[0]],
                  [1, hue[1]],
                ]),
                OUTLINE,
                1.2,
              );
            }
            ellipse(ctx, 30, 18, 5, 5);
            fillOutline(ctx, '#fff6c0', OUTLINE, 1.2);
          },
          2,
        ),
      };
    }
  }
  return { w: 1, h: 1, canvas: paintWorld(1, 1, () => {}) };
}
