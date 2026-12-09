// A performance readout for checking real devices: open the game with ?fps in the address.
// It counts the frames actually drawn each second (not an average of frame gaps) and shows the
// dynamic-resolution scale, the size of the render buffer and the GPU the browser reports.

export function fpsMeterWanted(search = typeof location !== 'undefined' ? location.search : ''): boolean {
  return new URLSearchParams(search).has('fps');
}

export class FpsMeter {
  readonly el: HTMLElement;
  private frames = 0;
  private since = 0;
  private worst = 0;
  private gpu: string;
  /** Frames drawn in the last whole second. */
  fps = 0;

  constructor(
    parent: HTMLElement,
    private readonly info: () => { scale: number; w: number; h: number },
    gl: WebGLRenderingContext | WebGL2RenderingContext | null,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'fps-meter';
    this.el.setAttribute('aria-hidden', 'true');
    Object.assign(this.el.style, {
      position: 'fixed',
      left: '50%',
      bottom: '6px',
      transform: 'translateX(-50%)',
      zIndex: '50',
      font: '12px/1.3 monospace',
      color: '#fff',
      background: 'rgba(20,10,30,0.7)',
      padding: '3px 8px',
      borderRadius: '6px',
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
    });
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    this.gpu = String((dbg && gl?.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl?.getParameter(gl.RENDERER) || 'unknown GPU').slice(0, 48);
    parent.append(this.el);
  }

  /** Call once per drawn frame with the time since the last one (ms). */
  frame(now: number, ms: number): void {
    this.frames++;
    this.worst = Math.max(this.worst, ms);
    if (!this.since) this.since = now;
    if (now - this.since >= 1000) {
      this.fps = Math.round((this.frames * 1000) / (now - this.since));
      const i = this.info();
      this.el.textContent = `${this.fps} fps · worst ${Math.round(this.worst)} ms · res ${Math.round(i.scale * 100)}% (${i.w}x${i.h}) · ${this.gpu}`;
      this.frames = 0;
      this.worst = 0;
      this.since = now;
    }
  }
}
