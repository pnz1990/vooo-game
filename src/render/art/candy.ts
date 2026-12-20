// Cotton Candy Caverns characters: LolliHoppers, Cotton Candy Clouds and Sir Floofalot, plus the
// sticky sugar orbs. Soft shapes, glowing pastel light and the shared fruit faces.
import { ellipse, gloss, linear, mix, radial, type Ctx } from '../paint';
import { paintFace, type FruitFace } from './fruits';
import { blob, cel, ellipsePath, glint, type Tones } from './cel';
import { BPX, FINISH, sprite } from './finish';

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
  const o = off.getContext('2d', { willReadFrequently: true })!;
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
  const STICK: Tones = { light: '#f4d8a8', mid: '#d8b07a', dark: '#9a7448', ink: '#4a3218' };
  const DISC: Tones = { light: '#ffffff', mid: '#ffe4ee', dark: '#e8a8c4', ink: '#8a3a5a' };
  return sprite(46, 68, (ctx) => {
    // a plain wooden stick, as on the enemies sheet, with a wrapped sugar collar
    const stick = new Path2D();
    stick.roundRect(21.4, 36, 3.6, 30, 1.8);
    cel(ctx, stick, 23, 50, 5, STICK, { shadow: 0.3, light: 0.25, line: 0.7, texture: 0.3 });
    const cx = 23;
    const cy = 22;
    const r = 19;
    const disc = new Path2D();
    disc.arc(cx, cy, r, 0, Math.PI * 2);
    cel(ctx, disc, cx, cy, r * 2, DISC, { shadow: 0.12, light: 0.08, line: 0, texture: 0 });
    // the swirl: three ribbons of hard candy, each lit on its upper edge
    ctx.save();
    ctx.clip(disc);
    for (const [col, lit, off] of [['#f05a8a', '#ff9ab8', 0], ['#fff4f6', '#ffffff', Math.PI * 0.66], ['#d8406e', '#f47898', Math.PI * 1.33]] as [string, string, number][]) {
      for (const [w, c, dy] of [[4.6, col, 0], [1.4, lit, -1.1]] as [number, string, number][]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let t = 0; t < 14; t += 0.15) {
          const rr = t * 1.45;
          const x = cx + Math.cos(t + off) * rr;
          const y = cy + Math.sin(t + off) * rr + dy * (t / 14);
          t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
    // the candy is glassy: a cool shade across the lower right and a bright inner rim
    ctx.fillStyle = 'rgba(150,60,120,0.25)';
    ctx.beginPath();
    ctx.arc(cx + 5, cy + 6, r, 0, Math.PI * 2);
    ctx.arc(cx - 2, cy - 3, r, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.6, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
    ctx.strokeStyle = DISC.ink;
    ctx.lineWidth = 1.1;
    ctx.stroke(disc);
    // a crisp glint
    glint(ctx, cx - 9, cy - 9, 4, 1.8, -0.7, 'rgba(255,255,255,0.95)');
    glint(ctx, cx - 4, cy - 13, 1.1, 0.8, 0, 'rgba(255,255,255,0.9)');
    paintFace(ctx, { cx, cy: cy + 2, scale: 0.95, face, look: 0.6, mouth: 'grr', ink: '#4a1030', mouthColor: '#6a1838' });
  }, FINISH.creature);
}

/** Cotton Candy Cloud. Canvas 64 x 52: a floating puff of floss with a face. */
export function paintFloss(face: FruitFace): HTMLCanvasElement {
  return sprite(64, 52, (ctx) => {
    flossPuff(ctx, 32, 27, 30, 22, '#ffffff', '#ffc8e0', '#e48ab4', 3);
    paintFace(ctx, { cx: 32, cy: 28, scale: 1, face, look: 0.5, mouth: face === 'shout' ? 'grr' : 'smirk', ink: '#5a2048', mouthColor: '#7a2a58' });
  }, { ...FINISH.creature, ink: 0.6, rimColor: '#ffffff', shadeColor: '#7a4a9a' });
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
  return sprite(164, 168, (ctx) => {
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
  }, FINISH.boss, BPX);
}

/** A sticky sugar orb in flight. Canvas 30 x 30. */
export function paintStickyOrb(): HTMLCanvasElement {
  return sprite(30, 30, (ctx) => {
    const orb = new Path2D();
    orb.arc(15, 15, 12, 0, Math.PI * 2);
    cel(ctx, orb, 15, 15, 24, { light: '#ffd8f0', mid: '#ff8ad0', dark: '#a8387e', ink: '#5a1448' }, { shadow: 0.2, light: 0.14, line: 1, texture: 0 });
    // a drip and a glassy rim
    ctx.save();
    ctx.clip(orb);
    ctx.strokeStyle = 'rgba(255,230,246,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(15, 15, 10.4, Math.PI * 0.15, Math.PI * 0.75);
    ctx.stroke();
    ctx.restore();
    glint(ctx, 10, 9, 3.6, 2, -0.6, 'rgba(255,255,255,0.95)');
    glint(ctx, 14.5, 6.4, 1, 0.7, 0, 'rgba(255,255,255,0.9)');
  }, FINISH.pickup);
}

/** A splat of sticky sugar on the ground. Canvas 76 x 18. */
export function paintStickySplat(): HTMLCanvasElement {
  return sprite(76, 18, (ctx) => {
    const p = new Path2D();
    p.moveTo(4, 14);
    for (let i = 0; i <= 12; i++) {
      const x = 4 + (i / 12) * 68;
      const y = 14 - Math.sin((i / 12) * Math.PI) * 9 - (i % 2) * 2;
      p.lineTo(x, y);
    }
    p.lineTo(72, 16);
    p.quadraticCurveTo(38, 19, 4, 16);
    p.closePath();
    cel(ctx, p, 38, 11, 30, { light: '#ffe4f4', mid: '#ff9ad0', dark: '#c0508e', ink: '#6a1a50' }, { shadow: 0.12, light: 0.1, line: 0.8, texture: 0 });
    // glossy bubbles of molten sugar
    for (const [x, r] of [[18, 3], [40, 4], [58, 2.6]] as [number, number][]) {
      glint(ctx, x, 8, r, r * 0.45, 0, 'rgba(255,255,255,0.75)');
    }
  }, FINISH.pickup);
}

/** Jumping Mallo. Canvas 50 x 50, feet line at y = 48: a soft marshmallow with toasted edges. */
export function paintMallo(face: FruitFace): HTMLCanvasElement {
  const SIDE: Tones = { light: '#ffffff', mid: '#fbeef4', dark: '#d8c0dc', ink: '#7a5a7a' };
  const TOP: Tones = { light: '#fff6ea', mid: '#f4d8b0', dark: '#c88a4a', ink: '#7a4a2a' };
  return sprite(50, 50, (ctx) => {
    // a squat rounded cylinder: the side, slightly bulging
    const side = new Path2D();
    side.moveTo(5, 14);
    side.bezierCurveTo(3.6, 24, 3.8, 34, 5, 40);
    side.quadraticCurveTo(25, 52, 45, 40);
    side.bezierCurveTo(46.2, 34, 46.4, 24, 45, 14);
    side.closePath();
    cel(ctx, side, 25, 30, 40, SIDE, { shadow: 0.14, light: 0.08, line: 1, texture: 0.35, seed: 4 });
    // powdered sugar speckle on the side
    ctx.save();
    ctx.clip(side);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) {
      const x = 6 + ((i * 37) % 38);
      const y = 18 + ((i * 53) % 26);
      ctx.fillRect(x, y, 0.6, 0.6);
    }
    ctx.restore();
    // the top: a puffy cap toasted golden-brown in the middle, with a pale unbrowned ring
    const top = new Path2D();
    top.ellipse(25, 14, 20, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff6ea';
    ctx.fill(top);
    const toast = new Path2D();
    toast.ellipse(24, 14, 14.5, 5.6, 0, 0, Math.PI * 2);
    cel(ctx, toast, 24, 14, 22, TOP, { shadow: 0.1, light: 0.1, line: 0, texture: 0.5, seed: 8 });
    ctx.fillStyle = 'rgba(150,90,40,0.45)';
    for (const [tx, ty, tr] of [[20, 13, 3], [29, 15, 2.4], [25, 11, 1.8]] as [number, number, number][]) {
      ellipse(ctx, tx, ty, tr * 1.6, tr * 0.7);
      ctx.fill();
    }
    ctx.strokeStyle = SIDE.ink;
    ctx.lineWidth = 0.9;
    ctx.stroke(top);
    glint(ctx, 11, 26, 1.6, 6, 0, 'rgba(255,255,255,0.8)');
    paintFace(ctx, { cx: 25, cy: 30, scale: 0.95, face, look: 0.5, mouth: 'smirk', ink: '#4a2a4a', mouthColor: '#6a3050' });
  }, { ...FINISH.creature, shadeColor: '#6a5aa0' });
}

/** A marshmallow cushion platform. Canvas (w + 16) x 40, top surface at y = 8: a row of soft sugared
 *  pillows pressed together, with powdery highlights, toasted patches and shade where they meet. */
export function paintCushion(w: number): HTMLCanvasElement {
  return sprite(w + 16, 40, (ctx) => {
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
  }, { ...FINISH.prop, ink: 0, ao: 0.12, shade: 0.12, rimColor: '#fff4fa' }, 4);
}

/** A spring trap: a candy-striped coil under a pad. Canvas 48 x 40, base at y = 38. */
export function paintSpring(compressed: boolean): HTMLCanvasElement {
  return sprite(48, 40, (ctx) => {
    const top = compressed ? 22 : 8;
    const PLATE: Tones = { light: '#e4e4f4', mid: '#a8a8cc', dark: '#6a6a90', ink: '#3a2a5a' };
    const PAD: Tones = { light: '#ffe0ee', mid: '#ff8abc', dark: '#d0447e', ink: '#6a1a44' };
    // the base plate, bolted down
    const plate = new Path2D();
    plate.roundRect(6, 33, 36, 6, 2);
    cel(ctx, plate, 24, 36, 18, PLATE, { shadow: 0.35, light: 0.25, line: 1.3 });
    for (const x of [10, 38]) glint(ctx, x, 36, 1, 1, 0, '#ffffff');
    // the coil: candy-striped wire, each turn inked, its back half shaded, its front lit
    ctx.lineCap = 'round';
    const turns = 4;
    for (let i = 0; i < turns; i++) {
      const y0 = 33 - (i / turns) * (33 - top - 5);
      const y1 = 33 - ((i + 1) / turns) * (33 - top - 5);
      const turn = () => {
        ctx.beginPath();
        ctx.moveTo(12, y0);
        ctx.quadraticCurveTo(24, y0 - 4, 36, (y0 + y1) / 2);
        ctx.quadraticCurveTo(24, y1 + 2, 12, y1);
      };
      turn();
      ctx.strokeStyle = '#6a1a44';
      ctx.lineWidth = 4.6;
      ctx.stroke();
      turn();
      ctx.strokeStyle = i % 2 ? '#fff4f8' : '#ff5a9a';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.save();
      ctx.translate(0, -0.9);
      turn();
      ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(255,200,226,0.85)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
    // the pad
    const pad = new Path2D();
    pad.roundRect(4, top, 40, 7, 3);
    cel(ctx, pad, 24, top + 3.5, 20, PAD, { shadow: 0.35, light: 0.3, line: 1.4 });
    glint(ctx, 14, top + 2, 4, 1.1, 0);
  }, FINISH.pickup);
}

