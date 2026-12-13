import { World } from '../sim/world';
import { DT } from '../sim/constants';
import { LEVEL_COUNT, allLevels, getLevel } from '../sim/levels';
import { slicerPhase } from '../sim/hazards';
import type { InputFrame, SimEvent } from '../sim/types';
import { NO_INPUT } from '../sim/types';
import { GameRenderer } from '../render/renderer';
import { AudioEngine, type MusicId, type Sfx } from '../audio/audio';
import { Haptics } from './haptics';
import { ResolutionGovernor } from '../render/resolution';
import { FpsMeter, fpsMeterWanted } from './fps-meter';
import { clearResume, readResume, writeResume } from './resume';
import { Input } from './input';
import { UI, type ScreenId } from './ui';
import { Dialogue } from './dialogue';
import { ITEM_STORY, STORY, type Line } from './story';
import type { ItemId } from '../sim/types';
import { loadSave, writeSave, defaultSave, maxHearts, abilities, SAVE_SLOTS, type SaveData } from './save';
import { maskToInput, decodeTape, type Tape } from '../../tests/bot/tape';
import { Overworld, type NodeInfo } from '../overworld/overworld';
import { ITEM_INFO } from '../sim/items';
import { WORLDS } from '../overworld/layout';
import { unlockedCount } from './save';

/** title: logo over the drifting map; map: walking the overworld; the rest are in a level. */
type Mode = 'title' | 'map' | 'playing' | 'paused' | 'menu-over-level';

interface RunState {
  score: number;
  cheat: boolean;
  startScore: number;
}

interface TapeRun {
  masks: number[];
  i: number;
  speed: number;
  resolve: (r: TapeResult) => void;
}

export interface TapeResult {
  level: number;
  complete: boolean;
  /** Times Vooo took damage. */
  hits: number;
  hearts: number;
  maxHearts: number;
  score: number;
  frames: number;
  coins: number;
}

const THEME_MUSIC: Record<string, MusicId> = {
  meadow: 'meadow',
  ridge: 'ridge',
  grove: 'grove',
  peak: 'peak',
  factory: 'factory',
  jungle: 'jungle',
  caverns: 'caverns',
  marshmallow: 'marshmallow',
  bay: 'bay',
  deep: 'deep',
  rift: 'rift',
};

/** The whole game: owns the loop, state machine, sim, renderer, audio, UI and save data. */
/** What to say the first time a bop glances off a guardian's guard: how to get past it. */
const GUARD_HINTS: Record<import('../sim/types').BossGuard, string> = {
  crown: 'His crown guards him! Knock it off with the slingshot (X), then bop him.',
  peel: 'That peel is too tough to bop! Split it with the Thorn Sword (X) up close.',
  soaked: 'He is soaked right through! Turn a drain valve to wring him out, then bop him.',
  hide: 'Its hide is like stone! Lure it into the wall, then bop it while it reels.',
  helmet: 'That helmet turns every bop! Wait for him to come down dizzy out of the fog.',
};

export class Game {
  readonly renderer: GameRenderer;
  readonly input: Input;
  readonly audio = new AudioEngine();
  readonly haptics = new Haptics();
  readonly resolution = new ResolutionGovernor();
  /** On-screen frame-rate readout, shown when the page is opened with ?fps. */
  fpsMeter: FpsMeter | null = null;
  readonly ui: UI;
  /** the story's speech panel; the world holds still while someone speaks */
  readonly dialogue: Dialogue;
  save: SaveData;
  world: World;
  levelId = 1;
  mode: Mode = 'title';
  readonly overworld: Overworld;
  private run: RunState = { score: 0, cheat: false, startScore: 0 };
  private acc = 0;
  private last = 0;
  private screenStack: ScreenId[] = [];
  private endTimer = -1;
  private tapeRun: TapeRun | null = null;
  private slicerOn: boolean[] = [];
  private errors: string[] = [];
  private stepCount = 0;
  private fpsAvg = 60;
  private touchSeen = false;
  /** freezes the simulation (used for screenshots); rendering continues */
  frozen = false;
  private lastDt = 1 / 60;
  private bossIntroShown = false;
  /** the last finished level opened a new world (celebrated on the map) */
  private justUnlocked = false;

  constructor(
    readonly canvas: HTMLCanvasElement,
    root: HTMLElement,
  ) {
    this.save = loadSave(SAVE_SLOTS);
    this.renderer = new GameRenderer(canvas);
    this.renderer.lowQuality = this.save.quality === 'low';
    this.input = new Input();
    this.dialogue = new Dialogue(root);
    this.dialogue.onLine = () => this.sfx('uiMove', { volume: 0.5 });
    this.ui = new UI(
      root,
      {
        play: () => this.openMap(),
        startLevel: (id) => this.newRun(id),
        mapEnter: () => this.enterNode(),
        mapStep: (dir) => this.stepMap(dir),
        mapBack: () => this.toTitle(),
        settings: () => this.openScreen('settings'),
        help: () => this.openScreen('help'),
        back: () => this.back(),
        resume: () => this.resume(),
        restart: () => this.restartLevel(),
        quit: () => this.openMap(),
        next: () => this.nextLevel(),
        retry: () => this.retry(),
        pause: () => this.pause(),
        setMusic: (v) => {
          this.save.music = v;
          this.audio.setMusicVolume(v);
          writeSave(this.save);
        },
        setSfx: (v) => {
          this.save.sfx = v;
          this.audio.setSfxVolume(v);
          writeSave(this.save);
        },
        setMuted: (m) => {
          this.save.muted = m;
          this.audio.setMuted(m);
          writeSave(this.save);
        },
        setHaptics: (on) => {
          this.save.haptics = on;
          this.haptics.enabled = on;
          writeSave(this.save);
        },
        setQuality: (q) => {
          this.save.quality = q;
          this.renderer.lowQuality = q === 'low';
          this.onResize();
          writeSave(this.save);
        },
        resetProgress: () => {
          const keep = { music: this.save.music, sfx: this.save.sfx, muted: this.save.muted, haptics: this.save.haptics, quality: this.save.quality };
          this.save = { ...defaultSave(SAVE_SLOTS), ...keep };
          writeSave(this.save);
          clearResume();
        },
        uiSound: (k) => this.sfx(k === 'move' ? 'uiMove' : k === 'select' ? 'uiSelect' : 'uiBack', { volume: k === 'move' ? 0.5 : 1 }),
      },
      allLevels(),
    );
    this.audio.setMusicVolume(this.save.music);
    this.audio.setSfxVolume(this.save.sfx);
    this.audio.setMuted(this.save.muted);
    this.haptics.enabled = this.save.haptics;
    this.input.bindTouch(this.ui.touchRoot);
    this.input.onAnyInput = () => this.audio.unlock();
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !this.touchSeen) {
        this.touchSeen = true;
        this.updateTouchVisibility();
      }
    });

    this.world = new World(getLevel(1));
    this.overworld = new Overworld(this.save.quality === 'low');
    this.overworld.onStep = () => this.sfx('step', { volume: 0.35 });
    this.overworld.onArrive = (id) => {
      this.save.mapNode = id;
      writeSave(this.save);
      this.ui.fillMap(this.save, id, this.nodeStates());
      this.sfx('uiMove');
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'map' || this.ui.current !== 'map') return;
      const id = this.overworld.pick(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
      if (id === null) return;
      if (id === this.overworld.node && !this.overworld.walking) this.enterNode();
      else if (!this.overworld.goTo(id)) this.ui.toast(this.lockedMessage(id));
    });
    this.onResize();
    this.renderer.prewarmScene(this.overworld.scene, this.overworld.camera);
    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mode === 'playing') this.pause();
        this.audio.suspend();
      } else this.audio.resume();
    });
    window.addEventListener('error', (e) => this.errors.push(String(e.message)));

    this.toTitle(true);
    if (fpsMeterWanted()) {
      const r = this.renderer;
      this.fpsMeter = new FpsMeter(document.body, () => ({ scale: r.resScale, w: r.gl.domElement.width, h: r.gl.domElement.height }), r.gl.getContext());
    }
    requestAnimationFrame((t) => this.frame(t));
  }

  // ------------------------------------------------------------------ flow

  private onResize(): void {
    this.renderer.resize(window.innerWidth, window.innerHeight);
    this.overworld?.resize(window.innerWidth, window.innerHeight);
    // phones held upright get a "turn sideways" card; never keep playing underneath it
    const portraitPhone = window.innerHeight > window.innerWidth * 1.1 && matchMedia('(pointer: coarse)').matches;
    if (portraitPhone && this.mode === 'playing') this.pause();
  }

  private updateTouchVisibility(): void {
    const coarse = this.touchSeen || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
    this.ui.setTouchVisible(coarse && this.mode === 'playing' && this.ui.current === 'none' && !this.dialogue.open);
  }

  private setMode(m: Mode): void {
    this.mode = m;
    this.overworld.drift = m === 'title';
    this.updateTouchVisibility();
  }

  private get onMap(): boolean {
    return this.mode === 'title' || this.mode === 'map';
  }

  private openScreen(id: ScreenId): void {
    if (this.ui.current !== 'none') this.screenStack.push(this.ui.current);
    if (id === 'settings') this.ui.fillSettings(this.save);
    this.ui.show(id);
    this.updateTouchVisibility();
  }

  private back(): void {
    const prev = this.screenStack.pop();
    if (prev) {
      if (prev === 'title') this.ui.fillTitle(this.save);
      if (prev === 'map') this.ui.fillMap(this.save, this.overworld.node, this.nodeStates());
      this.ui.show(prev);
    } else if (this.mode === 'paused') this.ui.show('pause');
    else this.toTitle();
  }

  toTitle(instant = false): void {
    const go = () => {
      this.screenStack = [];
      this.tapeRun = null;
      this.input.override = null;
      this.renderer.unloadLevel();
      this.overworld.placeHero(this.save.mapNode);
      this.overworld.setStates(this.nodeStates());
      this.setMode('title');
      this.ui.showHud(false);
      this.ui.fillTitle(this.save);
      this.ui.show('title');
      this.updateTouchVisibility();
      this.music('title');
      this.ui.fadeIn();
    };
    if (instant) go();
    else void this.ui.fadeOut().then(go);
  }

  // ------------------------------------------------------------------ overworld

  /** What the map shows for each world: open, cleared, locked or not built yet. */
  nodeStates(): NodeInfo[] {
    const open = Math.min(unlockedCount(this.save), LEVEL_COUNT);
    return WORLDS.map((w) => {
      const rec = this.save.levels[w.id - 1];
      const built = w.id <= LEVEL_COUNT;
      const state: NodeInfo['state'] = !built ? 'soon' : rec?.done ? 'done' : w.id <= open ? 'open' : 'locked';
      return { state, container: !!rec?.container, item: false };
    });
  }

  private lockedMessage(id: number): string {
    return id > LEVEL_COUNT ? `${WORLDS[id - 1].name} is still being built` : 'Clear the worlds before it to open this one';
  }

  /** The overworld with Vooo on his last world (or `focus`). `unlocked` celebrates a newly opened world. */
  openMap(opts: { focus?: number; unlocked?: number; instant?: boolean } = {}): void {
    const go = () => {
      this.screenStack = [];
      this.tapeRun = null;
      this.input.override = null;
      this.renderer.unloadLevel();
      const states = this.nodeStates();
      this.overworld.setStates(states);
      const at = Math.max(1, Math.min(WORLDS.length, opts.focus ?? this.save.mapNode));
      this.overworld.placeHero(at);
      this.save.mapNode = at;
      writeSave(this.save);
      this.setMode('map');
      this.ui.showHud(false);
      this.ui.fillMap(this.save, at, states);
      this.ui.show('map');
      this.music('title');
      this.ui.fadeIn();
      if (opts.unlocked) {
        const w = WORLDS[opts.unlocked - 1];
        this.ui.toast(opts.unlocked > LEVEL_COUNT ? `${w.name}: coming soon!` : `New world open: ${w.name}!`);
        if (opts.unlocked <= LEVEL_COUNT) this.overworld.celebrate(opts.unlocked);
      }
    };
    if (opts.instant) go();
    else void this.ui.fadeOut().then(go);
  }

  /** Arrow keys / pad on the map: walk toward the neighbouring world in that direction. */
  private stepMap(dir: 'up' | 'down' | 'left' | 'right'): void {
    const v = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }[dir];
    if (this.overworld.move(v[0], v[1])) return;
    // nothing that way: try the plain next / previous world for left-right on a winding path
    const n = this.overworld.node + (dir === 'right' || dir === 'down' ? 1 : -1);
    if (n >= 1 && n <= WORLDS.length && !this.overworld.goTo(n) && !this.overworld.walking) this.ui.toast(this.lockedMessage(n));
  }

  private enterNode(): void {
    if (this.mode !== 'map' || this.overworld.walking) return;
    const id = this.overworld.node;
    if (!this.overworld.canEnter(id)) {
      this.ui.toast(this.lockedMessage(id));
      return;
    }
    this.sfx('uiSelect');
    this.newRun(id);
  }

  private newRun(id: number): void {
    this.run = { score: 0, cheat: false, startScore: 0 };
    this.startLevel(id);
  }

  /** Options for a fresh World from the saved progression (hearts, equipment, the boss reward). */
  private worldOptions(id: number, fresh = false): ConstructorParameters<typeof World>[1] {
    const lvl = getLevel(id);
    // tapes are recorded from a brand-new adventure, so replays ignore what the save has collected
    if (fresh) return { cheat: false, score: 0, containerAvailable: lvl.bosses.length > 0 };
    return {
      maxHearts: maxHearts(this.save),
      abilities: abilities(this.save),
      cheat: this.run.cheat,
      score: this.run.score,
      containerAvailable: lvl.bosses.length > 0 && !this.save.levels[id - 1]?.container,
    };
  }

  startLevel(id: number, opts: { instant?: boolean; fresh?: boolean } = {}): void {
    const go = () => {
      this.levelId = id;
      this.run.startScore = this.run.score;
      this.world = new World(getLevel(id), this.worldOptions(id, opts.fresh));
      // back at the last lantern if the page was closed or reloaded mid-level
      const back = opts.fresh ? null : readResume(this.world.level, __BUILD_HASH__);
      if (back) {
        this.world.s = back.state;
        this.run.startScore = back.startScore;
      }
      this.ui.setFireButton(this.world.s.abilities.slingshot || this.world.s.abilities.sword);
      this.save.mapNode = id;
      this.renderer.loadLevel(this.world);
      this.resolution.reset();
      this.renderer.setResScale(1);
      this.acc = 0;
      this.endTimer = -1;
      this.slicerOn = this.world.level.slicers.map(() => false);
      this.bossIntroShown = false;
      this.regionShown = 0;
      this.laterHinted = false;
      this.guardHinted = false;
      this.emberHinted = false;
      this.heavyHinted = false;
      this.webHinted = false;
      this.torchHinted = false;
      this.ghostHinted = false;
      this.eyeHinted = false;
      this.eyeTick = 0;
      this.screenStack = [];
      this.ui.show('none');
      this.ui.setLevelName(this.world.level);
      this.ui.showHud(true);
      if (back) this.ui.toast('Back at your last lantern');
      else this.ui.showBanner(this.world.level);
      this.dialogue.skip();
      // the story, in real play only (not in a replay or a test that drops straight into a level),
      // the first time a level is played (not again on a resume)
      this.storyOn = !opts.instant && !opts.fresh;
      this.pendingTell = null;
      if (!back) this.tell(`${id}:intro`, STORY[id]?.intro);
      this.input.clearHeld();
      this.setMode('playing');
      this.music(THEME_MUSIC[this.world.level.theme]);
      this.ui.fadeIn();
    };
    if (opts.instant) go();
    else void this.ui.fadeOut().then(go);
  }

  /** whether this level was started for real play, so the story is told */
  private storyOn = false;

  /** Someone is speaking: the world holds still. */
  get talking(): boolean {
    return this.dialogue.open;
  }

  /**
   * Tell a story scene once per adventure (`key` is remembered in the save). Not during tape
   * replays. Returns whether it started.
   */
  private pendingTell: string | null = null;

  tell(key: string, lines: Line[] | undefined): boolean {
    if (!lines?.length || !this.storyOn || this.tapeRun || this.save.seen.includes(key)) return false;
    this.input.clearHeld();
    const done = this.dialogue.play(lines);
    this.updateTouchVisibility();
    void done.then(() => {
      this.updateTouchVisibility();
      if (!this.save.seen.includes(key)) {
        this.save.seen.push(key);
        writeSave(this.save);
      }
      this.input.clearHeld();
    });
    return true;
  }

  private restartLevel(): void {
    this.run.score = this.run.startScore;
    clearResume();
    this.startLevel(this.levelId);
  }

  /** Try again after a knockout: back to the last checkpoint with full hearts, level progress kept. */
  private retry(): void {
    if (!this.world.s.knockedOut) {
      this.restartLevel();
      return;
    }
    void this.ui.fadeOut().then(() => {
      this.world.continueFromCheckpoint();
      this.renderer.snapCamera();
      this.renderer.fx?.clear();
      this.ui.show('none');
      this.input.clearHeld();
      this.acc = 0;
      this.setMode('playing');
      this.music(this.world.s.arenaActive ? 'boss' : THEME_MUSIC[this.world.level.theme]);
      this.audio.duckMusic(1, 0.4);
      this.ui.fadeIn();
    });
  }

  /** After the level-complete card: back to the map, where the next world has just opened. */
  private nextLevel(): void {
    if (this.levelId >= LEVEL_COUNT && this.ui.current === 'complete' && this.levelId >= WORLDS.length) {
      this.showVictory();
      return;
    }
    const next = this.levelId + 1;
    this.openMap({ focus: this.levelId, unlocked: this.justUnlocked ? next : undefined });
  }

  pause(): void {
    if (this.mode !== 'playing') return;
    this.setMode('paused');
    this.ui.show('pause');
    this.sfx('pause');
    this.audio.duckMusic(0.35, 0.2);
    this.updateTouchVisibility();
  }

  private resume(): void {
    if (this.mode !== 'paused') return;
    this.screenStack = [];
    this.ui.show('none');
    this.input.clearHeld();
    this.acc = 0;
    this.setMode('playing');
    this.audio.duckMusic(1, 0.2);
  }

  private music(id: MusicId | null): void {
    this.audio.music(id, 0.8);
  }

  private sfx(s: Sfx, opts?: Parameters<AudioEngine['play']>[1]): void {
    this.audio.play(s, opts);
  }

  // ------------------------------------------------------------------ end of level

  private finishLevel(): void {
    const s = this.world.s;
    const lvl = this.world.level;
    const rec = this.save.levels[lvl.id - 1];
    this.justUnlocked = !rec.done;
    rec.done = true;
    this.save.mapNode = lvl.id;
    rec.best = Math.max(rec.best, s.score - this.run.startScore);
    rec.coins = Math.max(rec.coins, s.coins);
    const secs = Math.floor(s.levelTime);
    rec.time = rec.time ? Math.min(rec.time, secs) : secs;
    this.run.score = s.score;
    this.run.cheat = s.cheat;
    this.save.highScore = Math.max(this.save.highScore, s.score);
    writeSave(this.save);
    if (lvl.memories?.length) {
      this.showEnding();
      return;
    }
    const last = lvl.id >= WORLDS.length;
    const coinsTaken = s.coinsTaken.filter(Boolean).length;
    this.ui.fillStats(
      'complete',
      [
        ['Score', (s.score - this.run.startScore).toLocaleString()],
        ['Gems', `${coinsTaken} / ${lvl.coins.length}`],
        ['Time', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
        ['Time bonus', `+${s.timeBonus.toLocaleString()}`],
        ['Fruit bopped', String(s.stomps)],
        ['Total', s.score.toLocaleString()],
      ],
      last,
    );
    this.setMode('menu-over-level');
    this.ui.show('complete');
  }

  /** After the Memory Rift: no score card, just the closing lines over the last view of the journey. */
  private showEnding(): void {
    const s = this.world.s;
    const found = s.memoriesTaken.filter(Boolean).length;
    const total = s.memoriesTaken.length;
    this.setMode('menu-over-level');
    this.ui.showHud(false);
    this.ui.showEnding(
      [
        'From a little meadow to the bottom of the sea,',
        'every fall taught Vooo to get back up,',
        'every foe turned out to be a friend he had not met yet,',
        'and every step of the way became a part of him.',
        'The journey ends here. The adventure never will.',
        'Thank you for playing.',
      ],
      `${found} of ${total} memories found`,
    );
  }

  private showVictory(): void {
    this.ui.fillStats('victory', [
      ['Final score', this.run.score.toLocaleString()],
      ['Best ever', this.save.highScore.toLocaleString()],
    ]);
    this.setMode('menu-over-level');
    this.ui.showHud(false);
    this.ui.show('victory');
    this.music('victory');
  }

  /** Out of hearts: offer Try again (last checkpoint, full hearts) or leaving the level. */
  private showKnockedOut(): void {
    const s = this.world.s;
    this.ui.fillStats('gameover', [
      ['Level', `${this.world.level.id}. ${this.world.level.name}`],
      ['Gems so far', String(s.coins)],
    ]);
    this.sfx('gameOver');
    this.save.highScore = Math.max(this.save.highScore, s.score);
    writeSave(this.save);
    this.setMode('menu-over-level');
    this.ui.show('gameover');
    this.music(null);
  }

  // ------------------------------------------------------------------ events -> audio

  private handleEvents(events: SimEvent[]): void {
    if (!events.length) return;
    this.renderer.onEvents(events, this.world);
    this.haptics.touch = this.input.lastDevice === 'touch';
    this.haptics.play(events);
    const camX = this.renderer.cam.x;
    const half = this.renderer.viewW / 2;
    const pan = (x: number) => Math.max(-0.8, Math.min(0.8, (x - camX) / half));
    for (const e of events) {
      switch (e.t) {
        case 'jump':
          this.sfx('jump');
          break;
        case 'doubleJump':
          this.sfx('doubleJump');
          break;
        case 'land':
          if (e.impact > 250) this.sfx('land', { volume: Math.min(1, e.impact / 1200) });
          break;
        case 'step':
          this.sfx('step', { volume: 0.5 });
          break;
        case 'stomp':
          this.sfx('stomp', { combo: e.combo, pan: pan(e.x) });
          if (e.combo >= 2) this.sfx('combo', { combo: e.combo });
          break;
        case 'coin':
          this.sfx('coin', { pan: pan(e.x) });
          break;
        case 'heart':
          this.sfx('heart');
          break;
        case 'memory': {
          const m = this.world.level.memories?.[e.index];
          this.sfx('checkpoint', { pan: pan(e.x), volume: 0.6 });
          if (m) this.ui.memoryCard(m.text, e.found, e.total);
          break;
        }
        case 'starSeed': {
          // a found seed is kept even if the level is left before the end
          const rec = this.save.levels[this.world.level.id - 1];
          if (rec) rec.seeds |= 1 << e.index;
          writeSave(this.save);
          this.sfx('checkpoint', { pan: pan(e.x) });
          this.ui.toast(`Star Seed found! (${e.found}/${e.total})`);
          break;
        }
        case 'hurt':
          this.sfx('hurt', { pan: pan(e.x) });
          this.renderer.punch(1.02, 0.25);
          break;
        case 'fall':
          this.sfx('fall', { pan: pan(e.x) });
          break;
        case 'bubblePop':
          this.sfx('bubblePop', { pan: pan(e.x) });
          break;
        case 'bubbleOn':
          this.sfx('bubbleOn');
          break;
        case 'tripleJump':
          this.sfx('tripleJump');
          break;
        case 'warp':
          this.sfx('swim', { pan: pan(e.x), pitch: 0.7 });
          this.renderer.snapCamera();
          break;
        case 'switch':
          this.sfx('checkpoint', { pan: pan(e.x), pitch: 1.3 });
          break;
        case 'gateOpen':
          this.sfx('gate', { pan: pan(e.x) });
          // an eye's gate opens in plain sight: no word needed
          if (this.world.level.eyes?.some((d) => d.gate === e.index)) break;
          if (this.world.level.notes?.some((d) => d.gates.includes(e.index))) {
            this.ui.toast('The Throne Door opens!');
            break;
          }
          // a gate with no body is the valve of a dormant vent
          this.ui.toast(this.world.level.stoneGates[e.index]?.w > 0 ? 'A stone gate opened somewhere…' : 'With a roar, a sleeping vent wakes up!');
          break;
        case 'seal':
          this.sfx('checkpoint', { pan: pan(e.x), pitch: 0.9 });
          this.ui.toast(e.left === 1 ? 'A seal is broken. One more remains…' : `A seal is broken. ${e.left} more remain…`);
          break;
        case 'bounce':
          this.sfx('boing', { pan: pan(e.x), pitch: e.big ? 1.15 : 1 });
          break;
        case 'spring':
          this.sfx('spring', { pan: pan(e.x) });
          break;
        case 'splash':
          this.sfx('splash', { pan: pan(e.x), pitch: e.into ? 1 : 1.2 });
          break;
        case 'swim':
          this.sfx('swim', { pan: pan(e.x) });
          break;
        case 'checkpoint':
          this.sfx('checkpoint', { pan: pan(e.x) });
          if (e.index >= 0) {
            this.ui.toast('Checkpoint!');
            writeResume({ build: __BUILD_HASH__, level: this.levelId, startScore: this.run.startScore, state: this.world.s });
          }
          break;
        case 'containerAppear':
          this.sfx('respawn', { pan: pan(e.x) });
          break;
        case 'heartContainer': {
          // persist straight away: the extra heart is Vooo's even if the level is left now
          const rec = this.save.levels[this.world.level.id - 1];
          if (rec) rec.container = true;
          writeSave(this.save);
          this.sfx('heartContainer');
          this.ui.itemBanner('Heart Container', `Vooo's health grows to ${e.maxHearts} hearts!`);
          break;
        }
        case 'chestOpen':
          this.sfx('chestOpen', { pan: pan(e.x) });
          if (!e.item && e.coins) this.sfx('coin', { pan: pan(e.x), combo: 6 });
          break;
        case 'itemGet': {
          // equipment is Vooo's for good the moment he lifts it
          this.save.items[e.item] = true;
          writeSave(this.save);
          this.sfx('itemGet');
          const info = ITEM_INFO[e.item];
          window.setTimeout(() => this.ui.itemBanner(info.name, info.text), 1300);
          this.ui.setFireButton(this.world.s.abilities.slingshot || this.world.s.abilities.sword);
          // Pip has something to say about it, once the fanfare is over
          this.pendingTell = `item:${e.item}`;
          break;
        }
        case 'fire':
          this.sfx('sling', { pan: pan(e.x) });
          break;
        case 'pebbleHit':
          this.sfx(e.what === 'boss' || e.what === 'wall' ? 'pebbleTink' : 'pebbleHit', { pan: pan(e.x) });
          break;
        case 'bellRing':
          this.sfx('bellRing', { pan: pan(e.x) });
          break;
        case 'death':
          this.sfx('death');
          this.audio.duckMusic(0.3, 0.1);
          break;
        case 'respawn':
          this.sfx('respawn');
          this.audio.duckMusic(1, 0.6);
          break;
        case 'knockout':
          this.showKnockedOut();
          break;
        case 'bossWake':
          this.sfx('bossWake');
          if (!this.bossIntroShown) {
            this.bossIntroShown = true;
            this.ui.bossIntro(this.world.level);
            this.renderer.punch(1.07, 1.1);
            this.tell(`${this.levelId}:before`, STORY[this.levelId]?.before);
          }
          break;
        case 'arenaEnter':
          this.music('boss');
          break;
        case 'bossHit': {
          this.sfx('bossHit', { pan: pan(e.x) });
          // down to half: the music finds its second wind
          const b = this.world.s.bosses.find((x) => x.id === e.id);
          if (b && b.hp > 0 && b.hp <= Math.ceil(b.maxHp / 2)) this.music('bossPinch');
          break;
        }
        case 'bossGuard':
          // a stomp glanced off the guardian's guard: say once what will get through it
          this.sfx('pebbleTink', { pan: pan(e.x) });
          if (!this.guardHinted) {
            this.guardHinted = true;
            this.ui.toast(GUARD_HINTS[e.why]);
          }
          break;
        case 'bossExposed':
          this.sfx(e.on ? 'bellRing' : 'guard', { pan: pan(e.x) });
          break;
        case 'bossDefeat':
          this.sfx('bossDefeat', { pan: pan(e.x) });
          this.tell(`${this.levelId}:after`, STORY[this.levelId]?.after);
          break;
        case 'bossLand':
          if (e.heavy) this.sfx('bossLand', { pan: pan(e.x) });
          break;
        case 'bossAttack':
          this.sfx('bossAttack');
          break;
        case 'shockwave':
          this.sfx('shockwave', { pan: pan(e.x) });
          break;
        case 'explode':
          this.sfx('explode', { pan: pan(e.x), volume: Math.min(1, 0.5 + e.r / 100) });
          break;
        case 'missile':
          this.sfx('missile', { pan: pan(e.x) });
          break;
        case 'throw':
          this.sfx('throw', { pan: pan(e.x) });
          break;
        case 'zoomRev':
          this.sfx('zoomRev', { pan: pan(e.x) });
          break;
        case 'zoomGo':
          this.sfx('zoomGo', { pan: pan(e.x) });
          break;
        case 'spit':
          this.sfx('spit', { pan: pan(e.x) });
          break;
        case 'block':
          this.sfx('block', { pan: pan(e.x) });
          break;
        case 'guard':
          this.sfx('guard', { pan: pan(e.x) });
          break;
        case 'swing':
          this.sfx('swing', { pan: pan(e.x) });
          break;
        case 'hen':
        case 'henHome':
          this.sfx('cluck', { pan: pan(e.x) });
          break;
        case 'emberLit':
          this.sfx('ignite', { pan: pan(e.x) });
          if (!this.emberHinted) {
            this.emberHinted = true;
            this.ui.toast('Vooo carries a flame! It burns out soon: quick, to the webs.');
          }
          break;
        case 'emberOut':
          this.sfx('fizzle', { pan: pan(e.x) });
          break;
        case 'webBurn':
          this.sfx('webBurn', { pan: pan(e.x + e.w / 2) });
          break;
        case 'stonePush':
          this.sfx('grind', { pan: pan(e.x) });
          break;
        case 'stoneLand':
          this.sfx('thud', { pan: pan(e.x) });
          break;
        case 'stoneHome':
          this.sfx('respawn', { pan: pan(e.x) });
          break;
        case 'eyeOpen':
          this.sfx('eyeOpen', { pan: pan(e.x) });
          if (!this.eyeHinted) {
            this.eyeHinted = true;
            const two = (this.world.level.eyes ?? []).filter((d) => d.gate === this.world.level.eyes!.find((x) => x.id === e.id)!.gate).length > 1;
            this.ui.toast(two ? 'The eye opens... but its gate waits for both eyes. Quick!' : 'The eye opens its gate, but not for long. Run!');
          }
          break;
        case 'valveTurn':
          this.sfx('grind', { pan: pan(e.x), pitch: 1.3 });
          this.sfx('splash', { pan: pan(e.x) });
          break;
        case 'bossVanish':
          this.sfx('webBurn', { pan: pan(e.x), pitch: 1.4 });
          break;
        case 'noteTaken': {
          // the song climbs a major scale, note by note, and the last one lands home with a flourish
          const scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
          this.sfx('silverNote', { pan: pan(e.x), pitch: scale[Math.min(scale.length - 1, e.n - 1)] });
          if (e.n === e.of) {
            this.sfx('itemGet', { pan: pan(e.x) });
            this.ui.toast('The song is whole!');
          } else if (e.n === 1) this.ui.toast(`A silver note! Catch the other ${e.of - 1} before the song fades.`);
          else this.ui.toast(`Silver note ${e.n} of ${e.of}`);
          break;
        }
        case 'sightOn':
          this.sfx('eyeOpen', { pan: pan(e.x), pitch: 0.75 });
          this.sfx('itemGet', { pan: pan(e.x), volume: 0.6 });
          this.ui.toast('The Truth Pearl! For a while Vooo sees what the dark hides, and what is not there at all.');
          break;
        case 'sightOff':
          this.sfx('eyeShut', { pitch: 0.8 });
          break;
        case 'blockStop':
          this.sfx('thud', { pan: pan(e.x), pitch: 1.2 });
          break;
        case 'anchorTake':
          this.sfx('thud', { pan: pan(e.x), pitch: 0.8 });
          this.ui.toast('An iron anchor! In the water Vooo sinks with it, and no stroke lifts him: only a current could carry him up now.');
          break;
        case 'anchorSet':
          this.sfx('thud', { pan: pan(e.x), pitch: 0.6 });
          this.sfx('bossLand', { pan: pan(e.x) });
          break;
        case 'anchorLost':
          this.sfx('splash', { pan: pan(e.x), pitch: 0.7 });
          break;
        case 'notesFade':
          this.sfx('eyeShut', { pitch: 1.3 });
          this.ui.toast('Too slow... the song fades. The notes are back where they were.');
          break;
        case 'torchLit':
          this.sfx('ignite', { pan: pan(e.x), pitch: 0.8 });
          this.sfx('checkpoint', { pan: pan(e.x), pitch: 1.1 });
          break;
        case 'eyeShut':
          this.sfx('eyeShut', { pan: pan(e.x) });
          break;
        case 'gateShut':
          this.sfx('grind', { pan: pan(e.x), pitch: 0.8 });
          break;
        case 'tooLight':
          this.sfx('pebbleTink', { pan: pan(e.x) });
          if (!this.heavyHinted) {
            this.heavyHinted = true;
            this.ui.toast('Vooo is too light to press this plate. Something heavy might do it...');
          }
          break;
        case 'slash':
          this.sfx(e.what === 'tangle' ? 'briar' : e.what === 'boss' ? 'pebbleTink' : 'slash', { pan: pan(e.x) });
          break;
        case 'snap':
          // a sniper shrimp's claw cracks like a shot
          this.sfx('missile', { pan: pan(e.x), volume: 0.55 });
          break;
        case 'gate':
          this.sfx('gate');
          break;
        case 'arenaClear':
          this.music(THEME_MUSIC[this.world.level.theme]);
          break;
        case 'slip':
          this.sfx('slip');
          break;
        case 'crumble':
          this.sfx('crumble');
          break;
        case 'barrelSpawn':
          if (Math.abs(pan(e.x)) < 0.8) this.sfx('barrelSpawn', { pan: pan(e.x), volume: 0.6 });
          break;
        case 'levelComplete':
          clearResume();
          this.sfx('levelComplete');
          this.music(null);
          this.endTimer = 3.2;
          this.tell(`${this.levelId}:outro`, STORY[this.levelId]?.outro);
          break;
        case 'cheat':
          this.sfx('cheat');
          break;
      }
    }
  }

  /** Saw blades whirring up near the camera. */
  /** An awake eye ticks down out loud: once a second, then twice as fast for its last two. */
  private eyeTicks(dt: number): void {
    const s = this.world.s;
    let left = Infinity;
    let x = 0;
    this.world.level.eyes?.forEach((d, i) => {
      if (s.eyes[i] > 0 && s.eyes[i] < left) {
        left = s.eyes[i];
        x = d.x;
      }
    });
    // (the last seconds of true sight tick too, as do a silver song's)
    if (s.sight > 0 && s.sight < 4 && s.sight < left) {
      left = s.sight;
      x = this.world.s.player.x;
    }
    if (s.noteTime > 0 && s.noteTime < 4 && s.noteTime < left) {
      left = s.noteTime;
      x = this.world.s.player.x;
    }
    if (left === Infinity) {
      this.eyeTick = 0;
      return;
    }
    this.eyeTick -= dt;
    if (this.eyeTick > 0) return;
    this.eyeTick = left < 2 ? 0.5 : 1;
    const camX = this.renderer.cam.x;
    this.sfx('tick', { pan: Math.max(-0.8, Math.min(0.8, (x - camX) / (this.renderer.viewW / 2))), pitch: left < 2 ? 1.25 : 1 });
  }

  private sawSounds(): void {
    const s = this.world.s;
    const camX = this.renderer.cam.x;
    this.world.level.slicers.forEach((sl, i) => {
      const on = slicerPhase(sl, s.time).phase === 'on';
      if (on && !this.slicerOn[i] && Math.abs(sl.x - camX) < this.renderer.viewW * 0.6) {
        this.sfx('saw', { pan: Math.max(-0.8, Math.min(0.8, (sl.x - camX) / (this.renderer.viewW / 2))), volume: 0.7 });
      }
      this.slicerOn[i] = on;
    });
  }

  // ------------------------------------------------------------------ main loop

  /** How many of the level's regions have had their title card shown. */
  private regionShown = 0;
  /** whether this level's "come back with the Wind Boots" hint has been shown */
  private laterHinted = false;
  private guardHinted = false;
  private emberHinted = false;
  private heavyHinted = false;
  private eyeHinted = false;
  /** seconds to the next tick of an awake eye's countdown */
  private eyeTick = 0;
  private webHinted = false;
  private torchHinted = false;
  private ghostHinted = false;

  private stepWorld(input: InputFrame): void {
    this.renderer.interp.capture(this.world);
    this.world.step(input);
    this.stepCount++;
    this.handleEvents(this.world.events);
    // on phones the Action button also shows while Vooo stands at a chest's Open prompt
    const ws = this.world.s;
    this.ui.setFireButton(ws.abilities.slingshot || ws.abilities.sword || ws.chestNear >= 0);
    // at a triple-jump sign without the Wind Boots: say it is for later, so it never reads as a bug
    if (!this.laterHinted && !this.world.s.abilities.tripleJump) {
      const p = this.world.s.player;
      const sign = this.world.level.signs.find((sg) => sg.icon === 'triple' && Math.abs(sg.x - p.x) < 140 && Math.abs(sg.y - p.y) < 160);
      if (sign) {
        this.laterHinted = true;
        this.ui.toast('Too high for now! Come back with the Wind Boots for a triple jump.');
      }
    }
    // at a web with no flame: say what will get through it
    if (!this.webHinted && this.world.s.ember <= 0) {
      const p = this.world.s.player;
      const web = this.world.level.webs?.find((d, i) => this.world.s.websBurnt[i] < 0 && Math.abs(d.x + d.w / 2 - (p.x + p.w / 2)) < 90 && p.y < d.y + d.h && p.y + p.h > d.y);
      if (web) {
        this.webHinted = true;
        this.ui.toast('Sticky webs! A flame from a brazier would burn right through them.');
      }
    }
    // at a cold torch with no flame: say how to light it
    if (!this.torchHinted && this.world.s.ember <= 0) {
      const p = this.world.s.player;
      const torch = this.world.level.torches?.find((d, i) => !this.world.s.torchesLit[i] && Math.abs(d.x - (p.x + p.w / 2)) < 60 && Math.abs(d.y - p.y) < 120);
      if (torch) {
        this.torchHinted = true;
        this.ui.toast('A cold torch. Carry it a flame from a brazier to light it.');
      }
    }
    // bumping into a rock no eye can see: say so, and where sight is to be had
    if (!this.ghostHinted && this.world.s.sight <= 0 && this.world.level.pearls?.length) {
      const p = this.world.s.player;
      const near = this.world.level.colliders.some((c) => c.ghost && p.x < c.x + c.w + 4 && p.x + p.w > c.x - 4 && p.y < c.y + c.h + 4 && p.y + p.h > c.y - 4);
      if (near) {
        this.ghostHinted = true;
        this.ui.toast('Something unseen is in the way... the Truth Pearl by the cave door would show it.');
      }
    }
    // entering a new region of the level for the first time: its title card
    const regions = this.world.level.regions;
    if (regions && !this.world.s.arenaActive) {
      const px = this.world.s.player.x;
      let i = 0;
      while (i < regions.length && regions[i].x <= px) i++;
      if (i > this.regionShown) {
        this.regionShown = i;
        // (the first region shares the screen with the level's own title card)
        if (i > 1) this.ui.regionBanner(regions[i - 1].name, regions[i - 1].sub);
      }
    }
  }

  private frame(now: number): void {
    requestAnimationFrame((t) => this.frame(t));
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.lastDt = dt;
    if (dt > 0) this.fpsAvg += (1 / dt - this.fpsAvg) * 0.05;
    this.fpsMeter?.frame(now, dt * 1000);
    // in play, the render resolution follows what this device can draw smoothly
    if (this.mode === 'playing' && !this.onMap && this.resolution.sample(dt * 1000)) this.renderer.setResScale(this.resolution.scale);

    if (this.mode !== 'playing') this.input.pollPad();
    this.handleActions();

    if (this.onMap) {
      // the overworld: title screen and world map
      this.overworld.update(dt);
      this.renderer.renderScene(this.overworld.scene, this.overworld.camera);
      return;
    }

    if (this.tapeRun) {
      this.runTapeFrame();
    } else if (this.pendingTell && !this.world.s.cutscene && this.mode === 'playing' && !this.talking) {
      const key = this.pendingTell;
      this.pendingTell = null;
      this.tell(key, ITEM_STORY[key.slice(5) as ItemId]);
    } else if (this.frozen || this.talking) {
      this.renderer.interp.alpha = 1;
      this.dialogue.update(dt);
    } else if (this.mode === 'playing' || this.mode === 'menu-over-level') {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= DT && steps < 6) {
        const input: InputFrame = this.mode === 'playing' ? this.input.frame() : NO_INPUT;
        this.stepWorld(input);
        this.acc -= DT;
        steps++;
      }
      if (steps === 6) this.acc = 0;
      this.renderer.interp.alpha = Math.max(0, Math.min(1, this.acc / DT));
      if (this.mode === 'playing') {
        if (this.input.typedSequence('999')) this.world.activateCheat();
        this.sawSounds();
        this.eyeTicks(dt);
      }
    }

    // end of level / game over timers
    if (this.mode === 'playing' && this.endTimer > 0 && !this.talking) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.finishLevel();
    }
    if (this.ui.current === 'victory' && Math.random() < dt * 2.2) {
      const c = this.renderer.cam;
      const colors = ['#ff5a7a', '#ffd23f', '#58c23a', '#4aa3ff', '#b28dff'];
      this.renderer.fx?.firework(
        c.x + (Math.random() - 0.5) * this.renderer.viewW * 0.8,
        c.y + Math.random() * 200,
        colors[Math.floor(Math.random() * colors.length)],
      );
    }

    this.renderer.render(this.world, dt, this.mode === 'paused');
    this.ui.updateHud(this.world.s, dt);
  }

  private handleActions(): void {
    for (const a of this.input.takeActions()) {
      if (a === 'mute') {
        this.save.muted = !this.save.muted;
        this.audio.setMuted(this.save.muted);
        writeSave(this.save);
        this.ui.toast(this.save.muted ? 'Sound off' : 'Sound on');
        continue;
      }
      if (this.talking) {
        if (a === 'confirm') this.dialogue.advance();
        else if (a === 'back' || a === 'pause') this.dialogue.skip();
        continue;
      }
      if (this.mode === 'playing' && this.ui.current === 'none') {
        if (a === 'pause') this.pause();
        continue;
      }
      if (this.ui.current === 'none') continue;
      if (this.mode === 'map' && this.ui.current === 'map') {
        // the world map: arrows walk between worlds, confirm enters, back returns to the title
        if (a === 'up' || a === 'down' || a === 'left' || a === 'right') this.stepMap(a);
        else if (a === 'confirm') {
          if (this.ui.mapToolFocused()) this.ui.activate();
          else this.enterNode();
        } else if (a === 'back' || a === 'pause') {
          this.sfx('uiBack');
          this.toTitle();
        }
        continue;
      }
      switch (a) {
        case 'up':
        case 'down':
        case 'left':
        case 'right':
          this.ui.navigate(a);
          break;
        case 'confirm':
          this.ui.activate();
          break;
        case 'pause':
          if (this.mode === 'paused' && this.ui.current === 'pause') this.resume();
          else if (this.ui.current !== 'title') this.back();
          break;
        case 'back':
          if (this.ui.current !== 'title') this.back();
          break;
      }
    }
  }

  // ------------------------------------------------------------------ test hook: deterministic tape replay

  runTape(tape: Tape, speed = 8, from = 0): Promise<TapeResult> {
    return new Promise((resolve) => {
      this.run = { score: 0, cheat: false, startScore: 0 };
      this.startLevel(tape.level, { instant: true, fresh: true });
      this.frozen = false;
      const masks = decodeTape(tape);
      // fast-forward silently to the starting frame (used to film a specific moment)
      for (let i = 0; i < from && i < masks.length; i++) this.stepWorld(maskToInput(masks[i]));
      if (from > 0) {
        this.renderer.snapCamera();
        this.renderer.fx?.clear();
        this.ui.hideBanner();
      }
      this.tapeRun = { masks, i: Math.min(from, masks.length), speed, resolve };
    });
  }

  private runTapeFrame(): void {
    const t = this.tapeRun!;
    if (t.speed <= 1) {
      // real time: same fixed-step accumulator as normal play, so motion is exactly what a player sees
      this.acc += Math.min(0.1, this.lastDt);
      let steps = 0;
      while (this.acc >= DT && steps < 6 && t.i < t.masks.length) {
        this.stepWorld(maskToInput(t.masks[t.i++]));
        this.acc -= DT;
        steps++;
      }
      this.renderer.interp.alpha = Math.max(0, Math.min(1, this.acc / DT));
    } else {
      for (let k = 0; k < t.speed && t.i < t.masks.length; k++) {
        this.stepWorld(maskToInput(t.masks[t.i++]));
      }
      this.renderer.interp.alpha = 1;
    }
    if (t.i >= t.masks.length) {
      const s = this.world.s;
      this.tapeRun = null;
      t.resolve({
        level: this.levelId,
        complete: s.complete,
        hits: s.hits,
        hearts: s.hearts,
        maxHearts: s.maxHearts,
        score: s.score,
        frames: t.i,
        coins: s.coins,
      });
    }
  }

  /** Jump to a given frame of a tape instantly, then freeze there (visual checks). */
  seek(tape: Tape, frame: number): void {
    this.run = { score: 0, cheat: false, startScore: 0 };
    this.startLevel(tape.level, { instant: true, fresh: true });
    const masks = decodeTape(tape);
    for (let i = 0; i < frame && i < masks.length; i++) this.stepWorld(maskToInput(masks[i]));
    this.renderer.snapCamera();
    this.renderer.fx?.clear();
    this.renderer.level?.settle(this.world);
    this.ui.hideBanner();
    this.frozen = true;
  }

  debugState(): Record<string, unknown> {
    const s = this.world.s;
    return {
      mode: this.mode,
      screen: this.ui.current,
      talking: this.talking,
      level: this.levelId,
      map: { node: this.overworld.node, walking: this.overworld.walking, states: this.nodeStates().map((n) => n.state) },
      frame: s.frame,
      player: { x: s.player.x, y: s.player.y, mode: s.player.mode, grounded: s.player.grounded },
      hearts: s.hearts,
      maxHearts: s.maxHearts,
      bubble: s.bubble,
      checkpoint: s.checkpoint.index,
      container: s.container,
      score: s.score,
      coins: s.coins,
      complete: s.complete,
      knockedOut: s.knockedOut,
      hits: s.hits,
      knockouts: s.knockouts,
      abilities: { ...s.abilities },
      chests: s.chests.map((c) => c.opened),
      bells: s.bells.map((b) => b.rung),
      pebbles: s.pebbles.length,
      cutscene: s.cutscene?.kind ?? null,
      items: { ...this.save.items },
      errors: this.errors.slice(),
      steps: this.stepCount,
      fps: Math.round(this.fpsAvg),
      render: this.renderer.stats(),
      audio: { muted: this.audio.muted, ...this.audio.debugInfo(), level: this.audio.outputLevel() },
    };
  }
}
