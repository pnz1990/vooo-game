// reads: nothing, it only writes
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { compose } from '../../src/audio/compose/composer';
import { SCORES, bossScore } from '../../src/audio/compose/scores';
import { renderPiece, wav } from '../../src/audio/orchestra/hall';
const OUT = process.env.DEMO_OUT ?? '/tmp';
test.skipIf(!process.env.DEMO_OUT)('render demos', () => {
  for (const id of (process.env.IDS ?? 'level1').split(',')) {
    const t0 = Date.now();
    const p = id.startsWith('boss') ? bossScore(Number(id.slice(4))) : SCORES[id];
    const { notes, length } = compose(p, 1);
    const t1 = Date.now();
    const [L, R] = renderPiece(notes, 44100, { rt60: p.rt60 });
    let peak = 0, sum = 0;
    for (let i = 0; i < L.length; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); sum += L[i] * L[i]; }
    writeFileSync(`${OUT}/${id}.wav`, wav(L, R, 44100));
    console.log(`${id}: ${notes.length} notes, ${length.toFixed(1)} s, compose ${t1 - t0} ms, render ${Date.now() - t1} ms, peak ${peak.toFixed(2)} rms ${Math.sqrt(sum / L.length).toFixed(3)}`);
  }
}, 900_000);
