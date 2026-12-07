// Visual check of every hero pose and every enemy / boss, rendered by the real renderer at high zoom.
import { GameRenderer } from '../src/render/renderer';
import { World } from '../src/sim/world';
import { flatLevel } from '../tests/helpers/flat';
import { HeroView, ActorsView } from '../src/render/actors';
import { Interp } from '../src/render/interp';
import type { SimEvent } from '../src/sim/types';

export function runPoses(what: string): void {
  document.body.innerHTML = '';
  document.body.style.margin = '0';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%';
  document.body.append(canvas);
  const r = new GameRenderer(canvas);
  r.resize(innerWidth, innerHeight);
  const level = flatLevel((b) => {
    if (what === 'cast') {
      b.enemy('strawberry', 380);
      b.enemy('cherry', 470);
      b.enemy('banana', 560);
      b.boss({ kind: 'strawberry', x: 640, hp: 5 });
      b.boss({ kind: 'cherry', x: 820, hp: 5 });
      b.boss({ kind: 'banana', x: 1000, hp: 5 });
      b.arena(300, 1300);
    }
  }, 3000);
  const base = new World(level);
  base.s.player.x = what === 'cast' ? 700 : 560;
  r.loadLevel(base);
  r.setZoom(what === 'cast' ? 1.25 : 1.75);
  r.camOverride = what === 'cast' ? { x: 760, y: 110 } : { x: 555, y: 75 };
  r.cam.x = r.camOverride.x;
  r.cam.y = r.camOverride.y;
  const ip = new Interp();
  const dt = 1 / 60;
  if (what === 'poses') {
    r.actors!.group.visible = false;
    type Pose = { name: string; set: (w: World) => void; ev?: (h: HeroView, w: World) => void; evAt?: number };
    const poses: Pose[] = [
      { name: 'idle', set: () => {} },
      { name: 'run', set: (w) => (w.s.player.vx = 270) },
      { name: 'skid', set: (w) => (w.s.player.vx = -200) },
      { name: 'jump', set: (w) => { w.s.player.grounded = false; w.s.player.vy = 500; w.s.player.y = 70; } },
      { name: 'fall', set: (w) => { w.s.player.grounded = false; w.s.player.vy = -400; w.s.player.y = 70; } },
      { name: 'spin', set: (w) => { w.s.player.grounded = false; w.s.player.vy = 300; w.s.player.y = 70; }, ev: (h, w) => h.onEvent({ t: 'doubleJump', x: 0, y: 0 } as SimEvent, w.s.player), evAt: 0.2 },
      { name: 'land', set: () => {}, ev: (h, w) => h.onEvent({ t: 'land', x: 0, y: 0, impact: 1100 } as SimEvent, w.s.player), evAt: 0.06 },
      { name: 'won', set: (w) => (w.s.player.mode = 'won') },
      { name: 'dead', set: (w) => { w.s.player.mode = 'dead'; }, ev: (h, w) => h.onEvent({ t: 'death', x: 0, y: 0, cause: 'enemy' } as SimEvent, w.s.player), evAt: 0.12 },
    ];
    poses.forEach((p, i) => {
      const w = base.clone();
      w.s.player.x = 330 + i * 56;
      w.s.player.y = 0;
      w.s.player.grounded = true;
      w.s.player.facing = 1;
      p.set(w);
      const h = new HeroView(r['cache']);
      r.scene.add(h.shadow, h.cape, h.root);
      const total = 1.2;
      let fired = false;
      for (let t = 0; t < total; t += dt) {
        if (p.ev && !fired && t >= total - (p.evAt ?? 0)) {
          p.ev(h, w);
          fired = true;
        }
        h.update(w, ip, dt, t, r.fx!);
      }
    });
  } else {
    // cast: let the sim run a moment so everyone settles, freeze AI by not stepping further
    for (let i = 0; i < 30; i++) base.step({ left: false, right: false, jump: false, down: false });
  }
  (window as any).__labReady = true;
  const loop = () => {
    r.render(base, what === 'cast' ? 0.016 : 0);
    requestAnimationFrame(loop);
  };
  loop();
}
