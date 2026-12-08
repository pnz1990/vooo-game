import { LevelBuilder } from './builder';

// Level 1: Berry Island. A whole island to cross, about ninety thousand units of it, in ten
// regions that each have their own shape: a sunrise meadow of rolling hills, a hill hollowed out by
// a cave, fields of strawberries under a high ridge, the branches of an old canopy, a mushroom
// hollow under a cliff, burrows to a hidden ledge, a gorge of crumbling stones and swinging
// leaves, a bramble ridge whose seed switch opens a gate far back in the hollow hill, a grove
// stacked three tiers high, windy islands, and the royal garden where Jan waits.
//
// The main way through is always open with running and jumping. Everything else (the cave, the
// canopy, the burrows, the high ledges, the gated alcove) is there to be found.

type P = [number, number];

export function level1() {
  const b = new LevelBuilder({
    id: 1,
    name: 'Berry Island',
    subtitle: 'Jan the Giant Strawberry is waiting',
    theme: 'meadow',
    length: 89400,
    enemySpeed: 62,
    seed: 1101,
  });

  // ------------------------------------------------------------------ terrain toolkit
  const pieces: P[][] = [];
  let cur: P[] = [[0, 0]];
  const floats: { pts: P[]; bottom: number }[] = [];
  const last = () => cur[cur.length - 1];
  const r1 = (v: number) => Math.round(v * 10) / 10;
  /** Rolling ground to (x1, y1): an eased rise or fall with gentle swells on the way. */
  const roll = (x1: number, y1: number, amp = 0, waves = 1, step = 140) => {
    const [x0, y0] = last();
    const n = Math.max(1, Math.ceil((x1 - x0) / step));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const ease = u * u * (3 - 2 * u);
      const swell = amp * Math.sin(Math.PI * u) * Math.sin(Math.PI * u * waves * 2 + x0 * 0.001);
      cur.push([r1(x0 + (x1 - x0) * u), k === n ? y1 : r1(y0 + (y1 - y0) * ease + swell)]);
    }
  };
  const flat = (x1: number) => cur.push([x1, last()[1]]);
  /** A vertical step up or down where the ground is now. */
  const cliff = (y: number) => {
    // a craggy step rather than a ruled wall: a steep, broken face (still far too steep to walk up)
    // with the lip rounded off over the next stretch
    const [x, y0] = last();
    const dy = y - y0;
    if (Math.abs(dy) < 40) return void cur.push([x, y]);
    const j = (k: number) => ((Math.round(x) * 7 + k * 13) % 5) - 2;
    if (dy > 0) cur.push([x + 3, r1(y0 + dy * 0.38 + j(1))], [x + 6, r1(y0 + dy * 0.74 + j(2))], [x + 9, r1(y - 7)], [x + 24, y]);
    else cur.push([x + 13, r1(y0 - 7)], [x + 16, r1(y0 + dy * 0.36 + j(3))], [x + 19, r1(y0 + dy * 0.72 + j(4))], [x + 22, y]);
  };
  /** A pit from here to x1, where the ground resumes at height y. */
  const pit = (x1: number, y = last()[1]) => {
    b.pit(last()[0], x1);
    pieces.push(cur);
    cur = [[x1, y]];
  };
  /** A floating land with its underside at `bottom` (a cave roof, a ridge, a branch). */
  const float = (pts: P[], bottom: number) => {
    floats.push({ pts, bottom });
    return floats.length - 1;
  };
  /** A floating land with a rolling top from x0 to x1. */
  const floatRoll = (x0: number, x1: number, y0: number, y1: number, bottom: number, amp = 12, step = 120): number => {
    const pts: P[] = [[x0, y0]];
    const n = Math.max(1, Math.ceil((x1 - x0) / step));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      pts.push([r1(x0 + (x1 - x0) * u), k === n ? y1 : r1(y0 + (y1 - y0) * u + amp * Math.sin(Math.PI * u * 3 + x0))]);
    }
    return float(pts, bottom);
  };
  const interp = (pts: P[], x: number): number | null => {
    let best: number | null = null;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x < x0 || x > x1 || x1 - x0 < 0.5) continue;
      const y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      if (best === null || y > best) best = y;
    }
    return best;
  };
  /** Height of the main ground at x. */
  const gy = (x: number): number => {
    for (const p of [...pieces, cur]) {
      const y = interp(p, x);
      if (y !== null) return y;
    }
    throw new Error(`no ground at ${x}`);
  };
  /** Height of floating land i at x. */
  const fy = (i: number, x: number): number => {
    const y = interp(floats[i].pts, x);
    if (y === null) throw new Error(`floating land ${i} does not reach ${x}`);
    return y;
  };

  // ------------------------------------------------------------------ placing things
  // a strawberry walking on the ground (or on floating land i)
  const foe = (x: number, f?: number, dir: 1 | -1 = -1) => b.enemy('strawberry', x, r1(f === undefined ? gy(x + 20) : fy(f, x + 20)), dir);
  // gems following the surface, `lift` above it
  const trail = (x0: number, x1: number, n: number, lift = 40, f?: number) => {
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? x0 : x0 + ((x1 - x0) * k) / (n - 1);
      b.coin(Math.round(x), Math.round((f === undefined ? gy(x) : fy(f, x)) + lift));
    }
  };
  /** Height of the nearest ground (or floating land i) to x, looking out to either side over a gap. */
  const near = (x: number, f?: number): number => {
    const look = (xx: number) => {
      try {
        return f === undefined ? gy(xx) : fy(f, xx);
      } catch {
        return null;
      }
    };
    for (let d = 0; d < 800; d += 10) {
      const y = look(x - d) ?? look(x + d);
      if (y !== null) return y;
    }
    throw new Error(`nothing near ${x}`);
  };
  // gems along a jump arc, starting from the higher of the two ends
  const arc = (x0: number, x1: number, n: number, height = 90, lift = 40, f?: number) => {
    const base = Math.max(near(x0, f), near(x1, f));
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0.5 : k / (n - 1);
      const x = x0 + (x1 - x0) * u;
      b.coin(Math.round(x), Math.round(base + lift + Math.sin(Math.PI * u) * height));
    }
  };
  /** A chest standing level on gently sloping ground. */
  const chestAt = (x: number, contents: Parameters<typeof b.chest>[2]) => b.chest(x, Math.ceil(Math.max(gy(x), gy(x + 30), gy(x + 60))), contents);

  // ================================================================== 1. Sunrise Meadow (0 - 8000)
  b.spawn(140);
  b.sign(300, 'move');
  flat(620);
  roll(2200, 0, 34, 1.5);
  flat(2500);
  b.sign(2320, 'stomp');
  roll(3600, 60, 26, 1);
  flat(3900);
  b.sign(3720, 'double', 60);
  cliff(190);
  roll(5200, 210, 22, 1.5);
  roll(6000, 0, 10, 0.5);
  flat(6700);
  roll(7500, 30, 30, 1);
  flat(8400);
  // meadow life
  trail(700, 1500, 7);
  foe(1400);
  foe(2000);
  arc(2560, 2900, 5, 80);
  foe(3100);
  b.plat(3420, 150, 150);
  trail(3440, 3560, 3, 190);
  trail(3940, 4400, 6);
  foe(4600);
  arc(4700, 5100, 6, 70);
  foe(5400);
  // a bounce mushroom up to the Sky Ledge
  b.bouncy(6230, 50, 100);
  const skyLedge = floatRoll(6050, 6950, 420, 440, 380, 8);
  trail(6080, 6900, 9, 40, skyLedge);
  b.heart(6500, fy(skyLedge, 6500) + 60);
  foe(6650, skyLedge, 1);
  foe(7000);
  trail(7100, 7500, 5);
  b.checkpoint(7900, 30);

  // ================================================================== 2. Hollow Hill (8000 - 16000)
  // the cave floor runs under the whole hill; the hill is a land roofed over it, and its far end
  // is the ground itself rising, so the cave is a deep pocket with one way in
  roll(8800, 0, 0);
  roll(10400, -40, 10, 1);
  roll(12800, -40, 14, 1.5);
  flat(13650);
  cliff(330);
  roll(14600, 0, 8, 0.5);
  flat(15200);
  roll(16000, 0, 20, 1);
  flat(16400);
  const hill = float(
    [
      [8800, 200],
      [9200, 290],
      [9600, 380],
      [10000, 460],
      [10400, 520],
      [10800, 550],
      [11200, 560],
      [11600, 556],
      [12000, 540],
      [12400, 500],
      [12800, 440],
      [13200, 380],
      [13650, 330],
    ],
    170,
  );
  b.cave(8800, 13650, 170);
  b.plat(8560, 120, 150);
  trail(8600, 8700, 2, 170);
  // over the top
  trail(8900, 10200, 10, 40, hill);
  foe(10100, hill);
  foe(11500, hill, 1);
  b.heart(11200, fy(hill, 11200) + 70);
  // an updraft flower on the crown lifts to a cloud island
  b.updraft(11050, fy(hill, 11050), 300);
  const cloudIsland = floatRoll(11220, 12100, 880, 900, 850, 6);
  trail(11260, 12060, 8, 40, cloudIsland);
  trail(12100, 13600, 10, 40, hill);
  foe(12900, hill);
  // inside: a dark cave with a gate deep inside, a burrow back to the Bramble Ridge, and a seed
  trail(9000, 10200, 8, 30);
  foe(9900);
  foe(11300, undefined, 1);
  trail(10600, 12000, 10, 30);
  chestAt(11700, { coins: 20 });
  b.starSeed(13300, gy(13300) + 104);
  trail(13000, 13600, 4, 30);
  // down the far side
  trail(13700, 14500, 7);
  foe(14800);
  foe(15400, undefined, 1);
  b.checkpoint(16200);

  // ================================================================== 3. Strawberry Fields (16000 - 24000)
  roll(18400, 20, 30, 2);
  pit(18650, 20);
  roll(21200, 0, 26, 2);
  pit(21460, 0);
  roll(23400, 10, 24, 1.5);
  flat(24300);
  b.bouncy(16500, 50, 100);
  const ridge1 = floatRoll(16700, 18200, 280, 300, 240, 18);
  b.plat(18320, 340, 120);
  b.plat(18560, 360, 120);
  const ridge2 = floatRoll(18800, 20600, 300, 320, 260, 16);
  b.plat(20760, 330, 110);
  const ridge3 = floatRoll(21000, 22600, 290, 260, 230, 16);
  // the low road: a strawberry patch
  for (const x of [16900, 17400, 17900, 19100, 19600, 20300, 21800, 22400, 23000]) foe(x, undefined, x % 1000 < 500 ? 1 : -1);
  trail(16800, 18300, 10);
  arc(18350, 18700, 5, 110);
  trail(18800, 21100, 14);
  arc(21150, 21510, 5, 110);
  trail(21600, 23300, 10);
  // the ridge road
  trail(16750, 18150, 9, 40, ridge1);
  foe(17500, ridge1);
  trail(18850, 20550, 10, 40, ridge2);
  foe(19800, ridge2, 1);
  b.heart(20200, fy(ridge2, 20200) + 60);
  trail(21050, 22550, 9, 40, ridge3);
  foe(21700, ridge3);
  b.checkpoint(24100, 10);

  // ================================================================== 4. The Old Canopy (24000 - 32000)
  roll(26000, 40, 18, 1);
  roll(28800, 40, 26, 1.5);
  roll(31200, 0, 22, 1);
  flat(32300);
  // the branches climb from the forest floor up into the light
  b.updraft(24620, gy(24620), 430);
  const c1 = floatRoll(24800, 25700, 400, 410, 370, 8);
  const c2 = floatRoll(25900, 26800, 560, 570, 530, 8);
  const c3 = floatRoll(27000, 27800, 700, 720, 670, 8);
  const c4 = floatRoll(28000, 28600, 880, 890, 850, 6);
  trail(24850, 25650, 6, 40, c1);
  arc(25700, 25900, 3, 80, 40, c1);
  trail(25950, 26750, 6, 40, c2);
  foe(26300, c2);
  arc(26800, 27000, 3, 80, 40, c2);
  trail(27050, 27750, 6, 40, c3);
  arc(27800, 28000, 3, 90, 40, c3);
  trail(28040, 28300, 3, 40, c4);
  b.starSeed(28520, fy(c4, 28520) + 70);
  // the forest floor
  for (const x of [25200, 26100, 27300, 28400, 29300, 30200, 30900]) foe(x, undefined, x % 2 ? 1 : -1);
  trail(24900, 27000, 14);
  b.bouncy(28950, gy(29000) + 50, 100);
  arc(28900, 29150, 5, 280, 60);
  trail(29400, 31000, 12);
  chestAt(30500, { coins: 15 });
  b.checkpoint(32100);

  // ================================================================== 5. Mushroom Hollow (32000 - 40000)
  roll(33200, -60, 10, 0.5);
  roll(37400, -60, 26, 2.5);
  cliff(360);
  roll(39400, 370, 16, 1);
  flat(40300);
  // the way up the cliff: a great updraft flower, or the mushroom steps
  b.updraft(37180, -60, 560, 130);
  b.bouncy(35400, gy(35450) + 50, 100);
  const step1 = floatRoll(35700, 36000, 220, 220, 190, 0);
  b.bouncy(35800, 270, 90);
  const step2 = floatRoll(36250, 36600, 400, 400, 370, 0);
  trail(36280, 36560, 3, 40, step2);
  trail(35720, 35980, 2, 100, step1);
  for (const x of [33400, 34100, 34700, 35100, 36200, 36700]) foe(x, undefined, x % 3 ? 1 : -1);
  trail(32200, 35200, 18);
  arc(37000, 37380, 6, 190, 40);
  trail(37500, 39300, 12);
  foe(38200);
  foe(38900, undefined, 1);
  b.checkpoint(40100, 370);

  // ================================================================== 6. Cliffs and Burrows (40000 - 48000)
  roll(41500, 370, 8);
  cliff(250);
  flat(41900);
  cliff(140);
  flat(42300);
  cliff(0);
  roll(44800, 0, 20, 1);
  roll(48000, 20, 26, 1.5);
  flat(48400);
  // a burrow at the foot of the cliffs comes out on the Eagle Ledge, far above
  const eagle = floatRoll(44200, 44900, 680, 690, 650, 6);
  b.burrows(42800, gy(42800), 44300, fy(eagle, 44300));
  trail(44400, 44850, 4, 40, eagle);
  b.starSeed(44780, 760);
  // a low mesa with a cave under it
  const mesa = float(
    [
      [45000, 260],
      [45400, 300],
      [46000, 330],
      [46600, 300],
      [47000, 260],
    ],
    160,
  );
  trail(45100, 46900, 10, 40, mesa);
  foe(45800, mesa);
  trail(45100, 46900, 10, 30);
  foe(45500);
  foe(46400, undefined, 1);
  trail(42500, 44700, 12);
  foe(43600);
  foe(44300, undefined, 1);
  foe(47400);
  b.checkpoint(48200, gy(48200));

  // ================================================================== 7. Crumbling Gorge (48000 - 56000)
  flat(49200);
  pit(49700, 0);
  b.crumble(49390, 30, 130);
  roll(50600, 30, 16, 1);
  pit(51200, 30);
  b.swing(50900, 460, 300, 0.75, 1.5, 0, 110, 'leaf');
  roll(52400, 120, 20, 1);
  pit(52800, 60);
  b.path(52480, 90, 52720, 90, 3.2, 0, 110, 'leaf');
  roll(54200, 40, 26, 1.5);
  pit(54450, 40);
  roll(56000, 0, 16, 1);
  flat(56400);
  trail(48500, 49100, 5);
  arc(49250, 49650, 5, 120);
  trail(49800, 50500, 6);
  foe(50100);
  arc(50650, 51150, 6, 140, 60);
  trail(51300, 52300, 8);
  foe(51700, undefined, 1);
  arc(52450, 52750, 5, 120, 60);
  trail(52900, 54100, 9);
  foe(53300);
  foe(53900, undefined, 1);
  arc(54220, 54430, 4, 110);
  trail(54600, 55600, 7);
  foe(55200);
  b.checkpoint(56200);

  // ================================================================== 8. Bramble Ridge (56000 - 64000)
  roll(58000, 420, 20, 1);
  roll(61000, 480, 30, 2);
  roll(63000, 0, 14, 1);
  flat(64400);
  trail(56500, 57900, 10);
  for (const x of [57200, 58600, 59200, 60400, 61500, 62400]) foe(x, undefined, x % 2 ? 1 : -1);
  trail(58100, 60900, 18);
  trail(61100, 62900, 12);
  // the seed switch on the crest opens the gate deep in the Hollow Hill, and a burrow beside it
  // leads straight back down into that cave (and home again)
  b.switchGate(59400, gy(59400), 12880, -40, 40, 210);
  b.burrows(59800, gy(59800), 12500, gy(12500));
  b.checkpoint(64200);

  // ================================================================== 9. Lantern Grove (64000 - 72000)
  roll(66000, 30, 20, 1);
  roll(70000, 30, 26, 2);
  roll(72000, 0, 16, 1);
  flat(72400);
  b.plat(64340, 140, 130);
  const t2a = floatRoll(64600, 67000, 250, 270, 210, 14);
  b.plat(67130, 300, 120);
  const t2b = floatRoll(67400, 70400, 270, 290, 230, 14);
  const t3 = floatRoll(65700, 69600, 500, 520, 460, 18);
  b.updraft(65450, fy(t2a, 65450), 300);
  b.plat(69760, 420, 120);
  // three roads through the grove
  trail(64700, 71800, 30);
  for (const x of [65000, 66000, 67100, 68300, 69200, 70600, 71300]) foe(x, undefined, x % 2 ? 1 : -1);
  trail(64650, 66950, 12, 40, t2a);
  foe(66300, t2a);
  trail(67450, 70350, 14, 40, t2b);
  foe(68000, t2b, 1);
  foe(69400, t2b);
  trail(65750, 69550, 18, 40, t3);
  foe(67600, t3);
  b.heart(68800, fy(t3, 68800) + 60);
  b.checkpoint(72200);

  // ================================================================== 10. Windy Highlands (72000 - 80000)
  roll(73200, 80, 20, 1);
  pit(73450, 80);
  roll(74800, 160, 24, 1);
  pit(75060, 140);
  roll(76000, 140, 20, 1);
  pit(76600, 100);
  b.path(76080, 170, 76520, 170, 3.6, 0, 120, 'leaf');
  roll(77900, 60, 26, 1.5);
  pit(78150, 40);
  roll(80000, 0, 16, 1);
  flat(80400);
  b.updraft(72700, gy(72700), 420);
  b.updraft(74300, gy(74300), 420);
  b.updraft(77300, gy(77300), 420);
  // high gem roads ride the wind between the islands
  trail(72600, 73150, 5, 230);
  trail(73500, 74700, 9, 230);
  trail(75100, 75950, 6, 230);
  trail(76700, 77800, 8, 230);
  trail(72400, 73100, 5);
  arc(73220, 73430, 4, 110);
  trail(73500, 74700, 9);
  foe(73900);
  arc(74820, 75040, 4, 110);
  trail(75100, 75900, 6);
  foe(75500, undefined, 1);
  arc(76050, 76550, 6, 120, 80);
  trail(76700, 77800, 8);
  foe(77100);
  arc(77920, 78130, 4, 110);
  trail(78300, 79600, 9);
  foe(78800);
  foe(79300, undefined, 1);
  b.checkpoint(80200);

  // ================================================================== 11. The Royal Garden (80000 - 87900)
  flat(81000);
  cliff(70);
  flat(81900);
  cliff(150);
  flat(83200);
  cliff(70);
  flat(84400);
  cliff(150);
  flat(85600);
  cliff(60);
  flat(86400);
  cliff(0);
  flat(89400);
  trail(80500, 80950, 4);
  trail(81050, 81850, 6);
  foe(81500);
  trail(81950, 83150, 9);
  foe(82600, undefined, 1);
  b.chest(82300, 150, { heart: true });
  trail(83250, 84350, 8);
  foe(83800);
  trail(84450, 85550, 8);
  foe(85000, undefined, 1);
  trail(85650, 86350, 5);
  trail(86500, 87400, 6);

  // boss arena
  b.sign(87500, 'boss');
  b.arena(88000, 88900);
  b.boss({ kind: 'strawberry', name: 'Jan the Giant Strawberry', x: 88620, hp: 5, speedScale: 0.85 });
  b.goal(89150);

  // ------------------------------------------------------------------ the main way, for the solver bot
  // (over the Hollow Hill rather than into its dead-end cave, and up the Mushroom Hollow's updraft)
  pieces.push(cur);
  const path: P[] = [];
  for (let x = 0; x <= 89400; x += 100) {
    if (x > 37100 && x < 37500) continue;
    const y = x >= 8800 && x <= 13600 ? fy(hill, x) : near(x);
    path.push([x, Math.round(y)]);
    if (x === 37100) path.push([37180, -60], [37180, 520], [37450, 380]);
  }
  b.route(path);
  pieces.pop();

  // ------------------------------------------------------------------ build the land
  pieces.push(cur);
  for (const p of pieces) b.land(p);
  for (const f of floats) b.land(f.pts, f.bottom);
  return b.build();
}
