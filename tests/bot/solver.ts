// Search based solver: proves a level is beatable with player inputs only, on the real sim.
//
// Time-synchronised beam search over short macro actions. Every node in a layer has been
// simulated for exactly the same number of frames, so movers, saws and barrel spawners are
// identical across the beam and states can be compared and de-duplicated by their dynamic
// parts only. Any state in which the player died is discarded: a solution has zero deaths.
//
// Score: x progress before the boss arena; inside the arena boss hp removed dominates, with a
// small shaping term that pulls VOOO above the nearest boss; after the arena, x again.
// Beam slots are rationed per x bucket so the beam never collapses onto one doomed trajectory
// (for example everybody mid-air over a pit). If the beam still dies out, or stalls, the search
// restores an earlier checkpoint and retries with a wider beam.
import { World } from '../../src/sim/world';
import type { InputFrame, LevelDef, WorldState } from '../../src/sim/types';
import { MASK, maskToInput } from './tape';
import { slingTarget } from '../../src/sim/items';

export interface SolveOptions {
  /** Base beam width. */
  beam?: number;
  /** Maximum beam width when retrying a trouble spot. */
  maxBeam?: number;
  /** Frames per macro action. */
  macroFrames?: number;
  /** States kept per x bucket before the beam is filled with the rest. */
  perBucket?: number;
  bucketWidth?: number;
  /** Prepare the starting world (for probing a stretch of a level mid-way). */
  init?: (w: World) => void;
  /** Give up after this many simulated frames of tape. */
  maxFrames?: number;
  /** Wall clock budget. */
  timeLimitMs?: number;
  log?: (msg: string) => void;
}

export interface SolveResult {
  level: number;
  solved: boolean;
  masks: number[];
  frames: number;
  ms: number;
  /** Number of macro expansions simulated. */
  expansions: number;
  retries: number;
  /** Furthest player x reached by any surviving state. */
  maxX: number;
  failure?: string;
  /** Spots where the beam died out or stalled and had to be retried. */
  troubleSpots: string[];
  /** Most common causes of pruned (dead or doomed) branches; on failure only those near the furthest point. */
  deathHotspots: string[];
}

interface Trace {
  readonly parent: Trace | null;
  readonly masks: readonly number[];
}

interface SNode {
  /** how far along the guide route (segment index) this node's ancestors had got */
  ri: number;
  w: World;
  trace: Trace;
  score: number;
  bucket: number;
}

const INPUTS: InputFrame[] = Array.from({ length: 32 }, (_, m) => maskToInput(m));

/** Plain-data deep copy; much faster than structuredClone for the world state. */
function deepCopy<T>(v: T): T {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    const n = v.length;
    const out = new Array(n);
    for (let i = 0; i < n; i++) out[i] = deepCopy(v[i]);
    return out as T;
  }
  const out: Record<string, unknown> = {};
  for (const k in v) out[k] = deepCopy((v as Record<string, unknown>)[k]);
  return out as T;
}

export function forkWorld(w: World): World {
  return new World(w.level, {}, { grid: w.grid, state: deepCopy(w.s) as WorldState });
}

// ------------------------------------------------------------------ macros

/** Macro actions for a given state: 3 directions x jump patterns, plus drop-through on one-ways. */
function buildMacros(M: number) {
  const fill = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));
  const J = MASK.jump;
  const jumpsFresh = [
    fill(M, () => 0), // no jump
    fill(M, () => J), // press and hold
    fill(M, (i) => (i < 2 ? J : 0)), // short tap
    fill(M, (i) => (i >= M / 2 ? J : 0)), // late press
  ];
  const jumpsHeld = [
    fill(M, () => 0), // release
    fill(M, () => J), // keep holding
    fill(M, (i) => (i >= 1 && i < 3 ? J : 0)), // release and tap
    fill(M, (i) => (i >= 1 ? J : 0)), // release and press again
  ];
  const dirs = [MASK.right, 0, MASK.left];
  const combine = (jumps: number[][]) => {
    const out: number[][] = [];
    for (const d of dirs) for (const j of jumps) out.push(j.map((m) => m | d));
    return out;
  };
  const down = dirs.map((d) => fill(M, () => MASK.down | d));
  // slingshot: tap Action on the first frame (a fresh press every macro), standing or moving on
  const fire = [MASK.right, 0].map((d) => fill(M, (i) => (i === 0 ? MASK.fire : 0) | d));
  return { fresh: combine(jumpsFresh), held: combine(jumpsHeld), down, fire };
}

// ------------------------------------------------------------------ solver

export function solveLevel(level: LevelDef, opts: SolveOptions = {}): SolveResult {
  const baseBeam = opts.beam ?? 80;
  const maxBeam = opts.maxBeam ?? 640;
  const M = opts.macroFrames ?? 6;
  const perBucket = opts.perBucket ?? 3;
  const bucketW = opts.bucketWidth ?? 24;
  const maxFrames = opts.maxFrames ?? 60 * 60 * 4;
  const timeLimit = opts.timeLimitMs ?? 170_000;
  const log = opts.log ?? (() => {});
  const t0 = Date.now();
  const macros = buildMacros(M);
  const hasBosses = level.bosses.length > 0;
  const totalHp = level.bosses.reduce((a, b) => a + b.hp, 0);

  // Lowest walkable surface in the level. Below it, with no air jump left, the player is doomed.
  let floorY = Infinity;
  for (const c of level.colliders) if (c.kind !== 'wall') floorY = Math.min(floorY, c.y + c.h);
  for (const c of level.crumbles) floorY = Math.min(floorY, c.y + c.h);
  for (const m of level.movers) {
    const p = m.path;
    if (p) floorY = Math.min(floorY, p.ay, p.by);
    const s = m.swing;
    if (s) floorY = Math.min(floorY, s.py - s.length);
  }

  function hpRemoved(s: WorldState): number {
    let r = 0;
    for (const b of s.bosses) r += b.maxHp - Math.max(0, b.hp);
    return r;
  }

  // Progress through the level: plain x, or the distance travelled along the level's guide route
  // (the closest point on it, less a little for straying from it) when the level has one.
  const route = level.route;
  const cum: number[] = [0];
  if (route) for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
  // The route is followed segment by segment from where the node's line had got to, so floors
  // stacked in a switchback dungeon are not mistaken for each other; a warp (or nothing close in
  // that window) falls back to the whole route.
  // A stretch that is a trip down a burrow (one end at each mouth) has no inside: only its far end
  // counts, so standing under the far mouth on the wrong side of a floor is worth nothing.
  const warpSeg: boolean[] = [];
  if (route)
    for (let i = 0; i + 1 < route.length; i++) {
      const at = (p: number[], b: { x: number; y: number }) => Math.abs(p[0] - b.x) < 60 && Math.abs(p[1] - b.y) < 40;
      warpSeg.push(level.burrows.some((b) => at(route[i], b) && at(route[i + 1], level.burrows[b.to])));
    }
  let lastSeg = 0;
  function progress(px: number, py: number, seals: number, ri = -1, warped = false): number {
    if (!route) return px;
    // (only a warp, through a burrow, may jump to anywhere along the route)
    // (and then a stretch close by beats any stretch further along: in a stacked tower the floor
    // above is far further along the route, but it is not where you are)
    if (ri < 0 || warped) return progressIn(px, py, seals, 0, route.length - 1, true);
    const v = progressIn(px, py, seals, Math.max(0, ri - 3), Math.min(route.length - 1, ri + 8));
    // nothing in reach at all (every stretch nearby still locked): look further along
    if (v === -Infinity) return progressIn(px, py, seals, 0, route.length - 1);
    return v;
  }
  let lastD = 0;
  function progressIn(px: number, py: number, seals: number, i0: number, i1: number, nearFirst = false): number {
    let best = -Infinity;
    let bestNear = -Infinity;
    let nearSeg = -1;
    lastD = Infinity;
    for (let i = i0; i < i1; i++) {
      // a stretch that doubles back only counts once enough seals are broken
      // (a stretch needs the seals of both its ends, so the way out of a locked spot stays locked)
      if (Math.max(route![i][2] ?? 0, route![i + 1][2] ?? 0) > seals) continue;
      const [ax, ay] = route![i];
      const [bx, by] = route![i + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      const t = warpSeg[i] ? 1 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
      const d = Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
      // straying a little is free-ish; wandering far off (into a dead-end pocket under the route) is not
      const v = cum[i] + t * Math.sqrt(len2) - d * 0.5 - Math.max(0, d - 140) * 2.5 - Math.max(0, d - 220) * 4;
      if (v > best) {
        best = v;
        lastSeg = i;
      }
      if (nearFirst && d < 150 && v > bestNear) {
        bestNear = v;
        nearSeg = i;
      }
      lastD = Math.min(lastD, d);
    }
    if (nearSeg >= 0) {
      best = bestNear;
      lastSeg = nearSeg;
    }
    // past the end of the route: carry on to the right
    const last = route![route!.length - 1];
    if (px > last[0]) best = Math.max(best, cum[cum.length - 1] + (px - last[0]) - Math.abs(py - last[1]) * 0.5);
    return best;
  }

  function sealsOf(s: WorldState): number {
    let n = 0;
    s.switchesOn.forEach((on) => on && n++);
    level.bells.forEach((b, i) => b.gates && s.bells[i].rung && n++);
    return n;
  }

  // Standing on a lift or a raft is as good as being at the end of its track it is carrying you
  // to (else a slow lift loses to everybody hopping about at its foot).
  function ride(prog: number, p: WorldState['player'], seals: number, ri: number): number {
    if (!route || !p.grounded || p.ground?.kind !== 'mover') return prog;
    const m = level.movers.find((mm) => mm.id === p.ground!.id);
    if (!m?.path) return prog;
    const keep = lastSeg;
    const a = progress(m.path.ax, m.path.ay + 4, seals, ri);
    const b = progress(m.path.bx, m.path.by + 4, seals, ri);
    lastSeg = keep;
    return Math.max(prog, Math.max(a, b) - 60);
  }

  function score(w: World, ri = -1, warped = false): number {
    const s = w.s;
    const p = s.player;
    if (s.complete) return 1e12;
    // a rung bell opens the way on: worth more than any distance gained before it
    let rung = 0;
    for (const b of s.bells) if (b.rung) rung++;
    // every broken seal (a pressed switch, or a bell that opens gates) opens the way on as well
    const seals = sealsOf(s);
    const gear = rung * 1200 + seals * 1500 + (s.abilities.slingshot ? 300 : 0) + (s.abilities.tripleJump ? 300 : 0) + (s.abilities.bubble ? 3000 : 0);
    // tiny height bonus breaks ties between states pinned against the same wall
    // height breaks ties on land; under the sea, cruising at mid depth does (caves open low down)
    const tie = route ? 0 : level.water !== null ? -Math.abs(p.y - 150) * 0.04 : p.y * 0.02;
    const cx = p.x + p.w / 2;
    if (s.arenaCleared && hasBosses) {
      // the flag waits for the boss's Heart Container: fetch it first
      const c = s.container;
      if (c && !c.taken) return 4e6 - Math.abs(cx - c.x) - Math.abs(p.y + p.h / 2 - c.y);
      return 4e6 + 5000 + p.x + tie;
    }
    if (!hasBosses) return 4e6 + ride(progress(cx, p.y, seals, ri, warped), p, seals, ri) + tie + gear;
    if (!s.arenaActive) return ride(progress(cx, p.y, seals, ri, warped), p, seals, ri) + tie + gear;
    const removed = hpRemoved(s);
    let shaping = 0;
    if (removed >= totalHp) {
      shaping = p.x * 0.5; // bosses are dying: walk towards the right gate
    } else {
      const pcx = p.x + p.w / 2;
      let best = Infinity;
      for (const b of s.bosses) {
        if (b.hp <= 0 || b.mode === 'dead' || b.mode === 'dying') continue;
        const dx = Math.abs(pcx - (b.x + b.w / 2));
        const above = p.y - (b.y + b.h);
        // a jumper wants height to come down from; a swimmer sinks slowly, so it wants to hover
        // just over the crown, ready to drop on it
        const v = level.water !== null ? dx * 0.6 + Math.abs(above - 30) * 0.45 : dx * 0.6 - Math.max(-150, Math.min(120, above)) * 0.5;
        if (v < best) best = v;
      }
      shaping = -best;
    }
    return 1e6 + removed * 1e4 + shaping;
  }

  function stateKey(w: World): string {
    const s = w.s;
    const p = s.player;
    let k =
      `${Math.round(p.x / 3)},${Math.round(p.y / 3)},${Math.round(p.vx / 30)},${Math.round(p.vy / 60)},` +
      `${p.jumps}${p.grounded ? 1 : 0}${s.prevJump ? 1 : 0}${p.invuln > 0 ? 1 : 0}${p.onPeel ? 1 : 0}|`;
    let alive = 0;
    for (const e of s.enemies) if (e.alive) alive++;
    k += alive;
    for (const c of s.crumbles) k += c.stage[0];
    // equipment and bells change what is reachable: never merge states that differ in them
    k += `${s.abilities.slingshot ? 'S' : ''}${s.abilities.tripleJump ? 'T' : ''}${s.abilities.bubble ? 'B' : ''}${s.bells.map((b) => (b.rung ? 1 : 0)).join('')}${s.pebbles.length}${s.cutscene ? 'C' : ''}`;
    if (s.arenaActive) {
      for (const b of s.bosses) k += `|${Math.round(b.x / 8)},${Math.round(b.y / 8)},${b.hp},${b.mode[0]}`;
      k += `|${s.rng}`;
    }
    k += `|${s.projectiles.length}`;
    return k;
  }

  function doomed(w: World): boolean {
    const p = w.s.player;
    if (p.grounded) return false;
    if (p.y < floorY - 2 && p.jumps >= 2 && p.vy <= 0) return true;
    // a swimmer can stroke back up from deeper down
    return p.y < floorY - (p.swimming ? 220 : 140);
  }

  let expansions = 0;
  // pruned deaths aggregated by cause and 100 unit x bucket
  const deaths = new Map<string, { cause: string; x: number; n: number }>();
  let found: { trace: Trace; tail: number[] } | null = null;
  function recordDeath(cause: string, x: number): void {
    const bx = Math.round(x / 100) * 100;
    const dk = `${cause}|${bx}`;
    const d = deaths.get(dk);
    if (d) d.n++;
    else deaths.set(dk, { cause, x: bx, n: 1 });
  }

  function expand(node: SNode, out: SNode[], reuse: boolean): void {
    const s = node.w.s;
    const p = s.player;
    const [x0, y0] = [p.x, p.y];
    const list = s.prevJump ? macros.held : macros.fresh;
    const onOneway = p.grounded && p.ground && ['platform', 'mover', 'conveyor', 'crumble'].includes(p.ground.kind);
    // under water, holding down dives: useful for dropping onto a boss from high above
    // and standing at a burrow, down takes it
    const cx = p.x + p.w / 2;
    const atBurrow = p.grounded && level.burrows.some((b) => Math.abs(cx - b.x) < 30 && Math.abs(p.y - b.y) < 12);
    let all = onOneway || p.swimming || atBurrow ? list.concat(macros.down) : list;
    if (s.abilities.slingshot && s.fireCooldown <= 0 && s.pebbles.length === 0 && slingTarget(node.w)) all = all.concat(macros.fire);
    for (let mi = 0; mi < all.length; mi++) {
      const masks = all[mi];
      const last = mi === all.length - 1;
      const w = reuse && last ? node.w : forkWorld(node.w);
      expansions++;
      let dead = false;
      for (let f = 0; f < masks.length; f++) {
        w.step(INPUTS[masks[f]]);
        if (w.s.hits > 0 || w.s.player.mode === 'dead') {
          recordDeath(w.s.player.deathCause || 'unknown', w.s.player.x);
          dead = true;
          break;
        }
        if (w.s.complete) {
          found = { trace: node.trace, tail: masks.slice(0, f + 1) };
          return;
        }
      }
      if (dead) continue;
      if (doomed(w)) {
        recordDeath('pit', w.s.player.x);
        continue;
      }
      const warped = Math.abs(w.s.player.x - x0) > 200 || Math.abs(w.s.player.y - y0) > 200;
      const sc = score(w, node.ri, warped);
      const ri = route ? lastSeg : 0;
      out.push({
        w,
        ri,
        trace: { parent: node.trace, masks },
        score: sc,
        bucket: Math.floor(progress(w.s.player.x + w.s.player.w / 2, w.s.player.y, sealsOf(w.s), node.ri, warped) / bucketW),
      });
    }
  }

  function select(children: SNode[], width: number): SNode[] {
    const byKey = new Map<string, SNode>();
    for (const c of children) {
      const k = stateKey(c.w);
      const prev = byKey.get(k);
      if (!prev || prev.score < c.score) byKey.set(k, c);
    }
    const sorted = [...byKey.values()].sort((a, b) => b.score - a.score);
    const beam: SNode[] = [];
    const counts = new Map<number, number>();
    const rest: SNode[] = [];
    for (const n of sorted) {
      if (beam.length >= width) break;
      const c = counts.get(n.bucket) ?? 0;
      if (c < perBucket) {
        counts.set(n.bucket, c + 1);
        beam.push(n);
      } else rest.push(n);
    }
    for (const n of rest) {
      if (beam.length >= width) break;
      beam.push(n);
    }
    return beam;
  }

  // ---------------------------------------------------------------- main loop
  const rootWorld = new World(level);
  opts.init?.(rootWorld);
  const root: SNode = { w: rootWorld, ri: route ? -1 : 0, trace: { parent: null, masks: [] }, score: 0, bucket: 0 };
  let beam: SNode[] = [root];
  let layer = 0;
  let width = baseBeam;
  let retries = 0;
  let attempt = 0;
  // progress level at the spot that forced the current retry series
  type Trouble = { progress: number; layer: number };
  let trouble = null as Trouble | null;
  const troubleSpots: string[] = [];
  const CP_EVERY = 8;
  const CP_KEEP = 24;
  const CP_NODES = 256;
  const checkpoints: { layer: number; beam: SNode[] }[] = [];
  let bestProgress = -Infinity;
  let bestProgressLayer = 0;
  let maxX = 0;
  let failure: string | undefined;

  const snapshot = (nodes: SNode[]) => nodes.map((n) => ({ ...n, w: forkWorld(n.w) }));
  // Monotone progress measure used for stall detection: x outside the arena, hp removed inside.
  const progressOf = (n: SNode) => {
    const s = n.w.s;
    if (s.arenaActive) return 1e6 + hpRemoved(s) * 1e4;
    return n.score;
  };
  const describe = (n: SNode | undefined) => {
    if (!n) return 'start';
    const s = n.w.s;
    const arena = s.arenaActive ? `, boss hp removed ${hpRemoved(s)}/${totalHp}` : '';
    const seals = sealsOf(s) ? `, seals ${sealsOf(s)}` : '';
    return `frame ${layer * M}, x ${Math.round(s.player.x)}, y ${Math.round(s.player.y)}${seals}${arena}`;
  };

  while (!found) {
    if (Date.now() - t0 > timeLimit) {
      failure = `time limit at ${describe(beam[0])}, furthest x ${Math.round(maxX)}`;
      break;
    }
    if (layer * M > maxFrames) {
      failure = `frame limit at ${describe(beam[0])}, furthest x ${Math.round(maxX)}`;
      break;
    }
    if (layer % CP_EVERY === 0 && (checkpoints.length === 0 || checkpoints[checkpoints.length - 1].layer < layer)) {
      checkpoints.push({ layer, beam: snapshot(beam.slice(0, CP_NODES)) });
      if (checkpoints.length > CP_KEEP) checkpoints.shift();
    }

    const children: SNode[] = [];
    for (const n of beam) {
      expand(n, children, true);
      if (found) break;
    }
    if (found) break;

    let stalled = false;
    if (children.length > 0) {
      beam = select(children, width);
      layer++;
      if (process.env.SOLVE_DEBUG && layer % 5 === 0)
        console.log(
          `L${layer * M} ` +
            beam
              .slice(0, 6)
              .map((n) => `${Math.round(n.w.s.player.x)},${Math.round(n.w.s.player.y)}${n.w.s.player.ground?.kind?.[0] ?? '-'}=${Math.round(n.score)}`)
              .join(' '),
        );
      for (const n of beam) maxX = Math.max(maxX, n.w.s.player.x);
      let prog = -Infinity;
      for (const n of beam) prog = Math.max(prog, progressOf(n));
      // Outside the arena x must improve within 10 s; inside, a boss hit must land within 30 s.
      const inArena = beam[0].w.s.arenaActive;
      if (prog >= bestProgress + (inArena ? 1 : 24)) {
        bestProgress = prog;
        bestProgressLayer = layer;
      }
      if (layer - bestProgressLayer > Math.ceil(((inArena ? 30 : 10) * 60) / M)) stalled = true;
      if (trouble && bestProgress > trouble.progress + (inArena ? 1 : 48) && layer > trouble.layer) {
        // got clearly past the trouble spot: back to the cheap beam
        trouble = null;
        attempt = 0;
        width = baseBeam;
      }
    }

    if (children.length === 0 || stalled) {
      const where = describe(beam[0]);
      const kind = stalled ? 'stalled' : 'beam died out';
      attempt++;
      retries++;
      if (attempt > 6) {
        failure = `${kind} at ${where}; furthest x ${Math.round(maxX)}`;
        break;
      }
      width = Math.min(maxBeam, width * 2);
      let idx: number;
      if (stalled) {
        // restart from before progress stopped
        const target = bestProgressLayer - CP_EVERY;
        idx = 0;
        for (let i = checkpoints.length - 1; i >= 0; i--) {
          if (checkpoints[i].layer <= target) {
            idx = i;
            break;
          }
        }
      } else {
        idx = Math.max(0, checkpoints.length - 1 - Math.floor((attempt - 1) / 2));
      }
      const cp = checkpoints[idx];
      checkpoints.length = idx + 1;
      const prev = trouble as Trouble | null;
      trouble = { progress: Math.max(prev?.progress ?? -Infinity, bestProgress), layer: Math.max(prev?.layer ?? 0, layer) };
      troubleSpots.push(`${kind} at ${where}; retry from frame ${cp.layer * M} with beam ${width}`);
      log(`L${level.id} ${troubleSpots[troubleSpots.length - 1]}`);
      layer = cp.layer;
      beam = snapshot(cp.beam);
      bestProgress = -Infinity;
      for (const n of beam) bestProgress = Math.max(bestProgress, progressOf(n));
      bestProgressLayer = layer;
      continue;
    }

    if (layer % 50 === 0) {
      const b = beam[0].w.s;
      log(
        `L${level.id} frame ${layer * M} beam ${beam.length}/${width} x ${Math.round(b.player.x)} y ${Math.round(b.player.y)}` +
          (b.arenaActive ? ` hp ${hpRemoved(b)}/${totalHp}` : '') +
          ` ${((Date.now() - t0) / 1000).toFixed(1)}s`,
      );
    }
  }

  let masks: number[] = [];
  if (found) {
    const f = found as { trace: Trace; tail: number[] };
    const parts: (readonly number[])[] = [f.tail];
    for (let t: Trace | null = f.trace; t; t = t.parent) parts.push(t.masks);
    parts.reverse();
    masks = parts.flat();
  }

  // death hotspots: on failure only the region around the furthest point matters
  const deathHotspots = [...deaths.values()]
    .filter((d) => !!found || (d.x > maxX - 800 && d.x < maxX + 400))
    .sort((a, b) => b.n - a.n)
    .slice(0, 8)
    .map((d) => `${d.cause} near x ${d.x} (${d.n})`);

  return {
    level: level.id,
    solved: !!found,
    masks,
    frames: masks.length,
    ms: Date.now() - t0,
    expansions,
    retries,
    maxX: Math.round(maxX),
    failure,
    troubleSpots,
    deathHotspots,
  };
}

/** Replay a mask tape on a fresh world. */
export function replay(level: LevelDef, masks: ArrayLike<number>): World {
  const w = new World(level);
  for (let i = 0; i < masks.length; i++) w.step(INPUTS[masks[i] & 31]);
  return w;
}
