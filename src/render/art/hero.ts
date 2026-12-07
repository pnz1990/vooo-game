// VOOO, painted entirely in code. Recreated from the original pixel sprite: blue hood and suit,
// angular red brow mask, determined white eyes, peach lower face, yellow V emblem, red belt,
// red boots, red cape and bare peach fists.
import {
  OUTLINE,
  clipped,
  ellipse,
  fillOutline,
  gloss,
  linear,
  paintWorld,
  radial,
  roundRect,
  type Ctx,
} from '../paint';

export const HERO = {
  blue: '#2b5fd9',
  blueLight: '#5b92ff',
  blueDark: '#1a3a94',
  red: '#e8392c',
  redLight: '#ff6a4d',
  redDark: '#9e1d1a',
  skin: '#f7bc8c',
  skinShade: '#e18f5c',
  yellow: '#ffd23f',
  yellowDark: '#e39a0c',
  white: '#fffaf0',
};

const LW = 1.5;

export type HeroFace = 'normal' | 'blink' | 'shout' | 'hurt' | 'happy';

/** Head canvas is 40 x 40 world units. Neck pivot sits at (20, 37). */
export function paintHead(face: HeroFace): HTMLCanvasElement {
  return paintWorld(40, 40, (ctx) => {
    const cx = 20;
    const cy = 20;
    const headPath = () => {
      ctx.beginPath();
      ctx.moveTo(cx - 15.5, cy + 6);
      ctx.bezierCurveTo(cx - 17.5, cy - 8, cx - 11, cy - 16.5, cx, cy - 16.5);
      ctx.bezierCurveTo(cx + 11, cy - 16.5, cx + 17.5, cy - 8, cx + 15.5, cy + 6);
      ctx.bezierCurveTo(cx + 14.5, cy + 13, cx + 8, cy + 16.5, cx, cy + 16.5);
      ctx.bezierCurveTo(cx - 8, cy + 16.5, cx - 14.5, cy + 13, cx - 15.5, cy + 6);
      ctx.closePath();
    };
    // soft contact shadow under the chin
    ellipse(ctx, cx, cy + 16.5, 10, 2.2);
    ctx.fillStyle = 'rgba(20,10,40,0.25)';
    ctx.fill();

    headPath();
    fillOutline(ctx, linear(ctx, 0, cy - 16, 0, cy + 16, [[0, HERO.blueLight], [0.45, HERO.blue], [1, HERO.blueDark]]), OUTLINE, LW * 1.4);

    clipped(ctx, headPath, () => {
      // lower face (peach) framed by the hood
      ctx.beginPath();
      ctx.moveTo(cx - 10.5, cy + 3.5);
      ctx.bezierCurveTo(cx - 6, cy + 1.8, cx + 6, cy + 1.8, cx + 10.5, cy + 3.5);
      ctx.bezierCurveTo(cx + 11.5, cy + 12, cx + 6, cy + 17, cx, cy + 17);
      ctx.bezierCurveTo(cx - 6, cy + 17, cx - 11.5, cy + 12, cx - 10.5, cy + 3.5);
      ctx.closePath();
      ctx.fillStyle = linear(ctx, 0, cy + 2, 0, cy + 17, [[0, HERO.skin], [1, HERO.skinShade]]);
      ctx.fill();
      ctx.lineWidth = LW;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      // cheeks
      ellipse(ctx, cx - 6.5, cy + 9, 2.6, 1.6);
      ctx.fillStyle = 'rgba(255,110,110,0.35)';
      ctx.fill();
      ellipse(ctx, cx + 7.5, cy + 9, 2.6, 1.6);
      ctx.fill();
      // hood rim light
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 4, 15, Math.PI * 1.05, Math.PI * 1.55);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.stroke();
    });

    // eyes
    const eye = (ex: number, flip: number) => {
      if (face === 'blink' || face === 'happy') {
        ctx.beginPath();
        if (face === 'happy') {
          ctx.moveTo(ex - 3.4, cy - 1);
          ctx.quadraticCurveTo(ex, cy - 4.8, ex + 3.4, cy - 1);
        } else {
          ctx.moveTo(ex - 3.6, cy - 1.5);
          ctx.quadraticCurveTo(ex, cy + 0.6, ex + 3.6, cy - 1.5);
        }
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = OUTLINE;
        ctx.stroke();
        return;
      }
      if (face === 'hurt') {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = OUTLINE;
        ctx.beginPath();
        ctx.moveTo(ex - 2.6, cy - 4.6);
        ctx.lineTo(ex + 2.6, cy + 0.4);
        ctx.moveTo(ex + 2.6, cy - 4.6);
        ctx.lineTo(ex - 2.6, cy + 0.4);
        ctx.stroke();
        return;
      }
      // determined, slightly angular eye white
      ctx.beginPath();
      ctx.moveTo(ex - 3.8 * flip, cy - 3.2);
      ctx.quadraticCurveTo(ex, cy - 5.2, ex + 3.8 * flip, cy - 4.4);
      ctx.quadraticCurveTo(ex + 4.4 * flip, cy + 0.6, ex + 0.5 * flip, cy + 1.2);
      ctx.quadraticCurveTo(ex - 3.8 * flip, cy + 1.2, ex - 3.8 * flip, cy - 3.2);
      ctx.closePath();
      fillOutline(ctx, HERO.white, OUTLINE, 1.3);
      // pupil looking forward
      ellipse(ctx, ex + 1.3, cy - 1.6, 1.75, 2.3);
      ctx.fillStyle = OUTLINE;
      ctx.fill();
      ellipse(ctx, ex + 1.9, cy - 2.6, 0.65, 0.65);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    };
    eye(cx - 6, 1);
    eye(cx + 6.5, 1);

    // angular red brow mask (the iconic VOOO brows)
    ctx.beginPath();
    ctx.moveTo(cx - 12.5, cy - 6.2);
    ctx.lineTo(cx - 6, cy - 9.6);
    ctx.lineTo(cx - 0.6, cy - 6.2);
    ctx.lineTo(cx + 0.6, cy - 6.2);
    ctx.lineTo(cx + 6.4, cy - 9.8);
    ctx.lineTo(cx + 13, cy - 6.4);
    ctx.lineTo(cx + 12.4, cy - 4.2);
    ctx.lineTo(cx + 6.6, cy - 6.4);
    ctx.lineTo(cx + 2, cy - 3.2);
    ctx.lineTo(cx + 1.4, cy + 1.8);
    ctx.lineTo(cx - 1.4, cy + 1.8);
    ctx.lineTo(cx - 2, cy - 3.2);
    ctx.lineTo(cx - 6.4, cy - 6.2);
    ctx.lineTo(cx - 12, cy - 4);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, cy - 10, 0, cy + 2, [[0, HERO.redLight], [1, HERO.red]]), OUTLINE, 1.2);

    // mouth
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = OUTLINE;
    if (face === 'shout') {
      ctx.beginPath();
      ctx.moveTo(cx - 3.5, cy + 9);
      ctx.quadraticCurveTo(cx + 1, cy + 8, cx + 5, cy + 9);
      ctx.quadraticCurveTo(cx + 3.5, cy + 15, cx + 0.5, cy + 15);
      ctx.quadraticCurveTo(cx - 3, cy + 15, cx - 3.5, cy + 9);
      ctx.closePath();
      ctx.fillStyle = '#6b1d2c';
      ctx.fill();
      ctx.stroke();
      ellipse(ctx, cx + 0.8, cy + 13.4, 2.2, 1.2);
      ctx.fillStyle = '#ff7a85';
      ctx.fill();
    } else if (face === 'hurt') {
      ellipse(ctx, cx + 1, cy + 11.5, 2.2, 2.6);
      ctx.fillStyle = '#6b1d2c';
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy + 10);
      ctx.quadraticCurveTo(cx + 1.5, cy + 13.2, cx + 5.5, cy + 9.4);
      ctx.stroke();
    }
    // hood glint
    gloss(ctx, cx - 7, cy - 11, 5, 2.4, -0.5, 0.55);
  });
}

/** Torso canvas 30 x 30 units. Hip pivot at (15, 28). */
export function paintTorso(): HTMLCanvasElement {
  return paintWorld(30, 30, (ctx) => {
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(4, 9);
      ctx.bezierCurveTo(4, 3, 9, 2, 15, 2);
      ctx.bezierCurveTo(21, 2, 26, 3, 26, 9);
      ctx.lineTo(24.5, 25);
      ctx.bezierCurveTo(24, 28, 6, 28, 5.5, 25);
      ctx.closePath();
    };
    body();
    fillOutline(ctx, linear(ctx, 4, 0, 26, 0, [[0, HERO.blueLight], [0.45, HERO.blue], [1, HERO.blueDark]]), OUTLINE, LW * 1.3);
    clipped(ctx, body, () => {
      // muscle shading
      ellipse(ctx, 22, 15, 6, 12);
      ctx.fillStyle = 'rgba(10,20,80,0.18)';
      ctx.fill();
      // belt
      ctx.fillStyle = linear(ctx, 0, 21, 0, 27, [[0, HERO.redLight], [1, HERO.redDark]]);
      ctx.fillRect(0, 21, 30, 6);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 21);
      ctx.lineTo(30, 21);
      ctx.stroke();
    });
    // buckle
    roundRect(ctx, 12, 20.6, 6.5, 5.6, 1.4);
    fillOutline(ctx, linear(ctx, 0, 21, 0, 26, [[0, '#fff1a6'], [1, HERO.yellowDark]]), OUTLINE, 1.1);
    // V shield emblem
    ctx.beginPath();
    ctx.moveTo(8.5, 7.5);
    ctx.lineTo(21.5, 7.5);
    ctx.lineTo(21, 12);
    ctx.quadraticCurveTo(19, 17.5, 15, 19.2);
    ctx.quadraticCurveTo(11, 17.5, 9, 12);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, 7, 0, 19, [[0, '#fff3b0'], [0.5, HERO.yellow], [1, HERO.yellowDark]]), OUTLINE, 1.2);
    ctx.beginPath();
    ctx.moveTo(10.6, 9.2);
    ctx.lineTo(13.2, 9.2);
    ctx.lineTo(15, 13.6);
    ctx.lineTo(16.8, 9.2);
    ctx.lineTo(19.4, 9.2);
    ctx.lineTo(15.8, 17);
    ctx.lineTo(14.2, 17);
    ctx.closePath();
    ctx.fillStyle = HERO.red;
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = HERO.redDark;
    ctx.stroke();
    gloss(ctx, 9.5, 6, 4, 2, -0.4, 0.45);
  });
}

/** Arm canvas 12 x 24 units. Shoulder pivot at (6, 3). */
export function paintArm(): HTMLCanvasElement {
  return paintWorld(12, 24, (ctx) => {
    roundRect(ctx, 2, 0.8, 8, 15.5, 4);
    fillOutline(ctx, linear(ctx, 2, 0, 10, 0, [[0, HERO.blueLight], [1, HERO.blueDark]]), OUTLINE, LW);
    // cuff
    roundRect(ctx, 1.6, 12.4, 8.8, 3.6, 1.6);
    fillOutline(ctx, HERO.blueDark, OUTLINE, 1.1);
    // fist
    ellipse(ctx, 6, 18.6, 4.8, 4.6);
    fillOutline(ctx, radial(ctx, 4.5, 17, 0.5, 6, [[0, '#ffd8b5'], [0.6, HERO.skin], [1, HERO.skinShade]]), OUTLINE, LW);
    ctx.beginPath();
    ctx.moveTo(3.4, 17.4);
    ctx.quadraticCurveTo(6, 16.4, 8.6, 17.4);
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = 'rgba(120,50,30,0.6)';
    ctx.stroke();
  });
}

/** Leg canvas 16 x 26 units. Hip pivot at (7, 3). Boot toe points to +x. */
export function paintLeg(): HTMLCanvasElement {
  return paintWorld(16, 26, (ctx) => {
    roundRect(ctx, 2.5, 0.8, 9, 15, 4);
    fillOutline(ctx, linear(ctx, 2, 0, 11, 0, [[0, HERO.blueLight], [1, HERO.blueDark]]), OUTLINE, LW);
    // boot
    ctx.beginPath();
    ctx.moveTo(2, 13);
    ctx.lineTo(12, 13);
    ctx.lineTo(12.4, 18.5);
    ctx.bezierCurveTo(15.5, 19, 15.8, 24.6, 13, 24.8);
    ctx.lineTo(3, 24.8);
    ctx.bezierCurveTo(1.4, 24.8, 1.4, 22, 2, 20);
    ctx.closePath();
    fillOutline(ctx, linear(ctx, 0, 13, 0, 25, [[0, HERO.redLight], [0.6, HERO.red], [1, HERO.redDark]]), OUTLINE, LW);
    // boot cuff
    roundRect(ctx, 1.4, 12.2, 11.4, 3.6, 1.5);
    fillOutline(ctx, HERO.red, OUTLINE, 1.1);
    gloss(ctx, 10.5, 20, 2.6, 1.3, 0.2, 0.5);
    // sole
    ctx.beginPath();
    ctx.moveTo(2.6, 24.2);
    ctx.lineTo(13.4, 24.2);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(40,10,20,0.7)';
    ctx.stroke();
  });
}

/** Cape cloth texture, 32 x 48 units, mapped onto a simulated strip. Top edge is the collar. */
export function paintCape(): HTMLCanvasElement {
  return paintWorld(32, 48, (ctx, w, h) => {
    // cloth silhouette with a swallow-tail hem
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(1.2, 0);
      ctx.lineTo(w - 1.2, 0);
      ctx.lineTo(w - 1.2, h - 9);
      ctx.quadraticCurveTo(w - 3, h - 1, w - 5, h - 1.2);
      ctx.quadraticCurveTo(w * 0.62, h - 7, w / 2, h - 10);
      ctx.quadraticCurveTo(w * 0.38, h - 7, 5, h - 1.2);
      ctx.quadraticCurveTo(3, h - 1, 1.2, h - 9);
      ctx.closePath();
    };
    shape();
    fillOutline(ctx, linear(ctx, 0, 0, w, 0, [[0, HERO.redDark], [0.35, HERO.red], [0.65, HERO.redLight], [1, HERO.redDark]]), OUTLINE, 2.4);
    clipped(ctx, shape, () => {
      // vertical folds
      for (let i = 0; i < 4; i++) {
        const x = 5 + i * 7.5;
        ctx.fillStyle = linear(ctx, x - 3, 0, x + 3, 0, [[0, 'rgba(90,10,10,0)'], [0.5, 'rgba(90,10,10,0.35)'], [1, 'rgba(90,10,10,0)']]);
        ctx.fillRect(x - 3, 4, 6, h);
      }
      // silk sheen
      ctx.fillStyle = linear(ctx, 0, 0, w, h, [[0, 'rgba(255,255,255,0)'], [0.45, 'rgba(255,220,200,0.18)'], [0.55, 'rgba(255,255,255,0)']]);
      ctx.fillRect(0, 0, w, h);
      // shadow under the collar
      ctx.fillStyle = linear(ctx, 0, 0, 0, 10, [[0, 'rgba(40,0,10,0.5)'], [1, 'rgba(40,0,10,0)']]);
      ctx.fillRect(0, 0, w, 10);
      // golden trim along the hem
      ctx.beginPath();
      ctx.moveTo(1.2, h - 11);
      ctx.quadraticCurveTo(3, h - 3, 5, h - 3.4);
      ctx.quadraticCurveTo(w * 0.38, h - 9, w / 2, h - 12);
      ctx.quadraticCurveTo(w * 0.62, h - 9, w - 5, h - 3.4);
      ctx.quadraticCurveTo(w - 3, h - 3, w - 1.2, h - 11);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = HERO.yellow;
      ctx.stroke();
    });
  });
}

export function drawHeroIcon(ctx: Ctx, x: number, y: number, s: number): void {
  // compact head icon for the HUD (s = size in px)
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 40, s / 40);
  ctx.drawImage(paintHead('normal'), 0, 0, 40, 40);
  ctx.restore();
}
