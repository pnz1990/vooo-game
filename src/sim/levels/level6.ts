import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 6: Cotton Candy Caverns. A descent, tier by tier, from a cave mouth high on the mountain
// down to Sir Floofalot's throne at its roots. Each tier ends at a sugar-glass gate whose seals
// are found above it or below it.
//
//  A. The Crystal Mouth: a melting bridge over a chasm (fall in, and a seal waits below, with a
//     geyser back up) and a crystal ledge only a marshmallow cushion bounces you onto.
//  B. The Floss Falls: three seals for the Glass Gate: a grotto overhead (a cushion again), the
//     bottom of the Sugar Well (a melting lid, a geyser out) and a shelf at the top of a stair of
//     melting candy.
//  C. The Geode: a sugar sea crossed on drifting crystals to an islet whose switch wakes the
//     geyser up to the geode's rim.
//  D. The Throne Caverns: down to the roots, and Sir Floofalot.

export function level6() {
  const b = new LevelBuilder({
    id: 6,
    name: 'Cotton Candy Caverns',
    subtitle: 'Down through the sugar caves',
    theme: 'caverns',
    length: 50000,
    enemySpeed: 80,
    seed: 6606,
  });
  const k = terrainKit(b, 'lolli');
  b.checkpointsInOrder();
  const { roll, flat, cliff, pit, floatRoll, fy, foe, trail, arc, chestAt, to, walk } = k;
  const flatLand = (x0: number, x1: number, y: number, under = 60) => floatRoll(x0, x1, y, y, y - under, 0);

  // ================================================================== A. The Crystal Mouth (0 - 12200)
  b.region(0, 'The Crystal Mouth', 'Two seals for the first gate');
  cliff(2400, true);
  b.spawn(140, 2400);
  b.sign(300, 'move', 2400);
  flat(900);
  roll(1800, 2440, 14, 1);
  pit(2040, 2440);
  roll(3000, 2400, 12, 1);
  flat(3400);
  pit(4000, 2400);
  roll(5200, 2380, 14, 1);
  flat(6000);
  // the chasm: a melting bridge over it, and down in it a seal and a geyser back up
  cliff(1800);
  flat(7400);
  cliff(2400);
  flat(11800);
  flat(12200);
  b.cave(0, 12200, 3400);
  const mouthGate = b.gate(11800, 2400, 60, 380);
  trail(400, 1700, 8);
  foe(1200);
  arc(1780, 2060, 5, 100);
  trail(2200, 2900, 5);
  b.enemy('floss', 2700, 2560);
  b.sign(3300, 'crumble', 2400);
  for (const x of [3460, 3640, 3820]) b.crumble(x, 2420, 110);
  for (const x of [3515, 3695, 3875]) b.coin(x, 2480);
  trail(4100, 5100, 6);
  foe(4700, undefined, 1);
  b.checkpoint(5700, 2380);
  for (let x = 6000; x < 7400; x += 200) b.crumble(x + 40, 2400, 120);
  b.seal(6700, 1800, mouthGate);
  trail(6100, 6600, 4);
  foe(6400, undefined, 1);
  b.updraft(7300, 1800, 700);
  trail(7500, 8800, 8);
  b.enemy('floss', 8300, 2580);
  // the crystal ledge: a cushion bounces you up to it
  b.bouncy(9000, 2450, 100);
  const ledgeA = flatLand(9150, 9550, 2730);
  b.seal(9450, 2730, mouthGate);
  trail(9200, 9400, 3, 40, ledgeA);
  // higher yet, a crystal only Wind Boots reach
  const crystalA = flatLand(9700, 9920, 3060, 40);
  b.starSeed(9810, 3150);
  trail(9700, 11600, 10);
  foe(10600);
  b.enemy('floss', 11000, 2600);
  b.checkpoint(11300, 2400);

  // ================================================================== B. The Floss Falls (12200 - 26200)
  b.region(12200, 'The Floss Falls', 'Three seals for the Glass Gate');
  cliff(1600);
  flat(13000);
  roll(14000, 1640, 12, 1);
  pit(14260, 1640);
  roll(15400, 1600, 12, 1);
  flat(19400);
  // the Sugar Well: a melting lid, a seal at the bottom, a geyser out
  cliff(900, true);
  flat(20200);
  cliff(1600, true);
  flat(21600);
  roll(24000, 1600, 10, 2);
  flat(26200);
  b.cave(12200, 26200, 2600);
  b.waterfall(12240, 2400, 1600, 80, '#ffb6e6');
  b.waterfall(20230, 1600, 900, 70, '#ffb6e6');
  b.waterfall(14120, 2560, 1500, 60, '#d8b8ff');
  const glassGate = b.gate(25800, 1600, 60, 380);
  b.checkpoint(12600, 1600);
  trail(12500, 13900, 8);
  foe(13300);
  arc(13980, 14280, 5, 100);
  b.enemy('floss', 14800, 1780);
  trail(14400, 15300, 6);
  foe(15000, undefined, 1);
  // the grotto overhead
  b.bouncy(16500, 1650, 100);
  const grotto = floatRoll(16650, 17650, 1950, 1950, 1890, 8);
  b.seal(17550, Math.round(fy(grotto, 17550)), glassGate);
  trail(16700, 17450, 5, 40, grotto);
  b.enemy('floss', 17200, 2120);
  trail(17800, 19300, 8);
  foe(18600, undefined, 1);
  b.sign(19250, 'crumble', 1600);
  for (let x = 19400; x < 20200; x += 100) b.crumble(x, 1600, 100);
  b.seal(20100, 900, glassGate);
  b.heart(19850, 1000);
  b.updraft(19520, 900, 820);
  b.checkpoint(20700, 1600);
  trail(20400, 21500, 7);
  foe(21200);
  // the melting stair up to the shelf
  b.crumble(22000, 1720, 110);
  b.crumble(22220, 1840, 110);
  b.crumble(22440, 1950, 110);
  const shelf = flatLand(22600, 23100, 2060);
  b.seal(23000, 2060, glassGate);
  trail(22640, 22950, 3, 40, shelf);
  const crystalB = flatLand(23250, 23450, 2390, 40);
  b.starSeed(23350, 2480);
  trail(23300, 25500, 10);
  foe(24200, undefined, 1);
  b.enemy('floss', 24800, 1800);
  b.checkpoint(25300, 1600);

  // ================================================================== C. The Geode (26200 - 38500)
  b.region(26200, 'The Geode', 'Wake the geyser');
  cliff(800);
  flat(28000);
  pit(29400, 800);
  flat(30200);
  pit(31600, 800);
  flat(33200);
  cliff(1500);
  flat(36000);
  roll(38500, 0, 20, 1);
  b.cave(26200, 36000, 2200);
  b.checkpoint(26600, 800);
  trail(26500, 27900, 8);
  foe(27300);
  b.sign(27850, 'raft', 800);
  b.path(28150, 820, 29250, 820, 5, 0, 120, 'cloud');
  b.enemy('floss', 27600, 1000);
  trail(29500, 30100, 4);
  const geyserValve = b.mechanism(33000, 800);
  b.seal(30000, 800, geyserValve);
  b.path(30350, 820, 31450, 820, 5, 0, 120, 'cloud');
  trail(31700, 32900, 7);
  foe(32400, undefined, 1);
  b.updraft(33000, 800, 800, 110, geyserValve);
  b.checkpoint(33600, 1500);
  trail(33400, 35800, 12);
  foe(34600);
  b.enemy('floss', 35200, 1700);
  const crystalC = flatLand(34400, 34620, 1830, 40);
  b.starSeed(34510, 1920);
  chestAt(35600, { coins: 20 });

  // ================================================================== D. The Throne Caverns (38500 - 50000)
  b.region(38500, 'The Throne Caverns', 'A gliding crystal and a song of five notes open the Throne Door');
  flat(40200);
  pit(40460, 0);
  flat(42000);
  pit(42800, 0);
  flat(44400);
  pit(44660, 0);
  flat(50000);
  b.cave(36000, 50000, 1400);
  b.checkpoint(39000, 0);
  // the long slide down into the throne caverns: hoppers on the way, and a coin arc
  b.enemy('floss', 36700, Math.round(k.gy(36700) + 130));
  arc(37000, 37400, 5, 120);
  b.enemy('floss', 37800, Math.round(k.gy(37800) + 130));
  b.enemy('floss', 38700, Math.round(k.gy(38700) + 150));
  trail(38700, 40100, 8);
  foe(39600);
  arc(40180, 40480, 5, 100);
  trail(40600, 41900, 7);
  b.enemy('floss', 41300, 200);
  foe(41700, undefined, 1);
  for (const x of [42020, 42280, 42540]) b.crumble(x, 40, 110);
  for (const x of [42075, 42335, 42595]) b.coin(x, 100);
  trail(42900, 43100, 3);
  trail(43300, 44300, 5, 140);
  b.enemy('floss', 44100, 180);
  arc(44380, 44680, 5, 100);
  b.checkpoint(45300, 0);
  trail(44800, 47800, 14);
  foe(46200);
  foe(47200, undefined, 1);
  b.heart(46800, 120);
  // the Hall of Echoes: five silver notes are one song, opening the Throne Door. Once the first
  // rings, each next one must follow within a few seconds or the song fades and all come back:
  // one on the path, three up a stair of crystal shelves, the last a leap from the floor
  const throneDoor = b.gate(47900, 0, 60, 380);
  // the Glass Floor, before the hall: a stiff plate Vooo is too light for, and beyond it a crystal
  // block on glassy rails. One shove sends it gliding until something stops it: get past it, and
  // send it back the way he came, to drop into the plate (the Throne Door's sixth seal)
  b.heavySeal(43150, 0, throneDoor);
  b.slideBlock(43800, 0, 43150 - 38, 44250);
  b.plat(46250, 200, 120);
  b.plat(46520, 400, 120);
  b.plat(46790, 600, 120);
  b.note(46000, 60, throneDoor);
  b.note(46310, 290, throneDoor);
  b.note(46580, 490, throneDoor);
  b.note(46850, 690, throneDoor);
  b.note(47500, 220, throneDoor);
  b.sign(48100, 'boss');
  b.arena(48500, 49500);
  b.boss({ kind: 'floof', name: 'Sir Floofalot', x: 49200, hp: 6, speedScale: 1.1 });
  b.goal(49750);

  // ------------------------------------------------------------------ the solver's way
  walk(0, 5950);
  to(6100, 1800);
  walk(6200, 6700);
  walk(6700, 7250, undefined, 1);
  to(7300, 2300, 1);
  to(7450, 2400, 1);
  walk(7550, 8900, undefined, 1);
  to(9050, 2600, 1);
  to(9200, 2730, 1);
  walk(9250, 9450, ledgeA, 1);
  to(9650, 2420, 2);
  walk(9750, 12150, undefined, 2);
  to(12250, 1600, 2);
  walk(12350, 16400, undefined, 2);
  to(16550, 1800, 2);
  to(16700, 1950, 2);
  walk(16750, 17550, grotto, 2);
  to(17750, 1620, 3);
  walk(17850, 19350, undefined, 3);
  to(19500, 1200, 3);
  walk(19550, 20100, undefined, 3);
  walk(20100, 19520, undefined, 4);
  to(19520, 1500, 4);
  to(19380, 1600, 4);
  to(19800, 1600, 4);
  walk(20250, 21900, undefined, 4);
  to(22050, 1720, 4);
  to(22270, 1840, 4);
  to(22490, 1950, 4);
  walk(22650, 23000, shelf, 4);
  to(23180, 1620, 5);
  walk(23300, 27900, undefined, 5);
  to(28150, 820, 5);
  to(29250, 820, 5);
  walk(29450, 30000, undefined, 5);
  to(30350, 820, 6);
  to(31450, 820, 6);
  walk(31650, 33000, undefined, 6);
  to(33000, 1400, 6);
  to(33300, 1500, 6);
  walk(33400, 44000, undefined, 6);
  // (past the crystal block; sent back onto its plate it is the seventh seal)
  walk(44000, 46050, undefined, 7);
  // (each silver note taken counts as a seal: up the shelves note by note, then the leap, then
  // through the door once all five are sung)
  to(46310, 250, 8);
  to(46580, 450, 9);
  to(46850, 650, 10);
  to(47200, 0, 11);
  to(47500, 120, 11);
  walk(47600, 50000, undefined, 12);
  void [crystalA, crystalB, crystalC];
  k.finishGuided(50000);
  // a briar cage beside the path: a heart chest only the Thorn Sword opens
  b.briarCage(21700, k.gy(21700));
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(45110, 45750, 260);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(26600, 29960, 1680);
  b.squeeze(38530, 43500, 2480);
  // knolls in the longest level runs (final x, after the squeezes): the ground climbs and drops
  b.knoll(9993, 2391);
  return b.build();
}
