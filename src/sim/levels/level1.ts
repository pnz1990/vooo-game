import { LevelBuilder } from './builder';

// Level 1: Berry Island. A meadow to explore rather than a corridor: the main path teaches
// running, jumping, double jumping and stomping, while a hollow hill can be crossed over the top
// or through its belly, an old canopy runs high above the lower meadow, and three Star Seeds wait
// off the beaten path for anyone who looks up, looks inside or doubles back.
export function level1() {
  const b = new LevelBuilder({
    id: 1,
    name: 'Berry Island',
    subtitle: 'Jan the Giant Strawberry is waiting',
    theme: 'meadow',
    length: 9600,
    enemySpeed: 62,
    seed: 1101,
  });

  b.terrain([[0, 3000], [3150, 5560], [5700, 9600]], 'pit');
  b.spawn(140);
  b.sign(300, 'move');

  // first hop
  b.rock(560, 64, 44);
  b.coinArc(500, 700, 70, 80, 5);
  b.plat(800, 110, 190);
  b.coinRow(835, 160, 4);

  // first enemy
  b.sign(1010, 'stomp');
  b.enemy('strawberry', 1220);
  b.coinRow(1120, 32, 3);

  // Hollow Hill: a grassy slab with a hollow beneath; over the top or through the belly
  b.plat(1430, 150, 140);
  b.block(1650, 820, 150, 180);
  b.coinRow(1700, 370, 9, 46);
  b.enemy('strawberry', 2100, 330);
  b.heart(2380, 380);
  b.coinRow(1720, 40, 5, 50);
  b.enemy('strawberry', 2000);
  b.starSeed(2430, 100);
  b.plat(2540, 200, 130);
  b.coinArc(2520, 2720, 250, 50, 4);

  b.checkpoint(2780);

  // a first gap, then the double jump
  b.coinArc(2960, 3200, 40, 90, 5);
  b.sign(3260, 'double');
  b.block(3420, 150, 178);
  b.coinRow(3445, 222, 3);
  b.coinRow(3392, 80, 1);
  b.coinRow(3392, 130, 1);
  b.coinRow(3392, 180, 1);

  // the Old Canopy: climb up through the branches and run along the treetops, or stay below
  b.block(3760, 160, 110);
  b.plat(3980, 240, 130);
  b.plat(4170, 360, 130);
  b.plat(4380, 430, 170);
  b.plat(4640, 470, 150);
  b.plat(4900, 430, 170);
  b.plat(5170, 380, 150);
  b.plat(5420, 270, 130);
  b.coinArc(4400, 5300, 470, 70, 12);
  b.heart(4715, 540);
  // high above the canopy, for those who look up
  b.plat(4770, 640, 100);
  b.coinRow(4730, 560, 1);
  b.coinRow(4760, 600, 1);
  b.starSeed(4820, 712);
  // the meadow floor beneath
  b.enemy('strawberry', 4250);
  b.rock(4520, 70, 56);
  b.enemy('strawberry', 4760, 0, 1);
  b.coinRow(4900, 32, 5);
  b.enemy('strawberry', 5250);
  b.coinArc(5500, 5760, 40, 100, 5);

  b.checkpoint(5900);

  // the bramble plateau
  b.block(6150, 420, 90);
  b.enemy('strawberry', 6420, 90);
  b.coinRow(6190, 130, 8);
  b.rock(6760, 72, 62);
  b.enemy('strawberry', 6980);

  // the Lookout: a tall stump; doubling back from its top leads up to a hidden ledge
  b.block(7250, 130, 250);
  b.coinRow(7290, 300, 2);
  b.plat(7060, 420, 120);
  b.plat(6860, 560, 120);
  b.coinRow(7080, 470, 2);
  b.starSeed(6900, 636);
  b.plat(7500, 150, 140);
  b.enemy('strawberry', 7720);
  b.coinRow(7660, 32, 4);

  // boss arena
  b.sign(7880, 'boss');
  b.arena(8100, 9000);
  b.boss({ kind: 'strawberry', name: 'Jan the Giant Strawberry', x: 8720, hp: 5, speedScale: 0.85 });
  b.goal(9250);
  return b.build();
}
