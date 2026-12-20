import * as THREE from 'three';
import { LOOKS } from './look';
import { paintCushion, paintSpring } from './art/candy';
import { paintCarvedGate, paintFiligreeHeart, paintHexGem, paintLily, paintGeode, paintPlankPlatform, paintRopeBridge, paintRuneSeal, paintStoneLantern, paintWiltedLily } from './art/concept-props';
import {
  paintBurrow,
  paintMushroom,
  paintSteamVent,
  paintStoneGate,
  paintChainMount,
  paintSwitch,
  paintTangle,
  paintWeb,
  paintBrazier,
  paintEye,
  paintEyePost,
  paintSilverNote,
  paintPearlClam,
  paintDeepRock,
  paintDeepRim,
  paintCrystalBlock,
  paintCrate,
  paintFlame,
  paintHeavyStone,
  paintHeavyPlate,
  paintUpdraftFlower,
  paintPipeMouth,
  paintFloorVent,
  steelShutter,
  paintTunnelFixture,
} from './art/features';
import { GATE_SINK_TIME } from '../sim/features';
import { BRAZIER, NOTE, WEB_BURN_TIME } from '../sim/temple';
import { paintSeaClouds, paintSurface, paintSurfaceSky } from './art/sea';
import { splitRuns } from './polyline';
import { earthGeometry, factoryMaterial, ribbonGeometry, rockMaterial, type RockPalette } from './rock';
import {
  paintedOverhang,
  paintedUnderside,
  PAINTED_TERRAIN,
  PLATFORM_H,
  paintedCrumble,
  paintedEdge,
  paintedGroundBody,
  paintedGroundTop,
  paintedPlatform,
  paintedRock,
} from './art/terrain-painted';
import type { LevelDef, SimEvent, WorldState } from '../sim/types';
import { moverAngle, slicerPhase } from '../sim/hazards';
import { topAt } from '../sim/collision';
import type { World } from '../sim/world';
import type { Theme } from './themes';
import { canvasTexture, Sprite2D, TextureCache } from './sprite';
import {
  BODY_H,
  TILE_W,
  TOP_H,
  paintBelt,
  paintChainLink,
  paintCrumble,
  paintEdge,
  paintGroundBody,
  paintGroundTop,
  paintHook,
  paintVineLink,
  paintVineKnot,
  paintCanopyTuft,
  paintMoverBody,
  paintPit,
  paintPlatform,
  paintRock,
  paintSyrup,
} from './art/terrain';
import {
  paintGem,
  paintFlagCloth,
  paintFlagPole,
  paintGate,
  paintGlow,
  paintHeartContainer,
  paintChestBody,
  paintChestLid,
  paintChestLidInside,
  paintChestMouth,
  paintItem,
  paintBell,
  paintCloudBridge,
  paintPebble,
  paintHeartPickup,
  paintStarSeed,
  paintMemory,
  paintLamp,
  paintLantern,
  paintPeel,
  paintSaw,
  paintSawHousing,
  paintSign,
  paintAnchor,
  paintAnchorRack,
  paintChestPrompt,
  paintBarrelChute,
} from './art/props';
import { decorKinds, paintDecor } from './art/decor';
import { paintSongGate, paintSongTablet } from './art/music-art';
import { letter, songFor } from '../audio/compose/songs';

/** the melodica's note colours, so a memory seal's lights match the keys being played */
const NOTE_COLOUR: Record<string, string> = { C: '#ff5a5a', D: '#ff9a3c', E: '#ffd23f', F: '#5fcf5a', G: '#3cc8c0', A: '#4a8dff', B: '#a07cff' };
import { makeRng } from '../sim/rng';
import type { Interp } from './interp';

const lavaVert = /* glsl */ `
varying vec2 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xy;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const lavaFrag = /* glsl */ `
uniform float uTime; uniform float uTop;
uniform vec3 uCore; uniform vec3 uMid; uniform vec3 uCrust; uniform float uGoo;
varying vec2 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main() {
  float x = vWorld.x;
  float surf = uTop + sin(x * 0.045 + uTime * 1.7) * 3.0 + sin(x * 0.11 - uTime * 2.6) * 1.6;
  float depth = surf - vWorld.y;
  if (depth < 0.0) discard;
  // body: hot orange near the top cooling to deep red
  vec3 col = mix(uMid, uCrust, smoothstep(6.0, 90.0, depth));
  // slow churning blobs of brighter magma
  vec2 q = vWorld * vec2(0.022, 0.03) + vec2(uTime * 0.06, -uTime * 0.05);
  float n = fbm(q + vec2(fbm(q * 1.3 + uTime * 0.07), 0.0));
  col = mix(col, mix(uMid, uCore, 0.3) * 1.1, smoothstep(0.52, 0.66, n) * 0.8);
  col = mix(col, uCrust * 0.6, smoothstep(0.42, 0.3, n) * smoothstep(10.0, 40.0, depth) * 0.7);
  // bubbles that swell and pop
  vec2 cell = vec2(floor(x / 34.0), floor((depth + uTime * 9.0) / 34.0));
  float h = hash(cell);
  if (h > 0.72) {
    vec2 c = vec2((cell.x + 0.2 + 0.6 * hash(cell + 3.1)) * 34.0, (cell.y + 0.5) * 34.0 - uTime * 9.0);
    float life = fract(uTime * (0.25 + h * 0.3) + h * 7.0);
    float r = 3.0 + 6.0 * life;
    float d = length(vec2(x, depth) - c);
    float ring = smoothstep(1.6, 0.0, abs(d - r)) * (1.0 - life);
    col = mix(col, uCore, ring * 0.75 * smoothstep(60.0, 20.0, depth));
  }
  // bright glowing skin on the surface
  float edge = exp(-depth * 0.28);
  col = mix(col, uCore, edge * 0.9);
  float glow = uGoo > 0.5 ? 0.35 : 0.7;
  // (magma, not goo) cooled crust drifting on the surface: dark plates with hot seams between them
  if (uGoo < 0.5 && depth < 18.0) {
    float plate = noise(vec2(x * 0.055 - uTime * 0.22, depth * 0.14 + 3.0));
    float near = smoothstep(18.0, 4.0, depth) * smoothstep(0.0, 2.5, depth);
    float body = smoothstep(0.6, 0.66, plate) * near;
    float seam = smoothstep(0.54, 0.6, plate) * (1.0 - smoothstep(0.6, 0.64, plate)) * near;
    col = mix(col, uCrust * 0.5, body * 0.85);
    col = mix(col, uCore, seam * 0.9);
    edge *= 1.0 - body * 0.8;
  }
  gl_FragColor = vec4(col * (1.0 + edge * glow), 1.0);
}`;

interface CoinView {
  s: Sprite2D;
  glow: Sprite2D;
  x: number;
  y: number;
  phase: number;
  taken: boolean;
  popT: number;
}

/** The top of the ground (not platforms or blocks) at x, or null over a gap. */
function groundTop(world: World, x: number): number | null {
  let best: number | null = null;
  for (const c of world.collidersNear(x - 1, x + 1, [])) {
    if (c.kind !== 'ground' || x < c.x || x > c.x + c.w) continue;
    const t = topAt(c, x);
    if (best === null || t > best) best = t;
  }
  return best;
}

export class LevelView {
  readonly group = new THREE.Group();
  readonly cache = new TextureCache();
  private lavaMats: THREE.ShaderMaterial[] = [];
  private coins: CoinView[] = [];
  private hearts: CoinView[] = [];
  private starSeeds: CoinView[] = [];
  private memories: CoinView[] = [];
  private movers: { body: Sprite2D; chain?: THREE.Group; hook?: Sprite2D }[] = [];
  private crumbles: { s: Sprite2D; cracked: Sprite2D; def: { x: number; y: number; w: number; h: number } }[] = [];
  private cushions = new Map<number, { s: Sprite2D; t: number }>();
  private switchViews: { s: Sprite2D; on: THREE.Texture; glow: Sprite2D }[] = [];
  private webViews: Sprite2D[] = [];
  private flames: { s: Sprite2D; glow: Sprite2D; x: number; y: number }[] = [];
  private stoneViews: Sprite2D[] = [];
  private tangleViews: Sprite2D[] = [];
  /** eye switches: the carving, its glow, and the ring of lights that counts its time down */
  /** silver notes: the note and its glow, hidden once taken */
  /** iron anchors: the rack (static) and the anchor, on it, carried, or set on a plate */
  /** true sight: unseen rocks (shown by it), false walls (seen through by it), the pearls' glow */
  private ghostViews: { fill: Sprite2D; rim: Sprite2D }[] = [];
  private falseViews: { fill: Sprite2D; rim: Sprite2D }[] = [];
  private pearlGlows: Sprite2D[] = [];
  private anchorViews: { anchor: Sprite2D; glow: Sprite2D }[] = [];
  private noteViews: { s: Sprite2D; glow: Sprite2D; x: number; y: number }[] = [];
  private eyeViews: { s: Sprite2D; glow: Sprite2D; dots: Sprite2D[]; x: number; y: number; time: number }[] = [];
  private eyeTex: { awake: THREE.Texture; asleep: THREE.Texture } | null = null;
  /** cold torches: the stand (cold, then lit), and the flame and glow that show once lit */
  private torchViews: { s: Sprite2D; flame: Sprite2D; glow: Sprite2D; lit: THREE.Texture; t: number }[] = [];
  private gateViews: { s: Sprite2D; y: number; h: number; shown: number; notes?: { s: Sprite2D; x: number; y: number }[]; lit?: number; lamps: { s: Sprite2D; socket: Sprite2D; x: number; y: number; sw: number; bell: number; torch: number; eye: number; note?: number }[] }[] = [];
  private tabletGlow: Sprite2D | null = null;
  private tabletFlare = 0;
  private motes: { s: Sprite2D; x: number; y: number; h: number; w: number; phase: number; needs?: number }[] = [];
  private springs: { s: Sprite2D; up: THREE.Texture; down: THREE.Texture; t: number }[] = [];
  private surface: { s: Sprite2D; x: number }[] = [];
  private gateH = 300;
  private slicers: { saw: Sprite2D; housing: Sprite2D; lampOn: Sprite2D; lampOff: Sprite2D; glow: Sprite2D; y: number }[] = [];
  private gates: { left: Sprite2D; right: Sprite2D; leftY: number; rightY: number };
  private belts: THREE.Texture[] = [];
  /** falling water: its streaks scroll down */
  private falls: THREE.Texture[] = [];
  private flagCloth: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private flagBase: Float32Array;
  private glows: { s: Sprite2D; base: number; phase: number; needs?: number }[] = [];
  /** dormant flowers and vents: drooping and grey until their valve opens, then they spring up */
  private sleepers: { s: Sprite2D; needs: number; wilt?: Sprite2D }[] = [];
  private glowTex: THREE.Texture;
  private lanterns: { off: Sprite2D; on: Sprite2D; glow: Sprite2D; x: number; y: number; litT: number }[] = [];
  /** The pale, sunlit worlds (marshmallow snow, the Memory Rift), where added light washes out. */
  private paleWorld = false;
  private container: { s: Sprite2D; glow: Sprite2D; rays: Sprite2D; shownT: number } | null = null;
  private chests: {
    body: Sprite2D;
    lid: Sprite2D;
    inside: Sprite2D;
    mouth: Sprite2D;
    glow: Sprite2D;
    rays: Sprite2D;
    item: Sprite2D | null;
    royal: boolean;
    prompt: Sprite2D;
    /** how far the Open prompt has popped up (0 hidden .. 1 shown) */
    shown: number;
  }[] = [];
  private bells: { bell: Sprite2D; ring: Sprite2D; bridge: THREE.Group; segs: Sprite2D[] }[] = [];
  private pebbles: Sprite2D[] = [];

  constructor(
    readonly level: LevelDef,
    readonly theme: Theme,
    world: World,
  ) {
    const t = theme;
    this.paleWorld = t.id === 'rift' || t.id === 'marshmallow';
    const g = this.group;
    this.glowTex = this.cache.get('glow', paintGlow);

    // ---------------------------------------------------------------- terrain
    const painted = !!PAINTED_TERRAIN[t.id];
    const bodyTex = this.cache.get('body', () => (painted ? paintedGroundBody(t.id, level.seed) : paintGroundBody(t, level.seed)), true);
    const topTex = this.cache.get('top', () => (painted ? paintedGroundTop(t.id, level.seed + 1) : paintGroundTop(t, level.seed + 1)), true);
    const edgeL = this.cache.get('edgeL', () => (painted ? paintedEdge(t.id, -1) : paintEdge(t, -1)));
    const edgeR = this.cache.get('edgeR', () => (painted ? paintedEdge(t.id, 1) : paintEdge(t, 1)));
    const look = LOOKS[t.id];
    const solidMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(look.shadow), transparent: true, depthTest: false, depthWrite: false });
    // the earth falls away into shadow below the surface, and light catches its top edge
    const falloffTex = this.cache.get('falloff', () =>
      verticalRamp([
        [0, 'rgba(255,255,255,0)'],
        [0.1, 'rgba(255,255,255,0.3)'],
        [0.3, 'rgba(255,255,255,0.72)'],
        [0.55, 'rgba(255,255,255,0.92)'],
        [1, 'rgba(255,255,255,1)'],
      ]),
    );
    const falloffMat = new THREE.MeshBasicMaterial({
      map: falloffTex,
      color: new THREE.Color(look.shadow),
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const blockFallMat = falloffMat.clone();
    blockFallMat.opacity = 0.3;
    const rimTex = this.cache.get('rim', () =>
      verticalRamp([
        [0, 'rgba(255,255,255,0)'],
        [0.45, 'rgba(255,255,255,0.35)'],
        [0.55, 'rgba(255,255,255,0.8)'],
        [0.62, 'rgba(255,255,255,0.25)'],
        [1, 'rgba(255,255,255,0)'],
      ]),
    );
    const rimMat = new THREE.MeshBasicMaterial({
      map: rimTex,
      color: new THREE.Color(look.rim).multiplyScalar(look.rimStrength * 0.45),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });

    const pt = PAINTED_TERRAIN[t.id];
    const rockPal: RockPalette | null = pt
      ? { lit: pt.rock.lit, base: pt.rock.base, dark: pt.rock.dark, rim: pt.rock.rim, moss: pt.moss.base, mossDark: pt.moss.dark, glow: pt.glow, bed: pt.bed, roots: pt.roots, layered: pt.layered }
      : null;
    // (volcanic ground keeps its ash to a thin crust: no moss creeping far down the rock)
    const mossAmt = t.id === 'ridge' ? 0.3 : 1;
    // (the factory is built, not grown: brick and steel, square-cut, with girders for catwalks)
    const factory = t.id === 'factory';
    // (the volcano's cliffs stay readable deep down: basalt is dark enough on its own)
    const rockOpts = { shadow: look.shadow, shadowAmt: t.id === 'ridge' ? 0.5 : 0.9, moss: mossAmt };
    // landmasses: one body of earth under each polyline, with grass and light following its slopes
    const topMat = new THREE.MeshBasicMaterial({ map: topTex, transparent: true, depthTest: false, depthWrite: false });
    // floors under a cave roof are in shade; worlds lit by their own glow (candy, the deep, the
    // jungle's lanterns) keep their colour there instead of turning to black stubble
    // (and every other world's cave floors sink into a coloured shade, never black: the art bible
    // allows no black outlines, and a black stubble line reads as one)
    const CAVE_SHADE: Partial<Record<string, number>> = {
      caverns: 0xd0b4dc,
      deep: 0x9cc4d8,
      jungle: 0x9a8ab0,
      marshmallow: 0xc8c4e0,
      meadow: 0xa8987c,
      ridge: 0xf0c8a0,
      grove: 0xb4988a,
      factory: 0x9a9080,
      peak: 0x9aa0b0,
      bay: 0xa0b0b0,
      rift: 0xb0a080,
    };
    const caveTopMat = new THREE.MeshBasicMaterial({ map: topTex, color: new THREE.Color(CAVE_SHADE[t.id] ?? 0x8a8a80), transparent: true, depthTest: false, depthWrite: false });
    level.lands.forEach((land, li) => {
      const pal = rockPal ?? { lit: '#8c8a7a', base: '#4c4c44', dark: '#161a1a', rim: '#f0ecc8', moss: '#6aaa48', mossDark: '#1e4a30' };
      const pts = land.pts;
      const floating = land.bottom !== undefined;
      // a land roofing a cave keeps a shallow underside with roots and spikes hanging into the dark
      // a land roofing a cave (or a ledge inside one) keeps a shallow underside with roots and spikes
      const roof =
        floating &&
        level.caves.some((c) => c.x0 < pts[pts.length - 1][0] && c.x1 > pts[0][0] && land.bottom! >= (c.floor ?? -160) && land.bottom! <= c.roof + 40);
      // the caves this land's top runs through (its floor there is in shadow)
      const meanTop = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      const inCaves = level.caves.filter((c) => meanTop < c.roof - 10 && meanTop >= (c.floor ?? -160) - 10);
      const body = new THREE.Mesh(
        earthGeometry(
          pts,
          760,
          24,
          land.bottom,
          floating && !factory ? { amp: roof ? (t.id === 'ridge' ? 16 : 6) : 26, seed: li * 1.7 } : undefined,
          // main ground that breaks off at a gap curves away underneath like the edge of an island
          floating || factory
            ? undefined
            : {
                // (only beside open gaps: a lava pool needs its basin walls)
                left: level.pits.some((p) => Math.abs(p.x + p.w - pts[0][0]) < 2),
                right: level.pits.some((p) => Math.abs(p.x - pts[pts.length - 1][0]) < 2),
                seed: li * 2.3,
              },
        ),
        factory
          ? factoryMaterial(pal, level.seed + li * 17, {
              shadow: look.shadow,
              shadowAmt: floating ? 0.45 : 0.9,
              girder: floating && pts[0][1] - land.bottom! <= 160 ? pts[0][1] - land.bottom! : 0,
              deckY: pts[0][1],
            })
          : rockMaterial(pal, level.seed + li * 17, floating ? { shadow: look.shadow, shadowAmt: 0.45, moss: mossAmt } : rockOpts),
      );
      body.position.z = floating ? 0.3 : 0;
      g.add(body);
      // the Cotton Candy Caverns: geodes set into the rock beneath the path, as in the concept painting
      if (t.id === 'caverns') {
        const x0 = pts[0][0];
        const x1 = pts[pts.length - 1][0];
        for (let x = x0 + 260 + ((li * 137) % 300); x < x1 - 160; x += 700) {
          let y = pts[0][1];
          for (let i = 1; i < pts.length; i++)
            if (pts[i][0] >= x) {
              const [ax, ay] = pts[i - 1];
              const [bx, by] = pts[i];
              y = ay + (by - ay) * ((x - ax) / Math.max(1, bx - ax));
              break;
            }
          const k = Math.abs(Math.round(x / 700)) % 3;
          const below = floating ? 46 : 58 + ((k * 37 + li * 11) % 36);
          if (floating && y - land.bottom! < 110) continue;
          const sz = 0.85 + ((k * 29 + li) % 5) * 0.1;
          const geo = new Sprite2D(this.cache.get(`geode-${k}`, () => paintGeode(k)), 84 * sz, 64 * sz);
          geo.position.set(x, y - below, floating ? 0.32 : 0.02);
          g.add(geo);
        }
      }
      if (floating && painted && !factory && ((roof && t.id !== 'ridge') || !rockPal)) {
        // the craggy underside of a cave roof, with roots hanging into the space below
        const w = pts[pts.length - 1][0] - pts[0][0];
        const u = new Sprite2D(canvasTexture(paintedUnderside(t.id, w, level.seed + li * 31)), w + 20, 70, { pivot: [0.5, 60 / 70] });
        u.position.set(pts[0][0] + w / 2, land.bottom!, 0.35);
        g.add(u);
      }
      // grass and rim light along the top; a floor under a cave roof is in the hill's shadow
      const roofs = inCaves.map((c) => [c.x0, c.x1] as [number, number]);
      // (the floor of a lava basin is under the lava: no grass there)
      const pools = level.lava
        .filter((l) => pts.some(([x, y]) => x > l.x && x < l.x + l.w && y < l.y + l.h))
        .map((l) => [l.x + 1, l.x + l.w - 1] as [number, number]);
      for (const [run, dark] of splitRuns(pts, [...roofs, ...pools])) {
        const mx = (run[0][0] + run[run.length - 1][0]) / 2;
        if (pools.some(([a, b]) => mx > a && mx < b)) continue;
        const strip = new THREE.Mesh(ribbonGeometry(run, 10, TOP_H - 10, TILE_W, 16, 0.4), dark ? caveTopMat : topMat);
        strip.position.z = 0.5;
        g.add(strip);
        if (dark) continue;
        const rim = new THREE.Mesh(ribbonGeometry(run, 17, 13, TILE_W), rimMat);
        rim.position.z = 0.52;
        g.add(rim);
      }
      // cliffs: the ends of the land and any vertical step get a craggy edge
      const edge = (tex: THREE.Texture, x: number, top: number, h: number, left: boolean) => {
        const e = new Sprite2D(tex, 30, h + 12, { pivot: [left ? 0 : 1, 1] });
        e.position.set(x + (left ? -2 : 2), top + 12, 0.7);
        g.add(e);
      };
      const [fx, fy] = pts[0];
      const [lx, ly] = pts[pts.length - 1];
      const sideH = (y: number) => (floating ? y - land.bottom! : BODY_H);
      // (ends that taper away over a gap need no edge)
      const gapL = !floating && level.pits.some((p) => Math.abs(p.x + p.w - fx) < 2);
      const gapR = !floating && level.pits.some((p) => Math.abs(p.x - lx) < 2);
      if (fx > 0 && !gapL && !(floating && rockPal) && !factory) edge(edgeL, fx, fy, sideH(fy), true);
      if (lx < level.length && !gapR && !(floating && rockPal) && !factory) edge(edgeR, lx, ly, sideH(ly), false);
      // a run of steep segments (a cliff face, vertical or craggy) gets one rock edge over its whole height
      const steep = (i: number) => {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        return Math.abs(y1 - y0) > 12 && Math.abs(y1 - y0) > (x1 - x0) * 2.5;
      };
      for (let i = 0; i + 1 < pts.length; i++) {
        if (!steep(i) || factory) continue;
        let k = i;
        while (k + 2 < pts.length && steep(k + 1) && Math.sign(pts[k + 2][1] - pts[k + 1][1]) === Math.sign(pts[i + 1][1] - pts[i][1])) k++;
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[k + 1];
        if (y1 > y0) edge(edgeL, x0 + (x1 - x0) * 0.4, y1, y1 - y0 + 30, true);
        else edge(edgeR, x0 + (x1 - x0) * 0.6, y0, y0 - y1 + 30, false);
        i = k;
      }
    });
    // caves: a dark back wall from the floor up under the roof, fading in from the mouth
    const fadeTex = this.cache.get('cave-fade', () => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 8;
      const x = c.getContext('2d')!;
      const gr = x.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(1, 'rgba(255,255,255,1)');
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 8);
      return c;
    });
    for (const cv of level.caves) {
      const w = cv.x1 - cv.x0;
      // the back wall: the same painted rock, deep in shadow (as if far inside the hill)
      // (a factory hall is open to the great factory beyond; only its low tunnels are walled in)
      // (the candy caverns are one great cavern, as in the concept painting: the painted chambers,
      // waterfalls and crystals behind are the far wall, so no slab wall is laid over them)
      if (rockPal && t.id !== 'caverns' && !(t.id === 'factory' && cv.roof - (cv.floor ?? -160) > 700)) {
        const geo = earthGeometry(
          [
            // (on Berry Island the wall meets the hill's edge, so no daylit gap opens beside the mouth)
            [cv.x0 + (t.id === 'meadow' || level.caves.some((c) => c !== cv && Math.abs(c.x1 - cv.x0) < 2) ? 0 : Math.min(120, w * 0.05)), cv.roof + 4],
            [cv.x1, cv.roof + 4],
          ],
          0,
          24,
          cv.floor ?? -160,
        );
        const wall = new THREE.Mesh(
          geo,
          t.id === 'factory'
            ? factoryMaterial(rockPal, level.seed + 900, { shadow: look.shadow, shadowAmt: 0.25 })
            : t.id === 'jungle'
              ? factoryMaterial({ ...rockPal, lit: '#8a86a0', base: '#4a4660', dark: '#120e1e', rim: '#5aa070' }, level.seed + 900, {
                  shadow: look.shadow,
                  shadowAmt: 0.3,
                  temple: true,
                })
              : rockMaterial(rockPal, level.seed + 900, {
                  shadow: look.shadow,
                  shadowAmt: 0.25,
                  moss: 0,
                  // the candy caverns' far wall is soft sugar rock: smaller, fainter slabs, not paving
                  // (and so is every far wall: big bold slabs read as paving laid on the screen)
                  ...(t.id === 'deep' || t.id === 'marshmallow' ? { stone: 0.45, scale: 0.55 } : t.id === 'grove' ? { stone: 0.4, scale: 0.5 } : t.id === 'ridge' ? { stone: 0.2, scale: 0.75 } : {}),
                }),
        );
        // a tall hall (a dungeon of several storeys) is lit from within, so its far wall shows
        const tall = cv.roof - (cv.floor ?? -160) > 700;
        // (the volcano's mine halls glow amber from the lava, as in the concept painting)
        // (the deep's caves catch a little of the bioluminescence, rather than going black)
        const dim = t.id === 'factory' ? 0.8 : t.id === 'ridge' ? 1.25 : t.id === 'jungle' ? 1.2 : t.id === 'deep' ? 1.45 : 1;
        (wall.material as THREE.ShaderMaterial).uniforms.uLit.value.multiplyScalar((tall ? 0.82 : 0.6) * dim);
        (wall.material as THREE.ShaderMaterial).uniforms.uBase.value.multiplyScalar((tall ? 0.8 : 0.6) * dim);
        (wall.material as THREE.ShaderMaterial).uniforms.uRim.value.multiplyScalar(0.3);
        wall.position.z = -1.25;
        g.add(wall);
      }
      // and the mouth, where daylight fades into the dark over a short way (no fade where this
      // cave carries straight on from another)
      const caveH = cv.roof - (cv.floor ?? -160);
      const midY = (cv.roof + (cv.floor ?? -160)) / 2;
      const abutL = level.caves.some((c) => c !== cv && Math.abs(c.x1 - cv.x0) < 2);
      const abutR = level.caves.some((c) => c !== cv && Math.abs(c.x0 - cv.x1) < 2);
      const fadeW = abutL ? 0 : Math.min(260, w * 0.12);
      const endW = abutR ? 0 : Math.min(60, w * 0.03);
      const mouthMat = (map: THREE.Texture | null, alpha: number) =>
        new THREE.MeshBasicMaterial({
          map,
          // (a lava tube glows a dim red inside rather than going black)
          color: t.id === 'ridge' ? new THREE.Color('#3a2014') : t.id === 'jungle' ? new THREE.Color('#1e1230') : t.id === 'meadow' ? new THREE.Color('#2a1a12') : new THREE.Color(look.shadow).multiplyScalar(0.4),
          // (the candy caverns glow with crystal light: barely any shadow, as in the concept painting)
          opacity: (t.id === 'caverns' ? 0.08 : t.id === 'factory' ? (caveH > 700 ? 0.12 : 0.25) : caveH > 700 ? (t.id === 'ridge' || t.id === 'jungle' ? 0.2 : 0.4) : t.id === 'ridge' ? 0.38 : t.id === 'jungle' ? 0.42 : t.id === 'meadow' ? 0.55 : 1) * alpha,
          // (Berry Island's hollows are warm earth in shade, not a black hole: the wall shows through)
          transparent: true,
          depthTest: false,
          depthWrite: false,
        });
      const strip = (x0: number, x1: number, map: THREE.Texture | null, alpha: number, flip = false) => {
        if (x1 - x0 < 1) return;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, caveH), mouthMat(map, alpha));
        if (flip) m.scale.x = -1;
        m.position.set((x0 + x1) / 2, midY, -1.2);
        g.add(m);
      };
      strip(cv.x0, cv.x0 + fadeW, fadeTex, 0.8);
      strip(cv.x0 + fadeW, cv.x1 - endW, null, 0.8);
      strip(cv.x1 - endW, cv.x1, fadeTex, 0.8, true);
      // light falls off toward the roof: the floor where things happen stays lit, the vault above
      // sinks into shadow (one storey's worth, under the roof; not in the glowing candy cavern)
      if (t.id !== 'caverns') {
        const roofTex = this.cache.get('cave-roof-shade', () => {
          const c = document.createElement('canvas');
          c.width = 8;
          c.height = 128;
          const x = c.getContext('2d')!;
          const gr = x.createLinearGradient(0, 0, 0, 128);
          gr.addColorStop(0, 'rgba(255,255,255,1)');
          gr.addColorStop(0.45, 'rgba(255,255,255,0.45)');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = gr;
          x.fillRect(0, 0, 8, 128);
          return c;
        });
        const sh = Math.min(caveH * 0.6, 420);
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(cv.x1 - cv.x0, sh),
          new THREE.MeshBasicMaterial({ map: roofTex, color: new THREE.Color(look.shadow).multiplyScalar(0.35), opacity: t.id === 'factory' ? 0.35 : 0.6, transparent: true, depthTest: false, depthWrite: false }),
        );
        m.position.set((cv.x0 + cv.x1) / 2, cv.roof - sh / 2, -1.19);
        g.add(m);
      }
      if (t.id === 'ridge' || t.id === 'grove' || t.id === 'factory' || t.id === 'deep') {
        // magma somewhere below lights the tube a dim, breathing red; under the great root it is glowworms
        // (one row of glow under the roof, and more lower down in a hall of several storeys)
        const rows: number[] = [];
        for (let y = cv.roof - 190; y > (cv.floor ?? -160) + 60; y -= 380) rows.push(y);
        for (const [ri, gyy] of rows.entries())
          for (let x = cv.x0 + 300 + ri * 260; x < cv.x1 - 100; x += 520) {
            const glow = new Sprite2D(this.glowTex, 620, 300, {
              additive: true,
              // (in the deep, colonies of glowing plankton cling to the cave walls)
              color: new THREE.Color(t.id === 'ridge' ? '#ff8a3a' : t.id === 'factory' ? '#ffc070' : t.id === 'deep' ? '#3ae8ff' : '#ffb070').multiplyScalar(
                t.id === 'ridge' ? 0.26 : t.id === 'factory' ? 0.28 : t.id === 'deep' ? 0.16 : 0.2,
              ),
            });
            glow.position.set(x, rows.length > 1 ? gyy : Math.max(gyy, ((cv.floor ?? -160) + cv.roof) / 2), -1.1);
            g.add(glow);
            if (t.id === 'factory' && cv.roof - (cv.floor ?? -160) <= 700) {
              // (a factory tunnel's lights are real fittings: a caged lamp on the brick, under the pipes)
              const k = Math.round(x / 520);
              const fit = new Sprite2D(this.cache.get(`tunnel-fixture-${k % 3}`, () => paintTunnelFixture(k % 3)), 520, 200, { pivot: [0.5, 1 - 112 / 200] });
              fit.position.set(x, glow.position.y, -1.05);
              g.add(fit);
            }
            this.glows.push({ s: glow, base: 0.8, phase: x * 0.003 });
          }
      }
    }
    const grounds = level.colliders.filter((c) => (c.kind === 'ground' && !c.land) || c.kind === 'block');
    for (const c of grounds) {
      const top = c.y + c.h;
      const isBlock = c.kind === 'block';
      // a block seated on the floor (a step to hop over) grows out of it: no broken-off underside,
      // and its foot sits behind the floor's top edge
      const mid = c.x + c.w / 2;
      const seated =
        isBlock && c.y > 0 && level.colliders.some((o) => o !== c && (o.land || o.kind === 'ground' || o.kind === 'block') && o.x <= mid && o.x + o.w >= mid && Math.abs(topAt(o, mid) - (c.y + 40)) < 8);
      const bodyH = isBlock ? (seated ? c.h - 34 : c.h) : BODY_H;
      let body: THREE.Mesh;
      if (rockPal) {
        // painted worlds: procedural rock, unique everywhere, never tiling
        body = new THREE.Mesh(
          earthGeometry(
            [
              [c.x, top],
              [c.x + c.w, top],
            ],
            bodyH,
          ),
          rockMaterial(rockPal, level.seed + Math.round(c.x), isBlock ? {} : rockOpts),
        );
      } else body = this.tiledQuad(bodyTex, c.x, top - bodyH, c.w, bodyH, TILE_W, isBlock ? bodyH / BODY_H : 1);
      body.position.z = seated ? 0.45 : isBlock ? 0.55 : 0;
      g.add(body);
      if (!isBlock) {
        const deep = new THREE.Mesh(new THREE.PlaneGeometry(c.w, 600), solidMat);
        deep.position.set(c.x + c.w / 2, top - BODY_H - 300 + 1, -0.1);
        g.add(deep);
      }
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(c.w, bodyH - 18), isBlock ? blockFallMat : falloffMat);
      fall.position.set(c.x + c.w / 2, top - 18 - (bodyH - 18) / 2, seated ? 0.46 : isBlock ? 0.57 : 0.05);
      g.add(fall);
      // a slab floating above the ground breaks off underneath, roots trailing
      if (isBlock && painted && c.y > 0 && !seated) {
        const u = new Sprite2D(canvasTexture(paintedUnderside(t.id, c.w, level.seed + Math.round(c.x))), c.w + 20, 70, { pivot: [0.5, 60 / 70] });
        u.position.set(c.x + c.w / 2, c.y, 0.58);
        g.add(u);
      }
      const strip = this.tiledQuad(topTex, c.x - 2, top - (TOP_H - 10), c.w + 4, TOP_H, TILE_W, 1);
      strip.position.z = isBlock ? 0.6 : 0.5;
      g.add(strip);
      const rim = new THREE.Mesh(new THREE.PlaneGeometry(c.w + 4, 30), rimMat);
      rim.position.set(c.x + c.w / 2, top + 2, isBlock ? 0.62 : 0.52);
      g.add(rim);
      const hasLeft = grounds.some((o) => o !== c && o.kind === c.kind && Math.abs(o.x + o.w - c.x) < 1 && Math.abs(o.y + o.h - top) < 1);
      const hasRight = grounds.some((o) => o !== c && o.kind === c.kind && Math.abs(o.x - (c.x + c.w)) < 1 && Math.abs(o.y + o.h - top) < 1);
      const edgeH = seated ? bodyH + 10 : isBlock ? c.h + 12 : BODY_H + 12;
      if (!hasLeft && c.x > 0) {
        const e = new Sprite2D(edgeL, 30, edgeH, { pivot: [0, 1] });
        e.position.set(c.x - 2, top + 12, 0.7);
        g.add(e);
      }
      if (!hasRight && c.x + c.w < level.length) {
        const e = new Sprite2D(edgeR, 30, edgeH, { pivot: [1, 1] });
        e.position.set(c.x + c.w + 2, top + 12, 0.7);
        g.add(e);
      }
    }

    // rocks
    level.colliders.forEach((c, i) => {
      if (c.kind !== 'rock' || c.ghost) return;
      // in the factory a shelf hanging in the air is built, not grown: a riveted steel girder deck
      if (c.y > 10 && factory && rockPal) {
        const top = c.y + c.h;
        const slab = new THREE.Mesh(
          earthGeometry(
            [
              [c.x, top],
              [c.x + c.w, top],
            ],
            0,
            24,
            c.y,
          ),
          factoryMaterial(rockPal, level.seed + i * 17, { shadow: look.shadow, shadowAmt: 0.45, girder: Math.min(c.h, 160), deckY: top }),
        );
        slab.position.z = 0.8;
        g.add(slab);
        return;
      }
      // a rock hanging above the ground is a cave roof or overhang, drawn with a craggy underside
      if (c.y > 10 && painted) {
        const oh = canvasTexture(paintedOverhang(t.id, c.w, c.h, level.seed + i * 31));
        const o = new Sprite2D(oh, c.w + 24, c.h + 70, { pivot: [0.5, 0] });
        o.position.set(c.x + c.w / 2, c.y - 60, 0.8);
        g.add(o);
        return;
      }
      const h = c.h - 6;
      const tex = canvasTexture(painted ? paintedRock(t.id, c.w, h + 6, level.seed + i * 31) : paintRock(t, c.w, h + 6, level.seed + i * 31));
      const s = new Sprite2D(tex, c.w + 12, h + 18, { pivot: [0.5, 0] });
      s.position.set(c.x + c.w / 2, -12, 0.8);
      g.add(s);
    });

    // one-way platforms
    level.colliders.forEach((c, i) => {
      if (c.kind !== 'platform') return;
      if (t.id === 'caverns') {
        // (the Cotton Candy Caverns cross their chasms on rope bridges, as in the concept painting)
        const b = new Sprite2D(canvasTexture(paintRopeBridge(c.w, level.seed + i * 13)), c.w + 12, 112, { pivot: [0, 1] });
        b.position.set(c.x - 6, c.y + c.h + 48, 1);
        g.add(b);
        return;
      }
      const tex = canvasTexture(
        t.id === 'meadow' || t.id === 'ridge' ? paintPlankPlatform(c.w, level.seed + i * 13) : painted ? paintedPlatform(t.id, c.w, level.seed + i * 13) : paintPlatform(t, c.w, level.seed + i * 13),
      );
      const s = new Sprite2D(tex, c.w + 12, painted ? PLATFORM_H : 48, { pivot: [0, 1] });
      s.position.set(c.x - 6, c.y + c.h + 8, 1);
      g.add(s);
    });

    // the water surface overhead, rippling, with the open air above it
    if (level.water !== null) {
      const tex = this.cache.get('surface', paintSurface);
      for (let x = -1024; x < level.length + 1024; x += 512) {
        const s = new Sprite2D(tex, 512, 80, { pivot: [0, 56 / 80] });
        s.position.set(x, level.water, 0.4);
        g.add(s);
        this.surface.push({ s, x });
      }
      const skyW = level.length + 4000;
      const sky = new Sprite2D(canvasTexture(paintSurfaceSky()), skyW, 3000, { pivot: [0, 0] });
      // (behind the ground: rock that rises out of the sea, a reef wall or a cave roof, must show
      // as rock, not as open sky with an invisible wall in it)
      sky.position.set(-2000, level.water + 24, -0.3);
      g.add(sky);
      // clouds drift along low over the sea, above any dry land a swimmer climbs onto
      const clouds = this.cache.get('sea-clouds', () => paintSeaClouds(3));
      for (let x = -1024; x < level.length + 1024; x += 1024) {
        const c = new Sprite2D(clouds, 1024, 256, { pivot: [0, 0] });
        c.position.set(x, level.water + 90 + ((x / 1024) % 3) * 40, -0.29);
        g.add(c);
      }
    }

    // marshmallow cushions (squish when bounced on) and spring traps
    level.colliders.forEach((c) => {
      if (c.kind !== 'bouncy') return;
      // pivot at the base so a bounce presses the pillows down
      // in the meadow and on the volcano they are bounce mushrooms; elsewhere marshmallow cushions
      const mush = t.id === 'meadow' || t.id === 'ridge';
      const s = mush
        ? new Sprite2D(canvasTexture(paintMushroom(c.w, t.id === 'ridge')), c.w + 16, 56, { pivot: [0.5, 0] })
        : new Sprite2D(canvasTexture(paintCushion(c.w)), c.w + 16, 40, { pivot: [0.5, 0] });
      s.position.set(c.x + c.w / 2, c.y + c.h - (mush ? 48 : 32), 1);
      g.add(s);
      this.cushions.set(c.id, { s, t: 9 });
    });
    // waterfalls: streaked sheets of water scrolling down, foam and mist where they land
    for (const wf of level.waterfalls ?? []) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 256;
      const x = c.getContext('2d')!;
      // water is a foaming white with cool grey-blue in its folds; a tint (candy floss, syrup)
      // recolours the whole fall
      const tc = new THREE.Color(wf.tint ?? '#eaf4f2');
      const rgb = (k: number, a: number) =>
        `rgba(${Math.round(Math.min(255, tc.r * 255 * k))},${Math.round(Math.min(255, tc.g * 255 * k))},${Math.round(Math.min(255, tc.b * 255 * k))},${a})`;
      // a body of falling water: opaque in the middle, thinning at the edges
      const gr = x.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, rgb(0.8, 0));
      gr.addColorStop(0.1, rgb(0.86, 0.75));
      gr.addColorStop(0.3, rgb(1, 0.96));
      gr.addColorStop(0.7, rgb(1, 0.96));
      gr.addColorStop(0.9, rgb(0.84, 0.8));
      gr.addColorStop(1, rgb(0.8, 0));
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 256);
      const rr = makeRng(Math.round(wf.x));
      // cool shadowed folds running down it, then bright white strands over them
      for (const [n, col, wmin, wmax] of [
        [16, rgb(0.72, 0.55), 2, 5],
        [40, 'rgba(255,255,255,0.9)', 1, 3],
      ] as [number, string, number, number][]) {
        for (let i = 0; i < n; i++) {
          const sx = 6 + rr() * 52;
          const sy = rr() * 256;
          const len = 40 + rr() * 110;
          x.strokeStyle = col;
          x.lineWidth = wmin + rr() * (wmax - wmin);
          for (const dy of [0, -256, 256]) {
            x.beginPath();
            x.moveTo(sx, sy + dy);
            x.lineTo(sx + (rr() - 0.5) * 2, sy + len + dy);
            x.stroke();
          }
        }
      }
      const tex = canvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      const h = wf.top - wf.bottom;
      tex.repeat.set(1, h / 260);
      this.falls.push(tex);
      const sheet = new THREE.Mesh(
        new THREE.PlaneGeometry(wf.w, h),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }),
      );
      sheet.position.set(wf.x, wf.bottom + h / 2, 0.62);
      g.add(sheet);
      // the lip it pours over, and the foam and spray where it lands
      const lip = new Sprite2D(this.glowTex, wf.w * 1.3, 30, { additive: true, color: new THREE.Color('#e8f8ff').multiplyScalar(0.6) });
      lip.position.set(wf.x, wf.top - 4, 0.64);
      g.add(lip);
      // a dark wet cleft behind the water, so the white reads against the cliff
      const cleft = new THREE.Mesh(
        new THREE.PlaneGeometry(wf.w * 1.25, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color('#3a3a3a').lerp(tc, 0.1), transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }),
      );
      cleft.position.set(wf.x, wf.bottom + h / 2, 0.6);
      g.add(cleft);
      // billowing foam and spray where it lands
      const foamTex = this.cache.get('foam-' + (wf.tint ?? 'w'), () => {
        const fc = document.createElement('canvas');
        fc.width = 256;
        fc.height = 128;
        const fx = fc.getContext('2d')!;
        const fr = makeRng(77);
        for (let i = 0; i < 26; i++) {
          const px = 30 + fr() * 196;
          const py = 70 + (fr() - 0.3) * 50 - Math.abs(px - 128) * 0.15;
          const r = 14 + fr() * 26;
          const gg = fx.createRadialGradient(px - r * 0.3, py - r * 0.3, 0, px, py, r);
          gg.addColorStop(0, rgb(1.08, 0.95));
          gg.addColorStop(0.6, rgb(1, 0.75));
          gg.addColorStop(1, rgb(0.9, 0));
          fx.fillStyle = gg;
          fx.beginPath();
          fx.arc(px, py, r, 0, Math.PI * 2);
          fx.fill();
        }
        return fc;
      });
      for (let k = 0; k < 3; k++) {
        const mist = new Sprite2D(foamTex, wf.w * (2.4 + k * 0.9), 80 + k * 34, { pivot: [0.5, 0.25] });
        mist.position.set(wf.x + (k - 1) * 14, wf.bottom + 4 + k * 10, 0.66 + k * 0.01);
        mist.opacity = 0.95 - k * 0.25;
        g.add(mist);
        this.glows.push({ s: mist, base: 0.95 - k * 0.25, phase: wf.x * 0.01 + k * 2 });
      }
    }

    // burrows, updraft flowers, seed switches and stone gates
    const burrowTex =
      t.id === 'ridge'
        ? this.cache.get('burrow-basalt', () => paintBurrow(true))
        : t.id === 'factory'
          ? this.cache.get('burrow-pipe', paintPipeMouth)
          : this.cache.get('burrow', () => paintBurrow());
    level.burrows.forEach((b) => {
      const s = new Sprite2D(burrowTex, 130, 92, { pivot: [65 / 130, 1 - 88 / 92] });
      s.position.set(b.x, b.y + 2, 0.9);
      g.add(s);
    });
    // on the volcano the rising air comes out of hot vents rather than flowers
    const vent = t.id === 'ridge' || t.id === 'factory';
    const flowerTex =
      t.id === 'factory'
        ? this.cache.get('updraft-floorvent', paintFloorVent)
        : vent
          ? this.cache.get('updraft-vent', paintSteamVent)
          : t.id === 'meadow'
            ? this.cache.get('updraft-lily', paintLily)
            : this.cache.get('updraft-flower', paintUpdraftFlower);
    level.updrafts.forEach((u, i) => {
      const s = new Sprite2D(flowerTex, 170, 120, { pivot: [0.5, 1 - 116 / 120] });
      s.position.set(u.x + u.w / 2, u.y + 2, 0.9);
      g.add(s);
      if (u.needs !== undefined) {
        // in the meadow a sleeping flower is painted wilted, and blooms into the lily when woken
        let wilt: Sprite2D | undefined;
        if (t.id === 'meadow') {
          wilt = new Sprite2D(this.cache.get('lily-wilted', paintWiltedLily), 170, 120, { pivot: [0.5, 1 - 116 / 120] });
          wilt.position.set(u.x + u.w / 2, u.y + 2, 0.91);
          g.add(wilt);
        }
        this.sleepers.push({ s, needs: u.needs, wilt });
      }
      const col = new Sprite2D(this.glowTex, u.w * 1.6, 220, {
        additive: true,
        color: new THREE.Color(t.id === 'factory' ? '#fff0dc' : vent ? '#ffb070' : '#fff0b0').multiplyScalar(0.35),
      });
      col.position.set(u.x + u.w / 2, u.y + 120, 0.85);
      g.add(col);
      this.glows.push({ s: col, base: 1, phase: i, needs: u.needs });
      for (let k = 0; k < 18; k++) {
        const m = new Sprite2D(this.glowTex, 14, 14, {
          additive: true,
          color: new THREE.Color(t.id === 'factory' ? (k % 3 ? '#fff8f0' : '#ffd8a0') : vent ? (k % 3 ? '#ffe8d0' : '#ff9a40') : k % 3 ? '#fff4b0' : '#ffd0f0'),
        });
        g.add(m);
        this.motes.push({ s: m, x: u.x + u.w / 2, y: u.y + 40, h: u.h, w: u.w, phase: (k * 0.61803) % 1, needs: u.needs });
      }
    });
    const rune = t.id === 'meadow';
    const swOn = rune ? this.cache.get('rune-on', () => paintRuneSeal(true)) : this.cache.get('switch-on', () => paintSwitch(true));
    const swOff = rune ? this.cache.get('rune-off', () => paintRuneSeal(false)) : this.cache.get('switch-off', () => paintSwitch(false));
    const heavyOn = this.cache.get('heavy-on', () => paintHeavyPlate(true));
    const heavyOff = this.cache.get('heavy-off', () => paintHeavyPlate(false));
    level.switches.forEach((d) => {
      const s = new Sprite2D(d.heavy ? heavyOff : swOff, 76, 30, { pivot: [0.5, 1 - 26 / 30] });
      s.position.set(d.x, d.y, 1.2);
      const glow = new Sprite2D(this.glowTex, 120, 60, { additive: true, color: new THREE.Color('#8ff0d8') });
      glow.position.set(d.x, d.y + 8, 1.15);
      glow.opacity = 0;
      g.add(glow, s);
      this.switchViews.push({ s, on: d.heavy ? heavyOn : swOn, glow });
    });
    const socketTex = this.cache.get('seal-socket', () => {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const x = c.getContext('2d')!;
      x.fillStyle = '#1e1a24';
      x.beginPath();
      x.arc(16, 16, 13, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#8a8490';
      x.lineWidth = 3;
      x.stroke();
      x.fillStyle = 'rgba(255,255,255,0.25)';
      x.beginPath();
      x.arc(12, 12, 3, 0, Math.PI * 2);
      x.fill();
      return c;
    });
    // the factory's barrel dispensers: each barrel rolls out of a hatch, never out of thin air
    for (const d of level.barrelSpawners) {
      const s = new Sprite2D(this.cache.get('barrel-chute', paintBarrelChute), 100, 140, { pivot: [0.74, 0] });
      s.position.set(d.x, d.y, 1.1);
      s.scale.x = d.dir;
      g.add(s);
    }
    // temple pieces: webs, braziers and their flames, heavy stones
    for (const d of level.webs ?? []) {
      const s = new Sprite2D(canvasTexture(paintWeb(d.w, d.h)), d.w + 40, d.h + 12, { pivot: [0.5, 6 / (d.h + 12)] });
      s.position.set(d.x + d.w / 2, d.y, -0.16);
      g.add(s);
      this.webViews.push(s);
    }
    const volcanic = t.id === 'ridge';
    const flameTex = this.cache.get('flame', paintFlame);
    for (const d of level.braziers ?? []) {
      const s = new Sprite2D(this.cache.get(volcanic ? 'brazier-v' : 'brazier', () => paintBrazier(volcanic)), 72, 90, { pivot: [0.5, 2 / 90] });
      s.position.set(d.x, d.y, 1.1);
      const flame = new Sprite2D(flameTex, 40, 56, { pivot: [0.5, 0] });
      flame.position.set(d.x, d.y + BRAZIER.h - 30, 1.12);
      const glow = new Sprite2D(this.glowTex, 220, 220, { additive: true, color: new THREE.Color('#ffa040') });
      glow.position.set(d.x, d.y + BRAZIER.h, 1.0);
      g.add(glow, s, flame);
      this.flames.push({ s: flame, glow, x: d.x, y: d.y });
    }
    for (const d of level.torches ?? []) {
      const cold = new Sprite2D(this.cache.get(volcanic ? 'torch-v' : 'torch', () => paintBrazier(volcanic, true)), 72, 90, { pivot: [0.5, 2 / 90] });
      cold.position.set(d.x, d.y, 1.1);
      // a taller pillar under it: a torch stand, not a brazier
      cold.scale.set(1, 1.25, 1);
      const flame = new Sprite2D(flameTex, 48, 68, { pivot: [0.5, 0] });
      flame.position.set(d.x, d.y + 112 - 30, 1.12);
      const glow = new Sprite2D(this.glowTex, 260, 260, { additive: true, color: new THREE.Color('#ffa040') });
      glow.position.set(d.x, d.y + 112, 1.0);
      g.add(glow, cold, flame);
      this.torchViews.push({ s: cold, flame, glow, lit: this.cache.get(volcanic ? 'brazier-v' : 'brazier', () => paintBrazier(volcanic)), t: 0 });
    }
    for (const d of level.stones ?? []) {
      const s = new Sprite2D(d.slide ? this.cache.get('crystal-block', paintCrystalBlock) : t.id === 'factory' ? this.cache.get('crate', paintCrate) : this.cache.get(volcanic ? 'stone-v' : 'stone', () => paintHeavyStone(volcanic)), 84, 84, { pivot: [0, 0] });
      g.add(s);
      this.stoneViews.push(s);
    }
    for (const d of level.tangles ?? []) {
      const s = new Sprite2D(canvasTexture(paintTangle(d.w, d.h)), d.w + 24, d.h + 12, { pivot: [0.5, 4 / (d.h + 12)] });
      s.position.set(d.x + d.w / 2, d.y, -0.18);
      g.add(s);
      this.tangleViews.push(s);
    }
    level.stoneGates.forEach((d, gi) => {
      if (d.w <= 0) {
        // a hidden mechanism: nothing to see (a stand-in keeps the indexes lined up)
        const s = new Sprite2D(this.glowTex, 1, 1, {});
        s.visible = false;
        this.gateViews.push({ s, y: d.y, h: 0, shown: 0, lamps: [] });
        return;
      }
      // (each kind of gate is seeded only by its size, so gates of one size share one painting)
      const gateKind = d.song ? 'song' : t.id === 'factory' ? 'steel' : t.id === 'meadow' ? 'carved' : t.id === 'ridge' ? 'basalt' : 'stone';
      const gateTex = this.cache.get(`gate-${gateKind}-${d.w}x${d.h}`, () =>
        d.song ? paintSongGate(d.w, d.h) : t.id === 'factory' ? steelShutter(d.w, d.h) : t.id === 'meadow' ? paintCarvedGate(d.w, d.h) : paintStoneGate(d.w, d.h, t.id === 'ridge'),
      );
      const s = new Sprite2D(gateTex, d.w + 12, d.h + 12, {
        pivot: [0.5, 2 / (d.h + 12)],
      });
      s.position.set(d.x + d.w / 2, d.y, -0.2);
      g.add(s);
      // a lamp on the gate for each of its seals, lit as each is broken, so a gate shows how many
      // seals it has and how many are left
      const seals: { sw: number; bell: number; torch: number; eye: number; note?: number }[] = [];
      level.switches.forEach((sw, si) => sw.gates.includes(gi) && seals.push({ sw: si, bell: -1, torch: -1, eye: -1 }));
      level.bells.forEach((bl, bi) => bl.gates?.includes(gi) && seals.push({ sw: -1, bell: bi, torch: -1, eye: -1 }));
      level.torches?.forEach((tc, ti) => tc.gates.includes(gi) && seals.push({ sw: -1, bell: -1, torch: ti, eye: -1 }));
      // (an eye's gate shows a cyan lamp for each eye that watches it, lit while that eye is awake)
      level.eyes?.forEach((ey, ei) => ey.gate === gi && seals.push({ sw: -1, bell: -1, torch: -1, eye: ei }));
      level.notes?.forEach((nt, ni) => nt.gates.includes(gi) && seals.push({ sw: -1, bell: -1, torch: -1, eye: -1, note: ni }));
      const lamps = seals.map((sl, k) => {
        // (more seals than fit across a door: a column of lamps down its face instead)
        const column = seals.length > 3 && d.h > seals.length * 26 + 40;
        const lx = column ? d.x + d.w / 2 : d.x + d.w / 2 + (k - (seals.length - 1) / 2) * 24;
        const ly = column ? d.y + d.h - 40 - k * 26 : d.y + Math.min(d.h - 24, d.h * 0.5 + Math.min(d.w * 0.3, 22) + 22);
        const socket = new Sprite2D(socketTex, 20, 20, {});
        socket.position.set(lx, ly, -0.16);
        g.add(socket);
        const lamp = new Sprite2D(this.glowTex, 22, 22, { additive: true, color: new THREE.Color(t.id === 'ridge' ? '#ffb060' : '#8ff0d8') });
        lamp.position.set(lx, ly, -0.15);
        g.add(lamp);
        return { s: lamp, socket, x: lx, y: ly, ...sl };
      });
      // a memory seal: one light for each note of its island's song, climbing the stone, lit as
      // each note is played (and the colour of that note, as on the melodica's keys)
      const notes: { s: Sprite2D; x: number; y: number }[] = [];
      const song = d.song ? songFor(level.id) : null;
      if (song) {
        const n = song.notes.length;
        song.notes.forEach((note, k) => {
          const lx = d.x + d.w / 2;
          const ly = d.y + 50 + (k * (d.h - 110)) / Math.max(1, n - 1);
          const light = new Sprite2D(this.glowTex, 40, 40, { additive: true, color: new THREE.Color(NOTE_COLOUR[letter(note.m)[0]] ?? '#ffe08a') });
          light.position.set(lx, ly, -0.14);
          light.visible = false;
          g.add(light);
          notes.push({ s: light, x: lx, y: ly });
        });
      }
      this.gateViews.push({ s, y: d.y, h: d.h, shown: 0, lamps, notes, lit: 0 });
    });
    if (level.eyes?.length) {
      this.eyeTex = { awake: this.cache.get('eye-awake', () => paintEye(true)), asleep: this.cache.get('eye-asleep', () => paintEye(false)) };
      for (const d of level.eyes) {
        // a carved post holds it up from the ground below
        let ground = -Infinity;
        for (const c of level.colliders) {
          if (c.oneway || d.x < c.x || d.x > c.x + c.w) continue;
          const top = topAt(c, d.x);
          if (top < d.y && top > ground) ground = top;
        }
        if (ground > -Infinity && d.y - ground > 40) {
          const ph = Math.round(d.y - ground);
          const post = new Sprite2D(canvasTexture(paintEyePost(ph)), 36, ph, { pivot: [0.5, 0] });
          post.position.set(d.x, ground - 4, -0.14);
          g.add(post);
        }
        const glow = new Sprite2D(this.glowTex, 200, 200, { additive: true, color: new THREE.Color('#60f0e0') });
        glow.position.set(d.x, d.y, -0.13);
        const s = new Sprite2D(this.eyeTex.asleep, 84, 84, {});
        s.position.set(d.x, d.y, -0.12);
        g.add(glow, s);
        // twelve lights round the eye: all lit when it wakes, going out one by one as its time runs
        const dots: Sprite2D[] = [];
        for (let k = 0; k < 12; k++) {
          const a = Math.PI / 2 - (k / 12) * Math.PI * 2;
          const dot = new Sprite2D(this.glowTex, 16, 16, { additive: true, color: new THREE.Color('#fff2a0') });
          dot.position.set(d.x + Math.cos(a) * 54, d.y + Math.sin(a) * 54, -0.11);
          g.add(dot);
          dots.push(dot);
        }
        this.eyeViews.push({ s, glow, dots, x: d.x, y: d.y, time: d.time });
      }
    }
    // (walls of the deep: a dark fill, and a glowing rim drawn additively so they show in the dark)
    const deepWall = (x: number, y: number, w: number, h: number, seed: number) => {
      const fill = new Sprite2D(canvasTexture(paintDeepRock(w, h, seed)), w + 24, h + 24, { pivot: [0.5, 0] });
      const rim = new Sprite2D(canvasTexture(paintDeepRim(w, h, seed)), w + 24, h + 24, { pivot: [0.5, 0], additive: true });
      fill.position.set(x + w / 2, y - 12, 1.13);
      rim.position.set(x + w / 2, y - 12, 1.14);
      g.add(fill, rim);
      return { fill, rim };
    };
    level.colliders.forEach((c, i) => {
      if (c.ghost) this.ghostViews.push(deepWall(c.x, c.y, c.w, c.h, i + 3));
    });
    (level.falseWalls ?? []).forEach((f, i) => this.falseViews.push(deepWall(f.x, f.y, f.w, f.h, i + 11)));
    for (const d of level.pearls ?? []) {
      const glow = new Sprite2D(this.glowTex, 200, 200, { additive: true, color: new THREE.Color('#fff0c0') });
      glow.position.set(d.x, d.y + 42, 1.12);
      const clam = new Sprite2D(this.cache.get('pearl-clam', paintPearlClam), 90, 76, { pivot: [0.5, 0] });
      clam.position.set(d.x, d.y - 4, 1.15);
      g.add(glow, clam);
      this.pearlGlows.push(glow);
    }
    for (const d of level.anchors ?? []) {
      const rack = new Sprite2D(this.cache.get('anchor-rack', paintAnchorRack), 80, 86, { pivot: [0.5, 0] });
      rack.position.set(d.x, d.y, 1.1);
      const glow = new Sprite2D(this.glowTex, 120, 120, { additive: true, color: new THREE.Color('#a0e8ff') });
      const anchor = new Sprite2D(this.cache.get('anchor', paintAnchor), 56, 64, { pivot: [0.5, 0] });
      g.add(rack, glow, anchor);
      this.anchorViews.push({ anchor, glow });
    }
    for (const d of level.notes ?? []) {
      const glow = new Sprite2D(this.glowTex, 150, 150, { additive: true, color: new THREE.Color('#c8e0ff') });
      glow.position.set(d.x, d.y, -0.13);
      const s = new Sprite2D(this.cache.get('silver-note', paintSilverNote), 48, 60, {});
      s.position.set(d.x, d.y, -0.12);
      g.add(glow, s);
      this.noteViews.push({ s, glow, x: d.x, y: d.y });
    }

    const springUp = this.cache.get('spring-up', () => paintSpring(false));
    const springDown = this.cache.get('spring-down', () => paintSpring(true));
    level.springs.forEach((sp) => {
      const s = new Sprite2D(springUp, 48, 40, { pivot: [0.5, 2 / 40] });
      s.position.set(sp.x + sp.w / 2, sp.y, 1.1);
      g.add(s);
      this.springs.push({ s, up: springUp, down: springDown, t: 9 });
    });

    // conveyors
    const beltCanvas = paintBelt();
    level.colliders.forEach((c) => {
      if (c.kind !== 'conveyor') return;
      const tex = canvasTexture(beltCanvas, true);
      tex.repeat.set(c.w / 64, 1);
      this.belts.push(tex);
      (tex as any).userData = { speed: c.surfaceVx };
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(c.w, 22),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }),
      );
      m.position.set(c.x + c.w / 2, c.y + 11, 1);
      g.add(m);
      // end caps
      for (const ex of [c.x, c.x + c.w]) {
        const cap = new Sprite2D(
          this.cache.get('cap', () => paintLampCap()),
          26,
          26,
        );
        cap.position.set(ex, c.y + 11, 1.1);
        g.add(cap);
      }
      // supports for raised belts
      if (c.y > 30) {
        for (const sx of [c.x + 30, c.x + c.w - 30]) {
          const leg = new THREE.Mesh(
            new THREE.PlaneGeometry(10, c.y),
            new THREE.MeshBasicMaterial({ color: 0x3a4252, transparent: true, depthTest: false, depthWrite: false }),
          );
          leg.position.set(sx, c.y / 2, -0.5);
          g.add(leg);
        }
      }
    });

    // lava
    for (const l of level.lava) {
      const top = l.y + l.h; // the surface (LAVA_TOP for pools at ground level)
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uTop: { value: top + 6 },
          uCore: { value: new THREE.Color(t.lava[0]) },
          uMid: { value: new THREE.Color(t.lava[1]) },
          uCrust: { value: new THREE.Color(t.lava[2]) },
          uGoo: { value: 0 },
        },
        vertexShader: lavaVert,
        fragmentShader: lavaFrag,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      this.lavaMats.push(mat);
      const w = l.w + 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 260), mat);
      m.position.set(l.x + l.w / 2, top + 10 - 130, -0.3);
      g.add(m);
      // heat haze glowing up out of the pit (sits above the surface so the lava itself keeps its contrast)
      const glow = new Sprite2D(this.glowTex, l.w * 1.4, 110, { additive: true, color: new THREE.Color(t.lava[1]).multiplyScalar(0.8) });
      glow.position.set(l.x + l.w / 2, top + 40, -0.25);
      g.add(glow);
      this.glows.push({ s: glow, base: 0.55, phase: l.x * 0.01 });
      // dark rim inside the pit walls
      for (const ex of [l.x, l.x + l.w]) {
        const wall = new THREE.Mesh(
          new THREE.PlaneGeometry(10, 200),
          new THREE.MeshBasicMaterial({ color: 0x140806, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false }),
        );
        wall.position.set(ex + (ex === l.x ? 5 : -5), top - 74, -0.2);
        g.add(wall);
      }
    }

    // bottomless machinery pits (factory) or dark chasms
    for (const p of level.pits) {
      // (where the ground tapers away like an island's edge, a gap is just open air: nothing to draw)
      if (rockPal) continue;
      const tex = canvasTexture(t.id === 'factory' ? paintPit(p.w) : paintPit(p.w, look.shadow, look.bokehColor));
      const s = new Sprite2D(tex, p.w, 200, { pivot: [0, 1] });
      s.position.set(p.x, 0, -0.4);
      g.add(s);
    }

    // syrup and static peels
    for (const r of level.syrup) {
      const s = new Sprite2D(canvasTexture(paintSyrup(r.w)), r.w + 10, 16, { pivot: [0, 0.5] });
      s.position.set(r.x - 5, r.y + 3, 1.2);
      g.add(s);
    }
    const peelTex = this.cache.get('peel', paintPeel);
    for (const r of level.peels) {
      const s = new Sprite2D(peelTex, 40, 16, { pivot: [0.5, 0.2] });
      s.position.set(r.x + r.w / 2, r.y, 1.3);
      g.add(s);
    }

    // signs
    for (const sg of level.signs) {
      const s = new Sprite2D(
        this.cache.get('sign-' + sg.icon, () => paintSign(sg.icon, t.id)),
        54,
        62,
        { pivot: [0.5, 0] },
      );
      s.position.set(sg.x, sg.y - 2, -0.6);
      g.add(s);
    }

    // the song tablet, softly glowing
    if (level.tablet) {
      const tb = level.tablet;
      const glow = new Sprite2D(this.glowTex, 220, 220, { additive: true, color: new THREE.Color('#ffd98a').multiplyScalar(0.35) });
      glow.position.set(tb.x, tb.y + 70, -0.62);
      g.add(glow);
      this.tabletGlow = glow;
      const s = new Sprite2D(this.cache.get('song-tablet', paintSongTablet), 96, 120, { pivot: [0.5, 0] });
      s.position.set(tb.x, tb.y - 4, -0.6);
      g.add(s);
    }

    // checkpoint lanterns
    const stoneLamp = t.id === 'meadow';
    const lanternOff = stoneLamp ? this.cache.get('stone-lantern-off', () => paintStoneLantern(false)) : this.cache.get('lantern-off', () => paintLantern(false));
    const lanternOn = stoneLamp ? this.cache.get('stone-lantern-on', () => paintStoneLantern(true)) : this.cache.get('lantern-on', () => paintLantern(true));
    // the stone lantern stands centred on the checkpoint, its flame 50 units up
    const lpx: [number, number] = stoneLamp ? [0.5, 0] : [18 / 48, 0];
    const flame: [number, number] = stoneLamp ? [0, 50] : [16, 54];
    for (const cp of level.checkpoints) {
      const off = new Sprite2D(lanternOff, 48, 96, { pivot: lpx });
      off.position.set(cp.x, cp.y - 2, -0.5);
      const on = new Sprite2D(lanternOn, 48, 96, { pivot: lpx });
      on.position.set(cp.x, cp.y - 2, -0.49);
      on.visible = false;
      const glow = new Sprite2D(this.glowTex, 150, 150, { additive: true, color: new THREE.Color('#ffb24a').multiplyScalar(0.9) });
      glow.position.set(cp.x + flame[0], cp.y + flame[1], -0.45);
      glow.visible = false;
      g.add(off, on, glow);
      this.lanterns.push({ off, on, glow, x: cp.x, y: cp.y, litT: -1 });
    }

    // the boss's Heart Container (shown once the arena is cleared)
    if (level.bosses.length > 0) {
      const glow = new Sprite2D(this.glowTex, 200, 200, { additive: true, color: new THREE.Color('#ff8aa6').multiplyScalar(0.6) });
      const rays = new Sprite2D(this.cache.get('rays', paintRays), 230, 230, { additive: true, color: new THREE.Color('#ffd890').multiplyScalar(0.32) });
      const s2 = new Sprite2D(t.id === 'meadow' ? this.cache.get('heart-filigree', paintFiligreeHeart) : this.cache.get('heart-container', paintHeartContainer), 84, 79);
      glow.position.z = 6.1;
      rays.position.z = 6.15;
      s2.position.z = 6.2;
      glow.visible = rays.visible = s2.visible = false;
      g.add(glow, rays, s2);
      this.container = { s: s2, glow, rays, shownT: 0 };
    }

    // treasure chests: royal ones hold equipment and glow softly until opened
    for (const def of level.chests) {
      const royal = !!def.item;
      const body = new Sprite2D(
        this.cache.get('chest-body-' + royal, () => paintChestBody(royal)),
        64,
        40,
        { pivot: [0, 0] },
      );
      body.position.set(def.x - 2, def.y - 2, -0.3);
      // the lid folds back: the closed lid shrinks into the hinge, then its underside rises behind
      const lid = new Sprite2D(
        this.cache.get('chest-lid-' + royal, () => paintChestLid(royal)),
        64,
        28,
        { pivot: [0.5, 0] },
      );
      lid.position.set(def.x + 30, def.y + 34, -0.29);
      const inside = new Sprite2D(
        this.cache.get('chest-in-' + royal, () => paintChestLidInside(royal)),
        64,
        34,
        { pivot: [0.5, 0] },
      );
      inside.position.set(def.x + 30, def.y + 32, -0.31);
      inside.visible = false;
      const mouth = new Sprite2D(this.cache.get('chest-mouth', paintChestMouth), 60, 18);
      mouth.position.set(def.x + 30, def.y + 36, -0.295);
      mouth.visible = false;
      const glow = new Sprite2D(this.glowTex, 190, 150, {
        additive: true,
        color: new THREE.Color(royal ? '#ffd27a' : '#ffe9b0').multiplyScalar(royal ? 0.55 : 0.3),
      });
      glow.position.set(def.x + 30, def.y + 30, -0.35);
      const rays = new Sprite2D(this.cache.get('rays', paintRays), 260, 260, { additive: true, color: new THREE.Color('#ffe2a0').multiplyScalar(0.45) });
      rays.position.set(def.x + 30, def.y + 40, -0.36);
      rays.visible = false;
      let item: Sprite2D | null = null;
      if (def.item) {
        item = new Sprite2D(
          this.cache.get('item-' + def.item, () => paintItem(def.item!)),
          76,
          76,
        );
        item.position.z = 6.3;
        item.visible = false;
      }
      // the Open prompt, which pops up over the chest when Vooo stands at it
      const prompt = new Sprite2D(this.cache.get('chest-prompt', paintChestPrompt), 120, 64, { pivot: [0.5, 0] });
      prompt.position.set(def.x + 30, def.y + 78, 6.2);
      prompt.visible = false;
      g.add(glow, rays, inside, body, mouth, lid, prompt);
      if (item) g.add(item);
      this.chests.push({ body, lid, inside, mouth, glow, rays, item, royal, prompt, shown: 0 });
    }

    // slingshot bells and the cloud bridges they summon
    for (const def of level.bells) {
      const bell = new Sprite2D(this.cache.get('bell', paintBell), 72, 90, { pivot: [0.5, 52 / 90] });
      bell.position.set(def.x, def.y, 0.6);
      const ring = new Sprite2D(this.glowTex, 120, 120, { additive: true, color: new THREE.Color('#ffe07a').multiplyScalar(0.5) });
      ring.position.set(def.x, def.y, 0.55);
      const bridge = new THREE.Group();
      const b = def.bridge;
      bridge.position.set(b.x, b.y + b.h, 0.4);
      const tex = this.cache.get('cloud-bridge', paintCloudBridge);
      const n = Math.max(1, Math.ceil(b.w / 104));
      const segs: Sprite2D[] = [];
      for (let i = 0; i < n; i++) {
        const sg = new Sprite2D(tex, 128, 40, { pivot: [0.5, 28 / 40] });
        sg.position.set(((i + 0.5) / n) * b.w, 0, i * 0.001);
        bridge.add(sg);
        segs.push(sg);
      }
      bridge.visible = false;
      g.add(ring, bell, bridge);
      this.bells.push({ bell, ring, bridge, segs });
    }

    // decorations behind the play field
    this.buildDecor(world);

    // ---------------------------------------------------------------- dynamic objects
    const coinTex = t.id === 'meadow' ? this.cache.get('coin-hex', () => paintHexGem()) : this.cache.get('coin', paintGem);
    level.coins.forEach((c, i) => {
      const s = new Sprite2D(coinTex, 28, 28);
      s.position.set(c.x, c.y, 3);
      const glow = new Sprite2D(this.glowTex, 56, 56, { additive: true, color: new THREE.Color('#5ef0c4').multiplyScalar(0.6) });
      glow.position.set(c.x, c.y, 2.9);
      g.add(glow, s);
      this.coins.push({ s, glow, x: c.x, y: c.y, phase: i * 0.37, taken: false, popT: 0 });
    });
    const heartTex = this.cache.get('heart', paintHeartPickup);
    level.hearts.forEach((h, i) => {
      const s = new Sprite2D(heartTex, 36, 34);
      s.position.set(h.x, h.y, 3);
      const glow = new Sprite2D(this.glowTex, 90, 90, { additive: true, color: new THREE.Color('#ff5a7a').multiplyScalar(0.8) });
      glow.position.set(h.x, h.y, 2.9);
      g.add(glow, s);
      this.hearts.push({ s, glow, x: h.x, y: h.y, phase: i, taken: false, popT: 0 });
    });
    const seedTex = this.cache.get('starSeed', paintStarSeed);
    level.starSeeds.forEach((sd, i) => {
      const s = new Sprite2D(seedTex, 40, 44, { pivot: [0.5, 1 - 26 / 44] });
      s.position.set(sd.x, sd.y, 3);
      const glow = new Sprite2D(this.glowTex, 150, 150, { additive: true, color: new THREE.Color('#ffd98a').multiplyScalar(0.85) });
      glow.position.set(sd.x, sd.y, 2.9);
      g.add(glow, s);
      this.starSeeds.push({ s, glow, x: sd.x, y: sd.y, phase: i * 1.7, taken: false, popT: 0 });
    });
    const memTex = this.cache.get('memory', paintMemory);
    (level.memories ?? []).forEach((m, i) => {
      const s = new Sprite2D(memTex, 44, 44);
      s.position.set(m.x, m.y, 3);
      const glow = new Sprite2D(this.glowTex, 190, 190, { additive: true, color: new THREE.Color('#ffd8b0').multiplyScalar(0.8) });
      glow.position.set(m.x, m.y, 2.9);
      g.add(glow, s);
      this.memories.push({ s, glow, x: m.x, y: m.y, phase: i * 2.3, taken: false, popT: 0 });
    });

    // movers
    const vines = t.id === 'jungle';
    const linkTex = vines ? this.cache.get('vine', paintVineLink) : this.cache.get('link', paintChainLink);
    const hookTex = vines ? this.cache.get('knot', paintVineKnot) : this.cache.get('hook', paintHook);
    level.movers.forEach((m) => {
      const body = new Sprite2D(canvasTexture(paintMoverBody(t, m.style, m.w)), m.w + 12, 34, { pivot: [0, 1] });
      body.position.z = 1.5;
      g.add(body);
      const entry: (typeof this.movers)[number] = { body };
      if (m.swing) {
        const chain = new THREE.Group();
        const n = Math.ceil(m.swing.length / 11);
        for (let k = 0; k < n; k++) {
          const link = new Sprite2D(linkTex, vines ? 10 : 8, 12);
          link.position.y = -k * 11 - 6;
          link.rotation.z = k % 2 ? 0 : 0;
          if (k % 2 && !vines) link.scale.x = 0.6;
          chain.add(link);
        }
        chain.position.set(m.swing.px, m.swing.py, 1.4);
        g.add(chain);
        entry.chain = chain;
        const hook = new Sprite2D(hookTex, 28, 30, { pivot: [0.5, 1] });
        hook.position.z = 1.45;
        g.add(hook);
        entry.hook = hook;
        if (vines) {
          // the vine climbs on up out of frame, and a tuft of canopy hides where it is tied
          const up = this.tiledQuad(this.cache.get('vineRep', paintVineLink, true), m.swing.px - 5, m.swing.py, 10, 600, 10, 50);
          up.position.z = 1.3;
          g.add(up);
          const tuft = new Sprite2D(this.cache.get('tuft', paintCanopyTuft), 180, 80);
          tuft.position.set(m.swing.px, m.swing.py + 14, 1.46);
          g.add(tuft);
          this.movers.push(entry);
          return;
        }
        // ceiling mount: a rock wedge with an iron ring the chain hangs from
        const mountTex = t.id === 'ridge' ? this.cache.get('mount-basalt', () => paintChainMount(true)) : this.cache.get('mount', () => paintChainMount());
        const mount = new Sprite2D(mountTex, 80, 40, { pivot: [0.5, 1 - 36 / 40] });
        mount.position.set(m.swing.px, m.swing.py, 1.46);
        g.add(mount);
      }
      this.movers.push(entry);
    });

    // crumbles
    level.crumbles.forEach((c, i) => {
      const crumble = painted ? (cr: boolean) => paintedCrumble(t.id, c.w, level.seed + i, cr) : (cr: boolean) => paintCrumble(t, c.w, level.seed + i, cr);
      const s = new Sprite2D(canvasTexture(crumble(false)), c.w + 8, 30, { pivot: [0, 1] });
      const cracked = new Sprite2D(canvasTexture(crumble(true)), c.w + 8, 30, { pivot: [0, 1] });
      s.position.set(c.x - 4, c.y + c.h + 2, 1.4);
      cracked.position.copy(s.position);
      cracked.visible = false;
      g.add(s, cracked);
      this.crumbles.push({ s, cracked, def: c });
    });

    // slicers
    const sawTex = this.cache.get('saw', paintSaw);
    const housingTex = this.cache.get('housing', paintSawHousing);
    const lampOn = this.cache.get('lampOn', () => paintLamp(true));
    const lampOff = this.cache.get('lampOff', () => paintLamp(false));
    for (const sl of level.slicers) {
      const saw = new Sprite2D(sawTex, sl.r * 2.35, sl.r * 2.35);
      saw.position.set(sl.x, sl.y, 2);
      const housing = new Sprite2D(housingTex, 40, 30, { pivot: [0.5, 0] });
      housing.position.set(sl.x, sl.y + sl.r + 30, 2.1);
      const on = new Sprite2D(lampOn, 12, 12);
      const off = new Sprite2D(lampOff, 12, 12);
      on.position.set(sl.x, sl.y + sl.r + 46, 2.2);
      off.position.copy(on.position);
      const glow = new Sprite2D(this.glowTex, 60, 60, { additive: true, color: new THREE.Color('#ff3a2a').multiplyScalar(1.4) });
      glow.position.copy(on.position);
      // arm
      const arm = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 400),
        new THREE.MeshBasicMaterial({ color: 0x3a4252, transparent: true, depthTest: false, depthWrite: false }),
      );
      arm.position.set(sl.x, sl.y + sl.r + 230, 1.9);
      g.add(arm, saw, housing, off, on, glow);
      this.slicers.push({ saw, housing, lampOn: on, lampOff: off, glow, y: sl.y });
    }

    // arena gates
    const gateTex = this.cache.get('gate', () => paintGate(t.id));
    const a = level.arena;
    // under water the gates reach the surface: a swimmer could otherwise go over them
    const GH = level.water ?? 300;
    this.gateH = GH;
    const gateL = new Sprite2D(gateTex, 28, GH, { pivot: [0, 0] });
    const gateR = new Sprite2D(gateTex, 28, GH, { pivot: [0, 0] });
    gateL.position.set(a.x0 - 28, GH, 4);
    gateR.position.set(a.x1, 0, 4);
    g.add(gateL, gateR);
    this.gates = { left: gateL, right: gateR, leftY: GH, rightY: level.bosses.length ? 0 : GH };
    // arena posts so the gates have something to slide into
    for (const px of [a.x0 - 14, a.x1 + 14]) {
      const post = new THREE.Mesh(
        new THREE.PlaneGeometry(44, 18),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(t.stone[2]), transparent: true, depthTest: false, depthWrite: false }),
      );
      post.position.set(px, GH + 5, 4.1);
      g.add(post);
    }

    // goal flag
    const pole = new Sprite2D(this.cache.get('pole', paintFlagPole), 20, 260, { pivot: [0.5, 0] });
    pole.position.set(level.goal.x, level.goal.y - 2, 0.9);
    g.add(pole);
    const clothGeo = new THREE.PlaneGeometry(72, 48, 12, 4);
    this.flagBase = (clothGeo.getAttribute('position').array as Float32Array).slice();
    this.flagCloth = new THREE.Mesh(
      clothGeo,
      new THREE.MeshBasicMaterial({ map: canvasTexture(paintFlagCloth()), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.flagCloth.position.set(level.goal.x + 40, level.goal.y + 220, 0.95);
    g.add(this.flagCloth);
    const flagGlow = new Sprite2D(this.glowTex, 220, 220, { additive: true, color: new THREE.Color('#ffe9a0').multiplyScalar(0.5) });
    flagGlow.position.set(level.goal.x + 30, level.goal.y + 200, 0.85);
    g.add(flagGlow);
    this.glows.push({ s: flagGlow, base: 0.55, phase: 0 });
  }

  /** A quad with world-anchored horizontal tiling (u = x / tileW) so neighbouring pieces line up. */
  private tiledQuad(tex: THREE.Texture, x: number, y: number, w: number, h: number, tileW: number, vSpan: number): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, (x + u * w) / tileW, 1 - (1 - v) * vSpan);
    }
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    m.position.set(x + w / 2, y + h / 2, 0);
    return m;
  }

  private buildDecor(world: World): void {
    const t = this.theme;
    const level = this.level;
    const rng = makeRng(level.seed * 7 + 3);
    const kinds = decorKinds(t);
    const variants = new Map<string, ReturnType<typeof paintDecor>[]>();
    const get = (k: string) => {
      let v = variants.get(k);
      if (!v) {
        v = [0, 1, 2].map((i) => paintDecor(t, k, level.seed + i * 101 + k.length * 7));
        variants.set(k, v);
      }
      return v[Math.floor(rng() * v.length)];
    };
    const texFor = new Map<HTMLCanvasElement, THREE.Texture>();
    let x = 200;
    while (x < level.length - 100) {
      const kind = kinds[Math.floor(rng() * kinds.length)];
      const art = get(kind);
      x += art.w * 0.5 + 40 + rng() * 140;
      // only on solid ground that has room
      // on the ground, wherever its surface is, as long as it is not too steep under the whole sprite
      const top = groundTop(world, x);
      const tl = groundTop(world, x - art.w * 0.35);
      const tr = groundTop(world, x + art.w * 0.35);
      // (nothing grows up through a roof of rock or a ledge overhead)
      const roofed = level.lands.some(
        (l) =>
          l.bottom !== undefined &&
          x + art.w / 2 > l.pts[0][0] &&
          x - art.w / 2 < l.pts[l.pts.length - 1][0] &&
          l.bottom > (top ?? 0) &&
          l.bottom < (top ?? 0) + art.h + 30,
      );
      if (top === null || tl === null || tr === null || roofed || Math.abs(tl - top) > 26 || Math.abs(tr - top) > 26) {
        x += 60;
        continue;
      }
      const inArena = x > level.arena.x0 - 40 && x < level.arena.x1 + 40;
      if (inArena && art.h > 120) continue;
      let tex = texFor.get(art.canvas);
      if (!tex) {
        tex = canvasTexture(art.canvas);
        texFor.set(art.canvas, tex);
      }
      const hanging = kind === 'lamp';
      const s = new Sprite2D(tex, art.w, art.h, { pivot: [0.5, hanging ? 1 : 0], color: 0xe6e0f0 });
      // hanging lamps keep their shade at the same height; the cord runs up past anything the camera can see
      const baseY = hanging ? top + 300 + art.h : Math.min(top, tl, tr) - 3;
      s.position.set(x, baseY, -2 - rng() * 0.5);
      // slightly darker and smaller further back for depth
      if (rng() < 0.35 && !hanging) {
        s.scale.setScalar(0.8);
        s.material.color.setScalar(0.78);
        s.position.z -= 1;
      }
      this.group.add(s);
      for (const gl of art.glows ?? []) {
        const glow = new Sprite2D(this.glowTex, gl.r * 2, gl.r * 2, { additive: true, color: new THREE.Color(gl.color).multiplyScalar(gl.intensity * 0.6) });
        const gy = hanging ? baseY - art.h + gl.y : baseY + gl.y;
        glow.position.set(x + gl.x, gy, -1);
        this.group.add(glow);
        this.glows.push({ s: glow, base: 1, phase: rng() * 6 });
      }
      x += art.w * 0.5;
    }
  }

  /** Skip pickup animations for everything already collected (after a seek or jump in time). */
  settle(world: World): void {
    const s = world.s;
    this.coins.forEach((c, i) => {
      c.taken = !!s.coinsTaken[i];
      c.popT = c.taken ? 1 : 0;
    });
    this.hearts.forEach((h, i) => {
      h.taken = !!s.heartsTaken[i];
      h.popT = h.taken ? 1 : 0;
    });
    this.starSeeds.forEach((h, i) => {
      h.taken = !!s.starSeedsTaken[i];
      h.popT = h.taken ? 1 : 0;
    });
    this.memories.forEach((h, i) => {
      h.taken = !!s.memoriesTaken[i];
      h.popT = h.taken ? 1 : 0;
    });
  }

  /** Squash a cushion or a spring when something bounces on it. */
  onEvent(e: SimEvent): void {
    if (e.t === 'bounce') {
      const c = this.cushions.get(e.id);
      if (c) c.t = 0;
    } else if (e.t === 'spring') {
      const sp = this.springs[e.index];
      if (sp) sp.t = 0;
    }
  }

  /** the strongest lean any plant has right now away from Vooo, and how many plants there are (for tests) */
  /** how far each chest's Open prompt has popped up (for tests) */
  chestPrompts(): number[] {
    return this.chests.map((c) => c.shown);
  }



  update(world: World, time: number, dt: number, ip?: Interp): void {
    // the surface sways gently from side to side and breathes
    // (all tiles move together so the seams never open)
    const sway = Math.sin(time * 0.7) * 10 + time * 14;
    for (const sf of this.surface) sf.s.position.x = sf.x + (sway % 512);
    // cushions wobble back after a bounce; springs stay down for a moment, then snap up
    for (const c of this.cushions.values()) {
      c.t += dt;
      const k = Math.exp(-c.t * 7) * Math.cos(c.t * 26);
      c.s.scale.set(1 + 0.16 * k, 1 - 0.3 * k, 1);
    }
    for (const sp of this.springs) {
      sp.t += dt;
      sp.s.material.map = sp.t < 0.12 ? sp.down : sp.up;
      const k = sp.t < 0.12 ? 0 : Math.exp(-(sp.t - 0.12) * 9) * Math.cos((sp.t - 0.12) * 30);
      sp.s.scale.set(1 - 0.08 * k, 1 + 0.25 * k, 1);
    }
    const s: WorldState = world.s;
    this.switchViews.forEach((v, i) => {
      if (s.switchesOn[i]) {
        v.s.material.map = v.on;
        v.glow.opacity = 0.6 + 0.2 * Math.sin(time * 3 + i);
      }
    });
    this.webViews.forEach((v, i) => {
      const t = s.websBurnt[i];
      v.visible = t < WEB_BURN_TIME;
      if (t >= 0) {
        // it catches: scorched orange, shrivelling up and away
        const u = Math.min(1, t / WEB_BURN_TIME);
        v.material.color.setRGB(1, 0.6 - 0.4 * u, 0.3 - 0.3 * u);
        v.opacity = 1 - u;
        v.scale.set(1 - 0.3 * u, 1 - 0.15 * u, 1);
      } else v.rotation.z = Math.sin(time * 0.9 + i) * 0.006;
    });
    this.flames.forEach((f, i) => {
      const k = Math.sin(time * 13 + i * 2.3) * 0.5 + Math.sin(time * 21 + i) * 0.5;
      f.s.scale.set(1 + 0.08 * k, 1 + 0.14 * Math.sin(time * 17 + i * 1.7), 1);
      f.glow.opacity = 0.5 + 0.08 * k;
    });
    this.torchViews.forEach((v, i) => {
      const lit = !!s.torchesLit[i];
      v.t = lit ? Math.min(1, v.t + dt * 2.5) : 0;
      v.s.material.map = lit ? v.lit : (v.s.material.map as THREE.Texture);
      v.flame.visible = lit;
      v.glow.visible = lit;
      if (lit) {
        // it catches with a leap, then burns steady
        const k = Math.sin(time * 13 + i * 2.3) * 0.5 + Math.sin(time * 21 + i) * 0.5;
        const grow = v.t < 1 ? 0.3 + 0.7 * v.t + 0.4 * Math.sin(v.t * Math.PI) : 1;
        v.flame.scale.set(grow * (1 + 0.08 * k), grow * (1 + 0.14 * Math.sin(time * 17 + i)), 1);
        v.glow.opacity = (0.55 + 0.08 * k) * Math.min(1, v.t * 2);
      }
    });
    this.stoneViews.forEach((v, i) => {
      const st = s.stones[i];
      v.position.set(st.x - 4, st.y - 4, 0.6);
      // a scrape and a shudder while it is pushed
      v.rotation.z = st.pushing > 0 && st.vx === 0 ? Math.sin(time * 40) * 0.008 : 0;
    });
    this.tangleViews.forEach((v, i) => {
      v.visible = !s.tanglesCut[i];
      // briars stir a little
      v.rotation.z = Math.sin(time * 1.3 + i * 2) * 0.012;
    });
    // true sight: the unseen rocks shimmer in, the false walls fade (flickering as it runs out)
    const sight = s.sight > 0 ? Math.min(1, s.sight * 2) * (s.sight < 3 ? 0.6 + 0.4 * Math.sin(time * 14) : 1) : 0;
    for (const v of this.ghostViews) {
      // unseen but for the faintest ripple; with true sight, there
      v.fill.opacity = 0.9 * sight;
      v.rim.opacity = sight > 0 ? sight : 0.05 + 0.04 * Math.sin(time * 1.7 + v.rim.position.x * 0.01);
    }
    for (const v of this.falseViews) {
      // a solid-looking wall; with true sight, a dashed ghost of one
      v.fill.opacity = 1 - 0.85 * sight;
      v.rim.opacity = 0.8 - 0.5 * sight + (sight > 0 ? 0.2 * Math.sin(time * 10) : 0);
    }
    this.pearlGlows.forEach((gl, i) => (gl.opacity = 0.45 + 0.2 * Math.sin(time * 2.4 + i) + 0.3 * sight));
    this.anchorViews.forEach((v, i) => {
      const a = s.anchors[i];
      const d = this.level.anchors![i];
      if (a.held) {
        // hugged to Vooo's chest, in front of him
        v.anchor.position.set(a.x, a.y + 6, 0.62);
        v.anchor.rotation.z = Math.sin(time * 3) * 0.08;
      } else if (a.placed) {
        v.anchor.position.set(a.x, a.y - 2, 1.15);
        v.anchor.rotation.z = 0.12;
      } else {
        // hanging on its rack, swaying in the current
        v.anchor.position.set(d.x, d.y + 14, 1.15);
        v.anchor.rotation.z = Math.sin(time * 1.3 + i) * 0.06;
      }
      // a faint glimmer to be noticed while it waits on the rack
      v.glow.visible = !a.held && !a.placed;
      v.glow.position.set(d.x, d.y + 46, 1.12);
      v.glow.opacity = 0.25 + 0.1 * Math.sin(time * 2);
    });
    this.noteViews.forEach((v, i) => {
      const taken = !!s.notesTaken[i];
      v.s.visible = v.glow.visible = !taken;
      if (taken) return;
      // while the song is going the notes still to take quiver, quicker as its time runs out
      const going = s.noteTime > 0;
      const rate = going ? 6 + (1 - s.noteTime / NOTE.gap) * 14 : 2.2;
      v.s.position.y = v.y + Math.sin(time * 2 + i) * 6;
      v.s.rotation.z = Math.sin(time * rate + i) * (going ? 0.18 : 0.08);
      v.glow.position.y = v.s.position.y;
      v.glow.opacity = going ? 0.7 + 0.3 * Math.sin(time * rate) : 0.35 + 0.1 * Math.sin(time * 2 + i);
    });
    this.eyeViews.forEach((v, i) => {
      const left = s.eyes[i];
      const awake = left > 0;
      v.s.material.map = awake ? this.eyeTex!.awake : this.eyeTex!.asleep;
      // asleep it breathes faintly, to be noticed; awake it glows, and pulses as time runs short
      const hurry = awake && left < 2 ? 0.5 + 0.5 * Math.sin(time * 18) : 1;
      v.glow.opacity = awake ? 0.75 * hurry : 0.12 + 0.06 * Math.sin(time * 2 + i);
      v.s.scale.setScalar(awake ? 1 + 0.04 * Math.sin(time * 9) : 1);
      const lit = Math.ceil((left / v.time) * v.dots.length);
      v.dots.forEach((d, k) => {
        d.visible = awake && k < lit;
        d.opacity = hurry;
      });
    });
    if (this.tabletGlow) {
      this.tabletFlare = Math.max(0, this.tabletFlare - dt * 0.6);
      this.tabletGlow.opacity = 0.65 + 0.35 * Math.sin(time * 1.6) + this.tabletFlare * 1.5;
      this.tabletGlow.scale.setScalar(1 + this.tabletFlare * 0.8);
    }
    this.gateViews.forEach((v, i) => {
      const t = s.stoneGatesT[i];
      // a gate shut again (an eye fell asleep) rises fast out of the ground
      const sunk = t < 0 ? 0 : Math.min(1, t / GATE_SINK_TIME);
      v.shown = t < 0 ? Math.max(0, v.shown - dt * 5) : sunk;
      const u = v.shown;
      // a shudder, then it grinds down into the earth
      const shake = t >= 0 && u < 1 ? Math.sin(time * 60) * 1.5 : 0;
      v.s.position.set(v.s.position.x - (v.s.userData.shake ?? 0) + shake, v.y - u * u * (v.h + 20), -0.2);
      v.s.userData.shake = shake;
      v.s.visible = u < 1 && v.h > 0;
      for (const l of v.lamps) {
        const lit = l.sw >= 0 ? s.switchesOn[l.sw] : l.torch >= 0 ? s.torchesLit[l.torch] : l.eye >= 0 ? s.eyes[l.eye] > 0 : l.note !== undefined ? s.notesTaken[l.note] : s.bells[l.bell].rung;
        l.s.position.set(l.x + shake, l.y - u * u * (v.h + 20), -0.15);
        l.socket.position.set(l.x + shake, l.y - u * u * (v.h + 20), -0.16);
        l.s.visible = u < 1 && lit;
        l.socket.visible = u < 1;
        l.s.opacity = 0.9 + 0.1 * Math.sin(time * 4 + l.x);
        l.s.scale.setScalar(1.6);
      }
      (v.notes ?? []).forEach((nl, k) => {
        nl.s.position.set(nl.x + shake, nl.y - u * u * (v.h + 20), -0.14);
        nl.s.visible = u < 1 && k < (v.lit ?? 0);
        nl.s.opacity = 0.85 + 0.15 * Math.sin(time * 5 + k);
      });
    });
    for (const m of this.motes) {
      // a dormant vent only wisps until its valve opens; then the column fills up from the bottom
      const woke = m.needs === undefined ? 1 : s.stoneGatesT[m.needs] < 0 ? 0 : Math.min(1, s.stoneGatesT[m.needs] / 1.5);
      const k = (m.phase + time * 0.32) % 1;
      m.s.position.set(m.x + Math.sin(time * 2 + m.phase * 20) * m.w * 0.35, m.y + k * m.h * Math.max(0.08, woke), 1.3);
      m.s.opacity = Math.sin(k * Math.PI) * 0.9 * (woke > 0 ? 1 : m.phase < 0.25 ? 0.5 : 0);
    }
    for (const m of this.lavaMats) m.uniforms.uTime.value = time;
    for (const f of this.falls) f.offset.y += dt * 1.6;
    for (const b of this.belts) {
      const sp = ((b as any).userData?.speed ?? 0) as number;
      b.offset.x -= (sp * dt) / 64;
    }
    for (const sl of this.sleepers) {
      const t = s.stoneGatesT[sl.needs];
      // asleep: wilted low and grey, breathing slowly; woken: springs up with a little overshoot
      const u = t < 0 ? 0 : Math.min(1, t / 0.7);
      const pop = t < 0 ? 0 : Math.sin(Math.min(1, t / 0.7) * Math.PI) * 0.12 * Math.max(0, 1 - t);
      const sy = 0.62 + 0.38 * u + pop + (t < 0 ? 0.02 * Math.sin(time * 1.4) : 0);
      if (sl.wilt) {
        // the wilted flower gives way to the bloom, which springs up from small
        sl.wilt.opacity = 1 - u;
        sl.s.opacity = u;
        sl.s.mesh.scale.set(170 * (1 + pop * 0.5), 120 * (0.5 + 0.5 * u + pop), 1);
        continue;
      }
      sl.s.mesh.scale.set(170 * (1 + pop * 0.5), 120 * sy, 1);
      // (asleep it is cooled and dimmed, never multiplied down to a black void)
      const grey = 0.78 + 0.22 * u;
      sl.s.material.color.setRGB(grey, grey * 0.95 + 0.05 * u, grey * 0.9 + 0.1 * u + (1 - u) * 0.08);
    }
    for (const gl of this.glows) {
      const woke = gl.needs === undefined ? 1 : s.stoneGatesT[gl.needs] < 0 ? 0.08 : Math.min(1, 0.08 + s.stoneGatesT[gl.needs] / 1.5);
      gl.s.opacity = gl.base * woke * (0.85 + 0.15 * Math.sin(time * 2.2 + gl.phase));
    }

    // coins
    this.coins.forEach((c, i) => {
      const taken = s.coinsTaken[i];
      if (taken && !c.taken) {
        c.taken = true;
        c.popT = 0;
      }
      if (c.taken) {
        c.popT += dt;
        const u = Math.min(1, c.popT / 0.25);
        c.s.position.y = c.y + u * 26;
        c.s.scale.setScalar(1 + u * 0.4);
        c.s.opacity = 1 - u;
        c.glow.opacity = 0;
        c.s.visible = u < 1;
        return;
      }
      if (!taken && c.taken) {
        c.taken = false;
      }
      const spin = Math.cos(time * 3.2 + c.phase);
      c.s.scale.set(Math.max(0.12, Math.abs(spin)), 1, 1);
      c.s.position.y = c.y + Math.sin(time * 2.4 + c.phase) * 3;
      c.s.material.color.setScalar(spin > 0 ? 1 : 0.86);
      c.s.visible = true;
      c.s.opacity = 1;
      c.glow.opacity = 0.7 + 0.3 * Math.sin(time * 4 + c.phase);
    });
    this.hearts.forEach((h, i) => {
      const taken = s.heartsTaken[i];
      if (taken) {
        h.popT += dt;
        const u = Math.min(1, h.popT / 0.4);
        h.s.scale.setScalar(1 + u);
        h.s.opacity = 1 - u;
        h.glow.opacity = 1 - u;
        return;
      }
      const beat = 1 + Math.max(0, Math.sin(time * 6)) * 0.12;
      h.s.scale.setScalar(beat);
      h.s.position.y = h.y + Math.sin(time * 2) * 4;
    });

    this.starSeeds.forEach((h, i) => {
      if (s.starSeedsTaken[i]) {
        h.popT += dt;
        const u = Math.min(1, h.popT / 0.6);
        h.s.scale.setScalar(1 + u * 0.8);
        h.s.position.y = h.y + u * 40;
        h.s.opacity = 1 - u;
        h.glow.opacity = 1 - u;
        return;
      }
      h.s.position.y = h.y + Math.sin(time * 1.6 + h.phase) * 5;
      h.s.rotation.z = Math.sin(time * 1.1 + h.phase) * 0.12;
      h.glow.opacity = 0.55 + 0.25 * Math.sin(time * 2.3 + h.phase);
      h.glow.scale.setScalar(1 + 0.08 * Math.sin(time * 2.3 + h.phase));
    });

    this.memories.forEach((h, i) => {
      if (s.memoriesTaken[i]) {
        // a found memory rises away and fades like a released lantern
        h.popT += dt;
        const u = Math.min(1, h.popT / 1.6);
        h.s.position.y = h.y + u * 160;
        h.glow.position.y = h.s.position.y;
        h.s.opacity = 1 - u;
        h.glow.opacity = (1 - u) * 0.8;
        return;
      }
      h.s.position.y = h.y + Math.sin(time * 1.2 + h.phase) * 8;
      h.glow.position.y = h.s.position.y;
      h.s.scale.setScalar(1 + 0.05 * Math.sin(time * 2 + h.phase));
      h.glow.opacity = 0.5 + 0.3 * Math.sin(time * 1.5 + h.phase);
    });

    // checkpoint lanterns light up once passed
    this.lanterns.forEach((l, i) => {
      const lit = s.checkpoint.index >= i;
      if (lit && l.litT < 0) l.litT = 0;
      if (!lit) l.litT = -1;
      l.off.visible = !lit;
      l.on.visible = lit;
      l.glow.visible = lit;
      if (lit) {
        l.litT += dt;
        const flare = Math.max(0, 1 - l.litT / 0.6);
        const flicker = 0.85 + 0.1 * Math.sin(time * 11 + i) + 0.05 * Math.sin(time * 23 + i * 2);
        // (in the pale, sunlit worlds the glow is dimmer: added to a bright sky and bloomed, a full
        // flare swallowed Vooo as he passed the lantern)
        l.glow.opacity = flicker * (this.paleWorld ? 0.5 : 1);
        l.glow.scale.setScalar(1 + flare * 0.45);
      }
    });

    // Heart Container: floats where the boss fell, then is raised over Vooo's head
    const ct = this.container;
    if (ct) {
      const c = s.container;
      const cut = s.cutscene && s.cutscene.kind === 'heartContainer' ? s.cutscene : null;
      const show = !!c && (!c.taken || !!cut);
      ct.s.visible = ct.glow.visible = ct.rays.visible = show;
      if (show && c) {
        ct.shownT += dt;
        let x = c.x;
        let y = c.y + Math.sin(time * 2.2) * 6;
        let k = Math.min(1, ct.shownT / 0.5);
        if (cut) {
          const p = s.player;
          const u = Math.min(1, (2.6 - cut.timer) / 0.5);
          x = p.x + p.w / 2;
          y = p.y + p.h + 40 + u * 14;
          k = 1 + 0.05 * Math.sin(time * 6);
        }
        const beat = 1 + Math.max(0, Math.sin(time * 5)) * 0.06;
        ct.s.position.set(x, y, 6.2);
        ct.s.scale.setScalar(k * beat);
        ct.glow.position.set(x, y, 6.1);
        ct.glow.opacity = 0.75 + 0.25 * Math.sin(time * 3);
        ct.glow.scale.setScalar(k);
        ct.rays.position.set(x, y, 6.15);
        ct.rays.rotation.z = time * 0.4;
        ct.rays.scale.setScalar(k * (cut ? 1.3 : 1));
        ct.rays.opacity = cut ? 0.9 : 0.55;
      } else ct.shownT = 0;
    }

    // treasure chests
    this.level.chests.forEach((def, i) => {
      const st = s.chests[i];
      const v = this.chests[i];
      if (!st || !v) return;
      // the Open prompt springs up while Vooo stands at the chest and shrinks away otherwise
      v.shown = Math.max(0, Math.min(1, v.shown + (s.chestNear === i && !st.opened ? dt * 6 : -dt * 8)));
      v.prompt.visible = v.shown > 0;
      if (v.prompt.visible) {
        const e = v.shown;
        const pop = e < 1 ? 1 + Math.sin(e * Math.PI) * 0.18 : 1;
        v.prompt.scale.setScalar(e * pop);
        v.prompt.position.y = def.y + 78 + Math.sin(time * 3) * 3;
      }
      if (!st.opened) {
        // a royal chest breathes light and its lid rattles now and then to invite Vooo
        const hop = v.royal ? Math.max(0, Math.sin(time * 3.2)) ** 8 : 0;
        v.lid.position.y = def.y + 34 + hop * 3;
        v.lid.rotation.z = Math.sin(time * 40) * 0.04 * hop;
        v.lid.visible = true;
        v.lid.scale.y = 1;
        v.inside.visible = v.mouth.visible = false;
        v.glow.opacity = v.royal ? 0.65 + 0.25 * Math.sin(time * 2.4) : 0.35;
        v.glow.visible = true;
        v.rays.visible = false;
        if (v.item) v.item.visible = false;
        return;
      }
      // the lid creaks open over half a second, the light flares and fades
      const t = st.t;
      const open = Math.min(1, Math.max(0, (t - 0.05) / 0.45));
      v.lid.rotation.z = 0;
      v.lid.position.y = def.y + 34;
      v.lid.visible = open < 0.5;
      v.lid.scale.y = Math.max(0.01, 1 - open * 2);
      v.inside.visible = open >= 0.5;
      const back = Math.min(1, (open - 0.5) * 2);
      v.inside.scale.y = Math.max(0.01, 1 - (1 - back) ** 3);
      v.mouth.visible = true;
      const flare = t < 4 ? Math.max(0, 1 - Math.abs(t - 0.6) / 1.2) : 0;
      v.glow.visible = flare > 0.01 || t < 99;
      v.glow.opacity = flare * 0.55;
      v.rays.visible = v.royal && t < 4;
      v.rays.opacity = flare * 0.5;
      v.rays.rotation.z = time * 0.35;
      v.rays.scale.setScalar(0.6 + flare * 0.6);
      if (v.item) {
        const cut = s.cutscene && s.cutscene.kind === 'item' ? s.cutscene : null;
        v.item.visible = !!cut;
        if (cut) {
          // the item rises out of the chest, then Vooo holds it high
          const p = s.player;
          const k = Math.min(1, t / 1.1);
          const sx = def.x + 30;
          const sy = def.y + 30;
          const hx = p.x + p.w / 2;
          const hy = p.y + p.h + 46;
          const e2 = k * k * (3 - 2 * k);
          v.item.position.set(sx + (hx - sx) * e2, sy + (hy - sy) * e2 + Math.sin(k * Math.PI) * 40, 6.3);
          v.item.scale.setScalar(0.5 + 0.5 * e2 + 0.04 * Math.sin(time * 6));
          v.rays.position.set(v.item.position.x, v.item.position.y, 6.2);
          v.rays.visible = true;
          v.rays.opacity = 0.85;
          v.glow.position.set(v.item.position.x, v.item.position.y, 6.1);
          v.glow.visible = true;
          v.glow.opacity = 0.9;
        } else {
          v.rays.position.set(def.x + 30, def.y + 40, -0.36);
          v.glow.position.set(def.x + 30, def.y + 30, -0.35);
        }
      }
    });

    // bells swing when hit; the cloud bridge puffs in from the middle
    this.level.bells.forEach((_def, i) => {
      const st = s.bells[i];
      const v = this.bells[i];
      if (!st || !v) return;
      if (!st.rung) {
        v.bell.rotation.z = Math.sin(time * 1.6 + i) * 0.06;
        v.ring.opacity = 0.35 + 0.25 * Math.sin(time * 4 + i);
        v.bridge.visible = false;
        return;
      }
      const t = st.t;
      v.bell.rotation.z = Math.sin(t * 14) * 0.5 * Math.exp(-t * 1.6);
      v.ring.opacity = 0.55 * Math.max(0, 1 - t / 0.9);
      v.ring.scale.setScalar(1 + t * 1.1);
      v.bridge.visible = true;
      const n = v.segs.length;
      v.segs.forEach((sg, k) => {
        const delay = (Math.abs(k - (n - 1) / 2) / Math.max(1, n / 2)) * 0.35;
        const u = Math.min(1, Math.max(0, (t - delay) / 0.3));
        const pop = u < 1 ? u * (1 + 0.25 * Math.sin(u * Math.PI)) : 1 + 0.03 * Math.sin(time * 2 + k);
        sg.scale.set(pop, pop, 1);
        sg.opacity = Math.min(1, u * 1.5);
      });
    });

    // slingshot pebbles
    while (this.pebbles.length < s.pebbles.length) {
      const pb = new Sprite2D(this.cache.get('pebble', paintPebble), 16, 16);
      this.group.add(pb);
      this.pebbles.push(pb);
    }
    this.pebbles.forEach((sp, i) => {
      const pb = s.pebbles[i];
      sp.visible = !!pb;
      if (pb) {
        sp.position.set(pb.x, pb.y, 5);
        sp.rotation.z = -s.time * 20;
      }
    });

    // movers
    this.level.movers.forEach((def, i) => {
      const st = s.movers[i];
      const v = this.movers[i];
      const [mx, my] = ip ? ip.get('m' + i, st.x, st.y) : [st.x, st.y];
      v.body.position.set(mx - 6, my + def.h + 8, 1.5);
      if (def.swing && v.chain && v.hook) {
        const ang = moverAngle(def, s.time);
        v.chain.rotation.z = ang;
        v.chain.scale.y = 1;
        const cx = mx + def.w / 2;
        const top = my + def.h;
        v.hook.position.set(cx, top + 28, 1.45);
        v.hook.rotation.z = ang * 0.5;
      }
    });

    // crumbles
    this.level.crumbles.forEach((def, i) => {
      const st = s.crumbles[i];
      const v = this.crumbles[i];
      const baseY = def.y + def.h + 2;
      if (st.stage === 'solid') {
        v.s.visible = true;
        v.cracked.visible = false;
        v.s.position.set(def.x - 4, baseY, 1.4);
        v.s.opacity = 1;
        v.s.rotation.z = 0;
      } else if (st.stage === 'shaking') {
        v.s.visible = false;
        v.cracked.visible = true;
        v.cracked.opacity = 1;
        v.cracked.rotation.z = 0;
        v.cracked.position.set(def.x - 4 + Math.sin(time * 70) * 1.8, baseY, 1.4);
      } else {
        v.s.visible = false;
        v.cracked.visible = true;
        const fallT = 3.2 - st.timer;
        v.cracked.position.set(def.x - 4, baseY - fallT * fallT * 500, 1.4);
        v.cracked.rotation.z = fallT * 0.6;
        v.cracked.opacity = Math.max(0, 1 - fallT * 1.5);
        if (st.timer < 0.5) {
          // fade back in where it belongs
          v.s.visible = true;
          v.s.rotation.z = 0;
          v.s.position.set(def.x - 4, baseY, 1.4);
          v.s.opacity = 1 - st.timer / 0.5;
        }
      }
    });

    // slicers
    this.level.slicers.forEach((def, i) => {
      const v = this.slicers[i];
      const ph = slicerPhase(def, s.time);
      const spin = ph.phase === 'on' ? 22 : ph.phase === 'warn' ? 6 + ph.u * 14 : 0.6;
      v.saw.rotation.z -= spin * dt;
      const retract = ph.phase === 'on' ? 0 : ph.phase === 'warn' ? 10 * (1 - ph.u) : 10;
      v.saw.position.y = v.y + retract;
      v.saw.material.color.setScalar(ph.phase === 'on' ? 1.15 : 0.75);
      const blink = ph.phase === 'warn' ? Math.sin(time * 30) > 0 : ph.phase === 'on';
      v.lampOn.visible = blink;
      v.lampOff.visible = !blink;
      v.glow.visible = blink;
    });

    // gates
    const targetL = s.gateLeftClosed ? 0 : this.gateH;
    const targetR = s.gateRightClosed ? 0 : this.gateH;
    this.gates.leftY += (targetL - this.gates.leftY) * Math.min(1, dt * (targetL === 0 ? 14 : 4));
    this.gates.rightY += (targetR - this.gates.rightY) * Math.min(1, dt * 4);
    this.gates.left.position.y = this.gates.leftY;
    this.gates.right.position.y = this.gates.rightY;

    // flag cloth waving
    const pos = this.flagCloth.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const bx = this.flagBase[i * 3];
      const by = this.flagBase[i * 3 + 1];
      const u = (bx + 36) / 72;
      arr[i * 3 + 1] = by + Math.sin(time * 5 + u * 5) * 4 * u - u * u * 3;
      arr[i * 3] = bx - Math.abs(Math.sin(time * 5 + u * 5)) * 2 * u;
    }
    pos.needsUpdate = true;
  }

  /** A memory seal being played: light its first `lit` notes (every song gate in the level). */
  setSongGateLit(lit: number): void {
    this.gateViews.forEach((v) => v.notes?.length && (v.lit = lit));
  }

  /** The Echo Tablet flares when the world answers a song. */
  flareTablet(): void {
    if (this.tabletGlow) this.tabletFlare = 1;
  }

  dispose(): void {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry && m.geometry.type !== 'PlaneGeometry') m.geometry.dispose();
      const mat = m.material as THREE.Material | undefined;
      if (mat) {
        (mat as THREE.MeshBasicMaterial).map?.dispose();
        mat.dispose();
      }
    });
    this.cache.dispose();
  }
}

function paintLampCap(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 104;
  c.height = 104;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(4, 4);
  ctx.beginPath();
  ctx.arc(13, 13, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#5a6478';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2a1a2e';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(13, 13, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffcf1f';
  ctx.fill();
  ctx.stroke();
  return c;
}

/** Soft light rays fanning out from the centre (treasure glow). Canvas 256 x 256. */
function paintRays(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.translate(128, 128);
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    const g = ctx.createLinearGradient(0, 0, 0, -128);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    const wdt = i % 2 ? 7 : 12;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-wdt, -128);
    ctx.lineTo(wdt, -128);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
  }
  const r = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  r.addColorStop(0, 'rgba(0,0,0,0)');
  r.addColorStop(0.7, 'rgba(0,0,0,0)');
  r.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = r;
  ctx.fillRect(-128, -128, 256, 256);
  return c;
}

/** A 4 x 256 vertical gradient texture (top of the canvas = top of the quad). */
function verticalRamp(stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [o, col] of stops) g.addColorStop(o, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  return c;
}
