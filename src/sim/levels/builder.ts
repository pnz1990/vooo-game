import { squeezeSpan } from './cut';
import { addSteps, raiseKnolls } from './knoll';
import type { BossKind, BossSpawn, Collider, ColliderKind, EnemyKind, ItemId, LevelDef, MoverDef, SignDef, ThemeId } from '../types';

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
      lands: [],
      caves: [],
      checkpoints: [],
      chests: [],
      bells: [],
      burrows: [],
      updrafts: [],
      switches: [],
      stoneGates: [],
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

  /**
   * Irregular ground: a landmass whose surface runs through the points (x, top), left to right.
   * Gentle stretches are walked, steep ones (over ~45°) are climbed by jumping, and a vertical step
   * (two points with the same x) is a cliff. Each stretch is a sloped collider down to the depths,
   * or, given `bottom`, down to a flat underside: a floating land with a cave beneath it.
   */
  land(pts: [number, number][], bottom?: number): this {
    for (let i = 1; i < pts.length; i++) if (pts[i][0] < pts[i - 1][0]) throw new Error(`land points must run left to right (at ${pts[i][0]})`);
    this.def.lands.push({ pts: pts.map((p) => [p[0], p[1]] as [number, number]), ...(bottom !== undefined ? { bottom } : {}) });
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x1 - x0 < 0.5) continue;
      const base = bottom ?? Math.min(y0, y1, 0) - GROUND_DEPTH;
      if (bottom !== undefined && Math.min(y0, y1) <= bottom) throw new Error(`floating land dips below its underside at ${x0}`);
      const c = this.collider('ground', x0, base, x1 - x0, Math.max(y0, y1) - base);
      c.slope = [y0, y1];
      c.land = true;
      if (bottom !== undefined) c.floating = true;
    }
    return this;
  }

  /** Mark an enclosed cave from x0 to x1 under a roof at `roof` (drawn dark inside). */
  cave(x0: number, x1: number, roof: number, floor?: number): this {
    this.def.caves.push({ x0, x1, roof, ...(floor !== undefined ? { floor } : {}) });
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

  /** A lava pool from x0 to x1 with its surface at `top`. */
  lava(x0: number, x1: number, top = LAVA_TOP): this {
    this.def.lava.push({ x: x0, y: top - 400 - LAVA_TOP, w: x1 - x0, h: 400 + LAVA_TOP });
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
  /** Scenery: a waterfall pouring from `top` down to `bottom`, centred on x. */
  waterfall(x: number, top: number, bottom: number, w = 90, tint?: string): this {
    (this.def.waterfalls ??= []).push({ x, top, bottom, w, tint });
    return this;
  }

  /** A named region starting at x: its title card shows as Vooo first walks into it. */
  region(x: number, name: string, sub?: string): this {
    (this.def.regions ??= []).push(sub ? { x, name, sub } : { x, name });
    return this;
  }

  route(points: ([number, number] | [number, number, number])[]): this {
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

  /** An old foe, now a friend: it waves and plays and can neither hurt nor be bopped. */
  friend(kind: EnemyKind, x: number, y = 0, dir: 1 | -1 = -1): this {
    this.def.enemies.push({ kind, x, y: y + 2, dir, friendly: true });
    return this;
  }

  /** A memory to find, and the line it brings back. */
  memory(x: number, y: number, text: string): this {
    (this.def.memories ??= []).push({ x, y, text });
    return this;
  }

  /** An old boss, at peace, standing on the ground at (x, y). */
  cameo(kind: BossKind, x: number, y = 0, dir: 1 | -1 = -1): this {
    (this.def.cameos ??= []).push({ kind, x, y, dir });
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

  /** Two linked hollow logs: press down at one, come out of the other (both ways). */
  burrows(ax: number, ay: number, bx: number, by: number): this {
    const i = this.def.burrows.length;
    this.def.burrows.push({ id: this.nextId++, x: ax, y: ay, to: i + 1 }, { id: this.nextId++, x: bx, y: by, to: i });
    return this;
  }

  /** A giant flower at (x, ground) breathing a column of rising air `height` tall. */
  updraft(x: number, ground: number, height: number, w = 110, needs?: number): this {
    this.def.updrafts.push({ x: x - w / 2, y: ground, w, h: height, ...(needs !== undefined ? { needs } : {}) });
    return this;
  }

  /** A hidden mechanism (a gate with no body) for seals to open: a dormant vent's valve, say. */
  mechanism(x: number, y: number): number {
    return this.gate(x, y, 0, 0);
  }

  /** A seed switch on the surface at (x, y) and the stone gate it opens (x, base, w, h). */
  switchGate(sx: number, sy: number, gx: number, gBase: number, gw: number, gh: number): this {
    const gi = this.def.stoneGates.length;
    this.def.stoneGates.push({ id: this.nextId++, x: gx, y: gBase, w: gw, h: gh });
    this.def.switches.push({ id: this.nextId++, x: sx, y: sy, gates: [gi] });
    return this;
  }

  /** A slingshot bell at (x, y); ringing it makes a one-way cloud bridge from bx0 to bx1 with its top at by. */
  bell(x: number, y: number, bx0: number, bx1: number, by: number): this {
    this.def.bells.push({ id: this.nextId++, x, y, bridge: { x: bx0, y: by - 18, w: bx1 - bx0, h: 18 } });
    return this;
  }

  /** A thorn tangle (x, base, w, h): a briar wall only the Thorn Sword gets through. Keep them off
   * the main path (the bot plays without items): they guard secrets. */
  tangle(x: number, base: number, w = 56, h = 420): void {
    (this.def.tangles ??= []).push({ id: this.nextId++, x: x - w / 2, y: base, w, h });
  }

  /**
   * A briar cage: a stone shelf at a double jump over the ground (Vooo walks under it), and on it a
   * chest walled in by two thorn tangles under a stone lid. Only the Thorn Sword opens it.
   */
  briarCage(x: number, ground: number, contents: { coins?: number; heart?: boolean } = { coins: 15, heart: true }): void {
    const top = ground + 170;
    const inner = 140;
    this.rock(x - 190, 380, 30, top - 30);
    this.tangle(x - 80, top, 34, inner);
    this.tangle(x + 80, top, 34, inner);
    this.rock(x - 100, 200, 24, top + inner);
    this.chest(x - 30, top, contents);
  }

  /** A spider web (x, base, w, h): solid until a carried ember burns it. A wide, short one is a floor. */
  web(x: number, base: number, w = 34, h = 200): void {
    (this.def.webs ??= []).push({ id: this.nextId++, x: x - w / 2, y: base, w, h });
  }

  /** A brazier standing at (x, y): touch it to light an ember. */
  brazier(x: number, y: number): void {
    (this.def.braziers ??= []).push({ x, y });
  }

  /**
   * An eye switch at (x, y), watching stone gate `gate`: a pebble wakes it for `time` seconds, and
   * the gate stands open while every eye watching it is awake. Put two on one gate for a race.
   */
  eye(x: number, y: number, gate: number, time: number): this {
    (this.def.eyes ??= []).push({ id: this.nextId++, x, y, gate, time });
    return this;
  }

  /** A cold torch standing at (x, y), one seal of the given gates: light it with a carried ember. */
  torch(x: number, y: number, ...gates: number[]): this {
    (this.def.torches ??= []).push({ id: this.nextId++, x, y, gates });
    return this;
  }

  /** A silver note at (x, y): all of a level's notes are one phrase, opening the given gates. */
  note(x: number, y: number, ...gates: number[]): this {
    (this.def.notes ??= []).push({ id: this.nextId++, x, y, gates });
    return this;
  }

  /** An iron anchor on its rack at (x, y): carried to a heavy plate, it presses it. */
  anchor(x: number, y: number): this {
    (this.def.anchors ??= []).push({ id: this.nextId++, x, y });
    return this;
  }

  /** A rock that is solid but unseen (true sight shows it): (x, y) its bottom left corner. */
  ghostRock(x: number, y: number, w: number, h: number): this {
    this.collider('rock', x, y, w, h).ghost = true;
    return this;
  }

  /** A wall that is only painted there (no collider): true sight shows it for the sham it is. */
  falseWall(x: number, y: number, w: number, h: number): this {
    (this.def.falseWalls ??= []).push({ x, y, w, h });
    return this;
  }

  /** A Truth Pearl in its clam at (x, y): touching it lends true sight for a while. */
  pearl(x: number, y: number): this {
    (this.def.pearls ??= []).push({ id: this.nextId++, x, y });
    return this;
  }

  /** A heavy stone with its left edge at x on the ground at y, pushed only between left edges x0 and x1. */
  stone(x: number, y: number, x0: number, x1: number): void {
    (this.def.stones ??= []).push({ id: this.nextId++, x, y, x0, x1 });
  }

  /** A crystal block on a glassy groove (left edges x0 to x1): one shove and it glides on until
   * something stops it, or a heavy plate in the groove catches it. */
  slideBlock(x: number, y: number, x0: number, x1: number): void {
    (this.def.stones ??= []).push({ id: this.nextId++, x, y, x0, x1, slide: true });
  }

  /** A heavy plate at (x, y): only a stone presses it. */
  heavySeal(x: number, y: number, ...gates: number[]): this {
    this.def.switches.push({ id: this.nextId++, x, y, gates, heavy: true });
    return this;
  }

  /** A round hen sitting at (x, y): grab her and glide. */
  hen(x: number, y: number): void {
    (this.def.hens ??= []).push({ x, y });
  }

  /** A stone gate (x, base, w, h) that opens only once every one of its seals is broken; returns its index. */
  gate(x: number, base: number, w: number, h: number, song = false): number {
    this.def.stoneGates.push({ id: this.nextId++, x, y: base, w, h, ...(song ? { song: true } : {}) });
    return this.def.stoneGates.length - 1;
  }

  /** A seed switch at (x, y) that is one seal of the given gates. */
  seal(x: number, y: number, ...gates: number[]): this {
    this.def.switches.push({ id: this.nextId++, x, y, gates });
    return this;
  }

  /** A bell at (x, y) with no bridge: ringing it with the slingshot breaks a seal of the given gates. */
  bellSeal(x: number, y: number, ...gates: number[]): this {
    this.def.bells.push({ id: this.nextId++, x, y, bridge: { x, y, w: 0, h: 0 }, gates });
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

  /**
   * Keep checkpoints in the order they are placed rather than left to right: in a dungeon that
   * doubles back, the next lantern along the way may well lie to the west.
   */
  checkpointsInOrder(): this {
    this.ordered = true;
    return this;
  }
  private ordered = false;

  private cuts: [number, number, number][] = [];
  private knolls: [number, number, number][] = [];
  private steps: [number, number, number, number][] = [];

  /**
   * Remove the empty stretch [a, b) once the level is built (everything beyond slides left), to
   * keep the pace up without renumbering the level by hand. See cut.ts for what may lie inside.
   */
  cut(a: number, b: number): this {
    this.cuts.push([a, b, 0]);
    return this;
  }

  /** Squeeze the stretch [a, b] into len: a long gentle climb becomes a shorter, steeper one. */
  squeeze(a: number, b: number, len: number): this {
    this.cuts.push([a, b, len]);
    return this;
  }

  /** A low rise in the level ground at height y around x (the final x, after the squeezes): see knoll.ts. */
  knoll(x: number, y: number, h = 140): this {
    this.knolls.push([x, y, h]);
    return this;
  }

  /** A low block of ground to hop over, on the floor at height y around x (final x): see knoll.ts. */
  step(x: number, y: number, w = 220, h = 90): this {
    this.steps.push([x, y, w, h]);
    return this;
  }

  build(): LevelDef {
    if (!this.ordered) this.def.checkpoints.sort((a, b) => a.x - b.x);
    // right to left, so each cut's coordinates are still the level's own
    for (const [a, b, len] of [...this.cuts].sort((p, q) => q[0] - p[0])) squeezeSpan(this.def, a, b, len, (pts, bottom) => this.land(pts, bottom));
    raiseKnolls(this.def, this.knolls, (pts, bottom) => this.land(pts, bottom));
    addSteps(this.def, this.steps, (x, w, h, base) => this.block(x, w, h, base));
    // world edges
    this.collider('wall', -60, -GROUND_DEPTH, 60, 2000);
    this.collider('wall', this.def.length, -GROUND_DEPTH, 60, 2000);
    return this.def;
  }
}
