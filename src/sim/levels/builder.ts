import type {
  BossSpawn,
  Collider,
  ColliderKind,
  EnemyKind,
  ItemId,
  LevelDef,
  MoverDef,
  SignDef,
  ThemeId,
} from '../types';

export const GROUND_DEPTH = 420;
export const PLATFORM_THICKNESS = 18;
export const LAVA_TOP = -26;

interface Meta {
  id: number;
  name: string;
  subtitle: string;
  theme: ThemeId;
  length: number;
  enemySpeed: number;
  seed: number;
}

/** Small DSL that keeps level files readable: everything is measured from the ground line y = 0. */
export class LevelBuilder {
  private nextId = 1;
  readonly def: LevelDef;

  constructor(meta: Meta) {
    this.def = {
      ...meta,
      spawn: { x: 120, y: 40 },
      colliders: [],
      lava: [],
      pits: [],
      syrup: [],
      peels: [],
      movers: [],
      crumbles: [],
      slicers: [],
      barrelSpawners: [],
      enemies: [],
      coins: [],
      hearts: [],
      starSeeds: [],
      checkpoints: [],
      chests: [],
      bells: [],
      bosses: [],
      arena: { x0: meta.length - 1200, x1: meta.length - 300, respawnX: meta.length - 1100 },
      goal: { x: meta.length - 160, y: 0 },
      signs: [],
      springs: [],
      water: null,
    };
  }

  private collider(kind: ColliderKind, x: number, y: number, w: number, h: number, oneway = false, surfaceVx = 0): Collider {
    const c: Collider = { id: this.nextId++, kind, x, y, w, h, oneway, surfaceVx };
    this.def.colliders.push(c);
    return c;
  }

  /** Solid ground from x0 to x1 with its top at `top`. */
  ground(x0: number, x1: number, top = 0): this {
    this.collider('ground', x0, top - GROUND_DEPTH, x1 - x0, GROUND_DEPTH);
    return this;
  }

  /**
   * Ground segments; the gaps between consecutive segments become lava pools or bottomless pits.
   */
  terrain(segments: [number, number][], gap: 'lava' | 'pit'): this {
    segments.forEach(([x0, x1], i) => {
      this.ground(x0, x1);
      const next = segments[i + 1];
      if (next) {
        if (gap === 'lava') this.lava(x1, next[0]);
        else this.pit(x1, next[0]);
      }
    });
    return this;
  }

  /** A raised solid block (step, ledge or pillar) standing on y = base. */
  block(x: number, w: number, h: number, base = 0): this {
    this.collider('block', x, base - 40, w, h + 40);
    return this;
  }

  rock(x: number, w: number, h: number, base = 0): this {
    this.collider('rock', x, base - 6, w, h + 6);
    return this;
  }

  /** One-way floating platform with its walkable top at `top`. */
  plat(x: number, top: number, w: number): this {
    this.collider('platform', x, top - PLATFORM_THICKNESS, w, PLATFORM_THICKNESS, true);
    return this;
  }

  conveyor(x: number, top: number, w: number, speed: number): this {
    this.collider('conveyor', x, top - 22, w, 22, true, speed);
    return this;
  }

  lava(x0: number, x1: number): this {
    this.def.lava.push({ x: x0, y: -400, w: x1 - x0, h: 400 + LAVA_TOP });
    return this;
  }

  pit(x0: number, x1: number): this {
    this.def.pits.push({ x: x0, w: x1 - x0 });
    return this;
  }

  syrup(x0: number, x1: number, top = 0): this {
    this.def.syrup.push({ x: x0, y: top - 2, w: x1 - x0, h: 8 });
    return this;
  }

  peel(x: number, top = 0): this {
    this.def.peels.push({ x: x - 17, y: top, w: 34, h: 10 });
    return this;
  }

  swing(px: number, py: number, length: number, range: number, speed: number, phase = 0, w = 96, style: MoverDef['style'] = 'hook'): this {
    this.def.movers.push({ id: this.nextId++, w, h: 16, swing: { px, py, length, range, speed, phase }, style });
    return this;
  }

  /** Moving platform: (ax, ay) and (bx, by) are the top-center of the platform at each end. */
  path(ax: number, ay: number, bx: number, by: number, period: number, phase = 0, w = 110, style: MoverDef['style'] = 'raft'): this {
    this.def.movers.push({ id: this.nextId++, w, h: 18, path: { ax, ay, bx, by, period, phase }, style });
    return this;
  }

  /** A marshmallow cushion with its top at `top`: one-way, it bounces Vooo back up. */
  bouncy(x: number, top: number, w: number): this {
    this.collider('bouncy', x, top - 24, w, 24, true);
    return this;
  }

  /** A guide line through the intended route (used by the solver bot to measure progress). */
  route(points: [number, number][]): this {
    this.def.route = points;
    return this;
  }

  /** Flood the level: below `surface` Vooo swims. */
  water(surface: number): this {
    this.def.water = surface;
    return this;
  }

  /** A spring trap standing on the surface at `top`. */
  spring(x: number, top = 0): this {
    this.def.springs.push({ x: x - 20, y: top, w: 40 });
    return this;
  }

  crumble(x: number, top: number, w: number): this {
    this.def.crumbles.push({ id: this.nextId++, x, y: top - 20, w, h: 20 });
    return this;
  }

  slicer(x: number, y: number, r: number, onTime: number, offTime: number, phase: number): this {
    this.def.slicers.push({ id: this.nextId++, x, y, r, onTime, offTime, phase });
    return this;
  }

  barrels(x: number, y: number, dir: 1 | -1, interval: number, phase = 0): this {
    this.def.barrelSpawners.push({ id: this.nextId++, x, y, dir, interval, phase });
    return this;
  }

  enemy(kind: EnemyKind, x: number, y = 0, dir: 1 | -1 = -1): this {
    this.def.enemies.push({ kind, x, y: y + 2, dir });
    return this;
  }

  coin(x: number, y: number): this {
    this.def.coins.push({ x, y });
    return this;
  }

  coinRow(x0: number, y: number, n: number, gap = 44): this {
    for (let i = 0; i < n; i++) this.coin(x0 + i * gap, y);
    return this;
  }

  /** Coins along a jump-like arc from x0 to x1 peaking `height` above y. */
  coinArc(x0: number, x1: number, y: number, height: number, n: number): this {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : i / (n - 1);
      this.coin(x0 + (x1 - x0) * u, y + 4 * height * u * (1 - u));
    }
    return this;
  }

  /** A hidden Star Seed (at most three per level). */
  starSeed(x: number, y: number): this {
    if (this.def.starSeeds.length >= 3) throw new Error('at most three Star Seeds per level');
    this.def.starSeeds.push({ x, y });
    return this;
  }

  heart(x: number, y: number): this {
    this.def.hearts.push({ x, y });
    return this;
  }

  /** A checkpoint lantern standing on the surface at height y. */
  /** A treasure chest standing on the ground at y. */
  chest(x: number, y = 0, contents: { item?: ItemId; coins?: number; heart?: boolean } = {}): this {
    this.def.chests.push({ id: this.nextId++, x, y, item: contents.item ?? null, coins: contents.coins ?? (contents.item ? 0 : 10), heart: !!contents.heart });
    return this;
  }

  /** A slingshot bell at (x, y); ringing it makes a one-way cloud bridge from bx0 to bx1 with its top at by. */
  bell(x: number, y: number, bx0: number, bx1: number, by: number): this {
    this.def.bells.push({ id: this.nextId++, x, y, bridge: { x: bx0, y: by - 18, w: bx1 - bx0, h: 18 } });
    return this;
  }

  checkpoint(x: number, y = 0): this {
    this.def.checkpoints.push({ x, y });
    return this;
  }

  sign(x: number, icon: SignDef['icon'], y = 0): this {
    this.def.signs.push({ x, y, icon });
    return this;
  }

  spawn(x: number, y = 40): this {
    this.def.spawn = { x, y };
    return this;
  }

  boss(b: BossSpawn): this {
    this.def.bosses.push(b);
    return this;
  }

  arena(x0: number, x1: number): this {
    this.def.arena = { x0, x1, respawnX: x0 + 70 };
    return this;
  }

  goal(x: number, y = 0): this {
    this.def.goal = { x, y };
    return this;
  }

  build(): LevelDef {
    this.def.checkpoints.sort((a, b) => a.x - b.x);
    // world edges
    this.collider('wall', -60, -GROUND_DEPTH, 60, 2000);
    this.collider('wall', this.def.length, -GROUND_DEPTH, 60, 2000);
    return this.def;
  }
}
