import { frameBoth } from './frame';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { World } from '../sim/world';
import type { SimEvent } from '../sim/types';
import { THEMES, type Theme } from './themes';
import { LOOKS } from './look';
import { Backdrop, CAMERA_REST_Y } from './backdrop';
import { LevelView } from './level-view';
import { ActorsView, ENEMY_LIGHT } from './actors';
import { Fx } from './fx';
import { Interp } from './interp';
import { TextureCache, setMaxAnisotropy } from './sprite';

const FinishShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uVignette: { value: 0.3 },
    uFlash: { value: new THREE.Vector4(1, 1, 1, 0) },
    uAspect: { value: 16 / 9 },
    uSat: { value: 1.06 },
    uLift: { value: new THREE.Color(0, 0, 0) },
    uGain: { value: new THREE.Color(1, 1, 1) },
    uContrast: { value: 1 },
    uGrade: { value: 0 },
    uTime: { value: 0 },
    // darkness (Challenger Deep): everything goes black except near the lights
    uDark: { value: 0 },
    uLights: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0)) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uVignette; uniform vec4 uFlash; uniform float uAspect; uniform float uSat;
    uniform vec3 uLift; uniform vec3 uGain; uniform float uContrast; uniform float uGrade; uniform float uTime;
    uniform float uDark; uniform vec4 uLights[16];
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSat);
      if (uGrade > 0.0) {
        // split toning: shadows lean toward the world's shadow colour, highlights toward its light
        float lum = clamp(dot(col, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
        vec3 graded = col * mix(vec3(1.0), uGain, smoothstep(0.35, 1.0, lum));
        graded += uLift * (1.0 - smoothstep(0.0, 0.5, lum)) * 0.35;
        graded = (graded - 0.5) * uContrast + 0.5;
        col = mix(col, graded, uGrade);
        // a whisper of film grain so flat gradients never band
        col += (hash(vUv * 1000.0 + uTime) - 0.5) * 0.018 * uGrade;
      }
      if (uDark > 0.0) {
        // each light (x, y in screen uv, radius in screen heights, strength) carves a soft pool out
        // of the dark; anything bright enough to glow on its own (bioluminescence) stays visible
        float lit = 0.0;
        for (int i = 0; i < 16; i++) {
          vec4 L = uLights[i];
          if (L.w <= 0.0) continue;
          float dist = length((vUv - L.xy) * vec2(uAspect, 1.0));
          lit = max(lit, L.w * (1.0 - smoothstep(L.z * 0.2, L.z, dist)));
        }
        // (the concept painting's deep is dark but legible: the slate shapes read faintly, and every
        // living light carries)
        float self = smoothstep(0.28, 0.8, dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)));
        float keep = max(lit, self);
        col *= mix(1.0, 0.16 + 0.84 * keep, uDark);
      }
      vec2 d = (vUv - 0.5) * vec2(uAspect, 1.0);
      float v = smoothstep(0.45, 1.25, length(d));
      col *= 1.0 - v * uVignette;
      col = mix(col, uFlash.rgb, uFlash.a);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export interface CameraState {
  x: number;
  y: number;
}

/** Owns the WebGL context, camera and all visual layers for the current level. */
export class GameRenderer {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-480, 480, 270, -270, -200, 200);
  readonly interp = new Interp();
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private bloom: UnrealBloomPass;
  private finish: ShaderPass;
  private cache = new TextureCache();
  private levelCache: TextureCache | null = null;
  theme: Theme = THEMES.meadow;
  backdrop: Backdrop | null = null;
  level: LevelView | null = null;
  actors: ActorsView | null = null;
  fx: Fx | null = null;
  viewW = 960;
  viewH = 540;
  cam: CameraState = { x: 0, y: CAMERA_REST_Y };
  private look = 0;
  /** Vertical lean: the view drops ahead of Vooo while he falls, so the landing is in sight. */
  private lookY = 0;
  private time = 0;
  private world: World | null = null;
  private shakeSeed = Math.random() * 100;
  /** extra zoom used by cinematic moments (1 = normal) */
  zoom = 1;
  private zoomTarget = 1;
  lowQuality = false;
  /** Dynamic resolution: a multiplier on the pixel ratio, set from measured frame times. */
  resScale = 1;
  private cssW = 1;
  private cssH = 1;
  /** fixed camera position (labs and screenshots) */
  camOverride: CameraState | null = null;
  /** shifts the framing so the player sits right of center (title screen) */
  biasX = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.setClearColor(0x000000, 1);
    this.gl.info.autoReset = false;
    setMaxAnisotropy(Math.min(8, this.gl.capabilities.getMaxAnisotropy()));
    const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
    this.composer = new EffectComposer(this.gl, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 1.0);
    this.composer.addPass(this.bloom);
    this.finish = new ShaderPass(FinishShader);
    this.composer.addPass(this.finish);
    this.composer.addPass(new OutputPass());
    this.scene.matrixWorldAutoUpdate = true;
  }

  resize(cssW: number, cssH: number): void {
    this.cssW = cssW;
    this.cssH = cssH;
    const lowEnd = this.lowQuality || cssW * cssH > 2560 * 1440;
    const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 2) * this.resScale;
    this.gl.setPixelRatio(dpr);
    this.gl.setSize(cssW, cssH, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(cssW, cssH);
    const aspect = cssW / Math.max(1, cssH);
    // Always show 540 units of height. Narrow screens get a taller view so enough of the level is visible.
    let h = 540;
    let w = h * aspect;
    if (w < 760) {
      w = 760;
      h = w / aspect;
    }
    // very tall (portrait) screens: cap the height so the scene does not turn into empty sky
    if (h > 640) {
      h = 640;
      w = h * aspect;
    }
    this.viewW = w;
    this.viewH = h;
    this.finish.uniforms.uAspect.value = aspect;
    this.applyCamera();
  }

  /** Build every visual for a fresh level. */
  loadLevel(world: World): void {
    this.unloadLevel();
    this.world = world;
    this.theme = THEMES[world.level.theme];
    this.levelCache = new TextureCache();
    this.backdrop = new Backdrop(this.theme);
    this.backdrop.water = world.level.water;
    this.level = new LevelView(world.level, this.theme, world);
    this.fx = new Fx(this.theme, this.cache);
    this.actors = new ActorsView(world, this.cache);
    this.scene.add(this.backdrop.group, this.level.group, this.actors.group, this.fx.group);
    this.bloom.strength = this.theme.bloom;
    this.finish.uniforms.uVignette.value = this.theme.vignette;
    this.applyGrade();
    this.interp.clear();
    this.snapCamera();
    this.prewarm();
  }

  /** Upload every texture and compile every shader now, so nothing hitches mid-level. */
  private prewarm(): void {
    const seen = new Set<THREE.Texture>();
    const up = (t: THREE.Texture | null | undefined) => {
      if (t && !seen.has(t)) {
        seen.add(t);
        this.gl.initTexture(t);
      }
    };
    for (const t of this.cache.all()) up(t);
    if (this.level) for (const t of this.level.cache.all()) up(t);
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | THREE.ShaderMaterial | undefined;
      if (!m) return;
      up((m as THREE.MeshBasicMaterial).map);
      const u = (m as THREE.ShaderMaterial).uniforms;
      if (u) for (const k in u) if (u[k].value instanceof THREE.Texture) up(u[k].value);
    });
    this.gl.compile(this.scene, this.camera);
  }

  unloadLevel(): void {
    if (this.backdrop) {
      this.scene.remove(this.backdrop.group);
      this.backdrop.dispose();
    }
    if (this.level) {
      this.scene.remove(this.level.group);
      this.level.dispose();
    }
    if (this.actors) {
      this.scene.remove(this.actors.group);
      this.actors.dispose();
    }
    if (this.fx) {
      this.scene.remove(this.fx.group);
      this.fx.dispose();
    }
    this.levelCache?.dispose();
    this.backdrop = null;
    this.level = null;
    this.actors = null;
    this.fx = null;
    this.world = null;
  }

  onEvents(events: SimEvent[], world: World): void {
    for (const e of events) {
      this.fx?.onEvent(e, world);
      this.actors?.onEvent(e, world);
      this.level?.onEvent(e);
      if (e.t === 'bossDefeat') this.punch(1.08, 0.5);
    }
  }

  setZoom(z: number): void {
    this.zoom = this.zoomTarget = z;
  }

  private punchT = 0;
  /** Change the dynamic-resolution scale and resize the buffers to match. */
  setResScale(s: number): void {
    if (s === this.resScale) return;
    this.resScale = s;
    this.resize(this.cssW, this.cssH);
  }

  /** brief zoom-in for big moments */
  punch(z: number, t: number): void {
    this.zoomTarget = z;
    this.punchT = t;
  }

  /** Where the camera wants to be for the current world state. */
  private cameraTarget(world: World, dt: number): CameraState {
    const p = world.s.player;
    const lvl = world.level;
    const halfW = this.viewW / 2;
    const px = p.x + p.w / 2;
    // lookahead leans the view in the running direction
    const lookTarget = p.mode === 'play' ? p.facing * 70 + p.vx * 0.18 : 0;
    this.look += (lookTarget - this.look) * (1 - Math.exp(-2.6 * dt));
    let x = px + this.look - this.biasX * this.viewW;
    const a = lvl.arena;
    const inArena = lvl.bosses.length > 0 && (world.s.arenaActive || (px > a.x0 - 40 && px < a.x1 && !world.s.arenaCleared));
    if (inArena) {
      const aw = a.x1 - a.x0 + 56;
      if (this.viewW >= aw) x = (a.x0 + a.x1) / 2;
      else x = Math.min(a.x1 + 28 - halfW, Math.max(a.x0 - 28 + halfW, x));
    }
    // never show past the ends of the level
    x = Math.min(lvl.length - halfW, Math.max(halfW, x));
    // Vooo sits a little below the middle wherever he is, as he does on the ground at the start, so
    // there is room above to see a jump and the ground never fills the screen on high routes
    const fallLean = p.mode === 'play' && !p.grounded && p.vy < -300 ? Math.max(-170, (p.vy + 300) * 0.22) : 0;
    this.lookY += (fallLean - this.lookY) * (1 - Math.exp(-3 * dt));
    let y = Math.max(CAMERA_REST_Y, p.y + 95 + this.lookY);
    if (inArena) {
      // a guardian that swims or leaps far below or above stays in shot along with Vooo
      const b = world.s.bosses.find((o) => o.mode !== 'dead' && o.mode !== 'sleep');
      y = Math.max(CAMERA_REST_Y, frameBoth(y, this.viewH, p, b ?? null));
    }
    if (p.mode === 'dead') y = this.cam.y;
    // keep the floor in shot on tall (portrait) screens
    y = Math.max(y, -110 + this.viewH / 2);
    return { x, y };
  }

  snapCamera(): void {
    if (!this.world) return;
    this.look = this.world.s.player.facing * 70;
    this.lookY = 0;
    const t = this.cameraTarget(this.world, 1);
    this.cam.x = t.x;
    this.cam.y = t.y;
    this.applyCamera();
  }

  private applyCamera(sx = 0, sy = 0, rot = 0): void {
    const c = this.camera;
    const hw = this.viewW / 2 / this.zoom;
    const hh = this.viewH / 2 / this.zoom;
    c.left = -hw;
    c.right = hw;
    c.top = hh;
    c.bottom = -hh;
    c.position.set(this.cam.x + sx, this.cam.y + sy, 100);
    c.rotation.z = rot;
    c.updateProjectionMatrix();
  }

  private applyGrade(on = true): void {
    const u = this.finish.uniforms;
    const look = LOOKS[this.theme.id];
    u.uGrade.value = on ? 1 : 0;
    u.uLift.value.set(look.lift);
    u.uGain.value.set(look.gain);
    u.uContrast.value = look.contrast;
    u.uSat.value = on ? look.saturation : 1.06;
  }

  /** Feed the dark: Vooo's own glow, the creatures that make light, shots, checkpoints and the goal. */
  private updateLights(world: World, vw: number, vh: number): void {
    const u = this.finish.uniforms;
    const dark = this.theme.darkness ?? 0;
    u.uDark.value = dark;
    if (!dark) return;
    const lights = u.uLights.value as THREE.Vector4[];
    const x0 = this.cam.x - vw / 2;
    const y0 = this.cam.y - vh / 2;
    let n = 0;
    const add = (x: number, y: number, r: number, k: number) => {
      if (n >= lights.length) return;
      if (x < x0 - r || x > x0 + vw + r || y < y0 - r || y > y0 + vh + r) return;
      lights[n++].set((x - x0) / vw, (y - y0) / vh, r / vh, k);
    };
    const p = world.s.player;
    const [px, py] = this.interp.get('p', p.x, p.y);
    add(px + p.w / 2, py + p.h / 2, 330, 1);
    for (const e of world.s.enemies) {
      const L = ENEMY_LIGHT[e.kind];
      if (!L || !e.alive) continue;
      const flare = e.mode === 'windup' ? 1.5 : 1;
      add(e.x + e.w / 2 + L.x * e.dir, e.y + L.y, L.r * 1.6 * flare, 0.9);
    }
    for (const b of world.s.bosses) if (b.mode !== 'dead' && b.mode !== 'sleep') add(b.x + b.w / 2, b.y + b.h / 2, 300, 0.75);
    for (const pr of world.s.projectiles) if (!pr.dead && pr.kind === 'snap') add(pr.x + pr.w / 2, pr.y + pr.h / 2, 110, 0.8);
    for (const c of world.level.checkpoints) add(c.x, c.y + 40, 220, 0.85);
    add(world.level.goal.x, world.level.goal.y + 60, 320, 1);
    while (n < lights.length) lights[n++].set(0, 0, 0, 0);
  }

  render(world: World, dt: number, paused = false): void {
    if (!this.backdrop || !this.level || !this.actors || !this.fx) return;
    const rdt = paused ? 0 : Math.min(dt, 1 / 20);
    this.time += rdt;
    const t = this.time;

    // camera follow
    const target = this.camOverride ?? this.cameraTarget(world, rdt);
    const kx = 1 - Math.exp(-7 * rdt);
    const ky = 1 - Math.exp(-(target.y > this.cam.y ? 4.5 : 3) * rdt);
    this.cam.x += (target.x - this.cam.x) * kx;
    this.cam.y += (target.y - this.cam.y) * ky;
    if (this.punchT > 0) {
      this.punchT -= rdt;
      if (this.punchT <= 0) this.zoomTarget = 1;
    }
    this.zoom += (this.zoomTarget - this.zoom) * (1 - Math.exp(-8 * rdt));
    const tr = this.fx.shake * this.fx.shake;
    const n = (k: number) => Math.sin(t * 47 * k + this.shakeSeed * k) * 0.6 + Math.sin(t * 83 * k + 1.7 * k) * 0.4;
    this.applyCamera(n(1) * 16 * tr, n(1.37) * 12 * tr, n(0.71) * 0.012 * tr);

    const vw = this.viewW / this.zoom;
    const vh = this.viewH / this.zoom;
    // the foreground clears around Vooo's middle
    this.backdrop.focus.x = world.s.player.x + world.s.player.w / 2;
    this.backdrop.focus.y = world.s.player.y + world.s.player.h / 2;
    this.backdrop.update(this.cam.x, this.cam.y, vw + 40, vh + 40, t, rdt, this.fx.ambient);
    this.level.update(world, t, rdt, this.interp);
    this.actors.update(world, this.interp, rdt, t, this.fx);
    this.fx.update(rdt);
    this.updateLights(world, vw, vh);

    const fl = this.fx.flash;
    this.finish.uniforms.uFlash.value.set(this.fx.flashColor.r, this.fx.flashColor.g, this.fx.flashColor.b, Math.min(0.85, fl * fl));
    this.finish.uniforms.uTime.value = t % 100;
    this.gl.info.reset();
    this.composer.render(rdt);
  }

  /**
   * Draw another scene (the overworld) through the same post chain: restrained bloom, vignette
   * and grading, so the map and the levels look like one game.
   */
  renderScene(scene: THREE.Scene, camera: THREE.Camera, bloom = 0.32, vignette = 0.34): void {
    this.renderPass.scene = scene;
    this.renderPass.camera = camera;
    this.bloom.strength = bloom;
    this.finish.uniforms.uVignette.value = vignette;
    this.finish.uniforms.uFlash.value.set(1, 1, 1, 0);
    this.applyGrade(false);
    this.gl.info.reset();
    this.composer.render();
    this.renderPass.scene = this.scene;
    this.renderPass.camera = this.camera;
    this.bloom.strength = this.theme.bloom;
    this.finish.uniforms.uVignette.value = this.theme.vignette;
    this.applyGrade();
  }

  /** Upload a scene's textures and compile its shaders ahead of its first frame. */
  prewarmScene(scene: THREE.Scene, camera: THREE.Camera): void {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (m?.map) this.gl.initTexture(m.map);
    });
    this.gl.compile(scene, camera);
  }

  /** Read back a pixel region for tests (requires a render first). */
  stats(): { draws: number; tris: number; textures: number } {
    const i = this.gl.info;
    return { draws: i.render.calls, tris: i.render.triangles, textures: i.memory.textures };
  }
}
