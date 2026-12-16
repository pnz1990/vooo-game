// Equipment and the things it interacts with: treasure chests, the slingshot's pebbles and the
// bell targets that summon cloud bridges.
import { breakSeals } from './features';
import { DT, PLAYER, SCORE } from './constants';
import { overlaps, solidOverlap } from './collision';
import { popEnemy } from './enemies';
import { BOSSES } from './bosses';
import { EYE, wakeEye } from './temple';
import type { World } from './world';
import type { Abilities, InputFrame, ItemId, Rect } from './types';

export const SLING = {
  speed: 1050,
  /** how far ahead the auto-aim looks */
  range: 600,
  /** targets slightly behind Vooo still count, so turning is never needed at point blank */
  behind: 40,
  vRange: 360,
  cooldown: 0.32,
  life: 0.75,
  size: 12,
  bellRadius: 30,
} as const;

/** `reach`: how close (centre to centre) Vooo must stand for the Open prompt and Action to open it */
export const CHEST = { w: 60, h: 46, reach: 110 } as const;

export const SWORD = {
  /** how far in front of Vooo's middle the blade reaches */
  reach: 96,
  /** a thing this close in front makes Action swing rather than shoot */
  close: 150,
  time: 0.26,
  /** the blade cuts during the first part of the swing */
  active: 0.13,
  cooldown: 0.34,
} as const;

/** Which ability an item grants. */
export const ITEM_ABILITY: Record<ItemId, keyof Abilities> = { shield: 'shield', slingshot: 'slingshot', sword: 'sword', windBoots: 'tripleJump', bubble: 'bubble', melodica: 'melodica' };

export const ITEM_INFO: Record<ItemId, { name: string; text: string }> = {
  shield: { name: 'Acorn Shield', text: 'Hold Down to raise it: shots that hit it bounce back!' },
  slingshot: { name: 'Slingshot', text: 'Press Action (X) to fire. It aims by itself!' },
  sword: { name: 'Thorn Sword', text: 'Press Action (X) up close to swing it. It cuts thorn tangles!' },
  windBoots: { name: 'Wind Boots', text: 'Jump a third time in mid-air.' },
  bubble: { name: 'Protection Bubble', text: 'Blocks one hit. Lanterns refill it.' },
  melodica: { name: 'Blue Melodica', text: 'Grandmother Bramble’s. Press E (or Y) to play. Echo Tablets teach their songs!' },
};

export function chestRect(x: number, y: number): Rect {
  return { x, y, w: CHEST.w, h: CHEST.h };
}

export function bellRect(b: { x: number; y: number }): Rect {
  const r = SLING.bellRadius;
  return { x: b.x - r, y: b.y - r, w: r * 2, h: r * 2 };
}

/** Initial chest and bell state for a level: chests whose item Vooo already owns start open. */
export function initItems(level: World['level'], abilities: Abilities) {
  return {
    chests: level.chests.map((c) => ({ opened: !!c.item && !!abilities[ITEM_ABILITY[c.item]], t: 99 })),
    chestNear: -1,
    bells: level.bells.map(() => ({ rung: false, t: 0 })),
  };
}

/**
 * Walking up to a closed chest shows its Open prompt; Action there (or walking right into it) opens
 * it, and a special one starts the item cutscene.
 */
export function updateChests(w: World): void {
  const s = w.s;
  const p = s.player;
  s.chestNear = -1;
  if (p.mode !== 'play' || s.cutscene) return;
  w.level.chests.forEach((def, i) => {
    const st = s.chests[i];
    st.t += DT;
    if (st.opened || !p.grounded) return;
    if (Math.abs(p.x + p.w / 2 - (def.x + CHEST.w / 2)) < CHEST.reach && Math.abs(p.y - def.y) < 40) s.chestNear = i;
    if (overlaps(p, chestRect(def.x, def.y))) openChest(w, i);
  });
}

/** Lift a chest's lid: coins and a heart, or a piece of equipment with its fanfare. */
export function openChest(w: World, i: number): void {
  const s = w.s;
  const p = s.player;
  const def = w.level.chests[i];
  const st = s.chests[i];
  st.opened = true;
  st.t = 0;
  const cx = def.x + CHEST.w / 2;
  w.emit({ t: 'chestOpen', x: cx, y: def.y + CHEST.h, item: def.item, coins: def.coins });
  if (def.item) {
    s.abilities[ITEM_ABILITY[def.item]] = true;
    if (def.item === 'bubble' && !s.bubble) s.bubble = true;
    if (!s.itemsFound.includes(def.item)) s.itemsFound.push(def.item);
    p.vx = 0;
    s.cutscene = { kind: 'item', timer: PLAYER.itemTime, x: cx, y: def.y, item: def.item };
    w.emit({ t: 'itemGet', x: cx, y: def.y, item: def.item });
  } else {
    s.coins += def.coins;
    s.coinsTotal += def.coins;
    s.score += def.coins * SCORE.coin;
    if (def.heart) {
      if (s.hearts < s.maxHearts) s.hearts++;
      else s.score += SCORE.heartFull;
      w.emit({ t: 'heart', x: cx, y: def.y + CHEST.h, hearts: s.hearts });
    }
  }
}

interface Target {
  x: number;
  y: number;
  d: number;
}

/** The nearest thing worth shooting in front of Vooo, or null. */
export function slingTarget(w: World): Target | null {
  const s = w.s;
  const p = s.player;
  const hx = p.x + p.w / 2;
  const hy = p.y + p.h * 0.6;
  let best: Target | null = null;
  const consider = (x: number, y: number) => {
    const ahead = (x - hx) * p.facing;
    if (ahead < -SLING.behind || ahead > SLING.range) return;
    if (Math.abs(y - hy) > SLING.vRange) return;
    const d = Math.hypot(x - hx, (y - hy) * 1.4);
    if (!best || d < best.d) best = { x, y, d };
  };
  for (const e of s.enemies) if (e.alive && e.awake && !e.friendly) consider(e.x + e.w / 2, e.y + e.h / 2);
  for (const b of s.bosses) if (bossTargetable(b)) consider(b.x + b.w / 2, b.y + b.h / 2);
  w.level.bells.forEach((b, i) => {
    if (!s.bells[i].rung) consider(b.x, b.y);
  });
  w.level.eyes?.forEach((e, i) => {
    if (s.eyes[i] <= 0) consider(e.x, e.y);
  });
  return best;
}

/** Action button: fire a pebble at the auto-aimed target (straight ahead if there is none). */
export function updateSlingshot(w: World, input: InputFrame): void {
  const s = w.s;
  const p = s.player;
  const fire = !!input.fire;
  const pressed = fire && !s.prevFire;
  s.prevFire = fire;
  if (s.fireCooldown > 0) s.fireCooldown -= DT;
  if (s.swingT > 0) s.swingT = Math.max(0, s.swingT - DT);
  if (!pressed || p.mode !== 'play' || s.complete) return;
  // at a chest's prompt, Action opens it (and fires nothing)
  if (s.chestNear >= 0 && !s.chests[s.chestNear].opened && p.grounded) {
    openChest(w, s.chestNear);
    s.chestNear = -1;
    return;
  }
  if (s.fireCooldown > 0) return;
  // the Thorn Sword when something is up close (or there is no slingshot yet), else the slingshot
  if (s.abilities.sword && (!s.abilities.slingshot || somethingClose(w))) {
    s.swingT = SWORD.time;
    s.fireCooldown = SWORD.cooldown;
    w.emit({ t: 'swing', x: p.x + p.w / 2 + p.facing * 30, y: p.y + p.h * 0.55, dir: p.facing });
    return;
  }
  if (!s.abilities.slingshot) return;
  const t = slingTarget(w);
  const x = p.x + p.w / 2 + p.facing * 18;
  const y = p.y + p.h * 0.62;
  let vx = p.facing * SLING.speed;
  let vy = 40;
  if (t) {
    const dx = t.x - x;
    const dy = t.y - y;
    const len = Math.hypot(dx, dy) || 1;
    vx = (dx / len) * SLING.speed;
    vy = (dy / len) * SLING.speed;
    if (Math.abs(dx) > 4) p.facing = dx > 0 ? 1 : -1;
  }
  s.fireCooldown = SLING.cooldown;
  s.pebbles.push({ id: s.nextId++, x, y, vx, vy, life: SLING.life });
  w.emit({ t: 'fire', x, y, vx, vy });
}

/** The rect the blade sweeps in front of Vooo. */
export function swordRect(p: { x: number; y: number; w: number; h: number; facing: number }): Rect {
  const cx = p.x + p.w / 2;
  return { x: p.facing > 0 ? cx : cx - SWORD.reach, y: p.y - 12, w: SWORD.reach, h: p.h + 34 };
}

export function somethingClose(w: World): boolean {
  const s = w.s;
  const p = s.player;
  const r = swordRect(p);
  const near: Rect = { x: p.facing > 0 ? r.x : r.x + r.w - SWORD.close, y: r.y - 20, w: SWORD.close, h: r.h + 40 };
  if (s.enemies.some((e) => e.alive && !e.friendly && overlaps(near, e))) return true;
  if (w.level.tangles?.some((t, i) => !s.tanglesCut[i] && overlaps(near, t))) return true;
  if (s.projectiles.some((pr) => !pr.dead && !pr.reflected && overlaps(near, pr))) return true;
  return s.bosses.some((b) => bossTargetable(b) && overlaps(near, b));
}

/** While the blade is out: it pops enemies, cuts thorn tangles and knocks shots out of the air. */
export function updateSword(w: World): void {
  const s = w.s;
  const p = s.player;
  if (s.swingT <= SWORD.time - SWORD.active || p.mode !== 'play') return;
  const r = swordRect(p);
  for (const e of s.enemies) {
    if (!e.alive || e.friendly || !overlaps(r, e)) continue;
    popEnemy(w, e);
    s.score += SCORE.stomp;
    w.emit({ t: 'slash', x: e.x + e.w / 2, y: e.y + e.h / 2, what: 'enemy' });
  }
  w.level.tangles?.forEach((t, i) => {
    if (s.tanglesCut[i] || !overlaps(r, t)) return;
    s.tanglesCut[i] = true;
    w.emit({ t: 'slash', x: t.x + t.w / 2, y: t.y + Math.min(t.h, 120) / 2, what: 'tangle' });
  });
  for (const pr of s.projectiles) {
    if (pr.dead || pr.reflected || pr.kind === 'shockwave' || !overlaps(r, pr)) continue;
    pr.dead = true;
    w.emit({ t: 'slash', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, what: 'shot' });
  }
  for (const b of s.bosses) {
    if (!bossTargetable(b) || !overlaps(r, b) || s.swingT < SWORD.time - 1 / 60) continue;
    // a guardian's hide turns the blade, unless the blade is its weak point
    w.emit({ t: 'slash', x: b.x + b.w / 2, y: p.y + p.h / 2, what: 'boss' });
    p.vx = -p.facing * 160;
    BOSSES[b.kind].struck?.(w, b, 'sword');
  }
}

/** Move pebbles; they pop enemies, ring bells, bounce off bosses and stop at walls. */
export function updatePebbles(w: World): void {
  const s = w.s;
  if (!s.pebbles.length) return;
  const half = SLING.size / 2;
  const keep = [];
  const near: import('./types').Collider[] = [];
  for (const pb of s.pebbles) {
    const steps = 3;
    let hit = false;
    for (let k = 0; k < steps && !hit; k++) {
      pb.x += (pb.vx * DT) / steps;
      pb.y += (pb.vy * DT) / steps;
      const r: Rect = { x: pb.x - half, y: pb.y - half, w: SLING.size, h: SLING.size };
      for (const e of s.enemies) {
        if (!e.alive || e.friendly || !overlaps(r, e)) continue;
        popEnemy(w, e);
        s.score += SCORE.stomp;
        w.emit({ t: 'pebbleHit', x: pb.x, y: pb.y, what: 'enemy' });
        hit = true;
        break;
      }
      if (hit) break;
      for (const b of s.bosses) {
        if (!bossTargetable(b) || !overlaps(r, b)) continue;
        w.emit({ t: 'pebbleHit', x: pb.x, y: pb.y, what: 'boss' });
        BOSSES[b.kind].struck?.(w, b, 'pebble');
        hit = true;
        break;
      }
      if (hit) break;
      w.level.bells.forEach((bd, i) => {
        if (hit || s.bells[i].rung || !overlaps(r, bellRect(bd))) return;
        s.bells[i].rung = true;
        s.bells[i].t = 0;
        w.emit({ t: 'pebbleHit', x: pb.x, y: pb.y, what: 'bell' });
        w.emit({ t: 'bellRing', x: bd.x, y: bd.y, id: bd.id });
        if (bd.gates) breakSeals(w, bd.gates, bd.x, bd.y);
        hit = true;
      });
      if (hit) break;
      w.level.eyes?.forEach((e, i) => {
        // (an eye already awake lets pebbles by, on to an eye behind it still asleep)
        if (hit || s.eyes[i] > 0 || Math.abs(pb.x - e.x) > EYE.r + half || Math.abs(pb.y - e.y) > EYE.r + half) return;
        w.emit({ t: 'pebbleHit', x: pb.x, y: pb.y, what: 'eye' });
        wakeEye(w, i);
        hit = true;
      });
      if (hit) break;
      near.length = 0;
      for (const c of w.collidersNear(r.x, r.x + r.w, near)) {
        if (c.oneway || !solidOverlap(r, c)) continue;
        w.emit({ t: 'pebbleHit', x: pb.x, y: pb.y, what: 'wall' });
        hit = true;
        break;
      }
    }
    pb.life -= DT;
    if (!hit && pb.life > 0) keep.push(pb);
  }
  s.pebbles = keep;
}

const bossTargetable = (b: import('./types').BossState) => b.mode !== 'dying' && b.mode !== 'dead' && b.mode !== 'sleep' && !BOSSES[b.kind].intangible?.(b);

export function updateBells(w: World): void {
  for (const b of w.s.bells) if (b.rung) b.t += DT;
}
