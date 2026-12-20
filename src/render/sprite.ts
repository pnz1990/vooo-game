import * as THREE from 'three';
import { PX } from './paint';

let maxAniso = 4;
export function setMaxAnisotropy(v: number): void {
  maxAniso = v;
}

export function canvasTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  t.needsUpdate = true;
  return t;
}

const unitPlane = new THREE.PlaneGeometry(1, 1);

export interface SpriteOptions {
  /** Pivot in normalized sprite coordinates (0..1, origin bottom-left). Default center. */
  pivot?: [number, number];
  additive?: boolean;
  opacity?: number;
  color?: THREE.ColorRepresentation;
  depthTest?: boolean;
}

/**
 * A textured quad that behaves like a 2D sprite: positioned in world units with a configurable pivot.
 * Without a size, the canvas's own density (set by paintWorld) gives its world size, PX by default.
 */
export class Sprite2D extends THREE.Object3D {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly material: THREE.MeshBasicMaterial;
  w: number;
  h: number;

  constructor(texture: THREE.Texture, w?: number, h?: number, opts: SpriteOptions = {}) {
    super();
    const img = texture.image as (HTMLCanvasElement & { ppu?: number }) | undefined;
    const ppu = img?.ppu ?? PX;
    this.w = w ?? (img ? img.width / ppu : 1);
    this.h = h ?? (img ? img.height / ppu : 1);
    this.material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      depthTest: opts.depthTest ?? false,
      opacity: opts.opacity ?? 1,
      color: opts.color ?? 0xffffff,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      premultipliedAlpha: false,
    });
    this.mesh = new THREE.Mesh(unitPlane, this.material);
    const [px, py] = opts.pivot ?? [0.5, 0.5];
    this.mesh.scale.set(this.w, this.h, 1);
    this.mesh.position.set((0.5 - px) * this.w, (0.5 - py) * this.h, 0);
    this.add(this.mesh);
  }

  set opacity(v: number) {
    this.material.opacity = v;
  }

  get opacity(): number {
    return this.material.opacity;
  }
}

/** Simple cache so identical procedural textures are only painted once. */
export class TextureCache {
  private map = new Map<string, THREE.CanvasTexture>();

  get(key: string, paint: () => HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
    let t = this.map.get(key);
    if (!t) {
      t = canvasTexture(paint(), repeat);
      this.map.set(key, t);
    }
    return t;
  }

  all(): IterableIterator<THREE.CanvasTexture> {
    return this.map.values();
  }

  dispose(): void {
    for (const t of this.map.values()) t.dispose();
    this.map.clear();
  }
}

export const sharedTextures = new TextureCache();
