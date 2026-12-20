import type { SignDef } from '../../sim/types';
import { finish, FINISH, SPX } from './finish';
import { OUTLINE, ellipse, fillOutline, gloss, heartPath, linear, makeCanvas, mix, paintWorld, radial, roundRect, shade, starPath, type Ctx } from '../paint';
import { cel, ellipsePath, glint, inkLine, tones, type Tones } from './cel';
import { paintMelodica } from './music-art';

/**
 * A gem: a double-pointed crystal cut in flat facets (light, body, shadow), drawn with an ink line
 * in its own deep colour and one crisp glint. It turns by scaling X. Canvas 28 x 28 world units.
 */
export function paintGem(color = '#5ef0b4'): HTMLCanvasElement {
  return paintWorld(28, 28, (ctx) => {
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
  });
}

export function paintHeartPickup(): HTMLCanvasElement {
  return paintWorld(36, 34, (ctx) => {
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
  });
}

/**
 * A Star Seed: a pale golden seed husk split open along its seam, with a small star of light
 * sprouting from it and two curled leaves. Canvas 40 x 44, the seed's centre at (20, 26).
 */
export function paintStarSeed(): HTMLCanvasElement {
  return paintWorld(40, 44, (ctx) => {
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
  });
}

/** Wooden sign with a painted pictogram. Canvas 54 x 62, post bottom at y = 62. */
export function paintSign(icon: SignDef['icon'], theme: string): HTMLCanvasElement {
  const metal = theme === 'factory';
  return paintWorld(54, 62, (ctx) => {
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
  });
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
  return paintWorld(20, 260, (ctx) => {
    roundRect(ctx, 7, 10, 6, 246, 2.5);
    fillOutline(
      ctx,
      linear(ctx, 7, 0, 13, 0, [
        [0, '#d8a868'],
        [0.45, '#a06e3e'],
        [1, '#5e3c20'],
      ]),
      'rgba(48,28,14,0.9)',
      1.1,
    );
    ellipse(ctx, 10, 9, 5.5, 5.5);
    fillOutline(
      ctx,
      radial(ctx, 8.4, 7.4, 0.5, 6.5, [
        [0, '#fff2b0'],
        [0.5, '#e0b048'],
        [1, '#8a5a1a'],
      ]),
      'rgba(60,34,10,0.9)',
      1.1,
    );
    // grass at the foot
    ctx.fillStyle = '#5a8a34';
    for (let i = 0; i < 9; i++) {
      const x = 1 + i * 2.2;
      ctx.beginPath();
      ctx.moveTo(x - 1.4, 260);
      ctx.quadraticCurveTo(x + (i % 2 ? 2 : -2), 252, x + (i % 3) - 1, 246 + (i % 4));
      ctx.lineTo(x + 1.4, 260);
      ctx.closePath();
      ctx.fill();
    }
  });
}
export function paintFlagCloth(): HTMLCanvasElement {
  // a green swallow-tailed pennant with a cream hem and a stitched leaf
  return paintWorld(72, 48, (ctx, w, h) => {
    const p = new Path2D();
    p.moveTo(0, 2);
    p.lineTo(w - 1, 4);
    p.lineTo(w - 16, h / 2);
    p.lineTo(w - 1, h - 4);
    p.lineTo(0, h - 2);
    p.closePath();
    ctx.fillStyle = linear(ctx, 0, 0, 0, h, [
      [0, '#7ab84a'],
      [0.5, '#4e8a34'],
      [1, '#2e5a22'],
    ]);
    ctx.fill(p);
    ctx.save();
    ctx.clip(p);
    // folds
    for (const x of [18, 40, 58]) {
      ctx.fillStyle = linear(ctx, x - 5, 0, x + 5, 0, [
        [0, 'rgba(10,30,10,0)'],
        [0.5, 'rgba(10,30,10,0.25)'],
        [1, 'rgba(10,30,10,0)'],
      ]);
      ctx.fillRect(x - 5, 0, 10, h);
    }
    // the hem along the hoist
    ctx.fillStyle = '#e8dcb0';
    ctx.fillRect(0, 0, 4, h);
    ctx.restore();
    // a stitched leaf
    ctx.beginPath();
    ctx.moveTo(18, 30);
    ctx.quadraticCurveTo(22, 14, 34, 14);
    ctx.quadraticCurveTo(32, 28, 18, 30);
    ctx.closePath();
    ctx.fillStyle = '#e8dcb0';
    ctx.fill();
    ctx.strokeStyle = '#4e8a34';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(19, 29);
    ctx.lineTo(31, 16);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(30,50,20,0.9)';
    ctx.stroke(p);
  });
}

/** Arena gate bars. Canvas 28 x 300. */
export function paintGate(theme: string): HTMLCanvasElement {
  return paintWorld(28, 300, (ctx) => {
    const metal = theme === 'factory';
    for (let i = 0; i < 3; i++) {
      const x = 3 + i * 8.5;
      roundRect(ctx, x, 0, 5.5, 300, 2.5);
      fillOutline(
        ctx,
        linear(
          ctx,
          x,
          0,
          x + 5.5,
          0,
          metal
            ? [
                [0, '#ffd84a'],
                [1, '#a86a06'],
              ]
            : [
                [0, '#c9a46a'],
                [1, '#6b4422'],
              ],
        ),
        OUTLINE,
        1.4,
      );
    }
    for (const y of [20, 150, 280]) {
      roundRect(ctx, 0, y, 28, 9, 3);
      fillOutline(
        ctx,
        linear(ctx, 0, y, 0, y + 9, [
          [0, '#9aa6ba'],
          [1, '#4a5466'],
        ]),
        OUTLINE,
        1.4,
      );
    }
    // spikes on top
    for (let i = 0; i < 3; i++) {
      const x = 5.75 + i * 8.5;
      ctx.beginPath();
      ctx.moveTo(x - 4, 6);
      ctx.lineTo(x, -2);
      ctx.lineTo(x + 4, 6);
      ctx.closePath();
      fillOutline(ctx, '#d8e0ec', OUTLINE, 1.2);
    }
  });
}

/** Wooden barrel with a banana logo. Canvas 36 x 36. */
export function paintBarrel(): HTMLCanvasElement {
  return paintWorld(36, 36, (ctx) => {
    ellipse(ctx, 18, 18, 16.5, 16.5);
    fillOutline(
      ctx,
      radial(ctx, 13, 12, 2, 22, [
        [0, '#e0a060'],
        [0.6, '#b06a2a'],
        [1, '#6b3a14'],
      ]),
      OUTLINE,
      2,
    );
    ellipse(ctx, 18, 18, 11, 11);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#5a5f6e';
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(18, 18);
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(15, 0);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(70,30,10,0.5)';
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.quadraticCurveTo(26, 13, 23, 25);
    ctx.quadraticCurveTo(19, 18, 12, 12);
    fillOutline(ctx, '#ffd21f', OUTLINE, 1.2);
    gloss(ctx, 11, 9, 4, 2, -0.6, 0.5);
  });
}

/** Circular saw blade. Canvas 80 x 80 (blade radius 34 units at scale 1). */
export function paintSaw(): HTMLCanvasElement {
  return paintWorld(80, 80, (ctx) => {
    starPath(ctx, 40, 40, 37, 0.8, 16, 0);
    fillOutline(
      ctx,
      radial(ctx, 34, 32, 2, 40, [
        [0, '#ffffff'],
        [0.5, '#c8d2e0'],
        [1, '#7a8698'],
      ]),
      OUTLINE,
      2.2,
    );
    ellipse(ctx, 40, 40, 24, 24);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(60,70,90,0.5)';
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ellipse(ctx, 40 + Math.cos(a) * 14, 40 + Math.sin(a) * 14, 3.4, 3.4);
      ctx.fillStyle = 'rgba(50,60,80,0.55)';
      ctx.fill();
    }
    ellipse(ctx, 40, 40, 7, 7);
    fillOutline(
      ctx,
      radial(ctx, 38, 38, 0.5, 8, [
        [0, '#ffe066'],
        [1, '#c97c06'],
      ]),
      OUTLINE,
      1.8,
    );
  });
}

/** Saw housing arm and warning lamp, canvas 40 x 30. */
export function paintSawHousing(): HTMLCanvasElement {
  return paintWorld(40, 30, (ctx) => {
    roundRect(ctx, 2, 2, 36, 18, 5);
    fillOutline(
      ctx,
      linear(ctx, 0, 2, 0, 20, [
        [0, '#7a8698'],
        [1, '#3a4252'],
      ]),
      OUTLINE,
      1.8,
    );
    ctx.save();
    roundRect(ctx, 4, 12, 32, 6, 2);
    ctx.clip();
    for (let i = -2; i < 10; i++) {
      ctx.fillStyle = i % 2 ? '#1d1a24' : '#ffcf1f';
      ctx.beginPath();
      ctx.moveTo(i * 5, 18);
      ctx.lineTo(i * 5 + 5, 18);
      ctx.lineTo(i * 5 + 11, 12);
      ctx.lineTo(i * 5 + 6, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    roundRect(ctx, 15, 20, 10, 10, 2);
    fillOutline(ctx, '#3a4252', OUTLINE, 1.4);
  });
}

export function paintLamp(on: boolean): HTMLCanvasElement {
  return paintWorld(12, 12, (ctx) => {
    ellipse(ctx, 6, 6, 4.5, 4.5);
    fillOutline(
      ctx,
      on
        ? radial(ctx, 5, 5, 0.5, 5, [
            [0, '#ffffff'],
            [0.4, '#ff5a3a'],
            [1, '#b0101a'],
          ])
        : '#5a2a2a',
      OUTLINE,
      1.2,
    );
  });
}

/** Banana peel puddle. Canvas 40 x 16. */
export function paintPeel(): HTMLCanvasElement {
  return paintWorld(40, 16, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(20, 9);
    ctx.quadraticCurveTo(8, 2, 3, 12);
    ctx.quadraticCurveTo(12, 9, 20, 13);
    ctx.quadraticCurveTo(28, 9, 37, 12);
    ctx.quadraticCurveTo(32, 2, 20, 9);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(ctx, 0, 2, 0, 14, [
        [0, '#fff27a'],
        [1, '#e0a10b'],
      ]),
      OUTLINE,
      1.4,
    );
    ctx.beginPath();
    ctx.moveTo(20, 9);
    ctx.quadraticCurveTo(19, 2, 23, 1);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d6a51a';
    ctx.stroke();
    ellipse(ctx, 20, 14, 7, 1.6);
    ctx.fillStyle = 'rgba(255,240,180,0.45)';
    ctx.fill();
  });
}

/** Banana missile (boss projectile). Canvas 36 x 24. */
export function paintMissile(): HTMLCanvasElement {
  return paintWorld(36, 24, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(4, 14);
    ctx.quadraticCurveTo(16, 2, 32, 8);
    ctx.quadraticCurveTo(22, 12, 30, 20);
    ctx.quadraticCurveTo(14, 22, 4, 14);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(ctx, 0, 4, 0, 22, [
        [0, '#fff27a'],
        [0.5, '#ffd21f'],
        [1, '#d99a0b'],
      ]),
      OUTLINE,
      1.8,
    );
    ellipse(ctx, 32, 9, 2.4, 2.4);
    ctx.fillStyle = '#6b4a1e';
    ctx.fill();
    gloss(ctx, 16, 8, 6, 2, -0.2, 0.6);
  });
}

/** Cherry bomb (boss projectile). Canvas 32 x 36. */
export function paintBomb(lit: boolean): HTMLCanvasElement {
  return paintWorld(32, 36, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(16, 12);
    ctx.quadraticCurveTo(18, 4, 24, 3);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#8a5524';
    ctx.stroke();
    ellipse(ctx, 16, 22, 12, 12);
    fillOutline(
      ctx,
      radial(ctx, 12, 18, 1, 15, [
        [0, lit ? '#ffb3b3' : '#ff5e6e'],
        [0.5, lit ? '#ff3030' : '#c4102e'],
        [1, '#5a0516'],
      ]),
      OUTLINE,
      2,
    );
    gloss(ctx, 11.5, 17, 4, 2, -0.6, 0.8);
    if (lit) {
      starPath(ctx, 24.5, 3, 4, 0.4, 6, 0);
      ctx.fillStyle = '#ffe066';
      ctx.fill();
    }
  });
}

/** Particle atlas: 8 cells of 64 px (soft dot, star, spark, petal, leaf, ring, square, cloud puff). */
export const PARTICLE_CELLS = { dot: 0, star: 1, spark: 2, petal: 3, leaf: 4, ring: 5, square: 6, puff: 7 } as const;
export function paintParticleAtlas(): HTMLCanvasElement {
  const cell = 64;
  const { canvas, ctx } = makeCanvas(cell * 8, cell);
  const c = (i: number) => i * cell + cell / 2;
  // soft dot
  ctx.fillStyle = radial(ctx, c(0), 32, 0, 30, [
    [0, 'rgba(255,255,255,1)'],
    [0.4, 'rgba(255,255,255,0.8)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  ctx.fillRect(0, 0, cell, cell);
  // star
  starPath(ctx, c(1), 32, 28, 0.42);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // spark (4 point)
  starPath(ctx, c(2), 32, 30, 0.18, 4, 0);
  ctx.fill();
  // petal
  ctx.save();
  ctx.translate(c(3), 32);
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(18, -14, 14, 16, 0, 24);
  ctx.bezierCurveTo(-14, 16, -18, -14, 0, -24);
  ctx.fill();
  ctx.restore();
  // leaf
  ctx.save();
  ctx.translate(c(4), 32);
  ctx.rotate(0.6);
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(18, 0, 0, 26);
  ctx.quadraticCurveTo(-18, 0, 0, -26);
  ctx.fill();
  ctx.restore();
  // ring
  ctx.beginPath();
  ctx.arc(c(5), 32, 24, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  // square (confetti)
  ctx.fillRect(c(6) - 14, 32 - 9, 28, 18);
  // puff
  ctx.fillStyle = radial(ctx, c(7), 32, 4, 30, [
    [0, 'rgba(255,255,255,0.95)'],
    [0.7, 'rgba(255,255,255,0.75)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  ctx.beginPath();
  ctx.arc(c(7), 32, 30, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

/** Soft radial glow for lights. */
export function paintGlow(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = radial(ctx, 64, 64, 0, 64, [
    [0, 'rgba(255,255,255,1)'],
    [0.25, 'rgba(255,255,255,0.55)'],
    [0.6, 'rgba(255,255,255,0.15)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

/** Blob shadow: soft ellipse, 128 x 32 px. */
export function paintShadow(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(128, 32);
  ctx.save();
  ctx.scale(1, 0.25);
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
  ctx.lineWidth = size * 0.22;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeText(text, w / 2, size * 0.8);
  ctx.fillStyle = color;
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
  return paintWorld(64, 60, (ctx) => {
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
  });
}

/**
 * Checkpoint lantern on a curled wooden post. Canvas 48 x 96; the post foot is at x = 18, y = 96.
 * Unlit it is a cool glass shell; lit, a warm flame glows inside.
 */
export function paintLantern(lit: boolean): HTMLCanvasElement {
  return paintWorld(48, 96, (ctx) => {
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
    // the frame bars
    inkLine(
      ctx,
      [
        [34, 32],
        [34, 52],
      ],
      BRASS.ink,
      1,
    );
    // base
    const base = new Path2D();
    base.roundRect(26, 51, 16, 4, 2);
    cel(ctx, base, 34, 53, 8, BRASS, { line: 1.1, texture: 0, shadow: 0.25, light: 0 });
  });
}

/** Protection Bubble shell: a thin iridescent sphere, mostly transparent. Canvas 100 x 100. */
export function paintBubble(): HTMLCanvasElement {
  return paintWorld(100, 100, (ctx) => {
    ellipse(ctx, 50, 50, 47, 47);
    ctx.fillStyle = radial(ctx, 50, 50, 20, 48, [
      [0, 'rgba(150,220,255,0.02)'],
      [0.75, 'rgba(150,220,255,0.10)'],
      [0.93, 'rgba(200,240,255,0.45)'],
      [1, 'rgba(220,250,255,0.0)'],
    ]);
    ctx.fill();
    // iridescent rim
    ctx.lineWidth = 2.2;
    const rim = ctx.createLinearGradient(5, 5, 95, 95);
    rim.addColorStop(0, 'rgba(255,190,240,0.9)');
    rim.addColorStop(0.35, 'rgba(160,240,255,0.9)');
    rim.addColorStop(0.7, 'rgba(190,255,200,0.8)');
    rim.addColorStop(1, 'rgba(255,230,160,0.85)');
    ellipse(ctx, 50, 50, 46, 46);
    ctx.strokeStyle = rim;
    ctx.stroke();
    // window highlight and a little glint
    ctx.save();
    ctx.translate(32, 28);
    ctx.rotate(-0.7);
    ellipse(ctx, 0, 0, 15, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
    ctx.restore();
    ellipse(ctx, 70, 74, 4, 2.4, -0.7);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
  });
}

/** Treasure chest body (no lid). Canvas 64 x 40; the chest stands on y = 40. `royal` is the special-item chest. */
export function paintChestBody(royal: boolean): HTMLCanvasElement {
  return paintWorld(64, 40, (ctx) => {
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
    const plate = new Path2D();
    plate.roundRect(26, 4, 12, 14, 3);
    cel(ctx, plate, 32, 11, 12, metal, { line: 1.2, texture: 0, shadow: 0.25, light: 0.2 });
    ctx.fillStyle = metal.ink;
    ctx.fill(ellipsePath(32, 10, 2, 2));
    ctx.fillRect(31.2, 10, 1.6, 4);
  });
}

/** Chest lid, hinged along its bottom-back edge. Canvas 64 x 28 (hinge at the bottom). */
export function paintChestLid(royal: boolean): HTMLCanvasElement {
  return paintWorld(64, 28, (ctx) => {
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
    if (royal) {
      starPath(ctx, 32, 14, 5.5, 0.45, 5, -Math.PI / 2);
      ctx.fillStyle = '#fff6c0';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = metal.ink;
      ctx.stroke();
    }
  });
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
  return paintWorld(80, 80, (ctx) => {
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
  });
}

/** A brass bell hanging from a little cloud. Canvas 72 x 90; the bell's centre is at (36, 52). */
export function paintBell(): HTMLCanvasElement {
  return paintWorld(72, 90, (ctx) => {
    // cloud
    for (const [x, y, r] of [
      [22, 14, 11],
      [36, 10, 14],
      [50, 14, 11],
    ] as [number, number, number][]) {
      ellipse(ctx, x, y, r, r * 0.8);
      fillOutline(
        ctx,
        radial(ctx, x - 3, y - 4, 1, r, [
          [0, '#ffffff'],
          [1, '#d6e4ff'],
        ]),
        OUTLINE,
        1.6,
      );
    }
    ctx.beginPath();
    ctx.moveTo(36, 20);
    ctx.lineTo(36, 30);
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    // bell
    ctx.beginPath();
    ctx.moveTo(22, 68);
    ctx.bezierCurveTo(24, 58, 23, 34, 36, 32);
    ctx.bezierCurveTo(49, 34, 48, 58, 50, 68);
    ctx.quadraticCurveTo(52, 72, 56, 72);
    ctx.lineTo(16, 72);
    ctx.quadraticCurveTo(20, 72, 22, 68);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(ctx, 20, 0, 52, 0, [
        [0, '#a86a0c'],
        [0.35, '#ffe27a'],
        [0.6, '#ffc232'],
        [1, '#9a5a08'],
      ]),
      OUTLINE,
      2.2,
    );
    ellipse(ctx, 36, 76, 5, 5);
    fillOutline(ctx, '#c8860e', OUTLINE, 1.6);
    gloss(ctx, 30, 44, 3, 8, 0.1, 0.7);
    // target rings so it reads as "shoot me"
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,80,90,0.95)';
    ellipse(ctx, 36, 55, 7, 7);
    ctx.stroke();
    ellipse(ctx, 36, 55, 2.4, 2.4);
    ctx.fillStyle = 'rgba(255,80,90,0.95)';
    ctx.fill();
  });
}

/** A fluffy cloud bridge segment, tileable in x. Canvas 128 x 40; the walking surface is at y = 12. */
export function paintCloudBridge(): HTMLCanvasElement {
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
    for (const [x, y, r] of puffs) {
      ellipse(ctx, x, y, r, r * 0.85);
      ctx.fillStyle = OUTLINE;
      ctx.fill();
    }
    for (const [x, y, r] of puffs) {
      ellipse(ctx, x, y, r - 2, r * 0.85 - 2);
      ctx.fillStyle = radial(ctx, x - 4, y - 6, 1, r, [
        [0, '#ffffff'],
        [0.7, '#eef4ff'],
        [1, '#c8d8f8'],
      ]);
      ctx.fill();
    }
  });
}

/** Slingshot pebble. Canvas 16 x 16. */
export function paintPebble(): HTMLCanvasElement {
  return paintWorld(16, 16, (ctx) => {
    ellipse(ctx, 8, 8, 6, 5.5);
    fillOutline(
      ctx,
      radial(ctx, 6, 6, 1, 8, [
        [0, '#ffffff'],
        [0.4, '#c8ccdc'],
        [1, '#6c7088'],
      ]),
      OUTLINE,
      1.4,
    );
  });
}

/** The underside of an opened chest lid, seen standing up behind the chest. Canvas 64 x 34 (hinge at the bottom). */
export function paintChestLidInside(royal: boolean): HTMLCanvasElement {
  return paintWorld(64, 34, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(4, 33);
    ctx.lineTo(2, 12);
    ctx.quadraticCurveTo(4, 2, 32, 2);
    ctx.quadraticCurveTo(60, 2, 62, 12);
    ctx.lineTo(60, 33);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(
        ctx,
        0,
        2,
        0,
        33,
        royal
          ? [
              [0, '#7a3218'],
              [1, '#4a1a0c'],
            ]
          : [
              [0, '#7f4c22'],
              [1, '#4c2c12'],
            ],
      ),
      OUTLINE,
      2.4,
    );
    ctx.strokeStyle = royal ? '#ffcf4a' : '#b8bccb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 30);
    ctx.lineTo(7, 13);
    ctx.quadraticCurveTo(9, 7, 32, 7);
    ctx.quadraticCurveTo(55, 7, 57, 13);
    ctx.lineTo(56, 30);
    ctx.stroke();
  });
}

/** Light pouring out of an open chest. Canvas 64 x 20. */
export function paintChestMouth(): HTMLCanvasElement {
  return paintWorld(64, 20, (ctx) => {
    ellipse(ctx, 32, 10, 28, 8);
    ctx.fillStyle = radial(ctx, 32, 10, 1, 28, [
      [0, '#fffbe0'],
      [0.5, '#ffd86a'],
      [1, '#8a4a10'],
    ]);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  });
}

/** A memory (the Memory Rift): a soft pearl of light with a small golden heart inside. Canvas 44 x 44. */
export function paintMemory(): HTMLCanvasElement {
  return paintWorld(44, 44, (ctx) => {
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
  });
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

/** A strip of split banana peel, curling outward at the tip. Canvas 34 x 80, the root at the bottom. */
export function paintPeelFlap(): HTMLCanvasElement {
  return paintWorld(34, 80, (ctx) => {
    const flap = new Path2D();
    flap.moveTo(8, 78);
    flap.bezierCurveTo(2, 50, 6, 22, 22, 6);
    flap.quadraticCurveTo(30, 2, 30, 10);
    flap.bezierCurveTo(22, 26, 20, 52, 26, 78);
    flap.closePath();
    ctx.fillStyle = '#ffd83a';
    ctx.fill(flap);
    // the pale inside of the peel shows along one edge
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
    ctx.fillStyle = '#6a4a2a';
    ctx.beginPath();
    ctx.arc(28, 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke(flap);
  });
}

/** A drain valve on a seabed pipe: a bronze wheel with four spokes, for Sponge's arena. 64 x 64. */
export function paintValve(): HTMLCanvasElement {
  return paintWorld(64, 64, (ctx) => {
    const c = 32;
    // the rim
    ctx.beginPath();
    ctx.arc(c, c, 26, 0, Math.PI * 2);
    ctx.arc(c, c, 19, 0, Math.PI * 2, true);
    fillOutline(ctx, '#c88a3a', OUTLINE, 2);
    // four spokes and the hub
    ctx.strokeStyle = '#a86a2a';
    ctx.lineWidth = 6;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * 21, c + Math.sin(a) * 21);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(c, c, 8, 0, Math.PI * 2);
    fillOutline(ctx, '#e8b860', OUTLINE, 1.6);
    // grips on the rim, and a bright edge
    ctx.fillStyle = '#f0c878';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * 22.5, c + Math.sin(a) * 22.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    glint(ctx, c - 10, c - 14, 5, 2.4);
  });
}

/** The pipe the valve sits on: a short bronze stub coming up out of the sand. 40 x 70. */
export function paintValvePipe(): HTMLCanvasElement {
  return paintWorld(40, 70, (ctx) => {
    ctx.beginPath();
    roundRect(ctx, 10, 6, 20, 64, 4);
    fillOutline(ctx, '#8a6a4a', OUTLINE, 2);
    ctx.beginPath();
    roundRect(ctx, 6, 54, 28, 10, 3);
    fillOutline(ctx, '#a8845a', OUTLINE, 1.6);
    ctx.fillStyle = 'rgba(255,240,200,0.35)';
    ctx.fillRect(13, 8, 4, 46);
  });
}

/** An iron anchor: ring, shank, stock and two barbed flukes, dark iron with sea-green rust. 56 x 64. */
export function paintAnchor(): HTMLCanvasElement {
  return paintWorld(56, 64, (ctx) => {
    const iron = ctx.createLinearGradient(8, 0, 48, 64);
    iron.addColorStop(0, '#6a7480');
    iron.addColorStop(0.5, '#3c4450');
    iron.addColorStop(1, '#2a3038');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const stroke = (w: number, draw: () => void) => {
      ctx.beginPath();
      draw();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = w + 4;
      ctx.stroke();
      ctx.strokeStyle = iron;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    // the ring on top
    stroke(4, () => ctx.arc(28, 9, 6, 0, Math.PI * 2));
    // the shank and the stock across it
    stroke(7, () => {
      ctx.moveTo(28, 15);
      ctx.lineTo(28, 54);
    });
    stroke(5, () => {
      ctx.moveTo(15, 22);
      ctx.lineTo(41, 22);
    });
    // the arms curving up to the flukes
    stroke(6, () => {
      ctx.moveTo(8, 38);
      ctx.quadraticCurveTo(12, 56, 28, 56);
      ctx.quadraticCurveTo(44, 56, 48, 38);
    });
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(28 + sx * 20, 34);
      ctx.lineTo(28 + sx * 26, 44);
      ctx.lineTo(28 + sx * 15, 44);
      ctx.closePath();
      fillOutline(ctx, '#3c4450');
    }
    // sea-green rust and a cold glint
    ctx.fillStyle = 'rgba(90,170,150,0.55)';
    for (const [x, y, r] of [[27, 40, 2.5], [17, 52, 2], [38, 50, 2.2], [31, 28, 1.6]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    glint(ctx, 25, 30, 1.5, 4);
  });
}

/** The rack an anchor hangs on: two driftwood posts and a crossbar. 80 x 86. */
export function paintAnchorRack(): HTMLCanvasElement {
  return paintWorld(80, 86, (ctx) => {
    for (const x of [10, 62]) {
      roundRect(ctx, x, 10, 9, 76, 3);
      fillOutline(ctx, '#8a6a48');
    }
    roundRect(ctx, 4, 8, 72, 9, 3);
    fillOutline(ctx, '#9a7a56');
    ctx.strokeStyle = 'rgba(60,40,20,0.4)';
    ctx.lineWidth = 1.5;
    for (const y of [30, 52, 70]) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(17, y + 3);
      ctx.moveTo(64, y + 4);
      ctx.lineTo(69, y + 1);
      ctx.stroke();
    }
  });
}

/**
 * The Open prompt over a chest Vooo is standing at, 2x for crispness (draw at 120 x 64): a warm
 * parchment bubble with a little tail, a key cap for the Action button and the word Open.
 */
export function paintChestPrompt(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(240, 128);
  const font = `900 46px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif`;
  // bubble and tail
  ctx.beginPath();
  ctx.roundRect(8, 8, 224, 84, 38);
  ctx.moveTo(104, 90);
  ctx.lineTo(120, 118);
  ctx.lineTo(136, 90);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 8, 0, 118);
  g.addColorStop(0, '#fff8e2');
  g.addColorStop(1, '#f3dcaa');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#7a4a22';
  ctx.stroke();
  // the key cap (X / Action)
  ctx.beginPath();
  ctx.roundRect(26, 22, 56, 56, 14);
  ctx.fillStyle = '#ffcf5a';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#7a4a22';
  ctx.stroke();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#6a3a14';
  ctx.fillText('X', 54, 52);
  ctx.fillText('Open', 156, 52);
  return canvas;
}

/**
 * The factory's barrel dispenser: a riveted steel hopper on the belt, fed by a chute from above,
 * with a hazard-striped hatch the barrels roll out of. Faces right (mirror it for the left).
 * Canvas 100 x 140; the hatch's middle is at x 74, on the bottom edge.
 */
export function paintBarrelChute(): HTMLCanvasElement {
  return paintWorld(100, 140, (ctx) => {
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
  });
}
