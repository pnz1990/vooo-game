import * as THREE from 'three';
import type { World } from '../sim/world';
import type { BossState, EnemyState, PlayerState, ProjectileState, SimEvent } from '../sim/types';
import { surfaceBelow, topAt } from '../sim/collision';
import { Sprite2D, TextureCache } from './sprite';
import { paintCape, paintForearm, paintHead, paintShin, paintThigh, paintTorsoSide, paintUpperArm, type HeroFace } from './art/hero';
import * as F from './art/fruits';
import * as C from './art/candy';
import * as S from './art/sea';
import * as D from './art/deep';
import { paintPipSprite } from './art/portraits';
import { PUFFER } from '../sim/enemies/sea';
import { STONE } from '../sim/temple';
import { jellyPulse } from '../sim/enemies/deep';
import { paintMelodicaHeld } from './art/music-art';
import { paintBarrel, paintBomb, paintBubble, paintGlow, paintHen, paintHenWing, paintItem, paintMissile, paintPeel, paintPeelFlap, paintShadow, paintThornSword, paintValve, paintValvePipe } from './art/props';
import { spongeValves } from '../sim/bosses/sponge';
import { FLOOF } from '../sim/bosses/floofalot';
import { HEN } from '../sim/hen';
import { paintFlame } from './art/features';
import { paintWorld } from './paint';
import { SWORD } from '../sim/items';
import { makeCanvas, radial } from './paint';
import type { Interp } from './interp';
import type { Fx } from './fx';

const RIG = 0.74; // hero art is painted larger than the 34 x 58 hitbox

const damp = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

/** A critically damped-ish spring used for squash and stretch. */
class Spring {
  v = 0;
  constructor(public x = 1) {}
  update(dt: number, k = 380, d = 20): number {
    const a = -k * (this.x - 1) - d * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

function setOpacity(o: THREE.Object3D, a: number): void {
  o.traverse((c) => {
    const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
    if (m && 'opacity' in m) m.opacity = a;
  });
}

function tint(o: THREE.Object3D, r: number, g: number, b: number): void {
  o.traverse((c) => {
    const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
    if (m?.color) m.color.setRGB(r, g, b);
  });
}

// ============================================================================ hero

interface CapePt {
  x: number;
  y: number;
  px: number;
  py: number;
}

const CAPE_N = 7;

/** A two-segment limb: an upper part swinging from the root and a lower part hinged at the joint. */
interface Limb {
  root: THREE.Group;
  joint: THREE.Group;
  upper: Sprite2D;
  lower: Sprite2D;
}

/** Build a limb from two textures. Pivots and the joint are in canvas units, measured from the top left. */
function makeLimb(
  upTex: THREE.Texture,
  uw: number,
  uh: number,
  upPivot: [number, number],
  jointAt: [number, number],
  loTex: THREE.Texture,
  lw: number,
  lh: number,
  loPivot: [number, number],
  color?: number,
): Limb {
  const root = new THREE.Group();
  const joint = new THREE.Group();
  const opts = (pv: [number, number], w: number, h: number) => ({ pivot: [pv[0] / w, 1 - pv[1] / h] as [number, number], ...(color !== undefined ? { color } : {}) });
  const upper = new Sprite2D(upTex, uw, uh, opts(upPivot, uw, uh));
  const lower = new Sprite2D(loTex, lw, lh, opts(loPivot, lw, lh));
  joint.position.set(jointAt[0] - upPivot[0], -(jointAt[1] - upPivot[1]), 0.002);
  root.add(upper, joint);
  joint.add(lower);
  return { root, joint, upper, lower };
}

export class HeroView {
  /** the melodica's keyboard is open: Vooo holds it up to play */
  playing = false;
  private readonly melodica: Sprite2D;
  readonly root = new THREE.Group();
  private spin = new THREE.Group();
  private parts = new THREE.Group();
  /** the Acorn Shield: slung on his back, brought round in front of him when held up */
  private shield!: Sprite2D;
  private shieldUp = 0;
  /** the Thorn Sword: on his back, swung in an arc on Action, with a swoosh */
  private sword!: Sprite2D;
  /** the ember Vooo carries from a brazier: a stick with a flame, held up in front */
  private torch = new THREE.Group();
  private torchFlame!: Sprite2D;
  private torchGlow!: Sprite2D;
  private swoosh!: Sprite2D;
  private blockT = 0;
  private head: Sprite2D;
  private faces: Record<HeroFace, THREE.Texture>;
  private torso: Sprite2D;
  private armB: Limb;
  private armF: Limb;
  private legB: Limb;
  private legF: Limb;
  private anchor = new THREE.Object3D();
  readonly cape: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private capePts: CapePt[] = [];
  readonly shadow: Sprite2D;
  /** Protection Bubble shell around Vooo. */
  readonly bubble: Sprite2D;
  private bubbleT = 0;
  private hurtT = 0;

  private swimPhase = 0;
  /** the whole body's tilt while swimming: head first along the way he is going */
  private swimTilt = 0;
  private runPhase = 0;
  private sx = new Spring();
  private sy = new Spring();
  private turn = 1;
  private spinT = 0;
  /** slingshot shot: the front arm snaps forward */
  private fireT = 0;
  /** step cycle while shoving a stone */
  private pushPhase = 0;
  private blinkT = 2;
  private faceT = 0;
  private face: HeroFace = 'normal';
  private ang = { armF: 0, armB: 0, legF: 0, legB: 0, lean: 0, elbF: 0.3, elbB: 0.3, kneeF: -0.1, kneeB: -0.1 };
  private death: { t: number; x: number; y: number; vy: number; cause: string } | null = null;
  private wasGrounded = true;
  private skidT = 0;
  private trailT = 0;

  constructor(cache: TextureCache) {
    this.faces = {
      normal: cache.get('hero-normal', () => paintHead('normal')),
      blink: cache.get('hero-blink', () => paintHead('blink')),
      shout: cache.get('hero-shout', () => paintHead('shout')),
      hurt: cache.get('hero-hurt', () => paintHead('hurt')),
      happy: cache.get('hero-happy', () => paintHead('happy')),
    };
    // jointed limbs: thigh and shin, upper arm and forearm; the far ones are shaded
    const thigh = cache.get('hero-thigh', paintThigh);
    const shin = cache.get('hero-shin', paintShin);
    const upper = cache.get('hero-upperarm', paintUpperArm);
    const fore = cache.get('hero-forearm', paintForearm);
    const leg = (color?: number) => makeLimb(thigh, 10, 14, [5, 2.5], [5, 13], shin, 16, 14, [5, 2], color);
    const arm = (color?: number) => makeLimb(upper, 9, 13, [4.5, 2.5], [4.5, 11.5], fore, 9, 14, [4.5, 2], color);
    this.armB = arm(0xa8acc8);
    this.legB = leg(0xa8acc8);
    this.legF = leg();
    this.armF = arm();
    this.torso = new Sprite2D(cache.get('hero-torso-side', paintTorsoSide), 30, 30, { pivot: [0.5, 1 - 28 / 30] });
    this.head = new Sprite2D(this.faces.normal, 40, 40, { pivot: [0.5, 1 - 37 / 40] });
    this.armB.root.position.set(-1.5, 41, 0);
    this.legB.root.position.set(-1.5, 22, 0.01);
    this.legF.root.position.set(1.5, 22, 0.02);
    this.torso.position.set(0, 20, 0.03);
    this.head.position.set(2, 44, 0.04);
    this.armF.root.position.set(1.5, 41, 0.05);
    this.anchor.position.set(-4, 43, 0);
    this.shield = new Sprite2D(cache.get('acorn-shield', () => paintItem('shield')), 34, 34);
    this.shield.visible = false;
    this.sword = new Sprite2D(
      cache.get('thorn-sword', () => paintWorld(30, 104, (ctx) => paintThornSword(ctx, 15, 100, 96, 0))),
      19,
      62,
      { pivot: [0.5, 4 / 104] },
    );
    this.sword.visible = false;
    this.swoosh = new Sprite2D(cache.get('sword-swoosh', paintSwoosh), 104, 104, { additive: true });
    this.swoosh.visible = false;
    const stick = new Sprite2D(
      cache.get('torch-stick', () =>
        paintWorld(10, 40, (ctx) => {
          ctx.beginPath();
          ctx.moveTo(3, 38);
          ctx.lineTo(4, 4);
          ctx.lineTo(7, 4);
          ctx.lineTo(7, 38);
          ctx.closePath();
          ctx.fillStyle = '#8a5a3a';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#2a1a2a';
          ctx.stroke();
          ctx.fillStyle = '#3a1a1a';
          ctx.fillRect(3, 2, 5, 6);
        }),
      ),
      7,
      28,
      { pivot: [0.5, 0] },
    );
    this.torchFlame = new Sprite2D(cache.get('flame', paintFlame), 30, 40, { pivot: [0.5, 0.05] });
    this.torchFlame.position.set(0, 26, 0.01);
    this.torchGlow = new Sprite2D(cache.get('glow', paintGlow), 150, 150, { additive: true, color: new THREE.Color('#ffa040') });
    this.torchGlow.position.set(0, 36, -0.05);
    this.torch.add(this.torchGlow, stick, this.torchFlame);
    this.torch.visible = false;
    // Grandmother Bramble's blue melodica, held up to play while its keyboard is open
    this.melodica = new Sprite2D(cache.get('melodica-held', paintMelodicaHeld), 40, 17.5);
    this.melodica.visible = false;
    this.parts.add(this.melodica);
    this.parts.add(this.sword, this.armB.root, this.legB.root, this.legF.root, this.shield, this.torso, this.head, this.armF.root, this.anchor, this.swoosh, this.torch);
    this.parts.position.y = -32;
    this.spin.position.y = 32;
    this.spin.add(this.parts);
    this.root.add(this.spin);
    this.root.position.z = 5;

    // cape: a two-column triangle strip driven by a small verlet chain
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CAPE_N * 2 * 3), 3));
    const uv = new Float32Array(CAPE_N * 2 * 2);
    const idx: number[] = [];
    for (let i = 0; i < CAPE_N; i++) {
      const v = 1 - i / (CAPE_N - 1);
      uv.set([0, v, 1, v], i * 4);
      if (i < CAPE_N - 1) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    this.cape = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: cache.get('hero-cape', paintCape), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.cape.frustumCulled = false;
    this.cape.position.z = 4.9;
    this.shadow = new Sprite2D(cache.get('shadow', paintShadow), 44, 11);
    this.shadow.position.z = 4;
    this.bubble = new Sprite2D(cache.get('bubble', paintBubble), 92, 92);
    this.bubble.position.z = 5.5;
    this.bubble.visible = false;
  }

  /** Put the cape back to rest (spawn, respawn). */
  resetCape(x: number, y: number, facing: number): void {
    this.capePts = [];
    const seg = (31 * RIG) / (CAPE_N - 1);
    for (let i = 0; i < CAPE_N; i++) {
      const px = x - facing * i * seg * 0.3;
      const py = y - i * seg;
      this.capePts.push({ x: px, y: py, px, py });
    }
  }

  onEvent(e: SimEvent, p: PlayerState): void {
    switch (e.t) {
      case 'block':
        this.blockT = 0.18;
        break;
      case 'jump':
        this.sx.x = 0.84;
        this.sy.x = 1.2;
        break;
      case 'doubleJump':
        this.spinT = 0.42;
        this.sx.x = 0.86;
        this.sy.x = 1.16;
        this.setFace('shout', 0.4);
        break;
      case 'land': {
        this.spinT = 0;
        const k = Math.min(1, e.impact / 1100);
        this.sx.x = 1 + 0.28 * k;
        this.sy.x = 1 - 0.3 * k;
        break;
      }
      case 'stomp':
        this.sx.x = 0.86;
        this.sy.x = 1.18;
        this.setFace('shout', 0.35);
        break;
      case 'death':
      case 'fall':
        this.death = { t: 0, x: p.x + p.w / 2, y: p.y, vy: 0, cause: e.cause };
        break;
      case 'hurt':
        this.hurtT = 0.35;
        this.setFace('hurt', 0.6);
        this.sx.x = 1.25;
        this.sy.x = 0.78;
        break;
      case 'bubbleOn':
        this.bubbleT = 0;
        break;
      case 'heartContainer':
        this.setFace('happy', 2.6);
        break;
      case 'itemGet':
        this.setFace('happy', 3.6);
        break;
      case 'fire':
        this.fireT = 0.22;
        this.setFace('shout', 0.25);
        break;
      case 'respawn':
        this.death = null;
        this.resetCape(p.x + p.w / 2, p.y + 40, 1);
        this.sx.x = 0.7;
        this.sy.x = 1.3;
        tint(this.parts, 1, 1, 1);
        for (const l of [this.armB, this.legB]) {
          l.upper.material.color.setHex(0xa8acc8);
          l.lower.material.color.setHex(0xa8acc8);
        }
        this.cape.material.color.setRGB(1, 1, 1);
        break;
      case 'levelComplete':
        this.setFace('happy', 99);
        break;
    }
  }

  private setFace(f: HeroFace, t: number): void {
    this.face = f;
    this.faceT = t;
  }

  update(world: World, ip: Interp, dt: number, time: number, fx: Fx): void {
    const p = world.s.player;
    const [ix, iy] = ip.get('p', p.x, p.y);
    let x = ix + p.w / 2;
    let y = iy;
    const a = this.ang;
    const air = !p.grounded;
    const speed = Math.abs(p.vx);

    // ---------------------------------------------------------------- face
    this.faceT -= dt;
    this.blinkT -= dt;
    if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 2.5;
    let face: HeroFace = this.faceT > 0 ? this.face : this.blinkT < 0 ? 'blink' : 'normal';
    if (p.mode === 'won') face = 'happy';

    // ---------------------------------------------------------------- pose targets
    let tArmF = 0.08 + Math.sin(time * 2.4) * 0.05;
    let tArmB = -0.06 - Math.sin(time * 2.4) * 0.05;
    let tLegF = 0.03;
    let tLegB = -0.03;
    let tLean = 0;
    let tLegFs = 1;
    let tLegBs = 1;
    let tKneeF = -0.08;
    let tKneeB = -0.08;
    let tElbF = 0.35 + Math.sin(time * 2.4) * 0.04;
    let tElbB = 0.3;
    let bob = Math.sin(time * 2.4) * 0.6;
    let rate = 16;

    if (this.death) {
      const d = this.death;
      d.t += dt;
      face = 'hurt';
      // a short freeze, then a cartoon hop off the screen
      if (d.t > 0.18) {
        if (d.vy === 0) d.vy = 620;
        d.vy -= 1500 * dt;
        d.y += d.vy * dt;
      }
      x = d.x;
      y = d.y;
      tArmF = 2.9;
      tArmB = 2.5;
      tLegF = 0.5;
      tLegB = -0.4;
      bob = 0;
      this.spin.rotation.z = d.t > 0.18 ? Math.sin(d.t * 9) * 0.25 : 0;
      if (d.cause === 'lava' && d.t < 0.2) tint(this.parts, 0.55, 0.35, 0.3);
    } else if (world.s.cutscene) {
      // both arms up, holding the Heart Container over his head
      face = 'happy';
      tArmF = 3.05;
      tArmB = 2.95;
      tLegF = 0.12;
      tLegB = -0.12;
      bob = 0;
      rate = 10;
    } else if (p.stun > 0) {
      // knocked back: arms flung, leaning away from the hit
      face = 'hurt';
      tArmF = 2.2;
      tArmB = 1.4;
      tLegF = 0.5;
      tLegB = -0.3;
      tLean = 0.25;
      rate = 24;
    } else if (p.mode === 'won') {
      if (p.grounded && speed < 20) {
        const hop = Math.abs(Math.sin(time * 5));
        bob = hop * 9;
        tArmF = 2.8 + Math.sin(time * 10) * 0.25;
        tArmB = 2.6 - Math.sin(time * 10) * 0.25;
        tLegF = -0.2 * hop;
        tLegB = 0.2 * hop;
      } else {
        this.runPhase += (speed * dt) / 11;
        const s = Math.sin(this.runPhase);
        tLegF = s * 0.8;
        tLegB = -s * 0.8;
        tArmF = -s * 0.8;
        tArmB = s * 0.8;
      }
    } else if (air && p.swimming) {
      // swimming: the whole body lies along the way he is going (flat when swimming forward, head
      // down in a dive, upright when treading water or stroking straight up); a breaststroke that
      // sweeps from overhead (ahead of him) back to his sides on every stroke, legs kicking behind
      this.swimPhase += dt * (p.strokeCd > 0 ? 14 : 4);
      const s = Math.sin(this.swimPhase);
      tArmF = 1.75 + s * 1.25;
      tArmB = 1.55 - s * 1.25;
      tLegF = 0.08 + Math.sin(this.swimPhase * 2) * 0.32;
      tLegB = -0.08 - Math.sin(this.swimPhase * 2) * 0.32;
      tKneeF = -0.15 - Math.max(0, Math.sin(this.swimPhase * 2)) * 0.4;
      tKneeB = -0.15 - Math.max(0, -Math.sin(this.swimPhase * 2)) * 0.4;
      bob = Math.sin(time * 2) * 2;
      rate = 10;
    } else if (air) {
      if (p.vy > 60) {
        // rising: a heroic fist-up pose
        tArmF = 2.75;
        tArmB = -0.7;
        tLegF = 0.55;
        tLegFs = 0.82;
        tLegB = -0.45;
        tLean = -0.06;
        if (p.jumps === 0 && this.faceT <= 0) face = 'shout';
      } else {
        // falling: arms up and out, legs dangle
        tArmF = 2.1 + Math.sin(time * 18) * 0.12;
        tArmB = 1.8 - Math.sin(time * 18) * 0.12;
        tLegF = 0.28;
        tLegB = -0.18;
        tLean = 0.05;
      }
      rate = 12;
    } else if (speed > 15) {
      this.runPhase += (speed * dt) / 11;
      // a stride: each leg swings forward with the knee folding, plants, and pushes back straight;
      // the arms swing against the legs with elbows bending more as the pace picks up
      const ph = this.runPhase;
      const s = Math.sin(ph);
      const c = Math.cos(ph);
      const k = Math.min(1, speed / 260);
      const run = Math.max(0, Math.min(1, (speed - 150) / 110));
      const swing = 0.45 + 0.35 * run;
      tLegF = s * swing * (0.5 + 0.5 * k) + 0.05;
      tLegB = -s * swing * (0.5 + 0.5 * k) + 0.05;
      tKneeF = -(0.12 + (0.7 + 0.6 * run) * Math.max(0, c));
      tKneeB = -(0.12 + (0.7 + 0.6 * run) * Math.max(0, -c));
      tArmF = -s * (0.55 + 0.35 * run) * k + 0.1;
      tArmB = s * (0.55 + 0.35 * run) * k + 0.1;
      tElbF = 0.35 + 0.9 * run + 0.35 * Math.max(0, -s);
      tElbB = 0.35 + 0.9 * run + 0.35 * Math.max(0, s);
      tLean = -0.08 * k - 0.12 * run;
      // the body is highest as a leg passes under it, lowest as a foot plants
      bob = (1 - Math.abs(s)) * (1.6 + 1.6 * run) * k;
      rate = 34;
      // footstep dust
      const skid = Math.sign(p.vx) !== p.facing && speed > 90;
      if (skid) {
        tLean = 0.22;
        tArmF = -0.6;
        tArmB = -0.8;
        tLegF = 0.6;
        tLegB = 0.2;
        this.skidT -= dt;
        if (this.skidT <= 0) {
          this.skidT = 0.04;
          fx.dust(x + p.facing * 10, y, -Math.sign(p.vx) * 30, 0.7);
        }
      }
    }
    if (p.inSyrup && !air) {
      bob *= 0.4;
      this.runPhase -= (speed * dt) / 22;
    }

    // pushing a stone: both arms out straight against it, leaning into the shove, short steps
    if (!air && !this.death && !world.s.cutscene && p.stun <= 0 && pushingStone(world, p)) {
      this.pushPhase += dt * 7;
      const s = Math.sin(this.pushPhase);
      tArmF = 1.5;
      tArmB = 1.4;
      tElbF = 0.05;
      tElbB = 0.05;
      tLean = -0.32;
      tLegF = 0.35 + s * 0.25;
      tLegB = -0.45 - s * 0.25;
      tKneeF = -0.35 - Math.max(0, s) * 0.4;
      tKneeB = -0.15 - Math.max(0, -s) * 0.4;
      bob = -1.5 + Math.abs(s) * 0.8;
      rate = Math.max(rate, 24);
    }
    if (this.fireT > 0 && !world.s.cutscene && !this.death) {
      // the shooting arm points straight at the target, the other draws back
      this.fireT -= dt;
      tArmF = 1.6;
      tArmB = -0.5;
      rate = Math.max(rate, 40);
    }
    a.armF = damp(a.armF, tArmF, rate, dt);
    a.armB = damp(a.armB, tArmB, rate, dt);
    a.legF = damp(a.legF, tLegF, rate, dt);
    a.legB = damp(a.legB, tLegB, rate, dt);
    a.lean = damp(a.lean, tLean, 12, dt);
    // a shortened leg means a bent knee: tucked in the air, lifted in a stride
    tKneeF -= (1 - tLegFs) * 6;
    tKneeB -= (1 - tLegBs) * 6;
    a.kneeF = damp(a.kneeF, tKneeF, rate, dt);
    a.kneeB = damp(a.kneeB, tKneeB, rate, dt);
    a.elbF = damp(a.elbF, tElbF, rate, dt);
    a.elbB = damp(a.elbB, tElbB, rate, dt);

    this.armF.root.rotation.z = a.armF;
    this.armB.root.rotation.z = a.armB;
    this.legF.root.rotation.z = a.legF;
    this.legB.root.rotation.z = a.legB;
    this.armF.joint.rotation.z = a.elbF;
    this.armB.joint.rotation.z = a.elbB;
    this.legF.joint.rotation.z = a.kneeF;
    this.legB.joint.rotation.z = a.kneeB;
    this.torso.rotation.z = a.lean;
    this.head.rotation.z = a.lean * 0.6 + (this.death ? Math.sin(time * 20) * 0.1 : 0);
    this.head.position.x = 2 - a.lean * 12;
    this.armF.root.position.x = 1.5 - a.lean * 18;
    this.armB.root.position.x = -1.5 - a.lean * 18;
    this.anchor.position.x = -4 - a.lean * 16;
    const breathe = !air && speed < 15 && !this.death ? Math.sin(time * 2.4) * 0.02 : 0;
    this.torso.scale.y = 1 + breathe;
    this.head.position.y = 44 + breathe * 30;
    this.head.material.map = this.faces[face];

    // ---------------------------------------------------------------- swimming tilt
    {
      let target = 0;
      if (air && p.swimming && !this.death && p.stun <= 0) {
        // (a slow passive sink is not a dive: only Down sends him head first to the bottom)
        const vy = p.vy < 0 && !world.s.prevDown ? p.vy * 0.2 : p.vy;
        const fwd = p.vx * p.facing;
        const mag = Math.hypot(fwd, vy);
        const k = Math.max(0, Math.min(1, (mag - 50) / 130));
        // head along the velocity: the head's up vector turned by θ is (-sin θ, cos θ)
        if (k > 0) target = Math.atan2(-fwd, vy) * k;
      }
      this.swimTilt = damp(this.swimTilt, target, 7, dt);
    }

    // ---------------------------------------------------------------- squash, spin, facing
    const sx = this.sx.update(dt);
    const sy = this.sy.update(dt);
    if (air && p.vy > 0 && !this.death) this.sy.x = Math.max(this.sy.x, 1 + Math.min(0.08, p.vy / 9000));
    this.turn = damp(this.turn, p.facing, 22, dt);
    const tf = Math.abs(this.turn) < 0.2 ? Math.sign(this.turn || 1) * 0.2 : this.turn;
    this.root.scale.set(tf * RIG * sx, RIG * sy, 1);
    if (world.s.cutscene) this.spinT = 0;
    if (this.spinT > 0 && !this.death) {
      this.spinT -= dt;
      const u = 1 - Math.max(0, this.spinT) / 0.42;
      const e = 1 - (1 - u) * (1 - u);
      this.spin.rotation.z = -Math.PI * 2 * e;
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.025;
        fx.sparkle(x, y + 30, '#9ad8ff');
      }
    } else if (!this.death) this.spin.rotation.z = this.swimTilt;
    this.root.position.set(x, y + bob * RIG, 5);

    // ---------------------------------------------------------------- the Acorn Shield
    const hasShield = world.s.abilities.shield && !this.death;
    this.shield.visible = hasShield;
    if (hasShield) {
      this.shieldUp = damp(this.shieldUp, p.guard ? 1 : 0, 18, dt);
      this.blockT = Math.max(0, this.blockT - dt);
      const u = this.shieldUp;
      const jolt = this.blockT > 0 ? Math.sin((this.blockT / 0.18) * Math.PI) * 2.5 : 0;
      // slung on his back (behind the body) or held up before his chest (in front of everything)
      this.shield.position.set(-9 + u * 24 - jolt, 27 + u * 6, u > 0.5 ? 0.06 : -0.01);
      this.shield.rotation.z = (1 - u) * 0.35 + this.blockT * 1.2;
      const k = 0.72 + u * 0.38;
      this.shield.scale.set(k * (1 - u * 0.25), k, 1);
    }

    // ---------------------------------------------------------------- the Thorn Sword
    const hasSword = world.s.abilities.sword && !this.death;
    this.sword.visible = hasSword;
    const swing = hasSword ? world.s.swingT : 0;
    if (swing > 0) {
      // from over his shoulder, round in front and down
      const u = 1 - swing / SWORD.time;
      const e = u < 0.5 ? 1 - Math.pow(1 - u * 2, 3) : 1;
      this.sword.position.set(8, 34 - e * 6, 0.07);
      this.sword.rotation.z = 1.3 - e * 3.3;
      this.swoosh.visible = u < 0.6;
      this.swoosh.position.set(34, 28, 0.08);
      this.swoosh.rotation.z = 0.2 - e * 0.6;
      this.swoosh.opacity = Math.max(0, 1 - u * 1.3);
    } else {
      // slung across his back, pointing down behind him
      this.sword.position.set(-6, 40, -0.02);
      this.sword.rotation.z = 2.55;
      this.swoosh.visible = false;
    }

    // ---------------------------------------------------------------- the melodica, being played
    this.melodica.visible = this.playing && !this.death;
    if (this.melodica.visible) {
      // held in both hands before his chest, bobbing gently with the breath
      this.melodica.position.set(14, 30 + Math.sin(time * 3) * 0.8, 0.075);
      this.melodica.rotation.z = -0.12 + Math.sin(time * 1.5) * 0.03;
    }

    // ---------------------------------------------------------------- a carried ember
    const ember = this.death ? 0 : world.s.ember;
    this.torch.visible = ember > 0;
    if (ember > 0) {
      // held up in his front hand; in its last seconds it gutters
      const low = ember < 3 ? 0.55 + 0.45 * Math.abs(Math.sin(time * 9)) : 1;
      this.torch.position.set(13, 30, 0.065);
      this.torch.rotation.z = -0.25 + Math.sin(time * 5) * 0.05;
      const k = Math.sin(time * 19) * 0.5 + Math.sin(time * 31) * 0.5;
      this.torchFlame.scale.set((0.9 + 0.1 * k) * low, (1 + 0.16 * Math.sin(time * 23)) * low, 1);
      this.torchGlow.opacity = 0.55 * low;
      if (Math.random() < dt * 14) fx.sparkle(p.x + p.w / 2 + p.facing * 14 + (Math.random() - 0.5) * 8, p.y + 32 + 30, Math.random() < 0.5 ? '#ffb040' : '#ff7a2a');
    }

    // ---------------------------------------------------------------- invulnerability blink
    const blink = p.invuln > 0 && p.mode === 'play' && !world.s.cutscene && Math.floor(time * 16) % 2 === 0;
    const op = blink ? 0.25 : 1;
    setOpacity(this.parts, op);
    this.cape.material.opacity = op;
    // a red flash right after a hit
    this.hurtT = Math.max(0, this.hurtT - dt);
    if (!this.death) {
      const r = this.hurtT > 0 ? 0.55 + 0.45 * (1 - this.hurtT / 0.35) : 1;
      tint(this.torso, 1, r, r);
      tint(this.head, 1, r, r);
    }

    // ---------------------------------------------------------------- Protection Bubble
    const bub = world.s.bubble && !this.death && p.mode !== 'fall';
    this.bubble.visible = bub;
    if (bub) {
      this.bubbleT += dt;
      const grow = Math.min(1, this.bubbleT / 0.25);
      const wob = Math.sin(time * 4.2) * 0.03;
      this.bubble.position.set(x, y + 30 + bob * RIG, 5.5);
      this.bubble.scale.set(grow * (1 + wob), grow * (1 - wob), 1);
      this.bubble.rotation.z = Math.sin(time * 0.9) * 0.2;
      this.bubble.opacity = 0.85 + 0.15 * Math.sin(time * 3);
    }
    this.root.visible = !(this.death && this.death.y < -600);

    // ---------------------------------------------------------------- cape physics
    this.root.updateMatrixWorld(true);
    const anc = this.anchor.getWorldPosition(new THREE.Vector3());
    // teleports (respawn, seeking, first frame) would stretch the cloth: start it fresh instead
    if (this.capePts.length === 0 || Math.hypot(this.capePts[0].x - anc.x, this.capePts[0].y - anc.y) > 60) this.resetCape(anc.x, anc.y, p.facing);
    this.simCape(anc.x, anc.y, p, dt, time);
    this.updateCapeMesh();

    // ---------------------------------------------------------------- landing / leaving ground
    if (!this.death && p.grounded !== this.wasGrounded) this.wasGrounded = p.grounded;

    // ---------------------------------------------------------------- shadow
    const surf = this.death ? null : surfaceBelow(world, x, y + 2, 600);
    if (surf) {
      const top = topAt(surf, x);
      const h = Math.max(0, y - top);
      const k = Math.max(0, 1 - h / 260);
      this.shadow.visible = k > 0.02;
      this.shadow.position.set(x, top + 1, 4);
      this.shadow.scale.set(0.5 + 0.5 * k, 0.5 + 0.5 * k, 1);
      this.shadow.opacity = 0.9 * k;
    } else this.shadow.visible = false;
  }

  private simCape(ax: number, ay: number, p: PlayerState, dt: number, time: number): void {
    const pts = this.capePts;
    const seg = (31 * RIG) / (CAPE_N - 1);
    const h = Math.min(dt, 1 / 30);
    const facing = p.facing;
    const moving = Math.min(1, Math.abs(p.vx) / 250);
    for (let i = 1; i < pts.length; i++) {
      const q = pts[i];
      const vx = (q.x - q.px) * 0.94;
      const vy = (q.y - q.py) * 0.94;
      q.px = q.x;
      q.py = q.y;
      // gravity, a gentle breeze pushing the cape behind the hero, and flutter
      const flutter = Math.sin(time * (6 + moving * 8) + i * 1.3) * (60 + moving * 500) * (i / CAPE_N);
      q.x += vx - facing * (110 + moving * 260) * h * h;
      q.y += vy - 900 * h * h + flutter * h * h;
    }
    const floor = p.grounded ? p.y + 3 : -Infinity;
    pts[0].x = pts[0].px = ax;
    pts[0].y = pts[0].py = ay;
    for (let it = 0; it < 4; it++) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - seg) / d;
        if (i === 1) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
        }
      }
      // never let a segment stretch more than a little (fast moves, big frame gaps)
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > seg * 1.2) {
          b.x = a.x + (dx / d) * seg * 1.2;
          b.y = a.y + (dy / d) * seg * 1.2;
        }
      }
      // keep the cloth behind the body and above the floor
      for (let i = 1; i < pts.length; i++) {
        const q = pts[i];
        const ahead = (q.x - ax) * facing;
        if (ahead > 2) q.x = ax + facing * 2;
        if (q.y < floor) q.y = floor;
      }
    }
  }

  private updateCapeMesh(): void {
    const pts = this.capePts;
    const pos = this.cape.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b.x - a.x;
      let ty = b.y - a.y;
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const w = (20 + (i / (CAPE_N - 1)) * 12) * 0.5;
      const nx = -ty * w;
      const ny = tx * w;
      arr.set([pts[i].x - nx, pts[i].y - ny, 0, pts[i].x + nx, pts[i].y + ny, 0], i * 6);
    }
    pos.needsUpdate = true;
  }
}

// ============================================================================ enemies

type FacePainter = (f: F.FruitFace) => HTMLCanvasElement;

/** feet / hands: whether the enemy gets little shoes and mitts (not the floating or pogo ones). */
const ENEMY_ART: Record<EnemyState['kind'], { paint: FacePainter; w: number; h: number; lift: number; shoe: [string, string]; mitt: [string, string]; feet?: false; hands?: false }> = {
  strawberry: { paint: F.paintStrawberry, w: 50, h: 48, lift: 6, shoe: ['#7a4a26', '#3a2010'], mitt: ['#8a5a34', '#4a2a14'] },
  zoomer: { paint: F.paintZoomer, w: 50, h: 48, lift: 6, shoe: ['#3a2a2a', '#140a0a'], mitt: ['#5a3a30', '#2a1410'] },
  cherry: { paint: F.paintCherry, w: 58, h: 56, lift: 3, shoe: ['#5a1a2a', '#2a0812'], mitt: ['#c8102e', '#7a0818'] },
  banana: { paint: F.paintBanana, w: 40, h: 60, lift: 6, shoe: ['#6a4a1e', '#3a2a0e'], mitt: ['#ffd21f', '#c98a0b'] },
  grape: { paint: F.paintGrape, w: 54, h: 58, lift: 4, shoe: ['#4a2a6a', '#22103a'], mitt: ['#9a5ae0', '#5a2a8a'] },
  lolli: { paint: C.paintLolli, w: 46, h: 68, lift: 0, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  floss: { paint: C.paintFloss, w: 64, h: 52, lift: -4, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  crab: { paint: S.paintCrab, w: 60, h: 40, lift: 0, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  puffer: { paint: S.paintPuffer, w: 64, h: 60, lift: -8, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  urchin: { paint: S.paintUrchin, w: 60, h: 52, lift: -2, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  mallo: { paint: C.paintMallo, w: 52, h: 52, lift: 0, shoe: ['#fff', '#ccc'], mitt: ['#ffffff', '#e0c8d8'], feet: false },
  angler: { paint: (f) => D.paintAngler(f), w: 76, h: 64, lift: -10, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  jelly: { paint: D.paintJelly, w: 56, h: 70, lift: -16, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  pod: { paint: F.paintPod, w: 60, h: 44, lift: 2, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
  shrimp: { paint: (f) => D.paintShrimp(f), w: 60, h: 44, lift: 0, shoe: ['#fff', '#ccc'], mitt: ['#fff', '#ccc'], feet: false, hands: false },
};

/** Where an enemy's own light sits on its sprite (from its base centre), for kinds that glow. */
export const ENEMY_LIGHT: Partial<Record<EnemyState['kind'], { x: number; y: number; r: number; color: string }>> = {
  angler: { x: 26, y: 44, r: 150, color: '#7af8ff' },
  zoomer: { x: 0, y: 22, r: 110, color: '#ff8a3a' },
  jelly: { x: 0, y: 34, r: 130, color: '#b0a0ff' },
};

// noodle limbs for the walking strawberries: a capsule stretched from a joint to a mitt or shoe
const limbGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
function paintLimb(color: string, ink: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 12;
  c.height = 32;
  const x = c.getContext('2d')!;
  x.fillStyle = ink;
  x.beginPath();
  x.roundRect(1, 0, 10, 32, 5);
  x.fill();
  x.fillStyle = color;
  x.beginPath();
  x.roundRect(3, 1, 6, 30, 3);
  x.fill();
  return c;
}
interface Noodle {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  set(x0: number, y0: number, x1: number, y1: number): void;
}
function makeNoodle(tex: THREE.Texture, width: number, z: number): Noodle {
  const mesh = new THREE.Mesh(limbGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  mesh.position.z = z;
  return {
    mesh,
    set(x0, y0, x1, y1) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      mesh.position.x = x0;
      mesh.position.y = y0;
      mesh.rotation.z = Math.atan2(-dx, dy);
      mesh.scale.set(width, Math.max(0.5, Math.hypot(dx, dy)), 1);
    },
  };
}

class EnemyView {
  readonly root = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private body: Sprite2D;
  private faces = new Map<F.FruitFace, THREE.Texture>();
  private puffed?: Map<F.FruitFace, THREE.Texture>;
  private shoes: Sprite2D[] = [];
  private mitts: Sprite2D[] = [];
  private arms: Noodle[] = [];
  private legs: Noodle[] = [];
  private crown?: Sprite2D;
  private halo?: Sprite2D;
  private core?: Sprite2D;
  readonly shadow: Sprite2D;
  private phase = Math.random() * 6;
  private sx = new Spring();
  private sy = new Spring();
  private blinkT = 1 + Math.random() * 3;
  private deadT = 0;
  private wasGrounded = true;

  constructor(
    public e: EnemyState,
    cache: TextureCache,
  ) {
    const art = ENEMY_ART[e.kind];
    for (const f of ['angry', 'blink', 'squash', 'shout', 'hurt', ...(e.friendly ? (['happy'] as const) : [])] as const) {
      this.faces.set(f, cache.get(`${e.kind}-${f}`, () => art.paint(f)));
    }
    if (e.kind === 'puffer') {
      this.puffed = new Map();
      for (const f of ['angry', 'blink'] as const) this.puffed.set(f, cache.get(`puffer-puffed-${f}`, () => S.paintPuffer(f, true)));
    }
    // an anglerfish gapes as it lunges; a sniper shrimp cocks its claw to aim
    if (e.kind === 'angler' || e.kind === 'shrimp') {
      this.puffed = new Map();
      for (const f of ['angry', 'blink'] as const)
        this.puffed.set(f, cache.get(`${e.kind}-alt-${f}`, () => (e.kind === 'angler' ? D.paintAngler(f, true) : D.paintShrimp(f, true))));
    }
    const shoeTex = cache.get(`${e.kind}-shoe`, () => F.paintShoe(art.shoe[0], art.shoe[1]));
    for (const sx of art.feet === false ? [] : [-9, 9]) {
      const s = new Sprite2D(shoeTex, 13, 9, { pivot: [0.4, 0] });
      s.position.set(sx, 0, sx < 0 ? -0.01 : 0.03);
      this.shoes.push(s);
      this.root.add(s);
    }
    this.body = new Sprite2D(this.faces.get('angry')!, art.w, art.h, { pivot: [0.5, 0] });
    this.body.position.y = 0;
    this.bodyPivot.position.y = art.lift;
    this.bodyPivot.add(this.body);
    this.root.add(this.bodyPivot);
    if (e.kind === 'strawberry' || e.kind === 'zoomer') {
      // red noodle arms and legs, as on the concept sheet
      const limbTex = e.kind === 'zoomer' ? cache.get('zoom-limb', () => paintLimb('#d8401c', '#5a120a')) : cache.get('straw-limb', () => paintLimb('#c42a2c', '#5a0a1a'));
      for (let i = 0; i < 2; i++) {
        const leg = makeNoodle(limbTex, 3.4, i === 0 ? -0.015 : 0.025);
        this.legs.push(leg);
        this.root.add(leg.mesh);
        const arm = makeNoodle(limbTex, 3, i === 0 ? -0.025 : 0.015);
        this.arms.push(arm);
        this.bodyPivot.add(arm.mesh);
      }
      this.crown =
        e.kind === 'zoomer'
          ? new Sprite2D(cache.get('flamecrown', () => F.paintFlameCrown()), 28, 17, { pivot: [0.5, 5 / 17] })
          : new Sprite2D(cache.get('leafcrown', () => F.paintLeafCrown()), 36, 16, { pivot: [0.5, 10 / 16] });
      this.crown.position.set(0, art.h - 6, 0.01);
      this.bodyPivot.add(this.crown);
    }
    if (e.kind !== 'cherry' && art.hands !== false) {
      const mittTex = cache.get(`${e.kind}-mitt`, () => F.paintMitt(art.mitt[0], art.mitt[1]));
      for (const mx of [-art.w * 0.44, art.w * 0.44]) {
        const m = new Sprite2D(mittTex, 10, 10);
        m.position.set(mx, art.h * 0.36, mx < 0 ? -0.02 : 0.02);
        this.mitts.push(m);
        this.bodyPivot.add(m);
      }
    }
    this.shadow = new Sprite2D(cache.get('shadow', paintShadow), e.w * 1.3, 10);
    const light = ENEMY_LIGHT[e.kind];
    if (light) {
      // its own living light: a soft halo, with a bright core for the angler's lure
      this.halo = new Sprite2D(cache.get('glow', paintGlow), light.r * 0.9, light.r * 0.9, { additive: true, color: new THREE.Color(light.color).multiplyScalar(0.9) });
      this.halo.position.set(light.x, light.y, 0.05);
      this.bodyPivot.add(this.halo);
      if (e.kind === 'angler') {
        this.core = new Sprite2D(cache.get('glow', paintGlow), 26, 26, { additive: true, color: new THREE.Color('#ffffff').multiplyScalar(1.4) });
        this.core.position.set(light.x, light.y, 0.06);
        this.bodyPivot.add(this.core);
      }
    }
    this.root.position.z = 3.5;
  }

  onEvent(ev: SimEvent): void {
    if (ev.t === 'enemyHop') {
      this.sx.x = 0.8;
      this.sy.x = 1.25;
    }
    if (ev.t === 'throw') {
      this.sx.x = 1.2;
      this.sy.x = 0.82;
    }
  }

  update(world: World, ip: Interp, dt: number, time: number, fx?: Fx): void {
    const e = this.e;
    const [ix, iy] = ip.get('e' + e.id, e.x, e.y);
    const x = ix + e.w / 2;
    const y = iy;
    const art = ENEMY_ART[e.kind];
    this.root.position.set(x, y, 3.5);
    this.root.scale.x = e.dir;

    if (!e.alive) {
      this.deadT += dt;
      this.shadow.visible = false;
      if (e.mode === 'squashed') {
        const u = Math.min(1, this.deadT / 0.08);
        this.bodyPivot.scale.set(1 + 0.45 * u, 1 - 0.62 * u, 1);
        this.body.material.map = this.faces.get('squash')!;
        const fade = Math.max(0, 1 - (this.deadT - 0.35) / 0.25);
        setOpacity(this.root, fade);
        this.root.visible = fade > 0;
      } else {
        this.root.visible = false;
      }
      return;
    }
    this.root.visible = true;
    this.deadT = 0;
    setOpacity(this.root, 1);

    if (!e.awake) {
      this.body.material.map = this.faces.get('blink')!;
      this.bodyPivot.scale.set(1, 1 + Math.sin(time * 2) * 0.02, 1);
      this.placeShadow(world, x, y);
      return;
    }

    if (e.grounded && !this.wasGrounded) {
      this.sx.x = 1.22;
      this.sy.x = 0.8;
    }
    this.wasGrounded = e.grounded;

    const walking = e.grounded && Math.abs(e.vx) > 5;
    if (walking) this.phase += (Math.abs(e.vx) * dt) / 7;
    const s = Math.sin(this.phase);
    const bob = walking ? Math.abs(s) * 2.2 : 0;
    // shoes take turns stepping
    this.shoes[0]?.position.set(-9 + (walking ? s * 4 : 0), walking ? Math.max(0, s) * 3 : 0, -0.01);
    this.shoes[1]?.position.set(9 - (walking ? s * 4 : 0), walking ? Math.max(0, -s) * 3 : 0, 0.03);
    const hopping = !e.grounded;
    for (const sh of this.shoes) sh.visible = e.kind !== 'cherry' || hopping;
    this.mitts.forEach((m, i) => {
      const side = i === 0 ? -1 : 1;
      m.position.y = art.h * 0.36 + (walking ? Math.sin(this.phase + i * Math.PI) * 2 : Math.sin(time * 3 + i) * 1);
      m.position.x = side * art.w * 0.44;
      if (e.mode === 'windup' && side < 0) {
        m.position.set(-art.w * 0.3, art.h * 0.9, 0.02);
      }
      this.arms[i]?.set(side * art.w * 0.3, art.h * 0.42, m.position.x, m.position.y);
    });
    this.legs.forEach((l, i) => {
      const sh = this.shoes[i];
      if (!sh) return;
      l.set(i === 0 ? -6 : 6, this.bodyPivot.position.y + 6, sh.position.x + 1, sh.position.y + 5);
    });

    this.blinkT -= dt;
    if (this.blinkT < -0.12) this.blinkT = 1.5 + Math.random() * 3;
    let face: F.FruitFace = this.blinkT < 0 ? 'blink' : e.friendly ? 'happy' : 'angry';
    if (e.mode === 'windup') face = 'shout';
    this.body.material.map = this.faces.get(face)!;

    const sx = this.sx.update(dt, 420, 16);
    const sy = this.sy.update(dt, 420, 16);
    this.bodyPivot.scale.set(sx, sy, 1);
    this.bodyPivot.position.y = art.lift + bob;
    this.bodyPivot.rotation.z = walking ? s * 0.07 : e.mode === 'windup' ? 0.25 : hopping ? -0.15 : 0;
    if (e.kind === 'floss') {
      // a cloud drifts and breathes; about to burst, it swells and trembles
      const swell = e.mode === 'windup' ? 1 + (1 - e.timer / 0.75) * 0.45 : 1;
      const shake = e.mode === 'windup' ? Math.sin(time * 70) * 0.06 : 0;
      this.bodyPivot.scale.set(sx * swell * (1 + Math.sin(time * 2.4) * 0.03), sy * swell * (1 - Math.sin(time * 2.4) * 0.03), 1);
      this.bodyPivot.rotation.z = shake + Math.sin(time * 1.3) * 0.05;
    } else if (e.kind === 'puffer') {
      // a puffer swims with a wiggle; before puffing up it trembles, then it is a round spiky ball
      const t = e.aux % PUFFER.period;
      const warn = t > PUFFER.period - PUFFER.puffTime - PUFFER.warn && t <= PUFFER.period - PUFFER.puffTime;
      const puffed = e.mode === 'windup';
      this.body.material.map = puffed ? this.puffed!.get(face === 'blink' ? 'blink' : 'angry')! : this.faces.get(warn ? 'shout' : face)!;
      const k = puffed ? 1.08 + Math.sin(time * 6) * 0.03 : warn ? 1 + Math.sin(time * 60) * 0.05 : 1;
      this.bodyPivot.scale.set(sx * k, sy * k, 1);
      this.bodyPivot.rotation.z = puffed ? Math.sin(time * 2) * 0.1 : Math.sin(time * 5) * 0.08;
    } else if (e.kind === 'zoomer') {
      // its flame crown always flickers; revving, it rocks back on spinning heels and the flames
      // flare (the tell); zooming, it leans hard into the run and trails embers
      const revving = e.mode === 'windup';
      const zooming = e.mode === 'zoom';
      if (revving) {
        this.phase += dt * 40;
        this.bodyPivot.rotation.z = 0.22 + Math.sin(time * 60) * 0.06;
        if (fx && Math.random() < dt * 30) fx.sparkle(x - e.dir * 14 + (Math.random() - 0.5) * 10, y + 4, Math.random() < 0.5 ? '#ffd04a' : '#ff7a2a');
      } else if (zooming) {
        this.bodyPivot.rotation.z = -0.32;
        if (fx && Math.random() < dt * 50) fx.sparkle(x - e.dir * 22, y + 8 + Math.random() * 34, Math.random() < 0.6 ? '#ff8a2a' : '#ffd04a');
        if (fx && Math.random() < dt * 12) fx.smoke(x - e.dir * 26, y + 12);
      }
      const flare = revving ? 1.45 + Math.sin(time * 50) * 0.15 : zooming ? 1.3 : 1;
      this.crown!.scale.set(flare * (1 + Math.sin(time * 23 + e.id) * 0.08), flare * (1 + Math.sin(time * 31 + e.id) * 0.14), 1);
      this.halo!.scale.setScalar(revving || zooming ? 1.5 : 1 + Math.sin(time * 9 + e.id) * 0.1);
    } else if (e.kind === 'angler') {
      // the lure sways while it lurks; it flares as a warning, the jaws gape through the lunge
      const lunging = e.mode === 'windup' || e.mode === 'roll';
      this.body.material.map = lunging ? this.puffed!.get('angry')! : this.faces.get(face === 'shout' ? 'angry' : face)!;
      const flare = e.mode === 'windup' ? 1.6 + Math.sin(time * 40) * 0.25 : e.mode === 'roll' ? 1.3 : 1 + Math.sin(time * 3 + e.id) * 0.12;
      this.halo!.scale.set(flare, flare, 1);
      this.core!.scale.set(flare, flare, 1);
      this.halo!.position.y = ENEMY_LIGHT.angler!.y + Math.sin(time * 2.2 + e.id) * 3;
      this.core!.position.y = this.halo!.position.y;
      this.bodyPivot.rotation.z = e.mode === 'roll' ? Math.atan2(e.vy, Math.abs(e.vx) + 1) * 0.6 : Math.sin(time * 1.6 + e.id) * 0.06;
      if (e.mode === 'walk' && e.timer > 0) this.bodyPivot.rotation.z += Math.sin(time * 9) * 0.04; // tired, panting
    } else if (e.kind === 'jelly') {
      // the bell squeezes on the push up and opens out again as it sinks
      const u = jellyPulse(e);
      const squeeze = u < 0.3 ? Math.sin((u / 0.3) * Math.PI) : 0;
      this.bodyPivot.scale.set(1 - squeeze * 0.18, 1 + squeeze * 0.16, 1);
      this.bodyPivot.rotation.z = Math.sin(time * 1.1 + e.id) * 0.06;
      const k = 0.85 + squeeze * 0.35 + Math.sin(time * 2 + e.id) * 0.05;
      this.halo!.scale.set(k, k, 1);
    } else if (e.kind === 'shrimp') {
      const aiming = e.mode === 'windup';
      this.body.material.map = aiming ? this.puffed!.get('angry')! : this.faces.get(face === 'shout' ? 'angry' : face)!;
      this.bodyPivot.rotation.z = aiming ? -0.05 + Math.sin(time * 50) * 0.03 : Math.sin(time * 2 + e.id) * 0.02;
    } else if (e.kind === 'urchin') {
      this.bodyPivot.rotation.z = 0;
      this.bodyPivot.scale.set(1 + Math.sin(time * 2 + e.id) * 0.03, 1 - Math.sin(time * 2 + e.id) * 0.03, 1);
    } else if (e.kind === 'lolli') {
      // the stick leans into each hop and the head wobbles on the spring
      this.bodyPivot.rotation.z = hopping ? -0.12 * Math.sign(e.vx || 0) * e.dir : Math.sin(time * 9) * 0.04;
    }
    if (e.friendly) {
      // a friend: always the happy face, a gentle sway, and a wave of the hands
      this.body.material.map = this.faces.get(face)!;
      if (!hopping) this.bodyPivot.rotation.z = Math.sin(time * 1.8 + e.id) * 0.07;
      this.mitts[1]?.position.set(art.w * 0.48, art.h * (0.72 + Math.sin(time * 7 + e.id) * 0.08), 0.02);
    }
    this.placeShadow(world, x, y);
  }

  private placeShadow(world: World, x: number, y: number): void {
    const surf = surfaceBelow(world, x, y + 2, 300);
    if (!surf) {
      this.shadow.visible = false;
      return;
    }
    const top = topAt(surf, x);
    const k = Math.max(0, 1 - (y - top) / 200);
    this.shadow.visible = true;
    this.shadow.position.set(x, top + 1, 3.2);
    this.shadow.opacity = 0.85 * k;
    this.shadow.scale.setScalar(0.6 + 0.4 * k);
  }
}

// ============================================================================ bosses

const BOSS_ART: Record<BossState['kind'], { paint: FacePainter; w: number; h: number; fist: [string, string] }> = {
  strawberry: { paint: F.paintStrawberryBoss, w: 140, h: 132, fist: ['#d42a2c', '#7d0716'] },
  cherry: { paint: F.paintCherryBoss, w: 150, h: 136, fist: ['#c8102e', '#5a0010'] },
  banana: { paint: F.paintBananaBoss, w: 120, h: 168, fist: ['#ffd21f', '#a87a0b'] },
  grape: { paint: F.paintGrapeBoss, w: 176, h: 178, fist: ['#6aa84a', '#2e5a2a'] },
  floof: { paint: C.paintFloofBoss, w: 168, h: 172, fist: ['#ffd0ec', '#a05a9a'] },
  sponge: { paint: S.paintSpongeBoss, w: 172, h: 180, fist: ['#ffe070', '#a87a18'] },
  shark: { paint: D.paintSharkBoss, w: 260, h: 120, fist: ['#3a4a72', '#1a2440'] },
};

class BossView {
  readonly root = new THREE.Group();
  private pivot = new THREE.Group();
  private body: Sprite2D;
  private flash: Sprite2D;
  private faces = new Map<F.FruitFace, THREE.Texture>();
  private fists: Sprite2D[] = [];
  private crown?: Sprite2D;
  /** Bannamageddon's peel, split open by the Thorn Sword */
  private flaps: Sprite2D[] = [];
  /** things of the fight that stand in the arena, not on the guardian: Sponge's drain valves */
  readonly extras = new THREE.Group();
  private valves: { wheel: Sprite2D; pipe: Sprite2D; spin: number }[] = [];
  private sparkleT = 0;
  private stars: Sprite2D;
  readonly shadow: Sprite2D;
  private sx = new Spring();
  private sy = new Spring();
  private phase = 0;
  private wasGrounded = true;
  private deadT = 0;
  private zzzT = 0;

  constructor(
    public b: BossState,
    cache: TextureCache,
  ) {
    const art = BOSS_ART[b.kind];
    for (const f of ['angry', 'blink', 'hurt', 'dizzy', 'shout', 'happy'] as const) {
      const paint = b.look === 'triplets' ? F.paintStrawberryTriplets : art.paint;
      this.faces.set(f, cache.get(`boss-${b.kind}-${b.look ?? ''}-${f}`, () => paint(f)));
    }
    this.body = new Sprite2D(this.faces.get('blink')!, art.w, art.h, { pivot: [0.5, 0] });
    this.flash = new Sprite2D(this.faces.get('angry')!, art.w, art.h, { pivot: [0.5, 0], additive: true, opacity: 0 });
    this.flash.position.z = 0.02;
    this.pivot.add(this.body, this.flash);
    // (the banana boss swings grey robot fists, as on the bosses sheet)
    const fistTex = b.kind === 'banana' ? cache.get('fist-robot', () => F.paintBigFist('#a8a8a4', '#55524e')) : cache.get(`fist-${b.kind}`, () => F.paintBigFist(art.fist[0], art.fist[1]));
    // (Sir Floofalot's and Grapezilla's arms are painted on them, as in their fight mockups: no loose fists)
    for (const side of b.kind === 'shark' || b.kind === 'floof' || b.kind === 'grape' || b.kind === 'sponge' ? [] : [-1, 1]) {
      // (the triplets have small hands, one each side of the row)
      const fs = b.look === 'triplets' ? 13 : 26;
      const f = new Sprite2D(fistTex, b.kind === 'banana' ? 30 : fs, b.kind === 'banana' ? 28 : fs);
      f.position.set(side * art.w * 0.46, art.h * 0.32, side < 0 ? -0.03 : 0.03);
      if (side < 0) f.scale.x = -1;
      this.fists.push(f);
      this.pivot.add(f);
    }
    if (b.kind === 'sponge') {
      for (let i = 0; i < 2; i++) {
        const pipe = new Sprite2D(cache.get('valve-pipe', paintValvePipe), 40, 70, { pivot: [0.5, 0] });
        const wheel = new Sprite2D(cache.get('valve', paintValve), 64, 64);
        this.extras.add(pipe, wheel);
        this.valves.push({ wheel, pipe, spin: 0 });
      }
    }
    if (b.kind === 'banana') {
      this.flaps = [-1, 1].map((side) => {
        const f = new Sprite2D(cache.get('peel-flap', paintPeelFlap), 30, 70, { pivot: [0.3, 0] });
        f.position.set(side * art.w * 0.2, art.h * 0.45, side < 0 ? -0.02 : 0.045);
        f.scale.x = side;
        f.visible = false;
        this.pivot.add(f);
        return f;
      });
    }
    if (b.kind === 'strawberry' || b.kind === 'cherry') {
      const leaves = b.kind === 'strawberry' && b.look !== 'triplets' ? new Sprite2D(cache.get('leafcrown-big', () => F.paintLeafCrown(false, true)), 100, 47, { pivot: [0.5, 22 / 34] }) : null;
      if (leaves) {
        // the sepals drape over the berry's shoulders, in front of the body
        leaves.position.set(0, art.h - 20, 0.02);
        this.pivot.add(leaves);
      }
      // (the cherry twins wear a crown; Jan goes bare-headed)
      if (b.kind === 'cherry') {
        // a small crown worn on the right twin's head, tilted, as on the bosses sheet
        this.crown = new Sprite2D(cache.get('crown', F.paintCrown), 32, 17, { pivot: [0.5, 0] });
        this.crown.position.set(art.w * 0.2, art.h * 0.56, 0.04);
        this.crown.rotation.z = -0.3;
        this.pivot.add(this.crown);
      }
    }
    this.stars = new Sprite2D(cache.get('stars', F.paintStars), 60, 20);
    this.stars.position.set(0, art.h + 10, 0.05);
    this.stars.visible = false;
    this.pivot.add(this.stars);
    this.root.add(this.pivot);
    this.shadow = new Sprite2D(cache.get('shadow', paintShadow), b.w * 1.3, 22);
    this.root.position.z = 3.8;
  }

  onEvent(ev: SimEvent): void {
    if ((ev.t === 'bossHit' || ev.t === 'bossDefeat') && ev.id === this.b.id) {
      this.sx.x = 1.35;
      this.sy.x = 0.65;
    }
    if (ev.t === 'bossJump' && ev.id === this.b.id) {
      this.sx.x = 0.78;
      this.sy.x = 1.25;
    }
    if (ev.t === 'bossLand' && ev.id === this.b.id) {
      this.sx.x = ev.heavy ? 1.3 : 1.15;
      this.sy.x = ev.heavy ? 0.72 : 0.86;
    }
    if (ev.t === 'bossAttack' && ev.id === this.b.id) {
      this.sx.x = 1.15;
      this.sy.x = 0.88;
    }
  }

  update(world: World, ip: Interp, dt: number, time: number, fx: Fx): void {
    const b = this.b;
    const art = BOSS_ART[b.kind];
    const [ix, iy] = ip.get('b' + b.id, b.x, b.y);
    const x = ix + b.w / 2;
    const y = iy;
    this.root.position.set(x, y, 3.8);
    this.root.scale.x = -b.dir; // art faces left by default

    if (this.valves.length) {
      // the drain valves on their pipes: spinning as one is turned, glinting when ready
      const gy = world.arenaGroundY;
      const ready = b.exposed <= 0 && b.cd <= 0 && b.mode !== 'sleep' && b.mode !== 'dead';
      spongeValves(b).forEach((vx, i) => {
        const v = this.valves[i];
        v.pipe.position.set(vx, gy, 3.6);
        v.wheel.position.set(vx, gy + 64, 3.65);
        if (b.exposed > 0) v.spin += dt * 9;
        v.wheel.rotation.z = -v.spin;
        v.wheel.scale.setScalar(ready ? 1 + 0.06 * Math.sin(time * 5 + i) : 1);
        v.wheel.material.color.setScalar(ready ? 1.15 : 0.8);
      });
    }
    if (b.mode === 'dead') {
      this.deadT += dt;
      this.root.visible = false;
      this.shadow.visible = false;
      return;
    }
    if (b.kind === 'floof' && b.aux === 1) {
      // gone into the floss fog: nothing to see but the sparkles where he will come down
      this.root.visible = false;
      // his shadow gathers where he will land, darker as the moment comes
      const k = 1 - Math.max(0, b.cd) / FLOOF.fog;
      this.shadow.visible = true;
      this.shadow.position.set(b.toX, world.arenaGroundY + 2, 3.3);
      this.shadow.opacity = 0.35 + 0.6 * k;
      this.shadow.scale.setScalar(0.45 + 0.6 * k);
      this.sparkleT -= dt;
      if (this.sparkleT <= 0) {
        this.sparkleT = 0.025;
        const gy = world.arenaGroundY;
        fx.sparkle(b.toX + (Math.random() - 0.5) * b.w, gy + Math.random() * 60, Math.random() < 0.5 ? '#ffd0f0' : '#fff6a0');
      }
      return;
    }
    this.root.visible = true;

    let face: F.FruitFace = 'angry';
    let rot = 0;
    let bob = 0;
    this.stars.visible = false;
    const sx = this.sx.update(dt, 300, 14);
    const sy = this.sy.update(dt, 300, 14);
    if (b.grounded && !this.wasGrounded) {
      this.sx.x = 1.2;
      this.sy.x = 0.82;
    }
    this.wasGrounded = b.grounded;

    switch (b.mode) {
      case 'sleep':
        face = 'blink';
        bob = Math.sin(time * 1.6) * 2;
        this.zzzT -= dt;
        if (this.zzzT <= 0) {
          this.zzzT = 1.1;
          fx.zzz(x - b.dir * 30, y + art.h - 10);
        }
        break;
      case 'intro':
        face = 'shout';
        rot = Math.sin(time * 40) * 0.03;
        break;
      case 'walk': {
        this.phase += (Math.abs(b.vx) * dt) / 14;
        bob = Math.abs(Math.sin(this.phase)) * 4;
        rot = Math.sin(this.phase) * 0.05;
        if (b.invuln > 0) face = 'hurt';
        break;
      }
      case 'jump':
        face = 'shout';
        rot = b.vy > 0 ? 0.08 : -0.06;
        break;
      case 'windup':
        face = 'shout';
        rot = Math.sin(time * 50) * 0.04;
        break;
      case 'stun':
        face = 'dizzy';
        this.stars.visible = true;
        this.stars.rotation.z = 0;
        this.stars.position.x = Math.sin(time * 6) * 10;
        this.stars.scale.set(Math.cos(time * 6) > 0 ? 1 : -1, 1, 1);
        rot = Math.sin(time * 5) * 0.08;
        break;
      case 'dying':
        face = 'dizzy';
        rot = Math.sin(time * 30) * 0.12;
        this.stars.visible = true;
        if (Math.random() < dt * 14) fx.bossSpark(x + (Math.random() - 0.5) * b.w, y + Math.random() * b.h);
        break;
    }
    if (b.kind === 'shark') {
      // a shark swims: the body undulates; dazed after a crash it rolls over with stars
      if (b.mode === 'walk' && b.aux === 1) {
        face = 'dizzy';
        this.stars.visible = true;
        this.stars.position.x = Math.sin(time * 6) * 20;
        rot = Math.sin(time * 3) * 0.12;
        bob = 0;
      } else if (b.mode === 'walk') {
        rot = Math.sin(time * 2.4) * 0.04 + Math.max(-0.2, Math.min(0.2, b.vy / 600));
        bob = 0;
      } else if (b.mode === 'jump') {
        rot = 0;
        if (Math.random() < dt * 30) fx.bubbles(x + b.dir * -b.w * 0.45, y + b.h / 2 + (Math.random() - 0.5) * 40, 1);
      } else if (b.mode === 'windup') {
        rot = Math.sin(time * 40) * 0.03;
      }
    }
    if (b.kind === 'grape' && b.mode === 'walk' && (b.aux === 1 || b.aux === 2)) {
      // up the temple wall: hugging it, leaning out to spit
      face = 'shout';
      rot = (b.x + b.w / 2 < (b.minX + b.maxX) / 2 ? -1 : 1) * (0.25 + Math.sin(time * 4) * 0.04) * -b.dir;
      bob = 0;
    }
    // its guard knocked away (the crown off, the peel split): dizzy, and glowing for the moment to strike
    if (b.exposed > 0 && b.mode !== 'dying') face = 'dizzy';
    if (b.hitFlash > 0) face = 'hurt';
    if (this.crown) this.crown.visible = b.exposed <= 0;
    this.flaps.forEach((f, i) => {
      f.visible = b.exposed > 0 && b.mode !== 'dying';
      // flopped open, flapping as he staggers about
      f.rotation.z = (i ? -1 : 1) * (0.9 + Math.sin(time * 7 + i) * 0.12);
    });
    this.body.material.map = this.faces.get(face)!;
    this.flash.material.map = this.body.material.map;
    const glow = b.exposed > 0 && b.mode !== 'dying' ? 0.18 + 0.12 * Math.sin(time * 10) : 0;
    this.flash.opacity = b.hitFlash > 0 ? Math.min(1, b.hitFlash * 4) * 0.45 : glow;
    // HP-based anger tint: the boss reddens as it gets hurt
    const hurt = 1 - b.hp / b.maxHp;
    this.body.material.color.setRGB(1, 1 - hurt * 0.18, 1 - hurt * 0.22);

    const dyingScale = b.mode === 'dying' ? Math.max(0.2, b.timer / 1.2) : 1;
    // Sponge swells with the sea he soaks up, and is wrung thin by a valve
    const soak = b.kind === 'sponge' ? (b.exposed > 0 ? 0.84 : 1.06 + 0.02 * Math.sin(time * 2)) : 1;
    this.pivot.scale.set(sx * soak * (0.9 + 0.1 * dyingScale), sy * (b.kind === 'sponge' && b.exposed > 0 ? 0.92 : soak) * (0.9 + 0.1 * dyingScale), 1);
    this.pivot.rotation.z = rot;
    this.pivot.position.y = bob;
    // fists pump while walking, rise during windups
    this.fists.forEach((f, i) => {
      const side = i === 0 ? -1 : 1;
      const pump = b.mode === 'walk' ? Math.sin(this.phase + i * Math.PI) * 6 : 0;
      const up = b.mode === 'windup' || b.mode === 'intro' ? 30 + Math.sin(time * 30) * 3 : 0;
      f.position.set(side * art.w * 0.46, art.h * 0.32 + pump + up, side < 0 ? -0.03 : 0.03);
    });

    const surf = surfaceBelow(world, x, y + 2, 600);
    if (surf) {
      const top = topAt(surf, x);
      const k = Math.max(0, 1 - (y - top) / 400);
      this.shadow.visible = true;
      this.shadow.position.set(x, top + 2, 3.3);
      this.shadow.opacity = 0.9 * k;
      this.shadow.scale.setScalar(0.5 + 0.5 * k);
    } else this.shadow.visible = false;
  }
}

// ============================================================================ projectiles

function paintShockwave(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(128, 160);
  ctx.translate(64, 160);
  ctx.scale(1, 1.25);
  const g = radial(ctx, 0, 0, 10, 110, [
    [0, 'rgba(255,255,255,0)'],
    [0.55, 'rgba(255,190,90,0)'],
    [0.75, 'rgba(255,220,140,0.9)'],
    [0.85, 'rgba(255,255,230,1)'],
    [1, 'rgba(255,160,60,0)'],
  ]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 110, Math.PI, 0);
  ctx.fill();
  return canvas;
}

function paintReticle(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(128, 64);
  ctx.translate(64, 32);
  ctx.scale(1, 0.42);
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(255,60,40,0.95)';
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,60,40,0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

class ProjectileView {
  readonly root = new THREE.Group();
  private s: Sprite2D;
  private alt?: Sprite2D;
  private marker?: Sprite2D;
  private glow?: Sprite2D;
  private trailT = 0;

  constructor(
    public p: ProjectileState,
    cache: TextureCache,
    markerLayer: THREE.Group,
  ) {
    switch (p.kind) {
      case 'peel':
        this.s = new Sprite2D(cache.get('peel', paintPeel), 36, 15);
        break;
      case 'missile':
        this.s = new Sprite2D(cache.get('missile', paintMissile), 36, 24);
        this.marker = new Sprite2D(cache.get('reticle', paintReticle), 70, 35);
        break;
      case 'bomb':
        this.s = new Sprite2D(cache.get('bomb', () => paintBomb(false)), 32, 36);
        this.alt = new Sprite2D(cache.get('bomb-lit', () => paintBomb(true)), 32, 36);
        this.root.add(this.alt);
        this.marker = new Sprite2D(cache.get('reticle', paintReticle), 80, 40);
        this.glow = new Sprite2D(cache.get('glow', paintGlow), 70, 70, { additive: true, color: new THREE.Color('#ff7040').multiplyScalar(1.5), opacity: 0 });
        this.root.add(this.glow);
        break;
      case 'shockwave':
        this.s = new Sprite2D(cache.get('shockwave', paintShockwave), 46, 58, { additive: true, color: new THREE.Color(1.6, 1.3, 1) });
        break;
      case 'grapeshot':
        this.s = new Sprite2D(cache.get('grapeshot', F.paintGrapeShot), 30, 30);
        break;
      case 'sticky':
        this.s = new Sprite2D(cache.get('sticky', C.paintStickyOrb), 30, 30);
        this.alt = new Sprite2D(cache.get('sticky-splat', C.paintStickySplat), 76, 18);
        this.alt.visible = false;
        this.root.add(this.alt);
        break;
      case 'jet':
        this.s = new Sprite2D(cache.get('jet', S.paintJet), 72, 32);
        this.s.scale.x = Math.sign(p.vx || 1);
        break;
      case 'bubble':
        this.s = new Sprite2D(cache.get('sea-bubble', S.paintSeaBubble), 44, 44);
        break;
      case 'seed':
        this.s = new Sprite2D(cache.get('pea', F.paintPea), 20, 20);
        break;
      case 'snap':
        this.s = new Sprite2D(cache.get('snap-shot', D.paintSnapShot), 26, 26);
        this.glow = new Sprite2D(cache.get('glow', paintGlow), 80, 80, { additive: true, color: new THREE.Color('#7af8ff') });
        this.root.add(this.glow);
        break;
      case 'barrel':
      default:
        this.s = new Sprite2D(cache.get('barrel', paintBarrel), 36, 36);
        break;
    }
    this.root.add(this.s);
    if (this.marker) {
      this.marker.position.z = 1.2;
      markerLayer.add(this.marker);
    }
    this.root.position.z = 4.5;
  }

  update(world: World, ip: Interp, dt: number, time: number, fx: Fx): void {
    const p = this.p;
    const [ix, iy] = ip.get('r' + p.id, p.x, p.y);
    const cx = ix + p.w / 2;
    const cy = iy + p.h / 2;
    this.root.position.set(cx, cy, 4.5);
    switch (p.kind) {
      case 'peel':
        if (p.landed) {
          this.s.rotation.z = 0;
          this.s.position.y = -p.h / 2 + 6;
        } else this.s.rotation.z += dt * 12 * Math.sign(p.vx || 1);
        break;
      case 'missile': {
        this.s.rotation.z -= dt * 16 * Math.sign(p.vx || 1);
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.03;
          fx.smoke(cx, cy);
        }
        break;
      }
      case 'bomb': {
        const k = Math.min(1, p.timer / 1.2);
        const lit = Math.sin(time * (8 + 30 * k)) > 0;
        this.s.visible = !lit;
        this.alt!.visible = lit;
        this.glow!.opacity = lit ? 0.4 + 0.6 * k : 0.15;
        if (!p.landed) this.root.rotation.z += dt * 5;
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.05;
          fx.fuse(cx + 6, cy + 16);
        }
        break;
      }
      case 'shockwave': {
        this.s.scale.set(Math.sign(p.vx) * (1 + Math.sin(time * 30) * 0.06), 1 + Math.sin(time * 24) * 0.08, 1);
        this.root.position.y = iy + 26;
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.03;
          fx.dust(cx, iy, -Math.sign(p.vx) * 40, 1);
        }
        break;
      }
      case 'jet':
        this.s.scale.set(Math.sign(p.vx || 1) * (1 + Math.sin(time * 40) * 0.05), 1 + Math.sin(time * 33) * 0.1, 1);
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.05;
          fx.bubbles(cx - Math.sign(p.vx) * 30, cy, 1);
        }
        break;
      case 'bubble':
        this.s.scale.set(1 + Math.sin(time * 7 + p.id) * 0.06, 1 - Math.sin(time * 7 + p.id) * 0.06, 1);
        break;
      case 'snap':
        this.s.rotation.z += dt * 12;
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.04;
          fx.bubbles(cx - Math.sign(p.vx) * 10, cy, 1);
        }
        break;
      case 'barrel':
      case 'grapeshot':
        this.s.rotation.z -= (p.vx * dt) / (p.kind === 'grapeshot' ? 15 : 18);
        break;
      case 'sticky': {
        this.s.visible = !p.landed;
        this.alt!.visible = p.landed;
        if (p.landed) {
          // the splat sits on the ground and fades in its last second
          this.alt!.position.y = -p.h / 2 + 7;
          this.alt!.opacity = Math.min(1, p.life);
        } else this.s.rotation.z += dt * 6;
        break;
      }
    }
    if (this.marker) {
      const showMarker = !p.landed && p.vy !== 0;
      const surf = surfaceBelow(world, p.targetX, cy, 900);
      this.marker.visible = showMarker && !!surf;
      if (surf) {
        const pulse = 1 + Math.sin(time * 18) * 0.1;
        this.marker.position.set(p.targetX, topAt(surf, p.targetX) + 2, 1.2);
        this.marker.scale.setScalar(pulse);
      }
    }
  }

  dispose(): void {
    this.marker?.removeFromParent();
    this.root.removeFromParent();
  }
}

// ============================================================================ actor layer

/** An old boss, at peace in the Memory Rift: smiling, breathing, now and then a happy bounce. */
class CameoView {
  readonly root = new THREE.Group();
  private pivot = new THREE.Group();
  private body: Sprite2D;
  private happy: THREE.Texture;
  private blink: THREE.Texture;
  readonly shadow: Sprite2D;
  private blinkT = 1 + Math.random() * 3;
  private phase = Math.random() * 6;

  constructor(
    private c: { kind: BossState['kind']; x: number; y: number; dir: 1 | -1 },
    cache: TextureCache,
  ) {
    const art = BOSS_ART[c.kind];
    this.happy = cache.get(`boss-${c.kind}-happy`, () => art.paint('happy'));
    this.blink = cache.get(`boss-${c.kind}-blink`, () => art.paint('blink'));
    // cameos stand a little smaller than in their fights: a memory, not a threat
    const k = 0.8;
    this.body = new Sprite2D(this.happy, art.w * k, art.h * k, { pivot: [0.5, 0] });
    this.pivot.add(this.body);
    this.root.add(this.pivot);
    this.root.position.set(c.x, c.y, 3.3);
    this.root.scale.x = c.dir;
    this.shadow = new Sprite2D(cache.get('shadow', paintShadow), art.w * k * 1.1, 14);
    this.shadow.position.set(c.x, c.y + 1, 3.2);
    this.shadow.opacity = 0.7;
  }

  update(dt: number, time: number, heroX: number): void {
    this.blinkT -= dt;
    if (this.blinkT < -0.14) this.blinkT = 2 + Math.random() * 3;
    this.body.material.map = this.blinkT < 0 ? this.blink : this.happy;
    const breathe = Math.sin(time * 1.7 + this.phase) * 0.025;
    // a little bounce of joy when Vooo is near
    const near = Math.abs(heroX - this.c.x) < 500;
    const hop = near ? Math.max(0, Math.sin(time * 4 + this.phase)) * 14 : 0;
    this.pivot.position.y = hop;
    this.pivot.scale.set(1 - breathe, 1 + breathe, 1);
    this.pivot.rotation.z = Math.sin(time * 0.9 + this.phase) * 0.04;
    this.root.scale.x = heroX < this.c.x ? -1 : 1;
  }
}

/**
 * Pip, the firefly seed spirit Grandmother Bramble sends with Vooo: he flies at Vooo's shoulder,
 * and when an uncollected Star Seed is near he glows brighter and drifts toward it, pointing the way.
 */
class PipView {
  readonly root = new THREE.Group();
  readonly halo: Sprite2D;
  private body: Sprite2D;
  private x = NaN;
  private y = 0;
  /** how strongly a secret is calling (0 to 1), eased */
  private call = 0;

  /** where Pip is and how brightly a secret is calling him (for tests) */
  get state(): { x: number; y: number; call: number } {
    return { x: this.x, y: this.y, call: this.call };
  }

  constructor(cache: TextureCache) {
    this.body = new Sprite2D(cache.get('pip', paintPipSprite), 54, 54);
    this.root.add(this.body);
    this.halo = new Sprite2D(cache.get('glow', paintGlow), 120, 120, { additive: true, color: new THREE.Color('#ffd86a') });
  }

  update(world: World, dt: number, time: number): void {
    const p = world.s.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h;
    // the nearest Star Seed still waiting
    let near: { x: number; y: number } | null = null;
    let best = 700;
    world.level.starSeeds.forEach((sd, i) => {
      if (world.s.starSeedsTaken[i]) return;
      const d = Math.hypot(sd.x - px, sd.y - py);
      if (d < best) (best = d), (near = sd);
    });
    const want = near ? 1 - best / 700 : 0;
    this.call += (want - this.call) * (1 - Math.exp(-dt * 3));
    // home: just behind Vooo's shoulder, bobbing; called by a secret, he leans toward it
    let tx = px - p.facing * 46;
    let ty = py + 34 + Math.sin(time * 2.6) * 8;
    if (near) {
      const n = near as { x: number; y: number };
      const lean = Math.min(1, this.call * 1.4) * 0.3;
      tx += Math.max(-170, Math.min(170, (n.x - tx) * lean));
      ty += Math.max(-140, Math.min(140, (n.y - ty) * lean));
    }
    if (Number.isNaN(this.x)) (this.x = tx), (this.y = ty);
    const k = 1 - Math.exp(-dt * 4.5);
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    this.root.position.set(this.x, this.y, 3.7);
    this.root.rotation.z = Math.sin(time * 3.1) * 0.12 - (tx - this.x) * 0.002;
    // wings flutter: a quick squash
    const flap = 1 + Math.sin(time * 22) * 0.05;
    this.body.scale.set(flap, 2 - flap, 1);
    const pulse = 0.5 + 0.5 * Math.sin(time * (3 + this.call * 6));
    this.halo.position.set(this.x, this.y, 3.65);
    this.halo.opacity = 0.35 + this.call * 0.45 + pulse * (0.12 + this.call * 0.25);
    const hs = 1 + this.call * 0.8;
    this.halo.scale.set(hs, hs, 1);
  }
}

export class ActorsView {
  readonly group = new THREE.Group();
  readonly hero: HeroView;
  readonly pip: PipView;
  private hens: HenView[] = [];
  private enemies = new Map<number, EnemyView>();
  private bosses = new Map<number, BossView>();
  private cameos: CameoView[] = [];
  private projectiles = new Map<number, ProjectileView>();
  private markers = new THREE.Group();
  private cache: TextureCache;

  /** Free what this layer made for itself (sprite textures belong to the shared cache). */
  dispose(): void {
    this.hero.cape.geometry.dispose();
    this.hero.cape.material.dispose();
  }

  constructor(world: World, cache: TextureCache) {
    this.cache = cache;
    this.hero = new HeroView(cache);
    this.group.add(this.markers, this.hero.shadow, this.hero.cape, this.hero.root, this.hero.bubble);
    this.pip = new PipView(cache);
    this.group.add(this.pip.halo, this.pip.root);
    for (let i = 0; i < (world.level.hens?.length ?? 0); i++) {
      const h = new HenView(cache, i);
      this.hens.push(h);
      this.group.add(h.root);
    }
    for (const e of world.s.enemies) {
      const v = new EnemyView(e, cache);
      this.enemies.set(e.id, v);
      this.group.add(v.shadow, v.root);
    }
    for (const b of world.s.bosses) {
      const v = new BossView(b, cache);
      this.bosses.set(b.id, v);
      this.group.add(v.shadow, v.root, v.extras);
    }
    for (const c of world.level.cameos ?? []) {
      const v = new CameoView(c, cache);
      this.cameos.push(v);
      this.group.add(v.shadow, v.root);
    }
    const p = world.s.player;
    this.hero.resetCape(p.x + p.w / 2, p.y + 40, p.facing);
  }

  /** Rebind views to a world whose state object was replaced (e.g. restart). */
  onEvent(e: SimEvent, world: World): void {
    this.hero.onEvent(e, world.s.player);
    if ('id' in e) {
      const en = this.enemies.get(e.id as number);
      en?.onEvent(e);
      const bo = this.bosses.get(e.id as number);
      bo?.onEvent(e);
    }
  }

  update(world: World, ip: Interp, dt: number, time: number, fx: Fx): void {
    const s = world.s;
    this.hero.update(world, ip, dt, time, fx);
    this.pip.update(world, dt, time);
    for (const h of this.hens) h.update(world, dt, time);
    for (const e of s.enemies) this.enemies.get(e.id)?.update(world, ip, dt, time, fx);
    for (const b of s.bosses) this.bosses.get(b.id)?.update(world, ip, dt, time, fx);
    for (const c of this.cameos) c.update(dt, time, s.player.x);
    // projectiles come and go
    const live = new Set<number>();
    for (const p of s.projectiles) {
      if (p.dead) continue;
      live.add(p.id);
      let v = this.projectiles.get(p.id);
      if (!v) {
        v = new ProjectileView(p, this.cache, this.markers);
        this.projectiles.set(p.id, v);
        this.group.add(v.root);
      }
      v.p = p;
      v.update(world, ip, dt, time, fx);
    }
    for (const [id, v] of this.projectiles) {
      if (!live.has(id)) {
        v.dispose();
        this.projectiles.delete(id);
      }
    }
  }

  /** The sim's state arrays hold the same objects for the whole level, but a restart creates new ones. */
  rebind(world: World): void {
    for (const e of world.s.enemies) {
      const v = this.enemies.get(e.id);
      if (v) v.e = e;
    }
    for (const b of world.s.bosses) {
      const v = this.bosses.get(b.id);
      if (v) v.b = b;
    }
  }
}


/** The Thorn Sword's swoosh: a bright crescent, fading toward its tail. */
function paintSwoosh(): HTMLCanvasElement {
  return paintWorld(70, 70, (ctx) => {
    for (let i = 0; i < 14; i++) {
      const a0 = -1.3 + i * 0.16;
      ctx.beginPath();
      ctx.arc(20, 35, 30, a0, a0 + 0.18);
      ctx.lineWidth = 3 + i * 0.75;
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(220,255,190,${0.05 + i * 0.05})`;
      ctx.stroke();
    }
  });
}

/** The round hen: dozing on her perch, or held up over Vooo's head, flapping hard. */
class HenView {
  readonly root = new THREE.Group();
  private body: Sprite2D;
  private wings: Sprite2D[];
  private flap = 0;

  constructor(cache: TextureCache, private readonly i: number) {
    this.body = new Sprite2D(cache.get('hen', paintHen), 64, 60, { pivot: [0.5, 0] });
    this.wings = [0, 1].map((k) => {
      const s = new Sprite2D(cache.get('hen-wing', paintHenWing), 30, 22, { pivot: [0.08, 0.6] });
      s.position.set(k ? 4 : -2, 30, k ? 0.02 : -0.02);
      return s;
    });
    this.root.add(this.wings[0], this.body, this.wings[1]);
    this.root.position.z = 4.95;
  }

  update(world: World, dt: number, time: number): void {
    const h = world.s.hens[this.i];
    const p = world.s.player;
    this.root.visible = !!h && (h.held || h.away <= 0);
    if (!h || !this.root.visible) return;
    const held = h.held;
    this.flap += dt * (held && !p.grounded ? 26 : held ? 8 : 1.5);
    const beat = Math.sin(this.flap);
    // on the perch she faces the way she came; held, she faces where Vooo is going
    const face = held ? p.facing : -1;
    this.root.scale.set(face, 1, 1);
    this.root.position.set(h.x + HEN.w / 2, h.y + (held ? 0 : Math.abs(Math.sin(time * 1.6)) * 1.5), 4.95);
    this.wings[0].rotation.z = held ? 0.5 + beat * 0.8 : 0.1 + beat * 0.05;
    this.wings[1].rotation.z = held ? 0.3 - beat * 0.8 : -0.1 - beat * 0.05;
    this.body.rotation.z = held ? Math.sin(this.flap * 0.5) * 0.06 : 0;
  }
}

/** Vooo is shoving a temple stone: one moved by him a moment ago, right in front of him. */
function pushingStone(world: World, p: PlayerState): boolean {
  for (const st of world.s.stones ?? []) {
    if (st.pushing <= 0) continue;
    const front = p.facing > 0 ? st.x - (p.x + p.w) : p.x - (st.x + STONE.size);
    if (front > -6 && front < 10 && p.y < st.y + STONE.size * 0.6 && p.y + p.h > st.y + 4) return true;
  }
  return false;
}
