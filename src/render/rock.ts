// Procedural painted rock for the bodies of the ground and of raised blocks. It is computed per
// pixel in world space, so no two stretches of ground look alike and nothing ever tiles: warped
// stones of varying size lit as rounded forms from above, dark crevices between them, faint
// sediment bands, colour drifting across the level, and moss (or sand, or snow) settling on the
// upward faces near the top.
import * as THREE from 'three';

const vert = /* glsl */ `
varying vec2 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xy;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const frag = /* glsl */ `
uniform vec3 uLit; uniform vec3 uBase; uniform vec3 uDark; uniform vec3 uRim; uniform vec3 uMoss; uniform vec3 uMossDark;
uniform float uTop; uniform float uSeed; uniform float uScale; uniform float uMoss2; uniform float uStone;
varying vec2 vW;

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
  float depth = uTop - w.y;
  // stone size drifts along the level: fields of big boulders, then rubble
  float region = noise(vec2(w.x / 900.0 + uSeed, uSeed));
  float sc = uScale * mix(0.7, 1.4, region);
  vec2 q = w / (30.0 * sc);
  q.y *= 1.8;
  vec2 warp = vec2(fbm(q * 0.33 + uSeed), fbm(q * 0.33 + uSeed + 7.3));
  q += (warp - 0.5) * 1.1;

  // voronoi stones: nearest centre, distance to the cell edge, and the stone's id
  vec2 ip = floor(q); vec2 fp = fract(q);
  vec2 best = vec2(0.0); vec2 bestCell = vec2(0.0); float d1 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = hash2(ip + g + uSeed);
    vec2 r = g + o - fp;
    float d = dot(r, r);
    if (d < d1) { d1 = d; best = r; bestCell = ip + g; }
  }
  float edge = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = hash2(ip + g + uSeed);
    vec2 r = g + o - fp;
    if (dot(best - r, best - r) > 0.0001) edge = min(edge, dot(0.5 * (best + r), normalize(r - best)));
  }
  float id = hash(bestCell + uSeed * 3.0);
  // each stone is a rounded dome: the normal tilts toward the edges
  vec2 dc = -best;
  float rr = length(dc);
  float bevel = smoothstep(0.02, 0.32, edge);
  vec3 n = normalize(vec3(dc * (1.0 - bevel) * 2.2 + (vec2(noise(w / 6.0), noise(w / 6.0 + 9.0)) - 0.5) * 0.5, 1.0));
  vec3 L = normalize(vec3(-0.3, 0.85, 0.55));
  float diff = clamp(dot(n, L), 0.0, 1.0);

  // per-stone colour, with mottling, speckle and the occasional darker or paler stone
  vec3 stoneCol = mix(uBase, uLit, 0.2 + 0.5 * id);
  stoneCol = mix(stoneCol, uDark, 0.45 * step(0.82, hash(bestCell + 4.7)));
  stoneCol *= 0.82 + 0.36 * fbm(w / 16.0 + uSeed);
  stoneCol *= 0.94 + 0.12 * noise(w * 0.8);
  vec3 col = stoneCol * (0.45 + 0.85 * diff);
  // light catching the upper lip of each stone
  col += uRim * 0.22 * (1.0 - bevel) * smoothstep(0.0, 0.4, n.y) * uStone;
  // crevices between the stones: deep and soft
  float crev = smoothstep(0.008, 0.05, edge);
  // soft occlusion gathering toward each seam, then a thin dark seam itself
  col *= mix(1.0, mix(0.72, 1.0, smoothstep(0.0, 0.22, edge)), uStone);
  col = mix(mix(uDark, uBase, 0.25), col, mix(1.0, 0.25 + 0.75 * crev, uStone));
  // faint sediment bands running across
  float band = fbm(vec2(w.x / 320.0, w.y / 36.0 + fbm(w / 180.0) * 2.0) + uSeed);
  col *= 1.0 - 0.18 * smoothstep(0.55, 0.72, band);

  // moss, sand or snow settling on upward faces near the top, thinning with depth
  float reach = 26.0 + 50.0 * fbm(vec2(w.x / 70.0, uSeed));
  float zone = 1.0 - smoothstep(reach * 0.4, reach, depth);
  float settle = smoothstep(0.42, 0.62, fbm(w / 22.0 + 11.0) * 0.7 + n.y * 0.45 + zone * 0.35);
  float moss = zone * settle * uMoss2 * crev;
  col = mix(col, mix(uMossDark, uMoss, diff), moss);
  // a soft darkening deeper down (the shadow overlay does the rest)
  col *= 1.0 - 0.25 * smoothstep(40.0, 260.0, depth);
  gl_FragColor = vec4(col, 1.0);
}`;

export interface RockPalette {
  lit: string;
  base: string;
  dark: string;
  rim: string;
  moss: string;
  mossDark: string;
}

const base = new Map<string, THREE.ShaderMaterial>();

/** A rock material for one body of ground whose walkable top is at world y = `top`. */
export function rockMaterial(pal: RockPalette, top: number, seed: number, opts: { scale?: number; moss?: number; stone?: number } = {}): THREE.ShaderMaterial {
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
        uTop: { value: 0 },
        uSeed: { value: 0 },
        uScale: { value: 1 },
        uMoss2: { value: 1 },
        uStone: { value: 1 },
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
  c.uniforms.uTop.value = top;
  c.uniforms.uSeed.value = (seed % 97) * 0.37;
  c.uniforms.uScale.value = opts.scale ?? 1;
  c.uniforms.uMoss2.value = opts.moss ?? 1;
  c.uniforms.uStone.value = opts.stone ?? 1;
  return c;
}
