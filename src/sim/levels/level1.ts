import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 1: Berry Island, where Vooo learns the island's ways: a sunrise meadow of rolling hills;
// the Hollow Hill, whose cave hides a gated vault (its seed switch waits on a cloud island above
// the hill); strawberry fields under a ridge road; the branches of an old canopy; the Waterfall
// Cliff, climbed only on a giant flower that must first be woken; the windy highlands, ending at
// the Garden Gate with two seals to find; and the royal garden where Jan waits.

export function level1() {
  const b = new LevelBuilder({
    id: 1,
    name: 'Berry Island',
    subtitle: 'Jan the Giant Strawberry is waiting',
    theme: 'meadow',
    length: 49400,
    enemySpeed: 62,
    seed: 1101,
  });

  const k = terrainKit(b);
  const { roll, flat, cliff, pit, float, floatRoll, gy, fy, foe, trail, arc, chestAt, to, walk } = k;

  // ================================================================== 1. Sunrise Meadow (0 - 8000)
  b.region(0, 'Sunrise Meadow');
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
  // a bounce mushroom up to the Sky Ledge (just off its left end, so the bounce is not under it)
  b.bouncy(5900, gy(5950) + 50, 100);
  const skyLedge = floatRoll(6050, 6950, 270, 290, 230, 6);
  trail(6080, 6900, 9, 40, skyLedge);
  b.heart(6500, fy(skyLedge, 6500) + 60);
  foe(6650, skyLedge, 1);
  foe(7000);
  trail(7100, 7500, 5);
  b.checkpoint(7900, 30);

  // ================================================================== 2. Hollow Hill (8000 - 16000)
  b.region(8000, 'Hollow Hill', 'A vault in the hill');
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
  // at the foot of the hill, the royal chest with the Acorn Shield, and the pea pods it answers
  chestAt(8250, { item: 'shield' });
  b.sign(8480, 'shield');
  b.plat(8560, 120, 150);
  trail(8600, 8700, 2, 170);
  // over the top
  trail(8900, 10200, 10, 40, hill);
  foe(10150, hill, -1, 'pod');
  foe(11500, hill, 1);
  b.heart(11200, fy(hill, 11200) + 70);
  // an updraft flower on the crown lifts to a cloud island
  b.updraft(11050, fy(hill, 11050), 300);
  const cloudIsland = floatRoll(11220, 12100, 880, 900, 850, 6);
  trail(11260, 12060, 8, 40, cloudIsland);
  trail(12100, 13600, 10, 40, hill);
  foe(12950, hill, -1, 'pod');
  // the cloud island's seed switch opens the vault deep in the cave below
  b.switchGate(11900, fy(cloudIsland, 11900), 12880, -40, 40, 210);
  // the cave's mouth is webbed shut, and so is the passage further in: a brazier burns at the foot
  // of the hill, and an ember carried from it burns through both
  b.brazier(8700, gy(8700));
  b.web(8835, gy(8835), 40, 200);
  b.web(10450, gy(10450), 40, 200);
  // inside: a dark cave with a gated vault at the far end, and a Star Seed in it
  trail(9000, 10200, 8, 30);
  foe(9900, undefined, -1, 'pod');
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
  b.region(16000, 'Strawberry Fields');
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
  b.region(24000, 'The Old Canopy');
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

  // ================================================================== 5. The Waterfall Cliff (32300 - 37600)
  b.region(32300, 'The Waterfall Cliff', 'Wake the flower to climb');
  // a sheer cliff, climbed only on the giant flower at its foot; the flower sleeps until the seed
  // switch on the shelf above the meadow is pressed
  roll(33400, 20, 14, 1);
  flat(34200);
  cliff(700);
  roll(35400, 720, 14, 1);
  flat(35800);
  pit(36040, 720);
  roll(37600, 700, 16, 1);
  b.bouncy(32460, gy(32510) + 50, 100);
  // (low enough for a plain bounce and a double jump: playtest, the seal looked out of reach)
  const shelf = floatRoll(32620, 33300, 290, 290, 255, 0);
  const valve = b.mechanism(34060, 20);
  b.seal(33180, fy(shelf, 33180), valve);
  b.updraft(34060, gy(34060), 700, 110, valve);
  b.waterfall(34230, 712, 16, 84);
  trail(32660, 33100, 4, 40, shelf);
  trail(32400, 34000, 10);
  foe(31900);
  b.heart(34120, 260);
  trail(34300, 35300, 8);
  foe(34900, undefined, 1);
  b.checkpoint(35600, 720);
  arc(35780, 36060, 5, 100);
  trail(36200, 37500, 9);
  foe(36800);

  // ================================================================== 6. The Windy Highlands (37600 - 42800)
  b.region(37600, 'The Windy Highlands', 'The Garden Gate has two seals');
  pit(37860, 700);
  roll(39000, 760, 18, 1);
  pit(39500, 760);
  roll(40700, 720, 14, 1);
  flat(41700);
  pit(41960, 700);
  flat(42900);
  arc(37580, 37900, 5, 100);
  trail(38000, 38900, 7);
  foe(38500, undefined, 1);
  // a long gap: a flower in it lifts you across
  b.updraft(39250, 400, 420);
  float(
    [
      [39170, 400],
      [39330, 400],
    ],
    330,
  );
  for (const x of [39100, 39250, 39400]) b.coin(x, 900);
  trail(39600, 40600, 7);
  foe(40200);
  b.checkpoint(40900, gy(40900));
  // the Garden Gate, and its two seals: one up on the sky ledge, one down on the step in the gap
  float(
    [
      [42200, 1100],
      [42900, 1100],
    ],
    1000,
  );
  const garden = b.gate(42400, 700, 70, 300);
  b.updraft(41100, gy(41100), 420);
  const skyLedge2 = floatRoll(41250, 41650, 1150, 1150, 1090, 0);
  b.seal(41560, fy(skyLedge2, 41560), garden);
  b.starSeed(41300, fy(skyLedge2, 41300) + 100);
  const step = floatRoll(41780, 41900, 580, 580, 540, 0);
  b.seal(41840, fy(step, 41840), garden);
  trail(41000, 41650, 4);
  trail(42550, 42850, 3);

  // ================================================================== 7. The Royal Garden (42900 - 49400)
  b.region(42900, 'The Royal Garden');
  cliff(520);
  flat(43400);
  cliff(340);
  flat(43900);
  cliff(170);
  flat(44400);
  cliff(0);
  flat(49400);
  trail(43000, 43350, 3);
  trail(43450, 43850, 3);
  foe(43700);
  trail(43950, 44350, 3);
  trail(44500, 47400, 16);
  foe(45200);
  foe(46000, undefined, 1);
  b.chest(46600, 0, { heart: true });
  foe(46900);
  b.checkpoint(45600);

  // boss arena
  b.sign(47500, 'boss');
  b.arena(48000, 48900);
  b.boss({ kind: 'strawberry', name: 'Jan the Giant Strawberry', x: 48620, hp: 3, speedScale: 0.85 });
  b.goal(49150);

  // ------------------------------------------------------------------ the main way, for the solver bot
  // (over the Hollow Hill, up the Waterfall Cliff's flower, and round both Garden seals)
  walk(0, 8700);
  walk(8800, 13600, hill);
  walk(13700, 32400);
  to(32510, 300);
  walk(32640, 33200, shelf);
  walk(33400, 34000, undefined, 1);
  to(34060, 400, 1);
  to(34080, 780, 1);
  walk(34300, 39050, undefined, 1);
  to(39250, 800, 1);
  walk(39550, 41000, undefined, 1);
  to(41100, 1000, 1);
  walk(41270, 41560, skyLedge2, 1);
  to(41700, 760, 2);
  to(41840, 600, 2);
  to(42010, 760, 3);
  walk(42100, 49400, undefined, 3);
  k.finishGuided(49400);
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(7450, 8110, 260);
  b.squeeze(23450, 24120, 270);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(410, 2920, 1260);
  b.squeeze(19860, 23400, 1770);
  b.squeeze(25090, 32000, 3460);
  b.squeeze(36050, 39250, 1600);
  b.squeeze(44760, 47600, 1420);
  return b.build();
}
