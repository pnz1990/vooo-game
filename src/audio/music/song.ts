import type { PresetName } from '../core/voices';
import { degree, isNote, noteToMidi, parseChord, voice, type Chord } from './theory';

/** Internal grid: 48 ticks per 4/4 bar (12 per beat) so 8ths, 16ths and triplets all land on ticks. */
export const TPB = 48;

export interface InstDef {
  p: PresetName;
  /** Channel level. */
  lv: number;
  pan?: number;
  /** Reverb send. */
  rev?: number;
  /** Echo send (needs song.echo). */
  echo?: number;
  /** New notes fade out the previous ones on this channel. */
  choke?: boolean;
  /** Multi-note events are strummed (down on beats, up on offbeats). */
  strum?: boolean;
  /** Timing humanize in ms. */
  hum?: number;
}

/**
 * A part inside a section. Exactly one of n / pat / hits / pad.
 * - n:    explicit notes, one token per grid slot ("C5", "-" hold, "." rest)
 * - pat:  chord-relative degrees (see theory.degree) or "c" for the whole chord; repeats
 * - hits: drum hits "x" (accent) "o" (normal) "g" (ghost) "."; repeats
 * - pad:  hold each chord, voiced with `pad` notes
 */
export interface Part {
  i: string;
  n?: string;
  pat?: string;
  hits?: string;
  pad?: number;
  /** Tokens per bar (default 8 for n/pat, 16 for hits). */
  res?: number;
  /** Lowest root for pat (root lands in [lo, lo+12)). */
  lo?: number;
  /** Voicing center for chords. */
  ctr?: number;
  /** Notes per chord for "c" tokens (default 3). */
  vc?: number;
  v?: number;
  /** Duration multiplier. */
  gate?: number;
  /** Fixed note for hits (pitched percussion). */
  m?: number;
  /** Transpose explicit notes. */
  tr?: number;
}

export interface Section {
  bars: number;
  /** Bars separated by "|"; several chords in one bar split it evenly. */
  chords: string;
  parts: Part[];
}

export interface SongDef {
  bpm: number;
  /** 16th-note swing 0..0.5 (fraction of a 16th the offbeat is delayed). */
  swing?: number;
  /** Track trim. */
  gain: number;
  echo?: { beats: number; fb: number; lp?: number };
  inst: Record<string, InstDef>;
  sec: Record<string, Section>;
  order: string[];
}

export interface Ev {
  tick: number;
  inst: number;
  midis: number[];
  /** Duration in ticks. */
  dur: number;
  vel: number;
}

export interface Compiled {
  bpm: number;
  swing: number;
  gain: number;
  echo?: SongDef['echo'];
  instNames: string[];
  insts: InstDef[];
  ticks: number;
  bars: number;
  byTick: (Ev[] | undefined)[];
  /** Every (instrument, midi) pair that will be played, for buffer pre-warming. */
  notes: Map<PresetName, Set<number>>;
}

const tokens = (s: string): string[] => s.split(/\s+/).filter((t) => t && t !== '|');

/** Metric accent so grooves breathe. */
function accent(tick: number): number {
  if (tick % TPB === 0) return 1;
  if (tick % 12 === 0) return 0.93;
  if (tick % 6 === 0) return 0.86;
  return 0.8;
}

const HIT_VEL: Record<string, number> = { x: 1, o: 0.72, g: 0.4 };

export function compile(def: SongDef, name = 'song'): Compiled {
  const instNames = Object.keys(def.inst);
  const insts = instNames.map((k) => def.inst[k]);
  const byTick: (Ev[] | undefined)[] = [];
  const notes = new Map<PresetName, Set<number>>();
  const lastVoicing = new Map<string, number[]>();
  let offset = 0;
  let totalBars = 0;

  const push = (ev: Ev) => {
    (byTick[ev.tick] ??= []).push(ev);
    const p = insts[ev.inst].p;
    let set = notes.get(p);
    if (!set) notes.set(p, (set = new Set()));
    for (const m of ev.midis) set.add(m);
  };

  for (const secName of def.order) {
    const sec = def.sec[secName];
    if (!sec) throw new Error(`${name}: unknown section ${secName}`);
    const where = `${name}/${secName}`;
    const barChords = sec.chords.split('|').map((b) => b.trim().split(/\s+/).filter(Boolean).map(parseChord));
    if (barChords.length !== sec.bars) throw new Error(`${where}: ${barChords.length} chord bars, expected ${sec.bars}`);
    const span = sec.bars * TPB;
    const chordAt = (tick: number): Chord => {
      const bar = Math.floor(tick / TPB);
      const cs = barChords[bar];
      return cs[Math.min(cs.length - 1, Math.floor(((tick % TPB) / TPB) * cs.length))];
    };

    for (const part of sec.parts) {
      const instIdx = instNames.indexOf(part.i);
      if (instIdx < 0) throw new Error(`${where}: unknown instrument ${part.i}`);
      const vel = part.v ?? 0.8;
      const gate = part.gate ?? 1;

      if (part.pad) {
        barChords.forEach((cs, bar) => {
          cs.forEach((c, k) => {
            const len = TPB / cs.length;
            const tick = bar * TPB + k * len;
            const prev = lastVoicing.get(part.i);
            const v = voice(c, part.pad!, part.ctr ?? 60, prev);
            lastVoicing.set(part.i, v);
            push({ tick: offset + tick, inst: instIdx, midis: v, dur: len * gate, vel: vel * (k === 0 ? 1 : 0.9) });
          });
        });
        continue;
      }

      const src = part.n ?? part.pat ?? part.hits;
      if (src === undefined) throw new Error(`${where}: part ${part.i} has no content`);
      const res = part.res ?? (part.hits !== undefined ? 16 : 8);
      if (TPB % res !== 0) throw new Error(`${where}: res ${res} does not divide ${TPB}`);
      const step = TPB / res;
      const toks = tokens(src);
      const slots = sec.bars * res;
      if (part.n !== undefined && toks.length !== slots) {
        throw new Error(`${where}: ${part.i} has ${toks.length} tokens, expected ${slots}`);
      }
      if (toks.length === 0 || slots % toks.length !== 0) {
        throw new Error(`${where}: ${part.i} pattern length ${toks.length} does not divide ${slots}`);
      }
      let last: Ev | null = null;
      for (let k = 0; k < slots; k++) {
        const tok = toks[k % toks.length];
        const tick = k * step;
        if (tok === '-') {
          if (last) last.dur += step * gate;
          continue;
        }
        last = null;
        if (tok === '.') continue;
        let midis: number[] | null = null;
        let v = vel * accent(tick);
        if (part.hits !== undefined) {
          const hv = HIT_VEL[tok];
          if (hv === undefined) throw new Error(`${where}: bad hit "${tok}"`);
          midis = [part.m ?? 0];
          v = vel * hv;
        } else if (part.n !== undefined) {
          if (!isNote(tok)) throw new Error(`${where}: bad note "${tok}"`);
          midis = [noteToMidi(tok) + (part.tr ?? 0)];
        } else {
          const c = chordAt(tick);
          if (tok === 'c') {
            const prev = lastVoicing.get(part.i);
            midis = voice(c, part.vc ?? 3, part.ctr ?? 60, prev);
            lastVoicing.set(part.i, midis);
          } else {
            const m = degree(c, tok, part.lo ?? 48);
            if (m === null) throw new Error(`${where}: bad degree "${tok}"`);
            midis = [m];
          }
        }
        last = { tick: offset + tick, inst: instIdx, midis, dur: step * gate, vel: v };
        push(last);
      }
    }
    offset += span;
    totalBars += sec.bars;
  }

  return {
    bpm: def.bpm,
    swing: def.swing ?? 0,
    gain: def.gain,
    echo: def.echo,
    instNames,
    insts,
    ticks: offset,
    bars: totalBars,
    byTick,
    notes,
  };
}
