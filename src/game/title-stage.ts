// The title and the epilogue, alive: the layers painted by title-scene.ts composited every frame
// with a slow camera, parallax under the pointer, bobbing islands, drifting cloud, turning god
// rays, petals, dandelion seeds and motes of light in the air, birds crossing the sky and, at the
// end of the game, the evening drawing in with fireflies and the first stars.
import { TITLE_H, TITLE_W } from '../render/art/title';
import { buildScene, softSprite, type Scene, type SceneKind } from '../render/art/title-scene';

interface Mote {
  kind: 'petal' | 'seed' | 'mote' | 'fly';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  ph: number;
  spin: number;
  depth: number;
}

interface Bird {
  x: number;
  y: number;
  v: number;
  s: number;
  ph: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class TitleStage {
  private scene: Scene | null = null;
  private sceneScale = 0;
  private raf = 0;
  private t0 = 0;
  private last = 0;
  private motes: Mote[] = [];
  private birds: Bird[] = [];
  private nextBird = 4;
  private ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  private stars: [number, number, number, number][] = [];
  private readonly still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private onMove = (e: PointerEvent) => {
    this.ptr.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    this.ptr.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  };

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly kind: SceneKind,
  ) {}

  /** Size the canvas to the screen, (re)paint the layers if the scale changed, and run. */
  start(): void {
    this.resize();
    if (this.raf) return;
    this.t0 = performance.now();
    this.last = this.t0;
    window.addEventListener('pointermove', this.onMove);
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.frame((now - this.t0) / 1000, dt);
    };
    if (this.still) {
      this.frame(6, 0);
      return;
    }
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    window.removeEventListener('pointermove', this.onMove);
  }

  get running(): boolean {
    return this.raf !== 0;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    // layers are painted at the scale they are shown at (with a little margin for the camera)
    const want = Math.min(1.6, this.fit().s * 1.08);
    if (!this.scene || Math.abs(want - this.sceneScale) / want > 0.12) {
      this.sceneScale = want;
      this.scene = buildScene(this.kind, want);
      this.seedAir();
    }
    if (this.still) this.frame(6, 0);
  }

  /** Cover the screen with the design space, keeping the hero and the sun in view. */
  private fit(): { s: number; ox: number; oy: number } {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const s = Math.max(cw / TITLE_W, ch / TITLE_H) * 1.04;
    // on narrow screens keep the hero (x 1000) in the middle; on wide ones show the whole
    const focusX = this.kind === 'title' ? 1040 : 1000;
    let ox = cw / 2 - focusX * s;
    ox = Math.min(0, Math.max(cw - TITLE_W * s, ox));
    const oy = Math.min(0, ch - TITLE_H * s);
    return { s, ox, oy };
  }

  private seedAir(): void {
    const sc = this.scene!;
    this.motes = [];
    const add = (kind: Mote['kind'], n: number) => {
      for (let i = 0; i < n; i++) this.motes.push(this.spawn(kind, true));
    };
    add('petal', sc.petals);
    add('seed', sc.seeds);
    add('mote', sc.motes);
    if (sc.dusk) add('fly', 30);
    this.stars = Array.from({ length: 70 }, () => [rand(0, TITLE_W), rand(0, 300), rand(0.6, 1.8), rand(0, 6)]);
  }

  private spawn(kind: Mote['kind'], anywhere: boolean): Mote {
    const depth = rand(0, 1);
    const m: Mote = { kind, x: 0, y: 0, vx: 0, vy: 0, r: 0, ph: rand(0, 6.28), spin: rand(1, 3), depth };
    if (kind === 'petal') {
      // blown off the blossom tree (and from beyond the right edge) down and across with the wind
      m.x = anywhere ? rand(0, TITLE_W) : rand(TITLE_W * 0.3, TITLE_W + 200);
      m.y = anywhere ? rand(200, TITLE_H) : rand(-60, 500);
      m.vx = -rand(30, 70);
      m.vy = rand(14, 34);
      m.r = rand(3.5, 7) * (1.4 - depth * 0.6);
    } else if (kind === 'seed') {
      m.x = anywhere ? rand(0, TITLE_W) : rand(500, TITLE_W);
      m.y = anywhere ? rand(400, TITLE_H) : rand(780, 900);
      m.vx = -rand(20, 45);
      m.vy = -rand(8, 22);
      m.r = rand(6, 11);
    } else if (kind === 'mote') {
      m.x = rand(0, TITLE_W);
      m.y = anywhere ? rand(150, TITLE_H) : TITLE_H + 10;
      m.vx = rand(-8, 8);
      m.vy = -rand(6, 16);
      m.r = rand(1.2, 3.2);
    } else {
      m.x = rand(0, TITLE_W);
      m.y = rand(560, 900);
      m.vx = rand(-10, 10);
      m.vy = rand(-6, 6);
      m.r = rand(1.6, 3);
    }
    return m;
  }

  private frame(t: number, dt: number): void {
    const sc = this.scene;
    if (!sc) return;
    const ctx = this.canvas.getContext('2d')!;
    const { s, ox, oy } = this.fit();
    // the pointer eases the camera a little; the camera also breathes on its own
    const p = this.ptr;
    p.x += (p.tx - p.x) * Math.min(1, dt * 2);
    p.y += (p.ty - p.y) * Math.min(1, dt * 2);
    const camX = p.x * 18 + Math.sin(t * 0.07) * 10;
    const camY = p.y * 8 + Math.sin(t * 0.11) * 4;
    // the ending opens on a slow push in toward Vooo
    const push = sc.dusk ? 1 + 0.035 * (1 - Math.exp(-t / 20)) : 1 + 0.012 * Math.sin(t * 0.05);
    const cx = 1000;
    const cy = 700;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const base = (depth: number) => {
      const k = 1 - depth;
      ctx.setTransform(s, 0, 0, s, ox, oy);
      ctx.translate(cx, cy);
      const z = 1 + (push - 1) * (0.4 + k * 0.6);
      ctx.scale(z, z);
      ctx.translate(-cx - camX * (0.15 + k), -cy - camY * (0.15 + k));
    };
    let skyDone = false;
    for (const L of sc.layers) {
      base(L.depth);
      let x = L.x;
      let y = L.y;
      if (L.bob) y += Math.sin((t / L.bob[1]) * Math.PI * 2 + L.bob[2]) * L.bob[0];
      if (L.name === 'bank' && L.bob) {
        // banks sway slowly side to side instead of rising
        y -= Math.sin((t / L.bob[1]) * Math.PI * 2 + L.bob[2]) * L.bob[0];
        x += Math.sin((t / L.bob[1]) * Math.PI * 2 + L.bob[2]) * L.bob[0];
      }
      if (L.drift) {
        const span = TITLE_W + L.w + 200;
        x = ((((L.x + L.w + 100 + L.drift * t) % span) + span) % span) - L.w - 100;
      }
      if (L.canvas) ctx.drawImage(L.canvas, x, y, L.w, L.h);
      if (L.live) {
        ctx.save();
        ctx.translate(x - L.x, y - L.y);
        L.live(ctx, t, dt);
        ctx.restore();
      }
      if (!skyDone) {
        // straight after the sky: the stars of the evening and the turning rays of the sun
        skyDone = true;
        this.skyLife(ctx, sc, t, dt);
      }
    }
    base(0);
    this.air(ctx, sc, t, dt);
    // a vignette, and on the ending the evening drawing in
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.drawImage(this.vignette(W, H, sc.dusk), 0, 0, W, H);
    if (sc.dusk) {
      const k = this.duskK(t);
      ctx.fillStyle = `rgba(90,60,130,${0.16 * k})`;
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }
    // fade in from the light
    const fade = Math.max(0, 1 - t / 1.6);
    if (fade > 0) {
      ctx.fillStyle = `rgba(255,246,226,${fade * fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  private fans: HTMLCanvasElement[] = [];
  /** A fan of soft rays, painted once at low resolution and turned each frame. */
  private rayFan(sc: Scene, f: number): HTMLCanvasElement {
    if (this.fans[f]) return this.fans[f];
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d')!;
    g.translate(256, 256);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = ((i + f * 0.5) / n) * Math.PI * 2 + Math.sin(i * 7.3 + f) * 0.25;
      const wdt = 0.04 + 0.05 * Math.abs(Math.sin(i * 3.1 + f * 2));
      const gr = g.createRadialGradient(0, 0, 10, 0, 0, 256);
      gr.addColorStop(0, `${sc.rays}0.07)`);
      gr.addColorStop(1, `${sc.rays}0)`);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 256, a - wdt, a + wdt);
      g.closePath();
      g.fill();
    }
    this.fans[f] = c;
    return c;
  }

  private vig: { key: string; c: HTMLCanvasElement } | null = null;
  private vignette(W: number, H: number, dusk: boolean): HTMLCanvasElement {
    const key = `${W}x${H}`;
    if (this.vig?.key === key) return this.vig.c;
    const c = document.createElement('canvas');
    c.width = Math.ceil(W / 4);
    c.height = Math.ceil(H / 4);
    const g = c.getContext('2d')!;
    const w = c.width;
    const h = c.height;
    const v = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.45, w / 2, h * 0.55, Math.max(w, h) * 0.78);
    v.addColorStop(0, 'rgba(60,30,10,0)');
    v.addColorStop(1, dusk ? 'rgba(60,20,50,0.42)' : 'rgba(70,40,10,0.28)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    this.vig = { key, c };
    return c;
  }

  /** How far the evening has drawn in (0 .. 1): over the first half-minute of the ending. */
  private duskK(t: number): number {
    return Math.min(1, Math.max(0, (t - 6) / 30));
  }

  private skyLife(ctx: CanvasRenderingContext2D, sc: Scene, t: number, dt: number): void {
    const { x: sx, y: sy } = sc.sun;
    // the evening's first stars, fading in high in the sky
    if (sc.dusk) {
      const k = this.duskK(t);
      if (k > 0)
        for (const [x, y, r, ph] of this.stars) {
          const a = k * (0.5 + 0.5 * Math.sin(t * 1.7 + ph)) * (1 - y / 340);
          ctx.fillStyle = `rgba(255,250,235,${a})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
    }
    // god rays fanning from the sun, turning slowly: two fans of rays cross-fading so each breathes
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const R = 1500;
    for (let f = 0; f < 2; f++) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 0.35 + f * Math.PI);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t * (f ? 0.009 : 0.013));
      ctx.drawImage(this.rayFan(sc, f), -R, -R, R * 2, R * 2);
      ctx.restore();
    }
    // the sun's heart pulses gently
    const pr = 120 + Math.sin(t * 0.8) * 8;
    ctx.globalAlpha = 0.55;
    ctx.drawImage(softSprite('#fffff0', '#fff0c8'), sx - pr, sy - pr, pr * 2, pr * 2);
    ctx.globalAlpha = 1;
    ctx.restore();
    // birds crossing far off, wings beating then gliding
    this.nextBird -= dt;
    if (this.nextBird <= 0) {
      this.nextBird = rand(7, 16);
      const n2 = 1 + Math.floor(Math.random() * 3);
      const y0 = rand(120, 380);
      const dir = Math.random() < 0.7 ? -1 : 1;
      for (let i = 0; i < n2; i++)
        this.birds.push({ x: dir < 0 ? TITLE_W + 60 + i * 40 : -60 - i * 40, y: y0 + i * 14 - (i % 2) * 22, v: dir * rand(55, 80), s: rand(0.7, 1.1), ph: rand(0, 6) });
    }
    ctx.strokeStyle = sc.dusk ? 'rgba(70,40,70,0.7)' : 'rgba(90,70,70,0.6)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.8;
    for (const b of this.birds) {
      b.x += b.v * dt;
      const flap = Math.sin(t * 9 + b.ph);
      const glide = Math.sin(t * 0.6 + b.ph) > 0.3 ? 0.2 : 1;
      const wy = flap * 6 * b.s * glide;
      const wx = 9 * b.s;
      const y = b.y + Math.sin(t * 0.8 + b.ph) * 6;
      ctx.beginPath();
      ctx.moveTo(b.x - wx, y - wy);
      ctx.quadraticCurveTo(b.x - wx * 0.4, y - wy * 0.2 - 3, b.x, y);
      ctx.quadraticCurveTo(b.x + wx * 0.4, y - wy * 0.2 - 3, b.x + wx, y - wy);
      ctx.stroke();
    }
    this.birds = this.birds.filter((b) => b.x > -120 && b.x < TITLE_W + 120);
  }

  /** Everything floating in the air in front of the scene. */
  private air(ctx: CanvasRenderingContext2D, sc: Scene, t: number, dt: number): void {
    const gust = 0.85 + 0.22 * Math.sin(t * 0.41) + 0.14 * Math.sin(t * 1.27 + 1);
    const dusk = sc.dusk ? this.duskK(t) : 0;
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.x += (m.vx * gust + Math.sin(t * 0.9 + m.ph) * 12) * dt;
      m.y += (m.vy + Math.cos(t * 1.3 + m.ph) * 8) * dt;
      const out = m.x < -80 || m.x > TITLE_W + 260 || m.y > TITLE_H + 40 || m.y < -80;
      if (out) {
        this.motes[i] = this.spawn(m.kind, false);
        continue;
      }
      if (m.kind === 'petal') {
        // a petal tumbling: its width flips as it turns over
        const turn = Math.sin(t * m.spin + m.ph);
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(t * m.spin * 0.6 + m.ph);
        ctx.scale(1, 0.25 + 0.75 * Math.abs(turn));
        ctx.fillStyle = turn > 0 ? 'rgba(255,196,218,0.95)' : 'rgba(244,160,192,0.95)';
        ctx.beginPath();
        ctx.moveTo(-m.r, 0);
        ctx.quadraticCurveTo(-m.r * 0.2, -m.r * 0.8, m.r, 0);
        ctx.quadraticCurveTo(-m.r * 0.2, m.r * 0.8, -m.r, 0);
        ctx.fill();
        ctx.restore();
      } else if (m.kind === 'seed') {
        // a dandelion seed: a tiny stalk under a white parasol, rocking as it floats
        const rock = Math.sin(t * 1.4 + m.ph) * 0.35;
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(rock - 0.3);
        ctx.strokeStyle = 'rgba(255,255,250,0.9)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, m.r * 0.9);
        ctx.lineTo(0, 0);
        for (let k = 0; k < 9; k++) {
          const a = -Math.PI / 2 + (k - 4) * 0.32;
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * m.r * 0.7, Math.sin(a) * m.r * 0.55);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(140,110,70,0.9)';
        ctx.fillRect(-0.8, m.r * 0.85, 1.6, 2.4);
        ctx.restore();
      } else {
        // motes of light (and the ending's fireflies, once the evening comes)
        const tw = 0.5 + 0.5 * Math.sin(t * (m.kind === 'fly' ? 2.6 : 1.5) + m.ph);
        const a = m.kind === 'fly' ? dusk * tw : 0.5 * tw * (1 - dusk * 0.5);
        if (a < 0.02) continue;
        const R = m.r * (m.kind === 'fly' ? 5 : 3.5);
        ctx.globalAlpha = a;
        ctx.drawImage(m.kind === 'fly' ? softSprite('#f0ffaa', '#c8ff78') : softSprite('#fff8d2', '#ffeca8'), m.x - R, m.y - R, R * 2, R * 2);
        ctx.globalAlpha = 1;
      }
    }
  }
}
