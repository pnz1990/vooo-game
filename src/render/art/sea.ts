// Bubble Bottom Bay characters: Gummy Crabs, Puffers, Sea Urchins and King Neptune Sponge, plus
// the king's water jets and bubbles. Translucent gummy shapes lit from above by the sea surface.
import { ellipse, linear, mix, paintWorld, radial, type Ctx } from '../paint';
import { paintFace, type FruitFace } from './fruits';
import { blob, cel, ellipsePath, glint, type Tones } from './cel';
import { BPX, FINISH, sprite } from './finish';

/** Stalk eyes for the sea creatures: round white eyes with a pupil, angry or dizzy or shut. */
function stalkEye(ctx: Ctx, x: number, y: number, r: number, face: FruitFace, look: number, side: number, lid = '#c83a24', ink = '#3a0e08'): void {
  const ball = ellipsePath(x, y, r, r);
  if (face === 'blink' || face === 'happy') {
    cel(ctx, ball, x, y, r * 2, { light: mix(lid, '#ffffff', 0.35), mid: lid, dark: mix(lid, '#200818', 0.4), ink }, { shadow: 0.2, light: 0.2, line: 0.7, texture: 0 });
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.9, r * 0.28);
    ctx.beginPath();
    ctx.arc(x, y + (face === 'happy' ? 1 : 0), r * 0.6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    return;
  }
  cel(ctx, ball, x, y, r * 2, { light: '#ffffff', mid: '#fff8ec', dark: '#c8c4d8', ink }, { shadow: 0.18, light: 0, line: 0.7, texture: 0 });
  if (face === 'dizzy') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let t = 0; t < 10; t += 0.3) ctx.lineTo(x + Math.cos(t) * t * r * 0.08, y + Math.sin(t) * t * r * 0.08);
    ctx.stroke();
    return;
  }
  ellipse(ctx, x + look * r * 0.3, y + r * 0.1, r * 0.52, r * 0.58);
  ctx.fillStyle = '#1a0a10';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, x + look * r * 0.3 - r * 0.18, y - r * 0.12, r * 0.18, r * 0.16);
  ctx.fill();
  ellipse(ctx, x + look * r * 0.3 + r * 0.16, y + r * 0.34, r * 0.08, r * 0.08);
  ctx.fill();
  if (face === 'angry' || face === 'shout' || face === 'hurt') {
    // a lid slanting down toward the middle
    ctx.save();
    ctx.clip(ball);
    ctx.fillStyle = lid;
    ctx.beginPath();
    ctx.moveTo(x - r - 0.5, y - r * (side > 0 ? 0.05 : 0.95));
    ctx.lineTo(x + r + 0.5, y - r * (side > 0 ? 0.95 : 0.05));
    ctx.lineTo(x + r + 0.5, y - r - 1);
    ctx.lineTo(x - r - 0.5, y - r - 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.7, r * 0.2);
    ctx.beginPath();
    ctx.moveTo(x - r - 0.3, y - r * (side > 0 ? 0.05 : 0.95));
    ctx.lineTo(x + r + 0.3, y - r * (side > 0 ? 0.95 : 0.05));
    ctx.stroke();
  }
}

/** A tapered jointed limb: thick at the root, fine at the tip, with a lit upper edge. */
function limb(ctx: Ctx, pts: [number, number][], w0: number, w1: number, t: Tones): void {
  const n = pts.length;
  const L: [number, number][] = [];
  const R: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
    L.push([pts[i][0] - (dy / len) * w, pts[i][1] + (dx / len) * w]);
    R.push([pts[i][0] + (dy / len) * w, pts[i][1] - (dx / len) * w]);
  }
  const p = new Path2D();
  p.moveTo(L[0][0], L[0][1]);
  for (const q of L.slice(1)) p.lineTo(q[0], q[1]);
  for (const q of R.reverse()) p.lineTo(q[0], q[1]);
  p.closePath();
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  cel(ctx, p, (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, w0 * 2.2, t, { shadow: 0.3, light: 0.25, line: 0.6, texture: 0 });
  // joints
  for (let i = 1; i < n - 1; i++) {
    ctx.fillStyle = t.dark;
    ctx.beginPath();
    ctx.arc(pts[i][0], pts[i][1], (w0 + w1) * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Gummy Crab, after the sea creatures sheet: a glossy orange-red shell, eyes on stalks, jointed
 *  legs and big pincers held up. Canvas 60 x 40, feet line at y = 38. */
export function paintCrab(face: FruitFace): HTMLCanvasElement {
  const SHELL: Tones = { light: '#ffb07a', mid: '#f0603a', dark: '#a8281c', ink: '#4a0e08' };
  const LEG: Tones = { light: '#ff9a6a', mid: '#e0502e', dark: '#9a2414', ink: '#4a0e08' };
  return sprite(60, 40, (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // legs: three a side, each a thigh up and a shin down to a point
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x0 = 30 + side * (7 + i * 4);
        const kx = x0 + side * (8 + i * 1.5);
        const ky = 21 - i * 0.5;
        const fx = x0 + side * (12 + i * 2.5);
        limb(ctx, [[x0, 26], [kx, ky], [fx, 38]], 3.4, 1, LEG);
      }
    }
    // the arms and pincers, raised
    for (const side of [-1, 1]) {
      const cx = 30 + side * 21;
      limb(ctx, [[30 + side * 12, 24], [30 + side * 18, 19], [cx, 15]], 3.8, 2.6, LEG);
      // the claw: a fat palm with a fixed finger and a hinged one, gaping
      ctx.save();
      ctx.translate(cx, 11);
      ctx.scale(side, 1);
      const claw = new Path2D();
      claw.moveTo(-4, 5);
      claw.quadraticCurveTo(-7, -1, -2, -6);
      claw.quadraticCurveTo(4, -10, 8, -6);
      claw.lineTo(3, -3);
      claw.quadraticCurveTo(1, 0, 6, 1);
      claw.quadraticCurveTo(7, 5, 2, 6);
      claw.closePath();
      cel(ctx, claw, 0, -1, 12, SHELL, { shadow: 0.22, light: 0.18, line: 0.9, texture: 0 });
      // the serrated inner edge
      ctx.strokeStyle = SHELL.light;
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        ctx.moveTo(3.4 + k * 1.2, -3.4 + k * 0.6);
        ctx.lineTo(4 + k * 1.2, -2.4 + k * 0.6);
      }
      ctx.stroke();
      glint(ctx, -2, -3, 2, 0.9, -0.6, 'rgba(255,240,220,0.85)');
      ctx.restore();
    }
    // the shell: a broad dome with a scalloped rim
    const shell = new Path2D();
    shell.moveTo(12, 28);
    shell.quadraticCurveTo(12, 14, 30, 14);
    shell.quadraticCurveTo(48, 14, 48, 28);
    for (let k = 0; k <= 4; k++) shell.quadraticCurveTo(48 - k * 9 - 4.5, 34, 48 - (k + 1) * 9, 30);
    shell.closePath();
    cel(ctx, shell, 30, 22, 30, SHELL, { shadow: 0.18, light: 0.1, line: 1, texture: 0.35, seed: 6 });
    // shell bumps: lit studs with a shaded underside, and a darker band along the rim
    ctx.save();
    ctx.clip(shell);
    ctx.fillStyle = 'rgba(120,20,16,0.4)';
    ctx.beginPath();
    ctx.moveTo(10, 27);
    ctx.quadraticCurveTo(30, 24, 50, 27);
    ctx.lineTo(50, 36);
    ctx.lineTo(10, 36);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    for (const [bx, by] of [[22, 20], [30, 18], [38, 20], [26, 24.5], [34, 24.5]] as const) {
      ctx.fillStyle = SHELL.dark;
      ctx.beginPath();
      ctx.arc(bx + 0.4, by + 0.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffc8a0';
      ctx.beginPath();
      ctx.arc(bx - 0.2, by - 0.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    glint(ctx, 21, 17.4, 5, 1.6, -0.3, 'rgba(255,240,225,0.85)');
    // a little mouth under the rim
    ctx.strokeStyle = SHELL.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    if (face === 'shout' || face === 'hurt') {
      const m = ellipsePath(30, 30, 2.4, 1.8);
      ctx.fillStyle = '#4a0a10';
      ctx.fill(m);
      ctx.stroke(m);
    } else {
      ctx.arc(30, face === 'happy' ? 27.5 : 31.5, 2.6, face === 'happy' ? 0.2 : Math.PI * 1.2, face === 'happy' ? Math.PI - 0.2 : Math.PI * 1.8);
      ctx.stroke();
    }
    // eyes on stalks
    for (const side of [-1, 1]) {
      const ex = 30 + side * 6;
      limb(ctx, [[30 + side * 4, 16], [ex, 8]], 2.6, 1.8, LEG);
      stalkEye(ctx, ex, 6, 3.6, face, 0.4, side, '#d8482c', SHELL.ink);
    }
  }, FINISH.creature);
}

function spikes(ctx: Ctx, cx: number, cy: number, r: number, len: number, n: number, color: string, width: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const bx = cx + ux * r * 0.8;
    const by = cy + uy * r * 0.8;
    const p = new Path2D();
    p.moveTo(bx - uy * width, by + ux * width);
    p.lineTo(cx + ux * (r + len), cy + uy * (r + len));
    p.lineTo(bx + uy * width, by - ux * width);
    p.closePath();
    ctx.fillStyle = color;
    ctx.fill(p);
    // the lit side of each spine
    ctx.fillStyle = 'rgba(255,255,240,0.35)';
    const q = new Path2D();
    q.moveTo(bx - uy * width, by + ux * width);
    q.lineTo(cx + ux * (r + len), cy + uy * (r + len));
    q.lineTo(bx, by);
    q.closePath();
    if (ux + uy < 0) ctx.fill(q);
  }
}

/** Puffer. Canvas 64 x 60, centred; puffed it is a round spiky ball. */
export function paintPuffer(face: FruitFace, puffed = false): HTMLCanvasElement {
  const BODY: Tones = { light: '#b8f0e0', mid: '#5ac4b8', dark: '#2a7a80', ink: '#123a3c' };
  const FIN: Tones = { light: '#fff6b0', mid: '#f0c850', dark: '#b88a28', ink: '#5a3a10' };
  return sprite(64, 60, (ctx) => {
    const cx = 32;
    const cy = 30;
    const rx = puffed ? 22 : 20;
    const ry = puffed ? 22 : 15;
    // tail fin behind (the art faces right), with rays
    const tail = new Path2D();
    tail.moveTo(cx - rx + 3, cy);
    tail.quadraticCurveTo(cx - rx - 8, cy - 4, cx - rx - 12, cy - 10);
    tail.quadraticCurveTo(cx - rx - 8, cy, cx - rx - 12, cy + 10);
    tail.quadraticCurveTo(cx - rx - 8, cy + 4, cx - rx + 3, cy);
    tail.closePath();
    cel(ctx, tail, cx - rx - 5, cy, 14, FIN, { shadow: 0.24, light: 0.2, line: 0.8, texture: 0 });
    ctx.strokeStyle = FIN.dark;
    ctx.lineWidth = 0.5;
    for (const k of [-6, -2, 2, 6]) {
      ctx.beginPath();
      ctx.moveTo(cx - rx + 1, cy);
      ctx.lineTo(cx - rx - 10, cy + k * 1.3);
      ctx.stroke();
    }
    // spines: short when calm, long when it puffs up (teal, as on the sea creatures sheet)
    spikes(ctx, cx, cy, rx, puffed ? 8 : 3, puffed ? 18 : 14, '#2e7c7c', puffed ? 1.8 : 1.2);
    const body = ellipsePath(cx, cy, rx, ry);
    cel(ctx, body, cx, cy, rx * 2, BODY, { shadow: 0.16, light: 0.1, line: 1.1, texture: 0.3, seed: 2 });
    // pale belly and spots
    ctx.save();
    ctx.clip(body);
    const belly = ellipsePath(cx + 2, cy + ry * 0.72, rx * 0.92, ry * 0.56);
    ctx.fillStyle = '#fbf2d2';
    ctx.fill(belly);
    ctx.fillStyle = 'rgba(200,180,140,0.55)';
    ctx.fill(ellipsePath(cx + 6, cy + ry * 0.9, rx * 0.8, ry * 0.4));
    ctx.fillStyle = 'rgba(20,80,80,0.42)';
    for (const [sx, sy, sr] of [[-10, -8, 2.2], [-2, -12, 2], [8, -9, 1.8], [-12, 2, 2], [-4, -4, 1.4]] as const) {
      ellipse(ctx, cx + sx, cy + sy * (ry / 15), sr, sr * 0.9);
      ctx.fill();
    }
    ctx.restore();
    // a side fin
    const fin = ellipsePath(cx - 2, cy + 3, 7, 4, 0.6);
    cel(ctx, fin, cx - 2, cy + 3, 10, FIN, { shadow: 0.25, light: 0.2, line: 0.7, texture: 0 });
    glint(ctx, cx - 8, cy - ry * 0.62, 5, 2, -0.3, 'rgba(255,255,255,0.85)');
    // big round eyes and a little mouth
    for (const [ex, er] of [
      [cx + 4, 5.6],
      [cx + 14, 4.6],
    ] as [number, number][])
      stalkEye(ctx, ex, cy - 4, er, face, 0.5, ex > cx + 8 ? 1 : -1, '#2a7a78', BODY.ink);
    ctx.strokeStyle = BODY.ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (puffed || face === 'shout') {
      const m = ellipsePath(cx + 16, cy + 5, 2.4, 2.8);
      ctx.fillStyle = '#5a2030';
      ctx.fill(m);
      ctx.stroke(m);
    } else {
      ctx.arc(cx + 15, cy + 3, 2.4, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  }, FINISH.creature);
}

/** Sea Urchin, after the sea creatures sheet: a near-black spiny ball whose long spines glow violet
 *  at the tips; no face. Canvas 60 x 52, base at y = 50. */
export function paintUrchin(face: FruitFace): HTMLCanvasElement {
  const BODY: Tones = { light: '#5a4a72', mid: '#2e2440', dark: '#140e20', ink: '#05040a' };
  return sprite(60, 52, (ctx) => {
    const cx = 30;
    const cy = 32;
    const r = 13;
    const hurt = face === 'hurt' || face === 'dizzy';
    const tipCol = hurt ? '#ffd0e8' : '#c8a0ff';
    const midCol = hurt ? '#ff8ab8' : '#6a3ab8';
    // the long spines: tapered needles, dark at the root, glowing toward the tip; back row first
    for (const row of [0, 1]) {
      for (let i = row; i < 30; i += 2) {
        const a = Math.PI * (1.02 + (i / 29) * 0.96) + Math.sin(i * 7.1) * 0.04;
        const len = 9 + ((i * 37) % 7) + (i % 3 === 0 ? 4 : 0) - row * 1.5;
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const x0 = cx + ux * r * 0.7;
        const y0 = cy + uy * r * 0.7;
        const x1 = cx + ux * (r + len);
        const y1 = cy + uy * (r + len);
        const w = row ? 1.1 : 0.9;
        const p = new Path2D();
        p.moveTo(x0 - uy * w, y0 + ux * w);
        p.lineTo(x1, y1);
        p.lineTo(x0 + uy * w, y0 - ux * w);
        p.closePath();
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, row ? '#1e1630' : '#120c1c');
        g.addColorStop(0.55, midCol);
        g.addColorStop(1, tipCol);
        ctx.fillStyle = g;
        ctx.fill(p);
      }
    }
    // short spines down the sides to the ground
    ctx.fillStyle = '#2a2034';
    for (const a of [0.15, 0.4, Math.PI - 0.15, Math.PI - 0.4]) {
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      const p = new Path2D();
      p.moveTo(cx + ux * r - uy, cy + uy * r + ux);
      p.lineTo(cx + ux * (r + 7), cy + uy * (r + 5));
      p.lineTo(cx + ux * r + uy, cy + uy * r - ux);
      p.closePath();
      ctx.fill(p);
    }
    // the body: a dark, slightly flattened ball, with rows of tubercles catching violet light
    const body = ellipsePath(cx, cy + 2, r + 2, r);
    cel(ctx, body, cx, cy + 2, r * 2, BODY, { shadow: 0.2, light: 0.14, line: 0.9, texture: 0.3 });
    ctx.save();
    ctx.clip(body);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const x = cx - 11 + i * 3.6 + (row % 2) * 1.8;
        const y = cy - 6 + row * 4.5;
        ctx.fillStyle = 'rgba(150,110,230,0.55)';
        ctx.beginPath();
        ctx.arc(x, y, 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(230,210,255,0.6)';
        ctx.beginPath();
        ctx.arc(x - 0.3, y - 0.3, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    glint(ctx, cx - 6, cy - 5, 3.6, 1.4, -0.4, 'rgba(220,200,255,0.55)');
  }, { ...FINISH.creature, ink: 0, rimColor: '#c8a8ff', rim: 0.4 });
}

/** King Neptune Sponge. Canvas 172 x 180, feet at y = 176: a sea-sponge king with a coral crown,
 *  a kelp beard and a trident. */
export function paintSpongeBoss(face: FruitFace): HTMLCanvasElement {
  // After the fight mockup, but his own design: not a block but a great lumpy barrel sponge in
  // ochre gold, riddled with deep pores, its rim crowned with branching coral around a pearl.
  // Cel-shaded in flat tones with a thin umber line, lit from the upper left. His lobed arms
  // grow out of him (one gripping the trident), so the boss rig shows no loose fists.
  const INK = '#5a3a14';
  const BODY: Tones = { light: '#ffe48a', mid: '#e8b840', dark: '#b07c22', ink: INK };
  const LOBE: Tones = { light: '#f8d470', mid: '#d8a232', dark: '#9a6a1c', ink: INK };
  const CORAL: Tones = { light: '#ffb08a', mid: '#f06a44', dark: '#b03a28', ink: '#5a1a10' };
  const KELP: Tones = { light: '#a8c860', mid: '#6a9a3a', dark: '#3e6a2a', ink: '#24401a' };
  const GOLD: Tones = { light: '#fff0a8', mid: '#e8b848', dark: '#a8701a', ink: '#5a3a10' };
  const form = (ctx: Ctx, p: Path2D, x: number, y: number, size: number, t: Tones, line = 1.6) => cel(ctx, p, x, y, size, t, { shadow: 0.22, light: 0.15, line, texture: 0.4 });
  return sprite(172, 180, (ctx) => {
    ellipse(ctx, 86, 174, 60, 7);
    ctx.fillStyle = 'rgba(0,30,50,0.25)';
    ctx.fill();
    // ---- the trident, held upright on his right
    ctx.lineCap = 'round';
    const shaft = new Path2D();
    shaft.roundRect(146, 26, 6, 150, 3);
    form(ctx, shaft, 149, 100, 8, GOLD, 1.3);
    const head = new Path2D();
    head.moveTo(134, 8);
    head.lineTo(138, 8);
    head.lineTo(138, 26);
    head.quadraticCurveTo(149, 34, 160, 26);
    head.lineTo(160, 8);
    head.lineTo(164, 8);
    head.lineTo(164, 28);
    head.quadraticCurveTo(149, 42, 134, 28);
    head.closePath();
    form(ctx, head, 149, 24, 16, GOLD, 1.3);
    form(ctx, blob([[147, 2], [151, 2], [152, 30], [146, 30]]), 149, 16, 8, GOLD, 1.2);
    // ---- stubby feet: two lobes of sponge
    for (const fx of [66, 106]) form(ctx, blob([[fx - 16, 176], [fx - 14, 156], [fx + 10, 154], [fx + 16, 176]]), fx, 166, 24, LOBE, 1.6);
    // ---- the far arm, behind
    form(ctx, blob([[132, 84], [150, 92], [154, 112], [140, 116], [130, 100]]), 142, 102, 30, LOBE);
    // ---- the body: a lumpy barrel, wider at the hips, its rim a ragged crater
    const body = blob([
      [36, 56], [58, 44], [86, 48], [114, 42], [138, 56],
      [146, 92], [140, 132], [118, 160], [86, 164], [54, 160], [32, 134], [26, 94],
    ]);
    form(ctx, body, 86, 104, 120, BODY, 2.2);
    ctx.save();
    ctx.clip(body);
    // pores: dark wells with a lit lower lip, smaller toward the edges
    const pores: [number, number, number][] = [
      [44, 74, 6], [126, 70, 5], [36, 120, 7], [138, 116, 6], [58, 146, 5], [112, 148, 6],
      [132, 96, 4], [42, 98, 4], [70, 134, 3.5], [100, 136, 4], [126, 136, 3], [52, 62, 3],
    ];
    for (const [x, y, r] of pores) {
      ctx.fillStyle = '#7a4e14';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a2e0c';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.2, y - r * 0.2, r * 0.6, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,170,0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 1.15, 0, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    // the shaded right flank and the dark mouth of the crater
    ctx.fillStyle = 'rgba(110,60,20,0.22)';
    ctx.beginPath();
    ctx.ellipse(150, 110, 34, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const crater = blob([[50, 54], [86, 46], [122, 52], [112, 62], [86, 60], [60, 62]]);
    form(ctx, crater, 86, 56, 20, { light: '#a8742a', mid: '#7a4e14', dark: '#4a2e0c', ink: INK }, 1.4);
    // ---- the face, low and broad
    paintFace(ctx, { cx: 86, cy: 100, scale: 2.1, face, look: 0.3, mouth: 'grr' });
    // ---- a beard of kelp hanging from the chin
    for (const [bx, len, lean] of [[68, 26, -4], [80, 34, -2], [92, 34, 2], [104, 26, 4]] as [number, number, number][]) {
      const k = new Path2D();
      k.moveTo(bx - 5, 124);
      k.quadraticCurveTo(bx - 7 + lean, 124 + len * 0.6, bx + lean, 124 + len);
      k.quadraticCurveTo(bx + 7 + lean, 124 + len * 0.6, bx + 5, 124);
      k.closePath();
      form(ctx, k, bx, 124 + len / 2, 12, KELP, 1.2);
    }
    // ---- the near arm, a lobe reaching across to the trident shaft
    form(ctx, blob([[30, 90], [44, 98], [36, 124], [22, 122], [18, 104]]), 30, 108, 28, LOBE);
    form(ctx, blob([[124, 100], [144, 96], [154, 104], [148, 116], [128, 114]]), 140, 106, 22, LOBE, 1.5);
    // ---- the crown: branching coral around a pearl in a scallop shell
    const branch = (x: number, y: number, a: number, len: number, wd: number, depth: number) => {
      const x1 = x + Math.sin(a) * len;
      const y1 = y - Math.cos(a) * len;
      for (const [col, extra] of [[CORAL.ink, 2.2], [CORAL.mid, 0], [CORAL.light, -wd * 0.6]] as [string, number][]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1, wd + extra);
        ctx.beginPath();
        ctx.moveTo(x - (extra < 0 ? 1 : 0), y);
        ctx.lineTo(x1 - (extra < 0 ? 1 : 0), y1);
        ctx.stroke();
      }
      if (depth > 0) {
        branch(x1, y1, a - 0.45, len * 0.7, wd * 0.75, depth - 1);
        branch(x1, y1, a + 0.45, len * 0.7, wd * 0.75, depth - 1);
      }
    };
    for (const [x, a] of [[54, -0.4], [70, -0.15], [102, 0.15], [118, 0.4]] as [number, number][]) branch(x, 52, a, 16, 6, 2);
    const shell = new Path2D();
    shell.moveTo(72, 50);
    shell.quadraticCurveTo(86, 26, 100, 50);
    shell.closePath();
    form(ctx, shell, 86, 42, 18, { light: '#ffd8c0', mid: '#f0a080', dark: '#c06a50', ink: '#6a2a1a' }, 1.4);
    form(ctx, ellipsePath(86, 44, 6.5, 6.5), 86, 44, 12, { light: '#ffffff', mid: '#f0eafa', dark: '#b8a8c8', ink: '#5a4a6a' }, 1.1);
    glint(ctx, 84, 42, 2, 1.4);
  }, FINISH.boss, BPX);
}

/** A water jet: a streaming cone of white water. Canvas 72 x 32, flowing to the right. */
export function paintJet(): HTMLCanvasElement {
  return sprite(72, 32, (ctx) => {
    const cone = new Path2D();
    cone.moveTo(0, 12);
    cone.quadraticCurveTo(40, 2, 70, 9);
    cone.quadraticCurveTo(62, 16, 70, 23);
    cone.quadraticCurveTo(40, 30, 0, 20);
    cone.closePath();
    ctx.fillStyle = linear(ctx, 0, 0, 72, 0, [[0, 'rgba(120,220,250,0.08)'], [0.5, 'rgba(150,230,255,0.6)'], [1, 'rgba(220,250,255,0.95)']]);
    ctx.fill(cone);
    // a deeper core of blue water along the lower half, and the frothing white upper edge
    ctx.save();
    ctx.clip(cone);
    ctx.fillStyle = linear(ctx, 0, 0, 72, 0, [[0, 'rgba(40,140,210,0)'], [0.7, 'rgba(40,150,220,0.4)'], [1, 'rgba(60,170,230,0.5)']]);
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.quadraticCurveTo(40, 18, 72, 17);
    ctx.lineTo(72, 32);
    ctx.lineTo(0, 32);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // streaks of rushing water
    ctx.lineCap = 'round';
    for (const [y0, y1, w, a] of [[13, 12, 1.8, 0.85], [16, 15.6, 0.9, 0.6], [19, 20, 0.8, 0.5]] as const) {
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(14 + (y0 - 13) * 3, y0);
      ctx.quadraticCurveTo(44, y0 - 4 + (y0 - 13) * 0.6, 66, y1);
      ctx.stroke();
    }
    // spray: droplets flung off the cone, each with a dark lower edge so they read as water
    for (const [x, y, r] of [[60, 6, 2.2], [52, 26, 1.8], [40, 4, 1.4], [66, 27, 1.1], [30, 5.4, 0.9]] as const) {
      ellipse(ctx, x, y, r, r);
      ctx.fillStyle = 'rgba(120,200,240,0.85)';
      ctx.fill();
      ellipse(ctx, x - r * 0.2, y - r * 0.2, r * 0.75, r * 0.75);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fill();
    }
  }, { ink: 0, rim: 0, shade: 0, bounce: 0, grain: 0.03 });
}

/** A big trembling bubble. Canvas 48 x 48. */
export function paintSeaBubble(): HTMLCanvasElement {
  return sprite(48, 48, (ctx) => {
    ellipse(ctx, 24, 24, 21, 21);
    ctx.fillStyle = radial(ctx, 24, 24, 8, 22, [[0, 'rgba(160,240,255,0.06)'], [0.75, 'rgba(160,240,255,0.2)'], [1, 'rgba(230,255,255,0.75)']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,255,255,0.95)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // thin-film colour: a rainbow band sliding round the lower rim
    for (const [col, r0, a0, a1] of [['rgba(255,150,220,0.55)', 18.4, 0.3, 1.5], ['rgba(140,220,255,0.55)', 17.2, 0.5, 1.8], ['rgba(255,230,140,0.45)', 19.4, 0.9, 2.2]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(24, 24, r0, a0, a1);
      ctx.stroke();
    }
    // the window reflection: a curved pane and a bright pinpoint
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(24, 24, 15.6, Math.PI * 1.08, Math.PI * 1.42);
    ctx.arc(24, 24, 12.6, Math.PI * 1.4, Math.PI * 1.1, true);
    ctx.closePath();
    ctx.fill();
    glint(ctx, 14.6, 13.4, 1.6, 1.4, 0, 'rgba(255,255,255,1)');
    ellipse(ctx, 32, 33, 1.6, 1.6);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();
  }, { ink: 0, rim: 0, shade: 0, bounce: 0, grain: 0 });
}

export const SURFACE_SKY = 'rgba(214,250,246,0.9)';

/** The water surface: a bright rippling line with the air above it filled in the sky colour and a
 *  glow falling away below. Canvas 512 x 80, the surface at y = 24; tiles seamlessly. */
export function paintSurface(): HTMLCanvasElement {
  // (tiles every 512 units: every wave and ripple has a whole number of periods across)
  return paintWorld(512, 80, (ctx) => {
    const TAU = Math.PI * 2;
    const wave = (x: number) => 24 + Math.sin((x / 512) * Math.PI * 8) * 4 + Math.sin((x / 512) * Math.PI * 14 + 1) * 2.5;
    const along = (f: (x: number) => number) => {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 2) (x ? ctx.lineTo(x, f(x)) : ctx.moveTo(x, f(x)));
    };
    // the air above the waves, matching the sky plane that continues upward
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= 512; x += 2) ctx.lineTo(x, wave(x));
    ctx.lineTo(512, 0);
    ctx.closePath();
    ctx.fillStyle = SURFACE_SKY;
    ctx.fill();
    // light pouring in below the surface, falling away
    const under = new Path2D();
    for (let x = 0; x <= 512; x += 2) (x ? under.lineTo(x, wave(x)) : under.moveTo(x, wave(x)));
    under.lineTo(512, 80);
    under.lineTo(0, 80);
    under.closePath();
    ctx.fillStyle = linear(ctx, 0, 20, 0, 80, [[0, 'rgba(210,255,250,0.5)'], [1, 'rgba(210,255,250,0)']]);
    ctx.fill(under);
    // caustic netting just under the surface: two families of ripples crossing into lens-shaped
    // cells of light, fading with depth
    ctx.save();
    ctx.clip(under);
    ctx.lineCap = 'round';
    // (drawn in short pieces whose strength swells and fades along the surface, so the netting
    // breaks up into patches instead of reading as a regular mesh)
    ctx.strokeStyle = '#eafffa';
    for (let k = 0; k < 3; k++) {
      const depth = 7 + k * 9;
      const f = 10 + k * 5;
      ctx.lineWidth = 1 - k * 0.2;
      const fs = [
        (x: number) => wave(x) + depth + Math.sin((x / 512) * TAU * f + k * 1.7) * 2.4,
        (x: number) => wave(x) + depth + 2.4 - Math.sin((x / 512) * TAU * f + k * 1.7 + 0.6) * 2.4,
      ];
      for (const fy of fs) {
        for (let x = 0; x < 512; x += 2) {
          const m = Math.sin((x / 512) * TAU * (5 + k) + k * 2.3) * 0.5 + Math.sin((x / 512) * TAU * (11 + k * 2)) * 0.5;
          const a = 0.32 * (1 - k / 3.5) * Math.max(0, m) ** 1.5;
          if (a < 0.02) continue;
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.moveTo(x, fy(x));
          ctx.lineTo(x + 2, fy(x + 2));
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // the thickness of the surface seen from below: a teal shadow under the bright meniscus
    ctx.strokeStyle = 'rgba(30,130,150,0.5)';
    ctx.lineWidth = 3.2;
    along((x) => wave(x) + 2.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.4;
    along(wave);
    ctx.stroke();
    // foam catching the sun along the crests (where the wave is highest)
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.2;
    for (let x = 0; x < 512; x += 2) {
      const crest = wave(x) < 21;
      if (!crest) continue;
      ctx.beginPath();
      ctx.moveTo(x, wave(x) - 1.6);
      ctx.lineTo(x + 2, wave(x + 2) - 1.6);
      ctx.stroke();
    }
  }, 2);
}


/** The open air above the sea: pale and luminous, brightest up high. Canvas 4 x 256. */
export function paintSurfaceSky(): HTMLCanvasElement {
  return paintWorld(4, 256, (ctx) => {
    // a tropical sky: deep blue overhead, paling to a bright horizon over the sea (only the lowest
    // few hundred units are ever on screen, so the blue comes in fast)
    ctx.fillStyle = linear(ctx, 0, 0, 0, 256, [
      [0, 'rgba(30,110,200,1)'],
      [0.8, 'rgba(48,140,220,1)'],
      [0.9, 'rgba(96,180,236,1)'],
      [0.965, 'rgba(170,224,244,1)'],
      [0.99, 'rgba(232,250,244,0.97)'],
      [1, SURFACE_SKY],
    ]);
    ctx.fillRect(0, 0, 4, 256);
  }, 1);
}

/** A band of soft cel-shaded cumulus for the sky over the sea (tiles left to right). */
export function paintSeaClouds(seed = 1): HTMLCanvasElement {
  return paintWorld(1024, 256, (ctx) => {
    let s = seed * 9301 + 49297;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let c = 0; c < 4; c++) {
      const cx = 90 + c * 250 + rnd() * 80;
      const cy = 150 + rnd() * 50;
      const puffs: [number, number, number][] = [];
      const n = 5 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5;
        const r = 26 + (1 - Math.abs(u) * 1.6) * 30 + rnd() * 10;
        puffs.push([cx + u * 190, cy - r * 0.6 - rnd() * 10, r]);
      }
      // shaded underside first, then the sunlit tops
      ctx.fillStyle = 'rgba(170,206,232,0.95)';
      for (const [x, y, r] of puffs) {
        ellipse(ctx, x + 4, y + 8, r, r * 0.9);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.97)';
      for (const [x, y, r] of puffs) {
        ellipse(ctx, x - 3, y - 2, r * 0.9, r * 0.82);
        ctx.fill();
      }
    }
  }, 1);
}
