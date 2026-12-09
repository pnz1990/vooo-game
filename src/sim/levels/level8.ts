import { LevelBuilder } from './builder';

// Level 8: Bubble Bottom Bay. The whole level lies under the sea: Vooo swims with a stroke on
// every jump press, sinks slowly, dives with down and leaps from the surface. Gummy Crabs scuttle
// on the seabed, Puffers blow up into spiky balls, and fields of Sea Urchins must be swum over.
// Rock overhangs make underwater caves, and dark trenches have no bottom. King Neptune Sponge
// rules the coral throne room at the end.
export function level8() {
  const b = new LevelBuilder({
    id: 8,
    name: 'Bubble Bottom Bay',
    subtitle: 'Swim the coral kingdom beneath the waves',
    theme: 'bay',
    length: 9200,
    enemySpeed: 70,
    seed: 8808,
  });

  b.water(860);
  b.terrain(
    [
      [0, 1900],
      [2300, 5200],
      [5650, 9200],
    ],
    'pit',
  );
  b.spawn(140);
  b.route([
    [140, 120],
    [1050, 200],
    [1900, 260],
    [2300, 260],
    [2950, 130],
    [3650, 130],
    [4100, 160],
    [4210, 360],
    [4380, 300],
    [4450, 140],
    [4680, 140],
    [4800, 340],
    [4930, 340],
    [5150, 180],
    [5700, 220],
    [6450, 150],
  ]);

  // the shallows: learn to swim
  b.sign(330, 'swim');
  b.coinRow(420, 120, 3);
  b.coinRow(520, 260, 3);
  b.coinRow(620, 400, 3);
  b.enemy('crab', 900);
  b.block(1080, 180, 120);
  b.coinRow(1100, 170, 3);

  // an urchin field: swim over
  b.enemy('urchin', 1380);
  b.enemy('urchin', 1480);
  b.enemy('urchin', 1580);
  b.enemy('urchin', 1680);
  b.coinArc(1340, 1740, 140, 120, 6);

  // the first trench: no bottom, keep stroking
  b.enemy('puffer', 2100, 260);
  b.coinArc(1920, 2280, 260, 100, 6);

  b.checkpoint(2500);
  b.enemy('crab', 2700);

  // the coral cave: a rock mass rising through the surface, so the only way on is through it
  b.rock(2950, 700, 1100, 260);
  b.coinRow(3000, 60, 12, 50);
  b.enemy('urchin', 3150);
  b.enemy('puffer', 3300, 90);
  b.enemy('urchin', 3480);
  b.enemy('crab', 3600);
  b.heart(3620, 160);

  b.checkpoint(3900);

  // the kelp maze: a pillar to swim over, an overhang to swim under, and another pillar
  b.block(4150, 120, 300);
  b.coinRow(4160, 350, 3, 40);
  b.rock(4450, 220, 1000, 320);
  b.enemy('puffer', 4560, 120);
  b.coinRow(4470, 60, 4, 50);
  b.block(4800, 120, 300);
  b.enemy('crab', 5000);

  // the great trench, guarded by puffers in open water
  b.enemy('puffer', 5330, 300);
  b.enemy('puffer', 5520, 420);
  b.coinArc(5220, 5640, 300, 140, 7);

  b.checkpoint(5850);
  b.enemy('urchin', 6050);
  b.enemy('crab', 6150);

  b.sign(6250, 'boss');
  b.arena(6450, 7650);
  b.boss({ kind: 'sponge', name: 'King Neptune Sponge', x: 7200, hp: 6, speedScale: 1 });
  b.goal(8100);
  return b.build();
}
