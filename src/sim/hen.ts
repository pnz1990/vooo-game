// The round hen (an easter egg on Marshmallow Mountains): a plump, unflappable hen who sits on a
// high crag. Touch her and Vooo holds her up over his head; she flaps, and he floats down slowly
// and a little faster forward, far enough to reach places no jump can. When he lands she hops
// down, and a moment later she is back on her perch.
import { DT } from './constants';
import { overlaps } from './collision';
import type { World } from './world';

export const HEN = { w: 44, h: 40, fall: 95, glideSpeed: 360, home: 2.2 } as const;

export function initHens(level: World['level']) {
  return { hens: (level.hens ?? []).map((h) => ({ x: h.x, y: h.y, held: false, away: 0, aloft: false })) };
}

/** Is Vooo holding a hen? */
export const holdingHen = (w: World) => w.s.hens.some((h) => h.held);

export function updateHens(w: World): void {
  const s = w.s;
  const p = s.player;
  w.level.hens?.forEach((home, i) => {
    const h = s.hens[i];
    if (h.held) {
      h.x = p.x + p.w / 2 - HEN.w / 2;
      h.y = p.y + p.h + 4;
      if (!p.grounded) h.aloft = true;
      // down again (or in the water, or hurt): she hops off and heads home
      if ((h.aloft && p.grounded) || p.swimming || p.mode !== 'play') {
        h.held = false;
        h.away = HEN.home;
        h.y = p.y;
        w.emit({ t: 'hen', x: h.x + HEN.w / 2, y: h.y, on: false });
      }
      return;
    }
    if (h.away > 0) {
      h.away -= DT;
      if (h.away <= 0) {
        h.x = home.x - HEN.w / 2;
        h.y = home.y;
        w.emit({ t: 'henHome', x: home.x, y: home.y });
      }
      return;
    }
    if (p.mode === 'play' && !holdingHen(w) && overlaps(p, { x: h.x, y: h.y, w: HEN.w, h: HEN.h })) {
      h.held = true;
      h.aloft = !p.grounded;
      w.emit({ t: 'hen', x: h.x + HEN.w / 2, y: h.y, on: true });
    }
  });
}
