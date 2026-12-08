// Berry Island's near decor in the cel-shaded storybook style: round-crowned young trees, berry
// bushes and mossy boulders. Each is a clean silhouette in a coloured ink, filled with two or three
// flat tones split by a crisp terminator, plus a few leaf marks - no airbrushed gradients.
import { makeRng } from '../../sim/rng';
import { paintWorld, type Ctx } from '../paint';
import { blob, cel, ellipsePath, glint, tones, type Tones } from './cel';
import type { DecorArt } from './decor';

const LEAF = tones('#5aa848', { warm: '#fff7a0', cool: '#1e4e5a', ink: '#1c3a26' });
const LEAF_DEEP = tones('#3e8a44', { warm: '#e8f090', cool: '#163e52', ink: '#16301f' });
const BARK: Tones = { light: '#b08a64', mid: '#7a5a44', dark: '#4a3640', ink: '#2a1a18' };
const STONE: Tones = { light: '#e4dcc4', mid: '#aaa08c', dark: '#6a6478', ink: '#2e2a34' };

/** The tones one set of cel decor is painted in. */
interface DecorPal {
  leaf: Tones;
  leafDeep: Tones;
  bark: Tones;
  stone: Tones;
  /** grass blades and the moss on stones */
  moss: Tones;
}
const MEADOW: DecorPal = { leaf: LEAF, leafDeep: LEAF_DEEP, bark: BARK, stone: STONE, moss: LEAF };
// the cherry orchard in the sky: blossom crowns, plum bark, lilac stone, fresh green grass
const ORCHARD: DecorPal = {
  leaf: tones('#f4a0c4', { warm: '#fff4f0', cool: '#8a4a9a', ink: '#6a2456' }),
  leafDeep: tones('#d878a8', { warm: '#ffe0ec', cool: '#6a3a8a', ink: '#5a1e4a' }),
  bark: { light: '#9a7488', mid: '#6a4a62', dark: '#3e2a48', ink: '#24142a' },
  stone: { light: '#e6dcf0', mid: '#ac9cc0', dark: '#6c5e8e', ink: '#2e2440' },
  moss: tones('#6ab474', { warm: '#fff7c0', cool: '#2a4e6a', ink: '#1c3a30' }),
};

/** A cluster of round lobes around (cx, cy): one silhouette, as a single path. */
function lobes(cx: number, cy: number, rx: number, ry: number, n: number, r: () => number): Path2D {
  const p = new Path2D();
  p.ellipse(cx, cy, rx * 0.62, ry * 0.6, 0, 0, Math.PI * 2);
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (0.92 + (k / (n - 1)) * 1.16) + (r() - 0.5) * 0.3;
    const lr = (0.36 + r() * 0.16) * rx;
    const x = cx + Math.cos(a) * rx * 0.62;
    const y = cy + Math.sin(a) * ry * 0.55;
    p.moveTo(x + lr, y);
    p.ellipse(x, y, lr, lr * (ry / rx) * 1.05, 0, 0, Math.PI * 2);
  }
  // a flatter underside
  p.moveTo(cx + rx * 0.8, cy + ry * 0.12);
  p.ellipse(cx, cy + ry * 0.12, rx * 0.8, ry * 0.42, 0, 0, Math.PI * 2);
  return p;
}

/** Fill a lobed crown cel-shaded, with the ink only on the outer silhouette. */
function crown(ctx: Ctx, p: Path2D, cx: number, cy: number, size: number, t: Tones, ink: number, seed: number, r: () => number): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = ink * 2;
  ctx.stroke(p);
  ctx.restore();
  cel(ctx, p, cx, cy, size, t, { shadow: 0.24, light: 0.13, line: 0, texture: 0.4, seed });
  // leaf marks: little dark ticks in the shade, light ones in the sun
  ctx.save();
  ctx.clip(p);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, size * 0.018);
  for (let k = 0; k < 14; k++) {
    const x = cx + (r() - 0.5) * size * 0.95;
    const y = cy + (r() - 0.5) * size * 0.6;
    const lit = x + y * 0.75 < cx + cy * 0.75 - size * 0.12;
    ctx.strokeStyle = lit ? t.light : t.dark;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.035, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function youngTree(seed: number, P: DecorPal = MEADOW): DecorArt {
  const r = makeRng(seed);
  const w = 210 + r() * 50;
  const h = 250 + r() * 50;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 1);
      const cx = w / 2;
      const foot = h - 4;
      const top = h * 0.42;
      const lean = (rr() - 0.5) * 16;
      // the trunk, flared at the root and forking into two limbs under the crown
      const tw = 10 + rr() * 4;
      const t = new Path2D();
      t.moveTo(cx - tw * 1.8, foot);
      t.quadraticCurveTo(cx - tw * 0.8, foot - 14, cx - tw * 0.7 + lean * 0.4, foot - (foot - top) * 0.5);
      t.quadraticCurveTo(cx - tw * 0.6 + lean * 0.8, top + 20, cx - tw * 2.6 + lean, top - 6);
      t.lineTo(cx - tw * 1.2 + lean, top - 10);
      t.quadraticCurveTo(cx + lean * 0.9, top + 6, cx + tw * 0.4 + lean, top - 14);
      t.lineTo(cx + tw * 1.8 + lean, top - 8);
      t.quadraticCurveTo(cx + tw * 0.7 + lean * 0.8, top + 24, cx + tw * 0.7 + lean * 0.4, foot - (foot - top) * 0.5);
      t.quadraticCurveTo(cx + tw * 0.8, foot - 14, cx + tw * 1.9, foot);
      t.closePath();
      cel(ctx, t, cx, (foot + top) / 2, tw * 3, P.bark, { shadow: 0.35, light: 0.2, line: 2, texture: 0.5, seed });
      // the crown: a back mass in a deeper green, then the main mass in front
      const ccx = cx + lean;
      // keep the crown (lobes reach ~75 above its centre, plus ink) inside the canvas
      const ccy = Math.max(top - 34, 84);
      const back = lobes(ccx + w * 0.06, ccy - 8, w * 0.33, 70, 6, rr);
      crown(ctx, back, ccx + w * 0.06, ccy - 8, w * 0.66, P.leafDeep, 2, seed + 2, rr);
      const front = lobes(ccx - w * 0.03, ccy + 6, w * 0.35, 66, 7, rr);
      crown(ctx, front, ccx - w * 0.03, ccy + 6, w * 0.7, P.leaf, 2, seed + 3, rr);
      // tufts at the foot
      grass(ctx, cx, foot, 60, rr, P.moss);
    },
    2,
  );
  return { w, h, canvas, sway: true };
}

/** A fringe of cel grass blades along the ground. */
function grass(ctx: Ctx, cx: number, foot: number, spread: number, r: () => number, G: Tones = LEAF): void {
  for (let k = 0; k < 9; k++) {
    const x = cx + (r() - 0.5) * spread * 2;
    const bh = 10 + r() * 12;
    const lean = (r() - 0.5) * 10;
    const p = new Path2D();
    p.moveTo(x - 3, foot + 2);
    p.quadraticCurveTo(x - 1 + lean * 0.4, foot - bh * 0.6, x + lean, foot - bh);
    p.quadraticCurveTo(x + 1 + lean * 0.4, foot - bh * 0.5, x + 3, foot + 2);
    p.closePath();
    ctx.fillStyle = k % 3 === 0 ? G.light : G.mid;
    ctx.fill(p);
    ctx.strokeStyle = G.ink;
    ctx.lineWidth = 0.8;
    ctx.stroke(p);
  }
}

function berryBush(seed: number, P: DecorPal = MEADOW): DecorArt {
  const r = makeRng(seed);
  const w = 130 + r() * 30;
  const h = 80;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 3);
      const p = lobes(w / 2, h - 28, w * 0.36, 34, 6, rr);
      crown(ctx, p, w / 2, h - 28, w * 0.84, P.leaf, 1.6, seed, rr);
      for (let k = 0; k < 8; k++) {
        const bx = w / 2 + (rr() - 0.5) * w * 0.62;
        const by = h - 30 + (rr() - 0.4) * 30;
        ctx.fillStyle = '#e8304e';
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a01a40';
        ctx.beginPath();
        ctx.arc(bx + 1.2, by + 1.2, 2.6, 0, Math.PI * 0.5 + Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#4a0a1e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.stroke();
        glint(ctx, bx - 1.3, by - 1.4, 1.1, 0.8, -0.6);
      }
    },
    2,
  );
  return { w, h, canvas, sway: true };
}

function mossStones(seed: number, P: DecorPal = MEADOW): DecorArt {
  const w = 160;
  const h = 76;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 6);
      for (let k = 0; k < 3; k++) {
        const sx = 42 + k * 36 + rr() * 8;
        const sw = 20 + rr() * 14;
        const sh = 14 + rr() * 14;
        // a rounded boulder: flat top, bulging sides
        const p = new Path2D();
        p.moveTo(sx - sw, h - 2);
        p.bezierCurveTo(sx - sw * 1.1, h - sh * 1.4, sx - sw * 0.4, h - sh * 1.9, sx + sw * 0.1, h - sh * 1.85);
        p.bezierCurveTo(sx + sw * 0.8, h - sh * 1.8, sx + sw * 1.1, h - sh * 1.1, sx + sw, h - 2);
        p.closePath();
        cel(ctx, p, sx, h - sh, sw * 2, P.stone, { shadow: 0.24, light: 0.14, line: 1.6, texture: 0.6, seed: seed + k });
        // a moss cap on the top, in the leaf greens
        ctx.save();
        ctx.clip(p);
        const m = new Path2D();
        m.ellipse(sx - sw * 0.25, h - sh * 1.85, sw * 0.95, sh * 0.42, -0.12, 0, Math.PI * 2);
        cel(ctx, m, sx - sw * 0.25, h - sh * 1.85, sw * 1.2, P.moss, { shadow: 0.2, light: 0.15, line: 0, texture: 0 });
        ctx.restore();
        ctx.strokeStyle = P.stone.ink;
        ctx.lineWidth = 1.6;
        ctx.stroke(p);
      }
      grass(ctx, w / 2, h - 1, 64, rr, P.moss);
    },
    3,
  );
  return { w, h, canvas };
}

/** Cel decor for the meadow, or null to fall back to the painterly set. */
export function celDecor(kind: string, seed: number): DecorArt | null {
  switch (kind) {
    case 'youngtree':
      return youngTree(seed);
    case 'berrybush':
      return berryBush(seed);
    case 'mossstones':
      return mossStones(seed);
  }
  return null;
}

// ------------------------------------------------------------------ the volcano

const BASALT: Tones = { light: '#a08880', mid: '#6a5654', dark: '#3c2c34', ink: '#1e1218' };
const ASH: Tones = { light: '#e0cec2', mid: '#b09c98', dark: '#7a6670', ink: '#3a2a30' };
const CHAR: Tones = { light: '#6a4a44', mid: '#3e2a2a', dark: '#22161c', ink: '#120a0e' };
const EMBER = tones('#ff7a2e', { warm: '#fff0a0', cool: '#a0201c', ink: '#5a1410' });

/** Basalt boulders with a cap of pale ash, cel-shaded, and cinders at their feet. */
function ashStones(seed: number): DecorArt {
  const w = 160;
  const h = 76;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 6);
      for (let k = 0; k < 3; k++) {
        const sx = 42 + k * 36 + rr() * 8;
        const sw = 18 + rr() * 14;
        const sh = 12 + rr() * 14;
        // an angular block: basalt breaks in facets, not round pebbles
        const p = new Path2D();
        p.moveTo(sx - sw, h - 2);
        p.lineTo(sx - sw * 1.05, h - sh * 1.1);
        p.lineTo(sx - sw * 0.55, h - sh * 1.85);
        p.lineTo(sx + sw * 0.25, h - sh * 1.95);
        p.lineTo(sx + sw * 0.95, h - sh * 1.35);
        p.lineTo(sx + sw, h - 2);
        p.closePath();
        cel(ctx, p, sx, h - sh, sw * 2, BASALT, { shadow: 0.3, light: 0.16, line: 1.6, texture: 0.5, seed: seed + k });
        // a facet edge running down the face
        ctx.save();
        ctx.clip(p);
        ctx.strokeStyle = 'rgba(30,18,24,0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx + sw * 0.25, h - sh * 1.95);
        ctx.lineTo(sx + sw * 0.1, h - sh);
        ctx.lineTo(sx + sw * 0.3, h - 2);
        ctx.stroke();
        const m = new Path2D();
        m.ellipse(sx - sw * 0.2, h - sh * 1.9, sw * 0.9, sh * 0.32, -0.1, 0, Math.PI * 2);
        cel(ctx, m, sx - sw * 0.2, h - sh * 1.9, sw, ASH, { shadow: 0.3, light: 0.2, line: 0, texture: 0 });
        ctx.restore();
        ctx.strokeStyle = BASALT.ink;
        ctx.lineWidth = 1.6;
        ctx.stroke(p);
      }
      // cinders
      for (let k = 0; k < 9; k++) {
        const x = 14 + rr() * (w - 28);
        const r = 1.6 + rr() * 2.4;
        cel(ctx, ellipsePath(x, h - 2 - r * 0.5, r * 1.3, r), x, h - 2, r * 2, BASALT, { shadow: 0.4, light: 0.2, line: 0.9, texture: 0 });
      }
    },
    3,
  );
  return { w, h, canvas };
}

/** A charred tree: a twisted black trunk splitting into bare limbs, with a warm rim where the light catches it. */
function charredTree(seed: number): DecorArt {
  const w = 220;
  const h = 260;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed);
      const limbs: Path2D[] = [];
      let minX = w / 2;
      let maxX = w / 2;
      let minY = h;
      const limb = (x0: number, y0: number, a: number, len: number, wd: number, depth: number) => {
        const x1 = x0 + Math.cos(a) * len;
        const y1 = y0 + Math.sin(a) * len;
        minX = Math.min(minX, x1 - wd - 3);
        maxX = Math.max(maxX, x1 + wd + 3);
        minY = Math.min(minY, y1 - wd - 3);
        const mx = (x0 + x1) / 2 + (rr() - 0.5) * len * 0.35;
        const my = (y0 + y1) / 2;
        // a tapered limb as a filled shape, so it reads as a form rather than a line
        const nx = -Math.sin(a);
        const ny = Math.cos(a);
        const p = new Path2D();
        p.moveTo(x0 + nx * wd, y0 + ny * wd);
        p.quadraticCurveTo(mx + nx * wd * 0.7, my + ny * wd * 0.7, x1 + nx * wd * 0.35, y1 + ny * wd * 0.35);
        p.lineTo(x1 - nx * wd * 0.35, y1 - ny * wd * 0.35);
        p.quadraticCurveTo(mx - nx * wd * 0.7, my - ny * wd * 0.7, x0 - nx * wd, y0 - ny * wd);
        p.closePath();
        limbs.push(p);
        if (depth > 0) {
          const n = depth > 2 ? 2 : 1 + Math.round(rr());
          for (let k = 0; k < n; k++) {
            const spread = (k === 0 ? -1 : 1) * (0.3 + rr() * 0.5);
            limb(x1, y1, a + spread, len * (0.62 + rr() * 0.15), wd * 0.6, depth - 1);
          }
        }
      };
      // the trunk, flared at the root
      const root = new Path2D();
      root.moveTo(w / 2 - 22, h - 2);
      root.quadraticCurveTo(w / 2 - 8, h - 20, w / 2 - 9, h - 60);
      root.lineTo(w / 2 + 9, h - 60);
      root.quadraticCurveTo(w / 2 + 10, h - 20, w / 2 + 26, h - 2);
      root.closePath();
      limbs.push(root);
      limb(w / 2, h - 50, -Math.PI / 2 + (rr() - 0.5) * 0.3, 70, 9, 4);
      // shrink the whole tree (about its root) until every twig is inside the canvas
      const k = Math.min(1, (w / 2 - 6) / Math.max(w / 2 - minX, maxX - w / 2), (h - 8) / (h - minY));
      ctx.translate(w / 2, h);
      ctx.scale(k, k);
      ctx.translate(-w / 2, -h);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = CHAR.ink;
      ctx.lineWidth = 3;
      for (const p of limbs) ctx.stroke(p);
      for (const p of limbs) {
        ctx.fillStyle = CHAR.mid;
        ctx.fill(p);
      }
      // the lit flank of each limb (light from the upper left), then a few glowing cracks in the trunk
      for (const p of limbs) {
        ctx.save();
        ctx.clip(p);
        ctx.translate(-3, -2);
        ctx.fillStyle = CHAR.light;
        ctx.fill(p);
        ctx.translate(5, 3);
        ctx.fillStyle = CHAR.mid;
        ctx.fill(p);
        ctx.restore();
      }
      ctx.strokeStyle = '#ff8a2e';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const y = h - 12 - k * 16 - rr() * 6;
        ctx.beginPath();
        ctx.moveTo(w / 2 - 4 + rr() * 4, y);
        ctx.lineTo(w / 2 - 1 + rr() * 4, y - 6);
        ctx.lineTo(w / 2 + 2, y - 10);
        ctx.stroke();
      }
    },
    2,
  );
  return { w, h, canvas, glows: [{ x: 0, y: 30, r: 40, color: '#ff7a2e', intensity: 0.35 }] };
}

/** Fire-lilies: a clump of ash-grey stems carrying flame-coloured trumpet flowers that glow. */
function fireLilies(seed: number): DecorArt {
  const w = 120;
  const h = 90;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 3);
      const n = 4 + Math.floor(rr() * 3);
      const heads: [number, number, number][] = [];
      for (let k = 0; k < n; k++) {
        const bx = w / 2 + (k - (n - 1) / 2) * 12 + (rr() - 0.5) * 6;
        const tall = 34 + rr() * 34;
        const lean = (k - (n - 1) / 2) * 5 + (rr() - 0.5) * 6;
        const tx = bx + lean;
        const ty = h - 2 - tall;
        ctx.strokeStyle = '#2a1e1c';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, h - 2);
        ctx.quadraticCurveTo(bx + lean * 0.2, h - 2 - tall * 0.6, tx, ty);
        ctx.stroke();
        ctx.strokeStyle = '#7a6a62';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        heads.push([tx, ty, lean]);
      }
      // blade leaves at the base
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k / 4 - 0.5) * 1.8;
        const len = 18 + rr() * 10;
        const p = new Path2D();
        const bx = w / 2 + (k - 2) * 6;
        p.moveTo(bx - 3, h - 1);
        p.quadraticCurveTo(bx + Math.cos(a) * len * 0.5 - 3, h - 1 + Math.sin(a) * len * 0.6, bx + Math.cos(a) * len, h - 1 + Math.sin(a) * len);
        p.quadraticCurveTo(bx + Math.cos(a) * len * 0.5 + 3, h - 1 + Math.sin(a) * len * 0.5, bx + 3, h - 1);
        p.closePath();
        cel(ctx, p, bx, h - 10, 16, ASH, { shadow: 0.35, light: 0.15, line: 1.1, texture: 0 });
      }
      for (const [x, y, lean] of heads) {
        // a trumpet of flame petals opening upward
        const f = new Path2D();
        const t = lean * 0.03;
        f.moveTo(x, y + 6);
        f.quadraticCurveTo(x - 9, y - 2, x - 8 + t * 10, y - 10);
        f.lineTo(x - 3 + t * 10, y - 5);
        f.lineTo(x + t * 10, y - 13);
        f.lineTo(x + 3 + t * 10, y - 5);
        f.lineTo(x + 8 + t * 10, y - 10);
        f.quadraticCurveTo(x + 9, y - 2, x, y + 6);
        f.closePath();
        cel(ctx, f, x, y - 3, 14, EMBER, { shadow: 0.25, light: 0.3, line: 1.1, texture: 0 });
        glint(ctx, x - 2 + t * 10, y - 4, 1.4, 2.4, 0, '#fff4b0');
      }
    },
    2,
  );
  return { w, h, canvas, sway: true, glows: [{ x: 0, y: 50, r: 46, color: '#ff8a2e', intensity: 0.45 }] };
}

/** A small fumarole: a ring of crusted rock around a glowing mouth, breathing a wisp of steam. */
function fumarole(seed: number): DecorArt {
  const w = 110;
  const h = 70;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed + 9);
      const mound = blob([
        [8, h - 1],
        [22, h - 14],
        [40, h - 24],
        [56, h - 26],
        [72, h - 23],
        [90, h - 13],
        [104, h - 1],
      ]);
      cel(ctx, mound, 56, h - 14, 26, BASALT, { shadow: 0.35, light: 0.18, line: 1.6, texture: 0.4, seed });
      const crust = blob([
        [36, h - 23],
        [46, h - 30],
        [66, h - 30],
        [76, h - 23],
        [66, h - 24],
        [46, h - 24],
      ]);
      cel(ctx, crust, 56, h - 27, 8, tones('#e2c060', { warm: '#fff4b0', ink: '#5a3418' }), { shadow: 0.4, light: 0.3, line: 1.1, texture: 0 });
      ctx.fillStyle = '#ff7a26';
      ctx.fill(ellipsePath(56, h - 27, 9, 2.6));
      ctx.fillStyle = '#ffd884';
      ctx.fill(ellipsePath(56, h - 27, 5, 1.4));
      // a wisp of steam: two cel puffs, pale on top, lilac beneath
      for (const [px, py, pr] of [
        [58, h - 42, 7],
        [62, h - 56, 9],
      ] as [number, number, number][]) {
        const puff = ellipsePath(px + rr() * 2, py, pr, pr * 0.8);
        cel(
          ctx,
          puff,
          px,
          py,
          pr * 2,
          { light: '#fff6ee', mid: '#e8dcdc', dark: '#b8a4b4', ink: '#8a7484' },
          { shadow: 0.3, light: 0.25, line: 0, texture: 0 },
        );
      }
    },
    2,
  );
  return { w, h, canvas, glows: [{ x: 0, y: 26, r: 30, color: '#ff7a2e', intensity: 0.5 }] };
}

/** Cel decor for the volcano, or null to fall back to the painterly set. */
export function celVolcanoDecor(kind: string, seed: number): DecorArt | null {
  switch (kind) {
    case 'deadtree':
      return charredTree(seed);
    case 'embers':
      return fireLilies(seed);
    case 'vent':
      return fumarole(seed);
    case 'mossstones':
      return ashStones(seed);
  }
  return null;
}

// ------------------------------------------------------------------ the cherry orchard in the sky

/** A stone lantern: a stepped plinth, a lit window box under a sweeping cap, cel-shaded lilac stone. */
function stoneLantern(seed: number): DecorArt {
  const w = 70;
  const h = 110;
  const S = ORCHARD.stone;
  const canvas = paintWorld(
    w,
    h,
    (ctx) => {
      const rr = makeRng(seed);
      const cx = w / 2;
      const block = (x0: number, y0: number, bw: number, bh: number) => {
        const p = new Path2D();
        p.roundRect(x0 - bw / 2, y0 - bh, bw, bh, 2);
        cel(ctx, p, x0, y0 - bh / 2, bw, S, { shadow: 0.3, light: 0.18, line: 1.5, texture: 0.4, seed: seed + Math.round(y0) });
      };
      block(cx, h - 1, 40, 10);
      block(cx, h - 11, 12, 34);
      block(cx, h - 45, 30, 7);
      // the light box: stone posts round a warm glowing window
      block(cx, h - 52, 26, 24);
      ctx.fillStyle = '#ffcf7a';
      ctx.fillRect(cx - 8, h - 72, 16, 15);
      ctx.fillStyle = '#fff2c0';
      ctx.fillRect(cx - 5, h - 69, 8, 9);
      ctx.strokeStyle = S.ink;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - 8, h - 72, 16, 15);
      // the cap: a sweeping roof with upturned corners and a knob
      const cap = new Path2D();
      cap.moveTo(cx - 26, h - 76);
      cap.quadraticCurveTo(cx - 16, h - 80, cx - 6, h - 92);
      cap.lineTo(cx + 6, h - 92);
      cap.quadraticCurveTo(cx + 16, h - 80, cx + 26, h - 76);
      cap.quadraticCurveTo(cx, h - 79, cx - 26, h - 76);
      cap.closePath();
      cel(ctx, cap, cx, h - 84, 30, S, { shadow: 0.35, light: 0.22, line: 1.5, texture: 0.3, seed });
      cel(
        ctx,
        (() => {
          const k = new Path2D();
          k.ellipse(cx, h - 95, 4, 4, 0, 0, Math.PI * 2);
          return k;
        })(),
        cx,
        h - 95,
        8,
        S,
        { shadow: 0.4, light: 0.3, line: 1.2, texture: 0 },
      );
      // moss on the plinth and fallen petals around the foot
      grass(ctx, cx, h - 1, 28, rr, ORCHARD.moss);
      for (let k = 0; k < 7; k++) {
        const px = 6 + rr() * (w - 12);
        ctx.fillStyle = k % 2 ? ORCHARD.leaf.light : ORCHARD.leaf.mid;
        ctx.beginPath();
        ctx.ellipse(px, h - 2 - rr() * 2, 2.4, 1.3, rr() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    3,
  );
  return { w, h, canvas, glows: [{ x: 0, y: 64, r: 44, color: '#ffc870', intensity: 0.6 }] };
}

/** Cel decor for the cherry orchard, or null to fall back to the painterly set. */
export function celOrchardDecor(kind: string, seed: number): DecorArt | null {
  switch (kind) {
    case 'youngtree':
      return youngTree(seed, ORCHARD);
    case 'berrybush':
      return berryBush(seed, ORCHARD);
    case 'mossstones':
      return mossStones(seed, ORCHARD);
    case 'lantern':
      return stoneLantern(seed);
  }
  return null;
}
