// Procedural painted rock for the bodies of the ground and of raised blocks. It is computed per
// pixel in world space, so no two stretches of ground look alike and nothing ever tiles: warped
// stones of varying size lit as rounded forms from above, dark crevices between them, faint
// sediment bands, colour drifting across the level, and moss (or sand, or snow) settling on the
// upward faces near the top.
import * as THREE from 'three';

const vert = /* glsl */ `
attribute float aTop;
varying vec2 vW;
varying float vTop;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xy;
  vTop = aTop;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const frag = /* glsl */ `
uniform vec3 uLit; uniform vec3 uBase; uniform vec3 uDark; uniform vec3 uRim; uniform vec3 uMoss; uniform vec3 uMossDark;
uniform vec3 uGlow; uniform float uGlowAmt;
uniform float uSeed; uniform vec3 uShadow; uniform float uShadowAmt; uniform float uScale; uniform float uMoss2; uniform float uStone;
uniform float uRoots; uniform vec3 uBed; uniform float uBedAmt; uniform float uLayered;
varying vec2 vW;
varying float vTop;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

void main() {
  vec2 w = vW;
  float depth = max(0.0, vTop - w.y);
  float seed = uSeed;

  // (each part is only worked out at the depths where it shows: the soil, its stones, moss and roots
  // near the top, the bedrock facets further down; a cave's back wall is nearly all bedrock)
  bool deep = depth > 172.0 && uStone > 0.999;
  bool shallow = depth < 38.0;
  vec3 earth = uBase;
  if (!deep) {
  // ---- painted earth: broad masses of colour, no repeating pattern
  float big = fbm(w / 340.0 + seed);
  float mid = fbm(w / 90.0 + seed * 1.7);
  earth = mix(uBase, uLit, 0.18 + 0.42 * big);
  earth = mix(earth, uDark, 0.22 * smoothstep(0.45, 0.8, mid));

  // ---- strata that run parallel to the surface above, wavering, in a few flat tones
  float layer = depth / 46.0 + fbm(vec2(w.x / 260.0, depth / 90.0) + seed) * 1.6;
  float band = floor(layer);
  float bandTone = hash(vec2(band, seed));
  earth = mix(earth, mix(uDark, uBase, 0.55), 0.28 * step(0.62, bandTone));
  earth = mix(earth, mix(uBase, uLit, 0.6), 0.22 * step(bandTone, 0.22));
  // a thin dark seam along some strata edges, like a crack in a cliff face
  float seam = smoothstep(0.06, 0.0, abs(fract(layer) - 0.02)) * step(0.5, hash(vec2(band, seed + 3.0)));
  earth = mix(earth, uDark * 0.8, seam * 0.55 * uStone);
  }

  // ---- deeper down the soil gives way to bedrock: big chiseled facets in a few flat tones, with
  // dark cracks where they meet (voronoi cells, each lit by its own facing)
  float d1 = 9.0;
  float d2 = 9.0;
  vec3 facet = uBase;
  if (!shallow) {
  // (laid in courses, the facets are painted over, so they are only needed for the magma seams)
  if (uLayered < 0.5 || uGlowAmt > 0.0) {
  // (a far wall asks for finer facets: big ones read as paving laid over the screen)
  vec2 fq = w / (vec2(150.0, 95.0) * clamp(uScale, 0.35, 1.0));
  fq += (vec2(fbm(fq * 0.7 + seed), fbm(fq * 0.7 + seed + 3.0)) - 0.5) * 0.8;
  vec2 fi = floor(fq);
  vec2 fid = fi;
  vec2 c1 = fq;
  vec2 c2 = fq;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 cell = fi + vec2(float(i), float(j));
    vec2 c = cell + 0.15 + hash2(cell + seed * 1.3) * 0.7;
    float d = length(fq - c);
    if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = c; fid = cell; }
    else if (d < d2) { d2 = d; c2 = c; }
  }
  float facing = hash(fid + seed * 0.7);
  facet = facing < 0.3 ? mix(uBase, uLit, 0.55) : (facing < 0.72 ? mix(uBase, uLit, 0.15) : mix(uBase, uDark, 0.28));
  // (bedrock can be a different stone from the soil above it: grey rock under brown earth)
  facet = mix(facet, uBed * (facing < 0.3 ? 1.15 : (facing < 0.72 ? 0.95 : 0.72)), uBedAmt);
  // each facet is chiselled: a bevel along its edges, lit where the edge faces the light (upper
  // left), in shade where it faces away, so the bedrock reads as carved blocks, not flat paving
  float band = 1.0 - smoothstep(0.03, 0.16, d2 - d1);
  float facing2 = dot(normalize(c2 - c1 + 1e-4), normalize(vec2(-0.55, 0.85)));
  facet = mix(facet, mix(facet, uRim, 0.5), band * smoothstep(0.1, 0.6, facing2) * 0.55);
  facet = mix(facet, uDark, band * smoothstep(-0.1, -0.6, facing2) * 0.45);
  float crack = 1.0 - smoothstep(0.0, 0.035, d2 - d1);
  facet = mix(facet, uDark, crack * mix(0.3, 0.6, clamp(uScale, 0.0, 1.0)));
  }
  // (or layered: ledges of sandstone blocks stacked in courses, each course with a lit top lip and a
  // shaded underside, vertical joints between blocks, a fine grain)
  if (uLayered > 0.5) {
    float lyr = w.y / 62.0 + (fbm(vec2(w.x / 230.0, seed)) - 0.5) * 1.7 + (noise(vec2(w.x / 60.0, seed)) - 0.5) * 0.12;
    float row = floor(lyr);
    float fy = fract(lyr);
    float bw = 110.0 + 150.0 * hash(vec2(row, seed + 4.0));
    float bx = w.x / bw + hash(vec2(row, seed + 1.0)) + (noise(vec2(w.y / 20.0, row)) - 0.5) * 0.08;
    float col = floor(bx);
    float fx = fract(bx);
    float tone = hash(vec2(col, row) + seed);
    vec3 slab = uBed * (0.8 + 0.32 * tone);
    slab *= 0.92 + 0.16 * fbm(w / vec2(30.0, 9.0) + seed);
    slab = mix(slab, uBed * 1.28, smoothstep(0.8, 0.93, fy) * (1.0 - smoothstep(0.96, 1.0, fy)));
    slab = mix(slab, uDark, 0.55 * smoothstep(0.2, 0.0, fy));
    float joint = smoothstep(2.4, 0.6, min(fx, 1.0 - fx) * bw) * step(0.06, fy) * step(0.3, hash(vec2(col, row + 31.0) + seed)) * step(fy, 0.5 + 0.5 * hash(vec2(col, row) + seed + 2.0));
    slab = mix(slab, uDark, joint * 0.55);
    slab = mix(slab, uDark * 0.85, smoothstep(0.035, 0.0, fy) * 0.5);
    facet = slab;
  }
  }
  float bed = deep ? 1.0 : shallow ? 0.0 : smoothstep(60.0, 150.0, depth + 40.0 * (fbm(vec2(w.x / 120.0, seed)) - 0.5)) * uStone;
  earth = mix(earth, facet, bed);

  vec3 col = earth;
  if (!deep) {
  // ---- occasional stones bedded in the topsoil, cel-shaded: a lit cap and a shadowed underside
  vec2 q = w / (64.0 * uScale);
  q.y *= 1.35;
  q += (vec2(fbm(q * 0.4 + seed), fbm(q * 0.4 + seed + 5.0)) - 0.5) * 0.9;
  vec2 ip = floor(q);
  vec2 fp = fract(q);
  float stone = 0.0;
  float lit = 0.0;
  float stoneD = 9.0;
  vec3 stoneCol = uBase;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 cell = ip + g;
    float present = step(0.8, hash(cell + seed * 2.0)) * (1.0 - bed);
    vec2 o = hash2(cell + seed);
    vec2 r = g + 0.2 + o * 0.6 - fp;
    float size = 0.22 + 0.2 * hash(cell + 9.1);
    vec2 ar = abs(r * vec2(1.0, 1.25));
    float d = mix(length(ar), max(ar.x * 0.9 + ar.y * 0.45, ar.y * 1.1), 0.6) / size;
    float inside = present * (1.0 - smoothstep(0.92, 1.0, d));
    if (inside > stone) {
      stone = inside;
      stoneD = d;
      // toon terminator: the upper-left of the stone lit, the rest in shade
      lit = step(0.0, dot(-r, normalize(vec2(-0.5, 0.85))) + 0.08 * size);
      stoneCol = mix(uBase, uLit, 0.35 + 0.4 * hash(cell + 2.3));
    }
  }
  vec3 stoneShaded = mix(mix(stoneCol, uDark, 0.45), mix(stoneCol, uRim, 0.25), lit);
  // speckle in the stone, a coloured ink edge all round, and a bright lip where the light meets it
  stoneShaded *= 0.94 + 0.12 * noise(w / 2.6 + seed);
  float sEdge = smoothstep(0.7, 0.9, stoneD);
  stoneShaded = mix(stoneShaded, uDark * 0.75, sEdge * (1.0 - lit) * 0.7);
  stoneShaded = mix(stoneShaded, mix(stoneCol, uRim, 0.6), sEdge * lit * 0.55);
  col = mix(earth, stoneShaded, stone * uStone);
  // a soft dark rim under each stone where it sits in the earth
  col *= 1.0 - 0.18 * smoothstep(0.0, 1.0, stone) * (1.0 - lit) * uStone;
  }

  // ---- brush texture: short horizontal strokes of nearby tone
  float stroke = noise(vec2(w.x / 18.0 + w.y / 40.0, w.y / 5.0) + seed) - 0.5;
  float dab = noise(vec2(w.x / 46.0 - w.y / 70.0, w.y / 13.0) + seed * 1.9) - 0.5;
  float grit = noise(w / 2.2 + seed * 3.1) - 0.5;
  float lift = 0.1 * stroke + 0.12 * dab;
  col *= 1.0 + lift + 0.05 * grit;
  col *= mix(vec3(0.97, 0.99, 1.04), vec3(1.03, 1.0, 0.96), step(0.0, lift));
  // pebbles and grit in the topsoil: tiny cel stones, lit on top and shaded below
  if (!deep) {
    vec2 pq = w / 13.0;
    vec2 pc = floor(pq);
    vec2 po = hash2(pc + seed * 0.37);
    float pr = 0.07 + 0.17 * po.x * po.x;
    vec2 pd = (fract(pq) - (0.3 + 0.4 * po)) * vec2(1.0, 1.3 + 0.6 * po.y);
    float peb = step(0.8, hash(pc + seed + 41.0)) * (1.0 - smoothstep(pr * 0.8, pr, length(pd))) * (1.0 - bed * 0.6) * uStone;
    vec3 pebCol = pd.y > 0.02 ? mix(earth, uLit, 0.55) : mix(earth, uDark, 0.45);
    col = mix(col, pebCol, peb * 0.75);
  }

  // ---- moss and roots creeping down from the surface, thinning with depth
  if (depth < 92.0) {
  float reach = 22.0 + 40.0 * fbm(vec2(w.x / 60.0, seed));
  float zone = 1.0 - smoothstep(reach * 0.5, reach, depth);
  float drip = smoothstep(0.55, 0.75, fbm(vec2(w.x / 14.0, depth / 30.0) + seed)) * (1.0 - smoothstep(0.0, 90.0, depth));
  float moss = clamp(zone + drip * 0.8, 0.0, 1.0) * uMoss2;
  col = mix(col, mix(uMossDark, uMoss, 0.35 + 0.5 * step(0.5, fbm(w / 20.0))), moss);
  }

  // ---- roots reaching down from the surface: thin, wavering, forking, lit along one edge
  if (uRoots > 0.0 && depth < 200.0) {
    float cellW = 46.0;
    float cx = floor(w.x / cellW);
    float best = 0.0;
    float edge = 0.0;
    float rim = 0.0;
    float rShadow = 0.0;
    for (int i = -1; i <= 1; i++) {
      float c = cx + float(i);
      float h = hash(vec2(c, seed + 11.0));
      if (h < 0.35) continue;
      float len = 50.0 + 130.0 * hash(vec2(c, seed + 12.0));
      float x0 = (c + hash(vec2(c, seed + 13.0))) * cellW;
      for (int b = 0; b < 2; b++) {
        float fb = float(b);
        // a fork splits off partway down and wanders the other way
        float start = fb * len * (0.25 + 0.3 * h);
        float dd = depth - start;
        if (dd < 0.0) continue;
        float l = len * (1.0 - fb * 0.45);
        float t = dd / l;
        if (t > 1.0) continue;
        float rx = x0 + sin(depth / 23.0 + h * 9.0) * 6.0 + (fb > 0.5 ? (h - 0.5 > 0.0 ? 1.0 : -1.0) * dd * 0.45 : (h - 0.6) * dd * 0.25);
        float thick = mix(4.5 - fb * 1.5, 0.6, t);
        float d = abs(w.x - rx);
        float r = 1.0 - smoothstep(thick - 0.6, thick + 0.6, d);
        if (r > best) { best = r; edge = step(0.0, rx - w.x); rim = smoothstep(thick * 0.45, thick, d); }
        rShadow = max(rShadow, 1.0 - smoothstep(thick - 0.4, thick + 1.8, abs(w.x - 2.6 - rx)));
      }
    }
    // (light from the upper left: the root's left flank lit, its right flank in shade)
    vec3 rootCol = mix(mix(uBase, uLit, 0.3), uDark, 0.35);
    // roots are wood, whatever the stone: pulled toward bark brown so grey rock does not turn them grey
    // (the shader works in linear light, like the colour uniforms: this is sRGB #5f4029)
    rootCol = mix(rootCol, vec3(0.115, 0.052, 0.024), 0.7);
    rootCol *= 0.9 + 0.2 * noise(vec2(w.x / 2.0, depth / 7.0) + seed);
    rootCol = mix(rootCol, mix(rootCol, uRim, 0.45), rim * edge);
    rootCol = mix(rootCol, uDark * 0.8, rim * (1.0 - edge) * 0.75);
    float rootAmt = uRoots * (1.0 - bed * 0.7);
    col = mix(col, col * 0.72, rShadow * (1.0 - best) * 0.6 * rootAmt);
    col = mix(col, rootCol, best * rootAmt);
  }

  // ---- the earth sinks into shadow and the world's haze colour further down
  col *= 1.0 - 0.2 * smoothstep(30.0, 220.0, depth);
  col = mix(col, uShadow, uShadowAmt * smoothstep(50.0, 420.0, depth));
  // ---- (volcanic ground) magma glowing in the cracks between the bedrock facets, brighter deeper
  if (uGlowAmt > 0.0 && depth > 120.0) {
  float thin = 1.0 - smoothstep(0.0, 0.016, d2 - d1);
  // (only some seams glow, in patches, and only well below the surface)
  float vein = thin * bed * smoothstep(0.58, 0.72, fbm(w / 340.0 + seed * 2.1)) * smoothstep(120.0, 260.0, depth);
  col = mix(col, uGlow, uGlowAmt * vein);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export interface RockPalette {
  lit: string;
  base: string;
  dark: string;
  rim: string;
  moss: string;
  mossDark: string;
  /** magma glowing in the cracks (volcanic ground) */
  glow?: string;
  /** a different stone for the bedrock below the soil */
  bed?: string;
  /** roots hanging down through the topsoil */
  roots?: boolean;
  /** bedrock laid in courses of sandstone blocks rather than chiseled facets */
  layered?: boolean;
}

const base = new Map<string, THREE.ShaderMaterial>();

/** A rock material for one body of ground whose walkable top is at world y = `top`. */
export function rockMaterial(
  pal: RockPalette,
  seed: number,
  opts: { scale?: number; moss?: number; stone?: number; shadow?: string; shadowAmt?: number } = {},
): THREE.ShaderMaterial {
  const key = JSON.stringify(pal);
  let m = base.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: {
        uLit: { value: new THREE.Color(pal.lit) },
        uBase: { value: new THREE.Color(pal.base) },
        uDark: { value: new THREE.Color(pal.dark) },
        uRim: { value: new THREE.Color(pal.rim) },
        uMoss: { value: new THREE.Color(pal.moss) },
        uMossDark: { value: new THREE.Color(pal.mossDark) },
        uGlow: { value: new THREE.Color(pal.glow ?? '#000000') },
        uGlowAmt: { value: pal.glow ? 1 : 0 },
        uShadow: { value: new THREE.Color(0) },
        uShadowAmt: { value: 0 },
        uSeed: { value: 0 },
        uScale: { value: 1 },
        uMoss2: { value: 1 },
        uStone: { value: 1 },
        uRoots: { value: 0 },
        uBed: { value: new THREE.Color(pal.bed ?? '#000000') },
        uBedAmt: { value: pal.bed ? 0.85 : 0 },
        uLayered: { value: pal.layered ? 1 : 0 },
      },
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    base.set(key, m);
  }
  const c = m.clone();
  c.uniforms.uShadow.value = new THREE.Color(opts.shadow ?? '#000000');
  c.uniforms.uShadowAmt.value = opts.shadowAmt ?? 0;
  c.uniforms.uSeed.value = (seed % 97) * 0.37;
  c.uniforms.uScale.value = opts.scale ?? 1;
  c.uniforms.uMoss2.value = opts.moss ?? 1;
  c.uniforms.uStone.value = opts.stone ?? 1;
  c.uniforms.uRoots.value = pal.roots ? 1 : 0;
  return c;
}

/**
 * A mesh of earth under a surface line: columns from each surface point down to `depth` below it.
 * Each vertex carries the surface height above it, so the shader knows how deep every pixel is.
 */
/**
 * `ragged`: for floating lands, sag the underside below `floor` in an uneven, rocky line and round
 * it up into the top at both ends, so an island reads as a lump of earth rather than a slab.
 */
/**
 * `taper`: for ground that ends at a gap, the ends curve in underneath like the edge of an island
 * (a craggy overhang falling away into the depths) instead of dropping as a ruled vertical wall.
 */
export function earthGeometry(
  pts: [number, number][],
  depth: number,
  step = 24,
  floor?: number,
  ragged?: { amp: number; seed: number },
  taper?: { left: boolean; right: boolean; seed: number },
): THREE.BufferGeometry {
  // resample so long straight runs still get enough columns for the depth to interpolate well
  const cols: [number, number][] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x1 - x0 < 0.5) {
      cols.push([x0, y0]);
      continue;
    }
    const n = Math.max(1, Math.ceil((x1 - x0) / step));
    for (let k = 0; k < n; k++) cols.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  cols.push(pts[pts.length - 1]);
  const bottom = floor ?? Math.min(...pts.map((p) => p[1])) - depth;
  const pos: number[] = [];
  const top: number[] = [];
  const idx: number[] = [];
  const xa = cols[0][0];
  const xb = cols[cols.length - 1][0];
  const under = (x: number, y: number): number => {
    if (taper && !ragged) {
      // within R of a tapered end the underside rises to meet the top, in a bulging, craggy curve
      const R = Math.min(320, (xb - xa) / 2.2);
      const d = Math.min(taper.left ? x - xa : Infinity, taper.right ? xb - x : Infinity);
      if (d < R) {
        const u = d / R;
        const k = taper.seed;
        const crag = 1 + 0.12 * Math.sin(x * 0.09 + k) + 0.08 * Math.sin(x * 0.23 + k * 1.7);
        const drop = (y - bottom) * Math.pow(u, 1.6) * crag;
        return Math.min(y - 14 - 50 * Math.sqrt(u), y - 14 - drop);
      }
      return bottom;
    }
    if (!ragged || floor === undefined) return bottom;
    const k = ragged.seed;
    const n = 0.55 + 0.25 * Math.sin(x * 0.011 + k) + 0.15 * Math.sin(x * 0.037 + k * 2.3) + 0.05 * Math.sin(x * 0.13 + k * 0.7);
    const b = floor - ragged.amp * n;
    // round the ends up into the top: a quarter-ellipse over the last stretch
    const R = Math.min(90, (xb - xa) / 3);
    const d = Math.min(x - xa, xb - x);
    if (d >= R) return b;
    const t = Math.sqrt(1 - Math.pow(1 - d / R, 2));
    return y - 10 - (y - 10 - b) * t;
  };
  // The shading darkens with depth under the surface. Measured straight down from the top that
  // would turn the face of a tall cliff black, so each point takes the distance to the nearest
  // open air instead: up to the top, or across to a cliff face (a column whose top is lower) or
  // the land's end. Columns get rows down their height so that distance can vary within them.
  const tops = cols.map((c) => c[1]);
  const xs = cols.map((c) => c[0]);
  const REACH = 420;
  const effDepth = (i: number, y: number): number => {
    // distance (in a cheap metric) to the nearest point of the surface line, or the land's end
    let d = Math.max(0, tops[i] - y);
    if (d <= 0) return 0;
    for (const dir of [-1, 1]) {
      for (let j = i + dir; ; j += dir) {
        if (j < 0 || j >= cols.length) {
          d = Math.min(d, Math.abs((dir < 0 ? xa : xb) - xs[i]) + 30);
          break;
        }
        const dx = Math.abs(xs[j] - xs[i]);
        if (dx >= d || dx > REACH) break;
        d = Math.min(d, dx * 0.8 + Math.max(0, tops[j] - y));
      }
    }
    // (deep inside a mountain it is dim, never pitch black)
    return d < 320 ? d : 320 + (d - 320) * 0.15;
  };
  const ROW = 70;
  let base = 0;
  const rowsOf: number[] = [];
  cols.forEach(([x, y], i) => {
    const yb = under(x, y);
    const n = Math.max(1, Math.min(48, Math.ceil((y - yb) / ROW)));
    rowsOf.push(n);
    for (let r = 0; r <= n; r++) {
      const yy = y + ((yb - y) * r) / n;
      pos.push(x, yy, 0);
      top.push(yy + effDepth(i, yy));
    }
  });
  // stitch neighbouring columns (their row counts may differ): walk both down together
  const starts: number[] = [];
  for (const n of rowsOf) {
    starts.push(base);
    base += n + 1;
  }
  for (let i = 1; i < cols.length; i++) {
    const [a0, na] = [starts[i - 1], rowsOf[i - 1]];
    const [b0, nb] = [starts[i], rowsOf[i]];
    let ra = 0;
    let rb = 0;
    while (ra < na || rb < nb) {
      // advance whichever side lags (by fraction down its column)
      if (rb >= nb || (ra < na && (ra + 1) / na <= (rb + 1) / nb)) {
        idx.push(a0 + ra, a0 + ra + 1, b0 + rb);
        ra++;
      } else {
        idx.push(a0 + ra, b0 + rb + 1, b0 + rb);
        rb++;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1));
  g.setIndex(idx);
  return g;
}

/**
 * A ribbon following a surface line: `above` units over it to `below` under it, textured with a
 * horizontally tiling strip (u in world units / tileW). Grass and rims hang along slopes this way.
 */
/** `wobble` (0..1) lets the depth below the line wander along its length, so a grass edge reads as clumps, not a ruled band. */
export function ribbonGeometry(pts: [number, number][], above: number, below: number, tileW: number, step = 16, wobble = 0): THREE.BufferGeometry {
  const cols: [number, number][] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x1 - x0 < 0.5) continue;
    const n = Math.max(1, Math.ceil((x1 - x0) / step));
    for (let k = 0; k < n; k++) cols.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  cols.push(pts[pts.length - 1]);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  cols.forEach(([x, y], i) => {
    const k = 1 + wobble * (0.55 * Math.sin(x * 0.013) + 0.3 * Math.sin(x * 0.041 + 1.7) + 0.15 * Math.sin(x * 0.11 + 0.4));
    pos.push(x, y + above, 0, x, y - below * k, 0);
    uv.push(x / tileW, 1, x / tileW, 0);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------------------------
// The factory's floors: brickwork under a riveted steel deck, with steel pilasters at intervals;
// a catwalk (a thin floating floor) is a steel truss girder instead, the factory showing through
// its lattice.
const fragFactory = /* glsl */ `
uniform vec3 uLit; uniform vec3 uBase; uniform vec3 uDark; uniform vec3 uRim;
uniform float uSeed; uniform vec3 uShadow; uniform float uShadowAmt; uniform float uGirder; uniform float uDeckY; uniform float uTemple;
varying vec2 vW;
varying float vTop;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
const vec3 STEEL_LIT = vec3(0.80, 0.76, 0.68);
const vec3 STEEL = vec3(0.44, 0.42, 0.40);
const vec3 STEEL_DARK = vec3(0.13, 0.12, 0.12);
const vec3 BRASS = vec3(0.92, 0.70, 0.34);

// a rivet: a lit dome with a dark rim
vec3 rivet(vec3 col, vec2 d, float r) {
  float l = length(d);
  float inside = 1.0 - smoothstep(r - 0.8, r, l);
  float lit = clamp(0.5 - dot(d / r, vec2(0.6, -0.8)) * 0.6, 0.0, 1.0);
  vec3 c = mix(STEEL_DARK, STEEL_LIT * 1.1, lit);
  return mix(col, c, inside);
}

void main() {
  vec2 w = vW;
  float depth = max(0.0, vTop - w.y);
  float seed = uSeed;
  float grime = fbm(w / 170.0 + seed);
  vec3 col;
  float alpha = 1.0;

  // ---- the steel deck plate along the top, with a bright worn edge and a row of rivets
  float deckH = 22.0;
  vec3 deck = mix(STEEL, STEEL_LIT, 0.35 + 0.25 * fbm(vec2(w.x / 40.0, seed)));
  deck = mix(deck, STEEL_LIT * 1.15, smoothstep(4.0, 0.5, depth));
  deck = mix(deck, BRASS, 0.55 * smoothstep(2.5, 0.0, abs(depth - 6.0)));
  deck *= 1.0 - 0.35 * smoothstep(12.0, deckH, depth);
  float rx = mod(w.x + seed * 11.0, 38.0) - 19.0;
  deck = rivet(deck, vec2(rx, depth - 14.0), 3.0);

  if (uGirder > 0.5) {
    // ---- a truss girder: top and bottom flanges, a lattice of diagonals and verticals
    float H = max(40.0, uGirder);
    depth = uDeckY - w.y;
    float bot = H - depth;
    float flange = step(depth, deckH) + step(bot, 12.0);
    float P = 2.0 * (H - 34.0);
    float u = w.x + seed * 23.0;
    float v = depth - deckH;
    float d1 = abs(fract((u + v) / P + 0.5) - 0.5) * P;
    float d2 = abs(fract((u - v) / P + 0.5) - 0.5) * P;
    float post = abs(fract(u / P + 0.5) - 0.5) * P;
    float bar = 1.0 - smoothstep(4.5, 6.0, min(min(d1, d2), post * 1.6));
    vec3 beam = mix(STEEL, STEEL_LIT, 0.25 + 0.3 * grime);
    beam = mix(beam, STEEL_DARK, 0.35 * smoothstep(5.0, 1.0, min(d1, d2)) * (1.0 - step(depth, deckH)));
    vec3 lower = mix(STEEL * 0.8, STEEL_LIT * 0.8, smoothstep(12.0, 4.0, bot));
    lower = rivet(lower, vec2(rx, bot - 6.0), 2.4);
    col = depth < deckH ? deck : (bot < 12.0 ? lower : beam);
    alpha = clamp(flange + bar, 0.0, 1.0);
    col *= 1.0 - 0.25 * smoothstep(0.5, 0.85, grime);
    col = mix(col, uShadow, uShadowAmt * 0.4);
    gl_FragColor = vec4(col, alpha);
    return;
  }

  if (uTemple > 0.5) {
    // ---- an old temple wall: big dressed stone blocks, mossy and cracked, with carved columns
    float th = 56.0;
    float trow = floor(w.y / th);
    // (each course cut to its own block length, set at its own offset: no ruled grid)
    float tw = 92.0 + 70.0 * hash(vec2(trow, seed + 9.0));
    float tx = w.x / tw + hash(vec2(trow, seed + 5.0)) + seed;
    vec2 tc = vec2(floor(tx), trow);
    vec2 tf = vec2(fract(tx) * tw, fract(w.y / th) * th);
    // (distance to the block's edge, its corners rounded off by wear: a rounded-box distance)
    vec2 tq = vec2(7.0) - vec2(min(tf.x, tw - tf.x), min(tf.y, th - tf.y));
    float te = 7.0 - length(max(tq, 0.0)) - min(max(tq.x, tq.y), 0.0);
    // (worn joints: each block's edges chipped by its own amount, never a ruled black grid)
    float tt = hash(tc + seed);
    float joint = (1.0 - smoothstep(1.0, 3.0 + 4.0 * hash(tc + seed + 7.0), te)) * (0.55 + 0.45 * fbm(w / 30.0 + seed));
    vec3 stone = mix(uBase, uLit, 0.2 + 0.4 * tt);
    // each block a dressed face with a chamfer all round: lit where the chamfer faces the light (top
    // and left), in shade where it turns away (bottom and right), and the face itself a little
    // brighter toward its upper-left corner, so the blocks stand proud of the joints
    float bev = 1.0 - smoothstep(3.0, 9.0, te);
    float lit = smoothstep(8.0, 2.0, th - tf.y) + 0.7 * smoothstep(8.0, 2.0, tf.x);
    float shd = smoothstep(8.0, 2.0, tf.y) + 0.7 * smoothstep(8.0, 2.0, tw - tf.x);
    stone *= 1.0 + bev * (0.2 * min(lit, 1.0) - 0.26 * min(shd, 1.0));
    stone *= 0.93 + 0.12 * (tf.y / th) * (1.0 - 0.5 * tf.x / tw);
    stone *= 1.0 + 0.1 * (fbm(w / 14.0 + seed) - 0.5);
    // weathering: pits and small spalls scattered over the faces
    float pit = smoothstep(0.66, 0.86, noise(w / 7.0 + seed * 5.0)) * smoothstep(0.45, 0.7, fbm(w / 50.0 + seed));
    stone = mix(stone, uDark, pit * 0.22);
    // a carved band of glyphs on some courses
    float glyphRow = step(0.8, hash(vec2(trow, seed + 4.0)));
    float glyph = glyphRow * step(0.55, hash(floor(w / vec2(22.0, 18.0)) + seed)) * smoothstep(10.0, 14.0, tf.y) * smoothstep(10.0, 14.0, th - tf.y);
    // (soft-edged carving, not square pixels)
    stone = mix(stone, uDark, glyph * 0.18 * (0.6 + 0.4 * fbm(w / 6.0)));
    // moss creeping over the stones and dripping down the joints
    float moss = smoothstep(0.55, 0.8, fbm(w / 120.0 + seed * 3.0)) + joint * smoothstep(0.4, 0.7, fbm(w / 40.0));
    stone = mix(stone, uRim, clamp(moss, 0.0, 1.0) * 0.45);
    col = mix(stone, mix(uDark, uBase, 0.35), joint * 0.5);
    // carved columns at intervals
    float cx = mod(w.x + seed * 41.0, 760.0);
    if (cx < 70.0) {
      float flute = 0.5 + 0.5 * cos(cx / 70.0 * 6.2831 * 3.0);
      vec3 colm = mix(uBase, uLit, 0.35 + 0.35 * flute) * (1.0 - 0.45 * smoothstep(50.0, 70.0, cx)) * (0.8 + 0.4 * smoothstep(0.0, 14.0, cx));
      col = mix(colm, uRim, 0.25 * smoothstep(0.6, 0.85, fbm(w / 60.0 + seed)));
    }
    // vines and roots hanging down the wall from under the ledge, leafy, a grape cluster on some
    // (the temple mockup: the old stones are draped, never bare)
    // (the halls are storeys tall, so the vines hang in tiers down the whole wall)
    // (measured down from fixed world heights, not from the wall's top: that is interpolated
    // between the wall's corners and would stretch the leaves lower down)
    float vy = 8000.0 - w.y;
    float vtier = floor(vy / 540.0);
    float vd = mod(vy, 540.0);
    // (a small offset from the seed: the seed times anything is too big a float for a thin stem)
    float voff = fract(seed * 0.0137) * 1500.0 + vtier * 61.0;
    float vcol = floor((w.x + voff) / 150.0);
    float vh = hash(vec2(vcol, 21.0 + vtier * 7.0 + fract(seed * 0.031) * 50.0));
    if (vh > 0.3) {
      float vlen = 300.0 + 240.0 * hash(vec2(vcol, 22.0 + vtier * 7.0));
      float vx0 = (vcol + 0.2 + 0.6 * hash(vec2(vcol, 23.0 + vtier * 7.0))) * 150.0 - voff;
      float sway = sin(vd / 46.0 + vh * 6.0) * 9.0 + sin(vd / 17.0 + vh * 3.0) * 3.0;
      float dx = w.x - (vx0 + sway);
      float fade = 1.0 - smoothstep(vlen * 0.8, vlen, vd);
      vec3 VD = vec3(0.15, 0.27, 0.15);
      vec3 VL = vec3(0.46, 0.64, 0.28);
      // a soft shadow cast on the stone to the lower right, then the stem itself
      col *= 1.0 - 0.3 * (1.0 - smoothstep(1.5, 5.0, abs(dx - 4.0))) * fade;
      float stem = (1.0 - smoothstep(1.3, 2.4, abs(dx))) * fade;
      col = mix(col, mix(VD, VL, step(dx, -0.4) * 0.6 + 0.15), stem);
      // leaves in pairs down the strand, lit on their upper side
      float li = floor(vd / 16.0);
      float side = mod(li, 2.0) * 2.0 - 1.0;
      vec2 lp = vec2(dx - side * 6.5, mod(vd, 16.0) - 8.0);
      lp = vec2(lp.x * 0.94 + lp.y * 0.34 * side, lp.y * 0.94 - lp.x * 0.34 * side);
      float leaf = (1.0 - smoothstep(0.85, 1.0, length(lp / vec2(7.0, 3.8)))) * step(vd, vlen * 0.95) * step(10.0, vd);
      col = mix(col, mix(VD, VL, smoothstep(2.5, -2.5, lp.y)), leaf);
      if (vh > 0.72) {
        // a hanging cluster of grapes partway down
        vec2 gp = vec2(dx - 8.0, vd - vlen * 0.5);
        float gr = 0.0;
        float gl = 0.0;
        for (int i = 0; i < 7; i++) {
          float fi = float(i);
          vec2 o = fi < 3.0 ? vec2(fi * 6.5 - 6.5, 0.0) : fi < 5.0 ? vec2((fi - 3.0) * 6.5 - 3.2, 6.0) : fi < 6.0 ? vec2(0.0, 12.0) : vec2(0.0, -6.0);
          vec2 q = gp - o;
          float d = length(q);
          gr = max(gr, 1.0 - smoothstep(3.2, 4.0, d));
          gl = max(gl, (1.0 - smoothstep(1.0, 2.2, length(q + vec2(1.3, 1.3)))) * (1.0 - smoothstep(3.2, 4.0, d)));
        }
        vec3 G = mix(vec3(0.24, 0.1, 0.38), vec3(0.5, 0.28, 0.72), 0.5 + 0.5 * smoothstep(3.0, -3.0, gp.y - 4.0));
        col = mix(col, G, gr);
        col = mix(col, vec3(0.78, 0.62, 0.95), gl * 0.6);
      }
    }
    col *= 1.0 - 0.35 * smoothstep(0.5, 0.9, grime);
    // broad pools of light and shade across the wall, as if lit by shafts from above
    col *= 0.72 + 0.5 * smoothstep(0.3, 0.75, fbm(w / 520.0 + seed * 2.0));
    col = mix(col, uShadow, uShadowAmt * 0.5);
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  // ---- brickwork in running bond, each brick its own tone, bevelled, sooty in patches
  float bh = 26.0;
  float bw = 62.0;
  // (courses run level, whatever the floor above does)
  float yy = -w.y;
  float row = floor(yy / bh);
  float bx = w.x / bw + mod(row, 2.0) * 0.5 + seed;
  vec2 cell = vec2(floor(bx), row);
  vec2 f = vec2(fract(bx) * bw, fract(yy / bh) * bh);
  float edge = min(min(f.x, bw - f.x), min(f.y, bh - f.y));
  float mortar = 1.0 - smoothstep(1.2, 2.8, edge);
  float tone = hash(cell + seed);
  vec3 brick = mix(uBase, uLit, 0.08 + 0.32 * tone);
  brick = mix(brick, uDark, 0.3 * step(0.86, hash(cell + 7.0)));
  // (old, sooty brick: the colour half gone out of it)
  brick = mix(brick, vec3(dot(brick, vec3(0.3, 0.55, 0.15))), 0.3);
  brick *= 1.0 + 0.16 * smoothstep(5.0, 2.0, f.y) - 0.18 * smoothstep(bh - 5.0, bh - 2.0, f.y);
  brick *= 1.0 + 0.07 * (noise(w / vec2(9.0, 4.0) + seed) - 0.5);
  brick = mix(brick, uDark, 0.55 * smoothstep(0.4, 0.85, grime));
  col = mix(brick, uDark * 0.75, mortar * 0.9);
  // the shadow of the deck's lip on the wall just under it
  col = depth < deckH ? deck : col * (1.0 - 0.55 * smoothstep(deckH + 12.0, deckH, depth));

  // ---- steel pilasters at intervals, riveted down both sides
  float px = mod(w.x + seed * 37.0, 560.0);
  if (px < 36.0 && depth > deckH) {
    vec3 pil = mix(STEEL * 0.7, STEEL_LIT * 0.75, 0.15 + 0.45 * smoothstep(30.0, 6.0, px));
    pil *= 1.0 - 0.5 * smoothstep(28.0, 36.0, px);
    float ry = mod(w.y + seed, 34.0) - 17.0;
    pil = rivet(pil, vec2(px - 7.0, ry), 2.6);
    pil = rivet(pil, vec2(px - 27.0, ry), 2.6);
    col = mix(pil, STEEL_DARK, 0.3 * smoothstep(0.55, 0.85, grime));
  }

  // ---- deeper down it all sinks into the dark of the factory floor below
  col *= 1.0 - 0.45 * smoothstep(30.0, 280.0, depth);
  col = mix(col, uShadow, uShadowAmt * smoothstep(60.0, 520.0, depth));
  gl_FragColor = vec4(col, alpha);
}`;

const factoryBase = new Map<string, THREE.ShaderMaterial>();

/** The factory's ground: brick under a steel deck; `girder` (the catwalk's height) makes a truss girder. */
export function factoryMaterial(
  pal: RockPalette,
  seed: number,
  opts: { shadow?: string; shadowAmt?: number; girder?: number; deckY?: number; temple?: boolean } = {},
): THREE.ShaderMaterial {
  const key = JSON.stringify(pal);
  let m = factoryBase.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: {
        uLit: { value: new THREE.Color(pal.lit) },
        uBase: { value: new THREE.Color(pal.base) },
        uDark: { value: new THREE.Color(pal.dark) },
        uRim: { value: new THREE.Color(pal.rim) },
        uShadow: { value: new THREE.Color(0) },
        uShadowAmt: { value: 0 },
        uSeed: { value: 0 },
        uGirder: { value: 0 },
        uDeckY: { value: 0 },
        uTemple: { value: 0 },
      },
      vertexShader: vert,
      fragmentShader: fragFactory,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    factoryBase.set(key, m);
  }
  const c = m.clone();
  c.uniforms.uShadow.value = new THREE.Color(opts.shadow ?? '#000000');
  c.uniforms.uShadowAmt.value = opts.shadowAmt ?? 0;
  c.uniforms.uSeed.value = (seed % 97) * 0.37;
  c.uniforms.uGirder.value = opts.girder ?? 0;
  c.uniforms.uDeckY.value = opts.deckY ?? 0;
  c.uniforms.uTemple.value = opts.temple ? 1 : 0;
  return c;
}
