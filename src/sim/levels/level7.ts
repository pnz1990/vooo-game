import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 7: Marshmallow Mountains. No boss: the mountain is the challenge. Vooo climbs it from the
// foothills to the summit, 3,000 units up.
//
//  A. The Foothills: the Protection Bubble, cushions over a chasm, and the Lodge Gate's two
//     seals: a shelf a spring throws you onto, and the floor of a crevasse a cushion bounces you out of.
//  B. The Cocoa Caves: through the mountain on melting bridges, then down into the cocoa cellar,
//     where a valve wakes the geyser that carries you up the far wall and out onto the cliffs.
//  C. The Spring Cliffs: springs up the ledges, a cushion over a gulf, the cable car, the rope.
//  D. The Summit Ridge: crumbling cornices, and the Summit Gate's two seals (a cushion's shelf
//     and the snow hollow), then the top of the world.
export function level7() {
  const b = new LevelBuilder({
    id: 7,
    name: 'Marshmallow Mountains',
    subtitle: 'The long climb to the summit',
    theme: 'marshmallow',
    length: 46500,
    enemySpeed: 80,
    seed: 7707,
  });
  const k = terrainKit(b, 'mallo');
  b.checkpointsInOrder();
  const { roll, flat, cliff, pit, floatRoll, fy, foe, trail, arc, to, walk } = k;
  const flatLand = (x0: number, x1: number, y: number, under = 60) => floatRoll(x0, x1, y, y, y - under, 0);

  // ================================================================== A. The Foothills (0 - 11000)
  b.region(0, 'The Foothills', 'Two seals for the Lodge Gate');
  b.spawn(140);
  b.chest(250, 0, { item: 'bubble' });
  flat(1800);
  roll(2600, 200, 0);
  flat(3400);
  cliff(400);
  flat(4600);
  pit(5000, 400);
  flat(6000);
  cliff(600);
  flat(7800);
  cliff(360);
  flat(8600);
  cliff(600);
  flat(11000);
  trail(500, 1700, 7);
  foe(1300);
  b.checkpoint(1500, 0);
  trail(2700, 3300, 4);
  arc(3300, 3500, 3, 120);
  b.checkpoint(3700, 400);
  foe(4200, undefined, 1);
  b.sign(4500, 'jump', 400);
  b.bouncy(4800, 380, 120);
  arc(4560, 5040, 6, 220);
  trail(5100, 5900, 5);
  // the spring shelf: the first seal
  b.spring(6250, 600);
  const shelfA = flatLand(6380, 6900, 960);
  const lodgeGate = b.gate(10600, 600, 60, 380);
  b.seal(6820, 960, lodgeGate);
  trail(6420, 6720, 3, 40, shelfA);
  b.checkpoint(7200, 600);
  // the crevasse: the second seal, and a cushion to bounce out on
  b.seal(8020, 360, lodgeGate);
  b.bouncy(8460, 384, 110);
  trail(7850, 8300, 4);
  b.heart(8200, 470);
  trail(8700, 10400, 9);
  foe(9600);
  // high over the foothills, a crag only Wind Boots reach
  const cragA = flatLand(9100, 9300, 880, 40);
  b.starSeed(9200, 970);

  // ================================================================== B. The Cocoa Caves (11000 - 22000)
  b.region(11000, 'The Cocoa Caves', 'Wake the cocoa geyser');
  flat(12600);
  pit(13000, 600);
  flat(16000);
  cliff(0, true);
  flat(19000);
  cliff(1300, true);
  flat(22600);
  b.cave(11000, 16000, 1300);
  b.cave(16000, 19000, 1900);
  b.checkpoint(11300, 600);
  trail(11400, 12500, 6);
  foe(12100);
  b.sign(12450, 'crumble', 600);
  b.crumble(12640, 600, 110);
  b.crumble(12830, 600, 110);
  for (const x of [12695, 12885]) b.coin(x, 660);
  trail(13100, 15800, 12);
  foe(14000, undefined, 1);
  foe(15300);
  // the cellar: the valve and the geyser
  const geyserValve = b.mechanism(18800, 0);
  b.seal(17400, 0, geyserValve);
  b.updraft(18800, 0, 1400, 120, geyserValve);
  trail(16200, 17200, 6);
  b.heart(17800, 100);
  trail(17600, 18500, 4);
  b.waterfall(16040, 600, 0, 70, '#b07a52');
  b.checkpoint(19400, 1300);
  trail(19300, 22400, 12);
  foe(20600);
  foe(21800, undefined, 1);

  // ================================================================== C. The Spring Cliffs (22000 - 34000)
  b.region(22000, 'The Spring Cliffs');
  b.spring(22700, 1300);
  cliff(1700);
  flat(24400);
  cliff(1900);
  flat(25600);
  pit(26100, 1900);
  flat(27000);
  pit(28700, 2400);
  flat(30000);
  pit(30480, 2400);
  flat(31800);
  cliff(2600);
  flat(33000);
  cliff(2800);
  flat(36000);
  trail(22950, 24200, 7);
  foe(23700);
  b.checkpoint(25000, 1900);
  trail(24600, 25500, 5);
  b.bouncy(25850, 1880, 120);
  arc(25560, 26140, 6, 240);
  trail(26200, 26900, 4);
  // the cable car up over the gulf
  b.sign(26900, 'raft', 1900);
  b.path(27120, 1920, 28520, 2420, 9, 0, 120, 'cloud');
  b.checkpoint(29000, 2400);
  trail(28800, 29900, 6);
  // an easter egg: a round hen sits on a crag by the cable car's top station. Grab her, jump, and
  // she floats Vooo back out over the gulf to a little isle no jump reaches
  const henPerch = flatLand(28760, 28900, 2550, 40);
  b.hen(28830, fy(henPerch, 28830));
  const henIsle = flatLand(27240, 27500, 2420, 40);
  b.chest(27340, fy(henIsle, 27340), { coins: 20, heart: true });
  for (const x of [27270, 27310, 27440, 27480]) b.coin(x, fy(henIsle, x) + 50);
  // the rope over the second gulf
  b.sign(29900, 'hook', 2400);
  b.swing(30240, 2720, 250, 0.9, 1.8, 0, 96, 'leaf');
  arc(30000, 30480, 5, 200);
  trail(30600, 31700, 6);
  foe(31300);
  // a crag high over the cliffs
  const cragC = flatLand(31100, 31300, 2690, 40);
  b.starSeed(31200, 2780);
  b.checkpoint(32300, 2600);
  trail(32100, 32900, 5);
  trail(33100, 35900, 12);

  // ================================================================== D. The Summit Ridge (34000 - 46500)
  b.region(34000, 'The Summit Ridge', 'Two seals for the Summit Gate');
  pit(36900, 2800);
  flat(38500);
  flat(39800);
  cliff(2550);
  flat(40800);
  cliff(2800);
  flat(42000);
  cliff(3000);
  flat(46500);
  b.checkpoint(34500, 2800);
  foe(35300);
  b.sign(35900, 'crumble', 2800);
  for (const x of [36130, 36380, 36630]) b.crumble(x, 2800, 120);
  for (const x of [36190, 36440, 36690]) b.coin(x, 2860);
  trail(37000, 38300, 7);
  foe(37800, undefined, 1);
  // the cushion's shelf: the first seal
  b.bouncy(38800, 2824, 110);
  const summitGate = b.gate(44000, 3000, 60, 380);
  const shelfD = flatLand(38960, 39360, 3040);
  b.seal(39280, 3040, summitGate);
  trail(39000, 39200, 3, 40, shelfD);
  // the snow hollow: the second seal, and a spring out
  b.seal(40300, 2550, summitGate);
  b.spring(40700, 2550);
  trail(39850, 40250, 4);
  b.heart(40500, 2650);
  b.checkpoint(41200, 2800);
  trail(41000, 41900, 5);
  trail(42100, 43700, 8);
  foe(43000);
  const cragD = flatLand(42600, 42800, 3290, 40);
  b.starSeed(42700, 3380);
  b.checkpoint(44400, 3000);
  trail(44300, 45500, 7);
  b.goal(45800, 3000);

  // ------------------------------------------------------------------ the solver's way
  walk(0, 6150);
  to(6250, 800);
  to(6450, 960);
  walk(6500, 6820, shelfA);
  to(7000, 660, 1);
  walk(7050, 7750, undefined, 1);
  to(7900, 400, 1);
  walk(7950, 8020, undefined, 1);
  walk(8020, 8420, undefined, 2);
  to(8460, 620, 2);
  to(8660, 640, 2);
  walk(8700, 15950, undefined, 2);
  to(16100, 300, 2);
  walk(16150, 17400, undefined, 2);
  walk(17400, 18750, undefined, 3);
  to(18800, 700, 3);
  to(18850, 1360, 3);
  to(19050, 1310, 3);
  walk(19150, 22650, undefined, 3);
  to(22750, 1600, 3);
  to(22950, 1710, 3);
  walk(23050, 25600, undefined, 3);
  to(25850, 2050, 3);
  walk(26150, 27000, undefined, 3);
  to(27120, 1930, 3);
  to(28520, 2430, 3);
  walk(28720, 30000, undefined, 3);
  to(30240, 2560, 3);
  walk(30520, 36000, undefined, 3);
  walk(36000, 38700, undefined, 3);
  to(38800, 3000, 3);
  to(39000, 3050, 3);
  walk(39050, 39280, shelfD, 3);
  to(39450, 2830, 4);
  walk(39500, 39780, undefined, 4);
  to(39900, 2560, 4);
  walk(39950, 40300, undefined, 4);
  walk(40300, 40650, undefined, 5);
  to(40700, 2750, 5);
  to(40900, 2810, 5);
  walk(41000, 46500, undefined, 5);
  void [cragA, cragC, cragD, fy, roll];
  k.finishGuided(46500);
  // (a mallo on the foothill climb, one in the long cliff-top walk, so neither is empty)
  foe(2750);
  foe(33550);
  // a briar cage beside the path: a heart chest only the Thorn Sword opens
  b.briarCage(10400, k.gy(10400));
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(1750, 3750, 960);
  b.squeeze(19450, 20150, 280);
  b.squeeze(24150, 25150, 400);
  b.squeeze(27570, 28250, 270);
  b.squeeze(32250, 34850, 1040);
  b.squeeze(41130, 42150, 410);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(8930, 15760, 3420);
  b.squeeze(34900, 38470, 1790);
  b.squeeze(42330, 44800, 1240);
  // knolls in the longest level runs (final x, after the squeezes): the ground climbs and drops
  b.knoll(12495, 0);
  b.knoll(16177, 1300);
  return b.build();
}
