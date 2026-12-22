import { toastHigh } from './toast-place';
import { eventSound } from './event-sounds';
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
import { AFTER_FINALE, CLOSING, ENDING, ITEM_STORY, STORY, type Line } from './story';
import type { ItemId } from '../sim/types';
import { MelodicaPanel, type PanelRequest } from '../music/melodica/panel';
import { SONGS, songFor } from '../audio/compose/songs';
import { paintMelodica } from '../render/art/music-art';
import { songGateNear } from '../sim/features';
import { loadSave, writeSave, defaultSave, maxHearts, ALL_SEEDS, abilities, SAVE_SLOTS, gameComplete, SEEN_3D, type SaveData } from './save';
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

/** Where the 3D version lives, beside this game on the same site (graphics/berry, built into dist/berry by CI). */
export const THREE_D_URL = 'berry/';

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

/** each island's colour, for the notes that rise when its song is played */
const ISLAND_COLOUR = ['#ff8a8a', '#ffb060', '#ffc0e0', '#ffe066', '#c89cff', '#b8f0ff', '#ffffff', '#7fe8e0', '#8fb8ff', '#fff0b0'];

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
  /** the melodica: free play, song tablets, song gates and the song book */
  readonly melodica: MelodicaPanel;
  private meloHud: HTMLButtonElement;
  /** a song gate heard its song: the next sim step carries it */
  private pendingSong = false;
  private meloHinted = { tablet: false, gate: false };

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
        songBook: () => this.openSongBook(),
        play3d: () => this.play3d(),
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
    const game = this;
    this.melodica = new MelodicaPanel(
      {
        audio: this.audio,
        get songs() {
          return game.save.songs;
        },
        get mic() {
          return game.save.mic;
        },
        set mic(v) {
          game.save.mic = v;
        },
        persist: () => writeSave(this.save),
        // a memory seal lights up note by note as its song is played
        progress: (lit) => this.renderer.level?.setSongGateLit(lit),
        // the world answers a song: notes in the air, the tablet flares
        react: (level) => {
          const p = this.world.s.player;
          this.renderer.fx?.musicBurst(p.x + p.w / 2, p.y + 40, ISLAND_COLOUR[level - 1]);
          this.renderer.level?.flareTablet();
        },
      },
      root,
    );
    this.meloHud = document.createElement('button');
    this.meloHud.className = 'melo-hud';
    const icon = paintMelodica();
    icon.className = 'melo-hud-icon';
    this.meloHud.append(icon);
    this.meloHud.title = 'Melodica (E)';
    this.meloHud.setAttribute('aria-label', 'Melodica');
    this.meloHud.hidden = true;
    this.meloHud.addEventListener('click', () => this.melodicaAction());
    root.append(this.meloHud);
    this.audio.setMusicVolume(this.save.music);
    this.audio.setSfxVolume(this.save.sfx);
    this.audio.setMuted(this.save.muted);
    this.haptics.enabled = this.save.haptics;
    this.input.bindTouch(this.ui.touchRoot);
    this.input.onAnyInput = () => this.audio.unlock();
    // a touch's pointerdown is not a user activation on every browser; its pointerup and click are
    for (const ev of ['pointerup', 'touchend', 'click'] as const) window.addEventListener(ev, () => this.audio.unlock(), { capture: true, passive: true });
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
    this.audio.prime();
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

  /**
   * The 3D version (for now Berry Island, published beside the game at berry/). It opens once the
   * whole 2D adventure is finished; before that the padlocked button says how to unlock it.
   */
  private play3d(): void {
    if (!gameComplete(this.save)) {
      this.ui.toast('Finish all ten worlds to unlock the 3D version!');
      return;
    }
    if (!this.save.seen.includes(SEEN_3D)) {
      this.save.seen.push(SEEN_3D);
      writeSave(this.save);
    }
    this.music(null);
    void this.ui.fadeOut(400).then(() => window.location.assign(new URL(THREE_D_URL, document.baseURI).href));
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

  /** Arrow keys / pad on the map: right (or down) is always the next world, left (or up) the one
   *  before, whichever way the path happens to wind on screen. */
  private stepMap(dir: 'up' | 'down' | 'left' | 'right'): void {
    const from = this.overworld.walking ? this.overworld.walkTarget : this.overworld.node;
    const n = from + (dir === 'right' || dir === 'down' ? 1 : -1);
    if (n < 1 || n > WORLDS.length) return;
    if (!this.overworld.goTo(n)) this.ui.toast(this.lockedMessage(n));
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
      this.meloHinted = { tablet: false, gate: false };
      this.pendingSong = false;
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
      this.audio.setMusicLevel(id);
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

  /**
   * Pip at a checkpoint, an Echo of the First Song finding its voice: tiny random chirps at first;
   * once Vooo knows songs, Pip hums the head of one of them, softly.
   */
  private pipSings(): void {
    if (this.tapeRun || !this.storyOn) return;
    const a = this.audio;
    const learned = SONGS.filter((x) => this.save.songs[x.level]);
    let t = a.now + 0.5;
    if (!learned.length) {
      for (let i = 0; i < 3; i++) {
        a.pip(84 + Math.floor(Math.random() * 8), 0.09, t, 0.5);
        t += 0.13 + Math.random() * 0.08;
      }
      return;
    }
    const s = learned[Math.floor(Math.random() * learned.length)];
    const spb = 60 / s.bpm;
    for (const n of s.notes.slice(0, 4)) {
      a.pip(n.m + 12, n.b * spb * 0.8, t, 0.45);
      t += n.b * spb;
    }
  }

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
    this.meloHud.hidden = true;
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
      void this.showEnding();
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

  /**
   * After the Memory Rift. On the Shore of Light the Hush hums its unfinished song and Vooo plays it
   * home (or just listens, Esc); then, back on Berry Island, Bramble plays again, Vooo joins her, and
   * the orchestra plays the Song of Homecoming under the closing lines. Every part can be skipped,
   * and a replay (or a tape) goes straight to the closing lines.
   */
  private async showEnding(): Promise<void> {
    const s = this.world.s;
    const found = s.memoriesTaken.filter(Boolean).length;
    const total = s.memoriesTaken.length;
    const story = this.storyOn && !this.tapeRun && !this.save.seen.includes('10:finale');
    if (story) {
      this.input.clearHeld();
      await this.melodica.show({ kind: 'finale' });
      await this.dialogue.play(AFTER_FINALE);
    }
    this.setMode('menu-over-level');
    this.ui.showHud(false);
    this.ui.showEnding(CLOSING, `${found} of ${total} memories found`);
    if (!story) {
      this.music('finale');
      return;
    }
    // Berry Island, under the old tree: the closing lines wait until the conversation is over
    const screen = document.querySelector<HTMLElement>('[data-screen=ending]');
    screen?.classList.add('held');
    this.dialogue.el.classList.add('over-screen');
    this.music(null);
    this.dialogue.onLine = (line) => {
      if (line.cue === 'brambleplays') this.bramblePlays();
      if (line.cue === 'together') this.music('finale');
    };
    await this.dialogue.play(ENDING);
    this.dialogue.onLine = undefined;
    this.dialogue.el.classList.remove('over-screen');
    screen?.classList.remove('held');
    if (this.audio.debugInfo().music !== 'finale') this.music('finale');
    if (!this.save.seen.includes('10:finale')) {
      this.save.seen.push('10:finale');
      writeSave(this.save);
    }
  }

  /** Grandmother Bramble plays again: the Song of Homecoming's opening, slowly, an octave down. */
  private bramblePlays(): void {
    const home = songFor(10);
    if (!home) return;
    const spb = 60 / (home.bpm * 0.8);
    let t = this.audio.now + 0.3;
    for (const n of home.notes.slice(0, 8)) {
      this.audio.melodicaOn(n.m - 12, 0.6, t, n.b * spb * 0.92);
      t += n.b * spb;
    }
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
      if (eventSound(e, (snd, o) => this.sfx(snd, o), pan)) continue;
      switch (e.t) {
        case 'memory': {
          const m = this.world.level.memories?.[e.index];
          this.sfx('checkpoint', { pan: pan(e.x), volume: 0.6 });
          if (m) this.ui.memoryCard(m.text, e.found, e.total);
          break;
        }
        case 'starSeed': {
          // a found seed is kept even if the level is left before the end
          const rec = this.save.levels[this.world.level.id - 1];
          const had = rec ? (rec.seeds & ALL_SEEDS) === ALL_SEEDS : true;
          if (rec) rec.seeds |= 1 << e.index;
          writeSave(this.save);
          if (rec && !had && (rec.seeds & ALL_SEEDS) === ALL_SEEDS) {
            // all three of this level's Star Seeds (over one run or several): a heart grows
            const s = this.world.s;
            s.maxHearts++;
            s.hearts = s.maxHearts;
            this.sfx('heartContainer');
            this.ui.itemBanner('Heart Container', `All three Star Seeds! Vooo's health grows to ${s.maxHearts} hearts!`);
          } else {
            this.sfx('checkpoint', { pan: pan(e.x) });
            this.ui.toast(`Star Seed found! (${e.found}/${e.total})`);
          }
          break;
        }
        case 'hurt':
          this.sfx('hurt', { pan: pan(e.x) });
          this.renderer.punch(1.02, 0.25);
          break;
        case 'warp':
          this.sfx('swim', { pan: pan(e.x), pitch: 0.7 });
          this.renderer.snapCamera();
          break;
        case 'songGate':
          this.ui.toast('The seal remembers its song!');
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
        case 'checkpoint':
          this.sfx('checkpoint', { pan: pan(e.x) });
          if (e.index >= 0) this.pipSings();
          if (e.index >= 0) {
            this.ui.toast('Checkpoint!', toastHigh(this.world.level, this.world.s.player.x));
            writeResume({ build: __BUILD_HASH__, level: this.levelId, startScore: this.run.startScore, state: this.world.s });
          }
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
        case 'bossDefeat':
          this.sfx('bossDefeat', { pan: pan(e.x) });
          // the guardian remembers: their song, whole again, as a frightened Keeper calms down
          if (this.world.s.bosses.every((b) => b.mode === 'dead')) this.music('restored');
          this.tell(`${this.levelId}:after`, STORY[this.levelId]?.after);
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
        case 'eyeOpen':
          this.sfx('eyeOpen', { pan: pan(e.x) });
          if (!this.eyeHinted) {
            this.eyeHinted = true;
            const two = (this.world.level.eyes ?? []).filter((d) => d.gate === this.world.level.eyes!.find((x) => x.id === e.id)!.gate).length > 1;
            this.ui.toast(two ? 'The eye opens... but its gate waits for both eyes. Quick!' : 'The eye opens its gate, but not for long. Run!');
          }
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
        case 'anchorTake':
          this.sfx('thud', { pan: pan(e.x), pitch: 0.8 });
          this.ui.toast('An iron anchor! In the water Vooo sinks with it, and no stroke lifts him: only a current could carry him up now.');
          break;
        case 'notesFade':
          this.sfx('eyeShut', { pitch: 1.3 });
          this.ui.toast('Too slow... the song fades. The notes are back where they were.');
          break;
        case 'tooLight':
          this.sfx('pebbleTink', { pan: pan(e.x) });
          if (!this.heavyHinted) {
            this.heavyHinted = true;
            this.ui.toast('Vooo is too light to press this plate. Something heavy might do it...');
          }
          break;
        case 'snap':
          // a sniper shrimp's claw cracks like a shot
          this.sfx('missile', { pan: pan(e.x), volume: 0.55 });
          break;
        case 'arenaClear':
          // (the restored song plays on; only if it never started does the island's theme return)
          if (this.audio.debugInfo().music !== 'restored') this.music(THEME_MUSIC[this.world.level.theme]);
          break;
        case 'levelComplete':
          clearResume();
          this.sfx('levelComplete');
          this.music(null);
          this.endTimer = 3.2;
          this.tell(`${this.levelId}:outro`, STORY[this.levelId]?.outro);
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
    this.melodicaHints();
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
    } else if (this.melodica.open) {
      // the world holds still while the melodica is out
      this.renderer.interp.alpha = 1;
      this.melodica.update(dt);
    } else if (this.frozen || this.talking) {
      this.renderer.interp.alpha = 1;
      this.dialogue.update(dt);
    } else if (this.mode === 'playing' || this.mode === 'menu-over-level') {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= DT && steps < 6) {
        let input: InputFrame = this.mode === 'playing' ? this.input.frame() : NO_INPUT;
        if (this.pendingSong) {
          input = { ...input, song: true };
          this.pendingSong = false;
        }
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

    if (this.renderer.actors) this.renderer.actors.hero.playing = this.melodica.open && this.melodica.isPlayable;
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
      if (this.melodica.open) continue;
      if (this.talking) {
        if (a === 'confirm') this.dialogue.advance();
        else if (a === 'back' || a === 'pause') this.dialogue.skip();
        continue;
      }
      if (this.mode === 'playing' && this.ui.current === 'none') {
        if (a === 'pause') this.pause();
        else if (a === 'melodica') this.melodicaAction();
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

  // ------------------------------------------------------------------ the melodica

  /** Where Vooo stands, as far as the melodica is concerned. */
  private meloSpot(): 'tablet' | 'gate' | null {
    const lvl = this.world.level;
    const p = this.world.s.player;
    const cx = p.x + p.w / 2;
    if (lvl.tablet && Math.abs(cx - lvl.tablet.x) < 120 && Math.abs(p.y - lvl.tablet.y) < 90) return 'tablet';
    if (songGateNear(this.world) >= 0) return 'gate';
    return null;
  }

  /** The HUD button (shown once the melodica is found, or at a tablet or gate) and first-time hints. */
  private melodicaHints(): void {
    if (this.tapeRun) return;
    const spot = this.meloSpot();
    const has = !!this.world.s.abilities.melodica;
    this.meloHud.hidden = !(this.mode === 'playing' && this.ui.current === 'none' && (has || spot));
    this.meloHud.classList.toggle('call', !!spot);
    if (spot === 'tablet' && !this.meloHinted.tablet) {
      this.meloHinted.tablet = true;
      this.ui.toast(has ? 'An Echo Tablet! Press E (or ♫) to hear what it remembers.' : 'An Echo Tablet, humming very softly... if only you had an instrument.');
    }
    if (spot === 'gate' && !this.meloHinted.gate) {
      this.meloHinted.gate = true;
      this.ui.toast('A memory seal. It listens for this island’s song: press E (or ♫).');
    }
  }

  /** E, gamepad Y or the 🎵 button: read the tablet, play to the gate, or just play. */
  private melodicaAction(): void {
    if (this.mode !== 'playing' || this.ui.current !== 'none' || this.talking || this.melodica.open || this.tapeRun) return;
    const spot = this.meloSpot();
    const song = songFor(this.levelId);
    const has = !!this.world.s.abilities.melodica;
    let req: PanelRequest;
    if (spot === 'gate' && song) req = { kind: 'gate', song };
    else if (spot === 'tablet' && song) {
      if (!has) {
        this.ui.toast('The Echo Tablet keeps a song. Grandmother’s melodica would remember it!');
        return;
      }
      req = { kind: 'tablet', song };
    } else if (has) req = { kind: 'free' };
    else return;
    this.input.clearHeld();
    this.meloHud.hidden = true;
    this.sfx('uiSelect');
    void this.melodica.show(req).then(({ opened }) => {
      if (opened) this.pendingSong = true;
      this.input.clearHeld();
      this.acc = 0;
    });
  }

  /** The song book, from the pause menu. */
  private openSongBook(): void {
    this.ui.show('none');
    void this.melodica.show({ kind: 'book' }).then(() => this.ui.show('pause'));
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
