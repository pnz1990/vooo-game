// Proves every level is beatable with zero deaths by replaying a recorded input tape on a
// fresh world. Tapes live in tests/bot/tapes/level{N}.json.
//
//   npx vitest run tests/bot                 replay saved tapes only (fast)
//   SOLVE=1 npx vitest run tests/bot         re-solve levels whose tape is missing or stale
//   SOLVE=force npx vitest run tests/bot     re-solve every level
//   SOLVE=1 BOT_LEVELS=3,5 npx vitest run tests/bot   limit to some levels
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { LEVEL_COUNT, getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { replay, solveLevel } from './solver';
import { decodeTape, encodeTape, stringifyTape, tapeInputs, type Tape } from './tape';

const TAPE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'tapes');
const SOLVE = process.env.SOLVE ?? '';
const ONLY = (process.env.BOT_LEVELS ?? '')
  .split(',')
  .map((s) => parseInt(s, 10))
  .filter((n) => n > 0);

const tapePath = (n: number) => join(TAPE_DIR, `level${n}.json`);

function loadTape(n: number): Tape | null {
  if (!existsSync(tapePath(n))) return null;
  return JSON.parse(readFileSync(tapePath(n), 'utf8')) as Tape;
}

function tapeWorks(n: number, tape: Tape | null): boolean {
  if (!tape || tape.level !== n) return false;
  try {
    // must finish exactly on its last frame, the same rule the replay test below enforces
    const masks = decodeTape(tape);
    const w = replay(getLevel(n), masks.slice(0, -1));
    if (w.s.complete) return false;
    const done = replay(getLevel(n), masks);
    return done.s.complete && done.s.hits === 0;
  } catch {
    return false;
  }
}

describe('solver bot', () => {
  for (let n = 1; n <= LEVEL_COUNT; n++) {
    if (ONLY.length && !ONLY.includes(n)) continue;
    const level = getLevel(n);

    if (SOLVE) {
      test(`level ${n}: solve and save a zero death tape`, () => {
        const existing = loadTape(n);
        if (SOLVE !== 'force' && tapeWorks(n, existing)) return;
        // the long explorable levels take a while to search end to end
        const long = level.length > 20000;
        const res = solveLevel(level, { timeLimitMs: long ? 5_000_000 : 450_000, maxFrames: long ? 60 * 60 * 25 : undefined, log: (m) => console.log(m) });
        console.log(
          `level ${n}: ${res.solved ? 'SOLVED' : 'FAILED'} frames ${res.frames} (${(res.frames / 60).toFixed(1)} s) ` +
            `in ${(res.ms / 1000).toFixed(1)} s, ${res.expansions} expansions, ${res.retries} retries, max x ${res.maxX}` +
            (res.failure ? `\n  failure: ${res.failure}` : '') +
            (res.troubleSpots.length ? `\n  trouble: ${res.troubleSpots.join('\n  trouble: ')}` : '') +
            (res.deathHotspots.length ? `\n  pruned deaths: ${res.deathHotspots.join(', ')}` : ''),
        );
        expect(res.solved, res.failure).toBe(true);
        const tape = encodeTape(n, res.masks);
        expect(tapeWorks(n, tape), 'solver tape does not replay on a fresh world').toBe(true);
        mkdirSync(TAPE_DIR, { recursive: true });
        writeFileSync(tapePath(n), stringifyTape(tape));
      }, 5_400_000);
    }

    test(`level ${n}: saved tape completes "${level.name}" with zero deaths`, () => {
      const tape = loadTape(n);
      expect(tape, `missing ${tapePath(n)}; run SOLVE=1 npx vitest run tests/bot`).not.toBeNull();
      const t = tape as Tape;
      expect(t.level).toBe(n);
      const inputs = tapeInputs(t);
      const w = new World(getLevel(n));
      let frame = 0;
      for (; frame < inputs.length && !w.s.complete; frame++) w.step(inputs[frame]);
      expect(w.s.hits, `died (${w.s.player.deathCause}) replaying the tape; re-solve with SOLVE=1`).toBe(0);
      expect(w.s.complete, `tape ended at x ${Math.round(w.s.player.x)} without finishing; re-solve with SOLVE=1`).toBe(true);
      expect(frame).toBe(inputs.length);
    });
  }
});
