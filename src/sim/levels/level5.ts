import { LevelBuilder } from './builder';

// Level 5: Grape Jungle. A violet rainforest under a glowing canopy. Grape Grumblers curl up and
// roll at Vooo, sticky syrup pools slow him down and vines swing over the gorges. Early on, a
// chest in a sunlit clearing holds the Wind Boots, and from there the jungle climbs: cliff walls
// that only a third jump in mid-air can clear. Grapezilla waits at the end, shaking loose grapes
// every time it lands.
export function level5() {
  const b = new LevelBuilder({
    id: 5,
    name: 'Grape Jungle',
    subtitle: 'Vines, syrup and rolling grapes',
    theme: 'jungle',
    length: 9200,
    enemySpeed: 80,
    seed: 5505,
  });

  b.terrain(
    [
      [0, 1300],
      [1460, 2500],
      [2700, 3900],
      [4150, 4900],
      [5300, 6300],
      [6500, 9200],
    ],
    'pit',
  );
  b.spawn(140);
  b.checkpoint(2900);
  b.checkpoint(5450);

  // the first grumbler shows off its roll on open ground
  b.coinRow(420, 32, 3);
  b.enemy('grape', 900);
  b.syrup(1000, 1220);
  b.coinRow(1030, 60, 4);
  b.coinArc(1260, 1500, 60, 110, 5);

  b.plat(1650, 120, 150);
  b.coinRow(1670, 170, 3);
  b.enemy('grape', 1950);
  b.rock(2150, 70, 60);
  b.coinArc(2440, 2760, 70, 140, 6);
  b.swing(2600, 430, 250, 0.9, 1.9, 0, 96, 'leaf');

  // the clearing: the Wind Boots
  b.chest(3050, 0, { item: 'windBoots' });
  b.sign(3250, 'triple');
  // first wall: too tall for a double jump
  b.block(3420, 200, 300);
  b.coinRow(3440, 330, 4);
  b.coinRow(3360, 200, 1);
  b.enemy('grape', 3750);
  b.coinArc(3850, 4170, 60, 120, 6);

  b.syrup(4250, 4500);
  b.enemy('grape', 4600);
  b.coinRow(4280, 60, 5);

  // a vine gorge
  b.swing(5000, 430, 240, 0.9, 1.8, 0.3, 96, 'leaf');
  b.swing(5200, 430, 240, 0.9, 1.8, 1.3, 96, 'leaf');
  b.coinArc(4880, 5320, 120, 120, 7);

  b.enemy('grape', 5700);
  b.heart(5900, 360);
  b.block(5820, 160, 300);
  b.enemy('grape', 6150, 0, 1);
  b.coinArc(6250, 6530, 60, 120, 5);

  // the stair of cliffs
  b.block(6700, 180, 300);
  b.block(6880, 180, 160);
  b.coinRow(6720, 330, 3);
  b.coinRow(6900, 190, 3);
  b.enemy('grape', 7180);

  b.sign(7300, 'boss');
  b.arena(7450, 8500);
  b.boss({ kind: 'grape', name: 'Grapezilla', x: 8100, hp: 6, speedScale: 1 });
  b.goal(8800);
  return b.build();
}
