import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 4: Banana Factory Mayhem. One enormous factory, Bannamageddon's, explored floor by floor.
//
//  A. The Loading Docks: belts, syrup and peels up to the dock deck, whose Dock Shutter has two
//     seals: one on top of the crane stack (a spring pad gets you there), one in the undercroft
//     beneath the deck, down a pipe.
//  B. The Main Hall: a towering hub. The Boiler Door on its east wall needs three fuses, one in
//     each wing: the Foreman's Office (up the freight lift and crumbling crates), the Lofts (two
//     steam vents up, then catwalks running back west high over the docks) and the Basement
//     (down the stairwell, under the locked line, where a freight crate must be pushed onto the
//     fuse socket: Vooo alone is too light to press it). Pneumatic pipes bring you back to the hall.
//  C. The Main Line: through the Boiler Door, along the production line itself, over the basement
//     you explored: belts, saws, rolling barrels, crane hooks over the gaps.
//  D. The Sorting Tower: four floors, joined only by pipes. Find which pipe goes where, find the
//     switch that opens the top floor, and climb out.
//  E. The Shipping Hall: down from the tower top, by the high road (girders and crane hooks) or the
//     low road (the floor, with its belts and saws); the freight lifts and the Dispatch Gate (two
//     seals, the top and the bottom of the lift shaft); the packing line; and Bannamageddon.

export function level4() {
  const b = new LevelBuilder({
    id: 4,
    name: 'Banana Factory Mayhem',
    subtitle: 'Bannamageddon runs the line',
    theme: 'factory',
    length: 47400,
    enemySpeed: 76,
    seed: 5505,
  });
  const k = terrainKit(b, 'banana');
  b.checkpointsInOrder();
  const { roll, flat, cliff, pit, floatRoll, fy, foe, trail, arc, chestAt, to, walk } = k;
  /** A level catwalk (a factory floor in the air) from x0 to x1 at height y. */
  const deck = (x0: number, x1: number, y: number, under = 100) => floatRoll(x0, x1, y, y, y - under, 0);

  // ================================================================== A. The Loading Docks (0 - 8400)
  b.region(0, 'The Loading Docks', 'Two seals for the Dock Shutter');
  b.spawn(140);
  b.sign(260, 'move');
  flat(1500);
  b.sign(520, 'syrup');
  b.syrup(620, 800);
  trail(600, 820, 3, 30);
  b.conveyor(1000, 120, 320, -80);
  trail(1030, 1290, 4, 40);
  b.coin(1160, 230);
  foe(1400, undefined, -1);
  roll(1700, 60, 0, 1);
  pit(1940, 60);
  arc(1680, 1960, 5, 100);
  flat(2800);
  b.sign(2080, 'peel', 60);
  b.peel(2300, 60);
  trail(2100, 2700, 5);
  foe(2600);
  roll(3100, 200, 0, 1);
  flat(4100);
  // barrels tumble off the belt overhead
  b.sign(3200, 'barrel', 200);
  b.conveyor(3420, 360, 460, -100);
  b.barrels(3860, 360, -1, 3.4, 0.4);
  trail(3450, 3850, 5, 40);
  b.coin(3650, 440);
  foe(4000, undefined, 1);
  roll(4800, 500, 0, 1);
  flat(5960);
  b.checkpoint(5000, 500);
  // the crane stack: a spring pad to its top, where the first seal of the shutter is
  b.sign(5080, 'jump', 500);
  b.spring(5190, 500);
  const crane = deck(5280, 5680, 950);
  trail(5320, 5480, 3, 40, crane);
  foe(5100, undefined, 1);

  // the dock deck (and the undercroft beneath it)
  cliff(0, true);
  flat(7880);
  cliff(500, true);
  flat(11500);
  const dockDeck = deck(5900, 7910, 500);
  b.cave(5990, 7880, 400);
  const shutter = b.gate(7800, 500, 60, 380);
  b.seal(5600, Math.round(fy(crane, 5600)), shutter);
  b.sign(6060, 'down', 500);
  b.burrows(6150, 500, 6300, 0);
  trail(6400, 7600, 8, 40, dockDeck);
  foe(6900, dockDeck);
  foe(7400, dockDeck, 1);
  // the undercroft: a sticky crawl to the second seal, and a pipe back up
  b.syrup(6500, 6760);
  b.slicer(7000, 46, 30, 1.6, 2.0, 0);
  trail(6420, 6900, 4, 30);
  foe(7300);
  b.seal(7650, 0, shutter);
  b.burrows(7760, 0, 7500, 500);
  chestAt(6360, { coins: 10 });

  // ================================================================== B. The Main Hall (8400 - 11960)
  b.region(8400, 'The Main Hall', 'Three fuses for the Boiler Door');
  b.cave(8400, 11960, 2400);
  b.checkpoint(8500, 500);
  const boiler = b.gate(11900, 500, 60, 1900);
  trail(8500, 8950, 4);
  // two steam vents up the west wall, to the lofts
  b.sign(8900, 'jump', 500);
  b.updraft(9100, 500, 560);
  const mezz = deck(8560, 9030, 960);
  b.updraft(8650, 960, 640);
  trail(8740, 8990, 3, 40, mezz);
  // the pipes home from the wings
  b.burrows(9650, 500, 20700, 0);
  b.burrows(9900, 500, 3820, 1500);
  b.sign(9780, 'down', 500);
  trail(9300, 10300, 6);
  foe(10200, undefined, 1);
  // the freight lift up the east wall, then crumbling crates to the Foreman's Office
  b.path(10460, 520, 10460, 1110, 4.4, 0, 120, 'raft');
  const mezz2 = deck(10560, 11000, 1100);
  b.crumble(11040, 1220, 100);
  b.crumble(11230, 1340, 100);
  const office = deck(11380, 11890, 1460);
  b.seal(11800, Math.round(fy(office, 11800)), boiler);
  b.chest(11470, 1460, { heart: true });
  trail(10620, 10960, 3, 40, mezz2);
  trail(11420, 11700, 3, 40, office);

  // ---- the Lofts, high over the docks, back west
  const loft1 = deck(7300, 8540, 1500);
  b.conveyor(7000, 1500, 300, 90);
  const loft2 = deck(5600, 7000, 1500);
  b.swing(5450, 1820, 220, 0.6, 1.6, 0, 100, 'hook');
  const loft3 = deck(3700, 5300, 1500);
  b.checkpoint(8300, 1500);
  trail(8450, 7400, 8, 40, loft1);
  foe(7800, loft1);
  b.coin(7150, 1580);
  b.barrels(5700, 1500, 1, 3.2, 0);
  trail(6900, 5700, 8, 40, loft2);
  foe(6300, loft2, 1);
  for (const x of [5370, 5450, 5530]) b.coin(x, 1680);
  b.slicer(4700, 1546, 30, 1.8, 1.8, 0.4);
  trail(5200, 4100, 8, 40, loft3);
  foe(4400, loft3);
  b.seal(4000, 1500, boiler);
  // high over the loft's end, a beam, reached by a lower girder (a double jump each)
  deck(3540, 3660, 1650, 40);
  const beam = deck(3720, 3940, 1800, 40);
  b.starSeed(3830, fy(beam, 3830) + 80);

  // ---- the Basement, under the line, east to the third fuse
  cliff(0, true);
  flat(21000);
  b.cave(11500, 21000, 400);
  b.sign(11380, 'down', 500);
  trail(11600, 12400, 6);
  b.syrup(12700, 13000);
  foe(13300);
  b.slicer(13800, 46, 30, 1.6, 1.8, 0);
  trail(13500, 14400, 6);
  b.peel(14700);
  foe(15100, undefined, 1);
  b.barrels(16900, 0, -1, 3.6, 0);
  trail(15400, 16600, 8);
  b.checkpoint(15600, 0);
  b.syrup(17400, 17700);
  b.slicer(18500, 46, 30, 1.4, 2.0, 1.2);
  foe(18800);
  trail(17900, 19500, 8);
  // the third fuse socket is too stiff for Vooo: push the freight crate along its rails onto it
  b.heavySeal(20500, 0, boiler);
  b.stone(19700, 0, 19600, 20500 - 38);
  chestAt(19300, { coins: 15 });

  // ================================================================== C. The Main Line (11720 - 21000)
  const line1 = deck(11720, 13300, 500);
  b.conveyor(13300, 500, 260, -90);
  // (line2 rides a step higher, so the Main Line climbs and drops instead of running level)
  const line2 = deck(13560, 15200, 650);
  b.swing(15350, 820, 220, 0.6, 1.6, 0, 100, 'hook');
  const line3 = deck(15500, 17300, 500);
  b.crumble(17420, 520, 110);
  b.crumble(17640, 540, 110);
  const line4 = deck(17760, 21010, 500);
  b.checkpoint(12100, 500);
  trail(12000, 13200, 8, 40, line1);
  foe(12700, line1);
  b.slicer(12350, 546, 30, 1.6, 1.8, 0.6);
  trail(13330, 13530, 3, 40);
  b.barrels(15100, 650, -1, 3.0, 0.5);
  trail(13700, 15000, 8, 40, line2);
  foe(14500, line2, 1);
  for (const x of [15270, 15350, 15430]) b.coin(x, 680);
  trail(15600, 17200, 9, 40, line3);
  b.slicer(16300, 546, 30, 1.5, 2.0, 0);
  foe(16800, line3);
  b.checkpoint(18000, 500);
  trail(17420, 17640, 2, 60);
  b.conveyor(18600, 524, 600, 110);
  trail(18650, 19150, 5, 40);
  foe(19600, line4);
  b.peel(20000, 500);
  trail(19400, 20900, 8, 40, line4);

  // ================================================================== D. The Sorting Tower (21000 - 25300)
  b.region(21000, 'The Sorting Tower', 'Which pipe goes where?');
  cliff(500, true);
  flat(25300);
  b.cave(21000, 25300, 2500);
  // the floors run wall to wall (the tower's west wall stands over the line's doorway)
  k.floatRoll(20960, 21040, 2500, 2500, 900, 0);
  const f2 = deck(21040, 25300, 1000);
  const f3 = deck(21040, 25300, 1500);
  const f4 = deck(21040, 25330, 2000);
  b.checkpoint(21200, 500);
  b.sign(21600, 'down', 500);
  // which pipe goes where: F1 -> F2, F2 -> F3, F3 -> back to F1, F2 -> F4
  b.burrows(21800, 500, 24700, 1000);
  b.burrows(21520, 1000, 24700, 1500);
  b.burrows(21520, 1500, 24600, 500);
  b.burrows(23300, 1000, 21520, 2000);
  const tower = b.gate(22300, 2000, 60, 400);
  b.seal(23000, 1500, tower);
  trail(21900, 24400, 10);
  b.peel(23400, 500);
  chestAt(24900, { coins: 20 });
  trail(24500, 21700, 10, 40, f2);
  b.slicer(23900, 1046, 30, 1.6, 1.6, 0.8);
  b.slicer(22000, 1046, 30, 1.6, 1.6, 0);
  trail(24400, 23200, 6, 40, f3);
  b.slicer(22200, 1546, 30, 1.5, 1.7, 0.3);
  // a sealed cupboard at the top floor's west end, its bell rung from the floor (on a later visit,
  // slingshot in hand)
  const cupboard = b.gate(21380, 2000, 50, 300);
  b.bellSeal(21760, 2260, cupboard);
  b.starSeed(21220, 2090);
  trail(21700, 22200, 4, 40, f4);
  trail(22500, 25200, 12, 40, f4);
  foe(23900, f4, 1);

  // ================================================================== E. The Shipping Hall (25300 - 47400)
  b.region(25300, 'The Shipping Hall');
  // the high road (girders and hooks) and the low road (the floor) part here
  cliff(2000, true);
  flat(25700);
  b.checkpoint(25500, 2000);
  cliff(1000, true);
  roll(27000, 1000, 0, 1);
  pit(27240, 1000);
  flat(28400);
  b.conveyor(27400, 1024, 400, -80);
  b.slicer(28100, 1046, 30, 1.6, 1.8, 0.2);
  roll(29000, 1100, 0, 1);
  b.syrup(29100, 29400, 1100);
  flat(30200);
  // high road
  const hi1 = deck(25700, 26600, 2000);
  b.swing(26800, 2320, 220, 0.6, 1.6, 0.5, 100, 'hook');
  const hi2 = deck(27000, 27900, 2000);
  b.swing(28100, 2320, 220, 0.6, 1.6, 1.4, 100, 'hook');
  const hi3 = deck(28300, 29500, 2000);
  trail(25750, 26550, 5, 40, hi1);
  for (const x of [26720, 26800, 26880]) b.coin(x, 2180);
  trail(27050, 27850, 5, 40, hi2);
  foe(27500, hi2);
  for (const x of [28020, 28100, 28180]) b.coin(x, 2180);
  trail(28350, 29300, 5, 40, hi3);
  b.starSeed(29400, 2110);
  // low road
  trail(25800, 26900, 7);
  foe(26400);
  arc(27000, 27260, 5, 100);
  trail(27420, 27780, 4, 60);
  foe(28600, undefined, 1);
  b.heart(29250, 1190);
  trail(29500, 30100, 5);

  // the freight lifts: the Dispatch Gate is sealed from the top and the bottom of the lift shaft
  b.checkpoint(30100, 1100);
  // down the chute into the lift pit (a seal on its floor), then up the lift (one more at the top)
  cliff(700, true);
  flat(30400);
  roll(31000, 0, 0, 1);
  flat(31600);
  cliff(700, true);
  flat(33000);
  const dispatch = b.gate(32900, 700, 60, 420);
  b.seal(31150, 0, dispatch);
  b.sign(31300, 'raft', 0);
  b.path(31450, 80, 31450, 1500, 8, 0, 130, 'raft');
  const shaftTop = deck(31580, 32200, 1500);
  b.seal(32100, 1500, dispatch);
  trail(31640, 32000, 4, 40, shaftTop);
  trail(31700, 32300, 4);
  foe(32300, undefined, 1);

  // the packing line, down to Bannamageddon's floor
  roll(34000, 700, 0, 1);
  pit(34250, 700);
  trail(33100, 33900, 5);
  flat(35600);
  b.swing(34130, 1020, 220, 0.6, 1.6, 0, 100, 'hook');
  for (const x of [34050, 34130, 34210]) b.coin(x, 880);
  b.conveyor(34500, 724, 500, 100);
  trail(34550, 35000, 5, 60);
  foe(35400);
  roll(36400, 400, 0, 1);
  flat(37400);
  b.checkpoint(37000, 400);
  b.syrup(37000, 37200, 400);
  // the mash pit: one crate on the crane rail across
  pit(38900, 400);
  b.path(37550, 420, 38750, 420, 5.2, 0, 120, 'raft');
  flat(40200);
  b.slicer(39400, 446, 30, 1.5, 1.8, 0);
  b.barrels(40100, 400, -1, 3.2, 0.2);
  trail(39000, 40000, 7);
  foe(39800);
  roll(41000, 200, 0, 1);
  pit(41240, 200);
  arc(41000, 41240, 5, 100);
  flat(42800);
  b.peel(41800, 200);
  trail(41400, 42600, 8);
  foe(42300, undefined, 1);
  roll(43800, 0, 0, 1);
  flat(47400);
  b.checkpoint(44200, 0);
  trail(44000, 45400, 8);
  foe(45000);
  b.sign(45600, 'boss');

  b.arena(46000, 46900);
  b.boss({ kind: 'banana', name: 'Bannamageddon', x: 46600, hp: 5, missiles: true, speedScale: 1 });
  b.goal(47150);

  // ------------------------------------------------------------------ the solver's way
  walk(0, 5100);
  to(5190, 520);
  walk(5300, 5600, crane);
  to(5760, 700, 1);
  walk(5920, 6150, dockDeck, 1);
  to(6300, 0, 1);
  walk(6400, 7650, undefined, 1);
  walk(7650, 7760, undefined, 2);
  to(7500, 500, 2);
  walk(7600, 7900, dockDeck, 2);
  walk(8000, 9100, undefined, 2);
  to(9100, 800, 2);
  to(9000, 960, 2);
  walk(8950, 8700, mezz, 2);
  to(8650, 1300, 2);
  to(8500, 1500, 2);
  walk(8450, 7350, loft1, 2);
  to(7150, 1500, 2);
  walk(6950, 5650, loft2, 2);
  to(5450, 1600, 2);
  walk(5250, 4000, loft3, 2);
  walk(3950, 3820, loft3, 3);
  to(9900, 500, 3);
  walk(10000, 10400, undefined, 3);
  to(10460, 800, 3);
  to(10460, 1110, 3);
  walk(10580, 10980, mezz2, 3);
  to(11090, 1220, 3);
  to(11280, 1340, 3);
  walk(11400, 11800, office, 3);
  walk(11800, 11400, office, 4);
  to(11300, 500, 4);
  to(11610, 250, 4);
  // (the fourth seal's stretch ends where Vooo stands once the crate is on the socket: standing on
  // the socket himself gains nothing)
  walk(11700, 20420, undefined, 4);
  walk(20420, 20700, undefined, 5);
  to(9650, 500, 5);
  walk(9750, 11450, undefined, 5);
  to(11610, 600, 5);
  walk(11760, 13280, line1, 5);
  to(13430, 600, 5);
  walk(13600, 15180, line2, 5);
  to(15350, 620, 5);
  walk(15520, 17280, line3, 5);
  to(17475, 520, 5);
  to(17695, 540, 5);
  walk(17800, 21000, line4, 5);
  walk(21100, 21800, undefined, 5);
  to(24700, 1000, 5);
  walk(24600, 21520, f2, 5);
  to(24700, 1500, 5);
  walk(24600, 23000, f3, 5);
  walk(22900, 21520, f3, 6);
  to(24600, 500, 6);
  walk(24500, 21800, undefined, 6);
  to(24700, 1000, 6);
  walk(24600, 23300, f2, 6);
  to(21520, 2000, 6);
  walk(21600, 25300, f4, 6);
  walk(25400, 25650, undefined, 6);
  walk(25750, 26600, hi1, 6);
  to(26800, 2100, 6);
  walk(27000, 27900, hi2, 6);
  to(28100, 2100, 6);
  walk(28300, 29500, hi3, 6);
  to(29650, 1300, 6);
  walk(29800, 31150, undefined, 6);
  to(31450, 300, 7);
  to(31450, 1500, 7);
  walk(31620, 32100, shaftTop, 7);
  to(32260, 1100, 8);
  walk(32300, 37350, undefined, 8);
  to(37550, 440, 8);
  to(38750, 440, 8);
  walk(38950, 47400, undefined, 8);
  k.finishGuided(47400);
  // the Thorn Sword, in a royal chest at the docks, and the first briar cage it opens
  chestAt(420, { item: 'sword' });
  b.sign(9150, 'sword', k.gy(9150));
  b.briarCage(9400, k.gy(9400));
  b.briarCage(33000, k.gy(33000));
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(35850, 36550, 510);
  b.squeeze(42750, 44550, 600);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(13600, 19000, 3240);
  b.squeeze(20900, 26360, 3280);
  b.squeeze(32810, 35520, 1360);
  // knolls in the longest level runs (final x, after the squeezes): the ground climbs and drops
  b.knoll(10658, 500);
  b.knoll(18298, 500);
  b.knoll(20450, 1500);
  // low steps to hop over where the floor is pieced together (final x, after the squeezes)
  b.step(16339, 0);
  b.step(19997, 1000);
  b.step(14982, 0);
  b.step(21263, 2000);
  b.knoll(20083, 2000);
  return b.build();
}
