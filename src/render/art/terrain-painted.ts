// Painterly terrain: mossy stone instead of cartoon dirt and grass. Same sizes and tiling contracts
// as the classic painters in terrain.ts, so the level view can use either. No outlines: form comes
// from light (a soft rim along every upper edge), shadow (ambient occlusion toward the base) and
// texture (tileable noise and brush dabs).
import type { ThemeId } from '../../sim/types';
import { makeRng } from '../../sim/rng';
import { linear, mix, paintWorld, shade, type Ctx } from '../paint';
import { blobPath, dabs, glow, grain, grassTuft, hangingStrands, noiseTexture, occlude, paintShape, rimLight, wrap, type Pal } from './painterly';
import { BODY_H, TILE_W, TOP_H } from './terrain';
import { FINISH, sprite } from './finish';

export interface TerrainPalette {
  rock: Pal;
  moss: Pal;
  /** tiny lights scattered in the moss (flowers, glow caps) */
  sparks: string[];
  /** magma glowing in the cracks of the bedrock (volcanic ground) */
  glow?: string;
  /** a different stone for the bedrock below the soil */
  bed?: string;
  /** roots hanging down through the topsoil */
  roots?: boolean;
  /** bedrock laid in courses of sandstone blocks */
  layered?: boolean;
}

export const PAINTED_TERRAIN: Partial<Record<ThemeId, TerrainPalette>> = {
  meadow: {
    // rich brown topsoil over grey stone, under a deep green turf lit gold at the tips
    rock: { lit: '#ac8458', base: '#6a4630', dark: '#26180f', rim: '#ffe0b0' },
    moss: { lit: '#d8e070', base: '#6a9434', dark: '#2a4a1c', rim: '#fff6c0' },
    sparks: ['#ffffff', '#ffe890', '#ffc0d0'],
    bed: '#c4a47c',
    layered: true,
    roots: true,
  },
  ridge: {
    // basalt under a crust of pale ash, with magma glowing in the deep cracks
    // (shadows stay warm and coloured, a deep plum-brown, never black)
    rock: { lit: '#9a8a7e', base: '#665650', dark: '#3e2c2c', rim: '#ffa060' },
    moss: { lit: '#a8968a', base: '#6a5a54', dark: '#44322e', rim: '#ffc890' },
    sparks: ['#ffb040', '#ff7a2a', '#ffe080'],
    glow: '#ff7a26',
  },
  grove: {
    // warm stone under bright moss, lit by day (a rosy umber, kin to the blossom: not cold grey)
    rock: { lit: '#bca698', base: '#86706a', dark: '#44322e', rim: '#fff4e8' },
    moss: { lit: '#d4ec8a', base: '#86b04e', dark: '#3e6a32', rim: '#fff8d8' },
    sparks: ['#ffd0f0', '#fff4c0', '#c8e8ff'],
    // the sakura islands' roots reach down through the stone (the level 3 concept painting), and
    // the Root Hollows are named for them
    roots: true,
  },
  factory: {
    // (brickwork: warm, sooty reds)
    // (brickwork: muted, sooty brown-reds as in the concept painting's hall)
    rock: { lit: '#a47a62', base: '#6a4636', dark: '#2a1c16', rim: '#ffe0a8' },
    moss: { lit: '#e8c070', base: '#9a6a34', dark: '#3a2412', rim: '#fff0c0' },
    sparks: ['#ffd890', '#fff0c0', '#ffb040'],
  },
  caverns: {
    // warm mauve-brown rock, as in the concept painting; the floss and crystals carry the pink
    rock: { lit: '#d0a0a8', base: '#7a5260', dark: '#26141c', rim: '#ffe4ec' },
    moss: { lit: '#fff0fa', base: '#f4a8d8', dark: '#b05a80', rim: '#ffffff' },
    sparks: ['#ff9ad8', '#a8e8ff', '#d0a8ff'],
  },
  deep: {
    // slate rock in the teal murk, as in the concept painting: cracked, lit cool on its upper edges
    rock: { lit: '#6a8a94', base: '#2e4450', dark: '#0c1a22', rim: '#7af0ff' },
    moss: { lit: '#8afaf0', base: '#2a8a98', dark: '#0e3040', rim: '#c8ffff' },
    sparks: ['#5af8ff', '#8ab0ff', '#c88aff'],
  },
  rift: {
    // grey-tan stone under green moss, as in the concept painting
    rock: { lit: '#e8d2ac', base: '#a88c70', dark: '#4e3a34', rim: '#fff4dc' },
    moss: { lit: '#d8ec7a', base: '#8ab04a', dark: '#46682e', rim: '#fffad0' },
    sparks: ['#ffe8a0', '#ffd0e0', '#d8f0ff'],
  },
  bay: {
    // sandy sediment cliffs, as in the concept painting (the water tints them)
    rock: { lit: '#e8d4a4', base: '#a88a60', dark: '#3a3428', rim: '#fff4dc' },
    moss: { lit: '#f6e4b4', base: '#d8b880', dark: '#9a8058', rim: '#fff6dc' },
    sparks: ['#7af8ff', '#ff9ae8', '#c8ff8a'],
  },
  marshmallow: {
    // warm brown cliffs under thick snow, as in the concept painting
    rock: { lit: '#c89a7e', base: '#7a4e3c', dark: '#2a1812', rim: '#fff0e0' },
    moss: { lit: '#ffffff', base: '#f0f0f8', dark: '#a8b8dc', rim: '#ffffff' },
    sparks: ['#ffffff', '#ffd0e8', '#c8e0ff'],
  },
  jungle: {
    // the temple and Grapezilla mockups: warm grey-violet stone, olive moss lit yellow on its lip
    rock: { lit: '#8a7e8a', base: '#4a4050', dark: '#18121c', rim: '#ece0f0' },
    moss: { lit: '#d4e47e', base: '#78a040', dark: '#26401e', rim: '#f6fac8' },
    sparks: ['#ff9ae8', '#c8ff90', '#9ae8ff'],
  },
};

export const PLATFORM_H = 72;

/** A stone strata texture: rounded slabs packed in rough rows, lit on top, cracked, mossy in places. */
export function paintedGroundBody(id: ThemeId, seed: number): HTMLCanvasElement {
  const p = PAINTED_TERRAIN[id]!;
  const tex = noiseTexture(256, 8, 911, 5, 2);
  return paintWorld(
    TILE_W,
    BODY_H,
    (ctx, w, h) => {
      const rng = makeRng(seed);
      ctx.fillStyle = p.rock.dark;
      ctx.fillRect(0, 0, w, h);
      // rows of slabs; each row offset so joints never line up
      let y = 6;
      let row = 0;
      while (y < h + 20) {
        const rh = 18 + rng() * 16;
        let x = -rng() * 40;
        while (x < w) {
          const sw = 40 + rng() * 56;
          const cx = x + sw / 2;
          const cy = y + rh / 2;
          const shapeSeed = Math.floor(rng() * 1e9);
          const draw = (xx: number) => {
            const r = makeRng(shapeSeed);
            const path = blobPath(xx, cy, sw / 2 - 1.2, rh / 2 - 1.2, r, 0.08, 12);
            const depth = Math.min(1, y / h);
            paintShape(ctx, path, {
              top: mix(p.rock.lit, p.rock.base, 0.35 + depth * 0.5),
              bottom: mix(p.rock.base, p.rock.dark, 0.3 + depth * 0.5),
              y0: cy - rh / 2,
              y1: cy + rh / 2,
              x0: xx - sw / 2 - 2,
              x1: xx + sw / 2 + 2,
              rim: p.rock.rim,
              rimWidth: 3,
              rimAlpha: 0.35 * (1 - depth * 0.7),
            });
          };
          draw(cx);
          if (cx - sw / 2 < 0) draw(cx + w);
          if (cx + sw / 2 > w) draw(cx - w);
          x += sw;
        }
        y += rh;
        row++;
      }
      // texture over everything, then moss creeping down from the top
      grain(ctx, 0, 0, w, h, tex, 0.5, 'overlay', 0.5);
      ctx.save();
      const mg = ctx.createLinearGradient(0, 0, 0, 34);
      mg.addColorStop(0, shade(p.moss.base, -0.15, 0.55));
      mg.addColorStop(1, shade(p.moss.base, 0, 0));
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, w, 34);
      ctx.restore();
      void row;
    },
    2,
  );
}

/** The walkable top: a cushion of moss with a lit, lumpy edge, grass and a fringe hanging over the rock. */
export function paintedGroundTop(id: ThemeId, seed: number): HTMLCanvasElement {
  if (id === 'ridge') return ashCrustTop(seed);
  if (id === 'factory') return steelLipTop();
  if (id === 'marshmallow') return snowCrustTop(seed);
  const p = PAINTED_TERRAIN[id]!;
  const tex = noiseTexture(256, 12, 913, 4);
  return paintWorld(
    TILE_W,
    TOP_H,
    (ctx, w) => {
      const rng = makeRng(seed);
      const surface = 10;
      // the moss body: lumpy top just above the walkable line, wavy underside
      const top = (x: number) => surface - 2.5 - Math.sin((x / w) * Math.PI * 6 + 1) * 1.2 - Math.sin((x / w) * Math.PI * 14) * 0.7;
      const under = (x: number) => surface + 13 + Math.sin((x / w) * Math.PI * 4 + 2) * 3 + Math.sin((x / w) * Math.PI * 10) * 2;
      const body = new Path2D();
      body.moveTo(0, top(0));
      for (let x = 0; x <= w; x += 2) body.lineTo(x, top(x));
      for (let x = w; x >= 0; x -= 2) body.lineTo(x, under(x));
      body.closePath();
      paintShape(ctx, body, { top: p.moss.lit, bottom: p.moss.dark, y0: surface - 4, y1: surface + 16, x0: 0, x1: w, tex, texAlpha: 0.5, texScale: 0.5 });
      rimLight(ctx, body, p.moss.rim, 2.5, 0.8, 0, w, surface - 6, surface + 18);
      if (id === 'bay') {
        // the seabed: a lip of packed sand, with shells and pebbles in it, never grass
        for (let i = 0; i < 4; i++) {
          const x = 8 + rng() * (w - 16);
          const y = surface + 1 + rng() * 5;
          if (i % 2) {
            ctx.fillStyle = i === 1 ? '#f0b8a8' : '#fff0dc';
            ctx.beginPath();
            ctx.moveTo(x - 3.5, y + 1.5);
            ctx.quadraticCurveTo(x, y - 4.5, x + 3.5, y + 1.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#a87a60';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(x, y + 1.5);
            ctx.lineTo(x, y - 2.5);
            ctx.stroke();
          } else {
            ctx.fillStyle = '#b8a07a';
            ctx.beginPath();
            ctx.ellipse(x, y, 2.4, 1.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return;
      }
      // the moss top is lumpy: lit clumps along the crown, darker hollows lower down (wrapped, so
      // the strip still tiles)
      const lump = makeRng(seed + 17);
      ctx.save();
      ctx.clip(body);
      for (let i = 0; i < 30; i++) {
        const x = lump() * w;
        const r = 2.4 + lump() * 3.2;
        const y = top(x) + 1.2 + lump() * 4;
        wrap(w, x, r + 1, (xx) => {
          ctx.globalAlpha = 0.3 + lump() * 0.2;
          ctx.fillStyle = p.moss.lit;
          ctx.beginPath();
          ctx.ellipse(xx, y, r, r * 0.55, 0, Math.PI, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 18; i++) {
        const x = lump() * w;
        const r = 3 + lump() * 4;
        const y = surface + 6 + lump() * 5;
        wrap(w, x, r + 1, (xx) => {
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = p.moss.dark;
          ctx.beginPath();
          ctx.ellipse(xx, y, r, r * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
      // the moss hangs over the rock face in soft rounded tongues, each shaded beneath and lit on its
      // left flank, with a few fine strands trailing from them
      const hang = makeRng(seed + 31);
      const tongueMid = mix(p.moss.base, p.moss.dark, 0.6);
      const tongueDark = shade(p.moss.dark, -0.25);
      for (let i = 0; i < 9; i++) {
        const tx = (i + 0.2 + hang() * 0.6) * (w / 9);
        const tw = 3 + hang() * 4;
        const tl = 3 + hang() * 7;
        const strand = hang() < 0.45 ? 5 + hang() * 11 : 0;
        const lean = (hang() - 0.5) * 3;
        const litEdge = hang() < 0.6 ? 0.22 + hang() * 0.2 : 0;
        wrap(w, tx, tw + 4, (x) => {
          const y0 = under(x) - 3;
          const t = new Path2D();
          t.moveTo(x - tw, y0);
          t.bezierCurveTo(x - tw, y0 + tl * 0.7, x - tw * 0.4, y0 + tl, x, y0 + tl);
          t.bezierCurveTo(x + tw * 0.5, y0 + tl, x + tw, y0 + tl * 0.6, x + tw, y0);
          t.closePath();
          ctx.fillStyle = tongueMid;
          ctx.fill(t);
          ctx.save();
          ctx.clip(t);
          ctx.fillStyle = tongueDark;
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.ellipse(x + tw * 0.45, y0 + tl * 0.75, tw * 0.9, tl * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = litEdge;
          ctx.strokeStyle = p.moss.lit;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - tw + 0.6, y0);
          ctx.quadraticCurveTo(x - tw + 0.4, y0 + tl * 0.75, x - tw * 0.2, y0 + tl - 0.6);
          ctx.stroke();
          ctx.restore();
          if (strand) {
            ctx.globalAlpha = 0.85;
            ctx.strokeStyle = tongueDark;
            ctx.lineCap = 'round';
            for (let k = 0; k < 4; k++) {
              const u0 = k / 4;
              const u1 = (k + 1) / 4;
              ctx.lineWidth = 1.3 * (1 - u0) + 0.3;
              ctx.beginPath();
              ctx.moveTo(x + lean * u0 * u0, y0 + tl - 1 + strand * u0);
              ctx.lineTo(x + lean * u1 * u1, y0 + tl - 1 + strand * u1);
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        });
      }
      // grass blades and tiny lights
      for (let i = 0; i < 10; i++) {
        const x = 6 + (i / 10) * (w - 12) + rng() * 6;
        grassTuft(ctx, x, surface - 1, 6 + rng() * 6, rng, p.moss.base, p.moss.lit);
      }
      for (let i = 0; i < 3; i++) {
        const x = 8 + rng() * (w - 16);
        const c = p.sparks[Math.floor(rng() * p.sparks.length)];
        glow(ctx, x, surface - 3, 5, c, 0.6);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, surface - 3, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    4,
  );
}

/** The end of a stretch of ground: the stone rounds away into shadow, with moss tumbling over the corner. */
export function paintedEdge(id: ThemeId, side: -1 | 1): HTMLCanvasElement {
  const p = PAINTED_TERRAIN[id]!;
  return paintWorld(
    30,
    BODY_H + 12,
    (ctx, w, h) => {
      const top = 12;
      ctx.save();
      if (side === 1) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      const g = ctx.createLinearGradient(0, 0, 24, 0);
      g.addColorStop(0, shade(p.rock.dark, -0.2, 0.95));
      g.addColorStop(0.5, shade(p.rock.dark, 0, 0.45));
      g.addColorStop(1, shade(p.rock.dark, 0, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, top + 6, 24, h);
      // moss tumbling over the corner
      const rng = makeRng(side + 5);
      const lump = new Path2D();
      lump.moveTo(16, top - 3);
      lump.quadraticCurveTo(-1, top - 4, -1, top + 10);
      lump.quadraticCurveTo(2, top + 24, 6, top + 18);
      lump.quadraticCurveTo(10, top + 26, 16, top + 16);
      lump.closePath();
      paintShape(ctx, lump, { top: p.moss.lit, bottom: p.moss.dark, y0: top - 4, y1: top + 24, x0: -2, x1: 18, rim: p.moss.rim, rimWidth: 2, rimAlpha: 0.7 });
      hangingStrands(ctx, 0, 10, top + 16, rng, p.moss.dark, 4, [8, 26], true);
      ctx.restore();
    },
    3,
  );
}

/** A floating slab of mossy stone with roots and moss trailing beneath. Canvas (w + 12) x PLATFORM_H. */
export function paintedPlatform(id: ThemeId, w: number, seed: number): HTMLCanvasElement {
  const p = PAINTED_TERRAIN[id]!;
  const pad = 6;
  const tex = noiseTexture(256, 8, 917, 5, 2);
  return sprite(
    w + pad * 2,
    PLATFORM_H,
    (ctx) => {
      const rng = makeRng(seed);
      const top = 8;
      const x0 = pad;
      const x1 = pad + w;
      // stone body tapering to a rough keel
      const pts: [number, number][] = [];
      const n = Math.max(6, Math.round(w / 18));
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const depth = 10 + Math.sin(u * Math.PI) * (18 + rng() * 10);
        pts.push([x0 + u * w, top + depth]);
      }
      const body = new Path2D();
      body.moveTo(x0 - 3, top + 2);
      body.lineTo(x1 + 3, top + 2);
      body.quadraticCurveTo(x1 + 2, top + 10, pts[n][0], pts[n][1]);
      for (let i = n - 1; i >= 0; i--) {
        const [ax, ay] = pts[i + 1];
        const [bx, by] = pts[i];
        body.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 3, bx, by);
      }
      body.quadraticCurveTo(x0 - 2, top + 10, x0 - 3, top + 2);
      body.closePath();
      paintShape(ctx, body, { top: p.rock.base, bottom: p.rock.dark, y0: top, y1: top + 40, x0: 0, x1: w + pad * 2, tex, texAlpha: 0.55, texScale: 0.5 });
      // slab joints
      ctx.save();
      ctx.clip(body);
      ctx.strokeStyle = shade(p.rock.dark, -0.2, 0.6);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < w / 40; i++) {
        const x = x0 + rng() * w;
        ctx.beginPath();
        ctx.moveTo(x, top + 8);
        ctx.lineTo(x + (rng() - 0.5) * 8, top + 34);
        ctx.stroke();
      }
      ctx.restore();
      occlude(ctx, body, top + 14, top + 44, p.rock.dark, 0.7);
      // roots and moss trailing beneath
      hangingStrands(ctx, x0 + 6, x1 - 6, top + 22, rng, mix(p.moss.dark, p.rock.dark, 0.3), Math.round(w / 14), [8, 30], true);
      // moss cap
      const cap = new Path2D();
      cap.moveTo(x0 - 4, top + 3);
      for (let x = x0 - 4; x <= x1 + 4; x += 3) cap.lineTo(x, top - 1.5 - Math.sin(x * 0.35) * 0.9 - rng() * 0.6);
      cap.lineTo(x1 + 4, top + 4);
      for (let x = x1 + 4; x >= x0 - 4; x -= 4) cap.lineTo(x, top + 7 + Math.sin(x * 0.2) * 2 + rng() * 2);
      cap.closePath();
      paintShape(ctx, cap, {
        top: p.moss.lit,
        bottom: p.moss.dark,
        y0: top - 3,
        y1: top + 10,
        x0: 0,
        x1: w + pad * 2,
        rim: p.moss.rim,
        rimWidth: 2,
        rimAlpha: 0.8,
      });
      for (let i = 0; i < w / 14; i++) grassTuft(ctx, x0 + rng() * w, top - 0.5, 5 + rng() * 5, rng, p.moss.base, p.moss.lit);
      for (let i = 0; i < Math.max(1, w / 60); i++) {
        const x = x0 + 6 + rng() * (w - 12);
        const c = p.sparks[Math.floor(rng() * p.sparks.length)];
        glow(ctx, x, top - 2, 5, c, 0.6);
      }
    },
    { ...FINISH.prop, ink: 0, ao: 0.12, grain: 0.06 },
    3,
  );
}

/** A mossy boulder filling w x h (plus padding), painted from light to shadow. */
export function paintedRock(id: ThemeId, w: number, h: number, seed: number): HTMLCanvasElement {
  const p = PAINTED_TERRAIN[id]!;
  const pad = 6;
  const tex = noiseTexture(256, 8, 919, 5, 1.5);
  return sprite(
    w + pad * 2,
    h + pad * 2,
    (ctx: Ctx) => {
      const rng = makeRng(seed);
      const cx = pad + w / 2;
      const path = new Path2D();
      // flat bottom, rounded top
      path.moveTo(pad - 2, pad + h + 2);
      path.bezierCurveTo(pad - 4, pad + h * 0.3, pad + w * 0.2, pad - 1, cx + (rng() - 0.5) * w * 0.1, pad);
      path.bezierCurveTo(pad + w * 0.8, pad - 1, pad + w + 4, pad + h * 0.35, pad + w + 2, pad + h + 2);
      path.closePath();
      paintShape(ctx, path, {
        top: p.rock.lit,
        bottom: mix(p.rock.base, p.rock.dark, 0.35),
        y0: pad,
        y1: pad + h * 1.2,
        x0: 0,
        x1: w + pad * 2,
        tex,
        texAlpha: 0.4,
        texScale: 0.5,
        rim: p.rock.rim,
        rimWidth: 4,
        rimAlpha: 0.5,
      });
      ctx.save();
      ctx.clip(path);
      dabs(ctx, rng, Math.round((w * h) / 60), { x: pad, y: pad, w, h: h * 0.8 }, [p.rock.lit, p.rock.base], [3, 7], 0.2, 0.8, 0.25);
      // moss draped over the crown
      const moss = new Path2D();
      moss.moveTo(pad - 4, pad + h * 0.25);
      for (let x = pad - 4; x <= pad + w + 4; x += 4) moss.lineTo(x, pad + h * 0.25 + Math.sin(x * 0.3) * 3 + rng() * 6 + Math.abs(x - cx) * 0.12);
      moss.lineTo(pad + w + 4, pad - 6);
      moss.lineTo(pad - 4, pad - 6);
      moss.closePath();
      ctx.clip(moss);
      ctx.fillStyle = ctx.createLinearGradient(0, pad, 0, pad + h * 0.4);
      (ctx.fillStyle as CanvasGradient).addColorStop(0, p.moss.lit);
      (ctx.fillStyle as CanvasGradient).addColorStop(1, p.moss.dark);
      ctx.fillRect(0, 0, w + pad * 2, pad + h * 0.5);
      ctx.restore();
      rimLight(ctx, path, p.moss.rim, 3, 0.6, 0, w + pad * 2, 0, h + pad * 2);
      occlude(ctx, path, pad + h * 0.5, pad + h + 2, p.rock.dark, 0.7);
    },
    { ...FINISH.prop, ink: 0, ao: 0.15, grain: 0.06 },
    3,
  );
}

/**
 * The underside of a floating slab of ground: a craggy rim of rock and earth breaking off into
 * points, with roots and moss strands hanging below. Canvas (w + 20) x 70; the slab's bottom edge
 * sits at y = 10 and everything below it hangs down.
 */
export function paintedUnderside(id: ThemeId, w: number, seed: number): HTMLCanvasElement {
  const p = PAINTED_TERRAIN[id]!;
  const tex = noiseTexture(256, 8, 919, 5, 1.5);
  return paintWorld(
    w + 20,
    70,
    (ctx: Ctx) => {
      const rng = makeRng(seed);
      const x0 = 10;
      const path = new Path2D();
      path.moveTo(x0 - 6, 0);
      path.lineTo(x0 + w + 6, 0);
      path.lineTo(x0 + w + 4, 10);
      for (let x = x0 + w; x > x0; x -= 10 + rng() * 16) {
        const len = rng() < 0.45 ? 12 + rng() * 26 : 2 + rng() * 6;
        path.lineTo(x - 3, 10 + len);
        path.lineTo(x - 8, 10 + rng() * 4);
      }
      path.lineTo(x0 - 4, 10);
      path.closePath();
      paintShape(ctx, path, { top: p.rock.base, bottom: p.rock.dark, y0: 0, y1: 50, x0: 0, x1: w + 20, tex, texAlpha: 0.45, texScale: 0.5 });
      ctx.save();
      ctx.clip(path);
      dabs(ctx, rng, Math.round(w / 3), { x: 0, y: 0, w: w + 20, h: 40 }, [p.rock.base, p.rock.dark], [2, 6], 1.4, 0.8, 0.3);
      ctx.restore();
      // a thin line of light bouncing up onto the underside
      ctx.strokeStyle = shade(p.rock.rim, 0, 0.18);
      ctx.lineWidth = 1.5;
      ctx.stroke(path);
      // roots and moss hanging into the space below
      hangingStrands(ctx, x0 + 8, x0 + w - 8, 12, rng, mix(p.moss.dark, p.rock.dark, 0.3), Math.max(2, Math.round(w / 45)), [14, 44], true);
      hangingStrands(ctx, x0 + 8, x0 + w - 8, 10, rng, shade(p.rock.dark, -0.2, 0.9), Math.max(1, Math.round(w / 90)), [20, 50], false);
    },
    2,
  );
}

/**
 * A rock mass hanging above the ground (a cave roof or an overhang): a craggy body lit from above,
 * with a jagged underside of drips and strands hanging into the open space below.
 * Canvas (w + 24) x (h + 70); the underside line sits at y = h + 10.
 */
export function paintedOverhang(id: ThemeId, w: number, h: number, seed: number): HTMLCanvasElement {
  const p = PAINTED_TERRAIN[id]!;
  const tex = noiseTexture(256, 8, 919, 5, 1.5);
  const W = w + 24;
  const H = h + 70;
  const scale = Math.min(2, 1400 / Math.max(W, H));
  return sprite(
    W,
    H,
    (ctx: Ctx) => {
      const rng = makeRng(seed);
      const x0 = 12;
      const bot = h + 10;
      const path = new Path2D();
      path.moveTo(x0 - 4, bot);
      // craggy sides and top
      for (let y = bot; y > 14; y -= 30) path.lineTo(x0 - 4 + (rng() - 0.5) * 10, y);
      for (let x = x0; x <= x0 + w; x += 24) path.lineTo(x, 8 + rng() * 10);
      for (let y = 14; y < bot; y += 30) path.lineTo(x0 + w + 4 + (rng() - 0.5) * 10, y);
      // a jagged underside: stalactites of different lengths
      for (let x = x0 + w; x > x0; x -= 14 + rng() * 14) {
        const len = rng() < 0.4 ? 14 + rng() * 40 : rng() * 8;
        path.lineTo(x - 4, bot + len);
        path.lineTo(x - 10, bot + rng() * 4);
      }
      path.lineTo(x0 - 4, bot);
      path.closePath();
      paintShape(ctx, path, {
        top: p.rock.lit,
        bottom: p.rock.dark,
        y0: 0,
        y1: H,
        x0: 0,
        x1: W,
        tex,
        texAlpha: 0.45,
        texScale: 0.6,
        rim: p.rock.rim,
        rimWidth: 5,
        rimAlpha: 0.5,
      });
      ctx.save();
      ctx.clip(path);
      // strata: soft darker bands, broken up
      for (let y = 40; y < bot; y += 34 + rng() * 30) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = p.rock.dark;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.02 + y) * 6 + rng() * 3);
        ctx.lineTo(W, y + 10);
        ctx.lineTo(0, y + 10);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      dabs(ctx, rng, Math.round((w * h) / 140), { x: 0, y: 0, w: W, h: bot }, [p.rock.lit, p.rock.base, p.rock.dark], [3, 9], 0.3, 0.8, 0.22);
      // shade deepening toward the underside, and light bouncing up from below onto it
      ctx.fillStyle = linear(ctx, 0, bot - 120, 0, bot + 40, [
        [0, 'rgba(0,0,0,0)'],
        [0.8, shade(p.rock.dark, 0, 0.55)],
        [1, shade(p.rock.rim, 0, 0.25)],
      ]);
      ctx.fillRect(0, bot - 120, W, 200);
      ctx.restore();
      // moss and kelp strands hanging from the underside
      hangingStrands(ctx, x0 + 10, x0 + w - 10, bot + 2, rng, p.moss.base, Math.max(3, Math.round(w / 60)), [20, 60]);
      // a cap of moss on top
      const cap = new Path2D();
      cap.moveTo(x0 - 6, 22);
      for (let x = x0 - 6; x <= x0 + w + 6; x += 6) cap.lineTo(x, 6 + Math.sin(x * 0.2) * 3 + rng() * 5);
      for (let x = x0 + w + 6; x >= x0 - 6; x -= 6) cap.lineTo(x, 20 + rng() * 10);
      cap.closePath();
      paintShape(ctx, cap, { top: p.moss.lit, bottom: p.moss.dark, y0: 4, y1: 32, x0: 0, x1: W, rim: p.moss.rim, rimWidth: 2, rimAlpha: 0.7 });
    },
    { ...FINISH.prop, ink: 0, ao: 0, grain: 0.06 },
    scale,
  );
}

/**
 * A slab that gives way a moment after Vooo lands on it, painted in the world's palette: a lit
 * crust over a darker body with drips beneath. Cracked: split by glowing fissures, drips longer.
 * Canvas (w + 8) x 30, like the original crumble art.
 */
export function paintedCrumble(id: ThemeId, w: number, seed: number, cracked: boolean): HTMLCanvasElement {
  const p = PAINTED_TERRAIN[id]!;
  const tex = noiseTexture(256, 8, 919, 5, 1.5);
  return sprite(
    w + 8,
    30,
    (ctx: Ctx) => {
      const rng = makeRng(seed);
      const x0 = 4;
      const x1 = x0 + w;
      // the stone slab: a flat top, slightly bowed, its underside lumpy with hanging knuckles of rock
      const slab = new Path2D();
      slab.moveTo(x0 + 1, 6);
      slab.quadraticCurveTo(x0 + w / 2, 3.5, x1 - 1, 6);
      slab.quadraticCurveTo(x1 + 0.5, 12, x1 - 3, 19);
      for (let x = x1 - 6; x > x0 + 5; x -= 7 + rng() * 4) {
        const drop = rng() < 0.4 ? 3 + rng() * (cracked ? 6 : 4) : rng() * 1.5;
        slab.quadraticCurveTo(x + 2, 20 + drop, x - 2, 19 + drop * 0.3);
      }
      slab.quadraticCurveTo(x0 - 0.5, 14, x0 + 1, 6);
      slab.closePath();
      paintShape(ctx, slab, { top: p.rock.lit, bottom: p.rock.dark, y0: 5, y1: 24, x0, x1, tex, texAlpha: 0.45, texScale: 0.5, rim: p.rock.rim, rimWidth: 1.6, rimAlpha: 0.5 });
      occlude(ctx, slab, 13, 24, p.rock.dark, 0.55);
      // joints between the blocks it was laid from, each lit on its left lip
      ctx.save();
      ctx.clip(slab);
      const joints = Math.max(1, Math.round(w / 40));
      for (let k = 1; k <= joints; k++) {
        const jx = x0 + (k / (joints + 1)) * w + (rng() - 0.5) * 8;
        ctx.strokeStyle = shade(p.rock.dark, -0.2, 0.75);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(jx, 6);
        ctx.lineTo(jx + (rng() - 0.5) * 3, 22);
        ctx.stroke();
        ctx.strokeStyle = shade(p.rock.rim, 0, 0.3);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(jx - 1, 7);
        ctx.lineTo(jx - 1, 18);
        ctx.stroke();
      }
      // pits and speckle in the stone
      for (let i = 0; i < w / 6; i++) {
        const px = x0 + 3 + rng() * (w - 6);
        const py = 9 + rng() * 10;
        ctx.fillStyle = shade(p.rock.dark, 0, 0.45);
        ctx.beginPath();
        ctx.ellipse(px, py, 0.6 + rng() * 0.8, 0.4 + rng() * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // the moss cap, lumpy, lit along its crown, with a few tufts
      const cap = new Path2D();
      cap.moveTo(x0 - 1, 7);
      for (let x = x0 - 1; x <= x1 + 1; x += 3) cap.lineTo(x, 4 - Math.sin(x * 0.4) * 0.6 - rng() * 0.6 - Math.sin((Math.PI * (x - x0)) / w) * 1.2);
      cap.lineTo(x1 + 1, 7.5);
      for (let x = x1 + 1; x >= x0 - 1; x -= 3) cap.lineTo(x, 8.5 + Math.sin(x * 0.27) * 1.3 + rng() * 1.4);
      cap.closePath();
      paintShape(ctx, cap, { top: p.moss.lit, bottom: p.moss.dark, y0: 2, y1: 10, x0, x1, rim: p.moss.rim, rimWidth: 1.8, rimAlpha: 0.75 });
      for (let i = 0; i < w / 18; i++) grassTuft(ctx, x0 + 4 + rng() * (w - 8), 4, 3 + rng() * 3, rng, p.moss.base, p.moss.lit);
      if (cracked) {
        // fissures splitting the slab, lit from within, and chips falling away beneath
        for (let i = 0; i < 3; i++) {
          let x = x0 + (w * (i + 0.5)) / 3 + (rng() - 0.5) * 10;
          let y = 4;
          const pts: [number, number][] = [[x, y]];
          while (y < 20) {
            x += (rng() - 0.5) * 7;
            y += 3 + rng() * 3;
            pts.push([x, y]);
          }
          for (const [lw, c] of [
            [3, shade(p.rock.dark, -0.3, 0.8)],
            [1.2, mix(p.sparks[0], '#ffffff', 0.4)],
          ] as const) {
            ctx.strokeStyle = c;
            ctx.lineWidth = lw;
            ctx.beginPath();
            pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
            ctx.stroke();
          }
        }
        for (let i = 0; i < 4; i++) {
          const cx = x0 + 6 + rng() * (w - 12);
          const cy = 23 + rng() * 5;
          const r = 0.9 + rng() * 1.2;
          ctx.fillStyle = p.rock.base;
          ctx.beginPath();
          ctx.moveTo(cx - r, cy);
          ctx.lineTo(cx, cy - r);
          ctx.lineTo(cx + r, cy + r * 0.3);
          ctx.lineTo(cx - r * 0.2, cy + r);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = shade(p.rock.rim, 0, 0.5);
          ctx.fillRect(cx - r * 0.5, cy - r * 0.6, r * 0.6, r * 0.4);
        }
      }
    },
    { ...FINISH.prop, ink: 0, ao: 0, grain: 0.06 },
    3,
  );
}


/**
 * The volcano's walkable top, cel-shaded: a crust of pale ash in two flat tones with a lit lip and
 * a warm ink line under it, crumbling into the basalt in uneven drips; cinders, a few tufts of
 * scorched grass, and embers glowing in the ash. (Tiles horizontally: every mark wraps.)
 */
function ashCrustTop(seed: number): HTMLCanvasElement {
  const p = PAINTED_TERRAIN.ridge!;
  return paintWorld(
    TILE_W,
    TOP_H,
    (ctx, w) => {
      const rng = makeRng(seed);
      const surface = 10;
      const TAU = Math.PI * 2;
      const top = (x: number) => surface - 2 - Math.sin((x / w) * TAU * 3 + 1) * 1 - Math.sin((x / w) * TAU * 7) * 0.6;
      // the crust's underside: runs of shallow scallops, with deeper drips here and there
      const drips: [number, number, number][] = [];
      for (let i = 0; i < 3; i++) drips.push([rng() * w, 16 + rng() * 16, 4 + rng() * 5]);
      const under = (x: number) => {
        let d = surface + 6.5 + Math.sin((x / w) * TAU * 5 + 2) * 1.5 + Math.sin((x / w) * TAU * 11) * 0.8;
        for (const [dx, hw, dep] of drips) {
          for (const o of [-w, 0, w]) {
            const u = Math.abs(x - dx - o) / hw;
            if (u < 1) d += dep * (0.5 + 0.5 * Math.cos(Math.PI * u));
          }
        }
        return d;
      };
      const body = new Path2D();
      body.moveTo(0, top(0));
      for (let x = 0; x <= w; x += 2) body.lineTo(x, top(x));
      for (let x = w; x >= 0; x -= 2) body.lineTo(x, under(x));
      body.closePath();
      // warm ink first, a little lower, so it shows as a line along the underside
      ctx.save();
      ctx.translate(0, 1.4);
      ctx.fillStyle = '#3a1e2c';
      ctx.fill(body);
      ctx.restore();
      ctx.fillStyle = p.moss.base;
      ctx.fill(body);
      // the shadow band in the lower part of the crust, cut with a crisp terminator
      ctx.save();
      ctx.clip(body);
      ctx.fillStyle = p.moss.dark;
      ctx.beginPath();
      ctx.moveTo(0, h0(0));
      for (let x = 0; x <= w; x += 2) ctx.lineTo(x, h0(x));
      ctx.lineTo(w, TOP_H);
      ctx.lineTo(0, TOP_H);
      ctx.closePath();
      ctx.fill();
      // the lit lip along the top
      ctx.fillStyle = p.moss.lit;
      ctx.beginPath();
      ctx.moveTo(0, top(0) - 2);
      for (let x = 0; x <= w; x += 2) ctx.lineTo(x, top(x) - 2);
      for (let x = w; x >= 0; x -= 2) ctx.lineTo(x, top(x) + 2.6 + Math.sin((x / w) * TAU * 4) * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      function h0(x: number) {
        return under(x) - 3.2 - Math.sin((x / w) * TAU * 6 + 0.5) * 0.8;
      }
      // cinders sitting on the crust: small cel pebbles, lit on top
      for (let i = 0; i < 7; i++) {
        const x = 4 + rng() * (w - 8);
        const r = 1.6 + rng() * 2.2;
        const y = top(x) + 0.5;
        for (const o of [-w, 0, w]) {
          ctx.fillStyle = '#2a1420';
          ctx.beginPath();
          ctx.ellipse(x + o, y, r + 0.8, r * 0.7 + 0.8, 0, Math.PI, TAU);
          ctx.fill();
          ctx.fillStyle = p.rock.base;
          ctx.beginPath();
          ctx.ellipse(x + o, y, r, r * 0.7, 0, Math.PI, TAU);
          ctx.fill();
          ctx.fillStyle = p.rock.lit;
          ctx.beginPath();
          ctx.ellipse(x + o - r * 0.25, y - r * 0.32, r * 0.55, r * 0.3, 0, 0, TAU);
          ctx.fill();
        }
      }
      // a single tuft of scorched grass: blades in a flat straw tone with a warm ink
      for (let i = 0; i < 1; i++) {
        const x = 10 + rng() * (w - 20);
        const n = 4 + Math.floor(rng() * 3);
        for (let k = 0; k < n; k++) {
          const a = -Math.PI / 2 + (k / (n - 1) - 0.5) * 1.3;
          const len = 5 + rng() * 5;
          const bx = x + (k - n / 2) * 1.4;
          const by = top(x) + 1;
          ctx.strokeStyle = '#4a2a1a';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + Math.cos(a) * len * 0.4, by + Math.sin(a) * len * 0.6, bx + Math.cos(a) * len, by + Math.sin(a) * len);
          ctx.stroke();
          ctx.strokeStyle = k % 2 ? '#d8a85a' : '#b8843e';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
      // embers glowing in the ash
      for (let i = 0; i < 4; i++) {
        const x = 8 + rng() * (w - 16);
        const y = top(x) + 3 + rng() * 4;
        glow(ctx, x, y, 4, '#ff8a2a', 0.5);
        ctx.fillStyle = '#ffd27a';
        ctx.beginPath();
        ctx.arc(x, y, 0.9, 0, TAU);
        ctx.fill();
      }
    },
    4,
  );
}

/** The factory's floors carry their steel deck in the ground itself: along the top, only a worn bright lip catching the lamps. */
/**
 * Marshmallow Mountains: a thick pillowed bank of snow on the ground, as in the concept painting.
 * Lit from the upper left, shaded blue under its rounded lip, and hung with icicles over the rock.
 */
function snowCrustTop(seed: number): HTMLCanvasElement {
  const tex = noiseTexture(256, 12, 917, 4);
  return paintWorld(
    TILE_W,
    TOP_H,
    (ctx, w) => {
      const rng = makeRng(seed);
      const surface = 10;
      const top = (x: number) => surface - 3 - Math.abs(Math.sin((x / w) * Math.PI * 3 + 0.6)) * 2.2;
      const under = (x: number) => surface + 15 + Math.abs(Math.sin((x / w) * Math.PI * 5 + 1)) * 4;
      const body = new Path2D();
      body.moveTo(0, top(0));
      for (let x = 0; x <= w; x += 2) body.lineTo(x, top(x));
      for (let x = w; x >= 0; x -= 2) body.lineTo(x, under(x));
      body.closePath();
      // icicles first, so the bank overlaps their roots
      for (let i = 0; i < 6; i++) {
        const x = 6 + (i / 6) * (w - 12) + rng() * 10;
        const len = 5 + rng() * 11;
        const y0 = under(x) - 2;
        ctx.fillStyle = '#b8c8ec';
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y0);
        ctx.lineTo(x + 2.6, y0);
        ctx.lineTo(x + 0.3, y0 + len);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f4f8ff';
        ctx.beginPath();
        ctx.moveTo(x - 1.8, y0);
        ctx.lineTo(x - 0.4, y0);
        ctx.lineTo(x - 0.2, y0 + len * 0.7);
        ctx.closePath();
        ctx.fill();
      }
      paintShape(ctx, body, { top: '#ffffff', bottom: '#aebce4', y0: surface - 4, y1: surface + 18, x0: 0, x1: w, tex, texAlpha: 0.18, texScale: 0.5 });
      // blue shade under the rounded lip
      ctx.save();
      ctx.clip(body);
      ctx.fillStyle = '#9aaad8';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) (x ? ctx.lineTo(x, under(x) - 5) : ctx.moveTo(x, under(x) - 5));
      ctx.lineTo(w, TOP_H);
      ctx.lineTo(0, TOP_H);
      ctx.fill();
      ctx.restore();
      rimLight(ctx, body, '#ffffff', 2, 0.9, 0, w, surface - 6, surface + 10);
      // sparkles in the snow
      for (let i = 0; i < 4; i++) {
        const x = 6 + rng() * (w - 12);
        const y = surface - 1 + rng() * 6;
        ctx.fillStyle = i % 2 ? '#ffe8f4' : '#e0f0ff';
        ctx.beginPath();
        ctx.arc(x, y, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    4,
  );
}

function steelLipTop(): HTMLCanvasElement {
  return paintWorld(
    TILE_W,
    TOP_H,
    (ctx, w) => {
      const surface = 10;
      const g = ctx.createLinearGradient(0, surface - 2, 0, surface + 5);
      g.addColorStop(0, 'rgba(255,240,200,0)');
      g.addColorStop(0.35, 'rgba(255,238,196,0.8)');
      g.addColorStop(1, 'rgba(255,238,196,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, surface - 2, w, 7);
    },
    4,
  );
}
