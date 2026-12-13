// The solver's search spread over worker threads. Each worker keeps its share of the beam's worlds
// and expands them; only what the search needs to choose (scores, keys, a little position info)
// comes back. The chosen beam is then evened out across workers, moving a few worlds as bytes.
// Children come back in beam order then macro order, so the search makes exactly the choices it
// makes on one thread: a solve is the same tape on 1 thread or 8, just sooner.
import { Worker } from 'node:worker_threads';
import type { LevelDef } from '../../src/sim/types';
import type { Backend, Child, SNode, SolveOptions } from './solver';

export interface Ref {
  w: number;
  id: number;
}

type Deaths = Map<string, { cause: string; x: number; n: number }>;

class Thread {
  private seq = 0;
  private pending = new Map<number, { ok: (v: any) => void; fail: (e: Error) => void }>();
  constructor(readonly worker: Worker) {
    worker.on('message', (m: { seq: number; result?: unknown; error?: string }) => {
      const p = this.pending.get(m.seq);
      if (!p) return;
      this.pending.delete(m.seq);
      if (m.error) p.fail(new Error(m.error));
      else p.ok(m.result);
    });
    worker.on('error', (e: Error) => {
      for (const p of this.pending.values()) p.fail(e);
      this.pending.clear();
    });
  }
  call<T>(op: string, args: unknown = null): Promise<T> {
    const seq = ++this.seq;
    return new Promise<T>((ok, fail) => {
      this.pending.set(seq, { ok, fail });
      this.worker.postMessage({ seq, op, args });
    });
  }
}

export async function workerBackend(level: LevelDef, opts: SolveOptions, n: number): Promise<Backend<Ref>> {
  const here = new URL('.', import.meta.url);
  const threads: Thread[] = [];
  for (let i = 0; i < n; i++) {
    const worker = new Worker(new URL('solver-worker.mjs', here), {
      workerData: { level, opts: { macroFrames: opts.macroFrames, bucketWidth: opts.bucketWidth, stopAtX: opts.stopAtX } },
      execArgv: ['--experimental-transform-types', '--disable-warning=ExperimentalWarning'],
    });
    threads.push(new Thread(worker));
  }
  await Promise.all(threads.map((t) => t.call('ready')));

  /** group items by the worker holding them, remembering their position */
  function byWorker<T extends { ref: Ref }>(items: T[]): { i: number; item: T }[][] {
    const groups: { i: number; item: T }[][] = threads.map(() => []);
    items.forEach((item, i) => groups[item.ref.w].push({ i, item }));
    return groups;
  }

  return {
    async root(prefix) {
      const r = await threads[0].call<{ id: number; info: any }>('root', [...prefix]);
      return { ref: { w: 0, id: r.id }, info: r.info };
    },

    async expand(beam) {
      const groups = byWorker(beam);
      const results = await Promise.all(
        groups.map((g, w) =>
          g.length
            ? threads[w].call<{ children: (Omit<Child<number>, 'ref'> & { id: number; parent: number })[]; found: { parent: number; tail: number[] } | null }>(
                'expand',
                g.map(({ i, item }) => ({ parent: i, id: item.ref.id, ri: item.ri })),
              )
            : Promise.resolve({ children: [], found: null }),
        ),
      );
      let found: { parent: number; tail: number[] } | null = null;
      for (const r of results) if (r.found && (!found || r.found.parent < found.parent)) found = r.found;
      if (found) return { children: [], found };
      const children: (Child<Ref> & { parent: number })[] = [];
      results.forEach((r, w) => {
        for (const c of r.children) children.push({ ...c, ref: { w, id: c.id } });
      });
      // each worker's children are in its nodes' beam order, then macro order: a stable sort by
      // parent puts them all in the order one thread would have made them
      children.sort((a, b) => a.parent - b.parent);
      return { children, found: null };
    },

    async keep(beam: SNode<Ref>[]) {
      const groups = byWorker(beam);
      await Promise.all(groups.map((g, w) => threads[w].call('keep', g.map(({ item }) => item.ref.id))));
      // even the load out: move worlds from busy workers to idle ones
      const target = Math.ceil(beam.length / threads.length);
      const spare: number[] = [];
      groups.forEach((g, w) => {
        for (let k = g.length; k < target; k++) spare.push(w);
      });
      const moves: { from: number; to: number; node: SNode<Ref> }[] = [];
      groups.forEach((g, w) => {
        for (let k = target; k < g.length && spare.length; k++) moves.push({ from: w, to: spare.pop()!, node: g[k].item });
      });
      if (!moves.length) return;
      const out = threads.map(() => [] as typeof moves);
      for (const m of moves) out[m.from].push(m);
      const states = await Promise.all(out.map((ms, w) => (ms.length ? threads[w].call<Uint8Array[]>('export', ms.map((m) => m.node.ref.id)) : Promise.resolve([]))));
      const into = threads.map(() => [] as { m: (typeof moves)[0]; bytes: Uint8Array }[]);
      out.forEach((ms, w) => ms.forEach((m, k) => into[m.to].push({ m, bytes: states[w][k] })));
      await Promise.all(
        into.map(async (list, w) => {
          if (!list.length) return;
          const ids = await threads[w].call<number[]>('import', list.map((l) => l.bytes));
          list.forEach((l, k) => (l.m.node.ref = { w, id: ids[k] }));
        }),
      );
    },

    async copy(nodes) {
      const groups = byWorker(nodes);
      const refs: Ref[] = new Array(nodes.length);
      await Promise.all(
        groups.map(async (g, w) => {
          if (!g.length) return;
          const ids = await threads[w].call<number[]>('copy', g.map(({ item }) => item.ref.id));
          g.forEach(({ i }, k) => (refs[i] = { w, id: ids[k] }));
        }),
      );
      return refs;
    },

    async release(refs) {
      const groups: number[][] = threads.map(() => []);
      for (const r of refs) groups[r.w].push(r.id);
      await Promise.all(groups.map((ids, w) => (ids.length ? threads[w].call('release', ids) : null)));
    },

    async stats() {
      const all = await Promise.all(threads.map((t) => t.call<{ expansions: number; deaths: [string, { cause: string; x: number; n: number }][]; glitches: string[] }>('stats')));
      const deaths: Deaths = new Map();
      let expansions = 0;
      const glitches: string[] = [];
      for (const st of all) {
        expansions += st.expansions;
        glitches.push(...st.glitches);
        for (const [k, d] of st.deaths) {
          const prev = deaths.get(k);
          if (prev) prev.n += d.n;
          else deaths.set(k, { ...d });
        }
      }
      return { expansions, deaths, glitches };
    },

    async close() {
      await Promise.all(threads.map((t) => t.worker.terminate()));
    },
  };
}
