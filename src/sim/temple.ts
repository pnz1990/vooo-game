// Temple puzzles: braziers and the embers Vooo carries from them to burn spider webs, and heavy
// stones he pushes along their grooves onto plates too stiff for him to press on his own; eye
// switches a pebble wakes for a few seconds, holding a gate open while they watch.
import { DT, PHYS } from './constants';
import { moveBody, overlaps, type CollisionWorld } from './collision';
import { breakSeals, SWITCH_H, SWITCH_W } from './features';
import type { BodyState, Collider, InputFrame } from './types';
import type { World } from './world';

export const EMBER = { time: 12, reach: 18 } as const;
export const BRAZIER = { w: 60, h: 80 } as const;
/** a cold torch: its stand, as something to touch with an ember */
export const TORCH = { w: 60, h: 110 } as const;
export const STONE = { size: 76, speed: 130, gravity: 2400, glide: 420 } as const;
export const WEB_BURN_TIME = 0.6;
/** an eye switch, as a pebble target */
export const EYE = { r: 30 } as const;
/** a silver note: how near Vooo must come, and how long the phrase waits for the next one */
export const NOTE = { r: 34, gap: 8 } as const;
/** an iron anchor on its rack, and what carrying one does under water */
export const ANCHOR = { w: 56, h: 64, stroke: 0.4, maxRise: 170, sink: 1.7, maxSink: 300 } as const;

/** a Truth Pearl: how near to touch it, and how long its sight lasts */
export const PEARL = { w: 70, h: 70, time: 16 } as const;

/** Is Vooo carrying an anchor? */
export function carryingAnchor(s: { anchors: { held: boolean }[] }): boolean {
  for (const a of s.anchors) if (a.held) return true;
  return false;
}

export function initTemple(level: World['level']) {
  return {
    ember: 0,
    websBurnt: (level.webs ?? []).map(() => -1),
    stones: (level.stones ?? []).map((d) => ({ x: d.x, y: d.y, vy: 0, pushing: 0, vx: 0 })),
    eyes: (level.eyes ?? []).map(() => 0),
    torchesLit: (level.torches ?? []).map(() => false),
    notesTaken: (level.notes ?? []).map(() => false),
    noteTime: 0,
    anchors: (level.anchors ?? []).map((d) => ({ x: d.x, y: d.y, held: false, placed: false })),
    sight: 0,
  };
}

export function templeColliders(w: World, out: Collider[]): void {
  const s = w.s;
  w.level.webs?.forEach((d, i) => {
    if (s.websBurnt[i] < 0) out.push({ id: d.id, kind: 'web', x: d.x, y: d.y, w: d.w, h: d.h, oneway: false, surfaceVx: 0 });
  });
  w.level.stones?.forEach((d, i) => {
    const st = s.stones[i];
    out.push({ id: d.id, kind: 'stone', x: st.x, y: st.y, w: STONE.size, h: STONE.size, oneway: false, surfaceVx: 0 });
  });
}

/** The collision world as seen by one stone: everything but the stone itself. */
function without(w: World, id: number): CollisionWorld {
  return {
    collidersNear(x0, x1, out) {
      w.collidersNear(x0, x1, out);
      for (let i = out.length - 1; i >= 0; i--) if (out[i].id === id) out.splice(i, 1);
      return out;
    },
  };
}

export function updateTemple(w: World, input: InputFrame): void {
  const s = w.s;
  const p = w.s.player;
  const level = w.level;
  for (let i = 0; i < s.websBurnt.length; i++) if (s.websBurnt[i] >= 0) s.websBurnt[i] += DT;

  // ---- embers: lit at a brazier, carried, put out by water or time
  if (p.mode === 'play') {
    for (const br of level.braziers ?? []) {
      if (!overlaps(p, { x: br.x - BRAZIER.w / 2, y: br.y, w: BRAZIER.w, h: BRAZIER.h })) continue;
      if (s.ember < 1) w.emit({ t: 'emberLit', x: br.x, y: br.y + BRAZIER.h });
      s.ember = EMBER.time;
    }
  }
  // ---- cold torches: an ember carried to one lights it, and it is a seal broken
  if (s.ember > 0 && p.mode === 'play') {
    level.torches?.forEach((t, i) => {
      if (s.torchesLit[i] || !overlaps(p, { x: t.x - TORCH.w / 2, y: t.y, w: TORCH.w, h: TORCH.h })) return;
      s.torchesLit[i] = true;
      w.emit({ t: 'torchLit', x: t.x, y: t.y + TORCH.h, id: t.id });
      breakSeals(w, t.gates, t.x, t.y + TORCH.h);
    });
  }
  // ---- iron anchors: taken from the rack, carried, set down on a heavy plate
  if (s.anchors.length) {
    const cx = p.x + p.w / 2;
    s.anchors.forEach((a, i) => {
      const d = level.anchors![i];
      if (a.placed) return;
      if (a.held) {
        if (p.mode !== 'play') {
          // lost with Vooo: back on its rack
          a.held = false;
          a.x = d.x;
          a.y = d.y;
          w.emit({ t: 'anchorLost', x: d.x, y: d.y });
          return;
        }
        a.x = cx;
        a.y = p.y;
        if (!p.grounded) return;
        level.switches.forEach((sw, j) => {
          if (a.placed || !sw.heavy || s.switchesOn[j]) return;
          if (Math.abs(cx - sw.x) > SWITCH_W / 2 || Math.abs(p.y - (sw.y + SWITCH_H)) > 6) return;
          a.held = false;
          a.placed = true;
          a.x = sw.x;
          a.y = sw.y + SWITCH_H;
          s.switchesOn[j] = true;
          w.emit({ t: 'anchorSet', x: sw.x, y: a.y });
          w.emit({ t: 'switch', id: sw.id, x: sw.x, y: sw.y });
          breakSeals(w, sw.gates, sw.x, sw.y);
        });
        return;
      }
      if (p.mode === 'play' && !carryingAnchor(s) && overlaps(p, { x: d.x - ANCHOR.w / 2, y: d.y, w: ANCHOR.w, h: ANCHOR.h })) {
        a.held = true;
        w.emit({ t: 'anchorTake', x: d.x, y: d.y });
      }
    });
  }
  // ---- Truth Pearls: touched, they lend true sight for a while
  if (level.pearls?.length) {
    if (p.mode === 'play') {
      for (const d of level.pearls) {
        if (!overlaps(p, { x: d.x - PEARL.w / 2, y: d.y, w: PEARL.w, h: PEARL.h })) continue;
        if (s.sight < PEARL.time - 1) w.emit({ t: 'sightOn', x: d.x, y: d.y + PEARL.h / 2 });
        s.sight = PEARL.time;
      }
    }
    if (s.sight > 0) {
      s.sight = Math.max(0, s.sight - DT);
      if (s.sight === 0) w.emit({ t: 'sightOff' });
    }
  }
  // ---- silver notes: one phrase, taken quickly one after another
  if (level.notes?.length) {
    if (p.mode === 'play') {
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      level.notes.forEach((d, i) => {
        if (s.notesTaken[i] || Math.abs(cx - d.x) > NOTE.r + p.w / 2 || Math.abs(cy - d.y) > NOTE.r + p.h / 2) return;
        s.notesTaken[i] = true;
        let n = 0;
        for (const t of s.notesTaken) if (t) n++;
        const of = s.notesTaken.length;
        s.noteTime = n < of ? NOTE.gap : 0;
        w.emit({ t: 'noteTaken', x: d.x, y: d.y, n, of });
        if (n === of) breakSeals(w, d.gates, d.x, d.y);
      });
    }
    if (s.noteTime > 0) {
      s.noteTime = Math.max(0, s.noteTime - DT);
      if (s.noteTime === 0) {
        // too slow: the phrase fades and every note comes back
        s.notesTaken.fill(false);
        w.emit({ t: 'notesFade', x: p.x + p.w / 2, y: p.y + p.h });
      }
    }
  }
  if (s.ember > 0) {
    s.ember = p.swimming || p.mode !== 'play' ? 0 : Math.max(0, s.ember - DT);
    if (s.ember === 0) w.emit({ t: 'emberOut', x: p.x + p.w / 2, y: p.y + p.h });
  }
  if (s.ember > 0) {
    const r = EMBER.reach;
    const reach = { x: p.x - r, y: p.y - r, w: p.w + r * 2, h: p.h + r * 2 };
    level.webs?.forEach((d, i) => {
      if (s.websBurnt[i] >= 0 || !overlaps(reach, d)) return;
      s.websBurnt[i] = 0;
      w.emit({ t: 'webBurn', x: d.x, y: d.y, w: d.w, h: d.h });
    });
  }

  // ---- heavy stones
  level.stones?.forEach((d, i) => {
    const st = s.stones[i];
    const body: BodyState = { x: st.x, y: st.y, w: STONE.size, h: STONE.size, vx: 0, vy: st.vy, grounded: false, ground: null };
    const world = without(w, d.id);
    // pushed: Vooo on the ground, pressing into its side
    const dir = input.right && !input.left ? 1 : input.left && !input.right ? -1 : 0;
    const side = dir > 0 ? Math.abs(p.x + p.w - st.x) : Math.abs(st.x + STONE.size - p.x);
    const level_ = p.y < st.y + STONE.size * 0.6 && p.y + p.h > st.y + 4;
    let moved = 0;
    if (d.slide && st.vx !== 0) {
      // gliding: on until the end of its groove or something in the way
      const want = Math.max(d.x0, Math.min(d.x1, st.x + st.vx * DT)) - st.x;
      if (want !== 0) moveBody(world, body, want, 0, { dropThrough: false });
      const went = body.x - st.x;
      st.x = body.x;
      if (Math.abs(went) < Math.abs(want) - 0.01 || want === 0) {
        st.vx = 0;
        w.emit({ t: 'blockStop', x: st.x + STONE.size / 2, y: st.y });
      }
    } else if (d.slide && dir !== 0 && p.mode === 'play' && p.grounded && side < 2 && level_ && st.vy === 0) {
      // one shove and it is off
      const room = dir > 0 ? d.x1 - st.x : st.x - d.x0;
      if (room > 0.5) {
        st.vx = dir * STONE.glide;
        st.pushing = 0.15;
        w.emit({ t: 'stonePush', x: st.x + STONE.size / 2, y: st.y });
      }
    } else if (dir !== 0 && p.mode === 'play' && p.grounded && side < 2 && level_ && st.vy === 0) {
      const want = Math.max(d.x0, Math.min(d.x1, st.x + dir * STONE.speed * DT)) - st.x;
      if (want !== 0) {
        moveBody(world, body, want, 0, { dropThrough: false });
        moved = body.x - st.x;
        st.x = body.x;
      }
    }
    if (moved !== 0) {
      p.x += moved;
      p.facing = moved > 0 ? 1 : -1;
      st.pushing = 0.15;
      if (s.frame % 24 === 0) w.emit({ t: 'stonePush', x: st.x + STONE.size / 2, y: st.y });
    } else st.pushing = Math.max(0, st.pushing - DT);
    // gravity
    st.vy = Math.max(st.vy - STONE.gravity * DT, -PHYS.maxFall);
    const fall = st.vy;
    const r = moveBody(world, body, 0, st.vy * DT, { dropThrough: false });
    st.y = body.y;
    if (r.landed) {
      if (fall < -300) w.emit({ t: 'stoneLand', x: st.x + STONE.size / 2, y: st.y });
      st.vy = 0;
    }
    // fallen away (into a pit or the lava): it comes back to where it started
    if (st.y < d.y - 600) {
      st.x = d.x;
      st.y = d.y;
      st.vy = 0;
      st.vx = 0;
      w.emit({ t: 'stoneHome', x: d.x + STONE.size / 2, y: d.y });
    }
    // resting on a heavy plate: pressed for good
    if (st.vy === 0) {
      const cx = st.x + STONE.size / 2;
      level.switches.forEach((sw, j) => {
        if (!sw.heavy || s.switchesOn[j]) return;
        if (Math.abs(cx - sw.x) > SWITCH_W / 2 || Math.abs(st.y - (sw.y + SWITCH_H)) > 6) return;
        if (st.vx !== 0) {
          // a gliding block drops into the plate's socket and stays
          st.vx = 0;
          st.x = Math.max(d.x0, Math.min(d.x1, sw.x - STONE.size / 2));
          w.emit({ t: 'blockStop', x: sw.x, y: st.y });
        }
        s.switchesOn[j] = true;
        w.emit({ t: 'switch', id: sw.id, x: sw.x, y: sw.y });
        breakSeals(w, sw.gates, sw.x, sw.y);
      });
    }
  });
}

/** A pebble struck sleeping eye switch `i`: it wakes for its time. */
export function wakeEye(w: World, i: number): void {
  const d = w.level.eyes![i];
  w.emit({ t: 'eyeOpen', x: d.x, y: d.y, id: d.id });
  w.s.eyes[i] = d.time;
}

/**
 * Eye switches run down; each gate they watch stands open while all its eyes are awake, and rises
 * again when one falls asleep (never onto Vooo: while he stands in the doorway it waits).
 */
export function updateEyes(w: World): void {
  const s = w.s;
  const eyes = w.level.eyes;
  if (!eyes?.length) return;
  eyes.forEach((d, i) => {
    if (s.eyes[i] <= 0) return;
    s.eyes[i] = Math.max(0, s.eyes[i] - DT);
    if (s.eyes[i] === 0) w.emit({ t: 'eyeShut', x: d.x, y: d.y, id: d.id });
  });
  const p = s.player;
  for (const gi of new Set(eyes.map((d) => d.gate))) {
    const awake = eyes.every((d, i) => d.gate !== gi || s.eyes[i] > 0);
    const g = w.level.stoneGates[gi];
    if (awake && s.stoneGatesT[gi] < 0) {
      s.stoneGatesT[gi] = 0;
      w.emit({ t: 'gateOpen', index: gi, x: g.x + g.w / 2, y: g.y + g.h / 2 });
    } else if (!awake && s.stoneGatesT[gi] >= 0 && !overlaps(p, g)) {
      s.stoneGatesT[gi] = -1;
      w.emit({ t: 'gateShut', index: gi, x: g.x + g.w / 2, y: g.y + g.h / 2 });
    }
  }
}

