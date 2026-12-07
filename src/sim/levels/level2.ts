import { LevelBuilder } from './builder';

// Level 2: Lava Ridge. Sunset over a smoking volcano; lava pools split the ground and the
// Strawberry King now slams the ground hard enough to send out shockwaves.
export function level2() {
  const b = new LevelBuilder({
    id: 2,
    name: 'Strawblaze Volcano',
    subtitle: 'Run fast and mind the lava',
    theme: 'ridge',
    length: 8200,
    enemySpeed: 70,
    seed: 2202,
  });

  b.terrain(
    [
      [0, 900],
      [1000, 1520],
      [1640, 2120],
      [2260, 2920],
      [3070, 3520],
      [3750, 4320],
      [4440, 5000],
      [5300, 5900],
      [6040, 8200],
    ],
    'lava',
  );
  b.spawn(140);
  b.checkpoint(2700);
  b.checkpoint(4630);

  b.sign(640, 'lava');
  b.coinArc(870, 1030, 50, 90, 4);

  b.enemy('strawberry', 1280);
  b.rock(1380, 60, 48);
  b.coinArc(1490, 1670, 50, 100, 4);

  b.plat(1780, 110, 160);
  b.coinRow(1810, 160, 3);
  b.enemy('strawberry', 1900);
  b.enemy('strawberry', 2040, 0, 1);
  b.coinArc(2090, 2290, 50, 110, 5);

  b.rock(2420, 70, 66);
  b.plat(2560, 140, 180);
  b.enemy('strawberry', 2620, 140);
  b.coinRow(2580, 190, 4);
  b.enemy('strawberry', 2800);
  b.coinArc(2890, 3100, 60, 110, 5);

  b.enemy('strawberry', 3250, 0, 1);
  b.rock(3360, 60, 54);

  // first double jump gap, with an optional stepping stone
  b.sign(3420, 'double');
  b.plat(3585, 90, 100);
  b.coinArc(3500, 3780, 90, 150, 6);

  b.enemy('strawberry', 3900);
  b.plat(3980, 120, 170);
  b.plat(4180, 220, 140);
  b.coin(4250, 270);
  b.coin(4250, 310);
  b.enemy('strawberry', 4120);
  b.coinArc(4290, 4470, 60, 100, 4);

  b.enemy('strawberry', 4620);
  b.rock(4720, 80, 72);
  b.enemy('strawberry', 4880);

  // the wide pool: a floating ledge in the middle
  b.plat(5090, 70, 120);
  b.coinRow(5110, 120, 3);
  b.plat(5160, 230, 90);
  b.heart(5205, 300);

  b.enemy('strawberry', 5450);
  b.plat(5520, 120, 150);
  b.enemy('strawberry', 5560, 120, 1);
  b.enemy('strawberry', 5760);
  b.coinArc(5870, 6070, 60, 110, 5);

  b.rock(6240, 70, 56);
  b.enemy('strawberry', 6400);
  b.plat(6380, 130, 150);
  b.coinRow(6400, 180, 3);

  b.sign(6560, 'boss');
  b.arena(6700, 7600);
  b.boss({ kind: 'strawberry', name: 'Speedy Strawberry Triplets', x: 7320, hp: 5, shockwaves: true, speedScale: 1 });
  b.goal(7850);
  return b.build();
}
