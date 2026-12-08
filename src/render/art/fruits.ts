// Fruit enemies and bosses, recreated in code from the original sprites:
// angry strawberries with orange seeds and leafy tops, twin cherries on a stem,
// and determined bananas. Bosses are bigger, angrier versions with extra flair.
import { OUTLINE, clipped, ellipse, fillOutline, gloss, hash2, linear, paintWorld, radial, roundRect, starPath, type Ctx } from '../paint';
import { blob, cel, ellipsePath, glint, tones } from './cel';

export type FruitFace = 'angry' | 'blink' | 'squash' | 'hurt' | 'dizzy' | 'shout' | 'happy';

const BLACK = OUTLINE;

// ------------------------------------------------------------------ faces

interface FaceSpec {
  cx: number;
  cy: number;
  scale: number;
  face: FruitFace;
  /** look direction for pupils, -1..1 */
  look?: number;
  mouth?: 'grr' | 'flat' | 'smirk';
}

export function paintFace(ctx: Ctx, f: FaceSpec): void {
  const s = f.scale;
  const ex = 6.2 * s;
  const ey = f.cy - 1.5 * s;
  const look = f.look ?? 0.6;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const eyeWhite = (x: number, side: number) => {
    ctx.beginPath();
    // angry eye: top edge slants down toward the center
    ctx.moveTo(x - 4.2 * s, ey - 2.6 * s + side * 1.6 * s);
    ctx.lineTo(x + 4.2 * s, ey - 2.6 * s - side * 1.6 * s);
    ctx.quadraticCurveTo(x + 4.6 * s, ey + 3.6 * s, x, ey + 3.8 * s);
    ctx.quadraticCurveTo(x - 4.6 * s, ey + 3.6 * s, x - 4.2 * s, ey - 2.6 * s + side * 1.6 * s);
    ctx.closePath();
    fillOutline(ctx, '#fff8ec', BLACK, 1.2 * s);
  };

  for (const side of [-1, 1]) {
    const x = f.cx + side * ex;
    if (f.face === 'blink' || f.face === 'happy') {
      ctx.beginPath();
      if (f.face === 'happy') {
        ctx.moveTo(x - 3.5 * s, ey + 1 * s);
        ctx.quadraticCurveTo(x, ey - 3 * s, x + 3.5 * s, ey + 1 * s);
      } else {
        ctx.moveTo(x - 3.8 * s, ey + 0.5 * s);
        ctx.quadraticCurveTo(x, ey + 2.6 * s, x + 3.8 * s, ey + 0.5 * s);
      }
      ctx.lineWidth = 1.6 * s;
      ctx.strokeStyle = BLACK;
      ctx.stroke();
    } else if (f.face === 'squash' || f.face === 'hurt') {
      ctx.lineWidth = 1.6 * s;
      ctx.strokeStyle = BLACK;
      ctx.beginPath();
      ctx.moveTo(x - 2.8 * s, ey - 2.4 * s);
      ctx.lineTo(x + 2.8 * s, ey + 2.6 * s);
      ctx.moveTo(x + 2.8 * s, ey - 2.4 * s);
      ctx.lineTo(x - 2.8 * s, ey + 2.6 * s);
      ctx.stroke();
    } else if (f.face === 'dizzy') {
      ctx.lineWidth = 1.2 * s;
      ctx.strokeStyle = BLACK;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) {
        const r = (a / (Math.PI * 5)) * 3.6 * s;
        const px = x + Math.cos(a * side) * r;
        const py = ey + Math.sin(a * side) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else {
      eyeWhite(x, side);
      ellipse(ctx, x + look * 1.4 * s - side * 0.5 * s, ey + 1.1 * s, 1.9 * s, 2.2 * s);
      ctx.fillStyle = BLACK;
      ctx.fill();
      ellipse(ctx, x + look * 1.4 * s - side * 0.5 * s + 0.7 * s, ey + 0.3 * s, 0.6 * s, 0.6 * s);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    // angry brow
    if (f.face !== 'happy' && f.face !== 'squash') {
      ctx.beginPath();
      const outer = x + side * 5 * s;
      const inner = x - side * 3.2 * s;
      ctx.moveTo(outer, ey - 6.6 * s);
      ctx.lineTo(inner, ey - 2.6 * s);
      ctx.lineWidth = 2.4 * s;
      ctx.strokeStyle = BLACK;
      ctx.stroke();
    }
  }

  // mouth
  const my = f.cy + 6 * s;
  ctx.lineWidth = 1.3 * s;
  ctx.strokeStyle = BLACK;
  if (f.face === 'shout' || f.face === 'hurt') {
    ctx.beginPath();
    ctx.ellipse(f.cx, my + 0.5 * s, 4.2 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#5a1020';
    ctx.fill();
    ctx.stroke();
    ellipse(ctx, f.cx, my + 2 * s, 2.4 * s, 1.2 * s);
    ctx.fillStyle = '#ff6f7d';
    ctx.fill();
  } else if (f.face === 'happy') {
    ctx.beginPath();
    ctx.moveTo(f.cx - 3.5 * s, my - 0.5 * s);
    ctx.quadraticCurveTo(f.cx, my + 3.5 * s, f.cx + 3.5 * s, my - 0.5 * s);
    ctx.stroke();
  } else if (f.face === 'squash' || f.face === 'dizzy') {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const px = f.cx - 4 * s + (i * 8 * s) / 6;
      const py = my + (i % 2 === 0 ? 0 : 1.6 * s);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if ((f.mouth ?? 'grr') === 'grr') {
    // grumpy gritted-teeth frown (like the original sprites)
    const mw = 6.4 * s;
    ctx.beginPath();
    ctx.moveTo(f.cx - mw, my + 2.4 * s);
    ctx.quadraticCurveTo(f.cx - mw * 0.6, my - 1.6 * s, f.cx, my - 1.8 * s);
    ctx.quadraticCurveTo(f.cx + mw * 0.6, my - 1.6 * s, f.cx + mw, my + 2.4 * s);
    ctx.quadraticCurveTo(f.cx, my + 1.2 * s, f.cx - mw, my + 2.4 * s);
    ctx.closePath();
    ctx.fillStyle = '#5a1020';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(f.cx - mw, my - 2 * s, mw * 2, 2.2 * s);
    ctx.strokeStyle = 'rgba(90,16,32,0.6)';
    ctx.lineWidth = 0.6 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(f.cx + i * 2.2 * s, my - 2 * s);
      ctx.lineTo(f.cx + i * 2.2 * s, my + 0.2 * s);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 1.3 * s;
    ctx.strokeStyle = BLACK;
    ctx.stroke();
  } else if (f.mouth === 'smirk') {
    ctx.beginPath();
    ctx.moveTo(f.cx - 3.5 * s, my);
    ctx.quadraticCurveTo(f.cx, my + 1.4 * s, f.cx + 4 * s, my - 1.2 * s);
    ctx.stroke();
  } else {
    ctx.beginPath();
    roundRect(ctx, f.cx - 3.6 * s, my - 0.8 * s, 7.2 * s, 2.2 * s, 1 * s);
    ctx.fillStyle = BLACK;
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ strawberry

// cel-shaded strawberry flesh: warm lit red, crimson body, a cool berry-purple shadow
const STRAW_TONES = { light: '#ff7a5e', mid: '#e5323a', dark: '#982046', ink: '#4a0f24' };
const STRAW_INK = '#5a1430';

function strawberryPath2D(cx: number, top: number, w: number, h: number): Path2D {
  const p = new Path2D();
  p.moveTo(cx, top + h);
  p.bezierCurveTo(cx - w * 0.28, top + h, cx - w * 0.52, top + h * 0.52, cx - w * 0.5, top + h * 0.26);
  p.bezierCurveTo(cx - w * 0.48, top + h * 0.02, cx - w * 0.2, top - h * 0.02, cx, top + h * 0.05);
  p.bezierCurveTo(cx + w * 0.2, top - h * 0.02, cx + w * 0.48, top + h * 0.02, cx + w * 0.5, top + h * 0.26);
  p.bezierCurveTo(cx + w * 0.52, top + h * 0.52, cx + w * 0.28, top + h, cx, top + h);
  p.closePath();
  return p;
}

/** The strawberry outline sampled and nudged so it is lumpy and a little lopsided, never a perfect icon. */
function lumpyStrawberry(cx: number, top: number, w: number, h: number, seed: number): Path2D {
  const base = strawberryPath2D(cx, top, w, h);
  const probe = document.createElement('canvas').getContext('2d')!;
  // walk round the shape by angle and find its edge, then push it in and out a little
  const cy = top + h * 0.45;
  const pts: [number, number][] = [];
  const n = 72;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    let lo = 0;
    let hi = Math.max(w, h);
    for (let it = 0; it < 14; it++) {
      const mid = (lo + hi) / 2;
      if (probe.isPointInPath(base, cx + Math.cos(a) * mid, cy + Math.sin(a) * mid)) lo = mid;
      else hi = mid;
    }
    const bump = 1 + (hash2(k, 3, seed) - 0.5) * 0.025 + Math.sin(a * 3 + seed) * 0.01;
    pts.push([cx + Math.cos(a) * lo * bump, cy + Math.sin(a) * lo * bump]);
  }
  return blob(pts);
}

/**
 * A cel-shaded strawberry: a lumpy body in flat tone bands, a thin plum ink line, and a scatter of
 * seeds sunk in the flesh - sparse and irregular, darker and fewer on the shadow side.
 */
function celStrawberry(ctx: Ctx, cx: number, top: number, w: number, h: number, sc: number, faceBox: [number, number, number, number], seed: number): void {
  const path = lumpyStrawberry(cx, top, w, h, seed);
  const shadow = 0.15;
  cel(ctx, path, cx, top + h / 2, w, STRAW_TONES, { shadow, light: 0.1, line: 0, texture: 0.6, seed });
  const sh = shadow * w;
  const m = ctx.getTransform();
  const [fx0, fy0, fx1, fy1] = faceBox;
  ctx.save();
  ctx.clip(path);
  const count = Math.round(40 * Math.sqrt(sc));
  for (let k = 0; k < count * 3 && k < 400; k++) {
    const x = cx + (hash2(k, 1, seed) - 0.5) * w;
    const y = top + h * 0.12 + hash2(k, 2, seed) * h * 0.85;
    if (x > fx0 && x < fx1 && y > fy0 && y < fy1) continue;
    const q = m.transformPoint(new DOMPoint(x + sh * 0.6, y + sh * 0.8));
    const lit = ctx.isPointInPath(path, q.x, q.y);
    if (!lit && hash2(k, 4, seed) < 0.35) continue;
    if (hash2(k, 5, seed) < 0.55) continue;
    const r = (0.8 + hash2(k, 6, seed) * 0.5) * sc;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((x - cx) / w);
    // the dimple is a short dark stroke under the seed, like a brush flick
    ctx.strokeStyle = lit ? 'rgba(130,20,50,0.7)' : 'rgba(70,14,50,0.7)';
    ctx.lineWidth = 0.9 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0.4 * r, r * 1.3, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = lit ? '#f8d070' : '#c08040';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.7, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = STRAW_INK;
  ctx.lineWidth = 1.3 * sc;
  ctx.stroke(path);
}

/**
 * A strawberry creature's face in the storybook style: beady eyes deep under a heavy brow, a
 * crooked underbite with a single tooth, all in a thin plum ink rather than black.
 */
function wildFace(ctx: Ctx, cx: number, cy: number, s: number, face: FruitFace, look = 0.5): void {
  const ink = STRAW_INK;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ey = cy - 1 * s;
  for (const side of [-1, 1]) {
    const x = cx + side * 5.8 * s;
    // a heavy curved brow, thick at the inner end, drawn as a tapered ink stroke
    if (face !== 'happy' && face !== 'squash') {
      const b = new Path2D();
      b.moveTo(x + side * 4.4 * s, ey - 4.6 * s);
      b.quadraticCurveTo(x + side * 0.6 * s, ey - 5.4 * s, x - side * 3.4 * s, ey - 2.2 * s);
      b.quadraticCurveTo(x - side * 3.6 * s, ey - 0.8 * s, x - side * 2.2 * s, ey - 1.2 * s);
      b.quadraticCurveTo(x + side * 0.6 * s, ey - 3.4 * s, x + side * 4.4 * s, ey - 4.6 * s);
      ctx.fillStyle = ink;
      ctx.fill(b);
    }
    if (face === 'blink' || face === 'happy') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(x - 2.6 * s, ey + 0.6 * s);
      ctx.quadraticCurveTo(x, ey + (face === 'happy' ? -1.8 : 1.8) * s, x + 2.6 * s, ey + 0.6 * s);
      ctx.stroke();
    } else if (face === 'squash' || face === 'hurt') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(x - side * 2.4 * s, ey - 1.4 * s);
      ctx.lineTo(x + side * 1.6 * s, ey + 0.4 * s);
      ctx.lineTo(x - side * 2.4 * s, ey + 2 * s);
      ctx.stroke();
    } else if (face === 'dizzy') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.25) {
        const r = (a / (Math.PI * 4)) * 2.6 * s;
        const px = x + Math.cos(a * side) * r;
        const py = ey + 0.6 * s + Math.sin(a * side) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else {
      // a small almond of pale yellow with a big dark pupil: a wild animal's eye, not a cartoon one
      const eye = new Path2D();
      // the inner corner sits low under the brow: a glare
      eye.moveTo(x - side * 3.2 * s, ey - 1.1 * s);
      eye.quadraticCurveTo(x + side * 0.6 * s, ey - 2.4 * s, x + side * 3.4 * s, ey - 0.6 * s);
      eye.quadraticCurveTo(x + side * 0.4 * s, ey + 3.4 * s, x - side * 3.2 * s, ey - 1.1 * s);
      ctx.fillStyle = '#ffe9a8';
      ctx.fill(eye);
      ctx.save();
      ctx.clip(eye);
      ctx.fillStyle = '#2a0a1e';
      ctx.beginPath();
      ctx.ellipse(x + look * 0.9 * s, ey + 0.2 * s, 1.15 * s, 2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.9 * s;
      ctx.stroke(eye);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x + look * 0.9 * s - 0.5 * s, ey - 0.1 * s, 0.45 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // the mouth
  const my = cy + 5.6 * s;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.1 * s;
  if (face === 'shout' || face === 'hurt') {
    const m = new Path2D();
    m.moveTo(cx - 4 * s, my - 0.6 * s);
    m.quadraticCurveTo(cx, my - 2.4 * s, cx + 4.2 * s, my - 0.2 * s);
    m.quadraticCurveTo(cx + 1 * s, my + 4.6 * s, cx - 4 * s, my - 0.6 * s);
    ctx.fillStyle = '#4a0a24';
    ctx.fill(m);
    ctx.stroke(m);
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath();
    ctx.moveTo(cx - 2.6 * s, my - 1.2 * s);
    ctx.lineTo(cx - 1.4 * s, my + 0.6 * s);
    ctx.lineTo(cx - 0.6 * s, my - 1.6 * s);
    ctx.fill();
  } else if (face === 'happy') {
    ctx.beginPath();
    ctx.moveTo(cx - 3 * s, my - 0.4 * s);
    ctx.quadraticCurveTo(cx, my + 2.6 * s, cx + 3.2 * s, my - 0.6 * s);
    ctx.stroke();
  } else if (face === 'squash' || face === 'dizzy') {
    ctx.beginPath();
    ctx.moveTo(cx - 3.4 * s, my);
    ctx.quadraticCurveTo(cx - 1.2 * s, my - 1.4 * s, cx, my);
    ctx.quadraticCurveTo(cx + 1.2 * s, my + 1.4 * s, cx + 3.4 * s, my);
    ctx.stroke();
  } else {
    // a wide underbite: the lower jaw juts and two fangs poke up from it
    const m = new Path2D();
    m.moveTo(cx - 5.6 * s, my - 1.4 * s);
    m.quadraticCurveTo(cx, my - 0.6 * s, cx + 5.6 * s, my - 1.6 * s);
    m.quadraticCurveTo(cx + 3 * s, my + 3 * s, cx, my + 2.8 * s);
    m.quadraticCurveTo(cx - 3 * s, my + 3 * s, cx - 5.6 * s, my - 1.4 * s);
    ctx.fillStyle = '#4a0a24';
    ctx.fill(m);
    ctx.fillStyle = '#fff4dc';
    for (const [fx, fh] of [
      [-2.6, 2.6],
      [2.8, 2.2],
    ] as [number, number][]) {
      ctx.beginPath();
      ctx.moveTo(cx + (fx - 0.9) * s, my + 1.6 * s);
      ctx.lineTo(cx + fx * s, my + (1.6 - fh) * s);
      ctx.lineTo(cx + (fx + 0.9) * s, my + 1.6 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.lineWidth = 1 * s;
    ctx.stroke(m);
  }
  ctx.restore();
}

/** Strawberry enemy body (with face). Canvas 52 x 50 units, feet line at y = 46. */
export function paintStrawberry(face: FruitFace): HTMLCanvasElement {
  return paintWorld(52, 50, (ctx) => {
    const cx = 26;
    const top = 6;
    celStrawberry(ctx, cx, top, 44, 40, 1, [cx - 13, top + 10, cx + 13, top + 31], 7);
    wildFace(ctx, cx, top + 19, 1.15, face);
  });
}

/** Leafy crown, canvas 36 x 16 units; attaches at (18, 13). */
export function paintLeafCrown(dark = false, big = false): HTMLCanvasElement {
  const W = big ? 72 : 36;
  const H = big ? 34 : 16;
  return paintWorld(W, H, (ctx) => {
    const k = big ? 2 : 1;
    const t = tones(dark ? '#2a8a44' : '#46b24e', { warm: '#fffaa0', cool: '#1a4a5a', ink: '#163a22' });
    const leaf = (ang: number, len: number) => {
      ctx.save();
      ctx.translate(W / 2, H - 3 * k);
      ctx.rotate(ang);
      const p = new Path2D();
      p.moveTo(0, 0);
      p.quadraticCurveTo(len * 0.35, -len * 0.14 - 2 * k, len, 0);
      p.quadraticCurveTo(len * 0.35, len * 0.14 + 2 * k, 0, 0);
      p.closePath();
      cel(ctx, p, len / 2, 0, len * 0.5, t, { line: 1.2 * k, texture: 0, shadow: 0.3, light: 0.2 });
      ctx.beginPath();
      ctx.moveTo(1 * k, 0);
      ctx.lineTo(len * 0.8, 0);
      ctx.lineWidth = 0.6 * k;
      ctx.strokeStyle = t.ink;
      ctx.globalAlpha = 0.5;
      ctx.stroke();
      ctx.restore();
    };
    leaf(Math.PI + 0.25, 15 * k);
    leaf(-0.25, 15 * k);
    leaf(Math.PI + 0.75, 12 * k);
    leaf(-0.75, 12 * k);
    leaf(-Math.PI / 2 - 0.1, 9 * k);
    const stem = new Path2D();
    stem.roundRect(W / 2 - 1.6 * k, H - 15 * k, 3.2 * k, 10 * k, 1.5 * k);
    cel(ctx, stem, W / 2, H - 10 * k, 4 * k, t, { line: 1 * k, texture: 0 });
  });
}

/** Small mitten fist used by fruit enemies. Canvas 10 x 10. */
export function paintMitt(color: string, dark: string): HTMLCanvasElement {
  return paintWorld(10, 10, (ctx) => {
    const t = { light: color, mid: color, dark, ink: '#3a0f24' };
    cel(ctx, ellipsePath(5, 5, 3.8, 3.6), 5, 5, 7, t, { line: 1.1, texture: 0, light: 0 });
    cel(ctx, ellipsePath(3, 3.4, 1.4, 1.6), 3, 3.4, 3, t, { line: 0.8, texture: 0, light: 0 });
  });
}

/** Little shoe. Canvas 12 x 8. Toe points to +x. */
export function paintShoe(color: string, dark: string): HTMLCanvasElement {
  return paintWorld(12, 8, (ctx) => {
    const p = new Path2D();
    p.moveTo(1.5, 6.6);
    p.lineTo(1.5, 3);
    p.quadraticCurveTo(2, 1.2, 5, 1.2);
    p.quadraticCurveTo(10.5, 1.6, 10.6, 5);
    p.lineTo(10.6, 6.6);
    p.closePath();
    cel(ctx, p, 6, 4, 9, { light: color, mid: color, dark, ink: '#2a0c10' }, { line: 1.1, texture: 0, light: 0, shadow: 0.25 });
    glint(ctx, 7.5, 3, 1.4, 0.6, 0.2, 'rgba(255,255,255,0.6)');
  });
}

// ------------------------------------------------------------------ cherry

const CHERRY = { light: '#ff5e6e', base: '#d91a3c', dark: '#7d0a24' };

function cherryBall(ctx: Ctx, x: number, y: number, r: number, face: FruitFace, look: number, dark = false): void {
  ellipse(ctx, x, y, r, r * 0.95);
  fillOutline(
    ctx,
    radial(ctx, x - r * 0.35, y - r * 0.4, r * 0.1, r * 1.2, [
      [0, dark ? '#ff4a5e' : CHERRY.light],
      [0.5, dark ? '#b30f30' : CHERRY.base],
      [1, dark ? '#4e0516' : CHERRY.dark],
    ]),
    BLACK,
    2 * (r / 13),
  );
  gloss(ctx, x - r * 0.42, y - r * 0.5, r * 0.36, r * 0.2, -0.6, 0.7);
  paintFace(ctx, { cx: x, cy: y - r * 0.08, scale: r / 16, face, look, mouth: 'grr' });
}

/** Twin cherry enemy. Canvas 60 x 58, feet line at y = 54. */
export function paintCherry(face: FruitFace): HTMLCanvasElement {
  return paintWorld(60, 58, (ctx) => {
    // stems
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = BLACK;
    const stems = () => {
      ctx.beginPath();
      ctx.moveTo(17, 30);
      ctx.quadraticCurveTo(22, 14, 31, 5);
      ctx.moveTo(43, 30);
      ctx.quadraticCurveTo(39, 14, 31, 5);
    };
    stems();
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#7a4a1e';
    stems();
    ctx.stroke();
    // leaf
    ctx.save();
    ctx.translate(31, 5);
    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(7, -7, 15, -2);
    ctx.quadraticCurveTo(7, 4, 0, 0);
    fillOutline(
      ctx,
      linear(ctx, 0, -6, 0, 3, [
        [0, '#4fc35a'],
        [1, '#1d7a32'],
      ]),
      BLACK,
      1.3,
    );
    ctx.restore();
    cherryBall(ctx, 17, 38, 13.5, face, 0.5);
    cherryBall(ctx, 43, 38, 13.5, face, 0.7);
  });
}

// ------------------------------------------------------------------ banana

const BANANA = { light: '#fff27a', base: '#ffd21f', dark: '#d99a0b', tip: '#6b4a1e' };

function bananaPath(ctx: Ctx, cx: number, top: number, h: number, w: number): void {
  // upright crescent: convex on the right, tapered tips, bottom tip curling left
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.06, top + 1);
  ctx.bezierCurveTo(cx + w * 0.52, top + h * 0.1, cx + w * 0.66, top + h * 0.7, cx + w * 0.08, top + h * 0.98);
  ctx.bezierCurveTo(cx - w * 0.18, top + h * 1.06, cx - w * 0.5, top + h * 0.98, cx - w * 0.56, top + h * 0.86);
  ctx.bezierCurveTo(cx - w * 0.14, top + h * 0.74, cx - w * 0.2, top + h * 0.2, cx - w * 0.06, top + 1);
  ctx.closePath();
}

/** Banana enemy. Canvas 40 x 60, feet line at y = 56. */
export function paintBanana(face: FruitFace): HTMLCanvasElement {
  return paintWorld(40, 60, (ctx) => {
    const cx = 19;
    const top = 6;
    const h = 46;
    const w = 30;
    const path = () => bananaPath(ctx, cx, top, h, w);
    path();
    fillOutline(
      ctx,
      linear(ctx, cx - w / 2, 0, cx + w / 2, 0, [
        [0, BANANA.dark],
        [0.35, BANANA.base],
        [0.7, BANANA.light],
        [1, BANANA.dark],
      ]),
      BLACK,
      2,
    );
    clipped(ctx, path, () => {
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.3, top);
      ctx.bezierCurveTo(cx + w * 0.75, top + h * 0.3, cx + w * 0.6, top + h * 0.8, cx + w * 0.1, top + h + 2);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(160,100,0,0.35)';
      ctx.stroke();
      // tips
      ellipse(ctx, cx - w * 0.54, top + h * 0.86, 3.2, 3.2);
      ctx.fillStyle = BANANA.tip;
      ctx.fill();
    });
    // stem tip on top
    ctx.beginPath();
    ctx.moveTo(cx - 3, top + 3);
    ctx.quadraticCurveTo(cx - 3, top - 5, cx + 2, top - 5);
    ctx.lineTo(cx + 3, top + 1);
    ctx.closePath();
    fillOutline(ctx, BANANA.tip, BLACK, 1.4);
    gloss(ctx, cx + 5, top + 12, 3.4, 7, 0.15, 0.55);
    paintFace(ctx, { cx: cx + 1, cy: top + 20, scale: 0.86, face, look: 0.5, mouth: face === 'angry' ? 'flat' : 'grr' });
  });
}

// ------------------------------------------------------------------ bosses

/** Strawberry King body. Canvas 140 x 132, feet line at y = 128. */
export function paintStrawberryBoss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(140, 132, (ctx) => {
    const cx = 70;
    const top = 16;
    ctx.fillStyle = 'rgba(40,20,60,0.22)';
    ctx.fill(ellipsePath(cx, top + 106, 40, 7));
    celStrawberry(ctx, cx, top, 122, 108, 2.4, [cx - 36, top + 26, cx + 36, top + 80], 31);
    wildFace(ctx, cx, top + 50, 2.6, face, 0);
  });
}

/** Golden crown for the Strawberry King. Canvas 56 x 30. */
export function paintCrown(): HTMLCanvasElement {
  return paintWorld(56, 30, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(6, 26);
    ctx.lineTo(4, 8);
    ctx.lineTo(16, 17);
    ctx.lineTo(28, 3);
    ctx.lineTo(40, 17);
    ctx.lineTo(52, 8);
    ctx.lineTo(50, 26);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(ctx, 0, 3, 0, 26, [
        [0, '#fff3a0'],
        [0.5, '#ffc928'],
        [1, '#c97c06'],
      ]),
      BLACK,
      2,
    );
    roundRect(ctx, 5, 21, 46, 6, 2);
    fillOutline(
      ctx,
      linear(ctx, 0, 21, 0, 27, [
        [0, '#ffd54a'],
        [1, '#b86e04'],
      ]),
      BLACK,
      1.6,
    );
    for (const [x, y, c] of [
      [28, 13, '#3fb6ff'],
      [16, 22.5, '#ff4f7a'],
      [40, 22.5, '#5be37a'],
    ] as const) {
      ellipse(ctx, x, y, 2.8, 2.8);
      fillOutline(ctx, c, BLACK, 1.2);
      gloss(ctx, x - 0.8, y - 1, 1, 0.7, 0, 0.9);
    }
    for (const x of [4, 28, 52]) {
      ellipse(ctx, x, x === 28 ? 3 : 8, 2.4, 2.4);
      fillOutline(ctx, '#fff3a0', BLACK, 1.2);
    }
  });
}

/** Cherry boss: twin cherries. Canvas 150 x 136, feet line at y = 132. */
export function paintCherryBoss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(150, 136, (ctx) => {
    ctx.lineCap = 'round';
    const stems = () => {
      ctx.beginPath();
      ctx.moveTo(44, 70);
      ctx.quadraticCurveTo(56, 34, 78, 12);
      ctx.moveTo(106, 70);
      ctx.quadraticCurveTo(96, 34, 78, 12);
    };
    ctx.lineWidth = 8;
    ctx.strokeStyle = BLACK;
    stems();
    ctx.stroke();
    ctx.lineWidth = 4.6;
    ctx.strokeStyle = '#8a5524';
    stems();
    ctx.stroke();
    ctx.save();
    ctx.translate(78, 12);
    ctx.rotate(-0.3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(18, -18, 38, -4);
    ctx.quadraticCurveTo(18, 10, 0, 0);
    fillOutline(
      ctx,
      linear(ctx, 0, -14, 0, 8, [
        [0, '#57d063'],
        [1, '#14652b'],
      ]),
      BLACK,
      2.6,
    );
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(32, -3);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.stroke();
    ctx.restore();
    ellipse(ctx, 75, 128, 60, 7);
    ctx.fillStyle = 'rgba(30,10,30,0.2)';
    ctx.fill();
    cherryBall(ctx, 44, 92, 34, face, 0.3, true);
    cherryBall(ctx, 106, 92, 34, face, 0.5, true);
  });
}

/** Banana boss. Canvas 120 x 168, feet line at y = 160. */
export function paintBananaBoss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(120, 168, (ctx) => {
    const cx = 56;
    const top = 12;
    const h = 140;
    const w = 92;
    const path = () => bananaPath(ctx, cx, top, h, w);
    ellipse(ctx, cx + 4, top + h + 2, 40, 6);
    ctx.fillStyle = 'rgba(30,10,30,0.2)';
    ctx.fill();
    path();
    fillOutline(
      ctx,
      linear(ctx, cx - w / 2, 0, cx + w / 2, 0, [
        [0, '#c98507'],
        [0.32, BANANA.base],
        [0.68, BANANA.light],
        [1, '#b87806'],
      ]),
      BLACK,
      3.6,
    );
    clipped(ctx, path, () => {
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.3, top);
      ctx.bezierCurveTo(cx + w * 0.75, top + h * 0.3, cx + w * 0.6, top + h * 0.8, cx + w * 0.1, top + h + 4);
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(160,100,0,0.3)';
      ctx.stroke();
      // brown freckles: a seasoned boss banana
      for (let i = 0; i < 9; i++) {
        const x = cx - 26 + hash2(i, 1, 9) * 52;
        const y = top + 70 + hash2(i, 2, 9) * 60;
        ellipse(ctx, x, y, 2 + hash2(i, 3, 9) * 2.2, 1.6 + hash2(i, 4, 9) * 1.6);
        ctx.fillStyle = 'rgba(110,70,20,0.45)';
        ctx.fill();
      }
      ellipse(ctx, cx - w * 0.54, top + h * 0.86, 7, 7);
      ctx.fillStyle = BANANA.tip;
      ctx.fill();
    });
    // stem
    ctx.beginPath();
    ctx.moveTo(cx - 8, top + 6);
    ctx.quadraticCurveTo(cx - 8, top - 10, cx + 4, top - 10);
    ctx.lineTo(cx + 7, top + 2);
    ctx.closePath();
    fillOutline(ctx, BANANA.tip, BLACK, 2.4);
    // red headband
    ctx.save();
    clipped(ctx, path, () => {
      ctx.fillStyle = linear(ctx, 0, top + 30, 0, top + 42, [
        [0, '#ff5a4a'],
        [1, '#a8111f'],
      ]);
      ctx.beginPath();
      ctx.moveTo(0, top + 32);
      ctx.lineTo(120, top + 26);
      ctx.lineTo(120, top + 38);
      ctx.lineTo(0, top + 44);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = BLACK;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    ctx.restore();
    // headband tails
    ctx.beginPath();
    ctx.moveTo(cx - 34, top + 38);
    ctx.quadraticCurveTo(cx - 50, top + 34, cx - 56, top + 48);
    ctx.lineTo(cx - 48, top + 50);
    ctx.quadraticCurveTo(cx - 44, top + 42, cx - 32, top + 44);
    ctx.closePath();
    fillOutline(ctx, '#d92030', BLACK, 2);
    gloss(ctx, cx + 14, top + 34, 8, 16, 0.15, 0.5);
    paintFace(ctx, { cx: cx + 2, cy: top + 62, scale: 2.4, face, look: 0, mouth: 'grr' });
  });
}

/** Boxing glove for the Banana Boss. Canvas 30 x 28. */
export function paintGlove(): HTMLCanvasElement {
  return paintWorld(30, 28, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(6, 22);
    ctx.bezierCurveTo(1, 18, 1, 6, 10, 3.5);
    ctx.bezierCurveTo(20, 1, 28, 6, 27.5, 14);
    ctx.bezierCurveTo(27, 22, 20, 25, 12, 24);
    ctx.closePath();
    fillOutline(
      ctx,
      radial(ctx, 12, 9, 1, 22, [
        [0, '#ff7a66'],
        [0.5, '#e0262b'],
        [1, '#86101b'],
      ]),
      BLACK,
      2,
    );
    ellipse(ctx, 8, 14, 4.5, 6, 0.3);
    fillOutline(ctx, '#e0262b', BLACK, 1.4);
    roundRect(ctx, 3, 20, 13, 6.5, 2);
    fillOutline(ctx, '#fff4e6', BLACK, 1.6);
    gloss(ctx, 16, 8, 5, 2.5, -0.3, 0.6);
  });
}

/** Big boss fist (strawberry and cherry bosses). Canvas 24 x 24. */
export function paintBigFist(color: string, dark: string): HTMLCanvasElement {
  return paintWorld(24, 24, (ctx) => {
    ellipse(ctx, 12, 12, 9.5, 9);
    fillOutline(
      ctx,
      radial(ctx, 9, 8, 1, 13, [
        [0, color],
        [1, dark],
      ]),
      BLACK,
      2.2,
    );
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(8 + i * 4, 5.5);
      ctx.lineTo(8 + i * 4, 9);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(40,0,10,0.5)';
      ctx.stroke();
    }
    ellipse(ctx, 6, 13, 3.4, 4.4);
    fillOutline(ctx, color, BLACK, 1.4);
  });
}

export function paintStars(): HTMLCanvasElement {
  // dizzy stars ring
  return paintWorld(60, 20, (ctx) => {
    for (let i = 0; i < 3; i++) {
      starPath(ctx, 10 + i * 20, 10, 6.5, 0.45);
      fillOutline(ctx, '#ffe066', BLACK, 1.4);
    }
  });
}

// ------------------------------------------------------------------ grapes

const GRAPE = { light: '#e2c4ff', base: '#9a5ae0', dark: '#3e1470' };

function grapeBall(ctx: Ctx, x: number, y: number, r: number, k = 1): void {
  ellipse(ctx, x, y, r, r);
  fillOutline(
    ctx,
    radial(ctx, x - r * 0.35, y - r * 0.4, r * 0.1, r * 1.25, [
      [0, GRAPE.light],
      [0.45, GRAPE.base],
      [1, GRAPE.dark],
    ]),
    BLACK,
    1.6 * k,
  );
  gloss(ctx, x - r * 0.38, y - r * 0.45, r * 0.3, r * 0.17, -0.6, 0.75);
}

function grapeTop(ctx: Ctx, x: number, y: number, k: number): void {
  // curly vine stem and a broad leaf
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 6 * k);
  ctx.quadraticCurveTo(x - 2 * k, y - 4 * k, x + 5 * k, y - 8 * k);
  ctx.lineWidth = 4 * k;
  ctx.strokeStyle = BLACK;
  ctx.stroke();
  ctx.lineWidth = 2.2 * k;
  ctx.strokeStyle = '#7a5a2e';
  ctx.stroke();
  ctx.save();
  ctx.translate(x + 2 * k, y - 2 * k);
  ctx.rotate(-0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(4 * k, -10 * k, 16 * k, -10 * k, 18 * k, -2 * k);
  ctx.bezierCurveTo(14 * k, 4 * k, 6 * k, 5 * k, 0, 0);
  fillOutline(
    ctx,
    linear(ctx, 0, -9 * k, 0, 4 * k, [
      [0, '#7fe08a'],
      [1, '#1f8a3a'],
    ]),
    BLACK,
    1.3 * k,
  );
  ctx.restore();
  // a curl of tendril
  ctx.beginPath();
  ctx.arc(x - 7 * k, y - 4 * k, 3.4 * k, 0.3, Math.PI * 1.7);
  ctx.lineWidth = 1.4 * k;
  ctx.strokeStyle = '#2f8a3a';
  ctx.stroke();
}

/** Grape Grumbler. Canvas 54 x 58, feet line at y = 54: a bunch of grapes, the face on the big front one. */
export function paintGrape(face: FruitFace): HTMLCanvasElement {
  return paintWorld(54, 58, (ctx) => {
    grapeTop(ctx, 27, 9, 1);
    const back: [number, number, number][] = [
      [14, 20, 8.5],
      [27, 17, 9],
      [40, 20, 8.5],
      [9, 33, 8],
      [45, 33, 8],
      [16, 45, 8.5],
      [38, 45, 8.5],
    ];
    for (const [x, y, r] of back) grapeBall(ctx, x, y, r);
    // the big front grape carries the face
    ellipse(ctx, 27, 36, 16, 15.5);
    fillOutline(
      ctx,
      radial(ctx, 21, 29, 1, 20, [
        [0, GRAPE.light],
        [0.45, GRAPE.base],
        [1, GRAPE.dark],
      ]),
      BLACK,
      2.2,
    );
    gloss(ctx, 20, 28, 5, 3, -0.6, 0.8);
    paintFace(ctx, { cx: 27, cy: 36, scale: 1.05, face, look: 0.6, mouth: 'grr' });
  });
}

/** Grapezilla. Canvas 170 x 172, feet line at y = 164. */
export function paintGrapeBoss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(170, 172, (ctx) => {
    ellipse(ctx, 85, 164, 66, 8);
    ctx.fillStyle = 'rgba(30,10,40,0.22)';
    ctx.fill();
    grapeTop(ctx, 85, 22, 2.4);
    // a towering bunch: rows of grapes narrowing toward the bottom, darker at the back
    const rows: [number, number, number][] = [
      [40, 6, 16],
      [66, 6, 17],
      [92, 5, 17],
      [118, 4, 16],
      [142, 3, 15],
    ];
    rows.forEach(([y, n, r], ri) => {
      const span = (n - 1) * r * 1.55;
      for (let i = 0; i < n; i++) {
        const x = 85 - span / 2 + i * r * 1.55 + (ri % 2 ? r * 0.3 : -r * 0.3);
        grapeBall(ctx, x, y, r, 1.6);
      }
    });
    // the face grape, huge and furious
    ellipse(ctx, 85, 96, 40, 38);
    fillOutline(
      ctx,
      radial(ctx, 70, 78, 2, 48, [
        [0, '#f0dcff'],
        [0.4, '#a466ea'],
        [1, '#2e0a5a'],
      ]),
      BLACK,
      3.6,
    );
    gloss(ctx, 68, 76, 12, 7, -0.6, 0.85);
    paintFace(ctx, { cx: 85, cy: 96, scale: 2.5, face, look: 0.5, mouth: 'grr' });
    // fangs
    if (face !== 'happy' && face !== 'dizzy') {
      for (const fx of [76, 94]) {
        ctx.beginPath();
        ctx.moveTo(fx - 4, 112);
        ctx.lineTo(fx, 121);
        ctx.lineTo(fx + 4, 112);
        ctx.closePath();
        fillOutline(ctx, '#fff8ec', BLACK, 1.4);
      }
    }
  });
}

/** A loose grape shaken off Grapezilla. Canvas 30 x 30. */
export function paintGrapeShot(): HTMLCanvasElement {
  return paintWorld(30, 30, (ctx) => {
    grapeBall(ctx, 15, 15, 12.5, 1.3);
    // tiny cross eyes: a grape dizzy from the fall
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = BLACK;
    for (const ex of [11, 19]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2, 13);
      ctx.lineTo(ex + 2, 17);
      ctx.moveTo(ex + 2, 13);
      ctx.lineTo(ex - 2, 17);
      ctx.stroke();
    }
  });
}
