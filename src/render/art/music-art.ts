// Art for the melodica and its songs: the instrument itself (as found in its chest), the song
// tablets that teach a world's song, and the song gates carved with it.
import { OUTLINE, ellipse, fillOutline, linear, paintWorld, radial, roundRect } from '../paint';
import { paintStoneGate } from './features';

/** The melodica: a sky-blue body with its keyboard, and the mouthpiece's tube curling off it. */
export function paintMelodica(): HTMLCanvasElement {
  return paintWorld(80, 80, (ctx) => {
    ctx.save();
    ctx.translate(40, 44);
    ctx.rotate(-0.38);
    // the tube and mouthpiece
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.bezierCurveTo(-40, -20, -30, -34, -12, -30);
    ctx.lineWidth = 6;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = '#e8f4ff';
    ctx.stroke();
    roundRect(ctx, -14, -35, 10, 8, 3);
    fillOutline(ctx, '#f6f6f2', OUTLINE, 1.6);
    // the body
    roundRect(ctx, -30, -12, 62, 26, 9);
    fillOutline(
      ctx,
      linear(ctx, 0, -12, 0, 14, [
        [0, '#7fd3ff'],
        [0.55, '#3a96e0'],
        [1, '#22609e'],
      ]),
      OUTLINE,
      2,
    );
    // the keyboard: white keys, then the black ones over them
    const kx = -24;
    const kw = 50;
    roundRect(ctx, kx, -6, kw, 13, 2);
    fillOutline(ctx, '#fbfbf6', OUTLINE, 1.2);
    ctx.strokeStyle = 'rgba(40,40,60,0.55)';
    ctx.lineWidth = 0.9;
    for (let i = 1; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(kx + (kw / 10) * i, -6);
      ctx.lineTo(kx + (kw / 10) * i, 7);
      ctx.stroke();
    }
    ctx.fillStyle = '#23232e';
    for (const i of [1, 2, 4, 5, 6, 8, 9]) ctx.fillRect(kx + (kw / 10) * i - 1.8, -6, 3.6, 7);
    // a shine along the top
    ctx.globalAlpha = 0.5;
    roundRect(ctx, -24, -10, 40, 3, 1.5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });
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
