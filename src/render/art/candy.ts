// Cotton Candy Caverns characters: LolliHoppers, Cotton Candy Clouds and Sir Floofalot, plus the
// sticky sugar orbs. Soft shapes, glowing pastel light and the shared fruit faces.
import { ellipse, fillOutline, gloss, linear, mix, paintWorld, radial, type Ctx } from '../paint';
import { paintFace, type FruitFace } from './fruits';
import { blob, cel, ellipsePath, glint, type Tones } from './cel';

/** A soft round puff of candy floss: overlapping lit blobs with a bright rim. */
function flossPuff(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, light: string, base: string, dark: string, seed: number): void {
  const blobs: [number, number, number][] = [];
  let a = seed * 1.7;
  for (let i = 0; i < 9; i++) {
    a += 2.39996;
    const d = 0.25 + ((i * 37 + seed * 13) % 10) / 16;
    blobs.push([cx + Math.cos(a) * rx * 0.55 * d, cy + Math.sin(a) * ry * 0.5 * d, Math.min(rx, ry) * (0.48 + ((i * 7) % 5) / 18)]);
  }
  // one cel-painted cluster: a flat base with a cool shadow to the lower right and a lit cap to
  // the upper left, the overlapping lobes drawn with a thin rosy line (no gloss, and nothing
  // painted outside the puff itself)
  const p = new Path2D();
  for (const [x, y, r] of blobs) {
    p.moveTo(x + r, y);
    p.ellipse(x, y, r, r * 0.92, 0, 0, Math.PI * 2);
  }
  cel(ctx, p, cx, cy, Math.max(rx, ry) * 2, { light, mid: base, dark: mix(base, dark, 0.55), ink: dark }, { shadow: 0.2, light: 0.1, line: 0, texture: 0.3 });
  // the line only round the outside of the cluster: stroke every lobe on a scratch layer, then cut
  // the lobes' insides away, leaving the outer rim
  const off = document.createElement('canvas');
  off.width = ctx.canvas.width;
  off.height = ctx.canvas.height;
  const o = off.getContext('2d')!;
  o.setTransform(ctx.getTransform());
  o.strokeStyle = dark;
  o.lineWidth = 2.2;
  o.stroke(p);
  o.globalCompositeOperation = 'destination-out';
  o.fill(p);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.8;
  ctx.drawImage(off, 0, 0);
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
  // Sir Floofalot, after the fight mockup: a knight in soft pink candy plate, cel-shaded in flat
  // tones with a thin plum ink. A rounded helm with its grilled visor raised over a cross face, a
  // great curling plume of cotton candy, layered pauldrons, segmented arms in gauntlets (one
  // gripping the striped candy lance, levelled forward), a barrel breastplate under a gold belt.
  // Art faces left; his arms are part of him, so the boss rig shows no loose fists.
  const INK = '#5a2048';
  const PLATE: Tones = { light: '#ffe2f0', mid: '#f4a8cc', dark: '#c4709e', ink: INK };
  const PLATE_D: Tones = { light: '#f8c4de', mid: '#e090b8', dark: '#a85488', ink: INK };
  const GOLD: Tones = { light: '#fff0a8', mid: '#f0c048', dark: '#b07c24', ink: '#6a4214' };
  const SKIN: Tones = { light: '#fff0e4', mid: '#ffdcc8', dark: '#e8b09c', ink: '#7a4a40' };
  const LANCE: Tones = { light: '#ffffff', mid: '#fff0f6', dark: '#f0c8dc', ink: INK };
  const form = (ctx: Ctx, p: Path2D, x: number, y: number, size: number, t: Tones, line = 1.6) => cel(ctx, p, x, y, size, t, { shadow: 0.24, light: 0.16, line, texture: 0.35 });
  return paintWorld(164, 168, (ctx) => {
    ellipse(ctx, 88, 162, 54, 7);
    ctx.fillStyle = 'rgba(60,20,70,0.24)';
    ctx.fill();
    // ---- the far arm, bent back with an open gauntlet (behind the body)
    form(ctx, blob([[118, 78], [134, 82], [140, 100], [132, 108], [120, 96]]), 128, 92, 30, PLATE_D);
    form(ctx, ellipsePath(140, 110, 9, 8), 140, 110, 18, PLATE_D, 1.4);
    // ---- legs: greaves, knee cops and pointed sabatons, the near leg striding forward
    for (const [lx, fwd] of [[104, 0], [74, -6]] as [number, number][]) {
      const t = lx > 90 ? PLATE_D : PLATE;
      form(ctx, blob([[lx - 11, 118], [lx + 11, 118], [lx + 10 + fwd * 0.3, 150], [lx - 10 + fwd * 0.3, 150]]), lx, 134, 24, t);
      form(ctx, ellipsePath(lx + fwd * 0.2, 126, 10, 7), lx, 126, 18, t, 1.4);
      form(ctx, blob([[lx + 12 + fwd, 160], [lx + 12 + fwd, 149], [lx - 8 + fwd, 148], [lx - 20 + fwd, 153], [lx - 26 + fwd, 161]]), lx, 155, 22, t, 1.5);
    }
    // ---- tassets: a skirt of overlapping plates
    for (let k = 3; k >= 0; k--) {
      const x0 = 60 + k * 14;
      form(ctx, blob([[x0, 104], [x0 + 18, 104], [x0 + 17, 122], [x0 + 9, 126], [x0 + 1, 122]]), x0 + 9, 114, 18, k > 1 ? PLATE_D : PLATE, 1.4);
    }
    // ---- the barrel breastplate, with a lit ridge down the middle
    const chest = new Path2D();
    chest.moveTo(58, 70);
    chest.quadraticCurveTo(88, 58, 118, 70);
    chest.quadraticCurveTo(122, 90, 114, 106);
    chest.quadraticCurveTo(88, 114, 62, 106);
    chest.quadraticCurveTo(54, 90, 58, 70);
    chest.closePath();
    form(ctx, chest, 84, 86, 56, PLATE, 1.8);
    ctx.save();
    ctx.clip(chest);
    ctx.strokeStyle = 'rgba(255,248,252,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(80, 66);
    ctx.quadraticCurveTo(76, 86, 80, 108);
    ctx.stroke();
    ctx.restore();
    // the gold belt and buckle
    const belt = new Path2D();
    belt.moveTo(60, 98);
    belt.quadraticCurveTo(88, 106, 116, 98);
    belt.lineTo(116, 105);
    belt.quadraticCurveTo(88, 113, 60, 105);
    belt.closePath();
    form(ctx, belt, 88, 102, 14, GOLD, 1.3);
    const buckle = new Path2D();
    buckle.roundRect(82, 99, 12, 10, 2);
    form(ctx, buckle, 88, 104, 10, GOLD, 1.3);
    ctx.fillStyle = '#b07c24';
    ctx.fillRect(86, 102, 4, 4);
    // ---- pauldrons: two lames each, the far one darker
    for (const [px, t] of [[118, PLATE_D], [58, PLATE]] as [number, Tones][]) {
      form(ctx, ellipsePath(px, 74, 17, 13), px, 74, 30, t, 1.6);
      form(ctx, ellipsePath(px + (px > 88 ? 1 : -1), 86, 13, 7), px, 86, 20, t, 1.3);
    }
    // ---- the helm: rounded bascinet, open face, the visor raised as a grilled brow
    const helm = new Path2D();
    helm.moveTo(56, 72);
    helm.bezierCurveTo(48, 12, 124, 12, 118, 72);
    helm.quadraticCurveTo(88, 78, 56, 72);
    helm.closePath();
    form(ctx, helm, 86, 46, 64, PLATE, 2);
    const opening = new Path2D();
    opening.moveTo(62, 68);
    opening.bezierCurveTo(60, 42, 104, 40, 106, 66);
    opening.quadraticCurveTo(84, 74, 62, 68);
    opening.closePath();
    form(ctx, opening, 84, 58, 40, SKIN, 1.6);
    ctx.save();
    ctx.clip(opening);
    paintFace(ctx, { cx: 83, cy: 58, scale: 1.45, face, look: 0.2, mouth: 'grr' });
    ctx.restore();
    // the raised visor: a curved band over the brow with breathing slits
    const visor = new Path2D();
    visor.moveTo(56, 44);
    visor.quadraticCurveTo(86, 28, 116, 44);
    visor.lineTo(114, 52);
    visor.quadraticCurveTo(86, 38, 58, 52);
    visor.closePath();
    form(ctx, visor, 86, 42, 18, PLATE_D, 1.6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const x = 68 + k * 7;
      const y = 44 - Math.sin(((x - 56) / 60) * Math.PI) * 6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }
    // a rivet each side, where the visor pivots
    for (const rx of [58, 114]) {
      form(ctx, ellipsePath(rx, 50, 3, 3), rx, 50, 6, GOLD, 1);
    }
    // ---- the plume: a great curl of cotton candy sweeping up and back
    flossPuff(ctx, 150, 50, 10, 10, '#fff4fa', '#ffc4e6', '#d07ab4', 13);
    flossPuff(ctx, 142, 30, 15, 13, '#ffffff', '#ffb8e2', '#d07ab4', 11);
    flossPuff(ctx, 122, 16, 20, 14, '#ffffff', '#ffb8e2', '#d07ab4', 9);
    flossPuff(ctx, 98, 16, 24, 15, '#ffffff', '#ffb8e2', '#d07ab4', 7);
    // ---- the near arm, reaching forward to grip the lance
    form(ctx, blob([[52, 82], [62, 88], [52, 110], [42, 106]]), 52, 96, 26, PLATE);
    form(ctx, ellipsePath(48, 104, 8, 7), 48, 104, 14, PLATE, 1.3);
    form(ctx, blob([[44, 104], [54, 110], [40, 122], [32, 116]]), 42, 113, 22, PLATE);
    // ---- the lance: a striped candy spiral levelled forward and up, a gold vamplate at the grip
    const gx = 34;
    const gy = 118;
    const tipx = 4;
    const tipy = 18;
    const ang = Math.atan2(tipy - gy, tipx - gx);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const lance = new Path2D();
    lance.moveTo(gx + nx * 9, gy + ny * 9);
    lance.lineTo(tipx, tipy);
    lance.lineTo(gx - nx * 9, gy - ny * 9);
    lance.closePath();
    form(ctx, lance, (gx + tipx) / 2, (gy + tipy) / 2, 20, LANCE, 1.6);
    ctx.save();
    ctx.clip(lance);
    ctx.strokeStyle = '#ee6aa6';
    ctx.lineWidth = 5;
    for (let k = 0; k < 11; k++) {
      const t = k / 10;
      const cx = gx + (tipx - gx) * t;
      const cy = gy + (tipy - gy) * t;
      ctx.beginPath();
      ctx.moveTo(cx + nx * 12 + Math.cos(ang) * 4, cy + ny * 12 + Math.sin(ang) * 4);
      ctx.lineTo(cx - nx * 12 - Math.cos(ang) * 4, cy - ny * 12 - Math.sin(ang) * 4);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke(lance);
    form(ctx, ellipsePath(gx + 2, gy + 3, 13, 5, ang + Math.PI / 2), gx, gy, 20, GOLD, 1.4);
    // the gauntlet closed around the grip
    form(ctx, ellipsePath(gx + 5, gy + 8, 8, 7), gx + 5, gy + 8, 14, PLATE, 1.4);
    glint(ctx, 70, 30, 6, 3, -0.4, 'rgba(255,255,255,0.7)');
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
