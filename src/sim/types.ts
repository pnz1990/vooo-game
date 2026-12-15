// Shared simulation types. Everything in WorldState is plain data so a world can be
// cloned cheaply (used by the solver bot and tests).

export type ThemeId = 'meadow' | 'ridge' | 'grove' | 'peak' | 'factory' | 'jungle' | 'caverns' | 'marshmallow' | 'bay' | 'deep' | 'rift';
export type EnemyKind = 'pod' | 'strawberry' | 'zoomer' | 'cherry' | 'banana' | 'grape' | 'lolli' | 'floss' | 'mallo' | 'crab' | 'puffer' | 'urchin' | 'angler' | 'jelly' | 'shrimp';
export type BossKind = 'strawberry' | 'cherry' | 'banana' | 'grape' | 'floof' | 'sponge' | 'shark';

export interface Rect {
  x: number; // left
  y: number; // bottom (y points up)
  w: number;
  h: number;
}

export type ColliderKind =
  | 'ground'
  | 'rock'
  | 'block'
  | 'platform'
  | 'conveyor'
  | 'mover'
  | 'crumble'
  | 'gate'
  | 'wall'
  | 'switch'
  | 'stonegate'
  /** a marshmallow cushion: one-way, bounces whoever lands on it */
  | 'bouncy'
  /** a thorn tangle: a wall of briars until the Thorn Sword cuts it */
  | 'tangle'
  /** a spider web: solid until a carried ember burns it */
  | 'web'
  /** a heavy stone Vooo pushes along its groove */
  | 'stone';

export interface Collider extends Rect {
  id: number;
  kind: ColliderKind;
  oneway: boolean;
  /** Surface speed (conveyors). Bodies standing on it are carried by this many units/s. */
  surfaceVx: number;
  /**
   * Sloped ground: the walkable top runs in a straight line from height slope[0] at the left edge
   * to slope[1] at the right edge (the rect spans from its bottom up to the higher of the two).
   */
  slope?: [number, number];
  /** Part of a landmass polyline (drawn with the land, not on its own). */
  land?: boolean;
  /** A land with a flat underside at y (a cave roof or floating island), not ground to the depths. */
  floating?: boolean;
  /** Solid, but unseen: shown only while a Truth Pearl's sight lasts. */
  ghost?: boolean;
}

// ---------------------------------------------------------------- level definition

export interface MoverDef {
  id: number;
  w: number;
  h: number;
  /** Pendulum: pivot + length, angle = range * sin(speed * t + phase). */
  swing?: { px: number; py: number; length: number; range: number; speed: number; phase: number };
  /** Linear ping pong between a and b. Period is the full round trip in seconds. */
  path?: { ax: number; ay: number; bx: number; by: number; period: number; phase: number };
  style: 'hook' | 'raft' | 'cloud' | 'leaf';
}

export interface CrumbleDef extends Rect {
  id: number;
}

export interface SlicerDef {
  id: number;
  x: number; // center
  y: number; // center
  r: number;
  onTime: number;
  offTime: number;
  phase: number; // seconds offset into cycle
}

export interface BarrelSpawnerDef {
  id: number;
  x: number;
  y: number; // bottom where barrels appear
  dir: 1 | -1;
  interval: number;
  phase: number;
}

export interface EnemySpawn {
  kind: EnemyKind;
  x: number;
  y: number;
  dir: 1 | -1;
  /** A friend now (the Memory Rift): never hurts, never bopped, just waves and plays. */
  friendly?: boolean;
}

export interface BossSpawn {
  kind: BossKind;
  /** Display name for the intro card and health bar. */
  name?: string;
  x: number;
  hp: number;
  /** Optional variant flags for difficulty progression. */
  shockwaves?: boolean;
  bombs?: boolean;
  missiles?: boolean;
  speedScale?: number;
  /** How the boss is drawn, where one kind has more than one look (no effect on play). */
  look?: 'triplets';
}

export interface SignDef {
  x: number;
  y: number;
  icon: 'sword' | 'shield' | 'move' | 'jump' | 'double' | 'triple' | 'stomp' | 'lava' | 'boss' | 'down' | 'syrup' | 'peel' | 'saw' | 'hook' | 'crumble' | 'barrel' | 'raft' | 'swim';
}

export interface CheckpointDef {
  x: number;
  y: number;
}

/** Permanent equipment and abilities Vooo carries into a level. */
export interface Abilities {
  /** Wind Boots: a third jump in mid air. */
  tripleJump: boolean;
  slingshot: boolean;
  /** Protection Bubble: absorbs one hit, refilled at checkpoints. */
  bubble: boolean;
  /** Acorn Shield: straight shots from the front bounce off; held up (Down), it also covers above. */
  shield: boolean;
  sword: boolean;
  /** the melodica: songs to learn from tablets, and to play at song gates */
  melodica?: boolean;
}

export const NO_ABILITIES: Abilities = { tripleJump: false, slingshot: false, bubble: false, shield: false, sword: false, melodica: false };

/** Equipment found in treasure chests. */
export type ItemId = 'shield' | 'slingshot' | 'sword' | 'windBoots' | 'bubble' | 'melodica';

export interface ChestDef {
  id: number;
  /** left edge and ground level */
  x: number;
  y: number;
  /** a special item, or an ordinary chest of coins (and maybe a heart) */
  item: ItemId | null;
  coins: number;
  heart: boolean;
}

/** A bell target: hit it with the slingshot and its cloud bridge appears. */
/** A hollow log: press down inside it to come out of the linked one. */
export interface BurrowDef {
  id: number;
  /** centre of the opening, standing on the surface at y */
  x: number;
  y: number;
  /** index of the burrow it leads to */
  to: number;
}

/** A column of rising air above a giant flower: it lifts whoever enters it. */
export interface UpdraftDef {
  x: number;
  y: number;
  w: number;
  h: number;
  /** a dormant vent: it only breathes once this stone gate (usually a hidden mechanism) is open */
  needs?: number;
}

/** A seed switch on the ground: landing on it opens its stone gates for good. */
export interface SwitchDef {
  id: number;
  x: number;
  y: number;
  /** indexes into stoneGates */
  gates: number[];
  /** a heavy plate: too stiff for Vooo; only a pushed stone presses it */
  heavy?: boolean;
}

/** A stone gate: solid until its switch is pressed, then it sinks into the ground. */
export interface StoneGateDef {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** a song gate: carved with the level's song, it opens when the song is played before it */
  song?: boolean;
}

export interface BellDef {
  id: number;
  /** bell centre */
  x: number;
  y: number;
  /** the one-way bridge that appears (its top surface is y + h); zero width for none */
  bridge: Rect;
  /** stone gates the ringing opens (indexes into stoneGates), as with a seed switch */
  gates?: number[];
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  /** Named regions of the level, by where each begins (a title card shows as Vooo enters one). */
  regions?: { x: number; name: string; sub?: string }[];
  /** Scenery: waterfalls pouring down cliff faces (x is the fall's centre). */
  waterfalls?: { x: number; top: number; bottom: number; w: number; tint?: string }[];
  theme: ThemeId;
  length: number;
  spawn: { x: number; y: number };
  colliders: Collider[]; // static colliders (ground, rocks, platforms, conveyors)
  lava: Rect[];
  pits: { x: number; w: number }[]; // purely visual markers of bottomless gaps
  syrup: Rect[];
  peels: Rect[];
  movers: MoverDef[];
  crumbles: CrumbleDef[];
  slicers: SlicerDef[];
  barrelSpawners: BarrelSpawnerDef[];
  enemies: EnemySpawn[];
  coins: { x: number; y: number }[];
  hearts: { x: number; y: number }[];
  /** Irregular ground: polylines of (x, top) points, each one a continuous landmass of slopes. */
  lands: { pts: [number, number][]; bottom?: number }[];
  /**
   * Enclosed caves (drawn with a dark back wall): from x0 to x1, from `floor` (default -160, below
   * the ground) up to the roof at `roof`. Several of them stacked make a dungeon of chambers.
   */
  caves: { x0: number; x1: number; roof: number; floor?: number }[];
  /** Up to three hidden Star Seeds, the reward for exploring off the main path. */
  starSeeds: { x: number; y: number }[];
  /** Memories to find (the Memory Rift): each says a line about the journey when found. */
  memories?: { x: number; y: number; text: string }[];
  /** Old bosses, now friends, standing around the Memory Rift (scenery: no body). */
  cameos?: { kind: BossKind; x: number; y: number; dir: 1 | -1 }[];
  checkpoints: CheckpointDef[];
  chests: ChestDef[];
  bells: BellDef[];
  /** thorn tangles (x, base, w, h): solid until the Thorn Sword cuts them */
  tangles?: { id: number; x: number; y: number; w: number; h: number }[];
  /** round hens on their perches (x is the middle, y the perch) */
  hens?: { x: number; y: number }[];
  /** spider webs (curtains or floors) that burn at the touch of a carried ember */
  webs?: { id: number; x: number; y: number; w: number; h: number }[];
  /** braziers: touch one to light an ember (x is the middle, y the base) */
  braziers?: { x: number; y: number }[];
  /** heavy stones: x is the left edge at home, pushed only between x0 and x1 (left edges) */
  /** heavy stones in their grooves; a sliding one (a crystal block on glassy floor) glides on
   * once pushed, until something stops it or a heavy plate catches it */
  stones?: { id: number; x: number; y: number; x0: number; x1: number; slide?: boolean }[];
  /**
   * eye switches: a pebble wakes one for `time` seconds, and its gate (a stone gate index) stands
   * open while every eye that watches that gate is awake; then it rises again
   */
  eyes?: { id: number; x: number; y: number; gate: number; time: number }[];
  /** cold torches (x the middle, y the base): touched with a carried ember they light, and each is
   * one seal of its gates, as a seed switch is */
  torches?: { id: number; x: number; y: number; gates: number[] }[];
  /** silver notes (x, y the middle): one phrase. Once the first is taken the rest must follow
   * quickly (NOTE.gap seconds between notes) or all of them fade back; the last opens its gates */
  notes?: { id: number; x: number; y: number; gates: number[] }[];
  /** iron anchors on their racks (x the middle, y the base): touched, Vooo carries one. Under water
   * it sinks him and his strokes barely lift him; set down on a heavy plate it presses it for good */
  anchors?: { id: number; x: number; y: number }[];
  /** Truth Pearls (x the middle, y the base): touched, they lend Vooo true sight for a while,
   * showing the unseen rocks (ghost colliders) and the false walls for what they are */
  pearls?: { id: number; x: number; y: number }[];
  /** rock that is only painted there: no collider, seen through with true sight */
  falseWalls?: { x: number; y: number; w: number; h: number }[];
  burrows: BurrowDef[];
  updrafts: UpdraftDef[];
  switches: SwitchDef[];
  stoneGates: StoneGateDef[];
  bosses: BossSpawn[];
  arena: { x0: number; x1: number; respawnX: number };
  goal: { x: number; y: number };
  signs: SignDef[];
  /** the song tablet (x the middle, y the base): it teaches the level's melodica song */
  tablet?: { x: number; y: number };
  /** Spring traps: a coiled pad whose top is at y; landing on it launches Vooo high. */
  springs: { x: number; y: number; w: number }[];
  /** Water surface height: below it Vooo swims. Null for a dry level. */
  water: number | null;
  /**
   * Optional guide polyline through the intended route, for the test bot on mazy levels. A third
   * value on a point is how many seals (pressed switches, rung gate bells) must be broken before
   * the stretch from that point on counts, so the route can double back through a dungeon.
   */
  route?: ([number, number] | [number, number, number])[];
  enemySpeed: number;
  /** Decorative seed for the renderer. */
  seed: number;
}

// ---------------------------------------------------------------- dynamic state

export interface GroundRef {
  kind: ColliderKind;
  id: number;
}

export interface BodyState extends Rect {
  vx: number;
  vy: number;
  grounded: boolean;
  ground: GroundRef | null;
}

/** play: normal; fall: dropped into a pit or lava, about to be put back on safe ground;
 * dead: knocked out (no hearts left); won: walking to the flag. */
export type PlayerMode = 'play' | 'fall' | 'dead' | 'won';

export interface PlayerState extends BodyState {
  facing: 1 | -1;
  mode: PlayerMode;
  coyote: number;
  buffer: number;
  jumps: number; // 0 on ground, 1 after first jump, 2 after double jump
  invuln: number;
  /** Seconds of lost control after being hit (knockback). */
  stun: number;
  deadTimer: number;
  deathCause: string;
  airTime: number;
  downHeld: number;
  dropTimer: number;
  /** holding the Acorn Shield up (Down, on the ground) */
  guard: boolean;
  inSyrup: boolean;
  onPeel: boolean;
  /** Thrown up by a spring: the rise is not cut short by letting go of jump. */
  launched: boolean;
  /** Just bounced off a marshmallow cushion: a Jump press in this window (s) still makes it a big bounce. */
  bounceGrace: number;
  /** the cushion that bounce came from (so it squashes again on the late big bounce) */
  bounceId: number;
  /** Under the water line: swimming physics. */
  swimming: boolean;
  /** Time until the next swim stroke. */
  strokeCd: number;
  combo: number;
  safeX: number;
  safeY: number;
  runDist: number;
  lastStepDist: number;
  /** A jump press that happened during hitstop, honoured on the next real frame. */
  queuedPress: boolean;
}

export type EnemyMode = 'walk' | 'windup' | 'zoom' | 'roll' | 'squashed' | 'popped' | 'fallen';

export interface EnemyState extends BodyState {
  id: number;
  kind: EnemyKind;
  dir: 1 | -1;
  alive: boolean;
  awake: boolean;
  mode: EnemyMode;
  timer: number;
  hopTimer: number;
  throwTimer: number;
  /** Ignores gravity (clouds, fish, jellyfish). */
  floating: boolean;
  friendly: boolean;
  homeX: number;
  homeY: number;
  /** Free slot for kind-specific state. */
  aux: number;
}

export type BossMode = 'sleep' | 'intro' | 'walk' | 'jump' | 'stun' | 'windup' | 'dying' | 'dead';

/** What makes a guardian's bops glance off, until the fight's trick gets past it. */
export type BossGuard = 'crown' | 'peel' | 'soaked' | 'hide' | 'helmet';

export interface BossState extends BodyState {
  id: number;
  kind: BossKind;
  hp: number;
  maxHp: number;
  dir: 1 | -1;
  mode: BossMode;
  timer: number;
  invuln: number;
  actionTimer: number;
  attackTimer: number;
  hitFlash: number;
  speedScale: number;
  shockwaves: boolean;
  /** (see BossSpawn.look) */
  look?: 'triplets';
  bombs: boolean;
  missiles: boolean;
  minX: number;
  maxX: number;
  homeX: number;
  /** Free slot for boss-specific state (attack alternation). */
  aux: number;
  /** seconds its guard (crown, peel armour) stays knocked away; 0 while guarded */
  exposed: number;
  /** a spare per-boss cooldown (Sponge's valves, Floofalot's fog, Grapezilla's climb) */
  cd: number;
  /** where a guardian is headed: Floofalot's landing spot */
  toX: number;
}

export type ProjectileKind = 'seed' | 'peel' | 'missile' | 'bomb' | 'shockwave' | 'barrel' | 'grapeshot' | 'sticky' | 'jet' | 'bubble' | 'snap';

export interface ProjectileState extends Rect {
  id: number;
  kind: ProjectileKind;
  vx: number;
  vy: number;
  life: number;
  landed: boolean;
  timer: number;
  grounded: boolean;
  /** Where the projectile is expected to land (telegraph marker). */
  targetX: number;
  dead: boolean;
  /** turned back by the Acorn Shield: it now flies at Vooo's enemies */
  reflected?: boolean;
}

export interface MoverState {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export interface CrumbleState {
  id: number;
  stage: 'solid' | 'shaking' | 'fallen';
  timer: number;
}

export interface ExplosionState {
  x: number;
  y: number;
  r: number;
  timer: number;
  hurts: boolean;
}

export interface CutsceneState {
  kind: 'heartContainer' | 'item';
  timer: number;
  x: number;
  y: number;
  /** for 'item': what Vooo is holding up */
  item?: ItemId;
}

export interface PebbleState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface WorldState {
  time: number;
  frame: number;
  hitstop: number;
  rng: number;
  nextId: number;
  prevJump: boolean;
  player: PlayerState;
  enemies: EnemyState[];
  bosses: BossState[];
  projectiles: ProjectileState[];
  movers: MoverState[];
  crumbles: CrumbleState[];
  explosions: ExplosionState[];
  coinsTaken: boolean[];
  heartsTaken: boolean[];
  starSeedsTaken: boolean[];
  memoriesTaken: boolean[];
  coins: number;
  coinsTotal: number;
  score: number;
  /** Current health in whole hearts. */
  hearts: number;
  maxHearts: number;
  abilities: Abilities;
  /** Protection Bubble is up. */
  bubble: boolean;
  /** Golden mode from the 999 code: hits never cost hearts. */
  cheat: boolean;
  stomps: number;
  /** Times Vooo took damage (including bubble pops and pits). */
  hits: number;
  /** Times Vooo ran out of hearts. */
  knockouts: number;
  checkpoint: { x: number; y: number; index: number };
  /** A Heart Container waiting in the cleared arena (null when there is none). */
  container: { x: number; y: number; taken: boolean; t: number } | null;
  cutscene: CutsceneState | null;
  containerAvailable: boolean;
  /** per level chest: opened, seconds since opening */
  chests: { opened: boolean; t: number }[];
  /** the closed chest Vooo stands at, close enough to open it with Action (its prompt shows), or -1 */
  chestNear: number;
  /** per bell: rung, seconds since it rang (the bridge grows in) */
  bells: { rung: boolean; t: number }[];
  /** per switch: pressed */
  switchesOn: boolean[];
  tooLightCd: number;
  /** per stone gate: seconds since it began to open, or -1 while shut */
  stoneGatesT: number[];
  prevDown: boolean;
  /** frames before another burrow can be entered */
  warpCd: number;
  pebbles: PebbleState[];
  /** time left in a Thorn Sword swing */
  swingT: number;
  tanglesCut: boolean[];
  hens: { x: number; y: number; held: boolean; away: number; aloft: boolean }[];
  /** seconds left on the ember Vooo carries (0: none) */
  ember: number;
  /** per web: -1 whole, else seconds since it caught */
  websBurnt: number[];
  stones: { x: number; y: number; vy: number; pushing: number; vx: number }[];
  /** per eye switch: seconds it stays awake (0: asleep) */
  eyes: number[];
  /** per cold torch: lit yet? */
  torchesLit: boolean[];
  /** per silver note: taken (in the phrase being played now)? */
  notesTaken: boolean[];
  /** seconds left to take the next silver note before the phrase fades (0: no phrase going) */
  noteTime: number;
  /** per anchor: where it rests, and whether Vooo carries it or it is set on a plate */
  anchors: { x: number; y: number; held: boolean; placed: boolean }[];
  /** seconds of true sight left from a Truth Pearl */
  sight: number;
  fireCooldown: number;
  prevFire: boolean;
  /** Items picked up during this run (the game saves them). */
  itemsFound: ItemId[];
  arenaActive: boolean;
  arenaCleared: boolean;
  gateLeftClosed: boolean;
  gateRightClosed: boolean;
  complete: boolean;
  completeTimer: number;
  /** Knocked out and waiting for the player to choose Try again or World map. */
  knockedOut: boolean;
  timeBonus: number;
  levelTime: number;
}

export interface InputFrame {
  left: boolean;
  right: boolean;
  jump: boolean;
  down: boolean;
  /** Action button: fires the slingshot. */
  fire?: boolean;
  /** the level's song was just played on the melodica (it opens a song gate Vooo stands before) */
  song?: boolean;
  /** running: a direction double-tapped and still held (faster top speed) */
  run?: boolean;
}

export const NO_INPUT: InputFrame = { left: false, right: false, jump: false, down: false };

export type SimEvent =
  | { t: 'jump'; x: number; y: number }
  | { t: 'doubleJump'; x: number; y: number }
  | { t: 'land'; x: number; y: number; impact: number }
  | { t: 'step'; x: number; y: number }
  | { t: 'stomp'; x: number; y: number; kind: EnemyKind | 'barrel' | 'grapeshot' | 'bubble'; combo: number; score: number }
  | { t: 'enemyPop'; id: number; x: number; y: number; kind: EnemyKind }
  | { t: 'enemyHop'; id: number }
  /** a Strawberry Zoomer revs up (wind-up) and then bursts away in a streak of fire */
  | { t: 'zoomRev'; id: number; x: number; y: number }
  | { t: 'zoomGo'; id: number; x: number; y: number; dir: 1 | -1 }
  | { t: 'throw'; id: number; x: number; y: number }
  /** A sniper shrimp's claw snapped a shot. */
  | { t: 'snap'; x: number; y: number }
  | { t: 'spit'; x: number; y: number; dir: 1 | -1 }
  | { t: 'block'; x: number; y: number; dir: 1 | -1 }
  | { t: 'swing'; x: number; y: number; dir: 1 | -1 }
  | { t: 'hen'; x: number; y: number; on: boolean }
  | { t: 'emberLit'; x: number; y: number }
  | { t: 'emberOut'; x: number; y: number }
  | { t: 'webBurn'; x: number; y: number; w: number; h: number }
  | { t: 'stonePush'; x: number; y: number }
  | { t: 'stoneLand'; x: number; y: number }
  | { t: 'stoneHome'; x: number; y: number }
  | { t: 'eyeOpen'; x: number; y: number; id: number }
  | { t: 'torchLit'; x: number; y: number; id: number }
  | { t: 'noteTaken'; x: number; y: number; n: number; of: number }
  | { t: 'notesFade'; x: number; y: number }
  | { t: 'anchorTake'; x: number; y: number }
  | { t: 'anchorSet'; x: number; y: number }
  | { t: 'anchorLost'; x: number; y: number }
  | { t: 'sightOn'; x: number; y: number }
  | { t: 'sightOff' }
  | { t: 'blockStop'; x: number; y: number }
  | { t: 'valveTurn'; x: number; y: number; side: number }
  | { t: 'bossVanish'; id: number; x: number; y: number; toX: number }
  | { t: 'eyeShut'; x: number; y: number; id: number }
  | { t: 'gateShut'; index: number; x: number; y: number }
  | { t: 'tooLight'; x: number; y: number }
  | { t: 'henHome'; x: number; y: number }
  | { t: 'slash'; x: number; y: number; what: 'enemy' | 'tangle' | 'shot' | 'boss' }
  | { t: 'guard'; x: number; y: number }
  | { t: 'hurt'; x: number; y: number; cause: string; hearts: number }
  | { t: 'bubblePop'; x: number; y: number }
  | { t: 'chestOpen'; x: number; y: number; item: ItemId | null; coins: number }
  | { t: 'itemGet'; x: number; y: number; item: ItemId }
  | { t: 'fire'; x: number; y: number; vx: number; vy: number }
  | { t: 'pebbleHit'; x: number; y: number; what: 'enemy' | 'boss' | 'bell' | 'eye' | 'wall' }
  | { t: 'bellRing'; x: number; y: number; id: number }
  | { t: 'bubbleOn'; x: number; y: number }
  | { t: 'spring'; index: number; x: number; y: number }
  | { t: 'bounce'; id: number; x: number; y: number; big: boolean }
  | { t: 'splash'; x: number; y: number; into: boolean }
  | { t: 'swim'; x: number; y: number }
  | { t: 'fall'; x: number; y: number; cause: string }
  | { t: 'death'; x: number; y: number; cause: string }
  | { t: 'respawn'; x: number; y: number }
  | { t: 'knockout' }
  | { t: 'checkpoint'; x: number; y: number; index: number }
  | { t: 'tripleJump'; x: number; y: number }
  | { t: 'heartContainer'; x: number; y: number; maxHearts: number }
  | { t: 'containerAppear'; x: number; y: number }
  | { t: 'coin'; x: number; y: number; total: number }
  | { t: 'heart'; x: number; y: number; hearts: number }
  | { t: 'warp'; fromX: number; fromY: number; x: number; y: number }
  | { t: 'switch'; id: number; x: number; y: number }
  | { t: 'gateOpen'; index: number; x: number; y: number }
  /** a song gate heard its song and opens */
  | { t: 'songGate'; x: number; y: number }
  /** a seal of a gate that needs several was broken; `left` more to go */
  | { t: 'seal'; left: number; x: number; y: number }
  | { t: 'updraft'; x: number; y: number }
  | { t: 'starSeed'; x: number; y: number; index: number; found: number; total: number }
  | { t: 'memory'; x: number; y: number; index: number; found: number; total: number }
  | { t: 'bossWake'; id: number; kind: string }
  | { t: 'bossHit'; id: number; hp: number; x: number; y: number }
  /** a stomp glanced off a guarded guardian (why: what guards it) */
  | { t: 'bossGuard'; id: number; x: number; y: number; why: BossGuard }
  /** a guardian's guard is knocked away (exposed for a while) or comes back */
  | { t: 'bossExposed'; id: number; x: number; y: number; on: boolean }
  | { t: 'bossDefeat'; id: number; x: number; y: number; kind: string }
  | { t: 'bossLand'; id: number; x: number; y: number; heavy: boolean }
  | { t: 'bossJump'; id: number }
  | { t: 'bossAttack'; id: number; kind: string }
  | { t: 'shockwave'; x: number; y: number }
  | { t: 'explode'; x: number; y: number; r: number; kind: string }
  | { t: 'missile'; x: number; y: number }
  | { t: 'barrelSpawn'; x: number; y: number }
  | { t: 'gate'; side: 'left' | 'right'; open: boolean }
  | { t: 'arenaEnter' }
  | { t: 'arenaClear' }
  | { t: 'crumble'; id: number }
  | { t: 'slip'; x: number; y: number }
  | { t: 'levelComplete'; score: number; timeBonus: number }
  | { t: 'cheat' };
