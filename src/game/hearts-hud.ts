// The Zelda-style health row: one painted heart per container, full or empty. Losing a heart
// shakes and drains it, refilling pops it back, a new container slides in with a glow, and the
// last heart pulses when Vooo is in danger. The Protection Bubble shows as a ring over the row.
import { paintHudHeart } from '../render/art/props';

let FULL: HTMLCanvasElement | null = null;
let EMPTY: HTMLCanvasElement | null = null;

function heartCanvas(): HTMLCanvasElement {
  FULL ??= paintHudHeart(true);
  EMPTY ??= paintHudHeart(false);
  const c = document.createElement('canvas');
  c.width = FULL.width;
  c.height = FULL.height;
  c.className = 'heart';
  return c;
}

function draw(c: HTMLCanvasElement, full: boolean): void {
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.drawImage(full ? FULL! : EMPTY!, 0, 0);
  c.dataset.full = full ? '1' : '0';
}

function replay(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export class HeartsHud {
  readonly el: HTMLElement;
  private row: HTMLElement;
  private bubbleEl: HTMLElement;
  private hearts: HTMLCanvasElement[] = [];
  private shownHearts = -1;
  private shownMax = -1;
  private shownBubble = false;
  private shownGold = false;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'hearts';
    this.el.setAttribute('role', 'img');
    this.row = document.createElement('div');
    this.row.className = 'hearts-row';
    this.bubbleEl = document.createElement('div');
    this.bubbleEl.className = 'hud-bubble hidden';
    this.el.append(this.row, this.bubbleEl);
  }

  /** Forget the last state so the next update redraws without animations (new level). */
  reset(): void {
    this.shownHearts = -1;
    this.shownMax = -1;
  }

  update(hearts: number, max: number, bubble: boolean, gold: boolean): void {
    const fresh = this.shownMax < 0;
    if (max !== this.shownMax) {
      while (this.hearts.length < max) {
        const c = heartCanvas();
        this.hearts.push(c);
        this.row.append(c);
        if (!fresh) replay(c, 'heart-new');
      }
      while (this.hearts.length > max) this.hearts.pop()!.remove();
      this.shownMax = max;
      this.shownHearts = -1;
    }
    if (hearts !== this.shownHearts) {
      const prev = this.shownHearts;
      this.hearts.forEach((c, i) => {
        const full = i < hearts;
        const was = c.dataset.full === '1';
        if (full !== was || prev < 0) draw(c, full);
        if (prev >= 0 && !fresh) {
          if (was && !full) replay(c, 'heart-lost');
          else if (!was && full) replay(c, 'heart-gain');
        }
        c.classList.toggle('danger', hearts === 1 && i === 0 && max > 1);
      });
      if (prev >= 0 && hearts < prev) replay(this.row, 'row-hit');
      this.shownHearts = hearts;
      this.el.setAttribute('aria-label', `${hearts} of ${max} hearts`);
      this.el.dataset.hearts = String(hearts);
      this.el.dataset.max = String(max);
    }
    if (bubble !== this.shownBubble) {
      this.bubbleEl.classList.toggle('hidden', !bubble);
      if (!bubble) replay(this.el, 'bubble-pop');
      this.shownBubble = bubble;
    }
    if (gold !== this.shownGold) {
      this.el.classList.toggle('gold', gold);
      this.shownGold = gold;
    }
  }
}
