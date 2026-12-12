// What happens when Vooo touches things: lava, coins, hearts, enemies, bosses, projectiles,
// hazards, checkpoints, the Heart Container and the goal flag. Also the boss arena gates.
import { DT, PHYS, PLAYER, SCORE } from './constants';
import { circleRect, overlaps, overlapsShrunk } from './collision';
import { slicerPhase } from './hazards';
import { ENEMIES } from './enemies';
import type { World } from './world';
import type { InputFrame, ProjectileState } from './types';

/** straight shots: the Acorn Shield turns them back */
const STRAIGHT = new Set(['seed', 'snap']);

/**
 * Does the Acorn Shield stop this projectile? Always for a straight shot coming at Vooo's front;
 * held up (guard) it also stops anything from the front or from above.
 */
export function shieldStops(w: World, pr: ProjectileState): boolean {
  const s = w.s;
  const p = s.player;
  if (!s.abilities.shield || p.mode !== 'play' || p.swimming || p.stun > 0) return false;
  const pcx = p.x + p.w / 2;
  const prx = pr.x + pr.w / 2;
  const front = (prx - pcx) * p.facing > -4 && pr.vx * p.facing < 0;
  if (STRAIGHT.has(pr.kind) && front) return true;
  if (!p.guard) return false;
  const above = pr.y + pr.h * 0.5 > p.y + p.h * 0.7 && pr.vy <= 0;
  return front || above;
}

/** The shield took a hit: straight shots fly back at the enemies, anything else breaks on it. */
function block(w: World, pr: ProjectileState): void {
  const p = w.s.player;
  const x = p.x + p.w / 2 + p.facing * (p.w / 2 + 6);
  const y = pr.y + pr.h / 2;
  if (STRAIGHT.has(pr.kind) && !pr.reflected) {
    pr.reflected = true;
    pr.vx = p.facing * Math.max(320, Math.abs(pr.vx) * 1.35);
    pr.vy = 0;
    pr.x = p.facing > 0 ? p.x + p.w + 2 : p.x - pr.w - 2;
    pr.life = Math.max(pr.life, 1.6);
  } else {
    pr.dead = true;
    w.emit({ t: 'explode', x: pr.x + pr.w / 2, y, r: 24, kind: pr.kind });
  }
  // a little shove back, so the block is felt
  if (p.grounded) p.vx -= p.facing * 90;
  w.s.hitstop = Math.max(w.s.hitstop, 2);
  w.emit({ t: 'block', x, y, dir: p.facing });
}

function bounce(w: World, input: InputFrame, big = false): void {
  const p = w.s.player;
  p.vy = big || input.jump ? PHYS.stompBounceHeld : PHYS.stompBounce;
  p.jumps = 1;
  p.grounded = false;
  p.ground = null;
  p.coyote = 0;
  p.buffer = 0;
}

export function interactions(w: World, input: InputFrame): void {
  const s = w.s;
  const p = s.player;
  const prevBottom = w.playerPrevY;
  const falling = p.vy < 0;

  // lava: a heart, then back on safe ground
  for (const l of w.level.lava) {
    if (overlaps(p, { x: l.x + 4, y: l.y, w: l.w - 8, h: l.h - 8 })) {
      w.fall('lava');
      return;
    }
  }

  // coins
  const cx = p.x + p.w / 2;
  const coins = w.level.coins;
  for (let i = 0; i < coins.length; i++) {
    const c = coins[i];
    if (s.coinsTaken[i] || Math.abs(c.x - cx) > 60) continue;
    if (circleRect(c.x, c.y, 20, p)) {
      s.coinsTaken[i] = true;
      s.coins++;
      s.coinsTotal++;
      s.score += SCORE.coin;
      w.emit({ t: 'coin', x: c.x, y: c.y, total: s.coins });
    }
  }

  // small hearts refill one container
  const hearts = w.level.hearts;
  for (let i = 0; i < hearts.length; i++) {
    const h = hearts[i];
    if (s.heartsTaken[i] || !circleRect(h.x, h.y, 24, p)) continue;
    s.heartsTaken[i] = true;
    if (s.hearts < s.maxHearts) {
      s.hearts++;
      s.score += SCORE.heart;
    } else s.score += SCORE.heartFull;
    w.emit({ t: 'heart', x: h.x, y: h.y, hearts: s.hearts });
  }

  // Star Seeds: hidden off the main path
  const seeds = w.level.starSeeds;
  for (let i = 0; i < seeds.length; i++) {
    const sd = seeds[i];
    if (s.starSeedsTaken[i] || !circleRect(sd.x, sd.y, 26, p)) continue;
    s.starSeedsTaken[i] = true;
    s.score += SCORE.starSeed;
    w.emit({ t: 'starSeed', x: sd.x, y: sd.y, index: i, found: s.starSeedsTaken.filter(Boolean).length, total: seeds.length });
  }

  // memories (the Memory Rift): no points, just a line about the journey
  const mems = w.level.memories ?? [];
  for (let i = 0; i < mems.length; i++) {
    const m = mems[i];
    if (s.memoriesTaken[i] || !circleRect(m.x, m.y, 30, p)) continue;
    s.memoriesTaken[i] = true;
    w.emit({ t: 'memory', x: m.x, y: m.y, index: i, found: s.memoriesTaken.filter(Boolean).length, total: mems.length });
  }

  // spring traps: landing on the pad launches Vooo higher than any jump
  const springs = w.level.springs;
  for (let i = 0; i < springs.length; i++) {
    const sp = springs[i];
    if (p.vy > 0 || p.x + p.w < sp.x + 4 || p.x > sp.x + sp.w - 4) continue;
    if (p.y > sp.y + 22 || p.y < sp.y - 4) continue;
    p.vy = PHYS.springVel;
    p.launched = true;
    p.y = Math.max(p.y, sp.y + 18);
    p.grounded = false;
    p.ground = null;
    p.jumps = 1;
    p.coyote = 0;
    p.buffer = 0;
    p.combo = 0;
    w.emit({ t: 'spring', index: i, x: sp.x + sp.w / 2, y: sp.y });
  }

  // enemies
  for (const e of s.enemies) {
    if (!e.alive || !e.awake || e.friendly) continue;
    if (!overlapsShrunk(p, e, 3, 4)) continue;
    const kind = ENEMIES[e.kind];
    const stompable = kind.stompable ? kind.stompable(e) : true;
    const stomp = stompable && falling && (prevBottom >= e.y + e.h * 0.5 || p.y >= e.y + e.h * 0.62);
    if (stomp) {
      bounce(w, input);
      // after the bounce, so a kind can change how high Vooo goes
      if (kind.onStomp) kind.onStomp(w, e);
      else {
        e.alive = false;
        e.mode = 'squashed';
        e.timer = 0;
      }
      p.y = Math.max(p.y, e.y + e.h * 0.62);
      p.combo++;
      const pts = Math.min(SCORE.stomp * 2 ** (p.combo - 1), SCORE.comboCap);
      s.score += pts;
      s.stomps++;
      s.hitstop = 3;
      w.emit({ t: 'stomp', x: e.x + e.w / 2, y: e.y + e.h, kind: e.kind, combo: p.combo, score: pts });
    } else if (p.invuln <= 0) {
      if (kind.onTouch) kind.onTouch(w, e);
      else w.hurt(e.kind, e.x + e.w / 2);
      if (p.mode !== 'play') return;
    }
  }

  // bosses
  for (const b of s.bosses) {
    if (b.mode === 'sleep' || b.mode === 'dying' || b.mode === 'dead') continue;
    if (!overlapsShrunk(p, b, 4, 10)) continue;
    const stomp = falling && (prevBottom >= b.y + b.h * 0.58 || p.y >= b.y + b.h * 0.68);
    if (stomp) {
      bounce(w, input, true);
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
          for (const pr of s.projectiles) if (pr.kind !== 'peel') pr.dead = true;
          w.emit({ t: 'bossDefeat', id: b.id, x: b.x + b.w / 2, y: b.y + b.h / 2, kind: b.kind });
        } else {
          b.mode = 'stun';
          b.timer = 0.65;
          w.emit({ t: 'bossHit', id: b.id, hp: b.hp, x: b.x + b.w / 2, y: b.y + b.h });
        }
        p.invuln = Math.max(p.invuln, 0.3);
      }
    } else if (b.mode !== 'stun' && b.mode !== 'intro' && p.invuln <= 0) {
      w.hurt('boss', b.x + b.w / 2);
      if (p.mode !== 'play') return;
    }
  }

  // projectiles and hazards
  for (const pr of s.projectiles) {
    if (pr.dead || pr.kind === 'peel' || (pr.kind === 'sticky' && pr.landed)) continue;
    if (pr.kind === 'barrel' || pr.kind === 'grapeshot' || pr.kind === 'bubble') {
      if (!overlapsShrunk(p, pr, 3, 3)) continue;
      if (falling && (prevBottom >= pr.y + pr.h * 0.5 || p.y >= pr.y + pr.h * 0.6)) {
        pr.dead = true;
        bounce(w, input);
        p.combo++;
        s.score += SCORE.barrelSmash;
        s.hitstop = 3;
        w.emit({ t: 'stomp', x: pr.x + pr.w / 2, y: pr.y + pr.h, kind: pr.kind, combo: p.combo, score: SCORE.barrelSmash });
      } else if (p.invuln <= 0) {
        pr.dead = true;
        w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 30, kind: pr.kind === 'grapeshot' ? 'grape' : pr.kind });
        w.hurt(pr.kind, pr.x + pr.w / 2);
        if (p.mode !== 'play') return;
      }
      continue;
    }
    if (pr.reflected) continue;
    if (pr.kind !== 'bomb' && shieldStops(w, pr) && overlapsShrunk(p, pr, -8, 0)) {
      block(w, pr);
      continue;
    }
    if (p.invuln > 0) continue;
    if (pr.kind === 'bomb') continue; // only the blast hurts
    if (overlapsShrunk(p, pr, 4, 2)) {
      if (pr.kind === 'missile') {
        pr.dead = true;
        w.explode(pr.x + pr.w / 2, pr.y + pr.h / 2, 48, 'missile');
      }
      w.hurt(pr.kind, pr.x + pr.w / 2);
      if (p.mode !== 'play') return;
    }
  }

  if (p.invuln <= 0) {
    for (const ex of s.explosions) {
      // held up, the shield covers Vooo from a blast above or in front of him
      const covered = p.guard && s.abilities.shield && (ex.y > p.y + p.h * 0.6 || (ex.x - (p.x + p.w / 2)) * p.facing > 0);
      if (ex.hurts && !covered && circleRect(ex.x, ex.y, ex.r * 0.8, p)) {
        w.hurt('explosion', ex.x);
        if (p.mode !== 'play') return;
        break;
      }
    }
  }
  if (p.invuln <= 0) {
    for (const sl of w.level.slicers) {
      if (Math.abs(sl.x - cx) > sl.r + 60) continue;
      if (slicerPhase(sl, s.time).phase === 'on' && circleRect(sl.x, sl.y, sl.r * 0.82, p)) {
        w.hurt('saw', sl.x);
        if (p.mode !== 'play') return;
        break;
      }
    }
  }

  // goal
  // the flag waits until the boss's Heart Container is in Vooo's hands
  if (s.arenaCleared && !s.complete && !s.cutscene && !(s.container && !s.container.taken)) {
    const g = w.level.goal;
    if (p.x + p.w > g.x - 12 && p.x < g.x + 12 && p.y < g.y + 300) {
      s.complete = true;
      p.mode = 'won';
      const secs = Math.floor(s.levelTime);
      s.timeBonus = Math.max(0, SCORE.timeBonusSeconds - secs) * SCORE.timeBonusPerSecond;
      s.score += s.timeBonus;
      w.emit({ t: 'levelComplete', score: s.score, timeBonus: s.timeBonus });
    }
  }
}

/** Passing a checkpoint lantern saves the spot to return to after a knockout. */
export function updateCheckpoints(w: World): void {
  const s = w.s;
  const p = s.player;
  const cps = w.level.checkpoints;
  const cx = p.x + p.w / 2;
  for (let i = s.checkpoint.index + 1; i < cps.length; i++) {
    const cp = cps[i];
    if (cx < cp.x || Math.abs(p.y - cp.y) > 320) continue;
    s.checkpoint = { x: cp.x - p.w / 2, y: cp.y, index: i };
    if (s.abilities.bubble && !s.bubble) {
      s.bubble = true;
      w.emit({ t: 'bubbleOn', x: cx, y: p.y + p.h / 2 });
    }
    w.emit({ t: 'checkpoint', x: cp.x, y: cp.y, index: i });
  }
}

/** The Heart Container a defeated boss leaves behind; touching it raises max health for good. */
export function updateContainer(w: World): void {
  const s = w.s;
  const c = s.container;
  const p = s.player;
  if (!c || c.taken || p.mode !== 'play') return;
  c.t += DT;
  // after a moment on display it drifts to Vooo, so it can never be missed
  if (c.t > 1.2) {
    const dx = p.x + p.w / 2 - c.x;
    const dy = p.y + p.h / 2 - c.y;
    const d = Math.hypot(dx, dy);
    const speed = Math.min(420, 60 + (c.t - 1.2) * 260);
    if (d > 1) {
      const k = Math.min(1, (speed * DT) / d);
      c.x += dx * k;
      c.y += dy * k;
    }
  }
  if (!circleRect(c.x, c.y, 30, p)) return;
  c.taken = true;
  s.maxHearts++;
  s.hearts = s.maxHearts;
  s.score += SCORE.container;
  p.vx = 0;
  s.cutscene = { kind: 'heartContainer', timer: PLAYER.containerTime, x: c.x, y: c.y };
  w.emit({ t: 'heartContainer', x: c.x, y: c.y, maxHearts: s.maxHearts });
}

export function updateArena(w: World): void {
  const s = w.s;
  const p = s.player;
  const a = w.level.arena;
  if (w.level.bosses.length === 0) return;
  if (!s.arenaActive && !s.arenaCleared && p.mode === 'play' && p.x > a.x0 + 30) {
    s.arenaActive = true;
    s.gateLeftClosed = true;
    w.emit({ t: 'arenaEnter' });
    w.emit({ t: 'gate', side: 'left', open: false });
  }
  if (s.arenaActive && s.bosses.every((b) => b.mode === 'dead')) {
    s.arenaActive = false;
    s.arenaCleared = true;
    s.gateLeftClosed = false;
    s.gateRightClosed = false;
    w.emit({ t: 'arenaClear' });
    w.emit({ t: 'gate', side: 'left', open: true });
    w.emit({ t: 'gate', side: 'right', open: true });
    if (s.containerAvailable && !s.container) {
      // drop it where the last boss fell, but always on the way to the flag so it can't be missed
      const last = s.bosses[s.bosses.length - 1];
      const bx = last.x + last.w / 2;
      const hi = Math.min(a.x1 - 80, w.level.goal.x - 70);
      const x = Math.max(a.x0 + 80, Math.min(hi, Math.max(bx, p.x + p.w / 2 + 150)));
      const y = w.arenaGroundY + 46;
      s.container = { x, y, taken: false, t: 0 };
      w.emit({ t: 'containerAppear', x, y });
    }
  }
}
