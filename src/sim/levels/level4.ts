import { LevelBuilder } from './builder';

// Level 4: Volcano Peak. A moonlit climb along an erupting volcano with crumbling basalt,
// drifting stone rafts and both fruit bosses at once.
export function level4() {
  const b = new LevelBuilder({
    id: 4,
    name: 'Volcano Peak',
    subtitle: 'Two bosses, one brave hero',
    theme: 'peak',
    length: 9000,
    enemySpeed: 78,
    seed: 4404,
  });

  b.terrain(
    [
      [0, 900],
      [1040, 1600],
      [1760, 2300],
      [2760, 3400],
      [3560, 4200],
      [4700, 5400],
      [5560, 6200],
      [6420, 9000],
    ],
    'lava',
  );
  b.spawn(140);

  b.enemy('strawberry', 700, 0, 1);
  b.coinArc(870, 1070, 50, 100, 4);

  b.enemy('cherry', 1200);
  b.plat(1280, 130, 160);
  b.enemy('strawberry', 1320, 130, 1);
  b.enemy('cherry', 1480, 0, 1);
  b.coinRow(1300, 180, 3);
  b.coinArc(1570, 1790, 60, 110, 5);

  b.rock(1900, 70, 64);
  b.enemy('strawberry', 2080);
  b.enemy('cherry', 2220, 0, 1);

  // crumbling bridge over the lava
  b.sign(2200, 'crumble');
  b.crumble(2340, 40, 90);
  b.crumble(2470, 80, 90);
  b.crumble(2600, 40, 90);
  b.coinRow(2360, 90, 2);
  b.coinRow(2490, 130, 2);
  b.coinRow(2620, 90, 2);

  b.enemy('cherry', 2900);
  b.plat(2980, 120, 150);
  b.plat(3180, 220, 140);
  b.enemy('cherry', 3210, 220);
  b.enemy('strawberry', 3300, 0, 1);
  b.coinRow(3200, 270, 3);
  b.coinArc(3370, 3590, 60, 110, 5);

  b.rock(3700, 66, 58);
  b.enemy('strawberry', 3860);
  b.plat(3880, 140, 140);
  b.enemy('cherry', 4050, 0, 1);
  b.coinRow(3900, 190, 3);

  // stone rafts gliding across the big lava lake
  b.path(4280, 16, 4440, 16, 4.0, 0, 110, 'raft');
  b.path(4590, 16, 4590, 150, 4.0, 0.5, 110, 'raft');
  b.coinArc(4250, 4720, 150, 100, 8);
  b.heart(4455, 330);
  b.plat(4410, 250, 90);

  b.enemy('cherry', 4860);
  b.enemy('strawberry', 5000);
  b.rock(5100, 80, 76);
  b.plat(5180, 150, 150);
  b.enemy('cherry', 5210, 150, 1);
  b.enemy('strawberry', 5320, 0, 1);
  b.coinRow(5200, 200, 3);
  b.coinArc(5370, 5590, 60, 110, 5);

  b.enemy('cherry', 5700);
  b.crumble(5820, 120, 100);
  b.crumble(5990, 200, 100);
  b.coinRow(5840, 170, 2);
  b.coinRow(6010, 250, 2);
  b.enemy('strawberry', 6100, 0, 1);
  b.sign(6160, 'double');
  b.coinArc(6190, 6440, 70, 160, 6);

  b.enemy('cherry', 6560);
  b.enemy('strawberry', 6700, 0, 1);
  b.sign(6820, 'boss');
  b.arena(7000, 8000);
  b.boss({ kind: 'cherry', x: 7700, hp: 5, bombs: true, speedScale: 0.9 });
  b.boss({ kind: 'strawberry', x: 7400, hp: 5, speedScale: 0.85 });
  b.goal(8250);
  return b.build();
}
