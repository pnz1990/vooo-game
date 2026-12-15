import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 9: Challenger Deep. The darkest water in the world: Vooo sinks from the last of the light
// down into the trench, seeing only what he and the creatures of the deep light up. Anglerfish lurk
// with glowing lures and lunge, jellyfish pulse through the passages (never touch one), sniper
// shrimp snap shots from the ledges, and at the bottom the Abyssal Great White Shark is waiting.
//
//  A. The Twilight Shelf: the Lantern Gate's tunnel has two seals: one in a lightless grotto with
//     an anglerfish at its mouth, one on a seamount ringed by jellyfish.
//  B. The Midnight Caves: a long cavern of two lanes, an upper shelf and the floor below, shrimp
//     sniping from the ledges.
//  C. The Abyssal Plain: open black water over trenches, jellyfish swarms, anglers in the dark.
//  D. The Hadal Trench: the Trench Gate (a seal on a ledge high on the wall, one on the floor
//     between the jellyfish), then the shark's lair.
export function level9() {
  const b = new LevelBuilder({
    id: 9,
    name: 'Challenger Deep',
    subtitle: 'The darkest water in the world',
    theme: 'deep',
    length: 41000,
    enemySpeed: 70,
    seed: 9909,
  });
  b.water(2600);
  const k = terrainKit(b, 'shrimp');
  b.checkpointsInOrder();
  const { roll, flat, cliff, pit, floatRoll, fy, trail, arc, to, walk } = k;
  const flatLand = (x0: number, x1: number, y: number, under = 60) => floatRoll(x0, x1, y, y, y - under, 0);
  const fish = (kind: 'angler' | 'jelly', x: number, y: number, dir: 1 | -1 = -1) => b.enemy(kind, x, y, dir);
  const shrimp = (x: number, f?: number) => b.enemy('shrimp', x, Math.round(f === undefined ? k.gy(x + 20) : fy(f, x + 20)), -1);

  // ================================================================== A. The Twilight Shelf (0 - 9000)
  b.region(0, 'The Twilight Shelf', 'Two seals for the Lantern Gate');
  cliff(2000, true);
  b.spawn(140, 2000);
  flat(2600);
  roll(3400, 1800, 0, 1);
  flat(4400);
  cliff(1500);
  flat(4800);
  cliff(1200);
  flat(5600);
  cliff(1500);
  flat(6600);
  cliff(2100);
  flat(6900);
  cliff(1300);
  // the Midnight Caves step down twice; the Abyssal Plain is cut by three trenches; then the drop
  // into the Hadal Trench
  flat(11000);
  cliff(1000);
  flat(14000);
  cliff(700);
  flat(21000);
  pit(21700, 600);
  flat(23500);
  pit(24200, 500);
  roll(26000, 400, 0, 1);
  flat(27500);
  pit(28200, 400);
  flat(32000);
  cliff(0);
  flat(41000);
  b.sign(400, 'swim', 2000);
  trail(300, 2400, 9, 70);
  b.checkpoint(1500, 2000);
  fish('jelly', 2300, 2250);
  trail(2700, 3300, 4, 70);
  b.checkpoint(3900, 1800);
  // the grotto: a lightless dip under a rock lid, an anglerfish at its mouth
  const lid = flatLand(4850, 5400, 1650, 90);
  const lanternGate = b.gate(8500, 1300, 60, 200);
  fish('angler', 4650, 1640, 1);
  b.seal(5200, 1200, lanternGate);
  b.starSeed(4900, 1270);
  trail(4950, 5450, 4, 60);
  // the seamount: a seal on its top, jellyfish drifting round it
  fish('jelly', 6350, 1800);
  fish('jelly', 7150, 1750);
  fish('jelly', 6750, 2350);
  b.seal(6800, 2100, lanternGate);
  arc(6400, 7100, 6, 700, 60);
  b.checkpoint(7600, 1300);
  // the Lantern Gate's tunnel through a reef wall that rises out of the sea
  const reef = flatLand(8200, 8800, 3000, 1500);
  trail(8250, 8750, 4, 60);

  // ================================================================== B. The Midnight Caves (9000 - 20000)
  b.region(9000, 'The Midnight Caves', 'A Truth Pearl shows what the dark hides');
  // (the roof is rock all the way up out of the sea, like the reef wall: no swimming over the top
  // of the caves past the maze and the pearl; its underside is where it always was)
  const roofB1 = flatLand(9000, 14000, 3000, 1300);
  const roofB2 = flatLand(14000, 20000, 3000, 1700);
  b.cave(9000, 20000, 1700);
  b.checkpoint(9500, 1300);
  // a jellyfish drifting in the tunnel just past the Lantern Gate
  fish('jelly', 9150, 1520);
  trail(9300, 10900, 8, 60);
  fish('angler', 10400, 1550);
  const shelf = floatRoll(11500, 13000, 1400, 1400, 1340, 0);
  shrimp(12300, shelf);
  trail(11600, 12900, 7, 50, shelf);
  fish('jelly', 12200, 1100);
  b.starSeed(12600, 1520);
  fish('angler', 13500, 1150, 1);
  b.checkpoint(14600, 700);
  // the Lightless Maze: rocks no eye can see bar the way, standing from the floor and hanging from
  // the roof by turns, and a wall of rock that is not there at all. The Truth Pearl in its clam at
  // the door lends Vooo true sight for a while: the unseen rocks shimmer into view and the false
  // wall fades to a ghost of itself
  b.pearl(15200, 700);
  trail(14800, 15500, 4, 60);
  b.ghostRock(15700, 700, 70, 400);
  b.ghostRock(16300, 900, 70, 400);
  b.ghostRock(16900, 700, 70, 400);
  b.ghostRock(17500, 900, 70, 400);
  for (const [x, y] of [[15735, 1210], [16335, 800], [16935, 1210], [17535, 800]]) b.coin(x, y);
  b.falseWall(18000, 700, 140, 600);
  fish('jelly', 18500, 900);
  b.checkpoint(19200, 700);
  trail(18000, 19900, 8, 60);
  void [roofB1, roofB2];

  // ================================================================== C. The Abyssal Plain (20000 - 31000)
  b.region(20000, 'The Abyssal Plain');
  b.checkpoint(20500, 700);
  fish('jelly', 21350, 1000);
  arc(21000, 21700, 6, 280, 60);
  fish('jelly', 22300, 1250);
  fish('jelly', 22800, 950);
  shrimp(23000);
  trail(21800, 23400, 8, 60);
  fish('angler', 23850, 750);
  arc(23500, 24200, 6, 260, 60);
  fish('angler', 25300, 650, 1);
  trail(24300, 25900, 8, 60);
  b.checkpoint(26800, 400);
  shrimp(27200);
  fish('jelly', 27850, 750);
  arc(27500, 28200, 6, 260, 60);
  fish('angler', 29500, 650);
  trail(28400, 30900, 12, 60);
  b.starSeed(21350, 330);

  // ================================================================== D. The Hadal Trench (31000 - 41000)
  b.region(31000, 'The Hadal Trench', 'Two seals for the Trench Gate');
  b.checkpoint(31500, 400);
  trail(31100, 31900, 4, 60);
  const ledge = flatLand(33500, 33950, 1200);
  const trenchGate = b.gate(35300, 0, 60, 300);
  fish('angler', 33300, 900, 1);
  b.seal(33880, 1200, trenchGate);
  trail(33550, 33800, 3, 40, ledge);
  fish('jelly', 34250, 140);
  fish('jelly', 34800, 200);
  b.seal(34520, 0, trenchGate);
  b.heart(34520, 280);
  const trenchWall = flatLand(35000, 35600, 3000, 2700);
  trail(35050, 35550, 4, 60);
  b.checkpoint(36200, 0);
  shrimp(37000);
  trail(36400, 37700, 6, 60);
  b.sign(37800, 'boss', 0);
  // the song gate, with a rock lintel down to its top so it cannot be swum over
  b.gate(38100, 0, 60, 480, true);
  flatLand(38020, 38240, 3000, 2520);
  b.arena(38400, 39800);
  b.boss({ kind: 'shark', name: 'Abyssal Great White Shark', x: 39300, hp: 7, speedScale: 1.15 });
  b.goal(40300, 0);
  void [lid, reef, trenchWall];

  // ------------------------------------------------------------------ the solver's way
  walk(0, 5200);
  walk(5200, 6550, undefined, 1);
  to(6650, 2220, 1);
  walk(6700, 6800, undefined, 1);
  to(7050, 1750, 2);
  walk(7150, 15550, undefined, 2);
  // (threading the unseen rocks of the Lightless Maze: over, under, over, under)
  to(15735, 1130, 2);
  to(16335, 720, 2);
  to(16935, 1130, 2);
  to(17535, 720, 2);
  walk(17750, 33400, undefined, 2);
  to(33550, 1230, 2);
  walk(33600, 33880, ledge, 2);
  to(34100, 400, 3);
  walk(34200, 34520, undefined, 3);
  walk(34520, 41000, undefined, 4);
  k.finishGuided(41000);
  // a briar cage beside the path: a heart chest only the Thorn Sword opens
  b.briarCage(28800, k.gy(28800));
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(850, 1850, 400);
  b.squeeze(2750, 4200, 700);
  b.squeeze(18950, 20550, 640);
  b.squeeze(25750, 26750, 400);
  b.squeeze(29950, 32850, 1160);
  b.squeeze(35750, 36550, 320);
  return b.build();
}
