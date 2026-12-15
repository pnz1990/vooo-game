import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 8: Bubble Bottom Bay. Vooo swims with a stroke on every jump press, sinks slowly, dives
// with down and leaps from the surface. The bay is half dry land, half sea:
//
//  A. Coconut Cove: down the beach into the water; the Reef Gate's tunnel has two seals, one on a
//     sea stack you must leap out of the water onto, one at the bottom of a sunken basin.
//  B. The Kelp Forest: urchin beds, a trench, and the sunken ship, whose Hull Door has a seal on
//     the coral pinnacle the wreck struck and another deep in the hold.
//  C. The Abyss: bottomless trenches in open water and the lighthouse rock between them.
//  D. The Coral Palace: a dry palace on an island: a spring tower and a flooded cistern hold the
//     Palace Gate's seals; behind it, the dive down to King Neptune Sponge's throne room.
export function level8() {
  const b = new LevelBuilder({
    id: 8,
    name: 'Bubble Bottom Bay',
    subtitle: 'Swim the coral kingdom beneath the waves',
    theme: 'bay',
    length: 42500,
    enemySpeed: 70,
    seed: 8808,
  });
  b.water(860);
  const k = terrainKit(b, 'crab');
  b.checkpointsInOrder();
  const { roll, flat, cliff, pit, floatRoll, foe, trail, arc, to, walk } = k;
  const flatLand = (x0: number, x1: number, y: number, under = 60) => floatRoll(x0, x1, y, y, y - under, 0);

  // ================================================================== A. Coconut Cove (0 - 10000)
  b.region(0, 'Coconut Cove', 'Two seals for the Reef Gate');
  cliff(960, true);
  b.spawn(140, 960);
  flat(700);
  roll(2700, 200, 0, 1);
  flat(5600);
  cliff(0);
  flat(6300);
  cliff(200);
  flat(10000);
  trail(250, 650, 3);
  const spire = flatLand(600, 800, 1290, 40);
  b.starSeed(700, 1380);
  b.sign(1000, 'swim', Math.round(k.gy(1000)));
  trail(1100, 2500, 7, 60);
  b.checkpoint(2900, 200);
  foe(3000);
  b.enemy('urchin', 3500, 200);
  trail(2800, 4100, 7, 80);
  // the sea stack: leap out of the water onto it
  const stack = flatLand(4300, 4700, 960, 320);
  const reefGate = b.gate(7300, 200, 60, 200);
  b.seal(4620, 960, reefGate);
  trail(4350, 4550, 3, 40, stack);
  b.enemy('puffer', 5000, 520);
  // the sunken basin
  b.seal(5950, 0, reefGate);
  b.heart(5750, 120);
  trail(5650, 6250, 4, 60);
  // the reef wall and its tunnel (the wall stands 400 out of the water: a leap and a triple jump
  // from the surface top out at about 310 above it, so the tunnel is the only way on)
  const reef = flatLand(7000, 7600, 1260, 860);
  trail(7050, 7550, 5, 50);
  b.checkpoint(8000, 200);
  foe(8600);
  b.enemy('puffer', 9200, 520);
  trail(8200, 9800, 8, 80);

  // ================================================================== B. The Kelp Forest (10000 - 20000)
  b.region(10000, 'The Kelp Forest', 'Two seals for the Hull Door');
  roll(11500, 350, 20, 2);
  flat(12400);
  pit(13100, 300);
  roll(14600, 200, 16, 1);
  flat(20500);
  b.checkpoint(9850, 200);
  trail(10400, 11400, 6, 80);
  foe(11000, undefined, 1);
  for (const x of [11800, 11950, 12100, 12250]) b.enemy('urchin', x, 350);
  arc(11700, 12350, 6, 160);
  b.enemy('puffer', 12750, 480);
  arc(12400, 13100, 6, 200);
  trail(13300, 14500, 6, 80);
  foe(13700);
  b.checkpoint(14900, 200);
  // the sunken ship: its Hull Door has one seal on the coral pinnacle the wreck struck, and one
  // deep in the hold
  const pinnacle = flatLand(14150, 14450, 760, 160);
  // (her deck stands 400 out of the water, out of reach of a leap: the Hull Door is the way through)
  const hull = flatLand(15000, 18000, 1260, 560);
  const hullDoor = b.gate(17950, 200, 60, 500);
  b.seal(14380, 760, hullDoor);
  b.seal(17400, 200, hullDoor);
  trail(15200, 17200, 9, 60);
  b.heart(16300, 300);
  b.checkpoint(18600, 200);
  b.enemy('puffer', 19200, 450);
  trail(18300, 19900, 8, 80);

  // ================================================================== C. The Abyss (20500 - 31000)
  b.region(20500, 'The Abyss', 'Only an anchor presses the Deep Seal');
  pit(21200, 100);
  flat(22200);
  pit(22900, 300);
  roll(24400, 600, 10, 1);
  cliff(960);
  flat(25800);
  cliff(300);
  flat(26500);
  pit(27200, 200);
  flat(28200);
  pit(28900, 100);
  flat(31000);
  b.enemy('puffer', 20850, 520);
  arc(20500, 21200, 6, 240);
  b.checkpoint(21700, 100);
  foe(22000);
  b.enemy('puffer', 22550, 470);
  arc(22200, 22900, 6, 240);
  trail(23200, 24300, 6, 80);
  // the lighthouse rock: dry land in the middle of the abyss
  b.checkpoint(25000, 960);
  trail(24600, 25700, 6);
  const lantern = flatLand(25100, 25300, 1290, 40);
  b.starSeed(25200, 1380);
  // the Deep Seal: a plate up on the lighthouse rock too stiff for Vooo alone, holding shut the
  // Sunken Gate that stands up out of the sea on the far side. The iron anchor that presses it
  // waits on its rack down on the seabed, and with it in his arms Vooo sinks like a stone: no
  // stroke or leap lifts him. Only the vent beside the rock can carry him back up, and it sleeps
  // until its valve is turned
  const sunkenGate = b.gate(26420, 300, 60, 800);
  b.heavySeal(25600, 960, sunkenGate);
  const ventValve = b.mechanism(25900, 300);
  b.seal(26050, 300, ventValve);
  b.updraft(25900, 300, 800, 110, ventValve);
  b.anchor(26250, 300);
  b.enemy('puffer', 26850, 500);
  arc(26500, 27200, 6, 240);
  b.checkpoint(27600, 200);
  foe(28000);
  b.enemy('puffer', 28550, 450);
  arc(28200, 28900, 6, 240);
  trail(29300, 30900, 8, 80);
  foe(30200, undefined, 1);

  // ================================================================== D. The Coral Palace (31000 - 42500)
  b.region(31000, 'The Coral Palace', 'Two seals for the Palace Gate');
  roll(32500, 700, 10, 1);
  cliff(960);
  flat(35000);
  cliff(500);
  flat(35800);
  cliff(960);
  flat(36400);
  pit(36900, 960);
  flat(38400);
  cliff(0);
  flat(42500);
  trail(31200, 32400, 6, 80);
  b.checkpoint(32900, 960);
  foe(33300);
  // the spring tower
  b.spring(33950, 960);
  // (a solid rock tower standing on the floor: the spring is the only way up, and the way on is
  // over the top, past the seal)
  b.rock(34050, 450, 1270 - 960, 960);
  const palaceGate = b.gate(37800, 960, 60, 380);
  b.seal(34420, 1270, palaceGate);
  for (const x of [34140, 34250, 34360]) b.coin(x, 1310);
  const turret = flatLand(34700, 34900, 1600, 40);
  b.starSeed(34800, 1690);
  // the flooded cistern
  b.seal(35400, 500, palaceGate);
  trail(35100, 35700, 4, 60);
  b.heart(35250, 620);
  b.checkpoint(36100, 960);
  b.sign(36300, 'crumble', 960);
  b.crumble(36460, 960, 120);
  b.crumble(36670, 960, 120);
  for (const x of [36520, 36730]) b.coin(x, 1020);
  trail(37000, 37700, 4);
  foe(37300, undefined, 1);
  // the dive to the throne room
  trail(38500, 39400, 5, 120);
  b.checkpoint(39300, 0);
  b.sign(39800, 'boss', 0);
  // the song gate: under the sea it needs a rock lintel down to its top, or it could be swum over
  b.gate(39980, 0, 60, 480, true);
  flatLand(39900, 40120, 1300, 820);
  b.arena(40200, 41400);
  b.boss({ kind: 'sponge', name: 'King Neptune Sponge', x: 40900, hp: 6, speedScale: 1.1 });
  b.goal(41800, 0);

  // ------------------------------------------------------------------ the solver's way
  walk(0, 4200);
  to(4400, 980);
  walk(4450, 4620, stack);
  to(4900, 600, 1);
  walk(5000, 5950, undefined, 1);
  walk(5950, 14000, undefined, 2);
  to(14200, 780, 2);
  walk(14250, 14380, pinnacle, 2);
  to(14600, 400, 3);
  walk(14700, 17400, undefined, 3);
  walk(17400, 26050, undefined, 4);
  // (the Deep Seal: the vent's valve, the anchor (carried counts), up the vent, onto the plate)
  walk(26050, 26250, undefined, 5);
  to(25900, 320, 6);
  to(25900, 1060, 6);
  to(25650, 960, 6);
  walk(25650, 32450, undefined, 7);
  to(32600, 980, 7);
  walk(32700, 33900, undefined, 7);
  to(33950, 1200, 7);
  to(34100, 1280, 7);
  to(34200, 1280, 7);
  to(34420, 1280, 7);
  to(34650, 980, 8);
  walk(34700, 34950, undefined, 8);
  to(35100, 620, 8);
  walk(35150, 35400, undefined, 8);
  walk(35400, 35750, undefined, 9);
  to(35850, 980, 9);
  walk(35950, 42500, undefined, 9);
  void [spire, reef, hull, lantern, turret];
  k.finishGuided(42500);
  // a puffer in the shallows down the beach, and one over the abyss
  b.enemy('puffer', 2000, Math.round(Math.min(k.gy(2000) + 200, 700)));
  b.enemy('puffer', 31700, Math.round(Math.min(k.gy(31700) + 220, 700)));
  // a briar cage beside the path: a heart chest only the Thorn Sword opens
  b.briarCage(19800, k.gy(19800));
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(1450, 2550, 830);
  b.squeeze(15450, 16950, 600);
  b.squeeze(23350, 24650, 570);
  b.squeeze(30650, 32850, 1650);
  return b.build();
}
