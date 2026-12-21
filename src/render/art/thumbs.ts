// Level select thumbnails, composed from the same painted art the game renders: the theme sky,
// the real parallax layers, real terrain tiles, a full-body hero and the level's bosses.
import type { LevelDef } from '../../sim/types';
import { paintSpongeBoss } from './sea';
import { paintSharkBoss } from './deep';
import { makeRng } from '../../sim/rng';
import { THEMES, type Theme } from '../themes';
import { radial, shade, ellipse, linear, starPath, type Ctx } from '../paint';
import { buildLayers, cloudCanvas } from './backgrounds';
import { finishLayer } from './finish';
import { LOOKS } from '../look';
import { BODY_H, TILE_W, TOP_H, paintGroundBody, paintGroundTop } from './terrain';
import { paintCape, paintForearm, paintHead, paintShin, paintThigh, paintTorsoSide, paintUpperArm } from './hero';
import { paintBananaBoss,
  paintGrapeBoss, paintCherryBoss, paintStrawberryBoss } from './fruits';
import { paintFloofBoss } from './candy';

export const THUMB_W = 240;
export const THUMB_H = 130;
const SS = 2; // supersampling for crisp cards on high DPI screens
const K = 0.32; // thumbnail px per world unit for scenery
const Y_BOTTOM = -70; // world y at the bottom edge of the card

const cache = new Map<number, HTMLCanvasElement>();

/** A fresh canvas element with the level's thumbnail (painted once per level, then copied). */
export function levelThumb(lvl: LevelDef): HTMLCanvasElement {
  let src = cache.get(lvl.id);
  if (!src) {
    src = paintThumb(lvl);
    cache.set(lvl.id, src);
  }
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}

const Y = (y: number) => THUMB_H - (y - Y_BOTTOM) * K;

/** The island alone, as it was before the Hush: sky, scenery and ground, nobody in it (an Echo Tablet's vision). */
export function islandMemory(lvl: LevelDef): HTMLCanvasElement {
  return paintThumb(lvl, false);
}

function paintThumb(lvl: LevelDef, people = true): HTMLCanvasElement {
  const t = THEMES[lvl.theme];
  const W = THUMB_W;
  const H = THUMB_H;
  const c = document.createElement('canvas');
  c.width = W * SS;
  c.height = H * SS;
  const ctx = c.getContext('2d')!;
  ctx.scale(SS, SS);
  const rng = makeRng(lvl.id * 97 + 5);

  sky(ctx, t, rng);
  scenery(ctx, t, lvl);
  ground(ctx, t, lvl);
  if (people) cast(ctx, lvl);

  // soft vignette so the card reads like a framed postcard
  ctx.fillStyle = radial(ctx, W / 2, H * 0.55, H * 0.45, W * 0.72, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(10,5,20,0.32)']]);
  ctx.fillRect(0, 0, W, H);
  return c;
}

function sky(ctx: Ctx, t: Theme, rng: () => number): void {
  const W = THUMB_W;
  const H = THUMB_H;
  ctx.fillStyle = linear(ctx, 0, 0, 0, H, [[0, t.sky[0]], [0.55, t.sky[1]], [1, t.sky[2]]]);
  ctx.fillRect(0, 0, W, H);
  if (t.stars) {
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + rng() * 0.6})`;
      ctx.beginPath();
      ctx.arc(rng() * W, rng() * H * 0.6, 0.35 + rng() * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const cel = t.celestial;
  const cx = W * cel.x;
  const cy = H * (1 - cel.y) * 0.9 + 6;
  ctx.fillStyle = radial(ctx, cx, cy, 0, 54, [[0, shade(cel.glow, 0, 0.65)], [0.4, shade(cel.glow, 0, 0.2)], [1, shade(cel.glow, 0, 0)]]);
  ctx.fillRect(cx - 54, cy - 54, 108, 108);
  if (cel.r > 0) {
    const r = cel.r * K;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = cel.color;
    ctx.fill();
    if (cel.kind === 'moon') {
      ctx.fillStyle = 'rgba(160,170,210,0.25)';
      ellipse(ctx, cx - r * 0.3, cy - r * 0.2, r * 0.22, r * 0.18);
      ctx.fill();
      ellipse(ctx, cx + r * 0.25, cy + r * 0.3, r * 0.15, r * 0.12);
      ctx.fill();
    }
  }
  if (t.id === 'meadow' || t.id === 'ridge' || t.id === 'grove') {
    const tint = t.id === 'meadow' ? '#ffffff' : t.id === 'ridge' ? '#ffc0a8' : '#d8b8e8';
    const shadow = t.id === 'meadow' ? '#cfe4ff' : t.id === 'ridge' ? '#c46a7a' : '#8a6aa8';
    ctx.globalAlpha = t.id === 'meadow' ? 0.95 : 0.7;
    for (let i = 0; i < 2; i++) {
      const cl = cloudCanvas(100 + i, tint, shadow);
      const s = (0.2 + i * 0.07) / 4; // cloud canvases are 4 px per unit
      ctx.drawImage(cl, 20 + i * 120 + rng() * 30, 10 + rng() * 16, cl.width * s, cl.height * s);
    }
    ctx.globalAlpha = 1;
  }
}

function scenery(ctx: Ctx, t: Theme, lvl: LevelDef): void {
  const viewW = THUMB_W / K;
  const camX = lvl.length * 0.66; // a spot past the middle where every theme's landmark is in view
  const look = LOOKS[t.id];
  for (const a of buildLayers(t)) {
    // (the same studio finish as in the level: an edge of light against the sky, a fine grain)
    finishLayer(a.canvas, a.canvas.width / a.w, look.rim, a.cover ? 0 : 0.5 * look.rimStrength);
    const x0 = camX * a.parallax - viewW / 2;
    const top = Y(a.baseY + a.h);
    for (let n = Math.floor(x0 / a.w); n * a.w < x0 + viewW; n++) ctx.drawImage(a.canvas, (n * a.w - x0) * K, top, a.w * K, a.h * K);
  }
}

function ground(ctx: Ctx, t: Theme, lvl: LevelDef): void {
  const W = THUMB_W;
  const H = THUMB_H;
  const body = paintGroundBody(t, lvl.seed);
  const top = paintGroundTop(t, lvl.seed + 1);
  const tw = TILE_W * K;
  const pit = lvl.lava.length ? { x0: 104, x1: 150 } : null;
  for (let x = 0; x < W; x += tw) ctx.drawImage(body, x, Y(0), tw, BODY_H * K);
  if (pit) {
    // a lava pit, with the same three-tone palette as the lava shader
    const ly = Y(-14);
    ctx.fillStyle = shade(t.dirt[2], -0.3);
    ctx.fillRect(pit.x0 - 3, Y(0), pit.x1 - pit.x0 + 6, H);
    ctx.fillStyle = linear(ctx, 0, ly, 0, H, [[0, t.lava[0]], [0.12, t.lava[1]], [1, t.lava[2]]]);
    ctx.beginPath();
    ctx.moveTo(pit.x0, H);
    for (let x = pit.x0; x <= pit.x1; x += 2) ctx.lineTo(x, ly + Math.sin(x * 0.35) * 1.2);
    ctx.lineTo(pit.x1, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (const [bx, by, br] of [[114, 6, 2], [131, 10, 1.4], [142, 5, 1.8]]) {
      ctx.beginPath();
      ctx.arc(bx, ly + by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    const mid = (pit.x0 + pit.x1) / 2;
    ctx.fillStyle = radial(ctx, mid, ly, 2, 46, [[0, shade(t.lava[1], 0, 0.6)], [1, shade(t.lava[1], 0, 0)]]);
    ctx.fillRect(mid - 46, ly - 46, 92, 60);
  }
  for (let x = -4; x < W; x += tw) {
    if (pit && x + tw > pit.x0 && x < pit.x1) {
      // draw the grass strip around the pit only, with a clean cut at each edge
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, pit.x0, H);
      ctx.rect(pit.x1, 0, W - pit.x1, H);
      ctx.clip();
      ctx.drawImage(top, x, Y(10), tw, TOP_H * K);
      ctx.restore();
    } else {
      ctx.drawImage(top, x, Y(10), tw, TOP_H * K);
    }
  }
}

function tinted(img: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(img, 0, 0);
  return c;
}

/** The hero rig flattened into a single heroic stance (rig units, feet at y = 0, y up). */
function drawHero(ctx: Ctx, x: number, foot: number, s: number): void {
  const back = '#b4b8d0';
  const upper = paintUpperArm();
  const fore = paintForearm();
  const thigh = paintThigh();
  const shin = paintShin();
  // one jointed limb: the upper part hangs from its root, the lower from the joint (angles in radians,
  // positive swings the far end backward)
  const limb = (
    u: HTMLCanvasElement, uw: number, uh: number, up: [number, number], uj: [number, number],
    l: HTMLCanvasElement, lw: number, lh: number, lp: [number, number],
    rx: number, ry: number, a0: number, a1: number,
  ) => {
    ctx.save();
    ctx.translate(x + rx * s, foot - ry * s);
    ctx.rotate(a0);
    ctx.drawImage(u, -up[0] * s, -up[1] * s, uw * s, uh * s);
    ctx.translate((uj[0] - up[0]) * s, (uj[1] - up[1]) * s);
    ctx.rotate(a1);
    ctx.drawImage(l, -lp[0] * s, -lp[1] * s, lw * s, lh * s);
    ctx.restore();
  };
  const arm = (tint: boolean, rx: number, ry: number, a0: number, a1: number) =>
    limb(tint ? tinted(upper, back) : upper, 9, 13, [4.5, 2.5], [4.5, 11.5], tint ? tinted(fore, back) : fore, 9, 14, [4.5, 2], rx, ry, a0, a1);
  const leg = (tint: boolean, rx: number, ry: number, a0: number, a1: number) =>
    limb(tint ? tinted(thigh, back) : thigh, 10, 14, [5, 2.5], [5, 13], tint ? tinted(shin, back) : shin, 16, 14, [5, 2], rx, ry, a0, a1);
  // cape streaming behind
  ctx.save();
  ctx.translate(x - 3 * s, foot - 41 * s);
  ctx.rotate(0.62);
  ctx.drawImage(paintCape(), -14 * s, 0, 28 * s, 44 * s);
  ctx.restore();
  arm(true, -1.5, 41, 0.35, -0.3);
  leg(true, -1.5, 22, 0.32, -0.32);
  leg(false, 1.5, 22, -0.22, 0.22);
  ctx.drawImage(paintTorsoSide(), x - 15 * s, foot - 48 * s, 30 * s, 30 * s);
  ctx.drawImage(paintHead('happy'), x - 18 * s, foot - 81 * s, 40 * s, 40 * s);
  // front arm raised in a cheerful fist pump
  arm(false, 1.5, 41, -2.5, -0.9);
}

function cast(ctx: Ctx, lvl: LevelDef): void {
  const foot = Y(0) + 1;
  const shadow = (x: number, w: number) => {
    ctx.fillStyle = 'rgba(10,5,20,0.28)';
    ellipse(ctx, x, foot, w, w * 0.18);
    ctx.fill();
  };
  // (the Memory Rift has no bosses: three old ones stand there smiling instead)
  const friends = !lvl.bosses.length && !!lvl.cameos?.length;
  const kinds = friends ? (['grape', 'strawberry', 'floof'] as const).slice() : Array.from(new Set(lvl.bosses.map((b) => b.kind)));
  const painters = { strawberry: paintStrawberryBoss, cherry: paintCherryBoss, banana: paintBananaBoss, grape: paintGrapeBoss, floof: paintFloofBoss, sponge: paintSpongeBoss, shark: paintSharkBoss };
  const bossH = friends ? 54 : kinds.length > 1 ? 66 : 76;
  let bx = THUMB_W - 14;
  kinds.forEach((k) => {
    const art = painters[k](friends ? 'happy' : 'angry');
    const s = bossH / art.height;
    const w = art.width * s;
    shadow(bx - w / 2, w * 0.4);
    ctx.drawImage(art, bx - w, foot - bossH + 2, w, bossH);
    bx -= w * 0.72;
  });
  const hs = 0.68;
  shadow(46, 16);
  drawHero(ctx, 46, foot, hs);
}

/** Finale illustration for the victory panel: VOOO cheering among the dizzy fruit royals. */
export function paintVictoryArt(): HTMLCanvasElement {
  const W = 420;
  const H = 150;
  const c = document.createElement('canvas');
  c.width = W * SS;
  c.height = H * SS;
  const ctx = c.getContext('2d')!;
  ctx.scale(SS, SS);
  const rng = makeRng(2024);
  const cx = W / 2;
  const foot = H - 12;
  // sunburst behind the hero, painted apart and faded out radially so the rays have no hard rim
  const burst = document.createElement('canvas');
  burst.width = c.width;
  burst.height = c.height;
  const b = burst.getContext('2d')!;
  b.scale(SS, SS);
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    b.beginPath();
    b.moveTo(cx, foot - 40);
    b.arc(cx, foot - 40, 230, a0, a0 + Math.PI / 16);
    b.closePath();
    b.fillStyle = 'rgba(255,200,40,0.2)';
    b.fill();
  }
  b.globalCompositeOperation = 'destination-in';
  b.fillStyle = radial(b, cx, foot - 40, 0, 170, [[0, '#000'], [0.35, 'rgba(0,0,0,0.6)'], [0.6, 'rgba(0,0,0,0)']]);
  b.fillRect(0, 0, W, H);
  ctx.drawImage(burst, 0, 0, W, H);
  ctx.fillStyle = radial(ctx, cx, foot - 40, 4, 110, [[0, 'rgba(255,240,170,0.9)'], [0.45, 'rgba(255,214,90,0.35)'], [1, 'rgba(255,200,60,0)']]);
  ctx.fillRect(cx - 110, foot - 150, 220, 220);
  // the defeated royals, seeing stars
  const royals: [HTMLCanvasElement, number, number][] = [
    [paintCherryBoss('dizzy'), 58, 66],
    [paintStrawberryBoss('dizzy'), 132, 84],
    [paintBananaBoss('dizzy'), 318, 92],
  ];
  for (const [art, x, bh] of royals) {
    const w = (art.width / art.height) * bh;
    ctx.fillStyle = 'rgba(40,20,50,0.2)';
    ellipse(ctx, x, foot, w * 0.42, 6);
    ctx.fill();
    ctx.drawImage(art, x - w / 2, foot - bh + 2, w, bh);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + x;
      starPath(ctx, x + Math.cos(a) * w * 0.32, foot - bh - 4 + Math.sin(a) * 5, 5, 0.45);
      // (chubby cel stars in amber ink, as on the bosses themselves: never a black edge)
      ctx.fillStyle = '#ffd23f';
      ctx.fill();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#a8640e';
      ctx.stroke();
      ctx.fillStyle = '#fff6c4';
      ellipse(ctx, x + Math.cos(a) * w * 0.32 - 1.2, foot - bh - 5.4 + Math.sin(a) * 5, 1.4, 1);
      ctx.fill();
    }
  }
  // VOOO, front and centre
  ctx.fillStyle = 'rgba(40,20,50,0.22)';
  ellipse(ctx, cx, foot, 24, 6);
  ctx.fill();
  drawHero(ctx, cx, foot, 1.12);
  // confetti: slips of paper, each folded once (one half catching the light, the other in shade),
  // tumbling at every angle and size
  const colors = ['#ff4f6a', '#ffd23f', '#3fa9f5', '#7bdc66', '#ff9ac4'];
  for (let i = 0; i < 46; i++) {
    const x = rng() * W;
    const y = rng() * (H - 30);
    if (Math.abs(x - cx) < 40 && y > 30) continue; // keep the hero clear
    const k = 0.8 + rng() * 0.6;
    const col = colors[i % colors.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * Math.PI);
    ctx.scale(k, k * (0.5 + rng() * 0.5));
    ctx.fillStyle = col;
    ctx.fillRect(-3.4, -1.8, 3.6, 3.6);
    ctx.fillStyle = shade(col, -0.28);
    ctx.fillRect(0.2, -1.6, 3.2, 3.4);
    ctx.restore();
  }
  // twinkles round the hero
  for (const [x, y, r] of [[cx - 34, foot - 74, 5], [cx + 36, foot - 62, 4], [cx + 22, foot - 96, 3.4], [cx - 22, foot - 104, 3]] as [number, number, number][]) {
    ctx.fillStyle = radial(ctx, x, y, 0, r * 2.2, [[0, 'rgba(255,250,210,0.7)'], [1, 'rgba(255,250,210,0)']]);
    ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
    starPath(ctx, x, y, r, 0.16, 4, 0);
    ctx.fillStyle = '#fffbe6';
    ctx.fill();
  }
  return c;
}
