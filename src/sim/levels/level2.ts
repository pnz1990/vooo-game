import { LevelBuilder } from './builder';
import { terrainKit, type P } from './kit';

// Level 2: Strawblaze Volcano. Not a walk across a volcano but a way *into* one, then over it.
//
//  A. Cinder Slopes: a short scree approach to the mountain's foot. The Smelter Gate into the
//     mountain is held by two seals: one in a cellar under the cinder hill (in by a burrow), one
//     high on the mountain's face (up a hot vent).
//  B. The Magma Halls: a dungeon of three storeys climbed in switchbacks. The lowest hall runs east
//     over lava to a dead vent; its valve is in the nook beyond. The middle hall runs back west,
//     its broken floor dropping you down again if you miss; the top hall runs east to the forge,
//     where a chimney vent leads out onto the mountain. Behind a gate sealed from the hall floor
//     the forge vault keeps a Star Seed. From the chimney you may walk back
//     west over the whole mountain to its summit, and drop down its face to where you began.
//  C. The Steam Shoulder: high on the mountainside, a lava lake crossed on drifting basalt, with a
//     vent up to a mesa, and a basalt step up to the Crown above it.
//  D. The Obsidian Mine: cramped tunnels around a hub. The Crucible Gate needs three seals: one at
//     the end of the upper gallery, one in the sump under the hub, one on a crumbling perch.
//  E. The Crater: up the rim over lava falls, then down into the caldera where the Speedy
//     Strawberry Triplets wait.

export function level2() {
  const b = new LevelBuilder({
    id: 2,
    name: 'Strawblaze Volcano',
    subtitle: 'Into the mountain and over the top',
    theme: 'ridge',
    length: 51400,
    enemySpeed: 70,
    seed: 2202,
  });
  const k = terrainKit(b, 'zoomer');
  b.checkpointsInOrder();
  const { roll, flat, cliff, lavaPit, float, floatRoll, gy, fy, foe, trail, arc, chestAt, to, walk } = k;
  const g = (x: number) => Math.round(gy(x));

  // ================================================================== A. Cinder Slopes (0 - 9000)
  b.region(0, 'Cinder Slopes', 'Two seals for the Smelter Gate');
  b.spawn(140);
  b.sign(300, 'move');
  flat(700);
  roll(1900, -30, 18, 1);
  b.sign(1760, 'lava', g(1760));
  lavaPit(2130, -30);
  roll(3000, 30, 14, 1);
  flat(3300);
  // the fork: a low road over two lava pools, or a bounce up to the basalt shelf above them
  lavaPit(3540, 30);
  roll(4000, 10, 10);
  lavaPit(4250, 10);
  roll(4700, 80, 12, 1);
  flat(4900);
  b.sign(4800, 'double', 80);
  cliff(250);
  roll(5300, 270, 8);
  cliff(400);
  flat(5500);
  // the cinder hill: hollow, with a cellar under its crown
  cliff(0);
  flat(6300);
  cliff(400);
  flat(6500);
  roll(7100, 140, 10, 1);
  roll(7700, 0, 8);
  flat(9900);

  trail(800, 1800, 7);
  foe(1300);
  arc(1880, 2180, 5, 100);
  trail(2300, 2900, 5);
  foe(2700, undefined, 1);
  // low road
  arc(3280, 3560, 5, 100);
  foe(3800);
  arc(3990, 4270, 5, 100);
  // high road: bounce up to the shelf
  b.bouncy(3180, g(3230) + 50, 100);
  const shelf = floatRoll(3330, 4650, 380, 360, 320, 8);
  trail(3380, 4600, 9, 40, shelf);
  b.heart(4400, Math.round(fy(shelf, 4400)) + 70);
  trail(4950, 5250, 3);
  foe(5150, undefined, 1);
  trail(5350, 5480, 2);
  // the cellar: the hill's crown is a lid over it, and a burrow on top leads in
  const lid = float(
    [
      [5500, 400],
      [6330, 400],
    ],
    170,
  );
  b.cave(5500, 6330, 170);
  trail(5600, 6250, 6, 40, lid);
  foe(6000, lid);
  b.burrows(5420, 400, 5620, 0);
  const gateA = b.gate(9150, 0, 70, 300);
  // the cellar's seal is a heavy plate: Vooo is too light for it, but the stone beside the burrow
  // is not. Push it along its groove onto the plate.
  b.heavySeal(6180, 0, gateA);
  b.stone(5700, 0, 5680, 6180 - 38);
  trail(5800, 6050, 4, 130);
  chestAt(5545, { coins: 15 });
  trail(6550, 7000, 4);
  foe(7760);
  trail(7200, 7650, 4);
  // the face of the mountain: a vent up to two ledges, the second with the other seal
  b.updraft(7900, 0, 520);
  const ledge1 = floatRoll(8020, 8380, 560, 560, 500, 0);
  const ledge2 = floatRoll(8460, 8920, 760, 760, 700, 4);
  b.seal(8820, Math.round(fy(ledge2, 8820)), gateA);
  trail(8060, 8340, 3, 40, ledge1);
  trail(8500, 8740, 3, 40, ledge2);
  b.heart(8600, Math.round(fy(ledge2, 8600)) + 70);
  trail(7800, 8000, 2, 120);
  foe(8500);

  // ================================================================== B. The Magma Halls (9000 - 22000)
  b.region(9000, 'The Magma Halls', 'Climb the halls to the forge');
  // The whole mountain from here to 22000 is hollow: a dark hall behind everything up to 1140.
  b.cave(9000, 22000, 1140);
  // the mountain itself: a pillar of rock over the gate, and its great back above the halls
  float(
    [
      [9000, 1140],
      [9700, 1140],
    ],
    300,
  );
  const crest: P[] = [];
  for (let x = 9000; x <= 20600; x += 200) {
    const u = (x - 9000) / 11600;
    crest.push([x, Math.round(1300 + 420 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 18 * Math.sin(x * 0.004))]);
  }
  const back = float(crest, 1140);
  const backEast = floatRoll(20800, 22000, 1420, 1420, 1140, 0);

  // --- the lowest hall, east over lava to the dead vent
  b.checkpoint(9450);
  roll(10000, 0, 6);
  lavaPit(10240, 0);
  roll(11000, 20, 8, 1);
  flat(11450);
  b.sign(11300, 'hook', 20);
  lavaPit(12050, 20);
  b.swing(11640, 290, 130, 0.7, 1.6, 0, 100, 'hook');
  b.swing(11870, 290, 130, 0.7, 1.6, 1.6, 100, 'hook');
  roll(13000, 0, 8, 1);
  b.sign(12850, 'crumble', 0);
  lavaPit(13700, 0);
  b.crumble(13150, 30, 110);
  b.crumble(13400, 40, 110);
  roll(14600, 30, 10, 1);
  roll(15300, 0, 6);
  flat(16100);
  // the east wall of the halls, up to the top storey
  cliff(840);
  flat(16700);
  trail(9600, 9950, 4);
  foe(9800, undefined, 1);
  arc(9990, 10260, 5, 100);
  trail(10400, 10950, 5);
  foe(10700);
  b.coin(11640, 230);
  b.coin(11870, 230);
  trail(12100, 12900, 6);
  foe(12500, undefined, 1);
  arc(13000, 13700, 6, 120);
  trail(13800, 15200, 10);
  foe(14200);
  foe(13900, undefined, 1);
  // the dead vent, and its valve in the nook beyond it
  const valve1 = b.mechanism(15550, 0);
  b.updraft(15550, 0, 500, 110, valve1);
  b.seal(15980, 0, valve1);
  chestAt(15720, { coins: 10 });
  trail(15700, 15950, 3, 70);

  // --- the middle hall, back west; its floor is broken in two places
  const midE = floatRoll(12720, 15350, 420, 420, 300, 0);
  const midW = floatRoll(11420, 12480, 420, 420, 300, 10);
  const midW2 = floatRoll(9700, 11200, 420, 420, 300, 10);
  b.checkpoint(15000, fy(midE, 15000));
  trail(14900, 13000, 12, 40, midE);

  arc(12470, 12730, 5, 90, 40);
  foe(12000, midW);
  trail(12400, 11500, 6, 40, midW);
  arc(11190, 11430, 5, 90, 40);
  trail(11150, 10300, 6, 40, midW2);
  foe(10600, midW2);
  // the vent up to the top hall, at the west end
  b.updraft(9950, Math.round(fy(midW2, 9950)), 520);

  // --- the top hall, east to the forge
  const topW = floatRoll(10200, 13900, 840, 840, 720, 0);
  const topE = floatRoll(14400, 16130, 840, 840, 720, 10);
  b.checkpoint(10500, fy(topW, 10500));
  trail(10700, 13800, 18, 40, topW);

  foe(12600, topW, 1);
  foe(13400, topW);
  b.swing(14150, 1130, 130, 0.75, 1.5, 0.4, 100, 'hook');
  for (const x of [14020, 14150, 14280]) b.coin(x, 1060);
  trail(14500, 16050, 10, 40, topE);
  foe(15300, topE);
  roll(17000, 840, 12, 1);
  roll(18000, 860, 14, 1);
  lavaPit(18240, 860);
  roll(19200, 840, 10, 1);
  flat(22000);
  b.checkpoint(16450, 840);
  trail(16300, 17900, 10);
  foe(17200);
  foe(17800, undefined, 1);
  arc(17980, 18260, 5, 100);
  trail(18400, 19100, 5);
  foe(18800);
  trail(19300, 20500, 8);
  foe(19600, undefined, 1);
  // the forge chimney: a vent up through a gap in the mountain's back, out into the open
  b.updraft(20700, 840, 640);
  // the vault: a seal set in the hall floor opens it (stepped on, first time through: nothing here
  // waits for the slingshot, which is only found on Cherry Sky)
  const vault = b.gate(21280, 840, 60, 300);
  b.seal(21080, 840, vault);
  b.starSeed(21800, 940);
  chestAt(21500, { coins: 25 });
  trail(21420, 21700, 3, 50);

  // --- over the top: the mountain's back, west to the summit (and the drop down its face)
  b.checkpoint(20950, fy(backEast, 20950));
  trail(20400, 15400, 18, 40, back);
  b.starSeed(15200, Math.round(fy(back, 15200)) + 110);
  b.heart(12800, Math.round(fy(back, 12800)) + 70);
  foe(17600, back);
  foe(13600, back, 1);
  trail(21000, 21900, 6, 40, backEast);

  // ================================================================== C. The Steam Shoulder (22000 - 31000)
  b.region(22000, 'The Steam Shoulder');
  cliff(1400);
  flat(22600);
  roll(23200, 1200, 10, 1);
  lavaPit(23440, 1200);
  roll(23900, 1150, 6);
  // the lava lake: drifting basalt rafts across, or a vent up to the mesas above
  b.sign(23800, 'raft', 1150);
  lavaPit(25700, 1150);
  flat(26100);
  // (the two rafts keep time together: the second waits at its west end just as the first reaches
  // its east end, every crossing, so a hop always connects them however long you watched first)
  b.path(24060, 1160, 24420, 1160, 3.4, 0, 120, 'raft');
  b.path(24600, 1190, 25000, 1190, 3.4, 0.5, 120, 'raft');
  b.crumble(25200, 1180, 110);
  b.crumble(25420, 1170, 110);
  roll(26500, 1200, 10, 1);
  roll(27500, 1300, 14, 1);
  flat(27800);
  cliff(1060);
  roll(28800, 1040, 10, 1);
  lavaPit(29040, 1040);
  roll(29600, 1000, 8);
  cliff(800);
  roll(30600, 760, 10, 1);
  cliff(600);
  flat(31900);
  b.checkpoint(22300, 1400);
  trail(22100, 23100, 7);
  foe(22520);
  arc(23180, 23460, 5, 100);
  foe(23650, undefined, 1);
  for (const x of [24120, 24240, 24360]) b.coin(x, 1240);
  for (const x of [24660, 24800, 24940]) b.coin(x, 1270);
  // the vent and the mesas
  b.updraft(23750, g(23750), 420);
  const mesa = floatRoll(23900, 24700, 1560, 1580, 1490, 8);
  trail(23950, 24650, 6, 40, mesa);
  b.heart(24500, Math.round(fy(mesa, 24500)) + 70);
  // high over the mesas, the Crown, climbed by a basalt step off the mesa's east end (a double jump
  // each: nothing here waits for the Wind Boots)
  floatRoll(24760, 24900, 1730, 1730, 1680, 0);
  const crown = floatRoll(24950, 25700, 1880, 1880, 1820, 4);
  b.starSeed(25500, Math.round(fy(crown, 25500)) + 100);
  b.chest(25100, Math.ceil(Math.max(fy(crown, 25100), fy(crown, 25160))), { coins: 20 });
  trail(25000, 25450, 4, 40, crown);
  b.checkpoint(25950, gy(25950));
  trail(25800, 27700, 13);
  foe(26400, undefined, 1);
  foe(27000);
  trail(27850, 28700, 6);
  foe(28300);
  arc(28780, 29060, 5, 100);
  trail(29100, 29500, 4);
  trail(29700, 30500, 6);
  foe(30200, undefined, 1);
  trail(30700, 31300, 5);

  // ================================================================== D. The Obsidian Mine (31400 - 40400)
  b.region(31400, 'The Obsidian Mine', 'Three seals for the Crucible Gate');
  // cramped tunnels around a hub; the Crucible Gate at 37600 needs three seals
  b.cave(31400, 34950, 1000);
  b.cave(34950, 37300, 1200);
  b.cave(37300, 40400, 1000);
  floatRoll(31400, 34950, 1150, 1300, 1000, 24, 200);
  floatRoll(34950, 37300, 1320, 1340, 1200, 16, 200);
  floatRoll(37300, 40400, 1300, 1100, 1000, 24, 200);
  roll(33000, 600, 8);
  roll(34800, 620, 10, 1);
  flat(35000);
  // under the hub floor, the sump
  cliff(300);
  flat(36600);
  cliff(620);
  flat(37200);
  roll(40400, 600, 10, 1.5);
  // the upper gallery: a tunnel over the west tunnel, reached by a vent at the hub
  const gallery = floatRoll(31900, 34700, 820, 820, 760, 6);
  const hub = float(
    [
      [35000, 620],
      [36630, 620],
    ],
    520,
  );
  const crucible = b.gate(37600, 600, 70, 400);
  b.checkpoint(31700, 600);
  b.sign(32000, 'down', 600);
  trail(31800, 34700, 18);
  foe(32600);
  foe(33600, undefined, 1);
  foe(34400);
  b.updraft(34830, g(34830), 260, 100);
  trail(34650, 32100, 14, 40, gallery);

  b.seal(32000, Math.round(fy(gallery, 32000)), crucible);
  // the sump, by burrow from the hub
  b.burrows(35150, 620, 35200, 300);
  b.seal(36400, 300, crucible);
  trail(35300, 36300, 6);
  chestAt(35700, { heart: true });
  // the perch: a high ledge in the hub, up crumbling steps
  b.crumble(36060, 760, 100);
  const perch = floatRoll(36300, 36580, 880, 880, 840, 0);
  b.seal(36480, Math.round(fy(perch, 36480)), crucible);
  b.checkpoint(35500, 620);
  trail(35300, 35900, 4, 40, hub);

  trail(37700, 40300, 16);
  foe(38200);
  foe(38900, undefined, 1);
  foe(39600);

  // ================================================================== E. The Crater (40400 - 51400)
  b.region(40400, 'The Crater');
  cliff(780);
  flat(41000);
  roll(41300, 820, 10, 1);
  lavaPit(41540, 820);
  roll(42200, 860, 10);
  cliff(1040);
  roll(43000, 1080, 8);
  b.sign(43000, 'hook', 1080);
  lavaPit(43700, 1080);
  b.swing(43350, 1440, 260, 0.75, 1.5, 0, 110, 'hook');
  // the chain hangs from a basalt arch over the lava
  floatRoll(43180, 43520, 1540, 1540, 1440, 6);
  roll(44800, 1120, 12, 1);
  flat(45100);
  roll(45800, 1180, 16, 1.5);
  lavaPit(46040, 1180);
  roll(46800, 1100, 10, 1);
  // down into the caldera
  roll(47600, 800, 10);
  cliff(560);
  roll(48600, 400, 10);
  cliff(200);
  roll(49300, 0, 8);
  flat(51400);
  b.checkpoint(40800, 780);
  trail(40500, 41200, 5);
  foe(40900, undefined, 1);
  arc(41280, 41560, 5, 100);
  trail(41700, 42100, 4);
  foe(41900);
  trail(42300, 42900, 5);
  b.coin(43300, 1240);
  b.coin(43400, 1240);
  trail(43800, 44700, 7);
  foe(44300);
  b.checkpoint(44950, gy(44950));
  trail(45000, 45700, 5);
  foe(45400, undefined, 1);
  arc(45780, 46060, 5, 100);
  trail(46200, 47500, 9);
  foe(46800);
  trail(47700, 48500, 6);
  foe(48200, undefined, 1);
  trail(48700, 49200, 4);
  b.chest(49450, g(49450), { heart: true });
  trail(49500, 49800, 3);
  b.checkpoint(49600, gy(49600));
  b.sign(49800, 'boss');
  b.arena(50000, 50900);
  b.boss({ kind: 'strawberry', name: 'Speedy Strawberry Triplets', x: 50620, hp: 4, shockwaves: true, speedScale: 1.15, look: 'triplets' });
  b.goal(51150);

  // ------------------------------------------------------------------ the main way, for the solver bot
  // seals: cellar (1), face (2), valve (3), gallery (4), sump (5), perch (6)
  walk(0, 5400);
  to(5420, 400);
  to(5620, 0);
  walk(5660, 6135);
  walk(6135, 5620, undefined, 1);
  to(5420, 400, 1);
  walk(5500, 6300, lid, 1);
  walk(6400, 7850, undefined, 1);
  to(7900, 400, 1);
  to(7980, 600, 1);
  walk(8040, 8360, ledge1, 1);
  walk(8480, 8820, ledge2, 1);
  to(8960, 300, 2);
  walk(9000, 15450, undefined, 2);
  to(15550, 0, 2);
  walk(15700, 15980, undefined, 2);
  to(15560, 0, 3);
  to(15560, 300, 3);
  to(15560, 560, 3);
  walk(15300, 12760, midE, 3);
  walk(12460, 11440, midW, 3);
  walk(11180, 9960, midW2, 3);
  to(9950, 700, 3);
  to(9980, 960, 3);
  walk(10220, 13880, topW, 3);
  walk(14420, 16100, topE, 3);
  walk(16200, 20700, undefined, 3);
  to(20700, 1100, 3);
  to(20720, 1460, 3);
  walk(20900, 21950, backEast, 3);
  walk(22030, 23880, undefined, 3);
  to(24240, 1190, 3);
  to(24800, 1220, 3);
  to(25250, 1200, 3);
  to(25480, 1190, 3);
  walk(25720, 31400, undefined, 3);
  walk(31500, 34830, undefined, 3);
  to(34830, 900, 3);
  walk(34680, 32000, gallery, 3);
  walk(32100, 34680, gallery, 4);
  to(34800, 700, 4);
  to(35100, 620, 4);
  to(35150, 620, 4);
  to(35200, 300, 4);
  walk(35300, 36400, undefined, 4);
  walk(36300, 35200, undefined, 5);
  to(35150, 620, 5);
  walk(35300, 35850, hub, 5);
  to(36110, 800, 5);
  walk(36320, 36480, perch, 5);
  to(36700, 700, 6);
  walk(37000, 51400, undefined, 6);
  k.finishGuided(51400);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(10410, 20190, 4890);
  b.squeeze(30960, 34480, 1760);
  b.squeeze(36960, 39980, 1510);
  // knolls in the longest level runs (final x, after the squeezes): the ground climbs and drops
  b.knoll(11996, 420, 70);
  // low steps to hop over where the floor is pieced together (final x, after the squeezes)
  b.step(26200, 600);
  return b.build();
}
