// Haptic feedback: a short buzz on the phone (navigator.vibrate) or a rumble on the gamepad
// (vibrationActuator) for the moments that should be felt: getting hit, stomping, a heavy
// landing, a boss hit or defeat. Silent where neither exists, and when the player turns it off.
import type { SimEvent } from '../sim/types';

/** A felt moment: how long it lasts (ms) and how hard (0..1, used by gamepads; phones only do on/off). */
export interface Pulse {
  ms: number;
  strong: number;
  weak: number;
}

/** The pulse for one sim event, or null when it should not be felt. Pure, so it can be tested. */
export function pulseFor(e: SimEvent): Pulse | null {
  switch (e.t) {
    case 'hurt':
      return { ms: 120, strong: 0.8, weak: 0.5 };
    case 'death':
      return { ms: 260, strong: 1, weak: 0.7 };
    case 'stomp':
      return { ms: 28 + Math.min(4, e.combo) * 6, strong: 0.25, weak: 0.6 };
    case 'block':
      return { ms: 22, strong: 0.3, weak: 0.5 };
    case 'slash':
      return { ms: 20, strong: 0.2, weak: 0.5 };
    case 'land':
      return e.impact > 900 ? { ms: 30, strong: 0.35, weak: 0.2 } : null;
    case 'bossHit':
      return { ms: 90, strong: 0.7, weak: 0.6 };
    case 'bossLand':
    case 'shockwave':
      return { ms: 70, strong: 0.6, weak: 0.2 };
    case 'explode':
      return { ms: 60, strong: 0.5, weak: 0.3 };
    case 'bossDefeat':
      return { ms: 400, strong: 1, weak: 1 };
    case 'chestOpen':
    case 'heartContainer':
      return { ms: 50, strong: 0.2, weak: 0.5 };
    default:
      return null;
  }
}

interface Actuator {
  playEffect?: (type: 'dual-rumble', p: { duration: number; strongMagnitude: number; weakMagnitude: number }) => Promise<unknown>;
}

export class Haptics {
  enabled = true;
  /** Set when the last input came from a touch screen, so a phone in a pad clip does not double up. */
  touch = false;
  private last = 0;

  play(events: SimEvent[], now = performance.now()): void {
    if (!this.enabled || !events.length) return;
    let best: Pulse | null = null;
    for (const e of events) {
      const p = pulseFor(e);
      if (p && (!best || p.ms > best.ms)) best = p;
    }
    // at most one buzz per 60 ms, so a combo of stomps does not turn into a drone
    if (!best || now - this.last < 60) return;
    this.last = now;
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let rumbled = false;
    for (const pad of pads) {
      const act = (pad as unknown as { vibrationActuator?: Actuator } | null)?.vibrationActuator;
      if (act?.playEffect) {
        act.playEffect('dual-rumble', { duration: best.ms, strongMagnitude: best.strong, weakMagnitude: best.weak }).catch(() => {});
        rumbled = true;
      }
    }
    if (!rumbled && this.touch && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(best.ms);
  }
}
