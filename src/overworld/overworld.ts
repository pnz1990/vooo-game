// The living world map: an animated ocean shader under the painted islands, drifting clouds and
// their shadows, the smoking volcano and factory, Berry Island's waterfall, floating sky islands,
// the deep whirlpool, the golden rift, world markers, and Vooo walking the trails between worlds.
import * as THREE from 'three';
import { Sprite2D, TextureCache, canvasTexture } from '../render/sprite';
import { paintGlow, paintShadow } from '../render/art/props';
import { paintArm, paintCape, paintHead, paintLeg, paintTorso } from '../render/art/hero';
import { linear, makeCanvas, radial, ellipse, smoothPath, starPath, heartPath, OUTLINE } from '../render/paint';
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
    const landTex = canvasTexture(paintLand(low ? 0.5 : 0.8));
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
        const hp = this.hero.root.position;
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

  /** Arrow key or d-pad: step to the neighbour that lies most in that direction. */
  move(dx: number, dy: number): boolean {
    if (this.walk) return false;
    let best = -1;
    let bestDot = 0.3;
    for (const nb of [this.node - 1, this.node + 1]) {
      if (nb < 1 || nb > WORLDS.length || !this.canEnter(nb)) continue;
      const pts = PATHS[Math.min(nb, this.node) - 1];
      const forward = nb > this.node;
      const [ax, ay] = pathPoint(pts, forward ? 0 : 1);
      const [bx, by] = pathPoint(pts, forward ? 0.2 : 0.8);
      const vx = bx - ax;
      const vy = -(by - ay); // to world (y up)
      const l = Math.hypot(vx, vy) || 1;
      const dot = (vx * dx + vy * dy) / l;
      if (dot > bestDot) {
        bestDot = dot;
        best = nb;
      }
    }
    if (best < 0) return false;
    return this.goTo(best);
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
      const speed = 330;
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
      this.camTarget.x = this.hero.root.position.x;
      this.camTarget.y = this.hero.root.position.y - 40;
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
    const p = this.hero.root.position;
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
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private legF: Sprite2D;
  private legB: Sprite2D;
  private armF: Sprite2D;
  private armB: Sprite2D;
  private cape: Sprite2D;
  private head: Sprite2D;
  facing: 1 | -1 = 1;
  walking = false;
  stepT = 0;
  private phase = 0;
  private turn = 1;

  constructor(cache: TextureCache) {
    const shadow = new Sprite2D(cache.get('shadow', paintShadow), 40, 11, { opacity: 0.7 });
    const legTex = cache.get('hero-leg', paintLeg);
    const armTex = cache.get('hero-arm', paintArm);
    this.cape = new Sprite2D(cache.get('hero-cape', paintCape), 26, 38, { pivot: [0.5, 1] });
    this.cape.position.set(-3, 40, -0.05);
    this.legB = new Sprite2D(legTex, 16, 26, { pivot: [7 / 16, 1 - 3 / 26], color: 0xb4b8d0 });
    this.legF = new Sprite2D(legTex, 16, 26, { pivot: [7 / 16, 1 - 3 / 26] });
    this.armB = new Sprite2D(armTex, 12, 24, { pivot: [0.5, 1 - 3 / 24], color: 0xb4b8d0 });
    this.armF = new Sprite2D(armTex, 12, 24, { pivot: [0.5, 1 - 3 / 24] });
    const torso = new Sprite2D(cache.get('hero-torso', paintTorso), 30, 30, { pivot: [0.5, 1 - 28 / 30] });
    this.head = new Sprite2D(cache.get('hero-happy', () => paintHead('happy')), 40, 40, { pivot: [0.5, 1 - 37 / 40] });
    this.armB.position.set(-9, 42, 0);
    this.legB.position.set(-4, 22, 0.01);
    this.legF.position.set(5, 22, 0.02);
    torso.position.set(0, 20, 0.03);
    this.head.position.set(1, 44, 0.04);
    this.armF.position.set(10, 42, 0.05);
    this.body.add(this.cape, this.armB, this.legB, this.legF, torso, this.head, this.armF);
    this.body.scale.setScalar(0.9);
    this.body.position.y = -2;
    shadow.position.set(0, 0, -0.1);
    this.root.add(shadow, this.body);
    this.root.position.z = 12;
  }

  set(x: number, y: number): void {
    this.root.position.x = x;
    this.root.position.y = y;
  }

  update(dt: number, t: number): void {
    this.turn += (this.facing - this.turn) * (1 - Math.exp(-14 * dt));
    const tf = Math.abs(this.turn) < 0.2 ? Math.sign(this.turn || 1) * 0.2 : this.turn;
    this.body.scale.x = 0.9 * tf;
    if (this.walking) {
      this.phase += dt * 11;
      const s = Math.sin(this.phase);
      this.legF.rotation.z = s * 0.7;
      this.legB.rotation.z = -s * 0.7;
      this.armF.rotation.z = -s * 0.8 + 0.1;
      this.armB.rotation.z = s * 0.8 + 0.1;
      this.body.position.y = -2 + Math.abs(Math.cos(this.phase)) * 3;
      this.cape.rotation.z = 0.25 + Math.sin(this.phase * 2) * 0.08;
    } else {
      // idle: a little wave every few seconds, otherwise breathing
      const wave = (t % 5) < 1.1;
      this.legF.rotation.z = 0.03;
      this.legB.rotation.z = -0.03;
      this.armF.rotation.z = wave ? 2.6 + Math.sin(t * 14) * 0.35 : 0.08 + Math.sin(t * 2.4) * 0.05;
      this.armB.rotation.z = -0.06;
      this.body.position.y = -2 + Math.sin(t * 2.4) * 0.8;
      this.cape.rotation.z = 0.08 + Math.sin(t * 1.8) * 0.05;
    }
  }
}

// ============================================================================ painters

function paintPuff(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(96, 72);
  for (const [x, y, r] of [[32, 40, 18], [50, 32, 20], [66, 40, 17], [48, 46, 18]] as [number, number, number][]) {
    ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, 'rgba(255,255,255,0.95)'], [0.7, 'rgba(255,255,255,0.7)'], [1, 'rgba(255,255,255,0)']]);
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
  const { canvas, ctx } = makeCanvas(46, 96);
  ctx.fillStyle = linear(ctx, 0, 0, 46, 0, [[0, 'rgba(160,230,255,0.4)'], [0.2, 'rgba(210,245,255,0.95)'], [0.8, 'rgba(190,240,255,0.95)'], [1, 'rgba(150,220,255,0.4)']]);
  ctx.fillRect(0, 0, 46, 96);
  for (let i = 0; i < 26; i++) {
    const x = (i * 37) % 44;
    const y = (i * 53) % 96;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x, y, 2, 14);
  }
  return canvas;
}

function paintSkyIsland(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(220, 170);
  // rocky underside
  ctx.beginPath();
  ctx.moveTo(20, 70);
  ctx.quadraticCurveTo(70, 160, 110, 168);
  ctx.quadraticCurveTo(160, 150, 200, 70);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, 60, 0, 170, [[0, '#9a7a8a'], [1, '#4a3a5a']]);
  ctx.fill();
  // grassy top
  ellipse(ctx, 110, 70, 96, 34);
  ctx.fillStyle = radial(ctx, 90, 58, 4, 110, [[0, '#9cf08a'], [1, '#3fa85a']]);
  ctx.fill();
  // cherry trees and a little waterfall over the edge
  for (const [x, y, s] of [[70, 60, 1], [140, 52, 1.2], [110, 78, 0.8]] as [number, number, number][]) {
    ctx.fillStyle = '#6b4526';
    ctx.fillRect(x - 2, y - 14 * s, 4, 14 * s);
    ellipse(ctx, x, y - 22 * s, 15 * s, 12 * s);
    ctx.fillStyle = radial(ctx, x - 4, y - 26 * s, 1, 18 * s, [[0, '#ffc0d8'], [1, '#e0608e']]);
    ctx.fill();
    for (const [dx, dy] of [[-5, -18], [5, -24], [2, -15]] as [number, number][]) {
      ellipse(ctx, x + dx * s, y + dy * s, 2.6, 2.6);
      ctx.fillStyle = '#d4143a';
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(200,240,255,0.85)';
  ctx.fillRect(176, 84, 6, 60);
  return canvas;
}

function paintWhirl(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.translate(128, 128);
  ctx.fillStyle = radial(ctx, 0, 0, 0, 128, [[0, 'rgba(0,4,20,0.95)'], [0.5, 'rgba(5,20,60,0.5)'], [1, 'rgba(5,20,60,0)']]);
  ctx.fillRect(-128, -128, 256, 256);
  ctx.lineWidth = 3;
  for (let arm = 0; arm < 4; arm++) {
    ctx.beginPath();
    for (let k = 0; k <= 60; k++) {
      const u = k / 60;
      const a = arm * (Math.PI / 2) + u * 5.5;
      const r = 8 + u * 112;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(120,220,255,0.35)';
    ctx.stroke();
  }
  return canvas;
}

function paintRiftSwirl(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.translate(128, 128);
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let k = 0; k <= 50; k++) {
      const u = k / 50;
      const a = arm * ((Math.PI * 2) / 3) + u * 4;
      const r = 6 + u * 118;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.stroke();
  }
  ctx.fillStyle = radial(ctx, 0, 0, 0, 60, [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]);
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

function paintNodeDisc(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(128, 80);
  ellipse(ctx, 64, 46, 60, 30);
  ctx.fillStyle = 'rgba(20,20,40,0.35)';
  ctx.fill();
  ellipse(ctx, 64, 38, 58, 30);
  ctx.fillStyle = linear(ctx, 0, 8, 0, 68, [[0, '#fff4c0'], [0.5, '#f2c454'], [1, '#b8741c']]);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ellipse(ctx, 64, 34, 44, 20);
  ctx.fillStyle = linear(ctx, 0, 14, 0, 54, [[0, '#4aa3ff'], [1, '#1e3fa8']]);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
  return canvas;
}

function paintNodeRing(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(152, 92);
  ellipse(ctx, 76, 46, 70, 38);
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255,240,180,0.9)';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,200,90,0.9)';
  ctx.stroke();
  return canvas;
}

function paintNumber(n: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(64, 64);
  ctx.font = '900 44px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 9;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeText(String(n), 32, 34);
  ctx.fillStyle = '#fff6d0';
  ctx.fillText(String(n), 32, 34);
  return canvas;
}

function paintLock(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(44, 52);
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(22, 20, 11, Math.PI, 0);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d8dce8';
  ctx.stroke();
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(6, 19, 32, 27);
  ctx.fillStyle = linear(ctx, 0, 21, 0, 44, [[0, '#ffe08a'], [1, '#c0841c']]);
  ctx.fillRect(9, 22, 26, 21);
  ctx.fillStyle = OUTLINE;
  ellipse(ctx, 22, 30, 3.4, 3.4);
  ctx.fill();
  ctx.fillRect(20.5, 31, 3, 7);
  return canvas;
}

function paintFlag(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(68, 88);
  ctx.fillStyle = '#e8e2f0';
  ctx.fillRect(8, 6, 4, 82);
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.quadraticCurveTo(40, 2, 64, 14);
  ctx.quadraticCurveTo(44, 26, 12, 34);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 12, 0, 64, 0, [[0, '#3a6ae8'], [1, '#5aa0ff']]);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  starPath(ctx, 32, 19, 7, 0.45);
  ctx.fillStyle = '#ffd23f';
  ctx.fill();
  return canvas;
}

function paintMiniHeart(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(36, 34);
  heartPath(ctx, 18, 3, 30);
  ctx.fillStyle = radial(ctx, 12, 10, 1, 26, [[0, '#ffc2cb'], [0.5, '#ff3b5c'], [1, '#b0102e']]);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  void smoothPath;
  return canvas;
}
