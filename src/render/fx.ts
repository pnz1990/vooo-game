import * as THREE from 'three';
import type { SimEvent } from '../sim/types';
import type { World } from '../sim/world';
import { ParticleSystem } from './particles';
import { Sprite2D, TextureCache } from './sprite';
import { paintGlow, paintParticleAtlas, paintText } from './art/props';
import type { Theme } from './themes';

const JUICE: Record<string, [string, string]> = {
  strawberry: ['#ff4a4a', '#c8102e'],
  cherry: ['#d41a3a', '#7a0818'],
  banana: ['#ffe14a', '#f0a81a'],
  barrel: ['#d9a066', '#8a5a2e'],
  grape: ['#a46ae0', '#4a1a7a'],
  grapeshot: ['#a46ae0', '#4a1a7a'],
  lolli: ['#ff9ad8', '#8ad8ff'],
  floss: ['#ffd0ee', '#c88ad8'],
  sticky: ['#ff9ad8', '#c04a9a'],
  mallo: ['#ffffff', '#f0c8dc'],
  crab: ['#ff7a6a', '#b0202a'],
  puffer: ['#ffe08a', '#e08a20'],
  urchin: ['#c8a0ff', '#4a1a8a'],
  bubble: ['#e0fcff', '#8ae0f0'],
  angler: ['#5a6ab8', '#0a1030'],
  jelly: ['#c8e8ff', '#8a6ae0'],
  shrimp: ['#ff7a6a', '#a01a20'],
  snap: ['#e0fcff', '#7af8ff'],
};

const CONFETTI = ['#ff5a7a', '#ffd23f', '#58c23a', '#4aa3ff', '#b28dff', '#ff9a3a'];

interface Popup {
  s: Sprite2D;
  t: number;
  life: number;
  vy: number;
  x: number;
  y: number;
}

interface Flare {
  s: Sprite2D;
  t: number;
  life: number;
  size0: number;
  size1: number;
  a0: number;
}

const r = Math.random;
const rr = (a: number, b: number) => a + Math.random() * (b - a);

/** Event-driven juice: particles, score popups, screen shake and flashes. */
export class Fx {
  readonly group = new THREE.Group();
  readonly soft: ParticleSystem;
  readonly glow: ParticleSystem;
  readonly ambient: ParticleSystem;
  /** camera trauma 0..1, squared when applied */
  shake = 0;
  flash = 0;
  readonly flashColor = new THREE.Color(1, 1, 1);
  private popups: Popup[] = [];
  private flares: Flare[] = [];
  private glowTex: THREE.Texture;
  private stepToggle = false;

  constructor(
    readonly theme: Theme,
    private cache: TextureCache,
  ) {
    const atlas = cache.get('particle-atlas', paintParticleAtlas);
    this.soft = new ParticleSystem(900, false, 6, atlas);
    this.glow = new ParticleSystem(900, true, 6.5, atlas);
    this.ambient = new ParticleSystem(260, false, 6.2, atlas);
    this.glow.mesh.renderOrder = 11;
    this.ambient.mesh.renderOrder = 9;
    this.group.add(this.ambient.mesh, this.soft.mesh, this.glow.mesh);
    this.glowTex = cache.get('glow', paintGlow);
  }

  addShake(v: number): void {
    this.shake = Math.min(1, this.shake + v);
  }

  // ------------------------------------------------------------------ primitives used by actor views

  dust(x: number, y: number, vx: number, scale = 1): void {
    const c = this.theme.id === 'factory' ? '#c8c0b8' : this.theme.id === 'ridge' || this.theme.id === 'peak' ? '#b8a0a0' : '#f4ead8';
    this.soft.spawn({ x: x + rr(-4, 4), y: y + rr(1, 5), vx: vx + rr(-15, 15), vy: rr(15, 50), ay: -20, drag: 3, life: rr(0.35, 0.6), size: rr(9, 14) * scale, sizeEnd: rr(18, 26) * scale, color: c, alpha: 0.75, alphaEnd: 0, cell: 'puff', rot: r() * 6, vrot: rr(-2, 2) });
  }

  sparkle(x: number, y: number, color: string): void {
    this.glow.spawn({ x: x + rr(-14, 14), y: y + rr(-20, 20), vx: rr(-20, 20), vy: rr(-20, 20), life: rr(0.3, 0.5), size: rr(6, 10), sizeEnd: 0, color, glow: 1.8, alpha: 1, alphaEnd: 0.2, cell: 'star', rot: r() * 6, vrot: rr(-6, 6) });
  }

  /** The world answering a song: notes drifting up around (x, y), with sparkles, in the island's colour. */
  musicBurst(x: number, y: number, color: string, n = 7): void {
    for (let i = 0; i < n; i++) {
      const gx = x + rr(-70, 70);
      const gy = y + rr(10, 90);
      this.popup(i % 2 ? '♪' : '♫', gx, gy, color, rr(0.7, 1.1), rr(1.4, 2.2), rr(35, 60));
      this.sparkle(gx, gy, color);
    }
  }

  zzz(x: number, y: number): void {
    this.popup('z', x, y, '#e8f0ff', 0.6, 1.6, 30);
  }

  bossSpark(x: number, y: number): void {
    this.glow.spawn({ x, y, vx: rr(-60, 60), vy: rr(40, 160), ay: -300, life: 0.5, size: rr(8, 14), sizeEnd: 2, color: '#ffe08a', glow: 2, cell: 'star', rot: r() * 6, vrot: 8 });
  }

  smoke(x: number, y: number): void {
    this.soft.spawn({ x: x + rr(-3, 3), y: y + rr(-3, 3), vx: rr(-10, 10), vy: rr(10, 30), drag: 1.5, life: 0.6, size: 8, sizeEnd: 20, color: '#e8e0d8', colorEnd: '#8a8494', alpha: 0.6, alphaEnd: 0, cell: 'puff', rot: r() * 6 });
    this.glow.spawn({ x, y, life: 0.15, size: 10, sizeEnd: 4, color: '#ffb040', glow: 2, alpha: 1, alphaEnd: 0 });
  }

  /** A few small bubbles wobbling up through the water. */
  bubbles(x: number, y: number, n: number, spread = 6): void {
    for (let i = 0; i < n; i++) {
      this.soft.spawn({ x: x + rr(-spread, spread), y: y + rr(-spread, spread), vx: rr(-12, 12), vy: rr(60, 120), drag: 0.6, life: rr(0.7, 1.3), size: rr(4, 8), sizeEnd: rr(6, 10), color: '#e8fcff', alpha: 0.9, alphaEnd: 0, cell: 'ring', sway: 18 });
    }
  }

  fuse(x: number, y: number): void {
    this.glow.spawn({ x, y, vx: rr(-60, 60), vy: rr(30, 120), ay: -400, life: rr(0.2, 0.4), size: rr(3, 5), sizeEnd: 0, color: '#ffe060', colorEnd: '#ff5010', glow: 2.4, cell: 'spark', rot: r() * 6 });
  }

  // ------------------------------------------------------------------ composites

  private ring(x: number, y: number, color: string, size: number, life = 0.35, glow = 1.6): void {
    this.glow.spawn({ x, y, life, size: size * 0.3, sizeEnd: size, color, glow, alpha: 0.9, alphaEnd: 0, cell: 'ring' });
  }

  private stars(x: number, y: number, n: number, speed: number, color = '#ffe066'): void {
    this.glow.burst(n, (i) => {
      const a = (i / n) * Math.PI * 2 + r() * 0.3;
      const v = speed * rr(0.7, 1.1);
      return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, life: rr(0.35, 0.55), size: rr(10, 15), sizeEnd: 3, color, glow: 1.7, cell: 'star', rot: r() * 6, vrot: rr(-8, 8), alpha: 1, alphaEnd: 0.4 };
    });
  }

  private juice(x: number, y: number, kind: string, n: number, speed: number): void {
    const [a, b] = JUICE[kind] ?? JUICE.strawberry;
    this.soft.burst(n, () => {
      const ang = rr(0.15, Math.PI - 0.15);
      const v = speed * rr(0.4, 1.1);
      return { x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, ay: -1300, life: rr(0.4, 0.75), size: rr(5, 10), sizeEnd: 2, color: a, colorEnd: b, alpha: 1, alphaEnd: 0.8 };
    });
  }

  private puffs(x: number, y: number, n: number, spread: number, color = '#ffffff', size = 18): void {
    this.soft.burst(n, () => ({ x: x + rr(-spread, spread), y: y + rr(-spread * 0.5, spread * 0.5), vx: rr(-60, 60), vy: rr(10, 60), drag: 3, life: rr(0.45, 0.8), size: size * rr(0.7, 1.1), sizeEnd: size * 1.8, color, alpha: 0.85, alphaEnd: 0, cell: 'puff', rot: r() * 6, vrot: rr(-1, 1) }));
  }

  private confetti(x: number, y: number, n: number, up = 700): void {
    this.soft.burst(n, () => ({ x: x + rr(-10, 10), y, vx: rr(-280, 280), vy: rr(up * 0.5, up), ay: -700, drag: 1.4, life: rr(1.4, 2.4), size: rr(6, 9), color: CONFETTI[Math.floor(r() * CONFETTI.length)], alpha: 1, alphaEnd: 0.8, cell: 'square', rot: r() * 6, vrot: rr(-12, 12), sway: 40 }));
  }

  private fireball(x: number, y: number, radius: number): void {
    const s = radius / 40;
    this.flare(x, y, radius * 4.5, radius * 6, 0.35, new THREE.Color('#ffb050').multiplyScalar(2.4), 1);
    this.glow.burst(Math.round(14 * s), () => ({ x: x + rr(-radius, radius) * 0.5, y: y + rr(-radius, radius) * 0.5, vx: rr(-120, 120) * s, vy: rr(-60, 160) * s, drag: 3, life: rr(0.3, 0.55), size: rr(24, 40) * s, sizeEnd: 6, color: '#fff2a0', colorEnd: '#ff4010', glow: 2.2, cell: 'puff', rot: r() * 6, alpha: 1, alphaEnd: 0 }));
    this.glow.burst(Math.round(18 * s), () => {
      const a = r() * Math.PI * 2;
      const v = rr(200, 520) * s;
      return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 80, ay: -900, drag: 1.5, life: rr(0.4, 0.8), size: rr(4, 7), sizeEnd: 0, color: '#ffe080', colorEnd: '#ff5010', glow: 2.5, cell: 'spark', rot: a };
    });
    this.soft.burst(Math.round(10 * s), () => ({ x: x + rr(-radius, radius) * 0.6, y: y + rr(0, radius) * 0.6, vx: rr(-50, 50), vy: rr(30, 90), drag: 1.2, life: rr(0.9, 1.4), size: rr(20, 30) * s, sizeEnd: 50 * s, color: '#7a6a70', colorEnd: '#3a3440', alpha: 0.55, alphaEnd: 0, cell: 'puff', rot: r() * 6, vrot: rr(-1, 1) }));
    this.ring(x, y, '#ffd080', radius * 4, 0.4, 2);
  }

  private flare(x: number, y: number, size0: number, size1: number, life: number, color: THREE.Color, a0: number): void {
    const s = new Sprite2D(this.glowTex, 1, 1, { additive: true, color });
    s.position.set(x, y, 6.8);
    s.scale.setScalar(size0);
    this.group.add(s);
    this.flares.push({ s, t: 0, life, size0, size1, a0 });
  }

  popup(text: string, x: number, y: number, color: string, scale = 1, life = 0.9, vy = 70): void {
    const tex = this.cache.get(`txt-${text}-${color}`, () => paintText(text, color, 56));
    const img = tex.image as HTMLCanvasElement;
    const h = 30 * scale;
    const s = new Sprite2D(tex, (img.width / img.height) * h, h);
    s.position.set(x, y, 8);
    this.group.add(s);
    this.popups.push({ s, t: 0, life, vy, x, y });
  }

  // ------------------------------------------------------------------ event mapping

  onEvent(e: SimEvent, world: World): void {
    const p = world.s.player;
    switch (e.t) {
      case 'jump':
        for (let i = 0; i < 4; i++) this.dust(e.x, e.y, (i - 1.5) * 40, 0.8);
        break;
      case 'doubleJump':
        this.ring(e.x, e.y + 10, '#bfe8ff', 70, 0.3, 1.8);
        for (let i = 0; i < 8; i++) this.sparkle(e.x, e.y + 20, i % 2 ? '#ffffff' : '#9ad8ff');
        break;
      case 'land':
        if (e.impact > 380) {
          const n = Math.min(8, Math.round(e.impact / 150));
          for (let i = 0; i < n; i++) this.dust(e.x + (i % 2 ? 1 : -1) * rr(4, 14), e.y, (i % 2 ? 1 : -1) * rr(50, 110), 0.9);
        }
        break;
      case 'step':
        this.stepToggle = !this.stepToggle;
        if (this.stepToggle) this.dust(e.x - p.facing * 6, e.y, -p.facing * 25, 0.55);
        break;
      case 'stomp': {
        const kind = e.kind;
        this.stars(e.x, e.y, 7, 240);
        this.juice(e.x, e.y, kind, 12, 420);
        this.ring(e.x, e.y, '#ffffff', 90, 0.3, 1.5);
        this.puffs(e.x, e.y, 4, 10, '#ffffff', 14);
        const col = e.combo >= 4 ? '#ff5aa8' : e.combo >= 3 ? '#b28dff' : e.combo >= 2 ? '#4ad0ff' : '#ffe066';
        this.popup('+' + e.score, e.x, e.y + 40, col, e.combo >= 2 ? 1.2 : 1);
        if (e.combo >= 2) this.popup(`COMBO x${e.combo}`, e.x, e.y + 72, col, 0.8, 1.1, 60);
        this.addShake(0.18 + Math.min(0.2, e.combo * 0.04));
        break;
      }
      case 'zoomGo':
        // a Zoomer bursts away: a puff of fire and smoke kicked out behind it
        this.puffs(e.x - e.dir * 24, e.y + 14, 5, 12, '#ffb070', 16);
        this.stars(e.x - e.dir * 20, e.y + 10, 6, 200, '#ff8a2a');
        this.ring(e.x - e.dir * 20, e.y + 20, '#ff9a3a', 70, 0.25, 1.4);
        break;
      case 'enemyPop':
        this.juice(e.x, e.y, e.kind, 16, 480);
        this.puffs(e.x, e.y, 5, 12, '#ffffff', 16);
        this.ring(e.x, e.y, '#fff0c0', 80, 0.3);
        break;
      case 'coin':
        this.ring(e.x, e.y, '#7affd0', 46, 0.28, 2);
        this.glow.burst(6, (i) => {
          const a = (i / 6) * Math.PI * 2;
          return { x: e.x, y: e.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120 + 40, drag: 5, life: 0.4, size: 8, sizeEnd: 1, color: '#b8fff0', glow: 2, cell: 'star', rot: a, vrot: 6 };
        });
        break;
      case 'starSeed':
        this.ring(e.x, e.y, '#ffe6a0', 180, 0.7, 3);
        this.ring(e.x, e.y, '#fff8e0', 100, 0.45, 2);
        this.stars(e.x, e.y, 18, 300, '#ffe9a8');
        this.popup(`Star Seed ${e.found}/${e.total}`, e.x, e.y + 50, '#ffe08a', 1.8);
        this.flash = Math.max(this.flash, 0.18);
        this.flashColor.set('#fff0c0');
        break;
      case 'memory':
        this.ring(e.x, e.y, '#ffe2c4', 220, 1.1, 2);
        this.stars(e.x, e.y, 14, 160, '#fff0dc');
        this.flash = Math.max(this.flash, 0.12);
        this.flashColor.set('#fff4e6');
        break;
      case 'heart':
        this.ring(e.x, e.y, '#ff8aa8', 110, 0.45, 2);
        this.stars(e.x, e.y, 10, 220, '#ff9ab8');
        this.popup('+1', e.x, e.y + 30, '#ff7aa0', 1.2);
        break;
      case 'hurt':
        this.addShake(0.4);
        this.stars(e.x, e.y, 8, 260, '#ffffff');
        this.ring(e.x, e.y, '#ff7088', 110, 0.3, 2);
        this.flash = Math.max(this.flash, 0.22);
        this.flashColor.set('#ff4060');
        if (e.cause === 'lava') this.fireball(e.x, e.y - 20, 22);
        break;
      case 'fall':
        if (e.cause === 'lava') this.fireball(e.x, e.y - 20, 30);
        else this.puffs(e.x, Math.max(e.y, -60), 6, 30, '#ffffff', 20);
        break;
      case 'splash':
        // breaking the surface: a white crown of spray and a burst of bubbles below
        this.ring(e.x, e.y, '#e8fcff', 110, 0.35, 1.6);
        this.puffs(e.x, e.y, 5, 22, '#f4feff', 16);
        this.bubbles(e.x, e.y - 20, e.into ? 12 : 6, 18);
        break;
      case 'swim':
        this.bubbles(e.x, e.y + 30, 3, 8);
        break;
      case 'warp':
        this.puffs(e.fromX, e.fromY + 20, 5, 16, '#d8c8a8', 14);
        this.puffs(e.x, e.y + 20, 6, 18, '#e8dcc0', 16);
        this.stars(e.x, e.y + 30, 6, 140, '#fff0c0');
        break;
      case 'switch':
        this.ring(e.x, e.y + 8, '#a0ffe0', 120, 0.5, 2);
        this.addShake(0.15);
        break;
      case 'gateOpen':
        this.addShake(0.35);
        this.puffs(e.x, e.y - 40, 8, 26, '#c8c0b0', 20);
        break;
      case 'updraft':
        break;
      case 'bounce':
        this.puffs(e.x, e.y, e.big ? 5 : 3, 18, '#ffffff', e.big ? 18 : 13);
        break;
      case 'spring':
        this.ring(e.x, e.y + 10, '#ffd0e8', 90, 0.3);
        this.puffs(e.x, e.y + 6, 4, 14, '#ffffff', 14);
        break;
      case 'bubblePop':
        this.addShake(0.2);
        this.ring(e.x, e.y, '#c8f4ff', 140, 0.35, 2.4);
        this.glow.burst(14, (i) => {
          const a = (i / 14) * Math.PI * 2;
          return { x: e.x + Math.cos(a) * 34, y: e.y + Math.sin(a) * 40, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, drag: 4, life: 0.5, size: 7, sizeEnd: 1, color: '#bfefff', glow: 1.6, cell: 'dot', rot: 0, vrot: 0 };
        });
        break;
      case 'bubbleOn':
        this.ring(e.x, e.y, '#bfefff', 90, 0.4, 2);
        break;
      case 'tripleJump':
        this.ring(e.x, e.y + 6, '#d8fff4', 90, 0.3, 2.2);
        this.puffs(e.x, e.y + 4, 8, 26, '#e8fff8', 18);
        break;
      case 'checkpoint':
        this.ring(e.x, e.y + 70, '#ffd27a', 160, 0.5, 2);
        for (let i = 0; i < 16; i++) this.sparkle(e.x, e.y + 70, i % 2 ? '#fff3c0' : '#ffb84a');
        break;
      case 'containerAppear':
        this.ring(e.x, e.y, '#ffe9a8', 200, 0.6, 2.4);
        for (let i = 0; i < 20; i++) this.sparkle(e.x, e.y, i % 2 ? '#ffffff' : '#ff9ab8');
        break;
      case 'heartContainer':
        this.ring(e.x, e.y, '#ffe9a8', 260, 0.7, 3);
        this.ring(e.x, e.y, '#ff8aa8', 180, 0.55, 2);
        this.stars(e.x, e.y, 18, 340, '#ffd8e2');
        this.flash = Math.max(this.flash, 0.25);
        this.flashColor.set('#fff0d0');
        break;
      case 'chestOpen':
        this.ring(e.x, e.y, '#ffe9a8', e.item ? 200 : 130, 0.6, 1.6);
        this.stars(e.x, e.y + 10, e.item ? 22 : 12, e.item ? 360 : 260, '#ffe066');
        if (!e.item && e.coins) this.popup(`+${e.coins} coins`, e.x, e.y + 50, '#ffd23f', 0.9);
        break;
      case 'itemGet':
        this.flash = Math.max(this.flash, 0.18);
        this.flashColor.set('#fff4d0');
        this.ring(e.x, e.y + 40, '#fff4d0', 220, 0.8, 1.8);
        break;
      case 'fire':
        this.dust(e.x, e.y - 20, -Math.sign(e.vx) * 40, 0.5);
        break;
      case 'pebbleHit':
        this.ring(e.x, e.y, e.what === 'bell' ? '#ffe066' : '#ffffff', e.what === 'bell' ? 120 : 60, 0.3, 1.8);
        if (e.what === 'boss' || e.what === 'wall') this.bossSpark(e.x, e.y);
        else this.stars(e.x, e.y, 5, 200, '#ffffff');
        break;
      case 'bossVanish':
        // a burst of floss fog where he was
        this.puffs(e.x, e.y + 60, 12, 40, '#ffd0f0', 30);
        this.stars(e.x, e.y + 70, 8, 200, '#fff0fa');
        break;
      case 'valveTurn':
        this.bubbles(e.x, e.y + 60, 14, 30);
        this.ring(e.x, e.y + 64, '#a0e0ff', 140, 0.5, 1.6);
        this.addShake(0.2);
        break;
      case 'noteTaken':
        this.ring(e.x, e.y, '#dce8ff', e.n === e.of ? 260 : 140, 0.5, 1.6);
        this.stars(e.x, e.y, e.n === e.of ? 16 : 8, 220, '#f4f8ff');
        break;
      case 'blockStop':
        this.addShake(0.15);
        this.stars(e.x, e.y + 40, 6, 160, '#d8e0ff');
        break;
      case 'sightOn':
        this.ring(e.x, e.y, '#fff0c0', 420, 0.9, 2.2);
        this.stars(e.x, e.y, 18, 320, '#fff8e0');
        break;
      case 'anchorSet':
        this.addShake(0.35);
        this.puffs(e.x, e.y + 10, 10, 40, '#c8d8e0', 24);
        this.bubbles(e.x, e.y + 20, 12, 40);
        break;
      case 'anchorTake':
        this.bubbles(e.x, e.y + 40, 8, 30);
        break;
      case 'notesFade':
        this.puffs(e.x, e.y + 40, 6, 20, '#c8d0e8', 16);
        break;
      case 'eyeOpen':
        this.ring(e.x, e.y, '#70f8e8', 180, 0.6, 1.8);
        this.stars(e.x, e.y, 10, 240, '#c8fff4');
        break;
      case 'eyeShut':
        this.puffs(e.x, e.y - 10, 4, 14, '#b8b4c4', 12);
        break;
      case 'gateShut':
        this.addShake(0.3);
        this.puffs(e.x, e.y - 40, 8, 26, '#c8c0b0', 20);
        break;
      case 'bellRing':
        this.ring(e.x, e.y, '#ffe9a8', 200, 0.7, 1.6);
        this.stars(e.x, e.y, 14, 300, '#fff3b0');
        this.addShake(0.15);
        break;
      case 'death':
        this.addShake(0.55);
        this.stars(e.x, e.y, 10, 300, '#ffffff');
        this.ring(e.x, e.y, '#ffffff', 160, 0.4, 2.2);
        this.flash = Math.max(this.flash, 0.35);
        this.flashColor.set('#ff6060');
        if (e.cause === 'lava') this.fireball(e.x, e.y - 20, 30);
        break;
      case 'respawn':
        this.ring(e.x, e.y + 30, '#ffffff', 120, 0.45, 2);
        for (let i = 0; i < 14; i++) this.sparkle(e.x, e.y + 30, i % 2 ? '#ffffff' : '#ffe680');
        break;
      case 'bossWake':
        this.addShake(0.35);
        break;
      case 'bossHit':
        this.addShake(0.6);
        this.stars(e.x, e.y, 12, 380);
        this.ring(e.x, e.y, '#ffffff', 200, 0.4, 2);
        this.puffs(e.x, e.y, 6, 30, '#ffffff', 22);
        this.popup('+200', e.x, e.y + 40, '#ffe066', 1.3);
        this.flash = Math.max(this.flash, 0.18);
        this.flashColor.set('#ffffff');
        break;
      case 'bossDefeat': {
        this.addShake(1);
        this.flash = 0.8;
        this.flashColor.set('#fff4d0');
        this.juice(e.x, e.y, e.kind, 40, 700);
        this.stars(e.x, e.y, 20, 520);
        this.confetti(e.x, e.y, 70, 900);
        this.ring(e.x, e.y, '#ffffff', 420, 0.6, 2.4);
        this.flare(e.x, e.y, 200, 700, 0.6, new THREE.Color('#fff2c0').multiplyScalar(2), 1);
        this.popup('+1000', e.x, e.y + 80, '#ffe066', 1.8, 1.6, 40);
        break;
      }
      case 'bossLand':
        this.addShake(e.heavy ? 0.45 : 0.18);
        for (let i = 0; i < (e.heavy ? 12 : 6); i++) this.dust(e.x + (i % 2 ? 1 : -1) * rr(30, 70), e.y, (i % 2 ? 1 : -1) * rr(80, 200), e.heavy ? 1.6 : 1.1);
        break;
      case 'shockwave':
        this.ring(e.x, e.y + 10, '#ffd080', 160, 0.35);
        break;
      case 'block':
        // the Acorn Shield takes a hit: wood chips, a bright ring and a spark star
        this.ring(e.x, e.y, '#fff2c0', 56, 0.22, 1.6);
        this.juice(e.x, e.y, 'banana', 8, 260);
        for (let i = 0; i < 5; i++) this.sparkle(e.x + e.dir * 6, e.y + (i - 2) * 6, '#ffe28a');
        this.addShake(0.12);
        break;
      case 'slash':
        if (e.what === 'tangle') {
          // the briars burst apart: leaves, berries and thorn bits
          this.puffs(e.x, e.y, 5, 40, '#cfe8b0', 30);
          this.juice(e.x, e.y, 'grape', 14, 380);
          this.juice(e.x, e.y + 40, 'strawberry', 8, 300);
          this.ring(e.x, e.y, '#e8ffd0', 110, 0.3, 1.6);
          this.addShake(0.2);
        } else {
          this.ring(e.x, e.y, '#f0ffe0', 48, 0.2, 1.8);
          for (let i = 0; i < 4; i++) this.sparkle(e.x + (i - 1.5) * 8, e.y + (i % 2) * 8, '#e8ffb0');
        }
        break;
      case 'bossExposed':
        if (e.on) {
          // the guard knocked away: a burst of gold, the moment to strike
          this.ring(e.x, e.y + 20, '#fff0a0', 130, 0.35, 1.8);
          for (let i = 0; i < 8; i++) this.sparkle(e.x + (i - 3.5) * 14, e.y + 10 + (i % 3) * 10, '#ffe070');
        }
        break;
      case 'webBurn': {
        // flames run over the web, then ash drifts down
        const n = Math.max(4, Math.round((e.w + e.h) / 30));
        for (let i = 0; i < n; i++) {
          const fx = e.x + Math.random() * e.w;
          const fy = e.y + Math.random() * e.h;
          this.fireball(fx, fy, 14 + Math.random() * 12);
        }
        this.debris(e.x + e.w / 2, e.y + e.h / 2, ['#3a3040', '#6a5a60', '#ffb040'], 12, Math.max(e.w, e.h) / 3);
        break;
      }
      case 'emberLit':
        this.ring(e.x, e.y, '#ffb040', 90, 0.3, 1.8);
        for (let i = 0; i < 6; i++) this.sparkle(e.x + (i - 2.5) * 8, e.y + 10 + (i % 3) * 8, '#ffb040');
        break;
      case 'emberOut':
        this.puffs(e.x, e.y, 3, 10, '#a8a8b0', 12);
        break;
      case 'stoneLand':
        this.puffs(e.x, e.y, 6, 40, '#d8c8b0', 22);
        this.addShake(0.15);
        break;
      case 'stoneHome':
        this.puffs(e.x, e.y + 38, 8, 40, '#ffffff', 24);
        break;
      case 'stonePush':
        this.puffs(e.x, e.y + 4, 1, 30, '#d8c8b0', 12);
        break;
      case 'hen':
      case 'henHome':
        // a puff of loose feathers
        this.puffs(e.x, e.y + 20, 3, 18, '#fff8ec', 14);
        for (let i = 0; i < 4; i++) this.sparkle(e.x + (i - 1.5) * 10, e.y + 24 + (i % 2) * 8, '#ffffff');
        break;
      case 'bossGuard':
        this.ring(e.x, e.y, '#ffffff', 60, 0.2, 1.6);
        break;
      case 'spit':
        this.puffs(e.x, e.y, 2, 6, '#dff8c0', 8);
        break;
      case 'explode':
        if (e.kind === 'seed') {
          // a pea bursts: green juice
          this.juice(e.x, e.y, 'grape', 6, 200);
          break;
        }
        if (e.kind === 'floss' || e.kind === 'sticky') {
          // candy floss bursting: a soft pastel puff and sugar sparkles, no fire
          this.juice(e.x, e.y, e.kind, e.kind === 'floss' ? 22 : 10, e.kind === 'floss' ? 420 : 220);
          this.puffs(e.x, e.y, e.kind === 'floss' ? 6 : 3, e.r * 0.4, '#ffe0f4', e.r * 0.5);
          this.ring(e.x, e.y, '#ffd0f0', e.r * 1.6, 0.35);
          if (e.kind === 'floss') this.addShake(0.25);
          break;
        }
        if (e.kind === 'bubble') {
          // a bubble popping: a bright ring and a spray of tiny bubbles
          this.ring(e.x, e.y, '#e0fcff', 80, 0.3, 1.8);
          this.bubbles(e.x, e.y, 8, 16);
          break;
        }
        if (e.kind === 'grape') {
          // a loose grape bursting: juice, no fire
          this.juice(e.x, e.y, 'grape', 12, 380);
          this.ring(e.x, e.y, '#d8b8ff', 60, 0.25);
          break;
        }
        this.fireball(e.x, e.y, e.r);
        this.addShake(Math.min(0.7, 0.2 + e.r / 160));
        if (e.kind === 'barrel') this.debris(e.x, e.y, ['#d9a066', '#8a5a2e', '#5a6478'], 12);
        if (e.kind === 'cherry') this.juice(e.x, e.y, 'cherry', 14, 450);
        break;
      case 'missile':
        this.puffs(e.x, e.y, 3, 6, '#fff6d8', 12);
        break;
      case 'barrelSpawn':
        this.puffs(e.x, e.y + 10, 3, 10, '#c8c0b8', 14);
        break;
      case 'gate': {
        const a = world.level.arena;
        const gx = e.side === 'left' ? a.x0 - 14 : a.x1 + 14;
        for (let i = 0; i < 8; i++) this.dust(gx + rr(-16, 16), 2, rr(-120, 120), 1.3);
        if (!e.open) this.addShake(0.3);
        break;
      }
      case 'crumble': {
        const c = world.level.crumbles.find((k) => k.id === e.id);
        if (c) this.debris(c.x + c.w / 2, c.y + c.h / 2, [this.theme.stone[0], this.theme.stone[1], this.theme.stone[2]], 10, c.w / 2);
        break;
      }
      case 'slip':
        this.popup('whoa!', e.x, e.y + 70, '#ffe14a', 0.75, 0.8, 50);
        for (let i = 0; i < 5; i++) this.sparkle(e.x, e.y + 10, '#fff6a0');
        break;
      case 'levelComplete': {
        const g = world.level.goal;
        this.confetti(g.x, g.y + 240, 80, 600);
        this.ring(g.x + 30, g.y + 200, '#fff2c0', 300, 0.6, 2.2);
        this.flash = 0.4;
        this.flashColor.set('#fff8e0');
        for (let k = 0; k < 4; k++) this.firework(g.x + rr(-250, 250), g.y + rr(260, 420), CONFETTI[k % CONFETTI.length], k * 0.25);
        break;
      }
      case 'cheat':
        this.popup('999 LIVES!', p.x + p.w / 2, p.y + 100, '#ff9aff', 1.2, 1.6, 40);
        for (let i = 0; i < 24; i++) this.sparkle(p.x + p.w / 2, p.y + 30, CONFETTI[i % CONFETTI.length]);
        break;
    }
  }

  private pendingFireworks: { x: number; y: number; color: string; t: number }[] = [];

  firework(x: number, y: number, color: string, delay = 0): void {
    this.pendingFireworks.push({ x, y, color, t: delay });
  }

  private burstFirework(x: number, y: number, color: string): void {
    this.glow.burst(36, (i) => {
      const a = (i / 36) * Math.PI * 2;
      const v = rr(260, 320);
      return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: -220, drag: 2.2, life: rr(0.9, 1.3), size: rr(6, 9), sizeEnd: 1, color: '#ffffff', colorEnd: color, glow: 2.4, cell: 'spark', rot: a, alpha: 1, alphaEnd: 0 };
    });
    this.flare(x, y, 60, 260, 0.35, new THREE.Color(color).multiplyScalar(1.8), 1);
  }

  private debris(x: number, y: number, colors: string[], n: number, spread = 12): void {
    this.soft.burst(n, () => ({ x: x + rr(-spread, spread), y: y + rr(-6, 6), vx: rr(-180, 180), vy: rr(120, 380), ay: -1500, life: rr(0.6, 1), size: rr(6, 11), sizeEnd: 4, color: colors[Math.floor(r() * colors.length)], alpha: 1, alphaEnd: 1, cell: 'square', rot: r() * 6, vrot: rr(-10, 10) }));
  }

  update(dt: number): void {
    this.soft.update(dt);
    this.glow.update(dt);
    this.ambient.update(dt);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    for (let i = this.pendingFireworks.length - 1; i >= 0; i--) {
      const f = this.pendingFireworks[i];
      f.t -= dt;
      if (f.t <= 0) {
        this.burstFirework(f.x, f.y, f.color);
        this.pendingFireworks.splice(i, 1);
      }
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.t += dt;
      const u = p.t / p.life;
      if (u >= 1) {
        p.s.removeFromParent();
        this.popups.splice(i, 1);
        continue;
      }
      // pop in with overshoot, drift up, fade out
      const pop = u < 0.15 ? 0.4 + (u / 0.15) * 0.8 : 1.2 - Math.min(0.2, (u - 0.15) * 1.5);
      p.s.scale.setScalar(pop);
      p.s.position.y = p.y + p.vy * p.t * (1 - u * 0.5);
      p.s.opacity = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
    }
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const f = this.flares[i];
      f.t += dt;
      const u = f.t / f.life;
      if (u >= 1) {
        f.s.removeFromParent();
        f.s.material.dispose();
        this.flares.splice(i, 1);
        continue;
      }
      f.s.scale.setScalar(f.size0 + (f.size1 - f.size0) * (1 - (1 - u) * (1 - u)));
      f.s.opacity = f.a0 * (1 - u);
    }
  }

  clear(): void {
    this.soft.clear();
    this.glow.clear();
    for (const p of this.popups) p.s.removeFromParent();
    this.popups.length = 0;
    for (const f of this.flares) f.s.removeFromParent();
    this.flares.length = 0;
    this.pendingFireworks.length = 0;
    this.shake = 0;
    this.flash = 0;
  }

  dispose(): void {
    this.clear();
    for (const ps of [this.soft, this.glow, this.ambient]) {
      ps.mesh.geometry.dispose();
      (ps.mesh.material as THREE.Material).dispose();
    }
  }
}
