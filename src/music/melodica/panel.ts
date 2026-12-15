// The melodica, on screen: a 32-key keyboard (F3 to C6, like a real melodica), the song being
// learned as a row of coloured notes, and the five ways of learning it. Keys are played with the
// computer keyboard (A S D F G H J K L ; for C to E, W E T Y U O P for the black keys), with the
// arrows and Space (or a gamepad's d-pad and A), by touch, or with a real melodica through the
// microphone, which is always optional.
import type { AudioEngine } from '../../audio/audio';
import { MELODICA_HI, MELODICA_LO, SONGS, letter, type MelodicaSong } from '../../audio/compose/songs';
import { Lesson, MODE_BIT, praise, type LessonMode } from './lesson';
import type { MicState } from './mic';

export type PanelRequest = { kind: 'free' } | { kind: 'tablet'; song: MelodicaSong } | { kind: 'gate'; song: MelodicaSong } | { kind: 'book' };

export interface PanelHost {
  audio: AudioEngine;
  /** learned songs: level -> mode bits */
  songs: Record<number, number>;
  /** mic calibration kept between visits */
  mic: { gate: number; tuning: number } | null;
  persist(): void;
}

/** Computer keys for the notes a child's songs use (C4..E5) and the black keys between them. */
const KEYMAP: Record<string, number> = {
  KeyA: 60, KeyS: 62, KeyD: 64, KeyF: 65, KeyG: 67, KeyH: 69, KeyJ: 71, KeyK: 72, KeyL: 74, Semicolon: 76,
  KeyW: 61, KeyE: 63, KeyT: 66, KeyY: 68, KeyU: 70, KeyO: 73, KeyP: 75,
};
const KEYLABEL: Record<number, string> = Object.fromEntries(Object.entries(KEYMAP).map(([k, m]) => [m, k === 'Semicolon' ? ';' : k.slice(3)]));

/** One colour per note letter (the same on the keys and in the song strip). */
const COLOUR: Record<string, string> = { C: '#ff5a5a', D: '#ff9a3c', E: '#ffd23f', F: '#5fcf5a', G: '#3cc8c0', A: '#4a8dff', B: '#a07cff' };
const isWhite = (m: number) => [0, 2, 4, 5, 7, 9, 11].includes(((m % 12) + 12) % 12);
const colourOf = (m: number) => COLOUR[letter(m)[0]] ?? '#ccc';

const MODE_LABEL: Record<Exclude<LessonMode, 'gate'>, string> = { listen: 'Listen', guided: 'Step by step', follow: 'Play along', solo: 'On my own' };
const MODE_HELP: Record<LessonMode, string> = {
  listen: 'Listen to the song. Watch the keys light up!',
  guided: 'Play the glowing key. Take your time.',
  follow: 'Play each note as it reaches the line.',
  solo: 'Play the whole song from memory.',
  gate: 'The gate is carved with this song. Play it!',
};

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export class MelodicaPanel {
  readonly root: HTMLDivElement;
  open = false;
  private req: PanelRequest = { kind: 'free' };
  private song: MelodicaSong | null = null;
  private mode: LessonMode = 'listen';
  private lesson: Lesson | null = null;
  private keys = new Map<number, HTMLElement>();
  private voices = new Map<number, number>();
  private held = new Map<string, number>();
  private cursor = 60;
  private t = 0;
  private followT = -1;
  private demoTimers: ReturnType<typeof setTimeout>[] = [];
  private resolve: ((r: { opened: boolean }) => void) | null = null;
  private opened = false;
  private closing = -1;
  private padPrev: boolean[] = [];
  private micMod: typeof import('./mic') | null = null;
  private mic: import('./mic').MelodicaMic | null = null;
  private els: Record<string, HTMLElement> = {};
  private bubbles: HTMLElement[] = [];
  private laneNotes: HTMLElement[] = [];
  private streak = 0;

  constructor(private readonly host: PanelHost, parent: HTMLElement = document.body) {
    this.root = h('div', 'melo');
    this.root.dataset.screen = 'melodica';
    this.root.hidden = true;
    const card = h('div', 'melo-card');
    const head = h('div', 'melo-head');
    this.els.title = h('div', 'melo-title');
    this.els.verse = h('div', 'melo-verse');
    const close = h('button', 'melo-x', '✕');
    close.title = 'Close (Esc)';
    close.addEventListener('click', () => this.close());
    head.append(this.els.title, this.els.verse, close);
    this.els.modes = h('div', 'melo-modes');
    this.els.book = h('div', 'melo-book');
    this.els.strip = h('div', 'melo-strip');
    this.els.lane = h('div', 'melo-lane');
    this.els.line = h('div', 'melo-line');
    this.els.lane.append(this.els.line);
    this.els.msg = h('div', 'melo-msg');
    this.els.keys = h('div', 'melo-keys');
    const foot = h('div', 'melo-foot');
    this.els.mic = h('button', 'melo-mic', '🎤 Use my real melodica');
    this.els.mic.addEventListener('click', () => void this.toggleMic());
    this.els.micState = h('span', 'melo-mic-state');
    this.els.help = h('span', 'melo-help', 'Keys A S D F G H J K L ; · or ← → and Space · Esc to close');
    foot.append(this.els.mic, this.els.micState, this.els.help);
    card.append(head, this.els.modes, this.els.book, this.els.strip, this.els.lane, this.els.msg, this.els.keys, foot);
    this.root.append(card);
    parent.append(this.root);
    this.buildKeys();
    window.addEventListener('keydown', (e) => this.onKey(e, true), true);
    window.addEventListener('keyup', (e) => this.onKey(e, false), true);
  }

  // ------------------------------------------------------------------ opening and closing

  /** Open the melodica. Resolves when it closes (opened: a song gate heard its song). */
  show(req: PanelRequest): Promise<{ opened: boolean }> {
    this.req = req;
    this.open = true;
    this.opened = false;
    this.closing = -1;
    this.root.hidden = false;
    this.root.classList.toggle('is-gate', req.kind === 'gate');
    this.host.audio.duckMusic(0.3, 0.3);
    if (req.kind === 'book') this.showBook();
    else if (req.kind === 'free') this.setSong(null);
    else this.setSong(req.song, req.kind === 'gate' ? 'gate' : this.firstMode(req.song));
    if (req.kind === 'tablet') this.say(`You found a song tablet: “${req.song.verse}”`);
    return new Promise((r) => (this.resolve = r));
  }

  close(): void {
    if (!this.open) return;
    this.stopDemo();
    for (const id of this.voices.values()) this.host.audio.melodicaOff(id);
    this.voices.clear();
    this.held.clear();
    this.mic?.stop();
    this.open = false;
    this.root.hidden = true;
    this.host.audio.duckMusic(1, 0.4);
    const r = this.resolve;
    this.resolve = null;
    r?.({ opened: this.opened });
  }

  /** the mode to start a song in: listen first, then the next one not yet done */
  private firstMode(s: MelodicaSong): LessonMode {
    const bits = this.host.songs[s.level] ?? 0;
    for (const m of ['listen', 'guided', 'follow', 'solo'] as const) if (!(bits & MODE_BIT[m])) return m;
    return 'solo';
  }

  // ------------------------------------------------------------------ the song book

  private showBook(): void {
    this.song = null;
    this.lesson = null;
    this.els.title.textContent = 'Song Book';
    this.els.verse.textContent = 'The songs you have learned. Pick one to practise.';
    this.els.modes.innerHTML = '';
    this.els.strip.innerHTML = '';
    this.els.lane.hidden = true;
    this.els.book.hidden = false;
    this.els.book.innerHTML = '';
    const known = SONGS.filter((s) => (this.host.songs[s.level] ?? 0) > 0);
    if (!known.length) this.els.book.append(h('div', 'melo-empty', 'No songs yet. Find the song tablets in each world!'));
    for (const s of SONGS) {
      const bits = this.host.songs[s.level] ?? 0;
      const b = h('button', 'melo-song' + (bits ? '' : ' locked'));
      b.disabled = !bits;
      const stars = ['listen', 'guided', 'follow', 'solo'].map((m) => (bits & MODE_BIT[m as LessonMode] ? '★' : '☆')).join('');
      b.append(h('span', 'ms-world', `World ${s.level}`), h('span', 'ms-name', bits ? s.name : '???'), h('span', 'ms-stars', bits ? stars : ''));
      if (bits) b.addEventListener('click', () => this.setSong(s, this.firstMode(s)));
      this.els.book.append(b);
    }
    this.say('');
    this.paintKeys();
  }

  // ------------------------------------------------------------------ a song and its modes

  private setSong(s: MelodicaSong | null, mode: LessonMode = 'listen'): void {
    this.stopDemo();
    this.song = s;
    this.els.book.hidden = true;
    this.els.modes.innerHTML = '';
    if (!s) {
      this.lesson = null;
      this.els.title.textContent = 'Melodica';
      this.els.verse.textContent = 'Play anything you like!';
      this.els.strip.innerHTML = '';
      this.els.lane.hidden = true;
      if (this.req.kind === 'free' && Object.keys(this.host.songs).length) {
        const book = h('button', 'melo-mode', '📖 Song Book');
        book.addEventListener('click', () => this.showBook());
        this.els.modes.append(book);
      }
      this.say('');
      this.paintKeys();
      return;
    }
    this.els.title.textContent = s.name;
    this.els.verse.textContent = s.purpose;
    const modes: LessonMode[] = this.req.kind === 'gate' ? ['gate'] : ['listen', 'guided', 'follow', 'solo'];
    for (const m of modes) {
      const bits = this.host.songs[s.level] ?? 0;
      const label = m === 'gate' ? 'Play the song' : MODE_LABEL[m];
      const b = h('button', 'melo-mode' + (m === mode ? ' on' : '') + (bits & MODE_BIT[m] ? ' done' : ''), label);
      b.dataset.mode = m;
      b.addEventListener('click', () => this.startMode(m));
      this.els.modes.append(b);
    }
    if (this.req.kind === 'gate') {
      const listen = h('button', 'melo-mode ghost', 'Hear it');
      listen.addEventListener('click', () => this.demo(false));
      const show = h('button', 'melo-mode ghost', 'Show me');
      show.dataset.role = 'showme';
      show.hidden = true;
      show.addEventListener('click', () => this.startMode('guided'));
      this.els.modes.append(listen, show);
    }
    if (this.req.kind === 'book') {
      const back = h('button', 'melo-mode ghost', '← Songs');
      back.addEventListener('click', () => this.showBook());
      this.els.modes.prepend(back);
    }
    this.startMode(mode);
  }

  private startMode(m: LessonMode): void {
    if (!this.song) return;
    this.stopDemo();
    this.mode = m;
    this.lesson = new Lesson(this.song, m);
    this.streak = 0;
    this.followT = -1;
    this.els.modes.querySelectorAll<HTMLElement>('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m || (m === 'guided' && this.req.kind === 'gate' && b.dataset.mode === 'gate')));
    this.els.lane.hidden = m !== 'follow';
    this.buildStrip();
    this.say(MODE_HELP[m]);
    if (m === 'listen') this.demo(true);
    if (m === 'follow') this.countIn();
    this.paintKeys();
  }

  private buildStrip(): void {
    const s = this.song!;
    this.els.strip.innerHTML = '';
    this.bubbles = s.notes.map((n) => {
      const b = h('span', 'melo-note');
      b.style.setProperty('--c', colourOf(n.m));
      b.style.setProperty('--w', String(Math.max(1, Math.min(3, n.b * (s.meter === 6 ? 0.5 : 1)))));
      b.textContent = letter(n.m);
      this.els.strip.append(b);
      return b;
    });
    this.paintStrip();
    // the play-along lane: one note per bubble, travelling toward the line
    for (const e of this.laneNotes) e.remove();
    this.laneNotes = [];
    if (this.mode === 'follow')
      this.laneNotes = s.notes.map((n) => {
        const e = h('span', 'melo-fall', letter(n.m));
        e.style.setProperty('--c', colourOf(n.m));
        this.els.lane.append(e);
        return e;
      });
  }

  private paintStrip(): void {
    const l = this.lesson;
    const hidden = this.mode === 'solo' || this.mode === 'gate';
    this.bubbles.forEach((b, i) => {
      const passed = l ? i < l.pos : false;
      b.classList.toggle('done', passed);
      b.classList.toggle('now', !!l && i === l.pos && (this.mode === 'guided' || this.mode === 'listen'));
      b.classList.toggle('hidden', hidden && !passed);
      if (hidden) b.textContent = passed ? letter(this.song!.notes[i].m) : '?';
      else b.textContent = letter(this.song!.notes[i].m);
    });
  }

  // ------------------------------------------------------------------ the keyboard

  private buildKeys(): void {
    const whites: number[] = [];
    for (let m = MELODICA_LO; m <= MELODICA_HI; m++) if (isWhite(m)) whites.push(m);
    const ww = 100 / whites.length;
    for (let m = MELODICA_LO; m <= MELODICA_HI; m++) {
      const white = isWhite(m);
      const k = h('div', white ? 'mk white' : 'mk black');
      k.dataset.midi = String(m);
      const wi = whites.indexOf(white ? m : m - 1);
      k.style.left = white ? `${wi * ww}%` : `${(wi + 1) * ww - ww * 0.3}%`;
      k.style.width = white ? `${ww}%` : `${ww * 0.6}%`;
      if (white && m >= 60 && m <= 76) {
        const dot = h('span', 'mk-name', letter(m));
        dot.style.setProperty('--c', colourOf(m));
        k.append(dot);
      }
      if (KEYLABEL[m]) k.append(h('span', 'mk-key', KEYLABEL[m]));
      k.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try {
          k.setPointerCapture(e.pointerId);
        } catch {
          /* synthetic */
        }
        this.held.set(`p${e.pointerId}`, m);
        this.noteOn(m, 'touch');
      });
      const up = (e: PointerEvent) => {
        if (this.held.get(`p${e.pointerId}`) !== m) return;
        this.held.delete(`p${e.pointerId}`);
        this.noteOff(m);
      };
      k.addEventListener('pointerup', up);
      k.addEventListener('pointercancel', up);
      this.els.keys.append(k);
      this.keys.set(m, k);
    }
  }

  private paintKeys(): void {
    const want = this.mode === 'guided' && this.lesson && !this.lesson.done ? this.lesson.next : null;
    for (const [m, k] of this.keys) {
      k.classList.toggle('glow', want !== null && m === want);
      k.classList.toggle('cursor', m === this.cursor);
      if (want !== null && m === want) k.style.setProperty('--c', colourOf(m));
    }
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    if (!this.open) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // the melodica has the keyboard while it is open: nothing reaches the game behind it
    e.stopImmediatePropagation();
    e.preventDefault();
    const code = e.code;
    if (down && e.repeat) return;
    if (down && (code === 'Escape' || code === 'Backspace')) {
      this.close();
      return;
    }
    if (code in KEYMAP) {
      const m = KEYMAP[code];
      if (down) {
        this.held.set(code, m);
        this.noteOn(m, 'keys');
      } else if (this.held.get(code) === m) {
        this.held.delete(code);
        this.noteOff(m);
      }
      return;
    }
    if (code === 'Space' || code === 'Enter' || code === 'KeyZ' || code === 'KeyK' || code === 'ArrowUp') {
      if (down) {
        this.held.set(code, this.cursor);
        this.noteOn(this.cursor, 'keys');
      } else {
        const m = this.held.get(code);
        this.held.delete(code);
        if (m !== undefined) this.noteOff(m);
      }
      return;
    }
    if (down && (code === 'ArrowLeft' || code === 'ArrowRight')) this.moveCursor(code === 'ArrowLeft' ? -1 : 1);
    if (down && /^Digit[1-4]$/.test(code) && this.song && this.req.kind !== 'gate') this.startMode((['listen', 'guided', 'follow', 'solo'] as const)[Number(code.slice(5)) - 1]);
  }

  private moveCursor(dir: number): void {
    let m = this.cursor;
    do m += dir;
    while (m >= MELODICA_LO && m <= MELODICA_HI && !isWhite(m));
    if (m >= MELODICA_LO && m <= MELODICA_HI) this.cursor = m;
    this.paintKeys();
  }

  // ------------------------------------------------------------------ playing

  private noteOn(m: number, from: 'keys' | 'touch' | 'mic' | 'pad'): void {
    if (this.closing >= 0) return;
    if (from !== 'mic') {
      const old = this.voices.get(m);
      if (old !== undefined) this.host.audio.melodicaOff(old);
      this.voices.set(m, this.host.audio.melodicaOn(m, 0.8));
    }
    this.keys.get(m)?.classList.add('down');
    this.heard(m);
  }

  private noteOff(m: number): void {
    const id = this.voices.get(m);
    if (id !== undefined) this.host.audio.melodicaOff(id);
    this.voices.delete(m);
    this.keys.get(m)?.classList.remove('down');
  }

  /** a note was played: what it means for the lesson */
  private heard(m: number): void {
    const l = this.lesson;
    if (!l || l.done || this.mode === 'listen') return;
    if (this.mode === 'follow') {
      if (this.followT < 0) return;
      const v = l.playAt(m, this.followT);
      if (v === 'perfect' || v === 'good') this.say(praise(v, ++this.streak));
      return;
    }
    const v = l.play(m);
    if (v === 'right') this.say(praise('right', ++this.streak));
    else if (v === 'wrong') this.say(praise('wrong', this.streak++));
    else if (v === 'restart') {
      this.streak = 0;
      this.say(praise('restart', l.slips));
      if (this.mode === 'gate' && l.slips >= 2) {
        const show = this.els.modes.querySelector<HTMLElement>('[data-role=showme]');
        if (show && show.hidden) {
          show.hidden = false;
          this.say('Tricky one! Press “Show me” and the keys will light the way.');
        }
      }
    } else if (v === 'done') this.finish();
    this.paintStrip();
    this.paintKeys();
  }

  private finish(): void {
    const s = this.song!;
    const l = this.lesson!;
    const gate = this.req.kind === 'gate';
    if (this.mode === 'follow' && !l.passed) {
      this.say(`You caught ${Math.round(l.score * 100)}% of the notes. Let's try again!`);
      setTimeout(() => this.open && this.mode === 'follow' && this.startMode('follow'), 1800);
      return;
    }
    const bits = (this.host.songs[s.level] ?? 0) | MODE_BIT[this.mode] | (gate ? MODE_BIT.gate : 0);
    this.host.songs[s.level] = bits;
    this.host.persist();
    this.root.classList.add('cheer');
    setTimeout(() => this.root.classList.remove('cheer'), 1400);
    this.host.audio.play('itemGet');
    this.els.modes.querySelector(`[data-mode=${this.mode}]`)?.classList.add('done');
    if (gate) {
      this.opened = true;
      this.say(`${praise('done', s.level)} The gate is opening…`);
      this.closing = 1.6;
      return;
    }
    const next = { listen: 'Step by step', guided: 'Play along', follow: 'On my own', solo: '' }[this.mode as 'listen'];
    this.say(next ? `${praise('done', s.level)} Next, try “${next}”.` : `${praise('done', s.level)} You know the ${s.name} by heart!`);
  }

  // ------------------------------------------------------------------ demonstration and play-along

  /** Play the song on the melodica, lighting each key (and strip note) as it sounds. */
  private demo(asLesson: boolean): void {
    this.stopDemo();
    const s = this.song!;
    const a = this.host.audio;
    const spb = 60 / s.bpm;
    let t = 0.35;
    const t0 = a.now;
    s.notes.forEach((n, i) => {
      const dur = n.b * spb;
      a.melodicaOn(n.m, 0.75, t0 + t, dur * 0.9);
      this.demoTimers.push(
        setTimeout(() => {
          this.keys.get(n.m)?.classList.add('demo');
          if (asLesson && this.lesson) {
            this.lesson.pos = i;
            this.paintStrip();
          }
          this.demoTimers.push(setTimeout(() => this.keys.get(n.m)?.classList.remove('demo'), dur * 900));
        }, t * 1000),
      );
      t += dur;
    });
    if (asLesson)
      this.demoTimers.push(
        setTimeout(() => {
          if (this.lesson) this.lesson.pos = s.notes.length;
          this.paintStrip();
          this.finish();
        }, t * 1000 + 300),
      );
  }

  private stopDemo(): void {
    for (const t of this.demoTimers) clearTimeout(t);
    this.demoTimers = [];
    for (const k of this.keys.values()) k.classList.remove('demo');
  }

  private countIn(): void {
    const l = this.lesson!;
    const a = this.host.audio;
    this.followT = 0;
    const beats = Math.round(l.countIn / l.spb / (this.song!.meter === 6 ? 3 : 1));
    for (let i = 0; i < beats; i++)
      this.demoTimers.push(setTimeout(() => a.play('tick', { volume: i === 0 ? 1 : 0.7 }), (i * l.countIn * 1000) / beats));
    // a soft guide melody plays along, so the rhythm is always there to follow
    const t0 = a.now;
    for (const n of l.timeline) a.melodicaOn(n.m, 0.15, t0 + n.at, 0.25);
  }

  // ------------------------------------------------------------------ the microphone

  private async toggleMic(): Promise<void> {
    const ctx = this.host.audio.context;
    if (!ctx) return;
    if (this.mic && this.mic.state !== 'off' && this.mic.state !== 'denied' && this.mic.state !== 'unsupported') {
      this.mic.stop();
      return;
    }
    this.micMod ??= await import('./mic');
    if (!this.micMod.MelodicaMic.supported()) {
      this.micState('unsupported');
      return;
    }
    this.mic ??= new this.micMod.MelodicaMic();
    this.mic.onState = (st) => this.micState(st);
    this.mic.onNote = (e) => {
      if (e.t === 'on') this.noteOn(e.midi, 'mic');
      else this.noteOff(e.midi);
    };
    const saved = this.host.mic;
    if (saved) {
      this.mic.tracker.opts.gate = saved.gate;
      this.mic.tracker.opts.tuning = saved.tuning;
    }
    await this.mic.start(ctx, !saved);
  }

  private micState(st: MicState): void {
    const txt: Record<MicState, string> = {
      off: '',
      asking: 'Allow the microphone to play your real melodica…',
      denied: 'No microphone: that’s fine, play with the keys!',
      unsupported: 'This browser can’t listen; play with the keys!',
      'calibrating-quiet': 'Shh… listening to the room (stay quiet).',
      'calibrating-note': 'Now hold any note on your melodica…',
      listening: '🎵 Listening to your melodica',
    };
    this.els.micState.textContent = txt[st];
    this.els.mic.textContent = st === 'off' || st === 'denied' || st === 'unsupported' ? '🎤 Use my real melodica' : '🎤 Stop listening';
    this.root.classList.toggle('listening', st === 'listening');
    if (st === 'listening' && this.mic) {
      this.host.mic = { gate: this.mic.tracker.opts.gate, tuning: this.mic.tracker.opts.tuning };
      this.host.persist();
    }
  }

  // ------------------------------------------------------------------ every frame

  update(dt: number): void {
    if (!this.open) return;
    this.t += dt;
    if (this.closing >= 0) {
      this.closing -= dt;
      if (this.closing < 0) this.close();
      return;
    }
    this.pollPad();
    const l = this.lesson;
    if (l && this.mode === 'follow' && this.followT >= 0 && !l.done) {
      this.followT += dt;
      if (l.tick(this.followT)) this.say(praise('miss', ++this.streak));
      // the travelling notes: 1 second of lane per 40% of its width
      l.timeline.forEach((n, i) => {
        const e = this.laneNotes[i];
        if (!e) return;
        const x = 18 + (n.at - this.followT) * 40;
        e.style.left = `${x}%`;
        e.hidden = x > 104 || x < -8;
        e.dataset.result = n.result ?? '';
      });
      if (l.done) this.finish();
    }
    // a tuner needle for the microphone: which note it hears right now
    if (this.mic?.state === 'listening') {
      const tr = this.mic.tracker;
      for (const [m, k] of this.keys) k.classList.toggle('hear', m === tr.lastMidi);
    }
  }

  private pollPad(): void {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      const b = (i: number) => !!gp.buttons[i]?.pressed;
      const ax = gp.axes[0] ?? 0;
      const now = [b(14) || ax < -0.5, b(15) || ax > 0.5, b(0), b(1) || b(3), b(4), b(5)];
      const was = this.padPrev;
      if (now[0] && !was[0]) this.moveCursor(-1);
      if (now[1] && !was[1]) this.moveCursor(1);
      if (now[2] && !was[2]) {
        this.held.set('pad', this.cursor);
        this.noteOn(this.cursor, 'pad');
      }
      if (!now[2] && was[2]) {
        const m = this.held.get('pad');
        this.held.delete('pad');
        if (m !== undefined) this.noteOff(m);
      }
      if (now[3] && !was[3]) this.close();
      if (this.song && this.req.kind !== 'gate' && ((now[4] && !was[4]) || (now[5] && !was[5]))) {
        const order: LessonMode[] = ['listen', 'guided', 'follow', 'solo'];
        const i = order.indexOf(this.mode);
        this.startMode(order[(i + (now[5] && !was[5] ? 1 : 3)) % 4]);
      }
      this.padPrev = now;
      return;
    }
  }

  private say(text: string): void {
    this.els.msg.textContent = text;
    this.els.msg.classList.remove('pop');
    void this.els.msg.offsetWidth;
    this.els.msg.classList.add('pop');
  }
}
