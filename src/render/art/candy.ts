// Cotton Candy Caverns characters: LolliHoppers, Cotton Candy Clouds and Sir Floofalot, plus the
// sticky sugar orbs. Soft shapes, glowing pastel light and the shared fruit faces.
import { ellipse, fillOutline, gloss, linear, mix, paintWorld, radial, type Ctx } from '../paint';
import { paintFace, type FruitFace } from './fruits';

/** A soft round puff of candy floss: overlapping lit blobs with a bright rim. */
function flossPuff(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, light: string, base: string, dark: string, seed: number): void {
  const blobs: [number, number, number][] = [];
  let a = seed * 1.7;
  for (let i = 0; i < 9; i++) {
    a += 2.39996;
    const d = 0.25 + ((i * 37 + seed * 13) % 10) / 16;
    blobs.push([cx + Math.cos(a) * rx * 0.55 * d, cy + Math.sin(a) * ry * 0.5 * d, Math.min(rx, ry) * (0.48 + ((i * 7) % 5) / 18)]);
  }
  blobs.sort((p, q) => q[1] - p[1]);
  for (const [x, y, r] of blobs) {
    ellipse(ctx, x, y, r, r * 0.92);
    ctx.fillStyle = radial(ctx, x - r * 0.35, y - r * 0.45, r * 0.1, r * 1.15, [[0, light], [0.55, base], [1, dark]]);
    ctx.fill();
  }
  // a soft silhouette line so it reads against the cave
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
  g.addColorStop(0, 'rgba(255,255,255,0.25)');
  g.addColorStop(1, 'rgba(60,20,80,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - rx * 1.2, cy - ry * 1.2, rx * 2.4, ry * 2.4);
  ctx.restore();
}

/** LolliHopper. Canvas 46 x 68, feet line at y = 66: a swirl lollipop on a springy stick. */
export function paintLolli(face: FruitFace): HTMLCanvasElement {
  return paintWorld(46, 68, (ctx) => {
    // the stick ends in a little coil spring
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f4ecf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(23, 40);
    ctx.lineTo(23, 54);
    ctx.stroke();
    ctx.strokeStyle = '#b0a8c8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const y = 54 + (i / 24) * 12;
      const x = 23 + Math.sin(i * 1.05) * 5;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    // the candy disc with a pastel swirl
    const cx = 23;
    const cy = 22;
    const r = 19;
    ellipse(ctx, cx, cy, r, r);
    fillOutline(ctx, radial(ctx, cx - 6, cy - 7, 2, r * 1.2, [[0, '#ffffff'], [0.5, '#ffd0ec'], [1, '#c86aa8']]), undefined, 1.8);
    ctx.save();
    ellipse(ctx, cx, cy, r - 1, r - 1);
    ctx.clip();
    ctx.lineWidth = 5.2;
    for (const [col, off] of [['#ff4a9a', 0], ['#4ab8f0', Math.PI * 0.66], ['#a070f0', Math.PI * 1.33]] as [string, number][]) {
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      for (let t = 0; t < 14; t += 0.2) {
        const rr = t * 1.45;
        const x = cx + Math.cos(t + off) * rr;
        const y = cy + Math.sin(t + off) * rr;
        t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    gloss(ctx, cx - 7, cy - 8, 6, 3.4, -0.6, 0.85);
    paintFace(ctx, { cx, cy: cy + 2, scale: 0.95, face, look: 0.6, mouth: 'grr' });
  });
}

/** Cotton Candy Cloud. Canvas 64 x 52: a floating puff of floss with a face. */
export function paintFloss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(64, 52, (ctx) => {
    flossPuff(ctx, 32, 27, 30, 22, '#ffffff', '#ffb8e4', '#b46ab8', 3);
    paintFace(ctx, { cx: 32, cy: 28, scale: 1, face, look: 0.5, mouth: face === 'shout' ? 'grr' : 'smirk' });
  });
}

/** Sir Floofalot. Canvas 164 x 168, feet line at y = 160: a great knight of candy floss. */
export function paintFloofBoss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(164, 168, (ctx) => {
    ellipse(ctx, 82, 160, 60, 8);
    ctx.fillStyle = 'rgba(40,10,50,0.22)';
    ctx.fill();
    // body of floss
    flossPuff(ctx, 82, 104, 74, 58, '#ffffff', '#ffb0e0', '#9a5aa8', 11);
    // a sugar-glass helmet with a visor rim and a plume of blue floss
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(40, 72);
    ctx.bezierCurveTo(40, 22, 124, 22, 124, 72);
    ctx.lineTo(118, 78);
    ctx.lineTo(46, 78);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, 26, 0, 78, [[0, '#f4f8ff'], [0.5, '#c8d8f0'], [1, '#7a88b8']]), undefined, 2.6);
    gloss(ctx, 62, 40, 12, 6, -0.4, 0.8);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(38, 74);
    ctx.lineTo(126, 74);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffd870';
    ctx.stroke();
    flossPuff(ctx, 90, 22, 26, 18, '#ffffff', '#a8e4ff', '#5a8ac8', 5);
    // the face peers out from under the helmet
    paintFace(ctx, { cx: 82, cy: 100, scale: 2.4, face, look: 0.5, mouth: 'grr' });
    // a candy-cane lance
    ctx.save();
    ctx.translate(146, 120);
    ctx.rotate(-0.5);
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#fff4f8';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -64);
    ctx.stroke();
    ctx.strokeStyle = '#ff5a8a';
    ctx.lineWidth = 7;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  });
}

/** A sticky sugar orb in flight. Canvas 30 x 30. */
export function paintStickyOrb(): HTMLCanvasElement {
  return paintWorld(30, 30, (ctx) => {
    ellipse(ctx, 15, 15, 12, 12);
    fillOutline(ctx, radial(ctx, 11, 10, 1, 16, [[0, '#ffffff'], [0.45, '#ff9ad8'], [1, '#a03a8a']]), undefined, 1.4);
    gloss(ctx, 10, 9, 4, 2.4, -0.6, 0.9);
  });
}

/** A splat of sticky sugar on the ground. Canvas 76 x 18. */
export function paintStickySplat(): HTMLCanvasElement {
  return paintWorld(76, 18, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(4, 14);
    for (let i = 0; i <= 12; i++) {
      const x = 4 + (i / 12) * 68;
      const y = 14 - Math.sin((i / 12) * Math.PI) * 9 - (i % 2) * 2;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(72, 16);
    ctx.quadraticCurveTo(38, 19, 4, 16);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, 4, 0, 16, [[0, '#ffd0ee'], [1, mix('#ff7ac0', '#6a2060', 0.3)]]), undefined, 1.2);
    for (const [x, r] of [[18, 3], [40, 4], [58, 2.6]] as [number, number][]) gloss(ctx, x, 8, r, r * 0.55, 0, 0.8);
  });
}

/** Jumping Mallo. Canvas 50 x 50, feet line at y = 48: a soft marshmallow with toasted edges. */
export function paintMallo(face: FruitFace): HTMLCanvasElement {
  return paintWorld(50, 50, (ctx) => {
    // a squat rounded cylinder: the top face and the side
    ctx.beginPath();
    ctx.moveTo(5, 14);
    ctx.lineTo(5, 40);
    ctx.quadraticCurveTo(25, 52, 45, 40);
    ctx.lineTo(45, 14);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, 10, 0, 48, [[0, '#ffffff'], [0.6, '#fbeef4'], [1, '#d8c4dc']]), undefined, 1.6);
    ellipse(ctx, 25, 14, 20, 8);
    fillOutline(ctx, radial(ctx, 20, 11, 1, 22, [[0, '#ffffff'], [0.7, '#fff4f8'], [1, '#f0c8d8']]), undefined, 1.4);
    // toasted rim
    ctx.strokeStyle = 'rgba(214,150,110,0.55)';
    ctx.lineWidth = 2.4;
    ellipse(ctx, 25, 14, 18.5, 7);
    ctx.stroke();
    gloss(ctx, 13, 24, 3, 7, 0, 0.6);
    paintFace(ctx, { cx: 25, cy: 30, scale: 0.95, face, look: 0.5, mouth: 'smirk' });
  });
}

/** A marshmallow cushion platform. Canvas (w + 16) x 40, top surface at y = 8. */
export function paintCushion(w: number): HTMLCanvasElement {
  return paintWorld(w + 16, 40, (ctx) => {
    const x0 = 8;
    // a row of puffy pillows, the middle ones slightly taller
    const n = Math.max(2, Math.round(w / 46));
    for (let i = n - 1; i >= 0; i--) {
      const cx = x0 + ((i + 0.5) / n) * w;
      const rw = w / n / 2 + 8;
      ellipse(ctx, cx, 22, rw, 15);
      fillOutline(ctx, radial(ctx, cx - rw * 0.3, 14, 1, rw * 1.3, [[0, '#ffffff'], [0.55, '#ffe4f0'], [1, '#e0a8c8']]), undefined, 1.4);
    }
    // a pink band of candy sugar along the base
    ctx.fillStyle = 'rgba(255,140,190,0.35)';
    ctx.fillRect(x0, 30, w, 4);
    for (let i = 0; i < n; i++) gloss(ctx, x0 + ((i + 0.35) / n) * w, 15, 7, 3, -0.2, 0.75);
  });
}

/** A spring trap: a candy-striped coil under a pad. Canvas 48 x 40, base at y = 38. */
export function paintSpring(compressed: boolean): HTMLCanvasElement {
  return paintWorld(48, 40, (ctx) => {
    const top = compressed ? 22 : 8;
    // base plate
    ctx.beginPath();
    ctx.roundRect(6, 33, 36, 6, 2);
    fillOutline(ctx, linear(ctx, 0, 33, 0, 39, [[0, '#c8c8e0'], [1, '#6a6a90']]), undefined, 1.2);
    // coil
    ctx.lineCap = 'round';
    const turns = 4;
    for (let i = 0; i < turns; i++) {
      const y0 = 33 - (i / turns) * (33 - top - 5);
      const y1 = 33 - ((i + 1) / turns) * (33 - top - 5);
      ctx.strokeStyle = i % 2 ? '#ffffff' : '#ff5a9a';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(12, y0);
      ctx.quadraticCurveTo(24, y0 - 4, 36, (y0 + y1) / 2);
      ctx.quadraticCurveTo(24, y1 + 2, 12, y1);
      ctx.stroke();
    }
    // pad
    ctx.beginPath();
    ctx.roundRect(4, top, 40, 7, 3);
    fillOutline(ctx, linear(ctx, 0, top, 0, top + 7, [[0, '#ffd0e8'], [1, '#e04a8a']]), undefined, 1.4);
    gloss(ctx, 14, top + 2, 6, 1.6, 0, 0.8);
  });
}
