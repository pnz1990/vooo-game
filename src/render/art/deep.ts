// Challenger Deep characters: Anglerfish, Jellyfish and Sniper Shrimp, plus the shrimp's snap
// shot. Dark, glossy bodies picked out by their own bioluminescence: a cyan lure, a glowing bell.
import { ellipse, fillOutline, gloss, linear, paintWorld, radial, type Ctx } from '../paint';
import type { FruitFace } from './fruits';
import { cel, type Tones } from './cel';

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
    // a spiky violet dorsal fin, as on the sea creatures sheet
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 14);
    for (let k = 0; k < 5; k++) {
      ctx.lineTo(cx - 16 + k * 6, cy - 30 + (k % 2) * 3);
      ctx.lineTo(cx - 13 + k * 6, cy - 19);
    }
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, cy - 30, 0, cy - 14, [[0, '#9a7ad8'], [1, '#3a2a6a']]), '#02040e', 1.2);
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
    // a glowing cyan eye under a heavy brow (no fruit face: it is a deep-sea fish)
    const ex = cx + 8;
    const ey = cy - 9;
    const glowEye = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, 9);
    glowEye.addColorStop(0, 'rgba(160,250,255,0.9)');
    glowEye.addColorStop(1, 'rgba(120,240,255,0)');
    ctx.fillStyle = glowEye;
    ctx.fillRect(ex - 9, ey - 9, 18, 18);
    if (face === 'dizzy') {
      ctx.strokeStyle = '#b8f8ff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let t = 0; t < 10; t += 0.4) ctx.lineTo(ex + Math.cos(t) * t * 0.45, ey + Math.sin(t) * t * 0.45);
      ctx.stroke();
    } else if (face === 'blink' || face === 'hurt') {
      ctx.strokeStyle = '#b8f8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey);
      ctx.lineTo(ex + 4, ey);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, 4.6, 4.2);
      ctx.fillStyle = '#c8fcff';
      ctx.fill();
      ellipse(ctx, ex + 1, ey + 0.5, 1.8, 2.2);
      ctx.fillStyle = '#06303a';
      ctx.fill();
      ctx.strokeStyle = '#02040e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 7, ey - 7);
      ctx.lineTo(ex + 6, ey - 4);
      ctx.stroke();
    }
  });
}

/** Jellyfish, after the sea creatures sheet: a translucent violet bell glowing from within, frilly
 *  arms and long fine tentacles; no face. Canvas 56 x 70: the bell at the top, tentacles to y = 70. */
export function paintJelly(face: FruitFace): HTMLCanvasElement {
  return paintWorld(56, 70, (ctx) => {
    const cx = 28;
    const rim = 28;
    // fine tentacles, drifting in a slow S
    ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const x0 = cx - 16 + k * 5.3;
      ctx.strokeStyle = k % 2 ? 'rgba(200,170,255,0.75)' : 'rgba(170,150,240,0.7)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x0, rim);
      ctx.bezierCurveTo(x0 + 5, rim + 14, x0 - 5, rim + 26, x0 + 2, 68);
      ctx.stroke();
    }
    // frilly oral arms down the middle
    for (const dx of [-5, 0, 5]) {
      ctx.fillStyle = 'rgba(220,180,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(cx + dx - 2.5, rim);
      for (let y = rim; y < rim + 26; y += 4) ctx.lineTo(cx + dx + Math.sin(y * 0.6) * 3.5, y + 2);
      ctx.lineTo(cx + dx + 1, rim + 28);
      for (let y = rim + 26; y > rim; y -= 4) ctx.lineTo(cx + dx + 2.5 + Math.sin(y * 0.6 + 1) * 2, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,200,0.6)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    // the bell: a translucent dome with a scalloped rim and a glowing core
    const bell = new Path2D();
    bell.moveTo(cx - 22, rim);
    bell.bezierCurveTo(cx - 22, 2, cx + 22, 2, cx + 22, rim);
    for (let k = 0; k < 6; k++) bell.quadraticCurveTo(cx + 22 - k * 7.33 - 3.6, rim + 4, cx + 22 - (k + 1) * 7.33, rim);
    bell.closePath();
    ctx.fillStyle = radial(ctx, cx - 4, 10, 1, 26, [
      [0, 'rgba(250,236,255,0.95)'],
      [0.45, 'rgba(196,150,255,0.85)'],
      [1, 'rgba(110,80,210,0.8)'],
    ]);
    ctx.fill(bell);
    ctx.strokeStyle = 'rgba(80,50,170,0.9)';
    ctx.lineWidth = 1.2;
    ctx.stroke(bell);
    // ribs and a glowing heart
    ctx.strokeStyle = 'rgba(255,240,255,0.45)';
    ctx.lineWidth = 1;
    for (const dx of [-12, -5, 5, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.3, 8);
      ctx.quadraticCurveTo(cx + dx, 16, cx + dx * 1.2, rim);
      ctx.stroke();
    }
    ctx.fillStyle = face === 'hurt' || face === 'dizzy' ? 'rgba(255,200,230,0.85)' : 'rgba(255,240,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(cx, 18, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    gloss(ctx, cx - 9, 10, 5, 2.4, -0.5, 0.8);
  });
}

/** Sniper Shrimp, after the sea creatures sheet: a curved, segmented red prawn with long
 *  antennae, little legs, a fan tail and one huge claw held forward (raised when it fires).
 *  Canvas 60 x 44, feet line at y = 42; faces right. */
export function paintShrimp(face: FruitFace, raised = false): HTMLCanvasElement {
  const SHELL: [number, string][] = [
    [0, '#ffb08a'],
    [0.5, '#e8442c'],
    [1, '#8a1a10'],
  ];
  return paintWorld(60, 44, (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // walking legs
    ctx.strokeStyle = '#a8281a';
    ctx.lineWidth = 1.3;
    for (let k = 0; k < 5; k++) {
      const x = 18 + k * 5;
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x + 2, 36);
      ctx.lineTo(x - 1, 42);
      ctx.stroke();
    }
    // the antennae, sweeping back over the body
    ctx.strokeStyle = '#c83a24';
    ctx.lineWidth = 0.9;
    for (const [dy, len] of [
      [0, 1],
      [3, 0.8],
    ]) {
      ctx.beginPath();
      ctx.moveTo(48, 18 + dy);
      ctx.bezierCurveTo(44, 2, 20 * len, -2, 4, 8 + dy);
      ctx.stroke();
    }
    // the fan tail
    const tail = new Path2D();
    tail.moveTo(10, 26);
    tail.lineTo(1, 20);
    tail.lineTo(2, 30);
    tail.lineTo(1, 38);
    tail.closePath();
    ctx.fillStyle = linear(ctx, 0, 0, 10, 0, SHELL);
    ctx.fill(tail);
    ctx.strokeStyle = '#4a0a06';
    ctx.lineWidth = 1;
    ctx.stroke(tail);
    // the curved body: segments arching from the tail up to the head
    for (let k = 0; k < 6; k++) {
      const x = 10 + k * 6.2;
      const y = 27 - Math.sin((k / 5) * Math.PI * 0.8) * 5;
      const r = 6 + k * 0.5;
      const seg = new Path2D();
      seg.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fillStyle = radial(ctx, x - 2, y - 3, 0.5, r * 1.3, SHELL);
      ctx.fill(seg);
      ctx.strokeStyle = '#4a0a06';
      ctx.lineWidth = 1;
      ctx.stroke(seg);
    }
    // the head with a rostrum spike forward
    const head = new Path2D();
    head.moveTo(38, 16);
    head.quadraticCurveTo(50, 12, 56, 18);
    head.lineTo(50, 22);
    head.quadraticCurveTo(46, 30, 38, 30);
    head.closePath();
    ctx.fillStyle = radial(ctx, 44, 16, 0.5, 14, SHELL);
    ctx.fill(head);
    ctx.stroke(head);
    gloss(ctx, 42, 17, 4, 1.6, -0.2, 0.8);
    // the eye: black bead with a glint (or shut, or spinning)
    if (face === 'dizzy') {
      ctx.strokeStyle = '#1a0806';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let t = 0; t < 8; t += 0.4) ctx.lineTo(47 + Math.cos(t) * t * 0.3, 18 + Math.sin(t) * t * 0.3);
      ctx.stroke();
    } else if (face === 'blink' || face === 'hurt') {
      ctx.strokeStyle = '#1a0806';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(45, 18);
      ctx.lineTo(49, 18);
      ctx.stroke();
    } else {
      ellipse(ctx, 47, 18, 2.4, 2.4);
      ctx.fillStyle = '#1a0806';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(46, 16.6, 1, 1);
    }
    // the big claw: forward at the jaw, or raised high to fire
    ctx.save();
    ctx.translate(raised ? 50 : 46, raised ? 30 : 28);
    ctx.rotate(raised ? -0.55 : -0.1);
    ctx.strokeStyle = '#4a0a06';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.stroke();
    ctx.strokeStyle = '#e8442c';
    ctx.lineWidth = 2;
    ctx.stroke();
    const claw = new Path2D();
    claw.moveTo(3, -4);
    claw.quadraticCurveTo(12, -9, 13, -2);
    claw.lineTo(9, -1);
    claw.lineTo(12, 3);
    claw.quadraticCurveTo(8, 7, 3, 4);
    claw.closePath();
    ctx.fillStyle = radial(ctx, 6, -3, 0.5, 10, SHELL);
    ctx.fill(claw);
    ctx.lineWidth = 1;
    ctx.stroke(claw);
    ctx.fillStyle = '#fff0e0';
    ctx.fillRect(10, -1.6, 2, 1.6);
    ctx.restore();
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
  // cel-shaded after the fight mockups: flat slate-blue tones lit from the upper left, a pale
  // counter-shaded belly, a thin navy line (not a heavy black outline), no glossy streak
  const INK = '#18223e';
  const HIDE: Tones = { light: '#9ab0d4', mid: '#5e74a2', dark: '#38486e', ink: INK };
  const FIN: Tones = { light: '#7a90bc', mid: '#46587e', dark: '#2a3858', ink: INK };
  const form = (ctx: Ctx, p: Path2D, x: number, y: number, size: number, t: Tones, line = 1.6) => cel(ctx, p, x, y, size, t, { shadow: 0.2, light: 0.14, line, texture: 0.35 });
  return paintWorld(260, 120, (ctx) => {
    const top = 22;
    const mid = 66;
    // tail fin (right) and the dorsal fin, behind the body
    const tail = new Path2D();
    tail.moveTo(214, mid - 4);
    tail.quadraticCurveTo(236, mid - 30, 254, mid - 52);
    tail.quadraticCurveTo(246, mid - 14, 242, mid + 2);
    tail.quadraticCurveTo(248, mid + 22, 254, mid + 40);
    tail.quadraticCurveTo(232, mid + 22, 214, mid + 10);
    tail.closePath();
    form(ctx, tail, 234, mid, 40, FIN);
    const dorsal = new Path2D();
    dorsal.moveTo(116, top + 8);
    dorsal.quadraticCurveTo(130, top - 22, 156, top - 20);
    dorsal.quadraticCurveTo(146, top - 4, 150, top + 12);
    dorsal.closePath();
    form(ctx, dorsal, 138, top - 4, 30, FIN);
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
    form(ctx, body, 110, mid, 120, HIDE, 1.8);
    ctx.save();
    ctx.clip(body);
    // the counter-shaded belly: a clean pale band along the underside, lit warm at its edge
    const belly = new Path2D();
    belly.moveTo(10, mid + 10);
    belly.bezierCurveTo(60, mid + 14, 140, mid + 16, 216, mid + 4);
    belly.lineTo(216, mid + 60);
    belly.lineTo(0, mid + 60);
    belly.closePath();
    ctx.fillStyle = '#dce4f2';
    ctx.fill(belly);
    ctx.fillStyle = '#b4c0d8';
    ctx.beginPath();
    ctx.ellipse(130, mid + 50, 110, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // faint speckle on the back
    ctx.fillStyle = 'rgba(30,40,80,0.3)';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc(30 + ((i * 53) % 170), top + 10 + ((i * 29) % 26), 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke(body);
    // the old pink X scar across its flank, as on the bosses sheet
    ctx.strokeStyle = '#d8a0b4';
    ctx.lineWidth = 2.6;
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
    const pec = new Path2D();
    pec.moveTo(96, mid + 22);
    pec.quadraticCurveTo(112, mid + 56, 132, mid + 58);
    pec.quadraticCurveTo(124, mid + 38, 122, mid + 24);
    pec.closePath();
    form(ctx, pec, 116, mid + 40, 30, FIN, 1.4);
    // the jaws: a toothy grin, or gaping wide when it roars
    const gape = face === 'shout' ? 18 : face === 'angry' ? 10 : face === 'dizzy' ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(14, mid + 10);
    ctx.quadraticCurveTo(40, mid + 6, 66, mid + 14);
    ctx.quadraticCurveTo(44, mid + 20 + gape, 18, mid + 14 + gape * 0.6);
    ctx.closePath();
    ctx.fillStyle = '#3a1020';
    ctx.fill();
    ctx.strokeStyle = INK;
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
      ctx.strokeStyle = INK;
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
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(ex - 11, ey - 13);
      ctx.lineTo(ex + 10, ey - 7);
      ctx.stroke();
    }
  });
}
