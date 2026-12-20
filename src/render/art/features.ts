// Art for the interactive landscape, cel-shaded: hollow-log burrows, giant updraft flowers, seed
// switches, stone gates and bounce mushrooms.
import { OUTLINE, fillOutline, paintWorld, type Ctx } from '../paint';
import { makeRng } from '../../sim/rng';
import { FINISH, sprite } from './finish';
import { blob, cel, ellipsePath, glint, inkLine, tones, type Tones } from './cel';

const BARK = tones('#8a5a3a', { cool: '#3a2a5a' });
const WOOD = tones('#d8a870');
const MOSS = tones('#6ab04a', { warm: '#fff8a0', cool: '#1a5a5a' });
const STONE = tones('#a8a49a', { cool: '#4a4a8a' });
const DARK_STONE = tones('#7a7a84', { cool: '#3a3a70' });

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function mossCap(ctx: Ctx, x0: number, x1: number, y: number, r: () => number): void {
  const pts: [number, number][] = [];
  for (let x = x0; x <= x1; x += 8) pts.push([x, y - 3 - r() * 6]);
  for (let x = x1; x >= x0; x -= 10) pts.push([x, y + 4 + r() * 5]);
  cel(ctx, blob(pts), (x0 + x1) / 2, y, (x1 - x0) * 0.35, MOSS, { shadow: 0.25, light: 0.2, line: 1.1, texture: 0.6 });
}

/**
 * A hollow log lying on the ground with its open end toward us. Canvas 130 x 92; the ground line
 * is y = 88 and the opening is centred at x = 65.
 */
export function paintBurrow(volcanic = false): HTMLCanvasElement {
  // on the volcano it is a hollow tube of basalt, glowing inside, rather than a mossy log
  const SHELL = volcanic ? tones('#564a48', { cool: '#2a2228', ink: '#141010' }) : BARK;
  const END = volcanic ? tones('#7e706a', { cool: '#3a3034', ink: '#1a1414' }) : WOOD;
  return sprite(130, 92, (ctx) => {
    const r = rng(41);
    // the body of the log receding behind the opening
    const body = blob([
      [20, 40],
      [70, 22],
      [118, 30],
      [126, 60],
      [118, 86],
      [60, 88],
      [16, 84],
    ]);
    cel(ctx, body, 80, 55, 60, SHELL, { shadow: 0.2, light: 0.12, texture: 0.8 });
    // bark furrows
    for (let k = 0; k < 6; k++) {
      const x = 74 + k * 8;
      inkLine(
        ctx,
        [
          [x, 30 + r() * 4],
          [x + 3, 55],
          [x + 1, 82],
        ],
        'rgba(40,24,40,0.45)',
        1.1,
      );
    }
    // the cut end: rings of pale wood around a dark hollow
    const rim = ellipsePath(52, 56, 34, 32);
    cel(ctx, rim, 52, 56, 64, END, { shadow: 0.12, light: 0.1, texture: 0.4 });
    ctx.strokeStyle = volcanic ? 'rgba(60,30,50,0.5)' : 'rgba(140,90,50,0.5)';
    ctx.lineWidth = 1;
    for (const k of [0.86, 0.74]) {
      ctx.beginPath();
      ctx.ellipse(52, 56, 34 * k, 32 * k, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // the hollow, with a faint warm light deep inside
    const hole = ellipsePath(53, 58, 23, 22);
    ctx.fillStyle = '#1c1426';
    ctx.fill(hole);
    ctx.save();
    ctx.clip(hole);
    ctx.fillStyle = volcanic ? 'rgba(255,120,40,0.45)' : 'rgba(255,214,140,0.22)';
    ctx.beginPath();
    ctx.ellipse(57, 62, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = volcanic ? 'rgba(255,200,110,0.6)' : 'rgba(255,230,170,0.35)';
    ctx.beginPath();
    ctx.ellipse(58, 63, 5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#3a2418';
    ctx.lineWidth = 1.4;
    ctx.stroke(hole);
    if (volcanic) {
      // a crust of ash along the top, with embers caught in it
      const ash = blob([
        [26, 34],
        [70, 20],
        [118, 28],
        [112, 36],
        [70, 30],
        [30, 40],
      ]);
      cel(ctx, ash, 72, 30, 14, tones('#a8909a', { warm: '#fff0dc', ink: '#3a2430' }), { shadow: 0.35, light: 0.3, line: 1.2, texture: 0 });
      for (let k = 0; k < 4; k++) glint(ctx, 40 + r() * 70, 28 + r() * 6, 1.2, 1.2, 0, '#ffb04a');
      return;
    }
    // moss over the top and a couple of small mushrooms
    mossCap(ctx, 24, 120, 30, r);
    for (const [mx, my, s] of [
      [112, 84, 1],
      [120, 86, 0.7],
    ] as [number, number, number][]) {
      cel(
        ctx,
        blob([
          [mx - 7 * s, my - 6 * s],
          [mx, my - 12 * s],
          [mx + 7 * s, my - 6 * s],
          [mx, my - 4 * s],
        ]),
        mx,
        my - 8 * s,
        10 * s,
        tones('#e8604a'),
        { line: 0.8, texture: 0 },
      );
      ctx.fillStyle = '#f4ead0';
      ctx.fillRect(mx - 1.2 * s, my - 5 * s, 2.4 * s, 5 * s);
    }
  }, FINISH.prop, 4);
}

/**
 * A giant flower that breathes rising air: a wide upturned bloom on a short thick stem.
 * Canvas 170 x 120; the ground line is y = 116, the bloom's mouth is centred at x = 85.
 */
export function paintUpdraftFlower(): HTMLCanvasElement {
  return sprite(170, 120, (ctx) => {
    const r = rng(77);
    const STEM = tones('#4a9a4a', { cool: '#1a4a5a' });
    // leaves at the base
    for (const side of [-1, 1]) {
      const leaf = blob([
        [85, 112],
        [85 + side * 30, 92],
        [85 + side * 70, 96],
        [85 + side * 44, 112],
      ]);
      cel(ctx, leaf, 85 + side * 40, 104, 40, STEM, { line: 1.2, texture: 0.5 });
      inkLine(
        ctx,
        [
          [85 + side * 6, 110],
          [85 + side * 58, 98],
        ],
        'rgba(20,60,40,0.5)',
        1,
      );
    }
    // stem
    const stem = blob([
      [78, 116],
      [76, 80],
      [80, 58],
      [90, 58],
      [94, 80],
      [92, 116],
    ]);
    cel(ctx, stem, 85, 86, 30, STEM, { line: 1.2, texture: 0.4 });
    // a ring of broad petals around the throat: the far ones (upper half) first, then the near ones
    const PETAL = tones('#f49ac4', { warm: '#fff4e0', cool: '#7a4aa0' });
    const PETAL_FAR = tones('#e88ab8', { cool: '#6a3a90' });
    const petal = (a: number, len: number, wid: number, t: typeof PETAL, seed: number) => {
      // each petal grows out from the rim of the throat
      const cx = 85 + Math.cos(a) * (22 + len * 0.42);
      const cy = 48 + Math.sin(a) * (7 + len * 0.16);
      const p = new Path2D();
      p.ellipse(cx, cy, len * 0.55, wid, Math.atan2(Math.sin(a) * 0.4, Math.cos(a)), 0, Math.PI * 2);
      cel(ctx, p, cx, cy, len * 0.7, t, { line: 1.2, texture: 0.35, seed, shadow: 0.18, light: 0.14 });
      // a crease down the middle of the petal
      inkLine(
        ctx,
        [
          [85 + Math.cos(a) * 14, 48 + Math.sin(a) * 6],
          [85 + Math.cos(a) * len * 0.85, 48 + Math.sin(a) * len * 0.34],
        ],
        'rgba(150,60,120,0.35)',
        0.9,
      );
    };
    for (let k = 0; k < 7; k++) petal(Math.PI + 0.1 + (k / 6) * (Math.PI - 0.2), 58, 14, PETAL_FAR, k + 3);
    for (let k = 0; k < 6; k++) petal(0.25 + (k / 5) * (Math.PI - 0.5), 48, 13, PETAL, k + 11);
    // the throat: a glowing cup the air rises out of
    const cup = ellipsePath(85, 48, 30, 10);
    ctx.fillStyle = '#ffe48a';
    ctx.fill(cup);
    ctx.fillStyle = 'rgba(255,255,230,0.95)';
    ctx.beginPath();
    ctx.ellipse(85, 47, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b06a8a';
    ctx.lineWidth = 1.2;
    ctx.stroke(cup);
    // pollen specks
    for (let i = 0; i < 9; i++) glint(ctx, 70 + r() * 30, 40 + r() * 8, 1.4, 1.4, 0, '#fff6b0');
  }, FINISH.decor, 4);
}

/** A seed switch: an oval stone plate set in the ground with a carved seed rune. Canvas 76 x 30, ground at y = 26. */
export function paintSwitch(on: boolean): HTMLCanvasElement {
  return sprite(76, 30, (ctx) => {
    const top = on ? 21 : 14;
    const plate = blob([
      [6, 26],
      [10, top + 2],
      [38, top - 2],
      [66, top + 2],
      [70, 26],
    ]);
    cel(ctx, plate, 38, (top + 26) / 2, 30, STONE, { shadow: 0.25, light: 0.15, line: 1.3, texture: 0.6 });
    // the rune: a seed with a sprout; glowing once pressed
    const glow = on ? '#9ff6e0' : '#5a6070';
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(38, top + 4, 7, 3, 0, 0, Math.PI * 2);
    ctx.moveTo(38, top + 1);
    ctx.quadraticCurveTo(40, top - 3, 44, top - 3);
    ctx.stroke();
    if (on) {
      ctx.fillStyle = 'rgba(160,255,230,0.35)';
      ctx.beginPath();
      ctx.ellipse(38, top + 4, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, FINISH.prop);
}

/** A stone gate: a tall slab of carved stone with a rune and moss, w x (h + 10), base at the bottom. */
export function paintStoneGate(w: number, h: number, volcanic = false): HTMLCanvasElement {
  return sprite(w + 12, h + 12, (ctx) => {
    const r = rng(w * 7 + h);
    if (volcanic) return basaltGate(ctx, w, h, r);
    // stacked blocks
    let y = h + 10;
    while (y > 8) {
      const bh = Math.min(y - 2, 34 + r() * 26);
      const block = blob([
        [7, y],
        [6 + r() * 2, y - bh + 2],
        [w * 0.5 + 6, y - bh - 1 + r() * 2],
        [w + 6 - r() * 2, y - bh + 2],
        [w + 5, y],
      ]);
      cel(ctx, block, w / 2 + 6, y - bh / 2, Math.max(w, bh) * 0.8, y > h * 0.5 ? DARK_STONE : STONE, {
        shadow: 0.18,
        light: 0.14,
        line: 1.2,
        texture: 0.7,
        seed: Math.round(y),
      });
      y -= bh;
    }
    // the carved seed rune, unlit
    const cy = h * 0.45;
    ctx.strokeStyle = 'rgba(40,40,70,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(w / 2 + 6, cy, w * 0.18, w * 0.09, 0, 0, Math.PI * 2);
    ctx.moveTo(w / 2 + 6, cy - w * 0.09);
    ctx.quadraticCurveTo(w / 2 + 9, cy - w * 0.25, w / 2 + 14, cy - w * 0.26);
    ctx.stroke();
    // moss and a trailing vine
    mossCap(ctx, 4, w + 8, 10, r);
    inkLine(
      ctx,
      [
        [w * 0.3 + 6, 12],
        [w * 0.25 + 6, 40],
        [w * 0.32 + 6, 70],
      ],
      '#3a7a3a',
      2,
    );
  }, { ...FINISH.prop, ink: 0 }, 4);
}

/** A bounce mushroom: a broad spotted cap on a pale stalk. Canvas (w + 16) x 56, cap top at y = 8, ground at 54. */
export function paintMushroom(w: number, volcanic = false): HTMLCanvasElement {
  return sprite(w + 16, 56, (ctx) => {
    const r = rng(w * 3);
    const cx = w / 2 + 8;
    // (on the volcano: an ember cap on an ashen stalk)
    const STALK = tones(volcanic ? '#c8aca4' : '#f0e4c8', { cool: '#7a6a9a' });
    const stalk = blob([
      [cx - 9, 54],
      [cx - 7, 26],
      [cx + 7, 26],
      [cx + 9, 54],
    ]);
    cel(ctx, stalk, cx, 40, 20, STALK, { line: 1.1, texture: 0.3 });
    // gills under the cap
    ctx.fillStyle = '#c8a8a0';
    ctx.beginPath();
    ctx.ellipse(cx, 27, w / 2 - 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const CAP = tones(volcanic ? '#f07a2a' : '#e2503a', { warm: '#ffe0a0', cool: '#6a2a6a' });
    const cap = new Path2D();
    cap.moveTo(cx - w / 2 - 2, 28);
    cap.bezierCurveTo(cx - w / 2, 6, cx + w / 2, 6, cx + w / 2 + 2, 28);
    cap.quadraticCurveTo(cx, 33, cx - w / 2 - 2, 28);
    cel(ctx, cap, cx, 18, w * 0.6, CAP, { shadow: 0.16, light: 0.16, line: 1.4, texture: 0.4 });
    // pale spots, lit on top, shaded lower
    const n = Math.max(3, Math.round(w / 22));
    for (let i = 0; i < n; i++) {
      const sx = cx - w * 0.36 + (i / (n - 1)) * w * 0.72 + (r() - 0.5) * 6;
      const sy = 14 + Math.abs(sx - cx) * 0.18 + r() * 4;
      const rad = 3 + r() * 3;
      ctx.fillStyle = volcanic ? (sx < cx + w * 0.15 ? '#ffe49a' : '#e8b070') : sx < cx + w * 0.15 ? '#fff6e6' : '#e8c8c8';
      ctx.beginPath();
      ctx.ellipse(sx, sy, rad, rad * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    glint(ctx, cx - w * 0.22, 13, 5, 2, -0.3);
  }, FINISH.decor, 4);
}

/**
 * A volcanic vent that breathes hot air: a cone of cel-shaded basalt with a sulphur-crusted rim and
 * a glowing throat. Same canvas as the flower (170 x 120, ground at y = 116, mouth at x = 85).
 */
export function paintSteamVent(): HTMLCanvasElement {
  return sprite(170, 120, (ctx) => {
    const r = rng(91);
    // (the same warm basalt as the volcano's ground, shadows plum-brown rather than black)
    const ROCK = { light: '#a8968a', mid: '#6e5c54', dark: '#46322e', ink: '#2e1e1c' };
    const SULPHUR = tones('#e8c05a', { warm: '#fff4b0', cool: '#8a5a3a', ink: '#5a3418' });
    // scattered boulders at the foot
    for (const [x, y, rx, ry] of [
      [30, 110, 16, 10],
      [142, 111, 14, 9],
      [118, 113, 10, 6],
    ] as [number, number, number, number][]) {
      cel(
        ctx,
        blob([
          [x - rx, y + ry * 0.4],
          [x - rx * 0.6, y - ry],
          [x + rx * 0.4, y - ry * 1.05],
          [x + rx, y - ry * 0.1],
          [x + rx * 0.7, y + ry * 0.5],
        ]),
        x,
        y,
        ry * 2,
        ROCK,
        { shadow: 0.45, light: 0.22, line: 2 },
      );
    }
    // the mound: a low, lumpy heap of cooled lava rising to the mouth
    const cone = blob([
      [8, 116],
      [20, 104],
      [34, 96],
      [46, 82],
      [58, 70],
      [70, 60],
      [86, 57],
      [102, 61],
      [114, 72],
      [126, 86],
      [140, 96],
      [154, 104],
      [164, 116],
    ]);
    cel(ctx, cone, 85, 86, 60, ROCK, { shadow: 0.3, light: 0.14, line: 2.4, texture: 0.3, seed: 5 });
    // chunks of the heap catching the light on the left, and a few deeper clefts on the right
    ctx.save();
    ctx.clip(cone);
    for (const [x, y, rx, ry] of [
      [40, 100, 16, 7],
      [62, 80, 12, 6],
      [30, 110, 12, 5],
    ] as [number, number, number, number][]) {
      ctx.fillStyle = ROCK.light;
      ctx.fill(
        blob([
          [x - rx, y + ry * 0.3],
          [x - rx * 0.4, y - ry],
          [x + rx * 0.6, y - ry * 0.8],
          [x + rx, y + ry * 0.2],
          [x, y + ry * 0.7],
        ]),
      );
    }
    for (const [x0, y0, x1, y1] of [
      [112, 74, 120, 96],
      [132, 94, 140, 112],
    ] as [number, number, number, number][]) {
      inkLine(
        ctx,
        [
          [x0, y0],
          [(x0 + x1) / 2 + 3, (y0 + y1) / 2],
          [x1, y1],
        ],
        'rgba(36,18,28,0.6)',
        1.8,
      );
    }
    // pumice pocks: little pits, each shadowed on top and lit on its lower lip
    for (let i = 0; i < 26; i++) {
      const x = 24 + r() * 124;
      const y = 66 + r() * 46;
      const s = 0.8 + r() * 1.6;
      ctx.fillStyle = 'rgba(46,26,30,0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y, s * 1.3, s * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,170,150,0.35)';
      ctx.beginPath();
      ctx.ellipse(x + 0.3, y + s * 0.7, s * 1.1, s * 0.35, 0, 0, Math.PI);
      ctx.fill();
    }
    // fissures running down from the mouth, the magma showing in their depths
    for (const pts of [
      [[74, 60], [68, 72], [71, 82], [62, 96]],
      [[98, 60], [104, 70], [101, 79], [110, 90], [108, 100]],
    ] as [number, number][][]) {
      inkLine(ctx, pts, 'rgba(255,110,40,0.35)', 4.2);
      inkLine(ctx, pts, '#3a1a14', 2);
      inkLine(ctx, pts, '#ff8a30', 1);
    }
    ctx.restore();
    // the throat's heat warming the rock around it
    const heat = ctx.createRadialGradient(85, 54, 4, 85, 58, 34);
    heat.addColorStop(0, 'rgba(255,140,60,0.42)');
    heat.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.save();
    ctx.clip(cone);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = heat;
    ctx.fillRect(40, 40, 90, 50);
    ctx.restore();
    // the sulphur crust around the rim
    const crust = blob([
      [56, 60],
      [62, 50],
      [76, 45],
      [94, 45],
      [108, 50],
      [114, 60],
      [100, 58],
      [85, 56],
      [70, 58],
    ]);
    cel(ctx, crust, 85, 52, 16, SULPHUR, { shadow: 0.4, light: 0.3, line: 1.8 });
    // the throat glowing from deep below
    const mouth = ellipsePath(85, 51, 20, 5.5);
    ctx.fillStyle = '#ff7a26';
    ctx.fill(mouth);
    ctx.fillStyle = '#ffd884';
    ctx.fill(ellipsePath(85, 52, 12, 3));
    ctx.strokeStyle = '#3a1a14';
    ctx.lineWidth = 1.6;
    ctx.stroke(mouth);
    // embers caught in the crust
    for (let i = 0; i < 5; i++) glint(ctx, 64 + r() * 42, 47 + r() * 10, 1.3, 1.3, 0, '#ffb04a');
  }, FINISH.prop, 4);
}

const BASALT = tones('#6a5e58', { cool: '#2a2228' });
const BASALT_DARK = tones('#4e4442', { cool: '#221c20' });
const IRON = tones('#6a6670', { cool: '#2a2440', warm: '#d8b090' });

/** The volcano's gates: basalt slabs bound with iron, a seal rune smouldering in the middle. */
function basaltGate(ctx: Ctx, w: number, h: number, r: () => number): void {
  let y = h + 10;
  let i = 0;
  while (y > 8) {
    const bh = Math.min(y - 2, 46 + r() * 30);
    const block = blob([
      [7, y],
      [6 + r() * 3, y - bh * 0.5],
      [7 + r() * 2, y - bh + 2],
      [w * 0.45 + 6, y - bh - 2 + r() * 3],
      [w + 6 - r() * 2, y - bh + 3],
      [w + 6 - r() * 3, y - bh * 0.5],
      [w + 5, y],
    ]);
    cel(ctx, block, w / 2 + 6, y - bh / 2, Math.max(w, bh) * 0.8, i % 2 ? BASALT : BASALT_DARK, {
      shadow: 0.22,
      light: 0.12,
      line: 1.3,
      texture: 0.8,
      seed: Math.round(y),
    });
    y -= bh;
    i++;
  }
  // iron bands
  for (const by of [h * 0.2, h * 0.8]) {
    cel(
      ctx,
      blob([
        [4, by - 5],
        [w + 8, by - 5],
        [w + 8, by + 5],
        [4, by + 5],
      ]),
      w / 2 + 6,
      by,
      w * 0.5,
      IRON,
      { shadow: 0.3, light: 0.25, line: 1, texture: 0.3 },
    );
    for (const bx of [10, w + 2]) {
      ctx.fillStyle = '#2a2430';
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // the seal rune, glowing like a coal
  const cx = w / 2 + 6;
  const cy = h * 0.5;
  const rr = Math.min(w * 0.3, 22);
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr * 2);
  halo.addColorStop(0, 'rgba(255,140,60,0.55)');
  halo.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - rr * 2, cy - rr * 2, rr * 4, rr * 4);
  ctx.strokeStyle = '#ffb060';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, rr, 0, Math.PI * 2);
  ctx.moveTo(cx, cy - rr * 0.6);
  ctx.lineTo(cx + rr * 0.5, cy + rr * 0.4);
  ctx.lineTo(cx - rr * 0.5, cy + rr * 0.4);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#fff0c0';
  ctx.beginPath();
  ctx.arc(cx, cy + rr * 0.05, rr * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Where a swinging chain hangs from a cave roof: a wedge of rock with an iron plate bolted under
 * it and a ring. Canvas 80 x 40; the ring's bottom (where the chain hangs) is at (40, 36).
 */
export function paintChainMount(volcanic = false): HTMLCanvasElement {
  return sprite(80, 40, (ctx) => {
    const rock = volcanic ? BASALT : STONE;
    cel(
      ctx,
      blob([
        [4, 2],
        [76, 2],
        [68, 14],
        [54, 22],
        [26, 22],
        [12, 14],
      ]),
      40,
      10,
      36,
      rock,
      { shadow: 0.25, light: 0.1, line: 1.2, texture: 0.8, seed: 7 },
    );
    cel(
      ctx,
      blob([
        [24, 16],
        [56, 16],
        [54, 25],
        [26, 25],
      ]),
      40,
      20,
      18,
      IRON,
      { shadow: 0.3, light: 0.3, line: 1.1, texture: 0.2 },
    );
    for (const bx of [29, 51]) {
      ctx.fillStyle = '#d8c8b0';
      ctx.beginPath();
      ctx.arc(bx, 20.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#2a2430';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(40, 30, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#8a8690';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    glint(ctx, 37, 27, 1.6, 1, -0.6);
  }, FINISH.prop);
}

// ---------------------------------------------------------------------------------------------
// The factory's versions: pneumatic pipes for burrows, floor vents for updrafts, steel shutters
// for gates.
const STEEL = tones('#9a968c', { warm: '#fff0d0', cool: '#3a3c5a', ink: '#1e1c22' });
const BRASS = tones('#d8a048', { warm: '#fff2b0', cool: '#6a4a3a', ink: '#3a2414' });
const HAZARD_Y = '#f2c230';

/** A riveted rect path with softly rounded corners. */
function roundRect(x: number, y: number, w: number, h: number, r: number): Path2D {
  const p = new Path2D();
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  p.closePath();
  return p;
}

function rivetDot(ctx: Ctx, x: number, y: number, r = 2.2): void {
  ctx.fillStyle = '#2a2622';
  ctx.beginPath();
  ctx.arc(x, y + 0.6, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath();
  ctx.arc(x - 0.5, y - 0.4, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
}

/** Yellow and black hazard stripes filling a rect. */
function hazard(ctx: Ctx, x: number, y: number, w: number, h: number, step = 14): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = HAZARD_Y;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#1e1a1a';
  for (let k = -h; k < w + h; k += step * 2) {
    ctx.beginPath();
    ctx.moveTo(x + k, y + h);
    ctx.lineTo(x + k + step, y + h);
    ctx.lineTo(x + k + step + h, y);
    ctx.lineTo(x + k + h, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * A pneumatic pipe standing out of the floor, its flanged mouth open to the sky. Same canvas as
 * the burrow: 130 x 92, ground at y = 88, the opening centred at x = 65.
 */
export function paintPipeMouth(): HTMLCanvasElement {
  return sprite(130, 92, (ctx) => {
    // the pipe body: a brass cylinder, lit on the left, banded
    const body = roundRect(36, 40, 58, 50, 4);
    cel(ctx, body, 65, 64, 50, BRASS, { shadow: 0.3, light: 0.2, line: 1.6, texture: 0.3 });
    ctx.save();
    ctx.clip(body);
    const g = ctx.createLinearGradient(36, 0, 94, 0);
    g.addColorStop(0, 'rgba(255,250,220,0.35)');
    g.addColorStop(0.3, 'rgba(255,250,220,0.0)');
    g.addColorStop(0.75, 'rgba(40,20,10,0.0)');
    g.addColorStop(1, 'rgba(40,20,10,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(36, 40, 58, 50);
    ctx.restore();
    // a steel band with rivets
    const band = roundRect(34, 66, 62, 9, 2);
    cel(ctx, band, 65, 70, 20, STEEL, { shadow: 0.3, light: 0.2, line: 1.2 });
    for (let x = 40; x <= 90; x += 10) rivetDot(ctx, x, 70.5, 1.6);
    // the flange around the mouth, seen a little from above
    const flange = ellipsePath(65, 40, 40, 14);
    cel(ctx, flange, 65, 40, 40, STEEL, { shadow: 0.25, light: 0.2, line: 1.8, texture: 0.3 });
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) rivetDot(ctx, 65 + Math.cos(a) * 34, 40 + Math.sin(a) * 11.5, 1.7);
    // the dark throat, with a draught of warm light deep down
    const throat = ellipsePath(65, 40, 27, 8.5);
    ctx.fillStyle = '#16121a';
    ctx.fill(throat);
    ctx.save();
    ctx.clip(throat);
    ctx.fillStyle = 'rgba(255,200,120,0.28)';
    ctx.beginPath();
    ctx.ellipse(68, 44, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#2a2018';
    ctx.lineWidth = 1.4;
    ctx.stroke(throat);
    glint(ctx, 44, 52, 3, 9, 0);
    // a hazard collar where it meets the floor
    hazard(ctx, 34, 80, 62, 8, 7);
    ctx.strokeStyle = 'rgba(30,20,20,0.8)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(34, 80, 62, 8);
  }, FINISH.prop, 4);
}

/**
 * A floor vent breathing steam: a squat riveted steel housing with a slatted grille on top and a
 * hazard band. Same canvas as the flower (170 x 120, ground at y = 116, mouth at x = 85).
 */
export function paintFloorVent(): HTMLCanvasElement {
  return sprite(170, 120, (ctx) => {
    // a soft pool of steam light on the floor behind it
    const pool = ctx.createRadialGradient(85, 112, 4, 85, 112, 80);
    pool.addColorStop(0, 'rgba(255,240,210,0.35)');
    pool.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, 60, 170, 60);
    // the housing
    const house = roundRect(28, 84, 114, 32, 4);
    cel(ctx, house, 85, 100, 60, STEEL, { shadow: 0.3, light: 0.2, line: 2, texture: 0.4 });
    hazard(ctx, 30, 104, 110, 10, 8);
    ctx.strokeStyle = 'rgba(30,24,24,0.85)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(30, 104, 110, 10);
    for (let x = 36; x <= 134; x += 14) rivetDot(ctx, x, 92, 1.8);
    // the grille on top, seen from a little above
    const top = ellipsePath(85, 84, 56, 10);
    cel(ctx, top, 85, 84, 50, STEEL, { shadow: 0.25, light: 0.25, line: 1.8 });
    const hole = ellipsePath(85, 84, 47, 7);
    ctx.fillStyle = '#1a1418';
    ctx.fill(hole);
    ctx.save();
    ctx.clip(hole);
    // warm glow down the throat, and the grille's slats over it
    ctx.fillStyle = 'rgba(255,220,160,0.4)';
    ctx.beginPath();
    ctx.ellipse(85, 86, 30, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a8478';
    ctx.lineWidth = 2.4;
    for (let x = 44; x <= 128; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, 76);
      ctx.lineTo(x + 2, 92);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#241e1e';
    ctx.lineWidth = 1.4;
    ctx.stroke(hole);
    glint(ctx, 54, 80, 8, 2, 0);
    // a valve wheel on the side
    ctx.strokeStyle = '#b02a20';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(150, 98, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let a = 0; a < Math.PI; a += Math.PI / 3) {
      ctx.beginPath();
      ctx.moveTo(150 + Math.cos(a) * 9, 98 + Math.sin(a) * 9);
      ctx.lineTo(150 - Math.cos(a) * 9, 98 - Math.sin(a) * 9);
      ctx.stroke();
    }
    ctx.fillStyle = '#6a6458';
    ctx.fillRect(140, 104, 6, 12);
  }, FINISH.prop, 4);
}

/** A steel roller shutter between two riveted posts, a hazard band along its foot. Canvas (w + 12) x (h + 12), base at h + 10. */
export function steelShutter(w: number, h: number): HTMLCanvasElement {
  return sprite(w + 12, h + 12, (ctx) => {
    const x0 = 6;
    const y0 = 2;
    const base = h + 10;
    // the slats: corrugated steel, each lit along its top and shaded under its lip
    const slat = 14;
    for (let y = y0 + 6; y < base - 18; y += slat) {
      const g = ctx.createLinearGradient(0, y, 0, y + slat);
      g.addColorStop(0, '#c8c2b4');
      g.addColorStop(0.25, '#9a958a');
      g.addColorStop(0.8, '#6a665e');
      g.addColorStop(1, '#3a3632');
      ctx.fillStyle = g;
      ctx.fillRect(x0 + 4, y, w - 8, slat);
    }
    // grime collecting low down and in streaks
    const grime = ctx.createLinearGradient(0, y0, 0, base);
    grime.addColorStop(0, 'rgba(40,30,20,0.05)');
    grime.addColorStop(1, 'rgba(40,30,20,0.45)');
    ctx.fillStyle = grime;
    ctx.fillRect(x0 + 4, y0, w - 8, base - y0);
    // the bottom rail with hazard stripes
    hazard(ctx, x0 + 2, base - 18, w - 4, 16, 9);
    ctx.strokeStyle = '#1e1a1a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0 + 2, base - 18, w - 4, 16);
    // the posts either side
    for (const px of [x0 - 2, x0 + w - 6]) {
      const post = roundRect(px, y0, 8, base - y0, 2);
      cel(ctx, post, px + 4, (y0 + base) / 2, 20, STEEL, { shadow: 0.35, light: 0.2, line: 1.4 });
      for (let y = y0 + 12; y < base - 6; y += 30) rivetDot(ctx, px + 4, y, 1.6);
    }
    // the head box on top
    const head = roundRect(x0 - 3, y0, w + 6, 12, 3);
    cel(ctx, head, x0 + w / 2, y0 + 6, w * 0.6, STEEL, { shadow: 0.3, light: 0.25, line: 1.4 });
    ctx.strokeStyle = 'rgba(20,16,16,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 4, y0 + 6, w - 8, base - y0 - 6);
  }, { ...FINISH.prop, ink: 0 }, 4);
}

/**
 * A thorn tangle: a wall of dark briars knotted between two stakes, thorns pointing every way, a
 * few leaves and red bramble berries. Only the Thorn Sword gets through. Canvas (w + 24) x (h + 12),
 * base at the bottom.
 */
export function paintTangle(w: number, h: number): HTMLCanvasElement {
  const W = w + 24;
  const H = h + 12;
  return sprite(W, H, (ctx) => {
    const rnd = makeRng(Math.round(w * 31 + h));
    // the vines: thick curving strands from the base and from the top, woven back and forth
    const strands: [number, number, number, number, number, number, number, number][] = [];
    for (let i = 0; i < 9; i++) {
      const y0 = H - 4 - rnd() * 10;
      const y1 = 6 + rnd() * (H * 0.25);
      const x0 = 8 + rnd() * (W - 16);
      const x1 = 8 + rnd() * (W - 16);
      strands.push([x0, y0, x0 + (rnd() - 0.5) * W * 1.6, y0 - H * 0.35, x1 + (rnd() - 0.5) * W * 1.6, y1 + H * 0.3, x1, y1]);
    }
    for (const pass of [0, 1]) {
      for (const [x0, y0, ax, ay, bx, by, x1, y1] of strands) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(ax, ay, bx, by, x1, y1);
        ctx.lineCap = 'round';
        ctx.lineWidth = pass === 0 ? 9 : 5;
        ctx.strokeStyle = pass === 0 ? OUTLINE : '#5a3a4e';
        ctx.stroke();
        if (pass === 1) {
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = 'rgba(200,150,190,0.45)';
          ctx.stroke();
        }
      }
    }
    // thorns
    for (let i = 0; i < Math.round((w * h) / 260); i++) {
      const x = 6 + rnd() * (W - 12);
      const y = 8 + rnd() * (H - 16);
      const a = rnd() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a + 1.6) * 3, y + Math.sin(a + 1.6) * 3);
      ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
      ctx.lineTo(x + Math.cos(a - 1.6) * 3, y + Math.sin(a - 1.6) * 3);
      ctx.closePath();
      fillOutline(ctx, '#c9b49a', OUTLINE, 1.2);
    }
    // leaves and berries
    for (let i = 0; i < 7; i++) {
      const x = 8 + rnd() * (W - 16);
      const y = 10 + rnd() * (H - 30);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rnd() * 6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
      fillOutline(ctx, i % 2 ? '#4f8a3a' : '#3d6e30', OUTLINE, 1.4);
      ctx.restore();
    }
    for (let i = 0; i < 4; i++) {
      const x = 10 + rnd() * (W - 20);
      const y = 14 + rnd() * (H - 40);
      for (const [dx, dy] of [[0, 0], [4, 3], [-3, 4]]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 3.2, 0, Math.PI * 2);
        fillOutline(ctx, '#c8283c', OUTLINE, 1);
      }
    }
  }, { ...FINISH.decor, ink: 0.5, shade: 0.12, ao: 0 }, 4);
}

/** A spider web stretched across a passage, (w + 40) x (h + 12), base at the bottom. A wide, short
 * one is a web floor. Thick silk at the edges, a spiral in the middle, dew and a few dry leaves. */
export function paintWeb(w: number, h: number): HTMLCanvasElement {
  const W = w + 40;
  const H = h + 12;
  return sprite(W, H, (ctx) => {
    const r = rng(Math.round(w * 13 + h * 7));
    const cx = W / 2;
    const cy = H * 0.48;
    const rx = W / 2 - 4;
    const ry = H / 2 - 4;
    // a milky veil behind the threads
    const veil = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry));
    veil.addColorStop(0, 'rgba(245,245,255,0.5)');
    veil.addColorStop(1, 'rgba(230,230,250,0.12)');
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // spokes
    const spokes = 14;
    const ends: [number, number][] = [];
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + r() * 0.2;
      ends.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    ctx.lineCap = 'round';
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? 'rgba(255,255,255,0.95)' : 'rgba(60,50,90,0.35)';
      ctx.lineWidth = pass ? 1.6 : 3.4;
      for (const [x, y] of ends) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      // the spiral, sagging a little between spokes
      for (let k = 1; k <= 9; k++) {
        const f = k / 9.5;
        ctx.beginPath();
        ends.forEach(([x, y], i) => {
          const px = cx + (x - cx) * f;
          const py = cy + (y - cy) * f;
          if (i === 0) ctx.moveTo(px, py);
          else {
            const [qx, qy] = ends[i - 1];
            const mx = cx + ((qx + x) / 2 - cx) * f * 0.86;
            const my = cy + ((qy + y) / 2 - cy) * f * 0.86 + 2;
            ctx.quadraticCurveTo(mx, my, px, py);
          }
        });
        const [x0, y0] = ends[0];
        const [xl, yl] = ends[spokes - 1];
        ctx.quadraticCurveTo(cx + ((xl + x0) / 2 - cx) * f * 0.86, cy + ((yl + y0) / 2 - cy) * f * 0.86 + 2, cx + (x0 - cx) * f, cy + (y0 - cy) * f);
        ctx.stroke();
      }
    }
    // anchor strands to the walls, top and bottom
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.4;
    for (const [x, y] of [
      [4, 4],
      [W - 4, 4],
      [4, H - 4],
      [W - 4, H - 4],
      [cx, 2],
      [cx, H - 2],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + (x - cx) * 0.7, cy + (y - cy) * 0.7);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    // dew, and a couple of dry leaves caught in it
    for (let i = 0; i < 16; i++) glint(ctx, cx + (r() - 0.5) * rx * 1.6, cy + (r() - 0.5) * ry * 1.6, 1.8, 1.8, 0, '#ffffff');
    for (let i = 0; i < 3; i++) {
      const x = cx + (r() - 0.5) * rx;
      const y = cy + (r() - 0.5) * ry;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r() * 6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2);
      fillOutline(ctx, i % 2 ? '#c8883a' : '#a8a040', OUTLINE, 1.2);
      ctx.restore();
    }
  }, { ...FINISH.decor, ink: 0.5, shade: 0.12, ao: 0 }, 4);
}

/** A stone brazier, after the temple mockup: a carved chalice. A thick lip, a bowl banded with
 * carved spirals, a waisted stem with a carved knot, a stepped foot. Canvas 72 x 90, ground at
 * y = 88, the bowl's rim at y = 34 (the flame is drawn separately). `cold`: a torch stand waiting
 * for a flame, with grey ash instead of coals. */
export function paintBrazier(volcanic = false, cold = false): HTMLCanvasElement {
  return sprite(72, 90, (ctx) => {
    const t = volcanic ? DARK_STONE : STONE;
    const form = (pts: [number, number][], cx: number, cy: number, size: number, seed: number) =>
      cel(ctx, blob(pts), cx, cy, size, t, { shadow: 0.3, light: 0.16, line: 1.2, texture: 0.65, seed });
    // stepped foot
    form([[10, 88], [12, 81], [60, 81], [62, 88]], 36, 85, 40, 3);
    form([[17, 82], [20, 75], [52, 75], [55, 82]], 36, 79, 32, 4);
    // waisted stem, flaring into the foot and the bowl
    form([[25, 76], [30, 66], [29, 56], [24, 50], [48, 50], [43, 56], [42, 66], [47, 76]], 36, 63, 24, 5);
    // the knot on the stem
    form([[24, 64], [27, 59], [45, 59], [48, 64], [45, 69], [27, 69]], 36, 64, 24, 6);
    // the bowl, rounded beneath
    form([[7, 36], [9, 46], [20, 54], [36, 56], [52, 54], [63, 46], [65, 36]], 36, 45, 44, 7);
    // the thick lip
    form([[4, 31], [6, 27], [66, 27], [68, 31], [66, 37], [6, 37]], 36, 32, 46, 8);
    // carved spirals around the bowl band, and on the knot
    ctx.strokeStyle = volcanic ? 'rgba(20,10,10,0.55)' : 'rgba(50,40,60,0.55)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    const spiral = (cx: number, cy: number, r: number, dir: number) => {
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const a = dir * (k / 24) * Math.PI * 3.2;
        const rr = r * (1 - k / 28);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr * 0.8;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    spiral(22, 45, 5.5, 1);
    spiral(36, 47, 5.5, -1);
    spiral(50, 45, 5.5, 1);
    spiral(36, 64, 3, 1);
    // a light carved highlight under each spiral, so they read as cut, not drawn
    ctx.strokeStyle = 'rgba(255,250,235,0.35)';
    ctx.lineWidth = 1;
    for (const x of [22, 36, 50]) {
      ctx.beginPath();
      ctx.arc(x + 0.8, 46.5, 5.5, 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
    // the coals (or cold ash) inside the rim
    ctx.beginPath();
    ctx.ellipse(36, 30, 28, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = cold ? '#3e3a44' : '#3a1a1a';
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(14 + i * 7.3, 30 + Math.sin(i * 2.1) * 1.2, 4, 2.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = cold ? (i % 2 ? '#6a6670' : '#8a8690') : i % 2 ? '#ff7a2a' : '#ffb040';
      ctx.fill();
    }
  }, FINISH.prop);
}

/** A brazier's flame (and an ember's): a teardrop of fire, white-hot at the heart. Canvas 48 x 64, base at the bottom. */
export function paintFlame(): HTMLCanvasElement {
  return paintWorld(48, 64, (ctx) => {
    const layers: [number, string][] = [
      [1, '#ff5a1a'],
      [0.72, '#ff9a2a'],
      [0.46, '#ffd860'],
      [0.24, '#fff8d8'],
    ];
    for (const [k, c] of layers) {
      ctx.beginPath();
      ctx.moveTo(24, 62 - 58 * k);
      ctx.bezierCurveTo(24 + 22 * k, 62 - 30 * k, 24 + 20 * k, 62, 24, 62);
      ctx.bezierCurveTo(24 - 20 * k, 62, 24 - 22 * k, 62 - 30 * k, 24, 62 - 58 * k);
      ctx.fillStyle = c;
      ctx.fill();
    }
  });
}

const HEAVY = tones('#9a8470', { warm: '#ffd8a0', cool: '#4a3a5a' });
const HEAVY_V = tones('#7a6a66', { warm: '#ffb080', cool: '#3a2a4a' });

/** The sigil shared by a heavy stone and its plate: a ring around a dot. */
function sigil(ctx: Ctx, x: number, y: number, r: number, color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** A heavy stone block: rough-hewn, chipped at the corners, carved with the ring sigil, mossy on
 * top. Canvas 84 x 84, the block 76 x 76 from (4, 4). */
export function paintHeavyStone(volcanic = false): HTMLCanvasElement {
  return sprite(84, 84, (ctx) => {
    const r = rng(77);
    const block = blob([
      [6, 80],
      [4, 52],
      [5, 14],
      [12, 5],
      [40, 3],
      [72, 5],
      [80, 13],
      [79, 46],
      [80, 80],
    ]);
    cel(ctx, block, 42, 42, 76, volcanic ? HEAVY_V : HEAVY, { shadow: 0.22, light: 0.18, line: 2.4, texture: 1, seed: 11 });
    // cracks and chips
    inkLine(
      ctx,
      [
        [8, 30],
        [18, 34],
        [22, 46],
      ],
      'rgba(40,24,40,0.55)',
      1.6,
    );
    inkLine(
      ctx,
      [
        [78, 58],
        [66, 62],
        [62, 74],
      ],
      'rgba(40,24,40,0.55)',
      1.6,
    );
    // the carved sigil, deep enough to cast a shadow
    sigil(ctx, 43, 45, 15, 'rgba(255,240,220,0.35)', 3.4);
    sigil(ctx, 42, 44, 15, 'rgba(40,24,40,0.8)', 3.4);
    if (!volcanic) mossCap(ctx, 6, 78, 6, r);
    else for (let i = 0; i < 5; i++) glint(ctx, 14 + r() * 56, 14 + r() * 56, 1.6, 1.6, 0, '#ffb060');
  }, FINISH.prop);
}

/** A heavy plate: a broad iron-bound slab in the ground, carved with the stone's ring sigil.
 * Canvas 76 x 30, ground at y = 26. */
export function paintHeavyPlate(on: boolean): HTMLCanvasElement {
  return sprite(76, 30, (ctx) => {
    const top = on ? 21 : 13;
    const plate = blob([
      [3, 26],
      [5, top],
      [71, top],
      [73, 26],
    ]);
    cel(ctx, plate, 38, (top + 26) / 2, 34, HEAVY_V, { shadow: 0.25, light: 0.15, line: 1.6, texture: 0.6, seed: 9 });
    // iron bands
    ctx.fillStyle = '#4a4050';
    for (const x of [9, 63]) ctx.fillRect(x, top + 1, 4, 26 - top - 2);
    // the sigil, squashed into the slab's top; glowing once pressed
    ctx.save();
    ctx.translate(38, top + 5);
    ctx.scale(1, 0.4);
    sigil(ctx, 0, 0, 10, on ? '#9ff6e0' : 'rgba(30,20,40,0.85)', 4);
    ctx.restore();
  }, FINISH.prop);
}

/**
 * An eye switch: a round stone boss carved into the rock with a great lidded eye. Asleep, the lid
 * is down and the carving dull; awake, the eye stares, its iris lit cyan-gold.
 */
export function paintEye(awake: boolean): HTMLCanvasElement {
  return sprite(96, 96, (ctx) => {
    const cx = 48;
    const cy = 48;
    // the carved stone disc, with a ring of notches
    cel(ctx, ellipsePath(cx, cy, 40, 40), cx, cy, 40, STONE, { shadow: 0.3, light: 0.16, line: 1.8, texture: 0.7, seed: 21 });
    ctx.strokeStyle = 'rgba(40,36,70,0.55)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 33, cy + Math.sin(a) * 33);
      ctx.lineTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38);
      ctx.stroke();
    }
    // the eye socket: an almond carved deep
    const almond = new Path2D();
    almond.moveTo(cx - 27, cy);
    almond.quadraticCurveTo(cx, cy - 24, cx + 27, cy);
    almond.quadraticCurveTo(cx, cy + 24, cx - 27, cy);
    ctx.fillStyle = '#2a2440';
    ctx.fill(almond);
    if (awake) {
      // the white, the lit iris and the pupil, with a glint
      ctx.save();
      ctx.clip(almond);
      ctx.fillStyle = '#f4f0e0';
      ctx.fillRect(cx - 30, cy - 20, 60, 40);
      const iris = ctx.createRadialGradient(cx, cy, 2, cx, cy, 14);
      iris.addColorStop(0, '#fff6b0');
      iris.addColorStop(0.45, '#5ff0e0');
      iris.addColorStop(1, '#1a7a9a');
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      // the iris's fibres, a dark limbal ring, then the slit pupil
      ctx.strokeStyle = 'rgba(16,90,110,0.45)';
      ctx.lineWidth = 0.7;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
        ctx.lineTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13);
        ctx.stroke();
      }
      ctx.strokeStyle = '#123a5a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 13.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#101028';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // the stone lid's shadow over the top of the eye
      ctx.fillStyle = 'rgba(40,30,70,0.45)';
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy - 2);
      ctx.quadraticCurveTo(cx, cy - 20, cx + 30, cy - 2);
      ctx.lineTo(cx + 30, cy - 30);
      ctx.lineTo(cx - 30, cy - 30);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      glint(ctx, cx - 6, cy - 6, 3.5, 2.5);
      glint(ctx, cx + 5, cy + 6, 1.2, 1, 0, 'rgba(255,255,255,0.8)');
    } else {
      // the heavy stone lid, shut, with its lashes cut into the rock
      cel(ctx, almond, cx, cy - 4, 40, { light: '#b8b4c4', mid: '#8a8690', dark: '#5a5668', ink: '#2a2440' }, { shadow: 0.3, light: 0.18, line: 0, texture: 0.6, seed: 23 });
      ctx.strokeStyle = '#2a2440';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy + 2);
      ctx.quadraticCurveTo(cx, cy + 14, cx + 25, cy + 2);
      ctx.stroke();
      for (const dx of [-14, -5, 5, 14]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy + 8 - Math.abs(dx) * 0.2);
        ctx.lineTo(cx + dx * 1.15, cy + 15);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.stroke(almond);
  }, FINISH.creature);
}

/** A heavy freight crate (the factory's push-weight): planks, iron corners, a stencilled weight. */
export function paintCrate(): HTMLCanvasElement {
  return sprite(84, 84, (ctx) => {
    const box = blob([
      [5, 80],
      [4, 6],
      [80, 5],
      [80, 80],
    ]);
    cel(ctx, box, 42, 42, 40, WOOD, { shadow: 0.3, light: 0.14, line: 1.8, texture: 0.5, seed: 31 });
    // planks
    ctx.strokeStyle = 'rgba(90,50,30,0.55)';
    ctx.lineWidth = 2;
    for (const y of [24, 44, 64]) {
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(77, y + 0.5);
      ctx.stroke();
    }
    // the cross brace
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(12, 72);
    ctx.lineTo(72, 12);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // iron corner plates, riveted
    ctx.fillStyle = '#5a5a6a';
    for (const [x, y] of [
      [4, 4],
      [64, 4],
      [4, 64],
      [64, 64],
    ]) {
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = '#c8c8d8';
      ctx.fillRect(x + 4, y + 4, 3, 3);
      ctx.fillRect(x + 10, y + 10, 3, 3);
      ctx.fillStyle = '#5a5a6a';
    }
    // a stencilled weight on the side: this one is heavy
    ctx.fillStyle = 'rgba(40,30,60,0.8)';
    ctx.beginPath();
    ctx.moveTo(30, 58);
    ctx.lineTo(54, 58);
    ctx.lineTo(50, 40);
    ctx.lineTo(34, 40);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(42, 36, 5, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(40,30,60,0.8)';
    ctx.stroke();
  }, FINISH.prop);
}

/** The carved post an eye switch stands on: a slim stone shaft with banded rings. 36 x h. */
export function paintEyePost(h: number): HTMLCanvasElement {
  return sprite(36, h, (ctx) => {
    const shaft = blob([
      [10, h],
      [12, 4],
      [24, 4],
      [26, h],
    ]);
    cel(ctx, shaft, 18, h / 2, Math.max(18, h / 2), STONE, { shadow: 0.3, light: 0.14, line: 1.6, texture: 0.6, seed: 41 });
    ctx.fillStyle = 'rgba(40,36,70,0.35)';
    for (let y = 30; y < h - 10; y += 46) {
      ctx.fillRect(9, y, 18, 5);
    }
    // a foot where it meets the ground
    const foot = blob([
      [3, h],
      [6, h - 14],
      [30, h - 14],
      [33, h],
    ]);
    cel(ctx, foot, 18, h - 7, 16, STONE, { shadow: 0.25, light: 0.12, line: 1.4, texture: 0.5, seed: 43 });
  }, { ...FINISH.prop, ink: 0 }, 4);
}

/** A silver note: a bright eighth note in polished silver, with a pale blue sheen. 64 x 80. */
export function paintSilverNote(): HTMLCanvasElement {
  return sprite(64, 80, (ctx) => {
    const silver = ctx.createLinearGradient(10, 10, 54, 74);
    silver.addColorStop(0, '#ffffff');
    silver.addColorStop(0.35, '#d8e4f4');
    silver.addColorStop(0.7, '#9aa8c4');
    silver.addColorStop(1, '#eef4ff');
    ctx.lineJoin = 'round';
    // the stem and its flag
    const shape = new Path2D();
    shape.moveTo(34, 60);
    shape.lineTo(34, 10);
    shape.lineTo(42, 8);
    shape.bezierCurveTo(46, 20, 58, 24, 56, 40);
    shape.bezierCurveTo(54, 32, 48, 26, 42, 25);
    shape.lineTo(42, 60);
    shape.closePath();
    // the head, tilted
    shape.ellipse(26, 62, 15, 11, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = silver;
    ctx.fill(shape);
    ctx.strokeStyle = '#3a3a66';
    ctx.lineWidth = 3;
    ctx.stroke(shape);
    glint(ctx, 21, 58, 4, 2.5);
    glint(ctx, 37, 16, 2, 4);
  }, FINISH.pickup);
}

/** A Truth Pearl in an open clam: a ribbed shell, and the pearl glowing pale gold and blue. 90 x 76. */
export function paintPearlClam(): HTMLCanvasElement {
  return sprite(90, 76, (ctx) => {
    // the lower shell, a wide ribbed bowl
    const lower = new Path2D();
    lower.moveTo(6, 44);
    lower.quadraticCurveTo(45, 82, 84, 44);
    lower.closePath();
    ctx.fillStyle = '#c87a9a';
    ctx.fill(lower);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.stroke(lower);
    // the upper shell, tipped open behind the pearl
    const upper = new Path2D();
    upper.moveTo(8, 40);
    upper.quadraticCurveTo(20, 2, 45, 4);
    upper.quadraticCurveTo(70, 2, 82, 40);
    upper.quadraticCurveTo(45, 30, 8, 40);
    ctx.fillStyle = '#e0a0bc';
    ctx.fill(upper);
    ctx.stroke(upper);
    ctx.strokeStyle = 'rgba(120,50,80,0.45)';
    ctx.lineWidth = 1.5;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(45, 34);
      ctx.lineTo(45 + k * 11, 8 + Math.abs(k) * 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(45, 48);
      ctx.lineTo(45 + k * 12, 62 - Math.abs(k) * 3);
      ctx.stroke();
    }
    // the pearl
    const g = ctx.createRadialGradient(40, 36, 2, 45, 42, 15);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#f6f0d8');
    g.addColorStop(1, '#a8c8e8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(45, 42, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    glint(ctx, 40, 37, 3.5, 2.5);
  }, FINISH.pickup);
}

/** A blocky rock outline for the deep's walls, as a Path2D within (pad, pad, w, h). */
function deepRockPath(w: number, h: number, pad: number, seed: number): Path2D {
  const r = (k: number) => {
    const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const pts: [number, number][] = [];
  const n = Math.max(3, Math.round(h / 70));
  for (let i = 0; i <= n; i++) pts.push([pad + 4 + r(i) * 10, pad + (h * i) / n]);
  for (let i = n; i >= 0; i--) pts.push([pad + w - 4 - r(i + 50) * 10, pad + (h * i) / n]);
  const path = new Path2D();
  pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

/** A wall of the deep: dark slate studded with a few crystals. (w + 24) x (h + 24). */
export function paintDeepRock(w: number, h: number, seed: number): HTMLCanvasElement {
  return sprite(w + 24, h + 24, (ctx) => {
    const path = deepRockPath(w, h, 12, seed);
    const r = rng(seed * 31 + 7);
    const SLATE: Tones = { light: '#3e5478', mid: '#24345a', dark: '#141e3a', ink: '#080e22' };
    cel(ctx, path, 12 + w / 2, 12 + h / 2, Math.max(w, h) * 0.7, SLATE, { shadow: 0.3, light: 0.14, line: 2.4, texture: 0.9, seed });
    ctx.save();
    ctx.clip(path);
    // strata: gently dipping beds, each with a lit top edge and a dark seam below
    for (let y = 12 + 18 + r() * 20; y < h + 12; y += 26 + r() * 30) {
      const dip = (r() - 0.5) * 10;
      const seam = new Path2D();
      seam.moveTo(0, y);
      seam.bezierCurveTo(w * 0.35, y + dip, w * 0.65, y - dip, w + 24, y + dip * 0.5);
      ctx.strokeStyle = 'rgba(6,10,28,0.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke(seam);
      ctx.save();
      ctx.translate(0, 1.6);
      ctx.strokeStyle = 'rgba(110,150,210,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke(seam);
      ctx.restore();
    }
    // a few cracks branching down the face
    for (let k = 0; k < Math.max(1, Math.round(h / 120)); k++) {
      let x = 12 + 8 + r() * (w - 16);
      let y = 12 + r() * (h - 30);
      const pts: [number, number][] = [[x, y]];
      for (let j = 0; j < 4; j++) {
        x += (r() - 0.5) * 14;
        y += 6 + r() * 10;
        pts.push([x, y]);
      }
      inkLine(ctx, pts, 'rgba(6,10,28,0.7)', 1.4);
    }
    ctx.restore();
    // crystals growing out of the face, faceted, with a glint
    const CRY = tones('#6ae0ff', { warm: '#e8fcff', cool: '#1a5a9a', ink: '#0a2a5a' });
    for (let k = 0; k < Math.max(1, Math.round(h / 90)); k++) {
      const y = 30 + ((k * 97 + seed * 13) % Math.max(1, h - 40));
      const x = 12 + 10 + ((k * 53 + seed * 7) % Math.max(1, w - 20));
      const s = 5 + r() * 3;
      const gem = new Path2D();
      gem.moveTo(x, y - s * 1.8);
      gem.lineTo(x + s, y);
      gem.lineTo(x, y + s * 1.8);
      gem.lineTo(x - s, y);
      gem.closePath();
      cel(ctx, gem, x, y, s * 2, CRY, { shadow: 0.4, light: 0.3, line: 1 });
      ctx.strokeStyle = 'rgba(10,42,90,0.5)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.8);
      ctx.lineTo(x, y + s * 1.8);
      ctx.stroke();
      glint(ctx, x - s * 0.35, y - s * 0.6, 1.2, 1.6, 0);
    }
  }, { ...FINISH.prop, ink: 0, ao: 0, rim: 0.3 }, 3);
}

/** The glowing rim of a wall of the deep, for an additive sprite over paintDeepRock. */
export function paintDeepRim(w: number, h: number, seed: number): HTMLCanvasElement {
  return paintWorld(w + 24, h + 24, (ctx) => {
    const path = deepRockPath(w, h, 12, seed);
    ctx.lineJoin = 'round';
    for (const [lw, a] of [[12, 0.18], [6, 0.4], [2.5, 0.95]] as const) {
      ctx.strokeStyle = `rgba(140,235,255,${a})`;
      ctx.lineWidth = lw;
      ctx.stroke(path);
    }
  });
}

/** A crystal block for a glassy groove: a pale violet-blue cube of crystal, faceted, with a bright
 * core and glints. 84 x 84 (the block is 76, with room for its outline). */
export function paintCrystalBlock(): HTMLCanvasElement {
  return sprite(84, 84, (ctx) => {
    const body = new Path2D();
    body.moveTo(10, 4);
    body.lineTo(74, 4);
    body.lineTo(80, 12);
    body.lineTo(80, 74);
    body.lineTo(72, 80);
    body.lineTo(12, 80);
    body.lineTo(4, 72);
    body.lineTo(4, 10);
    body.closePath();
    const g = ctx.createLinearGradient(4, 80, 80, 4);
    g.addColorStop(0, '#6a5ab8');
    g.addColorStop(0.5, '#a8b8f4');
    g.addColorStop(1, '#e8f0ff');
    ctx.fillStyle = g;
    ctx.fill(body);
    // facets
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 10);
    ctx.lineTo(42, 42);
    ctx.lineTo(80, 12);
    ctx.moveTo(42, 42);
    ctx.lineTo(42, 80);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(42, 42, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke(body);
    glint(ctx, 22, 20, 4, 3);
    glint(ctx, 62, 56, 2.5, 2);
  }, FINISH.prop);
}

/**
 * Fittings on a factory tunnel's brick wall: a brass pipe run with flanged joints, a pressure gauge
 * and a caged lamp on a bracket. Canvas 300 x 200; the lamp's bulb is at (150, 112).
 */
export function paintTunnelFixture(variant = 0): HTMLCanvasElement {
  return sprite(520, 200, (ctx) => {
    // (the canvas spans the whole gap between lamps, so the pipes run on unbroken from one to the next)
    ctx.translate(110, 0);
    // the pipe run: two brass pipes along the wall, the lower one dropping out of the frame
    const pipe = (y: number, r: number) => {
      const p = roundRect(-130, y - r, 560, r * 2, r);
      cel(ctx, p, 150, y, r * 2, BRASS, { shadow: 0.35, light: 0.22, line: 1.4, texture: 0.25, seed: y });
      ctx.fillStyle = 'rgba(255,246,210,0.45)';
      ctx.fillRect(-130, y - r * 0.6, 560, Math.max(1.5, r * 0.25));
    };
    pipe(30, 9);
    pipe(54, 6);
    const drop = roundRect(variant % 2 ? 236 : 52, 54, 12, 130, 6);
    cel(ctx, drop, variant % 2 ? 242 : 58, 120, 40, BRASS, { shadow: 0.35, light: 0.22, line: 1.4 });
    // ...where it turns into the brick through a riveted wall flange
    const dx = variant % 2 ? 242 : 58;
    const flange = roundRect(dx - 14, 176, 28, 16, 3);
    cel(ctx, flange, dx, 184, 16, STEEL, { shadow: 0.3, light: 0.2, line: 1.3 });
    rivetDot(ctx, dx - 9, 184, 1.5);
    rivetDot(ctx, dx + 9, 184, 1.5);
    // flanged joints with rivets
    for (const x of [-60, 24, 132, 264, 350]) {
      const f = roundRect(x - 6, 17, 12, 26, 2);
      cel(ctx, f, x, 30, 20, STEEL, { shadow: 0.3, light: 0.2, line: 1.2 });
      rivetDot(ctx, x, 22, 1.5);
      rivetDot(ctx, x, 38, 1.5);
    }
    // a pressure gauge teed off the upper pipe
    const gx = variant % 2 ? 76 : 222;
    const stem = roundRect(gx - 3, 38, 6, 18, 2);
    cel(ctx, stem, gx, 46, 10, BRASS, { shadow: 0.3, light: 0.2, line: 1 });
    const rim = ellipsePath(gx, 74, 20, 20);
    cel(ctx, rim, gx, 74, 40, BRASS, { shadow: 0.3, light: 0.25, line: 1.6 });
    ctx.fillStyle = '#f4ead0';
    ctx.beginPath();
    ctx.arc(gx, 74, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 1.2;
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * (0.8 + (1.4 * k) / 8);
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * 11, 74 + Math.sin(a) * 11);
      ctx.lineTo(gx + Math.cos(a) * 13.5, 74 + Math.sin(a) * 13.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#c8402a';
    ctx.beginPath();
    ctx.arc(gx + 8, 70, 3.2, Math.PI * 1.75, Math.PI * 0.05);
    ctx.lineTo(gx, 74);
    ctx.fill();
    ctx.strokeStyle = '#3a2414';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx, 74);
    ctx.lineTo(gx + 9, 66 + (variant % 3) * 4);
    ctx.stroke();
    glint(ctx, gx - 7, 68, 2, 5, 0);
    // the lamp: a warm pool of light on the brick, then a bracket, cage and bulb
    const pool = ctx.createRadialGradient(150, 112, 6, 150, 112, 96);
    pool.addColorStop(0, 'rgba(255,214,140,0.55)');
    pool.addColorStop(0.4, 'rgba(255,190,110,0.18)');
    pool.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(40, 10, 220, 190);
    const plate = roundRect(138, 62, 24, 14, 3);
    cel(ctx, plate, 150, 69, 14, STEEL, { shadow: 0.3, light: 0.2, line: 1.2 });
    rivetDot(ctx, 143, 69, 1.4);
    rivetDot(ctx, 157, 69, 1.4);
    const arm = roundRect(147, 74, 6, 20, 2);
    cel(ctx, arm, 150, 84, 10, STEEL, { shadow: 0.3, light: 0.2, line: 1 });
    const hood = blob([
      [132, 100],
      [138, 92],
      [150, 89],
      [162, 92],
      [168, 100],
    ]);
    cel(ctx, hood, 150, 95, 14, STEEL, { shadow: 0.3, light: 0.25, line: 1.4 });
    const bulb = ellipsePath(150, 114, 13, 15);
    ctx.fillStyle = '#ffe9b0';
    ctx.fill(bulb);
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.ellipse(147, 110, 6, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // the cage: thin steel ribs over the bulb
    ctx.strokeStyle = '#4a4440';
    ctx.lineWidth = 1.6;
    for (const dx of [-10, -4, 4, 10]) {
      ctx.beginPath();
      ctx.moveTo(150 + dx * 0.8, 99);
      ctx.quadraticCurveTo(150 + dx * 1.5, 116, 150 + dx * 0.4, 131);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(150, 117, 14, 4, 0, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(150, 131, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#6a625a';
    ctx.fill();
  }, FINISH.prop, 4);
}
