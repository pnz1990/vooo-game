// Thrown and fired things: banana peels, cherry bombs, banana missiles, ground shockwaves and
// factory barrels, plus the short-lived explosions they leave behind.
import { DT, PHYS, SCORE, WORLD } from './constants';
import { circleRect, moveBody, overlaps, surfaceBelow } from './collision';
import { BOSSES } from './bosses';
import { popEnemy } from './enemies';
import { slicerPhase } from './hazards';
import type { World } from './world';
import { SPONGE } from './bosses/sponge';

export function updateBarrelSpawners(w: World): void {
  const s = w.s;
  const p = s.player;
  for (const sp of w.level.barrelSpawners) {
    const prev = Math.floor((s.time - DT + sp.phase) / sp.interval);
    const now = Math.floor((s.time + sp.phase) / sp.interval);
    if (now !== prev && Math.abs(p.x - sp.x) < 1300) {
      const pr = w.spawnProjectile('barrel', sp.x - 17, sp.y, 34, 34, sp.dir * 130, 0, 30);
      pr.targetX = sp.dir;
      w.emit({ t: 'barrelSpawn', x: sp.x, y: sp.y });
    }
  }
}

export function updateProjectiles(w: World): void {
  const s = w.s;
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
        const r = moveBody(w, body, pr.vx * DT, pr.vy * DT, { dropThrough: false });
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
            w.explode(pr.x + pr.w / 2, pr.y + 12, 70, 'bomb');
            pr.dead = true;
          }
          break;
        }
        pr.vy = Math.max(pr.vy - 1400 * DT, -PHYS.maxFall);
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, pr.vy * DT, { dropThrough: true });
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
        const r = moveBody(w, body, pr.vx * DT, pr.vy * DT, { dropThrough: true });
        pr.x = body.x;
        pr.y = body.y;
        if (r.landed || r.hitLeft || r.hitRight || r.hitCeiling) {
          w.explode(pr.x + pr.w / 2, pr.y + 8, 48, 'missile');
          pr.dead = true;
        }
        break;
      }
      case 'shockwave': {
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, 0, { dropThrough: true });
        pr.x = body.x;
        if (r.hitLeft || r.hitRight) pr.dead = true;
        if (pr.x < w.level.arena.x0 - 40 || pr.x > w.level.arena.x1 + 40) pr.dead = true;
        break;
      }
      case 'grapeshot': {
        // a loose grape: bounces a few times, then rolls until it hits a wall or bursts
        pr.vy = Math.max(pr.vy - PHYS.gravityDown * 0.8 * DT, -PHYS.maxFall);
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, pr.vy * DT, { dropThrough: false });
        pr.x = body.x;
        pr.y = body.y;
        if (r.landed) pr.vy = Math.abs(pr.vy) > 260 ? Math.abs(pr.vy) * 0.55 : 0;
        if (r.hitLeft || r.hitRight || pr.y < WORLD.deathY || pr.life < 0.05) {
          pr.dead = true;
          w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 24, kind: 'grape' });
        }
        break;
      }
      case 'sticky': {
        // a lobbed sugar orb: splats where it lands and stays a few seconds as a sticky patch
        if (pr.landed) break;
        pr.vy = Math.max(pr.vy - 1100 * DT, -PHYS.maxFall);
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, pr.vy * DT, { dropThrough: false });
        pr.x = body.x;
        pr.y = body.y;
        if (r.hitLeft || r.hitRight) pr.vx = 0;
        if (r.landed) {
          pr.landed = true;
          pr.vx = 0;
          pr.vy = 0;
          pr.life = 4.5;
          pr.x -= 21;
          pr.w = 70;
          pr.h = 10;
          w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + 6, r: 26, kind: 'sticky' });
        }
        if (pr.y < WORLD.deathY) pr.dead = true;
        break;
      }
      case 'jet': {
        // a straight water jet from the king's trident: it passes over everything, gone at walls
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, 0, { dropThrough: true });
        pr.x = body.x;
        if (r.hitLeft || r.hitRight) pr.dead = true;
        if (pr.x < w.level.arena.x0 - 80 || pr.x > w.level.arena.x1 + 80) pr.dead = true;
        break;
      }
      case 'bubble': {
        // a slow rising bubble that leans toward Vooo; it pops on the ceiling or when its time is up
        const p = s.player;
        const dx = p.x + p.w / 2 - (pr.x + pr.w / 2);
        pr.vx += Math.sign(dx) * 60 * DT;
        pr.vx = Math.max(-SPONGE.bubbleChase, Math.min(SPONGE.bubbleChase, pr.vx * (1 - 0.6 * DT)));
        pr.vy = SPONGE.bubbleRise + Math.sin(pr.timer * 3 + pr.targetX) * 20;
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, pr.vy * DT, { dropThrough: true });
        pr.x = body.x;
        pr.y = body.y;
        if (r.hitCeiling || pr.life < 0.05 || (w.level.water !== null && pr.y + pr.h > w.level.water)) {
          pr.dead = true;
          w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 22, kind: 'bubble' });
        }
        break;
      }
      case 'seed': {
        // a pea pod's pea: straight along the ground, popping on anything solid; turned back by
        // the Acorn Shield it pops the first enemy it meets
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, 0, { dropThrough: true });
        pr.x = body.x;
        pr.y = body.y;
        if (r.hitLeft || r.hitRight) {
          pr.dead = true;
          w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 14, kind: 'seed' });
          break;
        }
        if (pr.reflected) {
          for (const e of s.enemies) {
            if (!e.alive || e.friendly || !overlaps(pr, e)) continue;
            pr.dead = true;
            popEnemy(w, e);
            s.score += SCORE.stomp;
            break;
          }
          for (const b of s.bosses) {
            if (pr.dead || b.mode === 'sleep' || b.mode === 'dying' || b.mode === 'dead' || !overlaps(pr, b)) continue;
            pr.dead = true;
            w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 14, kind: 'seed' });
            BOSSES[b.kind].struck?.(w, b, 'shot');
          }
        }
        break;
      }
      case 'snap': {
        // a sniper shrimp's shot: a fast bubble straight along its line, popping on anything solid
        const body = { ...pr, grounded: false, ground: null };
        const r = moveBody(w, body, pr.vx * DT, pr.vy * DT, { dropThrough: true });
        pr.x = body.x;
        pr.y = body.y;
        if (r.landed || r.hitLeft || r.hitRight || r.hitCeiling) {
          pr.dead = true;
          w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 16, kind: 'bubble' });
        }
        break;
      }
      case 'barrel': {
        let carryX = 0;
        if (pr.grounded) {
          const c = surfaceBelow(w, pr.x + pr.w / 2, pr.y, 2);
          if (c && c.kind === 'conveyor') carryX = c.surfaceVx * DT;
        }
        pr.vy = Math.max(pr.vy - PHYS.gravityDown * DT, -PHYS.maxFall);
        const body = { ...pr, grounded: pr.grounded, ground: null };
        const r = moveBody(w, body, pr.vx * DT + carryX, pr.vy * DT, { dropThrough: false });
        pr.x = body.x;
        pr.y = body.y;
        pr.grounded = r.landed;
        if (r.landed) pr.vy = 0;
        if (r.hitLeft || r.hitRight) {
          pr.dead = true;
          w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 30, kind: 'barrel' });
        }
        if (pr.y < WORLD.deathY) pr.dead = true;
        for (const sl of w.level.slicers) {
          if (slicerPhase(sl, s.time).phase === 'on' && circleRect(sl.x, sl.y, sl.r, pr)) {
            pr.dead = true;
            w.emit({ t: 'explode', x: pr.x + pr.w / 2, y: pr.y + pr.h / 2, r: 30, kind: 'barrel' });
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

export function updateExplosions(w: World): void {
  const ex = w.s.explosions;
  for (let i = ex.length - 1; i >= 0; i--) {
    ex[i].timer -= DT;
    if (ex[i].timer <= 0) ex.splice(i, 1);
  }
}
