// The overworld: one island chain seen from above, with every world placed by hand. Coordinates are
// map units with y pointing DOWN (canvas style); the view converts to world space.

export const MAP_W = 3000;
export const MAP_H = 1900;

export type Biome = 'berry' | 'volcano' | 'sky' | 'factory' | 'jungle' | 'candy' | 'marshmallow' | 'bay' | 'deep' | 'rift';

export interface WorldNode {
  id: number;
  name: string;
  biome: Biome;
  /** Act of the story (I Discovery .. IV Remembrance). */
  act: 1 | 2 | 3 | 4;
  x: number;
  y: number;
  boss: string | null;
  /** The treasure found there, if any. */
  item: string | null;
  blurb: string;
}

export const WORLDS: WorldNode[] = [
  { id: 1, name: 'Berry Island', biome: 'berry', act: 1, x: 560, y: 1460, boss: 'Jan the Giant Strawberry', item: null, blurb: 'Where it all begins: giant flowers, waterfalls, and a song even the roots have forgotten.' },
  { id: 2, name: 'Strawblaze Volcano', biome: 'volcano', act: 1, x: 500, y: 930, boss: 'Speedy Strawberry Triplets', item: null, blurb: 'A volcano that has lost its beat, and three strawberries too scared to slow down.' },
  { id: 3, name: 'Cherry Sky Showdown', biome: 'sky', act: 1, x: 1080, y: 420, boss: 'Cherry King Pitt', item: 'Slingshot', blurb: 'Floating isles where the whole sky once danced, and a king who lost his crown.' },
  { id: 4, name: 'Banana Factory Mayhem', biome: 'factory', act: 2, x: 1780, y: 590, boss: 'Bannamageddon', item: null, blurb: 'The belts still run, but nobody remembers what for. Machines have songs too.' },
  { id: 5, name: 'Grape Jungle', biome: 'jungle', act: 2, x: 2440, y: 430, boss: 'Grapezilla', item: 'Wind Boots', blurb: 'A violet jungle whose temple has lost its heartbeat: the drum beneath the vines.' },
  { id: 6, name: 'Cotton Candy Caverns', biome: 'candy', act: 2, x: 2640, y: 980, boss: 'Sir Floofalot', item: null, blurb: 'Crystals that once sang in harmony now hum alone, in caves that melt beneath your feet.' },
  { id: 7, name: 'Marshmallow Mountains', biome: 'marshmallow', act: 3, x: 2380, y: 1480, boss: null, item: 'Protection Bubble', blurb: 'No Keeper, just the climb, and everything you have learned on the way.' },
  { id: 8, name: 'Bubble Bottom Bay', biome: 'bay', act: 3, x: 1740, y: 1620, boss: 'King Neptune Sponge', item: null, blurb: 'A turquoise lagoon whose tide forgot how to breathe.' },
  { id: 9, name: 'Challenger Deep', biome: 'deep', act: 3, x: 1080, y: 1700, boss: 'Abyssal Great White Shark', item: null, blurb: 'The darkest water in the world, where the Hush is strongest. Bring your courage.' },
  { id: 10, name: 'The Memory Rift', biome: 'rift', act: 4, x: 1500, y: 1060, boss: null, item: null, blurb: 'Where every song the world ever sang ends up. Even the ones nobody wanted to hear.' },
];

/** Path from world i to world i + 1, as hand-placed waypoints between the two nodes. */
export const PATHS: [number, number][][] = [
  // 1 -> 2: up the west coast
  [[560, 1460], [470, 1330], [400, 1180], [430, 1030], [500, 930]],
  // 2 -> 3: a rope bridge and a sky stair to the floating islands
  [[500, 930], [620, 840], [720, 640], [900, 520], [1080, 420]],
  // 3 -> 4: down the cloud steps to the factory coast
  [[1080, 420], [1250, 470], [1420, 580], [1600, 610], [1780, 590]],
  // 4 -> 5: along the north shore
  [[1780, 590], [1960, 520], [2120, 420], [2290, 420], [2440, 430]],
  // 5 -> 6: south through the jungle to the candy cliffs
  [[2440, 430], [2570, 560], [2660, 720], [2640, 860], [2640, 980]],
  // 6 -> 7: over the pastel ridge into the white peaks
  [[2640, 980], [2660, 1130], [2580, 1290], [2460, 1390], [2380, 1480]],
  // 7 -> 8: down to the lagoon
  [[2380, 1480], [2230, 1580], [2060, 1650], [1900, 1650], [1740, 1620]],
  // 8 -> 9: out over the reef to the deep water
  [[1740, 1620], [1580, 1690], [1420, 1730], [1250, 1730], [1080, 1700]],
  // 9 -> 10: the long glowing causeway to the centre
  [[1080, 1700], [1040, 1520], [1140, 1330], [1320, 1170], [1500, 1060]],
];

/** Catmull-Rom point along a waypoint list, u in [0, 1] over the whole list. */
export function pathPoint(pts: [number, number][], u: number): [number, number] {
  const n = pts.length - 1;
  const f = Math.max(0, Math.min(n - 1e-6, u * n));
  const i = Math.floor(f);
  const t = f - i;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(n, i + 2)];
  const cr = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
}

/** Approximate arc length of a path, for constant walking speed. */
export function pathLength(pts: [number, number][]): number {
  let len = 0;
  let [px, py] = pathPoint(pts, 0);
  for (let i = 1; i <= 64; i++) {
    const [x, y] = pathPoint(pts, i / 64);
    len += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return len;
}
