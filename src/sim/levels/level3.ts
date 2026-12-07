import { LevelBuilder } from './builder';

// Level 3: Cherry Sky Showdown. Lantern-lit orchard islands above the clouds. Hopping Cherry Bombs
// pop when they touch Vooo, drifting leaf rafts carry him across glowing ponds, and halfway through
// a royal chest holds the Slingshot: the very next gulf can only be crossed by ringing a bell
// with it, which summons a cloud bridge.
export function level3() {
  const b = new LevelBuilder({
    id: 3,
    name: 'Cherry Sky Showdown',
    subtitle: 'Bouncing bombs above the clouds',
    theme: 'grove',
    length: 8600,
    enemySpeed: 74,
    seed: 3303,
  });

  b.terrain(
    [
      [0, 1000],
      [1130, 1700],
      [2160, 2800],
      [3360, 3600],
      [3760, 4300],
      [4820, 5600],
      [5770, 6400],
      [6620, 8600],
    ],
    'lava',
  );
  b.spawn(140);
  b.checkpoint(2400);
  b.checkpoint(5200);

  b.enemy('cherry', 760, 0, 1);
  b.coinRow(560, 32, 3);
  b.coinArc(970, 1160, 50, 100, 4);

  b.plat(1260, 120, 160);
  b.enemy('cherry', 1300, 120, 1);
  b.enemy('cherry', 1560);
  b.coinRow(1280, 170, 3);

  // first raft over the long pond
  b.sign(1600, 'raft');
  b.path(1780, 4, 2080, 4, 5.2, 0, 120, 'leaf');
  b.coinRow(1790, 70, 7, 46);
  b.plat(1880, 200, 100);
  b.coin(1930, 250);

  // the Slingshot: a royal chest just past the lantern, then a gulf only a cloud bridge can span
  b.chest(2470, 0, { item: 'slingshot' });
  b.rock(2580, 64, 60);
  b.plat(2620, 150, 140);
  b.coinRow(2640, 200, 3);
  b.bell(3080, 250, 2800, 3360, 0);
  b.coinRow(2880, 40, 9, 54);

  b.enemy('cherry', 3460, 0, 1);
  b.coinArc(3570, 3790, 60, 110, 5);

  b.rock(3900, 70, 70);
  b.enemy('cherry', 4100);
  b.coinRow(4000, 32, 3);

  // vertical drifting leaves
  b.path(4380, 10, 4380, 150, 4.2, 0, 110, 'leaf');
  b.path(4580, 150, 4580, 10, 4.2, 0, 110, 'leaf');
  b.plat(4720, 120, 90);
  b.coinArc(4330, 4780, 120, 110, 8);

  b.enemy('cherry', 5000);
  b.plat(5060, 120, 170);
  b.enemy('cherry', 5100, 120, 1);
  b.plat(5290, 230, 120);
  b.heart(5350, 300);
  b.enemy('cherry', 5380);
  b.coinRow(5080, 170, 3);
  b.coinArc(5570, 5800, 60, 110, 5);

  b.enemy('cherry', 5960);
  b.rock(6080, 60, 50);
  b.enemy('cherry', 6250, 0, 1);
  b.sign(6300, 'double');
  b.coinArc(6390, 6630, 70, 160, 6);

  b.enemy('cherry', 6690);
  b.sign(6870, 'boss');
  b.arena(7000, 7900);
  b.boss({ kind: 'cherry', name: 'Cherry King Pitt', x: 7600, hp: 5, bombs: true, speedScale: 1 });
  b.goal(8150);
  return b.build();
}
