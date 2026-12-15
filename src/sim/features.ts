// Interactive pieces of the landscape: hollow-log burrows that link distant places, giant flowers
// breathing columns of rising air, and seed switches that sink stone gates for good.
import type { Collider, PlayerState } from './types';
import type { World } from './world';
import { DT } from './constants';

export const SWITCH_W = 56;
export const SWITCH_H = 12;
/** a burrow's opening: how close Vooo must stand to enter it */
export const BURROW_REACH = 34;
export const UPDRAFT = { lift: 560, accel: 3200 };
export const GATE_SINK_TIME = 0.9;

export function initFeatures(level: World['level']) {
  return {
    switchesOn: level.switches.map(() => false),
    stoneGatesT: level.stoneGates.map(() => -1),
    prevDown: false,
    warpCd: 0,
    tooLightCd: 0,
  };
}

/** Switch plates and shut gates, for the collision world. */
export function featureColliders(w: World, out: Collider[]): void {
  const s = w.s;
  w.level.switches.forEach((d, i) => {
    // a low plate: stepped onto like a bump in the ground
    const top = d.y + (s.switchesOn[i] ? SWITCH_H * 0.3 : SWITCH_H);
    out.push({ id: d.id, kind: 'switch', x: d.x - SWITCH_W / 2, y: d.y - 40, w: SWITCH_W, h: top - d.y + 40, oneway: false, surfaceVx: 0, slope: [top, top] });
  });
  w.level.stoneGates.forEach((d, i) => {
    // (a zero-width gate is a hidden mechanism, such as the valve of a dormant vent)
    if (s.stoneGatesT[i] >= 0 || d.w <= 0) return;
    out.push({ id: d.id, kind: 'stonegate', x: d.x, y: d.y, w: d.w, h: d.h, oneway: false, surfaceVx: 0 });
  });
  w.level.tangles?.forEach((d, i) => {
    if (!s.tanglesCut[i]) out.push({ id: d.id, kind: 'tangle', x: d.x, y: d.y, w: d.w, h: d.h, oneway: false, surfaceVx: 0 });
  });
}

/** Is the player's middle inside an updraft? */
export function inUpdraft(w: World, p: PlayerState): boolean {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h * 0.4;
  for (const u of w.level.updrafts) if ((u.needs === undefined || w.s.stoneGatesT[u.needs] >= 0) && cx > u.x && cx < u.x + u.w && cy > u.y && cy < u.y + u.h) return true;
  return false;
}

/** Rising air: lifts toward a steady speed, and Vooo can still double jump out of it. */
export function applyUpdraft(w: World, p: PlayerState): void {
  if (!inUpdraft(w, p)) return;
  if (p.vy < UPDRAFT.lift) p.vy = Math.min(UPDRAFT.lift, p.vy + UPDRAFT.accel * DT);
  p.launched = true;
  if (p.jumps > 1) p.jumps = 1;
  if (w.s.frame % 20 === 0) w.emit({ t: 'updraft', x: p.x + p.w / 2, y: p.y });
}

export function updateFeatures(w: World, down: boolean): void {
  const s = w.s;
  const p = s.player;
  for (let i = 0; i < s.stoneGatesT.length; i++) if (s.stoneGatesT[i] >= 0) s.stoneGatesT[i] += DT;
  if (s.warpCd > 0) s.warpCd--;
  if (s.tooLightCd > 0 && !(p.grounded && w.level.switches.some((d) => d.heavy && p.ground?.id === d.id))) s.tooLightCd -= DT;
  if (p.mode === 'play') {
    // seed switches: landing on one presses it
    w.level.switches.forEach((d, i) => {
      if (s.switchesOn[i] || !p.grounded || p.ground?.id !== d.id) return;
      if (d.heavy) {
        // too stiff for Vooo: say so when he lands on it
        if (s.tooLightCd <= 0) w.emit({ t: 'tooLight', x: d.x, y: d.y });
        s.tooLightCd = 1;
        return;
      }
      s.switchesOn[i] = true;
      p.y -= SWITCH_H * 0.7;
      w.emit({ t: 'switch', id: d.id, x: d.x, y: d.y });
      breakSeals(w, d.gates, d.x, d.y);
    });
    // burrows: press down at the opening
    const pressed = down && !s.prevDown;
    if (pressed && p.grounded && s.warpCd <= 0) {
      const cx = p.x + p.w / 2;
      const b = w.level.burrows.find((b) => Math.abs(cx - b.x) < BURROW_REACH && Math.abs(p.y - b.y) < 12);
      if (b) {
        const to = w.level.burrows[b.to];
        const fromX = cx;
        const fromY = p.y;
        p.x = to.x - p.w / 2;
        p.y = to.y;
        p.vx = 0;
        p.vy = 0;
        p.facing = to.x >= b.x ? 1 : -1;
        p.safeY = p.y;
        s.warpCd = 30;
        w.emit({ t: 'warp', fromX, fromY, x: to.x, y: to.y });
      }
    }
  }
  s.prevDown = down;
}

/**
 * A seed switch was pressed or a bell rung: each gate it seals opens once every one of its seals
 * (all the switches and bells that list it) is broken.
 */
export function breakSeals(w: World, gates: number[], x: number, y: number): void {
  const s = w.s;
  for (const gi of gates) {
    if (s.stoneGatesT[gi] >= 0) continue;
    let left = 0;
    w.level.switches.forEach((d, i) => {
      if (d.gates.includes(gi) && !s.switchesOn[i]) left++;
    });
    w.level.bells.forEach((b, i) => {
      if (b.gates?.includes(gi) && !s.bells[i].rung) left++;
    });
    w.level.torches?.forEach((t, i) => {
      if (t.gates.includes(gi) && !s.torchesLit[i]) left++;
    });
    w.level.notes?.forEach((t, i) => {
      if (t.gates.includes(gi) && !s.notesTaken[i]) left++;
    });
    if (left > 0) {
      w.emit({ t: 'seal', left, x, y });
      continue;
    }
    s.stoneGatesT[gi] = 0;
    const g = w.level.stoneGates[gi];
    w.emit({ t: 'gateOpen', index: gi, x: g.x + g.w / 2, y: g.y + g.h / 2 });
  }
}

/** How near Vooo must stand to a song gate (before it, on its own level) to play to it. */
export const SONG_REACH = { before: 460, after: 40, dy: 220 };

/** The closed song gate Vooo stands before, or -1. */
export function songGateNear(w: World): number {
  const p = w.s.player;
  const cx = p.x + p.w / 2;
  let near = -1;
  w.level.stoneGates.forEach((g, i) => {
    if (!g.song || w.s.stoneGatesT[i] >= 0) return;
    if (cx > g.x - SONG_REACH.before && cx < g.x + g.w + SONG_REACH.after && Math.abs(p.y - g.y) < SONG_REACH.dy) near = i;
  });
  return near;
}

/** The level's song, played before its song gate, opens it. */
export function updateSongGate(w: World, song: boolean | undefined): void {
  if (!song || w.s.player.mode !== 'play') return;
  const gi = songGateNear(w);
  if (gi < 0) return;
  const g = w.level.stoneGates[gi];
  w.s.stoneGatesT[gi] = 0;
  w.emit({ t: 'gateOpen', index: gi, x: g.x + g.w / 2, y: g.y + g.h / 2 });
  w.emit({ t: 'songGate', x: g.x + g.w / 2, y: g.y });
}
