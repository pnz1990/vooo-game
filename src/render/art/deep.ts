// Challenger Deep characters: Anglerfish, Jellyfish and Sniper Shrimp, plus the shrimp's snap
// shot. Dark, glossy bodies picked out by their own bioluminescence: a cyan lure, a glowing bell.
import { ellipse, radial, type Ctx } from '../paint';
import type { FruitFace } from './fruits';
import { cel, ellipsePath, glint, type Tones } from './cel';
import { BPX, FINISH, sprite } from './finish';

/** Anglerfish. Canvas 76 x 64, belly line at y = 60. The art faces right; the lure glows on its own sprite. */
export function paintAngler(face: FruitFace, gape = false): HTMLCanvasElement {
  const INK = '#04061a';
  const HIDE: Tones = { light: '#6a7ac8', mid: '#2e3c7c', dark: '#141c48', ink: INK };
  const FIN: Tones = { light: '#4a5aa8', mid: '#24306a', dark: '#121a42', ink: INK };
  const DORSAL: Tones = { light: '#c0a8f0', mid: '#8a6ad0', dark: '#3e2a78', ink: INK };
  return sprite(76, 64, (ctx) => {
    const cx = 34;
    const cy = 36;
    // tail fin, with rays
    const tail = new Path2D();
    tail.moveTo(cx - 22, cy);
    tail.quadraticCurveTo(cx - 30, cy - 6, cx - 37, cy - 13);
    tail.quadraticCurveTo(cx - 32, cy, cx - 37, cy + 13);
    tail.quadraticCurveTo(cx - 30, cy + 6, cx - 22, cy);
    tail.closePath();
    cel(ctx, tail, cx - 30, cy, 16, FIN, { shadow: 0.25, light: 0.15, line: 0.9, texture: 0.3 });
    ctx.strokeStyle = 'rgba(120,140,220,0.45)';
    ctx.lineWidth = 0.5;
    for (const k of [-9, -4, 0, 4, 9]) {
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy);
      ctx.lineTo(cx - 35, cy + k);
      ctx.stroke();
    }
    // the lure's stalk, arching forward over the head (the light itself is a separate glow)
    ctx.lineCap = 'round';
    for (const [col, w] of [[INK, 2.6], ['#4a5a9a', 1.6], ['#7a8ac8', 0.5]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(cx + 2, cy - 20);
      ctx.quadraticCurveTo(cx + 18, cy - 36 - (w < 1 ? 0.6 : 0), cx + 30, cy - 26);
      ctx.stroke();
    }
    // a spiky violet dorsal fin, as on the sea creatures sheet
    const dorsal = new Path2D();
    dorsal.moveTo(cx - 18, cy - 14);
    for (let k = 0; k < 5; k++) {
      dorsal.quadraticCurveTo(cx - 17 + k * 6, cy - 24, cx - 16 + k * 6, cy - 30 + (k % 2) * 3);
      dorsal.quadraticCurveTo(cx - 14 + k * 6, cy - 24, cx - 13 + k * 6, cy - 19);
    }
    dorsal.closePath();
    cel(ctx, dorsal, cx - 4, cy - 24, 14, DORSAL, { shadow: 0.25, light: 0.25, line: 0.8, texture: 0 });
    // body: a big round head that is mostly mouth
    const body = ellipsePath(cx, cy, 26, 22);
    cel(ctx, body, cx, cy, 52, HIDE, { shadow: 0.16, light: 0.1, line: 1.1, texture: 0.4, seed: 9 });
    // mottling and a paler underside
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = 'rgba(90,110,180,0.35)';
    ctx.fill(ellipsePath(cx + 2, cy + 18, 24, 9));
    ctx.fillStyle = 'rgba(8,12,40,0.35)';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.ellipse(cx - 18 + ((i * 41) % 32), cy - 16 + ((i * 23) % 22), 1.6 + (i % 3) * 0.6, 1.2, i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // the jaw: open wide when it lunges, a toothy grin otherwise
    const jawOpen = gape ? 13 : 5;
    const jaw = new Path2D();
    jaw.moveTo(cx + 6, cy + 2);
    jaw.quadraticCurveTo(cx + 22, cy + 2 - jawOpen * 0.3, cx + 27, cy - 2);
    jaw.lineTo(cx + 27, cy + 2 + jawOpen);
    jaw.quadraticCurveTo(cx + 18, cy + 8 + jawOpen, cx + 6, cy + 6);
    jaw.closePath();
    ctx.fillStyle = '#05061a';
    ctx.fill(jaw);
    // the throat glows faintly with the lure's cyan
    ctx.save();
    ctx.clip(jaw);
    ctx.fillStyle = 'rgba(60,140,180,0.35)';
    ctx.fill(ellipsePath(cx + 10, cy + 4 + jawOpen * 0.4, 6, 2 + jawOpen * 0.3));
    ctx.restore();
    // a thick lower lip
    ctx.strokeStyle = HIDE.light;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx + 7, cy + 7);
    ctx.quadraticCurveTo(cx + 18, cy + 9 + jawOpen, cx + 27, cy + 3 + jawOpen);
    ctx.stroke();
    // needle teeth, top and bottom: translucent, lit on one side
    for (let i = 0; i < 5; i++) {
      const tx = cx + 9 + i * 4;
      const len = 5 - Math.abs(i - 2) * 0.6;
      for (const [y0, dir] of [[cy + 1 - i * 0.4, 1], [cy + 6 + jawOpen, -1]] as const) {
        const t = new Path2D();
        t.moveTo(tx, y0);
        t.quadraticCurveTo(tx + 1.2, y0 + dir * len * 0.6, tx + 1.8, y0 + dir * len);
        t.lineTo(tx + 3.2, y0);
        t.closePath();
        ctx.fillStyle = '#e8f4ff';
        ctx.fill(t);
        ctx.fillStyle = 'rgba(140,170,220,0.6)';
        ctx.beginPath();
        ctx.moveTo(tx + 1.8, y0 + dir * len);
        ctx.lineTo(tx + 3.2, y0);
        ctx.lineTo(tx + 2.2, y0);
        ctx.closePath();
        ctx.fill();
      }
    }
    // a pectoral fin and glowing photophores along the flank
    const pec = ellipsePath(cx - 6, cy + 8, 8, 4, 0.5);
    cel(ctx, pec, cx - 6, cy + 8, 12, FIN, { shadow: 0.25, light: 0.2, line: 0.7, texture: 0 });
    for (const [sx, sy, r] of [[-14, 4, 1.4], [-8, 10, 1.2], [-16, -4, 1.1], [-4, 14, 1.3], [-20, 6, 0.9]] as const) {
      const g = ctx.createRadialGradient(cx + sx, cy + sy, 0, cx + sx, cy + sy, r * 2.4);
      g.addColorStop(0, 'rgba(200,255,255,0.95)');
      g.addColorStop(0.4, 'rgba(110,240,255,0.6)');
      g.addColorStop(1, 'rgba(110,240,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx + sx - r * 2.4, cy + sy - r * 2.4, r * 4.8, r * 4.8);
    }
    glint(ctx, cx - 10, cy - 13, 6, 1.8, -0.3, 'rgba(180,200,255,0.55)');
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
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let t = 0; t < 10; t += 0.3) ctx.lineTo(ex + Math.cos(t) * t * 0.45, ey + Math.sin(t) * t * 0.45);
      ctx.stroke();
    } else if (face === 'blink' || face === 'hurt') {
      ctx.strokeStyle = '#b8f8ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey + 0.5);
      ctx.quadraticCurveTo(ex, ey + 1.6, ex + 4, ey + 0.5);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, 4.6, 4.2);
      ctx.fillStyle = '#c8fcff';
      ctx.fill();
      ellipse(ctx, ex + 1, ey + 0.5, 1.6, 2.6);
      ctx.fillStyle = '#06303a';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, ex - 1.4, ey - 1.6, 1.1, 0.9);
      ctx.fill();
      // the heavy brow ridge
      const brow = new Path2D();
      brow.moveTo(ex - 7.5, ey - 7.5);
      brow.quadraticCurveTo(ex, ey - 7, ex + 6.5, ey - 3.2);
      brow.lineTo(ex + 5.5, ey - 2);
      brow.quadraticCurveTo(ex - 1, ey - 5, ex - 7, ey - 5.6);
      brow.closePath();
      ctx.fillStyle = HIDE.dark;
      ctx.fill(brow);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.6;
      ctx.stroke(brow);
    }
  }, { ...FINISH.creature, ink: 0, rimColor: '#9ad8ff', rim: 0.55, shade: 0.35, shadeColor: '#020414', bounce: 0.22, bounceColor: '#4ad8ff' });
}

/** Jellyfish, after the sea creatures sheet: a translucent violet bell glowing from within, frilly
 *  arms and long fine tentacles; no face. Canvas 56 x 70: the bell at the top, tentacles to y = 70. */
export function paintJelly(face: FruitFace): HTMLCanvasElement {
  return sprite(56, 70, (ctx) => {
    const cx = 28;
    const rim = 28;
    // fine tentacles, drifting in a slow S, each with beads of light
    ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const x0 = cx - 16 + k * 5.3;
      ctx.strokeStyle = k % 2 ? 'rgba(200,170,255,0.7)' : 'rgba(170,150,240,0.65)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x0, rim);
      ctx.bezierCurveTo(x0 + 5, rim + 14, x0 - 5, rim + 26, x0 + 2, 68);
      ctx.stroke();
      ctx.fillStyle = 'rgba(240,220,255,0.8)';
      for (const t of [0.3, 0.55, 0.8]) {
        const u = 1 - t;
        const x = u * u * u * x0 + 3 * u * u * t * (x0 + 5) + 3 * u * t * t * (x0 - 5) + t * t * t * (x0 + 2);
        const y = u * u * u * rim + 3 * u * u * t * (rim + 14) + 3 * u * t * t * (rim + 26) + t * t * t * 68;
        ctx.beginPath();
        ctx.arc(x, y, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // frilly oral arms down the middle: ruffled ribbons, lit along one edge
    for (const dx of [-5, 0, 5]) {
      const arm = new Path2D();
      arm.moveTo(cx + dx - 2.5, rim);
      for (let y = rim; y < rim + 26; y += 2.5) arm.lineTo(cx + dx + Math.sin(y * 0.6) * 3.5, y + 1.2);
      arm.lineTo(cx + dx + 1, rim + 28);
      for (let y = rim + 26; y > rim; y -= 2.5) arm.lineTo(cx + dx + 2.5 + Math.sin(y * 0.6 + 1) * 2, y);
      arm.closePath();
      ctx.fillStyle = 'rgba(214,170,255,0.62)';
      ctx.fill(arm);
      ctx.strokeStyle = 'rgba(255,230,255,0.6)';
      ctx.lineWidth = 0.5;
      ctx.stroke(arm);
    }
    // the bell: a translucent dome with a scalloped rim and a glowing core
    const bell = new Path2D();
    bell.moveTo(cx - 22, rim);
    bell.bezierCurveTo(cx - 22, 2, cx + 22, 2, cx + 22, rim);
    for (let k = 0; k < 6; k++) bell.quadraticCurveTo(cx + 22 - k * 7.33 - 3.6, rim + 4, cx + 22 - (k + 1) * 7.33, rim);
    bell.closePath();
    // two translucent cel layers: the outer jelly, and the lit upper dome
    ctx.fillStyle = 'rgba(140,100,230,0.72)';
    ctx.fill(bell);
    ctx.save();
    ctx.clip(bell);
    ctx.fillStyle = 'rgba(200,160,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(cx - 3, 14, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244,226,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(cx - 8, 10, 9, 5.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // a thicker translucent rim band, and the inner bell showing through
    ctx.strokeStyle = 'rgba(100,60,200,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 21, rim - 1);
    ctx.quadraticCurveTo(cx, rim + 2, cx + 21, rim - 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,255,0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - 15, rim - 2);
    ctx.bezierCurveTo(cx - 15, 10, cx + 15, 10, cx + 15, rim - 2);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(70,40,160,0.85)';
    ctx.lineWidth = 0.9;
    ctx.stroke(bell);
    // ribs and a glowing heart: four gonads in a clover, as real moon jellies have
    ctx.strokeStyle = 'rgba(255,240,255,0.42)';
    ctx.lineWidth = 0.7;
    for (const dx of [-12, -5, 5, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.3, 8);
      ctx.quadraticCurveTo(cx + dx, 16, cx + dx * 1.2, rim);
      ctx.stroke();
    }
    const hot = face === 'hurt' || face === 'dizzy';
    for (const [ox, oy] of [[-3, -1.6], [3, -1.6], [-3, 1.6], [3, 1.6]] as const) {
      const g = ctx.createRadialGradient(cx + ox, 18 + oy, 0, cx + ox, 18 + oy, 3.2);
      g.addColorStop(0, hot ? 'rgba(255,230,240,0.95)' : 'rgba(255,250,255,0.95)');
      g.addColorStop(1, hot ? 'rgba(255,140,200,0)' : 'rgba(220,180,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx + ox, 18 + oy, 3.2, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    glint(ctx, cx - 10, 9, 4.4, 1.8, -0.6, 'rgba(255,255,255,0.85)');
    glint(ctx, cx - 4, 6.4, 1, 0.7, 0, 'rgba(255,255,255,0.9)');
  }, { ink: 0, rim: 0.35, rimW: 0.6, rimColor: '#ffffff', shade: 0, bounce: 0, grain: 0.03 });
}

/** Sniper Shrimp, after the sea creatures sheet: a curved, segmented red prawn with long
 *  antennae, little legs, a fan tail and one huge claw held forward (raised when it fires).
 *  Canvas 60 x 44, feet line at y = 42; faces right. */
export function paintShrimp(face: FruitFace, raised = false): HTMLCanvasElement {
  const INK = '#4a0a06';
  const SHELL: Tones = { light: '#ffb08a', mid: '#e8442c', dark: '#9a1e14', ink: INK };
  const SHELL_B: Tones = { light: '#ff9a7a', mid: '#d43a26', dark: '#8a1a10', ink: INK };
  return sprite(60, 44, (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // walking legs: thin jointed stalks, the far ones darker
    for (let k = 0; k < 5; k++) {
      const x = 18 + k * 5;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x + 2, 36);
      ctx.lineTo(x - 1, 42);
      ctx.stroke();
      ctx.strokeStyle = k % 2 ? '#c03420' : '#e05a3a';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    // the antennae, sweeping back over the body
    ctx.strokeStyle = '#c83a24';
    ctx.lineWidth = 0.7;
    for (const [dy, len] of [
      [0, 1],
      [3, 0.8],
    ]) {
      ctx.beginPath();
      ctx.moveTo(48, 18 + dy);
      ctx.bezierCurveTo(44, 2, 20 * len, -2, 4, 8 + dy);
      ctx.stroke();
    }
    // the fan tail: three lobed blades
    for (const [ty, rot] of [[20, -0.35], [29, 0], [38, 0.35]] as const) {
      const blade = new Path2D();
      blade.moveTo(10, 27);
      blade.quadraticCurveTo(4, ty - 4, 0.6, ty);
      blade.quadraticCurveTo(4, ty + 3, 10, 28);
      blade.closePath();
      cel(ctx, blade, 5, (ty + 27) / 2, 8, SHELL_B, { shadow: 0.3 + rot * 0.2, light: 0.2, line: 0.6, texture: 0 });
    }
    // the curved body: segments arching from the tail up to the head, overlapping like armour
    for (let k = 0; k < 6; k++) {
      const x = 10 + k * 6.2;
      const y = 27 - Math.sin((k / 5) * Math.PI * 0.8) * 5;
      const r = 6 + k * 0.5;
      const seg = ellipsePath(x, y, r, r * 0.85);
      cel(ctx, seg, x, y, r * 2, k % 2 ? SHELL : SHELL_B, { shadow: 0.2, light: 0.16, line: 0.8, texture: 0 });
      // the segment's lit leading edge
      ctx.strokeStyle = 'rgba(255,210,180,0.7)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, Math.PI * 1.15, Math.PI * 1.6);
      ctx.stroke();
    }
    // the head with a rostrum spike forward
    const head = new Path2D();
    head.moveTo(38, 16);
    head.quadraticCurveTo(50, 12, 56, 18);
    head.lineTo(50, 22);
    head.quadraticCurveTo(46, 30, 38, 30);
    head.closePath();
    cel(ctx, head, 46, 21, 16, SHELL, { shadow: 0.2, light: 0.18, line: 0.9, texture: 0 });
    glint(ctx, 42.5, 17, 3.6, 1.2, -0.2, 'rgba(255,240,225,0.85)');
    // the eye: a bead on a short stalk, with a glint (or shut, or spinning)
    if (face === 'dizzy') {
      ctx.strokeStyle = '#1a0806';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let t = 0; t < 8; t += 0.3) ctx.lineTo(47 + Math.cos(t) * t * 0.3, 18 + Math.sin(t) * t * 0.3);
      ctx.stroke();
    } else if (face === 'blink' || face === 'hurt') {
      ctx.strokeStyle = '#1a0806';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(45, 18);
      ctx.quadraticCurveTo(47, 19, 49, 18);
      ctx.stroke();
    } else {
      ellipse(ctx, 47, 18, 2.4, 2.4);
      ctx.fillStyle = '#1a0806';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, 46.2, 17.1, 0.75, 0.65);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,140,110,0.7)';
      ellipse(ctx, 47.6, 19.2, 0.9, 0.5);
      ctx.fill();
    }
    // the big claw: forward at the jaw, or raised high to fire
    ctx.save();
    ctx.translate(raised ? 50 : 46, raised ? 30 : 28);
    ctx.rotate(raised ? -0.55 : -0.1);
    const arm = new Path2D();
    arm.roundRect(-4.5, -1.7, 9, 3.4, 1.7);
    cel(ctx, arm, 0, 0, 5, SHELL_B, { shadow: 0.3, light: 0.2, line: 0.6, texture: 0 });
    const claw = new Path2D();
    claw.moveTo(3, -4);
    claw.quadraticCurveTo(12, -9, 13, -2);
    claw.lineTo(9, -1);
    claw.lineTo(12, 3);
    claw.quadraticCurveTo(8, 7, 3, 4);
    claw.closePath();
    cel(ctx, claw, 8, -1, 12, SHELL, { shadow: 0.2, light: 0.2, line: 0.8, texture: 0 });
    ctx.fillStyle = '#fff0e0';
    ctx.fillRect(10, -1.6, 2, 1.6);
    glint(ctx, 6.4, -3.6, 2, 0.8, -0.3, 'rgba(255,240,225,0.85)');
    ctx.restore();
  }, FINISH.creature);
}

/** The snap shot: a hard little cavitation bubble with a bright core. Canvas 24 x 24. */
export function paintSnapShot(): HTMLCanvasElement {
  return sprite(24, 24, (ctx) => {
    ellipse(ctx, 12, 12, 10, 10);
    ctx.fillStyle = radial(ctx, 10, 10, 1, 12, [
      [0, 'rgba(255,255,255,1)'],
      [0.35, 'rgba(180,246,255,0.92)'],
      [0.8, 'rgba(80,170,255,0.4)'],
      [1, 'rgba(60,140,255,0.15)'],
    ]);
    ctx.fill();
    // a shock ring and a crescent of refraction
    ctx.strokeStyle = 'rgba(230,252,255,0.95)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(12, 12, 7.6, Math.PI * 0.15, Math.PI * 0.7);
    ctx.stroke();
    glint(ctx, 8.6, 8.4, 2.4, 1.2, -0.7, 'rgba(255,255,255,0.95)');
  }, { ink: 0, rim: 0, shade: 0, bounce: 0, grain: 0 });
}

/** The Abyssal Great White Shark. Canvas 260 x 120, belly at y = 116; faces left like every boss. */
export function paintSharkBoss(face: FruitFace): HTMLCanvasElement {
  // cel-shaded after the fight mockups: flat slate-blue tones lit from the upper left, a pale
  // counter-shaded belly, a thin navy line (not a heavy black outline), no glossy streak
  const INK = '#18223e';
  const HIDE: Tones = { light: '#9ab0d4', mid: '#5e74a2', dark: '#38486e', ink: INK };
  const FIN: Tones = { light: '#7a90bc', mid: '#46587e', dark: '#2a3858', ink: INK };
  const form = (ctx: Ctx, p: Path2D, x: number, y: number, size: number, t: Tones, line = 1.6) => cel(ctx, p, x, y, size, t, { shadow: 0.2, light: 0.14, line, texture: 0.35 });
  return sprite(260, 120, (ctx) => {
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
  }, FINISH.boss, BPX);
}
