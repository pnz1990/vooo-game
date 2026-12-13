// Bubble Bottom Bay characters: Gummy Crabs, Puffers, Sea Urchins and King Neptune Sponge, plus
// the king's water jets and bubbles. Translucent gummy shapes lit from above by the sea surface.
import { ellipse, fillOutline, gloss, linear, paintWorld, radial, type Ctx } from '../paint';
import { paintFace, type FruitFace } from './fruits';
import { blob, cel, ellipsePath, glint, type Tones } from './cel';

/** Stalk eyes for the sea creatures: round white eyes with a pupil, angry or dizzy or shut. */
function stalkEye(ctx: Ctx, x: number, y: number, r: number, face: FruitFace, look: number, side: number, lid = '#c83a24'): void {
  if (face === 'blink' || face === 'happy') {
    ellipse(ctx, x, y, r, r);
    fillOutline(ctx, '#e85a3a', '#5a1a10', 1);
    ctx.strokeStyle = '#2a0a06';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y + (face === 'happy' ? 1 : 0), r * 0.6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    return;
  }
  ellipse(ctx, x, y, r, r);
  fillOutline(ctx, '#fffaf0', '#2a0a06', 1);
  if (face === 'dizzy') {
    ctx.strokeStyle = '#2a0a06';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let t = 0; t < 10; t += 0.4) ctx.lineTo(x + Math.cos(t) * t * r * 0.08, y + Math.sin(t) * t * r * 0.08);
    ctx.stroke();
    return;
  }
  ellipse(ctx, x + look * r * 0.3, y + r * 0.1, r * 0.5, r * 0.55);
  ctx.fillStyle = '#1a0a08';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + look * r * 0.3 - r * 0.25, y - r * 0.2, r * 0.22, r * 0.22);
  if (face === 'angry' || face === 'shout' || face === 'hurt') {
    // a lid slanting down toward the middle
    ctx.fillStyle = lid;
    ctx.beginPath();
    ctx.moveTo(x - r - 0.5, y - r * (side > 0 ? 0.05 : 0.95));
    ctx.lineTo(x + r + 0.5, y - r * (side > 0 ? 0.95 : 0.05));
    ctx.lineTo(x + r + 0.5, y - r - 1);
    ctx.lineTo(x - r - 0.5, y - r - 1);
    ctx.closePath();
    ctx.fill();
  }
}

/** Gummy Crab, after the sea creatures sheet: a glossy orange-red shell, eyes on stalks, jointed
 *  legs and big pincers held up. Canvas 60 x 40, feet line at y = 38. */
export function paintCrab(face: FruitFace): HTMLCanvasElement {
  const SHELL: [number, string][] = [
    [0, '#ffc08a'],
    [0.45, '#f0603a'],
    [1, '#9a2414'],
  ];
  return paintWorld(60, 40, (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // legs: three a side, each a thigh up and a shin down to a point
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x0 = 30 + side * (7 + i * 4);
        const kx = x0 + side * (8 + i * 1.5);
        const ky = 21 - i * 0.5;
        const fx = x0 + side * (12 + i * 2.5);
        for (const [col, wd] of [
          ['#5a1408', 4],
          ['#e0502e', 2.4],
        ] as [string, number][]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = wd;
          ctx.beginPath();
          ctx.moveTo(x0, 26);
          ctx.lineTo(kx, ky);
          ctx.lineTo(fx, 38);
          ctx.stroke();
        }
      }
    }
    // the arms and pincers, raised
    for (const side of [-1, 1]) {
      const cx = 30 + side * 21;
      for (const [col, wd] of [
        ['#5a1408', 4.4],
        ['#e8582e', 2.8],
      ] as [string, number][]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd;
        ctx.beginPath();
        ctx.moveTo(30 + side * 12, 24);
        ctx.lineTo(30 + side * 18, 19);
        ctx.lineTo(cx, 15);
        ctx.stroke();
      }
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
      ctx.fillStyle = radial(ctx, -1, -4, 0.5, 10, SHELL);
      ctx.fill(claw);
      ctx.strokeStyle = '#5a1408';
      ctx.lineWidth = 1.2;
      ctx.stroke(claw);
      ctx.fillStyle = 'rgba(255,240,220,0.75)';
      ctx.beginPath();
      ctx.ellipse(-2, -3, 2, 1, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // the shell: a broad dome with a scalloped rim, glossy
    const shell = new Path2D();
    shell.moveTo(12, 28);
    shell.quadraticCurveTo(12, 14, 30, 14);
    shell.quadraticCurveTo(48, 14, 48, 28);
    for (let k = 0; k <= 4; k++) shell.quadraticCurveTo(48 - k * 9 - 4.5, 34, 48 - (k + 1) * 9 + (k === 4 ? 0 : 0), 30);
    shell.closePath();
    ctx.fillStyle = radial(ctx, 25, 17, 1, 22, SHELL);
    ctx.fill(shell);
    ctx.strokeStyle = '#5a1408';
    ctx.lineWidth = 1.4;
    ctx.stroke(shell);
    // shell bumps and a glossy highlight
    ctx.fillStyle = 'rgba(255,200,150,0.6)';
    for (const [bx, by] of [
      [22, 20],
      [30, 18],
      [38, 20],
      [26, 25],
      [34, 25],
    ])
      ctx.fillRect(bx - 1, by - 1, 2.2, 2.2);
    gloss(ctx, 22, 18, 6, 2.6, -0.3, 0.85);
    // a little mouth under the rim
    ctx.strokeStyle = '#3a0a06';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (face === 'shout' || face === 'hurt') ctx.ellipse(30, 30, 2.4, 1.8, 0, 0, Math.PI * 2);
    else ctx.arc(30, face === 'happy' ? 27.5 : 31.5, 2.6, face === 'happy' ? 0.2 : Math.PI * 1.2, face === 'happy' ? Math.PI - 0.2 : Math.PI * 1.8);
    ctx.stroke();
    // eyes on stalks
    for (const side of [-1, 1]) {
      const ex = 30 + side * 6;
      for (const [col, wd] of [
        ['#5a1408', 3.4],
        ['#e8582e', 1.8],
      ] as [string, number][]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd;
        ctx.beginPath();
        ctx.moveTo(30 + side * 4, 16);
        ctx.lineTo(ex, 8);
        ctx.stroke();
      }
      stalkEye(ctx, ex, 6, 3.6, face, 0.4, side);
    }
  });
}

function spikes(ctx: Ctx, cx: number, cy: number, r: number, len: number, n: number, color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    ctx.lineTo(cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
    ctx.stroke();
  }
}

/** Puffer. Canvas 64 x 60, centred; puffed it is a round spiky ball. */
export function paintPuffer(face: FruitFace, puffed = false): HTMLCanvasElement {
  return paintWorld(64, 60, (ctx) => {
    const cx = 32;
    const cy = 30;
    const rx = puffed ? 22 : 20;
    const ry = puffed ? 22 : 15;
    // tail fin behind (the art faces right)
    ctx.beginPath();
    ctx.moveTo(cx - rx + 3, cy);
    ctx.lineTo(cx - rx - 12, cy - 9);
    ctx.lineTo(cx - rx - 9, cy);
    ctx.lineTo(cx - rx - 12, cy + 9);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, cx - rx - 12, 0, cx - rx, 0, [[0, '#fff0a0'], [1, '#e0b040']]), '#2a4a48', 1.2);
    // spines: short when calm, long when it puffs up (teal, as on the sea creatures sheet)
    spikes(ctx, cx, cy, rx, puffed ? 8 : 3, puffed ? 18 : 14, '#3a8a88', puffed ? 2.4 : 1.6);
    ellipse(ctx, cx, cy, rx, ry);
    fillOutline(ctx, radial(ctx, cx - 6, cy - 8, 2, rx * 1.3, [[0, '#c8f4e8'], [0.45, '#5ac4b8'], [1, '#2a7a78']]), '#1e4a48', 1.6);
    // pale belly and spots
    ctx.save();
    ellipse(ctx, cx, cy, rx, ry);
    ctx.clip();
    ellipse(ctx, cx + 2, cy + ry * 0.7, rx * 0.9, ry * 0.55);
    ctx.fillStyle = 'rgba(250,244,210,0.9)';
    ctx.fill();
    ctx.fillStyle = 'rgba(20,80,80,0.35)';
    for (const [sx, sy] of [[-10, -8], [-2, -12], [8, -9], [-12, 2]]) {
      ellipse(ctx, cx + sx, cy + sy * (ry / 15), 2.2, 2);
      ctx.fill();
    }
    ctx.restore();
    // a side fin
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy + 3, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(240,200,80,0.95)';
    ctx.fill();
    gloss(ctx, cx - 7, cy - ry * 0.6, 6, 3, -0.3, 0.85);
    // big round eyes and a little mouth
    for (const [ex, er] of [
      [cx + 4, 5.6],
      [cx + 14, 4.6],
    ] as [number, number][])
      stalkEye(ctx, ex, cy - 4, er, face, 0.5, ex > cx + 8 ? 1 : -1, '#2a7a78');
    ctx.strokeStyle = '#1e3a38';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (puffed || face === 'shout') ctx.ellipse(cx + 16, cy + 5, 2.4, 2.8, 0, 0, Math.PI * 2);
    else ctx.arc(cx + 15, cy + 3, 2.4, 0.3, Math.PI - 0.3);
    ctx.stroke();
  });
}

/** Sea Urchin, after the sea creatures sheet: a near-black spiny ball whose long spines glow violet
 *  at the tips; no face. Canvas 60 x 52, base at y = 50. */
export function paintUrchin(face: FruitFace): HTMLCanvasElement {
  return paintWorld(60, 52, (ctx) => {
    const cx = 30;
    const cy = 32;
    const r = 13;
    ctx.lineCap = 'round';
    const hurt = face === 'hurt' || face === 'dizzy';
    // the long spines: dark at the root, glowing violet toward the tip
    for (let i = 0; i < 30; i++) {
      const a = Math.PI * (1.02 + (i / 29) * 0.96) + Math.sin(i * 7.1) * 0.04;
      const len = 9 + ((i * 37) % 7) + (i % 3 === 0 ? 4 : 0);
      const x0 = cx + Math.cos(a) * r * 0.7;
      const y0 = cy + Math.sin(a) * r * 0.7;
      const x1 = cx + Math.cos(a) * (r + len);
      const y1 = cy + Math.sin(a) * (r + len);
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#1a1424');
      g.addColorStop(0.6, hurt ? '#ff8ab8' : '#6a3ab8');
      g.addColorStop(1, hurt ? '#ffd0e8' : '#b88aff');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    // short spines down the sides to the ground
    ctx.strokeStyle = '#2a2034';
    ctx.lineWidth = 1.6;
    for (const a of [0.15, 0.4, Math.PI - 0.15, Math.PI - 0.4]) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 5));
      ctx.stroke();
    }
    // the body: a dark, slightly flattened ball with a faint sheen
    ellipse(ctx, cx, cy + 2, r + 2, r);
    fillOutline(ctx, radial(ctx, cx - 4, cy - 4, 1, r * 1.6, [[0, '#4a3a5a'], [0.5, '#221a2c'], [1, '#0a0810']]), '#05040a', 1.2);
    ctx.fillStyle = 'rgba(120,90,200,0.5)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(cx - 9 + ((i * 7) % 18), cy - 4 + ((i * 5) % 12), 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    gloss(ctx, cx - 5, cy - 6, 4, 2, -0.4, 0.5);
  });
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
  return paintWorld(172, 180, (ctx) => {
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
  });
}

/** A water jet: a streaming cone of white water. Canvas 72 x 32, flowing to the right. */
export function paintJet(): HTMLCanvasElement {
  return paintWorld(72, 32, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(40, 2, 70, 9);
    ctx.quadraticCurveTo(62, 16, 70, 23);
    ctx.quadraticCurveTo(40, 30, 0, 20);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 0, 72, 0, [[0, 'rgba(160,240,255,0.1)'], [0.6, 'rgba(200,250,255,0.75)'], [1, 'rgba(255,255,255,0.95)']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 13);
    ctx.quadraticCurveTo(44, 8, 66, 12);
    ctx.stroke();
    for (const [x, y, r] of [[60, 6, 2.5], [52, 26, 2], [40, 4, 1.6]]) {
      ellipse(ctx, x, y, r, r);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
    }
  });
}

/** A big trembling bubble. Canvas 48 x 48. */
export function paintSeaBubble(): HTMLCanvasElement {
  return paintWorld(48, 48, (ctx) => {
    ellipse(ctx, 24, 24, 21, 21);
    ctx.fillStyle = radial(ctx, 24, 24, 8, 22, [[0, 'rgba(160,240,255,0.08)'], [0.8, 'rgba(160,240,255,0.25)'], [1, 'rgba(230,255,255,0.8)']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,255,255,0.9)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // a sheen of colour and a highlight
    ctx.strokeStyle = 'rgba(255,170,230,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(24, 24, 17, 0.4, 1.5);
    ctx.stroke();
    gloss(ctx, 16, 15, 6, 3.2, -0.6, 0.95);
    ellipse(ctx, 32, 33, 2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();
  });
}

export const SURFACE_SKY = 'rgba(214,250,246,0.9)';

/** The water surface: a bright rippling line with the air above it filled in the sky colour and a
 *  glow falling away below. Canvas 512 x 80, the surface at y = 24; tiles seamlessly. */
export function paintSurface(): HTMLCanvasElement {
  return paintWorld(512, 80, (ctx) => {
    const wave = (x: number) => 24 + Math.sin((x / 512) * Math.PI * 8) * 4 + Math.sin((x / 512) * Math.PI * 14 + 1) * 2.5;
    // the air above the waves, matching the sky plane that continues upward
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= 512; x += 4) ctx.lineTo(x, wave(x));
    ctx.lineTo(512, 0);
    ctx.closePath();
    ctx.fillStyle = SURFACE_SKY;
    ctx.fill();
    // a glow falling away below the surface
    ctx.fillStyle = linear(ctx, 0, 20, 0, 80, [[0, 'rgba(210,255,250,0.5)'], [1, 'rgba(210,255,250,0)']]);
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 4) (x ? ctx.lineTo(x, wave(x)) : ctx.moveTo(x, wave(x)));
    ctx.lineTo(512, 80);
    ctx.lineTo(0, 80);
    ctx.closePath();
    ctx.fill();
    // the bright line of the surface itself
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 4) (x ? ctx.lineTo(x, wave(x)) : ctx.moveTo(x, wave(x)));
    ctx.stroke();
  }, 1);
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
