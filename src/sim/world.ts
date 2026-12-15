// The simulation core: owns the state, runs one fixed 60 Hz step, and holds the rules that every
// system shares (damage, knockouts, respawns, checkpoints). Behaviour lives in its own modules:
// player.ts, enemies/, bosses/, projectiles.ts and interactions.ts.
import { DT, PLAYER } from './constants';
import { StaticGrid, moveBody, overlaps, surfaceBelow, type CollisionWorld } from './collision';
import { moverPosition } from './hazards';
import { nextRandom } from './rng';
import { createEnemy, updateEnemies } from './enemies';
import { createBoss, updateBosses } from './bosses';
import { updateBarrelSpawners, updateExplosions, updateProjectiles } from './projectiles';
import { interactions, updateArena, updateCheckpoints, updateContainer } from './interactions';
import { featureColliders, initFeatures, updateFeatures, updateSongGate } from './features';
import { initItems, updateBells, updateChests, updatePebbles, updateSlingshot, updateSword } from './items';
import { initHens, updateHens } from './hen';
import { initTemple, templeColliders, updateEyes, updateTemple } from './temple';
import { settlePlayer, updatePlayer } from './player';
import {
  NO_ABILITIES,
  type Abilities,
  type Collider,
  type InputFrame,
  type LevelDef,
  type PlayerState,
  type ProjectileKind,
  type ProjectileState,
  type SimEvent,
  type WorldState,
} from './types';

export interface WorldOptions {
  /** Permanent heart containers (3 at the start of the adventure). */
  maxHearts?: number;
  /** Starting health; defaults to full. */
  hearts?: number;
  abilities?: Partial<Abilities>;
  cheat?: boolean;
  seed?: number;
  score?: number;
  /** The boss drops a Heart Container (false once it has been collected in an earlier visit). */
  containerAvailable?: boolean;
}

const GATE_W = 28;
const GATE_H = 1700; // tall enough that nothing swims or leaps over it

export function createWorldState(level: LevelDef, opts: WorldOptions = {}): WorldState {
  const player: PlayerState = {
    x: level.spawn.x,
    y: level.spawn.y,
    w: PLAYER.w,
    h: PLAYER.h,
    vx: 0,
    vy: 0,
    grounded: false,
    ground: null,
    facing: 1,
    mode: 'play',
    coyote: 0,
    buffer: 0,
    jumps: 0,
    invuln: 0,
    stun: 0,
    deadTimer: 0,
    deathCause: '',
    airTime: 0,
    downHeld: 0,
    dropTimer: 0,
    guard: false,
    inSyrup: false,
    onPeel: false,
    launched: false,
    bounceGrace: 0,
    bounceId: -1,
    swimming: false,
    strokeCd: 0,
    combo: 0,
    safeX: level.spawn.x,
    safeY: level.spawn.y,
    runDist: 0,
    lastStepDist: 0,
    queuedPress: false,
  };
  let nextId = 1;
  const enemies = level.enemies.map((e) => createEnemy(e, nextId++));
  const bosses = level.bosses.map((b) => createBoss(b, nextId++, level));
  const abilities = { ...NO_ABILITIES, ...opts.abilities };
  const maxHearts = Math.max(1, opts.maxHearts ?? PLAYER.startHearts);
  return {
    time: 0,
    frame: 0,
    hitstop: 0,
    rng: (opts.seed ?? level.seed) >>> 0,
    nextId,
    prevJump: false,
    player,
    enemies,
    bosses,
    projectiles: [],
    movers: level.movers.map((m) => {
      const p = moverPosition(m, 0);
      return { id: m.id, x: p.x, y: p.y, dx: 0, dy: 0 };
    }),
    crumbles: level.crumbles.map((c) => ({ id: c.id, stage: 'solid', timer: 0 })),
    explosions: [],
    coinsTaken: level.coins.map(() => false),
    heartsTaken: level.hearts.map(() => false),
    starSeedsTaken: level.starSeeds.map(() => false),
    memoriesTaken: (level.memories ?? []).map(() => false),
    coins: 0,
    coinsTotal: 0,
    score: opts.score ?? 0,
    hearts: Math.min(maxHearts, Math.max(1, opts.hearts ?? maxHearts)),
    maxHearts,
    abilities,
    bubble: abilities.bubble,
    cheat: !!opts.cheat,
    stomps: 0,
    hits: 0,
    knockouts: 0,
    checkpoint: { x: level.spawn.x, y: level.spawn.y, index: -1 },
    container: null,
    cutscene: null,
    containerAvailable: opts.containerAvailable ?? true,
    ...initItems(level, abilities),
    ...initHens(level),
    ...initTemple(level),
    ...initFeatures(level),
    pebbles: [],
    swingT: 0,
    tanglesCut: (level.tangles ?? []).map(() => false),
    fireCooldown: 0,
    prevFire: false,
    itemsFound: [],
    arenaActive: false,
    arenaCleared: level.bosses.length === 0,
    gateLeftClosed: false,
    gateRightClosed: level.bosses.length > 0,
    complete: false,
    completeTimer: 0,
    knockedOut: false,
    timeBonus: 0,
    levelTime: 0,
  };
}

export class World implements CollisionWorld {
  readonly grid: StaticGrid;
  s: WorldState;
  events: SimEvent[] = [];
  /** Events raised between steps (a continue after a knockout): delivered with the next step's. */
  private carried: SimEvent[] = [];
  private dynamic: Collider[] = [];
  /** Player bottom at the start of the step (stomp detection). */
  playerPrevY = 0;

  constructor(
    readonly level: LevelDef,
    opts: WorldOptions = {},
    shared?: { grid: StaticGrid; state: WorldState },
  ) {
    this.grid = shared?.grid ?? new StaticGrid(level.colliders);
    this.s = shared?.state ?? createWorldState(level, opts);
    // Settle everything onto the ground before the first frame.
    if (!shared) this.settle();
  }

  clone(): World {
    return new World(this.level, {}, { grid: this.grid, state: copyState(this.s) });
  }

  // ------------------------------------------------------------------ collision world

  collidersNear(x0: number, x1: number, out: Collider[]): Collider[] {
    this.grid.query(x0, x1, out);
    for (const c of this.dynamic) {
      if (c.x <= x1 && c.x + c.w >= x0) out.push(c);
    }
    return out;
  }

  private rebuildDynamic(): void {
    const d = this.dynamic;
    d.length = 0;
    const s = this.s;
    const a = this.level.arena;
    if (s.gateLeftClosed) {
      d.push({ id: -1, kind: 'gate', x: a.x0 - GATE_W, y: -200, w: GATE_W, h: GATE_H, oneway: false, surfaceVx: 0 });
    }
    if (s.gateRightClosed) {
      d.push({ id: -2, kind: 'gate', x: a.x1, y: -200, w: GATE_W, h: GATE_H, oneway: false, surfaceVx: 0 });
    }
    this.level.movers.forEach((def, i) => {
      const m = s.movers[i];
      d.push({ id: def.id, kind: 'mover', x: m.x, y: m.y, w: def.w, h: def.h, oneway: true, surfaceVx: 0 });
    });
    this.level.crumbles.forEach((def, i) => {
      if (s.crumbles[i].stage === 'fallen') return;
      d.push({ id: def.id, kind: 'crumble', x: def.x, y: def.y, w: def.w, h: def.h, oneway: true, surfaceVx: 0 });
    });
    featureColliders(this, d);
    templeColliders(this, d);
    // cloud bridges summoned by bells
    this.level.bells.forEach((def, i) => {
      if (!s.bells[i].rung || def.bridge.w <= 0) return;
      const b = def.bridge;
      d.push({ id: def.id, kind: 'platform', x: b.x, y: b.y, w: b.w, h: b.h, oneway: true, surfaceVx: 0 });
    });
  }

  private settle(): void {
    this.rebuildDynamic();
    const drop = (b: { x: number; y: number; w: number; h: number; vx: number; vy: number; grounded: boolean; ground: any }) => {
      const r = moveBody(this, b, 0, -2000, { dropThrough: false });
      if (r.landed) {
        b.grounded = true;
        b.ground = r.ground;
      }
    };
    drop(this.s.player);
    this.s.player.safeY = this.s.player.y;
    this.s.checkpoint.y = this.s.player.y;
    for (const e of this.s.enemies) if (!e.floating) drop(e);
    for (const b of this.s.bosses) drop(b);
  }

  // ------------------------------------------------------------------ public helpers

  rand(): number {
    return nextRandom(this.s);
  }

  emit(e: SimEvent): void {
    this.events.push(e);
  }

  activateCheat(): void {
    if (this.s.cheat) return;
    this.s.cheat = true;
    this.s.hearts = this.s.maxHearts;
    this.emit({ t: 'cheat' });
  }

  get arenaGroundY(): number {
    const c = surfaceBelow(this, (this.level.arena.x0 + this.level.arena.x1) / 2, 400, 800);
    return c ? c.y + c.h : 0;
  }

  moverIndex(id: number): number {
    return this.level.movers.findIndex((m) => m.id === id);
  }

  colliderById(id: number): Collider | undefined {
    return this.level.colliders.find((k) => k.id === id);
  }

  spawnProjectile(
    kind: ProjectileKind,
    x: number,
    y: number,
    w: number,
    h: number,
    vx: number,
    vy: number,
    life: number,
    targetX = 0,
  ): ProjectileState {
    const pr: ProjectileState = {
      id: this.s.nextId++,
      kind,
      x,
      y,
      w,
      h,
      vx,
      vy,
      life,
      landed: false,
      timer: 0,
      grounded: false,
      targetX,
      dead: false,
    };
    this.s.projectiles.push(pr);
    return pr;
  }

  explode(x: number, y: number, r: number, kind: string): void {
    this.s.explosions.push({ x, y, r, timer: 0.2, hurts: true });
    this.emit({ t: 'explode', x, y, r, kind });
  }

  // ------------------------------------------------------------------ damage, falls, knockouts

  /**
   * One hit of damage from an enemy, boss or hazard at fromX. The Protection Bubble absorbs it;
   * otherwise Vooo loses a heart and is knocked back. Returns true if the hit landed.
   */
  hurt(cause: string, fromX: number, opts: { ignoreInvuln?: boolean; knock?: boolean } = {}): boolean {
    const s = this.s;
    const p = s.player;
    if (p.mode !== 'play' || s.complete || s.cutscene) return false;
    if (!opts.ignoreInvuln && p.invuln > 0) return false;
    s.hits++;
    p.deathCause = cause;
    const away = p.x + p.w / 2 >= fromX ? 1 : -1;
    if (opts.knock !== false) {
      p.vx = away * PLAYER.hurtKnockX;
      p.vy = PLAYER.hurtKnockY;
      p.grounded = false;
      p.ground = null;
      p.jumps = 1;
      p.stun = PLAYER.hurtStun;
    }
    p.combo = 0;
    if (s.bubble) {
      s.bubble = false;
      p.invuln = PLAYER.bubbleInvuln;
      s.hitstop = 4;
      this.emit({ t: 'bubblePop', x: p.x + p.w / 2, y: p.y + p.h / 2 });
      return true;
    }
    if (!s.cheat) s.hearts = Math.max(0, s.hearts - 1);
    p.invuln = PLAYER.hurtInvuln;
    s.hitstop = 6;
    this.emit({ t: 'hurt', x: p.x + p.w / 2, y: p.y + p.h / 2, cause, hearts: s.hearts });
    if (s.hearts <= 0) this.knockOut(cause);
    return true;
  }

  /** Pit or lava: costs a heart (or the bubble), then Vooo is put back on the last safe ground. */
  fall(cause: 'pit' | 'lava'): void {
    const s = this.s;
    const p = s.player;
    if (p.mode !== 'play' || s.complete) return;
    s.hits++;
    p.deathCause = cause;
    const x = p.x + p.w / 2;
    const y = Math.max(p.y, -80);
    if (s.bubble) {
      s.bubble = false;
      this.emit({ t: 'bubblePop', x, y });
    } else if (!s.cheat) {
      s.hearts = Math.max(0, s.hearts - 1);
      this.emit({ t: 'hurt', x, y, cause, hearts: s.hearts });
    }
    if (s.hearts <= 0) {
      this.knockOut(cause);
      return;
    }
    p.mode = 'fall';
    p.deadTimer = PLAYER.fallTime;
    p.deathCause = cause;
    p.vx = 0;
    p.vy = 0;
    s.hitstop = 4;
    this.emit({ t: 'fall', x, y, cause });
  }

  /** No hearts left: a short knocked-out animation, then the sim waits for Try again. */
  knockOut(cause: string): void {
    const s = this.s;
    const p = s.player;
    p.mode = 'dead';
    p.deadTimer = PLAYER.deathTime;
    p.deathCause = cause;
    p.vx = 0;
    p.vy = 0;
    p.stun = 0;
    s.knockouts++;
    s.hitstop = 8;
    this.emit({ t: 'death', x: p.x + p.w / 2, y: p.y + p.h / 2, cause });
  }

  /** Back on the last safe ground after a fall. */
  respawnSafe(): void {
    const p = this.s.player;
    this.placePlayer(p.safeX, p.safeY + 30);
  }

  /** Try again after a knockout: full hearts at the last checkpoint (or the arena entrance). */
  continueFromCheckpoint(): void {
    const s = this.s;
    if (!s.knockedOut && s.player.mode !== 'dead') return;
    s.knockedOut = false;
    s.hearts = s.maxHearts;
    s.bubble = s.abilities.bubble;
    if (s.arenaActive) {
      this.placePlayer(this.level.arena.respawnX, this.arenaGroundY + 40);
      this.resetBossesForRetry();
    } else {
      this.placePlayer(s.checkpoint.x, s.checkpoint.y + 30);
      s.player.safeX = s.checkpoint.x;
      s.player.safeY = s.checkpoint.y;
    }
    // called between steps: the next step would clear the respawn before the renderer (which
    // keeps Vooo hidden after a death until it hears it) or the sounds ever saw it
    this.carried.push(...this.events.splice(0));
  }

  private resetBossesForRetry(): void {
    const s = this.s;
    for (const b of s.bosses) {
      if (b.mode === 'dead' || b.mode === 'dying') continue;
      b.x = Math.min(b.maxX - b.w, Math.max(b.minX, b.homeX));
      b.vx = 0;
      b.invuln = Math.max(b.invuln, 0.5);
      b.mode = 'walk';
      b.actionTimer = 1.6;
      b.attackTimer = Math.max(b.attackTimer, 2.2);
    }
    s.projectiles = s.projectiles.filter((pr) => pr.kind === 'peel' && pr.landed);
    s.explosions.length = 0;
  }

  private placePlayer(x: number, y: number): void {
    const p = this.s.player;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.mode = 'play';
    p.grounded = false;
    p.ground = null;
    p.jumps = 1;
    p.combo = 0;
    p.buffer = 0;
    p.stun = 0;
    p.invuln = PLAYER.respawnInvuln;
    p.facing = 1;
    this.emit({ t: 'respawn', x: p.x + p.w / 2, y: p.y });
  }

  // ------------------------------------------------------------------ main step

  step(input: InputFrame): void {
    this.events.length = 0;
    if (this.carried.length) {
      this.events.push(...this.carried);
      this.carried.length = 0;
    }
    const s = this.s;
    if (s.knockedOut) return;
    if (s.hitstop > 0) {
      s.hitstop--;
      // never swallow a jump press that happens during the freeze
      if (input.jump && !s.prevJump) s.player.queuedPress = true;
      s.prevJump = input.jump;
      return;
    }
    s.frame++;
    s.time += DT;
    if (s.cutscene) {
      // the world holds its breath while Vooo raises a Heart Container
      s.cutscene.timer -= DT;
      // the opened chest keeps animating while everything else holds still
      for (const c of s.chests) if (c.opened) c.t += DT;
      settlePlayer(this);
      if (s.cutscene.timer <= 0) s.cutscene = null;
      s.prevJump = input.jump;
      s.prevFire = !!input.fire;
      return;
    }
    if (!s.complete && s.player.mode === 'play') s.levelTime += DT;

    this.updateMovers();
    this.updateCrumbles();
    this.rebuildDynamic();
    updatePlayer(this, input);
    updateFeatures(this, input.down);
    updateSongGate(this, input.song);
    updateTemple(this, input);
    updateEyes(this);
    updateEnemies(this);
    updateBosses(this);
    updateBarrelSpawners(this);
    updateProjectiles(this);
    updateExplosions(this);
    updateSlingshot(this, input);
    updateSword(this);
    updateHens(this);
    updatePebbles(this);
    updateBells(this);
    if (s.player.mode === 'play') {
      updateCheckpoints(this);
      updateChests(this);
      interactions(this, input);
    }
    updateArena(this);
    updateContainer(this);
    if (s.complete) s.completeTimer += DT;
    s.prevJump = input.jump;
  }

  // ------------------------------------------------------------------ movers & crumbles

  private updateMovers(): void {
    const s = this.s;
    this.level.movers.forEach((def, i) => {
      const p = moverPosition(def, s.time);
      const m = s.movers[i];
      m.dx = p.x - m.x;
      m.dy = p.y - m.y;
      m.x = p.x;
      m.y = p.y;
    });
  }

  private updateCrumbles(): void {
    const s = this.s;
    const p = s.player;
    this.level.crumbles.forEach((def, i) => {
      const c = s.crumbles[i];
      if (c.stage === 'solid') {
        if (p.grounded && p.ground?.kind === 'crumble' && p.ground.id === def.id) {
          c.stage = 'shaking';
          c.timer = 0.55;
          this.emit({ t: 'crumble', id: def.id });
        }
      } else if (c.stage === 'shaking') {
        c.timer -= DT;
        if (c.timer <= 0) {
          c.stage = 'fallen';
          c.timer = 3.2;
        }
      } else {
        c.timer -= DT;
        if (c.timer <= 0 && !overlaps(p, { x: def.x - 4, y: def.y - 4, w: def.w + 8, h: def.h + 70 })) {
          c.stage = 'solid';
        }
      }
    });
  }
}

/**
 * A deep copy of the simulation state. The state is plain data (objects, arrays, numbers, strings,
 * booleans, null), so a straight walk copies it 2-4x faster than structuredClone, and the solver
 * bot clones a world for every move it tries.
 */
export function copyState<T>(v: T): T {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    const n = v.length;
    const o = new Array(n);
    for (let i = 0; i < n; i++) o[i] = copyState(v[i]);
    return o as T;
  }
  const o: Record<string, unknown> = {};
  for (const k in v) o[k] = copyState((v as Record<string, unknown>)[k]);
  return o as T;
}
