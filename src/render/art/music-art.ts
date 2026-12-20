// Art for the melodica and its songs: the instrument itself (as found in its chest), the song
// tablets that teach a world's song, and the song gates carved with it.
import { OUTLINE, ellipse, fillOutline, linear, radial, roundRect } from '../paint';
import { paintStoneGate } from './features';
import { cel, ellipsePath, type Tones } from './cel';
import { FINISH, sprite } from './finish';

/**
 * Grandmother Bramble's melodica, Theo's own instrument: a BLUE body with a 32-key keyboard, F to
 * C, exactly as a real 32-key melodica is laid out: 19 white keys, and 13 black keys in groups of
 * three, two, three, two, three. The mouthpiece tube curls off its left end. A faint gold note is
 * engraved by the keys: the only magic about it is what it remembers.
 * Drawn centred at (cx, cy), `len` units long, turned by `angle`.
 */
export function drawMelodica(ctx: CanvasRenderingContext2D, cx: number, cy: number, len: number, angle: number, tube = true): void {
  const k = len / 76; // the body is 76 x 19 at k = 1
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(k, k);
  if (tube) {
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, 2);
    ctx.bezierCurveTo(-50, -6, -46, -24, -30, -22);
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#eaf4ff';
    ctx.stroke();
    roundRect(ctx, -32, -26, 9, 7, 2.5);
    fillOutline(ctx, '#f6f6f2', OUTLINE, 1.2);
  }
  // the blue body
  roundRect(ctx, -38, -9.5, 76, 19, 6);
  fillOutline(
    ctx,
    linear(ctx, 0, -9.5, 0, 9.5, [
      [0, '#8cdcff'],
      [0.45, '#3a96e0'],
      [1, '#1f5a96'],
    ]),
    OUTLINE,
    1.6,
  );
  // the keyboard: 19 white keys F3..C6
  const kx = -34;
  const kw = 70;
  const ky = -3.5;
  const kh = 11;
  const ww = kw / 19;
  roundRect(ctx, kx, ky, kw, kh, 1.2);
  fillOutline(ctx, '#fbfbf6', OUTLINE, 0.9);
  ctx.strokeStyle = 'rgba(40,40,60,0.6)';
  ctx.lineWidth = 0.35;
  for (let i = 1; i < 19; i++) {
    ctx.beginPath();
    ctx.moveTo(kx + ww * i, ky);
    ctx.lineTo(kx + ww * i, ky + kh);
    ctx.stroke();
  }
  // 13 black keys: after F G A, C D, F G A, C D, F G A (white key indices from F3)
  ctx.fillStyle = '#20202a';
  for (const i of [0, 1, 2, 4, 5, 7, 8, 9, 11, 12, 14, 15, 16]) ctx.fillRect(kx + ww * (i + 1) - ww * 0.3, ky, ww * 0.6, kh * 0.6);
  // a faint gold note engraved by the keys, and a shine along the top
  ctx.fillStyle = 'rgba(255, 222, 140, 0.85)';
  ellipse(ctx, 31.5, -6.2, 1.5, 1.1);
  ctx.fill();
  ctx.fillRect(32.6, -10.2, 0.5, 4.2);
  ctx.globalAlpha = 0.45;
  roundRect(ctx, -34, -8, 60, 2.2, 1.1);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

/** The melodica as an item (its chest, the inventory, the HUD): tilted, with its tube. Canvas 80 x 80. */
export function paintMelodica(): HTMLCanvasElement {
  return sprite(80, 80, (ctx) => drawMelodica(ctx, 44, 46, 70, -0.42), FINISH.pickup);
}

/** The melodica held to play: level, a little shorter, no flourish. Canvas 64 x 28. */
export function paintMelodicaHeld(): HTMLCanvasElement {
  return sprite(64, 28, (ctx) => drawMelodica(ctx, 34, 16, 54, 0, true), FINISH.pickup);
}

const NOTE_GLYPH = (ctx: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  // a filled note head on a stem, with a flag
  ellipse(ctx, x, y, s * 0.55, s * 0.4);
  ctx.fill();
  ctx.fillRect(x + s * 0.42, y - s * 1.7, s * 0.16, s * 1.7);
  ctx.beginPath();
  ctx.moveTo(x + s * 0.58, y - s * 1.7);
  ctx.quadraticCurveTo(x + s * 1.2, y - s * 1.2, x + s * 0.9, y - s * 0.7);
  ctx.lineWidth = s * 0.16;
  ctx.stroke();
};

/** A song tablet: an arched stone slab, a staff and its notes carved in, the grooves lit gold. */
export function paintSongTablet(): HTMLCanvasElement {
  const W = 120;
  const H = 150;
  const STONE: Tones = { light: '#dcd6e8', mid: '#a6a0b8', dark: '#6e6a84', ink: '#2e2a40' };
  const PLINTH: Tones = { light: '#aeaabc', mid: '#7d7a8c', dark: '#4e4a60', ink: '#24202e' };
  const MOSS: Tones = { light: '#a8d870', mid: '#6aa84a', dark: '#3a6a34', ink: '#1a3a1e' };
  return sprite(W, H, (ctx) => {
    // the plinth, two stepped blocks
    const plinth = new Path2D();
    plinth.roundRect(14, H - 22, W - 28, 18, 4);
    cel(ctx, plinth, W / 2, H - 13, 30, PLINTH, { shadow: 0.24, light: 0.2, line: 1.1, texture: 0.6, seed: 3 });
    ctx.strokeStyle = PLINTH.dark;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(16, H - 12);
    ctx.lineTo(W - 16, H - 12);
    for (const x of [40, 72, 92]) {
      ctx.moveTo(x, H - 12);
      ctx.lineTo(x + 1, H - 5);
    }
    ctx.stroke();
    // the slab, arched at the top
    const slab = new Path2D();
    slab.moveTo(24, H - 20);
    slab.lineTo(24, 46);
    slab.quadraticCurveTo(24, 10, W / 2, 10);
    slab.quadraticCurveTo(W - 24, 10, W - 24, 46);
    slab.lineTo(W - 24, H - 20);
    slab.closePath();
    cel(ctx, slab, W / 2, 70, 70, STONE, { shadow: 0.2, light: 0.12, line: 1.4, texture: 0.7, seed: 7 });
    ctx.save();
    ctx.clip(slab);
    // a bevelled inner border carved round the face
    ctx.strokeStyle = STONE.dark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(30, H - 24);
    ctx.lineTo(30, 47);
    ctx.quadraticCurveTo(30, 16, W / 2, 16);
    ctx.quadraticCurveTo(W - 30, 16, W - 30, 47);
    ctx.lineTo(W - 30, H - 24);
    ctx.stroke();
    ctx.strokeStyle = STONE.light;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(31, H - 24);
    ctx.lineTo(31, 47);
    ctx.quadraticCurveTo(31, 17.2, W / 2, 17.2);
    ctx.stroke();
    // cracks and weathering
    ctx.strokeStyle = 'rgba(46,42,64,0.6)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(W - 24, 58);
    ctx.lineTo(W - 31, 64);
    ctx.lineTo(W - 29, 72);
    ctx.moveTo(27, 108);
    ctx.lineTo(33, 112);
    ctx.stroke();
    ctx.fillStyle = 'rgba(80,90,70,0.25)';
    ctx.fill(ellipsePath(34, H - 26, 10, 6));
    ctx.fill(ellipsePath(W - 34, 20, 8, 4));
    ctx.restore();
    // moss at its feet: cel clumps with lit tops
    const moss = new Path2D();
    for (let i = 0; i < 9; i++) {
      const x = 26 + i * 8.5;
      const y = H - 21 + (i % 2) * 2;
      moss.moveTo(x + 6, y);
      moss.ellipse(x, y, 6, 4, 0, 0, Math.PI * 2);
    }
    moss.moveTo(W - 20, 40);
    moss.ellipse(W - 25, 40, 5, 3.4, 0.4, 0, Math.PI * 2);
    cel(ctx, moss, W / 2, H - 20, 30, MOSS, { shadow: 0.25, light: 0.2, line: 0.8, texture: 0.6, seed: 2 });
    // the staff and the notes: grooves cut into the stone, glowing from within
    const carve = (draw: () => void, fill: boolean) => {
      // the groove's shadowed upper wall, then the gold light, then its lit lower lip
      ctx.save();
      ctx.translate(0, -0.7);
      ctx.strokeStyle = 'rgba(60,40,30,0.8)';
      ctx.fillStyle = 'rgba(60,40,30,0.8)';
      draw();
      fill ? ctx.fill() : ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.shadowColor = '#ffd77a';
      ctx.shadowBlur = 8;
      ctx.strokeStyle = '#ffe7a8';
      ctx.fillStyle = '#ffe7a8';
      draw();
      fill ? ctx.fill() : ctx.stroke();
      ctx.restore();
    };
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++)
      carve(() => {
        ctx.beginPath();
        ctx.moveTo(32, 62 + i * 9);
        ctx.lineTo(W - 32, 62 + i * 9);
      }, false);
    const ys = [94, 84, 76, 70, 76, 84];
    ys.forEach((y, i) => {
      ctx.save();
      ctx.translate(0, -0.7);
      ctx.fillStyle = 'rgba(60,40,30,0.8)';
      ctx.strokeStyle = 'rgba(60,40,30,0.8)';
      NOTE_GLYPH(ctx, 38 + i * 9.5, y, 5.4);
      ctx.restore();
      ctx.save();
      ctx.shadowColor = '#ffd77a';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffe7a8';
      ctx.strokeStyle = '#ffe7a8';
      NOTE_GLYPH(ctx, 38 + i * 9.5, y, 5.4);
      ctx.restore();
    });
    // a sun-like rune above
    carve(() => {
      ctx.beginPath();
      ctx.arc(W / 2, 36, 7, 0, Math.PI * 2);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.moveTo(W / 2 + Math.cos(a) * 10, 36 + Math.sin(a) * 10);
        ctx.lineTo(W / 2 + Math.cos(a) * 14, 36 + Math.sin(a) * 14);
      }
    }, false);
  }, { ...FINISH.prop, ink: 0.6 });
}

/** A song gate: the stone gate, its face carved top to bottom with notes that glow gold. */
export function paintSongGate(w: number, h: number): HTMLCanvasElement {
  const base = paintStoneGate(w, h);
  const ctx = base.getContext('2d')!;
  // paintWorld canvases may be scaled; draw in the same units by reading the ratio
  const k = base.width / (w + 12);
  ctx.save();
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.shadowColor = '#ffd77a';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffe9b0';
  ctx.strokeStyle = '#ffe9b0';
  const n = Math.max(3, Math.floor((h - 80) / 70));
  for (let i = 0; i < n; i++) {
    const y = h - 50 - i * 70;
    NOTE_GLYPH(ctx, w / 2 + 6 + (i % 2 ? 6 : -6), y, Math.min(9, w * 0.2));
  }
  // a halo of light at its crown
  const g = radial(ctx, w / 2 + 6, 26, 2, 40, [
    [0, 'rgba(255,230,160,0.8)'],
    [1, 'rgba(255,230,160,0)'],
  ]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w + 12, 70);
  ctx.restore();
  return base;
}
