import type { InputFrame } from '../sim/types';

export type Action = 'pause' | 'mute' | 'confirm' | 'back' | 'up' | 'down' | 'left' | 'right' | 'melodica';

const KEYS: Record<string, keyof InputFrame | undefined> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  KeyZ: 'jump',
  KeyK: 'jump',
  ArrowDown: 'down',
  KeyS: 'down',
  KeyX: 'fire',
  KeyJ: 'fire',
  ShiftLeft: 'fire',
  ShiftRight: 'fire',
};

const ACTION_KEYS: Record<string, Action | undefined> = {
  Escape: 'pause',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyE: 'melodica',
  Enter: 'confirm',
  Space: 'confirm',
  Backspace: 'back',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

/**
 * Collects keyboard, touch and gamepad state into one InputFrame per simulation step,
 * plus discrete menu actions.
 */
/**
 * Double tap to run: press a direction, let go, and press the same direction again within
 * RunDetector.WINDOW ms; Vooo runs for as long as it stays held. Works the same for keys, the
 * touch arrows and a gamepad, since it only watches the direction each frame.
 */
export class RunDetector {
  static readonly WINDOW = 300;
  private dir = 0;
  private releasedDir = 0;
  private releasedAt = -Infinity;
  private running = 0;

  update(dir: number, now: number): boolean {
    if (dir !== this.dir) {
      if (this.dir !== 0) {
        this.releasedDir = this.dir;
        this.releasedAt = now;
      }
      this.running = dir !== 0 && dir === this.releasedDir && now - this.releasedAt <= RunDetector.WINDOW ? dir : 0;
      this.dir = dir;
    }
    return this.running !== 0 && this.running === dir;
  }

  reset(): void {
    this.dir = this.releasedDir = this.running = 0;
    this.releasedAt = -Infinity;
  }
}

export class Input {
  private held = new Set<string>();
  private touch: Record<keyof InputFrame, boolean> = { left: false, right: false, jump: false, down: false, fire: false, song: false, run: false };
  private actions: Action[] = [];
  /** an Action tap shorter than one frame still fires once */
  private fireLatch = false;
  private typed: string[] = [];
  private padPrev: boolean[] = [];
  /** set when a tape or test drives the game */
  override: InputFrame | null = null;
  onAnyInput: (() => void) | null = null;
  /** double-tapping a direction (from any device) runs */
  readonly runner = new RunDetector();
  lastDevice: 'keyboard' | 'touch' | 'pad' = 'keyboard';

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      this.onAnyInput?.();
      this.lastDevice = 'keyboard';
      // Enter and Space are handled as 'confirm' actions; stop the browser from also clicking the focused button
      if (KEYS[e.code] || e.code === 'Space' || e.code === 'Enter') e.preventDefault();
      if (!e.repeat) {
        const a = ACTION_KEYS[e.code];
        if (a) this.actions.push(a);
        if (e.key.length === 1) this.typed.push(e.key);
        if (this.typed.length > 8) this.typed.shift();
      }
      if (KEYS[e.code] === 'fire' && !e.repeat) this.fireLatch = true;
      this.held.add(e.code);
      this.feedRunner();
    });
    target.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
      this.feedRunner();
    });
    target.addEventListener('blur', () => this.held.clear());
    target.addEventListener('pointerdown', () => this.onAnyInput?.(), { passive: true });
  }

  /** Bind on-screen touch buttons. Each element gets data-key="left|right|jump|down". */
  bindTouch(root: HTMLElement): void {
    const active = new Map<number, keyof InputFrame>();
    const update = () => {
      this.touch.left = this.touch.right = this.touch.jump = this.touch.down = this.touch.fire = false;
      for (const k of active.values()) this.touch[k] = true;
      this.feedRunner();
      root.querySelectorAll<HTMLElement>('[data-key]').forEach((el) => el.classList.toggle('on', this.touch[el.dataset.key as keyof InputFrame]));
    };
    const keyAt = (x: number, y: number): keyof InputFrame | null => {
      const el = document.elementFromPoint(x, y) as HTMLElement | null;
      const btn = el?.closest<HTMLElement>('[data-key]');
      return btn ? (btn.dataset.key as keyof InputFrame) : null;
    };
    root.addEventListener('pointerdown', (e) => {
      const k = keyAt(e.clientX, e.clientY);
      if (!k) return;
      e.preventDefault();
      this.lastDevice = 'touch';
      try {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      } catch {
        // pointer already gone (or synthetic); the press still counts
      }
      active.set(e.pointerId, k);
      if (k === 'fire') this.fireLatch = true;
      update();
    });
    root.addEventListener('pointermove', (e) => {
      if (!active.has(e.pointerId)) return;
      // allow sliding a thumb between left and right
      const k = keyAt(e.clientX, e.clientY);
      if (
        k &&
        k !== active.get(e.pointerId) &&
        (k === 'left' || k === 'right') &&
        (active.get(e.pointerId) === 'left' || active.get(e.pointerId) === 'right')
      ) {
        active.set(e.pointerId, k);
        update();
      }
    });
    const end = (e: PointerEvent) => {
      if (active.delete(e.pointerId)) update();
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private pad(): InputFrame & { pause: boolean; confirm: boolean; back: boolean } {
    const none = { left: false, right: false, jump: false, down: false, fire: false, pause: false, confirm: false, back: false };
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      const b = (i: number) => !!gp.buttons[i]?.pressed;
      const ax = gp.axes[0] ?? 0;
      const ay = gp.axes[1] ?? 0;
      const state = {
        left: ax < -0.35 || b(14),
        right: ax > 0.35 || b(15),
        jump: b(0) || b(1) || b(12),
        down: ay > 0.6 || b(13),
        fire: b(2) || b(5),
        pause: b(9),
        confirm: b(0),
        back: b(1),
      };
      const now = [state.pause, state.confirm, state.back, state.left, state.right, b(12) || ay < -0.6, state.down, b(3)];
      const names: Action[] = ['pause', 'confirm', 'back', 'left', 'right', 'up', 'down', 'melodica'];
      now.forEach((v, i) => {
        if (v && !this.padPrev[i]) {
          this.actions.push(names[i]);
          this.lastDevice = 'pad';
          this.onAnyInput?.();
        }
      });
      this.padPrev = now;
      return state;
    }
    return none;
  }

  /** Current control state for one simulation step. */
  private takeFireLatch(): boolean {
    const f = this.fireLatch;
    this.fireLatch = false;
    return f;
  }

  frame(): InputFrame {
    if (this.override) return this.override;
    const k = (name: keyof InputFrame) => {
      for (const [code, v] of Object.entries(KEYS)) if (v === name && this.held.has(code)) return true;
      return false;
    };
    const p = this.pad();
    const left = k('left') || this.touch.left || p.left;
    const right = k('right') || this.touch.right || p.right;
    const run = this.runner.update((right ? 1 : 0) - (left ? 1 : 0), performance.now());
    return {
      left,
      right,
      jump: k('jump') || this.touch.jump || p.jump,
      down: k('down') || this.touch.down || p.down,
      fire: this.takeFireLatch() || k('fire') || !!this.touch.fire || !!p.fire,
      ...(run ? { run: true } : {}),
    };
  }

  /**
   * The double-tap detector also hears every key and touch change as it happens, so a quick tap
   * that starts and ends between two frames (a slow device) still counts.
   */
  private feedRunner(): void {
    const k = (name: 'left' | 'right') => {
      for (const [code, v] of Object.entries(KEYS)) if (v === name && this.held.has(code)) return true;
      return false;
    };
    const right = k('right') || this.touch.right;
    const left = k('left') || this.touch.left;
    this.runner.update((right ? 1 : 0) - (left ? 1 : 0), performance.now());
  }

  /** Poll gamepads for menu actions even when the sim isn't running. */
  pollPad(): void {
    this.pad();
  }

  takeActions(): Action[] {
    const a = this.actions;
    this.actions = [];
    return a;
  }

  /** True once when the recent keystrokes end with the given sequence. */
  typedSequence(seq: string): boolean {
    const s = this.typed.join('');
    if (s.endsWith(seq)) {
      this.typed = [];
      return true;
    }
    return false;
  }

  clearHeld(): void {
    this.held.clear();
    this.runner.reset();
    this.touch.left = this.touch.right = this.touch.jump = this.touch.down = false;
  }
}
