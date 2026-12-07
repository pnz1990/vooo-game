import { LevelBuilder } from './builder';

// Level 5: Banana Factory. A warm, humming factory full of conveyors, sticky syrup,
// slippery peels, spinning slicers, swinging hooks and rolling barrels. The Banana Boss waits at the end.
export function level4() {
  const b = new LevelBuilder({
    id: 4,
    name: 'Banana Factory Mayhem',
    subtitle: 'Bannamageddon runs the line',
    theme: 'factory',
    length: 7800,
    enemySpeed: 76,
    seed: 5505,
  });

  b.terrain(
    [
      [0, 760],
      [880, 1500],
      [1640, 2300],
      [2460, 3100],
      [3280, 3900],
      [4330, 4900],
      [5060, 5600],
      [5760, 7800],
    ],
    'pit',
  );
  b.spawn(140);
  b.checkpoint(2000);
  b.checkpoint(5300);

  // sticky start
  b.sign(300, 'syrup');
  b.syrup(380, 540);
  b.coinRow(400, 32, 3);
  b.enemy('banana', 620, 0, 1);
  b.coinArc(730, 910, 50, 100, 4);

  // a conveyor that pushes back
  b.conveyor(960, 100, 260, -80);
  b.coinRow(990, 150, 5);
  b.enemy('banana', 1150);
  b.sign(1240, 'peel');
  b.peel(1330);
  b.coinArc(1470, 1670, 50, 100, 4);

  // barrels tumbling off the upper belt
  b.sign(1700, 'barrel');
  b.conveyor(1820, 160, 380, -100);
  b.barrels(2180, 160, -1, 3.4, 0.4);
  b.coinRow(1860, 210, 6);
  b.enemy('banana', 2050);
  b.coinArc(2270, 2490, 60, 110, 5);

  // slicers between the platforms
  b.sign(2520, 'saw');
  b.plat(2600, 120, 140);
  b.slicer(2790, 190, 34, 2.0, 2.0, 0);
  b.plat(2860, 120, 140);
  b.enemy('banana', 2700);
  b.enemy('banana', 2990, 0, 1);
  b.coinRow(2620, 170, 3);
  b.coinRow(2880, 170, 3);
  b.slicer(3190, 190, 34, 1.8, 2.2, 1.0);
  b.coinArc(3070, 3310, 60, 100, 5);

  // syrup flats with a peel ambush
  b.syrup(3360, 3500);
  b.enemy('banana', 3450);
  b.plat(3560, 130, 160);
  b.coinRow(3580, 180, 3);
  b.peel(3660);
  b.enemy('banana', 3780, 0, 1);

  // the hook swing over the big machinery pit
  b.sign(3840, 'hook');
  b.swing(4115, 330, 280, 0.55, 1.55, 0, 100);
  b.coinArc(3930, 4300, 110, 90, 8);

  // ground conveyor and a floor saw
  b.conveyor(4380, 24, 320, 90);
  b.enemy('banana', 4520, 24);
  b.slicer(4800, 44, 30, 1.6, 1.8, 0.5);
  b.coinArc(4740, 4860, 70, 90, 3);
  b.coinArc(4880, 5080, 60, 100, 4);

  // crumbling crates up to a heart
  b.crumble(5150, 100, 90);
  b.crumble(5300, 190, 90);
  b.plat(5450, 260, 100);
  b.heart(5500, 330);
  b.enemy('banana', 5220);
  b.enemy('banana', 5480, 0, 1);
  b.coinRow(5170, 150, 2);
  b.coinRow(5320, 240, 2);
  b.coinArc(5580, 5780, 60, 100, 4);

  // last stretch
  b.syrup(5900, 6040);
  b.enemy('banana', 6150);
  b.peel(6100);
  b.enemy('banana', 6250, 0, 1);
  b.coinRow(6000, 32, 3);
  b.sign(6400, 'boss');

  b.arena(6500, 7400);
  b.boss({ kind: 'banana', name: 'Bannamageddon', x: 7100, hp: 10, missiles: true, speedScale: 1 });
  b.goal(7650);
  return b.build();
}
