// Art for the melodica and its songs: the instrument itself (as found in its chest), the song
// tablets that teach a world's song, and the song gates carved with it.
import { OUTLINE, ellipse, fillOutline, linear, paintWorld, radial, roundRect } from '../paint';
import { paintStoneGate } from './features';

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
  return paintWorld(80, 80, (ctx) => drawMelodica(ctx, 44, 46, 70, -0.42));
}

/** The melodica held to play: level, a little shorter, no flourish. Canvas 64 x 28. */
export function paintMelodicaHeld(): HTMLCanvasElement {
  return paintWorld(64, 28, (ctx) => drawMelodica(ctx, 34, 16, 54, 0, true));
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
  return paintWorld(W, H, (ctx) => {
    // the plinth
    roundRect(ctx, 14, H - 22, W - 28, 18, 4);
    fillOutline(ctx, '#7d7a8c', OUTLINE, 1.6);
    // the slab, arched at the top
    ctx.beginPath();
    ctx.moveTo(24, H - 20);
    ctx.lineTo(24, 46);
    ctx.quadraticCurveTo(24, 10, W / 2, 10);
    ctx.quadraticCurveTo(W - 24, 10, W - 24, 46);
    ctx.lineTo(W - 24, H - 20);
    ctx.closePath();
    fillOutline(
      ctx,
      linear(ctx, 0, 10, 0, H - 20, [
        [0, '#c9c4d6'],
        [0.5, '#a29db4'],
        [1, '#77738a'],
      ]),
      OUTLINE,
      2,
    );
    // moss at its feet
    ctx.fillStyle = '#6aa84a';
    for (let i = 0; i < 9; i++) ellipse(ctx, 26 + i * 8.5, H - 21 + (i % 2) * 2, 6, 4);
    ctx.fill();
    // the staff and the notes, carved and glowing
    ctx.save();
    ctx.shadowColor = '#ffd77a';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#ffe7a8';
    ctx.fillStyle = '#ffe7a8';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(32, 62 + i * 9);
      ctx.lineTo(W - 32, 62 + i * 9);
      ctx.stroke();
    }
    const ys = [94, 84, 76, 70, 76, 84];
    ys.forEach((y, i) => NOTE_GLYPH(ctx, 38 + i * 9.5, y, 5.4));
    // a sun-like rune above
    ctx.beginPath();
    ctx.arc(W / 2, 36, 7, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * 10, 36 + Math.sin(a) * 10);
      ctx.lineTo(W / 2 + Math.cos(a) * 14, 36 + Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.restore();
  });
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
