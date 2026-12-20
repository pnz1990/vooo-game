// Speaker portraits for the story's speech panel: a round painted medallion per speaker and mood.
// Vooo and the guardians reuse their in-game art; Grandmother Bramble (the old tree at the heart of
// Berry Island) and Pip (a firefly seed spirit) are painted here.
import type { Mood, Speaker } from '../../game/story';
import { paintHead, type HeroFace } from './hero';
import * as F from './fruits';
import * as C from './candy';
import * as S from './sea';
import * as D from './deep';
import { cel, type Tones } from './cel';
import { finish } from './finish';

/** Portrait canvas size in pixels (drawn in a 168-unit design space, scaled up for sharp HiDPI). */
export const PORTRAIT_PX = 256;
const SIZE = 168;
const K = PORTRAIT_PX / SIZE;

type FacePainter = (face: F.FruitFace) => HTMLCanvasElement;
const GUARDIAN: Record<string, FacePainter> = {
  strawberry: F.paintStrawberryBoss,
  cherry: F.paintCherryBoss,
  banana: F.paintBananaBoss,
  grape: F.paintGrapeBoss,
  floof: C.paintFloofBoss,
  sponge: S.paintSpongeBoss,
  shark: D.paintSharkBoss,
};

/** the medallion's backdrop colour per speaker */
const BACK: Record<string, [string, string]> = {
  vooo: ['#cfeaa8', '#3f7a3a'],
  pip: ['#fff2b8', '#b07a20'],
  bramble: ['#d8ecb8', '#4a6a30'],
  strawberry: ['#ffd6c8', '#a83a3a'],
  cherry: ['#ffdce6', '#a8385a'],
  banana: ['#fff2c0', '#a8801a'],
  grape: ['#e8d6f4', '#5a3a8a'],
  floof: ['#ffe4f2', '#a05a9a'],
  sponge: ['#d4f0fa', '#2a6a9a'],
  shark: ['#a8c4da', '#1a2c40'],
};

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = PORTRAIT_PX;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(K, K);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [c, ctx];
}

/** Draw `img` scaled to fit a box centred at (cx, cy), keeping its proportions. */
function fit(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, cx: number, cy: number, box: number): void {
  const k = box / Math.max(img.width, img.height);
  ctx.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
}

type Pt = [number, number];
function blobPath(pts: Pt[]): Path2D {
  const p = new Path2D();
  const n = pts.length;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  p.closePath();
  return p;
}

/** A leafy cluster: a rounded clump of leaf lobes, cel-lit from the upper left. */
function clump(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: Tones, seed: number): void {
  const rnd = rng(seed);
  const pts: Pt[] = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.82 + rnd() * 0.3);
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.86]);
  }
  cel(ctx, blobPath(pts), x, y, r * 2, t, { shadow: 0.2, light: 0.12, line: 0.9, texture: 0.6, seed });
  // a few leaf-tip notches catching the light
  ctx.save();
  ctx.fillStyle = t.light;
  for (let i = 0; i < 3; i++) {
    const a = -2.4 + rnd() * 1.2;
    const lx = x + Math.cos(a) * r * 0.62;
    const ly = y + Math.sin(a) * r * 0.55;
    ctx.beginPath();
    ctx.ellipse(lx, ly, r * 0.2, r * 0.08, a + 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const LEAF: Tones = { light: '#a8d86a', mid: '#5e9a3e', dark: '#2e5a3a', ink: '#1e3a22' };
const LEAF_FAR: Tones = { light: '#7ab456', mid: '#457a38', dark: '#244634', ink: '#18301e' };
const BARK: Tones = { light: '#b6844e', mid: '#7e5430', dark: '#4a2e22', ink: '#2a160c' };
const BERRY: Tones = { light: '#ff8a8a', mid: '#e0283e', dark: '#8a1430', ink: '#4a0a18' };

function paintBramble(ctx: CanvasRenderingContext2D, mood: Mood): void {
  const c = SIZE / 2;
  // the crown: far leaf clumps, then near ones, with berries tucked in
  for (const [x, y, r, s] of [[-54, -48, 30, 1], [50, -52, 30, 2], [0, -74, 30, 3], [-70, -6, 24, 4], [72, -12, 24, 5]] as const)
    clump(ctx, c + x, c + y, r, LEAF_FAR, s);
  for (const [x, y, r, s] of [[-30, -60, 28, 6], [28, -62, 28, 7], [-58, -26, 24, 8], [58, -30, 24, 9], [0, -50, 24, 10]] as const)
    clump(ctx, c + x, c + y, r, LEAF, s);
  for (const [x, y] of [[-46, -40], [40, -46], [-10, -70], [60, -6], [-62, 0], [16, -40]]) {
    const b = new Path2D();
    b.arc(c + x, c + y, 5.4, 0, Math.PI * 2);
    cel(ctx, b, c + x, c + y, 11, BERRY, { shadow: 0.25, light: 0.2, line: 0.8, texture: 0 });
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(c + x - 1.8, c + y - 2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // the trunk: bark plates with deep crevices, the face set in the middle
  const trunk = new Path2D();
  trunk.moveTo(c - 44, SIZE);
  trunk.bezierCurveTo(c - 46, c + 30, c - 38, c - 18, c - 30, c - 30);
  trunk.quadraticCurveTo(c, c - 42, c + 30, c - 30);
  trunk.bezierCurveTo(c + 38, c - 18, c + 46, c + 30, c + 44, SIZE);
  trunk.closePath();
  cel(ctx, trunk, c, c + 20, 86, BARK, { shadow: 0.16, light: 0.08, line: 1.4, texture: 0.8, seed: 12 });
  ctx.save();
  ctx.clip(trunk);
  const rnd = rng(17);
  for (const x of [-34, -20, -6, 22, 34]) {
    // a crevice: a dark wavering groove with a lit lip on its left
    ctx.strokeStyle = BARK.dark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(c + x, c - 30);
    for (let y = c - 30; y <= SIZE; y += 12) ctx.lineTo(c + x + (rnd() - 0.5) * 5, y);
    ctx.stroke();
    ctx.strokeStyle = BARK.light;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(c + x - 2.4, c - 26);
    for (let y = c - 26; y <= SIZE; y += 12) ctx.lineTo(c + x - 2.4 + (rnd() - 0.5) * 4, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // moss on the shoulders of the trunk
  ctx.fillStyle = '#7aa848';
  for (const [x, y, rx, ry] of [[-30, -26, 14, 6], [30, -24, 12, 5], [-40, 4, 6, 10]] as const) {
    ctx.beginPath();
    ctx.ellipse(c + x, c + y, rx, ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // the face, worn into the bark: a smooth oval of heartwood
  const face = new Path2D();
  face.ellipse(c, c + 12, 30, 34, 0, 0, Math.PI * 2);
  cel(ctx, face, c, c + 12, 60, { light: '#d8a670', mid: '#aa7a48', dark: '#6e4a30', ink: '#3a2214' }, { shadow: 0.1, light: 0.1, line: 0, texture: 0.5, seed: 21 });
  // the brow: mossy and kind
  for (const s of [-1, 1]) {
    const brow = new Path2D();
    brow.ellipse(c + s * 15, c - 6, 11, 4.4, s * 0.22, 0, Math.PI * 2);
    cel(ctx, brow, c + s * 15, c - 6, 20, { light: '#b6da78', mid: '#7aa848', dark: '#4a7a36', ink: '#2a4a22' }, { shadow: 0.2, light: 0.2, line: 0.7, texture: 0.3 });
  }
  // eyes: gentle arcs (closed and smiling) or open and worried
  ctx.strokeStyle = '#2a160a';
  ctx.lineWidth = 3.2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    if (mood === 'sad') ctx.arc(c + s * 15, c + 8, 7, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(c + s * 15, c + 3, 7, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // a knot of a nose, cheeks and mouth
  const nose = new Path2D();
  nose.ellipse(c + 1, c + 16, 5, 6.4, 0.1, 0, Math.PI * 2);
  cel(ctx, nose, c + 1, c + 16, 11, BARK, { shadow: 0.3, light: 0.22, line: 0.8, texture: 0 });
  ctx.fillStyle = 'rgba(232,110,80,0.35)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c + s * 22, c + 20, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2a160a';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (mood === 'sad') ctx.arc(c, c + 38, 9, Math.PI * 1.2, Math.PI * 1.8);
  else ctx.arc(c, c + 24, 10, Math.PI * 0.22, Math.PI * 0.78);
  ctx.stroke();
}

const SEED: Tones = { light: '#fff6c8', mid: '#ffcc48', dark: '#d8862a', ink: '#8a4a12' };
const SPROUT: Tones = { light: '#b8ec7a', mid: '#6cc04a', dark: '#3a7a36', ink: '#1e4a22' };

/** Pip, the seed faery: a glowing golden seed with a sprout, four gauzy blue-tipped wings and a face. */
function paintPip(ctx: CanvasRenderingContext2D, mood: Mood, halo = true): void {
  const c = SIZE / 2;
  if (halo) {
    const glow = ctx.createRadialGradient(c, c, 4, c, c, 78);
    glow.addColorStop(0, 'rgba(255,250,210,1)');
    glow.addColorStop(0.35, 'rgba(255,226,120,0.7)');
    glow.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  // wings: a big upper pair and a small lower pair, veined, tipped in blue
  for (const s of [-1, 1]) {
    for (const [dx, dy, rx, ry, rot] of [[33, -26, 28, 13, -0.55], [27, -2, 18, 9, 0.35]] as const) {
      ctx.save();
      ctx.translate(c + s * dx, c + dy);
      ctx.rotate(s * rot);
      const wing = new Path2D();
      wing.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      const g = ctx.createLinearGradient(-s * rx, 0, s * rx, 0);
      g.addColorStop(0, 'rgba(236,250,255,0.55)');
      g.addColorStop(0.65, 'rgba(206,236,255,0.62)');
      g.addColorStop(1, 'rgba(110,176,255,0.85)');
      ctx.fillStyle = g;
      ctx.fill(wing);
      ctx.save();
      ctx.clip(wing);
      ctx.strokeStyle = 'rgba(120,170,220,0.55)';
      ctx.lineWidth = 0.9;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(-s * rx * 0.9, 0);
        ctx.quadraticCurveTo(0, k * ry * 0.3, s * rx, k * ry * 0.45);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-s * rx * 0.1, -ry * 0.45, rx * 0.55, ry * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(90,140,200,0.85)';
      ctx.lineWidth = 1.3;
      ctx.stroke(wing);
      ctx.restore();
    }
  }
  // the sprout on top: a curving stem with two leaves
  ctx.strokeStyle = SPROUT.dark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(c, c - 30);
  ctx.quadraticCurveTo(c + 3, c - 44, c + 10, c - 50);
  ctx.stroke();
  ctx.strokeStyle = SPROUT.mid;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const [x, y, rot, rx] of [[c + 19, c - 52, -0.35, 11], [c + 1, c - 50, -2.5, 8]] as const) {
    const leaf = new Path2D();
    leaf.ellipse(x, y, rx, rx * 0.46, rot, 0, Math.PI * 2);
    cel(ctx, leaf, x, y, rx * 2, SPROUT, { shadow: 0.2, light: 0.2, line: 1, texture: 0 });
    ctx.strokeStyle = SPROUT.dark;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(rot) * rx * 0.8, y - Math.sin(rot) * rx * 0.8);
    ctx.lineTo(x + Math.cos(rot) * rx * 0.8, y + Math.sin(rot) * rx * 0.8);
    ctx.stroke();
  }
  // the seed body: a plump teardrop with a soft point at the top and a light inside
  const body = blobPath([[c, c - 33], [c + 22, c - 22], [c + 30, c + 6], [c + 20, c + 32], [c, c + 37], [c - 20, c + 32], [c - 30, c + 6], [c - 22, c - 22]]);
  cel(ctx, body, c, c + 2, 64, SEED, { shadow: 0.13, light: 0.1, line: 2.2, texture: 0.4, seed: 5 });
  ctx.save();
  ctx.clip(body);
  const inner = ctx.createRadialGradient(c - 4, c + 4, 2, c, c + 4, 30);
  inner.addColorStop(0, 'rgba(255,255,236,0.85)');
  inner.addColorStop(1, 'rgba(255,255,236,0)');
  ctx.fillStyle = inner;
  ctx.fillRect(c - 34, c - 34, 68, 74);
  // the seed coat's faint stripes
  ctx.strokeStyle = 'rgba(200,120,30,0.32)';
  ctx.lineWidth = 1.4;
  for (const k of [-16, 16]) {
    ctx.beginPath();
    ctx.moveTo(c + k * 0.3, c - 30);
    ctx.quadraticCurveTo(c + k * 1.25, c + 4, c + k * 0.5, c + 34);
    ctx.stroke();
  }
  ctx.restore();
  // face
  for (const s of [-1, 1]) {
    const ex = c + s * 11;
    if (mood === 'happy') {
      ctx.strokeStyle = '#3a1a0a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, c + 2, 5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2a1408';
      ctx.beginPath();
      ctx.ellipse(ex, c - 1, 5, 6.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a24';
      ctx.beginPath();
      ctx.ellipse(ex, c + 2, 3.6, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex - 1.8, c - 3.4, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 1.8, c + 2.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(246,110,90,0.5)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c + s * 20, c + 11, 5.6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#3a1a0a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (mood === 'sad') ctx.arc(c, c + 20, 6, Math.PI * 1.2, Math.PI * 1.8);
  else ctx.arc(c, c + 10, 6.4, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
}

/** The medallion's gold ring: bevelled, lit from the upper left, with engraved notches. */
function frame(ctx: CanvasRenderingContext2D): void {
  const c = SIZE / 2;
  const ring = (r: number, w: number, style: string | CanvasGradient) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ring(c - 5, 8, '#5a3a14');
  const gold = ctx.createLinearGradient(20, 10, SIZE - 20, SIZE - 10);
  gold.addColorStop(0, '#fff2b0');
  gold.addColorStop(0.35, '#e8bf5a');
  gold.addColorStop(0.7, '#b8862e');
  gold.addColorStop(1, '#7a5418');
  ring(c - 5, 5.4, gold);
  ring(c - 3.2, 1, 'rgba(255,248,214,0.8)');
  ring(c - 8.4, 1.2, 'rgba(70,40,10,0.7)');
  // engraved notches every twelfth of the ring
  ctx.strokeStyle = 'rgba(110,70,20,0.7)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (c - 7.4), c + Math.sin(a) * (c - 7.4));
    ctx.lineTo(c + Math.cos(a) * (c - 3), c + Math.sin(a) * (c - 3));
    ctx.stroke();
  }
  // a glint on the upper left
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, c - 5, Math.PI * 1.08, Math.PI * 1.32);
  ctx.stroke();
}

const cache = new Map<string, HTMLCanvasElement>();

/** A round portrait of the speaker in that mood (cached). */
export function paintPortrait(who: Speaker, mood: Mood = 'calm', triplets = false): HTMLCanvasElement {
  const key = `${who}:${mood}:${triplets}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [cv, ctx] = canvas();
  const c = SIZE / 2;
  const [light, dark] = BACK[who] ?? ['#eee', '#666'];
  const bg = ctx.createRadialGradient(c - 18, c - 26, 6, c, c, c);
  bg.addColorStop(0, light);
  bg.addColorStop(0.6, dark);
  bg.addColorStop(1, '#1c1428');
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);
  if (who === 'bramble') paintBramble(ctx, mood);
  else if (who === 'pip') paintPip(ctx, mood);
  else if (who === 'vooo') {
    const face: HeroFace = mood === 'happy' ? 'happy' : mood === 'angry' ? 'shout' : mood === 'sad' ? 'hurt' : 'normal';
    fit(ctx, paintHead(face), c, c + 8, 132);
  } else {
    const face: F.FruitFace = mood === 'happy' ? 'happy' : mood === 'angry' ? 'angry' : mood === 'sad' ? 'hurt' : 'blink';
    const paint = triplets ? F.paintStrawberryTriplets : GUARDIAN[who];
    // guardians are big: show the top of them, filling the medallion
    const img = paint(face);
    const k = (SIZE * (who === 'shark' ? 1.25 : 1.05)) / Math.max(img.width, img.height);
    ctx.drawImage(img, c - (img.width * k) / 2, who === 'shark' ? c - (img.height * k) / 2 : 14, img.width * k, img.height * k);
  }
  // a soft inner vignette, so the medallion reads as a recess
  const vg = ctx.createRadialGradient(c, c, c * 0.6, c, c, c);
  vg.addColorStop(0, 'rgba(20,10,30,0)');
  vg.addColorStop(1, 'rgba(20,10,30,0.4)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.restore();
  frame(ctx);
  cache.set(key, cv);
  return cv;
}

/** Pip as he flies beside Vooo in the world: the seed, wings and face, no medallion or halo. */
export function paintPipSprite(): HTMLCanvasElement {
  const [c, ctx] = canvas();
  // (the world adds Pip's glow as light; keep only the body here)
  paintPip(ctx, 'happy', false);
  return finish(c, { unit: K, ink: 0, rim: 0.35, rimW: 2.6, shade: 0.12, shadeW: 9, bounce: 0, grain: 0.04, grainScale: 2 });
}
