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
import type { Collider, InputFrame, LevelDef, WorldState } from '../../src/sim/types';
import { solidOverlap } from '../../src/sim/collision';
import { MASK, maskToInput } from './tape';
import { songGateNear } from '../../src/sim/features';
import { slingTarget, somethingClose } from '../../src/sim/items';
import { spongeValves } from '../../src/sim/bosses/sponge';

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
  /** Inputs already known good (the start of an old tape): replayed first, kept at the head of the result. */
  prefix?: readonly number[];
  /** Probe mode: reaching this x counts as success. */
  stopAtX?: number;
  /** Fail fast: give up when the beam dies out at the same frame this many times in a row. */
  sameSpotLimit?: number;
  /** Search on this many worker threads (not with `init`, which cannot cross to a thread). */
  workers?: number;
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
  /** on failure: the best path found so far */
  partial?: number[];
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
  /** Physics glitches seen (a body jumping further in one frame than anything can move): pruned, and reported. */
  glitches: string[];
}

/** Further than anything moves in one frame, short of a burrow warp: a body thrown through a solid. */
const GLITCH_STEP = 90;

export interface Trace {
  readonly parent: Trace | null;
  readonly masks: readonly number[];
}

/** What the main loop needs to know of a node's world, wherever that world lives. */
export interface NodeInfo {
  x: number;
  y: number;
  arena: boolean;
  hp: number;
  seals: number;
  ground: string;
  /** where the heavy stones are (shown in trouble reports) */
  stones?: number[];
}

/** A child state from expanding a node: its world, and what the search makes of it. */
export interface Child<R> {
  ref: R;
  ri: number;
  masks: number[];
  score: number;
  bucket: number;
  key: string;
  info: NodeInfo;
}

export interface SNode<R = unknown> {
  /** how far along the guide route (segment index) this node's ancestors had got */
  ri: number;
  /** the node's world: a World here, or a handle to one held by a worker thread */
  ref: R;
  trace: Trace;
  score: number;
  bucket: number;
  key: string;
  info: NodeInfo;
}

export const INPUTS: InputFrame[] = Array.from({ length: 64 }, (_, m) => maskToInput(m));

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
  const fire = [MASK.right, 0, MASK.left].map((d) => fill(M, (i) => (i === 0 ? MASK.fire : 0) | d));
  // the melodica at a song gate: the song is played (in the game, a pause to play it) and heard
  const song = [fill(M, (i) => (i === 0 ? MASK.song : 0))];
  return { fresh: combine(jumpsFresh), held: combine(jumpsHeld), down, fire, song };
}

// ------------------------------------------------------------------ solver

/**
 * The search itself, for one level: route progress, scoring, merging, and expanding a state by every
 * macro move. Pure over Worlds, so it runs the same here or inside a worker thread.
 */
export function makeSearch(level: LevelDef, opts: Pick<SolveOptions, 'macroFrames' | 'bucketWidth' | 'stopAtX'> = {}) {
  const M = opts.macroFrames ?? 6;
  const bucketW = opts.bucketWidth ?? 24;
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
  // the nearest point on the route of the stretch progress was measured on
  let lastPx = 0;
  let lastPy = 0;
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
        if (nearSeg < 0) {
          lastPx = ax + dx * t;
          lastPy = ay + dy * t;
        }
      }
      if (nearFirst && d < 150 && v > bestNear) {
        bestNear = v;
        nearSeg = i;
        lastPx = ax + dx * t;
        lastPy = ay + dy * t;
      }
      lastD = Math.min(lastD, d);
    }
    if (nearSeg >= 0) {
      best = bestNear;
      lastSeg = nearSeg;
    }
    // past the end of the route: carry on to the right
    const last = route![route!.length - 1];
    if (px > last[0] && cum[cum.length - 1] + (px - last[0]) - Math.abs(py - last[1]) * 0.5 > best) {
      lastPx = px;
      lastPy = py;
    }
    if (px > last[0]) best = Math.max(best, cum[cum.length - 1] + (px - last[0]) - Math.abs(py - last[1]) * 0.5);
    return best;
  }

  function sealsOf(s: WorldState): number {
    let n = 0;
    s.switchesOn.forEach((on) => on && n++);
    level.bells.forEach((b, i) => b.gates && s.bells[i].rung && n++);
    s.torchesLit.forEach((lit) => lit && n++);
    // (each silver note of the phrase counts: they are taken one by one)
    s.notesTaken.forEach((t) => t && n++);
    // (an anchor in hand, or set down, is a step on the way)
    s.anchors.forEach((a) => (a.held || a.placed) && n++);
    // (a song gate played open)
    level.stoneGates.forEach((g, i) => g.song && s.stoneGatesT[i] >= 0 && n++);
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

  // Off the route behind rock (hopping about under the floating land the route runs over, say) is
  // no way along it at all, however close: it is a dead end the beam must not settle in.
  const CUT_OFF = 2500;
  const cutScratch: Collider[] = [];
  function solidAt(w: World, x: number, y: number): boolean {
    const probe = { x: x - 1, y: y - 1, w: 2, h: 2 };
    cutScratch.length = 0;
    // (a heavy stone is no wall: it is pushed along, and standing pressed against it is the point)
    for (const c of w.collidersNear(probe.x, probe.x + 2, cutScratch)) if (!c.oneway && c.kind !== 'stone' && solidOverlap(probe, c)) return true;
    return false;
  }
  function cutOff(w: World, x: number, y: number): boolean {
    const d = Math.hypot(lastPx - x, lastPy - y);
    if (d < 60) return false;
    // (a little over the feet at both ends: the ground stood on is not in the way)
    const [tx, ty] = [lastPx, lastPy + 12];
    // a route drawn as a short cut through a rock corner is no evidence: judge only from clear air
    if (solidAt(w, tx, ty)) return false;
    const n = Math.ceil(d / 16);
    for (let k = 1; k < n; k++) if (solidAt(w, x + ((tx - x) * k) / n, y + 12 + ((ty - y - 12) * k) / n)) return true;
    return false;
  }
  function onRoute(w: World, cx: number, ri: number, warped: boolean, seals: number): number {
    const p = w.s.player;
    const prog = progress(cx, p.y, seals, ri, warped);
    // (a burrow's stretch runs through rock by design: walking up to its mouth is no dead end)
    if (!route || warpSeg[lastSeg] || !cutOff(w, cx, p.y)) return ride(prog, p, seals, ri);
    // the best stretch in reach lies beyond rock (the route doubling back over a cave roof, say):
    // if Vooo is right on a stretch of the route here, that is where he is, not cut off
    const seg = lastSeg;
    const lo = ri < 0 || warped ? 0 : Math.max(0, ri - 3);
    const hi = ri < 0 || warped ? route.length - 1 : Math.min(route.length - 1, ri + 8);
    const near = progressIn(cx, p.y, seals, lo, hi, true);
    if (near > -Infinity && lastD < 150 && !cutOff(w, cx, p.y)) return Math.max(ride(near, p, seals, ri), ride(prog, p, seals, ri) - CUT_OFF);
    lastSeg = seg;
    return ride(prog, p, seals, ri) - CUT_OFF;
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
    // a heavy stone counts for more the nearer it is to an unpressed heavy plate in its groove
    // (else hopping over it to the plate looks just as good as pushing it there)
    let stoneGap = 0;
    level.stones?.forEach((d, i) => {
      const cx = s.stones[i].x + 38;
      level.switches.forEach((sw, j) => {
        // (everywhere, not only near: a term that switches on at some distance is a cliff the beam
        // will not step over)
        if (sw.heavy && !s.switchesOn[j] && sw.x >= d.x0 && sw.x <= d.x1 + 76) stoneGap += Math.abs(cx - sw.x);
      });
    });
    // an anchor is worth more the nearer it is to an unpressed heavy plate: on its rack, by the
    // way round through the rack; carried, by how far Vooo has still to take it
    level.anchors?.forEach((d, i) => {
      const a = s.anchors[i];
      if (a.placed) return;
      const pcx = p.x + p.w / 2;
      let plate = Infinity;
      level.switches.forEach((sw, j) => {
        if (!sw.heavy || s.switchesOn[j]) return;
        // (along x only, as for stones: a height term would tug the bot about all level long)
        const via = a.held ? Math.abs(pcx - sw.x) : Math.abs(pcx - d.x) + Math.abs(d.x - sw.x);
        plate = Math.min(plate, via);
      });
      if (plate < Infinity) stoneGap += plate;
    });
    // an awake eye holds its gate open for a while: worth waking (and the gate is worth running for)
    let eyes = 0;
    for (const t of s.eyes) if (t > 0) eyes++;
    const gear = rung * 1200 + seals * 1500 + eyes * 900 - stoneGap * 3 + (s.abilities.slingshot ? 300 : 0) + (s.abilities.tripleJump ? 300 : 0) + (s.abilities.bubble ? 3000 : 0);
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
    if (!hasBosses) return 4e6 + onRoute(w, cx, ri, warped, seals) + tie + gear;
    if (!s.arenaActive) return onRoute(w, cx, ri, warped, seals) + tie + gear;
    const removed = hpRemoved(s);
    let shaping = 0;
    if (removed >= totalHp) {
      shaping = p.x * 0.5; // bosses are dying: walk towards the right gate
    } else {
      const pcx = p.x + p.w / 2;
      let best = Infinity;
      for (const b of s.bosses) {
        if (b.hp <= 0 || b.mode === 'dead' || b.mode === 'dying') continue;
        if (b.kind === 'sponge' && b.exposed <= 0) {
          // soaked through: off to a drain valve first (once they have come round)
          const v = b.cd > 0 ? Math.abs(pcx - (b.x + b.w / 2)) * 0.1 : Math.min(...spongeValves(b).map((vx) => Math.abs(pcx - vx))) * 0.6 + Math.abs(p.y - w.arenaGroundY) * 0.3;
          if (v < best) best = v;
          continue;
        }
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
    // an awake eye's gate is open for only so long: never merge states that differ in it
    for (const t of s.eyes) k += t > 0 ? `e${Math.ceil(t * 4)}` : '';
    // a carried flame, lit torches and where the push weights stand all change what comes next
    if (s.ember > 0) k += `E${Math.ceil(s.ember)}`;
    for (const lit of s.torchesLit) k += lit ? 'T' : 't';
    for (const t of s.notesTaken) k += t ? 'N' : 'n';
    for (const a of s.anchors) k += a.placed ? 'A' : a.held ? 'H' : 'a';
    for (const st of s.stones) k += `S${Math.round(st.x / 6)}${st.vx > 0 ? ">" : st.vx < 0 ? "<" : ""}`;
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
  const glitches: string[] = [];
  // pruned deaths aggregated by cause and 100 unit x bucket
  const deaths = new Map<string, { cause: string; x: number; n: number }>();
  function recordDeath(cause: string, x: number): void {
    const bx = Math.round(x / 100) * 100;
    const dk = `${cause}|${bx}`;
    const d = deaths.get(dk);
    if (d) d.n++;
    else deaths.set(dk, { cause, x: bx, n: 1 });
  }

  function infoOf(w: World): NodeInfo {
    const s = w.s;
    return { x: s.player.x, y: s.player.y, arena: s.arenaActive, hp: hpRemoved(s), seals: sealsOf(s), ground: s.player.ground?.kind ?? '-', ...(s.stones.length ? { stones: s.stones.map((st) => Math.round(st.x)) } : {}) };
  }

  /** Every macro move from a state; or, if one finishes the level (or reaches stopAtX), its inputs. */
  function expand(w0: World, ri0: number, reuse: boolean): { children: Child<World>[]; found: number[] | null } {
    const children: Child<World>[] = [];
    const s = w0.s;
    const p = s.player;
    const [x0, y0] = [p.x, p.y];
    const list = s.prevJump ? macros.held : macros.fresh;
    const onOneway = p.grounded && p.ground && ['platform', 'mover', 'conveyor', 'crumble'].includes(p.ground.kind);
    // under water, holding down dives: useful for dropping onto a boss from high above
    // and standing at a burrow, down takes it
    const cx = p.x + p.w / 2;
    const atBurrow = p.grounded && level.burrows.some((b) => Math.abs(cx - b.x) < 30 && Math.abs(p.y - b.y) < 12);
    let all = onOneway || p.swimming || atBurrow ? list.concat(macros.down) : list;
    const canShoot = s.abilities.slingshot && s.pebbles.length === 0 && slingTarget(w0);
    const canSwing = s.abilities.sword && somethingClose(w0);
    if (s.fireCooldown <= 0 && (canShoot || canSwing)) all = all.concat(macros.fire);
    if (songGateNear(w0) >= 0) all = all.concat(macros.song);
    for (let mi = 0; mi < all.length; mi++) {
      const masks = all[mi];
      const last = mi === all.length - 1;
      const w = reuse && last ? w0 : forkWorld(w0);
      expansions++;
      let dead = false;
      for (let f = 0; f < masks.length; f++) {
        const gx = w.s.player.x;
        const gy = w.s.player.y;
        w.step(INPUTS[masks[f]]);
        const gp = w.s.player;
        if ((Math.abs(gp.x - gx) > GLITCH_STEP || Math.abs(gp.y - gy) > GLITCH_STEP) && gp.mode === 'play' && !w.events.some((e) => e.t === 'warp')) {
          if (glitches.length < 12) {
            const g = `frame ${w.s.frame}: (${Math.round(gx)}, ${Math.round(gy)}) -> (${Math.round(gp.x)}, ${Math.round(gp.y)}) in one frame`;
            glitches.push(g);
          }
          recordDeath('glitch', gx);
          dead = true;
          break;
        }
        if (w.s.hits > 0 || w.s.player.mode === 'dead') {
          recordDeath(w.s.player.deathCause || 'unknown', w.s.player.x);
          dead = true;
          break;
        }
        if (w.s.complete || (opts.stopAtX !== undefined && w.s.player.x >= opts.stopAtX)) {
          return { children, found: masks.slice(0, f + 1) };
        }
      }
      if (dead) continue;
      if (doomed(w)) {
        recordDeath('pit', w.s.player.x);
        continue;
      }
      const warped = Math.abs(w.s.player.x - x0) > 200 || Math.abs(w.s.player.y - y0) > 200;
      const sc = score(w, ri0, warped);
      const ri = route ? lastSeg : 0;
      children.push({
        ref: w,
        ri,
        masks,
        score: sc,
        bucket: Math.floor(progress(w.s.player.x + w.s.player.w / 2, w.s.player.y, sealsOf(w.s), ri0, warped) / bucketW),
        key: stateKey(w),
        info: infoOf(w),
      });
    }
    return { children, found: null };
  }

  return {
    expand,
    infoOf,
    score,
    deaths,
    glitches,
    route,
    totalHp,
    /** moves simulated so far */
    expansions: () => expansions,
  };
}


/**
 * Where the worlds of the search live: here (one thread), or spread over worker threads, each
 * keeping its share of the beam and sending back only what the search needs to choose.
 */
export interface Backend<R> {
  root(prefix: readonly number[]): Promise<{ ref: R; info: NodeInfo }>;
  /** Expand every node; children come back in beam order, then macro order (deterministic). */
  expand(beam: SNode<R>[]): Promise<{ children: (Child<R> & { parent: number })[]; found: { parent: number; tail: number[] } | null }>;
  /** The chosen beam: every other child can be let go. */
  keep(beam: SNode<R>[]): Promise<void>;
  /** Copies of these nodes' worlds, to come back to on a retry. */
  copy(nodes: SNode<R>[]): Promise<R[]>;
  release(refs: R[]): Promise<void>;
  stats(): Promise<{ expansions: number; deaths: Map<string, { cause: string; x: number; n: number }>; glitches: string[] }>;
  close(): Promise<void>;
}

function localBackend(level: LevelDef, opts: SolveOptions): Backend<World> {
  const search = makeSearch(level, opts);
  return {
    async root(prefix) {
      const w = new World(level);
      opts.init?.(w);
      for (const m of prefix) w.step(INPUTS[m & 63]);
      return { ref: w, info: search.infoOf(w) };
    },
    async expand(beam) {
      const children: (Child<World> & { parent: number })[] = [];
      for (let i = 0; i < beam.length; i++) {
        const r = search.expand(beam[i].ref, beam[i].ri, true);
        if (r.found) return { children, found: { parent: i, tail: r.found } };
        for (const c of r.children) children.push({ ...c, parent: i });
      }
      return { children, found: null };
    },
    async keep() {},
    async copy(nodes) {
      return nodes.map((n) => forkWorld(n.ref));
    },
    async release() {},
    async stats() {
      return { expansions: search.expansions(), deaths: search.deaths, glitches: search.glitches };
    },
    async close() {},
  };
}

export async function solveLevel(level: LevelDef, opts: SolveOptions = {}): Promise<SolveResult> {
  const workers = opts.init ? 1 : (opts.workers ?? 1);
  const backend: Backend<unknown> =
    workers > 1 ? ((await (await import('./solver-pool')).workerBackend(level, opts, workers)) as Backend<unknown>) : (localBackend(level, opts) as Backend<unknown>);
  try {
    return await search(level, opts, backend);
  } finally {
    await backend.close();
  }
}

async function search<R>(level: LevelDef, opts: SolveOptions, backend: Backend<R>): Promise<SolveResult> {
  const baseBeam = opts.beam ?? 80;
  const maxBeam = opts.maxBeam ?? 640;
  const M = opts.macroFrames ?? 6;
  const perBucket = opts.perBucket ?? 3;
  const maxFrames = opts.maxFrames ?? 60 * 60 * 4;
  const timeLimit = opts.timeLimitMs ?? 170_000;
  const log = opts.log ?? (() => {});
  const t0 = Date.now();
  const totalHp = level.bosses.reduce((a, b) => a + b.hp, 0);

  function select(children: SNode<R>[], width: number): SNode<R>[] {
    const byKey = new Map<string, SNode<R>>();
    for (const c of children) {
      const prev = byKey.get(c.key);
      if (!prev || prev.score < c.score) byKey.set(c.key, c);
    }
    const sorted = [...byKey.values()].sort((a, b) => b.score - a.score);
    const beam: SNode<R>[] = [];
    const counts = new Map<number, number>();
    const rest: SNode<R>[] = [];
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
  const prefix = opts.prefix ?? [];
  const r0 = await backend.root(prefix);
  if (prefix.length) log(`L${level.id} resuming after ${prefix.length} frames of the old tape at x ${Math.round(r0.info.x)}, y ${Math.round(r0.info.y)}`);
  const root: SNode<R> = { ref: r0.ref, info: r0.info, ri: level.route ? -1 : 0, trace: { parent: null, masks: [...prefix] }, score: 0, bucket: 0, key: '' };
  let beam: SNode<R>[] = [root];
  let found: { trace: Trace; tail: number[] } | null = null;
  let layer = 0;
  let width = baseBeam;
  let retries = 0;
  let attempt = 0;
  let sameSpot = 0;
  let lastDiedLayer = -100;
  let glitchesLogged = 0;
  // progress level at the spot that forced the current retry series
  type Trouble = { progress: number; layer: number };
  let trouble = null as Trouble | null;
  const troubleSpots: string[] = [];
  const CP_EVERY = 8;
  const CP_KEEP = 24;
  const CP_NODES = 256;
  const checkpoints: { layer: number; beam: SNode<R>[] }[] = [];
  let bestProgress = -Infinity;
  let bestProgressLayer = 0;
  let maxX = 0;
  let failure: string | undefined;

  const snapshot = async (nodes: SNode<R>[]) => {
    const refs = await backend.copy(nodes);
    return nodes.map((n, i) => ({ ...n, ref: refs[i] }));
  };
  // Monotone progress measure used for stall detection: x outside the arena, hp removed inside.
  const progressOf = (n: SNode<R>) => (n.info.arena ? 1e6 + n.info.hp * 1e4 : n.score);
  const describe = (n: SNode<R> | undefined) => {
    if (!n) return 'start';
    const arena = n.info.arena ? `, boss hp removed ${n.info.hp}/${totalHp}` : '';
    const seals = n.info.seals ? `, seals ${n.info.seals}` : '';
    const stones = n.info.stones ? `, stones at ${n.info.stones.join('/')}` : '';
    return `frame ${layer * M}, x ${Math.round(n.info.x)}, y ${Math.round(n.info.y)}${seals}${stones}${arena}`;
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
      checkpoints.push({ layer, beam: await snapshot(beam.slice(0, CP_NODES)) });
      if (checkpoints.length > CP_KEEP) await backend.release(checkpoints.shift()!.beam.map((n) => n.ref));
    }

    const ex = await backend.expand(beam);
    if (ex.found) {
      found = { trace: beam[ex.found.parent].trace, tail: ex.found.tail };
      break;
    }
    const children: SNode<R>[] = ex.children.map((c) => ({
      ref: c.ref,
      ri: c.ri,
      score: c.score,
      bucket: c.bucket,
      key: c.key,
      info: c.info,
      trace: { parent: beam[c.parent].trace, masks: c.masks },
    }));
    if (opts.log && (layer & 7) === 0) {
      const st = await backend.stats();
      for (; glitchesLogged < st.glitches.length; glitchesLogged++) log(`L${level.id} GLITCH ${st.glitches[glitchesLogged]}`);
    }

    let stalled = false;
    if (children.length > 0) {
      beam = select(children, width);
      await backend.keep(beam);
      layer++;
      if (process.env.SOLVE_DEBUG && layer % 5 === 0)
        // (straight to stderr: the test runner holds console output back until the test ends)
        process.stderr.write(
          `L${layer * M} ` +
            beam
              .slice(0, 6)
              .map((n) => `${Math.round(n.info.x)},${Math.round(n.info.y)}${n.info.ground[0]}${n.info.stones ? '@' + n.info.stones.join('/') : ''}=${Math.round(n.score)}`)
              .join(' ') +
            '\n',
        );
      for (const n of beam) maxX = Math.max(maxX, n.info.x);
      let prog = -Infinity;
      for (const n of beam) prog = Math.max(prog, progressOf(n));
      // Outside the arena x must improve within 10 s; inside, a boss hit must land within 30 s.
      const inArena = beam[0].info.arena;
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
      // dying at the very same frame again and again: no wider beam will help; say so now
      if (!stalled) {
        sameSpot = Math.abs(layer - lastDiedLayer) <= 2 ? sameSpot + 1 : 1;
        lastDiedLayer = layer;
      } else sameSpot = 0;
      const glitchCount = (await backend.stats()).glitches.length;
      if (sameSpot >= (opts.sameSpotLimit ?? 3)) {
        failure = `beam died out ${sameSpot} times at ${where}${glitchCount ? ' (physics glitches seen: see glitches)' : ''}; furthest x ${Math.round(maxX)}`;
        break;
      }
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
        // back up further each time (0, 1, 3, 7, ... checkpoints): a beam that keeps dying at the
        // same spot often arrived at the wrong moment (a raft or a lift elsewhere in its cycle)
        idx = Math.max(0, checkpoints.length - 1 - (2 ** (attempt - 1) - 1));
      }
      const cp = checkpoints[idx];
      for (const dropped of checkpoints.splice(idx + 1)) await backend.release(dropped.beam.map((n) => n.ref));
      const prev = trouble as Trouble | null;
      trouble = { progress: Math.max(prev?.progress ?? -Infinity, bestProgress), layer: Math.max(prev?.layer ?? 0, layer) };
      troubleSpots.push(`${kind} at ${where}; retry from frame ${cp.layer * M} with beam ${width}`);
      log(`L${level.id} ${troubleSpots[troubleSpots.length - 1]}`);
      layer = cp.layer;
      await backend.release(beam.map((n) => n.ref));
      beam = await snapshot(cp.beam);
      await backend.keep(beam);
      bestProgress = -Infinity;
      for (const n of beam) bestProgress = Math.max(bestProgress, progressOf(n));
      bestProgressLayer = layer;
      continue;
    }

    if (layer % 50 === 0) {
      const b = beam[0].info;
      log(
        `L${level.id} frame ${layer * M} beam ${beam.length}/${width} x ${Math.round(b.x)} y ${Math.round(b.y)}` +
          (b.arena ? ` hp ${b.hp}/${totalHp}` : '') +
          ` ${((Date.now() - t0) / 1000).toFixed(1)}s`,
      );
    }
  }

  let masks: number[] = [];
  // on failure, the best path so far (to replay and see what went wrong)
  let partial: number[] = [];
  if (!found && beam.length) {
    const parts: (readonly number[])[] = [];
    for (let t: Trace | null = beam[0].trace; t; t = t.parent) parts.push(t.masks);
    partial = parts.reverse().flat();
  }
  if (found) {
    const f = found as { trace: Trace; tail: number[] };
    const parts: (readonly number[])[] = [f.tail];
    for (let t: Trace | null = f.trace; t; t = t.parent) parts.push(t.masks);
    parts.reverse();
    masks = parts.flat();
  }

  const st = await backend.stats();
  // death hotspots: on failure only the region around the furthest point matters
  const deathHotspots = [...st.deaths.values()]
    .filter((d) => !!found || (d.x > maxX - 800 && d.x < maxX + 400))
    .sort((a, b) => b.n - a.n)
    .slice(0, 8)
    .map((d) => `${d.cause} near x ${d.x} (${d.n})`);

  return {
    level: level.id,
    solved: !!found,
    masks,
    partial,
    frames: masks.length,
    ms: Date.now() - t0,
    expansions: st.expansions,
    retries,
    maxX: Math.round(maxX),
    failure,
    troubleSpots,
    deathHotspots,
    glitches: st.glitches,
  };
}

/** Replay a mask tape on a fresh world. */
export function replay(level: LevelDef, masks: ArrayLike<number>): World {
  const w = new World(level);
  for (let i = 0; i < masks.length; i++) w.step(INPUTS[masks[i] & 63]);
  return w;
}
