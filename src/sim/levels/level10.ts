import { LevelBuilder } from './builder';
import { terrainKit } from './kit';

// Level 10: The Memory Rift. The epilogue: no fights, nothing that hurts. A golden, dreamlike land
// made of everything Vooo crossed, where every old foe is a friend that waves and hops for joy and
// every boss rests in a quiet corner, smiling. Memories float along the way, each one a moment of
// the journey; the walk ends on a hill at sunset, looking back over all of it.
//
//  A. The First Meadow: strawberries and cherries; Jan the Giant Strawberry, the Cherry King.
//  B. The Quiet Factory: bananas on still floors; Bannamageddon, asleep at last.
//  C. The Grape Garden: grapes on the terraces and Grapezilla among the vines.
//  D. The Candy Hollow: lollipops and floss clouds; Sir Floofalot.
//  E. The Snow Steps: marshmallows climbing alongside Vooo.
//  F. The Shore of Light: everything from the sea, floating in the air; the King and the Shark.
//  G. Home: the last climb, the last memory, and the view.
export function level10() {
  const b = new LevelBuilder({
    id: 10,
    name: 'The Memory Rift',
    subtitle: 'Somewhere every adventure is remembered',
    theme: 'rift',
    length: 34000,
    enemySpeed: 70,
    seed: 10010,
  });
  const k = terrainKit(b, 'strawberry');
  b.checkpointsInOrder();
  const { roll, flat, cliff, floatRoll, fy, gy, walk } = k;
  const isle = (x0: number, x1: number, y: number) => floatRoll(x0, x1, y, y, y - 70, 0);
  /** A friend standing on the ground (or on island f). */
  const pal = (kind: Parameters<typeof b.friend>[0], x: number, f?: number, dir: 1 | -1 = -1) =>
    b.friend(kind, x, Math.round(f === undefined ? gy(x + 25) : fy(f, x + 25)), dir);
  /** A friend floating in the air at height h above the ground. */
  const drift = (kind: Parameters<typeof b.friend>[0], x: number, h: number) => b.friend(kind, x, Math.round(gy(x) + h), -1);
  const cameo = (kind: Parameters<typeof b.cameo>[0], x: number, dir: 1 | -1 = -1) => b.cameo(kind, x, Math.round(Math.max(gy(x - 60), gy(x + 60))), dir);
  /** A memory floating just above the ground (or island f), within an easy jump. */
  const mem = (x: number, text: string, f?: number, lift = 60) => b.memory(x, Math.round((f === undefined ? gy(x) : fy(f, x)) + lift), text);

  // ------------------------------------------------------------------ the land
  cliff(600, true);
  flat(1400);
  roll(3200, 640, 30, 2);
  flat(5400);
  cliff(760);
  flat(7400);
  cliff(900);
  flat(10400);
  roll(12400, 1000, 40, 2);
  flat(15400);
  cliff(880);
  flat(15900);
  roll(19800, 860, 50, 2);
  cliff(1000);
  flat(20900);
  cliff(1140);
  flat(21800);
  cliff(1280);
  flat(22700);
  cliff(1420);
  flat(24400);
  cliff(1200);
  flat(25000);
  roll(26400, 1000, 0, 1);
  flat(30600);
  roll(32200, 1240, 30, 1);
  flat(34000);
  b.spawn(140, 600);

  // ================================================================== A. The First Meadow
  b.region(0, 'The First Meadow', 'Where it all began');
  pal('strawberry', 1100);
  pal('strawberry', 1300, undefined, 1);
  mem(1700, 'Sunrise Meadow. The very first jump, the very first fall, and the very first note. You got back up.');
  b.checkpoint(1200, gy(1200));
  pal('cherry', 2500);
  pal('zoomer', 2900);
  pal('pod', 3300);
  cameo('strawberry', 3500);
  mem(3900, 'Jan, Keeper of the Song of Sprouting. So big, and so scared of being small.');
  pal('cherry', 4300, undefined, 1);
  // an island above the meadow, with the Cherry King on it, reached by a spring
  const kingIsle = isle(4600, 5300, 1000);
  b.spring(4480, gy(4480));
  b.cameo('cherry', 5000, 1000, -1);
  mem(4750, 'Cherry Sky. A king who thought his crown was his name, until he remembered the dance.', kingIsle);

  // ================================================================== B. The Quiet Factory
  b.region(5500, 'The Quiet Factory', 'The machines are resting now');
  b.checkpoint(5900, gy(5900));
  pal('banana', 6300);
  pal('banana', 6700, undefined, 1);
  pal('banana', 7900);
  cameo('banana', 8700);
  mem(8200, 'The Banana Factory. A march whistled every morning: we make good things for people.');
  const shelf = isle(9200, 9900, 1260);
  b.spring(9080, gy(9080));
  pal('banana', 9500, shelf);
  mem(9700, 'A Heart Container, pulsing in your hands. A Keeper\'s courage, shared.', shelf);

  // ================================================================== C. The Grape Garden
  b.region(10500, 'The Grape Garden');
  b.checkpoint(10200, gy(10200));
  pal('grape', 11300);
  pal('grape', 11900, undefined, 1);
  pal('grape', 12700);
  cameo('grape', 13600);
  mem(13100, 'Grape Jungle. Boom, ba-boom: the drum beneath the vines, and the first time the sky felt close.');
  pal('grape', 14400, undefined, 1);

  // ================================================================== D. The Candy Hollow
  b.region(15500, 'The Candy Hollow');
  b.checkpoint(15800, gy(15800));
  pal('lolli', 16300);
  drift('floss', 16900, 200);
  pal('lolli', 17400, undefined, 1);
  cameo('floof', 18200);
  mem(17800, 'Cotton Candy Caverns. It was dark down there, but the crystals sang together again.');
  drift('floss', 18800, 200);
  pal('lolli', 19300);

  // ================================================================== E. The Snow Steps
  b.region(20000, 'The Snow Steps');
  b.checkpoint(20300, gy(20300));
  pal('mallo', 20600);
  pal('mallo', 21300, undefined, 1);
  pal('mallo', 22200);
  mem(23300, 'Marshmallow Mountains. No one waiting at the top. Just the climb, and the Summit Song.');
  pal('mallo', 23800, undefined, 1);

  // ================================================================== F. The Shore of Light
  b.region(24400, 'The Shore of Light', 'Everything from the sea came too');
  b.checkpoint(24700, gy(24700));
  pal('crab', 25300);
  drift('puffer', 25800, 200);
  pal('urchin', 26300);
  cameo('sponge', 27000);
  mem(26600, 'Bubble Bottom Bay. In, and out: the tide remembered how to breathe.');
  pal('crab', 27500, undefined, 1);
  drift('jelly', 27950, 200);
  pal('shrimp', 28300);
  drift('angler', 28750, 190);
  cameo('shark', 29500);
  mem(29000, 'Challenger Deep. The darkest water in the world, and an old promise kept.');
  drift('jelly', 29900, 210);

  // ================================================================== G. Home
  b.region(30000, 'Home');
  b.checkpoint(30300, gy(30300));
  pal('strawberry', 31600, undefined, 1);
  mem(33100, 'Every fall, every friend, every song. The sad notes too. All of it made you who you are.');
  b.goal(33500, gy(33500));

  // ------------------------------------------------------------------ the solver's way
  walk(0, 4480);
  k.to(4650, 1000);
  walk(4650, 5300, kingIsle);
  walk(5300, 9080);
  k.to(9250, 1260);
  walk(9250, 9900, shelf);
  walk(9900, 34000);
  k.finishGuided(34000);
  // a briar cage beside the path: a heart chest only the Thorn Sword opens
  b.briarCage(13500, k.gy(13500));
  // pace: the long empty stretches (playtest: "walking long straight lines is not fun") are
  // squeezed after the level is laid out, so nothing above has to be renumbered
  b.squeeze(14850, 15850, 400);
  b.squeeze(30350, 31150, 320);
  // (long flat runs halved, playtest Dec 2026: the same things to meet, closer together)
  b.squeeze(12020, 14840, 1410);
  b.squeeze(26260, 30340, 2040);
  // low steps to hop over where the floor is pieced together (final x, after the squeezes)
  b.step(6492, 760);
  b.step(25677, 1000);
  return b.build();
}
