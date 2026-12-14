import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 3: Cherry Sky Showdown. One colossal cherry tree on an island above the clouds, climbed
// from its roots to its crown.
//
//  A. Blossom Isles: the Slingshot, a gulf only a bell's cloud bridge spans, and the Orchard Gate,
//     sealed by two bells: one over the pond, one only in sight from a ledge you must bounce up to.
//  B. The Root Hollows: caverns under the tree, two ways through. The upper roots and the lower
//     floor each hide a seal; together they wake the great flower at the foot of the trunk. A
//     burrow links the far end back to the start, and a flower at the far end lifts you up to the
//     upper roots, so whichever way you came you can fetch the seal you missed.
//  C. The Hollow Trunk: a climb up inside the tree, ledge over ledge: the woken flower, a rising
//     leaf, crumbling bark, another flower. The Crown Door at the top is sealed by two bells, one
//     rung from each side of the trunk.
//  D. The Canopy: boughs high over the orchard floor, crossed on wind and a bell's bridge. Fall,
//     and the orchard floor is a way of its own, with flowers back up; a switch out on the third
//     bough opens a grotto down there. On the last bough, the Watcher's Door: shoot the eye in the
//     knot above and run before it falls asleep.
//  E. The King's Terraces: up the sky cliffs, through the Twin Eyes' door (it opens only while both
//     eyes are awake), to the Court Gate (three bells, one of them only seen from a side tier), then
//     down the grand stair into the court of Cherry King Pitt.

export function level3() {
  const b = new LevelBuilder({
    id: 3,
    name: 'Cherry Sky Showdown',
    subtitle: 'Climb the great tree',
    theme: 'grove',
    length: 50400,
    enemySpeed: 74,
    seed: 3303,
  });
  const k = terrainKit(b, 'cherry');
  b.checkpointsInOrder();
  const { roll, flat, cliff, pit, float, floatRoll, gy, fy, foe, trail, arc, chestAt, to, walk } = k;
  const g = (x: number) => Math.round(gy(x));

  // ================================================================== A. Blossom Isles (0 - 9400)
  b.region(0, 'Blossom Isles', 'Two bells for the Orchard Gate');
  b.spawn(140);
  b.sign(300, 'move');
  flat(800);
  roll(2000, 40, 20, 1);
  pit(2240, 40);
  roll(3000, 60, 12, 1);
  flat(3400);
  // the gulf: only a bell's cloud bridge spans it
  pit(4100, 60);
  roll(5000, 30, 14, 1);
  flat(5200);
  pit(5700, 30);
  roll(6400, 50, 12, 1);
  flat(7000);
  roll(7600, 60, 8);
  flat(9400);
  trail(700, 1900, 9);
  foe(1500);
  arc(1980, 2260, 5, 100);
  trail(2400, 2900, 4);
  chestAt(3100, { item: 'slingshot' });
  b.bell(3700, 300, 3400, 4100, 60);
  for (const x of [3500, 3650, 3800, 3950]) b.coin(x, 110);
  // high over the gulf, a cloud ledge, reached by a lower cloud step (a double jump each)
  b.plat(3440, 210, 140);
  const cloudPerch = floatRoll(3640, 3880, 360, 360, 320, 0);
  b.starSeed(3760, fy(cloudPerch, 3760) + 90);
  trail(4200, 4900, 5);
  foe(4600, undefined, 1);
  b.sign(5100, 'raft', 30);
  b.path(5240, 40, 5560, 40, 4.6, 0, 120, 'leaf');
  for (const x of [5300, 5450, 5600]) b.coin(x, 110);
  trail(5800, 6300, 4);
  foe(6200);
  // the Orchard Gate under the arch, and its two bells
  const arch = floatRoll(8500, 9400, 560, 600, 300, 10);
  const orchardGate = b.gate(8700, 60, 70, 240);
  b.bellSeal(6700, 330, orchardGate);
  b.bouncy(7330, g(7380) + 50, 100);
  const vantage = floatRoll(7500, 8000, 370, 370, 310, 0);
  b.bellSeal(8250, 670, orchardGate);
  trail(7540, 7960, 4, 40, vantage);
  trail(6500, 7200, 5);
  foe(9150, undefined, 1);
  trail(8800, 9300, 4);
  trail(8560, 9340, 6, 40, arch);
  b.checkpoint(5100, 30);

  // ================================================================== B. The Root Hollows (9400 - 19700)
  b.region(9400, 'The Root Hollows', 'Two ways through');
  b.cave(9400, 19700, 700);
  floatRoll(9400, 19700, 900, 940, 700, 22, 200);
  flat(9900);
  roll(10500, 0, 10);
  flat(11000);
  roll(12500, 20, 12, 1);
  roll(14000, 0, 12, 1);
  roll(15800, 30, 10, 1);
  flat(16100);
  roll(17400, 0, 10, 1);
  flat(18400);
  roll(19700, 0, 8, 1);
  flat(23500);
  b.checkpoint(9700, 60);
  trail(9600, 10000, 3);
  // up to the upper roots
  b.updraft(10050, g(10050), 300);
  const up1 = floatRoll(10200, 13000, 300, 300, 240, 8);
  const up2 = floatRoll(13300, 15500, 320, 320, 260, 8);
  b.path(13020, 310, 13180, 310, 3.8, 0, 120, 'leaf');
  trail(10300, 12900, 14, 40, up1);
  foe(11200, up1);
  foe(12300, up1, 1);
  for (const x of [13060, 13160, 13260]) b.coin(x, 380);
  trail(13400, 15300, 10, 40, up2);
  foe(14300, up2);
  const bloom = b.mechanism(21700, 0);
  b.seal(15400, fy(up2, 15400), bloom);
  // the lower floor: under the roots, the long way
  trail(11100, 12400, 8);
  foe(11800);
  trail(12600, 13900, 8);
  foe(13400, undefined, 1);
  trail(14100, 15500, 8);
  foe(14800);
  // the flower that lifts you to the upper roots' far end
  b.updraft(15650, g(15650), 330);
  trail(15900, 17300, 8);
  foe(16700, undefined, 1);
  // the lower seal, on a root ledge up crumbling steps
  b.crumble(17520, 130, 90);
  b.crumble(17740, 240, 90);
  const rootLedge = floatRoll(17950, 18250, 340, 340, 280, 0);
  b.seal(18150, fy(rootLedge, 18150), bloom);
  b.burrows(10400, g(10400), 18700, g(18700));
  trail(18500, 19600, 6);
  foe(19200);
  b.checkpoint(16000, gy(16000));

  // ================================================================== C. The Hollow Trunk (19700 - 23800)
  b.region(19700, 'The Hollow Trunk', 'Up to the Crown Door');
  b.cave(19700, 23800, 2100);
  float(
    [
      [19700, 2300],
      [20000, 2300],
    ],
    700,
  );
  floatRoll(19700, 23800, 2380, 2400, 2100, 30, 200);
  float(
    [
      [23500, 1760],
      [23800, 1760],
    ],
    0,
  );
  b.checkpoint(20300, 0);
  b.updraft(21700, 0, 700, 110, bloom);
  const t1 = floatRoll(21900, 23500, 700, 700, 640, 0);
  b.path(21780, 720, 21780, 1060, 4.2, 0, 110, 'leaf');
  const t2 = floatRoll(20000, 21770, 1050, 1050, 990, 0);
  b.crumble(21950, 1220, 90);
  const t3 = floatRoll(22100, 23500, 1400, 1400, 1340, 0);
  b.updraft(22250, 1400, 400);
  // and one by the east wall, up to the Crown Door
  b.updraft(23330, 1400, 420);
  const t4 = floatRoll(20000, 21950, 1750, 1750, 1690, 0);
  const crownDoor = b.gate(23560, 1760, 70, 340);
  b.bellSeal(20300, 1330, crownDoor);
  b.bellSeal(20250, 1990, crownDoor);
  trail(20200, 21500, 7);
  foe(20700, undefined, 1);
  trail(22000, 23400, 8, 40, t1);
  foe(22800, t1);
  trail(21600, 20200, 8, 40, t2);

  b.checkpoint(22600, 700);
  trail(22400, 23400, 6, 40, t3);
  foe(22600, t3, 1);
  trail(21800, 20300, 8, 40, t4);
  b.heart(20200, 1830);
  b.checkpoint(22800, 1400);

  // ================================================================== D. The Canopy (23800 - 38000)
  b.region(23800, 'The Canopy');
  roll(25000, 30, 12, 1);
  roll(27000, 0, 14, 1);
  roll(29500, 40, 14, 1.5);
  roll(31600, 0, 10, 1);
  flat(32700);
  roll(35000, 30, 14, 1);
  roll(38000, 0, 10, 1);
  cliff(1650);
  // the boughs
  const bough1 = floatRoll(23800, 27000, 1760, 1700, 1650, 14);
  const bough2 = floatRoll(27300, 30500, 1700, 1720, 1640, 14);
  const bough3 = floatRoll(31100, 34000, 1800, 1800, 1720, 0);
  const bough4 = floatRoll(34400, 38000, 1650, 1650, 1590, 10);
  b.checkpoint(23730, 1760);
  trail(24000, 26900, 16, 40, bough1);
  foe(25000, bough1);
  foe(26200, bough1, 1);
  // a wind flower in each narrow gap (and up from the orchard floor below)
  b.updraft(27150, g(27150), 1700);
  trail(27400, 30400, 16, 40, bough2);
  foe(28300, bough2);
  foe(29600, bough2, 1);
  b.bell(30900, 2000, 30500, 31100, 1720);
  for (const x of [30650, 30800, 30950]) b.coin(x, 1790);
  const grotto = b.gate(31900, 0, 60, 260);
  const grottoEast = b.gate(32620, 0, 60, 260);
  b.seal(32300, fy(bough3, 32300), grotto, grottoEast);
  trail(31200, 33900, 14, 40, bough3);
  foe(33000, bough3);
  b.checkpoint(31400, fy(bough3, 31400));
  b.updraft(34200, g(34200), 1640);
  trail(34500, 37900, 18, 40, bough4);
  foe(35400, bough4);
  foe(36800, bough4, 1);
  // the Watcher's Door: an eye carved in the bough's knot above; a pebble wakes it, and its door
  // further along the bough stands open only while it watches
  const watchDoor = b.gate(36600, Math.round(fy(bough4, 36600)), 60, 300);
  b.eye(35600, Math.round(fy(bough4, 35600)) + 230, watchDoor, 4);
  // the orchard floor: the low road, with the grotto
  trail(24000, 26900, 14);
  foe(25400);
  foe(26300, undefined, 1);
  trail(27400, 31700, 22);
  foe(28400);
  foe(29400, undefined, 1);
  foe(30600);
  float(
    [
      [31700, 380],
      [32700, 380],
    ],
    260,
  );
  chestAt(32150, { coins: 25 });
  b.starSeed(32500, 120);
  trail(32800, 37800, 24);
  foe(33600);
  foe(35000, undefined, 1);
  foe(36600);

  // ================================================================== E. The King's Terraces (38000 - 50400)
  b.region(38000, "The King's Terraces", 'Three bells for the Court Gate');
  flat(38400);
  roll(39400, 1700, 14, 1);
  pit(39640, 1700);
  roll(40600, 1760, 14, 1);
  cliff(1900);
  roll(41800, 1920, 12, 1);
  pit(42060, 1920);
  roll(43000, 1900, 10, 1);
  cliff(2050);
  flat(44000);
  pit(44500, 2050);
  roll(45600, 2000, 12, 1);
  flat(47000);
  // the grand stair down to the court
  cliff(1650);
  flat(47300);
  cliff(1250);
  flat(47600);
  cliff(850);
  flat(47900);
  cliff(450);
  flat(48200);
  cliff(0);
  flat(50400);
  b.checkpoint(38200, 1650);
  trail(38500, 39300, 6);
  foe(38900);
  arc(39380, 39660, 5, 100);
  trail(39800, 40500, 5);
  foe(40200, undefined, 1);
  trail(40700, 41700, 7);
  foe(41300);
  arc(41780, 42080, 5, 100);
  trail(42200, 42900, 5);
  foe(42600, undefined, 1);
  b.path(44060, 2060, 44340, 2060, 4.4, 0, 120, 'leaf');
  for (const x of [44120, 44260, 44400]) b.coin(x, 2130);
  trail(44600, 45500, 6);
  // the Twin Eyes: their door opens only while both are awake, so shoot one, then the other, and run
  const twinDoor = b.gate(45300, g(45300), 60, 300);
  b.eye(44800, g(44800) + 260, twinDoor, 4.5);
  b.eye(45050, g(45050) + 330, twinDoor, 4.5);
  b.checkpoint(46000, 2000);
  // the Court Gate and its three bells
  float(
    [
      [46400, 2420],
      [47000, 2420],
    ],
    2300,
  );
  const courtGate = b.gate(46600, 2000, 70, 300);
  b.bellSeal(45900, 2300, courtGate);
  b.bellSeal(43700, 2390, courtGate);
  b.bouncy(40900, g(40950) + 50, 100);
  const sideTier = floatRoll(41050, 41500, 2150, 2150, 2090, 0);
  b.bellSeal(41700, 2460, courtGate);
  b.starSeed(41300, fy(sideTier, 41300) + 100);
  trail(41100, 41450, 3, 40, sideTier);
  trail(46700, 46950, 3);
  b.chest(48500, 0, { heart: true });
  trail(48300, 48800, 4);
  b.checkpoint(48700, 0);
  b.sign(48850, 'boss');
  b.arena(49000, 49900);
  b.boss({ kind: 'cherry', name: 'Cherry King Pitt', x: 49620, hp: 4, bombs: true, speedScale: 1 });
  b.goal(50150);

  // ------------------------------------------------------------------ the main way, for the solver bot
  // seals: pond bell (1), vantage bell (2), upper roots (3), root ledge (4), trunk bells (5, 6),
  // the bough switch (7), the court bells (8, 9, 10)
  walk(0, 7300);
  to(7380, 260, 1);
  walk(7520, 7900, vantage, 1);
  to(7980, 370, 2);
  to(8100, 200, 2);
  walk(8300, 10000, undefined, 2);
  to(10050, 300, 2);
  walk(10220, 12980, up1, 2);
  to(13150, 360, 2);
  walk(13320, 15400, up2, 2);
  to(15600, 200, 3);
  walk(15700, 17400, undefined, 3);
  to(17560, 180, 3);
  to(17780, 290, 3);
  walk(17980, 18150, rootLedge, 3);
  to(18300, 100, 4);
  walk(18400, 21650, undefined, 4);
  to(21700, 400, 4);
  to(21760, 760, 4);
  to(21900, 720, 4);
  to(21830, 900, 4);
  to(21830, 1080, 4);
  walk(21750, 20300, t2, 4);
  walk(20400, 21750, t2, 5);
  to(21990, 1250, 5);
  walk(22120, 22250, t3, 5);
  to(22250, 1700, 5);
  to(22100, 1880, 5);
  walk(21900, 20300, t4, 5);
  walk(20400, 21900, t4, 6);
  to(22100, 1600, 6);
  walk(22200, 23300, t3, 6);
  to(23330, 1800, 6);
  walk(23520, 23780, undefined, 6);
  walk(23820, 26980, bough1, 6);
  to(27150, 1800, 6);
  walk(27320, 30480, bough2, 6);
  to(30800, 1730, 6);
  walk(31120, 32300, bough3, 6);
  walk(32400, 33980, bough3, 7);
  to(34200, 1720, 7);
  walk(34420, 37980, bough4, 7);
  walk(38050, 40800, undefined, 7);
  to(40900, 1900, 7);
  walk(41070, 41480, sideTier, 7);
  to(41600, 2000, 8);
  walk(41700, 44000, undefined, 8);
  to(44200, 2080, 8);
  walk(44520, 46500, undefined, 9);
  walk(46600, 50400, undefined, 10);
  k.finishGuided(50400);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(10500, 15260, 2380);
  b.squeeze(18660, 21310, 1320);
  b.squeeze(25640, 30800, 2580);
  b.squeeze(34680, 38950, 2140);
  // knolls in the longest level runs (final x, after the squeezes): the ground climbs and drops
  b.knoll(25560, 1800);
  b.knoll(27153, 1800);
  // low steps to hop over where the floor is pieced together (final x, after the squeezes)
  b.step(28530, 1658);
  b.step(29790, 1660);
  return b.build();
}
