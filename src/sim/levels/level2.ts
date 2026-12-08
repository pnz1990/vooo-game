import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 2: Strawblaze Volcano. A long climb across the flanks of a smoking volcano, about eighty
// thousand units in ten regions: ember foothills, a canyon of lava pools under a high rim, basalt
// steps, a lava tube running under a hill (with a gate deep inside), geyser fields where hot vents
// lift you between mesas, a lake of lava crossed on swinging and drifting rocks, the ash ridge
// whose seed switch opens the lava tube's gate, the magma lake's high and low roads, the climb to
// the crater rim, and the caldera where the Speedy Strawberry Triplets wait.
//
// The main way through is always open with running and jumping. The rim road, the tube, the
// vents' high roads, the crater perch and the gated chamber are there to be found.

export function level2() {
  const b = new LevelBuilder({
    id: 2,
    name: 'Strawblaze Volcano',
    subtitle: 'Run fast and mind the lava',
    theme: 'ridge',
    length: 80200,
    enemySpeed: 70,
    seed: 2202,
  });
  const { roll, flat, cliff, lavaPit, float, floatRoll, gy, fy, near, foe, trail, arc, chestAt, finish } = terrainKit(b);

  // ================================================================== 1. Ember Foothills (0 - 8400)
  b.spawn(140);
  b.sign(300, 'move');
  flat(700);
  roll(2300, 40, 24, 1.5);
  b.sign(2100, 'lava', Math.round(gy(2100)));
  lavaPit(2520, 40);
  roll(3800, 90, 26, 1);
  flat(4100);
  b.sign(3960, 'double', 90);
  cliff(230);
  roll(5600, 250, 20, 1.5);
  roll(6800, 30, 18, 1);
  lavaPit(7040, 30);
  roll(7600, 0, 10, 0.5);
  flat(8400);
  trail(800, 2000, 9);
  foe(1500);
  arc(2280, 2560, 5, 100);
  foe(2900);
  trail(2700, 3700, 7);
  // a bounce mushroom up to a basalt shelf
  b.bouncy(3200, Math.round(gy(3250)) + 50, 100);
  const shelf = floatRoll(3350, 4000, 400, 420, 360, 8);
  trail(3400, 3950, 5, 40, shelf);
  b.heart(3700, Math.round(fy(shelf, 3700)) + 70);
  trail(4200, 5500, 9);
  foe(4700);
  foe(5300, undefined, 1);
  trail(5700, 6700, 7);
  foe(6550);
  arc(6780, 7060, 5, 100);
  trail(7200, 7700, 4);
  b.checkpoint(8000);

  // ================================================================== 2. Lava Falls Canyon (8400 - 16400)
  // the low road runs along the canyon floor from pool to pool; a hot vent lifts you to the rim
  roll(9200, -60, 0);
  flat(9500);
  lavaPit(9740, -60);
  roll(10600, -40, 12, 1);
  lavaPit(10960, -40);
  b.crumble(10720, -20, 120);
  roll(12000, -70, 14, 1);
  lavaPit(12230, -70);
  roll(13200, -50, 12);
  lavaPit(13440, -50);
  roll(14600, -20, 16, 1);
  roll(15600, 60, 14, 1);
  flat(16400);
  trail(8600, 9150, 5);
  foe(9300, undefined, 1);
  arc(9480, 9760, 5, 100);
  trail(9900, 10500, 5);
  foe(10200);
  arc(10580, 10980, 6, 120);
  trail(11100, 11900, 6);
  foe(11500, undefined, 1);
  arc(11980, 12250, 5, 100);
  trail(12400, 13100, 6);
  foe(12800);
  arc(13180, 13460, 5, 100);
  trail(13600, 15400, 12);
  foe(14100);
  foe(15000, undefined, 1);
  // the rim road
  b.updraft(9280, -60, 420);
  const rimA = floatRoll(9450, 11000, 330, 350, 290, 14);
  b.plat(11120, 380, 120);
  const rimB = floatRoll(11300, 13000, 360, 340, 300, 14);
  const rimC = floatRoll(13200, 14500, 330, 290, 250, 14);
  trail(9500, 10950, 10, 40, rimA);
  foe(10300, rimA);
  trail(11350, 12950, 10, 40, rimB);
  foe(11800, rimB, 1);
  trail(13250, 14450, 8, 40, rimC);
  foe(13900, rimC);
  // a Star Seed on a perch above the rim, off a bounce mushroom
  b.bouncy(12450, Math.round(fy(rimB, 12500)) + 50, 100);
  const perch = floatRoll(12620, 12900, 640, 640, 610, 0);
  trail(12650, 12870, 3, 40, perch);
  b.starSeed(12880, fy(perch, 12880) + 90);
  b.checkpoint(16100, 60);

  // ================================================================== 3. Basalt Steps (16400 - 24400)
  cliff(170);
  flat(16900);
  cliff(280);
  flat(17500);
  cliff(170);
  flat(18100);
  cliff(300);
  roll(19400, 320, 12);
  lavaPit(19650, 300);
  flat(20400);
  cliff(180);
  flat(21000);
  cliff(60);
  roll(22600, 40, 20, 1);
  lavaPit(22840, 40);
  roll(23600, 20, 10);
  flat(24400);
  trail(16450, 16850, 3);
  trail(16950, 17450, 4);
  foe(17200);
  trail(17550, 18050, 4);
  trail(18150, 19300, 8);
  foe(18700);
  chestAt(19100, { coins: 15 });
  arc(19380, 19670, 5, 100);
  trail(19800, 20350, 4);
  foe(20100, undefined, 1);
  trail(20450, 20950, 4);
  trail(21100, 22500, 10);
  foe(21600);
  foe(22200, undefined, 1);
  arc(22580, 22860, 5, 100);
  trail(23000, 23500, 4);
  b.checkpoint(24100, 20);

  // ================================================================== 4. The Lava Tube (24400 - 32400)
  // the tube runs under a whole hill; its far end is the ground rising, so it has one way in
  roll(25000, 0);
  roll(26600, -40, 10, 1);
  roll(29600, -40, 14, 1.5);
  flat(30400);
  cliff(330);
  roll(31400, 40, 8, 0.5);
  flat(32400);
  const hill = float(
    [
      [25000, 200],
      [25400, 290],
      [25800, 380],
      [26200, 460],
      [26600, 520],
      [27000, 550],
      [27400, 560],
      [27800, 556],
      [28200, 540],
      [28600, 500],
      [29000, 440],
      [29400, 390],
      [29900, 350],
      [30400, 330],
    ],
    170,
  );
  b.cave(25000, 30400, 170);
  b.plat(24760, 120, 150);
  trail(24800, 24900, 2, 170);
  // over the top
  trail(25100, 26400, 10, 40, hill);
  foe(26300, hill);
  foe(27700, hill, 1);
  b.bouncy(27150, Math.round(fy(hill, 27200)) + 50, 100);
  const spire = floatRoll(27350, 27750, 860, 860, 830, 0);
  trail(27380, 27720, 4, 40, spire);
  trail(28300, 30300, 12, 40, hill);
  foe(29200, hill);
  // inside: the glowing tube, a chest, and a gated chamber at the far end
  trail(25300, 26400, 8, 30);
  foe(26100);
  foe(27500, undefined, 1);
  trail(26800, 28200, 10, 30);
  chestAt(28400, { coins: 20 });
  foe(28900);
  b.starSeed(30100, gy(30100) + 104);
  trail(30000, 30300, 3, 30);
  // down the far side
  trail(30500, 31300, 6);
  foe(31800);
  b.checkpoint(32100, 40);

  // ================================================================== 5. Geyser Fields (32400 - 40400)
  roll(33400, 60, 20, 1);
  lavaPit(33640, 60);
  roll(34900, 140, 24, 1);
  lavaPit(35140, 120);
  roll(36200, 120, 20, 1);
  lavaPit(36700, 80);
  b.path(36260, 170, 36640, 170, 3.6, 0, 120, 'raft');
  roll(38000, 40, 26, 1.5);
  lavaPit(38240, 30);
  roll(39600, 0, 16, 1);
  flat(40400);
  b.updraft(32900, Math.round(gy(32900)), 420);
  b.updraft(34400, Math.round(gy(34400)), 420);
  b.updraft(37400, Math.round(gy(37400)), 420);
  // high gem roads ride the hot air between the mesas
  trail(32700, 33350, 5, 240);
  trail(33700, 34850, 8, 240);
  trail(35200, 36150, 7, 240);
  trail(36800, 37900, 8, 240);
  trail(32500, 33300, 6);
  arc(33380, 33660, 5, 100);
  trail(33800, 34800, 7);
  foe(34000);
  arc(34880, 35160, 5, 100);
  trail(35300, 36100, 6);
  foe(35700, undefined, 1);
  arc(36180, 36720, 6, 120, 80);
  trail(36900, 37900, 7);
  foe(37200);
  arc(37980, 38260, 5, 100);
  trail(38400, 39500, 8);
  foe(38800);
  foe(39300, undefined, 1);
  b.checkpoint(40200);

  // ================================================================== 6. Obsidian Crossing (40400 - 48400)
  // a lake of lava, crossed on a swinging rock, a drifting raft and crumbling stones
  flat(41000);
  lavaPit(41500, 0);
  b.swing(41250, 470, 300, 0.75, 1.5, 0, 110, 'hook');
  roll(42000, 30, 8);
  lavaPit(42600, 30);
  b.path(42080, 100, 42520, 100, 3.4, 0, 120, 'raft');
  roll(43200, 60, 10);
  lavaPit(43620, 40);
  b.crumble(43300, 70, 100);
  b.crumble(43470, 80, 100);
  roll(44600, 60, 14);
  lavaPit(44850, 60);
  roll(46000, 20, 16);
  lavaPit(46260, 20);
  roll(47400, 0, 14);
  flat(48400);
  trail(40500, 40950, 4);
  arc(41020, 41480, 6, 150, 60);
  trail(41600, 41950, 3);
  arc(42020, 42580, 7, 120, 70);
  trail(42700, 43150, 4);
  foe(42900);
  arc(43220, 43600, 5, 120, 50);
  trail(43700, 44500, 6);
  foe(44100, undefined, 1);
  arc(44580, 44870, 5, 100);
  trail(45000, 45900, 7);
  foe(45500);
  arc(45980, 46280, 5, 100);
  trail(46400, 47300, 7);
  foe(46900, undefined, 1);
  b.checkpoint(48100);

  // ================================================================== 7. Ash Ridge (48400 - 56400)
  roll(50400, 420, 20, 1);
  roll(53000, 480, 30, 2);
  roll(55000, 0, 14, 1);
  flat(56400);
  trail(48500, 50300, 12);
  for (const x of [49300, 50600, 51200, 52400, 53500, 54400]) foe(x, undefined, x % 2 ? 1 : -1);
  trail(50500, 52900, 16);
  trail(53100, 54900, 12);
  // the seed switch on the crest opens the gate in the lava tube; a burrow beside it leads down
  // into the tube (and back up again)
  b.switchGate(51500, Math.round(gy(51500)), 29700, -40, 40, 210);
  b.burrows(51900, Math.round(gy(51900)), 29250, gy(29250));
  b.checkpoint(56100);

  // ================================================================== 8. Magma Lake (56400 - 64400)
  roll(57000, 0, 0);
  lavaPit(57260, 0);
  roll(58600, 30, 20, 1);
  lavaPit(58850, 30);
  roll(60200, 10, 20, 1);
  lavaPit(60700, 10);
  b.crumble(60340, 40, 100);
  b.crumble(60500, 50, 100);
  roll(62000, 40, 20, 1);
  lavaPit(62250, 40);
  roll(63400, 0, 14, 1);
  flat(64400);
  // the low road
  for (const x of [57600, 58200, 59200, 59800, 61000, 61600, 62800, 63300]) foe(x, undefined, x % 1000 < 500 ? 1 : -1);
  trail(56500, 56950, 4);
  arc(56980, 57280, 5, 100);
  trail(57400, 58500, 8);
  arc(58580, 58870, 5, 100);
  trail(59000, 60100, 8);
  arc(60220, 60680, 6, 120, 60);
  trail(60800, 61900, 8);
  arc(61980, 62270, 5, 100);
  trail(62400, 63300, 6);
  // the high road on floating rocks
  b.bouncy(56700, 50, 100);
  const hr1 = floatRoll(56900, 58400, 300, 320, 260, 18);
  b.plat(58540, 350, 120);
  const hr2 = floatRoll(58800, 60500, 320, 300, 260, 16);
  b.plat(60640, 330, 110);
  const hr3 = floatRoll(60850, 62300, 300, 280, 240, 16);
  trail(56950, 58350, 9, 40, hr1);
  foe(57700, hr1);
  trail(58850, 60450, 10, 40, hr2);
  foe(59700, hr2, 1);
  b.heart(60100, Math.round(fy(hr2, 60100)) + 60);
  trail(60900, 62250, 9, 40, hr3);
  foe(61500, hr3);
  b.checkpoint(64200);

  // ================================================================== 9. Crater Rim (64400 - 72400)
  flat(64800);
  cliff(130);
  flat(65300);
  cliff(260);
  roll(66400, 300, 10);
  cliff(420);
  flat(67000);
  cliff(540);
  roll(68400, 600, 20, 1);
  flat(69400);
  roll(70600, 200, 14, 1);
  roll(71600, 0, 12, 1);
  flat(72400);
  trail(64850, 65250, 3);
  trail(65350, 66300, 7);
  foe(65900);
  trail(66450, 66950, 4);
  trail(67050, 68300, 9);
  foe(67700, undefined, 1);
  trail(68500, 69300, 6);
  foe(69000);
  trail(69500, 71500, 14);
  foe(70300);
  foe(71200, undefined, 1);
  // a vent on the rim lifts you to the highest perch of the volcano
  b.updraft(68100, 600, 400);
  const crown = floatRoll(68300, 68800, 1020, 1020, 990, 0);
  trail(68330, 68770, 4, 40, crown);
  b.starSeed(68760, fy(crown, 68760) + 90);
  b.checkpoint(72100);

  // ================================================================== 10. The Caldera (72400 - 80200)
  roll(73400, 30, 16, 1);
  lavaPit(73640, 30);
  roll(75000, 50, 20, 1);
  lavaPit(75240, 40);
  roll(76400, 0, 12, 1);
  flat(80200);
  trail(72500, 73300, 6);
  foe(72900);
  arc(73380, 73660, 5, 100);
  trail(73800, 74900, 8);
  foe(74300, undefined, 1);
  arc(74980, 75260, 5, 100);
  trail(75400, 76300, 7);
  foe(75900);
  b.chest(77200, 0, { heart: true });
  trail(76600, 78000, 8);
  foe(77700, undefined, 1);
  b.checkpoint(76800);

  // boss arena
  b.sign(78300, 'boss');
  b.arena(78800, 79700);
  b.boss({ kind: 'strawberry', name: 'Speedy Strawberry Triplets', x: 79420, hp: 5, shockwaves: true, speedScale: 1 });
  b.goal(79950);

  // ------------------------------------------------------------------ the main way, for the solver bot
  // (over the lava tube's hill rather than into its dead-end tube)
  finish(80200, (x) => (x >= 25000 && x <= 30300 ? fy(hill, x) : near(x)));
  return b.build();
}
