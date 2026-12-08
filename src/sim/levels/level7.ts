import { LevelBuilder } from './builder';

// Level 7: Marshmallow Mountains. No boss: the mountain is the challenge. Vooo climbs from the
// snowy foothills to the summit on spring traps, marshmallow cushions that bounce him back up
// (higher if he holds jump) and narrow ledges, while Jumping Mallos bound about unpredictably.
// The Protection Bubble waits in a chest at the foot of the climb.
export function level7() {
  const b = new LevelBuilder({
    id: 7,
    name: 'Marshmallow Mountains',
    subtitle: 'Springs, cushions and the long climb to the summit',
    theme: 'marshmallow',
    length: 8200,
    enemySpeed: 80,
    seed: 7707,
  });

  b.terrain(
    [
      [0, 2000],
      [2650, 4300],
      [4700, 8200],
    ],
    'pit',
  );
  b.spawn(140);

  // the foothills: the Protection Bubble
  b.coinRow(420, 32, 3);
  b.chest(250, 0, { item: 'bubble' });
  b.enemy('mallo', 900);

  // the first spring up to a high shelf
  b.spring(1130);
  b.plat(1220, 360, 170);
  b.coinRow(1240, 410, 4);
  b.plat(1480, 300, 140);
  b.block(1740, 230, 220);
  b.enemy('mallo', 1850, 220);
  b.coinRow(1760, 270, 3);

  // cushions over the first chasm
  b.bouncy(2080, 60, 120);
  b.bouncy(2340, 90, 120);
  b.coinArc(2060, 2620, 230, 120, 8);

  b.checkpoint(2800);
  b.enemy('mallo', 3050);

  // the first tower: steps, a spring on top and the high road
  b.block(3150, 180, 170);
  b.block(3330, 180, 320);
  b.spring(3420, 320);
  b.plat(3540, 660, 180);
  b.coinRow(3560, 710, 4);
  b.plat(3800, 600, 160);
  b.coinRow(3820, 650, 3);
  b.block(4030, 220, 300);
  b.heart(4140, 360);
  b.enemy('mallo', 3700);

  // a single cushion in the middle of the second chasm
  b.bouncy(4420, 60, 150);
  b.coinArc(4320, 4680, 240, 110, 6);

  b.checkpoint(4850);
  b.enemy('mallo', 5000);

  // the summit climb
  b.block(5120, 200, 160);
  b.spring(5420);
  b.plat(5470, 370, 160);
  b.coinRow(5490, 420, 3);
  b.block(5720, 220, 420);
  b.enemy('mallo', 5820, 420);
  // a cushion below the next ledge: hold jump for the big bounce
  b.bouncy(6020, 300, 130);
  b.plat(6200, 490, 160);
  b.coinRow(6220, 540, 3);
  b.plat(6420, 600, 150);
  b.coinArc(6180, 6600, 680, 60, 5);

  // the summit plateau
  b.block(6650, 1550, 700);
  b.checkpoint(6800, 700);
  b.enemy('mallo', 7100, 700);
  b.enemy('mallo', 7400, 700);
  b.coinRow(7000, 760, 5);
  b.goal(7900, 700);
  return b.build();
}
