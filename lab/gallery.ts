// Asset gallery (dev aid): every painter drawn large on neutral and dark cards, grouped by family.
// Open gallery.html?g=<group>. Groups: hero, fruit, candy, sea, deep, bosses, shots, pickups,
// props, features, concept, decor-<theme>, terrain-<theme>, layers-<theme>, fg-<theme>, ui, map.
import * as F from '../src/render/art/fruits';
import * as CA from '../src/render/art/candy';
import * as SE from '../src/render/art/sea';
import * as DP from '../src/render/art/deep';
import * as H from '../src/render/art/hero';
import * as P from '../src/render/art/props';
import * as FE from '../src/render/art/features';
import * as C from '../src/render/art/concept-props';
import * as MU from '../src/render/art/music-art';
import * as PO from '../src/render/art/portraits';
import { THEMES } from '../src/render/themes';
import { decorKinds, paintDecor } from '../src/render/art/decor';
import { buildLayers } from '../src/render/art/backgrounds';
import { FG_W, paintForeground } from '../src/render/art/foreground';
import * as TP from '../src/render/art/terrain-painted';
import * as T from '../src/render/art/terrain';
import { PX } from '../src/render/paint';
import { finish, finishLayer, FINISH } from '../src/render/art/finish';
import { LOOKS } from '../src/render/look';

const params = new URLSearchParams(location.search);
const group = params.get('g') ?? 'hero';
const H_CELL = Number(params.get('h') ?? 200);
const root = document.getElementById('root')!;

type Item = [string, HTMLCanvasElement];
const faces = ['angry', 'hurt', 'dizzy', 'happy'] as const;

function show(items: Item[], cell = H_CELL): void {
  const wrap = document.createElement('div');
  wrap.className = 'grid';
  for (const [label, cv] of items) {
    const card = document.createElement('figure');
    const k = Math.min(cell / cv.height, (cell * 1.9) / cv.width, 3);
    cv.style.width = `${cv.width * k}px`;
    cv.style.height = `${cv.height * k}px`;
    card.appendChild(cv);
    const cap = document.createElement('figcaption');
    cap.textContent = `${label} · ${cv.width}×${cv.height}`;
    card.appendChild(cap);
    wrap.appendChild(card);
  }
  root.appendChild(wrap);
}

function hero(): Item[] {
  const out: Item[] = [];
  for (const f of ['normal', 'blink', 'shout', 'hurt', 'happy'] as const) out.push([`head ${f}`, H.paintHead(f)]);
  out.push(['torso side', H.paintTorsoSide()], ['upper arm', H.paintUpperArm()], ['forearm', H.paintForearm()]);
  out.push(['thigh', H.paintThigh()], ['shin', H.paintShin()], ['cape', H.paintCape()]);
  out.push(['pip', PO.paintPipSprite()], ['hen', P.paintHen()], ['hen wing', P.paintHenWing()]);
  for (const w of ['vooo', 'pip', 'bramble'] as const) out.push([`portrait ${w}`, PO.paintPortrait(w, 'calm')]);
  return out;
}

const groups: Record<string, () => Item[]> = {
  hero,
  fruit: () => [
    ...faces.map((f): Item => [`strawberry ${f}`, F.paintStrawberry(f)]),
    ...faces.map((f): Item => [`zoomer ${f}`, F.paintZoomer(f)]),
    ...faces.map((f): Item => [`pod ${f}`, F.paintPod(f)]),
    ...faces.map((f): Item => [`cherry ${f}`, F.paintCherry(f)]),
    ...faces.map((f): Item => [`banana ${f}`, F.paintBanana(f)]),
    ...faces.map((f): Item => [`grape ${f}`, F.paintGrape(f)]),
    ['leaf crown', F.paintLeafCrown()],
    ['mitt', F.paintMitt('#ea2a2f', '#a8111f')],
    ['shoe', F.paintShoe('#7a2a1a', '#3a1008')],
  ],
  candy: () => [
    ...faces.map((f): Item => [`lolli ${f}`, CA.paintLolli(f)]),
    ...faces.map((f): Item => [`floss ${f}`, CA.paintFloss(f)]),
    ...faces.map((f): Item => [`mallo ${f}`, CA.paintMallo(f)]),
    ['cushion', CA.paintCushion(120)],
    ['spring', CA.paintSpring(false)],
    ['spring down', CA.paintSpring(true)],
    ['mover leaf', T.paintMoverBody(THEMES.grove, 'leaf', 120)],
    ['mover cloud caverns', T.paintMoverBody(THEMES.caverns, 'cloud', 120)],
    ['mover cloud snow', T.paintMoverBody(THEMES.marshmallow, 'cloud', 120)],
    ['mover raft', T.paintMoverBody(THEMES.factory, 'raft', 120)],
    ['mover lift', T.paintMoverBody(THEMES.factory, 'hook', 120)],
    ['mover basalt', T.paintMoverBody(THEMES.ridge, 'raft', 120)],
    ['belt', T.paintBelt()],
    ['syrup', T.paintSyrup(100)],
  ],
  sea: () => [
    ...faces.map((f): Item => [`crab ${f}`, SE.paintCrab(f)]),
    ...faces.map((f): Item => [`puffer ${f}`, SE.paintPuffer(f)]),
    ['puffer puffed', SE.paintPuffer('angry', true)],
    ...faces.map((f): Item => [`urchin ${f}`, SE.paintUrchin(f)]),
  ],
  deep: () => [
    ...faces.map((f): Item => [`angler ${f}`, DP.paintAngler(f)]),
    ['angler gape', DP.paintAngler('angry', true)],
    ...faces.map((f): Item => [`jelly ${f}`, DP.paintJelly(f)]),
    ...faces.map((f): Item => [`shrimp ${f}`, DP.paintShrimp(f)]),
    ['shrimp raised', DP.paintShrimp('angry', true)],
  ],
  bosses: () => [
    ['jan', F.paintStrawberryBoss('angry')],
    ['jan dizzy', F.paintStrawberryBoss('dizzy')],
    ['triplets', F.paintStrawberryTriplets('angry')],
    ['cherry king', F.paintCherryBoss('angry')],
    ['banana boss', F.paintBananaBoss('angry')],
    ['grapezilla', F.paintGrapeBoss('angry')],
    ['floofalot', CA.paintFloofBoss('angry')],
    ['sponge', SE.paintSpongeBoss('angry')],
    ['shark', DP.paintSharkBoss('angry')],
    ['crown', F.paintCrown()],
    ['flame crown', F.paintFlameCrown()],
    ['glove', F.paintGlove()],
    ['fist', F.paintBigFist('#ea2a2f', '#7d0716')],
    ['stars', F.paintStars()],
  ],
  shots: () => [
    ['pea', F.paintPea()],
    ['grapeshot', F.paintGrapeShot()],
    ['peel', P.paintPeel()],
    ['peel flap', P.paintPeelFlap()],
    ['missile', P.paintMissile()],
    ['bomb', P.paintBomb(false)],
    ['bomb lit', P.paintBomb(true)],
    ['sticky orb', CA.paintStickyOrb()],
    ['sticky splat', CA.paintStickySplat()],
    ['jet', SE.paintJet()],
    ['sea bubble', SE.paintSeaBubble()],
    ['snap shot', DP.paintSnapShot()],
    ['barrel', P.paintBarrel()],
    ['bubble shield', P.paintBubble()],
  ],
  pickups: () => [
    ['gem', P.paintGem()],
    ['hex gem', C.paintHexGem()],
    ['heart', P.paintHeartPickup()],
    ['filigree heart', C.paintFiligreeHeart()],
    ['heart container', P.paintHeartContainer()],
    ['star seed', P.paintStarSeed()],
    ['memory', P.paintMemory()],
    ['silver note', FE.paintSilverNote()],
    ['pearl clam', FE.paintPearlClam()],
    ['hud heart', P.paintHudHeart(true)],
    ['hud heart empty', P.paintHudHeart(false)],
    ...(['shield', 'slingshot', 'sword', 'windBoots', 'bubble', 'melodica'] as const).map((i): Item => [`item ${i}`, P.paintItem(i)]),
    ['melodica held', MU.paintMelodicaHeld()],
  ],
  props: () => [
    ['chest body', P.paintChestBody(false)],
    ['chest lid', P.paintChestLid(false)],
    ['royal body', P.paintChestBody(true)],
    ['royal lid', P.paintChestLid(true)],
    ['lid inside', P.paintChestLidInside(true)],
    ['chest mouth', P.paintChestMouth()],
    ['chest prompt', P.paintChestPrompt()],
    ['lantern off', P.paintLantern(false)],
    ['lantern on', P.paintLantern(true)],
    ['sign jump', P.paintSign('jump', 'meadow')],
    ['sign lava', P.paintSign('lava', 'ridge')],
    ['sign swim', P.paintSign('swim', 'bay')],
    ['flag pole', P.paintFlagPole()],
    ['flag cloth', P.paintFlagCloth()],
    ['gate meadow', P.paintGate('meadow')],
    ['saw', P.paintSaw()],
    ['saw housing', P.paintSawHousing()],
    ['lamp on', P.paintLamp(true)],
    ['bell', P.paintBell()],
    ['cloud bridge', P.paintCloudBridge()],
    ['pebble', P.paintPebble()],
    ['valve', P.paintValve()],
    ['valve pipe', P.paintValvePipe()],
    ['anchor', P.paintAnchor()],
    ['anchor rack', P.paintAnchorRack()],
    ['barrel chute', P.paintBarrelChute()],
    ['song tablet', MU.paintSongTablet()],
    ['song gate', MU.paintSongGate(60, 160)],
  ],
  features: () => [
    ['burrow', FE.paintBurrow()],
    ['burrow volcanic', FE.paintBurrow(true)],
    ['updraft flower', FE.paintUpdraftFlower()],
    ['switch off', FE.paintSwitch(false)],
    ['switch on', FE.paintSwitch(true)],
    ['stone gate', FE.paintStoneGate(40, 140)],
    ['mushroom', FE.paintMushroom(90)],
    ['steam vent', FE.paintSteamVent()],
    ['chain mount', FE.paintChainMount()],
    ['pipe mouth', FE.paintPipeMouth()],
    ['floor vent', FE.paintFloorVent()],
    ['steel shutter', FE.steelShutter(40, 140)],
    ['tangle', FE.paintTangle(60, 120)],
    ['web', FE.paintWeb(80, 120)],
    ['brazier', FE.paintBrazier()],
    ['brazier cold', FE.paintBrazier(false, true)],
    ['flame', FE.paintFlame()],
    ['heavy stone', FE.paintHeavyStone()],
    ['heavy plate', FE.paintHeavyPlate(false)],
    ['eye awake', FE.paintEye(true)],
    ['eye post', FE.paintEyePost(80)],
    ['crate', FE.paintCrate()],
    ['deep rock', FE.paintDeepRock(120, 80, 3)],
    ['crystal block', FE.paintCrystalBlock()],
    ['tunnel fixture', FE.paintTunnelFixture(0)],
    ['chain link', T.paintChainLink()],
    ['hook', T.paintHook()],
    ['vine link', T.paintVineLink()],
    ['vine knot', T.paintVineKnot()],
    ['canopy tuft', T.paintCanopyTuft()],
    ['cushion', CA.paintCushion(120)],
    ['spring', CA.paintSpring(false)],
    ['spring down', CA.paintSpring(true)],
    ['mover leaf', T.paintMoverBody(THEMES.grove, 'leaf', 120)],
    ['mover cloud caverns', T.paintMoverBody(THEMES.caverns, 'cloud', 120)],
    ['mover cloud snow', T.paintMoverBody(THEMES.marshmallow, 'cloud', 120)],
    ['mover raft', T.paintMoverBody(THEMES.factory, 'raft', 120)],
    ['mover lift', T.paintMoverBody(THEMES.factory, 'hook', 120)],
    ['mover basalt', T.paintMoverBody(THEMES.ridge, 'raft', 120)],
    ['belt', T.paintBelt()],
    ['syrup', T.paintSyrup(100)],
  ],
  concept: () => [
    ['stone lantern', C.paintStoneLantern(false)],
    ['stone lantern lit', C.paintStoneLantern(true)],
    ['rune seal', C.paintRuneSeal(false)],
    ['rune seal on', C.paintRuneSeal(true)],
    ['carved gate', C.paintCarvedGate(40, 140)],
    ['lily', C.paintLily()],
    ['wilted lily', C.paintWiltedLily()],
    ['plank platform', C.paintPlankPlatform(160, 3)],
    ['rope bridge', C.paintRopeBridge(220, 3)],
    ['geode', C.paintGeode(0)],
    ['geode 2', C.paintGeode(1)],
  ],
  ui: () => [
    ['hud heart', P.paintHudHeart(true)],
    ['text', P.paintText('+100', '#ffd860')],
    ['particles', P.paintParticleAtlas()],
    ['glow', P.paintGlow()],
    ['shadow', P.paintShadow()],
    ['swoosh', P.paintSwoosh()],
    ['reticle', P.paintReticle()],
    ['text red', P.paintText('-1', '#ff5060')],
    ...(['vooo', 'pip', 'bramble', 'strawberry', 'cherry', 'banana', 'grape', 'floof', 'sponge', 'shark'] as const).map((w): Item => [`portrait ${w}`, PO.paintPortrait(w, 'calm')]),
  ],
};

function themed(kind: string, id: string): Item[] {
  const t = THEMES[id as keyof typeof THEMES];
  if (!t) return [];
  if (kind === 'decor') {
    const out: Item[] = [];
    for (const k of new Set(decorKinds(t))) for (let i = 0; i < 2; i++) out.push([`${k} #${i}`, paintDecor(t, k, 7 + i * 101 + k.length * 7).canvas]);
    return out;
  }
  if (kind === 'layers') return buildLayers(t).map((l, i): Item => [`layer ${i} p${l.parallax}`, finishLayer(l.canvas, l.canvas.width / l.w, LOOKS[t.id].rim, l.cover ? 0 : 0.5 * LOOKS[t.id].rimStrength)]);
  if (kind === 'fg') {
    // (as in game: the world's own foreground, in its shadow colour, with the back-light edge)
    const look = LOOKS[t.id];
    const fg = paintForeground(look.foreground, look.shadow);
    return [[`fg ${look.foreground}`, finishLayer(fg, fg.width / FG_W, look.rim, 0.3 * look.rimStrength, 0)]];
  }
  if (kind === 'terrain') {
    const out: Item[] = [];
    const id2 = t.id as never;
    try {
      out.push(['top', TP.paintedGroundTop(id2, 3)]);
      out.push(['edge', TP.paintedEdge(id2, 1)]);
      out.push(['platform', TP.paintedPlatform(id2, 160, 3 as never)]);
      out.push(['crumble', TP.paintedCrumble(id2, 120, 5, false)]);
      out.push(['crumble cracked', TP.paintedCrumble(id2, 120, 5, true)]);
    } catch {
      out.push(['top', T.paintGroundTop(t, 3)]);
      out.push(['edge', T.paintEdge(t, 1)]);
      out.push(['platform', T.paintPlatform(t, 160 as never)]);
    }
    return out;
  }
  return [];
}

const [kind, id] = group.split('-');
let items = groups[group]?.() ?? themed(kind, id);
// only the items whose label contains &f=<text> (comma-separated alternatives)
const only = params.get('f');
if (only) items = items.filter(([l]) => only.split(',').some((f) => l.includes(f)));
// preview a finish preset over every item (before/after pairs): &fin=creature
const fin = params.get('fin') as keyof typeof FINISH | null;
if (fin) {
  const t0 = performance.now();
  items = items.flatMap(([l, cv]): Item[] => {
    const c2 = document.createElement('canvas');
    c2.width = cv.width;
    c2.height = cv.height;
    c2.getContext('2d')!.drawImage(cv, 0, 0);
    return [[l, cv], [`${l} +${fin}`, finish(c2, FINISH[fin])]];
  });
  console.log('finish ms', (performance.now() - t0).toFixed(1));
}
document.title = `gallery ${group} (PX ${PX})`;
show(items);
(window as unknown as { __galleryReady: boolean }).__galleryReady = true;
