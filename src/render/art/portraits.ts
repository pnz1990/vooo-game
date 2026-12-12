// Speaker portraits for the story's speech panel: a round painted medallion per speaker and mood.
// Vooo and the guardians reuse their in-game art; Grandmother Bramble (the old tree at the heart of
// Berry Island) and Pip (a firefly seed spirit) are painted here.
import type { Mood, Speaker } from '../../game/story';
import { paintHead, type HeroFace } from './hero';
import * as F from './fruits';
import * as C from './candy';
import * as S from './sea';
import * as D from './deep';

const SIZE = 168;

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
  vooo: ['#bfe7a0', '#3f7a3a'],
  pip: ['#fff2b0', '#b07a20'],
  bramble: ['#cfe8b0', '#4a6a30'],
  strawberry: ['#ffd0c8', '#a83a3a'],
  cherry: ['#ffd8e4', '#a8385a'],
  banana: ['#fff0b8', '#a8801a'],
  grape: ['#e4d0f4', '#5a3a8a'],
  floof: ['#ffe0f0', '#a05a9a'],
  sponge: ['#cdeefa', '#2a6a9a'],
  shark: ['#9ab8d0', '#1a2c40'],
};

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  return [c, c.getContext('2d')!];
}

/** Draw `img` scaled to fit a box centred at (cx, cy), keeping its proportions. */
function fit(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, cx: number, cy: number, box: number): void {
  const k = box / Math.max(img.width, img.height);
  ctx.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
}

function paintBramble(ctx: CanvasRenderingContext2D, mood: Mood): void {
  const c = SIZE / 2;
  // crown of leaves, with berries
  const leaf = ['#3f7a34', '#58a040', '#7cc456', '#4a8a3a'];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 56 + (i % 3) * 6;
    ctx.fillStyle = leaf[i % leaf.length];
    ctx.beginPath();
    ctx.ellipse(c + Math.cos(a) * r * 0.9, c - 16 + Math.sin(a) * r * 0.62, 22, 15, a, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, y] of [[-48, -40], [44, -46], [-12, -66], [58, -8], [-60, 2]]) {
    ctx.fillStyle = '#e8304a';
    ctx.beginPath();
    ctx.arc(c + x, c + y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(c + x - 2, c + y - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // the trunk, a kind old face in the bark
  const g = ctx.createLinearGradient(c - 40, 0, c + 40, 0);
  g.addColorStop(0, '#5a3a22');
  g.addColorStop(0.5, '#8a5e38');
  g.addColorStop(1, '#4a2e1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(c - 40, SIZE);
  ctx.bezierCurveTo(c - 44, c + 30, c - 36, c - 20, c - 28, c - 30);
  ctx.quadraticCurveTo(c, c - 40, c + 28, c - 30);
  ctx.bezierCurveTo(c + 36, c - 20, c + 44, c + 30, c + 40, SIZE);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,22,10,0.55)';
  ctx.lineWidth = 2;
  for (const x of [-24, -8, 14, 26]) {
    ctx.beginPath();
    ctx.moveTo(c + x, c - 24);
    ctx.bezierCurveTo(c + x - 6, c + 10, c + x + 6, c + 40, c + x - 2, SIZE);
    ctx.stroke();
  }
  // eyes: gentle arcs (closed and smiling) or open and worried
  ctx.strokeStyle = '#2a160a';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    if (mood === 'sad') ctx.arc(c + s * 15, c + 4, 7, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(c + s * 15, c, 7, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // cheeks and mouth
  ctx.fillStyle = 'rgba(220,110,80,0.35)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c + s * 24, c + 14, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'sad') ctx.arc(c, c + 30, 9, Math.PI * 1.2, Math.PI * 1.8);
  else ctx.arc(c, c + 18, 10, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
  // a mossy brow
  ctx.fillStyle = '#6a9a40';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c + s * 15, c - 12, 10, 4, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintPip(ctx: CanvasRenderingContext2D, mood: Mood): void {
  const c = SIZE / 2;
  // the glow
  const glow = ctx.createRadialGradient(c, c, 4, c, c, 74);
  glow.addColorStop(0, 'rgba(255,250,200,1)');
  glow.addColorStop(0.35, 'rgba(255,226,110,0.75)');
  glow.addColorStop(1, 'rgba(255,200,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SIZE, SIZE);
  // wings
  for (const s of [-1, 1]) {
    ctx.fillStyle = 'rgba(220,245,255,0.75)';
    ctx.strokeStyle = 'rgba(120,170,200,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(c + s * 30, c - 26, 26, 14, s * -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // the seed body
  const g = ctx.createRadialGradient(c - 10, c - 10, 4, c, c, 34);
  g.addColorStop(0, '#fffbe0');
  g.addColorStop(0.5, '#ffd84a');
  g.addColorStop(1, '#e09a1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(c, c + 2, 30, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a8681a';
  ctx.lineWidth = 3;
  ctx.stroke();
  // a little sprout on top
  ctx.strokeStyle = '#4a9a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(c, c - 31);
  ctx.quadraticCurveTo(c + 4, c - 46, c + 14, c - 50);
  ctx.stroke();
  ctx.fillStyle = '#6ac44a';
  ctx.beginPath();
  ctx.ellipse(c + 18, c - 50, 10, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // face
  ctx.fillStyle = '#3a220a';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    if (mood === 'happy') {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3a220a';
      ctx.arc(c + s * 11, c, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.ellipse(c + s * 11, c - 1, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(c + s * 11 - 1.5, c - 3, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a220a';
    }
  }
  ctx.fillStyle = 'rgba(240,110,90,0.45)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c + s * 19, c + 10, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#3a220a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (mood === 'sad') ctx.arc(c, c + 20, 6, Math.PI * 1.2, Math.PI * 1.8);
  else ctx.arc(c, c + 10, 7, Math.PI * 0.2, Math.PI * 0.8);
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
  const bg = ctx.createRadialGradient(c, c - 20, 10, c, c, c);
  bg.addColorStop(0, light);
  bg.addColorStop(1, dark);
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
  ctx.restore();
  // rim
  ctx.strokeStyle = '#2a1a2a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, c - 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, c - 9, 0, Math.PI * 2);
  ctx.stroke();
  cache.set(key, cv);
  return cv;
}

/** Pip as he flies beside Vooo in the world: the seed, wings and face, no medallion. */
export function paintPipSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  paintPip(c.getContext('2d')!, 'happy');
  // (the world adds Pip's glow as light; keep only the body here)
  const ctx = c.getContext('2d')!;
  ctx.globalCompositeOperation = 'destination-in';
  const m = ctx.createRadialGradient(SIZE / 2, SIZE / 2 - 6, 40, SIZE / 2, SIZE / 2 - 6, 64);
  m.addColorStop(0, 'rgba(0,0,0,1)');
  m.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = m;
  ctx.fillRect(0, 0, SIZE, SIZE);
  return c;
}
