import * as THREE from 'three';
import type { Theme } from './themes';
import { buildLayers, cloudCanvas, paintGear, type LayerArt } from './art/backgrounds';
import { canvasTexture, Sprite2D } from './sprite';
import type { ParticleSystem } from './particles';

export const CAMERA_REST_Y = 175;

const skyVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const skyFrag = /* glsl */ `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot;
uniform vec3 uCel; uniform vec3 uCelColor; uniform vec3 uGlow; uniform float uMoon;
uniform float uStars; uniform float uTime; uniform float uAspect; uniform vec2 uScroll;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float y = vUv.y;
  vec3 col = y > 0.5 ? mix(uMid, uTop, (y - 0.5) * 2.0) : mix(uBot, uMid, y * 2.0);
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  // stars
  if (uStars > 0.0) {
    vec2 g = (p + uScroll) * 90.0;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float h = hash(id);
    if (h > 1.0 - 0.06 * uStars) {
      float tw = 0.6 + 0.4 * sin(uTime * (1.5 + h * 3.0) + h * 40.0);
      float d = length(f + (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.6);
      col += vec3(1.0, 0.96, 0.9) * smoothstep(0.08, 0.0, d) * tw * smoothstep(0.25, 0.6, y) * 1.4;
    }
  }
  // sun or moon
  if (uCel.z > 0.0) {
    vec2 c = vec2(uCel.x * uAspect, uCel.y);
    float d = length(p - c);
    float r = uCel.z;
    float gk = uMoon > 0.5 ? 0.6 : 1.0;
    col += uGlow * 0.5 * gk * exp(-d * 5.0);
    col += uGlow * 0.22 * gk * exp(-d * 1.8);
    float disc = smoothstep(r, r - 0.004, d);
    vec3 disc_col = uCelColor;
    if (uMoon > 0.5) {
      // craters
      float cr = smoothstep(0.35, 0.0, length((p - c) / r - vec2(-0.3, 0.2))) * 0.12
               + smoothstep(0.25, 0.0, length((p - c) / r - vec2(0.35, -0.25))) * 0.1;
      disc_col -= cr;
    }
    col = mix(col, disc_col * (uMoon > 0.5 ? 0.95 : 1.2), disc);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

interface LayerMesh {
  art: LayerArt;
  mesh: THREE.Mesh;
  tex: THREE.Texture;
}

interface Floater {
  obj: THREE.Object3D;
  x: number;
  y: number;
  parallax: number;
  span: number;
  drift: number;
  spin: number;
}

export class Backdrop {
  readonly group = new THREE.Group();
  private sky: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private layers: LayerMesh[] = [];
  private floaters: Floater[] = [];
  private ambientTimer = 0;

  constructor(readonly theme: Theme) {
    const t = theme;
    const c = (h: string) => new THREE.Color(h);
    this.sky = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: {
          uTop: { value: c(t.sky[0]) },
          uMid: { value: c(t.sky[1]) },
          uBot: { value: c(t.sky[2]) },
          uCel: { value: new THREE.Vector3(t.celestial.x, t.celestial.y, t.celestial.r / 540) },
          uCelColor: { value: c(t.celestial.color) },
          uGlow: { value: c(t.celestial.glow) },
          uMoon: { value: t.celestial.kind === 'moon' ? 1 : 0 },
          uStars: { value: t.stars },
          uTime: { value: 0 },
          uAspect: { value: 16 / 9 },
          uScroll: { value: new THREE.Vector2() },
        },
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.sky.position.z = -100;
    this.sky.renderOrder = -100;
    this.group.add(this.sky);

    for (const art of buildLayers(t)) {
      const tex = canvasTexture(art.canvas, true);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }),
      );
      mesh.position.z = art.z;
      mesh.renderOrder = art.z;
      this.group.add(mesh);
      this.layers.push({ art, mesh, tex });
    }

    // clouds or other drifting background objects
    if (t.id === 'meadow' || t.id === 'ridge' || t.id === 'grove') {
      const tint = t.id === 'meadow' ? '#ffffff' : t.id === 'ridge' ? '#ffc0a8' : '#d8b8e8';
      const shadow = t.id === 'meadow' ? '#cfe4ff' : t.id === 'ridge' ? '#c46a7a' : '#8a6aa8';
      for (let i = 0; i < 9; i++) {
        const tex = canvasTexture(cloudCanvas(100 + i, tint, shadow));
        const s = new Sprite2D(tex, undefined, undefined, { opacity: t.id === 'meadow' ? 0.95 : 0.7 });
        const scale = 0.6 + (i % 3) * 0.35;
        s.scale.setScalar(scale);
        s.position.z = -95 + (i % 3);
        this.group.add(s);
        this.floaters.push({ obj: s, x: i * 420 + (i % 2) * 130, y: 250 + (i % 4) * 55, parallax: 0.04 + (i % 3) * 0.03, span: 3800, drift: 6 + (i % 3) * 4, spin: 0 });
      }
    }
    if (t.id === 'factory') {
      for (let i = 0; i < 6; i++) {
        const r = 70 + (i % 3) * 40;
        const tex = canvasTexture(paintGear(r, 12 + (i % 3) * 4, i % 2 ? '#6a4a32' : '#7a5a3a'));
        const s = new Sprite2D(tex, undefined, undefined, { color: 0x8a7a70 });
        s.position.z = -85;
        this.group.add(s);
        this.floaters.push({ obj: s, x: i * 520, y: 120 + (i % 3) * 90, parallax: 0.2, span: 3100, drift: 0, spin: (i % 2 ? 1 : -1) * (0.3 + 0.1 * (i % 3)) });
      }
    }
  }

  update(camX: number, camY: number, viewW: number, viewH: number, time: number, dt: number, ambient: ParticleSystem): void {
    const sky = this.sky;
    sky.position.set(camX, camY, -100);
    sky.scale.set(viewW + 4, viewH + 4, 1);
    const u = sky.material.uniforms;
    u.uTime.value = time;
    u.uAspect.value = viewW / viewH;
    u.uScroll.value.set(camX * 0.00005, camY * 0.0001);

    const restY = CAMERA_REST_Y;
    const d = camY - restY;
    for (const l of this.layers) {
      const a = l.art;
      const p = a.parallax;
      l.mesh.scale.set(viewW + 2, a.h, 1);
      // world objects (p = 1) stay put, screen-locked objects (p = 0) follow the camera
      const bottom = a.baseY + d * (1 - p);
      l.mesh.position.set(camX, bottom + a.h / 2, a.z);
      l.tex.repeat.set((viewW + 2) / a.w, 1);
      l.tex.offset.set((camX * p - viewW / 2) / a.w, 0);
    }

    for (const f of this.floaters) {
      const span = f.span;
      let sx = f.x - camX * f.parallax + time * f.drift;
      sx = ((((sx + span / 2) % span) + span) % span) - span / 2;
      f.obj.position.x = camX + sx;
      f.obj.position.y = f.y + d * (1 - f.parallax);
      if (f.spin) f.obj.rotation.z = time * f.spin;
    }

    // ambient atmosphere particles around the view
    this.ambientTimer -= dt;
    const t = this.theme;
    const rate = t.ambient === 'pollen' ? 0.09 : t.ambient === 'embers' ? 0.05 : t.ambient === 'petals' ? 0.07 : t.ambient === 'ash' ? 0.05 : 0.08;
    while (this.ambientTimer <= 0) {
      this.ambientTimer += rate;
      const x = camX + (Math.random() - 0.5) * (viewW + 200);
      const y = camY + (Math.random() - 0.5) * viewH;
      switch (t.ambient) {
        case 'pollen':
          ambient.spawn({ x, y, vx: 8 + Math.random() * 10, vy: 4 + Math.random() * 6, life: 5, size: 3 + Math.random() * 2, color: '#fff6c0', alpha: 0.0, alphaEnd: 0.8, sway: 14, glow: 1.2 });
          break;
        case 'embers':
          ambient.spawn({ x, y: camY - viewH / 2 - 10, vx: (Math.random() - 0.5) * 20, vy: 40 + Math.random() * 50, life: 5, size: 3 + Math.random() * 3, sizeEnd: 1, color: '#ffb040', colorEnd: '#ff4010', alpha: 1, alphaEnd: 0, sway: 20, glow: 2.2 });
          break;
        case 'petals':
          ambient.spawn({ x: x + 200, y: camY + viewH / 2 + 10, vx: -30 - Math.random() * 20, vy: -30 - Math.random() * 20, life: 9, size: 6 + Math.random() * 3, color: Math.random() < 0.5 ? '#ffd0e0' : '#ff9ac4', alpha: 0.95, alphaEnd: 0.6, rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 3, cell: 'petal', sway: 30 });
          if (Math.random() < 0.35) {
            ambient.spawn({ x, y: camY + (Math.random() - 0.6) * viewH * 0.6, vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12, life: 3, size: 4, color: '#d8ff8a', alpha: 0, alphaEnd: 1, sway: 25, glow: 2.4 });
          }
          break;
        case 'ash':
          ambient.spawn({ x, y: camY + viewH / 2 + 10, vx: -10 + Math.random() * 20, vy: -25 - Math.random() * 20, life: 9, size: 2.5 + Math.random() * 2, color: '#9a94b0', alpha: 0.7, alphaEnd: 0.2, sway: 10 });
          if (Math.random() < 0.4) {
            ambient.spawn({ x, y: camY - viewH / 2 - 10, vx: (Math.random() - 0.5) * 20, vy: 50 + Math.random() * 40, life: 5, size: 3, sizeEnd: 1, color: '#ffb040', colorEnd: '#ff3010', alpha: 1, alphaEnd: 0, sway: 16, glow: 2.2 });
          }
          break;
        case 'dust':
          ambient.spawn({ x, y, vx: 4 + Math.random() * 6, vy: -2 + Math.random() * 4, life: 6, size: 2 + Math.random() * 2, color: '#ffe0a0', alpha: 0, alphaEnd: 0.6, sway: 6, glow: 1.3 });
          break;
      }
    }
  }

  dispose(): void {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | undefined;
      if (mat) {
        const map = (mat as THREE.MeshBasicMaterial).map;
        map?.dispose();
        mat.dispose();
      }
    });
  }
}
