import { test } from 'vitest';
import { buildThemes, harmonise, Key } from '../../src/audio/compose/composer';
import { SONGS } from '../../src/audio/compose/songs';
const N = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const nm = (m: number) => N[m % 12] + (Math.floor(m / 12) - 1);
test.skipIf(!process.env.N)('print', () => {
  for (const s of SONGS.slice(0, (Number(process.env.N) || 3))) {
    const key = new Key(60 + s.tonic, s.mode);
    const th = buildThemes(s.notes, key, s.meter, 1000 + s.level * 37);
    const bars = (th.unit / s.meter) * 4;
    for (const [lab, mel] of [['A', th.a], ['B', th.b]] as const) {
      const cad: Record<number, number> = { [bars / 2 - 1]: 4, [bars - 1]: lab === 'A' ? 0 : 4 };
      const ch = harmonise(mel, key, s.meter, bars, cad, 5);
      const RN = ['I','ii','iii','IV','V','vi','vii'];
      const lines: string[] = [];
      for (let b = 0; b < bars; b++) {
        const ns = mel.filter((n) => n.t >= b * s.meter && n.t < (b + 1) * s.meter).map((n) => nm(key.midi(n.d)) + (n.b !== 1 ? ':' + n.b : '')).join(' ');
        lines.push(`${RN[ch[b].root]}${ch[b].tag ? '(maj)' : ''} [${ns}]`);
      }
      console.log(`${s.name} ${lab}: ${lines.join(' | ')}`);
    }
  }
});
