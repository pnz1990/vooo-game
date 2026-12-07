import * as THREE from 'three';
import { PARTICLE_CELLS, paintParticleAtlas } from './art/props';
import { canvasTexture } from './sprite';

export type ParticleCell = keyof typeof PARTICLE_CELLS;

export interface ParticleSpec {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  ax?: number;
  ay?: number; // gravity-like acceleration (units/s^2)
  drag?: number; // per second
  life: number;
  size: number;
  sizeEnd?: number;
  color: THREE.ColorRepresentation;
  colorEnd?: THREE.ColorRepresentation;
  alpha?: number;
  alphaEnd?: number;
  rot?: number;
  vrot?: number;
  cell?: ParticleCell;
  /** brightness multiplier (> 1 feeds the bloom pass) */
  glow?: number;
  /** sway amplitude for petals/leaves */
  sway?: number;
}

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  drag: number;
  age: number;
  life: number;
  s0: number;
  s1: number;
  c0: THREE.Color;
  c1: THREE.Color;
  a0: number;
  a1: number;
  rot: number;
  vrot: number;
  cell: number;
  glow: number;
  sway: number;
  phase: number;
}

const vert = /* glsl */ `
attribute vec3 iPos;
attribute vec4 iColor;
attribute vec3 iMisc; // size, rotation, cell
varying vec2 vUv;
varying vec4 vColor;
varying float vCell;
void main() {
  vUv = uv;
  vColor = iColor;
  vCell = iMisc.z;
  float c = cos(iMisc.y);
  float s = sin(iMisc.y);
  vec2 p = position.xy * iMisc.x;
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(iPos.xy + p, iPos.z, 1.0);
}`;

const frag = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vColor;
varying float vCell;
void main() {
  vec2 uv = vec2((vCell + vUv.x) / 8.0, vUv.y);
  vec4 t = texture2D(uAtlas, uv);
  float a = t.a * vColor.a;
  if (a < 0.003) discard;
  gl_FragColor = vec4(t.rgb * vColor.rgb, a);
}`;

export class ParticleSystem {
  readonly mesh: THREE.Mesh;
  private ps: P[] = [];
  private pos: Float32Array;
  private col: Float32Array;
  private misc: Float32Array;
  private geo: THREE.InstancedBufferGeometry;
  private attrs: { pos: THREE.InstancedBufferAttribute; col: THREE.InstancedBufferAttribute; misc: THREE.InstancedBufferAttribute };

  constructor(
    readonly max: number,
    additive: boolean,
    z: number,
    atlas?: THREE.Texture,
  ) {
    const tex = atlas ?? canvasTexture(paintParticleAtlas());
    const base = new THREE.PlaneGeometry(1, 1);
    this.geo = new THREE.InstancedBufferGeometry();
    this.geo.index = base.index;
    this.geo.setAttribute('position', base.getAttribute('position'));
    this.geo.setAttribute('uv', base.getAttribute('uv'));
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.misc = new Float32Array(max * 3);
    this.attrs = {
      pos: new THREE.InstancedBufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage),
      col: new THREE.InstancedBufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage),
      misc: new THREE.InstancedBufferAttribute(this.misc, 3).setUsage(THREE.DynamicDrawUsage),
    };
    this.geo.setAttribute('iPos', this.attrs.pos);
    this.geo.setAttribute('iColor', this.attrs.col);
    this.geo.setAttribute('iMisc', this.attrs.misc);
    this.geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uAtlas: { value: tex } },
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = z;
    this.mesh.renderOrder = 10;
  }

  get count(): number {
    return this.ps.length;
  }

  spawn(s: ParticleSpec): void {
    if (this.ps.length >= this.max) this.ps.shift();
    const c0 = new THREE.Color(s.color);
    this.ps.push({
      x: s.x,
      y: s.y,
      vx: s.vx ?? 0,
      vy: s.vy ?? 0,
      ax: s.ax ?? 0,
      ay: s.ay ?? 0,
      drag: s.drag ?? 0,
      age: 0,
      life: s.life,
      s0: s.size,
      s1: s.sizeEnd ?? s.size,
      c0,
      c1: s.colorEnd !== undefined ? new THREE.Color(s.colorEnd) : c0,
      a0: s.alpha ?? 1,
      a1: s.alphaEnd ?? 0,
      rot: s.rot ?? 0,
      vrot: s.vrot ?? 0,
      cell: PARTICLE_CELLS[s.cell ?? 'dot'],
      glow: s.glow ?? 1,
      sway: s.sway ?? 0,
      phase: Math.random() * 6.28,
    });
  }

  burst(n: number, f: (i: number) => ParticleSpec): void {
    for (let i = 0; i < n; i++) this.spawn(f(i));
  }

  clear(): void {
    this.ps.length = 0;
  }

  update(dt: number): void {
    const ps = this.ps;
    let w = 0;
    const tmp = new THREE.Color();
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.age += dt;
      if (p.age >= p.life) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx = (p.vx + p.ax * dt) * k;
      p.vy = (p.vy + p.ay * dt) * k;
      p.x += p.vx * dt + (p.sway ? Math.sin(p.age * 3 + p.phase) * p.sway * dt : 0);
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      const u = p.age / p.life;
      ps[w++] = p;
      const j = w - 1;
      this.pos[j * 3] = p.x;
      this.pos[j * 3 + 1] = p.y;
      this.pos[j * 3 + 2] = 0;
      tmp.copy(p.c0).lerp(p.c1, u).multiplyScalar(p.glow);
      // ease alpha so particles linger then fade
      const a = p.a0 + (p.a1 - p.a0) * (u * u);
      this.col[j * 4] = tmp.r;
      this.col[j * 4 + 1] = tmp.g;
      this.col[j * 4 + 2] = tmp.b;
      this.col[j * 4 + 3] = a;
      this.misc[j * 3] = p.s0 + (p.s1 - p.s0) * u;
      this.misc[j * 3 + 1] = p.rot;
      this.misc[j * 3 + 2] = p.cell;
    }
    ps.length = w;
    this.geo.instanceCount = w;
    this.attrs.pos.needsUpdate = true;
    this.attrs.col.needsUpdate = true;
    this.attrs.misc.needsUpdate = true;
  }
}
