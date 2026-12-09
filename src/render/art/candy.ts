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
    // a plain wooden stick, as on the enemies sheet
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#6a4a2a';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(23, 38);
    ctx.lineTo(23, 65);
    ctx.stroke();
    ctx.strokeStyle = '#d8b07a';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // the candy disc with a pastel swirl
    const cx = 23;
    const cy = 22;
    const r = 19;
    ellipse(ctx, cx, cy, r, r);
    fillOutline(ctx, radial(ctx, cx - 6, cy - 7, 2, r * 1.2, [[0, '#ffffff'], [0.5, '#ffe4ee'], [1, '#e8a0b8']]), '#8a3a5a', 1.8);
    ctx.save();
    ellipse(ctx, cx, cy, r - 1, r - 1);
    ctx.clip();
    ctx.lineWidth = 4.4;
    for (const [col, off] of [['#f05a8a', 0], ['#fff4f6', Math.PI * 0.66], ['#e04878', Math.PI * 1.33]] as [string, number][]) {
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
    flossPuff(ctx, 32, 27, 30, 22, '#ffffff', '#ffc8e0', '#e48ab4', 3);
    paintFace(ctx, { cx: 32, cy: 28, scale: 1, face, look: 0.5, mouth: face === 'shout' ? 'grr' : 'smirk' });
  });
}

/** Sir Floofalot. Canvas 164 x 168, feet line at y = 160: a great knight of candy floss. */
export function paintFloofBoss(face: FruitFace): HTMLCanvasElement {
  // Sir Floofalot, after the bosses sheet: a knight in pink candy plate, an open-faced helm with a
  // plume of cotton candy, and a spiral candy lance held upright at his front (art faces left)
  const PLATE = { light: '#ffe4f2', base: '#f4a6cc', dark: '#a8508a' };
  const plate = (path: Path2D, x0: number, x1: number, line = 2.4) => {
    ctx0!.fillStyle = linear(ctx0!, x0, 0, x1, 0, [
      [0, PLATE.light],
      [0.45, PLATE.base],
      [1, PLATE.dark],
    ]);
    ctx0!.fill(path);
    ctx0!.lineWidth = line;
    ctx0!.strokeStyle = '#3a1030';
    ctx0!.stroke(path);
  };
  let ctx0: Ctx | null = null;
  return paintWorld(164, 168, (ctx) => {
    ctx0 = ctx;
    ellipse(ctx, 86, 162, 56, 7);
    ctx.fillStyle = 'rgba(40,10,50,0.22)';
    ctx.fill();
    // legs: greaves and pointed sabatons
    for (const lx of [72, 104]) {
      const g = new Path2D();
      g.roundRect(lx - 11, 120, 22, 34, 6);
      plate(g, lx - 11, lx + 11);
      const kn = new Path2D();
      kn.ellipse(lx, 128, 9, 6, 0, 0, Math.PI * 2);
      plate(kn, lx - 9, lx + 9, 1.8);
      const sab = new Path2D();
      sab.moveTo(lx + 12, 162);
      sab.lineTo(lx + 12, 152);
      sab.lineTo(lx - 8, 151);
      sab.quadraticCurveTo(lx - 22, 154, lx - 24, 162);
      sab.closePath();
      plate(sab, lx - 24, lx + 12, 2);
    }
    // tassets: a skirt of overlapping plates
    for (let k = 0; k < 4; k++) {
      const t = new Path2D();
      t.roundRect(58 + k * 15, 104, 18, 22, [2, 2, 8, 8]);
      plate(t, 58 + k * 15, 76 + k * 15, 1.8);
    }
    // the breastplate, with a ridge down the middle and a gold belt
    const chest = new Path2D();
    chest.moveTo(56, 70);
    chest.quadraticCurveTo(86, 60, 116, 70);
    chest.lineTo(114, 104);
    chest.quadraticCurveTo(86, 114, 58, 104);
    chest.closePath();
    plate(chest, 56, 116, 2.6);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(78, 70);
    ctx.quadraticCurveTo(74, 88, 78, 104);
    ctx.stroke();
    ctx.fillStyle = '#f0c040';
    ctx.fillRect(58, 99, 56, 6);
    ctx.strokeStyle = '#3a1030';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(58, 99, 56, 6);
    ctx.fillStyle = '#fff0a0';
    ctx.fillRect(82, 98, 8, 8);
    // pauldrons
    for (const [px, dir] of [
      [54, -1],
      [118, 1],
    ] as [number, number][]) {
      const pd = new Path2D();
      pd.ellipse(px, 76, 15, 12, dir * 0.3, 0, Math.PI * 2);
      plate(pd, px - 15, px + 15);
      const pd2 = new Path2D();
      pd2.ellipse(px + dir * 2, 86, 12, 7, dir * 0.3, 0, Math.PI * 2);
      plate(pd2, px - 12, px + 12, 1.6);
    }
    // the helm: a rounded bascinet with an open face, cheek guards and a rivet band
    const helm = new Path2D();
    helm.moveTo(54, 70);
    helm.bezierCurveTo(50, 16, 122, 16, 118, 70);
    helm.closePath();
    plate(helm, 54, 118, 2.8);
    const opening = new Path2D();
    opening.moveTo(62, 66);
    opening.bezierCurveTo(60, 36, 104, 34, 104, 64);
    opening.quadraticCurveTo(84, 72, 62, 66);
    opening.closePath();
    ctx.fillStyle = '#ffe2d0';
    ctx.fill(opening);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3a1030';
    ctx.stroke(opening);
    ctx.save();
    ctx.clip(opening);
    paintFace(ctx, { cx: 83, cy: 54, scale: 1.55, face, look: 0.2, mouth: 'grr' });
    ctx.restore();
    // brow band with rivets over the face
    ctx.fillStyle = PLATE.dark;
    ctx.beginPath();
    ctx.moveTo(58, 40);
    ctx.quadraticCurveTo(84, 30, 112, 40);
    ctx.lineTo(112, 44);
    ctx.quadraticCurveTo(84, 34, 58, 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe4f2';
    for (const rx of [66, 84, 102]) {
      ctx.beginPath();
      ctx.arc(rx, rx === 84 ? 36 : 39, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // the plume of cotton candy on the crest
    flossPuff(ctx, 96, 18, 34, 18, '#ffffff', '#ffb0e0', '#c06aa8', 7);
    // the spiral candy lance, held upright in front
    const lx = 30;
    const lance = new Path2D();
    lance.moveTo(lx - 10, 132);
    lance.lineTo(lx, 8);
    lance.lineTo(lx + 10, 132);
    lance.closePath();
    ctx.fillStyle = '#fff4fa';
    ctx.fill(lance);
    ctx.save();
    ctx.clip(lance);
    ctx.strokeStyle = '#f06aaa';
    ctx.lineWidth = 5;
    for (let y = 0; y < 150; y += 12) {
      ctx.beginPath();
      ctx.moveTo(lx - 14, y + 10);
      ctx.lineTo(lx + 14, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3a1030';
    ctx.stroke(lance);
    // the vamplate (hand guard) and grip
    ellipse(ctx, lx, 132, 15, 5);
    fillOutline(ctx, '#f0c040', '#3a1030', 1.8);
    ctx.fillStyle = '#a8508a';
    ctx.fillRect(lx - 3, 134, 6, 22);
    ctx.strokeRect(lx - 3, 134, 6, 22);
    gloss(ctx, 70, 34, 10, 5, -0.4, 0.5);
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
    // the top: a puffy, filled cap toasted golden-brown in the middle (no rim: it is solid)
    ellipse(ctx, 25, 14, 20, 8);
    fillOutline(ctx, radial(ctx, 24, 14, 1, 21, [[0, '#c88a4a'], [0.45, '#e8bc80'], [0.8, '#fbe8cc'], [1, '#fff6ea']]), undefined, 1.4);
    ctx.fillStyle = 'rgba(150,90,40,0.35)';
    for (const [tx, ty, tr] of [[20, 13, 3], [29, 15, 2.4], [25, 11, 1.8]] as [number, number, number][]) {
      ellipse(ctx, tx, ty, tr * 1.6, tr * 0.7);
      ctx.fill();
    }
    gloss(ctx, 13, 24, 3, 7, 0, 0.6);
    paintFace(ctx, { cx: 25, cy: 30, scale: 0.95, face, look: 0.5, mouth: 'smirk' });
  });
}

/** A marshmallow cushion platform. Canvas (w + 16) x 40, top surface at y = 8: a row of soft sugared
 *  pillows pressed together, with powdery highlights, toasted patches and shade where they meet. */
export function paintCushion(w: number): HTMLCanvasElement {
  return paintWorld(w + 16, 40, (ctx) => {
    const x0 = 8;
    const n = Math.max(2, Math.round(w / 46));
    const seed = w * 7;
    let r = seed;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    // soft contact shadow beneath
    ctx.fillStyle = 'rgba(80,60,120,0.25)';
    ctx.beginPath();
    ctx.ellipse(x0 + w / 2, 36, w / 2 + 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = n - 1; i >= 0; i--) {
      const cx = x0 + ((i + 0.5) / n) * w + (rnd() - 0.5) * 4;
      const rw = w / n / 2 + 7;
      const top = 7 + rnd() * 3;
      const p = new Path2D();
      p.moveTo(cx - rw, 30);
      p.bezierCurveTo(cx - rw - 2, 16, cx - rw * 0.5, top, cx, top);
      p.bezierCurveTo(cx + rw * 0.5, top, cx + rw + 2, 16, cx + rw, 30);
      p.bezierCurveTo(cx + rw * 0.4, 35, cx - rw * 0.4, 35, cx - rw, 30);
      ctx.save();
      ctx.clip(p);
      ctx.fillStyle = radial(ctx, cx - rw * 0.35, top + 6, 1, rw * 1.6, [[0, '#ffffff'], [0.45, '#fff0f6'], [0.8, '#f2c4dc'], [1, '#c890b8']]);
      ctx.fillRect(cx - rw - 4, 0, rw * 2 + 8, 40);
      // powdered sugar: fine pale speckle over the top
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let k = 0; k < rw * 1.6; k++) {
        const px = cx - rw + rnd() * rw * 2;
        const py = top + rnd() * 12;
        ctx.fillRect(px, py, 0.9, 0.9);
      }
      // a toasted patch on some pillows
      if (rnd() < 0.5) {
        const tx = cx + (rnd() - 0.2) * rw * 0.8;
        ctx.fillStyle = radial(ctx, tx, top + 8, 0, rw * 0.5, [[0, 'rgba(214,150,96,0.55)'], [1, 'rgba(214,150,96,0)']]);
        ctx.fillRect(tx - rw, top - 4, rw * 2, 20);
      }
      // the side pressed against its neighbour falls into lilac shade
      ctx.fillStyle = linear(ctx, cx + rw * 0.3, 0, cx + rw, 0, [[0, 'rgba(150,110,180,0)'], [1, 'rgba(150,110,180,0.45)']]);
      ctx.fillRect(cx, 0, rw + 4, 40);
      ctx.restore();
      // a soft, light edge instead of an outline
      ctx.strokeStyle = 'rgba(160,110,150,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke(p);
      gloss(ctx, cx - rw * 0.35, top + 4, rw * 0.3, 2.2, -0.15, 0.7);
    }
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
