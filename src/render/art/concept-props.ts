// Props painted after the concept sheet: a mossy stone lantern for checkpoints, a long hexagonal
// gem, a Heart Container in a gold filigree frame, carved rune pedestals for seals, a carved stone
// gate and a lily that blooms in colour once it is woken. Soft painted shading lit from the upper
// left, thin warm-dark line work.
import { type Ctx } from '../paint';
import { FINISH, sprite } from './finish';

const LINE = 'rgba(40,30,30,0.85)';

function stroke(ctx: Ctx, p: Path2D, w = 1.2, c = LINE): void {
  ctx.lineWidth = w;
  ctx.strokeStyle = c;
  ctx.lineJoin = 'round';
  ctx.stroke(p);
}

/** Fill a shape with a lit tone on its upper left and a shaded tone on its lower right. */
function shaded(ctx: Ctx, p: Path2D, x0: number, y0: number, x1: number, y1: number, lit: string, base: string, dark: string): void {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, lit);
  g.addColorStop(0.45, base);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fill(p);
}

function moss(ctx: Ctx, x: number, y: number, w: number, seed: number): void {
  let s = seed;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#a8c050' : i % 3 === 1 ? '#6e9434' : '#4a6e2a';
    ctx.beginPath();
    ctx.ellipse(x + r() * w, y + r() * 2, 1 + r() * 1.8, 0.8 + r() * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** One of five carved glyphs (wave, eye, sprout, steps, spiral), its top at y and size h. Adds to the current path. */
function glyph(ctx: Ctx, x: number, y: number, h: number, kind: number): void {
  const k = h / 2;
  switch (kind % 5) {
    case 0:
      ctx.moveTo(x - k, y + k);
      ctx.quadraticCurveTo(x - k * 0.5, y, x, y + k);
      ctx.quadraticCurveTo(x + k * 0.5, y + h, x + k, y + k);
      break;
    case 1:
      ctx.moveTo(x - k, y + k);
      ctx.quadraticCurveTo(x, y - k * 0.2, x + k, y + k);
      ctx.quadraticCurveTo(x, y + h + k * 0.2, x - k, y + k);
      ctx.moveTo(x + k * 0.3, y + k);
      ctx.arc(x, y + k, k * 0.3, 0, Math.PI * 2);
      break;
    case 2:
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + k * 0.6);
      ctx.moveTo(x, y + k);
      ctx.quadraticCurveTo(x - k, y + k * 0.6, x - k, y);
      ctx.moveTo(x, y + k * 1.2);
      ctx.quadraticCurveTo(x + k, y + k, x + k, y + k * 0.2);
      break;
    case 3:
      ctx.moveTo(x - k, y + h);
      ctx.lineTo(x - k, y + k * 1.3);
      ctx.lineTo(x, y + k * 1.3);
      ctx.lineTo(x, y + k * 0.6);
      ctx.lineTo(x + k, y + k * 0.6);
      ctx.lineTo(x + k, y);
      break;
    default:
      ctx.moveTo(x + k * 0.2, y + k);
      for (let a = 0; a < Math.PI * 3.2; a += 0.3) {
        const r = (a / (Math.PI * 3.2)) * k;
        ctx.lineTo(x + Math.cos(a) * r, y + k + Math.sin(a) * r);
      }
  }
}

const STONE = { lit: '#cfc8b8', base: '#9a9282', dark: '#5e584e' };

/**
 * Checkpoint lantern, 48 x 96 world units, its foot centred at the bottom: a stone lantern on a
 * plinth, a pillar, a firebox with open windows, a roof with upturned eaves and a ring on top.
 * Lit, a candle burns inside and the windows glow. The flame is 50 units above the foot.
 */
export function paintStoneLantern(lit: boolean): HTMLCanvasElement {
  return sprite(48, 96, (ctx) => {
    const cx = 24;
    // plinth
    const plinth = new Path2D();
    plinth.roundRect(cx - 15, 84, 30, 11, 2);
    shaded(ctx, plinth, cx - 15, 84, cx + 15, 95, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, plinth);
    const step = new Path2D();
    step.roundRect(cx - 11, 77, 22, 8, 1.5);
    shaded(ctx, step, cx - 11, 77, cx + 11, 85, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, step);
    // pillar
    const pillar = new Path2D();
    pillar.moveTo(cx - 6, 77);
    pillar.lineTo(cx - 5, 58);
    pillar.lineTo(cx + 5, 58);
    pillar.lineTo(cx + 6, 77);
    pillar.closePath();
    shaded(ctx, pillar, cx - 6, 60, cx + 6, 76, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, pillar);
    // firebox base slab
    const slab = new Path2D();
    slab.roundRect(cx - 14, 54, 28, 6, 1.5);
    shaded(ctx, slab, cx - 14, 54, cx + 14, 60, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, slab);
    // firebox
    const box = new Path2D();
    box.rect(cx - 11, 34, 22, 20);
    shaded(ctx, box, cx - 11, 34, cx + 11, 54, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, box);
    // the window: dark, or glowing with a candle
    const win = new Path2D();
    win.moveTo(cx - 6, 52);
    win.lineTo(cx - 6, 41);
    win.quadraticCurveTo(cx, 35.5, cx + 6, 41);
    win.lineTo(cx + 6, 52);
    win.closePath();
    if (lit) {
      const g = ctx.createRadialGradient(cx, 46, 1, cx, 46, 9);
      g.addColorStop(0, '#fff6c0');
      g.addColorStop(0.5, '#ffc048');
      g.addColorStop(1, '#c86a18');
      ctx.fillStyle = g;
    } else ctx.fillStyle = '#2a2622';
    ctx.fill(win);
    stroke(ctx, win, 1);
    // window bars
    ctx.strokeStyle = lit ? 'rgba(90,50,20,0.8)' : 'rgba(70,64,58,0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, 38);
    ctx.lineTo(cx, 52);
    ctx.stroke();
    // the candle
    ctx.fillStyle = lit ? '#fff4dc' : '#d8d0c0';
    ctx.fillRect(cx - 2, 47, 4, 5);
    if (lit) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, 44.5, 1.6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#3a3a3a';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx, 47);
      ctx.quadraticCurveTo(cx + 1.5, 44, cx - 0.5, 42);
      ctx.stroke();
    }
    // roof with upturned eaves
    const roof = new Path2D();
    roof.moveTo(cx - 19, 33);
    roof.quadraticCurveTo(cx - 14, 31, cx - 10, 24);
    roof.lineTo(cx + 10, 24);
    roof.quadraticCurveTo(cx + 14, 31, cx + 19, 33);
    roof.quadraticCurveTo(cx, 35.5, cx - 19, 33);
    roof.closePath();
    shaded(ctx, roof, cx - 19, 24, cx + 19, 35, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, roof);
    const cap = new Path2D();
    cap.moveTo(cx - 10, 24);
    cap.quadraticCurveTo(cx, 15, cx + 10, 24);
    cap.closePath();
    shaded(ctx, cap, cx - 10, 15, cx + 10, 24, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, cap);
    // the ring on top
    ctx.lineWidth = 3;
    ctx.strokeStyle = STONE.dark;
    ctx.beginPath();
    ctx.ellipse(cx, 11, 4.2, 4.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = STONE.lit;
    ctx.beginPath();
    ctx.ellipse(cx, 11, 4.2, 4.6, 0, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();
    // moss on the ledges
    moss(ctx, cx - 17, 30, 16, 3);
    moss(ctx, cx - 13, 53, 10, 7);
    moss(ctx, cx - 14, 83, 12, 11);
    moss(ctx, cx + 4, 92, 10, 13);
    // light spilling onto the stone
    if (lit) {
      const g = ctx.createRadialGradient(cx, 46, 2, cx, 46, 26);
      g.addColorStop(0, 'rgba(255,210,120,0.45)');
      g.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.fillStyle = g;
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillRect(0, 20, 48, 60);
      ctx.globalCompositeOperation = 'source-over';
    }
  }, FINISH.prop);
}

/** A gem, 28 x 28: a brilliant-cut green crystal, a faceted crown above a long pointed pavilion. */
export function paintHexGem(): HTMLCanvasElement {
  return sprite(28, 28, (ctx) => {
    const cx = 14;
    const pts: Record<string, [number, number]> = {
      tl: [cx - 5, 3], tr: [cx + 5, 3], l: [cx - 11, 9.5], r: [cx + 11, 9.5], b: [cx, 26.5],
      cl: [cx - 4.4, 9.5], cr: [cx + 4.4, 9.5],
    };
    const poly = (keys: string[], fill: string) => {
      const p = new Path2D();
      p.moveTo(...pts[keys[0]]);
      for (const k of keys.slice(1)) p.lineTo(...pts[k]);
      p.closePath();
      ctx.fillStyle = fill;
      ctx.fill(p);
      return p;
    };
    // crown facets (lit from the upper left), then the pavilion
    poly(['tl', 'tr', 'cr', 'cl'], '#c8ffd8');
    poly(['tl', 'cl', 'l'], '#a6f6c0');
    poly(['tr', 'r', 'cr'], '#4ed08a');
    poly(['l', 'cl', 'b'], '#7ae8a4');
    poly(['cl', 'cr', 'b'], '#3ec07a');
    poly(['cr', 'r', 'b'], '#18884a');
    const outer = new Path2D();
    outer.moveTo(...pts.tl);
    for (const k of ['tr', 'r', 'b', 'l']) outer.lineTo(...pts[k]);
    outer.closePath();
    // facet edges
    ctx.strokeStyle = 'rgba(230,255,240,0.55)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(...pts.l);
    ctx.lineTo(...pts.r);
    ctx.moveTo(...pts.cl);
    ctx.lineTo(...pts.b);
    ctx.lineTo(...pts.cr);
    ctx.stroke();
    // a sparkle on the crown
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.ellipse(cx - 3.4, 5.6, 2, 1, -0.3, 0, Math.PI * 2);
    ctx.fill();
    stroke(ctx, outer, 1.3, '#0e4a2a');
  }, FINISH.pickup);
}

/** Heart Container, 84 x 79: a red heart set in an ornate gold filigree frame. */
export function paintFiligreeHeart(): HTMLCanvasElement {
  return sprite(84, 79, (ctx) => {
    const heart = (cx: number, cy: number, s: number) => {
      const p = new Path2D();
      p.moveTo(cx, cy + 30 * s);
      p.bezierCurveTo(cx - 6 * s, cy + 22 * s, cx - 36 * s, cy + 4 * s, cx - 34 * s, cy - 14 * s);
      p.bezierCurveTo(cx - 32 * s, cy - 32 * s, cx - 8 * s, cy - 34 * s, cx, cy - 18 * s);
      p.bezierCurveTo(cx + 8 * s, cy - 34 * s, cx + 32 * s, cy - 32 * s, cx + 34 * s, cy - 14 * s);
      p.bezierCurveTo(cx + 36 * s, cy + 4 * s, cx + 6 * s, cy + 22 * s, cx, cy + 30 * s);
      p.closePath();
      return p;
    };
    const cx = 42;
    const cy = 40;
    // the gold frame
    const frame = heart(cx, cy, 1.12);
    shaded(ctx, frame, 8, 4, 76, 76, '#fff0a0', '#e0a830', '#8a5a14');
    stroke(ctx, frame, 1.6, '#5a3410');
    // the red heart inside
    const inner = heart(cx, cy + 1, 0.82);
    shaded(ctx, inner, 16, 10, 68, 70, '#ff8a8a', '#e02a3a', '#8a0a22');
    stroke(ctx, inner, 1.2, '#5a0a18');
    // filigree: scrolls in the gold around the heart
    ctx.strokeStyle = '#8a5a14';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 4, cy - 14);
      ctx.bezierCurveTo(cx + side * 14, cy - 28, cx + side * 30, cy - 26, cx + side * 30, cy - 12);
      ctx.bezierCurveTo(cx + side * 30, cy - 4, cx + side * 22, cy - 4, cx + side * 22, cy - 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + side * 30, cy + 2);
      ctx.bezierCurveTo(cx + side * 24, cy + 14, cx + side * 12, cy + 22, cx + side * 4, cy + 28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + side * 24, cy + 6, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    // a small bright heart at the centre, and gloss
    const core = heart(cx, cy + 2, 0.34);
    shaded(ctx, core, cx - 12, cy - 10, cx + 12, cy + 14, '#ffd0c8', '#ff6a6a', '#c81a2a');
    stroke(ctx, core, 1, '#7a0a1a');
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(cx - 16, cy - 16, 5, 2.6, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,230,0.9)';
    ctx.beginPath();
    ctx.ellipse(cx - 26, cy - 22, 3, 1.6, -0.7, 0, Math.PI * 2);
    ctx.fill();
  }, FINISH.pickup);
}

/**
 * A seal stone, 76 x 30 with the ground at y = 26: a low carved dais set in the turf, runes cut into
 * its front face. Pressed, it sinks and the runes glow teal.
 */
export function paintRuneSeal(on: boolean): HTMLCanvasElement {
  return sprite(76, 30, (ctx) => {
    const top = on ? 20 : 13;
    const face = new Path2D();
    face.moveTo(10, 27);
    face.lineTo(12, top + 4);
    face.lineTo(64, top + 4);
    face.lineTo(66, 27);
    face.closePath();
    shaded(ctx, face, 10, top, 66, 27, STONE.base, STONE.base, STONE.dark);
    stroke(ctx, face, 1.1);
    const lid = new Path2D();
    lid.moveTo(8, top + 4);
    lid.quadraticCurveTo(10, top - 1, 16, top - 1);
    lid.lineTo(60, top - 1);
    lid.quadraticCurveTo(66, top - 1, 68, top + 4);
    lid.closePath();
    shaded(ctx, lid, 8, top - 1, 68, top + 4, '#e2dccc', STONE.lit, STONE.base);
    stroke(ctx, lid, 1.1);
    // runes along the face
    ctx.strokeStyle = on ? '#8afcec' : '#4a453e';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (on) {
      // sunk into the turf: only a glowing seam of the runes still shows
      ctx.moveTo(16, top + 5.6);
      ctx.lineTo(60, top + 5.6);
    } else for (let i = 0; i < 4; i++) glyph(ctx, 20 + i * 12, top + 5.6, 25.4 - top - 5.6, i);
    ctx.stroke();
    // the seed rune on top
    ctx.beginPath();
    ctx.ellipse(38, top + 1.6, 6, 1.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (on) {
      ctx.fillStyle = 'rgba(160,255,236,0.35)';
      ctx.beginPath();
      ctx.ellipse(38, top + 2, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    moss(ctx, 8, top + 2, 10, 5);
    moss(ctx, 56, 24, 12, 9);
  }, FINISH.prop);
}

/** The carved stone gate: banded iron-grey double doors with ring handles between two carved stone posts, moss on the lintel. */
export function paintCarvedGate(w: number, h: number): HTMLCanvasElement {
  const W = w + 12;
  const H = h + 12;
  return sprite(W, H, (ctx) => {
    const cx = W / 2;
    // two posts of stacked blocks
    const postW = Math.max(8, w * 0.22);
    const blocks = Math.max(3, Math.round(h / 34));
    for (const side of [-1, 1]) {
      const px = side < 0 ? 2 : W - 2 - postW;
      for (let i = 0; i < blocks; i++) {
        const by = 2 + (i * (H - 4)) / blocks;
        const bh = (H - 4) / blocks - 1;
        const b = new Path2D();
        b.roundRect(px, by, postW, bh, 2);
        shaded(ctx, b, px, by, px + postW, by + bh, STONE.lit, STONE.base, STONE.dark);
        stroke(ctx, b, 1);
        if (i % 2 === 1 && postW >= 9) {
          // a carved square spiral
          const m = Math.min(postW, bh) * 0.32;
          const qx = px + postW / 2;
          const qy = by + bh / 2;
          ctx.strokeStyle = 'rgba(60,55,48,0.8)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(qx - m, qy + m);
          ctx.lineTo(qx - m, qy - m);
          ctx.lineTo(qx + m, qy - m);
          ctx.lineTo(qx + m, qy + m * 0.4);
          ctx.lineTo(qx - m * 0.4, qy + m * 0.4);
          ctx.lineTo(qx - m * 0.4, qy - m * 0.3);
          ctx.lineTo(qx + m * 0.3, qy - m * 0.3);
          ctx.stroke();
        }
      }
    }
    // dark iron-grey double doors between them, banded, with a ring on each leaf
    const dx0 = 2 + postW;
    const dx1 = W - 2 - postW;
    const door = new Path2D();
    door.rect(dx0, 8, dx1 - dx0, H - 10);
    shaded(ctx, door, dx0, 8, dx1, H, '#7a8690', '#56606a', '#343a42');
    // plank grain
    ctx.save();
    ctx.clip(door);
    ctx.strokeStyle = 'rgba(20,24,30,0.35)';
    ctx.lineWidth = 0.8;
    for (let x = dx0 + 5; x < dx1; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    // iron bands across, with rivets
    for (let y = 26; y < H - 8; y += 56) {
      ctx.fillStyle = '#2c3036';
      ctx.fillRect(dx0, y, dx1 - dx0, 4);
      ctx.fillStyle = 'rgba(200,210,220,0.35)';
      ctx.fillRect(dx0, y, dx1 - dx0, 1);
      ctx.fillStyle = '#a8b0b8';
      for (let x = dx0 + 3; x < dx1 - 1; x += 7) {
        ctx.beginPath();
        ctx.arc(x, y + 2, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    stroke(ctx, door, 1.2);
    // the seam down the middle
    ctx.strokeStyle = 'rgba(15,18,22,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, 8);
    ctx.lineTo(cx, H - 2);
    ctx.stroke();
    // ring handles at chest height
    const ry = Math.min(H - 20, H * 0.55);
    for (const side of [-1, 1]) {
      const rx = cx + side * Math.max(3.5, (dx1 - dx0) * 0.2);
      ctx.fillStyle = '#2a2e34';
      ctx.beginPath();
      ctx.arc(rx, ry - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e2228';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rx, ry + 1, 3.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(210,220,230,0.5)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(rx, ry + 1, 3.4, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
    }
    // the lintel and its moss
    const lintel = new Path2D();
    lintel.roundRect(0, 0, W, 9, 2);
    shaded(ctx, lintel, 0, 0, W, 9, STONE.lit, STONE.base, STONE.dark);
    stroke(ctx, lintel, 1.2);
    moss(ctx, 2, -1, W - 6, 17);
    moss(ctx, 4, 2, W * 0.5, 19);
  }, { ...FINISH.prop, ink: 0 }, 4);
}

/** The dormant flower: a lily on a tall stem, its petals shading from pink through violet to gold. */
export function paintLily(): HTMLCanvasElement {
  // canvas 170 x 120, the base of the stem at (85, 116)
  return sprite(170, 120, (ctx) => {
    const cx = 85;
    // leaves at the foot
    for (const side of [-1, 1]) {
      const l = new Path2D();
      l.moveTo(cx, 114);
      l.quadraticCurveTo(cx + side * 30, 96, cx + side * 52, 104);
      l.quadraticCurveTo(cx + side * 30, 114, cx, 116);
      l.closePath();
      shaded(ctx, l, cx, 96, cx + side * 52, 116, '#8ac858', '#4e8a34', '#2a5420');
      stroke(ctx, l, 1);
    }
    // stem
    ctx.strokeStyle = '#3e7a2c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, 116);
    ctx.quadraticCurveTo(cx - 4, 80, cx, 52);
    ctx.stroke();
    ctx.strokeStyle = '#7ab850';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 1.5, 112);
    ctx.quadraticCurveTo(cx - 5, 80, cx - 1.5, 54);
    ctx.stroke();
    // petals: six, curling outward, in an iridescent gradient
    const petal = (a: number, len: number, wid: number, back: boolean) => {
      ctx.save();
      ctx.translate(cx, 50);
      ctx.rotate(a);
      const p = new Path2D();
      p.moveTo(0, 0);
      p.bezierCurveTo(wid, -len * 0.3, wid * 0.8, -len * 0.85, len * 0.1, -len);
      p.bezierCurveTo(-wid * 0.5, -len * 0.8, -wid, -len * 0.3, 0, 0);
      p.closePath();
      const g = ctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, back ? '#ffb070' : '#ffd060');
      g.addColorStop(0.45, back ? '#d070d0' : '#ff80c0');
      g.addColorStop(1, back ? '#8a70f0' : '#b8a0ff');
      ctx.fillStyle = g;
      ctx.fill(p);
      stroke(ctx, p, 1, 'rgba(70,30,70,0.7)');
      // a vein
      ctx.strokeStyle = 'rgba(255,240,255,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(wid * 0.2, -len * 0.5, len * 0.05, -len * 0.9);
      ctx.stroke();
      ctx.restore();
    };
    for (const [a, len] of [[-1.25, 40], [1.25, 40], [-0.4, 46], [0.45, 44]] as [number, number][]) petal(a, len, 14, true);
    for (const [a, len] of [[-0.85, 44], [0.85, 44], [0, 48]] as [number, number][]) petal(a, len, 13, false);
    // the glowing heart of the flower with stamens
    const g = ctx.createRadialGradient(cx, 44, 1, cx, 44, 14);
    g.addColorStop(0, 'rgba(255,255,220,1)');
    g.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, 44, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8c040';
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, 48);
      ctx.quadraticCurveTo(cx + i * 4, 36, cx + i * 6, 30);
      ctx.stroke();
      ctx.fillStyle = '#ffe890';
      ctx.beginPath();
      ctx.arc(cx + i * 6, 30, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }, FINISH.decor, 4);
}

const WOOD = { lit: '#c8965c', base: '#94663a', dark: '#5a3a20', line: 'rgba(48,28,14,0.9)' };

/**
 * A wooden plank platform like the ones bolted to the old oaks: a deck of weathered planks with
 * nail heads, a beam beneath, and two diagonal braces meeting in a lashed post. Canvas (w + 12) x
 * 72 with the walking surface at y = 8.
 */
export function paintPlankPlatform(w: number, seed: number): HTMLCanvasElement {
  let sd = seed * 7 + 3;
  const r = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
  return sprite(w + 12, 72, (ctx) => {
    const x0 = 6;
    const x1 = 6 + w;
    const cx = (x0 + x1) / 2;
    // braces and post, behind the deck
    const post = new Path2D();
    post.roundRect(cx - 3.5, 14, 7, 50, 2);
    shaded(ctx, post, cx - 3.5, 14, cx + 3.5, 64, WOOD.lit, WOOD.base, WOOD.dark);
    stroke(ctx, post, 1, WOOD.line);
    for (const side of [-1, 1]) {
      const ex = side < 0 ? x0 + Math.min(18, w * 0.15) : x1 - Math.min(18, w * 0.15);
      const b = new Path2D();
      b.moveTo(ex - 3, 16);
      b.lineTo(ex + 3, 16);
      b.lineTo(cx + side * -1 + 3, 54);
      b.lineTo(cx + side * -1 - 3, 54);
      b.closePath();
      shaded(ctx, b, Math.min(ex, cx), 16, Math.max(ex, cx), 54, WOOD.lit, WOOD.base, WOOD.dark);
      stroke(ctx, b, 1, WOOD.line);
    }
    // rope lashing where the braces meet the post
    ctx.strokeStyle = '#d8c08a';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 5, 47 + i * 2.4);
      ctx.lineTo(cx + 5, 49 + i * 2.4);
      ctx.stroke();
    }
    // the beam under the deck
    const beam = new Path2D();
    beam.roundRect(x0 + 4, 15, w - 8, 6, 2);
    shaded(ctx, beam, x0, 15, x1, 21, WOOD.base, WOOD.base, WOOD.dark);
    stroke(ctx, beam, 1, WOOD.line);
    // the deck: planks running across, each a little different
    const n = Math.max(3, Math.round(w / 26));
    const pw = w / n;
    for (let i = 0; i < n; i++) {
      const px = x0 + i * pw;
      const dy = (r() - 0.5) * 1.2;
      const p = new Path2D();
      p.roundRect(px + 0.4, 6 + dy, pw - 0.8, 10, 1.6);
      const t = 0.85 + r() * 0.3;
      const tone = (c: string) => {
        const v = parseInt(c.slice(1), 16);
        const ch = (s: number) => Math.min(255, Math.round(((v >> s) & 255) * t));
        return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
      };
      shaded(ctx, p, px, 6, px + pw, 16, tone(WOOD.lit), tone(WOOD.base), tone(WOOD.dark));
      // grain
      ctx.strokeStyle = 'rgba(70,40,20,0.35)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(px + 3, 10 + dy + r() * 2);
      ctx.lineTo(px + pw - 3, 10 + dy + r() * 2);
      ctx.stroke();
      // a lit top edge
      ctx.fillStyle = 'rgba(255,230,180,0.45)';
      ctx.fillRect(px + 1.5, 6.6 + dy, pw - 3, 1.2);
      stroke(ctx, p, 1, WOOD.line);
      // nail heads
      ctx.fillStyle = '#3a3836';
      for (const nx of [px + 3.5, px + pw - 3.5]) {
        ctx.beginPath();
        ctx.arc(nx, 12.5 + dy, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // a little moss on the deck and a vine trailing from the beam
    moss(ctx, x0 + r() * (w - 20), 5, 14, seed + 1);
    ctx.strokeStyle = '#4e7a2c';
    ctx.lineWidth = 1.4;
    const vx = x0 + w * (0.2 + r() * 0.6);
    ctx.beginPath();
    ctx.moveTo(vx, 18);
    ctx.quadraticCurveTo(vx + 5, 30, vx - 1, 40 + r() * 12);
    ctx.stroke();
    ctx.fillStyle = '#6a9a3a';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(vx + (k % 2 ? 3 : -2), 23 + k * 6, 2.2, 1.2, k % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, FINISH.prop, 4);
}

/** The same lily asleep: its stem bowed, its head hanging closed, petals grey and curled, leaves limp. */
export function paintWiltedLily(): HTMLCanvasElement {
  return sprite(170, 120, (ctx) => {
    const cx = 85;
    for (const side of [-1, 1]) {
      const l = new Path2D();
      l.moveTo(cx, 114);
      l.quadraticCurveTo(cx + side * 26, 104, cx + side * 40, 116);
      l.quadraticCurveTo(cx + side * 22, 116, cx, 116);
      l.closePath();
      shaded(ctx, l, cx, 104, cx + side * 40, 116, '#9a9a6a', '#6a6a44', '#3e3e2a');
      stroke(ctx, l, 1);
    }
    // the stem bowing over
    ctx.strokeStyle = '#5e6a3a';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, 116);
    ctx.bezierCurveTo(cx - 2, 84, cx + 8, 62, cx + 24, 66);
    ctx.stroke();
    // the closed head hanging down: a few curled grey petals
    ctx.save();
    ctx.translate(cx + 25, 67);
    ctx.rotate(0.25);
    for (const [a, len, c] of [[-0.35, 26, '#8a8090'], [0.35, 26, '#8a8090'], [0, 30, '#a49aa8']] as [number, number, string][]) {
      ctx.save();
      ctx.rotate(a);
      const p = new Path2D();
      p.moveTo(0, 0);
      p.bezierCurveTo(7, 8, 6, len * 0.8, 1, len);
      p.bezierCurveTo(-5, len * 0.8, -7, 8, 0, 0);
      p.closePath();
      shaded(ctx, p, -6, 0, 6, len, '#c0b8c4', c, '#5a5260');
      stroke(ctx, p, 1, 'rgba(50,40,50,0.7)');
      ctx.restore();
    }
    ctx.restore();
    // a dry curled tip and a fallen petal
    ctx.fillStyle = '#8a7c70';
    ctx.beginPath();
    ctx.ellipse(cx + 46, 114, 6, 2, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }, FINISH.decor, 4);
}

/**
 * A rope bridge, as in the Cotton Candy Caverns painting: weathered slats lashed side by side on
 * two ropes, a stout post at each end, and a sagging rope handrail with drop-lines to the deck.
 * Canvas (w + 12) x 112 with the walking surface at y = 48 (the posts and rail stand above it).
 */
export function paintRopeBridge(w: number, seed: number): HTMLCanvasElement {
  let sd = seed * 13 + 5;
  const r = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
  const DECK = 48;
  return sprite(w + 12, 112, (ctx) => {
    const x0 = 6;
    const x1 = w + 6;
    const WOOD = ['#c89a62', '#a8784a', '#8a6038'];
    const INK = '#4a2e1c';
    const rope = (ax: number, ay: number, bx: number, by: number, sag: number, width: number) => {
      ctx.strokeStyle = '#6a4a2c';
      ctx.lineWidth = width + 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by);
      ctx.stroke();
      ctx.strokeStyle = '#d8b886';
      ctx.lineWidth = width * 0.5;
      ctx.beginPath();
      ctx.moveTo(ax, ay - width * 0.2);
      ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag - width * 0.2, bx, by - width * 0.2);
      ctx.stroke();
    };
    const sagRail = Math.min(22, w * 0.06);
    // the far handrail first, thin and a little higher (seen past the deck)
    rope(x0 + 6, DECK - 34, x1 - 6, DECK - 34, sagRail, 2.2);
    // the slats: one per ~16 units, each a little different, hung on the deck ropes
    const n = Math.max(3, Math.round((x1 - x0 - 16) / 16));
    const step = (x1 - x0 - 16) / n;
    for (let i = 0; i < n; i++) {
      const sx = x0 + 8 + i * step + 1;
      const sw = step - 2.5;
      const tilt = (r() - 0.5) * 1.6;
      const col = WOOD[Math.floor(r() * 3)];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(sx, DECK - 1 + tilt);
      ctx.lineTo(sx + sw, DECK - 1 - tilt);
      ctx.lineTo(sx + sw, DECK + 9 - tilt);
      ctx.lineTo(sx, DECK + 9 + tilt);
      ctx.closePath();
      ctx.fill();
      // lit top edge, shade below, a grain line
      ctx.fillStyle = 'rgba(255,236,196,0.45)';
      ctx.fillRect(sx, DECK - 1 + tilt * 0.5, sw, 2);
      ctx.fillStyle = 'rgba(60,34,20,0.35)';
      ctx.fillRect(sx, DECK + 6, sw, 3);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, DECK - 1, sw, 10);
      if (r() < 0.5) {
        ctx.strokeStyle = 'rgba(90,56,30,0.5)';
        ctx.beginPath();
        ctx.moveTo(sx + 2, DECK + 3 + r() * 3);
        ctx.lineTo(sx + sw - 2, DECK + 3 + r() * 3);
        ctx.stroke();
      }
    }
    // the two deck ropes the slats are lashed to, and lashings
    rope(x0 + 4, DECK + 1, x1 - 4, DECK + 1, 0, 2.4);
    rope(x0 + 4, DECK + 8, x1 - 4, DECK + 8, 0, 2.4);
    // the near handrail with drop-lines down to the deck
    const railY = (t: number) => DECK - 30 + sagRail * 4 * t * (1 - t);
    for (let i = 1; i < n; i += 2) {
      const x = x0 + 8 + i * step;
      const t = (x - x0) / (x1 - x0);
      ctx.strokeStyle = '#7a5634';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, railY(t));
      ctx.lineTo(x, DECK);
      ctx.stroke();
    }
    rope(x0 + 4, DECK - 30, x1 - 4, DECK - 30, sagRail * 2, 3);
    // posts at each end, lashed, with the ropes knotted round them
    for (const px of [x0 + 4, x1 - 4]) {
      const post = new Path2D();
      post.roundRect(px - 5, DECK - 40, 10, 58, 3);
      ctx.fillStyle = WOOD[1];
      ctx.fill(post);
      ctx.fillStyle = 'rgba(255,236,196,0.4)';
      ctx.fillRect(px - 4, DECK - 39, 3, 56);
      ctx.fillStyle = 'rgba(60,34,20,0.35)';
      ctx.fillRect(px + 1.5, DECK - 39, 3, 56);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.stroke(post);
      // a rounded cap and two lashings
      ctx.fillStyle = WOOD[0];
      ctx.beginPath();
      ctx.ellipse(px, DECK - 40, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const ly of [DECK - 31, DECK + 3]) {
        ctx.fillStyle = '#d8b886';
        ctx.fillRect(px - 6, ly - 2.5, 12, 5);
        ctx.strokeStyle = '#6a4a2c';
        ctx.lineWidth = 1;
        ctx.strokeRect(px - 6, ly - 2.5, 12, 5);
      }
    }
  }, FINISH.prop, 4);
}

/**
 * A geode set into the cavern rock, as in the Cotton Candy Caverns painting: a cracked-open
 * nodule with a rind of warm stone, a ring of white quartz, then crystal teeth in its own
 * colour (amethyst, citrine or aqua) pointing into a dark, glinting hollow. Canvas 84 x 64.
 */
export function paintGeode(variant: number): HTMLCanvasElement {
  const KINDS = [
    { lit: '#e8c0f8', mid: '#a870d8', dark: '#5a2a8a', glow: 'rgba(200,140,255,0.55)' },
    { lit: '#fff0a0', mid: '#f0b040', dark: '#a86a18', glow: 'rgba(255,200,100,0.55)' },
    { lit: '#d0f8f8', mid: '#60c0d0', dark: '#2a6a80', glow: 'rgba(120,230,255,0.55)' },
  ];
  const K = KINDS[((variant % 3) + 3) % 3];
  return sprite(84, 64, (ctx) => {
    const cx = 42;
    const cy = 32;
    const rng = (() => {
      let s = 977 + variant * 131;
      return () => ((s = (s * 16807) % 2147483647) / 2147483647);
    })();
    // a soft glow bleeding into the rock around it
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 40);
    g.addColorStop(0, K.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 84, 64);
    const ring = (rx: number, ry: number, jag: number) => {
      const p = new Path2D();
      const n = 22;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = 1 + (i % 2 ? -jag : jag * 0.3) * (0.6 + rng() * 0.4);
        const x = cx + Math.cos(a) * rx * r;
        const y = cy + Math.sin(a) * ry * r;
        i ? p.lineTo(x, y) : p.moveTo(x, y);
      }
      p.closePath();
      return p;
    };
    // the rind: warm stone, lit at the upper left
    const rind = ring(30, 22, 0.04);
    ctx.fillStyle = '#7a5a54';
    ctx.fill(rind);
    ctx.fillStyle = '#a8827a';
    ctx.save();
    ctx.clip(rind);
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy - 5, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#4a2e30';
    ctx.lineWidth = 1.4;
    ctx.stroke(rind);
    // the quartz band
    ctx.fillStyle = '#f4eef8';
    ctx.fill(ring(25, 18, 0.06));
    // the crystal teeth
    const teeth = ring(21, 15, 0.2);
    ctx.fillStyle = K.mid;
    ctx.fill(teeth);
    ctx.save();
    ctx.clip(teeth);
    ctx.fillStyle = K.lit;
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy - 6, 16, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // the dark hollow, and facets catching light around it
    // (a long, ragged split, off-centre: never a round pupil)
    ctx.save();
    ctx.translate(3, 2);
    ctx.fillStyle = K.dark;
    ctx.fill(ring(13, 5, 0.45));
    ctx.restore();
    // more teeth, lit on their upper-left faces, crowding into the split
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rng() * 0.3;
      const bx = cx + 3 + Math.cos(a) * 17;
      const by = cy + 2 + Math.sin(a) * 11;
      const tx = cx + 3 + Math.cos(a) * 8;
      const ty = cy + 2 + Math.sin(a) * 3.5;
      ctx.fillStyle = Math.cos(a) + Math.sin(a) < 0 ? K.lit : K.mid;
      ctx.beginPath();
      ctx.moveTo(bx - Math.sin(a) * 3, by + Math.cos(a) * 3);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx + Math.sin(a) * 3, by - Math.cos(a) * 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 5; i++) {
      const a = rng() * Math.PI * 2;
      const r = 10 + rng() * 6;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 0.9 + rng() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, FINISH.prop);
}
