// Proves every level is beatable with zero deaths by replaying a recorded input tape on a
// fresh world. Tapes live in tests/bot/tapes/level{N}.json.
//
//   npx vitest run tests/bot                 replay saved tapes only (fast)
//   SOLVE=1 npx vitest run tests/bot         re-solve levels whose tape is missing or stale
//   SOLVE=force npx vitest run tests/bot     re-solve every level
//   SOLVE=1 BOT_LEVELS=3,5 npx vitest run tests/bot   limit to some levels
//
// A re-solve keeps the part of the old tape that still plays exactly as recorded (its marks, state
// fingerprints every 10 s, still match on the changed level) and searches only from there on. Each
// level's progress streams to tests/bot/logs/level{N}.log as it runs (tail -f it); on failure the
// best path so far is saved beside it as level{N}.partial.json, and physics glitches are reported.
//
//   SOLVE_FROM=4200 | SOLVE_FROM=x31000   resume from this frame (or where the old tape reaches x)
//   SOLVE_UNTIL=33000                     probe: stop as soon as x 33000 is reached; saves nothing
//   SOLVE=marks                           add marks to working tapes that lack them
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { LEVEL_COUNT, getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { replay, solveLevel } from './solver';
import { decodeTape, encodeTape, MARK_EVERY, maskToInput, stringifyTape, tapeInputs, type Tape } from './tape';
import { computeMarks, goodPrefix } from './marks';

const TAPE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'tapes');
const SOLVE = process.env.SOLVE ?? '';
const ONLY = (process.env.BOT_LEVELS ?? '')
  .split(',')
  .map((s) => parseInt(s, 10))
  .filter((n) => n > 0);

const tapePath = (n: number) => join(TAPE_DIR, `level${n}.json`);
const LOG_DIR = join(dirname(fileURLToPath(import.meta.url)), 'logs');

/** Log to the console and, live, to tests/bot/logs/level{n}.log. */
function logger(n: number): (m: string) => void {
  mkdirSync(LOG_DIR, { recursive: true });
  const file = join(LOG_DIR, `level${n}.log`);
  writeFileSync(file, `${new Date().toISOString()} level ${n}\n`);
  return (m) => {
    console.log(m);
    appendFileSync(file, m + '\n');
  };
}

function saveTape(n: number, masks: number[]): void {
  const tape = encodeTape(n, masks);
  tape.marks = computeMarks(getLevel(n), masks);
  mkdirSync(TAPE_DIR, { recursive: true });
  writeFileSync(tapePath(n), stringifyTape(tape));
}

/** Where the old tape, replayed on the level as it is now, first reaches x (a frame), or 0. */
function frameAtX(n: number, masks: number[], x: number): number {
  const w = new World(getLevel(n));
  // (if the old tape no longer gets that far: from 10 s before the furthest it still gets, alive)
  let best = 0;
  let bestX = -Infinity;
  for (let f = 0; f < masks.length; f++) {
    if (w.s.player.x >= x) return f;
    if (w.s.hits > 0 || w.s.player.mode !== 'play') break;
    if (w.s.player.x > bestX) [best, bestX] = [f, w.s.player.x];
    w.step(maskToInput(masks[f]));
  }
  return Math.max(0, best - MARK_EVERY);
}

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

    if (SOLVE === 'marks') {
      test(`level ${n}: mark the tape`, () => {
        const t = loadTape(n);
        if (!t || !tapeWorks(n, t)) return;
        saveTape(n, decodeTape(t));
      }, 600_000);
    } else if (SOLVE) {
      test(`level ${n}: solve and save a zero death tape`, async () => {
        const existing = loadTape(n);
        const until = process.env.SOLVE_UNTIL ? Number(process.env.SOLVE_UNTIL) : undefined;
        if (SOLVE !== 'force' && until === undefined && tapeWorks(n, existing)) {
          if (!existing!.marks?.length) saveTape(n, decodeTape(existing!));
          return;
        }
        const log = logger(n);
        const old = existing && existing.level === n ? decodeTape(existing) : [];
        // how much of the old tape still plays as recorded; resume a mark before that, to have a run-up
        let start = 0;
        const from = process.env.SOLVE_FROM ?? '';
        if (from.startsWith('x')) start = frameAtX(n, old, Number(from.slice(1)));
        else if (from) start = Math.min(Number(from), old.length);
        else if (SOLVE !== 'force') start = Math.max(0, goodPrefix(level, old, existing?.marks) - MARK_EVERY);
        // if the search from there fails, try again from further back, and in the end from the start
        const starts = [...new Set([start, Math.floor(start / 2 / MARK_EVERY) * MARK_EVERY, 0])].filter((f) => f <= start);
        // the long explorable levels take a while to search end to end
        const long = level.length > 20000;
        let res: Awaited<ReturnType<typeof solveLevel>> | null = null;
        // threads per solve: SOLVE_WORKERS, else a fair share of the machine's cores
        const workers = Number(process.env.SOLVE_WORKERS ?? 0) || Math.max(1, Math.min(8, availableParallelism() - 1));
        for (const at of starts) {
          log(`level ${n}: searching on ${workers} thread${workers > 1 ? 's' : ''} from frame ${at} of ${old.length} (${((at / Math.max(1, old.length)) * 100).toFixed(0)}% of the old tape kept)`);
          res = await solveLevel(level, { prefix: old.slice(0, at), stopAtX: until, workers, timeLimitMs: long ? 5_000_000 : 450_000, maxFrames: long ? 60 * 60 * 25 : undefined, log });
          log(
            `level ${n}: ${res.solved ? 'SOLVED' : 'FAILED'} frames ${res.frames} (${(res.frames / 60).toFixed(1)} s) ` +
              `in ${(res.ms / 1000).toFixed(1)} s, ${res.expansions} expansions, ${res.retries} retries, max x ${res.maxX}` +
              (res.failure ? `\n  failure: ${res.failure}` : '') +
              (res.troubleSpots.length ? `\n  trouble: ${res.troubleSpots.join('\n  trouble: ')}` : '') +
              (res.deathHotspots.length ? `\n  pruned deaths: ${res.deathHotspots.join(', ')}` : '') +
              (res.glitches.length ? `\n  PHYSICS GLITCHES (fix these in the sim): ${res.glitches.join('; ')}` : ''),
          );
          if (res.solved) break;
          if (res.partial?.length) {
            writeFileSync(join(LOG_DIR, `level${n}.partial.json`), stringifyTape(encodeTape(n, res.partial)));
            log(`  best path so far saved to tests/bot/logs/level${n}.partial.json (${res.partial.length} frames)`);
          }
        }
        expect(res!.solved, res!.failure).toBe(true);
        if (until !== undefined) return;
        expect(tapeWorks(n, encodeTape(n, res!.masks)), 'solver tape does not replay on a fresh world').toBe(true);
        saveTape(n, res!.masks);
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
      const glitches: string[] = [];
      for (; frame < inputs.length && !w.s.complete; frame++) {
        const [x, y] = [w.s.player.x, w.s.player.y];
        w.step(inputs[frame]);
        const p = w.s.player;
        if ((Math.abs(p.x - x) > 90 || Math.abs(p.y - y) > 90) && p.mode === 'play' && !w.events.some((e) => e.t === 'warp' || e.t === 'respawn'))
          glitches.push(`frame ${frame}: (${Math.round(x)}, ${Math.round(y)}) -> (${Math.round(p.x)}, ${Math.round(p.y)})`);
      }
      expect(w.s.hits, `died (${w.s.player.deathCause}) replaying the tape; re-solve with SOLVE=1`).toBe(0);
      expect(w.s.complete, `tape ended at x ${Math.round(w.s.player.x)} without finishing; re-solve with SOLVE=1`).toBe(true);
      expect(frame).toBe(inputs.length);
      // the tape must never ride a physics glitch (a body thrown through a solid in one frame)
      expect(glitches, 'physics glitches along the tape').toEqual([]);
    });
  }
});
