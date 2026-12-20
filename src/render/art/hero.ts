// VOOO, painted entirely in code after his concept sheet: a young forest wanderer in a grass-green
// hood whose floppy point trails behind him, a matching cape with a leaf-cut hem, a tan tunic with
// a dark belt, a cream undersleeve, laced leather bracers and boots, brown hair and big warm brown
// eyes, seen in three-quarter view facing right.
//
// House style: every material is cel-painted in flat tone bands with crisp terminators (key light
// from the upper left, cool violet-leaning shadows), drawn in thin ink tinted from the material's
// own colour, never black. Cloth folds are painted as shadow shapes, not strokes. A studio finish
// pass (finish.ts) then adds the rim light, the cool core shadow and the gouache grain.
//
// Parts are painted at HPX texture pixels per world unit (sharper than the default PX) and every
// part keeps the canvas size and pivot the animation rig expects.
import { ellipse, paintWorld, radial, type Ctx } from '../paint';
import { cel, tones, type Tones } from './cel';
import { finish, type FinishOpts } from './finish';

/** Texture pixels per world unit for Vooo: he is the most looked-at sprite, so he gets the most. */
const HPX = 7;

export const HERO = {
  cloak: '#5c8a3a',
  cloakLight: '#8ab858',
  cloakDark: '#2f4c24',
  trim: '#d8b04a',
  trimDark: '#8a6a2a',
  linen: '#c89a4c',
  linenShade: '#8e6a34',
  leather: '#6e4428',
  leatherLight: '#9a6638',
  leatherDark: '#3e2414',
  boot: '#8a5a34',
  pants: '#5a4030',
  skin: '#f6caa2',
  skinShade: '#d8946a',
  hair: '#7a4826',
  hairLight: '#a8703e',
  hairDark: '#42240f',
  iris: '#6a4426',
  white: '#fffaf0',
};

// material ramps: warm light, body, cool shadow, and an ink tinted from the material
const CLOAK: Tones = { light: '#9cc865', mid: '#5f8f3c', dark: '#2d5236', ink: '#1c3020' };
const CLOAK_DEEP: Tones = { light: '#6f9e48', mid: '#46703a', dark: '#24402e', ink: '#16281a' };
const SKIN: Tones = { light: '#ffe4c6', mid: '#f5c49c', dark: '#d88f78', ink: '#8a4636' };
const HAIR: Tones = { light: '#b47a44', mid: '#7a4826', dark: '#4a2618', ink: '#2e160c' };
const LINEN: Tones = { light: '#ecc77e', mid: '#c99a4e', dark: '#8c6440', ink: '#4e3420' };
const UNDER: Tones = { light: '#fff6e2', mid: '#ecdfc2', dark: '#b8a6a0', ink: '#6a5648' };
const LEATHER: Tones = tones('#7a4a2a', { ink: '#2a160c' });
const BOOT: Tones = { light: '#c08a56', mid: '#8c5a34', dark: '#55331f', ink: '#2a160c' };
const CUFF: Tones = { light: '#d6a46c', mid: '#a8743f', dark: '#6e4628', ink: '#2e1a0e' };
const PANTS: Tones = { light: '#7c5f46', mid: '#5a4030', dark: '#3a2a26', ink: '#22160e' };
const BRASS: Tones = { light: '#fff0a8', mid: '#d8b04a', dark: '#8a6430', ink: '#4a3216' };

/** The finish for Vooo's parts, sized for HPX. */
const FIN: FinishOpts = { unit: HPX, ink: 0.6, rim: 0.42, rimW: 0.45, shade: 0.16, shadeW: 2.2, bounce: 0.14, grain: 0.06, grainScale: 0.5 };

const hp = (draw: (ctx: Ctx, w: number, h: number) => void, w: number, h: number, fin: FinishOpts = FIN): HTMLCanvasElement =>
  finish(paintWorld(w, h, draw, HPX), fin);

function path(build: (p: Path2D) => void): Path2D {
  const p = new Path2D();
  build(p);
  return p;
}

/** Fill `shape` inside `clip` with a flat colour (a painted shadow or light shape). */
function inside(ctx: Ctx, clip: Path2D, shape: Path2D, color: string, alpha = 1): void {
  ctx.save();
  ctx.clip(clip);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill(shape);
  ctx.restore();
}

function line(ctx: Ctx, color: string, width: number, build: (c: Ctx) => void, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  build(ctx);
  ctx.stroke();
  ctx.restore();
}

/** A tapered ink stroke: thick in the middle, fine at both ends (for lashes, brows, creases). */
function taper(ctx: Ctx, color: string, pts: [number, number][], w: number): void {
  const n = pts.length;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const side = (dir: 1 | -1) => {
    for (let k = 0; k < n; k++) {
      const i = dir === 1 ? k : n - 1 - k;
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const L = Math.hypot(dx, dy) || 1;
      const t = i / (n - 1);
      const r = w * 0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0.08, t)));
      const x = pts[i][0] + (-dy / L) * r * dir;
      const y = pts[i][1] + (dx / L) * r * dir;
      if (k === 0 && dir === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };
  side(1);
  side(-1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Small stitch dashes along a polyline. */
function stitches(ctx: Ctx, pts: [number, number][], color: string, every = 1.6, len = 0.7, width = 0.3): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / L;
    const uy = (y1 - y0) / L;
    for (let s = every * 0.5; s < L; s += every) {
      ctx.beginPath();
      ctx.moveTo(x0 + ux * s, y0 + uy * s);
      ctx.lineTo(x0 + ux * (s + len), y0 + uy * (s + len));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export type HeroFace = 'normal' | 'blink' | 'shout' | 'hurt' | 'happy';

/** Head canvas is 40 x 40 world units. Neck pivot sits at (20, 37). Three-quarter view facing right. */
export function paintHead(face: HeroFace): HTMLCanvasElement {
  return hp(
    (ctx) => {
      // soft contact shadow under the chin
      ellipse(ctx, 21, 36, 9, 2);
      ctx.fillStyle = 'rgba(30,24,50,0.2)';
      ctx.fill();

      // the hood, drawn up: a deep cowl behind the head with its point trailing down the back
      const hood = path((p) => {
        p.moveTo(32.6, 16);
        p.bezierCurveTo(33, 7, 27, 3, 20.5, 3);
        p.bezierCurveTo(15.5, 3, 11.5, 5, 9.6, 7.6);
        p.bezierCurveTo(7, 6.6, 3.4, 5.2, 0.6, 6.2);
        p.bezierCurveTo(2.6, 7.6, 4.6, 9.4, 6.2, 12.6);
        p.bezierCurveTo(5.4, 20, 4.6, 27, 3.6, 33.6);
        p.bezierCurveTo(6.4, 32.8, 9, 33.6, 11, 35);
        p.lineTo(25, 35.5);
        p.bezierCurveTo(29.5, 30, 33.4, 23, 32.6, 16);
        p.closePath();
      });
      cel(ctx, hood, 17, 18, 30, CLOAK, { shadow: 0.12, light: 0.07, line: 0, texture: 0.5, seed: 11 });
      // the folds of the cowl: shadow wedges falling from the point to the shoulders, each with a lit ridge
      const folds: [number, number, number, number, number][] = [
        [9.4, 8, 6.4, 31, 1.6],
        [13.4, 5.4, 10.6, 32.6, 1.3],
        [6.4, 13.6, 4.6, 32.4, 1.1],
      ];
      for (const [x0, y0, x1, y1, wd] of folds) {
        const wedge = path((p) => {
          p.moveTo(x0, y0);
          p.quadraticCurveTo((x0 + x1) / 2 - 2.2, (y0 + y1) / 2, x1 - wd, y1);
          p.lineTo(x1 + wd * 0.8, y1);
          p.quadraticCurveTo((x0 + x1) / 2 - 0.6, (y0 + y1) / 2, x0 + 0.4, y0);
          p.closePath();
        });
        inside(ctx, hood, wedge, CLOAK.dark, 0.85);
        line(ctx, CLOAK.light, 0.55, (c) => {
          c.moveTo(x0 + 1.2, y0 + 1.4);
          c.quadraticCurveTo((x0 + x1) / 2 + 0.3, (y0 + y1) / 2, x1 + wd * 1.3, y1 - 1);
        }, 0.55);
      }
      // the lit crown and a soft sheen on the point
      line(ctx, CLOAK.light, 1.2, (c) => {
        c.moveTo(12, 6.2);
        c.bezierCurveTo(16, 3.9, 24, 3.6, 28.6, 6.6);
      }, 0.7);
      line(ctx, CLOAK.light, 0.7, (c) => {
        c.moveTo(2.4, 6.4);
        c.quadraticCurveTo(5.6, 6.4, 8.6, 8.2);
      }, 0.6);
      ctx.strokeStyle = CLOAK.ink;
      ctx.lineWidth = 0.75;
      ctx.stroke(hood);

      // the shadowed inside of the cowl, seen behind the face at the back and the crown
      const cowl = path((p) => {
        p.moveTo(31.6, 13);
        p.bezierCurveTo(29, 7.8, 24, 6.4, 19.6, 6.8);
        p.bezierCurveTo(14.2, 7.4, 10.6, 11.6, 10.6, 18.4);
        p.bezierCurveTo(10.8, 26, 14.4, 32.2, 19.6, 34);
        p.lineTo(22, 33.4);
        p.bezierCurveTo(16, 30, 14, 24, 14.4, 18);
        p.bezierCurveTo(15.6, 12, 22, 9.6, 31.6, 13);
        p.closePath();
      });
      inside(ctx, hood, cowl, '#24402c', 0.92);

      // the face
      const facePath = path((p) => {
        p.moveTo(12.5, 18);
        p.bezierCurveTo(12.5, 11, 18, 9, 23, 9.5);
        p.bezierCurveTo(29, 10, 32.5, 14, 32.2, 20.5);
        p.bezierCurveTo(32, 25.5, 30.5, 29, 27, 31.6);
        p.bezierCurveTo(24.5, 33.4, 21, 33.4, 18.5, 32);
        p.bezierCurveTo(14.5, 29.5, 12.5, 24.5, 12.5, 18);
        p.closePath();
      });
      cel(ctx, facePath, 23, 21, 20, SKIN, { shadow: 0.05, light: 0.06, line: 0, texture: 0.25, seed: 4 });
      // the hood's shadow across the brow, the far cheek in shade, a warm glow under the jaw
      inside(ctx, facePath, path((p) => {
        p.moveTo(10, 8);
        p.lineTo(34, 8);
        p.lineTo(34, 14.6);
        p.bezierCurveTo(28, 13.2, 22, 13.8, 17, 15.4);
        p.bezierCurveTo(15, 16.4, 14, 19, 14.2, 24);
        p.lineTo(10, 30);
        p.closePath();
      }), SKIN.dark, 0.78);
      inside(ctx, facePath, path((p) => {
        p.moveTo(18, 30.6);
        p.bezierCurveTo(21.4, 32.6, 25.4, 32.2, 28.4, 29.8);
        p.lineTo(28.4, 34);
        p.lineTo(18, 34);
        p.closePath();
      }), '#e8a07a', 0.6);
      // cheeks
      ellipse(ctx, 28.6, 25.8, 2.4, 1.4);
      ctx.fillStyle = radial(ctx, 28.6, 25.8, 0.2, 2.6, [[0, 'rgba(250,110,100,0.46)'], [1, 'rgba(250,110,100,0)']]);
      ctx.fill();
      ellipse(ctx, 19.4, 25.8, 2.1, 1.3);
      ctx.fillStyle = radial(ctx, 19.4, 25.8, 0.2, 2.3, [[0, 'rgba(250,110,100,0.38)'], [1, 'rgba(250,110,100,0)']]);
      ctx.fill();
      ctx.strokeStyle = SKIN.ink;
      ctx.lineWidth = 0.6;
      ctx.stroke(facePath);

      // brown hair: a swept fringe under the hood in four locks, and a lock by the ear
      const fringe = path((p) => {
        p.moveTo(12.8, 17);
        p.bezierCurveTo(14.2, 10, 21, 8, 27, 9.2);
        p.bezierCurveTo(30.2, 10, 32.2, 12, 32.6, 15.6);
        p.bezierCurveTo(30.4, 13.6, 28.6, 14, 27.6, 17);
        p.bezierCurveTo(26.4, 14, 24.4, 13.4, 22.6, 16.2);
        p.bezierCurveTo(21.6, 13.6, 19, 13.4, 17.4, 16);
        p.bezierCurveTo(16.2, 14.8, 14.4, 15.2, 12.8, 17);
        p.closePath();
      });
      cel(ctx, fringe, 23, 13, 14, HAIR, { shadow: 0.16, light: 0.1, line: 0, texture: 0.2, seed: 6 });
      // strands: dark partings and lit locks
      for (const [x0, y0, x1, y1] of [[22.6, 10, 22.4, 15.6], [27.4, 10.4, 27.6, 16.4], [18, 11.4, 17.4, 15.4]] as const)
        line(ctx, HAIR.dark, 0.5, (c) => {
          c.moveTo(x0, y0);
          c.quadraticCurveTo(x0 - 0.8, (y0 + y1) / 2, x1, y1);
        }, 0.8);
      line(ctx, '#e0a868', 0.7, (c) => {
        c.moveTo(19.6, 10.6);
        c.quadraticCurveTo(23.4, 9.3, 27.6, 10.4);
      }, 0.75);
      ctx.strokeStyle = HAIR.ink;
      ctx.lineWidth = 0.5;
      ctx.stroke(fringe);
      const lock = path((p) => {
        p.moveTo(13.4, 16);
        p.quadraticCurveTo(11.8, 21, 13.6, 25.4);
        p.quadraticCurveTo(14.8, 21, 15.8, 17);
        p.closePath();
      });
      cel(ctx, lock, 14, 20, 6, HAIR, { shadow: 0.2, light: 0, line: 0.45, texture: 0 });

      // the hood's rolled front edge, framing the face, with its stitched hem
      line(ctx, CLOAK.dark, 2.1, (c) => {
        c.moveTo(32.9, 15.6);
        c.bezierCurveTo(32.2, 7.2, 22, 4.4, 15, 6.6);
        c.bezierCurveTo(10.4, 8.2, 8.4, 12.4, 8.8, 17.4);
      });
      line(ctx, CLOAK.mid, 1.35, (c) => {
        c.moveTo(32.6, 15.2);
        c.bezierCurveTo(32, 7.4, 22, 4.6, 15, 6.8);
        c.bezierCurveTo(10.6, 8.4, 8.6, 12.4, 9, 17.2);
      });
      line(ctx, CLOAK.light, 0.8, (c) => {
        c.moveTo(30.4, 9.2);
        c.bezierCurveTo(26.6, 5.6, 20, 5, 15.2, 6.4);
        c.bezierCurveTo(12, 7.6, 10, 10, 9.4, 13);
      }, 0.9);
      stitches(ctx, [[31.8, 12.6], [28.6, 8.4], [23.4, 6.6], [17.8, 7], [13.6, 8.6], [10.8, 11.6], [9.8, 15.2]], '#cde49a', 1.5, 0.6, 0.28);

      // eyes: a gentle three-quarter turn, so the pair stays matched (the far eye only a touch narrower)
      const eye = (ex: number, ey: number, rx: number, ry: number, near: boolean) => {
        if (face === 'blink' || face === 'happy') {
          const pts: [number, number][] =
            face === 'happy'
              ? [[ex - rx, ey + 0.7], [ex - rx * 0.4, ey - ry * 0.45], [ex + rx * 0.3, ey - ry * 0.55], [ex + rx, ey + 0.5]]
              : [[ex - rx, ey + 0.2], [ex - rx * 0.3, ey + ry * 0.38], [ex + rx * 0.4, ey + ry * 0.36], [ex + rx * 1.05, ey - 0.1]];
          taper(ctx, '#3a1c14', pts, near ? 1.1 : 1.0);
          return;
        }
        if (face === 'hurt') {
          taper(ctx, '#3a1c14', [[ex - rx, ey - ry * 0.7], [ex + rx * 0.1, ey - ry * 0.2], [ex + rx * 0.6, ey]], 1.1);
          taper(ctx, '#3a1c14', [[ex + rx * 0.6, ey], [ex + rx * 0.1, ey + ry * 0.2], [ex - rx, ey + ry * 0.7]], 1.1);
          return;
        }
        const white = path((p) => p.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2));
        ctx.fillStyle = HERO.white;
        ctx.fill(white);
        ctx.save();
        ctx.clip(white);
        // the lid's shade across the top of the eye
        ctx.fillStyle = 'rgba(150,120,150,0.4)';
        ctx.fillRect(ex - rx, ey - ry, rx * 2, ry * 0.62);
        // iris looking ahead: a dark ring, a warm lower glow, a deep pupil and two catch-lights
        const ix = ex + rx * 0.25;
        ellipse(ctx, ix, ey + 0.3, rx * 0.74, ry * 0.86);
        ctx.fillStyle = '#3a2010';
        ctx.fill();
        ellipse(ctx, ix, ey + 0.35, rx * 0.62, ry * 0.76);
        ctx.fillStyle = radial(ctx, ix, ey + ry * 0.55, 0.2, ry * 0.9, [[0, '#d8a060'], [0.55, HERO.iris], [1, '#3e2210']]);
        ctx.fill();
        ellipse(ctx, ix + 0.15, ey + 0.35, rx * 0.34, ry * 0.42);
        ctx.fillStyle = '#140c10';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ellipse(ctx, ix - rx * 0.24, ey - ry * 0.3, rx * 0.24, ry * 0.22);
        ctx.fill();
        ellipse(ctx, ix + rx * 0.3, ey + ry * 0.42, rx * 0.11, ry * 0.1);
        ctx.fill();
        ctx.restore();
        // upper lash line: heavy, tapering, with a flick at the outer corner
        taper(
          ctx,
          '#2e1410',
          [
            [ex - rx * 1.02, ey - ry * 0.05],
            [ex - rx * 0.6, ey - ry * 0.78],
            [ex + rx * 0.1, ey - ry * 1.02],
            [ex + rx * 0.75, ey - ry * 0.72],
            [ex + rx * (near ? 1.22 : 1.16), ey - ry * (near ? 0.44 : 0.38)],
          ],
          face === 'shout' ? 1.2 : near ? 1.0 : 0.92,
        );
        // a soft lower lid
        line(ctx, '#b06a58', 0.35, (c) => {
          c.moveTo(ex - rx * 0.6, ey + ry * 0.86);
          c.quadraticCurveTo(ex, ey + ry * 1.08, ex + rx * 0.7, ey + ry * 0.8);
        }, 0.7);
      };
      eye(27.3, 21.2, 2.6, 3.2, true);
      eye(21.3, 21.2, 2.3, 3.1, false);

      // brows: tapered strokes in the hair's dark
      const tilt = face === 'shout' ? 1.4 : face === 'hurt' ? -1.2 : 0;
      taper(ctx, HAIR.dark, [[25, 16.7 + tilt * 0.6], [27.4, 15.6], [29.9, 16.3 - tilt * 0.4]], 0.9);
      taper(ctx, HAIR.dark, [[18.8, 16.4 - tilt * 0.4], [21.2, 15.7], [23.4, 16.8 + tilt * 0.6]], 0.86);

      // nose: a shadow wedge on the far side and a lit tip
      ctx.fillStyle = 'rgba(190,100,80,0.5)';
      ctx.beginPath();
      ctx.moveTo(24.9, 23.4);
      ctx.quadraticCurveTo(26.4, 25.2, 24.8, 25.9);
      ctx.quadraticCurveTo(25.5, 24.8, 24.9, 23.4);
      ctx.fill();
      ellipse(ctx, 25.3, 24.9, 0.35, 0.26);
      ctx.fillStyle = 'rgba(255,236,214,0.5)';
      ctx.fill();

      // mouth
      switch (face) {
        case 'shout': {
          const m = path((p) => {
            p.moveTo(23, 27.6);
            p.quadraticCurveTo(25.8, 26.8, 28, 27.6);
            p.quadraticCurveTo(27, 31.6, 24.8, 31.2);
            p.quadraticCurveTo(23, 30.6, 23, 27.6);
            p.closePath();
          });
          ctx.fillStyle = '#6a2230';
          ctx.fill(m);
          inside(ctx, m, path((p) => p.ellipse(25.2, 31, 1.8, 1.1, 0, 0, Math.PI * 2)), '#e0707a');
          inside(ctx, m, path((p) => p.rect(22.2, 26.8, 6, 1.2)), '#fff8f0');
          ctx.strokeStyle = SKIN.ink;
          ctx.lineWidth = 0.5;
          ctx.stroke(m);
          break;
        }
        case 'hurt':
          taper(ctx, SKIN.ink, [[23, 29.4], [24.2, 28.4], [25.4, 29.4], [26.6, 30], [27.6, 29.2]], 0.7);
          break;
        case 'happy': {
          const m = path((p) => {
            p.moveTo(23, 27.7);
            p.quadraticCurveTo(25.6, 30.9, 28, 27.4);
            p.quadraticCurveTo(25.5, 28.3, 23, 27.7);
            p.closePath();
          });
          ctx.fillStyle = '#8a3440';
          ctx.fill(m);
          inside(ctx, m, path((p) => p.ellipse(25.6, 30, 1.5, 0.9, 0, 0, Math.PI * 2)), '#e8848a');
          inside(ctx, m, path((p) => p.rect(22.2, 27, 6, 0.9)), '#fff8f0');
          ctx.strokeStyle = SKIN.ink;
          ctx.lineWidth = 0.5;
          ctx.stroke(m);
          break;
        }
        default:
          taper(ctx, SKIN.ink, [[23.2, 28.3], [25.4, 29.4], [27.8, 27.8]], 0.7);
      }
    },
    40,
    40,
    { ...FIN, grain: 0.035 },
  );
}

/** Profile torso, 30 x 30 units, hip pivot at (15, 28): chest to the right, back to the left. */
export function paintTorsoSide(): HTMLCanvasElement {
  return hp(
    (ctx) => {
      const body = path((p) => {
        p.moveTo(11, 3);
        p.bezierCurveTo(8, 9, 7.8, 16, 8.2, 22);
        p.lineTo(5.6, 28.8);
        p.lineTo(13, 27.4);
        p.lineTo(16.6, 29);
        p.lineTo(20, 27.4);
        p.lineTo(26.4, 28.4);
        p.lineTo(22.8, 21.8);
        p.bezierCurveTo(23.8, 16, 24.4, 9, 21.2, 4.4);
        p.bezierCurveTo(18, 2.4, 14, 2.2, 11, 3);
        p.closePath();
      });
      cel(ctx, body, 16, 15, 18, LINEN, { shadow: 0.16, light: 0.1, line: 0, texture: 0.45, seed: 21 });
      // cloth folds sweeping back from the chest, as shadow shapes with lit ridges
      for (const [x0, y0, x1, y1] of [[20.4, 9, 12.6, 16.4], [21.4, 13, 13.4, 19.4], [18.2, 24, 11.6, 28.6]] as const) {
        inside(ctx, body, path((p) => {
          p.moveTo(x0, y0);
          p.quadraticCurveTo((x0 + x1) / 2 + 1.4, (y0 + y1) / 2 + 1.6, x1, y1);
          p.quadraticCurveTo((x0 + x1) / 2 + 0.2, (y0 + y1) / 2 + 0.2, x0, y0);
          p.closePath();
        }), LINEN.dark, 0.75);
      }
      // shade along the back
      inside(ctx, body, path((p) => {
        p.moveTo(11, 2);
        p.bezierCurveTo(9.6, 10, 9.6, 16, 10.6, 24);
        p.lineTo(4, 30);
        p.lineTo(4, 2);
        p.closePath();
      }), LINEN.dark, 0.9);
      // the hem's lit edge
      line(ctx, LINEN.light, 0.5, (c) => {
        c.moveTo(13.4, 27.2);
        c.lineTo(16.6, 28.5);
        c.lineTo(19.8, 27.2);
      }, 0.8);
      ctx.strokeStyle = LINEN.ink;
      ctx.lineWidth = 0.55;
      ctx.stroke(body);
      // belt, tilting slightly down to the front, stitched along both edges
      const belt = path((p) => {
        p.moveTo(7.6, 18.4);
        p.lineTo(24, 19.3);
        p.lineTo(23.6, 23.1);
        p.lineTo(7.8, 22.2);
        p.closePath();
      });
      ctx.save();
      ctx.clip(body);
      cel(ctx, belt, 15, 20.5, 8, LEATHER, { shadow: 0.25, light: 0.15, line: 0, texture: 0 });
      stitches(ctx, [[8, 19.2], [23.6, 20.1]], '#c8925a', 1.1, 0.5, 0.22);
      stitches(ctx, [[8, 21.5], [23.4, 22.3]], '#c8925a', 1.1, 0.5, 0.22);
      ctx.restore();
      ctx.strokeStyle = LEATHER.ink;
      ctx.lineWidth = 0.45;
      ctx.stroke(belt);
      // the buckle at the front, seen edge-on
      const buckle = path((p) => p.roundRect(19.4, 18.4, 3.2, 5, 0.9));
      cel(ctx, buckle, 21, 20.9, 4, BRASS, { shadow: 0.3, light: 0.2, line: 0.4, texture: 0 });
      ctx.fillStyle = '#4a2a12';
      ctx.fillRect(20.4, 19.6, 1.2, 2.6);
      ctx.fillStyle = 'rgba(255,255,240,0.95)';
      ctx.fillRect(19.9, 18.9, 0.5, 1);

      // the cloak's mantle over the shoulders, longer at the back, its hem cut in leaf points
      const mantle = path((p) => {
        p.moveTo(22, 6.5);
        p.bezierCurveTo(21.5, 2.2, 16, 0.6, 11.6, 1.4);
        p.bezierCurveTo(7.4, 2.4, 5.6, 6.6, 5.2, 12.6);
        p.quadraticCurveTo(7.2, 11.4, 8.4, 11.6);
        p.quadraticCurveTo(9.4, 13.2, 10.4, 13.6);
        p.quadraticCurveTo(11.8, 11.8, 13.6, 11.2);
        p.quadraticCurveTo(15.6, 12.6, 17.2, 12.2);
        p.quadraticCurveTo(18, 10.4, 19.4, 9.4);
        p.closePath();
      });
      cel(ctx, mantle, 14, 6, 14, CLOAK, { shadow: 0.2, light: 0.14, line: 0, texture: 0.4, seed: 23 });
      inside(ctx, mantle, path((p) => {
        p.moveTo(10, 3);
        p.quadraticCurveTo(8, 8, 8.6, 12);
        p.lineTo(10.4, 12.6);
        p.quadraticCurveTo(9.6, 8, 11.4, 3.2);
        p.closePath();
      }), CLOAK.dark, 0.8);
      ctx.strokeStyle = CLOAK.ink;
      ctx.lineWidth = 0.55;
      ctx.stroke(mantle);
      // brass clasp at the throat
      const clasp = path((p) => p.ellipse(20.6, 5.4, 1.9, 1.9, 0, 0, Math.PI * 2));
      cel(ctx, clasp, 20.6, 5.4, 4, BRASS, { shadow: 0.3, light: 0.25, line: 0.4, texture: 0 });
      ellipse(ctx, 20, 4.8, 0.55, 0.45);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    },
    30,
    30,
  );
}

/** Thigh, 10 x 14 units, hip pivot at (5, 2.5); the knee sits at (5, 13). Wool trousers. */
export function paintThigh(): HTMLCanvasElement {
  return hp(
    (ctx) => {
      const leg = path((p) => {
        p.moveTo(1, 2);
        p.bezierCurveTo(1, 0.4, 9, 0.4, 9, 2.4);
        p.lineTo(8.2, 12.4);
        p.bezierCurveTo(8, 14, 2, 14, 1.8, 12.4);
        p.closePath();
      });
      cel(ctx, leg, 5, 7, 8, PANTS, { shadow: 0.3, light: 0.18, line: 0.5, texture: 0.4, seed: 31 });
      // a fold above the knee
      line(ctx, PANTS.dark, 0.6, (c) => {
        c.moveTo(2.6, 10);
        c.quadraticCurveTo(4.8, 11.4, 7.6, 10.2);
      }, 0.9);
      line(ctx, PANTS.light, 0.4, (c) => {
        c.moveTo(3, 9.2);
        c.quadraticCurveTo(4.8, 10.2, 7, 9.4);
      }, 0.6);
    },
    10,
    14,
  );
}

/** Shin and boot, 16 x 14 units, knee pivot at (5, 2); the toe points to +x, the sole at y = 13. */
export function paintShin(): HTMLCanvasElement {
  return hp(
    (ctx) => {
      const boot = path((p) => {
        p.moveTo(1.4, 1.4);
        p.lineTo(8.8, 1.4);
        p.lineTo(8.8, 8);
        p.bezierCurveTo(13, 8, 15.4, 9.4, 15.2, 12);
        p.bezierCurveTo(15, 13.4, 13.4, 13.4, 12.6, 13.4);
        p.lineTo(2, 13.4);
        p.bezierCurveTo(0.8, 13.4, 0.8, 11, 1.2, 9);
        p.closePath();
      });
      cel(ctx, boot, 7, 8, 11, BOOT, { shadow: 0.18, light: 0.12, line: 0, texture: 0.35, seed: 41 });
      // the instep crease and the toe cap catching the light
      line(ctx, BOOT.dark, 0.5, (c) => {
        c.moveTo(8.6, 8.4);
        c.quadraticCurveTo(9.6, 10.2, 9.2, 12.4);
      }, 0.8);
      ellipse(ctx, 12.6, 10.1, 2, 1);
      ctx.fillStyle = 'rgba(255,226,180,0.7)';
      ctx.fill();
      // the sole and heel
      const sole = path((p) => {
        p.moveTo(1.2, 12.2);
        p.lineTo(14.6, 12.2);
        p.bezierCurveTo(15, 13, 14.2, 13.6, 13, 13.6);
        p.lineTo(1.8, 13.6);
        p.closePath();
      });
      ctx.fillStyle = '#3a2216';
      ctx.fill(sole);
      ctx.fillStyle = '#6a4a34';
      ctx.fillRect(1.6, 12.2, 12.6, 0.35);
      ctx.strokeStyle = BOOT.ink;
      ctx.lineWidth = 0.5;
      ctx.stroke(boot);
      // the folded cuff, stitched along its lower edge
      const cuff = path((p) => {
        p.moveTo(0.6, 0.8);
        p.lineTo(9.6, 0.8);
        p.lineTo(9.4, 4.2);
        p.quadraticCurveTo(5, 5.4, 0.8, 4.2);
        p.closePath();
      });
      cel(ctx, cuff, 5, 2.6, 7, CUFF, { shadow: 0.22, light: 0.14, line: 0.45, texture: 0.3, seed: 43 });
      stitches(ctx, [[1.4, 3.6], [5, 4.5], [8.8, 3.6]], '#f0c890', 0.9, 0.4, 0.2);
    },
    16,
    14,
  );
}

/** Upper arm, 9 x 13 units, shoulder pivot at (4.5, 2.5); the elbow at (4.5, 11.5). A linen sleeve. */
export function paintUpperArm(): HTMLCanvasElement {
  return hp(
    (ctx) => {
      // a cream undersleeve, puffed at the shoulder and gathered toward the elbow
      const sleeve = path((p) => {
        p.moveTo(1.4, 3.4);
        p.bezierCurveTo(1, 0.6, 8, 0.6, 7.8, 3.4);
        p.bezierCurveTo(7.8, 7, 7.6, 10, 7.2, 12.2);
        p.quadraticCurveTo(4.5, 13.2, 1.8, 12.2);
        p.bezierCurveTo(1.4, 10, 1.2, 7, 1.4, 3.4);
        p.closePath();
      });
      cel(ctx, sleeve, 4.5, 6.5, 7, UNDER, { shadow: 0.3, light: 0.18, line: 0.45, texture: 0.3, seed: 51 });
      for (const [y, k] of [[6.4, 1], [9.6, -1]] as const) {
        line(ctx, UNDER.dark, 0.45, (c) => {
          c.moveTo(2.2, y);
          c.quadraticCurveTo(4, y + 1.2 * k, 5.6, y + 0.4);
        }, 0.85);
      }
    },
    9,
    13,
  );
}

/** Forearm and hand, 9 x 14 units, elbow pivot at (4.5, 2): a laced leather bracer and a fist. */
export function paintForearm(): HTMLCanvasElement {
  return hp(
    (ctx) => {
      const bracer = path((p) => p.roundRect(1.2, 0.6, 6.6, 8.6, 2.4));
      cel(ctx, bracer, 4.5, 4.9, 7, LEATHER, { shadow: 0.24, light: 0.16, line: 0.45, texture: 0.3, seed: 61 });
      // lacing up the front and a brass-stitched band at the wrist
      line(ctx, '#e8c890', 0.3, (c) => {
        for (let y = 2; y < 7; y += 1.5) {
          c.moveTo(5.4, y);
          c.lineTo(7, y + 0.9);
          c.moveTo(7, y);
          c.lineTo(5.4, y + 0.9);
        }
      }, 0.85);
      ctx.fillStyle = BRASS.mid;
      ctx.fillRect(1.6, 7.4, 5.8, 0.7);
      ctx.fillStyle = BRASS.light;
      ctx.fillRect(1.6, 7.4, 2.6, 0.3);
      // a loosely closed hand: the fist, the thumb wrapped over the front, and knuckles
      const fist = path((p) => {
        p.moveTo(2, 9.6);
        p.bezierCurveTo(1.4, 12.4, 3, 13.8, 5, 13.7);
        p.bezierCurveTo(7.2, 13.6, 8.1, 12, 7.8, 10.2);
        p.bezierCurveTo(7.6, 8.8, 6.6, 8.3, 4.8, 8.3);
        p.bezierCurveTo(3.2, 8.3, 2.2, 8.6, 2, 9.6);
        p.closePath();
      });
      cel(ctx, fist, 4.8, 11, 6, SKIN, { shadow: 0.2, light: 0.14, line: 0.45, texture: 0, seed: 63 });
      const thumb = path((p) => {
        p.moveTo(6, 9.2);
        p.bezierCurveTo(7.8, 9.2, 8.4, 10.6, 7.6, 11.6);
        p.bezierCurveTo(7, 12.2, 5.8, 11.8, 5.6, 11);
        p.closePath();
      });
      cel(ctx, thumb, 6.8, 10.4, 3, SKIN, { shadow: 0.2, light: 0.18, line: 0.4, texture: 0 });
      line(ctx, SKIN.ink, 0.3, (c) => {
        c.moveTo(2.6, 11.4);
        c.quadraticCurveTo(3.4, 12, 4.4, 11.8);
        c.moveTo(2.8, 12.6);
        c.quadraticCurveTo(3.6, 13.1, 4.6, 12.9);
      }, 0.7);
    },
    9,
    14,
  );
}

/** Cloak texture, 32 x 48 units, mapped onto the simulated strip. Top edge is the collar. */
export function paintCape(): HTMLCanvasElement {
  return hp(
    (ctx, w, h) => {
      // a long travelling cloak with a leaf-cut hem
      const shape = path((p) => {
        p.moveTo(2, 0);
        p.lineTo(w - 2, 0);
        p.lineTo(w - 1.2, h - 8);
        const teeth = 6;
        let px = w - 1.2;
        for (let i = teeth - 1; i >= 0; i--) {
          const x = 1.2 + ((w - 2.4) * i) / teeth;
          p.quadraticCurveTo((px + x) / 2, h - 0.5 - (i % 3) * 0.8, x, h - 4.5 - (i % 2) * 1.5);
          px = x;
        }
        p.lineTo(1.2, h - 8);
        p.closePath();
      });
      ctx.fillStyle = CLOAK.mid;
      ctx.fill(shape);
      ctx.save();
      ctx.clip(shape);
      // three broad folds of uneven width fanning out toward the hem: a shadow valley that opens as it
      // falls, and a narrower lit ridge beside it
      const folds: [number, number, number, number][] = [
        // top x, hem x, valley width at the hem, ridge offset
        [8.5, 6, 5.2, -3.4],
        [17, 17.5, 6.4, -3.8],
        [24.5, 27, 4.4, -3],
      ];
      for (const [xt, xb, wb, ro] of folds) {
        ctx.fillStyle = CLOAK.dark;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(xt, 3);
        ctx.bezierCurveTo(xt + 0.6, h * 0.35, xb + wb * 0.7, h * 0.7, xb + wb * 0.5, h);
        ctx.lineTo(xb - wb * 0.5, h);
        ctx.bezierCurveTo(xb - wb * 0.3, h * 0.72, xt - 0.8, h * 0.4, xt, 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = CLOAK.light;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.moveTo(xt + ro * 0.4, 6);
        ctx.bezierCurveTo(xt + ro * 0.5, h * 0.4, xb + ro - 0.6, h * 0.75, xb + ro - 1.2, h);
        ctx.lineTo(xb + ro + 0.8, h);
        ctx.bezierCurveTo(xb + ro + 0.6, h * 0.75, xt + ro * 0.4 + 0.8, h * 0.4, xt + ro * 0.4 + 0.5, 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // the collar's shade, and the hem darkening and frayed, with an embroidered band
      ctx.fillStyle = CLOAK_DEEP.dark;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, 3.4);
      for (let x = w; x >= 0; x -= 4) ctx.quadraticCurveTo(x - 2, 6.2, x - 4, 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = CLOAK_DEEP.mid;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(0, h - 11, w, 12);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#c9b25a';
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(0, h - 10.2);
      ctx.lineTo(w, h - 10.2);
      ctx.stroke();
      stitches(ctx, [[0, h - 9.2], [w, h - 9.2]], '#d8c470', 1.6, 0.7, 0.3);
      ctx.restore();
      ctx.strokeStyle = CLOAK.ink;
      ctx.lineWidth = 0.8;
      ctx.stroke(shape);
    },
    32,
    48,
    { ...FIN, rim: 0.25, shade: 0.12 },
  );
}
