// The living world map: an animated ocean shader under the painted islands, drifting clouds and
// their shadows, the smoking volcano and factory, Berry Island's waterfall, floating sky islands,
// the deep whirlpool, the golden rift, world markers, and Vooo walking the trails between worlds.
import * as THREE from 'three';
import { Sprite2D, TextureCache, canvasTexture } from '../render/sprite';
import { paintGlow, paintShadow } from '../render/art/props';
import { HeroView } from '../render/actors';
import { linear, makeCanvas, radial, ellipse, starPath, heartPath } from '../render/paint';
import { makeRng } from '../sim/rng';
import { MAP_H, MAP_W, PATHS, WORLDS, pathLength, pathPoint, type WorldNode } from './layout';
import { paintLand, paintShallows } from './paint-map';

export type NodeState = 'locked' | 'open' | 'done' | 'soon';

export interface NodeInfo {
  state: NodeState;
  container: boolean;
  item: boolean;
}

/** map (canvas, y down) to world (y up) */
const wx = (x: number) => x;
const wy = (y: number) => MAP_H - y;

const OCEAN_VERT = /* glsl */ `
  varying vec2 vWorld;
  varying vec2 vClip;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xy;
    gl_Position = projectionMatrix * viewMatrix * w;
    vClip = gl_Position.xy / gl_Position.w;
  }`;

const OCEAN_FRAG = /* glsl */ `
  uniform sampler2D uShallow;
  uniform float uTime;
  uniform vec2 uMap;
  varying vec2 vWorld;
  varying vec2 vClip;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  void main() {
    vec2 uv = vWorld / uMap;
    float d = 0.0;
    if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) d = texture2D(uShallow, uv).r;
    // The islands float in a sky: turquoise shallows cling to each coast, deepen through
    // sea-glass blue, and open out into slate-blue air with drifting cloud and the sun's warmth
    // in the upper right of the view (art bible map mockup, 2026-12-13).
    vec3 shallow = vec3(0.40, 0.82, 0.78);
    vec3 mid = vec3(0.22, 0.62, 0.68);
    vec3 deep = vec3(0.2, 0.46, 0.58);
    vec3 air = vec3(0.22, 0.43, 0.55);
    vec3 warm = vec3(0.92, 0.84, 0.62);
    float sun = smoothstep(0.2, 1.7, vClip.x * 0.75 + vClip.y * 0.6 + 0.35);
    vec3 skyc = mix(air, warm, sun * 0.9);
    vec3 col = mix(skyc, deep, smoothstep(0.0, 0.08, d));
    col = mix(col, mid, smoothstep(0.06, 0.3, d));
    col = mix(col, shallow, smoothstep(0.3, 0.75, d));
    vec2 p = vWorld * 0.0025;
    float n = noise(p + vec2(uTime * 0.03, uTime * 0.02)) * 0.6 + noise(p * 2.1 - vec2(uTime * 0.025, 0.0)) * 0.4;
    // cumulus in the open air: billowy fbm, cut with a firm edge, lit from the upper right
    // (sampled again a step toward the sun: where the cloud thins that way, it catches light)
    vec2 c = vWorld * vec2(0.0034, 0.0048) + vec2(uTime * 0.02, uTime * 0.006);
    float cl = noise(c) * 0.5 + noise(c * 2.03 + 3.1) * 0.27 + noise(c * 4.1 + 7.7) * 0.14 + noise(c * 8.3) * 0.09;
    vec2 c2 = c + vec2(0.05, 0.05);
    float cl2 = noise(c2) * 0.5 + noise(c2 * 2.03 + 3.1) * 0.27 + noise(c2 * 4.1 + 7.7) * 0.14 + noise(c2 * 8.3) * 0.09;
    float open = 1.0 - smoothstep(0.01, 0.12, d);
    float cloud = smoothstep(0.58, 0.61, cl) * open;
    float lit = clamp((cl - cl2) * 9.0 + 0.5, 0.0, 1.0);
    vec3 cshade = mix(vec3(0.6, 0.7, 0.82), vec3(0.88, 0.8, 0.7), sun);
    vec3 clit = mix(vec3(1.0, 0.98, 0.93), vec3(1.0, 0.95, 0.8), sun);
    vec3 cloudc = mix(cshade, clit, smoothstep(0.35, 0.6, lit));
    // a darker cast shadow on the air just below each cloud
    float under = smoothstep(0.56, 0.61, noise((c - vec2(0.0, 0.03))) * 0.5 + noise((c - vec2(0.0, 0.03)) * 2.03 + 3.1) * 0.27 + 0.23) * open;
    col = mix(col, col * 0.84, under * (1.0 - cloud) * 0.6);
    col = mix(col, cloudc, cloud * 0.95);
    // gentle swell and ripples on the water near the islands
    col += (n - 0.5) * 0.05 * d;
    float rip = sin(vWorld.x * 0.035 + vWorld.y * 0.02 + uTime * 0.8 + n * 5.0) * sin(vWorld.y * 0.05 - uTime * 0.5 + n * 3.0);
    col += vec3(0.7, 0.95, 1.0) * smoothstep(0.55, 1.0, rip) * 0.06 * smoothstep(0.1, 0.4, d);
    vec2 q = vWorld * 0.11;
    float g = noise(q + vec2(uTime * 0.9, uTime * 0.35)) * noise(q * 1.37 - vec2(uTime * 0.45, uTime * 0.8));
    col += vec3(0.9, 1.0, 1.0) * smoothstep(0.62, 0.8, g) * 0.25 * smoothstep(0.3, 0.8, d);
    float shore = smoothstep(0.55, 0.85, d) * (1.0 - smoothstep(0.93, 0.99, d));
    float waves = sin(d * 46.0 - uTime * 1.6 + noise(vWorld * 0.01) * 6.0);
    col += vec3(0.95, 1.0, 1.0) * shore * smoothstep(0.75, 1.0, waves) * 0.4;
    gl_FragColor = vec4(col, 1.0);
  }`;

export class Overworld {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-480, 480, 270, -270, -500, 500);
  readonly cache = new TextureCache();
  private oceanMat: THREE.ShaderMaterial;
  private time = 0;
  viewW = 960;
  viewH = 540;
  /** extra zoom: 1 = map view, < 1 shows more */
  zoom = 1;
  cam = { x: 600, y: 600 };
  private camTarget = { x: 600, y: 600 };
  private hero: MapHero;
  private markers: { node: WorldNode; root: THREE.Group; ring: Sprite2D; glow: Sprite2D; disc: Sprite2D; lock: Sprite2D; flag: Sprite2D; heart: Sprite2D; label: Sprite2D }[] = [];
  private anims: ((t: number, dt: number) => void)[] = [];
  /** world Vooo stands on, or is walking from */
  node = 1;
  private walk: { path: number; u: number; dir: 1 | -1; len: number; target: number } | null = null;
  private queue: number[] = [];
  private states: NodeInfo[] = [];
  /** Title mode: the camera drifts across the map on its own. */
  drift = false;
  onArrive: ((node: number) => void) | null = null;
  onStep: (() => void) | null = null;
  private owned: THREE.Mesh[] = [];

  constructor(low = false) {
    const g = this.scene;
    // ---- ocean
    const shallow = canvasTexture(paintShallows(0.25));
    shallow.minFilter = THREE.LinearFilter;
    shallow.generateMipmaps = false;
    this.oceanMat = new THREE.ShaderMaterial({
      uniforms: { uShallow: { value: shallow }, uTime: { value: 0 }, uMap: { value: new THREE.Vector2(MAP_W, MAP_H) } },
      vertexShader: OCEAN_VERT,
      fragmentShader: OCEAN_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(MAP_W * 3, MAP_H * 3), this.oceanMat);
    ocean.position.set(MAP_W / 2, MAP_H / 2, -10);
    g.add(ocean);
    this.owned.push(ocean);

    // ---- painted land
    // (painted denser on high-density screens, where 0.8 texels per unit would be visibly upscaled;
    // it costs ~50 ms once, when the map is built)
    const dense = (globalThis.devicePixelRatio ?? 1) >= 1.5;
    const landTex = canvasTexture(paintLand(low ? 0.5 : dense ? 1 : 0.8));
    const land = new THREE.Mesh(
      new THREE.PlaneGeometry(MAP_W, MAP_H),
      new THREE.MeshBasicMaterial({ map: landTex, transparent: true, depthTest: false, depthWrite: false }),
    );
    land.position.set(MAP_W / 2, MAP_H / 2, 0);
    g.add(land);
    this.owned.push(land);
    this.cache.get('land', () => landTex.image as HTMLCanvasElement);

    const glowTex = this.cache.get('glow', paintGlow);
    this.buildLandmarks(glowTex);
    this.buildMarkers(glowTex);
    this.hero = new MapHero(this.cache);
    g.add(this.hero.root);
    this.buildClouds();
    this.placeHero(1);
  }

  // ------------------------------------------------------------------ landmarks

  private buildLandmarks(glowTex: THREE.Texture): void {
    const g = this.scene;
    const rng = makeRng(99);
    const puffTex = this.cache.get('puff', paintPuff);

    // volcano: crater glow and rising smoke
    const crater = new Sprite2D(glowTex, 160, 110, { additive: true, color: new THREE.Color('#ff7a2a') });
    crater.position.set(wx(470), wy(588), 2);
    g.add(crater);
    this.anims.push((t) => (crater.opacity = 0.55 + 0.25 * Math.sin(t * 2.3) + 0.1 * Math.sin(t * 7.1)));
    this.smoke(450, 555, 7, '#6a5a66', 1.4, 34, rng, puffTex);
    // factory chimneys
    this.smoke(1641, 345, 5, '#c8c0b8', 1.0, 22, rng, puffTex);
    this.smoke(1751, 345, 5, '#d8d0c8', 1.0, 22, rng, puffTex);

    // Berry Island waterfall: a scrolling strip with mist where it meets the sea
    const fallTex = this.cache.get('fall', paintFallStrip, true);
    fallTex.wrapT = THREE.RepeatWrapping;
    const fall = new Sprite2D(fallTex, 46, 96, { pivot: [0.5, 1] });
    fall.position.set(wx(690), wy(1312), 3);
    g.add(fall);
    this.anims.push((_t, dt) => (fallTex.offset.y += dt * 1.6));
    for (let i = 0; i < 4; i++) {
      const mist = new Sprite2D(puffTex, 40, 30, { color: '#ffffff', opacity: 0.6 });
      g.add(mist);
      const ph = i / 4;
      this.anims.push((t) => {
        const u = (t * 0.6 + ph) % 1;
        mist.position.set(wx(690 + (i - 1.5) * 14), wy(1412) + u * 20, 3.1);
        mist.scale.setScalar(0.6 + u * 0.8);
        mist.opacity = 0.7 * (1 - u);
      });
    }

    // Cherry Sky: floating islands that bob, with shadows on the sea below
    const skyTex = this.cache.get('sky-isle', paintSkyIsland);
    const shTex = this.cache.get('shadow', paintShadow);
    for (const [x, y, s, ph] of [[1080, 400, 1, 0], [930, 300, 0.6, 1.7], [1240, 300, 0.7, 3.1], [1260, 470, 0.45, 4.2]] as [number, number, number, number][]) {
      const sh = new Sprite2D(shTex, 190 * s, 50 * s, { opacity: 0.45 });
      sh.position.set(wx(x + 30), wy(y + 150 * s), 1);
      const isl = new Sprite2D(skyTex, 220 * s, 170 * s);
      g.add(sh, isl);
      this.anims.push((t) => {
        const b = Math.sin(t * 0.9 + ph) * 7 * s;
        isl.position.set(wx(x), wy(y) + b, 4);
        sh.scale.setScalar(1 - b / 90);
      });
    }
    // cloud steps along the sky route
    for (const pi of [1, 2]) {
      for (let k = 1; k < 9; k++) {
        const [x, y] = pathPoint(PATHS[pi], k / 9);
        const c = new Sprite2D(puffTex, 46, 30, { color: '#ffffff' });
        g.add(c);
        const ph = k * 0.7 + pi;
        this.anims.push((t) => c.position.set(wx(x), wy(y) + Math.sin(t * 1.4 + ph) * 2.5, 3));
      }
    }

    // Challenger Deep: a slow whirlpool with blue-green lights
    const whirlTex = this.cache.get('whirl', paintWhirl);
    const whirl = new Sprite2D(whirlTex, 300, 300, { opacity: 0.85 });
    whirl.position.set(wx(1080), wy(1700), 0.5);
    g.add(whirl);
    this.anims.push((t) => (whirl.rotation.z = -t * 0.35));
    for (let i = 0; i < 14; i++) {
      const dot = new Sprite2D(glowTex, 14, 14, { additive: true, color: new THREE.Color(i % 2 ? '#4af0d0' : '#5aa8ff') });
      g.add(dot);
      const r = 40 + rng() * 110;
      const a0 = rng() * 6.28;
      const sp = 0.2 + rng() * 0.3;
      this.anims.push((t) => {
        const a = a0 - t * sp;
        dot.position.set(wx(1080 + Math.cos(a) * r), wy(1700 + Math.sin(a) * r * 0.55), 0.6);
        dot.opacity = 0.5 + 0.5 * Math.sin(t * 2 + a0);
      });
    }

    // the Memory Rift: a golden swirl of light on the central island
    const riftTex = this.cache.get('rift', paintRiftSwirl);
    for (const [s, sp, c] of [[220, 0.25, '#ffd27a'], [160, -0.4, '#ffb0e0'], [110, 0.7, '#fff4c8']] as [number, number, string][]) {
      const sw = new Sprite2D(riftTex, s, s * 0.5, { additive: true, color: new THREE.Color(c) });
      sw.position.set(wx(1500), wy(1080), 2.5);
      g.add(sw);
      this.anims.push((t) => {
        sw.rotation.z = t * sp;
        sw.opacity = 0.65 + 0.2 * Math.sin(t * 1.3 + s);
      });
    }
    for (let i = 0; i < 16; i++) {
      const sp = new Sprite2D(glowTex, 12, 12, { additive: true, color: new THREE.Color('#ffe8a0') });
      g.add(sp);
      const ox = (rng() - 0.5) * 140;
      const ph = rng();
      this.anims.push((t) => {
        const u = (t * 0.25 + ph) % 1;
        sp.position.set(wx(1500 + ox + Math.sin(t + ph * 6) * 8), wy(1080) + u * 120, 2.6);
        sp.opacity = Math.sin(u * Math.PI);
      });
    }

    // Bubble Bottom Bay: bubbles rising in the lagoon
    for (let i = 0; i < 12; i++) {
      const b = new Sprite2D(this.cache.get('bub', paintBubbleDot), 10, 10);
      g.add(b);
      const ox = 1640 + rng() * 240;
      const oy = 1600 + rng() * 120;
      const ph = rng();
      this.anims.push((t) => {
        const u = (t * 0.4 + ph) % 1;
        b.position.set(wx(ox + Math.sin(t * 2 + ph * 9) * 4), wy(oy) + u * 26, 1.5);
        b.opacity = Math.sin(u * Math.PI) * 0.9;
      });
    }

    // fireflies over Berry Island and the Grape Jungle
    for (const [cx, cy, col, n] of [[560, 1480, '#d8ff8a', 14], [2440, 470, '#e0b0ff', 16]] as [number, number, string, number][]) {
      for (let i = 0; i < n; i++) {
        const f = new Sprite2D(glowTex, 12, 12, { additive: true, color: new THREE.Color(col) });
        g.add(f);
        const ox = (rng() - 0.5) * 420;
        const oy = (rng() - 0.5) * 260;
        const ph = rng() * 6;
        this.anims.push((t) => {
          f.position.set(wx(cx + ox + Math.sin(t * 0.7 + ph) * 18), wy(cy + oy + Math.cos(t * 0.9 + ph) * 12), 6);
          f.opacity = Math.max(0, Math.sin(t * 1.7 + ph)) * 0.9;
        });
      }
    }
  }

  private smoke(x: number, y: number, n: number, color: string, size: number, rise: number, rng: () => number, tex: THREE.Texture): void {
    for (let i = 0; i < n; i++) {
      const p = new Sprite2D(tex, 36 * size, 28 * size, { color });
      this.scene.add(p);
      const ph = i / n + rng() * 0.05;
      this.anims.push((t) => {
        const u = (t * 0.12 + ph) % 1;
        p.position.set(wx(x) + u * 50 * size + Math.sin(t + i) * 5, wy(y) + u * rise * 4, 5);
        p.scale.setScalar(0.5 + u * 1.6);
        p.opacity = Math.min(1, u * 5) * (1 - u) * 0.85;
      });
    }
  }

  private buildClouds(): void {
    const tex = this.cache.get('cloud', paintBigCloud);
    const shTex = this.cache.get('cloud-shadow', paintCloudShadow);
    const rng = makeRng(7);
    for (let i = 0; i < 7; i++) {
      const s = 0.8 + rng() * 0.6;
      const cloud = new Sprite2D(tex, 300 * s, 150 * s, { opacity: 0.95 });
      const sh = new Sprite2D(shTex, 300 * s, 140 * s, { opacity: 0.22 });
      this.scene.add(sh, cloud);
      const y0 = 150 + rng() * (MAP_H - 300);
      const x0 = rng() * (MAP_W + 800);
      const sp = 9 + rng() * 10;
      this.anims.push((t) => {
        const x = ((x0 + t * sp) % (MAP_W + 800)) - 400;
        cloud.position.set(wx(x), wy(y0), 20);
        sh.position.set(wx(x + 90), wy(y0 + 130), 1.8);
        // foreground clouds never hide Vooo: they thin out as they pass over him
        const hp = this.hero.at;
        const d = Math.hypot((cloud.position.x - hp.x) / 220, (cloud.position.y - hp.y - 30) / 120);
        cloud.opacity = 0.95 * Math.min(1, Math.max(0.15, (d - 0.5) / 0.9));
      });
    }
  }

  // ------------------------------------------------------------------ world markers

  private buildMarkers(glowTex: THREE.Texture): void {
    const discTex = this.cache.get('node-disc', paintNodeDisc);
    const ringTex = this.cache.get('node-ring', paintNodeRing);
    const lockTex = this.cache.get('node-lock', paintLock);
    const flagTex = this.cache.get('node-flag', paintFlag);
    const heartTex = this.cache.get('node-heart', paintMiniHeart);
    for (const node of WORLDS) {
      const root = new THREE.Group();
      root.position.set(wx(node.x), wy(node.y), 8);
      const glow = new Sprite2D(glowTex, 130, 90, { additive: true, color: new THREE.Color('#ffd37a') });
      const ring = new Sprite2D(ringTex, 76, 46);
      const disc = new Sprite2D(discTex, 64, 40);
      const label = new Sprite2D(this.cache.get('num-' + node.id, () => paintNumber(node.id)), 26, 26);
      label.position.set(0, 2, 0.1);
      const lock = new Sprite2D(lockTex, 22, 26);
      lock.position.set(0, 4, 0.2);
      const flag = new Sprite2D(flagTex, 34, 44, { pivot: [0.15, 0] });
      flag.position.set(18, 4, 0.3);
      const heart = new Sprite2D(heartTex, 18, 17);
      heart.position.set(-24, 14, 0.3);
      root.add(glow, ring, disc, label, lock, flag, heart);
      this.scene.add(root);
      this.markers.push({ node, root, ring, glow, disc, lock, flag, heart, label });
    }
  }

  /** Update which worlds are open, cleared and rewarded. */
  setStates(states: NodeInfo[]): void {
    this.states = states;
    for (const m of this.markers) {
      const s = states[m.node.id - 1] ?? { state: 'locked', container: false, item: false };
      const closed = s.state === 'locked' || s.state === 'soon';
      m.lock.visible = closed;
      m.label.visible = !closed;
      m.flag.visible = s.state === 'done';
      m.heart.visible = s.container;
      m.disc.material.color.set(closed ? 0x8a8aa0 : 0xffffff);
      m.ring.visible = !closed;
      m.glow.visible = s.state === 'open';
    }
  }

  /** A burst of light on a world that has just opened. */
  celebrate(id: number): void {
    const m = this.markers.find((k) => k.node.id === id);
    if (!m) return;
    let t = 0;
    const burst = new Sprite2D(this.cache.get('glow', paintGlow), 300, 210, { additive: true, color: new THREE.Color('#fff0b0') });
    burst.position.copy(m.root.position);
    burst.position.z = 9;
    this.scene.add(burst);
    const fn = (_t: number, dt: number) => {
      t += dt;
      const u = Math.min(1, t / 1.6);
      burst.scale.setScalar(0.3 + u * 1.4);
      burst.opacity = 1 - u;
      if (u >= 1) {
        this.scene.remove(burst);
        burst.material.dispose();
        this.anims.splice(this.anims.indexOf(fn), 1);
      }
    };
    this.anims.push(fn);
  }

  canEnter(id: number): boolean {
    const s = this.states[id - 1]?.state;
    return s === 'open' || s === 'done';
  }

  // ------------------------------------------------------------------ walking

  placeHero(id: number): void {
    this.node = id;
    this.walk = null;
    this.queue = [];
    const n = WORLDS[id - 1];
    this.hero.set(wx(n.x), wy(n.y));
    this.camTarget = { x: wx(n.x), y: wy(n.y) };
    this.cam = { ...this.camTarget };
  }

  get walking(): boolean {
    return !!this.walk;
  }

  /** The world Vooo will stand on when his current walk ends. */
  get walkTarget(): number {
    return this.queue.length ? this.queue[this.queue.length - 1] : this.walk ? this.walk.target : this.node;
  }

  /** Walk to world `id` through every world in between (only through open ones). */
  goTo(id: number): boolean {
    if (id === this.node && !this.walk) return false;
    if (!this.canEnter(id)) return false;
    const from = this.walk ? this.walk.target : this.node;
    const step = id > from ? 1 : -1;
    const q: number[] = [];
    for (let k = from + step; step > 0 ? k <= id : k >= id; k += step) {
      if (!this.canEnter(k)) return false;
      q.push(k);
    }
    this.queue = q;
    if (!this.walk) this.nextLeg();
    return true;
  }

  private nextLeg(): void {
    const target = this.queue.shift();
    if (target === undefined) {
      this.walk = null;
      return;
    }
    const forward = target > this.node;
    const path = Math.min(target, this.node) - 1;
    this.walk = { path, u: forward ? 0 : 1, dir: forward ? 1 : -1, len: pathLength(PATHS[path]), target };
  }

  // ------------------------------------------------------------------ frame

  resize(w: number, h: number): void {
    const aspect = w / Math.max(1, h);
    let vh = 720;
    let vw = vh * aspect;
    if (vw < 900) {
      vw = 900;
      vh = vw / aspect;
    }
    this.viewW = vw;
    this.viewH = vh;
  }

  update(dt: number): void {
    this.time += dt;
    const t = this.time;
    this.oceanMat.uniforms.uTime.value = t;
    for (let i = this.anims.length - 1; i >= 0; i--) this.anims[i](t, dt);

    // walking
    if (this.walk) {
      const wk = this.walk;
      // (brisk, but slow enough to see him walk: playtest, 1100 overshot to the next island too fast)
      const speed = 715;
      wk.u += (wk.dir * speed * dt) / wk.len;
      const done = wk.dir > 0 ? wk.u >= 1 : wk.u <= 0;
      const u = Math.max(0, Math.min(1, wk.u));
      const [x, y] = pathPoint(PATHS[wk.path], u);
      const [x2] = pathPoint(PATHS[wk.path], Math.max(0, Math.min(1, u + wk.dir * 0.01)));
      this.hero.set(wx(x), wy(y));
      this.hero.facing = x2 >= x ? 1 : -1;
      this.hero.walking = true;
      this.hero.stepT += dt;
      if (this.hero.stepT > 0.22) {
        this.hero.stepT = 0;
        this.onStep?.();
      }
      if (done) {
        this.node = wk.target;
        this.walk = null;
        this.nextLeg();
        if (!this.walk) {
          this.hero.walking = false;
          this.onArrive?.(this.node);
        }
      }
    }
    this.hero.update(dt, t);

    // markers
    for (const m of this.markers) {
      const here = m.node.id === this.node && !this.walk;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + m.node.id);
      m.glow.opacity = 0.35 + 0.35 * pulse;
      m.ring.scale.setScalar(here ? 1.12 + 0.05 * Math.sin(t * 5) : 1);
      m.flag.rotation.z = Math.sin(t * 2.4 + m.node.id) * 0.06;
    }

    // camera follows Vooo (or drifts on the title screen)
    if (this.drift) {
      this.camTarget.x = MAP_W / 2 + Math.sin(t * 0.05) * MAP_W * 0.28;
      this.camTarget.y = MAP_H / 2 + Math.cos(t * 0.07) * MAP_H * 0.18;
    } else {
      this.camTarget.x = this.hero.at.x;
      this.camTarget.y = this.hero.at.y - 40;
    }
    const k = 1 - Math.exp(-(this.drift ? 0.6 : 3.2) * dt);
    this.cam.x += (this.camTarget.x - this.cam.x) * k;
    this.cam.y += (this.camTarget.y - this.cam.y) * k;
    const hw = this.viewW / 2 / this.zoom;
    const hh = this.viewH / 2 / this.zoom;
    const cx = Math.min(MAP_W + 60 - hw, Math.max(hw - 60, this.cam.x));
    const cy = Math.min(MAP_H + 60 - hh, Math.max(hh - 60, this.cam.y));
    const c = this.camera;
    c.left = -hw;
    c.right = hw;
    c.top = hh;
    c.bottom = -hh;
    c.position.set(cx, cy, 100);
    c.updateProjectionMatrix();
  }

  /** Screen point (CSS px) to the world id under it, if any. */
  pick(px: number, py: number, w: number, h: number): number | null {
    const c = this.camera;
    const x = c.position.x + c.left + (px / w) * (c.right - c.left);
    const y = c.position.y + c.top - (py / h) * (c.top - c.bottom);
    for (const m of this.markers) {
      if (Math.hypot(m.root.position.x - x, (m.root.position.y - y) * 1.4) < 46) return m.node.id;
    }
    return null;
  }

  /** Where world `id` sits on screen, as a fraction of the view (for the UI card arrow). */
  heroScreen(): [number, number] {
    const c = this.camera;
    const p = this.hero.at;
    return [(p.x - c.position.x - c.left) / (c.right - c.left), (c.position.y + c.top - p.y) / (c.top - c.bottom)];
  }

  dispose(): void {
    // sprites share one unit quad; only the big planes own their geometry
    for (const o of this.owned) o.geometry.dispose();
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      m?.dispose();
    });
    (this.oceanMat.uniforms.uShallow.value as THREE.Texture).dispose();
    this.cache.dispose();
  }
}

// ============================================================================ Vooo on the map

class MapHero {
  // the very same Vooo as in the levels (HeroView), walked by a stand-in player on an empty world
  readonly root = new THREE.Group();
  private view: HeroView;
  private p = {
    x: 0, y: 0, w: 34, h: 58, vx: 0, vy: 0, facing: 1 as 1 | -1, grounded: true, mode: 'play',
    swimming: false, stun: 0, strokeCd: 0, jumps: 0, invuln: 0, inSyrup: false, guard: false,
  };
  private world = {
    s: { player: this.p, cutscene: null, swingT: 0, ember: 0, bubble: false, abilities: { sword: false, shield: false } },
    collidersNear: () => [],
  };
  private ip = { get: (_k: string, x: number, y: number) => [x, y] };
  private fx = { dust: () => {}, sparkle: () => {} };
  private shadow: Sprite2D;
  facing: 1 | -1 = 1;
  walking = false;
  stepT = 0;

  constructor(cache: TextureCache) {
    this.view = new HeroView(cache);
    this.shadow = new Sprite2D(cache.get('shadow', paintShadow), 40, 11, { opacity: 0.7 });
    this.view.shadow.visible = false;
    // (the parts are placed in world units relative to this group, which sits above the map)
    this.root.add(this.shadow, this.view.cape, this.view.root);
    this.root.position.z = 12;
  }

  /** where Vooo stands, as a position in the scene */
  get at(): THREE.Vector3 {
    return new THREE.Vector3(this.p.x + this.p.w / 2, this.p.y, this.root.position.z);
  }

  set(x: number, y: number): void {
    this.p.x = x - this.p.w / 2;
    this.p.y = y;
    this.shadow.position.set(x, y, -0.1);
  }

  update(dt: number, _t: number): void {
    this.p.facing = this.facing;
    this.p.vx = this.walking ? this.facing * 300 : 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.view.update(this.world as any, this.ip as any, dt, _t, this.fx as any);
  }
}

// ============================================================================ painters

function paintPuff(): HTMLCanvasElement {
  // a small cumulus (smoke, mist and the cloud steps of the sky route; tinted when drawn): soft-edged
  // lobes, lit on their upper left, a cool grey belly where they turn away
  const { canvas, ctx } = makeCanvas(192, 144);
  ctx.scale(2, 2);
  const lobes: [number, number, number][] = [[32, 42, 17], [50, 32, 20], [67, 41, 16], [47, 47, 18], [40, 30, 12], [60, 26, 11]];
  for (const [x, y, r] of lobes) {
    ctx.fillStyle = radial(ctx, x, y, 0, r + 3, [[0, 'rgba(255,255,255,0.97)'], [0.72, 'rgba(255,255,255,0.88)'], [1, 'rgba(255,255,255,0)']]);
    ctx.beginPath();
    ctx.arc(x, y, r + 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = linear(ctx, 26, 14, 64, 66, [[0, '#ffffff'], [0.5, '#f0f0f2'], [1, '#b4b8c4']]);
  ctx.fillRect(0, 0, 96, 72);
  // a cream crown on the lobes that face the light
  for (const [x, y, r] of lobes.slice(1, 2).concat(lobes.slice(4))) {
    ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.35, 0, r * 0.7, [[0, 'rgba(255,252,240,0.9)'], [1, 'rgba(255,252,240,0)']]);
    ctx.fillRect(0, 0, 96, 72);
  }
  return canvas;
}

function paintBigCloud(): HTMLCanvasElement {
  // a cumulus in the art bible's tone steps, lit from the map's upper right: a cool shaded belly,
  // the body, and cream caps on each puff toward the sun; edges feathered only at the very rim
  const { canvas, ctx } = makeCanvas(300, 150);
  const blobs: [number, number, number][] = [[78, 96, 30], [116, 76, 40], [170, 66, 44], [218, 84, 34], [148, 98, 36], [104, 104, 28], [196, 104, 30], [244, 104, 22]];
  const puff = (x: number, y: number, r: number, col: string, edge = 0.82) => {
    ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, col], [edge, col], [1, col.replace(/[\d.]+\)$/, '0)')]]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const [x, y, r] of blobs) puff(x, y + 4, r * 1.05, 'rgba(168,184,204,1)');
  for (const [x, y, r] of blobs) puff(x + r * 0.08, y - r * 0.14, r * 0.9, 'rgba(238,240,238,1)', 0.6);
  for (const [x, y, r] of blobs) puff(x + r * 0.2, y - r * 0.36, r * 0.62, 'rgba(255,250,236,1)', 0.35);
  return canvas;
}

function paintCloudShadow(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(300, 140);
  for (const [x, y, r] of [[100, 74, 46], [150, 68, 52], [200, 74, 46]] as [number, number, number][]) {
    ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, 'rgba(10,20,50,0.7)'], [1, 'rgba(10,20,50,0)']]);
    ctx.fillRect(0, 0, 300, 140);
  }
  return canvas;
}

function paintFallStrip(): HTMLCanvasElement {
  // a strip of falling water that scrolls down and tiles top to bottom: a pale sheet, cooler and
  // thinner at its edges, broken threads of white falling in it (each wrapped at the seam)
  const { canvas, ctx } = makeCanvas(92, 192);
  ctx.scale(2, 2);
  ctx.fillStyle = linear(ctx, 0, 0, 46, 0, [[0, 'rgba(140,215,250,0.35)'], [0.18, 'rgba(200,240,255,0.92)'], [0.5, 'rgba(225,248,255,0.96)'], [0.82, 'rgba(175,228,252,0.92)'], [1, 'rgba(130,200,240,0.35)']]);
  ctx.fillRect(0, 0, 46, 96);
  ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = 3 + ((i * 37) % 40);
    const y = (i * 53) % 96;
    const len = 10 + ((i * 7) % 14);
    ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.85)' : 'rgba(120,190,230,0.5)';
    ctx.lineWidth = i % 3 ? 1.4 : 1;
    for (const dy of [0, -96, 96]) {
      ctx.beginPath();
      ctx.moveTo(x, y + dy);
      ctx.lineTo(x + 0.6, y + dy + len);
      ctx.stroke();
    }
  }
  return canvas;
}

function paintSkyIsland(): HTMLCanvasElement {
  // a floating island of Cherry Sky: a faceted rock keel lit on its left, a lip of turf rolling over
  // the rim, blossom trees in cel tones and a thread of waterfall spilling off the right
  const { canvas, ctx } = makeCanvas(440, 340);
  ctx.scale(2, 2);
  const keel = new Path2D();
  keel.moveTo(16, 70);
  keel.lineTo(40, 108);
  keel.lineTo(62, 122);
  keel.lineTo(84, 150);
  keel.lineTo(110, 168);
  keel.lineTo(134, 146);
  keel.lineTo(160, 128);
  keel.lineTo(184, 100);
  keel.lineTo(204, 70);
  keel.closePath();
  ctx.fillStyle = '#7a6474';
  ctx.fill(keel);
  ctx.save();
  ctx.clip(keel);
  // planes: lit on the left, shaded on the right, darkest under the tip
  const plane = (pts: number[], col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fill();
  };
  plane([10, 66, 72, 66, 92, 118, 110, 170, 30, 110], '#b49aa6');
  plane([72, 66, 120, 66, 112, 120, 110, 170, 92, 118], '#957c8c');
  plane([150, 66, 210, 66, 170, 130, 110, 170, 134, 112], '#5a465e');
  // strata and cracks
  ctx.strokeStyle = 'rgba(60,40,64,0.5)';
  ctx.lineWidth = 1.4;
  for (const [x0, y0, x1, y1] of [[30, 88, 70, 92], [86, 96, 130, 92], [140, 90, 176, 86], [58, 112, 96, 118], [118, 122, 150, 116]]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 2, x1, y1);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,240,240,0.5)';
  for (const [x0, y0, x1, y1] of [[32, 91, 66, 95], [60, 115, 90, 120]]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#3e2c44';
  ctx.stroke(keel);
  // roots dangling from the keel
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 1.6;
  for (const [x, y, l] of [[70, 118, 20], [96, 144, 18], [128, 150, 14], [156, 122, 22]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 4, y + l * 0.5, x - 1, y + l);
    ctx.stroke();
  }
  // the turf: its shaded underside, a fringe of tongues over the rim, then the lit top
  ellipse(ctx, 110, 74, 97, 33);
  ctx.fillStyle = '#2e7a46';
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (0.08 + (0.84 * i) / 15);
    const tx = 110 + Math.cos(a) * 92;
    const ty = 74 + Math.sin(a) * 30;
    ellipse(ctx, tx, ty + 4, 5, 7);
    ctx.fill();
  }
  ellipse(ctx, 108, 68, 95, 31);
  ctx.fillStyle = radial(ctx, 108, 68, 4, 100, [[0, '#b4f490'], [0.6, '#6cc860'], [1, '#3fa85a']], 80, 52);
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#1e5a34';
  ellipse(ctx, 110, 74, 97, 33);
  ctx.stroke();
  // blossom trees: a trunk lit on its left, a crown of puffs in three tones, red berries
  for (const [x, y, s] of [[70, 60, 1], [140, 52, 1.2], [110, 80, 0.8]] as [number, number, number][]) {
    ellipse(ctx, x + 4, y + 1, 12 * s, 3.5 * s);
    ctx.fillStyle = 'rgba(20,60,30,0.35)';
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 2.4, y - 15 * s, 4.8, 15 * s);
    ctx.fillStyle = '#9a6a42';
    ctx.fillRect(x - 2.4, y - 15 * s, 1.6, 15 * s);
    const puffs: [number, number, number][] = [[-9, -22, 8], [8, -22, 8.5], [0, -30, 9], [-3, -19, 9], [6, -16, 7]];
    for (const [tone, dx, dy] of [['#b8487a', 1.5, 1.5], ['#ec7aa8', 0, 0], ['#ffd2e4', -2.2, -2.4]] as [string, number, number][]) {
      ctx.fillStyle = tone;
      for (const [px, py, r] of puffs) {
        const rr = tone === '#ffd2e4' ? r * 0.55 : r;
        ellipse(ctx, x + (px + dx) * s, y + (py + dy) * s, rr * s, rr * 0.9 * s);
        ctx.fill();
      }
    }
    for (const [dx, dy] of [[-5, -18], [5, -24], [2, -15]] as [number, number][]) {
      ellipse(ctx, x + dx * s, y + dy * s, 2.2, 2.2);
      ctx.fillStyle = '#c8102e';
      ctx.fill();
    }
  }
  // the waterfall spilling off the right of the rim, thinning into spray
  ctx.fillStyle = linear(ctx, 0, 84, 0, 160, [[0, 'rgba(225,248,255,0.95)'], [0.7, 'rgba(200,238,255,0.6)'], [1, 'rgba(255,255,255,0)']]);
  ctx.beginPath();
  ctx.moveTo(175, 84);
  ctx.bezierCurveTo(178, 110, 176, 140, 172, 160);
  ctx.lineTo(186, 160);
  ctx.bezierCurveTo(184, 140, 184, 110, 183, 84);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(177, 86);
  ctx.lineTo(176, 130);
  ctx.stroke();
  ellipse(ctx, 179, 84, 6, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  return canvas;
}

function paintWhirl(): HTMLCanvasElement {
  // the whirlpool over Challenger Deep: a dark eye, and arms of foam that taper and fade as they
  // spiral out, each lit along its inner edge, over a ring of churned teal water
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.scale(2, 2);
  ctx.translate(128, 128);
  ctx.fillStyle = radial(ctx, 0, 0, 0, 128, [[0, 'rgba(0,4,20,0.95)'], [0.18, 'rgba(4,16,48,0.85)'], [0.5, 'rgba(8,40,80,0.45)'], [1, 'rgba(10,50,90,0)']]);
  ctx.fillRect(-128, -128, 256, 256);
  ctx.lineCap = 'round';
  const arm = (k: number, turn: number, w: number, col: string, off = 0) => {
    for (let i = 0; i < 60; i++) {
      const u0 = i / 60;
      const u1 = (i + 1) / 60;
      const at = (u: number): [number, number] => {
        const a = k * (Math.PI / 2) + u * turn;
        const r = 10 + u * 110 + off;
        return [Math.cos(a) * r, Math.sin(a) * r];
      };
      const [x0, y0] = at(u0);
      const [x1, y1] = at(u1);
      // (thickest a third of the way out, thin at the eye and fading at the rim)
      const env = Math.sin(Math.PI * Math.min(1, u0 * 1.5)) * (1 - u0 * 0.6);
      ctx.strokeStyle = col.replace('A', String((0.15 + 0.75 * env).toFixed(2)));
      ctx.lineWidth = 0.5 + w * env;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  };
  for (let k = 0; k < 4; k++) {
    arm(k, 5.5, 7, 'rgba(40,140,170,A)', 3);
    arm(k, 5.5, 4, 'rgba(150,230,255,A)');
    arm(k, 5.5, 1.4, 'rgba(240,255,255,A)', -1.5);
  }
  return canvas;
}

function paintRiftSwirl(): HTMLCanvasElement {
  // the Memory Rift's swirl of light (drawn additively, tinted): three arms that taper from a bright
  // core out to nothing, each a soft wide glow under a fine bright filament, with motes along them
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.scale(2, 2);
  ctx.translate(128, 128);
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) {
    for (const [w, a] of [[16, 0.12], [7, 0.35], [2, 0.9]] as const) {
      for (let k = 0; k < 50; k++) {
        const u0 = k / 50;
        const u1 = (k + 1) / 50;
        const at = (u: number): [number, number] => {
          const ang = arm * ((Math.PI * 2) / 3) + u * 4;
          const r = 6 + u * 116;
          return [Math.cos(ang) * r, Math.sin(ang) * r];
        };
        const [x0, y0] = at(u0);
        const [x1, y1] = at(u1);
        const env = (1 - u0) * Math.min(1, u0 * 6);
        ctx.strokeStyle = `rgba(255,255,255,${(a * env).toFixed(3)})`;
        ctx.lineWidth = 0.4 + w * (0.35 + 0.65 * (1 - u0));
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }
    for (let k = 0; k < 9; k++) {
      const u = 0.15 + k * 0.09;
      const ang = arm * ((Math.PI * 2) / 3) + u * 4 + 0.12;
      const r = 6 + u * 116 + (k % 2 ? 7 : -6);
      ctx.fillStyle = radial(ctx, Math.cos(ang) * r, Math.sin(ang) * r, 0, 3.5, [[0, `rgba(255,255,255,${0.9 - u * 0.6})`], [1, 'rgba(255,255,255,0)']]);
      ctx.fillRect(Math.cos(ang) * r - 4, Math.sin(ang) * r - 4, 8, 8);
    }
  }
  ctx.fillStyle = radial(ctx, 0, 0, 0, 60, [[0, 'rgba(255,255,255,0.95)'], [0.3, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
  ctx.fillRect(-60, -60, 120, 120);
  return canvas;
}

function paintBubbleDot(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(32, 32);
  ellipse(ctx, 16, 16, 13, 13);
  ctx.strokeStyle = 'rgba(230,255,255,0.95)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ellipse(ctx, 11, 11, 3.5, 2.4, -0.7);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
  return canvas;
}

// The world nodes, painted at twice their old density in the game's cel style: lit from the upper
// left, every edge inked in a deep shade of its own colour (never black).
const GOLD_INK = '#5a3510';

/** A gold pedestal seen from above at an angle: its rim catching the light, an inset of blue enamel. */
function paintNodeDisc(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(256, 160);
  ctx.scale(2, 2);
  // the cast shadow, then the pedestal's side band (its thickness), then its top
  ellipse(ctx, 66, 48, 60, 28);
  ctx.fillStyle = 'rgba(20,16,40,0.32)';
  ctx.fill();
  ellipse(ctx, 64, 44, 58, 28);
  ctx.fillStyle = linear(ctx, 6, 0, 122, 0, [[0, '#d89a34'], [0.35, '#b8741c'], [1, '#7a4610']]);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = GOLD_INK;
  ctx.stroke();
  ellipse(ctx, 64, 37, 58, 28);
  ctx.fillStyle = radial(ctx, 64, 37, 4, 60, [[0, '#ffe9a0'], [0.55, '#f2c454'], [1, '#c98a26']], 46, 24);
  ctx.fill();
  ctx.stroke();
  // the bevel: a bright lip along the upper left of the rim, a dark one along the lower right
  ctx.save();
  ellipse(ctx, 64, 37, 58, 28);
  ctx.clip();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,250,220,0.9)';
  ctx.beginPath();
  ctx.ellipse(64, 37, 55, 25.5, 0, Math.PI * 0.95, Math.PI * 1.6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,16,0.55)';
  ctx.beginPath();
  ctx.ellipse(64, 37, 55, 25.5, 0, Math.PI * 0.05, Math.PI * 0.7);
  ctx.stroke();
  ctx.restore();
  // the enamel inset: sunk below the rim (shaded on its upper left inside edge), with a glint
  ellipse(ctx, 64, 35, 43, 19);
  ctx.fillStyle = linear(ctx, 0, 16, 0, 54, [[0, '#1e3fa8'], [0.35, '#2e62d8'], [1, '#5aa8ff']]);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#162a6a';
  ctx.stroke();
  ctx.save();
  ellipse(ctx, 64, 35, 43, 19);
  ctx.clip();
  ctx.fillStyle = 'rgba(10,20,70,0.35)';
  ellipse(ctx, 60, 31, 43, 19);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ellipse(ctx, 84, 44, 12, 3.2);
  ctx.fill();
  ctx.restore();
  // four studs set in the rim
  for (const [sx, sy] of [[64, 11], [64, 63], [11, 37], [117, 37]]) {
    ellipse(ctx, sx, sy, 3.4, 2.4);
    ctx.fillStyle = '#fff2c0';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = GOLD_INK;
    ctx.stroke();
  }
  return canvas;
}

/** The halo round an open world: a soft glow under a bright gold band. */
function paintNodeRing(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(304, 184);
  ctx.scale(2, 2);
  ellipse(ctx, 76, 46, 70, 38);
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(255,230,150,0.3)';
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,244,200,0.95)';
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(230,160,50,0.95)';
  ctx.stroke();
  return canvas;
}

/** A world's number: cream lit from above over a warm brown ink and a soft shadow. */
function paintNumber(n: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(128, 128);
  ctx.scale(2, 2);
  ctx.font = '900 44px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(20,10,30,0.35)';
  ctx.strokeText(String(n), 33, 36.5);
  ctx.strokeStyle = '#3a2210';
  ctx.strokeText(String(n), 32, 34);
  ctx.fillStyle = linear(ctx, 0, 16, 0, 52, [[0, '#ffffff'], [0.5, '#fff2c4'], [0.56, '#ffe08a'], [1, '#e8a83a']]);
  ctx.fillText(String(n), 32, 34);
  return canvas;
}

/** A padlock: a steel shackle and a gold body, lit on the left, with a keyhole. */
function paintLock(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(88, 104);
  ctx.scale(2, 2);
  ctx.lineCap = 'round';
  // the shackle: ink, steel, then a bright line along its lit side
  for (const [lw, col] of [[7, '#2a3044'], [4.4, '#aab2c8'], [1.4, '#f4f6ff']] as const) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(lw === 1.4 ? 21 : 22, 20, lw === 1.4 ? 11.5 : 11, Math.PI, lw === 1.4 ? Math.PI * 1.5 : 0);
    if (lw !== 1.4) ctx.lineTo(33, 22);
    ctx.stroke();
  }
  // the body
  const body = new Path2D();
  body.roundRect(6, 19, 32, 28, 5);
  ctx.fillStyle = linear(ctx, 6, 0, 38, 0, [[0, '#ffe08a'], [0.5, '#e2a83a'], [1, '#a8661a']]);
  ctx.fill(body);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = GOLD_INK;
  ctx.stroke(body);
  ctx.fillStyle = 'rgba(255,250,220,0.8)';
  ctx.fillRect(9, 22, 3, 21);
  ctx.fillStyle = 'rgba(255,250,220,0.6)';
  ctx.fillRect(9, 22, 26, 2);
  // the keyhole
  ctx.fillStyle = '#3a2008';
  ellipse(ctx, 22, 30, 3.4, 3.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20.4, 31);
  ctx.lineTo(19.6, 39);
  ctx.lineTo(24.4, 39);
  ctx.lineTo(23.6, 31);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

/** A cleared world's pennant: a turned pole with a gold knob, a blue banner folded in the wind. */
function paintFlag(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(136, 176);
  ctx.scale(2, 2);
  // the pole: shaded wood, a lit stripe, a gold knob on top
  ctx.fillStyle = '#7a5434';
  ctx.fillRect(8, 6, 4.4, 82);
  ctx.fillStyle = '#c8945e';
  ctx.fillRect(8, 6, 1.6, 82);
  ellipse(ctx, 10.2, 5, 4, 4);
  ctx.fillStyle = radial(ctx, 9, 3.6, 0.4, 4.4, [[0, '#fff4c0'], [0.6, '#f2c454'], [1, '#a8661a']]);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = GOLD_INK;
  ctx.stroke();
  // the banner, then its fold in shadow and the light along its upper edge
  const banner = new Path2D();
  banner.moveTo(12, 9);
  banner.bezierCurveTo(26, 2, 40, 12, 64, 13);
  banner.bezierCurveTo(54, 20, 52, 26, 60, 32);
  banner.bezierCurveTo(40, 32, 28, 26, 12, 33);
  banner.closePath();
  ctx.fillStyle = linear(ctx, 12, 0, 64, 0, [[0, '#2e5ad8'], [1, '#5aa0ff']]);
  ctx.fill(banner);
  ctx.save();
  ctx.clip(banner);
  ctx.fillStyle = 'rgba(16,30,110,0.45)';
  ctx.beginPath();
  ctx.moveTo(34, 4);
  ctx.bezierCurveTo(30, 14, 36, 24, 32, 36);
  ctx.lineTo(46, 36);
  ctx.bezierCurveTo(48, 24, 42, 14, 46, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,236,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, 10);
  ctx.bezierCurveTo(26, 3, 40, 13, 64, 14);
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#142a78';
  ctx.stroke(banner);
  // the star
  starPath(ctx, 24, 20, 6.5, 0.45);
  ctx.fillStyle = '#ffd23f';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = GOLD_INK;
  ctx.stroke();
  return canvas;
}

/** A Heart Container won here: a small ruby heart, inked in deep crimson, with a gloss. */
function paintMiniHeart(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(72, 68);
  ctx.scale(2, 2);
  heartPath(ctx, 18, 3, 30);
  ctx.fillStyle = radial(ctx, 12, 10, 1, 26, [[0, '#ffc2cb'], [0.4, '#ff3b5c'], [0.8, '#cc1a30'], [1, '#93101f']]);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#5e0a16';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(11.5, 10.5, 4, 2.4, -0.6, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

/** The map's painted pieces, for the art lab (inspected inside the running game, where every module
 *  is already initialised). */
export function mapArt(): Record<string, HTMLCanvasElement> {
  return {
    disc: paintNodeDisc(),
    ring: paintNodeRing(),
    number: paintNumber(7),
    lock: paintLock(),
    flag: paintFlag(),
    heart: paintMiniHeart(),
    puff: paintPuff(),
    cloud: paintBigCloud(),
    fall: paintFallStrip(),
    isle: paintSkyIsland(),
    whirl: paintWhirl(),
    rift: paintRiftSwirl(),
  };
}
