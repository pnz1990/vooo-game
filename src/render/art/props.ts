import type { SignDef } from '../../sim/types';
import { finish, FINISH, SPX, sprite } from './finish';
import { OUTLINE, ellipse, fillOutline, gloss, heartPath, linear, makeCanvas, mix, paintWorld, radial, roundRect, shade, starPath, type Ctx } from '../paint';
import { cel, ellipsePath, glint, inkLine, tones, type Tones } from './cel';
import { paintMelodica } from './music-art';

/**
 * A gem: a double-pointed crystal cut in flat facets (light, body, shadow), drawn with an ink line
 * in its own deep colour and one crisp glint. It turns by scaling X. Canvas 28 x 28 world units.
 */
export function paintGem(color = '#5ef0b4'): HTMLCanvasElement {
  return sprite(28, 28, (ctx) => {
    const c = color;
    const top: [number, number] = [14.6, 2.2];
    const bot: [number, number] = [13.6, 25.8];
    const l: [number, number] = [6.6, 12.5];
    const r: [number, number] = [21.2, 11.4];
    const lm: [number, number] = [8.4, 17.3];
    const rm: [number, number] = [19.8, 16.9];
    const m1: [number, number] = [12.4, 13.2];
    const m2: [number, number] = [16.2, 12.6];
    const poly = (pts: [number, number][]) => {
      const p = new Path2D();
      pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
      return p;
    };
    const ink = mix(shade(c, -0.62), '#102040', 0.3);
    const outline = poly([top, r, rm, bot, lm, l]);
    // the facets: flat tones, lightest up-left, deepest down-right
    for (const [pts, col] of [
      [[top, l, m1], mix(shade(c, 0.5), '#ffffff', 0.25)],
      [[top, m1, m2, r], shade(c, 0.2)],
      [[l, lm, m1], shade(c, 0.05)],
      [[m1, lm, bot, m2], shade(c, -0.12)],
      [[m2, bot, rm, r], mix(shade(c, -0.38), '#3a3a8a', 0.2)],
    ] as [[number, number][], string][]) {
      ctx.fillStyle = col;
      ctx.fill(poly(pts));
    }
    // facet edges in a lighter line, the silhouette in ink
    ctx.strokeStyle = mix(shade(c, 0.5), '#ffffff', 0.4);
    ctx.lineWidth = 0.6;
    ctx.lineJoin = 'round';
    for (const [a, b] of [
      [l, m1],
      [m1, m2],
      [m2, r],
      [m1, lm],
      [m2, bot],
      [top, m1],
    ] as [[number, number], [number, number]][]) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.stroke(outline);
    glint(ctx, 11, 8, 1.1, 2.6, 0.5);
  }, FINISH.pickup);
}

export function paintHeartPickup(): HTMLCanvasElement {
  return sprite(36, 34, (ctx) => {
    // a Path2D has the same path methods as a context, so the shared outline draws straight into it
    const p = new Path2D();
    heartPath(Object.assign(p, { beginPath() {} }) as unknown as Ctx, 18, 3, 30);
    cel(
      ctx,
      p,
      18,
      16,
      30,
      { light: '#ff7a6e', mid: '#e02a2e', dark: '#9a1424', ink: '#5a0a18' },
      { line: 1.2, shadow: 0.2, light: 0.14, texture: 0.2, seed: 5 },
    );
    glint(ctx, 11, 10, 3.4, 1.8, -0.6);
  }, FINISH.pickup);
}

/**
 * A Star Seed: a pale golden seed husk split open along its seam, with a small star of light
 * sprouting from it and two curled leaves. Canvas 40 x 44, the seed's centre at (20, 26).
 */
export function paintStarSeed(): HTMLCanvasElement {
  return sprite(40, 44, (ctx) => {
    const ink = '#5a3414';
    // a sprout curling up out of the top: a slender stem and two leaves
    ctx.strokeStyle = '#4e8a34';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, 15);
    ctx.bezierCurveTo(19, 11, 22, 9, 21, 5);
    ctx.stroke();
    const leafT = tones('#6ac050', { warm: '#fff8a0', ink: '#1e4a28' });
    for (const k of [-1, 1]) {
      const lp = new Path2D();
      lp.moveTo(21, 6.5);
      lp.quadraticCurveTo(21 + k * 3, 2, 21 + k * 10.5, 3.6);
      lp.quadraticCurveTo(21 + k * 8, 5.4, 21 + k * 9, 8);
      lp.quadraticCurveTo(21 + k * 5, 9, 21, 6.5);
      cel(ctx, lp, 21 + k * 6, 4, 9, leafT, { line: 0.9, texture: 0, shadow: 0.3, light: 0.2 });
    }
    // the husk: an almond in three flat golds
    const husk = new Path2D();
    husk.moveTo(20, 13.5);
    husk.bezierCurveTo(33, 15, 34, 34, 20, 41);
    husk.bezierCurveTo(6, 34, 7, 15, 20, 13.5);
    cel(ctx, husk, 20, 26, 20, { light: '#fff0b0', mid: '#f0c060', dark: '#b8783a', ink }, { line: 1.2, shadow: 0.24, light: 0.16, texture: 0.3, seed: 9 });
    // ribs
    for (const k of [-1, 1])
      inkLine(
        ctx,
        [
          [20 + k * 3, 16],
          [20 + k * 6.5, 27],
          [20 + k * 3.5, 37],
        ],
        'rgba(120,70,30,0.5)',
        0.7,
      );
    // the seam splitting open, light spilling out
    inkLine(
      ctx,
      [
        [20, 15],
        [21.6, 26],
        [20, 38],
      ],
      '#fffbe8',
      1.6,
    );
    glint(ctx, 16, 21, 1.4, 3, 0.2);
  }, FINISH.pickup);
}

/** Wooden sign with a painted pictogram. Canvas 54 x 62, post bottom at y = 62. */
export function paintSign(icon: SignDef['icon'], theme: string): HTMLCanvasElement {
  const metal = theme === 'factory';
  return sprite(54, 62, (ctx) => {
    // post
    roundRect(ctx, 23, 30, 8, 32, 2);
    fillOutline(
      ctx,
      metal
        ? linear(ctx, 23, 0, 31, 0, [
            [0, '#8a96a8'],
            [1, '#4a5466'],
          ])
        : linear(ctx, 23, 0, 31, 0, [
            [0, '#a8743f'],
            [1, '#6b4422'],
          ]),
      OUTLINE,
      1.6,
    );
    // board
    roundRect(ctx, 3, 3, 48, 34, 6);
    fillOutline(
      ctx,
      metal
        ? linear(ctx, 0, 3, 0, 37, [
            [0, '#ffd84a'],
            [1, '#e0a10b'],
          ])
        : linear(ctx, 0, 3, 0, 37, [
            [0, '#e3b277'],
            [1, '#b47b43'],
          ]),
      OUTLINE,
      2,
    );
    if (metal) {
      ctx.save();
      roundRect(ctx, 5, 5, 44, 30, 5);
      ctx.clip();
      ctx.fillStyle = 'rgba(40,30,20,0.85)';
      for (let i = -3; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 8, 37);
        ctx.lineTo(i * 8 + 4, 37);
        ctx.lineTo(i * 8 + 14, 3);
        ctx.lineTo(i * 8 + 10, 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      roundRect(ctx, 9, 8, 36, 24, 4);
      fillOutline(ctx, '#fff7e0', OUTLINE, 1.4);
    } else {
      ctx.strokeStyle = 'rgba(90,50,20,0.35)';
      ctx.lineWidth = 1;
      for (const y of [13, 22, 30]) {
        ctx.beginPath();
        ctx.moveTo(7, y);
        ctx.lineTo(47, y + 0.5);
        ctx.stroke();
      }
      for (const [x, y] of [
        [8, 8],
        [46, 8],
        [8, 32],
        [46, 32],
      ]) {
        ellipse(ctx, x, y, 1.3, 1.3);
        ctx.fillStyle = '#5a3a1a';
        ctx.fill();
      }
    }
    paintIcon(ctx, icon, 27, 20);
  }, FINISH.prop);
}

function arrow(ctx: Ctx, x: number, y: number, dir: number, len = 10): void {
  ctx.beginPath();
  ctx.moveTo(x - dir * len * 0.5, y);
  ctx.lineTo(x + dir * len * 0.5, y);
  ctx.moveTo(x + dir * len * 0.5 - dir * 4, y - 4);
  ctx.lineTo(x + dir * len * 0.5, y);
  ctx.lineTo(x + dir * len * 0.5 - dir * 4, y + 4);
  ctx.stroke();
}

function key(ctx: Ctx, x: number, y: number, label: string, w = 12): void {
  roundRect(ctx, x - w / 2, y - 6, w, 12, 2.5);
  fillOutline(ctx, '#ffffff', OUTLINE, 1.3);
  ctx.fillStyle = OUTLINE;
  ctx.font = `bold ${label.length > 2 ? 5 : 7}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 0.5);
}

function paintIcon(ctx: Ctx, icon: SignDef['icon'], x: number, y: number): void {
  ctx.save();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = OUTLINE;
  switch (icon) {
    case 'sword':
      // the Thorn Sword mid-swing, a cut tangle, and the Action key
      ctx.restore();
      paintThornSword(ctx, x - 12, y + 9, 22, 0.9);
      ctx.save();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(x - 6, y + 4, 13, -1.4, -0.2);
      ctx.stroke();
      key(ctx, x + 11, y + 7, 'X', 9);
      break;
    case 'shield':
      // the shield held up, a pea bouncing off it, and the Down key that raises it
      ctx.restore();
      paintAcornShield(ctx, x - 6, y, 8);
      ctx.save();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(x + 10, y - 5, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#8ad04a';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 4, y - 2);
      ctx.lineTo(x + 8, y - 8);
      ctx.stroke();
      key(ctx, x + 12, y + 7, '\u2193', 9);
      break;
    case 'move':
      arrow(ctx, x - 11, y, -1, 10);
      arrow(ctx, x + 11, y, 1, 10);
      ellipse(ctx, x, y, 3, 3);
      ctx.fill();
      break;
    case 'jump':
    case 'double':
    case 'triple': {
      const n = icon === 'triple' ? 3 : icon === 'double' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const ax = x - (n - 1) * 7 + i * 14;
        ctx.beginPath();
        ctx.moveTo(ax, y + 9);
        ctx.lineTo(ax, y - 6);
        ctx.moveTo(ax - 5, y - 1);
        ctx.lineTo(ax, y - 7);
        ctx.lineTo(ax + 5, y - 1);
        ctx.stroke();
      }
      if (icon !== 'jump') {
        ctx.font = 'bold 7px ui-rounded, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(icon === 'triple' ? 'x3' : 'x2', x + (n === 3 ? 18 : 15), y + 9);
      }
      break;
    }
    case 'stomp':
      // boot over a squashed fruit
      ellipse(ctx, x, y + 8, 9, 3);
      ctx.fillStyle = '#ea2a2f';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x, y + 1);
      ctx.moveTo(x - 4, y - 3);
      ctx.lineTo(x, y + 2);
      ctx.lineTo(x + 4, y - 3);
      ctx.stroke();
      break;
    case 'lava':
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 6);
      for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(x - 14 + i * 7 + 3.5, y + (i % 2 ? 1 : 10), x - 14 + (i + 1) * 7, y + 6);
      ctx.lineTo(x + 14, y + 11);
      ctx.lineTo(x - 14, y + 11);
      ctx.closePath();
      ctx.fillStyle = '#ff6a1a';
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 9);
      ctx.lineTo(x + 8, y + 1);
      ctx.moveTo(x + 8, y - 9);
      ctx.lineTo(x - 8, y + 1);
      ctx.strokeStyle = '#d0162a';
      ctx.stroke();
      break;
    case 'boss':
      ctx.fillStyle = '#ea2a2f';
      ellipse(ctx, x, y + 1, 10, 9);
      ctx.fill();
      ctx.stroke();
      starPath(ctx, x, y - 8, 5, 0.5);
      ctx.fillStyle = '#ffcf33';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ellipse(ctx, x - 3.5, y + 1, 2, 2);
      ctx.fill();
      ellipse(ctx, x + 3.5, y + 1, 2, 2);
      ctx.fill();
      break;
    case 'down':
      key(ctx, x, y, '↓');
      break;
    case 'syrup':
      ellipse(ctx, x, y + 6, 13, 4.5);
      ctx.fillStyle = '#d98a12';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 10);
      ctx.quadraticCurveTo(x - 4, y + 2, x - 1, y + 4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#d98a12';
      ctx.stroke();
      ctx.font = 'bold 6px ui-rounded, system-ui, sans-serif';
      ctx.fillStyle = OUTLINE;
      ctx.textAlign = 'center';
      ctx.fillText('slow', x + 9, y - 4);
      break;
    case 'peel':
      ctx.beginPath();
      ctx.moveTo(x - 12, y + 8);
      ctx.quadraticCurveTo(x - 4, y - 10, x, y + 2);
      ctx.quadraticCurveTo(x + 4, y - 10, x + 12, y + 8);
      ctx.closePath();
      ctx.fillStyle = '#ffd21f';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      arrow(ctx, x + 2, y + 11, 1, 14);
      break;
    case 'saw':
      starPath(ctx, x, y, 11, 0.7, 10, 0);
      ctx.fillStyle = '#c9d3df';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ellipse(ctx, x, y, 3, 3);
      ctx.fillStyle = OUTLINE;
      ctx.fill();
      break;
    case 'hook':
    case 'raft':
      roundRect(ctx, x - 12, y + 4, 24, 5, 2);
      ctx.fillStyle = icon === 'raft' ? '#5dbb63' : '#8a96a8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      arrow(ctx, x, y - 4, 1, 22);
      arrow(ctx, x, y - 4, -1, 22);
      break;
    case 'crumble':
      roundRect(ctx, x - 12, y - 4, 24, 9, 2);
      ctx.fillStyle = '#8a7a6a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 2, y - 4);
      ctx.lineTo(x + 1, y);
      ctx.lineTo(x - 1, y + 5);
      ctx.stroke();
      for (const [dx, dy] of [
        [-8, 10],
        [0, 12],
        [7, 9],
      ]) {
        roundRect(ctx, x + dx - 2, y + dy - 1, 4, 3, 1);
        ctx.fill();
      }
      break;
    case 'swim':
      // waves with a stroke arrow rising out of them: tap jump to swim up
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#1a8ab8';
      for (const dy of [6, 11]) {
        ctx.beginPath();
        ctx.moveTo(x - 13, y + dy);
        for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(x - 13 + i * 6.5 + 3.2, y + dy + (i % 2 ? -3 : 3), x - 13 + (i + 1) * 6.5, y + dy);
        ctx.stroke();
      }
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.lineTo(x, y - 10);
      ctx.moveTo(x - 5, y - 5);
      ctx.lineTo(x, y - 11);
      ctx.lineTo(x + 5, y - 5);
      ctx.stroke();
      break;
    case 'barrel':
      ellipse(ctx, x, y + 1, 9, 9);
      ctx.fillStyle = '#b06a2a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      arrow(ctx, x - 4, y + 13, -1, 14);
      break;
  }
  ctx.restore();
}

/** Goal flag with VOOO emblem. Canvas 90 x 260, pole base at (12, 260). */
export function paintFlagPole(): HTMLCanvasElement {
  // a wooden pole with a brass knob, set in a tuft of grass
  const WOOD: Tones = { light: '#e0b070', mid: '#a06e3e', dark: '#5e3c20', ink: '#30180a' };
  const BRASS: Tones = { light: '#fff2b0', mid: '#e0b048', dark: '#8a5a1a', ink: '#3c220a' };
  return sprite(20, 260, (ctx) => {
    const pole = new Path2D();
    pole.roundRect(7, 10, 6, 246, 2.5);
    cel(ctx, pole, 10, 130, 8, WOOD, { shadow: 0.3, light: 0.26, line: 0.9, texture: 0.4, seed: 7 });
    // grain and a couple of iron bands
    ctx.save();
    ctx.clip(pole);
    ctx.strokeStyle = WOOD.dark;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 0.35;
    for (let y = 18; y < 250; y += 11) {
      ctx.beginPath();
      ctx.moveTo(9 + (y % 3) * 0.6, y);
      ctx.lineTo(9.4 + (y % 3) * 0.6, y + 6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    for (const y of [40, 200]) {
      const band = new Path2D();
      band.roundRect(6.4, y, 7.2, 3, 1);
      cel(ctx, band, 10, y + 1.5, 6, { light: '#c8ccd8', mid: '#7a7e8c', dark: '#43465a', ink: '#1c1c26' }, { shadow: 0.3, light: 0.3, line: 0.6, texture: 0 });
    }
    const knob = ellipsePath(10, 9, 5.5, 5.5);
    cel(ctx, knob, 10, 9, 11, BRASS, { shadow: 0.25, light: 0.2, line: 0.9, texture: 0 });
    glint(ctx, 8, 6.8, 1.6, 1, -0.5, 'rgba(255,255,255,0.95)');
    // grass at the foot: two tones of blades, lit tips
    for (const [col, off] of [['#3e6e2a', 0.6], ['#6aa040', 0]] as const) {
      ctx.fillStyle = col;
      for (let i = 0; i < 9; i++) {
        const x = 1 + i * 2.2 + off;
        ctx.beginPath();
        ctx.moveTo(x - 1.4, 260);
        ctx.quadraticCurveTo(x + (i % 2 ? 2 : -2), 252, x + (i % 3) - 1, 246 + (i % 4) + off * 3);
        ctx.lineTo(x + 1.4, 260);
        ctx.closePath();
        ctx.fill();
      }
    }
  }, { ...FINISH.prop, ao: 0 }, 4);
}
export function paintFlagCloth(): HTMLCanvasElement {
  // a green swallow-tailed pennant with a cream hem and a stitched leaf, in cel folds
  const CLOTH: Tones = { light: '#9ad060', mid: '#5a9a3a', dark: '#2e5a22', ink: '#1a3414' };
  return sprite(72, 48, (ctx, w, h) => {
    const p = new Path2D();
    p.moveTo(0, 2);
    p.lineTo(w - 1, 4);
    p.lineTo(w - 16, h / 2);
    p.lineTo(w - 1, h - 4);
    p.lineTo(0, h - 2);
    p.closePath();
    cel(ctx, p, w / 2, h / 2, 40, CLOTH, { shadow: 0.18, light: 0.1, line: 0, texture: 0.5, seed: 5 });
    ctx.save();
    ctx.clip(p);
    // folds: shadow valleys with a lit crest beside each
    for (const x of [18, 40, 58]) {
      ctx.fillStyle = 'rgba(16,40,14,0.32)';
      ctx.beginPath();
      ctx.moveTo(x - 2, 0);
      ctx.quadraticCurveTo(x + 2, h / 2, x - 1, h);
      ctx.lineTo(x + 4, h);
      ctx.quadraticCurveTo(x + 6, h / 2, x + 3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,255,180,0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - 4, 0);
      ctx.quadraticCurveTo(x, h / 2, x - 3, h);
      ctx.stroke();
    }
    // the hem along the hoist, with its stitch line
    ctx.fillStyle = '#e8dcb0';
    ctx.fillRect(0, 0, 4, h);
    ctx.fillStyle = 'rgba(150,130,90,0.5)';
    ctx.fillRect(3.2, 0, 0.8, h);
    ctx.strokeStyle = '#a08a5a';
    ctx.lineWidth = 0.4;
    ctx.setLineDash([1.2, 1.2]);
    ctx.beginPath();
    ctx.moveTo(1.8, 0);
    ctx.lineTo(1.8, h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // a stitched leaf
    const leaf = new Path2D();
    leaf.moveTo(18, 30);
    leaf.quadraticCurveTo(22, 14, 34, 14);
    leaf.quadraticCurveTo(32, 28, 18, 30);
    leaf.closePath();
    cel(ctx, leaf, 26, 22, 14, { light: '#fffbe8', mid: '#e8dcb0', dark: '#c0b088', ink: '#7a6a40' }, { shadow: 0.22, light: 0.2, line: 0, texture: 0 });
    ctx.strokeStyle = '#7a6a40';
    ctx.lineWidth = 0.45;
    ctx.setLineDash([1, 0.9]);
    ctx.stroke(leaf);
    ctx.setLineDash([]);
    ctx.strokeStyle = '#4e8a34';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(19, 29);
    ctx.lineTo(31, 16);
    for (const t of [0.35, 0.6]) {
      const x = 19 + 12 * t;
      const y = 29 - 13 * t;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 3, y + 1.4);
    }
    ctx.stroke();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = CLOTH.ink;
    ctx.stroke(p);
  }, { ...FINISH.decor, ao: 0 });
}

/** Arena gate bars. Canvas 28 x 300. */
export function paintGate(theme: string): HTMLCanvasElement {
  const metal = theme === 'factory';
  const BAR: Tones = metal
    ? { light: '#ffe070', mid: '#e0a020', dark: '#8a5a06', ink: '#3a2404' }
    : { light: '#e0bc80', mid: '#a87a44', dark: '#5e3c20', ink: '#30180a' };
  const IRON: Tones = { light: '#c8d0e0', mid: '#7a849a', dark: '#454e62', ink: '#1c2030' };
  return sprite(28, 300, (ctx) => {
    for (let i = 0; i < 3; i++) {
      const x = 3 + i * 8.5;
      const bar = new Path2D();
      bar.roundRect(x, 0, 5.5, 300, 2.5);
      cel(ctx, bar, x + 2.75, 150, 7, BAR, { shadow: 0.3, light: 0.26, line: 0.9, texture: metal ? 0 : 0.4, seed: i });
      if (!metal) {
        ctx.save();
        ctx.clip(bar);
        ctx.strokeStyle = BAR.dark;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 0.35;
        for (let y = 8; y < 296; y += 13) {
          ctx.beginPath();
          ctx.moveTo(x + 2 + (y % 2), y);
          ctx.lineTo(x + 2.4 + (y % 2), y + 7);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    for (const y of [20, 150, 280]) {
      const band = new Path2D();
      band.roundRect(0, y, 28, 9, 3);
      cel(ctx, band, 14, y + 4.5, 12, IRON, { shadow: 0.3, light: 0.3, line: 0.9, texture: 0 });
      for (const x of [5.75, 14.25, 22.75]) {
        ctx.fillStyle = IRON.dark;
        ctx.fill(ellipsePath(x + 0.2, y + 4.7, 1.2, 1.2));
        ctx.fillStyle = IRON.light;
        ctx.fill(ellipsePath(x - 0.2, y + 4.2, 0.6, 0.6));
      }
    }
    // spikes on top
    for (let i = 0; i < 3; i++) {
      const x = 5.75 + i * 8.5;
      const spike = new Path2D();
      spike.moveTo(x - 4, 6);
      spike.lineTo(x, -2);
      spike.lineTo(x + 4, 6);
      spike.closePath();
      cel(ctx, spike, x, 3, 7, IRON, { shadow: 0.35, light: 0.3, line: 0.8, texture: 0 });
    }
  }, FINISH.prop, 4);
}

/** Wooden barrel with a banana logo. Canvas 36 x 36. */
export function paintBarrel(): HTMLCanvasElement {
  // a rolling barrel seen end-on: the lid's staves, an iron hoop, a painted banana brand
  const WOOD: Tones = { light: '#e8b070', mid: '#b06a2a', dark: '#6b3a14', ink: '#3a1e0a' };
  const IRON: Tones = { light: '#a8b0c4', mid: '#5a5f6e', dark: '#30323e', ink: '#16161e' };
  return sprite(36, 36, (ctx) => {
    const lid = ellipsePath(18, 18, 16.5, 16.5);
    cel(ctx, lid, 18, 18, 33, IRON, { shadow: 0.18, light: 0.12, line: 1, texture: 0 });
    const wood = ellipsePath(18, 18, 13.6, 13.6);
    cel(ctx, wood, 18, 18, 27, WOOD, { shadow: 0.2, light: 0.12, line: 0.6, texture: 0.5, seed: 3 });
    // staves: parallel boards with dark seams and lit edges, and wood grain
    ctx.save();
    ctx.clip(wood);
    for (let x = 6; x <= 30; x += 4.6) {
      ctx.strokeStyle = WOOD.ink;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, 2);
      ctx.lineTo(x, 34);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,214,160,0.45)';
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.moveTo(x + 0.6, 2);
      ctx.lineTo(x + 0.6, 34);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(80,40,14,0.35)';
    ctx.lineWidth = 0.35;
    for (let i = 0; i < 10; i++) {
      const x = 7 + ((i * 41) % 22);
      ctx.beginPath();
      ctx.moveTo(x, 6 + (i % 3) * 3);
      ctx.quadraticCurveTo(x + 0.8, 18, x - 0.4, 30 - (i % 4) * 2);
      ctx.stroke();
    }
    ctx.restore();
    // rivets in the hoop
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const x = 18 + Math.cos(a) * 15;
      const y = 18 + Math.sin(a) * 15;
      ctx.fillStyle = IRON.dark;
      ctx.beginPath();
      ctx.arc(x + 0.2, y + 0.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = IRON.light;
      ctx.beginPath();
      ctx.arc(x - 0.15, y - 0.15, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // the banana brand, painted on
    const brand = new Path2D();
    brand.moveTo(12, 12);
    brand.quadraticCurveTo(26, 13, 23, 25);
    brand.quadraticCurveTo(19, 18, 12, 12);
    brand.closePath();
    cel(ctx, brand, 19, 17, 12, { light: '#fff27a', mid: '#ffd21f', dark: '#d99a0b', ink: '#6a4410' }, { shadow: 0.25, light: 0.2, line: 0.6, texture: 0 });
    glint(ctx, 10, 8.4, 4, 1.4, -0.6, 'rgba(230,240,255,0.7)');
  }, FINISH.prop);
}

/** Circular saw blade. Canvas 80 x 80 (blade radius 34 units at scale 1). */
export function paintSaw(): HTMLCanvasElement {
  const STEEL: Tones = { light: '#f4f8ff', mid: '#c0cad8', dark: '#76829a', ink: '#262c3c' };
  return sprite(80, 80, (ctx) => {
    // the blade: sixteen raked teeth, each with a bright ground edge
    const blade = new Path2D();
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 0.62) / n) * Math.PI * 2;
      const a2 = ((i + 1) / n) * Math.PI * 2;
      const p0 = [40 + Math.cos(a0) * 31, 40 + Math.sin(a0) * 31];
      const p1 = [40 + Math.cos(a1) * 37.5, 40 + Math.sin(a1) * 37.5];
      const p2 = [40 + Math.cos(a2) * 31, 40 + Math.sin(a2) * 31];
      if (i === 0) blade.moveTo(p0[0], p0[1]);
      blade.lineTo(p1[0], p1[1]);
      blade.quadraticCurveTo(40 + Math.cos((a1 + a2) / 2) * 33, 40 + Math.sin((a1 + a2) / 2) * 33, p2[0], p2[1]);
    }
    blade.closePath();
    cel(ctx, blade, 40, 40, 70, STEEL, { shadow: 0.18, light: 0.12, line: 1.2, texture: 0 });
    // brushed-steel arcs and the tensioning ring
    ctx.save();
    ctx.clip(blade);
    for (let r = 8; r < 30; r += 2.6) {
      ctx.strokeStyle = r % 5 < 2.6 ? 'rgba(255,255,255,0.28)' : 'rgba(60,70,100,0.18)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(40, 40, r, Math.PI * 0.9, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = STEEL.dark;
    ctx.lineWidth = 1.2;
    ctx.stroke(ellipsePath(40, 40, 24, 24));
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(40, 40, 23, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();
    // lightening holes, each with a lit lower lip
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = 40 + Math.cos(a) * 14;
      const y = 40 + Math.sin(a) * 14;
      ctx.fillStyle = '#2a3040';
      ctx.fill(ellipsePath(x, y, 3.4, 3.4));
      ctx.strokeStyle = 'rgba(230,240,255,0.7)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(x, y, 3, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    // the hub: a yellow-painted boss with a bolt
    const hub = ellipsePath(40, 40, 7, 7);
    cel(ctx, hub, 40, 40, 14, { light: '#fff09a', mid: '#ffcc2a', dark: '#c97c06', ink: '#4a2a04' }, { shadow: 0.25, light: 0.2, line: 1, texture: 0 });
    const bolt = new Path2D();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      if (k === 0) bolt.moveTo(40 + Math.cos(a) * 2.6, 40 + Math.sin(a) * 2.6);
      else bolt.lineTo(40 + Math.cos(a) * 2.6, 40 + Math.sin(a) * 2.6);
    }
    bolt.closePath();
    cel(ctx, bolt, 40, 40, 5, STEEL, { shadow: 0.3, light: 0.25, line: 0.6, texture: 0 });
    glint(ctx, 27, 24, 5, 1.6, -0.75, 'rgba(255,255,255,0.85)');
  }, { ...FINISH.prop, ao: 0, grain: 0.04 });
}

/** Saw housing arm and warning lamp, canvas 40 x 30. */
export function paintSawHousing(): HTMLCanvasElement {
  const STEEL: Tones = { light: '#a8b4c8', mid: '#6a7688', dark: '#3a4252', ink: '#1a1e28' };
  return sprite(40, 30, (ctx) => {
    const box = new Path2D();
    box.roundRect(2, 2, 36, 18, 5);
    cel(ctx, box, 20, 11, 22, STEEL, { shadow: 0.25, light: 0.2, line: 1.1, texture: 0.2 });
    // a panel seam and four bolts
    ctx.strokeStyle = STEEL.dark;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.roundRect(5, 4.4, 30, 6, 1.6);
    ctx.stroke();
    for (const [x, y] of [[6.4, 6], [33.6, 6]] as const) {
      ctx.fillStyle = STEEL.dark;
      ctx.fill(ellipsePath(x + 0.2, y + 0.2, 1, 1));
      ctx.fillStyle = STEEL.light;
      ctx.fill(ellipsePath(x - 0.2, y - 0.2, 0.5, 0.5));
    }
    // hazard stripes on a recessed plate
    ctx.save();
    const plate = new Path2D();
    plate.roundRect(4, 12, 32, 6, 2);
    ctx.clip(plate);
    for (let i = -2; i < 10; i++) {
      ctx.fillStyle = i % 2 ? '#2a2630' : '#ffcf1f';
      ctx.beginPath();
      ctx.moveTo(i * 5, 18);
      ctx.lineTo(i * 5 + 5, 18);
      ctx.lineTo(i * 5 + 11, 12);
      ctx.lineTo(i * 5 + 6, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,20,40,0.35)';
    ctx.fillRect(4, 12, 32, 1.2);
    ctx.restore();
    ctx.strokeStyle = STEEL.ink;
    ctx.lineWidth = 0.7;
    ctx.stroke(plate);
    const stem = new Path2D();
    stem.roundRect(15, 20, 10, 10, 2);
    cel(ctx, stem, 20, 25, 10, STEEL, { shadow: 0.3, light: 0.2, line: 0.9, texture: 0 });
  }, FINISH.prop);
}

export function paintLamp(on: boolean): HTMLCanvasElement {
  return sprite(12, 12, (ctx) => {
    const bulb = ellipsePath(6, 6, 4.5, 4.5);
    if (on) {
      ctx.fillStyle = radial(ctx, 5, 5, 0.5, 5, [
        [0, '#ffffff'],
        [0.4, '#ff6a4a'],
        [1, '#b0101a'],
      ]);
      ctx.fill(bulb);
    } else {
      cel(ctx, bulb, 6, 6, 9, { light: '#8a4a4a', mid: '#5a2a2a', dark: '#3a1414', ink: '#1e0a0a' }, { shadow: 0.25, light: 0.2, line: 0, texture: 0 });
    }
    // the cage over the glass
    ctx.strokeStyle = '#2a2430';
    ctx.lineWidth = 0.7;
    ctx.stroke(bulb);
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(6, 1.6);
    ctx.lineTo(6, 10.4);
    ctx.moveTo(1.6, 6);
    ctx.lineTo(10.4, 6);
    ctx.stroke();
    glint(ctx, 4.4, 4.2, 1.2, 0.7, -0.6, on ? 'rgba(255,255,255,1)' : 'rgba(255,220,220,0.6)');
  }, { ink: 0, rim: on ? 0 : 0.4, shade: 0, bounce: 0, grain: 0 });
}

/** Banana peel puddle. Canvas 40 x 16. */
export function paintPeel(): HTMLCanvasElement {
  const PEEL: Tones = { light: '#fff27a', mid: '#ffd21f', dark: '#d99a0b', ink: '#6a4410' };
  return sprite(40, 16, (ctx) => {
    // a wet shine on the ground under it
    ctx.fillStyle = 'rgba(255,240,180,0.35)';
    ctx.fill(ellipsePath(20, 13.8, 15, 1.9));
    // the two outer flaps lying flat, with their pale insides showing
    const flaps = new Path2D();
    flaps.moveTo(20, 9);
    flaps.quadraticCurveTo(8, 2, 3, 12);
    flaps.quadraticCurveTo(12, 9, 20, 13);
    flaps.quadraticCurveTo(28, 9, 37, 12);
    flaps.quadraticCurveTo(32, 2, 20, 9);
    flaps.closePath();
    cel(ctx, flaps, 20, 9, 18, PEEL, { shadow: 0.22, light: 0.16, line: 0.9, texture: 0 });
    ctx.save();
    ctx.clip(flaps);
    ctx.fillStyle = '#fff6cc';
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.quadraticCurveTo(12, 8.4, 20, 12.2);
    ctx.quadraticCurveTo(28, 8.4, 36, 12);
    ctx.lineTo(36, 14);
    ctx.lineTo(4, 14);
    ctx.closePath();
    ctx.fill();
    // brown bruises at the tips
    ctx.fillStyle = 'rgba(110,70,20,0.5)';
    ctx.fill(ellipsePath(5, 11.4, 2, 1.2));
    ctx.fill(ellipsePath(35, 11.4, 2, 1.2));
    ctx.restore();
    // the stem standing up from the middle
    ctx.lineCap = 'round';
    for (const [col, w] of [['#6a4410', 2.4], ['#c89a2a', 1.4]] as const) {
      ctx.beginPath();
      ctx.moveTo(20, 9.4);
      ctx.quadraticCurveTo(19, 2.6, 23, 1.4);
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    ctx.fillStyle = '#4a3010';
    ctx.fill(ellipsePath(23.2, 1.4, 1.1, 0.8));
    glint(ctx, 12, 6.6, 3, 0.8, -0.4, 'rgba(255,255,236,0.8)');
  }, FINISH.pickup);
}

/** Banana missile (boss projectile). Canvas 36 x 24. */
export function paintMissile(): HTMLCanvasElement {
  const PEEL: Tones = { light: '#fff27a', mid: '#ffd21f', dark: '#d99a0b', ink: '#6a4410' };
  return sprite(36, 24, (ctx) => {
    // a little exhaust flame behind it
    const flame = new Path2D();
    flame.moveTo(5, 12);
    flame.quadraticCurveTo(-1, 10, 0.4, 14.6);
    flame.quadraticCurveTo(-0.6, 17.6, 5, 16.4);
    flame.closePath();
    ctx.fillStyle = '#ff8a2a';
    ctx.fill(flame);
    ctx.fillStyle = '#fff2a0';
    ctx.fill(ellipsePath(3.6, 14.2, 1.6, 1.2));
    const body = new Path2D();
    body.moveTo(4, 14);
    body.quadraticCurveTo(16, 2, 32, 8);
    body.quadraticCurveTo(22, 12, 30, 20);
    body.quadraticCurveTo(14, 22, 4, 14);
    body.closePath();
    cel(ctx, body, 18, 12, 22, PEEL, { shadow: 0.24, light: 0.14, line: 1, texture: 0 });
    // the peel's ridge and two tail fins
    ctx.strokeStyle = PEEL.dark;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(6, 14);
    ctx.quadraticCurveTo(17, 10.6, 30, 12.6);
    ctx.stroke();
    for (const dy of [-1, 1]) {
      const fin = new Path2D();
      fin.moveTo(7, 14 + dy * 2);
      fin.lineTo(4, 14 + dy * 7);
      fin.lineTo(10, 14 + dy * 3);
      fin.closePath();
      cel(ctx, fin, 7, 14 + dy * 4, 6, { light: '#ff7a6a', mid: '#e02a32', dark: '#9a1424', ink: '#3a0a10' }, { shadow: 0.3, light: 0.2, line: 0.6, texture: 0 });
    }
    ctx.fillStyle = '#6b4a1e';
    ctx.fill(ellipsePath(32, 9, 2.4, 2.4));
    glint(ctx, 16, 7.6, 5, 1.2, -0.2, 'rgba(255,255,236,0.8)');
  }, FINISH.pickup);
}

/** Cherry bomb (boss projectile). Canvas 32 x 36. */
export function paintBomb(lit: boolean): HTMLCanvasElement {
  const T: Tones = lit
    ? { light: '#ffb0a8', mid: '#ff3a3a', dark: '#a8102a', ink: '#4a0616' }
    : { light: '#ff7a80', mid: '#c4102e', dark: '#6a0a20', ink: '#3a0412' };
  return sprite(32, 36, (ctx) => {
    // the fuse: a twisted cord, singed at the tip
    ctx.lineCap = 'round';
    for (const [col, w] of [['#3a2210', 2.4], ['#8a5524', 1.4]] as const) {
      ctx.beginPath();
      ctx.moveTo(16, 12);
      ctx.quadraticCurveTo(18, 4, 24, 3);
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,220,170,0.6)';
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    for (let t = 0.15; t < 0.9; t += 0.18) {
      const x = (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * 18 + t * t * 24;
      const y = (1 - t) * (1 - t) * 12 + 2 * (1 - t) * t * 4 + t * t * 3;
      ctx.moveTo(x - 0.6, y - 0.4);
      ctx.lineTo(x + 0.6, y + 0.4);
    }
    ctx.stroke();
    // a brass cap where the fuse goes in
    const cap = new Path2D();
    cap.roundRect(13, 9.4, 6, 3.4, 1);
    cel(ctx, cap, 16, 11, 5, { light: '#ffe08a', mid: '#d8a030', dark: '#8a5a14', ink: '#4a2a0a' }, { shadow: 0.3, light: 0.2, line: 0.6, texture: 0 });
    const ball = ellipsePath(16, 22, 12, 12);
    cel(ctx, ball, 16, 22, 24, T, { shadow: 0.24, light: 0.14, line: 1.1, texture: 0 });
    glint(ctx, 11, 16.6, 3.6, 1.8, -0.6, 'rgba(255,240,240,0.9)');
    glint(ctx, 14.6, 14.4, 0.8, 0.6, 0, 'rgba(255,255,255,0.95)');
    if (lit) {
      // the spark: a hot white core inside a ragged orange star
      const spark = new Path2D();
      for (let k = 0; k < 12; k++) {
        const r = k % 2 === 0 ? 4.4 : 1.6;
        const a = (k * Math.PI) / 6;
        if (k === 0) spark.moveTo(24.5 + Math.cos(a) * r, 3 + Math.sin(a) * r);
        else spark.lineTo(24.5 + Math.cos(a) * r, 3 + Math.sin(a) * r);
      }
      spark.closePath();
      ctx.fillStyle = '#ffb02a';
      ctx.fill(spark);
      ctx.fillStyle = '#fff6c8';
      ctx.fill(ellipsePath(24.5, 3, 1.5, 1.5));
    }
  }, FINISH.pickup);
}

/** Particle atlas: 8 cells of 96 px (soft dot, star, spark, petal, leaf, ring, square, cloud puff).
 *  White, tinted when drawn: the greys are shading (the tint multiplies them), lit from the upper left. */
export const PARTICLE_CELLS = { dot: 0, star: 1, spark: 2, petal: 3, leaf: 4, ring: 5, square: 6, puff: 7 } as const;
export function paintParticleAtlas(): HTMLCanvasElement {
  const cell = 96;
  const { canvas, ctx } = makeCanvas(cell * 8, cell);
  // (drawn in a 64-unit cell, scaled up: the shapes keep their old proportions at more resolution)
  ctx.scale(cell / 64, cell / 64);
  const c = (i: number) => i * 64 + 32;
  const halo = (x: number, r: number, a: number) => {
    ctx.fillStyle = radial(ctx, x, 32, 0, r, [
      [0, `rgba(255,255,255,${a})`],
      [0.5, `rgba(255,255,255,${a * 0.3})`],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(x - 32, 0, 64, 64);
  };
  // soft dot
  ctx.fillStyle = radial(ctx, c(0), 32, 0, 30, [
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255,255,255,0.8)'],
    [0.7, 'rgba(255,255,255,0.25)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  ctx.fillRect(0, 0, 64, 64);
  // star: a halo, then a plump star with softened points, pale grey toward its tips, a white heart
  halo(c(1), 31, 0.35);
  starPath(ctx, c(1), 32, 25, 0.44);
  ctx.fillStyle = radial(ctx, c(1) - 3, 29, 0, 26, [
    [0, '#ffffff'],
    [0.5, '#f4f4f4'],
    [1, '#c8c8c8'],
  ]);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d4d4d4';
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(c(1) - 3, 27, 5, 3.5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // spark: a twinkle, long thin rays crossed by a short diagonal pair, over a halo
  halo(c(2), 30, 0.45);
  starPath(ctx, c(2), 32, 30, 0.12, 4, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.save();
  ctx.translate(c(2), 32);
  ctx.rotate(Math.PI / 4);
  starPath(ctx, 0, 0, 13, 0.2, 4, 0);
  ctx.fillStyle = '#e8e8e8';
  ctx.fill();
  ctx.restore();
  // petal: a cherry petal, notched at its tip, cupped (a shaded crease down its middle) and
  // deeper toward the base where it was attached
  ctx.save();
  ctx.translate(c(3), 32);
  const petal = new Path2D();
  petal.moveTo(0, 25);
  petal.bezierCurveTo(-20, 12, -19, -16, -7, -23);
  petal.quadraticCurveTo(-2, -24, 0, -17);
  petal.quadraticCurveTo(2, -24, 7, -23);
  petal.bezierCurveTo(19, -16, 20, 12, 0, 25);
  ctx.fillStyle = linear(ctx, 0, 25, 0, -24, [
    [0, '#c4c4c4'],
    [0.45, '#f2f2f2'],
    [1, '#ffffff'],
  ]);
  ctx.fill(petal);
  ctx.save();
  ctx.clip(petal);
  ctx.fillStyle = 'rgba(150,150,150,0.35)';
  ctx.beginPath();
  ctx.ellipse(6, 4, 9, 22, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(150,150,150,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.quadraticCurveTo(-1, 2, 0, -14);
  ctx.stroke();
  ctx.restore();
  // leaf: two halves either side of the midrib (lit on the left, in shade on the right), veins and
  // a short stalk
  ctx.save();
  ctx.translate(c(4), 32);
  ctx.rotate(0.6);
  const half = (side: number) => {
    const p = new Path2D();
    p.moveTo(0, -26);
    p.quadraticCurveTo(18 * side, -2, 0, 24);
    p.closePath();
    return p;
  };
  ctx.fillStyle = '#ffffff';
  ctx.fill(half(-1));
  ctx.fillStyle = '#bcbcbc';
  ctx.fill(half(1));
  ctx.strokeStyle = '#a4a4a4';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 29);
  ctx.lineTo(0, -24);
  ctx.stroke();
  ctx.lineWidth = 1;
  for (let k = 0; k < 4; k++) {
    const y = 14 - k * 9;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(-5, y - 4, -9 + k, y - 9);
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(5, y - 4, 9 - k, y - 9);
    ctx.stroke();
  }
  ctx.restore();
  // ring: a crisp band with a soft glow either side
  ctx.beginPath();
  ctx.arc(c(5), 32, 24, 0, Math.PI * 2);
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  // square (confetti): a slip of paper folded once, one half in shade
  ctx.save();
  ctx.translate(c(6), 32);
  ctx.rotate(0.12);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-14, -9);
  ctx.lineTo(3, -9);
  ctx.lineTo(-1, 9);
  ctx.lineTo(-14, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0c0c0';
  ctx.beginPath();
  ctx.moveTo(3, -9);
  ctx.lineTo(14, -7);
  ctx.lineTo(13, 9);
  ctx.lineTo(-1, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // puff: a soft cauliflower of lobes, lit on its upper left and grey where it turns away below
  ctx.save();
  for (const [dx, dy, r] of [
    [0, 4, 21],
    [-11, -2, 15],
    [9, -6, 16],
    [-2, -13, 13],
    [14, 6, 12],
    [-15, 9, 11],
  ]) {
    ctx.fillStyle = radial(ctx, c(7) + dx, 32 + dy, 0, r + 6, [
      [0, 'rgba(255,255,255,0.95)'],
      [0.62, 'rgba(255,255,255,0.85)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.beginPath();
    ctx.arc(c(7) + dx, 32 + dy, r + 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = linear(ctx, c(7) - 18, 12, c(7) + 14, 54, [
    [0, '#ffffff'],
    [0.5, '#ececec'],
    [1, '#a8a8b0'],
  ]);
  ctx.fillRect(c(7) - 32, 0, 64, 64);
  ctx.restore();
  return canvas;
}

/** Soft radial glow for lights: a smooth, nearly exponential falloff (no visible rings). */
export function paintGlow(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = radial(ctx, 128, 128, 0, 128, [
    [0, 'rgba(255,255,255,1)'],
    [0.1, 'rgba(255,255,255,0.8)'],
    [0.25, 'rgba(255,255,255,0.55)'],
    [0.42, 'rgba(255,255,255,0.3)'],
    [0.62, 'rgba(255,255,255,0.14)'],
    [0.82, 'rgba(255,255,255,0.045)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

/** Blob shadow: soft ellipse, 128 x 32 px. */
export function paintShadow(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(256, 64);
  ctx.save();
  ctx.scale(2, 0.5);
  ctx.fillStyle = radial(ctx, 64, 64, 0, 64, [
    // a dense contact core right under the feet, then a soft falloff: grounds the figure
    [0, 'rgba(24,12,36,0.85)'],
    [0.3, 'rgba(24,12,36,0.55)'],
    [0.65, 'rgba(24,12,36,0.18)'],
    [1, 'rgba(24,12,36,0)'],
  ]);
  ctx.fillRect(0, 0, 128, 128);
  ctx.restore();
  return canvas;
}

/** Score popup text texture. */
export function paintText(text: string, color: string, size = 28): HTMLCanvasElement {
  const font = `900 ${size}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif`;
  const probe = makeCanvas(4, 4).ctx;
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + size;
  const { canvas, ctx } = makeCanvas(w, size * 1.6);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // a soft drop shadow, an edge inked in a deep shade of the text's own colour (never black), and
  // the face lit from above: pale at the top, full colour below
  const ink = mix(color, '#24102a', 0.72);
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.24;
  ctx.strokeStyle = 'rgba(20,8,24,0.35)';
  ctx.strokeText(text, w / 2 + size * 0.04, size * 0.8 + size * 0.08);
  ctx.strokeStyle = ink;
  ctx.strokeText(text, w / 2, size * 0.8);
  ctx.fillStyle = linear(ctx, 0, size * 0.8 - size * 0.45, 0, size * 0.8 + size * 0.4, [
    [0, mix(color, '#ffffff', 0.55)],
    [0.45, mix(color, '#ffffff', 0.15)],
    [0.55, color],
    [1, mix(color, ink, 0.25)],
  ]);
  ctx.fillText(text, w / 2, size * 0.8);
  return canvas;
}

/** HUD heart, 32 x 30: a full ruby heart or an empty dark socket. */
export function paintHudHeart(full: boolean): HTMLCanvasElement {
  return paintWorld(32, 30, (ctx) => {
    heartPath(ctx, 16, 2.4, 27);
    if (full) {
      // a deep crimson in cel steps (lit upper left, shade lower right) with a coloured, not black, edge
      fillOutline(
        ctx,
        radial(ctx, 10.5, 9, 1, 24, [
          [0, '#ff8f93'],
          [0.3, '#ec3343'],
          [0.72, '#cc1a30'],
          [1, '#93101f'],
        ]),
        '#5e0a16',
        2,
      );
      gloss(ctx, 10, 9, 4.6, 2.8, -0.6, 0.9);
      ellipse(ctx, 21.5, 17.5, 1.6, 1.6);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fill();
    } else {
      fillOutline(
        ctx,
        radial(ctx, 16, 16, 1, 18, [
          [0, 'rgba(70,40,80,0.55)'],
          [1, 'rgba(30,16,44,0.75)'],
        ]),
        OUTLINE,
        2.2,
      );
      heartPath(ctx, 16, 6.6, 18);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.stroke();
    }
  });
}

/** The Heart Container a boss leaves behind: a big glowing heart in a gold frame. Canvas 64 x 60. */
export function paintHeartContainer(): HTMLCanvasElement {
  return sprite(64, 60, (ctx) => {
    // halo
    const halo = radial(ctx, 32, 30, 2, 32, [
      [0, 'rgba(255,240,180,0.75)'],
      [0.55, 'rgba(255,190,120,0.25)'],
      [1, 'rgba(255,190,120,0)'],
    ]);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 64, 60);
    // gold frame
    heartPath(ctx, 32, 6, 50);
    fillOutline(
      ctx,
      linear(ctx, 0, 6, 0, 56, [
        [0, '#fff4b0'],
        [0.4, '#ffcd3c'],
        [1, '#c27608'],
      ]),
      OUTLINE,
      2.4,
    );
    // ruby core
    heartPath(ctx, 32, 11.5, 38);
    fillOutline(
      ctx,
      radial(ctx, 24, 18, 1, 34, [
        [0, '#ffd0d8'],
        [0.3, '#ff4f72'],
        [0.8, '#c3123c'],
        [1, '#7a0624'],
      ]),
      '#7a4a06',
      1.6,
    );
    gloss(ctx, 23, 19, 7, 4, -0.6, 0.85);
    // facet glints
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    starPath(ctx, 42, 32, 3.2, 0.3, 4, 0);
    ctx.fill();
    starPath(ctx, 15, 12, 2.4, 0.3, 4, 0);
    ctx.fill();
  }, FINISH.pickup);
}

/**
 * Checkpoint lantern on a curled wooden post. Canvas 48 x 96; the post foot is at x = 18, y = 96.
 * Unlit it is a cool glass shell; lit, a warm flame glows inside.
 */
export function paintLantern(lit: boolean): HTMLCanvasElement {
  return sprite(48, 96, (ctx) => {
    const WOOD = { light: '#d8a066', mid: '#a86e3c', dark: '#6a3e2e', ink: '#3a1e14' };
    const BRASS = { light: '#fff0a0', mid: '#e8b040', dark: '#a8662a', ink: '#4a2a10' };
    // post with a shepherd's-crook curl holding the lantern: ink line, then two wood tones
    const post = new Path2D();
    post.moveTo(18, 96);
    post.bezierCurveTo(17, 70, 19, 40, 20, 26);
    post.bezierCurveTo(21, 12, 33, 8, 34, 18);
    ctx.lineCap = 'round';
    ctx.lineWidth = 6.6;
    ctx.strokeStyle = WOOD.ink;
    ctx.stroke(post);
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = WOOD.mid;
    ctx.stroke(post);
    ctx.save();
    ctx.translate(-1.2, 0);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = WOOD.light;
    ctx.stroke(post);
    ctx.restore();
    // the post's bark: short dark nicks down the shadow side, and a twine binding
    ctx.strokeStyle = WOOD.dark;
    ctx.lineWidth = 0.5;
    for (let y = 34; y < 92; y += 5.5) {
      const x = 19.4 - (y - 34) * 0.018;
      ctx.beginPath();
      ctx.moveTo(x + 0.6, y);
      ctx.lineTo(x + 1.6, y + 1.8);
      ctx.stroke();
    }
    for (const [col, w] of [['#5a3a1a', 1.2], ['#d8b880', 0.6]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        ctx.moveTo(16.6, 70 + k * 1.6);
        ctx.lineTo(21.2, 69.2 + k * 1.6);
      }
      ctx.stroke();
    }
    // leaf tuft on the post
    const leafT = tones('#5ab45a', { warm: '#fff8a0', ink: '#1a4428' });
    ctx.save();
    ctx.translate(19, 62);
    for (const [r, k] of [
      [-0.9, 1],
      [-2.3, 0.85],
    ] as [number, number][]) {
      ctx.save();
      ctx.rotate(r);
      cel(ctx, ellipsePath(8 * k, 0, 8 * k, 3.4 * k), 8 * k, 0, 7, leafT, { line: 1, texture: 0, shadow: 0.3, light: 0.25 });
      ctx.restore();
    }
    ctx.restore();
    // hanger
    inkLine(
      ctx,
      [
        [34, 18],
        [34, 27],
      ],
      BRASS.ink,
      1.6,
    );
    // cap
    const cap = new Path2D();
    cap.moveTo(26, 32);
    cap.quadraticCurveTo(34, 24, 42, 32);
    cap.closePath();
    cel(ctx, cap, 34, 29, 10, BRASS, { line: 1.2, texture: 0, shadow: 0.25, light: 0.2 });
    // glass body
    const glass = new Path2D();
    glass.roundRect(27, 32, 14, 20, 5);
    if (lit) {
      cel(ctx, glass, 34, 42, 14, { light: '#fff8d0', mid: '#ffd060', dark: '#f08a3a', ink: '#6a2a10' }, { line: 1.3, texture: 0, shadow: 0.22, light: 0.3 });
      const flame = new Path2D();
      flame.moveTo(34, 36);
      flame.bezierCurveTo(37.5, 41, 37, 46, 34, 47.5);
      flame.bezierCurveTo(31, 46, 30.5, 41, 34, 36);
      ctx.fillStyle = '#ffffff';
      ctx.fill(flame);
    } else {
      cel(ctx, glass, 34, 42, 14, { light: '#d8f0ff', mid: '#8ab8e0', dark: '#5a6aa8', ink: '#1e2a50' }, { line: 1.3, texture: 0, shadow: 0.25, light: 0.2 });
      glint(ctx, 31, 37, 1.4, 3.4, 0);
    }
    // the frame: a centre bar and two side posts in brass, lit on their left edges
    for (const x of [27.6, 34, 40.4]) {
      ctx.strokeStyle = BRASS.ink;
      ctx.lineWidth = x === 34 ? 1 : 1.3;
      ctx.beginPath();
      ctx.moveTo(x, 32.6);
      ctx.lineTo(x, 51.6);
      ctx.stroke();
      ctx.strokeStyle = BRASS.light;
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.moveTo(x - 0.3, 33.4);
      ctx.lineTo(x - 0.3, 50.8);
      ctx.stroke();
    }
    // a ring at the top of the cap, and a vent band
    ctx.strokeStyle = BRASS.ink;
    ctx.lineWidth = 0.9;
    ctx.stroke(ellipsePath(34, 25.4, 1.6, 1.6));
    ctx.strokeStyle = BRASS.dark;
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    for (const x of [31, 33, 35, 37]) {
      ctx.moveTo(x, 29.6);
      ctx.lineTo(x, 31.2);
    }
    ctx.stroke();
    // base
    const base = new Path2D();
    base.roundRect(26, 51, 16, 4, 2);
    cel(ctx, base, 34, 53, 8, BRASS, { line: 1.1, texture: 0, shadow: 0.25, light: 0 });
    glint(ctx, 29.6, 52.2, 2, 0.5, 0, 'rgba(255,255,230,0.8)');
  }, lit ? { ...FINISH.prop, shade: 0.18 } : FINISH.prop);
}

/** Protection Bubble shell: a thin iridescent sphere, mostly transparent. Canvas 100 x 100. */
export function paintBubble(): HTMLCanvasElement {
  return sprite(100, 100, (ctx) => {
    ellipse(ctx, 50, 50, 47, 47);
    ctx.fillStyle = radial(ctx, 50, 50, 20, 48, [
      [0, 'rgba(150,220,255,0.02)'],
      [0.75, 'rgba(150,220,255,0.10)'],
      [0.93, 'rgba(200,240,255,0.42)'],
      [1, 'rgba(220,250,255,0.0)'],
    ]);
    ctx.fill();
    // thin-film bands sliding round the shell, as on a real soap bubble
    for (const [col, r, a0, a1, w] of [
      ['rgba(255,170,235,0.6)', 44.6, 0.1, 1.4, 1.6],
      ['rgba(150,235,255,0.6)', 43.2, 0.5, 2.0, 1.4],
      ['rgba(255,236,150,0.5)', 45.4, 1.6, 2.6, 1.2],
      ['rgba(190,255,200,0.5)', 44, 3.4, 4.4, 1.2],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(50, 50, r, a0, a1);
      ctx.stroke();
    }
    // iridescent rim
    ctx.lineWidth = 1.6;
    const rim = ctx.createLinearGradient(5, 5, 95, 95);
    rim.addColorStop(0, 'rgba(255,190,240,0.9)');
    rim.addColorStop(0.35, 'rgba(160,240,255,0.9)');
    rim.addColorStop(0.7, 'rgba(190,255,200,0.8)');
    rim.addColorStop(1, 'rgba(255,230,160,0.85)');
    ellipse(ctx, 50, 50, 46, 46);
    ctx.strokeStyle = rim;
    ctx.stroke();
    // a window reflection in the shell: a curved four-pane frame, and a bright pinpoint
    ctx.save();
    ctx.beginPath();
    ctx.arc(50, 50, 38, Math.PI * 1.06, Math.PI * 1.44);
    ctx.arc(50, 50, 28, Math.PI * 1.42, Math.PI * 1.08, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,220,255,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(50, 50, 33, Math.PI * 1.06, Math.PI * 1.44);
    ctx.moveTo(50 + Math.cos(Math.PI * 1.25) * 28, 50 + Math.sin(Math.PI * 1.25) * 28);
    ctx.lineTo(50 + Math.cos(Math.PI * 1.25) * 38, 50 + Math.sin(Math.PI * 1.25) * 38);
    ctx.stroke();
    ctx.restore();
    glint(ctx, 26, 30, 2.4, 2, 0, 'rgba(255,255,255,1)');
    ellipse(ctx, 70, 74, 4, 2.4, -0.7);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
  }, { ink: 0, rim: 0, shade: 0, bounce: 0, grain: 0 }, 4);
}

/** Treasure chest body (no lid). Canvas 64 x 40; the chest stands on y = 40. `royal` is the special-item chest. */
export function paintChestBody(royal: boolean): HTMLCanvasElement {
  return sprite(64, 40, (ctx) => {
    const wood = royal
      ? { light: '#e8905a', mid: '#c0603a', dark: '#7a2e30', ink: '#3a1014' }
      : { light: '#e0a868', mid: '#b47a44', dark: '#6e4434', ink: '#36200e' };
    const metal = royal
      ? { light: '#fff4b0', mid: '#f0c040', dark: '#b0702a', ink: '#4a2a10' }
      : { light: '#f4d88a', mid: '#c8963e', dark: '#7a5424', ink: '#3a2410' };
    const box = new Path2D();
    box.roundRect(3, 2, 58, 36, 5);
    cel(ctx, box, 32, 20, 40, wood, { line: 1.4, shadow: 0.22, light: 0.08, texture: 0.5, seed: royal ? 3 : 4 });
    // planks
    for (const y of [14, 26])
      inkLine(
        ctx,
        [
          [6, y],
          [58, y],
        ],
        'rgba(60,25,10,0.45)',
        1.1,
      );
    // metal bands and the lock plate
    for (const x of [10, 47]) {
      const b = new Path2D();
      b.roundRect(x, 2, 7, 36, 2);
      cel(ctx, b, x + 3.5, 20, 10, metal, { line: 1.2, texture: 0, shadow: 0.3, light: 0.3 });
    }
    // brass corner plates
    for (const [x, y] of [[3, 30], [53, 30]]) {
      const c = new Path2D();
      c.roundRect(x, y, 8, 8, 2);
      cel(ctx, c, x + 4, y + 4, 8, metal, { line: 1, texture: 0, shadow: 0.3, light: 0.3 });
    }
    // wood grain running along each plank, with a knot or two
    ctx.save();
    ctx.clip(box);
    ctx.strokeStyle = wood.dark;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 0.4;
    for (const [y0, k] of [[5, 1], [8.5, 2], [17, 3], [21, 4], [29.5, 5], [33.5, 6]] as const) {
      ctx.beginPath();
      ctx.moveTo(4, y0);
      for (let x = 4; x <= 60; x += 4) ctx.lineTo(x, y0 + Math.sin(x * 0.21 + k) * 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const [x, y] of royal ? [[21, 21]] : [[21, 21], [42, 33]]) {
      ctx.fillStyle = wood.dark;
      ctx.fill(ellipsePath(x, y, 1.6, 1));
      ctx.strokeStyle = wood.dark;
      ctx.lineWidth = 0.35;
      ctx.stroke(ellipsePath(x, y, 2.8, 1.7));
    }
    ctx.restore();
    // rivets down the bands
    for (const x of [13.5, 50.5])
      for (const y of [6, 20, 34]) {
        ctx.fillStyle = metal.dark;
        ctx.fill(ellipsePath(x + 0.2, y + 0.25, 1, 1));
        ctx.fillStyle = metal.light;
        ctx.fill(ellipsePath(x - 0.15, y - 0.15, 0.55, 0.55));
      }
    const plate = new Path2D();
    plate.roundRect(26, 4, 12, 14, 3);
    cel(ctx, plate, 32, 11, 12, metal, { line: 1.2, texture: 0, shadow: 0.25, light: 0.2 });
    // an engraved border on the lock plate
    ctx.strokeStyle = metal.dark;
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.roundRect(27.6, 5.6, 8.8, 10.8, 2);
    ctx.stroke();
    // the keyhole, with a lit lower lip
    ctx.fillStyle = metal.ink;
    ctx.fill(ellipsePath(32, 10, 1.8, 1.8));
    ctx.beginPath();
    ctx.moveTo(31, 10.6);
    ctx.lineTo(30.6, 14.2);
    ctx.lineTo(33.4, 14.2);
    ctx.lineTo(33, 10.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = metal.light;
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(30.4, 14.7);
    ctx.lineTo(33.6, 14.7);
    ctx.stroke();
    glint(ctx, 29, 6.4, 1.2, 0.7, -0.4, 'rgba(255,255,240,0.9)');
  }, FINISH.prop);
}

/** Chest lid, hinged along its bottom-back edge. Canvas 64 x 28 (hinge at the bottom). */
export function paintChestLid(royal: boolean): HTMLCanvasElement {
  return sprite(64, 28, (ctx) => {
    const wood = royal
      ? { light: '#f0a070', mid: '#d06e40', dark: '#843438', ink: '#3a1014' }
      : { light: '#ecb878', mid: '#c48a50', dark: '#7a4a38', ink: '#36200e' };
    const metal = royal
      ? { light: '#fff4b0', mid: '#f0c040', dark: '#b0702a', ink: '#4a2a10' }
      : { light: '#f4d88a', mid: '#c8963e', dark: '#7a5424', ink: '#3a2410' };
    const lid = new Path2D();
    lid.moveTo(2, 27);
    lid.lineTo(2, 14);
    lid.quadraticCurveTo(2, 2, 32, 2);
    lid.quadraticCurveTo(62, 2, 62, 14);
    lid.lineTo(62, 27);
    lid.closePath();
    cel(ctx, lid, 32, 14, 30, wood, { line: 1.4, shadow: 0.25, light: 0.15, texture: 0.5, seed: royal ? 5 : 6 });
    for (const x of [10, 47]) {
      const b = new Path2D();
      b.roundRect(x, 3.5, 7, 23.5, 2);
      cel(ctx, b, x + 3.5, 15, 10, metal, { line: 1.2, texture: 0, shadow: 0.3, light: 0.3 });
    }
    // grain following the lid's curve, and rivets on the bands
    ctx.save();
    ctx.clip(lid);
    ctx.strokeStyle = wood.dark;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 0.4;
    for (const k of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(3, 27 - k * 12);
      ctx.quadraticCurveTo(32, 2 + k * 22 - 8, 61, 27 - k * 12);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    for (const x of [13.5, 50.5])
      for (const y of [7, 21]) {
        ctx.fillStyle = metal.dark;
        ctx.fill(ellipsePath(x + 0.2, y + 0.25, 1, 1));
        ctx.fillStyle = metal.light;
        ctx.fill(ellipsePath(x - 0.15, y - 0.15, 0.55, 0.55));
      }
    if (royal) {
      const star = new Path2D();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? 5.5 : 2.5;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        if (k === 0) star.moveTo(32 + Math.cos(a) * r, 14 + Math.sin(a) * r);
        else star.lineTo(32 + Math.cos(a) * r, 14 + Math.sin(a) * r);
      }
      star.closePath();
      cel(ctx, star, 32, 14, 11, { light: '#ffffff', mid: '#fff6c0', dark: '#f0c040', ink: metal.ink }, { line: 0.9, texture: 0, shadow: 0.25, light: 0.2 });
    }
  }, FINISH.prop);
}

/** Item icons for the treasure cutscene and the HUD. Canvas 80 x 80. */
/**
 * The Acorn Shield, centred at (cx, cy) with radius r: an acorn cap turned into a shield, its
 * scales in rows, a wooden boss in the middle with a leaf on it.
 */
export function paintAcornShield(ctx: Ctx, cx: number, cy: number, r: number): void {
  ctx.save();
  // the cap
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 1.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = radial(
    ctx,
    cx,
    cy,
    r * 0.1,
    r * 1.1,
    [
      [0, '#c8925a'],
      [0.6, '#8a5a30'],
      [1, '#4a2c14'],
    ],
    cx - r * 0.35,
    cy - r * 0.4,
  );
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  // scales in rows, clipped to the cap
  ctx.clip();
  ctx.strokeStyle = 'rgba(50,26,10,0.55)';
  ctx.lineWidth = Math.max(1, r * 0.05);
  const step = r * 0.32;
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const x = cx + col * step + (row % 2 ? step / 2 : 0);
      const y = cy + row * step * 0.8;
      ctx.beginPath();
      ctx.arc(x, y - step * 0.2, step * 0.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
  // rim light
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.88, r * 0.96, 0, Math.PI * 1.1, Math.PI * 1.6);
  ctx.strokeStyle = 'rgba(255,220,170,0.6)';
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.stroke();
  // the wooden boss and its leaf
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.36, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fillStyle = radial(
    ctx,
    cx,
    cy,
    1,
    r * 0.4,
    [
      [0, '#f2d49a'],
      [1, '#b8834a'],
    ],
    cx - r * 0.1,
    cy - r * 0.12,
  );
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.2, cy + r * 0.16);
  ctx.quadraticCurveTo(cx - r * 0.18, cy - r * 0.22, cx + r * 0.2, cy - r * 0.18);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.18, cx - r * 0.2, cy + r * 0.16);
  ctx.fillStyle = '#5aa83a';
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.strokeStyle = '#2a5a1a';
  ctx.stroke();
}

/**
 * The Thorn Sword: a blade grown from a briar (pale heartwood with a green edge and little thorns
 * along its back), a crossguard of two leaves, a vine-wrapped grip and an acorn pommel. Drawn
 * pointing up from (cx, cy) at the pommel, len long, turned by angle.
 */
export function paintThornSword(ctx: Ctx, cx: number, cy: number, len: number, angle = 0): void {
  const k = len / 100;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  // blade
  ctx.beginPath();
  ctx.moveTo(-7, -30);
  ctx.quadraticCurveTo(-9, -70, -2, -98);
  ctx.lineTo(2, -100);
  ctx.quadraticCurveTo(10, -72, 7, -30);
  ctx.closePath();
  fillOutline(
    ctx,
    linear(ctx, -8, 0, 8, 0, [
      [0, '#7fcf5a'],
      [0.35, '#f4ecc8'],
      [0.7, '#e2cf96'],
      [1, '#5e9e3c'],
    ]),
    OUTLINE,
    3,
  );
  // the grain down the middle
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(-1, -66, 0, -92);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(140,100,50,0.55)';
  ctx.stroke();
  // thorns along the back edge
  for (const t of [-44, -58, -72, -84]) {
    const x = -8 + (t + 30) * -0.02;
    ctx.beginPath();
    ctx.moveTo(x + 1, t + 4);
    ctx.lineTo(x - 7, t - 3);
    ctx.lineTo(x + 1, t - 3);
    ctx.closePath();
    fillOutline(ctx, '#4f8a2e', OUTLINE, 1.6);
  }
  // crossguard: two leaves
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(sd * 12, -40, sd * 26, -30);
    ctx.quadraticCurveTo(sd * 14, -20, 0, -28);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(ctx, 0, -40, 0, -20, [
        [0, '#9be060'],
        [1, '#3f8a2a'],
      ]),
      OUTLINE,
      2.4,
    );
    ctx.beginPath();
    ctx.moveTo(sd * 3, -28);
    ctx.lineTo(sd * 20, -30);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(30,70,20,0.6)';
    ctx.stroke();
  }
  // grip, wrapped in vine
  roundRect(ctx, -5, -27, 10, 22, 4);
  fillOutline(ctx, '#8a5a2c', OUTLINE, 2.4);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5ea83a';
  for (let y = -24; y < -7; y += 5) {
    ctx.beginPath();
    ctx.moveTo(-5, y);
    ctx.lineTo(5, y + 3);
    ctx.stroke();
  }
  // acorn pommel
  ctx.beginPath();
  ctx.ellipse(0, -1, 7, 6, 0, 0, Math.PI * 2);
  fillOutline(ctx, '#c88a3c', OUTLINE, 2.4);
  ctx.beginPath();
  ctx.ellipse(0, -5, 7.5, 3.4, 0, Math.PI, 0);
  fillOutline(ctx, '#7a5228', OUTLINE, 2);
  ctx.restore();
}

export function paintItem(item: 'shield' | 'slingshot' | 'sword' | 'windBoots' | 'bubble' | 'melodica'): HTMLCanvasElement {
  if (item === 'melodica') return paintMelodica();
  return sprite(80, 80, (ctx) => {
    if (item === 'sword') {
      paintThornSword(ctx, 20, 64, 70, 0.62);
      return;
    }
    if (item === 'shield') {
      paintAcornShield(ctx, 40, 40, 32);
      return;
    }
    if (item === 'slingshot') {
      // Y-shaped wooden frame, a red rubber band and a pebble
      ctx.lineCap = 'round';
      const branch = (x0: number, y0: number, x1: number, y1: number) => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineWidth = 12;
        ctx.strokeStyle = OUTLINE;
        ctx.stroke();
        ctx.lineWidth = 8;
        ctx.strokeStyle = linear(ctx, x0 - 6, 0, x0 + 6, 0, [
          [0, '#d9a066'],
          [0.5, '#a86a34'],
          [1, '#6e4220'],
        ]);
        ctx.stroke();
      };
      branch(40, 74, 40, 44);
      branch(40, 46, 20, 14);
      branch(40, 46, 60, 14);
      // grip wrap
      roundRect(ctx, 34, 54, 12, 14, 3);
      fillOutline(
        ctx,
        linear(ctx, 0, 54, 0, 68, [
          [0, '#4a7fe0'],
          [1, '#2a4aa0'],
        ]),
        OUTLINE,
        1.6,
      );
      // band and pouch
      ctx.beginPath();
      ctx.moveTo(19, 15);
      ctx.quadraticCurveTo(40, 40, 61, 15);
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#ff4f5a';
      ctx.stroke();
      ellipse(ctx, 40, 27, 6.5, 6.5);
      fillOutline(
        ctx,
        radial(ctx, 38, 25, 1, 8, [
          [0, '#f0f2fa'],
          [1, '#7d8296'],
        ]),
        OUTLINE,
        1.6,
      );
    } else if (item === 'windBoots') {
      // a winged boot
      ctx.beginPath();
      ctx.moveTo(26, 12);
      ctx.lineTo(46, 12);
      ctx.lineTo(48, 46);
      ctx.quadraticCurveTo(70, 48, 70, 62);
      ctx.lineTo(70, 68);
      ctx.lineTo(22, 68);
      ctx.closePath();
      fillOutline(
        ctx,
        linear(ctx, 0, 12, 0, 68, [
          [0, '#7fe6ff'],
          [1, '#2a7ad0'],
        ]),
        OUTLINE,
        2.4,
      );
      roundRect(ctx, 20, 64, 52, 8, 3);
      fillOutline(ctx, '#f4f0ff', OUTLINE, 1.8);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(18 - i * 2, 28 + i * 8, 12 - i * 2, 4, -0.3, 0, Math.PI * 2);
        fillOutline(ctx, '#ffffff', OUTLINE, 1.4);
      }
      gloss(ctx, 34, 26, 4, 9, 0, 0.6);
    } else {
      ellipse(ctx, 40, 40, 32, 32);
      ctx.fillStyle = radial(ctx, 40, 40, 10, 33, [
        [0, 'rgba(160,230,255,0.15)'],
        [0.85, 'rgba(180,240,255,0.5)'],
        [1, 'rgba(220,250,255,0.9)'],
      ]);
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#8fe0ff';
      ctx.stroke();
      gloss(ctx, 28, 26, 9, 5, -0.7, 0.9);
    }
  }, FINISH.pickup);
}

/** A brass bell hanging from a little cloud. Canvas 72 x 90; the bell's centre is at (36, 52). */
export function paintBell(): HTMLCanvasElement {
  const CLOUD: Tones = { light: '#ffffff', mid: '#eef3ff', dark: '#b8c6ec', ink: '#4a5a8a' };
  const GOLD: Tones = { light: '#fff0a0', mid: '#ffc232', dark: '#b06a0c', ink: '#4a2a06' };
  return sprite(72, 90, (ctx) => {
    // the cloud it hangs from: one cel cluster with a soft blue ink round the outside
    const cloud = new Path2D();
    for (const [x, y, r] of [
      [22, 14, 11],
      [36, 10, 14],
      [50, 14, 11],
      [30, 18, 9],
      [43, 18, 9],
    ] as [number, number, number][]) {
      cloud.moveTo(x + r, y);
      cloud.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
    }
    ctx.strokeStyle = CLOUD.ink;
    ctx.lineWidth = 2;
    ctx.stroke(cloud);
    cel(ctx, cloud, 36, 14, 30, CLOUD, { shadow: 0.24, light: 0.1, line: 0, texture: 0.3, seed: 2 });
    // a short chain of three links
    for (let k = 0; k < 3; k++) {
      const y = 21 + k * 3.6;
      ctx.strokeStyle = GOLD.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke(ellipsePath(36, y, k % 2 ? 0.9 : 1.6, 2.1));
      ctx.strokeStyle = GOLD.mid;
      ctx.lineWidth = 0.7;
      ctx.stroke(ellipsePath(36, y, k % 2 ? 0.9 : 1.6, 2.1));
    }
    // the bell: a cel-shaded gold dome with a flared lip, a crown and two raised bands
    const bell = new Path2D();
    bell.moveTo(22, 68);
    bell.bezierCurveTo(24, 58, 23, 34, 36, 32);
    bell.bezierCurveTo(49, 34, 48, 58, 50, 68);
    bell.quadraticCurveTo(52, 72, 56, 72);
    bell.lineTo(16, 72);
    bell.quadraticCurveTo(20, 72, 22, 68);
    bell.closePath();
    // the clapper first, peeking out under the lip
    const clapper = ellipsePath(36, 76, 5, 5);
    cel(ctx, clapper, 36, 76, 10, { light: '#f0b040', mid: '#c8860e', dark: '#7a4a06', ink: GOLD.ink }, { shadow: 0.3, light: 0.25, line: 1, texture: 0 });
    cel(ctx, bell, 36, 52, 40, GOLD, { shadow: 0.22, light: 0.14, line: 1.3, texture: 0.2 });
    ctx.save();
    ctx.clip(bell);
    for (const y of [42, 64]) {
      ctx.fillStyle = GOLD.dark;
      ctx.fillRect(10, y, 52, 1.6);
      ctx.fillStyle = GOLD.light;
      ctx.fillRect(10, y - 0.8, 52, 0.8);
    }
    // the inside of the mouth
    ctx.fillStyle = '#6a3a06';
    ctx.fill(ellipsePath(36, 72, 19, 2.6));
    ctx.restore();
    const crown = new Path2D();
    crown.roundRect(32.4, 29, 7.2, 4.6, 2);
    cel(ctx, crown, 36, 31, 6, GOLD, { shadow: 0.3, light: 0.25, line: 0.9, texture: 0 });
    glint(ctx, 29.6, 46, 2, 7, 0.12, 'rgba(255,255,240,0.85)');
    // target rings so it reads as "shoot me"
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(232,52,64,0.95)';
    ctx.stroke(ellipsePath(36, 55, 7, 7));
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = 'rgba(255,240,220,0.9)';
    ctx.stroke(ellipsePath(36, 55, 8.4, 8.4));
    ctx.fillStyle = 'rgba(232,52,64,0.95)';
    ctx.fill(ellipsePath(36, 55, 2.4, 2.4));
  }, FINISH.prop);
}

/** A fluffy cloud bridge segment, tileable in x. Canvas 128 x 40; the walking surface is at y = 12. */
export function paintCloudBridge(): HTMLCanvasElement {
  // tiles across: the puffs at x = 0 and 128 match. Cel cloud: a cool lower band, a lit crown
  // on every puff and a soft blue line only round the outside (no finish: it must stay seamless)
  return paintWorld(128, 40, (ctx) => {
    const puffs: [number, number, number][] = [
      [0, 20, 16],
      [24, 16, 15],
      [48, 21, 17],
      [72, 16, 15],
      [96, 20, 16],
      [120, 17, 15],
      [128, 20, 16],
    ];
    const all = new Path2D();
    for (const [x, y, r] of puffs) {
      all.moveTo(x + r, y);
      all.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2);
    }
    ctx.strokeStyle = '#5a6aa0';
    ctx.lineWidth = 2.2;
    ctx.stroke(all);
    ctx.fillStyle = '#c4d2f4';
    ctx.fill(all);
    ctx.save();
    ctx.clip(all);
    // each puff's lit body, set up and left of its shadow
    for (const [x, y, r] of puffs) {
      ctx.fillStyle = '#eef4ff';
      ctx.fill(ellipsePath(x - r * 0.12, y - r * 0.16, r * 0.9, r * 0.72));
    }
    for (const [x, y, r] of puffs) {
      ctx.fillStyle = '#ffffff';
      ctx.fill(ellipsePath(x - r * 0.3, y - r * 0.42, r * 0.5, r * 0.3));
    }
    // the underside in a cool violet shade
    ctx.fillStyle = 'rgba(130,140,210,0.35)';
    ctx.fillRect(0, 30, 128, 10);
    ctx.restore();
  });
}

/** Slingshot pebble. Canvas 16 x 16. */
export function paintPebble(): HTMLCanvasElement {
  return sprite(16, 16, (ctx) => {
    const stone = new Path2D();
    stone.moveTo(2.4, 8.6);
    stone.bezierCurveTo(2, 4.4, 5.6, 2.4, 8.6, 2.6);
    stone.bezierCurveTo(12.4, 2.8, 14.2, 5.6, 13.8, 8.8);
    stone.bezierCurveTo(13.4, 12, 10.6, 13.6, 7.6, 13.4);
    stone.bezierCurveTo(4.6, 13.2, 2.6, 11.4, 2.4, 8.6);
    stone.closePath();
    cel(ctx, stone, 8, 8, 12, { light: '#f0f2fa', mid: '#b8bcd0', dark: '#6c7088', ink: '#2a2c3c' }, { shadow: 0.24, light: 0.18, line: 0.8, texture: 0.4, seed: 5 });
    // speckle
    ctx.fillStyle = 'rgba(70,74,100,0.5)';
    for (const [x, y] of [[6, 9], [9.4, 7], [10.6, 10.6], [5, 6.4]] as const) ctx.fill(ellipsePath(x, y, 0.4, 0.35));
    glint(ctx, 6, 5, 1.4, 0.7, -0.5, 'rgba(255,255,255,0.9)');
  }, FINISH.pickup);
}

/** The underside of an opened chest lid, seen standing up behind the chest. Canvas 64 x 34 (hinge at the bottom). */
export function paintChestLidInside(royal: boolean): HTMLCanvasElement {
  // the lid's underside, seen as it swings open: dark planks in the shadow of the lid, a metal rim
  const WOOD: Tones = royal
    ? { light: '#a04a28', mid: '#7a3218', dark: '#4a1a0c', ink: '#2a0c06' }
    : { light: '#a06a38', mid: '#7f4c22', dark: '#4c2c12', ink: '#2a180a' };
  return sprite(64, 34, (ctx) => {
    const inside = new Path2D();
    inside.moveTo(4, 33);
    inside.lineTo(2, 12);
    inside.quadraticCurveTo(4, 2, 32, 2);
    inside.quadraticCurveTo(60, 2, 62, 12);
    inside.lineTo(60, 33);
    inside.closePath();
    cel(ctx, inside, 32, 18, 36, WOOD, { line: 1.2, shadow: 0.2, light: 0.08, texture: 0.5, seed: royal ? 8 : 9 });
    ctx.save();
    ctx.clip(inside);
    ctx.strokeStyle = WOOD.ink;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.6;
    for (const x of [16, 25, 34, 43, 52]) {
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.lineTo(x + (x - 32) * 0.08, 33);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // the treasure's glow catching the lower boards
    ctx.fillStyle = 'rgba(255,200,90,0.25)';
    ctx.fill(ellipsePath(32, 34, 26, 8));
    ctx.restore();
    // the metal rim round the inside
    for (const [col, w] of [[royal ? '#7a4a14' : '#4a4c58', 2.2], [royal ? '#ffcf4a' : '#b8bccb', 1.3]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(8, 30);
      ctx.lineTo(7, 13);
      ctx.quadraticCurveTo(9, 7, 32, 7);
      ctx.quadraticCurveTo(55, 7, 57, 13);
      ctx.lineTo(56, 30);
      ctx.stroke();
    }
  }, FINISH.prop);
}

/** Light pouring out of an open chest. Canvas 64 x 20. */
export function paintChestMouth(): HTMLCanvasElement {
  return sprite(64, 20, (ctx) => {
    const mouth = ellipsePath(32, 10, 28, 8);
    ctx.fillStyle = radial(ctx, 32, 10, 1, 28, [
      [0, '#fffbe0'],
      [0.45, '#ffd86a'],
      [0.85, '#c07a20'],
      [1, '#6a3a10'],
    ]);
    ctx.fill(mouth);
    // coins and a gem glinting in the light
    for (const [x, y, c] of [[24, 9, '#ffe066'], [29, 11.6, '#ffd040'], [38, 10.4, '#ffe066'], [34, 8, '#5ef0b4']] as const) {
      ctx.fillStyle = c;
      ctx.fill(ellipsePath(x, y, 2, 1.1));
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill(ellipsePath(x - 0.6, y - 0.3, 0.6, 0.35));
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#4a2a0e';
    ctx.stroke(mouth);
  }, { ink: 0, rim: 0, shade: 0, bounce: 0, grain: 0.04 });
}

/** A memory (the Memory Rift): a soft pearl of light with a small golden heart inside. Canvas 44 x 44. */
export function paintMemory(): HTMLCanvasElement {
  return sprite(44, 44, (ctx) => {
    const g = ctx.createRadialGradient(18, 16, 2, 22, 22, 20);
    g.addColorStop(0, 'rgba(255,255,250,1)');
    g.addColorStop(0.45, 'rgba(255,240,205,0.95)');
    g.addColorStop(0.85, 'rgba(255,205,150,0.75)');
    g.addColorStop(1, 'rgba(255,190,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(22, 22, 20, 0, Math.PI * 2);
    ctx.fill();
    // the heart inside
    ctx.fillStyle = 'rgba(255,170,120,0.9)';
    ctx.beginPath();
    ctx.moveTo(22, 29);
    ctx.bezierCurveTo(12, 22, 15, 13, 22, 18);
    ctx.bezierCurveTo(29, 13, 32, 22, 22, 29);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(16, 14, 4, 2.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }, { ...FINISH.pickup, ink: 0, shade: 0.1 });
}

/** The round hen: a plump cream ball of a bird with a red comb, a sleepy unbothered face and stubby
 * legs. Canvas 64 x 60, feet at the bottom, facing right. */
export function paintHen(): HTMLCanvasElement {
  const FEATHER: Tones = { light: '#fffdf4', mid: '#f1e4cc', dark: '#c2aea6', ink: '#7a5c4c' };
  const COMB: Tones = { light: '#ff7a6a', mid: '#e2303e', dark: '#9a1832', ink: '#5a0a1a' };
  const BEAK: Tones = { light: '#ffd27a', mid: '#f4a028', dark: '#b86a1a', ink: '#6a3a0a' };
  return finish(
    paintWorld(
      64,
      60,
      (ctx) => {
        // legs: scaled shanks and three-toed feet
        for (const x of [26, 38]) {
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#a8601a';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(x, 46);
          ctx.lineTo(x, 56);
          ctx.stroke();
          ctx.strokeStyle = '#f0a03a';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.strokeStyle = '#a8601a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x, 56);
          ctx.lineTo(x + 6, 57.4);
          ctx.moveTo(x, 56);
          ctx.lineTo(x + 2.6, 58.2);
          ctx.moveTo(x, 56);
          ctx.lineTo(x - 3, 57.2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(120,60,10,0.6)';
          ctx.lineWidth = 0.5;
          for (let y = 48; y < 55; y += 2) {
            ctx.beginPath();
            ctx.moveTo(x - 1, y);
            ctx.lineTo(x + 1, y + 0.6);
            ctx.stroke();
          }
        }
        // tail: three stacked plumes
        for (const [dx, dy, k] of [[0, 0, 1], [3, 3, 0.85], [-2, 5, 0.75]] as const) {
          const tail = new Path2D();
          tail.moveTo(13 + dx, 27 + dy);
          tail.quadraticCurveTo(2 + dx, 15 + dy - 4 * k, 7 + dx, 6 + dy);
          tail.quadraticCurveTo(15 + dx, 14 + dy, 19 + dx, 23 + dy);
          tail.closePath();
          cel(ctx, tail, 11 + dx, 16 + dy, 14, FEATHER, { shadow: 0.2, light: 0.15, line: 0.9, texture: 0.3 });
        }
        // the plump body
        const body = new Path2D();
        body.ellipse(32, 31, 21, 19, 0, 0, Math.PI * 2);
        cel(ctx, body, 32, 31, 42, FEATHER, { shadow: 0.16, light: 0.1, line: 1.1, texture: 0.5, seed: 9 });
        // breast feathers: rows of soft scallops in the shade tone
        ctx.save();
        ctx.clip(body);
        ctx.strokeStyle = FEATHER.dark;
        ctx.lineWidth = 0.8;
        ctx.globalAlpha = 0.7;
        for (let row = 0; row < 3; row++) {
          for (let i = 0; i < 4; i++) {
            const x = 36 + i * 4 - row * 2;
            const y = 36 + row * 4;
            ctx.beginPath();
            ctx.arc(x, y, 2.4, 0.2, Math.PI - 0.2);
            ctx.stroke();
          }
        }
        ctx.restore();
        // comb and wattle
        for (const [x, y, r] of [[40, 12, 4], [45, 11, 4.4], [50, 13, 3.6]] as const) {
          const lobe = new Path2D();
          lobe.arc(x, y + 2, r, 0, Math.PI * 2);
          cel(ctx, lobe, x, y + 2, r * 2, COMB, { shadow: 0.24, light: 0.2, line: 0.8, texture: 0 });
        }
        const wattle = new Path2D();
        wattle.ellipse(51, 33, 3, 4.6, 0, 0, Math.PI * 2);
        cel(ctx, wattle, 51, 33, 8, COMB, { shadow: 0.24, light: 0.2, line: 0.8, texture: 0 });
        // beak: upper and lower mandible
        const beak = new Path2D();
        beak.moveTo(51, 24);
        beak.quadraticCurveTo(57, 25, 60.4, 28);
        beak.lineTo(51, 31);
        beak.closePath();
        cel(ctx, beak, 55, 27.4, 9, BEAK, { shadow: 0.24, light: 0.2, line: 0.8, texture: 0 });
        ctx.strokeStyle = BEAK.ink;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(52, 27.8);
        ctx.lineTo(59, 28.1);
        ctx.stroke();
        // a sleepy, unbothered eye with a heavy lid
        ctx.beginPath();
        ctx.moveTo(40.6, 22.6);
        ctx.quadraticCurveTo(44.5, 25.8, 48.4, 22.6);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#3a2224';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(41.4, 21.2);
        ctx.quadraticCurveTo(44.5, 20.2, 47.6, 21.4);
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = FEATHER.dark;
        ctx.stroke();
        // blush
        ctx.beginPath();
        ctx.ellipse(44, 30, 3.4, 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,130,130,0.45)';
        ctx.fill();
      },
      SPX,
    ),
    { ...FINISH.creature, ao: 0.12, aoFrom: 0.7, unit: SPX },
  );
}

/** One of the round hen's wings. Canvas 30 x 22, the shoulder at the left. */
export function paintHenWing(): HTMLCanvasElement {
  const FEATHER: Tones = { light: '#fffbf0', mid: '#ece0c6', dark: '#bca898', ink: '#7a5c4c' };
  return finish(
    paintWorld(30, 22, (ctx) => {
      const wing = new Path2D();
      wing.moveTo(3, 8);
      wing.quadraticCurveTo(14, 0, 27, 6);
      wing.quadraticCurveTo(22, 12, 26, 15);
      wing.quadraticCurveTo(18, 20, 10, 17);
      wing.quadraticCurveTo(3, 15, 3, 8);
      wing.closePath();
      cel(ctx, wing, 14, 10, 22, FEATHER, { shadow: 0.2, light: 0.14, line: 1, texture: 0.3 });
      // flight feathers: long strokes fanning to the tip
      ctx.save();
      ctx.clip(wing);
      ctx.strokeStyle = FEATHER.dark;
      ctx.lineWidth = 0.8;
      for (const [y0, y1] of [[9, 7], [11, 11], [13, 14.6]] as const) {
        ctx.beginPath();
        ctx.moveTo(9, y0);
        ctx.quadraticCurveTo(18, y0 + 0.6, 26, y1);
        ctx.stroke();
      }
      ctx.restore();
    }, SPX),
    { ...FINISH.creature, unit: SPX },
  );
}

export function paintPeelFlap(): HTMLCanvasElement {
  const PEEL: Tones = { light: '#fff27a', mid: '#ffd83a', dark: '#d99a0b', ink: '#6a4410' };
  return sprite(34, 80, (ctx) => {
    const flap = new Path2D();
    flap.moveTo(8, 78);
    flap.bezierCurveTo(2, 50, 6, 22, 22, 6);
    flap.quadraticCurveTo(30, 2, 30, 10);
    flap.bezierCurveTo(22, 26, 20, 52, 26, 78);
    flap.closePath();
    cel(ctx, flap, 17, 40, 30, PEEL, { shadow: 0.2, light: 0.14, line: 1.2, texture: 0.3 });
    // the pale inside of the peel shows along one edge, with its stringy fibres
    ctx.save();
    ctx.clip(flap);
    ctx.fillStyle = '#fff4c0';
    ctx.beginPath();
    ctx.moveTo(18, 78);
    ctx.bezierCurveTo(16, 52, 18, 28, 28, 10);
    ctx.lineTo(40, 10);
    ctx.lineTo(40, 80);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,190,110,0.6)';
    ctx.lineWidth = 0.5;
    for (const dx of [2.2, 4.4]) {
      ctx.beginPath();
      ctx.moveTo(18 + dx, 78);
      ctx.bezierCurveTo(16 + dx, 52, 18 + dx, 30, 28 + dx * 0.4, 12);
      ctx.stroke();
    }
    // the ridge along the outside, and sugar spots
    ctx.strokeStyle = PEEL.dark;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(10, 76);
    ctx.bezierCurveTo(6, 50, 10, 26, 22, 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(120,70,20,0.5)';
    for (const [x, y, r] of [[9, 56, 0.9], [11, 40, 0.7], [8.4, 64, 0.6]] as const) ctx.fill(ellipsePath(x, y, r * 1.3, r));
    ctx.fillStyle = '#6a4a2a';
    ctx.beginPath();
    ctx.arc(28, 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, FINISH.pickup);
}

/** A drain valve on a seabed pipe: a bronze wheel with four spokes, for Sponge's arena. 64 x 64. */
export function paintValve(): HTMLCanvasElement {
  const BRONZE: Tones = { light: '#ffd890', mid: '#c88a3a', dark: '#7a4a1a', ink: '#3a200a' };
  return sprite(64, 64, (ctx) => {
    const c = 32;
    // four spokes behind the rim, each a cel bar
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(a);
      const spoke = new Path2D();
      spoke.roundRect(0, -3, 22, 6, 2);
      cel(ctx, spoke, 11, 0, 8, BRONZE, { shadow: 0.3, light: 0.25, line: 0.9, texture: 0 });
      ctx.restore();
    }
    // the rim: a torus, lit on its upper left and shaded on the lower right
    const rim = new Path2D();
    rim.arc(c, c, 26, 0, Math.PI * 2);
    rim.arc(c, c, 19, 0, Math.PI * 2, true);
    cel(ctx, rim, c, c, 52, BRONZE, { shadow: 0.16, light: 0.1, line: 1.1, texture: 0.3 });
    ctx.save();
    ctx.clip(rim, 'evenodd');
    ctx.strokeStyle = 'rgba(255,240,200,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(c, c, 23.6, Math.PI * 1.0, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();
    // grips round the rim
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const x = c + Math.cos(a) * 22.5;
      const y = c + Math.sin(a) * 22.5;
      ctx.fillStyle = BRONZE.dark;
      ctx.fill(ellipsePath(x + 0.3, y + 0.4, 2.4, 2.4));
      ctx.fillStyle = '#f0c878';
      ctx.fill(ellipsePath(x - 0.2, y - 0.2, 1.9, 1.9));
    }
    // verdigris in the hollows
    ctx.fillStyle = 'rgba(90,170,150,0.5)';
    for (const [x, y, r] of [[c + 14, c + 17, 2], [c - 18, c + 12, 1.6], [c + 19, c - 6, 1.4]] as const) ctx.fill(ellipsePath(x, y, r * 1.3, r));
    const hub = ellipsePath(c, c, 8, 8);
    cel(ctx, hub, c, c, 16, { light: '#fff0b0', mid: '#e8b860', dark: '#9a6a2a', ink: BRONZE.ink }, { shadow: 0.25, light: 0.2, line: 1, texture: 0 });
    ctx.fillStyle = BRONZE.ink;
    ctx.fill(ellipsePath(c, c, 2.2, 2.2));
    glint(ctx, c - 10, c - 14, 5, 2, -0.6, 'rgba(255,250,230,0.9)');
  }, FINISH.prop);
}

/** The pipe the valve sits on: a short bronze stub coming up out of the sand. 40 x 70. */
export function paintValvePipe(): HTMLCanvasElement {
  const PIPE: Tones = { light: '#c8a47a', mid: '#8a6a4a', dark: '#4e3a28', ink: '#26180e' };
  return sprite(40, 70, (ctx) => {
    const pipe = new Path2D();
    pipe.roundRect(10, 6, 20, 64, 4);
    cel(ctx, pipe, 20, 38, 22, PIPE, { shadow: 0.3, light: 0.26, line: 1.1, texture: 0.4 });
    // rust streaks and barnacles
    ctx.save();
    ctx.clip(pipe);
    ctx.fillStyle = 'rgba(150,70,30,0.35)';
    for (const [x, y, h] of [[22, 20, 18], [14, 36, 12], [26, 40, 10]] as const) ctx.fillRect(x, y, 1.4, h);
    ctx.restore();
    for (const [x, y] of [[25, 14], [13, 46], [27, 30]] as const) {
      ctx.fillStyle = '#d8d0c0';
      ctx.fill(ellipsePath(x, y, 1.6, 1.3));
      ctx.fillStyle = '#6a6458';
      ctx.fill(ellipsePath(x, y - 0.2, 0.6, 0.5));
    }
    const flange = new Path2D();
    flange.roundRect(6, 54, 28, 10, 3);
    cel(ctx, flange, 20, 59, 14, { light: '#e0bc8a', mid: '#a8845a', dark: '#5e4430', ink: PIPE.ink }, { shadow: 0.3, light: 0.25, line: 1, texture: 0 });
    for (const x of [10, 20, 30]) {
      ctx.fillStyle = PIPE.dark;
      ctx.fill(ellipsePath(x + 0.2, 59.3, 1.2, 1.2));
      ctx.fillStyle = PIPE.light;
      ctx.fill(ellipsePath(x - 0.2, 58.8, 0.6, 0.6));
    }
  }, FINISH.prop);
}

/** An iron anchor: ring, shank, stock and two barbed flukes, dark iron with sea-green rust. 56 x 64. */
export function paintAnchor(): HTMLCanvasElement {
  const IRON: Tones = { light: '#8a96a6', mid: '#4a5462', dark: '#2a3038', ink: '#0e1218' };
  return sprite(56, 64, (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // one silhouette for the whole anchor: ink, the iron, then a lit edge along the upper-left
    const shape = new Path2D();
    shape.arc(28, 9, 6, 0, Math.PI * 2);
    const bars = () => {
      ctx.beginPath();
      ctx.moveTo(28, 15);
      ctx.lineTo(28, 54);
      ctx.moveTo(15, 22);
      ctx.lineTo(41, 22);
      ctx.moveTo(8, 38);
      ctx.quadraticCurveTo(12, 56, 28, 56);
      ctx.quadraticCurveTo(44, 56, 48, 38);
    };
    for (const [col, w, dx] of [[IRON.ink, 8.6, 0], [IRON.dark, 6.2, 0], [IRON.mid, 4, -0.7], [IRON.light, 1.2, -1.8]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.save();
      ctx.translate(dx, dx);
      ctx.beginPath();
      ctx.arc(28, 9, 6, 0, Math.PI * 2);
      ctx.lineWidth = w * 0.7;
      ctx.stroke();
      ctx.lineWidth = w;
      bars();
      ctx.stroke();
      ctx.restore();
    }
    for (const sx of [-1, 1]) {
      const fluke = new Path2D();
      fluke.moveTo(28 + sx * 20, 33);
      fluke.lineTo(28 + sx * 26.5, 44.5);
      fluke.quadraticCurveTo(28 + sx * 20, 42, 28 + sx * 14.6, 44.5);
      fluke.closePath();
      cel(ctx, fluke, 28 + sx * 21, 40, 12, IRON, { shadow: 0.3, light: 0.2, line: 1, texture: 0 });
    }
    // sea-green rust and barnacles
    ctx.fillStyle = 'rgba(90,170,150,0.6)';
    for (const [x, y, r] of [[27, 40, 2.2], [17, 52, 1.8], [38, 50, 2], [31, 28, 1.4], [44, 44, 1.2]] as const) ctx.fill(ellipsePath(x, y, r * 1.2, r));
    for (const [x, y] of [[29.6, 46], [22, 55]] as const) {
      ctx.fillStyle = '#d8d0c0';
      ctx.fill(ellipsePath(x, y, 1.4, 1.1));
      ctx.fillStyle = '#5a5448';
      ctx.fill(ellipsePath(x, y - 0.2, 0.5, 0.4));
    }
    glint(ctx, 25.6, 30, 1, 4, 0, 'rgba(220,235,255,0.75)');
    void shape;
  }, FINISH.prop);
}

/** The rack an anchor hangs on: two driftwood posts and a crossbar. 80 x 86. */
export function paintAnchorRack(): HTMLCanvasElement {
  const WOOD: Tones = { light: '#c8a072', mid: '#8a6a48', dark: '#4e3a26', ink: '#26180c' };
  return sprite(80, 86, (ctx) => {
    for (const x of [10, 62]) {
      const post = new Path2D();
      post.roundRect(x, 10, 9, 76, 3);
      cel(ctx, post, x + 4.5, 48, 11, WOOD, { shadow: 0.3, light: 0.25, line: 1, texture: 0.5, seed: x });
      // grain and weathered splits
      ctx.strokeStyle = WOOD.dark;
      ctx.lineWidth = 0.4;
      for (let y = 18; y < 82; y += 7) {
        ctx.beginPath();
        ctx.moveTo(x + 2.4 + (y % 3), y);
        ctx.lineTo(x + 2.8 + (y % 3), y + 4);
        ctx.stroke();
      }
    }
    const beam = new Path2D();
    beam.roundRect(4, 8, 72, 9, 3);
    cel(ctx, beam, 40, 12, 12, { light: '#d8b080', mid: '#9a7a56', dark: '#5a4430', ink: WOOD.ink }, { shadow: 0.3, light: 0.3, line: 1, texture: 0.5, seed: 4 });
    // iron pegs, and rope lashings where the beam meets the posts
    for (const x of [14.5, 66.5]) {
      for (const [col, w] of [['#4a3a20', 1.4], ['#d8c090', 0.7]] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          ctx.moveTo(x - 5, 8.6 + k * 3);
          ctx.lineTo(x + 5, 10.4 + k * 3);
        }
        ctx.stroke();
      }
    }
    for (const y of [30, 52, 70]) {
      ctx.fillStyle = '#3a404c';
      ctx.fill(ellipsePath(14.5, y, 1.4, 1.4));
      ctx.fill(ellipsePath(66.5, y + 3, 1.4, 1.4));
      ctx.fillStyle = '#a8b0c0';
      ctx.fill(ellipsePath(14.1, y - 0.4, 0.6, 0.6));
      ctx.fill(ellipsePath(66.1, y + 2.6, 0.6, 0.6));
    }
  }, FINISH.prop);
}

/**
 * The Open prompt over a chest Vooo is standing at, 2x for crispness (draw at 120 x 64): a warm
 * parchment bubble with a little tail, a key cap for the Action button and the word Open.
 */
export function paintChestPrompt(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(240, 128);
  const font = `900 46px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif`;
  const bubble = new Path2D();
  bubble.roundRect(8, 8, 224, 84, 38);
  bubble.moveTo(104, 90);
  bubble.lineTo(120, 118);
  bubble.lineTo(136, 90);
  bubble.closePath();
  // a soft drop shadow, then the parchment bubble in two flat tones with a lit top band
  ctx.save();
  ctx.translate(3, 5);
  ctx.fillStyle = 'rgba(60,30,10,0.28)';
  ctx.fill(bubble);
  ctx.restore();
  ctx.fillStyle = '#f3dcaa';
  ctx.fill(bubble);
  ctx.save();
  ctx.clip(bubble);
  ctx.fillStyle = '#fff8e2';
  ctx.beginPath();
  ctx.roundRect(8, 8, 224, 60, 38);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.roundRect(40, 14, 160, 6, 3);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#7a4a22';
  ctx.stroke(bubble);
  // the key cap (X / Action): a raised button with a darker skirt
  ctx.beginPath();
  ctx.roundRect(26, 26, 56, 56, 14);
  ctx.fillStyle = '#c88a2a';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(26, 20, 56, 54, 14);
  ctx.fillStyle = '#ffcf5a';
  ctx.fill();
  ctx.fillStyle = '#ffe9a0';
  ctx.beginPath();
  ctx.roundRect(32, 24, 44, 14, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(26, 20, 56, 62, 14);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#7a4a22';
  ctx.stroke();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#6a3a14';
  ctx.fillText('X', 54, 49);
  ctx.fillStyle = 'rgba(255,240,200,0.8)';
  ctx.fillText('Open', 156, 54);
  ctx.fillStyle = '#6a3a14';
  ctx.fillText('Open', 156, 52);
  return canvas;
}

/**
 * The factory's barrel dispenser: a riveted steel hopper on the belt, fed by a chute from above,
 * with a hazard-striped hatch the barrels roll out of. Faces right (mirror it for the left).
 * Canvas 100 x 140; the hatch's middle is at x 74, on the bottom edge.
 */
export function paintBarrelChute(): HTMLCanvasElement {
  return sprite(100, 140, (ctx) => {
    // the feed funnel on top, open to the sky: barrels are tipped in from above
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(76, 4);
    ctx.lineTo(58, 42);
    ctx.lineTo(28, 42);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 10, 0, 76, 0, [[0, '#454c5c'], [0.4, '#98a2b4'], [1, '#3a404e']]), OUTLINE, 2);
    // its open mouth, and a barrel's rim peeking out of it
    ctx.beginPath();
    ctx.ellipse(43, 5, 33, 5, 0, 0, Math.PI * 2);
    fillOutline(ctx, '#15151a', OUTLINE, 1.8);
    ctx.beginPath();
    ctx.ellipse(40, 6, 14, 3, 0, Math.PI, 0);
    ctx.fillStyle = '#b06a2a';
    ctx.fill();
    roundRect(ctx, 25, 30, 36, 8, 2);
    fillOutline(ctx, linear(ctx, 25, 0, 61, 0, [[0, '#3a404c'], [0.4, '#a8b0c0'], [1, '#30353f']]), OUTLINE, 1.4);
    // the hopper body
    roundRect(ctx, 4, 40, 94, 98, [10, 10, 3, 3]);
    fillOutline(ctx, linear(ctx, 4, 0, 98, 0, [[0, '#3e4554'], [0.3, '#7d879a'], [0.55, '#6a7386'], [1, '#353b48']]), OUTLINE, 2.2);
    // a shaded band along the top, and rivets
    roundRect(ctx, 8, 44, 86, 12, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.fillStyle = '#2b303a';
    for (let x = 12; x <= 90; x += 13) for (const y of [62, 132]) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // a banana plate on the back half
    roundRect(ctx, 12, 74, 30, 26, 4);
    fillOutline(ctx, '#e8c23a', OUTLINE, 1.4);
    ctx.beginPath();
    ctx.moveTo(19, 80);
    ctx.quadraticCurveTo(38, 80, 34, 96);
    ctx.quadraticCurveTo(30, 86, 19, 80);
    fillOutline(ctx, '#fff1a0', OUTLINE, 1.1);
    // the hatch: a dark arch with a hazard-striped frame, right on the belt
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(46, 140);
    ctx.lineTo(46, 96);
    ctx.arc(74, 96, 28, Math.PI, 0);
    ctx.lineTo(102, 140);
    ctx.closePath();
    ctx.clip();
    for (let i = -8; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 10, 140);
      ctx.lineTo(50 + i * 10, 140);
      ctx.lineTo(90 + i * 10, 60);
      ctx.lineTo(80 + i * 10, 60);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#1e1e24' : '#f2c21b';
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(52, 140);
    ctx.lineTo(52, 98);
    ctx.arc(74, 98, 22, Math.PI, 0);
    ctx.lineTo(96, 140);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, 76, 0, 140, [[0, '#07070a'], [1, '#1c1a20']]), OUTLINE, 2);
    // a lip of light inside the arch
    ctx.beginPath();
    ctx.arc(74, 98, 19, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = 'rgba(255,190,90,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    gloss(ctx, 20, 50, 8, 3, -0.2, 0.35);
  }, FINISH.prop);
}

export function paintReticle(): HTMLCanvasElement {
  // a target painted on the ground where the shot will land, seen in perspective: a soft warm pool,
  // an outer ring broken into four arcs, four chevrons pointing in and a small inner ring, each
  // stroke inked in deep red under a bright core (no black edge)
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.translate(128, 64);
  ctx.scale(2, 0.84);
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 56);
  pool.addColorStop(0, 'rgba(255,90,50,0.3)');
  pool.addColorStop(0.7, 'rgba(255,70,40,0.16)');
  pool.addColorStop(1, 'rgba(255,60,40,0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = 'round';
  const inked = (draw: () => void, w: number) => {
    ctx.lineWidth = w + 3;
    ctx.strokeStyle = 'rgba(120,16,20,0.9)';
    ctx.beginPath();
    draw();
    ctx.stroke();
    ctx.lineWidth = w;
    ctx.strokeStyle = '#ff5a3c';
    ctx.beginPath();
    draw();
    ctx.stroke();
    ctx.lineWidth = w * 0.35;
    ctx.strokeStyle = 'rgba(255,214,180,0.9)';
    ctx.beginPath();
    draw();
    ctx.stroke();
  };
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    inked(() => ctx.arc(0, 0, 48, a - 0.5, a + 0.5), 5);
    const ca = (k * Math.PI) / 2;
    const cx = Math.cos(ca);
    const cy = Math.sin(ca);
    inked(() => {
      ctx.moveTo(cx * 56 - cy * 7, cy * 56 + cx * 7);
      ctx.lineTo(cx * 44, cy * 44);
      ctx.lineTo(cx * 56 + cy * 7, cy * 56 - cx * 7);
    }, 4);
  }
  inked(() => ctx.arc(0, 0, 20, 0, Math.PI * 2), 4);
  ctx.fillStyle = 'rgba(255,220,190,0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

/** The Thorn Sword's swoosh: a smear of light shaped like a crescent blade, thick and bright at its
 *  leading edge, thinning and fading along its tail, with a white-hot rim and a few speed lines. */
export function paintSwoosh(): HTMLCanvasElement {
  return paintWorld(70, 70, (ctx) => {
    const cx = 20;
    const cy = 35;
    const a0 = -1.3;
    const a1 = 0.95;
    // the crescent: the outer arc at full radius, the inner one swelling toward the leading end
    const N = 40;
    const inner = (t: number) => 31 - (1.5 + 13 * t * t);
    const path = new Path2D();
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const a = a0 + (a1 - a0) * t;
      const r = 31;
      if (i === 0) path.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else path.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    for (let i = N; i >= 0; i--) {
      const t = i / N;
      const a = a0 + (a1 - a0) * t;
      const r = inner(t);
      path.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    path.closePath();
    // (a gradient along the sweep: the tail transparent, the head at full strength)
    const tail = [cx + Math.cos(a0) * 31, cy + Math.sin(a0) * 31];
    const head = [cx + Math.cos(a1) * 31, cy + Math.sin(a1) * 31];
    ctx.fillStyle = linear(ctx, tail[0], tail[1], head[0], head[1], [
      [0, 'rgba(150,230,120,0)'],
      [0.45, 'rgba(170,240,140,0.45)'],
      [1, 'rgba(220,255,190,0.95)'],
    ]);
    ctx.fill(path);
    // the white-hot rim along the cutting edge
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const t = i / 12;
      const a = a0 + (a1 - a0) * t;
      ctx.strokeStyle = `rgba(255,255,240,${0.08 + 0.8 * t * t})`;
      ctx.lineWidth = 0.8 + 2.2 * t;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, a, a + (a1 - a0) / 12 + 0.02);
      ctx.stroke();
    }
    // speed lines trailing inside the sweep
    for (const [r, s0, s1, al] of [
      [24, 0.35, 0.8, 0.35],
      [20, 0.55, 0.9, 0.25],
      [27, 0.15, 0.55, 0.2],
    ]) {
      ctx.strokeStyle = `rgba(230,255,210,${al})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0 + (a1 - a0) * s0, a0 + (a1 - a0) * s1);
      ctx.stroke();
    }
  });
}

/** The HUD clock's hourglass: turned gold caps and posts, a glass lit on its left, the sand running
 *  from the top bulb into a heap below. Canvas 24 x 30 units. */
export function paintHourglass(): HTMLCanvasElement {
  return paintWorld(24, 30, (ctx) => {
    const INK = '#5a3510';
    // the glass: two bulbs pinched at the waist
    const glass = new Path2D();
    glass.moveTo(6, 5);
    glass.bezierCurveTo(6, 11, 10.6, 13, 10.6, 15);
    glass.bezierCurveTo(10.6, 17, 6, 19, 6, 25);
    glass.lineTo(18, 25);
    glass.bezierCurveTo(18, 19, 13.4, 17, 13.4, 15);
    glass.bezierCurveTo(13.4, 13, 18, 11, 18, 5);
    glass.closePath();
    ctx.fillStyle = 'rgba(214,236,250,0.55)';
    ctx.fill(glass);
    // the sand: what is left in the top bulb, the thread falling, the heap below
    ctx.save();
    ctx.clip(glass);
    ctx.fillStyle = '#e8b44a';
    ctx.beginPath();
    ctx.moveTo(7.4, 9.5);
    ctx.lineTo(16.6, 9.5);
    ctx.bezierCurveTo(15, 12, 12.6, 13, 12, 15);
    ctx.bezierCurveTo(11.4, 13, 9, 12, 7.4, 9.5);
    ctx.fill();
    ctx.fillRect(11.6, 14.5, 0.8, 7);
    ctx.beginPath();
    ctx.moveTo(6, 25);
    ctx.quadraticCurveTo(12, 17.5, 18, 25);
    ctx.fill();
    ctx.fillStyle = '#b07a22';
    ctx.beginPath();
    ctx.moveTo(12, 21);
    ctx.quadraticCurveTo(15.5, 22, 18, 25);
    ctx.lineTo(12, 25);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(70,100,130,0.7)';
    ctx.stroke(glass);
    // a glint down the left of the glass
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(7.8, 6.8);
    ctx.quadraticCurveTo(8.2, 10, 10, 12);
    ctx.stroke();
    // the posts and the caps, turned gold lit from the left
    for (const px of [3.4, 20.6]) {
      ctx.fillStyle = px < 12 ? '#f2c454' : '#a8661a';
      ctx.fillRect(px - 0.9, 4, 1.8, 22);
    }
    for (const cy of [2.2, 25.2]) {
      ctx.fillStyle = linear(ctx, 1, 0, 23, 0, [[0, '#ffe9a0'], [0.5, '#e2a83a'], [1, '#a8661a']]);
      ctx.beginPath();
      ctx.roundRect(1, cy, 22, 3, 1.4);
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  });
}
