// The speech panel: a portrait, the speaker's name and their line, typed out. Jump, Enter, the
// gamepad's A or a tap finishes the line, then moves on; "Skip" ends the scene. The game holds still
// while someone is speaking (see Game.talking).
import { NAMES, type Line } from './story';
import { paintPortrait } from '../render/art/portraits';

const CHARS_PER_SECOND = 48;

export class Dialogue {
  readonly el: HTMLDivElement;
  private readonly portrait: HTMLCanvasElement;
  private readonly name: HTMLDivElement;
  private readonly text: HTMLDivElement;
  private lines: Line[] = [];
  private i = 0;
  private shown = 0;
  private t = 0;
  private done: (() => void) | null = null;
  /** input is ignored until this time (ms) after a line appears, so the press that opened it does not skip it */
  private guardUntil = 0;
  onLine?: (line: Line) => void;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'dialogue hidden';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-live', 'polite');
    this.el.innerHTML = `
      <canvas class="d-portrait" width="256" height="256" aria-hidden="true"></canvas>
      <div class="d-body">
        <div class="d-name"></div>
        <div class="d-text"></div>
        <div class="d-next" aria-hidden="true">&#9660;</div>
      </div>
      <button class="d-skip" type="button">Skip</button>`;
    parent.appendChild(this.el);
    this.portrait = this.el.querySelector('.d-portrait')!;
    this.name = this.el.querySelector('.d-name')!;
    this.text = this.el.querySelector('.d-text')!;
    this.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if ((e.target as HTMLElement).classList.contains('d-skip')) this.skip();
      else this.advance();
    });
  }

  get open(): boolean {
    return this.done !== null;
  }

  /** Play a scene; resolves when the last line is dismissed (or the scene is skipped). */
  play(lines: Line[]): Promise<void> {
    if (!lines.length) return Promise.resolve();
    this.finish();
    this.lines = lines;
    this.i = 0;
    this.el.classList.remove('hidden');
    this.show();
    return new Promise((resolve) => (this.done = resolve));
  }

  /** Jump / confirm: finish typing the line, or go on to the next. */
  advance(): void {
    if (!this.open || performance.now() < this.guardUntil) return;
    const full = this.lines[this.i].text;
    if (this.shown < full.length) {
      this.shown = full.length;
      this.text.textContent = full;
      this.el.classList.add('typed');
      return;
    }
    this.i++;
    if (this.i >= this.lines.length) this.finish();
    else this.show();
  }

  skip(): void {
    if (this.open) this.finish();
  }

  /** Typewriter, per frame. */
  update(dt: number): void {
    if (!this.open) return;
    const full = this.lines[this.i].text;
    if (this.shown >= full.length) return;
    this.t += dt * CHARS_PER_SECOND;
    const n = Math.min(full.length, Math.floor(this.t));
    if (n !== this.shown) {
      this.shown = n;
      this.text.textContent = full.slice(0, n);
      if (n >= full.length) this.el.classList.add('typed');
    }
  }

  private show(): void {
    const line = this.lines[this.i];
    this.name.textContent = line.name ?? NAMES[line.who];
    this.el.dataset.who = line.who;
    const art = paintPortrait(line.who, line.mood ?? 'calm', line.name !== undefined && line.who === 'strawberry');
    const ctx = this.portrait.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.drawImage(art, 0, 0);
    this.shown = 0;
    this.t = 0;
    this.text.textContent = '';
    this.el.classList.remove('typed');
    this.guardUntil = performance.now() + 150;
    this.onLine?.(line);
  }

  private finish(): void {
    this.el.classList.add('hidden');
    const d = this.done;
    this.done = null;
    d?.();
  }
}
