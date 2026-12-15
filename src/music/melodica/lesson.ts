// How a song is learned and checked: one set of rules for every way of playing (buttons, touch,
// a real melodica through the microphone), driven by the song's one canonical definition.
//
//  listen  the song is played for you, each key lighting as it sounds
//  guided  the next key glows; play it (at your own pace). A wrong key simply waits for the right one
//  follow  the notes travel toward you in time; play each as it arrives (timing is forgiving)
//  solo    from memory: no glowing keys. A slip starts the song again, kindly
//  gate    the same as solo, played before a song gate; after a few slips it offers to show the way
// A note counts by its letter, in any octave, so a song played an octave up or down on a real
// 32-key melodica is still the song.
import type { MelodicaSong } from '../../audio/compose/songs';

export type LessonMode = 'listen' | 'guided' | 'follow' | 'solo' | 'gate';

/** Bit flags for the modes a song has been played in (kept in the save). */
export const MODE_BIT: Record<LessonMode, number> = { listen: 1, guided: 2, follow: 4, solo: 8, gate: 16 };

export type Verdict = 'right' | 'wrong' | 'restart' | 'done' | 'early' | 'perfect' | 'good' | 'miss' | 'ignored';

const pc = (m: number) => ((m % 12) + 12) % 12;
export const sameNote = (a: number, b: number) => pc(a) === pc(b);

/** Kind words for every moment of learning. */
export const PRAISE = {
  right: ['Yes!', 'That’s it!', 'Lovely!', 'Nice!', 'Great!'],
  wrong: ['Not that one — find the glowing key.', 'Almost! Look for the glowing key.', 'Try the glowing key.'],
  restart: ['So close! Let’s start again from the top.', 'Nearly there — once more from the beginning!', 'Good try! From the start again.'],
  done: ['You played the whole song!', 'Wonderful! That’s the song!', 'Beautiful playing!'],
  miss: ['Keep going!', 'You’ll catch the next one!'],
  perfect: ['Perfect!', 'Right on time!'],
  good: ['Good!', 'Nice!'],
};

export function praise(kind: keyof typeof PRAISE, n: number): string {
  const list = PRAISE[kind];
  return list[Math.abs(n) % list.length];
}

export interface FollowNote {
  /** seconds from the start of the play-along */
  at: number;
  m: number;
  /** null while waiting, then how it went */
  result: null | 'perfect' | 'good' | 'miss';
}

export class Lesson {
  pos = 0;
  slips = 0;
  done = false;
  /** play-along: the notes in time, and the tempo used (slower than the song's own) */
  timeline: FollowNote[] = [];
  readonly spb: number;
  readonly countIn: number;

  constructor(
    readonly song: MelodicaSong,
    readonly mode: LessonMode,
    /** how much slower than the song's tempo a play-along goes (1 = as written) */
    slow = 0.8,
  ) {
    // in 6/8 the song's tempo counts eighths; a learner's beat is the dotted quarter
    this.spb = 60 / (song.bpm * slow);
    const beat = song.meter === 6 ? 3 : 1;
    this.countIn = song.meter === 6 ? 2 * beat * this.spb : Math.min(4, song.meter) * this.spb;
    let t = this.countIn;
    for (const n of song.notes) {
      this.timeline.push({ at: t, m: n.m, result: null });
      t += n.b * this.spb;
    }
  }

  get notes(): number[] {
    return this.song.notes.map((n) => n.m);
  }

  /** the key to light up next (listen, guided), or null */
  get next(): number | null {
    return this.pos < this.song.notes.length ? this.song.notes[this.pos].m : null;
  }

  /** length of the play-along, count-in included */
  get followLength(): number {
    const last = this.timeline[this.timeline.length - 1];
    return last.at + this.song.notes[this.song.notes.length - 1].b * this.spb + 0.6;
  }

  /** A key was played (guided, solo, gate). */
  play(midi: number): Verdict {
    if (this.done) return 'ignored';
    const want = this.song.notes[this.pos].m;
    if (sameNote(midi, want)) {
      this.pos++;
      if (this.pos >= this.song.notes.length) {
        this.done = true;
        return 'done';
      }
      return 'right';
    }
    if (this.mode === 'guided' || this.mode === 'listen') return 'wrong';
    // from memory: a slip starts the song again (a slip that is the song's first note starts it)
    this.slips++;
    this.pos = sameNote(midi, this.song.notes[0].m) ? 1 : 0;
    return 'restart';
  }

  /** A key was played during the play-along, `t` seconds after it began. */
  playAt(midi: number, t: number): Verdict {
    let best: FollowNote | null = null;
    for (const n of this.timeline) {
      if (n.result) continue;
      if (Math.abs(n.at - t) > 0.4) continue;
      if (!best || Math.abs(n.at - t) < Math.abs(best.at - t)) best = n;
    }
    if (!best) return t < this.countIn - 0.4 ? 'early' : 'ignored';
    if (!sameNote(midi, best.m)) return 'wrong';
    best.result = Math.abs(best.at - t) < 0.14 ? 'perfect' : 'good';
    return best.result;
  }

  /** Advance the play-along clock: notes that went by unplayed are missed. Returns new misses. */
  tick(t: number): number {
    let missed = 0;
    for (const n of this.timeline)
      if (!n.result && t > n.at + 0.4) {
        n.result = 'miss';
        missed++;
      }
    if (t >= this.followLength) this.done = true;
    return missed;
  }

  /** how much of the play-along was caught (0..1) */
  get score(): number {
    const hit = this.timeline.filter((n) => n.result === 'perfect' || n.result === 'good').length;
    return hit / this.timeline.length;
  }

  /** A play-along passes when most notes were caught. */
  get passed(): boolean {
    return this.mode === 'follow' ? this.done && this.score >= 0.7 : this.done;
  }
}
