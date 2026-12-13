import { BERRY_DECOR, berryDecor } from './vista-berry';
import { mineDecor } from './vista-mine';
import { sakuraDecor } from './vista-sakura';
import { jungleDecor } from './vista-jungle';
// Painterly decor for the painted worlds: young trees, ferns, berry bushes, glowing caps and
// bellflowers, mossy stones. No outlines; light from above; glowing things carry real light sprites.
import { makeRng } from '../../sim/rng';
import { mix, paintWorld } from '../paint';
import type { DecorArt } from './decor';
import {
  canopy,
  deadTree,
  emberPlant,
  fern,
  glow,
  glowCaps,
  grassTuft,
  hangingStrands,
  noiseTexture,
  paintShape,
  blobPath,
  trunk,
  type Pal,
} from './painterly';
import { celDecor, celFactoryDecor, celOrchardDecor, celVolcanoDecor } from './cel-decor';
import { anemone, brainCoral, branchCoral, kelp } from './scenes';

interface DecorPalette {
  leaf: Pal;
  bark: Pal;
  stone: Pal;
  berry: string;
  berryGlow: string;
  cap: string;
  bell: string;
}

const PALETTES: Record<string, DecorPalette> = {
  meadow: {
    leaf: { lit: '#dcf47c', base: '#4e9c48', dark: '#18462c', rim: '#fff4b8' },
    bark: { lit: '#a49a70', base: '#5a5a46', dark: '#1c2422', rim: '#fff0c0' },
    stone: { lit: '#9a9886', base: '#55544a', dark: '#1a1e1c', rim: '#f4f0cc' },
    berry: '#e8365a',
    berryGlow: '#ff6a8a',
    cap: '#9ef0ff',
    bell: '#fff2a0',
  },
  ridge: {
    leaf: { lit: '#f0c870', base: '#9a6a2e', dark: '#3a1e12', rim: '#ffe4a0' },
    bark: { lit: '#7a4a3a', base: '#3a1e1e', dark: '#10060a', rim: '#ffc080' },
    stone: { lit: '#9a6050', base: '#46242a', dark: '#12060c', rim: '#ffc888' },
    berry: '#ff8a2a',
    berryGlow: '#ffb040',
    cap: '#ff9a3a',
    bell: '#ffd070',
  },
  grove: {
    leaf: { lit: '#ffe4f2', base: '#e88ab8', dark: '#5a2a5a', rim: '#fff4fa' },
    bark: { lit: '#9a8aa8', base: '#4a3a5a', dark: '#140e24', rim: '#f4e4ff' },
    stone: { lit: '#9a94ae', base: '#4e4862', dark: '#14101e', rim: '#f0e8ff' },
    berry: '#ff7ab8',
    berryGlow: '#ffb0d8',
    cap: '#c8e8ff',
    bell: '#fff2c0',
  },
  factory: {
    leaf: { lit: '#e8d070', base: '#7a8a3a', dark: '#2a2a12', rim: '#fff0c0' },
    bark: { lit: '#a08060', base: '#4a3424', dark: '#140c08', rim: '#ffe0a8' },
    stone: { lit: '#a8885e', base: '#54402c', dark: '#160e08', rim: '#ffe8b8' },
    berry: '#ffc040',
    berryGlow: '#ffd870',
    cap: '#ffe0a0',
    bell: '#fff0b0',
  },
  caverns: {
    leaf: { lit: '#ffe0f4', base: '#d888c8', dark: '#5a3080', rim: '#ffffff' },
    bark: { lit: '#a890c8', base: '#4a3a6a', dark: '#140e24', rim: '#f4e4ff' },
    stone: { lit: '#d8b0b8', base: '#8a5e6c', dark: '#2a1620', rim: '#ffe8f0' },
    berry: '#a8e8ff',
    berryGlow: '#c8f0ff',
    cap: '#a8e8ff',
    bell: '#ffb8e8',
  },
  rift: {
    leaf: { lit: '#fff8c0', base: '#e8c8a0', dark: '#9a7a7a', rim: '#ffffff' },
    bark: { lit: '#f4e0c8', base: '#b8988a', dark: '#5a4450', rim: '#fff8ec' },
    stone: { lit: '#fff4e0', base: '#e0c4a0', dark: '#8a6a6a', rim: '#ffffff' },
    berry: '#ffb0c8',
    berryGlow: '#ffe0b0',
    cap: '#ffd8a0',
    bell: '#fff0c0',
  },
  deep: {
    leaf: { lit: '#8afaf0', base: '#1a7a8a', dark: '#04203a', rim: '#c8ffff' },
    bark: { lit: '#4a6670', base: '#1a2a32', dark: '#03080c', rim: '#5af0ff' },
    stone: { lit: '#4a6670', base: '#1a2a32', dark: '#03080c', rim: '#5af0ff' },
    berry: '#5af8ff',
    berryGlow: '#8af8ff',
    cap: '#5af8ff',
    bell: '#c88aff',
  },
  bay: {
    leaf: { lit: '#b8f080', base: '#3a9a5a', dark: '#0e4a3a', rim: '#e8ffc0' },
    bark: { lit: '#7ad8d8', base: '#2a7a98', dark: '#08304e', rim: '#c8fff4' },
    stone: { lit: '#8ad8d8', base: '#2a7a98', dark: '#08304e', rim: '#c8fff4' },
    berry: '#ff7a9a',
    berryGlow: '#7af8ff',
    cap: '#ff9ae8',
    bell: '#7af8ff',
  },
  marshmallow: {
    // snow-laden canopies: white on top, lilac-blue in the shade, as befits the snowy peaks
    leaf: { lit: '#ffffff', base: '#dce4f4', dark: '#6a78a8', rim: '#ffffff' },
    bark: { lit: '#b8a8c8', base: '#5a4a6a', dark: '#1a1428', rim: '#ffffff' },
    stone: { lit: '#ffffff', base: '#e8dcf0', dark: '#9a94c8', rim: '#ffffff' },
    berry: '#ff8ac0',
    berryGlow: '#ffc0dc',
    cap: '#c8e0ff',
    bell: '#ffd0e8',
  },
  jungle: {
    leaf: { lit: '#a8f4a0', base: '#2a8a6a', dark: '#0c2a36', rim: '#d8ffc0' },
    bark: { lit: '#9a8aaa', base: '#43385a', dark: '#140e24', rim: '#e0d0ff' },
    stone: { lit: '#8a84a0', base: '#4a4660', dark: '#14121e', rim: '#e8e0ff' },
    berry: '#9a3ae8',
    berryGlow: '#c87aff',
    cap: '#ff9ae8',
    bell: '#c8ff90',
  },
};

export const PAINTED_DECOR = BERRY_DECOR;

export function paintedDecor(theme: string, kind: string, seed: number): DecorArt | null {
  const P = PALETTES[theme];
  if (!P) return null;
  if (theme === 'meadow') {
    const c = berryDecor(kind, seed) ?? celDecor(kind, seed);
    if (c) return c;
  }
  if (theme === 'ridge') {
    const c = mineDecor(kind, seed) ?? celVolcanoDecor(kind, seed);
    if (c) return c;
  }
  if (theme === 'grove') {
    const c = sakuraDecor(kind, seed) ?? celOrchardDecor(kind, seed);
    if (c) return c;
  }
  if (theme === 'jungle') {
    const c = jungleDecor(kind, seed);
    if (c) return c;
  }
  if (theme === 'factory') {
    const c = celFactoryDecor(kind, seed);
    if (c) return c;
  }
  const LEAF = P.leaf;
  const BARK = P.bark;
  const STONE = P.stone;
  const rng = makeRng(seed);
  switch (kind) {
    case 'youngtree': {
      const w = 200 + rng() * 60;
      const h = 240 + rng() * 60;
      return {
        w,
        h,
        sway: true,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 1);
            const [tx, ty] = trunk(ctx, w / 2, h - 4, h * 0.62, 14 + r() * 6, r, BARK);
            // (in the Grape Jungle the canopy is violet, as in the temple and Grapezilla mockups;
            // only the ferns and moss below stay green)
            const CAN = theme === 'jungle' ? { lit: '#c8a0ec', base: '#7a52a8', dark: '#2e1c4a', rim: '#f4e4ff' } : LEAF;
            canopy(ctx, tx, Math.max(ty, 80), w * 0.36, 62, r, CAN, 1.2);
            hangingStrands(ctx, tx - w * 0.3, tx + w * 0.3, Math.max(ty, 80) + 30, r, theme === 'jungle' ? '#4a7a3a' : mix(LEAF.dark, LEAF.base, 0.4), 6, [20, 50]);
            if (theme === 'jungle')
              for (let i = 0; i < 4; i++) {
                // a few grape clusters hanging in the canopy
                const gx = tx + (r() - 0.5) * w * 0.5;
                const gy = Math.max(ty, 80) + 10 + r() * 30;
                for (let k = 0; k < 6; k++) {
                  ctx.fillStyle = k < 3 ? '#5a2a8a' : '#8a4ac8';
                  ctx.beginPath();
                  ctx.arc(gx + ((k % 3) - 1) * 4, gy + Math.floor(k / 3) * 5 + (k > 4 ? 5 : 0), 3, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            for (let i = 0; i < 4; i++) grassTuft(ctx, w / 2 + (r() - 0.5) * 60, h - 2, 12 + r() * 8, r, LEAF.base, LEAF.lit);
          },
          2,
        ),
      };
    }
    case 'fernclump': {
      const w = 130;
      const h = 80;
      return {
        w,
        h,
        sway: true,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 2);
            fern(ctx, w / 2 - 18, h - 2, 46, r, mix(LEAF.base, LEAF.dark, 0.3), LEAF.lit);
            fern(ctx, w / 2 + 16, h - 2, 52, r, LEAF.base, LEAF.lit);
          },
          2,
        ),
      };
    }
    case 'berrybush': {
      const w = 120 + rng() * 30;
      const h = 76;
      const berries: [number, number][] = [];
      const canvas = paintWorld(
        w,
        h,
        (ctx) => {
          const r = makeRng(seed + 3);
          canopy(ctx, w / 2, h - 30, w * 0.38, 26, r, LEAF, 0.9);
          for (let k = 0; k < 7; k++) {
            const bx = w / 2 + (r() - 0.5) * w * 0.6;
            const by = h - 30 + (r() - 0.3) * 30;
            berries.push([bx, by]);
            glow(ctx, bx, by, 8, P.berryGlow, 0.4);
            ctx.fillStyle = P.berry;
            ctx.beginPath();
            ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,230,230,0.8)';
            ctx.beginPath();
            ctx.arc(bx - 1, by - 1.2, 1, 0, Math.PI * 2);
            ctx.fill();
          }
        },
        2,
      );
      return { w, h, canvas, glows: [{ x: 0, y: 34, r: 60, color: P.berryGlow, intensity: 0.25 }] };
    }
    case 'glowcaps': {
      const w = 70;
      const h = 50;
      return {
        w,
        h,
        canvas: paintWorld(w, h, (ctx) => glowCaps(ctx, w / 2, h - 2, 14, makeRng(seed + 4), '#e4eee0', P.cap, P.cap), 3),
        glows: [{ x: 0, y: 14, r: 70, color: P.cap, intensity: 0.7 }],
      };
    }
    case 'bellflowers': {
      const w = 80;
      const h = 110;
      const canvas = paintWorld(
        w,
        h,
        (ctx) => {
          const r = makeRng(seed + 5);
          for (let k = 0; k < 4; k++) {
            const x = w / 2 + (k - 1.5) * 12 + (r() - 0.5) * 6;
            const sh = 60 + r() * 40;
            const lean = (r() - 0.5) * 24;
            ctx.strokeStyle = LEAF.dark;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, h - 2);
            ctx.quadraticCurveTo(x + lean * 0.3, h - sh * 0.6, x + lean, h - sh);
            ctx.stroke();
            const fx = x + lean;
            const fy = h - sh;
            glow(ctx, fx, fy + 5, 16, P.bell, 0.5);
            ctx.fillStyle = '#fff6c8';
            ctx.beginPath();
            ctx.moveTo(fx - 5, fy);
            ctx.quadraticCurveTo(fx - 6, fy + 9, fx - 3, fy + 10);
            ctx.lineTo(fx + 3, fy + 10);
            ctx.quadraticCurveTo(fx + 6, fy + 9, fx + 5, fy);
            ctx.closePath();
            ctx.fill();
          }
          for (let i = 0; i < 3; i++) grassTuft(ctx, w / 2 + (r() - 0.5) * 40, h - 2, 18, r, LEAF.base, LEAF.lit);
        },
        3,
      );
      return { w, h, canvas, sway: true, glows: [{ x: 0, y: 70, r: 70, color: P.bell, intensity: 0.45 }] };
    }
    case 'kelpclump': {
      const w = 140;
      const h = 260;
      return {
        w,
        h,
        sway: true,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 11);
            for (let i = 0; i < 3; i++) kelp(ctx, w / 2 + (i - 1) * 22 + (r() - 0.5) * 10, h - 2, h * (0.6 + r() * 0.35), r, LEAF);
          },
          2,
        ),
      };
    }
    case 'coral': {
      // branch tips can splay out nearly sideways, so the canvas is wide
      const w = 260;
      const h = 140;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 12);
            const colors = ['#ff7a9a', '#ffa060', '#c87af0', '#ffd070'];
            const c = colors[seed % colors.length];
            branchCoral(ctx, w / 2 - 16, h - 2, 120, r, c, '#ffffff');
            brainCoral(ctx, w / 2 + 34, h - 2, 26, r, colors[(seed + 1) % colors.length], noiseTexture(64, 4, seed, 3));
          },
          2,
        ),
      };
    }
    case 'anemones': {
      const w = 150;
      const h = 110;
      return {
        w,
        h,
        sway: true,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 13);
            anemone(ctx, w / 2 - 22, h - 2, 34, r, P.berryGlow);
            anemone(ctx, w / 2 + 20, h - 2, 28, r, P.cap);
          },
          2,
        ),
        glows: [{ x: 0, y: 30, r: 70, color: P.berryGlow, intensity: 0.5 }],
      };
    }
    case 'deadtree': {
      const w = 220;
      const h = 210;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 7);
            deadTree(ctx, w / 2, h - 4, h * 0.62, r, BARK.dark);
            for (let i = 0; i < 3; i++) grassTuft(ctx, w / 2 + (r() - 0.5) * 50, h - 2, 12, r, LEAF.base, LEAF.lit);
          },
          2,
        ),
      };
    }
    case 'embers': {
      const w = 90;
      const h = 70;
      return {
        w,
        h,
        sway: true,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 8);
            emberPlant(ctx, w / 2 - 12, h - 2, 46, r, BARK.dark, P.berryGlow);
            emberPlant(ctx, w / 2 + 14, h - 2, 38, r, BARK.dark, P.cap);
            for (let i = 0; i < 3; i++) grassTuft(ctx, w / 2 + (r() - 0.5) * 50, h - 2, 14, r, LEAF.base, LEAF.lit);
          },
          3,
        ),
        glows: [{ x: 0, y: 36, r: 60, color: P.berryGlow, intensity: 0.5 }],
      };
    }
    case 'mossstones': {
      const w = 150;
      const h = 70;
      return {
        w,
        h,
        canvas: paintWorld(
          w,
          h,
          (ctx) => {
            const r = makeRng(seed + 6);
            for (let k = 0; k < 3; k++) {
              const sx = 40 + k * 34 + r() * 8;
              const sw = 18 + r() * 14;
              const sh = 12 + r() * 14;
              const p = blobPath(sx, h - sh * 0.8, sw, sh, r, 0.1, 12);
              paintShape(ctx, p, { top: STONE.lit, bottom: STONE.dark, y0: h - sh * 1.8, y1: h, x0: 0, x1: w, rim: STONE.rim, rimWidth: 3, rimAlpha: 0.5 });
              ctx.save();
              ctx.clip(p);
              ctx.fillStyle = LEAF.base;
              ctx.globalAlpha = 0.85;
              ctx.beginPath();
              ctx.ellipse(sx - sw * 0.2, h - sh * 1.6, sw * 0.8, sh * 0.5, -0.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            for (let i = 0; i < 4; i++) grassTuft(ctx, 10 + r() * (w - 20), h - 1, 10 + r() * 8, r, LEAF.base, LEAF.lit);
          },
          3,
        ),
      };
    }
  }
  return null;
}
