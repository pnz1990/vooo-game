// Fruit enemies and bosses, recreated in code from the original sprites:
// angry strawberries with orange seeds and leafy tops, twin cherries on a stem,
// and determined bananas. Bosses are bigger, angrier versions with extra flair.
import { clipped, ellipse, hash2, mix, type Ctx } from '../paint';
import { blob, cel, ellipsePath, glint, tones, type Tones } from './cel';
import { BPX, FINISH, SPX, sprite } from './finish';

export type FruitFace = 'angry' | 'blink' | 'squash' | 'hurt' | 'dizzy' | 'shout' | 'happy';


// ------------------------------------------------------------------ faces

interface FaceSpec {
  cx: number;
  cy: number;
  scale: number;
  face: FruitFace;
  /** look direction for pupils, -1..1 */
  look?: number;
  mouth?: 'grr' | 'flat' | 'smirk';
  /** the face's ink: a deep tone of the body colour (never black) */
  ink?: string;
  /** the inside of the mouth */
  mouthColor?: string;
}

/** A tapered stroke along a polyline: fine at both ends, `w` wide in the middle. */
export function taperStroke(ctx: Ctx, pts: [number, number][], w: number, color: string, endW = 0.1): void {
  const n = pts.length;
  if (n < 2) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const at = (i: number, dir: number): [number, number] => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const t = i / (n - 1);
    const r = w * 0.5 * Math.max(endW, Math.sin(Math.PI * t));
    return [pts[i][0] - (dy / L) * r * dir, pts[i][1] + (dx / L) * r * dir];
  };
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i, 1);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = n - 1; i >= 0; i--) {
    const [x, y] = at(i, -1);
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The fruit creatures' shared face, in the house style: lidded eyes with a cream white, a bead
 * pupil with two catch-lights, tapered brows, and a mouth drawn in the body's own deep ink.
 */
export function paintFace(ctx: Ctx, f: FaceSpec): void {
  const s = f.scale;
  const ex = 6.2 * s;
  const ey = f.cy - 1.5 * s;
  const look = f.look ?? 0.6;
  const ink = f.ink ?? '#2c1024';
  const mouthIn = f.mouthColor ?? '#5a1428';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const side of [-1, 1]) {
    const x = f.cx + side * ex;
    if (f.face === 'blink' || f.face === 'happy') {
      const up = f.face === 'happy';
      taperStroke(
        ctx,
        up
          ? [[x - 3.6 * s, ey + 1.2 * s], [x - 1.6 * s, ey - 1.6 * s], [x + 1.6 * s, ey - 1.6 * s], [x + 3.6 * s, ey + 1.2 * s]]
          : [[x - 3.9 * s, ey + 0.2 * s], [x - 1.4 * s, ey + 1.9 * s], [x + 1.4 * s, ey + 1.9 * s], [x + 3.9 * s, ey + 0.2 * s]],
        1.7 * s,
        ink,
      );
      if (!up) {
        // short lashes at the outer corner
        taperStroke(ctx, [[x + side * 3.4 * s, ey + 0.4 * s], [x + side * 4.6 * s, ey - 0.6 * s]], 0.8 * s, ink);
      }
    } else if (f.face === 'squash' || f.face === 'hurt') {
      taperStroke(ctx, [[x - 2.8 * s, ey - 2.4 * s], [x, ey + 0.1 * s], [x + 2.8 * s, ey + 2.6 * s]], 1.6 * s, ink);
      taperStroke(ctx, [[x + 2.8 * s, ey - 2.4 * s], [x, ey + 0.1 * s], [x - 2.8 * s, ey + 2.6 * s]], 1.6 * s, ink);
    } else if (f.face === 'dizzy') {
      ctx.lineWidth = 0.9 * s;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.18) {
        const r = (a / (Math.PI * 5)) * 3.6 * s;
        const px = x + Math.cos(a * side) * r;
        const py = ey + Math.sin(a * side) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else {
      // the eye: an angry slanted top, a round bottom
      const white = new Path2D();
      white.moveTo(x - 4.2 * s, ey - 2.6 * s + side * 1.6 * s);
      white.lineTo(x + 4.2 * s, ey - 2.6 * s - side * 1.6 * s);
      white.quadraticCurveTo(x + 4.6 * s, ey + 3.6 * s, x, ey + 3.8 * s);
      white.quadraticCurveTo(x - 4.6 * s, ey + 3.6 * s, x - 4.2 * s, ey - 2.6 * s + side * 1.6 * s);
      white.closePath();
      ctx.fillStyle = '#fff6e6';
      ctx.fill(white);
      ctx.save();
      ctx.clip(white);
      // the lid's shade along the top of the white, and a cool lower half
      ctx.fillStyle = 'rgba(120,90,140,0.32)';
      ctx.fillRect(x - 5 * s, ey - 5 * s, 10 * s, 3.6 * s);
      ctx.fillStyle = 'rgba(160,170,210,0.18)';
      ctx.fillRect(x - 5 * s, ey + 1.6 * s, 10 * s, 3 * s);
      // pupil: a dark bead with a warm under-light and two catch-lights
      const px = x + look * 1.4 * s - side * 0.5 * s;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(px, ey + 1.1 * s, 2 * s, 2.3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,110,90,0.55)';
      ctx.beginPath();
      ctx.ellipse(px, ey + 2.4 * s, 1.3 * s, 0.7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(px + 0.7 * s, ey + 0.2 * s, 0.7 * s, 0.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 0.7 * s, ey + 2 * s, 0.32 * s, 0, Math.PI * 2);
      ctx.fill();
      // the lid line: heavy along the top, fine below
      taperStroke(ctx, [[x - 4.4 * s, ey - 2.4 * s + side * 1.6 * s], [x, ey - 2.7 * s], [x + 4.4 * s, ey - 2.8 * s - side * 1.6 * s]], 1.4 * s, ink, 0.3);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.55 * s;
      ctx.beginPath();
      ctx.moveTo(x + 4.2 * s, ey - 2.6 * s - side * 1.6 * s);
      ctx.quadraticCurveTo(x + 4.6 * s, ey + 3.6 * s, x, ey + 3.8 * s);
      ctx.quadraticCurveTo(x - 4.6 * s, ey + 3.6 * s, x - 4.2 * s, ey - 2.6 * s + side * 1.6 * s);
      ctx.stroke();
    }
    // the brow: a tapered wedge, heavy at the inner end when angry
    if (f.face !== 'happy' && f.face !== 'squash') {
      const outer = x + side * 5 * s;
      const inner = x - side * 3.2 * s;
      const pts: [number, number][] = [[outer, ey - 6.6 * s], [(outer + inner) / 2, ey - 5 * s], [inner, ey - 2.6 * s]];
      ctx.save();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1] + 0.2 * s);
      ctx.quadraticCurveTo(pts[1][0], pts[1][1] - 0.9 * s, pts[2][0], pts[2][1] - 1.3 * s);
      ctx.lineTo(pts[2][0] + side * 0.3 * s, pts[2][1] + 1.1 * s);
      ctx.quadraticCurveTo(pts[1][0], pts[1][1] + 0.9 * s, pts[0][0], pts[0][1] + 0.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // mouth
  const my = f.cy + 6 * s;
  ctx.lineWidth = 0.8 * s;
  ctx.strokeStyle = ink;
  if (f.face === 'shout' || f.face === 'hurt') {
    const m = new Path2D();
    m.ellipse(f.cx, my + 0.5 * s, 4.2 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = mouthIn;
    ctx.fill(m);
    ctx.save();
    ctx.clip(m);
    ctx.fillStyle = '#fff6ea';
    ctx.fillRect(f.cx - 4.4 * s, my - 2.9 * s, 8.8 * s, 1.5 * s);
    ctx.fillStyle = '#e8687a';
    ctx.beginPath();
    ctx.ellipse(f.cx + 0.4 * s, my + 3 * s, 2.8 * s, 1.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.stroke(m);
  } else if (f.face === 'happy') {
    const m = new Path2D();
    m.moveTo(f.cx - 3.8 * s, my - 0.8 * s);
    m.quadraticCurveTo(f.cx, my + 4.2 * s, f.cx + 3.8 * s, my - 0.8 * s);
    m.quadraticCurveTo(f.cx, my + 0.4 * s, f.cx - 3.8 * s, my - 0.8 * s);
    m.closePath();
    ctx.fillStyle = mouthIn;
    ctx.fill(m);
    ctx.save();
    ctx.clip(m);
    ctx.fillStyle = '#e8687a';
    ctx.beginPath();
    ctx.ellipse(f.cx, my + 2.6 * s, 2 * s, 1.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.stroke(m);
  } else if (f.face === 'squash' || f.face === 'dizzy') {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const px = f.cx - 4 * s + (i * 8 * s) / 6;
      const py = my + (i % 2 === 0 ? 0 : 1.6 * s);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineWidth = 1 * s;
    ctx.stroke();
  } else if ((f.mouth ?? 'grr') === 'grr') {
    // a gritted-teeth frown: teeth with a shaded lower row, dark corners
    const mw = 6.4 * s;
    const m = new Path2D();
    m.moveTo(f.cx - mw, my + 2.4 * s);
    m.quadraticCurveTo(f.cx - mw * 0.6, my - 1.6 * s, f.cx, my - 1.8 * s);
    m.quadraticCurveTo(f.cx + mw * 0.6, my - 1.6 * s, f.cx + mw, my + 2.4 * s);
    m.quadraticCurveTo(f.cx, my + 1.2 * s, f.cx - mw, my + 2.4 * s);
    m.closePath();
    ctx.fillStyle = mouthIn;
    ctx.fill(m);
    ctx.save();
    ctx.clip(m);
    ctx.fillStyle = '#fff6ea';
    ctx.fillRect(f.cx - mw, my - 2 * s, mw * 2, 2.2 * s);
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(f.cx - mw, my + 0.1 * s, mw * 2, 1.2 * s);
    ctx.strokeStyle = 'rgba(90,30,50,0.55)';
    ctx.lineWidth = 0.45 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(f.cx + i * 2.2 * s, my - 2 * s);
      ctx.lineTo(f.cx + i * 2.2 * s + 0.2 * s, my + 1.2 * s);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 0.8 * s;
    ctx.strokeStyle = ink;
    ctx.stroke(m);
  } else if (f.mouth === 'smirk') {
    taperStroke(ctx, [[f.cx - 3.6 * s, my], [f.cx, my + 1.2 * s], [f.cx + 4.2 * s, my - 1.4 * s]], 1.2 * s, ink);
  } else {
    const m = new Path2D();
    m.roundRect(f.cx - 3.6 * s, my - 0.8 * s, 7.2 * s, 2.2 * s, 1 * s);
    ctx.fillStyle = mouthIn;
    ctx.fill(m);
    ctx.save();
    ctx.clip(m);
    ctx.fillStyle = '#fff6ea';
    ctx.fillRect(f.cx - 3.6 * s, my - 0.8 * s, 7.2 * s, 0.8 * s);
    ctx.restore();
    ctx.stroke(m);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ strawberry

// cel-shaded strawberry flesh: warm lit red, crimson body, a cool berry-purple shadow

/** Strawberry enemy body (with face). Canvas 52 x 50 units, feet line at y = 46. */
export function paintStrawberry(face: FruitFace): HTMLCanvasElement {
  return sprite(52, 50, (ctx) => {
    const cx = 26;
    const top = 5;
    berryBody(ctx, cx, top - 1, 39, 45, 1, 7);
    berryFace(ctx, cx, top + 17, 1, face);
  }, FINISH.creature);
}

/**
 * A strawberry body after the concept sheet: broad rounded shoulders tapering to a soft point, a
 * bright red lit from the upper left, a deep crimson shadow side, golden seeds in rows that curve
 * with the form (each sitting in a little dimple), and a soft gloss. Thin dark-red line work.
 */
function berryBody(ctx: Ctx, cx: number, top: number, w: number, h: number, sc: number, seed: number): void {
  const p = new Path2D();
  // a rounded crown, widest a third of the way down, tapering to a soft point
  p.moveTo(cx, top);
  p.bezierCurveTo(cx + w * 0.38, top, cx + w * 0.52, top + h * 0.1, cx + w * 0.49, top + h * 0.36);
  p.bezierCurveTo(cx + w * 0.45, top + h * 0.64, cx + w * 0.18, top + h * 0.97, cx, top + h);
  p.bezierCurveTo(cx - w * 0.18, top + h * 0.97, cx - w * 0.45, top + h * 0.64, cx - w * 0.49, top + h * 0.36);
  p.bezierCurveTo(cx - w * 0.52, top + h * 0.1, cx - w * 0.38, top, cx, top);
  p.closePath();
  ctx.fillStyle = '#d42a2c';
  ctx.fill(p);
  ctx.save();
  ctx.clip(p);
  // the shadow side: lower right, with a soft edge (two passes)
  ctx.fillStyle = 'rgba(120,10,30,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx + w * 0.38, top + h * 0.72, w * 0.62, h * 0.6, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(110,8,32,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx + w * 0.5, top + h * 0.82, w * 0.48, h * 0.48, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // the lit upper left
  ctx.fillStyle = 'rgba(255,110,80,0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.2, top + h * 0.26, w * 0.32, h * 0.22, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // seeds: rows following the curve of the body, each a golden drop in a darker dimple
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const v = 0.16 + (r / (rows - 1)) * 0.68;
    const y = top + v * h;
    const half = w * 0.5 * Math.sin(Math.PI * (0.12 + v * 0.78)) * (v < 0.4 ? 1 : 1.12 - v * 0.4);
    const n = Math.max(2, Math.round((half * 2) / (6 * sc)));
    for (let j = 0; j < n; j++) {
      const u = ((j + (r % 2 ? 0.25 : 0.75)) / n) * 2 - 1;
      if (Math.abs(u) > 0.92) continue;
      const x = cx + u * half;
      const yy = y + (1 - u * u) * 1.6 * sc;
      // (the face stays clear)
      if (((x - cx) / (w * 0.3)) ** 2 + ((yy - top - h * 0.4) / (h * 0.16)) ** 2 < 1) continue;
      const k = 1 - Math.abs(u) * 0.35;
      ctx.fillStyle = 'rgba(110,10,24,0.55)';
      ctx.beginPath();
      ctx.ellipse(x, yy + 0.4 * sc, 1 * sc * k, 1.4 * sc, u * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = u > 0.3 && v > 0.45 ? '#d8a040' : '#f8d868';
      ctx.beginPath();
      ctx.ellipse(x, yy, 0.55 * sc * k, 1 * sc, u * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // light passing through the flesh near the lit rim: a warm translucent band
  ctx.strokeStyle = 'rgba(255,120,70,0.35)';
  ctx.lineWidth = w * 0.08;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.47, top + h * 0.5);
  ctx.bezierCurveTo(cx - w * 0.5, top + h * 0.12, cx - w * 0.3, top + h * 0.02, cx + w * 0.05, top + h * 0.02);
  ctx.stroke();
  // the leaf crown's shadow lying over the shoulders: a scalloped band of cool shade
  ctx.fillStyle = 'rgba(90,10,50,0.42)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.5, top);
  const lobes = 6;
  for (let i = 0; i <= lobes; i++) {
    const x = cx - w * 0.42 + (i / lobes) * w * 0.84;
    const dip = h * (0.1 + 0.05 * Math.sin(i * 2.1 + seed) + (1 - Math.abs(i / lobes - 0.5) * 2) * 0.04);
    ctx.quadraticCurveTo(x - (w * 0.07), top + dip * 1.4, x, top + dip * 0.7);
  }
  ctx.lineTo(cx + w * 0.5, top);
  ctx.closePath();
  ctx.fill();
  // gloss: a crisp sheen and a tiny glint
  ctx.fillStyle = 'rgba(255,235,220,0.7)';
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.28, top + h * 0.24, w * 0.08, h * 0.035, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(cx - w * 0.33, top + h * 0.21, w * 0.018, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.1 * sc;
  ctx.strokeStyle = '#5a0a1a';
  ctx.stroke(p);
}

/**
 * The concept's face: small dark bead eyes with a catch-light, short brows, a little mouth and rosy
 * cheeks. Angry is furrowed brows and a pout with puffed cheeks; squashed is spiral eyes.
 */
function berryFace(ctx: Ctx, cx: number, cy: number, s: number, face: FruitFace): void {
  const ink = '#2a0a10';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  const ex = 4.6 * s;
  const angry = face === 'angry' || face === 'shout';
  for (const side of [-1, 1]) {
    const x = cx + side * ex;
    // cheeks
    ctx.fillStyle = 'rgba(255,150,150,0.45)';
    ctx.beginPath();
    ctx.ellipse(x + side * 2.4 * s, cy + 3.2 * s, 2.2 * s, 1.3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    if (face === 'blink' || face === 'happy') {
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(x - 1.8 * s, cy + 0.4 * s);
      ctx.quadraticCurveTo(x, cy + (face === 'happy' ? -1.8 : 1.2) * s, x + 1.8 * s, cy + 0.4 * s);
      ctx.stroke();
    } else if (face === 'squash' || face === 'dizzy') {
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.25) {
        const r = (a / (Math.PI * 4)) * 2.2 * s;
        const px = x + Math.cos(a * side) * r;
        const py = cy + Math.sin(a * side) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (face === 'hurt') {
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(x - side * 1.8 * s, cy - 1.4 * s);
      ctx.lineTo(x + side * 1.2 * s, cy);
      ctx.lineTo(x - side * 1.8 * s, cy + 1.4 * s);
      ctx.stroke();
    } else {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x, cy, 1.5 * s, angry ? 1.7 * s : 2.1 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + 0.5 * s, cy - 0.7 * s, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (angry) {
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(x + side * 2.4 * s, cy - 3.6 * s);
      ctx.lineTo(x - side * 1.6 * s, cy - 1.9 * s);
      ctx.stroke();
    }
  }
  // the mouth
  const my = cy + 4 * s;
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  if (face === 'happy') {
    ctx.moveTo(cx - 2.2 * s, my - 0.6 * s);
    ctx.quadraticCurveTo(cx, my + 2 * s, cx + 2.2 * s, my - 0.6 * s);
    ctx.stroke();
  } else if (face === 'shout' || face === 'hurt') {
    // an open, bellowing mouth with a row of teeth along the top
    ctx.moveTo(cx - 2.6 * s, my - 0.6 * s);
    ctx.quadraticCurveTo(cx, my - 1.4 * s, cx + 2.6 * s, my - 0.6 * s);
    ctx.quadraticCurveTo(cx + 2.2 * s, my + 2.6 * s, cx, my + 2.6 * s);
    ctx.quadraticCurveTo(cx - 2.2 * s, my + 2.6 * s, cx - 2.6 * s, my - 0.6 * s);
    ctx.closePath();
    ctx.fillStyle = '#6a1020';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#fff8ec';
    ctx.fillRect(cx - 3 * s, my - 1.6 * s, 6 * s, 1.6 * s);
    ctx.fillStyle = '#ff6f7d';
    ctx.beginPath();
    ctx.ellipse(cx, my + 2.4 * s, 1.4 * s, 0.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (face === 'squash' || face === 'dizzy') {
    ctx.moveTo(cx - 2 * s, my + 0.6 * s);
    ctx.quadraticCurveTo(cx - 1 * s, my - 0.6 * s, cx, my + 0.4 * s);
    ctx.quadraticCurveTo(cx + 1 * s, my - 0.6 * s, cx + 2 * s, my + 0.6 * s);
    ctx.stroke();
  } else if (angry) {
    // a puffed-cheek pout
    ctx.moveTo(cx - 1.4 * s, my - 0.6 * s);
    ctx.quadraticCurveTo(cx - 0.3 * s, my + 0.4 * s, cx - 1.2 * s, my + 1.2 * s);
    ctx.moveTo(cx + 1.4 * s, my - 0.6 * s);
    ctx.quadraticCurveTo(cx + 0.3 * s, my + 0.4 * s, cx + 1.2 * s, my + 1.2 * s);
    ctx.stroke();
  } else {
    ctx.moveTo(cx - 1.6 * s, my - 0.2 * s);
    ctx.quadraticCurveTo(cx, my + 1.4 * s, cx + 1.6 * s, my - 0.2 * s);
    ctx.stroke();
  }
  ctx.restore();
}

/** Leafy crown, canvas 36 x 16 units; attaches at (18, 6). */
export function paintLeafCrown(dark = false, big = false): HTMLCanvasElement {
  const W = big ? 72 : 36;
  const H = big ? 34 : 16;
  return sprite(W, H, (ctx) => {
    const k = big ? 2 : 1;
    const t = tones(dark ? '#2e7a34' : '#48a83e', { warm: '#e8f890', cool: '#1a4a3a', ink: '#163a1a' });
    const leaf = (ang: number, len: number) => {
      ctx.save();
      ctx.translate(W / 2, 6 * k);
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
    // sepals drooping over the berry's shoulders, a short stem standing up out of them
    leaf(Math.PI - 0.15, 12 * k);
    leaf(0.15, 12 * k);
    leaf(Math.PI - 0.5, 15 * k);
    leaf(0.5, 15 * k);
    leaf(Math.PI / 2 + 0.25, 9 * k);
    leaf(Math.PI / 2 - 0.3, 9 * k);
    const stem = new Path2D();
    stem.roundRect(W / 2 - 1.4 * k, 0.5 * k, 2.8 * k, 6 * k, 1.3 * k);
    cel(ctx, stem, W / 2, 3 * k, 4 * k, { light: '#a8c060', mid: '#6a8a34', dark: '#3a5220', ink: '#1e2e10' }, { line: 1 * k, texture: 0 });
  }, big ? FINISH.boss : FINISH.creature, big ? 4 : SPX);
}

/** Small mitten fist used by fruit enemies. Canvas 10 x 10. */
export function paintMitt(color: string, dark: string): HTMLCanvasElement {
  return sprite(10, 10, (ctx) => {
    const t = { light: mix(color, '#fff2d8', 0.35), mid: color, dark, ink: mix(dark, '#1a0614', 0.5) };
    cel(ctx, ellipsePath(5, 5, 3.8, 3.6), 5, 5, 7, t, { line: 0.7, texture: 0, light: 0.1 });
    cel(ctx, ellipsePath(3, 3.4, 1.4, 1.6), 3, 3.4, 3, t, { line: 0.6, texture: 0, light: 0.15 });
    // a cuff seam
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.arc(5, 5, 2.6, 0.4, 1.6);
    ctx.stroke();
  }, FINISH.pickup);
}

/** Little shoe. Canvas 12 x 8. Toe points to +x. */
export function paintShoe(color: string, dark: string): HTMLCanvasElement {
  return sprite(12, 8, (ctx) => {
    const p = new Path2D();
    p.moveTo(1.5, 6.6);
    p.lineTo(1.5, 3);
    p.quadraticCurveTo(2, 1.2, 5, 1.2);
    p.quadraticCurveTo(10.5, 1.6, 10.6, 5);
    p.lineTo(10.6, 6.6);
    p.closePath();
    cel(ctx, p, 6, 4, 9, { light: mix(color, '#fff2d8', 0.3), mid: color, dark, ink: mix(dark, '#1a0614', 0.5) }, { line: 0.7, texture: 0, light: 0.12, shadow: 0.25 });
    // the sole and a lace
    ctx.fillStyle = mix(dark, '#000000', 0.3);
    ctx.fillRect(1.5, 6, 9.1, 0.8);
    // laces across the instep
    ctx.strokeStyle = 'rgba(255,240,220,0.75)';
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    for (const x of [3.4, 4.8]) {
      ctx.moveTo(x, 1.9);
      ctx.lineTo(x + 0.7, 3.6);
    }
    ctx.stroke();
    glint(ctx, 7.8, 3, 1.4, 0.55, 0.2, 'rgba(255,255,255,0.6)');
  }, FINISH.pickup);
}

// ------------------------------------------------------------------ cherry


// cel-shaded cherry flesh: a warm lit red, a deep crimson body, a cool plum shadow
const CHERRY_TONES = { light: '#ff7070', mid: '#e0283a', dark: '#8a1430', ink: '#4a0a1c' };
const CHERRY_DARK = { light: '#d03050', mid: '#9a0c30', dark: '#4e0630', ink: '#2a0418' };
const STEM_TONES = { light: '#b88a52', mid: '#7a5430', dark: '#4a3024', ink: '#2a180e' };
const CHERRY_LEAF = { light: '#8ad868', mid: '#3e9a48', dark: '#1e5a44', ink: '#123a24' };

/** A cherry: a round cel body (lit side, shadow side, bounced light), a crescent of shine and a stern little face. */
function cherryBall(ctx: Ctx, x: number, y: number, r: number, face: FruitFace, look: number, dark = false): void {
  const T = dark ? CHERRY_DARK : CHERRY_TONES;
  const body = blob([
    [x - r, y + r * 0.05],
    [x - r * 0.72, y - r * 0.74],
    [x - r * 0.12, y - r * 0.92],
    [x + r * 0.2, y - r * 0.8],
    [x + r * 0.78, y - r * 0.7],
    [x + r * 1.02, y + r * 0.02],
    [x + r * 0.72, y + r * 0.72],
    [x, y + r * 0.98],
    [x - r * 0.72, y + r * 0.72],
  ]);
  cel(ctx, body, x, y, r * 2, T, { shadow: 0.26, light: 0.14, line: 0, texture: 0.25 });
  ctx.save();
  ctx.clip(body);
  // bounced light along the lower right rim
  ctx.strokeStyle = dark ? 'rgba(230,90,120,0.6)' : 'rgba(255,120,130,0.7)';
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.arc(x - r * 0.08, y - r * 0.08, r * 0.98, Math.PI * 0.05, Math.PI * 0.55);
  ctx.stroke();
  ctx.restore();
  // a crescent of shine on the upper left, not an airbrushed blob
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = 'rgba(255,236,236,0.9)';
  ctx.beginPath();
  ctx.arc(x - r * 0.1, y - r * 0.1, r * 0.72, Math.PI * 1.08, Math.PI * 1.42);
  ctx.arc(x + r * 0.02, y + r * 0.02, r * 0.74, Math.PI * 1.4, Math.PI * 1.1, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = T.ink;
  ctx.lineWidth = r * 0.055;
  ctx.stroke(body);
  ctx.save();
  ctx.translate(r * 0.035, r * 0.045);
  ctx.lineWidth = r * 0.06;
  ctx.stroke(body);
  ctx.restore();
  bombFace(ctx, x + r * 0.04, y + r * 0.08, r / 13, face, look, T);
}

/** A cherry bomb's face: heavy lids of the body's own flesh over small hot eyes, and a clenched grimace. */
function bombFace(ctx: Ctx, cx: number, cy: number, s: number, face: FruitFace, look: number, T: typeof CHERRY_TONES): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ey = cy - 2 * s;
  const calm = face === 'happy' || face === 'squash' || face === 'dizzy';
  for (const side of [-1, 1]) {
    const x = cx + side * 4.4 * s;
    if (face === 'blink' || face === 'happy') {
      ctx.strokeStyle = T.ink;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(x - 2.2 * s, ey + 0.6 * s);
      ctx.quadraticCurveTo(x, ey + (face === 'happy' ? -1.4 : 1.2) * s, x + 2.2 * s, ey + 0.6 * s);
      ctx.stroke();
    } else if (face === 'squash' || face === 'hurt' || face === 'dizzy') {
      ctx.strokeStyle = T.ink;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(x - side * 2 * s, ey - 1.2 * s);
      ctx.lineTo(x + side * 1.4 * s, ey + 0.3 * s);
      ctx.lineTo(x - side * 2 * s, ey + 1.7 * s);
      ctx.stroke();
    } else {
      const eye = new Path2D();
      eye.ellipse(x, ey + 0.4 * s, 2.3 * s, 1.9 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe08a';
      ctx.fill(eye);
      ctx.save();
      ctx.clip(eye);
      ctx.fillStyle = '#1e0610';
      ctx.beginPath();
      ctx.arc(x + look * 0.9 * s, ey + 0.6 * s, 1.1 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x + look * 0.9 * s - 0.45 * s, ey + 0.2 * s, 0.35 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = T.ink;
      ctx.lineWidth = 0.7 * s;
      ctx.stroke(eye);
    }
    // the lid: a heavy band of flesh sloping down towards the middle
    const tilt = calm ? -0.4 : 1.3;
    const lid = new Path2D();
    lid.moveTo(x + side * 3 * s, ey - 2.2 * s);
    lid.quadraticCurveTo(x, ey - 3.6 * s, x - side * 2.8 * s, ey - 1.8 * s + tilt * s);
    lid.lineTo(x - side * 2.4 * s, ey - 0.3 * s + tilt * s);
    lid.quadraticCurveTo(x + side * 0.4 * s, ey - 1.2 * s + tilt * 0.3 * s, x + side * 3 * s, ey - 0.8 * s);
    lid.closePath();
    ctx.fillStyle = T.dark;
    ctx.fill(lid);
    ctx.strokeStyle = T.ink;
    ctx.lineWidth = 0.6 * s;
    ctx.stroke(lid);
  }
  const my = cy + 3.6 * s;
  ctx.strokeStyle = T.ink;
  ctx.lineWidth = 0.9 * s;
  if (face === 'happy') {
    ctx.beginPath();
    ctx.moveTo(cx - 2.8 * s, my - 0.4 * s);
    ctx.quadraticCurveTo(cx, my + 1.8 * s, cx + 2.8 * s, my - 0.4 * s);
    ctx.stroke();
  } else if (face === 'shout' || face === 'hurt') {
    const m = new Path2D();
    m.ellipse(cx, my + 0.4 * s, 2.4 * s, 1.8 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3a0418';
    ctx.fill(m);
    ctx.stroke(m);
  } else if (calm) {
    ctx.beginPath();
    ctx.moveTo(cx - 2.6 * s, my);
    ctx.lineTo(cx + 2.6 * s, my);
    ctx.stroke();
  } else {
    // a clenched grimace: a slot of teeth between a crooked frown
    const m = new Path2D();
    m.moveTo(cx - 3.4 * s, my + 0.6 * s);
    m.quadraticCurveTo(cx, my - 1.4 * s, cx + 3.4 * s, my + 0.4 * s);
    m.lineTo(cx + 3 * s, my + 1.8 * s);
    m.quadraticCurveTo(cx, my + 0.6 * s, cx - 3 * s, my + 2 * s);
    m.closePath();
    ctx.fillStyle = '#f6e6d0';
    ctx.fill(m);
    ctx.strokeStyle = T.ink;
    ctx.stroke(m);
    ctx.lineWidth = 0.5 * s;
    for (const tx of [-1.2, 0.4, 1.9]) {
      ctx.beginPath();
      ctx.moveTo(cx + tx * s, my - 0.4 * s);
      ctx.lineTo(cx + tx * s, my + 1.4 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The twin stems and the leaf, cel-shaded: tapered stems of flat wood tone with a warm ink. */
function cherryStems(ctx: Ctx, l: [number, number], r: [number, number], top: [number, number], wd: number, leafLen: number): void {
  for (const [bx, by] of [l, r]) {
    const p = new Path2D();
    const mx = (bx + top[0]) / 2 + (bx < top[0] ? -wd * 0.4 : wd * 0.4) * 2;
    const my = (by + top[1]) / 2;
    p.moveTo(bx - wd * 0.6, by);
    p.quadraticCurveTo(mx - wd * 0.5, my, top[0] - wd * 0.3, top[1]);
    p.lineTo(top[0] + wd * 0.3, top[1]);
    p.quadraticCurveTo(mx + wd * 0.5, my, bx + wd * 0.6, by);
    p.closePath();
    cel(ctx, p, (bx + top[0]) / 2, my, wd * 2, STEM_TONES, { shadow: 0.4, light: 0.2, line: wd * 0.35, texture: 0 });
  }
  ctx.save();
  ctx.translate(top[0], top[1]);
  ctx.rotate(-0.35);
  const leaf = new Path2D();
  leaf.moveTo(0, 0);
  leaf.quadraticCurveTo(leafLen * 0.45, -leafLen * 0.5, leafLen, -leafLen * 0.12);
  leaf.quadraticCurveTo(leafLen * 0.45, leafLen * 0.28, 0, 0);
  leaf.closePath();
  cel(ctx, leaf, leafLen / 2, 0, leafLen * 0.6, CHERRY_LEAF, { shadow: 0.35, light: 0.25, line: wd * 0.35, texture: 0 });
  ctx.strokeStyle = CHERRY_LEAF.ink;
  ctx.lineWidth = wd * 0.2;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(leafLen * 0.8, -leafLen * 0.1);
  ctx.stroke();
  ctx.restore();
}

/** Twin cherry enemy. Canvas 60 x 58, feet line at y = 54. */
export function paintCherry(face: FruitFace): HTMLCanvasElement {
  return sprite(60, 58, (ctx) => {
    cherryStems(ctx, [17, 30], [43, 30], [31, 9], 1.8, 13);
    cherryBall(ctx, 17, 38, 13.5, face, 0.5);
    cherryBall(ctx, 43, 38, 13.5, face, 0.7);
  }, FINISH.creature);
}

// ------------------------------------------------------------------ banana

const BANANA = { light: '#fff27a', base: '#ffd21f', dark: '#d99a0b', tip: '#6b4a1e' };

/**
 * Flat cel fill for a shape built on the context's current path by `path` (which begins its own
 * path): the shade tone everywhere, then the body tone over the shape shifted toward the upper-left
 * light, so a shade crescent stays on the lower right; then a thin coloured ink line. The art
 * bible's tone steps, replacing the old gradient fill and heavy black outline.
 */
function celFill(ctx: Ctx, path: () => void, mid: string, dark: string, ink: string, lw: number, shift: number): void {
  ctx.save();
  path();
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.clip();
  ctx.translate(-shift, -shift * 0.45);
  path();
  ctx.fillStyle = mid;
  ctx.fill();
  ctx.restore();
  path();
  ctx.lineWidth = lw;
  ctx.strokeStyle = ink;
  ctx.stroke();
}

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
  return sprite(40, 60, (ctx) => {
    const cx = 19;
    const top = 6;
    const h = 46;
    const w = 30;
    const path = () => bananaPath(ctx, cx, top, h, w);
    celFill(ctx, path, BANANA.base, BANANA.dark, '#6a4410', 1.1, w * 0.16);
    clipped(ctx, path, () => {
      // the peel's long facets: a lit ridge down the back and a shaded seam inside it
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.3, top);
      ctx.bezierCurveTo(cx + w * 0.75, top + h * 0.3, cx + w * 0.6, top + h * 0.8, cx + w * 0.1, top + h + 2);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = BANANA.light;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.12, top + 2);
      ctx.bezierCurveTo(cx + w * 0.46, top + h * 0.3, cx + w * 0.4, top + h * 0.75, cx - w * 0.04, top + h * 0.97);
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = 'rgba(190,120,10,0.55)';
      ctx.stroke();
      // a green blush toward the stem, as on a just-ripe banana
      ctx.fillStyle = 'rgba(150,190,40,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, top + 3, w * 0.3, h * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      // sugar spots
      ctx.fillStyle = 'rgba(120,70,20,0.55)';
      for (const [x, y, r] of [[cx + 9, top + 30, 0.9], [cx + 6, top + 36, 0.6], [cx + 10.5, top + 22, 0.55], [cx - 2, top + 41, 0.7], [cx + 3, top + 42.5, 0.45]] as const) {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.3, r, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // the dark tip
      ellipse(ctx, cx - w * 0.54, top + h * 0.86, 3.2, 3.2);
      ctx.fillStyle = BANANA.tip;
      ctx.fill();
    });
    // the stem: a cut, woody end with a lit top face
    const stem = new Path2D();
    stem.moveTo(cx - 3, top + 3);
    stem.quadraticCurveTo(cx - 3.2, top - 4, cx + 1.6, top - 5.4);
    stem.lineTo(cx + 3.4, top - 4.4);
    stem.lineTo(cx + 3, top + 1);
    stem.closePath();
    cel(ctx, stem, cx, top - 1, 5, { light: '#b8a060', mid: '#7a6a2e', dark: '#4a3a1a', ink: '#2a1e0a' }, { shadow: 0.3, light: 0.2, line: 0.8, texture: 0 });
    ctx.fillStyle = '#d8c48a';
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, top - 4.9, 1.1, 0.6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    glint(ctx, cx + 6, top + 11, 1.4, 4.4, 0.15, 'rgba(255,255,236,0.6)');
    paintFace(ctx, { cx: cx + 1, cy: top + 20, scale: 0.86, face, look: 0.5, mouth: face === 'angry' ? 'flat' : 'grr', ink: '#3a2008', mouthColor: '#6a2a12' });
  }, FINISH.creature);
}

// ------------------------------------------------------------------ bosses

/** Strawberry King body. Canvas 140 x 132, feet line at y = 128. */
export function paintStrawberryBoss(face: FruitFace): HTMLCanvasElement {
  const LEG: Tones = { light: '#f0604c', mid: '#c42a2c', dark: '#7a0e1e', ink: '#4a0614' };
  return sprite(140, 132, (ctx) => {
    const cx = 70;
    const top = 16;
    ctx.fillStyle = 'rgba(40,20,60,0.22)';
    ctx.fill(ellipsePath(cx, 126, 44, 6));
    // two stubby, sturdy legs planted wide, under the body: one cel form for thigh and foot
    for (const side of [-1, 1]) {
      const lx = cx + side * 24;
      const leg = new Path2D();
      leg.ellipse(lx, 108, 13, 17, side * 0.12, 0, Math.PI * 2);
      leg.ellipse(lx + side * 5, 121, 16, 6.5, 0, 0, Math.PI * 2);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = LEG.ink;
      ctx.stroke(leg);
      cel(ctx, leg, lx, 112, 30, LEG, { shadow: 0.24, light: 0.16, line: 0, texture: 0.3, seed: side + 3 });
      // the knee's crease and the toe's lit cap
      ctx.strokeStyle = LEG.dark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx - 8, 116);
      ctx.quadraticCurveTo(lx + side * 2, 119, lx + 9, 115.6);
      ctx.stroke();
      glint(ctx, lx + side * 5 - 5, 118.6, 5, 1.4, 0, 'rgba(255,200,180,0.6)');
    }
    berryBody(ctx, cx, top, 108, 98, 2.6, 31);
    // (angry, Jan bellows)
    berryFace(ctx, cx, top + 38, 3.5, face === 'angry' ? 'shout' : face);
  }, FINISH.boss, BPX);
}

/**
 * The Speedy Strawberry Triplets, after the bosses sheet: three small strawberries running in a
 * line in red sneakers, each with its own leafy cap. Canvas 140 x 132 like Jan, feet on the bottom.
 */
export function paintStrawberryTriplets(face: FruitFace): HTMLCanvasElement {
  const cap = paintLeafCrown();
  return sprite(140, 132, (ctx) => {
    ctx.fillStyle = 'rgba(40,20,60,0.22)';
    ctx.fill(ellipsePath(70, 127, 62, 5));
    // back two first (a little smaller, set higher up the canvas so all three stand on the ground)
    for (const [cx, w, seed, f] of [
      [30, 46, 41, face],
      [110, 46, 43, face],
      [70, 56, 47, face],
    ] as [number, number, number, FruitFace][]) {
      const h = w * 1.08;
      const top = 116 - h - 4;
      // legs and red sneakers with white soles
      for (const side of [-1, 1]) {
        const lx = cx + side * w * 0.2;
        ctx.strokeStyle = '#5a0a1a';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lx, top + h - 6);
        ctx.lineTo(lx + side * 2, 122);
        ctx.stroke();
        ctx.strokeStyle = '#c42a2c';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        const shoe = new Path2D();
        shoe.moveTo(lx - 5, 128);
        shoe.quadraticCurveTo(lx - 5, 119, lx + 1, 119);
        shoe.quadraticCurveTo(lx + 9, 120, lx + 9, 126);
        shoe.lineTo(lx + 9, 128);
        shoe.closePath();
        cel(ctx, shoe, lx + 2, 124, 12, { light: '#ff7a6a', mid: '#e02a32', dark: '#9a1424', ink: '#3a0a10' }, { shadow: 0.24, light: 0.2, line: 0.8, texture: 0 });
        ctx.fillStyle = '#fff6ec';
        ctx.fillRect(lx - 5, 126, 14, 2.4);
        ctx.fillStyle = 'rgba(160,150,170,0.6)';
        ctx.fillRect(lx - 5, 127.4, 14, 1);
        // laces
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (const dx of [-1, 1.6]) {
          ctx.moveTo(lx + dx, 120.8);
          ctx.lineTo(lx + dx + 2, 122.6);
        }
        ctx.stroke();
      }
      berryBody(ctx, cx, top, w, h, 1.3, seed);
      berryFace(ctx, cx, top + h * 0.4, 1.35, f === 'angry' ? 'shout' : f);
      ctx.drawImage(cap, cx - 22, top - 9, 44, 19.5);
    }
  }, FINISH.boss, BPX);
}

/** Golden crown for the Strawberry King. Canvas 56 x 30. */
export function paintCrown(): HTMLCanvasElement {
  // battered gold in flat cel bands with a warm brown ink, set with three cut stones
  const GOLD = { light: '#ffe48a', mid: '#e8a830', dark: '#a8601c', ink: '#5a2a10' };
  return sprite(56, 30, (ctx) => {
    const p = new Path2D();
    p.moveTo(6, 26);
    p.lineTo(4, 9);
    p.lineTo(16, 17);
    p.lineTo(28, 4);
    p.lineTo(40, 17);
    p.lineTo(52, 9);
    p.lineTo(50, 26);
    p.closePath();
    cel(ctx, p, 28, 15, 22, GOLD, { shadow: 0.28, light: 0.16, line: 1.4, texture: 0 });
    const band = new Path2D();
    band.roundRect(5, 21, 46, 6, 2);
    cel(ctx, band, 28, 24, 6, GOLD, { shadow: 0.4, light: 0.25, line: 1.3, texture: 0 });
    for (const [x, y, c] of [
      [28, 13, '#3a9ae0'],
      [16, 23.5, '#e0405e'],
      [40, 23.5, '#3ec06a'],
    ] as const) {
      const g = tones(c, { ink: '#2a1a2a' });
      cel(ctx, ellipsePath(x, y, 2.8, 2.6), x, y, 5, g, { shadow: 0.35, light: 0, line: 1, texture: 0 });
      glint(ctx, x - 0.9, y - 0.9, 0.9, 0.6, -0.5);
    }
    for (const x of [4, 28, 52]) {
      const y = x === 28 ? 4 : 9;
      cel(ctx, ellipsePath(x, y, 2.4, 2.4), x, y, 4.8, GOLD, { shadow: 0.35, light: 0.3, line: 1, texture: 0 });
      glint(ctx, x - 0.8, y - 0.8, 0.8, 0.5, -0.5);
    }
    // engraving along the band, and dents in the battered gold
    ctx.strokeStyle = GOLD.dark;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let x = 8; x < 50; x += 4) {
      ctx.moveTo(x, 22.4);
      ctx.quadraticCurveTo(x + 1, 21.4, x + 2, 22.4);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(120,60,20,0.4)';
    for (const [x, y] of [[11, 17], [34, 12], [45, 19]] as const) {
      ctx.beginPath();
      ctx.ellipse(x, y, 1.3, 0.7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, FINISH.pickup, SPX);
}

/** Cherry boss: twin cherries. Canvas 150 x 136, feet line at y = 132. */
export function paintCherryBoss(face: FruitFace): HTMLCanvasElement {
  const CAPE: Tones = { light: '#ec4a5a', mid: '#c41a30', dark: '#7a0a24', ink: '#3a0620' };
  const ERMINE: Tones = { light: '#ffffff', mid: '#fbf4ec', dark: '#d8ccd8', ink: '#3a0620' };
  return sprite(150, 136, (ctx) => {
    ctx.fillStyle = 'rgba(40,20,60,0.22)';
    ctx.fill(ellipsePath(75, 128, 60, 7));
    // little royal capes (red with an ermine-white collar) behind each twin, as on the bosses sheet
    for (const [x, dir] of [
      [44, -1],
      [106, 1],
    ] as [number, number][]) {
      const cape = new Path2D();
      cape.moveTo(x - 24, 104);
      cape.quadraticCurveTo(x - 30 + dir * 6, 118, x - 26 + dir * 10, 126);
      for (let k = 0; k <= 4; k++) cape.quadraticCurveTo(x - 26 + dir * 10 + k * 12 - 6, 130, x - 26 + dir * 10 + k * 12, 126);
      cape.quadraticCurveTo(x + 30 + dir * 6, 118, x + 24, 104);
      cape.closePath();
      cel(ctx, cape, x, 116, 40, CAPE, { shadow: 0.2, light: 0.12, line: 1.2, texture: 0.4, seed: x });
      // velvet folds falling from the collar
      ctx.save();
      ctx.clip(cape);
      for (let k = -2; k <= 2; k++) {
        ctx.strokeStyle = CAPE.dark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + k * 9, 110);
        ctx.quadraticCurveTo(x + k * 11 + dir * 2, 120, x + k * 12 + dir * 3, 130);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,140,150,0.5)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x + k * 9 - 2, 110);
        ctx.quadraticCurveTo(x + k * 11 + dir * 2 - 2.4, 120, x + k * 12 + dir * 3 - 2.6, 129);
        ctx.stroke();
      }
      ctx.restore();
      const collar = new Path2D();
      collar.ellipse(x, 112, 24, 6, 0, 0, Math.PI * 2);
      cel(ctx, collar, x, 112, 14, ERMINE, { shadow: 0.24, light: 0.2, line: 1, texture: 0.5, seed: x + 1 });
      ctx.fillStyle = '#2a1a1a';
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(x + k * 9, 110.6);
        ctx.lineTo(x + k * 9 - 1.2, 113.8);
        ctx.lineTo(x + k * 9 + 1.2, 113.8);
        ctx.closePath();
        ctx.fill();
      }
    }
    cherryStems(ctx, [44, 70], [106, 70], [78, 24], 4.4, 32);
    cherryBall(ctx, 44, 90, 34, face, 0.3);
    cherryBall(ctx, 106, 90, 34, face, 0.5);
    // the capes' ermine hems peeking out under each twin
    for (const x of [44, 106]) {
      const hem = new Path2D();
      hem.moveTo(x - 30, 121);
      hem.quadraticCurveTo(x, 128, x + 30, 121);
      hem.lineTo(x + 31, 127);
      for (let k = 6; k >= 0; k--) hem.quadraticCurveTo(x - 31 + k * 10 + 5, 133, x - 31 + k * 10, 128);
      hem.closePath();
      cel(ctx, hem, x, 126, 20, ERMINE, { shadow: 0.24, light: 0.2, line: 1, texture: 0.5, seed: x + 2 });
      ctx.fillStyle = '#2a1a1a';
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(x + k * 11, 125.6);
        ctx.lineTo(x + k * 11 - 1.2, 128.8);
        ctx.lineTo(x + k * 11 + 1.2, 128.8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }, FINISH.boss, BPX);
}

/** Banana boss. Canvas 120 x 168, feet line at y = 160. */
export function paintBananaBoss(face: FruitFace): HTMLCanvasElement {
  return sprite(120, 168, (ctx) => {
    const cx = 56;
    const top = 12;
    const h = 112;
    const w = 92;
    const path = () => bananaPath(ctx, cx, top, h, w);
    ellipse(ctx, cx + 4, top + h + 2, 40, 6);
    ctx.fillStyle = 'rgba(30,10,30,0.2)';
    ctx.fill();
    celFill(ctx, path, BANANA.base, '#c98507', '#5a3a0c', 2.2, w * 0.14);
    clipped(ctx, path, () => {
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.3, top);
      ctx.bezierCurveTo(cx + w * 0.75, top + h * 0.3, cx + w * 0.6, top + h * 0.8, cx + w * 0.1, top + h + 4);
      ctx.lineWidth = 7;
      ctx.strokeStyle = BANANA.light;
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
    // stem: a cut, woody end with a lit top face
    const stem = new Path2D();
    stem.moveTo(cx - 8, top + 6);
    stem.quadraticCurveTo(cx - 8.4, top - 9, cx + 3, top - 12);
    stem.lineTo(cx + 8, top - 10);
    stem.lineTo(cx + 7, top + 2);
    stem.closePath();
    cel(ctx, stem, cx, top - 3, 14, { light: '#b8a060', mid: '#7a6a2e', dark: '#4a3a1a', ink: '#2a1e0a' }, { shadow: 0.3, light: 0.2, line: 1.4, texture: 0.4 });
    ctx.fillStyle = '#d8c48a';
    ctx.beginPath();
    ctx.ellipse(cx + 5.6, top - 11, 2.6, 1.3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    glint(ctx, cx + 15, top + 32, 3.4, 12, 0.15, 'rgba(255,255,236,0.55)');
    paintFace(ctx, { cx: cx + 2, cy: top + 50, scale: 2.4, face, look: 0, mouth: 'grr', ink: '#3a2008', mouthColor: '#6a2a12' });
    // the tracked tractor it rides, as on the bosses sheet: a yellow chassis with a dark grille, an
    // exhaust stack at the back, and treads over road wheels
    const chassis = new Path2D();
    chassis.moveTo(8, 140);
    chassis.lineTo(12, 116);
    chassis.quadraticCurveTo(14, 108, 24, 108);
    chassis.lineTo(98, 108);
    chassis.quadraticCurveTo(110, 108, 112, 118);
    chassis.lineTo(116, 140);
    chassis.closePath();
    // the chassis in three flat tones: lit top edge, body, shaded underside
    ctx.fillStyle = '#f0b81a';
    ctx.fill(chassis);
    ctx.save();
    ctx.clip(chassis);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(0, 106, 120, 8);
    ctx.fillStyle = '#b07a08';
    ctx.fillRect(0, 132, 120, 10);
    ctx.restore();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#5a3a0c';
    ctx.stroke(chassis);
    ctx.fillStyle = '#3a3430';
    ctx.fillRect(22, 118, 26, 14);
    ctx.strokeRect(22, 118, 26, 14);
    ctx.strokeStyle = '#8a8070';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(24, 121 + k * 3);
      ctx.lineTo(46, 121 + k * 3);
      ctx.stroke();
    }
    // rivets
    ctx.fillStyle = '#7a5a10';
    for (let x = 58; x < 108; x += 10) {
      ctx.beginPath();
      ctx.arc(x, 114, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // exhaust stack with a cap
    ctx.fillStyle = '#6a6a64';
    ctx.fillRect(98, 88, 9, 22);
    ctx.fillStyle = '#a8a8a0';
    ctx.fillRect(98, 88, 3.5, 22);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#2e2e2a';
    ctx.strokeRect(98, 88, 9, 22);
    ctx.fillStyle = '#2a2a28';
    ctx.fillRect(96, 85, 13, 5);
    ctx.strokeRect(96, 85, 13, 5);
    // the treads: a rounded dark belt with lugs, over grey road wheels
    const tread = new Path2D();
    tread.roundRect(4, 138, 112, 24, 12);
    ctx.fillStyle = '#2e2c2a';
    ctx.fill(tread);
    ctx.lineWidth = 2.4;
    ctx.stroke(tread);
    ctx.strokeStyle = '#55504a';
    ctx.lineWidth = 2;
    for (let x = 10; x < 114; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, 139);
      ctx.lineTo(x, 142);
      ctx.moveTo(x, 158);
      ctx.lineTo(x, 161);
      ctx.stroke();
    }
    for (const x of [18, 39, 60, 81, 102]) {
      const rr = x === 18 || x === 102 ? 8 : 7;
      const wheel = new Path2D();
      wheel.arc(x, 150, rr, 0, Math.PI * 2);
      cel(ctx, wheel, x, 150, rr * 2, { light: '#c8c4b8', mid: '#8a867c', dark: '#55524a', ink: '#1e1c1a' }, { shadow: 0.24, light: 0.18, line: 1.2, texture: 0 });
      ctx.fillStyle = '#4a4640';
      ctx.beginPath();
      ctx.arc(x, 150, rr * 0.4, 0, Math.PI * 2);
      ctx.fill();
      // hub bolts
      ctx.fillStyle = '#b8b4a8';
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * rr * 0.62, 150 + Math.sin(a) * rr * 0.62, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // dust and wear: a few scuffs on the chassis paint
    ctx.strokeStyle = 'rgba(120,80,20,0.4)';
    ctx.lineWidth = 0.8;
    for (const [x, y] of [[62, 124], [80, 130], [100, 122]] as const) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 4, y + 1.2);
      ctx.stroke();
    }
  }, FINISH.boss, BPX);
}

/** Boxing glove for the Banana Boss. Canvas 30 x 28. */
export function paintGlove(): HTMLCanvasElement {
  const LEATHER: Tones = { light: '#ff6a5a', mid: '#e0262b', dark: '#9a121c', ink: '#4a0610' };
  return sprite(30, 28, (ctx) => {
    const g = new Path2D();
    g.moveTo(6, 22);
    g.bezierCurveTo(1, 18, 1, 6, 10, 3.5);
    g.bezierCurveTo(20, 1, 28, 6, 27.5, 14);
    g.bezierCurveTo(27, 22, 20, 25, 12, 24);
    g.closePath();
    cel(ctx, g, 14, 13, 24, LEATHER, { shadow: 0.2, light: 0.16, line: 1, texture: 0.25 });
    // the padded knuckle seam
    ctx.strokeStyle = LEATHER.dark;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(12, 4.6);
    ctx.bezierCurveTo(16, 9, 16.6, 15, 14, 22.6);
    ctx.stroke();
    const thumb = ellipsePath(8, 14, 4.5, 6, 0.3);
    cel(ctx, thumb, 8, 14, 10, LEATHER, { shadow: 0.26, light: 0.2, line: 0.9, texture: 0 });
    const cuff = new Path2D();
    cuff.roundRect(3, 20, 13, 6.5, 2);
    cel(ctx, cuff, 9.5, 23, 8, { light: '#ffffff', mid: '#fff4e6', dark: '#d8c8c0', ink: '#4a2a2a' }, { shadow: 0.3, light: 0.2, line: 0.9, texture: 0 });
    // the cuff's lacing
    ctx.strokeStyle = '#c8a898';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let x = 5.5; x < 15; x += 2.4) {
      ctx.moveTo(x, 21.6);
      ctx.lineTo(x + 1.2, 24.8);
    }
    ctx.stroke();
    glint(ctx, 16, 7.6, 4, 1.8, -0.3, 'rgba(255,240,230,0.85)');
  }, FINISH.pickup);
}

/** Big boss fist (strawberry and cherry bosses). Canvas 24 x 24. */
export function paintBigFist(color: string, dark: string): HTMLCanvasElement {
  const T: Tones = { light: mix(color, '#fff0e0', 0.35), mid: color, dark, ink: mix(dark, '#140410', 0.5) };
  return sprite(24, 24, (ctx) => {
    const fist = ellipsePath(12, 12, 9.5, 9);
    cel(ctx, fist, 12, 12, 19, T, { shadow: 0.22, light: 0.16, line: 1, texture: 0.2 });
    // knuckles: lit bumps along the top, with creases between the fingers
    for (let i = 0; i < 4; i++) {
      const x = 7.6 + i * 3.4;
      ctx.fillStyle = T.light;
      ctx.beginPath();
      ctx.ellipse(x, 5.8, 1.5, 0.9, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      if (i < 3) {
        ctx.strokeStyle = T.ink;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x + 1.7, 5.2);
        ctx.quadraticCurveTo(x + 1.4, 8, x + 1.8, 10.4);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    const thumb = ellipsePath(6, 13, 3.4, 4.4);
    cel(ctx, thumb, 6, 13, 8, T, { shadow: 0.26, light: 0.2, line: 0.9, texture: 0 });
    glint(ctx, 9.6, 8.6, 2.4, 1.1, -0.4, 'rgba(255,255,255,0.6)');
  }, FINISH.pickup);
}

export function paintStars(): HTMLCanvasElement {
  // dizzy stars ring: chubby cel stars with a warm amber ink
  const STAR: Tones = { light: '#fff6b8', mid: '#ffd84a', dark: '#e09a1a', ink: '#7a4a0a' };
  return sprite(60, 20, (ctx) => {
    for (let i = 0; i < 3; i++) {
      const x = 10 + i * 20;
      // a soft-cornered star
      const p = new Path2D();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? 6.5 : 3.2;
        const a = -Math.PI / 2 + (k * Math.PI) / 5 + i * 0.3;
        if (k === 0) p.moveTo(x + Math.cos(a) * r, 10 + Math.sin(a) * r);
        else p.lineTo(x + Math.cos(a) * r, 10 + Math.sin(a) * r);
      }
      p.closePath();
      cel(ctx, p, x, 10, 13, STAR, { shadow: 0.24, light: 0.2, line: 0.9, texture: 0 });
      glint(ctx, x - 1.6, 7.6, 1.4, 0.8, -0.5, 'rgba(255,255,255,0.9)');
    }
  }, FINISH.pickup);
}

// ------------------------------------------------------------------ grapes

const GRAPE = { light: '#e2c4ff', base: '#9a5ae0', dark: '#3e1470' };

function grapeBall(ctx: Ctx, x: number, y: number, r: number, k = 1): void {
  // flat cel tones: shade, body toward the light, a lit cap, a crisp glint; thin violet ink
  ellipse(ctx, x, y, r, r);
  ctx.save();
  ctx.fillStyle = GRAPE.dark;
  ctx.fill();
  ctx.clip();
  ellipse(ctx, x - r * 0.14, y - r * 0.16, r * 0.9, r * 0.88);
  ctx.fillStyle = GRAPE.base;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.46, r * 0.36, -0.5);
  ctx.fillStyle = GRAPE.light;
  ctx.fill();
  ctx.restore();
  // the dusty bloom of a fresh grape: a pale haze over the shoulder, and a reflected light below
  ctx.save();
  ellipse(ctx, x, y, r, r);
  ctx.clip();
  ctx.fillStyle = 'rgba(214,200,240,0.22)';
  ellipse(ctx, x - r * 0.1, y - r * 0.25, r * 0.85, r * 0.6, -0.4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,120,255,0.5)';
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  ctx.arc(x - r * 0.06, y - r * 0.06, r * 0.98, Math.PI * 0.1, Math.PI * 0.6);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x, y, r, r);
  ctx.lineWidth = 0.8 * k;
  ctx.strokeStyle = '#2a1440';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ellipse(ctx, x - r * 0.42, y - r * 0.44, r * 0.2, r * 0.12, -0.6);
  ctx.fill();
}

function grapeTop(ctx: Ctx, x: number, y: number, k: number): void {
  // curly vine stem and a broad, veined vine leaf
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 6 * k);
  ctx.quadraticCurveTo(x - 2 * k, y - 4 * k, x + 5 * k, y - 8 * k);
  ctx.lineWidth = 3.4 * k;
  ctx.strokeStyle = '#3a2410';
  ctx.stroke();
  ctx.lineWidth = 2 * k;
  ctx.strokeStyle = '#7a5a2e';
  ctx.stroke();
  ctx.lineWidth = 0.6 * k;
  ctx.strokeStyle = '#b8945a';
  ctx.beginPath();
  ctx.moveTo(x - 0.6 * k, y + 4 * k);
  ctx.quadraticCurveTo(x - 2.4 * k, y - 3.6 * k, x + 4 * k, y - 7.6 * k);
  ctx.stroke();
  ctx.save();
  ctx.translate(x + 2 * k, y - 2 * k);
  ctx.rotate(-0.5);
  const leaf = new Path2D();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(3 * k, -8 * k, 8 * k, -11 * k, 11 * k, -8 * k);
  leaf.quadraticCurveTo(13 * k, -10 * k, 16 * k, -7 * k);
  leaf.quadraticCurveTo(19 * k, -5 * k, 18 * k, -2 * k);
  leaf.quadraticCurveTo(16 * k, 1 * k, 13 * k, 0.6 * k);
  leaf.bezierCurveTo(10 * k, 4 * k, 5 * k, 4 * k, 0, 0);
  leaf.closePath();
  cel(ctx, leaf, 9 * k, -3 * k, 16 * k, { light: '#9ae880', mid: '#3ea048', dark: '#1e6a3a', ink: '#123a24' }, { shadow: 0.22, light: 0.22, line: 0.8 * k, texture: 0 });
  ctx.strokeStyle = '#1e6a3a';
  ctx.lineWidth = 0.5 * k;
  ctx.beginPath();
  ctx.moveTo(1 * k, 0);
  ctx.quadraticCurveTo(9 * k, -3 * k, 17 * k, -3 * k);
  for (const t of [5, 9, 13]) {
    ctx.moveTo(t * k, -2 * k + (t - 5) * -0.08 * k);
    ctx.lineTo(t * k + 2.4 * k, -6 * k);
    ctx.moveTo(t * k, -2 * k + (t - 5) * -0.08 * k);
    ctx.lineTo(t * k + 2 * k, 1.4 * k);
  }
  ctx.stroke();
  ctx.restore();
  // a curl of tendril, tapering
  ctx.beginPath();
  ctx.arc(x - 7 * k, y - 4 * k, 3.4 * k, 0.3, Math.PI * 1.7);
  ctx.lineWidth = 1.1 * k;
  ctx.strokeStyle = '#2f8a3a';
  ctx.stroke();
}

/** Grape Grumbler. Canvas 54 x 58, feet line at y = 54: a bunch of grapes, the face on the big front one. */
export function paintGrape(face: FruitFace): HTMLCanvasElement {
  return sprite(54, 58, (ctx) => {
    grapeTop(ctx, 27, 9, 1);
    // a tight bunch of small grapes, broad at the shoulders and tapering down, as on the enemies
    // sheet; the face sits across the whole bunch
    const rows: [number, number][] = [
      [15, 5],
      [23, 6],
      [31, 5],
      [39, 4],
      [46.5, 3],
    ];
    for (const [y, n] of rows)
      for (let i = 0; i < n; i++) grapeBall(ctx, 27 + (i - (n - 1) / 2) * (n > 5 ? 7.9 : 9), y, 6);
    // shade the lower half so the face area reads as one round mass
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const sh = ctx.createLinearGradient(0, 10, 0, 54);
    sh.addColorStop(0, 'rgba(255,255,255,0.08)');
    sh.addColorStop(1, 'rgba(40,10,60,0.3)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 10, 54, 48);
    ctx.restore();
    paintFace(ctx, { cx: 27, cy: 30, scale: 1.0, face, look: 0.6, mouth: 'grr', ink: '#22103a', mouthColor: '#3a0a3a' });
  }, FINISH.creature);
}

/** Grapezilla. Canvas 176 x 178, feet line at y = 164. */
export function paintGrapeBoss(face: FruitFace): HTMLCanvasElement {
  // Grapezilla, after the Grapezilla fight mockup (art bible, 2026-12-13): a purple, scaly dinosaur
  // head with a crest of grape leaves, on a green body with pale plated belly, a heavy cluster of
  // grapes growing over its back, vines twining round it, stout clawed legs and a spiked tail.
  // Painted in flat cel tones with a thin violet ink line: no gradients, no black outlines.
  const INK = '#2a1440';
  const HEAD: Tones = { light: '#c49af0', mid: '#8a50c8', dark: '#4a2280', ink: INK };
  const BODY: Tones = { light: '#b8dc78', mid: '#6ea448', dark: '#36602e', ink: '#1e3a1e' };
  const BELLY: Tones = { light: '#f0f6c8', mid: '#d0e49a', dark: '#94ac68', ink: '#4a5a2e' };
  const LEAF: Tones = { light: '#c8ec84', mid: '#6aa83e', dark: '#2e5e26', ink: '#1a3a18' };
  const GR: Tones = { light: '#d8b4ff', mid: '#8a4ad0', dark: '#46187e', ink: INK };
  const P = (pts: number[][]): Path2D => {
    const p = new Path2D();
    p.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) {
      if (q.length === 4) p.quadraticCurveTo(q[0], q[1], q[2], q[3]);
      else p.lineTo(q[0], q[1]);
    }
    p.closePath();
    return p;
  };
  const E = (x: number, y: number, rx: number, ry: number, rot = 0): Path2D => {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    return p;
  };
  return sprite(176, 178, (ctx) => {
    const form = (p: Path2D, t: Tones, cx: number, cy: number, size: number, line = 1.4) =>
      cel(ctx, p, cx, cy, size, t, { shadow: 0.24, light: 0.1, line, texture: 0.5 });
    const grape = (x: number, y: number, r: number) => {
      form(E(x, y, r, r), GR, x, y, r * 2, 1.1);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.4, y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
      ctx.fill();
    };
    const leaf = (x: number, y: number, len: number, ang: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      const p = P([[0, 0], [len * 0.2, -len * 0.42, len * 0.62, -len * 0.3], [len * 0.84, -len * 0.4, len, -len * 0.06], [len * 0.82, len * 0.2, len * 0.6, len * 0.22], [len * 0.24, len * 0.36, 0, 0]]);
      form(p, LEAF, len * 0.5, 0, len, 1.1);
      ctx.strokeStyle = 'rgba(30,60,24,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(len * 0.5, -len * 0.08, len * 0.92, -len * 0.04);
      ctx.stroke();
      ctx.restore();
    };
    // (drawn at 90% about the feet, so the leaf crest on the crown has room above it)
    ctx.translate(92, 166);
    ctx.scale(0.9, 0.9);
    ctx.translate(-92, -166);
    ellipse(ctx, 92, 170, 70, 7);
    ctx.fillStyle = 'rgba(30,10,40,0.25)';
    ctx.fill();
    // tail sweeping out behind, with a row of purple spines
    form(P([[118, 116], [152, 120, 168, 152], [170, 162, 158, 158], [144, 146, 116, 148]]), BODY, 142, 136, 50);
    for (const [x, y] of [[138, 121], [151, 130], [161, 143]]) form(P([[x - 6, y + 3], [x + 1, y - 9], [x + 6, y + 4]]), HEAD, x, y, 12, 1);
    // back leg, body, front leg
    form(E(114, 140, 18, 21), BODY, 114, 140, 40);
    form(P([[92, 168], [92, 154, 106, 154], [124, 154], [130, 162, 128, 168]]), BODY, 110, 162, 34, 1.2);
    // the body: an upright green trunk
    const body = E(92, 104, 44, 50);
    form(body, BODY, 92, 104, 96);
    // pale belly plates, segmented like a turtle's underside
    const belly = P([[58, 64], [82, 58, 90, 70], [96, 110, 86, 150], [70, 156, 58, 146], [48, 110, 58, 64]]);
    ctx.save();
    ctx.clip(body);
    form(belly, BELLY, 72, 106, 60, 1.1);
    ctx.strokeStyle = 'rgba(74,90,46,0.6)';
    ctx.lineWidth = 1.3;
    for (let k = 1; k < 6; k++) {
      ctx.beginPath();
      ctx.moveTo(50, 62 + k * 15);
      ctx.quadraticCurveTo(72, 68 + k * 15, 94, 62 + k * 15);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(72, 62);
    ctx.lineTo(72, 150);
    ctx.stroke();
    // scale dots on the flank
    ctx.fillStyle = 'rgba(30,58,30,0.35)';
    for (let k = 0; k < 18; k++) {
      ctx.beginPath();
      ctx.ellipse(100 + (k % 4) * 8 + (k % 2) * 3, 74 + Math.floor(k / 4) * 13, 3, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // front leg with claws
    form(E(72, 142, 17, 20), BODY, 72, 142, 38);
    form(P([[48, 168], [48, 154, 64, 154], [82, 154], [86, 162, 84, 168]]), BODY, 66, 162, 34, 1.2);
    for (const cx of [50, 57, 64]) form(P([[cx, 168], [cx - 5, 165], [cx, 161]]), BELLY, cx - 2, 165, 6, 0.8);
    // the grape cluster growing over its back and shoulders
    for (const [x, y, r] of [[118, 58, 14], [132, 76, 14], [104, 46, 13], [138, 98, 13], [120, 86, 14], [128, 114, 12], [106, 70, 12], [112, 102, 11], [92, 46, 11], [144, 118, 10]]) grape(x, y, r);
    // vines twining over the grapes and round the body, with leaves
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3e6a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(98, 36);
    ctx.bezierCurveTo(140, 40, 150, 80, 128, 96);
    ctx.bezierCurveTo(110, 110, 120, 130, 140, 128);
    ctx.moveTo(60, 96);
    ctx.bezierCurveTo(80, 120, 110, 100, 118, 130);
    ctx.stroke();
    ctx.strokeStyle = '#8ac25a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
    leaf(140, 78, 18, 0.4);
    leaf(122, 128, 16, 0.9);
    // the little arm reaching forward, clawed
    form(P([[62, 90], [44, 94, 38, 110], [44, 118, 52, 110], [58, 104, 70, 104]]), BODY, 54, 102, 30, 1.2);
    for (const [cx, cy] of [[38, 111], [43, 116]]) form(P([[cx, cy], [cx - 5, cy + 4], [cx + 2, cy + 2]]), BELLY, cx, cy, 6, 0.8);
    // a thick neck rising from the shoulders, so the head is carried, not set on the body
    form(E(94, 56, 15, 24, 0.35), HEAD, 94, 56, 44, 1.3);
    // the head: a domed, scaly skull over a long snout jutting left, and a heavy jaw
    const open = face === 'angry' || face === 'shout' || face === 'hurt';
    const jaw = open ? 14 : 2;
    form(P([[18, 48 + jaw * 0.2], [14, 58 + jaw, 30, 60 + jaw], [70, 60 + jaw * 0.5], [90, 58, 96, 44], [60, 50]]), HEAD, 50, 54, 70, 1.3);
    const head = P([[100, 40], [98, 6, 66, 6], [42, 6, 30, 20], [12, 24, 6, 38], [6, 48, 18, 48], [60, 50], [92, 54, 100, 40]]);
    form(head, HEAD, 56, 28, 90, 1.4);
    // scales: a few soft scallops on the crown and ridge, not a tiled roof
    ctx.save();
    ctx.clip(head);
    ctx.strokeStyle = 'rgba(42,20,64,0.28)';
    ctx.lineWidth = 1;
    for (const [sx, sy] of [[70, 14], [80, 18], [88, 26], [62, 20], [74, 26], [84, 34], [36, 24], [28, 30]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 4, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
    ctx.restore();
    // the crest: big grape leaves sprouting from the crown, as in the mockup
    leaf(64, 10, 24, -1.9);
    leaf(76, 8, 28, -1.3);
    leaf(88, 14, 26, -0.75);
    leaf(97, 26, 22, -0.2);
    if (open) {
      form(P([[18, 48], [62, 50], [66, 56 + jaw * 0.5], [26, 58 + jaw * 0.8]]), { light: '#7a2040', mid: '#5a1030', dark: '#3a0a24', ink: INK }, 40, 54, 40, 1);
      ctx.fillStyle = '#e0607a';
      ctx.beginPath();
      ctx.ellipse(38, 56 + jaw * 0.6, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      const TOOTH: Tones = { light: '#ffffff', mid: '#fbf2e0', dark: '#d8c8a8', ink: '#5a4a3a' };
      for (let k = 0; k < 6; k++) {
        const tx = 22 + k * 7;
        form(P([[tx, 48.5], [tx + 3, 55], [tx + 6, 49]]), TOOTH, tx + 3, 51, 6, 0.7);
        form(P([[tx + 2, 58 + jaw * 0.7], [tx + 5, 52 + jaw * 0.7], [tx + 8, 58 + jaw * 0.6]]), TOOTH, tx + 5, 56 + jaw * 0.7, 6, 0.7);
      }
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(18, 48);
      ctx.quadraticCurveTo(44, face === 'happy' ? 58 : 52, 66, 50);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(14, 34, 2.6, 1.6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // the eye sits forward on the skull, under a heavy brow
    const ex = 52;
    const ey = 24;
    if (face === 'dizzy') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let t = 0; t < 14; t += 0.3) ctx.lineTo(ex + Math.cos(t) * t * 0.55, ey + Math.sin(t) * t * 0.55);
      ctx.stroke();
    } else if (face === 'happy' || face === 'blink') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      form(E(ex, ey, 8, 7), { light: '#fffbe0', mid: '#fff0b0', dark: '#d8c070', ink: INK }, ex, ey, 14, 1.3);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(ex - 2, ey + 1, 3.4, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 3, ey - 1, 1.2, 0, Math.PI * 2);
      ctx.fill();
      form(P([[ex - 12, ey - 10], [ex + 10, ey - 4], [ex + 10, ey - 9], [ex - 10, ey - 14]]), { ...HEAD, mid: HEAD.dark, light: HEAD.mid }, ex, ey - 9, 22, 1.1);
    }
  }, FINISH.boss, BPX);
}

/** A loose grape shaken off Grapezilla. Canvas 30 x 30. */
export function paintGrapeShot(): HTMLCanvasElement {
  return sprite(30, 30, (ctx) => {
    grapeBall(ctx, 15, 15, 12.5, 1.3);
    // tiny cross eyes: a grape dizzy from the fall
    for (const ex of [11, 19]) {
      taperStroke(ctx, [[ex - 2, 13], [ex, 15], [ex + 2, 17]], 1.5, '#22103a');
      taperStroke(ctx, [[ex + 2, 13], [ex, 15], [ex - 2, 17]], 1.5, '#22103a');
    }
  }, FINISH.pickup);
}

// ------------------------------------------------------------------ pea pod

const POD = { light: '#b8e86a', base: '#6ab83a', dark: '#2f6a22', pea: '#8ad04a', peaDark: '#3f8a2a' };

/**
 * Pea Pod enemy (Berry Island): a plump pod lying in the grass, its shell parting along the top
 * where the pea inside peeks out with a face. 'shout' is the shell open wide, spitting. Canvas
 * 60 x 44, base at y = 42, facing right (the snout end).
 */
export function paintPod(face: FruitFace): HTMLCanvasElement {
  const SHELL: Tones = { light: '#c4ec7a', mid: '#6ab83a', dark: '#2f6a2a', ink: '#173a14' };
  const SHELL_IN: Tones = { light: '#e4f8b0', mid: '#a8d870', dark: '#5a9a40', ink: '#173a14' };
  const PEA: Tones = { light: '#d8ff9a', mid: '#8ad04a', dark: '#3f8a2a', ink: '#1e4a14' };
  return sprite(60, 44, (ctx) => {
    const open = face === 'shout' ? 1 : face === 'squash' ? -0.4 : 0.35;
    // the lower shell, with its pale inside showing along the lip
    const lower = new Path2D();
    lower.moveTo(3, 26);
    lower.bezierCurveTo(8, 44, 46, 46, 58, 24);
    lower.bezierCurveTo(46, 30, 14, 31, 3, 26);
    lower.closePath();
    cel(ctx, lower, 30, 34, 30, SHELL, { shadow: 0.18, light: 0.06, line: 1, texture: 0.4, seed: 3 });
    ctx.save();
    ctx.clip(lower);
    ctx.fillStyle = SHELL_IN.mid;
    ctx.beginPath();
    ctx.moveTo(3, 26);
    ctx.bezierCurveTo(14, 31, 46, 30, 58, 24);
    ctx.bezierCurveTo(46, 33, 14, 34, 3, 26);
    ctx.closePath();
    ctx.fill();
    // veins running along the shell
    ctx.strokeStyle = SHELL.dark;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 0.5;
    for (const k of [0.45, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(6, 27 + k * 10);
      ctx.bezierCurveTo(16, 33 + k * 8, 42, 34 + k * 6, 55, 26 + k * 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // the pea inside, with its face, rising as the shell opens
    const py = 24 - open * 6;
    const pea = new Path2D();
    pea.arc(30, py, 11.5, 0, Math.PI * 2);
    cel(ctx, pea, 30, py, 23, PEA, { shadow: 0.18, light: 0.12, line: 0.9, texture: 0.25, seed: 5 });
    glint(ctx, 25.4, py - 6, 2.2, 1.1, -0.6, 'rgba(255,255,240,0.85)');
    paintFace(ctx, { cx: 31.5, cy: py + 1, scale: 0.78, face: face === 'shout' ? 'shout' : face, look: 0.9, ink: '#16300e', mouthColor: '#3a1a10' });
    // two sleeping peas beside it
    for (const x of [15, 45]) {
      const p = new Path2D();
      p.arc(x, 27 - open * 2, 6.5, 0, Math.PI * 2);
      cel(ctx, p, x, 27 - open * 2, 13, PEA, { shadow: 0.24, light: 0.15, line: 0.8, texture: 0 });
      glint(ctx, x - 2.4, 24 - open * 2, 1.2, 0.6, -0.6, 'rgba(255,255,240,0.75)');
    }
    // the upper shell, tipped back by how far the pod is open
    ctx.save();
    ctx.translate(3, 26);
    ctx.rotate(-0.12 - open * 0.32);
    const upper = new Path2D();
    upper.moveTo(0, 0);
    upper.bezierCurveTo(10, -16, 44, -18, 56, -3);
    upper.bezierCurveTo(42, -6, 14, -5, 0, 0);
    upper.closePath();
    cel(ctx, upper, 28, -8, 26, SHELL, { shadow: 0.12, light: 0.14, line: 1, texture: 0.4, seed: 7 });
    // the shell's seam ridge, lit along its crest
    ctx.strokeStyle = SHELL.light;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.bezierCurveTo(16, -13, 40, -14, 52, -4);
    ctx.stroke();
    ctx.restore();
    // a curly tendril at the stem end, and the stem cap
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 24);
    ctx.bezierCurveTo(-2, 14, 10, 8, 8, 14);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = SHELL.ink;
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = SHELL.mid;
    ctx.stroke();
    const cap = new Path2D();
    cap.ellipse(4.4, 25.6, 3.2, 2.4, -0.4, 0, Math.PI * 2);
    cel(ctx, cap, 4.4, 25.6, 6, { light: '#a8c860', mid: '#5a8a2e', dark: '#2e5a1e', ink: '#173a14' }, { shadow: 0.3, light: 0.2, line: 0.7, texture: 0 });
    // the shell's sheen
    glint(ctx, 40, 37, 8, 1.6, -0.15, 'rgba(240,255,220,0.35)');
  }, FINISH.creature);
}

/** The pea a pod spits. Canvas 20 x 20. */
export function paintPea(): HTMLCanvasElement {
  return sprite(20, 20, (ctx) => {
    const p = new Path2D();
    p.arc(10, 10, 7.5, 0, Math.PI * 2);
    cel(ctx, p, 10, 10, 15, { light: '#e0ffa8', mid: POD.pea, dark: POD.peaDark, ink: '#1e4a14' }, { shadow: 0.22, light: 0.16, line: 0.9, texture: 0 });
    glint(ctx, 7.4, 7, 1.8, 1, -0.6, 'rgba(255,255,240,0.9)');
  }, FINISH.pickup);
}

/**
 * Strawberry Zoomer, 52 x 50: a Strawbite gone volcanic. The berry runs hotter (ember orange in
 * the lit side, magma at the tip), its seeds glow like coals, and a little heat haze rims it.
 */
export function paintZoomer(face: FruitFace): HTMLCanvasElement {
  return sprite(52, 50, (ctx) => {
    const cx = 26;
    const top = 5;
    berryBody(ctx, cx, top - 1, 39, 45, 1, 11);
    // heat: an orange wash rising from the tip, and a white-hot glint low down
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(0, top + 45, 0, top);
    g.addColorStop(0, 'rgba(255,190,60,0.7)');
    g.addColorStop(0.35, 'rgba(255,110,30,0.32)');
    g.addColorStop(0.75, 'rgba(200,30,20,0.12)');
    g.addColorStop(1, 'rgba(120,0,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 52, 50);
    ctx.fillStyle = 'rgba(255,240,170,0.6)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, top + 39, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    berryFace(ctx, cx, top + 17, 1, face);
  }, { ...FINISH.creature, rimColor: '#ffd890' });
}

/** A Zoomer's crown: a tuft of flame where a Strawbite has leaves, 36 x 22 (drawn 2x). */
export function paintFlameCrown(): HTMLCanvasElement {
  return sprite(36, 22, (ctx) => {
    const tongue = (x: number, h: number, w: number, lean: number, c0: string, c1: string) => {
      const p = new Path2D();
      p.moveTo(x - w, 21);
      p.bezierCurveTo(x - w, 21 - h * 0.5, x + lean - w * 0.3, 21 - h * 0.8, x + lean, 21 - h);
      p.bezierCurveTo(x + lean + w * 0.3, 21 - h * 0.7, x + w, 21 - h * 0.4, x + w, 21);
      p.closePath();
      const g = ctx.createLinearGradient(0, 21, 0, 21 - h);
      g.addColorStop(0, c0);
      g.addColorStop(1, c1);
      ctx.fillStyle = g;
      ctx.fill(p);
    };
    tongue(11, 15, 6, -4, '#ff5a1a', '#ffb02a');
    tongue(25, 14, 6, 4, '#ff5a1a', '#ffb02a');
    tongue(18, 21, 8, 1, '#ff3a10', '#ffd04a');
    tongue(18, 13, 4.5, 0, '#ffd04a', '#fff6c8');
    // a white-hot heart and a few sparks
    tongue(18, 8, 2.4, 0, '#fff2b0', '#ffffff');
    ctx.fillStyle = '#ffe9a0';
    for (const [x, y, r] of [[8, 4, 0.9], [29, 6, 0.7], [22, 1.6, 0.6]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { ink: 0, rim: 0, shade: 0, bounce: 0, grain: 0.03 });
}
