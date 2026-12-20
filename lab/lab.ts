import * as F from '../src/render/art/fruits';
import { paintForearm as paintArm, paintCape, paintHead, paintShin as paintLeg, paintTorsoSide as paintTorso } from '../src/render/art/hero';

const root = document.getElementById('root')!;
const params = new URLSearchParams(location.search);
const what = params.get('what') ?? 'hero';
const scale = Number(params.get('scale') ?? '3');

function row(dark = false) {
  const d = document.createElement('div');
  d.className = 'row' + (dark ? ' dark' : '');
  root.appendChild(d);
  return d;
}
function show(r: HTMLElement, c: HTMLCanvasElement, s = 1) {
  c.style.width = (c.width / 4) * s + 'px';
  c.style.height = (c.height / 4) * s + 'px';
  r.appendChild(c);
}

function composeHero(pose: 'idle' | 'run' | 'jump', face: Parameters<typeof paintHead>[0] = 'normal') {
  const S = scale; // px per unit in this preview
  const W = 70, H = 100;
  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const ctx = c.getContext('2d')!;
  ctx.scale(S, S);
  // origin at feet center
  ctx.translate(W / 2, H - 6);
  const draw = (img: HTMLCanvasElement, px: number, py: number, x: number, y: number, rot = 0) => {
    ctx.save(); ctx.translate(x, -y); ctx.rotate(rot); ctx.drawImage(img, -px, -py, img.width / 4, img.height / 4); ctx.restore();
  };
  const arm = paintArm(), leg = paintLeg(), torso = paintTorso(), head = paintHead(face), cape = paintCape();
  const legRot = pose === 'run' ? 0.6 : pose === 'jump' ? -0.5 : 0;
  const armRot = pose === 'run' ? 0.8 : pose === 'jump' ? 2.6 : 0.15;
  ctx.save(); ctx.globalAlpha = 1; ctx.translate(-4, -44); ctx.rotate(pose === 'idle' ? 0.25 : 0.9); ctx.drawImage(cape, -16, 0, 32, 48); ctx.restore();
  draw(arm, 6, 3, -10, 42, armRot * -0.7);
  draw(leg, 7, 3, -5, 22, -legRot);
  draw(leg, 7, 3, 5, 22, legRot);
  draw(torso, 15, 28, 0, 20);
  draw(head, 20, 37, 1, 44);
  draw(arm, 6, 3, 10, 42, pose === 'jump' ? Math.PI : -armRot);
  return c;
}

if (what === 'hero') {
  const r = row();
  for (const f of ['normal', 'blink', 'shout', 'hurt', 'happy'] as const) show(r, paintHead(f), scale);
  show(r, paintTorso(), scale); show(r, paintArm(), scale); show(r, paintLeg(), scale); show(r, paintCape(), scale);
  const r2 = row();
  r2.appendChild(composeHero('idle'));
  r2.appendChild(composeHero('run'));
  r2.appendChild(composeHero('jump', 'shout'));
  const r3 = row(true);
  r3.appendChild(composeHero('idle'));
}
if (what === 'fruit') {
  const faces = ['angry', 'blink', 'squash', 'shout', 'happy'] as const;
  for (const fn of [F.paintStrawberry, F.paintCherry, F.paintBanana]) {
    const r = row();
    for (const f of faces) show(r, fn(f), scale);
  }
  const r = row();
  show(r, F.paintLeafCrown(), scale); show(r, F.paintMitt('#ea2a2f', '#a8111f'), scale); show(r, F.paintShoe('#7a2a1a', '#3a1008'), scale);
  show(r, F.paintCrown(), scale); show(r, F.paintGlove(), scale); show(r, F.paintBigFist('#ea2a2f', '#7d0716'), scale); show(r, F.paintStars(), scale);
  const r2 = row();
  for (const f of ['angry', 'hurt', 'dizzy'] as const) show(r2, F.paintStrawberryBoss(f), scale / 2);
  for (const f of ['angry', 'dizzy'] as const) show(r2, F.paintCherryBoss(f), scale / 2);
  for (const f of ['angry', 'hurt'] as const) show(r2, F.paintBananaBoss(f), scale / 2);
}
if (what === 'poses' || what === 'cast') {
  void import('./poses').then((m) => m.runPoses(what));
} else (window as any).__labReady = true;
