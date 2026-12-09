// Bubble Bottom Bay characters: Gummy Crabs, Puffers, Sea Urchins and King Neptune Sponge, plus
// the king's water jets and bubbles. Translucent gummy shapes lit from above by the sea surface.
import { ellipse, fillOutline, gloss, linear, paintWorld, radial, type Ctx } from '../paint';
import { paintFace, type FruitFace } from './fruits';

/** Gummy Crab. Canvas 60 x 40, feet line at y = 38. */
export function paintCrab(face: FruitFace): HTMLCanvasElement {
  return paintWorld(60, 40, (ctx) => {
    ctx.lineCap = 'round';
    // legs: three a side, jointed
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x0 = 30 + side * (8 + i * 5);
        ctx.strokeStyle = '#b0202a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x0, 26);
        ctx.lineTo(x0 + side * 9, 22 - i);
        ctx.lineTo(x0 + side * 13, 38);
        ctx.stroke();
      }
    }
    // claws held up
    for (const side of [-1, 1]) {
      const cx = 30 + side * 24;
      ctx.strokeStyle = '#c8303a';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(30 + side * 14, 22);
      ctx.lineTo(cx, 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, 14);
      ctx.arc(cx, 10, 6.5, Math.PI * 0.5 + side * 0.4, Math.PI * 0.5 + side * 0.4 + Math.PI * 1.55 * side, side < 0);
      ctx.closePath();
      fillOutline(ctx, radial(ctx, cx - 2, 7, 1, 8, [[0, '#ff9a8a'], [0.6, '#ea3a3a'], [1, '#8a1020']]), undefined, 1.3);
    }
    // gummy shell: translucent red with a glowing core
    ctx.beginPath();
    ctx.ellipse(30, 26, 17, 12, 0, Math.PI, 0);
    ctx.quadraticCurveTo(47, 34, 30, 34);
    ctx.quadraticCurveTo(13, 34, 13, 26);
    ctx.closePath();
    fillOutline(ctx, radial(ctx, 26, 18, 2, 20, [[0, '#ffb0a0'], [0.5, '#f04848'], [1, '#9a1424']]), undefined, 1.5);
    gloss(ctx, 22, 18, 6, 3, -0.3, 0.8);
    // eyes on stalks
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#b0202a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(30 + side * 5, 16);
      ctx.lineTo(30 + side * 6, 8);
      ctx.stroke();
    }
    paintFace(ctx, { cx: 30, cy: 22, scale: 0.72, face, look: 0.6, mouth: 'grr' });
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
    fillOutline(ctx, linear(ctx, cx - rx - 12, 0, cx - rx, 0, [[0, '#ffe08a'], [1, '#f0a030']]), undefined, 1.2);
    if (puffed) spikes(ctx, cx, cy, rx, 8, 18, '#fff0c0', 2.6);
    ellipse(ctx, cx, cy, rx, ry);
    fillOutline(ctx, radial(ctx, cx - 6, cy - 8, 2, rx * 1.3, [[0, '#fff8d0'], [0.45, '#ffd05a'], [1, '#c87a18']]), undefined, 1.6);
    // pale belly and spots
    ctx.save();
    ellipse(ctx, cx, cy, rx, ry);
    ctx.clip();
    ellipse(ctx, cx + 2, cy + ry * 0.7, rx * 0.9, ry * 0.55);
    ctx.fillStyle = 'rgba(255,250,230,0.8)';
    ctx.fill();
    ctx.fillStyle = 'rgba(160,90,20,0.45)';
    for (const [sx, sy] of [[-10, -8], [-2, -12], [8, -9], [-12, 2]]) {
      ellipse(ctx, cx + sx, cy + sy * (ry / 15), 2.2, 2);
      ctx.fill();
    }
    ctx.restore();
    // a side fin
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy + 3, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(240,150,40,0.85)';
    ctx.fill();
    gloss(ctx, cx - 7, cy - ry * 0.6, 6, 3, -0.3, 0.85);
    paintFace(ctx, { cx: cx + 7, cy: cy - 1, scale: 0.78, face: puffed && face === 'angry' ? 'shout' : face, look: 0.9, mouth: puffed ? 'grr' : 'flat' });
  });
}

/** Sea Urchin. Canvas 60 x 52, base at y = 50. */
export function paintUrchin(face: FruitFace): HTMLCanvasElement {
  return paintWorld(60, 52, (ctx) => {
    const cx = 30;
    const cy = 32;
    spikes(ctx, cx, cy, 16, 13, 22, '#2a1448', 3.2);
    spikes(ctx, cx, cy, 16, 11, 22, '#8a5ad8', 1.6);
    ellipse(ctx, cx, cy, 17, 15);
    fillOutline(ctx, radial(ctx, cx - 5, cy - 6, 1, 20, [[0, '#d8b0ff'], [0.5, '#7a3ac8'], [1, '#2a0e58']]), undefined, 1.4);
    // glowing tips
    ctx.fillStyle = '#e8c8ff';
    for (let i = 0; i < 22; i += 2) {
      const a = (i / 22) * Math.PI * 2 + 0.2;
      ellipse(ctx, cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 1.6, 1.6);
      ctx.fill();
    }
    gloss(ctx, cx - 6, cy - 7, 5, 2.5, -0.3, 0.7);
    paintFace(ctx, { cx, cy: cy + 1, scale: 0.7, face, look: 0.5, mouth: 'flat' });
  });
}

/** King Neptune Sponge. Canvas 172 x 180, feet at y = 176: a sea-sponge king with a coral crown,
 *  a kelp beard and a trident. */
export function paintSpongeBoss(face: FruitFace): HTMLCanvasElement {
  return paintWorld(172, 180, (ctx) => {
    ellipse(ctx, 86, 174, 62, 8);
    ctx.fillStyle = 'rgba(0,20,40,0.25)';
    ctx.fill();
    // trident behind
    ctx.save();
    ctx.translate(146, 150);
    ctx.rotate(0.03);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#a8701a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, -120);
    ctx.stroke();
    ctx.strokeStyle = '#ffd860';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-16, -138);
    ctx.lineTo(-16, -118);
    ctx.quadraticCurveTo(0, -108, 16, -118);
    ctx.lineTo(16, -138);
    ctx.moveTo(0, -146);
    ctx.lineTo(0, -114);
    ctx.stroke();
    ctx.restore();
    // stubby yellow legs in brown shoes, as on the bosses sheet
    for (const lx of [64, 108]) {
      ctx.beginPath();
      ctx.roundRect(lx - 8, 140, 16, 26, 4);
      fillOutline(ctx, linear(ctx, lx - 8, 0, lx + 8, 0, [[0, '#fff28a'], [1, '#c8961e']]), undefined, 2);
      ctx.beginPath();
      ctx.moveTo(lx - 20, 176);
      ctx.quadraticCurveTo(lx - 20, 162, lx - 4, 162);
      ctx.lineTo(lx + 10, 162);
      ctx.quadraticCurveTo(lx + 12, 170, lx + 10, 176);
      ctx.closePath();
      fillOutline(ctx, linear(ctx, 0, 162, 0, 176, [[0, '#8a5a32'], [1, '#3a2414']]), undefined, 2);
    }
    // the sponge body: a rounded block with pores
    ctx.beginPath();
    ctx.roundRect(22, 44, 128, 104, 24);
    fillOutline(ctx, linear(ctx, 0, 44, 0, 148, [[0, '#fff28a'], [0.45, '#f0c840'], [1, '#a87a18']]), undefined, 2.6);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(22, 44, 128, 104, 24);
    ctx.clip();
    const pores: [number, number, number][] = [[40, 62, 7], [128, 70, 6], [36, 128, 8], [134, 122, 7], [62, 138, 5], [112, 138, 6], [130, 98, 4], [42, 98, 5]];
    for (const [x, y, r] of pores) {
      ellipse(ctx, x, y, r, r * 0.85);
      ctx.fillStyle = radial(ctx, x + r * 0.3, y + r * 0.3, 0, r, [[0, '#7a5010'], [1, '#c89a2a']]);
      ctx.fill();
    }
    // light from the surface across the top, shadow at the base
    ctx.fillStyle = linear(ctx, 0, 44, 0, 148, [[0, 'rgba(255,255,255,0.25)'], [0.3, 'rgba(255,255,255,0)'], [1, 'rgba(0,40,80,0.35)']]);
    ctx.fillRect(22, 44, 128, 104);
    ctx.restore();
    gloss(ctx, 46, 60, 14, 5, -0.2, 0.6);
    paintFace(ctx, { cx: 86, cy: 92, scale: 2.3, face, look: 0.3, mouth: 'grr' });
    // a crown of branching orange coral with a pearl at its heart, as on the bosses sheet
    ctx.lineCap = 'round';
    const branch = (x: number, y: number, a: number, len: number, wd: number, depth: number) => {
      const x1 = x + Math.sin(a) * len;
      const y1 = y - Math.cos(a) * len;
      for (const [col, extra] of [
        ['#5a1a10', 2.4],
        ['#f06a3a', 0],
      ] as [string, number][]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd + extra;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      if (depth > 0) {
        branch(x1, y1, a - 0.45, len * 0.7, wd * 0.75, depth - 1);
        branch(x1, y1, a + 0.45, len * 0.7, wd * 0.75, depth - 1);
      }
    };
    for (const [x, a] of [
      [56, -0.35],
      [72, -0.12],
      [100, 0.12],
      [116, 0.35],
    ] as [number, number][])
      branch(x, 50, a, 16, 6, 2);
    // the pearl in its shell
    ellipse(ctx, 86, 40, 12, 9);
    fillOutline(ctx, linear(ctx, 0, 31, 0, 49, [[0, '#ffc8a8'], [1, '#d0704a']]), undefined, 1.8);
    ellipse(ctx, 86, 36, 7, 7);
    fillOutline(ctx, radial(ctx, 84, 34, 0, 8, [[0, '#ffffff'], [0.5, '#f4eefa'], [1, '#b8a8c8']]), undefined, 1.2);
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
