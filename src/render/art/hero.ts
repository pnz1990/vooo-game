// VOOO, painted entirely in code: a young forest wanderer. Deep teal hooded cloak with a frayed hem
// and a brass clasp, a linen tunic with a leather belt and satchel strap, tan boots, copper hair,
// pointed ears and big bright eyes. Painted soft, with thin warm line work instead of thick black
// outlines, and seen in three-quarter view facing right. Every part keeps the canvas size and
// pivot the animation rig expects.
import { clipped, ellipse, linear, paintWorld, radial, roundRect, type Ctx } from '../paint';

export const HERO = {
  cloak: '#2e7464',
  cloakLight: '#5aa88a',
  cloakDark: '#163a3a',
  trim: '#e0b45a',
  trimDark: '#9a6a2a',
  linen: '#efe4c8',
  linenShade: '#c4b08a',
  leather: '#7a4a2a',
  leatherLight: '#a86e3e',
  leatherDark: '#4a2a1a',
  boot: '#946038',
  pants: '#4a4034',
  skin: '#f6caa2',
  skinShade: '#d8946a',
  hair: '#b2582c',
  hairLight: '#e08a4a',
  hairDark: '#6a2a16',
  iris: '#2fa6a0',
  white: '#fffaf0',
};

/** Line work: thin and warm, so shapes stay readable without the cartoon outline. */
const INK = 'rgba(42,24,24,0.82)';
const LW = 1.05;

function ink(ctx: Ctx, w = LW): void {
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

export type HeroFace = 'normal' | 'blink' | 'shout' | 'hurt' | 'happy';

/** Head canvas is 40 x 40 world units. Neck pivot sits at (20, 37). Three-quarter view facing right. */
export function paintHead(face: HeroFace): HTMLCanvasElement {
  return paintWorld(40, 40, (ctx) => {
    // soft contact shadow under the chin
    ellipse(ctx, 21, 36, 9, 2);
    ctx.fillStyle = 'rgba(20,10,30,0.22)';
    ctx.fill();

    // the hood, drawn up: a deep cowl behind the head with its point trailing down the back
    const hood = () => {
      ctx.beginPath();
      ctx.moveTo(31.5, 15);
      ctx.bezierCurveTo(31, 5, 22, 1.6, 15, 3);
      ctx.bezierCurveTo(8, 4.4, 4.5, 10, 4.2, 17);
      ctx.bezierCurveTo(3.6, 24, 2, 30, 1.2, 34.5);
      ctx.bezierCurveTo(5, 33, 8.5, 33.5, 11, 35);
      ctx.lineTo(25, 35.5);
      ctx.bezierCurveTo(29, 30, 32.5, 22, 31.5, 15);
      ctx.closePath();
    };
    hood();
    ctx.fillStyle = linear(ctx, 0, 2, 0, 35, [[0, HERO.cloakLight], [0.5, HERO.cloak], [1, HERO.cloakDark]]);
    ctx.fill();
    clipped(ctx, hood, () => {
      // cloth folds and a soft rim of light along the crown
      ctx.strokeStyle = 'rgba(10,30,30,0.35)';
      ctx.lineWidth = 1.2;
      for (const [x0, y0, x1, y1] of [[9, 8, 6, 30], [13, 5, 10, 31], [6, 14, 3.5, 33]]) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2 - 2, (y0 + y1) / 2, x1, y1);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(19, 20, 17.5, Math.PI * 1.08, Math.PI * 1.7);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(255,250,210,0.35)';
      ctx.stroke();
    });
    hood();
    ink(ctx);

    // the face
    const facePath = () => {
      ctx.beginPath();
      ctx.moveTo(12.5, 18);
      ctx.bezierCurveTo(12.5, 11, 18, 9, 23, 9.5);
      ctx.bezierCurveTo(29, 10, 32.5, 14, 32.2, 20.5);
      ctx.bezierCurveTo(32, 25.5, 30.5, 29, 27, 31.6);
      ctx.bezierCurveTo(24.5, 33.4, 21, 33.4, 18.5, 32);
      ctx.bezierCurveTo(14.5, 29.5, 12.5, 24.5, 12.5, 18);
      ctx.closePath();
    };
    facePath();
    ctx.fillStyle = radial(ctx, 26, 18, 1, 16, [[0, '#ffe2c4'], [0.55, HERO.skin], [1, HERO.skinShade]]);
    ctx.fill();
    clipped(ctx, facePath, () => {
      // shadow of the hood across the brow and the far cheek
      ctx.fillStyle = linear(ctx, 0, 9, 0, 17, [[0, 'rgba(90,40,40,0.45)'], [1, 'rgba(90,40,40,0)']]);
      ctx.fillRect(10, 8, 24, 10);
      ctx.fillStyle = linear(ctx, 12, 0, 18, 0, [[0, 'rgba(120,50,40,0.35)'], [1, 'rgba(120,50,40,0)']]);
      ctx.fillRect(10, 8, 8, 26);
      // cheeks
      ellipse(ctx, 28.5, 25.5, 2.6, 1.6);
      ctx.fillStyle = 'rgba(255,110,100,0.32)';
      ctx.fill();
    });
    facePath();
    ink(ctx);

    // the pointed ear sweeping back out from under the hood
    ctx.beginPath();
    ctx.moveTo(14.2, 19);
    ctx.bezierCurveTo(10, 16.5, 5.5, 13.5, 2.4, 11.2);
    ctx.bezierCurveTo(5, 16, 8.5, 22, 13.6, 24.2);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 2, 0, 14, 0, [[0, HERO.skinShade], [1, HERO.skin]]);
    ctx.fill();
    ink(ctx);
    ctx.beginPath();
    ctx.moveTo(12.6, 20);
    ctx.quadraticCurveTo(8, 17, 5, 14.2);
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = 'rgba(150,70,50,0.55)';
    ctx.stroke();

    // copper hair: a swept fringe under the hood and a lock by the ear
    ctx.beginPath();
    ctx.moveTo(13, 16.5);
    ctx.bezierCurveTo(14.5, 10, 21, 8, 27, 9.2);
    ctx.bezierCurveTo(30, 10, 32, 12, 32.4, 15.4);
    ctx.bezierCurveTo(30, 13.6, 28.4, 14.2, 27.6, 16.6);
    ctx.bezierCurveTo(26.4, 13.8, 24.4, 13.4, 22.6, 15.8);
    ctx.bezierCurveTo(21.6, 13.4, 19, 13.4, 17.4, 15.6);
    ctx.bezierCurveTo(16.4, 14.6, 14.6, 15, 13, 16.5);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 8, 0, 17, [[0, HERO.hairLight], [0.6, HERO.hair], [1, HERO.hairDark]]);
    ctx.fill();
    ink(ctx, 0.9);
    ctx.beginPath();
    ctx.moveTo(13.4, 16);
    ctx.quadraticCurveTo(12, 21, 13.6, 25);
    ctx.quadraticCurveTo(14.6, 21, 15.6, 17);
    ctx.closePath();
    ctx.fillStyle = HERO.hair;
    ctx.fill();
    ink(ctx, 0.8);
    ctx.beginPath();
    ctx.moveTo(20, 10.4);
    ctx.quadraticCurveTo(24, 9.2, 28, 10.6);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(255,220,160,0.6)';
    ctx.stroke();

    // the hood's front edge, trimmed in brass-gold, framing the face
    ctx.beginPath();
    ctx.moveTo(32.6, 17);
    ctx.bezierCurveTo(32.4, 7, 22, 4.2, 15, 6.4);
    ctx.bezierCurveTo(10.5, 8, 8.4, 12, 8.6, 16.5);
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = HERO.cloakDark;
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = HERO.trim;
    ctx.stroke();

    // eyes: the near eye is larger, the far one narrower (three-quarter view)
    const eye = (ex: number, ey: number, rx: number, ry: number) => {
      if (face === 'blink' || face === 'happy') {
        ctx.beginPath();
        if (face === 'happy') {
          ctx.moveTo(ex - rx, ey + 0.6);
          ctx.quadraticCurveTo(ex, ey - ry * 1.1, ex + rx, ey + 0.6);
        } else {
          ctx.moveTo(ex - rx, ey);
          ctx.quadraticCurveTo(ex, ey + ry * 0.6, ex + rx, ey);
        }
        ink(ctx, 1.3);
        return;
      }
      if (face === 'hurt') {
        ctx.beginPath();
        ctx.moveTo(ex - rx, ey - ry * 0.7);
        ctx.lineTo(ex + rx * 0.6, ey);
        ctx.lineTo(ex - rx, ey + ry * 0.7);
        ink(ctx, 1.3);
        return;
      }
      ellipse(ctx, ex, ey, rx, ry);
      ctx.fillStyle = HERO.white;
      ctx.fill();
      clipped(
        ctx,
        () => ellipse(ctx, ex, ey, rx, ry),
        () => {
          // iris looking ahead, with a deep pupil and two catch-lights
          const ix = ex + rx * 0.25;
          ellipse(ctx, ix, ey + 0.3, rx * 0.72, ry * 0.86);
          ctx.fillStyle = radial(ctx, ix, ey + ry * 0.5, 0.2, ry, [[0, '#9af4e4'], [0.6, HERO.iris], [1, '#135a5e']]);
          ctx.fill();
          ellipse(ctx, ix + 0.2, ey + 0.4, rx * 0.36, ry * 0.46);
          ctx.fillStyle = '#10202a';
          ctx.fill();
          ellipse(ctx, ix - rx * 0.25, ey - ry * 0.35, rx * 0.22, ry * 0.2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ellipse(ctx, ix + rx * 0.3, ey + ry * 0.4, rx * 0.12, ry * 0.1);
          ctx.fill();
          // the upper lid casts a little shade
          ctx.fillStyle = 'rgba(60,30,40,0.25)';
          ctx.fillRect(ex - rx, ey - ry, rx * 2, ry * 0.5);
        },
      );
      // upper lash line
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.95);
      ink(ctx, face === 'shout' ? 1.5 : 1.3);
    };
    eye(27.6, 21, 2.9, 3.4);
    eye(21, 21, 1.5, 2.9);

    // brows
    const browTilt = face === 'shout' ? 1.4 : face === 'hurt' ? -1.2 : 0;
    ctx.beginPath();
    ctx.moveTo(24.6, 16.4 + browTilt * 0.6);
    ctx.quadraticCurveTo(27.4, 15.4, 30, 16.4 - browTilt * 0.4);
    ctx.moveTo(19.8, 16.6 - browTilt * 0.4);
    ctx.quadraticCurveTo(21, 15.8, 22.4, 16.8 + browTilt * 0.5);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = HERO.hairDark;
    ctx.stroke();

    // nose and mouth
    ctx.beginPath();
    ctx.moveTo(31.2, 23.2);
    ctx.quadraticCurveTo(32.4, 25, 30.8, 25.6);
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = 'rgba(150,70,50,0.7)';
    ctx.stroke();
    ctx.beginPath();
    switch (face) {
      case 'shout':
        ctx.moveTo(25, 27.6);
        ctx.quadraticCurveTo(27.6, 27, 29.6, 27.6);
        ctx.quadraticCurveTo(28.6, 31.4, 26.6, 31);
        ctx.quadraticCurveTo(25, 30.4, 25, 27.6);
        ctx.closePath();
        ctx.fillStyle = '#7a2a30';
        ctx.fill();
        ink(ctx, 0.9);
        break;
      case 'hurt':
        ctx.moveTo(24.8, 29.4);
        ctx.quadraticCurveTo(26, 28.2, 27.2, 29.4);
        ctx.quadraticCurveTo(28.4, 30.4, 29.4, 29.2);
        ink(ctx, 1);
        break;
      case 'happy':
        ctx.moveTo(24.4, 27.6);
        ctx.quadraticCurveTo(27.4, 31.4, 30, 27.4);
        ctx.closePath();
        ctx.fillStyle = '#8a3438';
        ctx.fill();
        ink(ctx, 0.9);
        break;
      default:
        ctx.moveTo(25.2, 28.4);
        ctx.quadraticCurveTo(27.4, 29.6, 29.4, 28);
        ink(ctx, 1);
    }
  });
}

/** Torso canvas 30 x 30 units, hip pivot at (15, 28). A linen tunic under the cloak's shoulder mantle. */
export function paintTorso(): HTMLCanvasElement {
  return paintWorld(30, 30, (ctx) => {
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(6, 8);
      ctx.bezierCurveTo(6, 3.5, 10, 2.5, 15, 2.5);
      ctx.bezierCurveTo(20, 2.5, 24, 3.5, 24, 8);
      ctx.lineTo(25.4, 24);
      // a hem with a split and a shallow point
      ctx.lineTo(26.4, 28.2);
      ctx.lineTo(19, 27);
      ctx.lineTo(15, 28.6);
      ctx.lineTo(11, 27);
      ctx.lineTo(3.6, 28.2);
      ctx.lineTo(4.6, 24);
      ctx.closePath();
    };
    body();
    ctx.fillStyle = linear(ctx, 4, 0, 26, 0, [[0, '#fff6e0'], [0.5, HERO.linen], [1, HERO.linenShade]]);
    ctx.fill();
    clipped(ctx, body, () => {
      // soft fold shading
      ctx.fillStyle = 'rgba(120,90,50,0.18)';
      ellipse(ctx, 21, 16, 4, 12);
      ctx.fill();
      // satchel strap across the chest
      ctx.beginPath();
      ctx.moveTo(21, 2);
      ctx.lineTo(24.5, 2);
      ctx.lineTo(9, 24);
      ctx.lineTo(5.5, 24);
      ctx.closePath();
      ctx.fillStyle = linear(ctx, 0, 2, 0, 24, [[0, HERO.leatherLight], [1, HERO.leather]]);
      ctx.fill();
      ink(ctx, 0.8);
      // belt
      ctx.fillStyle = linear(ctx, 0, 18.5, 0, 22.5, [[0, HERO.leatherLight], [1, HERO.leatherDark]]);
      ctx.fillRect(0, 18.6, 30, 3.8);
      ctx.beginPath();
      ctx.moveTo(0, 18.6);
      ctx.lineTo(30, 18.6);
      ctx.moveTo(0, 22.4);
      ctx.lineTo(30, 22.4);
      ink(ctx, 0.7);
    });
    body();
    ink(ctx);
    // buckle
    roundRect(ctx, 16, 18, 4.4, 5, 1);
    ctx.fillStyle = HERO.trim;
    ctx.fill();
    ink(ctx, 0.8);
    // the cloak's mantle over the shoulders, fastened with a brass clasp
    const mantle = () => {
      ctx.beginPath();
      ctx.moveTo(4.5, 10.5);
      ctx.bezierCurveTo(4, 4, 9, 1.4, 15, 1.4);
      ctx.bezierCurveTo(21, 1.4, 26, 4, 25.5, 10.5);
      ctx.lineTo(22, 9);
      ctx.lineTo(19.5, 11);
      ctx.lineTo(15, 9.4);
      ctx.lineTo(10.5, 11);
      ctx.lineTo(8, 9);
      ctx.closePath();
    };
    mantle();
    ctx.fillStyle = linear(ctx, 0, 1, 0, 11, [[0, HERO.cloakLight], [1, HERO.cloak]]);
    ctx.fill();
    ink(ctx);
    ellipse(ctx, 22.4, 5.6, 2.2, 2.2);
    ctx.fillStyle = radial(ctx, 21.8, 5, 0.3, 2.4, [[0, '#fff2b0'], [1, HERO.trimDark]]);
    ctx.fill();
    ink(ctx, 0.7);
  });
}

/** Arm canvas 12 x 24 units. Shoulder pivot at (6, 3). Linen sleeve, leather bracer, bare hand. */
export function paintArm(): HTMLCanvasElement {
  return paintWorld(12, 24, (ctx) => {
    roundRect(ctx, 2.4, 0.8, 7.2, 12.5, 3.6);
    ctx.fillStyle = linear(ctx, 2, 0, 10, 0, [[0, '#fff6e0'], [1, HERO.linenShade]]);
    ctx.fill();
    ink(ctx);
    // bracer
    roundRect(ctx, 2, 11, 8, 5.4, 1.6);
    ctx.fillStyle = linear(ctx, 2, 0, 10, 0, [[0, HERO.leatherLight], [1, HERO.leatherDark]]);
    ctx.fill();
    ink(ctx, 0.9);
    ctx.beginPath();
    ctx.moveTo(2.6, 13.6);
    ctx.lineTo(9.4, 13.6);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = HERO.trim;
    ctx.stroke();
    // hand
    ellipse(ctx, 6, 18.6, 4.1, 4);
    ctx.fillStyle = radial(ctx, 4.8, 17.2, 0.5, 5.4, [[0, '#ffe2c4'], [0.6, HERO.skin], [1, HERO.skinShade]]);
    ctx.fill();
    ink(ctx);
  });
}

/** Leg canvas 16 x 26 units. Hip pivot at (7, 3). Boot toe points to +x. */
export function paintLeg(): HTMLCanvasElement {
  return paintWorld(16, 26, (ctx) => {
    roundRect(ctx, 3, 0.8, 8, 14, 3.6);
    ctx.fillStyle = linear(ctx, 3, 0, 11, 0, [[0, '#6a5e4c'], [1, '#2e2820']]);
    ctx.fill();
    ink(ctx);
    // soft leather boot with a folded cuff
    ctx.beginPath();
    ctx.moveTo(2.6, 12.4);
    ctx.lineTo(11.6, 12.4);
    ctx.lineTo(12, 18.4);
    ctx.bezierCurveTo(15.6, 19, 15.8, 24.6, 12.8, 24.8);
    ctx.lineTo(3.2, 24.8);
    ctx.bezierCurveTo(1.6, 24.8, 1.8, 21.6, 2.4, 19.6);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 12, 0, 25, [[0, '#c08a58'], [0.6, HERO.boot], [1, HERO.leatherDark]]);
    ctx.fill();
    ink(ctx);
    ctx.beginPath();
    ctx.moveTo(1.8, 11.2);
    ctx.lineTo(12.4, 11.2);
    ctx.lineTo(12.2, 15);
    ctx.quadraticCurveTo(7, 16.4, 2, 15);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 11, 0, 16, [[0, '#d8a46a'], [1, '#a06a3a']]);
    ctx.fill();
    ink(ctx, 0.9);
    ctx.beginPath();
    ctx.moveTo(2.8, 24.2);
    ctx.lineTo(13.2, 24.2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(40,20,10,0.7)';
    ctx.stroke();
  });
}

/** Cloak texture, 32 x 48 units, mapped onto the simulated strip. Top edge is the collar. */
export function paintCape(): HTMLCanvasElement {
  return paintWorld(32, 48, (ctx, w, h) => {
    // a long travelling cloak with a ragged, leaf-cut hem
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(w - 2, 0);
      ctx.lineTo(w - 1.2, h - 8);
      const teeth = 6;
      for (let i = teeth; i >= 0; i--) {
        const x = 1.2 + ((w - 2.4) * i) / teeth;
        const deep = i % 2 === 0 ? h - 1 : h - 7 - (i % 3);
        ctx.lineTo(x, deep);
      }
      ctx.lineTo(1.2, h - 8);
      ctx.closePath();
    };
    shape();
    ctx.fillStyle = linear(ctx, 0, 0, w, 0, [[0, HERO.cloakDark], [0.35, HERO.cloak], [0.6, HERO.cloakLight], [1, HERO.cloakDark]]);
    ctx.fill();
    clipped(ctx, shape, () => {
      // folds
      for (let i = 0; i < 4; i++) {
        const x = 5 + i * 7.5;
        ctx.fillStyle = linear(ctx, x - 3, 0, x + 3, 0, [[0, 'rgba(8,30,30,0)'], [0.5, 'rgba(8,30,30,0.35)'], [1, 'rgba(8,30,30,0)']]);
        ctx.fillRect(x - 3, 4, 6, h);
      }
      // shadow under the collar, and the hem darkening as it frays
      ctx.fillStyle = linear(ctx, 0, 0, 0, 10, [[0, 'rgba(5,20,20,0.5)'], [1, 'rgba(5,20,20,0)']]);
      ctx.fillRect(0, 0, w, 10);
      ctx.fillStyle = linear(ctx, 0, h - 14, 0, h, [[0, 'rgba(5,20,20,0)'], [1, 'rgba(5,20,20,0.4)']]);
      ctx.fillRect(0, h - 14, w, 14);
      // a band of brass-gold embroidery
      ctx.fillStyle = HERO.trim;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(0, h - 16, w, 1.4);
      for (let x = 3; x < w; x += 6) {
        ellipse(ctx, x, h - 13.2, 1, 1);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
    shape();
    ink(ctx, 1.4);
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

// ------------------------------------------------------------------ side-on rig parts
// Vooo is drawn turned toward his direction of travel: a profile torso and jointed limbs, so a walk
// reads as a walk. All facing right; the rig mirrors them for left.

/** Profile torso, 30 x 30 units, hip pivot at (15, 28): chest to the right, back to the left. */
export function paintTorsoSide(): HTMLCanvasElement {
  return paintWorld(30, 30, (ctx) => {
    // satchel at the back hip, behind the tunic
    roundRect(ctx, 3, 17, 8, 8, 2.4);
    ctx.fillStyle = linear(ctx, 0, 17, 0, 25, [[0, HERO.leatherLight], [1, HERO.leatherDark]]);
    ctx.fill();
    ink(ctx, 0.9);
    const body = () => {
      ctx.beginPath();
      // back: a straight line from the nape down to the hem
      ctx.moveTo(11, 3);
      ctx.bezierCurveTo(9, 9, 9.2, 16, 9.6, 22);
      ctx.lineTo(7.6, 28.6);
      // a hem flaring with the stride
      ctx.lineTo(13, 27.4);
      ctx.lineTo(16.6, 29);
      ctx.lineTo(20, 27.4);
      ctx.lineTo(24.6, 28.2);
      // the front: belly in, chest out
      ctx.lineTo(21.6, 21.8);
      ctx.bezierCurveTo(22.6, 16, 23.4, 9, 20.6, 4.6);
      ctx.bezierCurveTo(18, 2.4, 14, 2.2, 11, 3);
      ctx.closePath();
    };
    body();
    ctx.fillStyle = linear(ctx, 9, 0, 23, 0, [[0, HERO.linenShade], [0.55, HERO.linen], [1, '#fff8e6']]);
    ctx.fill();
    clipped(ctx, body, () => {
      // folds sweeping back from the chest
      ctx.strokeStyle = 'rgba(120,90,50,0.3)';
      ctx.lineWidth = 0.8;
      for (const [x0, y0, x1, y1] of [[19, 9, 13, 16], [20, 13, 14, 19], [17, 23, 12, 28]]) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2 + 1, (y0 + y1) / 2 + 1, x1, y1);
        ctx.stroke();
      }
      // shade along the back
      ctx.fillStyle = linear(ctx, 8, 0, 14, 0, [[0, 'rgba(90,60,30,0.35)'], [1, 'rgba(90,60,30,0)']]);
      ctx.fillRect(6, 0, 8, 30);
      // satchel strap from the front shoulder across to the back hip
      ctx.beginPath();
      ctx.moveTo(19, 3);
      ctx.lineTo(22, 4);
      ctx.lineTo(11, 21);
      ctx.lineTo(8, 20);
      ctx.closePath();
      ctx.fillStyle = linear(ctx, 0, 3, 0, 21, [[0, HERO.leatherLight], [1, HERO.leather]]);
      ctx.fill();
      ink(ctx, 0.7);
      // belt, tilting slightly down to the front
      ctx.beginPath();
      ctx.moveTo(0, 18.4);
      ctx.lineTo(30, 19.4);
      ctx.lineTo(30, 23.2);
      ctx.lineTo(0, 22.2);
      ctx.closePath();
      ctx.fillStyle = linear(ctx, 0, 18.5, 0, 23, [[0, HERO.leatherLight], [1, HERO.leatherDark]]);
      ctx.fill();
      ink(ctx, 0.7);
    });
    body();
    ink(ctx);
    // the buckle sits at the front, seen edge-on
    roundRect(ctx, 19.6, 18.6, 3, 4.8, 0.9);
    ctx.fillStyle = HERO.trim;
    ctx.fill();
    ink(ctx, 0.7);
    // the cloak's mantle over the shoulders, longer at the back, fastened at the throat
    const mantle = () => {
      ctx.beginPath();
      ctx.moveTo(22, 6.5);
      ctx.bezierCurveTo(21.5, 2.2, 16, 0.6, 11.6, 1.4);
      ctx.bezierCurveTo(7.4, 2.4, 5.6, 6.6, 5.2, 12.6);
      ctx.lineTo(8.4, 11.2);
      ctx.lineTo(10.4, 13.4);
      ctx.lineTo(13.6, 11);
      ctx.lineTo(17.2, 12);
      ctx.lineTo(19.4, 9.4);
      ctx.closePath();
    };
    mantle();
    ctx.fillStyle = linear(ctx, 0, 1, 0, 13, [[0, HERO.cloakLight], [1, HERO.cloakDark]]);
    ctx.fill();
    ink(ctx);
    ellipse(ctx, 20.6, 5.4, 1.9, 1.9);
    ctx.fillStyle = radial(ctx, 20.1, 4.9, 0.3, 2.2, [[0, '#fff2b0'], [1, HERO.trimDark]]);
    ctx.fill();
    ink(ctx, 0.6);
  });
}

/** Thigh, 10 x 14 units, hip pivot at (5, 2.5); the knee sits at (5, 13). */
export function paintThigh(): HTMLCanvasElement {
  return paintWorld(10, 14, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(1, 2);
    ctx.bezierCurveTo(1, 0.4, 9, 0.4, 9, 2.4);
    ctx.lineTo(8.2, 12.4);
    ctx.bezierCurveTo(8, 14, 2, 14, 1.8, 12.4);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 1, 0, 9, 0, [[0, '#2e2820'], [0.6, '#5a4e3e'], [1, '#6e6250']]);
    ctx.fill();
    ink(ctx);
  });
}

/** Shin and boot, 16 x 14 units, knee pivot at (5, 2); the toe points to +x, the sole at y = 13. */
export function paintShin(): HTMLCanvasElement {
  return paintWorld(16, 14, (ctx) => {
    // the boot: a soft cuffed shaft and a rounded toe
    ctx.beginPath();
    ctx.moveTo(1.4, 1.4);
    ctx.lineTo(8.8, 1.4);
    ctx.lineTo(8.8, 8);
    ctx.bezierCurveTo(13, 8, 15.4, 9.4, 15.2, 12);
    ctx.bezierCurveTo(15, 13.4, 13.4, 13.4, 12.6, 13.4);
    ctx.lineTo(2, 13.4);
    ctx.bezierCurveTo(0.8, 13.4, 0.8, 11, 1.2, 9);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 1, 0, 13.4, [[0, '#c08a58'], [0.55, HERO.boot], [1, HERO.leatherDark]]);
    ctx.fill();
    ink(ctx);
    // folded cuff
    ctx.beginPath();
    ctx.moveTo(0.6, 0.8);
    ctx.lineTo(9.6, 0.8);
    ctx.lineTo(9.4, 4.2);
    ctx.quadraticCurveTo(5, 5.4, 0.8, 4.2);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 1, 0, 5, [[0, '#dcaa70'], [1, '#a06a3a']]);
    ctx.fill();
    ink(ctx, 0.8);
    // sole
    ctx.beginPath();
    ctx.moveTo(1.6, 12.8);
    ctx.lineTo(14, 12.8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(40,20,10,0.75)';
    ctx.stroke();
    // a lit toe cap
    ellipse(ctx, 12.4, 10.2, 1.8, 1);
    ctx.fillStyle = 'rgba(255,220,170,0.45)';
    ctx.fill();
  });
}

/** Upper arm, 9 x 13 units, shoulder pivot at (4.5, 2.5); the elbow at (4.5, 11.5). A linen sleeve. */
export function paintUpperArm(): HTMLCanvasElement {
  return paintWorld(9, 13, (ctx) => {
    roundRect(ctx, 1, 0.6, 7, 12, 3.4);
    ctx.fillStyle = linear(ctx, 1, 0, 8, 0, [[0, HERO.linenShade], [0.6, HERO.linen], [1, '#fff8e6']]);
    ctx.fill();
    ink(ctx);
    ctx.beginPath();
    ctx.moveTo(2.2, 4);
    ctx.quadraticCurveTo(4, 7, 3, 10);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = 'rgba(120,90,50,0.4)';
    ctx.stroke();
  });
}

/** Forearm and hand, 9 x 14 units, elbow pivot at (4.5, 2): a leather bracer and a bare hand. */
export function paintForearm(): HTMLCanvasElement {
  return paintWorld(9, 14, (ctx) => {
    roundRect(ctx, 1.2, 0.6, 6.6, 8.6, 2.6);
    ctx.fillStyle = linear(ctx, 1, 0, 8, 0, [[0, HERO.leatherDark], [0.6, HERO.leather], [1, HERO.leatherLight]]);
    ctx.fill();
    ink(ctx, 0.9);
    ctx.beginPath();
    ctx.moveTo(1.6, 5);
    ctx.lineTo(7.4, 5);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = HERO.trim;
    ctx.stroke();
    // a loosely closed hand
    ellipse(ctx, 4.8, 10.6, 3.2, 3);
    ctx.fillStyle = radial(ctx, 5.6, 9.6, 0.4, 4, [[0, '#ffe2c4'], [0.6, HERO.skin], [1, HERO.skinShade]]);
    ctx.fill();
    ink(ctx);
    ctx.beginPath();
    ctx.moveTo(6.6, 9.6);
    ctx.quadraticCurveTo(8, 10.6, 6.8, 12);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = 'rgba(150,70,50,0.6)';
    ctx.stroke();
  });
}
