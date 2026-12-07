import { LevelBuilder } from './builder';

// Level 6: Cotton Candy Caverns. A soft, glowing underground world of spun sugar and pastel
// crystals. LolliHoppers pogo after Vooo, Cotton Candy Clouds drift close and burst, and the
// candy bridges over the chasms melt away a moment after he lands on them. Sir Floofalot, a
// knight of candy floss, bounds around the last cavern lobbing sticky sugar orbs.
export function level6() {
  const b = new LevelBuilder({
    id: 6,
    name: 'Cotton Candy Caverns',
    subtitle: 'Sugar bridges, crystals and very bouncy lollipops',
    theme: 'caverns',
    length: 9400,
    enemySpeed: 80,
    seed: 6606,
  });

  b.terrain(
    [
      [0, 1500],
      [1760, 2700],
      [2900, 4300],
      [4900, 6000],
      [6260, 9400],
    ],
    'pit',
  );
  b.spawn(140);
  b.checkpoint(3050);
  b.checkpoint(5050);

  // a gentle start: the first LolliHopper on open ground
  b.coinRow(420, 32, 3);
  b.enemy('lolli', 950);
  b.coinArc(1100, 1400, 60, 110, 5);

  // the first melting bridge
  b.sign(1380, 'crumble');
  b.crumble(1545, 70, 90);
  b.crumble(1660, 110, 90);
  b.coinRow(1570, 120, 4, 50);

  b.plat(2000, 130, 150);
  b.coinRow(2020, 180, 3);
  b.enemy('lolli', 2300);
  // the first candy cloud, hanging over the path
  b.enemy('floss', 2550, 120);
  b.coinArc(2560, 2920, 70, 130, 6);

  // a wide cave with a sugar ledge and two hoppers
  b.block(3300, 160, 150);
  b.coinRow(3320, 200, 3);
  b.enemy('lolli', 3650);
  b.enemy('floss', 3900, 140);
  b.plat(3950, 150, 140);
  b.coinRow(3970, 200, 3);
  // high above, only the Wind Boots reach these
  b.coinRow(3330, 380, 3);
  b.heart(4150, 220);

  // the long chasm: a chain of melting bridges
  b.crumble(4360, 70, 90);
  b.crumble(4500, 120, 90);
  b.crumble(4640, 160, 90);
  b.crumble(4790, 110, 90);
  b.coinArc(4350, 4880, 200, 60, 8);

  b.enemy('lolli', 5350);
  b.enemy('floss', 5600, 110);
  b.enemy('lolli', 5800, 0, 1);
  b.crumble(6050, 80, 90);
  b.crumble(6170, 120, 80);
  b.coinRow(6070, 130, 3, 50);

  // the crystal hall: sugar steps and a swarm of clouds
  b.block(6500, 140, 120);
  b.block(6640, 140, 200);
  b.coinRow(6660, 240, 3);
  b.enemy('floss', 6900, 160);
  b.enemy('lolli', 7050);
  b.enemy('floss', 7200, 120);
  b.coinArc(6900, 7300, 70, 120, 6);

  b.sign(7380, 'boss');
  b.arena(7550, 8700);
  b.boss({ kind: 'floof', name: 'Sir Floofalot', x: 8250, hp: 6, speedScale: 1 });
  b.goal(9000);
  return b.build();
}
