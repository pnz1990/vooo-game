import { DT, PHYS, PLAYER, SCORE, WORLD } from './constants';
import {
  StaticGrid,
  circleRect,
  moveBody,
  overlaps,
  overlapsShrunk,
  surfaceBelow,
  type CollisionWorld,
} from './collision';
import { moverPosition, slicerPhase } from './hazards';
import { nextRandom, randRange } from './rng';
import type {
  BossState,
  Collider,
  EnemyState,
  InputFrame,
  LevelDef,
  PlayerState,
  ProjectileKind,
  ProjectileState,
  Rect,
  SimEvent,
  WorldState,
} from './types';

export interface WorldOptions {
  lives?: number;
  cheat?: boolean;
  seed?: number;
  score?: number;
}

const GATE_W = 28;
const GATE_H = 900;

function approach(v: number, target: number, delta: number): number {
  if (v < target) return Math.min(v + delta, target);
  if (v > target) return Math.max(v - delta, target);
  return v;
}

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
    deadTimer: 0,
    deathCause: '',
    airTime: 0,
    downHeld: 0,
    dropTimer: 0,
    inSyrup: false,
    onPeel: false,
    combo: 0,
    safeX: level.spawn.x,
    safeY: level.spawn.y,
    runDist: 0,
    lastStepDist: 0,
    queuedPress: false,
  };
  let nextId = 1;
  const enemies: EnemyState[] = level.enemies.map((e) => {
    const size = e.kind === 'cherry' ? { w: 44, h: 40 } : e.kind === 'banana' ? { w: 34, h: 50 } : { w: 40, h: 42 };
    return {
      id: nextId++,
      kind: e.kind,
      x: e.x,
      y: e.y,
      w: size.w,
      h: size.h,
      vx: 0,
      vy: 0,
      grounded: false,
      ground: null,
      dir: e.dir,
      alive: true,
      awake: false,
      mode: 'walk',
      timer: 0,
      hopTimer: 1 + ((e.x * 7) % 100) / 100,
      throwTimer: 2.5 + ((e.x * 13) % 100) / 50,
    };
  });
  const bosses: BossState[] = level.bosses.map((b) => {
    const size = b.kind === 'cherry' ? { w: 124, h: 112 } : b.kind === 'banana' ? { w: 104, h: 150 } : { w: 112, h: 120 };
    return {
      id: nextId++,
      kind: b.kind,
      x: b.x,
      y: 0,
      w: size.w,
      h: size.h,
      vx: 0,
      vy: 0,
      grounded: false,
      ground: null,
      hp: b.hp,
      maxHp: b.hp,
      dir: -1,
      mode: 'sleep',
      timer: 0,
      invuln: 0,
      actionTimer: 1.2,
      attackTimer: 2.2,
      hitFlash: 0,
      speedScale: b.speedScale ?? 1,
      shockwaves: !!b.shockwaves,
      bombs: !!b.bombs,
      missiles: !!b.missiles,
      minX: level.arena.x0 + 10,
      maxX: level.arena.x1 - 10,
      homeX: b.x,
    };
  });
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
    coins: 0,
    coinsTotal: 0,
    score: opts.score ?? 0,
    lives: opts.cheat ? PLAYER.cheatLives : (opts.lives ?? PLAYER.startLives),
    cheat: !!opts.cheat,
    stomps: 0,
    deaths: 0,
    arenaActive: false,
    arenaCleared: level.bosses.length === 0,
    gateLeftClosed: false,
    gateRightClosed: level.bosses.length > 0,
    complete: false,
    completeTimer: 0,
    gameOver: false,
    timeBonus: 0,
    levelTime: 0,
  };
}

export class World implements CollisionWorld {
  readonly grid: StaticGrid;
  s: WorldState;
  events: SimEvent[] = [];
  private dynamic: Collider[] = [];
  private playerPrevY = 0;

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
    return new World(this.level, {}, { grid: this.grid, state: structuredClone(this.s) });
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
    for (const e of this.s.enemies) drop(e);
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
    this.s.lives = PLAYER.cheatLives;
    this.emit({ t: 'cheat' });
  }

  get arenaGroundY(): number {
    const c = surfaceBelow(this, (this.level.arena.x0 + this.level.arena.x1) / 2, 400, 800);
    return c ? c.y + c.h : 0;
  }

  // ------------------------------------------------------------------ main step

  step(input: InputFrame): void {
    this.events.length = 0;
    const s = this.s;
    if (s.gameOver) return;
    if (s.hitstop > 0) {
      s.hitstop--;
      // never swallow a jump press that happens during the freeze
      if (input.jump && !s.prevJump) s.player.queuedPress = true;
      s.prevJump = input.jump;
      return;
    }
    s.frame++;
    s.time += DT;
    if (!s.complete && s.player.mode === 'play') s.levelTime += DT;

    this.updateMovers();
    this.updateCrumbles();
    this.rebuildDynamic();
    this.updatePlayer(input);
    this.updateEnemies();
    this.updateBosses();
    this.updateBarrelSpawners();
    this.updateProjectiles();
    this.updateExplosions();
    if (s.player.mode === 'play') this.interactions(input);
    this.updateArena();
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

  // ------------------------------------------------------------------ player

  private updatePlayer(input: InputFrame): void {
    const s = this.s;
    const p = s.player;
    this.playerPrevY = p.y;

    if (p.mode === 'dead') {
      p.deadTimer -= DT;
      if (p.deadTimer <= 0) this.respawnOrGameOver();
      return;
    }

    p.invuln = Math.max(0, p.invuln - DT);

    if (p.mode === 'won') {
      // Celebration: walk to the flag and stop.
      const target = this.level.goal.x + 40;
      const dir = p.x + p.w / 2 < target ? 1 : 0;
      p.vx = approach(p.vx, dir * 150, PHYS.groundAccel * DT);
      p.vy = Math.max(p.vy - PHYS.gravityDown * DT, -PHYS.maxFall);
      const r = moveBody(this, p, p.vx * DT, p.vy * DT, { dropThrough: false });
      if (r.landed) {
        p.vy = 0;
        p.grounded = true;
      }
      if (dir) p.facing = 1;
      return;
    }

    // ---- carried by the ground we stood on last frame
    let carryX = 0;
    if (p.grounded && p.ground) {
      if (p.ground.kind === 'mover') {
        const idx = this.level.movers.findIndex((m) => m.id === p.ground!.id);
        if (idx >= 0) {
          carryX += s.movers[idx].dx;
          p.y += s.movers[idx].dy;
        }
      } else if (p.ground.kind === 'conveyor') {
        const c = this.level.colliders.find((k) => k.id === p.ground!.id);
        if (c) carryX += c.surfaceVx * DT;
      }
    }

    // ---- surfaces
    const wasOnPeel = p.onPeel;
    p.inSyrup = p.grounded && this.level.syrup.some((r) => overlaps(p, { x: r.x, y: r.y, w: r.w, h: r.h + 4 }));
    p.onPeel = p.grounded && this.touchingPeel(p);

    // ---- horizontal control
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const maxSpeed = PHYS.runMax * (p.inSyrup ? PHYS.syrupSpeedScale : 1);
    let accel: number;
    if (p.grounded) {
      if (p.onPeel) accel = dir !== 0 ? PHYS.slipperyAccel : PHYS.slipperyDecel;
      else if (dir !== 0) accel = p.vx !== 0 && Math.sign(p.vx) !== dir ? PHYS.turnAccel : PHYS.groundAccel;
      else accel = PHYS.groundDecel;
    } else {
      accel = dir !== 0 ? PHYS.airAccel : PHYS.airDecel;
    }
    if (p.onPeel && !wasOnPeel && Math.abs(p.vx) > 40) {
      p.vx = Math.sign(p.vx) * 360;
      this.emit({ t: 'slip', x: p.x + p.w / 2, y: p.y });
    }
    if (Math.abs(p.vx) > maxSpeed && p.grounded && !p.onPeel && Math.sign(p.vx) === dir) {
      p.vx = approach(p.vx, dir * maxSpeed, PHYS.groundDecel * DT);
    } else {
      p.vx = approach(p.vx, dir * maxSpeed, accel * DT);
    }
    if (dir !== 0) p.facing = dir as 1 | -1;

    // ---- jumping
    const jumpPressed = (input.jump && !s.prevJump) || p.queuedPress;
    p.queuedPress = false;
    if (jumpPressed) p.buffer = PHYS.jumpBuffer;
    else p.buffer = Math.max(0, p.buffer - DT);

    if (p.grounded) {
      p.coyote = PHYS.coyoteTime;
      p.jumps = 0;
    } else {
      p.coyote = Math.max(0, p.coyote - DT);
      if (p.coyote <= 0 && p.jumps === 0) p.jumps = 1; // walked off a ledge: only the air jump remains
    }

    // drop through one-way platforms by holding down
    const onOneway = p.grounded && p.ground && ['platform', 'mover', 'conveyor', 'crumble'].includes(p.ground.kind);
    if (input.down && onOneway) {
      p.downHeld += DT;
      if (p.downHeld >= PHYS.dropThroughHold) {
        p.dropTimer = 0.22;
        p.downHeld = 0;
        p.grounded = false;
        p.ground = null;
        p.coyote = 0;
        p.jumps = 1;
      }
    } else {
      p.downHeld = 0;
    }
    p.dropTimer = Math.max(0, p.dropTimer - DT);

    if (p.buffer > 0) {
      if (p.jumps === 0 && (p.grounded || p.coyote > 0)) {
        p.vy = PHYS.jumpVel * (p.inSyrup ? PHYS.syrupJumpScale : 1);
        p.jumps = 1;
        p.buffer = 0;
        p.coyote = 0;
        p.grounded = false;
        p.ground = null;
        this.emit({ t: 'jump', x: p.x + p.w / 2, y: p.y });
      } else if (p.jumps === 1 && jumpPressed && !p.grounded) {
        p.vy = PHYS.doubleJumpVel;
        p.jumps = 2;
        p.buffer = 0;
        this.emit({ t: 'doubleJump', x: p.x + p.w / 2, y: p.y });
      }
    }

    // ---- gravity
    let g: number;
    if (p.vy > 0) g = input.jump ? PHYS.gravityUp : PHYS.gravityUpCut;
    else g = PHYS.gravityDown;
    if (input.jump && Math.abs(p.vy) < PHYS.apexHangSpeed && !p.grounded) g *= PHYS.apexHangGravityScale;
    p.vy = Math.max(p.vy - g * DT, -PHYS.maxFall);

    // ---- move
    const wasGrounded = p.grounded;
    const fallSpeed = -p.vy;
    const res = moveBody(
      this,
      p,
      p.vx * DT + carryX,
      p.vy * DT,
      { dropThrough: p.dropTimer > 0 },
      p.vy > 0 ? PHYS.cornerCorrection : 0,
    );
    if ((res.hitLeft && p.vx < 0) || (res.hitRight && p.vx > 0)) p.vx = 0;
    if (res.hitCeiling && p.vy > 0) p.vy = 0;
    if (res.landed) {
      if (!wasGrounded) {
        this.emit({ t: 'land', x: p.x + p.w / 2, y: p.y, impact: fallSpeed });
      }
      p.vy = 0;
      p.grounded = true;
      p.ground = res.ground;
      p.combo = 0;
      p.airTime = 0;
    } else {
      p.grounded = false;
      p.ground = null;
      p.airTime += DT;
    }

    // footsteps
    if (p.grounded && Math.abs(p.vx) > 60) {
      p.runDist += Math.abs(p.vx) * DT;
      if (p.runDist - p.lastStepDist > 48) {
        p.lastStepDist = p.runDist;
        this.emit({ t: 'step', x: p.x + p.w / 2, y: p.y });
      }
    }

    if (p.y < WORLD.deathY) {
      this.killPlayer('pit', true);
      return;
    }

    // remember a safe spot to respawn on
    if (s.frame % 4 === 0) this.trackSafeSpot();
  }

  private touchingPeel(p: Rect): boolean {
    const feet = { x: p.x + 4, y: p.y - 2, w: p.w - 8, h: 14 };
    for (const r of this.level.peels) if (overlaps(feet, r)) return true;
    for (const pr of this.s.projectiles) {
      if (pr.kind === 'peel' && pr.landed && !pr.dead && overlaps(feet, pr)) return true;
    }
    return false;
  }

  private trackSafeSpot(): void {
    const s = this.s;
    const p = s.player;
    if (!p.grounded || !p.ground || s.arenaActive) return;
    if (!['ground', 'rock', 'block', 'platform'].includes(p.ground.kind)) return;
    if (p.inSyrup || p.onPeel) return;
    const cx = p.x + p.w / 2;
    // solid footing well past both edges of the body
    if (!surfaceBelow(this, p.x - 26, p.y, 2) || !surfaceBelow(this, p.x + p.w + 26, p.y, 2)) return;
    for (const l of this.level.lava) if (l.x < cx + 110 && l.x + l.w > cx - 110) return;
    for (const sl of this.level.slicers) if (Math.abs(sl.x - cx) < 180) return;
    for (const e of s.enemies) if (e.alive && Math.abs(e.x + e.w / 2 - cx) < 150 && Math.abs(e.y - p.y) < 160) return;
    for (const pr of s.projectiles) if (!pr.dead && Math.abs(pr.x - cx) < 160) return;
    p.safeX = p.x;
    p.safeY = p.y;
  }

  killPlayer(cause: string, ignoreInvuln = false): void {
    const s = this.s;
    const p = s.player;
    if (p.mode !== 'play' || s.complete) return;
    if (!ignoreInvuln && p.invuln > 0) return;
    p.mode = 'dead';
    p.deadTimer = PLAYER.deathTime;
    p.deathCause = cause;
    p.vx = 0;
    p.vy = 0;
    s.deaths++;
    s.lives = Math.max(0, s.lives - 1);
    s.hitstop = 8;
    this.emit({ t: 'death', x: p.x + p.w / 2, y: p.y + p.h / 2, cause });
  }

  private respawnOrGameOver(): void {
    const s = this.s;
    const p = s.player;
    if (s.lives <= 0) {
      s.gameOver = true;
      this.emit({ t: 'gameOver' });
      return;
    }
    if (s.arenaActive) {
      p.x = this.level.arena.respawnX;
      p.y = this.arenaGroundY + 40;
      // bosses back off to their side so the restart is fair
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
    } else {
      p.x = p.safeX;
      p.y = p.safeY + 30;
    }
    p.vx = 0;
    p.vy = 0;
    p.mode = 'play';
    p.grounded = false;
    p.ground = null;
    p.jumps = 1;
    p.combo = 0;
    p.buffer = 0;
    p.invuln = PLAYER.respawnInvuln;
    p.facing = 1;
    this.emit({ t: 'respawn', x: p.x + p.w / 2, y: p.y });
  }

  // ------------------------------------------------------------------ enemies

  private updateEnemies(): void {
    const s = this.s;
    const p = s.player;
    const base = this.level.enemySpeed;
    for (const e of s.enemies) {
      if (!e.alive) {
        e.timer += DT;
        continue;
      }
      if (!e.awake) {
        if (Math.abs(e.x - p.x) < WORLD.activationRange) e.awake = true;
        else continue;
      }
      const speed = base * (e.kind === 'cherry' ? 1.12 : e.kind === 'banana' ? 0.78 : 1);

      // carried by conveyors / movers
      let carryX = 0;
      if (e.grounded && e.ground) {
        if (e.ground.kind === 'conveyor') {
          const c = this.level.colliders.find((k) => k.id === e.ground!.id);
          if (c) carryX = c.surfaceVx * DT;
        } else if (e.ground.kind === 'mover') {
          const idx = this.level.movers.findIndex((m) => m.id === e.ground!.id);
          if (idx >= 0) {
            carryX = s.movers[idx].dx;
            e.y += s.movers[idx].dy;
          }
        }
      }

      if (e.mode === 'windup') {
        e.vx = 0;
        e.timer -= DT;
        if (e.timer <= 0) {
          this.throwPeel(e);
          e.mode = 'walk';
        }
      } else {
        e.vx = e.dir * speed;
      }

      // cherries hop
      if (e.kind === 'cherry' && e.grounded) {
        e.hopTimer -= DT;
        if (e.hopTimer <= 0) {
          const ahead = e.dir > 0 ? e.x + e.w + 34 : e.x - 34;
          if (surfaceBelow(this, ahead, e.y, 6)) {
            e.vy = 340;
            e.grounded = false;
            this.emit({ t: 'enemyHop', id: e.id });
          }
          e.hopTimer = randRange(s, 1.3, 2.5);
        }
      }

      // bananas throw peels at the player
      if (e.kind === 'banana' && e.mode === 'walk') {
        e.throwTimer -= DT;
        const dx = p.x - e.x;
        if (e.throwTimer <= 0) {
          if (p.mode === 'play' && Math.abs(dx) < 520 && Math.abs(dx) > 70 && Math.abs(p.y - e.y) < 260) {
            e.mode = 'windup';
            e.timer = 0.42;
            e.dir = dx > 0 ? 1 : -1;
            this.emit({ t: 'throw', id: e.id, x: e.x + e.w / 2, y: e.y + e.h });
          }
          e.throwTimer = randRange(s, 3, 5);
        }
      }

      // turn around at ledges
      if (e.grounded) {
        const front = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
        if (!surfaceBelow(this, front, e.y, 8)) {
          e.dir = (e.dir * -1) as 1 | -1;
          if (e.mode === 'walk') e.vx = e.dir * speed;
        }
      }

      e.vy = Math.max(e.vy - PHYS.gravityDown * DT, -PHYS.maxFall);
      const res = moveBody(this, e, e.vx * DT + carryX, e.vy * DT, { dropThrough: false });
      if ((res.hitLeft && e.dir < 0) || (res.hitRight && e.dir > 0)) e.dir = (e.dir * -1) as 1 | -1;
      if (res.landed) {
        e.vy = 0;
        e.grounded = true;
        e.ground = res.ground;
      } else {
        e.grounded = false;
        e.ground = null;
      }
      if (res.hitCeiling) e.vy = Math.min(0, e.vy);

      if (e.y < WORLD.deathY) {
        e.alive = false;
        e.mode = 'fallen';
        continue;
      }
      for (const l of this.level.lava) {
        if (overlaps(e, { x: l.x, y: l.y, w: l.w, h: l.h - 6 })) {
          e.alive = false;
          e.mode = 'popped';
          e.timer = 0;
          this.emit({ t: 'enemyPop', id: e.id, x: e.x + e.w / 2, y: e.y + e.h / 2, kind: e.kind });
          break;
        }
      }
    }
  }

  private throwPeel(e: EnemyState): void {
    const p = this.s.player;
    const sx = e.x + e.w / 2;
    const sy = e.y + e.h + 6;
    const dx = p.x + p.w / 2 - sx;
    const vx = Math.max(-340, Math.min(340, dx / 0.8));
    this.spawnProjectile('peel', sx - 14, sy, 28, 12, vx, 420, 8);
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

  // ------------------------------------------------------------------ bosses

  private updateBosses(): void {
    const s = this.s;
    const p = s.player;
    for (const b of s.bosses) {
      if (b.mode === 'dead') continue;
      b.invuln = Math.max(0, b.invuln - DT);
      b.hitFlash = Math.max(0, b.hitFlash - DT);

      if (b.mode === 'sleep') {
        if (s.arenaActive) {
          b.mode = 'intro';
          b.timer = 1.4;
          this.emit({ t: 'bossWake', id: b.id, kind: b.kind });
        }
      } else if (b.mode === 'intro') {
        b.timer -= DT;
        b.dir = p.x < b.x ? -1 : 1;
        if (b.timer <= 0) {
          b.mode = 'walk';
          b.actionTimer = 0.8;
        }
      } else if (b.mode === 'dying') {
        b.timer -= DT;
        b.vx = approach(b.vx, 0, 600 * DT);
        if (b.timer <= 0) b.mode = 'dead';
      } else if (b.mode === 'stun') {
        b.timer -= DT;
        b.vx = approach(b.vx, 0, 700 * DT);
        if (b.timer <= 0) {
          b.mode = 'walk';
          b.actionTimer = Math.min(b.actionTimer, 0.7);
        }
      } else {
        this.bossBrain(b);
      }

      const grav = b.kind === 'cherry' ? 1900 : 2100;
      b.vy = Math.max(b.vy - grav * DT, -PHYS.maxFall);
      const wasGrounded = b.grounded;
      const fall = -b.vy;
      const res = moveBody(this, b, b.vx * DT, b.vy * DT, { dropThrough: true });
      // keep inside the arena
      if (b.x < b.minX) {
        b.x = b.minX;
        if (b.vx < 0) b.vx = b.mode === 'walk' || b.mode === 'jump' ? -b.vx : 0;
        b.dir = 1;
      } else if (b.x + b.w > b.maxX) {
        b.x = b.maxX - b.w;
        if (b.vx > 0) b.vx = b.mode === 'walk' || b.mode === 'jump' ? -b.vx : 0;
        b.dir = -1;
      }
      if (res.hitLeft || res.hitRight) b.dir = (b.dir * -1) as 1 | -1;
      if (res.landed) {
        b.vy = 0;
        b.grounded = true;
        b.ground = res.ground;
        if (!wasGrounded && fall > 300 && b.mode !== 'sleep') {
          const heavy = b.kind !== 'cherry' || fall > 700;
          this.emit({ t: 'bossLand', id: b.id, x: b.x + b.w / 2, y: b.y, heavy });
          if (b.mode === 'jump') {
            b.mode = 'walk';
            if (b.shockwaves && b.hp <= Math.ceil(b.maxHp * 0.6)) {
              const gy = b.y;
              this.spawnProjectile('shockwave', b.x - 26, gy, 26, 30, -300, 0, 3.2);
              this.spawnProjectile('shockwave', b.x + b.w, gy, 26, 30, 300, 0, 3.2);
              this.emit({ t: 'shockwave', x: b.x + b.w / 2, y: gy });
            }
          }
        }
      } else {
        b.grounded = false;
        b.ground = null;
      }
    }
  }

  private bossBrain(b: BossState): void {
    const s = this.s;
    const p = s.player;
    const hurtRatio = 1 - b.hp / b.maxHp;
    const rage = 1 + hurtRatio * 0.55;
    const toPlayer = p.x + p.w / 2 - (b.x + b.w / 2);

    if (b.kind === 'strawberry') {
      if (b.mode === 'walk') {
        b.vx = b.dir * 120 * b.speedScale * rage;
        b.actionTimer -= DT;
        if (b.actionTimer <= 0 && b.grounded) {
          b.mode = 'jump';
          b.dir = toPlayer < 0 ? -1 : 1;
          b.vy = 700;
          b.vx = Math.max(-230, Math.min(230, toPlayer * 1.1));
          b.grounded = false;
          b.actionTimer = randRange(s, 1.5, 2.7) / rage;
          this.emit({ t: 'bossJump', id: b.id });
        }
      }
    } else if (b.kind === 'cherry') {
      // Bouncy movement: short pauses then hops toward the player.
      if (b.mode === 'walk') {
        if (b.grounded) {
          b.vx = approach(b.vx, 0, 900 * DT);
          b.actionTimer -= DT;
          if (b.actionTimer <= 0) {
            b.dir = toPlayer < 0 ? -1 : 1;
            const big = this.rand() < 0.3;
            b.vy = big ? 760 : 520;
            b.vx = b.dir * (big ? 210 : 160) * b.speedScale * rage;
            b.mode = 'jump';
            b.grounded = false;
            b.actionTimer = randRange(s, 0.35, 0.8) / rage;
            this.emit({ t: 'bossJump', id: b.id });
          }
        }
        if (b.bombs && b.hp <= Math.ceil(b.maxHp / 2) + 1) {
          b.attackTimer -= DT;
          if (b.attackTimer <= 0 && b.grounded) {
            b.mode = 'windup';
            b.timer = 0.55;
            b.vx = 0;
            this.emit({ t: 'bossAttack', id: b.id, kind: 'bombs' });
          }
        }
      } else if (b.mode === 'windup') {
        b.timer -= DT;
        if (b.timer <= 0) {
          const px = p.x + p.w / 2;
          const sx = b.x + b.w / 2;
          for (const off of [-80, 80]) {
            const tx = Math.max(b.minX + 40, Math.min(b.maxX - 40, px + off));
            const t = 1.0;
            this.spawnProjectile('bomb', sx - 15, b.y + b.h, 30, 30, (tx - sx) / t, 700, 6, tx);
          }
          b.attackTimer = randRange(s, 3.4, 4.4) / rage;
          b.mode = 'walk';
          b.actionTimer = 0.6;
        }
      }
    } else {
      // Banana boss: stalks the player, hops, and lobs banana missiles.
      if (b.mode === 'walk') {
        const want = Math.abs(toPlayer) > 60 ? Math.sign(toPlayer) : 0;
        if (want !== 0) b.dir = want as 1 | -1;
        b.vx = approach(b.vx, want * 105 * b.speedScale * rage, 900 * DT);
        b.actionTimer -= DT;
        if (b.actionTimer <= 0 && b.grounded) {
          b.mode = 'jump';
          b.vy = 640;
          b.vx = Math.max(-200, Math.min(200, toPlayer));
          b.grounded = false;
          b.actionTimer = randRange(s, 2.2, 3.4) / rage;
          this.emit({ t: 'bossJump', id: b.id });
        }
        b.attackTimer -= DT;
        if (b.missiles && b.attackTimer <= 0 && b.grounded) {
          b.mode = 'windup';
          b.timer = 0.6;
          b.vx = 0;
          this.emit({ t: 'bossAttack', id: b.id, kind: 'missiles' });
        }
      } else if (b.mode === 'windup') {
        b.timer -= DT;
        if (b.timer <= 0) {
          const px = p.x + p.w / 2;
          const sx = b.x + b.w / 2;
          const sy = b.y + b.h - 10;
          const gy = this.arenaGroundY;
          const targets = b.hp <= b.maxHp / 2 ? [px - 110, px + 110] : [px];
          for (const tx0 of targets) {
            const tx = Math.max(b.minX + 30, Math.min(b.maxX - 30, tx0));
            const t = 1.15;
            const g = 900;
            const vy = (gy - sy + 0.5 * g * t * t) / t;
            this.spawnProjectile('missile', sx - 14, sy, 28, 28, (tx - sx) / t, vy, 5, tx);
          }
          this.emit({ t: 'missile', x: sx, y: sy });
          b.attackTimer = (b.hp <= b.maxHp / 2 ? randRange(s, 1.9, 2.5) : randRange(s, 2.4, 3.0)) / Math.sqrt(rage);
          b.mode = 'walk';
        }
      }
    }
  }

  // ------------------------------------------------------------------ factory barrels

  private updateBarrelSpawners(): void {
    const s = this.s;
    const p = s.player;
    for (const sp of this.level.barrelSpawners) {
      const prev = Math.floor((s.time - DT + sp.phase) / sp.interval);
      const now = Math.floor((s.time + sp.phase) / sp.interval);
      if (now !== prev && Math.abs(p.x - sp.x) < 1300) {
        const pr = this.spawnProjectile('barrel', sp.x - 17, sp.y, 34, 34, sp.dir * 130, 0, 30);
        pr.targetX = sp.dir;
        this.emit({ t: 'barrelSpawn', x: sp.x, y: sp.y });
      }
    }
  }

  // ------------------------------------------------------------------ projectiles

  private updateProjectiles(): void {
    const s = this.s;
    for (const pr of s.projectiles) {
      if (pr.dead) continue;
      pr.timer += DT;
      pr.life -= DT;
      if (pr.life <= 0) {
        pr.dead = true;
        continue;
      }
      switch (pr.kind) {
        case 'peel': {
          if (pr.landed) break;
          pr.vy = Math.max(pr.vy - 1400 * DT, -PHYS.maxFall);
          const body = { ...pr, grounded: false, ground: null };
          const r = moveBody(this, body, pr.vx * DT, pr.vy * DT, { dropThrough: false });
          pr.x = body.x;
          pr.y = body.y;
          if (r.hitLeft || r.hitRight) pr.vx = 0;
          if (r.landed) {
            pr.landed = true;
            pr.vx = 0;
            pr.vy = 0;
            pr.life = 6;
            pr.w = 34;
            pr.x -= 3;
          }
          break;
        }
        case 'bomb': {
          if (pr.landed) {
            if (pr.timer >= 0.95) {
              this.explode(pr.x + pr.w / 2, pr.y + 12, 70, 'bomb');
              pr.dead = true;
            }
            break;
          }
          pr.vy = Math.max(pr.vy - 1400 * DT, -PHYS.maxFall);
          const body = { ...pr, grounded: false, ground: null };
          const r = moveBody(this, body, pr.vx * DT, pr.vy * DT, { dropThrough: true });
          pr.x = body.x;
          pr.y = body.y;
          if (r.hitLeft || r.hitRight) pr.vx = -pr.vx * 0.4;
          if (r.landed) {
            pr.landed = true;
            pr.vx = 0;
            pr.vy = 0;
            pr.timer = 0;
          }
          break;
        }
        case 'missile': {
          pr.vy = Math.max(pr.vy - 900 * DT, -PHYS.maxFall);
          const body = { ...pr, grounded: false, ground: null };
          const r = moveBody(this, body, pr.vx * DT, pr.vy * DT, { dropThrough: true });
          pr.x = body.x;
          pr.y = body.y;
          if (r.landed || r.hitLeft || r.hitRight || r.hitCeiling) {
            this.explode(pr.x + pr.w / 2, pr.y + 8, 48, 'missile');
            pr.dead = true;
          }
          break;
        }
        case 'shockwave': {
          const body = { ...pr, grounded: false, ground: null };
          const r = moveBody(this, body, pr.vx * DT, 0, { dropThrough: true });
          pr.x = body.x;
          if (r.hitLeft || r.hitRight) pr.dead = true;
          if (pr.x < this.level.arena.x0 - 40 || pr.x > this.level.arena.x1 + 40) pr.dead = true;
          break;
        }
        case 'barrel': {
          let carryX = 0;
          if (pr.grounded) {
            const c = surfaceBelow(this, pr.x + pr.w / 2, pr.y, 2);
            if (c && c.kind === 'conveyor') carryX = c.surfaceVx * DT;
          }
          pr.vy = Math.max(pr.vy - PHYS.gravityDown * DT, -PHYS.maxFall);
          const body = { ...pr, grounded: pr.grounded, ground: null };
          const r = moveBody(this, body, pr.vx * DT + carryX, pr.vy * DT, { dropThrough: false });
          pr.x = body.x;
          pr.y = body.y;
          pr.grounded = r.landed;
          if (r.landed) pr.vy = 0;
          if (r.hitLeft || r.hitRight) {
            pr.dead = true;
            this.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 30, kind: 'barrel' });
          }
          if (pr.y < WORLD.deathY) pr.dead = true;
          for (const sl of this.level.slicers) {
            if (slicerPhase(sl, s.time).phase === 'on' && circleRect(sl.x, sl.y, sl.r, pr)) {
              pr.dead = true;
              this.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 30, kind: 'barrel' });
            }
          }
          break;
        }
      }
    }
    if (s.projectiles.length > 0 && s.frame % 30 === 0) {
      s.projectiles = s.projectiles.filter((pr) => !pr.dead);
    }
  }

  explode(x: number, y: number, r: number, kind: string): void {
    this.s.explosions.push({ x, y, r, timer: 0.2, hurts: true });
    this.emit({ t: 'explode', x, y, r, kind });
  }

  private updateExplosions(): void {
    const ex = this.s.explosions;
    for (let i = ex.length - 1; i >= 0; i--) {
      ex[i].timer -= DT;
      if (ex[i].timer <= 0) ex.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------ interactions

  private interactions(input: InputFrame): void {
    const s = this.s;
    const p = s.player;
    const prevBottom = this.playerPrevY;
    const falling = p.vy < 0;

    // lava
    for (const l of this.level.lava) {
      if (overlaps(p, { x: l.x + 4, y: l.y, w: l.w - 8, h: l.h - 8 })) {
        this.killPlayer('lava', true);
        return;
      }
    }

    // coins
    const cx = p.x + p.w / 2;
    this.level.coins.forEach((c, i) => {
      if (s.coinsTaken[i]) return;
      if (Math.abs(c.x - cx) > 60) return;
      if (circleRect(c.x, c.y, 20, p)) {
        s.coinsTaken[i] = true;
        s.coins++;
        s.coinsTotal++;
        s.score += SCORE.coin;
        this.emit({ t: 'coin', x: c.x, y: c.y, total: s.coins });
        if (s.coinsTotal % PLAYER.coinsPerLife === 0) {
          s.lives++;
          this.emit({ t: 'oneUp', x: c.x, y: c.y });
        }
      }
    });
    this.level.hearts.forEach((h, i) => {
      if (s.heartsTaken[i]) return;
      if (circleRect(h.x, h.y, 24, p)) {
        s.heartsTaken[i] = true;
        s.lives++;
        s.score += SCORE.heart;
        this.emit({ t: 'heart', x: h.x, y: h.y });
      }
    });

    // enemies
    for (const e of s.enemies) {
      if (!e.alive || !e.awake) continue;
      if (!overlapsShrunk(p, e, 3, 4)) continue;
      const stomp = falling && (prevBottom >= e.y + e.h * 0.5 || p.y >= e.y + e.h * 0.62);
      if (stomp) {
        e.alive = false;
        e.mode = 'squashed';
        e.timer = 0;
        this.bounce(input);
        p.y = Math.max(p.y, e.y + e.h * 0.62);
        p.combo++;
        const pts = Math.min(SCORE.stomp * 2 ** (p.combo - 1), SCORE.comboCap);
        s.score += pts;
        s.stomps++;
        s.hitstop = 3;
        this.emit({ t: 'stomp', x: e.x + e.w / 2, y: e.y + e.h, kind: e.kind, combo: p.combo, score: pts });
      } else if (p.invuln <= 0) {
        e.alive = false;
        e.mode = 'popped';
        e.timer = 0;
        if (e.kind === 'cherry') {
          this.emit({ t: 'explode', x: e.x + e.w / 2, y: e.y + e.h / 2, r: 50, kind: 'cherry' });
        } else {
          this.emit({ t: 'enemyPop', id: e.id, x: e.x + e.w / 2, y: e.y + e.h / 2, kind: e.kind });
        }
        this.killPlayer('enemy');
        return;
      }
    }

    // bosses
    for (const b of s.bosses) {
      if (b.mode === 'sleep' || b.mode === 'dying' || b.mode === 'dead') continue;
      if (!overlapsShrunk(p, b, 4, 10)) continue;
      const stomp = falling && (prevBottom >= b.y + b.h * 0.58 || p.y >= b.y + b.h * 0.68);
      if (stomp) {
        this.bounce(input, true);
        p.y = Math.max(p.y, b.y + b.h * 0.7);
        if (b.invuln <= 0 && b.mode !== 'intro') {
          b.hp--;
          b.invuln = 0.9;
          b.hitFlash = 0.35;
          s.score += SCORE.bossHit;
          s.hitstop = 6;
          const away = p.x + p.w / 2 < b.x + b.w / 2 ? 1 : -1;
          b.vx = away * 200;
          if (b.hp <= 0) {
            b.mode = 'dying';
            b.timer = 1.9;
            s.score += SCORE.bossDefeat;
            s.projectiles.forEach((pr) => {
              if (pr.kind !== 'peel') pr.dead = true;
            });
            this.emit({ t: 'bossDefeat', id: b.id, x: b.x + b.w / 2, y: b.y + b.h / 2, kind: b.kind });
          } else {
            b.mode = 'stun';
            b.timer = 0.65;
            this.emit({ t: 'bossHit', id: b.id, hp: b.hp, x: b.x + b.w / 2, y: b.y + b.h });
          }
          p.invuln = Math.max(p.invuln, 0.3);
        }
      } else if (b.mode !== 'stun' && b.mode !== 'intro' && p.invuln <= 0) {
        this.killPlayer('boss');
        return;
      }
    }

    // projectiles and hazards
    for (const pr of s.projectiles) {
      if (pr.dead) continue;
      if (pr.kind === 'peel') continue;
      if (pr.kind === 'barrel') {
        if (!overlapsShrunk(p, pr, 3, 3)) continue;
        if (falling && (prevBottom >= pr.y + pr.h * 0.5 || p.y >= pr.y + pr.h * 0.6)) {
          pr.dead = true;
          this.bounce(input);
          p.combo++;
          s.score += SCORE.barrelSmash;
          s.hitstop = 3;
          this.emit({ t: 'stomp', x: pr.x + pr.w / 2, y: pr.y + pr.h, kind: 'barrel', combo: p.combo, score: SCORE.barrelSmash });
        } else if (p.invuln <= 0) {
          pr.dead = true;
          this.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 30, kind: 'barrel' });
          this.killPlayer('barrel');
          return;
        }
        continue;
      }
      if (p.invuln > 0) continue;
      if (pr.kind === 'bomb' && !pr.landed) continue; // only the blast hurts
      if (overlapsShrunk(p, pr, 4, 2)) {
        if (pr.kind === 'missile') {
          pr.dead = true;
          this.explode(pr.x + pr.w / 2, pr.y + pr.h / 2, 48, 'missile');
        }
        if (pr.kind === 'bomb') continue; // standing next to a fizzing bomb is fine until it pops
        this.killPlayer(pr.kind);
        return;
      }
    }

    if (p.invuln <= 0) {
      for (const ex of s.explosions) {
        if (ex.hurts && circleRect(ex.x, ex.y, ex.r * 0.8, p)) {
          this.killPlayer('explosion');
          return;
        }
      }
      for (const sl of this.level.slicers) {
        if (Math.abs(sl.x - cx) > sl.r + 60) continue;
        if (slicerPhase(sl, s.time).phase === 'on' && circleRect(sl.x, sl.y, sl.r * 0.82, p)) {
          this.killPlayer('saw');
          return;
        }
      }
    }

    // goal
    if (s.arenaCleared && !s.complete) {
      const g = this.level.goal;
      if (p.x + p.w > g.x - 12 && p.x < g.x + 12 && p.y < g.y + 300) {
        s.complete = true;
        p.mode = 'won';
        const secs = Math.floor(s.levelTime);
        s.timeBonus = Math.max(0, SCORE.timeBonusSeconds - secs) * SCORE.timeBonusPerSecond;
        s.score += s.timeBonus;
        this.emit({ t: 'levelComplete', score: s.score, timeBonus: s.timeBonus });
      }
    }
  }

  private bounce(input: InputFrame, big = false): void {
    const p = this.s.player;
    p.vy = big || input.jump ? PHYS.stompBounceHeld : PHYS.stompBounce;
    p.jumps = 1;
    p.grounded = false;
    p.ground = null;
    p.coyote = 0;
    p.buffer = 0;
  }

  // ------------------------------------------------------------------ arena

  private updateArena(): void {
    const s = this.s;
    const p = s.player;
    const a = this.level.arena;
    if (this.level.bosses.length === 0) return;
    if (!s.arenaActive && !s.arenaCleared && p.mode === 'play' && p.x > a.x0 + 30) {
      s.arenaActive = true;
      s.gateLeftClosed = true;
      this.emit({ t: 'arenaEnter' });
      this.emit({ t: 'gate', side: 'left', open: false });
    }
    if (s.arenaActive && s.bosses.every((b) => b.mode === 'dead')) {
      s.arenaActive = false;
      s.arenaCleared = true;
      s.gateLeftClosed = false;
      s.gateRightClosed = false;
      this.emit({ t: 'arenaClear' });
      this.emit({ t: 'gate', side: 'left', open: true });
      this.emit({ t: 'gate', side: 'right', open: true });
    }
  }
}
