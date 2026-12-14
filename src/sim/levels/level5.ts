import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 5: Grape Jungle. A violet rainforest hiding a sunken temple, and the Wind Boots inside it.
//
//  A. The Riverbank: up from the river through gorges and vines to the ruined plaza. High above,
//     out of reach, the treetops.
//  B. The Sunken Temple: down the great stair. The Inner Sanctum is sealed by three cold torches,
//     each lit with a flame carried from a brazier: one in a cellar under a crumbling floor (a
//     hollow log out), one on a gallery reached on the great vine, and one on a ledge only a sleeping
//     flower reaches (its brazier is on the floor below: carry the flame up on the wind); the lever that wakes the flower is out at
//     the gallery's end. In the Sanctum: the Wind Boots, and a skylight shaft only a triple jump
//     climbs.
//  C. The Canopy Road: out over the temple roof (west, a lookout with a Star Seed; east, the road)
//     and on through the treetops, branch to branch on triple jumps, vines and drifting leaves.
//     Fall, and the undergrowth is a way of its own, with flowers back up.
//  D. The Grape Terraces: terrace over terrace up to the Press House, whose gate has two seals:
//     one on a crate stack (a spring pad), one on a ledge high by the falls (a flower).
//  E. Down the far side into the syrup marsh, and Grapezilla.

export function level5() {
  const b = new LevelBuilder({
    id: 5,
    name: 'Grape Jungle',
    subtitle: 'The temple under the vines',
    theme: 'jungle',
    length: 50500,
    enemySpeed: 80,
    seed: 5505,
  });
  const k = terrainKit(b, 'grape');
  b.checkpointsInOrder();
  const { roll, flat, cliff, pit, floatRoll, fy, foe, trail, arc, chestAt, to, walk } = k;

  // ================================================================== A. The Riverbank (0 - 8700)
  b.region(0, 'The Riverbank');
  b.spawn(140);
  b.sign(300, 'move');
  flat(800);
  roll(1500, 60, 14, 1);
  pit(1740, 60);
  roll(2700, 160, 16, 1);
  flat(2760);
  // a gorge only the vine crosses
  b.sign(2600, 'hook', 160);
  pit(3240, 160);
  b.swing(3000, 480, 250, 0.9, 1.8, 0, 96, 'leaf');
  roll(3900, 300, 14, 1);
  flat(4600);
  roll(5200, 500, 16, 1);
  flat(5500);
  pit(5750, 500);
  roll(6500, 900, 12, 1);
  flat(8700);
  trail(500, 1400, 7);
  foe(1100);
  arc(1480, 1760, 5, 100);
  trail(1900, 2600, 5);
  foe(2300, undefined, 1);
  for (const x of [2900, 3000, 3100]) b.coin(x, 310);
  b.checkpoint(4000, 300);
  b.sign(4100, 'syrup', 300);
  b.syrup(4200, 4450, 300);
  trail(4150, 4550, 4, 40);
  foe(4500);
  trail(4700, 5400, 5);
  arc(5480, 5760, 5, 100);
  foe(6900, undefined, 1);
  trail(5900, 6400, 4);
  b.checkpoint(7200, 900);
  trail(6700, 8500, 10);
  foe(7600);
  foe(8200, undefined, 1);
  // the lookout, high over the plaza: only from the temple roof, with Wind Boots
  const lookout = floatRoll(7900, 8750, 1550, 1550, 1470, 12);
  b.starSeed(8000, Math.round(fy(lookout, 8000)) + 100);
  b.heart(8500, Math.round(fy(lookout, 8500)) + 60);
  trail(8100, 8400, 3, 40, lookout);

  // ================================================================== B. The Sunken Temple (8700 - 19000)
  b.region(8700, 'The Sunken Temple', 'Three cold torches seal the Sanctum');
  roll(9400, 300, 0, 1);
  flat(10200);
  // the cellar under the crumbling floor
  cliff(0, true);
  flat(10800);
  cliff(300, true);
  flat(19000);
  b.cave(8900, 19000, 1200);
  const roofW = floatRoll(8900, 17600, 1400, 1400, 1200, 10);
  const roofE = floatRoll(18000, 19300, 1400, 1400, 1200, 0);
  const sanctum = b.gate(16800, 300, 60, 900);
  b.checkpoint(9600, 300);
  trail(9500, 10100, 5);
  foe(9900);
  b.sign(10080, 'crumble', 300);
  for (let i = 0; i < 6; i++) b.crumble(10200 + i * 100, 300, 100);
  b.brazier(10420, 0);
  b.torch(10700, 0, sanctum);
  b.burrows(10300, 0, 11000, 300);
  trail(10400, 10650, 3, 40);
  trail(11100, 12000, 6);
  foe(11500, undefined, 1);
  b.syrup(11700, 11900, 300);
  // the great vine, hung from the temple roof, out to the gallery
  b.swing(12300, 1150, 700, 0.9, 1.25, 0, 96, 'leaf');
  const gallery = floatRoll(12880, 13900, 700, 700, 620, 6);
  b.brazier(13000, Math.round(fy(gallery, 13000)));
  b.torch(13300, Math.round(fy(gallery, 13300)), sanctum);
  // the lever at the gallery's end wakes the flower further on
  const flowerValve = b.mechanism(15800, 300);
  b.seal(13850, Math.round(fy(gallery, 13850)), flowerValve);
  trail(12950, 13800, 6, 40, gallery);
  b.checkpoint(12500, 300);
  trail(12400, 14600, 10);
  foe(14200);
  foe(15000, undefined, 1);
  b.updraft(15800, 300, 650, 110, flowerValve);
  const idolLedge = floatRoll(15950, 16450, 850, 850, 780, 6);
  b.brazier(15620, 300);
  b.torch(16350, Math.round(fy(idolLedge, 16350)), sanctum);
  trail(16000, 16250, 3, 40, idolLedge);
  // the Inner Sanctum: the Wind Boots, and the skylight shaft up and out
  b.checkpoint(17000, 300);
  chestAt(17150, { item: 'windBoots' });
  b.sign(17400, 'triple', 300);
  const step1 = floatRoll(17650, 17850, 600, 600, 540, 0);
  const step2 = floatRoll(17900, 18100, 900, 900, 840, 0);
  const step3 = floatRoll(17650, 17850, 1200, 1200, 1140, 0);
  for (const [f, x] of [
    [step1, 17750],
    [step2, 18000],
    [step3, 17750],
  ] as [number, number][])
    b.coin(x, Math.round(fy(f, x)) + 40);
  trail(18300, 18900, 4);

  // ================================================================== C. The Canopy Road (19000 - 33000)
  b.region(19000, 'The Canopy Road');
  cliff(600);
  flat(19400);
  roll(21000, 640, 16, 1);
  roll(23000, 600, 14, 1);
  flat(23600);
  roll(25500, 660, 18, 1);
  roll(28000, 600, 14, 1);
  flat(28400);
  roll(30500, 640, 16, 1);
  roll(33000, 600, 12, 1);
  b.checkpoint(18800, Math.round(fy(roofE, 18800)));
  trail(18300, 19250, 6, 40, roofE);
  const c1 = floatRoll(19650, 20700, 1400, 1450, 1330, 14);
  b.swing(20950, 1750, 250, 0.8, 1.7, 0, 96, 'leaf');
  const c2 = floatRoll(21200, 22400, 1500, 1500, 1420, 0);
  const c3 = floatRoll(22600, 23900, 1800, 1780, 1700, 14);
  b.path(24150, 1800, 24950, 1800, 4.4, 0, 110, 'leaf');
  const c4 = floatRoll(25200, 26400, 1780, 1700, 1620, 14);
  b.crumble(26600, 1690, 110);
  b.crumble(26850, 1660, 110);
  const c5 = floatRoll(27050, 28500, 1620, 1550, 1480, 14);
  b.swing(28750, 1800, 250, 0.8, 1.7, 0.6, 96, 'leaf');
  b.swing(29100, 1800, 250, 0.8, 1.7, 1.6, 96, 'leaf');
  const c6 = floatRoll(29350, 30700, 1600, 1600, 1520, 0);
  const c7 = floatRoll(31050, 32200, 1450, 1400, 1320, 14);
  trail(19700, 20650, 6, 40, c1);
  foe(20300, c1);
  for (const x of [20870, 20950, 21030]) b.coin(x, 1590);
  b.checkpoint(21600, 1500);
  trail(21300, 22300, 6, 40, c2);
  trail(22700, 23800, 7, 40, c3);
  foe(23400, c3, 1);
  for (const x of [24300, 24550, 24800]) b.coin(x, 1880);
  trail(25300, 26300, 6, 40, c4);
  foe(25900, c4);
  for (const x of [26655, 26905]) b.coin(x, 1740);
  trail(27150, 28400, 7, 40, c5);
  foe(28100, c5, 1);
  for (const x of [28750, 29100]) b.coin(x, 1630);
  b.checkpoint(29800, 1600);
  trail(29450, 30600, 7, 40, c6);
  foe(30200, c6);
  trail(31150, 32100, 6, 40, c7);
  // the undergrowth below: a way of its own, with flowers back up into the branches
  b.updraft(19500, 600, 900);
  b.updraft(22500, 620, 1300);
  b.updraft(24250, 600, 1300);
  b.updraft(26750, 650, 1100);
  b.updraft(28900, 600, 1100);
  b.updraft(30900, 630, 950);
  trail(19700, 22300, 12);
  foe(20600);
  b.syrup(23100, 23500, 600);
  foe(23900, undefined, 1);
  trail(24500, 26500, 10);
  foe(25700);
  b.heart(27200, 700);
  b.starSeed(27800, 690);
  trail(28000, 30700, 12);
  foe(29600, undefined, 1);
  trail(31100, 32800, 8);
  foe(32300);

  // ================================================================== D. The Grape Terraces (33000 - 45000)
  b.region(33000, 'The Grape Terraces', 'Two seals for the Press House');
  cliff(900);
  flat(34800);
  cliff(1200);
  flat(36600);
  cliff(1500);
  flat(38400);
  cliff(1800);
  flat(42000);
  roll(45000, 0, 20, 1);
  const press = b.gate(40400, 1800, 60, 360);
  b.checkpoint(33800, 900);
  trail(33200, 34600, 8);
  foe(34000, undefined, -1);
  foe(34500, undefined, 1);
  // the crate stack on the second terrace: a spring pad to its top
  trail(35000, 35500, 4);
  b.sign(35450, 'jump', 1200);
  b.spring(35600, 1200);
  const stack = floatRoll(35700, 36050, 1560, 1560, 1500, 0);
  b.seal(35950, Math.round(fy(stack, 35950)), press);
  b.syrup(36150, 36450, 1200);
  b.checkpoint(37000, 1500);
  trail(36700, 37500, 5);
  foe(37300, undefined, 1);
  // the falls ledge on the third terrace: a flower up to it
  b.updraft(37650, 1500, 750);
  const falls = floatRoll(37800, 38250, 2150, 2150, 2090, 6);
  b.seal(38150, Math.round(fy(falls, 38150)), press);
  trail(37850, 38100, 3, 40, falls);
  trail(38500, 40300, 10);
  foe(39200);
  foe(39900, undefined, 1);
  b.checkpoint(41000, 1800);
  // high over the summit, a crag only Wind Boots reach
  const crag = floatRoll(41300, 41560, 2120, 2120, 2070, 6);
  b.starSeed(41430, Math.round(fy(crag, 41430)) + 90);
  trail(40500, 41900, 8);
  foe(41700);
  trail(42200, 42900, 4);
  foe(41300, undefined, 1);
  // down the terraces: little ledges over the slope, each with a grape on guard, and coins between
  for (const x of [43000, 43750]) {
    const top = Math.round(k.gy(x) + 120);
    b.plat(x - 110, top, 220);
    b.enemy('grape', x, top, -1);
  }
  arc(43250, 43550, 5, 110, 160);
  trail(44400, 44800, 3);

  // ================================================================== E. The Syrup Marsh and Grapezilla
  b.region(45000, 'The Syrup Marsh');
  flat(45800);
  pit(46600, 0);
  b.path(45950, 20, 46450, 20, 4.2, 0, 120, 'leaf');
  flat(48600);
  b.checkpoint(45400, 0);
  b.syrup(45100, 45350);
  trail(45000, 45700, 5);
  b.syrup(46800, 47100);
  trail(46700, 48400, 9);
  foe(47400);
  foe(47900, undefined, 1);
  roll(50500, 0, 0, 1);
  b.sign(48600, 'boss');
  b.arena(49000, 50000);
  b.boss({ kind: 'grape', name: 'Grapezilla', x: 49700, hp: 6, speedScale: 1.05 });
  b.goal(50250);

  // ------------------------------------------------------------------ the solver's way
  walk(0, 10150);
  to(10250, 300);
  to(10350, 0);
  walk(10400, 10700);
  walk(10700, 10300, undefined, 1);
  to(11000, 300, 1);
  walk(11100, 12100, undefined, 1);
  to(12300, 460, 1);
  to(12850, 720, 1);
  walk(12950, 13300, gallery, 1);
  walk(13300, 13850, gallery, 2);
  to(13980, 320, 3);
  walk(14050, 15800, undefined, 3);
  to(15800, 800, 3);
  to(15960, 850, 3);
  walk(16000, 16350, idolLedge, 3);
  to(16520, 320, 4);
  walk(16600, 17600, undefined, 4);
  to(17750, 600, 4);
  to(18000, 900, 4);
  to(17750, 1200, 4);
  to(18050, 1400, 4);
  walk(18150, 19250, roofE, 4);
  walk(19700, 20650, c1, 4);
  to(20950, 1560, 4);
  walk(21250, 22350, c2, 4);
  walk(22650, 23850, c3, 4);
  to(24150, 1800, 4);
  to(24950, 1800, 4);
  walk(25250, 26350, c4, 4);
  to(26650, 1690, 4);
  to(26900, 1660, 4);
  walk(27100, 28450, c5, 4);
  to(28750, 1560, 4);
  to(29100, 1560, 4);
  walk(29400, 30650, c6, 4);
  walk(31100, 32150, c7, 4);
  walk(32300, 35500, undefined, 4);
  to(35600, 1250, 4);
  to(35720, 1560, 4);
  walk(35760, 35950, stack, 4);
  to(36120, 1220, 5);
  walk(36200, 37600, undefined, 5);
  to(37650, 1900, 5);
  to(37820, 2150, 5);
  walk(37860, 38150, falls, 5);
  to(38330, 1820, 6);
  walk(38450, 50500, undefined, 6);
  void [roofW, step1, step2, step3];
  k.finishGuided(50500);
  // a briar cage beside the path: a heart chest only the Thorn Sword opens
  b.briarCage(30900, k.gy(30900));
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(32750, 33550, 320);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(27860, 30460, 1300);
  b.squeeze(38670, 41990, 1660);
  b.squeeze(46270, 48600, 1160);
  // low steps to hop over where the floor is pieced together (final x, after the squeezes)
  b.step(36962, 1800);
  return b.build();
}
