// Challenger Deep characters: Anglerfish, Jellyfish and Sniper Shrimp, plus the shrimp's snap
// shot. Dark, glossy bodies picked out by their own bioluminescence: a cyan lure, a glowing bell.
import { ellipse, fillOutline, gloss, linear, paintWorld, radial } from '../paint';
import { paintFace, type FruitFace } from './fruits';

/** Anglerfish. Canvas 76 x 64, belly line at y = 60. The art faces right; the lure glows on its own sprite. */
export function paintAngler(face: FruitFace, gape = false): HTMLCanvasElement {
  return paintWorld(76, 64, (ctx) => {
    const cx = 34;
    const cy = 36;
    // tail fin
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy);
    ctx.lineTo(cx - 36, cy - 12);
    ctx.lineTo(cx - 32, cy);
    ctx.lineTo(cx - 36, cy + 12);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(ctx, cx - 36, 0, cx - 20, 0, [
        [0, '#1a2a6a'],
        [1, '#2e3e8a'],
      ]),
      '#02040e',
      1.4,
    );
    // the lure's stalk, arching forward over the head (the light itself is a separate glow)
    ctx.strokeStyle = '#3a4a8a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 20);
    ctx.quadraticCurveTo(cx + 18, cy - 36, cx + 30, cy - 26);
    ctx.stroke();
    // body: a big round head that is mostly mouth
    ellipse(ctx, cx, cy, 26, 22);
    fillOutline(
      ctx,
      radial(ctx, cx - 8, cy - 10, 2, 32, [
        [0, '#5a6ab8'],
        [0.5, '#25336e'],
        [1, '#0a1030'],
      ]),
      '#02040e',
      1.8,
    );
    // the jaw: open wide when it lunges, a toothy grin otherwise
    const jawOpen = gape ? 13 : 5;
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy + 2);
    ctx.quadraticCurveTo(cx + 22, cy + 2 - jawOpen * 0.3, cx + 27, cy - 2);
    ctx.lineTo(cx + 27, cy + 2 + jawOpen);
    ctx.quadraticCurveTo(cx + 18, cy + 8 + jawOpen, cx + 6, cy + 6);
    ctx.closePath();
    ctx.fillStyle = '#05061a';
    ctx.fill();
    // needle teeth, top and bottom
    ctx.fillStyle = '#e8f4ff';
    for (let i = 0; i < 5; i++) {
      const tx = cx + 9 + i * 4;
      ctx.beginPath();
      ctx.moveTo(tx, cy + 1 - i * 0.4);
      ctx.lineTo(tx + 1.6, cy + 6 - i * 0.4);
      ctx.lineTo(tx + 3.2, cy + 1 - i * 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx, cy + 6 + jawOpen);
      ctx.lineTo(tx + 1.6, cy + 1 + jawOpen);
      ctx.lineTo(tx + 3.2, cy + 6 + jawOpen);
      ctx.fill();
    }
    // a pectoral fin and faint glowing spots along the flank
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy + 8, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70,90,170,0.9)';
    ctx.fill();
    ctx.fillStyle = 'rgba(120,240,255,0.7)';
    for (const [sx, sy] of [
      [-14, 4],
      [-8, 10],
      [-16, -4],
      [-4, 14],
    ]) {
      ellipse(ctx, cx + sx, cy + sy, 1.4, 1.4);
      ctx.fill();
    }
    gloss(ctx, cx - 9, cy - 13, 8, 3, -0.3, 0.6);
    paintFace(ctx, { cx: cx + 6, cy: cy - 8, scale: 0.72, face: gape ? 'shout' : face, look: 0.95, mouth: 'grr' });
  });
}

/** Jellyfish. Canvas 56 x 70: the bell at the top, tentacles trailing to y = 70. */
export function paintJelly(face: FruitFace): HTMLCanvasElement {
  return paintWorld(56, 70, (ctx) => {
    const cx = 28;
    const cy = 24;
    // tentacles: wavy translucent threads
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const tx = cx - 15 + i * 5;
      ctx.strokeStyle = i % 2 ? 'rgba(160,200,255,0.65)' : 'rgba(200,150,255,0.55)';
      ctx.lineWidth = i % 2 ? 1.6 : 2.4;
      ctx.beginPath();
      ctx.moveTo(tx, cy + 6);
      ctx.bezierCurveTo(tx + 5, cy + 18, tx - 5, cy + 30, tx + (i - 3) * 1.2, cy + 44);
      ctx.stroke();
    }
    // the bell: a glowing dome with a frilled rim
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 6);
    ctx.bezierCurveTo(cx - 22, cy - 22, cx + 22, cy - 22, cx + 20, cy + 6);
    for (let i = 0; i <= 8; i++) {
      const x = cx + 20 - i * 5;
      ctx.quadraticCurveTo(x - 2.5, cy + (i % 2 ? 10 : 4), x - 5, cy + 6);
    }
    ctx.closePath();
    fillOutline(
      ctx,
      radial(ctx, cx - 5, cy - 10, 2, 28, [
        [0, 'rgba(230,250,255,0.98)'],
        [0.4, 'rgba(120,210,255,0.9)'],
        [1, 'rgba(110,70,220,0.85)'],
      ]),
      '#0a0830',
      1.4,
    );
    // the glowing heart of it
    ellipse(ctx, cx, cy - 2, 9, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    gloss(ctx, cx - 8, cy - 11, 6, 2.5, -0.4, 0.8);
    paintFace(ctx, { cx, cy: cy - 1, scale: 0.6, face, look: 0.5, mouth: 'flat' });
  });
}

/** Sniper Shrimp. Canvas 60 x 44, feet line at y = 42. One huge claw held forward; faces right. */
export function paintShrimp(face: FruitFace, raised = false): HTMLCanvasElement {
  return paintWorld(60, 44, (ctx) => {
    const cx = 26;
    const cy = 26;
    ctx.lineCap = 'round';
    // little legs
    ctx.strokeStyle = '#a8282e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 10 + i * 6, cy + 8);
      ctx.lineTo(cx - 12 + i * 6, 42);
      ctx.stroke();
    }
    // the tail fan, curled behind
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 2);
    ctx.lineTo(cx - 26, cy - 8);
    ctx.lineTo(cx - 24, cy + 2);
    ctx.lineTo(cx - 26, cy + 10);
    ctx.closePath();
    fillOutline(ctx, '#ff7a6a', '#3a0810', 1.2);
    // the segmented body
    ellipse(ctx, cx, cy, 18, 11);
    fillOutline(
      ctx,
      radial(ctx, cx - 4, cy - 6, 1, 22, [
        [0, '#ffc0a8'],
        [0.5, '#f0504a'],
        [1, '#8a1420'],
      ]),
      '#3a0810',
      1.6,
    );
    ctx.strokeStyle = 'rgba(120,20,30,0.6)';
    ctx.lineWidth = 1.2;
    for (const sx of [-10, -4, 2]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx, cy - 10);
      ctx.quadraticCurveTo(cx + sx + 2, cy, cx + sx, cy + 10);
      ctx.stroke();
    }
    // antennae
    ctx.strokeStyle = '#ffb0a0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy - 6);
    ctx.quadraticCurveTo(cx + 26, cy - 26, cx + 34, cy - 20);
    ctx.moveTo(cx + 14, cy - 4);
    ctx.quadraticCurveTo(cx + 30, cy - 16, cx + 34, cy - 8);
    ctx.stroke();
    // the snapping claw: up and cocked when it aims, forward otherwise
    const ax = cx + 18;
    const ay = raised ? cy - 10 : cy + 2;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(raised ? -0.6 : 0);
    ellipse(ctx, 9, 0, 11, 7);
    fillOutline(
      ctx,
      radial(ctx, 6, -3, 1, 14, [
        [0, '#ffd0c0'],
        [0.5, '#ff5a4a'],
        [1, '#a01a20'],
      ]),
      '#3a0810',
      1.5,
    );
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(24, raised ? -7 : -3);
    ctx.lineTo(16, 2);
    ctx.closePath();
    fillOutline(ctx, '#ff6a5a', '#3a0810', 1.2);
    ctx.restore();
    gloss(ctx, cx - 6, cy - 7, 6, 2.4, -0.3, 0.7);
    paintFace(ctx, { cx: cx + 6, cy: cy - 2, scale: 0.6, face: raised ? 'shout' : face, look: 0.95, mouth: 'flat' });
  });
}

/** The snap shot: a hard little cavitation bubble with a bright core. Canvas 24 x 24. */
export function paintSnapShot(): HTMLCanvasElement {
  return paintWorld(24, 24, (ctx) => {
    ellipse(ctx, 12, 12, 10, 10);
    ctx.fillStyle = radial(ctx, 10, 10, 1, 12, [
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(160,240,255,0.9)'],
      [1, 'rgba(60,140,255,0.15)'],
    ]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,250,255,0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });
}

/** The Abyssal Great White Shark. Canvas 260 x 120, belly at y = 116; faces left like every boss. */
export function paintSharkBoss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(260, 120, (ctx) => {
    const top = 22;
    const mid = 66;
    // tail fin (right) and the dorsal fin, behind the body
    ctx.beginPath();
    ctx.moveTo(214, mid - 4);
    ctx.quadraticCurveTo(236, mid - 30, 254, mid - 52);
    ctx.quadraticCurveTo(246, mid - 14, 242, mid + 2);
    ctx.quadraticCurveTo(248, mid + 22, 254, mid + 40);
    ctx.quadraticCurveTo(232, mid + 22, 214, mid + 10);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 214, 0, 254, 0, [
      [0, '#3a4a6e'],
      [1, '#1a2440'],
    ]);
    ctx.fill();
    ctx.strokeStyle = '#05070f';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(116, top + 8);
    ctx.quadraticCurveTo(130, top - 22, 156, top - 20);
    ctx.quadraticCurveTo(146, top - 4, 150, top + 12);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, top - 20, 0, top + 12, [
      [0, '#566894'],
      [1, '#2a3858'],
    ]);
    ctx.fill();
    ctx.stroke();
    // a scar notched in the dorsal fin
    ctx.strokeStyle = '#c8d8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(138, top - 14);
    ctx.lineTo(142, top - 8);
    ctx.stroke();
    // the body: a long torpedo, pointed snout on the left
    const body = new Path2D();
    body.moveTo(2, mid);
    body.bezierCurveTo(16, top + 14, 90, top - 2, 150, top + 6);
    body.bezierCurveTo(190, top + 12, 210, mid - 14, 222, mid + 2);
    body.bezierCurveTo(206, mid + 26, 160, mid + 46, 110, mid + 48);
    body.bezierCurveTo(60, mid + 50, 20, mid + 34, 2, mid);
    body.closePath();
    ctx.fillStyle = linear(ctx, 0, top, 0, mid + 48, [
      [0, '#6a7eac'],
      [0.45, '#3e4e7a'],
      [0.62, '#c8d4ec'],
      [1, '#8a98b8'],
    ]);
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    // a counter-shaded pale belly and faint deep-water speckle
    ctx.fillStyle = 'rgba(230,240,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(104, mid + 40, 100, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,20,50,0.25)';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc(30 + ((i * 53) % 170), top + 10 + ((i * 29) % 28), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#05070f';
    ctx.lineWidth = 2.8;
    ctx.stroke(body);
    // the old pink X scar across its flank, as on the bosses sheet
    ctx.strokeStyle = '#e87a9a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(140, mid - 22);
    ctx.lineTo(166, mid + 2);
    ctx.moveTo(166, mid - 22);
    ctx.lineTo(142, mid + 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,230,0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // gill slits
    ctx.strokeStyle = 'rgba(20,30,60,0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(84 + i * 7, mid - 8);
      ctx.quadraticCurveTo(80 + i * 7, mid + 2, 84 + i * 7, mid + 12);
      ctx.stroke();
    }
    // the pectoral fin
    ctx.beginPath();
    ctx.moveTo(96, mid + 22);
    ctx.quadraticCurveTo(112, mid + 56, 132, mid + 58);
    ctx.quadraticCurveTo(124, mid + 38, 122, mid + 24);
    ctx.closePath();
    ctx.fillStyle = '#3a4a72';
    ctx.fill();
    ctx.strokeStyle = '#05070f';
    ctx.lineWidth = 2;
    ctx.stroke();
    // the jaws: a toothy grin, or gaping wide when it roars
    const gape = face === 'shout' ? 18 : face === 'angry' ? 10 : face === 'dizzy' ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(14, mid + 10);
    ctx.quadraticCurveTo(40, mid + 6, 66, mid + 14);
    ctx.quadraticCurveTo(44, mid + 20 + gape, 18, mid + 14 + gape * 0.6);
    ctx.closePath();
    ctx.fillStyle = '#1a0610';
    ctx.fill();
    ctx.strokeStyle = '#05070f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f4f8ff';
    for (let i = 0; i < 8; i++) {
      const tx = 18 + i * 6;
      const ty = mid + 8 + (i < 4 ? i * 0.4 : 1.6 + (i - 4) * 0.6);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + 2.5, ty + 6);
      ctx.lineTo(tx + 5, ty);
      ctx.fill();
      const by = mid + 14 + gape * (0.4 + i * 0.07);
      ctx.beginPath();
      ctx.moveTo(tx + 1, by + 4);
      ctx.lineTo(tx + 3.5, by - 3);
      ctx.lineTo(tx + 6, by + 4);
      ctx.fill();
    }
    // the eye: a cold black eye with a bright glint; its look follows the face
    const ex = 46;
    const ey = mid - 12;
    if (face === 'dizzy') {
      ctx.strokeStyle = '#f0f8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.3) ctx.lineTo(ex + Math.cos(a) * a * 0.7, ey + Math.sin(a) * a * 0.7);
      ctx.stroke();
    } else if (face === 'hurt' || face === 'blink') {
      ctx.strokeStyle = '#05070f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - 7, ey);
      ctx.quadraticCurveTo(ex, ey + (face === 'hurt' ? -4 : 3), ex + 7, ey);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, 7.5, 7);
      ctx.fillStyle = '#04050c';
      ctx.fill();
      ellipse(ctx, ex - 2, ey - 2.5, 2.4, 2.2);
      ctx.fillStyle = '#e8fcff';
      ctx.fill();
      // a heavy angry brow
      ctx.strokeStyle = '#05070f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(ex - 11, ey - 13);
      ctx.lineTo(ex + 10, ey - 7);
      ctx.stroke();
    }
    gloss(ctx, 120, top + 12, 40, 4, -0.05, 0.45);
  });
}
