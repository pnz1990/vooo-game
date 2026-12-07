import { LevelBuilder } from './builder';

// Level 1: Sunny Meadow. A gentle, continuous meadow that teaches running, jumping,
// double jumping and stomping, ending with the Strawberry King.
export function level1() {
  const b = new LevelBuilder({
    id: 1,
    name: 'Berry Island',
    subtitle: 'Jan the Giant Strawberry is waiting',
    theme: 'meadow',
    length: 7500,
    enemySpeed: 62,
    seed: 1101,
  });

  b.terrain([[0, 7500]], 'pit');
  b.spawn(140);
  b.checkpoint(2400);
  b.checkpoint(4800);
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

  b.rock(1420, 80, 70);
  b.coinArc(1380, 1560, 100, 70, 4);
  b.enemy('strawberry', 1690);

  // stairs
  b.plat(1780, 100, 150);
  b.plat(1990, 190, 150);
  b.coinRow(2020, 240, 3);

  // double jump lesson
  b.sign(2250, 'double');
  b.block(2420, 150, 178);
  b.coinRow(2445, 222, 3);
  b.coinRow(2392, 80, 1);
  b.coinRow(2392, 130, 1);
  b.coinRow(2392, 180, 1);

  b.enemy('strawberry', 2860);
  b.enemy('strawberry', 3100, 0, 1);
  b.rock(3260, 60, 50);

  // floating garden
  b.plat(3420, 115, 160);
  b.plat(3640, 200, 170);
  b.enemy('strawberry', 3700, 200);
  b.plat(3880, 115, 160);
  b.coinArc(3440, 4020, 150, 120, 9);

  // plateau
  b.block(4220, 400, 90);
  b.enemy('strawberry', 4470, 90);
  b.coinRow(4260, 130, 8);

  b.rock(4840, 72, 62);
  b.enemy('strawberry', 5040);

  // a heart for the brave climbers
  b.plat(5180, 120, 150);
  b.plat(5380, 225, 120);
  b.heart(5440, 300);
  b.plat(5580, 120, 150);
  b.coinRow(5210, 165, 3);
  b.coinRow(5610, 165, 3);

  b.enemy('strawberry', 5760);
  b.coinRow(5820, 32, 4);

  // boss arena
  b.sign(5930, 'boss');
  b.arena(6100, 7000);
  b.boss({ kind: 'strawberry', name: 'Jan the Giant Strawberry', x: 6720, hp: 5, speedScale: 0.85 });
  b.goal(7250);
  return b.build();
}
