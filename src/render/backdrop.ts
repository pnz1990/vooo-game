import * as THREE from 'three';
import type { Theme } from './themes';
import { buildLayers, type LayerArt } from './art/backgrounds';
import { finishLayer } from './art/finish';
import { canvasTexture, Sprite2D } from './sprite';
import type { ParticleSystem } from './particles';
import { LOOKS, type Look } from './look';
import { FG_H, FG_W, paintForeground, paintMist } from './art/foreground';
import { paintCanopyFrame, paintRockFrame } from './art/scenes';

const layerVert = /* glsl */ `
uniform vec2 uRepeat; uniform vec2 uOffset;
varying vec2 vUv; varying vec2 vLocal;
void main() { vLocal = uv; vUv = uv * uRepeat + uOffset; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// A parallax layer seen through the air: farther layers are softer (blurred through the mip chain)
// and sink into the haze colour, most of all near their base where the mist pools.
const layerFrag = /* glsl */ `
uniform sampler2D map; uniform vec3 uHaze; uniform float uAmt; uniform float uBias; uniform float uBase;
varying vec2 vUv; varying vec2 vLocal;
void main() {
  vec4 c = texture2D(map, vUv, uBias);
  float k = clamp(uAmt + (1.0 - vLocal.y) * uBase, 0.0, 0.92);
  c.rgb = mix(c.rgb, uHaze, k);
  gl_FragColor = c;
}`;

// The near foreground: dark silhouettes close to the lens, thinned in a soft clearing around Vooo
// so they frame the play and never hide him (uFocus: his world x, y and the clearing's radius).
const fgVert = /* glsl */ `
uniform vec2 uRepeat; uniform vec2 uOffset;
varying vec2 vUv; varying vec2 vWorld;
void main() {
  vUv = uv * uRepeat + uOffset;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xy;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const fgFrag = /* glsl */ `
uniform sampler2D map; uniform float uOpacity; uniform vec3 uFocus;
varying vec2 vUv; varying vec2 vWorld;
void main() {
  vec4 c = texture2D(map, vUv);
  vec2 d = (vWorld - uFocus.xy) / vec2(uFocus.z, uFocus.z * 1.3);
  float clear = mix(0.18, 1.0, smoothstep(0.55, 1.0, length(d)));
  gl_FragColor = vec4(c.rgb, c.a * uOpacity * clear);
}`;

// Light shafts fanning out from the sun or moon, slowly breathing. Drawn additively in screen space.
const raysFrag = /* glsl */ `
uniform vec2 uSrc; uniform float uAspect; uniform float uTime; uniform vec3 uColor; uniform float uStrength; uniform float uCount; uniform float uDrift; uniform float uWater;
varying vec2 vUv;
float hash(float n) { return fract(sin(n) * 43758.5453); }
float noise(float x) { float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  vec2 s = vec2(uSrc.x * uAspect, uSrc.y);
  vec2 d = p - s;
  float ang = atan(d.x, -d.y);
  float dist = length(d);
  // beams: a few broad bands with finer streaks inside, slowly shifting
  float a = ang * uCount + uDrift;
  float beams = pow(noise(a + uTime * 0.05), 2.2) * 0.75 + noise(a * 3.7 - uTime * 0.08) * 0.25;
  beams = smoothstep(0.25, 0.95, beams);
  // strongest just away from the source, fading with distance and toward the ground
  float fall = smoothstep(0.0, 0.18, dist) * exp(-dist * 1.25);
  float ground = smoothstep(-0.05, 0.45, vUv.y);
  // light shafts through the sea stop at its surface: none in the open air above it
  float under = 1.0 - smoothstep(uWater - 0.04, uWater + 0.02, vUv.y);
  float v = beams * fall * ground * uStrength * under;
  gl_FragColor = vec4(uColor * v, 1.0);
}`;

// Rippling light from a water surface overhead: a bright net of caustics drifting over the scene,
// strongest near the top of the screen. It moves with the world, so it reads as light on things.
const causticFrag = /* glsl */ `
uniform float uTime; uniform vec2 uOrigin; uniform vec2 uView; uniform float uStrength; uniform vec3 uColor; uniform float uScale; uniform float uWater;
varying vec2 vUv;
void main() {
  vec2 world = uOrigin + (vUv - 0.5) * uView;
  vec2 p = mod(world / uScale * 6.2831, 6.2831) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float t = uTime * 0.35 * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  float v = pow(abs(c), 8.0);
  float fade = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(uWater - 0.03, uWater, vUv.y));
  gl_FragColor = vec4(uColor * v * uStrength * fade, 1.0);
}`;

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
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  tex: THREE.Texture;
}

interface ScreenQuad {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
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
  private bokehTimer = 0;
  readonly look: Look;
  private rays: ScreenQuad[] = [];
  /** The level's water surface (world y), if it has one: underwater light stops there. */
  water: number | null = null;
  private caustics: ScreenQuad[] = [];
  private top: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; tex: THREE.Texture } | null = null;
  private fg: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; tex: THREE.Texture } | null = null;
  /** Vooo's position: the foreground thins in a clearing around him. */
  focus = { x: 0, y: -1e5 };
  private mists: { s: Sprite2D; x: number; y: number; parallax: number; drift: number; w: number }[] = [];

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

    const look = (this.look = LOOKS[t.id]);
    const arts = buildLayers(t);
    // (one band of mist, painted once and shared by every layer)
    let mistTex: THREE.CanvasTexture | undefined;
    arts.forEach((art, i) => {
      // the studio finish, baked once: an edge of light where each silhouette meets the sky (a cave
      // layer is rock top to bottom, with no sky to catch it against) and a paper grain
      finishLayer(art.canvas, art.canvas.width / art.w, look.rim, art.cover ? 0 : 0.5 * look.rimStrength);
      const tex = canvasTexture(art.canvas, true);
      // depth 1 = farthest layer, 0 = nearest
      const depth = arts.length > 1 ? 1 - i / (arts.length - 1) : 0;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
          uniforms: {
            map: { value: tex },
            uRepeat: { value: new THREE.Vector2(1, 1) },
            uOffset: { value: new THREE.Vector2(0, 0) },
            uHaze: { value: new THREE.Color(look.haze) },
            uAmt: { value: look.hazeFar * (0.15 + 0.85 * depth * depth) },
            uBias: { value: depth * 1.6 },
            uBase: { value: 0.18 + 0.2 * depth },
          },
          vertexShader: layerVert,
          fragmentShader: layerFrag,
          transparent: true,
          depthWrite: false,
          depthTest: false,
        }),
      );
      mesh.position.z = art.z;
      mesh.renderOrder = art.z;
      this.group.add(mesh);
      this.layers.push({ art, mesh, tex });
      // a band of mist pooling at the base of every layer but the nearest
      if (look.mist > 0 && i < arts.length - 1) {
        mistTex ??= canvasTexture(paintMist());
        for (let k = 0; k < 4; k++) {
          const w = 900 + k * 160;
          const s = new Sprite2D(mistTex, w, 120 + depth * 60, { color: new THREE.Color(look.mistColor), opacity: look.mist * (0.6 + 0.4 * depth) });
          s.position.z = art.z + 1;
          s.renderOrder = art.z + 1;
          this.group.add(s);
          this.mists.push({ s, x: k * 980 + i * 300, y: art.baseY + art.h * (0.25 + 0.1 * depth), parallax: art.parallax, drift: 6 + k * 3, w });
        }
      }
    });

    // light shafts: a strong set behind the play field, a faint one in front of it
    if (look.rays > 0) {
      for (const [z, k] of [[-60, 1], [25, 0.3]] as [number, number][]) {
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.ShaderMaterial({
            uniforms: {
              uSrc: { value: new THREE.Vector2(...(look.raySource ?? [t.celestial.x, Math.min(1.08, t.celestial.y + 0.1)])) },
              uAspect: { value: 16 / 9 },
              uTime: { value: 0 },
              uColor: { value: new THREE.Color(look.rayColor) },
              uStrength: { value: look.rays * k },
              uCount: { value: look.rayCount },
              uDrift: { value: 0 },
              uWater: { value: 10 },
            },
            vertexShader: skyVert,
            fragmentShader: raysFrag,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            depthTest: false,
          }),
        );
        mesh.position.z = z;
        mesh.renderOrder = z;
        this.group.add(mesh);
        this.rays.push({ mesh });
      }
    }

    // caustic light: one net over the far scene, a fainter one over the play field
    if (look.caustics) {
      for (const [z, k, scale] of [[-40, 1, 420], [24, 0.45, 300]] as [number, number, number][]) {
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.ShaderMaterial({
            uniforms: {
              uTime: { value: 0 },
              uOrigin: { value: new THREE.Vector2() },
              uView: { value: new THREE.Vector2(960, 540) },
              uStrength: { value: look.caustics * k },
              uColor: { value: new THREE.Color(look.rayColor) },
              uScale: { value: scale },
              uWater: { value: 10 },
            },
            vertexShader: skyVert,
            fragmentShader: causticFrag,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            depthTest: false,
          }),
        );
        mesh.position.z = z;
        mesh.renderOrder = z;
        this.group.add(mesh);
        this.caustics.push({ mesh });
      }
    }

    // soft dark silhouettes passing in front of everything
    {
      // (a back-light along the silhouettes' upper-left edges keeps them from reading as cut-outs;
      // no grain: they are out of focus, close to the lens)
      const fg = paintForeground(look.foreground, look.shadow);
      finishLayer(fg, fg.width / FG_W, look.rim, 0.3 * look.rimStrength, 0);
      const tex = canvasTexture(fg, true);
      tex.wrapS = THREE.RepeatWrapping;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
          uniforms: {
            map: { value: tex },
            uRepeat: { value: new THREE.Vector2(1, 1) },
            uOffset: { value: new THREE.Vector2(0, 0) },
            uOpacity: { value: 0.78 },
            uFocus: { value: new THREE.Vector3(0, -1e5, 150) },
          },
          vertexShader: fgVert,
          fragmentShader: fgFrag,
          transparent: true,
          depthWrite: false,
          depthTest: false,
        }),
      );
      mesh.position.z = 30;
      mesh.renderOrder = 30;
      this.group.add(mesh);
      this.fg = { mesh, tex };
    }
    if (look.canopy) {
      const tex = canvasTexture((look.canopy.rock ? paintRockFrame : paintCanopyFrame)(look.canopy.shadow, look.canopy.lit), true);
      tex.wrapS = THREE.RepeatWrapping;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, opacity: 0.95 }));
      mesh.position.z = 29;
      mesh.renderOrder = 29;
      this.group.add(mesh);
      this.top = { mesh, tex };
    }

    // clouds or other drifting background objects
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
      // ...but never let a layer's bottom edge rise into view: sky would show through underneath
      let bottom = Math.min(a.baseY + d * (1 - p), camY - viewH / 2 - 2);
      // ...but a cave layer hangs from the top of the view: its ceiling always overhead, its floor
      // (painted ~340 units down) just above the level's ground
      if (a.cover) bottom = camY + viewH / 2 + 2 - a.h;
      l.mesh.position.set(camX, bottom + a.h / 2, a.z);
      const lu = l.mesh.material.uniforms;
      lu.uRepeat.value.set((viewW + 2) / a.w, 1);
      lu.uOffset.value.set((camX * p - viewW / 2) / a.w, 0);
    }
    for (const m of this.mists) {
      const span = 3900;
      let sx = m.x - camX * m.parallax + time * m.drift;
      sx = ((((sx + span / 2) % span) + span) % span) - span / 2;
      m.s.position.x = camX + sx;
      m.s.position.y = m.y + d * (1 - m.parallax) + Math.sin(time * 0.2 + m.x) * 6;
    }
    // where the water surface crosses the screen (0 bottom, 1 top); far above it when there is none
    const waterV = this.water === null ? 10 : (this.water - (camY - viewH / 2)) / viewH;
    for (const r of this.rays) {
      r.mesh.material.uniforms.uWater.value = waterV;
      r.mesh.position.set(camX, camY, r.mesh.position.z);
      r.mesh.scale.set(viewW + 4, viewH + 4, 1);
      const ru = r.mesh.material.uniforms;
      ru.uTime.value = time;
      ru.uAspect.value = viewW / viewH;
      // the beams turn very slightly as the camera travels, like light through moving leaves
      ru.uDrift.value = camX * 0.0004;
    }
    this.caustics.forEach((c, i) => {
      c.mesh.material.uniforms.uWater.value = waterV;
      c.mesh.position.set(camX, camY, c.mesh.position.z);
      c.mesh.scale.set(viewW + 4, viewH + 4, 1);
      const cu = c.mesh.material.uniforms;
      cu.uTime.value = time;
      // the far net drifts with the background, the near one is fixed to the world
      const par = i === 0 ? 0.3 : 1;
      cu.uOrigin.value.set(camX * par, camY * par);
      cu.uView.value.set(viewW, viewH);
    });
    if (this.fg) {
      // anchored to the bottom of the screen, sliding faster than the world: it is close to the lens
      const h = FG_H * 0.75;
      this.fg.mesh.scale.set(viewW + 2, h, 1);
      this.fg.mesh.position.set(camX, camY - viewH / 2 + h / 2 - 8, 30);
      const fu = this.fg.mesh.material.uniforms;
      fu.uRepeat.value.set((viewW + 2) / (FG_W * 0.75), 1);
      fu.uOffset.value.set((camX * 1.35) / (FG_W * 0.75), 0);
      fu.uFocus.value.set(this.focus.x, this.focus.y, 150);
    }
    if (this.top) {
      // hangs from the top of the frame, drifting a little faster than the world
      const h = 230;
      this.top.mesh.scale.set(viewW + 2, h, 1);
      this.top.mesh.position.set(camX, camY + viewH / 2 - h / 2 + 6, 29);
      this.top.tex.repeat.set((viewW + 2) / 1792, 1);
      this.top.tex.offset.set((camX * 1.2) / 1792, 0);
    }

    for (const f of this.floaters) {
      const span = f.span;
      let sx = f.x - camX * f.parallax + time * f.drift;
      sx = ((((sx + span / 2) % span) + span) % span) - span / 2;
      f.obj.position.x = camX + sx;
      f.obj.position.y = f.y + d * (1 - f.parallax);
      if (f.spin) f.obj.rotation.z = time * f.spin;
    }

    // big out-of-focus motes drifting right in front of the lens
    if (this.look.bokeh > 0) {
      this.bokehTimer -= dt;
      while (this.bokehTimer <= 0) {
        this.bokehTimer += 0.9 / this.look.bokeh;
        const bx = camX + (Math.random() - 0.5) * viewW;
        const by = camY + (Math.random() - 0.3) * viewH * 0.8;
        ambient.spawn({ x: bx, y: by, vx: 6 + Math.random() * 10, vy: 3 + Math.random() * 6, life: 4 + Math.random() * 3, size: 22 + Math.random() * 30, sizeEnd: 30 + Math.random() * 20, color: this.look.bokehColor, alpha: 0.0, alphaEnd: 0.22, sway: 10, glow: 1.4 });
      }
    }

    // ambient atmosphere particles around the view
    this.ambientTimer -= dt;
    const t = this.theme;
    const rate = t.ambient === 'bubbles' ? 0.06 : t.ambient === 'pollen' ? 0.09 : t.ambient === 'embers' ? 0.05 : t.ambient === 'petals' ? 0.07 : t.ambient === 'ash' ? 0.05 : t.ambient === 'snow' ? 0.035 : 0.08;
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
        case 'bubbles':
          // streams of tiny bubbles rising from the seabed, and slow drifting plankton
          ambient.spawn({ x, y: camY - viewH / 2 - 10, vx: (Math.random() - 0.5) * 8, vy: 50 + Math.random() * 60, life: 9, size: 3 + Math.random() * 4, sizeEnd: 5, color: '#e0fcff', alpha: 0.7, alphaEnd: 0.3, cell: 'ring', sway: 14 });
          if (Math.random() < 0.5) ambient.spawn({ x, y, vx: 4 + Math.random() * 6, vy: -3 + Math.random() * 6, life: 6, size: 2 + Math.random() * 2, color: '#c8fff0', alpha: 0, alphaEnd: 0.7, sway: 8, glow: 1.6 });
          break;
        case 'snow':
          // soft flakes drifting down on the wind, a few big ones close by
          ambient.spawn({ x: x + 120, y: camY + viewH / 2 + 10, vx: -14 - Math.random() * 16, vy: -40 - Math.random() * 30, life: 10, size: Math.random() < 0.15 ? 7 + Math.random() * 3 : 3 + Math.random() * 2.5, color: '#ffffff', alpha: 0.9, alphaEnd: 0.5, sway: 22, glow: 1.1 });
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
        // the painted parallax layers hold their texture in a shader uniform, not in .map; without
        // this every level load left four large layer textures on the GPU
        (mat as THREE.ShaderMaterial).uniforms?.map?.value?.dispose?.();
        mat.dispose();
      }
    });
  }
}
