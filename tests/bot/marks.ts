// Fingerprints of a tape's run, so a re-solve after a level edit keeps the part of the old tape that
// still plays the same and searches only from there on.
import type { LevelDef } from '../../src/sim/types';
import { World } from '../../src/sim/world';
import { MARK_EVERY, maskToInput } from './tape';

/** What matters for the rest of the run: where Vooo is and how he moves, and what he has done. */
export function fingerprint(w: World): string {
  const s = w.s;
  const p = s.player;
  const on = s.switchesOn.filter(Boolean).length + s.bells.filter((b) => b.rung).length;
  const has = Object.entries(s.abilities)
    .filter(([, v]) => v)
    .map(([k]) => k[0])
    .sort()
    .join('');
  return `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.vx.toFixed(1)},${p.vy.toFixed(1)},${s.hits},${on},${has},${p.mode}`;
}

/** Replay `masks` on `level`, fingerprinting every MARK_EVERY frames. */
export function computeMarks(level: LevelDef, masks: readonly number[]): [number, string][] {
  const w = new World(level);
  const out: [number, string][] = [];
  for (let f = 0; f < masks.length; f++) {
    if (f > 0 && f % MARK_EVERY === 0) out.push([f, fingerprint(w)]);
    w.step(maskToInput(masks[f] & 31));
  }
  return out;
}

/**
 * How many frames of an old tape still play exactly as recorded on the (changed) level: up to the
 * last mark that matches before the first that does not (0 when the tape has no marks).
 */
export function goodPrefix(level: LevelDef, masks: readonly number[], marks: readonly [number, string][] | undefined): number {
  if (!marks?.length) return 0;
  const fresh = computeMarks(level, masks);
  let good = 0;
  for (let i = 0; i < marks.length; i++) {
    if (fresh[i]?.[0] !== marks[i][0] || fresh[i][1] !== marks[i][1]) break;
    good = marks[i][0];
  }
  return good;
}
