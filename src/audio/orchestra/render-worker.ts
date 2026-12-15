// The music worker: composes a score and renders it through the hall, block by block, off the
// main thread. The page asks for more audio as its queue runs low; each block comes back as two
// transferable Float32Arrays, so nothing heavy ever runs where the game draws its frames.
import { compose } from '../compose/composer';
import { scoreFor, type ScoreRef } from '../compose/scores';
import { Hall, type Placed } from './hall';

type In =
  | { type: 'start'; id: number; ref: ScoreRef; sr: number }
  | { type: 'more'; id: number; frames: number }
  | { type: 'stop'; id: number };

interface Job {
  id: number;
  sr: number;
  hall: Hall;
  /** the looping part, to start again from when the whole piece has played */
  loop: Placed[] | null;
  rt60?: number;
}

let job: Job | null = null;

function start(id: number, ref: ScoreRef, sr: number): void {
  const plan = scoreFor(ref);
  const once = ref.kind === 'victory';
  const { notes, loopStart } = compose(plan, once ? 1 : 6);
  const loop = once ? null : notes.filter((n) => n.t >= loopStart).map((n) => ({ ...n, t: n.t - loopStart }));
  job = { id, sr, hall: new Hall(notes, sr, { rt60: plan.rt60 }), loop, rt60: plan.rt60 };
}

function more(frames: number): void {
  const j = job;
  if (!j) return;
  if (j.hall.done) {
    if (!j.loop) {
      postMessage({ type: 'end', id: j.id });
      job = null;
      return;
    }
    j.hall = new Hall(j.loop, j.sr, { rt60: j.rt60 });
  }
  const [l, r] = j.hall.render(frames);
  (postMessage as (m: unknown, t: Transferable[]) => void)({ type: 'chunk', id: j.id, l, r }, [l.buffer, r.buffer]);
}

onmessage = (e: MessageEvent<In>) => {
  const m = e.data;
  try {
    if (m.type === 'start') start(m.id, m.ref, m.sr);
    else if (m.type === 'more' && job && job.id === m.id) more(m.frames);
    else if (m.type === 'stop' && job && job.id === m.id) job = null;
  } catch (err) {
    postMessage({ type: 'error', id: m.id, message: String(err) });
  }
};
