// A solver worker thread: holds worlds by id and expands them with the same search code the
// single-threaded solver runs. Plain Node runs the game's TypeScript (types stripped, imports
// resolved by ts-hooks.mjs).
import { parentPort, workerData } from 'node:worker_threads';
import { register } from 'node:module';
import { serialize, deserialize } from 'node:v8';

register('./ts-hooks.mjs', import.meta.url);
const { makeSearch, forkWorld, INPUTS } = await import('./solver.ts');
const { World } = await import('../../src/sim/world.ts');

const level = workerData.level;
const search = makeSearch(level, workerData.opts);
const base = new World(level);
const worlds = new Map();
let next = 1;
let transient = new Set();
const put = (w) => {
  const id = next++;
  worlds.set(id, w);
  return id;
};

const ops = {
  ready: () => true,
  root(prefix) {
    const w = new World(level);
    for (const m of prefix) w.step(INPUTS[m & 31]);
    return { id: put(w), info: search.infoOf(w) };
  },
  expand(nodes) {
    const children = [];
    transient = new Set();
    for (const n of nodes) {
      const w = worlds.get(n.id);
      worlds.delete(n.id);
      const r = search.expand(w, n.ri, true);
      if (r.found) return { children: [], found: { parent: n.parent, tail: r.found } };
      for (const c of r.children) {
        const id = put(c.ref);
        transient.add(id);
        children.push({ id, parent: n.parent, ri: c.ri, masks: c.masks, score: c.score, bucket: c.bucket, key: c.key, info: c.info });
      }
    }
    return { children, found: null };
  },
  keep(ids) {
    const keep = new Set(ids);
    for (const id of transient) if (!keep.has(id)) worlds.delete(id);
    transient = new Set();
    return true;
  },
  copy: (ids) => ids.map((id) => put(forkWorld(worlds.get(id)))),
  export(ids) {
    return ids.map((id) => {
      // (v8 serialization: exactly a structured clone, Infinity and all, and cheap to pass on)
      const bytes = serialize(worlds.get(id).s);
      worlds.delete(id);
      return bytes;
    });
  },
  import: (list) => list.map((bytes) => put(new World(level, {}, { grid: base.grid, state: deserialize(bytes) }))),
  release(ids) {
    for (const id of ids) worlds.delete(id);
    return true;
  },
  stats: () => ({ expansions: search.expansions(), deaths: [...search.deaths], glitches: search.glitches }),
};

parentPort.on('message', ({ seq, op, args }) => {
  try {
    parentPort.postMessage({ seq, result: ops[op](args) });
  } catch (e) {
    parentPort.postMessage({ seq, error: String(e?.stack ?? e) });
  }
});
