// Input tapes: one input mask per simulation step (fixed 60 Hz), stored run-length encoded.
// Kept dependency free (type imports only) so a browser end-to-end test can replay the same
// tapes against the real game.
import type { InputFrame } from '../../src/sim/types';

export const MASK = { left: 1, right: 2, jump: 4, down: 8, fire: 16, song: 32, run: 64 } as const;

export interface Tape {
  level: number;
  /** Total number of simulation steps (sum of all run counts). */
  frames: number;
  /** Run-length encoded input: [count, mask] pairs. */
  runs: [number, number][];
  /**
   * Fingerprints of the run every MARK_EVERY frames ([frame, fingerprint]): replayed on a changed
   * level, the last one that still matches says how much of the tape is still good, and a re-solve
   * only searches from there on.
   */
  marks?: [number, string][];
}

export const MARK_EVERY = 600;

export function inputToMask(i: InputFrame): number {
  return (i.left ? MASK.left : 0) | (i.right ? MASK.right : 0) | (i.jump ? MASK.jump : 0) | (i.down ? MASK.down : 0) | (i.fire ? MASK.fire : 0) | (i.song ? MASK.song : 0) | (i.run ? MASK.run : 0);
}

export function maskToInput(mask: number): InputFrame {
  return {
    left: (mask & MASK.left) !== 0,
    right: (mask & MASK.right) !== 0,
    jump: (mask & MASK.jump) !== 0,
    down: (mask & MASK.down) !== 0,
    fire: (mask & MASK.fire) !== 0,
    ...((mask & MASK.song) !== 0 ? { song: true } : {}),
    ...((mask & MASK.run) !== 0 ? { run: true } : {}),
  };
}

/** Run-length encode one mask per frame into a tape. */
export function encodeTape(level: number, masks: ArrayLike<number>): Tape {
  const runs: [number, number][] = [];
  for (let i = 0; i < masks.length; i++) {
    const m = masks[i] & 127;
    const last = runs[runs.length - 1];
    if (last && last[1] === m) last[0]++;
    else runs.push([1, m]);
  }
  return { level, frames: masks.length, runs };
}

/** Expand a tape back into one mask per frame. Throws if the tape is malformed. */
export function decodeTape(tape: Tape): number[] {
  const out: number[] = [];
  for (const run of tape.runs) {
    const [count, mask] = run;
    if (!Number.isInteger(count) || count < 1 || !Number.isInteger(mask) || mask < 0 || mask > 127) {
      throw new Error(`bad tape run ${JSON.stringify(run)}`);
    }
    for (let i = 0; i < count; i++) out.push(mask);
  }
  if (out.length !== tape.frames) throw new Error(`tape frames ${tape.frames} != decoded ${out.length}`);
  return out;
}

/** Decode a tape into ready-to-use input frames. */
export function tapeInputs(tape: Tape): InputFrame[] {
  return decodeTape(tape).map(maskToInput);
}

/** Compact JSON: one run per line keeps diffs readable without bloating the file. */
export function stringifyTape(tape: Tape): string {
  const runs = tape.runs.map((r) => `[${r[0]},${r[1]}]`);
  const lines: string[] = [];
  for (let i = 0; i < runs.length; i += 16) lines.push('    ' + runs.slice(i, i + 16).join(', '));
  const marks = tape.marks?.length ? `,\n  "marks": [\n${tape.marks.map((m) => '    ' + JSON.stringify(m)).join(',\n')}\n  ]` : '';
  return `{\n  "level": ${tape.level},\n  "frames": ${tape.frames},\n  "runs": [\n${lines.join(',\n')}\n  ]${marks}\n}\n`;
}
